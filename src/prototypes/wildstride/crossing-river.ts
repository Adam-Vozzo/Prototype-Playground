import * as T from 'three';
import { Forge, knot, group, pendant, lantern, oak, iron, tar, bronze, brass } from './crossing-craft';
import type { Point } from './mesh';
import { height, rng, radius, riverZ } from './geography';

const { sin, cos, PI, abs, floor } = Math;
const stones = [0x625a57, 0x756c63, 0x5f5755, 0x847967, 0x797367];
const moss = [0x796c36, 0x8c7e40, 0x585f3a, 0x77753f];
const shale = [0x474246, 0x46434a, 0x554f51, 0x534d4d];

function river(parent: T.Group, patina: T.Texture) {
  const root = group(parent),
    rand = rng(47373);
  const choose = (list: number[]) => list[floor(rand() * list.length)];
  const water = new Forge(),
    rim = new Forge();
  const ledges = Array.from({ length: 7 }, () => new Forge());
  // Stagger strata along the length of the gorge. Omit the ferry cut,
  // including its approaches, so the gangways sit tight against the earth.
  for (const k of [1, -1]) {
    for (let x = -radius; x < radius;) {
      const w = 1.32 + rand() * 1.61;
      if (abs(x + 32) > w + 3.17) {
        const bank = ledges[floor(((x + radius) * ledges.length) / (radius * 2))];
        const bottom = 12 + k * (5.8 + rand() * 0.72);
        const h = height(x, riverZ(x) + k * 9);
        const clearance = Math.min(abs(x - 32), abs(x - 2)) < w + 2 ? 0.79 : 0;
        for (let j = 0; j < 3; j++) {
          const y = (h + 5.4) * (0.16 + 0.308 * j) - 5.79 + 0.344 * (rand() - 0.38) - clearance * (j / 2);
          const z = bottom + k * (0.93 * j + 0.34 * rand());
          bank.rock(
            x + rand() * 0.726,
            y,
            z,
            w * (0.94 + rand() * 0.24),
            (1.66 + rand() * 0.751) * Math.max(1, (h + 5.8) / 7.9),
            1.116 + 0.736 * rand(),
            j ? choose(stones) : choose(shale),
            rand() * 4,
            0.72 + j * 0.085,
            j === 2 ? choose(moss) : choose(stones),
          );
          if (Math.abs(x) < 52 && j === 2) {
            for (let m = 0; m < 5; m++) {
              const u = x + w * rand() * 0.37,
                d = 0.2 + 1.74 * rand(),
                v = z - k * 1.061;
              bank.tri(
                [u - 0.162, y + 0.691, v],
                [u + 0.168, y + 0.702, v],
                [u - 0.106, y - d, v - 0.656 * k],
                choose(moss),
              );
              bank.tri(
                [u - 0.153, y + 0.546, v],
                [u + 0.171, y + 0.543, v],
                [u - 0.01, y - 0.831 * d, v - 0.667 * k],
                choose(moss),
              );
            }
          }
        }
        if (rand() < 0.73) {
          const z = bottom - k * (0.91 + rand() * 1.4);
          bank.rock(x, -4.95, z, w * 0.66, 0.81 + rand(), 1.16, choose(shale), rand() * 5);
          for (let i = 0; i < 5; i++) {
            const u = x + rand() * 1.91 - 1,
              v = z - k * (0.82 + rand() * 0.26);
            const width = 0.42 + rand() * 0.4;
            rim.quad(
              [u - width, -4.555, v],
              [u - 0.041, -4.571, v + 0.114],
              [u + width, -4.555, v + 0.063],
              [u + 0.059, -4.571, v - 0.132],
              0x83a59b,
            );
          }
        }
      }
      x += w * (1 + 0.53 * rand());
    }
  }
  const current = [0x4f868c, 0x4f848a, 0x4c8388, 0x4b8185, 0x52848b];
  for (let i = 0; i < radius; i++) {
    const point = (x: number, j: number): Point => [
      x,
      -4.62 + 0.022 * sin(1.6 * x + 6.87 * j),
      12 + j * 1.84 + 0.19 * cos(x * 1.57 + j),
    ];
    const x = 2 * i - radius;
    for (let j = -5; j < 5; j++) {
      const c = choose(current),
        sun = 1.1 - 0.13 * abs(j + 0.5);
      const a = point(x, j),
        b = point(x + 2, j),
        d = point(x, j + 1),
        e = point(x + 2, j + 1);
      water.tri(a, d, b, c, sun);
      water.tri(b, d, e, c, sun + 0.03);
    }
  }
  const riffles = new Uint8Array(128 * 128 * 4);
  for (let j = 0; j < 128; j++)
    for (let i = 0; i < 128; i++) {
      const x = (PI * i) / 64,
        y = (PI * j) / 64;
      const bump =
        sin(12 * y + sin(x * 3) + sin(x + y)) +
        cos(6 * y + 0.69 * sin(x * 3)) +
        sin(x * 2 + cos(14 * y) + sin(x + 4 * y));
      const lum = 203 + 10 * bump + rand() * 9 + (bump > 2.12 ? 16 : 0);
      riffles.set([lum, lum, lum, 255], 4 * (i + 128 * j));
    }
  const flowMap = new T.DataTexture(riffles, 128, 128);
  flowMap.wrapS = flowMap.wrapT = T.RepeatWrapping;
  flowMap.magFilter = T.NearestFilter;
  flowMap.minFilter = T.LinearMipmapLinearFilter;
  flowMap.generateMipmaps = true;
  flowMap.needsUpdate = true;
  flowMap.repeat.set(0.41, 0.51);
  // Work in straight river coordinates, then bend the finished mesh.
  // Applying the bend after UV projection keeps the riffles parallel to
  // the banks, and adjacent chunks meet at exactly the same water level.
  function followChannel(batch: Forge, map?: T.Texture) {
    const mesh = batch.mesh(map),
      positions = mesh.geometry.getAttribute('position');
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      positions.setZ(i, positions.getZ(i) + riverZ(x) - 12);
    }
    mesh.geometry.computeVertexNormals();
    return knot(root, mesh);
  }
  followChannel(water, flowMap).userData.noShadow = true;
  for (const bank of ledges) followChannel(bank, patina);
  followChannel(rim).userData.noShadow = true;
  // Streaks follow the current from the cataracts into the reed marsh.
  const glints = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-PI / 2),
    new T.MeshLambertMaterial({ color: 0xffffff }),
    380,
  );
  glints.frustumCulled = false;
  glints.userData.noShadow = true;
  glints.receiveShadow = true;
  root.add(glints);
  const matrix = new T.Matrix4(),
    color = new T.Color();
  const flow = Array.from({ length: glints.count }, (_, i) => {
    glints.setColorAt(i, color.setHex(i % 8 === 0 ? 0xbadbd4 : i % 3 ? 0x578689 : 0x689a97));
    return [rand() * 132, rand() * 10.91 + 6.55, 0.39 + rand() * 1.53, 0.034 + rand() * 0.058];
  });
  return (time: number) => {
    flowMap.offset.x = (time * 0.114) % 1;
    for (let i = 0; i < flow.length; i++) {
      const [q, z, w, h] = flow[i];
      const x = 66 - ((q + time * (1.19 - 0.093 * abs(z - 12))) % 132);
      const swell = 0.37 + 0.51 * sin(i * 5.49 + time * 0.94);
      matrix.makeScale(w * swell * swell, 1, h).setPosition(x, -4.573, z + riverZ(x) - 12 + 0.047 * sin(time + i));
      matrix.elements[2] = matrix.elements[0] * (riverZ(x + 0.5) - riverZ(x - 0.5));
      glints.setMatrixAt(i, matrix);
    }
    glints.instanceMatrix.needsUpdate = true;
  };
}

