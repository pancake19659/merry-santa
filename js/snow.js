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
  let bunny = null;
  let shooting = null;
  let nextShoot = 6 + Math.random() * 6;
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
    bunny = { x: -24, dir: 1, wait: 2.5 };
    shooting = null;
    nextShoot = 5 + Math.random() * 7;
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

    // moon
    drawMoon(c, Math.round(w * 0.84), Math.round(Math.max(70, h * 0.16)));

    // far mountains with snowy caps
    drawMountains(c, groundY, w);

    // layered hills
    hillBand(c, groundY, 132, '#16213d');
    hillBand(c, groundY, 92, '#1c2a4d');
    hillBand(c, groundY, 54, '#243559');

    // a warm little town tucked onto the far hill
    drawVillage(c, w, groundY);

    // foreground snow
    c.fillStyle = '#2d4270';
    c.fillRect(0, groundY, w, h - groundY);
    c.fillStyle = '#365080';
    c.fillRect(0, groundY + 10, w, h - groundY - 10);
    c.fillStyle = '#405d92';
    c.fillRect(0, groundY + 26, w, h - groundY - 26);

    // soft snow bumps along the hill line
    c.fillStyle = '#243559';
    for (let x = -20; x < w + 20; x += 74) {
      c.fillRect(x, groundY - 6, 40, 6);
      c.fillRect(x + 8, groundY - 10, 22, 4);
    }

    // cabin on the left
    drawCabin(c, 44, groundY + 12);

    // pines
    const pineY = groundY + 16;
    drawPine(c, Math.round(w * 0.24), pineY + 6, 40, '#1b352c', '#dfe9f5');
    drawPine(c, Math.round(w * 0.33), pineY + 10, 52, '#173027', '#dfe9f5');
    drawPine(c, Math.round(w * 0.42), pineY + 2, 30, '#1d3a30', '#e8effa');
    drawPine(c, Math.round(w * 0.61), pineY + 14, 44, '#173027', '#dfe9f5');
    if (w > 720) {
      drawPine(c, Math.round(w * 0.71), pineY + 6, 26, '#1d3a30', '#e8effa');
      drawPine(c, Math.round(w * 0.78), pineY + 12, 36, '#1b352c', '#dfe9f5');
    }

    // snowman next to the cabin
    drawSnowman(c, 214, groundY + 22);

    // frozen pond with reeds on the right
    scene.pond = { x: Math.round(w * 0.62), y: groundY + 20, w: 120, h: 22 };
    drawPond(c, scene.pond);
    drawReeds(c, scene.pond.x + scene.pond.w - 14, scene.pond.y + 10);
    drawReeds(c, scene.pond.x - 8, scene.pond.y + 14);

    // holly bushes with berries
    drawHollyBush(c, 190, groundY + 16);
    drawHollyBush(c, Math.round(w * 0.47), groundY + 20);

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
    c.globalAlpha = 0.08;
    c.fillStyle = '#f4ecd2';
    c.fillRect(mx - 44, my - 44, 88, 88);
    c.globalAlpha = 1;
  }

  function drawMountains(c, groundY, width) {
    const peaks = [
      [0.08, 76], [0.22, 104], [0.38, 84], [0.52, 118], [0.66, 90], [0.8, 112], [0.93, 80],
    ];
    for (const [fx, ph] of peaks) {
      const cx = Math.round(width * fx);
      for (let i = 0; i < ph / 3; i++) {
        const half = Math.round(i * 2.4);
        c.fillStyle = i > ph / 3 - 6 ? '#1a2747' : '#121c36';
        c.fillRect(cx - half, Math.round(groundY - 46 - i * 3), half * 2, 4);
        if (i > ph / 3 - 7 && i < ph / 3 - 2) {
          c.fillStyle = '#3a4a72';
          c.fillRect(cx - half + 2, Math.round(groundY - 46 - i * 3), Math.max(0, half * 2 - 4), 2);
        }
      }
    }
  }

  function hillBand(c, groundY, height, color) {
    c.fillStyle = color;
    const layers = Math.ceil(height / 6);
    for (let i = 0; i < layers; i++) {
      const y = groundY - (i + 1) * 6;
      const offset = Math.round(Math.sin(i * 0.9) * 30);
      c.fillRect(0, y, w, 6);
      for (let x = -40 + offset; x < w + 40; x += 120) {
        c.fillRect(x, y - 4, 70, 4);
      }
    }
  }

  function drawPond(c, pond) {
    const { x, y, w: pw, h: ph } = pond;
    for (let i = 0; i < ph; i++) {
      const k = Math.sin((Math.PI * (i + 1)) / (ph + 1));
      const half = Math.round((pw / 2) * k);
      c.fillStyle = i < 4 ? '#5d7fb3' : '#4f6fa6';
      c.fillRect(x + pw / 2 - half, y + i, half * 2, 1);
    }
    c.fillStyle = '#7d9ccb';
    c.fillRect(x + pw / 2 - 22, y + 5, 18, 1);
    c.fillRect(x + pw / 2 + 6, y + 9, 14, 1);
    c.fillRect(x + pw / 2 - 12, y + 13, 10, 1);
    // snowy bank
    c.fillStyle = '#4a689e';
    c.fillRect(x - 4, y + ph - 2, pw + 8, 3);
  }

  function drawReeds(c, x, y) {
    c.fillStyle = '#2e4a3f';
    for (let i = 0; i < 5; i++) {
      c.fillRect(x + i * 3, y - 6 - (i % 3) * 3, 1, 6 + (i % 3) * 3);
    }
    c.fillStyle = '#8b5e3c';
    c.fillRect(x + 2, y - 10, 2, 3);
    c.fillRect(x + 8, y - 8, 2, 3);
  }

  function drawHollyBush(c, x, y) {
    c.fillStyle = '#1d3a30';
    [[0, 0, 10, 4], [2, -3, 6, 3], [1, -1, 8, 3]].forEach(([bx, by, bw, bh]) => c.fillRect(x + bx, y + by, bw, bh));
    c.fillStyle = '#2e6b44';
    c.fillRect(x + 2, y - 2, 4, 2);
    c.fillRect(x + 5, y + 1, 3, 2);
    c.fillStyle = '#e63946';
    [[2, -1], [6, -2], [4, 1], [8, 0]].forEach(([bx, by]) => c.fillRect(x + bx, y + by, 1, 1));
  }

  function drawVillage(c, width, groundY) {
    const houses = [
      { fx: 0.27, w: 26, h: 15, wins: 2 },
      { fx: 0.315, w: 18, h: 11, wins: 1 },
      { fx: 0.352, w: 30, h: 18, wins: 2 },
      { fx: 0.408, w: 20, h: 12, wins: 1 },
      { fx: 0.445, w: 34, h: 21, wins: 2, steeple: true },
      { fx: 0.505, w: 22, h: 13, wins: 1 },
      { fx: 0.545, w: 28, h: 17, wins: 2 },
      { fx: 0.592, w: 18, h: 10, wins: 1 },
      { fx: 0.625, w: 26, h: 15, wins: 2 },
      { fx: 0.668, w: 22, h: 12, wins: 1 },
      { fx: 0.71, w: 30, h: 18, wins: 2 },
      { fx: 0.762, w: 18, h: 11, wins: 1 },
      { fx: 0.795, w: 24, h: 14, wins: 2 },
    ];
    for (const hs of houses) {
      const x = Math.round(width * hs.fx);
      const y = groundY + 2 - Math.floor(Math.random() * 3);
      drawHouse(c, x, y, hs.w, hs.h, hs.wins, hs.steeple);
    }
  }

  function drawHouse(c, x, baseY, hw, hh, wins, steeple) {
    const roofH = Math.max(4, Math.round(hh * 0.5));

    // body
    c.fillStyle = '#101c38';
    c.fillRect(x, baseY - hh, hw, hh);
    c.fillStyle = '#0c1530';
    c.fillRect(x, baseY - 2, hw, 2);

    // snowy roof
    const rw = hw + 4;
    for (let i = 0; i < roofH; i++) {
      const k = i / roofH;
      const rww = Math.max(2, Math.round(rw * (1 - k * 0.82)));
      c.fillStyle = k > 0.6 ? '#dfe9f5' : '#101c38';
      c.fillRect(x - 2 + Math.round((rw - rww) / 2), baseY - hh - i, rww, 1);
    }

    // warm windows with a soft halo
    for (let i = 0; i < wins; i++) {
      const wx = x + Math.round(((i + 1) * hw) / (wins + 1)) - 1;
      const wy = baseY - hh + Math.round(hh * 0.32);
      c.globalAlpha = 0.16;
      c.fillStyle = '#ffb86b';
      c.fillRect(wx - 4, wy - 4, 10, 10);
      c.globalAlpha = 1;
      c.fillStyle = '#ffcf6e';
      c.fillRect(wx, wy, 2, 2);
      scene.windows.push({ x: wx, y: wy, w: 2, h: 2 });
    }

    // door
    c.fillStyle = '#0a1229';
    c.fillRect(x + Math.round(hw / 2) - 1, baseY - 4, 3, 4);

    if (steeple) {
      const tw = 8;
      const tx = x + Math.round(hw / 2 - tw / 2);
      c.fillStyle = '#101c38';
      c.fillRect(tx, baseY - hh - 9, tw, 14);
      for (let i = 0; i < 6; i++) {
        c.fillStyle = i > 3 ? '#dfe9f5' : '#101c38';
        c.fillRect(tx + 1 + i, baseY - hh - 15 - i, tw - 2 - i * 2, 1);
      }
      c.fillStyle = '#ffcf6e';
      c.fillRect(tx + 3, baseY - hh - 7, 2, 2);
      scene.windows.push({ x: tx + 3, y: baseY - hh - 7, w: 2, h: 2 });
      c.fillStyle = '#f5c542';
      c.fillRect(tx + 3, baseY - hh - 24, 2, 2);
    }
  }

  function drawPine(c, x, baseY, height, dark, snow) {
    const layers = Math.max(3, Math.round(height / 10));
    const step = height / (layers + 1);
    c.fillStyle = dark;
    c.fillRect(Math.round(x - 2), Math.round(baseY - 6), 4, 6);
    for (let i = 0; i < layers; i++) {
      const tt = i / layers;
      const half = Math.round(height * 0.15 + tt * height * 0.3);
      const y = Math.round(baseY - height + i * step * 0.92);
      c.fillStyle = dark;
      c.fillRect(Math.round(x - half), y, half * 2, Math.round(step * 1.15));
      c.fillRect(Math.round(x - half - 2), y + 2, 2, Math.round(step * 0.5));
      c.fillRect(Math.round(x + half), y + 2, 2, Math.round(step * 0.5));
      c.fillStyle = snow;
      c.fillRect(Math.round(x - half), y, half * 2, 2);
      if (half > 7) c.fillRect(Math.round(x - half + 3), y + 2, half - 4, 1);
    }
    c.fillStyle = dark;
    c.fillRect(Math.round(x - 1), Math.round(baseY - height - 4), 2, 6);
    c.fillStyle = snow;
    c.fillRect(Math.round(x - 1), Math.round(baseY - height - 4), 2, 2);
  }

  function drawSnowman(c, x, baseY) {
    const P = 3;
    const R = (px, py, pw, ph, col) => { c.fillStyle = col; c.fillRect(x + px * P, baseY + py * P, pw * P, ph * P); };
    R(0, -3, 6, 3, '#dfe9f5');
    R(1, -4, 4, 1, '#dfe9f5');
    R(1, -7, 4, 3, '#eaf1fb');
    R(1.5, -9, 3, 2, '#f4f8ff');
    R(2, -8.5, 0.5, 0.5, '#221a2e');
    R(3.5, -8.5, 0.5, 0.5, '#221a2e');
    R(2.5, -8, 1, 0.5, '#e07b39');
    R(1, -7, 4, 0.7, '#e63946');
    R(3.5, -6.3, 1, 1.4, '#e63946');
    R(1.2, -10, 3.6, 0.5, '#221a2e');
    R(1.8, -11, 2.4, 1, '#221a2e');
    R(-1, -6.5, 2, 0.4, '#6b4c33');
    R(5, -6.5, 2, 0.4, '#6b4c33');
  }

  // ---------------- the little cabin ----------------

  function drawCabin(c, x, baseY) {
    // u = quarter-unit precision so every edge lands on a whole pixel (U = 4)
    const R = (ux, uy, uw, uh, col) => {
      c.fillStyle = col;
      c.fillRect(Math.round(x + ux * U), Math.round(baseY + uy * U), Math.round(uw * U), Math.round(uh * U));
    };

    // soft shadow
    R(-3, -0.25, 30, 0.25, 'rgba(6,10,24,0.35)');

    // ---- chimney (behind the roof) ----
    R(16, -26, 3, 13, '#8b5e3c');
    for (let i = 0; i < 10; i++) {
      R(16, -25.5 + i, 3, 0.25, '#6e4a2e');
      R(i % 2 ? 17 : 17.5, -25.5 + i, 0.25, 1, '#6e4a2e');
    }
    R(15.5, -26.5, 4, 0.5, '#4a3123');
    R(15.5, -27, 4, 0.5, '#e3ecfa');
    scene.chimney = { x: x + 17.5 * U, y: baseY - 27 * U };

    // ---- log walls ----
    for (let i = 0; i < 9; i++) {
      const y = -10 + i;
      R(0, y, 22, 1, i % 2 ? '#6b4c33' : '#634529');
      R(0, y + 0.75, 22, 0.25, '#4a3123');
      R(0, y, 22, 0.25, '#7d5a3e');
    }
    // corner posts
    R(0, -10.5, 1, 10, '#573c28');
    R(21, -10.5, 1, 10, '#573c28');
    R(0, -10.5, 1, 0.25, '#3f2c1c');
    R(21, -10.5, 1, 0.25, '#3f2c1c');

    // ---- stone foundation ----
    R(-0.5, -1, 23, 1, '#4d5568');
    R(-0.25, -0.75, 22.5, 0.25, '#697087');
    for (let ix = 0; ix < 22; ix += 1.5) {
      R(ix, -0.75, 0.25, 0.75, '#3a4152');
    }

    // ---- roof (triangle: narrow at the ridge, wide at the eaves) ----
    R(-2, -12, 26, 1, '#3f2c1c');
    R(-2, -11.5, 26, 0.5, '#573c28');
    for (let i = 0; i < 11; i++) {
      const half = 13.5 - i * 1.05;
      R(11 - half, -12 - i, half * 2, 1, '#2c405f');
    }
    for (let i = 0; i < 11; i++) {
      const half = 13.5 - i * 1.05;
      const snowH = i < 7 ? 1 : 0.75;
      R(11 - half, -12 - i, half * 2, snowH, '#e3ecfa');
      if (i >= 4 && i % 3 === 0) R(11 - half + 2, -12 - i + snowH, 2, 0.5, '#d5e3f5');
      if (i % 2 === 0) R(11 + half - 2.5, -12 - i + snowH, 1.5, 0.25, '#cfdff2');
    }
    R(9.5, -22.5, 3, 1, '#eef4fc'); // ridge puff

    // icicles under the eaves
    for (let ix = -1.5; ix < 25; ix += 2.5) {
      const len = 0.75 + (Math.abs(Math.sin(ix * 2.1)) * 1.5);
      R(ix, -11, 0.25, len, '#9fd3e6');
    }

    // ---- windows ----
    const window = (wx) => {
      const wy = -9;
      R(wx, wy, 4, 4, '#ffd27a');
      R(wx + 1.75, wy, 0.5, 4, '#4a3123');
      R(wx, wy + 1.75, 4, 0.5, '#4a3123');
      R(wx - 0.5, wy - 0.5, 5, 0.5, '#3f2c1c');
      R(wx - 0.5, wy, 0.5, 4, '#3f2c1c');
      R(wx + 4, wy, 0.5, 4, '#3f2c1c');
      R(wx - 0.75, wy + 4, 5.5, 0.5, '#3f2c1c');
      R(wx - 0.75, wy + 4, 5.5, 0.25, '#e3ecfa');
      // curtains
      R(wx, wy, 0.75, 1.5, '#e63946');
      R(wx + 3.25, wy, 0.75, 1.5, '#e63946');
      scene.windows.push({ x: x + wx * U, y: baseY + wy * U, w: 4 * U, h: 4 * U });
    };
    window(2);
    window(16);

    // ---- door ----
    R(8.5, -8.5, 5, 8.5, '#3f2c1c');
    R(9, -8, 4, 8, '#6e4a2e');
    for (let i = 1; i < 4; i++) R(9 + i, -8, 0.25, 8, '#573c28');
    R(9, -8, 4, 0.25, '#7d5a3e');
    // little door window
    R(10.25, -6.5, 1.5, 1.5, '#ffd27a');
    R(10.25, -6.5, 1.5, 0.25, '#3f2c1c');
    R(10.9, -6.5, 0.25, 1.5, '#3f2c1c');
    // knob
    R(12.5, -3.75, 0.5, 0.5, '#f5c542');
    // wreath
    R(10.5, -4.5, 2, 0.5, '#2e6b44');
    R(10.5, -2.75, 2, 0.5, '#2e6b44');
    R(10, -4.25, 0.5, 1.5, '#2e6b44');
    R(12.5, -4.25, 0.5, 1.5, '#2e6b44');
    R(11, -5, 0.25, 0.25, '#e63946');
    R(11.75, -5, 0.25, 0.25, '#e63946');
    R(11, -2.75, 1, 0.5, '#e63946');

    // ---- porch + lantern ----
    R(8, -0.25, 6, 0.5, '#9aa5bd');
    R(8.25, 0, 5.5, 0.5, '#7c879f');
    R(14, -6.5, 0.5, 6, '#3f2c1c');
    R(13.5, -7.5, 1.5, 1, '#ffd27a');
    R(13.25, -7.75, 2, 0.25, '#3f2c1c');
    scene.windows.push({ x: x + 13.5 * U, y: baseY - 7.5 * U, w: 1.5 * U, h: 1 * U });

    // ---- stepping stones ----
    [[10.5, 1.1], [9.7, 2.3], [10.9, 3.5], [9.9, 4.7]].forEach(([sx, sy]) => {
      R(sx, sy, 2, 0.6, '#c9d8f2');
      R(sx + 0.25, sy + 0.15, 1.5, 0.3, '#aebfd8');
    });

    // ---- fence ----
    for (let fx = -15; fx < -2; fx += 3) {
      R(fx, -3.5, 1, 3.5, '#573c28');
      R(fx - 0.25, -3.75, 1.5, 0.5, '#e3ecfa');
    }
    R(-15, -2.5, 13, 0.5, '#4a3123');
    R(-15, -1.25, 13, 0.5, '#4a3123');
    for (let fx = 24; fx < 34; fx += 3) {
      R(fx, -3.5, 1, 3.5, '#573c28');
      R(fx - 0.25, -3.75, 1.5, 0.5, '#e3ecfa');
    }
    R(24, -2.5, 10, 0.5, '#4a3123');
    R(24, -1.25, 10, 0.5, '#4a3123');

    // snow drift against the walls
    R(-2, -0.75, 26, 0.75, '#4a689e');
    R(-1, -1, 6, 0.75, '#527099');
    R(18, -1, 6, 0.75, '#527099');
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
      const pulse = 0.10 + 0.05 * Math.sin(t * 2.2 + win.x * 0.05);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#ffd27a';
      ctx.fillRect(win.x - 8, win.y - 8, win.w + 16, win.h + 16);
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

    // a bunny hopping through the snow
    if (bunny && !reduced) {
      bunny.wait -= dt;
      if (bunny.wait <= 0) {
        bunny.x += bunny.dir * 30 * dt;
        if (bunny.x > w + 26) bunny.x = -26;
      }
      const moving = bunny.wait <= 0;
      const hop = moving ? Math.abs(Math.sin(t * 6)) * 4 : 0;
      ctx.fillStyle = 'rgba(6,10,24,0.3)';
      ctx.fillRect(Math.round(bunny.x) + 2, h - 8, 14, 3);
      drawBunny(ctx, Math.round(bunny.x), Math.round(h - 12 - hop), bunny.dir);
    }

    // an occasional shooting star
    if (!reduced) {
      nextShoot -= dt;
      if (!shooting && nextShoot <= 0) {
        shooting = { x: w * (0.25 + Math.random() * 0.5), y: 30 + Math.random() * h * 0.2, life: 1 };
        nextShoot = 9 + Math.random() * 12;
      }
      if (shooting) {
        shooting.x += 150 * dt;
        shooting.y += 55 * dt;
        shooting.life -= dt * 0.55;
        for (let i = 0; i < 7; i++) {
          ctx.globalAlpha = Math.max(0, shooting.life) * (1 - i / 7);
          ctx.fillStyle = '#ffe9b8';
          ctx.fillRect(Math.round(shooting.x - i * 9), Math.round(shooting.y - i * 3.3), 2, 2);
        }
        ctx.globalAlpha = 1;
        if (shooting.life <= 0) shooting = null;
      }
    }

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

function drawBunny(c, x, y, dir) {
  const rows = [
    '...w..w...',
    '...w..w...',
    '..wwwwww..',
    '.wwwwwwwew',
    'wwwwwwwww.',
    '.wwwwwwww.',
    '..ww..ww..',
  ];
  const s = 2;
  rows.forEach((row, ry) => {
    [...row].forEach((ch, rx) => {
      if (ch === '.') return;
      const px = dir > 0 ? rx : rows[0].length - 1 - rx;
      c.fillStyle = ch === 'e' ? '#221a2e' : '#f2f6ff';
      c.fillRect(x + px * s, y + ry * s, s, s);
    });
  });
}
