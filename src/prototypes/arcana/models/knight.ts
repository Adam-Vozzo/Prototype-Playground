/**
 * Plate armour for every armed figure in the deck. Drawn from the Knight of Swords: open helm with its visor
 * thrown up like a beak, one fluted shell on the shoulder, long plain greaves, pointed shoes, red surcoat
 * with grey-blue birds. Big flat planes and very few marks: steel is white, steel blue and near black.
 */
import type { Clay, P2, V3 } from '../engine/clay';
import { curve, facet, poly } from '../engine/clay';
import { mix } from '../engine/color';
import { defineScene, wave, type Kit, type Rig } from '../engine/kit';
import { skeleton, type Pose } from './figure';
import { sword } from './regalia';

export interface Plate {
  steel?: number;
  /** Surcoat, and the birds on it. */
  cloth?: number; charge?: number;
  cape?: number; lining?: number;
  plume?: number;
  /** Sleeve on the rein arm. */
  sleeve?: number;
  skin?: number;
  /** Rein hand. */
  glove?: number;
}
type Look = Required<Plate>;
const DARK = 0x2b2f42;

/** A bird on the wing, 13 long, flying toward +u. */
const BIRD = poly([[6.4, 0.8], [4.8, 2.5], [2.6, 2.1], [1.2, 5.2], [-2.6, 8.4], [-1.6, 4.6], [-2.2, 1.6], [-7.4, 2.8], [-5.8, 0.8], [-7, -1], [-1.6, -1.4], [3, -1]]);
/** Paint for cloth with a few birds on the sides: [z, y, size, climb in degrees]. */
const flock = (base: number, ink: number, at: readonly (readonly number[])[]) => (x: number, y: number, z: number): number => (Math.abs(x) > 3 && at.some(([a, b, k, t]) => {
  const u = (z - a) / k, v = (y - b) / k, C = Math.cos(t / 57.3), S = Math.sin(t / 57.3);
  return BIRD(u * C + v * S, v * C - u * S) < 0;
}) ? ink : base);

/** The face: a profile cut from a few planes. Hard brow, straight nose, jaw set. `cry` drops the jaw. Origin at the base of the skull, nose toward +z. */
function face(c: Clay, skin: number, cry: boolean): void {
  const j = cry ? 2.2 : 0;
  c.profile([[-4, 13.5], [4, 14.5], [5.9, 12.6], [6.3, 10.8], [5.4, 9.5], [5.8, 5.9], [6.6, 5.3], [6.0, 4.5], [6.4 - j * 0.4, 3.8 - j], [5.5 - j * 0.4, 2.9 - j], [6.1 - j * 0.6, 0.4 - j], [4.6 - j * 0.6, -0.9 - j], [0.4, 1 - j * 0.5], [-1.4, -6], [-5, -6]],
    (x, z) => Math.max(Math.abs(x) - 5, (Math.abs(x) - 5.2 + (z - 0.6) * 0.62) * 0.85), skin);
  c.profile([[4.4, 11], [6.2, 10.9], [8.9, 6.8], [8.4, 5.8], [4.8, 5.6]], (x) => Math.abs(x) - 0.9, skin);
  if (cry) c.cut(() => c.profile([[8, 5], [8, 0.9], [3.2, 2.3], [3.6, 4]], (x) => Math.abs(x) - 9, 0x4a1826, 0));
  // One slanted stroke for the brow, a slit of eye under it, one for the mouth.
  const stroke = (p: P2[], col: number) => c.profile(p, (x) => Math.abs(x) - 6, col, 0);
  c.tint(() => {
    stroke([[6.8, 8.7], [6.6, 10.2], [1.6, 11.6], [1.4, 10.3]], DARK);
    stroke([[5.2, 7.3], [5.2, 8.4], [2.8, 8.7], [3.2, 7.4]], DARK);
    if (!cry) stroke([[7, 4.2], [7, 4.9], [3.4, 4.3], [2.8, 3.5]], 0x5a2030);
  });
}

