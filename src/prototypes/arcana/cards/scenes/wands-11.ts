/**
 * Page of Wands. He looks up at a staff as if it were about to speak, and it does: his eyes climb the wood, and wherever they rest
 * a curled shoot unrolls into a leaf; then a gust of desert wind takes his cloak, and the leaves roll up again.
 * Kept from Smith's card: the lilac hat tipped back with its red feather, sandy curls, the olive cloak with its red lining thrown
 * over the chest and the raised arm, the yellow tunic strewn with black salamanders, red hose, boots with flame-cut cuffs, one hand
 * high and one hand low on the red staff, dunes drawn in long lines, three pyramids, a plain pale sky.
 */
import { curve, facet, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash, mix, noise } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, wave } from '../../engine/kit';
import { moveSalamander, salamander } from '../../models/creatures';
import { boulders, cloud, tuft } from '../../models/nature';
import { idle, level, person, reach, spot, strike, type Place, type Pose } from '../../models/people';
import { tri } from '../../models/plants';
import { face4, LEAF, wand } from '../../models/regalia';

const LOOP = 12, DRAWINGS = 96, H = 341, TILT = 4, S = 2.44;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, TILT);
const OLIVE = 0xb8a254, SHADE = 0x86743c, LINE = 0x43361f, RED = 0xcf3f30, TUNIC = 0xf0dc6a, BLACK = 0x2b1d27, HOSE = 0xdc4632, HAIR = 0xe3a13f, BOOT = 0xc3a552;
const FLOOR = at(0, 11, 0)[1];

// ---- the staff: its foot on the sand, its head a little toward us
const FOOT: V3 = [at(54, 17, -30)[0], FLOOR, -30], HEAD = at(49, 313, 14), LONG = Math.hypot(HEAD[0] - FOOT[0], HEAD[1] - FOOT[1], HEAD[2] - FOOT[2]);
const UP: V3 = [(HEAD[0] - FOOT[0]) / LONG, (HEAD[1] - FOOT[1]) / LONG, (HEAD[2] - FOOT[2]) / LONG];
/** The place on the staff that shows at height y of the card, and how far up the wood that is. */
const along = (y: number): number => { let a = 0, b = LONG; for (let i = 0; i < 24; i++) { const m = (a + b) / 2, z = FOOT[2] + UP[2] * m; if (FOOT[1] + UP[1] * m < at(0, y, z)[1]) a = m; else b = m; } return a; };
const onStaff = (y: number): V3 => { const l = along(y); return [FOOT[0] + UP[0] * l, FOOT[1] + UP[1] * l, FOOT[2] + UP[2] * l]; };

// ---- the page
const PLACE: Place = { at: [0, FLOOR, -4], rot: [0, 60, 0], scale: S };
/** nod: how far his chin comes down from where Smith drew it. lean: back from the hips. */
const act = (nod: number, lean: number): Pose => {
  let p: Pose = { body: [-8 + lean, 0, 0] };
  p = { ...p, head: level('p', p, PLACE, 'body', [0, 0, 0], [-17 + nod, 78, 0]).rot };
  p = reach(p, PLACE, 'footR', [at(-14, 20, 12)[0], FLOOR + 13.6, 12], { bend: [1, 0, 0.3] }); p = reach(p, PLACE, 'footL', [at(13, 26, -20)[0], FLOOR + 13.6, -20], { bend: [1, 0, 0.2] });
  p = reach(p, PLACE, 'handR', onStaff(199), { grip: UP, bend: [-0.5, -1, 0.6] }); p = reach(p, PLACE, 'handL', onStaff(273), { grip: UP, bend: [0.05, -0.8, 0.7] });
  return { ...p, footR: level('p', p, PLACE, 'shinR', [0, 0, 0], [0, 46, 0]).rot, footL: level('p', p, PLACE, 'shinL', [0, 0, 0], [0, 58, 0]).rot };
};
const POSE = act(0, 0);

/** Black salamanders curled up nose to tail, strewn over yellow; x, y in units of the cloth. */
const beasts = (x: number, y: number): number => {
  const T = 9.8, row = Math.floor(y / T), X = x / T + (row & 1 ? 0.5 : 0), col = Math.floor(X), a = (X - col - 0.5) * T + (hash(col, row, 3) - 0.5), b = (y / T - row - 0.5) * T + (hash(col, row, 5) - 0.5);
  const r = Math.hypot(a, b), f = (((Math.atan2(b, a * (hash(col, row, 9) > 0.5 ? 1 : -1)) / 6.2832 + hash(col, row, 7)) % 1) + 1) % 1;
  // A spiral of a turn and a half: head outside, a flaming crest along the back, tail thinning away in the middle.
  if (Math.hypot(r - 3.7, (((f + 0.5) % 1) - 0.47) * 22) < 1.25) return BLACK;
  for (const w of [f, f + 1]) { const u = w / 1.45, q = 3.7 - 2.9 * u ** 1.25, half = 0.95 * (1 - u) ** 0.8 + 0.12; if (u < 1 && Math.abs(r - q) < half) return BLACK; if (w < 0.72 && w > 0.1 && r > q && r - q < half + 1.35 * Math.max(0, 1 - Math.abs(((w * 9) % 1) - 0.5) * 2.5)) return BLACK; }
  return TUNIC;
};

