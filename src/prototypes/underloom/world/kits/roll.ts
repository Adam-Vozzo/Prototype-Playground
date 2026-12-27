/**
 * The Roll: all the cloth the loom ever finished, wound on its beam till it lay across the valley like a hill. Inside it is warm,
 * brown and gilt; people live between the turns. What bears a floor here: the turns of cloth themselves, pins as thick as masts.
 *
 *   turns       any size                    the end of the roll: wound layers in a spiral, gilt showing at the edges
 *   layers      any line, any height        the edge of the cloth as a bank or a stair: rounded folds, each `rise` high
 *   burrow      any line, 2.4-8 m wide      a way between two turns: floor of cloth, sides that swell, a low quilted roof
 *   hanging     any line, 2-14 m tall       a tapestry on a gilt rail with a fringe; `back` shows the side with the ends on
 *   stairs      2-7 m wide, any rise        with a carpet down the middle and a gilt rod on every step
 *   cord        any two points              gilt rope as thick as an arm, to climb or swing on; tassels
 *   tassel      0.4-5 m                     hangs; the big ones hold
 *   pin         4-30 m                      a dress pin stuck in the cloth: a pole with a round head to stand on
 *   seam        any line                    two hems and giant stitches; `climb` for one on a wall
 *   portrait    1-6 m                       one figure out of the tapestry, in a gilt frame
 *   cushion     0.6-5 m wide                velvet, four tassels; soft underfoot
 *   candelabra  1.4-4 m                     gilt, five flames; `hang` for a chandelier
 *   nook        2-5 m                       a cluster to scatter: 'mender', 'cushions', 'frames'
 *
 * Coats: `floor` (velvet), `cloth`, `wall` (tapestry), `edge`, `gilt`; `bears` for bearers.ts. Textures: tapestry clothback
 * giltthread staircarpet rolledge velvet finished. See them: tools/underloom/kit-sheet.mjs roll pieces
 */
import { chance, deco, dist, lie, mix, mixP, ring, sag, shade, spline, tau, tilted, tube, turned, type Coat, type Kit, type Mason, type P } from './line';
import type { Bearer } from './bearers';
export { deco, shade } from './line';

export const hue = { rose: 0xe0bcb0, cloth: 0xecd8c0, edge: 0xe4c8b4, gilt: 0xeccf94, velvet: 0xe8c8bc, wood: 0xb8946c, flame: 0xffd08a, green: 0x7c9a90, back: 0xdcc0ac };
export const floor: Coat = { tex: 'velvet', tint: hue.velvet, solid: 'cloth', foot: 0 };
export const cloth: Coat = { tex: 'finished', tint: hue.cloth, solid: 'cloth', foot: 0 };
export const wall: Coat = { tex: 'tapestry', tint: hue.rose, solid: 'cloth', foot: 0.2 };
export const edge: Coat = { tex: 'rolledge', tint: hue.edge, solid: 'cloth', foot: 0.15 };
export const gilt: Coat = { tex: 'giltthread', tint: hue.gilt, solid: 'metal', foot: 0 };
export const bears: Bearer = { wood: { tex: 'rack', tint: hue.wood, solid: 'wood', foot: 0 }, iron: { tex: 'brass', tint: hue.gilt, solid: 'metal' }, rope: { tex: 'giltthread', uv: 0.5, tint: hue.gilt, solid: false } };
const oak = bears.wood,
  brass = deco(bears.iron);

