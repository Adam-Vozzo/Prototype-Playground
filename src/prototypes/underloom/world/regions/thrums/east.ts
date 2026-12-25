/** The east side: the Warrens, Jawrun, the Fringe, the Snip Gallery. */
import { bales, bundles, dolls, litter, torn, type Hole } from './dress';
import { frame } from '../../frame';
import type { Shapes } from '../../types';
import { c, dark, fold, k, lid, oak, onWall, planks, road, shelf, skyhole, timbers, way, type Coat, type P } from './bits';

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Ground of the Warrens: felt that has been slept in for years, banked up to the east. */
export function warrenAt(x: number, z: number) {
  let y = 0.12 * Math.sin(x * 0.7) * Math.cos(z * 0.6);
  for (const [a, b, q, h] of [[-9, -9, 6, 3.2], [-3, 2, 5, 2.4], [-12, 3, 4.4, 1.7], [0, 14, 5, 2.1], [1, -13.4, 6, 4.2]]) y = Math.max(y, h * smooth(q, q * 0.25, Math.hypot(x - a, z - b)));
  // The bank up to the shelf by the north side of the Post.
  y = Math.max(y, 8 * smooth(-4.4, 8.6, x) * smooth(4.6, 1.4, z) * smooth(-13.4, -9, z));
  return Math.max(0.02, y);
}
/** The Fringe's road, from the shaft up to the Drifts. */
export const fringeRoad = way([[-22, 0, -0.7], [-15, 0.4, -0.9], [-4, 2.6, -3], [6, 5.4, -8.6], [15, 8.6, -7], [17.4, 11.2, 2], [12, 14, 11], [2, 16.6, 14.4], [-8, 19, 10], [-9, 20.8, 2], [-1, 22, -3.4], [9, 22.8, -3.4], [16.4, 23.8, 1], [17.6, 25.4, 12], [17.3, 26, 22]], 3);

