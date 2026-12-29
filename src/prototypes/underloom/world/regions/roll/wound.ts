/**
 * What every room of the Roll is part of: one drum of finished cloth, wound round one oak beam between the two south Posts. The axis is the
 * same line in every room, because they all ask for it here in world metres, and so is the beam: it goes by over the ballroom's door, along
 * the back of the woven town, under the names and across the floor of the Core.
 *
 *   axis      where the middle of it all is, in this room
 *   lining    a wall that is a turn of the cloth: part of a circle round the axis, open where there is a door
 *   beam      the beam itself, strapped with iron at the same places in every room
 *   slab      a floor that is some layers of cloth, with its edge to be seen
 *   flight    carpeted stairs from a point to a point, closed underneath
 */
import type { Coat, Kit, Mason, P } from '../../kits/line';
import { chance, deco, dist, lump, mix, shade, spline, tau, tube } from '../../kits/line';
import * as c from '../../kits/common';
import * as k from '../../kits/roll';
import type { Doorway } from '../../types';

export { c, k };
export type { Coat, Kit, Mason, P };
export { chance, deco, dist, lump, mix, shade, spline, tau, tube };

/** Four points, or three with one twice, turned so that `eye` sees the front of them. */
export function facing(m: Mason, q: [P, P, P, P], eye: P, coat: Coat) {
  const n = [0, 0, 0];
  let d = 0;
  for (let i = 0; i < 4; i++) {
    const [a, b] = [q[i], q[(i + 1) % 4]];
    for (let j = 0; j < 3; j++) n[j] += (a[(j + 1) % 3] - b[(j + 1) % 3]) * (a[(j + 2) % 3] + b[(j + 2) % 3]);
  }
  for (let j = 0; j < 3; j++) d += n[j] * (eye[j] - (q[0][j] + q[1][j] + q[2][j] + q[3][j]) / 4);
  const [a, b, c2, e] = d < 0 ? [q[3], q[2], q[1], q[0]] : q;
  // A corner that is there twice goes last, or it would have no side to it.
  const same = (u: P, v: P) => dist(u, v) < 1e-4;
  if (same(a, b)) m.tri(b, c2, e, coat);
  else if (same(b, c2)) m.tri(a, b, e, coat);
  else if (same(c2, e) || same(e, a)) m.tri(a, b, c2, coat);
  else m.quad(a, b, c2, e, coat);
}

/** World metres. The same as `roll` in world/frame.ts. */
export const AXIS = { y: -102, z: 116 },
  BEAM = 8.5;
export const oak: Coat = { tex: 'blackoak', tint: 0xb89c80, solid: 'wood', foot: 0, cell: 3 };
export const iron: Coat = { tex: 'iron', tint: 0x9a8a7c, solid: 'metal', foot: 0 };
/** Before the truth and after it: whether they know you. */
export const known = (r: Kit) => r.flag('#truth');
export const axis = (r: Kit): [y: number, z: number] => [AXIS.y - r.plan.at![1], AXIS.z - r.plan.at![2]];

