/**
 * XI Justice. Everything here stands still and square, like a verdict; only the scales have to find it. A drop of light
 * falls into one pan, the beam goes right down and swings and swings, until the light is shared out and it stands dead level.
 * She has followed it; now she looks at you, the light runs up the sword, and the veil stirs behind her. Kept from Smith's card: yellow sky, two square piers with the crimson veil slung between them, the walled
 * crown with one square stone, green mantle with its square clasp, two green bands down over the knees, sword upright in her
 * right hand, gold scales in her left, and the tip of one white shoe.
 */
import { type Clay, facet, type P2, type V3 } from '../../engine/clay';
import { hash, mix } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, wave, type Kit } from '../../engine/kit';
import { crown } from '../../models/crowns';
import { joints, level, look, offer, person, POSES, reach, SKIN, spot, type Place, type Pose } from '../../models/people';
import { checkers, column, hanging, kite, STONE } from '../../models/places';
import { sword } from '../../models/regalia';
import { justiceSeat } from '../../models/thrones';
import { scales, weigh } from '../../models/trappings';

const LOOP = 9, DRAWINGS = 72, H = 341, FLOOR = 38;
/** The drop lands, the beam stands level, the light sets out up the sword. */
const HIT = 0.18, LEVEL = 0.56, RISE = 0.625, SWINGS = 3.5, SPARKS = 9;
/** Drawings of the veil with air in it: how much, and where the ripple is. The first comes before and after the others. */
const STIR = [[0.45, 0.2], ...Array.from({ length: 6 }, (_, i) => [1, i / 6] as const)] as const;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, H);
const RED = 0xd63a2e, DARK = 0x9c2234, GREEN = 0x86a552, LEAF = 0x4d6f3c, VEIL = 0x9a3352, YELLOW = 0xf5db58, WHITE = 0xf7f0e4;

const PLACE: Place = { at: [0, 130, -38], scale: 2.57, seated: true, sex: 'woman' };
let POSE: Pose = { ...POSES.sit, head: [2, 0, 0], legL: [-84, 0, 7], shinL: [96, 0, -6], legR: [-84, 0, -7], shinR: [76, 0, 9], footL: [0, 10, 0], footR: [6, -14, 0] };
POSE = reach(POSE, PLACE, 'handR', at(-74, 205, -8), { grip: [0, 1, 0], bend: [-0.25, -1, 0.25] });
POSE = offer(POSE, PLACE, 'handL', at(69.5, 185, -8), { fingers: [0.7, -0.62, 0.35], palm: [-0.5, -0.8, 0.1], bend: [0.25, -1, 0.25] });
/** Where the scales hang, the ends of the blade, and the pan the light falls into. */
const SIZE = 0.6, BLADE = 76, HANG = 0.64, ARM = 10.6, DROP = 19, S = PLACE.scale!;
const RING = spot(POSE, PLACE, 'handL', [0, -8.4, 0]), PAN: V3 = [RING[0] - ARM * HANG * S, RING[1] - (14 + DROP) * HANG * S, RING[2]];

