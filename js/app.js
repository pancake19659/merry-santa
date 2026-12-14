// app.js - the whole cozy little exchange: state, screens, drawing, celebration

import { startSnow } from './snow.js';
import { renderGrid, drawGrid, makeGrid, gridSet } from './pixel.js';
import {
  drawMiniGift, miniGiftCanvas,
  randomAvatarGrid, randomGiftGrid, giftColors, makeTreeGrid,
} from './sprites.js';
import { buildAvatarPartChips, buildGiftPartChips } from './partchips.js';
import { OnlineMode } from './online.js';
import { DirectMode } from './direct.js';
import { PixelEditor } from './editors.js';
import { SantaCorner } from './santa.js';
import { createOpening } from './opening.js';
import * as sound from './sound.js';

const STORAGE_KEY = 'merry-secret-santa-v1';
const $ = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const SCREENS = ['home', 'setup', 'draw', 'person', 'online', 'direct', 'opening', 'done'];

// ---------------- state ----------------

const emptyState = () => ({ name: '', participants: [], assignments: null, phase: 'setup' });

let state = load() || emptyState();
let currentPersonId = null;
let openingCtl = null;

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || !Array.isArray(s.participants)) return null;
    for (const p of s.participants) {
      // old saves used smaller grids - recenter them into today's sizes
      if (p.avatar) p.avatar = migrateGrid(p.avatar, 16, 16);
      if (p.gift && p.gift.box) p.gift.box = migrateGrid(p.gift.box, 12, 12);
      // old saves tracked the drawn giver as drawnGiverId
      if (p.openedGiverId === undefined) p.openedGiverId = p.drawnGiverId || null;
      delete p.drawnGiverId;
    }
    return s;
  } catch { return null; }
}

function migrateGrid(g, tw, th) {
  if (!g || (g.w === tw && g.h === th)) return g;
  const out = makeGrid(tw, th);
  const ox = Math.floor((tw - g.w) / 2);
  const oy = Math.floor((th - g.h) / 2);
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      gridSet(out, x + ox, y + oy, g.data[y * g.w + x]);
    }
  }
  return out;
}

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* private mode */ }
}

function uid() { return Math.random().toString(36).slice(2, 10); }

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function computeAssignments() {
  const ids = state.participants.map((p) => p.id);
  if (ids.length < 2) return null;
  let arr;
  do { arr = shuffle([...ids]); } while (arr.some((g, i) => g === ids[i]));
  return Object.fromEntries(ids.map((id, i) => [id, arr[i]])); // receiver -> giver
}

function initialScreen() {
  if (!state.participants.length) return 'home';
  if (state.phase === 'done') return 'done';
  if (state.phase === 'draw') return 'draw';
  return 'setup';
}

// ---------------- screens ----------------

function showScreen(name) {
  if (name !== 'opening' && openingCtl) {
    openingCtl.stop();
    openingCtl = null;
  }
  for (const s of SCREENS) $(`screen-${s}`).hidden = s !== name;
  if (name === 'home') renderHome();
  if (name === 'setup') renderSetup();
  if (name === 'draw') renderDraw();
  if (name === 'person') renderPerson();
  if (name === 'online') online.enter();
  if (name === 'done') { startTreeScene(); } else stopTreeScene();
}

function renderHome() {
  const has = state.participants.length > 0;
  $('btn-continue').hidden = !has;
  $('btn-continue').textContent = 'Continue ✦';
  const fresh = $('btn-new');
  fresh.textContent = has ? 'Start fresh' : 'Start an exchange';
  fresh.className = has ? 'pixel-btn btn-plain' : 'pixel-btn btn-green';
}

// ---------------- setup ----------------

function renderSetup() {
  $('exchange-name').value = state.name || '';
  const list = $('participant-list');
  list.innerHTML = '';
  for (const p of state.participants) list.appendChild(participantItem(p));
  $('participant-count').textContent = String(state.participants.length);
  $('btn-draw-start').disabled = state.participants.length < 2;
  $('setup-hint').textContent = state.participants.length < 2
    ? (state.participants.length === 0
      ? 'Tap “+ Add a guest” to start.'
      : 'One more elf and you can draw the names.')
    : 'All wrapped up? Draw the names when everyone is in.';
}

