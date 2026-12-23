/**
 * Two of Pentacles. A juggler keeps two coins going round one endless ribbon, hopping from foot to
 * foot, light as anything, while behind him ships climb and slide on enormous waves.
 * Kept from Smith's card: the absurdly tall red hat over dark curls, ragged tan tunic with a red belt,
 * red sleeves and hose, green shoes, the green figure of eight round both coins, bare grey quay, waves drawn
 * in lines, one ship climbing and one sliding down.
 */
import { facet, type V3 } from '../../engine/clay';
import { mix, noise } from '../../engine/color';
import { defineScene, held, keys, wave, type Kit } from '../../engine/kit';
import { birds, cloud, flapBirds } from '../../models/nature';
import { joints, person, reach, SKIN, strike, type Place, type Pose } from '../../models/people';
import { pentacle } from '../../models/regalia';

const LOOP = 8, DRAWINGS = 64, H = 366, LEAN = 4, RAD = Math.PI / 180;
const RED = 0xd63a2a, TAN = 0xd19652, GREEN = 0x86a23c;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** The point at depth z that shows at (X, Y) of the printed picture. */
const at = (X: number, Y: number, z: number): V3 => {
  const c = Math.cos(LEAN * RAD), s = Math.sin(LEAN * RAD), d = Y - H / 2, dy = (d * (1 - (z * c) / 760) + z * s) / (c + (d * s) / 760);
  return [(X * (760 - dy * s - z * c)) / 760, dy + H / 2, z];
};

// ---- the quay and the sea
const FLOOR = at(0, 33, 0)[1], EDGE = -96, P = 264;
/** Crests along one period: [x at the start, height]. */
const CRESTS = [[-84, 22], [2, 17], [92, 33]] as const;
const crest = (x: number) => { let h = 0; for (const [c, a] of CRESTS) { const d = ((((x - c + P / 2) % P) + P) % P) - P / 2; h += a * Math.exp(-((d / 31) ** 2)); } return h; };
/** One great wave stands up behind the quay; more of them roll beyond it, lower and lower. */
const sea = (x: number, z: number) => {
  const D = EDGE - z, up = smooth(0, 78, D) * (1 - 0.75 * smooth(96, 190, D)), base = at(0, 50 + 14 * smooth(0, 60, D) - 7 * smooth(100, 190, D) + 7 * smooth(190, 420, D), z)[1];
  return base + up * crest(x) + smooth(190, 380, D) * 0.55 * crest(x + 60 + z * 0.5);
};
const LINES = [14, 32, 50, 68];

// ---- the ribbon, seen flat: a figure of eight about its own middle, long axis level
const MID = [-9, 207] as const, SLOPE = -26.6, ARM = 80, DEPTH = 28, SIZE = (760 - DEPTH) / 760;
const LOOPS = [[0, 0], [36, -16], [62, -27], [86, -28], [103, -16], [107, 1], [101, 17], [84, 27.5], [60, 25], [34, 15]] as const;
const RING = [...LOOPS, ...LOOPS.map(([x, y]) => [-x, -y] as const)];
const eight = (u: number): V3 => {
  const n = RING.length, w = ((u % 1) + 1) % 1 * n, i = Math.floor(w), f = w - i, q = (j: number) => RING[(i + j + n) % n], g = (a: 0 | 1) => { const [A, B, C, D] = [q(-1)[a], q(0)[a], q(1)[a], q(2)[a]]; return 0.5 * (2 * B + (C - A) * f + (2 * A - 5 * B + 4 * C - D) * f * f + (3 * B - A - 3 * C + D) * f * f * f); };
  return [g(0), g(1), 5 * Math.cos(u * Math.PI * 2)];
};
/** A coin's way across, s = 0…1: up and over along the ribbon, through the crossing, and round into the other hand. */
const cross = (s: number, from: 1 | -1): [number, number] => [from * ARM * Math.cos(Math.PI * s), -from * 21 * Math.sin(2 * Math.PI * s)];