const J = joints(POSE), SOLE = (FLOOR - PLACE.at![1]) / PLACE.scale!;
/** The robe from the lap down: over the knees, then opening in stiff folds that break and lie out on the stone. e = −1 … 1 across, v from waist to hem, i = which fold. */
const robe = (e: number, v: number, i = -1): V3 => {
  const m = i < 0 ? 0 : i & 1 ? 1 : -1, a = Math.abs(e), kx = J.shinL[3], ky = J.shinL[7], kz = J.shinL[11], over = Math.exp(-(((a - 0.5) / 0.26) ** 2)), mid = Math.max(0, 1 - a / 0.42), out = Math.max(0, (a - 0.72) / 0.28), b = e * 1.75, R = 1 + m * 0.07;
  const rows: V3[] = [[e * 10, 7 - 2 * a, 8 - a * a * 6], [e * 15, 7.6 - 8 * out, 15 - 9 * out], [e * (kx + 10.5), ky + 6.8 * over - 2.4 * mid - 9 * out, kz + 4 - 11 * out], [e * (kx + 11.4) + m * 0.3, ky - 4 + 3 * over - 3 * mid - 7 * out, kz + 8 - mid * 5 - 12 * out + m * 0.8],
    [Math.sin(b) * 19.4 * R, SOLE + 10, kz - 5.4 + Math.cos(b) * 15 * R - 3 * mid], [Math.sin(b) * 23.6 * R, SOLE + 2 + m * 0.6, kz - 5 + Math.cos(b) * 17.4 * R], [Math.sin(b) * (26.4 + 2 * Math.sin(i * 2.1)) * (1 + m * 0.06), SOLE + 0.9, kz - 5 + Math.cos(b) * (19.4 + 1.6 * Math.sin(i * 1.7 + 1)) * (1 + m * 0.05)]];
  const w = v * 6, j = Math.min(5, Math.floor(w)), t = w - j, p = rows[j], q = rows[j + 1]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
};
function justice(k: Kit): void {
  person(k, 'p', POSE, {
    ...PLACE, skin: SKIN.fair, face: { mood: 'calm', gaze: true }, hair: { style: 'bob', color: 0xe8c85c },
    top: { color: RED, cuff: GREEN, neck: 'round', paint: (x, y, z) => (z > 0 && Math.abs(x) < 4 && y > 2 ? ((Math.floor(x / 1.3 + 40) & 1) ? DARK : 0xc02f30) : RED) },
    legs: { color: DARK, shoe: 'none' }, hands: { L: 'flat', R: 'fist' },
  });
  crown(k, 'crown', { kind: 'justice', parent: 'p.skull' });
  // Sleeves: each a deep bag of cloth slung under the arm, from the shoulder to the wrist, its folds falling straight down till they lie on the arm of the seat.
  const REST = FLOOR + 43 * 2.3 + 1.5;
  for (const n of ['L', 'R'] as const) {
    const A = [spot(POSE, PLACE, `arm${n}`), spot(POSE, PLACE, `fore${n}`), spot(POSE, PLACE, `hand${n}`, [0, 0.4, 0])], dx = A[2][0] - A[0][0], dz = A[2][2] - A[0][2], l = Math.hypot(dx, dz) * Math.sign(dx), N = [-dz / l, dx / l];
    k.clay(`sleeve${n}`, { group: `sleeve${n}`, res: 0.6, turn: 0.3 }, (c) => c.sheet(facet((u, v) => {
      const q = u * 2, i = Math.min(1, Math.floor(q)), t = q - i, C = [0, 1, 2].map((a) => A[i][a] + (A[i + 1][a] - A[i][a]) * t), a = v * 2 * Math.PI, m = Math.round(u * 12) & 1 ? 1 : -1;
      // Deepest just past the elbow, narrow again at the wrist.
      const low = Math.max(0, -Math.cos(a)), hang = 9 + 36 * Math.sin(Math.PI * (0.1 + 0.72 * u)) ** 0.8, w = Math.sin(a) * (11.5 - 2 * u + m * (0.6 + 1.8 * low));
      return [C[0] + N[0] * w, Math.max(REST, C[1] + (low ? -low * hang + m * low * 1.4 : Math.cos(a) * (10 - (n === 'L' ? -1.6 : 2.4) * u))), C[2] + N[1] * w];
    }, 12, 12), 1.4, (_u, _v, side) => (side > 0 === (n === 'L') ? DARK : RED)));
  }
  // Mantle: a short stiff cape over both shoulders, open at the throat, gathered at the clasp.
  k.clay('mantle', { parent: 'p.body', group: 'mantle', res: 1.6, turn: 0.3 }, (c) => c.sheet(facet((u, v) => {
    const i = Math.round(u * 26) % 26, a = (u * 2 - 1) * Math.PI, X = Math.sin(a), Z = Math.cos(a), s2 = X * X, g = Math.max(0, Z) ** 3, f = 1 + (i & 1 ? 0.09 : -0.05) * Math.min(1, v * 1.6);
    const rows: V3[] = [[(6.4 + 1.2 * g) * X, 36 - 7 * g, 5.8 * Z - 0.5 + 3 * g], [13 * X, 32.8 - 3.4 * Z * Z, 9 * Z - 0.4 + 1.4 * g], [18.2 * X, 27 + 0.8 * Z * Z * (Z > 0 ? 1 : -3), 11 * Z + 2 * s2], [19.8 * X, 21.4 + 4 * Z * Z * (Z > 0 ? 1 : -1), 11.6 * Z + 3 * s2]];
    const w = v * 3, j = Math.min(2, Math.floor(w)), t = w - j, p = rows[j], q = rows[j + 1];
    return [(p[0] + (q[0] - p[0]) * t) * f, p[1] + (q[1] - p[1]) * t + (i & 1 ? 1.1 : -0.4) * v, (p[2] + (q[2] - p[2]) * t) * f];
  }, 26, 3), 1.3, (_u, _v, side) => (side > 0 ? LEAF : GREEN)));
  k.clay('clasp', { parent: 'p.body', at: [0, 27.6, 13], rot: [-6, 0, 0], group: 'clasp', res: 3, soft: 0.5 }, (c) => { c.box(0, 0, 0, 4.8, 4.8, 1.2, 0, 0xfffaf0); c.prism(Array.from({ length: 10 }, (_, i): P2 => [Math.cos(i * 0.6283) * 1.35, Math.sin(i * 0.6283) * 1.35]), 'z', 0, 1.3, 0xd23a34); });
  k.clay('robe', { parent: 'p.hips', group: 'p', res: 1.1, turn: 0.26 }, (c) => c.sheet(facet((u, v) => robe(u * 2 - 1, v, Math.round(u * 26)), 26, 6), 1.3, (_u, _v, side) => (side > 0 ? DARK : RED)));
  // One white shoe looks out from under it.
  k.clay('shoe', { at: [-14, FLOOR + 0.3, 71], rot: [0, -20, 0], group: 'shoe', res: 1.6, soft: 0.5 }, (c) => c.prism([[-5.6, -3], [6.4, -3], [6.2, 2], [4.2, 9], [0.4, 14.5], [-3.4, 9], [-5.6, 2]], 'y', 0, 4.6, WHITE).cut(() => c.at([0, 4.6, 6], [14, 0, 0], () => c.box(0, 5, 0, 30, 10, 40, 0, WHITE))));
  // Two green bands with a running leaf, down the breast and out over the knees.
  const lie = (e: number, v: number, up: number, fore: number): V3 => { const p = robe(e, v); return [p[0], p[1] + up, p[2] + fore]; };
  const A: V3[] = [[3.2, 27, 10.6], [3.6, 16, 11.2], [3.8, 9.4, 11.8], lie(0.36, 0.2, 1.5, 0.6), lie(0.5, 0.32, 1.6, 1), lie(0.53, 0.46, 0.8, 2.4), lie(0.53, 0.51, 0, 2.8)], B: V3[] = [[6.6, 26.6, 10], [6.8, 16, 10.4], [7.2, 9.4, 10.6], lie(0.6, 0.18, 1.5, 0.6), lie(0.7, 0.32, 1.6, 1), lie(0.72, 0.46, 0.8, 2.8), lie(0.7, 0.51, 0, 3.4)];
  for (const [n, s] of [['L', 1], ['R', -1]] as const) {
    k.clay(`band${n}`, { parent: 'p.body', group: 'mantle', res: 2.2, turn: 0.12 }, (c) => c.sheet((u, v) => {
      const w = v * 6, i = Math.min(5, Math.floor(w)), t = w - i, l = (P: V3[], a: number) => P[i][a] + (P[i + 1][a] - P[i][a]) * t, g = (a: number) => l(A, a) + (l(B, a) - l(A, a)) * u; return [g(0) * s, g(1), g(2)];
    }, 0.8, (u, v) => { const q = v * 26, f = q - Math.floor(q), side = Math.floor(q) & 1 ? 1 : -1, e = Math.abs(u - 0.5); return e > 0.42 ? LEAF : e < 0.05 || Math.hypot((u - 0.5 - side * 0.2) * 3.4, (f - 0.5) * 1.8) < 0.52 ? LEAF : 0xa8c468; }));
  }
  k.pivot('grip', { ...level('p', POSE, PLACE, 'handR') });
  sword(k, 'sword', { parent: 'grip', kind: 'justice', size: SIZE, long: BLADE, group: 'sword', res: 3 });
  k.pivot('hang', { ...level('p', POSE, PLACE, 'handL', [0, -8.4, 0]) });
  scales(k, 'scales', { parent: 'hang', kind: 'justice', arm: ARM, drop: DROP, scale: HANG, group: 'scales' });
}

