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
/** The last knot. The Shed's white threads turn under the cloth beam
 * on either hand. The few that pass between its jaws already have a
 * gold edge on the far side. All measures here start at the seal. */
function knot(m: Mason, h: number, shed: boolean) {
  const iron = deco({ tex: 'reedcast', tint: 0x685054, glow: 0.22 });
  const flax = deco({ tex: 'twist', tint: 0xffebc8, glow: 0.68 });
  const tie = deco({ tex: 'twist', tint: 0xcb3025, glow: 0.86 });
  m.box(0, h + 0.36, 0.45, 6.36, 0.62, 0.76, iron);
  if (shed) {
    m.bar([-31.09, -0.81, 0.91], [19.69, -0.81, 0.91], 0.8, flax, 12);
    m.box(-5.7, -1.35, 0.94, 50.8, 0.57, 1.05, iron);
  }
  for (const s of [-1, 1]) {
    m.box(s * 3.13, -0.48, 0.51, 3.62, 0.57, 0.88, iron);
    beam(m, [s * 2.25, h + 0.47, 0.39], [s * 4.52, 0, 0.39], 0.69, 0.46, iron);
    // Take the red lashing over the head, then back round the
    // roller. Keep the space between the two posts for the seal.
    m.bar([s * 1.72, 0.21, 0.59], [s * 1.72, h + 0.61, 0.59], 0.23, tie, 6);
    m.box(s * 2.45, h + 0.26, 0.46, 0.45, 0.87, 0.86, tie);
    if (shed) {
      for (const y of [0.88, 2.32]) {
        for (const d of [-1, 1]) {
          const a = y + d * 0.12, b = y - d * 0.12, z = 0.84 + d * 0.047;
          tube(m, [[s * 1.4, a, 0.51], [s * 1.4, a, z], [s * 2.03, b, z], [s * 2.03, b, 0.51]], 0.071, flax, { n: 4, caps: false });
        }
      }
      for (let i = 0; i < 9; i++) {
        const end = 5.2 + i * (s < 0 ? 3.12 : 1.68);
        const at = (u: number): P => [
          s * (2.48 + (end - 2.48) * u), h + 0.78 - (h + 0.77) * u - (0.5 + i * 0.05) * Math.sin(Math.PI * u),
          0.62 - 0.09 * u + 0.14 * (1 - i / 8) * (1 - u),
        ];
        const yarn = i === 0 ? tie : flax;
        tube(m, [at(0), at(0.25), at(0.5), at(0.75), at(1), [s * end + s * 0.11, -0.29, 0.27]], i % 4 ? 0.067 : 0.139, yarn, { n: 6, caps: false });
        if (i % 2 === 0) {
          const roll = (r: number): P => [s * r, -0.81, 0.91];
          m.bar(roll(end - 0.23), roll(end + 0.23), 0.864, i ? iron : tie, 8);
        }
      }
    } else {
      m.bar([s * 1.78, h + 0.2, 0.75], [s * 4.38 - 0.3, 0, 0.76], 0.15, { ...flax, tint: 0xffad21, glow: 0.94 }, 5);
    }
  }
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
    if (id === 're-5') knot(m, q.high, q.face === 's');
    // Each side has its own jaw on the landing edge. Keep all of the
    // walking width on the old metal sill, including the moving last pick.
    const braid = id === 're-6';
    const band = deco({ tex: braid ? 'twist' : 'reedcast',
      tint: braid ? 0xe9b44c : id === 're-3' ? 0x754968 : 0x616574, glow: braid ? 0.62 : 0.31 });
    const lip = deco({ tex: 'reediron', tint: 0xd6ad84, glow: 0.45 });
    for (const e of [-1, 1]) {
      const x = e * (q.wide / 2 + s / 2);
      m.box(x, -0.372, 0.602, s + 0.16, 0.84, 0.88, band);
      m.box(x, 0.468, 0.39, s + 0.11, 0.13, 0.73, lip, 'b');
      if (id === 're-5') continue;
      m.box(x, -0.218, 0.89, 0.47, 0.3, 1.52, band, 'b');
      beam(m, [x, 1.27, 0.54], [x, 0.11, 1.37], 0.27, 0.24, { ...band, solid: 'metal' });
      if (id === 're-3' || braid) {
        m.box(x, 0.52, 0.632, 0.29, q.high + top - 0.54, 0.1, band, 'b');
        m.box(x, q.high + 0.32, 0.46, s + 0.08, 0.26, 0.81, band);
      }
    }
    const t = Math.min(0.5, q.at[1] + 0.04);
    m.box(0, 0.014 - t, 0.325, q.wide + s * 2 + 0.02, t, 0.57, coat, 'b');
  });
}
export const stay = (m: Mason, a: P, b: P, r = 0.11) => {
  tube(m, [a, b], r, { ...k.iron, solid: 'metal', cell: 8 }, { n: 6 });
  for (const p of [a, b]) turned(m, p[0], p[1] - r * 1.6, p[2], [[0, r * 1.4], [r * 1.2, r * 2.4], [r * 2.4, r * 2.4], [r * 3.4, r * 1.2]], 8, deco(k.cast));
};