function participantItem(p) {
  const li = document.createElement('li');
  li.className = 'participant-item';

  const cv = document.createElement('canvas');
  renderGrid(cv, p.avatar, 3);
  li.appendChild(cv);

  const meta = document.createElement('div');
  meta.className = 'participant-meta';
  const name = document.createElement('div');
  name.className = 'participant-name';
  name.textContent = p.name;
  const gift = document.createElement('div');
  gift.className = 'participant-gift';
  gift.textContent = '🎁 ' + p.gift.name;
  meta.append(name, gift);
  li.appendChild(meta);

  const rm = document.createElement('button');
  rm.className = 'remove-btn';
  rm.type = 'button';
  rm.textContent = 'x';
  rm.title = `Remove ${p.name}`;
  rm.addEventListener('click', () => {
    state.participants = state.participants.filter((q) => q.id !== p.id);
    save();
    renderSetup();
    syncSantaBag();
    sound.playClick();
  });
  li.appendChild(rm);
  return li;
}

// ---------------- add guest overlay ----------------

function openAddOverlay() {
  $('add-overlay').hidden = false;
  $('guest-name').value = '';
  $('gift-name').value = '';
  $('gift-note').value = '';
  avatarEditor.doRandomize();
  giftEditor.doRandomize();
  showAddStep(1);
  setTimeout(() => $('guest-name').focus(), 30);
}

function showAddStep(step) {
  $('add-step-1').hidden = step !== 1;
  $('add-step-2').hidden = step !== 2;
  $('btn-add-back').hidden = step !== 2;
  $('btn-add-next').hidden = step !== 1;
  $('btn-add-confirm').hidden = step !== 2;
  $('add-step-tab-1').classList.toggle('active', step === 1);
  $('add-step-tab-1').classList.toggle('done', step === 2);
  $('add-step-tab-2').classList.toggle('active', step === 2);
  $('add-title').textContent = step === 1 ? 'Who are you?' : "What's in the box?";
  $('add-step-hint').textContent = step === 1
    ? 'A name and a pixel face. Everything is already filled in - tweak what you like.'
    : 'Name the gift and make the wrap yours. A note is optional.';
  if (step === 2) setTimeout(() => $('gift-name').focus(), 30);
}

function closeAddOverlay() { $('add-overlay').hidden = true; }

function confirmAddGuest() {
  const name = $('guest-name').value.trim() || `Elf ${state.participants.length + 1}`;
  const giftName = $('gift-name').value.trim() || 'A mystery gift';
  const note = $('gift-note').value.trim();
  const p = {
    id: uid(),
    name,
    avatar: JSON.parse(JSON.stringify(avatarEditor.getGrid())),
    gift: { name: giftName, note, box: JSON.parse(JSON.stringify(giftEditor.getGrid())) },
    openedGiverId: null,
  };
  state.participants.push(p);
  state.phase = 'setup';
  save();

  const { body, ribbon } = giftColors(p.gift.box);
  flyGift($('btn-add-confirm'), body, ribbon);
  closeAddOverlay();
  renderSetup();
  sound.playClick();
}

function flyGift(fromEl, body, ribbon) {
  const src = fromEl.getBoundingClientRect();
  const dst = santa.sackAnchor();
  const c = miniGiftCanvas(body, ribbon, 3);
  c.className = 'flying-gift';
  c.style.left = '0px';
  c.style.top = '0px';
  document.body.appendChild(c);
  const midX = (src.left + dst.x) / 2;
  const midY = Math.min(src.top, dst.y) - 60;
  const anim = c.animate([
    { transform: `translate(${src.left}px, ${src.top}px) scale(1)`, opacity: 1 },
    { transform: `translate(${midX}px, ${midY}px) scale(1.4)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${dst.x}px, ${dst.y}px) scale(0.5)`, opacity: 0.6 },
  ], { duration: reducedMotion ? 1 : 700, easing: 'cubic-bezier(.3,.6,.4,1)' });
  anim.onfinish = () => {
    c.remove();
    santa.addGift(body, ribbon);
    sound.playPop();
  };
}

