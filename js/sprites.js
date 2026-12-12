// sprites.js - hand-made pixel sprites, stamps and cozy little generators

import { makeGrid, gridFromRows, gridSet, gridGet, color, COLORS } from './pixel.js';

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
}

export function miniGiftCanvas(bodyIdx, ribbonIdx, s = 3) {
  const c = document.createElement('canvas');
  c.width = 6 * s;
  c.height = 7 * s;
  const ctx = c.getContext('2d');
  drawMiniGift(ctx, 0, 0, s, bodyIdx, ribbonIdx);
  return c;
}

// ============================================================
// avatar (16x16) with stampable hats / outfits / extras
// ============================================================

export const AVATAR_W = 16;
export const AVATAR_H = 16;

export const HAT_TYPES = ['santa', 'elf', 'beanie', 'earmuffs', 'antlers', 'crown', 'holly'];
export const CLOTHES_TYPES = ['scarf', 'sweater', 'coat', 'bowtie'];
export const EXTRA_TYPES = ['snowflake', 'star', 'glasses'];
export const HAIR_TYPES = ['short', 'bob', 'long', 'pigtails', 'bun', 'curly', 'braids'];

function rect(g, x, y, w, h, c) {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) gridSet(g, xx, yy, c);
}

function clearRegion(g, x, y, w, h) { rect(g, x, y, w, h, 0); }

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

export function stampHair(g, type, colorIdx) {
  const c = colorIdx || COLORS.brown;
  const P = (x, y) => gridSet(g, x, y, c);
  switch (type) {
    case 'short':
      for (let y = 4; y <= 7; y++) { P(3, y); P(12, y); }
      P(4, 4); P(11, 4);
      break;
    case 'bob':
      for (let y = 4; y <= 9; y++) { P(3, y); P(12, y); }
      P(4, 9); P(11, 9);
      P(4, 6); P(11, 6); // lashes
      break;
    case 'long':
      for (let y = 4; y <= 12; y++) { P(3, y); P(12, y); }
      for (let y = 10; y <= 12; y++) { P(2, y); P(13, y); }
      P(2, 13); P(13, 13);
      P(4, 6); P(11, 6); // lashes
      break;
    case 'pigtails':
      for (let y = 4; y <= 7; y++) { P(3, y); P(12, y); }
      for (let y = 6; y <= 10; y++) { P(1, y); P(2, y); P(13, y); P(14, y); }
      P(2, 5); P(13, 5); // ties
      P(4, 6); P(11, 6); // lashes
      break;
    case 'bun':
      for (let y = 4; y <= 7; y++) { P(3, y); P(12, y); }
      for (let y = 4; y <= 6; y++) { P(13, y); P(14, y); }
      P(13, 3); P(14, 3);
      P(4, 6); P(11, 6); // lashes
      break;
    case 'curly':
      [[3, 4], [3, 5], [3, 7], [3, 8], [2, 5], [2, 6], [2, 7], [1, 6], [3, 6]].forEach(([x, y]) => P(x, y));
      [[12, 4], [12, 5], [12, 7], [12, 8], [13, 5], [13, 6], [13, 7], [14, 6], [12, 6]].forEach(([x, y]) => P(x, y));
      P(4, 6); P(11, 6); // lashes
      break;
    case 'braids':
      for (let y = 4; y <= 6; y++) { P(3, y); P(12, y); }
      [[2, 7], [3, 7], [2, 8], [3, 9], [2, 9], [2, 10], [3, 10], [2, 11], [3, 12], [2, 12], [3, 13]].forEach(([x, y]) => P(x, y));
      [[12, 7], [13, 7], [12, 8], [13, 9], [12, 9], [12, 10], [13, 10], [12, 11], [13, 12], [12, 12], [13, 13]].forEach(([x, y]) => P(x, y));
      P(2, 13); P(13, 13);
      P(4, 6); P(11, 6); // lashes
      break;
  }
}

