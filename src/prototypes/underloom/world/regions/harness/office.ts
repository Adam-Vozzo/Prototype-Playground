/**
 * What every room of the Harness is part of: one building that hangs. Four strings as thick as trees come down from the trusses and go
 * through floor after floor in the same place, because all of them ask the same question here in world metres.
 *
 *   four       whichever of the Four pass through this room, with felt stuffed round them where they go through floors
 *   side       a wall with its doorways, posts on an 8 m grid of the WORLD, and tall windows with air in them: the sun comes in for real
 *   lid        boards overhead, on beams on the same grid
 *   deck       a floor of boards that hangs: joists, a rim, and strings up to what is over it. Strings can be climbed by anybody
 *   flight     stairs against a wall or on their own, solid underneath or not
 *   porch      what stands round a doorway: posts, a head, a step of felt, a light
 */
import type { Coat, Kit, Mason, P } from '../../kits/line';
import { beam, chance, dist, mixP, shade, tau, tube, turned } from '../../kits/line';
import * as c from '../../kits/common';
import * as k from '../../kits/harness';

export { c, k };
export type { Coat, Kit, Mason, P };
export { beam, chance, dist, mixP, shade, tau, tube, turned };
/** For looks only: one quad a face, and nobody bumps into it, whatever it is made of. */
export const deco = (c: Coat): Coat => ({ cell: 99, ...c, solid: false });

/** It has let go: the rule of silence is over. */
export const after = (r: Kit) => r.flag('#provost');

export const plaster: Coat = { ...k.wall, cell: 3 };
export const boards: Coat = { tex: 'washedoak', tint: 0xd9c5a2, solid: 'wood', cell: 3 };
export const timber: Coat = { ...k.wood, foot: 0, cell: 6 };
export const under: Coat = { tex: 'washedoak', tint: 0xb39b78, solid: 'wood', cell: 4 };
/** Floor plates cast like bells. Nobody crosses them in boots without the whole office knowing. */
export const plate: Coat = { tex: 'bellmetal', tint: 0xcdb98c, solid: 'metal', cell: 2.5 };
export const marble: Coat = { ...k.floor, cell: 2 };

/* ---------- the Four ---------- */