// ---- leaves
/** One leaf in the plane of the picture, from the origin up; curl 1 = rolled up like a fern, 0 = open. */
const frond = (c: Clay, l: number, curl: number, col = LEAF): void => {
  const n = 7, rib: V3[] = [[0, 0, 0]], dir: P2[] = []; let a = -0.25 * curl;
  for (let i = 0; i < n; i++) { const s = (l / n) * (1 - 0.72 * curl * (i / n)), [x, y] = rib[i]; a += curl * (0.35 + 0.2 * i); dir.push([Math.sin(a), Math.cos(a)]); rib.push([x + Math.sin(a) * s, y + Math.cos(a) * s, 0.9 * Math.sin((i + 1) / n * Math.PI)]); }
  dir.push(dir[n - 1]);
  const half = (i: number) => l * (0.21 - 0.12 * curl) * Math.sin(Math.PI * Math.min(1, 0.06 + i / n) ** 0.8) ** 0.9, dark = mix(col, 0x1f4a3a, 0.42);
  for (const s of [1, -1]) for (let i = 0; i < n; i++) { const e = (j: number): V3 => [rib[j][0] + dir[j][1] * s * half(j), rib[j][1] - dir[j][0] * s * half(j), rib[j][2] - 0.4 * half(j)]; face4(c, rib[i], e(i), rib[i + 1], e(i + 1), s > 0 ? dark : col); }
};
/** Smith's sprigs, from the ground up: height on the card, side of the wood, how far the twig rises, its small leaves [turn, size], and the shoots that open under his eyes [turn, size, curls to]. */
const SPRIGS: readonly { y: number; s: 1 | -1; tip: P2; leaves: readonly P2[]; shoots: readonly (readonly [number, number, 1 | -1])[] }[] = [
  { y: 76, s: -1, tip: [-5, 5], leaves: [[-8, 1], [-84, 0.85]], shoots: [[-38, 1, -1]] },
  { y: 94, s: 1, tip: [6, 3], leaves: [[18, 1], [112, 0.85]], shoots: [[54, 1.05, 1]] },
  { y: 241, s: 1, tip: [5, 2], leaves: [[8, 1], [60, 0.9], [128, 0.85]], shoots: [[34, 1.1, 1], [92, 0.95, 1]] },
  { y: 295, s: 1, tip: [4, 3], leaves: [[14, 0.9], [96, 0.85]], shoots: [[42, 1.25, 1], [98, 1, 1]] },
  { y: 297, s: -1, tip: [-8, 6], leaves: [[4, 1.1], [-66, 1], [-142, 0.9]], shoots: [[-24, 1.35, -1], [-96, 1.15, -1]] },
];
/** When his eyes come to each of them. */
const SEEN = [0.235, 0.265, 0.35, 0.43, 0.46], CURLS = [1, 0.5, 0];

