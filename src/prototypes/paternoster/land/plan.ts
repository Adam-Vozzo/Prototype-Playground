/**
 * Works out a floor before anything is drawn: rooms strung together going north and mostly up, what stands in them,
 * who turns up and where the light is. Rooms are handmade (rooms1.ts, rooms2.ts, rooms3.ts) with their own (u, v) metres:
 * u runs east from the west wall, v runs north from the south edge. A flipped room is mirrored left to right.
 */
import { makeRng, type Rng } from '../core/rng';
import type { Beat, Encounter, FloorId, FoeKind, Prop, PropKindOf, Spot, Stuff } from '../core/types';
import { BREAKS } from './breaks';
import { Grid } from './grid';
import { PARTS } from './parts';

/** Cell kinds. */
export const OUT = 0;
export const FLOOR = 1;
/** Floor with something standing on it. */
export const TAKEN = 2;

export interface LinkSpec {
  len: number;
  rise: number;
  /** stairs: steps up through the building. bridge: over a drop. door: a short way through a wall. */
  kind: 'stairs' | 'bridge' | 'door';
}
/** What's beside a room: the building going on up, or the edge. */
export type Side = 'wall' | 'drop';
export interface Tpl {
  id: string;
  /** What the map calls it, unless the step has a label of its own. */
  name?: string;
  w: number;
  d: number;
  /** Column where the 4 m openings start, on the south and north edges. */
  in: number;
  out: number;
  link: LinkSpec;
  west: Side;
  east: Side;
  /** When the next room isn't a storey up: a wall of its own, or a railing and a view. */
  north?: 'wall' | 'rail';
  /** Steps across the whole room: everything north of `v` is higher. */
  bands?: { v: number; len: number; h: number }[];
  /** Row of a 3 m opening that can be made in the east wall. */
  side?: number;
  /** Indoors: painted walls instead of outside ones. */
  inside?: boolean;
  floor?: string;
  dress(c: Ctx): void;
}
export interface Step {
  tpl: Tpl;
  beat: Beat['kind'];
  label?: string;
  enc?: { kind: Encounter['kind']; budget: number; waves?: number; promoted?: boolean; r?: number; boss?: FoeKind };
  /** Gates that shut while the fight is on. */
  gates?: boolean;
  /** A gate on the way out that stays shut until the room's own machinery opens it. */
  lock?: boolean;
  feature?: 'chest' | 'bigchest';
  /** Loose breakables scattered along the walls. */
  clutter?: number;
  side?: Step & { hatch?: boolean };
  link?: LinkSpec;
}
export interface Room {
  i: number;
  tpl: Tpl;
  step: Step;
  flip: boolean;
  main: boolean;
  /** West edge, south edge, size, floor height at the south edge. */
  x0: number;
  z0: number;
  w: number;
  d: number;
  y0: number;
  west: Side;
  east: Side;
  /** World column of the west end of each opening. */
  inX: number;
  outX: number;
}
export interface Link {
  axis: 'x' | 'z';
  kind: LinkSpec['kind'];
  x0: number;
  z0: number; // north
  x1: number;
  z1: number; // south
  /** Height at the south end (or west end) and the other. */
  ya: number;
  yb: number;
  from: Room;
  to: Room;
}
export interface Placed {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  tint?: number;
  scale?: number;
}
export interface LampSpec extends Spot {
  y: number;
  r: number;
  color: number;
  flicker: number;
  halo?: number;
  cone?: number;
}
export interface PropSpec extends Spot {
  kind: PropKindOf;
  y: number;
  yaw: number;
  /** Which model: a breakable, or the kind itself. */
  model: string;
  r: number;
  h: number;
  hp: number;
  stuff: Stuff;
  solid: boolean;
  label?: string;
  tag?: string;
}
export interface GateSpec extends Spot {
  id: number;
  y: number;
  w: number;
  /** A shutter comes down from a lintel; a barrier comes up out of the floor, so it never hides what's behind it. */
  style: 'shutter' | 'barrier';
  shut: boolean;
  /** Opened by the room, not by the fight. */
  own?: boolean;
}
/** Moving parts; see live.ts. */
export interface LiveSpec extends Spot {
  kind: string;
  y: number;
  yaw: number;
  /** Anything the part wants to know. */
  o: Record<string, number>;
  room: Room;
}
export interface Mount {
  x0: number;
  x1: number;
}

export const APRICOT = 0xffb060;
export const TUBE = 0xc8dce0;
export const BEACON = 0xff3a2c;

