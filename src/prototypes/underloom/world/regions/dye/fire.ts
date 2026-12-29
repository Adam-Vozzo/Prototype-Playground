/** The 'Prentice's Room: brick, whitewashed by somebody who has no colour and has had to do without. The two rooms of the fire are in flame.ts. */
import type { Shape } from '../../types';
import { stone } from './bones';
import { boiler, steamlift } from './flame';
import { limb, skin, smooth } from './skin';
import { blend, steam, type Tone } from './steam';
import { prenticeDress } from './dress';
import { beam, boards, d, deco, flight, portal, roof, shelf, shell, slab, spar, steamMain, tap, shade, type Mason, type Coat, type P } from './cellar';

/** Fifteen little aprons, two by the buckets and the clean one upstairs.
 * Then the one too big to put away, pinned to the stair. */
function laundry(m: Mason) {
  const linen = deco({ tex: 'rag', double: true, uv: 1.8 });
  const tape = deco({ tex: 'rag', tint: 0xffd89a, glow: 0.72 });
  const peg = deco({ tex: 'plank', tint: 0x864933, glow: 0.56 });
  const little = (x: number, y: number, z: number, scale: number, ink: number) => {
    const point = (u: number, v: number): P => [x + scale * u, y - scale * v, z + scale * (0.06 + 0.08 * v)];
    skin(m, [[0.81, 1.8], [0.59, 0.95], [0.35, 0.63], [0.32, 0.32]].map(([w, v]) =>
      [-1, -0.54, 0, 0.46, 1].map(s => point(s * w, v + 0.06 * Math.cos(3 * s + x)))), linen,
      ([, h]) => [blend(0xffefd8, ink, smooth(y - scale, y - scale * 1.67, h)), 0.58]);
    for (const side of [-1, 1]) m.bar(point(0.28 * side, 0.4), point(0, -0.06), 0.046 * scale, tape, 5);
    m.box(x, y - 0.12, z + 0.052, 0.056, 0.22, 0.096, peg);
  };
  m.at(9.36, 0, 5.4, -Math.PI / 2, () => {
    m.bar([-3.2, 2.7, 0.08], [3.2, 2.7, 0.08], 0.04, peg, 6);
    for (const x of [-3.08, 3.08]) m.bar([x, 2.7, -0.1], [x, 2.7, 0.12], 0.062, peg, 6);
    for (let i = 0; i < 15; i++) little(-3 + i * 0.43, 2.7, 0.08, 0.224 + 0.011 * (i % 3), 0xd6b4a6);
  });
  m.at(-9.36, 0, 0, Math.PI / 2, () => {
    for (const [x, h] of [[-7.6, 3.4], [-5.2, 3.4], [3.55, 8.44]]) {
      m.bar([x, h, -0.08], [x, h, 0.48], 0.082, peg, 7);
      little(x, h, 0.32, 1.12, h > 4 ? 0xfff9dc : 0xe3ae85);
    }
  });

  // The bib and pocket share the same creases, opening out below the ties.
  m.at(-5.81, 0, -0.25, Math.PI / 2, () => {
    const put = (u: number, v: number, push = 0): P => {
      const k = smooth(3.1, 0.5, v), fold = Math.sin(u * 12 + v * 0.83) + 0.4 * Math.sin(23 * u - v);
      return [u * (1 + 1.11 * k + 0.63 * Math.exp(-(((v - 2.9) * 2.2) ** 2))) + 0.18 * Math.sin(v),
        v + u * 0.13 + 0.078 * fold * k - (1 - u * u) * 0.19,
        0.072 + (0.052 + 0.091 * k) * fold + 0.15 * k + push];
    };
    const edge = (pts: P[], width: number) => limb(m, pts, () => width, tape, () => [0xffdb9c, 0.86], { n: 5, fine: 1 });
    const sheet = Array.from({ length: 43 }, (_, j) => Array.from({ length: 57 }, (_, i) => put(i / 28 - 1, 0.6 + 4.03 * j / 42)));
    skin(m, sheet, linen, ([x, y], n) => {
      const tide = y + 0.23 * Math.cos(x * 5 + y) + 0.24 * Math.sin(8 * x);
      const stain = blend(0xb51339, 0xff5833, smooth(0.9, 1.62, tide));
      return [shade(blend(stain, 0xffe0a8, smooth(3.26, 4.25, tide)), 0.89 + n[0] * 0.24), 0.9];
    });
    for (const j of [0, 2, 24, 42]) edge(sheet[j], j === 24 ? 0.103 : 0.036);
    m.bar([0, 5.52, -0.47], [0, 5.52, 0.31], 0.11, peg, 9);
    for (const sign of [-1, 1]) {
      edge(sheet.map(row => row[sign < 0 ? 0 : 56]), 0.032);
      edge([put(sign * 0.88, 4.63), [sign * 0.69, 5, 0.12], [sign * 0.09, 5.61, 0.13], [0, 5.65, 0.13]], 0.074);
      const [x, y, z] = put(sign * 0.88, 4.57);
      m.bar([x, y, z], [x, y, z + 0.084], 0.108, deco({ tint: 0xb5582e, glow: 0.71 }), 12);
    }
    const pouch = Array.from({ length: 11 }, (_, j) => Array.from({ length: 25 }, (_, i) => {
      const s = i / 12 - 1, t = j / 10;
      return put(0.42 * s + 0.11, 1.44 + 0.8 * t + 0.18 * s ** 2, 0.066 + 0.19 * t * (1 - s * s));
    }));
    skin(m, pouch, linen, (_, n) => [shade(0xba2538, 1 + n[0] * 0.22), 0.96]);
    for (const j of [0, 10]) edge(pouch[j], 0.037);
    for (const sign of [-1, 1]) edge(pouch.map(row => row[sign < 0 ? 0 : 24]), 0.03);
    for (const i of [-1, 0, 1]) {
      const [x, y, z] = put(0.13 * i, 2.23, 0.12);
      const top: P = [x + i * 0.28, y + 1.24 - 0.18 * i, z + 0.13];
      m.bar([x, y - 0.18, z], top, 0.048, peg, 7);
      m.bar(top, [top[0] + i * 0.07, top[1] + 0.32, top[2]], 0.11, deco({ tint: 0x592432, glow: 0.7 }), 7, 0.054);
    }
  });
  m.lamp(-4.25, 2.14, -0.77, 0xff603d, 10.6, 6.6);
  m.lamp(-7.45, 7.3, -0.4, 0xa84fff, 7, 4.6);
  // Matching thread at both ends of the stair. The sleeve turns over
  // the handrail and rises towards the violet light on the landing.
  const wrap = deco({ tex: 'rag', tint: 0x9763af, glow: 0.77 });
  for (const t of [0.075, 0.92]) {
    const post = (k: number): P => [-6.22, 1 + k * 6, -9 + k * 6.6];
    for (const step of [-0.022, 0, 0.022]) m.bar(post(t + step - 0.008), post(t + step + 0.008), 0.12, wrap, 9);
  }
}