const shapes: Shapes = {
  /* 36 x 20 x 36. Nibs live here, round the foot of the north-east Post. In at the west, y 0; out at the east, y 8. */
  warrens(m, r) {
    frame(m, r);
    // A meadow with a lid on. The day comes in low from the south and lies along the hills.
    const sack: Coat = { tex: 'weave', tint: 0xb8a868, solid: 'cloth', cell: 3 },
      gap: Hole = ['s', -11, 6, 7.4, 16];
    for (const s of ['n', 'e', 'w'] as const) r.wall(s, sack);
    torn(m, r, gap, sack, { edge: { ...sack, cell: 2 }, tint: 0xb0b464, cords: 6, hang: 3 });
    bales(m, r, 'nsew', [0xb0a05c, 0x98a05c, 0xc8b46c, 0xa88a50], { holes: [gap], tex: 'weave', h: 2.8, long: 6, tie: 0x7a5a3a });
    timbers(m, r, 'nsew', { every: 11, rails: [13], skip: (s, x) => s === 's' && x > -12 && x < 7 });
    lid(m, r, { every: 3.4 });
    c.lie(m, 0, 0, 35, 35, 40, 40, (u, v) => warrenAt(u * 17.5, v * 17.5) - 0.02, { tex: 'turf', tint: 0xd0c88c, solid: 'cloth', foot: 0.3, cell: 4 });
    // It is let grow where nobody runs: between the hills and along the walls.
    for (let i = 0; i < 54; i++) {
      const x = Math.sin(i * 2.4) * (3 + ((i * 7) % 14)),
        z = Math.cos(i * 2.4) * (3 + ((i * 7) % 14));
      if (x > 8 && z < 2) continue;
      m.card(x, warrenAt(x, z) - 0.05, z, 1 + (i % 3) * 0.3, 0.7 + (i % 4) * 0.2, i, { tex: i % 3 ? 'tuft' : 'meadowstalk', tint: i % 3 ? 0xb4b45c : 0xf0e8c0, cell: 99, sway: true });
    }
    // The shelf by the east door, hollow underneath: the hole a little too big for a Nib.
    planks(m, 13, 8, -8.5, 8.8, 17.7, undefined, { open: 'en', top: { ...k.floor, cell: 2 } });
    m.box(8.5, 5.4, -5.4, 0.4, 2.2, 11.6, oak, 'tb');
    m.box(8.9, 0.95, -14.2, 0.9, 6.65, 6.3, { ...k.litter, solid: 'cloth', cell: 2 }, 'n');
    c.tube(m, [[8.4, 0.02, -15.4], [8.3, 0.9, -15.2], [8.35, 1.12, -14], [8.3, 0.9, -12.8], [8.4, 0.02, -12.6]], 0.16, c.deco({ tex: 'twist', tint: k.hue.old }), { n: 6 });
    for (const z of [-11, -5.4, 0.2]) m.box(16, 0, z, 0.8, 7.6, 0.8, oak, 'bt');
    r.mark('pocket', 13.6, 0.4, -14);
    for (const [x, z, yaw, s] of [[-9, -3.4, 0, 1.1], [-3, 6.6, 0, 1], [-13.6, 7, 0.4, 0.9], [-4.6, -9, -1.5, 1], [3.6, 10.4, -0.4, 1.1]]) {
      k.burrow(m, x, warrenAt(x, z), z, s, { yaw });
      r.mark('den', x, warrenAt(x, z) + 0.1, z, yaw);
    }
    r.mark('jaw', 3, warrenAt(3, -14), -14, -1);
    skyhole(m, r, -6, 18.6, -2, 6, 6, 16, { n: 3 });
    k.light(m, r, -15, 0, 11, { kind: 'post' });
    k.light(m, r, 15.6, 8, 2.2 - 4, { kind: 'post' });
    for (const p of [[-15.4, 14.3], [-8, 11], [-6, 1], [0, -4], [5, -4], [10, -3], [15.6, -0.7]] as [number, number][]) r.mark('farthing', p[0], p[0] > 8 ? 8 : warrenAt(...p), p[1]);
  },

  /* 44 x 32 x 44, open. The last tassels, and a lit road that winds up through them to the white. */
  fringe(m, r) {
    frame(m, r);
    // From the cables, or from the road's own underside where it goes over itself.
    const top = (x: number, z: number, y: number) => {
      const over = fringeRoad.filter((p) => p[1] > y + 4 && Math.hypot(p[0] - x, p[2] - z) < 3.6).sort((a, b) => a[1] - b[1])[0];
      return over ? over[1] - 0.8 : x > 3.6 && x < 12.4 ? 26 : 30.5;
    };
    // Cables from the east rail to the shaft's outside and to the Drifts.
    for (const z of [-15, -3, 9, 18]) {
      k.cord(m, [4, 30, z], [-22, 31.4, z + 1], { r: 0.26, sag: 1.4, tint: k.hue.old });
      k.cord(m, [12, 30, z], [22, 31.6, z - 1], { r: 0.26, sag: 0.4, tint: k.hue.old });
    }
    road(m, fringeRoad, 4.6, { h: 0.6, bands: 5, hung: top, every: 4 });
    const l = r.doors['th-13'].at;
    road(m, way([[l[0], 0, -22], [l[0], 0.3, -19.4], [17.8, 3.7, -15], [14.2, 8.3, -9.3]], 2.4), 3.6, { h: 0.5, bands: 4 });
    for (const [x, z, h, y] of [[-16, 6, 14, 28], [-17, -9, 18, 29], [-6, -14, 12, 24], [-2, 18, 13, 29], [20, -14, 12, 28], [9, 19.4, 10, 25], [-15, 17, 16, 29.4], [20.4, 9, 9, 21], [3, 4, 11, 19]] as const) k.tassel(m, x, y, z, h, { cord: Math.max(0.5, 30.5 - y), tint: h > 13 ? k.hue.bone : k.hue.cord });
    for (let i = 3; i < fringeRoad.length - 1; i += 6) {
      const p = fringeRoad[i],
        q = fringeRoad[i + 1],
        d = Math.hypot(q[0] - p[0], q[2] - p[2]);
      k.light(m, r, p[0] - ((q[2] - p[2]) / d) * 2, p[1], p[2] + ((q[0] - p[0]) / d) * 2, { kind: 'post' });
    }
    // Two places to stand under, on the way: a tassel's head come down over the road, and the road over itself.
    m.zone('shelter', 6, 5, -8.6, 8, 4, 6);
    r.mark('lint', -16, 0.6, -0.9);
    r.mark('heddle', ...fringeRoad[Math.round(fringeRoad.length * 0.72)]);
    fringeRoad.forEach((p, i) => i % 3 === 1 && r.mark('farthing', ...p));
    for (const i of [6, 12, 20]) r.mark('nib', ...fringeRoad[i]);
  },

  /* 28 x 20 x 56. A gully with a Shuttlejaw in it. In at the west, z 11, y 0; its den is at the north end; out at the south, y 12. */
  jawrun(m, r) {
    // Horn, sawn and polished by going past. Cold in the shade; what sun there is gets as far as the den, and the owner lies in it.
    const horn: Coat = { tex: 'buttonhorn', tint: 0xc8c4d0, solid: 'stone', foot: 0.4, cell: 6 },
      gap: Hole = ['w', -7, 8, 12.8, 18.6],
      bone: Coat = c.deco({ tex: 'bone', tint: 0xf0e6c8, cell: 1 });
    r.floor({ ...k.floor, tint: 0xc8bca4, cell: 4 });
    for (const s of ['n', 's', 'e'] as const) r.wall(s, horn);
    torn(m, r, gap, horn, { edge: { ...horn, cell: 3 }, tint: 0x9a9080, cords: 4 });
    timbers(m, r, 'nsew', { every: 9, from: 9, rails: [9.4, 15], skip: (s, x, y) => s === 'w' && x > -8 && x < 9 && y > 12 });
    lid(m, r, { along: 'x', every: 3.6 });
    bundles(m, r, 7, [0xb8ac90, 0x8a7c6c], { low: 13.5, long: [1.5, 3] });
    // Sorted by size, smallest to the door. The place for the next one is ready.
    for (let i = 0; i < 15; i++) {
      const L = 0.3 + i * i * 0.0125,
        z = 7.4 - i * 0.62 - i * i * 0.03,
        R = 0.03 + L * 0.045;
      if (i === 12) continue;
      m.bar([-7 - L * 0.5, R * 1.6, z], [-7 + L * 0.5, R * 1.6, z + 0.05], R, bone, 5);
      for (const s of [-1, 1]) for (const q of [-1, 1]) c.turned(m, -7 + s * L * 0.5, 0, z + q * R * 0.9, [[0, R * 0.8], [R * 1.4, R * 1.5], [R * 3, R * 0.7]], 5, bone);
    }
    // Banks down both sides, higher to the east, and a spine of clods to go round.
    c.lie(m, 0, 0, 26.8, 54.8, 26, 40, (u, v) => {
      const x = u * 13.4,
        z = v * 27.4,
        e = 3.6 * smooth(6.6, 12.4, x + Math.sin(z * 0.4) * 1.2) * smooth(24, 18, z),
        w = 2.6 * smooth(-7.6, -12.6, x + Math.sin(z * 0.5) * 1) * (Math.abs(z - 11.3) < 4 ? 0 : 1) * smooth(18, 14, z),
        s = 1.9 * smooth(2.6, 0.6, Math.hypot((x + 1) * 1, Math.max(0, Math.abs(z + 2) - 7) * 0.8));
      return Math.max(e, w, s) - 0.05 + Math.sin(x * 1.3 + z) * 0.06;
    }, { ...k.litter, tint: 0xc0b09a, solid: 'cloth' });
    // Up at the south end: shelves with a jump between each.
    for (const [x, z, y, w, d] of [[8, 16.6, 2.2, 7, 4], [10, 21, 4.4, 6, 4.2], [4.4, 24.6, 6.4, 5.4, 5.4], [-1.4, 24.8, 8.4, 5, 5], [-6, 21.4, 10.2, 4.6, 4.4], [-9.2, 25, 12, 7.8, 4.6]] as const) c.ledge(m, x, 0, z, w, y, d, { ...horn, cell: 3 }, { top: { ...k.floor, tint: 0xa8a090, cell: 2 }, under: false });
    r.mark('den', 0, 0, -23.6, 0);
    r.mark('temper', -5.6, 0.2, -25);
    for (const [x, z] of [[7, 8], [6, -8], [0, -20], [-7, -10], [-7, 4]]) r.mark('walk', x, 0.2, z);
    for (const [x, z] of [[-10, 16], [11, -4]]) r.mark('nib', x, 2, z);
    skyhole(m, r, 0, 18.6, 12, 6, 6, 16, { n: 2 });
    m.lamp(0, 8, -14, 0xdcebc4, 14, 0.5);
    k.light(m, r, -9.4, 12, 22.6, { kind: 'post' });
    k.light(m, r, -11.6, 0, 8, { kind: 'post' });
  },

  /* 48 x 44 x 32. Snips asleep over a drop, and rings to cross by. In at the west, y 0; on to the Creel at the north, y 18. */
  gallery(m, r) {
    frame(m, r);
    const n = r.doors['cr-thrums'].at;
    r.floor({ ...k.floor, cell: 4 });
    // Curtains, floor to roof, and nothing left whole that hangs in reach of a beak.
    const plush: Coat = { tex: 'velvet', tint: 0xc8b0b8, solid: 'cloth', cell: 6 },
      gap: Hole = ['s', -2, 14, 13, 25];
    for (const s of ['n', 'e', 'w'] as const) r.wall(s, plush);
    torn(m, r, gap, plush, { edge: { ...plush, cell: 3 }, tint: 0xb07a80, cords: 5, posts: 1, hang: 4 });
    timbers(m, r, 'nsew', { every: 9.6, rails: [11, 24, 36], skip: (s, x, y) => s === 's' && x > -3 && x < 15 && y !== 11 && y !== 36 });
    lid(m, r, { every: 4 });
    dolls(m, [-23, 24, -6], [-4, 33, -15], 0xf0e6cc);
    dolls(m, [23, 30, -10], [4, 26, -15], 0xe8c890, { h: 1.7 });
    dolls(m, [-23, 15, 10], [-9, 19, 15], 0xc8d4dc, { h: 1.1 });
    dolls(m, [-23, 36, 2], [23, 34, 9], 0xf0e6cc, { h: 1.5, sag: 4 });
    litter(m, [-20, 0, 2], [20, 0, 2], 60, 26, [0xf0e6cc, 0xe8c890, 0xc8d4dc, 0xb8626a]);
    // Balconies: up the south side on foot, then nothing but rings.
    for (const [side, x, y, w, d] of [['s', 14, 2.2, 6, 4], ['s', 7, 4.4, 5, 4], ['s', 0.4, 6.6, 5, 4], ['s', -7, 8.8, 6, 4.4]] as const) shelf(m, r, side, x, y, w, d);
    shelf(m, r, 'n', n[0] + 2.4, n[1], 12.8, 5);
    fold(m, r, 'e', -8, 0, n[1], { deep: 2.8, tall: 1 });
    shelf(m, r, 'e', 6, 15, 7, 4.6);
    for (const p of [[-7, 20, 1], [5, 17.8, 4], [12.6, 23, -7.4], [18, 24, 5]] as P[]) {
      r.mark('ring', ...p);
      k.cord(m, [p[0], 43, p[2]], [p[0], p[1] + 0.5, p[2]], { r: 0.07, tint: k.hue.old });
    }
    if (r.flag('#caught')) k.ladder(m, r, 8.2, 0, -15.2, 3, 23);
    r.mark('hoard', 21, 15, 5);
    r.mark('bed', -20, 0, -7, Math.PI / 2);
    for (const p of [[-14, 30, -2], [-2, 33, 6], [6, 32, -6], [15, 34, 3], [2, 35, 0]] as P[]) r.mark('perch', ...p);
    skyhole(m, r, 6, 42.6, 0, 10, 8, 40, { n: 4, power: 2 });
    k.light(m, r, -18, 0, -10, { kind: 'post' });
    k.light(m, r, n[0] - 3, n[1], n[2] + 4.4, { kind: 'post' });
  },
};
export default shapes;
const _: Coat = dark;
void _;
void onWall;
