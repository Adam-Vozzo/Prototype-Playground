/**
 * Ten of Pentacles. The old man at the gate of everything he has made. One white dog lays its brow under his hand.
 * The child behind has the other by the tail, and tugs; the dog looks round and barks once; the child lets go, runs
 * behind his mother's skirt, peeps out, and comes back for the tail. Nobody but the dogs seems to see the old man.
 * Kept from Smith's card: the ten coins, the great dark arch with its arms, hanging and chequered border under the pale
 * lintel, the red house, the tall orange tower, the yellow wall and round trees, the couple, he in brown under blue
 * drapery, she in red with a wreath, the boy in blue, two greyhounds, the white head and the robe of grapes, leaves and squares.
 */
import { facet, type Clay, type V3 } from '../../engine/clay';
import { hash, mix, noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { dog, moveDog } from '../../models/beasts';
import { birds, cloud, flapBirds } from '../../models/nature';
import { look, offer, person, reach, SKIN, spot, strike, type Place, type Pose } from '../../models/people';
import { arc, kite } from '../../models/places';
import { leaf, roundTree, SHAPE, spot as grow, stem } from '../../models/plants';
import { pentacle } from '../../models/regalia';
import { castle } from '../../models/towns';

const LOOP = 12, DRAWINGS = 96, H = 366, LEAN = 3;
const NIGHT = 0x34284a, GOLD = 0xe9c04e, STRAW = 0xf4dc86, LEAF = 0x7dbb6c, DEEP = 0x4d8a5a, CRIMSON = 0xc23a34, WINE = 0x7c2438, INK = 0x241b33, BLUE = 0x63abc4, SKYBLUE = 0x8fcbdc;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mixV = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const at = (x: number, y: number, z: number) => onCard(x, y, z, H, LEAN);
const line = (p: readonly (readonly [number, number])[], x: number) => { let i = 0; while (i < p.length - 2 && x > p[i + 1][0]) i++; const [a, b] = [p[i], p[i + 1]]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };
/** One level court from the old man's seat to the wall behind the gate. */
const FLOOR = at(0, 2, 100)[1], stand = (x: number, z: number): V3 => [at(x, 50, z)[0], FLOOR, z];

// ---- cloth that hangs round a body: height on the card, how far it reaches left and right, how deep it is
type Rows = readonly (readonly [number, number, number, number])[];
interface Gown { z: number; pleats: number; rows: number; amp: number; seed: number; /** Where its upper edge runs, round the body. */ rise?: (a: number) => number; /** And its lower one. */ fall?: (a: number) => number }
const gown = (T: Rows, o: Gown) => {
  const top = T[0][0], foot = T[T.length - 1][0], cut = ([1, 2, 3] as const).map((i) => T.map((s) => [-s[0], s[i]] as const)), side = (y: number, i: 1 | 2 | 3) => line(cut[i - 1], -y);
  const deep = (y: number) => o.amp * (0.12 + 0.88 * ((top - y) / (top - foot)) ** 1.6);
  const surf = (a: number, y: number, off = 0): V3 => {
    const L = side(y, 1), Q = side(y, 2), i = ((((a + Math.PI) / (2 * Math.PI)) % 1) + 1) % 1 * o.pleats, j = Math.floor(i), k = (q: number) => (q % 2 ? 1 : -1) * (0.35 + 0.65 * hash(q % o.pleats, o.seed)), f = lerp(k(j), k(j + 1), i - j) * deep(y) + off, C = Math.cos(a);
    const p = at((L + Q) / 2 + Math.sin(a) * ((Q - L) / 2 + f), y, o.z + Math.sign(C) * Math.abs(C) ** 0.8 * (side(y, 3) + f));
    return [p[0], Math.max(p[1], FLOOR + 0.6), p[2]];
  };
  const turn = (u: number) => lerp(-Math.PI, Math.PI, u);
  return { surf, sheet: facet((u, v) => surf(turn(u), lerp(o.rise?.(turn(u)) ?? top, o.fall?.(turn(u)) ?? foot, v)), o.pleats, o.rows), pleat: (u: number) => Math.min(o.pleats - 1, Math.floor(u * o.pleats)),
    /** Just over the folds, at a spot of the card. */
    front: (x: number, y: number, off = 1): V3 => { const L = side(y, 1), Q = side(y, 2), S = Math.max(-0.97, Math.min(0.97, (x - (L + Q) / 2) / ((Q - L) / 2))); return at(x, y, o.z + Math.sqrt(1 - S * S) ** 0.8 * (side(y, 3) + deep(y) + off)); } };
};
type Cloth = (x: number, y: number, off?: number) => V3;
/** A stroke of the pen through points of the card, thin at both ends, laid on a cloth. */
const draw = (c: Clay, P: Cloth, pts: readonly (readonly [number, number])[], w: number, col: number, off = 0.8): void => {
  const n = pts.length - 1, q = (t: number) => w * Math.min(1, 0.25 + 5 * t, 0.25 + 5 * (1 - t));
  const S = (s: number, t: number) => { const u = t * n, i = Math.min(n - 1, Math.floor(u)), [a, b] = [pts[i], pts[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return P(lerp(a[0], b[0], u - i) + ((b[1] - a[1]) / d) * s * q(t), lerp(a[1], b[1], u - i) - ((b[0] - a[0]) / d) * s * q(t), off); };
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2), b = (i + 1) / (n * 2); kite(c, S(-1, a), S(1, a), S(-1, b), S(1, b), col); }
};
/** A printed patch, x0 y0 to x1 y1, cut small enough to follow the cloth. */
const patch = (c: Clay, P: Cloth, x0: number, y0: number, x1: number, y1: number, col: number, off = 0.7, n = 1, m = 1): void => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const X = (q: number) => lerp(x0, x1, q / n), Y = (q: number) => lerp(y0, y1, q / m); kite(c, P(X(i), Y(j), off), P(X(i + 1), Y(j), off), P(X(i), Y(j + 1), off), P(X(i + 1), Y(j + 1), off), col); } };
const dot = (c: Clay, P: Cloth, x: number, y: number, r: number, col: number, off = 1): void => { const q = (i: number) => P(x + Math.sin((i / 6) * 6.2832) * r, y + Math.cos((i / 6) * 6.2832) * r, off); kite(c, q(5), q(4), q(0), q(3), col); kite(c, q(0), q(3), q(1), q(2), col); };
const ring = (c: Clay, P: Cloth, x: number, y: number, r0: number, r1: number, n: number, col: number, off: number): void => { const q = (i: number, r: number) => P(x + Math.sin((i / n) * 6.2832) * r, y + Math.cos((i / n) * 6.2832) * r, off); for (let i = 0; i < n; i++) kite(c, q(i, r0), q(i + 1, r0), q(i, r1), q(i + 1, r1), col); };
/** Vine leaf of five points. */
const vine = (c: Clay, P: Cloth, x: number, y: number, s: number, turn: number, col = LEAF, off = 1): void => {
  const q = (a: number, r: number) => P(x + Math.sin(a + turn) * r * s, y + Math.cos(a + turn) * r * s, off), O = P(x, y, off);
  for (const [a, r] of [[0, 1], [1.15, 0.86], [-1.15, 0.86], [2.2, 0.68], [-2.2, 0.68]] as const) kite(c, O, q(a + 0.55, 0.46), q(a - 0.55, 0.46), q(a, r), col);
};
const bunch = (c: Clay, P: Cloth, x: number, y: number, s: number, turn = 0): void => { const C = Math.cos(turn), D = Math.sin(turn); for (const [a, b] of [[-1.5, 2], [0, 2.2], [1.5, 2], [-0.8, 0.8], [0.8, 0.7], [-0.1, -0.6], [2.2, 0.7], [0.5, -1.9]]) dot(c, P, x + (a * C - b * D) * s, y + (a * D + b * C) * s, s * 0.78, hash(x, a) > 0.5 ? 0x9a3048 : WINE, 1); };

