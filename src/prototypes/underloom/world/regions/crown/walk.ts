/**
 * The Lightning Walk: a row of masts in the wind, and an umbrella. It is as wide as a barn and as blue as anything, it came from below in some storm or other, and
 * it stuck on the fourth mast, which went through it. Its handle has hold of the boards. Everybody who comes in by either door sees where they are going.
 *
 *   north    two landings: the Eaves' (26) and the Post's (30), from which one can drop to the other
 *   east     out, wind behind: a gangway hung in lengths from yard to yard, 23.6 down to 21.6, with a length gone out of it each time
 *   middle   a round floor about the fourth mast, under the umbrella
 *   west     back, wind in the face: half a round stage in the lee of every mast; and up a bent gangway to the Post
 *   south    a path that goes round one mast on the left and the next on the right; a gap; and an iron hoop as tall as a person, with an iron bird on it
 */
import { b, beam, bears, c, copper, dark, deco, iron, k, masts, mix, ring, timber, tube, type Coat, type Kit, type Mason, type P } from './roof';
import { boards, socket } from '../../kits/joinery';
import { landing, porch } from './landing';
import { cloth, hemp, pale, silver, STAVES, under } from './stuff';
import { gang, rope, slung, spline, wheel } from './turns';

const Q = Math.PI / 180,
  /** How far east of the last mast the hoop stands, so as to be seen past it. */
  VX = 1.95,
  steel: Coat = { ...iron, tint: 0xb8c0cc, solid: false, cell: 99 };

/** Stuck on the fourth mast. Eight widths; one is gone, and one has come off its rib and flies. */
function umbrella(m: Mason) {
  const R = 11.4,
    H = 5.2,
    // Leaning towards whoever comes in from the north, and a little to the east.
    n = [0.12, 0.95, -0.29],
    apex: P = [1.1, 34, -0.6],
    ex = [0.993, -0.125, 0],
    ez = [-0.036, -0.288, -0.957],
    at = (a: number, d: number, up: number): P => {
      const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
      return [0, 1, 2].map((i) => apex[i] + ex[i] * x + ez[i] * z + n[i] * up) as P;
    },
    top = (v: number) => -H * v ** 1.9,
    skin = (g: number, u: number, v: number): P => {
      const full = Math.sin(u * Math.PI);
      return at((g + u) * 45 * Q, R * v * (1 - 0.13 * full * v * v), top(v) - 0.35 * full * v + 0.5 * full * Math.sin(v * Math.PI));
    },
    N = 4,
    M = 6;
  for (let g = 0; g < 8; g++) {
    if (g === 5) continue;
    const tint = g % 2 ? 0x2468ff : 0x86c4ff;
    for (let i = 0; i < N; i++)
      for (let j = g === 2 ? 1 : 0; j < M; j++) {
        const [u0, u1, v0, v1] = [i / N, (i + 1) / N, j / M, (j + 1) / M];
        m.quad(skin(g, u0, v1), skin(g, u1, v1), skin(g, u1, v0), skin(g, u0, v0), { ...cloth, tint, glow: 0.72, solid: 'cloth' });
      }
    // Its hem.
    tube(m, Array.from({ length: N + 1 }, (_, i) => skin(g, i / N, 1)), 0.08, { ...hemp, tint: 0xeef2ff }, { n: 4, caps: false });
  }
  for (let g = 0; g < 8; g++) {
    const rib = Array.from({ length: M + 1 }, (_, j) => at(g * 45 * Q, R * (j / M) * 1.02, top(j / M) - 0.12));
    tube(m, rib, (t) => 0.13 - 0.06 * t, steel, { n: 5 });
    m.bar(rib[M], at(g * 45 * Q, R * 1.08, top(1) - 0.5), 0.17, { ...steel, tint: 0xf0d890 }, 6, 0.06);
    // The stretchers, from the collar on its stick.
    m.bar(at(0, 0, -6.2), rib[3], 0.07, steel, 4);
  }
  // The width that has come loose, down wind.
  const loose = (u: number, v: number): P => {
    const a = at((5 + u * (1 - v * 0.55)) * 45 * Q, R * 0.98, top(1));
    return [a[0] - 1.2 * v, a[1] - 0.8 * v + 1.1 * Math.sin(v * 7 + u * 2) * v, a[2] + 8.4 * v];
  };
  for (let j = 0; j < 7; j++) for (let i = 0; i < 2; i++) m.quad(loose(i / 2, (j + 1) / 7), loose((i + 1) / 2, (j + 1) / 7), loose((i + 1) / 2, j / 7), loose(i / 2, j / 7), { ...cloth, tint: 0x3a86ff, glow: 0.72 });
  // Its stick, beside the mast, and the crook at the end of that, round the edge of the floor.
  const [s0, s1]: P[] = [at(0, 0, 1.4), at(0, 0, -9)],
    foot: P = [-0.7, 21.9, 5.2];
  m.bar(at(0, 0, 0.3), s0, 0.16, { ...steel, tint: 0xf0d890 }, 6, 0.03);
  m.bar(s0, s1, 0.2, steel, 7);
  m.bar(at(0, 0, -5.8), at(0, 0, -6.6), 0.36, { ...steel, tint: 0xf0d890 }, 8);
  const crook = spline([s1, [mix(s1[0], foot[0], 0.5), 23.4, mix(s1[2], foot[2], 0.5)], [foot[0], 20.9, 6.3], [foot[0], 19.7, 7.7], [foot[0], 20.3, 9], [foot[0], 21.7, 9.1]], 14);
  tube(m, crook, 0.34, { tex: 'limewood', tint: 0xf0b468, solid: 'wood', cell: 99 }, { n: 8 });
  // Where it went through the boards somebody has sawn the hole square and framed it.
  const i = crook.findIndex((p) => p[1] < 21.6),
    [a, e] = [crook[i - 1], crook[i]],
    t = (a[1] - 21.6) / (a[1] - e[1]);
  socket(m, mix(a[0], e[0], t), 21.6, mix(a[2], e[2], t), 0.98, { ...timber, tint: 0xa89c8c }, { h: 0.2, out: 0.17 });
}

