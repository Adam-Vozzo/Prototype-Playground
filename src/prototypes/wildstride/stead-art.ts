import * as T from 'three';
import {
  Forge,
  lantern,
  group,
  knot,
  oak,
  iron,
  tar,
  pitch,
  endgrain,
  brass,
  bronze,
  cord,
  patina,
} from './crossing-craft';
import { ground, rng } from './geography';
import { sigil, type Point } from './mesh';
import type { Valley } from './roam';
import { kitchenGarden } from './kitchen-garden';
import { lodgeColours } from './lodge-colours';
import { climate } from './seasons';

const { sin, cos, PI } = Math;
const stone = [0x71605b, 0x876e62, 0x67585a, 0x5f5b5b, 0x78645b];
const pine = [0xa05e39, 0x934932, 0xb87546, 0xac6441, 0x8b452f];
const shingle = [0x355350, 0x375751, 0x435751, 0x3f6559, 0x476058];
const cloth = 0xcda872,
  braid = 0xecce89,
  madder = 0x993e30;
const height = ground(0, 100);
const earth = (x: number, z: number) => ground(x, z + 100) - height;
const fireX = -0.24,
  fireZ = 0.04;

// Coordinates are relative to the porch. The hill falls to the right, so
// a dry-stone sill supports a level floor while the apron follows the land.
function foundation(b: Forge) {
  const r = rng(3039);
  b.box(0, -0.14, -2.14, 3.68, 1.05, 2.45, 0x45393d);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 8; j++) {
        const x = (j - 3.5) * 0.469;
        b.box(
          x,
          i * 0.218 - 0.432,
          -2.14 + side * 1.235,
          0.45,
          0.2,
          0.21 + 0.06 * r(),
          stone[Math.floor(r() * 5)],
          r() * 0.03,
        );
      }
      for (let j = 0; j < 5; j++)
        b.box(
          side * 1.86,
          i * 0.218 - 0.43,
          -3.14 + j * 0.504,
          0.24 + 0.04 * r(),
          0.203,
          0.485,
          stone[Math.floor(r() * 5)],
        );
    }
    for (const z of [-3.18, -1.06]) {
      b.box(side * 1.75, 0.474, z, 0.37, 0.285, 0.38, stone[3]);
      b.box(side * 1.75, 0.63, z, 0.44, 0.087, 0.46, 0x978674);
    }
    for (let j = 0; j < 5; j++) {
      const x = side * 1.82;
      b.rock(x, 0.363, -3.04 + j * 0.497, 0.251, 0.118, 0.28, stone[j], r(), 1, 0x797550);
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8,
      x = fireX + 0.485 * cos(a),
      z = fireZ + 0.435 * sin(a);
    b.rock(
      x,
      0.023,
      z,
      0.117 + r() * 0.03,
      0.22 + r() * 0.06,
      0.123 + r() * 0.039,
      stone[i % 5],
      a,
      0.91,
      stone[(i + 2) % 5],
    );
  }
  b.beam([fireX, -0.13, fireZ], [fireX, 0.1, fireZ], 0.48, 0.44, 0x332931, 14);
  for (let i = 0; i < 7; i++)
    b.rock(fireX + 0.25 * cos(i), 0.125, fireZ + 0.25 * sin(i), 0.134, 0.088, 0.17, tar, i * 0.8);
  // A cord and chopping stump are left over from the previous occupant.
  const cut = -1.45;
  b.beam([cut, -0.04, 0.025], [cut, 0.54, 0.025], 0.275, 0.233, pitch, 10);
  b.beam([cut, 0.54, 0.025], [cut, 0.57, 0.025], 0.211, 0.213, 0xebbd7f, 10);
}

