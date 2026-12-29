/**
 * The Weathercock: a ship's mast a hundred metres high, white sails, rope the colour of cream, and every knot in it red; under it all that gold country.
 * A hen sits on it. Nothing one stands on is a floor: it is a top, a cradle, a yard with its sail rolled up beneath, or a cloth in a hoop.
 *
 *   0      a fan of deck round the foot, under the lower sail
 *   19.4   the lower top, a sector of boards round the mast. Up to it between two canvas screens
 *   30     a bosun's cradle: a boat without water          41   a yard, west, and screens up from its end
 *   57.6   the long yard, north. From its end one falls for
 *   43     the cloth in the hoop, 18 m off and 15 lower
 *   55     the upper top, and screens again                70   a second cradle            83.4   a yard, west
 *   97     the crow's nest; the hen; a plank with boots on it
 */
import { laced } from '../../../player/holds';
import { beam, c, chance, copper, dark, deco, flight, iron, k, plank, ring, shade, tube, turned, type Coat, type Kit, type Mason, type P } from './roof';
import { drape } from '../../kits/line';
import { arbor, rope, round, way } from './turns';

const CORAL = 0xe0523a,
  Q = Math.PI / 180,
  spar: Coat = { tex: 'limewood', tint: 0xd8c09c, solid: 'wood', foot: 0, cell: 5 },
  boards: Coat = { tex: 'driftOak', tint: 0xe6d5ba, solid: 'wood', foot: 0, cell: 3 },
  shade_: Coat = { ...dark, tint: 0xa89478 },
  knot: Coat = { tex: 'twist', tint: CORAL, solid: false, uv: 0.4, cell: 99 },
  cream: Coat = { tex: 'twist', tint: 0xe8dcc0, solid: false, uv: 0.5, cell: 99 },
  cloth: Coat = { tex: 'rag', tint: 0xfff8ea, solid: false, uv: 1.6, cell: 99 };
const thick = (y: number) => (y < 36 ? 2.3 - y * 0.0083 : 2 - (y - 36) * 0.0156);