const ROBE = gown([[142, -61, -35, 9], [134, -73, -28, 19], [124, -84, -21, 28], [114, -92, -14, 33], [102, -100, -4, 38], [90, -106, 9, 41], [80, -109, 20, 42], [70, -111, 28, 43], [58, -112.5, 33, 44], [46, -114, 37, 44], [27, -115, 44, 43], [10, -116, 48, 42], [1, -115, 50, 40]], { z: 64, pleats: 30, rows: 12, amp: 1.7, seed: 3 });
const CAPE = gown([[143, -60, -37, 9], [139.5, -70, -29, 19], [134, -78, -22, 30], [126, -85, -16, 37], [113, -91, -9, 42]], { z: 64, pleats: 40, rows: 5, amp: 0.9, seed: 6, fall: (a) => 113.5 + 5.5 * Math.abs(Math.cos(a * 5)) });
/** The drapery starts on his left shoulder, runs down across the bare back and round to the shoulder again. */
const DRAPE = gown([[186, 6, 22, 8], [178, -1, 31, 14], [166, -12, 38, 18], [150, -21, 42, 20], [128, -22, 44, 21], [110, -19, 45, 22], [90, -16, 47, 24], [70, -15, 49, 25], [48, -15, 50, 26]], { z: -78, pleats: 26, rows: 9, amp: 2.6, seed: 9, rise: (a) => line([[-3.15, 134], [-1.57, 172], [-0.7, 186], [-0.5, 182], [-0.2, 164], [0.02, 144], [0.4, 133], [0.98, 127], [1.57, 122], [3.15, 134]], a) });

// ---- who is there
const seat = (p: Pose, o: Place, face: V3): Place => { const q = spot(p, { ...o, at: [0, 0, 0] }, 'head', [0, 9, 1]); return { ...o, at: [face[0] - q[0], face[1] - q[1], face[2] - q[2]] }; };
/** The old man: `s` strokes from the dog's brow back between its ears, `turn` and `nod` his head. */
const elder = (s: number, turn: number, nod: number, breath: number): [Pose, Place] => {
  let p: Pose = { body: [22 + breath, 0, 0], head: [nod, turn, 0], legR: [-80, 0, -8], shinR: [80, 0, 0], legL: [-80, 0, 8], shinL: [80, 0, 0], armL: [-30, 0, 6], foreL: [-60, 0, 0] };
  const o = seat({ ...p, body: [22, 0, 0], head: [-14, 0, 0] }, { rot: [0, 92, 0], scale: 2.08, seated: true }, at(-46, 159, 62));
  p = offer(p, o, 'handR', at(lerp(27, 38, s), 86.5 + 1.6 * Math.sin(s * Math.PI) + 0.4 * breath, 103), { fingers: [0.96, lerp(-0.12, -0.4, s), 0.12], palm: [lerp(-0.12, -0.35, s), -0.8, -0.6], bend: [-0.2, -1, 0.5] });
  return [p, o];
};
const HUSBAND: Place = { at: stand(26, -78), rot: [0, 168, 0], scale: 1.62 };
const husband = (turn: number, nod: number, breath: number): Pose => ({ hips: [0, 0, 0], body: [3 + 0.6 * breath, 0, 0], head: [nod, turn, 0], armR: [4, 0, -7], foreR: [-62, 0, 24], armL: [-10, 0, 10], foreL: [-60, 0, 0] });
const WIFE: Place = { at: stand(61, -100), rot: [0, -22, 0], scale: 1.5, sex: 'woman' };
const wife = (turn: number, nod: number, tilt: number, down: number, breath: number): Pose => {
  let p: Pose = { hips: [0, 0, 0], body: [2 + 0.6 * breath, 3, -2 - 3 * down], head: [nod, turn, tilt], armR: [-24, 0, -10], foreR: [-86, 40, 0] };
  p = reach(p, WIFE, 'handL', mixV(at(66, 134, -72), at(88, 124, -112), down), { grip: [0.4, -0.3, 0.8], bend: [1, -0.6, -0.3] });
  return p;
};
const BOY: Place = { at: stand(95.5, -64), rot: [0, -38, 0], scale: 0.69, age: 'child' }, TAIL = at(85, 78, -46);
/** The boy: `hold` has his hand on the tail, `tug` leans back on it, `up` throws his hands up, `run` counts his steps, `low` squats. */
const DOWN = (low: number) => 0.69 * (57 - 29 * Math.cos(1.48 * low) - 28 * Math.cos(0.7 * low));
const boy = (hold: number, tug: number, up: number, run: number, turn: number, nod: number, low = 0): Pose => {
  const S = Math.sin(run * Math.PI), step = run % 1 ? 1 : 0; let p: Pose = { body: [4 - 16 * tug + 5 * step, 0, 0], head: [nod, turn, 0], legR: [-14 * tug - 26 * S, 0, -4], shinR: [16 * tug + 26 * step, 0, 0], legL: [-10 * tug + 26 * S, 0, 4], shinL: [10 * tug + 26 * step, 0, 0], armL: [-20 - 50 * up, 0, 14 + 20 * up], foreL: [-30 - 40 * up, 0, 0], armR: [-20 - 60 * up, 0, -14 - 20 * up], foreR: [-30 - 50 * up, 0, 0] };
  if (low > 0) p = { body: [16 * low, 0, 6 * low], head: [nod - 12 * low, turn, 0], legL: [-85 * low, 0, 9 * low], shinL: [125 * low, 0, 0], footL: [-40 * low, 0, 0], legR: [-85 * low, 0, -9 * low], shinR: [125 * low, 0, 0], footR: [-40 * low, 0, 0], armL: [-60 * low, 0, 10], foreL: [-60, 0, 0], armR: [-60 * low, 0, -10], foreR: [-60, 0, 0] };
  if (hold > 0) { const q = reach(p, BOY, 'handR', [TAIL[0] + 5 * tug, TAIL[1] + 2 * tug, TAIL[2]], { bend: [0.3, -1, 0.3] }); p = { ...p, armR: mixV(p.armR as V3, q.armR as V3, hold), foreR: mixV(p.foreR as V3, q.foreR as V3, hold), handR: mixV((p.handR ?? [0, 0, 0]) as V3, (q.handR ?? [0, 0, 0]) as V3, hold) }; }
  return p;
};
const [REST_E, AT_E] = elder(0, 0, -14, 0), REST_H = husband(-22, 10, 0), REST_W = wife(-20, 4, -9, 0, 0), REST_B = boy(1, 0, 0, 0, 0, 6);
const BARK = 0.25;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(LEAN);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xe8f0e4], [0.02, 0xb4dfe6], [0.18, 0x86cbe0], [0.5, 0x62b2d4], [1, 0x4a8fbc]] });
    k.light({ dir: [-0.42, 0.74, 0.68], tones: 'day', ink: 0.55, area: { r: 250, at: [0, 130, -20] }, fog: { color: 0xc4e2e2, near: 1100, far: 2800, max: 0.3 } });
    k.world({ eye: [0, 200, 560], at: [0, 176, 0], fit: [240, 345], yaw: 32, pitch: [-7, 26] });

    // ---- a court paved in long straw-coloured flags, and the garden beyond the wall
