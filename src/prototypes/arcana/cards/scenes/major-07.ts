/**
 * VII The Chariot. Will that holds two opposite forces. The black sphinx pulls to its side, the white one to the other, then both
 * at once; the car strains, its wheels give a hand's breadth. He lifts the wand by a finger, and they come to rest. No reins.
 * Over him the night goes round: the stars on the canopy wheel about the star on his crown, as the sky does about the pole.
 * Kept from Smith's card: laurel and eight-pointed star, the two moons with their faces on his shoulders, the square on his breast,
 * the belt of the zodiac and the skirt of signs, the starred canopy on four posts, the car of stone with winged sun and shield,
 * yellow wheels, the black and the white sphinx lying before it, river, trees and the walled city.
 */
import { facet, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash, mix, noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave, type Kit, type Rig } from '../../engine/kit';
import { crown, star } from '../../models/crowns';
import { moveSphinx, sphinx } from '../../models/guardians';
import { idle, level, look, person, POSES, reach, strike, type Place, type Pose } from '../../models/people';
import { crate, kite, STONE, turned } from '../../models/places';
import { roundTree } from '../../models/plants';
import { castle } from '../../models/towns';
import { chariotShield, wingedDisc } from '../../models/vehicles';

const LOOP = 12, DRAWINGS = 120, H = 341, TILT = 3, G = 14;
/** The car stands here; everything on it is measured from the middle of its foot. */
const RIG: V3 = [0, G, -112];
const on = (x: number, y: number, z: number): V3 => { const p = onCard(x, y, z + RIG[2], H, TILT); return [p[0], p[1] - G, z]; };
const STEEL = 0x9fc5d6, PALE = 0xe6eff0, DARK = 0x2b2f42, INK = 0x231f30, GOLD = 0xf2c744, BRASS = 0xb7802c, SKY = 0x62a7cb, FOLD = 0x4685b0, DEEP = 0x2f5d8a, NIGHT = 0x1d1b2c, CREAM = 0xfaf4e2, HAIR = 0xb8782c, LIGHT = 0xd9a048;

