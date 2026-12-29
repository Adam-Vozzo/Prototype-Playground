import { Batch, sigil, type Point } from './mesh';
import { brass, cord, ease, gilt, iron, loft, sides, timber, wood, wool, type Workshop } from './waycraft';

const { sin, cos, PI } = Math;
const tar = 0x302936,
  keel = 0x473230,
  teal = 0x20515a,
  turquoise = 0x2d7779,
  copper = 0xc77547;
const centre = -3.07;

// The hull is a set of overlapping strakes bent around a keel that rises
// toward both stems. Metal thwarts, rub rails and the deck follow that curve.
function hull({ frame: b, rand }: Workshop) {
  const plank = (side: number, t: number, h: number, lip = 0): Point => [
    (4.02 + 0.46 * h) * t,
    -0.54 + h * 2.23 + t ** 4 * 0.97,
    centre + side * ((1.02 + h * 0.86) * (1 - t ** 4) + lip),
  ];
  const boards = [keel, tar, 0x513a33, 0x644133, 0x82533a, teal, turquoise, teal];
  for (let j = 0; j < 16; j++) {
    const a = j / 8 - 1,
      c = (j + 1) / 8 - 1;
    b.quad(plank(-1, a, 1), plank(-1, c, 1), plank(1, c, 1), plank(1, a, 1), j % 2 ? wood : timber);
    for (const side of sides) {
      for (const [i, shade] of boards.entries()) {
        const lower = i / 8,
          upper = (i + 1) / 8;
        b.quad(
          plank(side, a, lower, 0.056),
          plank(side, c, lower, 0.056),
          plank(side, c, upper),
          plank(side, a, upper),
          shade,
          0.85 + rand() * 0.26,
        );
        b.quad(
          plank(side, a, lower),
          plank(side, c, lower),
          plank(side, c, lower, 0.056),
          plank(side, a, lower, 0.056),
          keel,
        );
      }
      for (const [h, r, col] of [
        [0.62, 0.042, copper],
        [0.685, 0.018, gilt],
        [0.99, 0.093, keel],
        [1.03, 0.043, brass],
      ])
        b.beam(plank(side, a, h, 0.05), plank(side, c, h, 0.05), r, r, col, 5);
      if (j && j % 2 === 0) {
        const p = plank(side, a, 1, 0.16);
        b.beam(plank(side, a, 1, -0.26), p, 0.135, 0.109, timber, 6);
        b.beam(p, [p[0], p[1] - 0.49, p[2] - side * 0.095], 0.072, 0.043, copper, 5);
      }
    }
  }
  for (const side of sides) {
    b.beam(plank(side, side, -0.16), [side * 4.55, 3.02, centre], 0.157, 0.13, keel, 8);
    for (const d of sides) {
      const x = side * 3.26,
        z = centre + d * 1.38;
      b.beam([x, -0.4, z], [x, 1.02, z], 0.139, 0.094, keel);
      cord(
        b,
        [
          [x, 0.88, z],
          [side * 3.94, 1.56, centre + d * 0.89],
          [side * 4.5, 2.55, centre],
        ],
        0.054,
        brass,
      );
    }
  }
}

