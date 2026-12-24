/**
 * Four of Pentacles. The merchant who holds on. He sits before his city with a coin on his crown, one hugged
 * to his chest and one pinned under each foot. He starts to one side, then to the other: nobody. He squeezes his eyes shut,
 * hugs tighter, vanishes into his fur and drags the coins under his feet closer, and just that tips the one on his crown.
 * It leans, slides, is off the edge: with a jerk of the head he is under it again, and does not dare to breathe until it stands.
 * Kept from Smith's card: the crown like a turret with the coin on it, dark curls, black fur mantle with the red
 * spotted lining, crimson sleeves crossed round the coin, crimson robe with its blue hem, red boots on two coins,
 * the stone block, the terrace edge, towers and red roofs low on either side, an empty sky.
 */
import { facet, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { crown } from '../../models/crowns';
import { birds, cloud, flapBirds } from '../../models/nature';
import { look, offer, person, reach, SKIN, strike, type Place, type Pose } from '../../models/people';
import { kite } from '../../models/places';
import { bush, leaf, roundTree, SHAPE, spot as grow } from '../../models/plants';
import { pentacle } from '../../models/regalia';
import { castle } from '../../models/towns';

const LOOP = 10, DRAWINGS = 80, H = 366, LEAN = 3;
const FUR = [0x4c4056, 0x342b3c, 0x261e2c] as const, WINE = 0x92233a, DEEP = 0x5a1628, SKY = 0x82c0d4, BOOT = 0xd8452e, STONE = 0xc9bcc2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const at = (x: number, y: number, z: number) => onCard(x, y, z, H, LEAN);
const line = (p: readonly (readonly [number, number])[], x: number) => { let i = 0; while (i < p.length - 2 && x > p[i + 1][0]) i++; const [a, b] = [p[i], p[i + 1]]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };

// ---- the terrace, its edge, and the land the city stands on
const FLOOR = at(0, 29, 80)[1], EDGE = -130, LAND = -430;
const terrace = (_x: number, z: number) => lerp(FLOOR, at(0, 52, EDGE)[1], smooth(40, EDGE, z));
const HILLS = [[-900, 62], [-400, 70], [-240, 58], [-120, 56], [-60, 55], [0, 54], [60, 55], [120, 60], [230, 74], [330, 62], [600, 72], [900, 62]] as const;
const land = (x: number, z: number) => at(0, line(HILLS, (x * 760) / (760 - LAND)) - 14 * smooth(-60, 210, z - LAND), Math.max(z, LAND))[1] - Math.max(0, LAND - z) * 0.5;

// ---- the man
const SIZE = 2.05, HIPS = at(-5, 124, -8), COIN = at(-3, 168, 39), R = 19.2;
/** How far his feet drag the two coins together. */
const PULL = 4;
/** `hug` 0…1 pulls the coin in and makes him small, `turn` his head, `duck` his chin, `roll` tips the head to our right. */
const act = (hug: number, turn: number, duck: number, breath: number, roll = 0): [Pose, Place, V3] => {
  const place: Place = { at: [HIPS[0] + 0.15 * roll, HIPS[1] - 4 * hug, HIPS[2]], scale: SIZE, seated: true }, c: V3 = [COIN[0] + 0.15 * roll, COIN[1] + 1.6 * hug + 0.8 * breath, COIN[2] - 2 * hug];
  let p: Pose = { body: [5 + 7 * hug - 1.4 * breath, 0.2 * turn, -1 - 0.3 * roll], head: [-5 - 6 * hug + duck, 0.8 * turn, 2 - 0.7 * roll] };
  p = reach(p, place, 'footR', at(-25 + PULL * hug, 66, 48), { bend: [-0.1, 0.5, 1] });
  p = reach(p, place, 'footL', at(12 - PULL * hug, 66, 48), { bend: [0.1, 0.5, 1] });
  // The coin is in front of him: one hand comes over the top edge, the other round the lower right one, and only the fingers lie on it. `a` is the place on the rim.
  const rim = (a: number, z: number, off: number): V3 => [c[0] + Math.cos(a) * (R + off), c[1] + Math.sin(a) * (R + off), c[2] + z], A = 1.95 + 0.2 * hug, B = -0.72 + 0.16 * hug;
  p = offer(p, place, 'handR', rim(B, -3, 5 - 0.8 * hug), { fingers: [-Math.sin(B) * 0.9, Math.cos(B), 0.14], palm: [-Math.cos(B), -Math.sin(B), -0.35], bend: [-1, -0.7, -0.2] });
  p = offer(p, place, 'handL', rim(A, -3, 3.6 - 0.8 * hug), { fingers: [-Math.sin(A), Math.cos(A), 0.14], palm: [-Math.cos(A), -Math.sin(A), -0.35], bend: [1, -0.4, 0.1] });
  return [{ ...p, footR: [24, -34, 0], footL: [24, 34, 0] }, place, c];
};
const [POSE, PLACE] = act(0, 0, 0, 0);

/** Where the mantle runs in the space of his chest: u from his left breast round the back to his right, v down. */
const mantle = (u: number, v: number): [V3, V3] => {
  const a = lerp(0.72, 5.56, u), P = (V: number, A: number): V3 => { const y = line([[0, 36], [0.12, 35.4], [0.28, 32], [0.6, 17], [1, 3]], V), x = line([[0, 7.4], [0.12, 13.6], [0.28, 19.4], [0.6, 21], [1, 21]], V), z = line([[0, 7], [0.12, 9.6], [0.28, 12], [0.6, 13], [1, 14.6]], V); return [Math.sin(A) * x * (Math.sin(A) > 0 ? 1.12 : 1), y, Math.cos(A) * z - 0.8]; };
  const p = P(v, a), q = P(v, a + 0.05), d = P(Math.min(1.04, v + 0.05), a), A = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], B = [d[0] - p[0], d[1] - p[1], d[2] - p[2]], n: V3 = [B[1] * A[2] - B[2] * A[1], B[2] * A[0] - B[0] * A[2], B[0] * A[1] - B[1] * A[0]], l = Math.hypot(...n) || 1;
  return [p, [n[0] / l, n[1] / l, n[2] / l]];
};
/** Lower edge of the mantle where it lies over his knees, on the card. */
const DRAPE = [[-52, 117], [-40, 121], [-26, 121], [-11, 112], [12, 100], [25, 91], [28, 64], [38, 61]] as const;
const MUTED = [0xa3bb86, 0x7f9d70, 0x5f7f5c, 0x3e5a4a] as const;
/** Short strokes of shade across his sleeves, in rows round the arm. */
const hatch = (x: number, y: number, z: number): number => { const a = Math.atan2(x, z) / 1.0472 + 9, n = Math.floor(a), i = Math.floor((y + 30) / 1.9), l = 0.16 + 0.3 * hash(i, n, 7); return (y + 30) / 1.9 - i < 0.34 && Math.abs(a - n - 0.5) < l && hash(i, n, 3) > 0.25 ? DEEP : WINE; };
/** He clutches; the coin on his crown is caught. */
const CLUTCH = 0.375, CATCH = 0.525;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(LEAN);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xefe2d6], [0.04, 0xe8dbd4], [0.25, 0xdccfd0], [0.6, 0xc4bbc9], [1, 0xa6a3bd]] });
    k.light({ dir: [-0.42, 0.72, 0.7], tones: 'day', ink: 0.55, area: { r: 230, at: [0, 120, 0] }, fog: { color: 0xe8dbd4, near: 1000, far: 2800, max: 0.35 } });
    k.world({ eye: [0, 214, 560], at: [0, 166, 0], fit: [240, 345], yaw: 38, pitch: [-7, 32] });

    // Pale flagstones to the edge of the terrace, then his city far below.
    k.land({ rect: [-900, EDGE, 900, 340], cell: 12, texel: 1, height: terrace, color: (x, z) => {
      const row = Math.floor((z + 1000) / 74), X = x + (row % 2) * 62, joint = Math.min((z + 1000) % 74, (X + 1240) % 124) < 1.5;
      return joint && noise(x / 30, z / 30) > 0.3 ? 0xb0a2ab : [0xdccfcd, 0xd4c6c6, 0xe1d6d2][Math.floor(3 * hash(Math.floor((X + 1240) / 124), row, 3))];
    } });
    const top = at(0, 55, EDGE)[1];
    k.clay('kerb', { group: 'kerb', res: 1, turn: 0.2 }, (c) => { for (let i = 0; i < 14; i++) { const A = -909.4 + i * 130, B = A + 128.8; kite(c, [A, top - 14, EDGE + 1], [B, top - 14, EDGE + 1], [A, top + 1, EDGE + 1], [B, top + 1, EDGE + 1], 0xb5a7b0); kite(c, [A, top + 1, EDGE + 1], [B, top + 1, EDGE + 1], [A, top + 1, EDGE - 12], [B, top + 1, EDGE - 12], 0xe6dcd8); } });
    k.land({ rect: [-1700, LAND - 90, 1700, LAND + 280], cell: 14, texel: 1.8, shade: 0.8, height: land, color: (x, z) => (noise(x / 130, z / 40) > 0.55 ? 0x8aa86c : 0x6f9160) });
    const put = (X: number, z: number): V3 => { const p = at(X, 56, z); return [p[0], land(p[0], z) - 2, z]; };
    castle(k, 'west', 'pentacles-04L', { at: put(-75, LAND + 20), scale: 1.36, ink: 'soft' });
    castle(k, 'east', 'pentacles-04R', { at: put(71, LAND + 20), scale: 1.24, ink: 'soft' });
    castle(k, 'west2', 'pentacles-04R', { at: put(-190, LAND + 10), scale: 0.95, ink: 'soft' });
    castle(k, 'east2', 'pentacles-04L', { at: put(196, LAND + 10), scale: 1, ink: 'soft' });
    // A brown ridge behind the towers.
    k.land({ rect: [-1900, -760, 1900, -560], cell: 16, texel: 2, shade: 0.8, height: (x, z) => { const X = (x * 760) / 1400, y = at(0, 60 + 34 * Math.exp(-(((X - 104) / 40) ** 2)) + 30 * Math.exp(-(((X + 170) / 60) ** 2)) + 26 * Math.exp(-(((X - 250) / 60) ** 2)) + 5 * noise(X / 26, 2), -640)[1]; return y - Math.abs(z + 640) * 0.8; }, color: (x, z) => (noise(x / 90, z / 60) > 0.5 ? 0xa08474 : 0x8d7268) });
    ([[-98, 60, 15, 1], [-84, 74, 17, 2], [-62, 66, 20, 3], [50, 66, 19, 4], [60, 78, 15, 5], [92, 70, 17, 6], [-140, 60, 22, 7], [140, 66, 22, 8]] as const).forEach(([X, dz, h, seed], i) => { bush(k, `b${i}`, { at: put(X, LAND + dz), h: h * 1.1, w: h * 2.2, far: true, seed, wind: 0, greens: MUTED }); });
    ([[-64, 62, 40, 3], [-128, 50, 50, 5], [122, 50, 48, 6]] as const).forEach(([X, dz, h, seed], i) => roundTree(k, `t${i}`, { at: put(X, LAND + dz), h: h * 1.1, far: true, seed, wind: 0, greens: MUTED }));

    // In front, outside the picture on the card: a crack with grass in it, a small coin that got away, and a pigeon that has seen it.
    k.clay('crack', { group: 'crack', res: 1, ink: false }, (c) => { const P = [[-80, 218], [-64, 230], [-52, 227], [-41, 240], [-24, 244], [-16, 256], [4, 261]] as const; for (let i = 0; i < 6; i++) { const [a, b] = [P[i], P[i + 1]], w = (q: number) => 1.5 * Math.min(1, q / 2, (6 - q) / 2) + 0.2, g = (x: number, z: number): V3 => [x, terrace(x, z) + 0.35, z]; kite(c, g(a[0], a[1] + w(i)), g(b[0], b[1] + w(i + 1)), g(a[0], a[1] - w(i)), g(b[0], b[1] - w(i + 1)), 0x85757f); } });
    k.clay('tuft', { group: 'tuft', res: 1, back: false }, (c) => { for (const [x, z, n, s] of [[-41, 240, 9, 0.72], [-54, 228, 5, 0.5], [-18, 254, 4, 0.5]] as const) for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 1.9; leaf(c, grow([x + a * 3 * s, terrace(x, z) - 1, z + (i % 3) - 1], [a * 0.9, 1, 0.15 * (i % 2)], [0, 0.2, 1]), SHAPE.slim, (11 + 7 * hash(i, 3)) * s, [0x9fb27a, 0x7f9d70, 0x5f7f5c][i % 3], { wide: 1.2 }); } });
    k.clay('stray', { at: [23, FLOOR + 1.1, 243], rot: [0, 0, 4], group: 'stray', res: 2.4 }, (c) => { c.plate([[-1, 4.6, 4.6], [1, 4.6, 4.6]], 0xe8b53e, { n: 12 }); c.plate([[0.8, 3.5, 3.5], [1.3, 3.5, 3.5]], 0xf6d468, { n: 12 }); });
    k.pivot('pigeon', { at: [41, FLOOR, 246], rot: [0, 196, 0], scale: 0.82 });
    k.clay('pigeon.body', { parent: 'pigeon', at: [0, 8, 0], group: 'pigeon', res: 2, soft: 0.6 }, (c) => {
      c.limb([-5, 0.6, 0], [3.4, 1.6, 0], 3, 4.4, 0x8d90a8); c.limb([-5, 0.6, 0], [-14.6, 0.6, 0], 2.6, 1.5, 0x747893); c.box(-14, 0.4, 0, 4, 2.2, 4.2, 0.6, 0x4a4a64);
      for (const s of [1, -1]) { c.limb([2, 2.2, 2.6 * s], [-9.4, 1.6, 2.4 * s], 2.6, 0.9, 0xa7aabe); c.tint(() => { for (const x of [-3.4, -6.4]) c.box(x, 1.6, 4 * s, 1.1, 4.4, 3, 0, 0x4a4a64); }); }
    });
    k.clay('pigeon.legs', { parent: 'pigeon', group: 'pigeon', res: 2.4 }, (c) => { for (const s of [1, -1]) { c.limb([0, 5, 1.7 * s], [0.4, 0.8, 1.7 * s], 0.7, 0.6, 0xd8686a); for (const a of [-0.5, 0, 0.5, 3.1]) c.limb([0.4, 0.7, 1.7 * s], [0.4 + Math.cos(a) * 2.8, 0.4, 1.7 * s + Math.sin(a) * 2.8], 0.55, 0.35, 0xd8686a); } });
    k.pivot('pigeon.neck', { parent: 'pigeon.body', at: [4.4, 2.4, 0] });
    k.clay('pigeon.head', { parent: 'pigeon.neck', group: 'pigeon', res: 2.6, soft: 0.6 }, (c) => { c.limb([0, -0.6, 0], [2, 6, 0], 3.4, 2, (_x, y) => (y > 3.4 ? 0x7e88a8 : y > 1 ? 0x5c9484 : 0x8c6c9c)); c.ball(2.6, 7.4, 0, [2.5, 2.3, 2.1], 0x7e88a8); c.limb([4.6, 7, 0], [7.4, 6.2, 0], 0.85, 0.3, 0x3a3040); for (const s of [1, -1]) c.ball(3.3, 7.8, 1.8 * s, 0.6, 0xe87a3a); });

    // The block he sits on: a plain stone with a lip, turned up at the corners.
    const L0 = at(-51, 0, 10)[0], L1 = at(43.5, 0, 10)[0], SEAT = HIPS[1] - 12;
    k.clay('block', { group: 'block', res: 1, turn: 0.15 }, (c) => {
      const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, f: number, t: number, s: number) => { kite(c, [x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1], f); kite(c, [x0, y1, z1], [x1, y1, z1], [x0, y1, z0], [x1, y1, z0], t); kite(c, [x0, y0, z0], [x0, y0, z1], [x0, y1, z0], [x0, y1, z1], s); kite(c, [x1, y0, z1], [x1, y0, z0], [x1, y1, z1], [x1, y1, z0], s); kite(c, [x1, y0, z0], [x0, y0, z0], [x1, y1, z0], [x0, y1, z0], s); };
      box(L0 + 3, L1 - 3, FLOOR - 14, SEAT - 9, -66, 14, STONE, STONE, 0xb3a4ae); box(L0, L1, SEAT - 9, SEAT, -70, 18, 0xd6cace, 0xe6dcda, 0xbdafb8);
      for (const [x, y, l] of [[L0 + 12, FLOOR + 14, 9], [L0 + 9, FLOOR + 32, 6], [L1 - 20, FLOOR + 22, 8], [L1 - 14, FLOOR + 40, 6]] as const) kite(c, [x, y, 14.3], [x + l, y - 1, 14.3], [x + 1, y + 1, 14.3], [x + l, y, 14.3], 0x9d8e9a);
    });
    k.clay('horns', { group: 'block', res: 1.4, soft: 0.4 }, (c) => { for (const x of [L0 + 5, L1 - 5]) for (const z of [10, -62]) c.plate([[SEAT - 1, 5, 8, x, z], [SEAT + 5, 5.4, 8.4, x, z], [SEAT + 11, 2.4, 4, x + Math.sign(x) * 2, z]], 0xd6cace, { n: 6 }); });

    // His coins.
    pentacle(k, 'hugged', { at: COIN, r: R, group: 'hugged' });
    k.copy('underR', 'hugged', { at: at(-40, 45.5, 54), rot: [-72, 0, -5], group: 'underR', scale: 1.42 });
    k.copy('underL', 'hugged', { at: at(24.5, 45.5, 54), rot: [-72, 0, 5], group: 'underL', scale: 1.42 });

    person(k, 'm', POSE, {
      ...PLACE, age: 'grown', skin: SKIN.fair, face: { mood: 'stern', gaze: true, brow: 0x2a1c24 }, hair: { style: 'none', color: 0x2c2028 }, beard: { style: 'moustache', color: 0x2c2028 },
      top: { color: WINE, sleeves: 'tight', neck: 'high' },
      legs: { color: 0x2c2430, shoe: 'none' }, hands: { L: 'open', R: 'open' }, apart: ['L', 'R'],
    });
    const cloth = { group: 'm', res: 2, soft: 0.6 };
    for (const q of ['L', 'R'] as const) {
      k.clay(`sleeve${q}`, { ...cloth, parent: `m.arm${q}` }, (c) => c.plate([[-21, 4.4, 4.6], [-12, 5, 5.4], [-2, 5.4, 5.8], [3, 3.2, 4]], hatch, { n: 8 }));
      k.clay(`fore${q}`, { ...cloth, group: `m.arm${q}`, parent: `m.fore${q}` }, (c) => {
        c.plate([[-14.6, 2.7, 3], [-9, 3.6, 3.9], [0, 4.6, 4.8], [3.4, 3.8, 4.2]], hatch, { n: 8 }); c.plate([[-16, 3, 3.3], [-14.4, 3.2, 3.5]], SKY, { n: 8 });
      });
      // Red boots, laced, with dark at the ankle.
      k.clay(`boot${q}`, { parent: `m.foot${q}`, group: 'm', res: 2.4, soft: 0.5, scale: 0.88 }, (c) => { c.profile([[-4, -5], [-4.2, -0.6], [-3.4, 5], [2.4, 5.4], [3, 1.6], [6, -1.2], [11, -3], [13.4, -4.2], [13, -5.2]], (x, z) => Math.abs(x) - 3 - Math.max(0, Math.min(z, 6)) * 0.08 + Math.max(0, z - 6) * 0.26, (_x, y) => (y < -4.4 ? 0x7e2a24 : BOOT)); c.tint(() => { for (const [y, z] of [[4, 3], [2.2, 3.6], [0.4, 5.2]] as const) c.limb([-2.4, y, z], [2.4, y - 0.3, z], 0.4, 0.4, 0x5a1c22, 2); }); });
    }

    for (const [q, e] of [['L', 1], ['R', -1]] as const) k.clay(`lines${q}`, { parent: `m.hand${q}`, group: `m.arm${q}`, res: 4, shadow: false }, (c) => { for (const i of [0, 1, 2]) { const z = 1.5 - i * 1.55, d = (0.9 - i) * -0.13; c.tube([[1.4 * e, -2.8 - 0.4 * i, z], [1.3 * e, -4.8, z + d], [0.75 * e, -6.7, z + d * 3]], [0.1, 0.24, 0.24], 0xb06a5c); } });

    // The mantle: black fur laid in tufts, one row over the next.
    k.clay('mantle', { parent: 'm.body', group: 'fur', res: 1.2, turn: 0.2 }, (c) => c.sheet(facet((u, v) => mantle(u, v)[0], 14, 6), 1.2, (_u, _v, s) => (s > 0 ? 0x8e2432 : FUR[2])));
    k.clay('fur', { parent: 'm.body', group: 'fur', res: 2, turn: -0.2 }, (c: Clay) => {
      for (let j = 13; j >= 0; j--) for (let i = 0; i <= 25; i++) {
        const u = clamp((i + (j % 2) * 0.5 + 0.5 * (hash(i, j) - 0.5)) / 25), v = (j + 0.4 * hash(j, i)) / 13.6, [p, n] = mantle(u, v), q = hash(i, j, 5);
        leaf(c, grow([p[0] + n[0] * 0.5, p[1] + n[1] * 0.5 + 1, p[2] + n[2] * 0.5], [n[0] * 0.75 + 0.7 * (hash(i, j, 7) - 0.5), -1, n[2] * 0.6 + 0.5 * (hash(i, j, 9) - 0.5)], n), SHAPE.kite, 4.4 + 1.8 * hash(i, j, 11), FUR[q > 0.86 ? 0 : q > 0.45 ? 1 : 2], { wide: 0.95, fold: 0.3 });
      }
      // Along the open edges and round the neck it stands out.
      for (const e of [0, 1]) for (let j = 0; j < 13; j++) { const [p] = mantle(e, j / 12.6), s = e ? -1 : 1; leaf(c, grow([p[0], p[1] + 1, p[2]], [-s * (0.7 + 0.5 * hash(j, e)), -0.8, 0.5], [s * 0.3, 0.2, 1]), SHAPE.kite, 4.6 + 1.6 * hash(j, e, 3), FUR[j % 3 ? 1 : 0], { wide: 0.9, fold: 0.3 }); }
    });
    // What falls over his knees, and down beside them with its spotted lining and its tassel.
    const drape = (u: number, v: number, z = 0): V3 => { const X = lerp(-52, 38, u), Y = line(DRAPE, X), f = 1.6 * Math.sin(u * 31) * v; const [a, b, t] = v < 0.3 ? [[X * 0.78, 148, 8], [X * 0.94, 140, 36], v / 0.3] as const : v < 0.5 ? [[X * 0.94, 140, 36], [X, 131, 62], (v - 0.3) / 0.2] as const : [[X, 131, 62], [X, Y + 3, 66 - 10 * smooth(24, 38, X)], (v - 0.5) / 0.5] as const; return at(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) + f + z); };
    k.clay('drape', { group: 'fur', res: 1, turn: 0.2 }, (c) => {
      c.sheet(facet((u, v) => drape(u, v), 22, 8), 1.6, (u, v, s) => { if (s > 0) return 0x8e2432; const X = lerp(-52, 38, u); return X > 25 && X < 33 && v > 0.6 ? (hash(Math.floor(u * 90), Math.floor(v * 24), 4) > 0.55 ? 0x3a1420 : 0xc03a34) : FUR[2]; });
      // The red shows through where it is worn.
      for (const [X, v, l] of [[-24, 0.52, 9], [-10, 0.5, 12], [-16, 0.62, 10], [2, 0.6, 11], [10, 0.72, 9], [-3, 0.74, 10], [15, 0.56, 8], [18, 0.8, 6]] as const) { const P = (q: number, w: number) => drape((X + q * l + 52) / 90, v + q * 0.1 + w, 1.4); kite(c, P(0, 0.012), P(0.5, 0.03), P(0.5, -0.004), P(1, 0.012), 0x9c2a38); }
    });
    k.clay('drapefur', { group: 'fur', res: 1.4, turn: -0.2 }, (c) => { for (let j = 2; j >= 0; j--) for (let i = 0; i < 26; i++) { const u = clamp((i + (j % 2) * 0.5 + 0.5 * (hash(i, j, 21) - 0.5)) / 25), v = 0.82 + j * 0.075, X = lerp(-52, 38, u), q = hash(i, j, 25); if (X > 24 && X < 34) continue; const p = drape(u, v, 1.6); leaf(c, grow(p, [0.9 * (hash(i, j, 27) - 0.4), -1, 0.1], [0, 0.35, 1]), SHAPE.kite, 6.5 + 3.5 * hash(i, j, 29), FUR[q > 0.8 ? 0 : q > 0.4 ? 1 : 2], { wide: 0.9, fold: 0.3 }); } });
    // The robe: straight down from his knees in a few heavy folds, blue at the hem. Its two ends tuck in behind the front of the block.
    k.clay('robe', { group: 'm', res: 1.2, turn: 0.3 }, (c) => c.sheet(facet((u, v) => {
      const n = 26, i = Math.round(u * n), a = lerp(-1.75, 1.75, u), sx = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.62, cz = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5, f = (i % 2 ? 1 : -1) * (0.3 + 2.4 * v) * (0.6 + 0.7 * hash(i, 5));
      return at(-10 + (sx * (36.5 + 1.5 * v) + f * 0.5) * (cz < 0 ? 0.86 : 1), lerp(133, 77.5, v) + 1.6 * Math.sin(i * 1.3) * v, 12 + cz * (46 + f));
    }, 26, 3), 1.4, (u, v, side) => (side > 0 ? DEEP : v > 0.8 + 0.02 * Math.sin(u * 40) ? SKY : (u * 13 + 0.2) % 1 < 0.13 && v > 0.12 + 0.4 * hash(Math.floor(u * 13 + 0.2), 3) ? DEEP : WINE)));
    k.clay('tassel', { at: at(30, 64, 64), group: 'tassel', res: 2.6, soft: 0.3 }, (c) => { c.ball(0, 0, 0, 2, 0xd8a23c); c.plate([[-3, 1.7, 1.7], [-1.6, 1.4, 1.4]], 0x8e2432, { n: 6 }); c.plate([[-9.6, 2.8, 2.8], [-2.8, 1.5, 1.5]], (x, _y, z) => (Math.floor(Math.atan2(x, z) * 2.6 + 9) % 2 ? 0xe2b14a : 0xb47c2c), { n: 8 }); });

    // Dark curls to either side of the face, the crown, and the first of his coins on top of it.
    k.clay('hair', { parent: 'm.skull', group: 'm.hair', res: 3, turn: 0.1, soft: 0.4 }, (c) => {
      c.ball(0, 11.8, -2.2, [6, 6.6, 6.2], 0x1e151c);
      c.cut(() => c.shape([-5, 0, 1.4, 5, 13.6, 12], (x, y, z) => Math.max(Math.hypot(x / 5, (y - 7.4) / 6.2) - 1, (1.6 - z) / 5) * 5, 0x1e151c));
      c.ball(0, 15.9, 0, [6.2, 3, 6.4], 0x1e151c);
      for (let i = 0; i < 70; i++) { const v = 1 - ((i + 0.5) / 70) * 1.86, a = i * 2.39996, q = Math.sqrt(Math.max(0, 1 - v * v)), low = v < 0 ? 1.25 : 1, x = Math.sin(a) * q * 7 * low, z = -2 + Math.cos(a) * q * 7, y = 11 + v * 8.4; if ((z > 2 && y < 13.4) || (z > 0.6 && Math.abs(x) < 5.4 && y < 12) || y > 16) continue; c.ball(x, y, z, 1.4 + 0.5 * hash(i, 3), hash(i, 9) < 0.3 ? 0x50404c : 0x2c2028); }
    });
    // Eyes for the big moments, over the heavy lids he has otherwise: to his right, to his left, up to the coin (open as they go), and squeezed shut.
    const INK = 0x2a1c24, eyes = (n: string, draw: (c: Clay, q: (p: readonly P2[]) => P2[], s: number) => void) => k.clay(n, { parent: 'm.skull', group: 'm', res: 4.5, shadow: false }, (c) => { for (const s of [-1, 1]) c.at([s * 3, 8.7, 5.5], [0, s * 20, 0], () => draw(c, (p) => p.map(([x, y]): P2 => [x * s, y]), s)); });
    for (const [n, dx, dy, h] of [['wideR', -0.85, 0, 1], ['wideL', 0.85, 0, 1], ['wideU', 0, 0.45, 1.3]] as const) eyes(n, (c, q) => {
      c.prism(q([[-2.3, -0.4], [-1.9, 0.75 * h], [0.5, 1.75 * h], [2.5, 0.95 * h], [1.5, -0.85 * h], [-1, -1.05 * h]]), 'z', 0, 0.9, INK); c.prism(q([[-1.85, -0.2], [-1.3, 0.45 * h], [0.4, 1.05 * h], [1.95, 0.45 * h], [1.2, -0.7 * h], [-0.9, -0.85 * h]]), 'z', 0, 1.15, 0xfbeee0);
      c.prism([[-0.9, -0.5], [-0.5, -0.9], [0.5, -0.9], [0.9, -0.5], [0.9, 0.6], [0.5, 1], [-0.5, 1], [-0.9, 0.6]].map(([x, y]): P2 => [x * (dx ? 1 : 0.8) + dx, y * (dx ? 0.95 : 0.8) + dy]), 'z', 0, 1.4, INK);
    });
    eyes('tight', (c, q) => { c.prism(q([[-2.1, 0.1], [1.9, 1.2], [2.1, 0.5], [-1, -0.2], [1.9, -1], [1.6, -1.6], [-2.1, -0.5]]), 'z', 0, 1.1, INK); });
    crown(k, 'crown', { kind: 'merchant', parent: 'm.skull', group: 'crown', lean: 2 });

    for (const [i, [X, Y, z, w]] of [[40, 452, -900, 420], [-230, 400, -1100, 480], [300, 380, -1000, 480]].entries()) cloud(k, `cl${i}`, { kind: 'wisp', at: at(X, Y, z), w, h: 60, seed: i + 23, colors: [0xf8eee8, 0xe4d6d6, 0xcbbfcc], ink: 'soft' });
    birds(k, 'birds', { at: at(70, 160, -700), n: 5, size: 16, spread: [120, 30, 40], color: 0x6a5a64, tips: 0x4a3c48, heading: -30, ink: false, seed: 6 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), breath = wave(t, 3);
    const [hug, turn, duck, roll] = keys(t, [[0, 0, 0, 0, 0], [0.05, 0, 0, 0, 0], [0.08, 0.1, -27, 2, 0], [0.17, 0.1, -27, 2, 0], [0.205, 0.1, 28, 2, 0], [0.3, 0.1, 28, 2, 0], [0.335, -0.2, 0, -3, 0], [CLUTCH - 0.012, -0.2, 0, -3, 0], [CLUTCH + 0.013, 1, 0, 5, 0], [0.44, 1, 0, 3, 0], [0.485, 1, 6, 0, -3], [0.51, 1, 4, 0, 18], [CATCH + 0.005, 0.9, 0, 0, 17], [0.565, 0.95, 0, 0, -9], [0.605, 1, 0, 0, 5], [0.645, 1, 0, 0, -2], [0.68, 1, 0, 0, 0], [0.735, 1, 0, 0, 0], [0.8, -0.1, 0, 4, 0], [0.86, 0, 0, 0, 0], [1, 0, 0, 0, 0]]);
    // The coin: how far it leans to our right, how far it has slid over the edge, how high it jumps. It leans faster and faster.
    const [lean, slide, jump] = keys(t, [[0, 0, 0, 0], [CLUTCH, 0, 0, 0], [0.39, -9, 0, 0], [0.41, 7, 0, 0], [0.425, 5, 0, 0], [0.45, 12, 0.6, 0], [0.47, 24, 2, 0], [0.4875, 42, 4.4, 0], [0.5, 47, 6, 2], [0.5125, 26, 5, 6], [CATCH, -4, 1, 2.4], [CATCH + 0.0125, -20, 0, 0], [0.575, 15, 0, 0], [0.61, -9, 0, 0], [0.64, 5, 0, 0], [0.665, -2, 0, 0], [0.69, 0, 0, 0], [1, 0, 0, 0]]);
    const [now, place, c] = act(hug, turn, duck, breath * (1 - Math.max(0, hug)), roll), s = t - CLUTCH, shock = s > 0 && s < 0.3 ? Math.exp(-s * 12) * Math.sin(s * 80) : 0;
    strike(r, 'm', POSE, now);
    r.move('m', place.at![0] - PLACE.at![0], place.at![1] - PLACE.at![1], place.at![2] - PLACE.at![2]);
    // His fur comes up round his ears.
    for (const n of ['mantle', 'fur']) r.scale(n, 1 + 0.085 * hug);
    r.move('hugged', c[0] - COIN[0], c[1] - COIN[1], c[2] - COIN[2]); r.turn('hugged', 0, 0, -12 * hug);
    r.move('crown.coinrest', slide, jump, 0); r.turn('crown.coinrest', 0, 0.25 * lean, 0.7 * roll - lean); r.scale('crown.coin', 1.26);
    r.move('underR', PULL * hug, 0, 0); r.move('underL', -PULL * hug, 0, 0); r.turn('underR', 6 * hug + 4 * shock, 0, 5 * hug); r.turn('underL', 6 * hug - 4 * shock, 0, -5 * hug); r.turn('tassel', 0, 0, 22 * shock + 2 * wave(t, 3, 0.2));
    // Eyes: right, left, shut tight; then after the coin, and up at it until it stands. Between them he is only tired and cross.
    const shut = [[0.03, 0.045], [0.18, 0.195], [0.335, 0.4], [0.75, 0.805], [0.93, 0.945]].some(([a, b]) => t >= a - 0.001 && t < b), wide = shut ? '' : t > 0.06 && t < 0.18 ? 'wideR' : (t > 0.18 && t < 0.32) || (t > 0.42 && t < 0.505) ? 'wideL' : t > 0.5 && t < 0.7 ? 'wideU' : '';
    r.show('m.blink', shut); r.show('m.face', !shut); look(r, 'm', 0, shut); r.show('tight', shut && t > 0.3 && t < 0.45); for (const n of ['wideR', 'wideL', 'wideU']) r.show(n, n === wide);
    // The pigeon: a look with one eye, a look with the other, a step, a peck at the coin that rings a little. Nobody else has noticed.
    const [walk, dip, side] = keys(t, [[0, 0, 0, 0], [0.1, 0, 0, 30], [0.16, 0, 0, 30], [0.19, 0, 0, -26], [0.28, 0, 0, -26], [0.31, 1, 0, 0], [0.62, 1, 0, 20], [0.655, 1, 1, 0], [0.675, 1, 0.5, 0], [0.695, 1, 1, 0], [0.73, 1, 0, 0], [0.8, 1, 0, -30], [0.88, 0, 0, 0], [1, 0, 0, 0]]);
    r.move('pigeon', -5.6 * walk, 0, -1.5 * walk); r.turn('pigeon.body', 0, 0, -24 * dip + 2 * wave(t, 6)); r.turn('pigeon.neck', side * 0.5, side, -62 * dip + (walk > 0.02 && walk < 0.98 ? 12 * Math.sin(walk * 18) : 0));
    r.turn('stray', 0, 0, 9 * dip * (t < 0.72 ? 1 : 0));
    flapBirds(r, 'birds', t, { n: 5, beats: 14, drift: 16 });
    for (let i = 0; i < 3; i++) r.move(`cl${i}`, (12 + i * 3) * wave(time, 1, i * 0.21), 0);
    r.camera(3 * wave(time, 1), 2 * wave(time, 2, 0.2), 0);
  },
  audio: { root: 'D3', scale: 'minor', space: 0.35, layers: [{ type: 'breeze', gain: 0.4 }, { type: 'crowd', gain: 0.1 }, { type: 'pad', gain: 0.18, tone: 0.4 }], events: [{ type: 'thud', gain: 0.2, at: CLUTCH }, { type: 'knock', gain: 0.12, at: CLUTCH }, { type: 'coin', gain: 0.26, at: [0.012, 0.05, 0.085].map((s) => CATCH + s) }, { type: 'coin', gain: 0.12, at: [0.115, 0.14].map((s) => CATCH + s) }, { type: 'coin', gain: 0.06, at: [0.656, 0.697] }, { type: 'sigh', gain: 0.4, at: 0.75 }] },
});
