/**
 * The Mothwood: the mill's linen store, forgotten, on its shelves against the west wall. Blue-black cloth folded and hung, eaten to lace;
 * small cold lights; the only warm thing is a mushroom. What bears a floor here: shelves (rack), stacks of folded linen, trunks of
 * gathered cloth on hooks, and the wall. Hang a fold from something: a rail, a shelf, or hooks (`rail: true` draws the rail).
 *
 *   rack        3-40 m wide, any height     the store itself: uprights, shelf boards, brackets; its shelves are floors. `cloth` 0..1 how full
 *   stack       2-20 m wide, 0.4-6 m tall   folded linen in a pile, rounded folds to the front: ground, terraces, cliffs. `step` staggers it into stairs
 *   trunk       0.6-6 m thick, any height   a cloth gathered into a column, flared at the foot, hung on a ring of hooks
 *   fold        any length, any height      hanging cloth in deep pleats, solid; `eaten` 0..1 gives lace you can see (and shoot a line) through
 *   canopy      any w x d                   a sheet sagging overhead, tied at its corners, with holes and light through them
 *   mushroom    0.2-8 m wide                stem, cap to stand on, lit gills; over 1 m it lights the ground. The accent of the place
 *   bracketCap  0.5-4 m out                 half a mushroom out of a wall: a step
 *   button      0.5-8 m wide                horn, four holes, a rim; lying, leaning (`tilt`) or standing: floor, table, door, shield
 *   grubCase    0.4-5 m long                a house a grub made, of silk and what it found; standing, lying or hanging
 *   silk        any span                    web between two points, gives a little
 *   cocoon      0.4-5 m                     hung from a thread
 *   stitches    any length                  madder thread in and out of cloth, each big enough for a rung (Tinea's doors, and mends)
 *   sewnDoor    2-5 m wide                  a door in a fold, sewn shut in red
 *   moonHole    2-14 m wide                 a round hole eaten through, with light standing in it
 *   bellGlass   1.5-8 m tall                a dome of glass with a candle or whatever you draw in it
 *   lanternPost 2-5 m                       a real lamp on a hook, warm; `cold` is the other kind
 *   eyes        -                           pairs of small lights that are looking
 *   stallTable  2-3 m                       a Tatter's counter: a button on a mushroom, with things in rows on it
 *   scallop     any line                    the eaten edge along the lip of a ledge
 *   nook        2-5 m                       a cluster to scatter: 'mushrooms', 'buttons', 'cases', 'linen'
 *
 * Coats: `floor` (damask, trodden), `linen`, `wall`, `wood`; `bears` for world/kits/bearers.ts. Textures: damask eaten silk gill capskin
 * buttonhorn scraps grubcase wing. See them: tools/underloom/kit-sheet.mjs moth pieces
 */
import { beam, chance, deco, dist, drape, mix, mixP, pick, ring, shade, spline, tau, tilted, tube, turned, type Coat, type Kit, type Mason, type P } from './line';
import type { Bearer } from './bearers';
import { lamp, ledge } from './common';
export { deco, shade } from './line';

export const hue = { cloth: 0x8a9ab8, deep: 0x5f6f90, pale: 0xb4c2d4, plum: 0x7d7698, green: 0x748f98, wood: 0x8b8078, silk: 0xc8d6e2, horn: 0xcabfa6, cap: 0xc98a52, gill: 0xffa765, cold: 0x9fd0ff, moon: 0xe4f0ff, lamp: 0xffc98a, thread: 0xa83a30 };
export const floor: Coat = { tex: 'damask', tint: 0xb4bfd2, solid: 'cloth', foot: 0 };
export const linen: Coat = { tex: 'damask', tint: hue.cloth, solid: 'cloth', foot: 0.2 };
export const wall: Coat = { tex: 'scraps', tint: 0x8794ac, solid: 'cloth', foot: 0.3 };
export const wood: Coat = { tex: 'blackoak', tint: hue.wood, solid: 'wood', foot: 0.1 };
export const bears: Bearer = { wood, iron: { tex: 'girder', tint: 0x6c7484, solid: 'metal' }, rope: { tex: 'twist', tint: 0x8f9bb0, solid: false } };
const cloths = [hue.cloth, hue.deep, hue.plum, hue.green, 0x7184a6];

