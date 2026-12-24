/**
 * Knight of Wands. The chestnut horse is up on its hind legs. It sinks a little, then climbs to the top of its rear and whinnies; he
 * thrusts the budding staff at the sky, and everything about him that is fire (plume, sleeves, hem, mane) cracks like a whip.
 * Kept from Smith's card: open helm with a plume of three flames, yellow surcoat with black salamanders and a hem cut into flames, red
 * gauntlets, the staff held upright, the green rein sewn with leaves, a very low horizon, three yellow pyramids, a plain pale sky.
 */
import { curve, facet, poly, type Clay, type P2, type V3 } from '../../engine/clay';
import { noise } from '../../engine/color';
import { defineScene, ease, held, keys, onCard, wave } from '../../engine/kit';
import { horse, rideHorse } from '../../models/horse';
import { knight } from '../../models/knight';
import { boulders, cloud } from '../../models/nature';
import { blend, carve, level, reach, strike, type Place, type Pose } from '../../models/people';
import { tri } from '../../models/plants';
import { rustle, wand } from '../../models/regalia';

const LOOP = 10, DRAWINGS = 80, H = 341, TILT = 2, RAD = Math.PI / 180;
const on = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, TILT);
const FLOOR = on(0, 2, 0)[1], YELLOW = 0xf6dc58, BLACK = 0x2b1d27, FIRE = 0xdc3a2c, EMBER = 0x9c2030, STEEL = 0xa9c8d8, GLOVE = 0xa23a2e;

// ---- the rider, in the units of his own body: +z is where the horse goes, +x his left, toward us
const HORSE = 1.4, S = 1.68, SEAT: Place = { at: [0, 0, 0], rot: [0, 0, 0], seated: true };
const RIDER: Pose = ([['footL', 1], ['footR', -1]] as const).reduce((p, [f, s]) => reach(p, SEAT, f, [17 * s, -40.5, 15], { bend: [0.7 * s, 0.2, 0.8] }), { body: [1, 40, 0], head: [2, 8, 0], footL: [-38, 0, 0], footR: [2, 0, 0] } as Pose);
/** `up` lifts the staff from the card's pose to a full thrust; the staff itself stays upright. */
const sit = (up: number): Pose => {
  const p: Pose = { ...RIDER, body: [1 - 5 * up, 40 - 6 * up, 0], head: [2 - 9 * up, 8, 0] };
  return reach(reach(p, SEAT, 'handR', [-9, 41 + 8 * up, 21 - 2 * up], { grip: [0, 1, -0.11 + 0.16 * up], bend: [-0.5, -1, 0.1] }), SEAT, 'handL', [10, 8.5 + 3 * up, 9], { grip: [0.5, 0.75, -0.1], bend: [1, -0.3, -0.8] });
};
const SITS = sit(0), THRUST = sit(1);
/** A frame on one of his joints that lies in the plane of the picture: x to the right of the card, y up, z to us. */
const flat = (joint: 'body' | 'head' | 'armL' | 'foreL', at: V3) => level('k', SITS, SEAT, joint, at, [0, 90, 0]);

// ---- what he does: [time, degrees above the card's pose, staff up, whip]
const ACT = [[0, 0, 0, 0], [0.2, 0, 0, 0], [0.27, -5, -0.15, 0.2], [0.34, 12, 1, 1], [0.4, 9, 0.9, 0.7], [0.56, 11, 1, 0.6], [0.66, -4, 0.1, 0.5], [0.72, 1.5, 0, 0.15], [0.78, 0, 0, 0], [1, 0, 0, 0]];