function helm(c: Clay, { steel }: Look): void {
  c.metal(() => {
    c.plate([[2, 7.4, 8.6, 0, -2.4], [9, 7.4, 8.4, 0, -1.4], [14, 6.6, 7.6, 0, -1.4], [17.6, 3.8, 5.2, 0, -2], [19, 0.8, 2.6, 0, -2.6]], steel, { n: 8, turn: 22.5 });
    // The neck guard kicks out behind.
    c.plate([[-1.4, 7.6, 7.8, 0, -8.2], [3, 6.9, 7.4, 0, -3.8], [8, 6.6, 7.0, 0, -2.0]], steel, { n: 8, turn: 22.5 });
    c.cut(() => c.shape([-12, -8, -2, 12, 13, 14], (_x, y, z) => Math.max(1.4 - (y - 4) * 0.22 - z, y - 12.4) * 0.95, DARK));
    c.cut(() => c.plate([[-6, 5.7, 6.4, 0, -1], [12, 5.7, 6.4, 0, -1]], DARK, { n: 8, turn: 22.5 }));
    c.at([0, 18, -4.6], [-24, 0, 0], () => c.plate([[0, 1.5, 1.5], [3, 1, 1]], steel));
  });
}
/** The visor, up: a peaked lid with its black inside showing under it. Origin at its hinge. */
function visor(c: Clay, { steel }: Look): void {
  const wedge = (half: number, tip: number) => (x: number, z: number) => (Math.abs(x) - half + (z / 13) * (half - tip)) * 0.9;
  c.metal(() => c.profile([[-2.8, -1.4], [-3.4, 4.8], [0.6, 9.4], [13.6, 12.8], [12.8, 10], [1.4, -0.6]], wedge(7.8, 3.4), steel));
  c.mirror(() => c.at([7.3, 0.9, 0], [0, 0, -90], () => c.plate([[-1, 1.9, 1.9], [0.9, 1.7, 1.7]], DARK)));
  c.profile([[-1, 0], [1, 7], [12.6, 11.8], [11.6, 6.8], [7.4, 2.6], [3, 0.6]], wedge(6.8, 2.6), DARK);
}