/** The axis at (x,y,z), running back along -z for `deep`; facing +z. From the core out to R, a turn every `each` metres. */
export function turns(m: Mason, x: number, y: number, z: number, R: number, o: { yaw?: number; deep?: number; each?: number; core?: number; from?: number; to?: number } = {}) {
  const each = o.each ?? Math.max(0.5, R * 0.09),
    core = o.core ?? R * 0.12,
    n = 28,
    [f0, f1] = [o.from ?? 0, o.to ?? 1],
    r = chance(m, x, y, z, 211),
    k = Math.max(1, Math.round((R - core) / each));
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (let j = 0; j < k; j++) {
      const out = (r() - 0.4) * each * 0.5,
        rad = (i: number, q: number) => core + each * (j + q + i / n);
      for (let i = Math.round(n * f0); i < Math.round(n * f1); i++) {
        const [a0, a1] = [(i / n) * tau, ((i + 1) / n) * tau],
          p = (a: number, q: number, zz: number): P => [Math.cos(a) * q, Math.sin(a) * q, zz],
          l = (rad(i, 0) * tau) / n / 2,
          tint = shade(hue.edge, 0.8 + ((j * 7) % 5) * 0.09);
        // Across the cloth's edge the layers lie side by side, so V runs outwards.
        m.quad(p(a0, rad(i, 0), out), p(a0, rad(i, 0.9), out), p(a1, rad(i + 1, 0.9), out), p(a1, rad(i + 1, 0), out), { ...edge, foot: 0, tint, cell: 6 }, [[i * l, 0], [i * l, each / 2], [(i + 1) * l, each / 2], [(i + 1) * l, 0]]);
        m.quad(p(a0, rad(i, 0.9), out), p(a0, rad(i, 0.9), out - each), p(a1, rad(i + 1, 0.9), out - each), p(a1, rad(i + 1, 0.9), out), { ...cloth, solid: false, tint: shade(hue.cloth, 0.7), cell: 99 });
        m.quad(p(a1, rad(i + 1, 0.9), out - each * 0.2), p(a1, rad(i + 1, 1.02), out - each * 0.2), p(a0, rad(i, 1.02), out - each * 0.2), p(a0, rad(i, 0.9), out - each * 0.2), deco({ tint: 0x3a2420, double: true }));
      }
      if (j % 3 === 2 && f1 - f0 > 0.9) tube(m, Array.from({ length: n + 1 }, (_, i): P => [Math.cos((i / n) * tau) * rad(i, 0.9), Math.sin((i / n) * tau) * rad(i, 0.9), out + 0.03]), each * 0.05, deco(gilt), { n: 4, caps: false });
    }
    const deep = o.deep ?? 0;
    if (deep) for (let i = Math.round(n * f0); i < Math.round(n * f1); i++) {
      const [a0, a1] = [(i / n) * tau, ((i + 1) / n) * tau];
      m.quad([Math.cos(a0) * R, Math.sin(a0) * R, 0], [Math.cos(a0) * R, Math.sin(a0) * R, -deep], [Math.cos(a1) * R, Math.sin(a1) * R, -deep], [Math.cos(a1) * R, Math.sin(a1) * R, 0], { ...cloth, cell: 5 }, [[(a0 * R) / 3, 0], [(a0 * R) / 3, deep / 3], [(a1 * R) / 3, deep / 3], [(a1 * R) / 3, 0]]);
    }
    if (f1 - f0 > 0.9) tilted(m, 0, 0, 0, 0, Math.PI / 2, 0, () => turned(m, 0, -each, 0, [[0, core], [each + 0.6, core], [each + 0.9, core * 0.8]], 14, { ...oak, cell: 99 }));
  });
}
/** Along a -> b (left to right seen from in front, at the foot), going back `run` a layer. */
export function layers(m: Mason, a: P, b: P, n: number, rise = 0.5, run = 0.6, o: { top?: Coat; gilt?: boolean; loose?: number } = {}) {
  const long = dist(a, b),
    r = chance(m, ...a, 223),
    k = Math.max(1, Math.round(long / 4));
  m.at(a[0], a[1], a[2], Math.atan2(-(b[2] - a[2]), b[0] - a[0]), () => {
    for (let i = 0; i < n; i++) {
      const y0 = i * rise,
        deep = run * (n - i),
        outs = Array.from({ length: k + 1 }, () => (r() - 0.3) * (o.loose ?? 0.2)),
        tint = shade(hue.edge, 0.86 + r() * 0.26);
      for (let j = 0; j < k; j++) {
        const [x0, x1] = [(long * j) / k, (long * (j + 1)) / k],
          z = (t: number, q: number) => -i * run + mix(outs[j], outs[j + 1], t) + q;
        // A fold is round: three faces from the foot over the lip to the top.
        const f = (yy: number, q: number, yy2: number, q2: number, c: Coat) => m.quad([x0, y0 + yy, z(0, q)], [x1, y0 + yy, z(1, q)], [x1, y0 + yy2, z(1, q2)], [x0, y0 + yy2, z(0, q2)], c);
        f(0, -0.06, rise * 0.5, 0.05, { ...edge, tint, cell: 3 });
        f(rise * 0.5, 0.05, rise * 0.86, 0, { ...edge, tint: shade(tint, 1.12), cell: 3 });
        f(rise * 0.86, 0, rise, -0.12, { ...edge, tint: shade(tint, 1.35), cell: 3 });
        m.quad([x0, y0 + rise, z(0, -0.12)], [x1, y0 + rise, z(1, -0.12)], [x1, y0 + rise, -i * run - deep], [x0, y0 + rise, -i * run - deep], { ...(o.top ?? cloth), cell: 3 });
        if ((o.gilt ?? true) && i % 3 === 1) m.quad([x0, y0 + rise * 0.9, z(0, 0.012)], [x1, y0 + rise * 0.9, z(1, 0.012)], [x1, y0 + rise * 1.01, z(1, -0.1)], [x0, y0 + rise * 1.01, z(0, -0.1)], deco(gilt));
      }
      for (const [x, s] of [[0, -1], [long, 1]]) m.quad(...((s > 0 ? [[x, y0, 0 - i * run], [x, y0, -i * run - deep], [x, y0 + rise, -i * run - deep], [x, y0 + rise, -i * run - 0.1]] : [[x, y0, -i * run - deep], [x, y0, -i * run], [x, y0 + rise, -i * run - 0.1], [x, y0 + rise, -i * run - deep]]) as [P, P, P, P]), { ...edge, tint, cell: 3 });
    }
  });
}
/** From a to b along the floor's middle. */
export function burrow(m: Mason, a: P, b: P, w: number, h: number, o: { floor?: Coat; wall?: Coat; back?: boolean; swell?: number; roof?: boolean } = {}) {
  const long = dist(a, b),
    n = Math.max(2, Math.round(long / 2.6)),
    swell = o.swell ?? 0.35,
    side: Coat = o.wall ?? (o.back ? { ...wall, tex: 'clothback', tint: hue.back } : wall),
    row = [[-0.5, 0], [-0.56, 0.3], [-0.5, 0.66], [-0.3, 0.95], [0, 1], [0.3, 0.95], [0.5, 0.66], [0.56, 0.3], [0.5, 0]],
    len = row.map((_, i) => row.slice(1, i + 1).reduce((s, p, k) => s + Math.hypot((p[0] - row[k][0]) * w, (p[1] - row[k][1]) * h), 0)),
    p0 = chance(m, ...a, 227)() * 6;
  m.at(a[0], a[1], a[2], Math.atan2(b[0] - a[0], b[2] - a[2]), () => {
    const at = (i: number, j: number): P => {
      const [u, v] = row[i],
        k = 1 + (swell / w) * Math.sin(j * 1.3 + p0 + i * 0.6);
      return [u * w * k, v * h * (v > 0.5 ? 1 + (swell / h) * 0.6 * Math.sin(j * 1.9 + p0) : 1), (long * j) / n];
    };
    for (let j = 0; j < n; j++)
      for (let i = 0; i < 8; i++) {
        const roof = i > 1 && i < 6;
        if (roof && o.roof === false) continue;
        const c = roof ? { ...edge, foot: 0, tint: shade(hue.edge, 0.86) } : side,
          s = roof ? 2 : 6,
          uv = [[(long * (j + 1)) / n / s, len[i] / s], [(long * j) / n / s, len[i] / s], [(long * j) / n / s, len[i + 1] / s], [(long * (j + 1)) / n / s, len[i + 1] / s]] as [number, number][];
        // Tapestry stands upright on both walls.
        const up = i > 3 ? uv.map(([p, q]) => [p, len[8] / s - q] as [number, number]) : uv;
        m.quad(at(i, j + 1), at(i, j), at(i + 1, j), at(i + 1, j + 1), { cell: 3, ...c }, up);
      }
    lie(m, 0, long / 2, w * 1.1, long, 4, n, (u, v) => 0.02 + Math.abs(u) ** 3 * 0.16 + Math.sin(v * n * 1.7 + u * 2) * 0.03, o.floor ?? floor);
    // Where one turn's hem comes out along the foot: gilt, to follow in the dark.
    for (const s of [-1, 1]) tube(m, Array.from({ length: n + 1 }, (_, j): P => [s * w * 0.49, 0.2, (long * j) / n]), 0.05, deco({ ...gilt, uv: 0.4 }), { n: 5, caps: false });
  });
}
/** Hung from the line a -> b (left to right seen from in front), `h` down. */
export function hanging(m: Mason, a: P, b: P, h: number, o: { back?: boolean; rail?: boolean; fold?: number; fringe?: boolean; tint?: number; solid?: boolean; from?: number } = {}) {
  const long = dist(a, b),
    n = Math.max(3, Math.round(long / 1.1)),
    k = o.fold ?? 0.16,
    p = chance(m, ...a, 229)() * 6,
    yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  m.at(a[0], a[1], a[2], yaw, () => {
    const rise = b[1] - a[1],
      z = (u: number, v: number) => k * Math.sin(u * n * 1.9 + p) * (1.2 - v * 0.8),
      at = (u: number, v: number): P => [u * long, rise * u - 0.1 - h * (1 - v), z(u, v)],
      c: Coat = { cell: 99, tex: o.back ? 'clothback' : 'tapestry', tint: o.tint ?? hue.rose, double: true, solid: o.solid ? 'cloth' : false },
      nv = Math.max(2, Math.round(h / 2.4)),
      u0 = o.from ?? 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < nv; j++) {
      const [s0, s1, t0, t1] = [i / n, (i + 1) / n, j / nv, (j + 1) / nv];
      m.quad(at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1), c, [[u0 + (s0 * long) / 6, (t0 * h) / 6 + 0.02], [u0 + (s1 * long) / 6, (t0 * h) / 6 + 0.02], [u0 + (s1 * long) / 6, (t1 * h) / 6 + 0.02], [u0 + (s0 * long) / 6, (t1 * h) / 6 + 0.02]]);
    }
    if (o.fringe ?? true) for (let i = 0; i < n; i++) {
      const [q, w] = [at(i / n, 0), at((i + 1) / n, 0)];
      m.quad([q[0], q[1] - 0.4, q[2]], [w[0], w[1] - 0.4, w[2]], [w[0], w[1] + 0.02, w[2]], [q[0], q[1] + 0.02, q[2]], deco({ tex: 'fringe', tint: hue.gilt, double: true }), [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
    if (o.rail ?? true) {
      tube(m, [[-0.4, 0, 0], [long + 0.4, rise, 0]], 0.09, { ...brass, solid: 'metal' }, { n: 7, hold: 'cable' });
      for (const [x, y] of [[-0.4, 0], [long + 0.4, rise]]) turned(m, x, y - 0.16, 0, [[0, 0.06], [0.08, 0.16], [0.24, 0.16], [0.32, 0.05]], 8, brass);
    }
  });
}
/** Bottom of the first riser at (x,y,z), going up along -z. */
export function stairs(m: Mason, x: number, y: number, z: number, w: number, rise: number, run: number, o: { yaw?: number; carpet?: number; coat?: Coat; sides?: boolean } = {}) {
  const n = Math.max(1, Math.round(rise / 0.32)),
    [h, d] = [rise / n, run / n],
    cw = Math.min(w * 0.7, o.carpet ?? 2.2),
    c = o.coat ?? { ...oak, tint: shade(hue.wood, 1.2) };
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (let i = 0; i < n; i++) {
      m.box(0, h * i, -d * i - (run - d * i) / 2, w, h, run - d * i, { ...c, cell: 3, foot: 0 }, i ? 'bn' : 'n');
      const [y0, y1, z0, z1] = [h * i, h * (i + 1) + 0.025, -d * i + 0.03, -d * (i + 1)],
        v = (i * (h + d)) / 2,
        cc = deco({ tex: 'staircarpet', tint: hue.velvet, cell: 3 });
      m.quad([-cw / 2, y0 + 0.02, z0], [cw / 2, y0 + 0.02, z0], [cw / 2, y1, z0], [-cw / 2, y1, z0], cc, [[0, v], [1, v], [1, v + h / 2], [0, v + h / 2]]);
      m.quad([-cw / 2, y1, z0], [cw / 2, y1, z0], [cw / 2, y1, z1], [-cw / 2, y1, z1], cc, [[0, v + h / 2], [1, v + h / 2], [1, v + (h + d) / 2], [0, v + (h + d) / 2]]);
      m.bar([-cw / 2 - 0.1, y0 + 0.05, z0 + 0.02], [cw / 2 + 0.1, y0 + 0.05, z0 + 0.02], 0.022, brass, 5);
    }
    if (o.sides) for (const s of [-1, 1]) {
      for (let i = 0; i <= n; i += 3) turned(m, s * (w / 2 - 0.1), h * i, -d * Math.min(n - 0.5, i + 0.5), [[0, 0.07], [0.1, 0.08], [0.2, 0.04], [0.7, 0.05], [0.9, 0.09], [1, 0.04]], 7, brass);
      tube(m, [[s * (w / 2 - 0.1), 0.98, -d * 0.5], [s * (w / 2 - 0.1), rise + 0.98, -run + d * 0.5]], 0.06, deco({ ...gilt, uv: 0.4 }), { n: 6 });
    }
  });
}
export function cord(m: Mason, a: P, b: P, o: { r?: number; sag?: number; hold?: 'cable' | 'pole' | false; tassels?: boolean } = {}) {
  const r = o.r ?? 0.09,
    pts = sag(a, b, o.sag ?? dist(a, b) * 0.06, 10),
    hold = o.hold ?? (Math.abs(a[1] - b[1]) > Math.hypot(a[0] - b[0], a[2] - b[2]) ? 'pole' : 'cable');
  tube(m, pts, r, deco({ ...gilt, uv: 0.5 }), { n: 7, hold: hold || undefined });
  if (o.tassels ?? true) for (const p of [a, b]) tassel(m, p[0], p[1], p[2], r * 11);
}
/** Hangs from (x,y,z). */
export function tassel(m: Mason, x: number, y: number, z: number, s: number, o: { tint?: number; hold?: boolean; drop?: number } = {}) {
  const drop = o.drop ?? 0;
  if (drop) tube(m, [[x, y, z], [x, y - drop, z]], s * 0.06, deco({ ...gilt, uv: 0.5 }), { n: 6, hold: (o.hold ?? s > 1) ? 'pole' : undefined });
  const Y = y - drop;
  turned(m, x, Y - s * 0.34, z, [[0, s * 0.1], [s * 0.05, s * 0.17], [s * 0.2, s * 0.19], [s * 0.3, s * 0.12], [s * 0.34, s * 0.05]], 9, { ...gilt, tint: o.tint ?? hue.gilt, solid: s > 2 ? 'cloth' : false, uv: Math.max(0.4, s * 0.4) });
  turned(m, x, Y - s, z, [[0, s * 0.22], [s * 0.34, s * 0.19], [s * 0.66, s * 0.12]], 9, { ...gilt, tint: shade(o.tint ?? hue.velvet, 0.9), solid: s > 2 ? 'cloth' : false, uv: Math.max(0.4, s * 0.4) });
  turned(m, x, Y - s * 0.4, z, [[0, s * 0.14], [s * 0.03, s * 0.16], [s * 0.06, s * 0.14]], 9, brass, { caps: false });
  if (o.hold ?? s > 2) m.hold([x, Y - s, z], [x, Y, z], 'pole');
}
/** Stuck in at (x,y,z), leaning; `s` is the head's width, wide enough to stand on from 1.2. */
export function pin(m: Mason, x: number, y: number, z: number, h: number, o: { yaw?: number; lean?: number; s?: number; tint?: number } = {}) {
  const s = o.s ?? Math.max(0.5, h * 0.14);
  tilted(m, x, y, z, o.yaw ?? 0, 0, o.lean ?? 0.12, () => {
    turned(m, 0, -0.6, 0, [[0, h * 0.01 + 0.03], [h + 0.6, h * 0.01 + 0.05]], 8, { tex: 'reediron', tint: 0xf0e8d8, solid: 'metal', cell: 3 });
    m.hold([0, 0.2, 0], [0, h, 0], 'pole');
    turned(m, 0, h, 0, [[0, s * 0.18], [s * 0.12, s * 0.4], [s * 0.36, s * 0.52], [s * 0.6, s * 0.46], [s * 0.74, s * 0.3]], 12, { tint: o.tint ?? 0xe8dccc, solid: 'glass' });
  });
}
/** Along a -> b. On a wall, a and b are its foot and head and `yaw` the way it faces; stitches stand out enough to climb. */
export function seam(m: Mason, a: P, b: P, w = 0.8, o: { climb?: boolean; yaw?: number; each?: number; tint?: number } = {}) {
  const long = dist(a, b),
    n = Math.max(1, Math.round(long / (o.each ?? w * 0.7))),
    c = deco({ ...gilt, uv: 0.5, tint: o.tint ?? hue.gilt }),
    flat = !o.climb,
    yaw = o.yaw ?? Math.atan2(b[0] - a[0], b[2] - a[2]),
    side: P = [Math.cos(yaw), 0, -Math.sin(yaw)],
    out: P = flat ? [0, 1, 0] : [Math.sin(yaw), 0, Math.cos(yaw)],
    at = (p: P, s: number, q: number): P => [p[0] + side[0] * s + out[0] * q, p[1] + out[1] * q, p[2] + side[2] * s + out[2] * q];
  for (const s of [-1, 1]) tube(m, [at(a, s * w * 0.16, 0.02), at(b, s * w * 0.16, 0.02)], w * 0.12, deco({ ...cloth, tint: hue.velvet }), { n: 5 });
  for (let i = 0; i < n; i++) {
    const p = mixP(a, b, (i + 0.25) / n),
      q = mixP(a, b, (i + 0.75) / n);
    tube(m, [at(p, -w / 2, -0.02), at(p, -w * 0.3, w * 0.14 + 0.05), at(q, w * 0.3, w * 0.14 + 0.05), at(q, w / 2, -0.02)], w * 0.05 + 0.015, c, { n: 5 });
  }
  if (o.climb) m.hold(at(a, 0, w * 0.2 + 0.1), at(b, 0, w * 0.2 + 0.1), 'pole', { face: out, first: long / n / 2, every: long / n, wide: w });
}
/** `who` 0..11, a figure of the tapestry. Middle of its foot at (x,y,z), on a wall behind it, facing +z. */
export function portrait(m: Mason, x: number, y: number, z: number, w: number, who: number, o: { yaw?: number; tilt?: number } = {}) {
  const h = w * 1.28,
    u = (who % 6) / 6,
    v = who < 6 ? 0.5 + 0.105 : 0.105,
    t = w * 0.09;
  tilted(m, x, y + h / 2, z, o.yaw ?? 0, 0, o.tilt ?? 0, () => {
    // Nearly flush with its frame, or the frame's shade would be all it gets.
    m.quad([-w / 2, -h / 2, 0.06 + t * 0.56], [w / 2, -h / 2, 0.06 + t * 0.56], [w / 2, h / 2, 0.06 + t * 0.56], [-w / 2, h / 2, 0.06 + t * 0.56], deco({ tex: 'tapestry', tint: 0xf4dccc }), [[u + 0.012, v], [u + 0.155, v], [u + 0.155, v + 0.3], [u + 0.012, v + 0.3]]);
    for (const s of [-1, 1]) {
      m.box((s * (w + t)) / 2, -h / 2 - t, 0.06, t, h + t * 2, t * 1.2, deco({ ...gilt, uv: 0.6 }));
      m.box(0, (s * (h + t)) / 2 - t / 2, 0.06, w, t, t * 1.2, deco({ ...gilt, uv: 0.6 }));
    }
    tube(m, spline([[-w * 0.3, h / 2 + t, 0.05], [0, h / 2 + w * 0.4, 0.04], [w * 0.3, h / 2 + t, 0.05]], 6), 0.02, brass, { n: 4 });
  });
}
export function cushion(m: Mason, x: number, y: number, z: number, w: number, o: { yaw?: number; h?: number; tint?: number } = {}) {
  const h = o.h ?? w * 0.3,
    c: Coat = { ...floor, tint: o.tint ?? hue.velvet, cell: 99, uv: Math.max(1, w) },
    n = 6,
    f = (u: number, v: number) => (1 - Math.abs(u) ** 2.6) ** 0.6 * (1 - Math.abs(v) ** 2.6) ** 0.6,
    at = (i: number, j: number, s: number): P => {
      const [u, v] = [(i / n) * 2 - 1, (j / n) * 2 - 1],
        k = 1 - 0.1 * (1 - Math.max(Math.abs(u), Math.abs(v)) ** 2) - 0.07 * (Math.abs(u) > 0.9 && Math.abs(v) > 0.9 ? -1 : 0);
      return [(u * w * k) / 2, h * 0.42 + s * h * 0.5 * f(u, v) * (s < 0 ? 0.8 : 1.1), (v * w * k) / 2];
    };
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      m.quad(at(i, j + 1, 1), at(i + 1, j + 1, 1), at(i + 1, j, 1), at(i, j, 1), c);
      if (i === 0 || j === 0 || i === n - 1 || j === n - 1) m.quad(at(i, j, -1), at(i + 1, j, -1), at(i + 1, j + 1, -1), at(i, j + 1, -1), c);
    }
    for (const a of [-1, 1]) for (const b of [-1, 1]) tassel(m, a * w * 0.52, h * 0.5, b * w * 0.52, Math.min(h * 0.45, 0.5));
  });
}
/** Stands on (x,y,z), or hangs from it with `hang` metres of cord. */
export function candelabra(m: Mason, r: Kit | null, x: number, y: number, z: number, s: number, o: { hang?: number; arms?: number; power?: number; reach?: number } = {}) {
  const n = o.arms ?? 5,
    top = o.hang !== undefined ? y - o.hang : y + s;
  if (o.hang !== undefined) {
    tube(m, [[x, y, z], [x, top, z]], 0.04, deco({ ...gilt, uv: 0.4 }), { n: 5 });
    turned(m, x, top - s * 0.4, z, [[0, 0.03], [s * 0.1, s * 0.1], [s * 0.2, s * 0.05], [s * 0.4, s * 0.03]], 8, brass);
  } else turned(m, x, y, z, [[0, s * 0.18], [s * 0.04, s * 0.17], [s * 0.1, s * 0.04], [s * 0.4, s * 0.03], [s * 0.46, s * 0.07], [s * 0.52, s * 0.03], [s * 0.78, s * 0.03]], 8, { ...brass, solid: 'metal' });
  const base = o.hang !== undefined ? top - s * 0.3 : y + s * 0.6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * tau,
      q = s * 0.34,
      e: P = [x + Math.sin(a) * q, base + s * 0.22, z + Math.cos(a) * q];
    tube(m, spline([[x, base, z], [x + Math.sin(a) * q * 0.7, base - s * 0.07, z + Math.cos(a) * q * 0.7], e], 6), s * 0.016 + 0.006, brass, { n: 4 });
    turned(m, e[0], e[1], e[2], [[0, s * 0.03], [s * 0.02, s * 0.06], [s * 0.03, s * 0.028], [s * 0.14, s * 0.026]], 6, deco({ tint: 0xf4e8d0 }));
    turned(m, e[0], e[1] + s * 0.14, e[2], [[0, s * 0.012], [s * 0.04, s * 0.026], [s * 0.12, s * 0.003]], 5, deco({ tint: hue.flame, glow: 1 }));
  }
  m.lamp(x, base + s * 0.36, z, hue.flame, o.reach ?? 7 + s * 3, o.power ?? 1.7);
  r?.halo?.(x, base + s * 0.32, z, hue.flame, s * 1.1, 0.4, 0.1);
}
export function nook(m: Mason, r: Kit | null, x: number, y: number, z: number, kind: 'mender' | 'cushions' | 'frames', o: { yaw?: number; s?: number } = {}) {
  const s = o.s ?? 1.6,
    c = chance(m, x, y, z, 233);
  m.hand(x, y, z, o.yaw ?? c() * tau, () => {
    if (kind === 'mender') {
      // A stool, a hoop with the work in it, a basket of ends.
      turned(m, -s * 0.5, 0, 0.3, [[0, 0.24], [0.06, 0.06], [0.42, 0.06], [0.46, 0.28], [0.56, 0.27]], 9, oak, { cap: { ...floor } });
      tilted(m, s * 0.2, 0.9, 0, 0.2, -0.24, 0, () => {
        tube(m, ring(0, 0, 0, 0.62, { up: true, n: 16 }), 0.04, deco(oak), { n: 5, caps: false });
        m.poly(Array.from({ length: 16 }, (_, i): P => [Math.sin(-(i / 16) * tau) * 0.6, Math.cos(-(i / 16) * tau) * 0.6, 0]), deco({ tex: 'tapestry', tint: hue.rose, double: true }));
      });
      for (const k of [-1, 1]) m.bar([s * 0.2 + k * 0.6, 0, 0.2], [s * 0.2 + k * 0.6, 1.2, -0.06], 0.035, deco(oak), 5);
      turned(m, s * 0.9, 0, 0.7, [[0, 0.24], [0.3, 0.32]], 9, { tex: 'cork', tint: 0xc8a47c, solid: 'wood' }, { cap: deco({ tex: 'giltthread', uv: 0.5, tint: hue.green }) });
      candelabra(m, r, -s * 0.9, 0, -0.5, 1.3, { arms: 3, reach: 7 });
    } else if (kind === 'cushions') {
      cushion(m, 0, 0, 0, s, { yaw: 0.2, tint: 0xf6e2c8 });
      cushion(m, s * 0.7, 0, s * 0.5, s * 0.62, { yaw: 0.9, tint: hue.green });
      cushion(m, 0.1, s * 0.3, -0.1, s * 0.6, { yaw: 1.1, tint: 0xe0c090 });
    } else {
      for (let i = 0; i < 4; i++) m.at((i - 1.5) * s * 0.5, 0, i * 0.1, (c() - 0.5) * 0.4, () => tilted(m, 0, 0, -0.4 + i * 0.12, 0, -0.18, 0, () => portrait(m, 0, 0.12, 0, 0.7 + c() * 0.5, Math.floor(c() * 12))));
      m.box(0, 0, -0.75, s * 2.6, 1.8, 0.16, { ...oak }, 'b');
    }
  });
}
