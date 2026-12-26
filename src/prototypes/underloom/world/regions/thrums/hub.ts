/** Round the great shaft: the Ropewalk itself, the Hall of Weights, the Hanging Garden, West Fray, the Bell Pull. */
import { frame, overhead } from '../../frame';
import type { Shapes } from '../../types';
import { boards, c, fold, k, lid, marks, oak, onWall, planks, road, shelf, skyhole, timbers, well, type Coat, type Mason, type P, type ShapeKit } from './bits';
import { bundles, festoon, outside, torn, tree, verge, type Hole } from './dress';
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
    road(m, pts, 4.8, { h: 0.8, bands: 5, cords: 2, tint: 0xd2bd8c, top: { cell: 3, tint: 0xc4bb95 } });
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

/** Lamps on a line along the inside of it, post to post: from the floor one can see how far it goes, and where it doesn't. */
function handrail(m: Mason, r: ShapeKit) {
  for (const [a, b] of stretches) {
    const n = Math.max(2, Math.round((b - a - 6) / 14)),
      posts = Array.from({ length: n + 1 }, (_, i): P => {
        const ang = a + 3 + ((b - a - 6) * i) / n,
          y = Math.max(0, turnY(ang));
        m.bar(at(ang, y, R - 2.2), at(ang, y + 1.9, R - 2.35), 0.09, { ...oak, solid: false }, 4, 0.06);
        return at(ang, y + 1.86, R - 2.35);
      });
    for (let i = 1; i <= n; i++) festoon(m, r, posts[i - 1], posts[i], 0.35, 1.5);
  }
  // What they come to, on the walls.
  for (const a of [236, 296, 372, 440, 510, 590]) m.lamp(...at(a, turnY(a) + 2.6, R + 0.6), 0xffb860, 17, 2.2);
}

/** What each road out of the shaft has at its mouth: some of what is at the other end of it, and that place's own colour of lamp. No names. */
function ends(m: Mason, r: ShapeKit) {
  const lamp = (id: string, dx: number, dz: number, color: number, power = 2.2) => {
      const d = r.doors[id].at;
      k.light(m, r, d[0] + dx, d[1], d[2] + dz, { kind: 'post', color, power, reach: 16 });
      // And what comes through the doorway itself.
      r.halo(d[0] - Math.sign(d[0]) * 0.8, d[1] + 1.6, d[2], color, 7, 0.4, 0.2);
    },
    [w, n, b, f, g] = ['th-8', 'th-6', 'th-9', 'th-7', 'th-10'].map((id) => r.doors[id].at);
  // The Weights: rings by the string, and cold iron light.
  lamp('th-8', 3.4, 3.6, 0xcfe2ee);
  m.box(w[0] + 0.75, 3.3, w[2], 0.3, 9, 9.4, { tex: 'iron', tint: 0x9aa6aa, solid: false, cell: 3 }, 'w');
  for (const s of [-1, 1]) m.box(w[0] + 0.75, 0, w[2] + s * 3.2, 0.3, 3.3, 3, { tex: 'iron', tint: 0x9aa6aa, solid: false, cell: 3 }, 'wbt');
  for (const s of [-1, 1]) k.weights(m, [w[0] + 1.8, 11.6, w[2] + s * 2], [w[0] + 1.8, 11.6, w[2] + s * 7.4], 8.4, { each: 1.1, size: 1.4, solid: false });
  // The Warrens: holes, a great deal of picked felt, and lamps for people who come up to one's knee.
  for (const [dz, y, s] of [[-3, 0, 1.9], [3.1, 0, 2.2], [4.6, 2.3, 1.5], [-2.8, 2.6, 1.4], [0.6, 3.9, 1.6], [2.9, 4.9, 1.2], [-1.6, 5.4, 1.1]] as const) k.burrow(m, n[0] - 1.06, n[1] + y, n[2] + dz, s, { yaw: -Math.PI / 2, tint: 0xc9b184 });
  k.heap(m, n[0] - 2.2, n[1], n[2] + 5, 4, 3, 0.9, { tint: 0xc4a47c, tufts: 0 });
  for (const [dx, dz, h] of [[-2.4, 1.9, 1], [-4.4, 2.2, 0.8], [-6.4, 2.3, 0.9]] as const) k.light(m, r, n[0] + dx, n[1], n[2] + dz, { kind: 'post', h, size: 0.6, color: 0xffa94e, power: 1, reach: 6 });
  // Mothwood, a long way off yet: blue rag, and a light that is not anybody's stove.
  lamp('th-9', 3.4, -2.6, 0x9fb6ff);
  for (const [s, h, tint] of [[-1, 13, 0x4d5f9c], [1, 15, 0x6076b4]] as const) k.weave(m, b[0] + 1.5 + s * 0.12, b[1] + 10.6 - h + s * 0.3, b[2] + s * 3.9, 4.6, h, { yaw: Math.PI / 2, tint, belly: 0.5, holes: 2, foot: false, solid: false });
  // The Drifts: white, and it has been blowing in.
  lamp('th-7', -3, 2.6, 0xfff4e4, 2.6);
  k.weave(m, f[0] - 1.4, f[1] + 0.2, f[2] + 4.6, 5, 11, { yaw: Math.PI / 2, tint: 0xfff8f4, belly: 0.4, holes: 1, foot: false, solid: false });
  k.heap(m, f[0] - 2, f[1], f[2] - 2.6, 3.4, 2.6, 1.3, { tint: 0xf6f0ee, tufts: 0 });
  k.heap(m, f[0] - 5, f[1], f[2] - 5.4, 4, 3, 1, { tint: 0xf6f0ee, tufts: 0 });
  // The Creel, two storeys up: a red cloth over the edge, that can be seen from the floor, and brass.
  lamp('th-10', -4.5, 2.5, 0xffcf5a, 2.6);
  k.weave(m, g[0] - 5.75, g[1] - 13, g[2] - 1, 4, 13, { yaw: Math.PI / 2, tint: 0xc0453a, belly: 0.3, holes: 0, foot: false, solid: false });
  for (const [dz, tint] of [[-3, 0xc0453a], [-4.6, 0xd9a83e]] as const) c.turned(m, g[0] - 2.4, g[1], g[2] + dz, [[0, 0.7], [0.2, 0.7], [0.26, 0.55], [1.5, 0.5], [1.56, 0.7], [1.76, 0.7]], 10, { tex: 'twist', tint, solid: 'wood', uv: 2 }, { caps: 'top' });
  // The hole: something green a long way down.
  const h = r.doors['th-11'].at;
  m.lamp(h[0], 1.6, h[2] - 2.4, 0x5fd0a0, 9, 2.4);
  r.halo(h[0], 2.6, h[2] - 2, 0x5fd0a0, 5, 0.3, 0.3);
}

