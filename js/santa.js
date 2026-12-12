// santa.js - the little Santa in the corner whose bag fills up with every gift

import { SANTA, SACK, drawMiniGift } from './sprites.js';
import { drawGrid } from './pixel.js';

const W = 170;
const H = 168;

const IDLE_LINES = [
  'Ho ho ho!',
  'Merry & bright ✦',
  'What a cozy bag…',
  'Someone is getting warm socks…',
  'The reindeer are resting.',
];

export class SantaCorner {
  constructor(root) {
    this.root = root;
    root.innerHTML = '<canvas class="santa-canvas"></canvas><div class="santa-bubble" role="status"></div>';
    this.canvas = root.querySelector('canvas');
    this.bubble = root.querySelector('.santa-bubble');
    this.gifts = [];
    this.t = 0;
    this.last = performance.now();
    this.bubbleTimeout = 0;
    this.nextIdle = 16 + Math.random() * 12;
    this.idleClock = 0;
    this.setupCanvas();
    this.boundLoop = this.loop.bind(this);
    requestAnimationFrame(this.boundLoop);
  }

  setupCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    this.canvas.width = W * dpr;
    this.canvas.height = H * dpr;
    this.canvas.style.width = W + 'px';
    this.canvas.style.height = H + 'px';
    this.ctx = this.canvas.getContext('2d');
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  addGift(body, ribbon) {
    this.gifts.push({ body, ribbon, pop: 0 });
    this.say(this.gifts.length === 1
      ? 'First gift in the bag!'
      : `${this.gifts.length} gifts in the bag!`);
  }

  say(text, ms = 2800) {
    this.bubble.textContent = text;
    this.bubble.classList.add('show');
    clearTimeout(this.bubbleTimeout);
    this.bubbleTimeout = setTimeout(() => this.bubble.classList.remove('show'), ms);
  }

  // pixel position of the sack opening, for fly-in animations
  sackAnchor() {
    const rect = this.canvas.getBoundingClientRect();
    return { x: rect.left + 38, y: rect.top + 100 };
  }

  loop(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.t += dt;
    this.idleClock += dt;

    if (this.idleClock > this.nextIdle) {
      this.idleClock = 0;
      this.nextIdle = 16 + Math.random() * 14;
      if (!this.gifts.length || Math.random() < 0.7) {
        this.say(IDLE_LINES[Math.floor(Math.random() * IDLE_LINES.length)]);
      }
    }

    for (const g of this.gifts) {
      if (g.pop < 1) g.pop = Math.min(1, g.pop + dt * 5);
    }

    this.draw();
    requestAnimationFrame(this.boundLoop);
  }

  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, W, H);

    // santa bobs one pixel every ~0.7s for that stop-motion feel
    const bob = Math.floor(this.t / 0.7) % 2 === 0 ? 0 : -1;
    const santaScale = 4;
    const santaX = W - SANTA.w * santaScale - 2;
    const santaY = H - SANTA.h * santaScale + bob;
    drawGrid(ctx, SANTA, santaScale, santaX, santaY);

    // sack
    const sackScale = 4;
    const sackX = 2;
    const sackY = H - SACK.h * sackScale - 4;
    drawGrid(ctx, SACK, sackScale, sackX, sackY);

    // gifts peeking out of the sack
    const slots = [
      [40, 90], [54, 90], [30, 90], [48, 90],
      [36, 101], [50, 101], [26, 101], [42, 101],
    ];
    const visible = this.gifts.slice(-8);
    visible.forEach((g, i) => {
      const [sx, sy] = slots[(i + (8 - visible.length)) % 8];
      const pop = g.pop;
      const lift = Math.round((1 - pop) * 8);
      const jiggle = pop >= 1 ? (Math.floor(this.t * 2 + i) % 2) : 0;
      ctx.globalAlpha = 0.4 + pop * 0.6;
      drawMiniGift(ctx, sx + jiggle, sy + lift, 2, g.body, g.ribbon);
      ctx.globalAlpha = 1;
    });

    if (this.gifts.length > 8) {
      this.text(`x${this.gifts.length}`, 6, H - 12, 8);
    }
  }

  text(str, x, y, size) {
    const ctx = this.ctx;
    ctx.font = `${size}px 'Press Start 2P', monospace`;
    ctx.fillStyle = '#221a2e';
    ctx.fillText(str, x + 1, y + 1);
    ctx.fillStyle = '#fffaf0';
    ctx.fillText(str, x, y);
  }
}
