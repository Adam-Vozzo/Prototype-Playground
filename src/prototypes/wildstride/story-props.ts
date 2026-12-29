import { Batch, type Point } from './mesh';
import {
  type Workshop,
  brass,
  cord,
  ease,
  gilt,
  ink,
  iron,
  loft,
  red,
  sides,
  sin,
  timber,
  wood,
  wool,
} from './waycraft';

// Two birds facing one another, with a diamond of sky between the wings.
// The same stamp appears on the pot and on the toll keeper’s hanging sign.
function birds(b: Batch, x: number, y: number, z: number, size: number) {
  for (const d of sides) {
    const p = (u: number, v: number): Point => [x + u * d * size, y + v * size, z];
    b.tri(p(0.07, 0.03), p(0.45, -0.24), p(0.74, 0.5), wool);
    b.tri(p(0.17, -0.01), p(0.42, -0.32), p(0.82, -0.29), gilt);
    b.tri(p(0.11, -0.05), p(0.18, 0.23), p(0.35, 0.05), wool);
  }
}

function tollPost(w: Workshop) {
  const b = w.frame;
  const x = -0.35;
  for (const [offset, radius, color] of [
    [0.85, 0.62, timber],
    [0.94, 0.56, gilt],
    [0.99, 0.5, 0x72272c],
  ]) {
    b.beam([x, 2.16, offset], [x, 2.16, offset + 0.07], radius, radius, color, 12);
  }
  const mark = new Batch();
  birds(mark, x, 2.15, 1.066, 0.54);
  birds(mark, -0.592, 0.26, 1.531, 0.234);
  w.place(mark, [0, 0, 0], w.root, true);
  for (const d of sides) {
    const a = x + d * 0.31;
    cord(
      b,
      [
        [a, 1.74, 0.94],
        [a + d * 0.06, 1.41, 0.98],
        [a + d * 0.19, 1.23, 1.05],
      ],
      0.054,
      red,
    );
  }
  // Hand-addressed packets, folded over and sealed in red wax.
  b.box(-1.26, 0.24, 1.02, 0.68, 0.48, 0.67, timber);
  for (let i = 0; i < 5; i++)
    b.box(-1.26, 0.5 + i * 0.057, 1.04, 0.59, 0.051, 0.46, i % 2 ? 0xc3a074 : wool, 0.09 * i - 0.25);
  b.box(-1.26, 0.621, 1.04, 0.058, 0.32, 0.558, red);
  b.box(-1.26, 0.432, 1.382, 0.57, 0.366, 0.041, wool);
  b.tri([-1.54, 0.614, 1.406], [-0.98, 0.614, 1.406], [-1.26, 0.398, 1.41], 0xc09e73);
  b.beam([-1.26, 0.412, 1.406], [-1.26, 0.412, 1.458], 0.079, 0.076, red, 7);
}

function nest(w: Workshop) {
  const b = w.frame;
  // A lower twig curls out below the existing bough. Two mice peer over
  // the wicker rim and duck in turn when a stranger walks by.
  b.beam([-0.62, 1.51, 0.42], [-0.84, 1.38, 1.19], 0.083, 0.056, timber);
  const x = -0.81,
    z = 1.02;
  loft(
    b,
    [
      [1.37, 0.15, 0.16, timber, x, z],
      [1.48, 0.41, 0.27, brass, x, z],
      [1.55, 0.44, 0.31, 0x644028, x, z],
      [1.61, 0.438, 0.296, ink, x, z],
    ],
    10,
  );
  for (const d of sides) {
    const face = new Batch();
    face.rock(0, 0, 0, 0.147, 0.203, 0.135, d === -1 ? 0xe3c294 : 0xa07b68);
    for (const k of sides) {
      face.rock(k * 0.1, 0.143, 0, 0.073, 0.111, 0.057, 0xd38973);
      face.rock(k * 0.078, 0.061, 0.117, 0.023, 0.043, 0.024, ink);
    }
    face.rock(0, 0.017, 0.144, 0.036, 0.048, 0.043, 0xaf5d56);
    const mouse = w.place(face, [x + 0.16 * d, 1.65, z + 0.059]);
    w.cues.push((t, _p, _dark, reduced) => {
      const peek = reduced ? 0 : sin(1.49 * t + d * 0.92);
      mouse.position.y = 1.655 - 0.15 * ease(peek, 0.44, 0.97);
      mouse.rotation.y = -0.2 * d + peek * 0.48;
    });
  }
}

