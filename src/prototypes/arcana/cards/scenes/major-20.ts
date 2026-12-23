/**
 * XX Judgement. The angel draws breath and blows, and the dead stand up in their coffins and open their arms.
 * Kept from Smith's card: the great angel with crimson wings and flames in the curls, the long trumpet with
 * its white flag and red cross, grey clouds, stone coffins afloat on a cold sea, man, woman and child before
 * and again far off, snow mountains. They wear the linen they were buried in.
 */
import { curve, facet, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, wave, type Kit } from '../../engine/kit';
import type { Joint } from '../../models/figure';
import { cloud, ridge } from '../../models/nature';
import { blend, idle, joints, lay, person, reach, spot, strike, type Place, type Pose } from '../../models/people';
import { roundTree } from '../../models/plants';
import { trumpet } from '../../models/trappings';
import { beatWings, wings } from '../../models/wings';

const LOOP = 10, DRAWINGS = 80, H = 341, TILT = 1;
const on = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, TILT);
const DEAD = 0xcdb9b2, LINEN = 0xe9e2e4, STONE = 0xb7a7ac;

// ---- the angel leans out of the cloud, blowing down on them
const BIG = 3.1;
const ANGEL: Place = { at: [-8, 194, -92], rot: [60, 0, 0], scale: BIG, seated: true };
const lean = (chest: number, up: number): Pose => ({ body: [-3 * chest, 0, 0], head: [-58 + 2 * chest - 5 * up, 7, 0] });
/** From his lips, down across the picture and out of it toward us. `up`: how far the bell is lifted. */
const horn = (up: number, chest = 0): { from: V3; axis: V3 } => { const m = spot(lean(chest, up), ANGEL, 'head', [0.2, 5.4, 9.6]), b: V3 = [21 + 4 * up, 142 + 34 * up, 62 + 26 * up], d: V3 = [m[0] - b[0], m[1] - b[1], m[2] - b[2]], l = Math.hypot(...d); return { from: m, axis: [d[0] / l, d[1] / l, d[2] / l] }; };
const LIPS = horn(0).from, LONG = Math.hypot(LIPS[0] - 21, LIPS[1] - 142, LIPS[2] - 62);
const blow = (up: number, chest: number): Pose => {
  const { from, axis } = horn(up, chest), at = (d: number): V3 => [from[0] - axis[0] * d, from[1] - axis[1] * d, from[2] - axis[2] * d];
  return reach(reach(lean(chest, up), ANGEL, 'handR', at(34), { grip: axis, bend: [-0.8, -0.8, -1.3] }), ANGEL, 'handL', at(94), { grip: axis, bend: [1, 0.1, 0] });
};
const BLOWS = blow(0, 0);