/** A patch of the lost umbrella, caught and laced over the last yard.
 * The hoop stays outside it. The open side faces the return boards. */
function lee(m: Mason, r: Kit) {
  const oak = { ...dark, tint: 0x78665e }, canvas = { ...cloth, solid: 'cloth' as const };
  const clothAt = (u: number, v: number): P => [
    -2.87 + 3.84 * u, 27.65 + 1.23 * u - Math.sin(u * Math.PI) * (0.54 + 0.2 * Math.cos(v * 12)) - 0.38 * v, 34.55 + v * 4.22,
  ];
  for (const u of [0, 1]) {
    const a = clothAt(u, 0), b = clothAt(u, 1);
    beam(m, a, b, 0.2, 0.17, oak);
    for (const v of [0.07, 0.92]) {
      const head = clothAt(u, v), foot: P = [head[0] + (u ? 0 : 0.57), 24.46, head[2] + (0.5 - v) * 0.7];
      beam(m, foot, head, 0.16, 0.14, oak);
      beam(m, [foot[0], 26.4, foot[2]], clothAt(u, 0.47), 0.1, 0.14, oak);
    }
  }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 10; j++) {
    const u = i / 8, v = j / 10;
    m.quad(clothAt(u, v), clothAt(u, v + 0.1), clothAt(u + 0.125, v + 0.1), clothAt(u + 0.125, v),
      { ...canvas, tint: j === 2 || j === 8 ? 0xa1c0cc : j % 3 ? 0x2454a3 : 0x306bb8 });
  }
  for (const v of [0, 0.3, 0.8, 1]) tube(m, Array.from({ length: 9 }, (_, i) => clothAt(i / 8, v)), 0.055, hemp, { n: 5 });
  // The back takes the wind. Leave a gap to see the valley over a seated head.
  for (let i = 0; i < 7; i++) {
    const y = 24.7 + i * 0.204;
    beam(m, [-2.43, y, 38.12], [1.05, y, 38.12], 0.14, 0.193, i % 3 ? oak : under);
  }
  for (const x of [-1.98, -0.64]) m.box(x, 24.58, 37.69, 0.19, 0.39, 0.51, oak);
  m.box(-1.31, 24.96, 37.69, 1.8, 0.12, 0.58, silver);
  c.lamp(m, r, -2.43, 27.36, 37.95, { drop: 0.56, color: k.hue.glow, reach: 7, power: 1.9 });
  m.zone('shelter', -0.86, 24.49, 36.54, 3.44, 2.95, 3.84);
}

