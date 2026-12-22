// Nature: birds, bats, butterflies, moths, fish, drifting leaves, and rings on the water. Nobody places any of it.
// Where a creature is depends only on the time and the world's name, plus the last few times something startled it.
import type { Heard } from './sound.ts';
import { bestView } from '../engine/compose.ts';
import type { BiomeId, Recipe, Strung } from '../engine/world.ts';
import { CELL as C, GH, GW, WH, WW } from '../engine/world.ts';
import type { Item } from '../engine/plan.ts';
import type { Light } from '../engine/pieces.ts';
import { hash, hashText, unit } from '../engine/rng.ts';
import { A, B, GLOW, SHADE } from '../engine/vox.ts';

/** Highlights that take their colour from the sky, whatever the depth: bright, and half as bright. */
export const FOAM = SHADE.pale | 32;
const GLINT = SHADE.pale | 64;

/** Put one pixel into the moving layer: view position, slice, tone byte, shade. */
export type Put = (x: number, y: number, z: number, a: number, shade?: number) => void;
export interface Eye {
  vw: number;
  vh: number;
  project(x: number, y: number, z: number): [number, number];
}

const tone = (t: number, slot = 0, q = 0) => t | (slot << 2) | (Math.max(0, Math.min(15, q | 0)) << 4);

// Digits are tones, facing right. The bottom middle is where the feet are.
const SIT = ['....22.', '...2231', '..2222.', '.12222.', '112.1..'];
const PECK = ['.......', '..222..', '.12222.', '112.223', '...1..1'];
const LOOK = ['...22..', '..1322.', '..2222.', '.12222.', '112.1..'];
const FLY = [
  ['..2......', '..22.....', '..222223.', '.1122....'],
  ['.........', '.2222....', '..222223.', '.112.....'],
  ['.........', '..222223.', '.11222...', '...22....', '....2....'],
  ['.........', '.2222....', '..222223.', '.112.....'],
];
const ROOK_SIT = ['......22.', '.....2231', '.....222.', '...22222.', '..222222.', '.1222222.', '11.1222..', '1...1.1..'];
const ROOK_LOOK = ['.....22..', '....1322.', '.....222.', '...22222.', '..222222.', '.1222222.', '11.1222..', '1...1.1..'];
const ROOK_PECK = ['....22...', '..222222.', '.12222222', '112222.22', '1...1..31'];
const ROOK_FLY = [
  ['....2........', '....22.......', '....222......', '.....222.22..', '..2222222231.', '111222222....'],
  ['.222222..22..', '..2222222231.', '111222222....'],
  ['.........22..', '..2222222231.', '111222222....', '....222......', '....22.......', '....2........'],
  ['.222222..22..', '..2222222231.', '111222222....'],
];
const SMALL_SIT = ['..22.', '.2223', '122..', '.1...'];
const SMALL_PECK = ['.....', '.22..', '1222.', '.1.23'];
const SMALL_FLY = [['.2...', '.2223', '1....'], ['.....', '12223', '.....'], ['.....', '.2223', '12...'], ['.....', '12223', '.....']];
const BAT = [['2.....2', '.22222.', '...2...'], ['.......', '2222222', '...2...'], ['.......', '.22222.', '2..2..2'], ['.......', '2222222', '...2...']];

interface Kind {
  sit: string[];
  peck: string[];
  look: string[];
  fly: string[][];
  shade: number;
  beat: number; // wing beats a second
  says: Heard;
}
const ROOK: Kind = { sit: ROOK_SIT, peck: ROOK_PECK, look: ROOK_LOOK, fly: ROOK_FLY, shade: SHADE.deep, beat: 2.6, says: 'rook' };
const DOVE: Kind = { sit: SIT, peck: PECK, look: LOOK, fly: FLY, shade: SHADE.pale, beat: 3.4, says: 'dove' };
const FINCH: Kind = { sit: SMALL_SIT, peck: SMALL_PECK, look: SMALL_SIT, fly: SMALL_FLY, shade: SHADE.rust, beat: 6, says: 'finch' };
const WREN: Kind = { sit: SMALL_SIT, peck: SMALL_PECK, look: SMALL_SIT, fly: SMALL_FLY, shade: SHADE.deep, beat: 6, says: 'wren' };

