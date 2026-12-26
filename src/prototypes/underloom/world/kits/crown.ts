/**
 * The Crown: the loom's top above the cliffs, and what is left of the mill's roof on it. Slate, clean white, copper green; the only
 * place with weather. What bears a floor here: rafters and purlins (roof draws its own), tie beams, gable walls, masts' heels.
 *
 *   roof        any w x run x rise          a slated pitch on rafters, seen from below too; `holes` leaves slates off
 *   gutter      any line, 1.2-2.4 m wide    a lead channel to walk in, copper lip, brackets
 *   ridge       any line                    copper-capped ridge beam to walk along, with rolls and finials
 *   gable       5-24 m wide                 stone, with crow steps one can climb and a round window
 *   mast        6-40 m tall                 with yards to stand on and storm cloth; climbable
 *   conductor   3-16 m tall                 copper rod with a ball; leaves the mark 'strike' at its tip
 *   weathercock 1.5-8 m                     a copper heron on a pole
 *   dormer      2.4-4 m wide                small house on a roof with a lit window or a door
 *   skylight    1.5-8 m                     iron and glass, some panes gone, light under it
 *   stackpots   2-7 m tall                  chimney stack with pots
 *   sail        any two rails               storm canvas laced between two lines, bellied by the wind; `walk` to stand on
 *   nest        3-14 m wide                 straw, wool and ribbon in a ring one can stand on
 *   nook        2-5 m                       a cluster to scatter: 'slater', 'rope', 'bell'
 *
 * Coats: `floor` (slates), `duck` (wet boards), `copper`, `lead`, `wall`; `bears` for bearers.ts. Textures: slates copperroof
 * rainwood leadsheet stormcloth gablestone nesting. See them: tools/underloom/kit-sheet.mjs crown pieces
 */
import { beam, chance, deco, dist, drape, mix, mixP, ring, sag, shade, spline, tau, tilted, tube, turned, type Coat, type Kit, type Mason, type P } from './line';
import type { Bearer } from './bearers';
import { lamp } from './common';
export { deco, shade } from './line';

export const hue = { slate: 0xeaf2fa, copper: 0xc4dcd0, wood: 0xe8ecea, lead: 0xe8f0f6, stone: 0xdce0e2, cloth: 0xeceeec, rope: 0xc8c4b4, straw: 0xdccfb0, glow: 0xffe6b0, iron: 0x8c949c };
export const floor: Coat = { tex: 'slates', tint: hue.slate, solid: 'stone', foot: 0 };
export const duck: Coat = { tex: 'rainwood', tint: hue.wood, solid: 'wood', foot: 0 };
export const copper: Coat = { tex: 'copperroof', tint: hue.copper, solid: 'metal', foot: 0 };
export const lead: Coat = { tex: 'leadsheet', tint: hue.lead, solid: 'metal', foot: 0 };
export const wall: Coat = { tex: 'gablestone', tint: hue.stone, solid: 'stone', foot: 0.2 };
export const bears: Bearer = { wood: duck, iron: { tex: 'iron', tint: hue.iron, solid: 'metal' }, rope: { tex: 'twist', tint: hue.rope, solid: false } };
const cloth: Coat = { tex: 'stormcloth', tint: hue.cloth, solid: false };