export function stampHat(g, type, colorIdx) {
  const c = colorIdx || COLORS.red;
  clearRegion(g, 0, 0, AVATAR_W, 4);
  switch (type) {
    case 'santa':
      rect(g, 2, 3, 12, 1, COLORS.white);
      rect(g, 3, 2, 10, 1, c);
      rect(g, 5, 1, 6, 1, c);
      rect(g, 7, 0, 3, 1, c);
      rect(g, 10, 0, 2, 2, COLORS.white);
      break;
    case 'elf':
      rect(g, 3, 3, 10, 1, COLORS.white);
      rect(g, 4, 2, 8, 1, c);
      rect(g, 6, 1, 5, 1, c);
      rect(g, 8, 0, 3, 1, c);
      gridSet(g, 10, 0, COLORS.gold);
      break;
    case 'beanie':
      rect(g, 7, 0, 2, 1, c);
      rect(g, 6, 1, 4, 1, c);
      rect(g, 5, 2, 6, 1, c);
      rect(g, 4, 3, 8, 1, COLORS.white);
      break;
    case 'earmuffs':
      rect(g, 5, 2, 6, 1, c);
      rect(g, 3, 4, 2, 3, c);
      rect(g, 11, 4, 2, 3, c);
      break;
    case 'antlers':
      [[5, 0], [5, 1], [5, 2], [5, 3], [4, 1], [6, 1], [4, 0], [6, 0]].forEach(([x, y]) => gridSet(g, x, y, COLORS.brown));
      [[10, 0], [10, 1], [10, 2], [10, 3], [9, 1], [11, 1], [9, 0], [11, 0]].forEach(([x, y]) => gridSet(g, x, y, COLORS.brown));
      break;
    case 'crown':
      rect(g, 4, 3, 8, 1, COLORS.gold);
      [4, 8, 11].forEach((x) => gridSet(g, x, 2, COLORS.gold));
      gridSet(g, 6, 3, COLORS.red);
      gridSet(g, 9, 3, COLORS.red);
      break;
    case 'holly':
      [[3, 1], [4, 0], [5, 1], [4, 1]].forEach(([x, y]) => gridSet(g, x, y, COLORS.pine));
      [[12, 1], [11, 0], [10, 1], [11, 1]].forEach(([x, y]) => gridSet(g, x, y, COLORS.pine));
      gridSet(g, 7, 1, COLORS.red);
      gridSet(g, 8, 1, COLORS.red);
      break;
  }
}

export function stampClothes(g, type, colorIdx) {
  const c = colorIdx || COLORS.pine;
  clearRegion(g, 0, 10, AVATAR_W, 6);
  switch (type) {
    case 'scarf':
      rect(g, 4, 10, 8, 1, c);
      rect(g, 5, 11, 6, 1, c);
      rect(g, 8, 12, 2, 3, c);
      gridSet(g, 8, 15, COLORS.ink);
      gridSet(g, 9, 15, COLORS.ink);
      break;
    case 'sweater':
      rect(g, 4, 10, 8, 6, c);
      rect(g, 3, 11, 1, 3, c);
      rect(g, 12, 11, 1, 3, c);
      rect(g, 4, 10, 8, 1, COLORS.white);
      gridSet(g, 6, 12, COLORS.white);
      gridSet(g, 9, 13, COLORS.white);
      gridSet(g, 7, 14, COLORS.white);
      break;
    case 'coat':
      rect(g, 4, 10, 8, 6, c);
      rect(g, 3, 11, 1, 3, c);
      rect(g, 12, 11, 1, 3, c);
      gridSet(g, 5, 10, COLORS.white);
      gridSet(g, 10, 10, COLORS.white);
      rect(g, 7, 11, 1, 5, COLORS.ink);
      gridSet(g, 7, 11, COLORS.gold);
      gridSet(g, 7, 13, COLORS.gold);
      gridSet(g, 7, 15, COLORS.gold);
      break;
    case 'bowtie':
      rect(g, 4, 10, 3, 2, c);
      rect(g, 9, 10, 3, 2, c);
      rect(g, 7, 10, 2, 2, COLORS.gold);
      break;
  }
}

