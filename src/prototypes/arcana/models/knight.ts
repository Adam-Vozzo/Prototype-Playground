/** Plate armour in the manner of the Knight of Swords: scalloped shoulders, raised visor, red plume and cape. */
import type { Clay, V3 } from '../engine/clay';
import { curve } from '../engine/clay';
import { R, mix } from '../engine/color';
import { defineScene, wave, type Kit, type Rig } from '../engine/kit';
import { hand, head, skeleton, type Face, type Pose } from './figure';
import { sword } from './props';

export interface Plate {
  steel?: number; trim?: number;
  /** Surcoat and its lining. */
  cloth?: number; clothDark?: number;
  /** Little figures woven into the surcoat. */
  charge?: number;
  cape?: number; lining?: number;
  plume?: number;
  face?: Face;
  /** Sleeve on the rein arm. */
  sleeve?: number;
}

/** Swallows in flight, the suit's sign of air and mind. o = body, x = shade. Alternate rows fly the other way. */
const SWALLOW = [
  '..o.......o..',
  '..oo.....oo..',
  '...ooo.ooox..',
  '....ooooox...',
  '.oo..oooo....',
  '.*oooooooo...',
  '..oooooooooo.',
  '....xxxx..ooo',
  '...........oo',
];
const birdsOn = (base: number, ink: number, eye: number) => (u: number, v: number): number => {
  const row = Math.floor(v), a = u + (row & 1) * 0.5, f = a - Math.floor(a), x = Math.floor((row & 1 ? 1 - f : f) * 17) - 2, y = 10 - Math.floor((v - row) * 13);
  const c = SWALLOW[y]?.[x];
  return c === 'o' ? ink : c === 'x' ? mix(ink, 0x101828, 0.35) : c === '*' ? eye : base;
};

function torso(c: Clay, p: Required<Omit<Plate, 'face'>>): void {
  const { steel, trim, cloth, clothDark, charge } = p, birds = birdsOn(cloth, charge, trim);
  const coat = (x: number, y: number, z: number) => birds((Math.atan2(x, z) / Math.PI) * 3.5 + 0.25, y / 7.2 + 0.42);
  c.lathe(0, 0, 0, [[-6, 10.8], [0, 9.6], [6, 9.6], [14, 11.6], [22, 12.2], [28, 10.6], [32, 6.5]], coat, { sz: 0.8, r: 0.3 });
  c.metal(() => {
    // Breastplate with a keel, then three hip lames under the belt.
    c.soft(2.5, () => { c.lathe(0, 0, 0.6, [[14, 11.4], [20, 12.8], [27, 11.4], [32.5, 6.6]], steel, { sz: 0.84, r: 0.4 }); c.limb([0, 14, 9.0], [0, 27, 9.6], 0.8, 1.2, steel); });
    c.cut(() => { for (const y of [17.2, 18.3]) c.ring(0, y, 0.6, 13.5, 0.35, 'y', 0); });
    c.lathe(0, 0, 0.6, [[13.2, 11.7], [14.6, 11.9]], trim, { sz: 0.84, r: 0.35 });
    c.lathe(0, 0, 0, [[2.6, 10.5], [5.2, 10.5]], trim, { sz: 0.8, r: 0.4 });
    c.ball(0, 3.9, 8.6, [2.1, 2.1, 1], trim);
    for (let i = 0; i < 2; i++) c.lathe(0, 2.2 - i * 2.7, 0, [[-2.9, 12.0 + i * 1.0], [0, 10.7 + i * 0.95]], steel, { sz: 0.84, r: 0.25 });
    c.lathe(0, -3.2, 0, [[-0.7, 13.1], [0.3, 12.8]], trim, { sz: 0.84, r: 0.3 });
    c.lathe(0, 0, -0.4, [[31, 7.4], [34, 5.4], [37.4, 5.0], [38, 5.5]], steel, { sz: 0.95, r: 0.3 });
    c.ring(0, 38, -0.4, 5.3, 0.55, 'y', trim);
  });
  c.limb([0, 28, 0], [0, 36, -0.8], 6, 3.4, clothDark);
}

