/**
 * The studio everything is recorded in: cached buffers, a look-ahead scheduler, faders that know
 * where they are, a shared reverb, and `Scope`, which owns every node of one sound so it can all
 * be stopped and freed together. Works on any BaseAudioContext, so patches can be rendered offline.
 */
import { type Samples, TAU, clamp, pinkLoop, rr, white } from './dsp';

const LOOKAHEAD = 0.8;
const MAX_VOICES = 72;
/** Points per wander cycle, and the length of the looped control buffers. */
const STEPS = 8;
const CONTROL = 4096;

interface Task {
  next: number;
  fn: (t: number) => number;
}

/** Pitch, pan and filters move slowly here: once per block sounds the same and costs far less. */
function perBlock(...params: AudioParam[]): void {
  for (const p of params) {
    try {
      p.automationRate = 'k-rate';
    } catch {
      /* fixed in this engine */
    }
  }
}

/** A gain that ramps, and can be redirected mid-ramp without a jump. */
export class Fader {
  readonly node: GainNode;
  private from: number;
  private to_: number;
  private t0 = 0;
  private t1 = 0;
  constructor(
    private ctx: BaseAudioContext,
    value: number,
  ) {
    this.node = ctx.createGain();
    this.node.gain.value = value;
    this.from = this.to_ = value;
  }
  value(t: number): number {
    if (t >= this.t1) return this.to_;
    if (t <= this.t0) return this.from;
    return this.from + ((this.to_ - this.from) * (t - this.t0)) / (this.t1 - this.t0);
  }
  to(v: number, seconds: number): void {
    const t = this.ctx.currentTime;
    const now = this.value(t);
    const p = this.node.gain;
    p.cancelScheduledValues(t);
    p.setValueAtTime(now, t);
    p.linearRampToValueAtTime(v, t + seconds);
    this.from = now;
    this.to_ = v;
    this.t0 = t;
    this.t1 = t + seconds;
  }
}

export interface ShotOptions {
  gain?: number;
  /** Playback speed, 1 = as printed. */
  rate?: number;
  out?: AudioNode;
  pan?: number;
  /** Low-pass in Hz: distance. */
  lp?: number;
  /** Skipped when the mix is already busy. */
  minor?: boolean;
  offset?: number;
  dur?: number;
}

/** A finished recording, on its way from the print worker. */
export interface Print { key: string; sr: number; chs: Float32Array[] }

export class Kit {
  readonly sr: number;
  /** Everything sums here, before the master chain. */
  readonly input: GainNode;
  /** Send to the shared hall. */
  readonly hall: GainNode;
  readonly master: Fader;
  private prints = new Map<string, AudioBuffer>();
  private tasks = new Set<Task>();
  private ends: number[] = [];
  private waves = new Map<string, PeriodicWave>();
  private pending: (() => void)[] = [];

  constructor(
    readonly ctx: BaseAudioContext,
    /** Recordings made elsewhere, taken from here instead of being made again. */
    private stock?: Map<string, Print>,
    /** Told of every recording made here. */
    private made?: (key: string, buf: AudioBuffer) => void,
  ) {
    this.sr = ctx.sampleRate;
    this.input = ctx.createGain();
    this.hall = ctx.createGain();
    const rumbleCut = this.filter('highpass', 26, 0.6);
    const glue = ctx.createDynamicsCompressor();
    glue.threshold.value = -20;
    glue.knee.value = 14;
    glue.ratio.value = 2.6;
    glue.attack.value = 0.008;
    glue.release.value = 0.28;
    // The node adds its own make-up gain; take most of it back so quiet material keeps its level.
    const trim = ctx.createGain();
    trim.gain.value = 0.62;
    // A soft ceiling just below -1 dBFS. The curve covers ±4 so nothing can wrap round or square off.
    const ceiling = ctx.createWaveShaper();
    const curve = new Float32Array(8193);
    for (let i = 0; i < curve.length; i++) {
      const x = ((i - 4096) / 4096) * 4;
      const m = Math.abs(x);
      curve[i] = Math.sign(x) * (m < 0.55 ? m : 0.55 + 0.325 * Math.tanh((m - 0.55) / 0.325));
    }
    ceiling.curve = curve;
    const pre = ctx.createGain();
    pre.gain.value = 0.25;
    this.master = new Fader(ctx, 1);
    this.input
      .connect(rumbleCut)
      .connect(glue)
      .connect(trim)
      .connect(pre)
      .connect(ceiling)
      .connect(this.master.node)
      .connect(ctx.destination);

    const verb = ctx.createConvolver();
    // The hall takes a moment to build; the first dry touches need not wait for it.
    this.prewarm(() => (verb.buffer = this.impulse()));
    const back = ctx.createGain();
    back.gain.value = 1.9;
    this.hall.connect(verb).connect(back).connect(this.input);
  }

