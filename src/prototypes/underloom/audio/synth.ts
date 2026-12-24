/**
 * Every sound in the game, made from four things: noise, tones, struck metal and plucked thread.
 * A recipe schedules nodes into `out` at time `t` and returns how long it lasts.
 */
export interface Desk {
  ctx: BaseAudioContext;
  noise: AudioBuffer;
  plucks: Map<number, AudioBuffer>;
}
export type Recipe = (d: Desk, out: AudioNode, t: number, pitch: number) => number;

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function makeDesk(ctx: BaseAudioContext): Desk {
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
    data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return { ctx, noise, plucks: new Map() };
}
function env(d: Desk, out: AudioNode, t: number, peak: number, attack: number, dur: number) {
  const g = d.ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(out);
  return g;
}
/** Filtered noise sweeping from f0 to f1. Cloth, air, grit, breath. */
function air(d: Desk, out: AudioNode, t: number, o: { f0: number; f1?: number; q?: number; dur: number; gain: number; attack?: number; type?: BiquadFilterType }) {
  const s = d.ctx.createBufferSource();
  s.buffer = d.noise;
  s.loop = true;
  const f = d.ctx.createBiquadFilter();
  f.type = o.type ?? 'bandpass';
  f.Q.value = o.q ?? 1;
  f.frequency.setValueAtTime(o.f0, t);
  f.frequency.exponentialRampToValueAtTime(o.f1 ?? o.f0, t + o.dur);
  s.connect(f).connect(env(d, out, t, o.gain, o.attack ?? 0.004, o.dur));
  s.start(t, Math.random() * 1.5);
  s.stop(t + o.dur + 0.02);
}
function tone(d: Desk, out: AudioNode, t: number, o: { f0: number; f1?: number; dur: number; gain: number; attack?: number; type?: OscillatorType }) {
  const s = d.ctx.createOscillator();
  s.type = o.type ?? 'sine';
  s.frequency.setValueAtTime(o.f0, t);
  s.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1 ?? o.f0), t + o.dur);
  s.connect(env(d, out, t, o.gain, o.attack ?? 0.003, o.dur));
  s.start(t);
  s.stop(t + o.dur + 0.02);
}
/** Struck metal. The partials of a cast bell: hum, prime, tierce, quint, nominal and up. */
export function strike(d: Desk, out: AudioNode, t: number, f: number, dur: number, gain: number, dull = 0) {
  const parts = [
    [0.5, 0.5, 1],
    [1, 0.9, 0.8],
    [1.19, 0.7, 0.62],
    [1.5, 0.35, 0.45],
    [2, 0.8, 0.4],
    [2.67, 0.3, 0.24],
    [3.01, 0.24, 0.2],
    [4.1, 0.16, 0.12],
    [5.43, 0.1, 0.08],
  ];
  for (const [k, a, l] of parts) {
    const amp = gain * a * 0.34 * Math.exp(-dull * k);
    if (amp < 0.001 || f * k > 9000) continue;
    tone(d, out, t, { f0: f * k * rand(0.998, 1.002), dur: dur * l, gain: amp, attack: 0.002 });
  }
  air(d, out, t, { f0: 3200, f1: 1400, q: 0.8, dur: 0.03, gain: gain * 0.35 * (1 - Math.min(0.8, dull)) });
}
/** Plucked thread (Karplus-Strong), rendered once per note and kept. */
export function pluck(d: Desk, out: AudioNode, t: number, f: number, gain: number, dur = 1.6, dark = 0.5) {
  const key = Math.round(f * 4) + dark;
  let b = d.plucks.get(key);
  if (!b) {
    const sr = d.ctx.sampleRate,
      n = Math.floor(sr * 2.2),
      p = Math.max(2, Math.round(sr / f));
    b = d.ctx.createBuffer(1, n, sr);
    const x = b.getChannelData(0);
    let low = 0;
    for (let i = 0; i < p; i++) x[i] = low += (Math.random() * 2 - 1 - low) * (1 - dark * 0.7);
    for (let i = p; i < n; i++) x[i] = (x[i - p] * 0.5 + (x[i - p - 1] ?? 0) * 0.5) * 0.9965;
    let top = 0;
    for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(x[i]));
    for (let i = 0; i < n; i++) x[i] /= top || 1;
    d.plucks.set(key, b);
  }
  const s = d.ctx.createBufferSource();
  s.buffer = b;
  s.connect(env(d, out, t, gain, 0.002, dur));
  s.start(t);
  s.stop(t + dur + 0.02);
}
/** A throat: buzz through two moving vowels. Everything that lives and talks uses it. */
function voice(d: Desk, out: AudioNode, t: number, o: { f: [number, number]; dur: number; gain: number; v1: [number, number]; v2: [number, number]; rough?: number; breath?: number }) {
  const s = d.ctx.createOscillator();
  s.type = 'sawtooth';
  s.frequency.setValueAtTime(o.f[0], t);
  s.frequency.exponentialRampToValueAtTime(o.f[1], t + o.dur);
  if (o.rough) {
    const w = d.ctx.createOscillator(),
      g = d.ctx.createGain();
    w.frequency.value = rand(24, 38);
    g.gain.value = o.f[0] * o.rough;
    w.connect(g).connect(s.frequency);
    w.start(t);
    w.stop(t + o.dur);
  }
  const e = env(d, out, t, o.gain, Math.min(0.05, o.dur * 0.2), o.dur);
  for (const [i, v] of [o.v1, o.v2].entries()) {
    const f = d.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 7 - i * 2;
    f.frequency.setValueAtTime(v[0], t);
    f.frequency.exponentialRampToValueAtTime(v[1], t + o.dur);
    s.connect(f).connect(e);
  }
  s.start(t);
  s.stop(t + o.dur + 0.02);
  if (o.breath) air(d, out, t, { f0: o.v2[0], f1: o.v2[1], q: 2, dur: o.dur, gain: o.gain * o.breath, attack: 0.02 });
}