// ---- the hind legs: the model rears at 36°, Smith's horse at half that, and its hooves have to stay where they are
const RIDE: V3 = [109, -9, 0], HOOF = { l: 80, r: 100 };
const spin = (p: P2, a: number): P2 => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; }, plus = (a: P2, b: P2): P2 => [a[0] + b[0], a[1] + b[1]], less = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]], angle = (p: P2) => Math.atan2(p[1], p[0]) / RAD;
/** Hip, stifle, hock, fetlock and the two pivots of the trunk, as models/horse.ts builds them. */
/** The ring of the bit in the neck's own space, the head turned this much from the model's pose; and where the reins meet his hand. */
const bit = (turn: number): P2 => plus([76, 149], spin([33.6, -5.6], turn - 76)), HAND: P2 = [22, 117];
const HIP: P2 = [-36, 84], STIFLE: P2 = [-28, 66], HOCK: P2 = [-46, 42], FET: P2 = [-46, 12], TRUNK: P2 = [4, 84], LOIN: P2 = [-12, 92];
/** Angles of the three joints that bring the fetlock to a point of the haunches' own space (stifle and hock fold together). */
const fold = (to: P2): [number, number, number] => {
  const v = less(to, HIP), d = Math.hypot(...v), end = (f: number): P2 => plus(plus(less(STIFLE, HIP), spin(less(HOCK, STIFLE), -f)), spin(less(FET, HOCK), 0.05 * f)); let lo = -34, hi = 95;
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (Math.hypot(...end(m)) > d) lo = m; else hi = m; }
  return [angle(v) - angle(end(lo)), -lo, 1.05 * lo];
};
/** How much further each joint of a hind leg must turn than the gait has turned it, so that the hoof stands at x on the sand. `u` = the gait's own time, `rise` and `off` = how the horse is tipped and moved. */
const stand = (u: number, rise: number, off: P2, x: number, own: number): number[] => {
  const pitch = 36 + 4 * wave(u, 1), loin = -12 - 3 * wave(u, 1, 0.1), by: P2 = [-13 - 1.5 * wave(u, 1), 21 + 1.6 * wave(u, 1)];
  const inside = (p: P2): P2 => plus(LOIN, spin(less(plus(TRUNK, spin(less(less(p, by), TRUNK), -pitch)), LOIN), -loin));
  const at = spin([RIDE[0] + off[0] - x, FLOOR + 17 - RIDE[1] - off[1]], 18 - rise), now = fold(inside([at[0] / HORSE - 37, at[1] / HORSE])), was = fold(inside([FET[0] + own, FET[1]])), d = now.map((v, i) => v - was[i]);
  return [...d, 18 - rise - d[0] - d[1] - d[2]];
};

// ---- cloth and hair cut like fire
/** One tongue of flame along a line, thickest a third of the way, two tones. */
const tongue = (c: Clay, pts: readonly V3[], w: number, light: number, dark: number, th = 1.3): void => {
  const n = pts.length - 1, q = pts as V3[];
  c.sheet(facet((u, v) => { const p = curve(q, v * n), a = curve(q, Math.min(n, v * n + 0.08)), b = curve(q, Math.max(0, v * n - 0.08)), dx = a[0] - b[0], dy = a[1] - b[1], l = Math.hypot(dx, dy) || 1, W = w * (0.55 + 0.45 * Math.sin(Math.min(1, v * 1.7) * Math.PI / 2)) * (1 - v ** 2.2) * (u - 0.5) * 2; return [p[0] - (dy / l) * W, p[1] + (dx / l) * W, p[2] - Math.abs(u - 0.5) * w * 0.5]; }, 2, 9), th, (u) => (u < 0.5 ? dark : light));
};
/** A salamander curled up nose to tail: x, y from the middle of the ring, about 9 across. */
const newt = (x: number, y: number, seed: number): boolean => {
  const r = Math.hypot(x, y); if (r > 5.6) return false;
  const f = (((Math.atan2(y, x * (seed % 2 ? 1 : -1)) / 6.2832 + seed * 0.37) % 1) + 1) % 1;
  if (Math.hypot(r - 3.9, (((f + 0.5) % 1) - 0.47) * 24) < 1.35) return true;
  for (const w of [f, f + 1]) { const u = w / 1.4, q = 3.9 - 2.8 * u ** 1.25, half = 1.05 * (1 - u) ** 0.8 + 0.14; if (u < 1 && Math.abs(r - q) < half) return true; if (w < 0.74 && w > 0.1 && r > q && r - q < half + 1.5 * Math.max(0, 1 - Math.abs(((w * 8) % 1) - 0.5) * 2.5)) return true; }
  return false;
};
const printed = (x: number, y: number, at: readonly (readonly number[])[]): number => (at.some(([a, b, s]) => newt(x - a, y - b, s)) ? BLACK : YELLOW);

