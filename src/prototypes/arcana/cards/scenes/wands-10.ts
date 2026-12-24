/**
 * Ten of Wands. He has taken on all of it, and it is nearly home. Kept from Smith's card: the man bent
 * double with his face buried in the bundle, ten sprouting staves fanned above him and crossed below,
 * one white sleeve round them and one hand holding on underneath, the skirts of his red coat kicking out
 * behind, the bare road, and the little yellow town with its trees that never seems to come nearer.
 */
import type { V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, wave } from '../../engine/kit';
import { cloud } from '../../models/nature';
import { person, reach, SKIN, strike, type Place, type Pose } from '../../models/people';
import { face4, gem, rustle, wand } from '../../models/regalia';
import { castle } from '../../models/towns';

const LOOP = 12, DRAWINGS = 96, TILT = 6, ROAD = 28.3, EDGE = -81, WOOD = 0xc0603a, DEG = Math.PI / 180;
const seen = (x: number, y: number, z: number): V3 => onCard(x, y, z, 366, TILT);

// ---- the load
/** Where the bundle is held, and the staves through it: head and foot on the card, depth of both ends (measured so that they pass each other). */
const HOLD: V3 = [24, 150, -50];
const STAVES: [number, number, number, number, number, number][] = [
  [-76, 324, 50, 84, -19, 35], [-63.6, 324, 58.5, 59, -12, -1], [-43.8, 329, 51.6, 98, -17, 28], [-13.9, 326, 48, 84.6, 26, -20], [-2.2, 336, 37.6, 69.7, 4, -14],
  [16, 330, 32, 54.8, 7, 15], [34.6, 330, 22.6, 43, 13, -27], [55, 336, 13.6, 62, 14, 3], [81, 341, -4.3, 56, -10, -22], [96.5, 317, -10, 72.7, 0, 2]];
/** Sprigs: [staff, how far down from the head, side]. */
const SPRIGS: [number, number, number][] = [[0, 0.12, -1], [1, 0.16, 1], [2, 0.14, -1], [2, 0.26, 1], [3, 0.09, -1], [5, 0.1, -1], [6, 0.24, 1], [7, 0.08, -1], [7, 0.24, 1], [8, 0.07, -1], [8, 0.34, 1], [9, 0.12, -1], [9, 0.42, 1]];

// ---- the man
const PLACE: Place = { at: [-33, 36, 0], rot: [0, 108, 0], scale: 1.95 };
/** One step, on the ground; and his two feet in the printed pose: the near one pushing off behind, the far one planted. */
const STEP = 42, BACK: V3 = [-80, 55, 13], FRONT: V3 = [-38, ROAD + 10.5, -17];
/** Foot at u = 0…2 steps after it was planted: carried back by the road for one step, heel lifting, then swung forward. Returns [x, y, how far the toe points down]. */
const foot = (u: number): [number, number, number] => {
  const v = ((u % 2) + 2) % 2;
  if (v <= 1) { const h = v ** 2.2; return [FRONT[0] - STEP * v, FRONT[1] + (BACK[1] - FRONT[1]) * h, 48 * h]; }
  const s = v - 1, e = s * s * (3 - 2 * s); return [BACK[0] + STEP * e, BACK[1] + (FRONT[1] - BACK[1]) * e + 9 * Math.sin(Math.PI * s), 48 * (1 - e) ** 1.4 - 14 * Math.sin(Math.PI * s) * s];
};
/** [hips across, up; bend of the back, sway to the side, turn; load across, up, tipped; how far the knees give] at `walk` steps. */
const solve = (a: readonly number[], walk: number): Pose => {
  const at = PLACE.at!, o: Place = { ...PLACE, at: [at[0] + a[0], at[1] + a[1], at[2]] }, near = foot(walk + 1), far = foot(walk), c = Math.cos(a[7] * DEG), s = Math.sin(a[7] * DEG);
  const load = (p: V3): V3 => { const x = p[0] - HOLD[0], y = p[1] - HOLD[1]; return [HOLD[0] + x * c - y * s + a[5], HOLD[1] + x * s + y * c + a[6], p[2]]; };
  let p: Pose = { hips: [28, 0, 0], body: [a[2], 8 + a[4], a[3]], head: [-14, -6, 4], footR: [near[2], 0, 0], footL: [far[2], 0, 0] };
  p = reach(p, o, 'footR', [near[0], near[1], BACK[2]], { bend: [1, 0.2, 0.3] });
  p = reach(p, o, 'footL', [far[0], far[1], FRONT[2]], { bend: [1, 0.2, -0.1] });
  p = reach(p, o, 'handR', load([49, 199, -56]), { grip: [0.35, 1, -0.2], bend: [1, -0.35, 0.8] });
  return reach(p, o, 'handL', load([37, 146, -34]), { grip: [-0.3, 1, 0], bend: [-0.4, -1, -0.5] });
};
const POSE = solve([0, 0, 22, 0, 0, 0, 0, 0], 0);
/** Four steps, each a little heavier [start, landing]; then his knees give, and he hoists the whole load up again. */
const STEPS = [[0.05, 0.135], [0.19, 0.28], [0.345, 0.44], [0.51, 0.61]] as const, HOIST = 0.755, CATCH = 0.795;
const walked = (t: number) => STEPS.reduce((s, [a, b]) => s + ease((t - a) / (b - a)), 0);
/** The jolt after something heavy lands at `at`, 1 fading to 0. */
const jolt = (t: number, at: number) => { const d = (t - at) * LOOP; return d < -1e-6 || d > 1.1 ? 0 : (1 - d / 1.1) ** 2; };

