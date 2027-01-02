/**
 * How a car gets into its bay, and out of it: past the front of the row, a flick of the nose away from it, then back into the gap in one go, as people do here; and straight out the other way.
 * Only sums, no drawing. Lot space, metres: x to the right along the row, z towards whoever's looking, headings as on the road (0 looks down -Z and grows turning right).
 *
 * The back wheels can't go sideways, so they're what's led along the line; the nose follows from how far it is to them, and the front wheels point where a car that long has to point them.
 * Everybody takes the same line in the same time, whatever they drive.
 */
/** How far the axles are from the middle of the car, as in CarModel.points.tyres: front below 0, rear above. */
export interface Axles { front: number; rear: number }
/** Where the car is and what it's doing. `v` is below 0 in reverse. `steer` is the angle of its front wheels, + = right. `ax` is its push along the nose. */
export interface Pose { x: number; z: number; heading: number; v: number; ax: number; ay: number; steer: number }

/** Standing in the bay: backed in, at the slant they're painted at (SLANT in kit.ts). */
export const PARKED = Math.PI - 0.42;
/** The line for the back axle, in pieces [metres, bend at its start, bend at its end] (1 / radius, + = right), all of them going forwards: up to the gap, out of the bay as far as the same place, and out of it for good. */
export type Piece = readonly [number, number, number];
export const bend = (turn: number, radius: number, ease: number, out = ease): Piece[] => { const k = Math.sign(turn) / radius; return [[ease, 0, k], [Math.abs(turn) * radius - (ease + out) / 2, k, k], [out, k, 0]]; };
const OUT: Piece[] = [[2.4, 0, 0], ...bend(-0.9, 5, 0.6)], AWAY: Piece[] = [[2.4, 0, 0], ...bend(-1.24, 5, 0.6, 2.4), [40, 0, 0]], UP: Piece[] = [[14, 0, 0], ...bend(0.3, 6.5, 0.6)];
const STEP = 0.02;
export const long = (l: readonly Piece[]): number => l.reduce((n, p) => n + p[0], 0);

/** Speeds: [from, to, seconds], each eased into the next. */
export type Beat = readonly [number, number, number];
export const gone = (b: readonly Beat[]): number => b.reduce((n, [a, c, t]) => n + ((a + c) / 2) * t, 0), lasts = (b: readonly Beat[]): number => b.reduce((n, x) => n + x[2], 0);
const BACK = 6.4, ON: Beat[] = [[9.5, 9.5, 0.3], [9.5, 0, 0.95]], REST = 0.08, IN: Beat[] = [[0, BACK, 0.7], [BACK, BACK, (long(OUT) - (BACK * (0.7 + 0.8)) / 2) / BACK], [BACK, 0, 0.8]];
const WAKE = 0.18, OFF: Beat[] = [[0, 10, 1.5], [10, 12, 3]];
/** Seconds: when it changes into reverse, when it stands in its bay; and, leaving, when it moves, and when it's far enough on its way for the scene to change. */
export const ARRIVE = { turn: lasts(ON) + REST / 2, end: lasts(ON) + REST + lasts(IN) } as const, LEAVE = { go: WAKE, end: 1.62 } as const;

export const at = (beats: readonly Beat[], t: number): { s: number; v: number; a: number } => {
  let s = 0; for (const [a, b, T] of beats) { if (t < T) { const u = Math.max(0, t) / T; return { s: s + a * T * u + (b - a) * T * (u ** 3 - u ** 4 / 2), v: a + (b - a) * u * u * (3 - 2 * u), a: ((b - a) * 6 * u * (1 - u)) / T }; } s += ((a + b) / 2) * T; t -= T; }
  const v = beats[beats.length - 1]![1]; return { s: s + v * t, v, a: 0 };
};

/** One line on the ground, drawn from where it starts. */
export class Line {
  private p: Float64Array; private n: number;
  constructor(x: number, z: number, heading: number, pieces: readonly Piece[], /** Drawn from its far end. */ back = false) {
    const length = long(pieces), n = (this.n = Math.ceil(length / STEP)), d = length / n, p = (this.p = new Float64Array((n + 1) * 4)), k = (s: number): number => { for (const [l, a, b] of pieces) { if (s <= l) return a + ((b - a) * s) / l; s -= l; } return 0; };
    for (let j = 0; j <= n; j++) {
      const i = back ? n - j : j; p.set([x, z, heading, k(i * d)], i * 4); const c = k((i + (back ? -0.5 : 0.5)) * d) * (back ? -d : d), m = heading + c / 2, w = back ? -d : d; x += Math.sin(m) * w; z -= Math.cos(m) * w; heading += c;
    }
    this.length = length;
  }
  readonly length: number;
  put(s: number, A: Axles, v: number, a: number, out: Pose): Pose {
    const f = Math.min(this.n - 1e-6, Math.max(0, (s / this.length) * this.n)), i = Math.floor(f), u = f - i, p = this.p, g = (c: number): number => p[i * 4 + c]! + (p[i * 4 + 4 + c]! - p[i * 4 + c]!) * u, h = g(2), k = g(3);
    out.x = g(0) + Math.sin(h) * A.rear; out.z = g(1) - Math.cos(h) * A.rear; out.heading = h; out.v = v; out.ax = a; out.ay = v * v * k; out.steer = Math.atan((A.rear - A.front) * k); return out;
  }
}

/** The way in and out for one car. */
export class Way {
  private bay: Line; private up: Line; private away: Line; private out: Pose = { x: 0, z: 0, heading: PARKED, v: 0, ax: 0, ay: 0, steer: 0 };
  constructor(private axles: Axles) {
    const x = -Math.sin(PARKED) * axles.rear, z = Math.cos(PARKED) * axles.rear; this.bay = new Line(x, z, PARKED, OUT); this.away = new Line(x, z, PARKED, AWAY);
    const q = this.bay.put(long(OUT), { front: 0, rear: 0 }, 0, 0, this.out); this.up = new Line(q.x, q.z, q.heading, UP, true);
  }
  /** `t` seconds into arriving, or leaving. Writes into and returns the same object. */
  at(what: 'in' | 'out', t: number): Pose {
    if (what === 'out') { const g = at(OFF, t - WAKE); return this.away.put(g.s, this.axles, g.v, g.a, this.out); }
    const turn = lasts(ON); if (t <= turn) { const g = at(ON, t); return this.up.put(this.up.length - gone(ON) + g.s, this.axles, g.v, g.a, this.out); }
    const g = at(IN, t - turn - REST); return this.bay.put(Math.max(0, this.bay.length - g.s), this.axles, -g.v, -g.a, this.out);
  }
}
