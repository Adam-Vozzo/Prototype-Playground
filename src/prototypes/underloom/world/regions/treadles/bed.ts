/**
 * What every room of the Treadles is part of: works built on the bed of a river, in big stone blocks and tile, on one grid of buttresses, with water in it.
 *
 *   LEVEL      where the water stands in each room, before the Treadler lifts her tail and after. An arch between two rooms is under water on both sides
 *              or on neither: what differs between them is how much air is caught under each roof
 *   flood      a body of water with holes in it, for bells: whoever stands in a hole stands in air, and floats up into it from below
 *   bubbles, cup   air on the way: a string of bubbles, a teacup upside down
 *   walling    stone to the tidemark, tile above; `piers` are buttresses at the same places in every room
 *   barrel     a vault over a hall
 *   shelf      a stone ledge on corbels off a wall
 */
import type { Coat, Kit, Mason, P } from '../../kits/line';
import { beam, chance, deco, drape, mix, shade, spline, tau, tilted, tube, turned } from '../../kits/line';
import * as c from '../../kits/common';
import * as b from '../../kits/bearers';
import * as g from '../../kits/ground';
import * as k from '../../kits/treadles';

export { b, beam, c, chance, deco, drape, g, k, mix, shade, spline, tau, tilted, tube, turned };
export type { Coat, Kit, Mason, P };

/** She has lifted her tail. */
export const after = (r: Kit) => r.flag('#treadler');
/** Room space, metres above its floor: before, after. */
export const LEVEL: Record<string, [number, number]> = {
  drygallery: [15, 4],
  divingbell: [5.4, 0],
  firstsump: [29.4, 18],
  crankhall: [30.6, 19.6],
  left: [33.4, 22.6],
  right: [34.4, 24.6],
  chapel: [22.8, 11.8],
  foot: [40, 23.7], // The last deep pool below the exit sill.
  lowroad: [18.6, 0],
  eelrace: [18.4, 18.4],
  pikepool: [20, 20],
  kelp: [32, 32],
  underbeam: [4.4, 0],
};
export const level = (r: Kit) => LEVEL[r.id.split('.')[1]][after(r) ? 1 : 0];

export const stone: Coat = { ...k.floor, cell: 3 };
export const slabs: Coat = { ...k.floor, tint: 0xd8dccb, cell: 3 };
export const dark: Coat = { ...k.floor, tint: 0x8fa39a, foot: 0.35, cell: 4 };
export const tile: Coat = { ...k.tile, cell: 4 };
export const setts: Coat = { ...g.setts, tint: 0xb9c4b4, cell: 3 };
export const silt: Coat = { ...g.silt, tint: 0xb4bda8, cell: 3 };
export const wet: Coat = { ...k.tile, tint: 0xa8cfc4, solid: 'glass', cell: 4 };
export const oak: Coat = { ...k.oak, cell: 3 };
export const iron: Coat = { ...k.iron, cell: 3 };
export const brick: Coat = { ...g.brick, tint: 0xb7a892, cell: 4 };

