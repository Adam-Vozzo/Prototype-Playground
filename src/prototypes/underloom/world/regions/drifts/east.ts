/** The east lofts, held on the same columns: the store where the teasels seeded, the shed the herd walks through, the bins, and the bay nobody reaches the end of. */
import type { Shape } from '../../types';
import {
  after, boards, c, chance, chill, columns, deco, duct, flight, gallery, girder, glazing, hump, iron, k, land, lineShaft, mix, old, portal, pressed, rags, ruin, smooth, swell, tau, track, tube, turned, wall,
  type Coat, type Ground, type Mason, type P,
} from './mill';
import { cart, rubbed, skep, sprouts, swept, tram } from './dress';

/* ---------- Teasel Thicket ---------- */
/** A teasel that got to the light: a bent stem with a head of hooks on it, and leaves lower down. */
export function teasel(m: Mason, x: number, y: number, z: number, h: number, s: number, lean = 0) {
  const r = chance(m, x, y, z, 5),
    a = lean || r() * tau,
    b = 0.12 * h,
    pts = c.spline([[x, Math.max(0.03, y - 0.4), z], [x + Math.sin(a) * b * 0.3, y + h * 0.5, z + Math.cos(a) * b * 0.3], [x + Math.sin(a) * b, y + h - s * 0.4, z + Math.cos(a) * b]], 6) as P[];
  tube(m, pts, (t) => mix(0.045, 0.03, t) * (1 + h * 0.18), { tex: 'twist', tint: 0x8d7f5e, solid: h > 4 ? 'wood' : false, uv: 0.6 }, { n: 5, caps: false });
  k.burr(m, pts[6][0], y + h - s * 0.55, pts[6][2], s, { tint: 0x9a7c5a });
  for (let i = 0; i < 3; i++) {
    const q = pts[1 + i],
      f = r() * tau,
      l = 0.5 + h * 0.13;
    for (const e of [0, Math.PI]) {
      const d: P = [Math.sin(f + e), 0, Math.cos(f + e)],
        w: P = [d[2] * 0.12 * l, 0, -d[0] * 0.12 * l];
      m.quad([q[0] - w[0], q[1], q[2] - w[2]], [q[0] + w[0], q[1], q[2] + w[2]], [q[0] + d[0] * l + w[0] * 0.2, q[1] + l * 0.5, q[2] + d[2] * l + w[2] * 0.2], [q[0] + d[0] * l - w[0] * 0.2, q[1] + l * 0.5, q[2] + d[2] * l - w[2] * 0.2], { tex: 'twist', tint: 0x7f8060, double: true, solid: false, cell: 99 });
    }
  }
}
const thicket: Shape = (m, r) => {
  r.daylight();
  r.outlook();
  const low = after(r) ? 2 : 0,
    wave = swell(r),
    pts: P[] = [[-21.8, 0, 16.3], [-9, 0.3, 14.4], [5, 0.7, 13.2], [15, 1.9, 10], [17, 3, 3.6], [8, 3.6, 1.4], [-6, 4.4, 1.4], [-16, 5.2, -1.4], [-17, 5.6, -7], [-8, 6.2, -8.6], [6, 7.2, -8.4], [15, 8.4, -11], [16.3, 10, -17.6], [16.3, 10, -21.8]],
    way = track(pts, 2.6),
    // Four shelves of it, each held back by a rack of combs, with a way through at alternate ends.
    shelf: Ground = (x, z) =>
      0.4 + 3.4 * (1 - smooth(5.4, 8.2, z - (x > 10 ? (x - 10) * 0.1 : 0))) + 2.3 * (1 - smooth(-4.6, -1.8, z)) + 2.6 * (1 - smooth(-14.6, -11.8, z)) + 0.05 * (z < 7 && z > -3 ? 8 - x : z <= -3 ? x + 4 : 0) + 0.3 * wave(x, z, 8),
    ground: Ground = pressed((x, z) => Math.max(0.03, shelf(x, z) + 1.6 * hump(x, z, -14, 20, 10, 6) + 2 * hump(x, z, 1, 21, 14, 7) - low * smooth(0, 1.5, shelf(x, z))), [way], 2.2);
  r.floor({ ...boards, tint: 0x857a78 });
  land(m, r, ground, { step: 1.9, ways: low ? [] : [way], bare: low ? 0.09 : 0 });
  // With the wind gone the teasels have it to themselves, and come up wherever the boards let them.
  if (low) sprouts(m, [[-17, 15.6, 8], [-10, 11, 7], [-4, 15.8, 9], [2.6, 17.6, 6], [6.4, 11.2, 8], [11.4, 14.6, 7], [-14, 3.4, 7], [-4, 0.6, 8], [6, 3.4, 7], [14.4, 5, 6], [-9, -6.6, 7], [3, -10.4, 7], [16.6, -8, 6]], ground);
  // Four walls and a corner of the roof. The combs go on holding back what the walls no longer do.
  const roof = 17,
    standing = (x: number, z: number) => z < 0 && x > -4;
  ruin(m, r, 'n', { top: (x) => mix(13.4, 17.5, smooth(-10, 8, x)), hole: { y: 9.6, w: 3, h: 3, skip: (x) => x > -6 }, wool: 0.4 });
  ruin(m, r, 'e', { top: (z) => mix(17, 9, smooth(-8, 14, z)) + 0.8 * Math.sin(z / 2), hole: { y: 6, w: 3.2, h: 7, skip: (z) => z > 8 }, wool: 0.4 });
  ruin(m, r, 's', { top: (x) => 7.4 + 2.4 * Math.sin(x / 6 + 1), hole: { y: 3.6, w: 3.4, h: 6, skip: (x) => x > 12 }, wool: 0.45 });
  ruin(m, r, 'w', { top: (z) => mix(14.5, 8.6, smooth(-12, 8, z)) + Math.sin(z / 3), hole: { y: 6.8, w: 3.2, h: 6, skip: (z) => z < -14 }, wool: 0.4 });
  glazing(m, r, { y: roof, rise: 2.5, bones: standing, missing: (x, z) => z > -10 || x < 8 });
  columns(m, r, ground, (x, z) => (standing(x + 2, z) || standing(x + 2, z - 4) ? roof - 1.2 : ground(x, z) + 5 + 2 * Math.sin(x + z * 2)), { every: 2, broken: (x, z) => !(standing(x + 2, z) || standing(x + 2, z - 4)) });
  // The racks: gigs of wire combs, for raising a nap.
  for (const [x0, x1, z, y, h] of [[-21, -8, 7, 0.2, 3.6], [-7, 10.5, 7, 0.4, 3.6], [-11.5, 4, -3, 3.4, 3.2], [5, 21, -3, 3, 3.6], [-21, -6, -13, 5.4, 3.4], [-5, 9.5, -13, 6.4, 3.4]] as const) {
    const w = x1 - x0;
    m.box((x0 + x1) / 2, y - 0.6 < 0 ? 0 : y - 0.6, z, w - 0.12, h - 0.66, 0.86, { ...old, tint: 0x857870 });
    k.hackle(m, (x0 + x1) / 2, y + h - 1.4, z + 0.1, w, 2, { rows: 2 });
  }
  for (const [x, z, h, s] of [[-19, 9.5, 6, 1.7], [-3, 19.5, 5, 1.5], [3, 9.4, 7.5, 2.1], [-13, 20, 4, 1.2], [19.6, 14, 6, 1.6], [20, -1, 6.4, 1.9], [1, 4.4, 5.5, 1.7], [-12, 4.6, 4.6, 1.5], [-20, 2, 7, 2.2], [-1, -5, 5, 1.6], [9, -5.2, 6, 1.9], [-20, -11, 6, 1.8], [-12, -17, 7, 2.4], [-3, -19.6, 5, 1.8], [5, -16, 6, 2], [20.4, -9, 4.6, 1.5], [11, -20.4, 4.4, 1.4]] as const) teasel(m, x, ground(x, z), z, h, s);
  for (const [x, z, s] of [[-6, 18.2, 2.4], [8, 17, 1.4], [12, 2, 1.8], [-1, -11.2, 1.3], [-16, -18, 3], [2, -19, 2.2]] as const) k.burr(m, x, ground(x, z) - 0.2, z, s);
  rags(m, r, way, ground, { every: 11, from: 4, lit: (i) => i % 3 === 0 });
  portal(m, r, 'dr-3');
  portal(m, r, 'dr-16', { lamp: false });
  // The comb store, in the corner. It has filled up to the lintel.
  const Q = Math.max(0.02, ground(19.2, 19.4) - 0.4);
  m.box(19.2, 0, 19.4, 4.36, Q + 0.04, 3.9, { ...old }, 'b');
  m.box(19.24, Q, 17.3, 4.3, 3.38, 0.24, { ...old, tint: 0x8d7c74 }, 'b');
  for (const s of [-1, 1]) m.box(17.1, Q, 19.4 + s * 1.7, 0.24, 3.4, 0.9, { ...old, tint: 0x8d7c74 }, 'b');
  m.box(17.1, Q + 2.5, 19.4, 0.24, 0.9, 2.6, { ...old, tint: 0x8d7c74 });
  k.cap(m, 19.2, Q + 3.4, 19.3, 4.8, 4.5, 0.4);
  k.light(m, r, 16.9, Q + 3.1, 17.4, { kind: 'wall', yaw: -Math.PI / 2, reach: 8, size: 0.8 });
  // Combs came out of here in baskets, once a week.
  skep(m, 13.6, ground(13.6, 17.6), 17.6, 0.4, false);
  skep(m, 15, ground(15, 19.8), 19.8, 1.1);
  r.mark('lintwall', 17.1, Q, 19.4, Math.PI / 2);
  r.mark('patch', 19.9, Q + 0.05, 19.4);
  if (!low) chill(m, r, 0.35);
  r.mark('brazier', -17.4, ground(-17.4, 19), 19);
  r.mark('brazier', 12.4, ground(12.4, -8.2), -8.2);
  for (const [x, z] of [[6, 17.6], [-13, 1.6], [4, -0.6], [-4, -8.2], [12.6, -15.4]] as const) r.mark('teasel', x, ground(x, z), z);
  portal(m, r, 'dr-15', { lamp: false });
};

