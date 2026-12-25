/**
 * The conductor. Writes music down a fraction of a second before it is due, for ever, and never the same way twice. Pure: it says what is played and
 * when; sound.ts plays it, and tools/underloom/listen.mjs renders the very same thing to measure.
 *
 * A piece is LAYERS over a bed. A layer is a few LINES (generators: play something, yield how long until the next) that come and go together on a slow
 * clock of their own. No two clocks agree, so what is heard together keeps changing, and for minutes on end there may be only the bed. That is
 * most of why it can be borne for fourteen hours.
 */
import { hash, random } from './dsp.ts';

export interface Note {
  t: number;
  inst: string;
  midi: number;
  gain: number;
  /** Held instruments only: seconds, with the time to come and to go. */
  dur: number;
  up: number;
  down: number;
  /** -1 left .. 1 right. */
  pan: number;
  /** Which layer it is from; -1 for the one that hunts. */
  layer: number;
}
export type Say = Partial<Pick<Note, 'gain' | 'dur' | 'up' | 'down' | 'pan'>> & { after?: number };
/** What a line knows while it plays. */
export interface Mind {
  /** When the note being written falls, s. */
  t: number;
  /** 0 nobody .. 1 it has you. */
  hunt: number;
  /** Boss phases; which room of the Reed. */
  phase: number;
  room: string;
  has(flag: string): boolean;
  /** `semis` from the region's own do. */
  note(inst: string, semis: number, o?: Say): void;
  rand(): number;
  between(a: number, b: number): number;
  chance(p: number): boolean;
  pick<V>(list: readonly V[]): V;
}
export type Line = (m: Mind) => Generator<number, void, void>;
export interface Layer {
  /** Seconds it stays, and stays away: from .. to. */
  on: readonly [number, number];
  off: readonly [number, number];
  /** Seconds to come in and go out. */
  swell?: number;
  /** How much of it is left while you are hunted. */
  hunted?: number;
  lines: Line[];
}
export interface Piece {
  /** The region's do, as a MIDI note. Low places low, high places high. */
  do: number;
  /** Brings every region to the same loudness. Set from what listen.mjs measures. */
  gain: number;
  /** Which beds, how loud. Asked again every so often, so flags and rooms can change it. */
  beds(m: Mind): Record<string, number>;
  layers: Layer[];
  /** Real pursuit only. The Drifts and the Roll have none. */
  hunted?: Line[];
  /** The hunted lines against everything else. */
  fierce?: number;
  /** Seconds a pulse, if it has one: the next region comes in on it. */
  pulse?: number | ((m: Mind) => number);
  /** How much room it is heard in. */
  wet?: number;
}
/** What the game tells it each frame. */
export interface Now {
  tension: number;
  phase: number;
  room: string;
  has(flag: string): boolean;
}

interface Running {
  layer: Layer | null;
  gen: Generator<number, void, void>;
  next: number;
}
interface Clock {
  on: boolean;
  from: number;
  upto: number;
}
const smooth = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

export class Score {
  readonly piece: Piece;
  readonly start: number;
  private out: (n: Note) => void;
  private lines: Running[] = [];
  private clocks = new Map<Layer, Clock>();
  private now: Now = { tension: 0, phase: 1, room: '', has: () => false };
  private at: number;
  private hunt = 0;
  private vol = 1;
  private part = 0;
  readonly mind: Mind;

