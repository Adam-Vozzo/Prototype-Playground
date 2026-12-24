/**
 * Five of Swords. He has won, and it is not a pretty sight: two swords on his shoulder, a third under his hand,
 * two in the dirt, and a smirk over his shoulder at the backs of the men he beat. He lifts the sword and drives it
 * into the ground; by the water they flinch. One wind moves everything the same way: Smith's torn clouds, his red
 * hair, his green jerkin, the cloak of the beaten man, the sea.
 */
import { facet, poly, type P2, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { idle, lay, level, look, person, reach, SKIN, strike, type Place, type Pose } from '../../models/people';
import { sword } from '../../models/regalia';

const LOOP = 14, DRAWINGS = 168, FLOOR = 8, SEA = -6, QUAY = -356;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z);
/** The point of the ground that lies there on the card. */
const ground = (x: number, y: number): V3 => { const s = (183 - y) / (183 - FLOOR); return [x / s, FLOOR, 760 - 760 / s]; };
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- Smith's clouds, as they lie on the card; their ends, out of the picture, are mine
const CLOUDS: readonly (readonly P2[])[] = [
  [[-150, 262], [-104, 295], [-84, 308], [-72, 314], [-79, 301], [-62, 309], [-49, 318], [-56, 320], [-51, 329], [-41, 336], [-31, 332], [-28, 326], [-33, 320], [-18, 328], [-3, 338], [-9, 336], [2, 343], [8, 341], [28, 355], [51, 365], [41, 352], [38, 343], [41, 338], [31, 328], [46, 335], [60, 345], [77, 350], [73, 343], [86, 349], [97, 350], [110, 357], [128, 364], [122, 356], [150, 370], [182, 389], [156, 363], [128, 350], [104, 338], [84, 328], [69, 317], [57, 310], [44, 301], [31, 288], [48, 295], [41, 287], [25, 276], [20, 275], [8, 267], [16, 278], [0, 266], [-10, 258], [-21, 250], [-13, 262], [-1, 270], [-13, 269], [3, 285], [-24, 274], [-25, 278], [-51, 267], [-39, 284], [-54, 281], [-64, 276], [-74, 264], [-86, 248], [-79, 250], [-83, 238], [-94, 227], [-104, 215], [-128, 198], [-150, 187], [-178, 166], [-156, 194], [-171, 201], [-144, 224], [-168, 236]],
  [[-130, 176], [-104, 183], [-86, 193], [-75, 198], [-63, 203], [-65, 199], [-50, 211], [-40, 217], [-29, 218], [-34, 207], [-22, 215], [-10, 223], [-14, 211], [-4, 218], [5, 224], [-2, 212], [0, 209], [-14, 201], [-30, 191], [-46, 180], [-36, 182], [-46, 173], [-59, 167], [-61, 173], [-73, 168], [-67, 180], [-77, 178], [-90, 171], [-104, 160], [-126, 148], [-120, 156], [-150, 139], [-186, 116], [-164, 139], [-172, 142], [-146, 160], [-162, 166]],
  [[-128, 118], [-104, 126], [-90, 134], [-93, 129], [-76, 136], [-60, 134], [-48, 145], [-34, 151], [-41, 142], [-28, 149], [-14, 158], [2, 167], [22, 178], [48, 192], [30, 174], [36, 173], [12, 156], [0, 142], [-16, 130], [-28, 123], [-23, 132], [-35, 127], [-46, 122], [-41, 128], [-54, 121], [-72, 112], [-66, 120], [-92, 112], [-116, 101], [-150, 88], [-130, 104], [-146, 106]],
  [[74, 225], [86, 231], [97, 232], [100, 229], [92, 219], [104, 224], [126, 232], [120, 225], [150, 240], [196, 264], [160, 257], [166, 264], [136, 260], [104, 251], [95, 244], [87, 240], [91, 238]],
];
/** Belts of them. A belt repeats every `run` and goes `laps` of that in a loop, so it closes. The third is for tall screens. */
const BELTS = [{ of: [0, 3], z: -1240, up: 0, run: 480, laps: 2, n: [-4, 2] }, { of: [1, 2], z: -1200, up: 0, run: 310, laps: 3, n: [-5, 4] }, { of: [1, 3], z: -1280, up: 215, run: 400, laps: 1, n: [-3, 2] }] as const;