/* ---------- The Fleece Walk ---------- */
const BALES = 9;
const walk: Shape = (m, r) => {
  const low = after(r) ? 2 : 0,
    wave = swell(r),
    // Out along the west side into the wind, round the end, and back with it behind you.
    way = track([[-17.6, 8, -23.7], [-13, 7.6, -21], [-11, 6.8, -12], [-11, 5.6, 2], [-11, 4.6, 16], [-9.5, 3.8, 28], [-1, 3.2, 33], [8, 2.6, 28], [9.5, 2, 16], [8.6, 1.4, 0], [8, 0.8, -18], [4, 0.2, -32], [2.3, 0, -39.6]].map(([x, y, z]): P => [x, Math.max(0.03, y - low * smooth(-38, -26, z) * (x < -12 && z < -20 ? 0.2 : 1)), z]), 3),
    base: Ground = (x, z) => {
      const west = mix(7.8, 4, smooth(-30, 30, z)),
        east = mix(0.5, 3, smooth(-36, 32, z));
      return mix(west, east, smooth(-6, 2, x + (z > 24 ? (z - 24) * 0.5 : 0)));
    },
    ground: Ground = pressed(
      (x, z) => Math.max(0.03, base(x, z) + 0.45 * wave(x, z, 10) + 2.6 * hump(x, z, -17, 6, 9, 30) + 2.2 * hump(x, z, 17, -14, 9, 34) + 3 * hump(x, z, 16, 34, 18, 14) + 2.4 * hump(x, z, -16, -38, 14, 12) - low),
      [way],
      3,
    );
  r.floor({ ...boards, tint: 0x857a78 });
  // The middle, x -5.6 to 1: engines in a row with the lint packed hard between them, too sheer to climb.
  const west = -5.6,
    east = (z: number) => mix(0.6, 2.6, smooth(-30, 0, z)),
    S = 24,
    top = (z: number) => 12.8 - low * 1.2 - (z + 40) * 0.062 + 0.4 * Math.sin(z * 0.7);
  land(m, r, ground, { step: 2, ways: low ? [] : [way], coat: (x, z) => (x > west + 0.6 && x < east(z) - 0.8 && z < S - 1 ? null : k.floor), bare: low ? 0.09 : 0 });
  // Packed in layers, a winter to each, and bellied where the damp got in.
  const layers = 5,
    bulge = (u: number, v: number) => 4 * v * (1 - v) * (0.42 * wave(u, v * 23, 7) + 0.3 * wave(u + 40, v * 31, 3)),
    face = (n: number, at: (u: number, v: number) => P) => {
      for (let j = 0; j < layers; j++) {
        const coat: Coat = { ...k.floor, tint: [0xc9c3d6, 0xe2dde8, 0xd2ccdc, 0xe6dfe4, 0xdcd6e4][j], foot: j ? 0 : 0.25 };
        for (let i = 0; i < n; i++) m.quad(at(i / n, j / layers), at((i + 1) / n, j / layers), at((i + 1) / n, (j + 1) / layers), at(i / n, (j + 1) / layers), coat);
      }
    },
    N = 20,
    zAt = (u: number) => mix(-39.4, S, u),
    ins = 0.7,
    ends = (u: number) => smooth(0, 0.04, u) * smooth(1, 0.96, u);
  face(N, (u, v) => [west + ins * v - bulge(zAt(u), v) * ends(u), top(zAt(u)) * v, zAt(u)]);
  face(N, (u, v) => [east(zAt(1 - u)) - ins * v + bulge(zAt(1 - u) + 9, v) * ends(u), top(zAt(1 - u)) * v, zAt(1 - u)]);
  face(4, (u, v) => [mix(west + ins * v, east(S) - ins * v, u), top(S) * v, S - ins * v + (u > 0 && u < 1 ? 1.5 * bulge(u * 8 + 3, v) : 0)]);
  for (let i = 0; i < N; i++) {
    const [z, e] = [zAt(i / N), zAt((i + 1) / N)],
      [y0, y1, a0, a1] = [top(z), top(e), east(z), east(e)];
    m.quad([west + ins, y1, e], [a1 - ins, y1, e], [a0 - ins, y0, z], [west + ins, y0, z], k.floor);
    k.cornice(m, [west + ins, y0, z], [west + ins, y1, e], { h: 0.8 });
    k.cornice(m, [a1 - ins, y1, e], [a0 - ins, y0, z], { h: 0.8 });
  }
  // The last of them stands with its nose out: a doffer drum in its frame, and the tray the fleece came off on.
  k.roller(m, -1.5, 3.2, S + 0.9, 3.2, 6.6, { wool: true, stand: 3.2 });
  k.roller(m, -1.5, 5.7, S - 0.1, 1.5, 6.2, { stand: false });
  c.tilted(m, -1.5, 1.7, S + 3, 0, 0.32, 0, () => m.box(0, 0, 0, 6, 0.14, 2.2, { ...old, tint: 0x9a8a80 }));
  for (const z of [-27, -11, 5, 18]) {
    k.roller(m, -1.8, 5.6 - (z + 27) * 0.05, z, 7, 9.6, { stand: false });
    // The iron it hangs in, which shows on the lane's side.
    for (const s of [-1, 1]) m.box(west + 0.2, 0, z + s * 3.9, 0.7, 9.4 - low * 1.2 - (z + 27) * 0.05, 0.55, { ...iron, tint: 0x7a7684 });
    m.box(west + 0.14, 8.6 - low * 1.2 - (z + 27) * 0.05, z, 0.5, 0.7, 8.6, { ...iron, tint: 0x7a7684 });
  }
  // The wind main comes out of the mill's attic and along the top of them, and turns round into a horn. A branch goes off to the field.
  duct(m, c.spline([[-2, 10, -39.4], [-2, 10, 0], [-2, 10, 24], [-3.4, 10, 32], [-7.4, 10, 36], [-10.6, 10, 34.6], [-11, 10, 31]], 16) as P[], 1.3);
  c.tilted(m, -11, 10, 31, Math.PI, Math.PI / 2, 0, () => {
    turned(m, 0, 0, 0, [[0, 1.35], [1.2, 1.6], [2.4, 2.3], [3.2, 3.3], [3.4, 3.5]], 14, { ...iron, tint: 0x9a94a0, cell: 2 }, { caps: false });
    turned(m, 0, 0, 0, [[0.2, 1.2], [1.2, 1.5], [2.4, 2.2], [3.2, 3.2], [3.4, 3.5]], 14, { tex: 'iron', tint: 0x4a4654, solid: false, cell: 2 }, { caps: false, inner: true });
  });
  duct(m, [[-2, 10.6, -14], [-2, 16, -14], [-4, 17, -14], [-17.4, 17, -14]], 1);
  lineShaft(m, [-1.8, 20, -38], [-1.8, 20, -12], { every: 8.6, roof: 23.6, to: [null, [-1.8, 11.5, -27], null, [-1.8, 11, -11]] });
  // The shed's walls, and as much of its roof as leans on the mill. South there is hardly a wall at all: that is where it comes in.
  const roof = 24,
    standing = (x: number, z: number) => z < -22 || (z < -6 && x > -6);
  ruin(m, r, 'n', { top: (x) => 25.6 - Math.abs(x) * 0.12, wool: 0.35 });
  ruin(m, r, 'w', { top: (z) => mix(mix(23.6, 25, smooth(-14, 2, z)), 14, smooth(8, 36, z)) + Math.sin(z / 4), hole: { y: 14.4, w: 3.6, h: 6.5, skip: (z) => z < -18 && z > -30 }, wool: 0.4 });
  ruin(m, r, 'e', { top: (z) => mix(21.8, 11, smooth(-14, 26, z)) + 0.9 * Math.sin(z / 3), hole: { y: 7.2, w: 3.4, h: 7.5, skip: (z) => z < 0 }, wool: 0.4 });
  ruin(m, r, 's', { top: (x) => 8.6 + 1.6 * Math.sin(x / 3), hole: { y: 5.4, w: 4, h: 6 }, wool: 0.45 });
  glazing(m, r, { y: roof, rise: 3.4, bones: standing, missing: (x, z) => z > -28 || Math.sin(x * 2 + z) > 0 });
  columns(m, r, ground, (x, z) => (standing(x, z - 3) ? roof - 1.2 : x > 0 ? 14.6 + 2 * Math.sin(z) : ground(x, z) + 6 + 3 * Math.sin(z * 1.3)), { every: 2, r: 0.42, broken: (x, z) => !standing(x, z - 3) });
  // The mill's old end wall, and its attic window, which is a door now.
  k.roof(m, 2.3, 3.6, -37.9, 8, 3, 2.6, { ends: false });
  // Along the east wall, up to the bins.
  gallery(m, [15.9, Math.max(1, ground(15.9, 24) + 0.2), 24], [15.9, 18, -34], 2.6, { hold: 'left', rail: 'r', gaps: [[21, 24], [41, 44.4]] });
  gallery(m, [15.9, 18, -33.8], [15.9, 18, -39.3], 2.8, { hold: 'left', rail: '' });
  gallery(m, [14.6, 18, -37.8], [10, 18, -37.8], 3, { hold: 'right', rail: 'l' });
  portal(m, r, 'dr-4');
  portal(m, r, 'dr-6');
  portal(m, r, 'dr-5');
  // Nothing stands in the lane itself: it is as wide as a Fleece. Its rags are up on the bales.
  rags(m, r, way, ground, { every: 11, from: 64, off: 2.4, lit: (i) => i % 3 === 1, blow: Math.PI, h: 3.2 });
  // Forty years of Fleeces have leant on these two; and the cart the bales came off, on its nose under the horn.
  rubbed(m, -12, ground(-12, -8), -8, 0.42);
  rubbed(m, -12, ground(-12, -24), -24, 0.42);
  rubbed(m, 4, ground(4, 24), 24, 0.42);
  cart(m, -15, ground(-15, 30.6) - 0.15, 30.6, 2.86, { nose: 0.25, load: 1 });
  if (!low) swept(m, 2.3, 0.05, -37.4, 3.4, 3, 0, [4.6, 2.6, -39.2]);
  if (low) {
    tram(m, [[-17.6, 5.98, -23.7], [-13, 5.9, -23.4]]);
    tram(m, [[2.3, 0, -39.6], [6.4, 0, -33], [9, 0, -24], [9, 0, 8]]);
    cart(m, 9, 0.16, -20, 0, { nose: 0.02, load: 2 });
    sprouts(m, [[12, -10, 9], [6, -16, 7], [10.4, 3, 9], [6.8, -30, 6], [-9, 24, 8], [-12.4, 8, 6], [-9.6, -6, 6], [3, 30, 6]], ground);
  }
  r.mark('sixth', 13, ground(13, 30), 30, Math.PI);
  for (const [x, z, yaw] of [[-9, -21.6, 0], [-8.8, -25.8, 0.3], [-12.6, -28.4, 0.5], [-7.6, -29.4, -0.2], [-15.4, -27.2, 0.4], [-11, -31.4, 0.1]] as const) r.mark('fleece', x, ground(x, z), z, yaw);
  // Things to stand behind, off the back of the last cart as it went: down the wall side, a short run apart.
  for (let i = 0; i < BALES; i++) {
    const z = -16.6 + i * 5,
      h = 2.5 + 0.12 * Math.sin(i * 5),
      y = ground(-15, z) - 0.25;
    k.bale(m, -15, y, z, 2.9, h, 1.8, { yaw: 0.14 * Math.sin(i * 1.7) });
    if (i % 2 === 0) k.marker(m, r, -14.4, y + h - 0.1, z, 2.4, { lit: i === 4, yaw: Math.PI });
  }
  if (!low) {
    // Out of the horn, down the west side. Walking, you go backwards; running flat out you gain a little, from bale to bale; behind a Fleece you stroll.
    m.zone('wind', -11.6, 0, 4, 11.6, 16, 50, { way: [0, 0, -13] });
    m.zone('wind', 9.4, 0, -4, 16, 16, 66, { way: [0, 0, -3.6] });
    m.zone('cold', -11.6, 0, 0, 12, 28, 78, { force: 0.8 });
    m.zone('cold', 6.4, 0, 0, 23, 28, 78, { force: 0.45 });
  }
  // Fires stand well off it: Fleeces bolt from fire.
  r.mark('brazier', -16.6, ground(-16.6, -39), -39);
  r.mark('brazier', -15, ground(-15, 36.6), 36.6);
  r.mark('brazier', 5.4, ground(5.4, -29), -29);
  // The herd's round: from the fold in the lee of the end wall down into the wind, about, and home with it behind them.
  for (const [x, z] of [[-9, -25], [-9, -18], [-9, 0], [-9.2, 20], [-7.6, 29.4], [1, 31.6], [8.6, 25], [9.4, 12], [6.6, 14], [6, 27], [-4, 31.4], [-9.4, 26], [-8.8, 0], [-9, -18], [-9.4, -26]] as const) r.mark('round', x, ground(x, z), z);
  r.mark('den', 14.6, ground(14.6, 36), 36);
};
/* ---------- White Den ---------- */
const bin: Coat = { ...old, tint: 0x9a8c84, foot: 0.3 };
const ermineden: Shape = (m, r) => {
  const low = after(r),
    top = 2.2,
    wave = swell(r),
    door = track([[-15.7, 0, 21.6], [-15.7, 0.1, 19.6], [-15.4, 1.6, 16.6], [-15, 2.3, 14]], 2.8),
    ground: Ground = pressed((x, z) => (low ? 0.05 + 0.5 * hump(x, z, 18, 18, 14, 14) + 0.4 * hump(x, z, -20, -4, 10, 20) : top + 0.16 * wave(x, z, 7) + 0.9 * hump(x, z, 21, 20, 12, 12) + 0.8 * hump(x, z, 0, -21, 30, 6)), low ? [] : [door], 2.4);
  r.floor({ ...boards, tint: 0x8b807c });
  land(m, r, ground, { step: 1.9 });
  r.walls(wall, { reveal: old });
  r.ceiling({ ...old, tint: 0x6e6468 }, { y: 19 });
  c.joists(m, [-21, 19, -21.3], [21, 19, -21.3], 42.6, { ...old, tint: 0x6a6064 }, { every: 4, h: 0.5 });
  for (const z of [-10, 6]) girder(m, [-21.4, 18.5, z], [21.4, 18.5, z], 1.1, { every: 3 });
  columns(m, r, ground, 17.4, { every: 2 });
  // Bins, with their lids on. Hard ground.
  for (const [x, z, w, d, h] of [[-14.6, 12, 8, 6, 2.7], [-3, 10.6, 5.6, 5, 2.8], [6.6, 13, 6, 5, 3], [15.4, 6, 7, 6, 2.8], [6, -2, 6.4, 6, 3.1], [-6.4, -4.6, 6, 5.4, 2.8], [-16, -10, 7, 7, 3], [13, -11, 6, 6, 2.9]] as const) {
    c.ledge(m, x, 0, z, w, h, d, bin);
  }
  // A rag on a pole at each, dyed as the wool in it was. They are how you say where you are in here.
  for (const [x, z, h, rag] of [[-18.2, 14.4, 2.7, 0x7a8f5a], [-5.4, 12.8, 2.8, 0xc99a3c], [9.2, 15, 3, 0x3f6a8c], [18.4, 8.6, 2.8, 0xb4503c], [8.8, -4.6, 3.1, 0x8a5a86], [-9, -2.4, 2.8, 0xd8cdb4], [-19, -13, 3, 0x4c7a72], [15.6, -13.6, 2.9, 0x6a4a3a]] as const)
    k.marker(m, r, x, h, z, 2.6, { rag, yaw: x * 0.4 });
  // One lid was never put back, and one bin was never emptied.
  c.tilted(m, 13, 2.9, -14.1, 0, -1.15, 0, () => m.box(0, 0, 0, 5.4, 0.16, 2.6, { ...old, tint: 0x9a8a80 }));
  k.lapRoll(m, 4.6, 3.1, -3.6, 1.3, 2.4, { yaw: 0.5 });
  skep(m, -13, 2.7, 13.6, 0.4);
  skep(m, -1.4, 2.8, 12, 1.2, false);
  // What goes about under it leaves a ridge behind, like a mole's.
  if (!low)
    for (const [x, z, w, yaw] of [[-9.6, 5.4, 7, 0.5], [-5.2, 3.2, 5, -0.2], [1.2, 5.4, 6, 0.4], [10.8, 1.8, 6, -0.7], [0.4, -9.4, 8, 0.25], [-9.8, -13, 6, 1.1], [16.6, -16, 5, 0.8]] as const) k.dune(m, x, ground(x, z) - 0.06, z, w, 1.3, 0.42, { yaw, n: 6, ridge: 0 });
  // Two panes of the roof have gone, and the day comes down on the far bin, where the tools are.
  c.daylight(m, r, -14, 18.9, -8, 4, 5, { down: 15, color: 0xe6e4f6, power: 2 });
  c.daylight(m, r, 7, 18.9, 9, 4, 5, { down: 15, color: 0xe6e4f6, power: 1.7 });
  // Out by the wall, up to where the light is.
  flight(m, [19.9, 2.4, 6.4], [19.9, 8.4, -1.6], 2, { rail: 'l' });
  gallery(m, [19.9, 8.4, -1.5], [19.9, 8.4, -21.2], 2.6, { hold: 'right', rail: 'l', gaps: [[7, 10]], open: [[17, 21]] });
  flight(m, [18.4, 8.4, -20.1], [10.6, 14, -20.1], 2.2, { rail: 'l' });
  gallery(m, [10.7, 14, -20.1], [-14.4, 14, -20.1], 2.4, { hold: 'right', rail: 'l', gaps: [[8, 11.2]] });
  if (!low) m.zone('trigger', 0, 0, 0, 42, top, 42, { id: 'lint' });
  // Somebody's tool roll, on the lid of the furthest bin.
  r.mark('bodkin', -16, 3.02, -10);
  if (!low) chill(m, r, 0.3);
  r.mark('brazier', -18.6, ground(-18.6, 16.4), 16.4);
  for (const [x, z] of [[17, -17], [-19, 0], [1, 5]] as const) r.mark('den', x, ground(x, z), z);
  for (const [x, z] of [[-10, 7], [1, 6], [11, 9], [10, -6], [0, -9], [-11, -13]] as const) r.mark('haunt', x, ground(x, z), z);
  portal(m, r, 'dr-5');
  portal(m, r, 'dr-16');
  m.lamp(0, 9, 0, 0xc8c4e0, 26, 0.9);
};

