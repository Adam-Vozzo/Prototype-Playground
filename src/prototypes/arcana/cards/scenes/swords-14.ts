/**
 * King of Swords. He looks straight at you, his blade a little off true. A butterfly settles on its point, and the steel gives
 * by a degree: only his eyes go to it. He lifts the blade until it stands true, butterfly and all, and looks at you again. You
 * are next on the scales. Then it flies, and the sword goes back to its lean.
 */
import { facet, poly, type P2, type V3 } from '../../engine/clay';
import { noise } from '../../engine/color';
import { bump, defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { crown } from '../../models/crowns';
import { birds, flapBirds } from '../../models/nature';
import { blend, idle, offer, person, POSES, reach, strike, type Place, type Pose } from '../../models/people';
import { carve, disc, stroke, STONE as ROCK, union, type Flat } from '../../models/places';
import { cypress, sway } from '../../models/plants';
import { sword } from '../../models/regalia';
import { swordThrone } from '../../models/thrones';

const LOOP = 14, DRAWINGS = 112, H = 341, BIG = 2.5, STONE = 2.3, FLOOR = 40, RAD = Math.PI / 180;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, H);
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const zig = (i: number) => (i & 1 ? 1 : -1);

const PLACE: Place = { at: [-9, 155, -28], scale: BIG, seated: true };
const GRIP = at(-30, 172, 34), LEAN = 9.8, up = (deg: number): V3 => [-Math.sin(deg * RAD), Math.cos(deg * RAD), 0];
const REST: Pose = offer({ ...POSES.sit, head: [-2, 0, 0], legL: [-24, 0, 5], legR: [-24, 0, -5], shinL: [24, 0, 0], shinR: [24, 0, 0] }, PLACE, 'handL', at(30, 153, 26), { fingers: [-0.3, -0.84, 0.45], palm: [0.05, -0.46, -0.88], bend: [0.6, -1, -0.3] });
const armed = (deg: number) => reach(REST, PLACE, 'handR', GRIP, { bend: [-0.75, -1, -0.1], grip: up(deg) });
const POSE = armed(LEAN), TRUE = armed(0);
const SEAT = 1.5 * 83;

