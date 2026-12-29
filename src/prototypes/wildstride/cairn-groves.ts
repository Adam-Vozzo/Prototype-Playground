import * as T from 'three';
import { Forge, brass, bronze, group } from './crossing-craft';
import type { Point } from './mesh';
import { ground, rng } from './geography';
import { climate, seasons, type Season } from './seasons';
import { treeAt } from './groves';
import type { Valley } from './roam';

const { sin, cos, PI } = Math;
const gold = 0xffcf65,
  bark = 0x552f28,
  twig = 0x844931;
const palette = {
  autumn: [0x854520, 0xcd6324, 0xf39d32, 0xffc355],
  winter: [0x16383d, 0x246060, 0x469384, 0x99dcd5],
  spring: [0xaf4b62, 0xd67788, 0xf9b6ae, 0xffede5],
  summer: [0x294e35, 0x4f7f38, 0x89ac42, 0xc7d762],
};
const dust = { autumn: 0xffc35b, winter: 0xc1fbff, spring: 0xffccdb, summer: 0xffed79 };

// Folded leaves and flower petals catch light along the vein. Stitch the
// planes at the base, but keep the tips free to break up the silhouette.
function leaf(b: Forge, root: Point, a: number, length: number, width: number, lift: number, c: number) {
  const p = (d: number, w: number, y: number): Point => [
    root[0] + length * d * sin(a) + width * w * cos(a),
    root[1] + lift * d + y,
    root[2] + length * d * cos(a) - width * w * sin(a),
  ];
  const tip = p(1, 0, 0),
    mid = p(0.48, 0, 0.047),
    l = p(0.53, -1, 0),
    r = p(0.53, 1, 0);
  b.tri(root, l, mid, c, 0.74);
  b.tri(l, tip, mid, c, 0.84);
  b.tri(root, mid, r, c);
  b.tri(mid, tip, r, c, 1.11);
}
function bunch(b: Forge, season: Season, spot: Point, a: number) {
  const [x, y, z] = spot;
  if (season === 'winter') {
    // Overlapping golden scales and a pointed cap, hung below the needles.
    b.beam([x, y + 0.108, z], [x, y + 0.224, z], 0.018, 0.017, twig, 5);
    for (let j = 0; j < 3; j++) {
      const h = y - 0.139 + j * 0.083;
      b.beam([x, h, z], [x, h + 0.119, z], j === 0 ? 0.013 : 0.055, 0.089, j === 1 ? 0xf5a231 : gold, 7);
    }
    b.beam([x, y + 0.135, z], [x, y + 0.16, z], 0.082, 0.037, bronze);
  } else if (season === 'spring') {
    for (let j = 0; j < 5; j++) {
      const theta = (j * 2 * PI) / 5 + 0.16;
      const petal = (u: number, w: number): Point => {
        const dx = 0.153 * (u * cos(theta) - w * sin(theta));
        return [x + dx * cos(a), y + 0.153 * (u * sin(theta) + w * cos(theta)), z - dx * sin(a)];
      };
      b.quad(spot, petal(0.56, 0.36), petal(1, 0), petal(0.62, -0.321), 0xffe6de);
    }
    b.oval(x + 0.024 * sin(a), y, z + 0.024 * cos(a), 0.047, 0.048, 0.047, gold, 6);
  } else if (season === 'autumn') {
    for (let j = 0; j < 6; j++) {
      const u = x + sin(j * 2.399) * 0.073,
        v = z + cos(j * 2.399) * 0.073,
        h = y + 0.048 - j * 0.027;
      b.beam([x, y + 0.163, z], [u, h, v], 0.008, 0.006, twig, 4);
      b.oval(u, h, v, 0.066, 0.068, 0.064, j % 2 ? 0xf63b24 : 0xb82519, 6);
    }
  } else {
    b.beam([x, y + 0.077, z], [x + 0.029, y + 0.216, z], 0.014, 0.009, bark);
    leaf(b, [x, y + 0.142, z], a - 0.93, 0.163, 0.054, 0.062, 0xb8cf4e);
    b.loft(sin(a * 2.1) > -0.4 ? 0xe5331b : 0xf68b22, [
      [y - 0.125, 0.067, 0.059, x, z],
      [y - 0.054, 0.128, 0.116, x, z],
      [y + 0.047, 0.151, 0.146, x, z],
      [y + 0.112, 0.117, 0.104, x, z],
      [y + 0.084, 0.024, 0.028, x, z],
    ]);
  }
}