export class Plan {
  grid!: Grid;
  kind!: Uint8Array;
  /** Heights of the cell's corners. */
  nw!: Float32Array;
  ne!: Float32Array;
  sw!: Float32Array;
  se!: Float32Array;
  /** Room index + 1; links are 200 + index. 0 is outside. */
  own!: Uint8Array;
  /** Floor covering, index into `skins`. */
  skin!: Uint8Array;
  readonly skins: string[] = ['floor'];
  readonly rooms: Room[] = [];
  readonly links: Link[] = [];
  readonly parts: Placed[] = [];
  readonly peek: Placed[] = [];
  readonly lamps: LampSpec[] = [];
  readonly props: PropSpec[] = [];
  readonly gates: GateSpec[] = [];
  readonly live: LiveSpec[] = [];
  readonly encounters: Encounter[] = [];
  readonly beats: Beat[] = [];
  readonly homes: { id: string; x: number; z: number; yaw: number }[] = [];
  start = { x: 0, z: 0, yaw: Math.PI };
  /** Pieces of north wall that something is already hung on, per room. */
  readonly mounts = new Map<Room, Mount[]>();
  readonly faults: string[] = [];
  /** Bits of the building with a height of their own: shafts and housings. No railing goes round them. */
  readonly holes: { x0: number; z0: number; x1: number; z1: number; y: number; open?: boolean }[] = [];
  readonly r: Rng;

  constructor(
    readonly floor: FloorId,
    readonly seed: number,
  ) {
    this.r = makeRng(seed);
  }

  skinId(name: string): number {
    let i = this.skins.indexOf(name);
    if (i < 0) i = this.skins.push(name) - 1;
    return i;
  }
  heightAt(x: number, z: number): number {
    const i = this.grid.index(x, z);
    if (i < 0) return 0;
    const fx = x - Math.floor(x);
    const fz = z - Math.floor(z);
    const n = this.nw[i] + (this.ne[i] - this.nw[i]) * fx;
    const s = this.sw[i] + (this.se[i] - this.sw[i]) * fx;
    return n + (s - n) * fz;
  }
  /** Height of a room's floor `v` metres north of its south edge. */
  roomY(q: Room, v: number): number {
    let y = q.y0;
    for (const b of q.tpl.bands ?? []) y += b.h * Math.max(0, Math.min(1, (v - b.v) / b.len));
    return y;
  }

  // ─────────────── layout ───────────────

  layout(steps: Step[], tidy = 11): void {
    const r = this.r.fork(1);
    let open = -2;
    let z = 0;
    let y = 0;
    let prev: Link | null = null;
    steps.forEach((step, i) => {
      const t = step.tpl;
      const at = (flip: boolean) => open - (flip ? t.w - t.in - 4 : t.in);
      const mid = (flip: boolean) => Math.abs(at(flip) + (flip ? t.w - t.out : t.out) + 0);
      let flip = r.chance(0.5);
      // wander, but come back
      if (mid(flip) > mid(!flip) && (mid(flip) > tidy || r.chance(0.35))) flip = !flip;
      if (i === 0) flip = false;
      const x0 = at(flip);
      const q: Room = {
        i: this.rooms.length, tpl: t, step, flip, main: true, x0, z0: z, w: t.w, d: t.d, y0: y,
        west: flip ? t.east : t.west, east: flip ? t.west : t.east, inX: open, outX: x0 + (flip ? t.w - t.out - 4 : t.out),
      };
      this.rooms.push(q);
      if (prev) prev.to = q;
      z -= t.d;
      const ln = step.link ?? t.link;
      const yn = this.roomY(q, t.d);
      if (i < steps.length - 1) {
        prev = { axis: 'z', kind: ln.kind, x0: q.outX, x1: q.outX + 4, z1: z, z0: z - ln.len, ya: yn, yb: yn + ln.rise, from: q, to: q };
        this.links.push(prev);
        z -= ln.len;
        y = yn + ln.rise;
        open = q.outX;
      }
      if (step.side) this.pocket(q, step.side, ln);
    });
    this.allot();
  }