// ---------------- draw list ----------------

function renderDraw() {
  const list = $('draw-list');
  list.innerHTML = '';
  const title = $('draw-exchange-name');
  title.textContent = state.name ? `“${state.name}”` : '';
  title.hidden = !state.name;
  const total = state.participants.length;
  const opened = state.participants.filter((p) => p.openedGiverId).length;
  for (const p of state.participants) list.appendChild(drawItem(p));
  $('draw-progress-fill').style.width = total ? `${(opened / total) * 100}%` : '0%';
  $('draw-progress-label').textContent = `${opened} / ${total} opened`;
  $('btn-finale').hidden = opened < total || total === 0;
}

function drawItem(p) {
  const li = document.createElement('li');
  li.className = 'draw-item' + (p.openedGiverId ? ' drawn' : '');

  const cv = document.createElement('canvas');
  cv.className = 'avatar-canvas';
  renderGrid(cv, p.avatar, 4);
  li.appendChild(cv);

  const name = document.createElement('div');
  name.className = 'draw-name';
  name.textContent = p.name;
  li.appendChild(name);

  const status = document.createElement('div');
  status.className = 'draw-status';
  if (p.openedGiverId) {
    const giver = state.participants.find((q) => q.id === p.openedGiverId);
    const { body, ribbon } = giftColors(giver.gift.box);
    const mini = miniGiftCanvas(body, ribbon, 2);
    mini.className = 'mini-box';
    status.append(mini, document.createTextNode(`from ${giver.name}`));
    const tag = document.createElement('span');
    tag.className = 'ribbon-tag';
    tag.textContent = 'OPENED';
    li.appendChild(tag);
    li.classList.add('locked');
  } else {
    status.textContent = 'gift waiting ✦';
  }
  li.appendChild(status);

  const enter = document.createElement('div');
  enter.className = 'enter-hint';
  enter.textContent = 'enter ›';
  li.appendChild(enter);

  li.tabIndex = 0;
  li.setAttribute('role', 'button');
  li.addEventListener('click', () => openPerson(p.id));
  li.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') openPerson(p.id);
  });
  return li;
}

// ---------------- person page ----------------

function openPerson(id) {
  currentPersonId = id;
  showScreen('person');
}

function renderPerson() {
  const p = state.participants.find((q) => q.id === currentPersonId);
  if (!p) { showScreen('draw'); return; }

  renderGrid($('person-avatar'), p.avatar, 8);
  $('person-name').textContent = p.name;
  $('person-sub').textContent = p.openedGiverId
    ? 'Your gift is unwrapped ✦ merry & bright!'
    : 'Your gift is waiting under the tree…';

  renderGrid($('person-brought-box'), p.gift.box, 6);
  $('person-brought-name').textContent = p.gift.name;
  $('person-brought-note').textContent = p.gift.note ? `"${p.gift.note}"` : '';

  const panel = $('person-received-panel');
  panel.innerHTML = '';
  if (p.openedGiverId) {
    const giver = state.participants.find((q) => q.id === p.openedGiverId);
    const h3 = document.createElement('h3');
    h3.textContent = 'YOU RECEIVED';
    panel.appendChild(h3);

    const row = document.createElement('div');
    row.className = 'person-gift-row';
    const box = document.createElement('canvas');
    renderGrid(box, giver.gift.box, 6);
    row.appendChild(box);

    const info = document.createElement('div');
    const gname = document.createElement('div');
    gname.className = 'person-gift-name';
    gname.textContent = giver.gift.name;
    info.appendChild(gname);
    if (giver.gift.note) {
      const gnote = document.createElement('div');
      gnote.className = 'person-gift-note';
      gnote.textContent = `"${giver.gift.note}"`;
      info.appendChild(gnote);
    }
    const from = document.createElement('div');
    from.className = 'person-from';
    const av = document.createElement('canvas');
    av.className = 'person-from-avatar';
    renderGrid(av, giver.avatar, 3);
    from.append(document.createTextNode('from '), av);
    const gn = document.createElement('b');
    gn.textContent = giver.name;
    from.appendChild(gn);
    info.appendChild(from);
    row.appendChild(info);
    panel.appendChild(row);

    const replay = document.createElement('button');
    replay.className = 'link-btn';
    replay.textContent = 'replay the unwrapping';
    replay.addEventListener('click', () => openGift(p));
    panel.appendChild(replay);

    // queue mode: hand the device to the next elf in a random order
    const unopened = state.participants.filter((q) => !q.openedGiverId);
    const next = document.createElement('button');
    next.className = 'pixel-btn btn-red next-btn';
    if (unopened.length) {
      const nxt = unopened[Math.floor(Math.random() * unopened.length)];
      next.textContent = `Next: pass to ${nxt.name} →`;
      next.addEventListener('click', () => openPerson(nxt.id));
    } else {
      next.textContent = 'All done! See the finale ✦';
      next.addEventListener('click', () => {
        state.phase = 'done';
        save();
        showScreen('done');
      });
    }
    panel.appendChild(next);
  } else {
    const h3 = document.createElement('h3');
    h3.textContent = 'YOUR GIFT';
    panel.appendChild(h3);
    const hint = document.createElement('p');
    hint.className = 'hint';
    hint.textContent = 'Someone slipped a gift into your stocking.';
    panel.appendChild(hint);
    const btn = document.createElement('button');
    btn.className = 'pixel-btn btn-red open-gift-btn';
    btn.textContent = 'Open your gift ✦';
    btn.addEventListener('click', () => openGift(p));
    panel.appendChild(btn);
  }
}

