/**
 * What every room of the Cards is part of: one reading gallery on the clifftop, half cut into the rock. Its piers stand on an 8 m grid of the
 * WORLD, so that a pier that goes through a ceiling comes up through the next floor in the same place: every room asks the same question here.
 *
 *   side       a wall with its doorways, piers on the grid, and windows with bars; shelves between the piers where there is room for them
 *   shell      four of them, a floor and a lid
 *   lid        beams on the grid overhead, and boards
 *   deck       a gallery floor: 0.5 m of boards on joists, brackets to a wall or a rail where one could fall
 *   climb      a stair of card from point to point, solid to the ground or (`slim`) on a string of its own
 *   arc        a piece of a ring, for the round rooms: floor, stair or wall
 *   board      the card on the wall that a room runs by: read it, or, since the Reader has stopped, strike it
 *   hung       a card as big as a door, or a house, hanging from something
 */
import type { Coat, Kit, Mason, P } from '../../kits/line';
import { beam, chance, deco, dist, mix, mixP, shade, tau, tube, turned } from '../../kits/line';
import * as b from '../../kits/bearers';
import * as c from '../../kits/common';
import * as g from '../../kits/ground';
import * as k from '../../kits/cards';
import type { Card } from './pattern';

export { b, c, g, k };
export type { Coat, Kit, Mason, P };
export { beam, chance, deco, dist, mix, mixP, shade, tau, tube, turned };

/** The Reader has stopped: nothing runs by itself any more. */
export const after = (r: Kit) => r.flag('#reader');

export const oak: Coat = { ...k.bears.wood, cell: 5 };
export const iron: Coat = { tex: 'iron', tint: k.hue.iron, solid: 'metal', cell: 5 };
export const stockFloor: Coat = { tex: 'pasteboard', tint: 0xe1dacf, glow: 0.24, cell: 1.2, solid: 'wood' };
export const parquet: Coat = { ...k.floor, cell: 2.5 };
export const panel: Coat = { ...k.wall, cell: 3.5 };
/** What the gallery is cut into. */
export const rock: Coat = { tex: 'gablestone', tint: 0x9c8c78, solid: 'stone', foot: 0.3, cell: 3.5 };
export const paper: Coat = { ...k.card, cell: 2.5 };
export const pages: Coat = { ...k.edge, cell: 3 };
export const books: Coat = { tex: 'shelved', tint: 0xe0ccb0, solid: 'wood', foot: 0, cell: 3.5 };
/** Somebody is meant to stand there: the only pale thing with an edge. */
export const lip: Coat = { tex: 'punched', tint: 0xfff4dc, solid: false, cell: 99 };
export const LAMP = 0xffe2b0;
/** Daylight, or a lamp behind a card. */
export const WHITE = 0xfff3dc;

/* ---------- walls ---------- */

