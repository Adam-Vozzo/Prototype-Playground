import * as T from 'three';
import { Batch, type Point } from './mesh';
import { seasons, type Season } from './seasons';
import { cooldown, type Valley } from './roam';
import { treeAt } from './groves';
import { has } from './roads';
import { ground } from './geography';

const { sin, cos, PI } = Math;
const { clamp, smoothstep } = T.MathUtils;
const colours = {
  autumn: [0x903522, 0xf07a2c, 0xffd45b, 0xff2935],
  winter: [0x183944, 0x23615a, 0xbde5ed, 0xffb938],
  spring: [0x923e55, 0xf188a0, 0xffddce, 0xfff8ea],
  summer: [0x2a5638, 0x79a93c, 0xcdde68, 0xff5729],
};

// Cut the trunk and crown as one piece of the relief. Fruit is a separate
// enamel inlay so it can catch light without brightening the entire tree.
function carving(season: Season) {
  const wood = new Batch(true),
    fruit = new Batch(true);
  const [shade, leaf, tips, ripe] = colours[season];
  const pine = season === 'winter';
  wood.beam([0, -0.48, 0], [0, 0.54, 0], 1.64, 1.38, 0x64332b, 8);
  wood.beam([0, 0.52, 0], [0, 0.86, 0], 1.49, 1.41, 0xeaa644, 8);
  wood.beam([0, 0.7, 0], [0, 6, 0], 0.59, 0.18, 0x512a30, 6);
  if (pine) {
    for (let i = 0; i < 3; i++) {
      const h = 2.13 + i * 2.24,
        r = 3.78 - i * 0.88;
      wood.beam([0, h, 0], [0, h + 4.77, 0], r, 0.08, i ? leaf : shade, 8);
      wood.beam([0, h + 0.48, 0], [0, h + 4.91, 0], r * 0.95, 0.07, tips, 8);
    }
    wood.beam([0, 10, 0], [0, 11.48, 0], 0.81, 0.04, 0xe1972d, 6);
  } else {
    const spreading = season === 'spring',
      rowan = season === 'autumn';
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4,
        radius = spreading ? 2.51 : rowan ? 1.29 : 1.84;
      const x = sin(a) * radius,
        z = cos(a) * radius,
        y = 4.46 + 0.48 * sin(3.1 * a) + (rowan ? j * 0.65 : 0);
      wood.beam([0, 1.48, 0], [x, y, z], 0.31, 0.17, 0x512a30, 5);
      wood.rock(x, y, z, 1.99, spreading ? 1.64 : 2.32, 1.92, j % 3 ? leaf : shade, a, 1, tips);
    }
    wood.rock(0, spreading ? 6.36 : rowan ? 8.26 : 7, 0, 2.5, 2.44, 2.38, leaf, 0, 1, tips);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4,
      y = pine ? 2.56 + (i % 3) * 2.24 : 4.85 + (i % 3) * 0.93;
    const r = pine ? 3.24 - (i % 3) * 0.83 : season === 'spring' ? 4.13 : season === 'summer' ? 3.65 : 2.93;
    const x = r * sin(a),
      z = r * cos(a);
    if (pine) fruit.beam([x, y - 0.97, z], [x, y + 0.55, z], 0.21, 0.74, ripe, 5);
    else fruit.rock(x, y, z, 0.74, 0.94, 0.74, ripe, a, 1, 0xffedac);
  }
  return { wood, fruit };
}

type Box = { left: number; right: number; top: number; bottom: number };
export function orchardMap(world: T.Scene, v: Valley, reduced: boolean) {
  const sites = v.sites.filter((p) => p.kind === 'cairn');
  const batches: T.InstancedMesh[] = [];
  function batch(b: Batch, lit: boolean) {
    const source = b.finish(lit);
    const mesh = new T.InstancedMesh(source.geometry, source.material, sites.length);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batches.push(mesh);
    world.add(mesh);
    return mesh;
  }
  const art = new Map(
    seasons.map((season) => {
      const { wood, fruit } = carving(season);
      return [season, { wood: batch(wood, false), fruit: batch(fruit, true) }];
    }),
  );
  const star = new Batch();
  for (const [r, z, colour] of [
    [1.18, 0, 0xb36b1b],
    [0.92, 0.05, 0xffdf71],
    [0.48, 0.1, 0xfff8da],
  ]) {
    const p = (i: number): Point => {
      const a = (i * PI) / 4,
        d = i % 2 ? r * 0.27 : r;
      return [cos(a) * d, sin(a) * d * 1.34, z];
    };
    for (let j = 0; j < 8; j++) star.tri([0, 0, z], p(j), p(j + 1), colour);
  }
  const gleam = batch(star, true);
  const point = new T.Vector3(),
    orientation = new T.Quaternion(),
    scale = new T.Vector3(),
    matrix = new T.Matrix4();
  const up = new T.Vector3(0, 1, 0);
  return (
    camera: T.OrthographicCamera,
    px: number,
    W: number,
    H: number,
    ox: number,
    oy: number,
    placed: Box[],
  ) => {
    const { s } = v,
      lantern = has(s, 'lantern');
    for (const mesh of batches) mesh.count = 0;
    for (const site of sites) {
      const tree = treeAt(s, site);
      if (!tree && (!lantern || cooldown(s, site))) continue;
      const { x, z, id } = site,
        y = ground(x, z) * 2.15;
      const time = reduced ? 0 : s.time;
      const size = tree ? 0.54 + 0.57 * clamp(tree.growth, 0, 1) : 1;
      const h = tree ? size * 6 : 3.6;
      point.set(x, y + h, z).project(camera);
      const u = ((point.x + 1) * W) / 2 + ox,
        w = ((1 - point.y) * H) / 2 + oy;
      // Make room for the live ranger and labels while orbiting. The
      // approach to a marked tree stays visible right up to the overlap.
      let room = 1;
      for (const box of placed) {
        const gap = Math.hypot(u - clamp(u, box.left, box.right), w - clamp(w, box.top, box.bottom));
        room = Math.min(room, smoothstep(gap, 0.5, 4 + px * h));
      }
      if (room <= 0) continue;
      if (tree) {
        const pens = art.get(tree.season)!;
        point.set(x, y, z);
        orientation.setFromAxisAngle(up, id * 2.4 + (reduced ? 0 : 0.042 * sin(1.7 * time + id)));
        matrix.compose(point, orientation, scale.setScalar(room * size));
        pens.wood.setMatrixAt(pens.wood.count++, matrix);
        if (!tree.ripe) continue;
        pens.fruit.setMatrixAt(pens.fruit.count++, matrix);
      }
      const pulse = reduced ? 1 : 0.87 + 0.24 * sin(time * 3.06 + id);
      point.set(x, y + (tree ? 12.4 * size : 4.1) * room, z);
      const glow = room * pulse * clamp(3.57 / px, 1.38, 3.15);
      matrix.compose(point, camera.quaternion, scale.setScalar(glow));
      gleam.setMatrixAt(gleam.count++, matrix);
    }
    for (const mesh of batches) {
      mesh.visible = mesh.count > 0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true;
    }
  };
}
