import * as T from 'three';
import { Forge, brass, bronze, group, iron, knot, lantern, oak, pitch } from './crossing-craft';
import type { Point } from './mesh';
import type { Realm, Valley } from './roam';
import { districts, has } from './roads';

const { sin } = Math;
const sides = [-1, 1];
const flax = 0xffe6ad,
  gold = 0xffc656;
const standards = {
  frost: { x: 0, y: 5.948, cloth: 0x325892, shadow: 0x253c63 },
  fen: { x: -2.658, y: 3.492, cloth: 0x21746c, shadow: 0x144842 },
  crag: { x: 2.658, y: 3.492, cloth: 0xb54721, shadow: 0x6e2c25 },
};

// A carved relief replaces the plain diamond in the cloth once a crew
// has worked with the ranger through four seasons. Use a light raised edge
// so the three trades still read at the native 256-pixel vertical scale.
function carving(g: Realm, b: Forge) {
  b.beam([0, -0.496, 0.039], [0, -0.496, 0.095], 0.395, 0.39, bronze, 12);
  b.beam([0, -0.496, 0.094], [0, -0.496, 0.119], 0.363, 0.342, gold, 12);
  b.beam([0, -0.496, 0.119], [0, -0.496, 0.134], 0.32, 0.314, standards[g].shadow, 12);
  const p = (x: number, y: number): Point => [x, y - 0.496, 0.155];
  if (g === 'frost') {
    b.rail(p(0, -0.25), p(0, 0.148), 0.068, 0.071, gold);
    for (const [y, w] of [
      [0.095, 0.207],
      [0.264, 0.145],
    ])
      b.tri(p(0, y), p(w, y - 0.242), p(-w, y - 0.242), gold);
  } else if (g === 'fen') {
    b.oval(0.044, -0.501, 0.149, 0.195, 0.108, 0.041, gold, 9);
    b.tri(p(-0.069, 0), p(-0.214, 0.13), p(-0.214, -0.13), gold);
    b.oval(0.139, -0.481, 0.191, 0.023, 0.023, 0.008, iron, 5);
  } else {
    b.rail(p(-0.139, -0.19), p(0.115, 0.164), 0.076, 0.077, gold);
    b.rail(p(-0.081, 0.188), p(0.213, -0.014), 0.14, 0.147, gold);
  }
  for (const s of sides) {
    const tip: Point = [s * 0.494, 0.432, 0.019];
    b.rail([s * 0.259, 0.042, 0], tip, 0.089, 0.101, bronze);
    b.rail(tip, [s * 0.344, 0.336, 0.031], 0.093, 0.083, gold);
    b.rail([s * 0.354, 0.219, 0.022], [s * 0.578, 0.258, 0.014], 0.086, 0.07, gold);
  }
  b.beam([0, -0.036, 0], [0, 0.217, 0], 0.091, 0.067, bronze);
  b.oval(0, 0.221, 0, 0.092, 0.13, 0.092, gold, 7);
}

