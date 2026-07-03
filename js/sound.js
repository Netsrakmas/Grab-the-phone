// Tiny WebAudio synth for UI feedback. No audio assets — everything is
// generated, which keeps the app fully offline and byte-light.

let ctx = null;
let enabled = true;

export function setSoundEnabled(on) {
  enabled = on;
}

export function isSoundEnabled() {
  return enabled;
}

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, { start = 0, duration = 0.12, type = 'sine', gain = 0.12 } = {}) {
  const ac = audioCtx();
  if (!ac) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export const sfx = {
  tap() {
    if (!enabled) return;
    tone(660, { duration: 0.06, type: 'triangle', gain: 0.08 });
  },
  award() {
    if (!enabled) return;
    tone(523, { duration: 0.12, type: 'triangle' });
    tone(659, { start: 0.09, duration: 0.12, type: 'triangle' });
    tone(784, { start: 0.18, duration: 0.2, type: 'triangle' });
  },
  fail() {
    if (!enabled) return;
    tone(220, { duration: 0.18, type: 'sawtooth', gain: 0.07 });
    tone(180, { start: 0.14, duration: 0.25, type: 'sawtooth', gain: 0.07 });
  },
  tick() {
    if (!enabled) return;
    tone(880, { duration: 0.04, type: 'square', gain: 0.05 });
  },
  timesUp() {
    if (!enabled) return;
    tone(880, { duration: 0.15, type: 'square', gain: 0.09 });
    tone(880, { start: 0.2, duration: 0.15, type: 'square', gain: 0.09 });
    tone(880, { start: 0.4, duration: 0.3, type: 'square', gain: 0.09 });
  },
  fanfare() {
    if (!enabled) return;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, { start: i * 0.13, duration: 0.25, type: 'triangle' }));
    tone(1319, { start: 0.55, duration: 0.5, type: 'triangle' });
  },
};