  get now(): number {
    return this.ctx.currentTime;
  }

  // ------------------------------------------------------------ buffers

  /** Makes a buffer the first time it is asked for. `half` prints at half rate (dull sounds). */
  print(key: string, make: (sr: number) => Samples | Samples[], half = false): AudioBuffer {
    let buf = this.prints.get(key);
    if (!buf) {
      const ready = this.stock?.get(key);
      const sr = ready ? ready.sr : half && this.sr >= 44100 ? this.sr / 2 : this.sr;
      const made = ready ? ready.chs : make(sr);
      const chs = Array.isArray(made) ? made : [made];
      // The hall must run at the speed of the room it is used in. It is noise: nobody hears a few per cent.
      buf = this.ctx.createBuffer(chs.length, chs[0]!.length, key === 'hall' ? this.sr : sr);
      chs.forEach((x, i) => buf!.getChannelData(i).set(x));
      this.prints.set(key, buf);
      this.stock?.delete(key);
      if (!ready) this.made?.(key, buf);
    }
    return buf;
  }

  /** Set while recordings are still arriving from elsewhere: making them here as well would only cost frames. */
  hold = false;
  /** Queue buffer printing for idle moments; `idle()` runs one job. */
  prewarm(...jobs: (() => void)[]): void {
    this.pending.push(...jobs);
  }
  idle(): boolean {
    if (!this.hold) this.pending.shift()?.();
    return this.pending.length > 0;
  }

  /** Another print, played from its end to its beginning. */
  backwards(key: string, of: AudioBuffer): AudioBuffer {
    return this.print(`${key}-back`, () => Array.from({ length: of.numberOfChannels }, (_, i) => of.getChannelData(i).slice().reverse()), of.sampleRate < this.sr);
  }

  bed(kind: 'white' | 'pink'): AudioBuffer {
    return kind === 'white'
      ? this.print('white', (sr) => [0, 1].map(() => white(new Float32Array(Math.floor(sr * 2.7)), sr, 0.5)))
      : this.print('pink', (sr) => [0, 1].map(() => pinkLoop(sr, 6.1)));
  }

  /** A 3.6 s hall: soft onset, dark tail, decorrelated sides, no mud. */
  private impulse(): AudioBuffer {
    return this.print('hall', (sr) =>
      [0, 1].map(() => {
        const n = Math.floor(sr * 3.6);
        const pre = Math.floor(sr * 0.016);
        const x = new Float32Array(n);
        white(x.subarray(pre), sr);
        let lp = 0;
        let low = 0;
        let k = 0;
        let e = 0;
        for (let i = pre; i < n; i++) {
          if ((i & 63) === 0) {
            const t = (i - pre) / sr;
            k = 1 - Math.exp((-TAU * (900 + 9500 * Math.exp(-t * 2.4))) / sr);
            e = (1 - Math.exp(-t / 0.018)) * 10 ** (-t * (60 / 20 / 3.1)) * Math.min(1, (3.6 - t) * 3);
          }
          lp += (x[i]! - lp) * k;
          low += (lp - low) * 0.022;
          x[i] = (lp - low) * e;
        }
        // A few discrete early reflections give the room walls.
        for (let i = 0; i < 9; i++) x[Math.floor(sr * rr(0.007, 0.075))]! += rr(-0.55, 0.55);
        return x;
      }),
    );
  }

  /** Slow, smooth randomness as audio: `drift` wanders in −1…1, `gust` is mostly low with rare swells to 1. */
  private control(kind: 'drift' | 'gust'): AudioBuffer {
    return this.print(`ctl-${kind}`, () => {
      const x = new Float32Array(CONTROL);
      const keys = Array.from({ length: CONTROL / STEPS }, () => rr(-1, 1));
      for (let i = 0; i < CONTROL; i++) {
        const k = Math.floor(i / STEPS);
        const u = (i % STEPS) / STEPS;
        const K = (j: number): number => keys[(k + j + keys.length) % keys.length]!;
        // Catmull–Rom: no corners, no loop seam.
        const [a, b, c, d] = [K(-1), K(0), K(1), K(2)];
        const v = b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
        x[i] = kind === 'drift' ? clamp(v, -1, 1) : clamp(v * 0.5 + 0.5) ** 2.2;
      }
      return x;
    });
  }