const flag = (x: number, z: number): number => {
      const q = z / 47 + 0.09 * noise(x / 70, 2) + 0.03 * noise(x / 13, 7), r = Math.floor(q), o = x / (50 + 12 * hash(r, 9)) + hash(r, 3) + 0.05 * noise(z / 17, r), n = Math.floor(o), near = clamp((z + 330) / 420), e = Math.min(q - r, r + 1 - q) * 47, f = Math.min(o - n, n + 1 - o) * 56, col = [0xe4ca78, 0xdfc26e, 0xe8d084, 0xe0c676][Math.floor(hash(r, n, 4) * 4)];
      return Math.min(e, f) < 0.55 + 0.5 * noise(x / 19, z / 19) ? mix(col, 0xa8874c, 0.2 + 0.6 * near) : col;
    };
    k.land({ rect: [-620, -350, 620, 330], cell: 20, texel: 1, height: () => FLOOR, color: flag });
    k.land({ rect: [-1500, -900, 1500, -352], cell: 16, texel: 1.8, shade: 0.8, height: (x, z) => at(0, 160, Math.max(z, -430))[1] + 16 * noise(x / 160, 4) - 70 * clamp((z + 420) / 60) - Math.max(0, -520 - z) * 0.4, color: (x, z) => (noise(x / 90, z / 40) > 0.55 ? 0x9cbb6c : 0x7ca45c) });
    const WALL = 0xe0c878, WALLTOP = 0xf3e2a4, SLIT = 0x6a4a34, back = -340;
    k.clay('wall', { group: 'wall', res: 0.7 }, (c) => {
      const T = at(0, 183, back)[1];
      for (let i = -11; i < 11; i++) { const X = i * 52; kite(c, [X, FLOOR - 2, back], [X + 52, FLOOR - 2, back], [X, T, back], [X + 52, T, back], WALL); kite(c, [X, T, back], [X + 52, T, back], [X, T, back - 14], [X + 52, T, back - 14], WALLTOP); for (const q of [6, 32]) c.box(X + q + 8, T + 4.5, back - 5, 15, 10, 9, 0, (_x, y) => (y > T + 8.4 ? WALLTOP : WALL)); }
      for (let i = 0; i < 46; i++) { const x = (hash(i, 1) - 0.5) * 900, y = lerp(FLOOR + 24, T - 14, hash(i, 2)); for (let j = 0; j < 1 + Math.floor(hash(i, 5) * 3); j++) kite(c, [x + j * 9, y - j * 4, back + 0.6], [x + j * 9 + 3, y - j * 4, back + 0.6], [x + j * 9, y - j * 4 + 7, back + 0.6], [x + j * 9 + 3, y - j * 4 + 7, back + 0.6], i % 3 ? SLIT : 0xc9a95c); }
    });
    castle(k, 'house', 'pentacles-10', { at: at(23, 163, -430), scale: 1.4, ink: 'soft' });
    ([[74, 34, 24, 2], [88, 42, 27, 3], [104, 50, 32, 4], [-52, 40, 30, 5], [-88, 46, 32, 6], [-124, 40, 30, 7], [140, 46, 34, 8], [178, 40, 30, 9]] as const).forEach(([X, h, w, seed], i) => { roundTree(k, `tree${i}`, { at: at(X, 176, -392 + (i % 2) * 10), h: h * 1.7, w: w * 1.55, trunk: 0.2, seed, far: true, greens: [0x8cc07a, 0x5f9c62, 0x417a55, 0x2c4c46], wind: 0.5 }); });

    // ---- the gate
    const Z = -150, D = -34, G = (x: number, y: number, z = 0): V3 => at(x, y, Z + z), STONE = 0x7a6d80, LIGHT = 0xb3a6ae, LINE = 0x473b52, DARK = 0x2c2438;
    const [cx, rx, y0, ry] = [88, 127.5, 221, 89], curve = arc(cx, y0, rx, ry, 180, 0, 26), over = (x: number) => (Math.abs(x - cx) < rx ? y0 + ry * Math.sqrt(1 - ((x - cx) / rx) ** 2) : 60), low = 55, eaves = 334;
    const flat = (c: Clay, x0: number, x1: number, Y0: number, Y1: number, z: number, col: number) => kite(c, G(x0, Y0, z), G(x1, Y0, z), G(x0, Y1, z), G(x1, Y1, z), col);
    k.clay('gate', { group: 'gate', res: 0.8, shadow: false }, (c) => {
      for (const [a, b] of [[-420, -200], [-200, cx - rx], [cx + rx, 380], [380, 560]]) flat(c, a, b, low, eaves, 0, STONE);
      for (const x of [cx - rx, cx + rx]) kite(c, G(x, low), G(x, low, D), G(x, y0), G(x, y0, D), LINE);
      for (let i = 0; i < curve.length - 1; i++) { const [a, b] = [curve[i], curve[i + 1]]; kite(c, G(a[0], a[1]), G(b[0], b[1]), G(a[0], eaves), G(b[0], eaves), STONE); kite(c, G(a[0], a[1], D), G(b[0], b[1], D), G(a[0], a[1]), G(b[0], b[1]), LINE); kite(c, G(b[0], b[1], D), G(a[0], a[1], D), G(b[0], eaves, D), G(a[0], eaves, D), STONE); }
      // Long upright strokes close under the lintel, thinning out below: Smith's shadow on the wall.
      for (let i = 0; i < 170; i++) { const x = -424 + i * 4.8 + hash(i, 1) * 2, lo = over(x) + 15, len = (16 + 84 * hash(i, 2)) * (i % 3 ? 0.6 : 1); if (eaves - lo > 10 && !(x > -64 && x < -30)) flat(c, x, x + 0.9, Math.max(lo, eaves - len), eaves, 0.4, LINE); }
      // The lintel, a paler band under it, and the battlements over all.
      for (const [a, b] of [[-420, -90], [-90, 240], [240, 560]]) { flat(c, a, b, eaves, eaves + 5, 5, 0xe6dedb); flat(c, a, b, eaves + 5, eaves + 40, 7, 0xc3b7ba); kite(c, G(a, eaves, 0), G(b, eaves, 0), G(a, eaves, 5), G(b, eaves, 5), LINE); kite(c, G(a, eaves + 40, 7), G(b, eaves + 40, 7), G(a, eaves + 40, D - 6), G(b, eaves + 40, D - 6), 0xe6dedb); kite(c, G(b, eaves, D - 6), G(a, eaves, D - 6), G(b, eaves + 40, D - 6), G(a, eaves + 40, D - 6), 0xa3969e); }
      flat(c, -420, 560, eaves + 5, eaves + 5.9, 7.4, LINE); for (const [a, b] of [[-420, -90], [-90, 240], [240, 560]]) flat(c, a, b, eaves - 3.4, eaves, 0.8, LINE); for (let i = -6; i < 9; i++) flat(c, i * 62 + 26, i * 62 + 26.8, eaves + 6, eaves + 40, 7.4, 0x9d8f9a);
      const yT = G(0, eaves + 40, 0)[1]; for (let i = -13; i <= 17; i++) { const x = G(i * 32, eaves + 40, 0)[0]; c.box(x, yT + 10, Z - 6, 24, 22, 14, 0, (_x, y) => (y > yT + 19.4 ? 0xe6dedb : 0xc3b7ba)); }
    });
    k.clay('voussoirs', { group: 'gate', res: 1.2, shadow: false }, (c) => {
      const out = (i: number, r: number, z: number): V3 => { const a = ((180 - i) * Math.PI) / 180, nx = Math.cos(a) / rx, ny = Math.sin(a) / ry, n = Math.hypot(nx, ny); return G(cx + Math.cos(a) * rx + (nx / n) * r, y0 + Math.sin(a) * ry + (ny / n) * r, z); };
      for (let i = 0; i < 180; i += 5) kite(c, out(i, -0.4, 2), out(i + 5, -0.4, 2), out(i, 11, 2), out(i + 5, 11, 2), (i / 5) % 7 === 3 ? 0xa3969f : LIGHT);
      for (let i = 0; i <= 180; i += 2.5) kite(c, out(i - 0.22, 0.4, 2.5), out(i + 0.22, 0.4, 2.5), out(i - 0.22, 10.4, 2.5), out(i + 0.22, 10.4, 2.5), LINE);
      for (const x of [cx - rx - 17.5, cx + rx + 17.5]) { const p = G(x, 215); c.box(p[0], p[1] + 4, Z + 2, 46, 8, 12, 0, (_x, y) => (y > p[1] + 6 ? 0xd2c7cc : LIGHT)); }
    });
    // The arms over the pier, and under them the panel with its two red windows.
    const arms = (c: Clay) => {
      flat(c, -64, -29, 297, 313.5, 1.2, DARK); for (const x of [-57.4, -46.6, -36]) flat(c, x - 3, x + 3, 299.6, 311.4, 1.8, 0xb8262e);
      flat(c, -60, -34, 268, 296, 1.2, DARK); kite(c, G(-60, 268, 1.2), G(-34, 268, 1.2), G(-47, 254, 1.2), G(-47, 254, 1.2), DARK);
      flat(c, -54, -40, 267, 289, 1.8, LIGHT); for (const x of [-52, -47, -42]) flat(c, x - 1.6, x + 1.6, 289, 293, 1.8, LIGHT); flat(c, -50, -44, 293, 298, 1.9, 0xd2c7cc); flat(c, -49, -45, 267, 274, 2.4, DARK); for (const x of [-50.6, -43.4]) flat(c, x - 0.9, x + 0.9, 279, 283, 2.4, DARK);
      for (const i of [0, 1, 2]) kite(c, G(-56 + i * 6, 262, 1.8), G(-50 + i * 6, 262, 1.8), G(-53 + i * 6, 265.4, 1.8), G(-53 + i * 6, 265.4, 1.8), SKYBLUE);
      flat(c, -73, -42, 62, 214, 1.2, DARK); for (let i = 0; i < 5; i++) flat(c, -70 + i * 6, -69 + i * 6, 66, 104, 1.8, LINE); for (const x of [-65.4, -52]) flat(c, x - 3.4, x + 3.4, 201, 212, 1.8, 0xb8262e); for (const x of [-71, -58.8, -45]) flat(c, x - 0.7, x + 0.7, 199, 213, 1.8, LINE);
      for (const [x, h] of [[-66, 22], [-57, 30], [-48, 18]]) kite(c, G(x - 6, 142, 1.8), G(x + 6, 142, 1.8), G(x, 142 + h, 1.8), G(x, 142 + h, 1.8), STONE); for (let i = 0; i < 5; i++) flat(c, -71 + i, -44 - i, 136 - i * 5, 137.4 - i * 5, 1.8, STONE);
    };
    // Under the windows a pair of scales, hung above the old man's head.
    k.clay('scales', { group: 'arms', res: 1.8, shade: 0.6, ink: 'soft', shadow: false }, (c) => {
      const S = (x0: number, y0: number, x1: number, y1: number, w: number, col = 0xd2c7cc) => { const l = Math.hypot(x1 - x0, y1 - y0), a = ((y1 - y0) / l) * w, b = ((x0 - x1) / l) * w; kite(c, G(x0 - a, y0 - b, 2.4), G(x0 + a, y0 + b, 2.4), G(x1 - a, y1 - b, 2.4), G(x1 + a, y1 + b, 2.4), col); };
      S(-57.5, 201, -57.5, 194.4, 0.8); S(-69, 198.6, -46, 198.6, 0.8);
      for (const x of [-66.6, -48.4]) { S(x, 198.4, x - 4.4, 189, 0.5); S(x, 198.4, x + 4.4, 189, 0.5); kite(c, G(x - 3.2, 185.2, 2.4), G(x + 3.2, 185.2, 2.4), G(x - 5.6, 189.6, 2.4), G(x + 5.6, 189.6, 2.4), SKYBLUE); }
    });
    // The hanging down its edge: a blue sea, a white tower on its rock, a chequered border.
    const hanging = (c: Clay) => {
      const T: Cloth = (x, y, off = 0) => G(x, y, 3 + 2.4 * Math.sin((x + 105) * 0.21) * clamp((326 - y) / 60) + off);
      for (let i = 0; i < 6; i++) patch(c, T, -128 + i * 7.4, 88, -120.6 + i * 7.4, 320, i % 2 ? 0x76b4c8 : BLUE, 0, 1, 4);
      for (let i = 0; i < 24; i++) for (const q of [0, 1]) for (const x of [-83.6, -135.2]) patch(c, T, x + q * 3.8, 326 - (i + 1) * 10, x + 3.8 + q * 3.8, 326 - i * 10, (i + q) % 2 ? INK : 0xd2c7cc, 0.6);
      for (let i = 0; i < 12; i++) for (const q of [0, 1]) patch(c, T, -127.6 + i * 3.67, 318 + q * 4, -123.9 + i * 3.67, 322 + q * 4, (i + q) % 2 ? INK : 0xd2c7cc, 0.7);
      for (let i = 0; i < 26; i++) { const x = -124 + (i % 3) * 13 + 4 * hash(i, 1), y = 310 - i * 7.2, s = hash(i, 2) > 0.5 ? 1 : -1; draw(c, T, [[x, y], [x + 3, y + 2.4 * s], [x + 6, y], [x + 9, y + 2.4 * s], [x + 12, y]], 0.55, i % 4 === 1 ? 0xe4f0ee : 0x2f5f7c, 0.7); }
      for (let i = 0; i < 4; i++) { const w = (q: number) => 18 - 11.5 * (q / 4), y = (q: number) => lerp(100, 174, q / 4), m = -106; for (const e of [-1, 0]) kite(c, T(m + e * w(i), y(i), 1), T(m + (e + 1) * w(i), y(i), 1), T(m + e * w(i + 1), y(i + 1), 1), T(m + (e + 1) * w(i + 1), y(i + 1), 1), e ? 0x7d7088 : 0x5f536e); } patch(c, T, -112, 168, -101, 204, 0xe4dcd8, 1.4, 2, 2); kite(c, T(-114, 204, 1), T(-99, 204, 1), T(-106.5, 216, 1), T(-106.5, 216, 1), 0xc23a34); patch(c, T, -108, 188, -105, 195, INK, 1.4);
    };
    k.clay('arms', { group: 'arms', res: 1.2, ink: 'soft', shadow: false }, arms); k.copy('arms2', 'arms', { at: [G(290.5, 200)[0], 0, 0], group: 'arms2', ink: 'soft', shadow: false });
    k.clay('hanging', { group: 'hanging', res: 1.2, ink: 'soft', shadow: false }, hanging); k.copy('hanging2', 'hanging', { at: [G(400, 200)[0], 0, 0], group: 'hanging2', ink: 'soft', shadow: false }); k.copy('hanging3', 'hanging', { at: [G(-160, 200)[0], 0, 0], group: 'hanging3', ink: 'soft', shadow: false });
