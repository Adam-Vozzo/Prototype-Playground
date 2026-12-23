/**
 * Nine of Cups. He has everything he wished for, and he knows exactly where it stands. A wink of light runs along
 * the cups behind his back; he follows it with his eyes, without turning round, and chuckles until his feather drops
 * over one eye. He puffs at it, blows it back, and settles his folded arms again.
 * Kept from Smith's card: the plain yellow, the horseshoe of a counter hung with blue cloth, nine cups on it in an
 * arch; the stout man on a wooden bench with his arms crossed, the white gown full of folds, red hat and feather,
 * beads at his neck, red stockings, tan shoes.
 */
import { facet, poly, type P2, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { defineScene, held, keys, wave } from '../../engine/kit';
import { star } from '../../models/crowns';
import { cloud } from '../../models/nature';
import { look, offer, person, reach, SKIN, strike, type Place, type Pose } from '../../models/people';
import { kite } from '../../models/places';
import { cup } from '../../models/regalia';

const LOOP = 12, DRAWINGS = 96, TILT = 8, FLOOR = 41;
const CLOTH = 0x5fa6c4, CLOTH_DARK = 0x2f6488, LINEN = 0xf6f0ee, LILAC = 0xcfbfd0, STROKE = 0x6a5876, RED = 0xdb4130, RED_DARK = 0x8c2029, HAIR = 0x2a1c26, WOOD = 0xc99b52, WOOD_DARK = 0x7c5230;
const clamp = (v: number) => Math.max(0, Math.min(1, v)), RAD = Math.PI / 180;

/** A value read off a line of points. */
const at = (p: readonly (readonly number[])[], x: number) => { let i = 0; while (i < p.length - 2 && x > p[i + 1][0]) i++; return p[i][1] + (p[i + 1][1] - p[i][1]) * clamp((x - p[i][0]) / (p[i + 1][0] - p[i][0])); };

// ---- the counter: a horseshoe round him, seen from above, so that its arch shows
const RING = 230, MID = 134, END = 74, DEEP = 57;
/** Its top is highest behind his head. a = degrees round from there. */
const top = (a: number) => 241 - 34 * (1 - Math.exp(-((a / 25) ** 2)));
const round = (a: number, r: number, y: number): V3 => [Math.sin(a * RAD) * r, y, MID - Math.cos(a * RAD) * r];
/** From its front edge to the back: [how far in, how much higher]. */
const SHELF_LINE = [[-0.6, -5], [-1.6, 0.6], [2, 4], [38, 9], [54, 14], [DEEP, 11]] as const;
/** A point of the front edge, which way the cloth faces there, and how high it hangs. s goes along the horseshoe and on round both its ends. */
const ARC = RING * RAD, HALF = END * ARC, EDGE = HALF + DEEP;
const edge = (s: number): { p: V3; out: V3; y: number } => {
  const q = Math.sign(s) || 1, straight = (l: number): [V3, V3] => { const a = l > HALF ? q * END : (q * l) / ARC, m = a * RAD; return l > HALF ? [round(a, RING + l - HALF, 0), [q * Math.cos(m), 0, q * Math.sin(m)]] : [round(a, RING, 0), [-Math.sin(m), 0, Math.cos(m)]]; };
  const l = Math.abs(s), R = 11, t = clamp((l - HALF + R) / (2 * R)), [p, n] = straight(l), [a, m] = straight(HALF - R), [b, o] = straight(HALF + R), c = straight(HALF)[0], mix = (u: V3, v: V3, w: number): V3 => [u[0] + (v[0] - u[0]) * w, 0, u[2] + (v[2] - u[2]) * w], y = top(Math.min(END, l / ARC)) + (l > HALF ? at(SHELF_LINE.slice(1), l - HALF) - 0.6 : 0);
  return t <= 0 || t >= 1 ? { p, out: n, y } : { p: mix(mix(a, c, t), mix(c, b, t), t), out: mix(m, o, t), y };
};
/** Folds of the cloth: [where, how far the hem stands out, how dark]. Smooth behind him, deep at both sides. */
const FOLDS = (() => {
  const f: [number, number, number][] = [[-EDGE, 0, 0]]; let s = 1 - EDGE;
  for (let i = 0; s < EDGE - 6; i++) { const side = clamp((Math.abs(s / ARC + 1) - 9) / 7), w = Math.min(EDGE - s, ARC * (5.4 - 2.2 * side + 1.6 * hash(i, 3))); f.push([s, 1.5 + 8 * side + 2 * hash(i, 5), 0], [s + w * 0.6, 1 + 6 * side, 1], [s + w * 0.7, -2 * side - 0.4, 1], [s + w * 0.9, -1.4 * side, 0]); s += w; }
  f.push([EDGE, 0, 0]); return f;
})();
/** When the light sets off. */
const START = 0.9 / LOOP;
/** Nine places, evenly along the arch. */
const CUPS = Array.from({ length: 9 }, (_, i) => (i - 4) * 5.85 - 0.3), SHELF = 20, CUP = 60, LEAN = 8;
const place = (a: number): V3 => round(a, RING + SHELF, top(a) + 6.2);

// ---- the man
const PLACE: Place & { seated: true } = { at: [-4, 118, -20], scale: 1.9, seated: true }, S = 1.9;
const local = (x: number, y: number, z: number): V3 => [PLACE.at![0] + x * S, PLACE.at![1] + y * S, PLACE.at![2] + z * S];
interface Now { nod: number; turn: number; tip: number; chest: number; lift: number; /** Off the bench, and along it. */ rise?: number; shift?: number }
/** One drawing. His arms stay crossed whatever he does: `lift` is how high he carries them. */
const act = ({ nod, turn, tip, chest, lift, rise = 0, shift = 0 }: Now): Pose => {
  const place = { ...PLACE, at: local(shift / S, rise / S, 0) }, here = (x: number, y: number, z: number) => local(x + shift / S, y + rise / S, z);
  let p: Pose = { body: [-2 - chest, 0, -1.6 * shift], head: [2 + nod, turn, tip + 1.2 * shift] };
  p = reach(p, place, 'footR', [-22, FLOOR + 11.4, 32], { bend: [-0.5, 0.2, 1] }); p = reach(p, place, 'footL', [22, FLOOR + 11.4, 32], { bend: [0.5, 0.2, 1] });
  p = offer(p, place, 'handR', here(4.6, 24.4 + lift, 19), { fingers: [1, -0.16, 0.12], palm: [0.1, -0.6, -1], bend: [-1, -0.5, 0.05] });
  p = offer(p, place, 'handL', here(-8.4, 20.2 + lift, 22.4), { fingers: [-1, -0.1, 0.02], palm: [0, -0.55, -1], bend: [1, -0.5, 0.05] });
  return { ...p, footR: [0, -58, 0], footL: [0, 56, 0] };
};
const REST: Now = { nod: -2, turn: -9, tip: 3, chest: 0, lift: 0 }, POSE = act(REST);

/** Cloth all round, from rows [y, half width, half depth, forward] and folds [turn 0–1, fullness, colour]. */
type Fold = readonly [number, number, number];
const gown = (rows: readonly (readonly number[])[], folds: readonly Fold[], deep: readonly number[], drop: (a: number, j: number) => number = () => 0) => {
  const n = folds.length, m = rows.length - 1;
  return { f: facet((u, v): V3 => { const [q, full] = folds[Math.round(u * n) % n], j = Math.round(v * m), a = q * 2 * Math.PI, [y, x, z, o = 0] = rows[j], e = 1 + full * deep[j]; return [-Math.sin(a) * x * e, y + drop(a, j), o - Math.cos(a) * z * e]; }, n, m), col: (u: number) => folds[Math.min(n - 1, Math.floor(u * n))][2] };
};
/** Smith's stripes: broad white folds, narrow lilac ones between. */
const stripes = (n: number, seed: number): Fold[] => Array.from({ length: n }, (_, i): Fold[] => { const a = i / n, w = 1 / n; return [[a, 0.6 + 0.6 * hash(i, seed), LINEN], [a + w * (0.5 + 0.2 * hash(i, seed, 2)), 0.3, LILAC], [a + w * 0.9, -1, LINEN]]; }).flat();
const LAP = [[5, 12.8, 10.8, 0.4], [1.6, 17.4, 15.4, 3.4], [-3, 23, 20.4, 9.6], [-9, 25.8, 22.4, 14.6], [-19, 27, 21.6, 15.4], [-27, 26.6, 20.8, 15]] as const;
const TOP = gown([[33.6, 5.6, 5.2, 0], [31.8, 9.4, 7.4, 0], [28.4, 13.4, 9.6, 0.2], [22, 14.2, 11, 0.6], [14, 14.6, 12, 1], [7, 13.6, 11.4, 0.8], [3.4, 12.6, 10.6, 0.4]], stripes(13, 1), [0, 0.01, 0.025, 0.035, 0.035, 0.03, 0.01]);
const SKIRT = gown(LAP, stripes(17, 7), [0, 0.03, 0.035, 0.04, 0.05, 0.06], (a, j) => (j === 5 ? 1.2 * Math.sin(a * 5) : 0));

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT); k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xf7ec94], [-0.05, 0xf7ea80], [0.12, 0xf5e260], [0.4, 0xf0d24c], [0.75, 0xe8bd44], [1, 0xdca642]] });
    k.light({ dir: [-0.5, 0.8, 0.62], tones: 'day', ink: 0.6, area: { r: 240, at: [0, 130, 0] }, fog: { color: 0xf7ea80, near: 900, far: 1900, max: 1 } });
    k.world({ eye: [-10, 238, 570], at: [0, 190, -10], fit: [240, 370], yaw: 40, pitch: [-6, 34] });

    k.land({ rect: [-1500, -1500, 1500, 420], cell: 30, texel: 1.5, ink: false, height: () => FLOOR, color: (x, z) => {
      const cx = Math.floor(x / 60), cz = Math.floor(z / 26), u = x - cx * 60 - 30 * hash(cx, cz), v = z - cz * 26 - 18 * hash(cz, cx);
      return hash(cx, cz, 4) > 0.6 && u > 0 && u < 10 + 16 * hash(cx, cz, 5) && v > 0 && v < 1.6 ? 0xd5b048 : noise(x / 150 + 7, z / 60) > 0.6 ? 0xf0da6a : 0xeacf5a;
    } });
    for (const [i, [X, Y, z, w]] of [[-120, 470, -900, 300], [170, 540, -1000, 360], [-420, 340, -1000, 320], [430, 380, -1000, 330]].entries()) cloud(k, `sky${i}`, { at: [X, Y, z], w, h: w * 0.32, seed: i + 11, colors: [0xfdf6d0, 0xf3d98a, 0xe0b668] });

    // ---- the counter
    const n = FOLDS.length - 1, ROWS = [[0, 1], [0.38, 0.8], [0.76, 0.45], [0.955, 0.06], [1, 0]] as const;
    k.clay('drape', { res: 0.36, turn: 0.2, wave: { from: [0, 200, 0], along: [0, -160, 0], amp: [0.8, 0, 1.6], cycles: 2, waves: 0.7 } }, (c) => c.sheet(facet((u, v): V3 => {
      const [s, wide] = FOLDS[Math.round(u * n)], [h, open] = ROWS[Math.round(v * 4)], e = edge(s), q = wide * open * 1.25; return [e.p[0] + e.out[0] * q, FLOOR + 1 + (e.y - FLOOR - 1) * h, e.p[2] + e.out[2] * q];
    }, n, 4), 1.4, (u, v) => (FOLDS[Math.min(n - 1, Math.floor(u * n))][2] && v < 0.75 ? CLOTH_DARK : CLOTH)));
    k.clay('cover', { res: 0.36, group: 'drape', turn: 0.2 }, (c) => {
      const P = [...SHELF_LINE, [DEEP, -200]];
      c.sheet(facet((u, v): V3 => { const a = END * (2 * u - 1), [r, y] = P[Math.round(v * 6)]; return round(a, RING + r, y < -100 ? FLOOR + 1 : top(a) + y); }, 42, 6), 1.2, (_u, v) => (v < 0.17 ? 0x4c8fb0 : 0x74b8d2));
    });
    // Where the cloth is pinned up, creases run out from under the edge.
    k.clay('creases', { group: 'drape', res: 1, ink: false, shadow: false, turn: -1 }, (c) => {
      for (const [a, d, l] of [[-1.5, -38, 20], [-1.5, 36, 24], [-10.5, 34, 26], [8.4, -40, 24], [17.6, 34, 24], [-19.5, -34, 24]] as const) {
        const p = (q: number, w: number): V3 => { const x = Math.sin(d * RAD) * l * q + Math.cos(d * RAD) * w, y = -Math.cos(d * RAD) * l * q + Math.sin(d * RAD) * w; return round(a + x / RING / RAD, RING - 3 - 3.4 * q, top(a) - 6 + y); };
        kite(c, p(0, 0), p(0.35, -1.1), p(0.35, 1.1), p(1, 0), CLOTH_DARK);
      }
    });
    // ---- nine cups, and the wink of light
    cup(k, 'cup0', { stand: true, at: place(CUPS[0]), rot: [LEAN, -CUPS[0], 0], h: CUP, wide: 0.93, res: 1.8 });
    for (let i = 1; i < 9; i++) k.again(`cup${i}`, 'cup0', { at: place(CUPS[i]), rot: [LEAN, -CUPS[i], 0] });
    const glint = (i: number): V3 => { const p = place(CUPS[i]); return [p[0] - 8, p[1] + CUP * 0.88, p[2] + 24]; };
    k.clay('glint0', { at: glint(0), ink: false, shadow: false, res: 2, shade: 0 }, (c) => star(c, 4, 13, 2.2, 0xffffff, 0xfff3c0, 1));
    for (let i = 1; i < 9; i++) k.copy(`glint${i}`, 'glint0', { at: glint(i) });

    // ---- the bench
    k.clay('bench', { res: 1, turn: 0.1 }, (c) => {
      c.box(-6, 102, -24, 118, 10, 52, 1, (_x, y, z) => (y < 98.6 && z > 1 ? WOOD_DARK : WOOD)); c.box(-6, 92, -24, 108, 12, 46, 0.5, WOOD_DARK);
      for (const x of [-56, 44]) for (const z of [-6, -42]) c.box(x, FLOOR + 25, z, 15, 52, 11, 0.5, WOOD);
      c.tint(() => { for (const x of [-60, 40]) c.box(x, FLOOR + 22, 0, 1.4, 26, 6, 0, WOOD_DARK); });
    });

    // ---- the man
    person(k, 'm', POSE, {
      ...PLACE, skin: SKIN.warm, face: { mood: 'glad', gaze: true, brow: HAIR }, hair: { style: 'bob', color: HAIR },
      top: { color: LINEN, neck: 'none', sleeves: 'tight' }, legs: { color: 0xd8432f, shoe: 'shoe', shoeColor: 0xcfa565, sole: 0x8f6a3c }, hands: { L: 'flat', R: 'flat' }, apart: ['L', 'R'],
    });
    k.clay('gown', { parent: 'm.body', group: 'm', res: 1.6, turn: 0.25 }, (c) => c.sheet(TOP.f, 1, (u) => TOP.col(u)));
    k.clay('lap', { parent: 'm.hips', group: 'm.lap', res: 1.3, turn: 0.25 }, (c) => c.sheet(SKIRT.f, 1, (u, _v, side) => (side > 0 ? 0x8c7a96 : SKIRT.col(u))));
    // Red stockings, as much of them as shows.
    for (const s of ['L', 'R']) k.clay(`stocking${s}`, { parent: `m.shin${s}`, group: 'm', res: 1.8 }, (c) => c.plate([[-26, 2.2, 2.4], [-22, 2.8, 3.1], [-15, 3.8, 4.2]], 0xd8432f, { n: 8 }));
    k.clay('belt', { parent: 'm.body', group: 'm', res: 2 }, (c) => c.plate([[2, 14.6, 12.8, 0, 0.8], [5.8, 14.6, 12.6, 0, 0.7]], 0x4a3a52, { n: 18, turn: 10 }));
    // Short folds that fall from his knees.
    k.clay('cross', { parent: 'm.hips', group: 'm.lap', res: 2, ink: false, shadow: false, turn: -1 }, (c) => {
      const P = (x: number, y: number): V3 => { const r = LAP; let i = 0; while (i < 4 && y < r[i + 1][0]) i++; const t = clamp((r[i][0] - y) / (r[i][0] - r[i + 1][0])), m = r[i].map((v, j) => v + (r[i + 1][j] - v) * t); return [x, y, m[3] + (m[2] * 1.06 + 2) * Math.sqrt(Math.max(0, 1 - (x / m[1]) ** 2))]; };
      const run = (p: readonly P2[], w: number) => { for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * w, ny = ((b[0] - a[0]) / l) * w, s = i ? 1 : 0.2, e = i < p.length - 2 ? 1 : 0.1; kite(c, P(a[0] - nx * s, a[1] - ny * s), P(a[0] + nx * s, a[1] + ny * s), P(b[0] - nx * e, b[1] - ny * e), P(b[0] + nx * e, b[1] + ny * e), STROKE); } };
      run([[-9.4, -6.6], [-10.6, -10.4], [-10.8, -15.4]], 0.4); run([[9, -6.4], [10.6, -10.6], [11, -16.6]], 0.4); run([[4.6, -8.4], [4, -12], [4.4, -15.6]], 0.36);
    });
    // Sleeves: gathered at the shoulder, full to the wrist.
    for (const s of ['L', 'R'] as const) {
      const e = s === 'L' ? 1 : -1, folds = (n: number, p: number) => (x: number, y: number, z: number) => { const f = (((Math.atan2(x * e, z) / 6.28319) * n + p + 0.02 * y) % 1 + 1) % 1; return f < 0.12 ? STROKE : f < 0.36 ? LILAC : LINEN; };
      k.clay(`puff${s}`, { parent: `m.arm${s}`, group: `m.arm${s}`, res: 2.4, turn: 0.2 }, (c) => c.plate([[-23.4, 6, 6.2], [-19.4, 8.8, 8.8], [-12, 10.4, 10], [-3, 8.4, 8.4], [2.6, 5.6, 6], [4.4, 2.6, 3.2]], (x, y, z) => (y > -19 && y < -2 ? folds(6, 0.1)(x, y, z) : LINEN), { n: 9 }));
      k.clay(`fore${s}`, { parent: `m.fore${s}`, group: `m.arm${s}`, res: 1.8, turn: 0.2 }, (c) => { c.plate([[-14.6, 3.6, 3.5], [-9, 5.6, 5.4], [-2, 6.6, 6.4], [2.8, 5.6, 5.6]], (x, y) => { const f = ((y + x * 0.25) / 3.6 % 1 + 1) % 1; return y > -12.6 && y < -1 && f < 0.3 ? LILAC : LINEN; }, { n: 8 }); c.plate([[-17, 4.2, 4], [-14.4, 3.4, 3.2]], LINEN, { n: 8 }); });
    }
    // Throat, beads, three buttons.
    k.clay('throat', { parent: 'm.body', group: 'm', res: 2.4 }, (c) => {
      const f = poly([[-2.6, 31.4], [2.6, 31.4], [0.8, 27.6], [0, 24.4], [-0.8, 27.6]]); c.shape([-4, 24, 4, 4, 32, 14], (x, y, z) => Math.max(f(x, y), Math.abs(z - 10.7 + (y - 26) * 0.42) - 0.9) * 0.8, STROKE);
      for (let i = 0; i < 11; i++) { const a = (-100 + i * 20) * RAD; c.ball(Math.sin(a) * 7, 33.4 - 1.9 * Math.cos(a), 0.2 + Math.cos(a) * 8, 1.05, 0xe6b93e); }
      for (const y of [22.4, 19.4]) c.ball(0, y, 12.6, 0.85, STROKE);
    });
    // Full cheeks, a second chin, and the smile of a man who has dined well.
    for (const [name, full] of [['smile', 0], ['blow', 1]] as const) k.clay(name, { parent: 'm.skull', group: 'm', res: 4, soft: 0.7, turn: -1, shadow: false }, (c) => {
      c.ball(0, 0.4, 2, [4.6, 2.4, 3.4], SKIN.warm); c.mirror(() => c.ball(4 + 0.3 * full, 4, 1.6 + 0.5 * full, [2.3 + 0.7 * full, 3 + 0.2 * full, 2.9 + 0.7 * full], SKIN.warm));
      const SIDE = [[-0.9, 5], [0.8, 6.3], [2.4, 5.7], [3.4, 6.3], [4.2, 6.2], [5, 6.5], [6, 5.9]], PLAN = [[0, 7.4], [1.9, 6.9], [3.7, 5], [5.2, 2.2]], arc = (a: number) => 3.7 + 0.13 * a * a, line = (a: number, y: number) => Math.max(Math.abs(y - arc(a)) - 0.32, a - 3.1), dent = (a: number, y: number) => Math.hypot(a - 3.1, y - 5.1) - 0.5;
      c.shape([-4, 1.6, 1.4, 4, 5.9, 8], (x, y, z) => { const a = Math.abs(x), f = Math.min(at(SIDE, y), at(PLAN, a)); return Math.max((Math.hypot(a / 3.8, (y - 3.8) / 2) - 1) * 2, z - f - 0.32, f - 0.5 - z) * 0.8; }, (x, y) => { const a = Math.abs(x); if (full) { const d = Math.hypot(x / 1.1, y - 4); return d < 0.6 ? 0x6a2a2a : d < 1.35 ? 0xc06a52 : SKIN.warm; } return Math.min(line(a, y), dent(a, y)) < 0 ? 0x6a2a2a : y < arc(a) && y > arc(a) - 1.3 && a < 1.5 ? 0xc06a52 : SKIN.warm; });
    });
    // Eyes half shut: he is very pleased with himself.
    k.clay('lids', { parent: 'm.skull', group: 'm', res: 4, shadow: false }, (c) => {
      const lash = poly([[1, 8.2], [1.7, 9], [3.4, 9.2], [5, 8.4], [3.4, 8.5], [1.8, 8.3]]), lid = poly([[0.9, 8.4], [1.6, 9.8], [3.4, 10.1], [5.2, 9], [5, 8.5], [3.4, 8.7], [1.8, 8.5]]);
      c.shape([-5.4, 7.6, 1.4, 5.4, 10.3, 7], (x, y, z) => { const a = Math.abs(x), face = Math.min(5.9 - (y - 6) * 0.108, 5 - (a - 3.7) * 1.87); return Math.max(Math.min(lash(a, y), lid(a, y)), z - face - 0.34, face - 0.5 - z) * 0.8; }, (x, y) => (lash(Math.abs(x), y) < 0.05 ? 0x2a1420 : SKIN.warm));
    });
    // The hat, a fat red ring, and its feather.
    k.pivot('hat', { parent: 'm.skull', at: [0, 14, -0.6], rot: [-6, 0, -3], group: 'hat' });
    k.clay('ring', { parent: 'hat', res: 1.8, turn: 0.15, soft: 1.2 }, (c) => { c.plate([[-1.6, 9, 9.6], [0.6, 12, 12], [4.4, 13, 12.6], [8, 11, 10.8], [9.8, 6, 6]], RED, { n: 16 }); c.tint(() => { for (let a = -80; a <= 80; a += 13) c.at([0, 0, 0], [0, a, 0], () => c.limb([0, -1.6, 11], [0.3, 2.2 + 1.2 * hash(a, 2), 12.6], 0.75, 0.55, RED_DARK, 9)); }); });
    const QUILLS: readonly (readonly P2[])[] = [[[0, 0], [5, 3.4], [11, 3.6], [15.4, 0.6], [17, -5], [16, -10]], [[0, -1], [5, 1], [9.6, -0.4], [11.6, -5], [11, -11], [9.4, -15.4]], [[1, 1], [6, 2.4], [11.4, 0.6], [14.4, -4.4], [14, -10.4], [12.6, -14]]];
    QUILLS.forEach((q, i) => k.clay(`quill${i}`, { parent: 'hat', at: [7.6, 7.6, -1.6 - i * 1.3 + (i === 1 ? 3.4 : 0)], res: 2.2, turn: 0.1 }, (c) => {
      const out: P2[] = [], back: P2[] = []; q.forEach(([x, y], j) => { const [a, b] = [q[Math.max(0, j - 1)], q[Math.min(q.length - 1, j + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), w = [0.7, 2, 2.7, 2.9, 2.7, 0.5][j], nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, t = 0.9; out.push([x + nx * w, y + ny * w]); if (j < q.length - 1) out.push([x + nx * w * 0.72 + ((b[0] - a[0]) / l) * t, y + ny * w * 0.72 + ((b[1] - a[1]) / l) * t]); back.unshift([x - nx * w, y - ny * w]); if (j < q.length - 1) back.unshift([x - nx * w * 0.72 + ((b[0] - a[0]) / l) * t, y - ny * w * 0.72 + ((b[1] - a[1]) / l) * t]); });
      c.prism([...out, ...back.reverse().reverse()], 'z', -0.6, 0.6, i === 1 ? 0xe8553c : i ? 0xb52c2c : RED, 0.2);
      c.tint(() => { for (let j = 0; j < q.length - 2; j++) c.limb([q[j][0], q[j][1], 0], [q[j + 1][0], q[j + 1][1], 0], 0.32, 0.3, RED_DARK, 9); });
    }));
    // The same feather, fallen forward over the brim and one eye.
    k.clay('flop', { parent: 'hat', at: [7.6, 7.6, 0], res: 2.4, turn: 0.1 }, (c) => {
      // [x, y, z] of each barb from the root over the brim, curling in at the tip.
      const BARBS: readonly (readonly V3[])[] = [
        [[-0.4, 0.4, 0], [1.4, 4, 4], [2.2, 3.4, 9.4], [2, -1.4, 13], [0.8, -7, 13.4], [-1.2, -11, 12.6], [-4, -12.6, 12]],
        [[-0.6, 0, 1], [-1.2, 3.4, 5.4], [-1.8, 1.8, 11.4], [-2, -3.4, 14.4], [-2.4, -8.8, 13.8], [-3.6, -12.8, 12.8], [-6, -14.4, 12]],
        [[-1, 0, 0], [-4.2, 3, 5], [-5.6, 1.6, 11], [-5.8, -2.2, 14], [-6.4, -6, 13.6], [-7.8, -8.6, 13], [-10.2, -9.4, 12.4]]];
      BARBS.forEach((P, n) => {
        const W = [0.7, 1.7, 2.3, 2.5, 2.3, 1.6, 0.2], tone = [0xb52c2c, 0xe8553c, RED][n];
        c.sheet(facet((u, v): V3 => { const j = Math.round(v * 6), i = Math.round(u * 2) - 1, [x, y, z] = P[j], q = j > 3 ? 0.45 : 0; return [x + i * W[j] * (1 - q * 0.4), y + (i ? -0.5 : 0.4) + i * W[j] * q, z - Math.abs(i) * 0.6]; }, 2, 6), 0.8, tone);
        c.tint(() => { for (let j = 0; j < 5; j++) c.limb([P[j][0], P[j][1] + 0.4, P[j][2] + 0.3], [P[j + 1][0], P[j + 1][1] + 0.4, P[j + 1][2] + 0.3], 0.6, 0.55, RED_DARK, 9); });
      });
    });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), now = t * LOOP, breath = wave(t, 4), play = (rows: readonly (readonly number[])[]) => keys(t, rows.map(([s, ...v]) => [s / LOOP, ...v])), during = (a: number, b: number) => now > a - 0.01 && now < b - 0.01;
    // It starts at the far left, where he cannot see it, and goes behind his head. He knows without looking.
    const STEP = 3 / DRAWINGS;
    for (let i = 0; i < 9; i++) {
      const q = (t - START - i * STEP) / STEP, s = q <= 0 || q >= 1.7 ? 0 : q < 0.7 ? 0.5 + 0.7 * q : 1.7 - q; r.show(`glint${i}`, s > 0.05); r.scale(`glint${i}`, Math.max(0.1, 1.15 * s)); r.turn(`glint${i}`, 0, 0, 20 * q);
      const hop = q > 0 && q < 1.4 ? Math.sin((q / 1.4) * Math.PI) : 0; r.move(`cup${i}`, 0, 2.6 * hop, 0);
    }
    // In seconds. He follows it, chuckles, eyes the feather, puffs, blows, and wriggles down into his seat again.
    const [nod, turn, tip, chest, lift, rise, shift] = play([
      [0, -2, -9, 3, 0, 0, 0, 0], [0.5, -2, -9, 3, 0, 0, 0, 0], [0.9, -4, -15, 5, 0, 0, 0, 0], [1.6, -4, -15, 5, 0, 0, 0, 0], [2.4, -4, 0, 0, 0.6, 0.2, 0, 0], [3.4, -3, 8, -3, 0.8, 0.3, 0, 0], [3.9, -3, 8, -3, 1, 0.4, 0, 0],
      [4.3, -8, 0, 0, 2.6, 1.1, 0.6, 0], [4.65, 13, 0, 0, -1.4, -0.7, 0, 0], [4.95, 6, 0, 1, 1.2, 0.5, 0.4, 0], [5.25, 15, 0, 0, -1.4, -0.7, 0, 0], [5.75, -4, 1, 0, 1.6, 0.6, 0, 0], [6.1, 1, 4, -4, 0.4, 0, 0, 0],
      [6.7, 1, 4, -4, 0.4, 0, 0, 0], [6.9, -1, 4, -4, 1.4, 0.5, 0, 0], [7.1, 3, 5, -5, -0.4, -0.2, 0, 0], [7.7, 1, 5, -5, 0.2, 0, 0, 0], [8.15, -5, 6, -6, 3.4, 1.4, 0.8, 0], [8.35, -5, 6, -6, 3.6, 1.4, 0.8, 0], [8.55, 5, 7, -7, -1.6, -0.8, 0, 0],
      [8.95, 0, 2, -2, -1, -0.5, 0, 0], [9.3, -4, 0, 0, 2.4, 1.5, 3.4, -1.3], [9.6, 0, 0, 0, 1.6, 0.9, 1.8, 1.4], [9.9, 5, -2, 0, -1, -0.8, -0.6, 0], [10.3, -5, -6, 2, 1.4, 0.6, 0, 0], [10.9, -2, -9, 3, 0, 0, 0, 0]]);
    r.move('m', shift, rise, 0); strike(r, 'm', POSE, act({ nod: nod + 0.7 * breath, turn, tip, chest: chest + 0.8 * breath, lift: lift + 0.25 * breath, rise, shift }));
    r.scale('gown', 1 + 0.008 * breath); for (const s of ['L', 'R']) { r.show(`m.leg${s}.s`, false); r.show(`m.shin${s}.s`, false); r.scale(`m.foot${s}.s`, 0.84); }
    const blow = during(6.88, 7.13) || during(8, 8.76), shut = [0.25, 2.1, 7.38, 10.5].some((a) => during(a, a + 0.13)) || during(4.5, 5.63) || during(8.5, 8.76) || during(9.13, 9.63);
    r.show('m.blink', shut); r.show('m.face', !shut); r.show('lids', !shut); r.show('blow', blow); r.show('smile', !blow);
    look(r, 'm', during(0.75, 1.9) ? -1 : during(2.8, 4.1) || during(5.9, 8.5) ? 1 : 0, shut);
    // The feather nods with him, slips forward, lifts at the first puff, is blown right over, and springs back.
    const down = during(5.88, 8.5), [flap] = play([[5.88, -22], [6.1, 5], [6.35, -2], [6.6, 0], [6.9, 0], [7, -34], [7.2, -26], [7.42, 6], [7.65, 0], [8.35, 0], [8.49, -60]]);
    const [bob, fall] = play([[0, 0, 0], [4.3, 0, 0], [4.55, 0.6, 0], [4.8, -1.4, 0], [5.1, 0.6, 0], [5.4, -2.2, 0], [5.6, -1.6, 0.3], [5.87, -1, 1], [8.5, 4, 0], [8.7, 4.4, 0], [9.05, -2, 0], [9.4, 1.4, 0], [9.75, -0.8, 0], [10.2, 0.3, 0], [10.6, 0, 0]]);
    r.show('flop', down); r.turn('flop', flap + 1.5 * wave(t, 6), 0, 0);
    [0, 1, 2].forEach((i) => { r.show(`quill${i}`, !down); r.turn(`quill${i}`, 0, -60 * fall, 2.4 * wave(t, 3, i * 0.17) + (9 - 2 * i) * bob); });
    // One shoe keeps time, well pleased.
    r.turn('m.footL', during(10.7, 12) || during(0, 0.7) ? -7 * Math.max(0, wave(t, 18)) : 0, 0, 0);
    [0, 1, 2, 3].forEach((i) => r.move(`sky${i}`, 22 * wave(time, 1, i * 0.27), 0));
    r.camera(4 * wave(time, 1), 2 * wave(time, 2, 0.3), 0);
  },
  audio: { root: 'F3', scale: 'major', space: 0.3, layers: [{ type: 'harp', gain: 0.3 }, { type: 'strings', gain: 0.12, tone: 0.4 }], events: [{ type: 'glass', gain: 0.2, at: Array.from({ length: 9 }, (_, i) => START + 0.006 + (i * 3) / DRAWINGS) }, { type: 'laugh', gain: 0.24, at: 4.5 / LOOP }, { type: 'sigh', gain: 0.21, at: 6.7 / LOOP }, { type: 'sigh', gain: 0.24, at: 8.15 / LOOP }, { type: 'knock', gain: 0.24, at: [0.333, 11, 11.667].map((s) => s / LOOP) }] },
});
