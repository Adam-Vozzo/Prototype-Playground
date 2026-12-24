/**
 * Two of Cups. The two cups ring together, and the lion over them wakes: one beat of its wings shakes a petal from his
 * wreath into her cup. Both look down at it, both look up; his hand crosses the last small gap to hers, he bows over it
 * and kisses it, and the wings go up again.
 * Kept from Smith's card: her laurel, white gown and blue mantle, dark within and fringed; his chaplet of roses, the
 * yellow tunic with black clover, tan boots; the staff with two snakes and the red winged lion's head; tan floor with its
 * double edge, one green hill, the little house with a red roof, a clear blue sky.
 */
import { facet, type Clay, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave, type Rig } from '../../engine/kit';
import { star, wreath } from '../../models/crowns';
import { cloud } from '../../models/nature';
import { offer, person, reach, SKIN, spot, strike, type Place, type Pose } from '../../models/people';
import { STONE } from '../../models/places';
import { roundTree } from '../../models/plants';
import { cup } from '../../models/regalia';
import { house } from '../../models/towns';
import { caduceus } from '../../models/trappings';

const LOOP = 10.5, DRAWINGS = 84, TILT = 3, FLOOR = 35, BRINK = -104;
const LINEN = 0xf5f0f1, LILAC = 0xc9bacf, MANTLE = 0x74b8dc, NIGHT = 0x2c3b58, YELLOW = 0xf0d055, CLOVER = 0x3a2436, EMBER = 0xe0673f, HAIR = 0x2a1d28;
const on = (x: number, y: number, z: number) => onCard(x, y, z, 366, TILT), clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** The floor, two low steps down, a dip, and the hill with the house. */
const land = (x: number, z: number): number => {
  if (z > BRINK) return FLOOR;
  if (z > BRINK - 9) return FLOOR - 4;
  const crest = 4 + 7 * Math.sin(x / 105 + 1.2) + 36 * Math.exp(-(((x - 34) / 74) ** 2)) + 26 * smooth(260, 620, Math.abs(x)) * (0.5 + 0.5 * Math.sin(x / 140));
  return FLOOR - 9 - 26 * smooth(BRINK - 12, -250, z) + (crest + 0) * smooth(-230, -430, z) - 500 * smooth(-440, -900, z);
};