// ---- the dead: how they stand on the card, how they answer the call
const MAN: Place = { at: [-78, -66, 8], rot: [0, 122, 0], scale: 1.68 }, WOMAN: Place = { at: [80, -47, 0], rot: [0, -86, 0], scale: 1.68, sex: 'woman' }, CHILD: Place = { at: [-3, -44, 22], rot: [0, 180, 0], scale: 1.12, age: 'child' };
const manAt = (u: number): Pose => { const p: Pose = { body: [-6 - 6 * u, 0, 0], head: [-34 - 8 * u, -8, 0], legL: [0, 0, 3], legR: [0, 0, -3] }; return reach(reach(p, MAN, 'handL', [-42 + 14 * u, 93 + 48 * u, -6 - 14 * u], { bend: [0.3, -1, -0.6] }), MAN, 'handR', [-41 + 6 * u, 93 + 40 * u, 4 + 26 * u], { bend: [0.2, -1, 0.7] }); };
const womanAt = (u: number): Pose => { const p: Pose = { body: [-4 - 6 * u, 0, 0], head: [-16 - 14 * u, 6, 0], legL: [0, 0, 3], legR: [0, 0, -3] }; return reach(reach(p, WOMAN, 'handR', [22 + 4 * u, 116 + 40 * u, -14 - 12 * u], { bend: [0.1, -1, -0.6] }), WOMAN, 'handL', [20 + 4 * u, 119 + 34 * u, 10 + 18 * u], { bend: [0.1, -1, 0.5] }); };
const childAt = (u: number): Pose => { const p: Pose = { head: [-14 - 14 * u, 0, 0], legL: [0, 0, 4], legR: [0, 0, -4] }; return reach(reach(p, CHILD, 'handL', [-34 + 6 * u, 74 + 16 * u, 12], { bend: [-0.6, -1, 0.3] }), CHILD, 'handR', [29 - 6 * u, 71 + 18 * u, 12], { bend: [0.6, -1, 0.3] }); };
const [MAN0, WOMAN0, CHILD0] = [manAt(0), womanAt(0), childAt(0)];
/** Before the call comes: heads bowed, arms at rest. */
const REST: Pose = { body: [5, 0, 0], head: [20, 0, 0], armL: [-8, 0, 9], foreL: [-22, 0, 0], armR: [-8, 0, -9], foreR: [-22, 0, 0], legL: [0, 0, 3], legR: [0, 0, -3] };
/** Far off, the same three again. */
const FAR: readonly (readonly [string, number, number, number, number, number])[] = [['m', -20, 97, 0.78, 28, 18], ['c', 12, 88, 0.5, 10, 24], ['w', 30, 97, 0.74, -24, 10]];
const CALLED: Pose = { body: [-4, 0, 0], head: [-18, 0, 0], armL: [-28, 0, 128], foreL: [-18, 0, 0], armR: [-28, 0, -128], foreR: [-18, 0, 0], legL: [0, 0, 3], legR: [0, 0, -3] };

