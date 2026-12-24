/**
 * Three of Wands. He has planted his staves on the headland and watches his ships go out over a golden
 * sea: the plan has left the harbour. Kept from Smith's card: his back to us, black hair with a pale
 * band, red robe, green mantle over one shoulder, the chequered sash, the blue sleeve reaching for the
 * furthest of three sprouting staves, small ships, low violet hills, a wide empty yellow sky.
 */
import { facet, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { defineScene, held, keys, wave } from '../../engine/kit';
import { birds, cloud, flapBirds } from '../../models/nature';
import { idle, person, reach, SKIN, strike, type Place, type Pose } from '../../models/people';
import { rustle, wand } from '../../models/regalia';

const LOOP = 12, DRAWINGS = 72, SEA = -272, COAST = 2420, WOOD = 0xc96f3b;
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const line = (v: number, p: readonly (readonly number[])[]) => { let i = 1; while (i < p.length - 1 && v < p[i][0]) i++; const [a, b] = [p[i - 1], p[i]], t = Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };

/** The headland: a crest under his feet, a slope down to us, a cliff behind it into the sea. */
const crest = (x: number) => 31 + 0.07 * x - 0.00045 * x * x;
const cliff = (x: number, z: number) => {
  const e = noise(x / 46 + 3, z / 60) - 0.5, back = Math.max(0, -z - 26 - 12 * e);
  return crest(x) - 0.46 * Math.max(0, z + 4) * (1 - 0.35 * smooth(120, 420, z)) - back * 3.2 - smooth(110, 430, Math.abs(x)) * 330 + 9 * e * smooth(16, 60, Math.abs(z) + Math.abs(x) * 0.3);
};
/** Low hills on three sides of the bay, seen from above and far off. */
const coast = (x: number, z: number) => {
  const r = (Math.abs(x) ** 8 + Math.abs(z) ** 8) ** 0.125, a = Math.atan2(x, -z), h = 14 + 40 * noise(a * 6.1 + 8.3, 2) ** 1.7 + 14 * Math.abs(2 * noise(a * 21, 5) - 1);
  return SEA - 40 + (40 + h) * smooth(COAST - 50, COAST + 60, r) - 160 * smooth(COAST + 60, COAST + 400, r);
};
/** Ships in lanes across the bay: [height and place on the card at the start, gap, how many, way]. Each takes the next one's place in a loop. */
const LANES = [[47, -86, 210, 8, 1], [62, 60, 180, 9, 1], [55, 92, 230, 7, -1]] as const;

const PLACE: Place = { at: [-12, 30, 0], rot: [0, 180, 0], scale: 1.9 };
const WANDS: [string, number, number, number, number, number, number][] = [ // name, x, z, length, lean, seed, thickness
  ['w0', -67, 14, 291, 0.4, 3, 3.9], ['w1', 41.5, 34, 274, -0.8, 2, 4], ['w2', 73, -16, 270, -0.7, 5, 3.9]];
/** Their sprigs, as on the card: [staff, how high, side]. */
const SPRIGS = [[0, 0.84, -1], [0, 0.69, 1], [1, 0.86, -1], [1, 0.76, 1], [2, 0.84, -1], [2, 0.72, 1]] as const;
const GRIP: V3 = [74.2, 202, -16];
const hold = (p: Pose): Pose => reach(p, PLACE, 'handR', GRIP, { grip: [0.02, 1, 0], bend: [0.1, -0.3, 1] });
let POSE: Pose = { body: [0, 0, 0], head: [2, -6, 0], armL: [2, 0, 4], foreL: [-40, -20, 0], legL: [0, 0, 1.5], legR: [0, 0, -3] };
POSE = { ...hold(POSE), footL: [0, 62, 0], footR: [0, -62, 0] };

// ---- his clothes: layers of one draped column, so each lies outside the one below
/** Half width on his left (elbow out under the mantle) and right (cloth hanging from the raised arm), and half depth. */
const LEFT = [[35.4, 4.2], [34, 9.4], [31, 13], [17, 17], [-6, 17.4], [-57, 14]], RIGHT = [[36.6, 4.2], [36.2, 11], [34.8, 18], [30, 20.4], [0, 19], [-24, 18], [-57, 13]], DEEP = [[36, 4.4], [32.6, 8.4], [16, 11], [-57, 13]];
/** Pleats: each is a broad face turned to the light and a narrow one turned away, that opens from nothing on its way down. Angles where they break, in degrees round him (0 = his front, 90 = his left, 180 = his back). */
const PLEAT = 7, CUTS = [-10, 38, 84, 127, 148, 170, 186, 206, 222, 246, 268, 300, 350];
const drape = (deg: number, y: number, out: number, deep: number): V3 => {
  let i = 0;
  while (i < CUTS.length - 2 && deg >= CUTS[i + 1] - 1e-6) i++;
  const c = CUTS[i], w = CUTS[i + 1] - c, k = 0.02 + 1.05 * smooth(27 - 18 * hash(i, 8), -26, y) ** 0.6, g = PLEAT * k, back = deg - c < PLEAT, p = back ? (deg - c) / PLEAT : (deg - c - PLEAT) / (w - PLEAT);
  const a = ((back ? c + g * p : c + g + (w - g) * p) * Math.PI) / 180, s = Math.sin(a), r = out + ((back ? 1 - p : p) - 0.5) * deep * (0.25 + 1.25 * smooth(24, -40, y)) * (0.75 + 0.5 * hash(i, 3));
  return [s * (line(y, s > 0 ? LEFT : RIGHT) + r), y, Math.cos(a) * (line(y, DEEP) + r) - 0.6];
};
/** A length of cloth round him from one angle to another, creased exactly where the pleats break; `rows` = how far below its top edge it bends. */
const strip = (from: number, to: number, top: (d: number) => number, end: (d: number) => number, out: number, deep: number, rows: readonly number[] = []) => {
  const at = [from, ...CUTS.flatMap((c) => [c, c + PLEAT]).filter((c) => c > from + 1 && c < to - 1), to], n = at.length - 1, m = rows.length + 1;
  const turn = (u: number) => { const i = Math.min(n - 1, Math.floor(u * n + 1e-6)); return at[i] + (at[i + 1] - at[i]) * (u * n - i); };
  const f = facet((u, v) => {
    const d = turn(u), T = top(d), E = end(d), j = Math.min(m - 1, Math.floor(v * m + 1e-6)), y = (q: number) => (q === 0 ? T : q === m ? E : T - rows[q - 1]);
    return drape(d, y(j) + (y(j + 1) - y(j)) * (v * m - j), out, deep);
  }, n, m);
  return f;
};
const YOKE = [0.7, 2.2, 6, 19, 40];
const RED = 0xcf3a30, GREEN = 0x86a24c, HAZE = [0xf8ebbe, 0xeed592, 0xd9b566];

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(0);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xf3e29a], [-0.08, 0xf0de90], [0.12, 0xe9d680], [0.4, 0xe2c566], [0.75, 0xd8a94e], [1, 0xcf9446]] });
    k.light({ dir: [-0.62, 0.66, 0.5], tones: 'gold', ink: 0.55, area: { r: 230, at: [0, 130, 0] }, fog: { color: 0xf0de90, near: 1200, far: 5600, max: 0.4 } });
    k.world({ eye: [30, 176, 560], at: [2, 186, 0], fit: [240, 350], yaw: 40, pitch: [-14, 34] });

    k.water({ y: SEA, rect: [-COAST - 200, -COAST - 200, COAST + 200, 60], colors: [0xe39a48, 0xefbb58, 0xfbe59a], scale: 13, shine: 0.3 });
    k.land({ rect: [-3300, -3000, 3300, 300], cell: 24, texel: 3.4, shade: 0.8, height: coast, color: (x, z, h) => (h > SEA + 26 + 20 * noise(x / 160, z / 90) ? 0x8580a8 : 0x655f8c) });

    // The headland: turf over bare rock, and a few strokes running down to us, as Smith drew them.
    k.land({ rect: [-440, -130, 440, 640], cell: 7, height: cliff, color: (x, z, h) => {
      const u = x * 0.86 - z * 0.5, v = (z * 0.8 - x * 0.42 + 46 * noise(x / 84, z / 74) + (31 - h) * 0.15 + 9) / 22, b = Math.floor(v), f = v - b, n = hash(b, 11);
      if (f < 0.1 && hash(Math.floor(u / 74), b) > 0.4) return 0x4a3a42;
      return n > 0.86 ? 0xa9624e : n > 0.6 ? 0x8b7060 : n > 0.3 ? 0x749f7c : 0x86ad84;
    } });

    // Staves.
    for (const [n, x, z, length, lean, seed, thick] of WANDS) wand(k, n, { at: [x, cliff(x, z) - 4, z], rot: [0, 0, lean], length, thick, seed, grip: 0, leaves: 1, wood: WOOD });
    SPRIGS.forEach(([w, h, s], i) => { const [n, , , length, , , thick] = WANDS[w]; k.copy(`${n}.leaf${1 + (i & 1)}`, `${n}.leaf0`, { parent: n, at: [s * thick * 0.9, length * h, 1.5], rot: [6, s * 12, -52 * s], scale: 0.95 - 0.08 * (i % 3) }); });

    // The man.
    person(k, 'm', POSE, {
      ...PLACE, skin: SKIN.fair, face: { mood: 'stern' }, hair: { style: 'short', color: 0x33242e },
      top: { color: RED, sleeve: 0x7fabc2, sleeves: 'tight' }, hands: { R: 'fist', L: 'fist' }, legs: { color: 0x9c3440, shoe: 'shoe', shoeColor: 0x7e2c3c },
    });
    k.clay('band', { parent: 'm.skull', group: 'm.hair', res: 3, soft: 0.5 }, (c) => c.at([0, 12.4, -0.8], [-9, 0, 5], () => c.plate([[-0.8, 7.2, 8.7], [0.9, 7.2, 8.7]], 0xf6ecd0, { n: 12, turn: 15 })));
    // Ragged ends of hair at the nape and behind the ears.
    k.clay('locks', { parent: 'm.skull', group: 'm.hair', res: 3, soft: 0.5 }, (c) => { c.at([0, 17.6, -1.4], [-8, 0, 3], () => c.plate([[-2, 5.6, 6.6], [0.8, 4.2, 5.2], [2.4, 1.6, 2.2]], 0x33242e, { n: 9 })); for (const [x, y, z, a, l] of [[-5.4, 6.4, -4.4, -26, 4.6], [-3.4, 5, -6.4, -10, 3.6], [-0.8, 4.8, -7.2, 6, 4.4], [2, 5, -6.8, 14, 3.4], [4.4, 6, -5.2, 24, 4.4], [6.2, 8, -2.4, 34, 5], [-6.4, 8.4, -2.2, -32, 4]]) c.at([x, y, z], [14, 0, a], () => c.plate([[-l, 0.2, 0.2], [-l * 0.4, 1.3, 0.9], [2, 1.9, 1.2]], 0x33242e, { n: 5 })); });
    const cloth = { parent: 'm.body', group: 'm', res: 1.1, turn: 0.3 }, sway = { from: [0, 4, 0] as V3, along: [0, -60, 0] as V3, amp: [1.4, 0, 1] as V3, cycles: 3, waves: 0.5 }, inside = 0x7d2032;
    k.clay('robe', { ...cloth, wave: sway }, (c) => c.sheet(strip(-10, 350, () => 14, (d) => -54.5 - 1.6 * hash(Math.round(d / 20), 4), 0, 3.2, [22, 46]), 1.3, (_u, _v, s) => (s > 0 ? inside : RED)));
    k.clay('mantleR', { ...cloth, wave: { ...sway, phase: 0.1 } }, (c) => c.sheet(strip(186, 338, () => 36.8, (d) => 4 - 31 * smooth(180, 262, d), 1.5, 2.4, YOKE.slice(0, 4)), 1.3, (_u, _v, s) => (s > 0 ? inside : RED)));
    k.clay('mantleL', { ...cloth, res: 1.8 }, (c) => c.sheet(strip(16, 193, (d) => 32.6 + 3.4 * smooth(70, 160, d), (d) => -7 + 8 * smooth(110, 180, d), 3.6, 2.6, YOKE.slice(0, 4)), 1.2, (_u, _v, s) => (s > 0 ? 0x4c6436 : GREEN)));
    // The sash: black, sown with pale lozenges, from under the mantle round to the right hip.
    k.clay('sash', { ...cloth, res: 2.2 }, (c) => {
      const turn = (u: number) => 180 + 145 * u, f = facet((u, v) => { const d = turn(u), y = 29 - 23 * smooth(165, 285, d) - 15 * v, a = (d * Math.PI) / 180; return [Math.sin(a) * (line(y, RIGHT) + 3.4), y, Math.cos(a) * (line(y, DEEP) + 3.4) - 0.6]; }, 9, 2);
      c.sheet(f, 1.2, (u, v, s) => {
        const X = turn(u) / 9 + v * 0.8, i = Math.floor(X), Y = v * 3.5 + (i & 1) * 0.5, p = Math.abs(X - i - 0.5), q = Math.abs(Y - Math.floor(Y) - 0.5);
        return s < 0 && v < 0.93 && p < 0.24 && q < 0.22 ? 0xf6e9b8 : 0x2b2230;
      });
    });
    // Its two loose ends, in the wind.
    for (const [i, y] of [0, 1].entries()) k.clay(`end${i}`, { parent: 'm.body', group: 'm', at: [-20, 7 - 3 * i, -8 - i], rot: [0, 0, -14 + 30 * y], res: 2, turn: 0.3, wave: { from: [0, 0, 0], along: [-14, 0, 0], amp: [0, 1.6, 1.4], cycles: 6, waves: 0.7, phase: i * 0.3 } }, (c) => c.sheet((u, v) => [-u * 9.6, (v - 0.5) * (1.8 + 1.4 * u) * Math.min(1, 0.12 + (1 - u) * 3.4) - Math.max(0, u - 0.74) * 2.4, 1.2 * Math.sin(u * 3)], 1, 0x2b2230));

    // One ship, seen from the side, and the wake behind it; the rest of the fleet are copies.
    k.clay('hull', { shadow: false, res: 0.7, group: 'fleet' }, (c) => { c.profile([[-23, 15], [-20, 3], [-12, -3], [13, -3], [22, 5], [27, 15], [17, 9], [-14, 9]], (x) => Math.abs(x) - 7, 0x54303c); c.limb([0, 6, -2], [0, 48, -2], 1.5, 1, 0x54303c); });
    k.clay('sail', { shadow: false, res: 0.7, group: 'fleet', turn: 0.2 }, (c) => c.sheet((u, v) => [(u - 0.5) * 4, 12 + 32 * v, -13 + 25 * u + 9 * Math.sin(Math.PI * v) * (0.4 + u * 0.6) - 5 * v], 1.8, (_u, v) => (Math.abs(v - 0.5) < 0.12 ? 0xcf4a38 : 0xfaf0d6)));
    k.clay('wake', { ink: false, shadow: false, res: 0.5 }, (c) => { c.box(0, 0.4, -58, 3, 1.4, 62, 0.4, 0xfdf2c4); c.box(9, 0.4, -44, 3, 1.4, 30, 0.4, 0xfdf2c4); c.box(-9, 0.4, -40, 3, 1.4, 24, 0.4, 0xfdf2c4); });
    LANES.forEach(([, , , n, way], l) => { for (let i = 0; i < n; i++) { const s = `s${l}.${i}`; k.pivot(s, { rot: [0, 90 * way, 0], group: s }); for (const p of ['hull', 'sail', 'wake']) k.copy(`${s}.${p}`, p, { parent: s, group: s }); } });

    // Above the picture: long thin bars of cloud, and gulls.
    cloud(k, 'c0', { kind: 'wisp', at: [-150, 690, -900], w: 520, seed: 2, colors: HAZE });
    cloud(k, 'c1', { kind: 'wisp', at: [330, 900, -1000], w: 640, seed: 5, colors: HAZE });
    birds(k, 'b', { at: [40, 520, -260], n: 5, size: 11, spread: [90, 40, 60], heading: 20 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    idle(r, 'm', t, { calm: 0.7 });
    // A sail comes out from behind the staff on his left: he turns his head after it, watches, and looks out ahead again.
    const [look] = keys(t, [[0, 0], [0.38, 0], [0.42, -0.08], [0.5, 1], [0.74, 1.06], [0.86, 0]]);
    strike(r, 'm', POSE, hold({ ...POSE, head: [2 - 4 * look, -6 + 20 * look, 0], body: [0, 5 * look, 0] }));
    WANDS.forEach(([n], i) => rustle(r, n, t, { beats: 3 + (i & 1) }));
    LANES.forEach(([y, x, gap, n, way], l) => {
      const far = ((183 - SEA) * 760) / (183 - y), z = 760 - far;
      for (let i = 0; i < n; i++) {
        const at = x + way * (i - Math.floor(n / 2) + time) * gap, end = (n * gap) / 2, s = `s${l}.${i}`;
        r.move(s, (at * far) / 760, SEA + 1.5 * wave(time, 4, l * 0.3 + i * 0.37), z); r.turn(s, 0, 0, 3 * wave(time, 3, i * 0.29 + l * 0.2)); r.scale(s, (1 + 0.1 * l) * smooth(end + gap * 0.6, end - gap * 0.3, Math.abs(at - x)));
      }
    });
    for (const n of ['hull', 'sail', 'wake']) r.show(n, false);
    flapBirds(r, 'b', t, { n: 5, beats: 14 });
    r.move('c0', 14 * wave(time, 1), 0); r.move('c1', 18 * wave(time, 1, 0.3), 0);
    r.camera(5 * wave(time, 1), 2 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'G3', scale: 'mixolydian', space: 0.4, layers: [{ type: 'breeze', gain: 0.5 }, { type: 'sea', gain: 0.4, rate: 0.7 }, { type: 'cloth', gain: 0.15 }, { type: 'pad', gain: 0.22, tone: 0.5 }], events: [{ type: 'hawk', gain: 0.6, every: 13 }] },
});
