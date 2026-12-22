// The place, heard. One bed of wind, water and a low chord, and a few spots that belong to things you can see.
// Everything is made here from noise and simple waves; there are no recordings.
import type { BiomeId } from '../engine/world.ts';

export type Heard = 'rook' | 'dove' | 'finch' | 'wren' | 'wings' | 'drip' | 'splash' | 'thunder';
export interface Bed {
  biome: BiomeId;
  gust: number;
  rain: number;
  night: number;
  /** How much of the view is water, 0 to 1. */
  water: number;
}

const CHORD: Record<BiomeId, number[]> = {
  bells: [146.8, 220, 329.6],
  glass: [196, 293.7, 440],
  kilns: [110, 164.8, 261.6],
};
/** Seconds between the place's own calls: a far bell, glass settling, the fires. */
const CALL: Record<BiomeId, [number, number]> = { bells: [14, 34], glass: [5, 14], kilns: [0.25, 1.6] };
const LOUD = 0.8;
/** How far each voice stands out of the bed. Set by measuring, through a phone speaker's range. */
const LIFT: Record<Heard | 'bell' | 'ting' | 'crack', number> = { rook: 6.5, dove: 2.2, finch: 11, wren: 10, wings: 6, drip: 6, splash: 2.2, thunder: 4.6, bell: 2.8, ting: 5.5, crack: 8 };

export class Sound {
  on = false;
  private ctx: BaseAudioContext | null = null;
  private out!: GainNode;
  private echo!: ConvolverNode;
  private noise!: AudioBuffer;
  private wind!: { g: GainNode; f: BiquadFilterNode };
  private hiss!: GainNode;
  private lap!: { g: GainNode; f: BiquadFilterNode };
  private hum!: { g: GainNode; f: BiquadFilterNode; o: OscillatorNode[] };
  private biome: BiomeId | '' = '';
  private nextCall = 0;
  private busy: number[] = [];
  private hushed = false;
  private real: AudioContext | null = null;

  /** Must be called from a tap: browsers keep pages silent otherwise. */
  async turn(on: boolean): Promise<void> {
    this.on = on;
    if (on && !this.real) {
      this.real = new AudioContext({ latencyHint: 'playback' });
      this.build(this.real);
    }
    await this.settle();
  }
  /** Paused, or the page is hidden. */
  hush(on: boolean): void {
    this.hushed = on;
    void this.settle();
  }
  private async settle(): Promise<void> {
    const c = this.real;
    if (!c || c.state === 'closed') return;
    const play = this.on && !this.hushed;
    if (play) {
      await c.resume();
      this.out.gain.setTargetAtTime(LOUD, c.currentTime, 0.5);
    } else {
      this.out.gain.setTargetAtTime(0, c.currentTime, 0.06);
      setTimeout(() => {
        if (!(this.on && !this.hushed) && c.state === 'running') void c.suspend();
      }, 350);
    }
  }
  dispose(): void {
    this.on = false;
    void this.real?.close();
    this.real = null;
    this.ctx = null;
  }

  /** Lay the bed. Takes any audio context, so it can be rendered and measured without speakers. */
  build(c: BaseAudioContext): void {
    this.ctx = c;
    this.biome = '';
    this.nextCall = 0;
    this.busy = [];
    const rate = c.sampleRate;
    this.noise = c.createBuffer(1, rate * 5, rate);
    const n = this.noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    const tail = c.createBuffer(2, Math.floor(rate * 2.6), rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = tail.getChannelData(ch);
      let low = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / d.length;
        // The tail gets duller as it fades, as it does between stone walls.
        low += (Math.random() * 2 - 1 - low) * (0.5 - 0.42 * t);
        d[i] = low * (1 - t) ** 3;
      }
    }
    this.out = c.createGain();
    this.out.gain.value = this.real ? 0 : LOUD;
    const limit = c.createDynamicsCompressor();
    limit.threshold.value = -14;
    limit.ratio.value = 6;
    this.out.connect(limit).connect(c.destination);
    this.echo = c.createConvolver();
    this.echo.buffer = tail;
    const wet = c.createGain();
    wet.gain.value = 0.5;
    this.echo.connect(wet).connect(this.out);

