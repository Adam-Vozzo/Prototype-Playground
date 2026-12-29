import * as T from 'three';
import { Forge, brass, bronze, cord, endgrain, group, iron, knot, oak, pitch, tar } from './crossing-craft';
import { ground, rng } from './geography';
import { hardy, storeBatch } from './winter';
import type { Point } from './mesh';
import type { Valley } from './roam';

const { cos, sin, PI } = Math;
const { smoothstep, lerp } = T.MathUtils;
const cream = 0xffdfaa,
  plum = 0xba3f62,
  hazel = 0xbb7644,
  straw = 0xe7b469;
const soil = -0.118;
const height = ground(0, 100);

// A single raised bed, beside the drying rack. The front row is just
// inside the ranger's reach when he kneels at the south lip of the bed.
function bed(b: Forge) {
  const r = rng(3208);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y = -0.081 - 0.16 * i;
      b.box(0, y, side * 0.842, 2.05, 0.152, 0.11, [hazel, oak, pitch][i]);
      b.box(side * 0.993, y, 0, 0.111, 0.149, 1.738, [endgrain, oak, pitch][i]);
    }
    for (const x of [-0.922, 0.922]) {
      const z = side * 0.818;
      b.box(x, -0.192, z, 0.175, 0.617, 0.19, pitch);
      b.box(x, 0.101, z, 0.182, 0.044, 0.202, straw);
      b.box(x, -0.056, z + side * 0.102, 0.053, 0.05, 0.035, brass);
    }
  }
  b.box(0, -0.119, 0, 1.944, 0.185, 1.626, 0x3a2120);
  for (const x of [-0.62, 0, 0.62]) {
    for (let j = 0; j < 5; j++) {
      b.rock(x, -0.033, j * 0.302 - 0.6, 0.3, 0.11, 0.179, 0x502a23, 0.18 * j, 0.81 + r() * 0.27, 0x714030);
    }
  }
  for (let i = 0; i < 33; i++) {
    const x = (r() - 0.5) * 1.79,
      z = (r() - 0.5) * 1.526;
    b.rock(x, 0.037, z, 0.038, 0.024, 0.056, i % 3 ? 0x472922 : 0xa4663c, i);
  }
  // A hand-painted seed marker. The violet shoulders on the marker and
  // in the basket match the colour that appears at harvest time.
  b.rail([0.8, 0, -0.66], [0.883, 1.143, -0.716], 0.085, 0.083, pitch);
  b.box(0.867, 0.893, -0.66, 0.434, 0.471, 0.085, 0xdca761);
  b.box(0.867, 0.897, -0.613, 0.376, 0.408, 0.035, 0x403337);
  b.tri([0.755, 0.842, -0.593], [0.978, 0.842, -0.593], [0.86, 0.729, -0.591], cream);
  b.oval(0.864, 0.867, -0.585, 0.116, 0.077, 0.036, plum, 6);
  for (const k of [-1, 1])
    b.beam([0.865, 0.922, -0.586], [0.866 + 0.098 * k, 1.02, -0.582], 0.016, 0.047, 0xa9cc52, 5);
  // A loose trowel pushed into the far corner.
  b.rail([-0.777, 0.021, -0.662], [-0.812, 0.251, -0.68], 0.174, 0.043, 0x9ca2a8);
  b.beam([-0.816, 0.217, -0.68], [-0.888, 0.572, -0.704], 0.029, 0.033, iron);
  b.beam([-0.862, 0.455, -0.696], [-0.924, 0.738, -0.716], 0.046, 0.062, 0xd55d31, 7);
}

function turnip(b: Forge) {
  b.loft(cream, [
    [-0.218, 0.012, 0.012, 0.039],
    [-0.117, 0.081, 0.097],
    [-0.047, 0.163, 0.165],
    [0.029, 0.197, 0.195],
  ]);
  b.loft(plum, [
    [0.028, 0.198, 0.196],
    [0.097, 0.188, 0.185],
    [0.164, 0.127, 0.123],
    [0.185, 0.054, 0.051],
  ]);
}

function snowBank(b: Forge) {
  // A single rolling drift settles into the furrows, lower at the corners.
  const grid = Array.from({ length: 13 }, (_, i) =>
    Array.from({ length: 11 }, (_, j): Point => {
      const x = i / 6 - 1,
        z = j / 5 - 1,
        bank = (1 - x ** 6) * (1 - z ** 6);
      return [
        x * (1 - 0.077 * z ** 8),
        0.042 + bank * (0.085 + 0.022 * cos(x * 10.2) + 0.023 * sin(2.1 * x - 4.13 * z)),
        z * (0.861 - 0.041 * x ** 8),
      ];
    }),
  );
  for (let i = 1; i < grid.length; i++) {
    for (let j = 1; j < grid[i].length; j++) {
      const a = grid[i - 1],
        c = grid[i];
      b.smoothQuad(a[j - 1], a[j], c[j], c[j - 1], 0xe8f2fa);
    }
  }
}