/** Young, resolute, copper curls at the temples; looks at us out of the corner of his eye. */
function youth(c: Clay): void {
  const skin = 0xf0bd90, line = 0x3a1c26, hair = 0xb04a26;
  carve(c, [[4.9, 15], [6.1, 11.8], [5.5, 9.7], [5.8, 6], [6.4, 5], [6, 4.2], [6.2, 3.4], [5.5, 2.4], [6.1, 0.8], [4.8, -0.7], [0.2, 1.8], [-2.4, 3], [-6, 7], [-6, 14], [0, 16.4]], [[0, 16.4], [4.4, 15], [5.5, 11], [5.2, 7.4], [4.4, 3.4], [2.4, -0.1], [0, -0.7]], [[0, 7.3], [1.9, 6.8], [3.6, 5], [5.1, 2.2], [5.4, -1], [4.8, -5], [0, -6.6]], skin);
  carve(c, [[4.8, 10.8], [6, 10.4], [8.5, 6.9], [8, 5.9], [4.8, 5.6]], [[0.45, 10.8], [0.7, 8.4], [1.35, 6.4], [1, 5.6]], [[0, 9], [1.5, 9], [1.5, 4], [0, 4]], skin);
  const mark = (p: P2[], col: number, side = 0): void => { const f = poly(p), x = p.map((q) => q[0]), y = p.map((q) => q[1]), m = Math.max(...x.map(Math.abs)); c.shape([-m, Math.min(...y), 1.4, m, Math.max(...y), 12], (a, b, z) => Math.max(f(side ? a : Math.abs(a), b), 1.4 - z), col); };
  c.tint(() => {
    mark([[1, 10.5], [1.2, 11.6], [3.2, 12.1], [5.4, 11.2], [3.2, 11.2]], 0x5a2a20);
    mark([[1.4, 9.2], [2.6, 9.9], [4.4, 9.4], [4.2, 8.2], [2.4, 7.8]], 0xfff4e6);
    mark([[1.2, 9], [1.6, 9.9], [3.3, 10.3], [4.9, 9.4], [3.3, 9.7], [1.8, 9.3]], line);
    for (const s of [1, -1]) mark([[2.7 * s + 0.35, 7.9], [2.7 * s + 1.25, 8.1], [2.7 * s + 1.25, 9.6], [2.7 * s - 0.35, 9.8], [2.7 * s - 0.3, 8.2]], line, 1);
    mark([[0, 4.7], [1, 4.8], [2.3, 4.3], [1, 3.5], [0, 3.4]], 0xb8504a); mark([[0, 4.3], [2.5, 4.2], [1.4, 3.95], [0, 3.95]], line);
  });
  c.mirror(() => { for (const [x, y, z, r] of [[5.4, 12.6, 3, 1.8], [6, 10, 2.4, 1.7], [5.8, 7.4, 1.8, 1.8], [5.5, 4.8, 1.2, 1.6], [3, 14.4, 4.4, 1.7]]) c.ball(x, y, z, r, hair); });
}
/** The green rein: gold edge, a row of leaves in threes. */
const rein = (u: number, v: number): number => {
  if (u < 0.1 || u > 0.9) return 0x3f5a2c;
  const x = ((v * 5) % 1) - 0.5, y = u - 0.5, leaf = (a: number, l: number) => { const X = x * Math.cos(a) + y * Math.sin(a), Y = y * Math.cos(a) - x * Math.sin(a); return X > 0 && X < l && Math.abs(Y) < 0.1 * Math.sin((X / l) * Math.PI); };
  return leaf(0, 0.42) || leaf(1.3, 0.36) || leaf(-1.3, 0.36) || Math.hypot(x + 0.36, (y - 0.24)) < 0.07 || Math.hypot(x + 0.36, y + 0.24) < 0.07 ? 0xe2d27a : 0x6c8a3a;
};

