import * as T from 'three';
import {
  Forge,
  group,
  knot,
  lantern,
  pendant,
  oak,
  pitch,
  tar,
  endgrain,
  bronze,
  brass,
  iron,
  cord,
} from './crossing-craft';
import { rng } from './geography';
import type { Point } from './mesh';

const { PI, sin, cos, abs } = Math;
const slate = [0x31504c, 0x3e5551, 0x405a54, 0x52635a, 0x465857, 0x49615a];
const siding = [0x914532, 0x9c4a31, 0x833c2b, 0x95452d, 0x7a3328];
const mortar = [0x615557, 0x71635f, 0x554c50, 0x807268, 0x695c54];
const lime = 0xc69869;
function waterwheel() {
  const face = new Forge();
  const point = (x: number, r: number, a: number): Point => [x, r * sin(a), r * cos(a)];
  face.beam([-1.97, 0, 0], [1.17, 0, 0], 0.213, 0.211, pitch, 12);
  for (const d of [-1, 1]) {
    const x = d * 0.64;
    for (let j = 0; j < 24; j++) {
      const a = (j * PI) / 12,
        b = ((j + 1) * PI) / 12;
      face.rail(point(x, 2.31, a), point(x, 2.31, b), 0.185, 0.31, j % 2 ? 0x7a482c : oak);
      face.beam(point(x + 0.107 * d, 2.35, a), point(x + 0.107 * d, 2.35, b), 0.07, 0.072, iron, 6);
      face.beam(point(x + 0.122 * d, 2.215, a), point(x + 0.154 * d, 2.215, a), 0.044, 0.044, brass, 6);
      if (j % 3 === 0) {
        face.rail(point(x, 0.19, a), point(x, 2.27, a), 0.149, 0.161, 0x74432b);
        face.rail(point(x, 1.32, a), point(x, 2.315, a + PI / 9), 0.093, 0.105, oak);
      }
      if (d === 1) {
        const lo = point(-0.693, 2.18, a),
          hi = point(0.69, 2.18, a),
          u = point(0.69, 2.683, a + 0.07),
          v = point(-0.693, 2.683, a + 0.07);
        face.quad(lo, hi, u, v, j % 3 ? endgrain : 0x976440);
        face.rail(u, v, 0.087, 0.078, 0x5a4133);
      }
    }
    face.beam([x - 0.125, 0, 0], [x + 0.125, 0, 0], 0.467, 0.47, pitch, 12);
    face.beam([x + 0.125 * d, 0, 0], [x + 0.225 * d, 0, 0], 0.373, 0.27, bronze, 12);
    face.beam([x + 0.188 * d, 0, 0], [x + 0.235 * d, 0, 0], 0.217, 0.212, iron, 10);
  }
  return face;
}