/** Where they hang, in the world: x and z. */
export const FOUR: [x: number, z: number][] = [
  [36, -32],
  [68, -32],
  [68, -58],
  [36, -58],
];
const THICK = 0.85;
const cord: Coat = { tex: 'twist', uv: 2.6, tint: k.hue.string, solid: 'cloth', cell: 4 };
/** A great string from y0 to y1. */
export function trunk(m: Mason, x: number, z: number, y0: number, y1: number, R = THICK) {
  const n = Math.max(1, Math.round((y1 - y0) / 6));
  turned(m, x, y0, z, Array.from({ length: n + 1 }, (_, i): [number, number] => [((y1 - y0) * i) / n, R * (1 + 0.03 * Math.sin(i * 2.1))]), 10, cord, { caps: false });
}
/** Felt packed round something thick that goes through a floor (`up`) or a ceiling. */
export function stuffing(m: Mason, x: number, y: number, z: number, R: number, up = true) {
  const rows: [number, number][] = [[0, R * 1.75], [0.16, R * 1.6], [0.34, R * 1.25], [0.4, R * 0.98]];
  turned(m, x, up ? y : y - 0.4, z, up ? rows : rows.map(([h, q]): [number, number] => [0.4 - h, q]).reverse(), 10, deco({ ...k.felt }), { caps: false });
}
/** `from`, `to`: heights, default floor to ceiling. Returns where they stand in the room's own space. */
export function four(m: Mason, r: Kit, o: { from?: number; to?: number; foot?: boolean } = {}): [number, number][] {
  const [ox, , oz] = r.plan.at!,
    out: [number, number][] = [];
  for (const [X, Z] of FOUR) {
    const x = X - ox,
      z = Z - oz;
    if (Math.abs(x) > r.w / 2 - 1.2 || Math.abs(z) > r.d / 2 - 1.2) continue;
    out.push([x, z]);
    const y0 = o.from ?? 0,
      y1 = o.to ?? r.h - 0.6;
    trunk(m, x, z, y0, y1);
    if (o.foot ?? true) stuffing(m, x, y0, z, THICK);
    stuffing(m, x, y1, z, THICK, false);
    // The eye every heddle string has, in bronze, at the height of somebody much taller than you.
    for (const s of [-1, 1]) turned(m, x, y0 + 5.4 + s * 0.5, z, [[-0.14, THICK * 1.02], [0, THICK * 1.22], [0.14, THICK * 1.02]], 10, deco({ tex: 'bellmetal', tint: k.hue.bell }), { caps: false });
  }
  return out;
}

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
/** The grid the building stands on, as places in this room, at least `edge` in from its box. */
export function lines(r: Kit, axis: 0 | 2, o: { step?: number; off?: number; edge?: number } = {}): number[] {
  const step = o.step ?? 8,
    off = o.off ?? 0,
    at = r.plan.at![axis],
    half = r.plan.size![axis] / 2 - (o.edge ?? 1),
    out: number[] = [];
  for (let i = Math.ceil((at - half - off) / step); i * step + off <= at + half; i++) out.push(i * step + off - at);
  return out;
}
export interface Window {
  /** Its middle: x of the room on the north and south walls, z on the others. */
  at: number;
  y: number;
  w: number;
  h: number;
  /** Nothing in it at all, one can go through. */
  open?: boolean;
  /** How strongly its own light spreads; the sun itself needs no help. */
  power?: number;
}
interface Hole {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
/** What is left of a rectangle once the holes are out of it, as upright strips. */
function around(x0: number, x1: number, y0: number, y1: number, holes: Hole[], put: (a: number, b: number, lo: number, hi: number) => void) {
  const cuts = [x0, x1];
  for (const h of holes) for (const x of [h.x0, h.x1]) if (x > x0 + 1e-4 && x < x1 - 1e-4) cuts.push(x);
  cuts.sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const [a, b] = [cuts[i - 1], cuts[i]];
    if (b - a < 1e-4) continue;
    let y = y0;
    for (const h of holes.filter((q) => q.x0 < (a + b) / 2 && q.x1 > (a + b) / 2).sort((p, q) => p.y0 - q.y0)) {
      if (h.y0 > y + 1e-4) put(a, b, y, Math.min(h.y0, y1));
      y = Math.max(y, h.y1);
    }
    if (y < y1 - 1e-4) put(a, b, y, y1);
  }
}
/** Outline of a pointed window's head, from its left spring to the point, middle at 0, sill at 0. */
function head(w: number, h: number): [number, number][] {
  const rise = Math.min(h * 0.4, w * 0.95),
    n = 3;
  return Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const a = (i / n) * (Math.PI / 3);
    return [w / 2 - w * Math.cos(a), h - rise + (rise * Math.sin(a)) / Math.sin(Math.PI / 3)];
  });
}
export interface SideOptions {
  wins?: Window[];
  from?: number;
  to?: number;
  coat?: Coat;
  /** Posts on the grid, and rails between them. Default true. */
  posts?: boolean;
  /** Heights of rails along the wall. */
  rails?: number[];
  step?: number;
}
export function side(m: Mason, r: Kit, face: Side, o: SideOptions = {}) {
  const coat = o.coat ?? plaster,
    y0 = o.from ?? 0,
    y1 = o.to ?? r.h,
    flat = face === 'n' || face === 's',
    long = (flat ? r.w : r.d) / 2 - 0.6,
    t = 0.6,
    ways = Object.values(r.doors)
      .filter((q) => q.face === face)
      .map((q) => {
        const u = along(face, q.at[0], q.at[2]);
        return { x0: u - q.wide / 2, x1: u + q.wide / 2, y0: q.at[1], y1: q.at[1] + q.high, outlined: !!q.plan.outline };
      }),
    wins = (o.wins ?? []).map((q) => {
      const u = along(face, q.at, q.at);
      return { ...q, u, x0: u - q.w / 2, x1: u + q.w / 2, y0: q.y, y1: q.y + q.h };
    });
  if (wins.length) (r.daylight(), r.outlook());
  onWall(m, r, face, () => {
    around(-long, long, y0, y1, [...ways, ...wins], (a, b, lo, hi) => m.quad([a, lo, 0], [b, lo, 0], [b, hi, 0], [a, hi, 0], coat));
    for (const q of ways) {
      if (q.outlined) continue; // The room supplies its own reveal and sill.
      const lo = Math.max(q.y0, y0),
        hi = Math.min(q.y1, y1),
        s = q.y0 + 0.012;
      if (hi <= lo) continue;
      const reveal = { ...timber, cell: 2 };
      m.quad([q.x0, lo, 0], [q.x0, lo, -t], [q.x0, hi, -t], [q.x0, hi, 0], reveal);
      m.quad([q.x1, lo, -t], [q.x1, lo, 0], [q.x1, hi, 0], [q.x1, hi, -t], reveal);
      m.quad([q.x0, q.y1, -t], [q.x1, q.y1, -t], [q.x1, q.y1, 0], [q.x0, q.y1, 0], reveal);
      m.quad([q.x0, s, 0], [q.x1, s, 0], [q.x1, s, -t], [q.x0, s, -t], { ...k.felt, cell: 2 });
      if (q.y0 > 0.4) m.quad([q.x0, q.y0 - 0.3, 0.003], [q.x1, q.y0 - 0.3, 0.003], [q.x1, s, 0.003], [q.x0, s, 0.003], { ...timber, solid: false });
    }
    for (const q of wins) glass(m, r, q, coat);
    if (o.posts ?? true) {
      const taken = [...ways, ...wins],
        free = (x: number, w: number, lo: number, hi: number) => !taken.some((q) => q.x0 < x + w && q.x1 > x - w && q.y0 < hi && q.y1 > lo),
        grid = lines(r, flat ? 0 : 2, { step: o.step ?? 8 }).map((v) => along(face, v, v));
      for (const x of grid)
        if (free(x, 0.45, y0, y1)) m.box(x, y0, 0.11, 0.5, y1 - y0, 0.26, timber, 'tbn');
        else around(x - 0.25, x + 0.25, y0, y1, taken.map((q) => ({ ...q, x0: q.x0 - 0.2, x1: q.x1 + 0.2 })), (a, b, lo, hi) => {
            // Short of a doorway's sill, which is somebody's floor.
            const [p, q] = [lo > y0 ? lo + 0.05 : lo, hi < y1 ? hi - 0.05 : hi];
            if (b - a > 0.45 && q - p > 1) m.box((a + b) / 2, p, 0.11, b - a, q - p, 0.26, timber, 'n');
          });
      for (const y of o.rails ?? [1.15])
        around(0.16 - long, long - 0.16, y - 0.12, y + 0.12, taken.map((q) => ({ ...q, x0: q.x0 - 0.2, x1: q.x1 + 0.2 })), (a, b, lo, hi) => hi - lo > 0.2 && m.box((a + b) / 2, lo, 0.06, b - a, hi - lo, 0.14, { ...timber, solid: false }, 'n'));
    }
  });
}
/** Reveal, sill, leading. What keeps people in is put there by `live` (marks 'pane' and 'paneTop'), as the sun must get past it. */
function glass(m: Mason, r: Kit, q: Window & { u: number }, coat: Coat) {
  const pts = head(q.w, q.h),
    { u, y, w, h } = q,
    t = 0.6,
    inner = { ...coat, foot: 0, tint: shade(k.hue.bone, 1.12), cell: 3 },
    all: [number, number][] = [[-w / 2, 0], ...pts, ...pts.slice(0, -1).reverse().map(([a, b]): [number, number] => [-a, b]), [w / 2, 0]];
  m.at(u, y, 0, 0, () => {
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      m.tri([-w / 2, h, 0], [a[0], a[1], 0], [b[0], b[1], 0], { ...coat, foot: 0 });
      m.tri([w / 2, h, 0], [-b[0], b[1], 0], [-a[0], a[1], 0], { ...coat, foot: 0 });
    }
    for (let i = 1; i < all.length; i++) {
      const [a, b] = [all[i - 1], all[i]];
      m.quad([a[0], a[1], 0], [a[0], a[1], -t], [b[0], b[1], -t], [b[0], b[1], 0], inner);
    }
    m.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, 0, -t], [-w / 2, 0, -t], inner);
    tube(m, all.map(([a, b]): P => [a, b, 0.05]), 0.13, deco({ ...inner, solid: false }), { n: 4, caps: false });
    c.ledge(m, 0, -0.33, 0.3, w + 0.5, 0.3, 0.6, inner, { lip: 0xfff6e0, open: 'new' });
    if (!q.open) {
      const n = Math.max(2, Math.round(w / 0.75)),
        lead = deco({ tex: 'iron', tint: 0x8c8068 }),
        up = (x: number) => {
          const i = Math.max(1, pts.findIndex((p, j) => j > 0 && p[0] >= -Math.abs(x) - 1e-6)),
            [a, b] = [pts[i - 1], pts[i]];
          return a[1] + ((b[1] - a[1]) * (-Math.abs(x) - a[0])) / (b[0] - a[0] || 1);
        };
      for (let i = 1; i < n; i++) {
        const x = (i / n - 0.5) * w;
        m.box(x, 0, -0.34, 0.07, up(x), 0.1, lead, 'tb');
      }
      for (let v = 3; v < pts[0][1] + 0.1; v += 3) m.box(0, v, -0.34, w, 0.1, 0.12, lead, 'ew');
      r.mark('pane', 0, 0, 0.1);
      r.mark('paneTop', w / 2, h, 0.1);
    }
    if (q.power !== 0) m.lamp(0, h * 0.5, 2.6, k.hue.day, 9 + h * 0.6, q.power ?? 0.8);
    r.mark('shaft', 0, h * 0.8, 0.3);
  });
}
/** All four walls alike, with windows by side. */
export function shell(m: Mason, r: Kit, wins: Partial<Record<Side, Window[]>> = {}, o: Omit<SideOptions, 'wins'> = {}) {
  for (const s of SIDES) side(m, r, s, { ...o, wins: wins[s] });
}
/** A row of the same window, on the grid's half steps. */
export const row = (r: Kit, face: Side, q: Omit<Window, 'at'>, o: { from?: number; to?: number; skip?: (at: number) => boolean; off?: number; step?: number } = {}): Window[] =>
  lines(r, face === 'n' || face === 's' ? 0 : 2, { off: o.off ?? 4, step: o.step, edge: q.w / 2 + 1 })
    .filter((v) => v >= (o.from ?? -99) && v <= (o.to ?? 99) && !o.skip?.(v))
    .map((at) => ({ ...q, at }));