// A folded square sail with hand-sewn edges and a flying heron. The yard
// stays fixed as the sheets pay out. The lower corners catch the breeze.
function rigging(w: Workshop) {
  const { frame: b } = w,
    sail = new Batch();
  const foot: Point = [-0.28, 1.46, centre],
    head: Point = [0.86, 9.51, centre];
  b.beam(foot, head, 0.215, 0.095, keel, 10);
  const pole = (y: number): Point => [
    foot[0] + ((head[0] - foot[0]) * (y - foot[1])) / (head[1] - foot[1]),
    y,
    centre,
  ];
  for (const y of [2.4, 2.53, 6.77, 7.09, 7.68, 8.99, 9.33])
    b.beam(pole(y), pole(y + 0.09), 0.171, 0.17, brass, 8);
  b.beam(head, [0.91, 9.88, centre], 0.09, 0.006, gilt, 8);
  const yard: Point = [0.59, 7.63, centre + 0.19];
  for (const side of sides) {
    const end: Point = [yard[0] + side * 3.19, yard[1] + side * 0.26, yard[2]];
    b.beam(yard, end, 0.125, 0.074, timber, 8);
    cord(b, [end, [yard[0] + side * 1.59, 8.18 + side * 0.13, centre], pole(9.19)], 0.035, brass);
    cord(
      b,
      [[side * 4.33, 2.35, centre], [side * 2.24 + 0.22, 5.47, centre - 0.69], pole(9.04)],
      0.042,
      keel,
    );
    for (const d of sides) {
      const z = centre + d * 1.59;
      cord(b, [[side * 2.35, 1.59, z], [side * 1.66, 3.28, z - d * 0.43], pole(6.83)], 0.035, keel);
    }
    for (let n = 0; n < 4; n++) {
      const x = side * (0.61 + n * 0.718);
      b.beam(
        [yard[0] + x, 7.7 + x * 0.08, yard[2]],
        [yard[0] + x, 7.3 + x * 0.08, yard[2]],
        0.041,
        0.041,
        brass,
        5,
      );
    }
  }
  // u and v are coordinates in the plane of the sail before it fills.
  const cloth = (u: number, v: number, d = 0): Point => [
    u * (2.71 + v * 0.27) - 0.44 * v,
    -0.08 + u * 0.22 - v * (4.04 - 0.2 * (1 - u * u)),
    0.031 + d + 0.54 * sin(PI * v * 0.85) * (1 - u * u * 0.54) + 0.071 * sin(u * 16 + v),
  ];
  const rows = [0, 0.046, 0.067, 0.189, 0.33, 0.5, 0.67, 0.82, 0.92, 0.956, 1];
  for (let i = 0; i < 16; i++) {
    const u = i / 8 - 1,
      end = u + 0.125;
    for (let j = 0; j < rows.length - 1; j++) {
      const a = rows[j],
        h = rows[j + 1];
      const c =
        j === 1 || j === 8 ? gilt : i === 0 || i === 15 || j === 9 || !j ? teal : i % 2 ? 0x418d86 : 0x39827e;
      sail.smoothQuad(cloth(u, a), cloth(end, a), cloth(end, h), cloth(u, h), c, 0.98 + 0.09 * sin(i * 1.31));
    }
  }
  // Appliqué on both faces, subdivided near the fold.
  for (const face of sides) {
    const p = (x: number, y: number) => cloth(x, y, face * 0.113);
    for (const d of sides) {
      sail.tri(p(0, 0.68), p(d * 0.19, 0.49), p(0, 0.46), wool);
      sail.tri(p(0, 0.55), p(d * 0.3, 0.37), p(d * 0.35, 0.51), wool);
      sail.tri(p(d * 0.3, 0.37), p(d * 0.35, 0.51), p(d * 0.74, 0.245), wool);
      sail.tri(p(d * 0.29, 0.515), p(d * 0.59, 0.388), p(d * 0.19, 0.584), gilt);
      sail.tri(p(0, 0.63), p(d * 0.109, 0.77), p(0, 0.719), wool);
    }
    sail.tri(p(-0.054, 0.542), p(0.02, 0.288), p(0.055, 0.546), wool);
    sail.tri(p(-0.018, 0.38), p(0.02, 0.288), p(0.164, 0.363), gilt);
  }
  const canvas = w.place(sail, yard);
  const tail = new Batch();
  const tip = (u: number, h: number): Point => [1.9 * u, h + 0.16 * sin(3.6 * u), 0.12 * sin(u * 5.4)];
  for (let i = 0; i < 8; i++) {
    const a = i / 8,
      c = a + 0.125;
    for (const [h, k, shade] of [
      [0, 0.1, brass],
      [0.1, 0.48, 0xbd4730],
    ])
      tail.quad(tip(a, h), tip(c, h), tip(c, k), tip(a, k), shade);
  }
  for (const y of [0, 0.48]) tail.tri(tip(1, y), tip(1, 0.24), tip(1.24, y + 0.11), 0xbd4730);
  const streamer = w.place(tail, pole(8.91));
  w.cues.push((t, p) => {
    const open = ease(p, 0.1, 0.96);
    canvas.scale.set(1, 0.105 + 0.895 * open, 0.29 + 0.71 * open);
    canvas.rotation.x = -(0.056 + 0.03 * sin(1.61 * t) + 0.011 * sin(4.53 * t)) * open;
    streamer.rotation.y = 0.19 * sin(2.26 * t) + 0.065 * sin(5.74 * t);
  });
}