/* ---------- water ---------- */
export type Box = [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];
/** A box with others cut out of it. Under a hole the water ends at its rim, as it does in a diving bell. */
export function without(box: Box, holes: Box[]): Box[] {
  let all = [box];
  for (const h of holes)
    all = all.flatMap((q) => {
      const lo = [0, 1, 2].map((i) => Math.max(q[i], h[i])),
        hi = [3, 4, 5].map((i) => Math.min(q[i], h[i]));
      if (lo.some((v, i) => hi[i] - v < 1e-4)) return [q];
      const out: Box[] = [];
      if (lo[0] > q[0]) out.push([q[0], q[1], q[2], lo[0], q[4], q[5]]);
      if (hi[0] < q[3]) out.push([hi[0], q[1], q[2], q[3], q[4], q[5]]);
      if (lo[2] > q[2]) out.push([lo[0], q[1], q[2], hi[0], q[4], lo[2]]);
      if (hi[2] < q[5]) out.push([lo[0], q[1], hi[2], hi[0], q[4], q[5]]);
      if (lo[1] > q[1]) out.push([lo[0], q[1], lo[2], hi[0], lo[1], hi[2]]);
      if (hi[1] < q[4]) out.push([lo[0], hi[1], lo[2], hi[0], q[4], hi[2]]);
      return out;
    });
  return all;
}
export const DEEP = 0x2c5a55;
/** What colour the water is, room by room: with one's eyes in it, it is most of what one sees. And the wool that goes through it. */
export const HUE = { crank: 0x12343e, left: 0x1e2e64, right: 0x0c4c42, chapel: 0x3a2446, foot: 0x2e8088, beam: 0x66201f, kelp: 0x6a300c, wool: 0xff4f6a };
/** What a drained floor keeps: a skin of water, `[x0, z0, x1, z1, y]`, that nobody can swim in, with the light in it. */
export function sheen(r: Kit, list: [number, number, number, number, number][], color = 0x3c5850, mirror = 0x86a898) {
  for (const [x0, z0, x1, z1, y] of list) r.water((x0 + x1) / 2, y + 0.035, (z0 + z1) / 2, x1 - x0, z1 - z0, 0.03, color, { shallow: true, murk: 0, mirror, flow: [0.03, 0.02] });
}
export interface Flood {
  box?: Box;
  holes?: Box[];
  /** Metres a second it runs: x, y, z. */
  way?: P;
  color?: number;
  /** How much of their own colour things keep in it, 0..1. */
  clear?: number;
  murk?: number;
  mirror?: number;
  /** No sheet on top: it goes up to a roof. */
  sheet?: boolean;
}
/** Water from the floor to `y`, wall to wall or in a box of its own. */
export function flood(m: Mason, r: Kit, y: number, o: Flood = {}) {
  if (y < 0.1) return;
  const box = o.box ?? [-r.w / 2, 0, -r.d / 2, r.w / 2, y, r.d / 2],
    color = o.color ?? DEEP;
  for (const q of without(box, o.holes ?? [])) m.zone('water', (q[0] + q[3]) / 2, q[1], (q[2] + q[5]) / 2, q[3] - q[0], q[4] - q[1], q[5] - q[2], { color, ...(o.clear ? { clear: o.clear } : {}), ...(o.way ? { way: o.way } : {}) });
  const look = { shallow: true, murk: o.murk ?? 0.35, mirror: o.mirror ?? 0x2e5a52, flow: (o.way ? [o.way[0], o.way[2]] : [0.05, 0.03]) as [number, number] };
  if (o.sheet ?? true) r.water((box[0] + box[3]) / 2, box[4], (box[2] + box[5]) / 2, box[3] - box[0] - 1.1, box[5] - box[2] - 1.1, 0.1, color, look);
  for (const h of o.holes ?? []) r.water((h[0] + h[3]) / 2, h[1], (h[2] + h[5]) / 2, h[3] - h[0], h[5] - h[2], 0.1, color, look);
}
/** Room to breathe where a string of bubbles comes up. `live` draws them. */
export function bubbles(m: Mason, r: Kit, x: number, y: number, z: number, h: number, s = 1.8) {
  m.zone('air', x, y, z, s, h, s);
  turned(m, x, y, z, [[0, 0.5], [0.12, 0.42], [0.16, 0.2]], 10, { ...iron, tint: 0xb8a070, solid: false, cell: 99 });
  r.mark('bubbles', x, y + 0.2, z, h);
}
/** A teacup upside down on three stilts, air in it. Its rim at y + `up`. Gives the hole to cut into the water. */
export function cup(m: Mason, r: Kit, x: number, y: number, z: number, o: { up?: number; s?: number; tint?: number } = {}): Box {
  const s = o.s ?? 2.1,
    up = y + (o.up ?? 1.5),
    coat: Coat = { ...tile, tint: o.tint ?? 0xf0f2e6, foot: 0, cell: 99, double: true };
  turned(m, x, up, z, [[0, s], [s * 0.5, s * 0.97], [s * 0.95, s * 0.7], [s * 1.12, s * 0.42], [s * 1.2, s * 0.42]], 14, coat, { caps: false });
  turned(m, x, up + s * 1.2, z, [[0, s * 0.42], [0.05, s * 0.3]], 14, coat);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * tau + 0.5;
    m.bar([x + Math.sin(a) * s * 0.98, y, z + Math.cos(a) * s * 0.98], [x + Math.sin(a) * s * 0.98, up + 0.3, z + Math.cos(a) * s * 0.98], 0.07, iron, 5);
  }
  const i = s * 0.66;
  m.lamp(x, up + s * 0.7, z, k.hue.lamp, 7, 1);
  r.halo(x, up + s * 0.7, z, k.hue.lamp, 1.2, 0.35);
  r.mark('cup', x, up, z);
  return [x - i, up, z - i, x + i, up + s * 0.95, z + i];
}