export type Side = 'n' | 's' | 'e' | 'w';
const YAW: Record<Side, number> = { n: 0, s: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 };
export const SIDES: Side[] = ['n', 's', 'e', 'w'];
/** A place of the room, along a wall of it as you see it from inside, left to right. */
export const along = (side: Side, x: number, z = 0) => ({ n: x, s: -x, e: z, w: -z })[side];
/** Work against a wall: x along it, y up, z out into the room from its inner face. */
export function onWall(m: Mason, r: Kit, side: Side, build: () => void, thick = 0.6) {
  const deep = (side === 'n' || side === 's' ? r.d : r.w) / 2 - thick;
  m.at(-Math.sin(YAW[side]) * deep, 0, -Math.cos(YAW[side]) * deep, YAW[side], build);
}
/** The grid the building stands on, as places in this room, at least `edge` in from its box. `axis` 0 for x, 2 for z. */
export function lines(r: Kit, axis: 0 | 2, edge = 1): number[] {
  const at = r.plan.at![axis],
    half = (axis ? r.d : r.w) / 2 - edge,
    out: number[] = [];
  for (let v = Math.ceil((at - half) / 8) * 8; v <= at + half; v += 8) out.push(v - at);
  return out;
}
interface Hole {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
/** What is left of a rectangle once the holes are out of it, as upright strips. */
export function around(x0: number, x1: number, y0: number, y1: number, holes: Hole[], put: (a: number, b: number, lo: number, hi: number) => void) {
  const cuts = [x0, x1];
  for (const h of holes) for (const x of [h.x0, h.x1]) if (x > x0 + 1e-4 && x < x1 - 1e-4) cuts.push(x);
  cuts.sort((p, q) => p - q);
  for (let i = 1; i < cuts.length; i++) {
    const [a, z] = [cuts[i - 1], cuts[i]];
    if (z - a < 1e-4) continue;
    let y = y0;
    for (const h of holes.filter((q) => q.x0 < (a + z) / 2 && q.x1 > (a + z) / 2).sort((p, q) => p.y0 - q.y0)) {
      if (h.y0 > y + 1e-4) put(a, z, y, Math.min(h.y0, y1));
      y = Math.max(y, h.y1);
    }
    if (y < y1 - 1e-4) put(a, z, y, y1);
  }
}
/** `at`: x of the room for a north or south wall, z for the others; its middle. `open`: no bars, somebody has had them out. */
export interface Window {
  at: number;
  y: number;
  w: number;
  h: number;
  open?: boolean;
}
export interface SideOptions {
  coat?: Coat;
  sill?: Coat;
  from?: number;
  to?: number;
  wins?: Window[];
  piers?: boolean;
  /** Shelves between the piers from here to there. */
  shelves?: [lo: number, hi: number];
}
export function side(m: Mason, r: Kit, face: Side, o: SideOptions = {}) {
  const coat = o.coat ?? panel,
    y0 = o.from ?? 0,
    y1 = o.to ?? r.h,
    flat = face === 'n' || face === 's',
    long = (flat ? r.w : r.d) / 2 - 0.6,
    t = 0.6,
    ways: Hole[] = Object.values(r.doors)
      .filter((q) => q.face === face)
      .map((q) => {
        const u = along(face, q.at[0], q.at[2]);
        return { x0: u - q.wide / 2, x1: u + q.wide / 2, y0: q.at[1], y1: q.at[1] + q.high };
      }),
    wins = (o.wins ?? []).map((q) => {
      const u = along(face, q.at, q.at);
      return { ...q, u, x0: u - q.w / 2, x1: u + q.w / 2, y0: q.y, y1: q.y + q.h };
    }),
    trim: Coat = { ...oak, cell: 3 };
  if (wins.length) (r.daylight(), r.outlook());
  onWall(m, r, face, () => {
    around(-long, long, y0, y1, [...ways, ...wins], (a, z, lo, hi) => m.quad([a, lo, 0], [z, lo, 0], [z, hi, 0], [a, hi, 0], coat));
    for (const q of [...ways, ...wins]) {
      const lo = Math.max(q.y0, y0),
        hi = Math.min(q.y1, y1),
        door = !('u' in q),
        s = q.y0 + (door ? 0.012 : 0);
      if (hi <= lo) continue;
      m.quad([q.x0, lo, 0], [q.x0, lo, -t], [q.x0, hi, -t], [q.x0, hi, 0], trim);
      m.quad([q.x1, lo, -t], [q.x1, lo, 0], [q.x1, hi, 0], [q.x1, hi, -t], trim);
      if (q.y1 <= y1 + 1e-4) m.quad([q.x0, q.y1, -t], [q.x1, q.y1, -t], [q.x1, q.y1, 0], [q.x0, q.y1, 0], trim);
      m.quad([q.x0, s, 0], [q.x1, s, 0], [q.x1, s, -t], [q.x0, s, -t], door ? { ...(o.sill ?? parquet), foot: 0 } : trim);
      if (door && q.y0 > 0.4) m.quad([q.x0, q.y0 - 0.3, 0.004], [q.x1, q.y0 - 0.3, 0.004], [q.x1, s, 0.004], [q.x0, s, 0.004], deco(trim));
    }
    for (const q of wins) {
      // Bars, as in any room with something worth taking in it. One can see through and not get through.
      const n = Math.max(2, Math.ceil(q.w / 0.62));
      if (!q.open) {
        for (let i = 1; i < n; i++) m.box(q.x0 + (q.w * i) / n, q.y, -0.34, 0.07, q.h, 0.09, { ...iron, cell: 99 }, 'tb');
        for (let y = 2.4; y < q.h - 0.6; y += 2.4) m.box(q.u, q.y + y, -0.34, q.w, 0.09, 0.07, deco(iron), 'ew');
      }
      // A small hero fits between two bars, and there is nothing behind them.
      m.clip(q.u, q.y, -0.34, q.w, q.h, 0.1, 'metal');
      m.box(q.u, q.y - 0.32, 0.25, q.w + 0.5, 0.3, 0.5, trim, 'n', lip);
      for (const s of [-1, 1]) m.box(q.u + s * (q.w / 2 + 0.14), q.y, 0.05, 0.28, q.h, 0.16, deco(trim), 'nb');
      m.box(q.u, q.y + q.h, 0.07, q.w + 0.8, 0.34, 0.2, deco(trim), 'n');
    }
    for (const q of ways) {
      if (q.y0 < y0 - 0.1 || q.y1 > y1) continue;
      for (const s of [-1, 1]) m.box((q.x0 + q.x1) / 2 + s * ((q.x1 - q.x0) / 2 + 0.17), q.y0, 0.09, 0.34, q.y1 - q.y0, 0.18, deco(trim), 'nb');
      m.box((q.x0 + q.x1) / 2, q.y1, 0.12, q.x1 - q.x0 + 1, 0.4, 0.24, deco(trim), 'n');
    }
    if (o.piers === false) return;
    const taken = [...ways, ...wins].map((q) => ({ ...q, x0: q.x0 - 0.5, x1: q.x1 + 0.5, y0: q.y0 - 0.4, y1: q.y1 + 0.5 })),
      grid = lines(r, flat ? 0 : 2).map((v) => along(face, v, v)).sort((p, q) => p - q);
    for (const x of grid)
      around(x - 0.45, x + 0.45, y0, y1, taken, (a, z, lo, hi) => {
        if (z - a < 0.85 || hi - lo < 1) return;
        m.box(x, lo, 0.2, 0.9, hi - lo, 0.4, { ...k.wood, cell: 5 }, 'tbn');
        m.box(x, hi - 0.4, 0.24, 1.2, 0.4, 0.48, deco(trim), 'n');
      });
    if (!o.shelves) return;
    const [lo, hi] = o.shelves,
      edges = [-long, ...grid, long];
    for (let i = 1; i < edges.length; i++) {
      const [a, z] = [edges[i - 1] + 0.55, edges[i] - 0.55];
      if (z - a < 1.4) continue;
      around(a, z, lo, hi, taken, (p, q, d, u) => q - p > 1.2 && u - d > 1.2 && case_(m, (p + q) / 2, d, q - p, u - d));
    }
  });
}
/** A bookcase against a wall, cheap: a painted face behind real uprights. */
function case_(m: Mason, x: number, y: number, w: number, h: number) {
  m.box(x, y, 0.2, w - 0.02, h, 0.4, books, 'nbew', oak);
  for (const s of [-1, 1]) m.box(x + s * (w / 2 - 0.06), y, 0.24, 0.12, h - 0.02, 0.52, deco(oak), 'nbt');
  m.box(x, y, 0.27, w - 0.04, 0.24, 0.58, deco(oak), 'nb');
}
export interface ShellOptions extends SideOptions {
  floor?: Coat | false;
  lid?: boolean;
  north?: SideOptions;
  south?: SideOptions;
  east?: SideOptions;
  west?: SideOptions;
}
export function shell(m: Mason, r: Kit, o: ShellOptions = {}) {
  if (o.floor !== false) r.floor(o.floor ?? parquet);
  for (const [f, own] of [['n', o.north], ['s', o.south], ['e', o.east], ['w', o.west]] as const) side(m, r, f, { coat: o.coat, from: o.from, to: o.to, piers: o.piers, sill: o.sill, shelves: o.shelves, ...own });
  if (o.lid !== false && !r.plan.open) lid(m, r);
}
export function lid(m: Mason, r: Kit, y = r.h - 0.6) {
  r.ceiling({ ...k.wood, cell: 6 }, { y });
  // Beams the short way, on the piers.
  const x = r.w > r.d;
  for (const v of lines(r, x ? 0 : 2)) {
    const [w, d] = x ? [0.8, r.d - 1.3] : [r.w - 1.3, 0.8];
    m.box(x ? v : 0, y - 0.8, x ? 0 : v, w, 0.8, d, { ...oak, solid: false }, 't');
  }
}

/* ---------- floors and stairs ---------- */

/** Top at y, from (x0,z0) to (x1,z1). `rail`: sides with one. `wall`: sides that are borne by a wall, and get brackets. */
/**
 * A loose sheet, lying on whatever is at y 0: a short shadow to one side of it, the same side for all of them if told how it is turned (`yaw`), and corners that have lifted off, each with its own shadow beneath and the
 * back of the paper to see. Corners: 0 front left, 1 front right, 2 back right, 3 back left. Nothing one could stumble over.
 */
export function leaf(m: Mason, w: number, d: number, coat: Coat, o: { up?: number[]; turn?: number; wide?: number; dark?: number; floor?: number; back?: Coat; y?: number; yaw?: number } = {}) {
  const face: Coat = { ...coat, solid: false, cell: 99 }, y = o.y ?? 0.006, wide = o.wide ?? 0.14, s = o.turn ?? 0.4,
    shade: Coat = { ...face, tint: 0xffffff }, dark = o.dark ?? 0x8c9cc4, floor = o.floor ?? 0xd7e4ff, g = coat.glow ?? 0.3,
    corner = ([[-1, 1], [1, 1], [1, -1], [-1, -1]] as const).map(([i, j]): P => [(i * w) / 2, y, (j * d) / 2]),
    [fx, fz] = [-0.7 * Math.cos(o.yaw ?? 0) - 0.7 * Math.sin(o.yaw ?? 0), -0.7 * Math.sin(o.yaw ?? 0) + 0.7 * Math.cos(o.yaw ?? 0)],
    out = (p: P): P => [p[0] + (Math.sign(p[0]) * 0.2 + fx) * wide, y - 0.003, p[2] + (Math.sign(p[2]) * 0.2 + fz) * wide],
    to = (p: P, q: P, by: number): P => mixP(p, q, by / dist(p, q)),
    pts: P[] = [];
  for (let i = 0; i < 4; i++) {
    const [p, next, last] = [corner[i], corner[(i + 1) % 4], corner[(i + 3) % 4]], [a, b] = [[p[0], y - 0.003, p[2]] as P, [next[0], y - 0.003, next[2]] as P];
    m.quad(out(p), out(next), b, a, shade, undefined, { tint: [floor, floor, dark, dark], glow: [g * 0.8, g * 0.8, g * 0.4, g * 0.4] });
    if (!o.up?.includes(i)) { pts.push(p); continue; }
    const [u, v] = [to(p, last, s), to(p, next, s * 0.8)], over = (k: number, h: number): P => [mix(p[0], u[0] + v[0] - p[0], k), y + h, mix(p[2], u[2] + v[2] - p[2], k)];
    pts.push(u, v);
    m.quad(u, v, over(1, 0.003), over(1, 0.003), { ...shade, tint: dark, glow: g * 0.5 });
    // Bent over, not creased: it goes up first and then in.
    const tip = over(0.78, s * 0.24);
    m.quad(u, v, tip, tip, { ...(o.back ?? face), solid: false, cell: 99, double: o.back?.double ?? true });
  }
  m.poly(pts, face);
}
/** Sheets pasted across a worn way. The old holes along the margin
 * have been stopped up with pulp. One corner comes away from the paste. */
export function looseCard(m: Mason, x: number, y: number, z: number, yaw: number, w: number, d: number, turn = 0.52) {
  m.at(x, y, z, yaw, () => {
    leaf(m, w, d, { ...stockFloor, tint: 0xfff0d1, glow: 0.36 }, {
      up: [0], turn, y: 0.013, wide: 0.12, yaw, dark: 0x715144, floor: 0xcab596,
      back: { tex: 'plain', tint: 0xfbd09c, glow: 0.55, double: false },
    });
    for (let i = 0; i < Math.floor(d / 0.42) - 1; i++) {
      const u = w / 2 - 0.21, v = -d / 2 + 0.36 + 0.42 * i;
      m.poly(Array.from({ length: 8 }, (_, j): P => [u + Math.sin(j * tau / 8) * 0.094, 0.018, v + Math.cos(j * tau / 8) * 0.094]),
        { tex: 'plain', tint: i % 3 ? 0xcba880 : 0x815742, glow: 0.24, solid: false, cell: 99 });
    }
  });
}

/** Keep the fibres and the joints under the buff stripe worn by feet. */
export function wear(m: Mason, x: number, y: number, z: number, yaw: number, length: number, width = 1, edgeTint = stockFloor.tint!) {
  const n = Math.ceil(length / 1.7);
  const p = (i: number, side: number): P => {
    const t = length * (i / n - 0.5), s = width * side * (1 + 0.12 * Math.sin(i * 2.7 + side)) + 0.12 * Math.sin(i + x);
    return [x + t * Math.sin(yaw) + s * Math.cos(yaw), y + 0.007, z + t * Math.cos(yaw) - s * Math.sin(yaw)];
  };
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const a = Math.max(s, 0), b = Math.min(s, 0), buff = 0xdeb180, pale = edgeTint;
    const colour = (i: number, edge: number) => edge || !i || i === n ? pale : buff;
    m.quad(p(i, a), p(i, b), p(i + 1, b), p(i + 1, a), { ...stockFloor, solid: false, cell: 99 }, undefined,
      { tint: [colour(i, a), colour(i, b), colour(i + 1, b), colour(i + 1, a)] });
  }
}