// ---- the victor
const S = 2.28, PLACE: Place = { at: [45, 4.5, 0], rot: [0, -8, 0], scale: S };
const foot = (p: Pose, s: 'L' | 'R', x: number, z: number, turn: number): Pose => { const q = reach(p, PLACE, `foot${s}`, [x, FLOOR + 5.4 * S, z], { bend: s === 'L' ? [0.5, 0.1, 1] : [-0.5, 0.1, 1] }); return { ...q, [`foot${s}`]: level('v', q, PLACE, `shin${s}`, [0, 0, 0], [0, turn, 0]).rot }; };
/** The sword under his hand: top of the pommel, point. */
const TOP = at(-11, 153, 26), POINT: V3 = [28, FLOOR, 70], STAFF: V3 = [TOP[0] - POINT[0], TOP[1] - POINT[1], TOP[2] - POINT[2]], STAFF_L = Math.hypot(...STAFF);
const onStaff = (d: number): V3 => [0, 1, 2].map((i) => TOP[i] - (STAFF[i] / STAFF_L) * d) as unknown as V3;
const GRIP = onStaff(19.5), SHOULDERED: V3 = [0.19, 0.965, -0.17], HOLD = at(48, 149, 34);
const hold = (p: Pose, lift: number): Pose => reach(p, PLACE, 'handR', [GRIP[0], GRIP[1] + lift, GRIP[2]], { bend: [-1, -0.25, -0.2], grip: STAFF });
let POSE: Pose = { body: [-1, -10, 5], head: [3, -60, -3] };
POSE = foot(foot(POSE, 'R', 9, 4, -88), 'L', 74, 12, 44);
POSE = reach(POSE, PLACE, 'handL', HOLD, { bend: [1, -0.5, 0.15], grip: SHOULDERED });
const LEGS = POSE;
POSE = hold(LEGS, 0);

const GREEN = 0x71953f, MOSS = 0x3f5a30, DEEP = 0x2c4227, RED = 0xd23c28, WINE = 0x7f1f2a, BOOT = 0xbb7c3e, STEEL = 0x82bfd8, CREASE = 0x6e3f28, HAIR = 0xd4622a;
/** The beaten. */
const P1: Place = { at: ground(-73, 41), rot: [0, 186, 0], scale: 1.04 }, P2_: Place = { at: ground(-31, 55), rot: [0, 124, 0], scale: 0.7 };
const BOWED: Pose = { body: [20, 0, 0], head: [42, 0, 5], armL: [-26, 0, 9], foreL: [-52, 0, 0], armR: [-20, 0, -8], foreR: [-40, 0, 0], legL: [-10, 0, 2], legR: [8, 0, -2], shinR: [16, 0, 0], footL: [2, 14, 0], footR: [-18, -24, 0] };
let WEEP: Pose = { body: [19, 0, 0], head: [34, 0, 0], legL: [0, 0, 2], legR: [2, 0, -2], footL: [0, 14, 0], footR: [0, -14, 0] };
WEEP = { ...WEEP, armL: [-64, 0, -14], foreL: [-96, 0, 0], armR: [-64, 0, 14], foreR: [-96, 0, 0] };

/**
 * One of them goes: three slow steps to the water. There he stops. Then he turns, comes back to the sword he lost,
 * does not dare to touch it, and turns away again. Each foot: [time, steps from where he began, turned by].
 */