interface Place {
  flocks: { of: Kind; n: number }[];
  far: number; // birds in the distant flock
  bats: number;
  flutter: number; // butterflies by day
  drift: { n: number; kind: 'leaf' | 'seed' | 'ash' };
}
const PLACE: Record<BiomeId, Place> = {
  bells: { flocks: [{ of: ROOK, n: 3 }, { of: ROOK, n: 2 }, { of: WREN, n: 2 }, { of: ROOK, n: 4 }], far: 9, bats: 2, flutter: 0, drift: { n: 12, kind: 'seed' } },
  glass: { flocks: [{ of: DOVE, n: 2 }, { of: FINCH, n: 3 }, { of: FINCH, n: 4 }, { of: DOVE, n: 1 }, { of: FINCH, n: 3 }, { of: DOVE, n: 2 }], far: 6, bats: 1, flutter: 7, drift: { n: 12, kind: 'leaf' } },
  kilns: { flocks: [{ of: DOVE, n: 3 }, { of: WREN, n: 3 }, { of: ROOK, n: 1 }], far: 5, bats: 5, flutter: 0, drift: { n: 18, kind: 'ash' } },
};

interface Perch {
  x: number;
  y: number;
  z: number;
  /** A wire to sit on, and how far along. */
  on?: { id: number; u: number };
}
interface Bird {
  of: Kind;
  at: Perch;
  v: number;
  period: number;
  phase: number;
  /** Flight shape: how far it goes out, how high, which way. */
  out: number;
  up: number;
  way: number;
  /** When it was last frightened off, and which way it went. */
  scared: number;
  fled: number;
}
interface Ring {
  x: number;
  z: number;
  t: number;
  size: number;
}

/** Something in view made a noise: where it is across the view (-1 to 1), and whose voice it is. */
export type Hear = (what: Heard, side: number, seed: number) => void;

const AWAY = 7; // seconds a frightened bird stays in the air
const TAU = Math.PI * 2;

export class Wild {
  birds: Bird[] = [];
  /** World y of the water, or 0 for none. */
  water = 0;
  private rings: Ring[] = [];
  /** Plants each butterfly keeps to. */
  private patches: Perch[][] = [];
  private place = PLACE.bells;
  private seed = 1;
  private rain = 0;
  private koi = false;
  private scare: { x: number; t: number } | null = null;
  /** Birds whose perch has been carved from under them. They fly off for good. */
  private leaving: Bird[] = [];
  private now = 0;
  hear: Hear = () => {};
  /** Birds that were in the air a step ago. */
  private up = new Set<number>();
  private heart = 360;