export function heronFerry(w: Workshop) {
  const { frame: b, rand } = w,
    lights = new Batch(),
    round = new Batch(true);
  hull(w);
  rigging(w);
  // Pilot's cabin with a raised prow at the other end. The heron bows its
  // neck to the lantern on the tip of the stem.
  const x = -2.49;
  b.box(x, 2.38, centre, 1.86, 1.57, 1.64, keel);
  b.box(x, 2.37, centre, 1.96, 0.155, 1.81, brass);
  for (const d of sides) {
    const z = centre + d * 0.827;
    for (let j = 0; j < 3; j++) {
      const u = x + (j - 1) * 0.562;
      lights.box(u, 2.76, z, 0.386, 0.54, 0.044, 0xffc663);
      b.box(u, 2.81, z + d * 0.03, 0.38, 0.048, 0.052, timber);
    }
    lights.box(x + 0.933 * d, 2.76, centre, 0.059, 0.54, 1.06, 0xffb755);
    b.box(x + 0.97 * d, 2.76, centre, 0.061, 0.61, 0.081, keel);
    for (const side of sides) {
      const e = x + side * 0.97;
      b.beam([e, 1.49, z], [e, 3.13, z], 0.097, 0.096, wood, 6);
      b.tri([x, 3.72, z], [x, 3.06, z], [e, 3.06, z], teal);
      cord(
        b,
        [
          [x, 3.74, z + d * 0.24],
          [x + side * 1.03, 3.13, z + d * 0.24],
          [x + side * 1.22, 3.13, z + d * 0.29],
        ],
        0.075,
        brass,
      );
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 0.208,
        z0 = centre - 1.08,
        z1 = centre + 1.08;
      const p = (u: number, v: number): Point => [x + u * d * 1.21, 3.75 - 0.69 * u + u ** 4 * 0.083, v];
      b.quad(p(a, z0), p(a, z1), p(a + 0.21, z1), p(a + 0.21, z0), i % 2 ? turquoise : teal);
    }
    sigil(b, x, 3.36, z + d * 0.045, 0.49, gilt);
  }
  b.beam([x, 3.76, centre - 1.23], [x, 3.76, centre + 1.23], 0.103, 0.103, copper);
  cord(
    b,
    [
      [4.32, 1.49, centre],
      [4.56, 2.95, centre],
      [4.19, 3.48, centre],
      [4.29, 3.85, centre],
    ],
    0.161,
    keel,
  );
  round.rock(4.42, 3.87, centre, 0.349, 0.276, 0.227, copper);
  round.beam([4.55, 3.83, centre], [5.12, 3.68, centre], 0.111, 0.017, gilt, 7);
  for (const d of sides) {
    round.beam([4.24, 3.94, centre + d * 0.08], [3.88, 4.28, centre + d * 0.105], 0.115, 0.022, brass, 6);
    lights.rock(4.48, 3.92, centre + d * 0.213, 0.059, 0.062, 0.041, 0xffeaad);
  }
  b.beam([4.86, 3.72, centre], [4.86, 3.27, centre], 0.029, 0.029, brass, 5);
  loft(round, [
    [2.63, 0.19, 0.19, iron, 4.86, centre],
    [2.74, 0.23, 0.23, brass, 4.86, centre],
    [3.12, 0.23, 0.23, iron, 4.86, centre],
    [3.3, 0.04, 0.04, brass, 4.86, centre],
  ]);
  loft(lights, [
    [2.76, 0.243, 0.243, 0xffb948, 4.86, centre],
    [3.08, 0.243, 0.243, 0xffb948, 4.86, centre],
  ]);
  // Salt clings to the lip of an open cask. The other casks are still
  // bound for the high country, packed against the sheltered side.
  for (const [u, v, h] of [
    [0.85, 0.61, 0.89],
    [1.52, -0.36, 0.74],
    [2.28, 0.27, 0.79],
    [-0.83, 0.81, 0.65],
  ]) {
    const z = centre + v;
    loft(
      round,
      [
        [1.65, 0.34, 0.34, wood, u, z],
        [1.68 + h * 0.16, 0.393, 0.393, iron, u, z],
        [1.74 + h * 0.16, 0.401, 0.401, wood, u, z],
        [1.66 + h * 0.52, 0.43, 0.43, wood, u, z],
        [1.62 + h * 0.88, 0.406, 0.406, iron, u, z],
        [1.69 + h * 0.88, 0.393, 0.393, timber, u, z],
        [1.69 + h, 0.36, 0.36, 0xb88c65, u, z],
      ],
      10,
    );
    if (u === 0.85) {
      round.rock(u, 1.67 + h, z, 0.334, 0.239, 0.34, 0xb8c7bb, 2, 1, 0xfff3de);
    } else {
      b.box(u, 1.715 + h, z, 0.61, 0.046, 0.111, timber, 0.96 * u);
    }
  }
  // Reed-lined mooring and the working end of the old bell rope.
  for (const d of sides) {
    const u = d * 1.24;
    b.beam([u, -0.59, -0.27], [u, 1.11, -0.27], 0.157, 0.134, keel, 8);
    for (let k = 0; k < 4; k++)
      round.beam([u, 0.58 + k * 0.09, -0.27], [u, 0.657 + k * 0.09, -0.27], 0.178, 0.177, brass, 9);
    cord(
      b,
      [
        [u, 0.78, -0.28],
        [d * 1.74, 0.96, -0.8],
        [d * 2.24, 1.93, centre + 1.76],
      ],
      0.046,
      wool,
    );
    for (let k = 0; k < 18; k++) {
      const a = d * (2.09 + rand() * 2.43),
        z = -0.38 - rand() * 1.01,
        y = 0.41 + rand() * 0.84;
      const tip: Point = [a + d * rand() * 0.26, y, z - 0.14];
      b.beam([a, -0.37, z], tip, 0.023, 0.01, 0xb0af5a, 4);
      if (k % 3 === 0)
        round.beam(tip, [tip[0] + d * 0.035, y + 0.25, tip[2] - 0.03], 0.062, 0.044, 0xa76937, 6);
      b.tri([a - 0.09, -0.13, z], [a + 0.11, -0.13, z], [a - d * 0.3, y * 0.83, z + 0.24], 0x78883e);
    }
  }
  b.box(0, -0.09, -0.29, 2.42, 0.51, 0.99, keel);
  for (let j = 0; j < 8; j++) b.box((j - 3.5) * 0.293, 0.19, -0.28, 0.28, 0.1, 1.06, timber);
  const coil = new Batch(true);
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 14; i++) {
      const pt = (n: number): Point => [
        0.41 * cos((n * PI) / 7),
        (j + n / 14) * 0.088 + 0.014 * sin((n * PI) / 7),
        0.34 * sin((n * PI) / 7),
      ];
      coil.beam(pt(i), pt(i + 1), 0.056, 0.056, j === 4 ? gilt : 0xdeaa5d, 6);
    }
  const rope = w.place(coil, [0, 0.289, -0.023]);
  w.place(round);
  const lamp = w.shine(lights, 0xffae51, [x, 2.76, centre + 0.86], 4.55);
  w.cues.push((t, p, night) => {
    const ready = ease(p, 0.16, 0.89);
    lamp(0.073 + ready * (0.899 + 0.048 * sin(3.1 * t)), night);
    rope.scale.y = 1 - 0.82 * ready;
    rope.visible = p < 1;
  });
}