function torso(c: Clay, p: Look): void {
  c.plate([[-5, 10.4, 8.2], [2, 8.8, 7.0], [10, 9.8, 7.8], [21, 12.4, 8.8, 0, 0.4], [28, 11.4, 7.4], [33, 5.4, 5.2, 0, -0.6]], flock(p.cloth, p.charge, [[-4.4, 11, 0.8, 50], [4.5, 20, 0.8, 20]]), { n: 8, turn: 22.5 });
  c.plate([[1.2, 9.3, 7.5], [3.2, 9.3, 7.5]], DARK, { n: 8, turn: 22.5 });
  c.limb([0, 30, -0.6], [0, 37, -0.6], 5, 4, 0x6e1a28);
}
function shoulder(c: Clay, s: 1 | -1, { steel, sleeve }: Look): void {
  c.metal(() => {
    c.plate([[-18.5, 3.6, 3.8], [-8, 4.4, 4.6], [0, 4.6, 4.8]], steel, { turn: 30 });
    // One scallop shell, fluted from its foot.
    c.at([1.2 * s, 0.4, 0], [0, 0, -72 * s], () => c.plate([[-1, 8.0, 8.0], [2.6, 7.4, 7.4], [5.6, 3.4, 3.4]], steel, { n: 10 }));
  });
  c.tint(() => { for (let i = -2; i <= 2; i++) { const a = i * 0.46; c.limb([8 * s, -4.4 + Math.cos(a) * 3.4, Math.sin(a) * 3.4], [4 * s, -5.6 + Math.cos(a) * 12, Math.sin(a) * 10.5], 0.75, 0.75, DARK); } });
  if (s > 0) c.plate([[-20, 5.0, 5.2], [-11, 5.0, 5.2], [-8.5, 4.2, 4.4]], sleeve, { turn: 30 });
}
function forearm(c: Clay, s: 1 | -1, { steel, sleeve }: Look): void {
  if (s > 0) {
    c.plate([[-15, 3.4, 3.6], [-12, 5.4, 5.6], [-2, 5.4, 5.6], [2.4, 4.4, 4.6]], sleeve, { turn: 30 });
    c.plate([[-18.5, 3.4, 3.6], [-14.4, 4.2, 4.4]], DARK, { turn: 30 });
    return;
  }
  c.metal(() => {
    c.plate([[-15, 3.0, 3.2], [-7, 3.9, 4.1], [0, 4.2, 4.4]], steel, { turn: 30 });
    c.plate([[-17.6, 4.9, 5.1], [-13.6, 3.2, 3.4]], steel, { turn: 30 });
    // Elbow: a cop with one point.
    c.at([0, 0, -1.4], [90, 0, 0], () => c.plate([[-3.4, 4.9, 4.9], [1.4, 4.9, 4.9], [5.6, 0.8, 0.8]], steel, { turn: 30 }));
  });
}
function fist(c: Clay, s: 1 | -1, col: number): void {
  c.plate([[-7.2, 2.5, 3.1, 0.2 * s], [-5.2, 3.0, 3.6], [-1.6, 2.5, 3.2], [0.6, 1.9, 2.3]], col, { n: 8, turn: 22.5 });
  c.limb([-1.2 * s, -2.4, 3.2], [-2.6 * s, -4.8, 2.6], 1.1, 0.9, col);
  c.tint(() => { for (const z of [-1.2, 0.8]) c.limb([-4 * s, -4.4, z], [-1 * s, -7.6, z], 0.3, 0.3, mix(col, 0x5a2430, 0.6)); });
}
function thigh(c: Clay, p: Look): void {
  c.metal(() => c.plate([[-28, 5.0, 5.6, 0, 0.6], [-12, 6.6, 7.2, 0, 0.6], [0, 7.0, 7.4]], p.steel, { turn: 30 }));
  c.tint(() => { for (let i = 0; i < 3; i++) c.at([0, -17.5 - i * 3.6, 2.4], [-16, 0, 0], () => c.box(0, 0, 2, 20, 1, 9, 0.4, DARK)); });
  // The surcoat's skirt, cut in broad flaps.
  c.plate([[-15.5, 10.4, 11.0, 0, -1.6], [-6, 9.0, 9.4, 0, -0.8], [3, 7.6, 7.8]], flock(p.cloth, p.charge, [[-2.6, -7.4, 1, 10]]), { n: 8, turn: 22.5 });
}
function shin(c: Clay, { steel }: Look): void {
  c.metal(() => {
    c.plate([[-27, 2.7, 3.0], [-20, 3.2, 3.6], [-8, 4.7, 5.3, 0, -0.3], [-1, 4.5, 4.9]], steel, { turn: 30 });
    c.at([0, 0.4, 0.4], [90, 0, 0], () => c.plate([[-3, 5.4, 5.6], [3, 5.4, 5.6], [8.4, 1, 1.6]], steel, { turn: 30 }));
  });
}
function shoe(c: Clay, { steel }: Look): void {
  c.metal(() => {
    c.profile([[-4.4, -5.2], [-4.2, 1.6], [2.6, 2.2], [9, -1.6], [21, -4.6], [9, -5.4]], (x, z) => (Math.abs(x) - 3.4 + Math.max(0, z - 3) * 0.17) * 0.95, steel);
    c.limb([0, -0.8, -4], [0, 0.6, -13], 0.9, 0.25, steel);
  });
}
/** One long plume, swept back and split at the tip like a swallow's tail. */
function feather(c: Clay, len: number, w: number, col: number): void {
  const spine: V3[] = [[0, 0, 0], [0, len * 0.17, -len * 0.2], [0, len * 0.2, -len * 0.56], [0, len * 0.36, -len]], dark = mix(col, 0x7a1424, 0.45);
  c.sheet(facet((u, v) => {
    const a = (u - 0.5) * 2, b = Math.abs(a), q = curve(spine, v * 3 * (0.66 + (a > 0 ? 0.34 : 0.22) * b)), W = w * (0.2 + 0.8 * Math.sin(1.9 * v ** 0.8));
    return [q[0] + b * W * 0.4, q[1] + a * W, q[2]];
  }, 4, 6), 1.2, (u) => (u < 0.5 ? dark : col));
}

