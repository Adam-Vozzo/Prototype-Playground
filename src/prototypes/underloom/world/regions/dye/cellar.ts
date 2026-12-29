/**
 * What every room of the Dyeworks is part of: one brick works, dug into the bank, on one grid of piers, eight metres off the mill's columns and in line
 * with them. A pier that goes through a floor comes out below in the same place, because every room asks the same question here in world metres.
 *
 *   shell      floor, walls, the piers' halves in the walls
 *   piers      the grid, for whatever part of it a room holds
 *   roof       flat groined vaults from pier to pier, with holes for daylight in them
 *   tub        a vat as big as a house, that stands on the cellar's floor. You walk round its foot, or on its rim
 *   steamMain  the boiler's copper main, one line through ten rooms: three painted rings wherever it comes out of a wall
 *   launder    a brick channel in the air, on its own arches, that carries one colour to the mixing floor
 *   shelf      a walkway with a thick edge, on corbels or on a wall of its own; `flight` the same with steps
 */
import * as T from 'three';
import type { Coat, Kit, Mason, P } from '../../kits/line';
import { laid } from '../../../look/paint';
import { beam, chance, deco, dist, drape, mix, mixP, shade, tau, tube, turned } from '../../kits/line';
import * as c from '../../kits/common';
import * as b from '../../kits/bearers';
import * as d from '../../kits/dye';
import type { Dye } from '../../kits/dye';

export { b, c, d };
export type { Coat, Dye, Kit, Mason, P };
export { beam, chance, deco, dist, drape, mix, mixP, shade, tau, tube, turned };

/** Master Murrey has opened the drains: every vat stands six metres lower. */
export const drained = (r: Kit) => r.flag('#dyer');
export const BAY = 16,
  FIRST = 4,
  PIER = 2.4,
  WALL = 0.6;
export type Side = 'n' | 's' | 'e' | 'w';
export const floor: Coat = { ...d.floor, cell: 2.5 },
  dry: Coat = { ...d.dry, cell: 2.5 },
  brick: Coat = { ...d.brick, cell: 3 },
  slab: Coat = { tex: 'slab', tint: 0xa89a90, solid: 'stone', foot: 0 },
  boards: Coat = { tex: 'plank', tint: 0x9c8c7a, solid: 'wood', foot: 0, cell: 3 };

const lines = (at: number, half: number) => {
  const out: number[] = [];
  for (let v = Math.ceil((at - half - FIRST) / BAY) * BAY + FIRST; v <= at + half + 1e-6; v += BAY) out.push(v - at);
  return out;
};
/** Where the grid's piers stand in this room, in its own space. The ones within three metres of a wall belong to the wall. */
export function grid(r: Kit): [number, number][] {
  const [X, , Z] = r.plan.at!;
  return lines(X, r.w / 2 - 3).flatMap((x) => lines(Z, r.d / 2 - 3).map((z): [number, number] => [x, z]));
}
/** Build in a wall's own frame: x along it (left to right seen from inside), z = 0 its inner face, +z into the room. */
export function along(m: Mason, r: Kit, side: Side, build: (half: number) => void) {
  const yaw = { n: 0, s: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 }[side],
    ns = side === 'n' || side === 's',
    deep = (ns ? r.d : r.w) / 2 - WALL;
  m.at(-Math.sin(yaw) * deep, 0, -Math.cos(yaw) * deep, yaw, () => build((ns ? r.w : r.d) / 2 - WALL));
}
export const onWall = (side: Side, x: number, z: number) => (side === 'n' ? x : side === 's' ? -x : side === 'e' ? z : -z);

