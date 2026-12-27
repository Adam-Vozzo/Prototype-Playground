/**
 * The Thrums: everything hangs. Deep green, light from above, rust for whatever is older than the moss.
 *
 *   cord        0.05-2 m thick, any length    a rope between two points, sagging or straight; frayed where it ends. Can be held, or walked on when fat
 *   tassel      1-14 m long                   head, binding and a skirt of threads, hung from its top. The head's shoulder is a perch from 3 m up
 *   bob         1-24 m tall                   a plumb-bob on its cord: lead, with a flat shoulder 0.62 of its width across to stand on
 *   teacup      1.2-5 m wide                  on three strings or standing; empty, planted, full of tea; `tilt` it. The rim is a ring you can stand on
 *   weights     any length                    a pole with clay rings hung from it, each 0.5-0.9 m; one cord always has nothing on it
 *   weave       any w x h                     a wall of cloth, threads as thick as an arm, with a frayed foot; `holes` where threads have gone
 *   fascine     w x 0.7-1.6 x d               a bundle of cords lashed together with felt on it: the platform of the place
 *   heap        2-20 m across                 a mound of thread ends, walkable, with tufts
 *   tread       2-8 m wide, 1-2 m high        one step of a stair for somebody much larger, with a turned baluster if asked
 *   baluster    3-14 m tall                   turned post from that stair
 *   braid       hole 2-4 m wide               a round doorway plaited out of cord, to stand in front of any opening
 *   run         1.4-1.7 m wide, any height    the dropped stitch: a run in cloth of the room's own, a paler layer behind it, a thread to climb by every 0.42 m
 *   coil        0.8-3 m                       rope laid down in a coil; low ones are a step
 *   fallen      2-8 m                         a tassel that came down, on its side: walk along it
 *   nook        2-5 m                         a cluster to scatter at eye level: 'coils', 'fallen', 'tea', 'clay'
 *   burrow      0.6-1.4 m                     a Nib's hole with a rim of picked felt
 *   tufts       a line or a ring of cards     loose ends standing up like grass: use where grass would go
 *
 * Coats: `floor`, `wall`, `rock`, `wood`. Textures: twist thrum skein weave mossfelt wetwood lead clay runoff china tuft frayed.
 * See them: tools/underloom/kit-sheet.mjs thrums pieces
 */
import { beam, chance, deco, dist, drape, lie, lump, mix, mixP, pick, ring, sag, shade, spline, tau, tilted, tube, turned, type Coat, type Kit, type Mason, type P } from './line';
import { HAND } from '../../areas/mason';
import { laid } from '../../look/paint';
import { lamp, ledge } from './common';

/** What rooms here are made of. */
export const hue = { cord: 0x9fa888, old: 0x7d8468, moss: 0x7f9462, rust: 0xb0623a, bone: 0xd8d4b8, wood: 0x7c7f68, lead: 0x8e998e, clay: 0xb88562, light: 0xdcefbe, deep: 0x4c5a48 };
export const floor: Coat = { tex: 'mossfelt', tint: 0x9aa886, solid: 'earth' };
export const litter: Coat = { tex: 'thrum', tint: 0x98a084, solid: 'cloth' };
export const wall: Coat = { tex: 'weave', tint: 0x8a9a7c, solid: 'cloth', foot: 0.45 };
export const rock: Coat = { tex: 'rubble', tint: 0x8b9a80, solid: 'stone', foot: 0.4 };
export const wood: Coat = { tex: 'wetwood', tint: 0x9aa088, solid: 'wood', foot: 0.3 };

