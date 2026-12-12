// opening.js - the big gift-unwrapping stage, with the gift-giver as the star

import { drawGrid } from './pixel.js';
import { drawReindeer } from './sprites.js';

export const OPENING_W = 640;
export const OPENING_H = 380;
const GROUND = 330;

export function createOpening({ canvas, giver, receiver, giftImage, onBurst }) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = OPENING_W * dpr;
  canvas.height = OPENING_H * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;

  const scene = {
    giver,
    receiver,
    giftImage: giftImage || null,
    onBurst,
    burst: false,
    stars: Array.from({ length: 36 }, () => ({
      x: Math.random() * OPENING_W,
      y: Math.random() * 240,
      p: Math.random() * 6,
      s: 0.4 + Math.random(),
    })),
    confetti: [],
    hearts: [],
    sparkles: [],
    t0: performance.now(),
  };

  let raf = 0;
  const loop = (now) => {
    drawOpeningFrame(ctx, scene, (now - scene.t0) / 1000);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return {
    stop() { cancelAnimationFrame(raf); },
    scene,
  };
}

// happy little face overlay drawn on top of a standard avatar
function drawHappyAvatar(ctx, grid, s, x, y, t, phase) {
  const hop = Math.abs(Math.sin(t * 5 + phase));
  const yy = Math.round(y - hop * 9);

  // ground shadow
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = '#000';
  ctx.fillRect(x + 3, y + grid.h * s - 3, grid.w * s - 6, 5);
  ctx.globalAlpha = 1;

  drawGrid(ctx, grid, s, x, yy);

  const ink = '#221a2e';
  // closed happy eyes ( ^ ^ )
  ctx.fillStyle = ink;
  ctx.fillRect(x + 5 * s, yy + 7 * s, s, s);
  ctx.fillRect(x + 6 * s, yy + 6 * s, s, s);
  ctx.fillRect(x + 7 * s, yy + 7 * s, s, s);
  ctx.fillRect(x + 8 * s, yy + 7 * s, s, s);
  ctx.fillRect(x + 9 * s, yy + 6 * s, s, s);
  ctx.fillRect(x + 10 * s, yy + 7 * s, s, s);
  // open smile
  ctx.fillStyle = '#e63946';
  ctx.fillRect(x + 6.5 * s, yy + 8 * s, 3 * s, s * 1.3);
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(x + 7 * s, yy + 8 * s, 2 * s, s * 0.5);
  // blush
  ctx.fillStyle = '#e88ab0';
  ctx.fillRect(x + 4 * s, yy + 8 * s, s, s);
  ctx.fillRect(x + 11 * s, yy + 8 * s, s, s);

  return yy;
}