  controlSource(kind: 'drift' | 'gust', hz: number): AudioBufferSourceNode {
    const src = this.ctx.createBufferSource();
    src.buffer = this.control(kind);
    src.loop = true;
    src.playbackRate.value = (hz * STEPS) / src.buffer.sampleRate;
    return src;
  }

  /** Oscillator wave from harmonic amplitudes (index 0 = fundamental). */
  wave(key: string, amps: () => number[]): PeriodicWave {
    let w = this.waves.get(key);
    if (!w) {
      const a = amps();
      const im = new Float32Array(a.length + 1);
      im.set(a, 1);
      w = this.ctx.createPeriodicWave(new Float32Array(a.length + 1), im);
      this.waves.set(key, w);
    }
    return w;
  }

  // ------------------------------------------------------------ nodes

  gain(v: number, to?: AudioNode): GainNode {
    const g = this.ctx.createGain();
    g.gain.value = v;
    if (to) g.connect(to);
    return g;
  }

  filter(type: BiquadFilterType, f: number, q = 0.7, to?: AudioNode): BiquadFilterNode {
    const b = this.ctx.createBiquadFilter();
    b.type = type;
    perBlock(b.frequency, b.detune, b.Q);
    b.frequency.value = Math.min(f, this.sr * 0.47);
    // Low/high-pass Q is in dB in Web Audio; take it as a plain Q everywhere.
    b.Q.value = type === 'lowpass' || type === 'highpass' ? 20 * Math.log10(q) : q;
    if (to) b.connect(to);
    return b;
  }

  pan(v: number, to?: AudioNode): AudioNode {
    if (!this.ctx.createStereoPanner) return this.gain(1, to);
    const p = this.ctx.createStereoPanner();
    perBlock(p.pan);
    p.pan.value = clamp(v, -1, 1);
    if (to) p.connect(to);
    return p;
  }

  /** Plays a print once. Returns null if the mix is full. */
  shot(buf: AudioBuffer, t: number, o: ShotOptions = {}): AudioBufferSourceNode | null {
    const now = this.now;
    const start = Math.max(t, now);
    this.ends = this.ends.filter((e) => e > now);
    if (this.ends.length >= (o.minor ? MAX_VOICES * 0.7 : MAX_VOICES)) return null;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const rate = o.rate ?? 1;
    src.playbackRate.value = rate;
    const g = this.gain(o.gain ?? 1);
    let head: AudioNode = src;
    const chain: AudioNode[] = [src, g];
    if (o.lp) {
      const f = this.filter('lowpass', o.lp, 0.6);
      head = head.connect(f);
      chain.push(f);
    }
    head.connect(g);
    if (o.pan) {
      const p = this.pan(o.pan, o.out ?? this.input);
      g.connect(p);
      chain.push(p);
    } else g.connect(o.out ?? this.input);
    const dur = (o.dur ?? buf.duration - (o.offset ?? 0)) / rate;
    src.start(start, o.offset ?? 0);
    this.ends.push(start + dur);
    src.onended = () => chain.forEach((n) => n.disconnect());
    return src;
  }

  // ------------------------------------------------------------ time

  /** Calls `fn(t)` ahead of time `t`; it returns the seconds until the next call. */
  every(start: number, fn: (t: number) => number): () => void {
    const task: Task = { next: start, fn };
    this.tasks.add(task);
    return () => this.tasks.delete(task);
  }

  /** Runs everything due in the next moments. Called on a timer, or by an offline renderer. */
  pump(): void {
    const now = this.now;
    for (const task of this.tasks) {
      // After a long stall on the main thread, carry on from here rather than catching up in a burst.
      if (task.next < now - 0.03) task.next = now + 0.02;
      for (let guard = 0; guard < 96 && task.next < now + LOOKAHEAD; guard++) {
        task.next += Math.max(0.005, task.fn(task.next));
      }
    }
  }
}

/** One running sound: everything it starts is stopped together. Patches write into `out`. */
export class Scope {
  readonly out: GainNode;
  private sources = new Set<AudioScheduledSourceNode>();
  private cancels: (() => void)[] = [];
  private nodes: AudioNode[] = [];
  private ended = false;

