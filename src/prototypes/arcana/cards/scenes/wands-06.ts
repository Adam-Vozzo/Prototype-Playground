/**
 * Six of Wands. He has won, and rides home through his own people. The horse goes at a school pace in the
 * middle of the picture; the road runs away under it and the footmen with their staves fall slowly behind.
 * Kept from Smith's card: the rider in profile with laurel round his dark hair, the wine-red cloak that falls
 * back over the horse, the staff with the hanging wreath and its red ribbon, the white horse that looks round
 * under its red bridle, the great olive caparison with an orange edge, five staves and a few heads behind.
 */
import { facet, type V3 } from '../../engine/clay';
import { hash, loopNoise, mix, noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { pleat } from '../../models/cloth';
import { wreath } from '../../models/crowns';
import { horse, rideHorse } from '../../models/horse';
import { cloud, ridge } from '../../models/nature';
import { level, person, reach, SKIN, strike, type Look, type Place, type Pose } from '../../models/people';
import { leaf, lump, SHAPE, spot } from '../../models/plants';
import { wand } from '../../models/regalia';

const LOOP = 12, DRAWINGS = 120, STRIDES = 6, TILT = 2, DEG = Math.PI / 180, WOOD = 0xc4552f;
const seen = (x: number, y: number, z: number): V3 => onCard(x, y, z, 366, TILT);
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- horse and rider. The rider is measured in his own body: +z where he rides, −x his right, toward us
const G = -40, HORSE = 1.6, HX = -55, BIG = 2.24, S = BIG / HORSE, SIT: V3 = [11.6, 6, 0], HIP: V3 = [HX + (2 + SIT[0]) * HORSE, G + (104 + SIT[1]) * HORSE, 0];
/** Smith gave him a long back: this much more between hips and chest. */
const BACK = 3.2;
/** A point of the card, `out` toward us, in his body. */
const his = (x: number, y: number, out: number): V3 => { const p = seen(x, y, out); return [-p[2] / BIG, (p[1] - HIP[1]) / BIG - BACK, (p[0] - HIP[0]) / BIG]; };
const SEAT: Place = { at: [0, 0, 0], rot: [0, 0, 0], seated: true };
const FIST = his(23, 180, 34), LEAN = 2.6;
const RIDER: Pose = ([['footL', 1], ['footR', -1]] as const).reduce((p, [f, s]) => reach(p, SEAT, f, [21.5 * s, -46.5, 23], { bend: [0.7 * s, 0.2, 0.8] }), { body: [1, 0, 0], head: [-2, 0, 0], footL: [16, 0, 0], footR: [16, 0, 0] } as Pose);
/** `nod` bows his head, `turn` brings his face round to us, `lift` raises the staff. */
const sit = (nod: number, turn: number, lift: number): Pose => {
  const p: Pose = { ...RIDER, body: [1 + 3 * nod, -8 * turn, 0], head: [-2 + 20 * nod, -68 * turn, 4 * turn] };
  return reach(reach(p, SEAT, 'handR', [FIST[0], FIST[1] + lift, FIST[2]], { grip: [0, 1, 0.045], bend: [-0.5, -1, -0.35] }), SEAT, 'handL', [5, 7, 15], { grip: [0.5, 0.75, -0.1], bend: [0.8, -0.7, -0.6] });
};
const SITS = sit(0, 0, 0);

/** In and out along the folds: `d(i)` at each edge, straight between them. */
const zig = (q: number, d: (i: number) => number): number => { const i = Math.floor(q + 1e-9), g = q - i; return d(i) + (d(i + 1) - d(i)) * g; };

// ---- the caparison, in the horse's own units: [where the cloth begins, the way it falls (0 = ahead, 180 = behind)]
const HEM = 24;
const EDGE: readonly (readonly [V3, number])[] = [[[63, 82, 0], 0], [[57, 84.5, 11.5], 26], [[44, 88, 18.5], 47], [[31, 99, 16.5], 64], [[20, 111, 5], 76], [[5, 111, 0], 90], [[-14, 114, 0], 106], [[-33, 111.4, 0], 126], [[-50, 105, 0], 150], [[-62, 98, 0], 180]];
const edge = (s: number): [V3, number] => { const q = s * (EDGE.length - 1), i = Math.min(EDGE.length - 2, Math.floor(q)), f = q - i, [a, A] = EDGE[i], [b, B] = EDGE[i + 1]; return [[a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f], A + (B - A) * f]; };
/** A point of the cloth: s from the breast round his side to the tail, y down to the hem, `out` = folds. */
const drape = (s: number, v: number, out: number, side: 1 | -1): V3 => {
  const [T, a] = edge(s), y = T[1] + (HEM - T[1]) * v, q = 1 - Math.exp(-(T[1] - y) / 3.4), low = (T[1] - y) / (T[1] - HEM), back = a > 100 ? 1 : 0, A = 60 + 17 * low ** 0.7 + (a < 80 ? 11 * low * Math.cos(a * 1.1 * DEG) : 0) + 4 * back + out, B = 26 + 2.5 * smooth(90, 125, a) + 8 * low + out, c = Math.cos(a * DEG), z = Math.sin(a * DEG);
  const E: V3 = [3 + Math.sign(c) * Math.abs(c) ** 0.8 * A, y, Math.abs(z) ** 0.7 * B];
  return [T[0] + (E[0] - T[0]) * q, y, (T[2] + (E[2] - T[2]) * q) * side];
};
const OLIVE = 0x97a23c, FOLD = 0x4e5a24, TRIM = 0xe08c3c;

// ---- the people on foot behind him: where they stand on the card, and the staff each one carries
interface Walker { x: number; z: number; turn: number; size: number; hold?: V3; tip?: V3; low?: number; look: Look; head?: V3 }
const FOLK: Walker[] = [
  { x: -94, z: -86, turn: 40, size: 1.92, hold: [-82, 153, -66], tip: [-82, 298, -70], low: 26, head: [6, -8, 0], look: { hair: { style: 'curls', color: 0xd8a43c }, top: { color: 0xc8382e, sleeves: 'rolled', belt: 0x6a2c30 }, skirt: { color: 0xc8382e, len: 24 }, legs: { color: 0xd8c08c, shoe: 'boot', shoeColor: 0x7a4030 } } },
  { x: -68, z: -98, turn: 84, size: 1.94, hold: [-71.5, 148, -76], tip: [-61, 295, -80], low: 26, head: [0, 0, 0], look: { hair: { style: 'curls', color: 0x3c2430 }, top: { color: 0xead896, sleeves: 'tight', neck: 'high' }, skirt: { color: 0xead896, len: 22 }, legs: { color: 0xb8323a, shoe: 'shoe', shoeColor: 0x5a3030 } } },
  { x: 35, z: -96, turn: 78, size: 1.8, hold: [20, 160, -74], tip: [-5, 276, -78], low: 30, look: { hair: { style: 'short', color: 0x4a2c26 }, top: { color: 0x4f86a4, sleeves: 'tight', belt: 0x3a2f40 }, skirt: { color: 0x4f86a4, len: 26 }, legs: { color: 0x6a4a3c, shoe: 'boot', shoeColor: 0x4a3030 } } },
  { x: 68, z: -108, turn: 88, size: 1.76, hold: [62, 158, -84], tip: [46, 269, -88], low: 30, look: { hair: { style: 'bob', color: 0x8a4a2c }, top: { color: 0xc98a34, sleeves: 'tight', belt: 0x5a2c30 }, skirt: { color: 0xc98a34, len: 26 }, legs: { color: 0x5a6a4a, shoe: 'boot', shoeColor: 0x4a3030 } } },
  { x: 103, z: -90, turn: 80, size: 1.7, hold: [86, 128, -66], tip: [76.5, 278, -70], low: 24, look: { hair: { style: 'short', color: 0x7a4a2c }, beard: { style: 'short', color: 0x7a4a2c }, top: { color: 0x9fd0e2, sleeves: 'tight', neck: 'high' }, skirt: { color: 0x9fd0e2, len: 30 }, cloak: { color: 0x7fbfe0, lining: 0x4a7ca0, len: 66, open: 130 }, legs: { color: 0xd8c8a8, shoe: 'shoe', shoeColor: 0x5a3030 } } },
];
/** They fall behind by one whole troop in a loop, and step out four times. */
/** Modelled as small as they are seen, then enlarged: spares half their triangles. */
const NEAR = 2;
const TROOP = 276, TROOPS = 3, PACES = 4;
const placeOf = (w: Walker): Place => ({ at: [seen(w.x, 0, w.z)[0], G, w.z], rot: [0, w.turn, 0], scale: w.size });
const march = (w: Walker): Pose => {
  const p: Pose = { body: [3, 0, 0], head: w.head ?? [0, 0, 0], armL: [-14, 0, 8], foreL: [-34, 0, 0], legL: [0, 0, 2], legR: [0, 0, -2] };
  return w.hold && w.tip ? reach(p, placeOf(w), 'handR', seen(...w.hold), { grip: aim(w), bend: [-0.4, -1, 0.7] }) : p;
};
const aim = (w: Walker): V3 => { const a = seen(...w.hold!), b = seen(...w.tip!), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); return [d[0] / l, d[1] / l, d[2] / l]; };
const MARCH = FOLK.map(march);