function shoulder(c: Clay, s: 1 | -1, p: Required<Omit<Plate, 'face'>>): void {
  const { steel, trim, sleeve } = p;
  c.metal(() => {
    // A fluted shell over the shoulder. Carved before the arm goes in, so the arm stays whole.
    c.ball(0.6 * s, 0.6, 0, [6.9, 7.0, 7.2], steel);
    c.cut(() => { c.box(0, -9.6, 0, 20, 10, 20, 0.5, 0); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.7; c.limb([5.4 * s, 4.6, 0], [(1.6 + 5.6 * Math.cos(a)) * s, -4.4 + Math.abs(a) * 0.6, 8.2 * Math.sin(a)], 0.2, 0.62, 0); } });
    c.lathe(0.5 * s, 0, 0, [[-5.0, 7.2], [-3.8, 7.3]], trim, { r: 0.35 });
    for (let i = 0; i < 2; i++) c.lathe(0.3 * s, -5.2 - i * 2.4, 0, [[-2.5, 6.2 - i * 0.6], [0, 5.9 - i * 0.6]], steel, { r: 0.2 });
    c.ball(5.8 * s, 3.6, 0, 1.5, trim);
    if (s < 0) c.limb([0, -4, 0], [0, -17, 0], 4.7, 4.1, steel);
  });
  c.limb([0, -1, 0], [0, -19, 0], 4.3, 4.1, s > 0 ? sleeve : 0x3a3f4c);
}

function forearm(c: Clay, s: 1 | -1, p: Required<Omit<Plate, 'face'>>): void {
  const { steel, trim, sleeve } = p;
  if (s > 0) {
    // The rein arm: a padded red sleeve gathered at the wrist.
    c.soft(1.6, () => { c.ball(0, 0, 0, 4.4, sleeve); c.limb([0, -1, 0], [0, -13.5, 0], 4.5, 5.0, (_x, y) => (Math.sin(y * 1.25) > 0.82 ? mix(sleeve, 0x2a0a14, 0.35) : sleeve)); });
    c.metal(() => c.lathe(0, 0, 0, [[-17.4, 3.5], [-14.6, 5.0]], trim, { r: 0.4 }));
    return;
  }
  c.metal(() => {
    c.ball(0, 0, 0, [4.7, 4.9, 4.9], steel);
    c.ring(0, 0, 0, 4.7, 0.55, 'x', trim);
    c.ball(-3.6, 0.3, -1.5, [1.4, 4.4, 4.6], steel);
    c.ball(-4.6, 0.3, -1.5, 1.3, trim);
    c.soft(1, () => c.lathe(0, 0, 0, [[-15, 3.2], [-9, 4.0], [-2, 4.4]], steel, { r: 0.3 }));
    c.cut(() => { for (const x of [-1.5, 1.5]) c.limb([x, -4, 4.7], [x * 0.7, -13, 3.7], 0.3, 0.25, 0); });
    c.lathe(0, 0, 0, [[-17.6, 4.0], [-15.2, 3.3]], trim, { r: 0.35 });
  });
}

function thigh(c: Clay, s: 1 | -1, p: Required<Omit<Plate, 'face'>>): void {
  const { steel, trim, cloth, charge } = p, birds = birdsOn(cloth, charge, trim);
  c.limb([0, 2, 0], [0, -THIGH_L, 0], 7.0, 4.8, 0x3a3f4c);
  c.metal(() => {
    c.soft(1, () => c.limb([0.4 * s, -3, 1.2], [0, -25, 0.9], 7.3, 5.3, steel));
    c.cut(() => { for (const x of [-2.6, 0, 2.6]) c.limb([x, -5, 8.6], [x * 0.7, -23, 6.6], 0.4, 0.3, 0); });
    c.lathe(0, -21, 0.9, [[-1, 5.9], [0.6, 6.0]], trim, { r: 0.35 });
  });
  // The surcoat falls over the thigh in pleats, hemmed with gold.
  c.lathe(0, 0, 0.6, [[-17, 9.6], [-8, 8.9], [2, 7.8]], (x, y, z) => (y < -15.6 ? trim : birds((Math.atan2(x, z) / Math.PI) * 3 + 0.5, y / 7.2 + 0.1)), { folds: [8, 0.16, s, 1.2], r: 0.4 });
}
const THIGH_L = 29;

