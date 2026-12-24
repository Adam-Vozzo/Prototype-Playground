/**
 * XXI The World. She holds the pose of the card, winds up, turns once round on her toes within the wreath and finds her balance again;
 * the long scarf comes after her. Kept from Smith's card: the oval of laurel with its two red bows, the crossed leg, the white
 * wands, and in the corners the man, the eagle, the bull and the lion among curling clouds. The violet scarf is all she wears, as on
 * the card: one long ribbon of one breadth, falling at one slant from her left shoulder to her right hip. Shoulder, waist and thighs
 * stay bare between its turns; over breast and hips it lies double, since we see her from every side.
 */
import type { Clay, V3 } from '../../engine/clay';
import { curve, facet } from '../../engine/clay';
import { hash, mix } from '../../engine/color';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { wreath } from '../../models/crowns';
import { head, moveHead, type Who } from '../../models/guardians';
import { cloud } from '../../models/nature';
import { blend, idle, level, person, POSES, reach, SKIN, spot, strike, type Place, type Pose } from '../../models/people';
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
/** The scarf's own colours, the same from end to end: a dark line along its lower edge with a row of short pen strokes above it, a thin light one along the upper. `n` strokes in all. */
const VIOLET = 0x8d7296, DEEP = 0x4a3754, LIGHT = 0xb7a2c0, SCARF = (n: number) => (u: number, v: number, side: 1 | -1): number => {
  if (u < 0.1) return DEEP;
  if (side < 0) return mix(VIOLET, DEEP, 0.5);
  const q = v * n, i = Math.floor(q); return u > 0.94 ? LIGHT : q - i < 0.3 && u < 0.22 + 0.12 * hash(i, n) ? DEEP : VIOLET;
};