// ---- the car
const W = 64.5, F = 47, SILL = on(0, 146, F)[1], TOP = on(0, 319, F)[1], WHEEL = 70;
function car(k: Kit): void {
  const S = STONE.grey;
  k.clay('car', { parent: 'rig', res: 1 }, (c) => {
    crate(c, 0, 4, F - 5, W * 2, SILL - 4, 10, S); for (const s of [-1, 1]) crate(c, s * (W - 5), 4, -5, 10, SILL - 4, F * 2 - 10, S); crate(c, 0, 4, -F + 4, W * 2 - 20, 60, 8, S);
    kite(c, [-W + 8, 12, -F], [W - 8, 12, -F], [-W + 8, 12, F - 8], [W - 8, 12, F - 8], S.dark);
    crate(c, 0, 1, 0, W * 2 + 7, 8, F * 2 + 7, S, 1.6);
    // The sill leans to us, so that its top shows: his hands lie on it.
    const a: V3[] = [[-W - 2, SILL + 6, F - 11], [W + 2, SILL + 6, F - 11], [-W - 2, SILL, F + 2.4], [W + 2, SILL, F + 2.4]];
    kite(c, a[0], a[1], a[2], a[3], S.top); kite(c, [-W - 2, SILL - 4, F + 2.4], [W + 2, SILL - 4, F + 2.4], a[2], a[3], mix(S.base, S.top, 0.5)); kite(c, [-W - 2, SILL - 4, F + 2.4], [W + 2, SILL - 4, F + 2.4], [-W, SILL - 4, F], [W, SILL - 4, F], S.dark);
    kite(c, a[0], a[1], [-W - 2, SILL - 4, F - 11], [W + 2, SILL - 4, F - 11], S.base); for (const s of [-1, 1]) kite(c, [s * (W + 2), SILL - 4, F - 11], [s * (W + 2), SILL - 4, F + 2.4], [s * (W + 2), SILL + 6, F - 11], [s * (W + 2), SILL, F + 2.4], S.base);
    // Strokes of the pen under the sill and up from the foot, long at the sides; and the grain of the stone.
    const line = (x: number, y: number, l: number, w = 1.1) => kite(c, [x, y, F + 0.3], [x + w, y, F + 0.3], [x, y - l, F + 0.3], [x + w, y - l, F + 0.3], S.line);
    for (let i = 0; i < 38; i++) { const x = -W + 3 + i * 3.16 + hash(i, 4), e = Math.abs(x) / W; line(x, SILL - 6 - 3 * hash(i, 6), 5 + 26 * hash(i, 5) * e ** 1.4); }
    for (let i = 0; i < 30; i++) { const x = -W + 4 + i * 4 + 2 * hash(i, 14), l = 7 + 24 * hash(i, 15); line(x, 12 + l + 8 * hash(i, 16), l); }
    for (let i = 0; i < 90; i++) { const x = (hash(i, 21) * 2 - 1) * (W - 4), y = 18 + hash(i, 22) * (SILL - 34); line(x, y, 1.2, 1.2); }
  });
  k.clay('arms', { parent: 'rig', at: [1, 0, F], res: 1.4 }, (c) => { c.at([0, on(0, 122.6, F)[1], 0], 0, () => wingedDisc(c, 0.7), 2.28); c.at([0, on(0, 112, F)[1], 0], 0, () => chariotShield(c, 1), 2.16); });
  k.clay('posts', { parent: 'rig', res: 1 }, (c) => { for (const s of [-1, 1]) for (const [x, z, w] of [[W - 6, -6, 10], [46, -F + 6, 9]]) { crate(c, s * x, SILL - 2, z, w, TOP - SILL, w, S); crate(c, s * x, SILL + 4, z, w + 4, 5, w + 4, S); } });
  for (const s of [-1, 1] as const) {
    const n = s > 0 ? 'wheelL' : 'wheelR';
    k.clay(n, { parent: 'rig', at: [s * 88, WHEEL, 0], rot: [0, 0, 90], res: 1 }, (c) => {
      const R = WHEEL, T = 8.5, side = mix(GOLD, BRASS, 0.35);
      turned(c, [[-T, R - 11], [-T, R], [T, R], [T, R - 11], [-T, R - 11]], 36, (_i, j) => (j === 1 ? GOLD : j === 3 ? BRASS : side));
      // Its broad tread is what the card shows of it: two rims, and strokes across.
      for (const q of [-1, 1]) turned(c, [[q * (T - 2.25) - 0.45, R + 0.25], [q * (T - 2.25) + 0.45, R + 0.25]], 36, BRASS);
      for (let i = 0; i < 120; i++) { const a = (i / 120) * 6.2832, x = (hash(i, 31) - 0.5) * T * 1.3, l = 1 + 2.6 * hash(i, 32), p = (y: number, d: number): V3 => [Math.sin(a + d) * (R + 0.3), y, Math.cos(a + d) * (R + 0.3)]; if (hash(i, 33) > 0.45) kite(c, p(x - 0.5, -l / R), p(x + 0.5, -l / R), p(x - 0.5, l / R), p(x + 0.5, l / R), BRASS); }
      turned(c, [[-T - 9, 0], [-T - 9, 9], [-T, 13], [T, 13], [T + 9, 9], [T + 9, 0]], 8, (_i, j) => (j === 2 ? side : GOLD));
      for (let i = 0; i < 10; i++) c.at([0, 0, 0], [0, i * 36, 0], () => crate(c, 0, -3, (R - 10) / 2 + 5, 5, 6, R - 20, { base: side, top: GOLD, line: BRASS, dark: BRASS }));
    });
  }
}