  load(items: readonly Item[], r: Recipe): void {
    const old = this.seed;
    const s = (this.seed = hashText(r.seed) ^ hashText(r.biome));
    const moved = old !== s;
    // Most of them live where you first look.
    if (moved) this.heart = bestView(r).x + 120;
    const lure = (x: number, y: number) => (Math.abs(x - this.heart) < 105 && y > 60 && y < 420 ? 0 : 0.5);
    this.place = PLACE[r.biome];
    this.koi = r.biome === 'glass';
    this.water = r.mood.water ? WH - r.mood.water : 0;
    this.rain = r.mood.weather === 'storm' ? 14 : r.mood.weather === 'rain' ? 9 : 0;
    const plants = items.filter((i) => i.plant && i.plant.y < (this.water || WH)).map((i) => ({ x: i.plant!.x, y: i.plant!.y - i.plant!.h, z: i.plant!.band * 10 + 2 })).sort((a, b) => a.x - b.x || a.y - b.y);
    this.patches = [];
    for (let i = 0; i < this.place.flutter && plants.length; i++) {
      const home = plants[hash(i, s) % plants.length];
      this.patches.push(plants.filter((p) => Math.hypot(p.x - home.x, p.y - home.y) < 130));
    }

    // Ledges with open air above them, and wires. Ranked by a hash of where they are, so an edit elsewhere moves nobody.
    const spots: { rank: number; at: Perch; near: Perch[] }[] = [];
    const busy = new Set<number>();
    for (const i of items) {
      if (!i.piece) continue;
      const b = i.piece.band;
      for (let y = Math.floor(i.hit.y / C); y <= (i.hit.y + i.hit.h - 1) / C; y++) for (let x = Math.floor(i.hit.x / C); x <= (i.hit.x + i.hit.w - 1) / C; x++) busy.add((b * GH + y) * GW + x);
    }
    const ledge = (b: number, x: number, y: number) => {
      if (x < 1 || x >= GW - 1 || y < 3 || y >= GH - 4 || (this.water && y * C > this.water - 6)) return false;
      if (!r.mass[b][y * GW + x]) return false;
      for (let k = 1; k < 3; k++) if (r.mass[b][(y - k) * GW + x] || busy.has((b * GH + y - k) * GW + x)) return false;
      return true;
    };
    const full = (b: number, x: number, y: number) => x >= 0 && y >= 0 && x < GW && y < GH && (r.mass[b][y * GW + x] > 0 || busy.has((b * GH + y) * GW + x));
    // 0 hidden by something nearer, 1 in view, 2 in view with clear air behind: small things read best against the sky.
    const seen = (b: number, x: number, y: number): number => {
      for (let q = 0; q < b; q++) for (let i = -1; i <= 1; i++) if (full(q, x + i, y - 1) || full(q, x + i, y - 2)) return 0;
      for (let q = b; q < 3; q++) for (let k = q === b ? 1 : 0; k < 3; k++) if (full(q, x, y - k)) return 1;
      return 2;
    };
    for (let b = 0; b < 3; b++)
      for (let y = 3; y < GH - 4; y++)
        for (let x = 1; x < GW - 1; x++) {
          if (!ledge(b, x, y)) continue;
          const view = seen(b, x, y);
          if (!view) continue;
          const rank = unit(x, y, b, s) * 0.6 + (view < 2 ? 0.6 : 0) + (b === 2 ? 0.2 : 0) + (y / GH) * 0.3 + lure(x * C, y * C);
          if (rank > 1.4) continue;
          const near = [0, 2, -2, 5, -4, 3].filter((d) => ledge(b, x + d, y)).map((d) => ({ x: (x + d) * C + 2 + unit(x + d, y, 4) * 6, y: y * C, z: b * 10 }));
          spots.push({ rank, at: near[0], near });
        }
    for (const i of items) {
      const w = i.strung;
      if (!w || w.sag < 0 || (w.kind !== 'wire' && w.kind !== 'bundle') || Math.abs(w.x1 - w.x0) < 60) continue;
      const near = [0.42, 0.5, 0.57, 0.34, 0.66].map((u) => ({ x: w.x0 + (w.x1 - w.x0) * u, y: 0, z: Math.max(0, Math.round(w.z0 + (w.z1 - w.z0) * u) - 1), on: { id: i.id, u } }));
      const mid = [Math.floor((w.x0 + w.x1) / 2 / C), Math.floor(((w.y0 + w.y1) / 2 + w.sag) / C)];
      const view = seen(Math.floor((w.z0 + w.z1) / 20), mid[0], mid[1]);
      if (!view) continue;
      spots.push({ rank: unit(i.id, s) * 0.5 + (view < 2 ? 0.6 : 0) + lure((w.x0 + w.x1) / 2, w.y0), at: near[0], near });
    }
    spots.sort((a, b) => a.rank - b.rank);

    const was = new Map(this.birds.map((b) => [b.v, b]));
    this.birds = [];
    const taken: Perch[] = [];
    for (const f of this.place.flocks) {
      const spot = spots.find((q) => taken.every((t) => Math.hypot(t.x - q.at.x, t.y - q.at.y) > 90));
      if (!spot) break;
      taken.push(spot.at);
      const h = hash(Math.round(spot.at.x), Math.round(spot.at.z), spot.at.on?.id ?? Math.round(spot.at.y), s);
      spot.near.slice(0, f.n).forEach((at, k) => {
        const v = hash(h, k);
        const b = was.get(v);
        was.delete(v);
        this.birds.push({
          of: f.of, at, v,
          period: 34 + unit(h, 1) * 26, phase: unit(h, 2) * 60 - k * 0.35 - unit(v, 3) * 0.5,
          out: 90 + unit(h, 4) * 120, up: 50 + unit(h, 5) * 80, way: unit(h, 6) < 0.5 ? -1 : 1,
          // A newcomer to a world being edited flies in rather than popping up.
          scared: b?.scared ?? (moved ? -99 : this.now - AWAY * 0.5), fled: b?.fled ?? (unit(v, 5) < 0.5 ? -1 : 1),
          ...(b ? { phase: b.phase } : moved ? {} : { phase: -(this.now + AWAY * 0.5) }),
        });
      });
    }
    if (moved) this.leaving = [];
    else
      for (const b of was.values()) {
        if (this.leg(b, this.now) < 0) b.scared = this.now;
        this.leaving.push(b);
      }
  }