/** Turns of rope round something that goes from a to e: what holds here holds by this. */
function lashing(m: Mason, a: P, e: P, r: number, n = 3, coat: Coat = knot) {
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      p = [0, 1, 2].map((q) => a[q] + (e[q] - a[q]) * t) as P,
      d = [0, 1, 2].map((q) => (e[q] - a[q]) * 0.36 / n) as P;
    m.bar([p[0] - d[0], p[1] - d[1], p[2] - d[2]], [p[0] + d[0], p[1] + d[1], p[2] + d[2]], r, coat, 8);
  }
}
/** Ropes from a point of the mast to where they are wanted. */
const hung = (m: Mason, y: number, pts: P[]) => {
  for (const p of pts) {
    const l = Math.hypot(p[0], p[2]) || 1,
      r = thick(y) - 0.1;
    const a: P = [(p[0] / l) * r, y, (p[2] / l) * r];
    tube(m, [a, [(a[0] + p[0]) / 2, (a[1] + p[1]) / 2 - 0.14, (a[2] + p[2]) / 2], p], 0.055, cream, { n: 4, caps: false });
    m.bar([p[0], p[1] - 0.16, p[2]], [p[0], p[1] + 0.2, p[2]], 0.12, knot, 5);
  }
};
/** A yard from the mast's middle to a point, thin at its end, with its sail rolled up under it. `back`: how much of it there is on the other side. */
function yard(m: Mason, e: P, o: { back?: number; sail?: [number, number]; r?: number } = {}) {
  const l = Math.hypot(e[0], e[2]),
    [dx, dz] = [e[0] / l, e[2] / l],
    at = (d: number, down = 0): P => [dx * d, e[1] - down, dz * d],
    r = o.r ?? 0.34;
  m.bar(at(0), at(l), r, spar, 8, r * 0.55);
  if (o.back) m.bar(at(0), at(-o.back), r, spar, 8, r * 0.5);
  if (o.back) lashing(m, at(-thick(e[1]) - 0.7), at(-thick(e[1]) + 0.1), r + 0.14, 2);
  lashing(m, at(thick(e[1]) - 0.1), at(thick(e[1]) + 0.8), r + 0.14, 2);
  // And it is braced from below, against the mast.
  m.bar([dx * thick(e[1] - 4), e[1] - 4.4, dz * thick(e[1] - 4)], at(Math.min(l * 0.55, 6.4), 0.2), 0.16, { ...shade_, cell: 99 }, 6);
  const [s0, s1] = o.sail ?? [l * 0.3, l * 0.94],
    n = 7;
  tube(m, Array.from({ length: n + 1 }, (_, i) => at(s0 + ((s1 - s0) * i) / n, r + 0.42 + 0.14 * Math.sin((i / n) * Math.PI) + (i % 2) * 0.05)), (t) => 0.16 + 0.3 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.5, cloth, { n: 8 });
  for (let i = 0; i < 5; i++) {
    const d = s0 + ((s1 - s0) * (i + 0.6)) / 5.2;
    m.bar(at(d - 0.07, 0.42), at(d + 0.07, 0.42), r + 0.34, knot, 8);
    m.bar(at(d, r + 0.9), at(d + 0.1, r + 1.6), 0.05, knot, 4);
  }
}
/** A sail that is set: head from a to e, foot from f to g, full of wind along `wind`. */
function sail(m: Mason, [a, e]: [P, P], [f, g]: [P, P], wind: P, o: { nu?: number; nv?: number } = {}) {
  const at = (u: number, v: number): P => {
      const full = Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.76)) * Math.sin(Math.PI * (0.16 + 0.8 * (1 - v)) * 0.92) ** 0.8,
        hem = (1 - v) * Math.sin(u * Math.PI) * 1.2;
      return [0, 1, 2].map((q) => (f[q] * (1 - u) + g[q] * u) * (1 - v) + (a[q] * (1 - u) + e[q] * u) * v + wind[q] * full + (q === 1 ? hem : 0)) as P;
    },
    nu = o.nu ?? 7,
    nv = o.nv ?? 8;
  // In widths, sewn together, no two of them bleached alike.
  for (let i = 0; i < nu; i++) {
    const tint = [0xfff4dc, 0xf0dfc0, 0xfaecd0, 0xe8d6b6][(i * 3) % 4];
    drape(m, 1, nv, (u, v) => at((i + u) / nu, v), { ...cloth, tint, glow: 0.85 }, { wide: 2, high: 20 });
  }
  const line = (v: number) => Array.from({ length: nu + 1 }, (_, i) => at(i / nu, v));
  for (const v of [0, 0.36, 0.62]) tube(m, line(v), v ? 0.05 : 0.09, v ? cream : knot, { n: 4 });
  for (const u of [0, 1]) tube(m, Array.from({ length: nv + 1 }, (_, i) => at(u, i / nv)), 0.08, knot, { n: 4 });
  // Reef points: a red end hanging at every seam.
  for (const v of [0.36, 0.62])
    for (let i = 1; i < nu; i++) {
      const p = at(i / nu, v);
      m.bar([p[0] + wind[0] * 0.02, p[1], p[2] + wind[2] * 0.02], [p[0] + wind[0] * 0.05, p[1] - 0.8, p[2] + wind[2] * 0.05], 0.045, knot, 4);
    }
  for (let i = 0; i <= nu; i++) {
    const p = at(i / nu, 1);
    m.bar([p[0], p[1] - 0.12, p[2]], [p[0], p[1] + 0.42, p[2]], 0.06, knot, 4);
  }
  return at;
}
/** A cradle: a boat, planked, from bow to stern, its top at y, hung by both ends. */
function cradle(m: Mason, line: P[], wide: number[], up: number) {
  const deck = way(m, line, wide, { coat: boards, under: shade_, n: 8, thick: 0.1 }),
    n = deck.length - 1,
    half = (t: number) => {
      const x = t * (wide.length - 1),
        i = Math.min(wide.length - 2, Math.floor(x));
      return (wide[i] + (wide[i + 1] - wide[i]) * (x - i)) / 2;
    },
    side = (i: number, s: number, out: number, y: number): P => {
      const [p, q] = [deck[Math.max(0, i - 1)], deck[Math.min(n, i + 1)]],
        l = Math.hypot(q[0] - p[0], q[2] - p[2]);
      return [deck[i][0] - ((q[2] - p[2]) / l) * s * out, deck[i][1] + y, deck[i][2] + ((q[0] - p[0]) / l) * s * out];
    },
    sheer = (i: number) => 0.2 + 0.5 * ((2 * i) / n - 1) ** 2;
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const rows = (j: number): P[] => [side(j, s, half(j / n) + 0.14, sheer(j)), side(j, s, half(j / n) * 0.94, -0.55), side(j, s, half(j / n) * 0.56, -1.1 + sheer(j) * 0.4), side(j, s, 0, -1.3 + sheer(j) * 0.8)],
        [A, E] = [rows(i), rows(i + 1)];
      for (let j = 0; j < 3; j++) m.quad(...((s > 0 ? [A[j + 1], E[j + 1], E[j], A[j]] : [E[j + 1], A[j + 1], A[j], E[j]]) as [P, P, P, P]), { ...spar, cell: 99, solid: j ? false : 'wood', double: !j, tint: j === 1 ? 0xf0523c : 0xf2ecdc });
    }
  for (const s of [-1, 1]) tube(m, deck.map((_, i) => side(i, s, half(i / n) + 0.16, sheer(i))), 0.1, { ...cream, solid: false }, { n: 5 });
  for (const i of [0, n]) m.bar(side(i, 0, 0, -1), side(i, 0, 0, sheer(i) + 0.5), 0.14, { ...spar, cell: 99 }, 6);
  hung(m, up, [side(1, -1, half(1 / n) + 0.1, sheer(1)), side(1, 1, half(1 / n) + 0.1, sheer(1)), side(n - 1, -1, half(1 - 1 / n) + 0.1, sheer(n - 1)), side(n - 1, 1, half(1 - 1 / n) + 0.1, sheer(n - 1))]);
}
/** A top: a piece of a round floor, held out from the mast by knees, with a rope at its edge where nobody has to get past. */
function top(m: Mason, y: number, from: number, to: number, out: number, up: number, rail: [number, number][] = []) {
  const inner = thick(y) - 0.12,
    at = round(m, 0, y, 0, inner, out, { from: from * Q, to: to * Q, n: Math.ceil((to - from) / 9), coat: boards, under: shade_, rim: { ...cloth, tint: 0xf6f0e0 }, ribs: Math.max(3, Math.round((to - from) / 32)), lip: 0.06 }),
    n = Math.max(2, Math.round((to - from) / 45));
  for (let i = 0; i <= n; i++) {
    const a = (from + 6 + ((to - from - 12) * i) / n) * Q;
    if (to - from > 350 && i === n) break;
    m.bar([Math.cos(a) * (thick(y - 3) - 0.1), y - 3.6, -Math.sin(a) * (thick(y - 3) - 0.1)], at(a, out - 0.7, -0.4), 0.17, { ...shade_, cell: 99 }, 6, 0.13);
    if (up) hung(m, up, [at(a, out - 0.1, 0)]);
  }
  for (const [a, e] of rail) {
    const l = 2 * Math.max(1, Math.round((e - a) / 34));
    rope(m, Array.from({ length: l + 1 }, (_, i) => at((a + ((e - a) * i) / l) * Q, out - 0.1)), CORAL);
  }
}
/** Two canvas screens to jump between, `gap` 2.4 along x, laced on frames; the low one, west of the middle unless turned, is the one you leave by. */
function screens(m: Mason, x: number, z: number, y0: number, y1: number, yaw = 0) {
  const [g, w] = [2.4, 2.8];
  m.at(x, 0, z, yaw, () => {
    for (const s of [-1, 1]) {
      const h = y1 - y0 + (s < 0 ? 0 : 1.4),
        X = s * (g / 2 + 0.2),
        n = Math.round(h / 4);
      m.box(X, y0, 0, 0.36, h, w, { ...cloth, tint: 0xe4d2b0, glow: 0.14, cell: 3, uv: 1.4, solid: 'wood' });
      for (const e of [-1, 1]) m.bar([X, y0 - 0.6, e * (w / 2 + 0.06)], [X, y0 + h + 0.5, e * (w / 2 + 0.06)], 0.24, { ...spar, cell: 99, solid: false }, 7, 0.2);
      // Behind the flat of it the canvas is a sail: three widths, full of wind between one batten and the next, and the sun comes through.
      const N = n * 3,
        belly = (u: number, v: number): P => {
          const bay = Math.abs(Math.sin(v * n * Math.PI));
          return [X + s * (0.2 + Math.sin(u * Math.PI) ** 0.8 * (0.34 + 0.62 * bay ** 0.7)), y0 + 0.1 + (h - 0.2) * v, (u - 0.5) * w];
        };
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < N; j++) {
          const q = [belly(i / 6, j / N), belly((i + 1) / 6, j / N), belly((i + 1) / 6, (j + 1) / N), belly(i / 6, (j + 1) / N)] as [P, P, P, P],
            lit = [0xc89858, 0xf6d694, 0xfff0c8, 0xfff0c8, 0xf6d694, 0xc89858];
          m.quad(q[0], q[1], q[2], q[3], { ...cloth, double: true, tint: [0xffffff, 0xf4e2c4, 0xfff2d8][i >> 1], glow: 0.62 }, [[i / 4, j / 3], [(i + 1) / 4, j / 3], [(i + 1) / 4, (j + 1) / 3], [i / 4, (j + 1) / 3]], { tint: [lit[i], lit[(i + 1) % 6], lit[(i + 1) % 6], lit[i]] });
        }
      for (const u of [1 / 3, 2 / 3]) tube(m, Array.from({ length: N + 1 }, (_, j) => belly(u, j / N)).map((p): P => [p[0] + s * 0.02, p[1], p[2]]), 0.045, knot, { n: 4 });
      // Where it has been mended: squares of what there was, sewn on with red.
      for (const [u, v, d, tint] of [[0.2, 0.17, 0.5, 0xd8784a], [0.7, 0.39, 0.62, 0x9ab0a8], [0.42, 0.6, 0.46, 0xe8c25a], [0.74, 0.84, 0.54, 0xc86a58]] as const) {
        const at = (a: number, b: number, up = 0.05): P => {
          const p = belly(u + ((a - 0.5) * d) / w, v + ((b - 0.5) * d * 1.2) / h);
          return [p[0] + s * up, p[1], p[2]];
        };
        for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) m.quad(at(a / 2, b / 2), at((a + 1) / 2, b / 2), at((a + 1) / 2, (b + 1) / 2), at(a / 2, (b + 1) / 2), { ...cloth, double: true, tint, glow: 0.4 });
        tube(m, [at(0, 0), at(0.5, 0), at(1, 0), at(1, 0.5), at(1, 1), at(0.5, 1), at(0, 1), at(0, 0.5), at(0, 0)], 0.035, knot, { n: 4, caps: false });
      }
      // Bent battens over that, and every one is tied.
      for (let i = 0; i <= n; i++) {
        const y = y0 + 0.1 + ((h - 0.2) * i) / n;
        tube(m, [[X + s * 0.24, y, -w / 2 - 0.4], [X + s * 0.56, y, -w * 0.25], [X + s * 0.66, y, 0], [X + s * 0.56, y, w * 0.25], [X + s * 0.24, y, w / 2 + 0.4]], 0.09, { ...spar, cell: 99, solid: false }, { n: 5 });
        for (const e of [-1, 1]) m.bar([X, y - 0.13, e * (w / 2 + 0.06)], [X, y + 0.13, e * (w / 2 + 0.06)], 0.33, knot, 7);
      }
      laced(m, s * (g / 2), y0 + 1, 0, y1 - y0 - 1.6, { yaw: (-s * Math.PI) / 2 });
    }
  });
}

