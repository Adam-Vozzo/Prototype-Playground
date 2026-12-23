/**
 * XXI The World. She holds the pose of the card, winds up, turns once round on her toes within the wreath and finds her balance again;
 * the long scarf comes after her. Kept from Smith's card: the oval of laurel with its two red bows, the crossed leg, the white
 * wands, the violet scarf, and in the corners the man, the eagle, the bull and the lion among curling clouds.
 */
import type { Clay, V3 } from '../../engine/clay';
import { curve, facet } from '../../engine/clay';
import { mix } from '../../engine/color';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { wreath } from '../../models/crowns';
import { head, moveHead, type Who } from '../../models/guardians';
import { cloud } from '../../models/nature';
import { blend, idle, level, person, POSES, reach, SKIN, strike, type Place, type Pose } from '../../models/people';
import { face4 } from '../../models/regalia';

const LOOP = 10, DRAWINGS = 80, H = 341, S = 1.64;
/** She turns about X; everything of hers is measured from there. */
const X = 5, HIPS: V3 = [-1, 171, 0], PLACE: Place = { at: [HIPS[0], HIPS[1] - 62 * S, 0], scale: S, sex: 'woman' };
const dance = (o: { spread?: number; lift?: number; dip?: number; twist?: number } = {}): Pose => {
  const { spread = 0, lift = 0, dip = 0, twist = 0 } = o;
  let p: Pose = { ...POSES.stand, body: [0, twist, 0], head: [5, -24 - twist * 0.6, 15] };
  p = { ...reach(p, PLACE, 'footR', [12, 79, 3], { bend: [0.1, 0, 1] }), footR: [38 - dip * 8, -8, 0] };
  p = { ...reach(p, PLACE, 'footL', [-18, 107 - dip * 6, -17], { bend: [1, -0.2, 0.5] }), footL: [46, 20, 0] };
  p = reach(p, PLACE, 'handR', [-59 - spread * 5, 169 + lift * 16, 12], { grip: [0.14, 1, 0], bend: [-0.7, -0.7, -0.2] });
  return reach(p, PLACE, 'handL', [51 + spread * 5, 170 + lift * 16, 12], { grip: [-0.16, 1, 0], bend: [0.7, -0.7, -0.2] });
};
const POSE = dance(), HIGH = dance({ spread: 1, lift: 1.5 }), WOUND = dance({ spread: -2, lift: -0.4, dip: 1, twist: -16 });