/* ---------- overhead ---------- */

/** Boards at `y` (default the top of the box) on beams that lie on the grid. `way`: the axis the beams run along. */
export function lid(m: Mason, r: Kit, o: { y?: number; way?: 'x' | 'z'; deep?: number; coat?: Coat; step?: number; skip?: (v: number) => boolean } = {}) {
  const y = o.y ?? r.h - 0.6,
    way = o.way ?? (r.w < r.d ? 'x' : 'z'),
    h = o.deep ?? 0.8,
    long = (way === 'x' ? r.w : r.d) - 1.2;
  r.ceiling({ ...under, cell: 5, ...o.coat }, { y });
  for (const v of lines(r, way === 'x' ? 2 : 0, { step: o.step ?? 8 })) {
    if (o.skip?.(v)) continue;
    m.box(way === 'x' ? 0 : v, y - h, way === 'x' ? v : 0, way === 'x' ? long : 0.55, h, way === 'x' ? 0.55 : long, timber, 't');
    // Knees down to the wall posts.
    for (const s of [-1, 1]) {
      const e = (s * long) / 2,
        a: P = way === 'x' ? [e - s * 0.2, y - h - 2.2, v] : [v, y - h - 2.2, e - s * 0.2],
        b: P = way === 'x' ? [e - s * 2.4, y - h * 0.6, v] : [v, y - h * 0.6, e - s * 2.4];
      beam(m, a, b, 0.3, 0.34, deco(timber));
    }
  }
}

/* ---------- floors that hang ---------- */

