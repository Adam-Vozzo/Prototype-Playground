/**
 * What every room of the Crown is part of: the top of the mill round a hole in its roof, and seven iron-headed masts that stand in the hole on
 * the loom's own ridge beam. Everything here is asked for in world metres, so that a mast that goes up out of one room comes through the floor of the next.
 *
 *   masts     the seven, whatever part of them a room holds, with their yards
 *   porch     a doorway standing in the open: two posts, a slated hood, its sill
 *   slab      a floor with a thickness, its top at y
 *   deck      wet boards on joists; `flight` steps between two points; `plank` a walk between two points
 *   rod       a conductor: what the lightning goes for. Leaves the mark 'rod'
 *   ring      a mark for `live` to hang an anchor ring at
 */
import type { Coat, Kit, Mason, P } from '../../kits/line';
import { beam, chance, deco, dist, mix, mixP, shade, tilted, tube, turned } from '../../kits/line';
import * as b from '../../kits/bearers';
import * as c from '../../kits/common';
import * as k from '../../kits/crown';

export { b, c, k };
export type { Coat, Kit, Mason, P };
export { beam, chance, deco, dist, mix, mixP, shade, tilted, tube, turned };

/** The storm has gone with the one who brought it. */
export const after = (r: Kit) => r.flag('#kite');

export const { floor: slates, duck, copper, lead, wall, bears } = k;
/** Big timber that has been rained on since the roof went. */
export const timber: Coat = { tex: 'rainwood', tint: 0xb4b0a8, solid: 'wood', foot: 0, cell: 4 };
export const dark: Coat = { ...timber, tint: 0x8c8880 };
export const iron: Coat = { tex: 'iron', tint: k.hue.iron, solid: 'metal', cell: 4 };
export const cork: Coat = { tex: 'rainwood', tint: 0xc8a888, solid: 'cork', cell: 3 };

/* ---------- the masts ---------- */
export interface Yard {
  /** Its top, world metres. */
  y: number;
  /** World x of its two ends. */
  x: [number, number];
}
export interface Mast {
  z: number;
  top: number;
  /** Its iron still goes all the way down: it takes a stroke for you. The others have lost their heads. */
  live: boolean;
  yards: Yard[];
}
export const MASTX = -44,
  FOOT = 148;
/** North to south. The low yards carry the Lightning Walk, the high ones the gutters. */
export const MASTS: Mast[] = [
  { z: -56, top: 206, live: true, yards: [{ y: 181.6, x: [-50, -34] }] },
  { z: -44, top: 198, live: false, yards: [{ y: 171, x: [-54, -33] }, { y: 190.8, x: [-67, -41] }] },
  { z: -32, top: 208, live: true, yards: [{ y: 170, x: [-54, -34] }, { y: 195, x: [-67, -30.4] }] },
  { z: -20, top: 214, live: true, yards: [{ y: 169, x: [-54, -34] }, { y: 198.2, x: [-68, -41] }] },
  { z: -8, top: 212, live: false, yards: [{ y: 168, x: [-51, -37] }, { y: 205.4, x: [-49, -30.4] }] },
  { z: 4, top: 218, live: true, yards: [{ y: 170, x: [-51, -37] }, { y: 211.4, x: [-66, -31] }] },
  { z: 16, top: 181, live: false, yards: [{ y: 172, x: [-51, -37] }] },
];
const RAD = 0.62;
export function masts(m: Mason, r: Kit) {
  const [ox, oy, oz] = r.plan.at!,
    lo = (i: 0 | 1 | 2) => r.plan.at![i] - (i === 1 ? 0 : r.plan.size![i] / 2),
    hi = (i: 0 | 1 | 2) => r.plan.at![i] + (i === 1 ? r.plan.size![1] : r.plan.size![i] / 2);
  for (const q of MASTS) {
    if (MASTX - 1 < lo(0) || MASTX + 1 > hi(0) || q.z - 1 < lo(2) || q.z + 1 > hi(2)) continue;
    const y0 = Math.max(FOOT, lo(1)),
      y1 = Math.min(q.top, hi(1)),
      x = MASTX - ox,
      z = q.z - oz,
      at = (y: number) => RAD * (1 - (0.4 * (y - FOOT)) / (q.top - FOOT));
    if (y1 - y0 < 1) continue;
    turned(m, x, y0 - oy, z, [[0, at(y0)], [y1 - y0, at(y1)]], 9, { ...timber, cell: 5 }, { caps: false });
    m.hold([x, y0 - oy + 0.4, z], [x, y1 - oy, z], 'pole');
    for (let y = Math.ceil(y0 / 5) * 5; y < y1 - 0.5; y += 5) turned(m, x, y - oy, z, [[0, at(y) + 0.06], [0.44, at(y) + 0.06]], 9, deco(y % 10 ? { tex: 'twist', tint: k.hue.rope, uv: 0.4 } : iron), { caps: false });
    if (y0 === FOOT) turned(m, x, 0, z, [[0, 1.7], [0.3, 1.7], [0.42, 1.1], [1.6, 0.86]], 9, iron, { caps: false });
    // A copper strap down the mast, if it still goes all the way.
    if (q.live) for (const s of [-1, 1]) m.bar([x + s * at(y0) * 1.03, y0 - oy, z], [x + s * at(y1) * 1.03, y1 - oy, z], 0.05, deco(copper), 4);
    for (const { y, x: [a, e] } of q.yards) {
      if (y < lo(1) + 0.3 || y > hi(1)) continue;
      const [A, E] = [Math.max(a, lo(0) + 0.1) - ox, Math.min(e, hi(0) - 0.1) - ox],
        Y = y - oy;
      beam(m, [A, Y - 0.2, z], [E, Y - 0.2, z], 0.44, 0.4, { ...timber, cell: 5 });
      // It hangs from its own mast, by both ends.
      const head = Math.min(Y + 9, y1 - oy - 0.4);
      if (head > Y + 2) for (const X of [A, E]) if (Math.abs(X - x) > 2.5) b.cable(m, [x, head, z], [X * 0.98 + x * 0.02, Y, z], { r: 0.05, sag: 0.1, bare: 'ab', hold: false, coat: bears.rope });
    }
    if (q.top <= hi(1)) head(m, r, x, q.top - oy, z, q.live);
  }
}
/** Iron on top of a mast: a ball and spikes, or the stump where that was. */
export function head(m: Mason, r: Kit, x: number, y: number, z: number, live: boolean) {
  if (!live) return void turned(m, x, y, z, [[0, 0.42], [0.2, 0.4], [0.34, 0.2], [0.9, 0.12], [1.1, 0.16]], 7, { ...iron, tint: 0x6c6460 });
  turned(m, x, y, z, [[0, 0.44], [0.3, 0.42], [0.5, 0.12], [1.2, 0.1], [1.3, 0.3], [1.6, 0.42], [1.9, 0.3], [2, 0.08], [3.4, 0.02]], 9, { ...copper, tint: shade(k.hue.copper, 1.3), solid: 'metal' });
  r.mark('rod', x, y + 3.4, z);
}
/** A conductor on a roof. */
export function rod(m: Mason, r: Kit, x: number, y: number, z: number, h: number, lean = 0) {
  k.conductor(m, null, x, y, z, h, { lean });
  r.mark('rod', x - Math.sin(lean) * h, y + h, z);
}
export const ring = (r: Kit, x: number, y: number, z: number, drop = 0.6) => r.mark('ring', x, y, z, drop);

