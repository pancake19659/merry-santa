// sprites.js - hand-made pixel sprites and cozy little generators

import { makeGrid, gridFromRows, gridSet, gridGet, px, color, COLORS } from './pixel.js';

const CHAR_MAP = {
  '.': 0,
  o: 1,  // ink
  w: 2,  // white
  c: 3,  // cream
  l: 4,  // skin light
  s: 5,  // skin
  S: 6,  // skin shadow
  r: 7,  // red
  R: 8,  // deep red
  g: 9,  // pine
  G: 10, // deep pine
  y: 11, // gold
  Y: 12, // amber
  b: 13, // brown
  B: 14, // dark brown
  i: 15, // ice
  n: 16, // night blue
  p: 17, // pink
};

// ---------- Santa ----------

const SANTA_ROWS = [
  '.....ooo..............',
  '....owwwo.............',
  '....owwwo.............',
  '...orrrrro............',
  '...orrrrrrro..........',
  '..orrrrrrrrro.........',
  '..orrrrrrrrrro........',
  '.owwwwwwwwwwwwo.......',
  '.osssssssssssso.......',
  '.osssssssssssso.......',
  '.ossoossssoossso......',
  '.osssssssssssso.......',
  '.ossssppppsssso.......',
  '.owwwwwwwwwwwwwo......',
  '.owwwwwwwwwwwwwo......',
  '.owwwwwwwwwwwwwo......',
  '.orrrwwwwwwwrrrro.....',
  '.orrrrwwwwwrrrrro.....',
  '.orrrrrwwwrrrrrro.....',
  '.orrrrrrrrrrrrrro.....',
  '.orrrrrrrrrrrrrro.....',
  '.oBBBBByyyBBBBBBo.....',
  '.oBBBBByyyBBBBBBo.....',
  '.orrrrrrrrrrrrrro.....',
  '.orrrrrrrrrrrrrro.....',
  '.orrrrroooorrrrro.....',
  '.oBBBBo...oBBBBo......',
  '.oBBBBo...oBBBBo......',
  '.oooooo...oooooo......',
];

export const SANTA = gridFromRows(SANTA_ROWS, CHAR_MAP);

// sack with an open mouth at the top so gifts can peek out
const SACK_ROWS = [
  '...oooooooooo...',
  '...oBBBBBBBBo...',
  '...oBBBBBBBBo...',
  '..occccccccco...',
  '..obbbbbbbbbbo..',
  '.obbbbbbbbbbbbo.',
  '.obbbbbbbbbbbbo.',
  '.obbbbbbbbbbbbo.',
  '.obbbbbbbbbbbbo.',
  '.obbbbbbbbbbbbo.',
  '..obbbbbbbbbbo..',
  '..obbbbbbbbbbo..',
  '...obbbbbbbbo...',
  '....oooooooo....',
];

export const SACK = gridFromRows(SACK_ROWS, CHAR_MAP);

// ---------- Christmas tree ----------

const TREE_ROWS = [
  '.......y.......',
  '......yyy......',
  '......ogo......',
  '.....ogggo.....',
  '....ogggggo....',
  '.....ogggo.....',
  '....ogggggo....',
  '...ogggggggo...',
  '....ogggggo....',
  '...ogggggggo...',
  '..ogggggggggo..',
  '...ogggggggo...',
  '..ogggggggggo..',
  '.ogggggggggggo.',
  '..ooooooooooo..',
  '......obbo.....',
  '......obbo.....',
  '.....oooooo....',
];

export function makeTreeGrid(ornamentColors = [7, 11, 15, 17]) {
  const g = gridFromRows(TREE_ROWS, CHAR_MAP);
  const spots = [
    [6, 4], [8, 7], [4, 9], [10, 10], [6, 12], [9, 13], [3, 13],
  ];
  spots.forEach(([x, y], i) => gridSet(g, x, y, ornamentColors[i % ornamentColors.length]));
  return g;
}

// ---------- reindeer (procedural so the legs can run) ----------