export interface DeckOptions {
  /** Sides that go on into a wall or another floor. */
  open?: string;
  coat?: Coat;
  /** Where strings go up: 'n', 's', 'e', 'w' for a row along that edge; to this height. */
  hung?: string;
  to?: number;
  /** Metres between them. */
  each?: number;
  /** Every so many can be climbed; 0 none. Default all. */
  hold?: number;
  joist?: boolean;
  lip?: number | false;
}
/** From (x0,z0) to (x1,z1), its top at y; two thirds of a metre thick with everything. */
export function deck(m: Mason, x0: number, z0: number, x1: number, z1: number, y: number, o: DeckOptions = {}) {
  const w = x1 - x0,
    d = z1 - z0,
    t = 0.28,
    X = (x0 + x1) / 2,
    Z = (z0 + z1) / 2,
    coat = o.coat ?? boards;
  c.ledge(m, X, y - t, Z, w, t, d, { ...under, cell: 4 }, { top: coat, lip: o.lip ?? 0xfff2d2, open: o.open });
  for (const [s, x, z, l, across] of [['n', X, z0 + 0.16, w, 0], ['s', X, z1 - 0.16, w, 0], ['w', x0 + 0.16, Z, d, 1], ['e', x1 - 0.16, Z, d, 1]] as const)
    if (!o.open?.includes(s)) m.box(x, y - t - 0.4, z, across ? 0.3 : l - 0.04, 0.4, across ? l - 0.64 : 0.3, timber, 't');
  if (o.joist ?? true) {
    if (w > d) c.joists(m, [x0 + 0.5, y - t, z0 + 0.1], [x1 - 0.5, y - t, z0 + 0.1], d - 0.2, deco(under), { every: 2, w: 0.2, h: 0.3 });
    else c.joists(m, [x1 - 0.1, y - t, z0 + 0.5], [x1 - 0.1, y - t, z1 - 0.5], w - 0.2, deco(under), { every: 2, w: 0.2, h: 0.3 });
  }
  if (o.hung && o.to !== undefined)
    for (const s of o.hung) {
      const flat = s === 'n' || s === 's',
        l = flat ? w : d,
        n = Math.max(1, Math.round(l / (o.each ?? 4)));
      for (let i = 0; i <= n; i++) {
        const u = (i / n - 0.5) * (l - 0.7),
          x = flat ? X + u : s === 'w' ? x0 + 0.05 : x1 - 0.05,
          z = flat ? (s === 'n' ? z0 + 0.05 : z1 - 0.05) : Z + u;
        hanging(m, x, y, z, o.to, !(o.hold === 0 || i % (o.hold ?? 1)));
      }
    }
}
/** One string holding a floor's edge at (x,y,z) up to `to`: a knot under it, a bronze eye where hands go. */
export function hanging(m: Mason, x: number, y: number, z: number, to: number, hold = true) {
  m.bar([x, y - 0.75, z], [x, to, z], 0.045, deco({ tint: k.hue.string }), 4);
  turned(m, x, y - 0.9, z, [[0, 0.04], [0.08, 0.13], [0.18, 0.04]], 6, deco({ tex: 'bellmetal', tint: k.hue.bell }));
  turned(m, x, y + 1.5, z, [[0, 0.03], [0.14, 0.09], [0.28, 0.03]], 4, deco({ tex: 'bellmetal', tint: k.hue.bell }));
  if (hold && to - y > 2) m.hold([x, y + 0.35, z], [x, to - 0.5, z], 'pole');
}
/**
 * Stairs up from (x,y,z), the bottom of the first riser, `rise` high, going the way `yaw` says (0 north, PI/2 west, PI south, -PI/2 east).
 * `solid`: a closed side down to `foot`, else a stringer. Returns how far they run.
 */
export function flight(m: Mason, x: number, y: number, z: number, w: number, rise: number, yaw: number, o: { coat?: Coat; run?: number; foot?: number; hung?: number; pitch?: number } = {}) {
  const n = Math.max(1, Math.ceil(rise / 0.36)),
    run = o.run ?? n * (o.pitch ?? 0.46);
  m.at(x, y, z, yaw, () => {
    c.stair(m, 0, 0, 0, w, rise, run, o.coat ?? boards, { side: false, step: 0.36, nose: 0xfff2d2 });
    // Its underside, a string (the joiner's kind) on both sides, and a wall under it if it is to have one.
    const lo = 0.55,
      s0 = (-run * lo) / rise,
      at = (s: number, h: number, zz: number): P => [s, h, zz];
    m.quad([-w / 2, 0, s0], [-w / 2, rise - lo, -run], [w / 2, rise - lo, -run], [w / 2, 0, s0], under);
    for (const s of [-1, 1]) {
      const [i, e] = [(s * w) / 2, (s * w) / 2 + s * 0.16],
        face = (X: number, out: boolean) => {
          const p: P[] = [at(X, 0, 0.1), at(X, 0, s0), at(X, rise - lo, -run), at(X, rise + 0.22, -run), at(X, 0.55, 0.1)];
          m.poly(s > 0 === out ? p : p.reverse(), { ...timber, solid: out ? 'wood' : false, cell: 5 });
        };
      face(e, true);
      face(i, false);
      const top: P[] = [at(i, 0.55, 0.1), at(e, 0.55, 0.1), at(e, rise + 0.22, -run), at(i, rise + 0.22, -run)];
      m.quad(...((s > 0 ? top : [top[1], top[0], top[3], top[2]]) as [P, P, P, P]), { ...timber, cell: 5 });
      m.quad(...((s > 0 ? [at(i, 0, 0.1), at(e, 0, 0.1), at(e, 0.55, 0.1), at(i, 0.55, 0.1)] : [at(e, 0, 0.1), at(i, 0, 0.1), at(i, 0.55, 0.1), at(e, 0.55, 0.1)]) as [P, P, P, P]), { ...timber, cell: 5 });
      if (o.foot !== undefined) {
        const f = o.foot - y, X = (s * w) / 2 + s * 0.04;
        // The raised first tread in the Narthex leaves a re-entrant
        // corner. Lay the dado and the triangle above it separately.
        const panel = (p: P[]) => m.poly(s > 0 ? p : p.reverse(), { ...plaster, foot: 0.2 });
        if (f < -0.1) panel([at(X, f, 0), at(X, f, -run), at(X, 0, -run), at(X, 0, 0)]);
        panel([at(X, Math.max(f, 0), s0), at(X, Math.max(f, 0), -run), at(X, rise - lo, -run)]);
      }
    }
    if (o.hung !== undefined) for (let i = 1; i * 4 < run; i++) for (const s of [-1, 1]) hanging(m, s * (w / 2 + 0.26), (rise * i * 4) / run + 0.3, -i * 4, o.hung - y, false);
  });
  return run;
}
/** A rail of plum rope between bronze-headed posts, along floor points. */
export const rail = (m: Mason, pts: P[], solid = true) => c.railing(m, pts, { style: 'cord', tint: 0xb59a6c, h: 1.05, solid });

/* ---------- round a door ---------- */

export function bindMat(m: Mason, width: number, length: number) {
  const welt = deco({ ...k.felt, tint: 0xc6ab8b });
  for (const s of [-1, 1])
    m.box(s * (width / 2 - 0.071), 0.012, length / 2, 0.115, 0.033, length, welt, 'nb');
  m.box(0, 0, 0.096, width, 0.055, 0.27, deco({ ...timber, tint: 0x91684c }), 'b');
  m.box(0, 0, length - 0.054, width - 0.234, 0.042, 0.108, welt, 'b');
}