function leanTo(b: Forge) {
  // Bent canvas, a stitched fly and the rolled sleeping bag can all be
  // seen from the work side. The low roof slopes away from the fire.
  for (const side of [-1, 1]) {
    const x = side * 1.75;
    b.beam([x, 0.58, -1.06], [x, 2.85, -1.06], 0.114, 0.092, oak, 8);
    b.beam([x, 0.58, -3.18], [x, 1.52, -3.18], 0.118, 0.086, oak, 8);
    b.beam([x, 1.32, -3.48], [x, 2.88, -0.78], 0.097, 0.08, pitch);
    b.beam([x, 1.77, -1.06], [x, 2.42, -1.72], 0.068, 0.065, oak);
    for (let j = 0; j < 4; j++) {
      const y = 2.59 + j * 0.039;
      b.beam([x, y, -1.06], [x, y + 0.034, -1.06], 0.126, 0.125, j === 3 ? braid : cord);
    }
  }
  b.beam([-2.02, 2.75, -1.03], [2.02, 2.75, -1.03], 0.092, 0.09, oak);
  for (let j = 0; j < 9; j++) b.box((j - 4) * 0.396, 0.438, -2.137, 0.387, 0.112, 2.43, pine[j % 5]);
  for (let j = 0; j < 5; j++) b.box(0, 0.602 + j * 0.187, -3.23, 3.57, 0.167, 0.152, pine[j]);
  for (let j = 0; j < 3; j++) {
    const x = j * 0.355 - 1.17;
    b.box(x, 0.618, -2.123, 0.359, 0.213, 1.85, j === 1 ? 0xc58f55 : madder);
    b.box(x, 0.73, -2.43, 0.356, 0.011, 0.08, braid);
  }
  b.oval(-0.786, 0.795, -2.82, 0.54, 0.15, 0.29, cloth);
  b.beam([0.29, 0.732, -1.42], [1.38, 0.732, -1.42], 0.24, 0.25, cord, 10);
  for (const x of [0.51, 1.12]) b.beam([x, 0.732, -1.42], [x + 0.11, 0.732, -1.42], 0.252, 0.252, pitch, 10);
  const at = (i: number, j: number): Point => {
    const x = (i - 5) * 0.41,
      f = j / 5;
    return [x, 1.39 + 1.6 * f - 0.13 * sin(PI * f) - 0.163 * (1 - ((i - 5) / 5) ** 2), -3.58 + f * 2.97];
  };
  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < 5; j++)
      b.smoothQuad(
        at(i, j),
        at(i, j + 1),
        at(i + 1, j + 1),
        at(i + 1, j),
        i === 0 || i === 9 ? madder : i % 2 ? 0x54766b : 0x5d8174,
      );
    const a = at(i, 5),
      c = at(i + 1, 5);
    const d: Point = [(a[0] + c[0]) * 0.5, (a[1] + c[1]) * 0.5 - 0.279, a[2] + 0.024];
    b.tri(a, c, d, i % 2 ? 0xb04f36 : madder);
    b.rail(a, c, 0.044, 0.042, braid);
    if (i > 0) for (let j = 0; j < 5; j++) b.rail(at(i, j), at(i, j + 1), 0.022, 0.024, pitch);
  }
}

function workbench(b: Forge) {
  for (const x of [-1.996, -0.986]) {
    for (const z of [-0.46, 0.303]) b.box(x, 0.52, z, 0.164, 1.23, 0.166, oak);
    b.rail([x, 0.42, -0.45], [x, 0.99, 0.326], 0.097, 0.1, endgrain);
    b.box(x, 1.296, -0.46, 0.144, 1.428, 0.121, pitch);
  }
  b.box(-1.505, 0.898, 0.327, 1.284, 0.207, 0.111, pitch);
  for (let j = 0; j < 3; j++) {
    b.box(-1.504, 1.1, j * 0.305 - 0.366, 1.475, 0.163, 0.296, pine[j + 2]);
    b.box(-1.5, 1.431 + j * 0.197, -0.485, 1.453, 0.188, 0.088, pine[j]);
  }
  // Upright adze, mallet and frame saw on their hooks.
  for (const s of [-1, 1]) {
    const x = -1.5 + s * 0.358;
    b.rail([x - 0.099 * s, 1.316, -0.373], [x, 1.955, -0.373], 0.071, 0.063, endgrain);
    b.box(x, 1.882, -0.36, 0.323, 0.139, 0.147, s === 1 ? iron : oak);
    if (s === 1) b.box(x + 0.108, 1.793, -0.36, 0.12, 0.211, 0.13, 0x97aaba);
    b.box(x, 1.594, -0.304, 0.131, 0.073, 0.058, bronze);
  }
  b.rail([-1.59, 1.74, -0.34], [-1.46, 1.277, -0.34], 0.108, 0.03, 0xc1c8c0);
  b.box(-1.61, 1.77, -0.337, 0.166, 0.103, 0.078, iron);
  b.box(-1.4, 1.209, 0.017, 0.76, 0.055, 0.365, 0xe3bc80, 0.112);
  b.box(-1.211, 1.258, 0.062, 0.3, 0.066, 0.111, iron, -0.32);
  b.box(-1.887, 1.182, 0.354, 0.219, 0.302, 0.206, iron);
  b.beam([-2.09, 1.158, 0.483], [-1.64, 1.158, 0.483], 0.032, 0.032, brass);
  // A shelf on the downhill legs supports the offcuts beside the stump.
  b.box(-1.073, 0.371, -0.066, 0.481, 0.087, 0.837, pitch);
  for (let i = 0; i < 3; i++)
    b.box(-1.093, 0.453 + i * 0.078, -0.029, 0.384, 0.078, 0.427, pine[i], 0.12 * i);
}