// Doves on the battlements.
    for (const [i, [x, up, way]] of ([[-6, 1, 0], [24.6, 1, 180], [64, 1, 200]] as const).entries()) k.clay(`dove${i}`, { at: [G(x, 300)[0], G(0, eaves + 40, 0)[1] + (up ? 21 : 0.2), Z - 4], rot: [0, way, 0], scale: 1.25, group: `dove${i}`, res: 2, soft: 0.7 }, (c) => {
      c.ball(0, 5.2, 0, [5, 3.4, 3.2], 0xf3eee8); c.limb([3, 6.4, 0], [5.4, 10, 0], 2, 1.7, 0xf3eee8); c.ball(5.8, 10.6, 0, [2, 1.8, 1.7], 0xf3eee8); c.limb([7.2, 10.4, 0], [9, 9.8, 0], 0.7, 0.2, 0xd98a4a);
      c.limb([-3, 5.4, 0], [-10.4, 3.4, 0], 2, 1, 0xd8d0da); for (const e of [1, -1]) { c.limb([1.4, 5.8, 2.6 * e], [-7, 4.4, 1.6 * e], 2, 0.7, 0xdfd8de); c.limb([0.6, 2.4, e], [0.8, 0, e], 0.5, 0.5, 0xd98a4a); c.ball(6.8, 10.9, 1.5 * e, 0.5, INK); }
    });

    // ---- the coins
    ([[-77.3, 288, -100], [0.2, 311, -100], [81.5, 288, -100], [-77.3, 242, -100], [0.2, 225, -100], [81.5, 238, -100], [-77.3, 136.5, 112], [81.5, 137, -34], [0.2, 96, 128], [0.7, 36, 126]] as const).forEach(([X, Y, z], i) => { const p = at(X, Y, z), s = (760 - z) / 860; if (i) k.copy(`c${i}`, 'c0', { at: p, rot: [0, 0, ((i * 31) % 13) - 6], scale: s, group: `c${i}`, shadow: i === 3 }); else pentacle(k, 'c0', { at: p, r: 23.2, group: 'c0' }); });

    // ---- the couple
    person(k, 'h', REST_H, { ...HUSBAND, age: 'young', skin: SKIN.tan, face: { mood: 'calm' }, hair: { style: 'short', color: 0x4a2a24 }, top: { color: 0x8a5638, sleeves: 'tight', neck: 'round', trim: 0xd8b878, cuff: 0xd8b878 }, skirt: { color: 0x8a5638, len: 24 }, legs: { shoe: 'none' }, hands: { L: 'fist', R: 'open' } });