export function drawReindeer(ctx, ox, oy, s, phase, t) {
  const C = { body: 13, dark: 14, light: 12, nose: 7, eye: 1, antler: 12, scarf: 9, hoof: 1 };
  const p = (x, y, c, w = 1, h = 1) => {
    if (!c) return;
    ctx.fillStyle = color(c);
    ctx.fillRect(ox + x * s, oy + y * s, w * s, h * s);
  };

  // antlers
  p(16, 0, C.antler); p(16, 1, C.antler);
  p(15, 1, C.antler); p(17, 1, C.antler);
  p(14, 0, C.antler); p(18, 0, C.antler);
  p(13, 0, C.antler); p(19, 0, C.antler);

  // ears
  p(14, 2, C.dark, 2, 1);
  p(19, 3, C.body, 2, 1);

  // head
  p(15, 2, C.body, 5, 4);
  // muzzle
  p(20, 4, C.light, 3, 3);
  p(20, 3, C.dark, 3, 1);
  p(19, 3, C.dark, 1, 4);
  // nose + eye
  const blink = Math.sin(t * 4) > 0.6;
  p(23, 5, C.nose, 1, 1);
  if (!blink) p(17, 3, C.eye, 1, 1);

  // scarf
  p(14, 6, C.scarf, 3, 1);
  p(13, 7, C.scarf, 2, 2);

  // body
  p(1, 6, C.body, 13, 5);
  p(1, 10, C.dark, 13, 1);
  p(0, 7, C.body, 2, 3); // tail
  p(14, 5, C.body, 5, 3); // chest connecting head to body

  // legs (two frames, spaced apart so they read as four legs)
  const f = Math.floor(phase) % 2;
  const legs = [
    [[2, 3], [6, 2], [10, 3], [13, 2]],
    [[2, 2], [6, 3], [10, 2], [13, 3]],
  ][f];
  legs.forEach(([x, len]) => {
    p(x, 11, C.dark, 2, len + 2);
    p(x, 11 + len + 2, C.hoof, 2, 1);
  });
}

// ---------- mini gift (for sacks, tags, lists) ----------

export function drawMiniGift(ctx, ox, oy, s, bodyIdx, ribbonIdx) {
  const p = (x, y, c, w = 1, h = 1) => {
    ctx.fillStyle = color(c);
    ctx.fillRect(ox + x * s, oy + y * s, w * s, h * s);
  };
  // bow
  p(2, 0, ribbonIdx, 1, 1); p(4, 0, ribbonIdx, 1, 1);
  p(3, 1, ribbonIdx, 1, 1);
  // lid
  p(0, 2, bodyIdx, 6, 1);
  // body
  p(0, 3, bodyIdx, 6, 4);
  // ribbon
  p(3, 2, ribbonIdx, 1, 5);
  // shade
  p(0, 6, 0, 6, 1);
}

export function miniGiftCanvas(bodyIdx, ribbonIdx, s = 3) {
  const c = document.createElement('canvas');
  c.width = 6 * s;
  c.height = 7 * s;
  const ctx = c.getContext('2d');
  drawMiniGift(ctx, 0, 0, s, bodyIdx, ribbonIdx);
  return c;
}

// ---------- avatar generator (12x12) ----------

const AVATAR_W = 12;
const AVATAR_H = 12;

function rect(g, x, y, w, h, c) {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) gridSet(g, xx, yy, c);
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

export function randomAvatarGrid() {
  const g = makeGrid(AVATAR_W, AVATAR_H);
  const skin = pick([COLORS.skinL, COLORS.skin, COLORS.skinS]);
  const hatColor = pick([COLORS.red, COLORS.pine, COLORS.gold, COLORS.ice, COLORS.pink]);
  const hairColor = pick([COLORS.brown, COLORS.darkBrown, COLORS.gold, COLORS.amber, COLORS.ink]);
  const scarfColor = pick([COLORS.red, COLORS.pine, COLORS.gold, COLORS.ice]);
  const bodyColor = pick([COLORS.red, COLORS.pine, COLORS.night, COLORS.brown, COLORS.gold]);
  const hatType = pick(['santa', 'beanie', 'earmuffs', 'none']);

  // face
  rect(g, 3, 3, 6, 4, skin);
  rect(g, 3, 7, 6, 1, skin);
  // hair sides + fringe
  rect(g, 2, 3, 1, 4, hairColor);
  rect(g, 9, 3, 1, 4, hairColor);
  if (hatType === 'none') rect(g, 3, 2, 6, 1, hairColor);

  // hat
  if (hatType === 'santa') {
    rect(g, 4, 0, 4, 1, hatColor);
    rect(g, 3, 1, 6, 1, hatColor);
    rect(g, 2, 2, 8, 1, COLORS.white);
  } else if (hatType === 'beanie') {
    rect(g, 3, 0, 6, 2, hatColor);
    rect(g, 2, 2, 8, 1, hatColor === COLORS.gold ? COLORS.amber : COLORS.ink);
  } else if (hatType === 'earmuffs') {
    rect(g, 2, 2, 8, 1, hatColor);
    rect(g, 1, 3, 1, 3, hatColor);
    rect(g, 10, 3, 1, 3, hatColor);
  }

  // eyes
  gridSet(g, 4, 4, COLORS.ink);
  gridSet(g, 7, 4, COLORS.ink);
  // cheeks
  gridSet(g, 3, 5, COLORS.pink);
  gridSet(g, 8, 5, COLORS.pink);
  // smile
  gridSet(g, 5, 6, COLORS.ink);
  gridSet(g, 6, 6, COLORS.ink);

  // scarf
  rect(g, 3, 8, 6, 1, scarfColor);
  rect(g, 6, 9, 2, 1, scarfColor);

  // body + arms
  rect(g, 3, 9, 6, 3, bodyColor);
  rect(g, 2, 9, 1, 2, bodyColor);
  rect(g, 9, 9, 1, 2, bodyColor);

  return g;
}