// ---- the canopy
/** How far the front hangs down at u, 0 in the middle … 1 at the post. */
const drop = (u: number) => 3 + 31 * (1 - (1 - Math.min(1, u)) ** 2), WIDE = W + 5;
const swag = (s: number) => (u: number, v: number): V3 => { const i = Math.round(v * 5), e = v * (1 - v) * 4; return [s * u * WIDE, TOP - drop(u) * v, F + 2 + 3.4 * e * u + (i & 1 ? 1.5 : -0.4) * u]; };
function canopy(k: Kit): void {
  const cloth = { parent: 'rig', group: 'canopy', res: 1, shadow: false };
  k.clay('roof', cloth, (c) => { crate(c, 0, TOP - 1.5, 0, WIDE * 2, 3.4, F * 2 + 5, { base: DEEP, top: SKY, line: INK, dark: NIGHT }); });
  k.clay('swag', { ...cloth, turn: 0.3 }, (c) => {
    for (const s of [-1, 1]) {
      const f = swag(s);
      c.sheet(Object.assign(facet(f, 9, 5), { exact: true }), 0.8, (_u, v, face) => (face * s < 0 ? (Math.floor(v * 5) & 1 ? FOLD : SKY) : NIGHT));
      // Its hem, and the short strokes along two of the folds.
      for (let i = 0; i < 26; i++) { const u = (i + 0.5) / 26, p = f(u, 1), q = f(u + 0.02, 1); kite(c, [p[0], p[1] + 1.2, p[2] + 1.2], [q[0], q[1] + 1.2, q[2] + 1.2], [p[0], p[1] - 1.6, p[2] + 1.2], [q[0], q[1] - 1.6, q[2] + 1.2], i & 1 ? CREAM : DEEP); }
      for (const v of [0.42, 0.8]) for (let i = 0; i < 24; i++) { const u = 0.2 + (i / 24) * 0.78, p = f(u, v), l = (1.2 + 2.6 * hash(i, 41, v * 10)) * u; kite(c, [p[0], p[1], F + 6.4], [p[0] + 0.9, p[1], F + 6.4], [p[0] + s * 0.8, p[1] - l, F + 6.4], [p[0] + 0.9 + s * 0.8, p[1] - l, F + 6.4], DEEP); }
    }
    // Round the sides, and dark within: the crown stands out against the shade.
    for (const s of [-1, 1]) c.sheet(Object.assign(facet((u, v) => { const i = Math.round(u * 14); return [s * (WIDE + (i & 1 ? 1.4 : -0.6)), TOP - v * (32 + (i & 1 ? 3 : 0)), F + 2 - u * (F * 2 + 4)]; }, 14, 1), { exact: true }), 0.8, (u, _v, face) => (face * s < 0 ? (Math.floor(u * 14) & 1 ? FOLD : SKY) : NIGHT));
    c.sheet(Object.assign(facet((u, v) => [(u - 0.5) * WIDE * 2, TOP - v * 40, -F + 1], 1, 1), { exact: true }), 0.8, NIGHT);
  });
  // The curtain behind him.
  k.clay('curtain', { ...cloth, turn: 0.3 }, (c) => c.sheet(Object.assign(facet((u, v) => { const i = Math.round(u * 16); return [(u - 0.5) * 84, TOP - 30 - v * (TOP - 90), -F + 4 + (i & 1 ? 2 : -1)]; }, 16, 1), { exact: true }), 0.8, (u) => (Math.floor(u * 16) & 1 ? DEEP : FOLD)));
  for (const s of [-1, 1] as const) {
    const n = s > 0 ? 'drapeL' : 'drapeR';
    k.pivot(n, { parent: 'rig', at: [s * (W - 1), TOP - 30, F + 4], group: 'canopy' });
    k.clay(`${n}.s`, { parent: n, group: 'canopy', res: 1, shadow: false, turn: 0.3 }, (c) => {
      const f = (u: number, v: number): V3 => { const i = Math.round(u * 9), a = (u - 0.5) * 2, w = 6 + 5.4 * v ** 0.6; return [a * w + s * 1.5 * v, -v * (38 + 4 * Math.sin(i * 2.4 + s) + (i & 1 ? 3 : 0)), (1 - a * a) * 4 + (i & 1 ? 1.6 : -1.2) * (0.5 + v)]; };
      c.sheet(Object.assign(facet(f, 9, 3), { exact: true }), 0.8, (u, _v, face) => (face > 0 ? DEEP : Math.floor(u * 9) & 1 ? FOLD : SKY));
      for (const [x, y, q] of [[-3, -12, 3], [4, -20, 4], [-4.6, -27, 3.6], [5.4, -31, 2.6], [-0.6, -34, 3.8], [2, -5, 2]]) c.at([x * s, y, 8.4], [0, 0, x * 9], () => star(c, 6, q, q * 0.5, CREAM, 0xd5e6ec, 0.3));
      c.at([0, 0.5, 3], 0, () => { crate(c, 0, -1.6, 0, 13.4, 3.4, 8, { base: GOLD, top: 0xfbe28a, line: BRASS, dark: BRASS }); });
    });
  }
}

// ---- the sky on it
const N = 20, POLE = on(0, 292, F)[1];
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Star i of ring j. Each ring goes round by one step in a loop, so every star ends where the next one began. */
const light = (j: number, i: number, R: number, t: number) => { const q = i % N; return [((i + 0.62 * (hash(q, j, 1) - 0.5) + hash(j, 2)) / N) * 6.2832, R + 7 * (hash(q, j, 3) - 0.5), (0.46 + 0.6 * hash(q, j, 4) ** 1.3) * (1 + 0.14 * wave(t, 3 + (q % 3), hash(q, j, 6))), 60 * hash(q, j, 5)]; };
const placed = (j: number, i: number, R: number, t: number) => { const A = light(j, i, R, t), [a, r, s, turn] = light(j, i + 1, R, t).map((v, m) => A[m] + (v - A[m]) * t); return { x: -Math.cos(a) * r, y: POLE + Math.sin(a) * r, s, turn }; };
/** 0 off the cloth … 1 well on it. */
const onSwag = (x: number, y: number) => { const u = Math.abs(x) / WIDE; return u > 1 ? 0 : Math.min(smooth(1.5, 6, TOP - y), smooth(2.5, 8, y - TOP + drop(u)), smooth(0, 5, WIDE - Math.abs(x))); };
const onBack = (x: number, y: number) => Math.min(smooth(38, 34, Math.abs(x)), smooth(44, 50, TOP - y), smooth(90, 100, y), smooth(14, 18, Math.abs(x)));
const STARS = ([[onSwag, [38, 48, 58, 68, 78], F + 7.4], [onBack, [32, 46, 60, 74, 88, 102, 116], -F + 8]] as const).flatMap(([where, rings, z], g) => rings.flatMap((R, q) => Array.from({ length: N }, (_, i) => ({ n: `star${g}.${q}.${i}`, j: g * 10 + q, i, R, z, where }))))
  .filter(({ j, i, R, where }) => Array.from({ length: 9 }, (_, m) => placed(j, i, R, m / 8)).some((p) => where(p.x, p.y) > 0));