  /** Something happened here: a tap or a stroke. Birds nearby leave, fish dart, water rings. */
  poke(x: number, y: number, t: number): void {
    for (const b of this.birds) {
      if (t - b.scared < AWAY || Math.hypot(b.at.x - x, (b.at.on ? y : b.at.y) - y) > 85) continue;
      if (this.leg(b, t) >= 0) continue; // already in the air
      b.scared = t + unit(b.v, 8) * 0.35;
      b.fled = b.at.x >= x ? 1 : -1;
      // Come back to the start of a long rest, so landing never jumps.
      b.phase = -(b.scared + AWAY);
    }
    if (this.water && y > this.water - 30) {
      this.scare = { x, t };
      this.ring(x, 3 + unit(t * 100) * 8, t, 26);
      this.hear('splash', 0, 1);
    }
  }
  ring(x: number, z: number, t: number, size = 8): void {
    if (!this.water) return;
    this.rings = this.rings.filter((r) => t - r.t < 3 && t >= r.t).slice(-20);
    this.rings.push({ x, z, t, size });
  }

  /** How far through its flight a bird is, or -1 while it sits. */
  private leg(b: Bird, t: number): number {
    if (t >= b.scared && t < b.scared + AWAY) return (t - b.scared) / AWAY;
    if (t < b.scared && b.scared - t < 1) return -1; // startled, not yet up
    const p = ((((t + b.phase) % b.period) + b.period) % b.period) / b.period;
    return p < 0.76 ? -1 : (p - 0.76) / 0.24;
  }

  draw(eye: Eye, put: Put, t: number, wind: number, night: number, strung: readonly Strung[], wire: (s: Strung, u: number) => [number, number], lights: readonly Light[]): void {
    const stamp = (rows: string[], x: number, y: number, z: number, flip: boolean, shade: number) => {
      const w = rows[0].length;
      const x0 = Math.round(x) - (w >> 1);
      const y0 = Math.round(y) - rows.length;
      for (let j = 0; j < rows.length; j++)
        for (let i = 0; i < w; i++) {
          const c = rows[j].charCodeAt(flip ? w - 1 - i : i) - 48;
          if (c > 0) put(x0 + i, y0 + j, z, tone(c), shade);
        }
    };
    this.now = t;
    this.leaving = this.leaving.filter((b) => t >= b.scared && t < b.scared + AWAY * 1.2);
    this.flock(eye, put, t, wind, night);
    for (const b of this.leaving) this.bird(b, eye, stamp, t, strung, wire, night, true);
    for (const b of this.birds) this.bird(b, eye, stamp, t, strung, wire, night);
    this.bats(eye, stamp, t, night);
    if (night < 0.5 && !this.rain) this.butterflies(eye, put, t);
    if (night > 0.3 && !this.rain) this.moths(eye, put, t, lights);
    this.drift(eye, put, t, wind);
    if (this.water) {
      this.fish(eye, put, t);
      this.ripples(eye, put, t);
    }
  }

