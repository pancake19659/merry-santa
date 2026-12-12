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
