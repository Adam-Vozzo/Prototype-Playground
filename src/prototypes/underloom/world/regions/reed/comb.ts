/**
 * What every room of the Reed is part of: one comb, as big as a cathedral's front, on two sword arms that come down from the Crown. The arms and the
 * comb's plane are where world/frame.ts has them, so an arm that leaves one room comes into the next.
 *
 *   swordarm   the piece of an arm, 0 west or 1 east, that is in this room
 *   row        the comb itself: teeth from x to x, clear of the ways through
 *   gallery    an iron floor on two baulks, with its underside to be seen
 *   porch      a doorway standing in the open: two cast posts and a rail
 *   stay       a rod from here to there: what hangs a gallery from the arm
 */
import type { Coat, Kit, Mason, P } from '../../kits/line';
import { beam, chance, deco, dist, mix, mixP, shade, tau, tube, turned } from '../../kits/line';
import * as c from '../../kits/common';
import * as k from '../../kits/reed';
import { arms, comb, within } from '../../frame';
import type { P3 } from '../../types';

export { beam, c, chance, deco, dist, k, mix, mixP, shade, tau, tube, turned };
export type { Coat, Kit, Mason, P };

export const oak: Coat = { tex: 'blackoak', tint: 0xb4a894, solid: 'wood', foot: 0, cell: 4 };
/** z of the comb's middle in this room. */
export const plane = (r: Kit) => comb.z - r.plan.at![2];

export function swordarm(m: Mason, r: Kit, i: 0 | 1, o: { solid?: boolean } = {}) {
  const at = r.plan.at!,
    [w, h, d] = r.plan.size!,
    own = (p: P3): P => [p[0] - at[0], p[1] - at[1], p[2] - at[2]],
    path = arms[i];
  const wood = o.solid === false ? { ...oak, solid: false as const } : oak;
  for (let j = 1; j < path.length; j++) {
    // Its middle line stays a metre and a half inside, so that its flanks do too.
    const s = within(path[j - 1], path[j], [at[0] - w / 2 + 3.1, at[1] + 0.8, at[2] - d / 2 + 1], [at[0] + w / 2 - 3.1, at[1] + h - 0.6, at[2] + d / 2 - 1]);
    if (!s) continue;
    const [a, b] = s.map(own) as [P, P];
    if (dist(a, b) < 0.6) continue;
    beam(m, a, b, 5.8, 2.9, wood);
    const n = Math.max(1, Math.round(dist(a, b) / 8));
    for (let q = 0; q < n; q++) beam(m, mixP(a, b, (q + 0.42) / n), mixP(a, b, (q + 0.58) / n), 6.3, 3.4, { ...k.cast, cell: 4 });
  }
}
/** Teeth from x0 to x1 standing on y, `h` tall, a body's width apart; none inside `gaps`. */
export function row(m: Mason, r: Kit, x0: number, x1: number, y: number, h: number, o: { gap?: number; gaps?: [number, number][]; w?: number; d?: number; broken?: number } = {}) {
  const z = plane(r),
    w = o.w ?? 0.42,
    each = (o.gap ?? 1.15) + w,
    ox = r.plan.at![0],
    q = chance(m, x0, y, z, 5);
  // Counted from the world's middle, so that a tooth is the same tooth from both sides of a door.
  for (let i = Math.ceil((x0 + ox) / each); i * each < x1 + ox; i++) {
    const x = i * each - ox;
    if (o.gaps?.some(([a, b]) => x > a && x < b)) continue;
    const short = q() < (o.broken ?? 0.03);
    k.tooth(m, x, y, z, short ? h * (0.3 + q() * 0.4) : h, { w, d: o.d ?? 1.5, broken: short, tint: shade(k.hue.iron, 0.88 + q() * 0.22) });
  }
}
/** x and z from, to; its top. On two baulks the long way. */
export function gallery(m: Mason, x0: number, z0: number, x1: number, z1: number, top: number, o: { coat?: Coat; open?: string; thick?: number } = {}) {
  const [w, d] = [x1 - x0, z1 - z0],
    [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2],
    t = o.thick ?? 0.4,
    coat = o.coat ?? { ...k.cast, cell: 4 };
  c.ledge(m, x, top - t, z, w, t, d, coat, { open: o.open ?? '' });
  const long = w > d;
  // At the bottom of the room there is no room for them.
  if (top < 0.5) return;
  for (const s of [-1, 1])
    if (long) m.box(x, top - t - 0.5, z + s * d * 0.32, w - 0.3, 0.5, 0.42, { ...k.cast, cell: 5 }, 't');
    else m.box(x + s * w * 0.32, top - t - 0.5, z, 0.42, 0.5, d - 0.3, { ...k.cast, cell: 5 }, 't');
}
/** A doorway that stands in the open. */
export function porch(m: Mason, r: Pick<Kit, 'doors'>, id: string, o: { side?: number; top?: number; coat?: Coat } = {}) {
  const q = r.doors[id],
    s = o.side ?? 0.8,
    top = o.top ?? 0.9,
    coat: Coat = o.coat ?? { ...k.cast, cell: 4 };
  m.at(q.at[0], q.at[1], q.at[2], q.yaw, () => {
    for (const e of [-1, 1]) {
      m.box(e * (q.wide / 2 + s / 2), 0, 0.31, s, q.high + top, 0.58, coat, 'b');
      m.at(e * (q.wide / 2 + s / 2), q.high * 0.5, 0.6, 0, () => k.bolt(m, 0, 0, 0, s * 0.42, { wall: true }));
    }
    m.box(0, q.high, 0.31, q.wide, top, 0.58, coat);
    const t = Math.min(0.5, q.at[1] + 0.04);
    m.box(0, 0.014 - t, 0.325, q.wide + s * 2 + 0.02, t, 0.57, coat, 'b');
  });
}
export const stay = (m: Mason, a: P, b: P, r = 0.11) => {
  tube(m, [a, b], r, { ...k.iron, solid: 'metal', cell: 8 }, { n: 6 });
  for (const p of [a, b]) turned(m, p[0], p[1] - r * 1.6, p[2], [[0, r * 1.4], [r * 1.2, r * 2.4], [r * 2.4, r * 2.4], [r * 3.4, r * 1.2]], 8, deco(k.cast));
};