  constructor(piece: Piece, start: number, seed: string, out: (n: Note) => void, now?: Now) {
    this.piece = piece;
    this.start = this.at = start;
    this.out = out;
    if (now) this.now = now;
    const rand = random(hash(seed)),
      self = this;
    const between = (a: number, b: number) => a + rand() * (b - a);
    this.mind = {
      t: start,
      get hunt() {
        return self.hunt;
      },
      get phase() {
        return self.now.phase;
      },
      get room() {
        return self.now.room;
      },
      has: (f) => self.now.has(f),
      note(inst, semis, o = {}) {
        const gain = (o.gain ?? 1) * self.vol * piece.gain * (self.part < 0 ? (piece.fierce ?? 1) : 1);
        if (gain < 0.004) return;
        const dur = o.dur ?? 2;
        self.out({ t: this.t + (o.after ?? 0), inst, midi: piece.do + semis, gain, dur, up: o.up ?? Math.min(1, dur * 0.35), down: o.down ?? Math.min(2, dur * 0.4), pan: o.pan ?? 0, layer: self.part });
      },
      rand,
      between,
      chance: (p) => rand() < p,
      pick: (list) => list[Math.floor(rand() * list.length)],
    };
    // The first layer is there when you arrive; the others were always going to come later.
    piece.layers.forEach((l, i) => {
      const forever = l.off[1] <= 0;
      this.clocks.set(l, i === 0 || forever ? { on: true, from: start + (forever ? -20 : 0.5), upto: start + between(...l.on) } : { on: false, from: start - 99, upto: start + between(0.25, 0.8) * l.off[0] });
      for (const line of l.lines) this.lines.push({ layer: l, gen: line(this.mind), next: start });
    });
    for (const line of piece.hunted ?? []) this.lines.push({ layer: null, gen: line(this.mind), next: start });
  }
  /** How far a layer has come in at `t`. */
  private swell(l: Layer, t: number) {
    const c = this.clocks.get(l)!,
      s = l.swell ?? 7;
    if (l.off[1] <= 0) return 1;
    while (t > c.upto) {
      c.on = !c.on;
      c.from = c.upto;
      c.upto += this.mind.between(...(c.on ? l.on : l.off)) + s;
    }
    return c.on ? smooth((t - c.from) / s) : 1 - smooth((t - c.from) / s);
  }
  /** Write everything due before `until`. Call every frame. */
  update(until: number, now: Now) {
    this.now = now;
    if (this.at < until - 2) for (const l of this.lines) l.next = Math.max(l.next, until - 0.2); // woke from a sleeping tab
    const dt = Math.max(0, until - this.at),
      want = now.tension > (this.hunt > 0.05 ? 0.12 : 0.22) ? Math.min(1, 0.45 + now.tension * 0.7) : 0;
    this.at = until;
    this.hunt += (want - this.hunt) * (1 - Math.exp(-dt / (want > this.hunt ? 0.7 : 3.2)));
    if (this.hunt < 0.01 && !want) this.hunt = 0;
    for (const l of this.lines) {
      let guard = 0;
      while (l.next < until && guard++ < 400) {
        this.mind.t = l.next;
        this.part = l.layer ? this.piece.layers.indexOf(l.layer) : -1;
        this.vol = l.layer ? this.swell(l.layer, l.next) * (1 - this.hunt * (1 - (l.layer.hunted ?? 0.3))) : this.hunt < 0.06 ? 0 : this.hunt;
        const r = l.gen.next();
        l.next = r.done ? Infinity : l.next + Math.max(0.005, r.value);
      }
    }
  }
  /** Loop name to level, now. */
  beds() {
    return this.piece.beds(this.mind);
  }
  /** The first beat of this piece at or after `t`, so another can come in on it. */
  beat(t: number) {
    const p = this.piece.pulse,
      s = typeof p === 'function' ? p(this.mind) : p;
    if (!s) return t;
    return this.start + Math.ceil((t - this.start) / s) * s;
  }
  /** Layers in at the moment, for the checks. */
  heard(t: number) {
    return this.piece.layers.map((l) => (this.lines.length ? this.swell(l, t) : 0));
  }
}

/* ---------- what most pieces share ---------- */

/** The tune that is in every place, and everywhere short of one note. Sol fa do re sol do. */
export const TUNE = [7, 5, 0, 2, 7, 12] as const;
export const RHYTHM = [2, 1, 3, 1, 2, 3] as const;
/**
 * Plays it, slowly, now and then. `missing` 0..5 is the note this place has lost (6: none), and the gap is left where it was.
 * It comes `every` so many seconds, `unit` seconds to the beat.
 */
export const tune =
  (inst: string, missing: number, unit: number, every: readonly [number, number], o: Say & { up8?: number; slack?: number } = {}): Line =>
  function* (m) {
    yield m.between(every[0] * 0.3, every[0] * 0.7);
    for (;;) {
      for (let i = 0; i < 6; i++) {
        if (i !== missing) m.note(inst, TUNE[i] + (o.up8 ?? 0), { gain: 0.8, dur: RHYTHM[i] * unit * 1.1, ...o, after: m.rand() * (o.slack ?? 0) });
        yield RHYTHM[i] * unit;
      }
      yield m.between(...every);
    }
  };
/** Always there, on the same clock as nothing else. */
export const ALWAYS = { on: [1, 1], off: [0, 0] } as const;
/** Note number `deg` of a scale, any octave. */
export const step = (scale: readonly number[], deg: number) => {
  const n = scale.length,
    o = Math.floor(deg / n);
  return o * 12 + scale[deg - o * n];
};