function shin(c: Clay, s: 1 | -1, p: Required<Omit<Plate, 'face'>>): void {
  const { steel, trim } = p;
  c.metal(() => {
    c.ball(0, 0, 0.8, [5.5, 5.8, 5.9], steel);
    c.cut(() => { for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.4; c.limb([0, 0, 6.9], [6 * Math.sin(a), 6 * Math.cos(a) * 0.9, 3.2], 0.25, 0.5, 0); } });
    c.ball(0, -0.2, 6.5, 1.3, trim);
    c.ball(4.4 * s, 0, -0.8, [1.3, 4.6, 5.2], steel);
    c.soft(1.5, () => { c.lathe(0, 0, 0, [[-26, 3.3], [-20, 3.6], [-10, 5.0], [-4, 4.7]], steel, { r: 0.3 }); c.ball(0, -10, -1.4, [4.2, 6.4, 4.4], steel); });
    c.limb([0, -5, 5.0], [0, -25, 3.3], 0.75, 0.5, trim);
    c.lathe(0, 0, 0, [[-27.4, 4.2], [-25.6, 3.7]], trim, { r: 0.35 });
  });
}

function sabaton(c: Clay, p: Required<Omit<Plate, 'face'>>): void {
  const { steel, trim } = p;
  c.metal(() => {
    c.soft(2.4, () => { c.ball(0, 0, 0, [3.6, 3.8, 3.9], steel); c.limb([0, -2.6, -1], [0, -3.4, 8], 3.0, 2.6, steel); c.limb([0, -3.4, 8], [0, -2.4, 17], 2.4, 0.5, steel); });
    c.cut(() => { for (let i = 0; i < 5; i++) c.ring(0, -3.2, 3 + i * 2.5, 3.9 - i * 0.32, 0.32, 'z', 0); });
    c.limb([0, -1.5, -3.5], [0, -0.6, -9], 0.8, 0.5, trim);
    c.ring(0, -0.4, -10.6, 1.9, 0.5, 'x', trim);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; c.limb([0, -0.4 + Math.sin(a) * 1.9, -10.6 + Math.cos(a) * 1.9], [0, -0.4 + Math.sin(a) * 3.3, -10.6 + Math.cos(a) * 3.3], 0.5, 0.15, trim); }
  });
}

function helm(c: Clay, p: Required<Omit<Plate, 'face'>>): void {
  const { steel, trim } = p;
  // Skull with a long neck guard, open at the face.
  c.metal(() => {
    c.soft(2.4, () => { c.ball(0, 11.6, -1.4, [7.5, 7.7, 8.6], steel); c.limb([0, 6.5, -4.2], [0, 1.2, -7.0], 6.4, 6.0, steel); c.ball(0, 2.4, -10.6, [5.6, 2.4, 4.4], steel); });
    c.soft(2, () => c.mirror(() => c.ball(5.6, 5.2, 1.4, [1.7, 4.6, 4.2], steel)));
    c.soft(0.8, () => c.cut(() => { c.ball(0, 7.4, 8.6, [5.2, 6.6, 7.4], 0); c.limb([0, 5, -1], [0, -9, -1.5], 4.9, 5.6, 0); }));
    // Comb over the crown.
    c.tube([[0, 16.5, 5.2], [0, 19.4, 0], [0, 18.0, -6], [0, 11.5, -10.2]], [0.7, 1.05, 1.05, 0.6], trim);
    c.mirror(() => c.tube([[2.6, 0.2, 4.6], [5.6, 2.2, 4.6], [6.4, 6.6, 4.4]], 0.5, trim));
  });
  c.cut(() => c.ball(0, 9.2, 1.4, [5.9, 6.4, 6.6], 0));
  c.metal(() => c.mirror(() => {
    c.at([7.9, 11.0, 0.2], 0, () => { c.ball(0, 0, 0, [0.9, 1.3, 1.3], trim); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; c.ball(-0.2, Math.sin(a) * 1.9, Math.cos(a) * 1.9, [0.6, 1.0, 1.0], trim); } });
    c.limb([0, 17.4, -6.4], [0, 20.4, -8.2], 1.5, 1.1, trim);
  }));
}

