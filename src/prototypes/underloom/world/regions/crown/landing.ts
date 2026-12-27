/**
 * The Eaves' landing in the Lightning Walk, as somebody built it in a storm. From below: two shores stand on the loom's ridge beam; on their heads lies a sole as thick as a
 * man; on that the mill's last gable. The tie that comes through the gable's lower mouth goes on over the sole, propped once more from the shore, and carries three bearers;
 * on those lie the boards. What stands on the landing stands on a bearer's end or in a plate; nothing goes through a board.
 */
import { BLUE, cloth, hemp, pale, under } from './stuff';
import { beam, b, c, dark as oak, deco, k, lead, mix, timber, tube, type Coat, type Kit, type Mason, type P } from './roof';
import { boards, outrigger, pocket, shore, socket, strap, type Dark } from '../../kits/joinery';
import { spline } from './turns';

/** The middle of its far edge, and which way one leaves it. */
const EDGE: P = [9.5, 26, -39.2],
  YAW = Math.atan2(-0.53, 0.848),
  WALL = -43.97;
const stone: Coat = { tex: 'gablestone', tint: 0xc0c0bc, solid: 'stone', cell: 3 },
  heavy: Coat = { ...oak, tint: 0xa09888 },
  /** Half boards out of the sheet of rained-on wood (look/recipes/crown.ts), without the joints between them. */
  planks = Array.from({ length: 8 }, (_, i) => [(i * 12 + (i % 2 ? 0 : 1.5)) / 96, (i * 12 + (i % 2 ? 10.5 : 12)) / 96] as const);

/** From the world's side: the ridge beam below, and what goes up from it to the gable. */
function stand(m: Mason) {
  const z = -43.45,
    head = 24.14;
  shore(m, [0, 0.5, z], [8.9, head, z], 0.86, heavy);
  shore(m, [2.65, 0.5, z + 0.02], [12.8, head, z + 0.02], 0.86, heavy);
  // One collar holds the two together.
  beam(m, [4.6, 14.4, z + 0.5], [9.4, 14.4, z + 0.5], 0.3, 0.6, { ...heavy, solid: false });
  for (const x of [5, 8.35]) strap(m, [x, 14.4, z + 0.65], [x + 0.4, 14.4, z + 0.65], [0, 0, 1], 0.3);
  // The sole, and what stands on it: the feet of the gable's walls, and between them the trimmer that shuts the floor.
  m.box(10.83, head, -43.59, 6.3, 0.8, 0.78, { ...heavy, cell: 2 });
  for (const x of [8.9, 13.1]) strap(m, [x, head + 0.7, -43.2], [x, head - 0.5, -43.2], [0, 0, 1], 0.14);
  m.box(8.65, head + 0.8, -43.71, 1.2, 1.05, 0.5, stone, 'b');
  m.box(8.65, head + 0.79, -43.6, 1.32, 0.3, 0.76, { ...stone, cell: 99 }, 'b');
  m.box(13.65, head + 0.8, -43.72, 0.62, 1.05, 0.5, stone, 'b');
  m.box(11.3, head + 0.8, -43.8, 4.1, 0.9, 0.3, { ...oak, solid: false }, 'b');
}

/**
 * Two pairs of bent trees, crossed at the top as such trees are, on a plate at each side; a ridge pole in the cross, two purlins, and over those a piece of that umbrella.
 * `light`: of withies, on a board, and with no wall behind them to go into.
 */