/** Posts and a head round a doorway, a mat of felt, and a light of its own. */
export function porch(m: Mason, r: Kit, id: string, o: { lamp?: number | false; color?: number; mat?: number } = {}) {
  const q = r.doors[id],
    face = q.face as Side,
    u = along(face, q.at[0], q.at[2]),
    w = q.wide / 2 + 0.32,
    // Not through the next wall, where a door stands near a corner.
    room = (face === 'n' || face === 's' ? r.w : r.d) / 2 - 0.65 - Math.abs(u),
    e = Math.min(q.wide / 2 + 1, room);
  onWall(m, r, face, () =>
    m.at(u, q.at[1], 0, 0, () => {
      for (const s of [-1, 1]) m.box(s * w, 0, 0.18, 0.5, q.high + 0.3, 0.42, { ...timber, cell: 3 }, 'nb');
      m.box(0, q.high + 0.3, 0.24, e * 2, 0.55, 0.6, { ...timber, cell: 3 }, 'n');
      // House the reveal in the posts. The pediment sits in a rebate
      // behind the head, with both sloping edges returned to the wall.
      const oak = deco({ ...timber, tint: 0x91684c }), cap = q.high + 0.85;
      const left: P = [0.2 - e, cap, 0.33], right: P = [e - 0.2, cap, 0.33], peak: P = [0, cap + 1.25, 0.33];
      m.tri(left, right, peak, deco(timber));
      for (const [a, b] of [[left, peak], [peak, right]]) {
        m.quad(a, b, [b[0], b[1], 0], [a[0], a[1], 0], oak);
        beam(m, a, b, 0.22, 0.13, oak);
      }
      m.box(0, q.high, 0.18, q.wide + 0.14, 0.3, 0.37, oak, 'nt');
      const l = o.mat ?? 2.4;
      for (const s of [-1, 1]) {
        m.box(s * (q.wide / 2 + 0.04), 0, 0.14, 0.08, q.high, 0.3, oak, 'nbt');
        m.box(s * w, 0, 0.23, 0.62, 0.48, 0.48, oak, 'nb');
      }
      bindMat(m, q.wide, l);
      // The actual cloth stays full width. Its surface controls hearing.
      m.quad([-q.wide / 2, 0.025, l], [q.wide / 2, 0.025, l], [q.wide / 2, 0.025, 0], [-q.wide / 2, 0.025, 0], { ...k.felt, cell: 2 });
      if (o.lamp !== false) k.sconce(m, r, u > 0 ? -w - 0.7 : w + 0.7, 2.5, 0.02, 0, { reach: o.lamp ?? 9, power: 1.3 });
    }),
  );
}
export const porches = (m: Mason, r: Kit, skip: string[] = []) => {
  for (const q of Object.values(r.doors)) if (q.face !== 'up' && q.face !== 'down' && !skip.includes(q.id)) porch(m, r, q.id);
};

/* ---------- what an office leaves about ---------- */

