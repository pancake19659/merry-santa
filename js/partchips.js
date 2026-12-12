// partchips.js - the little stamp buttons under an editor

import {
  HAT_TYPES, CLOTHES_TYPES, EXTRA_TYPES, HAIR_TYPES, GIFT_DECOR_TYPES,
  stampHat, stampClothes, stampExtra, stampHair, stampGiftDecor,
} from './sprites.js';

const HAT_LABELS = { santa: 'SANTA HAT', elf: 'ELF HAT', beanie: 'BEANIE', earmuffs: 'EARMUFFS', antlers: 'ANTLERS', crown: 'CROWN', holly: 'HOLLY' };
const CLOTHES_LABELS = { scarf: 'SCARF', sweater: 'SWEATER', coat: 'COAT', bowtie: 'BOW TIE' };
const EXTRA_LABELS = { snowflake: 'SNOWFLAKE', star: 'STAR', glasses: 'GLASSES' };
const HAIR_LABELS = { short: 'SHORT', bob: 'BOB', long: 'LONG', pigtails: 'PIGTAILS', bun: 'BUN', curly: 'CURLY', braids: 'BRAIDS' };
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

function stampAndRender(editor, fn, key) {
  fn(editor.getGrid(), key, editor.color);
  editor.render();
}

export function buildAvatarPartChips(container, editor) {
  container.innerHTML = '';
  chipRow(container, 'HAIR', HAIR_TYPES.map((k) => [k, HAIR_LABELS[k]]), (k) => stampAndRender(editor, stampHair, k));
  chipRow(container, 'HATS', HAT_TYPES.map((k) => [k, HAT_LABELS[k]]), (k) => stampAndRender(editor, stampHat, k));
  chipRow(container, 'OUTFITS', CLOTHES_TYPES.map((k) => [k, CLOTHES_LABELS[k]]), (k) => stampAndRender(editor, stampClothes, k));
  chipRow(container, 'EXTRAS', EXTRA_TYPES.map((k) => [k, EXTRA_LABELS[k]]), (k) => stampAndRender(editor, stampExtra, k));
}

export function buildGiftPartChips(container, editor) {
  container.innerHTML = '';
  chipRow(container, 'DECOR', GIFT_DECOR_TYPES.map((k) => [k, GIFT_DECOR_LABELS[k]]), (k) => stampAndRender(editor, stampGiftDecor, k));
}
