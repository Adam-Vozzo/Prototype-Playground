/** The mixing desk: buses, one room, one limiter, and a way to play a recording that always cleans up after itself. */
import { db } from './dsp';
import type { Print } from './prints';

/** Recordings waiting to be played. Filled by the worker; turned into buffers the first time they're wanted. */
export class Stock {
  private raw = new Map<string, Print>();
  private bufs = new Map<string, AudioBuffer>();
  add(p: Print): void {
    if (!this.bufs.has(p.key)) this.raw.set(p.key, p);
  }
  has(key: string): boolean {
    return this.raw.has(key) || this.bufs.has(key);
  }
  get(key: string): AudioBuffer | null {
    const b = this.bufs.get(key);
    if (b) return b;
    const p = this.raw.get(key);
    if (!p) return null;
    const n = new AudioBuffer({ length: p.chs[0].length, numberOfChannels: p.chs.length, sampleRate: p.sr });
    p.chs.forEach((c, i) => n.copyToChannel(c, i));
    this.raw.delete(key);
    this.bufs.set(key, n);
    return n;
  }
  /** Let go of everything a floor no longer needs. */
  keep(keys: ReadonlySet<string>): void {
    for (const m of [this.raw, this.bufs]) for (const k of m.keys()) if (!keys.has(k)) m.delete(k);
  }
  get size(): number {
    return this.raw.size + this.bufs.size;
  }
  clear(): void {
    this.raw.clear();
    this.bufs.clear();
  }
}

export interface PlayOpts {
  /** Context time; the past means now. */
  t?: number;
  g?: number;
  rate?: number;
  /** Slide the speed here by the end of `len`. */
  to?: number;
  pan?: number;
  out: AudioNode;
  /** Also to the room, at this gain. */
  wet?: number;
  room?: AudioNode;
  /** Seconds into the recording. */
  off?: number;
  /** Seconds to play; missing = all of it. */
  len?: number;
  loop?: boolean;
  atk?: number;
  rel?: number;
}
export interface Voice {
  t0: number;
  /** When it ends by itself; Infinity for loops. */
  t1: number;
  g: number;
  gain: GainNode;
  src: AudioBufferSourceNode;
  /** Fade out from `t` over `fade` seconds. */
  stop(t: number, fade?: number): void;
}

/** Bends straight lines near the top, so nothing ever squares off. */
function ceiling(): Float32Array<ArrayBuffer> {
  const c = new Float32Array(4097);
  for (let i = 0; i < c.length; i++) {
    const x = ((i - 2048) / 2048) * 2;
    const m = Math.abs(x);
    c[i] = Math.sign(x) * (m < 0.7 ? m : 0.7 + 0.19 * Math.tanh((m - 0.7) / 0.19));
  }
  return c;
}
export function tanhCurve(k: number, bias = 0): Float32Array<ArrayBuffer> {
  const c = new Float32Array(1025);
  for (let i = 0; i < c.length; i++) c[i] = Math.tanh(((i - 512) / 512) * k + bias) - Math.tanh(bias);
  return c;
}

export class Desk {
  /** Everything the score plays goes in here… */
  readonly music: GainNode;
  /** …through a filter for "the next room", a delay that can stop like a tape, and a ducker. */
  readonly tone: BiquadFilterNode;
  readonly tape: DelayNode;
  readonly duck: GainNode;
  readonly musicVol: GainNode;
  readonly sfx: GainNode;
  readonly beds: GainNode;
  readonly musicWet: GainNode;
  readonly sfxWet: GainNode;
  /** Whole output, for fading in and out. */
  readonly master: GainNode;
  private room: ConvolverNode;
  /** Sounding or scheduled right now. */
  live = 0;