function turnSky(r: Rig, t: number, flare: (d: number) => number): void {
  for (const { n, j, i, R, z, where } of STARS) {
    const p = placed(j, i, R, t), q = where(p.x, p.y) * p.s * (1 + flare(R));
    r.show(n, q > 0.1); r.move(n, p.x, p.y, z); r.turn(n, 0, 0, p.turn); r.scale(n, q);
  }
}

// ---- the prince
/** In armour his shoulders are this much broader; the arms are set out in tick, so their aim is taken that much nearer. */
const BROAD = 3.2, S = 2.53, Z = 10, PLACE: Place = { at: [0, on(0, 255.4, Z)[1] - 97.5 * S, Z], scale: S };
const STAND: Pose = { ...POSES.stand, body: [0, 0, 0], head: [2, 0, 0], armL: [0, 0, 0], armR: [0, 0, 0] };
const aim = (x: number, y: number, z: number, dx: number): V3 => { const p = on(x, y, z); return [p[0] + dx * S, p[1], p[2]]; };
/** The wand's place in his fist, and how it stands: `up` = lifted by so much. */
const pose = (up: number, lean = 0): Pose => {
  const p = { ...STAND, body: [0, 0, lean] as V3, head: [2, 0, -lean] as V3 };
  return reach(reach(p, PLACE, 'handR', aim(-59 + up * 0.15, 162 + up, F - 2, BROAD), { grip: [-0.13 + 0.008 * up, 1, 0.2], bend: [-0.8, 0, -0.6] }), PLACE, 'handL', aim(53, 159.5, F - 4, -BROAD), { grip: [1, 0.1, 0.3], bend: [0.8, 0, -0.6] });
};
const POSE = pose(0);

/** Mail: rows of pale links on the dark. */
const mail = (x: number, y: number, z: number) => { if (y < 17) return 0x2c2938; const row = Math.floor(y / 1.5 + 60), u = (Math.atan2(x, z) * 8 + (row & 1) * 0.8) / 1.6; return y / 1.5 + 60 - row < 0.42 && u - Math.floor(u) < 0.55 ? 0x9d9ab0 : 0x2c2938; };
/** Signs of the zodiac and of the planets, in lines. −1…1 both ways. */
const seg = (x: number, y: number, a: P2, b: P2) => { const [ux, uy] = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy))); return Math.hypot(x - a[0] - ux * t, y - a[1] - uy * t); };
const rings = (x: number, y: number, r: number) => Math.abs(Math.hypot(x, y) - r);
const SIGNS: ((x: number, y: number) => number)[] = [
  (x, y) => Math.min(rings(x, y - 0.25, 0.55), seg(x, y, [0, -0.3], [0, -0.95])),
  (x, y) => Math.min(seg(x, y, [0, 0.8], [-0.75, -0.6]), seg(x, y, [0, 0.8], [0.75, -0.6]), seg(x, y, [-0.75, -0.6], [0.75, -0.6])),
  (x, y) => Math.abs(Math.max(Math.abs(x), Math.abs(y)) - 0.62),
  (x, y) => Math.min(seg(x, y, [0, -0.95], [0, 0.1]), seg(Math.abs(x), y, [0, 0.1], [0.65, 0.85])),
  (x, y) => Math.min(seg(Math.abs(x), y, [0, 0.85], [0.6, 0]), seg(Math.abs(x), y, [0.6, 0], [0, -0.85])),
  (x, y) => Math.min(seg(Math.abs(x), y, [0.36, -0.75], [0.36, 0.75]), seg(x, Math.abs(y), [-0.8, 0.85], [0.8, 0.85])),
];
/**
 * The moon on his shoulder: a thin crescent of gold, and in it a blue face in profile that looks up and outward, as on the card.
 * Drawn for his left shoulder, crown to the neck: [out from the neck, up].
 */