export interface ShellOptions {
  floor?: Coat | false;
  wall?: Coat;
  /** Sides left out, for a room that builds its own there. */
  open?: string;
  /** How high the piers' halves in the walls go. 0 for none. */
  spring?: number;
  /** What those are of. */
  half?: Coat;
}
/** How high the vaults are over a point of the floor: flat over a pier, then up. */
const vault = (r: Kit, spring: number, crown = r.h - WALL - 0.05) => {
  const f = (a: number) => Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(a) / (1 - PIER / BAY)) ** 2)),
    u = (v: number) => ((((v - FIRST) % BAY) + BAY) % BAY) / (BAY / 2) - 1,
    [X, , Z] = r.plan.at!;
  return (x: number, z: number) => spring + (crown - spring) * Math.max(f(u(x + X)), f(u(z + Z)));
};
export function shell(m: Mason, r: Kit, o: ShellOptions = {}) {
  const wall = o.wall ?? { ...d.wall, cell: 3 };
  if (o.floor !== false) r.floor(o.floor ?? floor);
  for (const s of ['n', 's', 'e', 'w'] as const) {
    if (o.open?.includes(s)) continue;
    r.wall(s, wall, { reveal: dry });
    if (!o.spring) continue;
    const ns = s === 'n' || s === 's',
      [X, , Z] = r.plan.at!;
    along(m, r, s, (half) => {
      for (const v of lines(ns ? X : Z, half - 1)) {
        const u = onWall(s, v, v),
          near = Object.values(r.doors).filter((q) => q.face === s && Math.abs(onWall(s, q.at[0], q.at[2]) - u) < q.wide / 2 + PIER / 2 + 0.25);
        let y = 0;
        for (const q of near.sort((p, q) => p.at[1] - q.at[1])) {
          if (q.at[1] - 0.6 > y + 1) m.box(u, y, 0.25, PIER - 0.3, q.at[1] - 0.6 - y, 0.5, o.half ?? brick, 'nb');
          y = q.at[1] + q.high + 0.5;
        }
        // Up to the vault it holds: where the wall stands between two rows of piers that passes well over the springing.
        const deep = (ns ? r.d : r.w) / 2 - WALL,
          at = s === 'n' || s === 'w' ? -deep : deep,
          top = o.half ? vault(r, o.spring!)(ns ? v : at, ns ? at : v) : o.spring!;
        if (top > y + 1) m.box(u, y, 0.25, PIER - 0.3, top - y, 0.5, o.half ?? brick, y ? 'n' : 'nb');
      }
    });
  }
}
/** `from` is the floor under a pier, or null for no pier there. */
export function piers(m: Mason, r: Kit, to: number, from: (x: number, z: number) => number | null = () => 0, o: { thick?: number; stain?: Dye; high?: number; coat?: Coat } = {}) {
  const t = o.thick ?? PIER;
  for (const [x, z] of grid(r)) {
    const y = from(x, z);
    if (y !== null) d.pier(m, x, y, z, t, to - y, { stain: o.stain, high: o.high, coat: o.coat });
  }
}
/** Rectangle on the floor plan: x0, x1, z0, z1. */
export type Rect = [number, number, number, number];
const inside = (q: Rect, x: number, z: number) => x > q[0] && x < q[1] && z > q[2] && z < q[3];
/** Vaults over the whole room, springing at `spring`, their crowns at `crown` (default just under the box's lid). `holes` go up to the lid; what is over them is yours. */
export function roof(m: Mason, r: Kit, spring: number, o: { crown?: number; holes?: Rect[]; tint?: number; ribs?: boolean; coat?: Coat; paint?: (x: number, y: number, z: number) => Partial<Coat> } = {}) {
  const [X, , Z] = r.plan.at!,
    lid = r.h - WALL,
    crown = o.crown ?? lid - 0.05,
    x1 = r.w / 2 - WALL,
    z1 = r.d / 2 - WALL,
    holes = o.holes ?? [],
    H = vault(r, spring, crown),
    cuts = (at: number, half: number, more: number[]) => {
      const out = [-half, half, ...more.filter((v) => Math.abs(v) < half)];
      for (let at0 = Math.floor((at - half - FIRST) / BAY) * BAY + FIRST - at; at0 < half; at0 += BAY)
        for (const q of [PIER / 2, 2.6, 4.9, BAY / 2, BAY - 4.9, BAY - 2.6, BAY - PIER / 2]) if (Math.abs(at0 + q) < half && out.every((v) => Math.abs(at0 + q - v) > 0.4)) out.push(at0 + q);
      return out.sort((a, b) => a - b);
    },
    xs = cuts(X, x1, holes.flatMap((q) => [q[0], q[1]])),
    zs = cuts(Z, z1, holes.flatMap((q) => [q[2], q[3]])),
    coat: Coat = { ...brick, tint: o.tint ?? shade(d.hue.brick, 0.84), foot: 0, ...o.coat },
    gone = (i: number, j: number) => i < 0 || j < 0 || i >= xs.length - 1 || j >= zs.length - 1 || holes.some((q) => inside(q, (xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2));
  const size = laid(coat.tex),
    flatX = -X + FIRST,
    flatZ = -Z + FIRST,
    // How long the curve is up to each cut, along a line that goes over the piers.
    long = (at: number[], h: (v: number) => number) => at.reduce<number[]>((out, v, i) => [...out, i ? out[i - 1] + Math.hypot(v - at[i - 1], h(v) - h(at[i - 1])) : 0], []),
    runX = long(xs, (v) => H(v, flatZ)),
    runZ = long(zs, (v) => H(flatX, v));
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < zs.length - 1; j++) {
      const [a, e] = [xs[i], xs[i + 1]],
        [n, s] = [zs[j], zs[j + 1]];
      if (gone(i, j)) {
        // Up the shaft: its four sides, where the vault stops.
        const up = (p: P, q: P) => m.quad([p[0], H(p[0], p[2]), p[2]], [q[0], H(q[0], q[2]), q[2]], [q[0], lid, q[2]], [p[0], lid, p[2]], { ...coat, tint: shade(coat.tint!, 1.25) });
        if (!gone(i - 1, j)) up([a, 0, s], [a, 0, n]);
        if (!gone(i + 1, j)) up([e, 0, n], [e, 0, s]);
        if (!gone(i, j - 1)) up([a, 0, n], [e, 0, n]);
        if (!gone(i, j + 1)) up([e, 0, s], [a, 0, s]);
        continue;
      }
      // The bricks go up the curve as they would go up a wall: as far along it as it is long.
      const sx = Math.abs(H(e, (n + s) / 2) - H(a, (n + s) / 2)) / (e - a),
        sz = Math.abs(H((a + e) / 2, s) - H((a + e) / 2, n)) / (s - n);
      m.quad([a, H(a, n), n], [e, H(e, n), n], [e, H(e, s), s], [a, H(a, s), s], { ...coat, tint: shade(coat.tint!, 0.92 + (((i * 7 + j * 3) % 5) / 5) * 0.16), ...o.paint?.((a + e) / 2, H((a + e) / 2, (n + s) / 2), (n + s) / 2) }, [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([p, q]) => (sx > sz ? [zs[q] / size, runX[p] / size] : [xs[p] / size, runZ[q] / size]) as [number, number]));
    }
  // Ribs across each bay, where the vaults meet.
  if (o.ribs ?? true) for (const cx of lines(X + BAY / 2, r.w / 2 + BAY)) for (const cz of lines(Z + BAY / 2, r.d / 2 + BAY)) for (const s of [1, -1]) {
    const pts: P[] = [];
    for (let k = -8; k <= 8; k++) {
      const x = cx + BAY / 2 + k * (BAY / 16) - BAY / 2,
        z = cz + s * k * (BAY / 16);
      if (Math.abs(x) <= x1 && Math.abs(z) <= z1 && !holes.some((q) => inside([q[0] - 0.4, q[1] + 0.4, q[2] - 0.4, q[3] + 0.4], x, z))) pts.push([x, H(x, z) - 0.02, z]);
      else if (pts.length) break;
    }
    if (pts.length > 2) tube(m, pts, 0.15, deco({ ...coat, tint: shade(coat.tint!, 1.4), cell: 3 }), { n: 5, caps: false });
  }
  return H;
}