export function drawOpeningFrame(ctx, scene, e) {
  const W = OPENING_W;
  const H = OPENING_H;
  const { giver, receiver } = scene;

  // --- night sky ---
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#0b132b');
  grad.addColorStop(0.62, '#1a2748');
  grad.addColorStop(1, '#2a3f68');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // stars
  for (const s of scene.stars) {
    const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(e * s.s + s.p));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillStyle = '#ffe9b8';
    ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
    if (s.s > 1.1) {
      ctx.globalAlpha = tw * 0.3;
      ctx.fillRect(Math.round(s.x) - 1, Math.round(s.y), 3, 1);
      ctx.fillRect(Math.round(s.x), Math.round(s.y) - 1, 1, 3);
    }
  }
  ctx.globalAlpha = 1;

  // moon
  ctx.fillStyle = '#f4ecd2';
  ctx.fillRect(556, 30, 30, 8);
  ctx.fillRect(550, 38, 42, 14);
  ctx.fillRect(556, 52, 30, 8);
  ctx.fillStyle = '#d9d0b4';
  ctx.fillRect(562, 40, 8, 8);
  ctx.fillRect(576, 46, 6, 6);

  // distant pines
  ctx.fillStyle = '#12203d';
  for (const [x, w, h] of [[20, 54, 84], [120, 70, 110], [420, 64, 92], [520, 80, 120]]) {
    for (let i = 0; i < 4; i++) {
      const lw = w * (1 - i * 0.18);
      ctx.fillRect(x + (w - lw) / 2, GROUND - (i + 1) * (h / 5), lw, h / 5 + 2);
    }
  }

  // snow ground
  ctx.fillStyle = '#eef4ff';
  ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = '#c9d8f2';
  for (let x = 0; x < W; x += 12) ctx.fillRect(x, GROUND + ((x / 12) % 2) * 2, 12, 2);
  ctx.fillStyle = '#ffffff';
  for (let x = 6; x < W; x += 24) ctx.fillRect(x, GROUND + 6, 8, 2);

  // --- spotlight on the giver ---
  const giverX = 64;
  const giverScale = 8;
  const giverY = GROUND - giver.avatar.h * giverScale;
  const beam = ctx.createLinearGradient(0, 0, 0, GROUND);
  beam.addColorStop(0, 'rgba(245,197,66,0.0)');
  beam.addColorStop(0.7, 'rgba(245,197,66,0.10)');
  beam.addColorStop(1, 'rgba(245,197,66,0.20)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(giverX + 40, 0);
  ctx.lineTo(giverX + 88, 0);
  ctx.lineTo(giverX + 170, GROUND);
  ctx.lineTo(giverX - 40, GROUND);
  ctx.closePath();
  ctx.fill();

  // golden halo behind the giver
  const haloPulse = 0.5 + 0.5 * Math.sin(e * 2.4);
  const halo = ctx.createRadialGradient(giverX + 64, giverY + 64, 8, giverX + 64, giverY + 64, 96);
  halo.addColorStop(0, `rgba(245,197,66,${0.32 + haloPulse * 0.14})`);
  halo.addColorStop(1, 'rgba(245,197,66,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(giverX - 44, giverY - 40, 216, 216);

  // --- gift box / gift photo ---
  const giftScale = 6;
  const gx = W / 2 - 36;
  const gy = GROUND - 72;
  const box = giver.gift.box;
  const photo = scene.giftImage;

  if (e >= 1.0 && !scene.burst) {
    scene.burst = true;
    burstConfetti(scene, gx + 36, gy + 12);
    scene.onBurst?.();
  }

  if (e < 1.0) {
    const shake = Math.round(Math.sin(e * 46) * 2);
    if (photo) drawGiftPhoto(ctx, photo, gx, gy, 72, shake);
    else if (box) drawGrid(ctx, box, giftScale, gx + shake, gy);
    // wiggly question marks
    ctx.fillStyle = '#f5c542';
    const wob = Math.sin(e * 8) * 3;
    ctx.fillRect(gx + 84 + wob, gy - 14, 6, 6);
    ctx.fillRect(gx + 90 + wob, gy - 8, 6, 8);
    ctx.fillRect(gx + 84 + wob, gy + 2, 6, 6);
  } else if (photo) {
    const pop = Math.min(0.2, (e - 1.0) * 0.5);
    const size = 72 * (1 + pop);
    const pulse = 0.5 + 0.5 * Math.sin(e * 4);
    ctx.globalAlpha = 0.3 + pulse * 0.25;
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(gx - 14, gy - 14, 100, 100);
    ctx.globalAlpha = 1;
    drawGiftPhoto(ctx, photo, gx + 36 - size / 2, gy + 36 - size / 2, size, 0);
  } else if (box) {
    const lift = Math.min(60, (e - 1.0) * 150);
    const lidRows = Math.min(5, box.h - 1);
    const lid = { w: box.w, h: lidRows, data: box.data.slice(0, box.w * lidRows) };
    const body = { w: box.w, h: box.h - lidRows, data: box.data.slice(box.w * lidRows) };

    // glow pouring out of the box
    const pulse = 0.5 + 0.5 * Math.sin(e * 4);
    ctx.globalAlpha = 0.3 + pulse * 0.25;
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(gx - 12, gy - 10, box.w * giftScale + 24, 40);
    ctx.globalAlpha = 1;

    drawGrid(ctx, body, giftScale, gx, gy + lidRows * giftScale);
    drawGrid(ctx, lid, giftScale, gx, gy - lift);
  }

  // --- reindeer dash ---
  if (e > 1.1 && e < 2.7) {
    const run = (e - 1.1) / 1.6;
    const rx = -70 + run * 800;
    drawReindeer(ctx, rx, GROUND - 62, 2, e * 10, e);
    for (let i = 0; i < 5; i++) {
      scene.sparkles.push({
        x: rx - 4 + Math.random() * 12,
        y: GROUND - 30 + Math.random() * 20,
        life: 1,
        gold: Math.random() < 0.6,
      });
    }
  }

  // --- avatars ---
  if (e > 0.12) {
    const k = Math.min(1, (e - 0.12) / 0.5);
    const ease = 1 - Math.pow(1 - k, 3);
    const x = -170 + (giverX + 170) * ease;
    drawHappyAvatar(ctx, giver.avatar, giverScale, Math.round(x), giverY, e, 0);
  }
  if (e > 1.35) {
    const k = Math.min(1, (e - 1.35) / 0.5);
    const ease = 1 - Math.pow(1 - k, 3);
    const x = W + 20 - (W + 20 - 470) * ease;
    drawHappyAvatar(ctx, receiver.avatar, 6, Math.round(x), GROUND - receiver.avatar.h * 6, e, 1.2);
  }

  // --- sparkles ---
  for (const s of scene.sparkles) {
    s.life -= 0.05;
    s.y -= 0.5;
    if (s.life <= 0) continue;
    ctx.globalAlpha = s.life;
    ctx.fillStyle = s.gold ? '#f5c542' : '#fffaf0';
    ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
  }
  scene.sparkles = scene.sparkles.filter((s) => s.life > 0);
  ctx.globalAlpha = 1;

  // occasional gold twinkles around the giver
  if (Math.random() < 0.1 && scene.sparkles.length < 40) {
    scene.sparkles.push({
      x: giverX + Math.random() * 140,
      y: giverY + Math.random() * 120,
      life: 1,
      gold: true,
    });
  }

  // --- confetti ---
  for (const c of scene.confetti) {
    c.vy += 0.11;
    c.x += c.vx;
    c.y += c.vy;
    c.life -= 0.006;
    if (c.life <= 0) continue;
    ctx.globalAlpha = Math.min(1, c.life * 2);
    ctx.fillStyle = c.color;
    ctx.fillRect(Math.round(c.x), Math.round(c.y), c.size, c.size);
  }
  scene.confetti = scene.confetti.filter((c) => c.life > 0);
  ctx.globalAlpha = 1;

  // --- hearts after the reveal ---
  if (e > 1.6 && Math.random() < 0.07) {
    scene.hearts.push({
      x: 130 + Math.random() * 380,
      y: GROUND - 40 - Math.random() * 60,
      life: 1,
      drift: (Math.random() - 0.5) * 0.7,
    });
  }
  for (const h of scene.hearts) {
    h.y -= 0.55;
    h.x += h.drift;
    h.life -= 0.009;
    if (h.life <= 0) continue;
    ctx.globalAlpha = Math.min(1, h.life * 1.7);
    ctx.fillStyle = h.life > 0.5 ? '#e88ab0' : '#e63946';
    ctx.fillRect(Math.round(h.x), Math.round(h.y), 2, 2);
    ctx.fillRect(Math.round(h.x + 3), Math.round(h.y), 2, 2);
    ctx.fillRect(Math.round(h.x + 1), Math.round(h.y + 2), 3, 2);
  }
  scene.hearts = scene.hearts.filter((h) => h.life > 0);
  ctx.globalAlpha = 1;

  // inner snowfall
  for (let i = 0; i < 34; i++) {
    const sx = (i * 97 + e * (8 + (i % 5) * 7)) % W;
    const sy = (i * 53 + e * (12 + (i % 4) * 9)) % H;
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#fff';
    ctx.fillRect(Math.round(sx), Math.round(sy), (i % 3) + 1, (i % 3) + 1);
  }
  ctx.globalAlpha = 1;

  // vignette
  const vg = ctx.createRadialGradient(W / 2, H / 2, H / 2.4, W / 2, H / 2, H);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(4,8,20,0.45)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}

function drawGiftPhoto(ctx, img, x, y, size, shake = 0) {
  // contain-fit the photo in a square, with a chunky gold frame
  const aspect = img.width && img.height ? img.width / img.height : 1;
  const dw = aspect >= 1 ? size : size * aspect;
  const dh = aspect >= 1 ? size / aspect : size;
  const dx = x + shake + (size - dw) / 2;
  const dy = y + (size - dh) / 2;

  ctx.fillStyle = '#f5c542';
  ctx.fillRect(x + shake - 6, y - 6, size + 12, size + 12);
  ctx.fillStyle = '#221a2e';
  ctx.fillRect(x + shake - 3, y - 3, size + 6, size + 6);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

function burstConfetti(scene, x, y) {
  const colors = ['#e63946', '#f5c542', '#3fa96f', '#fffaf0', '#e88ab0', '#9fd3e6'];
  for (let i = 0; i < 70; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1 + Math.random() * 4.4;
    scene.confetti.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 2.4,
      color: colors[i % colors.length],
      size: Math.random() < 0.3 ? 3 : 2,
      life: 1,
    });
  }
}