  private bird(b: Bird, eye: Eye, stamp: (r: string[], x: number, y: number, z: number, flip: boolean, shade: number) => void, t: number, strung: readonly Strung[], wire: (s: Strung, u: number) => [number, number], night: number, gone = false): void {
    let home: [number, number];
    if (b.at.on) {
      const s = strung.find((q) => q.id === b.at.on!.id);
      if (!s) return;
      home = wire(s, b.at.on.u);
    } else home = eye.project(b.at.x, b.at.y, b.at.z);
    const p = gone ? Math.max(0, t - b.scared) / AWAY : this.leg(b, t);
    const side = (home[0] / eye.vw) * 2 - 1;
    const near = Math.abs(side) < 1.1 && home[1] > 0 && home[1] < eye.vh;
    if (p >= 0 && !this.up.has(b.v)) {
      this.up.add(b.v);
      if (near && p < 0.1) {
        this.hear('wings', side, b.v);
        if (unit(b.v, Math.floor(t)) < 0.5) this.hear(b.of.says, side, b.v);
      }
    } else if (p < 0) {
      this.up.delete(b.v);
      // A call now and then from the perch, while it's looking round.
      if (near && night < 0.6 && Math.floor(t * 15) % 15 === b.v % 15 && unit(b.v, Math.floor(t), 12) < 0.03) this.hear(b.of.says, side, b.v ^ Math.floor(t));
    }
    if (p < 0) {
      if (home[0] < -8 || home[1] < -8 || home[0] > eye.vw + 8 || home[1] > eye.vh + 8) return;
      // Small, held poses, changed now and then: a look round, a peck, a hop.
      const beat = Math.floor(t * 1.4 + unit(b.v, 1) * 9);
      const u = unit(b.v, beat, 5);
      const face = unit(b.v, beat >> 2, 6) < 0.5;
      const asleep = night > 0.6;
      const hop = !asleep && !b.at.on && u > 0.86 && (t * 1.4) % 1 < 0.22 ? 1 : 0;
      stamp(asleep ? b.of.sit : u < 0.22 && !b.at.on ? b.of.peck : u < 0.42 ? b.of.look : b.of.sit, home[0], home[1] - hop, b.at.z, face, b.of.shade);
      return;
    }
    const at = (q: number): [number, number] => {
      if (gone && q > 0.4) {
        // Past the top of the arc it just keeps going.
        const [ax, ay] = at(0.4);
        return [ax + b.fled * (q - 0.4) * 420, ay - (q - 0.4) * 160];
      }
      const fled = t - b.scared < AWAY && t >= b.scared;
      const way = fled ? b.fled : b.way;
      const far = fled ? b.out * 0.9 : b.out;
      // Out, round and home again. Both ends meet the perch, so taking off and landing never jump.
      const x = way * far * (Math.sin(Math.PI * q) * 0.75 + Math.sin(TAU * q) * 0.42 + Math.sin(TAU * 2 * q) * 0.12);
      const y = -b.up * (Math.sin(Math.PI * q) ** 0.7 + Math.sin(TAU * 1.5 * q) * 0.16 * Math.sin(Math.PI * q));
      const spread = Math.sin(Math.PI * q);
      return [home[0] + x + (unit(b.v, 7) - 0.5) * 34 * spread, home[1] + y + (unit(b.v, 9) - 0.5) * 26 * spread];
    };
    const [x, y] = at(p);
    const [nx, ny] = at(p + 0.01);
    const glide = ny > y + 0.25 && p > 0.3 && p < 0.93;
    const k = glide ? 1 : Math.floor(t * b.of.beat * 4 + unit(b.v, 2) * 4) & 3;
    stamp(b.of.fly[k], x, y, b.at.z, nx < x, b.of.shade);
  }