/** `open`: sides where the boards go on into another deck, with no pale edge. */
export function deck(m: Mason, x0: number, z0: number, x1: number, z1: number, y: number, o: { rail?: string; wall?: string; open?: string; thick?: number; top?: Coat } = {}) {
  const [x, z, w, d, t] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, o.thick ?? 0.5];
  m.box(x, y - t, z, w, t, d, { ...oak, foot: 0, cell: 3 }, '', o.top ?? parquet);
  // A pale worn edge, laid on.
  for (const s of 'nsew') {
    if (o.wall?.includes(s) || o.open?.includes(s) || o.rail === '-') continue;
    const [px, pz, pw, pd] = s === 'n' ? [x, z0 + 0.06, w, 0.12] : s === 's' ? [x, z1 - 0.06, w, 0.12] : s === 'w' ? [x0 + 0.06, z, 0.12, d] : [x1 - 0.06, z, 0.12, d];
    m.box(px, y, pz, pw, 0.014, pd, lip, 'b');
  }
  for (const s of (o.rail ?? '').replace('-', '')) rail(m, s === 'n' ? [x0, y, z0 + 0.12] : s === 's' ? [x0, y, z1 - 0.12] : s === 'w' ? [x0 + 0.12, y, z0] : [x1 - 0.12, y, z0], s === 'n' ? [x1, y, z0 + 0.12] : s === 's' ? [x1, y, z1 - 0.12] : s === 'w' ? [x0 + 0.12, y, z1] : [x1 - 0.12, y, z1]);
  for (const s of o.wall ?? '') {
    const flat = s === 'n' || s === 's',
      long = flat ? w : d,
      out = Math.min(2.4, (flat ? d : w) * 0.8),
      n = Math.max(1, Math.round(long / 4)),
      yaw = YAW[s as Side];
    for (let i = 0; i <= n; i++) {
      const u = Math.min(long - 0.2, Math.max(0.2, (long * i) / n));
      m.at(flat ? x0 + u : s === 'w' ? x0 : x1, y - t, flat ? (s === 'n' ? z0 : z1) : z0 + u, yaw, () => beam(m, [0, -out * 0.9, 0.05], [0, -0.06, out], 0.2, 0.24, deco(oak)));
    }
  }
}
/** Where two rails meet: a post both of them end in. */
export function newel(m: Mason, x: number, y: number, z: number, h = 1.14, coat: Coat = oak) {
  m.box(x, y, z, 0.3, 0.12, 0.3, deco(coat), 'b');
  m.box(x, y + 0.12, z, 0.2, h - 0.12, 0.2, deco(coat), 'b');
  m.box(x, y + h, z, 0.28, 0.07, 0.28, deco(coat));
}
export function rail(m: Mason, p: P, q: P) {
  const l = dist(p, q);
  if (l < 0.6) return;
  const n = Math.max(1, Math.round(l / 1.6)),
    yaw = Math.atan2(-(q[2] - p[2]), q[0] - p[0]);
  for (let i = 0; i <= n; i++) {
    const [x, y, z] = mixP(p, q, Math.min(1 - 0.07 / l, Math.max(0.07 / l, i / n)));
    m.bar([x, y, z], [x, y + 1, z], 0.045, deco(iron), 4);
  }
  for (const h of [0.5, 1]) m.bar([p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], h === 1 ? 0.06 : 0.03, deco(h === 1 ? oak : iron), 4);
  const [x, y, z] = mixP(p, q, 0.5);
  m.at(x, y, z, yaw, () => m.clip(0, 0, 0, l, 1, 0.1, 'metal'));
}
/** A stair of card from the middle of its foot to the middle of its head. `slim`: 0.5 m thick, on a string; otherwise solid to where it began. */
export function climb(m: Mason, p: P, q: P, w: number, o: { slim?: boolean; tint?: number; top?: Coat; cell?: number } = {}) {
  const [dx, dy, dz] = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
    run = Math.hypot(dx, dz),
    n = Math.max(1, Math.ceil(dy / 0.36)),
    r = chance(m, ...p, 11);
  m.at(p[0], p[1], p[2], Math.atan2(-dx, -dz), () => {
    for (let i = 0; i < n; i++) {
      const h = (dy * (i + 1)) / n,
        d = run / n,
        y0 = o.slim ? Math.max(0, h - 0.62) : 0;
      m.box(0, y0, -d * (i + 0.5), w, h - y0, d + (o.slim ? 0.04 : 0), { ...pages, cell: o.cell ?? pages.cell, foot: 0.15, tint: shade(o.tint ?? k.hue.edge, 0.84 + r() * 0.26) }, o.slim ? '' : 'bn', o.top ?? paper);
      if (!o.top) m.box(0, h, -d * i - 0.05, w * 0.94, 0.012, 0.1, lip, 'b');
    }
    if (o.slim) for (const s of [-1, 1]) beam(m, [s * (w / 2 + 0.08), -0.1, 0], [s * (w / 2 + 0.08), dy - 0.1, -run], 0.14, 0.7, deco(oak));
  });
}
/* ---------- round things ---------- */

