/**
 * What `shape` gets besides the Mason: the room's measurements, its doorways, and walls, floors and ceilings that leave the
 * doorways open. Runs in the worker and in plain Node, so nothing from the game and nothing from the page.
 */
import type { Coat, Mason, P } from '../areas/mason';
import type { Zone } from '../game/solids';
import type { WaterLook } from '../look/water';
import type { PlacedRoom } from './atlas';
import { flagTerm } from './need';
import type { Doorway, P3, ShapeKit } from './types';
import { random } from '../look/noise';

export interface Halo {
  at: P3;
  color: number;
  size: number;
  level: number;
  waver: number;
}
type Side = 'n' | 's' | 'e' | 'w';
/** Depth of a wall, a floor or a ceiling when nobody says. Two rooms' walls stand back to back, so a doorway is twice this deep. */
export const THICK = 0.6;
/** A sill lies this much above the floor beside it, so that the two never fight over the same pixels. */
const SILL = 0.012;

/** Same text, same number. */
export function seedOf(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0) % 1e6;
}

interface Hole {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
/** What is left of a rectangle once the holes are out of it, as upright strips. */
function around(x0: number, x1: number, y0: number, y1: number, holes: Hole[], put: (x0: number, x1: number, y0: number, y1: number) => void) {
  const cuts = [x0, x1];
  for (const h of holes) for (const x of [h.x0, h.x1]) if (x > x0 + 1e-4 && x < x1 - 1e-4) cuts.push(x);
  cuts.sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1],
      b = cuts[i];
    if (b - a < 1e-4) continue;
    const mid = (a + b) / 2;
    let y = y0;
    for (const h of holes.filter((h) => h.x0 < mid && h.x1 > mid).sort((p, q) => p.y0 - q.y0)) {
      if (h.y0 > y + 1e-4) put(a, b, y, Math.min(h.y0, y1));
      y = Math.max(y, h.y1);
    }
    if (y < y1 - 1e-4) put(a, b, y, y1);
  }
}

export class Shaping implements ShapeKit {
  id: string;
  plan: PlacedRoom['plan'];
  w: number;
  h: number;
  d: number;
  doors: Record<string, Doorway>;
  rand: () => number;
  /** Room space, like everything here. */
  marks: Record<string, { at: P3; yaw: number }[]> = {};
  halos: Halo[] = [];
  /** Arguments for `water` and `mist` in look/, which are drawn on the main thread. */
  waters: [x: number, y: number, z: number, w: number, d: number, depth: number, color: number | undefined, look: WaterLook][] = [];
  mists: [x: number, y: number, z: number, w: number, h: number, d: number, color: number, amount: number][] = [];
  /** Let the sky into a room that stands under a roof, through whatever gaps it has. */
  sunny = false;
  /** There is a window. */
  far = false;
  /** Which events it wanted to know about, and what it was told. */
  asked: Record<string, boolean> = {};
  private m: Mason;
  private flags: ReadonlySet<string>;

