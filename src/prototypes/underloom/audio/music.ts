import { pluck, strike, type Desk } from './synth';

/**
 * Generative score. A loom keeps time in fives and sevens; plucked thread states a tune, bells answer it,
 * and felt drums come in only when something is hunting you.
 */
interface Mode {
  root: number;
  scale: number[];
  beat: number; // seconds per pulse
  bar: number; // pulses
  /** Pulses the ostinato lands on. */
  figure: number[];
  density: number;
  drone: number;
  dark: number;
}
const modes: Record<string, Mode> = {
  // Warm, dorian, in seven.
  hub: { root: 146.83, scale: [0, 2, 3, 5, 7, 9, 10], beat: 0.29, bar: 14, figure: [0, 3, 5, 7, 10, 12], density: 0.5, drone: 0.5, dark: 0.55 },
  // Wide, lydian, in five, mostly silence.
  sampler: { root: 123.47, scale: [0, 2, 4, 6, 7, 9, 11], beat: 0.42, bar: 10, figure: [0, 4, 7], density: 0.28, drone: 0.7, dark: 0.35 },
};
const hz = (m: Mode, deg: number) => {
  const n = m.scale.length,
    o = Math.floor(deg / n);
  return m.root * 2 ** (o + m.scale[deg - o * n] / 12);
};

export class Score {
  private mode = modes.hub;
  private next = 0;
  private pulse = 0;
  private walk = 7;
  private figure: number[] = [];
  private drone: { gain: GainNode; stop(): void } | null = null;
  tension = 0;
  private desk: Desk;
  private out: AudioNode;
  constructor(desk: Desk, out: AudioNode) {
    this.desk = desk;
    this.out = out;
  }
  set(name: string) {
    this.mode = modes[name] ?? modes.hub;
    this.pulse = 0;
    this.next = this.desk.ctx.currentTime + 1.5;
    this.figure = this.mode.figure.map((_, i) => [0, 4, 2, 5, 3, 6][i % 6]);
    this.startDrone();
  }
  private startDrone() {
    this.drone?.stop();
    const { ctx } = this.desk,
      t = ctx.currentTime,
      g = ctx.createGain(),
      f = ctx.createBiquadFilter();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05 * this.mode.drone, t + 5);
    f.type = 'lowpass';
    f.frequency.value = 340;
    const oscs = [0.5, 0.5015, 0.7492, 1].map((k) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = this.mode.root * k;
      o.connect(f);
      o.start();
      return o;
    });
    const lfo = ctx.createOscillator(),
      depth = ctx.createGain();
    lfo.frequency.value = 0.07;
    depth.gain.value = 130;
    lfo.connect(depth).connect(f.frequency);
    lfo.start();
    f.connect(g).connect(this.out);
    this.drone = {
      gain: g,
      stop() {
        const now = ctx.currentTime;
        g.gain.cancelScheduledValues(now);
        g.gain.setTargetAtTime(0, now, 0.6);
        for (const o of [...oscs, lfo]) o.stop(now + 3);
      },
    };
  }
  /** Schedule a little ahead. Call every frame. `hush` 0..1 silences the tune (the Beat, sleep). */
  update(hush: number) {
    const { ctx } = this.desk,
      m = this.mode;
    if (!this.drone) return;
    if (this.next < ctx.currentTime - 0.5) this.next = ctx.currentTime + 0.05; // woke from a paused tab
    while (this.next < ctx.currentTime + 0.18) {
      const t = this.next,
        p = this.pulse % m.bar,
        bar = Math.floor(this.pulse / m.bar);
      const tense = this.tension;
      if (hush < 0.5) {
        const slot = m.figure.indexOf(p);
        // The figure rests every fourth pair of bars so the place can be heard.
        const resting = tense < 0.3 && Math.floor(bar / 2) % 4 === 3;
        if (slot >= 0 && !resting) pluck(this.desk, this.out, t, hz(m, this.figure[slot]), 0.13 * (1 - tense * 0.4), 1.4, m.dark);
        if (!resting && Math.random() < m.density * (p % 2 ? 0.28 : 0.55) && bar % 4 !== 0) {
          this.walk = Math.min(15, Math.max(5, this.walk + ((Math.random() * 5) | 0) - 2));
          pluck(this.desk, this.out, t + 0.01, hz(m, this.walk), 0.14, 1.9, m.dark * 0.7);
        }
        if (p === 0 && bar % 2 === 0) strike(this.desk, this.out, t, hz(m, bar % 8 === 0 ? 0 : 4), 4.5, 0.09, 0.25);
        if (p === 0 && bar % 8 === 7) this.figure = this.figure.map((d) => (Math.random() < 0.4 ? (Math.random() * 7) | 0 : d));
        if (tense > 0.25) this.drum(t, p, tense);
      }
      this.pulse++;
      this.next += m.beat * (1 - 0.25 * tense);
    }
  }
  private drum(t: number, p: number, k: number) {
    const { ctx } = this.desk;
    const on = p % 3 === 0 || (k > 0.6 && p % 2 === 1);
    if (!on) return;
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    const v = 0.34 * k * (p % 3 === 0 ? 1 : 0.45);
    o.frequency.setValueAtTime(p % 3 === 0 ? 92 : 138, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.16);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + 0.3);
    if (k > 0.55 && p % 6 === 0) pluck(this.desk, this.out, t, this.mode.root / 2, 0.24 * k, 0.6, 0.8);
  }
  stop() {
    this.drone?.stop();
    this.drone = null;
  }
}