/** The visor: a pointed beak with sight slits. Origin at its hinge, closed when unrotated. */
function visor(c: Clay, p: Required<Omit<Plate, 'face'>>): void {
  const { steel, trim } = p, dark = 0x2a2c3a;
  c.metal(() => {
    c.soft(3, () => { c.ball(0, 0.6, 2.0, [8.2, 5.0, 7.8], steel); c.limb([0, 0.4, 7], [0, -0.6, 14.2], 4.2, 0.7, steel); });
    c.cut(() => { c.box(0, -7.2, 2, 30, 10, 40, 0.5, 0); c.box(0, 2, -6.4, 30, 20, 9, 0.5, 0); });
    c.soft(1.5, () => c.cut(() => { c.ball(0, -0.6, 1.4, [7.1, 4.3, 6.9], dark); c.limb([0, -1.4, 6], [0, -1.8, 11.6], 3.1, 0.5, dark); }));
    c.mirror(() => c.cut(() => { c.limb([1.8, 2.7, 9.4], [6.6, 2.4, 5.4], 0.42, 0.42, dark); for (let i = 0; i < 3; i++) c.ball(1.5 + i * 0.9, 0.0, 11.4 - i * 1.3, 0.42, dark); }));
    c.tube([[-8.0, -2.1, 1.6], [-5.6, -2.2, 7.6], [0, -2.4, 14.0], [5.6, -2.2, 7.6], [8.0, -2.1, 1.6]], 0.5, trim);
  });
}

/** One long ostrich feather from the origin back along −z: a quill with soft, notched barbs. */
function feather(c: Clay, len: number, w: number, lift: number, col: number, bend = 0): void {
  const spine: V3[] = [[0, 0, 0], [bend * 0.3, lift * 0.8, -len * 0.3], [bend, lift, -len * 0.66], [bend * 1.6, lift * 0.55, -len]];
  c.sheet((u, v) => {
    const q = curve(spine, v * 3), a = (u - 0.5) * 2, W = w * (0.18 + 0.82 * Math.sin(Math.PI * Math.min(1, v * 0.86 + 0.04)) ** 0.8), s = Math.abs(a);
    return [q[0] + a * W * 0.35 + s * s * 1.2, q[1] + a * W - s * W * 0.12, q[2] - s * W * 0.75 - Math.sin(v * 30) * s * 0.6];
  }, (u, v) => { const a = Math.abs(u - 0.5) * 2, notch = Math.sin(v * 37 + (u > 0.5 ? 1.3 : 0)); return a > 0.62 && notch > 0.55 ? 0 : 1.5 - a * 0.7; },
  (u, v) => { const a = Math.abs(u - 0.5) * 2, barb = Math.sin(v * 74 - a * 5); return a < 0.1 ? mix(col, 0xf6dca8, 0.6) : barb > 0.55 ? mix(col, 0x3a0a18, 0.16) : mix(col, 0xff9a78, 0.2 * a); });
}