/** A turn of the cloth as the north or south wall. The box's own wall stands behind it; between the two each door gets a short way through. */
export function lining(m: Mason, r: Kit, side: 'n' | 's', R: number, coat: Coat, o: { x0?: number; x1?: number; from?: number; to?: number; step?: number; holes?: { x0: number; x1: number; y0: number; y1: number }[]; deep?: Coat } = {}) {
  const [cy, cz] = axis(r),
    s = side === 's' ? 1 : -1,
    lim = r.d / 2 - 0.62,
    zat = (y: number) => s * Math.min(lim, s * cz + Math.sqrt(Math.max(0, R * R - (y - cy) ** 2))),
    [x0, x1] = [o.x0 ?? -r.w / 2 + 0.55, o.x1 ?? r.w / 2 - 0.55],
    [lo, hi] = [o.from ?? 0, o.to ?? r.h],
    doors = Object.values(r.doors).filter((d) => d.face === side && d.at[0] > x0 && d.at[0] < x1),
    cut = (d: Doorway) => ({ x0: d.at[0] - d.wide / 2, x1: d.at[0] + d.wide / 2, y0: d.at[1], y1: d.at[1] + d.high, door: true }),
    holes = [...doors.map(cut), ...(o.holes ?? []).map((h) => ({ ...h, door: false }))],
    ys = new Set<number>([lo, hi]),
    xs = new Set<number>([x0, x1]);
  for (const h of holes) (ys.add(Math.max(lo, h.y0)), ys.add(Math.min(hi, h.y1)), xs.add(h.x0), xs.add(h.x1));
  const n = Math.ceil((hi - lo) / (o.step ?? 2.6));
  for (let i = 1; i < n; i++) {
    const y = lo + ((hi - lo) * i) / n;
    if ([...ys].every((q) => Math.abs(q - y) > 0.7)) ys.add(y);
  }
  const Y = [...ys].sort((a, b) => a - b),
    X = [...xs].sort((a, b) => a - b),
    inner: Coat = { ...k.edge, foot: 0, ...(o.deep ?? {}) };
  for (let i = 1; i < X.length; i++)
    for (let j = 1; j < Y.length; j++) {
      const [a, b, p, q] = [X[i - 1], X[i], Y[j - 1], Y[j]],
        [mx, my] = [(a + b) / 2, (p + q) / 2];
      if (holes.some((h) => mx > h.x0 && mx < h.x1 && my > h.y0 && my < h.y1)) continue;
      const [zp, zq] = [zat(p), zat(q)];
      if (s > 0) m.quad([b, p, zp], [a, p, zp], [a, q, zq], [b, q, zq], { ...coat, foot: 0 });
      else m.quad([a, p, zp], [b, p, zp], [b, q, zq], [a, q, zq], { ...coat, foot: 0 });
    }
  for (const h of holes) {
    const wall = s * lim,
      cuts = [h.y0, ...Y.filter((y) => y > h.y0 && y < h.y1), h.y1];
    for (let j = 1; j < cuts.length; j++) {
      const [p, q] = [Math.max(lo, cuts[j - 1]), cuts[j]],
        [zp, zq] = [zat(p), zat(q)];
      if (Math.abs(wall - zp) < 0.05 && Math.abs(wall - zq) < 0.05) continue;
      const west: [P, P, P, P] = [[h.x0, p, zp], [h.x0, p, wall], [h.x0, q, wall], [h.x0, q, zq]],
        east: [P, P, P, P] = [[h.x1, p, wall], [h.x1, p, zp], [h.x1, q, zq], [h.x1, q, wall]];
      const back = (f: [P, P, P, P]): [P, P, P, P] => [f[1], f[0], f[3], f[2]];
      m.quad(...(s > 0 ? back(west) : west), inner);
      m.quad(...(s > 0 ? back(east) : east), inner);
    }
    const zt = zat(h.y1),
      zb = zat(h.y0),
      e = 0.012;
    if (Math.abs(wall - zt) > 0.05) m.quad([h.x0, h.y1, Math.min(zt, wall)], [h.x1, h.y1, Math.min(zt, wall)], [h.x1, h.y1, Math.max(zt, wall)], [h.x0, h.y1, Math.max(zt, wall)], inner);
    if (h.y0 > 0.05 && Math.abs(wall - zb) > 0.05) m.quad([h.x0, h.y0 + e, Math.max(zb, wall)], [h.x1, h.y0 + e, Math.max(zb, wall)], [h.x1, h.y0 + e, Math.min(zb, wall)], [h.x0, h.y0 + e, Math.min(zb, wall)], { ...inner, tint: shade(k.hue.edge, 1.2) });
  }
  return zat;
}