  /** A loose line of birds a long way off, crossing now and then. */
  private flock(eye: Eye, put: Put, t: number, wind: number, night: number): void {
    if (this.rain || night > 0.6) return;
    const every = 46;
    const n = Math.floor((t + 14) / every);
    const p = (((t + 14) % every) / every) * 1.7;
    if (p > 1) return;
    const way = unit(n, this.seed, 1) < 0.5 ? 1 : -1;
    const x = way > 0 ? -60 + p * (eye.vw + 120) : eye.vw + 60 - p * (eye.vw + 120);
    const y = eye.vh * (0.12 + unit(n, this.seed, 2) * 0.22) + Math.sin(p * 5) * 10 - p * 12 * wind;
    for (let i = 0; i < this.place.far; i++) {
      const side = i & 1 ? 1 : -1;
      const back = Math.ceil(i / 2);
      const bx = Math.round(x - way * back * 8 + Math.sin(t * 0.7 + i * 2) * 3);
      const by = Math.round(y + side * back * 4 + Math.sin(t * 0.9 + i) * 2);
      const wing = Math.floor(t * 3 + i * 0.7) % 3;
      const up = wing === 0 ? -1 : wing === 2 ? 1 : 0;
      put(bx, by, 25, tone(1), SHADE.deep);
      for (const d of [-1, 1]) put(bx + d, by + Math.min(0, up), 25, tone(1), SHADE.deep);
      for (const d of [-2, 2]) put(bx + d, by + up, 25, tone(1), SHADE.deep);
      put(bx + way, by, 25, tone(1), SHADE.deep);
    }
  }

  private bats(eye: Eye, stamp: (r: string[], x: number, y: number, z: number, flip: boolean, shade: number) => void, t: number, night: number): void {
    if (night < 0.35) return;
    for (let i = 0; i < this.place.bats; i++) {
      const a = t * (0.31 + unit(i, 1) * 0.16) + i * 2.4;
      const hx = (0.12 + unit(i, this.seed, 2) * 0.76) * WW;
      const hy = (0.12 + unit(i, this.seed, 3) * 0.4) * WH;
      const at = (q: number): [number, number] => [hx + Math.sin(q) * 120 + Math.sin(q * 2.7 + i) * 46 + Math.sin(q * 7.3) * 9, hy + Math.cos(q * 1.3) * 48 + Math.sin(q * 5.1 + i) * 17];
      const [x, y] = at(a);
      const z = 6 + ((unit(i, 4) * 20) | 0);
      const [px, py] = eye.project(x, y, z);
      stamp(BAT[Math.floor(t * 15 + i) & 3], px, py, z, false, SHADE.deep);
    }
  }

  private butterflies(eye: Eye, put: Put, t: number): void {
    this.patches.forEach((f, i) => {
      // From plant to plant within its own patch: a flight, then a rest with slowly folding wings.
      const leg = 7 + unit(i, 1) * 5;
      const n = Math.floor((t + i * 3.1) / leg);
      const p = ((t + i * 3.1) % leg) / leg;
      const a = f[hash(i, n, this.seed) % f.length];
      const b = f[hash(i, n + 1, this.seed) % f.length];
      const q = Math.min(1, p / 0.7);
      const e = q * q * (3 - 2 * q);
      const wob = Math.sin(Math.PI * q);
      const x = a.x + (b.x - a.x) * e + Math.sin(t * 2.1 + i) * 14 * wob;
      const y = a.y + (b.y - a.y) * e - wob * 34 + Math.sin(t * 5.3 + i * 2) * 5 * wob;
      const z = Math.max(0, Math.round(a.z + (b.z - a.z) * e) - 2);
      const [px, py] = eye.project(x, y, z);
      const X = Math.round(px);
      const Y = Math.round(py);
      const open = q < 1 ? Math.floor(t * 11 + i) & 1 : Math.sin(t * 2 + i) > 0 ? 1 : 0;
      const slot = i % 3 ? tone(3) : tone(3, B, 13);
      const shade = i % 3 ? FOAM : 0;
      put(X, Y, z, tone(1));
      if (open) {
        for (const s of [-1, 1]) {
          put(X + s, Y - 1, z, slot, shade);
          put(X + s, Y, z, slot, shade);
          put(X + s * 2, Y - 1, z, slot, shade);
          put(X + s * 2, Y - 2, z, slot, shade);
          put(X + s, Y + 1, z, slot, shade);
        }
      } else {
        put(X, Y - 1, z, slot, shade);
        put(X, Y - 2, z, slot, shade);
      }
    });
  }

