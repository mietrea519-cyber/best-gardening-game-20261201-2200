// Verdant Vale — tiny synthesized sound effects, no audio files: every
// sound is a few oscillators through the Web Audio API, so the game loads
// nothing over the network and stays silent until the player first interacts.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  return muted;
}

export function isMuted() {
  return muted;
}

function ensureCtx() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type, gain, when = 0, slideTo = null) {
  if (muted) return;
  const audio = ensureCtx();
  if (!audio) return;
  const t0 = audio.currentTime + when;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(audio.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function sfxPlant() {
  tone(320, 0.12, 'sine', 0.18, 0, 520);
}

export function sfxWater() {
  // A little patter: three quick descending blips.
  tone(880, 0.09, 'triangle', 0.1, 0, 660);
  tone(740, 0.09, 'triangle', 0.1, 0.07, 560);
  tone(620, 0.12, 'triangle', 0.1, 0.14, 470);
}

export function sfxHarvest() {
  tone(523, 0.12, 'sine', 0.2);
  tone(659, 0.12, 'sine', 0.2, 0.09);
  tone(784, 0.2, 'sine', 0.22, 0.18);
}

export function sfxCoin() {
  tone(988, 0.1, 'square', 0.08);
  tone(1319, 0.18, 'square', 0.08, 0.08);
}

export function sfxError() {
  tone(180, 0.16, 'sawtooth', 0.08, 0, 120);
}

export function sfxDay() {
  tone(392, 0.14, 'sine', 0.16);
  tone(523, 0.14, 'sine', 0.16, 0.12);
  tone(659, 0.22, 'sine', 0.16, 0.24);
}

export function unlockAudio() {
  ensureCtx();
}