// ---------------- opening ----------------

let openingCtx = null; // { mode: 'party' | 'online', isReplay? }

function loadGiftImage(gift) {
  if (!gift || !gift.image) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = gift.image;
  });
}

function startOpening({ giver, receiverAvatar, gift, giftImage }) {
  showScreen('opening');
  $('opening-giver').textContent = giver.name;
  $('opening-gift').textContent = gift.name;
  $('opening-note').textContent = gift.note ? `"${gift.note}"` : '';
  const closeBtn = $('btn-opening-close');
  closeBtn.hidden = true;
  setTimeout(() => { closeBtn.hidden = false; }, reducedMotion ? 0 : 1500);

  if (openingCtl) openingCtl.stop();
  openingCtl = createOpening({
    canvas: $('opening-stage'),
    giver: { name: giver.name, avatar: giver.avatar, gift },
    receiver: { avatar: receiverAvatar },
    giftImage,
    onBurst: () => sound.playOpen(),
  });
  sound.playJingle();
}

function openGift(p) {
  const giverId = state.assignments?.[p.id];
  const giver = state.participants.find((q) => q.id === giverId);
  if (!giver) return;

  // mark as opened right away so a reload never loses it
  p.openedGiverId = giver.id;
  save();
  openingCtx = { mode: 'party' };
  loadGiftImage(giver.gift).then((img) => {
    startOpening({ giver, receiverAvatar: p.avatar, gift: giver.gift, giftImage: img });
  });
}

function openGiftOnline(received, isReplay) {
  openingCtx = { mode: 'online', isReplay };
  online.pause();
  loadGiftImage(received.gift).then((img) => {
    startOpening({
      giver: { name: received.name, avatar: received.avatar },
      receiverAvatar: online.room ? online.room.me.avatar : randomAvatarGrid(),
      gift: received.gift,
      giftImage: img,
    });
  });
}

function openGiftDirect(sender) {
  openingCtx = { mode: 'direct' };
  loadGiftImage(sender.gift).then((img) => {
    startOpening({
      giver: sender,
      receiverAvatar: null,
      gift: sender.gift,
      giftImage: img,
    });
  });
}

function closeOpening() {
  if (openingCtl) { openingCtl.stop(); openingCtl = null; }
  const ctx = openingCtx || { mode: 'party' };
  openingCtx = null;
  if (ctx.mode === 'online') {
    if (!ctx.isReplay) online.markOpened();
    showScreen('online');
    online.resume();
  } else if (ctx.mode === 'direct') {
    showScreen('direct');
    direct.afterOpening();
  } else {
    showScreen('person');
    renderDraw();
  }
}

// ---------------- finale / done ----------------

