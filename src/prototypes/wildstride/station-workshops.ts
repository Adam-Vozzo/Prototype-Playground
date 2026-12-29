import { Forge, brass, bronze, endgrain, iron, lantern, oak, pitch, tar } from './crossing-craft';
import { sigil, type Point } from './mesh';
import { ground, rng } from './geography';
import { stations } from './roads';
import type { Realm } from './roam';

const { PI, sin, cos, max } = Math;
const stone = [0x574e55, 0x7e6a65, 0x93817b, 0x645a64],
  timber = [0x784636, 0x97562e, 0x8f5833, 0x85452d];
const salt = 0xf5e6c6,
  pine = 0x2d5153,
  red = 0x993526;
const sides = [-1, 1];

// Deck, derelict props, intact walls, roof and equipment are separate
// batches. Their lowest points stay inside the navigation footprint even
// where the floor on the cliff stands two metres above its downhill piers.
export function workshop(g: Realm) {
  const [x, z] = stations[g],
    marsh = g === 'fen',
    snow = g === 'frost';
  const roll = rng(x * x + z * z);
  const floor =
    max(...sides.flatMap((i) => sides.map((j) => ground(x + 2.2 * i, z + 2.1 * j))), ground(x, z + 3.16)) +
    (marsh ? 0.69 : 0.145);
  const base = new Forge(),
    ruin = new Forge(),
    walls = new Forge(),
    roof = new Forge();
  const crew = new Forge(),
    lit = new Forge(),
    rotor = new Forge();
  const post = (a: Forge, u: number, v: number, h: number, r = 0.118, tint = pitch) =>
    a.beam([u, 0, v], [u, h, v], r, r * 0.91, tint, 8);
  const dark = (u: number, v: number) => ground(x + u, z + v) - floor - 0.34;
  const width = 2.26;
  const pier = (u: number, v: number) => {
    const y = dark(u, v);
    if (marsh) {
      base.beam([u, y, v], [u, 0.29, v], 0.174, 0.134, pitch, 9);
      for (const h of [-0.37, -0.29, 0.16])
        base.beam([u, h, v], [u, h + 0.06, v], 0.166, 0.174, h > 0 ? bronze : iron, 9);
    } else {
      const n = Math.ceil(-y / 0.31);
      for (let i = 0; i < n; i++)
        base.box(
          u,
          y * (1 - (i + 0.5) / n),
          v,
          0.516,
          -y / n + 0.008,
          0.56,
          stone[(i + 1) % 4],
          roll() * 0.074,
        );
    }
  };
  for (const i of [-1, 0, 1]) {
    for (const j of [-1, 0, 1]) pier(i * 2.008, j * 1.91);
    base.box(i * 2.008, -0.221, 0, 0.245, 0.307, 4.37, pitch);
    base.box(0, -0.224, i * 1.89, 4.49, 0.265, 0.306, oak);
  }
  if (!marsh)
    for (const k of sides)
      for (let i = 0; i < 5; i++) {
        const dx = k * 2.05,
          dz = (i - 2) * 0.806;
        for (let j = 0; j < Math.ceil(-dark(dx, dz) / 0.332); j++)
          base.box(dx, -0.32 - j * 0.332, dz, 0.285, 0.345, 0.81, stone[(i + j) % 4]);
        for (let j = 0; j < Math.ceil(-dark(dz, dx) / 0.332); j++)
          base.box(dz, -0.32 - j * 0.332, dx, 0.822, 0.345, 0.31, stone[(i + j * 3) % 4]);
      }
  else
    for (const k of sides) {
      base.rail([-2, -0.18, k * 2], [1.96, -0.78, k * 2], 0.122, 0.106, oak);
      base.rail([2, -0.18, k * 2], [-1.96, -0.78, k * 2], 0.122, 0.106, oak);
    }
  for (let i = 0; i < 13; i++)
    base.box(0, -0.074, (i - 6) * 0.331, 2 * width, 0.148, 0.324, timber[(i * 3) % 4]);
  const rise = max(0.07, floor - ground(x, z + 3));
  for (let i = 0; i < 4; i++) {
    const v = 2.293 + i * 0.245,
      y = (-(i + 1) * rise) / 4;
    base.box(-0.35, y - 0.077, v, 1.49, 0.149, 0.263, i === 3 ? pitch : oak);
    for (const k of sides) {
      const u = -0.35 + 0.61 * k;
      base.box(u, (dark(u, v) + y) / 2, v, 0.118, y - dark(u, v), 0.2, pitch);
    }
  }
  for (const k of sides) {
    post(base, 2.025 * k, -1.925, 1.17, 0.157);
    post(base, 2.025 * k, 1.925, 0.98, 0.137);
    base.rail([k * 2.025, 0.81, 1.92], [k * 2.025, 0.81, -1.92], 0.081, 0.107, oak);
    for (const v of [-1.925, 1.925])
      for (const h of [0.739, 0.835])
        base.beam([2.025 * k, h, v], [2.025 * k, h + 0.061, v], 0.164, 0.166, bronze, 8);
  }
  // The first glimpse is the remnant of the old roof, its broken spar
  // and a weather-beaten sign. The deck stays when the crew returns.
  for (const k of sides) {
    post(ruin, k * 1.87, -1.694, k < 0 ? 3.46 : 1.674, 0.16, oak);
    ruin.rail([k * 1.87, k < 0 ? 2.46 : 1.37, -1.695], [k * 0.73, 0.05, -1.71], 0.171, 0.14, pitch);
    ruin.rail([k * 1.83, 0.049, 1.691], [k * 1.83, 1.139, -1.62], 0.152, 0.123, timber[2]);
  }
  for (let i = 0; i < 7; i++) {
    const v = -1.22 + 0.322 * i;
    ruin.rail(
      [-1.75, 0.26 + 0.08 * i, v],
      [0.77 + 0.48 * roll(), 0.066, v + 0.292 * sin(i)],
      0.31,
      0.132,
      timber[i % 4],
    );
  }
  ruin.rail([-2.13, 3.17, -1.69], [1.74, 0.079, -0.279], 0.221, 0.214, pitch);
  ruin.rail([-2.07, 2.86, -1.68], [-0.22, 2.86, -1.68], 0.171, 0.199, oak);
  ruin.box(-1.089, 2.136, -1.608, 0.94, 0.969, 0.14, pine);
  sigil(ruin, -1.09, 2.18, -1.512, 0.74, 0xc9a05b, 1);
  for (const u of [-1.421, -0.748]) ruin.beam([u, 2.578, -1.621], [u, 2.91, -1.621], 0.023, 0.023, bronze, 5);

  const glass = (u: number, v: number, y: number) => {
    walls.box(u, y, v, 0.94, 1.24, 0.132, tar);
    for (const k of sides)
      for (const j of sides)
        lit.box(u + 0.186 * k, y + 0.235 * j, v + 0.075, 0.299, 0.382, 0.026, j > 0 ? 0xffc35d : 0xffe09c);
    for (const k of sides) {
      walls.box(u, y + 0.57 * k, v + 0.06, 1.08, 0.102, 0.194, oak);
      walls.box(u + 0.431 * k, y, v + 0.069, 0.089, 1.07, 0.085, bronze);
    }
  };
  const light = (u: number, v: number, h: number) => {
    walls.rail([u, h + 0.41, v - 0.311], [u, h + 0.41, v + 0.145], 0.104, 0.083, pitch);
    walls.beam([u, h + 0.184, v], [u, h + 0.42, v], 0.024, 0.024, bronze);
    lantern(walls, lit, u, h, v, 1.08);
  };
  function barrel(u: number, v: number, parent: Forge) {
    parent.loft(
      oak,
      [
        [0, 0.314, 0.314, u, v],
        [0.369, 0.361, 0.361, u, v],
        [0.809, 0.313, 0.313, u, v],
      ],
      10,
    );
    for (const h of [0.09, 0.647]) parent.beam([u, h, v], [u, h + 0.086, v], 0.35, 0.344, iron, 10);
    parent.beam([u, 0.816, v], [u, 0.829, v], 0.268, 0.268, endgrain, 10);
  }
  function pile(u: number, v: number) {
    for (let row = 0; row < 4; row++)
      for (let i = 0; i < 4 - row; i++) {
        const X = u + (i - 1.5 + row * 0.5) * 0.239,
          y = 0.12 + row * 0.224,
          reach = v + 0.37 + 0.076 * roll();
        crew.beam([X, y, v - 0.37], [X, y, reach], 0.128, 0.127, pitch, 8);
        crew.beam([X, y, reach], [X, y, reach + 0.012], 0.101, 0.101, endgrain, 8);
      }
  }
  let mast: Point, chimney: Point | undefined, axle: Point | undefined;
  if (snow) {
    // Pinewatch. An octagonal log house with a deep two-course snow
    // skirt. Break the roof line with the rotating wind cups and flue.
    const facets = 8,
      center = -0.392;
    const ring = (i: number, h: number, r: number): Point => {
      const a = ((i + 0.5) * PI) / 4;
      return [r * sin(a), h, center + r * cos(a)];
    };
    for (let i = 0; i < facets; i++) {
      for (let j = 0; j < 11; j++) {
        const r = 1.77 + 0.024 * sin(j * 2);
        walls.rail(
          ring(i, 0.139 + j * 0.268, r),
          ring(i + 1, 0.139 + j * 0.268, r),
          0.249,
          0.273,
          j % 3 ? 0x6a4130 : 0x7e4b2f,
        );
      }
      const [u, , v] = ring(i, 0, 1.867);
      post(walls, u, v, 3.361, 0.164, pitch);
      for (const h of [0.42, 2.51, 2.764])
        walls.beam([u, h, v], [u, h + 0.101, v], 0.184, 0.184, h === 2.764 ? bronze : iron, 8);
      roof.rail(ring(i, 2.65, 1.878), ring(i, 3.24, 2.542), 0.161, 0.138, oak);
      for (const [y, r, y2, r2, n] of [
        [3.19, 2.614, 4.386, 1.532, 4],
        [4.358, 1.886, 6.923, 0.169, 7],
      ]) {
        for (let j = 0; j < n; j++) {
          const p = (t: number, H = 0): Point => ring(i, y + (y2 - y) * t + H, r + (r2 - r) * t);
          const q = (t: number, H = 0): Point => ring(i + 1, y + (y2 - y) * t + H, r + (r2 - r) * t);
          const a = j / n,
            b = (j + 1) / n;
          const snow = j === 0 || roll() > 0.29,
            lip = snow ? 0.128 : 0.08;
          const tint = snow ? (j % 2 ? 0xb5ccd6 : 0xa3bece) : 0x36536b;
          roof.quad(p(a, lip), q(a, lip), q(b), p(b), tint);
          roof.quad(p(a), q(a), q(a, lip), p(a, lip), snow ? 0x85a3bb : iron);
        }
        roof.beam(ring(i, y, r), ring(i, y2, r2), 0.093, 0.064, 0x77513a);
        roof.rail(ring(i, y - 0.049, r), ring(i + 1, y - 0.049, r), 0.13, 0.21, pitch);
        roof.rail(ring(i, y + 0.036, r + 0.064), ring(i + 1, y + 0.036, r + 0.064), 0.043, 0.063, brass);
      }
    }
    for (let i = -2; i <= 2; i++)
      walls.box(0.221 * i, 1.243, 1.398, 0.213, 2.462, 0.067, i % 2 ? 0x2b4a65 : 0x355575);
    for (const h of [0.156, 0.934, 2.382]) walls.box(0, h, 1.45, 1.125, 0.087, 0.084, oak);
    walls.hoop(0.413, 0.782, 1.52, 0.094, 0.022, brass, 8);
    glass(0, 1.44, 1.695);
    for (const u of [-1.23, 1.23]) {
      walls.rail(
        [0.627 * Math.sign(u), 2.434, 1.366],
        [1.773 * Math.sign(u), 2.434, 0.249],
        0.108,
        0.108,
        0x507593,
      );
      walls.rail(
        [0.573 * Math.sign(u), 1.056, 1.344],
        [1.691 * Math.sign(u), 1.056, 0.301],
        0.119,
        0.079,
        0x507593,
      );
    }
    light(1.616, 0.943, 2.077);
    pile(-1.376, 1.038);
    roof.beam([1.377, 3, -0.897], [1.377, 5.739, -0.897], 0.173, 0.158, iron, 9);
    roof.beam([1.377, 5.608, -0.897], [1.377, 5.756, -0.897], 0.228, 0.228, bronze, 9);
    chimney = [1.377, 5.76, -0.897];
    walls.beam([-1.819, 0.012, -0.409], [-1.819, 6.874, -0.409], 0.096, 0.069, oak);
    axle = [-1.819, 6.885, -0.409];
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * PI) / 3,
        u = sin(a) * 0.701,
        v = cos(a) * 0.701;
      rotor.beam([0, 0, 0], [u, 0, v], 0.034, 0.024, brass);
      rotor.oval(u, 0, v, 0.183, 0.153, 0.181, bronze, 7);
    }
    rotor.beam([0, -0.137, 0], [0, 0.281, 0], 0.113, 0.034, brass, 7);
    mast = [0, 8.286, center];
  } else if (marsh) {
    // Salt House. Tide stains on the piles, overlapping painted planks
    // and a long swept ridge ending in the carved prow of the ferry.
    for (const k of sides) {
      for (const j of [-1.93, 0.368]) post(walls, k * 1.962, j, 3.055, 0.164);
      for (let i = 0; i < 12; i++) {
        const c = [0x375d5d, 0x305351, 0x456966, 0x386159][i % 4];
        walls.box(k * 1.944, 0.131 + i * 0.244, -0.78, 0.116, 0.239, 2.331, c);
        walls.box(0, 0.131 + i * 0.244, k < 0 ? -1.939 : 0.374, 3.839, 0.239, 0.124, c);
      }
      walls.rail([k * 1.935, 0.133, -1.945], [k * 1.935, 2.87, 0.373], 0.137, 0.124, pitch);
      walls.rail([k * 1.914, 0.141, 0.464], [k * 1.708, 2.836, 0.464], 0.125, 0.13, oak);
    }
    for (const v of [-1.963, 0.464]) {
      walls.box(0, 2.968, v, 4.182, 0.266, 0.227, oak);
      for (const k of sides) {
        walls.tri([0, 5, v], [0, 3.05, v], [k * 2, 3.05, v], pine);
        for (let i = 1; i < 5; i++) {
          const a = 0.373 * i;
          walls.box(k * a, 4 - a * 0.5, v, 0.332, 2 - a, 0.121, i % 2 ? 0x255055 : 0x3d6668);
        }
      }
    }
    walls.box(0, 1.134, 0.494, 1.183, 2.268, 0.122, pitch);
    for (let i = -2; i <= 2; i++)
      walls.box(i * 0.195, 1.077, 0.577, 0.188, 2.141, 0.085, timber[(i + 4) % 4]);
    for (const u of [-1.18, 1.18]) glass(u, 0.514, 1.69);
    walls.box(0.346, 1.098, 0.648, 0.094, 0.087, 0.132, brass);
    for (const h of [0.292, 1.944]) walls.box(0, h, 0.661, 1.026, 0.099, 0.061, pitch);
    for (const k of sides) {
      const p = (u: number, v: number, dy = 0): Point => [
        k * u,
        5.033 - 0.945 * u + 0.043 * u * u + 0.17 * (v + 0.609) ** 2 + dy,
        v,
      ];
      // The edges carry a dark return under the staggered courses.
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < 9; j++) {
          const a = i * 0.375,
            b = a + 0.391 + 0.062 * roll(),
            c = -2.575 + j * 0.447,
            d = c + 0.439;
          const tint = [0x34554d, 0x3e6458, 0x4e7564, 0x447166][Math.floor(roll() * 4)];
          roof.quad(p(a, c), p(a, d), p(b, d, 0.08), p(b, c, 0.08), tint);
          roof.quad(p(b, c, 0.08), p(b, d, 0.08), p(b, d, -0.021), p(b, c, -0.021), pine);
        }
      for (const v of [-2.571, 1.45]) {
        const beam = (u: number, q: number, h: number, col: number, r: number) =>
          roof.rail(p(u, v, h), p(q, v, h), r, r, col);
        beam(0, 1.3, 0, oak, 0.218);
        beam(1.3, 2.84, 0, oak, 0.218);
        beam(0.021, 1.31, 0.129, salt, 0.069);
        beam(1.31, 2.761, 0.129, salt, 0.069);
        roof.beam(p(2.54, v), p(2.941, v, 0.756), 0.147, 0.064, pitch, 7);
        roof.beam(p(2.897, v, 0.692), p(2.993, v, 0.903), 0.088, 0.044, brass);
        roof.rail(p(0.433, v, 0.227), p(-0.55, v, -0.195), 0.141, 0.172, oak);
      }
      for (let j = 0; j < 9; j++) {
        const c = -2.578 + j * 0.447,
          d = c + 0.451;
        roof.rail(p(2.58, c), p(2.58, d), 0.159, 0.22, pitch);
        if (k === 1) roof.rail(p(0, c, 0.125), p(0, d, 0.125), 0.202, 0.179, oak);
      }
    }
    // A tide clock above the door, driven by the same day as the sundial.
    walls.beam([0, 3.904, 0.408], [0, 3.904, 0.61], 0.663, 0.661, bronze, 16);
    walls.beam([0, 3.904, 0.61], [0, 3.904, 0.653], 0.561, 0.56, salt, 16);
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6;
      if (i >= 6)
        walls.tri(
          [0, 3.904, 0.656],
          [0.546 * cos(a), 3.904 + 0.546 * sin(a), 0.656],
          [0.546 * cos(a + PI / 6), 3.904 + 0.546 * sin(a + PI / 6), 0.656],
          0x67959a,
        );
      walls.beam(
        [0.46 * cos(a), 3.904 + 0.46 * sin(a), 0.659],
        [0.53 * cos(a), 3.904 + 0.53 * sin(a), 0.659],
        0.022,
        0.023,
        pine,
        5,
      );
    }
    axle = [0, 3.904, 0.69];
    rotor.rail([0, -0.133, 0], [0, 0.431, 0], 0.045, 0.057, red);
    rotor.oval(0, 0, 0, 0.079, 0.083, 0.042, tar, 7);
    light(-0.696, 1, 2.451);
    barrel(-1.563, 1.354, walls);
    barrel(1.627, 0.958, walls);
    barrel(1.381, 1.606, crew);
    // A smoker's rail and the silver sides of the morning catch.
    for (const u of [-1.853, -0.951]) post(crew, u, 1.729, 2.11, 0.062);
    crew.rail([-1.945, 2.06, 1.729], [-0.861, 2.06, 1.729], 0.069, 0.082, oak);
    for (let i = 0; i < 4; i++) {
      const u = -1.731 + i * 0.221,
        y = 1.667 + 0.051 * sin(i * 2.6);
      crew.beam([u, y, 1.728], [u, 2.088, 1.728], 0.012, 0.012, 0xe3bb81, 4);
      crew.loft(
        i % 2 ? 0x88b3af : 0x648e92,
        [
          [y - 0.226, 0.037, 0.022, u, 1.721],
          [y - 0.103, 0.071, 0.057, u, 1.734],
          [y + 0.026, 0.078, 0.049, u, 1.721],
          [y + 0.186, 0.022, 0.017, u, 1.693],
        ],
        7,
      );
      crew.tri([u - 0.074, y + 0.262, 1.683], [u + 0.07, y + 0.255, 1.692], [u, y + 0.109, 1.701], 0x496d7a);
      crew.oval(u, y - 0.148, 1.763, 0.018, 0.018, 0.009, tar, 5);
    }
    mast = [0, 7.369, -0.569];
  } else {
    // Cliff Forge. One side open to the air. The timber leans into the
    // rising crags while the masonry draws a separate square silhouette.
    for (const k of sides) {
      for (const v of [-1.805, 1.212]) {
        post(walls, k * 1.923, v, 3.143 + v * 0.277, 0.177);
        walls.rail([k * 1.902, 1.889, v], [k * 0.868, 2.996 + v * 0.277, v], 0.124, 0.159, oak);
      }
      walls.rail([k * 1.927, 2.45, -2], [k * 1.927, 3.549, 1.846], 0.241, 0.242, pitch);
      for (let i = 0; i < 5; i++)
        walls.box(k * 1.911, 0.159 + i * 0.292, -0.521, 0.173, 0.284, 2.724, timber[(i + 1) % 4]);
    }
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 5; i++)
        walls.box((i - 2) * 0.761, j * 0.329 + 0.158, -1.808, 0.749, 0.321, 0.308, stone[(i + j * 2) % 4]);
    for (let i = 0; i < 3; i++) {
      const h = i * 0.343 + 0.213;
      walls.box(-0.912, h, -0.493, 1.673, 0.346, 1.636, stone[i]);
      walls.box(-0.917, h, -0.492, 1.729, 0.071, 1.679, i === 2 ? bronze : iron);
    }
    walls.box(-0.913, 1.058, -0.442, 1.842, 0.186, 1.861, iron);
    for (const u of [-1.601, -0.214]) walls.box(u, 1.503, -0.36, 0.243, 0.971, 1.282, stone[0]);
    walls.box(-0.912, 1.556, -0.934, 1.349, 0.841, 0.265, tar);
    for (let j = 0; j < 4; j++)
      walls.box(-0.912, 2.046 + j * 0.246, -0.524, 1.788 - 0.162 * j, 0.249, 1.568 - 0.145 * j, iron);
    for (let j = 0; j < 12; j++) {
      const a = 0.976 - j * 0.019;
      for (const k of sides)
        walls.box(
          -0.912 + a * 0.251 * k,
          3.122 + j * 0.331,
          -0.524,
          a * 0.488,
          0.322,
          a,
          stone[(j + k + 4) % 4],
          0.012 * roll(),
        );
    }
    for (const h of [3.997, 4.999, 6.227, 6.86])
      walls.box(-0.912, h, -0.524, 1.02, 0.146, 1.04, h === 6.86 ? bronze : iron);
    chimney = [-0.912, 6.914, -0.524];
    for (let i = 0; i < 11; i++) {
      const u = -0.912 + (0.79 * roll() - 0.395),
        v = 0.289 - roll();
      lit.rock(u, 1.178, v, 0.206, 0.162, 0.143, 0xf65c24, i, 1, 0xffc33b);
      lit.beam(
        [u, 1.196, v],
        [u + 0.067, 1.362 + 0.434 * roll(), v - 0.096],
        0.116,
        0.008,
        i % 2 ? 0xff7521 : 0xffd967,
      );
    }
    for (let i = 0; i < 8; i++) {
      const v = i * 0.52 - 2.276;
      for (let j = 0; j < 9; j++) {
        const u = (j - 4) * 0.56;
        if (Math.abs(u + 0.912) < 0.639 && Math.abs(v + 0.524) < 0.734) continue;
        const y = 3.243 + 0.284 * v;
        roof.rail([u, y, v - 0.07], [u, y + 0.101, v + 0.538], 0.553, 0.101, i % 3 ? 0x603d3e : 0x78453a);
      }
    }
    for (const v of [-2.217, 1.966])
      roof.rail([-2.639, 3.19 + 0.284 * v, v], [2.633, 3.19 + 0.284 * v, v], 0.211, 0.244, oak);
    for (const k of sides)
      roof.rail([2.476 * k, 2.546, -2.274], [2.476 * k, 3.723, 1.972], 0.135, 0.182, bronze);
    for (let j = -4; j <= 4; j++) {
      const x = 0.486 * j;
      roof.quad(
        [x - 0.242, 3.71, 2.048],
        [x + 0.242, 3.71, 2.048],
        [x + 0.242, 3.426, 2.126],
        [x - 0.242, 3.426, 2.126],
        j % 2 ? red : 0xc05731,
      );
      roof.tri(
        [x - 0.242, 3.426, 2.126],
        [x + 0.242, 3.426, 2.126],
        [x, 3.313, 2.176],
        j % 2 ? 0x7c2e1e : 0xe6973a,
      );
    }
    light(1.918, 1.55, 2.312);
    pile(1.231, -0.816);
    barrel(1.557, 1.416, walls);
    for (let i = 0; i < 7; i++) {
      const u = 0.45 + i * 0.142;
      crew.rail(
        [u, 0.04, -1.346],
        [u, 2.557 + sin(i * 4) * 0.18, -1.582],
        0.116,
        0.103,
        i % 2 ? iron : 0x70616a,
      );
    }
    mast = [1.923, 7.534, 1.212];
  }
  return { base, ruin, walls, roof, crew, rotor, lit, mast, chimney, axle, floor };
}