export function stampExtra(g, type, colorIdx) {
  const c = colorIdx || COLORS.white;
  switch (type) {
    case 'snowflake':
      gridSet(g, 14, 1, COLORS.white);
      gridSet(g, 14, 3, COLORS.white);
      gridSet(g, 13, 2, COLORS.white);
      gridSet(g, 15, 2, COLORS.white);
      gridSet(g, 14, 2, c);
      break;
    case 'star':
      gridSet(g, 14, 1, c);
      gridSet(g, 13, 2, c);
      gridSet(g, 14, 2, c);
      gridSet(g, 15, 2, c);
      gridSet(g, 14, 3, c);
      break;
    case 'glasses':
      gridSet(g, 4, 6, COLORS.ink);
      gridSet(g, 7, 6, COLORS.ink);
      gridSet(g, 8, 6, COLORS.ink);
      gridSet(g, 11, 6, COLORS.ink);
      gridSet(g, 3, 6, COLORS.ink);
      gridSet(g, 12, 6, COLORS.ink);
      break;
  }
}

export function randomAvatarGrid() {
  const g = makeGrid(AVATAR_W, AVATAR_H);
  const skin = pick([COLORS.skinL, COLORS.skin, COLORS.skinS]);
  const skinShade = skin === COLORS.skinL ? COLORS.skin : COLORS.skinS;
  const hairColor = pick([COLORS.brown, COLORS.darkBrown, COLORS.gold, COLORS.amber, COLORS.ink]);

  // rounded face
  rect(g, 4, 4, 8, 5, skin);        // y4..8
  rect(g, 5, 9, 6, 1, skin);        // chin
  // jaw + chin shading
  gridSet(g, 4, 8, skinShade);
  gridSet(g, 11, 8, skinShade);
  for (let x = 5; x <= 10; x++) gridSet(g, x, 9, skinShade);

  // hair
  rect(g, 3, 4, 1, 5, hairColor);
  rect(g, 12, 4, 1, 5, hairColor);

  // brows
  gridSet(g, 5, 5, hairColor);
  gridSet(g, 6, 5, hairColor);
  gridSet(g, 9, 5, hairColor);
  gridSet(g, 10, 5, hairColor);

  // shiny 2x2 eyes
  gridSet(g, 5, 6, COLORS.white);
  gridSet(g, 6, 6, COLORS.ink);
  gridSet(g, 5, 7, COLORS.ink);
  gridSet(g, 6, 7, COLORS.ink);
  gridSet(g, 9, 6, COLORS.ink);
  gridSet(g, 10, 6, COLORS.white);
  gridSet(g, 9, 7, COLORS.ink);
  gridSet(g, 10, 7, COLORS.ink);

  // cheeks + smile
  gridSet(g, 4, 8, COLORS.pink);
  gridSet(g, 11, 8, COLORS.pink);
  gridSet(g, 7, 8, COLORS.ink);
  gridSet(g, 8, 8, COLORS.ink);

  // clothes first, then hair flows over the shoulders, then the hat on top
  stampClothes(g, pick(CLOTHES_TYPES), pick([COLORS.red, COLORS.pine, COLORS.gold, COLORS.ice, COLORS.night, COLORS.brown]));
  stampHair(g, pick(HAIR_TYPES), hairColor);
  stampHat(g, pick(HAT_TYPES), pick([COLORS.red, COLORS.pine, COLORS.gold, COLORS.ice, COLORS.pink]));
  if (Math.random() < 0.35) stampExtra(g, pick(EXTRA_TYPES), pick([COLORS.white, COLORS.gold, COLORS.pink]));
  return g;
}

// ============================================================
// gift box (12x12) with base, patterns, bow and decorations
// ============================================================

export const GIFT_W = 12;
export const GIFT_H = 12;

export const GIFT_DECOR_TYPES = ['holly', 'star', 'tag', 'dots', 'candy', 'heart'];