// ---------- gift box generator (10x10) ----------

const GIFT_W = 10;
const GIFT_H = 10;

export function randomGiftGrid() {
  const g = makeGrid(GIFT_W, GIFT_H);
  const base = pick([COLORS.red, COLORS.pine, COLORS.gold, COLORS.ice, COLORS.pink, COLORS.brown, COLORS.night]);
  const ribbon = pick([COLORS.white, COLORS.gold, COLORS.red, COLORS.pine]);
  const pattern = pick(['plain', 'dots', 'stripes', 'snow']);

  // box body
  rect(g, 1, 3, 8, 7, base);
  // lid
  rect(g, 0, 2, 10, 2, base);

  // pattern
  if (pattern === 'dots') {
    [[2, 5], [6, 5], [4, 7], [7, 8], [2, 8]].forEach(([x, y]) => {
      if (gridGet(g, x, y) === base) gridSet(g, x, y, COLORS.white);
    });
  } else if (pattern === 'stripes') {
    for (let x = 1; x < 9; x += 2) {
      gridSet(g, x, 4, COLORS.white);
      gridSet(g, x, 6, COLORS.white);
      gridSet(g, x, 8, COLORS.white);
    }
  } else if (pattern === 'snow') {
    // little snowflake in the middle-left of the box
    const c = COLORS.white;
    [[3, 5], [3, 7], [2, 6], [4, 6], [3, 6]].forEach(([x, y]) => gridSet(g, x, y, c));
  }

  // ribbon: vertical stripe + lid band
  rect(g, 4, 2, 2, 8, ribbon);
  // bow
  gridSet(g, 3, 0, ribbon);
  gridSet(g, 6, 0, ribbon);
  gridSet(g, 4, 1, ribbon);
  gridSet(g, 5, 1, ribbon);

  return g;
}

export function giftPreset(name) {
  const g = makeGrid(GIFT_W, GIFT_H);
  const presets = {
    classic: { base: COLORS.red, ribbon: COLORS.gold },
    pine: { base: COLORS.pine, ribbon: COLORS.white },
    frost: { base: COLORS.ice, ribbon: COLORS.red },
    cocoa: { base: COLORS.brown, ribbon: COLORS.gold },
  };
  const { base, ribbon } = presets[name] || presets.classic;
  rect(g, 1, 3, 8, 7, base);
  rect(g, 0, 2, 10, 2, base);
  rect(g, 4, 2, 2, 8, ribbon);
  gridSet(g, 3, 0, ribbon);
  gridSet(g, 6, 0, ribbon);
  gridSet(g, 4, 1, ribbon);
  gridSet(g, 5, 1, ribbon);
  return g;
}

// dominant colors of a gift grid, for tags and the sack
export function giftColors(g) {
  const counts = new Map();
  g.data.forEach((c) => { if (c) counts.set(c, (counts.get(c) || 0) + 1); });
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const body = sorted[0] ? sorted[0][0] : COLORS.red;
  const ribbon = sorted[1] ? sorted[1][0] : COLORS.gold;
  return { body, ribbon };
}

export const AVATAR_SIZE = { w: AVATAR_W, h: AVATAR_H };
export const GIFT_SIZE = { w: GIFT_W, h: GIFT_H };
