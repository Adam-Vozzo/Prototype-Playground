/**
 * Queen of Cups. She has been looking at the closed cup for as long as anyone can remember. Now light wakes behind its windows, the two
 * angels raise their wings, and at that moment the sea comes up the sand, touches her hem and draws back. Her eyes open to it, she blinks
 * once. Then the light goes in again and the lids sink. Nobody but her has seen what it was.
 * Kept from Smith's card: the Queen in profile, head bowed over the tall covered cup on her two hands; white gown in deep folds, cloak
 * like a net of ripples, clasped with a red shell; golden braid, pearled crown; the rose throne with scallop and sea children, one more
 * carved on its side; pebbles on a tongue of yellow sand, dark lines of water round it, the low cliff behind.
 */
import { curve, facet, poly, type P2, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, wave } from '../../engine/kit';
import { cloth, pen, pin } from '../../models/cloth';
import { crown } from '../../models/crowns';
import { lids, lower } from '../../models/gaze';
import { boulders, cloud } from '../../models/nature';
import { blend, idle, offer, person, POSES, reach, strike, type Place, type Pose } from '../../models/people';
import { cup, stir } from '../../models/regalia';
import { shellThrone } from '../../models/thrones';

const LOOP = 12, DRAWINGS = 96, H = 341, TILT = 8, S = 2.5;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, TILT);
const WHITE = 0xf4f3ee, SHADE = 0xb9d4e2, BLUE = 0x9cc9e0, INK = 0x2b2436, SKIN = 0xf0b083, HAIR = 0xeda33e, SAND = 0xeed36c, SEA = 0x6db4cf, DEEP = 0x2d5f80, RED = 0xc23a34;
const FLOOR = at(60, 38, 30)[1], WATER = FLOOR - 5;
/** Where a point of the card lies on level ground. */
const lay = (x: number, y: number, floor = WATER): V3 => { let a = -400, b = 330; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (at(x, y, m)[1] < floor) a = m; else b = m; } return at(x, y, a); };

// ---- the Queen
const PLACE: Place = { at: at(36, 124, -2), rot: [0, -76, 0], scale: S, seated: true, sex: 'woman' };
const CUP = at(-36.4, 205, 2);
const sit = (nod: number, lean: number): Pose => {
  let p: Pose = { ...POSES.sit, body: [5 + lean, 0, 0], head: [13 + nod, 3, 0] };
  p = offer(p, PLACE, 'handR', at(-42.5, 154.6, 10.8), { fingers: [-0.75, 0.6, 0.06], palm: [0.45, 0.45, -0.77], bend: [0.3, -1, -0.8] });
  const a = lay(-46, 52, FLOOR), b = lay(-54, 58, FLOOR); p = reach(p, PLACE, 'footL', [a[0], FLOOR + 11, 4], { bend: [-1, 1, 0] }); p = reach(p, PLACE, 'footR', [b[0], FLOOR + 11, -10], { bend: [-1, 1, 0] });
  return offer(p, PLACE, 'handL', at(-23, 157.5, 19), { fingers: [-1, 0.06, -0.12], palm: [-0.05, 0.5, -0.86], bend: [0.8, -1, 0.5] });
};
const POSE = sit(0, 0), NEAR = sit(-4, 1.2);
const on = { who: 'q', pose: POSE, place: PLACE, at }, hips = { ...on, joint: 'hips' as const }, body = { ...on, joint: 'body' as const };

