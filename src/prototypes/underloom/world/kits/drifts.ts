/**
 * The Drifts: soft banks, and the roofs of a mill showing through them. White to lilac; tan for wool; every light is a stove's.
 *
 *   dune        3-60 m across, up to 0.4 of it high   a drift of lint you walk over; `ridge` makes it long, `cut` breaks one side off sheer
 *   chimney     3-16 m tall, 1.4-4 m thick            brick, with pots and a hat of lint. The rim is a platform (walls 0.5 m)
 *   dormer      2.4-4 m wide                          an attic window half buried, a stove's light behind the frost
 *   roof        any w x d, 25-50 degrees              shingles going down into the lint, ridge along x
 *   hackle      3-14 m wide, 2-6 m tall               a comb of steel pins, points up; the tray it stands in can be stood on
 *   roller      1.6-7 m thick, any length             a carding roller on two bearings, wire all round; stands still (build your own part to turn it)
 *   hooks       any length                            a rail of coat hooks at 2.6 m with coats on: each hook can be hung from
 *   bale        1-4 m each way                        wool, tied both ways. The platform of the place
 *   lapRoll     1-3 m thick, 2-6 m long               wool wound on a core, on its side; walkable
 *   burr        0.5-5 m                               a seed ball, all hooks. Solid from 1.5 m, and soft: pins hold
 *   corkPillar  1.5-5 m thick, any height             for climbing with pins; lint on the shelves of it
 *   marker      2-5 m                                 a pole with a rag: they show the way in the white. `lit` gives it a lamp
 *   belt        any length, 3-9 m wide                combed fleece going over rollers, from a to b
 *   stove       1.1 m                                 iron, a pipe, a red glow, and the light of the room
 *   finds       2.4 x 2 m                             shelf of things pulled out of the lint: buttons, teeth, one shoe
 *   cornice     any length                            wisps along an edge: over doorways, under eaves, along a cut bank
 *   nook        2-5 m                                 a cluster to scatter at eye level: 'wool', 'camp', 'scrap', 'burrs'
 *   footbridge  3-12 m                                two planks and a rope on poles
 *
 * Coats: `floor` (deep), `path` (trodden), `brick`, `wood`. Textures: lint trodden rime wool lap wire snowroof frostpane coat wisps.
 * See them: tools/underloom/kit-sheet.mjs drifts pieces
 */
import { beam, chance, deco, dist, drape, lie, lump, mixP, pick, ring, sag, shade, spline, tau, tilted, tube, turned, type Coat, type Kit, type Mason, type P } from './line';
import { lamp, ledge } from './common';
export { deco, shade } from './line';

export const hue = { lint: 0xe9e7ef, shade: 0xb9b5cb, wool: 0xd6b88e, brick: 0xc9b0a0, wood: 0xa29488, iron: 0x6a6674, stove: 0xffb060, rag: 0xb4503c };
export const floor: Coat = { tex: 'lint', tint: 0xf0eef4, solid: 'earth' };
export const path: Coat = { tex: 'trodden', tint: 0xe4dfe6, solid: 'earth' };
export const brick: Coat = { tex: 'rime', tint: hue.brick, solid: 'stone', foot: 0.2 };
export const wood: Coat = { tex: 'plank', tint: hue.wood, solid: 'wood', foot: 0.25 };
const iron: Coat = { tex: 'iron', tint: hue.iron, solid: 'metal' };

/** `lie` for snow: every corner faces the way the whole surface does there, so that light runs over it and shows no folds. */
export function soft(m: Mason, x: number, z: number, w: number, d: number, nx: number, nz: number, f: (u: number, v: number) => number | null, coat: Coat) {
  const c: Coat = { cell: 99, ...coat },
    s = coat.uv ?? 4,
    at = (i: number, j: number): P | null => {
      const u = (i / nx) * 2 - 1,
        v = (j / nz) * 2 - 1,
        y = f(u, v);
      return y === null ? null : [x + (u * w) / 2, y, z + (v * d) / 2];
    },
    rows = Array.from({ length: nz + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_, i) => at(i, j))),
    face = (i: number, j: number): P => {
      const p = rows[j][i]!,
        slope = (a: P | null | undefined, b: P | null | undefined, k: 0 | 2) => {
          const [q, r] = [a ?? p, b ?? p];
          return r[k] - q[k] ? (r[1] - q[1]) / (r[k] - q[k]) : 0;
        },
        [sx, sz] = [slope(rows[j][i - 1], rows[j][i + 1], 0), slope(rows[j - 1]?.[i], rows[j + 1]?.[i], 2)],
        l = Math.hypot(sx, 1, sz);
      return [-sx / l, 1 / l, -sz / l];
    };
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const k = [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]] as [number, number][],
        p = k.map(([a, b]) => rows[b][a]);
      if (p.some((q) => !q)) continue;
      const [a, b, e, g] = p as P[],
        turn = Math.abs(a[1] - e[1]) > Math.abs(b[1] - g[1]) ? [1, 2, 3, 0] : [0, 1, 2, 3],
        q = turn.map((t) => (p as P[])[t]);
      m.quad(q[0], q[1], q[2], q[3], c, q.map((o) => [o[0] / s, -o[2] / s]), { nor: turn.map((t) => face(...k[t])) });
    }
}

