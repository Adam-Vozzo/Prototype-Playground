import { createAudio, noiseBuffer } from '../../lib/audio';
import { clamp, smooth } from './mountain';

/** All synthesised: wind, the hiss of the edge, landings, and a slow score that warms with the light. */
export interface Sound {
  setOn(on: boolean): void;
  setMusic(level: number): void;
  ride(o: { speed: number; edge: number; air: boolean; warm: number; ice: number; tuck: number }): void;
  land(power: number): void;
  jump(power: number): void;
  chime(step: number): void;
  crash(): void;
  whoosh(): void;
}

const A = 440;
const hz = (semi: number) => A * 2 ** (semi / 12);
// Four chords for each part of the hill, in semitones from A4.
const CHORDS = {
  ice: [[-24, -12, -5, 2, 7], [-28, -16, -4, 0, 7], [-26, -14, -5, 0, 5], [-19, -7, 0, 5, 9]],
  warm: [[-29, -17, -5, -1, 4], [-24, -12, -5, 0, 4], [-27, -15, -8, 0, 4], [-22, -10, -3, 0, 7]],
};

export function createSound(signal: AbortSignal): Sound {
  const ctx = createAudio(signal);
  const out = ctx.createGain();
  out.gain.value = 0;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 4;
  out.connect(comp).connect(ctx.destination);
  const noise = noiseBuffer(ctx, 3);

  // A long, soft room.
  const verb = ctx.createConvolver();
  {
    const n = Math.floor(ctx.sampleRate * 2.6);
    const ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        lp += (Math.random() * 2 - 1 - lp) * (0.5 - 0.38 * (i / n));
        d[i] = lp * (1 - i / n) ** 2.6;
      }
    }
    verb.buffer = ir;
  }
  const wet = ctx.createGain();
  wet.gain.value = 0.5;
  verb.connect(wet).connect(out);

  const bed = (type: BiquadFilterType, freq: number, q: number) => {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = 0;
    const pan = ctx.createStereoPanner();
    src.connect(f).connect(g).connect(pan).connect(out);
    src.start(0, Math.random() * 2);
    return { f, g, pan };
  };
  const wind = bed('bandpass', 420, 0.6);
  const howl = bed('bandpass', 760, 5);
  const hiss = bed('highpass', 2600, 0.4);
  const rumble = bed('lowpass', 170, 0.5);
  const to = (p: AudioParam, v: number, t = 0.08) => p.setTargetAtTime(v, ctx.currentTime, t);

  const burst = (type: BiquadFilterType, f0: number, f1: number, len: number, gain: number, q = 0.7) => {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    const t = ctx.currentTime;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(f).connect(g).connect(out);
    src.start(t, Math.random() * 2, len + 0.05);
  };
  const thump = (f0: number, len: number, gain: number) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const t = ctx.currentTime;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(34, t + len);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + len);
  };

  // ---------- score ----------
  const music = ctx.createGain();
  music.gain.value = 0.55;
  const dry = ctx.createGain();
  dry.gain.value = 0.6;
  music.connect(dry).connect(out);
  music.connect(verb);
  let warm = 0;
  let icy = 0;
  let energy = 0;
  let next = ctx.currentTime + 0.3;
  let beat = 0;
  const pad = (semi: number, t: number, len: number, gain: number) => {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(300, t);
    f.frequency.linearRampToValueAtTime(700 + 900 * warm, t + len * 0.45);
    f.frequency.linearRampToValueAtTime(320, t + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + len * 0.3);
    g.gain.linearRampToValueAtTime(0, t + len * 1.12);
    f.connect(g).connect(music);
    for (const d of [-6, 5]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = hz(semi);
      o.detune.value = d;
      o.connect(f);
      o.start(t);
      o.stop(t + len * 1.15);
    }
  };
  const pluck = (semi: number, t: number, gain: number, pan: number) => {
    const o = ctx.createOscillator();
    const m = ctx.createOscillator();
    const mg = ctx.createGain();
    const g = ctx.createGain();
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    o.frequency.value = hz(semi);
    m.frequency.value = hz(semi) * 2;
    mg.gain.setValueAtTime(hz(semi) * 1.1, t);
    mg.gain.exponentialRampToValueAtTime(1, t + 0.5);
    m.connect(mg).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
    o.connect(g).connect(p).connect(music);
    o.start(t);
    m.start(t);
    o.stop(t + 1.8);
    m.stop(t + 1.8);
  };
  const STEP = 60 / 92 / 2;
  const compose = () => {
    if (ctx.state !== 'running') return;
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
    while (next < ctx.currentTime + 0.4) {
      const bar = Math.floor(beat / 16);
      const chord = (icy > 0.5 ? CHORDS.ice : CHORDS.warm)[bar % 4];
      const step = beat % 16;
      if (step === 0) chord.slice(0, 4).forEach((c, i) => pad(c + (i ? 0 : 0), next, STEP * 16, i ? 0.026 : 0.05));
      // A sparse figure that fills in as you speed up.
      const fig = [0, 3, 6, 10, 12, 14, 8, 5];
      const at = fig.indexOf(step);
      if (at >= 0 && at < 3 + Math.round(energy * 5)) {
        const n = chord[2 + ((beat * 5 + bar * 3) % 3)] + ((beat * 7 + bar) % 5 > 2 ? 12 : 0);
        pluck(n, next + Math.random() * 0.012, 0.05 + 0.03 * energy, Math.sin(beat * 2.1) * 0.5);
      }
      next += STEP;
      beat++;
    }
  };
  const timer = setInterval(compose, 120);
  signal.addEventListener('abort', () => clearInterval(timer), { once: true });

  return {
    setOn(on) {
      if (on) void ctx.resume();
      to(out.gain, on ? 0.9 : 0, 0.15);
    },
    setMusic: (v) => to(music.gain, v, 0.4),
    ride({ speed, edge, air, warm: w, ice, tuck }) {
      warm = w;
      icy = ice;
      const v = clamp(speed / 24);
      energy += (v - energy) * 0.02;
      to(wind.g.gain, 0.02 + v * v * 0.20 * (air ? 1.35 : 1) * (1 + tuck * 0.3));
      to(wind.f.frequency, 240 + 900 * v + (air ? 260 : 0));
      to(howl.g.gain, v * v * 0.045 * (0.4 + ice));
      to(howl.f.frequency, 520 + 500 * v + 60 * Math.sin(ctx.currentTime * 0.9));
      const e = Math.abs(edge);
      to(hiss.g.gain, air ? 0 : (0.012 + 0.16 * smooth(0.1, 0.9, e)) * smooth(2, 14, speed), 0.04);
      to(hiss.f.frequency, 3400 - 1500 * e + 900 * ice);
      to(hiss.pan.pan, clamp(-edge * 0.6, -0.6, 0.6));
      to(rumble.g.gain, air ? 0 : 0.26 * v * (0.5 + 0.5 * e), 0.04);
    },
    land(p) {
      thump(110, 0.26, 0.55 * clamp(p));
      burst('lowpass', 2400, 260, 0.5, 0.42 * clamp(p));
    },
    jump(p) {
      burst('bandpass', 500, 1900, 0.3, 0.10 + 0.12 * p, 1.2);
    },
    chime(step) {
      const scale = [0, 3, 5, 7, 10, 12, 15, 17, 19];
      pluck(3 + scale[Math.min(step, 8)], ctx.currentTime, 0.07, 0);
      pluck(3 + scale[Math.min(step, 8)] + 7, ctx.currentTime + 0.07, 0.045, 0.2);
    },
    crash() {
      thump(90, 0.4, 0.6);
      burst('lowpass', 1800, 160, 1.0, 0.5);
    },
    whoosh() {
      burst('bandpass', 300, 1400, 0.55, 0.12, 0.8);
    },
  };
}