/** Eaves middle at (x,y,z), going up along -z over `run` by `rise`. */
export function roof(m: Mason, x: number, y: number, z: number, w: number, run: number, rise: number, o: { yaw?: number; coat?: Coat; rafters?: boolean; holes?: number; eaves?: boolean } = {}) {
  const c: Coat = { cell: 3, ...(o.coat ?? floor) },
    long = Math.hypot(run, rise),
    nx = Math.max(1, Math.round(w / 3)),
    ny = Math.max(1, Math.round(long / 3)),
    s = 3,
    r = chance(m, x, y, z, 179),
    t = 0.12,
    at = (u: number, v: number, up = 0): P => [(u - 0.5) * w, v * rise + (up * run) / long, -v * run + (up * rise) / long];
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        if (r() < (o.holes ?? 0)) continue;
        const [u0, u1, v0, v1] = [i / nx, (i + 1) / nx, j / ny, (j + 1) / ny],
          uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([a, b]) => [(a * w) / s, (b * long) / s] as [number, number]);
        m.quad(at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1), c, uv);
        m.quad(at(u0, v1, -t), at(u1, v1, -t), at(u1, v0, -t), at(u0, v0, -t), { ...duck, tint: shade(hue.wood, 0.7), cell: 3 });
      }
    if (o.eaves ?? true) m.quad(at(0, 0, -t), at(1, 0, -t), at(1, 0), at(0, 0), deco({ ...c, tint: shade(c.tint ?? 0xffffff, 1.5) }));
    if (o.rafters ?? true) {
      const n = Math.max(1, Math.round(w / 1.9));
      for (let i = 0; i <= n; i++) beam(m, at(i / n, 0, -t - 0.13), at(i / n, 1, -t - 0.13), 0.14, 0.24, deco({ ...duck, cell: 5 }));
      for (let v = 0.12; v < 1; v += 3.4 / long) beam(m, at(0, v, -t - 0.38), at(1, v, -t - 0.38), 0.24, 0.28, { ...duck, cell: 4, solid: 'wood' });
    }
  });
}
/** Through a and b: the middle of the channel's floor. */
export function gutter(m: Mason, a: P, b: P, w = 1.5, o: { brackets?: number; spill?: boolean; wall?: 'l' | 'r' | '' } = {}) {
  const long = dist(a, b),
    r = chance(m, ...a, 181);
  m.at(a[0], a[1], a[2], Math.atan2(-(b[2] - a[2]), b[0] - a[0]), () => {
    tilted(m, 0, 0, 0, 0, 0, Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2])), () => {
      m.box(long / 2, -0.16, 0, long, 0.16, w, { ...lead, cell: 4 });
      for (const s of [-1, 1]) {
        if (o.wall === (s < 0 ? 'l' : 'r')) continue;
        m.box(long / 2, -0.16, s * (w / 2 + 0.05), long, 0.46, 0.1, { ...copper, cell: 4 }, '', { ...copper, tint: shade(hue.copper, 1.5) });
        tube(m, [[0, 0.3, s * (w / 2 + 0.05)], [long, 0.3, s * (w / 2 + 0.05)]], 0.075, deco({ ...copper, tint: shade(hue.copper, 1.3) }), { n: 6 });
      }
      const n = Math.round(long / (o.brackets ?? 2.6));
      for (let i = 0; i <= n; i++) {
        const x = (long * i) / n;
        m.box(x, -0.4, 0, 0.12, 0.24, w + 0.2, deco(bears.iron), 't');
        for (const s of [-1, 1]) m.box(x, -0.4, s * (w / 2 + 0.13), 0.12, 0.7, 0.07, deco(bears.iron));
      }
      // Leaves of slate and lint lying in it.
      for (let i = 0; i < long / 2; i++) m.box(r() * long, 0, (r() - 0.5) * w * 0.7, 0.24, 0.03, 0.18, deco({ ...floor }), 'b');
    });
  });
}
export function ridge(m: Mason, a: P, b: P, w = 0.5, o: { finials?: boolean; rolls?: boolean } = {}) {
  const long = dist(a, b);
  beam(m, [a[0], a[1] - 0.2, a[2]], [b[0], b[1] - 0.2, b[2]], w, 0.4, { ...copper, cell: 4 });
  if (o.rolls ?? true) for (let i = 0; i <= Math.round(long / 2); i++) {
    const p = mixP(a, b, i / Math.round(long / 2));
    m.at(p[0], p[1], p[2], Math.atan2(b[0] - a[0], b[2] - a[2]), () => m.box(0, -0.4, 0, w + 0.12, 0.44, 0.12, deco({ ...copper, tint: shade(hue.copper, 1.3) }), 'b'));
  }
  if (o.finials ?? true) for (const p of [a, b]) turned(m, p[0], p[1], p[2], [[0, 0.16], [0.2, 0.1], [0.4, 0.2], [0.6, 0.1], [1.3, 0.02]], 8, { ...copper, solid: false });
}
/** Foot middle at (x,y,z), facing +z. Steps up its two slopes are `step` high. */
export function gable(m: Mason, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; thick?: number; body?: number; window?: number; step?: number; glow?: boolean } = {}) {
  const t = o.thick ?? 0.9,
    body = o.body ?? h * 0.35,
    n = Math.max(3, Math.round((h - body) / (o.step ?? 1.1))),
    q = o.window ?? w * 0.24;
  m.at(x, y, z, o.yaw ?? 0, () => {
    const at = body + (h - body) * 0.32,
      gap = [Infinity, -Infinity];
    if (body > 0.1) m.box(0, 0, 0, w, body, t, { ...wall, cell: 4 }, 'bt');
    for (let i = 0; i < n; i++) {
      const y0 = body + ((h - body) * i) / n,
        hh = (h - body) / n,
        half = (w / 2) * (1 - i / n),
        // Leave a square for the round window.
        in_ = q > 0 && y0 + hh > at - q / 2 && y0 < at + q / 2 ? q / 2 : 0;
      if (in_ && half > in_) [gap[0], gap[1]] = [Math.min(gap[0], y0), Math.max(gap[1], y0 + hh)];
      if (in_ && half > in_) for (const s of [-1, 1]) m.box(s * (in_ + (half - in_) / 2), y0, 0, half - in_, hh, t, { ...wall, foot: 0, cell: 4 }, 'b');
      else m.box(0, y0, 0, half * 2, hh, t, { ...wall, foot: 0, cell: 4 }, 'b');
      for (const s of [-1, 1]) m.box(s * (half - w / n / 4), y0 + hh, 0, w / n / 2 + 0.1, 0.12, t + 0.2, { ...lead, cell: 99 }, 'b');
    }
    if (q > 0) {
      // Stone from the round of the window out to the square that the courses leave.
      const k = 20,
        c = { ...wall, foot: 0, cell: 99 },
        edge_ = (i: number): [P, P] => {
          const [sx, sy] = [Math.sin((i / k) * tau), Math.cos((i / k) * tau)],
            f = Math.min(q / 2 / Math.max(1e-3, Math.abs(sx)), (sy > 0 ? gap[1] - at : at - gap[0]) / Math.max(1e-3, Math.abs(sy)));
          return [[sx * q * 0.5, at + sy * q * 0.5, t / 2], [sx * Math.max(q * 0.5, f), at + sy * Math.max(q * 0.5, f), t / 2]];
        };
      for (let i = 0; i < k; i++) {
        const [a0, a1] = edge_(i),
          [b0, b1] = edge_(i + 1),
          back = (p: P): P => [p[0], p[1], -t / 2],
          uv = (p: P): [number, number] => [p[0] / 3, p[1] / 3];
        m.quad(b0, b1, a1, a0, c, [uv(b0), uv(b1), uv(a1), uv(a0)]);
        m.quad(back(a0), back(a1), back(b1), back(b0), c, [uv(a0), uv(a1), uv(b1), uv(b0)]);
        m.quad(a0, back(a0), back(b0), b0, { ...c, tint: shade(hue.stone, 1.2) });
      }
      tube(m, ring(0, at, 0, q * 0.52, { up: true, n: 16 }), Math.min(0.3, q * 0.09), { ...wall, foot: 0, tint: shade(hue.stone, 1.25), solid: 'stone', cell: 99 }, { n: 6, caps: false });
      for (let i = 0; i < 3; i++) m.bar([Math.cos((i * Math.PI) / 3 + 0.3) * q * 0.5, at + Math.sin((i * Math.PI) / 3 + 0.3) * q * 0.5, 0], [-Math.cos((i * Math.PI) / 3 + 0.3) * q * 0.5, at - Math.sin((i * Math.PI) / 3 + 0.3) * q * 0.5, 0], 0.05, deco(bears.iron), 5);
      if (o.glow) m.poly(Array.from({ length: 14 }, (_, i): P => [Math.sin(-(i / 14) * tau) * q * 0.5, at + Math.cos(-(i / 14) * tau) * q * 0.5, -0.02]), { tint: hue.glow, glow: 0.9, solid: false, double: true, cell: 99 });
    }
  });
}
/** Heel at (x,y,z). `yards`: heights, 0..1 of h. */
export function mast(m: Mason, x: number, y: number, z: number, h: number, o: { yaw?: number; yards?: number[]; cloth?: boolean; r?: number; lean?: number; wide?: number } = {}) {
  const R = o.r ?? Math.max(0.16, h * 0.018),
    yards = o.yards ?? [0.55, 0.85],
    w = o.wide ?? h * 0.4;
  tilted(m, x, y, z, o.yaw ?? 0, 0, o.lean ?? 0, () => {
    turned(m, 0, 0, 0, [[0, R * 1.6], [0.5, R * 1.5], [0.7, R], [h * 0.6, R * 0.86], [h, R * 0.5]], 9, { ...duck, cell: 4 });
    m.hold([0, 0.5, 0], [0, h, 0], 'pole');
    for (let k = 1; k < h / 3; k++) turned(m, 0, k * 3, 0, [[0, R * 1.08], [0.3, R * 1.08]], 9, deco({ tex: 'twist', tint: hue.rope, uv: 0.4 }), { caps: false });
    yards.forEach((t, i) => {
      const yy = h * t,
        half = (w / 2) * (1 - i * 0.24);
      m.box(0, yy - R * 0.5, R * 1.1, half * 2, R * 1.1, Math.max(0.34, R * 1.4), { ...duck, cell: 4 });
      for (const s of [-1, 1]) {
        m.bar([s * half * 0.96, yy, R], [0, yy + half * 0.5, 0], 0.03, deco(bears.rope), 3);
        turned(m, s * half, yy - 0.12, R * 1.1, [[0, R * 0.8], [0.24, R * 0.8]], 6, deco(bears.iron));
      }
      if (o.cloth ?? true) {
        const low = (yards[i - 1] ?? 0.2) * h + 0.8,
          c = chance(m, x, y, z, i);
        drape(m, 6, 5, (u, v) => [(u - 0.5) * half * 1.8 * (1 + (1 - v) * 0.08), mix(low, yy - R * 0.6, v) + (v < 0.1 ? Math.abs(u - 0.5) * -0.7 : 0), R * 1.3 + Math.sin(v * Math.PI) * half * 0.34 * (0.7 + 0.3 * Math.sin(u * 6 + c() * 0.2))], cloth, { wide: half * 1.8, high: yy - low });
      }
    });
    turned(m, 0, h, 0, [[0, R * 0.9], [0.1, R * 0.9], [0.24, R * 0.2]], 8, deco(copper));
  });
}
export function conductor(m: Mason, r: Kit | null, x: number, y: number, z: number, h: number, o: { lean?: number; strap?: boolean } = {}) {
  tilted(m, x, y, z, 0, 0, o.lean ?? 0, () => {
    turned(m, 0, 0, 0, [[0, 0.36], [0.16, 0.34], [0.24, 0.1], [h * 0.8, 0.06], [h * 0.82, 0.05]], 8, { ...copper, solid: 'metal' });
    turned(m, 0, h * 0.8, 0, [[0, 0.04], [0.1, 0.2], [0.26, 0.26], [0.42, 0.2], [0.52, 0.04], [h * 0.2, 0.012]], 9, { ...copper, tint: shade(hue.copper, 1.5), solid: false });
    for (const t of [0.3, 0.55]) turned(m, 0, h * t, 0, [[0, 0.08], [0.05, 0.13], [0.14, 0.13], [0.19, 0.08]], 8, deco({ tint: 0xf4f0e4 }));
    m.hold([0, 0.3, 0], [0, h * 0.8, 0], 'pole');
    r?.mark?.('strike', 0, h + 0.1, 0);
  });
}
/** A heron flat out into the wind, which comes from +x. */
export function weathercock(m: Mason, x: number, y: number, z: number, s: number, o: { yaw?: number } = {}) {
  const c: Coat = { ...copper, tint: shade(hue.copper, 1.2), solid: s > 3 ? 'metal' : false, cell: 99, double: true, uv: s * 0.6 };
  m.bar([x, y, z], [x, y + s * 0.62, z], s * 0.02 + 0.02, { ...bears.iron, solid: 'metal' }, 7);
  m.at(x, y + s * 0.62, z, o.yaw ?? 0, () => {
    turned(m, 0, 0, 0, [[0, s * 0.05], [s * 0.03, s * 0.06], [s * 0.06, s * 0.03]], 8, deco(copper));
    // Beak and folded neck into the wind, one wing up, long legs behind.
    const flat = (pts: [number, number][], thick: number, tint = hue.copper) => {
        const t = s * thick,
          q = pts.map(([px, py]): P => [px * s, py * s, t]),
          cc = { ...c, tint: shade(tint, 1.3), double: false };
        m.poly(q, cc);
        m.poly(q.map(([px, py]): P => [px, py, -t]).reverse(), cc);
        q.forEach((p, i) => {
          const n = q[(i + 1) % q.length];
          m.quad([p[0], p[1], -t], [n[0], n[1], -t], n, p, cc);
        });
      };
    flat([[0.3, 0.25], [0.56, 0.22], [0.32, 0.31], [0.25, 0.32]], 0.011);
    flat([[0.18, 0.15], [0.26, 0.17], [0.3, 0.25], [0.25, 0.32], [0.19, 0.27]], 0.016);
    flat([[-0.2, 0.17], [-0.06, 0.09], [0.12, 0.09], [0.26, 0.17], [0.18, 0.21], [-0.02, 0.22]], 0.024);
    flat([[-0.12, 0.19], [0.12, 0.2], [0, 0.42], [-0.2, 0.6]], 0.029, 0xd4ecdc);
    flat([[-0.12, 0.19], [-0.2, 0.6], [-0.34, 0.5], [-0.28, 0.32]], 0.02, 0xb4d0c4);
    flat([[-0.18, 0.13], [-0.18, 0.165], [-0.56, 0.14], [-0.56, 0.125]], 0.008);
    m.bar([-s * 0.5, s * 0.04, 0], [s * 0.5, s * 0.04, 0], s * 0.012, deco(bears.iron), 5);
    m.box(-s * 0.5, -s * 0.03, 0, s * 0.02, s * 0.14, s * 0.012, deco({ ...copper, tint: 0xd8b060 }));
  });
}
/** Sill at (x,y,z) on a pitch, facing +z. */
export function dormer(m: Mason, r: Kit | null, x: number, y: number, z: number, w: number, o: { yaw?: number; door?: boolean; lit?: boolean; deep?: number } = {}) {
  const h = o.door ? 2.7 : w * 0.7,
    deep = o.deep ?? w * 1.2,
    top = h + w * 0.42;
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.box(0, -1, -deep / 2, w, h + 1, deep, { ...lead, cell: 3 }, 'tb');
    m.tri([-w / 2, h, 0], [w / 2, h, 0], [0, top, 0], lead);
    m.quad([w / 2 + 0.2, h - 0.16, 0.24], [w / 2 + 0.2, h - 0.16, -deep], [0, top, -deep], [0, top, 0.24], { ...floor, cell: 3 });
    m.quad([-w / 2 - 0.2, h - 0.16, -deep], [-w / 2 - 0.2, h - 0.16, 0.24], [0, top, 0.24], [0, top, -deep], { ...floor, cell: 3 });
    const lit = o.lit ?? true;
    if (o.door) m.quad([-0.62, 0, 0.03], [0.62, 0, 0.03], [0.62, 2.3, 0.03], [-0.62, 2.3, 0.03], deco({ tex: 'door', tint: 0xa8b4b4 }), [[0, 0], [1, 0], [1, 1], [0, 1]]);
    else m.quad([-w * 0.34, 0.2, 0.03], [w * 0.34, 0.2, 0.03], [w * 0.34, h - 0.14, 0.03], [-w * 0.34, h - 0.14, 0.03], { tex: 'window', tint: lit ? hue.glow : 0x9fb0bc, glow: lit ? 0.9 : 0.2, solid: false, cell: 99 }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    m.box(0, o.door ? -0.16 : 0.06, 0.16, w * 0.86, 0.14, 0.4, { ...lead, cell: 99 });
    if (lit) {
      m.lamp(0, h * 0.6, 1.6, hue.glow, 8, 1.3);
      r?.halo?.(0, h * 0.6, 0.3, hue.glow, 1.8, 0.3, 0.04);
    }
  });
}
/** Frame lying on y (tip it with `pitch`), light falling through it by `down`. */
export function skylight(m: Mason, r: Kit | null, x: number, y: number, z: number, w: number, d: number, o: { yaw?: number; pitch?: number; down?: number; gone?: number; solid?: boolean } = {}) {
  const nx = Math.max(2, Math.round(w / 0.8)),
    nz = Math.max(2, Math.round(d / 1)),
    c = chance(m, x, y, z, 191);
  tilted(m, x, y, z, o.yaw ?? 0, o.pitch ?? 0, 0, () => {
    for (let i = 0; i <= nx; i++) m.box((i / nx - 0.5) * w, 0, 0, i % nx ? 0.06 : 0.2, i % nx ? 0.08 : 0.24, d, deco(bears.iron));
    for (let j = 0; j <= nz; j++) m.box(0, 0, (j / nz - 0.5) * d, w, j % nz ? 0.08 : 0.24, j % nz ? 0.06 : 0.2, deco(bears.iron));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      if (c() < (o.gone ?? 0.16)) continue;
      m.box(((i + 0.5) / nx - 0.5) * w, 0.03, ((j + 0.5) / nz - 0.5) * d, w / nx, 0.02, d / nz, { tex: 'glasspane', tint: shade(0xc8d8e0, 0.8 + c() * 0.4), solid: (o.solid ?? true) ? 'glass' : false, glow: 0.24, cell: 99 }, 'nsew');
    }
    if (o.down) {
      m.lamp(0, -Math.min(3, o.down * 0.4), 0, 0xe4ecf0, o.down + 5, 1.5);
      r?.mark?.('shaft', 0, 0, 0);
    }
  });
}
export function stackpots(m: Mason, x: number, y: number, z: number, h: number, o: { yaw?: number; pots?: number; deep?: number } = {}) {
  const n = o.pots ?? 3,
    w = 0.7 + n * 0.62,
    c = chance(m, x, y, z, 193);
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.box(0, -(o.deep ?? 0), 0, w, h * 0.74 + (o.deep ?? 0), 1, { tex: 'ruinbrick', tint: 0xc4b4b0, solid: 'stone', cell: 3 }, 'b');
    m.box(0, h * 0.74, 0, w + 0.26, 0.24, 1.26, { ...lead, cell: 3 });
    for (let i = 0; i < n; i++) {
      const px = ((i + 0.5) / n - 0.5) * w * 0.86,
        hh = h * (0.18 + c() * 0.1);
      tilted(m, px, h * 0.74 + 0.24, 0, 0, 0, i === 1 ? 0.1 : 0, () => {
        turned(m, 0, 0, 0, [[0, 0.24], [0.1, 0.22], [hh * 0.8, 0.17], [hh * 0.84, 0.24], [hh, 0.22]], 8, { tex: 'tar', tint: 0xd0927a, solid: 'stone' });
      });
    }
  });
}
/** Canvas between the lines a0-a1 and b0-b1 (its two laced edges). `walk` makes it something to stand on. */
export function sail(m: Mason, a0: P, a1: P, b0: P, b1: P, o: { belly?: number; walk?: boolean; tint?: number } = {}) {
  const deep = Math.max(dist(a0, b0), dist(a1, b1)),
    wide = Math.max(dist(a0, a1), dist(b0, b1)),
    belly = o.belly ?? deep * 0.12,
    nu = Math.max(3, Math.min(9, Math.round(wide / 1.4))),
    nv = Math.max(3, Math.min(8, Math.round(deep / 1.4)));
  drape(m, nu, nv, (u, v) => {
    const p = mixP(mixP(a0, a1, u), mixP(b0, b1, u), v);
    return [p[0], p[1] - belly * Math.sin(v * Math.PI) * (0.6 + 0.4 * Math.sin(u * Math.PI)), p[2]];
  }, { ...cloth, tint: o.tint ?? hue.cloth, solid: o.walk ? 'cloth' : false }, { wide, high: deep });
  for (const [p, q] of [[a0, a1], [b0, b1]]) tube(m, sag(p, q, 0.05, 3), 0.06, deco(bears.rope), { n: 5 });
}
export function nest(m: Mason, x: number, y: number, z: number, w: number, o: { h?: number; eggs?: number } = {}) {
  const R = w / 2,
    h = o.h ?? w * 0.2,
    c = chance(m, x, y, z, 197),
    n = 18;
  // A bowl underneath, so that it bears; the sticks on it are for looks.
  turned(m, x, y, z, [[0, R * 0.6], [h * 0.5, R * 0.96], [h, R], [h * 0.98, R * 0.78], [h * 0.45, R * 0.5], [h * 0.38, 0.03]], n, { tex: 'wool', tint: hue.straw, solid: 'earth', cell: 2 }, { caps: false });
  for (let i = 0; i < Math.round(12 + w * 5); i++) {
    const a = c() * tau,
      q = R * (0.8 + c() * 0.24),
      l = w * (0.12 + c() * 0.16),
      hh = y + h * (0.3 + c() * 0.8),
      t = a + 1.57 + (c() - 0.5) * 0.9;
    m.bar([x + Math.sin(a) * q - Math.sin(t) * l, hh - 0.1, z + Math.cos(a) * q - Math.cos(t) * l], [x + Math.sin(a) * q + Math.sin(t) * l, hh + (c() - 0.3) * h * 0.4, z + Math.cos(a) * q + Math.cos(t) * l], 0.03 + w * 0.004, deco({ tint: shade(hue.straw, 0.6 + c() * 0.6) }), 3);
  }
  for (let i = 0; i < Math.round(w * 1.6); i++) {
    const a = c() * tau;
    m.card(x + Math.sin(a) * R * 0.94, y + h * 0.5, z + Math.cos(a) * R * 0.94, w * 0.2 + 0.5, w * 0.16 + 0.5, a + (c() - 0.5), { tex: 'nesting', tint: hue.straw, cell: 99 });
  }
  for (let i = 0; i < (o.eggs ?? 0); i++) turned(m, x + (i - ((o.eggs ?? 0) - 1) / 2) * w * 0.14, y + h * 0.4, z + ((i % 2) - 0.5) * w * 0.12, [[0, w * 0.03], [w * 0.05, w * 0.062], [w * 0.1, w * 0.05], [w * 0.14, w * 0.012]], 9, { tint: 0xeef2ee, solid: 'stone' });
}
export function nook(m: Mason, r: Kit | null, x: number, y: number, z: number, kind: 'slater' | 'rope' | 'bell', o: { yaw?: number; s?: number } = {}) {
  const s = o.s ?? 1.6,
    c = chance(m, x, y, z, 199);
  m.hand(x, y, z, o.yaw ?? c() * tau, () => {
    if (kind === 'slater') {
      for (let i = 0; i < 7; i++) m.box(-s * 0.4 + (c() - 0.5) * 0.08, i * 0.07, (c() - 0.5) * 0.08, 0.8, 0.06, 0.6, { ...floor, tint: shade(hue.slate, 0.8 + c() * 0.4), cell: 99 }, 'b');
      for (let i = 0; i < 4; i++) tilted(m, -s * 0.4 + 0.6 + i * 0.09, 0, 0, Math.PI / 2, -0.3 - i * 0.03, 0, () => m.box(0, 0, 0, 0.6, 0.8, 0.04, { ...floor, solid: false, cell: 99 }, 'b'));
      turned(m, s * 0.6, 0, 0.3, [[0, 0.2], [0.36, 0.26]], 8, { ...copper, uv: 1 }, { caps: 'bottom' });
      m.bar([s * 0.3, 0.04, 0.8], [s * 0.9, 0.05, 0.6], 0.03, deco({ ...duck, tint: 0xe0c8a0 }), 5);
      m.box(s * 0.92, 0.02, 0.58, 0.12, 0.09, 0.26, deco(bears.iron));
    } else if (kind === 'rope') {
      for (let k = 0; k < 4; k++) tube(m, ring(0, 0.06 + k * 0.1, 0, 0.46 - (k % 2) * 0.05, { n: 12 }), 0.06, deco(bears.rope), { n: 5, caps: false });
      tube(m, spline([[0.44, 0.4, 0], [0.7, 0.1, 0.4], [1.2, 0.06, 0.2], [1.6, 0.06, 0.7]], 10), 0.06, deco(bears.rope), { n: 5 });
      for (const [px, pz] of [[-0.8, 0.3], [-0.6, -0.6]]) turned(m, px, 0, pz, [[0, 0.24], [0.08, 0.24], [0.1, 0.12], [0.34, 0.12], [0.36, 0.24], [0.44, 0.24]], 9, { ...duck });
      lamp(m, r, 0.7, 0, -0.5, { kind: 'post', h: 1.1, size: 0.8, color: hue.glow, reach: 8 });
    } else {
      for (const k of [-1, 1]) m.box(k * 0.8, 0, 0, 0.18, 2.2, 0.24, duck, 'b');
      m.box(0, 2.2, 0, 2.2, 0.2, 0.3, duck);
      turned(m, 0, 1.3, 0, [[0, 0.44], [0.04, 0.45], [0.16, 0.36], [0.5, 0.28], [0.68, 0.22], [0.74, 0.08]], 12, { ...copper, uv: 1.5 });
      m.bar([0, 2, 0], [0, 2.2, 0], 0.03, deco(bears.iron), 4);
      m.bar([0, 1.5, 0], [0.04, 0.9, 0.05], 0.018, deco(bears.rope), 4);
    }
  });
}