const arc = (r: number, y: number, a0: number, a1: number): P2[] => Array.from({ length: 13 }, (_, i): P2 => { const a = (a0 + ((a1 - a0) * i) / 12) / 57.3; return [Math.cos(a) * r, y - Math.sin(a) * r]; });
const CRESCENT: P2[] = [...arc(9.6, 0, -22, 202), ...arc(9.5, 2.1, 188, -8)];
const FACE: P2[] = [
  [-8.6, 2.4], [-7, 4], [-4.6, 5], [-2, 4.8], [-0.5, 4], [0, 3.4], [0.8, 3.7], [2.8, 6], [3.5, 5.8], [3.6, 3.5], [4.4, 4.3], [4.9, 3.9], [4.7, 2.8], [5.6, 3.4], [6.1, 2.8], [5.9, 1.9], [7, 2.6], [7.9, 1.9], [8.4, 0.4],
  ...arc(8.4, 0.6, 20, 160),
];
/** A long cuff of white steel: narrow at the wrist, spread like a fan past the elbow. */
function cuff(c: Clay, s: 1 | -1): void {
  const FL = 16, f = (u: number, v: number): V3 => { const i = Math.round(u * FL), a = (i / FL) * 6.2832, inn = Math.max(0, -Math.sin(a) * s), r = (3.6 + 3.9 * v ** 1.4) * (1 - 0.3 * inn * v) + (i & 1 ? 0.7 : -0.35) * v; return [Math.sin(a) * r + s * 1.4 * v, -15.6 + v * (16.4 - 4 * inn) + (i & 1 ? 1.4 : 0) * v * v, Math.cos(a) * r - 0.6 * v]; };
  c.metal(() => c.sheet(Object.assign(facet(f, FL, 2), { exact: true }), 0.6, (u, _v, face) => (face < 0 ? 0x4c7690 : Math.floor(u * FL) & 1 ? 0xb4d2df : PALE)));
  c.plate([[-17.4, 4.1, 4.3], [-14.8, 3.9, 4.1]], STEEL, { n: 8, turn: 22.5 });
  // Straps on the inside of the arm.
  c.tint(() => { for (const y of [-12, -9.4, -6.8]) c.box(-s * 5, y, 2, 4, 0.7, 9, 0, DARK); });
}
function prince(k: Kit): void {
  person(k, 'p', POSE, {
    ...PLACE, parent: 'rig', skin: 0xe2a068, face: { mood: 'calm', gaze: true, brow: 0x5a3422 }, hair: { style: 'locks', color: HAIR, light: LIGHT, len: 1 },
    top: { color: 0x2c2938, sleeves: 'tight', neck: 'none', paint: mail }, legs: { color: DARK, shoe: 'none' }, hands: { L: 'fist', R: 'fist' },
  });
  crown(k, 'crown', { kind: 'chariot', parent: 'p.skull' });
  // His hair falls in waves to the collar and turns out at the ends.
  k.clay('waves', { parent: 'p.skull', group: 'p.hair', res: 4, soft: 0.5, turn: 0.1 }, (c) => {
    for (const s of [-1, 1]) for (const [i, [x, z, y, out]] of [[6.2, 1.4, -2, 5.4], [6.8, -2, -3.4, 5.8], [5.6, -5.4, -4.2, 4.2], [2.4, -7.4, -4.8, 1.6]].entries())
      c.tube([[x * s, 13.5, z], [(x + 1.6) * s, 9.4, z + 0.5], [(x + 0.5) * s, 5, z], [(x + 2.2) * s, 0.8, z + 0.6], [(x + 1.2) * s, y + 1.2, z + 1], [(x + out) * s, y, z + 0.6]], [1.6, 2.1, 1.7, 2.1, 1.5, 0.2], i & 1 ? LIGHT : HAIR, 0.75);
  });
  const arm = { group: 'armour', res: 2, soft: 0.5 };
  k.clay('breast', { ...arm, parent: 'p.body' }, (c) => {
    /** Strokes that run from the waist out under the arms, broad at the side and thin in the middle, and an edge of gold. */
    const flutes = (x: number, y: number, z: number) => {
      const a = Math.abs(x), edge = y > 16 ? 12.6 - 0.62 * (y - 16) : 13; if (z > -1 && a > edge - 1.1) return GOLD;
      for (let i = 0; i < 5; i++) { const q = 7.4 + i * 1.95 + 0.026 * a * a; if (a > 2.4 + (i & 1) * 1.6 && Math.abs(y - q) < 0.12 + 0.036 * a) return 0x7d9a86; }
      return z > 0 && a / 6.6 + Math.abs(y - 14.6) / 2.6 < 1 ? 0xf3f2d6 : 0xc6d2aa;
    };
    c.metal(() => {
      c.plate([[5.4, 9.8, 8.4], [9, 11, 9.4], [17, 12.7, 11], [22, 10.6, 10], [27, 7.4, 7.6]], flutes, { n: 8, turn: 22.5 });
      c.plate([[3.8, 10, 8.6], [6, 9.8, 8.4]], 0x6fb0ca, { n: 8, turn: 22.5 });
      // The collar, and a bar of gold that closes the plate.
      c.at([0, 30, -0.4], [15, 0, 0], () => { c.plate([[-2.8, 9.2, 8.6], [0, 7.8, 7.6], [3.2, 7.2, 7]], 0x5fa3bf, { n: 10, turn: 18 }); c.cut(() => c.plate([[0.4, 6, 6], [4, 6.2, 6.2]], DARK, { n: 10, turn: 18 })); });
      c.box(0, 26.2, 8, 13, 1.5, 2.4, 0.2, GOLD); c.at([0, 26.2, 9.4], [0, 0, 45], () => c.box(0, 0, 0, 2.6, 2.6, 1.6, 0.2, GOLD));
    });
    c.at([0, 20.4, 11.4], [-13, 0, 0], () => { c.box(0, 0, 0, 6.8, 6.8, 2.6, 0, DARK); c.box(0, 0, 0.5, 5, 5, 2.6, 0, 0xfbf8f0); });
  });
  k.clay('belt', { ...arm, parent: 'p.hips', res: 2.4 }, (c) => c.at([0, 2.4, 0.4], [0, 0, -9], () => c.plate([[-2.5, 12.6, 10.8], [2.5, 12, 10.2]], (x, y, z) => {
    const a = (Math.atan2(x / 12.4, z / 10.6) / 6.2832) * 9 + 9.5, i = Math.floor(a), u = (a - i - 0.5) * 8.4, v = y;
    if (Math.abs(u) > 3.3 || Math.abs(v) > 1.7) return GOLD;
    return SIGNS[[3, 5, 1, 0, 4, 5, 3, 1, 4][i % 9]](u / 2, v / 1.5) < 0.2 ? GOLD : INK;
  }, { n: 9, turn: 90 })));
  k.clay('skirt', { ...arm, parent: 'p.hips', res: 2.2, turn: 0.2 }, (c) => {
    const P = 13, f = (u: number, v: number): V3 => { const i = Math.round(u * P * 2), a = (i / P / 2) * 6.2832 + Math.PI, r = 1 + (i & 1 ? 0.02 : -0.035) * (0.4 + v); return [Math.sin(a) * (12 + 3 * v) * r, 1.4 - 17 * v, Math.cos(a) * 9.6 * r]; };
    c.sheet(facet(f, P * 2, 2), 0.8, (u, v, face) => {
      if (face > 0) return INK;
      const w = u * P, i = Math.floor(w), x = (w - i - 0.5) * 6.6, y = v * 17 - 3.4, row = Math.floor(y / 6);
      return Math.abs(x) > 2.95 ? 0x7fb2ca : row >= 0 && SIGNS[Math.floor(hash(i, row, 51) * 6)](x / 1.75, -(y - row * 6 - 3) / 1.75) < 0.17 ? 0xb9c6d0 : 0x26232f;
    });
  });
  for (const [q, s] of [['L', 1], ['R', -1]] as const) {
    k.clay(`moon${q}`, { ...arm, parent: 'p.body', group: `moon${q}`, res: 3 }, (c) => c.at([s * 15.8, 30.6, 6], [-8, s * 10, -34 * s], () => {
      /** A mark on the face: one edge, the other, colour, how far before the rest. */
      const lay = (p: readonly [P2, P2, P2, P2], col: number, z = 1.1) => { const [A, B, C, D] = p.map(([x, y]): V3 => [x * s, y, z]); kite(c, A, B, C, D, col); };
      c.prism(FACE.map(([x, y]): P2 => [x * s, y]), 'z', -1.6, 1, 0x62a9c4, 0.15); c.prism(CRESCENT.map(([x, y]): P2 => [x * s, y]), 'z', -1.4, 2, GOLD, 0.2);
      c.prism([...arc(8.6, 0.6, 24, 150), ...arc(8.4, 2.4, 146, 28)].map(([x, y]): P2 => [x * s, y]), 'z', 0, 1.15, 0x4a8fac);
      // The eye, the brow, the wing of the nose, the mouth.
      lay([[-0.9, 2.7], [0.6, 2.4], [-0.6, -0.2], [-0.4, -0.2]], INK); lay([[-2.6, 3.7], [-1.9, 3.5], [-2.5, 0], [-2.2, 0]], INK);
      lay([[2.7, 3.7], [3.4, 3.8], [2.2, 2.8], [2.5, 2.5]], INK); lay([[4.4, 3.2], [5, 3.1], [3.8, 0.6], [4.1, 0.5]], INK);
    }, 0.82));
    // Four lames down the upper arm, each over the next.
    k.clay(`lames${q}`, { ...arm, parent: `p.arm${q}`, res: 1 }, (c) => c.metal(() => {
      for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) {
        const p = (m: number, y: number, r: number): V3 => { const a = ((m - 3) * 36 * Math.PI) / 180; return [s * (0.4 + Math.cos(a) * r), y, Math.sin(a) * r * 1.08]; }, y = -4 - i * 3.3, [a, b] = s > 0 ? [j + 1, j] : [j, j + 1];
        kite(c, p(a, y - 3.6, 5.7), p(b, y - 3.6, 5.7), p(a, y, 4.6), p(b, y, 4.6), i & 1 ? PALE : STEEL); kite(c, p(a, y - 4.1, 5.72), p(b, y - 4.1, 5.72), p(a, y - 3.6, 5.72), p(b, y - 3.6, 5.72), 0x41647c);
      }
    }));
    k.clay(`cuff${q}`, { ...arm, parent: `p.fore${q}`, group: `cuff${q}` }, (c) => cuff(c, s));
  }
  // The wand: a blue staff, a bud of gold at its tip.
  k.pivot('grip', { ...level('p', POSE, PLACE, 'handR', [0, -4.6, 0], [11.5, 0, 7.4]) });
  k.clay('wand', { parent: 'grip', group: 'wand', res: 3, soft: 0.4, shadow: false }, (c) => {
    c.metal(() => { c.plate([[-7, 0.75, 0.75], [32, 1.05, 1.05]], 0x5b9db8, { n: 6 }); c.plate([[31.4, 1.7, 1.7], [33, 1.9, 1.9]], STEEL, { n: 6 }); });
    c.plate([[33, 1.2, 1.2], [35.4, 2.2, 2.2], [38, 1.5, 1.5], [41.8, 0.15, 0.15]], 0xf3a83a, { n: 6 });
  });
  // A gleam at its tip, for the moment he lifts it.
  k.clay('gleam', { parent: 'grip', at: [0, 38, 2.6], ink: false, shadow: false, res: 1 }, (c) => c.glow(6, () => star(c, 4, 9, 1, 0xffffff, 0xfff3c4, 0.2)));
}