/** Five brass nails just short of the split, then the burnt end of the walk. */
function breakEnd(m: Mason, a: P, b: P, w: number) {
  const d = Math.hypot(a[0] - b[0], a[2] - b[2]);
  const at = (u: number, v: number): P => [a[0] + ((b[0] - a[0]) * v - (b[2] - a[2]) * u) / d,
    a[1] + 0.046 + (b[1] - a[1]) * v / d, a[2] + ((b[2] - a[2]) * v + (b[0] - a[0]) * u) / d];
  for (let i = -2; i <= 2; i++) {
    const x = i * w / 5;
    beam(m, at(x - 0.13, 0.11), at(x + 0.13, 0.11), 0.22, 0.04, deco({ ...pale, tint: i % 2 ? 0x501e19 : 0xe05036 }));
    const p = at(x, 0.35);
    m.bar([p[0], p[1] - 0.09, p[2]], p, 0.066, deco({ ...copper, tint: 0xffbd76, glow: 0.18 }), 6);
  }
}

/** The spur's end. */
function vane(m: Mason, r: Kit) {
  wheel(m, 0.4, 24.6, 36.3, 3.7, { mast: 0.46, at: [0, 36], arms: [0, 60, 120, 180, 240, 300].map((a) => a * Q) });
  r.mark('vane', VX, 24.7, 36.4);
  const [y, z, R] = [26.3, 36.4, 1.55],
    hoop = Array.from({ length: 21 }, (_, i): P => [VX + Math.cos((i / 20) * 2 * Math.PI) * R, y + Math.sin((i / 20) * 2 * Math.PI) * R, z]);
  tube(m, hoop, 0.11, { ...copper, tint: 0xffa860, solid: false, cell: 99, glow: 0.2 }, { n: 6 });
  for (const [t, s] of [['N', 90], ['E', 0], ['W', 180]] as const) m.bar([VX + Math.cos(s * Q) * R, y + Math.sin(s * Q) * R, z], [VX + Math.cos(s * Q) * (R + 0.5), y + Math.sin(s * Q) * (R + (t === 'N' ? 0.9 : 0.5)), z], 0.06, steel, 5);
  // The bird, beak to the wind.
  const Y = y + R + 1.05,
    ink: Coat = { ...iron, tint: 0x525a68, solid: false, cell: 99 };
  tube(m, spline([[VX, Y + 0.5, z - 1.05], [VX, Y + 0.44, z - 0.7], [VX, Y + 0.05, z - 0.1], [VX, Y + 0.05, z + 0.5], [VX, Y + 0.35, z + 1.2]], 9), (t) => 0.06 + 0.24 * Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 0.8, ink, { n: 7 });
  for (const s of [-1, 1]) {
    m.tri([VX + s * 0.1, Y + 0.2, z - 0.3], [VX + s * 1.25, Y + 0.95, z + 0.5], [VX + s * 0.1, Y + 0.12, z + 0.5], { ...ink, double: true });
    m.tri([VX, Y + 0.3, z + 1], [VX + s * 0.36, Y + 0.6, z + 1.7], [VX, Y + 0.44, z + 1.5], { ...ink, double: true });
  }
}