function smoker(b: Forge) {
  for (const k of [-1, 1]) {
    const x = 1.469 + k * 0.569;
    for (const z of [-0.47, 0.242]) b.beam([x, -0.44, z], [x, 2.155, -0.08], 0.079, 0.052, pitch, 7);
    for (let i = 0; i < 4; i++)
      b.beam(
        [x, 1.882 + i * 0.041, -0.067],
        [x, 1.921 + i * 0.041, -0.067],
        0.105,
        0.105,
        i % 2 ? cloth : braid,
        8,
      );
  }
  b.beam([0.684, 1.943, -0.081], [2.231, 1.943, -0.081], 0.075, 0.063, oak);
  b.beam([0.81, 0.876, -0.021], [2.16, 0.876, -0.021], 0.054, 0.056, oak);
  for (let i = 0; i < 5; i++) {
    const x = 0.999 + 0.228 * i,
      y = 1.765 - (i % 2) * 0.121;
    b.beam([x, 1.997, -0.091], [x, y, -0.051], 0.021, 0.018, cloth, 5);
    for (let j = 0; j < 3; j++) {
      const u = x + 0.061 * (j % 2 ? 1 : -1);
      b.oval(u, y - 0.165 - j * 0.079, -0.046, 0.07, 0.157, 0.062, j % 2 ? 0x858438 : 0x526137, 6);
      b.oval(
        x + 0.046 * cos(j * 3),
        y - 0.299 - 0.066 * j,
        0.039,
        0.068,
        0.077,
        0.068,
        i % 2 ? 0xcf4631 : 0xeb8533,
        7,
      );
    }
    b.beam([x, y - 0.071, -0.062], [x, y, -0.062], 0.053, 0.036, 0xf7c77b, 7);
  }
}