// ---- the desert
/** The land sinks away with distance as the horizon of the card asks. */
const lie = (z: number): number => (z > -46 ? 9 + 0.283 * Math.min(0, -z) * (z > 0 ? 0 : 1) : 22 + 38 * (1 - Math.exp((z + 46) / 260)));
const sand = (x: number, z: number): number => {
  const d = z > -46 ? FLOOR : at(0, lie(z), z)[1], out = ease((Math.abs(x) - 150) / 300);
  return d + 5 * ease((-z - 60) / 200) * (noise(x / 150 + 4, z / 90) - 0.5) + out * 34 * noise(x / 210 + 9, z / 160 + 2) * ease((420 - z) / 500);
};
const dunes = (x: number, z: number): number => {
  // Long wavering lines, closer together with distance, and darker sand between some of them.
  const s = (z > -46 ? (60 - z) / 24 : 4.4 + (lie(z) - 22) / 5) + 1.5 * noise(x / 95 + 3, z / 60) + 0.5 * noise(x / 24, z / 30 + 5), i = Math.floor(s), f = s - i, gap = noise(x / 60 + i * 7, i * 3.1) > 0.36;
  return f < (z > -120 ? 0.17 : 0.13) && gap ? 0x7c3322 : hash(i, 8) > 0.62 ? 0xc96a35 : hash(i, 8) > 0.3 ? 0xe28746 : 0xee9a50;
};
/** Two faces of a pyramid, a corner toward us, with the courses of its stone. */
const pyramid = (c: Clay, w: number, h: number, light: number, dark: number): void => {
  const A: V3 = [0, h, 0], L: V3 = [-w, 0, 0], F: V3 = [w * 0.24, 0, w * 0.8], R: V3 = [w, 0, 0], mid = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  tri(c, L, F, A, light); tri(c, F, R, A, dark);
  for (const [a, b, col, n] of [[L, F, mix(light, 0x9a4a24, 0.55), 5], [F, R, mix(dark, 0x7c3322, 0.55), 6]] as const) for (let i = 1; i < n; i++) { const t = i / n + 0.05 * hash(i, n), u0 = 0.5 * hash(i, 3, n), u1 = u0 + 0.3 + 0.2 * hash(i, 5, n), P = mid(a, A, t), Q = mid(b, A, t), p = mid(P, Q, u0), q = mid(P, Q, u1), up = 0.012 * h; tri(c, [p[0], p[1], p[2] + 0.5], [q[0], q[1], q[2] + 0.5], [(p[0] + q[0]) / 2, p[1] + up * 1.6, p[2] + 0.3], col); }
};

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT); k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xeedcb4], [-0.14, 0xd6e6e2], [0, 0xc2e2ea], [0.3, 0xaedbe8], [1, 0x86c4da]] });
    k.light({ dir: [0.42, 0.62, 0.66], tones: 'day', ink: 0.62, area: { r: 220, at: [0, 140, 0] }, fog: { color: 0xeedcb8, near: 900, far: 3000, max: 0.4 } });
    k.world({ eye: [-14, 158, 560], at: [2, 166, 0], fit: [236, 352], yaw: 40, pitch: [-7, 34] });

    k.land({ rect: [-1200, -1100, 1200, 460], cell: 12, texel: 1.5, height: sand, color: dunes });
    // Three pyramids, as printed; more of them out in the haze to either side.
    const stand = (n: string, X: number, top: number, foot: number, w: number, z: number, light: number, dark: number, of?: string) => {
      const b = at(X, foot, z), t = at(X, top, z), h = t[1] - b[1];
      if (of) k.copy(n, of, { at: b, scale: h / 100, group: n, ink: 'soft' }); else k.clay(n, { at: b, res: 0.5, ink: 'soft', turn: 0.2, shade: 0.7 }, (c) => pyramid(c, (w * 760 + w * -z) / 760, h, light, dark));
    };
    stand('py0', 37, 89, 47, 74, -760, 0xeb8d48, 0xd06a34); stand('py1', 77, 87, 50, 50, -860, 0xf6b45c, 0xe08a42); stand('py2', 98, 84, 50, 46, -960, 0xf8bf6c, 0xe6964c);
    stand('py3', -190, 96, 50, 56, -800, 0xf6b45c, 0xd9783a); stand('py4', -262, 82, 50, 44, -940, 0xf8bf6c, 0xe08a42); stand('py5', 214, 104, 48, 70, -780, 0xf2a352, 0xd06a34); stand('py6', 330, 86, 50, 48, -940, 0xf8bf6c, 0xe08a42);
    for (const [i, [x, y, z, w]] of [[-60, 590, -1000, 620], [260, 640, -1100, 700], [-520, 420, -1000, 640], [620, 380, -1000, 600]].entries()) cloud(k, `wisp${i}`, { at: [x, y, z], w, h: w * 0.08, res: 0.16, kind: 'wisp', seed: 5 + i, flip: i % 2 > 0, colors: [0xe6f2ee, 0xcfe6e8, 0xbfdce2] });
    for (const [i, [x, z, w, h]] of [[-168, 40, 66, 34], [196, 10, 74, 44], [-300, -60, 90, 60]].entries()) boulders(k, `rock${i}`, { at: [x, sand(x, z) - 5, z], w, h, d: w * 0.7, n: 3, seed: 4 + i, colors: [0xc4804c, 0x7e4038] });
    for (const [i, [x, z]] of [[-122, 60], [232, 60], [-240, 0], [150, -60], [-150, -120]].entries()) tuft(k, `tuft${i}`, { at: [x, sand(x, z) - 1, z], h: 20, seed: i, color: i % 2 ? 0x9a8a44 : 0x7f8044 });
    salamander(k, 'newt', { at: [-172, sand(-168, 40) + 24, 62], rot: [0, -24, 0], scale: 0.85, colors: [0x2f2430, 0xf5b840] });

    // ---- the page of wands
    person(k, 'p', POSE, {
      ...PLACE, age: 'young', skin: 0xeba679, face: { mood: 'calm', brow: 0x8a5426, gaze: true }, hair: { style: 'none', color: HAIR },
      top: { color: TUNIC, sleeves: 'tight', neck: 'high', paint: (x, y, z) => beasts(Math.atan2(x, z) * 10 + 40, y + 60) },
      legs: { color: HOSE, shoe: 'none' }, hands: { L: 'fist', R: 'fist' },
    });
    // The skirt of the tunic, in stiff pleats.
    k.clay('pleats', { parent: 'p.hips', group: 'p', res: 1.7, turn: 0.3, wave: { from: [0, 0, 0], along: [0, -20, 0], amp: [0.9, 0, 0.5], cycles: 5, waves: 0.4 } }, (c) => c.sheet(facet((u, v) => {
      const i = Math.round(u * 28) % 28, a = ((i + 0.5) / 28 + 0.5) * Math.PI * 2, q = 10.6 + 4 * v ** 0.8 + (i % 2 ? 0.7 : -0.7) * (0.3 + 0.9 * v); return [Math.sin(a) * q, 5 - v * (23.4 + (i % 2 ? 0.6 : 0) + 0.7 * Math.sin(i * 1.9)), Math.cos(a) * q * 0.92];
    }, 28, 3), 1, (u, v, side) => (side > 0 ? 0x8a6c34 : v > 0.2 && (u * 7 + 0.1) % 1 < 0.035 ? BLACK : beasts(u * 82, 60 - v * 24))));
    for (const s of ['L', 'R'] as const) {
      k.clay(`boot${s}`, { parent: `p.shin${s}`, group: 'p', res: 1.6, soft: 0.5 }, (c) => c.plate([[-30, 2.7, 3.2], [-17, 3.6, 4.1, 0, -0.5], [-9, 4.3, 4.7, 0, -0.6]], BOOT, { n: 8 }));
      k.clay(`shoe${s}`, { parent: `p.foot${s}`, group: 'p', res: 1.6, soft: 0.5 }, (c) => c.profile([[-3.8, -5.4], [-3.6, 2.6], [2.6, 3], [6.4, -1.4], [11.4, -4], [13.4, -5.2], [13.4, -5.6]], (x, z) => Math.abs(x) - 3 + Math.max(0, z - 4) * 0.26, BOOT));
      // The boots: a yellow lining turned down and cut into flames.
      k.clay(`cuff${s}`, { parent: `p.shin${s}`, group: 'p', res: 2, turn: 0.2 }, (c) => c.sheet(facet((u, v) => { const i = Math.round(u * 18) % 18, a = (i / 18) * Math.PI * 2, q = 4.8 + 0.9 * v ** 0.7; return [Math.sin(a) * q, -11 - v * (i % 2 ? 4.4 : 9.4 + 1.6 * Math.sin(i * 2.1)), Math.cos(a) * q * 1.06 - 0.5]; }, 18, 2), 0.9, (u, v, side) => (side > 0 ? 0x8a6c34 : v > 0.3 && Math.abs(((u * 9 + 0.18 * Math.sin(v * 11)) % 1) - 0.5) < 0.09 ? BLACK : TUNIC)));
      // Fingers round the staff: seen from the back on the near hand, closing toward us on the far one.
      const out = -1; k.clay(`grip${s}`, { parent: `p.hand${s}`, group: 'p', res: 3 }, (c) => { for (const [i, z] of [-1.9, -0.2, 1.5].entries()) c.tube([[out * 2.75, -2.6 - i * 0.2, z + 0.3], [out * 3.05, -5, z], [out * 2.5, -7.1, z - 0.2]], [0.2, 0.34, 0.3], 0x7a3a30); });
      // The far arm is wrapped in the cloak.
      if (s === 'L') { k.clay('wrap', { parent: 'p.armL', group: 'cloak', res: 1.6 }, (c) => c.plate([[-20, 4.2, 4.6], [-8, 4.6, 5], [1, 4.4, 4.8]], OLIVE, { n: 7 })); k.clay('wrist', { parent: 'p.foreL', group: 'cloak', res: 1.6 }, (c) => { c.plate([[-14.5, 3.6, 4], [-8, 4.2, 4.6], [2, 4.4, 4.8]], OLIVE, { n: 7 }); c.tint(() => { for (const y of [-11.5, -7, -2]) c.tube(Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * 6.2832; return [Math.sin(a) * 4.3, y + 1.6 * Math.cos(a + y), Math.cos(a) * 4.7]; }), 0.55, LINE); }); }); continue; }
      // A full sleeve over the near one, gathered at a loose cuff.
      const skin = (c: Clay, r: readonly (readonly number[])[]) => c.plate(r, (x, y, z) => beasts(Math.atan2(x, z) * 5.6 + 22, y + 44), { n: 9 });
      k.clay(`up${s}`, { parent: `p.arm${s}`, group: 'p', res: 2, soft: 0.5 }, (c) => skin(c, [[-21, 4.4, 4.8], [-14, 5.6, 6], [-5, 5.4, 5.8], [1, 4.6, 5], [3, 2.6, 3.4]]));
      k.clay(`low${s}`, { parent: `p.fore${s}`, group: 'p', res: 2, soft: 0.5 }, (c) => { skin(c, [[-14.4, 3.2, 3.5], [-9, 4.8, 5.2], [-2, 5.6, 6], [3, 4.4, 4.8]]); c.sheet(facet((u, v) => { const i = Math.round(u * 12) % 12, a = (i / 12) * Math.PI * 2, q = 3 + 1.3 * v; return [Math.sin(a) * q, -14 - v * (i % 2 ? 2 : 3.8), Math.cos(a) * q]; }, 12, 1), 0.8, TUNIC); });
    }
    // The tunic is girt: a roll of gathered cloth over the belt.
    k.clay('girdle', { parent: 'p.body', group: 'p', res: 2, soft: 0.5 }, (c) => { c.plate([[2, 10, 9], [5, 11.4, 10.2], [8.4, 10.6, 9.2], [12, 9, 7.4]], (x, y, z) => beasts(Math.atan2(x, z) * 11 + 40, y + 70), { n: 14 }); c.tint(() => { for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832; c.limb([Math.sin(a) * 11, 2.6 + 0.6 * (i % 2), Math.cos(a) * 10], [Math.sin(a + 0.16) * 11.2, 5.6 + (i % 3) * 0.6, Math.cos(a + 0.16) * 10.2], 0.42, 0.2, BLACK); } }); });
    // His scarf fills the gap under the chin: olive like the cowl, a white collar there reads as a beard.
    k.clay('collar', { parent: 'p.body', group: 'p', res: 2.2, turn: 0.2 }, (c) => c.sheet(facet((u, v) => { const i = Math.round(u * 12) % 12, a = (i / 12) * Math.PI * 2, q = 5.2 - 1.2 * v; return [Math.sin(a) * q, 32.6 + v * (i % 2 ? 4.4 : 3.2), Math.cos(a) * q - 0.6]; }, 12, 1), 0.7, mix(OLIVE, BLACK, 0.18)));

    // Hat, feather and curls.
    k.pivot('hat', { parent: 'p.skull', at: [0, 12.2, -1.8], rot: [-6, 0, 0], group: 'hat' });
    k.clay('felt', { parent: 'hat', res: 2.2, soft: 0.6, turn: 0.15 }, (c) => {
      const lit = 0xcfc3c6, dim = 0x9d8f9c;
      c.sheet((u, v) => { const a = u * Math.PI * 2, q = 6.4 + 5 * v; return [Math.sin(a) * q * 0.92, 0.4 + 2.2 * v ** 3 - 1.2 * Math.cos(a) * v, Math.cos(a) * q * 1.04]; }, 1.1, (_u, v, side) => (side > 0 ? dim : v > 0.86 ? dim : lit));
      c.plate([[0, 7.6, 8.4], [2.6, 7.8, 8.5], [5.8, 7.2, 7.8], [8, 5.6, 6], [9.2, 2.8, 3]], lit, { n: 14 });
      c.tint(() => { c.plate([[0.2, 8.4, 9.2], [2, 8.5, 9.3]], 0x4a3a48, { n: 14 }); for (let i = 0; i < 7; i++) c.at([0, 0, 0], [0, -150 + i * 13, 0], () => c.limb([0, 3.4, 9], [0, 7.4 - (i % 3), 8], 0.34, 0.22, 0x4a3a48)); });
    });
    k.clay('plume', { parent: 'hat', at: [-5.4, 1.6, 5.8], rot: [16, 0, 0], group: 'hat', res: 2.4, turn: -0.3, wave: { from: [0, 0, 0], along: [0, 13, 0], amp: [0.6, 0, 1.6], cycles: 6, waves: 0.4 } }, (c) => {
      const P: V3[] = [[0, -1, 0], [0, 4.4, 0.9], [0, 9, 0.7], [0, 12.6, -1.2], [0, 14.4, -4.6]], w = [0.5, 2, 2.2, 1.5, 0.1];
      for (let i = 0; i < 4; i++) for (const s of [1, -1]) face4(c, P[i], [s * 0.3, P[i][1] + 0.2 * s, P[i][2] + s * w[i]], P[i + 1], [s * 0.3, P[i + 1][1] + 0.4 * s, P[i + 1][2] + s * w[i + 1]], s > 0 ? 0xd9482f : 0xa82c2a, [-1, 0, 0]);
    });
    k.clay('curls', { parent: 'p.skull', group: 'p', res: 2.4, soft: 0.5, turn: 0.15 }, (c) => {
      c.plate([[1.6, 5.4, 4, 0, -4.6], [6, 6.6, 6, 0, -3], [13, 6.2, 7, 0, -1.6]], mix(HAIR, 0x5a2c1c, 0.4), { n: 10 });
      for (const s of [-1, 1]) for (const [i, [z, y0, l]] of ([[2.6, 12.8, 7], [0.4, 13, 10.4], [-2.2, 13, 12.4], [-4.8, 13, 13], [-7, 12.6, 12.4], [-8.8, 12, 10.6]] as const).entries()) {
        const x = s * [5.4, 6.4, 6.6, 6.2, 4.8, 2.4][i], p: V3[] = [];
        for (let j = 0; j < 6; j++) p.push([x + s * (j & 1 ? 0.8 : -0.1), y0 - (l * j) / 5, z + (j & 1 ? 1 : -0.9) - (j === 5 ? 1.2 : 0)]);
        c.tube(p, [1, 1.5, 1.6, 1.7, 1.5, 0.5], i & 1 ? 0xf4c468 : 0xd9943a);
      }
      // One more down the middle of the back.
      c.tube([0, 1, 2, 3, 4, 5].map((j): V3 => [j & 1 ? 0.9 : -0.9, 11.6 - 2 * j, -10.2 + (j & 1 ? 0.5 : 0) + (j === 5 ? 1.2 : 0)]), [1, 1.5, 1.7, 1.7, 1.4, 0.5], 0xd9943a);
    });

    // ---- the cloak, cut to the picture: every point is a place on the card. Its origin is the near shoulder.
    const O = at(-18, 240, 4), B = spot(POSE, PLACE, 'body'), hang = level('p', POSE, PLACE, 'body'), q = (X: number, Y: number, z: number): V3 => { const p = at(X, Y, z); return [(p[0] - O[0]) / S, (p[1] - O[1]) / S, (p[2] - O[2]) / S]; };
    k.pivot('level', { parent: 'p.body', rot: hang.rot }); k.pivot('cloak', { parent: 'level', at: [(O[0] - B[0]) / S, (O[1] - B[1]) / S, (O[2] - B[2]) / S], group: 'cloak' });
    const TOP: V3[] = [[-15, 236, 36], [-27, 240, 30], [-36, 238, 12], [-37, 238, -8], [-28, 244, -22], [-10, 248, -28], [8, 248, -32]], MID: V3[] = [[-18, 165, 40], [-30, 165, 33], [-41, 165, 13], [-43, 165, -8], [-34, 165, -27], [-14, 165, -36], [10, 165, -38]], HEM: V3[] = [[-19, 91, 42], [-31, 88, 37], [-45, 82, 14], [-48, 78, -8], [-38, 69, -30], [-17, 63, -40], [12, 63, -42]];
    const three = (a: V3, b: V3, c: V3, v: number): V3 => [0, 1, 2].map((i) => a[i] * (1 - v) * (1 - 2 * v) + 4 * b[i] * v * (1 - v) + c[i] * v * (2 * v - 1)) as unknown as V3;
    k.clay('mantle', { parent: 'cloak', res: 1.2, turn: 0.25, wave: { from: [0, 0, 0], along: [0, -64, 0], amp: [2.6, 0, 1.2], cycles: 5, waves: 0.9 } }, (c) => c.sheet(facet((u, v) => {
      const n = 26, i = Math.round(u * n), w = (i / n) * 6, p = three(curve(TOP, w), curve(MID, w), curve(HEM, w), v), a = curve(MID, Math.min(5.95, w)), b = curve(MID, Math.min(6, w + 0.05)), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, out = (i & 1 ? 1 : -1) * (0.6 + 3.4 * v) * (0.7 + 0.5 * hash(i, 4));
      return q(p[0] + ((b[2] - a[2]) / l) * out, p[1] - (i & 1 ? 0 : 2.4 * v), p[2] - ((b[0] - a[0]) / l) * out);
    }, 26, 5), 1.2, (u, v, side) => { const f = (u * 13) % 1; return side < 0 ? RED : f > 0.44 && f < 0.56 && v > 0.08 ? LINE : u > 0.42 && hash(Math.floor(u * 13), 6) > 0.4 ? SHADE : f < 0.5 ? OLIVE : 0xa38f48; }));
    // Its front edge turned back: a long red stripe down his side.
    k.clay('stripe', { parent: 'cloak', res: 1.6, turn: 0.2, wave: { from: [0, -10, 0], along: [0, -52, 0], amp: [1.6, 0, 1.4], cycles: 5, waves: 0.8 } }, (c) => c.sheet(facet((u, v) => q(-23.4 + 6.6 * u + (v > 0.9 ? 1.4 * (u - 0.3) : 0) - v, 219 - v * (124 + 5 * u), 44 + 2.4 * Math.sin(u * 3) + (Math.round(v * 6) % 2) * 0.8), 3, 6), 1, (u, v) => (Math.abs(u - 0.5 - 0.1 * Math.sin(v * 9)) < 0.07 && v > 0.12 ? 0x8a2024 : RED)));
    // Thrown over the chest and the raised arm, in long folds.
    const OVER: V3[] = [[-34, 240, -16], [-26, 250, 6], [-13, 255, 20], [4, 251, 24], [18, 245, 18], [28, 244, 12], [36, 253, 11], [46, 268, 10]], UNDER: V3[] = [[-41, 228, -14], [-35, 212, 34], [-19, 216, 48], [0, 219, 47], [14, 211, 42], [27, 201, 32], [35, 198, 18], [46, 238, 8]];
    k.clay('cowl', { parent: 'cloak', res: 1.8, turn: 0.2, wave: { from: [0, 4, 0], along: [6, -16, 0], amp: [0.3, 0.5, 0.8], cycles: 5, waves: 0.5 } }, (c) => c.sheet(facet((u, v) => {
      const w = u * 7, a = curve(OVER, w), b = curve(UNDER, w), j = Math.round(v * 8), z = (j & 1 ? 3.6 : -0.6) * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.1)));
      return q(a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v - (j & 1 ? 1.6 : 0), a[2] + (b[2] - a[2]) * v ** 0.7 + z);
    }, 16, 8), 1.2, (u, v, side) => { const f = (v * 4) % 1; return side > 0 && u < 0.8 ? RED : f > 0.86 || f < 0.05 ? LINE : f > 0.5 ? 0xa38f48 : hash(Math.floor(v * 4), Math.floor(u * 5)) > 0.75 ? 0xcab565 : OLIVE; }));
    // What hangs from that arm shows its lining.
    const EDGE: V3[] = [[46, 250, -2], [45, 228, -5], [42, 188, -10], [38, 152, -14], [32, 124, -18]];
    k.clay('wing', { parent: 'cloak', res: 1.6, turn: 0.25, wave: { from: [16, 0, 0], along: [0, -46, 0], amp: [2.4, 0, 1], cycles: 5, waves: 0.8, phase: 0.2 } }, (c) => c.sheet(facet((u, v) => {
      const e = curve(EDGE, v * 4), i = Math.round(u * 6), x = 16 + (e[0] - 16) * u; return q(x, e[1] - (1 - u) * (v < 0.1 ? 18 : 4) - (i & 1 ? 2 : 0) * v, e[2] - 8 * (1 - u) + (i & 1 ? 3 : -1.4) * (0.3 + v));
    }, 6, 5), 1.1, (u) => (u > 0.9 ? OLIVE : (u * 3) % 1 > 0.42 && (u * 3) % 1 < 0.56 ? 0x7c1c22 : (u * 3) % 1 < 0.5 ? RED : 0xb03028)));

    // ---- the staff and what grows on it
    k.pivot('staff', { at: FOOT, rot: [Math.atan2(UP[2], UP[1]) * 57.3, 0, -Math.asin(UP[0]) * 57.3], group: 'wand' });
    wand(k, 'wand', { parent: 'staff', group: 'wand', length: LONG, thick: 3.9, grip: 0, leaves: 0, seed: 4, wood: 0xc24a30, bend: 1.4 });
    SPRIGS.forEach(({ y, s, tip, leaves, shoots }, i) => {
      const n = `sprig${i}`; k.pivot(n, { parent: 'staff', at: [s * 3.4, along(y), 2.4], group: 'wand' });
      k.clay(`${n}.twig`, { parent: n, group: 'wand', res: 2 }, (c) => c.tube([[-s * 1.6, -1.5, -0.6], [tip[0] * 0.6, tip[1] * 0.3, 0.6], [tip[0], tip[1], 1]], [1.1, 0.8, 0.6], 0x6e3130));
      leaves.forEach(([a, m], j) => { const o = { parent: n, at: [tip[0], tip[1], 1 + j * 0.4] as V3, rot: [6, 0, -a] as V3, scale: m, group: 'wand' }; if (i || j) k.copy(`${n}.leaf${j}`, 'sprig0.leaf0', o); else k.clay(`${n}.leaf${j}`, { ...o, res: 2.2, turn: -0.4 }, (c) => frond(c, 10, 0)); });
      shoots.forEach(([a, , to], j) => { k.pivot(`${n}.shoot${j}`, { parent: n, at: [tip[0] * 0.8, tip[1] * 0.7, 2.4 + j], rot: [8, 0, -a], group: 'wand' }); CURLS.forEach((c0, q) => { const id = `${to > 0 ? 'r' : 'l'}${q}`, name = `${n}.shoot${j}.${q}`, first = SPRIGS.findIndex((v) => v.shoots.some((w) => w[2] === to)); if (i === first && !j) k.clay(name, { parent: `${n}.shoot${j}`, group: 'wand', res: 2.2, turn: -0.4 }, (c) => frond(c, 21, c0 * to, id[0] === 'r' ? 0x6fae44 : 0x74b248)); else k.copy(name, `sprig${first}.shoot0.${q}`, { parent: `${n}.shoot${j}`, group: 'wand' }); }); });
    });

    k.particles({ count: 60, colors: [0xf8d49a, 0xe8a058], center: [0, 40, 0], box: [900, 70, 500], velocity: [90, 0, 6], sway: 5, size: 1.1, stretch: 3, twinkle: true });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // Down to the lowest twig, slowly up the wood, and there he stays, as printed.
    const [nod, lean] = keys(t, [[0, 0, 0], [0.12, 0, 0], [0.21, 21, 3], [0.27, 20, 3], [0.36, 8, 1], [0.46, -3, -1.5], [0.52, 0, 0], [0.62, 0, 0], [0.7, -2, -1.2], [0.8, 0, 0]]), gust = bump(t, 0.58, 0.9);
    idle(r, 'p', t, { calm: 0.5, blinks: [0.09, 0.2, 0.56, 0.88], gaze: 0 }); strike(r, 'p', POSE, act(nod, lean));
    r.turn('cloak', 2 * wave(t, 3) * gust, 0, 1.2 * wave(t, 2) - 5 * gust - 2.4 * gust * wave(t, 9)); r.turn('mantle', 0, 0, -4 * gust + 3 * gust * wave(t, 7, 0.2)); r.turn('wing', 0, 0, 6 * gust + 3 * gust * wave(t, 8, 0.4));
    r.turn('plume', 5 * wave(t, 4) + 16 * gust + 8 * gust * wave(t, 12), 0, 0);
    SPRIGS.forEach(({ shoots, leaves }, i) => {
      const n = `sprig${i}`, u = ease((t - SEEN[i]) / 0.1), back = ease((t - (0.9 - i * 0.022)) / 0.07), open = u * (1 - back), stir = 1 + 2.4 * gust;
      leaves.forEach((_, j) => r.turn(`${n}.leaf${j}`, 4 * wave(t, 3, j * 0.3 + i * 0.2) * stir, 0, 3 * wave(t, 4, j * 0.27 + i * 0.13) * stir + 8 * bump(t, SEEN[i], SEEN[i] + 0.1)));
      shoots.forEach(([, size, to], j) => {
        const g = Math.max(0, open * 1.12 - j * 0.12), stage = g < 0.5 ? 0 : g < 0.86 ? 1 : 2; for (const q of [0, 1, 2]) r.show(`${n}.shoot${j}.${q}`, q === stage && g > 0.06);
        r.scale(`${n}.shoot${j}`, size * (0.45 + 0.55 * Math.min(1, g * 1.2) + 0.14 * bump(t, SEEN[i] + 0.07, SEEN[i] + 0.13)));
        r.turn(`${n}.shoot${j}`, 0, 0, to * (18 * (1 - g)) + 3 * wave(t, 4, i * 0.21 + j * 0.4) * stir);
      });
    });
    moveSalamander(r, 'newt', t, { way: 16 });
    for (let i = 0; i < 4; i++) r.move(`wisp${i}`, 24 * wave(time, 1, i * 0.21), 0, 0);
    r.camera(5 * wave(time, 1), 2 * wave(time, 1, 0.25), -14 * bump(t, 0.2, 0.62));
  },
  audio: { root: 'D3', scale: 'dorian', space: 0.35, layers: [{ type: 'wind', gain: 0.25 }, { type: 'wind', gain: 0.55, tone: 0.6, during: [[0.61, 0.86]] }, { type: 'breeze', gain: 0.4 }, { type: 'pad', gain: 0.18, tone: 0.55 }], events: [{ type: 'sparkle', gain: 0.24, at: SEEN }, { type: 'whoosh', gain: 0.2, at: 0.59 }, { type: 'hawk', gain: 0.5, every: 24 }] },
});