  constructor(m: Mason, room: PlacedRoom, doors: Record<string, Doorway>, flags: ReadonlySet<string>) {
    this.m = m;
    this.flags = flags;
    this.id = room.id;
    this.plan = room.plan;
    [this.w, this.h, this.d] = room.plan.size!;
    this.doors = doors;
    this.rand = random(seedOf(room.id));
  }
  daylight() {
    this.sunny = true;
  }
  outlook() {
    this.far = true;
  }
  flag(flag: string) {
    const term = flagTerm(flag);
    return (this.asked[term] = this.flags.has(term));
  }
  mark(name: string, x: number, y: number, z: number, yaw = 0) {
    // Named from inside m.at(...)? Then it is meant in that frame, like everything else there.
    const at = this.home(x, y, z),
      e = this.m.frame.elements;
    (this.marks[name] ??= []).push({ at, yaw: yaw + Math.atan2(e[8], e[10]) });
  }
  halo(x: number, y: number, z: number, color: number, size: number, level = 0.6, waver = 0.08) {
    this.halos.push({ at: this.home(x, y, z), color, size, level, waver });
  }
  water(x: number, y: number, z: number, w: number, d: number, depth: number, color?: number, look: WaterLook & { dye?: Zone['dye'] } = {}) {
    // It pulls the way it is painted, but a sheet that only shimmers pulls nobody.
    const [fx, fz] = look.flow ?? [0, 0],
      way = Math.hypot(fx, fz) > 0.3 ? { way: [fx, 0, fz] as [number, number, number] } : {};
    if (!look.shallow) this.m.zone('water', x, y - depth, z, w, depth, d, { color: color ?? 0x3f5f5c, ...(look.dye ? { dye: look.dye } : {}), ...way });
    this.waters.push([...this.home(x, y, z), w, d, depth, color, look]);
  }
  mist(x: number, y: number, z: number, w: number, h: number, d: number, color: number, amount: number) {
    this.mists.push([...this.home(x, y, z), w, h, d, color, amount]);
  }
  private home(x: number, y: number, z: number): P3 {
    const p = this.m.world(x, y, z),
      [ox, oy, oz] = this.plan.at!;
    return [p.x - ox, p.y - oy, p.z - oz];
  }
  /** The doorways in one side, in the wall's own flat space: along it (left to right seen from inside), and up. */
  private holes(side: Doorway['face']): (Hole & { door: Doorway })[] {
    return Object.values(this.doors)
      .filter((d) => d.face === side)
      .map((door) => {
        const u = side === 'n' ? door.at[0] : side === 's' ? -door.at[0] : side === 'e' ? door.at[2] : -door.at[2];
        return { door, x0: u - door.wide / 2, x1: u + door.wide / 2, y0: door.at[1], y1: door.at[1] + door.high };
      });
  }
  wall(side: Side, coat: Coat, opts: { from?: number; to?: number; thick?: number; reveal?: Coat } = {}) {
    const { m, w, h, d } = this,
      thick = opts.thick ?? THICK,
      y0 = opts.from ?? 0,
      y1 = opts.to ?? h,
      long = (side === 'n' || side === 's' ? w : d) / 2,
      deep = (side === 'n' || side === 's' ? d : w) / 2,
      yaw = { n: 0, s: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 }[side],
      reveal = opts.reveal ?? coat;
    // In here x runs along the wall, z = 0 is its inner face and -thick the face of the box.
    m.at(Math.sin(yaw) * -(deep - thick), 0, Math.cos(yaw) * -(deep - thick), yaw, () => {
      const holes = this.holes(side);
      around(-long, long, y0, y1, holes, (a, b, lo, hi) => m.quad([a, lo, 0], [b, lo, 0], [b, hi, 0], [a, hi, 0], coat));
      for (const q of holes) {
        const lo = Math.max(q.y0, y0),
          hi = Math.min(q.y1, y1),
          s = q.y0 + SILL;
        if (hi <= lo) continue;
        m.quad([q.x0, lo, 0], [q.x0, lo, -thick], [q.x0, hi, -thick], [q.x0, hi, 0], reveal);
        m.quad([q.x1, lo, -thick], [q.x1, lo, 0], [q.x1, hi, 0], [q.x1, hi, -thick], reveal);
        if (q.y1 <= y1 + 1e-4) m.quad([q.x0, q.y1, -thick], [q.x1, q.y1, -thick], [q.x1, q.y1, 0], [q.x0, q.y1, 0], reveal);
        if (q.y0 >= y0 - 1e-4) {
          m.quad([q.x0, s, 0], [q.x1, s, 0], [q.x1, s, -thick], [q.x0, s, -thick], { foot: 0, ...reveal });
          // Its edge, or one could look in under it.
          m.quad([q.x0, q.y0, 0], [q.x1, q.y0, 0], [q.x1, s, 0], [q.x0, s, 0], { foot: 0, ...reveal });
        }
      }
    });
  }
  walls(coat: Coat, opts: { from?: number; to?: number; thick?: number; reveal?: Coat } = {}) {
    for (const s of ['n', 's', 'e', 'w'] as const) this.wall(s, coat, opts);
  }
  /** A level sheet cut round the holes of doors that go down (or up). `inset` keeps its edge inside the walls. */
  private sheet(y: number, up: boolean, coat: Coat, inset: number, thick: number, reveal: Coat) {
    const { m } = this,
      x = this.w / 2 - inset,
      z = this.d / 2 - inset,
      // Here "up" on the sheet is north.
      holes = Object.values(this.doors)
        .filter((d) => d.face === (up ? 'down' : 'up'))
        .map((d) => ({ x0: d.at[0] - d.wide / 2, x1: d.at[0] + d.wide / 2, y0: d.at[2] - d.high / 2, y1: d.at[2] + d.high / 2 }));
    around(-x, x, -z, z, holes, (a, b, n, s) => {
      if (up) m.quad([a, y, s], [b, y, s], [b, y, n], [a, y, n], coat);
      else m.quad([a, y, n], [b, y, n], [b, y, s], [a, y, s], coat);
    });
    // The edge of the hole, as deep as the floor is thick.
    const end = up ? y - thick : y + thick,
      [lo, hi] = up ? [end, y] : [y, end];
    if (thick > 0)
      for (const q of holes) {
        m.quad([q.x0, lo, q.y0], [q.x1, lo, q.y0], [q.x1, hi, q.y0], [q.x0, hi, q.y0], reveal);
        m.quad([q.x1, lo, q.y1], [q.x0, lo, q.y1], [q.x0, hi, q.y1], [q.x1, hi, q.y1], reveal);
        m.quad([q.x0, lo, q.y1], [q.x0, lo, q.y0], [q.x0, hi, q.y0], [q.x0, hi, q.y1], reveal);
        m.quad([q.x1, lo, q.y0], [q.x1, lo, q.y1], [q.x1, hi, q.y1], [q.x1, hi, q.y0], reveal);
      }
  }
  floor(coat: Coat, opts: { y?: number; inset?: number; reveal?: Coat } = {}) {
    const y = opts.y ?? 0;
    this.sheet(y, true, coat, opts.inset ?? THICK, y, opts.reveal ?? coat);
  }
  ceiling(coat: Coat, opts: { y?: number; inset?: number; reveal?: Coat } = {}) {
    const y = opts.y ?? this.h - THICK;
    this.sheet(y, false, coat, opts.inset ?? THICK, this.h - y, opts.reveal ?? coat);
  }
}