function colours(parent: T.Group, g: Realm, blur: T.Texture) {
  const { x, y, cloth } = standards[g];
  const flag = group(parent, x, y, -0.17),
    mast = new Forge();
  if (x === 0) {
    mast.rail([0, -1.21, -0.252], [0, 0.011, 0], 0.132, 0.135, oak);
    for (const s of sides) mast.rail([s * 0.268, -0.854, -0.186], [0, -0.381, -0.061], 0.063, 0.064, bronze);
  } else {
    const s = Math.sign(x);
    mast.rail([-s * 0.78, -0.573, -0.246], [0, 0, 0], 0.118, 0.145, pitch);
    mast.rail([-s * 1.093, -0.088, -0.343], [-s * 0.272, 0, -0.009], 0.074, 0.088, oak);
  }
  mast.beam([-0.585, 0, 0], [0.585, 0, 0], 0.065, 0.065, bronze, 8);
  for (const s of sides) mast.oval(0.567 * s, 0, 0, 0.077, 0.08, 0.081, brass, 7);
  flag.add(mast.mesh());
  const textile = new Forge(),
    coin = new Forge(),
    body = new Forge(),
    wick = new Forge();
  for (const s of sides) {
    const a: Point = [s * 0.443, 0, 0],
      b: Point = [s * 0.443, -0.857, 0.048],
      c: Point = [0, -1.163, 0.091],
      d: Point = [0, 0, 0.037];
    textile.quad(a, b, c, d, cloth, s > 0 ? 0.94 : 1.041);
    textile.rail(a, b, 0.042, 0.038, flax);
    textile.rail(b, c, 0.047, 0.044, brass);
    for (const j of [0.065, 0.17])
      textile.rail([j * s, -0.113, 0.053], [j * s, -0.207, 0.056], 0.045, 0.04, flax);
    textile.rail([0, -0.932, 0.095], [s * 0.332, -0.717, 0.077], 0.044, 0.04, flax);
    textile.rail([0, -1.023, 0.103], [s * 0.332, -0.816, 0.087], 0.044, 0.04, bronze);
    textile.rail([0, -0.278, 0.082], [s * 0.167, -0.505, 0.073], 0.044, 0.036, flax);
    textile.rail([0, -0.711, 0.087], [s * 0.167, -0.505, 0.073], 0.044, 0.036, flax);
  }
  carving(g, coin);
  const arm = group(flag);
  arm.add(textile.mesh());
  const crest = knot(arm, coin.mesh());
  const light = group(arm, 0, -1.432, 0.096);
  body.beam([0, 0.247, 0], [0, 0.382, 0], 0.028, 0.024, bronze, 6);
  lantern(body, wick, 0, 0, 0, 1.014);
  light.add(body.mesh(), wick.finish(true));
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: blur,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      color: 0xffa235,
      opacity: 0.48,
    }),
  );
  halo.scale.setScalar(1.407);
  light.add(halo);
  return (delivered: number, t: number, wind: number) => {
    flag.visible = delivered > 0;
    if (!flag.visible) return;
    crest.visible = delivered >= 4;
    light.visible = delivered >= 8;
    arm.rotation.x = -0.072 + 0.053 * sin(t * 2.313 + x) * wind;
    arm.rotation.z = 0.048 * sin(t * 1.723 + x) * wind;
    halo.material.opacity = 0.47 + 0.039 * sin(7.46 * t - x);
  };
}

export function lodgeColours(cabin: T.Group, v: Valley, blur: T.Texture) {
  const awards = districts.map((g) => ({ g, show: colours(cabin, g, blur) }));
  // A single wire carrying the caravan's lights under the projecting
  // eaves. The fastening pins keep the curve above the door.
  const wire = new Forge(),
    bulbs = new Forge(),
    garland = group(cabin);
  for (const s of sides) {
    const at = (i: number): Point => {
      const u = i / 10;
      return [s * 2.404 * u, 4.813 - 1.665 * u - 0.419 * sin(u * Math.PI), -0.214 + 0.157 * sin(u * Math.PI)];
    };
    for (let j = 0; j < 10; j++) {
      const [x, y, z] = at(j);
      wire.beam(at(j), at(j + 1), 0.022, 0.022, 0x344c3b, 5);
      if (j % 2) {
        wire.beam([x, y, z], [x, y - 0.081, z], 0.017, 0.022, pitch, 5);
        wire.oval(x, y - 0.091, z, 0.076, 0.049, 0.081, bronze, 6);
        bulbs.oval(x, y - 0.175, z, 0.067, 0.102, 0.067, j % 4 === 1 ? 0xffbf56 : 0xffe6a6, 7);
      } else {
        for (const k of sides) {
          const end: Point = [x + k * 0.121, y - 0.109, z - 0.007];
          wire.beam([x, y + 0.011, z], end, 0.06, 0.019, k > 0 ? 0x317351 : 0x244639);
        }
        wire.oval(x, y - 0.062, z + 0.042, 0.041, 0.043, 0.047, 0xc03427, 6);
      }
    }
    wire.rail([s * 2.176, 3.158, -0.387], at(10), 0.064, 0.084, oak);
  }
  const lights = bulbs.finish(true);
  garland.add(wire.mesh(), lights);
  return (t: number, dark: number, wind: number) => {
    garland.visible = has(v.s, 'welcome');
    lights.material.color.setScalar(0.923 + 0.48 * dark + 0.083 * sin(3.44 * t));
    for (const { g, show } of awards) show(v.s.roads?.delivered[g] ?? 0, t, wind);
  };
}