// ---- the two of them
const HER: Place = { at: [-61, FLOOR, 0], rot: [0, 74, 0], scale: 1.95, sex: 'woman' }, HIM: Place = { at: [59, FLOOR, -2], rot: [0, -74, 0], scale: 2.05 };
const CUP = 66, HERS = on(-16, 203, 17), HIS = on(22, 203, 17);
interface Now { /** How far the cups have come together, and up. */ meet: number; up: number; herHead: number; hisHead: number; /** Her head on one side. */ tip: number; /** 0 = his fingers short of her hand, 1 = on it. */ touch: number; lean: number; /** He bends over her hand. */ kiss: number; /** His cup swung out and back, upright, clear of him. */ aside: number }
const act = ({ meet, up, herHead, hisHead, tip, touch, lean, kiss, aside }: Now) => {
  const a: V3 = [HERS[0] + meet, HERS[1] + up + 5 * kiss, HERS[2]], way = Math.sin(Math.PI * clamp(aside)), tall = aside * (1 - 0.85 * clamp(kiss) ** 3), b: V3 = [HIS[0] - meet + 59 * aside - 6 * tall, HIS[1] + up + 4 * aside - 18 * tall - 8 * way, HIS[2] + 14 * aside + 32 * tall + 26 * way], q = meet * 1.7, C = Math.cos(q / 57.3), D = Math.sin(q / 57.3);
  let w: Pose = { body: [1 + lean - 3 * kiss, 0, 0], head: [5 + herHead, -10, tip], armL: [6, 0, 5], foreL: [-14, 0, 0], legL: [2, 0, 2], legR: [-2, 0, -2] };
  w = reach(w, HER, 'handR', a, { grip: [D, C, 0], bend: [-0.7, -1, 0.35] });
  let m: Pose = { hips: [1 + 9 * kiss, 0, 0], body: [2 + lean + 25 * kiss, 8 * aside, 0], head: [8 + hisHead + 2 * kiss, 10 - 8 * aside, 0] };
  m = reach(m, HIM, 'footL', [56, FLOOR + 13.4, 12], { bend: [-1, 0, 0.1] }); m = reach(m, HIM, 'footR', [79, FLOOR + 15.4, -14], { bend: [-1, 0, 0] });
  m = reach(m, HIM, 'handL', b, { grip: [-D, C, 0], bend: [0.8, -0.8, 0.5] });
  m = offer(m, HIM, 'handR', [3 - 11 * touch + meet * (1 - 2 * touch) * 0.4, 210 + up - 3 * touch + 5 * kiss, 14 + 3 * touch], { fingers: [-1, 0.1 - 0.25 * touch, 0.3], palm: [0.1, -1, -0.25], bend: [0.7, -1, -0.5] });
  return { w, m: { ...m, footL: [0, 4, 0], footR: [14, -10, 0] } as Pose, a, b, q };
};
const REST: Now = { meet: 0, up: 0, herHead: 0, hisHead: 0, tip: 0, touch: 0, lean: 0, kiss: 0, aside: 0 }, BUILT = act(REST);
/** The petal: from the front of his wreath to the wine in her cup. */
const ROSE = (m: Pose) => spot(m, HIM, 'head', [2.4, 14.2, 7]), FROM = ROSE(BUILT.m), WINE = CUP * 0.412 + 2.6;
/** The two of them, `s` seconds into the loop. */
const scene = (s: number, breath: number) => {
  const play = (rows: readonly (readonly number[])[]) => keys(s / LOOP, rows.map(([a, ...v]) => [a / LOOP, ...v]));
  // The cups draw back, ring together, stay together a while, and part; at the kiss his goes aside.
  const [meet, up, lean] = play([[0, 0, 0, 0], [0.35, 0, 0, 0], [1, -7, -4, -3], [1.12, -7, -4, -3], [1.26, 3.4, 9, 3], [1.42, 2.4, 7.4, 2.4], [1.6, 3, 8.4, 2.4], [2.4, 2.8, 8, 2], [3.2, 0, 0, 0]]);
  const [herHead, hisHead, tip] = play([[0, 0, 0, 0], [1, -3, -3, 0], [1.3, 1, 1, 0], [1.7, -10, -12, 0], [2.2, -9, -12, 0], [2.6, 0, -6, 0], [3.3, 13, 10, 0], [3.9, 14, 12, 0], [4.2, -3, -4, 0], [4.5, -4, -2, -4], [4.72, 4, 5, -5], [4.95, -3, -3, -5], [5.2, 0, 0, -6], [5.8, 6, 0, -8], [6.7, 9, 0, -10], [7.2, 3, -5, -8], [7.7, -1, 2, -6], [8.4, -2, 0, -5], [9.2, 0, 0, 0]]);
  const [aside] = play([[0, 0], [5, 0], [5.2, -0.04], [5.7, 1.03], [5.95, 1], [6.8, 1], [7.4, 0], [7.6, 0]]); // the cup goes first and comes back last
  const [touch, kiss] = play([[0, 0, 0], [0.35, 0, 0], [0.9, -0.35, 0], [2.4, -0.35, 0], [3.2, 0, 0], [4.3, 0, 0], [4.55, -0.25, -0.05], [4.95, 1.08, -0.05], [5.15, 1, -0.08], [5.4, 1, -0.06], [6, 1, 1.05], [6.15, 1, 1], [6.65, 1, 1], [7.15, 1, -0.1], [7.45, 1, 0], [8.3, 1, 0], [9, -0.08, 0], [9.3, 0, 0]]);
  return act({ meet, up: up + 0.5 * breath, lean: lean + 0.5 * breath, herHead, hisHead, tip, touch, kiss, aside });
};
/** The petal comes loose, reaches the wine, goes under; and the rose has a new one. */
const FALL = 2, LAND = 3.65, UNDER = 7.4, GROWN = 9.6;