// The folds of his tunic, hanging from the shoulders.
    k.clay('folds', { parent: 'h.body', group: 'h', res: 2.2 }, (c) => { for (const [x, a, x1, b] of [[7.4, 26, 5.6, 12], [3.6, 23, 3, 5], [-1.4, 25, -0.6, 9], [-5.6, 27, -3.6, 13], [-8.4, 21, -7, 8]] as const) c.tube([[x, a, -7.5], [lerp(x, x1, 0.5) + 0.5, lerp(a, b, 0.5), -8.3], [x1, b, -8]], [0.2, 0.5, 0.15], 0x542f26); });
    k.clay('drape', { group: 'h.drape', res: 1, turn: 0.25 }, (c) => {
      c.sheet(DRAPE.sheet, 1.3, (u, _v, s) => (s > 0 ? 0x35607a : hash(DRAPE.pleat(u), 5) < 0.3 ? 0x4f95b2 : BLUE));
      for (let i = 0; i < 26; i++) { const row = i % 9, x = -17 + Math.floor(i / 9) * 9 + 2 * hash(i, 3), y = 168 - row * 11 - 5 * hash(i, 4); if (y > line([[-20, 172], [6, 172], [10, 136], [24, 118], [40, 108]], x + 4)) continue; draw(c, DRAPE.front, [[x, y], [x + 3.4, y - 2], [x + 7, y - 2.4]], 0.6, 0x28465e); }
      for (const p of [[[-12, 160], [-14, 130], [-10, 104]], [[-2, 176], [-4, 150], [2, 128], [14, 112], [28, 102]], [[4, 176], [3, 154], [8, 134], [20, 122], [36, 115]]] as const) draw(c, DRAPE.front, p, 0.9, 0x28465e);
    });
    k.clay('hem', { group: 'h.drape', res: 1.6, soft: 0.5 }, (c) => c.tube(Array.from({ length: 19 }, (_, i) => { const a = lerp(-0.72, 5.56, i / 18), w = a > Math.PI ? a - 2 * Math.PI : a; return DRAPE.surf(w, line([[-3.15, 134], [-1.57, 172], [-0.7, 186], [-0.5, 182], [-0.2, 164], [0.02, 144], [0.4, 133], [0.98, 127], [1.57, 122], [3.15, 134]], w), 0.6); }), Array.from({ length: 19 }, () => 2.2), (x, y, z) => (Math.floor((x + y * 0.8 + z * 0.4) / 4 + 90) % 2 ? 0x8ccbdc : 0x4f95b2)));
    person(k, 'w', REST_W, { ...WIFE, age: 'young', skin: SKIN.fair, face: { mood: 'calm', gaze: true, brow: 0x5a2a20 }, hair: { style: 'curls', color: 0x9a4428 }, top: { color: 0xc4322e, sleeves: 'wide', drop: 0.35, lining: WINE, neck: 'round', trim: 0x8a2030 }, skirt: { color: 0xc4322e, len: 60, pleats: 11, trim: WINE }, legs: { shoe: 'none' }, hands: { L: 'open', R: 'open' }, apart: ['L'] });
    k.clay('wreath', { parent: 'w.skull', group: 'w.hair', res: 2.6 }, (c) => { for (let i = 0; i < 15; i++) { const a = (i / 15) * 6.2832, x = Math.sin(a) * 8, z = Math.cos(a) * 8.4 - 1.4; if (i % 3 === 1) c.ball(x, 14.8, z, 1.7, 0xe25a48); else leaf(c, grow([x * 0.94, 13.6, z], [Math.sin(a + 0.9), 0.7, Math.cos(a + 0.9)], [x, 0, z]), SHAPE.slim, 5.4, i % 2 ? 0x8fbf6a : DEEP, { fold: 0 }); } });

    // ---- the boy
    person(k, 'b', REST_B, { ...BOY, skin: 0xeeb088, face: { mood: 'glad', gaze: true }, hair: { style: 'curls', color: 0x5a3024 }, top: { color: BLUE, sleeves: 'rolled', neck: 'round', trim: STRAW }, skirt: { color: BLUE, len: 25, trim: 0x2f6f90 }, legs: { shoe: 'shoe', shoeColor: STRAW, sole: 0x9a7440 }, hands: { L: 'open', R: 'fist' }, apart: ['R'] });

    // ---- the dogs
    dog(k, 'd', { pose: 'stand', at: stand(60, -46), rot: [0, 180, 0], scale: 1.08, coat: 0xf0ecea, mark: 0xcfc6cc });
    dog(k, 's', { pose: 'sit', at: stand(58, 107), rot: [0, 180, 0], scale: 1.04, coat: 0xf0ecea, mark: 0xcfc6cc });

    // ---- the old man
    person(k, 'e', REST_E, { ...AT_E, age: 'old', skin: SKIN.fair, face: { mood: 'calm', gaze: true, brow: 0xe8e2de }, hair: { style: 'none', color: 0xf4f0ec }, beard: { style: 'point', color: 0xf4f0ec }, top: { color: NIGHT, sleeves: 'wide', drop: 0.55, lining: CRIMSON, trim: CRIMSON, sleevePaint: (u: number, v: number) => (v > 0.9 ? CRIMSON : (Math.floor(u * 14) + Math.floor(v * 6)) % 2 ? LEAF : NIGHT) }, legs: { shoe: 'none' }, hands: { L: 'fist', R: 'open' }, apart: ['R'] });
    k.clay('curls', { parent: 'e.skull', group: 'e.hair', res: 2.6, soft: 0.5 }, (c) => {
      c.ball(0, 10.4, -2.6, [6.8, 8.4, 7], 0xe4dee2); c.cut(() => c.shape([-9, -4, 1.4, 9, 13.4, 14], (_x, y, z) => Math.max(y - 13, 1.8 - z), 0xe4dee2));
      for (let i = 0; i < 46; i++) { const q = (i + 0.5) / 46, y = 18.4 - 18 * q, a = lerp(y > 13 ? 0.5 : 1.42, y > 13 ? 5.78 : 4.86, (i * 0.618) % 1), r = 7.4 * Math.sqrt(Math.max(0.05, 1 - ((y - 9.6) / 10.4) ** 2)), x = Math.sin(a) * r, z = Math.cos(a) * r - 2.6; c.limb([x, y, z], [x * 1.16, y - 3, z - 1], 1.7, 0.7, i % 4 ? 0xf6f2ee : 0xd6cfda); }
    });
    k.clay('cuff', { parent: 'e.foreR', group: 'e.cuff', res: 2 }, (c) => { c.plate([[-17.4, 3.5, 3.7], [-8, 4.4, 4.6]], CRIMSON, { n: 10 }); c.plate([[-18.2, 3.8, 4], [-17, 3.8, 4]], GOLD, { n: 10 }); });
    const P = ROBE.front;
    k.clay('robe', { group: 'e.robe', res: 1, turn: 0.25 }, (c) => {
      c.sheet(ROBE.sheet, 1.4, (u, _v, s) => (s > 0 ? WINE : hash(ROBE.pleat(u), 5) < 0.3 ? 0x2a2040 : NIGHT));
      for (const p of [[[-28, 112], [-32, 92], [-30, 72], [-36, 52]], [[-20, 104], [-4, 92], [12, 82]], [[-94, 104], [-98, 78], [-96, 50]], [[8, 78], [10, 50], [6, 14]]] as const) draw(c, P, p, 1, INK, 0.5);
    });
    k.clay('print', { group: 'e.robe', res: 1.2, shadow: false }, (c) => {
      // The arms of his house on the back: red crest with three rings, two striped wings, a green field, a ring with a tower in it.
      const m = (e: number) => -63 + e;
      for (let j = 0; j < 7; j++) for (let i = 0; i < 10; i++) { const y = 49 + j * 6, w = 26 * Math.sqrt(Math.max(0, 1 - ((90 - y) / 47) ** 2)), x = -30 + i * 6 + (j % 2) * 3; if (x < -w || x + 6 > w) continue; kite(c, P(m(x + 3), y - 3, 0.8), P(m(x + 6), y + 3, 0.8), P(m(x), y + 3, 0.8), P(m(x + 3), y + 9, 0.8), (i + j) % 3 ? GOLD : STRAW); }
      for (const e of [-1, 1]) { const q = (i: number, r: number) => { const y = lerp(93, 45, i / 7); return P(m(e * (28 * Math.sqrt(Math.max(0, 1 - ((93 - y) / 48) ** 2)) + r)), y - r * 0.6 * (i / 7), 1.2); }; for (let i = 0; i < 7; i++) kite(c, q(i, 0), q(i + 1, 0), q(i, 2.6), q(i + 1, 2.6), CRIMSON); for (let i = 0; i < 7; i++) kite(c, P(m(e * 15), 96 + i * 3.2, 1.6), P(m(e * (28 - i * 0.8)), 98 + i * 3.4, 1.6), P(m(e * 15), 99.2 + i * 3.2, 1.6), P(m(e * (28 - i * 0.8)), 101.4 + i * 3.4, 1.6), i % 2 ? INK : WINE); vine(c, P, m(e * 9), 87, 7.6, e * 0.9, LEAF, 1.6); }
      // A crown over it, five points, a pearl on each.
      patch(c, P, m(-13), 92.4, m(13), 96.6, CRIMSON, 1.4, 4, 1); for (let i = 0; i < 5; i++) { const x = -10.4 + i * 5.2, h = i === 2 ? 10.4 : i % 2 ? 7.4 : 9; kite(c, P(m(x - 2.6), 96.6, 1.6), P(m(x + 2.6), 96.6, 1.6), P(m(x - 0.5), 96.6 + h, 1.6), P(m(x + 0.5), 96.6 + h, 1.6), GOLD); dot(c, P, m(x), 97.4 + h, 1.5, STRAW, 1.9); }
      ring(c, P, -63, 66, 0.1, 12.4, 12, INK, 1.7); ring(c, P, -63, 66, 12, 14.6, 12, CRIMSON, 1.9); patch(c, P, -67, 57, -59, 70.6, 0xe4dcd8, 2.3, 1, 2); for (const x of [-66, -63, -60]) patch(c, P, x - 1, 70.6, x + 1, 73.4, 0xe4dcd8, 2.3); patch(c, P, -64.4, 57, -61.6, 62, INK, 2.7);
      // Straw spotted strips, green squares, squares of gold, red plaid, pomegranates, a crescent.
      patch(c, P, -105, 60, -93, 104, GOLD, 0.6, 2, 5); for (let i = 0; i < 18; i++) patch(c, P, -104 + (i % 3) * 4 + (i % 2), 62 + Math.floor(i / 3) * 7, -102.4 + (i % 3) * 4 + (i % 2), 65 + Math.floor(i / 3) * 7, i % 5 === 1 ? CRIMSON : INK, 1.1);
      for (let i = 0; i < 24; i++) { const x = -34 + (i % 4) * 5.4 + Math.floor(i / 4) * 1.4, y = 112 - Math.floor(i / 4) * 5.6; patch(c, P, x, y - 3.6, x + 3.8, y, hash(i, 1) > 0.74 ? SKYBLUE : hash(i, 1) > 0.2 ? LEAF : DEEP, 0.7); }
      for (let i = 0; i < 30; i++) { const a = i % 5, b = Math.floor(i / 5), x = 11.6 + a * 5 + b * 0.9, y = 68 - b * 6; if (x > line([[30, 41], [70, 28]], y) - 1) continue; patch(c, P, x, y - 4.6, x + 4, y, b < 2 && a > 0 && a < 4 ? CRIMSON : (a + b) % 4 === 2 ? STRAW : GOLD, 0.8); if ((a * 3 + b) % 4 === 1) { patch(c, P, x + 1.6, y - 4, x + 2.4, y - 0.6, INK, 1.2); patch(c, P, x + 0.5, y - 2.7, x + 3.5, y - 1.9, INK, 1.2); } }
      for (const [x, y, r] of [[25, 28.6, 4], [36.6, 29.4, 3.4], [30.6, 21, 3.8]]) { dot(c, P, x, y, r + 1.1, INK, 1); dot(c, P, x, y, r, CRIMSON, 1.4); dot(c, P, x - 0.8, y + 0.8, r * 0.36, STRAW, 1.8); }
      for (let i = 0; i < 7; i++) { const a = 2.3 - i * 0.42, q = (r: number, n: number) => P(20 + Math.cos(a - n * 0.42) * r, 6 + Math.sin(a - n * 0.42) * r, 0.9), w = (n: number) => 9 + 4.6 * Math.sin(((i + n) / 7) * Math.PI); kite(c, q(9, 0), q(9, 1), q(w(0), 0), q(w(1), 1), STRAW); } for (let i = 0; i < 9; i++) dot(c, P, 34 + (i % 3) * 4.4, 5 + Math.floor(i / 3) * 4.6, 1.4, i % 2 ? GOLD : STRAW, 0.9);
      for (let i = 0; i < 16; i++) dot(c, P, -27 + (i % 8) * 5.6, 82 - Math.floor(i / 8) * 21 + 5 * hash(i, 3) - (i % 8) * 0.8, 1.2 + 0.7 * hash(i, 4), i % 3 ? GOLD : STRAW, 0.8);
      // Vine round the foot of it all.
      for (const p of [[[-114, 44], [-92, 47], [-70, 42], [-48, 47], [-24, 45]], [[-110, 24], [-84, 28], [-58, 22], [-30, 26], [-10, 18]]] as const) draw(c, P, p, 1, DEEP, 0.7);
      for (const [x, y, s, a] of [[-78, 31, 13, 0.3], [-42, 40, 11, -0.6], [-34, 23, 12, 0.9], [-101, 13, 9, 0.2], [-60, 11, 8.6, -0.4], [-10, 70, 9, 0.8], [6, 76, 8, -0.7], [-24, 77, 8, 2.4], [-4, 54, 9, 1.8], [-18, 58, 8, -1], [-105, 46, 8, 1], [-80, 10, 7, 2.6], [-16, 8, 8, -0.2], [2, 8, 7.4, 0.6]] as const) { vine(c, P, x, y, s, a, hash(x, y) > 0.3 ? LEAF : 0xa4cf74, 1.1); draw(c, P, [[x - Math.sin(a) * s * 0.4, y - Math.cos(a) * s * 0.4], [x + Math.sin(a) * s * 0.66, y + Math.cos(a) * s * 0.66]], 0.4, DEEP, 1.6); }
      for (const [x, y, s, a] of [[-97, 34, 3, 0.2], [-60, 34, 3.2, -0.2], [-88, 20, 2.8, 0.1], [-47, 16, 3, 0.3], [-24, 34, 2.8, 0], [-25, 9, 2.8, -0.3], [-70, 17, 2.6, 0.2], [14, 18, 2.4, 0.2]] as const) bunch(c, P, x, y, s, a);
    });
    // The vine runs on round his side, over the knees and to the back.
    k.clay('side', { group: 'e.robe', res: 1.2, shadow: false }, (c) => {
      const R: Cloth = (x, y, off = 1) => ROBE.surf(1.62 + x / 44, y, off + 1.4);
      for (const p of [[[-26, 42], [-8, 47], [12, 42], [34, 47], [56, 43], [80, 46]], [[-24, 20], [-4, 26], [18, 21], [40, 26], [66, 20], [84, 24]], [[-10, 47], [-4, 66], [6, 84]], [[34, 47], [38, 66], [48, 80]]] as const) draw(c, R, p, 1, DEEP, 0.7);
      for (const [x, y, s, a] of [[-14, 33, 12, 0.4], [6, 34, 11, -0.6], [28, 34, 12, 0.7], [50, 33, 11, -0.3], [72, 34, 11, 0.5], [-2, 60, 9, 0.8], [8, 78, 8, -0.4], [36, 62, 9, -0.9], [50, 78, 8, 0.5], [-14, 10, 8, 0.3], [16, 10, 9, -0.5], [42, 12, 8, 0.6], [66, 9, 8, -0.2]] as const) { vine(c, R, x, y, s, a, hash(x, y) > 0.3 ? LEAF : 0xa4cf74, 1.1); draw(c, R, [[x - Math.sin(a) * s * 0.4, y - Math.cos(a) * s * 0.4], [x + Math.sin(a) * s * 0.66, y + Math.cos(a) * s * 0.66]], 0.4, DEEP, 1.6); }
      for (const [x, y, s, a] of [[-4, 40, 2.9, 0.2], [18, 38, 3, -0.2], [40, 40, 2.9, 0.1], [62, 38, 3, -0.1], [2, 15, 2.8, 0.2], [30, 14, 2.8, -0.2], [54, 15, 2.8, 0.1], [14, 62, 2.6, 0], [28, 80, 2.4, 0.2]] as const) bunch(c, R, x, y, s, a);
      for (let i = 0; i < 14; i++) dot(c, R, -18 + (i % 7) * 14 + 5 * hash(i, 2), 96 - Math.floor(i / 7) * 26 + 6 * hash(i, 3), 1.3, i % 3 ? GOLD : STRAW, 0.8);
    });
    k.clay('cape', { group: 'e.cape', res: 1.2, turn: 0.25 }, (c) => {
      c.sheet(CAPE.sheet, 1.3, (u, v) => (v > 0.8 ? GOLD : CAPE.pleat(u) % 4 ? CRIMSON : 0x9a2a30)); const Q = CAPE.front;
      for (let i = 0; i < 7; i++) { const x = -72 + i * 7.6, y = 125.4 - 0.5 * Math.abs(i - 3); vine(c, Q, x, y, 4.2, 0.3 * (i - 3), LEAF, 1); } for (let i = 0; i < 5; i++) dot(c, Q, -64 + i * 7, 134.4, 1.5, STRAW, 1);
    });
    k.clay('ruff', { group: 'e.ruff', res: 1.8, soft: 0.5 }, (c) => c.tube(Array.from({ length: 13 }, (_, i) => CAPE.surf(-Math.PI + (i / 12) * 6.2832, 142 - 3 * Math.sin(-Math.PI + (i / 12) * 6.2832), 0)), Array.from({ length: 13 }, (_, i) => 2.2 + 0.8 * (i % 2)), (x, _y, z) => (Math.floor((x + z) / 3.4 + 90) % 2 ? DEEP : LEAF)));
    k.clay('staff', { group: 'staff', res: 1.4 }, (c) => { stem(c, [at(-14, 60, 24), at(-37, 200, -92)], [1.7, 1.5], 0x8a5a38, { n: 6, steps: 4 }); const p = at(-37, 200, -92), q = at(-39, 214, -103); c.limb(p, q, 2.6, 0.3, GOLD); });
    // His own chair, for whoever walks round him.
    k.clay('chair', { group: 'chair', res: 1 }, (c) => { const [x, , z] = at(-116, 40, 50); c.box(x - 4, FLOOR + 40, z, 9, 80, 58, 1, (_x, y) => (y > FLOOR + 74 ? GOLD : 0x6a3a34)); for (const q of [-26, 26]) c.ball(x - 4, FLOOR + 84, z + q, 4.4, GOLD); });

    for (const [i, [X, Y, z, w]] of [[40, 256, -900, 260], [230, 330, -1100, 420], [-260, 420, -1000, 460], [90, 460, -1000, 420]].entries()) cloud(k, `cl${i}`, { kind: 'wisp', at: at(X, Y, z), w, h: 50, seed: i + 51, colors: [0xffffff, 0xe6f1f0, 0xc2dde4], ink: 'soft' });
    birds(k, 'birds', { at: at(66, 262, -520), n: 6, size: 13, spread: [60, 26, 30], color: 0xf6f2ee, tips: 0xb8b0bc, heading: 30, ink: false, seed: 9 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), breath = wave(t, 3);
    // The old man strokes and strokes; at the bark he only lifts his eyes.
    const s = 0.5 - 0.5 * Math.cos(t * 3 * 2 * Math.PI), [turn, nod] = keys(t, [[0, 0, -14], [BARK, 0, -14], [BARK + 0.05, 8, -8], [0.42, 6, -9], [0.52, 0, -14], [1, 0, -14]]);
    strike(r, 'e', REST_E, elder(s, turn, nod + 1.5 * breath, breath)[0]);
    for (const q of ['legL', 'legR', 'shinL', 'shinR', 'armL', 'foreL', 'handL', 'body']) r.show(`e.${q}.s`, false); for (const q of ['legL', 'legR', 'shinL', 'shinR', 'armL', 'foreL', 'handL']) r.show(`h.${q}.s`, false);
    // The one under his hand.
    const [hy, hn] = keys(t, [[0, 0, 0], [BARK, 0, 0], [BARK + 0.04, 34, -8], [0.36, 30, -6], [0.43, 0, 2], [1, 0, 0]]);
    moveDog(r, 's', t, { pose: 'sit', phase: 0.1 }); r.turn('s.nape', 0, hy * 0.4, 6 + 2 * s); r.turn('s.poll', 0, hy * 0.6, 8 + hn - 3 * s); for (const q of ['earr', 'earl']) r.turn(`s.${q}`, 0, 0, -10 * s);
    // The one by the tail.
    const tug = Math.max(0, Math.sin(clamp((t - 0.085) / 0.05) * Math.PI)) + Math.max(0, Math.sin(clamp((t - 0.145) / 0.05) * Math.PI)), [yaw, dip, jaw] = keys(t, [[0, 0, 0, 0], [0.1, 0, 4, 0], [0.16, 20, 2, 0], [0.215, 128, -6, 0], [BARK - 0.012, 132, -4, 0], [BARK, 132, 8, 1], [BARK + 0.02, 132, -2, 0], [0.34, 126, -6, 0], [0.44, 10, 0, 0], [0.8, 0, 0, 0], [0.9, -14, 4, 0], [1, 0, 0, 0]]);
    moveDog(r, 'd', t, { pose: 'stand' }); r.move('d.body', -1.6 * tug, 0.6 * breath); r.turn('d.nape', 0, yaw * 0.45, 8 + breath); r.turn('d.poll', 0, yaw * 0.55, dip - 4); r.turn('d.jaw', 0, 0, -24 * jaw); for (const q of ['earr', 'earl']) r.turn(`d.${q}`, 0, 0, 26 * jaw + 3 * breath);
    const [wag, free] = keys(t, [[0, 0, 0], [0.27, 0, 0], [0.31, 0.4, 1], [0.42, 1, 1], [0.7, 1, 1], [0.78, 0.3, 0.4], [0.82, 0, 0], [1, 0, 0]]), W = 26 * wag * wave(t, 26);
    r.turn('d.tailroot', W * 0.5, W * 0.85, lerp(-34 - 10 * tug, 0, free));
    // The boy: lets go, runs, hides, peeps, comes back.
    const [bx, bz, face, hold, up, head, chin, low] = keys(t, [[0, 0, 0, 0, 1, 0, 0, 6, 0], [BARK - 0.01, 0, 0, 0, 1, 0, 0, 0, 0], [BARK + 0.015, 4, -4, 0, 0, 1, 0, -8, 0], [0.31, 10, -28, -30, 0, 0.6, 0, 0, 0], [0.36, -4, -48, 10, 0, 0.1, 10, 4, 0], [0.4, -22, -58, 14, 0, 0, 16, 6, 1], [0.48, -22, -58, 14, 0, 0, 10, 6, 1], [0.52, -1, -55, 14, 0, 0, -6, -4, 1], [0.6, 0, -55, 14, 0, 0, -16, -4, 1], [0.64, 4, -50, 20, 0, 0, 0, 0, 0], [0.69, 9, -24, 26, 0, 0, 0, 4, 0], [0.76, 0, 0, 0, 0, 0, 0, 8, 0], [0.82, 0, 0, 0, 1, 0, 0, 10, 0], [1, 0, 0, 0, 1, 0, 0, 6, 0]]);
    const run = t > BARK + 0.015 && t < 0.36 ? (t - BARK - 0.015) * 54 : t > 0.64 && t < 0.76 ? (t - 0.64) * 42 : 0;
    r.move('b', bx, -DOWN(low) + (run ? 2 * Math.abs(Math.sin(run * Math.PI)) : 0), bz); r.turn('b', 0, face, 0); strike(r, 'b', REST_B, boy(hold, tug, up, run, head, chin, low));
    // His mother looks for him and finds his head; the two of them smile over it.
    const [wt, wn, wl, down, ht, hn2] = keys(t, [[0, -20, 4, -9, 0, -22, 10], [BARK + 0.01, -20, 4, -9, 0, -22, 10], [0.33, 28, 14, 6, 0.4, -30, 16], [0.4, 32, 17, 9, 1, -34, 20], [0.55, 32, 17, 9, 1, -34, 20], [0.64, 30, 18, 4, 0.2, -30, 16], [0.74, -20, 2, -10, 0, -22, 8], [1, -20, 4, -9, 0, -22, 10]]);
    strike(r, 'w', REST_W, wife(wt, wn, wl, down, breath)); strike(r, 'h', REST_H, husband(ht, hn2, breath));
    const wink = (n: string, list: readonly number[], to: -1 | 0 | 1) => { const shut = list.some((q) => Math.abs(t - q) < 0.007); r.show(`${n}.blink`, shut); r.show(`${n}.face`, !shut); look(r, n, to, shut); };
    wink('e', [0.12, 0.34, 0.5, 0.72, 0.92], 0); wink('w', [0.08, 0.3, 0.62, 0.86], t > 0.3 && t < 0.66 ? 1 : 0); wink('b', [0.13, BARK + 0.01, 0.56, 0.9], t > 0.5 && t < 0.62 ? 1 : 0);
    // Two doves bow to each other over the gate.
    r.turn('dove1', 0, 0, -16 * Math.max(0, wave(t, 5))); r.turn('dove0', 0, 0, -16 * Math.max(0, -wave(t, 5))); r.turn('dove2', 0, 24 * wave(t, 2), 0);
    flapBirds(r, 'birds', t, { n: 6, beats: 16, drift: 20 });
    for (let i = 0; i < 4; i++) r.move(`cl${i}`, (12 + i * 3) * wave(time, 1, i * 0.21), 0);
    r.camera(3 * wave(time, 1), 2 * wave(time, 2, 0.2), 0);
  },
  audio: { root: 'D3', scale: 'major', space: 0.35, layers: [{ type: 'breeze', gain: 0.25 }, { type: 'birdsong', gain: 0.3 }, { type: 'harp', gain: 0.24 }, { type: 'pad', gain: 0.18, tone: 0.5 }], events: [{ type: 'dog', gain: 0.3, at: BARK }, { type: 'laugh', gain: 0.28, at: 0.3 }, { type: 'footstep', gain: 0.17, at: [0.283, 0.302, 0.32, 0.339, 0.357, 0.664, 0.688, 0.711, 0.735, 0.759] }, { type: 'dove', gain: 0.34, every: 9 }, { type: 'sigh', gain: 0.65, at: 0.9 }] },
});
