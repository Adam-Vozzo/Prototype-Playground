/**
 * Gutter Run: the rain's own way off the roof. Somebody made it as a beast, of green copper: its tail goes round the mast at the top, its back is three long
 * troughs between ribs, laid from yard to yard, and at the bottom it lies with its chin on the boards and its mouth open. One comes out of that, sitting.
 * Oak shoes line the channel except for a worn patch in the middle, live when the masts are struck.
 *
 *   east     up: over the back of another, that sleeps; a round stage at its shoulder (8.4); a gangway that swings out and in again; the top (22)
 *   west     down: the back. (2,21.5,21.5) to (-11.8,16,11.2), a stage, to (-15.2,7.9,-11.4), a stage, to (-7,0.9,-29.6)
 *   south    past the top, along the last yard, the hatch of the Storm Cellar (28)
 */
import * as T from 'three';
import { beam, c, copper, dark, deck, deco, duck, flight, iron, k, masts, mix, porch, ring, slab, slates, tilted, timber, tube, type Coat, type Kit, type Mason, type P } from './roof';
import { GREEN, wet } from './mouths';
import { arbor, rope, round, scales, spline, way } from './turns';

const green: Coat = { ...copper, tint: GREEN, cell: 3 },
  pale: Coat = { ...copper, tint: 0xd2f4e4, cell: 99 },
  deep: Coat = { ...copper, tint: 0x55796c, cell: 99 },
  bright: Coat = { tex: 'brass', tint: 0xffa06a, solid: 'metal', cell: 3 },
  boards: Coat = { ...duck, tint: 0xe8dcc8 };