const step =
  (f: number, q: number, dur: number, gain: number, ring = 0): Recipe =>
  (d, o, t, p) => {
    air(d, o, t, { f0: f * p * rand(0.85, 1.15), f1: f * 0.5, q, dur, gain });
    tone(d, o, t, { f0: 130 * p, f1: 60, dur: 0.06, gain: gain * 0.8 });
    if (ring) strike(d, o, t, ring * rand(0.95, 1.05), 0.16, gain * 0.35, 0.3);
    return dur;
  };
/** One syllable of someone's chatter: base pitch, spread, mouth size, roughness. */
const talk =
  (f: number, spread: number, size: number, dur: number, rough = 0): Recipe =>
  (d, o, t, p) => {
    const a = f * p * rand(1 - spread, 1 + spread),
      v = rand(320, 820) * size,
      w = rand(1000, 2300) * size;
    const n = dur * rand(0.7, 1.2);
    voice(d, o, t, { f: [a, a * rand(0.82, 1.15)], dur: n, gain: 0.5, v1: [v, v * rand(0.7, 1.4)], v2: [w, w * rand(0.7, 1.3)], rough, breath: 0.12 });
    return n;
  };

export const recipes: Record<string, Recipe> = {
  'step-stone': step(900, 1.2, 0.07, 0.22),
  'step-metal': step(1500, 2.4, 0.08, 0.2, 620),
  'step-wood': step(420, 1.6, 0.09, 0.3),
  'step-cloth': step(500, 0.6, 0.1, 0.1),
  'step-earth': step(330, 0.7, 0.11, 0.2),
  jump: (d, o, t, p) => {
    air(d, o, t, { f0: 500 * p, f1: 1500, q: 0.9, dur: 0.16, gain: 0.16, attack: 0.02 });
    strike(d, o, t + 0.02, 1240 * p, 0.25, 0.05);
    return 0.4;
  },
  land: (d, o, t, p) => {
    tone(d, o, t, { f0: 160 * p, f1: 52, dur: 0.12, gain: 0.5 });
    air(d, o, t, { f0: 700, f1: 240, q: 0.7, dur: 0.12, gain: 0.22 });
    strike(d, o, t + 0.03, 1180, 0.3, 0.06);
    return 0.4;
  },
  'land-hard': (d, o, t) => {
    tone(d, o, t, { f0: 120, f1: 36, dur: 0.28, gain: 0.9 });
    air(d, o, t, { f0: 500, f1: 120, q: 0.6, dur: 0.3, gain: 0.4 });
    strike(d, o, t + 0.02, 880, 0.7, 0.14);
    return 0.8;
  },
  dash: (d, o, t, p) => {
    air(d, o, t, { f0: 420 * p, f1: 2600, q: 1.3, dur: 0.2, gain: 0.4, attack: 0.03 });
    air(d, o, t + 0.05, { f0: 2400, f1: 500, q: 0.8, dur: 0.22, gain: 0.16 });
    return 0.3;
  },
  slide: (d, o, t) => (air(d, o, t, { f0: 900, f1: 380, q: 0.8, dur: 0.42, gain: 0.24, attack: 0.03 }), 0.45),
  cling: step(620, 0.8, 0.1, 0.2),
  grab: (d, o, t) => {
    air(d, o, t, { f0: 760, f1: 300, q: 1, dur: 0.07, gain: 0.3 });
    pluck(d, o, t, 98, 0.18, 0.3);
    return 0.3;
  },
  'glide-open': (d, o, t) => {
    air(d, o, t, { f0: 260, f1: 900, q: 0.7, dur: 0.34, gain: 0.32, attack: 0.05 });
    strike(d, o, t, 520, 1.2, 0.12);
    return 1.2;
  },
  swing: (d, o, t, p) => (air(d, o, t, { f0: 700 * p, f1: 3000 * p, q: 1.8, dur: 0.15, gain: 0.32, attack: 0.04 }), 0.2),
  hit: (d, o, t, p) => {
    tone(d, o, t, { f0: 240 * p, f1: 60, dur: 0.12, gain: 0.7, type: 'triangle' });
    air(d, o, t, { f0: 1900, f1: 500, q: 0.7, dur: 0.09, gain: 0.5 });
    pluck(d, o, t, 146 * p, 0.3, 0.4, 0.2);
    return 0.4;
  },
  clink: (d, o, t, p) => (strike(d, o, t, 1500 * p * rand(0.94, 1.06), 0.6, 0.4), 0.6),
  plunge: (d, o, t) => (air(d, o, t, { f0: 2400, f1: 300, q: 1.2, dur: 0.26, gain: 0.35, attack: 0.02 }), 0.3),
  pogo: (d, o, t, p) => {
    tone(d, o, t, { f0: 180 * p, f1: 460 * p, dur: 0.16, gain: 0.5, type: 'triangle' });
    strike(d, o, t, 980 * p, 0.7, 0.3);
    return 0.7;
  },
  'pin-throw': (d, o, t) => (air(d, o, t, { f0: 1200, f1: 4200, q: 3, dur: 0.14, gain: 0.35, attack: 0.02 }), 0.2),
  'pin-stick': (d, o, t, p) => {
    tone(d, o, t, { f0: 210, f1: 90, dur: 0.08, gain: 0.6 });
    // The pin shivers.
    const w = d.ctx.createGain(),
      l = d.ctx.createOscillator(),
      a = d.ctx.createGain();
    l.frequency.value = 17;
    a.gain.value = 0.4;
    w.gain.value = 0.6;
    l.connect(a).connect(w.gain);
    w.connect(o);
    l.start(t);
    l.stop(t + 0.7);
    strike(d, w, t, 640 * p, 0.7, 0.4);
    return 0.7;
  },
  'pin-recall': (d, o, t) => {
    air(d, o, t, { f0: 3600, f1: 900, q: 3, dur: 0.18, gain: 0.25, attack: 0.05 });
    strike(d, o, t + 0.16, 1320, 0.3, 0.25);
    return 0.5;
  },
  'line-fire': (d, o, t) => {
    pluck(d, o, t, 392, 0.4, 0.35, 0.1);
    air(d, o, t, { f0: 1600, f1: 5200, q: 2, dur: 0.16, gain: 0.2 });
    return 0.35;
  },
  'line-latch': (d, o, t, p) => {
    pluck(d, o, t, 196 * p, 0.6, 1, 0.2);
    strike(d, o, t, 1170, 0.4, 0.2);
    return 1;
  },
  'line-snap': (d, o, t) => {
    pluck(d, o, t, 880, 0.6, 0.18, 0);
    air(d, o, t, { f0: 5200, f1: 900, q: 1, dur: 0.12, gain: 0.5 });
    return 0.2;
  },
  zip: (d, o, t) => (tone(d, o, t, { f0: 220, f1: 900, dur: 0.28, gain: 0.12, type: 'sawtooth', attack: 0.04 }), air(d, o, t, { f0: 900, f1: 3800, q: 2, dur: 0.3, gain: 0.28, attack: 0.06 }), 0.32),
  'mend-start': (d, o, t) => {
    for (let i = 0; i < 4; i++) pluck(d, o, t + i * 0.22, 294 * [1, 1.125, 1.25, 1.5][i], 0.22, 0.4, 0.4);
    return 1.1;
  },
  mend: (d, o, t) => {
    for (const [i, k] of [1, 1.25, 1.5, 2].entries()) pluck(d, o, t + i * 0.05, 294 * k, 0.34, 1.6, 0.4);
    strike(d, o, t + 0.15, 588, 1.8, 0.2);
    return 2;
  },
  hurt: (d, o, t) => {
    tone(d, o, t, { f0: 330, f1: 70, dur: 0.3, gain: 0.6, type: 'sawtooth' });
    strike(d, o, t, 466, 0.9, 0.45);
    strike(d, o, t, 494, 0.8, 0.3);
    air(d, o, t, { f0: 1200, f1: 200, q: 0.6, dur: 0.25, gain: 0.5 });
    return 1;
  },
  death: (d, o, t) => {
    for (let i = 0; i < 5; i++) pluck(d, o, t + i * 0.16, 392 * 0.84 ** i, 0.5, 1.6, 0.4);
    strike(d, o, t + 0.8, 110, 5, 0.8, 0.1);
    return 5;
  },
  'lens-up': (d, o, t) => (tone(d, o, t, { f0: 520, f1: 1560, dur: 0.24, gain: 0.12, attack: 0.05 }), strike(d, o, t, 2080, 0.7, 0.1), 0.7),
  'lens-down': (d, o, t) => (tone(d, o, t, { f0: 1300, f1: 420, dur: 0.18, gain: 0.1, attack: 0.02 }), 0.2),
  scan: (d, o, t) => {
    for (const [i, k] of [1, 1.5, 2.25].entries()) strike(d, o, t + i * 0.09, 784 * k, 1.1, 0.16);
    return 1.4;
  },
  'pickup-lint': (d, o, t, p) => (pluck(d, o, t, 880 * p * [1, 1.125, 1.25, 1.5][(Math.random() * 4) | 0], 0.22, 0.35, 0.3), 0.35),
  'pickup-notion': (d, o, t) => {
    for (const [i, k] of [1, 1.2, 1.5, 1.8, 2.4].entries()) pluck(d, o, t + i * 0.11, 294 * k, 0.4, 1.4, 0.3);
    strike(d, o, t + 0.55, 588, 3, 0.35);
    strike(d, o, t + 0.55, 882, 2.4, 0.2);
    return 3.4;
  },
  eat: (d, o, t) => {
    for (let i = 0; i < 3; i++) air(d, o, t + i * 0.13, { f0: rand(600, 1200), f1: 300, q: 2, dur: 0.07, gain: 0.35 });
    return 0.45;
  },
  sleep: (d, o, t) => {
    for (const [i, k] of [1.5, 1.25, 1, 0.75].entries()) strike(d, o, t + i * 0.5, 294 * k, 2.6, 0.22, 0.4);
    return 4.2;
  },
  'bell-low': (d, o, t, p) => (strike(d, o, t, 146.8 * p, 5, 0.8), 5),
  'bell-mid': (d, o, t, p) => (strike(d, o, t, 293.7 * p, 3.6, 0.7), 3.6),
  'bell-high': (d, o, t, p) => (strike(d, o, t, 587.3 * p, 2.4, 0.55), 2.4),
  'jar-break': (d, o, t) => {
    air(d, o, t, { f0: 3800, f1: 1600, q: 0.8, dur: 0.14, gain: 0.5 });
    for (let i = 0; i < 7; i++) strike(d, o, t + rand(0, 0.22), rand(1500, 3800), 0.18, 0.13);
    return 0.45;
  },
  ignite: (d, o, t) => (air(d, o, t, { f0: 180, f1: 1200, q: 0.5, dur: 0.5, gain: 0.6, attack: 0.08, type: 'lowpass' }), 0.55),
  burn: (d, o, t) => {
    for (let i = 0; i < 5; i++) air(d, o, t + rand(0, 0.4), { f0: rand(1200, 4200), q: 3, dur: 0.02, gain: 0.3 });
    air(d, o, t, { f0: 300, f1: 420, q: 0.6, dur: 0.5, gain: 0.14, attack: 0.1 });
    return 0.55;
  },
  shock: (d, o, t) => {
    for (let i = 0; i < 6; i++) {
      tone(d, o, t + i * rand(0.02, 0.035), { f0: rand(900, 2600), f1: rand(80, 300), dur: 0.04, gain: 0.3, type: 'square' });
      air(d, o, t + i * 0.03, { f0: rand(2500, 6000), q: 2, dur: 0.03, gain: 0.3 });
    }
    return 0.3;
  },
  steam: (d, o, t) => (air(d, o, t, { f0: 5200, f1: 2200, q: 0.5, dur: 0.9, gain: 0.26, attack: 0.05 }), 0.95),
  splash: (d, o, t) => {
    air(d, o, t, { f0: 900, f1: 2600, q: 0.6, dur: 0.3, gain: 0.45, attack: 0.02 });
    for (let i = 0; i < 6; i++) tone(d, o, t + rand(0.05, 0.4), { f0: rand(400, 900), f1: rand(900, 1700), dur: 0.05, gain: 0.08 });
    return 0.5;
  },
  'nib-squeak': (d, o, t, p) => {
    const f = rand(820, 1250) * p;
    voice(d, o, t, { f: [f, f * rand(1.1, 1.5)], dur: rand(0.07, 0.13), gain: 0.34, v1: [1500, 1900], v2: [3000, 3400] });
    if (Math.random() < 0.4) voice(d, o, t + 0.13, { f: [f * 1.2, f], dur: 0.09, gain: 0.26, v1: [1700, 1400], v2: [3200, 2800] });
    return 0.25;
  },
  'nib-alarm': (d, o, t, p) => {
    for (let i = 0; i < 4; i++) voice(d, o, t + i * 0.09, { f: [1500 * p, 1950 * p], dur: 0.06, gain: 0.5, v1: [1900, 2300], v2: [3400, 3900] });
    return 0.4;
  },
  'jaw-hiss': (d, o, t) => (air(d, o, t, { f0: 3400, f1: 1900, q: 0.9, dur: 0.7, gain: 0.3, attack: 0.16 }), voice(d, o, t, { f: [58, 46], dur: 0.7, gain: 0.3, v1: [240, 200], v2: [720, 540], rough: 0.5 }), 0.75),
  'jaw-open': (d, o, t) => {
    for (let i = 0; i < 9; i++) air(d, o, t + i * 0.035, { f0: 1300 + i * 130, q: 5, dur: 0.02, gain: 0.35 });
    tone(d, o, t, { f0: 90, f1: 210, dur: 0.4, gain: 0.28, type: 'sawtooth', attack: 0.1 });
    return 0.45;
  },
  'jaw-bite': (d, o, t) => {
    tone(d, o, t, { f0: 200, f1: 50, dur: 0.12, gain: 0.8, type: 'triangle' });
    air(d, o, t, { f0: 2400, f1: 700, q: 1.4, dur: 0.06, gain: 0.7 });
    air(d, o, t + 0.05, { f0: 700, f1: 300, q: 1.4, dur: 0.1, gain: 0.4 });
    return 0.3;
  },
  'jaw-roar': (d, o, t, p) => {
    voice(d, o, t, { f: [92 * p, 54 * p], dur: 1.3, gain: 0.95, v1: [420, 260], v2: [1100, 640], rough: 0.6, breath: 0.6 });
    voice(d, o, t + 0.04, { f: [139 * p, 80 * p], dur: 1.1, gain: 0.4, v1: [640, 320], v2: [1500, 800], rough: 0.4 });
    return 1.4;
  },
  'snips-snip': (d, o, t, p) => {
    for (const k of [0, 0.07]) {
      air(d, o, t + k, { f0: 3000 * p, f1: 5200, q: 4, dur: 0.05, gain: 0.35 });
      strike(d, o, t + k + 0.03, 2300 * p, 0.12, 0.22);
    }
    return 0.25;
  },
  'snips-screech': (d, o, t, p) => (voice(d, o, t, { f: [640 * p, 1180 * p], dur: 0.45, gain: 0.55, v1: [1500, 2400], v2: [3100, 4200], rough: 0.3, breath: 0.5 }), 0.5),
  'heddle-string': (d, o, t, p) => (pluck(d, o, t, 73.4 * p, 0.55, 2.2, 0.6), pluck(d, o, t + 0.01, 73.4 * p * 1.003, 0.3, 2.2, 0.8), 2.2),
  'heddle-step': (d, o, t) => {
    tone(d, o, t, { f0: 74, f1: 28, dur: 0.5, gain: 0.9 });
    air(d, o, t, { f0: 260, f1: 90, q: 0.5, dur: 0.35, gain: 0.3 });
    return 0.6;
  },
  'beadle-step': (d, o, t) => {
    tone(d, o, t, { f0: 110, f1: 44, dur: 0.2, gain: 0.6 });
    strike(d, o, t + 0.05, 233, 0.6, 0.14, 0.4);
    return 0.6;
  },
  'beadle-ring': (d, o, t) => {
    for (const k of [0, 0.34, 0.68]) {
      strike(d, o, t + k, 233, 2.2, 0.6);
      strike(d, o, t + k, 247, 1.8, 0.34);
    }
    return 2.8;
  },
  'beadle-slam': (d, o, t) => {
    tone(d, o, t, { f0: 130, f1: 30, dur: 0.5, gain: 1 });
    air(d, o, t, { f0: 1600, f1: 160, q: 0.4, dur: 0.4, gain: 0.7 });
    strike(d, o, t, 175, 1.6, 0.4, 0.2);
    return 1.6;
  },
  'talk-oakum': talk(92, 0.12, 0.72, 0.16, 0.08),
  'talk-quillon': talk(196, 0.2, 1.05, 0.08),
  'talk-threes': (d, o, t, p) => talk(rand(0, 1) < 0.34 ? 420 : rand(0, 1) < 0.5 ? 520 : 350, 0.14, 1.5, 0.075)(d, o, t, p),
  'talk-hob': (d, o, t, p) => {
    strike(d, o, t, 175 * p * rand(0.94, 1.06), 0.3, 0.1, 0.5);
    return talk(74, 0.08, 0.6, 0.19, 0.05)(d, o, t, p);
  },
  'ui-move': (d, o, t) => (pluck(d, o, t, 587, 0.12, 0.12, 0.6), 0.12),
  'ui-open': (d, o, t) => (air(d, o, t, { f0: 500, f1: 1500, q: 0.8, dur: 0.14, gain: 0.12, attack: 0.03 }), pluck(d, o, t, 294, 0.2, 0.5, 0.6), 0.5),
  'ui-close': (d, o, t) => (air(d, o, t, { f0: 1400, f1: 400, q: 0.8, dur: 0.12, gain: 0.1, attack: 0.02 }), pluck(d, o, t, 220, 0.18, 0.4, 0.6), 0.4),
  'ui-ok': (d, o, t) => (pluck(d, o, t, 440, 0.24, 0.5, 0.4), pluck(d, o, t + 0.07, 660, 0.24, 0.6, 0.4), 0.7),
  'ui-no': (d, o, t) => (pluck(d, o, t, 196, 0.3, 0.25, 0.8), pluck(d, o, t + 0.09, 185, 0.3, 0.3, 0.8), 0.4),
  gate: (d, o, t) => {
    for (let i = 0; i < 12; i++) strike(d, o, t + i * 0.13 + rand(0, 0.03), rand(180, 420), 0.2, 0.16, 0.5);
    tone(d, o, t, { f0: 52, f1: 70, dur: 1.8, gain: 0.4, type: 'triangle', attack: 0.2 });
    strike(d, o, t + 1.75, 98, 3, 0.7, 0.2);
    return 4;
  },
  lift: (d, o, t) => (tone(d, o, t, { f0: 60, f1: 74, dur: 0.7, gain: 0.22, type: 'triangle', attack: 0.1 }), strike(d, o, t, 210, 0.4, 0.2, 0.5), 0.8),
  toll: (d, o, t) => {
    strike(d, o, t, 73.4, 9, 1.3);
    strike(d, o, t + 0.012, 74.1, 8, 0.7);
    tone(d, o, t, { f0: 36.7, dur: 7, gain: 0.5, attack: 0.04 });
    return 9;
  },
  beat: (d, o, t) => {
    tone(d, o, t, { f0: 90, f1: 22, dur: 1.4, gain: 1.4 });
    air(d, o, t, { f0: 900, f1: 60, q: 0.3, dur: 1.2, gain: 0.9, type: 'lowpass' });
    for (let i = 0; i < 9; i++) pluck(d, o, t + rand(0, 0.12), 36.7 * (1 + ((Math.random() * 8) | 0)), 0.16, 1.4, 0.3);
    return 1.8;
  },
};