export function porch(m: Mason, r: Kit, id = 'kr-4', light = false) {
  const q = r.doors[id],
    f_ = light ? 0.6 : 1,
    wood: Coat = { ...timber, solid: 'wood', cell: 99 };
  m.at(q.at[0], q.at[1], q.at[2], q.yaw, () => {
    const X = 2.32,
      iron = !light,
      top = 0.24,
      frames = [0.42, 1.86];
    for (const s of [-1, 1]) {
      m.box(s * X, 0, 1.13, light ? 0.32 : 0.42, top, 2.1, { ...timber, foot: 0.45, cell: 1 }, 'b');
      if (iron) for (const z of [0.98, 2.1]) for (const e of [-1, 1]) strap(m, [s * X + e * 0.215, 0.01, z - 0.14], [s * X + e * 0.215, top - 0.02, z - 0.14], [e, 0, 0], 0.08);
      if (iron) for (const z of [0.98, 2.1]) strap(m, [s * X - 0.2, top, z - 0.14], [s * X + 0.2, top, z - 0.14], [0, 1, 0], 0.08);
      for (const z of frames) {
        socket(m, s * X, top - 0.02, z, 0.38 * (light ? 0.74 : 1), { ...timber, tint: 0x9a948a }, { h: 0.2, out: 0.03 });
        const over = z + s * 0.1;
        tube(m, spline([[s * X, top, z], [s * 2.44, 1.3, z], [s * 2.3, 2.5, z], [s * 1.72, 3.5, mix(z, over, 0.5)], [s * 0.85, 4.12, over], [-s * 0.24, 4.58, over]], 9), (t) => (0.215 - 0.075 * t) * f_, wood, { n: 6 });
      }
    }
    // They go into the wall at one end and out over the last pair at the other.
    m.bar([0, 4.72, 0.02], [0, 4.66, 2.36], 0.12 * f_, wood, 6, 0.1 * f_);
    for (const s of [-1, 1]) m.bar([s * 1.98, 3.6, 0.02], [s * 1.98, 3.54, 2.3], 0.1 * f_, wood, 6, 0.085 * f_);
    if (iron) pocket(m, 0, 4.72, 0.02, 0.24, 0.24, stone);
    if (iron) for (const s of [-1, 1]) pocket(m, s * 1.98, 3.6, 0.02, 0.2, 0.2, stone);
    for (const z of frames) {
      b.lashing(m, [0, 4.5, z], 0.36, 0.05, [0, 0, 1], { turns: 3, tint: 0xe8e0cc });
      for (const s of [-1, 1]) b.lashing(m, [s * 1.9, 3.46, z], 0.4, 0.04, [s * 0.5, -0.7, 0], { turns: 3, tint: 0xe8e0cc });
    }
    const [N, M] = [8, 4],
      f = (i: number, j: number): P => {
        const u = (i / N) * 2 - 1,
          v = j / M,
          a = Math.abs(u);
        return [u * 2.12, mix(5, 3.7, a) - 0.1 * Math.sin(a * Math.PI) * (0.5 + 0.5 * Math.sin(v * Math.PI)) - (a > 0.99 ? 0.1 : 0) - 0.05 * v, 0.06 + v * (2.2 + 0.12 * Math.cos(u * 9))];
      };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) m.quad(f(i, j + 1), f(i + 1, j + 1), f(i + 1, j), f(i, j), { ...cloth, tint: i >> 1 & 1 ? 0x6fb0ff : BLUE, glow: 0.2 });
    tube(m, Array.from({ length: N + 1 }, (_, i) => f(i, M)), 0.045, hemp, { n: 4 });
    m.zone('shelter', 0, 0, 1.2, q.wide + 1, 4, 2.4);
    c.lamp(m, r, 1.72, 3.42, 1.86, { drop: 0.55, color: k.hue.glow, reach: 8, power: 1.2 });
  });
}