/** In the frame of a run: x along it, downhill, from its upper end; z to its left; y out of it. Gives how long it is. */
function along(m: Mason, a: P, e: P, build: (long: number) => void) {
  const flat = Math.hypot(e[0] - a[0], e[2] - a[2]);
  m.at(a[0], a[1], a[2], Math.atan2(-(e[2] - a[2]), e[0] - a[0]), () => tilted(m, 0, 0, 0, 0, 0, Math.atan2(e[1] - a[1], flat), () => build(Math.hypot(flat, e[1] - a[1]))));
}
/** A length of its back: the channel one slides in, a wing to each side of it, a rib under both every two metres, and a spine at the end of every rib. */
function back(m: Mason, r: Kit, a: P, e: P, o: { big?: [number, number]; bare?: boolean; skip?: [number, number] } = {}) {
  const w = 2.2;
  r.mark('run.a', ...a, w);
  r.mark('run.b', ...e);
  // Mark in room coordinates before turning the frame along the slope.
  // The width travels in yaw and must not take on the slope's rotation.
  const lo = o.bare ? 0.34 : 1, hi = o.bare ? 0.66 : 1;
  if (o.bare) {
    const point = (t: number): P => [mix(a[0], e[0], t), mix(a[1], e[1], t), mix(a[2], e[2], t)];
    r.mark('bare.a', ...point(lo), w);
    r.mark('bare.b', ...point(hi));
  }
  along(m, a, e, (long) => {
    // Keep the slide a single unbroken face.
    m.box(long / 2, -0.16, 0, long, 0.16, w, o.bare ? bright : dark, 'b');
    const shoe = (start: number, end: number) => {
      const n = Math.round((end - start) / 0.57), pitch = (end - start) / n;
      for (let i = 0; i < n; i++) {
        const x = start + pitch * (i + 0.5);
        m.box(x, -0.012, 0, pitch - 0.013, 0.026, w, { ...timber, solid: false, tint: [0xeec498, 0xdeaf82, 0xffcf98, 0xe8bc96][i % 4] });
        for (const side of [-0.87, 0.87]) m.bar([x, 0.01, side], [x, 0.028, side], 0.048, { ...iron, solid: false }, 5);
      }
    };
    shoe(0, lo * long);
    if (o.bare) shoe(hi * long, long);
    m.quad([0, -0.17, -w / 2], [long, -0.17, -w / 2], [long, -0.17, w / 2], [0, -0.17, w / 2], deep);
    const [b0, b1] = o.big ?? [0.8, 0.8],
      [s0, s1] = o.skip ?? [0.5, 0.5],
      n = Math.round((long - s0 - s1) / 1.05),
      X = (i: number) => s0 + ((long - s0 - s1) * i) / n,
      size = (i: number) => mix(b0, b1, i / n) + 0.24 * Math.sin((i / n) * Math.PI),
      // Its section: out, and up, and a little in again; higher at a rib than between two.
      cut: [number, number][] = [[1.1, 0], [1.3, 0.34], [2.2, 0.62], [2.95, 1.2], [3.2, 2]],
      at = (i: number, j: number, s: number): P => {
        const [z, y] = cut[j],
          q = size(i);
        return [X(i), j ? 0.34 + (y - 0.34) * q - (j === 4 && i % 2 ? 0.46 : 0) : y, s * (j > 1 ? 1.3 + (z - 1.3) * q : z)];
      };
    for (const s of [-1, 1]) {
      const rows = cut.map((_, j) => Array.from({ length: n + 1 }, (_, i) => at(i, j, s)));
      scales(m, s > 0 ? rows.reverse() : rows, green, { thick: 0.1, under: deep, edge: pale });
      tube(m, Array.from({ length: n + 1 }, (_, i) => at(i, 4, s)), 0.09, { ...pale, solid: false }, { n: 5 });
      tube(m, [[0, 0.36, s * 1.2], [long, 0.36, s * 1.2]], 0.08, { ...bright, solid: false, cell: 99 }, { n: 5 });
      for (let i = 0; i <= n; i += 2) {
        const p = [1, 2, 3, 4].map((j) => at(i, j, s)),
          tip = p[3],
          down = (q: P, by: number): P => [q[0], q[1] - by, q[2]];
        tube(m, [[X(i), -0.3, 0], down(p[0], 0.44), down(p[1], 0.24), down(p[2], 0.2), down(tip, 0.06), [tip[0] - 0.55, tip[1] + 0.55, tip[2] + s * 0.12], [tip[0] - 1, tip[1] + 0.72, tip[2] + s * 0.1]], (t) => 0.17 * (1 - 0.86 * Math.max(0, t - 0.55) / 0.45), { ...pale, solid: false }, { n: 5 });
      }
    }
  });
}
/** Where all of it runs out: a head as high as a house door is wide twice over. Round the last five metres of a run, open below; one slides through its throat. */
function head(m: Mason, a: P, e: P) {
  along(m, a, e, (long) => {
    // x from the end of the run, half its width, how high it is, and how far its sides come down.
    const cuts: [number, number, number, number][] = [[-6.4, 2.1, 2.5, 0.3], [-5, 2.7, 3.5, 0.2], [-3.7, 3.05, 4.4, 0.1], [-2.6, 2.75, 4.1, 0.3], [-1.2, 2.2, 3.5, 0.9], [0.4, 1.95, 3.3, 1.3], [1.7, 1.75, 3.3, 1.7], [2.3, 1.25, 3.05, 2.1]],
      N = 8,
      at = (j: number, i: number, less = 0): P => {
        const [x, w, h, low] = cuts[j],
          t = (i / N) * Math.PI;
        return [long + x, low + (h - low - less) * Math.sin(t) ** 0.75, -Math.cos(t) * (w - less) * (1 + 0.06 * Math.sin(3 * t))];
      };
    for (let j = 0; j < cuts.length - 1; j++)
      for (let i = 0; i < N; i++) {
        const tint = [0xaaf0d6, 0xc4fce8][(i + j) % 2];
        m.quad(at(j + 1, i), at(j, i), at(j, i + 1), at(j + 1, i + 1), { ...green, tint, cell: 99, solid: 'metal' });
        m.quad(at(j, i, 0.2), at(j + 1, i, 0.2), at(j + 1, i + 1, 0.2), at(j, i + 1, 0.2), { ...bright, solid: false, cell: 99, tint: 0xd86a3c, glow: 0.16 });
      }
    const J = cuts.length - 1;
    for (let i = 0; i < N; i++) {
      m.quad(at(J, i, 0.2), at(J, i + 1, 0.2), at(J, i + 1), at(J, i), deco({ ...pale, double: true }));
      m.quad(at(0, i), at(0, i + 1), at(0, i + 1, 0.2), at(0, i, 0.2), deco({ ...pale, double: true }));
    }
    for (const i of [0, N]) {
      tube(m, cuts.map((_, j) => at(j, i, 0.1)), 0.17, { ...pale, solid: false }, { n: 6 });
      // Teeth, for as long as there is a lip.
      const s = i ? 1 : -1;
      for (let q = 0; q < 6; q++) {
        const x = long - 1.4 + q * 0.62,
          y = 0.95 + q * 0.17;
        m.bar([x, y, s * (2.14 - q * 0.09)], [x + 0.08, y - (q === 4 ? 0.85 : 0.5), s * (2.08 - q * 0.09)], 0.15, { tint: 0xeadfc4, solid: false, cell: 99 }, 5, 0.02);
      }
    }
    for (const s of [-1, 1]) {
      // An eye with a lamp in it, a brow over that, a horn behind, and a nostril.
      m.at(long - 2.2, 3.05, s * 2.36, s > 0 ? 0 : Math.PI, () => {
        turnedZ(m, 0.62, 0.18, deco({ ...deep, tint: 0x33483f }));
        turnedZ(m, 0.44, 0.27, { tint: 0xffc04a, glow: 1, solid: false, cell: 99 });
        m.box(0, -0.4, 0.31, 0.13, 0.8, 0.04, deco({ tint: 0x2a1a10 }));
      });
      m.lamp(long - 1.8, 3.1, s * 3.3, 0xffb84a, 7, 1.3);
      tube(m, spline([[long - 0.7, 3.2, s * 1.9], [long - 1.9, 3.98, s * 2.42], [long - 3.2, 3.95, s * 2.8], [long - 4.4, 3.2, s * 3]], 6), (t) => 0.3 * Math.sin(Math.PI * (0.12 + t * 0.8)), { ...pale, solid: 'metal' }, { n: 6 });
      tube(m, spline([[long - 3.4, 3.9, s * 1.5], [long - 5, 5.1, s * 2], [long - 6.8, 5.7, s * 1.9], [long - 8.4, 5.5, s * 1.3]], 7), (t) => 0.38 * (1 - t) + 0.03, { ...pale, solid: 'metal', tint: 0xf2f0d8 }, { n: 7 });
      m.bar([long + 1.2, 3.1, s * 0.62], [long + 1.9, 3.5, s * 0.68], 0.3, { ...pale, solid: false }, 7, 0.2);
      m.bar([long + 1.86, 3.48, s * 0.68], [long + 1.93, 3.52, s * 0.69], 0.12, deco({ tint: 0x1c2a26 }), 6);
      // An ear like a fin.
      const f = (u: number, v: number): P => [long - 4.4 - u * 2.1, 2.2 + v * 1.5 + u * 0.9, s * (2.9 + u * 1.5 - v * 0.2)];
      for (let i = 0; i < 3; i++) m.quad(f(0, i / 3), f(1, (i / 3) * 0.9), f(i % 2 ? 1 : 0.74, ((i + 1) / 3) * 0.9), f(0, (i + 1) / 3), { ...green, double: true, solid: false, cell: 99, tint: 0xc8f2e0 });
    }
    // A crest, down the middle of its head.
    for (let j = 1; j < 6; j++) {
      const [x, , h] = cuts[j];
      m.tri([long + x + 0.9, h - 0.12, (j % 2) * 0.08], [long + x - 0.6, h + 0.95 - j * 0.1, (j % 2) * 0.08], [long + x - 0.8, h - 0.12, (j % 2) * 0.08], { ...pale, double: true, solid: false });
    }
    m.lamp(long - 3, 2.2, 0, 0xff8a4a, 7, 1.4);
    // The lower lip, and the pan between that and the channel.
    for (const s of [-1, 1]) {
      const pan: P[] = [[long - 2, 0.02, s * 1.1], [long, 0.02, s * 1.1], [long + 0.5, 0.2, s * 1.4], [long - 2, 0.34, s * 1.6]];
      for (const [d, coat] of [[0, bright], [-0.1, deep]] as const) m.quad(...((s > 0 === !d ? [...pan].reverse() : pan).map((p) => [p[0], p[1] + d, p[2]]) as [P, P, P, P]), { ...coat, cell: 99, solid: d ? false : 'metal' });
      const lip: P[] = [[long, 0.02, 0], [long, 0.02, s * 1.1], [long + 0.5, 0.2, s * 1.4], [long + 1, 0.02, 0]];
      m.quad(...((s > 0 ? lip : lip.reverse()) as [P, P, P, P]), { ...bright, cell: 99 });
    }
    tube(m, spline([[long - 2, 0.34, -1.6], [long + 0.5, 0.2, -1.4], [long + 1, 0.02, 0], [long + 0.5, 0.2, 1.4], [long - 2, 0.34, 1.6]], 10), 0.16, { ...pale, solid: false }, { n: 6 });
  });
}
/**
 * The other one, a third smaller: from the door one sees that it is somebody. Its tail lies on the boards; its back goes up between spine and flank like a hill
 * one can walk on; one wing stands open over it; its neck comes round from the shoulder, and its head lies along its side and looks at who comes in.
 */