/** The five notes, low to high, wherever one of them has to be told from another by eye: in cushions, in cords, in the felt of a floor. */
export const NOTE = [0x7a4a6a, 0xa85c50, 0x5c7a98, 0x6c8c62, 0xc8a050];
/** A pair of boots, by a person of size `s`. A pair one can walk through is paint; one heaped is given a `solid`. */
export function boots(m: Mason, x: number, y: number, z: number, yaw: number, s = 1, tint = 0x6a5140, lean = 0, solid: Coat['solid'] = false) {
  m.at(x, y, z, yaw, () => {
    for (const e of [-1, 1]) {
      const X = e * 0.11 * s,
        Z = e > 0 ? lean * 0.12 : 0,
        hide: Coat = { ...deco({ tex: 'greyfelt', tint: e > 0 ? tint : shade(tint, 0.92), cell: 99 }), solid };
      m.box(X, 0, Z + 0.07 * s, 0.13 * s, 0.09 * s, 0.32 * s, hide, 'b');
      m.box(X, 0.09 * s, Z - 0.02 * s, 0.13 * s, 0.24 * s, 0.14 * s, hide, 'b', { ...deco({ tint: 0x4a3c34 }), solid });
    }
  });
}
/** Rows of them, `w` long, starting at the wall behind (x,z), toes to it, as people leave them who mean to be back. */
export function bootRows(m: Mason, x: number, y: number, z: number, w: number, rows: number, yaw: number, seed: number, miss = 0.18) {
  const q = chance(m, x, y, z, seed),
    tints = [0xb98d6a, 0x9a8078, 0xc79a6c, 0x8d90a6, 0xc87f66];
  m.at(x, y, z, yaw, () => {
    const n = Math.floor(w / 0.52);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < n; i++) {
        if (q() < miss) continue;
        boots(m, (i + 0.5) * 0.52 - w / 2 + (q() - 0.5) * 0.08, 0, j * 0.62 + (q() - 0.5) * 0.08, Math.PI + (q() - 0.5) * 0.3, 0.7 + q() * 0.55, tints[Math.floor(q() * 5)], q() < 0.2 ? 1 : 0);
      }
  });
}
/** The colour of a piece of office felt, and what somebody has dyed it since. */
export const cheer = (r: Kit, i: number, was: number) => (after(r) ? NOTE[i % NOTE.length] : was);
/** The rule, in stone. Since: the S is down, and the last letter is a new one, by a different hand. */
export function ruleStone(m: Mason, r: Kit, x: number, y: number, z: number, w: number, yaw = 0) {
  if (!after(r)) return k.hush(m, x, y, z, w, yaw);
  let n = 0;
  const h = w * 0.375,
    t = w * 0.022;
  m.at(x, y, z, yaw, () => {
    m.box(0, 0, -0.2, w, h, 0.4, { ...k.wall, cell: 4 }, '');
    const old = deco({ ...k.wall, tint: shade(k.hue.stone, 0.62) }),
      gold = deco({ tex: 'bellmetal', tint: 0xf0c25c }),
      [b, c] = [h * 0.2, h * 0.8],
      stroke = (p: [number, number], q: [number, number], coat: Coat) => {
        const L = Math.hypot(q[0] - p[0], q[1] - p[1]),
          [u, v] = [((q[0] - p[0]) / L) * t, ((q[1] - p[1]) / L) * t],
          // Each a hair in front of the last, so that no two share a plane.
          z = 0.03 + n++ * 0.012;
        m.quad([p[0] - u + v, p[1] - v - u, z], [q[0] + u + v, q[1] + v - u, z], [q[0] + u - v, q[1] + v + u, z], [p[0] - u - v, p[1] - v + u, z], { ...coat, double: true });
      },
      [H, U, M] = [-w * 0.3, -w * 0.07, w * 0.2],
      half = w * 0.075;
    for (const s of [-1, 1]) stroke([H + s * half, b], [H + s * half, c], old);
    stroke([H - half, h / 2], [H + half, h / 2], old);
    for (const s of [-1, 1]) stroke([U + s * half, b], [U + s * half, c], old);
    stroke([U - half, b], [U + half, b], old);
    // It didn't quite fit.
    m.at(M, 0, 0.02, 0, () => {
      const wide = half * 1.5;
      stroke([-wide, b - 0.04 * w], [-wide * 0.9, c + 0.02 * w], gold);
      stroke([wide * 0.95, b - 0.02 * w], [wide, c + 0.04 * w], gold);
      stroke([-wide * 0.9, c + 0.02 * w], [0, h * 0.42], gold);
      stroke([0, h * 0.42], [wide, c + 0.04 * w], gold);
    });
  });
}
/** Felt with a bell on it, from a rod, the way an office has flags. */
export function banner(m: Mason, x: number, y: number, z: number, w: number, h: number, yaw: number, tint: number) {
  m.at(x, y, z, yaw, () => {
    m.bar([-w / 2 - 0.3, 0, 0.3], [w / 2 + 0.3, 0, 0.3], 0.07, deco({ tex: 'bellmetal', tint: k.hue.bell }), 6);
    const n = 5,
      out = (i: number) => 0.3 + Math.sin(i * 1.9 + x + z) * 0.1 * (i / n),
      cloth = deco({ tex: 'greyfelt', tint, uv: 2, double: true });
    for (let i = 0; i < n; i++) {
      const [a, b] = [-(h * i) / n, (-h * (i + 1)) / n];
      m.quad([-w / 2, b, out(i + 1)], [w / 2, b, out(i + 1)], [w / 2, a, out(i)], [-w / 2, a, out(i)], cloth);
    }
    m.tri([-w / 2, -h, out(n)], [0, -h - w * 0.45, out(n)], [w / 2, -h, out(n)], cloth);
    const gold = deco({ tex: 'bellmetal', tint: k.hue.bell }),
      at = (u: number, v: number): P => [u * w, -h * 0.42 + v * w, 0.46];
    m.poly([at(-0.26, -0.22), at(0.26, -0.22), at(0.17, 0.02), at(0.13, 0.2), at(0, 0.28), at(-0.13, 0.2), at(-0.17, 0.02)], gold);
    m.poly([at(-0.06, -0.33), at(0.06, -0.33), at(0.06, -0.25), at(-0.06, -0.25)], gold);
  });
}
/** A small window with somebody's lamp behind it. */
export function lit(m: Mason, r: Kit | null, x: number, y: number, z: number, w: number, h: number, yaw: number) {
  m.at(x, y, z, yaw, () => {
    m.poly([[-w / 2, 0, 0.02], [w / 2, 0, 0.02], [w / 2, h - w * 0.8, 0.02], [0, h, 0.02], [-w / 2, h - w * 0.8, 0.02]], { tint: 0xffcf86, glow: 0.8, solid: false });
    for (const s of [-1, 1]) m.box(s * (w / 2 + 0.07), -0.1, 0.08, 0.14, h - w * 0.8 + 0.2, 0.2, deco(timber));
    m.box(0, -0.22, 0.14, w + 0.6, 0.14, 0.34, deco(timber));
    m.box(0, 0, 0.05, 0.06, h - 0.1, 0.05, deco(timber), 'tb');
    m.box(0, h * 0.42, 0.05, w, 0.06, 0.05, deco(timber), 'ew');
    if (r) m.lamp(0, h * 0.5, 0.9, k.hue.lamp, 9, 1.1);
  });
}
/** Felt sewn in squares and hung flat on a wall, to keep a room from answering. */
export const furl = (r: Kit, h: number) => (after(r) ? 1.1 : h);
export function quilt(m: Mason, x: number, y: number, z: number, w: number, h: number, yaw: number, tint = k.hue.felt, seed = 0) {
  const q = chance(m, x, y, z, seed),
    a = Math.max(2, Math.round(w / 1.5)),
    b = Math.max(2, Math.round(h / 1.5));
  m.at(x, y, z, yaw, () => {
    for (let i = 0; i < a; i++)
      for (let j = 0; j < b; j++) {
        const [X, Y, u, v] = [(-w / 2) + (i * w) / a, -(j * h) / b, w / a, h / b],
          plum = q() < 0.14;
        // Each square is stuffed, so its middle stands out.
        const mid: P = [X + u / 2, Y - v / 2, 0.24],
          c: P[] = [[X, Y - v, 0.08], [X + u, Y - v, 0.08], [X + u, Y, 0.08], [X, Y, 0.08]],
          cloth = deco({ tex: 'greyfelt', tint: shade(plum ? k.hue.plum : tint, 0.86 + q() * 0.24), uv: 2 });
        for (let n = 0; n < 4; n++) m.tri(c[n], c[(n + 1) % 4], mid, cloth);
      }
    m.bar([-w / 2 - 0.2, 0.06, 0.14], [w / 2 + 0.2, 0.06, 0.14], 0.08, deco(timber), 6);
  });
}
/** A small flag of felt on a pole's end or a line, in the wind. */
export function pennant(m: Mason, x: number, y: number, z: number, long: number, yaw: number, tint: number) {
  m.at(x, y, z, yaw, () => {
    const cloth: Coat = { ...deco({ tex: 'greyfelt', tint, uv: 1, double: true }), sway: true };
    for (let i = 0; i < 4; i++) {
      const [a, b] = [i / 4, (i + 1) / 4],
        half = (t: number) => 0.3 * (1 - t) + 0.03,
        off = (t: number) => Math.sin(t * 5) * 0.12 * t;
      m.quad([a * long, -half(a) - a * 0.2, off(a)], [b * long, -half(b) - b * 0.2, off(b)], [b * long, half(b) - b * 0.2, off(b)], [a * long, half(a) - a * 0.2, off(a)], cloth);
    }
  });
}
/** Wool, let go of. */
export function heap(m: Mason, x: number, y: number, z: number, s: number, seed = 0) {
  const q = chance(m, x, y, z, seed);
  for (let i = 0; i < 4; i++) {
    const R = s * (0.35 + q() * 0.35),
      a = i * 1.9 + q();
    turned(m, x + (i ? Math.sin(a) * s * 0.6 : 0), y - 0.02, z + (i ? Math.cos(a) * s * 0.6 : 0), [[0, R], [R * 0.4, R * 1.06], [R * 0.85, R * 0.6], [R * 1.05, R * 0.1]], 8, { ...deco({ tex: 'wool', tint: shade(0xe8ddc8, 0.88 + q() * 0.18) }), solid: 'cloth' }, { caps: 'top' });
  }
}
/** Two prongs and a stalk, on a box that is as long as its note. */
export function fork(m: Mason, x: number, y: number, z: number, h: number, yaw: number, tint = k.hue.bell) {
  const t = Math.max(0.05, h * 0.035),
    gap = h * 0.13,
    steel = deco({ tex: 'bellmetal', tint });
  m.at(x, y, z, yaw, () => {
    m.box(0, 0, 0, h * 0.42, h * 0.16, h * 0.7, { ...timber, cell: 3 }, 'b');
    m.bar([0, h * 0.16, 0], [0, h * 0.4, 0], t * 0.9, steel, 6);
    tube(m, [[-gap, h * 1.16, 0], [-gap, h * 0.52, 0], [-gap * 0.7, h * 0.43, 0], [0, h * 0.39, 0], [gap * 0.7, h * 0.43, 0], [gap, h * 0.52, 0], [gap, h * 1.16, 0]], t, steel, { n: 4 });
  });
}
/** A sheet of music that nobody has turned, flat on something. */
export function sheet(m: Mason, x: number, y: number, z: number, yaw: number, s = 1) {
  m.at(x, y, z, yaw, () => {
    m.quad([-0.3 * s, 0.02, 0.4 * s], [0.3 * s, 0.02, 0.4 * s], [0.3 * s, 0.03, -0.4 * s], [-0.3 * s, 0.02, -0.4 * s], deco({ tint: 0xf4ecd8 }));
    for (const v of [-0.22, 0, 0.22]) m.quad([-0.24 * s, 0.045, (v + 0.05) * s], [0.24 * s, 0.045, (v + 0.05) * s], [0.24 * s, 0.045, (v - 0.05) * s], [-0.24 * s, 0.045, (v - 0.05) * s], deco({ tint: 0x9a8f84 }));
  });
}