const tree = { raf: 0, t0: 0, running: false, stars: [] };

function startTreeScene() {
  if (tree.running) return;
  tree.running = true;
  tree.t0 = performance.now();
  const canvas = $('tree-stage');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = 480 * dpr;
  canvas.height = 280 * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  tree.ctx = ctx;
  tree.stars = Array.from({ length: 24 }, () => ({ x: Math.random() * 480, y: Math.random() * 150, p: Math.random() * 6 }));
  const loop = (now) => {
    if (!tree.running) return;
    drawTreeScene((now - tree.t0) / 1000);
    tree.raf = requestAnimationFrame(loop);
  };
  sound.playFinale();
  tree.raf = requestAnimationFrame(loop);
}

function stopTreeScene() {
  tree.running = false;
  cancelAnimationFrame(tree.raf);
}

function drawTreeScene(e) {
  const ctx = tree.ctx;
  if (!ctx) return;
  const W = 480;
  const H = 280;

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#0d1633');
  grad.addColorStop(0.7, '#1b2a52');
  grad.addColorStop(1, '#243a63');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  for (const s of tree.stars) {
    ctx.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(e * 1.5 + s.p));
    ctx.fillStyle = '#ffe9b8';
    ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#eef4ff';
  ctx.fillRect(0, 210, W, 70);
  ctx.fillStyle = '#c9d8f2';
  for (let x = 0; x < W; x += 14) ctx.fillRect(x, 210 + ((x / 14) % 2) * 2, 14, 2);

  const tg = makeTreeGrid();
  const ts = 7;
  const tx = W / 2 - (tg.w * ts) / 2;
  drawGrid(ctx, tg, ts, Math.round(tx), 84);

  state.participants.slice(0, 10).forEach((p, i) => {
    const { body, ribbon } = giftColors(p.gift.box);
    const gx = W / 2 - 80 + (i % 6) * 28;
    const gy = 222 + Math.floor(i / 6) * 16;
    drawMiniGift(ctx, gx, gy, 3, body, ribbon);
  });

  const n = state.participants.length;
  const step = Math.min(56, (W - 60) / Math.max(1, n));
  state.participants.forEach((p, i) => {
    const s = 4;
    const x = W / 2 - (n * step) / 2 + i * step + (step - p.avatar.w * s) / 2;
    const bounce = Math.abs(Math.sin(e * 4 + i * 0.9)) * 4;
    drawGrid(ctx, p.avatar, s, Math.round(x), Math.round(196 - bounce));
  });

  for (let i = 0; i < 26; i++) {
    const sx = (i * 83 + e * (6 + (i % 4) * 7)) % W;
    const sy = (i * 47 + e * (10 + (i % 3) * 9)) % H;
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#fff';
    ctx.fillRect(Math.round(sx), Math.round(sy), (i % 3) + 1, (i % 3) + 1);
  }
  ctx.globalAlpha = 1;
}

// ---------------- events ----------------