/** A point of a circle: angle 0 is south, a quarter is east. */
export const at = (a: number, R: number, y = 0): P => [Math.sin(a) * R, y, Math.cos(a) * R];
/** A wedge between two radii and two angles, a < z, from y0 to y1. */
export function arc(m: Mason, a: number, z: number, r0: number, r1: number, y0: number, y1: number, coat: Coat, top?: Coat) {
  const p = ([x, , y]: P): [number, number] => [x, y];
  m.prism([p(at(a, r0)), p(at(a, r1)), p(at(z, r1)), p(at(z, r0))], y0, y1, coat, top);
}
/** A gallery round the inside of a drum, between angles. */
export function ringDeck(m: Mason, a: number, z: number, r0: number, r1: number, y: number, o: { rail?: boolean; thick?: number; top?: Coat; open?: [number, number][] } = {}) {
  const n = Math.max(1, Math.round((z - a) / 0.26));
  for (let i = 0; i < n; i++) {
    const [p, q] = [mix(a, z, i / n), mix(a, z, (i + 1) / n)];
    arc(m, p, q, r0, r1, y - (o.thick ?? 0.5), y, { ...oak, foot: 0, cell: 3 }, o.top ?? parquet);
    if ((o.rail ?? true) && !o.open?.some(([u, v]) => u < q && v > p)) rail(m, at(p, r0 + 0.1, y), at(q, r0 + 0.1, y));
    if (i % 2 === 0) beam(m, at(p, r1 - 0.05, y - 2.4), at(p, r0 + 0.4, y - 0.55), 0.2, 0.26, deco(oak));
  }
}
/** Steps round a drum, from angle a at y0 to angle z at y1. */
export function ringStair(m: Mason, a: number, z: number, r0: number, r1: number, y0: number, y1: number, o: { solid?: number } = {}) {
  const n = Math.ceil(Math.abs(y1 - y0) / 0.36);
  for (let i = 0; i < n; i++) {
    const [p, q] = [mix(a, z, i / n), mix(a, z, (i + 1) / n)],
      y = mix(y0, y1, (i + 1) / n);
    arc(m, Math.min(p, q), Math.max(p, q), r0, r1, o.solid ?? y - 0.6, y, { ...pages, foot: 0.1, tint: shade(k.hue.edge, 0.86 + 0.2 * ((i * 7) % 5) / 5) }, paper);
  }
}