/** A rider or standing knight in full plate. Joints as in figure.ts, plus `.visor`, `.plume`, `.cape`, `.sword`. */
export function knight(k: Kit, n: string, pose: Pose, o: { at?: V3; rot?: V3; scale?: number; parent?: string; seated?: boolean;
  /** Size of the sword. */
  sword?: number;
  /** Beats per loop that cape and plume move to. */
  beats?: number;
  group?: string; capeAlong?: V3;
  /** Length of the plume, and how it is set: x < 0 lets it hang. */
  plumeLen?: number; plumeRot?: V3;
  /** Leave these out. */
  without?: readonly ('sword' | 'cape' | 'plume')[];
  /** Another face inside the helm: nose toward +z, base of the skull at the origin. */
  face?: (c: Clay) => void } & Plate = {}): void {
  const p: Look = { steel: 0x9fc0d2, cloth: 0xb8323a, charge: 0x8fb0bc, cape: 0xb02a3a, lining: 0x7e1e34, plume: 0xdc3c30, sleeve: 0xd2482f, skin: 0xe09a5e, glove: DARK, ...o }, has = (x: 'sword' | 'cape' | 'plume') => !o.without?.includes(x);
  const g = o.group ?? n, part = (joint: string, res: number, draw: (c: Clay) => void, x: object = {}) => k.clay(`${n}.${joint}.s`, { parent: `${n}.${joint}`, group: g, res, soft: 0.5, ...x }, draw);
  skeleton(k, n, pose, { at: o.at, rot: o.rot, scale: o.scale, parent: o.parent, seated: o.seated, group: g });
  part('body', 1.7, (c) => torso(c, p));
  // Small heads make tall men.
  k.pivot(`${n}.skull`, { parent: `${n}.head`, at: [0, 1.4, 1], scale: 0.88 });
  const top = { parent: `${n}.skull`, group: `${g}.helm`, res: 1.7, soft: 0.5 };
  // Two faces: jaw set, and the battle cry. `cry()` switches them.
  for (const f of o.face ? ['face'] : ['face', 'cry']) k.clay(`${n}.${f}`, { ...top, group: g, res: 2.6 }, (c) => (o.face ? o.face(c) : face(c, p.skin, f === 'cry')));
  k.clay(`${n}.helm`, top, (c) => helm(c, p));
  k.clay(`${n}.visor`, { ...top, at: [0, 11.6, 0] }, (c) => visor(c, p));
  for (const [s, x] of [['L', 1], ['R', -1]] as const) {
    part(`arm${s}`, 2.2, (c) => shoulder(c, x, p));
    part(`fore${s}`, 1.6, (c) => forearm(c, x, p));
    part(`leg${s}`, 1.6, (c) => thigh(c, p));
    part(`shin${s}`, 1.6, (c) => shin(c, p));
    part(`foot${s}`, 1.6, (c) => shoe(c, p));
  }
  part('handR', 1.8, (c) => fist(c, -1, p.skin));
  part('handL', 1.8, (c) => fist(c, 1, p.glove));
  if (has('sword')) { k.pivot(`${n}.sword`, { parent: `${n}.handR`, at: [0, -4.6, 0], rot: [90, 0, 0] });
  sword(k, `${n}.blade`, { parent: `${n}.sword`, rot: [0, 90, 0], group: `${g}.sword`, size: o.sword ?? 1, pop: true }); }
  if (has('plume')) k.clay(`${n}.plume`, { parent: `${n}.skull`, at: [0, 20, -5.4], rot: o.plumeRot ?? [9, 0, 0], group: `${g}.plume`, res: 0.6, turn: -0.2, wave: { from: [0, 0, 0], along: [0, 10, -58], amp: [3, 7, 0], cycles: o.beats ?? 3, waves: 0.8 } }, (c) => feather(c, o.plumeLen ?? 56, 7, p.plume));
  if (!has('cape')) return;
  // The cape: rolled round the neck, then flying.
  k.clay(`${n}.scarf`, { parent: `${n}.body`, group: `${g}.cape`, res: 1.4, soft: 0.5, turn: 0.25 }, (c) => c.soft(0.8, () => {
    c.plate([[27.5, 10.4, 8.6, 0, 0.4], [30.5, 10.8, 9.4, 0, 0.4], [32.6, 8.4, 7.8, 0, 0]], p.cape, { n: 7 });
    c.at([0, 32.4, -0.4], [14, 0, 5], () => c.plate([[-1.6, 8.4, 8.6], [0.8, 8.8, 9.0], [2.8, 6.6, 7]], p.cape, { n: 7, turn: 20 }));
  }));
  const along = o.capeAlong ?? [0, -22, -116], [ax, ay, az] = along;
  k.clay(`${n}.cape`, { parent: `${n}.body`, at: [0, 32, -5], group: `${g}.cape`, res: 0.25, turn: 0.42, wave: { from: [0, 0, 0], along, amp: [9, 16, 0], cycles: o.beats ?? 2, waves: 0.95 } }, (c) => {
    // Heavy cloth in a few stiff folds, cut to three long points.
    c.sheet(facet((u, v) => {
      const a = (u - 0.5) * 2, W = 12 + 31 * v ** 0.85, i = Math.round(u * 6), fold = (i & 1 ? 1 : -1) * (1.2 + 7 * v), end = 1 + 0.16 * [0.9, -0.5, 0.2, -0.9, 0.5, -0.2, 1.2][i] * v * v;
      // Hangs as a curved sail: the middle rides high, the edges trail below.
      return [ax * v + a * W * 0.62 + fold * 0.5, ay * v + 9 * Math.sin(v * 2.6) - a * a * 6 * v - a * W * 0.6 + fold * 0.55, az * v * end - Math.abs(a) * 5 * v];
    }, 6, 5), 1.5, (_u, _v, side) => (side > 0 ? p.cape : p.lining));
  });
}