/* ---------- The 'Prentice's Room ---------- */
const prentice: Shape = (m, r) => {
  // One coat of it on everything that would hold still: the vault, the stair, the pipe.
  const wall: Coat = { tex: 'plain', solid: 'stone', tint: 0xe4ceac, glow: 0.35, cell: 4, foot: 0.3 },
    wash: Coat = { ...slab, tint: 0xfff4e2, glow: 0.35, cell: 3 };
  shell(m, r, { wall, half: { ...wall, tint: 0xf0dcc4 }, spring: 7, floor: { ...boards, tint: 0xffc69a, glow: 0.28 } });
  roof(m, r, 7, { coat: { tex: 'plain', solid: false, cell: 99 }, paint: (x, y, z) => ({ tint: blend(0xd8c4a4, 0xf6e4c6, 0.5 + 0.5 * Math.sin(x * 1.7 + z * 1.3 + y)), glow: 0.5 }) });
  // Brushed on, as high as a broom goes and then higher, and along the floor it ran out.
  const wash0: Tone = (x, y, z) => blend(blend(0xa87058, 0xefad8e, smooth(0.1, 1.5 + 0.7 * Math.sin(x + z), y)), 0xfaeace, smooth(1, 8, y) * 0.6 + 0.14 * Math.sin(x * 2.1 + z * 1.7 + y * 0.9));
  for (const s of ['n', 's', 'e', 'w'] as const) {
    steam(m, r, s, wash0, { y0: 0.02, y1: 1.2, w: 2.4, h: 0.6, glow: 0.5, on: { ...stone, solid: false, foot: 0, cell: 99 } });
    steam(m, r, s, wash0, { y0: 1.2, y1: 11.3, w: 1.9, h: 1.7, glow: 0.48, smooth: true, on: deco({tex: 'plaster', cell: 99}) });
  }
  // The stair is of the same brick and has had the same brush over it. Its landing stops short of the pipe, which goes up behind it, and along its edge lies a board.
  const brick: Coat = { ...stone, tint: 0xedb79d, glow: 0.32, foot: 0, cell: 3 },
    board: Coat = { tex: 'plank', solid: false, tint: 0xb89c7c, glow: 0.2, cell: 99 };
  shelf(m, [-7.8, 6, -2.4], [-7.8, 6, 2], 3.2, { foot: 0, coat: brick, top: wash });
  flight(m, [-7.8, 0, -9], [-7.8, 6, -2.4], 3.1, { foot: 0, coat: brick, top: wash });
  spar(m, [-6.2, 0.06, -9.02], [-6.2, 5.84, -2.44], 0.12, 0.42, board, '');
  m.box(-6.16, 5.62, -0.2, 0.14, 0.42, 4.44, board);
  m.box(-7.8, 5.62, 2.03, 3.28, 0.42, 0.1, board);
  steamMain(m, r, { tex: 'plaster', tint: 0xe3cfad, glow: 0.37 });
  portal(m, r, 'dy-6', { tint: 0xf0e8da });
  portal(m, r, 'dy-11', { lamp: false, tint: 0xf0e8da });
  tap(m, r, 0, 0, 9.3, Math.PI);
  r.mark('bed', 5.6, 0.02, 6.6, Math.PI);
  r.mark('madder', 2.4, 0, -4, -Math.PI / 2);
  m.box(-1.6, 0, -7.4, 2.6, 0.9, 1.3, { tex: 'plank', tint: 0xa08a74, solid: 'wood', cell: 99 }, 'b');
  r.mark('page', -1.6, 0.95, -7.4);
  d.light(m, r, 1, 8, 0, { drop: 2.6, reach: 14, power: 2.1 });
  m.lamp(-5, 9, 0, 0xffc890, 9, 1);
  // The bed was the last thing to be whitewashed. Three lengths of
  // sheet make a small room under the barrel, open to the warm pipe.
  const pole = { ...board, tint: 0x814159, glow: 0.56 }, linen = deco({ tex: 'rag', double: true, cell: 99 });
  for (const x of [3.56, 7.8]) {
    m.bar([x, 0, 4.56], [x, 4.4, 4.56], 0.105, { ...pole, solid: 'wood' }, 10);
    m.bar([x, 4.22, 4.5], [x, 4.22, 9.4], 0.092, pole, 10);
    const tied = x < 5;
    const rows = Array.from({ length: 13 }, (_, j) => Array.from({ length: 33 }, (_, i): P => {
      const t = j / 12, u = i / 32, gather = tied ? 0.85 * Math.exp(-(((t - 0.41) * 3.9) ** 2)) : 0;
      return [x + 0.16 * Math.sin(28 * u + t) * (1 - gather) - 0.21 * Math.sin(t * 3.14),
        0.22 + 4 * t + (1 - t) * (0.1 * Math.sin(u * 19) + gather * 0.24),
        4.6 + 4.71 * (u * (1 - gather) + gather * 0.84)];
    }));
    skin(m, rows, linen, ([, y], n) => [blend(0xbd9470, 0xfff2cd, 0.54 + 0.28 * n[2] + 0.15 * n[0] - (y < 0.46 ? 0.28 : 0)), 0.58]);
  }
  m.bar([3.3, 4.22, 4.56], [8.1, 4.22, 4.56], 0.1, pole, 10);
  skin(m, Array.from({ length: 15 }, (_, j) => Array.from({ length: 29 }, (_, i): P => {
    const t = i / 28;
    return [3.48 + 4.38 * t, 4.26 - 0.54 * Math.sin(t * Math.PI) + 0.05 * Math.sin(j * 2 + t), 9.35 - 0.35 * j];
  })), linen, () => [0xffe5bc, 0.6]);
  m.lamp(5.5, 2.85, 5.75, 0xffad5a, 7.8, 4.5);
  // A spot to read, and the clean sweep across the painted stair.
  beam(m, [-6.22, 1, -9], [-6.22, 7, -2.4], 0.11, 0.14, pole);
  for (let j = 0; j < 5; j++) {
    const z = -9 + 1.65 * j, h = 1.5 * j;
    m.bar([-6.22, h, z], [-6.22, h + 1, z], 0.049, pole, 8);
  }
  d.light(m, r, -1.8, 9.6, -7, { drop: 6.8, reach: 7, power: 3.5 });
  m.lamp(1.2, 2.4, -4.3, 0xffdab1, 7.4, 2.8);
  laundry(m);
  prenticeDress(m, r);
};

export default { prentice, steamlift, boiler };