const BLUE = 0x9bd0e2, LINE = 0x2f5f7d, MAUVE = 0x6b5260, FLAME = 0xd3492e, RED = 0xc13a2f, SKINS = 0xe8ac7c, INKY = 0x3f3658;
/** Cloth between rows of points on the card [x, y, z], first row on top. */
const patch = (R: readonly (readonly V3[])[], nu: number, nv: number, fold = 0, more?: (u: number, v: number) => V3) => facet((u, v) => {
  const j = Math.min(R.length - 2, Math.floor(v * (R.length - 1))), q = v * (R.length - 1) - j, n = R[0].length - 1, i = Math.min(n - 1, Math.floor(u * n)), p = u * n - i, m = more?.(u, v) ?? [0, 0, 0];
  const c = [0, 1, 2].map((d) => lerp(lerp(R[j][i][d], R[j][i + 1][d], p), lerp(R[j + 1][i][d], R[j + 1][i + 1][d], p), q) + m[d]);
  return at(c[0], c[1], c[2] + zig(Math.round(u * nu)) * fold * clamp(v * 2));
}, nu, nv);
/** His robe, across and down: left edge, right edge, height, depth. */
const ROBE = [[-28, 9, 238, -9], [-38, 16, 216, 0], [-44, 17, 184, 4], [-54, 24, 156, 8], [-62, 34, 141, 24], [-68, 42, 128, 42], [-70, 44, 112, 46], [-71, 43, 80, 42], [-74, 45, 52, 42], [-82, 57, 34, 44]] as const;
const robe = (u: number, v: number): V3 => {
  const w = v * (ROBE.length - 1), j = Math.min(ROBE.length - 2, Math.floor(w)), [x0, x1, y, z] = [0, 1, 2, 3].map((d) => lerp(ROBE[j][d], ROBE[j + 1][d], w - j)), e = Math.sin((u - 0.5) * Math.PI), low = smooth(0.34, 0.55, v), k = Math.min(Math.abs(e - 0.5), Math.abs(e + 0.45));
  return [lerp(x0, x1, e / 2 + 0.5), y + low * (1 - smooth(0.62, 0.8, v)) * (5 * Math.exp(-((k / 0.3) ** 2)) - 6 * Math.exp(-((e / 0.24) ** 2))), z - (1 - Math.cos((u - 0.5) * Math.PI)) * lerp(20, 34, low) + low * (8 * Math.exp(-((k / 0.3) ** 2)) - 15 * Math.exp(-(((e - 0.02) / 0.22) ** 2)))];
};
/** The deeper blue between his knees. */
const HOLLOW = poly([[-13, 110], [-4, 117], [6, 119], [16, 116], [22, 106], [25, 88], [25, 68], [23, 52], [17, 39], [10, 46], [3, 65], [-5, 90]]);
/** Red sleeves, gathered at the elbow and the wrist. */
const gather = (_x: number, y: number, z: number): number => { if (y < 0) for (const [a, lo, hi] of [[-14.6, -2, 3], [-12.2, -3.6, 1], [-9.6, -1, 3.4], [-4, 0, 4], [-2, -3.4, 0.6]] as const) if (z > lo && z < hi && Math.abs(y - a + z * 0.5) < 0.42) return 0x7d2226; return RED; };
/** The few long lines Smith drew on it. */
const FOLDS: readonly (readonly P2[])[] = [
  [[-24, 221], [-23, 200], [-21, 180]], [[-20, 217], [-19, 199]], [[-20, 189], [-18, 165]], [[-10, 187], [-10, 172], [-14, 158]], [[0, 192], [0, 174], [-5, 155]], [[10, 219], [9, 186]], [[7, 202], [5, 175], [1, 156], [-7, 143]],
  [[-26, 146], [-13, 148], [-3, 143]], [[-24, 140], [-9, 141]], [[-58, 104], [-58, 124], [-51, 136], [-40, 141], [-31, 139]], [[-46, 133], [-31, 136], [-12, 130], [0, 131], [14, 138], [22, 141]], [[-21, 122], [-8, 121], [3, 128]],
  [[-40, 84], [-46, 100], [-47, 114], [-41, 122], [-33, 124], [-20, 118], [-11, 110]], [[-16, 110], [-5, 90], [3, 65], [10, 46], [17, 39]], [[27, 136], [33, 122], [33, 100], [29, 60], [30, 49]], [[38, 112], [36, 60], [34, 45]],
  [[-55, 100], [-55, 62], [-57, 49], [-66, 39]], [[-46, 90], [-45, 62], [-50, 50]], [[-38, 112], [-36, 85], [-31, 52], [-28, 43]], [[-7, 72], [2, 60], [8, 53]],
];
const REACH = FOLDS.map((L) => [Math.min(...L.map((p) => p[0])), Math.max(...L.map((p) => p[0])), Math.min(...L.map((p) => p[1])), Math.max(...L.map((p) => p[1]))]);
const inked = (x: number, y: number): boolean => FOLDS.some((L, n) => {
  const B = REACH[n]; if (x < B[0] - 1 || x > B[1] + 1 || y < B[2] - 1 || y > B[3] + 1) return false;
  let best = 1e9, run = 0, all = 0, mine = 0;
  for (let i = 0; i < L.length - 1; i++) { const [a, b] = [L[i], L[i + 1]], d: P2 = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), q = clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (l * l)), r = Math.hypot(x - a[0] - d[0] * q, y - a[1] - d[1] * q); if (r < best) { best = r; mine = run + q * l; } run += l; }
  all = run; return best < 0.95 * Math.min(1, 0.45 + 4 * Math.min(mine, all - mine) / all);
});

const BANKS: readonly { z: number; of: readonly (readonly [number, number, number])[] }[] = [
  { z: -520, of: [[52, 222, 21], [70, 199, 15], [90, 205, 13], [98, 221, 7], [106, 204, 12], [87, 177, 13], [102, 188, 14], [116, 194, 15], [78, 188, 13]] },
  { z: -500, of: [[84, 104, 22], [66, 93, 19], [104, 99, 20], [62, 72, 24], [92, 72, 34], [126, 84, 34], [90, 40, 44], [140, 50, 44], [190, 34, 50], [160, 90, 22], [40, 50, 34]] },
  { z: -480, of: [[-89, 91, 25], [-112, 80, 26], [-72, 72, 24], [-140, 72, 34], [-100, 50, 44], [-150, 40, 44], [-50, 40, 34]] },
];