function wireEvents() {
  $('btn-new').addEventListener('click', () => {
    if (state.participants.length && $('btn-new').textContent !== 'Really start fresh?') {
      $('btn-new').textContent = 'Really start fresh?';
      setTimeout(() => renderHome(), 2600);
      return;
    }
    state = emptyState();
    save();
    syncSantaBag();
    showScreen('setup');
    sound.playClick();
  });

  $('btn-continue').addEventListener('click', () => {
    showScreen(initialScreen() === 'home' ? 'setup' : initialScreen());
  });

  $('btn-more-modes').addEventListener('click', () => {
    const box = $('more-modes');
    box.hidden = !box.hidden;
    $('btn-more-modes').setAttribute('aria-expanded', String(!box.hidden));
    $('btn-more-modes').textContent = box.hidden ? 'more ways to play ▾' : 'fewer ways ▴';
    sound.playClick();
  });

  $('btn-online').addEventListener('click', () => {
    showScreen('online');
    sound.playClick();
  });

  $('btn-direct').addEventListener('click', () => {
    showScreen('direct');
    direct.enter();
    sound.playClick();
  });

  $('exchange-name').addEventListener('input', (e) => {
    state.name = e.target.value;
    save();
  });

  $('btn-add').addEventListener('click', openAddOverlay);
  $('btn-add-cancel').addEventListener('click', closeAddOverlay);
  $('btn-add-next').addEventListener('click', () => showAddStep(2));
  $('btn-add-back').addEventListener('click', () => showAddStep(1));

  $('btn-add-confirm').addEventListener('click', confirmAddGuest);
  $('guest-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') showAddStep(2); });
  $('gift-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') confirmAddGuest(); });

  $('btn-draw-start').addEventListener('click', () => {
    if (state.participants.length < 2) return;
    state.assignments = computeAssignments();
    state.phase = 'draw';
    for (const p of state.participants) p.openedGiverId = null;
    save();
    showScreen('draw');
    sound.playJingle();
  });

  $('btn-reset').addEventListener('click', () => {
    const btn = $('btn-reset');
    if (btn.dataset.armed === '1') {
      state = emptyState();
      save();
      syncSantaBag();
      showScreen('home');
      return;
    }
    btn.dataset.armed = '1';
    btn.textContent = 'really start over? click again';
    setTimeout(() => {
      btn.dataset.armed = '';
      btn.textContent = 'start over';
    }, 2600);
  });

  $('btn-person-back').addEventListener('click', () => showScreen('draw'));
  $('btn-setup-home').addEventListener('click', () => showScreen('home'));
  $('btn-draw-home').addEventListener('click', () => showScreen('home'));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('add-overlay').hidden) closeAddOverlay();
  });

  $('btn-opening-close').addEventListener('click', closeOpening);

  $('btn-finale').addEventListener('click', () => {
    state.phase = 'done';
    save();
    showScreen('done');
  });

  $('btn-again').addEventListener('click', () => {
    state = emptyState();
    save();
    syncSantaBag();
    showScreen('home');
  });

  const soundBtn = $('sound-toggle');
  soundBtn.addEventListener('click', () => {
    const m = !sound.isMuted();
    sound.setMuted(m);
    soundBtn.classList.toggle('muted', m);
    soundBtn.textContent = m ? '♪̶' : '♪';
    if (!m) sound.playClick();
  });
}

// ---------------- boot ----------------

function buildGarland() {
  const garland = $('garland');
  const colors = ['#e63946', '#f5c542', '#3fa96f', '#9fd3e6', '#e88ab0'];
  for (let i = 0; i < 15; i++) {
    const b = document.createElement('span');
    b.className = 'bulb';
    b.style.setProperty('--c', colors[i % colors.length]);
    b.style.setProperty('--d', (i * 0.13).toFixed(2) + 's');
    garland.appendChild(b);
  }
}

startSnow($('snow'), { reduced: reducedMotion });
buildGarland();

const santa = new SantaCorner($('santa-corner'));
function syncSantaBag() {
  santa.gifts = state.participants.map((p) => {
    const { body, ribbon } = giftColors(p.gift.box);
    return { body, ribbon, pop: 1 };
  });
}
syncSantaBag();

const avatarEditor = new PixelEditor($('avatar-editor'), {
  grid: randomAvatarGrid(), scale: 16, randomize: randomAvatarGrid,
});
const giftEditor = new PixelEditor($('gift-editor'), {
  grid: randomGiftGrid(), scale: 16, randomize: randomGiftGrid,
});

buildAvatarPartChips($('avatar-parts'), avatarEditor);
buildGiftPartChips($('gift-parts'), giftEditor);

const online = new OnlineMode({ onOpenGift: openGiftOnline });
const direct = new DirectMode({
  onOpenGift: openGiftDirect,
  onHome: () => showScreen('home'),
});

// browsers only allow sound after a gesture - start the cozy loop then
const startAudioOnce = () => {
  sound.startMusic();
  window.removeEventListener('pointerdown', startAudioOnce);
};
window.addEventListener('pointerdown', startAudioOnce);

wireEvents();
const giftCode = new URLSearchParams(location.search).get('gift');
if (giftCode) {
  showScreen('direct');
  direct.enter(giftCode);
} else {
  showScreen(initialScreen());
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => { /* offline install is optional */ });
}