  private pocket(q: Room, s: Step & { hatch?: boolean }, ln: LinkSpec): void {
    const t = s.tpl;
    const v = q.tpl.side;
    if (v === undefined) return void this.faults.push(`${q.tpl.id} has no side`);
    const wide = s.hatch ? 1 : 3;
    const len = s.hatch ? 2 : t.link.len;
    const east = !q.flip;
    const hi = q.d - t.d + (ln.len >= 5 && ln.kind === 'stairs' ? 1 : 0);
    const a = Math.max(-1, Math.min(hi, v - Math.floor((t.d - wide) / 2)));
    const pin = v + (s.hatch ? 1 : 0) - a;
    if (pin < 0 || pin + wide > t.d) return void this.faults.push(`${t.id} doesn't fit beside ${q.tpl.id}`);
    const ya = this.roomY(q, v + 1);
    const x1 = east ? q.x0 + q.w : q.x0;
    const p: Room = {
      i: this.rooms.length, tpl: t, step: s, flip: !east, main: false, x0: east ? x1 + len : x1 - len - t.w, z0: q.z0 - a, w: t.w, d: t.d, y0: ya + t.link.rise,
      west: east ? t.west : t.east, east: east ? t.east : t.west, inX: 0, outX: -99,
    };
    this.rooms.push(p);
    const zs = q.z0 - v - (s.hatch ? 1 : 0);
    this.links.push({
      axis: 'x', kind: t.link.kind, x0: east ? x1 : x1 - len, x1: east ? x1 + len : x1, z1: zs, z0: zs - wide,
      ya: east ? ya : p.y0, yb: east ? p.y0 : ya, from: q, to: p,
    });
  }

  /** Lay the cells. */
  private allot(): void {
    let lox = 1e9;
    let hix = -1e9;
    let loz = 1e9;
    let hiz = -1e9;
    for (const q of this.rooms) {
      lox = Math.min(lox, q.x0);
      hix = Math.max(hix, q.x0 + q.w);
      loz = Math.min(loz, q.z0 - q.d);
      hiz = Math.max(hiz, q.z0);
    }
    const M = 20;
    const g = (this.grid = new Grid(hix - lox + M * 2, hiz - loz + M * 2, lox - M, loz - M));
    const n = g.w * g.h;
    this.kind = new Uint8Array(n);
    this.own = new Uint8Array(n);
    this.skin = new Uint8Array(n);
    this.nw = new Float32Array(n);
    this.ne = new Float32Array(n);
    this.sw = new Float32Array(n);
    this.se = new Float32Array(n);
    const lay = (x: number, z: number, own: number, hw: [number, number], he: [number, number], skin: number) => {
      const i = g.index(x + 0.5, z + 0.5);
      if (this.kind[i] !== OUT) this.faults.push('rooms overlap');
      this.kind[i] = FLOOR;
      this.own[i] = own;
      g.walk[i] = 1;
      g.dark[i] = 0;
      [this.nw[i], this.sw[i]] = hw;
      [this.ne[i], this.se[i]] = he;
      this.skin[i] = skin;
    };
    for (const q of this.rooms) {
      const skin = this.skinId(q.tpl.floor ?? 'floor');
      for (let v = 0; v < q.d; v++) {
        const s = this.roomY(q, v);
        const n2 = this.roomY(q, v + 1);
        for (let u = 0; u < q.w; u++) lay(q.x0 + u, q.z0 - v - 1, q.i + 1, [n2, s], [n2, s], skin);
      }
    }
    this.links.forEach((l, i) => {
      const skin = this.skinId(l.kind === 'stairs' ? 'steps' : l.kind === 'bridge' ? 'bridge' : 'sill');
      for (let z = l.z0; z < l.z1; z++)
        for (let x = l.x0; x < l.x1; x++) {
          if (l.axis === 'z') {
            const k = (e: number) => l.ya + ((l.yb - l.ya) * (l.z1 - e)) / (l.z1 - l.z0);
            lay(x, z, 200 + i, [k(z), k(z + 1)], [k(z), k(z + 1)], skin);
          } else {
            const k = (e: number) => l.ya + ((l.yb - l.ya) * (e - l.x0)) / (l.x1 - l.x0);
            lay(x, z, 200 + i, [k(x), k(x)], [k(x + 1), k(x + 1)], skin);
          }
        }
    });
  }

  // ─────────────── dressing ───────────────

  dress(): void {
    const kit = this.r.fork(2);
    for (const q of this.rooms) {
      const c = new Ctx(this, q, kit.fork(q.i * 7 + 3));
      this.mounts.set(q, []);
      this.trail(q); // a first path, so authored things can be told off for standing on it
      q.tpl.dress(c);
      const f = q.step.feature;
      if (f) c.feature(f);
      if (q.step.clutter) c.clutter(q.step.clutter);
      c.scatter();
    }
    // enough to smash, not so many that a floor is all crates
    const loose = kit.shuffle(this.props.filter((p) => p.kind === 'crate' && p.z < this.rooms[0].z0 - this.rooms[0].d));
    for (const p of loose.slice(41)) this.props.splice(this.props.indexOf(p), 1);
    for (const l of this.links) {
      if (l.axis === 'x' && l.x1 - l.x0 === 2) {
        const x = (l.x0 + l.x1) / 2;
        const z = l.z0 + 0.5;
        this.props.push({ kind: 'hatch', x, z, y: this.heightAt(x, z), yaw: l.to.flip ? Math.PI / 2 : -Math.PI / 2, model: 'hatch', r: 0.55, h: 1.5, hp: 3, stuff: this.floor === 2 ? 'metal' : 'wood', solid: true });
      }
    }
    this.fights();
    this.way();
  }