function lodge(b: Forge, lights: Forge) {
  const r = rng(772);
  const eave = 2.93;
  b.box(0, 1.646, -2.126, 3.62, 2.468, 2.25, tar);
  // Notched pine logs meet in alternating courses. Reveal the end grain
  // and keep the sill on the same foundation as the old tent.
  for (const side of [-1, 1]) {
    const z = -2.137 + 1.182 * side;
    for (let i = 0; i < 12; i++) {
      const y = 0.522 + 0.208 * i;
      b.box(0, y, z, 3.932, 0.19, 0.18, pine[i % 5]);
      b.box(1.783 * side, y, -2.127, 0.212, 0.192, 2.768, pine[(i + 2) % 5]);
      b.box(1.783 * side, y, -2.127 + 1.39, 0.198, 0.164, 0.023, 0xc79258);
    }
    // Cross-mullioned casement on the long walls.
    const wall = side * 1.952;
    b.box(wall, 1.873, -2.151, 0.151, 1.221, 1.297, pitch);
    lights.box(wall + 0.082 * side, 1.895, -2.151, 0.027, 1.013, 1.071, 0xffb657);
    for (const j of [-1, 0, 1]) {
      b.box(wall + 0.11 * side, 1.895, -2.151 + j * 0.536, 0.13, 1.137, 0.071, pitch);
      b.box(wall + 0.123 * side, 1.895 + j * 0.504, -2.151, 0.136, 0.068, 1.209, pitch);
    }
    b.box(wall + 0.151 * side, 1.283, -2.151, 0.324, 0.132, 1.49, oak);
    b.box(0, eave, z, 4.1, 0.213, 0.33, pitch);
    b.tri([-1.91, eave, z], [0, 4.631, z], [1.91, eave, z], pitch);
    for (let i = -6; i <= 6; i++) {
      const x = 0.284 * i,
        h = 1.666 - 0.849 * Math.abs(x);
      b.box(x, eave + h / 2, z + 0.078 * side, 0.273, h, 0.122, i % 2 ? madder : 0x853128);
    }
    b.box(0, 3.026, z + 0.13 * side, 4.064, 0.056, 0.116, endgrain);
  }
  for (const side of [-1, 1]) {
    const roof = (x: number) => 4.82 - 0.864 * x + 0.056 * x * x;
    const at = (x: number, z: number, dy = 0): Point => [x * side, roof(x) + dy, z];
    const depth = 3.264;
    for (let i = 0; i < 7; i++) {
      const x = 0.324 * i,
        w = x + 0.325;
      b.quad(at(x, -3.638), at(w, -3.638), at(w, -0.39), at(x, -0.39), tar);
      for (let j = 0; j < 9; j++) {
        const u = -3.62 + (depth * j) / 9,
          v = u + depth / 9,
          edge = w + r() * 0.058 + 0.045;
        b.quad(
          at(x, u, 0.035),
          at(edge, u + 0.017, 0.084),
          at(edge, v - 0.022, 0.084),
          at(x, v, 0.035),
          shingle[Math.floor(r() * 5)],
        );
        b.quad(
          at(edge, u + 0.017, 0.084),
          at(edge, u + 0.017, -0.015),
          at(edge, v - 0.022, -0.015),
          at(edge, v - 0.022, 0.084),
          0x283c39,
        );
      }
    }
    b.rail(at(2.252, -3.669), at(2.252, -0.325), 0.135, 0.186, pitch);
    for (const z of [-3.586, -0.379]) {
      // Upturned windsills with brass beaks above both ends of the ridge.
      b.rail(at(2.29, z, -0.052), at(0.956, z, -0.051), 0.171, 0.19, oak);
      b.rail(at(0.956, z, -0.051), at(-0.337, z, -0.065), 0.171, 0.19, oak);
      b.rail(at(-0.337, z, -0.065), at(-0.578, z, 0.024), 0.175, 0.19, endgrain);
      b.rail(at(-0.578, z, 0.024), at(-0.592, z, 0.219), 0.168, 0.166, bronze);
      b.rail(at(-0.592, z, 0.219), at(-0.466, z, 0.422), 0.143, 0.11, brass);
    }
  }
  b.rail([0, 4.855, -3.676], [0, 4.855, -0.318], 0.21, 0.17, bronze);
  // The aperture echoes the ranger's lantern. Small squares of amber
  // glass read in fog, and at a distance the two windows merge into one.
  b.beam([0, 3.665, -0.818], [0, 3.665, -0.685], 0.518, 0.525, tar, 16);
  b.hoop(0, 3.665, -0.668, 0.441, 0.038, brass);
  lights.beam([0, 3.665, -0.721], [0, 3.665, -0.65], 0.388, 0.388, 0xffc052, 16);
  for (const k of [-1, 1])
    b.rail([-0.293, 3.665 + k * 0.29, -0.619], [0.293, 3.665 - k * 0.29, -0.619], 0.047, 0.072, pitch);
  b.box(-0.46, 1.617, -0.771, 1.251, 2.239, 0.165, pitch);
  for (let i = 0; i < 6; i++)
    b.box(-0.939 + i * 0.193, 1.563, -0.666, 0.187, 2.011, 0.081, i % 2 ? 0x225256 : 0x2c5d60);
  for (const y of [0.689, 2.432]) {
    b.box(-0.451, y, -0.588, 1.117, 0.135, 0.098, tar);
    for (const x of [-0.944, 0.04]) b.oval(x, y, -0.519, 0.044, 0.044, 0.036, brass, 6);
  }
  sigil(b, -0.46, 1.799, -0.517, 0.639, brass, 1);
  b.hoop(-0.013, 1.362, -0.512, 0.088, 0.021, brass, 8);
  b.box(0.991, 1.765, -0.795, 1.066, 1.194, 0.147, tar);
  lights.box(0.991, 1.765, -0.698, 0.836, 0.992, 0.057, 0xffbc57);
  b.box(0.991, 1.765, -0.633, 0.087, 1.156, 0.083, pitch);
  b.box(0.991, 1.765, -0.633, 0.924, 0.086, 0.098, pitch);
  b.box(0.991, 1.18, -0.694, 1.216, 0.125, 0.32, endgrain);
  b.rail([0.312, 2.892, -0.71], [0.312, 2.867, -0.307], 0.093, 0.081, pitch);
  b.beam([0.312, 2.852, -0.326], [0.312, 2.768, -0.326], 0.029, 0.028, bronze);
  lantern(b, lights, 0.312, 2.494, -0.326, 0.964);
  // A tall stone flue gives the upgraded roof an asymmetric silhouette.
  for (let i = 0; i < 10; i++)
    b.box(
      -1.26,
      3.74 + i * 0.187,
      -2.728,
      0.615 + (i % 2) * 0.048,
      0.178,
      0.684 - (i % 2) * 0.068,
      stone[(i + 1) % 5],
    );
  b.box(-1.26, 5.45, -2.728, 0.86, 0.163, 0.872, pitch);
  b.box(-1.26, 5.585, -2.728, 0.712, 0.138, 0.657, stone[2]);
}