/** A rider or standing knight in full plate. Joints as in figure.ts, plus `.cape`, `.plume0-2`, `.sword`. */
export function knight(k: Kit, n: string, pose: Pose, o: { at?: V3; rot?: V3; scale?: number; parent?: string; seated?: boolean;
  /** Size of the sword. */
  sword?: number; group?: string; capeAlong?: V3 } & Plate = {}): void {
  const p = { steel: 0xaab9c6, trim: 0xdcae48, cloth: R.red[1], clothDark: R.crimson[0], charge: 0x7fb4b4, cape: R.crimson[2], lining: R.crimson[0], plume: 0xe04a30, sleeve: 0xb4342c, ...o };
  const g = o.group ?? n, part = (joint: string, res: number, draw: (c: Clay) => void, x: object = {}) => k.clay(`${n}.${joint}.s`, { parent: `${n}.${joint}`, group: g, res, ...x }, draw);
  skeleton(k, n, pose, { at: o.at, rot: o.rot, scale: o.scale, parent: o.parent, seated: o.seated, group: g });
  part('body', 1.7, (c) => torso(c, p));
  k.clay(`${n}.face`, { parent: `${n}.head`, group: g, res: 2.8 }, (c) => head(c, { mouth: 0.75, mood: -1, eyes: 1, strong: true, skin: 0xe0a87a, ...o.face }));
  k.clay(`${n}.helm`, { parent: `${n}.head`, group: `${g}.helm`, res: 2.2 }, (c) => helm(c, p));
  k.clay(`${n}.visor`, { parent: `${n}.head`, at: [0, 12.6, 0.6], rot: [-48, 0, 0], group: `${g}.helm`, res: 2.2 }, (c) => visor(c, p));
  for (const [s, x] of [['L', 1], ['R', -1]] as const) {
    part(`arm${s}`, 1.8, (c) => shoulder(c, x, p));
    part(`fore${s}`, 1.8, (c) => forearm(c, x, p));
    part(`leg${s}`, 1.6, (c) => thigh(c, x, p));
    part(`shin${s}`, 1.6, (c) => shin(c, x, p));
    part(`foot${s}`, 1.6, (c) => sabaton(c, p));
  }
  part('handR', 2.4, (c) => hand(c, -1, 'grip', 0xe0a87a));
  part('handL', 2.2, (c) => hand(c, 1, 'grip', 0x6e2a22));
  k.pivot(`${n}.sword`, { parent: `${n}.handR`, at: [0, -5, 0], rot: [90, 0, 0] });
  sword(k, `${n}.blade`, { parent: `${n}.sword`, rot: [0, 90, 0], group: `${g}.sword`, size: o.sword ?? 1, pop: true });
  // Three feathers, each with its own flutter.
  for (let i = 0; i < 3; i++) k.clay(`${n}.plume${i}`, { parent: `${n}.head`, at: [0, 20.2, -8], rot: [[24, 6, 4], [6, -8, -10], [40, 0, 14]][i] as unknown as V3, group: `${g}.plume`, res: 1.7, wave: { from: [0, 0, 0], along: [0, 0, -46], amp: [2.6, 3.6, 0], cycles: 3, waves: 1.1, phase: i * 0.31 } },
    (c) => feather(c, [50, 42, 34][i], [6.6, 5.8, 5.2][i], [10, 15, 3][i], [p.plume, mix(p.plume, 0x7a1424, 0.3), mix(p.plume, 0xf08050, 0.2)][i], [0, 3, -4][i]));
  // The cape: gathered round the neck, then flying.
  const along = o.capeAlong ?? [0, -8, -92];
  k.clay(`${n}.scarf`, { parent: `${n}.body`, group: `${g}.cape`, res: 1.6 }, (c) => c.soft(1.2, () => {
    for (let i = 0; i < 4; i++) c.tube([[-9.5 + i * 0.6, 31 + i * 0.9, -4], [-7.5, 31.5 + i * 1.2, 4.5 - i * 0.6], [0, 29.4 + i * 1.7, 8.0 - i * 0.9], [7.5, 31.5 + i * 1.2, 4.5 - i * 0.6], [9.5 - i * 0.6, 31 + i * 0.9, -4], [0, 33 + i, -7.4]], [1.9, 2.1, 2.0, 2.1, 1.9, 1.8], i & 1 ? mix(p.cape, 0x2a0a14, 0.2) : p.cape);
  }));
  const [ax, ay, az] = along;
  k.clay(`${n}.cape`, { parent: `${n}.body`, at: [0, 32, -5], group: `${g}.cape`, res: 1.2, wave: { from: [0, 0, 0], along, amp: [5, 8, 0], cycles: 2, waves: 1.35 } }, (c) => {
    c.sheet((u, v) => {
      const a = (u - 0.5) * 2, W = 13 + 24 * v ** 0.8, fold = Math.sin(a * 8.5 + v * 2.2) * (1.4 + 3.6 * v) + Math.sin(a * 3.1 - v * 4) * 3.2 * v;
      // Hangs as a curved sail: the middle rides high, the edges trail below.
      return [ax * v + a * W * 0.62 + fold * 0.35, ay * v + 9 * Math.sin(v * 2.6) - a * a * 6 * v - a * W * 0.55 + fold * 0.75, az * v - Math.abs(a) * 7 * v + Math.sin(a * 5) * 3 * v];
    }, 1.5, (u, v, side) => {
      const e = Math.min(Math.min(u, 1 - u) * (13 + 24 * v ** 0.8) * 2.1, (1 - v) * 98);
      if (e < 2.6) return p.trim;
      // Folds, drawn as a painter would: a dark valley, a light crest.
      const s = Math.sin((u - 0.5) * 17 + v * 2.2), c0 = side > 0 ? p.cape : p.lining;
      return v > 0.05 && s < -0.62 ? mix(c0, 0x2a0a2a, 0.38) : v > 0.12 && s > 0.86 ? mix(c0, 0xff7a5a, 0.3) : c0;
    });
  });
}

