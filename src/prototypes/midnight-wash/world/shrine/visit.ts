import { clamp, lerp, smooth } from '../../core/rng';
import { at, type Axles, type Beat, bend, gone, lasts, Line, long, type Piece, type Pose } from '../parking/way';

/** What happens at the shrine, in the order it does. Heard (audio/shrine.ts) and written on the page (ui/pages/shrine.ts) on the frame it's seen. */
export type ShrineBeat = 'in' | 'pay' | 'coin' | 'bell' | 'hush' | 'crack' | 'heart' | 'engine' | 'held' | 'late' | 'up' | 'flare' | 'go' | 'burst' | 'stop' | 'name' | 'line' | 'done' | 'off';
/** Seconds after you've paid: the bell, the lamps going down, the door starting to give, an engine behind it, as far as it goes without a car, up, headlamps in the glare, out it comes, its nose in the night air, its name, and your turn again. */
export const T = { bell: 1.15, hush: 1.55, crack: 2.05, engine: 2.75, hold: 3.7, up: 3.95, flare: 4.5, go: 4.95, burst: 5.62, stop: 6.75, name: 6.55, good: 7.0, bad: 7.2, done: 7.45 } as const;
const BEATS: readonly (readonly [number, ShrineBeat, number])[] = ([
  ...Array.from({ length: 10 }, (_, i) => [0.34 + i * 0.07, 'coin', i / 9] as const),
  [T.bell, 'bell', 0], [T.hush, 'hush', 0], [T.crack, 'crack', 0], [2.3, 'heart', 0.2], [T.engine, 'engine', 0], [2.95, 'heart', 0.5], [3.45, 'heart', 0.9], [T.up, 'up', 0], [T.flare, 'flare', 0], [T.go, 'go', 0], [T.burst, 'burst', 0], [T.name, 'name', 0], [T.stop, 'stop', 0], [T.good, 'line', 0], [T.bad, 'line', 1], [T.done, 'done', 0],
] as [number, ShrineBeat, number][]).sort((a, b) => a[0] - b[0]);
/** What has to be told even when it was skipped over. */
const MUST = new Set<ShrineBeat>(['burst', 'name', 'line', 'done']);

/** The door: its width, its height, and where it hangs (z). In metres, with its middle at x = 0. */
export const DOOR = { w: 5.2, h: 3.4, z: -9 } as const;
/** Where you leave your car: to the left and at a slant, so nothing stands before the door. */
const YOURS = { x: -4.7, z: -3.2, heading: 0.5 }, /** A tall window has no room beside the door, but plenty before it. */ TALL = { x: -0.35, z: 2.3, heading: 0.62 }, UP: Piece[] = [[20, 0, 0], ...bend(0.42, 10, 1)], COME: Beat[] = [[10.5, 10.5, 0.75], [10.5, 0, 1.7]];
/** Out of the door, then round towards whoever's watching. */
const OUT: Piece[] = [[6.2, 0, 0], ...bend(-0.66, 6.6, 0.9), [0.9, 0, 0]], INSIDE = -15.2, FAST = 9.2;
const LEAVE: Beat[] = [[0, FAST, 0.55], [FAST, FAST, (long(OUT) - FAST * 0.83) / FAST], [FAST, 0, 1.11]];
export const ARRIVE = lasts(COME);

/** One visit: what part of it you're at, and since when. Only sums. Everything that's seen follows from `part` and `t`, so it can be skipped, or painted again from nothing, at any moment. */
export class Visit {
  part: 'in' | 'idle' | 'open' = 'idle'; t = 0;
  /** Another one's been asked for where the last one stood: the door goes again by itself. */ again = false;
  /** The car that came out, and how many charms it cost. */ prize: string | null = null; paid = 0;
  /** It's been fetched and stands behind the door. Until then the door stays nearly shut. */ ready = false;
  /** Seconds the door has been waiting for it. */ held = 0;
  /** `quiet`: this was skipped over, so nobody needs to hear it. */ onbeat: (what: ShrineBeat, n: number, quiet: boolean) => void = () => {};
  /** Where the middle of the door is on the glass, 0–1, and how wide it is there. Told by the view each frame. */ onplace: (x: number, y: number, w: number) => void = () => {};
  /** The window's taller than it's wide. */ tall = false; private stood = false;
  private told = 0; private line: Line; private up: Line | null = null; private out: Pose = { x: 0, z: 0, heading: 0, v: 0, ax: 0, ay: 0, steer: 0 }; private axles: Axles = { front: -1.2, rear: 1.2 };
  /** `came`: the car you're in. `from`: the page you go back to. */
  constructor(readonly came: string, readonly from: 'title' | 'garage', watched: boolean) { if (watched) this.part = 'in'; this.line = new Line(0, INSIDE, Math.PI, OUT); }