export interface Gap {
  a0: number;
  a1: number;
  y0: number;
  y1: number;
}
/** A round wall inside a square room, seen from inside, with gaps in it. */
export function drum(m: Mason, R: number, y0: number, y1: number, coat: (a: number, y: number) => Coat, gaps: Gap[], o: { each?: number; from?: number } = {}) {
  const from = o.from ?? 0,
    holes = gaps.flatMap((q) => [-tau, 0, tau].map((s) => ({ x0: q.a0 + s, x1: q.a1 + s, y0: q.y0, y1: q.y1 }))),
    n = Math.round(tau / (o.each ?? 0.262));
  for (let i = 0; i < n; i++)
    around(from + (tau * i) / n, from + (tau * (i + 1)) / n, y0, y1, holes, (a, z, lo, hi) => {
      // Left to right seen from inside is the way the angle falls.
      const [p, q] = [at(z, R), at(a, R)],
        l = dist(p, q),
        c = coat((a + z) / 2, (lo + hi) / 2);
      m.quad([p[0], lo, p[2]], [q[0], lo, q[2]], [q[0], hi, q[2]], [p[0], hi, p[2]], c, c.uv ? undefined : [[(z * R) / 3, lo / 3], [(z * R) / 3 - l / 3, lo / 3], [(z * R) / 3 - l / 3, hi / 3], [(z * R) / 3, hi / 3]].map(([u, v]): [number, number] => [-u, v]));
    });
}
/** From a round wall to a door in the square one behind it: floor, sides and a lid. Says where the round one has to be left open. */
export function porch(m: Mason, r: Kit, door: string | { face: Side; at: P }, R: number, o: { half?: number; high?: number; floor?: boolean; coat?: Coat; sill?: Coat; y?: number } = {}): Gap {
  const q = typeof door === 'string' ? r.doors[door] : door,
    ns = q.face === 'n' || q.face === 's',
    s = q.face === 's' || q.face === 'e' ? 1 : -1,
    u = ns ? q.at[0] : q.at[2],
    y = o.y ?? q.at[1],
    half = o.half ?? 1.9,
    high = o.high ?? 4,
    end = (ns ? r.d : r.w) / 2 - 0.6,
    coat = o.coat ?? panel,
    from = (v: number) => Math.sqrt(Math.max(0, R * R - v * v)),
    pt = (v: number, deep: number, h: number): P => (ns ? [v, h, s * deep] : [s * deep, h, v]),
    [lo, hi] = [u - half, u + half],
    // Inwards from either side, whichever way the door looks.
    flip = ns ? s < 0 : s > 0,
    face = (a: P, b: P, c: P, d: P, k: Coat) => (flip ? m.quad(b, a, d, c, k) : m.quad(a, b, c, d, k));
  face(pt(lo, end, y), pt(lo, from(lo), y), pt(lo, from(lo), y + high), pt(lo, end, y + high), coat);
  face(pt(hi, from(hi), y), pt(hi, end, y), pt(hi, end, y + high), pt(hi, from(hi), y + high), coat);
  face(pt(lo, end, y + high), pt(lo, from(lo), y + high), pt(hi, from(hi), y + high), pt(hi, end, y + high), { ...oak, foot: 0 });
  if (o.floor !== false && y > 0.05) face(pt(lo, from(lo), y - 0.012), pt(lo, end, y - 0.012), pt(hi, end, y - 0.012), pt(hi, from(hi), y - 0.012), o.sill ?? parquet);
  const [a, b] = [pt(lo, from(lo), 0), pt(hi, from(hi), 0)].map((p) => Math.atan2(p[0], p[2]));
  let [a0, a1] = a < b ? [a, b] : [b, a];
  if (a1 - a0 > Math.PI) [a0, a1] = [a1, a0 + tau];
  return { a0, a1, y0: y, y1: y + high };
}