// ---- the wreath: a full oval, squarer than an ellipse, walked by length so that every tuft of leaves is as far from the next
const HUB: V3 = [-3, 171, 0], A = 84, B = 136, TUFTS = 24, pow = (v: number) => Math.sign(v) * Math.abs(v) ** 0.8;
const oval = (a: number): V3 => [HUB[0] + A * pow(Math.cos(a)), HUB[1] + B * pow(Math.sin(a)), 0];
/** The way the line runs at a, as a unit vector. */
const along = (a: number): [number, number] => { const p = oval(a - 0.02), q = oval(a + 0.02), l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
const LEAF = 0xa8cc68, SHADE = 0x92bb5a, GAP = 0x2f5232, RED = 0xd23a30;
/** Angles of the tufts from the lower bow up to the upper one, on one side: [angle, slope in degrees]. */
const STATIONS = (() => {
  const n = 400, L = [0], out: { p: V3; turn: number }[] = [];
  for (let i = 1; i <= n; i++) { const p = oval(-Math.PI / 2 + ((i - 1) / n) * Math.PI), q = oval(-Math.PI / 2 + (i / n) * Math.PI); L.push(L[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  for (let j = 0; j < TUFTS / 2; j++) { const s = ((j + 0.5) / (TUFTS / 2)) * L[n], i = L.findIndex((v) => v >= s), a = -Math.PI / 2 + (i / n) * Math.PI; out.push({ p: oval(a), turn: (Math.atan2(along(a)[1], along(a)[0]) * 180) / Math.PI - 90 }); }
  return out;
})();

/** Cloth as a strip along a line: `across` = the way its width points, at every point. */
const strip = (c: Clay, line: readonly V3[], across: readonly V3[], w: readonly number[], n: number, paint: (u: number, v: number, side: 1 | -1) => number, th = 1.1) => {
  const m = line.length - 1, W = w.map((v): V3 => [v, 0, 0]);
  c.sheet(facet((u, v) => { const p = curve(line, v * m), a = curve(across, v * (across.length - 1)), k = curve(W, v * (w.length - 1))[0] * (u - 0.5), l = Math.hypot(...a) || 1; return [p[0] + (a[0] / l) * k, p[1] + (a[1] / l) * k, p[2] + (a[2] / l) * k]; }, 2, n), th, paint);
};
const DRESS = 0xf4e3c8, VIOLET = 0xb48fae, DEEP = 0x7c4f78, SCARF = (u: number, v: number, side: 1 | -1) => (u < 0.13 || u > 0.87 ? DEEP : side < 0 ? mix(VIOLET, DEEP, 0.45) : u < 0.34 && (v * 26) % 1 < 0.32 ? DEEP : VIOLET);

/** The four: middle of the head on the card, depth, which way it looks, size, when it moves. */
const FOUR: Record<Who, { p: V3; turn: number; tip?: number; s: number; phase: number; look: number }> = {
  man: { p: [-86, 293, 8], turn: 82, s: 1.8, phase: 0.1, look: -1 }, eagle: { p: [73, 317, 8], turn: 184, tip: -13, s: 1.38, phase: 0.55, look: 1 },
  bull: { p: [-82, 40, 18], turn: 16, s: 1.36, phase: 0.8, look: 1 }, lion: { p: [74, 26, 20], turn: -8, s: 1.24, phase: 0.3, look: -1 },
};
const WHO = Object.keys(FOUR) as Who[], PALE = [0xe8dedb, 0xcfc3ca, 0x857a8c];

export default defineScene({
  loop: LOOP,
  build(k) {
    k.hold(DRAWINGS);
    k.sky({ stops: [[-1, 0x7dbcdc], [-0.4, 0x9dd2e8], [0.1, 0xb4e0ee], [0.5, 0x98d0e6], [1, 0x6fb4d8]] });
    k.light({ dir: [-0.46, 0.6, 0.65], tones: 'day', ink: 0.55, area: { r: 210, at: [0, 170, 0] }, fog: { color: 0xc0e4f0, near: 700, far: 2400, max: 0.55 } });
    k.world({ eye: [0, 170, 560], at: [0, 171, 0], fit: [214, 341], yaw: 40, pitch: [-30, 30] });

    // The wreath: a dark stem and tufts of long leaves that climb both sides from the lower bow to the upper.
    k.clay('stem', { group: 'wreath', res: 0.5 }, (c) => c.sheet(Object.assign((u: number, v: number): V3 => { const a = v * Math.PI * 2, r = u * Math.PI * 2, p = oval(a), d = along(a), o = 7.4 * Math.cos(r); return [p[0] + d[1] * o, p[1] - d[0] * o, 5.6 * Math.sin(r)]; }, { grid: [6, 44] as const }), 1.2, GAP));
    for (const s of [1, -1] as const) k.clay(`tuft${s}`, { group: 'wreath', res: 1, at: [HUB[0] + s * (STATIONS[0].p[0] - HUB[0]), STATIONS[0].p[1], 0], rot: [0, 0, s * STATIONS[0].turn] }, (c) => {
      for (let row = 0; row < 8; row++) for (let i = 0; i < 3; i++) {
        const a = (row * 45 * Math.PI) / 180, X0 = Math.sin(a), Z0 = Math.cos(a), y = (i + (row % 2) / 2 - 1.3) * 9.9, l = 14 + ((i * 7 + row * 5) % 3) * 0.7;
        const at = (up: number, side: number, out: number): V3 => [X0 * (7.4 + out + up * 0.2) + Z0 * side, y + up, Z0 * (5.8 + out + up * 0.2) - X0 * side];
        // A blunt leaf with the dark of the next one showing round it.
        const leaf = (y0: number, y1: number, w: number, o: number, L: number, R: number) => { for (const e of [-1, 1]) { const col = e * s < 0 ? L : R; face4(c, at(y0, e * w * 0.5, o), at(y1 - w * 0.9, e * w, o), at(y0, 0, o + 0.7), at(y1 - w * 0.7, 0, o + 1.1), col, [X0, 0, Z0]); face4(c, at(y1 - w * 0.9, e * w, o), at(y1, e * w * 0.2, o), at(y1 - w * 0.7, 0, o + 1.1), at(y1, 0, o + 0.2), col, [X0, 0, Z0]); } };
        leaf(-1, l + 1.3, 4.8, 0, GAP, GAP); leaf(0, l, 3.6, 0.9, LEAF, SHADE);
        face4(c, at(4.6, -0.7, 2.1), at(4.6, 0.7, 2.1), at(9.4, -0.5, 2.3), at(9.4, 0.5, 2.3), GAP, [X0, 0, Z0]);
      }
    });
    STATIONS.forEach(({ p, turn }, i) => { for (const s of [1, -1] as const) if (i) k.copy(`tuft${s}.${i}`, `tuft${s}`, { group: 'wreath', at: [HUB[0] + s * (p[0] - HUB[0]), p[1], 0], rot: [0, 0, s * turn] }); });
    // Red bands crossed over it, above and below, and a sprig in the knot.
    for (const [n, y, up] of [['bowA', HUB[1] + B, 1], ['bowB', HUB[1] - B, -1]] as const) {
      k.pivot(n, { at: [HUB[0], y, 0] });
      for (const s of [1, -1]) k.clay(`${n}${s}`, { parent: n, group: `${n}${s}`, res: 1.5, turn: 0.2 }, (c) => { for (const f of [1, -1]) {
        const q = [-1, -0.72, -0.36, 0, 0.36, 0.72, 1].map((u): V3 => [s * u * 22, u * 11 * up - u * u * 2.4 * up, f * (1 + 10 * Math.sqrt(Math.max(0, 1 - u * u)) + (s * up > 0 ? 1.2 : 0))]);
        strip(c, q, [[-s * 11 * up, 22, 0]], [9, 11, 8, 11, 9], 8, (u) => (u > 0.42 && u < 0.52 ? mix(RED, 0x4a1020, 0.5) : u < 0.42 ? mix(RED, 0x4a1020, 0.16) : RED), 0.9);
      } });
      if (up > 0) k.clay('sprig', { parent: n, group: 'sprig', res: 1.4, at: [0, 0, 11] }, (c) => { for (const [a, l] of [[0, 21], [34, 15], [-34, 15], [180, 24]]) c.at([0, 0, 0], [0, 0, a], () => c.prism([[-0.6, 6], [-2.6, l * 0.62], [0, l], [2.6, l * 0.62], [0.6, 6]], 'z', -0.7, 0.7, a % 180 ? SHADE : LEAF)); });
    }

    // The dancer.
    k.pivot('turn', { at: [X, 0, 0] });
    person(k, 'a', POSE, {
      ...PLACE, parent: 'turn', skin: SKIN.warm, face: { mood: 'calm', lips: 0xb8403a }, hair: { style: 'curls', color: 0xa85a2c },
      top: { color: DRESS, sleeves: 'none', neck: 'v' }, legs: { shoe: 'bare' }, hands: { L: 'fist', R: 'fist' },
    });
    // Her short dress from the waist down: a few soft folds, the hem on the slant.
    k.clay('kilt', { parent: 'turn', group: 'a', res: 1, turn: 0.2 }, (c) => c.sheet((u, v) => {
      const a = u * Math.PI * 2, f = 1 + 0.055 * v * Math.cos(6 * a + 0.6), R = curve([[13.6, 10, 0], [19.4, 13.2, 0], [20.4, 14, 0], [21.6, 14.6, 1]], v * 3), y = 189 - v * (48 + 5 * Math.cos(a - 0.5));
      const knee = v * Math.max(0, Math.cos(a - 0.35)) ** 2; // the cloth lies over the lifted knee
      return [HIPS[0] + 2.4 * v + Math.cos(a) * R[0] * f + 9 * knee, y, Math.sin(a) * R[1] * f - 0.6 + 7 * knee];
    }, 1.2, (_u, v, side) => (v > 0.94 ? VIOLET : side > 0 ? DRESS : mix(DRESS, VIOLET, 0.5))));
    wreath(k, 'garland', { parent: 'a.skull', group: 'a', flower: 0xf4dc84, leaf: 0x7fa650, grow: 1.02, shadow: false });
    // The scarf: a band from the left shoulder across the body to the right hip; one end flies from the neck, the other from behind the knee.
    const onBody = { parent: 'a.body', at: [-HIPS[0] / S, -HIPS[1] / S, 0] as V3, scale: 1 / S };
    k.clay('band', { ...onBody, group: 'scarf', res: 1.2, turn: 0.25 }, (c) => strip(c, [[4, 231, -11], [15, 227, -5], [19.4, 217, 6], [18.6, 202, 14], [12, 185, 15.4], [1, 169, 16.4], [-13, 156, 14.4], [-22.6, 147, 3], [-19, 140, -12], [-2, 136, -18]], [[-0.3, 1, 0.3], [-0.6, 0.6, 0.2], [-1, 0.3, 0.4], [-0.9, 0.6, 0.1], [-0.6, 1, 0], [-0.3, 1, 0], [-0.1, 1, 0]], [7, 9, 11, 15, 20, 17, 13], 22, SCARF));
    const fly = (n: string, at: V3, w: object, line: V3[], across: V3[], width: number[], m: number) => { k.pivot(n, { parent: 'turn', at }); k.clay(`${n}.s`, { parent: n, group: n, res: 1.1, turn: 0.25, wave: w as never }, (c) => c.at([-at[0], -at[1], -at[2]], 0, () => strip(c, line, across, width, m, SCARF))); };
    fly('endA', [0, 231, -10], { from: [0, 0, 0], along: [-70, 0, 0], amp: [0, 3.6, 5], cycles: 4, waves: 0.9 }, [[6, 231, -11], [-8, 227, -10], [-22, 216, -5], [-36, 212, 3], [-46, 219, 6], [-45, 232, 0], [-53, 237, -2], [-63, 232, 3], [-73, 223, 7]], [[0, 1, 0.2], [0, 1, 0.3], [0.2, 1, 0.5], [0.7, 0.7, 0.6], [0.5, 0.8, 0.4], [0, 1, 0]], [8, 13, 17, 17, 15, 12, 4], 24);
    fly('endB', [4, 134, -14], { from: [0, 0, 0], along: [0, -80, 0], amp: [3, 0, 5], cycles: 4, waves: 0.7 }, [[-6, 136, -18], [13, 134, -19], [30, 126, -13], [40, 112, -4], [39, 96, 0], [27, 83, 2], [8, 76, 0], [-14, 73, 4], [-30, 66, 8], [-20, 60, 6], [-4, 57, 4]], [[0.2, 1, 0], [-0.6, 1, 0], [-1, 0.3, 0.3], [-0.8, -0.5, 0.5], [-0.3, -1, 0.4], [0, -1, 0.6], [0, -1, 0.2]], [11, 15, 17, 17, 15, 11, 4], 28);
    // White wands, a bud at either end.
    for (const [side, lean] of [['R', -8], ['L', 9]] as const) { const j = level('a', POSE, PLACE, `hand${side}`, [0, -4.6, 0], [0, 0, lean]); k.pivot(`grip${side}`, j); k.clay(`wand${side}`, { parent: `grip${side}`, group: `wand${side}`, scale: 1 / S, res: 1.6 }, (c) => { c.limb([0, -27, 0], [0, 27, 0], 1.9, 1.9, 0xfbf7ee); for (const e of [1, -1]) c.at([0, 27 * e, 0], [e > 0 ? 0 : 180, 0, 0], () => { c.lathe(0, 0, 0, [[-1.4, 2.6], [0, 2.6], [0.2, 1.4], [2.6, 3], [5, 2.6], [9, 0.2]], (_x, y) => (y < 0.2 ? 0x8f8494 : 0xfbf7ee)); }); }); }

    // The four, each in its corner among curling clouds.
    for (const who of WHO) { const { p, turn, tip = 0, s } = FOUR[who]; head(k, who, { who, at: onCard(p[0], p[1], p[2], H), rot: [0, turn, tip], scale: s }); }
    const puff = (n: string, x: number, y: number, z: number, w: number, h: number, seed: number, o: object = {}) => cloud(k, n, { kind: 'heap', colors: PALE, shade: 0.3, res: 0.6, at: onCard(x, y, z, H), w, h, d: 24, seed, ...o });
    puff('a0', -100, 262, -34, 74, 84, 3, { curls: 2, flip: true }); puff('a1', -108, 222, -38, 58, 56, 11, { curls: 1 }); puff('a2', -62, 318, -40, 70, 44, 6, { curls: 0 });
    puff('b0', 102, 262, -34, 76, 84, 8, { curls: 1 }); puff('b1', 108, 222, -38, 62, 64, 12, { curls: 2 }); puff('b2', 58, 320, -40, 74, 42, 10, { curls: 0, flip: true });
    puff('d0', -88, 0, -30, 100, 94, 4, { flip: true, curls: 1 }); puff('d1', -66, -16, 20, 96, 32, 5, { curls: 1 });
    puff('e0', 92, 0, -30, 100, 118, 9, { curls: 1 }); puff('e1', 56, -18, 26, 110, 34, 7, { flip: true, curls: 1 });
    puff('f0', -96, 392, -190, 210, 150, 14, { curls: 1, res: 0.36 }); puff('f1', 120, 418, -230, 230, 150, 17, { curls: 1, res: 0.36, flip: true });
    const more = (n: string, of: string, at: V3, scale: number) => k.copy(n, of, { at, scale });
    more('h0', 'f1', [-90, -190, -150], 1.2); more('h1', 'f0', [110, -210, -120], 1.2); more('h2', 'f1', [0, -350, -60], 1.4);
    more('i0', 'f0', [-470, 40, -340], 1.6); more('i1', 'f1', [490, 60, -360], 1.6); more('i2', 'f1', [-400, 360, -460], 1.4); more('i3', 'f0', [430, 380, -440], 1.4);
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // Wind up against the turn, once round, a little past it, and still.
    const [angle, wound, high, lag, twirl] = keys(t, [[0, 0, 0, 0, 0, 0], [0.36, 0, 0, 0, 0, 0], [0.45, -26, 1, 0, 12, -20], [0.5, 40, 0.3, 0.7, -30, 60], [0.6, 268, 0, 1, -66, 300], [0.68, 378, 0, 0.5, -34, 380], [0.75, 354, 0, 0, 22, 354], [0.82, 361, 0, 0, -6, 360], [0.9, 360, 0, 0, 0, 360], [1, 360, 0, 0, 0, 360]]);
    const sway = wave(t, 2);
    r.turn('turn', 0, angle, 1.2 * sway); r.move('turn', 0, 2.4 * high - 3 * wound + 0.8 * sway, 0);
    idle(r, 'a', t, { calm: 0.7 }); strike(r, 'a', POSE, blend(blend(POSE, WOUND, wound), HIGH, high));
    r.turn('endA', 0, lag + 4 * sway, 0.24 * Math.abs(lag)); r.turn('endB', 0, lag * 0.8 - 4 * sway, 0);
    r.turn('gripR', 0, 0, twirl); r.turn('gripL', 0, 0, -twirl);
    // The leaves rustle from the lower bow upward, more in the wind of her turn.
    const gust = 1.2 + 2.6 * high;
    for (let i = 0; i < TUFTS / 2; i++) for (const s of [1, -1]) r.turn(i ? `tuft${s}.${i}` : `tuft${s}`, 3 * gust * wave(t, 5, 0.4 - i * 0.09) * 0.4, 0, s * gust * wave(t, 5, -i * 0.09));
    for (const who of WHO) moveHead(r, who, who, t, { phase: FOUR[who].phase, look: FOUR[who].look });
    r.camera(3 * wave(time, 1), 2 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'C4', scale: 'major', space: 0.7, layers: [{ type: 'choir', gain: 0.4 }, { type: 'shimmer', gain: 0.26 }, { type: 'breeze', gain: 0.24 }], events: [{ type: 'whoosh', gain: 0.24, at: 0.51 }, { type: 'sparkle', gain: 0.2, at: 0.68 }, { type: 'chime', gain: 0.34, every: 9 }] },
});