/* ---------- ways ---------- */
export interface WayOptions {
  /** What it stands on: goes down to there as a wall. Leave it out and it hangs on corbels or is just thick. */
  foot?: number;
  coat?: Coat;
  top?: Coat;
  thick?: number;
  /** Which edges have a rail, as you go from a to b. */
  rail?: '' | 'l' | 'r' | 'lr';
  /** Which side its wall is on, as you go from a to b: corbels under it. */
  hold?: 'l' | 'r';
  /** What a light from below leaves along the underside of its rails and its edges. */
  edge?: number;
}
/** The frame of a way from a to b: x across it (right is +), z = 0 at a and towards -z. */
const frameOf = (m: Mason, a: P, e: P, build: (run: number, rise: number) => void) => m.at(a[0], a[1], a[2], Math.atan2(a[0] - e[0], a[2] - e[2]), () => build(Math.hypot(e[0] - a[0], e[2] - a[2]), e[1] - a[1]));
/** Two iron rails on posts: stops the hero, costs little. */
export function rail(m: Mason, a: P, e: P, h = 0.95, edge?: number) {
  const n = Math.max(1, Math.round(dist(a, e) / 2.2)),
    up = (p: P, y: number): P => [p[0], p[1] + y, p[2]],
    iron: Coat = { tex: 'iron', tint: 0x6a6460, cell: 6, solid: 'metal' };
  beam(m, up(a, h), up(e, h), 0.09, 0.07, iron, 'ns');
  beam(m, up(a, h * 0.5), up(e, h * 0.5), 0.05, 0.05, iron, 'ns');
  if (edge) for (const [y, w, k] of [[h - 0.065, 0.1, 1], [h * 0.5 - 0.045, 0.06, 0.7], [0.02, 0.07, 0.85]] as const) beam(m, up(a, y), up(e, y), w, 0.035, deco({ tex: 'plain', tint: shade(edge, k), glow: 0.9 }), 'ns');
  for (let i = 0; i <= n; i++) {
    const p = mixP(a, e, i / n);
    m.box(p[0], p[1], p[2], 0.062, h + (i % 3 ? -0.02 : 0.12), 0.055, deco(iron), 'b');
  }
}
const rails = (m: Mason, w: number, run: number, rise: number, which = '', edge?: number) => {
  for (const [n, s] of [['l', -1], ['r', 1]] as const) if (which.includes(n)) rail(m, [s * (w / 2 - 0.1), 0, -0.1], [s * (w / 2 - 0.1), rise, -run + 0.1], 0.95, edge);
};
/** Level, `w` wide, its top's middle running from a to b. */
export function shelf(m: Mason, a: P, e: P, w: number, o: WayOptions = {}) {
  const coat = o.coat ?? brick,
    t = o.foot === undefined ? (o.thick ?? 0.7) : a[1] - o.foot;
  frameOf(m, a, e, (run) => {
    m.box(0, -t, -run / 2, w, t, run, coat, o.foot === undefined ? '' : 'b', o.top ?? { ...slab, cell: 3 });
    if (o.hold && o.foot === undefined) for (let i = 0, n = Math.max(1, Math.round(run / 4)); i < n; i++) b.corbel(m, ((o.hold === 'r' ? 1 : -1) * w) / 2, -t, -((i + 0.5) * run) / n, w * 0.8, 0.9, { ...coat, cell: 99 }, { yaw: o.hold === 'r' ? -Math.PI / 2 : Math.PI / 2 });
    rails(m, w, run, 0, o.rail, o.edge);
  });
}
/** Steps from a (the lower end) to b, `w` wide. */
export function flight(m: Mason, a: P, e: P, w: number, o: WayOptions = {}) {
  const coat = o.coat ?? brick;
  frameOf(m, a, e, (run, rise) => {
    const top = o.top ?? { ...slab, cell: 3 },
      height = rise - 0.012,
      end: Coat = { ...top, solid: false, cell: 99 },
      step = 0.34,
      n = Math.ceil(height / step),
      low = o.foot === undefined ? null : o.foot - a[1],
      t = o.thick ?? 0.7,
      skip = a[1] < t ? (t - a[1]) / height : 0;
    c.stair(m, 0, 0, 0, w, height, run, top, { side: false, step });
    for (const s of [-w / 2, w / 2]) {
      // From the heel of each riser to the next is the top of the string.
      // Give the step its end grain above that line, even against bright steam.
      const heel = (i: number): P => [s, (i * height) / n, (-i * run) / n];
      for (let i = 0; i < n; i++) {
        const p = heel(i),
          q = heel(i + 1);
        m.tri(s > 0 ? p : q, s > 0 ? q : p, [s, q[1], p[2]], end);
      }
      const edge: P[] = [heel(n), heel(0)];
      if (low === null) edge.push([s, height * skip - t, -run * skip], [s, height - t, -run]);
      else {
        if (low < 0) edge.push([s, low, 0]);
        edge.push([s, low, -run]);
      }
      m.poly(s > 0 ? edge : edge.reverse(), { ...coat, foot: 0 });
    }
    if (low === null) m.quad([w / 2, skip * height - t, -run * skip], [-w / 2, skip * height - t, -run * skip], [-w / 2, height - t, -run], [w / 2, height - t, -run], { ...coat, foot: 0 });
    else m.quad([w / 2, low, -run], [-w / 2, low, -run], [-w / 2, height, -run], [w / 2, height, -run], { ...coat, foot: 0 });
    rails(m, w, run, rise, o.rail, o.edge);
  });
}
export type Q = [x: number, z: number];
/** A floor of any outline, out of convex pieces that share whole edges: a side only where there is no neighbour. */
export function deck(m: Mason, y: number, feet: Q[][], o: { coat: Coat; top: Coat; thick?: number }) {
  const t = o.thick ?? 0.7,
    edges = feet.flatMap((f) => f.map((a, i): [Q, Q] => [a, f[(i + 1) % f.length]])),
    same = (a: Q, b: Q) => a[0] === b[0] && a[1] === b[1];
  for (const f of feet) (m.poly(f.map(([x, z]): P => [x, y, z]).reverse(), o.top), m.poly(f.map(([x, z]): P => [x, y - t, z]), o.coat));
  for (const [a, b] of edges) if (!edges.some(([c, e]) => same(a, e) && same(b, c))) m.quad([b[0], y - t, b[1]], [a[0], y - t, a[1]], [a[0], y, a[1]], [b[0], y, b[1]], o.coat);
}
/** A timber from a to b with its grain along it: `beam` lays boards across. `w` across, `h` deep. */
export function spar(m: Mason, a: P, e: P, w: number, h: number, coat: Coat, skip = 'bt') {
  const A = new T.Vector3(...a),
    y = new T.Vector3(...e).sub(A),
    long = y.length(),
    x = new T.Vector3(0, 1, 0).cross(y.normalize());
  if (x.lengthSq() < 1e-4) x.set(1, 0, 0);
  x.normalize();
  m.with(new T.Matrix4().makeBasis(x, y, x.clone().cross(y)).setPosition(A), () => m.box(0, 0, 0, w, long, h, { ...coat, foot: 0 }, skip));
}
/** A rail low enough to see over, along any line, up and down too. `open`: only the upper of its two lines. `newel`: how thick its corner posts are, and then all of them are bolted to the edge of the floor and go down past it. */
export function guard(m: Mason, pts: P[], hard: Coat = { tex: 'iron', solid: 'metal', tint: 0x6a6460, cell: 6 }, o: { thick?: number; open?: boolean; newel?: number } = {}) {
  const { thick = 1, newel } = o,
    post = (x: number, y: number, z: number, h: number, w = 0.07 * thick) => m.box(x, newel ? y - 0.5 : y, z, w, newel ? h + 0.5 : h, w, { ...hard, solid: false }, newel ? '' : 'b');
  pts.forEach(([x, y, z], i) => {
    post(x, y, z, 0.9 + (newel ? 0.06 : 0), newel);
    if (!i) return;
    const [a, c, b] = pts[i - 1],
      n = Math.round(Math.hypot(x - a, z - b) / 2.4);
    for (const [h, w] of [[0.8, 0.09], [0.4, 0.05]].slice(0, o.open ? 1 : 2)) (newel ? spar : beam)(m, [a, c + h, b], [x, y + h, z], w * thick, w * 0.8 * thick, hard, newel ? 'bt' : 'ns');
    for (let k = 1; k < n; k++) post(a + ((x - a) * k) / n, c + ((y - c) * k) / n, b + ((z - b) * k) / n, 0.78);
  });
}
/** Three doors in the mixing floor are painted, and the paint is an instruction. The rest have a stone surround and a lamp. */
export function portal(m: Mason, r: Kit, id: string, o: { lamp?: boolean | number; dye?: Dye; tint?: number } = {}) {
  const q = r.doors[id];
  m.at(q.at[0] + Math.sin(q.yaw) * WALL, q.at[1], q.at[2] + Math.cos(q.yaw) * WALL, q.yaw, () => {
    const coat = deco({ ...slab, tint: o.dye ? d.dyes[o.dye].cloth : (o.tint ?? 0xa0938a) });
    for (const s of [-1, 1]) m.box(s * (q.wide / 2 + 0.24), 0, 0.1, 0.48, q.high + 0.1, 0.24, coat, 'nb');
    m.box(0, q.high + 0.02, 0.12, q.wide + 1.3, 0.5, 0.3, coat, 'n');
    m.box(0, q.high + 0.1, 0.2, 0.5, 0.62, 0.36, { ...coat, tint: shade(coat.tint!, 1.3) }, 'n');
    if (o.lamp ?? true) d.light(m, r, q.wide / 2 + 0.95, q.high - 0.3, 0.05, { kind: 'wall', yaw: 0, reach: typeof o.lamp === 'number' ? o.lamp : 10, power: 1.9 });
  });
}