/** Pile of folded cloth, its fold to +z. Top middle of the FRONT edge row at (x, y+h, z); y is its foot. */
export function stack(m: Mason, x: number, y: number, z: number, w: number, h: number, d: number, o: { yaw?: number; n?: number; step?: number; tints?: readonly number[]; tex?: string; lip?: boolean } = {}) {
  const n = o.n ?? Math.max(1, Math.round(h / 0.62)),
    t = h / n,
    r = chance(m, x, y, z, 81),
    tints = o.tints ?? cloths;
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (let i = 0; i < n; i++) {
      const y0 = i * t,
        back = (o.step ?? 0) * i,
        out = back ? 0 : (r() - 0.5) * 0.24,
        ww = w - (back ? 0 : r() * 0.4),
        D = d - back,
        z0 = -back + out,
        tint = shade(tints[Math.floor(r() * tints.length)], 0.9 + r() * 0.2),
        c: Coat = { ...linen, tex: o.tex ?? 'damask', tint, cell: 3 },
        q = Math.min(0.24, t * 0.5),
        X = (r() - 0.5) * 0.14;
      // The fold: a round nose; behind it a slab that is a little less high, so each cloth casts on the next.
      const nose: [number, number][] = [[0, -q], [-0.12 * t, -q * 0.1], [t * 0.2, 0.02], [t * 0.62, 0.03], [t * 0.93, -q * 0.25], [t, -q * 1.1]];
      m.box(X, y0, z0 - q - (D - q) / 2, ww, t, D - q, c, 's');
      for (let k = 1; k < nose.length; k++) {
        const [a0, b0] = nose[k - 1],
          [a1, b1] = nose[k];
        m.quad([X - ww / 2, y0 + a0, z0 + b0], [X + ww / 2, y0 + a0, z0 + b0], [X + ww / 2, y0 + a1, z0 + b1], [X - ww / 2, y0 + a1, z0 + b1], { ...c, solid: k === 3 ? 'cloth' : false, tint: k === nose.length - 1 ? shade(tint, 1.3) : k < 2 ? shade(tint, 0.6) : tint }, [[0, (k - 1) * 0.06], [ww / 3, (k - 1) * 0.06], [ww / 3, k * 0.06], [0, k * 0.06]]);
      }
      // The ends show the leaves of the fold.
      for (const s of [-1, 1]) for (const e of [0.33, 0.66]) m.quad([X + (s * ww) / 2 + s * 0.015, y0 + t * (e - 0.05), z0 - q], [X + (s * ww) / 2 + s * 0.015, y0 + t * (e - 0.05), z0 - D], [X + (s * ww) / 2 + s * 0.015, y0 + t * (e + 0.05), z0 - D], [X + (s * ww) / 2 + s * 0.015, y0 + t * (e + 0.05), z0 - q], deco({ tint: 0x10131c, double: true }));
    }
  });
}
/** Middle of its back's foot at (x,y,z), shelves toward +z, a shelf every `lift`. Uprights and brackets are drawn, and they go up to h. */
export function rack(m: Mason, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; deep?: number; lift?: number; bay?: number; cloth?: number; from?: number; miss?: number[]; back?: boolean } = {}) {
  const deep = o.deep ?? 4,
    lift = o.lift ?? 5,
    bays = Math.max(1, Math.round(w / (o.bay ?? 6))),
    t = Math.min(0.7, 0.24 + lift * 0.05),
    r = chance(m, x, y, z, 83),
    c: Coat = { ...wood, cell: 4 };
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (let i = 0; i <= bays; i++) for (const Z of [t / 2, deep - t / 2]) m.box((i / bays - 0.5) * (w - t), 0, Z, t, h, t, c);
    if (o.back ?? true) m.quad([-w / 2, 0, 0.02], [w / 2, 0, 0.02], [w / 2, h, 0.02], [-w / 2, h, 0.02], { ...wall, tint: 0x55617a, cell: 6 });
    for (let j = 0; (o.from ?? lift) + j * lift <= h; j++) {
      const Y = (o.from ?? lift) + j * lift;
      for (let i = 0; i < bays; i++) {
        if (o.miss?.includes(j * bays + i)) continue;
        const X = ((i + 0.5) / bays - 0.5) * (w - t),
          bw = (w - t) / bays;
        ledge(m, X, Y - 0.3, deep / 2, bw, 0.3, deep + 0.24, { ...c, foot: 0 }, { lip: 0xb9c2d0, open: 'nwe' });
        beam(m, [X - bw / 2 + t / 2, Y - t * 1.9, deep - t / 2], [X - bw / 2 + t * 1.8, Y - 0.32, deep - t / 2], t * 0.4, t * 0.5, deco(c));
        beam(m, [X + bw / 2 - t / 2, Y - t * 1.9, deep - t / 2], [X + bw / 2 - t * 1.8, Y - 0.32, deep - t / 2], t * 0.4, t * 0.5, deco(c));
        if (r() < (o.cloth ?? 0.6)) {
          const hh = Math.min(lift - 1.2, 0.8 + r() * lift * 0.5);
          stack(m, X + (r() - 0.5) * bw * 0.1, Y, deep * 0.62, bw - t * 1.4, hh, deep * 0.56);
        }
      }
    }
  });
}
/** Foot middle at (x,y,z). */
export function trunk(m: Mason, x: number, y: number, z: number, thick: number, h: number, o: { tint?: number; flare?: number; top?: number; n?: number; hook?: boolean; lean?: P; tex?: string } = {}) {
  const r = chance(m, x, y, z, 87),
    lobes = o.n ?? Math.max(5, Math.min(11, Math.round(4 + thick * 1.3))),
    seg = lobes * 2,
    R = thick / 2,
    flare = o.flare ?? 1.75,
    head = o.top ?? 1.25,
    twist = (r() - 0.5) * 0.9,
    c: Coat = { ...linen, tex: o.tex ?? 'damask', tint: o.tint ?? pick(r, cloths), cell: Math.max(2, thick * 0.7) },
    size = 3,
    lean = o.lean ?? [0, 0, 0],
    phase = r() * tau,
    amp = Array.from({ length: lobes }, () => 0.75 + r() * 0.5),
    rows = Math.max(4, Math.min(12, Math.round(h / (thick * 1.1 + 0.6)))),
    prof = (t: number) => 1 + (flare - 1) * Math.max(0, 1 - (t * h) / (thick * 1.3)) ** 2 + (head - 1) * Math.max(0, 1 - ((1 - t) * h) / (thick * 1.2)) ** 2,
    // More rows where it flares.
    ts = Array.from({ length: rows + 1 }, (_, i) => i / rows).flatMap((t, i) => (i === 0 ? [0, Math.min(0.06, (thick * 0.35) / h)] : i === rows ? [Math.max(0.94, 1 - (thick * 0.35) / h), 1] : [t])),
    at = (i: number, t: number): P => {
      const deepest = i % 2,
        k = Math.floor((i % seg) / 2),
        a = (i / seg) * tau + phase + twist * t,
        q = R * prof(t) * (deepest ? 0.68 : amp[k] * (1 + 0.12 * Math.max(0, 1 - t * 4)));
      return [x + Math.sin(a) * q + lean[0] * t, y + t * h, z + Math.cos(a) * q + lean[2] * t];
    };
  for (let j = 1; j < ts.length; j++)
    for (let i = 0; i < seg; i++) {
      const round = (thick * 3.6) / size,
        u0 = (i / seg) * Math.max(1, Math.round(round)),
        u1 = ((i + 1) / seg) * Math.max(1, Math.round(round));
      // Valleys are dark, and it lets go of the light on the way down.
      m.quad(at(i, ts[j - 1]), at(i + 1, ts[j - 1]), at(i + 1, ts[j]), at(i, ts[j]), { ...c, tint: shade(c.tint!, i % 2 ? 0.8 : 1.06) }, [[u0, (ts[j - 1] * h) / size], [u1, (ts[j - 1] * h) / size], [u1, (ts[j] * h) / size], [u0, (ts[j] * h) / size]]);
    }
  if (o.hook ?? false) {
    const top: P = [x + lean[0], y + h, z + lean[2]];
    tube(m, ring(...top, R * 0.9, { n: 12 }), 0.09, deco({ ...bears.iron, solid: false }), { n: 5, caps: false });
    for (let i = 0; i < 4; i++) tube(m, spline([[top[0] + Math.sin(i * 1.57) * R * 0.9, top[1], top[2] + Math.cos(i * 1.57) * R * 0.9], [top[0] + Math.sin(i * 1.57) * R * 0.5, top[1] + thick * 0.5, top[2] + Math.cos(i * 1.57) * R * 0.5], [top[0], top[1] + thick * 0.9, top[2]]], 5), 0.06, deco({ ...bears.iron, solid: false }), { n: 4 });
  }
}
/** Cloth hanging from the line a-b (its top), down `h`. Pleats `deep` metres deep, one per `every`. */
export function fold(m: Mason, a: P, b: P, h: number, o: { deep?: number; every?: number; tint?: number; eaten?: number; tex?: string; rail?: boolean; solid?: boolean; hem?: boolean } = {}) {
  const long = dist(a, b),
    n = Math.max(2, Math.round(long / (o.every ?? 1.5))),
    r = chance(m, ...a, 89),
    deep = o.deep ?? 0.5,
    yaw = Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2,
    nx = Math.sin(yaw),
    nz = Math.cos(yaw),
    tint = o.tint ?? hue.cloth,
    lace = (o.eaten ?? 0) > 0,
    c: Coat = { ...linen, tex: o.tex ?? (lace ? 'eaten' : 'damask'), tint, double: true, cell: 4, solid: (o.solid ?? true) ? 'cloth' : false },
    jit = Array.from({ length: n * 2 + 1 }, () => r() - 0.5),
    nv = Math.max(2, Math.round(h / 4)),
    at = (i: number, t: number): P => {
      const p = mixP(a, b, (i + (i % (n * 2) ? jit[i] * 0.5 : 0)) / (n * 2)),
        k = (i % 2 ? 1 : -1) * deep * (0.35 + 0.65 * t) * (1 + jit[i] * 0.5) * 0.5 + jit[(i + 1) % jit.length] * 0.3 * t;
      return [p[0] + nx * k, p[1] - h * t - (t === 1 ? jit[i] * 0.5 + 0.2 : 0), p[2] + nz * k];
    };
  for (let i = 0; i < n * 2; i++)
    for (let j = 0; j < nv; j++) {
      const t0 = j / nv,
        t1 = (j + 1) / nv,
        u0 = ((i / (n * 2)) * long * 1.12) / 3,
        u1 = (((i + 1) / (n * 2)) * long * 1.12) / 3,
        // The top stays whole if it is only a little eaten.
        whole = lace && r() > (o.eaten ?? 0) + t1 * 0.4;
      m.quad(at(i, t1), at(i + 1, t1), at(i + 1, t0), at(i, t0), { ...c, tex: whole ? 'damask' : c.tex, tint: shade(tint, (i % 2 ? 1.08 : 0.8) * (0.86 + 0.14 * (1 - t0))) }, [[u0, (-h * t1) / 3], [u1, (-h * t1) / 3], [u1, (-h * t0) / 3], [u0, (-h * t0) / 3]]);
    }
  if (o.rail) {
    const up = (p: P, k: number, e: number): P => [p[0] + ((b[0] - a[0]) / long) * e, p[1] + k, p[2] + ((b[2] - a[2]) / long) * e];
    m.bar(up(a, 0.22, -0.5), up(b, 0.22, 0.5), 0.12, { ...bears.iron, tex: 'iron' }, 7);
    m.hold(up(a, 0.22, 0), up(b, 0.22, 0), 'cable');
    for (let i = 0; i <= n; i++) {
      const p = mixP(a, b, i / n);
      m.at(p[0], p[1] + 0.14, p[2], yaw + Math.PI / 2, () => tube(m, ring(0, 0, 0, 0.24, { up: true, n: 8 }), 0.03, deco({ ...bears.iron, solid: false }), { n: 4, caps: false }));
    }
  }
}
/** Sheet over your head: its middle at (x,y,z), sagging; corners `rise` higher. `holes` lets light down. */
export function canopy(m: Mason, r: Kit | null, x: number, y: number, z: number, w: number, d: number, o: { rise?: number; tint?: number; light?: number; power?: number; eaten?: boolean; shafts?: number } = {}) {
  const rise = o.rise ?? 3,
    c = chance(m, x, y, z, 91),
    p1 = c() * 6,
    f = (u: number, v: number): P => {
      const a = u * 2 - 1,
        b = v * 2 - 1;
      return [x + (a * w) / 2, y + rise * (a * a * 0.5 + b * b * 0.5) + Math.sin(a * 5 + p1) * 0.5 + Math.sin(b * 7 + a * 3) * 0.4, z - (b * d) / 2];
    };
  drape(m, Math.max(4, Math.round(w / 3)), Math.max(4, Math.round(d / 3)), f, { tex: (o.eaten ?? true) ? 'eaten' : 'damask', tint: o.tint ?? hue.deep, uv: 6 }, { wide: w, high: d });
  if (o.light !== undefined || (o.eaten ?? true)) {
    const n = o.shafts ?? Math.max(1, Math.round((w * d) / 170)),
      color = o.light ?? hue.cold;
    for (let i = 0; i < n; i++) {
      const q = f(0.2 + c() * 0.6, 0.2 + c() * 0.6);
      r?.mark?.('shaft', q[0], q[1], q[2]);
      m.lamp(q[0], q[1] - 4, q[2], color, 12, o.power ?? 0.8);
    }
  }
}
/** Foot at (x,y,z); `w` is the cap's width. */
export function mushroom(m: Mason, r: Kit | null, x: number, y: number, z: number, w: number, o: { h?: number; lit?: number; tint?: number; lean?: number; yaw?: number; solid?: boolean; flat?: boolean } = {}) {
  const c = chance(m, x, y, z, 93),
    h = o.h ?? w * (0.7 + c() * 0.5),
    R = w / 2,
    s = R * 0.22,
    n = w > 2.4 ? 14 : w > 0.8 ? 10 : 7,
    lit = o.lit ?? 1,
    tint = o.tint ?? shade(hue.cap, 0.85 + c() * 0.3),
    solid = (o.solid ?? w > 0.9) ? ('cork' as const) : (false as const),
    thick = w * (o.flat ? 0.16 : 0.26);
  tilted(m, x, y, z, o.yaw ?? c() * tau, o.lean ?? (c() - 0.3) * 0.16, 0, () => {
    turned(m, 0, -0.06, 0, [[0, s * 1.7], [h * 0.12, s * 1.1], [h * 0.6, s * 0.82], [h * 0.9, s * 1.1]], Math.max(5, n - 4), { tex: 'silk', tint: 0xd8d2cc, uv: Math.max(0.5, w * 0.6), solid }, { caps: false });
    // Ring on the stem.
    if (w > 0.6) turned(m, 0, h * 0.62, 0, [[0, s * 1.5], [s * 0.3, s * 0.9]], n, deco({ tex: 'silk', tint: 0xe4dcd0, double: true, uv: 0.6 }), { caps: false });
    // Gills: a shallow funnel under the cap, lit from in it.
    turned(m, 0, h * 0.84, 0, [[thick * 0.12, R * 0.97], [thick * 0.3, R * 0.6], [thick * 0.22, s]], n, { tex: 'gill', tint: mixHue(0x6a4a3c, hue.gill, lit), glow: lit * 0.85, solid: false, uv: Math.max(0.4, w * 0.4), cell: 99 }, { inner: true, caps: false });
    turned(m, 0, h * 0.84, 0, [[thick * 0.1, R * 0.95], [thick * 0.26, R], [thick * 0.62, R * 0.86], [thick * 0.9, R * 0.5], [thick, R * 0.16]], n, { tex: 'capskin', tint, solid, uv: Math.max(0.5, w * 0.5) }, { caps: 'top' });
  });
  if (w > 1 && lit > 0.2) {
    m.lamp(x, y + h * 0.6, z + 0.01, hue.gill, 3 + w * 2.4, 0.9 * lit);
    r?.halo?.(x, y + h * 0.78, z, hue.gill, w * 1.5, 0.22 * lit, 0.2);
  }
}
const mixHue = (a: number, b: number, t: number) => [16, 8, 0].reduce((v, s) => v | (Math.round(mix((a >> s) & 255, (b >> s) & 255, t)) << s), 0);
/** Half a mushroom out of a wall facing +z, its top at y. */
export function bracketCap(m: Mason, r: Kit | null, x: number, y: number, z: number, out: number, o: { yaw?: number; lit?: number; tint?: number; w?: number } = {}) {
  const n = 9,
    w = (o.w ?? out * 2.1) / 2,
    t = out * 0.24,
    lit = o.lit ?? 0.8,
    c: Coat = { tex: 'capskin', tint: o.tint ?? hue.cap, solid: 'cork', uv: Math.max(0.6, out), cell: 99 },
    at = (i: number, k: number, yy: number): P => [-Math.cos((i / n) * Math.PI) * w * k, yy, Math.sin((i / n) * Math.PI) * out * k];
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.poly(Array.from({ length: n + 1 }, (_, i) => at(i, 0.84, 0)), { ...c, tint: shade(c.tint!, 1.1) });
    for (let i = 0; i < n; i++) {
      const u = [i / 4, (i + 1) / 4];
      m.quad(at(i, 1, -t * 0.45), at(i + 1, 1, -t * 0.45), at(i + 1, 0.84, 0), at(i, 0.84, 0), c, [[u[0], 0], [u[1], 0], [u[1], 0.3], [u[0], 0.3]]);
      m.quad(at(i, 0.94, -t * 0.7), at(i + 1, 0.94, -t * 0.7), at(i + 1, 1, -t * 0.45), at(i, 1, -t * 0.45), { ...c, solid: false, tint: shade(c.tint!, 1.5) }, [[u[0], 0], [u[1], 0], [u[1], 0.1], [u[0], 0.1]]);
      m.quad(at(i, 0.15, -t * 2.2), at(i + 1, 0.15, -t * 2.2), at(i + 1, 0.94, -t * 0.7), at(i, 0.94, -t * 0.7), { tex: 'gill', tint: mixHue(0x6a4a3c, hue.gill, lit), glow: lit * 0.8, cell: 99 }, [[i / n, 0], [(i + 1) / n, 0], [(i + 1) / n, 0.9], [i / n, 0.9]]);
    }
  });
  if (lit > 0.2) {
    const k = o.yaw ?? 0;
    m.lamp(x + Math.sin(k) * out * 0.7, y - t * 3, z + Math.cos(k) * out * 0.7, hue.gill, 3 + out * 3, 0.7 * lit);
    r?.halo?.(x + Math.sin(k) * out * 0.6, y - t * 1.6, z + Math.cos(k) * out * 0.6, hue.gill, out * 1.7, 0.2 * lit, 0.2);
  }
}
/** Lying with its top at y + thickness; `tilt` leans it (radians), about its middle. */
export function button(m: Mason, x: number, y: number, z: number, w: number, o: { yaw?: number; tilt?: number; tint?: number; thick?: number; holes?: 2 | 4; thread?: number; solid?: boolean } = {}) {
  const R = w / 2,
    t = o.thick ?? w * 0.1,
    n = w > 3 ? 20 : w > 1.2 ? 14 : 10,
    c: Coat = { tex: 'buttonhorn', tint: o.tint ?? hue.horn, solid: (o.solid ?? true) ? 'drum' : false, uv: Math.max(0.8, w * 0.7) },
    k = o.tilt ?? 0;
  tilted(m, x, y + Math.sin(Math.abs(k)) * R * 0.98, z, o.yaw ?? 0, k, 0, () => {
    turned(m, 0, 0, 0, [[0, R * 0.8], [t * 0.3, R * 0.97], [t * 0.8, R], [t * 1.15, R * 0.93], [t * 1.15, R * 0.84], [t * 0.86, R * 0.78]], n, c);
    turned(m, 0, t * 1.0, 0, [[0.012, R * 0.93], [0.02, R * 0.86]], n, { ...c, solid: false, tint: shade(c.tint!, 1.35) }, { caps: false });
    const q = o.holes === 2 ? [[-1, 0], [1, 0]] : [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [a, b] of q) {
      m.at(a * R * 0.2, t * 0.86 + 0.012, b * R * 0.2, 0, () => (m.poly(Array.from({ length: 8 }, (_, i): P => [Math.sin((i / 8) * tau) * R * 0.115, 0, Math.cos((i / 8) * tau) * R * 0.115]), deco({ tint: shade(c.tint!, 1.3) })), m.poly(Array.from({ length: 8 }, (_, i): P => [Math.sin((i / 8) * tau) * R * 0.095, 0.006, Math.cos((i / 8) * tau) * R * 0.095]), deco({ tint: 0x0c0e14 }))));
    }
    if (o.thread) for (const s of [-1, 1]) tube(m, spline([[-R * 0.2, t * 0.8, s * R * 0.2], [0, t + R * 0.09, 0], [R * 0.2, t * 0.8, -s * R * 0.2]], 6), R * 0.06, deco({ tex: 'twist', uv: 0.5, tint: o.thread }), { n: 5 });
  });
}
/** A tapering tube of silk and findings: mouth up. `lie` lays it down along +z, `hang` turns it over, tied at (x,y,z). */
export function grubCase(m: Mason, r: Kit | null, x: number, y: number, z: number, long: number, o: { yaw?: number; lie?: boolean; hang?: boolean; lit?: boolean; tint?: number } = {}) {
  const c = chance(m, x, y, z, 97),
    R = long * 0.2,
    n = 9,
    bits = Math.round(8 + long * 3);
  tilted(m, x, y + (o.lie ? R * 0.9 : 0), z, o.yaw ?? c() * tau, o.lie ? Math.PI / 2 : o.hang ? Math.PI : (c() - 0.5) * 0.16, 0, () => {
    const bend = (c() - 0.5) * long * 0.2,
      pts = spline([[0, 0, 0], [bend * 0.4, long * 0.35, 0], [bend, long * 0.7, 0], [bend * 1.5, long, 0]], 8);
    tube(m, pts, (t) => R * (0.5 + 0.55 * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI * 0.62)) * (1 + 0.08 * Math.sin(t * 40)), { tex: 'grubcase', tint: o.tint ?? 0xa9b4c4, solid: 'cloth', cell: 99, uv: Math.max(0.6, R * 2) }, { n });
    const end = pts[pts.length - 1];
    turned(m, end[0], end[1] + 0.01, end[2], [[0, R * 0.62], [0.02, R * 0.1]], n, deco({ tint: o.lit ? hue.gill : 0x0c0e14, glow: o.lit ? 0.7 : 0 }));
    // What it could find: buttons, bones, tabs.
    for (let i = 0; i < bits; i++) {
      const t = 0.08 + c() * 0.84,
        p = pts[Math.round(t * (pts.length - 1))],
        a = c() * tau,
        q = R * (0.5 + 0.55 * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI * 0.62)) + 0.01,
        s = (0.06 + c() * 0.09) * Math.sqrt(long);
      m.at(p[0] + Math.sin(a) * q, p[1], p[2] + Math.cos(a) * q, a, () =>
        i % 3 ? tilted(m, 0, 0, 0, 0, Math.PI / 2, 0, () => turned(m, 0, 0, 0, [[0, s], [s * 0.3, s * 0.9]], 6, deco({ tex: 'buttonhorn', uv: 0.6, tint: pick(c, [0xcabfa6, 0x9c7f64, 0x8f9aa8, 0xb98a7c]) }))) : m.bar([0, -s, 0.02], [s * 0.5, s * 1.6, 0.03], s * 0.24, deco({ tex: 'bone', uv: 0.6, tint: 0xd8d0bc }), 4),
      );
    }
  });
  if (o.lit) r?.halo?.(x, y + (o.lie ? R : long), z, hue.gill, long * 0.7, 0.3, 0.3);
}
/** Web between a and b, hanging `h` down from that line. */
export function silk(m: Mason, a: P, b: P, h: number, o: { tint?: number; solid?: boolean; sag?: number } = {}) {
  const long = dist(a, b),
    drop = o.sag ?? long * 0.1;
  drape(m, Math.max(3, Math.round(long / 1.5)), 3, (u, v) => {
    const p = mixP(a, b, u),
      s = Math.sin(u * Math.PI);
    return [p[0], p[1] - drop * s * (0.4 + v * 0.6) - h * (1 - v) * (0.35 + 0.65 * Math.abs(Math.cos(u * Math.PI * 1.5))), p[2] + Math.sin(u * 9 + v * 3) * 0.12];
  }, { tex: 'web', tint: o.tint ?? hue.silk, solid: o.solid ? 'web' : false, uv: 2 }, { wide: long, high: h });
}
/** Hangs from (x,y,z) by its thread, `s` long. */
export function cocoon(m: Mason, r: Kit | null, x: number, y: number, z: number, s: number, o: { thread?: number; lit?: boolean; tint?: number } = {}) {
  const t = o.thread ?? s * 0.8,
    top = y - t;
  m.bar([x, y, z], [x, top, z], 0.02 + s * 0.01, deco({ tint: hue.silk }), 4);
  turned(m, x, top - s, z, [[0, s * 0.03], [s * 0.1, s * 0.13], [s * 0.4, s * 0.23], [s * 0.7, s * 0.2], [s * 0.92, s * 0.08], [s, s * 0.03]], 9, { tex: 'silk', tint: o.tint ?? hue.silk, solid: s > 1 ? 'cloth' : false, uv: Math.max(0.6, s * 0.5), glow: o.lit ? 0.25 : 0 });
  for (let i = 0; i < 3; i++) tube(m, ring(x, top - s * (0.24 + i * 0.22), z, s * (0.2 + (i === 1 ? 0.035 : 0)), { rise: s * 0.08, n: 9, from: i }), s * 0.012 + 0.008, deco({ tint: shade(hue.silk, 1.15) }), { n: 3, caps: false });
  if (o.lit) r?.halo?.(x, top - s * 0.55, z, hue.cold, s * 1.2, 0.24, 0.3);
}
/** Along a -> b on a cloth whose face looks along `yaw`. Rungs: `w` wide, one every `every`; can be climbed when it goes up. */
export function stitches(m: Mason, a: P, b: P, yaw: number, o: { w?: number; every?: number; tint?: number; r?: number; hold?: boolean; loose?: number } = {}) {
  const n = Math.max(1, Math.round(dist(a, b) / (o.every ?? 0.7))),
    w = (o.w ?? 0.9) / 2,
    q = o.r ?? 0.06,
    r = chance(m, ...a, 101),
    [sx, sz] = [Math.cos(yaw), -Math.sin(yaw)],
    [fx, fz] = [Math.sin(yaw), Math.cos(yaw)];
  for (let i = 0; i <= n; i++) {
    const p = mixP(a, b, i / n),
      out = r() < (o.loose ?? 0.15) ? 0.4 : 0.1,
      e = (k: number, f: number, up: number): P => [p[0] + sx * k * w + fx * f, p[1] + up, p[2] + sz * k * w + fz * f];
    tube(m, spline([e(-1, -0.04, -0.06), e(-0.8, out * 0.8, -0.05), e(0, out, 0), e(0.8, out * 0.8, 0.06), e(1, -0.04, 0.07)], 7), q, deco({ tex: 'twist', uv: 0.4, tint: o.tint ?? hue.thread }), { n: 5 });
  }
  if (o.hold ?? Math.abs(b[1] - a[1]) > 1.5) m.hold([a[0] + fx * 0.2, a[1], a[2] + fz * 0.2], [b[0] + fx * 0.2, b[1], b[2] + fz * 0.2], 'pole', { face: [fx, 0, fz], first: 0, every: dist(a, b) / n, wide: w * 2 });
}
/** Sill at (x,y,z), facing +z. Closed is a wall of its own; `open` 0..1 lets the two sides hang apart. */
export function sewnDoor(m: Mason, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; open?: number; tint?: number } = {}) {
  const gap = (o.open ?? 0) * w * 0.42;
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (const s of [-1, 1])
      drape(m, 4, 5, (u, v) => {
        const k = s > 0 ? u : 1 - u; // 0 at the slit
        return [s * mix(gap * (1 - v) * (1 - k) + 0.02, w / 2, k), v * h, Math.sin(k * 7 + v * 2) * 0.08 + (1 - k) * 0.12];
      }, { tex: 'damask', tint: o.tint ?? hue.cloth, solid: 'cloth', cell: 4 }, { wide: w / 2, high: h });
    if (!gap) stitches(m, [0, 0.3, 0.16], [0, h - 0.3, 0.16], 0, { w: 0.8, every: 0.44, hold: false, loose: 0 });
    // Bound edge.
    tube(m, [[-w / 2, 0, 0], [-w / 2, h, 0], [w / 2, h, 0], [w / 2, 0, 0]], 0.12, deco({ tex: 'twist', tint: shade(hue.cloth, 1.25) }), { n: 6 });
  });
}
/** Middle of the hole at (x,y,z), in a wall facing +z. */
export function moonHole(m: Mason, r: Kit | null, x: number, y: number, z: number, w: number, o: { yaw?: number; color?: number; power?: number; reach?: number } = {}) {
  const R = w / 2,
    n = 26,
    c = chance(m, x, y, z, 103),
    color = o.color ?? hue.moon,
    // Bitten: scallops of different sizes.
    rag = Array.from({ length: n }, (_, i) => R * (i % 2 ? 0.93 + c() * 0.03 : 1.02 + c() * 0.06)),
    at = (i: number, k: number, zz: number): P => [Math.sin((i / n) * tau) * rag[i % n] * k, Math.cos((i / n) * tau) * rag[i % n] * k, zz];
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.poly(Array.from({ length: n }, (_, i) => at(n - i, 1, 0.04)), { tint: color, glow: 1, cell: 99, solid: false });
    for (let i = 0; i < n; i++) m.quad(at(i, 1.09, 0.05), at(i, 1, 0.16), at(i + 1, 1, 0.16), at(i + 1, 1.09, 0.05), deco({ tex: 'silk', tint: shade(hue.cloth, 1.3), double: true }));
    m.lamp(0, 0, R * 0.7 + 1, color, o.reach ?? 8 + w * 2.4, o.power ?? 1.6);
    r?.halo?.(0, 0, 0.6, color, w * 1.8, 0.35, 0);
    r?.mark?.('shaft', 0, 0, 0.3);
  });
}
/** Dome of glass standing on y. `inside` draws at its middle, on the base. */
export function bellGlass(m: Mason, r: Kit | null, x: number, y: number, z: number, h: number, o: { inside?: () => void; candle?: boolean; w?: number } = {}) {
  const R = (o.w ?? h * 0.8) / 2;
  turned(m, x, y, z, [[0, R * 1.24], [h * 0.03, R * 1.24], [h * 0.05, R * 1.1], [h * 0.08, R * 1.08]], 16, { ...wood, tint: 0x9a8878 });
  const prof: [number, number][] = [[h * 0.08, R], [h * 0.5, R], [h * 0.72, R * 0.9], [h * 0.87, R * 0.62], [h * 0.93, R * 0.24]];
  turned(m, x, y, z, prof, 16, { tex: 'clearglass', tint: 0xdcecf4, solid: 'glass', double: true, glow: 0.35, cell: 99 }, { caps: false });
  // Lead ribs, so that one knows how big it is.
  for (let i = 0; i < 8; i++) tube(m, prof.map(([a, b]): P => [x + Math.sin((i / 8) * tau) * b, y + a, z + Math.cos((i / 8) * tau) * b]), h * 0.007 + 0.01, deco({ tex: 'iron', tint: 0x7c8898 }), { n: 4, caps: false });
  for (const [a, b] of [prof[1], prof[3]]) tube(m, ring(x, y + a, z, b, { n: 16 }), h * 0.007 + 0.01, deco({ tex: 'iron', tint: 0x7c8898 }), { n: 4, caps: false });
  turned(m, x, y + h * 0.92, z, [[0, R * 0.1], [h * 0.03, R * 0.16], [h * 0.06, R * 0.06]], 8, deco({ tint: 0xd8e8f0, glow: 0.3 }));
  m.at(x, y + h * 0.08, z, 0, () => o.inside?.());
  if (o.candle ?? true) {
    const q = h * 0.05;
    turned(m, x + R * 0.4, y + h * 0.08, z, [[0, q], [h * 0.16, q * 0.9]], 7, deco({ tex: 'plaster', tint: 0xf0e4cc, glow: 0.3 }));
    turned(m, x + R * 0.4, y + h * 0.25, z, [[0, q * 0.2], [q * 0.8, q * 0.4], [q * 2.2, 0.01]], 5, deco({ tint: 0xffe0a8, glow: 1 }));
    m.lamp(x + R * 0.4, y + h * 0.32, z, hue.lamp, 6 + h * 2, 1.7);
    r?.halo?.(x + R * 0.4, y + h * 0.29, z, hue.lamp, h * 0.7, 0.5, 0.6);
  }
}
/** `cold`: small, blue, and further away than you think. */
export const lanternPost = (m: Mason, r: Kit | null, x: number, y: number, z: number, o: { cold?: boolean; h?: number; yaw?: number; kind?: 'hang' | 'post' | 'wall'; drop?: number; reach?: number; power?: number } = {}) =>
  lamp(m, r, x, y, z, { kind: o.kind ?? 'post', h: o.h, yaw: o.yaw, drop: o.drop, color: o.cold ? hue.cold : hue.lamp, tint: 0x4c5262, size: o.cold ? 0.8 : 1, reach: o.reach ?? (o.cold ? 8 : 11), power: o.power ?? (o.cold ? 1.2 : 1.8) });