const VEST = 0xcb6238, COAT = 0xb8392c, SHIRT = 0xe6dde6, HOSE = 0xdcc584, HAIR = 0xeed264, SHOE = 0xc2603c;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xc0e4ea], [0, 0xaadcea], [0.2, 0x8dd0e8], [0.55, 0x6cbada], [1, 0x4fa0ca]] });
    k.light({ dir: [-0.5, 0.66, 0.62], tones: 'day', ink: 0.55, area: { r: 230, at: [0, 120, -20] }, fog: { color: 0xb8e0e8, near: 900, far: 3200, max: 0.55 } });
    k.world({ eye: [10, 176, 560], at: [0, 172, 0], fit: [240, 350], yaw: 40, pitch: [-12, 32] });

    // The road, with its kerb, along the back of a low rise; fields fall away behind it.
    k.land({ rect: [-1100, EDGE - 10, 1100, 520], cell: 40, texel: 1, height: () => ROAD, color: (_x, z) => (z < EDGE - 8.6 || (z < EDGE + 1.6 && z > EDGE) ? 0x8f6a44 : z < EDGE ? 0xefdc98 : 0xdcc074) });
    k.land({ rect: [-1300, -330, 1300, EDGE - 10], cell: 14, texel: 1.6, shade: 0.8, height: (x, z) => ROAD - 1 - 0.0012 * Math.max(0, -z - 128) ** 2 + 5 * (noise(x / 90, z / 60) - 0.4) * Math.min(1, (EDGE - z) / 60), color: (x, z) => (noise(x / 110 + 5, z / 30) > 0.58 ? 0xb4cc84 : 0x9fbe74) });

    // The load.
    k.pivot('load', { at: HOLD });
    STAVES.forEach(([hx, hy, fx, fy, hz, fz], i) => {
      const a = seen(hx, hy, HOLD[2] + hz), b = seen(fx, fy, HOLD[2] + fz), l = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), d = [(a[0] - b[0]) / l, (a[1] - b[1]) / l, (a[2] - b[2]) / l], n = `w${i}`;
      wand(k, n, { parent: 'load', group: n, at: [b[0] - HOLD[0], b[1] - HOLD[1], b[2] - HOLD[2]], rot: [Math.atan2(d[2], d[1]) / DEG, 0, -Math.asin(d[0]) / DEG], length: l, thick: 3.8, seed: i + 2, grip: 0, leaves: i ? 0 : 1, wood: i % 3 === 1 ? 0xb45534 : WOOD });
      const twigs = [[0, 0] as const, ...SPRIGS.filter((s) => s[0] === i).map((s) => [s[1], s[2]] as const)];
      twigs.forEach(([h, s], j) => { if (i || j) k.copy(`${n}.leaf${j}`, 'w0.leaf0', { parent: n, group: n, at: [s * 3.5, l * (1 - h), s ? 2 : 0], rot: [6, s * 12, s ? -56 * s : i & 1 ? 12 : -10], scale: s ? 0.66 : 0.85, shadow: false }); });
    });

    // Him.
    person(k, 'm', POSE, {
      ...PLACE, skin: SKIN.fair, face: { mood: 'sleep' }, hair: { style: 'fringe', color: HAIR },
      top: { color: VEST, paint: (_x, y) => (y < 2.6 ? COAT : VEST), sleeves: 'tight', sleeve: SHIRT, neck: 'round' },
      skirt: { color: COAT, len: 21, pleats: 13, flare: 2.6, lining: 0x5e2028, hem: [0, -4] },
      legs: { color: HOSE, shoe: 'shoe', shoeColor: SHOE }, hands: { L: 'fist', R: 'fist' },
    });

    // The big near sleeve, gathered at the shoulder and at the wrist; the vest's edge round it; a belt.
    k.clay('puff', { parent: 'm.armR', group: 'm', res: 1.7, soft: 0.5 }, (c) => {
      c.plate([[-24, 5, 5.2, -1], [-19, 8.8, 9, -2.2], [-10, 9.4, 9.4, -2], [-2, 7.6, 7.8, -0.6], [2, 4.4, 5]], SHIRT, { n: 9, turn: 10 });
      // Gathers at both ends.
      const R = (y: number) => (y > -10 ? 7.4 + (-2 - y) * 0.24 : 9.1 - Math.max(0, -y - 19) * 0.72);
      c.tint(() => { for (let i = 0; i < 9; i++) { const a = (i * 40 + 18) * DEG, x = Math.cos(a), z = Math.sin(a), l = 4 + 4.5 * hash(i, 4), P = (y: number): V3 => [x * R(y) + (y > -10 ? -1 : -2), y, z * R(y)]; c.tube([P(-1), P(-1 - l * 0.5), P(-1 - l)], [1.1, 0.8, 0.3], 0xa596b0); if (i % 2) c.tube([P(-23.4), P(-23.4 + l * 0.4), P(-23.4 + l * 0.8)], [1.1, 0.8, 0.3], 0xa596b0); } });
    });
    k.clay('strands', { parent: 'm.skull', group: 'm.hair', res: 2.4, soft: 0.5, turn: 0.2 }, (c) => {
      for (let i = 0; i < 9; i++) { const a = (200 + i * 40) * DEG, x = Math.sin(a), z = Math.cos(a) * 1.3; if (z > 0.7) continue; c.at([x * 5.6, 6.4 + 1.2 * hash(i, 2), z * 5 - 1], [z * 8, 0, -x * 10], () => c.plate([[-4.6, 0.3, 0.3], [-1.6, 1.6, 1.1], [3, 2.4, 1.5]], HAIR, { n: 5 })); }
      for (const [x, z] of [[-4.5, 2.5], [-5, -2], [0.6, -8], [4.4, -3], [2.6, 3]]) c.tube([[x * 0.28, 19.3, z * 0.28 - 0.6], [x * 0.94, 16.6, z * 0.94 - 0.6], [x * 1.3, 11, z * 1.12 - 0.6]], [0.15, 0.4, 0.2], 0xb8943c);
    });
    k.clay('hole', { parent: 'm.armR', group: 'm', res: 1.8, soft: 0.5 }, (c) => c.plate([[-2, 6.6, 7.4], [1.6, 6.8, 7.6], [4.6, 3.4, 4.6]], VEST, { n: 9 }));
    k.clay('cuffs', { parent: 'm.foreR', group: 'm', res: 1.8, soft: 0.5 }, (c) => c.plate([[-15, 3.4, 3.6], [-9, 6, 6.2], [-1, 7.4, 7.6], [5, 6, 6]], SHIRT, { n: 8 }));
    k.clay('belt', { parent: 'm.body', group: 'm', res: 1.8, soft: 0.5 }, (c) => c.plate([[2.2, 10.2, 8.7], [5.2, 9.9, 8.3]], 0x7c2a24, { n: 10, turn: 18 }));
    // The vest drags across his shoulder blades.
    k.clay('drag', { parent: 'm.body', group: 'm', res: 2, soft: 0.5 }, (c) => { for (const [p, w] of [[[[-9.6, 26, -3.4], [-6.4, 21.5, -6.6], [-4.8, 16, -6.2]], [0.2, 0.6, 0.15]], [[[-9.4, 6.6, -3.6], [-9.2, 11, -4], [-8.4, 15.4, -5]], [0.6, 0.5, 0.15]], [[[-9.9, 6.6, 2.4], [-9.8, 10, 3], [-10, 14, 3]], [0.6, 0.5, 0.15]], [[[-5, 6.4, -7.2], [-5.4, 9.4, -6.8], [-5.6, 12.4, -6.4]], [0.5, 0.4, 0.15]]] as [V3[], number[]][]) c.tube(p, w, 0x8c3a26); });
    // Fingers of the hand that comes round from the far side.
    k.clay('fingers', { parent: 'm.handL', group: 'm', res: 3, soft: 0.5 }, (c) => { c.plate([[-7.4, 2.6, 3.3, 0.2], [-5.2, 3.2, 3.8], [-2.6, 2.8, 3.5]], SKIN.fair, { n: 8, turn: 22.5 }); c.tint(() => { for (const z of [-1.9, -0.1, 1.7]) c.box(0, -5.4, z, 9, 5, 0.6, 0, 0x9a5240); }); });
    // The near shoe is tied with a bow.
    k.clay('bow', { parent: 'm.footR', group: 'm', res: 2.4, soft: 0.5 }, (c) => { c.plate([[1.4, 3.2, 3.7, 0, -0.4], [2.8, 3.1, 3.6, 0, -0.4]], 0x7c2e24, { n: 8 }); for (const s of [1, -1]) c.at([-3, 2, 2.6], [0, 50 * s - 40, 30], () => c.plate([[0, 0.4, 0.4], [2.4, 1.3, 0.5], [3.6, 0.3, 0.3]], 0x7c2e24, { n: 5 })); });

    // What passes under his feet: ruts, stones, a few weeds at the kerb. The pattern repeats after the length of his four steps.
    k.pivot('ground', {});
    const P = STEP * STEPS.length;
    k.clay('ruts', { parent: 'ground', res: 1, soft: 0.5, shadow: false, ink: false }, (c) => {
      for (let i = 0; i < 26; i++) { const z = -66 + 21 * i + 9 * hash(i, 1) + i * i * 0.12, w = 14 + 34 * hash(i, 2), h = 0.8 + 0.045 * i; for (let q = -6; q < 6; q++) { const x = (q + hash(i, 3)) * P; face4(c, [x, ROAD + 0.6, z], [x + w * 0.4, ROAD + 0.6, z - h], [x + w * 0.35, ROAD + 0.6, z + h], [x + w, ROAD + 0.6, z], i % 5 === 2 ? 0xf0dc9c : 0xb8934f, [0, 1, 0]); } }
    });
    k.clay('stones', { parent: 'ground', res: 1, soft: 0.5 }, (c) => {
      for (let i = 0; i < 9; i++) { const z = [-74, -52, 38, 74, 118, 160, -70, 210, 262][i], r = 1.6 + 2 * hash(i, 6) + Math.max(0, z) * 0.012; for (let q = -6; q < 6; q++) c.at([(q + hash(i, 7)) * P, ROAD, z], 0, () => gem(c, [[-1, r * 1.3], [r * 0.6, r], [r, 0]], 5, i % 3 ? 0xb7a48c : 0x9c8c86, i * 40)); }
    });

    for (const i of [0, 1, 2]) k.clay(`dust${i}`, { res: 1.4, soft: 1, ink: 'soft', shadow: false, shade: 0.5 }, (c) => gem(c, [[0, 4.6, 3], [1, 5.4, 3.4], [2.6, 3, 2], [3.2, 0]], 7, 0xe8d49a, i * 40));

    // The town, and trees about it and along the rise.
    castle(k, 'town', 'wands-10', { at: seen(77, 57.5, -116), scale: 0.66, shade: 0.35 });
    const TREES: [number, number, number, number, number][] = [ // x, foot, top on the card; width; depth
      [-91, 60, 88, 20, -190], [-101, 60, 75, 17, -186], [-78, 60, 70, 13, -186], [-24, 60, 80, 17, -196], [-13, 60, 84, 18, -200], [-35, 60, 73, 13, -190], [4, 60, 69, 12, -190], [45, 60, 73, 13, -190], [55, 60, 78, 15, -196], [64, 60, 87, 21, -210], [81, 58, 107, 30, -230], [71, 58, 91, 20, -224], [99, 58, 90, 26, -232]];
    TREES.forEach(([x, y0, y1, w, z], i) => tree(k, `t${i}`, seen(x, y0, z), seen(x, y1, z)[1] - seen(x, y0, z)[1], (w * (760 - z)) / 760, i));
    for (let i = 0; i < 18; i++) { const side = i & 1 ? 1 : -1, x = side * (146 + 40 * i + 34 * hash(i, 3)), z = -190 - 60 * hash(i, 5), b = seen(0, 60, z)[1], big = hash(i, 7); tree(k, `u${i}`, [x, b, z], 20 + 40 * big ** 2, 18 + 22 * big, i + 20); }
    cloud(k, 'c0', { kind: 'wisp', at: [-190, 640, -900], w: 520, seed: 3 }); cloud(k, 'c1', { kind: 'wisp', at: [420, 1080, -1000], w: 640, seed: 7 }); cloud(k, 'c2', { kind: 'wisp', at: [980, 430, -1100], w: 520, seed: 4 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), walk = walked(t), a = [0, 0, 22, 0, 0, 0, 0, 0];
    STEPS.forEach(([from, to], i) => {
      // Each step: he leans into it, the load swings after, and lands on him a moment later than his foot does.
      const lean = bump(t, from - 0.03, to), J = jolt(t, to), K = jolt(t, to + 0.011), s = i & 1 ? 1 : -1, w = 1 + 0.12 * i;
      a[0] += 3 * lean - J; a[1] -= (5 * J + 2 * lean) * w; a[2] += 4 * J * w - 2 * lean; a[3] += s * 4 * lean; a[4] += s * 3 * lean;
      a[5] += 3 * lean + 2 * J; a[6] += 3 * lean - 8 * K * w; a[7] += (-2.4 * lean + 2 * K) * w;
    });
    const h = keys(t, [[0, 0, 0, 0, 0, 0, 0], [0.63, 0, 0, 0, 0, 0, 0], [0.7, -2, -11, 9, -3, -15, 4], [0.74, -2, -12, 10, -3, -16, 4], [HOIST, 1, 1, -9, 2, 13, -4], [0.775, 1, 1, -8, 2, 11, -3], [CATCH, 0, -6, 4, 1, -7, 2], [0.86, 0, 0, 0, 0, 0, 0]]), breath = wave(t, 6);
    a[0] += h[0]; a[1] += h[1]; a[2] += h[2] + 0.8 * breath; a[5] += h[3]; a[6] += h[4] + 0.8 * breath; a[7] += h[5];
    // The smock kicks out behind when he comes down, and swings forward with whichever thigh is lifted.
    const pose = solve(a, walk), knee = Math.max(0, POSE.legL![0] - pose.legL![0], -13 - pose.legR![0]);
    strike(r, 'm', POSE, pose); r.move('m', a[0], a[1], 0); r.turn('m.skirt', 3 * wave(t, 6, 0.2) - a[1] * (a[1] < 0 ? 0.3 : 1) - 2 * knee, 0, 0);
    r.move('load', a[5], a[6], 0); r.turn('load', 0, 0, a[7]);
    r.move('ground', -STEP * walk, 0, 0);
    // The staves knock together whenever the weight comes down, and splay as it flies up.
    const hit = Math.max(...STEPS.map(([, to]) => jolt(t, to + 0.011)), 1.4 * jolt(t, CATCH)), fly = bump(t, 0.74, 0.8);
    STAVES.forEach(([x], i) => { const s = hash(i, 3) - 0.5, z = 2.8 * hit * Math.sin(t * DRAWINGS * 2.2 + i * 2.1) * (0.4 + Math.abs(s)) - 0.022 * x * fly; r.turn(`w${i}`, 3 * hit * s, 0, z); r.move(`w${i}`, 92 * Math.sin(z * DEG), 5 * hit * s + 7 * fly * s, 0); rustle(r, `w${i}`, t, { leaves: 1 + SPRIGS.filter((q) => q[0] === i).length, beats: 2 + (i % 3), amp: 1 + 1.5 * hit }); });
    // Dust where his foot comes down; the road carries it off.
    const last = STEPS.filter(([, to]) => t >= to - 1e-6).length - 1, age = last < 0 ? 9 : (t - STEPS[last][1]) * LOOP;
    for (const i of [0, 1, 2]) { const n = `dust${i}`, on = age < 0.75 - 0.1 * i; r.show(n, on); if (on) { const gone = STEP * (walk - last - 1); r.move(n, FRONT[0] + [33, -15, 13][i] * (1 + age * 0.35) - gone, ROAD + 1 + 5 * age, (last & 1 ? FRONT[2] : BACK[2]) + [2, 5, 11][i]); r.scale(n, (1.1 + 2 * age) * (1 - age * 0.6) * [1, 0.75, 0.6][i]); } }
    for (let i = 0; i < 3; i++) r.move(`c${i}`, 16 * wave(time, 1, i * 0.3), 0);
    r.camera(4 * wave(time, 1), 2 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'A2', scale: 'dorian', space: 0.25, layers: [{ type: 'breeze', gain: 0.4 }, { type: 'drone', gain: 0.22, tone: 0.3 }, { type: 'birdsong', gain: 0.1 }], events: [{ type: 'footstep', gain: 0.36, at: STEPS.map(([, to]) => to) }, { type: 'creak', gain: 0.36, at: [0.09, 0.24, 0.4, 0.56, HOIST - 0.02] }, { type: 'thud', gain: 0.32, at: CATCH }, { type: 'knock', gain: 0.3, at: CATCH + 0.004 }, { type: 'knock', gain: 0.12, at: STEPS.map(([, to]) => to + 0.011) }] },
});

/** Smith's garden trees: pointed lumps leaning together. */
function tree(k: Parameters<typeof castle>[0], n: string, at: V3, h: number, w: number, seed: number): void {
  k.clay(n, { at, res: 1, soft: 0.5, turn: 0.3, shade: 0.75 }, (c) => {
    for (let i = 0; i < 6; i++) {
      const x = [0, -0.27, 0.28, -0.4, 0.42, 0.06][i] * w, z = [0, 2, 3, 5, 5.5, 8][i], H = h * [1, 0.78, 0.7, 0.46, 0.42, 0.5][i] * (0.9 + 0.2 * hash(i, seed)), R = w * [0.24, 0.2, 0.19, 0.17, 0.16, 0.22][i], lean = (hash(i, seed, 2) - 0.5) * R;
      c.at([x, 0, z], 0, () => gem(c, [[-4, R * 0.9], [H * 0.42, R * 0.92, R * 0.8], [H * 0.62, R * 1.12, R * 0.9, lean * 0.4], [H * 0.82, R * 0.72, R * 0.6, lean * 0.8], [H, 0, 0, lean * 1.2]], 7, i & 1 ? 0x6f9f78 : 0x86b48a, seed * 37 + i * 20));
    }
  });
}