/* ---------- cards ---------- */

/**
 * The card a room runs by, on a wall: middle of its foot at (x,y,z), facing `yaw`. Its holes are the ones in pattern.ts, with a lamp behind them;
 * `live` draws the bar of light that goes along it (moving.ts). Leaves the mark 'board:<id>' in the middle of it.
 */
export function board(m: Mason, r: Kit, card: Card, x: number, y: number, z: number, yaw: number, w: number, o: { h?: number } = {}) {
  const n = card.rows.length,
    h = o.h ?? Math.min(w * 0.62, n * (w / 8) * 0.8 + 0.8);
  m.at(x, y, z, yaw, () => {
    m.box(0, 0, 0.06, w, h, 0.12, { ...paper, solid: 'wood', cell: 99, tint: 0xcdb998 }, 'n', pages);
    for (const s of [-1, 1]) m.box(s * (w / 2 + 0.12), -0.2, 0.1, 0.24, h + 0.4, 0.3, { ...oak }, 'n');
    for (const q of [-0.24, h]) m.box(0, q, 0.1, w + 0.5, 0.24, 0.32, { ...oak }, 'n');
    const [sx, sy] = [w / 8, (h - 0.5) / n];
    card.rows.forEach((row, i) =>
      [...row].forEach((v, j) => {
        const [px, py] = [-w / 2 + sx * (j + 0.5), h - 0.25 - sy * (i + 0.5)],
          q = Math.min(sx, sy) * 0.3;
        m.poly(Array.from({ length: 8 }, (_, a): P => [px + Math.cos((a * tau) / 8) * q, py + Math.sin((a * tau) / 8) * q, 0.13]), v === 'x' ? { tex: 'plain', tint: WHITE, glow: 1, solid: false, cell: 99 } : { tex: 'plain', tint: 0x6a5844, solid: false, cell: 99 });
      }),
    );
    r.mark('board:' + card.id, 0, h / 2, 0.2);
    m.lamp(0, h * 0.5, 2.4, WHITE, 8 + w, 1.3);
    r.halo(0, h * 0.5, 0.6, WHITE, w * 0.7, 0.24, 0.02);
  });
  return h;
}
/** A card hanging by its top edge, middle of that edge at (x,y,z); it faces `yaw`. Thick enough to walk along on top. */
export function hung(m: Mason, x: number, y: number, z: number, w: number, h: number, yaw: number, o: { holes?: boolean; thick?: number; tint?: number; solid?: Coat['solid'] } = {}) {
  const t = o.thick ?? 0.3,
    face: Coat = { tex: o.holes ? 'punchhole' : 'punched', tint: o.tint ?? k.hue.card, solid: o.solid ?? 'wood', cell: 3.5, double: o.holes };
  m.at(x, y - h, z, yaw, () => {
    if (o.holes) (m.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], face), m.clip(0, 0, 0, w, h, t, 'wood'));
    else m.box(0, 0, 0, w, h, t, face, 'ewtb');
    for (const s of [-1, 1]) m.box(s * (w / 2 - 0.06), 0, 0, 0.12, h, t + 0.06, deco(pages), 'tb');
    for (const q of [0.01, h - 0.17]) m.box(0, q, 0, w - 0.03, 0.16, t + 0.08, deco(pages));
  });
}
/** Hold one leaf by four brass spring clips. Its free edge bows towards
 * the reader. The same punch cuts the paper and lights the floor. */
