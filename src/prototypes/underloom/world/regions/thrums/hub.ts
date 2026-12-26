/** Round the great shaft (walk.ts): the Hall of Weights, the Hanging Garden, West Fray, the Bell Pull. */
import { frame } from '../../frame';
import type { Shapes } from '../../types';
import { boards, c, fold, k, lid, oak, onWall, planks, road, shelf, skyhole, timbers, type Coat, type P } from './bits';
import { bundles, outside, torn, tree, verge, type Hole } from './dress';
import { ropewalk } from './walk';

const shapes: Shapes = {
  ropewalk,

  /* 36 x 28 x 36. Where the warp was weighted: rows of clay rings, each with a name. In at the east on a gallery, y 10. */
  weights(m, r) {
    // Iron plate, sweating; the rings are the only warm thing in it, and the sun comes along the rows.
    const plate: Coat = { tex: 'plateiron', tint: 0xf2e6d8, solid: 'metal', cell: 3.4, foot: 0.4 },
      gap: Hole = ['s', 3, 14, 14.4, 24.4];
    r.floor({ ...k.rock, tint: 0x9c9a94, cell: 3 });
    for (const s of ['n', 'e', 'w'] as const) r.wall(s, plate);
    torn(m, r, gap, plate, { edge: { tex: 'girder', tint: 0x9a9086, solid: 'metal', cell: 2 }, cords: 3, posts: 1, hang: 1.6, tint: 0x9a8a6c });
    timbers(m, r, 'nsew', { every: 8.6, rails: [9, 20], coat: { tex: 'girder', tint: 0x8a8480, solid: 'metal', cell: 3 }, skip: (s, x, y) => (s === 'n' && y === 9) || (s === 's' && x > 2 && x < 15 && y !== 9) });
    lid(m, r, { every: 3.4 });
    bundles(m, r, 8, [0x8a8f90, 0xb88562, 0xa09070], { low: 21.6, long: [1.5, 3], tex: 'twist' });
    m.at(0, 0, -17.44, Math.PI, () => outside(m, 35.8, 0, 27, [[-r.doors['th-14'].at[0], 12, 3, 4]], 0x7a7468));
    // Four poles from wall to wall, hung with rings; what you walk on goes over one of them.
    for (const [z, y, h] of [[-12, 19, 15], [-4.4, 19, 16.5], [5.6, 19, 16.5], [12.6, 19, 15]] as const) {
      m.box(0, y, z, 34.8, 0.9, 0.9, oak, 'ew');
      k.weights(m, [-16.4, y, z], [z === -4.4 || z === 5.6 ? 8 : 16.4, y, z], h, { each: 1.15, size: 1, pole: false });
    }
    // Gallery along the east wall, down to the floor by the south, and a tongue out into the middle.
    planks(m, 14.4, 10, 0, 6, 34.8, undefined, { open: 'nse' });
    for (const z of [-15, -8, 7, 15]) m.box(12, 0, z, 0.7, 9.6, 0.7, oak, 'bt');
    planks(m, 5.4, 10, 0.5, 12, 3, undefined, { open: 'e' });
    for (const x of [0.4, 6]) m.box(x, 0, 0.5, 0.6, 9.6, 0.6, oak, 'bt');
    m.at(-1, 0, 15.6, -Math.PI / 2, () => c.stair(m, 0, 0, 0, 3.2, 10, 12.4, boards, { side: { ...oak } }));
    // The way north is a door in the wall with nothing before it but the rings.
    shelf(m, r, 'n', r.doors['th-14'].at[0] - 0.2, 12, 5, 3);
    k.teacup(m, -7.6, 12, -16.2, 1.1, { yaw: 2, fill: 'earth', saucer: true });
    // A long shelf under it, down from the gallery, and a strip of cork between two folds.
    shelf(m, r, 'n', 4.15, 7.4, 13.1, 4.7);
    // The north rail tore away with the staging. Its west end is 8.15 across and 1.95 up.
    m.box(9.45, 8.67, -17.27, 15.9, 0.66, 0.28, { tex: 'girder', tint: 0x8a8480, solid: 'metal', cell: 3 }, 'e');
    // Leave the slot for the torn ladder by the wall.
    shelf(m, r, 'n', -14.73, 9.35, 5.46, 4.85, { coat: oak });
    m.box(-11.275, 8.79, -14.15, 1.45, 0.56, 3.2, oak, 'w', k.floor);
    c.beam(m, [-13.1, 8.27, -13.2], [-10.65, 8.65, -13.2], 0.35, 0.33, { ...oak, solid: false });
    c.beam(m, [-10.68, 8.72, -13.2], [-9.9, 6.6, -13.4], 0.28, 0.27, { ...oak, solid: false });
    // The broken length is still fixed at the lip. Walk back up it after a miss.
    c.beam(m, [-14.17, -0.035, -14], [-2.4, 7.4, -14], 3.7, 0.48, boards);
    for (const z of [-15.5, -12.6]) c.beam(m, [-13.5, 0.02, z], [-2.18, 7.07, z], 0.36, 0.46, { ...oak, solid: false });
    for (const [x, y, sign] of [[-2.4, 7.4, -1], [-10.55, 9.35, 1]]) {
      for (const [z, reach] of [[-15.1, 0.74], [-14.6, 0.42], [-13.3, 0.68], [-12.95, 0.35]]) {
        c.beam(m, [x, y - 0.12, z], [x + sign * reach, y - reach * 1.1, z + 0.07], 0.28, 0.14, { ...boards, tint: 0xeac28c, solid: false });
      }
    }
    // A torn sling still hangs from the post end.
    c.tube(m, [[-11.95, 9.35, -12.67], [-11.93, 9.19, -12.42], [-11.35, 7.6, -12.38], [-10, 7.17, -13.34], [-9.76, 6.22, -13.18]], 0.08, c.deco({ tex: 'twist', tint: 0xe7a34a }), { n: 5 });
    k.light(m, r, -12.6, 9.35, -13, { kind: 'post' });
    fold(m, r, 'n', -0.9, 7.4, 12, { deep: 2, tall: 1 });
    if (r.flag('#caught')) k.ladder(m, r, -10.4, 0, -17.2, 3, 24);
    onWall(r, m, 'n', () => m.box(-0.9, 7.4, 0.2, 3, 5.6, 0.4, { tex: 'cork', tint: 0xb99a6c, solid: 'cork', cell: 2 }, 'b'));
    r.mark('ring', -3.4, 17, -13.6);
    const hole = r.doors['tr-hole']?.at;
    if (hole) r.mark('boards', ...hole);
    r.mark('bed', -13.6, 0, 14, Math.PI / 2);
    r.mark('cord212', -2, 0.2, 0.5);
    r.mark('page', -4.4, 0, 1.6);
    r.mark('heddle', -4, 0, -8);
    skyhole(m, r, -3, 26.6, 0, 6, 6, 22, { n: 3 });
    k.light(m, r, -11.4, 0, 15.8, { kind: 'post' });
    k.light(m, r, 13, 10, 3.4, { kind: 'post' });
    for (const [x, z] of [[-10, 1], [0, 8], [6, -8]]) r.mark('nib', x, 0, z);
  },

  /* 28 x 32 x 32. Eleven teacups on strings, one above another. In at the bottom, south; the last cup is the way up. */
  garden(m, r) {
    // A parlour, once: blue paper on the walls, a rail to hang things from, and somebody who wouldn't be told it was no place for a garden.
    const paper: Coat = { tex: 'damask', tint: 0xb4c4cc, solid: 'cloth', cell: 5 },
      gap: Hole = ['w', 1.4, 11, 13.6, 25];
    r.floor({ tex: 'turf', tint: 0xb8c08c, solid: 'cloth', foot: 0.3, cell: 4 });
    for (const s of ['n', 's', 'e'] as const) r.wall(s, paper);
    torn(m, r, gap, paper, { edge: { ...paper, cell: 2 }, tint: 0x9cb06a, cords: 4, posts: 1, hang: 4 });
    timbers(m, r, 'nsew', { every: 9, rails: [16], skip: (s, x) => s === 'w' && x > 0 && x < 12 });
    lid(m, r, { every: 3 });
    // Seen from the Combings, through the hole there.
    m.at(0, 0, -15.44, Math.PI, () => outside(m, 27.8, 0, 31, [], 0x8a7c62));
    for (const [x, z, h, R] of [[-10.4, -11.6, 9, 1.9], [10.6, 11.4, 7, 1.6], [-10.8, 11, 12, 2.1], [10.8, -12.4, 13, 1.7]]) tree(m, x, 30.4, z, h, R, 0x5f9440);
    for (const [a, b] of [[[-13, 0, 15], [-1, 0, 15]], [[-13.1, 0, -14], [-13.1, 0, 14]], [[-12, 0, -15.1], [12, 0, -15.1]], [[13.1, 0, -1], [13.1, 0, 14]]] as [P, P][]) verge(m, a, b, { each: 0.8, h: 0.9, hang: 0 });
    for (let i = 0; i < 16; i++) m.card(Math.sin(i * 2.4) * (5 + (i % 5) * 1.6), 0, Math.cos(i * 2.4) * (6 + (i % 4) * 2), 1.3, 1.2, i, { tex: 'meadowstalk', tint: 0xe4ecc4, cell: 99, sway: true });
    skyhole(m, r, 0, 30.6, 0, 10, 10, 27, { n: 4, power: 2 });
    for (let i = 0; i < 11; i++) {
      const [x, y, z, w] = cup(i);
      k.cord(m, [x, Math.min(y + w * 0.72 + 4, 30), z], [x, 31.4, z], { r: 0.07 });
      r.mark('cup', x, y, z);
    }
    r.mark('ring', cup(0)[0], 7.4, cup(0)[2]);
    r.mark('spool', ...cup(10).slice(0, 3).map((v, i) => (i === 1 ? v + 0.8 : v)) as P);
    r.mark('page', 9, 0, 9);
    k.light(m, r, 5.2, 0, 13, { kind: 'post' });
    for (const [x, z] of [[-8, 8], [8, -10]]) r.mark('nib', x, 0, z);
  },

  /* 44 x 40 x 40, open. The rags at the west edge of the cloth, hung on cables between the toll beam and the south girt. */
  westfray(m, r) {
    frame(m, r);
    const e = r.doors['th-9'].at,
      s = r.doors['th-19'].at,
      w = r.doors['mo-road'].at;
    // Cables from the toll beam (north, y 38) away to the south girt; everything here hangs from them.
    const cable = (_x: number, z: number) => 37.4 - ((z + 17) / 37) * 6 - Math.sin(((z + 17) / 37) * Math.PI) * 1.6;
    for (const x of [-17, -6, 5, 16]) k.cord(m, [x, cable(x, -17), -17], [x, cable(x, 20) - 0, 19.9], { r: 0.3, sag: 1.6, tint: k.hue.old });
    // Made fast round the toll beam at one end; at the other they go on over the Bell Pull to the girt.
    for (const x of [-17, -6, 5, 16]) {
      const rope: Coat = { tex: 'twist', tint: k.hue.old, solid: false, cell: 4 };
      c.tube(m, [[x, 37.35, -16.6], [x, 37.9, -17.4], [x, 38.1, -18.4]], 0.3, rope, { n: 7 });
      for (const o of [-0.5, 0, 0.5]) c.tube(m, [[x + o, 39.95, -14.86], [x + o, 38.8, -14.86], [x + o, 37.95, -15.8], [x + o, 37.85, -19.9]], 0.2, rope, { n: 6 });
      k.cord(m, [x, cable(x, 20), 19.8], [x, 38, 60], { r: 0.26, tint: k.hue.old });
    }
    // Where a road's cords go up between two cables, a spar lies across them.
    const tops: [number, number][] = [],
      spars: [bay: number, z: number][] = [],
      hung = (x: number, z: number) => (tops.push([x, z]), cable(x, z));
    // Roads hung from them: in from the shaft, on to the Bell Pull, and off towards the lights, as far as it goes.
    road(m, [[e[0] - 0.1, 0, e[2]], [16, -0.0, 0.4], [10, 0, 0.8], [4, 0, 1.6], [-2, 0, 2]], 5, { h: 0.5, hung, every: 2, bands: 4 });
    road(m, [[s[0], -0.02, s[2] - 0.1], [s[0], -0.02, 14], [s[0] - 0.2, -0.02, 8], [-2, -0.02, 3.6]], 4.4, { h: 0.45, hung, every: 2, bands: 4 });
    road(m, [[-4, -0.04, 2], [-7.2, -0.04, 0], [-8.6, -0.04, -1.2]], 4, { h: 0.5, bands: 3 });
    road(m, [[w[0] + 0.1, 0, w[2]], [-18.4, 0, w[2]]], 4.4, { h: 0.45, bands: 3, tint: 0x4c5344 });
    // Rag by rag towards the lights, each darker than the last.
    road(m, [[-10.7, 0.12, -1.6], [-13, 0.05, -2.6]], 3.4, { h: 0.4, hung, every: 1, bands: 2, cords: 1, tint: 0x7a8068, top: { tint: 0x7d8a6c } });
    road(m, [[-15, 0.16, -4], [-16.6, 0.1, -4.8]], 3, { h: 0.4, hung, every: 1, bands: 2, cords: 1, tint: 0x5f6654, top: { tint: 0x5f6c54 } });
    for (let i = 0; i < tops.length; i += 2) {
      const [[lx, lz], [rx, rz]] = [tops[i], tops[i + 1]],
        q = 0.5 / Math.hypot(rx - lx, rz - lz);
      for (const [x, z] of [[lx - (rx - lx) * q, lz - (rz - lz) * q], [rx + (rx - lx) * q, rz + (rz - lz) * q]]) {
        const bay = [-17, -6, 5, 16],
          j = Math.max(0, Math.min(2, bay.findIndex((v) => v > x) < 0 ? 2 : bay.findIndex((v) => v > x) - 1)),
          y = cable(x, z);
        if (spars.some(([i, at]) => i === j && Math.abs(at - z) < 0.3)) continue;
        spars.push([j, z]);
        c.tube(m, [[Math.min(bay[j], x) - 0.6, y, z], [Math.max(bay[j + 1], x) + 0.6, y, z]], 0.13, { tex: 'wetwood', tint: 0x7c6a50, solid: false, cell: 6 }, { n: 5 });
      }
    }
    for (const z of [w[2] - 2.4, w[2] + 2.4]) k.cord(m, [-19, 0, z], [-17, cable(-17, z), z], { r: 0.12 });
    // The rags. Two are roofs to stand under, others you can climb by their hems.
    for (const [x, z, ww, h, yaw] of [[-17, -10, 12, 22, 1.4], [-6, -13, 14, 28, 1.5], [5, -12, 13, 24, 1.65], [16, -10, 12, 27, 1.55], [16, 11, 13, 20, 1.5], [5, 13, 10, 17, 1.62], [-17, 10, 12, 24, 1.5]] as const) k.weave(m, x, cable(x, z) - h, z, ww, h, { yaw, belly: 1.2, holes: 2, foot: false, tint: 0x8f9a80 });
    m.box(6, 4.4, 0.6, 6.4, 0.2, 7.6, { tex: 'weave', tint: 0x9a8468, solid: 'cloth' });
    for (const [x, z] of [[3, -3], [9, -3], [3, 4.2], [9, 4.2]]) k.cord(m, [x, 4.4, z], [x + (x < 6 ? -1 : 1), cable(x, z) - 1, z], { r: 0.06 });
    r.mark('patch', -17, 14, 12);
    if (r.flag('#caught')) {
      k.weave(m, 7, 0.3, -2.7, 5.4, 27, { belly: 0.3, holes: 0, foot: false, solid: false, tint: 0x8f9a80 });
      k.ladder(m, r, 7, 0.2, -2.45, 2.8, 26);
      for (const s of [-1, 1]) k.cord(m, [7 + s * 2.4, 27, -2.7], [7 + s * 2, cable(7, -2.7), -2.7], { r: 0.1 });
    }
    r.mark('lint', -8, 0.1, -1);
    for (const p of [[16, 14, -4], [5, 12, -6]] as P[]) r.mark('perch', ...p);
    k.light(m, r, 19, 0, 3.4, { kind: 'post' });
  },

  /* 20 x 16 x 20. A cupboard of jars with a sound shut in each. In at the north, y 2. */
  bellpull(m, r) {
    const d = r.doors['th-19'].at;
    // An ochre cupboard with a window at the back of one shelf.
    const ochre: Coat = { tex: 'limewood', tint: 0xd09c4c, solid: 'wood', cell: 2.4, foot: 0.4 };
    r.floor({ ...boards, tint: 0xb0905c, cell: 2 });
    for (const s of ['n', 'e', 's'] as const) r.wall(s, ochre);
    torn(m, r, ['w', -5.6, 5.6, 2.2, 11.4], ochre, { edge: { ...ochre, tint: 0x9c7236 }, cords: 0, posts: 2, hang: 1.2, tint: 0xd0a860 });
    timbers(m, r, 'nse', { every: 9 });
    lid(m, r, { every: 2.6 });
    bundles(m, r, 7, [0xd0a860, 0x4a78a0, 0xd8d0b0], { low: 10.4, long: [1.2, 2.6], keep: (x, z) => Math.hypot(x, z - 7) < 3 });
    m.box(d[0], 0, -8, 4, 2, 2.8, boards, 'bn');
    c.stair(m, d[0], 0, -4, 3, 1.99, 2.6, boards);
    const glazes = [0xe0a03c, 0x3f78ac, 0xe0a03c, 0x6fa4b8, 0xb8662c, 0xe8dcb8, 0x3f78ac];
    let jar = 0;
    for (const side of ['e', 'w', 's'] as const)
      onWall(r, m, side, () => {
        for (const y of [1.6, 4.4, 7.2]) {
          m.box(0, y, 0.8, 16, 0.24, 1.6, { ...boards, cell: 2 }, 'n');
          for (let i = 0; i < 7; i++) if (!(side === 's' && y === 4.4 && i === 3)) c.turned(m, -6.6 + i * 2.2, y + 0.24, 0.8, [[0, 0.44], [0.9, 0.5], [1.2, 0.3], [1.4, 0.34]], 8, { tex: 'china', tint: glazes[(jar++ * 3) % 7], solid: false, glow: 0.08 });
        }
      });
    r.mark('gap', 0, 4.7, 8.6);
    r.mark('notion', 0, 0, 5);
    r.mark('page', -4, 0, 3);
    m.box(0, 0, 5, 1.6, 0.9, 1.6, oak, 'b');
    k.light(m, r, 0, 13.8, 0, { drop: 5 });
    for (const [x, z] of [[4, 0], [2, 3], [-3, -1]]) r.mark('jar', x, 0, z);
  },
};
/** The garden's cups, from the lowest: x, y of the foot, z, width. */
export function cup(i: number): [number, number, number, number] {
  const a = i * 0.92 + 0.5,
    q = 6.6 - (i % 2) * 0.8;
  return [Math.sin(a) * q, 0.9 + i * 2.35, Math.cos(a) * q, 4.2 - (i % 3) * 0.35];
}
export default shapes;