const AWAY: V3 = [Math.sin((P1.rot![1] * Math.PI) / 180), 0, Math.cos((P1.rot![1] * Math.PI) / 180)], STEP = 27;
const FEET = {
  L: [[0, 0, 0], [0.03, 0, 0], [0.075, 1, 0], [0.145, 1, 0], [0.19, 2, 0], [0.56, 2, 0], [0.585, 2, 90], [0.62, 2, 90], [0.645, 2, 180], [0.68, 2, 180], [0.72, 1, 180], [0.785, 1, 180], [0.825, 0, 180], [0.876, 0, 180], [0.9, 0, 270], [0.924, 0, 270], [0.948, 0, 360], [1, 0, 360]],
  R: [[0, 0, 0], [0.09, 0, 0], [0.135, 2, 0], [0.59, 2, 0], [0.615, 2, 90], [0.65, 2, 90], [0.675, 2, 180], [0.735, 2, 180], [0.775, 0, 180], [0.9, 0, 180], [0.924, 0, 270], [0.948, 0, 270], [0.97, 0, 360], [1, 0, 360]],
} as const;
const footAt = (s: 'L' | 'R', t: number): { go: number; yaw: number; up: number } => {
  const F = FEET[s]; let i = F.length - 2; while (i > 0 && F[i][0] > t) i--;
  const a = F[i], b = F[i + 1], f = smooth(a[0], b[0], t);
  return { go: a[1] + (b[1] - a[1]) * f, yaw: a[2] + (b[2] - a[2]) * f, up: a[1] === b[1] && a[2] === b[2] ? 0 : Math.sin(Math.PI * f) };
};
/** Where he is and how his legs stand. */
const walking = (t: number): { pose: Pose; move: V3; yaw: number } => {
  const l = footAt('L', t), g = footAt('R', t), go = (l.go + g.go) / 2, yaw = (l.yaw + g.yaw) / 2, spread = Math.abs(l.go - g.go) * STEP, move: V3 = [AWAY[0] * go * STEP, -1.6 - spread ** 2 / 400, AWAY[2] * go * STEP];
  const place: Place = { at: [P1.at![0] + move[0], P1.at![1] + move[1], P1.at![2] + move[2]], rot: [0, P1.rot![1] + yaw, 0], scale: P1.scale };
  let pose: Pose = BOWED;
  for (const [s, o, side] of [['L', l, 1], ['R', g, -1]] as const) {
    const y = ((P1.rot![1] + o.yaw) * Math.PI) / 180, w = 6.4 * side, p: V3 = [P1.at![0] + AWAY[0] * o.go * STEP + Math.cos(y) * w, FLOOR + 5.4 * P1.scale! + 4.5 * o.up, P1.at![2] + AWAY[2] * o.go * STEP - Math.sin(y) * w];
    pose = reach(pose, place, `foot${s}`, p, { bend: [Math.sin(y) + Math.cos(y) * 0.12 * side, 0.2, Math.cos(y) - Math.sin(y) * 0.12 * side] });
    pose = { ...pose, [`foot${s}`]: level('a', pose, place, `shin${s}`, [0, 0, 0], [o.up * 12, P1.rot![1] + o.yaw + 10 * side, 0]).rot };
  }
  return { pose, move, yaw };
};