// The crook of the stem stays low while the large outer leaves fold over.
function greens(b: Forge) {
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      span = (0.201 + (i % 3) * 0.076) * (i === 6 ? 0.26 : 1),
      lift = 0.627 - span * 0.94,
      pigment = [0x6e9d32, 0x49722f, 0x84a938, 0x3c7637, 0x71932f, 0x528131, 0xadc748][i];
    const v = (u: number, w: number): Point => [
      cos(a) * u * span + sin(a) * w,
      (1.71 * u - 0.88 * u * u) * lift - Math.abs(w) * 0.63,
      sin(a) * u * span - cos(a) * w,
    ];
    const mid = [0, 0.29, 0.69, 1].map((u) => v(u, 0));
    for (const side of [-1, 1]) {
      const rim = [v(0, 0.012 * side), v(0.28, 0.051 * side), v(0.66, 0.101 * side), v(1.03, 0.016 * side)];
      for (let k = 0; k < 3; k++)
        b.smoothQuad(mid[k], rim[k], rim[k + 1], mid[k + 1], pigment, side === 1 ? 1 : 0.77);
    }
    b.beam([0, -0.052, 0], mid[1], 0.02, 0.013, 0xb1bf50, 4);
  }
}

function basket(b: Forge) {
  b.loft(
    0x644132,
    [
      [-0.252, 0.232, 0.219],
      [0.031, 0.354, 0.301],
      [0.075, 0.363, 0.311],
    ],
    12,
  );
  for (let i = 0; i < 5; i++) {
    const y = -0.171 + i * 0.059;
    b.beam([0, y, 0], [0, y + 0.042, 0], 0.27 + 0.024 * i, 0.286 + 0.024 * i, i === 3 ? cord : hazel, 12);
  }
  b.beam([0, 0.102, 0], [0, 0.115, 0], 0.351, 0.333, tar, 12);
  for (let j = 0; j < 9; j++) {
    const loop = (i: number): Point => [0.354 * cos((i * PI) / 9), 0.042 + 0.463 * sin((i * PI) / 9), -0.112];
    b.beam(loop(j), loop(j + 1), 0.026, 0.024, straw, 5);
  }
}

function firewood(b: Forge) {
  // Stagger the bark and two colours of cut rings at the open end.
  b.beam([0, 0, -0.344], [0, 0, 0.345], 0.16, 0.164, 0x603320, 9);
  b.beam([0, 0, 0.344], [0, 0, 0.353], 0.138, 0.138, 0xf0b771, 9);
  b.beam([-0.013, 0.006, 0.352], [-0.013, 0.006, 0.357], 0.083, 0.082, 0xc17741, 8);
  b.rail([-0.117, -0.088, 0.36], [-0.035, -0.019, 0.36], 0.017, 0.013, pitch);
}

function pile(b: Forge) {
  for (const side of [-1, 1]) {
    b.rail([-0.728, 0, 0.206 * side], [0.728, 0, 0.206 * side], 0.142, 0.131, oak);
    for (const z of [-0.221, 0.221]) {
      const x = 0.701 * side;
      b.box(x, 0.273, z, 0.102, 1.016, 0.107, pitch);
      b.box(x, 0.772, z, 0.116, 0.061, 0.117, hazel);
      b.box(x, 0.593, z, 0.112, 0.109, 0.115, cord);
    }
  }
}

// Salt from Reed Marsh keeps the roots for longer. The iron splitter
// bolts to the stack once the ranger brings it home from Red Crags.
function saltCrock(b: Forge) {
  b.box(0, 0.031, 0, 0.538, 0.068, 0.354, endgrain);
  b.loft(0x318587, [
    [0.064, 0.127, 0.098],
    [0.157, 0.205, 0.173],
    [0.353, 0.193, 0.178],
    [0.397, 0.139, 0.138],
    [0.436, 0.191, 0.152],
  ]);
  b.beam([0, 0.283, 0], [0, 0.323, 0], 0.2, 0.2, 0xe4c391, 9);
  b.beam([0, 0.421, 0], [0, 0.451, 0], 0.192, 0.186, pitch, 9);
  b.beam([0, 0.451, 0], [0, 0.537, 0], 0.152, 0.038, 0xf0efde, 9);
  b.beam([0.064, 0.444, 0.024], [0.229, 0.658, 0], 0.03, 0.041, hazel, 7);
  for (const side of [-1, 1]) b.hoop(0.175 * side, 0.37, 0, 0.075, 0.024, bronze, 8);
}