/** The part of the beam that is in this room, whole or cut by its walls. */
export function beam(m: Mason, r: Kit, o: { x0?: number; x1?: number; R?: number; n?: number } = {}) {
  const [cy, cz] = axis(r),
    R = o.R ?? BEAM,
    n = o.n ?? 26,
    [x0, x1] = [o.x0 ?? -r.w / 2 + 0.6, o.x1 ?? r.w / 2 - 0.6],
    zl = r.d / 2 - 0.62,
    ox = r.plan.at![0],
    p = (a: number, q: number): [number, number] => [cy + Math.sin(a) * q, cz + Math.cos(a) * q],
    keep = ([y, z]: [number, number]) => y > -0.4 && y < r.h + 0.4 && Math.abs(z) < zl + 1.6,
    ring = (a: number, b: number, q: number, coat: Coat, ends = false) => {
      for (let i = 0; i < n; i++) {
        const [u, v] = [p((i / n) * tau, q), p(((i + 1) / n) * tau, q)];
        if (!keep(u) && !keep(v)) continue;
        if (ends && [u, v].some(([y, z]) => y > r.h - 0.7 || Math.abs(z) > zl - 0.05)) continue;
        const clip = ([y, z]: [number, number]): [number, number] => [Math.max(0, Math.min(r.h - 0.62, y)), Math.max(-zl, Math.min(zl, z))],
          [cu, cv] = [clip(u), clip(v)];
        m.quad([a, ...cu], [b, ...cu], [b, ...cv], [a, ...cv], coat);
        if (ends) for (const x of [a, b]) m.quad([x, ...cu], [x, ...clip(p((i / n) * tau, BEAM - 0.1))], [x, ...clip(p(((i + 1) / n) * tau, BEAM - 0.1))], [x, ...cv], { ...coat, cell: 6, double: true });
      }
    };
  ring(x0, x1, R, { ...oak, cell: 4 });
  // An iron strap every twelve metres of the world, so that it is the same one in the next room.
  for (let X = Math.ceil((x0 + ox) / 12) * 12; X < x1 + ox - 1; X += 12) if (X - ox > x0 + 0.2) ring(X - ox, X - ox + 0.9, R + 0.16, { ...iron, cell: 5 }, true);
  return { y: cy, z: cz, R };
}