export interface CordOpts {
  r?: number;
  sag?: number;
  tint?: number;
  /** Swing from it ('cable') or climb it ('pole'). */
  hold?: 'cable' | 'pole';
  /** Solid enough to walk on; for r of 0.35 up. */
  solid?: boolean;
  /** Fray at a, at b. */
  ends?: [boolean, boolean];
  /** How many knots along it. */
  knots?: number;
}
export function cord(m: Mason, a: P, b: P, o: CordOpts = {}) {
  const r = o.r ?? 0.12,
    long = dist(a, b),
    pts = o.sag ? sag(a, b, o.sag, Math.max(4, Math.min(14, Math.round(long / 2)))) : [a, mixP(a, b, 0.5), b],
    c: Coat = { tex: 'twist', tint: o.tint ?? hue.cord, solid: o.solid ? 'cloth' : false, cell: r > 0.5 ? 4 : 99 };
  tube(m, pts, r, c, { n: r > 0.8 ? 10 : r > 0.3 ? 8 : r > 0.07 ? 6 : 4, hold: o.hold });
  for (let k = 0; k < (o.knots ?? 0); k++) {
    const t = (k + 0.7) / (o.knots! + 0.4),
      p = pts[Math.round(t * (pts.length - 1))];
    knot(m, ...p, r * 2.1, o.tint ?? hue.cord);
  }
  (o.ends ?? [false, false]).forEach((on, i) => on && fray(m, i ? b : a, r * 2.6, r * 5 + 0.5, o.tint ?? hue.cord));
}
/** A knot round something at (x,y,z). */
export function knot(m: Mason, x: number, y: number, z: number, r: number, tint = hue.cord) {
  const c = deco({ tex: 'twist', tint: shade(tint, 1.1) });
  tilted(m, x, y, z, 0.4, 0.35, 0.2, () => tube(m, ring(0, 0, 0, r * 0.62, { n: 8 }), r * 0.42, c, { n: 5, caps: false }));
  tilted(m, x, y - r * 0.2, z, 1.9, -0.5, 0.3, () => tube(m, ring(0, 0, 0, r * 0.55, { n: 8 }), r * 0.4, c, { n: 5, caps: false }));
}
/** The frayed end of a cord, hanging: two crossed cards. */
export function fray(m: Mason, at: P, w: number, h: number, tint: number) {
  const r = chance(m, ...at);
  for (const k of [0, 1.57]) m.card(at[0], at[1] - h * 0.94, at[2], w, h, k + r(), { tex: 'frayed', tint, cell: 99 });
}
/** Hangs from (x,y,z); `h` from there to the hem. Solid head from 3 m, so you can land on it and hang from the binding. */
export function tassel(m: Mason, x: number, y: number, z: number, h: number, o: { tint?: number; band?: number; cord?: number; n?: number; solid?: boolean } = {}) {
  const w = h * 0.16,
    n = o.n ?? (h > 5 ? 10 : 8),
    tint = o.tint ?? hue.cord,
    band = o.band ?? hue.rust,
    solid = o.solid ?? h >= 3,
    r = chance(m, x, y, z),
    head = h * 0.2,
    cell = h > 5 ? 3 : 99,
    skin = (c: Coat): Coat => ({ cell, ...c, solid: solid ? 'cloth' : false });
  if (o.cord) cord(m, [x, y + o.cord, z], [x, y, z], { r: Math.max(0.04, h * 0.018), tint: shade(tint, 0.8), hold: solid ? 'pole' : undefined });
  turned(m, x, y - head, z, [[0, w * 0.62], [head * 0.18, w * 0.92], [head * 0.55, w], [head * 0.86, w * 0.66], [head, w * 0.18]], n, skin({ tex: 'skein', tint: shade(tint, 1.06), uv: Math.max(1.5, h * 0.3) }), { caps: false });
  turned(m, x, y - head * 1.32, z, [[0, w * 0.62], [head * 0.08, w * 0.76], [head * 0.26, w * 0.76], [head * 0.34, w * 0.6]], n, skin({ tex: 'twist', uv: Math.max(0.6, h * 0.12), tint: band }), { caps: false });
  // Skirt: rows that swell, then a hem of uneven hanks.
  const top = y - head * 1.32,
    low = y - h,
    skirt: Coat = skin({ tex: 'skein', tint, uv: Math.max(1.5, h * 0.3) });
  turned(m, x, low + h * 0.1, z, [[0, w * 1.28], [(top - low - h * 0.1) * 0.55, w * 1.12], [top - low - h * 0.1, w * 0.56]], n, skirt, { caps: false });
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * tau,
      a1 = ((i + 1) / n) * tau,
      q = w * 1.28,
      d = h * (0.06 + r() * 0.07),
      p = (a: number, yy: number, k: number): P => [x + Math.sin(a) * q * k, yy, z + Math.cos(a) * q * k];
    m.quad(p(a0, low + h * 0.1 - d, 1.05), p(a1, low + h * 0.1 - d * (0.7 + r() * 0.5), 1.05), p(a1, low + h * 0.1, 1), p(a0, low + h * 0.1, 1), deco({ tex: 'skein', tint: shade(tint, 0.9), uv: 2, double: true }));
  }
  m.poly(Array.from({ length: n }, (_, i): P => [x + Math.sin((-i / n) * tau) * w * 1.2, low + h * 0.13, z + Math.cos((-i / n) * tau) * w * 1.2]), deco({ tex: 'skein', tint: shade(tint, 0.45) }));
}
/** Its point is at (x,y,z); `h` to the eye, where a cord `up` metres long begins. The shoulder is at 0.74 h. */
export function bob(m: Mason, x: number, y: number, z: number, h: number, o: { up?: number; tint?: number; n?: number; solid?: boolean; hold?: boolean } = {}) {
  const w = h * 0.25,
    n = o.n ?? (h > 8 ? 14 : 10),
    solid = o.solid === false ? false : ('metal' as const),
    c: Coat = { tex: 'lead', tint: o.tint ?? hue.lead, solid, cell: h > 8 ? 3 : 2, uv: h > 8 ? 4 : 2 },
    trim: Coat = { ...c, tex: 'brass', tint: 0x9a8f68, uv: undefined };
  turned(m, x, y, z, [[0, 0.02 * h], [h * 0.05, h * 0.035], [h * 0.34, w * 0.72], [h * 0.52, w]], n, c, { caps: false });
  turned(m, x, y + h * 0.52, z, [[0, w], [0.012 * h, w * 1.05], [h * 0.05, w * 1.05], [h * 0.06, w]], n, trim, { caps: false });
  turned(m, x, y + h * 0.58, z, [[0, w], [h * 0.12, w * 0.98], [h * 0.16, w * 0.9]], n, c, { caps: 'top', cap: { ...c, tint: shade(c.tint!, 1.3) } });
  turned(m, x, y + h * 0.74, z, [[0, w * 0.34], [h * 0.04, w * 0.3], [h * 0.12, w * 0.24], [h * 0.14, w * 0.32], [h * 0.18, w * 0.32], [h * 0.2, w * 0.14]], n - 2, trim);
  m.with(new Mat().makeTranslation(x, y + h * 0.965, z), () => tube(m, ring(0, 0, 0, h * 0.045, { up: true, n: 10 }), h * 0.013, { ...deco(trim), solid }, { n: 5, caps: false }));
  if (o.up) cord(m, [x, y + h, z], [x, y + h + o.up, z], { r: h * 0.018, tint: hue.old, hold: o.hold === false ? undefined : 'pole' });
}
import { Matrix4 as Mat } from 'three';
export { deco, shade } from './line';
/** Foot at (x,y,z). `w` across the rim, 0.72 w tall. With `strings`, three cords meet that many metres above it. */
export function teacup(m: Mason, x: number, y: number, z: number, w: number, o: { yaw?: number; tilt?: number; fill?: 'earth' | 'tea' | 'none'; strings?: number; saucer?: boolean; tint?: number; plant?: number } = {}) {
  const h = w * 0.72,
    R = w / 2,
    n = 12,
    fill = o.fill ?? 'earth',
    china: Coat = { tex: 'china', tint: o.tint ?? 0xe2e2cc, solid: 'glass', cell: w > 2.5 ? 1.5 : 99 };
  tilted(m, x, y, z, o.yaw ?? 0, 0, o.tilt ?? 0, () => {
    turned(m, 0, h * 0.08, 0, [[0, R * 0.42], [h * 0.12, R * 0.62], [h * 0.4, R * 0.86], [h * 0.92, R]], n, china, { fit: 3, caps: false });
    turned(m, 0, 0, 0, [[0, R * 0.44], [h * 0.09, R * 0.4]], n, { ...china, tex: 'plaster', tint: shade(o.tint ?? 0xe2e2cc, 0.92) }, { caps: 'bottom' });
    // Rim thick enough to stand on, then the inside.
    const lip = Math.max(0.05, w * 0.03),
      pale: Coat = { ...china, tex: 'plaster', tint: shade(o.tint ?? 0xe2e2cc, 1.12) };
    turned(m, 0, h, 0, [[0, R], [lip * 0.3, R - lip * 0.4], [0, R - lip]], n, pale, { caps: false });
    const level = fill === 'none' ? h * 0.16 : h * 0.84;
    turned(m, 0, 0, 0, [[level, R * mix(0.6, 0.96, level / h) - lip], [h, R - lip]], n, { ...pale, tint: 0xb9b8a2 }, { caps: false, inner: true });
    const disc = Array.from({ length: n }, (_, i): P => [Math.sin((i / n) * tau) * (R * 0.94 - lip), level, Math.cos((i / n) * tau) * (R * 0.94 - lip)]);
    if (fill === 'none') m.poly(disc.map(([a, , c]): P => [a * 0.68, h * 0.17, c * 0.68]), { ...pale, tint: 0x8d8a74 });
    else m.poly(disc, fill === 'earth' ? { tex: 'thrum', tint: hue.moss, solid: 'earth' } : { tint: 0x6a3f22, solid: false, cell: 99 });
    // The handle: something to line onto.
    const hold = spline([[R * 0.93, h * 0.84, 0], [R * 1.4, h * 0.86, 0], [R * 1.44, h * 0.42, 0], [R * 0.72, h * 0.28, 0]], 8);
    tube(m, hold, w * 0.036, { ...pale, solid: 'glass' }, { n: 6 });
    if (o.saucer) turned(m, 0, -h * 0.03, 0, [[0, R * 0.6], [h * 0.05, R * 1.1], [h * 0.13, R * 1.5], [h * 0.1, R * 1.46], [h * 0.05, R * 0.6]], n, pale, { caps: 'bottom' });
    if (fill === 'earth') tufts(m, 0, h * 0.84, 0, { r: R * 0.55, n: o.plant ?? 4, h: Math.min(1.1, w * 0.32) });
    if (o.strings) for (let i = 0; i < 3; i++) {
      const a = (i / 3) * tau + 0.5;
      cord(m, [Math.sin(a) * R * 0.98, h, Math.cos(a) * R * 0.98], [0, h + o.strings, 0], { r: Math.max(0.025, w * 0.012), tint: hue.old });
    }
  });
}
/** Clay rings on cords from a pole a -> b, reaching `h` down. `each` metres apart. */
export function weights(m: Mason, a: P, b: P, h: number, o: { each?: number; size?: number; solid?: boolean; pole?: boolean } = {}) {
  const long = dist(a, b),
    n = Math.max(1, Math.round(long / (o.each ?? 0.7))),
    r = chance(m, ...a),
    none = Math.floor(n * (0.3 + r() * 0.5)),
    yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
  if (o.pole ?? true) tube(m, [a, b], 0.09, { ...wood, cell: 99 }, { n: 6, hold: 'pole' });
  for (let i = 0; i < n; i++) {
    const p = mixP(a, b, (i + 0.5) / n),
      s = (o.size ?? 0.62) * (0.8 + r() * 0.4),
      d = i === none ? h : h * (0.72 + r() * 0.28) - s;
    tube(m, [p, [p[0], p[1] - d, p[2]]], 0.02, deco({ tint: shade(hue.cord, 0.9) }), { n: 3, caps: false });
    if (i === none) continue;
    m.at(p[0], p[1] - d - s * 0.42, p[2], yaw + Math.PI / 2 + (r() - 0.5) * 0.9, () =>
      tube(m, ring(0, 0, 0, s * 0.34, { up: true, n: 9, from: r() }), s * 0.17, { tex: 'clay', tint: shade(hue.clay, 0.84 + r() * 0.3), solid: o.solid ? 'stone' : false, cell: 99 }, { n: 5, caps: false }),
    );
  }
}
/** Cloth wall, bottom middle at (x,y,z), facing +z of the frame. `belly` is how far it hangs out in the middle. */
export function weave(m: Mason, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; belly?: number; tint?: number; holes?: number; foot?: boolean; solid?: boolean } = {}) {
  const r = chance(m, x, y, z),
    nu = Math.max(2, Math.round(w / 3)),
    nv = Math.max(2, Math.round(h / 3)),
    tint = o.tint ?? wall.tint!,
    belly = o.belly ?? 0.5,
    f = (u: number, v: number): P => [(u - 0.5) * w, v * h, belly * (Math.sin(v * Math.PI) * 0.6 + Math.sin(u * w * 0.7 + 1) * 0.4 * (1 - v * 0.6))];
  m.at(x, y, z, o.yaw ?? 0, () => {
    drape(m, nu, nv, f, { ...wall, tint, solid: o.solid === false ? false : 'cloth', foot: 0, cell: 3 }, { wide: w, high: h });
    // Holes: a dark place with the cut threads hanging across it.
    for (let i = 0; i < (o.holes ?? 0); i++) {
      const u = 0.15 + r() * 0.7,
        v = 0.25 + r() * 0.5,
        p = f(u, v),
        s = 0.8 + r() * 1.4;
      m.quad([p[0] - s * 0.6, p[1] - s, p[2] + 0.06], [p[0] + s * 0.6, p[1] - s, p[2] + 0.06], [p[0] + s * 0.5, p[1], p[2] + 0.06], [p[0] - s * 0.5, p[1], p[2] + 0.06], deco({ tint: 0x141b15 }));
      m.card(p[0], p[1] - s * 1.1, p[2] + 0.14, s * 1.5, s * 1.35, 0, { tex: 'threads', tint, cell: 99 });
    }
    if (o.foot ?? true) for (let i = 0; i < Math.round(w / 1.6); i++) {
      const u = (i + 0.5) / Math.round(w / 1.6);
      m.card((u - 0.5) * w, -0.1, f(u, 0)[2] + 0.25 + r() * 0.3, 1.6 + r() * 0.8, 0.6 + r() * 0.8, (r() - 0.5) * 0.7, { tex: 'tuft', tint: shade(tint, 1.1), cell: 99 });
    }
  });
}
/** Platform of lashed cords, felt on top; (x,y,z) is the middle of its TOP, because it is what you jump to. Cords run along x. */
export function fascine(m: Mason, x: number, y: number, z: number, w: number, d: number, o: { h?: number; yaw?: number; tint?: number; hung?: number; band?: number } = {}) {
  const h = o.h ?? 0.9,
    r = chance(m, x, y, z),
    tint = o.tint ?? hue.cord,
    n = Math.max(2, Math.round(d / (h * 0.62))),
    q = d / n / 2;
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.box(0, -0.16, 0, w, 0.16, d, { ...floor, tint: shade(floor.tint!, 0.9), cell: 1.6, foot: 0 }, 'b', { ...floor, cell: 1.6 });
    ledgeLip(m, w, d, r);
    m.clip(0, -h, 0, w, h - 0.1, d, 'cloth');
    // Two rows of cords, ends sticking out by different amounts. The outer ones are what you see, so only those are round.
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < n; i++) {
        const outer = i === 0 || i === n - 1,
          zz = -d / 2 + q * (2 * i + 1),
          yy = -0.14 - q * (row ? 1.75 : 0.85) * Math.min(1, h / (q * 3.4)) - (row ? h * 0.12 : 0),
          l = w / 2 + 0.1 + r() * 0.45,
          k = w / 2 + 0.1 + r() * 0.45;
        if (row && !outer && r() < 0.5) continue;
        tube(m, [[-l, yy, zz], [0, yy - r() * 0.05, zz], [k, yy, zz]], q * (0.92 + r() * 0.14), deco({ tex: 'twist', tint: shade(tint, 0.78 + r() * 0.34) }), { n: 7 });
      }
    const bands = Math.max(2, Math.round(w / 2.2));
    for (let i = 0; i < bands; i++) {
      const bx = ((i + 0.5) / bands - 0.5) * w,
        H = -h * 0.98,
        D = d / 2 + 0.05;
      tube(m, [[bx, 0.03, D], [bx + 0.03, H, D * 0.86], [bx, H - 0.03, 0], [bx - 0.03, H, -D * 0.86], [bx, 0.03, -D], [bx, 0.05, 0], [bx, 0.03, D]], 0.055, deco({ tex: 'twist', uv: 0.5, tint: o.band ?? hue.rust }), { n: 4, caps: false });
    }
    if (o.hung) for (const sx of [-1, 1]) for (const sz of [-1, 1]) cord(m, [sx * w * 0.42, 0, sz * d * 0.46], [sx * w * 0.42, o.hung, sz * d * 0.3], { r: 0.05, tint: hue.old, hold: 'pole' });
  });
}
function ledgeLip(m: Mason, w: number, d: number, r: () => number) {
  const c = deco({ tex: 'skein', uv: 1, tint: 0xdedcc0 });
  for (const [a, b, X] of [[w, d, 0], [d, w, 1]] as const)
    for (const s of [-1, 1]) {
      const k = 0.06 + r() * 0.05,
        o = s * (b / 2 + 0.01);
      const p = (u: number, i: number): P => (X ? [o - s * i, 0.013, u] : [u, 0.013, o - s * i]);
      m.quad(...((s > 0 !== !!X ? [p(-a / 2, 0), p(a / 2, 0), p(a / 2, k), p(-a / 2, k)] : [p(a / 2, 0), p(-a / 2, 0), p(-a / 2, k), p(a / 2, k)]) as [P, P, P, P]), c);
    }
}
/** Mound of ends, middle of its foot at (x,y,z). Walkable up to h about 0.45 w. */
export function heap(m: Mason, x: number, y: number, z: number, w: number, d: number, h: number, o: { tint?: number; tufts?: number; flat?: number; n?: number } = {}) {
  const r = chance(m, x, y, z),
    n = o.n ?? Math.max(5, Math.min(12, Math.round(Math.max(w, d) / 1.4))),
    bump = Array.from({ length: 41 }, () => r() - 0.5),
    f = (u: number, v: number) => {
      const q = Math.hypot(u, v);
      if (q > 1.24) return null;
      const k = Math.max(0, 1 - Math.max(0, q - (o.flat ?? 0)) / (1 - (o.flat ?? 0)));
      return -0.06 + h * k * k * (3 - 2 * k) + (k > 0.05 ? bump[Math.abs(Math.round(u * 7 + v * 13)) % 41] * h * 0.16 : 0);
    };
  m.at(x, y, z, 0, () => lie(m, 0, 0, w, d, n, n, f, { ...litter, tint: o.tint ?? litter.tint }));
  const many = o.tufts ?? Math.round((w + d) * 0.5);
  for (let i = 0; i < many; i++) {
    const a = r() * tau,
      q = 0.4 + r() * 0.62,
      yy = f(Math.sin(a) * q, Math.cos(a) * q) ?? 0;
    m.card(x + (Math.sin(a) * q * w) / 2, y + yy - 0.05, z + (Math.cos(a) * q * d) / 2, 1 + r() * 0.8, 0.5 + r() * 0.5, r() * 3, { tex: 'tuft', tint: pick(r, [hue.cord, hue.moss, 0xa8a184]), cell: 99, sway: true });
  }
}
/** One enormous step: front edge along x at (x,y,z), going back `d` and up `h`. `post` adds a baluster at that end (-1 left, 1 right). */
export function tread(m: Mason, x: number, y: number, z: number, w: number, h: number, d: number, o: { post?: -1 | 1; tall?: number; rot?: boolean } = {}) {
  const r = chance(m, x, y, z),
    t = Math.min(0.42, h * 0.3);
  m.box(x, y, z - d / 2 - 0.1, w, h - t, d - 0.2, { ...wood, tint: shade(wood.tint!, 0.8), foot: 0.5 }, 'tb');
  // Nosing: rounded, and split where water has stood on it.
  ledge(m, x, y + h - t, z - d / 2 + 0.12, w + 0.3, t, d + 0.24, { ...wood, foot: 0 }, { lip: 0xc8c8a8, under: true });
  for (let i = 0; i < 2; i++) m.card(x + (r() - 0.5) * w * 0.9, y + h - t - 0.75, z + 0.27, 1.2, 0.8, 0, { tex: 'threads', tint: hue.moss, cell: 99 });
  if (o.post) baluster(m, x + o.post * (w / 2 - 0.7), y + h, z - d / 2, o.tall ?? 7);
}
export function baluster(m: Mason, x: number, y: number, z: number, h: number, o: { tint?: number; solid?: boolean } = {}) {
  const k = h * 0.075,
    c: Coat = { ...wood, tint: o.tint ?? shade(wood.tint!, 0.95), cell: 2.5, solid: o.solid === false ? false : 'wood', foot: 0 };
  m.box(x, y, z, k * 2, h * 0.12, k * 2, c, 'b');
  turned(m, x, y + h * 0.12, z, [[0, k * 0.6], [h * 0.02, k * 0.95], [h * 0.04, k * 0.6], [h * 0.12, k * 0.62], [h * 0.25, k * 1.05], [h * 0.36, k * 0.8], [h * 0.58, k * 0.42], [h * 0.62, k * 0.75], [h * 0.65, k * 0.45], [h * 0.76, k * 0.6]], 9, c, { caps: false });
  m.box(x, y + h * 0.88, z, k * 2, h * 0.12, k * 2, c, '');
}
/** Plaited surround of a round-headed doorway, facing +z: opening w x h, its sill at (x,y,z). Stands proud of the wall by 0.35. */
export function braid(m: Mason, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; r?: number; tint?: number; band?: number } = {}) {
  const q = o.r ?? 0.24,
    R = w / 2 + q * 0.8,
    spring = Math.max(0.1, h - w / 2),
    line: P[] = [];
  m.at(x, y, z, o.yaw ?? 0, () => {
    const steps = 26,
      long = spring * 2 + Math.PI * R;
    for (let i = 0; i <= steps; i++) {
      const s = (i / steps) * long;
      if (s < spring) line.push([-R, s, 0]);
      else if (s > long - spring) line.push([R, long - s, 0]);
      else {
        const a = Math.PI * (1 - (s - spring) / (Math.PI * R));
        line.push([Math.cos(a) * R, spring + Math.sin(a) * R, 0]);
      }
    }
    for (let k = 0; k < 3; k++) {
      const pts = line.map((p, i): P => {
        const a = (i / steps) * tau * Math.round(long / 1.7) + (k * tau) / 3,
          n: [number, number] = p[1] <= spring ? [Math.sign(p[0]), 0] : [p[0] / R, (p[1] - spring) / R];
        return [p[0] + n[0] * Math.sin(a) * q * 0.75, p[1] + n[1] * Math.sin(a) * q * 0.75, q * 0.7 + Math.sin(a * 2) * q * 0.4];
      });
      tube(m, pts, q * 0.62, deco({ tex: 'twist', tint: k === 1 ? (o.band ?? hue.rust) : shade(o.tint ?? hue.cord, 0.95 + k * 0.06) }), { n: 5 });
    }
  });
}
/** How far to either side of the middle the edge of a run is, `y` up of `h`: what the cloth it has run in is cut to. */
export const runEdge = (w: number, h: number, y: number, s: number) => (w / 2) * (1 + 0.1 * Math.sin(y * 0.8 + s * 1.3) + 0.12 * Math.max(0, 1 - y / 1.5) - 0.3 * Math.max(0, 1 - (h - y) / 1.6) ** 2);
/**
 * A stitch that was dropped and has run, in cloth whose face is at z 0 and looks to +z: from the floor up `h`, to an edge one can get over. The
 * cloth itself is the room's, and has to be left out between the two `runEdge`s. The threads that went across are still there, slack, one above the
 * other, each held by a loop of the cloth on either side; the loops have curled. Up to `deep` behind lies the
 * next layer of the same `cloth`, paler, with a little light coming through it.
 */