/** Where the wall comes down on the boards: lead dressed over the joint, a board over the edge of the slates, and in the mouth a sill that has been walked hollow. */
function joint(m: Mason) {
  const sheet: Coat = { ...lead, tint: 0xb4bcc4, solid: false, cell: 99 };
  for (const [x0, x1] of [[8.1, 9.28], [13.34, 13.92]]) {
    m.quad([x0, 26.012, WALL + 0.24], [x1, 26.012, WALL + 0.24], [x1, 26.05, WALL + 0.05], [x0, 26.05, WALL + 0.05], sheet, undefined, { tint: [0x8c949c, 0x8c949c, 0xc4ccd4, 0xc4ccd4] });
    m.quad([x0, 26.05, WALL + 0.05], [x1, 26.05, WALL + 0.05], [x1, 26.22, WALL + 0.01], [x0, 26.22, WALL + 0.01], { ...sheet, tint: 0xe4ecf4, glow: 0.08 });
  }
  // The slates' edge towards the mouth.
  m.box(13.62, 26.02, WALL + 0.04, 0.2, 9.9, 0.08, { ...timber, solid: false, cell: 99 }, 'b');
  const n = 6,
    y = (i: number) => 26.03 - 0.022 * Math.sin((i / n) * Math.PI);
  for (let i = 0; i < n; i++) {
    const [p, q] = [mix(9.32, 13.28, i / n), mix(9.32, 13.28, (i + 1) / n)],
      t = (j: number) => (Math.sin((j / n) * Math.PI) > 0.6 ? 0xd8c4a4 : 0x8a8078);
    m.quad([p, y(i), WALL + 0.44], [q, y(i + 1), WALL + 0.44], [q, y(i + 1), WALL], [p, y(i), WALL], { ...timber, solid: false, cell: 99 }, [[0.02, p / 3], [0.02, q / 3], [0.22, q / 3], [0.22, p / 3]], { tint: [t(i), t(i + 1), t(i + 1), t(i)] });
    m.quad([p, 25.9, WALL + 0.45], [q, 25.9, WALL + 0.45], [q, y(i + 1), WALL + 0.44], [p, y(i), WALL + 0.44], { ...timber, tint: 0x6c645c, solid: false, cell: 99 });
  }
}

