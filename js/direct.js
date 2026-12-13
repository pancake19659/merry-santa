// direct.js - one gift, one far-away person, one secret link.
// The sender wraps a gift, shares the link; the receiver opens the link
// straight into a popping gift box and unwraps it.

import { PixelEditor } from './editors.js';
import { randomAvatarGrid, randomGiftGrid } from './sprites.js';
import { buildAvatarPartChips, buildGiftPartChips } from './partchips.js';
import { renderGrid, fileToDataUrl } from './pixel.js';

const $ = (id) => document.getElementById(id);

async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `request failed (${res.status})`);
  return data;
}

export class DirectMode {
  constructor({ onOpenGift, onHome }) {
    this.onOpenGift = onOpenGift;
    this.onHome = onHome;
    this.imageData = null;
    this.received = null;

    this.avatarEditor = new PixelEditor($('direct-avatar-editor'), {
      grid: randomAvatarGrid(), scale: 16, randomize: randomAvatarGrid,
    });
    this.giftEditor = new PixelEditor($('direct-gift-editor'), {
      grid: randomGiftGrid(), scale: 16, randomize: randomGiftGrid,
    });
    buildAvatarPartChips($('direct-avatar-parts'), this.avatarEditor);
    buildGiftPartChips($('direct-gift-parts'), this.giftEditor);

    this.wire();
  }