function splitter(b: Forge) {
  for (const x of [-0.096, 0.096]) {
    b.rail([x, 0.726, -0.226], [x, 0.734, 0.234], 0.139, 0.092, iron);
    b.rail([x, 0.746, 0.232], [x, 1.328, 0.231], 0.077, 0.096, bronze);
  }
  b.box(0, 1.299, 0.23, 0.293, 0.128, 0.176, iron);
  b.box(0, 1.213, 0.23, 0.29, 0.092, 0.063, 0xb0c3c3);
  b.rail([0, 1.308, 0.238], [-0.453, 1.535, 0.239], 0.081, 0.079, iron);
  b.rail([-0.368, 1.493, 0.238], [-0.693, 1.655, 0.239], 0.124, 0.113, hazel);
  b.beam([0, 1.304, 0.315], [0, 1.305, 0.346], 0.052, 0.061, brass, 8);
}

function copies(parent: T.Object3D, count: number, draw: (b: Forge) => void) {
  const b = new Forge();
  draw(b);
  const { geometry, material } = b.mesh();
  const mesh = new T.InstancedMesh(geometry, material, count);
  // Logs, roots and meals can all start completely empty. Culling must
  // include the full stack later, regardless of that first frame's count.
  mesh.boundingSphere = new T.Sphere(new T.Vector3(), 1.73);
  parent.add(mesh);
  return mesh;
}