export const light = lanternPost;
/** Pairs of small lights round (x,y,z), each a hand's width apart, not all the same way up. */
export function eyes(m: Mason, r: Kit | null, x: number, y: number, z: number, o: { n?: number; wide?: number; color?: number } = {}) {
  const c = chance(m, x, y, z, 107);
  for (let i = 0; i < (o.n ?? 4); i++) {
    const p: P = [x + (c() - 0.5) * (o.wide ?? 5), y + (c() - 0.3) * 1.6, z + (c() - 0.5) * (o.wide ?? 5)],
      s = 0.09 + c() * 0.08;
    for (const k of [-1, 1]) r?.halo?.(p[0] + k * s, p[1] + k * (c() - 0.5) * 0.06, p[2], o.color ?? hue.cold, 0.16, 1, 0.1);
  }
}
export function stallTable(m: Mason, r: Kit | null, x: number, y: number, z: number, o: { yaw?: number; s?: number; lit?: boolean } = {}) {
  const s = o.s ?? 2.4,
    c = chance(m, x, y, z, 109);
  m.at(x, y, z, o.yaw ?? 0, () => {
    turned(m, 0, 0, 0, [[0, s * 0.2], [0.1, s * 0.13], [0.62, s * 0.1], [0.7, s * 0.18]], 8, { tex: 'silk', tint: 0xc8c2bc, solid: 'cork' });
    button(m, 0, 0.68, 0, s, { thick: 0.12 });
    // Everything in rows, by size. They are particular.
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) {
      const k = 0.05 + i * 0.016,
        X = (i - 2) * s * 0.14,
        Z = (j - 1) * s * 0.2,
        what = j;
      if (Math.hypot(X, Z) > s * 0.4 || c() < 0.1) continue;
      if (what === 0) turned(m, X, 0.81, Z, [[0, k], [k * 0.5, k]], 8, deco({ tex: 'buttonhorn', uv: 0.5, tint: pick(c, [0xb98a7c, 0x8f9aa8, 0xcabfa6]) }));
      else if (what === 1) turned(m, X, 0.81, Z, [[0, k * 0.7], [k * 2, k * 0.9], [k * 2.4, k * 0.4]], 7, deco({ tex: 'plaster', uv: 1, tint: pick(c, [0x86a8b8, 0x9c86a8, 0xb8a486]) }));
      else m.bar([X - k, 0.85, Z], [X + k, 0.85, Z + k], k * 0.3, deco({ tex: 'brass', uv: 0.5, tint: 0xc8a870 }), 5);
    }
    if (o.lit ?? true) mushroom(m, r, s * 0.62, 0, -s * 0.36, s * 0.46, { h: 2 });
  });
}
/** Eaten cloth hanging over the lip a-b: hides a straight edge. */
export function scallop(m: Mason, a: P, b: P, o: { h?: number; tint?: number; out?: number } = {}) {
  const long = dist(a, b),
    h = o.h ?? 0.9,
    r = chance(m, ...a, 113),
    n = Math.max(2, Math.round(long / 1.1)),
    yaw = Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2;
  for (let i = 0; i < n; i++) {
    const p = mixP(a, b, i / n),
      q = mixP(a, b, (i + 1) / n),
      mid = mixP(p, q, 0.5),
      d = h * (0.5 + r() * 0.7),
      f = (o.out ?? 0.08) + r() * 0.08,
      w = (u: P, dy: number): P => [u[0] + Math.sin(yaw) * f, u[1] + dy, u[2] + Math.cos(yaw) * f],
      tint = shade(o.tint ?? hue.cloth, 0.86 + r() * 0.3);
    m.poly([w(p, 0.02), w(p, -d * 0.5), w(mixP(p, mid, 0.5), -d * 0.92), w(mid, -d), w(mixP(mid, q, 0.5), -d * 0.8), w(q, -d * 0.36), w(q, 0.02)], deco({ tex: 'damask', tint, double: true }));
  }
}
export function nook(m: Mason, r: Kit | null, x: number, y: number, z: number, kind: 'mushrooms' | 'buttons' | 'cases' | 'linen', o: { s?: number; yaw?: number } = {}) {
  const s = o.s ?? 3,
    c = chance(m, x, y, z, 117);
  m.hand(x, y, z, o.yaw ?? 0, () => {
    if (kind === 'mushrooms') {
      mushroom(m, r, 0, 0, 0, s * 0.5, { h: s * 0.62 });
      mushroom(m, r, s * 0.34, 0, s * 0.16, s * 0.28, { h: s * 0.3 });
      for (let i = 0; i < 6; i++) mushroom(m, null, Math.sin(i * 1.1 + 1) * s * (0.24 + c() * 0.24), 0, Math.cos(i * 1.1 + 1) * s * (0.24 + c() * 0.2), 0.2 + c() * 0.34, {});
    } else if (kind === 'buttons') {
      button(m, 0, 0, 0, s * 0.62, {});
      button(m, s * 0.1, s * 0.06, -s * 0.06, s * 0.44, { tint: 0x9aa4b4 });
      button(m, -s * 0.36, 0, s * 0.14, s * 0.4, { tilt: 1.15, yaw: -0.5, tint: 0xa88a74, thread: hue.silk });
      for (let i = 0; i < 4; i++) button(m, (c() - 0.5) * s, 0, s * (0.3 + c() * 0.24), 0.24 + c() * 0.3, { solid: false, tint: pick(c, [0xb98a7c, 0x8f9aa8, 0xcabfa6]) });
    } else if (kind === 'cases') {
      grubCase(m, r, 0, 0, 0, s * 0.72, { lit: true });
      grubCase(m, r, s * 0.32, 0, s * 0.1, s * 0.46, {});
      grubCase(m, r, -s * 0.2, 0, s * 0.34, s * 0.5, { lie: true, yaw: 1.1 });
      silk(m, [-s * 0.4, s * 0.7, -s * 0.1], [s * 0.4, s * 0.6, -s * 0.1], s * 0.5);
    } else {
      stack(m, 0, 0, s * 0.2, s * 0.7, s * 0.34, s * 0.5);
      stack(m, s * 0.12, s * 0.34, s * 0.1, s * 0.4, s * 0.16, s * 0.34, { yaw: 0.2 });
      stack(m, -s * 0.44, 0, s * 0.36, s * 0.3, s * 0.14, s * 0.3, { yaw: 0.6 });
      lanternPost(m, r, s * 0.46, 0, s * 0.2, { cold: true, h: 2 });
    }
  });
}