// ---- the scarf wound round her, in her own measure from the hips; angles in degrees from straight ahead toward her left
const FLESH = SKIN.warm, KNEES = (['shinL', 'shinR'] as const).map((j) => { const [x, y, z] = spot(POSE, { sex: 'woman' }, j); return [x, y - 62, z] as V3; });
/** How far out taut cloth lies at each height and angle: round trunk, breast and thighs together, never into a hollow; from the thighs it runs into the waist in one curve. */
const TAUT = (() => {
  const Y0 = -30, STEP = 1.5, ROWS = 45, N = 72, RINGS = [[-9, 8.4, 6.8, 0], [-6, 9.4, 7.4, 0], [2, 6.8, 6.2, 0], [9, 7.2, 6.6, 0], [19, 9.8, 7.6, 0.6], [27, 10.1, 6.4, -0.2], [31.4, 7.2, 5.4, -0.6], [36, 4, 4.2, -0.6]];
  const round = (y: number): number[][] => {
    const out: number[][] = [], i = Math.max(1, RINGS.findIndex((r) => r[0] >= y)), [a, b] = [RINGS[i - 1], RINGS[i]], f = (y - a[0]) / (b[0] - a[0]);
    if (y > -9) out.push([0, a[3] + (b[3] - a[3]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]);
    const q = 1 - ((y - 18.4) / 7) ** 2; if (q > 0) for (const e of [-1, 1]) out.push([e * 4.1, 5.4, 4.4 * Math.sqrt(q), 4.6 * Math.sqrt(q)]);
    if (y < 10) KNEES.forEach(([x, k, z], e) => { const t = Math.max(0, y / k), g = 1 - 0.36 * Math.max(0, (y - 1) / 7.5) ** 1.5, r = (6.2 - 1.7 * Math.min(1, t * 1.3)) * g, h = (e ? -4.97 : 4.97) * g; if (t < 1) out.push([h + (x - h) * t, z * t, r, r + 0.4]); });
    return out;
  };
  const rows = Array.from({ length: ROWS }, (_, j) => {
    const O = round(Y0 + j * STEP), h = Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * Math.PI, S = Math.sin(a), C = Math.cos(a); return Math.max(...O.map(([x, z, w, d]) => x * S + z * C + Math.hypot(w * S, d * C))); });
    return h.map((_, i) => { let r = 99; for (let q = -16; q <= 16; q++) r = Math.min(r, h[(i + q + N) % N] / Math.cos((q / N) * 2 * Math.PI)); return r; });
  });
  return (deg: number, y: number): number => { const u = (((deg / 360) % 1) + 1) % 1 * N, v = Math.max(0, Math.min(ROWS - 1.001, (y - Y0) / STEP)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, g = (m: number, n: number) => rows[n][m % N]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
})();
/** The way of the scarf round her: [angle, height, how far out, how far out its upper edge]. On the front every turn falls at one steep slant from her left to her right: height = c + m times how far she is to the left there. */
type Turn = readonly [deg: number, y: number, out: number, edge?: number];
const WIDE = 11.4, slant = (c: number, m: number, out: number, degs: readonly number[], edge?: number): Turn[] => degs.map((d) => { const s = Math.sin((d * Math.PI) / 180); return [d, c + m * s * TAUT(d, c + m * 9 * s), out, edge]; });
/** Across the breast, round the ribs and down across the back to the left hip; then across the hips, once round and across them again, and away behind the right thigh. */
const CHEST: readonly Turn[] = [...slant(20.4, 0.78, 1.6, [50, 25, 0, -25, -50, -75]), [-100, 11.8, 1.2], [-140, 7.8, 1.2], [-180, 5.3, 1.8], [-220, 3.6, 2.2], [-255, 2.6, 2.2], [-290, 1.4, 2]];
const HIP: readonly Turn[] = [[-255, 2.6, 2.4], ...slant(-4.4, 0.8, 2.2, [-280, -310, -340, -370, -400, -430]), [-460, -10.2, 1.8], [-500, -6.4, 1.4], [-540, -4.9, 1.4], [-580, -3.1, 1.4], [-615, -1.7, 1.4], ...slant(-9.2, 0.88, 1.3, [-640, -670, -700, -730, -760, -785]), [-815, -19, 1.2], [-855, -20.6, 1.2]];
/** A ribbon of one breadth along such a way, `low` = how far a second layer peeps out below. Its upper edge lies close to the skin. */
const wound = (T: readonly Turn[], u: number, v: number, low = 0): V3 => {
  const k = T.length - 1, at = (t: number): V3 => curve(T.map(([d, h, o]): V3 => [d, h, o]), Math.max(0, Math.min(1, t)) * k), hug = curve(T.map((t): V3 => [t[3] ?? 0.3, 0, 0]), v * k)[0], on = ([a, y, o]: V3): V3 => { const r = TAUT(a, y) + o, q = (a * Math.PI) / 180; return [Math.sin(q) * r, y, Math.cos(q) * r]; };
  const m = at(v), p = at(v - 0.004), q = at(v + 0.004), P = on(p), Q = on(q), run = Math.hypot(Q[0] - P[0], Q[2] - P[2]), rise = q[1] - p[1], l = Math.hypot(run, rise), b = (u - 0.5) * WIDE;
  return on([m[0] + (b * rise * Math.abs(q[0] - p[0])) / (l * run), m[1] - low + (b * run) / l, u > 0.7 ? m[2] + (hug - m[2]) * ((u - 0.7) / 0.3) ** 2 : low && u < 0.4 ? m[2] - 0.4 * (1 - u / 0.4) : m[2]]);
};
/** Before that it lies over the left shoulder: its outer and its inner edge, from behind the neck. */
const OUTER: V3[] = [[3, 33.4, -5.8], [9.4, 33.6, -5.4], [13, 31.4, -0.8], [13.4, 26.8, 4.4]], INNER: V3[] = [[2, 36.8, -3.6], [5.4, 36.8, -3], [6.8, 34.8, 0.4], [6.9, 34.2, 3.2]], OVER = 0.2;
const breast = (u: number, v: number, low = 0): V3 => {
  const w = (e: number, t: number) => wound(CHEST, e, t, low * Math.sin(Math.PI * Math.min(1, t * 1.2 + 0.5)));
  if (v >= OVER) return w(u, (v - OVER) / (1 - OVER));
  const at = (E: V3[], e: number) => curve([...E, w(e, 0), w(e, 0.05)], (v / OVER) * 4), a = at(OUTER, 0), b = at(INNER, 1), up = 0.9 * Math.sin(Math.PI * u) * (1 - v / OVER); return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * u + (i === 1 ? up : 0)) as unknown as V3;
};
/** Where the scarf lies double, a second layer shows below the first: on the breast, and behind on the hips. */
const inner = (p: V3): V3 => { const k = 1 - 0.7 / Math.hypot(p[0], p[2]); return [p[0] * k, p[1], p[2] * k]; };
const LAPS = { body: (u: number, v: number) => inner(breast(u, v, 6.8)), hips: (u: number, v: number) => inner(wound(HIP, u, 0.32 + 0.4 * v, 3.8 * Math.sin(Math.PI * v ** 0.8))) } as const;
/** What lies under the scarf is cloth too, so nothing shows if it lifts: for each degree the heights it covers, in half units from -30. */
const UNDER = (() => { const m = new Uint8Array(360 * 140); for (const [f, n, from] of [[breast, 500, 0.12], [LAPS.body, 500, 0.36], [LAPS.hips, 500, 0.12], [(u: number, v: number) => wound(HIP, u, v), 900, 0.12]] as const) for (let i = 0; i <= n; i++) for (let j = 1; j < 24; j++) { const p = f(from + (j / 24) * (0.82 - from), i / n), a = (Math.round((Math.atan2(p[0], p[2]) * 180) / Math.PI) + 360) % 360, h = Math.round((p[1] + 30) * 2); for (const d of [0, 1]) if (h >= 0 && h < 140) m[((a + d) % 360) * 140 + h] = 1; } return m; })();
/** (The breast is a part with a measure of its own, from its middle.) */
const under = (x: number, y: number, z: number): boolean => { if (y < 6 && Math.hypot(x, z) < 5.4) return y < 0.3; const h = Math.round((y + 30) * 2); return h >= 0 && h < 140 && UNDER[((Math.round((Math.atan2(x, z) * 180) / Math.PI) + 360) % 360) * 140 + h] > 0; };