function giftBase(g, base) {
  // lid
  rect(g, 0, 2, 12, 1, COLORS.ink);
  rect(g, 0, 3, 1, 2, COLORS.ink);
  rect(g, 11, 3, 1, 2, COLORS.ink);
  rect(g, 1, 3, 10, 2, base);
  // body
  rect(g, 1, 5, 1, 6, COLORS.ink);
  rect(g, 10, 5, 1, 6, COLORS.ink);
  rect(g, 1, 11, 10, 1, COLORS.ink);
  rect(g, 2, 5, 8, 6, base);
}

function giftPattern(g, base, kind) {
  for (let y = 0; y < GIFT_H; y++) {
    for (let x = 0; x < GIFT_W; x++) {
      if (gridGet(g, x, y) !== base) continue;
      if (kind === 'dots' && (x * 3 + y * 5) % 7 === 0) gridSet(g, x, y, COLORS.white);
      if (kind === 'stripes' && y % 3 === 1) gridSet(g, x, y, COLORS.white);
      if (kind === 'snow' && ((x === 3 && y >= 5 && y <= 9) || (y === 7 && x >= 2 && x <= 4))) gridSet(g, x, y, COLORS.white);
    }
  }
}

function giftRibbon(g, ribbon) {
  rect(g, 5, 2, 2, 9, ribbon);
  // bow
  rect(g, 3, 0, 2, 1, ribbon);
  rect(g, 7, 0, 2, 1, ribbon);
  rect(g, 2, 1, 3, 1, ribbon);
  rect(g, 7, 1, 3, 1, ribbon);
  rect(g, 5, 0, 2, 2, COLORS.gold);
}

export function stampGiftDecor(g, type, colorIdx) {
  const c = colorIdx || COLORS.white;
  switch (type) {
    case 'holly':
      [[1, 4], [2, 3], [3, 4], [2, 4]].forEach(([x, y]) => gridSet(g, x, y, COLORS.pine));
      gridSet(g, 2, 4, COLORS.red);
      break;
    case 'star':
      gridSet(g, 8, 5, COLORS.gold);
      gridSet(g, 7, 6, COLORS.gold);
      gridSet(g, 8, 6, COLORS.gold);
      gridSet(g, 9, 6, COLORS.gold);
      gridSet(g, 8, 7, COLORS.gold);
      break;
    case 'tag':
      gridSet(g, 10, 4, COLORS.ink);
      rect(g, 9, 6, 2, 3, COLORS.cream);
      gridSet(g, 9, 6, COLORS.ink);
      break;
    case 'dots':
      [[2, 6], [7, 8], [3, 9], [6, 5], [2, 8]].forEach(([x, y]) => {
        if (gridGet(g, x, y)) gridSet(g, x, y, c);
      });
      break;
    case 'candy':
      for (let y = 5; y <= 10; y++) {
        for (let x = 2; x <= 9; x++) {
          if (x === 5 || x === 6) continue;
          if (gridGet(g, x, y) === 0) continue;
          gridSet(g, x, y, (x + y) % 4 < 2 ? COLORS.white : COLORS.red);
        }
      }
      break;
    case 'heart':
      [[2, 6], [4, 6], [2, 7], [3, 7], [4, 7], [3, 8]].forEach(([x, y]) => gridSet(g, x, y, COLORS.pink));
      break;
  }
}

export function randomGiftGrid() {
  const g = makeGrid(GIFT_W, GIFT_H);
  const base = pick([COLORS.red, COLORS.pine, COLORS.gold, COLORS.ice, COLORS.pink, COLORS.brown, COLORS.night]);
  const ribbon = pick([COLORS.white, COLORS.gold, COLORS.red, COLORS.pine]);
  giftBase(g, base);
  giftPattern(g, base, pick(['plain', 'dots', 'stripes', 'snow']));
  giftRibbon(g, ribbon);
  if (Math.random() < 0.5) stampGiftDecor(g, pick(['holly', 'star']), COLORS.white);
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
  giftBase(g, base);
  giftRibbon(g, ribbon);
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