/** A wheel of small lights on three cords: how an office lights a table. `up`: to what it hangs from. */
export function corona(m: Mason, r: Kit | null, x: number, y: number, z: number, R: number, up: number, o: { n?: number; reach?: number; power?: number } = {}) {
  const n = o.n ?? 9,
    hoop = Array.from({ length: 17 }, (_, i): P => [x + Math.sin((i / 16) * 6.2832) * R, y, z + Math.cos((i / 16) * 6.2832) * R]);
  tube(m, hoop, 0.07, deco({ tex: 'bellmetal', tint: k.hue.bell }), { n: 5, caps: false });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 6.2832 + 0.4;
    m.bar([x + Math.sin(a) * R, y, z + Math.cos(a) * R], [x, y + Math.min(up, R * 1.5), z], 0.025, deco({ tint: k.hue.string }), 3);
  }
  if (up > R * 1.5) m.bar([x, y + R * 1.5, z], [x, y + up, z], 0.035, deco({ tint: k.hue.string }), 4);
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * 6.2832,
      [X, Z] = [x + Math.sin(a) * R, z + Math.cos(a) * R];
    turned(m, X, y + 0.05, Z, [[0, 0.13], [0.05, 0.13], [0.06, 0.06], [0.42, 0.055]], 6, deco({ tint: 0xf0e6d0 }));
    turned(m, X, y + 0.48, Z, [[0, 0.03], [0.1, 0.06], [0.26, 0.01]], 5, { tint: 0xffd690, glow: 0.95, solid: false });
  }
  if (r) m.lamp(x, y - 0.6, z, k.hue.lamp, o.reach ?? 13, o.power ?? 1.2);
}

/* ---------- marks ---------- */

/** Where a planned thing is to lie: `live` puts out whatever has a mark. */
export const spot = (r: Kit, id: string, x: number, y: number, z: number, yaw = 0) => r.mark(`item:${id}`, x, y, z, yaw);
/** An arm from a beam or a wall with an eye at its end for the line. */
export function ringOn(m: Mason, r: Kit, from: P, at: P) {
  beam(m, from, [at[0], at[1] + 0.95, at[2]], 0.24, 0.3, deco(timber));
  m.bar([at[0], at[1] + 0.9, at[2]], [at[0], at[1] + 0.3, at[2]], 0.05, deco({ tex: 'iron', tint: 0x8c8068 }), 5);
  r.mark('ring', ...at);
}
export const lampHung = (m: Mason, r: Kit, x: number, y: number, z: number, drop: number, o: { reach?: number; power?: number; size?: number } = {}) =>
  k.light(m, r, x, y, z, { drop, reach: o.reach ?? 14, power: o.power ?? 1.1, size: o.size ?? 1.2 });