// ---- Smith's pen
const BODICE = pen([
  { p: [[14, 198], [9, 184], [6, 168]], w: 0.9 }, { p: [[21, 192], [18, 178], [17, 163]] }, { p: [[27, 186], [26, 174], [25, 162]] }, { p: [[8, 192], [3, 176], [0, 166]], w: 0.8 },
  { p: [[18, 199], [23, 196], [27, 193]], w: 0, t: [1.2, -1.2] },
]);
const LAP = pen([
  { p: [[-52, 125], [-36, 126.5], [-22, 124], [-6, 129], [6, 138], [22, 142]], w: 0.9 }, { p: [[-44, 129], [-30, 130], [-20, 128]] }, { p: [[-4, 128], [8, 130], [20, 127], [28, 120]] }, { p: [[4, 134], [16, 135], [28, 131]] }, { p: [[-22, 138], [-10, 134], [-6, 131]] }, { p: [[10, 121], [18, 116]] },
]);
const FALL = pen([
  { p: [[-51, 118], [-44, 110], [-40, 100], [-41, 82]], w: 0.9 }, { p: [[-26, 116], [-34, 111], [-37, 98], [-34, 82], [-29, 74]], w: 1.1 }, { p: [[-12, 104], [-15, 90], [-23, 76]], w: 0.9 }, { p: [[-30, 92], [-29, 82], [-26, 74]] },
  { p: [[-54, 74], [-44, 70], [-37, 72]] }, { p: [[-34, 68], [-35, 58], [-33, 49]], w: 1.2 }, { p: [[-20, 70], [-17, 60], [-13, 50]], w: 0.9 }, { p: [[-54, 66], [-46, 60], [-40, 58]] }, { p: [[-50, 53], [-40, 52]] },
]);
/** The pale blue that lies in the white, in broad strokes. */
const COOL = pen([
  { p: [[4, 186], [0, 172], [-1, 160]], w: 2.6 }, { p: [[23, 190], [22, 174], [21, 160]], w: 1.8 }, { p: [[-2, 153], [16, 151], [36, 153]], w: 2.4 },
  { p: [[-46, 128], [-28, 134], [-10, 139]], w: 1.4 }, { p: [[0, 116], [16, 119], [36, 124]], w: 3 }, { p: [[-32, 122], [-16, 121], [2, 125]], w: 1.6 },
  { p: [[-56, 112], [-55, 96], [-49, 80]], w: 2.4 }, { p: [[-34, 106], [-34, 92], [-30, 78]], w: 2 }, { p: [[-17, 104], [-19, 92], [-25, 80]], w: 1.8 }, { p: [[-60, 52], [-48, 50], [-36, 53]], w: 2.6 }, { p: [[-28, 68], [-26, 58], [-24, 49]], w: 2.6 }, { p: [[-13, 72], [-10, 60], [-8, 50]], w: 1.6 },
]);
/** Her cloak: a net of ripples, white and blue. */
const net = (x: number, y: number): number => {
  const X = x + 11 * noise(x / 30, y / 15), row = 6.4, big = (1.5 + 1.3 * noise(x / 17 + 9, y / 21)) * 1, line = (i: number) => i * row + 13 * noise(x / 40 + 4, y / 60) + big * Math.sin(X / 3.9 + (i & 1 ? Math.PI : 0)); let i = Math.floor(y / row) - 5; while (line(i + 1) < y) i++;
  if (y - line(i) < 0.95 || line(i + 1) - y < 0.75) return INK; const c = Math.floor((X / 3.9 + (i & 1 ? Math.PI : 0)) / 6.283 - 0.25); return hash(i, c, 4) > 0.5 ? BLUE : WHITE;
};