/**
 * A room nobody has built yet, or whose shape broke: bare walls, and a way up to every door. The world can be walked from the
 * first day, and a mistake in one room never stands in the way of another.
 */
export function blank(m: Mason, r: Shaping, broken: boolean) {
  const tint = broken ? 0xb06a5c : 0x9c968a,
    wall: Coat = { tex: 'plaster', tint, foot: 0.4 },
    slab: Coat = { tex: 'slab', tint: broken ? 0x8a5a50 : 0x7c776c };
  r.floor(slab);
  r.walls(wall, { reveal: slab });
  if (!r.plan.open) r.ceiling(wall);
  const lamp = Math.min(26, Math.max(9, Math.hypot(r.w, r.d) * 0.6));
  // Whoever the plan puts here has somewhere to stand.
  Object.keys(r.plan.stands ?? {}).forEach((name, i) => r.mark(name, Math.cos(i * 2.4 + 1) * r.w * 0.28, 0, Math.sin(i * 2.4 + 1) * r.d * 0.28, Math.PI + i));
  for (let y = Math.min(r.h - 1.5, 4.5); y < r.h; y += 14) m.lamp(0, y, 0, 0xffd9a0, lamp, 1);
  for (const q of Object.values(r.doors)) {
    const y = q.at[1];
    if (y < 0.4 || q.face === 'up' || q.face === 'down') continue;
    const side = q.face === 'n' || q.face === 's',
      sign = q.face === 'n' || q.face === 'w' ? 1 : -1,
      wall = (side ? r.d : r.w) / 2 - THICK,
      n = Math.ceil(y / 0.36),
      wide = q.wide + 0.4,
      deep = 1.8;
    // `out` metres from the wall, in front of the door.
    const put = (out: number, long: number, y0: number, y1: number) => {
      const s = sign * -(wall - out),
        at: P = side ? [q.at[0], y0, s] : [s, y0, q.at[2]];
      m.box(...at, side ? wide : long, y1 - y0, side ? long : wide, slab);
    };
    // Low doors get steps straight out from them. High ones a shelf, and a wind up to it that a hat can ride.
    const steps = y < 5 && deep + n * 0.42 < wall * 1.6;
    put(deep / 2, deep, steps ? 0 : y - 0.3, y);
    if (steps) for (let i = 1; i < n; i++) put(deep + (i - 0.5) * 0.42, 0.42, 0, y * (1 - i / n));
    else {
      const s = sign * -(wall - deep - 1.3);
      m.zone('updraft', side ? q.at[0] : s, 0, side ? s : q.at[2], 2.6, y + 2.5, 2.6, { force: 34 });
    }
  }
}