  private moths(eye: Eye, put: Put, t: number, lights: readonly Light[]): void {
    let n = 0;
    for (const l of lights) {
      if (l.r > 90 || n > 9) continue;
      for (let i = 0; i < 2; i++, n++) {
        const a = t * (1.1 + i * 0.45) + l.v + i * 2.7;
        const r = 9 + 7 * Math.sin(a * 0.37 + i) ** 2;
        const [x, y] = eye.project(l.x + Math.sin(a) * r + Math.sin(a * 3.1) * 3, l.y + Math.cos(a * 1.4) * r * 0.7, l.z);
        const z = Math.max(0, l.z + (Math.cos(a) > 0 ? -2 : 1));
        const X = Math.round(x);
        const Y = Math.round(y);
        put(X, Y, z, tone(2), GLINT);
        const up = Math.floor(t * 13 + i) & 1;
        put(X - 1, Y - up, z, tone(3), GLINT);
        put(X + 1, Y - up, z, tone(3), GLINT);
      }
    }
  }

  /** Leaves, seeds or ash, riding the wind across the whole world. */
  private drift(eye: Eye, put: Put, t: number, wind: number): void {
    const { n, kind } = this.place.drift;
    const s = this.seed;
    for (let i = 0; i < n; i++) {
      const z = 1 + ((unit(i, s, 1) * 26) | 0);
      const fall = kind === 'seed' ? 5 + unit(i, 2) * 5 : kind === 'ash' ? 9 + unit(i, 2) * 7 : 13 + unit(i, 2) * 9;
      const side = (kind === 'ash' ? 5 : 9) + unit(i, 3) * 10;
      const y0 = unit(i, s, 4) * (WH + 40) + t * fall;
      const lap = Math.floor(y0 / (WH + 40));
      const y = (y0 % (WH + 40)) - 20 + Math.sin(t * 1.3 + i * 4) * 4;
      if (this.water && y > this.water) continue;
      const swing = Math.sin(t * 0.9 + i * 2.3);
      const x = ((((unit(i, lap, s) * WW + (y0 % (WH + 40)) * (side / fall) * (0.5 + wind * 0.5) + swing * 11) % WW) + WW) % WW);
      const [px, py] = eye.project(x, y, z);
      const X = Math.round(px);
      const Y = Math.round(py);
      if (kind === 'leaf') {
        const turn = Math.floor(t * 3 + i) & 3;
        const a = tone(turn & 1 ? 3 : 2, A, 7 + (i % 6));
        put(X, Y, z, a);
        if (turn !== 2) put(X + (swing > 0 ? 1 : -1), Y + (turn === 0 ? 1 : 0), z, a);
        if (turn === 0) put(X + (swing > 0 ? 1 : -1), Y, z, a);
      } else if (kind === 'seed') {
        put(X, Y, z, tone(3), GLINT);
        if (i % 3 === 0) {
          put(X - 1, Y - 1, z, tone(3), GLINT);
          put(X + 1, Y - 1, z, tone(3), GLINT);
          put(X, Y + 1, z, tone(1));
        }
      } else if (i % 5 === 0) put(X, Y, z, tone(2, GLOW, 12));
      else {
        put(X, Y, z, tone(3), GLINT);
        if (i % 2) put(X + 1, Y, z, tone(2), GLINT);
      }
    }
  }

