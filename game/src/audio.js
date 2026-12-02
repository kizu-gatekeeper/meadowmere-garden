// Meadowmere Garden: tiny WebAudio blips, synthesised in code —
// no sound files, no network. Silent until the first click.

let ctx = null;

function ac(state) {
  if (!state.sound) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(state, freq, dur, type, vol, when = 0) {
  const c = ac(state);
  if (!c) return;
  const t0 = c.currentTime + when;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur);
}

export function makeSfx(state) {
  return {
    click: () => tone(state, 660, 0.07, 'triangle', 0.12),
    plant: () => { tone(state, 392, 0.12, 'sine', 0.15); tone(state, 523, 0.14, 'sine', 0.12, 0.08); },
    water: () => { tone(state, 880, 0.1, 'sine', 0.08); tone(state, 660, 0.12, 'sine', 0.08, 0.07); tone(state, 520, 0.14, 'sine', 0.08, 0.14); },
    harvest: () => { tone(state, 523, 0.1, 'triangle', 0.15); tone(state, 659, 0.1, 'triangle', 0.15, 0.08); tone(state, 784, 0.18, 'triangle', 0.15, 0.16); },
    coin: () => { tone(state, 988, 0.09, 'square', 0.06); tone(state, 1319, 0.16, 'square', 0.06, 0.08); },
    day: () => { tone(state, 330, 0.16, 'sine', 0.12); tone(state, 440, 0.22, 'sine', 0.12, 0.12); },
    error: () => tone(state, 180, 0.12, 'sawtooth', 0.06),
  };
}