export function run(m: Mason, r: Kit | null, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; tint: (y: number) => number; deep?: number; light?: number; cloth?: Coat; floor?: Coat }) {
  const c = chance(m, x, y, z),
    every = 0.42,
    n = Math.round((h - 0.3) / every),
    first = 0.34,
    deep = o.deep ?? 1.1,
    /** Above this nobody sees how round a thread is but whoever hangs on it. */
    NEAR = 9,
    light = o.light ?? 0xe6f0b8;
  m.at(x, y, z, o.yaw ?? 0, () => {
    const e = (s: number, v: number) => s * runEdge(w, h, v, s),
      rows = Math.max(4, Math.round(h / 1.4)),
      yarn = (v: number, k: number, glow = 0.3): Coat => ({ tex: 'twist', uv: 0.5, tint: shade(o.tint(v), k), solid: false, cell: 99, glow });
    // What is behind: the next layer of the same cloth, lying back. A few shallow folds that wander, run together and give out, in a paler shade of it.
    // One sheet from edge to edge with its colours and normals run through: cut into strips, each step of the light had a hard edge and the lot looked like a pipe.
    const wild = Array.from({ length: 6 }, () => c() * 6),
      cloth: Coat = { tex: 'roving', ...o.cloth, solid: false, cell: 99 },
      size = cloth.uv ?? 3,
      top = h - 0.04,
      cols = 16,
      wide = (v: number) => (runEdge(w, h, v, -1) + runEdge(w, h, v, 1)) * 0.68,
      /** Where the light is strongest, and how strong: it goes out softly to the sides, and down towards the floor. */
      lit = (u: number, v: number) => Math.exp(-(((u - 0.16 * Math.sin(v * 0.37 + wild[4])) / 0.7) ** 2)) * mix(0.66, 1, Math.min(1, v / Math.min(h, 11))) * (0.9 + 0.1 * Math.sin(v * 0.9 + wild[5])),
      ridge = (u: number, v: number, i: number) => {
        const mid = [-0.52, -0.02, 0.36, 0.62][i] + 0.24 * Math.sin(v * [0.93, 0.71, 1.17, 0.84][i] + wild[i]) + 0.06 * Math.sin(v * 2.1 + wild[i] * 2);
        return [0.14, 0.17, 0.13, 0.12][i] * (0.5 + 0.5 * Math.sin(v * [1.43, 1.07, 1.7, 1.26][i] + wild[i] * 3)) * Math.exp(-(((u - mid) / [0.15, 0.2, 0.13, 0.12][i]) ** 2));
      },
      // The room's colour with as much light in it as it takes, and still that colour: with the light alone mixed in, red goes grey.
      pale = (t: number) => {
        const k = 236 / Math.max((t >> 16) & 255, (t >> 8) & 255, t & 255);
        return mixHue([16, 8, 0].reduce((q, b) => q | (Math.round(((t >> b) & 255) * k) << b), 0), 0xffffff, 0.09);
      },
      // It comes forward to the cloth in front at the top, where both go over the same edge, and at the sides, out of sight, so that nobody looks past it.
      depth = (u: number, v: number) => -deep * (0.8 - 0.68 * Math.max(0, (Math.abs(u) - 0.76) / 0.24)) * mix(0.3, 1, Math.min(1, (h - v) / 1.8)) + [0, 1, 2, 3].reduce((q, i) => q + ridge(u, v, i), 0),
      back = (u: number, v: number) => {
        const W = wide(v),
          sx = (depth(u + 0.03, v) - depth(u - 0.03, v)) / (0.06 * W),
          sy = (depth(u, v + 0.05) - depth(u, v - 0.05)) / 0.1,
          far = 1 / Math.hypot(sx, sy, 1),
          t = lit(u, v);
        return {
          p: [u * W, v, depth(u, v)] as P,
          n: [-sx * far, -sy * far, far] as P,
          tint: shade(mixHue(pale(o.tint(v)), light, 0.02 + 0.08 * t), 0.86 + 0.16 * t - 0.34 * Math.max(-1, Math.min(0.8, sx * 2))),
          glow: 0.46 + 0.84 * t,
          uv: [(u * w * 0.68) / size, v / size] as [number, number],
        };
      };
    for (let v = 0; v < top - 0.01; ) {
      const next = Math.min(top, v + (v < NEAR ? 0.45 : 0.9)),
        to = top - next < 0.3 ? top : next;
      for (let i = 0; i < cols; i++) {
        const [a, b] = [(i / cols) * 2 - 1, ((i + 1) / cols) * 2 - 1],
          q = [back(a, v), back(b, v), back(b, to), back(a, to)];
        m.quad(q[0].p, q[1].p, q[2].p, q[3].p, cloth, q.map((k) => k.uv), { nor: q.map((k) => k.n), tint: q.map((k) => k.tint), glow: q.map((k) => k.glow) });
      }
      v = to;
    }
    // Over it, where it has not run yet: what is left of the cloth, right behind the last of the threads.
    for (let i = 0; i < 6; i++) {
      const at = (u: number, up: boolean): P => [e(u < 0 ? -1 : 1, h) * 1.35 * Math.abs(u), up ? h - 0.02 : h - 0.62 - 0.6 * u * u, -0.1];
      m.quad(at(i / 3 - 1, false), at((i + 1) / 3 - 1, false), at((i + 1) / 3 - 1, true), at(i / 3 - 1, true), { ...cloth, tint: shade(o.tint(h), 0.8), glow: 0.26 });
    }
    // One in nine or so has given more than the others.
    for (let i = 0; i < n; i++) {
      const v = first + i * every,
        slipped = i > 2 && c() < 0.11 ? 0.17 : 0;
      if (v > h - 0.12) break;
      tube(m, sag([e(-1, v) * 1.02, v + 0.03, 0.05], [e(1, v) * 1.02, v + 0.03, 0.05], 0.07 + c() * 0.05 + slipped, v < NEAR ? 5 : 3), 0.05, yarn(v, slipped ? 0.72 : 0.8, 0.28), { n: v < NEAR ? 5 : 3, caps: false });
    }
    // The loops: out over the thread, round it, and back into the cloth.
    for (const s of [-1, 1]) {
      for (let i = -1; i < n; i++) {
        const v = first + (i + 0.5) * every,
          q = e(s, Math.max(0, v)),
          near = v < NEAR,
          // Some have slipped a good deal further out than the rest.
          big = i > 1 && c() < 0.1 ? 2.1 : 0.85 + c() * 0.4;
        tube(m, spline([[q + s * 0.3, Math.max(0.03, v - 0.3), 0.02], [q + s * 0.06, Math.max(0.05, v - 0.24 * big), 0.13], [q - s * 0.1 * big, v, 0.17], [q + s * 0.05, v + 0.25 * big, 0.12], [q + s * 0.3, v + 0.31, 0.02]], near ? 7 : 4), 0.075, yarn(Math.max(0, v), 0.92 + c() * 0.22, 0.34), { n: near ? 5 : 3, caps: near });
      }
      tube(m, steps(0, h, rows).map((v): P => [e(s, v) + s * 0.24, v, 0]), 0.13, yarn(h / 2, 0.8, 0.28), { n: 6 });
    }
    // What falls out of it on to a floor whose boards are too long to be lit in one place.
    if (o.floor) {
      const s = laid(o.floor.tex),
        [sin, cos] = [Math.sin(o.yaw ?? 0), Math.cos(o.yaw ?? 0)],
        far = 3.6,
        at = (i: number, j: number): P => [(i / 3 - 1) * (w * 0.42 + Math.max(0, (j / 7) * (far + deep) - deep) * 0.42), 0.02, (j / 7) * (far + deep) - deep],
        lit = (i: number, j: number) => (1 - (i / 3 - 1) ** 2) * (1 - j / 7) ** 1.2;
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 7; j++) {
          const four: [number, number][] = [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]],
            q = four.map(([a, b]) => at(a, b)) as [P, P, P, P];
          m.quad(...q, { ...o.floor, solid: false, cell: 2 }, q.map(([a, , b]) => [(x + a * cos + b * sin) / s, -(z - a * sin + b * cos) / s]), { tint: four.map(([a, b]) => mixHue(o.floor!.tint ?? 0xffffff, light, lit(a, b) * 0.85)), glow: four.map(([a, b]) => lit(a, b) * 0.85) });
        }
    }
    m.hold([0, 0.1, 0.1], [0, h, 0.1], 'pole', { face: [0, 0, 1], first: first - 0.1, every, wide: w * 0.7 });
    // Lit through the cloth, so it has the colour of it.
    m.lamp(0, 0.9, 1, mixHue(pale(o.tint(1)), light, 0.5), 6.5, 4.5);
    for (let v = 5; v < h; v += 7) m.lamp(0, v, 1.3, mixHue(pale(o.tint(v)), light, 0.5), 6, 0.7);
    r?.halo?.(0, 1.8, 0.1, light, 4.2, 0.4, 0.1);
    r?.mark?.('ladder', 0, 0, 0);
  });
}
const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n),
  mixHue = (a: number, b: number, t: number) => [16, 8, 0].reduce((s, k) => s | (Math.round(mix((a >> k) & 255, (b >> k) & 255, t)) << k), 0);