// ---- the tongue of sand she sits on, and the line the sea draws round it
const EDGE: readonly P2[] = [[-20, 60], [-40, 53], [-56, 48.5], [-68, 44], [-80, 38], [-90, 33], [-95.5, 28], [-91, 21.5], [-76, 19], [-61, 19.6], [-49, 14], [-32, 10.4], [-12, 8], [6, 5]];
const SHORE: P2[] = EDGE.map(([x, y]) => { const p = lay(x, y); return [p[0], p[2]]; });
SHORE.push([32, 121], [72, 143], [126, 172], [204, 204], [306, 232], [440, 256]);
const line = (u: number): P2 => { const p = curve(SHORE.map(([x, z]): V3 => [x, 0, z]), u * (SHORE.length - 1)); return [p[0], p[2]]; };
const isle = poly([...Array.from({ length: 73 }, (_, i) => line(i / 72)), [520, 190], [560, 40], [330, 14], [190, -18], [118, -10], [92, -34], [70, -86], [26, -112], [-24, -100]]);
/** Pebbles as they lie on the card: [x, y, width, height, colour]. */
const O = 0xe2703c, G = 0x90ae62, L = 0xd9cf72, T = 0xe5b56a;
const PEBBLES: readonly (readonly [number, number, number, number, number])[] = [
  [-44, 43, 17, 8, O], [-31, 41, 10, 5, L], [-48, 34, 10, 5, T], [-75, 35, 6, 3.5, G], [-64, 30, 6, 4, G], [-76, 28, 6, 4, G], [-61, 25, 6, 4, O], [-42, 26, 13, 6, G], [-33, 32, 6, 4, O], [-26, 35, 6, 4, G], [-15, 34, 7, 4, T], [-9, 28, 6, 4, G],
  [-1, 25, 8, 6, G], [6, 29, 4, 3, O], [14, 25, 9, 5, L], [28, 25, 5, 3, L], [36, 26, 8, 5, O], [46, 29, 5, 3, O], [63, 27, 13, 6, O], [50, 22, 13, 5, L], [60, 19, 6, 5, G], [68, 20, 5, 4, G], [2, 18, 10, 5, O], [20, 19, 11, 7, G], [-8, 13, 9, 4, G], [-23, 12.6, 8, 4, G],
  [38, 16, 5, 4, G], [48, 14, 7, 4, G], [58, 12, 8, 5, G], [23, 11, 9, 5, O], [41, 10, 6, 4, O], [33, 12, 4, 3, G], [98, 4, 14, 6, O], [30, 31, 5, 3, G], [22, 32, 5, 3, T], [56, 33, 5, 3, G],
];
const BED = poly([[-60, 50], [-54, 31], [-66, 26], [-50, 21], [-28, 22], [-10, 15], [12, 9], [30, 5], [54, 7], [72, 14], [76, 30], [60, 42], [40, 44], [0, 46]].map(([x, y]): P2 => { const p = lay(x, y, FLOOR); return [p[0], p[2]]; }));
const seen = new Map<number, number>();
/** How far inland, exact near the water; far from it one measure does for eight units. */
const inland = (x: number, z: number): number => { const i = Math.floor(x / 8), j = Math.floor(z / 8), key = i * 4096 + j; let d = seen.get(key); if (d === undefined) seen.set(key, (d = -isle(i * 8 + 4, j * 8 + 4))); return Math.abs(d) > 20 ? d : -isle(x, z); };
const land = (x: number, z: number): number => { const d = inland(x, z); return d < -6 ? WATER - 3 : WATER - 1 + 1.4 * ease((d + 6) / 8) + (FLOOR - WATER - 0.4) * ease(d / 34) + 5 * ease((d - 60) / 120) * noise(x / 90 + 3, z / 70); };
const ground = (x: number, z: number): number => {
  const d = inland(x, z); if (d < 5) return 0xb8a05a; if (x < 96 && x > -80 && BED(x, z) + 7 * (noise(x / 13, z / 13) - 0.5) < 0) return 0x57483f;
  const i = Math.floor(x / 8), j = Math.floor(z / 12), a = (hash(i, j, 1) - 0.5) * 4, b = (hash(i, j, 2) - 0.5) * 6; return hash(i, j, 3) > 0.42 && d > 9 && Math.hypot(x - (i + 0.5) * 8 - a, (z - (j + 0.5) * 12 - b) / 1.7) < 0.95 ? 0x6a4c34 : SAND;
};