  /** Shapes under the surface. They glide, and bolt when the water is touched. */
  private fish(eye: Eye, put: Put, t: number): void {
    const deep = WH - this.water;
    if (deep < 14) return;
    const s = this.seed;
    const fear = this.scare && t - this.scare.t < 4 && t >= this.scare.t ? this.scare : null;
    for (let i = 0; i < 6; i++) {
      const size = 5 + ((unit(i, s, 1) * 6) | 0);
      const pace = 0.05 + unit(i, 2) * 0.05;
      const hx = unit(i, s, 3) * WW;
      const at = (q: number) => hx + Math.sin(q * pace * TAU * 0.6 + i * 2) * 90 + Math.sin(q * pace * TAU * 1.7 + i) * 22;
      let x = at(t);
      let way = at(t + 0.1) >= x ? 1 : -1;
      if (fear && Math.abs(fear.x - x) < 110) {
        const q = t - fear.t;
        const dart = Math.sin(Math.min(1, q / 4) * Math.PI) ** 0.5 * 60;
        const away = x >= fear.x ? 1 : -1;
        if (q < 1.6) way = away;
        x += away * dart;
      }
      const y = this.water + 8 + unit(i, s, 4) * Math.max(4, Math.min(80, deep - 16)) + Math.sin(t * 0.4 + i) * 2;
      const [px, py] = eye.project(x, y, 1);
      for (let k = 0; k < size; k++) {
        const u = k / (size - 1); // 0 nose, 1 tail
        const thick = u < 0.75 ? Math.round(Math.sin(Math.min(1, u * 1.35 + 0.18) * Math.PI) * (size > 8 ? 2 : 1)) : u > 0.95 ? 1 : 0;
        const bend = Math.round(Math.sin(t * 6 + i - u * 3) * u * 1.3);
        const patch = this.koi && unit(i, k >> 1, 5) < 0.5;
        for (let j = -thick; j <= thick; j++) put(px - way * k, py + j + bend, 0, this.koi ? (patch ? tone(3, B, 12) : tone(3)) : tone(j < 0 ? 2 : 1), this.koi ? (patch ? 0 : FOAM) : j === -thick ? GLINT : SHADE.deep);
      }
    }
  }

  /** Rings opening on the surface, squashed the way the surface is. */
  private ripples(eye: Eye, put: Put, t: number): void {
    const w = this.water;
    const ring = (x: number, z: number, age: number, size: number) => {
      const p = age / 1.5;
      if (p < 0 || p >= 1) return;
      const r = 1.5 + p * size;
      const n = Math.ceil(r * 5);
      for (let i = 0; i < n; i++) {
        if (p > 0.55 && (i & 1)) continue; // breaks up as it fades
        const a = (i / n) * TAU;
        const zz = z + Math.sin(a) * r * 0.8;
        if (zz < 0 || zz > 28) continue;
        const [px, py] = eye.project(x + Math.cos(a) * r, w, zz);
        put(px, py, Math.max(0, Math.floor(zz) - 2), tone(3), FOAM);
      }
      // The near edge of the water shows it too: two small crests running apart.
      for (const d of [-1, 1]) {
        const [px, py] = eye.project(x + d * r * 1.6, w, 0);
        for (let k = 0; k < (p < 0.5 ? 3 : 2); k++) put(px - d * k, py - (k === 1 && p < 0.6 ? 2 : 1), 0, tone(3), FOAM);
      }
    };
    for (const q of this.rings) {
      ring(q.x, q.z, t - q.t, q.size);
      if (q.size > 10) for (const k of [1, 2]) ring(q.x, q.z, t - q.t - k * 0.32, q.size * (1 - k * 0.22));
    }
    for (let i = 0; i < this.rain * 2; i++) {
      const life = 1.1 + unit(i, 1) * 0.6;
      const n = Math.floor((t + i * 0.37) / life);
      ring(unit(i, n, 2) * WW, unit(i, n, 3) * 24, (t + i * 0.37) % life, 5);
    }
  }
}