  constructor(
    readonly kit: Kit,
    /** When the sound begins. */
    readonly t0: number,
  ) {
    this.out = kit.gain(1);
  }

  private keep<T extends AudioScheduledSourceNode>(src: T): T {
    this.sources.add(src);
    return src;
  }

  gain(v: number, to: AudioNode = this.out): GainNode {
    return this.kit.gain(v, to);
  }
  filter(type: BiquadFilterType, f: number, q = 0.7, to: AudioNode = this.out): BiquadFilterNode {
    return this.kit.filter(type, f, q, to);
  }
  pan(v: number, to: AudioNode = this.out): AudioNode {
    return this.kit.pan(v, to);
  }
  /** Fixed positions across the stage, left to right; grains choose one instead of owning a panner. */
  lanes(n: number, width = 0.8, to: AudioNode = this.out): AudioNode[] {
    return Array.from({ length: n }, (_, i) => this.pan(n === 1 ? 0 : width * ((2 * i) / (n - 1) - 1), to));
  }

  /** Endless noise from a random point of a shared buffer. */
  noise(kind: 'white' | 'pink', to: AudioNode, rate = 1): AudioBufferSourceNode {
    return this.loop(this.kit.bed(kind), to, rate);
  }

  loop(buf: AudioBuffer, to: AudioNode, rate = 1): AudioBufferSourceNode {
    const src = this.keep(this.kit.ctx.createBufferSource());
    src.buffer = buf;
    src.loop = true;
    src.playbackRate.value = rate;
    src.connect(to);
    src.start(this.t0, Math.random() * buf.duration);
    return src;
  }

  osc(wave: 'sine' | PeriodicWave, f: number, to: AudioNode, detune = 0, from = this.t0, until?: number): OscillatorNode {
    const o = this.keep(this.kit.ctx.createOscillator());
    if (wave !== 'sine') o.setPeriodicWave(wave);
    perBlock(o.frequency, o.detune);
    o.frequency.value = f;
    o.detune.value = detune;
    o.connect(to);
    o.start(from);
    if (until !== undefined) {
      o.stop(until);
      o.onended = () => {
        o.disconnect();
        this.sources.delete(o);
      };
    }
    return o;
  }

  /**
   * Moves parameters together along one random curve, `hz` changes of mind a second, each between
   * its own min and max. Sharing the curve is what makes a gust louder, higher and brighter at once.
   */
  move(kind: 'drift' | 'gust', hz: number, ...targets: [param: AudioParam, min: number, max: number][]): void {
    const src = this.keep(this.kit.controlSource(kind, hz));
    for (const [param, min, max] of targets) {
      const g = this.kit.gain(kind === 'drift' ? (max - min) / 2 : max - min);
      param.value = kind === 'drift' ? (min + max) / 2 : min;
      src.connect(g);
      g.connect(param);
      this.nodes.push(g);
    }
    src.start(this.t0, Math.random() * src.buffer!.duration);
  }
  wander(param: AudioParam, min: number, max: number, hz: number, kind: 'drift' | 'gust' = 'drift'): void {
    this.move(kind, hz, [param, min, max]);
  }

  every(delay: number, fn: (t: number) => number): void {
    this.cancels.push(this.kit.every(this.t0 + delay, fn));
  }

  shot(buf: AudioBuffer, t: number, o: ShotOptions = {}): void {
    const src = this.kit.shot(buf, t, { out: this.out, ...o });
    if (!src) return;
    this.sources.add(src);
    const done = src.onended;
    src.onended = (e) => {
      done?.call(src, e);
      this.sources.delete(src);
    };
  }

  /** Ends everything at time `t` (the caller has faded it by then). */
  stop(t: number): void {
    if (this.ended) return;
    this.ended = true;
    this.cancels.forEach((c) => c());
    const free = (): void => {
      this.out.disconnect();
      this.nodes.forEach((n) => n.disconnect());
      this.sources.clear();
    };
    // Unplug only when the very last source has finished, never under one that is still fading.
    let left = 0;
    for (const s of this.sources) {
      try {
        s.stop(t);
        left++;
        s.addEventListener('ended', () => --left === 0 && free(), { once: true });
      } catch {
        /* already finished */
      }
    }
    if (!left) free();
  }
}