// ---- his land
const bank = (x: number) => -196 + 26 * (noise(x / 160, 3) - 0.5), shore = (x: number) => -770 + 60 * (noise(x / 220, 9) - 0.5);
const ground = (x: number, z: number) => { const a = smooth(bank(x) - 16, bank(x), z), b = smooth(shore(x), shore(x) - 40, z); return -14 + (G + 14) * Math.max(a, b) + 3 * (noise(x / 60, z / 60) - 0.5) * smooth(-120, -160, z); };

/** [time, how hard it pulls] for either; then the wand: it dips a little before it rises. */
const BLACK = [[0, 0], [0.1, 0], [0.19, 1], [0.25, 0.94], [0.33, 0.2], [0.46, 0.2], [0.53, 1], [0.6, 0.96], [0.68, 0], [1, 0]] as const, WHITE = [[0, 0], [0.27, 0], [0.36, 1], [0.44, 0.8], [0.53, 1], [0.6, 0.96], [0.69, 0], [1, 0]] as const;
const WAND = [[0, 0], [0.545, 0], [0.555, -0.12], [0.6, 1], [0.78, 1], [0.9, 0], [1, 0]] as const;
const force = (t: number, k: readonly (readonly [number, number])[]) => keys(t, k as unknown as [number, number][])[0];

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xf9ee9c], [0, 0xf9e97e], [0.2, 0xf7e05a], [0.6, 0xf3d244], [1, 0xe9ba38]] });
    k.light({ dir: [-0.44, 0.6, 0.7], tones: 'day', ink: 0.65, area: { r: 220, at: [0, 140, -20] }, fog: { color: 0xf5e88c, near: 1100, far: 4200, max: 0.5 } });
    k.world({ eye: [-14, 158, 540], at: [0, 172, -30], fit: [236, 345], yaw: 40, pitch: [-8, 34] });

    k.land({ rect: [-1700, -1800, 1700, -690], cell: 26, texel: 4, height: ground, color: (x, z) => (noise(x / 90, z / 50) > 0.56 ? 0xb4b45c : 0x9fa850) });
    k.land({ rect: [-1500, -240, 1500, 330], cell: 14, texel: 1.5, height: ground, color: (x, z) => {
      const cx = Math.floor(x / 26), cz = Math.floor(z / 15), u = x - cx * 26 - 3 - 8 * hash(cx, cz, 1), v = z - cz * 15 - 4 - 6 * hash(cx, cz, 2);
      if (hash(cx, cz, 3) > 0.74 && u > 0 && u < 5 + 9 * hash(cx, cz, 4) && v > 0 && v < 1.5) return 0x7a943e;
      return z < bank(x) + 5 ? 0xd8c46e : noise(x / 46, z / 30) > 0.55 ? 0xb0bf56 : 0x98ae4c;
    } });
    k.water({ y: 2, rect: [-1500, -830, 1500, -170], colors: [0x5a9ec4, 0x7cb8d6, 0xeaf3f0], flow: [1.4, 0], scale: 7, swell: 0.5, shine: 0.3 });
    castle(k, 'townL', 'major-07L', { at: [-226, G, -1290], scale: 1.8, shade: 0.6 }); castle(k, 'townR', 'major-07R', { at: [232, G, -1290], scale: 2.1, shade: 0.6 });
    // Its wall runs on to both sides, for whoever steps in and looks round.
    for (const [i, [x, z, s]] of [[-410, -1310, 2.1], [420, -1300, 1.9], [-62, -1330, 1.9], [70, -1350, 1.7], [-590, -1350, 1.8], [600, -1340, 2]].entries()) k.again(`town${i}`, i % 2 ? 'townL' : 'townR', { at: [x, G, z], scale: s });
    [[-196, 46], [-150, 38], [150, 40], [204, 50], [-262, 52], [262, 44], [-330, 48], [330, 52], [-420, 44], [430, 50]].forEach(([x, h], i) => { const at: V3 = [x, G - 3, -800 - 20 * hash(i, 61)]; if (i > 1) k.again(`tree${i}`, `tree${i % 2}`, { at, scale: h / 42 }); else roundTree(k, `tree${i}`, { at, h: 42, w: 50, trunk: 0.06, far: true, seed: i + 3, shade: 0.7 }); });

    k.pivot('rig', { at: RIG });
    car(k); canopy(k); prince(k);
    STARS.forEach(({ n }, i) => { const o = { parent: 'rig', group: 'stars', ink: false, shadow: false, turn: -1 }; if (i) k.copy(n, STARS[0].n, o); else k.clay(n, { ...o, res: 1 }, (c) => c.glow(1, () => star(c, 6, 6.6, 3.3, CREAM, 0xd9e8ee, 0.4))); });

    sphinx(k, 'black', { at: [-68, G, 16], scale: 1.96, skin: 0x2f2a39, body: 36 });
    sphinx(k, 'white', { at: [65, G, 16], scale: 1.96, body: -36 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), b = force(t, BLACK), w = force(t, WHITE), up = force(t, WAND);
    // The car gives a little to each, forward and round; its wheels roll just as far as it goes.
    const go = 2.2 * Math.max(b, w), yaw = 1.1 * (b - w);
    r.move('rig', 0, 0, go); r.turn('rig', 0, yaw, 0.25 * (b - w));
    for (const [n, s] of [['wheelL', 1], ['wheelR', -1]] as const) r.turn(n, ((go - s * 1.6 * (b - w)) / WHEEL) * 57.3, 0, 0);
    for (const [n, s, p] of [['black', -1, b], ['white', 1, w]] as const) {
      moveSphinx(r, n, t, { look: p > 0.35 ? s : 0, turn: s * 36 * p, phase: s * 0.06 });
      const br = wave(t + s * 0.06, 2);
      r.move(`${n}.bust`, s * 2.4 * p, 0.35 * br + 1.6 * p, 0); r.turn(`${n}.bust`, 0.8 * br - 5 * p, s * 12 * p, -s * 6 * p);
      for (const q of ['L', 'R']) r.turn(`${n}.arm${q}`, 5 * p, -s * 9 * p, s * 6 * p);
      r.scale(`${n}.lion`, 0.87);
      // Both tails stand up between the two, before the stone.
      r.turn(`${n}.tail`, 0, (s < 0 ? 117 : 0) + 5 * wave(t, 2, 0.3) + 16 * p * wave(t, 8), 3 * wave(t, 2, 0.1) + 8 * p * wave(t, 8, 0.2));
    }
    idle(r, 'p', t, { calm: 0.4, beats: 2 }); strike(r, 'p', POSE, pose(4.6 * up, 0.8 * (b - w))); r.move('p.armL', BROAD, 0, 0); r.move('p.armR', -BROAD, 0, 0);
    look(r, 'p', b > 0.6 && t < 0.27 ? -1 : t > 0.33 && t < 0.42 ? 1 : 0, Math.abs(t - 0.82) < 0.012);
    for (const [n, q] of [['drapeL', 0], ['drapeR', 0.3]] as const) r.turn(n, 2.4 * wave(t, 2, q), 0, 1.8 * wave(t, 2, q + 0.2) - yaw * 1.6);
    const gl = Math.sin(Math.PI * smooth(0.585, 0.655, t)); r.show('gleam', gl > 0.05); r.scale('gleam', gl); r.turn('gleam', 0, 0, 40 * (t - 0.62) * 10);
    // When the wand goes up, light runs outward over the stars.
    turnSky(r, time, (R) => 0.75 * Math.exp(-(((time - 0.6 - R * 0.0009) / 0.028) ** 2)));
  },
  audio: { root: 'D3', scale: 'major', space: 0.5, layers: [{ type: 'march', gain: 0.24 }, { type: 'stream', gain: 0.3 }, { type: 'breeze', gain: 0.2 }], events: [{ type: 'lion', gain: 0.42, at: [0.115, 0.285] }, { type: 'creak', gain: 0.6, at: [0.115, 0.285, 0.475] }, { type: 'sparkle', gain: 0.23, at: 0.59 }, { type: 'trumpet', gain: 0.24, at: 0.6 }, { type: 'thud', gain: 0.24, at: 0.68 }, { type: 'knock', gain: 0.16, at: 0.68 }] },
});
