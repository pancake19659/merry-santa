// online.js - multiplayer rooms: join with a personal key, edit only your own gift,
// the host exchanges everything at once, everybody opens their gift on their own device.

import { PixelEditor } from './editors.js';
import { randomAvatarGrid, randomGiftGrid } from './sprites.js';
import { buildAvatarPartChips, buildGiftPartChips } from './partchips.js';
import { renderGrid, fileToDataUrl } from './pixel.js';

const SESSION_KEY = 'merry-online-v1';

const $ = (id) => document.getElementById(id);

async function api(path, { method = 'GET', key = '', body } = {}) {
  const res = await fetch(path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(key ? { 'X-Room-Key': key } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

function loadSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
}

function saveSession(s) {
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  } catch { /* private mode */ }
}

function setEditorGrid(editor, g) {
  if (!g) return;
  editor.grid.w = g.w;
  editor.grid.h = g.h;
  editor.grid.data = [...g.data];
  editor.render();
}

// a friendly, easy-to-remember key so nobody has to invent one
function cozyKey() {
  const first = ['cocoa', 'jingle', 'mitten', 'snowy', 'ginger', 'holly', 'frosty', 'sugar', 'maple', 'winter', 'tinsel', 'pepper'];
  const second = ['bell', 'pine', 'star', 'wish', 'moon', 'fox', 'bear', 'comet', 'hug', 'spark'];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  return `${pick(first)}-${pick(second)}-${Math.floor(Math.random() * 90 + 10)}`;
}

// shrink an uploaded photo so rooms stay little

export class OnlineMode {
  constructor({ onOpenGift }) {
    this.onOpenGift = onOpenGift;
    this.session = loadSession();
    this.room = null;
    this.poll = 0;
    this.imageData = null;
    this.populatedFor = null;
    this.editing = false;
    this.handoff = null;
    this.busy = false;

    this.avatarEditor = new PixelEditor($('online-avatar-editor'), {
      grid: randomAvatarGrid(), scale: 16, randomize: randomAvatarGrid,
    });
    this.giftEditor = new PixelEditor($('online-gift-editor'), {
      grid: randomGiftGrid(), scale: 16, randomize: randomGiftGrid,
    });

    buildAvatarPartChips($('online-avatar-parts'), this.avatarEditor);
    buildGiftPartChips($('online-gift-parts'), this.giftEditor);

    $('online-key').value = cozyKey();
    this.syncKeyRow();
    this.wire();
  }

  wire() {
    $('btn-online-go').addEventListener('click', () => {
      if ($('online-code').value.trim()) this.joinRoom();
      else this.createRoom();
    });
    $('btn-leave-room').addEventListener('click', () => this.leave());
    $('btn-copy-code').addEventListener('click', async () => {
      if (!this.room) return;
      try {
        await navigator.clipboard.writeText(this.room.code);
        $('btn-copy-code').textContent = 'copied!';
        setTimeout(() => { $('btn-copy-code').textContent = 'copy code'; }, 1500);
      } catch { /* clipboard may be blocked */ }
    });
    $('btn-save-gift').addEventListener('click', () => this.saveGift());
    $('btn-edit-gift').addEventListener('click', () => {
      this.editing = true;
      this.renderPhase();
    });
    $('btn-exchange').addEventListener('click', () => this.exchange());
    $('online-gift-image').addEventListener('change', (e) => this.pickImage(e));
    $('btn-clear-image').addEventListener('click', () => {
      this.imageData = null;
      $('online-gift-image').value = '';
      this.renderImagePreview();
    });
    $('online-code').addEventListener('input', (e) => {
      e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      this.syncKeyRow();
    });
  }

  syncKeyRow() {
    const joining = Boolean($('online-code').value.trim());
    $('online-key-row').hidden = !joining;
    $('online-code-hint').textContent = joining
      ? 'Got a code from the host? Type it above - or clear it to start a new room.'
      : "Leave it empty and we'll start a new room for you.";
    $('btn-online-go').textContent = joining ? 'Join the room ✦' : 'Start a room ✦';
  }

  // ---------------- lifecycle ----------------

  enter() {
    if (this.session) {
      this.loadRoom().catch(() => {
        this.session = null;
        saveSession(null);
        this.showLobby();
      });
    } else {
      this.showLobby();
    }
  }

  pause() { this.stopPolling(); }

  resume() {
    if (this.session && $('screen-online') && !document.getElementById('screen-online').hidden) {
      this.startPolling();
      this.loadRoom().catch(() => {});
    }
  }

  showLobby() {
    this.stopPolling();
    this.room = null;
    $('online-lobby').hidden = false;
    $('online-room').hidden = true;
    this.syncKeyRow();
    this.clearError();
  }

  showRoom() {
    $('online-lobby').hidden = true;
    $('online-room').hidden = false;
  }

  error(msg) {
    const el = $('online-error');
    el.textContent = msg;
    el.hidden = false;
  }

  clearError() { $('online-error').hidden = true; }

  // ---------------- api actions ----------------

  async createRoom() {
    const name = $('online-name').value.trim();
    const key = $('online-key').value.trim() || cozyKey();
    if (!name) return this.error('Give your elf a name first.');
    await this.guard(async () => {
      const res = await api('/api/rooms', {
        method: 'POST',
        body: { name, key, avatar: this.avatarEditor.getGrid() },
      });
      this.session = { code: res.code, key, memberId: res.memberId };
      saveSession(this.session);
      await this.loadRoom();
    });
  }

  async joinRoom() {
    const code = $('online-code').value.trim().toUpperCase();
    const name = $('online-name').value.trim();
    const key = $('online-key').value.trim() || cozyKey();
    if (!code) return this.error('Type the room code you got from the host.');
    if (!name) return this.error('Give your elf a name first.');
    await this.guard(async () => {
      const res = await api('/api/rooms/join', {
        method: 'POST',
        body: { code, name, key, avatar: this.avatarEditor.getGrid() },
      });
      this.session = { code: res.code, key, memberId: res.memberId };
      saveSession(this.session);
      await this.loadRoom();
    });
  }

  async loadRoom() {
    if (!this.session) return;
    const room = await api(`/api/rooms/${this.session.code}`, { key: this.session.key });
    this.applyRoom(room);
  }

  async saveGift() {
    if (!this.session) return;
    const gift = {
      name: $('online-gift-name').value.trim(),
      note: $('online-gift-note').value.trim(),
      box: this.giftEditor.getGrid(),
      image: this.imageData,
    };
    if (!gift.name) return this.error('Your gift needs a name.');
    await this.guard(async () => {
      const room = await api(`/api/rooms/${this.session.code}/me`, {
        method: 'PUT',
        key: this.session.key,
        body: { avatar: this.avatarEditor.getGrid(), gift },
      });
      this.editing = false;
      this.applyRoom(room);
    });
  }

  async exchange() {
    if (!this.session) return;
    await this.guard(async () => {
      const room = await api(`/api/rooms/${this.session.code}/exchange`, {
        method: 'POST',
        key: this.session.key,
      });
      this.applyRoom(room);
    });
  }

  async markOpened() {
    if (!this.session) return;
    try {
      const room = await api(`/api/rooms/${this.session.code}/open`, {
        method: 'POST',
        key: this.session.key,
      });
      this.applyRoom(room);
    } catch { /* already opened or offline - the local view is fine */ }
  }

  leave() {
    this.stopPolling();
    this.session = null;
    this.populatedFor = null;
    saveSession(null);
    this.showLobby();
  }

  async guard(fn) {
    if (this.busy) return;
    this.busy = true;
    this.clearError();
    try {
      await fn();
    } catch (err) {
      this.error(err.message || String(err));
      if (err.status === 403 || err.status === 404) {
        this.stopPolling();
        this.session = null;
        saveSession(null);
        this.showLobby();
      }
    } finally {
      this.busy = false;
    }
  }

  // ---------------- rendering ----------------

  applyRoom(room) {
    this.room = room;
    this.showRoom();
    this.startPolling();
    this.renderMembers();
    this.renderPhase();
    if (this.populatedFor !== room.code) {
      this.populatedFor = room.code;
      this.populateEditors(room.me);
    }
  }

  populateEditors(me) {
    if (me.avatar) setEditorGrid(this.avatarEditor, me.avatar);
    const gift = me.gift || {};
    $('online-gift-name').value = gift.name || '';
    $('online-gift-note').value = gift.note || '';
    if (gift.box) setEditorGrid(this.giftEditor, gift.box);
    this.imageData = gift.image || null;
    this.renderImagePreview();
  }

  renderImagePreview() {
    const wrap = $('online-image-preview');
    wrap.innerHTML = '';
    $('btn-clear-image').hidden = !this.imageData;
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

  renderMembers() {
    const list = $('room-members');
    list.innerHTML = '';
    const room = this.room;
    if (!room) return;

    for (const m of room.members) {
      const li = document.createElement('li');
      li.className = 'room-member' + (m.isMe ? ' me' : '') + (m.ready ? ' ready' : '');

      const cv = document.createElement('canvas');
      renderGrid(cv, m.avatar, 3);
      li.appendChild(cv);

      const meta = document.createElement('div');
      meta.className = 'room-member-meta';
      const nm = document.createElement('div');
      nm.className = 'room-member-name';
      nm.textContent = m.name + (m.isMe ? ' (you)' : '');
      meta.appendChild(nm);
      const st = document.createElement('div');
      st.className = 'room-member-status';
      st.textContent = room.phase === 'exchanged'
        ? (m.opened ? 'opened ✦' : 'gift exchanged')
        : (m.ready ? 'gift saved ✦' : 'still wrapping…');
      meta.appendChild(st);
      li.appendChild(meta);

      if (m.isHost) {
        const tag = document.createElement('span');
        tag.className = 'room-tag host';
        tag.textContent = 'HOST';
        li.appendChild(tag);
      }
      if (m.ready) {
        const tag = document.createElement('span');
        tag.className = 'room-tag ready';
        tag.textContent = '✓';
        li.appendChild(tag);
      }
      list.appendChild(li);
    }
  }

  renderWaiters() {
    const list = $('room-waiters');
    list.innerHTML = '';
    if (!this.room) return;
    for (const m of this.room.members) {
      const li = document.createElement('li');
      li.className = 'waiter' + (m.ready ? ' done' : '');
      const dot = document.createElement('span');
      dot.className = 'waiter-dot';
      dot.textContent = m.ready ? '✓' : '…';
      const name = document.createElement('span');
      name.textContent = m.name + (m.isMe ? ' (you)' : '');
      li.append(dot, name);
      if (m.isHost) {
        const tag = document.createElement('span');
        tag.className = 'room-tag host';
        tag.textContent = 'HOST';
        li.appendChild(tag);
      }
      list.appendChild(li);
    }
  }

  renderPhase() {
    const room = this.room;
    if (!room) return;
    const lobby = room.phase === 'lobby';

    $('room-code').textContent = room.code;
    $('room-phase-lobby').hidden = !lobby;
    $('room-phase-exchanged').hidden = lobby;

    if (lobby) {
      const me = room.me;
      const showEditor = !me.ready || this.editing;
      $('room-editor-view').hidden = !showEditor;
      $('room-waiting-view').hidden = showEditor;
      $('room-step').textContent = showEditor
        ? 'Step 1 of 3 · Wrap your gift, then save it.'
        : 'Step 2 of 3 · Waiting for the other elves.';
      $('room-key-hint').textContent = this.session
        ? `Your key: ${this.session.key} · keep it to come back on another device.`
        : '';

      if (showEditor) {
        $('btn-save-gift').textContent = me.ready ? 'Update my gift ✦' : 'Save my gift ✦';
        return;
      }

      this.renderWaiters();
      const allReady = room.members.length >= 2 && room.members.every((m) => m.ready);
      const isHost = me.isHost;
      $('btn-exchange').hidden = !isHost;
      $('btn-exchange').disabled = !allReady;
      const hint = $('exchange-hint');
      const readyCount = room.members.filter((m) => m.ready).length;
      if (isHost) {
        hint.textContent = allReady
          ? 'Everyone is ready! Exchange the gifts when you are.'
          : `Waiting for everyone to submit… (${readyCount}/${room.members.length})`;
      } else {
        hint.textContent = allReady
          ? 'Everyone is ready! Waiting for the host to exchange…'
          : `Waiting for everyone to submit… (${readyCount}/${room.members.length})`;
      }
      return;
    }

    // exchanged phase: my received gift
    $('room-step').textContent = 'Step 3 of 3 · Open your gift!';
    const wrap = $('online-received');
    wrap.innerHTML = '';
    const received = room.receivedFrom;
    if (!received) return;

    const h3 = document.createElement('h3');
    h3.textContent = room.me.opened ? 'YOUR GIFT (OPENED)' : 'YOUR GIFT IS WAITING';
    wrap.appendChild(h3);

    const card = document.createElement('div');
    card.className = 'received-card';
    const av = document.createElement('canvas');
    renderGrid(av, received.avatar, 6);
    card.appendChild(av);

    const info = document.createElement('div');
    const from = document.createElement('div');
    from.className = 'received-from';
    from.textContent = `from ${received.name}`;
    info.appendChild(from);
    const gname = document.createElement('div');
    gname.className = 'received-gift-name';
    gname.textContent = received.gift.name;
    info.appendChild(gname);
    if (received.gift.note) {
      const note = document.createElement('div');
      note.className = 'received-note';
      note.textContent = `"${received.gift.note}"`;
      info.appendChild(note);
    }
    card.appendChild(info);
    wrap.appendChild(card);

    const btn = document.createElement('button');
    btn.className = 'pixel-btn btn-red open-gift-btn';
    btn.textContent = room.me.opened ? 'Open it again ✦' : 'Open your gift ✦';
    btn.addEventListener('click', () => {
      this.onOpenGift(received, Boolean(room.me.opened));
    });
    wrap.appendChild(btn);

    // queue-next: hand the device to the next unopened elf
    const unopened = room.members.filter((m) => !m.opened && !m.isMe);
    if (unopened.length) {
      const next = document.createElement('button');
      next.className = 'pixel-btn btn-green next-btn';
      next.textContent = 'Next elf →';
      next.addEventListener('click', () => this.startHandoff(unopened));
      wrap.appendChild(next);
    } else if (room.members.every((m) => m.opened)) {
      const done = document.createElement('p');
      done.className = 'hint';
      done.textContent = 'Every gift is open ✦ merry christmas!';
      wrap.appendChild(done);
    }

    if (this.handoff) wrap.appendChild(this.renderHandoff());
  }

  // ---------------- handing the device to the next elf ----------------

  startHandoff(unopened) {
    const target = unopened[Math.floor(Math.random() * unopened.length)];
    this.handoff = { id: target.id, name: target.name };
    this.renderPhase();
  }

  renderHandoff() {
    const box = document.createElement('div');
    box.className = 'handoff';
    const title = document.createElement('h4');
    title.textContent = `Pass the device to ${this.handoff.name}`;
    box.appendChild(title);

    const hint = document.createElement('p');
    hint.className = 'hint';
    hint.textContent = 'They enter their own key to open their gift, then hand it on again.';
    box.appendChild(hint);

    const row = document.createElement('div');
    row.className = 'handoff-row';
    const input = document.createElement('input');
    input.className = 'pixel-input';
    input.type = 'password';
    input.placeholder = `${this.handoff.name}'s secret key`;
    input.autocomplete = 'off';
    const go = document.createElement('button');
    go.className = 'pixel-btn btn-red small-btn';
    go.textContent = 'Open their gift ✦';
    const error = document.createElement('p');
    error.className = 'handoff-error';
    error.hidden = true;

    go.addEventListener('click', async () => {
      const key = input.value.trim();
      if (!key) { error.textContent = 'Type their key first.'; error.hidden = false; return; }
      go.disabled = true;
      try {
        const view = await api(`/api/rooms/${this.session.code}`, { key });
        if (view.me.id !== this.handoff.id) {
          throw new Error(`that key belongs to ${view.me.name} - pass it to ${this.handoff.name} instead`);
        }
        this.session.key = key;
        this.session.memberId = view.me.id;
        saveSession(this.session);
        this.handoff = null;
        this.applyRoom(view);
      } catch (err) {
        error.textContent = err.message || String(err);
        error.hidden = false;
        go.disabled = false;
      }
    });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go.click(); });

    row.append(input, go);
    box.append(row, error);

    const cancel = document.createElement('button');
    cancel.className = 'link-btn';
    cancel.textContent = 'cancel';
    cancel.addEventListener('click', () => {
      this.handoff = null;
      this.renderPhase();
    });
    box.appendChild(cancel);
    return box;
  }

  // ---------------- polling ----------------

  startPolling() {
    if (this.poll) return;
    this.poll = setInterval(() => {
      if (document.getElementById('screen-online').hidden) return;
      this.loadRoom().catch(() => { /* keep trying quietly */ });
    }, 2500);
  }

  stopPolling() {
    clearInterval(this.poll);
    this.poll = 0;
  }

  // ---------------- image upload ----------------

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
}