/** Show him shouting, or with his jaw set. Call every frame. */
export const cry = (r: Rig, n: string, on: boolean): void => { r.show(`${n}.cry`, on); r.show(`${n}.face`, !on); };
/** Breath and strain for a rider: call after posing. */
export function strain(r: Rig, n: string, t: number, beats: number): void {
  // He stands in the stirrups and lets the horse come up under him.
  r.move(`${n}.hips`, 0, 1.5 - 3 * wave(t, beats, 0.1), 0);
  r.turn(`${n}.body`, 6 * wave(t, beats, 0.1), 2 * wave(t, beats, 0.35), 0);
  r.turn(`${n}.head`, -6 * wave(t, beats, 0.04), 0, 2 * wave(t, beats, 0.3));
  r.turn(`${n}.armR`, 6 * wave(t, beats, 0.2), 0, 2 * wave(t, beats, 0.4));
  r.turn(`${n}.foreR`, -7 * wave(t, beats, 0.3), 0, 0);
  r.turn(`${n}.foreL`, -9 * wave(t, beats, 0.02), 0, 0);
}

export const CHARGE: Pose = {
  body: [33, 0, 0], head: [-25, 6, 0], armR: [-149, 0, -12], foreR: [-10, 0, 0], handR: [6, 0, 4],
  armL: [-34, 0, 12], foreL: [-62, 0, -14], handL: [0, 0, 0],
  legL: [-52, 0, 26], shinL: [44, 0, -12], footL: [4, 0, 0], legR: [-52, 0, -26], shinR: [44, 0, 12], footR: [4, 0, 0],
};
export const studio = defineScene({ loop: 4, build(k) {
  k.sky({ stops: [[-0.2, 0xd8e8e4], [0.02, 0xc4e2e8], [0.3, 0x7fc0dc], [1, 0x5aa6cc]] });
  k.light({ dir: [-0.66, 0.66, 0.36], tones: 'day', area: { r: 120, at: [0, 60, 0] } });
  k.land({ rect: [-160, -120, 160, 120], color: 0xe0a84c });
  knight(k, 'k', CHARGE, { at: [0, 60, 0], rot: [0, -90, 0], seated: true });
}, tick(r, t) { strain(r, 'k', t, 4); cry(r, 'k', t > 0.5); }, audio: { layers: [] } });