export function landing(m: Mason, r: Kit) {
  stand(m);
  porch(m, r);
  joint(m);
  m.at(...EDGE, YAW, () => {
    // The tie: from the wall to a little past the edge, sawn off square; and one prop to it from the shore.
    beam(m, [0, -0.73, -5.55], [0, -0.73, 0.55], 0.7, 0.66, { ...heavy, cell: 2 });
    m.box(0, -1.02, 0.556, 0.62, 0.58, 0.02, deco({ ...pale, tint: 0xb8a890 }), 'b');
    const outline: [number, number][] = [[-3.19, -3.6], [1.22, -6.35], [2.3, -4.62], [1.6, 0], [-1.6, 0]],
      bearers: [z: number, x0: number, x1: number][] = [[-0.5, -2.02, 1.88], [-2.35, -2.86, 2.16], [-4.2, -2.1, 2.44]];
    for (const [z, x0, x1] of bearers) {
      beam(m, [x0, -0.27, z], [x1, -0.27, z], 0.3, 0.26, { ...heavy, solid: false, cell: 2 });
      // Spiked down where they cross.
      for (const s of [-1, 1]) strap(m, [s * 0.355, -0.38, z], [s * 0.355, -0.92, z], [s, 0, 0], 0.1);
    }
    const foot = (x: number, z: number, r_ = 0.45, k_ = 0.6): Dark => ({ at: [x, z], r: r_, k: k_ }),
      // The porch's two plates and the wall, seen from here.
      from = (x: number, z: number): [number, number] => [(x - EDGE[0]) * 0.848 + (z - EDGE[2]) * 0.53, -(x - EDGE[0]) * 0.53 + (z - EDGE[2]) * 0.848],
      red = [0xb04a30, 0x9c3c2a, 0xb85034, 0xa8432c];
    boards(m, outline, 0, {
      coat: { ...timber, tint: 0xf4f2ec, solid: 'wood' },
      planks,
      size: 3,
      wide: 0.36,
      gap: 0.016,
      under: { ...under, tint: 0x9a9690 },
      ragged: 0.045,
      darks: [
        { at: from(8.7, -43.94), to: from(13.9, -43.94), r: 0.9, k: 0.55 },
        { at: from(8.98, -43.9), to: from(8.98, -41.8), r: 0.55, k: 0.6 },
        { at: from(13.62, -43.9), to: from(13.62, -41.8), r: 0.55, k: 0.6 },
        { at: [-1.55, -0.14], to: [-0.95, -0.14], r: 0.35, k: 0.5 },
        { at: [1.55, -0.14], to: [0.95, -0.14], r: 0.35, k: 0.5 },
        { ...foot(...from(12.4, -42.4), 1.1, 0.5) },
      ],
      worn: { line: [from(11.4, -44), from(11.1, -42.4), [0.1, -1.6], [0, 0.1]], r: 1.1, tint: 0xffdcae },
      dipped: { from: -0.74, coat: pale, tint: (i) => (i % 2 ? [0xe0d6bc, 0xd2c8b0, 0xe6dcc4][(i >> 1) % 3] : red[(i >> 1) % 4]) },
    });
    // On the bearers' ends: the rail in the east, where nobody has to get off, and at the edge a tall one on both sides.
    const wood: Coat = { ...timber, tint: 0x9c948a },
      posts: [x: number, z: number, h: number, cap?: number][] = [[2.44, -4.2, 1], [2.16, -2.35, 1], [1.88, -0.5, 1.6, 0xb0442c], [-2.02, -0.5, 1.6, 0xb0442c]];
    for (const [x, z, h, cap] of posts) outrigger(m, x, 0, z, h, 0.15, wood, [Math.sign(x), 0], { down: 0.5, cap });
    const cord = (a: P, e: P, drop: number) => tube(m, Array.from({ length: 6 }, (_, i): P => [mix(a[0], e[0], i / 5), mix(a[1], e[1], i / 5) - drop * Math.sin((i / 5) * Math.PI), mix(a[2], e[2], i / 5)]), 0.045, hemp, { n: 5 });
    cord([2.44, 0.84, -4.2], [2.16, 0.84, -2.35], 0.16);
    cord([2.16, 0.84, -2.35], [1.88, 0.9, -0.5], 0.16);
    const [px, pz] = from(13.66, -42.1);
    cord([px, 1.1, pz], [2.44, 0.84, -4.2], 0.1);
    for (const [x, z] of posts) b.lashing(m, [x, x === posts[0][0] || x === posts[1][0] ? 0.84 : 0.9, z], 0.17, 0.026, [0, 1, 0], { turns: 4 });
    // A kerb on both sides leaves open what one jumps through; a rope comes down to its end.
    for (const s of [-1, 1]) {
      m.box(s * 1.32, 0, -0.14, 0.68, 0.17, 0.22, { ...wood, cell: 99, foot: 0.4 }, 'b');
      m.box(s * 0.94, 0, -0.14, 0.12, 0.14, 0.2, deco({ ...pale, tint: 0xb0442c, glow: 0.12 }), 'b');
      strap(m, [s * 1.45, 0.17, -0.26], [s * 1.45, 0.17, -0.02], [0, 1, 0], 0.08);
      cord([s < 0 ? -2.02 : 1.88, 1.3, -0.5], [s * 1.2, 0.2, -0.14], 0.12);
      b.lashing(m, [s < 0 ? -2.02 : 1.88, 1.2, -0.5], 0.17, 0.026, [0, 1, 0], { turns: 4 });
      b.lashing(m, [s * 1.2, 0.09, -0.14], 0.24, 0.026, [1, 0, 0], { turns: 3 });
    }
  });
  // The prop: from the eastern shore out to the tie, two thirds of the way.
  const up: P = [10.35, 24.95, -40.55],
    low: P = [11.25, 19.8, -43.3];
  beam(m, low, up, 0.5, 0.54, { ...heavy, solid: false });
  m.box(11.2, 19.1, -43.05, 0.9, 0.55, 0.5, { ...heavy, solid: false, cell: 99 });
}