// ---- the juggler
const PLACE: Place = { at: [-9, FLOOR, 0], scale: 2.1 };
/** Solve an arm for a flat hand under something: the way its fingers point and the way its palm looks, in scene directions. */
const offer = (p: Pose, place: Place, limb: 'handL' | 'handR', to: V3, fingers: V3, up: V3, bend: V3): Pose => {
  const s = limb === 'handL' ? -1 : 1, l = Math.hypot(...fingers), y = fingers.map((v) => -v / l), d = up[0] * y[0] + up[1] * y[1] + up[2] * y[2], x = up.map((v, i) => (v - y[i] * d) * s), n = Math.hypot(...x);
  for (let i = 0; i < 3; i++) x[i] /= n;
  const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], W = [x, y, z];
  for (let i = 0; i < 4; i++) {
    p = reach(p, place, limb, to, { bend });
    // Wrist angles (Y·X·Z) that take the forearm's frame to the wanted one.
    const F = joints(p, 0.92)[limb === 'handL' ? 'foreL' : 'foreR'], m = (r: number, c: number) => F[r] * W[c][0] + F[4 + r] * W[c][1] + F[8 + r] * W[c][2];
    p = { ...p, [limb]: [Math.asin(Math.max(-1, Math.min(1, -m(1, 2)))) / RAD, Math.atan2(m(0, 2), m(2, 2)) / RAD, Math.atan2(m(1, 0), m(1, 1)) / RAD] };
  }
  return reach(p, place, limb, to, { bend });
};
/** Everything that differs between standing on his right foot (0, as printed) and on his left (1). */
interface Beat { b: number; dy: number; coins: [V3, V3]; hands: [number, number]; look: number; nod: number; breath: number }
const act = ({ b, dy, coins, hands, look, nod, breath }: Beat): [Pose, Place] => {
  const L = (p: number, q: number) => lerp(p, q, b), hop = 9 * Math.sin(Math.PI * b), place: Place = { ...PLACE, at: [L(-9, -3), FLOOR + dy + hop, 0] };
  let p: Pose = { hips: [0, L(12, -12), L(4, -4)], body: [2 - breath - dy * 0.5, L(6, -6), L(-7, 7)], head: [8 + nod, L(-5, 5) + look, L(-13, 13)] };
  const ground = FLOOR + 20.5, up = FLOOR + 38;
  p = reach(p, place, 'footR', [L(4, -34), L(ground, up) + hop, L(2, 14)], { bend: [L(-0.1, -1), 0.2, L(1, 0.75)] });
  p = reach(p, place, 'footL', [L(24, -6), L(up, ground) + hop, L(14, 2)], { bend: [L(1, 0.1), 0.2, L(0.75, 1)] });
  // Palms up under the coins; the elbows hang.
  p = offer(p, place, 'handR', [coins[0][0] + 3, coins[0][1] - 20.4 - hands[0], coins[0][2] + 1], [-1, 0.12, 0.35], [0.1, 1, 0], [-0.3, -1, -0.4]);
  p = offer(p, place, 'handL', [coins[1][0] - 3, coins[1][1] - 20.4 - hands[1], coins[1][2] + 1], [1, 0.12, 0.35], [-0.1, 1, 0], [0.3, -1, -0.4]);
  return [{ ...p, footR: [L(17, 14), L(-78, -50), 0], footL: [L(14, 17), L(50, 78), 0] }, place];
};
/** A place on the ribbon when it leans by `a` degrees. Its high side also comes forward, so the low one stays within reach. */
const YAW = 0.3;
const seat = (a: number, x: number, y: number, z = 1.5 - 4.5 * (x / ARM) * Math.sin(a * RAD) * 3): V3 => {
  const C = Math.cos(a * RAD), S = Math.sin(a * RAD), q = -a * YAW * RAD, m = at(MID[0], MID[1], DEPTH), X = (x * C - y * S) * SIZE, Z = z * SIZE;
  return [m[0] + X * Math.cos(q) + Z * Math.sin(q), m[1] + (x * S + y * C) * SIZE, DEPTH - X * Math.sin(q) + Z * Math.cos(q)];
};
const [POSE] = act({ b: 0, dy: 0, coins: [seat(SLOPE, -ARM, 0), seat(SLOPE, ARM, 0)], hands: [0, 0], look: 0, nod: 0, breath: 0 });

