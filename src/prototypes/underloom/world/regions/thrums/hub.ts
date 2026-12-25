/** Round the great shaft: the Ropewalk itself, the Hall of Weights, the Hanging Garden, West Fray, the Bell Pull. */
import { frame, overhead } from '../../frame';
import type { Shapes } from '../../types';
import { boards, c, fold, k, lid, marks, oak, onWall, road, shelf, skyhole, timbers, well, type Coat, type Mason, type P } from './bits';
import { windings } from './opening';

const deg = Math.PI / 180;
/** The Ropewalk's path: a rope as thick as a road, wound up the inside of the shaft. Angle from east by way of north; radius to its middle. */
export const R = 18.8;
/** Angle and height along it, and which stretches are still there. */
const turnY = (a: number) => (a <= 400 ? ((a - 212) / 188) * 22 : a <= 531 ? 22 + ((a - 400) / 131) * 12 : 34 + ((a - 531) / 179) * 8);
export const at = (a: number, y = Math.max(0, turnY(a)), q = R): P => [Math.cos(a * deg) * q, y, -Math.sin(a * deg) * q];
export const stretches: [number, number][] = [[214, 258], [268, 322], [345, 400], [400, 455], [470, 531], [531, 628], [640, 710]];

function coilRoad(m: Mason) {
  for (const [a, b] of stretches) {
    const n = Math.max(2, Math.round((b - a) / 9)),
      pts = Array.from({ length: n + 1 }, (_, i) => at(a + ((b - a) * i) / n));
    road(m, pts, 4.8, { h: 0.8, bands: 5, cords: 2, top: { cell: 3 } });
    // Let into the wall on beams, with a strut under each.
    for (let i = a === 400 ? 2 : 0; i <= n; i += 2) {
      const ang = a + ((b - a) * i) / n,
        y = turnY(ang) - 0.8,
        co = Math.cos(ang * deg),
        si = Math.sin(ang * deg),
        out = 23.4 / Math.max(Math.abs(co), Math.abs(si));
      if (y < 1.2) continue;
      c.beam(m, at(ang, y - 0.3, R - 2.2), at(ang, y - 0.3, out), 0.5, 0.6, { ...oak, solid: false });
      if (y > 5) c.beam(m, at(ang, y - 0.6, R - 0.4), at(ang, y - 4.4, out), 0.4, 0.4, { ...oak, solid: false });
    }
  }
}