  constructor(readonly ctx: BaseAudioContext) {
    const c = ctx;
    const gain = (v = 1) => {
      const g = c.createGain();
      g.gain.value = v;
      return g;
    };
    const sum = gain();
    const cut = c.createBiquadFilter();
    cut.type = 'highpass';
    cut.frequency.value = 30;
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -6;
    lim.knee.value = 0;
    lim.ratio.value = 20;
    lim.attack.value = 0.003;
    lim.release.value = 0.15;
    // the compressor adds make-up gain nobody asked for
    const trim = gain(db(-3.42) / 2);
    const top = c.createWaveShaper();
    top.curve = ceiling();
    top.oversample = '2x';
    this.master = gain(0);
    sum.connect(cut).connect(lim).connect(trim).connect(top).connect(this.master).connect(c.destination);

    this.music = gain();
    this.tone = c.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.frequency.value = 20000;
    this.tone.Q.value = 0.5;
    slow(this.tone);
    this.tape = c.createDelay(1.5);
    this.tape.delayTime.value = 0;
    this.duck = gain();
    this.musicVol = gain();
    this.music.connect(this.tone).connect(this.tape).connect(this.duck).connect(this.musicVol).connect(sum);
    this.sfx = gain();
    this.sfx.connect(sum);
    this.beds = gain();
    this.beds.connect(this.sfx);

    this.room = c.createConvolver();
    this.room.normalize = false;
    this.musicWet = gain();
    this.sfxWet = gain();
    this.musicWet.connect(this.room);
    this.sfxWet.connect(this.room);
    this.room.connect(sum);
  }
  /** The stairwell arrives a moment after the first sounds do. */
  setRoom(b: AudioBuffer): void {
    if (this.room.buffer) return;
    // convolvers insist on the context's own rate
    const sr = this.ctx.sampleRate;
    const k = b.sampleRate / sr;
    const n = Math.floor((b.length - 1) / k);
    const out = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: sr });
    for (let c = 0; c < 2; c++) {
      const x = b.getChannelData(Math.min(c, b.numberOfChannels - 1));
      const y = out.getChannelData(c);
      for (let i = 0; i < n; i++) {
        const p = i * k, a = Math.floor(p);
        y[i] = (x[a] + (p - a) * (x[a + 1] - x[a])) * Math.sqrt(k);
      }
    }
    this.room.buffer = out;
  }

  play(buf: AudioBuffer, o: PlayOpts): Voice {
    const c = this.ctx;
    const t = Math.max(o.t ?? 0, c.currentTime);
    const g = o.g ?? 1;
    const rate = o.rate ?? 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const gain = c.createGain();
    const off = Math.min(o.off ?? 0, buf.duration - 0.005);
    const whole = (buf.duration - off) / Math.min(rate, o.to ?? rate);
    const len = o.loop ? Infinity : Math.min(o.len ?? whole, whole);
    const atk = o.atk ?? 0;
    const p = gain.gain;
    if (atk) {
      p.setValueAtTime(0, t);
      p.linearRampToValueAtTime(g, t + atk);
    } else p.setValueAtTime(g, t);
    let end: AudioNode = gain;
    let pan: StereoPannerNode | null = null;
    src.connect(gain);
    if (o.pan) {
      pan = c.createStereoPanner();
      pan.pan.value = Math.max(-1, Math.min(1, o.pan));
      end = gain.connect(pan);
    }
    end.connect(o.out);
    let wet: GainNode | null = null;
    if (o.wet) {
      wet = c.createGain();
      wet.gain.value = o.wet;
      gain.connect(wet).connect(o.room ?? this.sfxWet);
    }
    if (o.loop) src.loop = true;
    src.start(t, off);
    if (o.to !== undefined && len < Infinity) {
      src.playbackRate.setValueAtTime(rate, t);
      src.playbackRate.exponentialRampToValueAtTime(o.to, t + len);
    }
    if (o.len !== undefined && len < Infinity) {
      const rel = Math.min(o.rel ?? 0.005, len * 0.4);
      p.setValueAtTime(g, Math.max(t + atk, t + len - rel));
      p.linearRampToValueAtTime(0, t + len);
      src.stop(t + len + 0.002);
    }
    this.live++;
    src.onended = () => {
      this.live--;
      src.disconnect();
      gain.disconnect();
      pan?.disconnect();
      wet?.disconnect();
    };
    const v: Voice = {
      t0: t, t1: t + len, g, gain, src,
      stop: (at, fade = 0.004) => {
        const now = Math.max(at, c.currentTime);
        if (now >= v.t1 - (o.len === undefined ? 0 : (o.rel ?? 0.005))) return;
        if (now <= v.t0) {
          p.cancelScheduledValues(0);
          p.setValueAtTime(0, 0);
          src.stop(Math.max(v.t0, c.currentTime) + 0.001);
        } else {
          p.cancelScheduledValues(now);
          if (atk && now < v.t0 + atk) p.setValueAtTime((g * (now - v.t0)) / atk, now);
          // from wherever it is, even half way through somebody else's fade
          p.setTargetAtTime(0, now, fade / 3);
          src.stop(now + fade * 2);
        }
        v.t1 = now + fade;
      },
    };
    return v;
  }

  /** Lower the music for a moment. The deepest request wins; they never add up. */
  private ducked = { to: 1, until: -1, full: -1 };
  dip(dB: number, hold = 0.08): void {
    const t = this.ctx.currentTime;
    const to = db(dB);
    const d = this.ducked;
    if (t < d.until && to >= d.to) return;
    if (dB < -3 && t - d.full < 0.4) return;
    if (dB < -3) d.full = t;
    const p = this.duck.gain;
    p.cancelScheduledValues(t);
    p.setTargetAtTime(to, t, 0.005);
    p.setTargetAtTime(1, t + 0.015 + hold, 0.09);
    d.to = to;
    d.until = t + 0.015 + hold;
  }

  // The tape machine. A delay that grows makes the music slow down; one that shrinks makes it catch up. Where it is has
  // to be worked out here, because not every browser will say.
  private reel = { t0: 0, t1: 0, a: 0, b: 0, bend: false, drag: 0, t2: 0 };
  private reelAt(t: number): number {
    const r = this.reel;
    if (t <= r.t0) return r.a;
    if (t < r.t1) return r.a + (r.b - r.a) * ((t - r.t0) / (r.t1 - r.t0)) ** (r.bend ? 2 : 1);
    return r.b + r.drag * (Math.min(t, r.t2) - r.t1);
  }
  /** The music's speed falls to `speed` over `seconds`, then stays there for `more` seconds. 0 is a dead stop. */
  slump(speed: number, seconds: number, more = 0): void {
    const t = this.ctx.currentTime + 0.005;
    const p = this.tape.delayTime;
    const a = this.reelAt(t);
    const b = Math.min(1.45, a + ((1 - speed) * seconds) / 2);
    const drag = Math.min(1 - speed, (1.45 - b) / Math.max(0.01, more));
    p.cancelScheduledValues(0);
    p.setValueAtTime(a, t);
    for (let i = 1; i <= 16; i++) p.linearRampToValueAtTime(a + (b - a) * (i / 16) ** 2, t + (seconds * i) / 16);
    if (more) p.linearRampToValueAtTime(b + drag * more, t + seconds + more);
    this.reel = { t0: t, t1: t + seconds, a, b, bend: true, drag: more ? drag : 0, t2: t + seconds + more };
  }
  /** Back up to speed, catching up what was missed. */
  spin(seconds: number): void {
    const t = this.ctx.currentTime;
    const p = this.tape.delayTime;
    const a = this.reelAt(t);
    p.cancelScheduledValues(0);
    p.setValueAtTime(a, t);
    p.linearRampToValueAtTime(0, t + seconds);
    this.reel = { t0: t, t1: t + seconds, a, b: 0, bend: false, drag: 0, t2: t + seconds };
  }
}
/** Filters that move slowly needn't be worked out for every sample. */
export function slow(f: BiquadFilterNode): BiquadFilterNode {
  for (const p of [f.frequency, f.Q, f.gain]) {
    try {
      p.automationRate = 'k-rate';
    } catch {
      /* fixed in this browser */
    }
  }
  return f;
}
