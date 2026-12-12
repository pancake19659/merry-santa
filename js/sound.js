// sound.js - tiny chiptune bells, no assets needed

let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function tone(freq, start, dur, { type = 'triangle', gain = 0.06 } = {}) {
  const a = ac();
  if (!a || muted) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t0 = a.currentTime + start;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

const NOTE = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5 };

export function playPop() {
  tone(NOTE.E5, 0, 0.09, { type: 'square', gain: 0.035 });
  tone(NOTE.A5, 0.05, 0.12, { type: 'triangle', gain: 0.05 });
}

export function playClick() {
  tone(NOTE.C5, 0, 0.05, { type: 'square', gain: 0.025 });
}

export function playJingle() {
  // a little sleigh-bell flourish
  const seq = [NOTE.G5, NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6];
  seq.forEach((f, i) => {
    tone(f, i * 0.09, 0.2, { type: 'triangle', gain: 0.05 });
    tone(f / 2, i * 0.09, 0.16, { type: 'square', gain: 0.015 });
  });
}

export function playOpen() {
  // gift burst
  tone(NOTE.C5, 0, 0.1, { gain: 0.05 });
  tone(NOTE.E5, 0.07, 0.1, { gain: 0.05 });
  tone(NOTE.G5, 0.14, 0.14, { gain: 0.05 });
  tone(NOTE.C6, 0.21, 0.35, { gain: 0.055 });
}

export function playFinale() {
  const seq = [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6, NOTE.G5, NOTE.C6];
  seq.forEach((f, i) => tone(f, i * 0.16, 0.4, { type: 'triangle', gain: 0.05 }));
}

// ---------------- background music ----------------

const B = 0.42; // seconds per beat
const E5 = 659.25, F5 = 698.46, G5 = 783.99, D5 = 587.33, C5 = 523.25;

// Jingle Bells, played softly on a warm triangle
const MELODY = [
  [E5, 1], [E5, 1], [E5, 2],
  [E5, 1], [E5, 1], [E5, 2],
  [E5, 1], [G5, 1], [C5, 1], [D5, 1], [E5, 4],
  [F5, 1], [F5, 1], [F5, 1], [F5, 1],
  [F5, 1], [E5, 1], [E5, 1], [E5, 1],
  [E5, 1], [D5, 1], [D5, 1], [E5, 1],
  [D5, 2], [G5, 2],
  [0, 4], // a quiet breath
];

let musicOn = false;
let musicTimer = 0;
let melodyIndex = 0;
let beatsSoFar = 0;

function musicTick() {
  if (!musicOn) return;
  const [freq, beats] = MELODY[melodyIndex % MELODY.length];
  const dur = beats * B;
  if (freq && !muted) {
    tone(freq, 0, dur * 0.85, { type: 'triangle', gain: 0.016 });
    tone(freq / 2, 0, dur * 0.7, { type: 'sine', gain: 0.007 });
  }
  if (beatsSoFar % 8 === 0 && !muted && freq) {
    const bass = (beatsSoFar / 8) % 2 ? 196.0 : 130.81; // G3 / C3
    tone(bass, 0, B * 3.2, { type: 'triangle', gain: 0.018 });
  }
  beatsSoFar += beats;
  melodyIndex++;
  musicTimer = setTimeout(musicTick, dur * 1000);
}

export function startMusic() {
  if (musicOn) return;
  musicOn = true;
  melodyIndex = 0;
  beatsSoFar = 0;
  musicTick();
}