  private inLink(q: Room): Link | undefined {
    return this.links.find((l) => l.to === q && l.from !== q);
  }
  private outLink(q: Room): Link | undefined {
    return this.links.find((l) => l.from === q && l.axis === 'z');
  }
  /** Where you come in and go out, just inside the room. */
  doors(q: Room): { in: Spot; out: Spot | null } {
    const a = this.inLink(q);
    const b = this.outLink(q);
    const inn = !a ? { x: q.inX + 2, z: q.z0 - 1.5 } : a.axis === 'z' ? { x: (a.x0 + a.x1) / 2, z: a.z0 - 0.5 } : { x: q.flip ? q.x0 + q.w - 0.5 : q.x0 + 0.5, z: (a.z0 + a.z1) / 2 };
    return { in: inn, out: b ? { x: (b.x0 + b.x1) / 2, z: b.z1 + 0.5 } : null };
  }

  private fights(): void {
    let gate = 1;
    for (const q of this.rooms) {
      const s = q.step;
      const ids: number[] = [];
      const a = this.inLink(q);
      const b = this.outLink(q);
      const put = (l: Link, end: 'in' | 'out', own: boolean) => {
        const z = end === 'in' ? l.z0 + 0.5 : l.z1 - 0.5;
        const x = (l.x0 + l.x1) / 2;
        this.gates.push({ id: gate, x, z, y: this.heightAt(x, z), w: l.x1 - l.x0, style: end === 'in' ? 'barrier' : 'shutter', shut: own, own });
        return gate++;
      };
      if (s.gates && a?.axis === 'z') ids.push(put(a, 'in', false));
      if (s.gates && b && !s.lock) ids.push(put(b, 'out', false));
      if (s.lock && b) put(b, 'out', true);
      const e = s.enc;
      if (!e) continue;
      const mid = this.openNear(q.x0 + q.w / 2, q.z0 - q.d * (e.kind === 'boss' ? 0.55 : 0.5));
      const spots = this.spots(q, e.kind);
      if (e.kind === 'boss') spots.unshift(this.openNear(q.x0 + q.w / 2, q.z0 - q.d * 0.66));
      this.encounters.push({
        id: this.encounters.length, kind: e.kind, x: mid.x, z: mid.z, r: e.r ?? (e.kind === 'arena' ? 5 : e.kind === 'boss' ? 7 : e.kind === 'horde' ? 6 : e.kind === 'ambush' ? 4 : 8),
        spots, budget: e.budget, waves: e.waves ?? 1, promoted: e.promoted, gates: ids, boss: e.boss, state: 'idle',
      });
    }
  }
  /** Where foes stand or appear: spread out, clear of furniture, never on the doorstep. */
  private spots(q: Room, kind: Encounter['kind']): Spot[] {
    const g = this.grid;
    const from = this.doors(q).in;
    const edge = kind === 'arena' || kind === 'horde' || kind === 'boss' || kind === 'ambush';
    let far = Math.min(edge ? 6 : 6.5, q.d * 0.5);
    for (; ; far -= 1) {
      const all: Spot[] = [];
      for (let v = 1; v < q.d - 1; v++)
        for (let u = 1; u < q.w - 1; u++) {
          const x = q.x0 + u + 0.5;
          const z = q.z0 - v - 0.5;
          if (edge && u > 2 && u < q.w - 3 && v < q.d - 4) continue;
          if (Math.hypot(x - from.x, z - from.z) < far || !g.clear(x, z, 0.9) || this.near(x, z, 1)) continue;
          all.push({ x, z });
        }
      if (all.length < 6 && far > 2) continue;
      if (!all.length) return [this.openNear(q.x0 + q.w / 2, q.z0 - q.d / 2)];
      // farthest-point sampling: start at the far end, then keep taking whichever is loneliest
      const out = [all.reduce((m, s) => (s.z + Math.abs(s.x - q.x0 - q.w / 2) * 0.2 < m.z + Math.abs(m.x - q.x0 - q.w / 2) * 0.2 ? s : m))];
      while (out.length < Math.min(edge ? 8 : 6, all.length)) out.push(all.reduce((m, s) => (this.gap(s, out) > this.gap(m, out) ? s : m)));
      return out;
    }
  }
  private gap(s: Spot, list: Spot[]): number {
    let d = 1e9;
    for (const o of list) d = Math.min(d, Math.hypot(o.x - s.x, o.z - s.z));
    return d;
  }
  /** Anything standing within `r` metres (beyond its own size)? */
  near(x: number, z: number, r: number, solid = true): boolean {
    return this.props.some((p) => (p.solid || !solid) && Math.hypot(p.x - x, p.z - z) < p.r + r);
  }
  openNear(x: number, z: number): Spot {
    for (let k = 0; k < 60; k++) {
      const a = k * 2.4;
      const d = Math.sqrt(k) * 0.55;
      const s = { x: Math.floor(x + Math.sin(a) * d) + 0.5, z: Math.floor(z + Math.cos(a) * d) + 0.5 };
      if (this.grid.clear(s.x, s.z, 0.8) && !this.near(s.x, s.z, 0.6)) return s;
    }
    return { x, z };
  }

