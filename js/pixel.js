// pixel.js - tiny pixel-grid toolkit shared by every canvas in the app

// Shared Christmas palette. Index 0 is always transparent.
export const PALETTE = [
  'transparent',
  '#221a2e', // 1  ink
  '#fffaf0', // 2  white
  '#ffe8c2', // 3  cream
  '#ffd9b3', // 4  skin light
  '#f0b088', // 5  skin
  '#c47a56', // 6  skin shadow
  '#e63946', // 7  red
  '#94161f', // 8  deep red
  '#3fa96f', // 9  pine
  '#1d5c3e', // 10 deep pine
  '#f5c542', // 11 gold
  '#b07a1f', // 12 amber
  '#8b5e3c', // 13 brown
  '#4a3123', // 14 dark brown
  '#9fd3e6', // 15 ice
  '#516a9c', // 16 night blue
  '#e88ab0', // 17 pink
];

export const COLORS = {
  ink: 1, white: 2, cream: 3, skinL: 4, skin: 5, skinS: 6, red: 7, redDeep: 8,
  pine: 9, pineDeep: 10, gold: 11, amber: 12, brown: 13, darkBrown: 14,
  ice: 15, night: 16, pink: 17,
};

export function color(index) { return PALETTE[index] || 'transparent'; }

// ---------- grid model ----------

export function makeGrid(w, h, fill = 0) {
  return { w, h, data: new Array(w * h).fill(fill) };
}

export function cloneGrid(g) {
  return { w: g.w, h: g.h, data: g.data.slice() };
}

export function gridGet(g, x, y) {
  if (x < 0 || y < 0 || x >= g.w || y >= g.h) return 0;
  return g.data[y * g.w + x];
}

export function gridSet(g, x, y, c) {
  if (x < 0 || y < 0 || x >= g.w || y >= g.h) return;
  g.data[y * g.w + x] = c;
}

export function floodFill(g, x, y, c) {
  const target = gridGet(g, x, y);
  if (target === c) return;
  const stack = [[x, y]];
  const seen = new Set();
  while (stack.length) {
    const [cx, cy] = stack.pop();
    const key = cy * g.w + cx;
    if (seen.has(key)) continue;
    seen.add(key);
    if (cx < 0 || cy < 0 || cx >= g.w || cy >= g.h) continue;
    if (g.data[key] !== target) continue;
    g.data[key] = c;
    stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
  }
}

export function clearGrid(g, fill = 0) { g.data.fill(fill); }

export function randomGridColor(g, exclude = new Set([0])) {
  const used = [...new Set(g.data)].filter((c) => !exclude.has(c));
  return used.length ? used[Math.floor(Math.random() * used.length)] : 0;
}

// Build a grid from string rows + char->paletteIndex map.
export function gridFromRows(rows, map) {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const g = makeGrid(w, h);
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const c = map[ch];
      if (c) gridSet(g, x, y, c);
    });
  });
  return g;
}

// ---------- rendering ----------

export function renderGrid(canvas, g, scale = 1, ox = 0, oy = 0) {
  canvas.width = Math.round(g.w * scale);
  canvas.height = Math.round(g.h * scale);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid(ctx, g, scale, ox, oy);
}

export function drawGrid(ctx, g, scale = 1, ox = 0, oy = 0) {
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      const c = g.data[y * g.w + x];
      if (!c) continue;
      ctx.fillStyle = color(c);
      ctx.fillRect(Math.round(ox + x * scale), Math.round(oy + y * scale), Math.ceil(scale), Math.ceil(scale));
    }
  }
}

// Draw a single palette-colored pixel rect.
export function px(ctx, x, y, c, w = 1, h = 1) {
  if (!c) return;
  ctx.fillStyle = color(c);
  ctx.fillRect(x, y, w, h);
}

// Off-screen sprite cache: render a grid once into an ImageBitmap-like canvas.
export function bakeGrid(g, scale) {
  const c = document.createElement('canvas');
  renderGrid(c, g, scale);
  return c;
}

// Read an image file and return a small data-url so uploads stay tiny.
export function fileToDataUrl(file, max = 320) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('could not read that file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('that file is not an image'));
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        const ctx = c.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
