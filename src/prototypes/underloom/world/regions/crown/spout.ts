/**
 * Gutter Run: the rain's own way off the roof. Somebody made it as a beast, of green copper: its tail goes round the mast at the top, its back is three long
 * troughs between ribs, laid from yard to yard, and at the bottom it lies with its chin on the boards and its mouth open. One comes out of that, sitting.
 * What is bright in it is the channel, which is worn, and live when the masts are struck. The round stages in between are wood, and aren't.
 *
 *   east     up: a slope of green copper that swings up like a skirt, a lit dormer in it; a landing (11.6); steps on a truss; the top (22)
 *   west     down: the back. (2,21.5,21.5) to (-11.8,16,11.2), a stage, to (-15.2,7.9,-11.4), a stage, to (-7,0.9,-29.6)
 *   south    past the top, along the last yard, the hatch of the Storm Cellar (28)
 */
import { beam, c, copper, dark, deck, deco, duck, flight, iron, k, masts, mix, porch, ring, slab, slates, tilted, timber, tube, type Coat, type Kit, type Mason, type P } from './roof';
import { arbor, rope, round, scales, spline } from './turns';

const W = Math.PI / 2,
  GREEN = 0x9adcc4,
  green: Coat = { ...copper, tint: GREEN, cell: 3 },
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
function back(m: Mason, r: Kit, a: P, e: P, o: { big?: [number, number]; skip?: [number, number] } = {}) {
  const w = 2.2;
  r.mark('run.a', ...a, w);
  r.mark('run.b', ...e);
  along(m, a, e, (long) => {
    m.box(long / 2, -0.16, 0, long, 0.16, w, bright, 'b');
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
      tube(m, spline([[long - 0.7, 3.2, s * 1.9], [long - 1.9, 3.98, s * 2.42], [long - 3.2, 3.95, s * 2.8], [long - 4.4, 3.2, s * 3]], 6), (t) => 0.3 * Math.sin(Math.PI * (0.12 + t * 0.8)), { ...pale, solid: false }, { n: 6 });
      tube(m, spline([[long - 3.4, 3.9, s * 1.5], [long - 5, 5.1, s * 2], [long - 6.8, 5.7, s * 1.9], [long - 8.4, 5.5, s * 1.3]], 7), (t) => 0.38 * (1 - t) + 0.03, { ...pale, solid: false, tint: 0xf2f0d8 }, { n: 7 });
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
/** A disc looking along +z. */
function turnedZ(m: Mason, r: number, out: number, coat: Coat) {
  m.bar([0, 0, 0.02 - r * 0.2], [0, 0, out], r, coat, 10);
}

/** 40 x 40 x 72. */
export function gutters(m: Mason, r: Kit) {
  masts(m, r);
  arbor(m, r, 'kr-2', { cloth: 0x4fa08a, lash: 0xe8c890, wood: timber });
  arbor(m, r, 'kr-3', { cloth: 0x4fa08a, lash: 0xe8c890, wood: timber });
  porch(m, r, 'kr-7', { side: 1.2, hood: false, coat: iron });
  slab(m, 10.4, -35.96, 19.96, -28.4, 0, { ...green, tint: 0x86b8a6 }, { open: 'n', lip: 0xc8ecdc });
  slab(m, -10.4, -35.96, 3.4, -30.6, 0, boards, { open: 'n' });

  // Up: a slope that swings, with a curled edge, and the light of a window in it.
  const J = 9,
    I = 5,
    y = (t: number) => 11.7 * (0.74 * t + 0.26 * t * t) - 0.1,
    skirt = Array.from({ length: J + 1 }, (_, j) =>
      Array.from({ length: I + 1 }, (_, i): P => {
        const t = j / J,
          x0 = 10.2 + 2.6 * Math.sin((t * Math.PI) / 2);
        return i ? [mix(x0 + 0.7, 19.94, (i - 1) / (I - 1)), y(t) + (i === I ? 0.9 : 0), mix(-28.7, -6.3, t)] : [x0, y(t) + 0.62 - (j % 2) * 0.24, mix(-28.7, -6.3, t)];
      }),
    );
  scales(m, skirt.map((q) => [...q].reverse()), { ...green, solid: slates.solid }, { thick: 0.26, under: deep, edge: pale });
  tube(m, skirt.map((q) => q[0]), 0.13, { ...pale, solid: false }, { n: 6 });
  for (let j = 1; j < J; j += 2) {
    const [p, q] = [skirt[j][0], skirt[j][1]];
    tube(m, [[q[0] + 1.6, q[1] - 0.4, q[2]], [q[0], q[1] - 0.42, q[2]], [p[0] - 0.12, p[1] - 0.2, p[2]], [p[0] - 0.3, p[1] + 0.5, p[2] + 0.4]], (t) => 0.17 - 0.13 * t, { ...pale, solid: false }, { n: 5 });
  }
  for (const [z, x] of [[-22, 12.2], [-14, 13.4]] as const) beam(m, [6.3, y((z + 28.7) / 22.4) - (z < -18 ? 1.6 : 3.4), z < -18 ? -27.4 : -15.8], [x + 2, y((z + 28.7) / 22.4) - 0.5, z], 0.34, 0.4, deco(dark));
  beam(m, [6.4, 0.5, -28], [16, 1.6, -24], 0.4, 0.44, deco(dark));
  k.dormer(m, r, 13.6, 3.9, -19.8, 2.8, { deep: 5, yaw: Math.PI });
  k.stackpots(m, 19, 7, -13, 5, { deep: 3, yaw: W });
  deck(m, 10.6, -6.6, 19.6, -0.8, 11.6, { coat: boards });
  flight(m, [15.6, 11.6, -0.7], [15.6, 22, 16.7], 2.6, boards, 'l');
  // What carries the steps: two bent timbers from landing to landing, tied to the mast beside them.
  for (const x of [14.5, 16.7]) {
    const bow = spline([[x, 10.9, -3.4], [x, 12.1, 5], [x, 16.2, 13], [x, 21.3, 19.6]], 8);
    tube(m, bow, 0.2, { ...timber, solid: false }, { n: 6 });
    for (const i of [2, 4, 6]) m.bar(bow[i], [x, 11.6 + ((bow[i][2] + 0.7) * 10.4) / 17.4 - 0.3, bow[i][2] - 0.3], 0.1, deco(dark), 5);
  }
  beam(m, [6, 10.8, 8], [16.9, 14.2, 8.9], 0.34, 0.4, dark);
  beam(m, [6, 6.6, 8], [12.6, 12.6, 8.5], 0.26, 0.3, deco(dark));
  deck(m, 2.2, 16.8, 19.6, 26, 22, { coat: boards });

  // Down.
  back(m, r, [2, 21.5, 21.5], [-11.8, 16, 11.2], { big: [0.5, 0.85] });
  back(m, r, [-15.8, 14.4, 3.2], [-15.2, 7.9, -11.4], { big: [0.85, 0.95] });
  back(m, r, [-12.8, 7, -20.4], [-7, 0.9, -29.6], { big: [0.9, 0.9], skip: [0.4, 5.6] });
  head(m, [-12.8, 7, -20.4], [-7, 0.9, -29.6]);
  // Its chin is on a block, and the rest of it lies on the yards.
  m.box(-6.9, 0.02, -29.9, 3.2, 0.5, 1.1, { ...iron, cell: 99 }, 'b');
  for (const [x, Y, z, a] of [[-16, 14.8, 8, 0.5], [-14.7, 7.4, -16.1, -0.2]] as const) {
    round(m, x, Y, z, 0, 2.75, { n: 14, coat: boards, under: dark, rim: { ...pale }, ribs: 6, lip: 0.08, straight: true });
    beam(m, [x, Y - 0.5, z], [6, Y - 5, z], 0.3, 0.34, dark);
    tube(m, [[5.6, Y + 9, z], [x + Math.cos(a) * 2.7, Y, z - Math.sin(a) * 2.7]], 0.05, { tex: 'twist', tint: 0xd8c8a0, solid: false, uv: 0.4 }, { n: 4, caps: false });
  }
  for (const [a, e] of [[[6, 10.6, 20], [-3.4, 18.2, 16.8]], [[6, 7, -4], [-13.9, 10.9, -4.2]], [[6, 12.4, 8], [-7, 16.6, 13.6]]] as [P, P][]) beam(m, a, e, 0.3, 0.36, dark);
  // Its tail goes round the mast it comes from, and up it.
  const tail = Array.from({ length: 25 }, (_, i): P => {
    const t = i / 24,
      a = 2.6 + t * 2 * Math.PI * 1.75,
      q = 1.35 - 0.35 * t + 2.2 * Math.max(0, 0.16 - t) * 6 + 1.6 * Math.max(0, t - 0.86) * 7;
    return [6 + Math.cos(a) * q, 22.5 + t * 6.2, 20 - Math.sin(a) * q];
  });
  tube(m, tail, (t) => 0.42 * (1 - t) + 0.09, { ...green, cell: 99, solid: 'metal' }, { n: 8 });
  for (let i = 2; i < 23; i += 2) {
    const p = tail[i],
      [dx, dz] = [p[0] - 6, p[2] - 20],
      l = Math.hypot(dx, dz),
      s = 0.42 * (1 - i / 24) + 0.1;
    m.bar([p[0] + (dx / l) * s * 0.7, p[1], p[2] + (dz / l) * s * 0.7], [p[0] + (dx / l) * (s + 0.34), p[1] + 0.3, p[2] + (dz / l) * (s + 0.34)], 0.13, { ...pale, solid: false }, 4, 0.01);
  }
  const [t0, t1] = [tail[23], tail[24]],
    out: P = [t1[0] - t0[0], t1[1] - t0[1], t1[2] - t0[2]];
  for (const s of [-1, 1]) m.tri([t1[0] + out[0] * 1.8, t1[1] + 0.9, t1[2] + out[2] * 1.8], [t1[0], t1[1] + s * 0.7 - 0.1, t1[2]], [t1[0], t1[1], t1[2]], { ...pale, double: true, solid: false });

  // Past the top.
  flight(m, [9, 22, 25.6], [9, 28, 33.18], 2, boards, 'r');
  deck(m, -4, 33.2, 11, 35.9, 28, { coat: boards });
  deck(m, -19.9, 30.6, -10.4, 35.86, 28, { coat: boards });
  ring(r, -7.2, 34.4, 33.6);
  m.box(-7.2, 34.4, 33.6, 4, 0.3, 0.4, timber);
  for (const [a, e] of [[[6, 33, 32], [-5.3, 34.6, 33.6]], [[-16.7, 33, 35.6], [-9, 34.6, 33.6]]] as [P, P][]) tube(m, [a, e], 0.07, { tex: 'twist', tint: 0xd8c8a0, solid: false, uv: 0.4 }, { n: 5 });
  r.mark('spike', 17.6, 28, 31.4);
  k.nook(m, r, 5, 22, 24.6, 'rope', { yaw: 2.9 });
  k.nook(m, r, 12.2, 11.6, -5, 'slater', { yaw: 0.6 });
  rope(m, [[2.4, 22, 25.8], [4, 22, 25.8], [5.6, 22, 25.8], [7.4, 22, 25.8]], 0xe8c890);
  rope(m, [[19.4, 22, 17], [19.4, 22, 20], [19.4, 22, 23], [19.4, 22, 25.8]], 0xe8c890);
  rope(m, [[10.8, 11.6, -6.4], [10.8, 11.6, -4.5], [10.8, 11.6, -2.8], [10.8, 11.6, -1]], 0xe8c890);
  c.lamp(m, r, 11, 13.6, -0.95, { kind: 'wall', color: k.hue.glow, reach: 9, power: 1.3 });
  c.stain(m, 17.6, 28.02, 31.4, 2.6, 0x2a2624);
  deck(m, 14.4, 29.6, 19.6, 33.6, 28);
  r.mark('den', 0, 24, -6);
  r.mark('den', -10, 26, 20);
  m.lamp(15, 6, -30, k.hue.glow, 14, 1);
}