/** Hole in a bank or wall facing +z, `s` across, with a pushed-out rim. Nibs live in these. */
export function burrow(m: Mason, x: number, y: number, z: number, s: number, o: { yaw?: number; tint?: number } = {}) {
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.poly(Array.from({ length: 9 }, (_, i): P => [Math.sin((-i / 9) * tau) * s * 0.5, s * 0.45 + Math.cos((-i / 9) * tau) * s * 0.48, 0.05]), deco({ tint: 0x0d120d }));
    tube(m, ring(0, s * 0.45, 0.06, s * 0.54, { up: true, n: 11 }), s * 0.13, deco({ tex: 'thrum', tint: o.tint ?? hue.moss }), { n: 5, caps: false });
  });
}
/** Loose ends standing up: `n` cards within `r` of (x,y,z), or along a line to `to`. They sway. */
export function tufts(m: Mason, x: number, y: number, z: number, o: { r?: number; n?: number; h?: number; to?: P; tint?: number; still?: boolean } = {}) {
  const c = chance(m, x, y, z, 41),
    n = o.n ?? 6;
  for (let i = 0; i < n; i++) {
    const a = c() * tau,
      q = (o.r ?? 1) * Math.sqrt(c()),
      p: P = o.to ? mixP([x, y, z], o.to, (i + 0.2 + c() * 0.6) / n) : [x + Math.sin(a) * q, y, z + Math.cos(a) * q],
      h = (o.h ?? 0.6) * (0.65 + c() * 0.6);
    m.card(p[0], p[1] - 0.04, p[2], h * 1.6, h, c() * 3.1, { tex: 'tuft', tint: o.tint ?? pick(c, [hue.cord, hue.moss, 0xa39a7a]), cell: 99, sway: !o.still });
  }
}
/** Ragged stone or packed clods, for the ground under the felt. */
export function clod(m: Mason, x: number, y: number, z: number, s: number, o: { h?: number; tint?: number } = {}) {
  lump(m, x, y, z, s, o.h ?? s * 0.7, s * 0.9, { ...litter, tint: o.tint ?? shade(litter.tint!, 0.85), solid: 'earth', cell: 1.5 }, chance(m, x, y, z), 8);
}
export function coil(m: Mason, x: number, y: number, z: number, wide: number, o: { turns?: number; tint?: number; high?: number } = {}) {
  const s = wide * HAND;
  const r = s * 0.09,
    n = o.high ?? 3;
  for (let j = 0; j < n; j++) tube(m, ring(x, y + r * (0.9 + j * 1.75), z, s / 2 - r * (1 + (j % 2) * 0.5), { n: 13, from: j * 0.3, grow: -0.03 }), r, deco({ tex: 'twist', tint: shade(o.tint ?? hue.cord, 0.9 + j * 0.08) }), { n: 6 });
  // The last turns lie on top and close the eye of it: one stands on the whole round.
  for (let q = s / 2 - r * 3, j = n; q > -r; q -= r * 2, j++) tube(m, ring(x, y + r * (0.9 + (n - 1) * 1.75), z, Math.max(q, r * 0.6), { n: 11, from: j * 0.3 }), r, deco({ tex: 'twist', tint: shade(o.tint ?? hue.cord, 0.9 + (n - 1) * 0.08) }), { n: 6 });
  const end = spline([[x + s * 0.4, y + r, z], [x + s * 0.62, y + r, z + s * 0.2], [x + s * 0.7, y + r, z + s * 0.5], [x + s * 1.02, y + r * 0.8, z + s * 0.6]], 8);
  tube(m, end, r * 0.95, deco({ tex: 'twist', tint: o.tint ?? hue.cord }), { n: 6 });
  m.clip(x, y, z, s * 0.86, r * 1.75 * n, s * 0.86, 'cloth');
  // A thick loose end is stepped on, not through.
  if (r > 0.12)
    for (let i = 1; i < end.length; i++) {
      const [a, b] = [end[i - 1], end[i]];
      m.at((a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2, Math.atan2(a[2] - b[2], b[0] - a[0]), () => m.clip(0, 0, 0, Math.hypot(b[0] - a[0], b[2] - a[2]) + 0.05, Math.min(r * 1.8, 0.38), r * 1.6, 'cloth'));
    }
}
/** Head at -x of (x,y,z), hem at +x, `h` long, sunk a little. */
export function fallen(m: Mason, x: number, y: number, z: number, h: number, o: { yaw?: number; tint?: number; band?: number } = {}) {
  m.at(x, y, z, o.yaw ?? 0, () => tilted(m, -h / 2, h * 0.15, 0, 0, 0, Math.PI / 2 + 0.05, () => tassel(m, 0, 0, 0, h, { ...o, solid: true })));
}
/** Mid-size clusters, `s` metres across: scatter these where a floor is empty at eye level. */
export function nook(m: Mason, r: Kit | null, x: number, y: number, z: number, kind: 'coils' | 'fallen' | 'tea' | 'clay', o: { s?: number; yaw?: number } = {}) {
  const s = o.s ?? 3,
    c = chance(m, x, y, z, 51);
  m.hand(x, y, z, o.yaw ?? 0, () => {
    if (kind === 'coils') {
      coil(m, -s * 0.18, 0, 0, s * 0.52, { high: 4 });
      coil(m, s * 0.28, 0, -s * 0.16, s * 0.34, { tint: hue.rust, high: 2 });
      bob(m, s * 0.3, 0.02, s * 0.3, s * 0.36, { solid: false });
      m.bar([-s * 0.4, 0, -s * 0.34], [-s * 0.34, s * 0.7, -s * 0.36], 0.07, deco(wood), 5);
      weights(m, [-s * 0.36, s * 0.66, -s * 0.36], [s * 0.1, s * 0.6, -s * 0.4], s * 0.3, { size: 0.36, each: 0.4 });
    } else if (kind === 'fallen') {
      fallen(m, 0, 0, 0, s * 0.95, { yaw: 0.2 });
      clod(m, s * 0.1, -0.1, -s * 0.32, s * 0.3);
      tufts(m, 0, 0, s * 0.24, { r: s * 0.36, n: 5 });
    } else if (kind === 'tea') {
      teacup(m, -s * 0.12, 0.06, 0, s * 0.56, { saucer: true, fill: 'earth' });
      teacup(m, s * 0.36, s * 0.13, s * 0.26, s * 0.3, { tilt: 1.35, fill: 'none', yaw: 0.6 });
      light(m, r, -s * 0.5, 0, -s * 0.16, { kind: 'post', h: s * 0.6 });
    } else {
      for (let i = 0; i < 7; i++) {
        const q = s * (0.12 + c() * 0.08);
        tilted(m, (c() - 0.5) * s * 0.7, q * 0.3 + (i > 4 ? q * 0.6 : 0), (c() - 0.5) * s * 0.5, c() * tau, i % 3 ? Math.PI / 2 : 0.5, 0, () => tube(m, ring(0, 0, 0, q, { up: true, n: 9 }), q * 0.5, deco({ tex: 'clay', tint: shade(hue.clay, 0.85 + c() * 0.3) }), { n: 6, caps: false }));
      }
      m.clip(0, 0, 0, s * 0.6, s * 0.16, s * 0.44, 'stone');
      tufts(m, 0, 0, 0, { r: s * 0.5, n: 4 });
    }
  });
}
/** The lamp of the place: cream, a little green in it. */
export const light = (m: Mason, r: Kit | null, x: number, y: number, z: number, o: Parameters<typeof lamp>[5] = {}) => lamp(m, r, x, y, z, { color: 0xffd08a, tint: 0x5a6250, ...o });
export { beam };