  /** The worn way through a room: painted on the floor, and kept clear. */
  private trail(q: Room): void {
    const d = this.doors(q);
    if (!d.out) return;
    this.worn.set(q, [d.in, { x: d.in.x + (d.out.x - d.in.x) * 0.15, z: d.in.z + (d.out.z - d.in.z) * 0.35 }, { x: d.in.x + (d.out.x - d.in.x) * 0.85, z: d.in.z + (d.out.z - d.in.z) * 0.65 }, d.out]);
  }
  readonly worn = new Map<Room, Spot[]>();
  offTrail(q: Room, x: number, z: number): number {
    const p = this.worn.get(q);
    if (!p) return 9;
    let d = 1e9;
    for (let i = 1; i < p.length; i++) {
      const ax = p[i - 1].x;
      const az = p[i - 1].z;
      const bx = p[i].x - ax;
      const bz = p[i].z - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1)));
      d = Math.min(d, Math.hypot(x - ax - bx * t, z - az - bz * t));
    }
    return d;
  }

  private way(): void {
    for (const q of this.rooms) {
      const s = this.openNear(q.x0 + q.w / 2, q.z0 - q.d / 2);
      this.beats.push({ kind: q.step.beat, label: q.step.label ?? q.tpl.name, main: q.main, x: s.x, z: s.z, r: Math.max(q.w, q.d) / 2 });
    }
    const a = this.rooms[0];
    this.start = { x: a.inX + 2, z: a.z0 - (this.floor ? 2.5 : 9.2), yaw: Math.PI };
  }

  // ─────────────── checking ───────────────

  /** Walk the whole floor and complain about anything a player couldn't get to. */
  check(): string[] {
    const bad = [...this.faults];
    const g = this.grid;
    const N = 2; // half-metre steps
    const W = g.w * N + 1;
    const seen = new Uint8Array(W * (g.h * N + 1));
    const solid = this.props.filter((p) => p.solid && p.hp === 0);
    const buckets = new Map<number, PropSpec[]>();
    for (const p of solid)
      for (let j = Math.floor(p.z - p.r - 1); j <= Math.floor(p.z + p.r + 1); j++)
        for (let i = Math.floor(p.x - p.r - 1); i <= Math.floor(p.x + p.r + 1); i++) {
          const k = j * 1000 + i;
          (buckets.get(k) ?? buckets.set(k, []).get(k)!).push(p);
        }
    // gates that will open count as open
    const shut = this.gates.filter((q) => q.shut);
    for (const q of shut) g.rect(q.x - q.w / 2, Math.floor(q.z), q.x + q.w / 2, Math.floor(q.z) + 1, 1);
    const free = (x: number, z: number) => g.clear(x, z, 0.36) && !(buckets.get(Math.floor(z) * 1000 + Math.floor(x)) ?? []).some((p) => Math.hypot(p.x - x, p.z - z) < p.r + 0.36);
    const id = (x: number, z: number) => Math.round((z - g.oz) * N) * W + Math.round((x - g.ox) * N);
    const q: number[] = [this.start.x, this.start.z];
    seen[id(this.start.x, this.start.z)] = 1;
    if (!free(this.start.x, this.start.z)) bad.push('start is blocked');
    for (let h = 0; h < q.length; h += 2)
      for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) {
        const x = q[h] + dx;
        const z = q[h + 1] + dz;
        const k = id(x, z);
        if (seen[k] || !free(x, z)) continue;
        seen[k] = 1;
        q.push(x, z);
      }
    const reach = (x: number, z: number, r: number) => {
      const n = Math.ceil(r * N);
      const cx = Math.round((x - g.ox) * N) / N + g.ox;
      const cz = Math.round((z - g.oz) * N) / N + g.oz;
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (Math.hypot(i, j) / N <= r && seen[id(cx + i / N, cz + j / N)]) return true;
      return false;
    };
    for (const e of this.encounters) {
      if (!reach(e.x, e.z, 0.8)) bad.push(`encounter ${e.id} (${e.kind}) can't be reached`);
      if (e.spots.length < 4) bad.push(`encounter ${e.id} (${e.kind}) has ${e.spots.length} spots`);
      for (const s of e.spots) {
        if (!g.open(s.x, s.z)) bad.push(`encounter ${e.id}: spot in a wall`);
        else if (!reach(s.x, s.z, 0.8)) bad.push(`encounter ${e.id}: spot can't be reached`);
      }
    }
    for (const p of this.props) {
      if (p.tag === 'still') continue;
      if (!g.open(p.x, p.z) && p.kind !== 'lift') bad.push(`${p.model} is in a wall`);
      if (!reach(p.x, p.z, p.r + 0.36 + (p.hp ? 1 : 0.9))) bad.push(`${p.model} can't be reached`);
    }
    for (const b of this.beats) if (!reach(b.x, b.z, 1.2)) bad.push(`${b.kind} can't be reached`);
    for (const l of this.links) if (!reach((l.x0 + l.x1) / 2, (l.z0 + l.z1) / 2, 0.8)) bad.push(`way out of ${l.from.tpl.id} is blocked`);
    for (const q2 of shut) g.rect(q2.x - q2.w / 2, Math.floor(q2.z), q2.x + q2.w / 2, Math.floor(q2.z) + 1, 0);
    return bad;
  }
}