export default defineScene({
  loop: LOOP,
  build(k) {
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.2, 0xc4e2ea], [0.06, 0xb4dbe8], [0.4, 0x9fcfe2], [0.75, 0x7fb6d2], [1, 0x5f98bd]] });
    k.light({ dir: [-0.55, 0.7, 0.6], tones: [[0.40, 0.32, 0.46], [0.66, 0.58, 0.68], [1, 1, 1]], ink: 0.6, area: { r: 230, at: [0, 110, -60] }, fog: { color: 0xb4dbe8, near: 1100, far: 3600, max: 0.4 } });
    k.world({ eye: [-10, 198, 590], at: [0, 180, 0], fit: [236, 366], yaw: 38, pitch: [-8, 28] });

    // The quay: bare pale ground, scoured by the wind, and its edge.
    k.land({ rect: [-1100, QUAY, 1100, 560], cell: 24, texel: 1.2, height: () => FLOOR, color: (x, z) => {
      if (Math.abs(z - QUAY - 1.4) < 1.6 || Math.abs(z - QUAY - 17) < 1.7) return 0x4a3a44;
      if (z < QUAY + 16) return 0xcdb9b1;
      const u = noise(x / 150 + 3, z / 13), q = noise(x / 52 + 8, z / 6);
      return u > 0.7 && q > 0.52 ? 0x8d7678 : noise(x / 190, z / 46) > 0.56 ? 0xad9995 : 0xbda9a2;
    } });
    k.clay('edge', { at: [0, FLOOR - 9, QUAY - 1], res: 0.25 }, (c) => c.box(0, 0, 0, 2200, 18, 4, 0, 0x7d6a70));
    k.water({ y: SEA, rect: [-3600, -1140, 3600, QUAY], colors: [0x55a5c4, 0x6db6d0, 0x1f4058], scale: 5, flow: [2.4, 0], shine: 0.75, swell: 1.6 });
    // The far shore, nearly black, with one patch of snow.
    k.land({ rect: [-3600, -1420, 3600, -1130], cell: 18, texel: 3, shade: 0.5, height: (x, z) => SEA - 6 + (12 + 44 * smooth(-60, -420, x) * noise(x / 160 + 4) + 26 * noise(x / 110 + 9) ** 2 * (1 + smooth(300, 900, x)) + 7 * noise(x / 40)) * smooth(-1130, -1170, z) - 70 * smooth(-1250, -1420, z), color: (x, z) => (x > -112 && x < -52 && noise(x / 30, z / 12) > 0.36 ? 0xd9ccd0 : noise(x / 90, z / 24) > 0.58 ? 0x5a5368 : 0x423c52) });

    // The sky.
    BELTS.forEach((b, j) => {
      const s = (760 - b.z) / 760;
      k.pivot(`belt${j}`, { at: [0, 183 + b.up * s, b.z] });
      b.of.forEach((n, q) => {
        const line = CLOUDS[n].map(([x, y]) => [x, y - 183] as P2), f = poly(line), first = `c${n}`;
        for (let i = b.n[0]; i <= b.n[1]; i++) {
          const name = i === b.n[0] && j < 2 ? first : `${first}.${j}.${i}`, o = { parent: `belt${j}`, group: `cl${j}${q}${i + 9}`, at: [i * b.run * s, 0, -q * 24] as V3, scale: s };
          if (name !== first) k.copy(name, first, o);
          // Smith's few white scratches along the wind; shade under the lower edges.
          else k.clay(name, { ...o, res: 0.5, soft: 0.7, back: false, shadow: false, turn: -1, ink: 'soft' }, (c) => c.prism(line, 'z', -3, 3, (x, y) => {
            const u = y - 0.46 * x, r = Math.floor(u / 4.6), a = (hash(r, n) - 0.5) * 150, l = 16 + 34 * hash(r, n, 3), mid = (x - (line[0][0] + line[Math.floor(line.length / 2)][0]) / 2) - a;
            if (f(x + 1.5, y - 8) > 0) return 0x9a868b;
            if (hash(r, n, 6) > 0.35 && Math.abs(u / 4.6 - r - 0.5) < 0.2 && Math.abs(mid) < l && f(x, y) < -5) return 0xc9bcb6;
            return f(x - 2, y + 5) > 0 ? 0xcab8b1 : 0xb7a49f;
          }));
        }
      });
    });

    // The two in the dirt.
    const steel = { kind: 'plain', steel: STEEL, grip: 0x5f93ad } as const;
    ([[-92, 34, -14, -10, 1.66, 100, 24], [-41, 32.5, 122, 49.5, 1.5, 128, -26]] as const).forEach(([x0, y0, x1, y1, size, long, roll], i) => {
      const a = ground(x0, y0), b = ground(x1, y1), d: V3 = [b[0] - a[0], -4, b[2] - a[2]], l = Math.hypot(...d);
      sword(k, `lost${i}`, { ...steel, size, long, at: [a[0] + (d[0] / l) * 15, FLOOR + 7, a[2] + (d[2] / l) * 15], rot: lay(d, [Math.sin(roll / 57.3), 0.62, 0.9]), shade: 0.6 });
    });

    // The victor.
    person(k, 'v', POSE, { ...PLACE, skin: SKIN.fair, face: { mood: 'glad', gaze: true, brow: 0x7a3420 }, hair: { style: 'none', color: HAIR },
      top: { color: GREEN, sleeve: RED, sleeves: 'tight', cuff: WINE, neck: 'none', paint: (x, y, z) => ((y > 32 ? z > 0 : z > 3) && y > 28 && Math.abs(x) < (y - 28) * 0.55 ? SKIN.fair : z > 3 && y > 11 && Math.abs(x) < 1 + Math.max(0, y - 26) * 0.55 ? RED : z > 3 && y > 11 && Math.abs(Math.abs(x) - 3.4) < 0.8 && (((y % 3.2) + 3.2) % 3.2) < 1.2 ? 0x2e3a28 : GREEN) },
      legs: { color: RED, shoe: 'boot', shoeColor: BOOT }, hands: { L: 'fist', R: 'fist' }, apart: ['L', 'R'] });
    // The neck carried on up into the skull, and the underside of the jaw sloping back into it: it meets jaw and nape however he turns his head.
    k.clay('v.nape', { parent: 'v.body', group: 'v', res: 2.6, soft: 0.6 }, (c) => c.plate([[29, 4.2, 4, 0, -0.8], [35, 3.6, 3.7, 0, -0.5], [39, 3.4, 3.8, 0, -0.3], [43, 3.2, 3.6, 0, -0.3]], SKIN.fair, { n: 10 }));
    k.clay('v.throat', { parent: 'v.skull', group: 'v', res: 3, soft: 0.8 }, (c) => c.prism([[4.4, 0.4], [1.6, -2.4], [-1.4, -4], [-3.8, -2.6], [-5.6, 5], [0, 6]], 'x', -2.9, 2.9, SKIN.fair));
    k.clay('neck', { parent: 'v.body', group: 'v', res: 2.2, turn: 0.2 }, (c) => c.sheet(facet((u, v) => { const a = (0.05 + u * 0.9) * Math.PI * 2, w = [0, 0.8, 1.1][v * 2]; return [Math.sin(a) * (5 + w * 3.2), [36.6, 35, 31.4][v * 2] - 2.4 * Math.max(0, Math.cos(a)) ** 2, -0.8 + Math.cos(a) * (5 + w * 3.4)]; }, 12, 2), 0.9, RED));
    // Cap sleeves cut into points.
    for (const s of ['L', 'R'] as const) k.clay(`cap${s}`, { parent: `v.arm${s}`, group: 'v', res: 1.9, turn: 0.2 }, (c) => c.sheet(facet((u, v) => { const i = Math.round(u * 26) % 26, a = (i / 26) * 6.2832, r = [2.6, 6.3, 7.3][v * 2]; return [Math.sin(a) * r, [3.6, -1, (i % 2 ? -9.4 : -6.6) - 3 * hash(i, 7)][v * 2], Math.cos(a) * r]; }, 26, 2), 1.1, (_u, v, side) => (side > 0 || v > 0.94 ? DEEP : GREEN)));
    // Shirt sleeves, full, and gathered at the wrist.
    const crumple = (x: number, y: number, z: number) => (noise((Math.atan2(x, z) * 5 + y * 0.16) / 0.95, y / 8 + 3) > 0.76 ? 0x9c2a26 : RED);
    for (const s of ['L', 'R'] as const) {
      k.clay(`full${s}`, { parent: `v.arm${s}`, group: 'v', res: 1.7 }, (c) => c.plate([[-21, 5.4, 5.8], [-17, 6.6, 7], [-9, 5.8, 6.2], [-4, 4.4, 4.8]], crumple, { n: 9 }));
      k.clay(`gather${s}`, { parent: `v.fore${s}`, group: 'v', res: 1.7 }, (c) => c.plate([[-16.4, 2.8, 3], [-14, 4.6, 5], [-6, 6.4, 6.8], [1, 6.2, 6.6], [4, 4, 4.4]], crumple, { n: 9 }));
    }
    // The skirt of the jerkin, belted, and all of it blown to his left.
    k.clay('belt', { parent: 'v.hips', group: 'v', res: 1.8 }, (c) => c.plate([[3.4, 9.2, 7.4], [6.4, 9, 7.3]], 0x5b3a2a, { n: 10 }));
    k.clay('jerkin', { parent: 'v.hips', group: 'v', res: 1.5, turn: 0.3, wave: { from: [0, 2, 0], along: [0, -32, 0], amp: [3, 0.6, 1.8], cycles: 7, waves: 0.8 } }, (c) => c.sheet(facet((u, v) => {
      const i = Math.round(u * 28) % 28, a = (i / 28) * 6.2832, out = i & 1 ? 1 : -1, lee = Math.max(0, Math.sin(a + 0.25)), f = 1 + out * (0.03 + 0.11 * v) * (0.75 + 0.45 * Math.sin(i * 2.3)), puff = Math.sin(Math.min(1, v * 1.15) * 2.4), over = 6.5 * v * v * Math.max(0, Math.cos(a - 0.6)) ** 3, hug = 8 * Math.min(v, 0.75) * Math.max(0, Math.cos(a + 1.15)) ** 2;
      return [Math.sin(a) * (8.8 + 6.2 * puff) * f + 4 * v * v + lee * (7 * v + 5 * v * v) + over * 0.3 - hug * 0.9, 5.4 - (32.5 - 5 * lee * v) * v - (i % 3 ? 0 : 1.2 * v), Math.cos(a) * (7.2 + 4.6 * puff) * f + over + hug * 0.45];
    }, 28, 5), 1.2, (u, v, side) => { const w = u * 14 + 0.6 * v, q = w - Math.floor(w); return side > 0 || (Math.abs(q - 0.5) < 0.085 * Math.min(1, v * 7) && v > 0.03 + 0.24 * hash(Math.floor(w), 3) && v < 0.7 + 0.26 * hash(Math.floor(w), 5)) ? DEEP : v > 0.965 || (Math.abs(q - 0.06) < 0.05 && v > 0.52 && v < 0.98) ? MOSS : GREEN; }));
    for (const s of ['L', 'R'] as const) k.clay(`fold${s}`, { parent: `v.shin${s}`, group: 'v', res: 1.8 }, (c) => c.plate([[-13.6, 5.6, 6, 0, -0.6], [-9.4, 5.2, 5.6, 0, -0.6]], (_x, y) => (y < -13 ? 0x7c4a2c : 0xcf9250), { n: 9 }));
    for (const s of ['L', 'R'] as const) {
      // Two folds over the instep, one behind the heel; a sole; the toe worn dark.
      k.clay(`crease${s}`, { parent: `v.shin${s}`, group: 'v', res: 2.2, ink: false, shadow: false }, (c) => { for (const [y, a, b, w] of [[-20.5, -75, 60, 0.62], [-23.4, -50, 85, 0.7], [-17.6, 20, 105, 0.5]] as const) c.tube(Array.from({ length: 7 }, (_, i): V3 => { const f = i / 6, q = ((a + (b - a) * f) * Math.PI) / 180, t = (y + 28) / 11; return [Math.sin(q) * (3.1 + 0.95 * t), y - 1.5 * Math.sin(f * Math.PI), Math.cos(q) * (3.5 + 0.95 * t) - 0.45 * t]; }), [0.15, w, 0.15], CREASE, 0.4); });
      k.clay(`sole${s}`, { parent: `v.foot${s}`, group: 'v', res: 2 }, (c) => c.prism([[-3.4, -4.4], [3.4, -4.4], [3.9, 2], [3.7, 7], [1.7, 15.9], [-1.7, 15.9], [-3.7, 7], [-3.9, 2]], 'y', -5.7, -4.75, 0x4a2c28));
      k.clay(`toe${s}`, { parent: `v.foot${s}`, group: 'v', res: 2 }, (c) => c.profile([[8.6, -4.9], [9.2, -2.3], [12, -3.3], [15.3, -4.1], [15.8, -5]], (x, z) => Math.abs(x) - 3.55 + Math.max(0, z - 4) * 0.2, 0x8a5230));
    }
    // Red hair, straight back from the brow.
    k.clay('hair', { parent: 'v.skull', group: 'v', res: 2.2, soft: 0.5, turn: 0.15, wave: { from: [0, 14, 2], along: [0, 2, -16], amp: [0.5, 1.4, 0], cycles: 14, waves: 0.8 } }, (c) => {
      c.ball(0, 11.6, -2.2, [6.1, 6.2, 6.8], 0xa8421f);
      // Rows of locks from the brow to the nape: each lies along the skull, then its tip lifts off into the wind.
      for (let i = 0; i < 54; i++) {
        const row = i % 6, a = ((Math.floor(i / 6) + 0.5 * (row & 1)) / 9 - 0.47) * (2.5 + row * 0.12), b = -1.16 + row * 0.56 + 0.5 * Math.abs(a) ** 2 * 0.3 * (row < 2 ? 1 : 0), l = 5.4 + 3 * hash(i, 2), n: V3 = [Math.sin(a), Math.cos(a) * Math.cos(b), -Math.sin(b) * Math.cos(a) ** 0.6], back: V3 = [Math.sin(a) * 0.12, -Math.sin(b) * Math.cos(a) * 0.75, -Math.max(0.25, Math.cos(b))];
        const root: V3 = [n[0] * 6, 11.4 + n[1] * 5.9, -2.2 + n[2] * 6.6], lift = 0.22 + 0.34 * hash(i, 5), on = (d: number, e: number): V3 => [root[0] + back[0] * d + n[0] * e, root[1] + back[1] * d + n[1] * e, root[2] + back[2] * d + n[2] * e];
        c.tube([on(-1.5, -0.6), on(l * 0.45, 0.7), on(l, lift * l)], [row ? 1.2 : 1.7, row ? 1.3 : 1.6, 0.15], [HAIR, 0xc4501f, 0x7c2a1e, 0xf09446, HAIR][i % 5], 0.6);
      }
    });
    // The smirk.
    k.clay('smirk', { parent: 'v.skull', group: 'v', res: 3.2 }, (c) => c.tube([[0.2, 4.1, 7.2], [1.8, 4.1, 6.8], [3.3, 4.9, 5.7], [4.0, 6.3, 4.7]], [0.35, 0.5, 0.45, 0.2], 0x74342c).tube([[4.7, 7, 4.2], [5, 5.6, 3.6], [4.6, 4.4, 3.4]], [0.2, 0.4, 0.2], 0xb8705c).tube([[1.2, 8.7, 6.8], [2.8, 9.15, 6.3], [4.5, 8.8, 5.1]], [0.4, 0.62, 0.35], 0xd49a80));

    // His three.
    k.pivot('staff', { at: POINT, rot: lay([-STAFF[0], -STAFF[1], -STAFF[2]], [0.1, 0, 1]), group: 'staff' });
    sword(k, 'staff.s', { ...steel, parent: 'staff', at: [0, -STAFF_L + 9.26 * 1.7, 0], size: 1.7, long: STAFF_L / 1.7 - 18.3, shade: 0.5 });
    for (const [i, [x, y, z, lean]] of ([[43.5, 157, 29, 0], [46, 150.5, 36, 2.2]] as const).entries()) {
      const up: V3 = [SHOULDERED[0] + 0.04 * i, SHOULDERED[1], SHOULDERED[2] + 0.02 * lean];
      const name = `win${i}`, node = { at: at(x, y, z), rot: lay(up, [0.12, 0, 1]), group: name, shade: 0.5 };
      if (i) k.copy(name, 'win0', node); else sword(k, name, { ...steel, ...node, size: 1.45, long: 94 });
    }

    // The beaten. One trails his cloak; the other hides his face.
    person(k, 'a', BOWED, { ...P1, skin: SKIN.warm, hair: { style: 'locks', color: 0x2c2230, light: 0x4a3a44, len: 1.1 }, top: { color: 0xe2b548, sleeves: 'wide', drop: 0.1, sleeve: 0x7a9a4a, neck: 'round', belt: 0x4a2c28 }, skirt: { color: 0xd89a3c, len: 33, pleats: 10, flare: 1.2, hem: [-3, 0] }, legs: { color: 0xd89a3c, shoe: 'boot', shoeColor: 0xa86a38 }, hands: { L: 'fist', R: 'fist' } });
    k.clay('trail', { parent: 'a.body', group: 'trail', res: 1.4, turn: 0.2, wave: { from: [-8, 26, -6], along: [-8, -52, 0], amp: [3.4, 0, 2.6], cycles: 7, waves: 0.9 } }, (c) => c.sheet(facet((u, v) => {
      const i = Math.round(u * 8), e = i / 8;
      return [-4 - 9.5 * e - 7 * v * v - 3 * v * e + (i & 1 ? 0.8 : -0.8), 35 - 5.5 * e * e - (v * (58 - 15 * e)), -7.4 - 3 * Math.sin(e * 2.6) * (1 - v * 0.4) + (i & 1 ? 1.5 : -1.5) * (0.4 + v)];
    }, 8, 5), 1.2, (u, v, side) => (side > 0 ? 0x7a2a28 : Math.abs(((u * 8) % 2) - 1) > 0.8 && v > 0.08 + 0.3 * hash(Math.round(u * 4), 2) && v < 0.7 + 0.3 * hash(Math.round(u * 4), 3) ? 0xa63e2c : 0xd8623c)));
    person(k, 'b', WEEP, { ...P2_, skin: SKIN.fair, hair: { style: 'short', color: 0x231d2a }, top: { color: 0xe3cc74, sleeves: 'tight', neck: 'round' }, skirt: { color: 0xe3cc74, len: 36, pleats: 9, hem: [-3, 0] }, cloak: { color: 0x3a3244, lining: 0x5c4a62, len: 70, open: 200, pleats: 9, hem: [3, 7] }, legs: { color: 0x3a3244, shoe: 'shoe', shoeColor: 0x5a4438 }, hands: { L: 'palm', R: 'palm' } });

    // What the wind carries off the ground.
    k.particles({ count: 16, colors: [0xd8c8c0], center: [0, FLOOR + 5, -210], box: [1300, 8, 200], velocity: [420, 0, 0], size: 1.2, stretch: 6, sway: 4 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // He gloats. The sword goes up, and into the ground; they flinch; he laughs down his nose, and looks round for our applause.
    const [lift, jolt, up, us] = keys(t, [[0, 0, 0, 0, 0], [0.24, 0, 0, 0, 0], [0.3, 1, 0, 0, 0], [0.335, 1, 0, 0, 0], [0.348, 0, 1, 0, 0], [0.38, 0, 0, 0, 0], [0.42, 0, 0, 1, 0], [0.58, 0, 0, 1, 0], [0.63, 0, 0, 0.4, 1], [0.8, 0, 0, 0.4, 1], [0.87, 0, 0, 0, 0]]);
    const ha = smooth(0.42, 0.44, t) * smooth(0.58, 0.55, t) * Math.abs(Math.sin(t * LOOP * 9)), gust = 0.6 * wave(t, 3) + 0.4 * wave(t, 7, 0.3);
    const L = 11 * lift;
    idle(r, 'v', t, { calm: 0.3, blinks: [0.16, 0.61, 0.9] });
    strike(r, 'v', POSE, hold(LEGS, L));
    r.move('staff', 0, L, 0); r.turn('staff', 0, 0, -1.5 * lift);
    r.turn('v.head', -5 * up - 2 * ha + 2.5 * jolt, 46 * us, -1.5 * up);
    look(r, 'v', us > 0.5 ? 1 : 0, [0.16, 0.61, 0.9].some((b) => Math.abs(t - b) < 0.008));

    // By the water.
    const start = smooth(0.348, 0.362, t) * smooth(0.47, 0.4, t);
    const go = walking(t), [stoop, look2, hand] = keys(t, [[0, 0, 0, 0], [0.54, 0, 0, 0], [0.58, -5, 34, 0], [0.68, 0, 0, 0], [0.82, 4, 0, 0], [0.845, 13, 0, 1], [0.86, 13, 0, 1], [0.88, 0, -20, 0], [0.93, 0, 0, 0]]);
    strike(r, 'a', BOWED, go.pose); r.move('a', go.move[0], go.move[1] - 2.4 * start, go.move[2]); r.turn('a', 0, go.yaw, 0);
    r.turn('a.body', 9 * start + stoop + 1.5 * wave(t, 3), 2 * wave(t, 2), 1.4 * gust); r.turn('a.head', 8 * start + 2 * wave(t, 3, 0.1), 5 * wave(t, 1, 0.2) + look2, 0); r.turn('a.armR', -26 * hand, 0, 0); r.turn('a.foreR', 24 * hand, 0, 0);
    r.turn('b.body', 8 * start + 1.3 * wave(t, 21) + 2 * wave(t, 2), 0, 1.2 * gust); r.turn('b.head', 6 * start + 1.5 * wave(t, 21, 0.2), 0, 0); r.move('b', 0, -1.6 * start, 0);

    // The sky runs.
    BELTS.forEach((b, j) => r.move(`belt${j}`, ((760 - b.z) / 760) * b.run * ((b.laps * t) % 1), 0, 0));
    r.camera(4 * wave(time, 1), 2 * wave(time, 1, 0.3), -6 * us);
  },
  audio: { root: 'E3', scale: 'phrygian', space: 0.4, layers: [{ type: 'gale', gain: 0.34 }, { type: 'sea', gain: 0.16 }, { type: 'cloth', gain: 0.14 }, { type: 'drone', gain: 0.12, tone: 0.3 }], events: [{ type: 'swordRing', gain: 0.14, at: 0.247 }, { type: 'thud', gain: 0.34, at: 0.35 }, { type: 'hammer', gain: 0.2, at: 0.35 }, { type: 'laugh', gain: 0.3, at: 0.43 }, { type: 'footstep', gain: 0.4, at: [0.07, 0.13, 0.185, 0.715, 0.77, 0.82] }, { type: 'crow', gain: 0.52, every: 11 }] },
});