export function proof(m: Mason, rows: string[], step: number, bottom: number, run: number, skew: number, floor = 0.026) {
  const clip: Coat = { tex: 'brass', tint: 0xffbf63, glow: 0.54, solid: false, cell: 99 };
  const light: Coat = { tex: 'plain', tint: 0xffefbb, glow: 1.3, solid: false, cell: 99 };
  const face: Coat = { tex: 'rag', tint: 0xffe4ad, glow: 0.31, solid: false, cell: 99 };
  const w = rows[0].length * step, h = rows.length * step, margin = 0.135, depth = 0.071;
  const sheet = (x: number, y: number, z = 0): P => [x, y, z + 0.056 * Math.sin((x / w + 0.5) * Math.PI) + 0.081 * (1 - (y - bottom) / h) ** 2];
  const lip = { ...face, tint: 0xbb7544 };
  for (const s of [-1, 1]) {
    const a = s * w / 2, b = a + s * margin;
    const l = Math.min(a, b), r = Math.max(a, b);
    m.quad(sheet(l, bottom), sheet(r, bottom), sheet(r, bottom + h), sheet(l, bottom + h), face);
    const outer = s > 0 ? 0 : -depth, inner = -depth - outer;
    m.quad(sheet(b, bottom, outer), sheet(b, bottom, inner), sheet(b, bottom + h, inner), sheet(b, bottom + h, outer), lip);
    const lo = s < 0 ? bottom - margin : bottom + h;
    for (let i = 0; i < 8; i++) {
      const l = (i / 8 - 0.5) * (w + margin * 2), r = l + (w + 2 * margin) / 8;
      m.quad(sheet(l, lo), sheet(r, lo), sheet(r, lo + margin), sheet(l, lo + margin), face);
      const edge = s < 0 ? lo : lo + margin;
      m.quad(sheet(l, edge, outer), sheet(r, edge, outer), sheet(r, edge, inner), sheet(l, edge, inner), lip);
    }
    for (const x of [-w * 0.38, w * 0.38]) {
      const y = s < 0 ? bottom - 0.24 : bottom + h - 0.06;
      m.box(x, y, 0.074, 0.18, 0.3, 0.17, clip);
      m.box(x, s < 0 ? y : y + 0.215, -0.1, 0.18, 0.085, 0.29, clip);
      m.bar([x - 0.138, y + 0.15, 0.17], [x + 0.138, y + 0.15, 0.17], 0.047, clip, 8);
    }
  }
  const n = step < 0.4 ? 8 : 12;
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    const x = (i + 0.5) * step - w / 2, y = bottom + h - (j + 0.5) * step, d = step / 2;
    if (ch !== 'x') {
      m.quad(sheet(x - d, y - d), sheet(x + d, y - d), sheet(x + d, y + d), sheet(x - d, y + d), face);
      return;
    }
    const rim: P[] = [], sun: P[] = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n + 0.125) * tau, u = Math.cos(a), v = Math.sin(a), r = step * 0.32;
      rim.push(sheet(x + u * r, y + v * r, -depth));
      sun.push([x + skew * y + u * r * 0.93, floor, y * run - v * r * run * 0.88]);
    }
    m.poly(rim, { ...light, glow: 1.24 - j * 0.035 });
    m.poly(sun, { ...light, glow: 1.18 - (rows.length - j) * 0.06 });
    const edge = (k: number, square: boolean): P => {
      const [a, b] = rim[k], f = square ? step * 0.5 / Math.max(Math.abs(a - x), Math.abs(b - y)) : 1;
      return sheet(x + (a - x) * f, y + (b - y) * f);
    };
    for (let k = 0; k < n; k++) {
      const q = (k + 1) % n;
      m.quad(edge(k, true), edge(q, true), edge(q, false), edge(k, false), face);
      const graze = 0.49 - 0.34 * Math.sin(tau * (k + 1.5) / n);
      m.quad(edge(k, false), edge(q, false), rim[q], rim[k], { ...lip, glow: graze });
    }
  }));
}
/** Lamps in the way they hang everywhere here: white glass, on a brass arm or a cord. */
export const glow = (m: Mason, r: Kit, x: number, y: number, z: number, reach = 12, power = 1, color = LAMP) => {
  c.lamp(m, r, x, y, z, { kind: 'hang', drop: 1.6, color, reach, power });
};
/** Light that has come through a card, lying on a floor: `x`,`z` its near edge, `long` how far it reaches along `yaw`, wider and further apart as it goes. */
export function spill(m: Mason, x: number, y: number, z: number, w: number, long: number, yaw: number, o: { power?: number; wide?: number } = {}) {
  const e = (w * (o.wide ?? 1.25)) / 2;
  m.at(x, y + 0.022, z, yaw, () =>
    m.quad([-e, 0, long], [e, 0, long], [w / 2, 0, 0], [-w / 2, 0, 0], { tex: 'dotlight', tint: k.hue.white, glow: o.power ?? 0.8, solid: false, cell: 99 }, [[0, 0], [w / 3, 0], [w / 3, long / 3.6], [0, long / 3.6]]),
  );
}
/** Holes with a lamp behind them, written round a wall: `rows` of a card, `each` metres apart, over and over from `from` to `to`. */
export function written(m: Mason, rows: string[], at: (u: number) => [x: number, z: number, yaw: number], from: number, to: number, y: number, each: [across: number, up: number], size: [number, number] = [0.34, 0.5]) {
  const n = Math.round((to - from) / each[0]);
  for (let i = 0; i < n; i++)
    rows.forEach((row, j) => {
      if (row[i % row.length] !== 'x') return;
      const [x, z, yaw] = at(from + (i + 0.5) * each[0]);
      m.at(x, y + j * each[1], z, yaw, () => m.quad([-size[0] / 2, 0, 0], [size[0] / 2, 0, 0], [size[0] / 2, size[1], 0], [-size[0] / 2, size[1], 0], { tex: 'plain', tint: k.hue.white, glow: 1, solid: false, cell: 99 }));
    });
}