// ---- the wave: drawings of the water's edge, each a step further up the sand; [how far], the last one wets her hem
const STEPS = 7, REACH = 32;
const near = (u: number) => { const p = line(u); return 0.35 + 0.65 * Math.exp(-(((p[0] + 62) / 46) ** 2) - (((p[1] + 4) / 60) ** 2)); };

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT); k.hold(DRAWINGS); k.low(FLOOR + 22);
    k.sky({ stops: [[-0.34, 0xe9e4c8], [-0.14, 0xcfe6e8], [0, 0xb2dbea], [0.3, 0x9cd0e6], [1, 0x76b8da]] });
    k.light({ dir: [-0.46, 0.62, 0.62], tones: 'day', ink: 0.62, area: { r: 230, at: [0, 130, 0] }, fog: { color: 0xd4e8e6, near: 700, far: 2600, max: 0.5 } });
    k.world({ eye: [-14, 172, 575], at: [0, 160, 0], fit: [232, 360], yaw: 40, pitch: [-8, 34] });
    k.lamp({ at: at(-3, 212, 34), color: 0xffeec0, radius: 48, power: 0.42 });

    // ---- the sea, and far off the low cliff
    k.water({ y: WATER, rect: [-1500, -242, 1500, 760], colors: [SEA, 0x8fcadc, DEEP], scale: 6, flow: [0.5, 0.2], shine: 0.55, swell: 0.3 });
    k.land({ rect: [-1500, -640, 1500, -236], cell: 26, texel: 3, height: (x, z) => WATER + 4 * ease((-236 - z) / 12) + 5 * noise(x / 110, z / 40) * ease((-240 - z) / 20) - 190 * ease((-262 - z) / 260), color: (x, z) => (z > -247 ? 0x3d3440 : noise(x / 40, z / 16) > 0.62 ? 0xc9a552 : 0xd9b95e) });
    const F = -262, rock = (n: string, z: number, top: readonly P2[], end: number, seed: number, res = 0.5) => k.clay(n, { group: 'cliff', res, turn: 0 }, (c) => {
      const w = top.map(([x, y]) => at(x, y, z)), Y = (x: number) => { let i = 0; while (i < w.length - 2 && x > w[i + 1][0]) i++; return w[i][1] + ((w[i + 1][1] - w[i][1]) * (x - w[i][0])) / (w[i + 1][0] - w[i][0]); };
      c.prism([...w.map((p): P2 => [p[0], p[1]]), [w[w.length - 1][0], WATER - 6], [w[0][0] - 5, WATER - 6]], 'z', z - end, z, (x, y) => { const g = 11 + 4 * Math.sin(x / 13 + seed) + 3 * Math.sin(x / 5.1), t = Y(x); if (y > t - g) return y < t - g + 0.95 / res ? INK : 0xa5b84c; const e = x / (res < 0.5 ? 34 : 15) + 0.9 * noise(x / 40, seed), i = Math.floor(e), q = e - i; return q < (res < 0.5 ? 0.09 : 0.13) && hash(i, seed) > 0.35 && noise(i * 5.1, y / 24) > 0.35 ? INK : hash(i, seed + 2) > 0.62 ? 0xc79f49 : 0xd9b655; });
    });
    rock('cliff0', F, [[-77.5, 143], [-74, 148.5], [-62, 151.5], [-44, 149], [-28, 150.5], [-6, 154], [30, 158]], 34, 1); rock('cliff1', F - 34, [[-6, 158], [30, 176], [70, 186], [98, 199], [130, 214], [170, 217], [230, 209], [300, 214]], 60, 5, 0.36); rock('cliff2', F - 90, [[250, 196], [330, 224], [420, 236], [560, 226]], 70, 9, 0.28);
    for (const [i, [x, y, w, h]] of [[-91, 97, 26, 26], [-108, 97, 34, 12], [-68, 96, 20, 9], [-150, 97, 60, 24], [-215, 97, 40, 14]].entries()) { const p = at(x, y, -244); boulders(k, `far${i}`, { at: [p[0], WATER - 2, -246], w, h, d: w * 0.6, n: 3, seed: 5 + i, res: 0.9, colors: i ? [0x5a4a52, 0x33293a] : [0xd8bc74, 0x5a4a52] }); }
    for (const [i, [x, y, z, w]] of [[-250, 430, -900, 520], [330, 540, -1000, 600], [-620, 620, -1000, 560], [640, 420, -1000, 560]].entries()) cloud(k, `wisp${i}`, { at: [x, y, z], w, h: w * 0.08, res: 0.16, kind: 'wisp', seed: 21 + i, flip: i % 2 > 0, colors: [0xeef5ee, 0xd3e9ee, 0xbcdde8] });

    // ---- sand and pebbles
    k.land({ rect: [-130, -130, 580, 330], cell: 8, texel: 1, height: land, color: ground });
    k.clay('pebbles', { group: 'pebbles', res: 1, soft: 0.4 }, (c) => {
      const lie = (x: number, z: number, w: number, d: number, col: number, i: number) => { const h = Math.min(6, 1.6 + w * 0.3); c.at([x, land(x, z), z], [0, 40 * (hash(i, 1) - 0.5), 0], () => c.plate([[-1.4, w * 0.4, d * 0.4], [h * 0.36, w * 0.5, d * 0.5], [h * 0.76, w * 0.38, d * 0.38], [h, w * 0.14, d * 0.14]], (a, _b, z2) => (col === O && w > 8 && Math.abs((((z2 + a * 0.2) / 2.6) % 1 + 1) % 1 - 0.5) < 0.13 ? 0xa8402a : col), { n: 7, turn: 50 * hash(i, 2) })); };
      PEBBLES.forEach(([x, y, w, h, col], i) => { const p = lay(x, y - h * 0.3, FLOOR), s = (760 - p[2]) / 760; lie(p[0], p[2], w * s, Math.max(w * 0.62, h * 1.5) * s, col, i); });
      for (let i = 0; i < 130; i++) { const x = -66 + 140 * hash(i, 11), y = 8 + 36 * hash(i, 12); if (PEBBLES.some(([a, b, w, h]) => Math.hypot((x - a) / (w * 0.5 + 2.6), (y - b) / (h * 0.5 + 2)) < 1)) continue; const p = lay(x, y, FLOOR); if (BED(p[0], p[2]) < -2 && isle(p[0], p[2]) < -6) lie(p[0], p[2], 3.4 + 3 * hash(i, 13), 5, [0xf0e2b0, G, 0x8f8f8a, T, 0xa9c4cc][i % 5], i + 50); }
    });
    // A green stone with an old shell in it.
    { const p = lay(84, 17, FLOOR); k.clay('fossil', { at: [p[0], land(p[0], p[2]), p[2]], group: 'fossil', res: 1.4, soft: 0.5 }, (c) => c.plate([[-2, 11, 10], [5, 12, 11], [11, 8.6, 8], [14, 3.4, 3.2]], (x, y, z) => { const a = Math.atan2(y - 5, x), q = Math.hypot(x, y - 5) / 2.5 - a / 6.283; return z > 0 && (((q % 1) + 1) % 1) < 0.27 ? 0x3c5136 : 0x9fb274; }, { n: 9, turn: 12 })); }

    // ---- the wave
    for (let s = 0; s < STEPS; s++) {
      const adv = (REACH * s) / (STEPS - 1), V = [0, 2.4, 7, 8.6, 14.6, 16, 24, 25.4, 34, 35.2, 45, 46, 57], nu = 72;
      k.clay(`tide${s}`, { group: 'tide', res: 1, ink: false, shadow: false }, (c) => c.sheet(Object.assign(facet((u, v) => {
        const p = line(u), q = line(Math.min(1, u + 0.004)), o = line(Math.max(0, u - 0.004)), l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, n: P2 = [-(q[1] - o[1]) / l, (q[0] - o[0]) / l], out = isle(p[0] + n[0] * 3, p[1] + n[1] * 3) > 0 ? 1 : -1, i = Math.round(v * (V.length - 1));
        // Every line swells and thins as a brush does.
        const wob = i === 0 ? 1.6 * Math.sin(u * 47 + s) : i & 1 ? 0 : 0.7 * Math.sin(u * 76 + i * 2 + s * 0.8) - 0.4, d = V[i] + wob - adv * near(u), x = p[0] + n[0] * out * d, z = p[1] + n[1] * out * d;
        return [x, Math.max(land(x, z) + 0.7, WATER + 0.55), z];
      }, nu, V.length - 1), { exact: true }), 0.3, (_u, v) => [0xf3faf4, 0xa9d8e4, DEEP, 0x8fcadc, DEEP, 0x86c5da, DEEP, 0x7dbfd6, DEEP, 0x75b9d2, DEEP, SEA][Math.min(V.length - 2, Math.floor(v * (V.length - 1)))]));
    }

    // Foam that gathers round her hem when the wave has come all the way.
    { const rim = ([[-70, 47, -20], [-68, 47, -12], [-61, 45.5, 2], [-54, 45, 14], [-46, 45.5, 22], [-38, 46, 28]] as const).map(([x, y, z]) => at(x, y, z));
      k.clay('foam', { group: 'tide', res: 1, ink: false, shadow: false }, (c) => c.sheet(Object.assign(facet((u, v) => { const p = curve(rim, u * 5), w = (1.4 + 2.2 * Math.abs(Math.sin(u * 11))) * Math.sin(Math.PI * Math.min(1, 0.1 + u)) ; return [p[0] - v * w * 0.9 + 0.6, FLOOR + 1.4, p[2] + v * w * 0.8 - 0.6]; }, 22, 1), { exact: true }), 0.3, 0xf3faf4)); }

    // ---- the throne
    shellThrone(k, 'throne', { at: [at(24, 40, -20)[0], FLOOR, -20], rot: [0, -46, 0], scale: 1.95, near: 1, seat: 33, arms: 35, res: 1 });

    // ---- the Queen
    person(k, 'q', POSE, { ...PLACE, skin: SKIN, face: { mood: 'calm', brow: 0x8a4a22, lips: 0xb5483e }, hair: { style: 'none', color: HAIR }, top: { color: WHITE, sleeves: 'none', neck: 'none' }, hands: { L: 'flat', R: 'palm' }, legs: { color: WHITE, shoe: 'none' } });
    lids(k, 'q', { skin: SKIN });
    crown(k, 'crown', { parent: 'q.skull', kind: 'queenCups', y: 12.7, lean: 2, grow: 0.88 });
    // Golden hair drawn back, and the braid laid round her head.
    k.clay('hair', { parent: 'q.skull', group: 'q.hair', res: 2.2, soft: 0.5 }, (c) => c.profile([[5.4, 15], [4.4, 12.4], [1.6, 11], [-0.6, 8.6], [-1.4, 5.6], [-3.4, 3.8], [-6.8, 4.4], [-8.4, 7], [-7.9, 11], [-6.2, 14], [-4, 17], [-1, 18], [3, 17]], (x, z) => Math.abs(x) - 6.9 + Math.max(0, -z - 3) * 0.44 + Math.max(0, z - 1) * 0.34, (_x, y, z) => (Math.abs((((y * 0.8 - z * 0.55) / 2.3) % 1 + 1) % 1 - 0.5) < 0.09 ? 0xb8661f : HAIR)));
    k.clay('braid', { parent: 'q.skull', group: 'q.hair', res: 2.6, soft: 0.4 }, (c) => { for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const u = i / 8, a = u * 2.85 + 0.14, y = 12.5 - 4.4 * u ** 1.3; c.at([s * Math.sin(a) * 7.1, y, Math.cos(a) * 7.5 - 0.5], [0, s * a * 57.3, s * -34], () => c.plate([[-1.9, 0.5, 0.5], [-0.5, 1.35, 1.2], [0.7, 1.35, 1.2], [1.9, 0.5, 0.5]], i & 1 ? 0xe0902f : 0xf9cc72, { n: 6 })); } });
    // Sleeves: puffed over the elbow, tight below, embroidered with black flowers.
    for (const s of ['L', 'R'] as const) {
      const flower = (x: number, y: number, z: number, y0: number) => { const a = Math.atan2(x * (s === 'L' ? 1 : -1), z) - 1.35, X = a * 4.6, Y = y - y0, R = Math.hypot(X, Y); return R < 2.7 && (R < 0.6 || Math.abs(Math.sin(Math.atan2(Y, X) * 2.5)) < 0.42); };
      k.clay(`sleeve${s}0`, { parent: `q.arm${s}`, group: 'sleeves', res: 2 }, (c) => c.plate([[-20.5, 3.4, 3.4], [-17, 5.2, 5.2], [-10, 5.4, 5.6], [-3, 4.8, 5], [2, 3, 3.4]], (x, y, z) => (flower(x, y, z, -4) || flower(x, y, z, -10.6) || (y < -17 && Math.abs(((Math.atan2(x, z) * 1.8 + 9) % 1) - 0.5) < 0.13) ? INK : x * (s === 'L' ? 1 : -1) < -2 || (z < -2.6 && y > -15) ? 0xc6dfea : WHITE), { n: 9 }));
      k.clay(`sleeve${s}1`, { parent: `q.fore${s}`, group: 'sleeves', res: 2 }, (c) => { c.plate([[-14.6, 3.2, 3.4], [-12.6, 3.7, 3.9], [-12, 3, 3.2], [-6, 3.6, 3.7], [1, 4.2, 4.2], [3, 2.6, 2.6]], (x, y, z) => (y < -12.2 && Math.abs(((Math.atan2(x, z) * 2.2 + 9) % 1) - 0.5) < 0.16 ? INK : y < -12 && y > -12.6 ? INK : z < -1.4 ? 0xc6dfea : WHITE), { n: 9 }); });
    }

    // The lines between her fingers, on the backs of both hands.
    for (const [q, s, curl] of [['L', 1, 4], ['R', -1, 16]] as const) k.clay(`lines${q}`, { parent: `q.hand${q}`, scale: 0.88, res: 3, ink: false, shadow: false }, (c) => {
      for (let i = 0; i < 3; i++) { const z = 1.525 - i * 1.55, a = (curl * (0.48 + i * 0.16) * Math.PI) / 180, b = a + (curl * Math.PI) / 180, lean = (0.9 - i) * 0.044, p = (l: number, m: number): V3 => [s * (0.2 - l * Math.sin(a) - m * Math.sin(b) + 0.82 * Math.cos(m ? b : a)), -4.6 - l * Math.cos(a) - m * Math.cos(b) - 0.82 * Math.sin(m ? b : a), z + (l + m) * lean]; c.tube([p(-0.9, 0), p(1, 0), p(2.9, 0), p(2.9, 1.4), p(2.9, 2.6)], [0.14, 0.26, 0.26, 0.24, 0.16], 0x9a5442); }
    });

    // Gown.
    const gown = (f: (x: number, y: number) => boolean) => (x: number, y: number) => (f(x, y) ? INK : COOL(x, y) ? 0xc6dfea : WHITE);
    cloth(k, 'bodice', body, [
      [[9, 203, -14], [18, 201, 6], [30, 202, 12], [42, 202, 2]], [[-1, 184, -20], [10, 184, 12], [28, 186, 22], [46, 186, 10]], [[-3, 165, -20], [8, 165, 14], [26, 165, 24], [46, 164, 10]], [[-10, 147, -18], [6, 146, 12], [26, 146, 20], [44, 145, 6]],
    ], gown(BODICE), { nu: 14, nv: 5, fold: 1.3, back: SHADE, res: 1.8 });
    cloth(k, 'farknee', hips, [[[-61, 121, -44], [-56, 128, -30], [-40, 132, -20]], [[-62, 96, -40], [-55, 96, -22], [-42, 96, -12]], [[-58, 74, -36], [-50, 72, -18], [-40, 72, -8]], [[-70, 50, -34], [-56, 48, -14], [-40, 49, -4]]], (x, y) => (Math.abs(x + 47 - (110 - y) * 0.06) < 0.8 && y > 78 && y < 116 ? INK : WHITE), { nu: 6, nv: 6, fold: 1.8, back: SHADE, res: 1.5 });
    cloth(k, 'lap', hips, [
      [[-52, 133, -36], [-34, 140, -20], [-8, 147, -10], [18, 149, -4], [42, 147, -8]], [[-61, 123, -20], [-38, 130, 8], [-10, 136, 18], [16, 138, 18], [43, 135, 12]], [[-57, 112, -24], [-37, 120, 24], [-12, 123, 31], [15, 124, 29], [41, 126, 20]], [[-54, 103, -24], [-36, 109, 20], [-13, 106, 26], [14, 111, 24], [38, 120, 14]],
    ], gown(LAP), { nu: 16, nv: 6, fold: 1.4, back: SHADE, res: 1.8, turn: 0.35 });
    cloth(k, 'fall', hips, [
      [[-59, 117, -18], [-48, 120, 6], [-34, 118, 24], [-21, 113, 30], [-10, 108, 28]], [[-61, 94, -18], [-50, 94, 6], [-37, 90, 22], [-24, 88, 32], [-11, 88, 30]], [[-55, 74, -14], [-46, 72, 10], [-36, 72, 24], [-26, 72, 32], [-13, 74, 31]], [[-68, 48, -12], [-54, 46, 14], [-38, 47, 28], [-24, 47, 38], [-6, 47, 36]],
    ], gown(FALL), { nu: 14, nv: 8, fold: 2.2, back: SHADE, res: 1.8, amp: [0.35, 0, 0.35] });
    // Cloak: over the shoulders, down behind the arm, and out over the stones; a sliver of its red lining.
    cloth(k, 'lining', hips, [[[14, 113.5, 22], [26, 121, 24], [35, 132, 24], [42, 148, 22]], [[14, 111, 26], [29, 117, 28], [39, 129, 28], [46, 147, 24]]], () => RED, { nu: 5, nv: 2, fold: 0, back: 0x8a2430, res: 1.6 });
    cloth(k, 'cape', body, [
      [[17, 205, 4], [30, 211, 2], [46, 213, -14], [56, 208, -30]], [[21, 200, 20], [36, 203, 22], [52, 202, 6], [60, 197, -18]], [[33, 193, 30], [47, 190, 32], [58, 186, 14], [64, 182, -8]], [[44, 176, 33], [51, 172, 32], [58, 168, 16], [61, 164, -4]], [[45, 150, 32], [51, 146, 32], [57, 143, 18], [60, 140, 0]], [[36, 122, 32], [45, 120, 36], [54, 118, 24], [60, 116, 6]],
    ], net, { nu: 10, nv: 9, fold: 1.6, back: 0x7a99ae, res: 1.9, group: 'cloak' });
    cloth(k, 'train', hips, [
      [[-13, 109, 16], [8, 114, 26], [26, 120, 32], [46, 132, 30]], [[-13, 88, 22], [6, 88, 38], [22, 91, 46], [38, 100, 48]], [[-12, 62, 26], [4, 60, 42], [20, 60, 52], [34, 64, 56]], [[-9, 42, 28], [4, 35, 46], [22, 32, 60], [50, 31, 62]],
    ], net, { nu: 14, nv: 8, fold: 2, back: 0x7a99ae, res: 1.7, group: 'cloak' });
    // Clasp: a red scallop.
    k.clay('clasp', { parent: 'cape', at: pin(body)(19.5, 203, 16), rot: [0, -20, 0], group: 'clasp', res: 3 }, (c) => c.prism(Array.from({ length: 19 }, (_, i): P2 => { const a = (i / 18) * Math.PI * 1.5 - Math.PI * 0.25, q = 2.5 + 0.28 * Math.abs(Math.cos(i * Math.PI * 0.5)); return [Math.cos(a) * q, Math.sin(a) * q]; }).concat([[0, -2.2]]), 'z', -0.8, 0.9, (x, y) => (Math.abs(((Math.atan2(x, y + 2.4) * 4.4 + 9) % 1) - 0.5) < 0.16 ? 0x7a2026 : 0xd9503c)));

    // ---- the cup
    cup(k, 'cup', { kind: 'queen', alive: true, h: 91, at: CUP, rot: [0, 0, 3], group: 'cup', res: 2.4 });
    for (let i = 0; i < 7; i++) k.clay(`mote${i}`, { parent: 'cup', group: 'motes', at: [(hash(i, 1) - 0.5) * 40, 20 + 14 * hash(i, 2), 8 * (hash(i, 3) - 0.3)], res: 2, ink: false, shadow: false }, (c) => c.glow(6, () => c.prism([[0, -1.7], [0.9, 0], [0, 1.7], [-0.9, 0]], 'z', -0.4, 0.4, 0xffeea8)));
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), wake = ease((t - 0.3) / 0.12) * ease((0.72 - t) / 0.12);
    // Her: very still. The lids lift with the light, one blink, and they sink again.
    idle(r, 'q', t, { calm: 0.25, blinks: [0.58] }); strike(r, 'q', POSE, blend(POSE, NEAR, wake)); lower(r, 'q', wake < 0.7);
    stir(r, 'cup', { light: wake * (0.94 + 0.06 * wave(t, 9)), lift: ease((t - 0.36) / 0.1) * ease((0.74 - t) / 0.1) }); r.lamp(0, wake);
    for (let i = 0; i < 7; i++) { const u = (((t - 0.36) * 2.6 - i * 0.07) % 1 + 1) % 1, live = t > 0.38 + i * 0.027 && t < 0.62 + i * 0.012 ? Math.sin(u * Math.PI) : 0; r.show(`mote${i}`, live > 0.05); r.move(`mote${i}`, 3 * wave(t, 3, i * 0.3), 26 * u, 0); r.scale(`mote${i}`, Math.max(0.01, live)); }
    // The sea: small breaths, then one that comes all the way.
    const [far] = keys(t, [[0, 0.1], [0.12, 0.24], [0.26, 0], [0.47, 1], [0.54, 1], [0.7, 0.04], [0.8, 0.2], [0.9, 0.04]]), step = Math.round(far * (STEPS - 1)); for (let s = 0; s < STEPS; s++) r.show(`tide${s}`, s === step); r.show('foam', step > STEPS - 3 && t < 0.62);
    r.turn('fall', 0, 0, -1.1 * bump(t, 0.42, 0.72)); r.turn('train', 0, 0, 0.3 * wave(t, 2));
    for (let i = 0; i < 4; i++) r.move(`wisp${i}`, 24 * wave(time, 1, i * 0.23), 0, 0);
    r.camera(5 * wave(time, 1) - 8 * bump(t, 0.3, 0.7), 2 * wave(time, 1, 0.25), -18 * bump(t, 0.28, 0.74));
  },
  audio: { root: 'A3', scale: 'major', space: 0.55, layers: [{ type: 'sea', gain: 0.34 }, { type: 'choir', gain: 0.2 }, { type: 'breeze', gain: 0.1 }], events: [{ type: 'chime', gain: 0.2, at: [0.37, 0.43] }, { type: 'whoosh', gain: 0.28, at: 0.332 }, { type: 'sparkle', gain: 0.15, at: 0.46 }] },
});