function fireplace(b: Forge) {
  b.beam([0.222, -0.07, -0.057], [0.222, 1.38, -0.057], 0.035, 0.049, iron, 6);
  b.rail([0.301, 1.312, -0.057], [-0.397, 1.312, -0.057], 0.061, 0.063, iron);
  b.rail([0.222, 1.01, -0.057], [-0.086, 1.312, -0.057], 0.047, 0.047, iron);
  for (const side of [-1, 1])
    b.beam([fireX, 1.302, -0.057], [fireX + side * 0.258, 0.926, -0.057], 0.021, 0.021, iron);
  b.loft(
    iron,
    [
      [0.589, 0.173, 0.174, fireX, -0.057],
      [0.734, 0.277, 0.268, fireX, -0.057],
      [0.895, 0.239, 0.22, fireX, -0.057],
      [0.951, 0.283, 0.266, fireX, -0.057],
    ],
    12,
  );
  b.beam([fireX, 0.919, -0.057], [fireX, 0.96, -0.057], 0.274, 0.282, bronze, 12);
  b.beam([fireX, 0.96, -0.057], [fireX, 0.963, -0.057], 0.235, 0.24, tar, 12);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257;
    b.beam(
      [fireX + 0.36 * sin(a), 0.173, fireZ + 0.366 * cos(a)],
      [fireX - 0.12 * sin(a), 0.376, fireZ - 0.14 * cos(a)],
      0.086,
      0.055,
      pitch,
      7,
    );
  }
}

function firelight(parent: T.Group, blur: T.Texture) {
  const coals = new Forge(),
    tongues = new Forge();
  for (let i = 0; i < 9; i++) {
    const a = i * 2.381,
      x = 0.207 * sin(a),
      z = 0.212 * cos(a);
    const top = 0.311 + 0.195 * (i % 3) * 0.5;
    coals.oval(x, 0.108, z, 0.113, 0.079, 0.112, i % 2 ? 0xff7816 : 0xffc333, 6);
    tongues.loft(
      i % 3 === 0 ? 0xfff787 : i % 2 ? 0xffb12f : 0xff6d1a,
      [
        [0, 0.084, 0.086, x, z],
        [0.166, 0.104, 0.107, x, z],
        [top, 0.004, 0.009, 0.71 * x + 0.068, z * 0.86],
      ],
      5,
    );
  }
  const embers = group(parent, fireX, 0.167, fireZ);
  knot(embers, coals.finish(true));
  const flame = knot(embers, tongues.finish(true));
  const flash = new T.Sprite(
    new T.SpriteMaterial({
      map: blur,
      color: 0xff8a27,
      blending: T.AdditiveBlending,
      opacity: 0.54,
      depthWrite: false,
    }),
  );
  flash.position.y = 0.2;
  embers.add(flash);
  const sparks = new T.InstancedMesh(
    new T.BoxGeometry(0.026, 0.039, 0.029),
    new T.MeshBasicMaterial({ color: 0xffc14a }),
    10,
  );
  sparks.frustumCulled = false;
  embers.add(sparks);
  const m = new T.Matrix4();
  return (t: number, strength: number) => {
    const glimmer = 0.12 * sin(t * 9) + 0.11 * sin(t * 13.17);
    embers.visible = strength > 0.01;
    embers.scale.setScalar(0.56 + strength * 0.44);
    flame.scale.y = (0.9 + glimmer) * (0.44 + strength * 0.56);
    flame.rotation.y = 0.53 * sin(t * 1.73);
    flash.scale.setScalar((1.89 + glimmer) * strength);
    for (let i = 0; i < sparks.count; i++) {
      const u = (0.52 * t + 0.325 * i) % 1,
        a = 3.44 * i + t + u;
      sparks.setMatrixAt(
        i,
        m
          .makeScale(1 - u, 1 - u, 1 - u)
          .setPosition(u * 0.516 + 0.24 * cos(a), 0.197 + u * 1.378, 0.213 * sin(a)),
      );
    }
    sparks.instanceMatrix.needsUpdate = true;
    return glimmer;
  };
}