/* ---------- floors and ways ---------- */
/** Top at y, from corner to corner. At the bottom of a room there is no more depth to be had than this. */
export function slab(m: Mason, x0: number, z0: number, x1: number, z1: number, y: number, coat: Coat = lead, o: { thick?: number; lip?: number | false; open?: string } = {}) {
  const t = Math.min(o.thick ?? 0.7, y + 0.05);
  c.ledge(m, (x0 + x1) / 2, y - t, (z0 + z1) / 2, x1 - x0, t, z1 - z0, { cell: 3, ...coat, foot: 0 }, { lip: o.lip ?? shade(coat.tint ?? 0xffffff, 1.5), open: o.open });
}
export const deck = (m: Mason, x0: number, z0: number, x1: number, z1: number, y: number, o: { coat?: Coat; bearers?: number } = {}) =>
  y < 0.7 ? slab(m, x0, z0, x1, z1, y, o.coat ?? duck) : b.joistFloor(m, (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, z1 - z0, { top: { ...(o.coat ?? duck), cell: 3 }, b: bears, bearers: o.bearers });
/** Steps from a, the bottom, to b. */
export function flight(m: Mason, a: P, e: P, w = 2.2, coat: Coat = duck, rail: '' | 'l' | 'r' | 'lr' = '') {
  const run = Math.hypot(e[0] - a[0], e[2] - a[2]),
    yaw = Math.atan2(-(e[0] - a[0]), -(e[2] - a[2]));
  m.at(a[0], a[1], a[2], yaw, () => {
    c.stair(m, 0, 0, 0, w, e[1] - a[1], run, coat, { side: false });
    for (const s of [-1, 1]) beam(m, [s * w * 0.46, -0.12, 0], [s * w * 0.46, e[1] - a[1] - 0.12, -run], 0.16, 0.5, deco(dark));
    for (const s of [-1, 1]) if (rail.includes(s < 0 ? 'l' : 'r')) c.railing(m, [[s * w * 0.5, 0.2, 0], [s * w * 0.5, e[1] - a[1], -run]], { style: 'cord', tint: 0xb0aca0 });
  });
}
/** Boards laid from a to e, their top at both points, on two spars. */
export function plank(m: Mason, a: P, e: P, w = 1.8, o: { rail?: '' | 'l' | 'r' | 'lr' } = {}) {
  // A hair lower than the decks it lies on, or the two flicker.
  c.ramp(m, [a[0], a[1] - 0.012, a[2]], [e[0], e[1] - 0.012, e[2]], w, 0.14, { ...duck, cell: 3 });
  const l = dist(a, e),
    nx = -(e[2] - a[2]) / Math.hypot(e[0] - a[0], e[2] - a[2] || 1e-6),
    nz = (e[0] - a[0]) / Math.hypot(e[0] - a[0], e[2] - a[2] || 1e-6);
  for (const s of [-1, 1]) {
    const f = (p: P, down: number, out = w * 0.4): P => [p[0] + nx * s * out, p[1] - down, p[2] + nz * s * out];
    beam(m, f(a, 0.36), f(e, 0.36), 0.22, 0.42, deco(dark));
    if (o.rail?.includes(s < 0 ? 'l' : 'r')) c.railing(m, [f(a, 0, w * 0.5), f(e, 0, w * 0.5)], { style: 'cord', tint: 0xb0aca0 });
  }
  for (let t = 0.6; t < l; t += 1.2) {
    const p = mixP(a, e, t / l);
    m.at(p[0], p[1] + 0.005, p[2], Math.atan2(e[0] - a[0], e[2] - a[2]), () => tilted(m, 0, 0, 0, 0, -Math.atan2(e[1] - a[1], Math.hypot(e[0] - a[0], e[2] - a[2])), 0, () => m.box(0, 0, 0, w * 0.94, 0.05, 0.1, deco({ ...duck, tint: shade(k.hue.wood, 0.75) }), 'b')));
  }
}
/** A knee under a deck, out from a wall facing +z; its flat top at y. */
export function knee(m: Mason, x: number, y: number, z: number, out: number, drop: number) {
  const t = Math.max(0.14, out * 0.12);
  m.box(x, y - drop, z + t / 2, t, drop, t, deco(dark));
  m.box(x, y - t, z + t + out / 2, t * 0.86, t * 0.94, out, deco(dark));
  beam(m, [x, y - drop + 0.1, z + t * 0.6], [x, y - t * 0.7, z + out * 0.9], t * 0.74, t * 0.8, deco(dark));
}
/** A slope of slates from the line at a (its low edge's middle) to that at e, `w` wide, with a board under it. */
export function pitch(m: Mason, a: P, e: P, w: number, o: { coat?: Coat; thick?: number } = {}) {
  c.ramp(m, a, e, w, o.thick ?? 0.3, { ...(o.coat ?? slates), cell: 3 });
}

/* ---------- doorways in the open ---------- */
/** Round a doorway in a room without walls, 0.6 m deep: its two posts, a hood of slates and a sill. `wide`: how much wall stands on each side. */
export function porch(m: Mason, r: Kit, id: string, o: { side?: number; high?: number; coat?: Coat; hood?: boolean; lamp?: boolean; pad?: number } = {}) {
  const q = r.doors[id],
    s = o.side ?? 0.9,
    top = o.high ?? 1.1,
    coat = { ...(o.coat ?? timber), cell: 3 };
  m.at(q.at[0], q.at[1], q.at[2], q.yaw, () => {
    // A little in from the face of the box, where floors end: two ends in one plane flicker.
    for (const e of [-1, 1]) m.box(e * (q.wide / 2 + s / 2), 0, 0.31, s, q.high + top, 0.58, coat, 'b');
    m.box(0, q.high, 0.31, q.wide, top, 0.58, coat);
    // The sill, and what it lies on.
    const t = Math.min(0.6, q.at[1] + 0.04);
    m.box(0, 0.016 - t, 0.325, q.wide + s * 2 + 0.03, t, 0.57, { ...coat, foot: 0 }, 'b', { ...lead, cell: 3 });
    if (o.pad) m.box(0, 0.008 - t, 0.6 + o.pad / 2, q.wide + s * 2, t, o.pad, { ...coat, foot: 0 }, '', { ...duck, cell: 3 });
    if (o.hood ?? true) {
      const w = q.wide + s * 2 + 0.6,
        Y = q.high + top;
      m.quad([-w / 2, Y - 0.1, 2], [w / 2, Y - 0.1, 2], [w / 2, Y + 0.9, 0.05], [-w / 2, Y + 0.9, 0.05], { ...slates, cell: 3 });
      m.quad([-w / 2, Y + 0.76, 0.05], [w / 2, Y + 0.76, 0.05], [w / 2, Y - 0.24, 2], [-w / 2, Y - 0.24, 2], { ...dark, cell: 3, solid: false });
      m.quad([-w / 2, Y - 0.24, 2], [w / 2, Y - 0.24, 2], [w / 2, Y - 0.1, 2], [-w / 2, Y - 0.1, 2], deco(lead));
      for (const e of [-1, 1]) beam(m, [e * w * 0.42, Y - 1.5, 0.6], [e * w * 0.42, Y - 0.2, 1.8], 0.16, 0.16, deco(dark));
      m.zone('shelter', 0, 0, 1, w, q.high + 1, 2);
    }
    if (o.lamp ?? true) c.lamp(m, r, q.wide / 2 + s * 0.5, q.high + 0.1, 0.6, { kind: 'wall', color: k.hue.glow, reach: 9, power: 1.3, size: 1 });
  });
}