/* ---------- vats ---------- */
export interface TubOptions {
  /** Its room inside: x0, x1, z0, z1. */
  in: Rect;
  /** Sides that have a wall of their own; the others are the room's. */
  sides: string;
  /** Height of the rim, and of the dye in it while it is full. */
  rim: number;
  level: number;
  dye: Dye;
  thick?: number;
  /** Another stone than the works' brown brick, and another top. */
  coat?: Coat;
  over?: Coat;
  /** Doorway in one of its walls, at floor height, stopped while the vat is full. `at`: along x or z. */
  gate?: { side: Side; at: number; w: number; h: number };
  /** Draw no liquid: the room does it. */
  bare?: boolean;
  lamps?: number;
}
/** Bricks as thick as a pier. Inside, everything under the old level is the colour of what stood in it. */
export function tub(m: Mason, r: Kit, o: TubOptions) {
  const [x0, x1, z0, z1] = o.in,
    t = o.thick ?? PIER,
    { rim, level } = o,
    y = d.dyes[o.dye],
    low = drained(r),
    top: Coat = o.over ?? { ...slab, tint: 0xb0a298, cell: 2.5 },
    skin: Coat = o.coat ?? brick,
    stained: Coat = { ...d.wall, tint: y.stain, cell: 3, foot: 0 },
    has = (s: Side) => o.sides.includes(s);
  for (const s of ['n', 's', 'e', 'w'] as const) {
    if (!has(s)) continue;
    const ns = s === 'n' || s === 's',
      yaw = { n: 0, s: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 }[s],
      // Its inner face, and how far it runs. North and south take the corners.
      face = s === 'n' ? z0 : s === 's' ? z1 : s === 'e' ? x1 : x0,
      [lo, hi] = ns ? [x0 - (has('w') ? t : 0), x1 + (has('e') ? t : 0)] : [z0, z1],
      mid = (lo + hi) / 2,
      long = hi - lo,
      flip = s === 's' || s === 'w' ? -1 : 1;
    m.at(ns ? mid : face, 0, ns ? face : mid, yaw, () => {
      const g = o.gate?.side === s ? o.gate : null,
        u = g ? (g.at - mid) * flip : 0,
        bits: [number, number, number, number][] = g ? [[-long / 2, u - g.w / 2, 0, rim], [u - g.w / 2, u + g.w / 2, g.h, rim], [u + g.w / 2, long / 2, 0, rim]] : [[-long / 2, long / 2, 0, rim]],
        iw = ns ? [x0 - mid, x1 - mid].map((v) => v * flip).sort((a, q) => a - q) : [-long / 2, long / 2];
      for (const [a, e, lo, hi] of bits) {
        if (e - a < 0.1) continue;
        // Outside.
        m.quad([e, lo, -t], [a, lo, -t], [a, hi, -t], [e, hi, -t], { ...skin, foot: lo ? 0 : 0.35 });
        // Inside: stained to the level, clean above.
        const [p, q] = [Math.max(a, iw[0]), Math.min(e, iw[1])];
        if (q > p + 0.05) {
          if (lo < level) m.quad([p, lo, 0], [q, lo, 0], [q, level, 0], [p, level, 0], stained);
          m.quad([p, Math.max(lo, level), 0], [q, Math.max(lo, level), 0], [q, hi, 0], [p, hi, 0], { ...skin, foot: 0 });
        }
      }
      m.quad([-long / 2, rim, 0], [long / 2, rim, 0], [long / 2, rim, -t], [-long / 2, rim, -t], top);
      for (const k of [-1, 1]) if (ns || !(k < 0 ? has(s === 'e' ? 'n' : 's') : has(s === 'e' ? 's' : 'n'))) m.quad(...((k > 0 ? [[long / 2, 0, 0], [long / 2, 0, -t], [long / 2, rim, -t], [long / 2, rim, 0]] : [[-long / 2, 0, -t], [-long / 2, 0, 0], [-long / 2, rim, 0], [-long / 2, rim, -t]]) as [P, P, P, P]), skin);
      if (g) {
        // Its reveal, and the plug while there is one: staves, weeping.
        for (const k of [-1, 1]) m.quad(...((k > 0 ? [[u + g.w / 2, 0, -t], [u + g.w / 2, 0, 0], [u + g.w / 2, g.h, 0], [u + g.w / 2, g.h, -t]] : [[u - g.w / 2, 0, 0], [u - g.w / 2, 0, -t], [u - g.w / 2, g.h, -t], [u - g.w / 2, g.h, 0]]) as [P, P, P, P]), { ...stained });
        m.quad([u - g.w / 2, g.h, -t], [u + g.w / 2, g.h, -t], [u + g.w / 2, g.h, 0], [u - g.w / 2, g.h, 0], stained);
        m.at(u, 0, -t - 0.2, Math.PI, () => d.sluice(m, 0, 0, 0, g.w, g.h, { open: low ? 1 : 0, dye: o.dye }));
      }
    });
  }
  if (o.bare) return;
  const cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    w = x1 - x0,
    e = z1 - z0;
  if (!low) r.water(cx, level, cz, w, e, level, y.liquid, { murk: 0.92, foam: true, dye: o.dye, mirror: y.glow });
  glow(m, r, [x0, x1, z0, z1], low ? 0.6 : level, o.dye, low ? 0.6 : 1, o.lamps);
}
/** The light of a sheet of dye: up into the vaults, down on nothing. */
export function glow(m: Mason, r: Kit, q: Rect, y: number, dye: Dye, power = 1, n?: number) {
  const w = q[1] - q[0],
    e = q[3] - q[2],
    nx = Math.max(1, Math.round(w / (n ?? 14))),
    nz = Math.max(1, Math.round(e / (n ?? 14)));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = q[0] + ((i + 0.5) * w) / nx,
      z = q[2] + ((j + 0.5) * e) / nz;
    m.lamp(x, y + 1.6, z, d.dyes[dye].glow, 8 + Math.min(w, e) * 0.7, 1.7 * power);
    r.halo(x, y + 0.5, z, d.dyes[dye].glow, Math.min(w / nx, e / nz) * 0.9, 0.16 * power, 0.1);
  }
}

