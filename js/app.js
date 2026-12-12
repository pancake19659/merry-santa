// app.js - the whole cozy little exchange: state, screens, drawing, celebration

import { startSnow } from './snow.js';
import { renderGrid, drawGrid, makeGrid, gridSet } from './pixel.js';
import {
  SANTA, drawReindeer, drawMiniGift, miniGiftCanvas,
  randomAvatarGrid, randomGiftGrid, giftColors, makeTreeGrid,
  HAT_TYPES, CLOTHES_TYPES, EXTRA_TYPES, GIFT_DECOR_TYPES,
  stampHat, stampClothes, stampExtra, stampGiftDecor,
} from './sprites.js';
import { PixelEditor } from './editors.js';
import { SantaCorner } from './santa.js';
import * as sound from './sound.js';

const STORAGE_KEY = 'merry-secret-santa-v1';
const $ = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const SCREENS = ['home', 'setup', 'draw', 'done'];

// ---------------- state ----------------

const emptyState = () => ({ name: '', participants: [], assignments: null, phase: 'setup' });

let state = load() || emptyState();

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || !Array.isArray(s.participants)) return null;
    // old saves used smaller grids - recenter them into today's sizes
    for (const p of s.participants) {
      if (p.avatar) p.avatar = migrateGrid(p.avatar, 16, 16);
      if (p.gift && p.gift.box) p.gift.box = migrateGrid(p.gift.box, 12, 12);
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

// ---------------- boot ----------------

function initialScreen() {
  if (!state.participants.length) return 'home';
  if (state.phase === 'done') return 'done';
  if (state.phase === 'draw') return 'draw';
  return 'setup';
}

function syncSantaBag() {
  santa.gifts = state.participants.map((p) => {
    const { body, ribbon } = giftColors(p.gift.box);
    return { body, ribbon, pop: 1 };
  });
}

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

// ---------------- screens ----------------

function showScreen(name) {
  for (const s of SCREENS) $(`screen-${s}`).hidden = s !== name;
  if (name === 'setup') renderSetup();
  if (name === 'draw') renderDraw();
  if (name === 'done') { renderDoneMeta(); startTreeScene(); } else stopTreeScene();
  if (name === 'home') renderHome();
}

function renderHome() {
  const has = state.participants.length > 0;
  $('btn-continue').hidden = !has;
  $('btn-new').textContent = has ? 'Start fresh' : 'Start an exchange';
}

// ---------------- setup ----------------

function renderSetup() {
  $('exchange-name').value = state.name || '';
  const list = $('participant-list');
  list.innerHTML = '';
  for (const p of state.participants) {
    list.appendChild(participantItem(p));
  }
  $('participant-count').textContent = String(state.participants.length);
  $('btn-draw-start').disabled = state.participants.length < 2;
  $('setup-hint').textContent = state.participants.length < 2
    ? 'Add at least 2 guests. 3 or more is merrier.'
    : 'All wrapped up? Start drawing when everyone is in.';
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

const HAT_LABELS = { santa: 'SANTA HAT', elf: 'ELF HAT', beanie: 'BEANIE', earmuffs: 'EARMUFFS', antlers: 'ANTLERS', crown: 'CROWN', holly: 'HOLLY' };
const CLOTHES_LABELS = { scarf: 'SCARF', sweater: 'SWEATER', coat: 'COAT', bowtie: 'BOW TIE' };
const EXTRA_LABELS = { snowflake: 'SNOWFLAKE', star: 'STAR', glasses: 'GLASSES' };
const GIFT_DECOR_LABELS = { holly: 'HOLLY', star: 'STAR', tag: 'TAG', dots: 'DOTS', candy: 'CANDY', heart: 'HEART' };

function chipRow(container, labelText, entries, onPick) {
  const row = document.createElement('div');
  row.className = 'part-row';
  const lab = document.createElement('span');
  lab.className = 'part-label';
  lab.textContent = labelText;
  row.appendChild(lab);
  for (const [key, text] of entries) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pe-action part-chip';
    b.textContent = text;
    b.addEventListener('click', () => onPick(key));
    row.appendChild(b);
  }
  container.appendChild(row);
}

function buildPartChips() {
  const avatarParts = $('avatar-parts');
  avatarParts.innerHTML = '';
  chipRow(avatarParts, 'HATS', HAT_TYPES.map((k) => [k, HAT_LABELS[k]]), (k) => {
    stampHat(avatarEditor.getGrid(), k, avatarEditor.color);
    avatarEditor.render();
    sound.playClick();
  });
  chipRow(avatarParts, 'OUTFITS', CLOTHES_TYPES.map((k) => [k, CLOTHES_LABELS[k]]), (k) => {
    stampClothes(avatarEditor.getGrid(), k, avatarEditor.color);
    avatarEditor.render();
    sound.playClick();
  });
  chipRow(avatarParts, 'EXTRAS', EXTRA_TYPES.map((k) => [k, EXTRA_LABELS[k]]), (k) => {
    stampExtra(avatarEditor.getGrid(), k, avatarEditor.color);
    avatarEditor.render();
    sound.playClick();
  });

  const giftParts = $('gift-parts');
  giftParts.innerHTML = '';
  chipRow(giftParts, 'DECOR', GIFT_DECOR_TYPES.map((k) => [k, GIFT_DECOR_LABELS[k]]), (k) => {
    stampGiftDecor(giftEditor.getGrid(), k, giftEditor.color);
    giftEditor.render();
    sound.playClick();
  });
}

function openAddOverlay() {
  $('add-overlay').hidden = false;
  $('guest-name').value = '';
  $('gift-name').value = '';
  $('gift-note').value = '';
  avatarEditor.doRandomize();
  giftEditor.doRandomize();
  setTimeout(() => $('guest-name').focus(), 30);
}

function closeAddOverlay() { $('add-overlay').hidden = true; }

function confirmAddGuest() {
  const name = $('guest-name').value.trim() || `Elf ${state.participants.length + 1}`;
  const giftName = $('gift-name').value.trim() || 'A mystery gift';
  const note = $('gift-note').value.trim();
  const p = {
    id: uid(),
    name,
    avatar: structuredClone ? structuredClone(avatarEditor.getGrid()) : JSON.parse(JSON.stringify(avatarEditor.getGrid())),
    gift: { name: giftName, note, box: JSON.parse(JSON.stringify(giftEditor.getGrid())) },
    drawnGiverId: null,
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

// ---------------- draw ----------------

function renderDraw() {
  const list = $('draw-list');
  list.innerHTML = '';
  const drawnCount = state.participants.filter((p) => p.drawnGiverId).length;
  for (const p of state.participants) {
    list.appendChild(drawItem(p));
  }
  $('btn-finale').hidden = drawnCount < state.participants.length || state.participants.length === 0;
}

function drawItem(p) {
  const li = document.createElement('li');
  li.className = 'draw-item' + (p.drawnGiverId ? ' drawn' : '');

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
  if (p.drawnGiverId) {
    const giver = state.participants.find((q) => q.id === p.drawnGiverId);
    const { body, ribbon } = giftColors(giver.gift.box);
    const mini = miniGiftCanvas(body, ribbon, 2);
    mini.className = 'mini-box';
    status.appendChild(mini);
    status.appendChild(document.createTextNode(`from ${giver.name}`));
    const tag = document.createElement('span');
    tag.className = 'ribbon-tag';
    tag.textContent = 'DRAWN';
    li.appendChild(tag);
    li.classList.add('locked');
  } else {
    status.textContent = 'tap to draw';
    li.addEventListener('click', () => openCelebration(p));
    li.tabIndex = 0;
    li.setAttribute('role', 'button');
    li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') openCelebration(p); });
  }
  li.appendChild(status);
  return li;
}

// ---------------- celebration ----------------

const celebration = {
  open: false, t0: 0, raf: 0, receiver: null, giver: null,
  confetti: [], hearts: [], sparkles: [], burst: false, stage: null, ctx: null,
  stars: [], dpr: 1, lineSet: false,
};

function openCelebration(receiver) {
  const giverId = state.assignments[receiver.id];
  const giver = state.participants.find((q) => q.id === giverId);
  if (!giver) return;

  celebration.open = true;
  celebration.receiver = receiver;
  celebration.giver = giver;
  celebration.t0 = performance.now();
  celebration.confetti = [];
  celebration.hearts = [];
  celebration.sparkles = [];
  celebration.burst = false;
  celebration.lineSet = false;

  $('celebration').hidden = false;
  $('celebration-line').textContent = 'A little gift is wobbling…';

  const canvas = $('celebration-stage');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  celebration.dpr = dpr;
  canvas.width = 520 * dpr;
  canvas.height = 300 * dpr;
  celebration.ctx = canvas.getContext('2d');
  celebration.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  celebration.ctx.imageSmoothingEnabled = false;
  celebration.stars = Array.from({ length: 28 }, () => ({
    x: Math.random() * 520, y: Math.random() * 170,
    p: Math.random() * Math.PI * 2, s: 0.5 + Math.random(),
  }));

  sound.playJingle();
  celebration.raf = requestAnimationFrame(celebrationFrame);
}

function closeCelebration() {
  if (!celebration.open) return;
  celebration.open = false;
  cancelAnimationFrame(celebration.raf);
  $('celebration').hidden = true;

  const r = celebration.receiver;
  const g = celebration.giver;
  if (r && g) {
    r.drawnGiverId = g.id;
    save();
    renderDraw();
    if (state.participants.every((p) => p.drawnGiverId)) {
      $('btn-finale').hidden = false;
    }
  }
}

function celebrationFrame(now) {
  if (!celebration.open) return;
  const e = (now - celebration.t0) / 1000;
  drawCelebration(e);
  celebration.raf = requestAnimationFrame(celebrationFrame);
}

function drawCelebration(e) {
  const ctx = celebration.ctx;
  const { receiver, giver } = celebration;
  const W = 520, H = 300;

  // sky
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#0d1633');
  grad.addColorStop(0.7, '#1b2a52');
  grad.addColorStop(1, '#243a63');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // stars
  for (const s of celebration.stars) {
    const tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(e * s.s + s.p));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillStyle = '#ffe9b8';
    ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
  }
  ctx.globalAlpha = 1;

  // moon
  ctx.fillStyle = '#fff4d8';
  ctx.fillRect(440, 26, 26, 26);
  ctx.fillRect(432, 34, 42, 10);
  ctx.fillRect(436, 30, 34, 18);
  ctx.fillStyle = '#e8d9b8';
  ctx.fillRect(446, 34, 6, 6);
  ctx.fillRect(456, 42, 4, 4);

  // pine silhouettes
  ctx.fillStyle = '#13203f';
  for (const [x, w, h] of [[30, 60, 90], [120, 80, 120], [360, 70, 100], [460, 64, 84]]) {
    const base = 214;
    for (let i = 0; i < 4; i++) {
      const lw = w * (1 - i * 0.18);
      ctx.fillRect(x + (w - lw) / 2, base - (i + 1) * (h / 5), lw, h / 5 + 2);
    }
  }

  // snow ground
  ctx.fillStyle = '#eef4ff';
  ctx.fillRect(0, 214, W, 86);
  ctx.fillStyle = '#c9d8f2';
  for (let x = 0; x < W; x += 12) {
    ctx.fillRect(x, 214 + ((x / 12) % 2) * 2, 12, 2);
  }
  ctx.fillStyle = '#ffffff';
  for (let x = 6; x < W; x += 24) ctx.fillRect(x, 220, 8, 2);

  // inner snowflakes
  for (let i = 0; i < 30; i++) {
    const sx = (i * 97 + e * (8 + (i % 5) * 6)) % W;
    const sy = (i * 53 + e * (14 + (i % 4) * 8)) % H;
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#fff';
    ctx.fillRect(Math.round(sx), Math.round(sy), (i % 3) + 1, (i % 3) + 1);
  }
  ctx.globalAlpha = 1;

  // gift
  const gx = 520 / 2 - 25;
  const gy = 160;
  const scale = 5;
  const shake = e < 0.9 ? Math.round(Math.sin(e * 46) * 2) : 0;
  const box = giver.gift.box;

  if (e < 0.9) {
    drawGrid(ctx, box, scale, gx + shake, gy);
  } else {
    if (!celebration.burst) {
      celebration.burst = true;
      sound.playOpen();
      burstConfetti(gx + 25, gy + 10);
    }
    const lift = Math.min(46, (e - 0.9) * 130);
    const lidRows = 3;
    const lid = { w: box.w, h: lidRows, data: box.data.slice(0, box.w * lidRows) };
    const bodyG = { w: box.w, h: box.h - lidRows, data: box.data.slice(box.w * lidRows) };
    // glow
    const pulse = 0.5 + 0.5 * Math.sin(e * 4);
    ctx.globalAlpha = 0.25 + pulse * 0.2;
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(gx - 8, gy - 8, 66, 66);
    ctx.globalAlpha = 1;
    drawGrid(ctx, bodyG, scale, gx, gy + lidRows * scale);
    drawGrid(ctx, lid, scale, gx + shake, gy - lift);
  }

  // reindeer dash
  if (e > 1.0 && e < 2.7) {
    const run = (e - 1.0) / 1.7;
    const rx = -70 + run * 660;
    drawReindeer(ctx, rx, 176, 2, e * 10, e);
    for (let i = 0; i < 6; i++) {
      celebration.sparkles.push({
        x: rx - 6 + Math.random() * 10, y: 196 + Math.random() * 18,
        life: 1, c: Math.random() < 0.5 ? 11 : 2,
      });
    }
  }

  // sparkle trail
  for (const s of celebration.sparkles) {
    s.life -= 0.045;
    s.y -= 0.4;
    if (s.life <= 0) continue;
    ctx.globalAlpha = s.life;
    ctx.fillStyle = s.c === 11 ? '#f5c542' : '#fffaf0';
    ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
  }
  celebration.sparkles = celebration.sparkles.filter((s) => s.life > 0);
  ctx.globalAlpha = 1;

  // avatars
  drawAvatarBouncer(ctx, giver.avatar, e > 1.15, 1.15, 40, 214, e, 1);
  drawAvatarBouncer(ctx, receiver.avatar, e > 1.3, 1.3, 420, 214, e + 0.4, -1);

  // confetti
  for (const c of celebration.confetti) {
    c.vy += 0.12;
    c.x += c.vx;
    c.y += c.vy;
    c.life -= 0.008;
    if (c.life <= 0) continue;
    ctx.globalAlpha = Math.min(1, c.life * 2);
    ctx.fillStyle = c.color;
    ctx.fillRect(Math.round(c.x), Math.round(c.y), 2, 2);
  }
  celebration.confetti = celebration.confetti.filter((c) => c.life > 0);
  ctx.globalAlpha = 1;

  // hearts
  if (e > 1.0 && Math.random() < 0.06) {
    celebration.hearts.push({ x: gx + Math.random() * 50, y: gy, life: 1, drift: (Math.random() - 0.5) * 0.6 });
  }
  for (const h of celebration.hearts) {
    h.y -= 0.5;
    h.x += h.drift;
    h.life -= 0.01;
    if (h.life <= 0) continue;
    ctx.globalAlpha = Math.min(1, h.life * 1.6);
    ctx.fillStyle = h.life > 0.5 ? '#e88ab0' : '#e63946';
    ctx.fillRect(Math.round(h.x), Math.round(h.y), 2, 2);
    ctx.fillRect(Math.round(h.x + 3), Math.round(h.y), 2, 2);
    ctx.fillRect(Math.round(h.x + 1), Math.round(h.y + 2), 3, 2);
  }
  celebration.hearts = celebration.hearts.filter((h) => h.life > 0);
  ctx.globalAlpha = 1;

  // captions
  if (e > 1.3 && !celebration.lineSet) {
    celebration.lineSet = true;
    const line = $('celebration-line');
    line.innerHTML = '';
    const who = document.createElement('strong');
    who.textContent = giver.name;
    const gift = document.createElement('strong');
    gift.textContent = giver.gift.name;
    line.append(who, document.createTextNode(' brought you '), gift, document.createTextNode(' ✦'));
    if (giver.gift.note) {
      const note = document.createElement('div');
      note.style.fontSize = '20px';
      note.style.color = '#6e5e78';
      note.textContent = `"${giver.gift.note}"`;
      line.appendChild(note);
    }
  }
}

function drawAvatarBouncer(ctx, grid, visible, appearAt, x, groundY, e, dir) {
  if (!visible) return;
  const p = Math.min(1, Math.max(0, (e - appearAt) / 0.45));
  const ease = 1 - Math.pow(1 - p, 3);
  const scale = 5;
  const size = grid.w * scale;
  const targetX = x;
  const startX = dir > 0 ? -size - 10 : 520 + 10;
  const cx = startX + (targetX - startX) * ease;
  const bounce = Math.abs(Math.sin(e * 7)) * 5;
  drawGrid(ctx, grid, scale, Math.round(cx), Math.round(groundY - size - bounce));
}

function burstConfetti(x, y) {
  const colors = ['#e63946', '#f5c542', '#3fa96f', '#fffaf0', '#e88ab0', '#9fd3e6'];
  for (let i = 0; i < 60; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1 + Math.random() * 4;
    celebration.confetti.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 2,
      color: colors[i % colors.length],
      life: 1,
    });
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

function renderDoneMeta() {
  // nothing extra yet
}

function drawTreeScene(e) {
  const ctx = tree.ctx;
  const W = 480, H = 280;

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

  // ground
  ctx.fillStyle = '#eef4ff';
  ctx.fillRect(0, 210, W, 70);
  ctx.fillStyle = '#c9d8f2';
  for (let x = 0; x < W; x += 14) ctx.fillRect(x, 210 + ((x / 14) % 2) * 2, 14, 2);

  // tree
  const tg = makeTreeGrid();
  const ts = 7;
  const tx = W / 2 - (tg.w * ts) / 2;
  const ty = 84;
  drawGrid(ctx, tg, ts, Math.round(tx), ty);

  // gifts under the tree
  state.participants.slice(0, 10).forEach((p, i) => {
    const { body, ribbon } = giftColors(p.gift.box);
    const gx = W / 2 - 80 + (i % 6) * 28;
    const gy = 222 + Math.floor(i / 6) * 16;
    drawMiniGift(ctx, gx, gy, 3, body, ribbon);
  });

  // avatars bouncing in a row
  const n = state.participants.length;
  const step = Math.min(56, (W - 60) / Math.max(1, n));
  state.participants.forEach((p, i) => {
    const s = 4;
    const x = W / 2 - (n * step) / 2 + i * step + (step - p.avatar.w * s) / 2;
    const bounce = Math.abs(Math.sin(e * 4 + i * 0.9)) * 4;
    drawGrid(ctx, p.avatar, s, Math.round(x), Math.round(196 - bounce));
  });

  // snowfall inside the stage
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

  $('exchange-name').addEventListener('input', (e) => {
    state.name = e.target.value;
    save();
  });

  $('btn-add').addEventListener('click', openAddOverlay);
  $('btn-add-cancel').addEventListener('click', closeAddOverlay);

  $('btn-add-confirm').addEventListener('click', confirmAddGuest);
  $('guest-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('gift-name').focus(); });
  $('gift-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') confirmAddGuest(); });

  $('btn-draw-start').addEventListener('click', () => {
    if (state.participants.length < 2) return;
    state.assignments = computeAssignments();
    state.phase = 'draw';
    for (const p of state.participants) p.drawnGiverId = null;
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

  $('btn-celebration-close').addEventListener('click', closeCelebration);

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

startSnow($('snow'), { reduced: reducedMotion });
buildGarland();

const santa = new SantaCorner($('santa-corner'));
syncSantaBag();

const avatarEditor = new PixelEditor($('avatar-editor'), {
  grid: randomAvatarGrid(), scale: 16, randomize: randomAvatarGrid,
});
const giftEditor = new PixelEditor($('gift-editor'), {
  grid: randomGiftGrid(), scale: 16, randomize: randomGiftGrid,
});

buildPartChips();
wireEvents();
showScreen(initialScreen());
if (state.phase === 'done') startTreeScene();