/** A sylph beside his ear, in the throne's own units: she has the small butterfly for wings, lifts one arm toward him and trails her long gown down the edge of the slab. */
const SYLPH: Flat = union(
  disc(12.1, 96.9, 1.5, 1.7), disc(13.4, 97.6, 1.2, 1.1), stroke([[12.4, 95.6], [12.8, 94]], 1.1),
  poly([[10.9, 94], [14.5, 93.8], [14.2, 91.4], [13.6, 89.4], [14.9, 86.6], [15.6, 82], [17.4, 74], [19.6, 66], [16.6, 63.4], [13.6, 65], [12.8, 72], [11.4, 80], [10.9, 86], [11.8, 89.4], [11, 91.6]]),
  stroke([[11.4, 93.4], [8.9, 95.2], [9.4, 99.2]], 1.15), stroke([[14.1, 93.2], [16.9, 91], [15.7, 87.2]], 1.15));
/** The folds of the gown, the girdle, the line of the hair. */
const PLEATS = union(stroke([[11.6, 89.2], [13.9, 89.1]], 0.4), stroke([[13.2, 87.4], [13.6, 80], [15.6, 70]], 0.4), stroke([[12.4, 84], [12.6, 77], [14, 69]], 0.35), stroke([[12.6, 98.2], [13.1, 96.4]], 0.4));

