/**
 * Page of Swords. Up on the hill in a high wind, sword ready in both hands, looking back over his
 * shoulder: quick, watchful, all nerves. Kept from Smith's card: plum tunic with a white collar, yellow
 * sleeves and hose, red cuffed boots, hair streaming, the crowd of heavy clouds, a flight of birds,
 * wind-bent trees, green and yellow hilltop, blue hills beyond.
 */
import { curve, facet, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { defineScene, held, keys, wave, type Kit } from '../../engine/kit';
import { birds, cloud, flapBirds, tuft, windTree } from '../../models/nature';
import { joints, person, reach, SKIN, strike, type Place, type Pose } from '../../models/people';
import { sword } from '../../models/regalia';

const LOOP = 8, DRAWINGS = 64;
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const PLACE: Place = { at: [2, 26, 0], rot: [0, 24, 0], scale: 2.17 };
/** Two hands on the grip: [middle of the grip, direction of the blade]. */
const guard = (p: Pose, [x, y, z]: number[], [a, b, c]: number[]): Pose => {
  const l = Math.hypot(a, b, c), d = [a / l, b / l, c / l], g = [d[0], d[1], d[2]] as const;
  p = reach(p, PLACE, 'handL', [x + d[0] * 9, y + d[1] * 9, z + d[2] * 9], { grip: g, bend: [1, -0.7, -0.4] });
  return reach(p, PLACE, 'handR', [x - d[0] * 9, y - d[1] * 9, z - d[2] * 9 + 3], { grip: g, bend: [-1, -0.8, 0.3] });
};
const STAND = reach(reach({ body: [-3, 0, -7], head: [4, -78, 4], hips: [0, 0, 2] }, PLACE, 'footR', [-64, 52, -2]), PLACE, 'footL', [13, 53, 8]);
const POSE = guard({ ...STAND, footR: [0, -34, -6], footL: [0, 8, 0] }, [48, 232, 40], [0.2, 0.96, 0.1]);

// ---- his clothes, as Smith drew them
const PLUM = 0x9a4660, FOLD = 0x4d1b36, GOLD = 0xe9cf5c, OCHRE = 0x8a6426, HAIR = 0xb06a30, RAD = Math.PI / 180;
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
/** A figure's parts with more drawn on them (`+name`), or drawn otherwise (`name`). */
const drawnOn = (k: Kit, own: Record<string, (c: Clay) => void>, lit: Record<string, number>): Kit => Object.create(k, { clay: { value: (n: string, o: Parameters<Kit['clay']>[1], draw: (c: Clay) => void) => k.clay(n, n in lit ? { ...o, turn: lit[n] } : o, own[n] ?? ((c) => { draw(c); own[`+${n}`]?.(c); })) } });
/** The jerkin: laced down the front, drawn in by the belt. */
const jerkin = (c: Clay) => {
  // The white collar with its tail.
  c.tint(() => { c.tube([[-6.2, 33, -1], [-6, 30.6, 4], [0, 27, 6.6], [6, 30.6, 4], [6.2, 33, -1]], 1.7, 0xf0ebe2, 1.6); c.tube([[0, 27, 7], [0.5, 24.6, 7.3], [0.3, 21.4, 7.6]], [1.5, 0.9, 0.2], 0xf0ebe2); });
  pen(c, 9.6, FOLD, 0.62, [3, 6.7], [1, 13], [3, 18], [2, 21]);
  for (const [y, w, d] of [[8.4, 9, 0.6], [11.4, 14, -0.5], [14.2, 10, 0.8], [17.4, 15, 0.3]]) pen(c, 9.6, FOLD, 0.5, [3, y], [3 + w * 0.6, y + d * 0.6], [3 + w, y + d]);
  pen(c, 9.6, FOLD, 0.6, [27, 6.7], [29, 12], [34, 19.5]);
  pen(c, 9.6, FOLD, 0.55, [46, 6.7], [50, 9], [51, 13]);
  pen(c, 9.6, FOLD, 0.6, [-20, 6.7], [-24, 8.4], [-23, 11.4]);
  pen(c, 9.6, FOLD, 0.65, [-68, 17.5], [-58, 14.6], [-44, 13]);
  pen(c, 9.6, FOLD, 0.55, [-82, 6.7], [-76, 8], [-73, 9.4]);
};
/** Which way the bend of an elbow opens, in degrees round the forearm and round the upper arm. */
const crook = ([x, y, z]: V3): P2 => { const [a, b, c, d, e, g] = [Math.cos(x * RAD), Math.sin(x * RAD), Math.cos(y * RAD), Math.sin(y * RAD), Math.cos(z * RAD), Math.sin(z * RAD)]; return [Math.atan2(a * g, -b) / RAD, Math.atan2(c * g - d * b * e, -d * g - c * b * e) / RAD]; };
/** Yellow sleeves, full above the elbow and drawn tight in the bend of it. */
const upper = (at: number) => (c: Clay) => {
  const R = (y: number): P2 => { const q = Math.max(0, 1 - ((y + 12.5) / 8) ** 2); return [3.7 + 1.2 * q, 4.1 + 1.2 * q]; };
  c.plate([-19.6, -16.5, -12, -7.5, -3].map((y) => [y, ...R(y)]), GOLD, { n: 7 });
  pen(c, 4.6, OCHRE, 0.6, [at + 20, -18.6], [at + 52, -16], [at + 78, -11.6]);
  pen(c, 4.6, OCHRE, 0.55, [at - 16, -18.2], [at - 44, -16.4], [at - 80, -15]);
  pen(c, 4.6, OCHRE, 0.55, [at + 104, -17.6], [at + 112, -14.6], [at + 110, -12.4]);
};
const lower = (at: number) => (c: Clay) => {
  pen(c, 4.6, OCHRE, 0.6, [at + 10, -1.4], [at + 46, -3], [at + 84, -7.4]);
  pen(c, 4.6, OCHRE, 0.55, [at - 8, -2], [at - 40, -3], [at - 66, -4]);
  pen(c, 4.6, OCHRE, 0.5, [at + 6, -5], [at + 34, -7], [at + 52, -9.6]);
  pen(c, 4.6, OCHRE, 0.5, [at + 120, -14.6], [at + 90, -13], [at + 64, -12.8]);
};
/** Where his neck is, in degrees round an upper arm: there the short sleeve is cut away, so the white collar stays in sight. */
const inward = (s: 'L' | 'R') => { const J = joints(POSE), m = J[`arm${s}`], n = J.head, v = [3, 7, 11].map((i) => n[i] - m[i]), to = (c: number) => m[c] * v[0] + m[4 + c] * v[1] + m[8 + c] * v[2]; return Math.atan2(to(0), to(2)); };
/** Short sleeves of the jerkin over them, slashed, their edge torn into points. */
const cap = (k: Kit, s: 'L' | 'R', turn: number) => k.clay(`cap${s}`, { parent: `p.arm${s}`, group: 'cap', res: 2.4 }, (c) => {
  const neck = inward(s);
  c.plate([[-2.4, 5.7, 6.2], [1.6, 4.2, 4.8], [3, 2, 3]], PLUM, { n: 9 });
  const N = 12, edge = (q: number) => { const i = Math.floor(q), h = (j: number) => ((j % N) & 1 ? 2 + 2.2 * hash(j % N, 5) : 0.7 * hash(j % N, 6)); return h(i) + (h(i + 1) - h(i)) * (q - i); };
  c.sheet((u, v) => { const a = (u * 360 + turn) * RAD, y = -1.2 - v * (5 + edge(u * N)) * (1 - 0.8 * Math.max(0, Math.cos(a - neck))); return [Math.sin(a) * (6 + 0.5 * v), y, Math.cos(a) * (6.5 + 0.5 * v)]; }, 0.9, (u, v) => {
    // A slit from the edge upward in every other gap, yellow showing through it.
    const q = (u * N) / 2, f = Math.abs(q - Math.floor(q + 0.5)), w = 0.21 * v - 0.03;
    return f < w ? GOLD : f < w + 0.07 * v ? FOLD : PLUM;
  });
});
/** His skirt: short pleats of uneven breadth, no two ending at one height, blown toward the right. */
const PLEATS = 14, MARK: readonly (readonly number[])[] = [[0, 0.5, 1, 0.35], [1, 0.62, 0, 0.7], [2, 0.5, 0, 0.3], [13, 0.25, 0, 0.45], [0, 0.7, 0, 0.55], [12, 0.36, 1, 0.45], [11, 0.22, 0, 0.8], [10, 0.25, 1, 0.7]];
const LEGS = (['L', 'R'] as const).map((s) => joints({ ...POSE, hips: [0, 0, 0] })[`leg${s}`]);
/** The line of the cloth at one height, in the direction (sin, cos): round the hips, and round both thighs wherever they go. */
const girth = (sin: number, cos: number, y: number, x: number, z: number): P2 => {
  const at = [[0, 0, Math.hypot(x * sin, z * cos)], ...LEGS.map((m) => { const t = Math.min(0, y - 2) / m[5]; return [m[3] + m[1] * t, m[11] + m[9] * t, 7.2 * Math.min(1, (6 - y) / 13)]; })], w = at.map(([a, b, q]) => Math.exp((a * sin + b * cos + q) * 0.6)), all = w[0] + w[1] + w[2];
  return [0, 1].map((i) => at.reduce((q, p, j) => q + ((p[i] + p[2] * (i ? cos : sin)) * w[j]) / all, 0)) as unknown as P2;
};
/** Pleats left of the middle fold one way, those to the right the other. */
const edge = (j: number) => j + 0.45 * (hash(j % PLEATS, 3) - 0.5);
const flip = (j: number) => j < 6 || j === PLEATS;
const skirt = (c: Clay) => c.sheet(facet((u, v) => {
  const i = Math.round(u * PLEATS * 4) % (PLEATS * 4), j = Math.floor(i / 4), g = i % 4, f = flip(j), a = ((edge(j) + (f ? [0, 0.1, 0.56, 0.92] : [0.08, 0.44, 0.9, 0.98])[g] * (edge(j + 1) - edge(j))) / PLEATS) * Math.PI * 2, [y, x, z] = [[4.6, 9.2, 7.6], [-0.5, 10.4, 9], [-6.5, 12.2, 11.2], [-12, 13.8, 13], [-18, 15.4, 14.6]][Math.round(v * 4)];
  const out = 1 + (f ? [-0.12, 0.06, 0.04, 0] : [0, 0.04, 0.06, -0.12])[g] * (0.35 + v), low = v ** 3 * (4.2 * hash(j, 8) + (f ? [-1, 2.4, -0.4, 1.8] : [1.8, -0.4, 2.4, -1])[g]);
  const p = girth(Math.sin(a), Math.cos(a), y, x, z);
  return [p[0] * out + 2 * v * v, y - low, p[1] * out + v * v];
}, PLEATS * 4, 4), 0.8, (u, v, side) => {
  if (side > 0) return FOLD;
  const q = u * PLEATS, j = Math.floor(q), p = q - j, f = flip(j);
  if (f ? p < 0.25 : p > 0.5 && p < 0.75) return 0x6b2944;
  for (const [m, at, from, to] of MARK) if (j === m) { const s = (v - from) / (to - from); if (s > 0 && s < 0.97 && Math.abs(p - at) < 0.034 * (1 - s) ** 0.9 + 0.004) return FOLD; }
  return PLUM;
});
/** Hair torn back by the wind, strand by strand: from the back of the head, how far, how high it ends, to which side, how thick. */
const STRANDS: readonly (readonly number[])[] = [[17, 25, 23, 2, 1.9], [15, 31, 17.5, -2, 2.1], [13, 22, 14, 3, 2], [10.5, 28, 10, -1, 2.2], [8, 19, 5.5, 2.4, 1.8], [12, 34, 20, 0.6, 1.1], [6, 24, 1.5, -2, 1.3]];
/** Boots with their tops turned down, laced in front. */
const boot = (c: Clay) => {
  const INKED = 0x6b1720;
  pen(c, 4.6, INKED, 0.55, [-6, -16], [-2, -20], [-4, -25.5]);
  for (const [y, w] of [[-18, 26], [-20.6, 17], [-23, 22]]) pen(c, 4.6, INKED, 0.45, [-w, y + 0.4], [0, y], [w * 0.8, y + 0.7]);
  pen(c, 4.6, 0x94262a, 0.6, [-34, -8.6], [-26, -11.4], [-29, -13.6]);
  pen(c, 4.6, 0x94262a, 0.55, [38, -15.2], [47, -12.6], [46, -11]);
};
const thigh = (c: Clay) => c.plate([[-30.5, 3.4, 3.7, 0, 0.3], [-20, 4.4, 4.8, 0, 0.3], [-9, 4.6, 5], [-6, 3.6, 4]], 0xe0c468, { n: 8 });
const flying = (c: Clay) => STRANDS.forEach(([y, l, up, x, r], i) => {
  const w = i & 1 ? 1.5 : -1.5;
  c.tube([[x * 0.8, y, -4], [x * 1.1, y - 0.6, -9], [x, y + (up - y) * 0.45 + w, -9 - l * 0.42], [x * 0.7, y + (up - y) * 0.7 - w, -9 - l * 0.74], [x * 0.5, up + w, -9 - l]], [r * 0.8, r, r * 0.85, r * 0.55, 0.25], i > 4 ? 0x7c431f : HAIR, 1);
});
const hill = (x: number, z: number) => {
  const r = Math.hypot((x + 14) / 1.5, z + 6);
  return 41 - smooth(14, 230, r) * 130 + 5 * (noise(x / 34 + 4, z / 30) - 0.5) - 0.1 * Math.max(0, x);
};

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(2);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xd6ecea], [0, 0xbfe3ea], [0.25, 0x8fcfe4], [0.6, 0x62b0d4], [1, 0x468fbd]] });
    k.light({ dir: [-0.6, 0.7, 0.42], tones: 'day', ink: 0.55, area: { r: 220, at: [0, 130, 0] }, fog: { color: 0xbfdfe8, near: 700, far: 2600, max: 0.6 } });
    k.world({ eye: [-46, 116, 520], at: [6, 182, 0], fit: [250, 350], yaw: 40, pitch: [-8, 36] });

    // The hilltop: bands of green and yellow grass combed by the wind, as Smith drew them.
    k.land({ rect: [-420, -330, 420, 260], cell: 9, height: hill, color: (x, z, h) => {
      const v = (z * 0.62 + x * 0.16 + h * 0.3 + 34 * noise(x / 74, z / 90)) / 12, b = Math.floor(v), f = v - b;
      return f < 0.09 && hash(Math.floor(x / 46), b) > 0.35 ? 0x3e5c3a : [0x7fa657, 0xb9c067, 0x6c9652, 0xd2bf62, 0x8bb060][((b % 5) + 5) % 5];
    } });
    k.land({ rect: [-1500, -1100, 1500, -500], cell: 22, texel: 2, shade: 0.7, height: (x, z) => -190 + 70 * noise(x / 210, z / 300) + 120 * noise(x / 90 + 5, z / 160) * smooth(-520, -800, z), color: (x, z) => (noise(x / 120, z / 60) > 0.55 ? 0x6d9cb4 : 0x537f9f) });

    // Clouds piling up behind him, and one behind his head.
    cloud(k, 'c0', { kind: 'heap', at: [-66, 262, -260], w: 130, h: 96, seed: 2, colors: 'grey', curls: 0 });
    cloud(k, 'c1', { kind: 'heap', at: [118, 208, -300], w: 170, h: 150, seed: 5, colors: 'grey', curls: 0 });
    cloud(k, 'c2', { kind: 'heap', at: [-92, 78, -380], w: 210, h: 150, seed: 8, colors: 'grey', curls: 0 });
    cloud(k, 'c3', { kind: 'heap', at: [108, 52, -430], w: 270, h: 150, seed: 11, colors: 'grey', curls: 0 });
    cloud(k, 'c4', { kind: 'heap', at: [430, 250, -560], w: 330, h: 190, seed: 14, colors: 'grey', curls: 0 });
    cloud(k, 'c5', { kind: 'heap', at: [-460, 180, -620], w: 360, h: 210, seed: 17, colors: 'grey', curls: 0 });
    cloud(k, 'c6', { kind: 'heap', at: [90, 620, -640], w: 330, h: 180, seed: 20, colors: 'grey', curls: 0 });

    windTree(k, 't0', { at: [-104, -6, -120], h: 62, bend: 0.6 }); windTree(k, 't1', { at: [-128, -14, -150], h: 70, bend: 0.7 }); windTree(k, 't2', { at: [236, -80, -160], h: 90, bend: 0.65 });
    for (const [i, [x, z, h]] of [[-92, 60, 1], [70, 46, 0.8], [118, -40, 1.1], [-40, 96, 0.9], [36, 110, 1]].entries()) tuft(k, `g${i}`, { at: [x, hill(x, z) - 1, z], scale: h, color: 0x5d8244 });
    birds(k, 'b', { at: [-28, 338, -140], n: 9, spread: [66, 22, 40], size: 9 });

    const [foreL, armL] = crook(POSE.foreL!), [foreR, armR] = crook(POSE.foreR!);
    person(drawnOn(k, { '+p.body.s': jerkin, '+p.armL.s': upper(armL), '+p.armR.s': upper(armR), '+p.foreL.s': lower(foreL), '+p.foreR.s': lower(foreR), '+p.hair': flying, 'p.legL.s': thigh, 'p.legR.s': thigh, '+p.shinL.s': boot, '+p.shinR.s': boot }, { 'p.body.s': -0.25 }), 'p', POSE, {
      ...PLACE, age: 'young', skin: SKIN.warm, face: { mood: 'stern' }, hair: { style: 'short', color: HAIR },
      top: { color: PLUM, sleeves: 'tight', sleeve: GOLD, trim: 0xf0ebe2, belt: 0x2c2434 },
      legs: { color: 0xe0c468, shoe: 'cuffed', shoeColor: 0xc2392e, sole: 0xd8523f }, hands: { L: 'fist', R: 'fist' },
    });
    cap(k, 'L', 20); cap(k, 'R', 0);
    k.clay('p.skirt', { parent: 'p.hips', group: 'p', res: 1.6, turn: 0.1, wave: { from: [0, 0, 0], along: [0, -19, 0], amp: [3, 0, 2], cycles: 1, waves: 0.6 } }, skirt);
    k.pivot('grip', { parent: 'p.handL', at: [0, -4.6, -4], rot: [90, 0, 0] });
    sword(k, 'blade', { parent: 'grip', rot: [0, 158, 0], size: 1.16, gold: 0xc4d2dc, group: 'blade', pop: true });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), gust = wave(t, 4), breath = wave(t, 3);
    // Something moves behind him. He swings the blade round to it, holds, and comes back on guard.
    const [turn, x, y, a, dip] = keys(t, [[0, 0, 0, 0, 0, 0], [0.34, 0, 0, 0, 0, 0], [0.42, 0.25, 4, 8, 0.16, -1], [0.48, -0.5, -44, -16, -0.86, 3], [0.53, -0.42, -40, -12, -0.7, 2], [0.72, -0.42, -40, -12, -0.72, 2], [0.84, 0, 0, 0, 0, 0]]);
    const now = guard({ ...STAND, footR: POSE.footR, footL: POSE.footL, body: [-3 + 1.3 * breath + dip, 30 * turn, -7 + 1.2 * gust], head: [4 - breath, -78 - 26 * turn + 3 * wave(t, 2, 0.2), 4] }, [48 + x, 232 + y + 1.6 * breath, 40 + 8 * Math.abs(turn)], [0.2 + a + 0.015 * gust, 0.96, 0.1]);
    strike(r, 'p', POSE, now);
    r.turn('p.hair', 3 * gust, 5 * wave(t, 4, 0.2), 0); r.show('p.blink', Math.abs(t - 0.2) < 0.01 || Math.abs(t - 0.9) < 0.01); r.show('p.face', !(Math.abs(t - 0.2) < 0.01 || Math.abs(t - 0.9) < 0.01));
    flapBirds(r, 'b', t, { n: 9 });
    for (let i = 0; i < 7; i++) r.move(`c${i}`, (12 + i * 3) * wave(time, 1, i * 0.17), 3 * wave(time, 1, i * 0.29), 0);
    r.camera(4 * wave(time, 1) + 14 * turn, 2 * wave(time, 2, 0.2), -20 * Math.abs(turn));
  },
  audio: { root: 'D3', scale: 'dorian', space: 0.3, layers: [{ type: 'gale', gain: 0.6 }, { type: 'cloth', gain: 0.3 }, { type: 'drone', gain: 0.15, tone: 0.5 }], events: [{ type: 'whoosh', gain: 0.5, at: 0.4 }, { type: 'crow', gain: 0.5, every: 9 }, { type: 'swordRing', gain: 0.25, at: 0.447 }] },
});
