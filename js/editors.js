// editors.js - shared pixel painting widget for avatars and gift boxes

import { PALETTE, renderGrid, gridGet, gridSet, floodFill, clearGrid } from './pixel.js';

const SKIP_COLORS = new Set([0]); // transparent is not offered as a paint color

function luminance(hex) {
  const c = hex.replace('#', '');
  const r = parseInt(c.slice(0, 2), 16) / 255;
  const g = parseInt(c.slice(2, 4), 16) / 255;
  const b = parseInt(c.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export class PixelEditor {
  constructor(root, opts) {
    this.root = root;
    this.grid = opts.grid;
    this.scale = opts.scale || 22;
    this.onChange = opts.onChange || (() => {});
    this.randomize = opts.randomize || null;
    this.tools = opts.tools || ['brush', 'eraser', 'fill'];
    this.tool = this.tools[0];
    this.color = opts.defaultColor || 7;
    this.mirror = false;
    this.painting = false;
    this.lastCell = null;
    this.build();
    this.render();
  }

  build() {
    const root = this.root;
    root.innerHTML = '';
    root.classList.add('pixel-editor');

    const wrap = document.createElement('div');
    wrap.className = 'pe-canvas-wrap';
    this.canvas = document.createElement('canvas');
    wrap.appendChild(this.canvas);
    root.appendChild(wrap);

    // tools
    const toolRow = document.createElement('div');
    toolRow.className = 'pe-row pe-tools';
    const toolLabels = { brush: 'BRUSH', eraser: 'ERASER', fill: 'FILL' };
    this.toolButtons = {};
    for (const t of this.tools) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pe-tool' + (t === this.tool ? ' active' : '');
      b.textContent = toolLabels[t] || t.toUpperCase();
      b.addEventListener('click', () => this.setTool(t));
      toolRow.appendChild(b);
      this.toolButtons[t] = b;
    }
    const mirrorBtn = document.createElement('button');
    mirrorBtn.type = 'button';
    mirrorBtn.className = 'pe-tool';
    mirrorBtn.textContent = 'MIRROR';
    mirrorBtn.addEventListener('click', () => {
      this.mirror = !this.mirror;
      mirrorBtn.classList.toggle('active', this.mirror);
    });
    toolRow.appendChild(mirrorBtn);
    root.appendChild(toolRow);

    // palette
    const pal = document.createElement('div');
    pal.className = 'pe-palette';
    this.swatches = [];
    PALETTE.forEach((hex, i) => {
      if (SKIP_COLORS.has(i)) return;
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.className = 'pe-swatch';
      sw.style.background = hex;
      sw.style.color = luminance(hex) > 0.62 ? '#221a2e' : '#ffffff';
      sw.title = hex;
      sw.addEventListener('click', () => this.setColor(i));
      pal.appendChild(sw);
      this.swatches[i] = sw;
    });
    this.currentChip = document.createElement('span');
    this.currentChip.className = 'pe-current';
    this.currentChip.title = 'current color';
    pal.appendChild(this.currentChip);
    root.appendChild(pal);

    // actions
    const actions = document.createElement('div');
    actions.className = 'pe-row pe-actions';
    if (this.randomize) {
      const rnd = document.createElement('button');
      rnd.type = 'button';
      rnd.className = 'pe-action';
      rnd.textContent = 'SURPRISE ME';
      rnd.addEventListener('click', () => this.doRandomize());
      actions.appendChild(rnd);
    }
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'pe-action';
    clear.textContent = 'CLEAR';
    clear.addEventListener('click', () => {
      clearGrid(this.grid);
      this.render();
      this.onChange(this.grid);
    });
    actions.appendChild(clear);
    root.appendChild(actions);

    this.bindCanvas();
    this.setColor(this.color);
  }

  bindCanvas() {
    const c = this.canvas;
    const cellFromEvent = (e) => {
      const rect = c.getBoundingClientRect();
      const x = Math.floor(((e.clientX - rect.left) / rect.width) * this.grid.w);
      const y = Math.floor(((e.clientY - rect.top) / rect.height) * this.grid.h);
      if (x < 0 || y < 0 || x >= this.grid.w || y >= this.grid.h) return null;
      return { x, y };
    };

    c.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.painting = true;
      try { c.setPointerCapture(e.pointerId); } catch { /* synthetic or unsupported pointer */ }
      const cell = cellFromEvent(e);
      if (cell) this.paint(cell.x, cell.y);
    });
    c.addEventListener('pointermove', (e) => {
      if (!this.painting) return;
      const cell = cellFromEvent(e);
      if (!cell) return;
      if (this.lastCell && (this.tool === 'brush' || this.tool === 'eraser')) {
        // interpolate so fast drags leave no gaps
        const { x: x0, y: y0 } = this.lastCell;
        const { x: x1, y: y1 } = cell;
        const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
        for (let i = 1; i <= steps; i++) {
          this.paint(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps));
        }
      } else {
        this.paint(cell.x, cell.y);
      }
      this.lastCell = cell;
    });
    const stop = () => { this.painting = false; this.lastCell = null; };
    c.addEventListener('pointerup', stop);
    c.addEventListener('pointercancel', stop);
  }

  paint(x, y) {
    const value = this.tool === 'eraser' ? 0 : this.color;
    if (this.tool === 'fill') {
      floodFill(this.grid, x, y, value);
    } else {
      gridSet(this.grid, x, y, value);
      if (this.mirror) gridSet(this.grid, this.grid.w - 1 - x, y, value);
    }
    this.render();
    this.onChange(this.grid);
  }

  setTool(t) {
    this.tool = t;
    for (const [k, b] of Object.entries(this.toolButtons)) b.classList.toggle('active', k === t);
  }

  setColor(i) {
    this.color = i;
    this.swatches.forEach((sw, idx) => {
      if (!sw) return;
      sw.classList.toggle('active', idx === i);
      sw.textContent = idx === i ? '✓' : '';
    });
    const hex = PALETTE[i] || '#ffffff';
    this.currentChip.style.background = hex;
    this.currentChip.style.color = luminance(hex) > 0.62 ? '#221a2e' : '#ffffff';
    this.currentChip.textContent = hex.toUpperCase();
    if (this.tool === 'eraser') this.setTool('brush');
  }

  doRandomize() {
    const g = this.randomize();
    this.grid.w = g.w;
    this.grid.h = g.h;
    this.grid.data = g.data.slice();
    this.render();
    this.onChange(this.grid);
  }

  render() {
    renderGrid(this.canvas, this.grid, this.scale);
  }

  getGrid() { return this.grid; }
}