function mate(m: Mason) {
  const J = 11,
    z = (t: number) => mix(-28.9, -7, t),
    cx = (t: number) => 16.9 - 1.6 * t + 0.7 * Math.sin(t * Math.PI),
    half = (t: number) => mix(1.7, 4.3, Math.sin((Math.min(1, t * 1.12) * Math.PI) / 2)) * (t > 0.9 ? 0.96 : 1),
    y = (t: number) => 8.5 * (0.56 * t + 0.44 * t * t) - 0.16,
    on = (u: number, t: number, out = 0): P => [Math.min(19.92, cx(t) + u * (half(t) + out)), Math.max(-0.34, y(t) - mix(0.7, 2.3, t) * Math.abs(u) ** 2.8 + out), z(t)],
    U = [-1, -0.82, -0.5, 0, 0.5, 0.82, 1];
  scales(m, Array.from({ length: J + 1 }, (_, j) => [...U].reverse().map((u) => on(u, j / J))), { ...green, solid: slates.solid }, { thick: 0.24, under: deep, edge: pale });
  // Ribs under its hide, seen on the flanks.
  for (let j = 3; j < J; j += 2) for (const s of [-1, 1]) tube(m, [on(s * 0.62, j / J, 0.02), on(s * 0.86, j / J, 0.05), on(s, j / J, 0.04), [on(s, j / J)[0] - s * 0.5, Math.max(-0.4, on(s, j / J)[1] - 1), z(j / J) + 0.4]].map((p) => [Math.min(19.9, p[0]), p[1], p[2]] as P), (t) => 0.17 - 0.08 * t, { ...pale, solid: false }, { n: 5 });
  // Its spine, a little to one side, so that there is a path beside it.
  for (let i = 0; i < 13; i++) {
    const t = 0.03 + i * 0.075,
      p = on(-0.5, t),
      h = 0.5 + 1.15 * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.8);
m.bar([p[0], p[1] - 0.15, p[2]], [p[0] - 0.15, p[1] + h, p[2] - 0.5 * h], 0.2 + 0.16 * h, { ...pale, solid: 'metal', tint: i % 2 ? 0xe4f4d8 : 0xc4ecd8 }, 4, 0.02);
  }
  // Its tail, on the boards.
  const tail = spline([[16.6, 0.1, -27.6], [14.9, 0.3, -29], [12.6, 0.28, -29.6], [11.3, 0.24, -31.6], [12.3, 0.2, -33.4], [13.7, 0.2, -33]], 14);
  tube(m, tail, (t) => 0.62 * (1 - t) ** 0.8 + 0.08, { ...green, cell: 99, solid: 'metal' }, { n: 8 });
  m.tri([13.5, 0.2, -32.4], [15, 0.2, -32.9], [13.5, 0.2, -33.7], { ...pale, double: true, solid: false });
  // The wing: up from the shoulder to a wrist, and four fingers from there with skin between them.
  const shoulder: P = [11.6, 6.6, -8.6],
    wrist: P = [7.55, 13.6, -11.4],
    tips: P[] = [[-1.6, 13.4, -15.4], [-0.6, 9, -14.2], [2.6, 6.2, -12.4], [7, 5, -10.4]],
    skin = (a: P, e: P, f: P) => {
      // Between two fingers it hangs in a curve; both sides are seen.
      const n = 4,
        g = (v: number, u: number): P => [0, 1, 2].map((q) => mix(a[q], mix(e[q], f[q], u), v) + (q === 1 ? 0.9 * Math.sin(u * Math.PI) * v * v : q === 2 ? 0.5 * Math.sin(u * Math.PI) * v : 0)) as P;
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) m.quad(g(j / n, i / n), g(j / n, (i + 1) / n), g((j + 1) / n, (i + 1) / n), g((j + 1) / n, i / n), { ...green, tint: 0x8ff0cc, double: true, solid: false, cell: 99, glow: 0.22 });
      for (let i = 0; i < n; i++) m.quad(g(0.75, i / n), g(0.75, (i + 1) / n), g(1, (i + 1) / n), g(1, i / n), { ...green, tint: 0xb8ffe0, double: true, solid: false, cell: 99, glow: 0.3 });
    };
  tube(m, spline([shoulder, [11, 10.4, -9], wrist], 5), (t) => 0.5 - 0.2 * t, { ...green, tint: 0xb8f4dc, solid: false, cell: 99 }, { n: 7 });
  m.bar(wrist, [8.05, 15.1, -11.8], 0.2, { ...pale, solid: false }, 6, 0.02);
  tips.forEach((p, i) => {
    tube(m, spline([wrist, [mix(wrist[0], p[0], 0.5), mix(wrist[1], p[1], 0.5) + 1.3 - i * 0.3, mix(wrist[2], p[2], 0.5)], p], 5), (t) => 0.2 - 0.15 * t, { ...pale, solid: false }, { n: 5 });
    skin(wrist, p, tips[i + 1] ?? [9.8, 5.5, -8.8]);
  });
  // The neck, and the head at the end of it.
  tube(m, spline([[14.4, 5.6, -7], [11.6, 7.6, -7.2], [9, 8.2, -9], [7.9, 6.3, -11.6], [8.4, 3.5, -13.4], [9, 2.7, -16.4]], 13), (t) => 1.7 - 0.7 * t, { ...green, cell: 99, solid: 'metal' }, { n: 10 });
  const nape = spline([[12.6, 8.2, -7.2], [9.6, 9.6, -8.6], [7.6, 8.1, -11.2], [7.9, 5.3, -13]], 7);
  // The copper lip is worn nearly flush where the way crosses the neck.
  nape.forEach((p, i) => m.bar([p[0], p[1] - 0.5, p[2]], [p[0] - 0.2, p[1] + (i > 0 && i < 6 ? 0.1 : 0.55), p[2] + 0.5 - i * 0.06], 0.3, { ...pale, solid: false }, 4, 0.02));
  m.with(new T.Matrix4().makeTranslation(9, 1, -14.6).scale(new T.Vector3(0.62, 0.62, 0.62)), () => head(m, [0, 0.8, 0], [2.4, -0.2, -9.8]));
}
/** A disc looking along +z. */
function turnedZ(m: Mason, r: number, out: number, coat: Coat) {
  m.bar([0, 0, 0.02 - r * 0.2], [0, 0, out], r, coat, 10);
}