    const air = (type: BiquadFilterType, hz: number, q: number, rateOf: number) => {
      const s = c.createBufferSource();
      s.buffer = this.noise;
      s.loop = true;
      s.playbackRate.value = rateOf;
      const f = c.createBiquadFilter();
      f.type = type;
      f.frequency.value = hz;
      f.Q.value = q;
      const g = c.createGain();
      g.gain.value = 0;
      s.connect(f).connect(g).connect(this.out);
      s.start(0, Math.random() * 4);
      return { g, f };
    };
    this.wind = air('bandpass', 320, 0.7, 0.8);
    this.hiss = air('highpass', 1800, 0.3, 1).g;
    this.lap = air('bandpass', 420, 2.4, 0.5);
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 260;
    const g = c.createGain();
    g.gain.value = 0;
    f.connect(g).connect(this.out);
    const o = [0, 1, 2, 3].map((i) => {
      const w = c.createOscillator();
      w.type = i === 3 ? 'sine' : 'triangle';
      w.detune.value = [-4, 3, -2, 7][i];
      const v = c.createGain();
      v.gain.value = [0.5, 0.3, 0.14, 0.4][i];
      w.connect(v).connect(f);
      w.start();
      return w;
    });
    this.hum = { g, f, o };
  }

  /** Follow the scene. Called a few times a second; every change glides. */
  bed(b: Bed): void {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime;
    const to = (p: AudioParam, v: number, s = 1.2) => p.setTargetAtTime(v, t, s);
    // Wind comes in slow, uneven breaths.
    const breath = 0.5 + 0.5 * Math.sin(t * 0.37) * Math.sin(t * 0.153 + 1.7);
    const blow = Math.min(1.5, b.gust);
    to(this.wind.g.gain, 0.03 + blow * (0.03 + 0.09 * breath));
    to(this.wind.f.frequency, 210 + 260 * breath * (0.5 + blow * 0.6));
    to(this.hiss.gain, b.rain * 0.085, 2);
    to(this.lap.g.gain, b.water ? (0.05 + 0.1 * b.water) * (0.55 + 0.45 * Math.sin(t * 1.9) * Math.sin(t * 0.83)) : 0, 0.5);
    to(this.lap.f.frequency, 380 + 160 * Math.sin(t * 0.61), 0.6);
    to(this.hum.g.gain, 0.02 + 0.008 * b.night, 2.5);
    to(this.hum.f.frequency, 460 + 160 * Math.sin(t * 0.11) - 120 * b.night, 2);
    if (b.biome !== this.biome) {
      const first = !this.biome;
      this.biome = b.biome;
      const n = CHORD[b.biome];
      [n[0], n[1], n[2], n[0] / 2].forEach((hz, i) => (first ? (this.hum.o[i].frequency.value = hz) : to(this.hum.o[i].frequency, hz, 0.7)));
      this.nextCall = t + 2 + Math.random() * 3;
    }
    if (t >= this.nextCall) {
      const [lo, hi] = CALL[b.biome];
      this.nextCall = t + lo + Math.random() * (hi - lo);
      this.call(t + 0.05, Math.random() * 1.4 - 0.7);
    }
  }

  private route(pan: number, dry: number, wet: number): GainNode {
    const c = this.ctx!;
    const g = c.createGain();
    g.gain.value = 0;
    const p = c.createStereoPanner();
    p.pan.value = Math.max(-0.8, Math.min(0.8, pan));
    const d = c.createGain();
    d.gain.value = dry;
    const w = c.createGain();
    w.gain.value = wet;
    g.connect(p);
    p.connect(d).connect(this.out);
    p.connect(w).connect(this.echo);
    return g;
  }
  private tone(at: number, long: number, hz: number, to: number, level: number, into: AudioNode, type: OscillatorType = 'sine', rise = 0.006): void {
    const c = this.ctx!;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(hz, at);
    o.frequency.exponentialRampToValueAtTime(to, at + long);
    const g = c.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + rise);
    g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    o.connect(g).connect(into);
    o.start(at);
    o.stop(at + long + 0.05);
  }
  private puff(at: number, long: number, type: BiquadFilterType, hz: number, to: number, level: number, into: AudioNode, rise = 0.004, q = 1): void {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(hz, at);
    f.frequency.exponentialRampToValueAtTime(to, at + long);
    const g = c.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + rise);
    g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    s.connect(f).connect(g).connect(into);
    s.start(at, Math.random() * 4);
    s.stop(at + long + 0.05);
  }
  private open(pan: number, dry: number, wet: number, level: number): GainNode {
    const g = this.route(pan, dry, wet);
    g.gain.value = level;
    return g;
  }

  /** One of the place's own calls. */
  call(at: number, pan: number): void {
    if (this.biome === 'bells') this.bell(at, 164.8 * [1, 1, 1.125, 0.75][Math.floor(Math.random() * 4)], pan, 0.05);
    else if (this.biome === 'glass') this.ting(at, pan);
    else this.crack(at, pan);
  }
  private bell(at: number, hz: number, pan: number, level: number): void {
    const g = this.open(pan, 0.35, 1, LIFT.bell);
    [[0.5, 0.5, 7], [1, 1, 6], [1.19, 0.6, 4.6], [1.5, 0.35, 3.6], [2, 0.5, 3], [2.74, 0.22, 1.8], [3.76, 0.12, 1.1]].forEach(([r, v, long]) => this.tone(at, long, hz * r, hz * r * 0.999, level * v, g, 'sine', 0.012));
  }
  private ting(at: number, pan: number): void {
    const g = this.open(pan, 0.4, 0.9, LIFT.ting);
    const hz = [1174, 1318, 1568, 1760, 2093][Math.floor(Math.random() * 5)];
    const n = Math.random() < 0.35 ? 2 : 1;
    for (let i = 0; i < n; i++) [[1, 1, 1.6], [2.76, 0.4, 0.8], [5.4, 0.15, 0.35]].forEach(([r, v, long]) => this.tone(at + i * 0.17, long, hz * r * (1 + i * 0.12), hz * r * (1 + i * 0.12), 0.014 * v, g, 'sine', 0.003));
  }
  private crack(at: number, pan: number): void {
    const g = this.open(pan, 0.8, 0.3, LIFT.crack);
    const n = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) this.puff(at + i * 0.05 * Math.random() * 3, 0.03 + Math.random() * 0.04, 'bandpass', 900 + Math.random() * 2400, 500, 0.05 + Math.random() * 0.07, g, 0.001, 2);
  }

  /** Something in view made a noise. `side` is -1 (left) to 1 (right); `seed` keeps each bird to its own voice. */
  play(k: Heard, side: number, seed = 0): void {
    const c = this.ctx;
    if (!c || !this.on || this.hushed) return;
    seed >>>= 0;
    const t = c.currentTime;
    // A flock going up is one event, not nine.
    this.busy = this.busy.filter((e) => e > t);
    if (this.busy.length > 7) return;
    this.busy.push(t + (k === 'thunder' ? 4 : 0.5));
    const at = t + 0.02 + Math.random() * 0.12;
    const own = 0.94 + (seed % 13) / 100;
    const pan = side * 0.7;
    if (k === 'wings') {
      const g = this.open(pan, 0.8, 0.25, LIFT[k]);
      for (let i = 0; i < 7; i++) this.puff(at + i * 0.075, 0.07, 'bandpass', 700 - i * 40, 380, 0.13 * (1 - i / 9), g, 0.02, 0.8);
    } else if (k === 'rook') {
      const g = this.open(pan, 0.5, 0.7, LIFT[k]);
      const n = 1 + (seed % 3);
      for (let i = 0; i < n; i++) {
        const s = at + i * 0.36;
        this.tone(s, 0.24, 520 * own, 400 * own, 0.022, g, 'sawtooth', 0.03);
        this.puff(s, 0.24, 'bandpass', 1250 * own, 900, 0.09, g, 0.03, 3);
      }
    } else if (k === 'dove') {
      const g = this.open(pan, 0.5, 0.6, LIFT[k]);
      this.tone(at, 0.3, 400 * own, 470 * own, 0.045, g, 'sine', 0.09);
      this.tone(at + 0.34, 0.6, 500 * own, 390 * own, 0.05, g, 'sine', 0.12);
    } else if (k === 'finch' || k === 'wren') {
      const g = this.open(pan, 0.5, 0.6, LIFT[k]);
      const n = k === 'wren' ? 8 : 3 + (seed % 3);
      for (let i = 0; i < n; i++) {
        const hz = (k === 'wren' ? 4300 : 3100) * own * (1 + ((seed >>> i) & 1) * 0.16);
        this.tone(at + i * (k === 'wren' ? 0.055 : 0.13), k === 'wren' ? 0.045 : 0.085, hz, hz * (i & 1 ? 1.25 : 0.78), 0.02, g, 'sine', 0.01);
      }
    } else if (k === 'drip') {
      const hz = 850 + (seed % 7) * 90;
      this.tone(at, 0.09, hz, hz * 1.7, 0.045, this.open(pan, 0.5, 0.9, LIFT[k]), 'sine', 0.003);
    } else if (k === 'splash') {
      const g = this.open(pan, 0.8, 0.4, LIFT[k]);
      this.puff(at, 0.3, 'bandpass', 1500, 500, 0.16, g, 0.006, 0.7);
      this.tone(at + 0.05, 0.14, 330, 720, 0.07, g, 'sine', 0.01);
      this.tone(at + 0.17, 0.1, 520, 980, 0.04, g, 'sine', 0.01);
    } else {
      // Sound is slower than light.
      const g = this.open(pan * 0.4, 0.8, 0.9, LIFT[k]);
      this.puff(at + 1.6, 4.2, 'lowpass', 260, 70, 0.42, g, 0.5, 0.4);
      this.puff(at + 2.1, 2.2, 'lowpass', 520, 90, 0.3, g, 0.25, 0.4);
    }
  }
}
