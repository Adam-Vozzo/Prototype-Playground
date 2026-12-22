/** Everything you hear is synthesised: purring, voices, paws and the brush of a hand over fur. */
import { createAudio, noiseBuffer } from '../../lib/audio';
import type { Voice } from './brain';

export class Sound {
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private noise!: AudioBuffer;
  private purrSrc!: AudioBufferSourceNode;
  private purrGain!: GainNode;
  private purrTone!: BiquadFilterNode;
  private brushGain!: GainNode;
  private brushTone!: BiquadFilterNode;
  on = true;

  constructor(private signal: AbortSignal) {}

  /** Browsers only allow sound after a tap, so this is called from one. */
  wake() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && this.on) void this.ctx.resume();
      return;
    }
    if (!this.on || this.signal.aborted) return;
    let ctx: AudioContext;
    try {
      ctx = this.ctx = createAudio(this.signal);
    } catch {
      this.on = false;
      return;
    }
    this.out = ctx.createGain();
    this.out.gain.value = 0.9;
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -12;
    this.out.connect(limit).connect(ctx.destination);
    this.noise = noiseBuffer(ctx, 2);

    this.purrSrc = ctx.createBufferSource();
    this.purrSrc.buffer = purrLoop(ctx);
    this.purrSrc.loop = true;
    this.purrTone = ctx.createBiquadFilter();
    this.purrTone.type = 'lowpass';
    this.purrTone.frequency.value = 900;
    this.purrGain = ctx.createGain();
    this.purrGain.gain.value = 0;
    this.purrSrc.connect(this.purrTone).connect(this.purrGain).connect(this.out);
    this.purrSrc.start();

    const brush = ctx.createBufferSource();
    brush.buffer = this.noise;
    brush.loop = true;
    this.brushTone = ctx.createBiquadFilter();
    this.brushTone.type = 'bandpass';
    this.brushTone.frequency.value = 2200;
    this.brushTone.Q.value = 0.5;
    this.brushGain = ctx.createGain();
    this.brushGain.gain.value = 0;
    brush.connect(this.brushTone).connect(this.brushGain).connect(this.out);
    brush.start();
  }

  toggle(on: boolean) {
    this.on = on;
    if (on) this.wake();
    else void this.ctx?.suspend();
  }
  pause(hidden: boolean) {
    if (!this.ctx) return;
    if (hidden) void this.ctx.suspend();
    else if (this.on) void this.ctx.resume();
  }

  /** Called every frame. purr and stroke are 0…1; breathing is −1 (out) … 1 (in); near is how close the camera is. */
  update(purr: number, breathing: number, stroke: number, near: number) {
    const { ctx } = this;
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    // the note drops and softens on the way in, and there's a tiny gap as the breath turns
    const breath = 0.35 + 0.65 * Math.min(1, Math.abs(breathing) * 1.8);
    this.purrGain.gain.setTargetAtTime(purr * breath * (breathing > 0 ? 0.75 : 1) * near * 0.9, t, 0.05);
    this.purrSrc.playbackRate.setTargetAtTime(breathing > 0 ? 0.92 : 1.05, t, 0.08);
    this.purrTone.frequency.setTargetAtTime(420 + 900 * purr * near + (breathing > 0 ? 0 : 200), t, 0.08);
    this.brushGain.gain.setTargetAtTime(stroke * 0.035, t, 0.04);
    this.brushTone.frequency.setTargetAtTime(1500 + stroke * 2200, t, 0.05);
  }

  step(speed: number) {
    const { ctx } = this;
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime, n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = this.noise;
    f.type = 'lowpass';
    f.frequency.value = 260 + Math.random() * 160;
    g.gain.setValueAtTime(Math.min(0.22, 0.05 + speed * 0.0008), t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.09);
    n.connect(f).connect(g).connect(this.out);
    n.start(t, Math.random());
    n.stop(t + 0.1);
  }

  say(kind: Voice, len: number, pitch: number, near: number) {
    const { ctx } = this;
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime + 0.02, end = t + len;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.connect(this.out);
    const curve = (p: AudioParam, pts: [number, number][]) => {
      p.setValueAtTime(pts[0][1], t);
      for (const [u, v] of pts.slice(1)) p.linearRampToValueAtTime(v, t + u * len);
    };
    const hiss = (freq: number, q: number, level: number) => {
      const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      n.buffer = this.noise;
      n.loop = true;
      f.type = 'bandpass';
      f.frequency.value = freq;
      f.Q.value = q;
      g.gain.value = level;
      n.connect(f).connect(g).connect(env);
      n.start(t, Math.random());
      n.stop(end + 0.05);
      return f;
    };
    if (kind === 'hiss') {
      hiss(3400, 0.7, 0.8);
      hiss(6200, 1.2, 0.4);
      curve(env.gain, [[0, 0.0001], [0.08, 0.32 * near], [0.6, 0.2 * near], [1, 0.0001]]);
      return;
    }
    if (kind === 'yawn') {
      const f = hiss(900, 1.4, 0.35);
      curve(f.frequency, [[0, 700], [0.45, 1500], [1, 500]]);
    }
    // a buzzy larynx…
    const wobble = Math.random() * 0.16 - 0.08;
    const f0 = 560 * pitch * (1 + wobble);
    const src = ctx.createOscillator(), src2 = ctx.createOscillator(), mix = ctx.createGain();
    src.type = 'sawtooth';
    src2.type = 'sawtooth';
    const notes: Record<Exclude<Voice, 'hiss'>, [number, number][]> = {
      meow: [[0, 0.84], [0.22, 1.18], [0.55, 1.1], [1, 0.72]],
      mew: [[0, 1.12], [0.35, 1.42], [1, 1.16]],
      trill: [[0, 0.66], [0.6, 0.92], [1, 1.2]],
      grumble: [[0, 0.5], [0.4, 0.46], [1, 0.36]],
      yawn: [[0, 0.7], [0.4, 1.15], [1, 0.45]],
    };
    curve(src.frequency, notes[kind].map(([u, v]) => [u, v * f0]));
    curve(src2.frequency, notes[kind].map(([u, v]) => [u, v * f0 * 1.006]));
    const vib = ctx.createOscillator(), depth = ctx.createGain();
    vib.frequency.value = kind === 'trill' ? 24 : kind === 'grumble' ? 31 : 6.5;
    depth.gain.value = kind === 'trill' ? f0 * 0.09 : kind === 'grumble' ? f0 * 0.10 : f0 * 0.012;
    vib.connect(depth);
    depth.connect(src.frequency);
    depth.connect(src2.frequency);
    mix.gain.value = 0.5;
    src.connect(mix);
    src2.connect(mix);
    // …through a mouth that opens and closes: mmm-iii-aaa-ooo
    const shapes: Record<Exclude<Voice, 'hiss'>, [number, number][][]> = {
      meow: [[[0, 420], [0.18, 780], [0.45, 1180], [0.75, 900], [1, 480]], [[0, 1500], [0.18, 2500], [0.45, 2050], [0.75, 1450], [1, 950]], [[0, 3300], [0.5, 3700], [1, 3000]]],
      mew: [[[0, 500], [0.4, 800], [1, 560]], [[0, 1900], [0.4, 2700], [1, 1900]], [[0, 3600], [1, 3500]]],
      trill: [[[0, 420], [1, 620]], [[0, 1300], [1, 1900]], [[0, 2900], [1, 3100]]],
      grumble: [[[0, 420], [1, 380]], [[0, 1100], [1, 900]], [[0, 2500], [1, 2300]]],
      yawn: [[[0, 500], [0.45, 1100], [1, 450]], [[0, 1600], [0.45, 1900], [1, 1000]], [[0, 3200], [1, 2800]]],
    };
    shapes[kind].forEach((s, i) => {
      const f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass';
      f.Q.value = [5, 8, 9][i];
      curve(f.frequency, s.map(([u, v]) => [u, v * (0.75 + 0.25 * pitch)]));
      g.gain.value = [1.5, 1.05, 0.35][i];
      mix.connect(f).connect(g).connect(env);
    });
    const loud = { meow: 0.42, mew: 0.3, trill: 0.3, grumble: 0.34, yawn: 0.12 }[kind] * near;
    curve(env.gain, kind === 'meow' ? [[0, 0.0001], [0.1, loud * 0.6], [0.35, loud], [0.75, loud * 0.6], [1, 0.0001]] : [[0, 0.0001], [0.15, loud], [0.7, loud * 0.8], [1, 0.0001]]);
    for (const o of [src, src2, vib]) {
      o.start(t);
      o.stop(end + 0.05);
    }
  }
}