// ---- the road
const ROAD = 720;
const height = (x: number, z: number) => G - 1 + 2 * loopNoise(x, z, ROAD, 120) * smooth(-120, -170, z) - Math.max(0, -z - 170) * 0.55 - Math.max(0, z - 230) * 0.2;

/** Four hoofs a stride. */
const HOOFS = Array.from({ length: STRIDES * 4 }, (_, i) => (i / (STRIDES * 4) + 0.98) % 1);

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xe6f0ee], [0.02, 0xd4e9f0], [0.2, 0xb4dbea], [0.5, 0x8fc6e2], [1, 0x6cb0d6]] });
    k.light({ dir: [0.28, 0.72, 0.63], tones: 'day', ink: 0.7, area: { r: 240, at: [0, 130, -20] }, fog: { color: 0xd4e6ea, near: 800, far: 2600, max: 0.6 } });
    k.world({ eye: [-70, 150, 520], at: [2, 156, 0], fit: [250, 372], yaw: 40, pitch: [-8, 34] });

    // A pale road strewn with laurel, meadow on both sides; behind the troop the hill falls away and leaves them on the sky.
    k.land({
      rect: [-900 - ROAD, -420, 900, 360], cell: 12, texel: 1.5, scroll: { period: ROAD, laps: -1 }, height,
      color: (x, z) => {
        const X = ((x % ROAD) + ROAD) % ROAD, rim = 14 * (loopNoise(x, z, ROAD, 60) - 0.5);
        if (z < -150 + rim || z > 150 + rim) { const n = loopNoise(x, z * 1.6, ROAD, 110); return n > 0.62 ? 0xa3b45c : n > 0.36 ? 0x8ea24e : 0x788e46; }
        const cx = Math.floor(X / 24), cz = Math.floor(z / 12), a = hash(cx, cz, 7), u = X - cx * 24 - 12 - 6 * (hash(cx, cz, 2) - 0.5), v = z - cz * 12 - 6 - 3 * (hash(cx, cz, 3) - 0.5), q = 3.14 * hash(cx, cz, 4), p = u * Math.cos(q) + v * Math.sin(q), w = v * Math.cos(q) - u * Math.sin(q);
        if (a > 0.8 && Math.abs(p) < 4.4 && Math.abs(w) < 1.5 * (1 - (p / 4.4) ** 2)) return a > 0.95 ? 0xd05a48 : a > 0.88 ? 0x7c9646 : 0x5f7f3c;
        return loopNoise(x, z * 2.6, ROAD, 150) > 0.56 ? 0xe6cf9c : 0xdcc28a;
      },
    });
    k.land({ rect: [-2600, -1700, 2600, -400], cell: 40, texel: 5, height: (x, z) => -200 + 70 * (noise(x / 260, z / 200) - 0.5), color: (x, z) => (noise(x / 170, z / 90) > 0.55 ? 0xa3b45c : 0x8ea24e) });
    ridge(k, 'far', { at: [0, -100, -1500], w: 3600, h: 230, d: 90, peaks: 8, seed: 4, colors: [0xaccfd6, 0x98c0cc], top: (u) => 0.5 + 0.4 * Math.sin(u * 9) ** 2 });
    ridge(k, 'near', { at: [0, -210, -980], w: 2900, h: 220, d: 90, peaks: 7, seed: 9, colors: [0x9dbb8c, 0x86a87e], top: (u) => 0.5 + 0.4 * Math.cos(u * 7 + 1) ** 2 });
    for (const [i, [x, y, z, w]] of [[-250, 330, -900, 260], [300, 250, -1000, 320], [60, 560, -900, 300]].entries()) cloud(k, `c${i}`, { kind: 'wisp', at: [x, y, z], w, seed: 3 + i, colors: [0xf4f8f6, 0xd2e4ea] });

    // The horse, and the cloth that hides all of it but its neck.
    const strap = 0xc8303a, squares = (u: number, v: number) => { const a = (v * 11) % 1, b = (u * 2) % 1; return u < 0.05 || u > 0.95 ? 0x6f7a34 : a > 0.24 && a < 0.76 && b > 0.26 && b < 0.74 ? 0xc8382e : 0xd2d68a; };
    horse(k, 'h', { at: [HX, G, 0], scale: HORSE, gait: 'walk', neck: 'arch', forelock: 'down', lips: 'closed', harness: 'plain', mane: false, tail: false, saddle: false, tack: { strap, bridle: strap, heart: 0, rein: squares } });
    const cloth = { parent: 'h.body', group: 'cloth', at: [-4, -84, 0] as V3 };
    // The neck is carried lower than the model stands: this fills the breast where it has turned away.
    k.clay('breast', { ...cloth, group: 'h', res: 1.2, soft: 3 }, (c) => c.limb([46, 80, 0], [52.5, 84, 0], 13, 9.5, 0xece5de));
    for (const side of [1, -1] as const) {
      const n = side > 0 ? 'r' : 'l', N = 26;
      k.clay(`cap.${n}`, { ...cloth, res: 1, turn: 0.35, wave: { from: [0, 88, 0], along: [0, -70, 0], amp: [1.6, 0.4, 1.6], cycles: STRIDES * 2, waves: 0.35 } }, (c) => {
        // A few deep folds that open downward, and the creases Smith drew along them.
        pleat(c, N, [...Array.from({ length: 14 }, (_, i) => (i / 13) * 0.94), 0.955, 1], 1.6, (q, v) => drape(q / N, v, zig(q, (i) => (i & 1 ? 1 : -1) * (0.4 + 0.9 * hash(i >> 1, 5))) * (0.4 + 5 * v ** 1.2), side),
          (i) => (i > 1 && hash(i, 8) > 0.3 ? [[0.08 + 0.4 * hash(i, 11), 0.6 + 0.33 * hash(i, 12), 0.34]] : []),
          (_i, crease, v, face) => (face < 0 !== side < 0 ? 0x5f6a2c : v > 0.955 ? TRIM : crease || v > 0.94 ? FOLD : OLIVE));
      });
      // Its orange edge round the neck, cut in scallops.
      k.clay(`trim.${n}`, { ...cloth, group: 'trim', res: 1.4 }, (c) => c.sheet(Object.assign(facet((s, v) => { const p = drape(s * 0.44, v * (0.11 + 0.055 * Math.sqrt(Math.abs(Math.sin(s * Math.PI * 7)))), 1.4, side); return [p[0], p[1] + 1.2, p[2]]; }, 42, 4), { exact: true }), 1.3, TRIM));
    }

    // The rider.
    person(k, 'r', SITS, {
      parent: 'h.seat', at: SIT, rot: [0, 90, 0], scale: S, seated: true, group: 'r', skin: SKIN.fair, face: { mood: 'glad', bold: 1.1 }, hair: { style: 'short', color: 0x3a2430 },
      top: { color: 0xf0dc70, sleeves: 'tight', sleeve: 0xe0903c, cuff: 0xd07a30, neck: 'high' }, legs: { color: 0xe8a468, shoe: 'boot', shoeColor: 0xc46a34 }, hands: { R: 'fist', L: 'fist' },
    });
    wreath(k, 'laurel', { parent: 'r.skull', group: 'laurel', leaf: 0x9fb04c, grow: 1.12, lean: 14, y: 11.4 });
    // A short yellow tunic, its hem torn into points; cuffs and spur straps on the boots.
    for (const s of ['L', 'R']) {
      k.clay(`tunic${s}`, { parent: `r.leg${s}`, group: 'tunic', res: 1.8, turn: 0.1 }, (c) => c.sheet(facet((u, v) => { const a = u * 2 * Math.PI, i = Math.round(u * 14), r = 7.6 + 2.6 * v + (i & 1 ? 0.9 : -0.3) * v; return [Math.sin(a) * r, 6 - 21 * v - (v > 0.99 ? 3.4 * hash(i % 14, 6) : 0), Math.cos(a) * r]; }, 14, 2), 1, (_u, _v, face) => (face < 0 ? 0xf0dc70 : 0xb08c3c)));
      k.clay(`cuff${s}`, { parent: `r.shin${s}`, group: 'cuff', res: 2 }, (c) => { c.plate([[-9.6, 5.4, 5.8], [-9, 5.9, 6.4], [-4, 6.3, 6.8], [-3.4, 5.6, 6]], 0xe08c44, { n: 9 }); });
      k.clay(`strap${s}`, { parent: `r.foot${s}`, group: 'cuff', res: 2 }, (c) => { c.at([0, 1.6, 3], [62, 0, 0], () => c.plate([[-0.9, 4.4, 5.4], [0.9, 4.4, 5.4]], 0x7c3a2c, { n: 9 })); c.box(s === 'R' ? -4.4 : 4.4, 1.8, 3.2, 1, 2.6, 2.6, 0.3, 0xf0d060); });
    }
    const WINE = 0xa82438, SHUT = 0x54142a;
    // His cloak: over the arm, back over the horse, its corner blown out behind.
    const ROWS: readonly (readonly V3[])[] = [
      [[-3.4, 34.4, 6], [-6, 34.6, 2.6], [-6.4, 34.8, -1.6], [-4, 35, -5.4], [0, 35.2, -6.6]],
      [[-9, 31, 8.2], [-15.2, 30.6, 4], [-16, 30.8, -3], [-9, 31.4, -8.6], [0, 32, -10]],
      [[-15, 22, 12], [-20, 21, 6], [-20.4, 20, -1], [-12, 20, -8.4], [0, 20, -9.6]],
      [[-16.4, 11, 8.6], [-20.6, 9, 2], [-21.4, 5, -5], [-15, 4, -9.8], [0, 5, -10.6]],
      [[-17.6, -4, 4], [-21.6, -9, -4], [-23.4, -14, -12], [-19, -9, -17], [0, -1.4, -16]],
      [[-19, -20, 2], [-23, -26, -8], [-26, -35, -21], [-24.6, -37, -28], [0, -1.6, -20]],
    ];
    const at = (row: readonly V3[], u: number): V3 => { const q = u * 4, i = Math.min(3, Math.floor(q)), f = q - i; return [0, 1, 2].map((j) => row[i][j] + (row[i + 1][j] - row[i][j]) * f) as unknown as V3; };
    // Its slit for the arm, from the front edge to behind the elbow: how far each corner of the cloth goes to lie over the arm (row 7), behind it (8), under it (9).
    const SLIT: Record<number, readonly V3[]> = { 7: [[-3.6, 1.3, 0.8], [-2.3, 0.4, 0.2], [-4.1, -0.1, -1.9], [-1, -1, -1.2]], 8: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [-0.6, -0.8, -0.5]], 9: [[-0.2, -0.6, 0], [0.4, -0.5, 0.7], [-1, -0.4, 0.2], [0.9, 1.1, 2.3]] };
    const slit = (e: number, v: number): V3 => { const D = SLIT[Math.round(v * 15)], i = Math.floor(e + 1e-9), g = e - i; return D && i < 4 ? [0, 1, 2].map((n) => D[i][n] + ((D[i + 1]?.[n] ?? 0) - D[i][n]) * g) as unknown as V3 : [0, 0, 0]; };
    k.clay('cloak', { parent: 'r', at: [0, BACK, 0], group: 'cloak', res: 1, turn: 0.35, wave: { from: [0, 26, 0], along: [0, -34, -34], amp: [1.6, 1.4, 2.2], cycles: 6, waves: 0.8 } }, (c) => {
      const N = 20, cloth = (e: number, v: number, i: number): V3 => {
        const u = e / N, far = u > 0.5, w = far ? 2 - 2 * u : 2 * u, q = v * 5, r = Math.min(4, Math.floor(q)), f = q - r, a = at(ROWS[r], w), b = at(ROWS[r + 1], w), p = [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * f), out = Math.min(1, Math.abs(p[0]) / 12);
        const z = zig(e, (j) => (j & 1 ? 1.5 : -0.9) * (0.5 + 0.9 * hash(j >> 1, 4))) * (0.5 + 1.3 * v);
        // On the far side it hangs forward over his thigh.
        const ahead = far ? 9 * v * Math.max(0, 1 - w * 2.2) : 0, [X, Y, Z] = slit(e, v);
        return [(p[0] - z * out) * (far ? -1 : 1) + X, p[1] + z * (1 - out) + (v > 0.99 ? 1.2 * (hash(i, 9) - 0.5) : 0) + Y, p[2] + ahead - z * 0.4 + Z];
      };
      pleat(c, N, 15, 1.3, cloth, (i) => { const a = 0.05 + 0.6 * hash(i, 21); return [...(hash(i, 2) > 0.25 ? [[a, a + 0.24 + 0.3 * hash(i, 22), 0.36] as const] : []), ...(i % 3 ? [] : [[0.62, 1.05, 0.4] as const])]; }, (i, crease, v, face) => (i < 3 && v > 0.47 && v < 0.6 ? -1 : face < 0 || crease ? SHUT : WINE));
      // The edge of the slit, over the arm and down behind the elbow.
      const LIP = ([[0, 7], [1, 7], [2, 7], [3, 7], [3, 8], [3, 9]] as const).map(([e, j]) => cloth(e, j / 15, e)), away = [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 0.7, -0.7], [0, 0, -1], [0, 0, -1]] as const;
      c.sheet(Object.assign(facet((u, v) => { const i = Math.round(u * 5), [x, y, z] = LIP[i], [, Y, Z] = away[i]; return [x - 0.6, y + (1.2 * v - 0.3) * Y, z + (1.2 * v - 0.3) * Z]; }, 5, 1), { exact: true }), 0.8, SHUT);
      c.plate([[32.6, 7, 7.4, 0, -0.4], [36, 5, 5.6, 0, -0.4]], SHUT, { n: 9 });
    });

    // His staff, the wreath that hangs on it, and the ribbon.
    k.pivot('staff', level('r', SITS, SEAT, 'handR', [0, -4.6, 0], [LEAN, 0, 0]));
    const long = 1 / BIG;
    wand(k, 'staff.w', { parent: 'staff', group: 'staff', scale: long, length: 268, grip: 112, thick: 4.4, seed: 4, leaves: 1, wood: WOOD });
    k.pivot('ring', { parent: 'staff', at: [0, 60, 0], rot: [0, -90, 0] });
    k.clay('ring.w', { parent: 'ring', group: 'ring', at: [0, -1, 2.6], res: 2.4, turn: -0.1 }, (c) => {
      // Laurel from the bottom up both sides, three leaves abreast.
      const R = 7.5; c.ring(0, -R, 0, R, 1.1, 'z', 0x3c5228);
      for (const s of [1, -1]) for (let i = 0; i < 12; i++) for (const q of [-1, 1, 0]) { const a = (-90 + s * (6 + i * 14.4 + (q ? 6 : 0))) * DEG, r = R + q * 1.1; c.at([Math.cos(a) * r, Math.sin(a) * r - R, 0.7 + (q ? 0 : 0.7)], [0, 0, a / DEG + (s > 0 ? 0 : 180) - s * q * 24], () => leaf(c, spot([0, 0, 0], [0, 1, 0], [0, 0, 1]), SHAPE.kite, 3.8, [0x8fa646, 0xa9bd58, 0x7d9640][(i + q + 3) % 3], { wide: 1.1, edge: 0x3c5228, line: 0.32 })); }
    });
    k.clay('knot', { parent: 'ring', group: 'knot', at: [0, 0.4, 3.4], res: 2 }, (c) => {
      const red = 0xc8303a;
      for (const s of [1, -1]) c.sheet(facet((u, v) => { const a = u * 2 * Math.PI, l = 7 * v; return [s * (1 + l), 1.6 * v + Math.sin(a) * 2.7 * Math.sin(v * 2.6 + 0.3), Math.cos(a) * 1.4 * Math.sin(v * 2.4 + 0.3)]; }, 6, 3), 0.7, red);
      lump(c, [0, 0, 0.6], [1.7, 1.9, 1.6], mix(red, 0x3a1430, 0.3), 6, 4);
    });
    for (const [i, [l, y, w]] of [[19, 5, 6]].entries()) k.clay(`tail${i}`, { parent: 'ring', group: `tail${i}`, at: [0.6, 0.4, 3.6], res: 2, wave: { from: [2, 0, 0], along: [l, 0, 0], amp: [0.4, 2.2, 1.6], cycles: w, waves: 1.1 } }, (c) =>
      c.sheet((u, v) => { const x = l * v, h = y * v + 1.7 * Math.sin(v * 5.6) * (1 - 0.3 * v); return [x + (v > 0.98 ? (Math.abs(u - 0.5) * 2 - 1) * 2 : 0), h + (u - 0.5) * 2.2, 0.8 * Math.sin(v * 7 + i)]; }, 0.7, (_u, v) => (Math.sin(v * 5.6 + 1.2) > 0.2 ? 0xc8303a : 0x8f2036)));

    // The troop: five people, and the same five again before and behind them.
    FOLK.forEach((w, i) => {
      const n = `p${i}`, P = placeOf(w);
      person(k, n, MARCH[i], { ...P, scale: P.scale! / NEAR, skin: i === 4 ? 0xd8955e : SKIN.fair, face: { mood: i === 1 ? 'glad' : 'calm' }, hands: { R: 'fist', L: 'fist' }, ...w.look });
      if (i === 1 || i === 2) k.clay(`${n}.cap`, { parent: `${n}.skull`, group: `${n}.cap`, res: 1.8 }, (c) => {
        const red = 0xd0382e; c.plate([[11.4, 8, 8.8, 0, -1], [13.6, 8.6, 9.4, 0, -1], [18.6, 8.4, 9.2, 0, -2], [21.4, 5, 5.6, 0, -3]], red, { n: 9 }); c.plate([[10.6, 8.4, 9.2, 0, -1], [12.8, 8.8, 9.6, 0, -1]], mix(red, 0x3a1430, 0.35), { n: 9 });
        c.sheet(facet((u, v) => [(u - 0.5) * 6 * Math.sin(v * 2.4 + 0.5) - 4, 17 + 9 * v - 5 * v * v, -3 - 12 * v], 2, 4), 0.8, i === 1 ? 0xe85a40 : 0xf0dcae);
      });
      if (w.hold && w.tip) {
        const a = seen(...w.hold), b = seen(...w.tip), d = aim(w), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        wand(k, `${n}.w`, { ...level(n, MARCH[i], P, 'handR', [0, -4.6, 0], [Math.atan2(d[2], d[1]) / DEG, 0, -Math.asin(d[0]) / DEG]), group: `${n}.w`, scale: 1 / w.size, length: l + w.low!, grip: w.low, thick: 4.3, seed: 2 + i * 3, leaves: [1, 1, 3, 3, 3][i], wood: i % 2 ? WOOD : 0xb84c2c });
      }
      for (let j = 1; j < TROOPS; j++) k.again(`${n}_${j}`, n, { at: P.at, rot: P.rot, scale: P.scale! / NEAR });
    });

    // Leaves and petals thrown over him from the crowd.
    k.particles({ count: 26, colors: [0x7f9c46, 0xa8bc5c, 0xdc4a40, 0xf6e6b8], center: [0, 170, 10], box: [420, 360, 150], velocity: [-46, -30, 0], sway: 12, size: 1.7 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), u = t * STRIDES;
    rideHorse(r, 'h', t + 0.02, 'walk', { strides: STRIDES }); r.move('r.body', 0, BACK, 0);
    // The horse has turned its head to look at us, as on the card.
    const beat = wave(u, 2, 0.05);
    r.turn('h.neck', 0, -12, -13 + 2 * wave(u, 2, 0.2)); r.turn('h.poll', 0, -20, 5 + 2.5 * beat);

    const [nod, turn, lift] = keys(t, [[0, 0, 0, 0], [0.12, 0, 0, 0], [0.18, 1, 0, 0.6], [0.24, 0.1, 0, 0], [0.3, 0.8, 0, 0.5], [0.36, 0, 0, 0], [0.5, 0, 0, 0], [0.6, 0, 1, 0], [0.76, 0, 1, 0], [0.86, 0, 0, 0], [1, 0, 0, 0]]), [cheer] = keys(t, [[0, 0], [0.12, 0], [0.2, 1], [0.38, 1], [0.46, 0], [1, 0]]);
    strike(r, 'r', SITS, sit(nod, turn, lift * 2 + 0.6 * wave(u, 2, 0.3)));
    const shut = [0.15, 0.44, 0.63, 0.93].some((q) => Math.abs(t - q) < 0.006);
    r.show('r.blink', shut); r.show('r.face', !shut);

    FOLK.forEach((w, i) => {
      const x0 = placeOf(w).at![0], p = i * 0.37;
      for (let j = 0; j < TROOPS; j++) {
        const n = j ? `p${i}_${j}` : `p${i}`, L = TROOP * TROOPS, x = ((((x0 + TROOP * j - TROOP * time + L * 1.5 - 60) % L) + L) % L) - L / 2 + 60;
        r.scale(n, NEAR); r.move(n, x - x0, 3.2 * Math.abs(wave(t, PACES, p)), 0);
        for (const [s, q] of [['L', 0], ['R', 0.5]] as const) { const a = wave(t, PACES, p + q); r.turn(`${n}.leg${s}`, -15 * a, 0, 0); r.turn(`${n}.shin${s}`, 6 + 34 * Math.max(0, wave(t, PACES, p + q + 0.25)), 0, 0); r.turn(`${n}.foot${s}`, -4, 0, 0); }
        // They answer his nod: the staves go up, each a little after the other.
        const up = cheer * (0.6 + 0.4 * wave(t, 12, p));
        r.turn(`${n}.armR`, -16 * up, 0, 0); r.turn(`${n}.foreR`, 9 * up, 0, 0); r.turn(`${n}.armL`, 12 * wave(t, PACES, p), 0, 0); r.turn(`${n}.head`, 2 * wave(t, PACES * 2, p), 0, 0);
      }
    });
    r.turn('ring.w', 0, 0, 5 * wave(t, STRIDES, 0.2)); r.turn('knot', 0, 0, 3 * wave(t, STRIDES, 0.3));
    [0, 1, 2].forEach((i) => r.move(`c${i}`, 16 * wave(time, 1, i * 0.3), 0));
  },
  audio: { root: 'G3', scale: 'major', space: 0.35, layers: [{ type: 'march', gain: 0.4 }, { type: 'crowd', gain: 0.4 }, { type: 'cloth', gain: 0.2 }], events: [{ type: 'hoof', gain: 0.4, at: HOOFS }, { type: 'trumpet', gain: 0.3, at: 0.12 }, { type: 'horse', gain: 0.2, at: 0.9 }] },
});