/** Floor from (x0,z0) to (x1,z1) cut fine enough for the shape of a window to show on it. */
export function ground(m: Mason, x0: number, z0: number, x1: number, z1: number, y: number, coat: Coat, cell = 1.6) {
  const nx = Math.ceil((x1 - x0) / (cell * 20)),
    nz = Math.ceil((z1 - z0) / (cell * 20)),
    dx = (x1 - x0) / nx,
    dz = (z1 - z0) / nz;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const [a, b, p, q] = [x0 + i * dx, x0 + (i + 1) * dx, z0 + j * dz, z0 + (j + 1) * dz];
      m.quad([a, y, q], [b, y, q], [b, y, p], [a, y, p], { ...coat, cell });
    }
}
/** The whole floor of a room, wall to wall. */
export const base = (m: Mason, r: Kit, coat: Coat = marble, cell = 1.6) => ground(m, -r.w / 2 + 0.6, -r.d / 2 + 0.6, r.w / 2 - 0.6, r.d / 2 - 0.6, 0, coat, cell);

/* ---------- a climb that asks for two things out of three ---------- */

/**
 * Three storeys in one 12 m bay of timber round (x,z). The first is a chimney or a gust, the second a ring or a gust, the third a ring or
 * a chimney: any two of ladder, bell and catch go up, no single one does, and everybody can come down. `y`: floor, and the three decks.
 */
export function ascent(m: Mason, r: Kit, x: number, z: number, y: [number, number, number, number], laced: (m: Mason, x: number, y: number, z: number, h: number, o: { yaw: number }) => void, o: { north?: number; rope?: boolean } = {}) {
  const [y0, y1, y2, y3] = y,
    n = -(o.north ?? 5.5),
    oak = deco({ ...timber, tint: 0x805036, glow: 0.23 }),
    edge = deco({ tex: 'bellmetal', tint: 0xd48b43, glow: 0.43 }),
    worn = { ...boards, tint: 0xa47b57 },
    chimney = (lo: number, hi: number, cx: number) => {
      for (const s of [-1, 1]) {
        m.box(cx + s * 1.6, lo, -0.15, 0.2, hi - lo, 2.7, { ...boards, tint: 0x76505a, cell: 3 }, 'b');
        // Fasten both cheeks to the upper landing. The second pair
        // hang below the take-off deck, braced on its underside.
        const a = cx + s * 1.64;
        if (o.rope) for (const z of [-1.29, 0.99]) {
          m.box(a, lo, z, 0.268, hi - lo, 0.32, oak, 'tb');
          for (const h of [lo + (lo === y0 ? 0.66 : 0.14), hi - 0.36]) m.box(a, h, z, 0.31, 0.2, 0.36, edge, 'tb');
        }
        beam(m, [a, hi - 1.92, -1.36], [a, hi - 0.54, -2.85], 0.29, 0.28, oak);
        if (lo > y0) beam(m, [a, lo + 0.39, 1.04], [a, y2 - 0.24, 3.36], 0.29, 0.31, oak);
        laced(m, cx + s * 1.5, lo + 0.3, -0.1, hi - lo - 0.4, { yaw: (-s * Math.PI) / 2 });
      }
    };
  m.at(x, 0, z, 0, () => {
    deck(m, -5.5, n, 5.5, -1.5, y1, { coat: worn, open: 'n' });
    deck(m, -5.5, 1.5, 5.5, 5.5, y2, { coat: worn, open: 's' });
    deck(m, o.rope ? -1.5 : -5.5, n, 5.5, -1.5, y3, { coat: worn, open: 'n' });
    if (o.rope) {
      // Three sets of corbels take the stages back to the four
      // uprights. Only the last stage stops short, below the hatch.
      for (const [y, side] of [[y1, -1], [y2, 1], [y3, -1]]) {
        const h = y - 0.84;
        beam(m, [-6, h, side * 5.65], [6, h, side * 5.65], 0.62, 0.62, oak);
        for (const a of [y === y3 ? -1.21 : -5.21, 5.21]) {
          beam(m, [a, h, side * 5.7], [a, h, side * 1.55], 0.44, 0.48, oak);
          beam(m, [Math.sign(a) * 5.7, h - 2.78, side * 5.9], [a, h, side * 2.17], 0.38, 0.39, oak);
        }
        m.box(y === y3 ? 2 : 0, y - 0.41, side * 1.54, y === y3 ? 6.9 : 10.9, 0.34, 0.19, edge);
      }
    }
    chimney(y0, y1 + 0.3, 3);
    // Begun well below its deck: one jumps in from the edge, and falls a bit before one has hold of anything.
    chimney(y2 - 3.2, y3 + 0.3, 3);
    m.zone('updraft', -3, y0, 0, 3.4, y2 + 1.5 - y0, 3.4, { force: 34 });
    for (const q of [-1, 1]) beam(m, [-5.9, y2 + 5.4, q * 1.2 + 3], [5.9, y2 + 5.4, q * 1.2 + 3], 0.3, 0.4, oak);
    // Each just short of its deck's edge, so a line from below to it doesn't meet the deck.
    ringOn(m, r, [-3.5, y2 + 5.3, 1.8], [-3.5, y2 + 3.4, 0.9]);
    // In the last bay the next room's floor is just four metres up.
    const lintel = y3 + (o.rope ? 3.68 : 4.4);
    ringOn(m, r, [o.rope ? 1 : -2, lintel - 0.1, -3.4], [o.rope ? 1 : -2, y3 + 2.9, -0.9]);
    beam(m, [-5.9, lintel, -3.4], [5.9, lintel, -3.4], 0.3, 0.4, oak);
    // What those lie on: from post to post along the sides. The posts are six metres off on either hand, and there is nothing else out there to hold them.
    for (const q of [-6, 6]) for (const h of [y2 + 5, lintel - 0.4]) beam(m, [q, h, -6], [q, h, 6], 0.3, 0.4, oak);
  });
}