/** The ragged tunic, cut to a pose: long points and deep notches, lying on whichever thigh is up. */
function rags(k: Kit, name: string, pose: Pose): void {
  const J = joints({ ...pose, hips: [0, 0, 0] }), pt = (m: number[], y: number): V3 => [m[1] * y + m[3], m[5] * y + m[7], m[9] * y + m[11]], legs = [J.legL, J.legR].map((m) => [pt(m, 0), pt(m, -29)] as const), n = 26;
  const cloth = facet((u, v) => {
    const i = Math.round(u * n) % n, a = ((i + 0.5) / n + 0.5) * Math.PI * 2, tip = i % 2 === 0, r = [9.6, 12.4, 15.2, 18 + (tip ? 1.8 : -1)], y = [4.6, -0.5, -7.5, tip ? -19.5 - 2.6 * Math.sin(i * 2.1) : -12.5 - 1.5 * Math.sin(i * 1.3)], q = Math.min(2, Math.floor(v * 3)), t = v * 3 - q;
    let p: V3 = [Math.sin(a) * lerp(r[q], r[q + 1], t), lerp(y[q], y[q + 1], t), Math.cos(a) * lerp(r[q], r[q + 1], t) * 0.84];
    for (const [A, B] of legs) {
      const D = [0, 1, 2].map((e) => B[e] - A[e]), l = clamp([0, 1, 2].reduce((s, e) => s + (p[e] - A[e]) * D[e], 0) / (D[0] ** 2 + D[1] ** 2 + D[2] ** 2)), X = [0, 1, 2].map((e) => A[e] + D[e] * l), o = [p[0] - X[0], p[1] - X[1] + 1.5, p[2] - X[2]], d = Math.hypot(o[0], o[1], o[2]) || 1, R = 7.6 + 2.6 * Math.sin(Math.PI * clamp(l * 1.4));
      if (d < R && p[1] < 3) p = [X[0] + (o[0] / d) * R, X[1] + (o[1] / d) * R, X[2] + (o[2] / d) * R];
    }
    return p;
  }, n, 3);
  k.clay(name, { parent: 'j.hips', group: 'j', res: 1.3, turn: 0.28 }, (c) => {
    c.sheet(cloth, 1.1, (_u, _v, side) => (side > 0 ? mix(TAN, 0x4a2430, 0.5) : TAN));
    // The loose end of the belt lies on it.
    c.tube([0, 0.22, 0.44, 0.66].map((v, i): V3 => { const p = cloth(0.462 - v * 0.04, v), l = Math.hypot(p[0], p[2]); return [p[0] * (1 + 1.3 / l), p[1] - (i ? 0 : -0.6), p[2] * (1 + 1.3 / l)]; }), [1.4, 1.6, 1.6, 1.3], RED, 0.6);
  });
}