/** 40 x 40 x 72. */
export function gutters(m: Mason, r: Kit) {
  masts(m, r);
  arbor(m, r, 'kr-2', { cloth: 0x4fa08a, lash: 0xe8c890, wood: timber, wraps: 2, spread: 0.6 });
  // The water off the sleeper's back, on its way to the Eaves: it leaves by the door one comes in by.
  wet(m, 'green', [[16.7, 0.03, -28], [16.8, 0.03, -30.4], [17.2, 0.03, -33.6], [17.3, 0.03, -35.98]], [2.2, 1.1, 0.8, 1.05], [0xd2f4e4, GREEN]);
  arbor(m, r, 'kr-3', { cloth: 0x4fa08a, lash: 0xe8c890, wood: timber, wraps: 2 });
  porch(m, r, 'kr-7', { side: 1.2, hood: false, coat: iron });
  slab(m, 10.4, -35.96, 19.96, -28.4, 0, boards, { open: 'n' });
  // On along its flank, which is lower there than the boards: whoever comes in by that side of the wide mouth would stand under the floor.
  slab(m, 17.4, -28.4, 19.96, -24.4, 0, boards, { open: 'n' });
  slab(m, -10.4, -35.96, 3.4, -30.6, 0, boards, { open: 'n' });

  // Up: over the other one, that lies on the yards asleep with its head laid back along its side. One walks up its back, past its spine.
  mate(m);
  beam(m, [6.4, -0.1, -28], [19.4, -0.1, -27.3], 0.4, 0.4, deco(dark));
  beam(m, [6, 0.6, -16], [18.6, 1.7, -16.6], 0.36, 0.4, deco(dark));
  beam(m, [6, 5.4, -4.2], [17.6, 7.4, -5.6], 0.36, 0.4, deco(dark));
  // Its shoulder: a round stage. And from that a gangway that swings out over the drop and in again under the top.
  const stage: P = [15.2, 8.4, -3.7];
  round(m, ...stage, 0, 4.5, { n: 16, coat: boards, under: dark, rim: { ...pale }, ribs: 7, lip: 0.06, straight: true });
  const up: P[] = [[16.6, 8.36, 0.3], [18, 11.4, 5.2], [17.5, 15.3, 10.6], [14.4, 18.8, 14.6], [10.4, 21.95, 17.2]],
    went = way(m, up, [3, 2.5, 2.4, 2.4, 3.4], { coat: boards, under: dark, rail: 'l', tint: 0xe8c890, n: 18, thick: 0.18 });
  // Laths across it, for wet boots.
  for (let i = 0; i < went.length - 1; i++)
    for (const t of [0.25, 0.75]) {
      const [a, e] = [went[i], went[i + 1]],
        p = [0, 1, 2].map((q) => mix(a[q], e[q], t)) as P,
        l = Math.hypot(e[0] - a[0], e[2] - a[2]),
        [x, z] = [(-(e[2] - a[2]) / l) * 1.02, ((e[0] - a[0]) / l) * 1.02];
      m.bar([p[0] - x, p[1] + 0.02, p[2] - z], [p[0] + x, p[1] + 0.02, p[2] + z], 0.06, deco({ ...dark, tint: 0x6e5c4c }), 4);
    }
  // Folded copper cheeks. The outside curls into a comb like the one
  // on the sleeper below. Short lamps are slung from every sixth tooth.
  for (const side of [-1, 1]) {
    const verge = went.map(([x, y, z], j): P => {
      const a = went[Math.max(0, j - 1)], b = went[Math.min(went.length - 1, j + 1)];
      const d = Math.hypot(b[0] - a[0], b[2] - a[2]), u = j * 4 / (went.length - 1);
      const widths = [3, 2.5, 2.4, 2.4, 3.4], i = Math.min(3, Math.floor(u));
      const w = side * mix(widths[i], widths[i + 1], u - i) * 0.5 / d;
      return [x + (b[2] - a[2]) * w, y - 0.085, z - (b[0] - a[0]) * w];
    });
    tube(m, verge, 0.16, green, { n: 7 });
    tube(m, verge.map(([x, y, z]): P => [x, y + 0.14, z]), 0.052, deco(bright), { n: 5 });
    if (side < 0) continue;
    for (let i = 1; i < verge.length - 1; i++) {
      const [x, y, z] = verge[i], tip: P = [x + 0.26, y + 0.55 + 0.24 * Math.sin(i * 0.8), z + 0.23];
      tube(m, [[x, y - 0.08, z], [x + 0.15, y + 0.29, z], tip], (t) => 0.19 - 0.144 * t, green, { n: 7 });
      if (i % 6 === 2) c.lamp(m, r, x, y + 0.13, z, { kind: 'post', h: 1.14, color: 0xffbe6c, reach: 6.2, power: 1.65 });
    }
  }
  // It leans on the mast beside it by three props, and hangs from that by three ropes.
  for (const [i, y] of [[5, 5], [9, 8.6], [13, 12.4]]) {
    const p = went[i];
    beam(m, [6, y, 8], [p[0] - 0.2, p[1] - 0.5, p[2]], 0.28, 0.34, deco(dark));
    tube(m, [[6, y + 17, 8], [p[0], p[1] + 0.1, p[2]]], 0.05, { tex: 'twist', tint: 0xd8c8a0, solid: false, uv: 0.4 }, { n: 4, caps: false });
  }
  deck(m, 2.2, 16.8, 19.6, 26, 22, { coat: boards });

  // Down.
  back(m, r, [2, 21.5, 21.5], [-11.8, 16, 11.2], { big: [0.5, 0.85] });
  back(m, r, [-15.8, 14.4, 3.2], [-15.2, 7.9, -11.4], { bare: true, big: [0.85, 0.95] });
  back(m, r, [-12.8, 7, -20.4], [-7, 0.9, -29.6], { big: [0.9, 0.9], skip: [0.4, 5.6] });
  head(m, [-12.8, 7, -20.4], [-7, 0.9, -29.6]);
  // The end of the landing is let into the next mast. The shoe carries
  // the deck from below and leaves the beast's open mouth clear.
  beam(m, [1.8, -0.16, -32.48], [6, 0.42, -28], 0.54, 0.46, timber);
  beam(m, [3.1, 0.04, -31.4], [6, 3.4, -28], 0.23, 0.28, dark);
  tube(m, [[6, 3.62, -28], [3.06, 0.08, -31.28]], 0.076, deco(pale), { n: 6 });
  // Its chin is on a block, and the rest of it lies on the yards.
  m.box(-6.9, 0.02, -29.9, 3.2, 0.5, 1.1, { ...iron, cell: 99 }, 'b');
  // The chin is one stride short of the porch. A turned copper lip follows
  // the edge round to its lower jaw. The polished grip is on the return side.
  const rail: P[] = [[2.8, 0.79, -30.83], [-0.5, 0.87, -30.85], [-3.65, 0.82, -30.89], [-4.82, 0.71, -31.16]];
  for (const [x, y, z] of rail) {
    m.bar([x, 0.02, z], [x, y, z], 0.084, deep, 7);
    m.bar([x, 0.01, z], [x, 0.13, z], 0.19, bright, 7);
  }
  for (const h of [0, 0.49]) tube(m, rail.map(([x, y, z]) => [x, y - h, z]), h ? 0.055 : 0.11, h ? green : bright, { n: 8 });
  beam(m, [-6.03, 0.05, -31.52], [-7.04, 0.86, -29.55], 2.22, 0.18, bright);
  for (let i = 0; i < 5; i++) {
    const x = -6.12 - 0.19 * i, z = -31.32 + 0.37 * i, y = 0.25 + 0.15 * i;
    m.bar([x - 0.86, y, z - 0.44], [x + 0.86, y, z + 0.44], 0.063, { ...pale, solid: false }, 6);
  }
  c.lamp(m, r, -4.81, 0, -31.15, { kind: 'post', h: 1.6, color: k.hue.glow, reach: 7, power: 2.2 });
  for (const [x, Y, z, a] of [[-16, 14.8, 8, 0.5], [-14.7, 7.4, -16.1, -0.2]] as const) {
    round(m, x, Y, z, 0, 2.75, { n: 14, coat: boards, under: dark, rim: { ...pale }, ribs: 6, lip: 0.08, straight: true });
    beam(m, [x, Y - 0.5, z], [6, Y - 5, z], 0.3, 0.34, dark);
    tube(m, [[5.6, Y + 9, z], [x + Math.cos(a) * 2.7, Y, z - Math.sin(a) * 2.7]], 0.05, { tex: 'twist', tint: 0xd8c8a0, solid: false, uv: 0.4 }, { n: 4, caps: false });
  }
  for (const [a, e] of [[[6, 10.6, 20], [-3.4, 18.2, 16.8]], [[6, 7, -4], [-13.9, 10.9, -4.2]], [[6, 12.4, 8], [-7, 16.6, 13.6]]] as [P, P][]) beam(m, a, e, 0.3, 0.36, dark);
  // The high jump in the other direction. Fold the last sheet back over
  // a round grip, low enough to catch from the edge of the timber stage.
  beam(m, [-12.95, 15.51, 10.34], [-11.64, 15.97, 11.32], 2.48, 0.18, bright);
  m.bar([-13.71, 15.58, 11.35], [-12.19, 15.58, 9.33], 0.117, pale, 9);
  for (const side of [-1, 1]) {
    const x = -12.95 + side * 0.67, z = 10.34 - side * 0.9;
    beam(m, [x, 15.46, z], [x + 1.9, 15.68, z + 1.4], 0.18, 0.26, deep);
    m.bar([x, 15.59, z], [x + 1.44, 16.09, z + 1.08], 0.068, deco(pale), 6);
  }
  // Its tail goes round the mast it comes from, and up it.
  const tail = Array.from({ length: 25 }, (_, i): P => {
    const t = i / 24,
      a = 2.6 + t * 2 * Math.PI * 1.75,
      q = 1.35 - 0.35 * t + 2.2 * Math.max(0, 0.16 - t) * 6 + 1.6 * Math.max(0, t - 0.86) * 7;
    return [6 + Math.cos(a) * q, 22.5 + t * 6.2 - 14 * Math.max(0, 0.12 - t), 20 - Math.sin(a) * q];
  });
  // And over whoever comes up by the gangway, down on to the boards, and curled up there like a fern.
  const line = [...tail, ...spline([tail[24], [8.8, 28.3, 16.4], [11.3, 26.6, 16.2], [12.9, 23.8, 16.9], [13.4, 22.35, 18.2], [14.7, 22.3, 18.9], [15.8, 22.9, 18.2], [15.5, 24.2, 17.5], [14.4, 24.3, 17.3], [14.1, 23.5, 17.5], [14.8, 23.1, 17.7]], 26).slice(1)];
  tube(m, line, (t) => 0.42 - 0.1 * t - 0.24 * Math.max(0, t - 0.6) ** 0.8 * 1.7, { ...green, cell: 99, solid: 'metal' }, { n: 8 });
  for (let i = 27; i < line.length - 8; i += 2) {
    const [p, q] = [line[i], line[i + 1]];
    m.bar([p[0], p[1] + 0.2, p[2]], [mix(p[0], q[0], 0.4) + 0.1, p[1] + 0.86, mix(p[2], q[2], 0.4) - 0.1], 0.14, { ...pale, solid: false }, 4, 0.01);
  }
  for (let i = 2; i < 23; i += 2) {
    const p = tail[i],
      [dx, dz] = [p[0] - 6, p[2] - 20],
      l = Math.hypot(dx, dz),
      s = 0.42 * (1 - i / 24) + 0.1;
    m.bar([p[0] + (dx / l) * s * 0.7, p[1], p[2] + (dz / l) * s * 0.7], [p[0] + (dx / l) * (s + 0.34), p[1] + 0.3, p[2] + (dz / l) * (s + 0.34)], 0.13, { ...pale, solid: false }, 4, 0.01);
  }

  // The last flight is held to the yard by two green straps. The pale
  // leading edges catch the light from the lamp on the return.
  for (const x of [7.94, 10.06]) {
    beam(m, [x, 21.73, 25.5], [x, 27.89, 33.36], 0.28, 0.51, green);
    for (let j = 0; j < 13; j++) {
      const t = j / 13;
      m.bar([x, 21.87 + t * 6.16, 25.5 + t * 7.86], [x, 22.19 + t * 6.16, 25.5 + t * 7.86], 0.107, deco(bright), 6);
    }
  }
  c.lamp(m, r, 10.45, 28, 33.82, { kind: 'post', h: 2.12, color: k.hue.glow, reach: 10, power: 2 });
  // Past the top.
  flight(m, [9, 22, 25.6], [9, 28, 33.18], 2, boards, 'r');
  deck(m, -4, 33.2, 11, 35.9, 28, { coat: boards });
  deck(m, -19.9, 30.6, -10.4, 35.86, 28, { coat: boards });
  // From the hatch round to the gap: short boards laid across, one after the other, and a lamp on either side of where one jumps.
  const round_ = spline([[-16.7, 28, 35], [-16.4, 28, 33.9], [-14.9, 28, 33.1], [-12.8, 28, 33.4], [-10.9, 28, 33.8]], 12);
  round_.slice(1).forEach((p, i) => {
    const o = round_[i];
    m.at(p[0], p[1], p[2], Math.atan2(p[0] - o[0], p[2] - o[2]), () => m.box(0, 0.005 + (i % 2) * 0.01, 0, 1.5 - (i % 3) * 0.12, 0.05, 0.36, deco({ ...duck, tint: [0xffecc8, 0xf0d8ac, 0xffe4b8][i % 3], cell: 99 }), 'b'));
  });
  for (const [x, z] of [[-11, 35.2], [-3.4, 35.2]]) c.lamp(m, r, x, 28, z, { kind: 'post', h: 2, color: k.hue.glow, reach: 8, power: 1.4 });
  // Set down here, one looks along them, and not straight out over the edge.
  r.mark('spawn.kr-7', -16.2, 28.02, 33.7, 1.62);
  // The last yard was spared when the planks went. A copper shoe and
  // a pair of bent knees under each broken end show the width of the jump.
  for (const [x, s] of [[-10.4, -1], [-4, 1]]) {
    for (const z of [33.44, 35.56]) {
      beam(m, [x + s * 3.6, 25.6, z], [x + s * 0.24, 27.68, z], 0.34, 0.38, timber);
      beam(m, [x + s * 3.6, 25.5, z], [x + s * 3.6, 27.83, z], 0.34, 0.45, dark);
    }
    beam(m, [x + s * 0.15, 27.59, 33.13], [x + s * 0.15, 27.59, 35.93], 0.49, 0.74, green);
    for (let j = 0; j < 7; j++) {
      const z = 33.42 + j * 0.36;
      m.box(x + s * 0.26, 27.95, z, 0.56, 0.092, 0.34, j % 2 ? pale : bright);
      m.bar([x + s * 0.37, 28, z], [x + s * 0.37, 28.074, z], 0.066, deco(iron), 6);
    }
  }
  ring(r, -7.2, 34.4, 33.6);
  m.box(-7.2, 34.4, 33.6, 4, 0.3, 0.4, timber);
  for (const [a, e] of [[[6, 33, 32], [-5.3, 34.6, 33.6]], [[-16.7, 33, 35.6], [-9, 34.6, 33.6]]] as [P, P][]) tube(m, [a, e], 0.07, { tex: 'twist', tint: 0xd8c8a0, solid: false, uv: 0.4 }, { n: 5 });
  r.mark('spike', 17.6, 28, 31.4);
  k.nook(m, r, 5, 22, 24.6, 'rope', { yaw: 2.9 });
  k.nook(m, r, 12.4, 8.4, -3.4, 'slater', { yaw: 0.6 });
  rope(m, [[2.4, 22, 25.8], [4, 22, 25.8], [5.6, 22, 25.8], [7.4, 22, 25.8]], 0xe8c890);
  rope(m, [[19.4, 22, 17], [19.4, 22, 20], [19.4, 22, 23], [19.4, 22, 25.8]], 0xe8c890);
  rope(m, Array.from({ length: 7 }, (_, i): P => [15.2 + Math.cos(2.2 + i * 0.4) * 4.35, 8.4, -3.7 - Math.sin(2.2 + i * 0.4) * 4.35]), 0xe8c890);
  c.lamp(m, r, 18.7, 8.4, -2, { kind: 'post', h: 2.2, color: k.hue.glow, reach: 9, power: 1.3 });
  c.stain(m, 17.6, 28.02, 31.4, 2.6, 0x2a2624);
  deck(m, 14.4, 29.6, 19.6, 33.6, 28);
  r.mark('den', 0, 24, -6);
  r.mark('den', -10, 26, 20);
  m.lamp(15, 6, -30, k.hue.glow, 14, 1);
}
