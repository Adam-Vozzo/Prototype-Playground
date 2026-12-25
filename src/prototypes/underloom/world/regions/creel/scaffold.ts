/**
 * What the Creel is made of: one scaffold against the north wall of the hall. Its uprights stand on a 12 m grid of the WORLD, so a post
 * that goes into a ceiling comes out of the floor of the room above in the same place, and its ties lie on the same levels everywhere.
 */
import type { Coat, Mason, P } from '../../../areas/mason';
import type { ShapeKit } from '../../types';
import { beam, deco, dist, joists, ledge, shade, tube } from '../../kits/common';
import { floor, hue, light, rack, sheet, threads, wall, wood } from '../../kits/creel';

export const GRID = 12;
export const post: Coat = { ...wood, tint: 0x6e5a40, cell: 4, foot: 0.4 };
export const strap = deco({ tex: 'iron', tint: 0x8d7a62 });
/** Sheet iron: no pin sticks in it and nobody climbs it. Where a wall has to mean no. */
export const iron: Coat = { tex: 'iron', tint: 0x7f7263, solid: 'metal', cell: 3 };
export const boards: Coat = { ...floor, cell: 3 };
export const walling: Coat = { ...wall, cell: 3 };
export const darker = (c: Coat, k = 0.75): Coat => ({ ...c, tint: shade(c.tint ?? 0xffffff, k) });

/** Grid lines that cross this room, in its own space, at least `edge` in from the wall. */
export function lines(r: ShapeKit, axis: 0 | 2, edge = 1.2): number[] {
  const at = r.plan.at![axis],
    half = r.plan.size![axis] / 2 - edge,
    out: number[] = [];
  for (let k = Math.ceil((at - half) / GRID); k * GRID <= at + half; k++) out.push(k * GRID - at);
  return out;
}
/** The uprights, floor to ceiling, strapped every ten metres of the world's height, with a plate that says which row this is. */
export function uprights(m: Mason, r: ShapeKit, o: { skip?: (x: number, z: number) => boolean; to?: number; thick?: number } = {}) {
  const t = o.thick ?? 0.8,
    top = o.to ?? r.h,
    base = r.plan.at![1];
  for (const x of lines(r, 0))
    for (const z of lines(r, 2)) {
      if (o.skip?.(x, z)) continue;
      m.box(x, 0, z, t, top, t, post, 'tb');
      for (let y = Math.ceil(base / 10) * 10 - base; y < top - 0.4; y += 10) if (y > 0.4) m.box(x, y - 0.2, z, t + 0.12, 0.4, t + 0.12, strap);
    }
}
/** Beams between uprights and walls; `y` is where their top is. `z`/`x` name the grid line they lie along. */
export function tie(m: Mason, a: P, b: P, thick = 0.5) {
  beam(m, [a[0], a[1] - thick / 2, a[2]], [b[0], b[1] - thick / 2, b[2]], 0.4, thick, { ...post, cell: 6 });
}
/**
 * A floor of boards from (x0,z0) to (x1,z1), its top at y, on joists, with a beam along every edge that shows: two thirds of a metre in all.
 * `open`: the sides that go on into a wall or another floor.
 */