/** Out under her tail, a bosun's seat for mending the vane. From its starboard
 * end the sightline to the gate goes between the mast and the top of the Gutters. */
function watch(m: Mason, r: Kit) {
  const x = -10.7, z = 11.8;
  way(m, [[-3.94, 97.03, 5.34], [-5.8, 97, 8.2], [-8.8, 96.94, 10.7], [x, 96.94, z]], [2.24, 1.48, 1.7, 2.1],
    { coat: boards, under: shade_, rail: 'r', n: 9, tint: CORAL, thick: 0.25 });
  const edge = round(m, x, 96.98, z, 0, 2.48, { coat: boards, under: shade_, rim: spar, n: 30, ribs: 7, thick: 0.28 });
  // Keep both shrouds clear of the walk. Their spreader sits under the vane.
  const yard: P = [-5.94, 101.16, 2.1];
  m.bar([-0.3, 101.36, 0.4], yard, 0.19, spar, 8, 0.13);
  m.bar([-0.8, 98.24, 0.5], yard, 0.118, shade_, 7);
  for (const a of [1.53, 2.58, 3.78, 4.64]) {
    const p = edge(a, 2.37);
    if (a < Math.PI) m.bar(yard, p, 0.067, cream, 5);
    m.bar(edge(a, 2.37, -0.38), edge(a, 2.37, 0.47), 0.1, spar, 7);
    lashing(m, edge(a, 2.37, 0.08), edge(a, 2.37, 0.45), 0.14);
  }
  rope(m, Array.from({ length: 9 }, (_, i) => edge(1.53 + i * 3.11 / 8, 2.37)), CORAL);
  for (const s of [-1, 1]) {
    m.bar([-0.55 + s * 0.52, 90, 0.62 + s * 0.52], [x + s, 96.55, z + s], 0.28, spar, 8, 0.19);
    beam(m, [x - 1.85, 96.57, z + s], [x + 1.85, 96.57, z + s], 0.24, 0.35, shade_);
  }
  // A little copy of the compass under the hen.
  rose(m, x, 97, z, 0.22, 2.15);
  turned(m, x, 96.96, z, [[0, 0.34], [0.09, 0.34], [0.16, 0.19]], 12, copper);
  r.mark('look', x + 1.2, 97.1, z + 0.4);
}