export function dune(m: Mason, x: number, y: number, z: number, w: number, d: number, h: number, o: { yaw?: number; ridge?: number; cut?: boolean; tint?: number; n?: number; hairs?: number } = {}) {
  const r = chance(m, x, y, z),
    n = o.n ?? Math.max(8, Math.min(16, Math.round(Math.max(w, d) / 1.5))),
    a = r() * tau,
    b = r() * tau,
    ridge = Math.min(0.9, o.ridge ?? 0),
    f = (u: number, v: number) => {
      const long = Math.max(0, Math.abs(u) - ridge) / (1 - ridge),
        // Steeper on the lee side (+z), and the crest wanders.
        crest = o.cut ? 0.3 : 0.16 + 0.12 * Math.sin(u * 2.6 + a),
        t = v > crest ? (v - crest) / (1 - crest) : (crest - v) / (1 + crest);
      if (o.cut && v > crest + 0.24) return null;
      if (Math.hypot(long, t) > 1.35) return null;
      const across = o.cut && v > crest ? 1 : Math.max(0, 1 - t * t) ** 2;
      return -0.08 + h * across * Math.max(0, 1 - long * long) ** 2 * (1 + 0.1 * Math.sin(u * 5 + b));
    };
  m.at(x, y, z, o.yaw ?? 0, () => {
    soft(m, 0, 0, w, d, n, n, f, { ...floor, tint: o.tint ?? floor.tint });
    if (o.cut) {
      // The broken face: layers.
      const rows = 8,
        // The last row of the grid that is still there.
        v = (Math.floor((1.539 / 2) * n) / n) * 2 - 1,
        at = (u: number): P => [(u * w) / 2, f(u, v) ?? 0, (v * d) / 2];
      for (let i = 0; i < rows; i++) {
        const p = at((i / rows) * 2 - 1),
          q = at(((i + 1) / rows) * 2 - 1);
        if (p[1] < 0.05 && q[1] < 0.05) continue;
        m.quad([p[0], -0.1, p[2] + 0.1], [q[0], -0.1, q[2] + 0.1], q, p, { tex: 'lap', tint: hue.lint, solid: 'earth', cell: 99 });
        if (p[1] > 0.8) m.card((p[0] + q[0]) / 2, Math.min(p[1], q[1]) - 0.55, p[2] + 0.14, w / rows + 0.3, 0.7, 0, { tex: 'wisps', tint: hue.lint, cell: 99 });
      }
    }
  });
}
export function cornice(m: Mason, a: P, b: P, o: { h?: number; tint?: number; out?: number } = {}) {
  const long = dist(a, b),
    n = Math.max(1, Math.round(long / 1.5)),
    r = chance(m, ...a),
    yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  for (let i = 0; i < n; i++) {
    const p = mixP(a, b, (i + 0.5) / n),
      h = (o.h ?? 0.7) * (0.7 + r() * 0.6);
    m.card(p[0], p[1] - h * 0.9, p[2], (long / n) * 1.25, h, yaw + (r() - 0.5) * 0.16, { tex: 'wisps', tint: o.tint ?? hue.lint, cell: 99 });
  }
}
/** Soft cap on something w by d: a pillow of lint with its edge hanging. Walkable, 0.15-0.4 m thick. */
export function cap(m: Mason, x: number, y: number, z: number, w: number, d: number, h = 0.24, solid = true) {
  soft(m, x, z, w * 1.08, d * 1.08, 4, 4, (u, v) => y + h * (1 - Math.max(Math.abs(u), Math.abs(v)) ** 3) + 0.01, { ...floor, solid: solid ? 'earth' : false });
  for (const [a, b] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]])
    cornice(m, [x + (a[0] * w) / 2, y + 0.1, z + (a[1] * d) / 2], [x + (b[0] * w) / 2, y + 0.1, z + (b[1] * d) / 2], { h: Math.min(0.7, h * 2) });
}
export function chimney(m: Mason, x: number, y: number, z: number, w: number, h: number, o: { d?: number; pots?: number; lean?: number; smoke?: Kit; cap?: boolean } = {}) {
  const d = o.d ?? w * 0.8,
    r = chance(m, x, y, z);
  tilted(m, x, y, z, 0, 0, o.lean ?? 0, () => {
    m.box(0, -0.5, 0, w, h * 0.86 + 0.5, d, { ...brick, cell: 2.4 }, 'tb');
    m.box(0, h * 0.86, 0, w + 0.3, h * 0.05, d + 0.3, { ...brick, tint: shade(hue.brick, 1.3), foot: 0 }, '');
    m.box(0, h * 0.91, 0, w + 0.1, h * 0.09, d + 0.1, { ...brick, foot: 0 }, 'b', { tint: 0x2a2430, solid: 'stone' });
    if (o.cap ?? true) cap(m, 0, h, 0, w * 0.96, d * 0.96, 0.3);
    const n = o.pots ?? 2;
    for (let i = 0; i < n; i++) {
      const px = n > 1 ? (i / (n - 1) - 0.5) * w * 0.55 : 0,
        k = 0.8 + r() * 0.5;
      turned(m, px, h + 0.05, 0, [[0, 0.3], [0.7 * k, 0.24], [0.74 * k, 0.32], [0.9 * k, 0.3]], 8, { ...brick, tint: 0xb98a72, solid: 'stone' }, { caps: 'top', cap: { tint: 0x1c1620, solid: 'stone' } });
      if (o.smoke) o.smoke.mark('smoke', x + px, y + h + 1, z);
    }
  });
}
/** Window end faces +z. `glow` 0 for one with nobody home. */
export function dormer(m: Mason, r: Kit | null, x: number, y: number, z: number, w: number, o: { yaw?: number; glow?: number; deep?: number; sunk?: number } = {}) {
  const h = w * 0.72,
    deep = o.deep ?? w * 1.3,
    top = h + w * 0.42,
    g = o.glow ?? 0.55;
  m.at(x, y - (o.sunk ?? 0), z, o.yaw ?? 0, () => {
    m.box(0, 0, -deep / 2, w, h, deep, { ...wood, cell: 2 }, 'tbn');
    m.tri([-w / 2, h, 0], [w / 2, h, 0], [0, top, 0], wood);
    const e = 0.32,
      R: Coat = { tex: 'snowroof', tint: 0xb0a2a4, solid: 'wood', cell: 2 };
    for (const s of [-1, 1]) {
      const p: P[] = [[s * (w / 2 + e), h - e * 0.8, 0.3], [s * (w / 2 + e), h - e * 0.8, -deep], [0, top + 0.06, -deep], [0, top + 0.06, 0.3]];
      m.quad(...((s > 0 ? p : [p[1], p[0], p[3], p[2]]) as [P, P, P, P]), R);
      beam(m, [s * (w / 2 + e), h - e * 0.8, 0.3], [0, top + 0.06, 0.3], 0.1, 0.18, deco({ tex: 'plank', tint: shade(hue.wood, 1.3) }));
    }
    m.quad([-w * 0.32, h * 0.2, 0.05], [w * 0.32, h * 0.2, 0.05], [w * 0.32, h * 1.04, 0.05], [-w * 0.32, h * 1.04, 0.05], { tex: 'frostpane', tint: g ? 0xffffff : 0x8f8ca6, glow: g, solid: false, cell: 99 }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    beam(m, [-w * 0.4, h * 0.17, 0.14], [w * 0.4, h * 0.17, 0.14], 0.34, 0.1, { ...wood, tint: shade(hue.wood, 1.35) });
    lie(m, 0, 0.1, w * 1.4, 2.2, 5, 3, (u, v) => h * 0.24 * (1 - Math.abs(u) ** 2) * (1 - v ** 2) - 0.04, floor);
    if (g) {
      m.lamp(0, h * 0.7, 1, hue.stove, 9, g * 2.4);
      r?.halo?.(0, h * 0.66, 0.2, hue.stove, w * 1.1, g * 0.5, 0.05);
    }
  });
}
/** Ridge along x at the middle top: (x,y,z) is the middle of the eaves' plane. */
export function roof(m: Mason, x: number, y: number, z: number, w: number, d: number, h: number, o: { yaw?: number; ends?: boolean | Coat; under?: boolean } = {}) {
  const c: Coat = { tex: 'snowroof', tint: 0xb4a6a8, solid: 'wood', cell: 3 };
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.quad([-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, h, 0], [-w / 2, h, 0], c);
    m.quad([w / 2, 0, -d / 2], [-w / 2, 0, -d / 2], [-w / 2, h, 0], [w / 2, h, 0], c);
    if (o.ends ?? true) {
      const e: Coat = typeof o.ends === 'object' ? o.ends : { ...brick, cell: 3 };
      m.tri([w / 2, 0, d / 2], [w / 2, 0, -d / 2], [w / 2, h, 0], e);
      m.tri([-w / 2, 0, -d / 2], [-w / 2, 0, d / 2], [-w / 2, h, 0], e);
    }
    // Its eaves from below, where it stands free.
    if (o.under) m.quad([-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, 0, d / 2], [-w / 2, 0, d / 2], { ...wood, tint: shade(hue.wood, 0.7), cell: 3 });
    // Lint lies along the ridge: it is also the path.
    lie(m, 0, 0, w, 1.5, Math.max(3, Math.round(w / 2)), 4, (u, v) => h + 0.16 - v * v * (0.55 + 0.12 * Math.sin(u * 9)), floor);
  });
}
/** Front of the tray faces +z; the pins lean a little forward. */
export function hackle(m: Mason, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; rows?: number; fluff?: number } = {}) {
  const r = chance(m, x, y, z),
    n = Math.round(w / Math.max(0.32, h * 0.13)),
    rows = o.rows ?? 2,
    d = rows * 0.5 + 0.5,
    tray = Math.min(0.9, h * 0.24);
  m.at(x, y, z, o.yaw ?? 0, () => {
    ledge(m, 0, 0, 0, w, tray, d, wood);
    m.clip(0, tray, 0, w - 0.2, h * 0.7, d * 0.5, 'spikes');
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < n; i++) {
        if (r() < 0.05) continue;
        const px = ((i + 0.5 + (j % 2) * 0.5) / (n + 0.5) - 0.5) * (w - 0.3),
          pz = ((j + 0.5) / rows - 0.5) * (d - 0.4),
          k = r() < 0.06 ? 0.5 : 0.94 + r() * 0.08,
          bent = r() < 0.08 ? (r() - 0.5) * 0.7 : 0;
        m.bar([px, tray, pz], [px + bent, h * k, pz + h * 0.06], 0.055 * Math.min(1.6, h / 3), deco({ tex: 'iron', tint: 0xc2c0cc }), 4, 0.008);
      }
    for (let i = 0; i < (o.fluff ?? Math.round(w / 2.5)); i++) m.card((r() - 0.5) * w * 0.9, h * (0.3 + r() * 0.4), d * 0.25 + 0.12, 1.5 + r(), 0.8, (r() - 0.5) * 0.3, { tex: 'wisps', tint: hue.lint, cell: 99 });
  });
}
/** Axle along x at (x,y,z). */
export function roller(m: Mason, x: number, y: number, z: number, thick: number, long: number, o: { yaw?: number; stand?: number | false; tint?: number; wool?: boolean; /** The ends of the axle are walked into. */ axle?: boolean } = {}) {
  const R = thick / 2,
    n = thick > 4 ? 16 : 12;
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.at(0, 0, 0, 0, () =>
      tilted(m, -long / 2, 0, 0, 0, 0, -Math.PI / 2, () => {
        turned(m, 0, 0, 0, [[0, R], [long, R]], n, { tex: o.wool ? 'wool' : 'wire', uv: o.wool ? 1.5 : 1.5, tint: o.tint ?? (o.wool ? hue.lint : 0x9c98a8), solid: o.wool ? 'cloth' : 'metal', cell: 3 }, { caps: true, cap: { ...wood, tint: shade(hue.wood, 0.8) } });
        for (const q of [0.03, long - 0.12]) turned(m, 0, q, 0, [[0, R + 0.06], [0.1, R + 0.06]], n, deco(iron));
        turned(m, 0, -0.6, 0, [[0, thick * 0.07], [long + 1.2, thick * 0.07]], 8, { ...iron, solid: o.axle ? 'metal' : false });
      }),
    );
    if (o.stand !== false) for (const s of [-1, 1]) {
      const X = s * (long / 2 + 0.42),
        h = o.stand ?? R + 0.6;
      m.box(X, -h, 0, 0.34, h - thick * 0.05, thick * 0.34, { ...iron, tint: shade(hue.iron, 0.9), foot: 0.3 }, 'b');
      m.box(X, -thick * 0.06, 0, 0.42, thick * 0.2, thick * 0.2, { ...iron }, '');
      for (const q of [-1, 1]) beam(m, [X, -h, q * thick * 0.42], [X, -h * 0.35, q * thick * 0.12], 0.16, 0.2, deco(iron));
    }
  });
}
/** Rail from a to b on a wall behind it; hooks point out along the wall's face (to the right of a -> b, seen from above). */
export function hooks(m: Mason, a: P, b: P, o: { coats?: number; each?: number; size?: number; hold?: boolean; tints?: number[] } = {}) {
  const long = dist(a, b),
    n = Math.max(1, Math.round(long / (o.each ?? 0.95))),
    r = chance(m, ...a),
    k = o.size ?? 1,
    yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  m.at(...a, yaw, () => {
    m.box(long / 2, -0.12 * k, 0.05, long, 0.24 * k, 0.1, deco({ ...wood, tint: shade(hue.wood, 0.85), solid: false }));
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * long;
      tube(m, spline([[x, 0.02, 0.1], [x, -0.03 * k, 0.26 * k], [x, -0.16 * k, 0.32 * k], [x, -0.14 * k, 0.42 * k], [x, 0.04 * k, 0.44 * k]], 6), 0.026 * k, deco({ tex: 'brass', tint: 0xa89a80 }), { n: 4 });
      if (o.hold ?? true) m.hold([x - 0.16, -0.16 * k, 0.33 * k], [x + 0.16, -0.16 * k, 0.33 * k], 'cable');
      if (r() < (o.coats ?? 0.75)) {
        const h = 1.75 * k * (0.86 + r() * 0.24);
        m.card(x, -0.06 * k - h, 0.3 * k, 1.05 * k, h, (r() - 0.5) * 0.5, { tex: 'coat', tint: pick(r, o.tints ?? [0x7d7890, 0x95805f, 0x6c7f86, 0x9a6a5a, 0x5f5a70, 0xa89c8c]), cell: 99 });
      }
    }
  });
}
/** Bottom middle at (x,y,z). */
export function bale(m: Mason, x: number, y: number, z: number, w: number, h: number, d: number, o: { yaw?: number; tint?: number; cap?: boolean; ties?: number } = {}) {
  const r = chance(m, x, y, z),
    tint = o.tint ?? hue.wool,
    k = 0.06 * Math.min(w, d);
  m.at(x, y, z, (o.yaw ?? 0) + (r() - 0.5) * 0.08, () => {
    // Fat in the middle, so three rows of box.
    const at = (yy: number, q: number): P[] => [[-w / 2 - q, yy, d / 2 + q], [w / 2 + q, yy, d / 2 + q], [w / 2 + q, yy, -d / 2 - q], [-w / 2 - q, yy, -d / 2 - q]],
      rows = [at(0, 0), at(h * 0.3, k), at(h * 0.7, k), at(h, 0)],
      c: Coat = { tex: 'lap', tint, solid: 'cloth', cell: 2 };
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) m.quad(rows[j][i], rows[j][(i + 1) % 4], rows[j + 1][(i + 1) % 4], rows[j + 1][i], c);
    lie(m, 0, 0, w, d, 4, 4, (u, v) => h + 0.09 * (1 - Math.max(Math.abs(u), Math.abs(v)) ** 2) + 0.004, { tex: 'wool', tint: shade(tint, 1.15), solid: 'cloth' });
    const n = o.ties ?? Math.max(1, Math.round(w / 1.1));
    for (let i = 0; i < n; i++) {
      const X = ((i + 0.5) / n - 0.5) * w;
      tube(m, [[X, 0, d / 2 + 0.03], [X, h * 0.3, d / 2 + k + 0.02], [X, h * 0.7, d / 2 + k + 0.02], [X, h + 0.02, d / 2], [X, h + 0.08, 0], [X, h + 0.02, -d / 2], [X, h * 0.7, -d / 2 - k - 0.02], [X, h * 0.3, -d / 2 - k - 0.02], [X, 0, -d / 2 - 0.03]], 0.035, deco({ tex: 'twist', uv: 0.4, tint: hue.rag }), { n: 4, caps: false });
    }
    if (o.cap) cap(m, 0, h + 0.05, 0, w, d, 0.2);
  });
}
/** Lying on y with its axis along x. */
export function lapRoll(m: Mason, x: number, y: number, z: number, thick: number, long: number, o: { yaw?: number; tint?: number; loose?: boolean; tied?: boolean; /** The loose end holds a foot. */ trod?: boolean } = {}) {
  const R = thick / 2,
    tint = o.tint ?? 0xd8c8b0;
  m.at(x, y, z, o.yaw ?? 0, () => {
    tilted(m, -long / 2, R, 0, 0, 0, -Math.PI / 2, () => turned(m, 0, 0, 0, [[0, R * 0.97], [long * 0.06, R], [long * 0.94, R], [long, R * 0.97]], 12, { tex: 'wool', tint, solid: 'cloth', cell: 3 }, { caps: false }));
    for (const s of [-1, 1]) {
      const X = (s * long) / 2,
        disc = Array.from({ length: 12 }, (_, i): P => [X, R + Math.cos((i / 12) * tau) * R * 0.97, -s * Math.sin((-i / 12) * tau) * -R * 0.97]);
      m.poly(s > 0 ? disc.reverse() : disc, { tex: 'lap', tint: shade(tint, 0.85), solid: 'cloth', double: true });
      // Its winding, end on.
      tube(m, spline(Array.from({ length: 14 }, (_, i): P => [X + s * 0.02, R + Math.cos(i * 1.2) * R * (0.94 - i * 0.055), Math.sin(i * 1.2) * R * (0.94 - i * 0.055)]), o.tied ? 36 : 22), 0.018 * thick, deco({ tex: 'wool', tint: shade(tint, 0.62) }), { n: 3 });
    }
    // String round it, twice, and a label.
    if (o.tied) {
      for (const s of [-0.28, 0.28]) tube(m, Array.from({ length: 13 }, (_, i): P => [s * long + 0.05 * Math.sin(i), R + Math.cos((i / 12) * tau) * (R + 0.03), Math.sin((i / 12) * tau) * (R + 0.03)]), 0.04, deco({ tex: 'twist', tint: 0x4c4a66 }), { n: 4, caps: false });
      m.quad([-0.4, R * 0.72, R + 0.05], [0.4, R * 0.76, R + 0.05], [0.4, R * 1.24, R + 0.05], [-0.4, R * 1.2, R + 0.05], { tex: 'plain', tint: 0xf4ecd8, solid: false, cell: 99 });
      for (const q of [0.9, 1.02]) m.quad([-0.28, R * q, R + 0.06], [0.24, R * q, R + 0.06], [0.24, R * (q + 0.035), R + 0.06], [-0.28, R * (q + 0.035), R + 0.06], { tex: 'plain', tint: 0x4a4458, solid: false, cell: 99 });
    }
    // The loose end.
    if (o.loose ?? true) drape(m, 2, 3, (u, v) => [(u - 0.5) * long * 0.96, 0.02 + v * v * R * 0.5, R * 0.75 + (1 - v) * 1.1], { tex: 'wool', tint: shade(tint, 1.1), solid: o.trod ? 'cloth' : false }, { wide: long, high: 1.4 });
  });
}
export function burr(m: Mason, x: number, y: number, z: number, s: number, o: { tint?: number; solid?: boolean; spikes?: number } = {}) {
  const r = chance(m, x, y, z),
    R = s * 0.34,
    n = o.spikes ?? (s > 2 ? 46 : 28),
    c: Coat = deco({ tex: 'plank', tint: o.tint ?? 0x8f7758 });
  m.at(x, y + s * 0.42, z, r() * tau, () => {
    lump(m, 0, -R, 0, R * 2, R * 2, R * 2, { tex: 'wool', tint: o.tint ?? 0x9b8260, solid: (o.solid ?? s >= 1.5) ? 'cork' : false }, r, 8);
    for (let i = 0; i < n; i++) {
      // Even over a ball, with the hook bent over at the tip.
      const h = 1 - (2 * (i + 0.5)) / n,
        q = Math.sqrt(1 - h * h),
        a = i * 2.39996,
        d: P = [Math.sin(a) * q, h, Math.cos(a) * q],
        at = (k: number, e = 0): P => [d[0] * k + e * d[2], d[1] * k - Math.abs(e) * 0.4, d[2] * k - e * d[0]];
      if (h < -0.8) continue;
      m.bar(at(R * 0.85), at(s * 0.47), s * 0.016, c, 3, s * 0.008);
      m.bar(at(s * 0.47), at(s * 0.5, s * 0.05), s * 0.008, c, 3, 0.002);
    }
  });
}
export function corkPillar(m: Mason, x: number, y: number, z: number, thick: number, h: number, o: { shelves?: number; tint?: number; hoops?: boolean; rest?: readonly (readonly [turn: number, up: number])[] } = {}) {
  const r = chance(m, x, y, z),
    R = thick / 2,
    k = Math.max(2, Math.round(h / 2.5)),
    rows = Array.from({ length: k + 1 }, (_, i): [number, number] => [(h * i) / k, R * (0.86 + r() * 0.24)]),
    turn = r() * 6;
  const sides = 16, amber = deco({ tex: 'brass', tint: 0xae8f64 });
  turned(m, x, y, z, rows, sides, { tex: 'cork', tint: o.tint ?? 0xc4a688, solid: 'cork', cell: 2, foot: 0.3 }, { turn });
  // One mat to the next, with a folded lip. Nothing stands proud enough to catch a pin.
  if (o.hoops) rows.forEach(([up, q], i) => {
    if (i % 3 !== 1 || i >= k) return;
    turned(m, x, y + up, z, [[-0.18, q + 0.016], [-0.14, q + 0.068], [0.14, q + 0.068], [0.18, q + 0.016]], sides, { ...iron, tint: 0x505062, solid: false, cell: 99 }, { turn, caps: false });
    for (let j = 0; j < sides; j += 2) {
      const a = turn + (j + 0.5) * tau / sides;
      m.bar([x + q * Math.sin(a), y + up, z + q * Math.cos(a)], [x + (q + 0.088) * Math.sin(a), y + up, z + (q + 0.088) * Math.cos(a)], 0.064, amber, 6);
    }
  });
  const shelf = (a: number, yy: number) =>
    m.at(x + Math.sin(a) * R, yy, z + Math.cos(a) * R, a, () => {
      m.prism([[-0.9, 0.7], [0.9, 0.7], [1.1, -0.4], [-1.1, -0.4]], -0.3, 0, { tex: 'cork', tint: shade(0xc4a688, 0.8), solid: 'cork', cell: 99 });
      cap(m, 0, 0, 0.15, 1.7, 1, 0.16);
    });
  for (let i = 0; i < (o.shelves ?? Math.round(h / 5)); i++) {
    const a = i * 2.4 + r();
    shelf(a, y + h * ((i + 0.7) / ((o.shelves ?? Math.round(h / 5)) + 0.5)));
    // On the way to the first, each round the corner from the next: whoever has only one pin has to stand somewhere.
    if (!i) for (const [turn, up] of o.rest ?? []) shelf(a + turn, up);
  }
  // The column runs up into the roof truss. Return the profile so a strand can follow this particular piece of cork.
  turned(m, x, y + h, z, [[-0.22, R], [0, R + 0.12], [0.32, R + 0.12], [0.48, R * 0.76]], sides, iron, { turn });
  return (up: number) => {
    const t = Math.min(k, Math.max(0, (up - y) * k / h)), i = Math.min(k - 1, Math.floor(t));
    return rows[i][1] + (rows[i + 1][1] - rows[i][1]) * (t - i);
  };
}
export function marker(m: Mason, r: Kit | null, x: number, y: number, z: number, h = 3, o: { lit?: boolean; rag?: number; yaw?: number; foot?: number; bare?: boolean } = {}): P {
  const c = chance(m, x, y, z),
    lean = (c() - 0.5) * 0.4,
    top: P = [x + lean, y + h, z + (c() - 0.5) * 0.3];
  m.bar([x, y - 0.4, z], top, 0.075, { ...wood, cell: 99 }, 5, 0.05);
  // A little lint against its foot, deep enough to be in the ground on any slope.
  turned(m, x, y - 0.45, z, ([[0, 0.95], [0.4, 0.58], [0.62, 0.28], [0.8, 0.05]] as const).map(([up, wide]): [number, number] => [up, wide * (o.foot ?? 1)]), 9, { ...floor, solid: false }, { caps: false });
  const a = o.yaw ?? 0.6;
  if (!o.bare) drape(m, 4, 2, (u, v) => [top[0] + Math.cos(a) * u * 1.1, top[1] - 0.1 - (1 - v) * (0.42 - u * 0.14) - u * 0.16 + Math.sin(u * 7) * 0.06, top[2] - Math.sin(a) * u * 1.1 + Math.sin(u * 6) * 0.1], { tex: 'cloth', tint: o.rag ?? hue.rag, sway: false }, { wide: 1.1, high: 0.4 });
  if (o.lit) lamp(m, r, top[0], top[1] - 0.05, top[2], { kind: 'wall', yaw: a + 1.8, color: hue.stove, size: 0.9, tint: hue.iron, reach: 12 });
  return top;
}
/** Points are on its upper face. */
export function belt(m: Mason, pts: P[], w: number, o: { solid?: boolean; rollers?: boolean } = {}) {
  const n = pts.length - 1,
    at = (i: number, s: number): P => {
      const p = pts[i],
        q = pts[Math.min(n, i + 1)],
        k = pts[Math.max(0, i - 1)],
        a = Math.atan2(q[0] - k[0], q[2] - k[2]);
      return [p[0] - Math.cos(a) * s * (w / 2), p[1], p[2] + Math.sin(a) * s * (w / 2)];
    },
    c: Coat = { tex: 'wool', tint: hue.lint, solid: (o.solid ?? true) ? 'cloth' : false, cell: 3 },
    dn = (p: P, k: number): P => [p[0], p[1] - k, p[2]];
  for (let i = 0; i < n; i++) {
    const [a, b, e, g] = [at(i, -1), at(i, 1), at(i + 1, 1), at(i + 1, -1)];
    m.quad(a, b, e, g, c);
    m.quad(dn(b, 0.4), dn(a, 0.4), dn(g, 0.4), dn(e, 0.4), { ...c, tint: hue.shade });
    m.quad(dn(b, 0.4), b, e, dn(e, 0.4), { ...c, tex: 'lap', double: true });
    m.quad(a, dn(a, 0.4), dn(g, 0.4), g, { ...c, tex: 'lap', double: true });
    if ((o.rollers ?? true) && i % 2 === 0) {
      const [p, q] = [dn(at(i, -1.12), 0.85), dn(at(i, 1.12), 0.85)];
      tube(m, [p, q], 0.42, { ...iron, solid: false }, { n: 9 });
    }
  }
}
export function stove(m: Mason, r: Kit | null, x: number, y: number, z: number, o: { yaw?: number; pipe?: number; power?: number } = {}) {
  m.at(x, y, z, o.yaw ?? 0, () => {
    turned(m, 0, 0.16, 0, [[0, 0.42], [0.1, 0.5], [0.62, 0.5], [0.8, 0.4], [0.86, 0.44]], 9, { ...iron, tint: 0x565260 });
    for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) m.bar([a * 1.15, 0, b * 1.15], [a, 0.22, b], 0.05, deco(iron), 4);
    m.quad([-0.19, 0.36, 0.52], [0.19, 0.36, 0.52], [0.19, 0.66, 0.52], [-0.19, 0.66, 0.52], { tint: 0xff8a3a, glow: 1, solid: false, cell: 99 });
    for (const k of [-0.1, 0, 0.1]) m.bar([k, 0.35, 0.54], [k, 0.67, 0.54], 0.014, deco(iron), 3);
    const p = o.pipe ?? 2.6;
    tube(m, [[0, 1, -0.08], [0, 1 + p, -0.08]], 0.12, deco(iron), { n: 7 });
    m.lamp(0, 0.8, 1, hue.stove, 10, o.power ?? 2.2);
    r?.halo?.(0, 0.55, 0.62, 0xff9a4a, 1.4, 0.55, 0.16);
  });
}
/** Open shelves against a wall, facing +z, with one of everything. */
export function finds(m: Mason, x: number, y: number, z: number, o: { yaw?: number; w?: number; rows?: number } = {}) {
  const r = chance(m, x, y, z),
    w = o.w ?? 2.4,
    rows = o.rows ?? 4,
    dy = 0.5;
  m.at(x, y, z, o.yaw ?? 0, () => {
    const plank = deco({ ...wood, solid: false });
    for (const s of [-1, 1]) m.box((s * w) / 2, 0, 0.18, 0.06, rows * dy + 0.1, 0.36, plank, 'b');
    m.box(0, 0, 0.02, w, rows * dy, 0.04, deco({ ...wood, tint: shade(hue.wood, 0.55), solid: false }), 'nb');
    m.clip(0, 0, 0.18, w, rows * dy + 0.1, 0.36, 'wood');
    for (let j = 0; j <= rows; j++) {
      m.box(0, j * dy, 0.18, w, 0.05, 0.36, plank);
      if (j === rows) break;
      let px = -w / 2 + 0.16;
      while (px < w / 2 - 0.15) {
        const k = r(),
          yy = j * dy + 0.05;
        if (k < 0.3) tilted(m, px, yy + 0.13, 0.2, 0, -0.2, 0, () => tube(m, ring(0, 0, 0, 0.09, { up: true, n: 8 }), 0.035, deco({ tex: 'plaster', glow: 0.3, tint: pick(r, [0xd9c8b0, 0x8f6a5c, 0x6e7a92]) }), { n: 4, caps: false }));
        else if (k < 0.5) turned(m, px, yy, 0.2, [[0, 0.08], [0.2, 0.09], [0.25, 0.05], [0.29, 0.06]], 6, deco({ tex: 'plaster', glow: 0.3, tint: 0xb9b3c4 }));
        else if (k < 0.65) for (let q = 0; q < 3; q++) m.box(px, yy + q * 0.05, 0.18, 0.24, 0.045, 0.18, deco({ tex: 'plaster', glow: 0.3, tint: 0xddd2bc }));
        else if (k < 0.78) {
          m.box(px, yy, 0.2, 0.12, 0.07, 0.28, deco({ tex: 'cloth', tint: 0x7a5a48, glow: 0.3 }), 'b');
          m.box(px, yy + 0.07, 0.12, 0.11, 0.1, 0.12, deco({ tex: 'cloth', tint: 0x7a5a48, glow: 0.3 }), 'b');
        } else if (k < 0.9) for (let q = 0; q < 4; q++) m.bar([px + q * 0.045 - 0.07, yy, 0.22], [px + q * 0.045 - 0.07, yy + 0.14 + r() * 0.08, 0.2], 0.022, deco({ tex: 'plaster', glow: 0.3, tint: 0xefe6d0 }), 3, 0.004);
        px += 0.26 + r() * 0.1;
      }
      m.quad([-0.18, j * dy + 0.0, 0.365], [0.18, j * dy + 0.0, 0.365], [0.18, j * dy + 0.16, 0.365], [-0.18, j * dy + 0.16, 0.365], deco({ tex: 'label', tint: 0xffffff }), [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  });
}
export function footbridge(m: Mason, a: P, b: P, o: { sag?: number; w?: number } = {}) {
  const n = Math.max(3, Math.round(dist(a, b) / 0.55)),
    line = sag(a, b, o.sag ?? dist(a, b) * 0.04, n),
    r = chance(m, ...a),
    w = o.w ?? 1.5,
    yaw = Math.atan2(b[0] - a[0], b[2] - a[2]),
    side = (p: P, s: number, h: number): P => [p[0] + Math.cos(yaw) * s * w * 0.5, p[1] + h, p[2] - Math.sin(yaw) * s * w * 0.5];
  for (let i = 0; i < n; i++) {
    const p = mixP(line[i], line[i + 1], 0.5);
    m.at(p[0], p[1] - 0.08, p[2], yaw + (r() - 0.5) * 0.06, () => m.box(0, 0, 0, w * (0.94 + r() * 0.12), 0.08, 0.5, { ...wood, cell: 99, tint: shade(hue.wood, 0.85 + r() * 0.35) }));
  }
  for (const s of [-1, 1]) {
    tube(m, line.filter((_, i) => i % 2 === 0 || i === n).map((p) => side(p, s, 0.95)), 0.045, deco({ tex: 'twist', tint: hue.wool }), { n: 4, hold: 'cable' });
    for (let i = 0; i <= n; i += 2) m.bar(side(line[i], s, -0.05), side(line[i], s, 1), 0.035, deco(wood), 4);
  }
}
/** Mid-size clusters, `s` metres across, solid where they look it. */
export function nook(m: Mason, r: Kit | null, x: number, y: number, z: number, kind: 'wool' | 'camp' | 'scrap' | 'burrs', o: { s?: number; yaw?: number } = {}) {
  const s = o.s ?? 3,
    c = chance(m, x, y, z, 51);
  m.hand(x, y, z, o.yaw ?? 0, () => {
    if (kind === 'wool') {
      bale(m, -s * 0.18, 0, 0, s * 0.5, s * 0.3, s * 0.36, { cap: true });
      bale(m, s * 0.26, 0, s * 0.16, s * 0.3, s * 0.2, s * 0.24, { tint: 0xe6e0e4, yaw: 0.6 });
      lapRoll(m, s * 0.1, 0, -s * 0.3, s * 0.26, s * 0.5, { yaw: 0.1 });
    } else if (kind === 'camp') {
      for (let i = 0; i < 3; i++) m.bar([Math.sin(i * 2.1) * s * 0.3, 0, Math.cos(i * 2.1) * s * 0.3], [0, s * 0.62, 0], 0.05, deco(wood), 4);
      drape(m, 3, 3, (u, v) => [Math.sin(-0.3 + u * 2.6) * s * 0.33 * (1 - v * 0.94), v * s * 0.6, Math.cos(-0.3 + u * 2.6) * s * 0.33 * (1 - v * 0.94)], { tex: 'cloth', tint: hue.rag }, { wide: s, high: s * 0.6 });
      bale(m, -s * 0.36, 0, s * 0.1, s * 0.24, s * 0.12, s * 0.2, { ties: 1 });
      lamp(m, r, 0, s * 0.6, 0, { drop: s * 0.3, color: hue.stove, size: 0.8, reach: 9 });
    } else if (kind === 'scrap') {
      roller(m, 0, s * 0.2, 0, s * 0.4, s * 0.7, { stand: false, yaw: 0.2 });
      for (let i = 0; i < 5; i++) tilted(m, (c() - 0.5) * s, 0.02, (c() - 0.5) * s, c() * tau, 0, c() * 0.3, () => m.box(0, 0, 0, s * 0.36, 0.08, 0.24, deco(wood)));
      dune(m, -s * 0.2, 0, s * 0.1, s * 0.8, s * 0.6, s * 0.16, { n: 6 });
    } else for (let i = 0; i < 5; i++) burr(m, Math.sin(i * 1.3) * s * 0.34 * (i / 3), 0, Math.cos(i * 1.3) * s * 0.34 * (i / 3), s * (i ? 0.16 + c() * 0.16 : 0.5), { spikes: i ? 16 : 30 });
  });
}
export const light = (m: Mason, r: Kit | null, x: number, y: number, z: number, o: Parameters<typeof lamp>[5] = {}) => lamp(m, r, x, y, z, { color: hue.stove, tint: hue.iron, ...o });