export function kitchenGarden(root: T.Group, v: Valley, grain: T.Texture) {
  const plot = group(root, 3.4, soil, -0.35);
  const frame = new Forge();
  bed(frame);
  knot(plot, frame.mesh(grain));
  const roots = copies(plot, 9, turnip),
    leaves = copies(plot, 9, greens);
  const snowCap = new Forge();
  snowBank(snowCap);
  const drifts = snowCap.mesh();
  plot.add(drifts);
  drifts.material.userData.noSnow = true;
  const snowroot = new Forge();
  // A brass and enamel star on the marker repeats the icy foliage.
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    const r = i % 2 ? 0.143 : 0.213;
    snowroot.tri(
      [0.869 - 0.065 * sin(a), 1.267 + 0.065 * cos(a), -0.635],
      [0.869 + 0.065 * sin(a), 1.267 - 0.065 * cos(a), -0.635],
      [0.869 + r * cos(a), 1.267 + r * sin(a), -0.639],
      i % 2 ? 0x74b6c0 : 0xadf6ff,
    );
  }
  snowroot.oval(0.869, 1.267, -0.628, 0.058, 0.062, 0.033, brass);
  const crest = knot(plot, snowroot.finish(true));
  const can = new Forge();
  saltCrock(can);
  const pickling = knot(plot, can.mesh(grain), -0.393, 0.008, -0.763);
  const cordwood = group(root, -3, ground(-3.4, 100.16) - height + 0.097, 0.16);
  const sill = new Forge();
  pile(sill);
  knot(cordwood, sill.mesh(grain));
  const ironwork = new Forge();
  splitter(ironwork);
  const wedge = knot(cordwood, ironwork.mesh(grain), 0.661);
  const logs = copies(cordwood, 8, firewood);
  const matrix = new T.Matrix4();
  for (let i = 0; i < 8; i++) {
    const col = [1, 2, 0, 3][i % 4];
    logs.setMatrixAt(
      i,
      matrix
        .makeRotationZ(i * 1.38)
        .setPosition((col - 1.5) * 0.321, i < 4 ? 0.22 : 0.54, 0.057 * sin(i * 2.4)),
    );
  }
  const pantry = group(root, 1.468, 0.158, 0);
  const weave = new Forge();
  basket(weave);
  knot(pantry, weave.mesh(grain));
  const stores = copies(pantry, 12, turnip);
  for (let i = 0; i < 12; i++) {
    const ring = i < 6 ? 0.211 : i < 10 ? 0.143 : 0.066;
    const a = (i * PI) / (i < 6 ? 3 : i < 10 ? 2 : 1);
    const y = i < 6 ? 0.159 : i < 10 ? 0.313 : 0.458;
    stores.setMatrixAt(
      i,
      matrix
        .makeRotationZ(0.87 * cos(i * 2.183))
        .scale(new T.Vector3(0.618, 0.617, 0.616))
        .setPosition(ring * cos(a), y, ring * sin(a)),
    );
  }
  // A pannier on the ground sits under his reaching hand. It only stays
  // there long enough to collect the roots or unload the last outing.
  const tray = group(root);
  knot(tray, weave.mesh(grain));
  const picked = copies(tray, 6, turnip);
  const bundle = copies(tray, 3, firewood);
  for (let i = 0; i < 3; i++) {
    bundle.setMatrixAt(
      i,
      matrix
        .makeRotationY(PI / 2)
        .scale(new T.Vector3(0.79, 0.79, 0.89))
        .setPosition(0, i === 2 ? 0.434 : 0.224, i === 2 ? 0 : (i - 0.5) * 0.242),
    );
  }
  for (let i = 0; i < 6; i++) {
    stores.getMatrixAt(i, matrix);
    picked.setMatrixAt(i, matrix);
  }
  const scale = new T.Vector3();
  const gardenWork = () => (v.s.home?.intent === 'farm' && v.target?.kind === 'home' ? v.s.farm?.job : null);
  const update = (t: number, snow: number, wind: number, reduced: boolean) => {
    const { farm, home, x, z, work, yaw } = v.s;
    if (!farm || !home) return;
    const job = gardenWork();
    const unloading = job === 'stock';
    const task = job && work ? v.task() : null;
    const progress = task ? work / (task.cycles * task.duration) : 0;
    const hasRack = home.built.includes('smoker');
    logs.count = farm.wood;
    wedge.visible = v.s.parts.includes('crag');
    pickling.visible = v.s.parts.includes('fen');
    pantry.visible = !!(hasRack || farm.food || home.built.includes('garden'));
    stores.count = farm.food;
    tray.visible = !!task && (job === 'harvest' || unloading);
    if (tray.visible) {
      const ahead = unloading ? 0.723 : 0.292,
        left = unloading ? -0.315 : -0.873;
      const tx = x + ahead * sin(yaw) + left * cos(yaw),
        tz = z + ahead * cos(yaw) - left * sin(yaw);
      tray.position.set(tx, ground(tx, tz) - height + 0.209, tz - 100);
      tray.rotation.y = yaw - PI + 0.31;
      tray.scale.setScalar(0.82);
      const timber = unloading && storeBatch(v.s).wood > 0;
      picked.material.color.copy(roots.material.color);
      picked.count = timber ? 0 : Math.min(6, Math.floor(6 * (unloading ? 1 - progress : progress)));
      bundle.count = timber ? Math.ceil(3 * (1 - progress)) : 0;
    }
    if (!plot.visible) return;
    const frost = hardy(v.s);
    crest.visible = frost;
    drifts.visible = snow > 0.12;
    drifts.scale.y = smoothstep(snow, 0.11, 0.95);
    const sow = job === 'sow' && progress;
    roots.visible = leaves.visible = farm.planted || !!sow;
    if (!leaves.visible) return;
    roots.material.color.setRGB(frost ? 0.77 : 1, frost ? 3.19 : 1, frost ? 5.58 : 1);
    leaves.material.color.setRGB(frost ? 0.39 : 1, frost ? 1.29 : 1, frost ? 10.82 : 1);
    const leafScale = 0.334 + smoothstep(farm.growth, 0, 0.9) * 0.666;
    const bulb = smoothstep(farm.growth, 0.31, 1);
    roots.visible = bulb > 0;
    for (let i = 0; i < 9; i++) {
      const px = ((i % 3) - 1) * 0.61 + 0.029 * sin(i),
        pz = (Math.floor(i / 3) - 1) * 0.51 + 0.023 * cos(i),
        angle = i * 1.47;
      const start = 0.08 + (i % 3) * 0.309;
      const pull = job === 'harvest' ? smoothstep(progress, start, start + 0.246) : 0;
      const size = (sow ? smoothstep(progress, start, start + 0.236) : 1) * (1 - pull * pull);
      const heft = (0.97 + 0.105 * sin(i * 2.3)) * Math.max(0.002, size);
      const y = 0.041 + 0.058 * bulb + (frost ? 0.076 * snow : 0) + (reduced ? 0 : 0.19 * sin(PI * pull));
      const sway = reduced ? 0 : (0.04 + wind * 0.069) * sin(2.82 * t + angle);
      const growth = heft * leafScale;
      if (roots.visible)
        roots.setMatrixAt(
          i,
          matrix
            .makeRotationY(angle)
            .scale(scale.setScalar(heft * bulb))
            .setPosition(px, y, pz),
        );
      leaves.setMatrixAt(
        i,
        matrix
          .makeRotationY(angle + sway)
          .scale(scale.set(growth, growth * lerp(1, 0.77, snow), growth))
          .setPosition(px, y + 0.166 * heft * bulb, pz),
      );
    }
    leaves.instanceMatrix.needsUpdate = true;
    roots.instanceMatrix.needsUpdate = true;
  };
  return { plot, update };
}