// The south gate was torn apart by the flood. The northern bell still
// stands on its original pier. Each arch voussoir is cut on its own radius.
function viaduct(parent: T.Group, patina: T.Texture) {
  const b = new Forge(),
    light = new Forge(),
    r = rng(6131);
  const root = group(parent, 14, 0, 12);
  root.userData.place = 'echo';
  const south = new Forge();
  const choose = (list: number[]) => list[floor(r() * list.length)];
  const ivy = (b: Forge, x: number, y: number, z: number, drop: number) => {
    for (let j = 0; j < 4; j++) {
      const end = drop * (0.4 + r() * 0.6);
      const u = x + (j - 1.5) * 0.147;
      b.beam([u, y, z], [u - 0.11, y - end, z + 0.053], 0.042, 0.012, 0x544329, 4);
      for (let a = 0; a < end; a += 0.167) {
        const side = sin(43 * a) > 0.1 ? -1 : 1;
        b.tri(
          [u, y - a, z],
          [u + side * 0.185, y - a + 0.064, z + 0.056],
          [u + side * 0.147, y - a - 0.207, z + 0.204],
          choose(moss),
        );
      }
    }
  };
  const north = b;
  for (const k of [1, -1]) {
    const b = k === 1 ? south : north;
    const z = k * 9.79;
    b.box(0, -1.854, k * 8.125, 5.885, 6.76, 3.701, 0x393439);
    for (let j = 0; j < 8; j++)
      for (let i = -2; i <= 2; i++) {
        const y = -4.309 + 0.745 * j;
        b.box(
          i * 1.17 + (j % 2 ? 0.133 : -0.124),
          y,
          k * 6.62,
          1.155,
          0.711,
          1.42 + r() * 0.47,
          choose(stones),
          r() * 0.045,
        );
      }
    // Crushed bridge ribs are supported by the two surviving piers.
    for (const side of [-1, 1]) {
      const x = side * 2.522;
      for (let j = 0; j < 7; j++) {
        b.box(
          x,
          -4.192 + j * 0.77,
          k * (7.43 + j * 0.065),
          1.827 - j * 0.081,
          0.742,
          4.403 - j * 0.18,
          choose(stones),
        );
      }
      const last = side === k ? 5 : 4;
      for (let i = 0; i < last; i++) {
        const p = (a: number, rad: number, x: number): Point => [x, -3.87 + sin(a) * rad * 0.68, k * cos(a) * rad];
        const a = i * 0.201,
          h = a + 0.197;
        const band = (u: number) => [p(a, 5.503, u), p(h, 5.503, u), p(h, 7.004, u), p(a, 7.004, u)];
        const l = band(x - 0.76),
          g = band(x + 0.76);
        b.join(l, g, choose(stones), 1, 0.12);
        b.cap(l, choose(stones), false);
        b.cap(g, choose(stones), true);
      }
      for (let i = 0; i < 5; i++) {
        const u = k * (5.254 + i * 1.24 + (k === 1 ? 0.622 : 0.195));
        b.box(x, 1.323, u, 1.08, 0.62, 1.207, choose(stones));
        if (i > 1) b.box(x, 1.989, u, 0.754, 0.727, 1.158, choose(stones), i === 2 ? 0.112 : 0);
      }
      // Towers taper in both directions with alternating stone courses.
      const towerX = side * 3.179,
        rows = k < 0 ? 11 : side < 0 ? 6 : 4;
      b.box(towerX, 0.829, z, 2.59, 1.678, 2.724, 0x54494a);
      b.box(towerX, 1.55 + rows * 0.249, z, 1.289, rows * 0.521, 1.312, 0x483e41);
      for (let i = 0; i < rows; i++) {
        const cap = i === 0 || i === rows - 1 || i === 3;
        const size = 1.927 - i * 0.081 + (cap ? 0.377 : 0);
        const y = 1.791 + 0.533 * i;
        b.box(towerX, y, z, size, 0.512, size, choose(stones), 0.06 * r() - 0.03);
        if (cap) b.box(towerX, y + 0.181, z, size + 0.123, 0.162, size + 0.123, 0x595252);
        if (i === 1 || i === 4)
          for (const v of [-1, 1]) {
            b.box(towerX + v * 0.69, y, z + 0.18, 0.433, 0.483, size - 0.121, choose(stones));
          }
      }
      if (k === -1) {
        b.loft(
          0x3f4e4c,
          [
            [7.346, 1.22, 1.22, towerX, z],
            [7.763, 0.758, 0.738, towerX, z],
            [9.098, 0.177, 0.171, towerX, z],
          ],
          4,
        );
        b.beam([towerX, 8.863, z], [towerX, 9.844, z], 0.087, 0.062, bronze);
        b.oval(towerX, 9.23, z, 0.141, 0.177, 0.141, brass);
        pendant(b, towerX, 6.386, z + 0.927, 2.825, 1.49);
      } else {
        b.rock(
          towerX - 0.122,
          1.38 + rows * 0.533,
          z,
          0.89,
          0.71,
          0.78,
          choose(stones),
          r() * 3.1,
          0.94,
          choose(moss),
        );
        ivy(b, towerX, 1.573 + rows * 0.533, z + 0.99, 1.825);
        b.beam([towerX, 2.29, z + 0.889], [towerX, 3.651, z + 1.599], 0.109, 0.059, iron);
        b.beam([towerX, 3.641, z + 1.587], [towerX, 3.426, z + 1.587], 0.033, 0.027, iron);
        lantern(b, light, towerX, 3.026, z + 1.587, 1.53);
      }
      ivy(b, x, 2.23, k * 7.781, 1.436 + r() * 1.914);
      // Broken chain droops into the river from a splintered handrail.
      b.rail([x, 2.271, k * 10.476], [x, 2.271, k * 6.396], 0.223, 0.199, oak);
      for (let j = 0; j < 10; j++) {
        const drop = (i: number): Point => [
          x + 0.056 * sin(0.45 * i),
          2.23 - 0.37 * i,
          k * (6.398 - 0.951 * (1 - Math.exp(-i * 0.43))),
        ];
        b.beam(drop(j), drop(j + 1), 0.045, 0.045, iron, 5);
      }
    }
    for (let j = -2; j <= 2; j++) {
      const tip = 4.825 + r() * 0.93;
      b.box(j * 0.993, 0.771, k * (tip + 6.713) * 0.5, 0.988, 1.48, 6.73 - tip, choose(stones));
      for (let i = 0; i < 5; i++)
        b.box(j * 1.013, 1.427, k * (i * 0.99 + tip + 0.52), 0.978, 0.228, 0.96, choose(stones), 0.06 * r());
    }
    for (let i = 0; i < 11; i++) {
      const x = r() * 6.93 - 3.47;
      b.rock(
        x,
        -4.71,
        k * (0.45 + r() * 4.716),
        0.735 + r(),
        0.686 + r() * 1.419,
        0.763 + r(),
        choose(stones),
        r() * 4,
        0.72,
        choose(moss),
      );
    }
  }
  const archZ = -9.82;
  for (let i = 0; i < 13; i++) {
    const a = (PI * i) / 13 + 0.003,
      h = (PI * (i + 1)) / 13 - 0.003;
    const p = (angle: number, rad: number, z: number): Point => [cos(angle) * rad, 4.272 + sin(angle) * rad, z];
    const key = i === 6;
    const row = (z: number) => [
      p(a, 2.57, z),
      p(h, 2.57, z),
      p(h, key ? 3.84 : 3.55, z),
      p(a, key ? 3.84 : 3.55, z),
    ];
    const l = row(archZ - (key ? 0.885 : 0.692)),
      g = row(archZ + (key ? 0.885 : 0.692));
    b.join(l, g, choose(stones));
    b.cap(l, choose(stones), false);
    b.cap(g, key ? 0xab8d61 : choose(stones), true);
  }
  b.box(0, 5.918, archZ, 5.021, 0.384, 0.577, tar);
  b.box(0, 6.156, archZ, 4.763, 0.104, 0.448, bronze);
  for (const d of [-1, 1]) b.rail([d * 2.664, 4.485, archZ], [d * 1.303, 5.921, archZ], 0.181, 0.205, oak);
  b.beam([0, 5.887, archZ], [0, 5.321, archZ], 0.112, 0.127, iron, 9);
  // Bell and clapper share the pivot of the oak headstock.
  const bell = new Forge();
  bell.loft(
    0xbd7c37,
    [
      [-1.379, 0.969, 0.969],
      [-1.265, 0.867, 0.867],
      [-0.914, 0.632, 0.632],
      [-0.258, 0.545, 0.545],
      [-0.101, 0.401, 0.401],
      [0, 0.223, 0.223],
    ],
    16,
  );
  for (const [y, w] of [
    [-1.363, 1.003],
    [-1.23, 0.885],
    [-0.959, 0.699],
    [-0.344, 0.575],
  ])
    bell.beam([0, y, 0], [0, y + 0.071, 0], w, w - 0.024, brass, 16);
  bell.beam([0, -1.393, 0], [0, -1.378, 0], 0.869, 0.859, tar, 16);
  bell.beam([0, -1.875, 0], [0, -1.388, 0], 0.054, 0.059, iron);
  bell.oval(0, -1.816, 0, 0.155, 0.189, 0.155, bronze);
  const chime = knot(root, bell.mesh(patina), 0, 5.493, archZ);
  // The signal starts furled beside the north landing, then rises into
  // view on the keeper's pole as soon as the ranger calls across.
  const flag = new Forge();
  b.beam([1.585, 1.34, -14.11], [1.585, 6.516, -14.11], 0.083, 0.063, oak, 8);
  b.oval(1.585, 6.533, -14.11, 0.117, 0.151, 0.117, brass);
  b.beam([1.476, 1.754, -14.11], [1.476, 6.381, -14.11], 0.024, 0.017, bronze);
  b.box(1.585, 1.676, -14.11, 0.476, 0.717, 0.472, 0x736356);
  for (const side of [-1, 1]) {
    flag.quad(
      [0, side * 0.543, 0],
      [1.931, side * 0.438, 0.211],
      [1.37, 0, 0.1],
      [0, 0, 0],
      side === -1 ? 0xc85021 : 0xdc6224,
    );
    flag.rail([0.694, side * 0.377, 0.122], [0.382, 0, 0.047], 0.054, 0.057, 0xffe2a6);
    flag.rail([0.694, side * 0.377, 0.122], [1.02, 0, 0.114], 0.054, 0.057, 0xffe2a6);
  }
  const signal = knot(root, flag.mesh(), 1.585, 2.445, -14.11);
  knot(root, b.mesh(patina));
  knot(root, light.finish(true)).userData.place = 'arch';
  knot(root, south.mesh(patina)).userData.place = 'arch';
  return (time: number, rung: boolean, raised: number) => {
    signal.position.y = 2.445 + raised * 3.273;
    signal.scale.x = 0.074 + raised * 0.926;
    signal.rotation.y = 0.183 * sin(time * 2.811) + 0.136 * sin(time * 0.919);
    signal.rotation.z = 0.076 * sin(time * 3.417);
    chime.rotation.x = (rung ? 0.109 : 0.023) * sin(time * 1.764);
  };
}

export function riverCut(root: T.Group, patina: T.Texture) {
  const water = river(root, patina),
    bell = viaduct(root, patina);
  return (time: number, rung: boolean, raised: number) => {
    water(time);
    bell(time, rung, raised);
  };
}