/** A round little ship, bow to the left, sails full. Stands on her waterline. */
function ship(k: Kit, name: string, o: { at: V3; scale: number; main: number; fore: number }): void {
  const hull = 0x3b2733, wood = 0x2e2030;
  k.pivot(name, { at: o.at, scale: o.scale });
  k.clay(`${name}.hull`, { parent: name, res: 1.4, soft: 0.5 }, (c) => {
    c.prism([[-17, 9], [-19, 11], [-10, 6], [6, 5], [9, 13], [18, 14.5], [15, 1], [11, -6], [-10, -6]], 'z', -5, 5, hull, 0.8);
    c.tint(() => c.prism([[-20, 6.4], [20, 9.4], [20, 7.2], [-20, 4.4]], 'z', -8, 8, 0xb23a30));
    c.limb([-3, 4, 0], [-3, 37, 0], 0.9, 0.6, wood); c.limb([10, 8, 0], [10, 31, 0], 0.8, 0.5, wood); c.limb([-15, 9, 0], [-25, 15, 0], 1.1, 0.8, wood);
  });
  const sail = (n: string, x: number, y: number, w: number, h: number, col: number) => k.clay(n, { parent: name, at: [x, y, 0], res: 1.4, turn: 0.2 }, (c) => c.sheet(facet((u, v) => [(u - 0.5) * w * (1 - 0.16 * v) - 2 * Math.sin(v * 3.14), v * h, 1.5 + 6 * Math.sin(u * 3.14) * Math.sin((0.15 + 0.75 * v) * 3.14)], 4, 3), 0.9, col));
  sail(`${name}.main`, -3, 14, 19, 18, o.main); sail(`${name}.fore`, 10.5, 15, 12, 12, o.fore);
  for (const [i, [x, y]] of [[-3, 37], [10, 31]].entries()) k.clay(`${name}.flag${i}`, { parent: name, at: [x, y, 0], res: 1.4 }, (c) => c.prism([[0, 0], [0, -4], [11, -1.4]], 'z', -0.5, 0.5, RED));
}
/** Where each ship lies on the water: [name, x, z]. */
const SHIPS = [['s0', 77, -196], ['s1', -66, -204]] as const;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(LEAN);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xd4ecee], [-0.05, 0xc6e6ec], [0.12, 0xb0dce8], [0.35, 0x8ccbe2], [0.7, 0x67b0d2], [1, 0x4c96c0]] });
    k.light({ dir: [-0.5, 0.92, 0.6], tones: 'day', ink: 0.55, area: { r: 230, at: [0, 130, 0] }, fog: { color: 0xc6e6ec, near: 900, far: 2600, max: 0.6 } });
    k.world({ eye: [0, 176, 560], at: [0, 184, 0], fit: [240, 360], yaw: 40, pitch: [-10, 34] });

    // The quay, bare as a stage: a dressed edge, and further forward a few joints between the great slabs.
    k.land({ rect: [-1300, EDGE, 1300, 420], cell: 40, texel: 1.3, height: () => FLOOR, color: (x, z) => {
      if (z < EDGE + 2.6 || (z > EDGE + 9 && z < EDGE + 10.6)) return 0x8f8291;
      const row = Math.floor((z - 114) / 88), v = z - 114 - row * 88, X = x + row * 97 + 60, u = ((X % 230) + 230) % 230;
      return z > 114 && (v < 2.4 || u < 1.7) ? 0xb5a8ac : z < EDGE + 10 ? 0xdcd3cd : 0xd0c6c3;
    } });

    // The sea, and more of it out to the sides.
    for (const [x0, x1] of [[-2300, -820], [-820, 820], [820, 2300]]) k.land({
      rect: [x0 - (x0 < -1000 ? P : 0), -640, x1, EDGE], ink: x0 === -820, cell: 6, texel: 1, shade: 0.5, scroll: { period: P, laps: 1 }, height: sea,
      color: (x, z) => {
        const D = EDGE - z, h = crest(x) / 33;
        if (D < 96) for (const l of LINES) if (Math.abs(D - l) < 3.4 * clamp(h * 1.8 - 0.25 - l * 0.004)) return 0x3a7f9f;
        return D < 23 || (D > 41 && D < 59) ? 0x7cc4da : D < 88 ? 0x9bd5e2 : D < 100 ? 0xe4f3ee : noise(x / 60, z / 26) > 0.5 ? 0x9bd5e2 : 0x86c9dc;
      },
    });

    cloud(k, 'cl0', { kind: 'heap', at: [-200, 668, -900], w: 330, h: 120, seed: 3, curls: 0 });
    cloud(k, 'cl1', { kind: 'heap', at: [560, 420, -1000], w: 420, h: 150, seed: 7, curls: 0 });
    k.copy('cl2', 'cl1', { at: [-640, 300, -1000] });
    birds(k, 'gulls', { at: [104, 524, -420], n: 5, size: 26, spread: [120, 60, 60], color: 0xf6f3ea, tips: 0x55688a, heading: 40, ink: false, seed: 4 });
    ship(k, 's0', { at: [SHIPS[0][1], 0, -196], scale: 1.12, main: 0xe2c04a, fore: 0xb8433a });
    ship(k, 's1', { at: [SHIPS[1][1], 0, -204], scale: 0.62, main: 0xc04a3e, fore: 0xe6dcc8 });

    person(k, 'j', POSE, {
      ...PLACE, age: 'young', skin: mix(SKIN.fair, SKIN.warm, 0.3), face: { mood: 'calm' }, hair: { style: 'curls', color: 0x33232c },
      top: { color: TAN, sleeve: 0xe0522e, sleeves: 'tight', trim: 0x9c4a30 }, legs: { color: RED, shoe: 'shoe', shoeColor: GREEN }, hands: { L: 'palm', R: 'palm' }, pop: true,
    });
    for (const s of ['L', 'R'] as const) {
      k.clay(`puff${s}`, { parent: `j.arm${s}`, group: 'j', res: 1.8, soft: 0.5 }, (c) => c.plate([[-21, 5.4, 5.8], [-14, 6, 6.4], [-5, 5, 5.4], [-2, 3.6, 4]], 0xe0522e, { n: 8 }));
      k.clay(`cap${s}`, { parent: `j.arm${s}`, group: 'j', res: 1.8, soft: 0.5 }, (c) => c.plate([[-6.4, 5.8, 6.2], [-2, 5.2, 5.6], [0.8, 4.4, 4.8], [2.6, 2.4, 3.2]], TAN, { n: 8 }));
      k.clay(`cuff${s}`, { parent: `j.fore${s}`, group: 'j', res: 1.8, soft: 0.5 }, (c) => { c.plate([[-15, 2.8, 3.0], [-12.4, 5.0, 5.2], [-6, 6.4, 6.6], [1, 6.0, 6.2], [4, 4.4, 4.6]], 0xe0522e, { n: 8 }); });
    }
    for (const s of ['L', 'R'] as const) k.clay(`shoe${s}`, { parent: `j.foot${s}`, group: 'j', res: 2, soft: 0.5 }, (c) => { c.at([0, 2, -0.6], [-8, 0, 0], () => c.plate([[-0.9, 3.7, 4.3], [0.9, 3.9, 4.5]], 0x5f7c38, { n: 8 })); c.at([0, -0.3, 5.2], [42, 0, 0], () => c.box(0, 0, 0, 3.4, 0.9, 1, 0.2, 0x5f7c38)); });
    const other = act({ b: 1, dy: 0, coins: [seat(-SLOPE, -ARM, 0), seat(-SLOPE, ARM, 0)], hands: [0, 0], look: 0, nod: 0, breath: 0 })[0], mid = act({ b: 0.5, dy: 0, coins: [seat(0, -ARM, 0), seat(0, ARM, 0)], hands: [0, 0], look: 0, nod: 0, breath: 0 })[0];
    rags(k, 'rag0', POSE); rags(k, 'rag1', mid); rags(k, 'rag2', other);
    // Buttons, and the belt's buckle and loose end.
    k.clay('trim', { parent: 'j.body', group: 'j', res: 2.4, soft: 0.5 }, (c) => {
      for (let i = 0; i < 6; i++) { const y = 9 + i * 3.6; c.at([0.4 * (i % 2 ? 1 : -1), y, y > 19 ? 8.3 - (y - 19) * 0.16 : 6.6 + (y - 9) * 0.17], [90, 0, 0], () => c.plate([[-0.8, 1.0, 1.0], [0.5, 1.0, 1.0]], 0x8c2f2c, { n: 6 })); }
      c.plate([[3, 10.9, 9.1], [6.4, 10.3, 8.6]], RED, { n: 12 });
      c.box(0, 4.7, 9, 4.4, 4.6, 1.8, 0.3, 0xf0c24a);
    });
    // The hat, taller than any hat should be.
    k.pivot('hat', { parent: 'j.skull', at: [0, 13.4, -0.6], rot: [-4, 0, -7], group: 'hat' });
    k.clay('crown', { parent: 'hat', shadow: false, res: 2, soft: 1.2 }, (c) => {
      c.plate([[0, 8.6, 9.2], [8, 8.0, 8.4], [19, 6.9, 7.1], [24, 6.0, 6.1], [27.4, 4.3, 4.3], [29, 2.2, 2.2]], RED, { n: 14 });
      c.plate([[-2.2, 9.0, 9.8], [-1.2, 10.4, 11.2], [1.4, 10.4, 11.2], [2.6, 9.0, 9.8]], mix(RED, 0xff7a4a, 0.25), { n: 14 });
    });

    // The ribbon turns about its middle; the coins ride on it.
    const [mx, my] = at(MID[0], MID[1], DEPTH);
    k.pivot('ribbon', { at: [mx, my, DEPTH], rot: [0, -SLOPE * YAW, SLOPE], group: 'ribbon' });
    for (const half of [0, 1]) k.clay(`strand${half}`, { parent: 'ribbon', group: `strand${half}`, shadow: false, res: 1.6, pop: true, scale: SIZE }, (c) => c.sheet((e, v) => {
      const u = (e + half) / 2 - 0.25, p = eight(u), q = eight(u + 0.002), l = Math.hypot(q[0] - p[0], q[1] - p[1]), N = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l], tw = 0.75 * Math.sin(u * Math.PI * 4 + 0.6), w = (v - 0.5) * 6.4;
      return [p[0] + N[0] * w * Math.cos(tw), p[1] + N[1] * w * Math.cos(tw), p[2] + w * Math.sin(tw)];
    }, 1.2, (_u, _v, side) => (side > 0 ? GREEN : 0x5f7c38)));
    pentacle(k, 'c0', { r: 19.5, pop: true, shadow: false, group: 'c0' }); k.copy('c1', 'c0', { group: 'c1' });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), breath = wave(t, 3);
    // Twice a loop he dips, tosses both coins across along the ribbon, and lands on the other foot.
    const [b, dy, rock, look, lag] = keys(t, [
      [0, 0, 0, SLOPE, 0, 0], [0.3, 0, 0, SLOPE, 0, 0], [0.36, 0, -7, SLOPE - 5, 0, 4], [0.43, 0.5, 0, 0, 4, -10], [0.49, 1, -5, -SLOPE + 4, 0, 8], [0.53, 1, 0, -SLOPE, 0, -3], [0.56, 1, 0, -SLOPE, 0, 0],
      [0.63, 1, 0, -SLOPE, 0, 0], [0.68, 1, -7, -SLOPE + 5, 0, -4], [0.75, 0.5, 0, 0, -4, 10], [0.81, 0, -5, SLOPE - 4, 0, -8], [0.85, 0, 0, SLOPE, 0, 3], [0.9, 0, 0, SLOPE, 0, 0],
    ]);
    const s0 = smooth(0.36, 0.49, t), s1 = smooth(0.4, 0.53, t), s2 = smooth(0.68, 0.81, t), s3 = smooth(0.72, 0.85, t), a = rock + 0.8 * wave(t, 2);
    // Coin 0 leaves his right hand first; on the way back it leaves his left hand last.
    const c0 = t < 0.6 ? cross(s0, -1) : cross(s3, 1), c1 = t < 0.6 ? cross(s1, 1) : cross(s2, -1), first = t < 0.6;
    // In the hand a coin sits inside its loop; on its way it runs along the front of the ribbon.
    const ride = (n: string, c: [number, number], s: number, z: number) => { const up = smooth(0, 0.3, s) * smooth(1, 0.7, s), A = seat(a, c[0], c[1]), B = seat(a, c[0], c[1], z); r.move(n, lerp(A[0], B[0], up), lerp(A[1], B[1], up), lerp(A[2], B[2], up)); };
    ride('c0', c0, first ? s0 : s3, 11); ride('c1', c1, first ? s1 : s2, 8.5);
    r.turn('c0', 0, 0, -360 * (t < 0.6 ? s0 : -s3)); r.turn('c1', 0, 0, 360 * (t < 0.6 ? s1 : -s2));
    // Each hand waits in its own loop, dips as the coin comes in and gives with it.
    const give = (s: number) => 15 * Math.sin(Math.PI * smooth(0.45, 1, s));
    const [now, place] = act({ b, dy, coins: [seat(a, -ARM, 0), seat(a, ARM, 0)], hands: [give(first ? s1 : s3), give(first ? s0 : s2)], look, nod: 1.5 * wave(t, 2, 0.3), breath });
    strike(r, 'j', POSE, now);
    r.move('j', place.at![0] - PLACE.at![0], place.at![1] - PLACE.at![1]);
    r.scale('j.hair', 0.95); r.move('j.hair', 0, 0.3, -0.7);
    ['rag0', 'rag1', 'rag2'].forEach((n, i) => r.show(n, i === (b < 0.25 ? 0 : b < 0.75 ? 1 : 2)));
    r.turn('ribbon', 0, (SLOPE - a) * YAW, a - SLOPE); r.turn('hat', 0.5 * breath, 0, lag * 0.8);
    const shut = Math.abs(t - 0.14) < 0.012 || Math.abs(t - 0.95) < 0.012; r.show('j.blink', shut); r.show('j.face', !shut);
    // The swell runs under the ships: up they go, bows high, and down the other side.
    for (const [n, x, z] of SHIPS) { const X = x - P * time, h = sea(X, z), d = (sea(X + 9, z) - sea(X - 9, z)) / 18; r.move(n, 0, h - 1.5, 0); r.turn(n, 0, 0, Math.atan(d) / RAD * 0.85); }
    flapBirds(r, 'gulls', t, { n: 5, beats: 8, drift: 14 });
    r.move('cl0', 16 * wave(time, 1), 0); r.move('cl1', 20 * wave(time, 1, 0.3), 0);
    r.camera(4 * wave(time, 1), 3 * wave(time, 2, 0.2), 0, 0.5 * wave(time, 1, 0.1));
  },
  audio: { root: 'G3', scale: 'mixolydian', space: 0.3, layers: [{ type: 'sea', gain: 0.6 }, { type: 'breeze', gain: 0.25 }, { type: 'musicbox', gain: 0.25, rate: 1.2 }], events: [{ type: 'coin', gain: 0.35, every: 4 }, { type: 'creak', gain: 0.2, every: 7 }] },
});