/* ---------- walls ---------- */
/** Places along x (0) or z (2) of the room where the works' grid runs. */
export const lines = (r: Kit, axis: 0 | 2, every = 8, inset = 1.4) => {
  const o = r.plan.at![axis],
    half = (axis ? r.d : r.w) / 2 - inset,
    out: number[] = [];
  for (let v = Math.ceil((o - half) / every) * every; v <= o + half; v += every) out.push(v - o);
  return out;
};
export type Side = 'n' | 's' | 'e' | 'w';
/** Is that piece of wall free of doors? `u` is x or z along it. */
export const clear = (r: Kit, side: Side, u: number, y0: number, y1: number, wide = 1) =>
  Object.values(r.doors).every((q) => q.face !== side || Math.abs((side === 'n' || side === 's' ? q.at[0] : q.at[2]) - u) > (q.wide + wide) / 2 + 0.5 || q.at[1] > y1 || q.at[1] + q.high < y0);
/** Buttresses against the walls. */
export function piers(m: Mason, r: Kit, sides: string, o: { from?: number; to?: number; thick?: number; out?: number; every?: number; coat?: Coat } = {}) {
  const from = o.from ?? 0,
    to = o.to ?? r.h - 0.6,
    t = o.thick ?? 1.4,
    out = o.out ?? 0.7;
  for (const s of sides as Iterable<Side>) {
    const x = s === 'n' || s === 's';
    for (const u of lines(r, x ? 0 : 2, o.every)) {
      if (!clear(r, s, u, from, to, t)) continue;
      const deep = (x ? r.d : r.w) / 2 - 0.6 - out / 2 + 0.02,
        sign = s === 'n' || s === 'w' ? -1 : 1;
      m.box(x ? u : sign * deep, from, x ? sign * deep : u, x ? t : out, to - from, x ? out : t, o.coat ?? { ...dark, foot: 0.2 }, 'b');
    }
  }
}
/** Stone up to `mark`, tile from there. */
export function walling(r: Kit, mark: number, o: { low?: Coat; high?: Coat; sides?: string; to?: number } = {}) {
  for (const s of (o.sides ?? 'nsew') as Iterable<Side>) {
    if (mark > 0.1) r.wall(s, o.low ?? dark, { to: Math.min(mark, o.to ?? r.h), reveal: slabs });
    if (mark < (o.to ?? r.h)) r.wall(s, o.high ?? tile, { from: mark, to: o.to, reveal: slabs });
  }
}
/** A vault along x or z, from the walls at `spring` to its crown. Ribs on the grid. */
export function barrel(m: Mason, r: Kit, along: 'x' | 'z', spring: number, crown: number, o: { coat?: Coat; ribs?: number; n?: number } = {}) {
  const x = along === 'x',
    half = (x ? r.d : r.w) / 2 - 0.55,
    long = (x ? r.w : r.d) / 2 - 0.55,
    n = o.n ?? 8,
    coat = o.coat ?? { ...tile, foot: 0 },
    at = (i: number, v: number): P => {
      const t = Math.PI * (1 - i / n),
        u = Math.cos(t) * half,
        y = spring + Math.sin(t) * (crown - spring);
      return x ? [v, y, u] : [u, y, v];
    };
  for (let i = 0; i < n; i++) {
    const [p, q] = [at(i, -long), at(i + 1, -long)],
      [s, t] = [at(i, long), at(i + 1, long)];
    if (x) m.quad(p, s, t, q, coat);
    else m.quad(s, p, q, t, coat);
  }
  if (o.ribs !== 0) for (const v of lines(r, x ? 0 : 2, o.ribs ?? 8)) tube(m, Array.from({ length: n + 1 }, (_, i) => at(i, v)), 0.32, deco({ ...stone, cell: 99 }), { n: 5, caps: false });
}
/** A block of floor given by its corners; its top at y. */
export const deck = (m: Mason, x0: number, z0: number, x1: number, z1: number, y: number, t = 0.7, coat: Coat = stone, open = '', top: Coat = slabs) => m.box((x0 + x1) / 2, y - t, (z0 + z1) / 2, x1 - x0, t, z1 - z0, coat, open, top);
/** A ledge off a wall: `u` along the wall, `w` wide, `d` out from it, on two corbels. */
export function shelf(m: Mason, r: Kit, side: Side, u: number, y: number, w: number, d: number, o: { coat?: Coat; t?: number } = {}) {
  const x = side === 'n' || side === 's',
    sign = side === 'n' || side === 'w' ? -1 : 1,
    face = (x ? r.d : r.w) / 2 - 0.62,
    deep = face - d / 2,
    t = o.t ?? 0.7,
    yaw = { n: 0, s: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 }[side];
  c.ledge(m, x ? u : sign * deep, y - t, x ? sign * deep : u, x ? w : d, t, x ? d : w, o.coat ?? stone, { top: slabs });
  for (const s of [-1, 1]) {
    const v = u + s * w * 0.32;
    if (y - t > 1) b.corbel(m, x ? v : sign * face, y - t, x ? sign * face : v, d * 0.6, 0.7, stone, { yaw });
  }
}
/** A knee under a walk pinned to a wall: a peg out of the stone and a strut. The wall faces `yaw`. */
export function knee(m: Mason, x: number, y: number, z: number, out: number, yaw = 0, t = 0.24) {
  m.at(x, y, z, yaw, () => {
    beam(m, [0, -t / 2, -0.2], [0, -t / 2, out], t, t, { ...oak, solid: false });
    beam(m, [0, -out * 0.8, -0.1], [0, -t * 0.8, out * 0.86], t * 0.8, t * 0.8, { ...oak, solid: false });
    turned(m, 0, -out * 0.8 - t, 0, [[0, t * 0.7], [t * 2, t * 0.8]], 6, deco({ ...iron, cell: 99 }));
  });
}
/** A road on arches, h high, from a to b on its surface: one coat, no frills, so that it can be long. */
export function arches(m: Mason, a: P, b: P, w: number, h: number, span: number, coat: Coat) {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]),
    n = Math.max(1, Math.round(long / span)),
    each = long / n;
  m.at(a[0], a[1], a[2], Math.atan2(-(b[2] - a[2]), b[0] - a[0]), () => {
    for (let i = 0; i < n; i++) {
      m.arch(each * (i + 0.5), -h, 0, each, h - 0.5, each * 0.76, h * 0.84, w, coat, 8);
      m.box(each * (i + 0.5), -0.5, 0, each, 0.5, w + 0.5, coat, 'b' + (i ? 'w' : '') + (i < n - 1 ? 'e' : ''), slabs);
    }
  });
}
/** Steps from (x,y0,z) up to y1, going the way `yaw` faces (0 is south). Solid down to `base`. Gives how far they reach. */
export function steps(m: Mason, x: number, y0: number, z: number, w: number, y1: number, yaw: number, o: { run?: number; base?: number; coat?: Coat } = {}) {
  const n = Math.max(1, Math.round((y1 - y0) / 0.36)),
    rise = (y1 - y0) / n,
    run = o.run ?? 0.5;
  m.at(x, 0, z, yaw, () => {
    for (let i = 0; i < n; i++) {
      const top = y0 + rise * (i + 1),
        foot = o.base ?? Math.max(0, top - 1.1);
      m.box(0, foot, (i + 0.5) * run, w, top - foot, run, { ...(o.coat ?? stone), cell: 4 }, o.base === undefined ? '' : 'b', { ...slabs, cell: 4 });
    }
  });
  return n * run;
}
/** Something burning, on a post. Every light down here is somebody's. */
export const light = (m: Mason, r: Kit, x: number, y: number, z: number, h = 3.4, o: Parameters<typeof k.streetlamp>[6] = {}) => k.streetlamp(m, r, x, y, z, h, o);