/** Some layers of cloth to stand on: x and z from, to; its top; how thick. `open`: sides that go into something. */
export function slab(m: Mason, x0: number, z0: number, x1: number, z1: number, top: number, thick: number, o: { top?: Coat; side?: Coat; open?: string; hem?: boolean } = {}) {
  const [w, d] = [x1 - x0, z1 - z0],
    [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
  m.box(x, top - thick, z, w, thick, d, { ...k.edge, foot: 0, ...(o.side ?? {}) }, o.open ?? '', o.top ?? k.floor);
  if (o.hem === false) return;
  const y = top + 0.02,
    t = 0.05,
    g = deco({ ...k.gilt, uv: 0.4 });
  for (const [side, a, b] of [['s', [x0, y, z1], [x1, y, z1]], ['n', [x0, y, z0], [x1, y, z0]], ['e', [x1, y, z0], [x1, y, z1]], ['w', [x0, y, z0], [x0, y, z1]]] as [string, P, P][]) if (!o.open?.includes(side)) tube(m, [a, b], t, g, { n: 5, caps: false });
}

/** From a to b, the middles of its foot and its head, with a carpet and gilt rods. */
export function flight(m: Mason, a: P, b: P, w: number, o: { carpet?: number; step?: number; coat?: Coat; deep?: number; rods?: boolean; runner?: Coat } = {}) {
  const run = Math.hypot(b[0] - a[0], b[2] - a[2]),
    rise = b[1] - a[1],
    n = Math.max(1, Math.round(rise / (o.step ?? 0.34))),
    [h, d] = [rise / n, run / n],
    cw = Math.min(w - 0.7, o.carpet ?? 2.4) / 2,
    W = w / 2,
    deep = o.deep ?? 0.7,
    wood: Coat = { ...oak, tint: 0xc8a884, cell: 4, ...(o.coat ?? {}) },
    pile = deco({ tex: 'staircarpet', tint: k.hue.velvet, cell: 3, ...o.runner });
  m.at(a[0], a[1], a[2], Math.atan2(b[0] - a[0], b[2] - a[2]), () => {
    for (let i = 0; i < n; i++) {
      const [y0, y1, z0, z1] = [h * i, h * (i + 1), d * i, d * (i + 1)],
        v = (i * (h + d)) / 2;
      m.quad([W, y0, z0], [-W, y0, z0], [-W, y1, z0], [W, y1, z0], { ...wood, tint: shade(wood.tint!, 0.88) });
      m.quad([W, y1, z0], [-W, y1, z0], [-W, y1, z1], [W, y1, z1], wood);
      m.quad([cw, y0 + 0.02, z0 - 0.02], [-cw, y0 + 0.02, z0 - 0.02], [-cw, y1 + 0.02, z0 - 0.02], [cw, y1 + 0.02, z0 - 0.02], pile, [[0, v], [1, v], [1, v + h / 2], [0, v + h / 2]]);
      m.quad([cw, y1 + 0.02, z0 - 0.02], [-cw, y1 + 0.02, z0 - 0.02], [-cw, y1 + 0.02, z1], [cw, y1 + 0.02, z1], pile, [[0, v + h / 2], [1, v + h / 2], [1, v + (h + d) / 2], [0, v + (h + d) / 2]]);
      if ((o.rods ?? true) && i % 2 === 0) m.quad([cw + 0.12, y0 + 0.02, z0 - 0.045], [-cw - 0.12, y0 + 0.02, z0 - 0.045], [-cw - 0.12, y0 + 0.1, z0 - 0.045], [cw + 0.12, y0 + 0.1, z0 - 0.045], deco({ ...k.gilt, uv: 0.4, tint: 0xf4dca0 }));
    }
    const under: Coat = { ...k.edge, foot: 0 };
    m.quad([-W, 0, 0], [W, 0, 0], [W, rise - deep, run], [-W, rise - deep, run], { ...under, cell: 3 });
    for (const s of [-1, 1]) {
      const f: [P, P, P, P] = [[s * W, 0, 0], [s * W, rise - deep, run], [s * W, rise, run], [s * W, h * 0.9, 0]];
      m.quad(...(s < 0 ? f : ([f[1], f[0], f[3], f[2]] as [P, P, P, P])), { ...under, cell: 3 });
    }
  });
}

/** Marks of the plan's things, by their ids. */
export const put = (r: Kit, id: string, x: number, y: number, z: number, yaw = 0) => r.mark(id, x, y, z, yaw);

/** A tapestry on one of the room's own walls: `at` along it, its rail at y, `w` wide and `h` down. */
export function drape(m: Mason, r: Kit, side: 'n' | 's' | 'e' | 'w', at: number, y: number, w: number, h: number, tint?: number) {
  const x = r.w / 2 - 1.05,
    z = r.d / 2 - 1.05,
    o = { rail: true, tint, fold: 0.12 };
  if (side === 'n') k.hanging(m, [at - w / 2, y, -z], [at + w / 2, y, -z], h, o);
  else if (side === 's') k.hanging(m, [at + w / 2, y, z], [at - w / 2, y, z], h, o);
  else if (side === 'e') k.hanging(m, [x, y, at - w / 2], [x, y, at + w / 2], h, o);
  else k.hanging(m, [-x, y, at + w / 2], [-x, y, at - w / 2], h, o);
}
/** Where something has eaten through a turn: a round hole, black, with the ends of the next turn's threads across its lip. Flat on a wall, facing `yaw`. */
export function bite(m: Mason, x: number, y: number, z: number, yaw: number, R: number) {
  const n = 14,
    c = chance(m, x, y, z, 77),
    rim = Array.from({ length: n }, (_, i) => R * (0.93 + c() * 0.12) * (i % 2 ? 1 : 0.96)),
    on = (i: number, q: number, out: number): P => [Math.sin((i / n) * tau) * rim[i % n] * q, Math.cos((i / n) * tau) * rim[i % n] * q, out];
  m.at(x, y, z, yaw, () => {
    for (let i = 0; i < n; i++) {
      m.tri([0, 0, 0.03], on(i + 1, 0.92, 0.03), on(i, 0.92, 0.03), deco({ tex: 'plain', tint: 0x0d0807, cell: 99 }));
      m.quad(on(i, 1.06, 0.02), on(i, 0.88, 0.09), on(i + 1, 0.88, 0.09), on(i + 1, 1.06, 0.02), deco({ ...k.edge, tint: 0xe6c8a4, cell: 99 }));
      if (c() < 0.4) m.bar(on(i, 0.98, 0.06), [Math.sin((i / n) * tau) * R * 0.6, Math.cos((i / n) * tau) * R * (0.6 + c() * 0.2) - 0.1, 0.12], 0.018, deco({ tex: 'plain', tint: 0xc8a070 }), 4);
    }
  });
}
