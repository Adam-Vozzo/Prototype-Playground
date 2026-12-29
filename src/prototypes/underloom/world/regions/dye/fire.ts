/** The 'Prentice's Room: brick, whitewashed by somebody who has no colour and has had to do without. The two rooms of the fire are in flame.ts. */
import type { Shape } from '../../types';
import { stone } from './bones';
import { boiler, steamlift } from './flame';
import { skin, smooth } from './skin';
import { blend, steam, type Tone } from './steam';
import { prenticeDress } from './dress';
import { beam, boards, d, deco, flight, portal, roof, shelf, shell, slab, spar, steamMain, tap, type Coat, type P } from './cellar';

/* ---------- The 'Prentice's Room ---------- */
const prentice: Shape = (m, r) => {
  // One coat of it on everything that would hold still: the vault, the stair, the pipe.
  const wall: Coat = { tex: 'plain', solid: 'stone', tint: 0xe4ceac, glow: 0.35, cell: 4, foot: 0.3 },
    wash: Coat = { ...slab, tint: 0xfff4e2, glow: 0.35, cell: 3 };
  shell(m, r, { wall, half: { ...wall, tint: 0xf0dcc4 }, spring: 7, floor: { ...boards, tint: 0xffecd0, glow: 0.35 } });
  roof(m, r, 7, { coat: { tex: 'plain', solid: false, cell: 99 }, paint: (x, y, z) => ({ tint: blend(0xd8c4a4, 0xf6e4c6, 0.5 + 0.5 * Math.sin(x * 1.7 + z * 1.3 + y)), glow: 0.5 }) });
  // Brushed on, as high as a broom goes and then higher, and along the floor it ran out.
  const wash0: Tone = (x, y, z) => blend(blend(0xa87058, 0xdcc6a4, smooth(0.1, 1.5 + 0.7 * Math.sin(x + z), y)), 0xfaeace, smooth(1, 8, y) * 0.6 + 0.14 * Math.sin(x * 2.1 + z * 1.7 + y * 0.9));
  for (const s of ['n', 's', 'e', 'w'] as const) {
    steam(m, r, s, wash0, { y0: 0.02, y1: 1.2, w: 2.4, h: 0.6, glow: 0.5, on: { ...stone, solid: false, foot: 0, cell: 99 } });
    steam(m, r, s, wash0, { y0: 1.2, y1: 11.3, w: 1.9, h: 1.7, glow: 0.48, smooth: true, on: deco({tex: 'plaster', cell: 99}) });
  }
  // The stair is of the same brick and has had the same brush over it. Its landing stops short of the pipe, which goes up behind it, and along its edge lies a board.
  const brick: Coat = { ...stone, tint: 0xe8d4b4, glow: 0.3, foot: 0, cell: 3 },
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
  const pole = { ...board, tint: 0x856144, glow: 0.42 }, linen = deco({ tex: 'rag', double: true, cell: 99 });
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
  prenticeDress(m, r);
};

export default { prentice, steamlift, boiler };
