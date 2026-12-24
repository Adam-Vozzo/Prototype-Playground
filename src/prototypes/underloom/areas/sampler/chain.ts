/** Chain Stitch: rings and cables over a long drop. */
import * as T from 'three';
import type { Coat } from '../mason';
import { prop } from '../../sim/props';
import { banner, facing, floorWord, hang, hue, marked, seam, slab, thread, v3, type Yard } from './kit';
import { nest } from './ladder';
import * as plan from './plan';

/** The swing course: centres of the rings, in order. */
export const rings = [v3(37, 13, -39.5), v3(48, 14, -42.5)];
export const high = v3(33, 27, -55);

export function chain(y: Yard) {
  const { m, game } = y,
    c = plan.chain,
    e = plan.landing;
  slab(m, c.x, c.y, c.z, c.w, c.d, { h: 5 });
  hang(m, [[c.x - 4, c.y, c.z - 4], [c.x + 4, c.y, c.z - 4], [c.x + 0.6, c.y, c.z + 4]]);
  y.spawns.chain = { pos: v3(c.x - 2.6, c.y + 0.1, c.z + 2.6), yaw: facing(c.x, c.z, rings[0].x, rings[0].z) };
  marked(m, c.y, [['rub', c.x + 3.2, c.z + 1.6, 1.2, 2], ['skid', c.x + 2.6, c.z - 2.6, 1.5, 1.6], ['curl', c.x - 1.6, c.z - 1.4, 0.5, 1.3], ['dash', c.x + 0.4, c.z + 1.8, 1.5, 1.7]]);
  floorWord(m, 'LINE', c.x + 2.8, c.y, c.z - 0.4, 0.7, Math.PI / 2, hue.ox);
  banner(m, 'chain', c.x - 2, c.y + 4, c.z - 4.4, 5.6, facing(c.x, c.z, 0, 40), 4);

  // The swings: links of a chain big enough to moor a town, one anchor ring slung under each, where nothing hides it.
  link(y, rings[0], 0.3, 0);
  link(y, rings[1], 0.2, 1);
  for (const r of rings) prop(game, 'ring', r);
  // One long links-worth of slack either side, so it reads as chain.
  linkBare(y, v3(25.4, 21.5, -38.5), 0.25, 0.9);
  linkBare(y, v3(57.4, 21.5, -44), 0.15, -0.9);

  slab(m, e.x, e.y, e.z, e.w, e.d, { h: 5 });
  hang(m, [[e.x + 4.5, e.y, e.z - 4.5], [e.x + 4.5, e.y, e.z + 4.5]]);
  marked(m, e.y, [['skid', e.x - 3.6, e.z + 1.8, 1.4, 1.9], ['heel', e.x - 2.2, e.z - 2.2, 1.2, 1.3], ['snips', e.x + 2.6, e.z - 2.4, 0.3], ['tally', e.x + 1.4, e.z + 1.9, 1.5, 1.4]]);
  floorWord(m, 'WELL DONE', e.x - 2.2, e.y, e.z, 0.62, Math.PI / 2);

  // Zip chain: three rings in a climbing line back over the needle, each a tap apart.
  const hop: [number, number, number][] = [[52.5, 15, -55], [42.5, 21, -57.5], [high.x, high.y, high.z]];
  hop.forEach(([x, h, z], i) => {
    prop(game, 'ring', v3(x, h, z));
    m.bar([x, h + 0.35, z], [x, 95, z], 0.05, { tint: 0x4d4758, solid: false, cell: 50 }, 3);
    if (i < 2) m.lathe(x, h + 0.5, z, [[0, 0.08], [0.2, 0.5], [0.32, 0.5], [0.6, 0.08]], 8, { tex: 'brass', tint: 0xb9a27a, solid: false });
  });
  // The show-off's shelf, level with a Heddle's shoulders and a good deal more.
  slab(m, high.x - 6.5, high.y - 4, high.z, 4.4, 4.4, { h: 1.4, cell: 3 });
  hang(m, [[high.x - 8.4, high.y - 4, high.z - 1.9], [high.x - 4.6, high.y - 4, high.z - 1.9]]);

  // Cables. The long one runs from the Ladder's nest to the Hoop: everything you climbed, spent at once.
  const cable: Coat = { tex: 'sm-twist', tint: 0xd8a24a, uv: 0.6, cell: 20 };
  const post = (x: number, h: number, z: number, base: number) => {
    m.bar([x, base, z], [x, h + 0.5, z], 0.16, { tex: 'plank', tint: hue.timber, uv: 2, cell: 4, solid: 'wood' }, 6);
    m.lathe(x, h + 0.35, z, [[0, 0.12], [0.12, 0.3], [0.36, 0.3], [0.5, 0.06]], 7, { tex: 'brass', tint: 0xb9a27a, solid: false });
  };
  post(nest.x - 1.6, nest.y + 2.7, nest.z - 0.4, nest.y);
  post(-5.4, 3.4, 45.6, 0);
  m.cable([nest.x - 1.6, nest.y + 2.7, nest.z - 0.4], [-5.4, 3.4, 45.6], 3.6, 0.05, cable, true);
  // And a short one from the far landing down to the Terrarium's walk. The post stands well in, so there is cable over the slab to jump for.
  post(e.x + 2.4, e.y + 4.2, e.z + 1.8, e.y);
  post(52, 3.2, -20.6, 0);
  m.cable([e.x + 2.4, e.y + 4.2, e.z + 1.8], [52, 3.2, -20.6], 1, 0.05, cable, true);
  // In line with the garden's middle aisle, so its hedges don't cross the way in.
  seam(m, [plan.knot.x + plan.knot.w / 2, plan.knot.y, c.z + 2.9], [c.x - c.w / 2, c.y, c.z + 2.9], 3);
}

/** One flattened link of timber-thick chain, long axis along x, hung over the anchor at `at`. */
function link(y: Yard, at: T.Vector3, yaw: number, turn: number) {
  const { m } = y,
    pts: T.Vector3[] = [];
  for (let i = 0; i <= 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    pts.push(new T.Vector3(Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8 * 4.6, Math.sin(a) * 2.5, 0));
  }
  m.with(new T.Matrix4().makeRotationFromEuler(new T.Euler(turn ? 0.35 : -0.2, yaw, turn ? -0.08 : 0.06)).setPosition(at.x, at.y + 3.8, at.z), () => {
    thread(m, pts, 0.5, { tex: 'verdigris', tint: 0x86a89e, solid: 'metal', cell: 6 }, 6);
  });
  m.bar([at.x, at.y + 6.2, at.z], [at.x, 95, at.z], 0.08, { tint: 0x4d4758, solid: false, cell: 50 }, 3);
}
function linkBare(y: Yard, at: T.Vector3, yaw: number, roll: number) {
  const pts: T.Vector3[] = [];
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    pts.push(new T.Vector3(Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8 * 4.4, Math.sin(a) * 2.3, 0));
  }
  y.m.with(new T.Matrix4().makeRotationFromEuler(new T.Euler(1.2, yaw, roll * 0.3)).setPosition(at), () => {
    thread(y.m, pts, 0.46, { tex: 'verdigris', tint: 0x7f9f97, solid: 'metal', cell: 6 }, 6);
  });
}