export interface PutOpts {
  yaw?: number;
  y?: number;
  /** False: bodies walk through it. */
  solid?: boolean;
  tint?: number;
  scale?: number;
}

/** Hands for dressing one room. */
export class Ctx {
  constructor(
    readonly p: Plan,
    readonly q: Room,
    readonly r: Rng,
  ) {}
  get w(): number {
    return this.q.w;
  }
  get d(): number {
    return this.q.d;
  }
  x(u: number): number {
    return this.q.flip ? this.q.x0 + this.q.w - u : this.q.x0 + u;
  }
  z(v: number): number {
    return this.q.z0 - v;
  }
  y(u: number, v: number): number {
    return this.p.heightAt(this.x(u), this.z(v));
  }
  yaw(a = 0): number {
    return this.q.flip ? -a : a;
  }

  /** Stand a part on the floor. */
  put(id: string, u: number, v: number, o: PutOpts = {}): void {
    const def = PARTS[id];
    if (!def) return void this.p.faults.push(`no part called ${id}`);
    const x = this.x(u);
    const z = this.z(v);
    const y = o.y !== undefined ? o.y + this.y(u, v) : this.y(u, v);
    const yaw = this.yaw(o.yaw);
    (def.peek ? this.p.peek : this.p.parts).push({ id, x, y, z, yaw, tint: o.tint, scale: o.scale });
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    if (o.solid !== false)
      for (const [dx, dz, r] of def.solid ?? []) {
        this.p.props.push({ kind: 'other', x: x + dx * c + dz * s, z: z - dx * s + dz * c, y, yaw, model: id, r: r * (o.scale ?? 1), h: def.h ?? 0.8, hp: 0, stuff: 'stone', solid: true, tag: 'still' });
      }
    const l = def.lamp;
    if (l) this.p.lamps.push({ x: x + l.at[0] * c + l.at[2] * s, y: y + l.at[1], z: z - l.at[0] * s + l.at[2] * c, r: l.r, color: l.color, flicker: l.flicker ?? 0, halo: l.halo, cone: l.cone });
  }
  /** Hang a part on the north wall, its middle at `u`. */
  north(id: string, u: number, o: PutOpts = {}): void {
    this.put(id, u, this.d - 0.001, { ...o, yaw: 0 });
    const half = (PARTS[id]?.w ?? 1) / 2;
    const x = this.x(u);
    this.p.mounts.get(this.q)!.push({ x0: x - half, x1: x + half });
  }
  west(id: string, v: number, o: PutOpts = {}): void {
    this.put(id, 0.001, v, { ...o, yaw: Math.PI / 2 });
  }
  east(id: string, v: number, o: PutOpts = {}): void {
    this.put(id, this.w - 0.001, v, { ...o, yaw: -Math.PI / 2 });
  }
  /** Whole cells nobody can walk on. `dark` ones stop light and shots look the part. */
  occupy(u: number, v: number, w: number, d: number, dark = true): void {
    for (let j = v; j < v + d; j++)
      for (let i = u; i < u + w; i++) {
        const k = this.p.grid.index(this.x(i + 0.5), this.z(j + 0.5));
        if (k < 0) continue;
        this.p.kind[k] = TAKEN;
        this.p.grid.walk[k] = 0;
        this.p.grid.dark[k] = dark ? 1 : 0;
      }
  }
  /** A part that fills whole cells, corner at (u, v). */
  cover(id: string, u: number, v: number, o: PutOpts & { turn?: boolean; dark?: boolean } = {}): void {
    const def = PARTS[id];
    const [a, b] = def?.cells ?? [1, 1];
    const [w, d] = o.turn ? [b, a] : [a, b];
    this.occupy(u, v, w, d, o.dark ?? (def?.h ?? 1) >= 1.1);
    this.put(id, u + w / 2, v + d / 2, { ...o, solid: false, yaw: (o.yaw ?? 0) + (o.turn ? Math.PI / 2 : 0) });
  }
  lamp(u: number, v: number, y: number, r: number, color: number, o: { flicker?: number; halo?: number; cone?: number } = {}): void {
    // indoors something has to be holding the bulb
    if (y >= 2 && (o.halo ?? 1) >= 0.7 && (this.q.tpl.inside || this.p.floor === 2)) this.put('pendant', u, v, { y, solid: false });
    this.p.lamps.push({ x: this.x(u), z: this.z(v), y: this.y(u, v) + y, r, color, flicker: o.flicker ?? 0, halo: o.halo, cone: o.cone });
  }
  /** Change the floor covering of a rectangle. */
  rug(skin: string, u: number, v: number, w: number, d: number): void {
    const id = this.p.skinId(skin);
    for (let j = v; j < v + d; j++)
      for (let i = u; i < u + w; i++) {
        const k = this.p.grid.index(this.x(i + 0.5), this.z(j + 0.5));
        if (k >= 0 && this.p.kind[k] !== OUT) this.p.skin[k] = id;
      }
  }
  breaks(id: string, u: number, v: number, yaw?: number): void {
    const b = BREAKS[id];
    if (!b) return void this.p.faults.push(`no breakable called ${id}`);
    this.p.props.push({ kind: 'crate', x: this.x(u), z: this.z(v), y: this.y(u, v), yaw: this.yaw(yaw ?? this.r.range(-0.4, 0.4)), model: id, r: b.r, h: b.h, hp: b.hp, stuff: b.stuff, solid: true });
  }
  use(kind: PropKindOf, u: number, v: number, o: { label?: string; r?: number; h?: number; yaw?: number; tag?: string; model?: string; stuff?: Stuff } = {}): void {
    this.p.props.push({ kind, x: this.x(u), z: this.z(v), y: this.y(u, v), yaw: this.yaw(o.yaw), model: o.model ?? kind, r: o.r ?? 0.5, h: o.h ?? 1, hp: 0, stuff: o.stuff ?? 'metal', solid: true, label: o.label, tag: o.tag });
  }
  chest(u: number, v: number, yaw = 0): void {
    this.use('chest', u, v, { label: 'Open', r: 0.5, h: 0.8, yaw });
    this.lamp(u, v - 0.2, 1.3, 3.2, 0xffd9a0, { halo: 0.35, cone: 0 });
  }
  /** Where the reward goes: a template says where with `spot`, otherwise near the far wall. */
  spot: [number, number] | null = null;
  feature(kind: 'chest' | 'bigchest'): void {
    const [u, v] = this.spot ?? this.corner();
    if (kind === 'chest') this.chest(u, v);
    else {
      this.use('bigchest', u, v, { label: 'Open', r: 0.8, h: 2 });
      this.lamp(u, v - 0.8, 2.3, 5, 0xffc070, { halo: 0.6, cone: 0.5 });
    }
  }
  /** A clear place by the north wall, away from the way out. */
  private corner(): [number, number] {
    let best: [number, number] = [1.5, this.d - 1.5];
    let score = -1;
    for (let v = this.d - 2.5; v < this.d - 0.9; v += 1)
      for (let u = 1.5; u < this.w - 1; u++) {
        const x = this.x(u);
        const z = this.z(v);
        if (!this.p.grid.clear(x, z, 0.9) || this.p.near(x, z, 0.7)) continue;
        const s = Math.min(3, this.p.offTrail(this.q, x, z)) + v * 0.1;
        if (s > score) {
          score = s;
          best = [u, v];
        }
      }
    return best;
  }
  /** A lever, valve or winch that something in this room listens to. */
  pull(model: 'lever' | 'valve' | 'winch', u: number, v: number, n = 0, label = 'Pull'): void {
    this.use('switch', u, v, { label, model, tag: `${model}:${this.q.i}:${n}`, r: 0.45, h: 1.5 });
    this.lamp(u, v - 0.4, 1.6, 4.5, 0xffa848, { halo: 0.5, cone: 0 });
  }
  live(kind: string, u: number, v: number, o: Record<string, number> & { yaw?: number; y?: number } = {}): void {
    const { yaw, y, ...rest } = o;
    this.p.live.push({ kind, x: this.x(u), z: this.z(v), y: this.y(u, v) + (y ?? 0), yaw: this.yaw(yaw), o: rest, room: this.q });
  }
  /** Marks, litter and weeds on the floor, wherever nothing else is going on. */
  scatter(): void {
    const kinds = this.q.tpl.inside ? (this.p.floor ? ['papers', 'stain'] : ['papers']) : [[], ['drainhole', 'weeds', 'papers', 'chalk', 'weeds', 'papers', 'bays'], ['oil', 'coalbits', 'drainhole', 'yellowline', 'oil', 'papers'], ['footprints', 'icepatch', 'cables', 'footprints', 'drift']][this.p.floor];
    if (!kinds.length) return;
    const n = this.p.floor ? Math.round((this.w * this.d) / 26) : 2;
    const put: [number, number][] = [];
    const once = new Set<string>();
    for (let i = 0; i < n * 5 && put.length < n; i++) {
      const id = this.r.pick(kinds);
      const u = this.r.range(1, this.w - 1);
      const v = this.r.range(1, this.d - 1);
      const x = this.x(u);
      const z = this.z(v);
      const big = id === 'chalk' || id === 'bays' || id === 'yellowline' || id === 'cables' || id === 'footprints';
      if ((big || id === 'drift' || id === 'oil' || id === 'icepatch' || id === 'stain') && once.has(id)) continue;
      if (!this.p.grid.clear(x, z, big ? 2 : 0.7) || this.p.near(x, z, big ? 1.6 : 0.3) || put.some(([a, b]) => Math.hypot(a - u, b - v) < 3)) continue;
      // steps aren't flat
      if (Math.abs(this.y(u, v + 1.5) - this.y(u, v - 1.5)) > 0.02 && v > 1.5 && v < this.d - 1.5) continue;
      if (id === 'drift' && this.p.offTrail(this.q, x, z) < 2) continue;
      once.add(id);
      put.push([u, v]);
      this.put(id, u, v, { solid: false, yaw: id === 'bays' || id === 'yellowline' ? 0 : this.r.range(-0.5, 0.5) });
    }
  }
  /** Breakables in little groups along the walls, off the worn path. */
  clutter(n: number): void {
    const kinds = Object.keys(BREAKS).filter((k) => BREAKS[k].floors.includes(this.p.floor));
    const spots: { u: number; v: number; s: number }[] = [];
    for (let v = 1; v < this.d - 0.5; v += 1)
      for (let u = 0.8; u < this.w - 0.5; u += 1) {
        const x = this.x(u);
        const z = this.z(v);
        if (!this.p.grid.clear(x, z, 0.4) || this.p.offTrail(this.q, x, z) < 1.7 || this.p.near(x, z, 0.75)) continue;
        // not in a doorway
        const door = this.p.links.some((l) => x > l.x0 - 1 && x < l.x1 + 1 && z > l.z0 - 1.6 && z < l.z1 + 1.6);
        if (door) continue;
        const wall = Math.min(u, this.w - u, this.d - v, v);
        spots.push({ u, v, s: (wall < 1.4 ? 1 : 0.25) * this.r.range(0.3, 1) });
      }
    spots.sort((a, b) => b.s - a.s);
    let k = this.r.pick(kinds);
    for (let i = 0; i < n; i++) {
      const s = spots.shift();
      if (!s) return;
      this.breaks(k, s.u + this.r.range(-0.15, 0.15), s.v + this.r.range(-0.1, 0.1));
      if (this.r.chance(0.6)) k = this.r.pick(kinds);
      // the next one likes company
      for (let j = spots.length - 1; j >= 0; j--) {
        const d = Math.hypot(spots[j].u - s.u, spots[j].v - s.v);
        if (d < 1.05 + BREAKS[k].r) spots.splice(j, 1);
        else if (d < 2.2) spots[j].s += 0.45;
      }
      spots.sort((a, b) => b.s - a.s);
      if (i % 3 === 2) spots.forEach((q) => (q.s *= this.r.range(0.4, 1)));
    }
  }
}
export type StillProp = Prop;