function tree(season: Season) {
  const fir = season === 'winter',
    warm = season === 'autumn';
  const [deep, mid, light, tip] = palette[season],
    rand = rng(704 + seasons.indexOf(season));
  const wood = new Forge(),
    fruit = new Forge();
  // Trunk and roots stay inside a 0.5 m circle. The canopy spreads only
  // above the ranger's shoulders. A gilt tie peeks out of the old cairn.
  const bend = fir ? 0.012 : warm ? 0.133 : -0.119;
  wood.loft(bark, [
    [-0.11, 0.188, 0.163],
    [0.417, 0.146, 0.133, -0.032],
    [0.793, 0.115, 0.099, bend * 0.332, 0.046],
    [1.236, 0.102, 0.088, bend, 0.043],
    [1.692, 0.074, 0.079, bend * 0.517],
    [2.24, 0.058, 0.05],
    [2.719, 0.022, 0.01],
  ]);
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3;
    wood.beam([-0.024, 0.562, 0], [0.389 * sin(a), -0.148, 0.389 * cos(a)], 0.081, 0.043, bark);
  }
  for (const y of [0.71, 0.78])
    wood.beam(
      [bend * 0.33, y, 0.036],
      [bend * 0.33, y + 0.046, 0.036],
      0.129,
      0.128,
      y > 0.74 ? brass : bronze,
      8,
    );
  const n = fir ? 19 : 13;
  for (let i = 0; i < n; i++) {
    const a = i * 2.399 + rand() * 0.18,
      u = i / (n - 1),
      last = i === n - 1;
    const h = fir ? 1.58 + u * 1.071 : 1.464 + u * 0.773;
    const radius = last
      ? 0.052
      : fir
        ? 0.791 - 0.617 * u
        : (warm ? 0.594 : season === 'spring' ? 0.844 : 0.748) * (0.97 - 0.251 * u) + 0.176 * rand();
    const high = fir ? h + 0.064 : 2.022 + (warm ? 0.618 : 0.462) * u + rand() * 0.18;
    const center: Point = [sin(a) * radius, high, cos(a) * radius];
    const start: Point = [h < 1.7 ? bend * 0.552 : 0, h, 0],
      joint: Point = [0.556 * center[0], (high + h) * 0.5 - (fir ? 0.102 : 0.069), 0.556 * center[2]];
    wood.beam(start, joint, 0.062 - u * 0.033, 0.043 - u * 0.017, bark, 7);
    wood.beam(joint, center, 0.047 - u * 0.014, 0.019, twig, 6);
    if (fir) {
      for (let j = -2; j <= 2; j++) {
        const sprig: Point = [center[0] * 0.55, high + 0.102, center[2] * 0.55];
        leaf(
          wood,
          sprig,
          a + j * 0.46,
          0.52 - 0.254 * u,
          0.198 - 0.051 * u,
          -0.19 + 0.042 * rand(),
          j % 2 ? deep : mid,
        );
        leaf(
          wood,
          sprig,
          a + j * 0.51,
          0.414 - 0.132 * u,
          0.121 - 0.028 * u,
          -0.064 + 0.112 * rand(),
          j % 2 ? mid : light,
        );
      }
      if (i % 2 === 0 && !last) bunch(fruit, season, [center[0], high - 0.208, center[2]], a);
    } else {
      const r = 0.269 + 0.084 * rand();
      wood.rock(...center, r, 0.288, r, mid, a, 1, light);
      wood.rock(center[0] * 0.631, high - 0.08, center[2] * 0.631, r, 0.326, r, deep, a, 0.97, mid);
      for (let j = 0; j < 13; j++) {
        const q = j * 2.399 + a;
        const point: Point = [
          center[0] + 0.136 * sin(q),
          high + 0.143 * (j / 13),
          center[2] + 0.136 * cos(q),
        ];
        leaf(
          wood,
          point,
          q,
          0.183 + rand() * 0.169,
          0.082 + rand() * 0.037,
          (j % 3) * 0.132 - 0.149,
          j % 3 === 0 ? tip : j % 3 === 1 ? light : mid,
        );
      }
      if (!last) {
        const blossom = season === 'spring',
          m = blossom ? 0.292 : 0.175;
        const x = center[0] + m * sin(a),
          y = high - (blossom ? 0.074 : 0.261),
          z = center[2] + m * cos(a);
        wood.beam(center, [x, y + 0.104, z], 0.024, 0.012, twig, 5);
        bunch(fruit, season, [x, y, z], a);
      }
    }
  }
  if (fir) {
    for (let k = 0; k < 5; k++) {
      const a = k * PI * 0.4;
      const p = (theta: number, r: number): Point => [sin(theta) * r, 2.906 + cos(theta) * r, 0];
      for (const side of [-1, 1]) {
        const heart: Point = [0, 2.906, 0.075 * side];
        fruit.tri(heart, p(a - PI / 5, 0.087), p(a, 0.178), gold);
        fruit.tri(heart, p(a, 0.178), p(a + PI / 5, 0.087), 0xffee97);
      }
    }
    wood.beam([0, 2.603, 0], [0, 2.85, 0], 0.072, 0.018, mid);
  }
  const branches = wood.mesh(),
    crop = fruit.mesh();
  // The star pine's pale needle tips already model the rime. A second
  // layer of shader snow would wash out its outline in its own season.
  branches.material.userData.noSnow = fir;
  crop.material.userData.noSnow = true;
  branches.material.userData.fade = crop.material.userData.fade = 71;
  return { branches, crop };
}