/** The few lines Smith draws on a body: collarbones, and the hollow down the back. */
const bones = (x: number, y: number, z: number): boolean => { const a = Math.abs(x); return z > 0 ? a > 1.6 && a < 7 && Math.abs(y - 31 - 0.16 * a) < 0.42 : a < 0.45 - 0.02 * Math.abs(y - 8) && y > 3 && y < 29; };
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
      ...PLACE, parent: 'turn', skin: FLESH, face: { mood: 'calm', lips: 0xb8403a }, hair: { style: 'curls', color: 0xa85a2c },
      top: { color: FLESH, sleeves: 'none', neck: 'none', paint: (x, y, z) => (under(x, y, z) ? DEEP : bones(x, y, z) ? mix(FLESH, 0x8a4a4a, 0.34) : FLESH) }, legs: { shoe: 'bare' }, hands: { L: 'fist', R: 'fist' },
    });
    wreath(k, 'garland', { parent: 'a.skull', group: 'a', flower: 0xf4dc84, leaf: 0x7fa650, grow: 1.02, shadow: false });
    // The scarf, one long ribbon: over the left shoulder, across the breast, round the back, round the hips and away behind the thighs. One end flies from the neck, the other from behind the knee.
    const wind = (n: string, joint: 'body' | 'hips', f: (u: number, v: number) => V3, m: number, strokes: number) => k.clay(n, { parent: `a.${joint}`, group: 'scarf', res: 2, turn: 0.3 }, (c) => c.sheet(facet(f, 5, m), 0.8, SCARF(strokes)));
    for (const j of ['body', 'hips'] as const) wind(`lap.${j}`, j, LAPS[j], j === 'body' ? 50 : 24, j === 'body' ? 40 : 17); wind('breast', 'body', breast, 50, 40); wind('loin', 'hips', (u, v) => wound(HIP, u, v), 72, 74);
    // Her waist runs into the hips in one smooth line where the scarf leaves them bare.
    k.clay('flank', { parent: 'a.hips', group: 'a', res: 1.6 }, (c) => { const at = (u: number, v: number): V3 => { const q = u * 2 * Math.PI, y = -9 + 18 * v, l = TAUT(u * 360, y) - 0.5; return [Math.sin(q) * l, y, Math.cos(q) * l]; }; c.sheet(Object.assign(at, { grid: [30, 9] as const }), 0.7, (u, v) => (under(...at(u, v)) ? DEEP : FLESH)); });
    // It closes below as well, at the slant of the hem.
    k.clay('gusset', { parent: 'a.hips', group: 'scarf', res: 1.4, turn: 0.25 }, (c) => c.sheet(Object.assign((u: number, v: number): V3 => { const q = u * 2 * Math.PI, y = -9 + 2.8 * Math.sin(q), r = v * (TAUT(u * 360, y) + 0.6); return [Math.sin(q) * r, -9 + 2.8 * Math.sin(q) * v, Math.cos(q) * r]; }, { grid: [24, 1] as const }), 0.8, DEEP));
    const fly = (n: string, at: V3, w: object, line: V3[], across: V3[], width: number[], m: number) => { k.pivot(n, { parent: 'turn', at }); k.clay(`${n}.s`, { parent: n, group: n, res: 1.1, turn: 0.25, wave: w as never }, (c) => c.at([-at[0], -at[1], -at[2]], 0, () => strip(c, line, across, width, m, SCARF(m)))); };
    fly('endA', [0, 231, -10], { from: [0, 0, 0], along: [-70, 0, 0], amp: [0, 3.6, 5], cycles: 4, waves: 0.9 }, [[6, 231, -11], [-8, 227, -10], [-22, 216, -5], [-36, 212, 3], [-46, 219, 6], [-45, 232, 0], [-53, 237, -2], [-63, 232, 3], [-73, 223, 7]], [[0, 1, 0.2], [0, 1, 0.3], [0.2, 1, 0.5], [0.7, 0.7, 0.6], [0.5, 0.8, 0.4], [0, 1, 0]], [9, 14.5, 18.6, 18.6, 16.5, 13, 4], 24);
    // The other end is held behind the thighs; from beside the knee, where it is gathered, it flies free.
    const tail = [0.95, 0.99].map((v): V3 => { const p = wound(HIP, 0.5, v); return [HIPS[0] + p[0] * S, HIPS[1] + p[1] * S, p[2] * S - 1]; });
    k.clay('held', { parent: 'turn', group: 'endB', res: 1.1, turn: 0.25 }, (c) => strip(c, [...tail, [14, 131, -23], [31.6, 125, -15.4]], [[0.5, 1, 0], [0.2, 1, 0], [-0.4, 1, 0.1], [-0.8, 0.7, 0.2]], [17, 18, 15, 6.6], 14, SCARF(9)));
    fly('endB', [31, 126, -16], { from: [0, 0, 0], along: [0, -72, 0], amp: [3, 0, 5], cycles: 4, waves: 0.7 }, [[30, 126.6, -16.8], [37, 118, -9], [40.4, 109, -3], [39, 96, 0], [27, 83, 2], [8, 76, 0], [-14, 73, 4], [-30, 66, 8], [-20, 60, 6], [-4, 57, 4]], [[-0.6, 0.85, 0.1], [-0.8, 0.7, 0.2], [-1, 0.3, 0.3], [-0.8, -0.5, 0.5], [-0.3, -1, 0.4], [0, -1, 0.6], [0, -1, 0.2]], [6.6, 12, 16.5, 18.6, 17.6, 16.4, 12, 4], 28);
    // White wands, a bud at either end.
    for (const [side, lean] of [['R', -8], ['L', 9]] as const) { const j = level('a', POSE, PLACE, `hand${side}`, [0, -4.6, 0], [0, 0, lean]); k.pivot(`grip${side}`, j); k.clay(`wand${side}`, { parent: `grip${side}`, group: `wand${side}`, scale: 1 / S, res: 1.6 }, (c) => { c.limb([0, -27, 0], [0, 27, 0], 1.9, 1.9, 0xfbf7ee); for (const e of [1, -1]) c.at([0, 27 * e, 0], [e > 0 ? 0 : 180, 0, 0], () => { c.lathe(0, 0, 0, [[-1.4, 2.6], [0, 2.6], [0.2, 1.4], [2.6, 3], [5, 2.6], [9, 0.2]], (_x, y) => (y < 0.2 ? 0x8f8494 : 0xfbf7ee)); }); }); }

    // The four, each in its corner among curling clouds.
    for (const who of WHO) { const { p, turn, tip = 0, s } = FOUR[who]; head(k, who, { who, at: onCard(p[0], p[1], p[2], H), rot: [0, turn, tip], scale: s }); }
    const puff = (n: string, x: number, y: number, z: number, w: number, h: number, seed: number, o: object = {}) => cloud(k, n, { kind: 'heap', colors: PALE, shade: 0.3, res: 0.6, at: onCard(x, y, z, H), w, h, d: 24, seed, ...o });
    puff('a0', -100, 262, -34, 74, 84, 3, { curls: 2, flip: true }); puff('a1', -108, 222, -38, 58, 56, 11, { curls: 1 }); puff('a2', -62, 318, -40, 70, 44, 6, { curls: 0 });
    puff('b0', 102, 262, -34, 76, 84, 8, { curls: 1 }); puff('b1', 108, 222, -38, 62, 64, 12, { curls: 2 }); puff('b2', 58, 320, -40, 74, 42, 10, { curls: 0, flip: true });
    puff('d0', -88, 0, -30, 100, 94, 4, { flip: true, curls: 1 }); puff('d1', -66, -16, 20, 96, 32, 5, { curls: 1 });
    puff('e0', 92, 0, -30, 100, 118, 9, { curls: 1 }); puff('e1', 56, -18, 26, 110, 34, 7, { flip: true, curls: 1 });
    // The necks of the man, the bull and the eagle end in a cloud of their own, for whoever looks round the edge of the card.
    puff('a3', -111, 266, 20, 48, 26, 21, { layers: 1, d: 32, curls: 0 });
    puff('d2', -130, -4, 4, 130, 80, 15, { layers: 1, d: 38, curls: 0 }); puff('b3', 148, 260, 34, 130, 84, 13, { layers: 1, d: 42, curls: 0, flip: true });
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
    r.turn('endA', 0, lag + 4 * sway, 0.24 * Math.abs(lag)); r.turn('endB', 0, lag * 0.6 - 4 * sway, 0);
    r.turn('gripR', 0, 0, twirl); r.turn('gripL', 0, 0, -twirl);
    // The leaves rustle from the lower bow upward, more in the wind of her turn.
    const gust = 1.2 + 2.6 * high;
    for (let i = 0; i < TUFTS / 2; i++) for (const s of [1, -1]) r.turn(i ? `tuft${s}.${i}` : `tuft${s}`, 3 * gust * wave(t, 5, 0.4 - i * 0.09) * 0.4, 0, s * gust * wave(t, 5, -i * 0.09));
    for (const who of WHO) moveHead(r, who, who, t, { phase: FOUR[who].phase, look: FOUR[who].look });
    r.camera(3 * wave(time, 1), 2 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'C4', scale: 'major', space: 0.7, layers: [{ type: 'choir', gain: 0.4 }, { type: 'shimmer', gain: 0.26 }, { type: 'breeze', gain: 0.24 }], events: [{ type: 'whoosh', gain: 0.24, at: 0.51 }, { type: 'sparkle', gain: 0.2, at: 0.68 }, { type: 'chime', gain: 0.34, every: 9 }] },
});
