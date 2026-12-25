/**
 * Oakum's cellar, in the shuttle's stern behind the stove. Forty baskets of picked thread sorted by colour, a chair, a very small press
 * with a glass front, and a plain door with a draught excluder that goes to the bottom of the world.
 */
import { Color } from 'three';
import type { Shape } from '../../types';
import { beam, clutter, deco, lamp, shade, spline, tube, turned, type Coat, type P } from './kit';
import { boards, green, iron, steps, timber } from './bits';

/** The press, its middle at the wall, looking east. */
export const PRESS: P = [-10.9, 0, 3.4];

export const cellar: Shape = (m, r) => {
  const plank = { ...boards, tint: 0x8c7256, foot: 0.35 },
    brick = { tex: 'rubble', tint: 0xa0765c, foot: 0.3, cell: 1.8 } as const,
    top = 6.4;
  r.walls(plank);
  r.floor({ ...boards, tint: 0x94795a });
  r.ceiling({ ...boards, tint: 0x5e4c3a }, { y: top });
  // The two joists the whole of the stern lies on.
  for (const x of [-6, 2]) for (const s of [-1, 1]) m.quad([x - 1.2, 0.012 + s * 0.001, 13.4], [x + 1.2, 0.012, 13.4], [x + 1.2, 0.012, -13.4], [x - 1.2, 0.012 + s * 0.001, -13.4], { tex: 'blackoak', tint: 0x6a5844, solid: false, cell: 2 });
  // She is a boat, and in here one can see it: ribs, curving in.
  for (const z of [-11, -6.4, -1.8, 2.8, 7.4, 12])
    for (const s of [-1, 1]) {
      tube(m, spline([[s * 11.3, 0, z], [s * 11.2, 2.6, z], [s * 10.4, 4.8, z], [s * 8.4, 6.1, z]], 6), 0.2, { ...timber, solid: false }, { n: 4 });
      beam(m, [s * 8.6, 6.1, z], [0, 6.14, z], 0.36, 0.36, timber);
    }

  // The back of the stove: the warm end of the room, and the way out through it.
  m.at(0.3, 0, -13.4, 0, () => {
    for (const s of [-1, 1]) m.box(s * 2.55, 0, 0.7, 2.4, 6.38, 1.5, brick, 'bt');
    m.box(0, 5, 0.7, 2.7, 1.38, 1.5, brick, 'tew');
    m.box(0, 0, 0.7, 2.7, 1.98, 1.5, brick, 'bew');
    for (const s of [-1, 1]) {
      m.box(s * 2.5, 0.7, 1.48, 1.2, 1, 0.1, { ...iron, tint: 0x3a332c });
      m.box(s * 2.5, 0.86, 1.55, 0.8, 0.12, 0.04, { tint: 0xff9a4c, glow: 1, solid: false, cell: 99 });
      m.lamp(s * 2.5, 1.2, 2.3, 0xff9a4c, 9, 1.5);
      r.halo(s * 2.5, 1.1, 1.7, 0xff9a4c, 1.8, 0.7, 0.2);
    }
    tube(m, spline([[2.6, 6.2, 0.9], [2.6, 5.4, 1.7], [5, 5.2, 1.7], [9, 5.3, 1.2]], 8), 0.26, { ...iron, tint: 0x6a5a48 }, { n: 7 });
  });
  m.box(0.3, 1.7, -11.2, 3, 0.3, 1.5, { ...boards, tint: 0xa08464 });
  steps(m, 0.3, 0, -7.4, 0, 2.6, 2, 3.1);

  // Forty baskets, on racks down both sides, going round the colours of everybody who was ever cut off.
  const c = new Color();
  let n = 0;
  for (const s of [-1, 1])
    for (const [row, y] of [0.5, 1.8, 3.1].entries()) {
      const zs = s < 0 ? [-9.4, -7.9, -6.4, -4.9, -3.4, -1.9, -0.4] : [-9.4, -7.9, -6.4, -4.9, -3.4, -1.9, -0.4];
      m.box(s * 10.5, y - 0.1, -4.9, 1.1, 0.1, 10.4, { ...boards, tint: 0x9a7c5a });
      for (const z of zs) {
        if (n >= 40) continue;
        c.setHSL((n * 0.0243 + 0.02) % 1, 0.42, 0.42 + (row % 2) * 0.08);
        basket(s * 10.45, y, z, c.getHex());
        n++;
      }
    }
  for (const s of [-1, 1]) for (const z of [-10, -5, 0.2]) m.box(s * 10, 0, z, 0.14, 4.2, 0.14, timber, 'b');
  function basket(x: number, y: number, z: number, tint: number, big = 1) {
    turned(m, x, y, z, [[0, 0.3 * big], [0.2, 0.42 * big], [0.4, 0.45 * big]], 8, { tex: 'twist', uv: 0.4, tint: 0xa88a5c, solid: big > 1 ? 'wood' : false, cell: 9 }, { caps: false });
    turned(m, x, y + 0.34, z, [[0, 0.43 * big], [0.1, 0.34 * big], [0.2, 0.12 * big]], 7, deco({ tex: 'cloth', tint, uv: 0.5 }));
  }

  // Where she sits: chair, table, lamp, and the one basket that isn't one colour.
  m.at(4.6, 0, 3.6, -2.3, () => {
    m.box(0, 0.4, 0, 0.9, 0.12, 0.9, { ...boards, tint: 0x8a5a44 });
    m.box(0, 0.52, -0.4, 0.9, 1.1, 0.12, { ...boards, tint: 0x8a5a44 }, 'b');
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(a * 0.36, 0, b * 0.36, 0.09, 0.4, 0.09, deco(timber), 'tb');
    m.box(0, 0.52, 0.02, 0.8, 0.1, 0.76, deco({ tex: 'cloth', tint: green }), 'b');
  });
  m.box(2.9, 0.72, 4.6, 1.5, 0.09, 1.1, { ...boards, tint: 0xa88a66 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(2.9 + a * 0.64, 0, 4.6 + b * 0.44, 0.1, 0.72, 0.1, deco(timber), 'tb');
  basket(2.7, 0.81, 4.7, 0xe9b44c, 0.8);
  // Your colours. She has them in four small balls, next to each other, and a fifth place left.
  for (const [i, t] of [0xe9b44c, 0x3f7f78, 0xd8caa8, 0x9a3f34].entries()) turned(m, 2.36 + i * 0.2, 0.81, 4.22, [[0, 0.03], [0.05, 0.085], [0.12, 0.085], [0.17, 0.03]], 7, deco({ tex: 'twist', uv: 0.3, tint: t }));
  lamp(m, r, 3.2, top - 0.3, 4.3, { drop: 2.6, reach: 13, power: 2.4 });
  lamp(m, r, -7.6, top - 0.3, 1.4, { drop: 2.2, reach: 10, power: 1.2 });
  lamp(m, r, -6.7, 4.4, 13.3, { kind: 'wall', yaw: Math.PI, reach: 9, power: 1.6 });
  // Kettle, mat, a saucer for whoever comes up the stair.
  turned(m, 1.9, 0.81, 4.9, [[0, 0.12], [0.1, 0.16], [0.2, 0.09], [0.24, 0.02]], 8, deco({ tex: 'girder', tint: 0x8a5a3c }));
  turned(m, -4.6, 0, 12.6, [[0, 0.12], [0.05, 0.2]], 9, deco({ tex: 'plaster', tint: 0xe6dcc0 }), {});
  m.box(-6.7, 0, 13, 2.5, 0.16, 0.26, deco({ tex: 'cloth', tint: 0x8a5a44 }), 'b');
  tube(m, spline([[-5.4, 0.03, 12.9], [-5, 0.03, 11.6], [-3.4, 0.03, 10.4], [-3, 0.03, 8], [0.4, 0.03, 6.4], [2.2, 0.03, 5.2]], 14), 0.022, deco({ tex: 'twist', tint: 0xb03a2c, glow: 0.2 }), { n: 3 });
  clutter(m, 7.6, 0, 10.6, 3.4, ['crate', 'crate', 'jar', 'basket'], { wide: 3 });
  clutter(m, 9.6, 0, 6.6, -1.4, ['sack', 'sack', 'sack'], {});

  // The press. Glass in front, no handle. Small smocks inside, on pegs, all one size.
  m.at(...PRESS, Math.PI / 2, () => {
    for (const s of [-1, 1]) m.box(s * 1.55, 0, 0.42, 0.16, 2.9, 0.9, { ...boards, tint: green }, 'b');
    m.box(0, 2.9, 0.42, 3.4, 0.2, 1.04, { ...boards, tint: green });
    m.box(0, 0, 0.42, 3, 0.4, 0.9, { ...boards, tint: green }, 'b');
    m.box(0, 0.4, 0, 3, 2.5, 0.06, { ...boards, tint: shade(green, 0.6) }, 'b');
    m.bar([-1.4, 2.5, 0.35], [1.4, 2.5, 0.35], 0.03, deco(iron), 4);
    for (const [i, t] of [0xd8caa8, 0xc9a86a, 0x9a5a44, 0x7f8f82, 0xe6dcc0, 0xb0946e].entries()) {
      const x = -1.15 + i * 0.46,
        z = 0.34 + (i % 2) * 0.03,
        c: Coat = { tex: 'cloth', tint: t, double: true, solid: false, cell: 9 };
      m.quad([x - 0.16, 1.55, z], [x + 0.16, 1.55, z], [x + 0.09, 2.44, z], [x - 0.09, 2.44, z], c);
      for (const q of [-1, 1]) m.quad([x + q * 0.07, 2.28, z + 0.01], [x + q * 0.2, 2.1, z + 0.01], [x + q * 0.24, 2.22, z + 0.01], [x + q * 0.08, 2.43, z + 0.01], { ...c, tint: shade(t, 0.92) });
    }
    m.lamp(0, 2.2, 1.2, 0xffe0a8, 4, 1.1);
  });
  r.mark('press', PRESS[0] + 0.88, 0.4, PRESS[2], Math.PI / 2);
  r.mark('pocket', PRESS[0] + 0.42, 1.5, PRESS[2], Math.PI / 2);
  r.mark('basket', 2.7, 1.1, 4.7);
  r.mark('chair', 4.6, 0.5, 3.6, -2.3);
  r.mark('spawn.stove', 0.3, 0.1, -6.4, 0);
};