// ---- their clothes, as Smith drew them
const RAD = Math.PI / 180, SKY = 0xa8cede, FOLD = 0x4d7595, WHITE = 0xeef3f4, GREY = 0x8b7a92;
/** A pen that runs dry: inks what is already there along a line on a flattened surface, `across` telling how far along it a point lies. */
const stroke = (c: Clay, ink: number, w: number, line: readonly P2[], across: (x: number, y: number, z: number) => number, z0 = -14) => {
  const n = 7, path = line.map(([a, y]): V3 => [a, y, 0]), at = Array.from({ length: n + 1 }, (_, i) => curve(path, (i / n) * (path.length - 1))), ys = line.map((q) => q[1]), xs = at.map((q) => q[0]), x0 = Math.min(...xs) - 1.4, x1 = Math.max(...xs) + 1.4;
  c.tint(() => c.shape([-14, Math.min(...ys) - 1.4, z0, 14, Math.max(...ys) + 1.4, 14], (x, y, z) => {
    const X = across(x, y, z); let best = 9;
    if (X < x0 || X > x1) return Math.max(x0 - X, X - x1) + 0.4;
    for (let i = 0; i < n; i++) { const a = at[i], b = at[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((X - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), p = X - a[0] - dx * t, q = y - a[1] - dy * t; best = Math.min(best, Math.sqrt(p * p + q * q) - w * (1 - 0.85 * ((i + t) / n) ** 1.6)); }
    return best;
  }, ink));
};
/** The same round a limb about `R` thick: points [degrees round from the front, height]. */
const pen = (c: Clay, R: number, ink: number, w: number, ...p: P2[]) => { const mid = p[1][0], m = R * RAD; stroke(c, ink, w, p.map(([a, y]): P2 => [(a - mid) * m, y]), (x, _y, z) => (((Math.atan2(x, z) / RAD - mid + 900) % 360) - 180) * m); };
/** A figure's parts with more drawn on them (`+name`) or drawn otherwise (`name`), some with other settings. */
const drawnOn = (k: Kit, own: Record<string, (c: Clay) => void>, set: Record<string, object>): Kit => Object.create(k, { clay: { value: (n: string, o: Parameters<Kit['clay']>[1], draw: (c: Clay) => void) => k.clay(n, { ...o, ...set[n] }, own[n] ?? ((c) => { draw(c); own[`+${n}`]?.(c); })) } });
/** Which side of a limb faces us, in degrees round it. */
const facing = (pose: Pose, place: Place, joint: Joint): number => { const z = (p: V3) => spot(pose, place, joint, p)[2] - spot(pose, place, joint)[2]; return Math.atan2(z([1, 0, 0]), z([0, 0, 1])) / RAD; };
/** His breast: folds that fall from a white neckband. */
const breast = (c: Clay) => { for (const [w, ...p] of [[0.42, -44, 29.6, -50, 25, -47, 19.5], [0.36, -30, 27, -33, 24, -31, 21.6], [0.42, 42, 29.8, 47, 26.4, 52, 18], [0.36, 27, 26.6, 31, 23, 30, 17.4]]) pen(c, 9.6, FOLD, w, [p[0], p[1]], [p[2], p[3]], [p[4], p[5]]); };
/** The upper arms: cloth dragged down from the shoulder and heaped at the elbow. */
const upper = (s: 'L' | 'R') => (c: Clay) => { const a = facing(BLOWS, ANGEL, `arm${s}`), q = s === 'L' ? 1 : -1; for (const [w, ...p] of s === 'L' ? [[0.46, -52, -0.4, -22, -6, -26, -15.4], [0.4, 6, 0.2, 22, -4, 26, -8.4], [0.42, 54, -17.4, 30, -14, 4, -13.2]] : [[0.46, -44, 0.6, -24, -5, -20, -13], [0.4, -8, -0.6, 6, -4.4, 8, -7.6], [0.42, 46, -3, 36, -8, 40, -12]]) pen(c, 4.6, FOLD, w, [a + q * p[0], p[1]], [a + q * p[2], p[3]], [a + q * p[4], p[5]]); };
/** The white shirt sleeve inside, creased, with a band at the wrist. */
const lower = (s: 'L' | 'R') => (c: Clay) => { const a = facing(BLOWS, ANGEL, `fore${s}`); for (const [w, ...p] of [[0.4, -70, -13.2, -20, -12.6, 40, -13.8], [0.35, 66, -10.6, 30, -9.6, 4, -10.4], [0.35, -60, -8, -34, -7, -12, -7.6]]) pen(c, 3.4, GREY, w, [a + p[0], p[1]], [a + p[2], p[3]], [a + p[4], p[5]]); };
/** The wide blue sleeves, pushed up the forearm so that they lie in bunches, their mouths turned back. */
const sleeve = (s: 'L' | 'R') => (c: Clay) => {
  const m = joints(BLOWS)[`fore${s}`], d = [-m[4], -m[5], -m[6]], q = Math.hypot(d[0], d[2]) || 1, D = [d[0] / q, d[2] / q], X = [D[1], -D[0]], a0 = facing(BLOWS, ANGEL, `fore${s}`) * RAD, V = [Math.sin(a0), Math.cos(a0)], see = Math.atan2(V[0] * X[0] + V[1] * X[1], -(V[0] * D[0] + V[1] * D[1])) / (2 * Math.PI), hang = 5 + 3.3 * Math.min(1, q);
  const along = (w: number) => Math.max(0, (w * 12 - 2) / 10), tube = (u: number, v: number, cap: number, wide: number): V3 => { const a = u * Math.PI * 2, C = Math.cos(a), S = Math.sin(a), low = Math.max(0, -C), r = (4.4 + 1.6 * v + wide) * (1 - 0.92 * cap), out = -C * r + low ** 3 * hang * v * v, e = S * r * (1 - low * 0.35 * v); return [X[0] * e + D[0] * out, 6 - v * 20 + 1.4 * cap + d[1] * low * low * 5 * v, X[1] * e + D[1] * out]; };
  // Bunches run round the arm aslant, each deepest somewhere else.
  c.sheet(facet((u, w) => { const v = along(w), i = Math.round(u * 14) % 14, j = Math.round(w * 12), cap = Math.max(0, 1 - w * 6), p = tube(u, v, cap, cap > 0 ? 0 : (j & 1 ? 0.95 : -0.5) * (0.4 + hash(i, j + 3))); return [p[0], p[1] + (cap > 0 ? 0 : 0.9 * Math.sin(u * 6.28 + j)), p[2]]; }, 14, 12), 1, (u, w, side) => {
    if (side < 0) return WHITE;
    const v = along(w), x = (((u - see + 1.5) % 1) - 0.5) * 34, y = v * 20;
    for (const [x0, y0, x1, y1, bow, b] of BUNCH) { const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy, t = ((x - x0) * dx + (y - y0) * dy) / l; if (t > 0 && t < 0.95) { const off = ((x - x0) * dy - (y - y0) * dx) / Math.sqrt(l) - bow * 4 * t * (1 - t); if (Math.abs(off) < b * (1 - t) ** 0.6 + 0.1) return FOLD; } }
    return SKY;
  });
  // The cuff.
  c.sheet((u, v) => tube(u, 0.9 + 0.13 * v, 0, 0.9 + 0.5 * v), 0.9, (_u, v, side) => (side < 0 ? 0xc3d3de : v < 0.16 ? FOLD : WHITE));
};
/** Folds of the sleeve seen from the middle of the side we see: round it and along it from the elbow, how far they bow, how broad. */
const BUNCH: readonly (readonly number[])[] = [[-10, 2.6, 1, 5.4, 1.4, 0.8], [10, 5.8, -2, 8.6, -1.2, 0.75], [-10, 8, -4, 9.6, 0.8, 0.6], [10.4, 11, 0, 11.6, -1.4, 0.8], [-10, 12.6, 5, 14.6, 1.6, 0.85], [9, 15.2, 5, 15, 0.4, 0.5]];
/** Grave linen: strokes round the body as [degrees from the side we see, height], gathered at the girdle. */
const linen = (view: number, lines: readonly (readonly number[])[]) => (c: Clay) => { for (const [w, ...p] of lines) pen(c, 9.4, GREY, w, [view + p[0], p[1]], [view + p[2], p[3]], [view + p[4], p[5]]); };
/** The same on a skirt: [degrees from the side we see, from, to (0 girdle, 1 hem), how far it leans, breadth in degrees]. */
const hung = (view: number, folds: number, lines: readonly (readonly number[])[]) => (u: number, v: number, side: 1 | -1): number => {
  if (side < 0) return 0xb4a4b4;
  const a = (((u * 360 + 90 / folds - view + 900) % 360) - 180);
  for (const [at, from, to, lean, w] of lines) { const t = (v - from) / (to - from); if (t > 0 && t < 0.96 && Math.abs(a - at - lean * t * t) < w * (1 - t) ** 0.6 + 0.4) return GREY; }
  return LINEN;
};

/** An open coffin of thick stone, rim at y 0. */
const coffin = (k: Kit, n: string, w: number, d: number, at: V3, turn: number, h = 60): void => {
  k.clay(n, { at, rot: [0, turn, 0], group: n, res: 0.9, soft: 0.4 }, (c) => {
    const inside = (x: number, z: number) => Math.abs(x) < w / 2 - 7.5 && Math.abs(z) < d / 2 - 7.5;
    c.box(0, -h / 2, 0, w, h, d, 0.6, (x, y, z) => (inside(x, z) ? 0x2b2230 : y > -1.4 ? 0xd9ccce : y > -7 && y < -5.4 ? 0x7d6c7c : STONE));
    c.cut(() => c.box(0, 0, 0, w - 16, 44, d - 16, 0.4, 0x2b2230));
  });
};

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.2, 0xd5e9ee], [0.02, 0xbfe0ea], [0.2, 0x92cbe0], [0.6, 0x5fa9cc], [1, 0x3d83b0]] });
    k.light({ dir: [-0.34, 0.6, 0.72], tones: 'day', ink: 0.6, area: { r: 230, at: [0, 140, 0] }, fog: { color: 0xc8e2ea, near: 700, far: 2600, max: 0.5 } });
    k.world({ eye: [-14, 92, 540], at: [0, 166, 0], fit: [262, 344], yaw: 40, pitch: [-8, 36] });

    // A cold sea, and the mountains of ice.
    k.water({ y: 0, rect: [-1600, -1100, 1600, 700], colors: [0x3b82a8, 0x66a9c6, 0xeaf4f2], scale: 9, swell: 2, shine: 0.16 });
    ridge(k, 'ice', { at: [-40, -6, -1130], w: 1900, h: on(0, 141, -1130)[1] + 6, d: 160, peaks: 11, seed: 5, colors: [0x8cc6de, 0x5f9fc4], snow: 0.8, snowColors: [0xf7f6f4, 0xc7dcea], top: (u) => 0.78 + 0.22 * Math.sin(u * 23) ** 2 });
    ridge(k, 'ice2', { at: [900, -6, -1000], w: 1100, h: 210, d: 160, peaks: 6, seed: 9, colors: [0x8cc6de, 0x5f9fc4], snow: 0.7, snowColors: [0xf7f6f4, 0xc7dcea] }); k.copy('ice3', 'ice2', { at: [-1000, -6, -980], scale: 1.1 });
    for (const [i, [x, w]] of [[-150, 300], [205, 280]].entries()) { ridge(k, `isle${i}`, { at: [x, -3, -560 - 20 * i], w, h: 34, d: 60, kind: 'fells', peaks: 3, seed: 3 + i, colors: [0x5f8f86, 0x47736f] }); }
    for (const [i, [x, y, z, h]] of [[-98, 78, -520, 50], [-84, 78, -540, 36], [97, 76, -520, 48], [110, 76, -540, 40]].entries()) roundTree(k, `tree${i}`, { at: on(x, y, z), h, seed: i, greens: [0x4a7a72, 0x5f9484, 0x355c5e, 0x76a892] });

    // Coffins, their lids thrown off.
    coffin(k, 'k0', 88, 150, [-80, 16, -10], 14); coffin(k, 'k1', 96, 104, [-3, 15, 14], 0); coffin(k, 'k2', 92, 150, [78, 16, -14], -14);
    k.clay('lid0', { at: [-124, 6, -38], rot: [0, 14, 54], group: 'lid0', res: 0.9, soft: 0.4 }, (c) => c.box(0, 22, 0, 9, 84, 128, 1, (x) => (Math.abs(x) > 3.4 ? 0xc9babd : STONE))); k.copy('lid1', 'lid0', { at: [124, 6, -44], rot: [0, -14, -54] });
    coffin(k, 'k3', 78, 46, on(-20, 74, -330), 6, 40); coffin(k, 'k4', 104, 46, on(24, 74, -318), -5, 40);

    const shroud = { color: LINEN, neck: 'round', sleeves: 'none' } as const;
    person(drawnOn(k, { '+m.body.s': linen(-122, [[0.55, 18, 6.9, 21, 14, 30, 22.6], [0.45, -8, 6.9, -6, 8.6, -10, 11.4], [0.5, -30, 6.9, -26, 10.6, -31, 16.6], [0.5, 34, 24.6, 14, 21.6, -4, 21.2]]) }, { 'm.body.s': { res: 2.7 }, 'm.skirt': { res: 1.7 } }), 'm', MAN0, { ...MAN, skin: DEAD, face: { mood: 'glad' }, hair: { style: 'locks', color: 0x3a2a2a }, top: { ...shroud, belt: 0xb9aab4 }, skirt: { color: LINEN, len: 34, flare: 0.35, folds: 8, lining: 0xb4a4b4, paint: hung(-122, 8, [[-30, 0.02, 0.8, -14, 3], [-10, 0.02, 0.42, 3, 2.4], [12, 0.02, 0.6, 9, 2.6], [34, 0.02, 0.96, 16, 3]]) }, hands: { L: 'flat', R: 'flat' }, legs: { shoe: 'bare' } });
    person(drawnOn(k, { '+w.body.s': linen(86, [[0.55, -18, 6.9, -20, 13.6, -34, 20.4], [0.45, 4, 6.9, 7, 9, 4, 12], [0.5, 26, 6.9, 23, 12, 30, 16.8]]) }, { 'w.body.s': { res: 2.7 }, 'w.skirt': { res: 1.7 } }), 'w', WOMAN0, { ...WOMAN, skin: DEAD, face: { mood: 'glad', lips: 0xb86a68 }, hair: { style: 'long', color: 0xeec84a }, top: { ...shroud, belt: 0xb9aab4 }, skirt: { color: LINEN, len: 50, flare: 0.3, folds: 9, lining: 0xb4a4b4, paint: hung(86, 9, [[30, 0.02, 0.5, 14, 2.8], [10, 0.02, 0.92, 10, 3], [-10, 0.02, 0.32, -5, 2.4], [-28, 0.02, 0.7, -13, 3]]) }, hands: { L: 'open', R: 'open' }, legs: { shoe: 'bare' } });
    person(drawnOn(k, { '+c.body.s': linen(180, [[0.6, -26, 6.9, -22, 13, -30, 20.4], [0.5, 2, 6.9, 5, 8.6, 2, 11], [0.55, 24, 6.9, 20, 10.6, 24, 15.4]]) }, { 'c.body.s': { res: 3 }, 'c.skirt': { res: 1.7 } }), 'c', CHILD0, { ...CHILD, skin: DEAD, face: { mood: 'glad' }, hair: { style: 'curls', color: 0x3a2a2a }, top: { ...shroud, belt: 0xb9aab4 }, skirt: { color: LINEN, len: 30, flare: 0.4, folds: 7, lining: 0xb4a4b4, paint: hung(180, 7, [[-30, 0.02, 0.86, -18, 3.4], [-4, 0.02, 0.44, 4, 2.6], [20, 0.02, 0.66, 14, 3]]) }, hands: { L: 'open', R: 'open' }, legs: { shoe: 'bare' } });
    for (const [n, x, y, s, turn] of FAR) { const p = on(x, y, -326); person(k, `f${n}`, CALLED, { at: [p[0], p[1] - 88 * s, p[2]], rot: [0, turn, 0], scale: s, age: n === 'c' ? 'child' : 'grown', sex: n === 'w' ? 'woman' : 'man', skin: DEAD, face: { mood: 'glad', bold: 1.8 }, hair: { style: n === 'w' ? 'long' : 'short', color: 0x4a3530 }, top: shroud, skirt: { color: LINEN, len: 40, folds: 5 }, hands: { L: 'open', R: 'open' }, legs: { shoe: 'bare' } }); }

    // The angel.
    person(drawnOn(k, { '+a.body.s': breast, '+a.armL.s': upper('L'), '+a.armR.s': upper('R'), '+a.foreL.s': lower('L'), '+a.foreR.s': lower('R'), 'a.sleeveL': sleeve('L'), 'a.sleeveR': sleeve('R') }, { 'a.sleeveL': { res: 2 }, 'a.sleeveR': { res: 1.4 }, 'a.body.s': { res: 2.9 }, 'a.armL.s': { res: 3.2 }, 'a.armR.s': { res: 3.2 } }), 'a', BLOWS, {
      ...ANGEL, age: 'young', skin: 0xe89a5c, face: { mood: 'stern', brow: 0x8a4a1c, lips: 0xb8483a }, hair: { style: 'curls', color: 0xf6d548 },
      top: { color: SKY, sleeves: 'wide', neck: 'round', trim: WHITE, cuff: WHITE }, hands: { L: 'fist', R: 'fist' }, apart: ['L', 'R'],
    });
    // Tongues of fire in the curls.
    k.clay('blaze', { parent: 'a.skull', group: 'a.blaze', res: 1.8, turn: 0.2 }, (c) => { for (const [x, y, z, a, s] of [[7.4, 15.4, 0, -58, 0.95], [8.4, 10.4, -1, -86, 0.8], [4.6, 18, 0, -26, 0.75], [-6.6, 16.6, 0, 42, 0.75]]) c.at([x, y, z], [0, 0, a], () => { c.prism([[-2.6, -1.5], [-3, 2.6], [-0.8, 4.4], [-1, 8.6], [2, 5], [2.9, 1.4], [2, -1.5]], 'z', -1, 1.4, 0xe4532e); c.prism([[-1.2, -1], [-1.3, 1.8], [0.2, 4.6], [1.3, 1.4], [1, -1]], 'z', 0, 2, 0xf8a838); }, s); });
    k.pivot('back', { at: [-8, 240, -62], scale: 2.7 });
    wings(k, 'wing', { parent: 'back', span: 214, fold: 0.42, colors: 'crimson', group: 'wing', shadow: false });
    k.pivot('horn', { at: LIPS, rot: lay(horn(0).axis, [0, 0, 1]) });
    trumpet(k, 'trump', { parent: 'horn', length: LONG, group: 'trump', pop: true });

    // He throws no shadow on them.
    for (const n of k.data.nodes) if (/^(a|trump|horn|wing)\b/.test(n.name)) n.shadow = false;

    // The clouds he comes out of.
    const G = { colors: [0xc6b7bb, 0x97879a, 0x5f5168] as const, kind: 'heap' as const, shadow: false, curls: 3 };
    cloud(k, 'c0', { at: [-84, 176, -8], w: 118, h: 66, seed: 4, ...G }); cloud(k, 'c1', { at: [84, 184, -18], w: 116, h: 92, seed: 7, flip: true, ...G }); cloud(k, 'c2', { at: [-4, 170, -44], w: 176, h: 58, seed: 11, ...G });
    for (const [i, [x, y, z, s, of]] of [[-190, 214, -90, 1.5, 1], [200, 238, -110, 1.6, 0], [-60, 178, -150, 1.7, 0], [70, 186, -160, 1.7, 1], [-330, 250, -240, 2.2, 0], [350, 214, -260, 2.3, 1], [-150, 420, -330, 1.9, 1], [240, 470, -360, 2, 0], [30, 560, -300, 2.1, 1]].entries()) k.copy(`d${i}`, `c${of}`, { at: [x, y, z], scale: s });

    // The sound of it: strokes from the bell, and rings that go out over the water.
    k.pivot('mouth', { parent: 'horn', at: [0, -LONG - 4, 0] });
    for (const j of [0, 1]) k.clay(`note${j}`, { parent: 'mouth', group: `note${j}`, ink: false, shadow: false, res: 1.4, pop: true }, (c) => c.glow(4, () => { for (let i = 0; i < 6; i++) { const a = ((i + j / 2) / 6) * 360; c.at([0, 0, 0], [0, a, 0], () => c.limb([5, 0, 0], [j ? 11 : 9, j ? -22 : -15, 0], 0.7, 0.35, 0xfff3c4)); } }));
    k.clay('ring0', { group: 'ring0', ink: false, shadow: false, res: 2 }, (c) => c.glow(4, () => c.lathe(0, 0, 0, [[-0.5, 28.6], [0.5, 28.6], [0.5, 30], [-0.5, 30]], 0xfffbe6)));
    for (let i = 1; i < 4; i++) k.copy(`ring${i}`, 'ring0', { group: `ring${i}` });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), breath = wave(t, 2, 0.1);
    // He breathes in and lowers it to them; then the blast, with the bell going up, and it dies away over the water.
    const [chest, up, call, rest] = keys(t, [[0, 0, 0, 0, 0], [0.1, 0, 0, 0, 0], [0.24, 0.3, -0.1, 0, 1], [0.36, 1, -0.18, 0, 1], [0.4, 1, -0.2, 0, 1], [0.46, 0, 1, 1, 0], [0.74, -0.2, 0.9, 1, 0], [0.94, 0, 0, 0, 0]]);
    const loud = t > 0.42 && t < 0.78 ? 1 : 0, shiver = loud * wave(t, 40);
    const { from, axis } = horn(up, chest), A = lay(axis, [0, 0, 1]), A0 = lay(horn(0).axis, [0, 0, 1]);
    strike(r, 'a', BLOWS, blow(up, chest)); r.show('a.blink', loud > 0); r.show('a.face', !loud);
    for (const s of ['L', 'R']) for (const j of ['leg', 'shin', 'foot']) r.show(`a.${j}${s}.s`, false);
    r.move('horn', from[0] - LIPS[0], from[1] - LIPS[1], from[2] - LIPS[2]); r.turn('horn', A[0] - A0[0], A[1] - A0[1], A[2] - A0[2] + 0.5 * shiver);
    beatWings(r, 'wing', t, { beats: 1, amp: 5 }); r.turn('back', -6 * call, 0, 0);
    for (const [i, n] of ['note0', 'note1'].entries()) { r.show(n, loud ? Math.floor(t * DRAWINGS) % 4 >> 1 === i : i === 0 && t < 0.16); r.scale(n, loud ? 1.5 : 1); }
    for (let i = 0; i < 4; i++) { const u = (t - 0.45 - i * 0.06) / 0.34; r.show(`ring${i}`, u > 0 && u < 1); r.move(`ring${i}`, 16, 8, 70); r.scale(`ring${i}`, 0.4 + 11 * u); }

    // The dead: bowed for a breath, then up, all at once.
    for (const [n, built, now, p] of [['m', MAN0, manAt, 0], ['w', WOMAN0, womanAt, 0.02], ['c', CHILD0, childAt, 0.045]] as const) {
      const [, , go, low] = keys(Math.max(0, t - p), [[0, 0, 0, 0, 0], [0.1, 0, 0, 0, 0], [0.24, 0, 0, 0, 1], [0.41, 0, 0, 0, 1], [0.48, 0, 0, 1.08, 0], [0.53, 0, 0, 1, 0], [0.76, 0, 0, 1, 0], [0.92, 0, 0, 0, 0]]);
      idle(r, n, t, { calm: 0.5, phase: p * 9 }); strike(r, n, built, blend(now(go), n === 'w' ? { ...REST, head: [6, 0, 0] } : REST, ease(low))); r.move(n, 0, 2 * breath - 7 * ease(low) + 5 * go, 0);
    }
    for (const [i, [n]] of FAR.entries()) { strike(r, `f${n}`, CALLED, blend(CALLED, REST, rest)); r.show(`f${n}.blink`, false); r.move(`f${n}`, 0, 1.4 * wave(t, 2, i * 0.3) - 3 * rest, 0); r.turn(`f${n}.armL`, 0, 0, 6 * wave(t, 2, i * 0.2)); r.turn(`f${n}.armR`, 0, 0, -6 * wave(t, 2, i * 0.2)); }
    // Stone afloat.
    for (let i = 0; i < 5; i++) { const n = `k${i}`, q = hash(i, 3); r.move(n, 0, 1.6 * wave(t, 2, q) + 1.4 * call * wave(t, 6, q), 0); r.turn(n, 1.1 * wave(t, 2, q + 0.2), 0, 1.4 * wave(t, 1, q)); }
    r.turn('lid0', 0, 0, 1.4 * wave(t, 2, 0.5)); r.turn('lid1', 0, 0, 1.4 * wave(t, 2, 0.1));
    for (let i = 0; i < 3; i++) r.move(`c${i}`, 2 * wave(t, 1, i * 0.3), 1.5 * wave(t, 1, i * 0.4), 0);
    r.camera(4 * wave(time, 1) + 0.6 * shiver, 3 * wave(time, 1, 0.3) + 7 * bump(t, 0.42, 0.9), 0);
  },
  audio: { root: 'D3', scale: 'mixolydian', space: 0.7, layers: [{ type: 'choir', gain: 0.4 }, { type: 'sea', gain: 0.3 }, { type: 'wind', gain: 0.2 }], events: [{ type: 'trumpet', gain: 0.6, at: [0.42, 0.6] }, { type: 'bell', gain: 0.22, every: 17 }] },
});
