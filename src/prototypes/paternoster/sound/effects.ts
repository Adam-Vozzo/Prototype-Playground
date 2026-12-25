/** Plays foley at the right place, loudness and rate, never too many at once, and keeps the room's own noise going. */
import type { Desk, Stock, Voice } from './desk';
import { db } from './dsp';
import { FOLEY, type FoleyName } from './foley';
import { BEDS } from './prints';

export interface FxOpts {
  /** dB on top of the sound's own level. */
  dB?: number;
  rate?: number;
  /** Where it is; missing = on the hero. */
  x?: number;
  z?: number;
  /** Seconds from now. */
  in?: number;
  /** Least seconds between two of these. */
  gap?: number;
  /** ± share of pitch. */
  loose?: number;
  /** Dropped first when it's busy. */
  minor?: boolean;
  /** Never dropped. */
  major?: boolean;
  wet?: number;
}
const SOFT = 18;
const HARD = 26;

export class Effects {
  /** Where the listener is. */
  readonly ear = { x: 0, z: 0 };
  private last = new Map<string, number>();
  private take = new Map<string, number>();
  private on: number[] = [];
  private beds: { v: Voice; g: number }[] = [];
  private bedKeys: { key: string; g: number; rate: number }[] = [];
  private chain: { v: Voice; g: GainNode; p: StereoPannerNode } | null = null;
  private spot = 6;
  private floor = 0;
  played = 0;
  /** For tests. */
  onPlay: ((name: string) => void) | null = null;

  constructor(
    private desk: Desk,
    private stock: Stock,
    private rnd: () => number = Math.random,
  ) {}

  hear(x: number, z: number): { g: number; pan: number; d: number } {
    const dx = x - this.ear.x, dz = z - this.ear.z;
    const d = Math.hypot(dx, dz);
    return { g: d > 28 ? 0 : 1 / (1 + (d / 9) ** 2), pan: Math.max(-0.75, Math.min(0.75, dx / 13)), d };
  }

  play(name: FoleyName, o: FxOpts = {}): void {
    const { desk, last } = this;
    const now = desk.ctx.currentTime;
    if (now - (last.get(name) ?? -9) < (o.gap ?? 0.04)) return;
    this.on = this.on.filter((t) => t > now);
    if (!o.major && this.on.length >= (o.minor ? SOFT : HARD)) return;
    const at = o.x === undefined ? { g: 1, pan: 0, d: 0 } : this.hear(o.x, o.z ?? 0);
    if (at.g < 0.02) return;
    const p = FOLEY[name];
    // next take, sometimes skipping one, so it isn't a pattern
    const n = ((this.take.get(name) ?? Math.floor(this.rnd() * p.n)) + (p.n > 2 && this.rnd() < 0.3 ? 2 : 1)) % p.n;
    const buf = this.stock.get(`sfx:${name}:${n}`) ?? this.stock.get(`sfx:${name}:0`);
    if (!buf) return;
    this.take.set(name, n);
    last.set(name, now);
    const loose = o.loose ?? 0.055;
    const rate = (o.rate ?? 1) * (1 + (this.rnd() * 2 - 1) * loose);
    const g = db(p.lev + (o.dB ?? 0) + (this.rnd() - 0.5) * 1.6) * at.g;
    const v = desk.play(buf, { t: now + (o.in ?? 0), g, rate, pan: at.pan + (this.rnd() - 0.5) * 0.06, out: desk.sfx, wet: o.wet ?? 0.09 + 0.3 * Math.min(1, at.d / 20) });
    this.on.push(v.t1);
    this.played++;
    this.onPlay?.(name);
  }

  /** Change the air for a floor. */
  place(floor: number): void {
    const t = this.desk.ctx.currentTime;
    for (const b of this.beds.splice(0)) b.v.stop(t, 1.2);
    this.chain?.v.stop(t, 0.6);
    this.chain = null;
    this.floor = floor;
    this.bedKeys = BEDS[floor].flatMap(([n, dB, rate]) => (n === 'rain' || n === 'gale' ? [{ key: `bed:${n}`, g: db(dB), rate, pan: -0.7 }, { key: `bed:${n}`, g: db(dB), rate: rate * 0.93, pan: 0.7 }] : [{ key: `bed:${n}`, g: db(dB), rate, pan: 0 }]));
    this.spot = 4;
  }

  /** `lift` is where the shaft is, if it's anywhere near. */
  update(dt: number, lift: { x: number; z: number } | null): void {
    const { desk, stock } = this;
    const c = desk.ctx;
    const t = c.currentTime;
    this.bedKeys = this.bedKeys.filter((k, i) => {
      const b = stock.get(k.key);
      if (!b) return true;
      const v = desk.play(b, { out: desk.beds, loop: true, g: 0, rate: k.rate, off: (0.13 + i * 0.41) * b.duration, pan: (k as { pan?: number }).pan });
      v.gain.gain.setTargetAtTime(k.g, t, 0.9);
      v.g = k.g;
      this.beds.push({ v, g: k.g });
      return false;
    });
    if (!this.chain && lift) {
      const b = stock.get('bed:chain');
      if (b) {
        const g = c.createGain(), p = c.createStereoPanner();
        g.gain.value = 0;
        g.connect(p).connect(desk.beds);
        const v = desk.play(b, { out: g, loop: true });
        this.chain = { v, g, p };
        const done = v.src.onended;
        v.src.onended = (e) => {
          done?.call(v.src, e);
          g.disconnect();
          p.disconnect();
        };
      }
    }
    if (this.chain) {
      const h = lift ? this.hear(lift.x, lift.z) : { g: 0, pan: 0 };
      this.chain.g.gain.setTargetAtTime(db(-21) * h.g * h.g, t, 0.1);
      this.chain.p.pan.setTargetAtTime(h.pan, t, 0.1);
    }
    // something, somewhere, every few seconds
    if ((this.spot -= dt) < 0) {
      this.spot = 5 + this.rnd() * 9;
      const list: FoleyName[] = [['creak', 'knock', 'drip', 'twang'], ['drip', 'knock', 'creak'], ['drip', 'hiss', 'knock', 'hiss'], ['twang', 'coo', 'creak', 'coo']][this.floor] as FoleyName[];
      const a = this.rnd() * 6.3, r = 5 + this.rnd() * 7;
      this.play(list[Math.floor(this.rnd() * list.length)], { x: this.ear.x + Math.cos(a) * r, z: this.ear.z + Math.sin(a) * r, minor: true, wet: 0.6, loose: 0.14, dB: 4 });
    }
  }
  stop(): void {
    const t = this.desk.ctx.currentTime;
    for (const b of this.beds.splice(0)) b.v.stop(t, 0.05);
    this.chain?.v.stop(t, 0.05);
    this.chain = null;
  }
}
