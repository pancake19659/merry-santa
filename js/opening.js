// opening.js - the big gift-unwrapping stage, with the gift-giver as the star

import { drawGrid } from './pixel.js';
import { drawReindeer, makeTreeGrid, drawMiniGift } from './sprites.js';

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

// ============================================================
// the cozy christmas living room
// ============================================================

let treeCache = null;

function drawRoom(ctx, e) {
  const W = OPENING_W;
  const H = OPENING_H;

  // ---- wall: warm cream paper over wooden wainscoting ----
  ctx.fillStyle = '#e9d3b0';
  ctx.fillRect(0, 0, W, 300);
  for (let x = 0; x < W; x += 32) {
    ctx.fillStyle = '#e0c69e';
    ctx.fillRect(x + 8, 0, 12, 300);
  }
  // crown moulding
  ctx.fillStyle = '#f3e6cf';
  ctx.fillRect(0, 0, W, 10);
  ctx.fillStyle = '#d8bd93';
  ctx.fillRect(0, 10, W, 4);
  // wainscoting
  ctx.fillStyle = '#6b4c33';
  ctx.fillRect(0, 234, W, 66);
  for (let x = 10; x < W - 10; x += 60) {
    ctx.fillStyle = '#573c28';
    ctx.fillRect(x, 244, 48, 50);
    ctx.fillStyle = '#7a5535';
    ctx.fillRect(x + 4, 248, 40, 42);
  }
  // chair rail
  ctx.fillStyle = '#4a3123';
  ctx.fillRect(0, 230, W, 6);
  ctx.fillStyle = '#8b6844';
  ctx.fillRect(0, 230, W, 2);

  // ---- floor ----
  ctx.fillStyle = '#5b4632';
  ctx.fillRect(0, 300, W, H - 300);
  ctx.fillStyle = '#4a3123';
  for (let y = 300; y < H; y += 16) ctx.fillRect(0, y, W, 2);
  for (let row = 0; row < 6; row++) {
    for (let x = (row % 2) * 40; x < W; x += 80) ctx.fillRect(x, 300 + row * 16, 2, 16);
  }
  ctx.fillStyle = '#3c2a1c';
  ctx.fillRect(0, 292, W, 8);

  // ---- window with a snowy night outside ----
  drawWindow(ctx, e);

  // ---- fireplace ----
  drawFireplace(ctx, e);

  // ---- christmas tree ----
  drawRoomTree(ctx, e);

  // ---- bookshelf against the wall ----
  drawBookshelf(ctx, 374, 300, e);

  // ---- rug ----
  ctx.fillStyle = '#7a1f26';
  ctx.fillRect(206, 316, 248, 48);
  ctx.fillStyle = '#9d1b24';
  ctx.fillRect(212, 322, 236, 36);
  ctx.fillStyle = '#f5c542';
  for (let x = 218; x <= 436; x += 24) {
    ctx.fillRect(x, 322, 12, 3);
    ctx.fillRect(x + 6, 355, 12, 3);
  }
  ctx.fillStyle = '#e0b64f';
  for (let x = 228; x <= 440; x += 48) ctx.fillRect(x, 336, 8, 8);

  // ---- armchair, sleeping cat and a framed picture ----
  drawArmchair(ctx, 196, 300);
  drawCat(ctx, 240, 342, e);
  drawWallPicture(ctx, 72, 42);
  drawWallPicture(ctx, 134, 56, true);

  // ---- string lights across the ceiling ----
  drawStringLights(ctx, e);

  // ---- wall sconces ----
  drawSconce(ctx, 198, 112, e);
  drawSconce(ctx, 442, 112, e);

  // ---- pools of light on the floor ----
  lightPool(ctx, 96, 322, 150, 28, '255,170,80', 0.28);
  lightPool(ctx, 560, 322, 100, 20, '255,210,120', 0.18);
  lightPool(ctx, 320, 318, 110, 16, '255,200,140', 0.12);

  // ---- warm overall glow ----
  const glow = ctx.createRadialGradient(96, 240, 24, 96, 240, 320);
  glow.addColorStop(0, 'rgba(255,166,80,0.24)');
  glow.addColorStop(1, 'rgba(255,166,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // a soft cool moonbeam from the window keeps it from feeling flat
  const moon = ctx.createRadialGradient(296, 100, 10, 296, 100, 200);
  moon.addColorStop(0, 'rgba(159,211,230,0.10)');
  moon.addColorStop(1, 'rgba(159,211,230,0)');
  ctx.fillStyle = moon;
  ctx.fillRect(96, 0, 400, 300);
}

function lightPool(ctx, cx, cy, rx, ry, rgb, alpha) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const gr = ctx.createRadialGradient(0, 0, 4, 0, 0, rx);
  gr.addColorStop(0, `rgba(${rgb},${alpha})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = gr;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

function drawSconce(ctx, x, y, e) {
  // bracket
  ctx.fillStyle = '#3c2a1c';
  ctx.fillRect(x - 1, y + 10, 22, 4);
  ctx.fillRect(x + 2, y + 6, 4, 8);
  // candle
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(x + 3, y - 6, 6, 14);
  // flame
  const fl = Math.sin(e * 10 + x) > 0 ? 0 : 1;
  ctx.fillStyle = '#f5a623';
  ctx.fillRect(x + 5, y - 11 - fl, 3, 6);
  ctx.fillStyle = '#ffe08a';
  ctx.fillRect(x + 6, y - 9 - fl, 1, 3);
  // glow
  const gl = ctx.createRadialGradient(x + 6, y - 6, 2, x + 6, y - 6, 64);
  gl.addColorStop(0, 'rgba(255,190,90,0.34)');
  gl.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = gl;
  ctx.fillRect(x - 58, y - 70, 128, 128);
}

function drawWindow(ctx, e) {
  const wx = 240;
  const wy = 44;
  const ww = 112;
  const wh = 116;

  // frame
  ctx.fillStyle = '#3c2a1c';
  ctx.fillRect(wx - 8, wy - 8, ww + 16, wh + 20);
  // night sky
  ctx.fillStyle = '#0d1633';
  ctx.fillRect(wx, wy, ww, wh);
  // moon
  ctx.fillStyle = '#f4ecd2';
  ctx.fillRect(wx + ww - 34, wy + 14, 14, 4);
  ctx.fillRect(wx + ww - 38, wy + 18, 22, 8);
  ctx.fillRect(wx + ww - 34, wy + 26, 14, 4);
  // a hint of northern lights outside the window
  for (let i = 0; i < 3; i++) {
    ctx.globalAlpha = 0.16 + 0.06 * Math.sin(e * 0.8 + i);
    ctx.fillStyle = i === 0 ? '#5eead4' : i === 1 ? '#3fa96f' : '#9a6bd8';
    const ay = wy + 28 + i * 16 + Math.sin(e * 0.5 + i) * 4;
    for (let x = 0; x < ww; x += 4) {
      const yy = ay + Math.sin(x * 0.08 + e * 0.6 + i) * 5;
      ctx.fillRect(wx + x, Math.round(yy), 4, Math.round(10 + Math.sin(x * 0.1 + i) * 5));
    }
  }
  ctx.globalAlpha = 1;
  // snowy hills outside
  ctx.fillStyle = '#dfe9f5';
  ctx.fillRect(wx, wy + wh - 22, ww, 22);
  ctx.fillStyle = '#c9d8f2';
  ctx.fillRect(wx, wy + wh - 22, ww, 3);
  // falling snow outside
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 14; i++) {
    const sx = wx + ((i * 31 + e * (6 + (i % 3) * 5)) % ww);
    const sy = wy + ((i * 23 + e * (10 + (i % 4) * 6)) % wh);
    ctx.globalAlpha = 0.7;
    ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
  }
  ctx.globalAlpha = 1;
  // mullions
  ctx.fillStyle = '#3c2a1c';
  ctx.fillRect(wx + ww / 2 - 2, wy, 4, wh);
  ctx.fillRect(wx, wy + wh / 2 - 2, ww, 4);
  // curtain rod
  ctx.fillStyle = '#2a1c12';
  ctx.fillRect(wx - 24, wy - 16, ww + 48, 4);
  // curtains
  const curtain = (cx, dir) => {
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#7a1f26' : '#8f1d1d';
      ctx.fillRect(cx + dir * i * 3, wy - 12 + i * 20, 6, 26);
    }
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(cx + dir * 6 - (dir < 0 ? 6 : 0), wy + 58, 8, 4);
  };
  curtain(wx - 20, 1);
  curtain(wx + ww + 14, -1);
  // sill + candle
  ctx.fillStyle = '#4a3123';
  ctx.fillRect(wx - 12, wy + wh + 6, ww + 24, 6);
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(wx + 14, wy + wh - 12, 6, 18);
  ctx.fillStyle = '#f5a623';
  ctx.fillRect(wx + 16, wy + wh - 17 - (Math.sin(e * 9) > 0 ? 1 : 0), 2, 5);
}

function drawFireplace(ctx, e) {
  const x = 18;
  const w = 156;

  // brick surround
  ctx.fillStyle = '#6e4a3a';
  ctx.fillRect(x, 128, w, 172);
  ctx.fillStyle = '#5a3a2c';
  for (let y = 142; y < 300; y += 14) {
    ctx.fillRect(x, y, w, 2);
    for (let bx = x + ((y / 14) % 2 ? 0 : 14); bx < x + w; bx += 28) ctx.fillRect(bx, y - 14, 2, 14);
  }
  // mantel
  ctx.fillStyle = '#3c2a1c';
  ctx.fillRect(x - 10, 120, w + 20, 12);
  ctx.fillStyle = '#573c28';
  ctx.fillRect(x - 10, 120, w + 20, 4);

  // firebox
  ctx.fillStyle = '#120d10';
  ctx.fillRect(x + 26, 176, w - 52, 124);
  ctx.fillRect(x + 36, 168, w - 72, 12);

  // hearth
  ctx.fillStyle = '#4d4356';
  ctx.fillRect(x - 6, 296, w + 12, 10);
  ctx.fillStyle = '#5a5066';
  ctx.fillRect(x - 6, 296, w + 12, 3);

  // logs
  ctx.fillStyle = '#4a3123';
  ctx.fillRect(x + 40, 276, 60, 10);
  ctx.fillStyle = '#5b3f28';
  ctx.fillRect(x + 34, 268, 72, 10);

  // flames
  const baseY = 278;
  for (let i = 0; i < 8; i++) {
    const fx = x + 36 + i * 10;
    const hgt = 26 + Math.sin(e * (7 + i * 0.6) + i * 1.9) * 12 + (i % 2) * 10;
    ctx.fillStyle = '#d94f1e';
    ctx.fillRect(fx, baseY - hgt, 10, hgt);
    ctx.fillStyle = '#f5a623';
    ctx.fillRect(fx + 2, baseY - hgt * 0.72, 6, hgt * 0.72);
    ctx.fillStyle = '#ffe08a';
    ctx.fillRect(fx + 3, baseY - hgt * 0.4, 4, hgt * 0.4);
  }
  // fire glow
  const fg = ctx.createRadialGradient(x + w / 2, 262, 8, x + w / 2, 262, 230);
  fg.addColorStop(0, `rgba(255,150,60,${0.3 + Math.sin(e * 6) * 0.05})`);
  fg.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = fg;
  ctx.fillRect(x - 160, 100, w + 320, 280);

  // embers
  for (let i = 0; i < 6; i++) {
    const ph = (e * 0.5 + i * 0.37) % 1;
    const ex = x + 50 + Math.sin(e * 3 + i * 2) * 14 + i * 12;
    const ey = 270 - ph * 90;
    ctx.globalAlpha = (1 - ph) * 0.8;
    ctx.fillStyle = '#ffcf6e';
    ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2);
  }
  ctx.globalAlpha = 1;

  // garland on the mantel
  for (let gx = x - 6; gx < x + w + 6; gx += 8) {
    ctx.fillStyle = '#1d5c3e';
    ctx.fillRect(gx, 116 + Math.round(Math.sin(gx * 0.3) * 3), 10, 8);
  }
  ctx.fillStyle = '#e63946';
  for (let gx = x + 2; gx < x + w + 4; gx += 22) {
    ctx.fillRect(gx, 118 + Math.round(Math.sin(gx * 0.3) * 3), 3, 3);
  }

  // stockings
  stocking(ctx, x + 30, '#e63946');
  stocking(ctx, x + 70, '#3fa96f');
  stocking(ctx, x + 110, '#ffcf6e');

  // candles on the mantel
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(x + 8, 104, 5, 16);
  ctx.fillRect(x + w - 14, 104, 5, 16);
  const flick = Math.sin(e * 9) > 0 ? 1 : 0;
  ctx.fillStyle = '#f5a623';
  ctx.fillRect(x + 10, 98 - flick, 2, 6);
  ctx.fillRect(x + w - 12, 98 - flick, 2, 6);
}

function stocking(ctx, sx, col) {
  ctx.fillStyle = col;
  ctx.fillRect(sx, 132, 12, 18);
  ctx.fillRect(sx - 4, 146, 16, 10);
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(sx, 132, 12, 5);
}

function drawRoomTree(ctx, e) {
  if (!treeCache) treeCache = makeTreeGrid();
  const s = 7;
  const x = 512;
  const y = 300 - treeCache.h * s;
  drawGrid(ctx, treeCache, s, x, y);

  // twinkling lights
  const spots = [[3, 5], [10, 8], [6, 10], [9, 12], [4, 13], [8, 15], [5, 7]];
  spots.forEach(([gx, gy], i) => {
    const tw = 0.5 + 0.5 * Math.sin(e * 3 + i * 1.4);
    const col = ['#ffcf6e', '#e63946', '#9fd3e6', '#f5c542'][i % 4];
    // glow
    ctx.globalAlpha = 0.10 + tw * 0.16;
    ctx.fillStyle = col;
    ctx.fillRect(x + gx * s - 5, y + gy * s - 5, 14, 14);
    // light
    ctx.globalAlpha = 0.5 + tw * 0.5;
    ctx.fillStyle = col;
    ctx.fillRect(x + gx * s, y + gy * s, 4, 4);
  });
  ctx.globalAlpha = 1;

  // star on top
  ctx.globalAlpha = 0.7 + 0.3 * Math.sin(e * 2.4);
  ctx.fillStyle = '#ffe08a';
  ctx.fillRect(x + 7 * s - 4, y - 6, 10, 4);
  ctx.fillRect(x + 7 * s - 1, y - 9, 4, 10);
  ctx.globalAlpha = 1;

  // presents under the tree
  drawMiniGift(ctx, x + 8, 272, 4, 7, 11);
  drawMiniGift(ctx, x + 42, 276, 4, 9, 2);
  drawMiniGift(ctx, x + 78, 268, 4, 11, 7);
}

function drawStringLights(ctx, e) {
  const colors = ['#e63946', '#f5c542', '#3fa96f', '#9fd3e6', '#e88ab0'];
  const points = [];
  for (let x = -10; x <= 650; x += 16) {
    const y = 14 + Math.sin((x / 650) * Math.PI) * 18;
    points.push([x, y]);
  }
  ctx.fillStyle = '#2a1c12';
  points.forEach(([x, y]) => ctx.fillRect(x, y, 16, 2));
  points.forEach(([x, y], i) => {
    if (i % 2) return;
    const tw = 0.5 + 0.5 * Math.sin(e * 3 + i);
    const col = colors[Math.floor(i / 2) % colors.length];
    // soft glow around the bulb
    ctx.globalAlpha = 0.10 + tw * 0.14;
    ctx.fillStyle = col;
    ctx.fillRect(x, y - 4, 14, 16);
    // the bulb itself
    ctx.globalAlpha = 0.55 + tw * 0.45;
    ctx.fillStyle = col;
    ctx.fillRect(x + 5, y + 2, 4, 6);
    ctx.globalAlpha = 1;
  });
}

function drawBookshelf(ctx, x, baseY, e) {
  const w = 68;
  const h = 150;
  const y = baseY - h;

  // frame
  ctx.fillStyle = '#3c2a1c';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#241710';
  ctx.fillRect(x + 5, y + 6, w - 10, h - 12);

  // shelves of books
  const bookCols = ['#e63946', '#3fa96f', '#f5c542', '#9fd3e6', '#e88ab0', '#8b5e3c'];
  const shelfY = [y + 46, y + 86, y + 126];
  shelfY.forEach((sy, si) => {
    let bx = x + 8;
    let bi = si * 3;
    while (bx < x + w - 12) {
      const bw = 4 + ((bi * 7) % 5);
      const bh = 18 + ((bi * 5) % 14);
      ctx.fillStyle = bookCols[bi % bookCols.length];
      ctx.fillRect(bx, sy - bh, bw, bh);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(bx + bw - 1, sy - bh, 1, bh);
      bx += bw + 1;
      bi++;
    }
    ctx.fillStyle = '#4a3123';
    ctx.fillRect(x + 5, sy, w - 10, 4);
  });

  // top board
  ctx.fillStyle = '#4a3123';
  ctx.fillRect(x - 3, y - 4, w + 6, 6);

  // oil lamp on top
  const lx = x + w / 2;
  const ly = y - 4;
  const flick = Math.sin(e * 8 + 1) > 0 ? 0 : 1;
  ctx.fillStyle = '#b07a1f';
  ctx.fillRect(lx - 5, ly - 6, 10, 6);
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(lx - 7, ly - 22, 14, 16);
  ctx.fillStyle = '#ffe08a';
  ctx.fillRect(lx - 5, ly - 20, 10, 12);
  ctx.fillStyle = '#f5a623';
  ctx.fillRect(lx - 1, ly - 25 - flick, 2, 4);
  const gl = ctx.createRadialGradient(lx, ly - 16, 2, lx, ly - 16, 64);
  gl.addColorStop(0, 'rgba(255,200,110,0.35)');
  gl.addColorStop(1, 'rgba(255,200,110,0)');
  ctx.fillStyle = gl;
  ctx.fillRect(lx - 64, ly - 80, 128, 128);
}

function drawArmchair(ctx, x, baseY) {
  const w = 72;
  const h = 62;
  const y = baseY - h;

  // legs
  ctx.fillStyle = '#3c2a1c';
  ctx.fillRect(x + 6, baseY - 8, 6, 8);
  ctx.fillRect(x + w - 12, baseY - 8, 6, 8);
  // base
  ctx.fillStyle = '#7a1f26';
  ctx.fillRect(x + 2, baseY - 22, w - 4, 14);
  // backrest with soft corners
  ctx.fillStyle = '#8f1d1d';
  ctx.fillRect(x + 10, y, w - 20, 8);
  ctx.fillRect(x + 6, y + 8, w - 12, h - 30);
  // inner cushion
  ctx.fillStyle = '#a8242e';
  ctx.fillRect(x + 12, y + 10, w - 24, 26);
  // seat cushion
  ctx.fillStyle = '#b02a35';
  ctx.fillRect(x + 8, baseY - 32, w - 16, 12);
  ctx.fillStyle = '#8f1d1d';
  ctx.fillRect(x + 8, baseY - 21, w - 16, 3);
  // rolled armrests
  ctx.fillStyle = '#7a1f26';
  ctx.fillRect(x, baseY - 36, 10, 14);
  ctx.fillRect(x + w - 10, baseY - 36, 10, 14);
  ctx.fillStyle = '#a8242e';
  ctx.fillRect(x, baseY - 38, 10, 4);
  ctx.fillRect(x + w - 10, baseY - 38, 10, 4);
  // throw pillow
  ctx.fillStyle = '#fff6e3';
  ctx.fillRect(x + 20, baseY - 46, 14, 12);
  ctx.fillStyle = '#e63946';
  ctx.fillRect(x + 26, baseY - 42, 3, 3);
}

function drawCat(ctx, x, y, e) {
  const breathe = Math.sin(e * 2) > 0 ? 1 : 0;
  // curled-up orange cat
  ctx.fillStyle = '#d98a3d';
  ctx.fillRect(x, y, 20, 8);
  ctx.fillRect(x + 2, y - 3, 16, 6);
  ctx.fillRect(x + 12, y - 5 + breathe, 7, 6);
  // ears
  ctx.fillRect(x + 12, y - 7 + breathe, 2, 2);
  ctx.fillRect(x + 17, y - 7 + breathe, 2, 2);
  // stripes
  ctx.fillStyle = '#b06a28';
  ctx.fillRect(x + 5, y - 2, 2, 5);
  ctx.fillRect(x + 9, y - 2, 2, 5);
  // tail curl
  ctx.fillStyle = '#d98a3d';
  ctx.fillRect(x - 4, y + 2, 6, 3);
  ctx.fillRect(x - 6, y - 2, 3, 6);
  // closed eyes
  ctx.fillStyle = '#221a2e';
  ctx.fillRect(x + 14, y - 2 + breathe, 1, 1);
  ctx.fillRect(x + 17, y - 2 + breathe, 1, 1);
}

function drawWallPicture(ctx, x, y, small = false) {
  const w = small ? 26 : 30;
  const h = small ? 22 : 26;
  // frame
  ctx.fillStyle = '#b07a1f';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = '#f5c542';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  // canvas: tiny snowy evening
  ctx.fillStyle = '#1a2748';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  // moon
  ctx.fillStyle = '#f4ecd2';
  ctx.fillRect(x + w - 9, y + 5, 5, 2);
  ctx.fillRect(x + w - 11, y + 7, 9, 4);
  // tree
  ctx.fillStyle = '#1d5c3e';
  ctx.fillRect(x + Math.round(w / 2) - 1, y + 9, 2, h - 12);
  ctx.fillRect(x + Math.round(w / 2) - 4, y + 13, 8, 2);
  ctx.fillRect(x + Math.round(w / 2) - 6, y + 16, 12, 2);
  ctx.fillRect(x + Math.round(w / 2) - 8, y + 19, 16, 2);
  // snow
  ctx.fillStyle = '#dfe9f5';
  ctx.fillRect(x + 2, y + h - 5, w - 4, 3);
}

export function drawOpeningFrame(ctx, scene, e) {
  const W = OPENING_W;
  const H = OPENING_H;
  const { giver, receiver } = scene;

  // --- cozy christmas living room ---
  drawRoom(ctx, e);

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
    drawReindeer(ctx, rx, GROUND - 40, 2, e * 10, e);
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
  if (e > 1.35 && receiver && receiver.avatar) {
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
