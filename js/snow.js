// snow.js - cozy winter night: snowy landscape, little cabin, and pixel snowfall

const U = 4; // art unit in px for the landscape

export function startSnow(canvas, { reduced = false } = {}) {
  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  let dpr = 1;
  let flakes = [];
  let stars = [];
  let puffs = [];
  let glints = [];
  let bg = null;
  let raf = 0;
  let t = 0;
  let wind = 0;
  let last = performance.now();

  const scene = { windows: [], chimney: null, groundY: 0 };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    build();
  }

  function build() {
    scene.groundY = h - 34;
    scene.windows = [];
    scene.chimney = null;
    bg = prerender();
    flakes = Array.from({ length: Math.max(60, Math.min(190, Math.round((w * h) / 8000))) }, () => newFlake(true));
    stars = Array.from({ length: Math.max(26, Math.round(w / 34)) }, () => ({
      x: Math.random() * w,
      y: Math.random() * Math.max(120, h * 0.6),
      phase: Math.random() * Math.PI * 2,
      speed: 0.3 + Math.random() * 0.9,
      size: Math.random() < 0.18 ? 2 : 1,
    }));
    glints = Array.from({ length: Math.round(w / 30) }, () => ({
      x: Math.random() * w,
      y: scene.groundY + 6 + Math.random() * (h - scene.groundY - 10),
      phase: Math.random() * Math.PI * 2,
    }));
    puffs = [];
  }

  // ---------------- static landscape ----------------

  function prerender() {
    const off = document.createElement('canvas');
    off.width = Math.round(w * dpr);
    off.height = Math.round(h * dpr);
    const c = off.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.imageSmoothingEnabled = false;
    drawLandscape(c);
    return off;
  }

  function drawLandscape(c) {
    const groundY = scene.groundY;

    // moon (top right, away from the cabin)
    drawMoon(c, Math.round(w * 0.84), Math.round(Math.max(70, h * 0.16)));

    // layered hills
    hillBand(c, groundY, 150, '#16213d');
    hillBand(c, groundY, 104, '#1c2a4d');
    hillBand(c, groundY, 62, '#243559');

    // foreground snow
    c.fillStyle = '#2d4270';
    c.fillRect(0, groundY, w, h - groundY);
    c.fillStyle = '#365080';
    c.fillRect(0, groundY + 10, w, h - groundY - 10);
    c.fillStyle = '#405d92';
    c.fillRect(0, groundY + 26, w, h - groundY - 26);

    // snow bumps along the hills
    c.fillStyle = '#243559';
    for (let x = -20; x < w + 20; x += 74) {
      c.fillRect(x, groundY - 6, 40, 6);
      c.fillRect(x + 8, groundY - 10, 22, 4);
    }

    // cabin on the left
    drawCabin(c, 40, groundY + 12);

    // pines
    const pineY = groundY + 14;
    drawPine(c, 26, pineY, 34, '#1d3a30', '#dfe9f5');
    drawPine(c, w * 0.33, pineY + 8, 46, '#1b352c', '#dfe9f5');
    drawPine(c, w * 0.43, pineY + 2, 26, '#1d3a30', '#e8effa');
    drawPine(c, w * 0.62, pineY + 12, 38, '#1b352c', '#dfe9f5');
    if (w > 720) {
      drawPine(c, w * 0.72, pineY + 4, 22, '#1d3a30', '#e8effa');
    }

    // snowman next to the cabin
    drawSnowman(c, 178, groundY + 22);

    // foreground drift
    c.fillStyle = '#4a689e';
    for (let x = -30; x < w + 30; x += 96) {
      c.fillRect(x, h - 12, 60, 12);
      c.fillRect(x + 14, h - 20, 30, 8);
    }
  }

  function drawMoon(c, mx, my) {
    const r = 5;
    c.fillStyle = '#f4ecd2';
    for (let y = -r; y <= r; y++) {
      const half = Math.round(Math.sqrt(r * r - y * y));
      c.fillRect(mx - half * 4, my + y * 4, half * 8, 4);
    }
    c.fillStyle = '#d9d0b4';
    c.fillRect(mx - 8, my - 6, 8, 8);
    c.fillRect(mx + 4, my + 6, 6, 6);
    c.fillRect(mx - 2, my + 14, 5, 5);
    // soft halo
    c.globalAlpha = 0.08;
    c.fillStyle = '#f4ecd2';
    c.fillRect(mx - 44, my - 44, 88, 88);
    c.globalAlpha = 1;
  }

  function hillBand(c, groundY, height, color) {
    c.fillStyle = color;
    const layers = Math.ceil(height / 6);
    for (let i = 0; i < layers; i++) {
      const tt = i / layers;
      const y = groundY - (i + 1) * 6;
      const offset = Math.round(Math.sin(i * 0.9) * 30);
      c.fillRect(0, y, w, 6);
      // scallops
      for (let x = -40 + offset; x < w + 40; x += 120) {
        c.fillRect(x, y - 4, 70, 4);
      }
      void tt;
    }
  }

  function drawPine(c, x, baseY, height, dark, snow) {
    const step = 6;
    const layers = Math.max(3, Math.floor(height / 12));
    for (let i = 0; i < layers; i++) {
      const tt = i / layers;
      const half = Math.round(((height / 2) * (0.35 + tt * 0.75)) / 2) * 2;
      const y = baseY - height + i * step * 1.6;
      c.fillStyle = dark;
      c.fillRect(Math.round(x - half), Math.round(y), half * 2, 5);
      c.fillStyle = snow;
      c.fillRect(Math.round(x - half), Math.round(y), half * 2, 2);
    }
    c.fillStyle = dark;
    c.fillRect(Math.round(x - 2), Math.round(baseY - 8), 4, 8);
  }

  function drawSnowman(c, x, baseY) {
    const P = 3;
    const R = (px, py, pw, ph, col) => { c.fillStyle = col; c.fillRect(x + px * P, baseY + py * P, pw * P, ph * P); };
    // bottom ball
    R(0, -3, 6, 3, '#dfe9f5');
    R(1, -4, 4, 1, '#dfe9f5');
    // middle ball
    R(1, -7, 4, 3, '#eaf1fb');
    // head
    R(1.5, -9, 3, 2, '#f4f8ff');
    // eyes + mouth
    R(2, -8.5, 0.5, 0.5, '#221a2e');
    R(3.5, -8.5, 0.5, 0.5, '#221a2e');
    // carrot
    R(2.5, -8, 1, 0.5, '#e07b39');
    // scarf
    R(1, -7, 4, 0.7, '#e63946');
    R(3.5, -6.3, 1, 1.4, '#e63946');
    // hat
    R(1.2, -10, 3.6, 0.5, '#221a2e');
    R(1.8, -11, 2.4, 1, '#221a2e');
    // stick arms
    R(-1, -6.5, 2, 0.4, '#6b4c33');
    R(5, -6.5, 2, 0.4, '#6b4c33');
  }

  function drawCabin(c, x, baseY) {
    const R = (ux, uy, uw, uh, col) => {
      c.fillStyle = col;
      c.fillRect(x + ux * U, baseY + uy * U, uw * U, uh * U);
    };
    const line = (ux, uy, uw, col) => {
      c.fillStyle = col;
      c.fillRect(x + ux * U, baseY + uy * U, uw * U, 1);
    };

    // body
    R(0, -11, 20, 11, '#6b4c33');
    for (let yy = -9; yy <= -1; yy += 2) line(0.4, yy, 19.2, '#5a3f2a');
    R(18, -11, 2, 11, '#573c28');

    // roof (snowy triangle)
    for (let i = 0; i < 10; i++) {
      const half = i + 1.4;
      R(10 - half, -12 - i, half * 2, 1, '#e8eefc');
    }
    R(-2, -12, 24, 1.2, '#dfe9f5');
    // icicles
    c.fillStyle = '#9fd3e6';
    for (let ix = 0; ix < 20; ix += 3) {
      c.fillRect(x + ix * U - 2, baseY - 12 * U + 2, 2, 4 + ((ix * 7) % 5));
    }

    // chimney
    R(3, -21, 3, 7, '#8b5e3c');
    R(2.6, -21.6, 3.8, 1, '#4a3123');
    R(3, -21, 3, 0.8, '#e8eefc');
    scene.chimney = { x: x + 4.5 * U, y: baseY - 22 * U };

    // windows
    const win = (wx) => {
      R(wx, -8, 4, 4, '#ffd27a');
      R(wx + 1.6, -8, 0.8, 4, '#5a3f2a');
      R(wx, -6.4, 4, 0.8, '#5a3f2a');
      R(wx - 0.6, -8.6, 5.2, 1.2, '#4a3123');
      R(wx - 0.6, -4.6, 5.2, 0.6, '#4a3123');
      // curtains
      R(wx, -8, 1, 1.4, '#e63946');
      R(wx + 3, -8, 1, 1.4, '#e63946');
      scene.windows.push({ x: x + wx * U, y: baseY - 8 * U, w: 4 * U, h: 4 * U });
    };
    win(3);
    win(13);

    // door
    R(8, -8, 4, 8, '#4a3123');
    R(8.6, -7.4, 2.8, 7.4, '#6b4c33');
    c.fillStyle = '#f5c542';
    c.fillRect(x + 10.6 * U, baseY - 4 * U, 2, 2);
    // wreath
    R(9.2, -7.2, 2, 2, '#2e6b44');
    R(9.8, -6.8, 0.8, 0.8, '#e63946');

    // snow on the ground around the cabin
    c.fillStyle = '#4a689e';
    c.fillRect(x - 14, baseY - 4, 20 * U, 6);
  }

  // ---------------- dynamic bits ----------------

  function newFlake(anywhere) {
    const depth = Math.random();
    const big = depth > 0.86;
    return {
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -6,
      size: big ? 4 : depth < 0.35 ? 1 : depth < 0.72 ? 2 : 3,
      speed: 10 + depth * 40,
      sway: 5 + Math.random() * 15,
      swaySpeed: 0.25 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.22 + depth * 0.6,
      big,
    };
  }

  function spawnPuff() {
    if (!scene.chimney) return;
    puffs.push({
      x: scene.chimney.x + (Math.random() - 0.5) * 4,
      y: scene.chimney.y,
      vy: 8 + Math.random() * 6,
      vx: 3 + Math.random() * 4,
      life: 0,
      max: 3.4 + Math.random() * 1.6,
      size: 2 + Math.floor(Math.random() * 2),
    });
  }

  function draw(dt) {
    t += dt;
    wind = 10 + 12 * Math.sin(t * 0.12);

    // baked landscape
    ctx.clearRect(0, 0, w, h);
    if (bg) ctx.drawImage(bg, 0, 0, w, h);

    // twinkling stars
    for (const s of stars) {
      const tw = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      ctx.globalAlpha = tw * 0.75;
      ctx.fillStyle = '#ffe9b8';
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
      if (s.size === 2) {
        ctx.globalAlpha = tw * 0.35;
        ctx.fillRect(Math.round(s.x) - 1, Math.round(s.y) + 1, 4, 1);
        ctx.fillRect(Math.round(s.x) + 1, Math.round(s.y) - 1, 1, 4);
      }
    }
    ctx.globalAlpha = 1;

    // warm window glow
    for (const win of scene.windows) {
      const pulse = 0.09 + 0.05 * Math.sin(t * 2.2 + win.x * 0.05);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#ffd27a';
      ctx.fillRect(win.x - U * 2, win.y - U * 2, win.w + U * 4, win.h + U * 4);
    }
    ctx.globalAlpha = 1;

    // chimney smoke
    if (!reduced && Math.random() < dt * 1.1) spawnPuff();
    for (const p of puffs) {
      p.life += dt;
      p.x += (p.vx + Math.sin(t * 2 + p.y * 0.05) * 3) * dt;
      p.y -= p.vy * dt;
    }
    puffs = puffs.filter((p) => p.life < p.max);
    for (const p of puffs) {
      const k = p.life / p.max;
      ctx.globalAlpha = (1 - k) * 0.4;
      ctx.fillStyle = '#aebfd8';
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size + Math.floor(k * 3), p.size + Math.floor(k * 3));
      ctx.globalAlpha = (1 - k) * 0.22;
      ctx.fillRect(Math.round(p.x) + 3, Math.round(p.y) + 3, p.size + 2, p.size + 2);
    }
    ctx.globalAlpha = 1;

    // snow glints on the ground
    for (const gl of glints) {
      const tw = 0.5 + 0.5 * Math.sin(t * 1.6 + gl.phase);
      if (tw < 0.72) continue;
      ctx.globalAlpha = (tw - 0.72) * 3;
      ctx.fillStyle = '#eaf2ff';
      ctx.fillRect(Math.round(gl.x), Math.round(gl.y), 2, 1);
      ctx.fillRect(Math.round(gl.x) + 0.5, Math.round(gl.y) - 0.5, 1, 2);
    }
    ctx.globalAlpha = 1;

    // falling snow
    for (const f of flakes) {
      f.y += f.speed * dt;
      f.x += (wind * (f.speed / 45) + Math.sin(t * f.swaySpeed + f.phase) * f.sway * 0.5) * dt;
      if (f.y > h + 6) Object.assign(f, newFlake(false));
      if (f.x < -8) f.x = w + 8;
      if (f.x > w + 8) f.x = -8;
      ctx.globalAlpha = f.alpha;
      ctx.fillStyle = '#ffffff';
      if (f.big) {
        const fx = Math.round(f.x);
        const fy = Math.round(f.y);
        ctx.fillRect(fx + 1, fy, 2, 1);
        ctx.fillRect(fx, fy + 1, 4, 2);
        ctx.fillRect(fx + 1, fy + 3, 2, 1);
      } else {
        ctx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    draw(dt);
    raf = requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  resize();

  if (reduced) {
    draw(0);
  } else {
    raf = requestAnimationFrame(frame);
  }

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
  };
}