/** 28 x 36 x 88. */
export function walk(m: Mason, r: Kit) {
  masts(m, r);
  // Diagonal stays at the foot of the seven masts. The landings bite
  // into the first one, the continuous ridge and its knees take the rest.
  beam(m, [0, 0.35, -41.9], [0, 0.35, 37.6], 1.55, 0.92, dark);
  for (let z = -36; z <= 36; z += 12) for (const s of [-1, 1]) {
    if (z === 36 && s > 0) continue;
    beam(m, [0, 0.56, z + 4.66 * s], [0, 4.7, z], 0.38, 0.42, dark);
  }
  umbrella(m);
  porch(m, r, 'kr-5', true);
  // The landings, one over the other. What the lower stands on is in landing.ts.
  landing(m, r);
  const half = (d: number) => Math.sqrt(5.2 ** 2 - d ** 2);
  m.at(-1.7, 30, -43.92, 0, () => {
    boards(m, Array.from({ length: 13 }, (_, i) => [-Math.cos((i / 12) * Math.PI) * 5.2, Math.sin((i / 12) * Math.PI) * 5.2]), 0, {
      coat: { ...silver, tint: 0x958b89 }, planks: STAVES, size: 2.95, under, wide: 0.5, thick: 0.11, gap: 0.022, ragged: 0.08,
      darks: [-1, 1].map((s) => ({ at: [s * 2.35, 0.2] as [number, number], to: [s * 2.35, 2.4] as [number, number], r: 0.6, k: 0.5 })),
      worn: { line: [[0, 0], [0.6, 1.6], [3.4, 2.2]], r: 1, tint: 0xdfbd98 },
    });
    for (const d of [0.35, 1.72, 3.92]) beam(m, [-half(d) + 0.2, -0.24, d], [half(d) - 0.2, -0.24, d], 0.24, 0.26, { ...dark, solid: false, cell: 99 });
  });
  // A tongue of boards from the higher: off its end one is on the lower.
  slung(m, [0.3, 35.6, -36.2], gang(m, [[2.6, 29.97, -41.8], [5, 29.7, -41.7], [7.6, 29, -41.7]], [2.6, 2, 1.7], { n: 5 }), 4);
  // One tree carries the higher, from the ridge beam up, with an arm to each side and one out.
  const tree: Coat = { ...dark, tint: 0x9a9284, solid: false, cell: 5 };
  m.bar([-1.7, 0, -43.5], [-1.7, 29.6, -43.5], 0.34, tree, 8, 0.28);
  socket(m, -1.7, 0, -43.36, 0.62, tree, { h: 0.45 });
  m.bar([-1.7, 24.3, -43.5], [-1.7, 24.75, -43.5], 0.36, { ...iron, solid: false, cell: 99 }, 8);
  for (const [x, z] of [[-4.7, -42.2], [1.3, -42.2], [-1.7, -40]]) beam(m, [mix(-1.7, x, 0.05), 24.5, mix(-43.5, z, 0.05)], [x, 29.62, z], 0.32, 0.36, tree);
  ring(r, 8, 32.6, -33);
  tube(m, spline([[0, 31.6, -36], [2.6, 33.2, -35], [5.6, 33.9, -33.8], [8, 33.3, -33]], 7), (t) => 0.24 - 0.1 * t, { ...timber, solid: 'wood', cell: 99 }, { n: 6 });
  b.cable(m, [0, 35.7, -36], [6, 34, -33.7], { r: 0.05, sag: 0.05, bare: 'ab', hold: false, coat: bears.rope });

  // Out: hung in lengths, each with its ends in the air.
  const hang = (pts: P[], w: number[], mast: number) => {
    const g = gang(m, pts, w, { rail: 'l', n: 7, tint: 0xd8d4c8 }),
      { line } = g;
    for (const i of [1, 6]) slung(m, [0.4, line[i][1] + 9 + i / 3, mast], g, i);
    breakEnd(m, line[7], line[6], 1.8);
    breakEnd(m, line[0], line[1], 1.8);
    // The last board at each end hangs by one nail.
    for (const [i, s] of [[0, -1], [7, 1]]) beam(m, [line[i][0] - 0.6, line[i][1] - 0.1, line[i][2] + s * 0.2], [line[i][0] + 0.5, line[i][1] - 0.75, line[i][2] + s * 0.55], 0.4, 0.09, { ...pale, solid: false, cell: 99 });
  };
  hang([[5.4, 24, -27.6], [4.8, 23.6, -24], [4.7, 23.1, -19.6]], [2.2, 4.8, 1.8], -24);
  hang([[4.8, 22.8, -16.2], [4.7, 22.6, -12], [4.5, 22.2, -7.6]], [1.8, 4.6, 1.8], -12);
  // The turn, dry in the middle and wet all round.
  wheel(m, 0, 21.6, 0, 6.4, { yaw: 0.35, arms: [15, 60, 105, 150, 195, 240, 285, 330].map((a) => a * Q) });
  // Its rope is open where the gangway lands one.
  for (const [a0, n] of [[-60, 7], [66, 2]]) rope(m, Array.from({ length: n }, (_, i): P => [Math.cos((a0 + i * 14) * Q) * 6.2, 21.6, -Math.sin((a0 + i * 14) * Q) * 6.2]), 0xd8d4c8);
  // Back: in the lee.
  for (const [z, y, R] of [[-24, 23.6, 5.3], [-12, 22.6, 4.9]]) {
    wheel(m, 0, y, z, R, { from: 74 * Q, to: 286 * Q, yaw: z < -20 ? 0.2 : -0.25, arms: [84, 132, 180, 228, 276].map((a) => a * Q) });
  }
  const up = gang(m, [[-3.4, 23.64, -26.6], [-5.8, 25, -30.4], [-5.9, 27.6, -35.4], [-3.96, 29.97, -39.3]], [2.8, 2, 2, 2.5], { rail: 'l', n: 12, tint: 0xd8d4c8 });
  slung(m, [-0.4, 35.6, -36], up, 8);
  slung(m, [-0.4, 33.6, -36], up, 5);
  // South: round one, round the other.
  const path = gang(m, [[1.4, 21.56, 6], [2.9, 20.95, 9.2], [2.5, 20.6, 12.4], [0.2, 21.1, 16.4], [-2, 22.6, 19.6], [-2.5, 23.6, 22.8], [-1.2, 24.5, 25.8]], [2.4, 2, 2.6, 1.8, 1.8, 2.8, 1.4], { rail: 'r', n: 18, tint: 0xd8d4c8 });
  for (const [i, z] of [[5, 12], [8, 12], [12, 24], [15, 24]]) slung(m, [0, path.line[i][1] + 8, z], path, i);
  breakEnd(m, path.line[18], path.line[17], 1.42);
  vane(m, r);
  lee(m, r);
  // And home from there, for whoever got over: the wind lets nobody jump back. A line of boards with its end in the air, too high to be a way out.
  const home = gang(m, [[-2.6, 24.56, 34.8], [-6.2, 24.5, 30], [-6.8, 24.3, 21], [-5.4, 24.1, 14], [-1.6, 23.9, 10.6]], [2, 1.5, 1.3, 1.4, 1.7], { rail: 'l', n: 16, tint: 0xd8d4c8 });
  for (const [i, z] of [[4, 24], [8, 24], [11, 12], [15, 12]]) slung(m, [0, home.line[i][1] + 7, z], home, i);

  k.nook(m, r, -4.6, 21.6, 1.8, 'rope', { yaw: 0.6 });
  k.nook(m, r, 12.6, 26, -42.4, 'slater', { yaw: 3.6 });
  // Washing, from when somebody was here long enough to have some.
  b.cable(m, [-1, 26.6, -23.6], [-1, 25.8, -12.4], { r: 0.03, sag: 0.5, bare: 'ab', hold: false, coat: bears.rope });
  for (let i = 0; i < 6; i++) {
    const z = -21.6 + i * 1.2;
    m.quad([-1, 25.72, z], [-1, 25.72, z + 0.8], [-1.5, 24.8 - (i % 3) * 0.16, z + 0.9], [-1.5, 24.8 - (i % 3) * 0.16, z + 0.1], deco({ tex: 'stormcloth', tint: [0xe8dcc0, 0xb0a898, 0xd8d0c0][i % 3], cell: 99, double: true }));
  }
  r.mark('den', 0, 28, -18);
  r.mark('den', 0, 26, 18);
  r.mark('kite', 0, 30, 6);
}