function snag(w: Workshop) {
  const tree = new Batch();
  tree.beam([0, 0, 0], [2.88, 0.32, 0.21], 0.247, 0.082, 0x51392c, 7);
  tree.beam([-0.019, 0, 0], [0.027, 0, 0], 0.211, 0.212, 0xdaad70, 7);
  for (let i = 0; i < 7; i++) {
    const m = i % 2 ? 1 : -1,
      x = i * 0.369 + 0.47;
    tree.beam([x, x * 0.12, x * 0.066], [x + 0.36, x * 0.12 + 0.29, m * 0.47], 0.067, 0.023, timber, 5);
    if (i >= 3) tree.rock(x + 0.38, x * 0.12 + 0.32, m * 0.4, 0.49, 0.3, 0.37, 0x3e5642, i, 1, 0x718040);
  }
  const trunk = w.place(tree, [-1.58, 1.51, 0.32]);
  w.cues.push((t, p, _dark, reduced) => {
    trunk.rotation.z = 0.16 * ease(p, 0.18, 0.86) + (reduced ? 0 : 0.011 * sin(t * 2.05));
  });
}

function coats(w: Workshop) {
  const b = w.frame;
  for (const d of sides) {
    b.box(d * 1.79, 1.42, -0.84, 0.19, 3.14, 0.23, timber);
    b.beam([d * 1.79, 1.97, -0.83], [d * 1.23, 2.96, -0.79], 0.083, 0.069, wood, 4);
  }
  b.box(0, 2.91, -0.86, 3.95, 0.22, 0.26, timber);
  b.box(0, 3.12, -0.84, 4.13, 0.21, 1.21, 0x4c4a41);
  const colors = [0x657c7b, 0x884434, 0x456157, 0xa98149, 0x4d6775, 0x752d31, 0x67754a, 0x3e5d65];
  colors.forEach((color, i) => {
    const x = (i - 3.5) * 0.427;
    b.beam([x, 2.86, -0.8], [x, 2.92, -0.42], 0.05, 0.06, brass, 5);
    b.beam([x, 2.92, -0.44], [x, 2.68, -0.452], 0.045, 0.12, 0x412d2c);
    loft(
      b,
      [
        [1.61 + 0.11 * sin(i * 7), 0.229, 0.124, color, x, -0.46],
        [2.41, 0.154, 0.125, color, x, -0.49],
        [2.58, 0.205, 0.149, wool, x, -0.49],
        [2.72, 0.083, 0.13, timber, x, -0.5],
      ],
      6,
    );
    b.box(x, 2.33, -0.348, 0.066, 0.066, 0.043, gilt);
  });
  // A ninth, lower peg is within a child's reach.
  b.beam([1.79, 1.46, -0.78], [1.79, 1.54, -0.39], 0.062, 0.067, brass);
  cord(
    b,
    [
      [1.5, 1.01, -0.24],
      [1.79, 1.54, -0.41],
      [1.99, 1.07, -0.24],
    ],
    0.044,
    timber,
  );
  b.box(1.73, 0.91, -0.231, 0.625, 0.467, 0.175, 0x713929);
  b.box(1.73, 1.023, -0.12, 0.635, 0.242, 0.085, red);
  b.box(1.73, 0.929, -0.064, 0.098, 0.136, 0.057, gilt);
}

export function storyProps(w: Workshop, chapter: number) {
  switch (chapter) {
    case 0:
      tollPost(w);
      break;
    case 1:
      nest(w);
      break;
    case 2:
      snag(w);
      break;
    case 3:
      coats(w);
      break;
    case 4: {
      // The worn sign of the mail lane is almost swallowed by thorn branches.
      const b = w.frame;
      b.beam([-1.37, -0.12, -0.23], [-1.31, 2.12, -0.29], 0.136, 0.083, timber);
      b.box(-1.31, 1.64, -0.18, 1.15, 0.72, 0.12, wood);
      b.box(-1.31, 1.64, -0.097, 1.04, 0.61, 0.06, 0x69302c);
      birds(b, -1.31, 1.61, -0.058, 0.55);
      for (let n = 0; n < 7; n++) {
        const x = -1.33 + 0.48 * sin(n * 2.8);
        b.beam([x, -0.09, -0.32], [x + 0.21, 1.11, -0.41], 0.053, 0.032, 0x47382a);
        b.rock(x, 0.3 + n * 0.124, -0.41, 0.374, 0.496, 0.262, 0x424628, n, 1, 0x86622a);
      }
      break;
    }
    case 5: {
      const b = w.frame;
      cord(
        b,
        [
          [-1.75, 1.94, -0.13],
          [-1.14, 1.73, 0.26],
          [0, 1.35, 0.013],
          [1.14, 1.73, 0.26],
          [1.75, 1.94, -0.13],
        ],
        0.041,
        brass,
      );
      for (const d of sides) {
        const x = d * 1.14;
        b.beam([x, 1.61, -0.01], [x, 1.78, -0.01], 0.258, 0.256, iron, 8);
        b.beam([x, 1.68, -0.01], [x, 1.74, -0.01], 0.267, 0.267, red, 8);
        b.beam([x, 1.71, 0.197], [x, 1.71, 0.33], 0.09, 0.084, gilt);
      }
      break;
    }
  }
}