const shapes: Shapes = {
  /* 48 x 80 x 48. The shaft with the bob in it, and a rope wound up its wall. Doors at 0, 22, 34, 42 and 74. */
  ropewalk(m, r) {
    // Pale hemp in hanks, floor to roof. The sun gets in twice: low from the west, over the Weights, and high from the south.
    const hemp: Coat = { tex: 'wound', tint: 0xd2c096, solid: 'cloth', cell: 4, uv: 2.4, foot: 0.4 },
      holes: Hole[] = [['w', -9, 4, 18.6, 31.6], ['s', 2, 15, 47, 71]];
    r.floor({ ...k.floor, tint: 0xb4b08e, cell: 3 });
    for (const s of ['n', 'e'] as const) r.wall(s, hemp);
    torn(m, r, holes[0], hemp, { edge: { ...hemp, cell: 2 }, tint: 0xd8c69c, posts: 1, cords: 5 });
    torn(m, r, holes[1], hemp, { edge: { ...hemp, cell: 2 }, tint: 0xd8c69c, posts: 1, cords: 5, hang: 6 });
    timbers(m, r, 'nsew', { every: 23, rails: [20.4, 40.4, 60], w: 1.13, skip: (s, x, y) => (s === 'w' && x > -10 && x < 5 && y === 20.4) || (s === 's' && x > 1 && x < 16 && y === 60) || (s === 'e' && y < 0 && Math.abs(x) < 2) });
    windings(m, r, 'nsew', { thick: 1.9, every: 5, tint: 0x5a8a78, holes: [...holes, ['e', -4.2, 1.4, 42.6, 74]] });
    lid(m, r, { every: 5.5 });
    bundles(m, r, 16, [0xd8c69c, 0xc9b184, 0xb0623a], { low: 66, long: [3, 9], tex: 'wound', keep: (x, z) => Math.hypot(x, z) < 6 || Math.hypot(x + 8, z - 8) < 8 || x > 10 });
    coilRoad(m);
    handrail(m, r);
    // Landings in front of the doors, let into the corners and walls.
    const land = (id: string, w: number, d: number, side: 'e' | 'w', shift = 0) => shelf(m, r, side, side === 'e' ? r.doors[id].at[2] + shift : -r.doors[id].at[2] + shift, r.doors[id].at[1], w, d);
    land('th-6', 8.8, 9.4, 'e', 0.8);
    land('th-9', 6, 7, 'w');
    land('th-7', 10, 7, 'e', -2);
    land('th-10', 8, 5, 'e', -1);
    // Two storeys up: by rings, or from fold to fold.
    fold(m, r, 'e', -1.4, 42, 74, { deep: 3, tall: 1 });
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
    k.bob(m, 0, 3.4, 0, 30, { up: 45.6, tint: 0xd49a62 });
    c.tube(m, c.ring(0, 0.02, 0, 3, { n: 24 }), 0.05, c.deco({ tex: 'plain', tint: 0xc9a850, glow: 0.12 }), { n: 4, caps: false });
    r.mark('patch', 0, 25.8, 6.4);
    skyhole(m, r, -8, 78.6, 8, 12, 12, 74, { n: 3, power: 1.8 });
    if (r.flag('#caught')) k.ladder(m, r, 23.2, 42.2, 9.4, 3, 35, { yaw: -Math.PI / 2 });
    // What the place is called after: four strands stretched along the floor, and the sledge that was to have come towards you as they wound up.
    const hemp2 = c.deco({ tex: 'twist', tint: 0xe0cfa2, cell: 3 });
    for (let i = 0; i < 4; i++) {
      const z = -13.4 + i * 0.8;
      c.tube(m, [-9, -4, 1, 6, 11, 16].map((x, j): P => [x, 1.02 - (j % 5 ? 0.05 + ((i * 3 + j) % 3) * 0.03 : 0), c.mix(z, -12.2, j === 5 ? 0.75 : 0)]), 0.13, hemp2, { n: 6 });
    }
    m.clip(3.5, 0, -12.2, 25, 1.08, 2.7, 'cloth');
    for (const x of [-9.4, -0.6, 8]) {
      m.box(x, 0.78, -12.2, 0.34, 0.2, 3.6, oak);
      for (const s of [-1, 1]) for (const q of [-0.5, 0.5]) c.beam(m, [x + q, 0, -12.2 + s * 1.5], [x, 0.9, -12.2 + s * 1.3], 0.16, 0.2, { ...oak, solid: false });
    }
    for (let i = 0; i < 4; i++) c.tube(m, c.ring(-9.75, 1.02, -13.4 + i * 0.8, 0.26, { up: true, n: 8 }), 0.05, c.deco({ tex: 'iron', tint: 0x8a7a6c }), { n: 4, caps: false });
    m.box(17.6, 0.28, -12.2, 3.2, 0.24, 2.4, { ...boards, tint: 0xa98f66 });
    for (const s of [-1, 1]) c.beam(m, [15.6, 0.2, -12.2 + s], [19.4, 0.16, -12.2 + s], 0.2, 0.36, { ...oak, solid: false });
    c.beam(m, [16.6, 0.5, -12.2], [16.6, 1.6, -12.2], 0.5, 0.5, oak);
    k.coil(m, 18.4, 0.52, -12.2, 1.5, { tint: 0xd8c69c });
    for (const [x, z, s, tint] of [[-20.4, -16.4, 2, 0xe0cfa2], [20.2, -7, 1.9, 0xc9a870], [20.6, 19.4, 2.2, 0xe0cfa2]] as const) k.coil(m, x, 0, z, s, { tint, high: 3 });
    r.mark('bed', 14, 0, 17.6, Math.PI);
    r.mark('stall', -8, 0, -21.6, 0);
    m.box(21.4, 0, -1, 4, 0.012, 5, k.floor, 'b');
    k.light(m, r, 12, 0, 20.6, { kind: 'post' });
    ends(m, r);
    m.lamp(...at(480, 40, 10), 0xffe2b0, 22, 0.8);
    r.mark('farthing', 20, 0, -1);
    r.mark('farthing', 10, 0, 8);
    for (const a of [214, 255, 271, 318, 329, 337, 348, 396]) r.mark('farthing', ...at(a, a === 329 ? 14.2 : a === 337 ? 15.3 : undefined));
    r.mark('farthing', 20.4, 22, -19);
    r.mark('floor22', 14.4, 22, -20);
    for (const a of [430, 585]) r.mark('perch', ...at(a, turnY(a) - 0.95));
    marks(r, 'nib', [[-14, 0, -8], [-6, 0, 14], [14, 0, -8], [6, 0, -16]]);
  },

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