function wisps(parent: T.Group, blur: T.Texture, x: number, y: number, z: number, w: number) {
  const smoke = Array.from({ length: 6 }, () => {
    const puff = new T.Sprite(
      new T.SpriteMaterial({
        map: blur,
        color: 0xbac3cf,
        depthWrite: false,
        transparent: true,
      }),
    );
    parent.add(puff);
    return puff;
  });
  return (t: number, wind: number, strength: number) => {
    smoke.forEach((p, i) => {
      const u = (t * 0.261 + i / smoke.length) % 1;
      p.scale.setScalar((0.45 + u * 1.5) * w);
      p.visible = strength > 0.01;
      p.material.opacity = 0.58 * strength * (1 - u) ** 1.6;
      p.position.set(
        x + (u * u * (0.59 + 3.13 * wind) + 0.17 * u * sin(t * 2 + u * 6)) * w,
        y + u * (2.68 - 1.26 * wind) * w,
        z + 0.186 * u * w * cos(t + u * 9),
      );
    });
  };
}

export function steadArt(v: Valley, blur: T.Texture) {
  const root = new T.Group(),
    grain = patina(v.s.seed ^ 0x343f);
  root.name = 'Ranger’s homestead';
  root.userData.site = v.sites.find((p) => p.kind === 'home');
  root.position.set(0, height, 100);
  function model(build: (b: Forge) => void) {
    const out = group(root),
      b = new Forge();
    build(b);
    knot(out, b.mesh(grain));
    return out;
  }
  model((b) => {
    foundation(b);
    for (let i = 0; i < 15; i++) {
      const x = 2.089 * cos(i * 2.43),
        z = 0.459 - 0.114 * i;
      b.rock(x, earth(x, z) - 0.026, z, 0.136, 0.097, 0.147, stone[i % 5], i * 0.21, 0.83, 0x7f834f);
    }
  });
  // The first night is a bedroll under open sky. The lamp and rolled
  // blanket stay on the old sill until the ranger gets a roof over them.
  const lightbox = new Forge();
  const bedding = model((b) => {
    for (let i = 0; i < 10; i++) {
      b.box(0, 0.406, -3.17 + 0.23 * i, 3.29, 0.067, 0.221, pine[(i * 3) % 5]);
    }
    b.box(-0.55, 0.46, -2.06, 1.25, 0.086, 2.08, 0x436664);
    for (const z of [-1.22, -1.33, -2.65]) b.box(-0.55, 0.51, z, 1.24, 0.014, 0.048, braid);
    b.beam([-1.13, 0.655, -2.73], [0.035, 0.655, -2.73], 0.212, 0.212, cloth, 12);
    for (const x of [-0.97, -0.16])
      b.beam([x, 0.655, -2.73], [x + 0.055, 0.655, -2.73], 0.224, 0.224, tar, 10);
    b.beam([1.46, 0.33, -1.5], [1.55, 2.19, -1.63], 0.089, 0.063, oak);
    b.beam([1.69, 2.04, -1.6], [0.8, 2.03, -1.6], 0.058, 0.044, pine[2]);
    b.beam([0.92, 1.996, -1.6], [0.92, 1.74, -1.6], 0.018, 0.018, iron);
    lantern(b, lightbox, 0.92, 1.52, -1.6, 1.05);
    for (let i = 0; i < 4; i++) {
      const x = 0.56 + i * 0.21,
        z = -2.73 + 0.07 * sin(i);
      b.beam([x, 0.566, z], [x, 0.566, z + 0.89], 0.107, 0.11, pine[i], 8);
      b.beam([x, 0.566, z + 0.89], [x, 0.566, z + 0.91], 0.093, 0.092, endgrain, 8);
    }
  });
  knot(bedding, lightbox.finish(true));
  const hearth = model(fireplace);
  const glow = firelight(root, blur),
    lamps = new Forge();
  const cabin = model((b) => lodge(b, lamps));
  const windows = lamps.finish(true);
  cabin.add(windows);
  const colours = lodgeColours(cabin, v, blur);
  const flue = wisps(cabin, blur, -1.26, 5.656, -2.728, 1.13);
  const rack = model(smoker),
    mist = wisps(hearth, blur, fireX, 0.988, -0.057, 0.51);
  const garden = kitchenGarden(root, v, grain);
  // The mallet lands 1.10 m ahead of the ranger at a height of 0.50 m.
  // Set the stock down only while he is working. It travels with him.
  const stock = model((b) => {
    for (const side of [-1, 1]) {
      b.box(side * 0.322, 0.033, -0.958, 0.124, 0.516, 0.362, pitch);
      b.box(side * 0.322, 0.301, -0.962, 0.182, 0.138, 0.561, oak);
    }
    for (let i = 0; i < 3; i++) b.box(0.041, 0.411, -0.773 - 0.192 * i, 1.024, 0.121, 0.184, pine[i + 1]);
    b.box(0.097, 0.481, -0.973, 0.184, 0.019, 0.538, iron);
    for (const z of [-0.788, -1.089]) b.box(0.102, 0.495, z, 0.052, 0.02, 0.058, brass);
  });
  stock.userData.noCutaway = true;
  const buildings = {
    hearth,
    leanTo: model(leanTo),
    bench: model(workbench),
    smoker: rack,
    lodge: cabin,
    garden: garden.plot,
  };
  const phases = (Object.keys(buildings) as (keyof typeof buildings)[]).map((key) => ({
    key,
    object: buildings[key],
    start: -1,
    built: !!v.s.home?.built.includes(key),
  }));
  function update(reduced: boolean, dark: number, light: T.PointLight, hammering: boolean) {
    const { home, x, z, time } = v.s;
    if (!home) return;
    const t = reduced ? 0 : time;
    stock.visible = hammering;
    if (hammering) {
      stock.position.set(x, earth(x, z - 100), z - 100);
      stock.rotation.y = v.s.yaw - PI;
      stock.scale.y = reduced ? 1 : T.MathUtils.smoothstep(v.s.work, -0.016, 0.16);
    }
    const hasRoof = home.built.includes('lodge');
    bedding.visible = !hasRoof && !home.built.includes('leanTo');
    if (bedding.visible && x * x + (z - 100) ** 2 < 27 * 27) {
      light.position.set(0.92, height + 1.56, 98.54);
      light.intensity = 2 + dark * 3;
    }
    for (const phase of phases) {
      const { key, object } = phase;
      const built = home.built.includes(key) && (key !== 'leanTo' || !hasRoof);
      if (built && !phase.built) phase.start = time;
      object.visible = built;
      phase.built = built;
      if (built)
        object.scale.y =
          phase.start < 0 || reduced ? 1 : T.MathUtils.smoothstep(time - phase.start, -0.06, 0.51);
    }
    const { wind, snow, flurry, rain, season } = climate(v.s);
    garden.update(t, snow, wind, reduced);
    const fed = smoothstep(v.s.farm?.fire ?? 0, 0, 3);
    const lighting = home.intent === 'farm' && v.s.farm?.job === 'warm';
    const fire = Math.max(
      hearth.visible && season !== 'winter' ? 0.89 : 0,
      fed,
      lighting ? smoothstep(v.s.work, 0, 0.78) : 0,
    );
    const storm = Math.max(flurry, rain);
    const flicker = glow(t, fire) * fire;
    if (hasRoof) {
      colours(t, dark, wind);
      flue(t, wind, fire);
      windows.material.color.setScalar(0.68 + dark * 0.37 + 0.35 * storm + fire * 0.56 + flicker * 0.29);
    }
    if (hearth.visible) mist(t, wind, fire);
    if (fire || hasRoof) {
      // The mill lantern and this hearth are over 60 m apart. Keep the
      // same local-light budget as the player moves between clearings.
      if (x * x + (z - 100) ** 2 < 27 * 27) {
        light.position.set(fireX, height + 2.4 - 1.62 * fire, 100.46);
        light.intensity =
          (hasRoof ? 2.24 + dark * 3.28 : 0) +
          (hasRoof ? 3 : 5) * fire +
          (dark + storm) * 4.18 * fire +
          flicker * 3;
      }
    }
  }
  // Pull the shoulder out a little for work. Keep a free orbit untouched.
  // When following someone beyond the north wall the normal trail camera
  // can lie inside the roof. Lift it as the sight line crosses the house.
  const target = new T.Vector3();
  const { smoothstep, clamp, damp } = T.MathUtils;
  // A birch can be seeded inside a shoulder shot, especially on phones.
  // Pick the nearest clear angle once so the view stays steady during work.
  const nearby = v.sites.filter((p) => p.kind === 'wood' && Math.hypot(p.x, p.z - 101) < 18);
  function shoulder(atBed: boolean) {
    const x = atBed ? 3.31 : 0,
      z = atBed ? 100.42 : 100.98,
      reach = atBed ? 6.75 : 12.98;
    const preference = atBed ? 1.17 : 0.54;
    let best = preference,
      cost = Infinity;
    for (let j = atBed ? -31 : -10; j <= 10; j++) {
      const a = preference + 0.061 * j;
      let score = atBed && a < 0 ? 2.2 + 10 * (a + 0.56) ** 2 : 0.04 * j * j;
      for (const p of nearby) {
        const u = p.x - x,
          w = p.z - z;
        const d = clamp(u * sin(a) + w * cos(a), 0, reach);
        const gap = Math.hypot(u - d * sin(a), w - d * cos(a));
        const safe = p.size * (atBed ? 2.43 : 1.25 + smoothstep(d, 2.6, 5.7));
        score += 14 * Math.max(0, safe - gap) ** 2;
      }
      if (score < cost) {
        cost = score;
        best = a;
      }
    }
    return best;
  }
  const houseYaw = shoulder(false),
    bedYaw = shoulder(true);
  let approach = 0,
    crop = 0,
    arc = 0;
  function frame(camera: T.Camera, focus: T.Vector3, dt: number, portrait: number, auto: boolean) {
    if (!auto) {
      approach = crop = 0;
      return;
    }
    const { x, z, wait } = v.s;
    const atBed = Math.hypot(x - 3.4, z - 101.48);
    const tending = v.target?.kind === 'home' ? v.target.x > 2 : atBed < 1.23 && wait > 0;
    const dist = tending ? atBed : Math.hypot(x, z - 101.9);
    const close = v.target?.kind === 'home' || (dist < 1.23 && wait > 0);
    const aim = close ? 1 - smoothstep(dist, 1.15, 5.83) : 0;
    const following = approach > 0.001;
    approach = dt ? damp(approach, aim, 4, dt) : aim;
    crop = dt ? damp(crop, tending ? 1 : 0, 4, dt) : Number(tending);
    if (approach > 0.001) {
      const start = Math.atan2(camera.position.x - focus.x, camera.position.z - focus.z);
      // Keep to the same arc if the ranger turns through the antipode
      // during a job change. A straight lerp cuts through the ranger.
      const delta = T.MathUtils.lerp(houseYaw, bedYaw, crop) - start;
      if (!following || !dt) arc = 0;
      arc += Math.atan2(sin(delta - arc), cos(delta - arc));
      const angle = start + approach * arc;
      // Leave room above the gable once the high standard is mounted.
      // Planting still uses the close shoulder shot at the garden.
      const crest = cabin.visible && v.s.roads?.delivered.frost ? 1 - crop : 0;
      const radius = T.MathUtils.lerp(
        Math.hypot(camera.position.x - focus.x, camera.position.z - focus.z),
        9.76 - 3.57 * crop + 3.16 * portrait * (1 - 0.83 * crop) + crest * (1.91 - 1.03 * portrait),
        approach,
      );
      target.set(x * 0.53 + 1.51 * crop, height + 1.34 - 0.79 * crop + crest * 0.78, z * 0.47 + 99.45 * 0.53);
      focus.lerp(target, approach);
      camera.position.set(
        focus.x + sin(angle) * radius,
        T.MathUtils.lerp(camera.position.y, height + 4.52 - 0.8 * crop, approach),
        focus.z + cos(angle) * radius,
      );
    }
    if (!cabin.visible && !buildings.leanTo.visible && !rack.visible && !buildings.bench.visible) return;
    const origin = camera.position,
      dx = origin.x - x,
      dz = origin.z - z;
    const f = clamp(((97.98 - z) * dz - x * dx) / Math.max(0.01, dx * dx + dz * dz), 0, 1);
    const gap = Math.hypot(x + f * dx, z + f * dz - 97.98);
    const above = (1 - smoothstep(gap, 1.73, 4.4)) * smoothstep(f, 0, 0.23);
    const lift = cabin.visible ? 8.4 : buildings.leanTo.visible ? 5.56 : 3.12;
    origin.y += above * Math.max(0, height + lift - origin.y);
  }
  return { root, update, frame };
}