export function cairnGroves(v: Valley, blur: T.Texture) {
  const root = new T.Group();
  const models = seasons.map(tree);
  // One geometry per species. Include each material in the initial
  // cutaway pass and keep the templates in the scene's disposal tree.
  const library = group(root);
  library.visible = false;
  for (const model of models) library.add(model.branches, model.crop);
  const patches = v.sites
    .filter((p) => p.kind === 'cairn')
    .map((p) => {
      const origin = group(root, p.x, ground(p.x, p.z), p.z);
      origin.userData.site = p;
      origin.visible = false;
      const trunk = group(origin),
        branches = models[0].branches.clone(),
        crop = models[0].crop.clone();
      crop.material = crop.material.clone();
      trunk.add(branches, crop);
      const points = new T.BufferAttribute(new Float32Array(27), 3);
      const glow = new T.Points(
        new T.BufferGeometry().setAttribute('position', points),
        new T.PointsMaterial({
          map: blur,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          size: 0.214,
        }),
      );
      glow.frustumCulled = false;
      glow.raycast = () => {};
      trunk.add(glow);
      return { p, origin, trunk, branches, crop, points, glow };
    });
  return {
    root,
    update(camera: T.Camera, dark: number, reduced: boolean) {
      const climateNow = climate(v.s);
      for (const { p, origin, trunk, branches, crop, points, glow } of patches) {
        const record = treeAt(v.s, p);
        const d = camera.position.distanceToSquared(origin.position);
        origin.visible = !!record && d < 71 * 71;
        if (!origin.visible || !record) continue;
        const { season, growth, ripe } = record;
        const model = models[seasons.indexOf(season)];
        branches.geometry = model.branches.geometry;
        branches.material = model.branches.material;
        crop.geometry = model.crop.geometry;
        crop.visible = ripe;
        const time = reduced ? 0 : v.s.time,
          angle = p.id * 2.399;
        const sway = (0.011 + climateNow.wind * 0.032) * (season === climateNow.season ? 1 : 0.59);
        trunk.rotation.set(sway * sin(time * 1.79 + angle), angle, sway * cos(time * 1.29 + angle));
        const scale = 0.349 + 0.651 * T.MathUtils.smoothstep(growth, 0, 1);
        trunk.scale.set(scale, scale, scale);
        const color = dust[season];
        (crop.material as T.MeshLambertMaterial).emissive.setHex(color).multiplyScalar(0.069 + dark * 0.126);
        glow.visible = (ripe || season === climateNow.season) && d < 35 * 35;
        if (!glow.visible) continue;
        glow.material.color.setHex(color);
        glow.material.opacity = (ripe ? 1 : 0.61) * (1 - T.MathUtils.smoothstep(d, 22 * 22, 35 * 35));
        for (let i = 0; i < 9; i++) {
          const a = angle + i * 2.399 + time * 0.337;
          const r = 0.924 + 0.248 * cos(2 * a);
          points.setXYZ(i, sin(a) * r, 1.723 + 0.846 * sin(a * 1.81 + i * 0.634), cos(a) * r);
        }
        points.needsUpdate = true;
      }
    },
  };
}