export default defineScene({
  loop: LOOP,
  build(k) {
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xd9b45c], [0, 0xf7e27c], [0.12, YELLOW], [0.42, 0xf3cd4c], [0.75, 0xe9ab40], [1, 0xd78a3c]] });
    k.light({ dir: [-0.42, 0.66, 0.72], tones: 'day', ink: 0.75, area: { r: 230, at: [0, 140, 0] }, fog: { color: 0xf7e27c, near: 700, far: 2600, max: 0.9 } });
    k.world({ eye: [0, 160, 590], at: [0, 165, 0], fit: [250, 400], yaw: 38, pitch: [-14, 34] });

    // The court: a square platform on steps, open to the yellow sky on every side.
    const S = STONE.grey, tile = checkers(0xc9bdbf, 0xbbaeb3, 62);
    const EDGE = 2.6, ledge = (c: Clay, y: number, w: number, d: number, top: (x: number, z: number) => number, n: readonly [number, number]): void => {
      const [x0, x1, z0, z1] = [-w / 2, w / 2, -96 - d / 2, -96 + d / 2];
      c.slab([x0, y - 30, z0], [x1, y - EDGE, z1], [1, 1, 1], () => 0x8d8095).slab([x0, y - EDGE, z1 - 6], [x1, y, z1], [1, 1, 1], () => S.top).slab([x0, y - EDGE, z0], [x1, y, z1 - 6], [n[0], 1, n[1]], (x, h, z) => (h > y - 0.1 ? top(x, z) : S.top));
    };
    k.clay('floor', { group: 'court', res: 0.5 }, (c) => ledge(c, FLOOR, 868, 370, (x, z) => tile(x, (z + 281) * 1.022), [14, 6]));
    for (let i = 0; i < 4; i++) k.clay(`step${i}`, { group: 'court', ink: false, res: 0.4 }, (c) => ledge(c, FLOOR - 26 * (i + 1), 868 + (i + 1) * 80, 370 + (i + 1) * 80, () => 0xbdb0b4, [1, 1]));
    k.land({ rect: [-1800, -2600, 1800, 700], cell: 90, texel: 2.4, height: () => FLOOR - 129, color: checkers(0xdcc88c, 0xd0b97e, 92, 45) });
    // Piers in rows: hers, with the veil, and the rest of the hall.
    column(k, 'pier', { kind: 'pier', at: [-93, FLOOR - 1.5, -95], scale: 1.85, r: 8.9, h: 245, res: 1 }); let n = 0;
    for (const [x, z] of [[93, -95], ...[-1, 1].flatMap((s) => [[205, -95], [317, -95], [317, 17], [317, -207], [205, -250]].map(([x, z]) => [s * x, z]))]) k.copy(`pier${n++}`, 'pier.shaft', { at: [x, FLOOR - 1.5, z], scale: 1.85 });
    k.clay('lintel', { at: [0, FLOOR + 453, -95], group: 'lintel', res: 0.4, soft: 0.5 }, (c) => c.box(0, 5, 0, 680, 10, 46, 0, S.top).box(0, 30, 0, 672, 42, 40, 0, S.base).box(0, 56, 0, 690, 10, 52, 0, S.top));
    k.copy('lintel2', 'lintel', { at: [0, FLOOR + 453, -250] }); for (const s of [-1, 1]) k.copy(`lintel${s}`, 'lintel', { at: [s * 317, FLOOR + 453, -150], rot: [0, 90, 0], scale: 0.62 });
    hanging(k, 'veil', { at: [0, FLOOR, -103], w: 85, h: 161, sag: 15, sway: 4, scale: 1.9, color: VEIL, res: 0.8 });
    // The same cloth again, drawn with air in it: its upper edge lifts, and the folds run sideways between the corners that hold it.
    const deep = mix(VEIL, 0x2e1238, 0.42);
    for (const [i, [b, f]] of STIR.entries()) k.clay(`veil${i}`, { at: [0, FLOOR, -103], scale: 1.9, group: 'veil', res: 0.8, soft: 0.5, turn: 0.02 }, (c) => c.sheet((u, v) => {
      const a = u * 2 - 1, free = 1 - a * a; return [a * 42.5 + b * 8 * free ** 0.7 * Math.min(1, 0.4 + v * 3) * Math.sin(6.2832 * (v * 1.3 + 0.3 * a - f)), (161 - free * (15 - b * (6 + 3 * Math.sin(6.2832 * f)))) * (1 - v), 3 * b * free * Math.sin(6.2832 * (v * 1.3 - f))];
    }, 1.6, (u, v) => {
      const a = u * 2 - 1, d = (161 - 15 * (1 - a * a)) * v, q = ((1 - Math.abs(a)) / Math.min(1, (d + 1) / 110) ** 0.62) * 4, t = d / (1 - a * a * 0.9);
      return (q < 4 ? q - Math.floor(q) > 0.56 && d > 10 : (t > 13 && t < 19) || (t > 34 && t < 42) || (t > 60 && t < 66)) ? deep : VEIL;
    }));

    justiceSeat(k, 'seat', { at: [0, FLOOR, -72], scale: 2.3, w: 54, arms: 43, seat: 36, base: [50, 0.5, 30], step: 2, res: 1.6 });
    justice(k);

    // The light: a drop for the pan, a flash for the blade, a star for its point.
    k.lamp({ at: [0, 30, 14], parent: 'grip', color: 0xfff3c4, radius: 46, power: 0.5 });
    k.clay('drop', { at: PAN, group: 'drop', ink: false, shadow: false, res: 2 }, (c) => c.glow(6, () => c.plate([[-7, 1.6, 1.6], [-4.6, 5, 5], [-0.6, 5.6, 5.6], [5, 2.8, 2.8], [15, 0.2, 0.2]], (x) => (x < -1.4 ? 0xffffff : 0xffe88a), { n: 8 })));
    k.clay('wake', { at: PAN, group: 'drop', ink: false, shadow: false, res: 2 }, (c) => c.glow(5, () => { for (const [x, a, b] of [[0, 18, 62], [-4, 12, 34], [4, 14, 42]]) kite(c, [x - 0.9, a, 0], [x + 0.9, a, 0], [x - 0.2, b, 0], [x + 0.2, b, 0], 0xffe88a); }));
    for (let i = 0; i < SPARKS; i++) k.clay(`spark${i}`, { at: PAN, group: 'drop', ink: false, shadow: false, res: 2 }, (c) => c.glow(6, () => { const w = 1.5 + hash(i, 1); kite(c, [-w, 0, 0], [0, -w, 0], [0, w, 0], [w, 0, 0], i % 2 ? 0xffe88a : 0xffffff); }));
    for (const n of ['L', 'R']) k.clay(`light${n}`, { parent: `scales.pan${n}`, at: [0, -DROP - 0.4, 0], group: 'scales', shadow: false, res: 2.6 }, (c) => c.glow(6, () => c.plate([[-0.6, 4, 4], [1.6, 4.3, 4.3], [4.6, 2.6, 2.6], [7, 0.4, 0.4]], 0xfff0a8, { n: 8 })));
    const g = SIZE; k.clay('flash', { parent: 'grip', group: 'flash', ink: false, shadow: false, res: 3 }, (c) => c.glow(7, () => { for (const z of [1.1, -1.1]) { const bar = (y: number, h: number) => kite(c, [-2.8 * g, y - 1.6, z * g], [2.8 * g, y + 1.6, z * g], [2.8 * g, y + h + 1.6, z * g], [-2.8 * g, y + h - 1.6, z * g], 0xffffff); bar(-2, 13); bar(-9, 3); const q = z * g * 1.5; kite(c, [-11, 5, q], [0, 3.6, q], [0, 6.4, q], [11, 5, q], 0xffffff); } }));
    k.clay('star', { parent: 'grip', at: [0, (8 + BLADE) * SIZE - 5, 1.4], group: 'star', ink: false, shadow: false, res: 2.4 }, (c) => c.glow(7, () => c.prism(Array.from({ length: 8 }, (_, i): P2 => { const a = (i / 8) * 6.2832, r = i & 1 ? 1.4 : i % 4 ? 10 : 17; return [Math.cos(a) * r, Math.sin(a) * r]; }), 'z', 0, 0.6, 0xfffdf0)));
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // She sits like a statue. Only the eyes and the turn of her head take part: they follow the light down, and come back to you.
    const [eyes, nod] = keys(t, [[0, 0, 0], [0.07, 0, 0], [0.1, 1, 0.5], [HIT, 1, 0.6], [HIT + 0.04, 1, 1], [LEVEL, 1, 0.9], [LEVEL + 0.05, 0, 0], [1, 0, 0]]), shut = Math.abs(t - LEVEL - 0.025) < 0.016 || Math.abs(t - 0.93) < 0.01;
    r.turn('p.head', 5 * nod * (t < HIT ? -0.3 : 1), 12 * nod, 0); r.show('p.blink', shut); r.show('p.face', !shut); look(r, 'p', eyes > 0.5 ? 1 : 0, shut);
    // The drop swells under the edge of the veil, lets go, and falls into the pan on our left.
    const swell = ease((time - 0.05) / 0.05), fall = Math.max(0, time - 0.115) / (HIT - 0.115), down = 178 * (1 - Math.min(1, fall) ** 2);
    r.show('drop', time > 0.05 && time < HIT); r.move('drop', 0, down, 0); r.scale('drop', 0.15 + 1.05 * swell); r.show('wake', fall > 0.25 && fall < 1); r.move('wake', 0, down, 0);
    for (let i = 0; i < SPARKS; i++) { const u = (time - HIT) / (0.055 + 0.03 * hash(i, 3)), a = (i / (SPARKS - 1)) * 2 - 1, n = `spark${i}`; r.show(n, u > 0 && u < 1); r.move(n, a * (5 + 26 * u), (52 - 26 * a * a) * 4 * u * (1 - u) * (0.7 + 0.5 * hash(i, 4)) - 16 * u * u, 6); r.scale(n, 1.1 - 0.5 * u); }
    // The beam goes right down with it, swings back past the level, less each time, and stands.
    const u = (t - HIT - 0.012) / (LEVEL - HIT), fade = u > 0 && u < 1 ? (1 - u) ** 1.1 * Math.exp(-1.4 * u) : 0, turn = u * SWINGS * 6.2832;
    weigh(r, 'scales', t < HIT ? 0 : u <= 0 ? -20 : -31 * fade * Math.cos(turn), 17 * fade * Math.sin(turn - 0.5)); r.turn('hang', 0, 0, 5 * fade * Math.sin(turn + 0.4)); r.move('hang', 0, t >= HIT && u < 0.05 ? -2 : 0, 0);
    // While it swings, the light shares itself out between the two pans. When they are even it is gone, into the sword.
    const share = ease(u / 0.85), gone = ease((time - LEVEL - 0.03) / 0.03); for (const [n, q] of [['R', 1 - 0.4 * share], ['L', 0.6 * share]] as const) { r.show(`light${n}`, t >= HIT && gone < 1 && q > 0.12); r.scale(`light${n}`, q * (1 - gone) + 0.02); }
    // It goes up the blade, once, and stands for a moment on its point.
    const up = ease((time - RISE) / 0.1), on = time > RISE && time < RISE + 0.1; r.show('flash', on); r.move('flash', 0, 6 * SIZE + (BLADE - 14) * SIZE * up, 0);
    const spark = bump(time, RISE + 0.075, RISE + 0.23); r.show('star', spark > 0.02); r.scale('star', 0.3 + 0.7 * spark); r.turn('star', 0, 0, 40 * spark);
    r.lamp(0, on ? 0.8 : 0.9 * spark);
    // And the veil stirs with it.
    const n = Math.round((t - RISE - 0.02) * DRAWINGS), stir = n < 0 || n > 20 ? -1 : n < 2 || n > 18 ? 0 : 1 + (n % 6); r.show('veil.cloth', stir < 0); for (let i = 0; i < STIR.length; i++) r.show(`veil${i}`, stir === i);
    r.camera(4 * wave(time, 1), 2 * wave(time, 1, 0.25), 0);
  },
  audio: { root: 'A2', scale: 'dorian', space: 0.8, layers: [{ type: 'drone', gain: 0.34, tone: 0.4 }, { type: 'choir', gain: 0.14, tone: 0.3 }, { type: 'cloth', gain: 0.14, rate: 0.5 }], events: [{ type: 'coin', gain: 0.2, at: 0.18 }, { type: 'bell', gain: 0.27, at: 0.56 }, { type: 'swordRing', gain: 0.26, at: 0.694 }] },
});