  wire() {
    $('btn-direct-back').addEventListener('click', () => this.onHome());
    $('btn-direct-back2').addEventListener('click', () => this.onHome());

    $('btn-direct-create').addEventListener('click', () => this.create());

    $('btn-copy-link').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText($('direct-link').href);
        $('btn-copy-link').textContent = 'copied!';
        setTimeout(() => { $('btn-copy-link').textContent = 'copy'; }, 1500);
      } catch { /* clipboard may be blocked */ }
    });

    $('btn-direct-receive-toggle').addEventListener('click', () => {
      $('direct-code-entry').hidden = !$('direct-code-entry').hidden;
    });
    $('direct-code').addEventListener('input', (e) => {
      e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    });
    $('btn-direct-go').addEventListener('click', () => {
      const code = $('direct-code').value.trim();
      if (!code) return this.receiveError('Type the gift code first.');
      this.loadGift(code);
    });

    $('direct-gift-image').addEventListener('change', (e) => this.pickImage(e));
    $('direct-btn-clear-image').addEventListener('click', () => {
      this.imageData = null;
      $('direct-gift-image').value = '';
      this.renderImagePreview();
    });

    $('direct-box-canvas').addEventListener('click', () => this.openBox());
  }

  // ---------------- navigation ----------------

  enter(code) {
    this.clearError();
    this.clearReceiveError();
    if (code) {
      this.showReceive();
      this.loadGift(code);
    } else {
      this.showSend();
    }
  }

  showSend() {
    $('direct-send-view').hidden = false;
    $('direct-receive-view').hidden = true;
  }

  showReceive() {
    $('direct-send-view').hidden = true;
    $('direct-receive-view').hidden = false;
    $('direct-box-stage').hidden = true;
    $('direct-revealed').hidden = true;
  }

  // ---------------- sending ----------------

  error(msg) {
    const el = $('direct-error');
    el.textContent = msg;
    el.hidden = false;
  }

  clearError() { $('direct-error').hidden = true; }

  async create() {
    const name = $('direct-name').value.trim();
    const gift = {
      name: $('direct-gift-name').value.trim(),
      note: $('direct-gift-note').value.trim(),
      box: this.giftEditor.getGrid(),
      image: this.imageData,
    };
    if (!name) return this.error('Tell them who you are first.');
    if (!gift.name) return this.error('Your gift needs a name.');
    this.clearError();
    try {
      const res = await api('/api/direct-gifts', {
        method: 'POST',
        body: { name, avatar: this.avatarEditor.getGrid(), gift },
      });
      const url = `${location.origin}${location.pathname}?gift=${res.code}`;
      const link = $('direct-link');
      link.href = url;
      link.textContent = url;
      $('direct-result').hidden = false;
      $('direct-code').value = res.code;
      $('direct-result').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      this.error(err.message || String(err));
    }
  }

  async pickImage(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      this.imageData = await fileToDataUrl(file);
      this.renderImagePreview();
    } catch (err) {
      this.error(err.message || 'could not read that image');
    }
  }

  renderImagePreview() {
    const wrap = $('direct-image-preview');
    wrap.innerHTML = '';
    $('direct-btn-clear-image').hidden = !this.imageData;
    if (!this.imageData) {
      wrap.hidden = true;
      return;
    }
    wrap.hidden = false;
    const img = document.createElement('img');
    img.src = this.imageData;
    img.alt = 'your uploaded gift photo';
    wrap.appendChild(img);
  }

  // ---------------- receiving ----------------

  receiveError(msg) {
    const el = $('direct-receive-error');
    el.textContent = msg;
    el.hidden = false;
  }

  clearReceiveError() { $('direct-receive-error').hidden = true; }

  async loadGift(code) {
    this.showReceive();
    this.clearReceiveError();
    this.received = null;
    $('direct-box-stage').hidden = true;
    $('direct-revealed').hidden = true;
    try {
      const data = await api(`/api/direct-gifts/${code}`);
      this.received = { code, ...data };
      await this.drawBox();
      $('direct-box-stage').hidden = false;
    } catch (err) {
      this.receiveError(err.message || String(err));
    }
  }

  async drawBox() {
    const canvas = $('direct-box-canvas');
    canvas.width = 264;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // soft spotlight
    const glow = ctx.createRadialGradient(132, 120, 10, 132, 120, 130);
    glow.addColorStop(0, 'rgba(245,197,66,0.35)');
    glow.addColorStop(1, 'rgba(245,197,66,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // sparkles
    ctx.fillStyle = '#f5c542';
    [[40, 50], [210, 40], [56, 170], [216, 160], [130, 28]].forEach(([sx, sy]) => {
      ctx.fillRect(sx, sy, 3, 3);
      ctx.fillRect(sx - 3, sy + 1, 9, 1);
      ctx.fillRect(sx + 1, sy - 3, 1, 9);
    });

    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(88, 204, 96, 8);

    const gift = this.received.gift;
    if (gift.image) {
      const img = new Image();
      await new Promise((r) => { img.onload = r; img.onerror = r; img.src = gift.image; });
      if (img.width) {
        ctx.imageSmoothingEnabled = true;
        const size = 132;
        ctx.drawImage(img, 132 - size / 2, 68, size, size);
      }
    } else if (gift.box) {
      const scale = 14;
      const tmp = document.createElement('canvas');
      renderGrid(tmp, gift.box, scale);
      ctx.drawImage(
        tmp,
        Math.round((264 - gift.box.w * scale) / 2),
        Math.round((240 - gift.box.h * scale) / 2) - 6,
      );
    }
  }

  openBox() {
    if (!this.received) return;
    this.onOpenGift({
      name: this.received.senderName,
      avatar: this.received.avatar,
      gift: this.received.gift,
    });
  }

  // called when the opening stage closes
  afterOpening() {
    this.showReceive();
    const r = this.received;
    if (!r) return;
    $('direct-box-stage').hidden = true;
    const wrap = $('direct-revealed');
    wrap.innerHTML = '';
    wrap.hidden = false;

    const h3 = document.createElement('h3');
    h3.textContent = 'YOUR GIFT';
    wrap.appendChild(h3);

    const card = document.createElement('div');
    card.className = 'received-card';

    const av = document.createElement('canvas');
    renderGrid(av, r.avatar, 6);
    card.appendChild(av);

    const info = document.createElement('div');
    const from = document.createElement('div');
    from.className = 'received-from';
    from.textContent = `from ${r.senderName}, far away but close`;
    info.appendChild(from);
    const gname = document.createElement('div');
    gname.className = 'received-gift-name';
    gname.textContent = r.gift.name;
    info.appendChild(gname);
    if (r.gift.note) {
      const note = document.createElement('div');
      note.className = 'received-note';
      note.textContent = `"${r.gift.note}"`;
      info.appendChild(note);
    }
    card.appendChild(info);
    wrap.appendChild(card);

    const again = document.createElement('button');
    again.className = 'link-btn';
    again.textContent = 'open it again ✦';
    again.addEventListener('click', () => this.openBox());
    wrap.appendChild(again);
  }
}