export function deck(m: Mason, x0: number, z0: number, x1: number, z1: number, y: number, o: { open?: string; thick?: number; joist?: boolean; lip?: number | false } = {}) {
  const t = o.thick ?? 0.3,
    w = x1 - x0,
    d = z1 - z0;
  ledge(m, (x0 + x1) / 2, y - t, (z0 + z1) / 2, w, t, d, { ...wood, foot: 0, cell: 3 }, { top: boards, lip: o.lip ?? 0xf4dcae, open: o.open });
  const edge = { ...post, cell: 6, foot: 0 },
    rim = 0.36;
  for (const [side, x, z, long, across] of [['n', (x0 + x1) / 2, z0 + 0.19, w, 0], ['s', (x0 + x1) / 2, z1 - 0.19, w, 0], ['w', x0 + 0.19, (z0 + z1) / 2, d, 1], ['e', x1 - 0.19, (z0 + z1) / 2, d, 1]] as const)
    if (!o.open?.includes(side)) m.box(x, y - t - rim, z, across ? 0.32 : long - 0.06, rim, across ? long - 0.7 : 0.32, edge, 't');
  if (o.joist === false) return;
  // They run the short way, and stick out a little, as joists do. The kit lays them from the line towards +z (or -x).
  if (w > d) joists(m, [x0 + 0.5, y - t, z0 + 0.1], [x1 - 0.5, y - t, z0 + 0.1], d - 0.2, deco(darker(wood)), { every: 1.8, w: 0.22, h: 0.34 });
  else joists(m, [x1 - 0.1, y - t, z0 + 0.5], [x1 - 0.1, y - t, z1 - 0.5], w - 0.2, deco(darker(wood)), { every: 1.8, w: 0.22, h: 0.34 });
}
/** From the edge of a deck down to the wall it hangs from. */
export function brace(m: Mason, edge: P, foot: P) {
  beam(m, edge, foot, 0.3, 0.34, deco(post));
}
/** Threads on their way south: a sheet of them overhead from one end of the room to the other. This is where the Warp begins. */
export function warp(m: Mason, r: ShapeKit, x0: number, x1: number, y0: number, y1: number, o: { n?: number; tint?: number; z0?: number; z1?: number } = {}) {
  const z = r.d / 2 - 0.55;
  sheet(m, [x0, y0, o.z0 ?? -z], [x1, y0, o.z0 ?? -z], [x0, y1, o.z1 ?? z], [x1, y1, o.z1 ?? z], o.n ?? 24, { tint: o.tint ?? threads[2], bars: false, r: 0.03, sag: 0.3 });
}
/** Rolling road: two rails from a to b (their tops), with sleepers, and stops at both ends. */
export function rails(m: Mason, a: P, b: P, gauge: number) {
  const n = Math.max(1, Math.round(dist(a, b) / 3));
  for (const s of [-1, 1]) beam(m, [a[0] + (s * gauge) / 2, a[1] - 0.15, a[2]], [b[0] + (s * gauge) / 2, b[1] - 0.15, b[2]], 0.26, 0.3, { ...wood, tint: 0xc0a274, cell: 6 });
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    m.box(a[0], a[1] - 0.52 + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, gauge + 0.8, 0.24, 0.3, deco(post));
  }
}
/** An arm from a post or a wall with an eye at its end for the line. Leaves the mark 'ring'. */
export function ringArm(m: Mason, r: ShapeKit, from: P, at: P) {
  beam(m, from, [at[0], at[1] + 0.95, at[2]], 0.24, 0.3, deco(post));
  beam(m, [from[0], from[1] - 1.6, from[2]], [from[0] + (at[0] - from[0]) * 0.6, from[1] + (at[1] + 0.95 - from[1]) * 0.6, from[2] + (at[2] - from[2]) * 0.6], 0.16, 0.18, deco(post));
  tube(m, [[at[0], at[1] + 0.9, at[2]], [at[0], at[1] + 0.3, at[2]]], 0.05, strap, { n: 5 });
  r.mark('ring', ...at);
}
/** A lamp and its halo on a bracket out of a wall or a post. */
export const lampOn = (m: Mason, r: ShapeKit, x: number, y: number, z: number, yaw: number, o: { reach?: number; power?: number; color?: number } = {}) => light(m, r, x, y, z, { kind: 'wall', yaw, reach: o.reach ?? 11, power: o.power ?? 1.1, color: o.color ?? hue.lamp });
export const lampHung = (m: Mason, r: ShapeKit, x: number, y: number, z: number, drop: number, o: { reach?: number; power?: number; size?: number; color?: number } = {}) => light(m, r, x, y, z, { drop, reach: o.reach ?? 13, power: o.power ?? 1.1, size: o.size ?? 1, color: o.color ?? hue.lamp });
/** Where a planned thing is to lie: `live` puts out whatever has a mark. */
export const spot = (r: ShapeKit, id: string, x: number, y: number, z: number, yaw = 0) => r.mark(`item:${id}`, x, y, z, yaw);
/** A rack of `rows` shelves, `each` metres apart; its uprights end just over the top shelf. Returns the height one stands at on top. */
export function stack(m: Mason, x: number, y: number, z: number, w: number, rows: number, o: NonNullable<Parameters<typeof rack>[6]> = {}) {
  const sh = o.shelf ?? 3.2;
  rack(m, x, y, z, w, rows * sh + 0.3, { flat: true, ...o, shelf: sh });
  return y + rows * sh + 0.12;
}
/** A closed press: boards all round with shelves painted on them, so there is nothing to climb, and a floor on top at y + h. */
export function press(m: Mason, x: number, y: number, z: number, w: number, h: number, d: number, o: { open?: string } = {}) {
  m.box(x, y, z, w, h - 0.2, d, { tex: 'racked', tint: 0xdcb88c, solid: 'wood', cell: 3 }, 'tb');
  ledge(m, x, y + h - 0.2, z, w + 0.4, 0.2, d + 0.4, wood, { top: boards, open: o.open });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.box(x + (sx * (w - 0.2)) / 2, y, z + (sz * (d - 0.2)) / 2, 0.36, h - 0.2, 0.36, post, 'tb');
}