export function ropeMill(parent: T.Group, patina: T.Texture) {
  // Work in metres, local to the mill's stone apron. The wheel axle pierces
  // the east wall. The service walk and shunt lever are both on dry ground.
  const root = group(parent, -21, 1.5, 32),
    b = new Forge(),
    lamp = new Forge(),
    random = rng(2374);
  root.userData.place = 'iva';
  root.name = 'The ropewalk • Birch Vale';
  const choose = (palette: number[]) => palette[Math.floor(random() * palette.length)];
  b.box(0, 0.212, 0, 10.71, 1.945, 11.283, 0x403639);
  b.box(0, -0.406, 0, 11.244, 1.069, 11.61, 0x554948);
  b.box(0, 0.088, 0, 10.964, 0.231, 11.591, 0x68595a);
  b.box(0, 2.35, 0, 10.09, 2.68, 10.66, pitch);
  b.box(0, 4.46, 0, 10.62, 1.97, 11.12, tar);
  const gable = (d: number) => {
    const z = d * 5.58;
    b.tri([-5.47, 5.29, z], [0, 9.842, z], [5.47, 5.29, z], pitch);
    for (let i = -13; i <= 13; i++) {
      const x = i * 0.397,
        h = 4.19 - abs(i) * 0.316;
      b.box(x, 5.358 + h * 0.5, z + 0.04 * d, 0.391, h, 0.162, choose(siding));
    }
    b.rail([-5.73, 5.34, z + 0.13 * d], [5.73, 5.34, z + 0.13 * d], 0.29, 0.241, pitch);
    for (const k of [-1, 1]) {
      b.rail([0, 9.82, z + 0.16 * d], [k * 5.54, 5.39, z + 0.16 * d], 0.259, 0.261, pitch);
      b.rail([k * 0.76, 8.99, z + 0.155 * d], [k * 0.76, 5.41, z + 0.155 * d], 0.2, 0.196, oak);
      b.rail([k * 2.83, 5.45, z + 0.167 * d], [k * 0.7, 7.86, z + 0.167 * d], 0.19, 0.201, oak);
      b.rail([k * 4.7, 5.45, z + 0.173 * d], [k * 3.205, 6.89, z + 0.173 * d], 0.189, 0.182, oak);
    }
    // A wheel window with brass oculus. Ribs pick out the moving axle below.
    b.beam([0, 7.15, z], [0, 7.15, z + 0.31 * d], 0.98, 0.97, tar, 16);
    lamp.beam([0, 7.15, z + 0.313 * d], [0, 7.15, z + 0.342 * d], 0.828, 0.81, 0xffb857, 16);
    b.hoop(0, 7.15, z + 0.336 * d, 0.871, 0.078, bronze, 16);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      b.rail([0, 7.15, z + 0.39 * d], [0.84 * sin(a), 7.15 + 0.84 * cos(a), z + 0.39 * d], 0.066, 0.085, pitch);
    }
    b.beam([0, 7.15, z + 0.39 * d], [0, 7.15, z + 0.443 * d], 0.199, 0.186, brass, 8);
  };
  for (const d of [-1, 1]) {
    gable(d);
    for (const wall of [0, 1]) {
      const panel = (u: number, y: number, z: number, w: number, h: number, dep: number, c: number) => {
        if (!wall) b.box(u, y, z * d, w, h, dep, c);
        else b.box(z * d, y, u, dep, h, w, c);
      };
      const z = wall ? 5.182 : 5.463;
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 11; i++) {
          const x = i * 0.958 - 4.815 + (j % 2 ? 0.185 : -0.131);
          panel(x, 0.125 + j * 0.272, z, 0.923, 0.25, 0.16 + random() * 0.09, choose(mortar));
        }
      for (let j = 0; j < 21; j++) {
        const x = (j - 10) * 0.49;
        panel(x, 2.322, z - 0.145, 0.48, 2.323, 0.11, j % 4 ? lime : 0xbd8b61);
        panel(x * 1.054, 4.48, z + 0.085, 0.495, 1.81, 0.14, choose(siding));
      }
      for (let j = 0; j < 5; j++) {
        const x = (j - 2) * 2.56;
        panel(x, 2.34, z - 0.01, 0.227, 2.6, 0.247, pitch);
        panel(x, 4.43, z + 0.21, 0.255, 1.914, 0.261, pitch);
        for (const side of [-1, 1]) {
          const p: Point = wall ? [(z + 0.152) * d, 2.625, x] : [x, 2.625, (z + 0.152) * d];
          const q: Point = wall
            ? [(z + 0.39) * d, 3.54, x + side * 0.768]
            : [x + side * 0.768, 3.54, (z + 0.39) * d];
          b.rail(p, q, 0.171, 0.17, oak);
        }
      }
      for (const y of [1.14, 3.54, 5.35]) {
        panel(0, y, z + (y > 3 ? 0.241 : 0.021), wall ? 11.39 : 10.89, 0.235, 0.38, pitch);
        panel(0, y + 0.123, z + (y > 3 ? 0.444 : 0.212), wall ? 11.39 : 10.89, 0.042, 0.048, endgrain);
      }
      for (const i of [-3, -1, 1, 3]) {
        const x = 1.28 * i;
        panel(x, 4.477, z + 0.184, 1.31, 1.558, 0.21, tar);
        const p: Point = wall ? [(z + 0.31) * d, 4.465, x] : [x, 4.465, (z + 0.31) * d];
        lamp.box(...p, wall ? 0.066 : 1.068, 1.238, wall ? 1.068 : 0.066, i === 1 ? 0xffce79 : 0xe69446);
        panel(x, 4.49, z + 0.352, 0.094, 1.27, 0.09, pitch);
        for (const h of [4.168, 4.796]) panel(x, h, z + 0.38, 1.068, 0.081, 0.088, pitch);
        panel(x, 3.801, z + 0.405, 1.513, 0.125, 0.41, oak);
      }
    }
    // Overlapping scalloped courses, ridge combs and carved gable finials.
    const yAt = (x: number) => 9.98 - abs(x) * 0.817;
    b.quad(
      [0, 9.96, -6.825],
      [6.569 * d, yAt(6.569) - 0.031, -6.825],
      [6.569 * d, yAt(6.569) - 0.031, 6.825],
      [0, 9.96, 6.825],
      0x2a3433,
    );
    for (let i = 0; i < 11; i++)
      for (let j = 0; j < 21; j++) {
        const x = 0.581 * i,
          u = x + 0.666 + random() * 0.09,
          z = (j - 10) * 0.64 + (i % 2 ? 0.079 : -0.083),
          y = yAt(u) + 0.082;
        const l = z - 0.332,
          r = z + 0.332;
        b.quad(
          [x * d, yAt(x), l],
          [u * d, y, l + 0.035],
          [u * d, y, r - 0.035],
          [x * d, yAt(x), r],
          choose(slate),
        );
        b.quad(
          [u * d, y, l + 0.035],
          [u * d, y - 0.109, l + 0.035],
          [u * d, y - 0.109, r - 0.035],
          [u * d, y, r - 0.035],
          0x2c3939,
        );
      }
    b.rail([6.483 * d, yAt(6.483), -6.85], [6.483 * d, yAt(6.483), 6.85], 0.33, 0.304, pitch);
    for (const k of [-1, 1]) {
      b.rail([6.645 * d, 4.56, 6.771 * k], [-0.89 * d, 10.712, 6.77 * k], 0.32, 0.32, oak);
      b.rail([6.645 * d, 4.645, 6.955 * k], [-0.89 * d, 10.814, 6.953 * k], 0.055, 0.075, endgrain);
      b.rail([0.92 * d, 10.707, 6.771 * k], [1.063 * d, 11.297, 6.771 * k], 0.253, 0.219, pitch);
      b.rail([1.061 * d, 11.288, 6.771 * k], [0.826 * d, 11.614, 6.771 * k], 0.189, 0.199, bronze);
    }
  }
  b.rail([0, 10.011, -6.963], [0, 10.011, 6.963], 0.433, 0.298, 0x6c4d34);
  b.box(-3.7, 7.42, -2.55, 1.15, 4.36, 1.18, 0x63504b);
  for (let i = 0; i < 2; i++)
    b.box(-3.7, 9.42 + i * 0.253, -2.55, 1.351 - i * 0.23, 0.186, 1.379 - i * 0.219, 0x43383a);
  for (const k of [-1, 1]) {
    pendant(b, k * 2.588, 5.202, 6.029, 2.147, 1.27);
    b.box(1 + k * 1.131, 1.472, 5.82, 0.315, 2.943, 0.409, oak);
    b.box(1 + k * 1.131, 0.317, 5.82, 0.43, 0.645, 0.481, 0x625350);
    b.rail([1 + k * 1.16, 2.24, 5.8], [1 + k * 1.16, 2.96, 6.771], 0.153, 0.14, pitch);
    b.rail([1 + k * 1.164, 2.93, 5.622], [1 + k * 1.164, 2.904, 6.92], 0.169, 0.201, oak);
    b.beam([1 + k * 1.16, 2.882, 6.76], [1 + k * 1.16, 2.527, 6.76], 0.036, 0.04, iron, 5);
    lantern(b, lamp, 1 + k * 1.16, 2.169, 6.76, 1.33);
    b.rail([1 + k * 1.514, 2.954, 6.931], [1, 3.728, 6.931], 0.185, 0.196, oak);
    b.quad(
      [1 + k * 1.514, 3.036, 6.931],
      [1, 3.821, 6.931],
      [1, 3.821, 5.606],
      [1 + k * 1.514, 3.036, 5.606],
      0x38504c,
    );
  }
  b.box(1, 1.53, 5.735, 2.04, 3.071, 0.174, tar);
  lamp.box(1, 1.396, 5.85, 1.75, 2.74, 0.023, 0xd8873f);
  const door = new Forge();
  for (let i = 0; i < 7; i++) door.box(0.141 + 0.27 * i, 1.465, 0, 0.26, 2.91, 0.17, i % 3 ? 0x5a3424 : 0x6a4230);
  for (const y of [0.42, 2.44]) door.box(0.928, y, 0.078, 1.88, 0.125, 0.085, iron);
  door.hoop(1.61, 1.43, 0.146, 0.097, 0.015, brass, 10);
  const leaf = knot(root, door.mesh(patina), 0.072, 0, 5.971);
  // The working axle is braced from both sides of its wheel.
  const rotor = knot(root, waterwheel().mesh(patina), 6.729, 2.68, 0);
  rotor.name = 'Overshot wheel';
  for (const d of [-1, 1]) {
    b.rail([7.84, -0.148, d * 1.58], [7.84, 2.636, 0], 0.28, 0.23, pitch);
    b.rail([7.816, 0.692, d * 1.372], [7.816, 1.613, -d * 0.794], 0.106, 0.113, oak);
  }
  b.box(7.863, 2.64, 0, 0.213, 0.41, 0.446, oak);
  b.beam([7.968, 2.68, 0], [8.033, 2.68, 0], 0.172, 0.167, brass, 10);
  // A raised flume follows the shaft above the near side of the wheel.
  for (const x of [5.951, 7.48]) {
    b.box(x, 5.951, 3.465, 0.14, 0.513, 5.378, oak);
    for (const z of [3.7, 6.117]) {
      b.box(x, 2.56, z, 0.211, 6.691, 0.23, pitch);
      b.box(x, -0.123, z, 0.492, 0.967, 0.501, 0x615557);
      b.rail([x, 4.19, z], [x, 5.71, z - 1.15], 0.159, 0.142, oak);
    }
  }
  b.box(6.727, 5.676, 3.46, 1.633, 0.211, 5.358, pitch);
  // Two missing boards reveal the dark race under the service walk.
  const apron = new Forge(),
    frame = new Forge();
  const patch = new Forge();
  apron.box(8.53, 0.006, -1.99, 1.72, 0.02, 1.19, 0x372c2e);
  for (let i = 0; i < 26; i++) {
    const replacement = i === 15 || i === 16;
    (replacement ? patch : apron).box(
      8.53,
      0.008,
      5.811 - i * 0.503,
      1.732,
      0.062,
      0.488,
      replacement ? endgrain : i % 3 ? 0x805337 : 0x91593a,
    );
  }
  const plank = knot(root, patch.mesh(patina));
  for (let i = 0; i < 8; i++) {
    const z = 5.79 - i * 1.76;
    apron.box(7.75, 0.443, z, 0.127, 0.963, 0.12, pitch);
    if (i < 7) apron.beam([7.75, 0.819, z], [7.75, 0.819, z - 1.76], 0.034, 0.034, cord, 6);
  }
  knot(root, apron.mesh(patina)).userData.place = 'plank';
  plank.userData.place = rotor.userData.place = 'plank';
  for (const x of [5.777, 7.65]) frame.box(x, 0.109, -4.206, 0.172, 0.33, 8.964, 0x514542);
  frame.box(6.687, 0.012, -4.113, 1.741, 0.027, 8.864, 0x533e33);
  const race = new Forge();
  race.box(6.687, 0.058, -4.113, 1.741, 0.084, 8.864, 0x467375);
  const channel = knot(root, race.mesh());
  for (const x of [2.13, 3.9]) frame.box(x, 0.91, -8.745, 0.247, 2.013, 0.253, pitch);
  frame.box(3.028, 1.823, -8.744, 2.15, 0.241, 0.284, oak);
  frame.rail([3.96, 1.65, -8.744], [5.918, 0.186, -7.604], 0.102, 0.117, cord);
  for (const x of [2.563, 3.395]) frame.rail([x, 0.663, -8.82], [x, -3.713, -13.328], 0.105, 0.121, oak);
  for (let i = 0; i < 13; i++)
    frame.rail(
      [2.555, 0.589 - i * 0.333, -8.942 - i * 0.344],
      [3.398, 0.589 - i * 0.333, -8.942 - i * 0.344],
      0.106,
      0.118,
      endgrain,
    );
  frame.rail([3.914, 1.782, -8.916], [3.917, 0.894, -8.623], 0.086, 0.102, bronze);
  const gate = new Forge();
  for (let i = 0; i < 5; i++) gate.box(0, 0.14 + i * 0.241, 0, 1.604, 0.236, 0.1, oak);
  for (const x of [-0.47, 0.47]) gate.box(x, 0.636, 0.083, 0.111, 1.302, 0.06, iron);
  const shunt = knot(root, gate.mesh(patina), 3, 0, -8.694);
  knot(root, frame.mesh(patina)).userData.place = 'sluice';
  shunt.userData.place = channel.userData.place = 'sluice';
  const benchX = -0.948;
  for (const side of [-1, 1])
    for (const z of [7.573, 8.357]) b.box(benchX + side * 0.839, 0.441, z, 0.147, 0.863, 0.148, pitch);
  b.box(benchX, 0.89, 7.978, 2.126, 0.169, 1.071, oak);
  for (let i = 0; i < 4; i++) {
    const x = benchX - 0.62 + i * 0.45;
    b.beam([x, 0.93, 7.862], [x, 1.425, 7.862], 0.067, 0.068, pitch, 7);
    for (let j = 0; j < 6; j++)
      b.beam([x, 1.006 + j * 0.052, 7.862], [x, 1.047 + j * 0.052, 7.862], 0.155, 0.148, i % 2 ? cord : brass, 9);
  }
  // Steel-hooped casks, stacked ends of line and uprights at the ropewalk.
  for (let i = 0; i < 4; i++) {
    const x = i < 2 ? 3.33 + i * 1.011 : -4.42 + (i - 2) * 1.02,
      z = 6.74 + (i % 2) * 0.17;
    b.loft(
      0x835030,
      [
        [0, 0.388, 0.388, x, z],
        [0.51, 0.473, 0.473, x, z],
        [1.07, 0.376, 0.376, x, z],
      ],
      10,
    );
    for (const y of [0.21, 0.79]) b.beam([x, y, z], [x, y + 0.088, z], 0.453, 0.455, iron, 10);
    b.beam([x, 1.068, z], [x, 1.091, z], 0.327, 0.328, endgrain, 10);
  }
  for (let i = 0; i < 4; i++)
    b.hoop(-3.946, 2.17, 5.733 + i * 0.041, 0.531 - i * 0.036, 0.046, i % 2 ? 0x805b32 : 0xc79b5c);
  knot(root, b.mesh(patina));
  knot(root, lamp.finish(true));
  const jets = new T.InstancedMesh(
    new T.BoxGeometry(0.059, 0.09, 0.069),
    new T.MeshBasicMaterial({ color: 0xcde3d8 }),
    44,
  );
  jets.frustumCulled = false;
  root.add(jets);
  const chute = new Forge();
  for (let i = 0; i < 8; i++) {
    const x = 6.11 + i * 0.157,
      z = 0.89 + 0.076 * random();
    chute.rail([x, 5.791, z], [x, 4.211, z - 0.54], 0.112, 0.125, i % 3 === 0 ? 0x77b6b7 : 0xb2d4ce);
  }
  const spill = knot(root, chute.mesh());
  const mat = new T.Matrix4();
  return (time: number, open: number, phase: number, walk: number, sluice: number, reduced: boolean) => {
    const t = reduced ? 0 : time;
    rotor.rotation.x = phase;
    shunt.position.y = sluice * 0.728;
    plank.visible = walk > 0;
    plank.position.y = 1 - walk;
    plank.rotation.z = 0.088 * (1 - walk);
    channel.position.y = -0.096 * sluice;
    leaf.rotation.y = -1.582 * T.MathUtils.smoothstep(open, 0, 0.38);
    spill.visible = open > 0.15;
    jets.visible = open > 0.2 && !reduced;
    if (jets.visible) {
      for (let i = 0; i < 44; i++) {
        const a = (t * (i % 2 ? 0.67 : 0.93) + 0.312 * i) % 1;
        mat.makeTranslation(
          6.702 + sin(i * 1.37) * (0.41 + 0.56 * a),
          0.17 + 3.526 * a * (1 - a),
          -0.46 - a * 1.43 + 0.33 * sin(1.47 * i),
        );
        jets.setMatrixAt(i, mat);
      }
      jets.instanceMatrix.needsUpdate = true;
    }
  };
}