/* ---------- the great things ---------- */
type Box = [P, P];
const boxOf = (r: Kit): Box => {
  const [X, Y, Z] = r.plan.at!;
  return [[X - r.w / 2 + 0.05, Y, Z - r.d / 2 + 0.05], [X + r.w / 2 - 0.05, Y + r.h, Z + r.d / 2 - 0.05]];
};
/** The parts of a line in the world that lie in this room, in room space. */
export function clip(r: Kit, line: P[]): P[][] {
  const [lo, hi] = boxOf(r),
    at = r.plan.at!,
    out: P[][] = [];
  let run: P[] = [];
  for (let i = 1; i < line.length; i++) {
    const [a, e] = [line[i - 1], line[i]];
    let t0 = 0,
      t1 = 1;
    for (let k = 0; k < 3; k++) {
      const v = e[k] - a[k];
      if (Math.abs(v) < 1e-9) {
        if (a[k] < lo[k] || a[k] > hi[k]) t1 = -1;
        continue;
      }
      const [p, q] = [(lo[k] - a[k]) / v, (hi[k] - a[k]) / v];
      t0 = Math.max(t0, Math.min(p, q));
      t1 = Math.min(t1, Math.max(p, q));
    }
    const put = (t: number) => mixP(a, e, t).map((v, k) => v - at[k]) as P;
    if (t1 > t0 + 1e-6) {
      if (!run.length || t0 > 0) {
        if (run.length > 1) out.push(run);
        run = [put(t0)];
      }
      run.push(put(t1));
      if (t1 < 1) {
        out.push(run);
        run = [];
      }
    } else if (run.length > 1) {
      out.push(run);
      run = [];
    }
  }
  if (run.length > 1) out.push(run);
  return out;
}
/** Copper, in world metres. From the boiler west under Madder's bed to the wax; and up the lift, along the foot of the wall, to the weld pans and the loft. */
export const MAIN: P[][] = [
  [[188, -172, 12], [186, -170, 16], [176, -170, 19], [149, -170, 19], [148.4, -164, 19], [142, -164, 19], [140, -164, 21], [140, -159, 28], [140, -159, 74], [134, -159, 88], [106, -159, 88]],
  [[188, -172, 12], [190, -173, 2], [200.4, -173, -8], [200.4, -173, -15.6], [200.4, -144.4, -15.6], [196.2, -144.4, -15.6], [196.2, -144.4, -12.6], [196.2, -140, -12.6], [196.4, -140, 12], [188, -140, 12], [146, -140, 12]],
  [[196.4, -140, 11.9], [196.4, -112, 12], [192, -112, 12], [192, -112, 47]],
];
export const R = 0.9;
/** The same line with its corners rounded off. */
type ShortInlet = boolean | 'both' | 'round';
function elbows(pts: P[], q: number, shortInlet: ShortInlet): { line: P[]; ends: [P, P][] } {
  const line: P[] = [pts[0]],
    ends: [P, P][] = [];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, p, e] = [pts[i - 1], pts[i], pts[i + 1]],
      l0 = dist(a, p),
      l1 = dist(p, e),
      // The first bend in the Loft and Kermes comes just inside
      // the wall. In the Lift both ends are short.
      k = Math.min(q, l0 * (shortInlet && i === 1 ? 0.8 : 0.45), l1 * ((shortInlet === 'both' || shortInlet === 'round') && i === pts.length - 2 ? 0.8 : 0.45)),
      s = mixP(p, a, k / l0),
      t = mixP(p, e, k / l1);
    ends.push([s, a], [t, e]);
    // At the tight right angle under Kermes a quadratic folds the
    // pipe back into itself. Keep a constant radius through the turn.
    if (shortInlet === 'round' && i === 1 && k < q) {
      for (let j = 0; j <= 4; j++) {
        const h = j * Math.PI / 8;
        line.push(p.map((v, u) => v + (s[u] - v) * (1 - Math.sin(h)) + (t[u] - v) * (1 - Math.cos(h))) as P);
      }
    } else for (let j = 0; j <= 4; j++) line.push(mixP(mixP(s, p, j / 4), mixP(p, t, j / 4), j / 4));
  }
  line.push(pts[pts.length - 1]);
  return { line, ends };
}
/** Three rings, red over blue over yellow, wherever it comes out of a wall. */
export function steamMain(m: Mason, r: Kit, own: Partial<Coat> = {}, shortInlet: ShortInlet = false) {
  const collar = (p: P, to: P, at: number, long: number, k: number, coat: Coat) => {
    const l = dist(p, to);
    if (l > at + long) tube(m, [mixP(p, to, at / l), mixP(p, to, (at + long) / l)], R * k, deco(coat), { n: 12 });
  };
  for (const part of MAIN) for (const pts of clip(r, part)) {
    const { line, ends } = elbows(pts, 1.5, shortInlet);
    tube(m, line, R, { ...d.copper, cell: 3, foot: 0, ...own }, { n: 12 });
    for (const [p, to] of ends) if (dist(p, to) > 1.6) collar(p, to, 0, 0.24, 1.22, { ...d.copper, ...own, tint: shade(own.tint ?? 0xd8a880, own.tint ? 1.3 : 1) });
    for (const [a, e] of [[pts[0], pts[1]], [pts[pts.length - 1], pts[pts.length - 2]]] as const) {
      if (Math.max(Math.abs(a[0]) - r.w / 2, Math.abs(a[2]) - r.d / 2) < -0.1 || dist(a, e) < 3) continue;
      collar(a, e, 0.5, 0.36, 1.35, { ...d.copper, tint: 0xc09a7a });
      (['red', 'blue', 'yellow'] as const).forEach((k, i) => collar(a, e, 1.3 + i * 0.5, 0.32, 1.05, { tex: 'plaster', tint: d.dyes[k].cloth }));
    }
  }
}
/** Brick trough with one colour in it, through room-space points (the bed of the channel), `w` wide; legs go down to `foot` at every `every` metres, or where `legs` says. */
export function launder(m: Mason, pts: P[], dye: Dye, o: { w?: number; foot?: number; legs?: number[]; every?: number; fall?: number; low?: boolean; coat?: Coat; edge?: Coat; tint?: number } = {}) {
  const w = o.w ?? 1.36,
    y = o.tint ? { ...d.dyes[dye], liquid: o.tint } : d.dyes[dye],
    skin = o.coat ?? brick;
  let run = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, e] = [pts[i - 1], pts[i]],
      l = dist(a, e);
    frameOf(m, a, e, (long, rise) => {
      const tilt: Coat = { ...skin, foot: 0 },
        over = i < pts.length - 1 ? w / 2 + 0.3 : 0;
      beam(m, [0, -0.36, 0], [0, rise - 0.36, -long - over], w + 0.6, 0.7, tilt);
      for (const s of [-1, 1]) beam(m, [s * (w / 2 + 0.16), 0.24, 0], [s * (w / 2 + 0.16), rise + 0.24, -long - over], 0.3, 0.5, o.edge ?? { ...slab, cell: 3 }, '');
      m.quad([-w / 2, 0.12, 0], [w / 2, 0.12, 0], [w / 2, rise + 0.12, -long], [-w / 2, rise + 0.12, -long], { tint: y.liquid, glow: o.low ? 0.25 : o.tint ? 1 : 0.6, solid: false, cell: 3 });
      for (let q = 3; q < long; q += 8) m.lamp(0, 0.9 + (rise * q) / long, -q, y.glow, 7, o.low ? 0.4 : 0.9);
    });
    if (o.foot !== undefined) for (let t = (o.every ?? 8) - (run % (o.every ?? 8)); t < l; t += o.every ?? 8) {
      const p = mixP(a, e, t / l);
      m.box(p[0], o.foot, p[2], w + 0.3, p[1] - 0.7 - o.foot, w + 0.3, { ...skin, cell: 3 }, 'bt');
    }
    run += l;
  }
  if (o.fall !== undefined && !o.low) {
    // Over its end and down.
    const [a, e] = [pts[pts.length - 2], pts[pts.length - 1]],
      l = Math.hypot(e[0] - a[0], e[2] - a[2]),
      ux = (e[0] - a[0]) / l,
      uz = (e[2] - a[2]) / l,
      yaw = Math.atan2(ux, uz);
    m.at(e[0], 0, e[2], yaw, () => {
      const rows: [number, number][] = [[e[1] + 0.12, 0], [e[1] - 0.2, 0.7], [mix(e[1], o.fall!, 0.5), 1.25], [o.fall!, 1.6]];
      for (let k = 1; k < rows.length; k++) m.quad([-w / 2, rows[k][0], rows[k][1]], [w / 2, rows[k][0], rows[k][1]], [w / 2, rows[k - 1][0], rows[k - 1][1]], [-w / 2, rows[k - 1][0], rows[k - 1][1]], { tint: shade(y.liquid, 1.25), glow: o.tint ? 1 : 0.6, solid: false, double: true, cell: 3 });
      m.lamp(0, o.fall! + 1.4, 2, y.glow, 11, 1.3);
    });
  }
}
/** What is over a hole in the vault: the day, with iron across it, and its light down the shaft. `y`: where the sky is. Marks 'shaft' for `live`. */
export function eye(m: Mason, r: Kit, q: Rect, o: { down?: number; power?: number; bars?: boolean; color?: number; n?: number; y?: number } = {}) {
  const [x0, x1, z0, z1] = q,
    x = (x0 + x1) / 2,
    z = (z0 + z1) / 2,
    y = o.y ?? r.h - WALL,
    w = Math.max(x1 - x0, z1 - z0),
    down = o.down ?? y - 1,
    color = o.color ?? 0xffe2b4,
    n = o.n ?? Math.max(1, Math.round(down / 7)),
    rim: Coat = { ...slab, tint: 0xb4a698, cell: 99, solid: 'stone' };
  m.quad([x0, y - 0.02, z0], [x1, y - 0.02, z0], [x1, y - 0.02, z1], [x0, y - 0.02, z1], { tint: color, glow: 1, solid: false, cell: 99 });
  for (const s of [-1, 1]) {
    m.box(x + s * ((x1 - x0) / 2 - 0.13), y - 0.7, z, 0.2, 0.4, z1 - z0 - 0.06, rim);
    m.box(x, y - 0.68, z + s * ((z1 - z0) / 2 - 0.13), x1 - x0 - 0.5, 0.36, 0.2, rim);
  }
  if (o.bars ?? true) for (let u = x0 + 0.9; u < x1 - 0.5; u += 1.1) m.bar([u, y - 0.5, z0 + 0.1], [u, y - 0.5, z1 - 0.1], 0.05, deco({ tex: 'iron', tint: 0x4a4442 }), 4);
  for (let i = 0; i < n; i++) m.lamp(x, y - 1 - ((down - 2) * (i + 0.2)) / n, z, color, w * 1.6 + 8, (o.power ?? 1.8) / Math.sqrt(n));
  r.mark('shaft', x, y, z);
}
/** Clean water from a pipe with a white tile behind it: rinses whatever stands under it. Marks 'tap' for `live`. Its back to a wall facing yaw. */
export function tap(m: Mason, r: Kit, x: number, y: number, z: number, yaw: number) {
  m.at(x, y, z, yaw, () => {
    m.box(0, 0.1, 0.06, 1.9, 2.9, 0.12, { tex: 'plaster', tint: 0xdcd8cc, solid: 'stone', cell: 99 }, 'n');
    d.pipe(m, [[0.5, 3.6, 0.2], [0, 3.3, 0.4], [0, 3.2, 1]], 0.1, { tint: 0xcfc6b4 });
    m.box(0, 0, 0.95, 2, 0.22, 1.7, { ...slab, tint: 0xc8bfb2 }, 'b');
    turned(m, 0, 0.2, 0.95, [[0.03, 0.7]], 12, deco({ tint: 0xa8c4c8, glow: 0.2 }), { cap: deco({ tint: 0xa8c4c8, glow: 0.25 }) });
    m.lamp(0, 2.4, 1.4, 0xe8f0ea, 6, 1);
    r.mark('tap', 0, 0.22, 0.95, 0);
  });
}