/** Cloth round a body: rows [y, half width, half depth, forward], n folds this deep at the hem. */
const round = (rows: readonly (readonly number[])[], n: number, deep: number) => { const m = rows.length - 1; return facet((u, v): V3 => { const i = Math.round(u * n) % n, j = Math.round(v * m), a = (i / n) * 2 * Math.PI, [y, x, z, o = 0] = rows[j], e = 1 + (i % 2 ? 1 : -1) * deep * (j / m) ** 0.8; return [-Math.sin(a) * x * e, y, o - Math.cos(a) * z * e]; }, n, m); };
/** Smith's clover, large and black, with a few embers between. X, Y in units of cloth. */
const clover = (X: number, Y: number): number => {
  const S = 9.6, j = Math.floor(Y / S), i = Math.floor(X / S + (j & 1) * 0.5);
  for (let q = j - 1; q <= j + 1; q++) for (let p = i - 1; p <= i + 1; p++) {
    const x = X - (p + 0.5 - (q & 1) * 0.5 + 0.22 * (hash(p, q) - 0.5)) * S, y = Y - (q + 0.5 + 0.22 * (hash(q, p) - 0.5)) * S, a = hash(p, q, 3) * 0.7 - 0.35, u = x * Math.cos(a) + y * Math.sin(a), v = y * Math.cos(a) - x * Math.sin(a);
    if (Math.min(Math.hypot(u, v + 2), Math.hypot(u - 1.8, v - 0.5), Math.hypot(u + 1.8, v - 0.5)) < 1.5 || (Math.abs(u) < 0.5 && v > 0 && v < 3.4)) return CLOVER;
    if (hash(p, q, 7) > 0.35 && Math.hypot(u - 4.6, v - 3.4) < 1.15) return EMBER;
  }
  return YELLOW;
};

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT); k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xdcecec], [-0.06, 0xcfe6ea], [0.1, 0xb4dbe8], [0.36, 0x9ccfe4], [0.8, 0x74b4d6]] });
    k.light({ dir: [-0.02, 0.9, 0.72], tones: 'day', ink: 0.6, area: { r: 230, at: [0, 140, 0] }, fog: { color: 0xcfe6ea, near: 1100, far: 3000, max: 0.5 } });
    k.world({ eye: [0, 176, 600], at: [0, 186, 0], fit: [226, 366], yaw: 40, pitch: [-8, 32] });
    k.land({ rect: [-900, -900, 900, 640], cell: 8, texel: 1, height: land, color: (x, z) => {
      if (z > BRINK - 9) { const v = (z - BRINK) / 46, j = Math.floor(v), q = (v - j) * 46, u = x / 92 + (j & 1) * 0.5, p = (u - Math.floor(u)) * 92; return z < BRINK + 7 ? 0x7d5f42 : z < BRINK + 26 ? 0xe9d39a : z < BRINK + 33 ? 0xa98650 : (q < 1.2 && noise(x / 30, j) > 0.4) || (p < 1.2 && noise(z / 18, Math.floor(u)) > 0.55) ? 0xb99a5e : noise(x / 90 + 4, z / 40) > 0.6 ? 0xdec384 : 0xd6b976; }
      const cx = Math.floor(x / 15), cz = Math.floor(z / 11), u = x - cx * 15 - 11 * hash(cx, cz), v = z - cz * 11 - 7 * hash(cz, cx);
      return hash(cx, cz, 4) > 0.72 && u > 0 && u < 4 && v > 0 && v < 1.6 ? 0x5f8440 : noise(x / 80 + 2, z / 42) > 0.55 ? 0xa3bb5a : 0x88a64c;
    } });
    // The house on the hill, and its trees.
    const ground = (X: number, z: number) => { const x = on(X, 100, z)[0]; return [x, land(x, z), z] as V3; }, H = ground(21, -418);
    k.clay('house', { at: [H[0], H[1] - 2, H[2]], rot: [0, -30, 0], res: 1.5, shade: 0.8 }, (c) => { house(c, 0, 0, 32, 20, 14, 14, { S: STONE.white, color: 0xd2452f, chimney: 0.6, win: [[-0.5, 0.45], [0.45, 0.45]] }); });
    ([[4, -424, 40, 34, 2], [40, -428, 34, 32, 5], [49, -412, 24, 26, 7], [92, -432, 34, 30, 3], [-92, -440, 30, 34, 9], [-150, -420, 42, 40, 4], [170, -420, 44, 42, 8], [260, -400, 40, 38, 6]] as const).forEach(([X, z, h, w, seed], i) => { const p = ground(X, z); roundTree(k, `tree${i}`, { at: [p[0], p[1] - 2, z], h, w, trunk: 0.16, far: true, seed, wind: 0.6 }); });
    for (const [i, [X, Y, z, w]] of [[-150, 420, -900, 320], [140, 500, -1000, 380], [-330, 230, -1000, 330], [370, 270, -1000, 360]].entries()) cloud(k, `sky${i}`, { at: on(X, Y, z), w, h: w * 0.32, seed: i + 21, colors: [0xf7fbfa, 0xcfe3ea, 0x9fc4d6] });

    // ---- her
    const sleeve = (c: Clay, side: number, part: 'arm' | 'fore', col = LINEN, dark = LILAC) => {
      const ring = (_x: number, y: number) => (((y / 3) % 1) + 1) % 1 < 0.28 && y < -2.4 ? dark : col, long = (x: number, y: number, z: number) => { const f = ((Math.atan2(x * side, z) / 6.28319) * 6 + 0.2 + 0.03 * y) % 1; return (f + 1) % 1 < 0.2 && y > -18 && y < -3 ? dark : col; };
      if (part === 'arm') c.plate([[-21, 4, 4.2], [-17.4, 6.6, 6.8], [-10, 7, 7.2], [-4, 5, 5.2], [0, 2.4, 3]], long, { n: 9 });
      else { c.plate([[-14.6, 2.9, 3.1], [-9, 4, 4.3], [-2, 5.2, 5.4], [2.4, 4.4, 4.6]], ring, { n: 8 }); c.plate([[-17, 3.7, 3.9], [-14.4, 2.9, 3.1]], col, { n: 8 }); }
    };
    person(k, 'w', BUILT.w, { ...HER, skin: SKIN.fair, face: { mood: 'glad', brow: HAIR, lips: 0xb4544a }, hair: { style: 'curls', color: HAIR }, top: { color: LINEN, sleeves: 'tight', neck: 'round' }, skirt: { color: LINEN, len: 61, pleats: 13, flare: 0.75, lining: LILAC }, legs: { shoe: 'shoe', shoeColor: 0xc8372f }, hands: { L: 'fist', R: 'fist' }, apart: ['R'] });
    k.clay('w.armpuff', { parent: 'w.armR', group: 'w.armR', res: 2, turn: 0.2 }, (c) => sleeve(c, -1, 'arm')); k.clay('w.forepuff', { parent: 'w.foreR', group: 'w.armR', res: 2, turn: 0.2 }, (c) => sleeve(c, -1, 'fore'));
    k.clay('w.sash', { parent: 'w.body', group: 'w', res: 2 }, (c) => c.plate([[11.4, 8, 7.4], [13.6, 8.4, 7.6]], 0x5a4664, { n: 12 }));
    // The laurel: single leaves in pairs on the dark curls, from the brow down to the nape.
    k.clay('laurel', { parent: 'w.skull', group: 'laurel', at: [0, 12.6, -1.2], rot: [-16, 0, 0], res: 2, turn: 0.1, shadow: false }, (c) => {
      for (let i = 0; i < 15; i++) for (const e of [1, -1]) {
        const a = ((i + 0.5) / 15) * 340 + 10, s = a < 180 ? 1 : -1;
        c.at([Math.sin(a / 57.3) * 9.6, 0, Math.cos(a / 57.3) * 11.2], [0, a, 0], () => c.at([0, 0, 0], [0, 0, s * (90 - e * 38)], () => c.sheet(facet((u, v): V3 => [(u - 0.5) * 2.3 * Math.sin(Math.PI * (0.08 + 0.92 * v)), v * 4.6, 0.9 - Math.abs(u - 0.5) * 1.4 + 0.8 * Math.sin(v * 3)], 2, 3), 0.5, (u) => (u < 0.5 === e > 0 ? 0x7fae58 : 0x4b8344))));
      }
    });
    // The mantle: over both shoulders, down in front from the left one, and all down her back; dark within.
    const M = [[34.4, 6, 5.8, -0.6, 36, 306], [32.2, 10.8, 7.8, -0.4, 22, 322], [28.4, 17.4, 9.8, 0, 9, 326], [20, 20.6, 11.4, 0, 2, 304], [9, 19.4, 12, 0, -4, 240], [-12, 17, 12.8, 0, -7, 218], [-34, 17.8, 14.2, 0, -9, 214], [-50.6, 18.8, 15.6, 0, -10, 211]] as const, N = 30;
    k.clay('mantle', { parent: 'w.body', group: 'mantle', res: 0.8, turn: 0.25, wave: { from: [0, 10, 0], along: [0, -60, 0], amp: [0.5, 0, 0.9], cycles: 2, waves: 0.6 } }, (c) => c.sheet(facet((u, v): V3 => {
      const i = Math.round(u * N), j = Math.round(v * 7), [y, x, z, o, a, b] = M[j], q = ((a + (b - a) * u) * Math.PI) / 180, e = 1 + (i % 2 ? 1 : -1) * [0, 0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.07][j]; return [Math.sin(q) * x * e, y, o + Math.cos(q) * z * e];
    }, N, 7), 1.2, (u, v, side) => (side > 0 ? NIGHT : u > 0.955 && v > 0.42 ? ((v * 44) % 1 < 0.5 ? NIGHT : MANTLE) : MANTLE)));

    // ---- him
    person(k, 'm', BUILT.m, { ...HIM, skin: SKIN.warm, face: { mood: 'glad', brow: HAIR }, hair: { style: 'curls', color: HAIR }, top: { color: YELLOW, sleeve: LINEN, sleeves: 'tight', neck: 'none' }, legs: { color: 0xf0e29a, shoe: 'cuffed', shoeColor: 0xd3b070, sole: 0xa8744c }, hands: { L: 'fist', R: 'flat' }, apart: ['L'] });
    k.clay('tunic', { parent: 'm.body', group: 'm', res: 1.6, turn: 0.25 }, (c) => c.sheet(round([[33.8, 6, 5.6, -0.2], [31.8, 10.6, 7.8], [28, 13.4, 9.4], [19, 13.2, 9.8, 0.2], [9, 11.4, 9, 0.2], [3.6, 11.2, 8.8]], 20, 0.02), 1, (u, v) => clover(u * 74, v * 31)));
    k.clay('kilt', { parent: 'm.hips', group: 'm', res: 1.6, turn: 0.3 }, (c) => c.sheet(round([[6, 11, 8.8], [1.6, 12, 10], [-8, 15.4, 13.4], [-17.6, 18, 16]], 26, 0.085), 1.1, (u, v, side) => (side > 0 ? 0x8f6b3a : v > 0.955 ? CLOVER : clover(u * 92, v * 24 + 40))));
    k.clay('m.belt', { parent: 'm.body', group: 'm', at: [0, 5.4, 0.2], rot: [9, 0, 0], res: 2 }, (c) => c.plate([[-1.5, 12.8, 10.6], [1.5, 12.8, 10.6]], 0xe88f6c, { n: 16 }));
    k.clay('m.ruff', { parent: 'm.body', group: 'm.ruff', res: 2.4, turn: -1 }, (c) => c.plate([[31.6, 8.8, 8, 0, 0.6], [33.6, 7, 6.8, 0, 0.3], [35.2, 5.2, 5.2, 0, 0]], (x, _y, z) => ((((Math.atan2(x, z) / 6.28319) * 22) % 1) + 1) % 1 < 0.3 ? LILAC : LINEN, { n: 16 }));
    for (const s of ['L', 'R'] as const) {
      const e = s === 'L' ? 1 : -1;
      k.clay(`m.sleeve${s}`, { parent: `m.arm${s}`, group: s === 'L' ? 'm.armL' : 'm', res: 2, turn: 0.2 }, (c) => sleeve(c, e, 'arm')); k.clay(`m.under${s}`, { parent: `m.fore${s}`, group: s === 'L' ? 'm.armL' : 'm', res: 2, turn: 0.2 }, (c) => sleeve(c, e, 'fore'));
      k.clay(`m.cap${s}`, { parent: `m.arm${s}`, group: 'm.cap', res: 2, turn: 0.2 }, (c) => c.plate([[-8.6, 8.8, 8.8], [-3, 8.8, 8.8], [2.6, 6.2, 6.6], [4.6, 3, 3.6]], (x, y, z) => (y < -7.4 ? CLOVER : clover((Math.atan2(x, z) / 6.28319) * 52 + 200, y + 100)), { n: 9 }));
    }
    // The lowest curl at each nape would hang on a hair: this one holds it.
    for (const n of ['w', 'm']) k.clay(`${n}.nape`, { parent: `${n}.skull`, group: `${n}.hair`, res: 2, turn: 0.2 }, (c) => c.ball(0.2, 7, -8.6, [2.7, 2.8, 2.6], HAIR));
    wreath(k, 'roses', { parent: 'm.skull', leaf: 0x4f7a3c, flower: 0xd23a34, grow: 1.06, shadow: false });

    // ---- the cups, and what floats above them
    cup(k, 'hers', { at: [HERS[0], HERS[1] + 2.6, HERS[2]], h: CUP, wide: 1.0, water: 0.8, liquid: 0xb23a48 }); cup(k, 'his', { at: [HIS[0], HIS[1] + 2.6, HIS[2]], h: CUP, wide: 1.0, water: 0.8, liquid: 0xb23a48 });
    caduceus(k, 'cad', { at: on(4, 216, -24), h: 129, lion: 0xe2532f });
    k.clay('glint', { at: [(HERS[0] + HIS[0]) / 2, HERS[1] + 44, 24], ink: false, shadow: false, res: 2, shade: 0 }, (c) => star(c, 4, 15, 2.4, 0xffffff, 0xfff3c0, 1));
    k.clay('petal', { at: FROM, res: 2.4, shadow: false }, (c) => c.sheet(facet((u, v): V3 => [(u - 0.5) * 11 * Math.sin(Math.PI * (0.16 + 0.7 * v)), (v - 0.5) * 11, Math.abs(u - 0.5) * 4], 2, 4), 0.8, (_u, _v, side) => (side > 0 ? 0xea4a3e : 0xf0857a)));
  },
  tick(r: Rig, time) {
    const t = held(time, DRAWINGS), sec = t * LOOP, breath = wave(t, 4), now = scene(sec, breath), play = (rows: readonly (readonly number[])[]) => keys(t, rows.map(([a, ...v]) => [a / LOOP, ...v])), during = (a: number, b: number) => sec > a - 0.01 && sec < b - 0.01;
    strike(r, 'w', BUILT.w, now.w); strike(r, 'm', BUILT.m, now.m);
    r.move('hers', now.a[0] - HERS[0], now.a[1] - HERS[1], 0); r.turn('hers', 0, 0, -now.q); r.move('his', now.b[0] - HIS[0], now.b[1] - HIS[1], now.b[2] - HIS[2]); r.turn('his', 0, 0, now.q);
    const down = during(3.2, 4); // eyes lowered to the cup
    for (const [n, at, kissing] of [['w', [0.25, 2.5, 4.75, 7.5, 9.5], false], ['m', [0.5, 2.75, 4.5, 8, 9.88], during(5.63, 6.88)]] as const) { const shut = down || kissing || at.some((a) => during(a, a + 0.13)); r.show(`${n}.blink`, shut); r.show(`${n}.face`, !shut); }
    // The ring of the cups, and the lion's answer: to that, and to the kiss.
    const g = (sec - 1.24) / 0.6, s = g <= 0 || g >= 1 ? 0 : g < 0.3 ? 0.6 + 2 * g : 1.2 * (1 - g) / 0.7; r.show('glint', s > 0.05); r.scale('glint', Math.max(0.1, s)); r.turn('glint', 0, 0, 40 * g);
    const beat = (late: number) => keys((((sec - late) / LOOP) % 1 + 1) % 1, [[0, 0], [1.3, 0], [1.62, 26], [1.95, -20], [2.35, 13], [2.7, -7], [3.2, 0], [5.9, 0], [6.2, 28], [6.5, -22], [6.8, 24], [7.1, -16], [7.5, 10], [7.9, -4], [8.4, 0]].map(([a, v]) => [a / LOOP, v]))[0];
    const [lift, nod] = play([[0, 0, 0], [1.6, 0, -1], [2.05, 9, 1.6], [2.7, 3, 1.6], [3.6, 0, 0.4], [4.4, 0, 0], [5.7, 0, 1.4], [6.15, -2, 1.8], [6.55, 9, 0], [6.8, 6, 0], [7.15, 13, -1], [7.8, 4, 0], [8.7, 0, 0]]);
    for (const [id, e] of [['L', 1], ['R', -1]] as const) { r.turn(`cad.wings.arm${id}`, 0, -e * 2 * wave(t, 2, 0.2), e * (3 * wave(t, 2) + beat(0))); r.turn(`cad.wings.hand${id}`, 0, 0, e * (3 * wave(t, 2, -0.17) + 0.8 * beat(0.13))); }
    r.move('cad', 0, 1.6 * wave(t, 2, 0.1) + lift, 0); r.turn('cad', 0, 5 * wave(t, 1), 0); r.turn('cad.head', 5 * nod, 0, 0);
    // The petal: in his wreath, through the air, on her wine.
    const u = clamp((sec - FALL) / (LAND - FALL)), w = Math.sin(u * 13) * (1 - u) ** 0.4, home = sec > UNDER + 0.7, wet = sec >= LAND && !home, A = now.a, k = now.q / 57.3;
    const from = home || u <= 0 ? ROSE(now.m) : ROSE(scene(FALL, breath).m), into: V3 = [A[0] + 2 + WINE * Math.sin(k), A[1] + WINE * Math.cos(k) + 0.8, A[2] + 4];
    const bob = wet ? 0.5 * wave(t, 9) - 2.6 * smooth(UNDER, UNDER + 0.6, sec) : 0, p: V3 = home || u <= 0 ? from : [from[0] + (into[0] - from[0]) * u ** 1.15 + 6 * w, from[1] + (into[1] - from[1]) * u ** 1.5 + 10 * Math.sin(Math.PI * Math.min(1, u * 1.6)) * (1 - u) + bob, from[2] + (into[2] - from[2]) * u + 5 * Math.sin(u * Math.PI)];
    r.show('petal', sec < UNDER + 0.6 || home); r.scale('petal', home ? 0.1 + 0.35 * smooth(UNDER + 0.7, GROWN, sec) : 0.45 + 0.55 * smooth(0, 0.3, u));
    r.move('petal', p[0] - FROM[0], p[1] - FROM[1], p[2] - FROM[2]); if (home || u <= 0) r.turn('petal', 0, 0, 40); else r.turn('petal', 50 * w - 84 * u * u, 40 * w, 40 + 60 * w + (wet ? 6 * wave(t, 5) : 0));
    for (let i = 0; i < 4; i++) r.move(`sky${i}`, 22 * wave(time, 1, i * 0.27), 0);
    r.camera(4 * wave(time, 1), 2 * wave(time, 2, 0.3), 0);
  },
  audio: { root: 'D3', scale: 'major', space: 0.4, layers: [{ type: 'breeze', gain: 0.35 }, { type: 'harp', gain: 0.28 }, { type: 'pad', gain: 0.14, tone: 0.5 }], events: [{ type: 'glass', gain: 0.4, at: 1.26 / LOOP }, { type: 'whoosh', gain: 0.34, at: [1.42, 5.95, 6.55].map((a) => a / LOOP) }, { type: 'splash', gain: 0.14, at: LAND / LOOP }] },
});