export default defineScene({
  loop: LOOP,
  build(k) {
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.2, 0xdcecf0], [0.05, 0xc6e4ee], [0.4, 0xa5d6ea], [0.75, 0x7fbdda], [1, 0x5c9ac2]] });
    k.light({ dir: [0.42, 0.62, 0.74], tones: [[0.42, 0.34, 0.5], [0.68, 0.6, 0.72], [1, 1, 1]], ink: 0.7, area: { r: 210, at: [0, 150, -20] }, fog: { color: 0xc6e2ee, near: 900, far: 2600, max: 0.5 } });
    k.world({ eye: [0, 172, 580], at: [0, 174, -10], fit: [232, 352], yaw: 38, pitch: [-8, 30] });

    const hill = (x: number, z: number) => FLOOR - 150 * smooth(-90, -330, z) - 40 * smooth(300, 900, Math.abs(x)) - 5 * smooth(60, 110, Math.abs(x)) * smooth(60, -20, z);
    k.land({ rect: [-1100, -560, 1100, 480], cell: 14, texel: 1.2, height: hill, color: (x, z) => {
      const n = noise(x / 90 + 7, z / 16 + 3), q = noise(x / 34 + 2, z / 9), b = z + 14 * Math.sin(x / 47) + 9 * Math.sin(x / 19 + 1), g = noise(x / 110 + 31, z / 52 + 5) - x / 420 - (z - 120) / 900;
      if (b < 60) return q > 0.64 ? 0x5f8a4a : n > 0.62 ? 0x9b4a35 : 0x86ac60;
      if (b < 78 && x > -30) return q > 0.6 ? 0xc97a42 : 0xdd8f4e;
      if (b < 90) return q > 0.62 ? 0x4f7a48 : 0x86ac60;
      return g > 0.6 ? (q > 0.66 ? 0x6b9450 : 0x93b86a) : g > 0.57 ? 0x5a8248 : g < 0.1 ? 0xdba455 : q > 0.7 ? 0xb9582f : 0xcc6b3e;
    } });

    BANKS.forEach(({ z, of }, n) => {
      const s = (760 - z) / 760, [x0, y0] = of[0], th = 12, f = (x: number, y: number, m = 0) => { let d = 1e9; for (const [a, b, q] of of) { const X = x + x0 - a, Y = y + y0 - b; d = Math.min(d, m && q < 30 ? Math.max(Math.hypot(X, Y), Math.hypot(X - m * q * 0.5, Y - m * q)) - q : Math.hypot(X, Y) - q); } return d; };
      const X = of.flatMap((q) => [q[0] - q[2], q[0] + q[2]]), Y = of.flatMap((q) => [q[1] - q[2], q[1] + q[2]]);
      k.pivot(`bank${n}`, { at: at(x0, y0, z) });
      k.clay(`cl${n}`, { parent: `bank${n}`, group: `cl${n}`, scale: s, res: 0.8, soft: 0.8, shadow: false, turn: -1, shade: 0 }, (c) => c.shape([Math.min(...X) - x0, Math.min(...Y) - y0, -th / 2, Math.max(...X) - x0, Math.max(...Y) - y0, th / 2], (x, y, w) => { const q = f(x, y) + 3, e = Math.abs(w) - th / 2 + 3; return (q > 0 && e > 0 ? Math.hypot(q, e) : Math.max(q, e)) - 3; }, (x, y) => (f(x, y, 0.22) > 0 ? 0xb9adb8 : 0xe2d9da)));
    });
    ([[2, 640, -10, -900, 2.4], [1, -640, -20, -900, 2.6], [0, -420, 240, -900, 1.8], [1, 420, -60, -720, 2.2], [2, -380, -60, -700, 2.2], [0, 760, 330, -1000, 2.4]] as const).forEach(([n, x, y, z, s], i) => { k.copy(`far${i}`, `cl${n}`, { at: [x, y, z], rot: [0, i & 1 ? 180 : 0, 0], scale: s, group: `far${i}` }); });
    const dark = [0x3a4a48, 0x2a3840, 0x202834, 0x181a28] as const;
    cypress(k, 'pineL', { at: at(-91, 34, -80), h: 64, w: 48, kind: 'pine', seed: 3, greens: dark });
    cypress(k, 'pineR', { at: at(98, 30, -80), h: 88, w: 46, kind: 'pine', seed: 4, greens: dark });
    cypress(k, 'pineS', { at: at(82, 30, -110), h: 44, w: 30, kind: 'pine', seed: 6, greens: dark });
    birds(k, 'birds', { at: at(76, 262, -80), n: 2, spread: [18, 8, 6], size: 17, heading: 70, color: 0x2f2a3c });

    swordThrone(k, 'throne', { at: [0, FLOOR, -24], scale: STONE, seat: 47, backW: 44, w: 16 });
    // Beside his head, before the small butterflies: the sylphs of the air. First the dark cut round each, then she herself, a little higher.
    k.clay('throne.sylphs', { parent: 'throne.floor', res: 3, soft: 0.5 }, (c) => c.mirror(() => {
      c.shape([7, 62, -17, 21, 101, -15.9], (x, y, z) => Math.max(SYLPH(x, y) - 0.55, -17 - z, z + 15.9), ROCK.grey.dark);
      carve(c, SYLPH, [7, 62, 21, 101], -17, -15.1, ROCK.grey, PLEATS);
    }));

    person(k, 'q', POSE, { ...PLACE, skin: SKINS, face: { mood: 'stern', gaze: true, brow: 0x35202a, lips: 0xa8503e }, hood: { color: RED, up: true }, hair: { style: 'none', color: 0x35202a },
      top: { color: RED, sleeves: 'tight', neck: 'high', paint: gather }, legs: { color: BLUE, shoe: 'none' }, hands: { R: 'fist', L: 'flat' }, apart: ['R', 'L'] });
    // The hand that rests: its back to us, four fingers over the knee, a ring on the third.
    k.clay('rest', { parent: 'q.handL', group: 'rest0', res: 2.4 }, (c) => { c.plate([[-5, 1.3, 3.2], [-2, 1.6, 3.2], [0.8, 1.6, 2.2]], SKINS, { n: 8, turn: 22.5 }); c.tube([[-0.2, -1.2, 2.4], [-0.8, -3.6, 4.2], [-1.4, -6.2, 4.6]], [1.2, 1.05, 0.8], SKINS); });
    [6.4, 7, 6.6, 5.4].forEach((l, i) => {
      const z = 2.45 - i * 1.65, w = 1 + 0.07 * (1.5 - i) * Math.sign(z), p = (d: number, x: number): V3 => [x, -4.2 - d, z * w * (1 + 0.03 * d)];
      k.clay(`rest.${i}`, { parent: 'q.handL', group: `rest${1 + (i & 1)}`, res: 2.6 }, (c) => { c.tube([p(-0.6, 0.2), p(l * 0.5, 0.7), p(l * 0.82, -0.3), p(l, -1.8)], [0.95, 0.95, 0.85, 0.65], SKINS); if (i === 2) c.tube([p(2.95, 0.67), p(3.2, 0.68)], [1.1, 1.1], 0xf0cf5a); });
    });
    crown(k, 'crown', { parent: 'q.skull', kind: 'kingSwords', group: 'crown', grow: 1.12 });
    // The hood lies round his neck in three folds.
    k.clay('cowl', { group: 'cowl', res: 1, turn: 0.1 }, (c) => {
      for (const [rx, rz, y, dip, r, col] of [[24, 23, 239, 3, 4.2, RED], [21, 21, 243.5, 3.6, 3.6, 0x8e2628], [18.5, 19, 248, 4.6, 3.8, 0xcf4234]] as const) c.tube(Array.from({ length: 17 }, (_, i): V3 => { const a = (i / 16) * 2 * Math.PI; return [-9 + rx * Math.sin(a), y - dip * Math.cos(a), -30 + rz * Math.cos(a)]; }), Array(17).fill(r), col);
    });

    k.clay('robe', { group: 'robe', res: 0.95, turn: 0.1 }, (c) => c.sheet(facet((u, v) => at(...robe(u, v)), 22, 27), 2.2, (u, v) => { const [x, y] = robe(u, v); return inked(x, y) ? LINE : HOLLOW(x, y) < 0 ? 0x84bdd6 : BLUE; }));
    // His cloak: over the sword arm, and on the other side thrown open on its red lining.
    k.clay('cloakR', { group: 'cloak', res: 0.9, turn: 0.15, wave: { from: [-50, 230, -20], along: [-20, -110, 0], amp: [3, 0, 2], cycles: 3, waves: 0.5 } }, (c) => c.sheet(patch([
      [[-22, 238, -10], [-36, 239, -20], [-44, 234, -34], [-30, 232, -52]], [[-31, 214, 0], [-47, 221, 4], [-60, 214, -28], [-36, 206, -56]], [[-40, 198, 8], [-57, 197, 16], [-68, 188, -24], [-40, 180, -58]], [[-52, 182, 12], [-66, 173, 14], [-74, 161, -22], [-44, 150, -58]], [[-66, 152, 6], [-73, 146, 6], [-78, 140, -20], [-50, 126, -56]], [[-67, 124, 4], [-71, 121, 4], [-74, 114, -20], [-52, 109, -54]]], 12, 10, 1.2), 2.2, (_u, _v, side) => (side < 0 ? 0x8a3a34 : MAUVE)));
    k.clay('cloakL', { group: 'cloak', res: 0.9, turn: 0.15, wave: { from: [30, 230, -20], along: [16, -190, 0], amp: [4, 0, 3], cycles: 3, waves: 0.6 } }, (c) => c.sheet(patch([
      [[4, 238, -8], [16, 241, -14], [26, 236, -34], [12, 234, -54]], [[14, 214, 2], [29, 219, 6], [41, 214, -26], [16, 206, -58]], [[25, 190, 10], [39, 191, 14], [51, 186, -24], [20, 178, -60]], [[37, 164, 12], [48, 161, 14], [57, 157, -20], [30, 146, -60]], [[46, 138, 8], [53, 134, 6], [58, 130, -20], [34, 116, -58]], [[49, 104, 4], [53, 102, 2], [55, 98, -20], [34, 84, -56]], [[47, 62, 2], [50, 60, 0], [53, 56, -20], [34, 50, -54]]], 12, 12, 1.2), 2.2, (u, _v, side) => (side > 0 ? 0xa83a2c : Math.abs(u - 0.2) < 0.012 ? 0x3a2836 : MAUVE)));
    k.clay('lining', { group: 'lining', res: 0.9, turn: 0.15, wave: { from: [30, 210, 0], along: [16, -170, 0], amp: [3, 0, 3], cycles: 3, waves: 0.6 } }, (c) => c.sheet(patch([
      [[11, 220, -6], [14, 219, -2], [16, 216, 0]], [[15, 190, -8], [21, 190, 0], [27, 188, 6]], [[18, 164, -8], [28, 163, 0], [39, 162, 8]], [[36, 138, -6], [42, 137, 0], [48, 136, 4]], [[41, 104, -6], [46, 103, 2], [51, 102, 2]], [[41, 64, 0], [46, 62, 10], [50, 60, 4]], [[43, 40, 16], [56, 38, 24], [70, 44, 6]]], 6, 14, 1.6), 2.2, (u, v) => (Math.abs(u - 0.5 - 0.1 * Math.sin(v * 9)) < 0.05 && v > 0.1 ? 0x8e2a26 : FLAME)));

    k.pivot('blade', { at: GRIP, rot: [0, 0, LEAN] });
    sword(k, 'sword', { parent: 'blade', kind: 'plain', size: 1.5, long: 92, steel: 0x8ccbe0, grip: 0x7fb2ca, shade: 0.45 });
    // A live one among the stone ones: drawn like the emblem, back to us, head up.
    k.pivot('guest', { at: [0, 0, 0] });
    k.clay('fly', { parent: 'guest', group: 'fly', res: 2, shadow: false }, (c) => { c.plate([[-6.4, 0.5, 0.5], [-2, 1, 1], [3, 1.1, 1.1], [4.6, 0.7, 0.7]], INKY, { n: 6 }); for (const s of [1, -1]) c.limb([0.3 * s, 4, 0.4], [2.6 * s, 8.6, 0.8], 0.34, 0.34, INKY); });
    for (const s of [1, -1] as const) {
      k.pivot(`wing${s}`, { parent: 'guest', at: [0.6 * s, 0, 0.3] });
      k.clay(`wing${s}.s`, { parent: `wing${s}`, group: 'fly', res: 2, shadow: false }, (c) => {
        const p = (g: P2[]): P2[] => g.map(([x, y]) => [x * s, y]);
        c.prism(p([[0, 0.4], [4.6, 0.6], [7.6, -1.6], [7.8, -4.8], [5.6, -7], [3, -5.8], [0, -1.6]]), 'z', -0.4, 0.2, (x, y) => (Math.hypot(Math.abs(x) - 5, y + 3.6) < 1.15 ? INKY : y < -5.9 ? 0x8d86ad : 0xf7f1ee));
        c.prism(p([[0, 0.2], [0, 1.4], [3, 5.8], [7, 8.8], [10.4, 9], [11.2, 6.6], [9.4, 3], [5, 0.2]]), 'z', 0, 0.6, (x, y) => (Math.abs(x) + y * 0.55 > 13.2 ? INKY : Math.hypot(Math.abs(x) - 6.4, y - 4.8) < 1 ? INKY : 0xf7f1ee));
      });
    }
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // The sword: gives under the guest, comes up true, stands, leans again.
    const [lean] = keys(t, [[0, LEAN], [0.33, LEAN], [0.352, LEAN + 3.4], [0.375, LEAN + 2], [0.5, LEAN + 2.4], [0.6, 0], [0.78, 0], [0.8, -0.8], [0.93, LEAN]]);
    const gaze = t > 0.37 && t < 0.62 ? -1 : 0;
    r.show('q.handL.s', false); idle(r, 'q', t, { calm: 0.25, blinks: [0.12, 0.62, 0.9], gaze });
    strike(r, 'q', POSE, blend(POSE, TRUE, 1 - lean / LEAN));
    r.turn('q.head', 0, gaze ? -3 * bump(t, 0.38, 0.62) : 0, 0); r.turn('blade', 0, 0, lean - LEAN);
    // The guest: it sits on the blade a hand below the point, wings out to either side.
    const d = up(lean), come = smooth(0.1, 0.335, t), go = clamp((t - 0.785) / 0.17), away = 1 - come, here = t > 0.1 && t < 0.95, air = Math.max(away, go);
    for (const n of ['fly', 'wing1.s', 'wing-1.s']) r.show(n, here);
    r.move('guest', GRIP[0] + d[0] * SEAT + 175 * away ** 1.2 - 120 * go ** 1.4, GRIP[1] + d[1] * SEAT - 46 * away * come + 30 * Math.sin(away * 7) * away + 90 * go + 14 * Math.sin(go * 11) * go, GRIP[2] + 5 + 30 * Math.sin(away * 3) + 20 * go);
    const f = Math.round(t * DRAWINGS), beat = air > 0.002 ? [12, 68, 44][f % 3] : 20 + 26 * (0.5 - 0.5 * Math.cos(t * Math.PI * 2 * 7));
    r.turn('guest', 0, 0, lean + 40 * Math.sin(away * 5) * away + 40 * go); r.turn('wing1', 0, -beat, 0); r.turn('wing-1', 0, beat, 0);

    flapBirds(r, 'birds', t, { n: 2, beats: 24, drift: 6 });
    sway(r, 'pineL', time, { amp: 1.4, cycles: 3 }); sway(r, 'pineR', time, { amp: 1, cycles: 3 }); sway(r, 'pineS', time, { amp: 1.8, cycles: 4 });
    BANKS.forEach((_, i) => { r.move(`bank${i}`, [7, -5, 5][i] * wave(time, 1, i * 0.21), 3 * wave(time, 1, 0.1 + i * 0.3), 0); });
    r.camera(3 * wave(time, 1), 2 * wave(time, 1, 0.25), -12 * bump(t, 0.4, 0.8));
  },
  audio: { root: 'D3', scale: 'dorian', space: 0.4, layers: [{ type: 'wind', gain: 0.3 }, { type: 'drone', gain: 0.18 }, { type: 'cloth', gain: 0.07 }], events: [{ type: 'swordRing', gain: 0.045, at: 0.318 }, { type: 'swordRing', gain: 0.12, at: 0.578 }] },
});