/** Breath and strain for a rider: call after posing. */
export function strain(r: Rig, n: string, t: number, beats: number): void {
  r.turn(`${n}.body`, 2.2 * wave(t, beats, 0.1), 1.2 * wave(t, beats, 0.35), 0);
  r.turn(`${n}.head`, -2.6 * wave(t, beats, 0.06), 0, 1.0 * wave(t, beats, 0.3));
  r.turn(`${n}.armR`, 3.2 * wave(t, beats, 0.18), 0, 1.6 * wave(t, 1));
  r.turn(`${n}.foreR`, -3 * wave(t, beats, 0.28), 0, 0);
  r.turn(`${n}.foreL`, -5 * wave(t, beats, 0.02), 0, 0);
}

export const CHARGE: Pose = {
  body: [24, 0, 0], head: [-16, 6, 0], armR: [-128, 0, -14], foreR: [-10, 0, 0], handR: [6, 0, 4],
  armL: [-26, 0, 12], foreL: [-62, 0, -14], handL: [0, 0, 0],
  legL: [-52, 0, 26], shinL: [44, 0, -12], footL: [4, 0, 0], legR: [-52, 0, -26], shinR: [44, 0, 12], footR: [4, 0, 0],
};
export const studio = defineScene({ loop: 4, build(k) {
  k.sky({ stops: [[-0.2, 0xcfcab4], [0.02, 0xdeddc8], [0.12, 0xa9bcc4], [0.3, 0x7295ac], [0.6, 0x47708f], [1, 0x2c5072]] });
  k.light({ dir: [-0.5, 0.8, 0.6], tones: 'day', area: { r: 120, at: [0, 60, 0] } });
  k.land({ rect: [-160, -120, 160, 120], color: 0xb39a70 });
  knight(k, 'k', CHARGE, { at: [0, 60, 0], rot: [0, -90, 0], seated: true });
}, tick(r, t) { strain(r, 'k', t, 4); }, audio: { layers: [] } });