/** Long and short points cut from dark oak and strips of old sail. */
function rose(m: Mason, x: number, y: number, z: number, inner: number, outer: number) {
  const at = (a: number, d: number): P => [x + Math.cos(a) * d, y, z + Math.sin(a) * d];
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, d = i % 2 ? outer * 0.72 : outer;
    const tip = at(a, d), middle = at(a, inner), base = inner + (d - inner) * 0.24;
    for (const s of [-1, 1]) {
      const side = at(a + s * 0.15, base);
      const tint = i === 0 ? s < 0 ? 0xc3432a : 0xff8c56 : s < 0 ? 0x5c5954 : 0xffefcf;
      m.tri(middle, s > 0 ? side : tip, s > 0 ? tip : side, deco({ ...boards, solid: false, tint }));
    }
  }
  for (const d of [inner, outer]) tube(m, Array.from({ length: 65 }, (_, i) => at(Math.PI * i / 32, d)), 0.038, { ...copper, solid: false }, { n: 5, caps: false });
}

/** 36 x 116 x 36. */
export function weathercock(m: Mason, r: Kit) {
  r.mark('spawn.kr-6', 11.22, 0.08, -14.42, -0.28);
  // The mast: spliced four times, and red where it is.
  turned(m, 0, 0, 0, [[0, 2.3], [36, 2], [97, 1.05]], 12, spar, { caps: false });
  turned(m, 0, 0, 0, [[0, 3], [0.5, 3], [0.8, 2.5]], 12, iron, { caps: false });
  for (const y of [8, 25, 47, 63, 78, 90]) for (let i = 0; i < 4; i++) turned(m, 0, y + i * 0.4, 0, [[0, thick(y) + 0.05], [0.18, thick(y) + 0.15], [0.36, thick(y) + 0.05]], 12, knot, { caps: false });
  // Its foot: from the door along a gangway to a fan of deck.
  arbor(m, r, 'kr-6', { cloth: 0xf4ecdc, lash: CORAL, wraps: 3, wood: { ...spar, tint: 0xc8b494 } });
  way(m, [[11.3, 0, -17.96], [11.2, 0, -13], [9.4, 0, -7.6]], [5.2, 3.4, 5], { coat: boards, under: shade_, rail: 'lr', tint: CORAL, n: 6, thick: 0.24 });
  round(m, 0, 0.02, 0, 2.9, 11.6, { from: -58 * Q, to: 72 * Q, coat: boards, under: shade_, rim: { ...cloth, tint: 0xf6f0e0 }, ribs: 5, lip: 0.12, n: 14 });
  rope(m, Array.from({ length: 7 }, (_, i): P => [Math.cos((-57 + i * 13) * Q) * 11.4, 0.02, -Math.sin((-57 + i * 13) * Q) * 11.4]), CORAL);
  k.nook(m, r, 5.4, 0.02, 5.4, 'rope', { yaw: 2.2, s: 1.6 });
  screens(m, 8.5, 4.4, 0, 19.2);
  top(m, 19.4, -138, -22, 7.7, 31, [[-137, -112]]);
  cradle(m, [[-16.8, 30.1, 3.2], [-12.8, 30, 3], [-8.7, 30, 2.7]], [0.8, 5, 6.4, 6.2, 4.6], 42);
  ring(r, -9.4, 33.4, 3);
  yard(m, [-10.4, 33.9, 3.3], { r: 0.2, sail: [3, 7.6] });
  // West, at 41: what one stands on is boards across the yard.
  yard(m, [-15.4, 40.5, -13.4], { back: 5 });
  way(m, [[-3.4, 41, -6.4], [-8.8, 41, -9.7], [-13, 41, -10], [-17, 41, -10]], [1.4, 4.2, 6, 6], { coat: boards, under: shade_, n: 8 });
  hung(m, 52, [[-8, 41, -7.4], [-16.6, 41, -7.2], [-8.6, 41, -11.5], [-16.6, 41, -12.8]]);
  ring(r, -8.6, 44.4, -8.4);
  yard(m, [-9.6, 44.9, -9.4], { r: 0.2, sail: [3, 9] });
  screens(m, -14.4, -10.8, 41, 57.4, Math.PI);
  // North, at 57.6: a gangway along a yard that hangs out there by itself.
  way(m, [[-13, 57.6, -12.2], [-6, 57.6, -11.9], [1.3, 57.6, -11.2]], [4.4, 3.8, 5], { coat: boards, under: shade_, rail: 'l', tint: CORAL, n: 8 });
  for (const x of [-9, -1]) {
    m.bar([0, 56.6, 0], [x * 1.08, 57.1, -13.2], 0.3, spar, 7, 0.2);
    m.bar([0, 51, 0], [x * 0.7, 56.9, -8.4], 0.18, { ...shade_, cell: 99 }, 6);
  }
  hung(m, 70, [[-12.6, 57.6, -10.2], [-12.6, 57.6, -14.2], [0.8, 57.6, -13.6], [-5, 57.6, -10]]);
  // Lower than where one jumps from, by what a turn on the bias doesn't give back: a cloth in a hoop.
  // One turn of the red line breaks off towards the lower hoop.
  for (let i = 0; i < 3; i++) {
    const x = -1.04 + i * 0.39;
    beam(m, [x, 57.62, -11.5], [x + 0.76, 57.62, -9.42], 0.18, 0.024, deco({ ...boards, solid: false, tint: 0xcc4932 }));
  }
  hoop(m, 13.2, 43, 9.8, 3.6);
  ring(r, 6.6, 58.6, 8);
  yard(m, [7.4, 59.1, 9], { r: 0.2, sail: [4, 10.4] });
  top(m, 55, -103, -52, 11.7, 68);
  screens(m, 0.4, 8.2, 55, 69.6);
  cradle(m, [[-1.3, 70, 7.7], [-5, 70, 6.7], [-9.8, 70.1, 5]], [3.6, 5.4, 5.2, 3.6, 0.8], 81);
  ring(r, -8.4, 86.4, 2.6);
  yard(m, [-9.4, 86.9, 2.9], { r: 0.18, sail: [3, 7.4] });
  yard(m, [-15, 82.9, -2.6], { back: 4 });
  way(m, [[-1, 83.4, -1.4], [-6, 83.4, -2], [-10, 83.4, -2.4], [-15, 83.4, -2.8]], [1.8, 4.6, 6, 4.2, 2.2], { coat: boards, under: shade_, n: 8 });
  hung(m, 94, [[-7.4, 83.4, 0.4], [-13.6, 83.4, -1.2], [-7.6, 83.4, -4.8], [-13.6, 83.4, -4.2]]);
  ring(r, -7.8, 100.2, -1);
  m.bar([0, 99.4, 0], [-8.6, 100.5, -1.1], 0.17, spar, 6, 0.12);
  // The two that are set. The lower one is what one sees from the door, behind the screens, with all the light of the west coming through it.
  const low = sail(m, [[-0.6, 27.4, 9.4], [16.2, 27.4, 7.4]], [[-1.4, 3.4, 9.8], [16.6, 5, 7.8]], [0.6, -0.4, 4.6], { nu: 8 });
  m.bar([-2.6, 27.9, 9.6], [17.4, 27.9, 7.3], 0.3, spar, 8, 0.18);
  m.bar([0, 26.4, 1.6], [5, 27.7, 8.7], 0.24, spar, 7, 0.18);
  for (const u of [0, 1]) tube(m, [low(u, 0), u ? [9.6, 0.2, 6.2] : [1.6, 0.5, 2.6]], 0.06, cream, { n: 4 });
  hung(m, 38, [[-1.6, 28.2, 9.5], [15.6, 28.2, 7.5]]);
  const high = sail(m, [[1.6, 91.2, -2.4], [13.4, 91.2, -6]], [[2.4, 64, -2.8], [16, 65.4, -7]], [2.2, -0.6, -4.8], { nu: 7, nv: 9 });
  m.bar([-3, 91.8, -1], [14.6, 91.8, -6.4], 0.28, spar, 8, 0.16);
  for (const u of [0, 1]) hung(m, 54 + u * 5, [high(u, 0)]);
  // The crow's nest.
  top(m, 97, 0, 360, 7, 0, [[24, 154], [206, 218], [249, 338]]);
  rose(m, 0, 97.018, 0, 1.62, 6.48);
  turned(m, 0, 97, 0, [[0, 1.4], [1.4, 1.1], [3.2, 0.62], [4.1, 0.6]], 10, iron, { caps: false });
  // She turns on a dish with a collar, and her belly is let into it.
  turned(m, -0.3, 101.05, 0, [[0, 0.7], [0.45, 2], [0.62, 2.3], [1.15, 2.3], [1.3, 2.1]], 12, { ...iron, cell: 99 });
  r.mark('hen', 0, 97, 0);
  hen(m, 0, 102, 0);
  flight(m, [7.02, 97.04, -1], [12.4, 101.99, -1], 1.6, copper);
  for (const z of [-1.5, -0.5]) m.bar([1.1, 92.6, z * 0.6], [11.8, 101.1, z], 0.15, { ...shade_, cell: 99 }, 6);
  // It gives a little under whoever stands at its end, and has kept the shape.
  const give = (x: number) => 102 - Math.max(0, x - 12.3) * 0.045;
  plank(m, [12.3, 102, -1], [18, give(18), -1], 1.4);
  leap(m, give(18));
  // Thirty-one pairs of boots, toes out.
  const q = chance(m, 12, 102, 0, 31);
  for (let i = 0; i < 31; i++) {
    const s = i % 2 ? 1 : -1,
      x = 12.7 + Math.floor(i / 2) * 0.33,
      tint = [0x6a5444, 0x4c4a50, 0x7a6a50, 0x5a3c34][Math.floor(q() * 4)],
      tall = 0.2 + q() * 0.14;
    for (const e of [-0.055, 0.055]) {
      m.box(x + e, give(x) - 0.01, -1 + s * 0.52, 0.09, tall, 0.1, { tint, cell: 99, solid: false }, 'b');
      m.box(x + e, give(x) - 0.01, -1 + s * 0.6, 0.09, 0.08, 0.14, { tint, cell: 99, solid: false }, 'b');
    }
  }
  // A sailmaker works from the bosun's seat. Keep the clear end
  // facing the town and leave the jump to the hen's boots alone.
  r.mark('patch', -10.96, 97.16, 11.03);
  watch(m, r);
  for (let i = 0; i < 4; i++) m.lamp(0, 14 + i * 26, 6, 0xf0e8dc, 26, 0.7);
  c.lamp(m, r, 2.5, 3.4, 2, { kind: 'wall', color: k.hue.glow, reach: 9, power: 1.3, yaw: -0.7 });
  for (const [y, a] of [[19.4, -34], [55, -98]] as const) c.lamp(m, r, Math.cos(a * Q) * thick(y) * 1.04, y + 2.4, -Math.sin(a * Q) * thick(y) * 1.04, { kind: 'wall', color: k.hue.glow, reach: 9, power: 1.2, yaw: a * Q + Math.PI / 2 });
}
/**
 * Where they leap from: straight ahead lies the Old Kite's nest and looks like somewhere to land. So one spar goes on out from under the crow's nest, north of the plank, and on it hangs a
 * sail, turned a little towards whoever comes up, with what one does here sewn on. From the foot of the steps it stands beside them. It never hangs before the plank: who has climbed
 * this high is given the whole country for it, and nothing may be in the way of that, nor of the town's lamps down there.
 */
