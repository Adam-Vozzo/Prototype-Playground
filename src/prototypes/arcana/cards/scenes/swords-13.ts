/**
 * Queen of Swords. Clouds build behind her throne; her sword stands like a plumb line. The one bird loses a feather, the
 * wind carries it against the blade, and it falls in two. She has not moved. One half comes down in her open hand; the
 * fingers close on it, look at it, let it go, and beckon: next.
 */
import { facet, poly, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { bump, defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { crown } from '../../models/crowns';
import { butterflies } from '../../models/creatures';
import { birds, flapBirds } from '../../models/nature';
import { idle, offer, person, reach, spot, type Place, type Pose } from '../../models/people';
import { cypress } from '../../models/plants';
import { sword } from '../../models/regalia';
import { arc, carve, disc, minus, put, STONE as ROCK, stroke, union } from '../../models/places';
import { butterflyThrone } from '../../models/thrones';

const LOOP = 14, DRAWINGS = 112, H = 341, BIG = 2.45, STONE = 2.3, RAD = Math.PI / 180;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, H);
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const THRONE: V3 = [-20, -3, -32], SEAT: V3 = [THRONE[0] - 8.6 * STONE, THRONE[1] + 51 * STONE, THRONE[2]];
const YAW = 86, PLACE: Place = { at: SEAT, rot: [0, YAW, 0], scale: BIG, seated: true, sex: 'woman' };
const GRIP = at(20, 147, 22), PALM = at(47, 208, -52);
let POSE: Pose = { body: [2, 0, 0], head: [-5, -12, 0], legL: [-88, 0, 4], shinL: [84, 0, 0], legR: [-88, 0, -4], shinR: [84, 0, 0] };
POSE = reach(POSE, PLACE, 'handR', GRIP, { bend: [-0.4, -1, 0.5], grip: [0, 1, 0] });
POSE = offer(POSE, PLACE, 'handL', PALM, { fingers: [0.82, 0.55, 0.05], palm: [-0.45, 0.72, 0.5], bend: [0.2, -1, -0.3] });
const WRIST = spot(POSE, PLACE, 'handL');
/** A place on the card at depth z, as her body measures it, for cloth that goes with her. */
const worn = (x: number, y: number, z: number): V3 => {
  const p = at(x, y, z), d = [0, 1, 2].map((i) => (p[i] - SEAT[i]) / BIG), a = YAW * RAD, X = d[0] * Math.cos(a) - d[2] * Math.sin(a), Z = d[0] * Math.sin(a) + d[2] * Math.cos(a), q = 2 * RAD;
  return [X, d[1] * Math.cos(q) + Z * Math.sin(q), Z * Math.cos(q) - d[1] * Math.sin(q)];
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Values between rows [v, ...numbers]. */
const rows = (T: readonly (readonly number[])[], v: number): number[] => { let i = 0; while (i < T.length - 2 && v > T[i + 1][0]) i++; const [A, B] = [T[i], T[i + 1]], q = clamp((v - A[0]) / (B[0] - A[0])); return A.slice(1).map((a, n) => lerp(a, B[n + 1], q)); };
const zig = (i: number) => (i & 1 ? 1 : -1);

// ---- what is carved on the flank of her throne, in the throne's own units: a child's head with wings, two butterflies over two crescents, one below
const both = <T>(f: (s: 1 | -1) => T[]): T[] => [...f(-1), ...f(1)];
const WINGS = union(...both((s) => [0, 1, 2, 3].map((i) => put(poly([[0, -1.3], [9, -1.5], [11.4, 0.6], [8, 1.5], [0, 1.3]]), s * 5, -3 + i * 2.7, 1 + i * 0.13, s * (-6 + i * 17), s))));
/** Round cheeks, a small chin, everything low in the face: a child of five or so. */
const FACE = union(disc(0, 0.6, 5, 5.2), ...both((s) => [disc(s * 2.5, -1.9, 2.9, 2.7)]), disc(0, -3.6, 2.3, 1.9)), LOCKS: readonly P2[] = [[-5.4, -0.6], [-5.9, 2.2], [-5, 4.9], [-2.9, 6.6], [-0.2, 7.3], [2.6, 6.8], [4.8, 5.1], [5.9, 2.4], [5.4, -0.5], [-2.7, 4.5], [0.4, 4.9], [3, 4.3]];
const CURLS = union(...LOCKS.map(([x, y]) => disc(x, y, 1.75)));
const FEATURES = union(...both((s) => [stroke([[s * 1, 0.5], [s * 2, 0.9], [s * 3.3, 0.5]], 0.45), stroke([[s * 0.9, -1.1], [s * 1.7, -0.6], [s * 2.7, -0.6], [s * 3.3, -1.1]], 0.5), disc(s * 2.1, -1.1, 0.55)]), stroke([[0.35, -1.5], [0.55, -2.5], [-0.3, -2.7]], 0.4), stroke([[-1.1, -3.9], [-0.4, -3.6], [0, -3.8], [0.4, -3.6], [1.1, -3.9]], 0.5), stroke([[-0.4, -4.6], [0.4, -4.6]], 0.35));
const RINGLETS = union(...LOCKS.map(([x, y], i) => stroke(arc(x, y, 0.85, 0.85, i * 70, i * 70 + 250, 6), 0.4)), (x, y) => Math.abs(CURLS(x, y) - 0.15) - 0.2);
const MOTH = union(disc(-3.9, 2.4, 3.3, 3), disc(3.9, 2.4, 3.3, 3), disc(-2.5, -2.4, 2.3), disc(2.5, -2.4, 2.3), disc(0, 0, 0.8, 4.2)), EYES = union(...both((s) => [stroke(arc(s * 4.2, 2, 1.3, 1.3, 160, 20, 5), 0.7), disc(s * 2.6, -2.6, 0.6), stroke([[s * 0.8, 3.4], [s * 0.8, -4]], 0.45)])), MOON = minus(disc(0, 0, 6.4), disc(3, 0.6, 5.2));

const BLUE = 0x5fa6d0, FLEECE = 0xe9e3e8, DRESS = 0xd9cfd9, FOLD = 0x85758c, HAIR = 0x45222a, ORANGE = 0xdf8a3c, RED = 0xc5392f, SKINS = 0xe8ac7c;
/** Her cloak is a sky of small clouds. */
const sky = (x: number, y: number): number => {
  let near = false; const s = 9.6, i0 = Math.floor(x / s), j0 = Math.floor(y / s);
  for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
    const X = x - (i + 0.5 + (j & 1 ? 0.5 : 0) + 0.2 * (hash(i, j, 1) - 0.5)) * s, Y = y - (j + 0.5 + 0.2 * (hash(i, j, 2) - 0.5)) * s, k = 0.9 + 0.25 * hash(i, j, 3);
    for (const [a, b, r] of [[-2.2, -0.4, 2.3], [0.4, 1.1, 2.6], [2.5, -0.5, 2], [0.2, -1.3, 1.9]] as const) { const q = Math.hypot(X - a * k, Y - b * k) - r * k; if (q < 0) return FLEECE; if (q < 0.62) near = true; }
  }
  return near ? 0x3f80b4 : BLUE;
};
/** Few folds: long ones from her collar, short ones at elbow and wrist. */
const gather = (x: number, y: number, z: number): number => {
  if (y > 0) { for (const [a, b, lean, h] of [[3.2, 9, 0.1, 27], [5.4, 13, 0.16, 28], [7.4, 17, 0.2, 27]] as const) if (x < 2 && y > b && y < h && Math.abs(z - a + (y - 18) * lean) < 0.36) return FOLD; return DRESS; }
  for (const [a, lo, hi] of [[-14.2, -1.6, 3], [-11.6, -3.4, 0.6], [-4.2, 0.4, 4]] as const) if (z > lo && z < hi && Math.abs(y - a + z * 0.55) < 0.36) return FOLD;
  return DRESS;
};
/** Clouds from the bellies of their billows, one bank before the other: [x, y, radius] on the card. */
const BANKS: readonly { z: number; of: readonly (readonly [number, number, number])[] }[] = [
  { z: -520, of: [[81, 164, 18], [60, 153, 14], [104, 158, 18], [128, 150, 26], [90, 130, 40], [50, 120, 30], [150, 110, 50], [84, 80, 50]] },
  { z: -470, of: [[53, 135, 21], [34, 126, 15], [66, 118, 20], [60, 90, 34], [30, 90, 30]] },
  { z: -430, of: [[90, 129, 18], [70, 112, 15], [112, 122, 20], [96, 92, 34], [76, 80, 30], [136, 100, 40]] },
  { z: -390, of: [[92, 103, 15], [69, 97, 12], [112, 92, 20], [84, 72, 26], [56, 66, 22], [120, 62, 40]] },
  { z: -350, of: [[80, 46, 14], [98, 44, 15], [62, 36, 14], [118, 42, 20], [90, 20, 30], [140, 30, 34]] },
  { z: -510, of: [[-92, 150, 17], [-110, 142, 20], [-134, 130, 34], [-78, 120, 26], [-100, 100, 40], [-60, 90, 30]] },
  { z: -420, of: [[-94, 107, 16], [-112, 100, 18], [-84, 92, 13], [-70, 74, 20], [-100, 70, 34], [-140, 80, 40], [-40, 60, 24]] },
];

export default defineScene({
  loop: LOOP,
  build(k) {
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.2, 0xd3e9f0], [0.05, 0xb9dff0], [0.4, 0x97d0ea], [0.75, 0x74b8dc], [1, 0x5596c4]] });
    k.light({ dir: [0.45, 0.66, 0.7], tones: [[0.42, 0.34, 0.5], [0.68, 0.6, 0.72], [1, 1, 1]], ink: 0.7, area: { r: 200, at: [0, 140, -20] }, fog: { color: 0xbfe0ef, near: 900, far: 2600, max: 0.5 } });
    k.world({ eye: [14, 168, 570], at: [0, 166, -10], fit: [232, 344], yaw: 38, pitch: [-10, 32] });

    // The hilltop she sits on; behind it the land falls away into cloud.
    const hill = (x: number, z: number) => 14 - 150 * smooth(-105, -330, z) - 40 * smooth(300, 900, Math.abs(x)) + 10 * smooth(60, 150, x) * smooth(20, -60, z) * smooth(420, 220, x) + 4 * smooth(-50, -110, x) * smooth(40, -60, z);
    k.land({ rect: [-1100, -560, 1100, 480], cell: 14, texel: 1.2, height: hill, color: (x, z) => {
      const q = noise(x / 60 + 2, z / 15), n = noise(x / 150 + 7, z / 40 + 3);
      if (x > 52 && z < 30 && x < 400) return q > 0.62 ? 0xb06f42 : 0xc98a55;
      if (x < -62 && z < 24 && z > -140) { const b = x * 0.4 + z; return b < -92 ? 0x5a8fae : b < -76 ? 0x86a05a : q > 0.66 ? 0xb8402e : 0xcf5a3c; }
      return n > 0.66 && q > 0.5 ? 0xb99c4c : q > 0.7 ? 0xc9ad58 : 0xdac069;
    } });
    cypress(k, 'pine0', { at: [...at(-88, 24, -190)] as V3, h: 74, w: 52, kind: 'pine', seed: 3, greens: [0x3c4c50, 0x2c3a44, 0x222a38, 0x1a1c2a] });
    cypress(k, 'pine1', { at: [...at(-72, 24, -210)] as V3, h: 30, w: 26, kind: 'pine', seed: 5, greens: [0x3c4c50, 0x2c3a44, 0x222a38, 0x1a1c2a] });

    BANKS.forEach(({ z, of }, n) => {
      const s = (760 - z) / 760, [x0, y0] = of[0], th = 12, f = (x: number, y: number, m = 0) => { let d = 1e9; for (const [a, b, q] of of) { const X = x + x0 - a, Y = y + y0 - b; d = Math.min(d, m ? Math.max(Math.hypot(X, Y), Math.hypot(X - m * q * 0.5, Y - m * q)) - q : Math.hypot(X, Y) - q); } return d; };
      const X = of.flatMap((q) => [q[0] - q[2], q[0] + q[2]]), Y = of.flatMap((q) => [q[1] - q[2], q[1] + q[2]]);
      k.pivot(`bank${n}`, { at: at(x0, y0, z) });
      k.clay(`cl${n}`, { parent: `bank${n}`, group: `cl${n}`, scale: s, res: 0.8, soft: 0.8, shadow: false, turn: -1, shade: 0 }, (c) => c.shape([Math.min(...X) - x0, Math.min(...Y) - y0, -th / 2, Math.max(...X) - x0, Math.max(...Y) - y0, th / 2], (x, y, w) => { const q = f(x, y) + 3, e = Math.abs(w) - th / 2 + 3; return (q > 0 && e > 0 ? Math.hypot(q, e) : Math.max(q, e)) - 3; }, (x, y) => (f(x, y, 0.22) > 0 ? 0xc6bdcb : 0xf0eaea)));
    });
    ([[0, 640, 40, -900, 2.6], [5, -620, 30, -900, 2.8], [3, 380, -40, -760, 2.4], [6, -420, -40, -720, 2.2], [1, -200, -60, -860, 3], [2, 900, 20, -700, 2.6], [5, -1000, 40, -640, 2.6]] as const).forEach(([n, x, y, z, s], i) => { k.copy(`far${i}`, `cl${n}`, { at: [x, y, z], scale: s, group: `far${i}` }); });

    // The library's throne with this flank left plain (`near`: the other one is the carved one), and Smith's own pictures cut into it.
    butterflyThrone(k, 'throne', { at: THRONE, rot: [0, 90, 0], scale: STONE, near: 1, w: 46 });
    k.clay('throne.carving', { parent: 'throne.floor', res: 2.6, soft: 0.5 }, (c) => c.at([0, 0, 0], [0, -90, 0], () => {
      const S = ROCK.grey, bowl = poly([[-19.4, 49.4], [21, 49.4], [18.2, 47.6], [16.2, 42], [11, 36], [8, 34.6], [-8, 34.6], [-11, 35.6], [-15.8, 43], [-16.8, 48]]), face = put(FACE, 0.8, 41), curls = put(CURLS, 0.8, 41);
      carve(c, (x, y) => Math.max(minus(put(WINGS, 0.8, 41.6, 0.9), (a, b) => Math.min(face(a, b), curls(a, b)) - 0.8)(x, y), bowl(x, y)), [-20, 34, 21, 50], 20.8, 22.8, S);
      carve(c, face, [-6, 34.6, 8, 48], 20.8, 23.2, S, put(FEATURES, 0.8, 41));
      carve(c, (x, y) => Math.max(curls(x, y), y - 49.4), [-8, 36, 10, 49.4], 20.8, 23.8, S, put(RINGLETS, 0.8, 41));
      const small = both((s) => [[s * 5.1, 26.4] as const]);
      carve(c, union(...small.map(([x, y]) => put(MOTH, x, y, 0.62)), put(MOON, -5.3, 17.7, 0.76, 0, -1), put(MOON, 5.3, 17.7, 0.76), put(MOTH, 0, 7.4, 0.92)), [-14, 2.4, 14, 30], 20.8, 22.8, S, union(...small.map(([x, y]) => put(EYES, x, y, 0.62)), put(EYES, 0, 7.4, 0.92)));
    }));

    person(k, 'q', POSE, { ...PLACE, skin: SKINS, face: { mood: 'stern', brow: 0x4a2028, lips: 0xa8443a }, hair: { style: 'none', color: HAIR },
      top: { color: DRESS, sleeves: 'tight', neck: 'round', paint: gather }, legs: { color: DRESS, shoe: 'none' }, hands: { R: 'fist', L: 'palm' }, apart: ['R'] });
    crown(k, 'crown', { parent: 'q.skull', kind: 'queenSwords', group: 'crown', rot: [0, 18, 0] });
    // The red veil under it, and dark curls before the ear.
    k.clay('veil', { parent: 'q.skull', group: 'veil', res: 1.9, turn: 0.2, wave: { from: [0, 8, -6], along: [0, -26, -4], amp: [1.2, 0, 1.6], cycles: 4, waves: 0.7 } }, (c) => c.sheet(facet((u, v) => {
      const i = Math.round(u * 12), a = Math.PI + (i / 12 - 0.5) * 2.9, r = 1 + (i & 1 ? 0.06 : -0.05) * (0.4 + 2 * v);
      return [Math.sin(a) * (8.8 + 2 * v) * r, 13 - 26 * v, -1 + Math.cos(a) * (8.8 + 5.4 * v) * r];
    }, 12, 4), 0.9, (u, v, side) => (side > 0 ? 0x7f1f2a : ((u * 12) % 2 < 0.4 && (v * 4 + Math.floor(u * 6) * 0.37) % 1 < 0.6 ? 0x85202a : RED))));
    k.clay('curls', { parent: 'q.skull', group: 'curls', res: 2.6, soft: 0.4, turn: 0.1 }, (c) => {
      c.plate([[13, 7.4, 7.6, 0, -0.4], [17.5, 5.4, 5.6, 0, -0.6], [19, 2, 2, 0, -0.6]], 0xa32c30, { n: 12 });
      c.plate([[9, 7.9, 5, 0, -4], [12.4, 8, 7.6, 0, -1.1], [14, 7.8, 8, 0, -0.6]], HAIR, { n: 12 });
      for (const s of [-1, 1]) for (const [y, z, q] of [[11.6, 2.6, 1.5], [11, 0, 1.9], [8.8, 1.2, 1.7], [8.2, -1.8, 2], [6, 0.2, 1.7], [5.2, -2.6, 2], [3, -0.8, 1.7], [2.2, -3.8, 2.1], [-0.2, -2.2, 1.8], [-0.8, -5.2, 2.1], [-3.4, -4.2, 1.9], [-4, -7.2, 2], [-6.8, -6.8, 1.8]] as const) {
        const X = s * (y > 2 ? 7.5 : 7 - (2 - y) * 0.12); c.ball(X, y, z, q, HAIR); c.tint(() => c.ball(X + s * q * 0.9, y + 0.5, z + 0.3, q * 0.42, 0x8a4a42));
      }
    });

    // Her cloak, open over the sword arm; its orange border runs from the clasp round the shoulder.
    k.clay('cloak', { parent: 'q.body', group: 'cloak', res: 1.7, turn: 0.2, wave: { from: [0, 28, 0], along: [0, -26, 0], amp: [0.3, 0, 0.5], cycles: 3, waves: 0.5 } }, (c) => c.sheet(facet((u, v) => {
      const [rx, rz, y, g] = rows([[0, 5.6, 5.8, 35.4, 24], [0.12, 8.4, 7.6, 33.6, 36], [0.3, 16.6, 9.6, 29.4, 62], [0.55, 18.6, 11.4, 21, 84], [1, 20, 13, 1, 98]], v), i = Math.round(u * 14), a = (g + (i / 14) * (360 - 2 * g)) * RAD, f = 1 + zig(i) * 0.045 * clamp((v - 0.2) * 2);
      // Behind her it lies against the chair back, and never goes through it.
      return [-Math.sin(a) * rx * f, y, Math.max(-11.2, Math.cos(a) * rz * f - 0.6)];
    }, 14, 8), 1.2, (u, v, side) => (side < 0 ? 0xb8aebf : u < 0.085 || u > 0.93 || v < 0.05 ? (((v * 44) % 1.6) < 0.45 ? 0xb8622e : ORANGE) : sky(u * 78 + 3, v * 36))));
    // Over the raised arm it lies like a shawl, and falls away behind the hilt.
    k.clay('shawl', { parent: 'q.body', group: 'cloak', res: 1.7, turn: 0.2 }, (c) => c.sheet(facet((u, v) => {
      const n = Math.round(u * 6), m = Math.round(v * 3), X = [-26, -18, -9, 0, 8, 14, 19][n], T = [[178, 178, 176, 170, 166, 163, 162], [200, 199, 197, 194, 192, 190, 189], [199, 197, 194, 191, 190, 190, 189], [193, 189, 186, 184, 184, 185, 186]][m][n], z = [-84, -76, -58, -46][m] + zig(n) * 1.2;
      return worn(X, T, z);
    }, 6, 3), 1.1, (u, v, side) => (side > 0 && v < 0.6 ? 0xb8aebf : v > 0.8 ? (((u * 40) % 1.6) < 0.45 ? 0xb8622e : ORANGE) : sky(u * 24, v * 18 + 4))));
    k.clay('fall', { group: 'fall', res: 0.8 }, (c) => c.sheet(facet((u, v) => {
      const n = Math.round(u * 5), A = rows([[0, 14, 168, 21, 166], [0.35, 14, 150, 27, 152], [0.7, 16, 132, 40, 130], [1, 18, 110, 54, 113]], v); return at(lerp(A[0], A[2], n / 5), lerp(A[1], A[3], n / 5), -72 + zig(n) * 2.5);
    }, 5, 6), 2.4, (u, v) => (u > 0.7 ? (((v * 60 + u * 9) % 2.4) < 0.6 ? 0xa8552c : ORANGE) : u > 0.62 ? 0x8a3a2a : sky(u * 20, v * 24))));
    k.clay('clasp', { parent: 'q.body', group: 'clasp', res: 2.4 }, (c) => {
      const p = worn(-25, 193, -14); c.ball(...p, 1.7, 0xe8c86a); c.ball(p[0], p[1] - 2, p[2] + 1.8, 1.2, 0xe8c86a); c.ball(p[0], p[1] + 1.8, p[2] + 1.4, 1.1, 0xe8c86a);
      c.prism([[-24, 189], [-19, 187], [-11, 181], [-12, 174], [-18, 179], [-25, 184]].map(([x, y]) => { const w = worn(x, y, -16); return [w[2], w[1]] as P2; }), 'x', p[0] - 0.8, p[0] + 0.8, RED);
    });

    // The gown falls from her knees in a few long folds; beside it the cloak comes down over the step.
    const gown = (u: number, v: number): V3 => {
      const [x0, x1, y0, y1, dz] = rows([[0, 6, 47, 128, 126, 30], [0.07, 10, 54, 112, 118, 34], [0.2, 25, 57, 100, 104, 35], [0.4, 33, 61, 80, 83, 34], [0.75, 37, 70, 44, 47, 35], [1, 38, 81, 17, 26, 38]], v), i = Math.round(u * 18), a = (i / 18) * 2 * Math.PI, f = 1 + zig(i) * 0.05 * clamp(v * 1.6), q = 0.5 + 0.5 * Math.cos(a) * f;
      return at(lerp(x0, x1, q), lerp(y0, y1, q), -30 + Math.sin(a) * dz * f);
    };
    k.clay('gown', { group: 'gown', res: 0.95, turn: 0.15, wave: { from: [40, 110, -30], along: [20, -95, 0], amp: [2.4, 0, 1], cycles: 3, waves: 0.6 } }, (c) => {
      c.sheet(facet((u, v) => { const n = Math.round(u * 6), e = n / 3 - 1, x = lerp(-34, 47, v); return at(x, 127 - 16 * Math.abs(e) ** 3 - 3 * Math.sin(v * Math.PI) * (1 - e * e) + zig(n) * 0.8, -31 + e * 32); }, 6, 4), 2.2, DRESS);
      c.sheet(facet(gown, 18, 10), 2.2, (u, v, side) => {
      if (side < 0) return 0xa89aaa;
      for (const [q, a, b, w] of [[0.09, 0.2, 0.86, 0.9], [0.165, 0.05, 0.7, 1.1], [0.25, 0.3, 0.94, 1], [0.335, 0.12, 0.6, 0.9], [0.4, 0.5, 0.95, 0.8]] as const) if (v > a && v < b && Math.abs(u - q - 0.012 * Math.sin(v * 5 + q * 20)) < 0.0065 * w * Math.sin(((v - a) / (b - a)) * Math.PI) ** 0.5) return FOLD;
        return DRESS;
      });
    });
    k.clay('train', { group: 'train', res: 0.95, turn: 0.15 }, (c) => c.sheet(facet((u, v) => {
      const n = Math.round(u * 8), [x0, x1, y0, y1, z] = rows([[0, 4, 27, 112, 108, 2], [0.3, 6, 38, 80, 76, 6], [0.62, 4, 38, 42, 40, 8], [0.86, 8, 46, 17, 21, 12], [1, 20, 66, 12, 12, 24]], v); return at(lerp(x0, x1, n / 8), lerp(y0, y1, n / 8), z + zig(n) * 2.4);
    }, 8, 8), 2, (u, v, side) => (side > 0 ? 0xb8aebf : u > 0.76 && v < 0.85 ? (((v * 46) % 1.6) < 0.4 ? 0xb8622e : ORANGE) : sky(u * 24, v * 48))));
    k.clay('shoe', { at: at(60, 14, 17), group: 'shoe', res: 1.2 }, (c) => { c.ball(0, 0, 0, [9, 4.6, 5], 0xe8dfe2); c.ball(7, -1, 0, [5, 3, 3.6], 0xe8dfe2); });

    // The raised hand, with fingers that can call.
    k.clay('call', { parent: 'q.handL', group: 'q', res: 3 }, (c) => { c.plate([[-5, 1.3, 3.0], [-2, 1.5, 3.0], [0.8, 1.6, 2.1]], SKINS, { n: 8, turn: 22.5 }); c.at([-0.4, -1.4, 2.6], [-50, 0, -14], () => c.plate([[-5.4, 0.6, 0.65], [-2.6, 0.95, 1.0], [0.4, 1.2, 1.2]], SKINS)); });
    for (let i = 0; i < 4; i++) {
      const len = [5.6, 6.3, 5.8, 4.6][i];
      k.pivot(`f${i}`, { parent: 'q.handL', at: [0.2, -4.6, 2.3 - i * 1.55], rot: [(1.4 - i) * -5, 0, -4] }); k.pivot(`g${i}`, { parent: `f${i}`, at: [0, -len * 0.5, 0] });
      k.clay(`f${i}.s`, { parent: `f${i}`, group: 'q', res: 3 }, (c) => c.plate([[-len * 0.55, 0.8, 0.85], [0, 1, 0.95]], SKINS, { n: 6 }));
      k.clay(`g${i}.s`, { parent: `g${i}`, group: 'q', res: 3 }, (c) => c.plate([[-len * 0.52, 0.5, 0.55], [0, 0.8, 0.85]], SKINS, { n: 6 }));
    }
    // Beads at the wrist, and the tassel.
    k.clay('beads', { parent: 'q.handL', group: 'beads', res: 2.4 }, (c) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.2832; c.ball(Math.sin(a) * 2.5, 1.4, Math.cos(a) * 2.9, 0.85, i & 1 ? 0x5a2430 : 0x8a3a34); } });
    k.pivot('tassel', { at: [WRIST[0] + 1, WRIST[1] - 3, WRIST[2] + 6], group: 'tassel' });
    k.clay('tassel.s', { parent: 'tassel', group: 'tassel', res: 1.6 }, (c) => { c.tube([[0, 0, 0], [0, -9, 0]], [0.8, 0.8], 0x5a2430); c.ball(0, -10, 0, 1.9, 0x8a3a34); c.plate([[-20, 2.8, 2.8], [-11, 1.3, 1.3]], (x) => (Math.abs((x + 9) % 1.9) < 0.5 ? 0x3a1828 : 0x6a2830), { n: 8 }); });

    sword(k, 'sword', { kind: 'plain', size: 1.5, long: 109, at: GRIP, steel: 0x8ccbe0, grip: 0x7fb2ca, shade: 0.45 });

    // Below the picture, one more butterfly, a live one.
    butterflies(k, 'moth', { at: [44, 19, 168], n: 1, spread: [1, 1, 1], size: 15, colors: [0xf3e7b4, 0x4b3a5a], seed: 4 });

    // The bird, and what it loses: a feather, whole and in two halves.
    birds(k, 'bird', { at: at(-33, 284, -60), n: 1, spread: [1, 1, 1], size: 20, heading: 70, color: 0x2f2a3c });
    const bow = (x: number) => 2 - 0.013 * (x - 1) ** 2, half = (c: Clay, s: 1 | -1) => c.prism((s > 0 ? [[-13, 0], [-10, 2.6], [-3, 4.4], [5, 4.6], [12, 2.8], [18, 0], [10, 0], [2, 0], [-6, 0]] as P2[] : [[-20, -1.2], [-13, -1], [-13, 0], [-6, 0], [2, 0], [10, 0], [18, 0], [12, -2.8], [5.4, -4.4], [3.8, -2.4], [1.6, -4.9], [-6, -4.4], [-11, -2.4]] as P2[]).map(([x, y]): P2 => [x, y + bow(x)]), 'z', -0.6, 0.6, (x, y) => { const q = y - bow(x); return Math.abs(q) < 1 ? 0xefe9ee : (x + Math.abs(q) * 0.8 + 40) % 5.5 < 0.9 ? 0x3f3956 : 0x5d5578; });
    for (const [n, s] of [['up', 1], ['low', -1]] as const) { k.pivot(n, { at: [0, 0, 0] }); k.clay(`${n}.s`, { parent: n, scale: 1.25, group: 'feather', res: 1.4, shadow: false }, (c) => half(c, s)); }
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    idle(r, 'q', t, { calm: 0.35, blinks: [0.07, 0.72, 0.93] }); r.show('q.handL.s', false);
    // The gown hides her shins all round; drawn, they would stick out behind it.
    r.show('q.shinL.s', false); r.show('q.shinR.s', false);
    // Fingers: rest open; close on the feather; open; beckon twice.
    const [hold, call, nod] = keys(t, [[0, 0, 0, 0], [0.49, 0, 0, 0], [0.525, 1, 0, 1], [0.64, 1, 0, 1], [0.68, 0, 0, 0.4], [0.74, 0, 0, 0], [0.775, 0, 1, 0], [0.8, 0, 0.1, 0], [0.835, 0, 1, 0], [0.87, 0, 0, 0]]);
    for (let i = 0; i < 4; i++) { const c = 34 * hold + 58 * keys(t - 0.004 * (3 - i), [[0, 0], [0.74, 0], [0.775, 1], [0.8, 0.12], [0.835, 1], [0.87, 0]])[0]; r.turn(`f${i}`, 0, 0, -c * 0.8 - 3); r.turn(`g${i}`, 0, 0, -c * 1.1 - 8); }
    r.turn('q.handL', 0, 0, -6 * call); r.turn('q.head', 5 * nod, 0, 0);
    r.turn('tassel', 0, 0, 7 * wave(t, 6) + 5 * wave(t, 9, 0.3) + 8 * call);

    // The bird goes over; the feather is the wind's.
    const fly = smooth(0.1, 0.34, t), back = smooth(0.8, 1, t);
    r.move('bird', t < 0.6 ? 190 * fly : -170 * (1 - back), t < 0.6 ? 34 * bump(t, 0.1, 0.36) + 60 * fly : 40 * (1 - back), 0); flapBirds(r, 'bird', t, { n: 1, beats: 26, drift: 1 });
    const from = at(-26, 292, -58), edge = at(23, 262, 34), CUT = 0.37, u = clamp((t - 0.13) / 0.2), v = clamp((t - CUT) / 0.15), away = clamp((t - 0.675) / 0.16), loose = clamp((t - CUT) / 0.24);
    const seen = t >= 0.13, tip = -8 + 24 * Math.sin(u * Math.PI * 4) * (1 - u), near = lerp(0.12, 1, smooth(0, 0.5, u)); // It leaves the bird as small as the bird is, and grows as it comes down to her.
    r.show('up.s', seen && loose < 1); r.show('low.s', seen && away < 1);
    if (t < CUT) for (const n of ['up', 'low']) { r.move(n, lerp(from[0], edge[0], u), lerp(from[1], edge[1], u) - 9 * Math.sin(u * Math.PI * 2) * (1 - u * 0.5), lerp(from[2], edge[2], smooth(0, 0.5, u))); r.turn(n, 0, 0, tip); r.scale(n, near); }
    else {
      r.move('up', edge[0] + 130 * loose ** 1.3, edge[1] + 5 * smooth(0, 0.12, loose) + 14 * Math.sin(loose * 3) - 24 * loose * loose, edge[2] - 60 * loose); r.turn('up', 50 * loose, 0, -8 + 70 * loose);
      // Its quill ends between her fingers and her thumb; she holds it up like a pen.
      const e = smooth(0, 1, v), a = 58 - 8 + 6 * wave(t, 3) * bump(t, 0.54, 0.66), stand = [PALM[0] + 4 + 20 * Math.cos(a * RAD), PALM[1] + 5 + 20 * Math.sin(a * RAD), PALM[2] + 8];
      r.move('low', lerp(edge[0], stand[0], e) + 100 * away * away, lerp(edge[1], stand[1], e) - 26 * Math.sin(v * Math.PI) * (1 - v) + 26 * away - 80 * away * away, lerp(edge[2], stand[2], e));
      r.turn('low', 0, 0, lerp(-8 - 46 * Math.sin(v * Math.PI), a, e) - 170 * away);
    }

    const rest = 30 + 26 * Math.max(0, Math.sin(t * Math.PI * 2 * 7)) * bump(t, 0.05, 0.95); r.turn('moth.0.r', -rest, 0, 0); r.turn('moth.0.l', rest, 0, 0);

    // Clouds build.
    BANKS.forEach((_, i) => { r.move(`bank${i}`, [6, -5, 5, -4, 4, 6, -5][i] * wave(time, 1, i * 0.17), 5 * wave(time, 1, 0.1 + i * 0.23), 0); r.scale(`bank${i}`, 1 + 0.035 * (1 - Math.cos(time * 2 * Math.PI + i * 0.9)) / 2); });
    r.camera(4 * wave(time, 1), 2 * wave(time, 1, 0.25), -8 * bump(t, 0.4, 0.74));
  },
  audio: { root: 'A3', scale: 'dorian', space: 0.4, layers: [{ type: 'wind', gain: 0.34 }, { type: 'strings', gain: 0.16, tone: 0.4 }, { type: 'cloth', gain: 0.06 }], events: [{ type: 'crow', gain: 0.34, at: 0.11 }, { type: 'swordRing', gain: 0.16, at: 0.352 }] },
});