  get over(): boolean { return this.part === 'open' && this.t >= T.done; }
  step(dt: number): void {
    const was = this.t; this.t += dt;
    if (this.part === 'in') { if (this.t >= ARRIVE) { this.part = 'idle'; this.t = 0; this.onbeat('in', 0, false); } return; }
    if (this.part !== 'open') return;
    if (!this.ready && this.t >= T.hold) { this.t = T.hold; this.tell(false); const h = this.held; this.held += dt; if (!h) this.onbeat('held', 0, false); if (h < 1.4 && this.held >= 1.4) this.onbeat('late', 0, false); return; }
    if (this.t !== was) this.tell(false);
  }
  private tell(quiet: boolean): void { while (this.told < BEATS.length && BEATS[this.told]![0] <= this.t + 1e-6) { const [, what, n] = BEATS[this.told++]!; if (!quiet || MUST.has(what)) this.onbeat(what, n, quiet); } }
  /** You've paid, and this is who it is. */
  open(id: string, paid: number): void { this.part = 'open'; this.t = this.held = this.told = 0; this.prize = id; this.paid = paid; this.ready = false; this.onbeat('pay', paid, false); }
  /** Nobody has to watch: first to the moment the door flies up, then to the end of it. Never past a car that isn't here. */
  skip(): void {
    if (this.part === 'in') { this.step(ARRIVE); return; } if (this.part !== 'open' || this.over) return;
    const to = this.t < T.up ? (this.ready ? T.up : T.hold) : T.done; if (to <= this.t) return; this.t = to; this.tell(true);
  }
  /** Straight to the end, for whoever wants nothing to move. */
  straight(): void { if (this.part !== 'open' || !this.ready) return; this.t = T.done; this.tell(true); }

  /** How far the door is up, in metres: a hand's breadth, a little more with every blow, then all of it at once. */
  get lift(): number {
    if (this.part !== 'open') return 0; const t = this.t, step = (at: number, by: number): number => by * smooth(at, at + 0.16, t);
    const gap = step(T.crack, 0.07) + step(2.3, 0.08) + step(2.95, 0.11) + step(3.45, 0.14), u = clamp((t - T.up) / 0.5, 0, 1);
    return lerp(gap, DOOR.h - 0.1, u * u * (2.6 - 1.6 * u)) + (u < 1 || t > T.up + 0.9 ? 0 : 0.05 * Math.sin((t - T.up - 0.5) * 30) * Math.exp(-(t - T.up - 0.5) * 9));
  }
  /** How hard it's shaking, 0–1. */
  get shake(): number { if (this.part !== 'open') return 0; let s = 0; for (const [at, k] of [[T.crack, 0.7], [2.3, 0.6], [2.95, 0.8], [3.45, 1], [T.up + 0.5, 1]] as const) if (this.t >= at) s = Math.max(s, k * Math.exp(-(this.t - at) * 7)); return s + (this.t > T.engine && this.t < T.up ? 0.12 : 0); }
  /** What's shining behind it: 0 dark, 1 so bright that nothing in it can be made out. It calms down once the car's out. */
  get glare(): number { if (this.part !== 'open') return 0; const t = this.t; return Math.min(smooth(T.crack - 0.05, T.crack + 0.15, t) * (0.62 + 0.38 * smooth(T.hold, T.up + 0.3, t)), 1 - 0.58 * smooth(T.burst + 0.35, T.stop + 0.5, t)) * (1 + 0.1 * Math.sin(this.held * 3.1) * (this.held > 0 && t <= T.hold ? 1 : 0)); }
  /** Before it gives, everything else goes dark: 1 as it was, less is darker. */
  get lamps(): number { if (this.part !== 'open') return 1; return 1 - 0.72 * smooth(T.hush, T.hush + 0.35, this.t) * (1 - smooth(T.up, T.burst, this.t)); }
  /** Engine speed behind the door, 0–1: it catches, settles, and is blipped twice before it comes. */
  get rev(): number { const t = this.t; if (this.part !== 'open' || t < T.engine) return 0; const blip = (at: number, k: number): number => (t < at ? 0 : k * Math.min(1, (t - at) / 0.09) * Math.exp(-Math.max(0, t - at - 0.13) * 5)); return 0.16 + blip(T.engine, 0.34) + blip(T.engine + 0.62, 0.22) + blip(T.flare - 0.1, 0.5) + 0.34 * smooth(T.go, T.burst, t) * (1 - smooth(T.burst, T.stop, t)); }
  /** Light from its own lamps, 0–1. */
  get lit(): number { return this.part === 'open' ? smooth(T.flare, T.flare + 0.06, this.t) : 0; }

  /** Your car on its way in, and standing. */
  yours(axles: Axles): Pose {
    if (!this.up || this.stood !== this.tall) { const p = (this.stood = this.tall) ? TALL : YOURS; this.up = new Line(p.x - Math.sin(p.heading) * axles.rear, p.z + Math.cos(p.heading) * axles.rear, p.heading, UP, true); }
    const g = this.part === 'in' ? at(COME, this.t) : { s: gone(COME), v: 0, a: 0 }; return this.up.put(this.up.length - gone(COME) + g.s, axles, g.v, g.a, this.out);
  }
  /** The one you got. */
  theirs(axles: Axles): Pose { this.axles = axles; const g = at(LEAVE, Math.max(0, this.t - T.go)); return this.line.put(Math.min(this.line.length, g.s), axles, g.v, g.a, { ...this.out }); }
  /** Where it ends up, for the camera: the same for all of them, give or take their length. */
  get stop(): Pose { return this.line.put(this.line.length, this.axles, 0, 0, { ...this.out }); }
}