// ---- the desert
const sand = (x: number, z: number): number => {
  if (z > -30) return FLOOR + 2 * (noise(x / 70, z / 50) - 0.5) * ease((Math.abs(x) - 60) / 60);
  const u = ease((-30 - z) / 170), out = ease((Math.abs(x) - 170) / 300);
  return FLOOR + (on(0, 27, z)[1] - FLOOR) * u + out * 30 * (noise(x / 190 + 9, z / 150 + 2) - 0.2) * u;
};
const dunes = (x: number, z: number): number => { const s = (z > -120 ? (60 - z) / 24 : 7.5 + (-120 - z) / 90) + 1.6 * noise(x / 90 + 3, z / 70) + 0.4 * noise(x / 22, z / 26), i = Math.floor(s), f = s - i; return f < 0.1 && noise(x / 60 + i * 7, i * 3.1) > 0.4 ? 0x8a4426 : i % 3 === 0 ? 0xf4cc48 : i % 3 === 1 ? 0xe99b3a : 0xeeae42; };
const pyramid = (c: Clay, w: number, h: number): void => { const A: V3 = [0, h, 0], L: V3 = [-w, 0, 0], F: V3 = [w * 0.3, 0, w * 0.7], R: V3 = [w * 1.05, 0, 0]; tri(c, L, F, A, 0xf6d44e); tri(c, F, R, A, 0xe08a34); };

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT); k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xe6e6d0], [-0.03, 0xcfe6ea], [0.06, 0xc0e0ea], [0.4, 0xaedbe8], [1, 0x86c4da]] });
    k.light({ dir: [-0.4, 0.62, 0.68], tones: 'day', ink: 0.66, area: { r: 220, at: [0, 150, 0] }, fog: { color: 0xf0dcae, near: 900, far: 2900, max: 0.4 } });
    k.world({ eye: [-10, 140, 580], at: [4, 168, 0], fit: [250, 350], yaw: 40, pitch: [-8, 34] });
    k.land({ rect: [-1300, -1100, 1300, 460], cell: 14, texel: 1.5, height: sand, color: dunes });
    const stand = (n: string, x: number, top: number, w: number, z: number) => { const b = on(x, 25, z), t = on(x, top, z), q = (760 - z) / 760; k.clay(n, { at: b, res: 0.4, ink: 'soft', shade: 0.6, group: n }, (c) => pyramid(c, w * q, t[1] - b[1])); };
    stand('py0', -91, 45, 21, -560); stand('py1', -67, 51, 24, -680); stand('py2', -45, 41, 18, -800); stand('py3', -230, 62, 40, -760); stand('py4', 190, 58, 36, -700); stand('py5', 262, 48, 28, -860); stand('py6', -330, 48, 30, -900);
    for (const [i, [x, z, w, h]] of [[-190, 20, 70, 30], [214, -30, 90, 44], [-330, -80, 90, 50]].entries()) boulders(k, `rock${i}`, { at: [x, sand(x, z) - 5, z], w, h, d: w * 0.7, n: 3, res: 0.45, seed: 4 + i, colors: [0xd08a46, 0x8a4632] });
    for (const [i, [x, y, z, w]] of [[-130, 520, -900, 460], [220, 600, -1000, 560], [-560, 400, -1000, 560], [600, 380, -1000, 560]].entries()) cloud(k, `wisp${i}`, { at: [x, y, z], w, h: w * 0.09, res: 0.16, kind: 'wisp', seed: 5 + i, colors: [0xe6f2ee, 0xd2e8ea, 0xbfdce2] });

    // The horse turns about its hind hooves.
    k.pivot('ride', { at: RIDE, rot: [0, 184, 0] });
    // His hair in fewer, bigger facets than the model's own: the flames lie over it.
    // This horse carries its head lower than the model does: the reins are made anew below, from the bit where he has it, and the forelock lies on the brow as Smith drew it.
    const thrift: typeof k = Object.create(k); thrift.clay = (n, o, d) => k.clay(n, n === 'h.mane' ? { ...o, res: 0.74 } : o,
      n === 'h.reins' ? (c) => { c.tube = () => c; d(c); } : d);
    horse(thrift, 'h', { parent: 'ride', at: [37 * HORSE, 0, 0], scale: HORSE, gait: 'rear', harness: 'plain', neck: 'arch', forelock: 'down', wind: 5, coat: [0x6e2a20, 0x9a3c28, 0xc4583a, 0xd46e48, 0xe48e62], mane: [0x6a1626, 0x8e2230, 0xb83030, 0xcc4438, 0xe06448], tack: { strap: 0x5a2030, bridle: 0x5a2030, saddle: 0x8e2632, rim: 0x5a2030, heart: 0, low: 78, breast: true, rein } });
    // The reins, from the hand to the bit; they swing and stretch with the head.
    k.clay('h.lead', { parent: 'h.neck', group: 'h', at: [HAND[0] - 40, HAND[1] - 100, 0], res: 1 }, (c) => { for (const s of [1, -1]) c.tube(([[...bit(-19), 5.6], [62.7, 106, 8], [48, 104, 14.5], [34, 110, 12.5], [...HAND, 5]] as V3[]).map(([x, y, z]): V3 => [x - HAND[0], y - HAND[1], z * s]), 1, 0x5a2030); });
    // Its hocks fold further than the model is made for: something to see where the skin parts.
    for (const s of ['l', 'r'] as const) k.clay(`h.fill${s}`, { parent: `h.h2${s}`, group: 'h', res: 1, soft: 3 }, (c) => c.limb([-13.2, -11.4, 0], [-18, -18.4, 0], 4.3, 4.2, 0xd46e48));
    // Its mane goes up in flames too.
    k.clay('blaze', { parent: 'h.neck', group: 'h', res: 0.64, wave: { from: [0, 20, 0], along: [-30, 26, 0], amp: [2, 5, 3], cycles: 5, waves: 0.7 } }, (c) => {
      for (const [i, [x, y, l, a, z]] of [[-17, 17, 22, 184, 4], [-6, 30, 24, 172, -2], [5, 43, 24, 164, 3], [16, 52, 23, 154, -2], [27, 55, 21, 140, 3], [36, 53, 17, 112, 2], [37, 49, 15, -14, 6]].entries()) {
        const C = Math.cos(a * RAD), Q = Math.sin(a * RAD), at = (d: number, o: number): V3 => [x + C * d * l - Q * o * l, y + Q * d * l + C * o * l, z * (1 + d)];
        tongue(c, [at(-0.25, 0), at(0.2, 0.14), at(0.55, -0.06), at(0.8, 0.02), at(1.05, 0.2)], 6.6, i % 2 ? 0xcc4438 : 0xb83030, 0x8e2230, 1.8);
      }
    });

    // The knight.
    k.pivot('saddle', { parent: 'h.seat', at: [0, -3, 0], rot: [0, 90, 0] });
    knight(k, 'k', SITS, { parent: 'saddle', scale: S, seated: true, group: 'k', steel: STEEL, cloth: YELLOW, charge: YELLOW, sleeve: STEEL, skin: 0xe8a070, glove: GLOVE, face: youth, without: ['sword', 'cape', 'plume'], beats: 5 });
    k.clay('coat', { parent: 'k.body', group: 'coat', res: 2.8 }, (c) => {
      const cut: V3[] = [[-6, 11.4, 9.4], [2, 10, 8.2], [10, 11, 9], [21, 13.4, 10.2], [28, 12.2, 8.6], [33, 6.6, 6.2]], wrap = (u: number, v: number): V3 => { const q = curve(cut, v * 5), a = (u * 2 - 1) * Math.PI; return [Math.sin(a) * q[1], q[0], Math.cos(a) * q[2]]; };
      c.sheet(facet(wrap, 12, 5), 1.2, (u, v) => printed((u * 2 - 1) * 34.5, curve(cut, v * 5)[0], [[3, 23, 1], [14, 27.5, 2], [11.5, 14, 3], [1, 11, 4], [-9, 17, 5], [22, 18, 6], [-12, 28, 2], [17, 5, 1]]));
    });
    k.clay('gorget', { parent: 'k.body', group: 'k', res: 2 }, (c) => c.metal(() => c.plate([[30, 8, 7.6, 0, -0.4], [33, 7, 6.8, 0, -0.2], [37.4, 6.6, 6.6, 0, 0.6]], STEEL, { n: 8, turn: 22.5 })));
    // His own visor: short, pushed back over the round skull of the helm, its point forward over the brow. Riveted steel inside, no black hole.
    k.pivot('beak', { parent: 'k.skull', at: [0, 11.8, -0.4] });
    const wedge = (x: number, z: number) => (Math.abs(x) - 8.6 + Math.max(0, z) * 0.52) * 0.88, rivet = (x: number, z: number) => Math.abs(Math.abs(x) - 7 + Math.max(0, z) * 0.52) < 0.7 && ((z + 20) % 2.6) < 1.3;
    k.clay('beak.s', { parent: 'beak', group: 'k.visor', res: 2.4 }, (c) => {
      c.metal(() => c.profile([[-3, -1.6], [-3.6, 1], [0.6, 3.8], [6.4, 7], [14.4, 9.4], [13.8, 7.4], [6, 2.6], [2, 0]], wedge, STEEL));
      c.profile([[-1.4, -1.4], [2.4, 0], [6.4, 2.2], [13.2, 7], [12, 7.4], [5, 4], [-1, 1]], (x, z) => wedge(x, z) + 0.7, (x, _y, z) => (rivet(x, z) ? 0x2b2f42 : 0x7f9fb6));
      c.mirror(() => c.at([8.2, 0, -1], [0, 0, -90], () => c.plate([[-1, 2, 2], [1, 1.7, 1.7]], 0x2b2f42)));
    });
    // A rounder crown than the model's, with a low comb; open in front, below the brow.
    k.clay('dome', { parent: 'k.skull', group: 'k.helm', res: 2 }, (c) => c.metal(() => { c.plate([[8, 7.9, 9, 0, -1.8], [13, 7.7, 8.8, 0, -1.9], [17, 6.3, 7.4, 0, -2.2], [19.8, 3.8, 5, 0, -2.6], [21.2, 1.2, 2.2, 0, -2.8]], STEEL, { n: 12, turn: 15 }); c.profile([[6, 14], [5, 17.6], [1.4, 20.6], [-2.6, 22], [-7, 20.4], [-10.4, 16], [-9, 13]], (x) => Math.abs(x) - 0.7, STEEL); c.cut(() => c.box(0, 6, 9, 30, 15.4, 16.4, 0, STEEL)); }));
    k.clay('socket', { parent: 'k.skull', group: 'k.helm', res: 2 }, (c) => c.at([0, 20, -6.6], [-24, 0, 0], () => c.metal(() => c.plate([[-1.6, 2.8, 2.8], [0.6, 2.2, 2.2], [3.4, 1.7, 1.7], [4.2, 2.4, 2.4], [5, 2, 2]], 0xe8c050, { n: 8 }))));
    // The near arm, slimmer than the model's: tubes with drawn bands and a cop at the elbow, then the gauntlet.
    const bands = (c: Clay, ys: readonly number[]) => c.tint(() => { for (const y of ys) c.box(0, y, 0, 20, 0.8, 20, 0, 0x2b2f42); });
    k.clay('upper', { parent: 'k.armL', group: 'k', res: 2 }, (c) => { c.metal(() => c.plate([[-19, 3.5, 3.8], [-9, 4.3, 4.6], [0, 4.6, 4.8]], STEEL, { n: 8, turn: 22.5 })); bands(c, [-10.6, -13]); });
    k.clay('lower', { parent: 'k.foreL', group: 'k', res: 2 }, (c) => {
      c.metal(() => c.plate([[-15, 2.9, 3.1], [-7, 3.7, 3.9], [0, 3.9, 4.1]], STEEL, { n: 8, turn: 22.5 })); bands(c, [-5, -7.4, -9.8]);
      // The cop: a boss over the elbow and a fan on its outer side.
      c.metal(() => { c.at([0, 0.2, -1.2], [90, 0, 0], () => c.plate([[-3.6, 5, 5], [1.2, 5, 5], [5.4, 1, 1]], STEEL, { n: 8, turn: 22.5 })); c.at([4.4, 0, 0], [0, 0, -90], () => c.plate([[-1, 4.6, 5.4], [0.8, 4.2, 5], [1.8, 1.4, 1.6]], STEEL, { n: 8 })); });
      c.tint(() => c.at([5.6, 0, 0], [0, 0, 0], () => { for (const a of [-0.7, 0, 0.7]) c.limb([0.6, 0, 0], [0.4, 4.6 * Math.cos(a + 1.57), 4.6 * Math.sin(a + 1.57)], 0.4, 0.4, 0x2b2f42); }));
    });
    // The cloth covers the shoulder as well.
    k.clay('cap', { parent: 'k.armL', group: 'coat', res: 2.8 }, (c) => c.at([1.2, 0.4, 0], [0, 0, -72], () => c.plate([[-3.4, 9.2, 9.2], [0, 9, 9], [2.8, 8.2, 8.2], [6.6, 3.8, 3.8]], (_x, y, z) => printed(z - 1, y * 1.6 - 3, [[0, 0, 3]]), { n: 10 })));
    // The skirt of the surcoat flies back over the horse's rump and ends in flames.
    const hem = (v: number, u: number): V3 => { const p = curve([[-9, 3, 17], [-3, 5, 17], [4, 5, 14], [9, 4, 9]], u * 3), q = curve([[-7, -14, 23], [6, -23, 22], [22, -28, 19], [32, -18, 17], [33, -5, 11]], u * 4), w = Math.sin(v * 5 + u * 9) * 1.4 * v; return [p[0] + (q[0] - p[0]) * v, p[1] + (q[1] - p[1]) * v + 2.4 * Math.sin(v * Math.PI) * u, p[2] + (q[2] - p[2]) * v + w]; };
    k.pivot('hem', flat('body', [0, 0, 0]));
    k.clay('skirt', { parent: 'hem', group: 'coat', res: 2.8, turn: 0.2, wave: { from: [0, 0, 14], along: [32, -14, 0], amp: [1.4, 3, 2.6], cycles: 5, waves: 0.8 } }, (c) => c.sheet((u, v) => hem(v, u), (u, v) => { const f = (((u * 6.4 - (v - 0.6) * 1.1) % 1) + 1) % 1, long = 0.86 + 0.14 * Math.sin(u * 17); return v < 0.66 || (v - 0.66) / 0.34 < long * (1 - Math.abs(2 * f - 1) ** 0.75) ? 1.3 : 0; }, (u, v, side) => { const p = hem(v, u); return side > 0 ? 0xd8a63c : printed(p[0], p[1], [[-0.5, -5, 1], [8, -14, 2], [15.5, -4.5, 3], [19.5, -16.5, 4], [27, -7.5, 5]]); }));

    // Plume and sleeves: tongues of fire, blown to the right.
    const fire = (n: string, joint: 'head' | 'armL' | 'foreL', at: V3, tongues: readonly (readonly [number, number, number, number, number])[], w: number) => {
      k.pivot(n, flat(joint, at));
      k.clay(`${n}.s`, { parent: n, group: n, res: 1.8, wave: { from: [0, 0, 0], along: [26, 0, 0], amp: [1, 3, 2.4], cycles: 5, waves: 0.75 } }, (c) => { for (const [i, [x, y, l, a, bend]] of tongues.entries()) { const C = Math.cos(a * RAD), Q = Math.sin(a * RAD), p = (d: number, o: number): V3 => [x + C * d * l - Q * o * l * bend, y + Q * d * l + C * o * l * bend, i * 0.9 - 1.5 * d]; tongue(c, [p(0, 0), p(0.28, 0.2), p(0.6, 0.12), p(0.82, -0.08), p(1, 0.14)], w * (0.8 + l / 60), i % 3 === 1 ? 0xf0683c : FIRE, i % 2 ? EMBER : 0xb82a2c); } });
    };
    fire('plume', 'head', [0, 24.6, -8.6], [[-2, 0, 15, 34, 1], [0, 1, 25, 10, 1.1], [1, 0, 25, -14, -1.1], [3, -1, 23, -38, 1], [2, -2, 17, -58, -1]], 3.5);
    fire('rag0', 'armL', [2, -5, 0], [[2, 1, 12, 4, 1], [1, -2, 10, -30, -1], [2, 3, 8, 34, 1]], 2.6);
    fire('rag1', 'armL', [2, -18, -2], [[1, 1, 10, 24, 1], [2, -1, 12, -14, 1], [1, -3, 11, -50, -1]], 2.6);
    // Red gauntlets with wide cuffs.
    for (const s of ['L', 'R'] as const) k.clay(`cuff${s}`, { parent: `k.fore${s}`, group: 'glove', res: 1.8 }, (c) => c.plate([[-18.4, 3.6, 3.9], [-14.8, 4.5, 4.8], [-11, 5.8, 6.1]], GLOVE, { n: 8, turn: 22.5 }));
    k.clay('fistR', { parent: 'k.handR', group: 'glove', res: 1.8 }, (c) => { c.plate([[-7.8, 2.9, 3.5, -0.2], [-5.2, 3.5, 4.1], [-1.6, 3, 3.7], [0.8, 2.5, 2.9]], GLOVE, { n: 8, turn: 22.5 }); c.limb([1.2, -2.4, 3.6], [2.8, -4.8, 3], 1.4, 1.2, GLOVE); });
    k.pivot('grip', level('k', SITS, SEAT, 'handR', [0, -4.6, 0], [-6, 90, 0]));
    wand(k, 'staff', { parent: 'grip', length: 47, grip: 11, thick: 1.75, leaves: 4, seed: 3, wood: 0xb8462c });

    // Sparks off the staff and the flying cloth, and sand from under the hooves when it comes down.
    k.particles({ count: 26, colors: [0xffc65a, 0xf6803a, 0xe8452e], center: [60, 210, 20], box: [260, 260, 90], velocity: [46, 34, 0], sway: 9, size: 1.6, glow: 1.6, twinkle: true });
    for (let i = 0; i < 9; i++) k.clay(`dust${i}`, { at: [0, 0, 0], group: 'dust', res: 0.8, shadow: false, ink: 'soft' }, (c) => { c.ball(0, 0, 0, 10, 0xf4cc84); c.ball(8, -3, 1, 7, 0xe6b064); c.ball(-7, -3, 2, 6.4, 0xe6b064); c.ball(2, 6, -2, 6, 0xf4cc84); });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), [rise, up, whip] = keys(t, ACT), [late] = keys(t - 0.02, ACT);
    // The gait stands at 36° of its own; Smith's horse at half that, until it climbs.
    const off: P2 = rise > 0 ? [-2.7 * rise, 0.7 * rise] : [-1.2 * rise, 0.9 * rise];
    r.turn('ride', 0, 0, -18 + rise); r.move('ride', off[0], off[1], 0);
    rideHorse(r, 'h', t, 'rear', { strides: 3 });
    const nod = -9 + 1.1 * late + 4 * whip * wave(t, 20);
    r.turn('h.neck', 0, 0, 0.6 * late - 19); r.turn('h.poll', 0, 0, nod);
    const now = less(bit(nod - 10 + 5 * wave(t * 3, 2, 0.2)), HAND), rest = less(bit(-19), HAND); r.turn('h.lead', 0, 0, angle(now) - angle(rest)); r.scale('h.lead', Math.hypot(...now) / Math.hypot(...rest));
    // The haunches unfold as it climbs, and the hooves stay where they stand.
    for (const s of ['l', 'r'] as const) { stand(t * 3, rise, off, HOOF[s], s === 'l' ? 3 : 15).forEach((a, i) => r.turn(`h.h${i + 1}${s}`, 0, 0, a)); r.turn(`h.f1${s}`, 0, 0, s === 'l' ? 14 : 20); r.turn(`h.f2${s}`, 0, 0, s === 'l' ? 4 : 10); }
    r.turn('h.f3r', 0, 0, 20); r.turn('h.f4r', 0, 0, -6);
    // Parts of the model this knight has better ones for.
    for (const n of ['k.visor', 'k.armL.s', 'k.foreL.s']) r.show(n, false);
    r.turn('saddle', 18 + 0.85 * rise + 4 * wave(t, 3), 0, 0);
    strike(r, 'k', SITS, blend(SITS, THRUST, up));
    r.turn('k.body', 1.6 * wave(t, 6, 0.1), 0, 0); r.turn('k.head', -1.5 * wave(t, 6), 3 * wave(t, 1), 0); r.turn('beak', 1.5 * wave(t, 6, 0.3) - 4 * whip, 0, 0);
    for (const [i, n] of ['plume', 'rag0', 'rag1'].entries()) { r.turn(n, 0, 0, 5 * wave(t, 5, i * 0.2) + (rise - late) * 2.2 + 9 * whip); r.scale(n, 1 + 0.14 * whip + 0.05 * wave(t, 10, i * 0.3)); }
    r.turn('hem', 0, 0, 3 * wave(t, 5, 0.3) + 14 * whip + (rise - late) * 1.6);
    for (let i = 0; i < 4; i++) r.scale(`staff.leaf${i}`, 0.72);
    rustle(r, 'staff', t, { leaves: 4, beats: 5, amp: 6 + 8 * whip });
    for (let i = 0; i < 4; i++) r.move(`wisp${i}`, 24 * wave(time, 1, i * 0.3), 0, 0);
    // Sand flies up where the hooves come down.
    for (let i = 0; i < 9; i++) { const u = (t - 0.655) / (0.1 + 0.012 * (i % 4)), on = u > 0 && u < 1, a = (i / 8) * Math.PI; r.show(`dust${i}`, on); if (on) { const out = 1 - (1 - u) ** 2; r.move(`dust${i}`, 88 - Math.cos(a) * (14 + 46 * out), FLOOR + 3 + Math.sin(a * 1.3) * 22 * out, 10 + 16 * Math.sin(i * 2.1)); r.scale(`dust${i}`, (0.5 + 0.8 * out) * (1 - u ** 2.4)); } }
    const [jolt] = keys(time, [[0, 0], [0.655, 0], [0.67, 1], [0.72, 0], [1, 0]]); r.camera(0, -3 * jolt * Math.cos(time * 400), 0, 0.6 * jolt);
  },
  audio: { root: 'D3', scale: 'mixolydian', space: 0.3, layers: [{ type: 'wind', gain: 0.35 }, { type: 'cloth', gain: 0.3 }, { type: 'fire', gain: 0.2 }, { type: 'drone', gain: 0.18, tone: 0.4 }], events: [{ type: 'whoosh', gain: 0.4, at: 0.265 }, { type: 'horse', gain: 0.5, at: 0.35 }, { type: 'thud', gain: 0.35, at: 0.66 }, { type: 'hoof', gain: 0.5, at: [0.66, 0.7] }] },
});
