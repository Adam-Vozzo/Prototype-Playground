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
  const plank = { ...boards, tint: 0x7c6460, foot: 0.35 },
    brick = { tex: 'rubble', tint: 0xa0765c, foot: 0.3, cell: 1.8 } as const,
    top = 6.4;
  r.walls(plank);
  r.floor({ ...boards, tint: 0x9c8070 });
  r.ceiling({ ...boards, tint: 0x5c484a }, { y: top });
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
      m.lamp(s * 2.5, 1.2, 2.3, 0xffa45c, 14, 7);
      r.halo(s * 2.5, 1.1, 1.7, 0xff9a4c, 1.8, 0.7, 0.2);
    }
    tube(m, spline([[2.6, 6.2, 0.9], [2.6, 5.4, 1.7], [5, 5.2, 1.7], [9, 5.3, 1.2]], 8), 0.26, { ...iron, tint: 0x6a5a48 }, { n: 7 });
  });
  m.box(0.3, 1.7, -11.2, 3, 0.3, 1.5, { ...boards, tint: 0xa08464 });
  steps(m, 0.3, 0, -7.4, 0, 2.6, 2, 3.1);

  // Forty baskets, one after the other round the colours of everybody who was ever cut off, and from dark at the bottom to light at the top. They stand in a
  // half ring about her table, short of the plain door so that one sees it from there, each with a paper tag, and little lamps along the top shelf look down at them. One place is empty, at the height of one's eyes:
  // that basket is on the table.
  const c = new Color(),
    bow = { x: 1.1, z: 3.1, r: 9.2, from: -0.4, step: 0.186 },
    hues = [0.94, 0.015, 0.06, 0.105, 0.22, 0.36, 0.47, 0.555, 0.64, 0.77],
    tiers = [0.3, 1.42, 2.54, 3.66];
  for (const [i, hue] of hues.entries()) {
    const w = bow.from + i * bow.step;
    m.at(bow.x + Math.sin(w) * bow.r, 0, bow.z + Math.cos(w) * bow.r, w + Math.PI, () => {
      const wide = bow.r * bow.step;
      m.box(0, 0, -0.62, wide + 0.12, 4.95, 0.08, { ...boards, tint: 0x4e3a44, cell: 2.6 }, 'bnewt');
      for (const y of tiers) m.box(0, y - 0.1, 0, wide + 0.02, 0.1, 1.2, { ...boards, tint: 0xb48e70, cell: 2.6 }, 'n');
      m.box(-wide / 2, 0, 0.46, 0.13, 4.7, 0.16, timber, 'b');
      if (i === hues.length - 1) m.box(wide / 2, 0, 0.46, 0.13, 4.7, 0.16, timber, 'b');
      for (const [row, y] of tiers.entries()) {
        if (i === 4 && row === 1) continue;
        c.setHSL(hue, 0.84, 0.28 + row * 0.12);
        basket(0, y, 0.02, c.getHex(), 1, (i * 3 + row) % 5);
        m.quad([0.2, y + 0.04, 0.6], [0.34, y + 0.03, 0.6], [0.34, y + 0.21, 0.57], [0.2, y + 0.22, 0.57], deco({ tex: 'plaster', tint: 0xc8ac84, cell: 9 }));
      }
      if (i % 3 === 1) {
        m.bar([0, 5.1, -0.5], [0, 5.3, 0.9], 0.04, deco(iron), 4);
        m.lathe(0, 5.02, 0.9, [[0, 0.24], [0.2, 0.05]], 8, deco({ ...iron, tint: 0x5a4a50 }));
        m.lathe(0, 4.94, 0.9, [[0, 0.05], [0.08, 0.12], [0.1, 0.12]], 7, deco({ tex: 'plain', tint: 0xffd8a0, glow: 1.4, cell: 9 }));
        r.halo(0, 4.95, 0.95, 0xffcf90, 1.5, 0.6, i);
        m.lamp(0, 4.4, 2.2, 0xffe4bc, 9, 5);
      }
    });
  }
  /** What is in it: a heap of ends, and on that a few she has wound. */
  function basket(x: number, y: number, z: number, tint: number, big = 1, turn = 0) {
    const thread = (k: number): Coat => deco({ tex: 'twist', uv: 0.45, tint: shade(tint, k), glow: 0.85, cell: 9 });
    turned(m, x, y, z, [[0, 0.4 * big], [0.3, 0.56 * big]], 7, { tex: 'twist', uv: 0.4, tint: 0xa88a5c, solid: big !== 1 ? 'wood' : false, cell: 9 }, { caps: false });
    turned(m, x, y + 0.26, z, [[0, 0.58 * big], [0.2, 0.5 * big], [0.36, 0.14 * big]], 6, { ...thread(0.9), solid: big > 1 ? 'cloth' : false }, { caps: 'top' });
    for (const q of [0, 1]) turned(m, x + Math.sin(turn + q * 2.6) * 0.22 * big, y + 0.45, z + Math.cos(turn + q * 2.6) * 0.18 * big, [[0, 0.1 * big], [0.14, 0.23 * big], [0.3, 0.06 * big]], 5, thread(q ? 1.12 : 1.3), { caps: 'top' });
  }
  // Down the sides nothing but undyed hanks on pegs between the ribs: what there was before there were colours.
  // One rail more on the one side, across from her chair: that is where she takes them from, and one is half wound already.
  for (const [s, z] of [[-1, -8.7], [-1, -4.1], [1, -8.7], [1, -4.1], [1, 0.5]]) {
    m.box(s * 10.7, 3.5, z, 0.14, 0.14, 3.4, timber);
    for (const q of [-1.2, -0.4, 0.4, 1.2]) {
      if (z > 0 && q === 0.4) continue;
      const long = 1.7 + ((q * 5 + z) % 1) * 0.4;
      for (const f of [-0.1, 0.1]) m.quad([s * 10.62 - f, 3.5 - long, z + q + 0.2 * s], [s * 10.62 - f, 3.5 - long, z + q - 0.2 * s], [s * 10.62 - f * 0.6, 3.62, z + q - 0.11 * s], [s * 10.62 - f * 0.6, 3.62, z + q + 0.11 * s], deco({ tex: 'skein', tint: 0xe4d4ba, double: true, cell: 2 }));
    }
  }

  // It runs down from its peg into a basket, and nothing in there has a colour yet.
  basket(10, 0, 0.9, 0xffe6bc, 1.1, 2);
  for (const [x0, y0, w0, x1, y1, w1] of [[10.62, 3.62, 0.11, 10.5, 2.5, 0.19], [10.5, 2.5, 0.19, 10.02, 0.8, 0.035]]) m.quad([x1, y1, 0.9 + w1], [x1, y1, 0.9 - w1], [x0, y0, 0.9 - w0], [x0, y0, 0.9 + w0], deco({ tex: 'skein', tint: 0xf0e0c4, double: true, cell: 2 }));

  // Where she sits: chair, table, lamp, and the one basket that isn't one colour.
  m.at(4.6, 0, 1.2, -2.3, () => {
    m.box(0, 0.4, 0, 0.9, 0.12, 0.9, { ...boards, tint: 0x8a5a44 });
    m.box(0, 0.52, -0.4, 0.9, 1.1, 0.12, { ...boards, tint: 0x8a5a44 }, 'b');
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(a * 0.36, 0, b * 0.36, 0.09, 0.4, 0.09, deco(timber), 'tb');
    m.box(0, 0.52, 0.02, 0.8, 0.1, 0.76, deco({ tex: 'cloth', tint: green }), 'b');
  });
  // A rug of ends as well, plaited and sewn round and round: the ones nobody could say the colour of any more.
  for (const [i, t] of [0xd8c0a0, 0xb08878, 0xe4d2b0, 0x9c8a94, 0xeadcc0].entries()) {
    const [q0, q1] = [3 - i * 0.6, 2.4 - i * 0.6];
    for (let k = 0; k < 20; k++) {
      const [a, b] = [(k / 20) * Math.PI * 2, ((k + 1) / 20) * Math.PI * 2],
        at = (q: number, w: number): P => [3.4 + Math.sin(w) * q * 1.1, 0.03, 2.1 + Math.cos(w) * q];
      m.quad(at(q0, a), at(q0, b), at(Math.max(0.01, q1), b), at(Math.max(0.01, q1), a), { tex: 'twist', uv: 0.5, tint: t, solid: false, cell: 1 }, [[k * 1.6, 0], [k * 1.6 + 1.6, 0], [k * 1.6 + 1.6, 1], [k * 1.6, 1]]);
    }
  }
  // It isn't finished. The next round is half sewn on, and the plait for it goes twice across the floor and back to the heap, every colour there is, in the
  // order they came out.
  const round = [[2.7, 2.3], [2.1, 1.75], [1.4, 1.35], [0.7, 1], [0, 0.7], [-0.7, 0.45], [-1.4, 0.27], [-2.1, 0.23], [-2.8, 0.22]].map(([w, g]): P => [3.4 + Math.sin(w) * (3.3 + g), 0.02, 2.1 + Math.cos(w) * (3 + g)]),
    plait = spline([[-4.5, 0.02, -5.9], [-7.4, 0.02, -4.2], [-8.4, 0.02, -1], [-7.5, 0.02, 2.6], [-7.2, 0.02, 6.4], [-4.9, 0.02, 8.4], [-2.4, 0.02, 6.7], [-2.9, 0.02, 3.4], [-4.7, 0.02, 0.4], [-4.1, 0.02, -2.8], [-1.4, 0.02, -4.5], [2, 0.02, -4.7], ...round], 112),
    edge = plait.map(([x, , z], i): [P, P] => {
      const [a, b] = [plait[Math.max(0, i - 1)], plait[Math.min(plait.length - 1, i + 1)]],
        l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
        [u, v] = [(b[0] - a[0]) / l, (b[2] - a[2]) / l];
      // One side is ahead of the other: three strands, over and under.
      return [[x - v * 0.22 + u * 0.13, 0.02, z + u * 0.22 + v * 0.13], [x + v * 0.22 - u * 0.13, 0.02, z - u * 0.22 - v * 0.13]];
    });
  for (let i = 0; i + 1 < edge.length; i++) {
    const [[a, b], [e, f]] = [edge[i], edge[i + 1]];
    c.setHSL((0.95 + (i / edge.length) * 1.1) % 1, 0.52, 0.52);
    m.quad(a, e, f, b, { tex: 'twist', uv: 0.5, tint: i % 3 === 2 ? 0xe4d2b0 : i % 3 ? shade(c.getHex(), 0.7) : c.getHex(), solid: false, cell: 9 }, [[0, 0], [0.8, 0], [0.8, 1], [0, 1]]);
  }
  // Its three ends, still on their way out of the heap.
  for (const [dx, dz, t] of [[-0.5, 0.1, 0xc06a78], [0.1, 0.5, 0xe4d2b0], [0.6, 0.2, 0xb08a58]] as const) {
    const [p, q]: [P, P] = [[-4.5, 0.03, -5.95], [-4.9 + dx * 1.6, 0.5, -7 + dz]],
      mid: P = [-4.6 + dx, 0.03, -6.4 + dz * 0.4];
    for (const [s, e] of [[p, mid], [mid, q]]) m.quad([s[0] - 0.06, s[1], s[2]], [s[0] + 0.06, s[1], s[2]], [e[0] + 0.06, e[1], e[2]], [e[0] - 0.06, e[1], e[2]], { tex: 'twist', uv: 0.3, tint: t, solid: false, double: true, cell: 9 });
  }
  m.box(2.9, 0.72, 2.2, 1.5, 0.09, 1.1, { ...boards, tint: 0xc8a47c });
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(2.9 + a * 0.64, 0, 2.2 + b * 0.44, 0.1, 0.72, 0.1, deco(timber), 'tb');
  // The fortieth: saffron, teal, cream and rust, and none of the others in there is more than one colour.
  basket(2.7, 0.81, 2.35, 0xe9b44c, 0.9);
  for (const [i, t] of [0x2f9488, 0xf2e2bc, 0xb4482f].entries()) turned(m, 2.7 + Math.sin(i * 2.1 + 0.4) * 0.24, 1.32, 2.35 + Math.cos(i * 2.1 + 0.4) * 0.24, [[0, 0.1], [0.1, 0.19], [0.24, 0.13], [0.29, 0.03]], 7, deco({ tex: 'twist', uv: 0.45, tint: t, glow: 0.4, cell: 9 }));
  // Your colours. She has them in four small balls, next to each other, and a fifth place left.
  for (const [i, t] of [0xe9b44c, 0x3f7f78, 0xd8caa8, 0x9a3f34].entries()) turned(m, 2.36 + i * 0.2, 0.81, 1.82, [[0, 0.03], [0.05, 0.085], [0.12, 0.085], [0.17, 0.03]], 7, deco({ tex: 'twist', uv: 0.3, tint: t }));
  lamp(m, r, 3, top - 0.3, 2.1, { drop: 2.5, reach: 15, power: 9 });
  lamp(m, r, -7.6, top - 0.3, 1.4, { drop: 2.2, reach: 12, power: 3 });
  // The way down has its own lamp, low over the door, and a pale floor in front of it where everybody has stood.
  lamp(m, r, -6.7, 3.9, 13.4, { kind: 'wall', yaw: Math.PI, reach: 11, power: 7, color: 0xffd8a0, size: 1.3 });
  r.halo(-6.7, 3.4, 12.6, 0xffd8a0, 4.2, 0.4, 0.1);
  m.box(-6.7, 0, 11.9, 3, 0.03, 1.7, { tex: 'twist', uv: 0.5, tint: 0xf0dcb8, solid: false, cell: 1 }, 'b');
  // At the foot of the stair one like it, older, of what was left of three plaits. The middle has gone pale from boots.
  for (const [i, t] of [0xa88c74, 0xd2bc98, 0xe6d6b4, 0xcdb694, 0x9c8878].entries()) {
    const z = -6.98 + i * 0.3,
      out = [0.06, -0.04, 0.03, -0.07, 0.05][i];
    m.quad([-1.2 - out, 0.025, z + 0.3], [1.85 + out, 0.025, z + 0.3], [1.85 + out, 0.025, z], [-1.2 - out, 0.025, z], { tex: 'twist', uv: 0.5, tint: t, solid: false, cell: 1.6 }, [[0, 0], [6, 0], [6, 1], [0, 1]]);
  }
  // And by the stove what it all begins as: tangle, as it comes in, higher than she is. One plait out of it is already on its way to the rug.
  m.at(-5.4, 0, -8.6, 0.3, () => {
    for (const [i, [x, y, z, s, t]] of ([[0, 0, 0, 1.75, 0xa8806c], [-1.5, 0, 0.5, 1.1, 0x6f8478], [1.45, 0, 0.55, 1.15, 0xb09a6c], [0.2, 0, 1.3, 1, 0x86708c], [-0.5, 0.95, 0.1, 1.05, 0xc4a884], [0.55, 1.1, -0.1, 0.85, 0x7c8ca0], [0, 1.75, 0, 0.6, 0xb87c70]] as const).entries()) {
      turned(m, x, y, z, [[0, s * 0.92], [s * 0.34, s], [s * 0.7, s * 0.72], [s * 0.94, 0.03]], 8, { tex: 'twist', uv: 0.8 + (i % 3) * 0.3, tint: t, solid: 'cloth', cell: 9 }, { caps: false });
      // Two crossing hanks, following the eight flats of the ball.
      for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
        const strand = Array.from({ length: 25 }, (_, j): P => {
          const a = j * Math.PI / 12, h = 0.46 + 0.26 * Math.sin(a + i) * side + (k - 1) * 0.081;
          const r = (h < 0.34 ? 0.92 + 0.08 * h / 0.34 : h < 0.7 ? 1 - 0.28 * (h - 0.34) / 0.36 : 0.72 - 0.69 * (h - 0.7) / 0.24)
            * Math.cos(Math.PI / 8) / Math.cos((j % 3 - 1.5) * Math.PI / 12);
          return [x + Math.sin(a) * (s * r + 0.011), y + s * h, z + Math.cos(a) * (s * r + 0.011)];
        });
        tube(m, strand, s * 0.037, deco({ tex: 'twist', tint: shade(t, side > 0 ? 1.34 : 0.73), glow: 0.18 }), { n: 4 });
      }
    }
  });
  tube(m, spline([[-4.83, 0.49, -6.64], [-4.8, 0.2, -6.25], [-4.74, 0.048, -6.12], [-4.35, 0.047, -6.07], [-4.48, 0.047, -5.87], [-5, 0.042, -5.62]], 18), 0.043, deco({ tex: 'twist', tint: 0xb59ec0 }), { n: 5 });
  lamp(m, r, -5, top - 0.3, -6.6, { drop: 1.9, reach: 11, power: 8 });
  // On the other side what she cooks on it with: logs for the stove, sawn, and stacked as high as one can reach.
  for (let row = 0; row < 4; row++) for (let i = 0; i < 6 - row; i++) {
    const [z, y] = [-11.2 + (i + row / 2) * 0.62, 0.3 + row * 0.53];
    m.bar([4.6, y, z], [6.5, y, z], 0.3, { tex: 'beech', tint: [0xa07858, 0xb48c68, 0x8c6850][(i + row) % 3], solid: 'wood', cell: 9 }, 6);
    m.poly([0, 1, 2, 3, 4, 5].map((k): P => [4.59, y + Math.cos((k * Math.PI) / 3) * 0.27, z + Math.sin((k * Math.PI) / 3) * 0.27]), deco({ tex: 'limewood', tint: 0xe8c08c, cell: 9 }));
  }
  // Kettle, mat, a saucer for whoever comes up the stair.
  turned(m, 3.4, 0.81, 2.5, [[0, 0.12], [0.1, 0.16], [0.2, 0.09], [0.24, 0.02]], 8, deco({ tex: 'girder', tint: 0x8a5a3c }));
  turned(m, -4.6, 0, 12.6, [[0, 0.12], [0.05, 0.2]], 9, deco({ tex: 'plaster', tint: 0xe6dcc0 }), {});
  m.box(-6.7, 0, 13, 2.5, 0.16, 0.26, deco({ tex: 'cloth', tint: 0x8a5a44 }), 'b');
  tube(m, spline([[-5.4, 0.03, 12.9], [-5, 0.03, 11.6], [-3.4, 0.03, 10.4], [-3, 0.03, 8], [-0.6, 0.03, 5], [0.6, 0.04, 3], [2.2, 0.05, 2.3]], 14), 0.022, deco({ tex: 'twist', tint: 0xb03a2c, glow: 0.2 }), { n: 3 });
  clutter(m, 9.6, 0, -11.4, -1.4, ['sack', 'sack', 'crate'], {});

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
  r.mark('basket', 2.7, 1.1, 2.3);
  r.mark('chair', 4.6, 0.5, 1.2, -2.3);
  r.mark('spawn.stove', 0.3, 0.1, -6.4, 0);
};