const shapes: Shapes = {
  /* 48 x 80 x 48. The shaft with the bob in it, and a rope wound up its wall. Doors at 0, 22, 34, 42 and 74. */
  ropewalk(m, r) {
    r.floor({ ...k.floor, cell: 3 });
    r.walls({ ...k.wall, tint: 0x7c8a6e, cell: 4 });
    timbers(m, r, 'nsew', { every: 23, rails: [20.4, 40.4, 60], w: 1.13 });
    windings(m, r, 'nsew', { thick: 1.9, every: 5, tint: 0x8c9276 });
    lid(m, r, { every: 5.5 });
    coilRoad(m);
    // Landings in front of the doors, let into the corners and walls.
    const land = (id: string, w: number, d: number, side: 'e' | 'w', shift = 0) => shelf(m, r, side, side === 'e' ? r.doors[id].at[2] + shift : -r.doors[id].at[2] + shift, r.doors[id].at[1], w, d);
    land('th-6', 8.8, 9.4, 'e', 0.8);
    land('th-9', 6, 7, 'w');
    land('th-7', 10, 7, 'e', -2);
    land('th-10', 8, 5, 'e', -1);
    // Two storeys up: by rings, or from fold to fold.
    fold(m, r, 'e', -1.4, 42, 74, { deep: 3 });
    marks(r, 'ring', [[14.6, 50.4, 4], [13.4, 58.8, -4], [14.6, 67, 3], [15.4, 76.8, -7], [-4.2, 31, 4.4]]);
    // The way down is under the bob's shoulder, and somebody has wound a rope round it so that nothing rolls in.
    well(m, r, 'th-11', 5.2, { ring: 7.4 });
    // Cords of the stretches that are gone, with what still hangs in the gaps to go across by.
    for (const [a, y] of [[329, 14.2], [337, 15.3], [462, 27.9]] as const) {
      const p = at(a, y);
      k.fascine(m, p[0], p[1], p[2], 2.6, 2.6, { h: 0.8, yaw: a * deg });
      const ov = overhead(r, p[0], p[2])?.y ?? 79;
      k.cord(m, [p[0], y, p[2]], [p[0], Math.min(ov, 79), p[2]], { r: 0.09, tint: k.hue.old });
    }
    // The bob, over the mark it was hung to find.
    k.bob(m, 0, 3.4, 0, 30, { up: 45.6 });
    c.tube(m, c.ring(0, 0.02, 0, 3, { n: 24 }), 0.05, c.deco({ tex: 'brass', tint: 0x9a8f68 }), { n: 4, caps: false });
    r.mark('patch', 0, 25.8, 6.4);
    skyhole(m, r, -8, 78.6, 8, 12, 12, 74, { n: 6, power: 2.4 });
    if (r.flag('#caught')) k.ladder(m, r, 23.2, 42.2, 9.4, 3, 35, { yaw: -Math.PI / 2 });
    r.mark('bed', 14, 0, 17.6, Math.PI);
    r.mark('stall', -8, 0, -21.6, 0);
    m.box(21.4, 0, -1, 4, 0.012, 5, k.floor, 'b');
    k.light(m, r, 12, 0, 20.6, { kind: 'post' });
    k.light(m, r, -20.4, 0, 10, { kind: 'post' });
    for (const [id, dx, dz] of [['th-6', -3, 3.6], ['th-9', 3, -2.4], ['th-7', -3, 2.4], ['th-10', -2, 3.4]] as const) {
      const d = r.doors[id].at;
      k.light(m, r, d[0] + dx, d[1], d[2] + dz, { kind: 'post' });
    }
    for (const a of [300, 380, 480, 600]) m.lamp(...at(a, turnY(a) + 6, 12), 0xdcebc4, 18, 0.7);
    r.mark('farthing', 20, 0, -1);
    r.mark('farthing', 10, 0, 8);
    for (const a of [214, 255, 271, 318, 329, 337, 348, 396]) r.mark('farthing', ...at(a, a === 329 ? 14.2 : a === 337 ? 15.3 : undefined));
    r.mark('farthing', 20.4, 22, -19);
    r.mark('floor22', 14.4, 22, -20);
    for (const a of [430, 585]) r.mark('perch', ...at(a, turnY(a) - 0.95));
    marks(r, 'nib', [[-14, 0, -8], [-6, 0, 14], [14, 0, -12], [6, 0, -16]]);
  },

  /* 36 x 28 x 36. Where the warp was weighted: rows of clay rings, each with a name. In at the east on a gallery, y 10. */
  weights(m, r) {
    r.floor({ ...k.rock, cell: 3 });
    r.walls({ ...k.wall, cell: 3 });
    timbers(m, r, 'nsew', { every: 8.6, rails: [9, 20] });
    lid(m, r, { every: 3.4 });
    // Four poles from wall to wall, hung with rings; what you walk on goes over one of them.
    for (const [z, y, h] of [[-12, 19, 15], [-4.4, 19, 16.5], [5.6, 19, 16.5], [12.6, 19, 15]] as const) {
      m.box(0, y, z, 34.8, 0.9, 0.9, oak, 'ew');
      k.weights(m, [-16.4, y, z], [z === -4.4 || z === 5.6 ? 8 : 16.4, y, z], h, { each: 1.15, size: 1, pole: false });
    }
    // Gallery along the east wall, down to the floor by the south, and a tongue out into the middle.
    m.box(14.4, 9.6, 0, 6, 0.4, 34.8, { ...boards, cell: 2 }, 'nse');
    for (const z of [-15, -8, 7, 15]) m.box(12, 0, z, 0.7, 9.6, 0.7, oak, 'bt');
    m.box(5.4, 9.6, 0.5, 12, 0.4, 3, { ...boards, cell: 2 }, 'e');
    for (const x of [0.4, 6]) m.box(x, 0, 0.5, 0.6, 9.6, 0.6, oak, 'bt');
    m.at(-1, 0, 15.6, -Math.PI / 2, () => c.stair(m, 0, 0, 0, 3.2, 10, 12.4, boards, { side: { ...oak } }));
    // The way north is a door in the wall with nothing before it but the rings.
    shelf(m, r, 'n', r.doors['th-14'].at[0] - 0.2, 12, 5, 3);
    k.teacup(m, -7.6, 12, -16.2, 1.1, { yaw: 2, fill: 'earth', saucer: true });
    // A long shelf under it, down from the gallery, and a strip of cork between two folds.
    shelf(m, r, 'n', 2.2, 7.4, 17, 3.4);
    fold(m, r, 'n', -0.9, 7.4, 12, { deep: 2 });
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
    r.floor({ ...k.floor, cell: 3 });
    r.walls({ ...k.wall, tint: 0x8fa07e, cell: 3 });
    timbers(m, r, 'nsew', { every: 9, rails: [16] });
    lid(m, r, { every: 3 });
    skyhole(m, r, 0, 30.6, 0, 10, 10, 27, { n: 4, power: 2 });
    for (let i = 0; i < 11; i++) {
      const [x, y, z, w] = cup(i);
      k.cord(m, [x, Math.min(y + w * 0.72 + 4, 30), z], [x, 31.4, z], { r: 0.07 });
      r.mark('cup', x, y, z);
    }
    r.mark('ring', cup(0)[0], 7.4, cup(0)[2]);
    r.mark('spool', ...cup(10).slice(0, 3).map((v, i) => (i === 1 ? v + 2.4 : v)) as P);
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
    // Roads hung from them: in from the shaft, on to the Bell Pull, and off towards the lights, as far as it goes.
    road(m, [[e[0] - 0.1, 0, e[2]], [16, -0.0, 0.4], [10, 0, 0.8], [4, 0, 1.6], [-2, 0, 2]], 5, { h: 0.5, hung: cable, every: 2, bands: 4 });
    road(m, [[s[0], -0.02, s[2] - 0.1], [s[0], -0.02, 14], [s[0] - 0.2, -0.02, 8], [-2, -0.02, 3.6]], 4.4, { h: 0.45, hung: cable, every: 2, bands: 4 });
    road(m, [[-4, -0.04, 2], [-7.2, -0.04, 0], [-8.6, -0.04, -1.2]], 4, { h: 0.5, bands: 3 });
    road(m, [[w[0] + 0.1, 0, w[2]], [-18.4, 0, w[2]]], 4.4, { h: 0.45, bands: 3, tint: 0x4c5344 });
    // Rag by rag towards the lights, each darker than the last.
    road(m, [[-10.7, 0.12, -1.6], [-13, 0.05, -2.6]], 3.4, { h: 0.4, hung: cable, every: 1, bands: 2, cords: 1, tint: 0x7a8068, top: { tint: 0x7d8a6c } });
    road(m, [[-15, 0.16, -4], [-16.6, 0.1, -4.8]], 3, { h: 0.4, hung: cable, every: 1, bands: 2, cords: 1, tint: 0x5f6654, top: { tint: 0x5f6c54 } });
    for (const z of [w[2] - 2.4, w[2] + 2.4]) k.cord(m, [-19, 0, z], [-17, cable(-17, z), z], { r: 0.12 });
    // The rags. Two are roofs to stand under, others you can climb by their hems.
    for (const [x, z, ww, h, yaw] of [[-17, -10, 12, 22, 1.4], [-6, -13, 14, 28, 1.5], [5, -12, 13, 24, 1.65], [16, -10, 12, 27, 1.55], [16, 11, 13, 20, 1.5], [5, 13, 10, 17, 1.62], [-17, 10, 12, 24, 1.5]] as const) k.weave(m, x, cable(x, z) - h, z, ww, h, { yaw, belly: 1.2, holes: 2, foot: false, tint: 0x8f9a80 });
    m.box(6, 4.4, 0.6, 6.4, 0.2, 7.6, { tex: 'weave', tint: 0x9a8468, solid: 'cloth' });
    for (const [x, z] of [[3, -3], [9, -3], [3, 4.2], [9, 4.2]]) k.cord(m, [x, 4.4, z], [x + (x < 6 ? -1 : 1), cable(x, z) - 1, z], { r: 0.06 });
    r.mark('patch', -17, 14, 12);
    r.mark('lint', -8, 0.1, -1);
    for (const p of [[16, 14, -4], [5, 12, -6]] as P[]) r.mark('perch', ...p);
    k.light(m, r, 19, 0, 3.4, { kind: 'post' });
  },

  /* 20 x 16 x 20. A cupboard of jars with a sound shut in each. In at the north, y 2. */
  bellpull(m, r) {
    const d = r.doors['th-19'].at;
    r.floor({ ...boards, cell: 2 });
    r.walls({ ...k.wall, tint: 0x8d8468, cell: 2 });
    timbers(m, r, 'nsew', { every: 9 });
    lid(m, r, { every: 2.6 });
    m.box(d[0], 0, -8, 4, 2, 2.8, boards, 'bn');
    c.stair(m, d[0], 0, -4, 3, 1.99, 2.6, boards);
    const glass: Coat = { tex: 'china', tint: 0xb8c8b4, solid: false };
    for (const side of ['e', 'w', 's'] as const)
      onWall(r, m, side, () => {
        for (const y of [1.6, 4.4, 7.2]) {
          m.box(0, y, 0.8, 16, 0.24, 1.6, { ...boards, cell: 2 }, 'n');
          for (let i = 0; i < 7; i++) if (!(side === 's' && y === 4.4 && i === 3)) c.turned(m, -6.6 + i * 2.2, y + 0.24, 0.8, [[0, 0.44], [0.9, 0.5], [1.2, 0.3], [1.4, 0.34]], 8, glass);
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