/** Two seconds of purr: about 26 soft knocks a second, no two quite alike. */
function purrLoop(ctx: AudioContext): AudioBuffer {
  const rate = ctx.sampleRate, n = Math.floor(rate * 2), beats = 52;
  const buf = ctx.createBuffer(1, n, rate), d = buf.getChannelData(0);
  for (let b = 0; b < beats; b++) {
    const at = Math.floor(((b + (Math.random() - 0.5) * 0.09) / beats) * n);
    const loud = 0.75 + 0.35 * Math.random(), low = 78 + Math.random() * 14, mid = 190 + Math.random() * 60;
    let r1 = 0, r2 = 0;
    const len = Math.floor(rate * 0.045);
    for (let i = 0; i < len; i++) {
      const t = i / rate, w = Math.random() * 2 - 1;
      r1 += (w - r1) * 0.16;
      r2 += (r1 - r2) * 0.05;
      const body = Math.sin(2 * Math.PI * low * t) * Math.exp(-t * 70) * 0.55 + Math.sin(2 * Math.PI * mid * t) * Math.exp(-t * 120) * 0.35;
      const rasp = (r1 - r2) * Math.exp(-t * 95) * 1.5 * Math.min(1, t * 900);
      const k = (at + i + n) % n;
      d[k] += (body + rasp) * loud * 0.55;
    }
  }
  return buf;
}