/* ---------- White-Out ---------- */
/** Forty-one rag poles, each to the left of the last, going in and in. In room space, from the door. */
export const posts: P[] = (() => {
  const out: P[] = [[-17.7, 0, 20.4], [-14.6, 0, 18.2], [-11.4, 0, 16.4]],
    step = 3.4;
  let a = Math.atan2(-11.4, 16.4),
    rad = 16.6;
  while (out.length < 41) {
    // As much further in at every step as brings the last of them to the middle.
    rad -= 3.2 / rad;
    a += step / rad;
    out.push([Math.sin(a) * rad, 0, Math.cos(a) * rad]);
  }
  return out;
})();
/** The way the wind goes here: from the lamp to the door. All the rags point home. */
export const HOME = [-0.6, 0.8] as const;
/** Lint, and nothing that isn't. */
const white: Coat = { ...k.floor, tint: 0xf4f2f8 };
/** Somebody who has only sat down so as not to lose count: against his post, knees up, his hat well down, and forty years of lint in his lap. He faces +z. */
function sitter(m: Mason, x: number, y: number, z: number, yaw: number) {
  const coat = deco({ tex: 'cloth', tint: 0x3b3c52 }),
    wool = deco({ tex: 'cloth', tint: 0xa8402e }),
    snow = deco(white),
    skin = deco({ tint: 0xb9a596 });
  m.at(x, y, z, yaw, () => {
    turned(m, 0, 0, 0, [[0, 0.3], [0.16, 0.29], [0.36, 0.23], [0.52, 0.2], [0.6, 0.1]], 9, coat);
    for (const s of [-1, 1]) {
      // Knees together, boots out, and the hands on top of them.
      m.bar([s * 0.11, 0.13, 0.08], [s * 0.1, 0.42, 0.4], 0.105, coat, 7, 0.085);
      m.bar([s * 0.1, 0.42, 0.4], [s * 0.12, 0.05, 0.56], 0.08, coat, 7, 0.07);
      m.box(s * 0.12, 0, 0.64, 0.13, 0.11, 0.26, deco({ tint: 0x2e2830 }), '');
      m.bar([s * 0.21, 0.5, 0.04], [s * 0.24, 0.32, 0.26], 0.075, coat, 6, 0.06);
      m.bar([s * 0.24, 0.32, 0.26], [s * 0.07, 0.45, 0.45], 0.06, coat, 6, 0.05);
    }
    // One mitten on, the other off, for whoever comes to find.
    turned(m, 0.06, 0.42, 0.47, [[0, 0.05], [0.05, 0.075], [0.13, 0.03]], 7, wool);
    turned(m, -0.06, 0.43, 0.46, [[0, 0.035], [0.04, 0.05], [0.08, 0.02]], 6, skin);
    turned(m, 0, 0.52, 0.03, [[0, 0.17], [0.07, 0.19], [0.14, 0.14]], 9, wool);
    turned(m, 0, 0.6, 0.07, [[0, 0.1], [0.08, 0.145], [0.2, 0.14], [0.27, 0.08]], 9, skin);
    m.bar([0, 0.69, 0.2], [0, 0.66, 0.26], 0.03, skin, 5, 0.018);
    turned(m, 0, 0.72, 0.06, [[0, 0.17], [0.06, 0.175], [0.16, 0.13], [0.22, 0.05]], 9, wool);
    // What has come down on him since.
    turned(m, 0, 0.88, 0.05, [[0, 0.15], [0.05, 0.13], [0.1, 0.05]], 9, snow);
    turned(m, 0, 0.1, 0.2, [[0, 0.36], [0.1, 0.3], [0.17, 0.12]], 9, snow);
    for (const s of [-1, 1]) turned(m, s * 0.17, 0.53, -0.02, [[0, 0.11], [0.05, 0.09], [0.09, 0.02]], 7, snow);
    // The candle, down to the saucer.
    turned(m, 0.52, 0.02, 0.4, [[0, 0.13], [0.03, 0.15], [0.05, 0.13]], 9, deco({ tex: 'iron', tint: 0x9a8f86 }));
    turned(m, 0.52, 0.06, 0.4, [[0, 0.07], [0.05, 0.05], [0.055, 0.01]], 7, deco({ tint: 0xeadfb8 }));
  });
}
const whiteout: Shape = (m, r) => {
  const wave = swell(r),
    lane = (x: number, z: number) => (1 - smooth(2.4, 6, Math.abs(x + 17.7))) * smooth(15, 21, z),
    // No walls that one would see: the white only gets steeper, until there is no going on.
    ground: Ground = (x, z) => mix(0.55 + 0.35 * wave(x, z, 8) + 2.5 * smooth(18, 23.8, Math.max(Math.abs(x), Math.abs(z))) ** 1.6, 0.05, lane(x, z)),
    top = (land(m, r, ground, { step: 1.9, coat: () => white }), ground);
  r.floor({ ...boards, tint: 0x857a78 });
  for (const s of ['n', 'e', 's', 'w'] as const) ruin(m, r, s, { top: () => 7.6, rough: 0.3, piers: 0, wool: 0.4, coat: { ...white, solid: 'stone' } });
  posts.forEach(([x, , z], i) => {
    // They have been going under for forty years, and the last ones have had most of it.
    const h = i < 16 ? 2.5 : mix(2.5, 1.25, smooth(16, 40, i));
    k.marker(m, r, x, top(x, z), z, h, { yaw: Math.atan2(-HOME[1], HOME[0]), rag: 0xb83a26, lit: i === 0 });
    r.mark('post', x, top(x, z), z);
    // Nine matches: one struck at every fourth post, and left standing.
    if (i % 4 === 3 && i < 37) {
      const [mx, mz] = [x + HOME[1] * 0.7, z - HOME[0] * 0.7],
        g = top(mx, mz);
      m.bar([mx, g - 0.1, mz], [mx + 0.06, g + 0.36, mz + 0.03], 0.03, deco({ tex: 'plank', tint: 0xd8bd8c }), 4, 0.03);
      m.bar([mx + 0.06, g + 0.36, mz + 0.03], [mx + 0.13, g + 0.54, mz - 0.03], 0.034, deco({ tint: 0x1c1820 }), 5, 0.045);
    }
  });
  const near = (i: number, by: number): P => {
      const [p, q] = [posts[i], posts[i - 1]],
        l = Math.hypot(q[0] - p[0], q[2] - p[2]),
        [x, z] = [p[0] + ((q[0] - p[0]) / l) * by, p[2] + ((q[2] - p[2]) / l) * by];
      return [x, top(x, z), z];
    },
    seat = near(37, 0.32),
    yaw = Math.atan2(posts[36][0] - posts[37][0], posts[36][2] - posts[37][2]);
  sitter(m, seat[0], seat[1] - 0.05, seat[2], yaw);
  r.mark('sitter', ...near(37, 1.7), yaw);
  chill(m, r, 1);
  if (!after(r)) m.zone('wind', 0, 0, 0, 47, 12, 47, { way: [HOME[0] * 5, 0, HOME[1] * 5] });
  // Three posts further on, the lamp. An iron one, taller than all the rags, and out.
  const [ex, , ez] = near(40, -2),
    ey = top(ex, ez),
    dark = deco({ tex: 'iron', tint: 0x3a3642 });
  m.bar([ex, ey - 0.3, ez], [ex, ey + 2.9, ez], 0.09, { ...dark, solid: 'metal' }, 7, 0.06);
  turned(m, ex, ey - 0.3, ez, [[0, 1], [0.4, 0.6], [0.55, 0.12]], 10, deco(white), { caps: false });
  for (const [h, w] of [[2.86, 0.26], [3.5, 0.34]] as const) turned(m, ex, ey + h, ez, [[0, w], [0.07, w * 0.8], [0.12, 0.05]], 6, dark);
  for (let i = 0; i < 6; i++) m.bar([ex + 0.2 * Math.sin((i * tau) / 6), ey + 2.9, ez + 0.2 * Math.cos((i * tau) / 6)], [ex + 0.26 * Math.sin((i * tau) / 6), ey + 3.52, ez + 0.26 * Math.cos((i * tau) / 6)], 0.018, dark, 3);
  turned(m, ex, ey + 3.6, ez, [[0, 0.24], [0.1, 0.18], [0.16, 0.04]], 8, deco(white));
  r.mark('lamp', ex, ey, ez);
  for (const [x, z] of [[14, 14], [-14, -13]] as const) r.mark('den', x, top(x, z), z);
  r.mark('brazier', -21, top(-21, 19.6), 19.6);
  portal(m, r, 'dr-15');
};

export default { thicket, walk, ermineden, whiteout };