function leap(m: Mason, y: number) {
  const [x, z, turn, K] = [24, -7.3, 0.36, 0.76],
    [top, foot] = [95.6 + 13.3 * K, 95.6],
    w = (y: number) => K * (2.7 + 0.6 * ((y - foot) / (top - foot))),
    /** A point of the sail, by its own middle: across it, and how high. */
    on = (u: number, y: number, out = 0): P => [0.55 * Math.sin((Math.PI * (y - foot)) / (top - foot)) * Math.cos((u * Math.PI) / 2) - out, y, u * w(y)],
    /** The same, by the mast. */
    from = ([a, h, b]: P): P => [x + a * Math.cos(turn) + b * Math.sin(turn), h, z - a * Math.sin(turn) + b * Math.cos(turn)],
    wood: Coat = { ...spar, cell: 99, solid: false },
    // The spar, a little on past the yard, for that hangs from its end by a rope as well.
    root: P = [0.95, 91.9, -0.5],
    held = from([-0.34, top + 0.2, -2.2]),
    tip = root.map((a, q) => a + (held[q] - a) * 1.09) as P,
    end = from([0, top + 0.2, 2.85]);
  m.bar(root, tip, 0.25, spar, 8, 0.14);
  lashing(m, from([-0.2, top + 0.2, -2.5]), from([-0.2, top + 0.2, -1.9]), 0.36, 3, { ...cream, cell: 99 });
  const slack = (a: P, e: P, sag: number, r = 0.05) => tube(m, Array.from({ length: 9 }, (_, i): P => [0, 1, 2].map((q) => a[q] + ((e[q] - a[q]) * i) / 8 - (q === 1 ? sag * Math.sin((i / 8) * Math.PI) : 0)) as P), r, { ...cream, glow: 0.3 }, { n: 4 });
  slack([1.2, 101.6, -2], tip, 0.8);
  slack(tip, end, 0.05);
  // Its foot is made fast to the end of the yard below, or it would turn with every wind.
  for (const s of [-1, 1]) slack([14.2, 91.95, -6.28], from([0, foot, s * 2.2]), 0.3, 0.04);
  m.at(x, 0, z, turn, () => {
    m.bar([0, top + 0.2, -2.95], [0, top + 0.2, 2.95], 0.17, spar, 8);
    m.bar([0, foot, -2.3], [0, foot, 2.3], 0.09, wood, 6);
    sewn(m, on, w, top, foot, K);
  });
  // Where every one of them has stood last: two soles, worn pale.
  for (const e of [-1, 1]) for (const [px, l, w] of [[17.72, 0.24, 0.13], [17.52, 0.12, 0.1]]) m.box(px, y + 0.012, e * 0.15 - 1, l, 0.012, w, { ...boards, tint: 0xc8ab86, cell: 99, solid: false }, 'b');
}
/** That sail, and what is on it; `K` is how large everything on it is. */
function sewn(m: Mason, on: (u: number, y: number, out?: number) => P, w: (y: number) => number, top: number, foot: number, K: number) {
  const n = 6,
    nv = 12;
  for (let i = 0; i < n; i++) {
    const tint = [0xfff4dc, 0xf0dfc0, 0xfaecd0, 0xe8d6b6][(i * 3) % 4];
    drape(m, 1, nv, (u, v) => on(((i + u) / n) * 2 - 1, foot + (top - foot) * v), { ...cloth, tint, glow: 0.7 }, { wide: 2, high: 20 });
  }
  m.clip(0.3, foot, 0, 0.2, top - foot, 4.5, 'cloth');
  for (let i = 0; i <= n; i++) lashing(m, on((i / n) * 2 - 1, top - 0.1), on((i / n) * 2 - 1, top + 0.4), 0.06, 1);
  for (const s of [-1, 1]) tube(m, Array.from({ length: nv + 1 }, (_, i) => on(s, foot + ((top - foot) * i) / nv)), 0.06, cream, { n: 4 });
  // Sewn on it: four of them, one under the other with their hats open, a seam that goes down, and roofs with the lamps lit.
  const up = (y: number) => foot + (y - 95.4) * K;
  const patch = (tint: number, u: number, y: number, pts: [number, number][], out = 0.05, glow = 0.45) => {
    for (let i = 1; i + 1 < pts.length; i++) m.tri(...([pts[0], pts[i], pts[i + 1]].map(([a, h]) => on(u + (a * K) / w(up(y + h)), up(y + h), out)) as [P, P, P]), { ...cloth, double: true, tint, glow });
  };
  for (const [u, y, s] of [[0.24, 107.6, 1.25], [-0.36, 104, 1.1], [0.3, 101.5, 0.86], [-0.14, 99.6, 0.66]] as const) {
    patch(0x34404e, u, y, [[-0.42 * s, -1.25 * s], [0.42 * s, -1.25 * s], [0.2 * s, -0.4 * s], [-0.2 * s, -0.4 * s]]);
    patch(0xe8c4a4, u, y, [[-0.26 * s, -0.45 * s], [0.26 * s, -0.45 * s], [0.3 * s, 0], [-0.3 * s, 0]], 0.06);
    patch(0x3f8f7c, u, y, Array.from({ length: 9 }, (_, i): [number, number] => [Math.cos((i / 8) * Math.PI) * 0.95 * s, Math.sin((i / 8) * Math.PI) * 0.75 * s]), 0.07);
    patch(0xe9b44c, u, y, [[-0.24 * s, -0.55 * s], [0.24 * s, -0.55 * s], [1.05 * s, 0.05 * s], [1.05 * s, -0.25 * s], [0.24 * s, -0.36 * s], [-0.24 * s, -0.36 * s]].slice(0, 4) as [number, number][], 0.08);
    for (const e of [-1, 1]) patch(0x6a4a38, u, y, [[e * 0.2 * s - 0.09 * s, -1.5 * s], [e * 0.2 * s + 0.09 * s, -1.5 * s], [e * 0.2 * s + 0.09 * s, -1.25 * s], [e * 0.2 * s - 0.09 * s, -1.25 * s]]);
  }
  for (let i = 0; i < 3; i++) patch(CORAL, -0.02, 98.5 - i * 0.36, [[-0.07, 0], [0.07, 0], [0.07, 0.26], [-0.07, 0.26]]);
  patch(CORAL, -0.02, 96.95, [[0, 0], [0.4, 0.46], [-0.4, 0.46]]);
  for (const [u, wide, h, tint] of [[-0.62, 0.75, 0.8, 0x7f98ac], [0, 0.72, 0.5, 0xcbb48c], [0.62, 0.72, 0.95, 0x9a86a0]] as const) {
    patch(tint, u, 95.6, [[-wide, 0], [wide, 0], [wide, h], [-wide, h]]);
    patch(0x9a6656, u, 95.6 + h, [[-wide - 0.14, 0], [wide + 0.14, 0], [0, 0.62]], 0.06);
    for (const s of [-1, 1]) patch(0xffd070, u, 95.7, [[s * wide * 0.45 - 0.15, 0.05], [s * wide * 0.45 + 0.15, 0.05], [s * wide * 0.45 + 0.15, 0.42], [s * wide * 0.45 - 0.15, 0.42]], 0.13, 1);
  }
}
/** Canvas stretched in a hoop, hung from the mast by three ropes and pushed out from it by two spars: made to be fallen on. */
function hoop(m: Mason, x: number, y: number, z: number, R: number) {
  const n = 20,
    at = (a: number, r: number, h: number): P => [x + Math.cos(a) * r, y + h, z - Math.sin(a) * r];
  for (let i = 0; i < n; i++) {
    const [p, q] = [(i / n) * 2 * Math.PI, ((i + 1) / n) * 2 * Math.PI],
      tint = i % 2 ? 0xfaf4e6 : 0xe8decb;
    for (const [r0, r1, h0, h1] of [[0, R * 0.55, -0.16, -0.1], [R * 0.55, R, -0.1, 0]]) {
      m.quad(at(p, r0, h0), at(p, r1, h1), at(q, r1, h1), at(q, r0, h0), { ...cloth, tint, solid: 'wood' });
      m.quad(at(p, r1, h1 - 0.05), at(p, r0, h0 - 0.05), at(q, r0, h0 - 0.05), at(q, r1, h1 - 0.05), { ...cloth, tint });
    }
    // Laced to it, all round.
    m.bar(at(p, R - 0.34, 0.03), at(p + 0.08, R + 0.12, 0.13), 0.04, knot, 4);
  }
  tube(m, Array.from({ length: n + 1 }, (_, i) => at((i / n) * 2 * Math.PI, R + 0.12, 0)), 0.17, { ...spar, cell: 99, tint: 0xf0644a }, { n: 7, caps: false });
  const l = Math.hypot(x, z),
    toward = Math.atan2(z, -x);
  for (const s of [-0.9, 0.9]) {
    const e = at(toward + s, R + 0.12, -0.1),
      f = at(toward + s * 2.1, R + 0.12, -0.1);
    m.bar([(x / l) * 1.6, y - 1.2, (z / l) * 1.6], e, 0.26, spar, 7, 0.17);
    m.bar([(x / l) * 1.6, y - 8, (z / l) * 1.6], f, 0.2, { ...shade_, cell: 99 }, 6, 0.13);
  }
  hung(m, 54, [at(toward + 1.5, R + 0.1, 0.1), at(toward - 1.5, R + 0.1, 0.1), at(toward + Math.PI, R + 0.1, 0.1)]);
}
/** She sits. Larger than a barn, copper, and a hen: everybody down there has been told she was a cock. */
function hen(m: Mason, x: number, y: number, z: number) {
  const coat = (tint: number): Coat => ({ ...copper, tint: shade(tint, 1.25), glow: 0.12, cell: 3, solid: 'metal' });
  m.at(x, y, z, 0, () => {
    // Body, neck and head, tail; beak to the east.
    turned(m, -0.6, 0, 0, [[0, 1.6], [1, 3], [2.6, 3.4], [4, 2.6], [4.9, 0.8]], 22, coat(0xa8ccb8));
    turned(m, 2.4, 2.6, 0, [[0, 1.9], [2, 1.4], [4, 1.05], [5, 1.15], [5.9, 0.7], [6.2, 0.1]], 16, coat(0xb8d4c0));
    m.quad([3.3, 7.6, 0.4], [3.3, 7.6, -0.4], [4.9, 7.2, 0], [4.9, 7.2, 0], coat(0xd8b060));
    m.quad([3.3, 6.9, -0.4], [3.3, 6.9, 0.4], [4.9, 7.2, 0], [4.9, 7.2, 0], coat(0xd8b060));
    for (const [cx, h] of [[1.8, 0.9], [2.5, 1.2], [3.1, 0.8]]) turned(m, cx, 8.24 + 0.07 * (cx - 2.5), 0, [[0, 0.36], [h, 0.43], [h + 0.32, 0.3], [h + 0.41, 0.08]], 10, coat(0xdd6642));
    for (const s of [-1, 1]) {
      m.tri([3.3, 6.9, s * 0.4], [3.3, 7.6, s * 0.4], [4.9, 7.2, 0], { ...coat(0xd8b060), double: true });
      // Overlapping copper feathers, bright where the wind has polished each fold.
      for (let i = 0; i < 7; i++) {
        const u = i / 6, a: P = [1.26 - u, 2.2 + u, s * (2.45 + u * 0.18)],
          p: P = [-0.72 - u, 1.13 + 2.48 * u, s * (3.19 + 0.32 * Math.sin(u * Math.PI))],
          tip: P = [-3.54 - u * 1.16, 0.97 + 3.24 * u, s * (2.12 + 0.34 * u)];
        tube(m, [a, p, tip], (t) => 0.09 + Math.sin(Math.PI * (t + 0.12) * 0.88) * 0.37, coat(i % 2 ? 0x86b6a4 : 0xb2d1b4), { n: 9 });
        m.bar([p[0], p[1], p[2] + s * 0.33], [p[0], p[1], p[2] + s * 0.49], 0.087, coat(0xd5a868), 7);
      }
      m.bar([2.89, 7.5, s * 0.79], [2.89, 7.5, s * 1.15], 0.36, coat(0xf3c56e), 12);
      m.bar([2.89, 7.5, s * 1.14], [2.89, 7.5, s * 1.23], 0.22, deco({ tint: 0x20242a }), 12);
    }
    for (let i = 0; i < 5; i++) beam(m, [-2.8, 2.6, (i - 2) * 0.5], [-5.6 - (2 - Math.abs(i - 2)) * 0.4, 5.4 + (2 - Math.abs(i - 2)) * 0.9, (i - 2) * 1.1], 0.9, 0.18, coat(0x90b8a4));
  });
}

