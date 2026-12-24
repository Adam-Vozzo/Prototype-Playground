/**
 * People: everyone in the deck who isn't in plate armour. Same body plan as knight.ts (figure.ts has the
 * joints and `Pose`): 120 units tall, standing on y = 0, facing +z, R = the figure's own right (−x).
 *
 *   person(k, 'f', POSES.stand, { at, scale, sex: 'woman', skin, face: { mood: 'calm' },
 *     hair: { style: 'long', color: 0xe8b04a }, top: { color, sleeves: 'wide' }, skirt: { len: 60 }, cloak: { color, lining } })
 *   idle(r, 'f', t)                       breath, a slow turn of the head, a blink
 *   look(r, 'f', -1)                      eyes to their right (−1), ahead (0), to their left (1); needs face: { gaze: true }, goes after idle
 *   reach(pose, place, 'handR', [x,y,z], { grip })   pose with that hand put exactly there (scene units); feet too
 *   level('f', pose, opts, 'handR')       { parent, at, rot } for something that stays upright in the hand (staff, cup, lantern)
 *   spot(pose, opts, 'handL', [0,-4.6,0]) where that is in the scene, to aim one hand or prop at another
 *
 * Hang things on the joints: crowns and hats on `f.skull` (skull base at 0, crown at y 18, brow at z 6.3),
 * what they hold on `f.handR` / `f.handL` (fist closes round [0, −4.6, 0], shaft along z).
 * Heads and hair are carved from three outlines like a woodblock; cloth is a few stiff folds.
 * `pleats` on a hanging skirt or a cloak: crisp tailor's pleats instead, each a broad face to the light and a narrow one turned away.
 * A fist shows its knuckles: three short lines on the back of the hand.
 */
import type { Clay, P2, Paint, V3 } from '../engine/clay';
import { facet, poly } from '../engine/clay';
import { hash, mix } from '../engine/color';
import { defineScene, wave, type Kit, type NodeOpts, type Rig } from '../engine/kit';
import { FORE, HIP, HIP_X, NECK, SHIN, SHOULDER, skeleton, SKIN, THIGH, UPPER, type Joint, type Pose } from './figure';

export { SKIN } from './figure';
export type { Pose } from './figure';
export type Mood = 'calm' | 'stern' | 'sad' | 'glad' | 'cry' | 'sleep';
export type HairStyle = 'none' | 'short' | 'bob' | 'long' | 'curls' | 'bun' | 'swept' | 'fringe' | 'locks';
export type BeardStyle = 'none' | 'short' | 'point' | 'long' | 'moustache';
export type HandKind = 'fist' | 'open' | 'flat' | 'point' | 'bless' | 'palm';
export type SleeveKind = 'none' | 'tight' | 'wide' | 'puff' | 'rolled';
export type ShoeKind = 'none' | 'bare' | 'shoe' | 'boot' | 'cuffed';
export interface Look {
  sex?: 'man' | 'woman';
  /** A child is built smaller and rounder; an old person has a hollow face. */
  age?: 'child' | 'young' | 'grown' | 'old';
  skin?: number;
  face?: { mood?: Mood; /** Brow colour; default follows the hair. */ brow?: number; lips?: number; /** Bolder marks for small figures; set from `scale` by itself. */ bold?: number; /** Builds eyes that can look aside: then call `look` (or `idle` with `gaze`) in every tick. */ gaze?: boolean };
  hair?: { style: HairStyle; color: number; /** `locks` only. How far they fall: 1 short (default), 2.4 on the shoulders. */ len?: number; /** `locks` only. Colour of every third lock. */ light?: number };
  beard?: { style: BeardStyle; color: number };
  /** Upper body. Leave out for bare skin. `paint` overrides the colour: part-space x, y, z of the joint it sits on. */
  top?: { color: number; sleeves?: SleeveKind; /** How far a wide sleeve hangs, 1 = to the hip. */ drop?: number; sleeve?: number; lining?: number; cuff?: number; neck?: 'round' | 'v' | 'high' | 'none'; trim?: number; belt?: number; paint?: Paint; /** Pattern on a wide sleeve: u round the arm, v from elbow to hem. */ sleevePaint?: (u: number, v: number) => number };
  /** From the waist down. `len` in units from the hip: 22 tunic, 40 knee, 60 floor. Seated figures get a lap. */
  skirt?: { color: number; len: number; /** Cloth that follows each leg instead of hanging: for kneeling, falling, dancing. */ wrap?: boolean; lining?: number; trim?: number; flare?: number; folds?: number; /** Crisp pleats all round (standing only): how many, 9–14 for a robe. */ pleats?: number; /** Seated: 0–1, how tightly the cloth spans from knee to knee, for a low or cushioned seat that would show between them. */ taut?: number; paint?: (u: number, v: number, side: 1 | -1) => number; sway?: V3; /** Shift of the hem: walking, wind. */ hem?: [number, number] };
  /** `shoe: 'none'` leaves the feet out. Under a floor-length skirt (len ≥ 58) feet nobody asked a shoe for are small and turned down, so they stay inside it. */
  legs?: { color?: number; right?: number; shoe?: ShoeKind; shoeColor?: number; sole?: number };
  /** Big hands get a drawn line between the fingers; `lines: false` leaves the marks out, for a scene that draws its own. */
  hands?: { L?: HandKind; R?: HandKind; color?: number; lines?: boolean };
  /** These forearms and hands get an outline of their own: for a hand before the face or the chest. */
  apart?: readonly ('L' | 'R')[];
  cloak?: { color: number; lining?: number; len: number; /** Degrees left open in front. */ open?: number; flare?: number; trim?: number; collar?: number; folds?: number; /** Crisp pleats: how many, 8–12 for a mantle. */ pleats?: number; /** Seated: half the width of the seat it falls over (default 19). */ seat?: number; sway?: V3; hem?: [number, number]; paint?: (u: number, v: number, side: 1 | -1) => number };
  /** Hood of the cloak: up over the head, or lying on the shoulders. */
  hood?: { color: number; lining?: number; up: boolean };
}
const INK = 0x35202e;

// ---- outlines
/** Solid where all three outlines agree: side [z, y], front [|x|, y], plan [|x|, z]. */
export function carve(c: Clay, side: P2[], front: P2[], plan: P2[], col: Paint, grow = 0): void {
  const S = poly(side), F = poly([[-2, front[0][1]], ...front, [-2, front[front.length - 1][1]]]), P = poly([[-2, plan[0][1]], ...plan, [-2, plan[plan.length - 1][1]]]);
  const w = Math.min(Math.max(...front.map((p) => p[0])), Math.max(...plan.map((p) => p[0]))) + grow, ys = side.map((p) => p[1]), zs = side.map((p) => p[0]);
  c.shape([-w, Math.min(...ys) - grow, Math.min(...zs) - grow, w, Math.max(...ys) + grow, Math.max(...zs) + grow], (x, y, z) => (Math.max(S(z, y), F(Math.abs(x), y), P(Math.abs(x), z)) - grow) * 0.92, col);
}
interface Skull { side: P2[]; front: P2[]; plan: P2[]; nose: P2[]; noseW: P2[] }
const MAN: Skull = {
  side: [[4.9, 15], [6.2, 11.8], [5.5, 9.7], [5.9, 6], [6.5, 5], [6.1, 4.2], [6.3, 3.4], [5.6, 2.4], [6.3, 0.8], [5.0, -0.9], [0.2, 1.6], [-2.4, 3], [-7, 7], [-7.7, 12], [-5, 16.6], [0, 18.2], [3.2, 17.2]],
  front: [[0, 18.2], [3.2, 17.6], [5.2, 15], [5.7, 11], [5.4, 7.4], [4.8, 3.6], [2.8, -0.3], [1.3, -0.9], [0, -0.9]],
  plan: [[0, 7.4], [1.9, 6.9], [3.7, 5.0], [5.2, 2.2], [5.7, -1], [5.2, -5], [2.6, -7.8], [0, -7.9]],
  nose: [[4.8, 10.8], [6.1, 10.4], [8.8, 6.9], [8.3, 5.9], [4.8, 5.6]], noseW: [[0.5, 10.8], [0.75, 8.4], [1.5, 6.4], [1.1, 5.6]],
};
const WOMAN: Skull = {
  side: [[5.0, 15], [6.0, 12], [5.5, 9.8], [5.7, 6.2], [6.3, 5.2], [6.0, 4.4], [6.2, 3.7], [5.4, 2.7], [5.8, 1.2], [4.6, -0.2], [0.2, 2.2], [-2.4, 3.4], [-6.8, 7], [-7.5, 12], [-5, 16.6], [0, 18.2], [3.2, 17.2]],
  front: [[0, 18.2], [3.2, 17.6], [5.0, 15], [5.4, 11], [5.0, 7.6], [4.1, 4.2], [2.0, 0.6], [0.9, -0.2], [0, -0.2]],
  plan: [[0, 7], [1.9, 6.5], [3.6, 4.9], [5.0, 2.2], [5.4, -1], [5.0, -5], [2.6, -7.6], [0, -7.7]],
  nose: [[4.8, 10.6], [5.8, 10.2], [8.0, 7.0], [7.5, 6.1], [4.8, 5.9]], noseW: [[0.42, 10.6], [0.6, 8.4], [1.15, 6.7], [0.9, 5.9]],
};
/** Paint a patch seen from the front: outline in [|x|, y], on whatever faces forward. */
const mark = (c: Clay, p: P2[], col: number, z0 = 1.5): void => { const f = poly(p), x = Math.max(...p.map((q) => q[0])), y = p.map((q) => q[1]); c.shape([-x, Math.min(...y), z0, x, Math.max(...y), 12], (a, b, z) => Math.max(f(Math.abs(a), b), z0 - z), col); };

/** The face: planes, a brow, a lid, a dark eye, one stroke for the mouth. Origin at the base of the skull. */
function face(c: Clay, o: Look, mood: Mood): void {
  const { sex = 'man', age = 'grown', skin = SKIN.fair } = o, she = sex === 'woman', child = age === 'child', S = she || child ? WOMAN : MAN, b = o.face?.bold ?? 1;
  const brow = o.face?.brow ?? mix(o.hair?.color ?? 0x4a2a1c, INK, 0.62), lips = o.face?.lips ?? mix(skin, she ? 0xa83040 : 0x7a2a34, she ? 0.62 : 0.5), dark = mix(skin, 0x8a4a4a, 0.4);
  carve(c, S.side, S.front, S.plan, skin);
  carve(c, S.nose, S.noseW, [[0, 9], [1.5, 9], [1.5, 4], [0, 4]], skin);
  if (!o.hood?.up) c.mirror(() => c.at([5.5, 7.6, -1], [0, 18, 6], () => c.plate([[-1.9, 0.5, 0.9], [0, 0.8, 1.5], [2, 0.8, 1.7]], skin)));
  // The cheek is one cut plane, deeper in old faces.
  if (age === 'old') c.cut(() => c.mirror(() => c.at([6.4, 5, 4.6], [0, 40, 12], () => c.box(0, 0, 0, 2.4, 5, 5, 0.6, skin))));
  if (mood === 'cry') c.cut(() => carve(c, [[8, 4.9], [8, 0.9], [3.4, 1.8], [3.6, 4.6]], [[1.5, 4.9], [1.9, 3.4], [1.2, 0.9]], [[0, 9], [3, 9], [3, 2], [0, 2]], 0x4a1826));
  c.tint(() => {
    const [inner, outer] = { calm: [10.9, 11.2], stern: [10.0, 11.6], sad: [11.7, 10.6], glad: [11.3, 11.3], cry: [10.2, 11.9], sleep: [11.0, 11.0] }[mood], h = (she ? 0.75 : 1.05) * b;
    mark(c, [[0.9, inner], [1.2, inner + h], [3.2, (inner + outer) / 2 + h + 0.35], [5.4, outer - 0.1], [3.2, (inner + outer) / 2 + 0.35]], brow);
    if (mood === 'sleep') mark(c, [[1.1, 8.7], [2.6, 8.0], [4.5, 8.8], [2.7, 8.0 + 0.75 * b]], INK);
    else {
      // Lid, and the eye hanging from it, looking straight at you.
      const open = mood === 'stern' ? 0.95 : 1.25;
      mark(c, [[1.4, 9.0], [4.2, 9.0], [3.9, 9.1 - open], [1.7, 9.2 - open]], mix(skin, 0xfff6ea, 0.72));
      mark(c, [[2.2, 9.2], [2.2, 9.1 - open], [2.6, 8.9 - open], [3.3, 9.0 - open], [3.5, 9.2]], INK);
      mark(c, [[1.0, 8.5], [1.7, 9.4], [3.4, 9.65], [5.0, 8.8], [3.4, 9.65 - 0.72 * b], [1.8, 9.4 - 0.72 * b]], INK);
    }
    if (age === 'old') mark(c, [[1.9, 6.6], [2.4, 6.4], [3.0, 3.6], [2.5, 3.4]], dark);
    if (mood !== 'cry') {
      const up = mood === 'glad' ? 0.55 : mood === 'sad' ? -0.6 : mood === 'stern' ? -0.35 : 0, m = 4.3;
      if (she) mark(c, [[0, m + 0.65], [0.7, m + 0.75], [1.9, m + up], [0.9, m - 0.85], [0, m - 0.95]], lips);
      mark(c, [[0, m + 0.22 * b], [1.6, m + 0.18 * b + up * 0.7], [2.2, m + up], [1.5, m - 0.3 * b + up * 0.6], [0, m - 0.28 * b]], mix(lips, INK, 0.55));
    }
  });
}

/** The same eyes looking aside, a thin shell over the painted ones: `to` = −1 their right, 1 their left. */
function glance(c: Clay, o: Look, mood: Mood, to: 1 | -1): void {
  const { sex = 'man', age = 'grown', skin = SKIN.fair } = o, S = sex === 'woman' || age === 'child' ? WOMAN : MAN, b = o.face?.bold ?? 1, open = mood === 'stern' ? 0.95 : 1.25, pale = mix(skin, 0xfff6ea, 0.72);
  const side = poly(S.side), front = poly([[-2, 18.2], ...S.front, [-2, S.front[S.front.length - 1][1]]]), plan = poly([[-2, S.plan[0][1]], ...S.plan, [-2, -7.9]]);
  const white = poly([[1.4, 9.0], [4.2, 9.0], [3.9, 9.1 - open], [1.7, 9.2 - open]]), lid = poly([[1.0, 8.5], [1.7, 9.4], [3.4, 9.65], [5.0, 8.8], [3.4, 9.65 - 0.72 * b], [1.8, 9.4 - 0.72 * b]]);
  c.shape([-5.1, 7.4, 1.2, 5.1, 9.9, 7.4], (x, y, z) => { const a = Math.abs(x), on = Math.max(side(z, y), front(a, y), plan(a, z)); return Math.max(Math.min(white(a, y) - 0.25, lid(a, y)), on - 0.16, -on - 0.5) * 0.9; },
    (x, y) => { const a = Math.abs(x); return lid(a, y) < 0 || Math.abs(a - 2.85 - to * Math.sign(x) * 0.7) < 0.66 ? INK : white(a, y) < 0.05 ? pale : skin; });
}

/** Hair. Big masses with a few drawn strands and a torn edge. */
function hair(c: Clay, { style, color, len = 1, light }: NonNullable<Look['hair']>, S: Skull): void {
  if (style === 'none') return;
  const dark = mix(color, 0x3a1c30, 0.42), cap = (open: P2[], grow = 1.2) => {
    const O = poly(open), H = poly(S.side), F = poly([[-2, 18.2], ...S.front, [-2, -0.9]]), P = poly([[-2, 7.4], ...S.plan, [-2, -7.9]]);
    c.shape([-8, 1, -10, 8, 21, 8], (x, y, z) => Math.max((Math.max(H(z, y), F(Math.abs(x), y), P(Math.abs(x), z)) - grow) * 0.92, -O(z, y)), color);
  };
  const lock = (p: V3[], r: number[], f = 0.62) => c.tube(p, r, color, f);
  const strand = (p: V3[], r = 0.32) => c.tint(() => c.tube(p, r, dark));
  switch (style) {
    case 'short':
      cap([[14, 14.6], [4.6, 14.4], [3.0, 12], [2.0, 9.4], [0.4, 7.6], [-2.4, 6.6], [-5, 5], [-5, -4], [14, -4]], 1.1);
      // Three blunt curls over the brow, three behind.
      for (const [x, y, z, s] of [[-3.2, 15.4, 4.6, 1.1], [0.4, 16.4, 5.0, 1.2], [3.6, 15.2, 4.2, 1.1], [-5.6, 12, -1, 1], [5.6, 12, -1, 1], [-3, 6.6, -7.4, 1], [3, 6.8, -7.4, 1]]) c.at([x, y, z], [20, x * 9, x * 6], () => c.plate([[-1.7 * s, 1.6 * s, 1.3 * s], [0, 2.5 * s, 2 * s], [1.6 * s, 1.5 * s, 1.2 * s]], color, { n: 5 }));
      strand([[-2, 18.6, 2], [-3.6, 17, -4], [-3, 11, -9]]); strand([[2, 18.8, 1], [3.4, 17, -4], [3, 11, -9]]);
      break;
    case 'bob':
      // The page's cut: a fringe, and a bell of hair to the jaw.
      cap([[14, 13.2], [5.8, 13.2], [3.4, 12.4], [2.6, 3], [2.6, -5], [14, -5]], 1.4);
      carve(c, [[3.2, 14], [3.6, 6], [2.8, 2.2], [0.4, 3.2], [-3, 1.6], [-6, 2.8], [-9.8, 1.4], [-9.4, 8], [-7, 15]], [[0, 15], [6.4, 13], [7.6, 6], [8.2, 1.4], [6.6, 3], [0, 3]], [[0, 5], [4.8, 4.6], [8.4, 1], [8.2, -5], [4, -9.8], [0, -10]], color);
      c.cut(() => carve(c, [[14, 13], [4, 13], [3, 0], [14, -4]], [[4.7, 13.2], [5.2, 9], [4.7, 0]], [[0, 14], [6, 14], [5.4, 2.6], [0, 2.6]], color));
      for (const s of [1, -1]) { strand([[s * 2.4, 18.8, 1], [s * 6.2, 14, 0.6], [s * 8, 4, 0]]); strand([[s * 2, 18.4, -4], [s * 6.6, 12, -5], [s * 7, 3, -6]]); }
      break;
    case 'fringe':
      cap([[14, 12.6], [5.8, 12.6], [3.2, 12], [2.2, 8], [-1, 6], [-3.6, 3], [-3.6, -4], [14, -4]], 1.3);
      for (const s of [1, -1]) strand([[s * 1.4, 19, 1], [s * 2.6, 15.6, 6.4], [s * 2.6, 13, 7.4]]);
      break;
    case 'long': case 'swept': {
      cap([[14, 14.8], [5, 14.6], [3.4, 12.4], [2.2, 9], [0.6, 5], [0.6, -5], [14, -5]], 1.3);
      const w = style === 'swept' ? 1 : 0;
      for (const s of [1, -1]) {
        if (!w) lock([[s * 2.6, 17, 3.4], [s * 6.2, 12.4, 2.4], [s * 6.8, 4, 1.2], [s * 9, -7, 2.4], [s * 7.6, -19, 4.4]], [1.4, 2.4, 2.8, 2.6, 0.5]);
        lock([[s * 2, 17.4, -4], [s * 5, 11, -6.6 - w * 3], [s * (5.6 - w), 1 + w * 7, -7.4 - w * 9], [s * (6.8 - w * 3), -12 + w * 21, -7 - w * 17], [s * 4, -26 + w * 38, -6.4 - w * 23]], [2, 3.4, 3.8, 3.2, 0.5]);
        strand([[s * 1.6, 19, 2], [s * 6.6, 13, 1], [s * 7.6, 2, 2.6], [s * 9.4, -8, 3.4]]);
      }
      lock([[0, 17, -6], [0, 9, -9], [0.8, 0 + w * 9, -9.4 - w * 9], [-0.8, -14 + w * 22, -9 - w * 18], [0, -29 + w * 34, -7.4 - w * 26]], [2, 4, 4.6, 4, 0.6]);
      break;
    }
    case 'curls':
      cap([[14, 14.2], [5, 14], [3.2, 12], [2, 8], [-1, 5], [-1, -4], [14, -4]], 0.9);
      for (let i = 0; i < 19; i++) {
        const a = i * 2.4, v = i / 19, y = 19.4 - v * 15, R = 2.6 + 6.6 * Math.sin(Math.min(1, v * 2.2) * 1.5), x = Math.sin(a) * R * 0.95, z = -1.2 + Math.cos(a) * R * 1.05;
        if (z > 3.4 && y < 13.4) continue;
        c.at([x, y, z], [a * 40, a * 57, 0], () => c.plate([[-1.9, 1.3, 1.3], [0, 2.6, 2.5], [1.9, 1.3, 1.3]], color, { n: 6 }));
      }
      break;
    case 'locks': {
      // Flat locks fallen every way from the crown, short over the brow.
      const pale = light ?? mix(color, 0xf0c090, 0.2), fall = (len - 1) * 11;
      c.ball(0, 10.7, -1.5, [6.2, 8.3, 7.3], color).ball(0, 15.3, 0.2, [6, 4.4, 7.3], color);
      for (let i = 0; i < 17; i++) {
        const a = i * 2.4 + 0.4, X = Math.sin(a), Z = Math.cos(a), brow = Z > 0.55, l = 0.85 + 0.23 * Math.sin(i * 1.7), low = brow ? 13 : 4 + 3 * Math.sin(i * 2.9) - fall, p: V3[] = [[X * 1.2, 18.4, -3 + Z * 1.4], [X * 4.8 + Z, 16.9, -1.6 + Z * 5.4], [X * 6.8 + Z * 1.5, 11.5, -1.5 + Z * 7.7]], tip: V3 = [(X * 7.2 + Z * 2.4) * l, low, (-1.5 + Z * 8.4) * l];
        if (fall > 4 && !brow) p.push([X * 7.6 + Z, 5, -2 + Z * 7.6], [X * 7.8, (5 + low) / 2, -2 + Z * 7.4]);
        c.tube([...p, tip], p.length > 3 ? [1.2, 2, 2.3, 2.5, 2.2, 0.3] : [1.2, 2.1, 2.3, 0.3], i % 3 ? color : pale, 0.6);
      }
      break;
    }
    case 'bun':
      cap([[14, 14.8], [5, 14.6], [3.2, 12.2], [1.6, 8.6], [-1.4, 7], [-5, 4.6], [-5, -4], [14, -4]], 1.1);
      c.at([0, 11, -10], [70, 0, 0], () => c.plate([[-3, 2.4, 2.4], [0, 4.2, 4.2], [3, 2.2, 2.2]], color, { n: 7 }));
      for (const s of [1, -1]) strand([[s * 1.2, 19, 2], [s * 5.8, 14, -2], [s * 3, 11.4, -9]]);
  }
}
function beard(c: Clay, { style, color }: NonNullable<Look['beard']>): void {
  const dark = mix(color, 0x3a1c30, 0.4);
  if (style === 'none') return;
  c.mirror(() => c.tube([[0.2, 5.5, 7.1], [1.8, 5.1, 6.4], [3.2, 3.4, 5.4]], [0.7, 0.85, 0.3], color));
  if (style === 'moustache') return;
  const tip = { short: -2.4, point: -7, long: -24 }[style], jaw: P2[] = [[2.6, 7.6], [5.4, 3.4], [6.7, 2.9], [7.6, 0.4], [style === 'long' ? 8.6 : 7, tip * 0.6], [style === 'long' ? 7 : 5.6, tip], [3.4, tip * 0.55], [1.2, -0.4], [-0.6, 5]];
  const wide: P2[] = style === 'long' ? [[0, 8], [5.9, 7.8], [6.6, 3], [6.9, -5], [5.4, -13], [4.8, -17], [3.2, -16.4], [2.2, -21.4], [1, -20], [0, tip]] : style === 'point' ? [[0, 8], [5.9, 7.6], [5.3, 2.6], [3.4, -1.6], [0.9, tip], [0, tip]] : [[0, 8], [5.9, 7.6], [5.4, 2.8], [4, -1], [2, tip], [0, tip]];
  c.shape([-7, tip, -1, 7, 8, 9], ((s, f) => (x: number, y: number, z: number) => Math.max(s(z, y), f(Math.abs(x), y), -poly([[-2, 9], [4.4, 9], [4.2, 5], [2.4, 3.6], [-2, 3.4]])(Math.abs(x), y)) * 0.92)(poly(jaw), poly([[-2, 8], ...wide, [-2, tip]])), color);
  if (style === 'long') c.tint(() => { for (const x of [-3.6, -0.6, 2.8]) c.tube([[x * 0.8, 1, 7.6], [x * 1.1, -8, 8.2], [x * 0.9, -17, 7.6]], [0.3, 0.45, 0.2], dark); });
}

/** A hand in planes, origin at the wrist, fingers toward −y, thumb forward, palm toward the body. `lines`: the drawn marks, all round on a big hand. */
function handShape(c: Clay, s: 1 | -1, kind: HandKind, col: number, bold = 1, lines: 'big' | 'small' | 'none' = 'small'): void {
  const dark = mix(col, 0x5a2430, 0.5), finger = (z: number, a: V3, len: number, bend = 0, r = 1) => c.at([0.2 * s, -4.6, z], a, () => {
    c.plate([[-len * 0.55, 0.8 * r, 0.85 * r], [0, 1.0 * r, 0.95 * r]], col, { n: 6 });
    c.at([0, -len * 0.5, 0], [0, 0, -bend * s], () => c.plate([[-len * 0.52, 0.5 * r, 0.55 * r], [0, 0.8 * r, 0.85 * r]], col, { n: 6 }));
  });
  if (kind === 'fist') {
    c.plate([[-7.2, 2.5, 3.1, 0.2 * s], [-5.2, 3.0, 3.6], [-1.6, 2.5, 3.2], [0.6, 1.9, 2.3]], col, { n: 8, turn: 22.5 });
    c.limb([-1.2 * s, -2.4, 3.2], [-2.6 * s, -4.8, 2.6], 1.1, 0.9, col);
    if (lines === 'big') c.tint(() => { for (const z of [-1.75, 0, 1.7]) c.box(z > 1 ? 1.2 * s : 0, -5.9, z, z > 1 ? 6 : 9, 4, 0.42, 0, dark); c.tube([[0.1 * s, -3.2, 3.5], [-1.4 * s, -5.8, 3.3], [-3.1 * s, -6.1, 2.1]], 0.3, dark); });
    if (lines === 'small') c.tint(() => {
      for (const z of [-1.2, 0.8]) c.limb([-4 * s, -4.4, z], [-1 * s, -7.6, z], 0.3, 0.3, dark);
      for (const z of [-1.7, 0, 1.6]) c.tube([[2.6 * s, -3.6, z], [3.1 * s, -5.2, z], [2.6 * s, -7.1, z]], [0.24 * bold, 0.34 * bold, 0.28 * bold], dark);
    });
    return;
  }
  c.plate([[-5, 1.3, 3.0], [-2, 1.5, 3.0], [0.8, 1.6, 2.1]], col, { n: 8, turn: 22.5 });
  const up = kind === 'bless' ? [0, 0, 1, 1] : kind === 'point' ? [0, 1, 1, 1] : [0, 0, 0, 0], spread = kind === 'open' ? 7 : 2.5, curl = kind === 'flat' ? 4 : kind === 'palm' ? 16 : 20;
  for (let i = 0; i < 4; i++) {
    const z = 2.3 - i * 1.55, len = [5.6, 6.3, 5.8, 4.6][i];
    if (up[i]) c.at([0.2 * s, -4.6, z], [0, 0, -100 * s], () => c.plate([[-3, 0.9, 0.85], [0, 1, 0.9]], col));
    else finger(z, [(1.4 - i) * -spread, 0, -s * curl * (i === 0 && kind === 'point' ? 0 : 0.4 + i * 0.16)], len, kind === 'point' ? 0 : curl);
  }
  c.at([-0.4 * s, -1.4, 2.6], [kind === 'open' ? -46 : -26, 0, -12 * s], () => c.plate([[-5.4, 0.6, 0.65], [-2.6, 0.95, 1.0], [0.4, 1.2, 1.2]], col));
  if (lines === 'big' && (kind === 'open' || kind === 'flat')) c.tint(() => { for (let i = 0; i < 3; i++) c.at([0.2 * s, -4.6, 1.525 - i * 1.55], [(0.9 - i) * -spread, 0, 0], () => c.box(0, -2.7, 0, 12, 4.6, 0.42, 0, dark)); });
}

// ---- where the joints end up, so cloth can be cut to the pose
type M = number[]; // 3×4, rows
const mul = (a: M, b: M): M => { const o: M = []; for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) o[r * 4 + q] = a[r * 4] * b[q] + a[r * 4 + 1] * b[4 + q] + a[r * 4 + 2] * b[8 + q] + (q === 3 ? a[r * 4 + 3] : 0); return o; };
const frame = (p: V3, r: V3 = [0, 0, 0]): M => {
  const [x, y, z] = r.map((v) => (v * Math.PI) / 180), [a, b, c, d, e, g] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  return [c * e + d * b * g, d * b * e - c * g, a * d, p[0], a * g, a * e, -b, p[1], c * b * g - d * e, d * g + c * b * e, a * c, p[2]];
};
const on = (m: M, p: V3): V3 => [0, 1, 2].map((r) => m[r * 4] * p[0] + m[r * 4 + 1] * p[1] + m[r * 4 + 2] * p[2] + m[r * 4 + 3]) as unknown as V3;
/** Straight down, seen from inside a joint. */
const down = (m: M): V3 => [-m[4], -m[5], -m[6]];
/** Frames of all joints, measured from the hips joint before it turns. */
export function joints(pose: Pose, width = 0.92): Record<Joint, M> {
  const o = {} as Record<Joint, M>, j = (n: Joint, up: M | null, p: V3) => { o[n] = up ? mul(up, frame(p, pose[n])) : frame(p, pose[n]); };
  j('hips', null, [0, 0, 0]); j('body', o.hips, [0, 0, 0]); j('head', o.body, NECK);
  for (const s of ['L', 'R'] as const) {
    const x = s === 'L' ? 1 : -1;
    j(`arm${s}`, o.body, [SHOULDER[0] * x * width, SHOULDER[1], SHOULDER[2]]); j(`fore${s}`, o[`arm${s}`], [0, -UPPER, 0]); j(`hand${s}`, o[`fore${s}`], [0, -FORE, 0]);
    j(`leg${s}`, o.hips, [HIP_X * x * Math.min(1, width + 0.08), 0, 0]); j(`shin${s}`, o[`leg${s}`], [0, -THIGH, 0]); j(`foot${s}`, o[`shin${s}`], [0, -SHIN, 0]);
  }
  return o;
}

const DEG = 180 / Math.PI;
/** Angles (Y·X·Z, degrees) of a frame. */
const angles = (m: M): V3 => [Math.asin(Math.max(-1, Math.min(1, -m[6]))) * DEG, Math.atan2(m[2], m[10]) * DEG, Math.atan2(m[4], m[5]) * DEG];
/** a⁻¹ · b, rotation only. */
const within = (a: M, b: M): M => { const o: M = []; for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) o.push(q < 3 ? a[r] * b[q] + a[4 + r] * b[4 + q] + a[8 + r] * b[8 + q] : 0); return o; };
const unit = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const axes = (x: V3, y: V3, z: V3): M => [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0];
/** `rot` for a body whose head end points `up` and whose front looks as near `front` as it can, both in scene directions: for the falling, the lying, the flying. */
export const lay = (up: V3, front: V3): V3 => { const y = unit(up), d = dot(front, y), z = unit([front[0] - y[0] * d, front[1] - y[1] * d, front[2] - y[2] * d]); return angles(axes(cross(y, z), y, z)); };
/** Where a person stands: the same options you give `person`. */
export interface Place { at?: V3; rot?: V3; scale?: number; seated?: boolean; sex?: Look['sex']; age?: Look['age'] }
const widthOf = (o: Place) => (o.age === 'child' ? 0.8 : o.sex === 'woman' ? 0.84 : 0.92);

/** Hang something level from a joint, whatever the arm does: { parent, at, rot } for a part. `turn` = its rotation, as if it stood in the scene. */
export function level(n: string, pose: Pose, o: Place, joint: Joint, at: V3 = [0, -4.6, 0], turn: V3 = [0, 0, 0]): { parent: string; at: V3; rot: V3 } {
  return { parent: `${n}.${joint}`, at, rot: angles(within(mul(frame([0, 0, 0], o.rot), joints(pose)[joint]), frame([0, 0, 0], turn))) };
}
/** Where a joint (or a point on it) is in the scene. A fist holds [0, −4.6, 0] of a hand. */
export function spot(pose: Pose, o: Place, joint: Joint, p: V3 = [0, 0, 0]): V3 {
  const s = o.scale ?? 1, q = on(joints(pose, widthOf(o))[joint], p), w = on(frame([0, 0, 0], o.rot), [q[0] * s, (q[1] + (o.seated ? 0 : HIP)) * s, q[2] * s]), a = o.at ?? [0, 0, 0];
  return [w[0] + a[0], w[1] + a[1], w[2] + a[2]];
}
/**
 * Put a hand (or foot) at a point in the scene: returns the pose with that limb solved.
 * `bend` = the way the elbow or knee points, in scene directions (default: elbow down and out, knee forward).
 * `grip` = the way a shaft in the fist runs, thumb end first, in scene directions. `point` = which point of the hand lands there.
 * A fist that would miss its shaft (a forearm that runs along it cannot take it) gets the nearest elbow that lets it hold on; if there is none, the console says so.
 */
export function reach(pose: Pose, o: Place, limb: Limb, to: V3, x: Reach = {}): Pose {
  const p = solve(pose, o, limb, to, x), T = x.point ?? [0, -4.6, 0], miss = (q: Pose) => { const a = spot(q, o, limb, T); return Math.hypot(a[0] - to[0], a[1] - to[1], a[2] - to[2]); };
  if (!x.grip || miss(p) <= 1.5) return p;
  const key = JSON.stringify([pose, o.at, o.rot, o.scale, o.seated, o.sex, o.age, limb, to, x]), known = found.get(key);
  if (known) return known;
  // Turn the elbow about the line from shoulder to hand, a little more each time, to both sides.
  const S = spot(pose, o, limb === 'handL' ? 'armL' : 'armR'), n = unit([to[0] - S[0], to[1] - S[1], to[2] - S[2]]), b = x.bend ?? on(frame([0, 0, 0], o.rot), [limb === 'handL' ? 0.7 : -0.7, -1, -0.5]), m = cross(n, b), d = dot(n, b), far = Math.hypot(to[0] - S[0], to[1] - S[1], to[2] - S[2]) / (o.scale ?? 1) > UPPER + FORE + 5;
  let best = p, least = miss(p);
  for (let i = 0; i < (far ? 1 : 49) && least > 0.7; i++) {
    const a = ((i + 1) >> 1) * (i & 1 ? 7.5 : -7.5) / DEG, C = Math.cos(a), D = Math.sin(a), q = solve(pose, o, limb, to, { ...x, bend: [0, 1, 2].map((j) => b[j] * C + m[j] * D + n[j] * d * (1 - C)) as unknown as V3 }, 0.6, 10), e = miss(q);
    if (e < least) { best = q; least = e; }
  }
  // No elbow does it: better the arm as asked than one that jumps about.
  if (least > 1.5) best = p;
  if (found.size > 3000) found.clear();
  found.set(key, best);
  if (least > 1.5 && import.meta.env?.DEV && warned.size < 6 && !warned.has(limb + to.map(Math.round))) { warned.add(limb + to.map(Math.round)); console.warn(`reach: ${limb} misses [${to.map((v) => v.toFixed(0))}] by ${least.toFixed(1)}${far ? ', too far for the arm' : ''}`); }
  return best;
}
type Limb = 'handL' | 'handR' | 'footL' | 'footR';
interface Reach { bend?: V3; grip?: V3; point?: V3 }
/** Elbows searched for once stay found: poses come round again every loop. */
const found = new Map<string, Pose>(), warned = new Set<string>();
/** One answer, walked toward in n steps. */
function solve(pose: Pose, o: Place, limb: Limb, to: V3, x: Reach, gain = 1, n = 5): Pose {
  const s = limb.endsWith('L') ? 'L' : 'R', out = s === 'L' ? 1 : -1, leg = limb.startsWith('foot'), up = `${leg ? 'leg' : 'arm'}${s}` as Joint, low = `${leg ? 'shin' : 'fore'}${s}` as Joint, U = leg ? THIGH : UPPER, F = leg ? SHIN : FORE;
  const root = frame([0, 0, 0], o.rot), k = o.scale ?? 1, a = o.at ?? [0, 0, 0], inv = (m: M, v: V3): V3 => on(within(m, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]), v);
  let p: Pose = { ...pose, [limb]: x.grip ? [0, 0, 0] : pose[limb] }, aim = to;
  for (let i = 0; i < n; i++) {
    const J = joints(p, widthOf(o)), base = leg ? J.hips : J.body, S = on(J[up], [0, 0, 0]);
    // The goal and the elbow's direction, seen from the shoulder in the body's own frame.
    const G = inv(root, [(aim[0] - a[0]) / k, (aim[1] - a[1]) / k, (aim[2] - a[2]) / k]), D = inv(base, [G[0] - S[0], G[1] - (o.seated ? 0 : HIP) - S[1], G[2] - S[2]]);
    const d = Math.min(U + F - 0.05, Math.max(Math.abs(U - F) + 1, Math.hypot(...D))), N = unit(D), B = inv(base, inv(root, x.bend ?? (leg ? on(root, [0, 0.3, 1]) : on(root, [out * 0.7, -1, -0.5]))));
    const side = unit([B[0] - N[0] * dot(B, N), B[1] - N[1] * dot(B, N), B[2] - N[2] * dot(B, N)]), c = (U * U + d * d - F * F) / (2 * U * d), q = Math.sqrt(Math.max(0, 1 - c * c));
    const A: V3 = unit([N[0] * c + side[0] * q, N[1] * c + side[1] * q, N[2] * c + side[2] * q]), L = unit([N[0] * d - A[0] * U, N[1] * d - A[1] * U, N[2] * d - A[2] * U]), bend = Math.acos(Math.max(-1, Math.min(1, dot(A, L))));
    // An elbow folds toward the arm's own +z, a knee toward −z.
    const w = dot(A, L), f = leg ? -1 : 1, Z = bend < 0.02 ? unit([-side[0], -side[1], -side[2]]) : unit([L[0] - A[0] * w, L[1] - A[1] * w, L[2] - A[2] * w]), z: V3 = [Z[0] * f, Z[1] * f, Z[2] * f], y: V3 = [-A[0], -A[1], -A[2]];
    p = { ...p, [up]: angles(axes(cross(y, z), y, z)), [low]: [-bend * DEG * f, 0, 0] };
    if (x.grip) {
      const W = mul(root, joints(p, widthOf(o))[low]), g = unit(inv(W, x.grip)), Y0: V3 = [0, 1, 0], v = unit([Y0[0] - g[0] * dot(Y0, g), Y0[1] - g[1] * dot(Y0, g), Y0[2] - g[2] * dot(Y0, g)]);
      p = { ...p, [limb]: angles(axes(cross(v, g), v, g)) };
    }
    const now = spot(p, o, limb, x.point ?? (leg ? [0, 0, 0] : [0, -4.6, 0]));
    aim = [aim[0] + gain * (to[0] - now[0]), aim[1] + gain * (to[1] - now[1]), aim[2] + gain * (to[2] - now[2])];
  }
  return p;
}

/**
 * A flat open hand under something (a coin, a bowl, a bird) or against it: the arm solved so that the fingers point along `fingers` and the palm looks along `palm`,
 * both in scene directions. `to` and `bend` as for `reach`. Use with the hand kinds 'palm', 'flat' and 'open'.
 */
export function offer(pose: Pose, o: Place, limb: 'handL' | 'handR', to: V3, x: { fingers: V3; palm?: V3; bend?: V3 }): Pose {
  const f = unit(x.fingers), y: V3 = [-f[0], -f[1], -f[2]], u = x.palm ?? [0, 1, 0], d = dot(u, y), s = limb === 'handL' ? -1 : 1, X = unit([(u[0] - y[0] * d) * s, (u[1] - y[1] * d) * s, (u[2] - y[2] * d) * s]);
  const W = axes(X, y, cross(X, y)), root = frame([0, 0, 0], o.rot), fore: Joint = limb === 'handL' ? 'foreL' : 'foreR';
  let p = pose;
  for (let i = 0; i < 4; i++) { p = reach(p, o, limb, to, { bend: x.bend }); p = { ...p, [limb]: angles(within(mul(root, joints(p, widthOf(o))[fore]), W)) }; }
  return reach(p, o, limb, to, { bend: x.bend });
}

// ---- cloth
const zig = (i: number) => (i & 1 ? 1 : -1);
/** Pleat n of m at u = 0…1 round the cloth, v down it: where along the cloth that is (0…1), how far out it stands (−0.5…0.5), whether it is the narrow face turned away, which opens from nothing at the top. */
const pleat = (u: number, v: number, m: number, seed: number): [number, number, boolean] => {
  const w = Math.min(u * m, m - 1e-6), i = Math.floor(w), p = (w - i) * 2, back = p < 1, q = back ? p : p - 1, at = (j: number) => (j % m === 0 ? j / m : (j + 0.7 * (hash(j, seed) - 0.5)) / m), g = (0.04 + 0.24 * v) / m;
  return [back ? at(i) + g * q : at(i) + g + (at(i + 1) - at(i) - g) * q, (back ? 0.5 - q : q - 0.5) * (0.65 + 0.7 * hash(back && q < 0.5 ? (i + m - 1) % m : i, seed + 3)), back];
};
/** Cloth seen on its narrow faces: a tone deeper, so a pleat stays a line in any light. */
const crease = (paint: (u: number, v: number, side: 1 | -1) => number, m: number) => (u: number, v: number, side: 1 | -1): number => (side < 0 && m && (u * m) % 1 < 0.5 ? mix(paint(u, v, side), 0x3a1838, 0.2) : paint(u, v, side));
/** A hanging skirt: rings of stiff folds from the waist down. */
function hanging(c: Clay, o: NonNullable<Look['skirt']>, she: boolean, seed: number, J: Record<Joint, M>): void {
  // Cloth lies on the legs instead of letting them through.
  const legs = (['L', 'R'] as const).flatMap((s) => { const [a, b, d] = [J[`leg${s}`], J[`shin${s}`], J[`foot${s}`]].map((m) => on(m, [0, 0, 0])); return [[a, b, 8.6, 7], [b, d, 6.6, 5.4]] as [V3, V3, number, number][]; });
  const clear = (p: V3): V3 => {
    let [x, z] = [p[0], p[2]];
    if (p[1] > -2) return p;
    for (const [a, b, r0, r1] of legs) {
      const D = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = Math.max(0, Math.min(1, ((x - a[0]) * D[0] + (p[1] - a[1]) * D[1] + (z - a[2]) * D[2]) / (D[0] ** 2 + D[1] ** 2 + D[2] ** 2))), cx = a[0] + D[0] * t, cy = a[1] + D[1] * t, cz = a[2] + D[2] * t, R = r0 + (r1 - r0) * t + 1.8, h = Math.sqrt(Math.max(0, R * R - (p[1] - cy) ** 2));
      // Only outward: away from the middle of the skirt.
      const ox = p[0], oz = p[2], L = Math.hypot(ox, oz) || 1, ux = ox / L, uz = oz / L, along = (cx - x) * ux + (cz - z) * uz, off = Math.hypot((cx - x) - along * ux, (cz - z) - along * uz);
      if (h > off) { const push = along + Math.sqrt(h * h - off * off); if (push > 0) { x += ux * push; z += uz * push; } }
    }
    return [x, p[1], z];
  };
  const spread = Math.max(...legs.map(([a, b]) => Math.hypot(b[0] - a[0], b[2] - a[2]))), { len, folds = 9, pleats = 0, flare = 1, lining = mix(o.color, 0x2c1830, 0.45), trim, hem = [0, 0] } = o, n = (pleats || folds) * 2, k = len / 60, rows = spread > 7 ? 6 : 3;
  const R = [[she ? 7.5 : 8.7, 6.9], [she ? 10.8 : 10, 8.2], [10.6 + 3 * k * flare, 8.6 + 2.8 * k * flare], [11 + 6 * k * flare, 9 + 5.4 * k * flare]];
  c.sheet(facet((u, v) => {
    const i = Math.round(u * n) % n, a = (u * 2 + 0.5 / folds) * Math.PI, w = v * 3, q = Math.min(2, Math.floor(w)), t = w - q, rx = R[q][0] + (R[q + 1][0] - R[q][0]) * t, rz = R[q][1] + (R[q + 1][1] - R[q][1]) * t;
    const f = 1 + zig(i) * (0.05 + 0.15 * v) * (0.75 + 0.45 * Math.sin(i * 2.7 + seed)), y = 5.4 - (len + 5.4) * v;
    if (pleats) { const [at, out] = pleat(u, v, pleats, seed), b = (at + 0.3 / pleats) * 2 * Math.PI, r = (out * (0.1 + 0.62 * v) * 2 * Math.PI * rx) / pleats; return clear([Math.sin(b) * (rx + r) + hem[0] * v * v, y - (0.5 + out) * 1.2 * v, Math.cos(b) * (rz + r) + hem[1] * v * v]); }
    return clear([Math.sin(a) * rx * f + hem[0] * v * v, y - (1 - Math.abs(Math.sin(i * 1.7 + seed))) * 1.6 * v, Math.cos(a) * rz * f + hem[1] * v * v]);
  }, n, rows), 1.2, crease((u, v, side) => (side > 0 ? lining : trim !== undefined && v > 1 - 3.4 / len ? trim : o.paint ? o.paint(u, v, side > 0 ? -1 : 1) : o.color), pleats));
}
/** A lap: the skirt of someone seated, drawn over both knees, sagging between them and falling to the floor. */
function lap(c: Clay, o: NonNullable<Look['skirt']>, J: Record<Joint, M>): void {
  const { len, lining = mix(o.color, 0x2c1830, 0.45), trim, flare = 1, hem = [0, 0], taut = 0 } = o, kL = on(J.shinL, [0, 0, 0]), kR = on(J.shinR, [0, 0, 0]), fL = on(J.footL, [0, 0, 0]), fR = on(J.footR, [0, 0, 0]);
  const up = 6.4, drop = Math.max(6, len - THIGH), full = Math.min(1, drop / 26);
  // Eleven threads from side to side; each runs waist → knee → floor.
  const T = Array.from({ length: 11 }, (_, i) => {
    const e = i / 5 - 1, a = Math.abs(e), K = e < 0 ? kR : kL, F = e < 0 ? fR : fL, over = Math.exp(-(((a - 0.52) / 0.24) ** 2)), mid = Math.max(0, 1 - a / 0.42), dip = mid * (1 - taut), out = Math.max(0, (a - 0.6) / 0.4), z = zig(i);
    const kx = K[0] + (a - 0.52) * 21 * Math.sign(e || 1), x = mid > 0 ? (kL[0] + kR[0]) / 2 + e * (Math.abs(kL[0] - kR[0]) + 6) : kx;
    const kz = (e === 0 ? (kL[2] + kR[2]) / 2 : K[2]) + 5.8 - dip * 4 - out * 12, ky = (e === 0 ? (kL[1] + kR[1]) / 2 : K[1]) + up * (over + (1 - over) * mid * taut) - dip * 5 - out * 9;
    const fx = x + z * 0.9 + e * 7 * flare + (F[0] - K[0]) * 0.5 + hem[0], fy = Math.max(ky - drop - 6, (e === 0 ? Math.min(kL[1], kR[1]) : K[1]) - drop + z * 0.8 * full), fz = kz + (F[2] - K[2]) * 0.55 * (1 - mid * 0.5) + (z > 0 ? 2.6 : -1.6) * full + hem[1];
    return { waist: [e * 8.6, 5 - a * 2, 7.4 - a * a * 6] as V3, hip: [e * 12.4, 6.2 - out * 7 + mid * 0.6, 9 - a * a * 8] as V3, knee: [x, ky, kz] as V3, bend: [x + e * 1.5, ky - 6 * full, kz + 2.4 * full - mid * 1.5] as V3, floor: [fx, fy, fz] as V3 };
  });
  const row = ['waist', 'hip', 'knee', 'bend', 'floor'] as const;
  c.sheet(facet((u, v) => {
    const i = Math.min(10, Math.max(0, Math.round(u * 10))), j = Math.min(3, Math.floor(v * 4 - 1e-6 < 0 ? 0 : v * 4 - 1e-6)), t = v * 4 - j, A = T[i][row[j]], B = T[i][row[j + 1]];
    return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t];
  }, 10, 4), 1.3, (u, v, side) => (side > 0 ? lining : trim !== undefined && v > 0.95 ? trim : o.paint ? o.paint(u, v, side > 0 ? -1 : 1) : o.color));
}
/** A cloak from the shoulders: left edge, round the back, right edge. */
function cloakShape(c: Clay, o: NonNullable<Look['cloak']>, seated: boolean): void {
  const { len, open = 100, flare = 1, folds = 6, pleats = 0, lining = mix(o.color, 0x2c1830, 0.45), trim, hem = [0, 0] } = o, n = (pleats || folds) * 2, g = (open / 360) * Math.PI, k = len / 90;
  c.sheet(facet((u, v) => {
    const [at, out] = pleats ? pleat(u, v, pleats, 5) : [u, 0], i = Math.round(u * n), a = g + at * (Math.PI * 2 - g * 2), f = pleats ? 1 + (out * Math.max(0, v - 0.1) * 0.62 * (Math.PI * 2 - g * 2)) / pleats : 1 + zig(i) * (0.02 + 0.13 * v) * (0.8 + 0.4 * Math.sin(i * 2.3 + 1)), w = Math.max(0, (v - 0.2) / 0.8);
    const rx = v < 0.2 ? 6 + (16.2 - 6) * (v / 0.2) : 16.2 + 9 * k * flare * w, rz = v < 0.2 ? 5.6 + (12 - 5.6) * (v / 0.2) : 12 + 8 * k * flare * w, y = v < 0.2 ? 34.6 - 4 * (v / 0.2) ** 1.8 : 30.6 - (len - 5) * w;
    if (seated && y < 6) {
      // Behind, it lies on the seat; at the sides it spills over and down to the floor.
      const S = Math.sin(a), side = Math.min(1, Math.max(0, (Math.abs(S) + Math.cos(a) * 0.6 - 0.35) / 0.4)), t = Math.min(1, (6 - y) / 14);
      return [Math.sign(S) * Math.max(Math.abs(S) * rx * f, side * (o.seat ?? 19) * Math.min(1, t * 1.6)) + hem[0] * w * w, side > 0.5 ? y : 2 + (y - 2) * side, Math.max(Math.cos(a) * rz * f - 1, -13) + side * t * 13 + hem[1] * w * w];
    }
    return [Math.sin(a) * rx * f + hem[0] * w * w, y, Math.cos(a) * rz * f - 1 + hem[1] * w * w];
  }, n, 5), 1.4, crease((u, v, side) => (side > 0 ? lining : trim !== undefined && (u < 0.045 || u > 0.955 || v > 1 - 4 / len) ? trim : o.paint ? o.paint(u, v, side > 0 ? -1 : 1) : o.color), pleats));
}
/** Sleeve and arm for one side. */
function arm(k: Kit, n: string, g: string, s: 1 | -1, o: Look, J: Record<Joint, M>, size: number): void {
  const side = s > 0 ? 'L' : 'R', skin = o.skin ?? SKIN.fair, she = o.sex === 'woman', w = she ? 0.84 : 1, T = o.top, kind = T ? T.sleeves ?? 'tight' : 'none', col = T?.sleeve ?? T?.color ?? skin, paint = T?.sleeve === undefined ? T?.paint ?? col : col;
  const upper = { group: g, res: 1.6 * size, soft: 0.5 }, base = o.apart?.includes(side) ? { ...upper, group: `${g}.arm${side}` } : upper;
  k.clay(`${n}.arm${side}.s`, { ...upper, parent: `${n}.arm${side}` }, (c) => {
    const bare = kind === 'none', p = bare ? skin : paint, r = bare ? w : w * 1.16;
    c.plate([[-UPPER - 0.4, 2.6 * r, 2.8 * r], [-12, 3.1 * r, 3.5 * r], [-4, 3.6 * r, 4.0 * r], [-0.6, 3.4 * r, 3.7 * r], [1.6, 1.5 * r, 2.4 * r]], p, { n: 7 });
    if (kind === 'puff') c.plate([[-14, 4, 4.2], [-10, 6.8, 7], [-2, 7.4, 7.6], [3.6, 4.6, 5]], paint, { n: 8 });
  });
  k.clay(`${n}.fore${side}.s`, { ...base, parent: `${n}.fore${side}` }, (c) => {
    const bare = kind === 'none' || kind === 'rolled' || kind === 'puff', r = bare ? w : w * 1.14, tight = T?.cuff ?? (kind === 'wide' ? T?.lining ?? col : col);
    c.plate([[-FORE - 0.6, 1.9 * r, 2.2 * r], [-11, 2.6 * r, 3.0 * r], [-3, 3.1 * r, 3.4 * r], [2.2, 2.6 * r, 2.9 * r]], bare ? skin : kind === 'wide' ? tight : paint, { n: 7 });
    if (kind === 'rolled') c.plate([[-6, 4.0 * w, 4.2 * w], [-1, 4.4 * w, 4.6 * w], [3, 3.6 * w, 3.8 * w]], paint, { n: 7 });
    if (T?.cuff !== undefined && kind !== 'wide') c.plate([[-FORE - 1, 3.0 * w, 3.3 * w], [-FORE + 2.6, 3.2 * w, 3.5 * w]], T.cuff, { n: 7 });
  });
  if (kind === 'wide') {
    // A hanging sleeve: hugs the arm on top, falls away below in two folds. Its first quarter closes over the elbow, so a bent arm shows no hole.
    const d = down(J[`fore${side}`]), q = Math.hypot(d[0], d[2]) || 1, D: V3 = [d[0] / q, 0, d[2] / q], X: V3 = [D[2], 0, -D[0]], hang = 5 + 15 * (T!.drop ?? 1) * Math.min(1, q), lining = T!.lining ?? mix(col, 0x2c1830, 0.45), along = (w: number) => Math.max(0, (w * 4 - 1) / 3);
    k.clay(`${n}.sleeve${side}`, { ...base, res: 0.8 * size, parent: `${n}.fore${side}`, turn: 0.25 }, (c) => c.sheet(facet((u, w) => {
      const v = along(w), cap = Math.max(0, 1 - w * 4), a = u * Math.PI * 2, C = Math.cos(a), S = Math.sin(a), y = 6 - v * (FORE + 2.5) + 1.4 * cap, low = Math.max(0, -C), r = (4.4 + 1.6 * v) * (1 - 0.92 * cap), reach = -C * r + low ** 3 * hang * v * v;
      return [X[0] * S * r * (1 - low * 0.35 * v) + D[0] * reach, y + d[1] * low * low * 5 * v, X[2] * S * r * (1 - low * 0.35 * v) + D[2] * reach];
    }, 10, 4), 1.1, (u, w, sd) => (sd < 0 ? lining : T!.trim !== undefined && along(w) > 0.88 ? T!.trim : T!.sleevePaint?.(u, along(w)) ?? col)));
  }
  k.clay(`${n}.hand${side}.s`, { ...base, res: 2.2 * size, parent: `${n}.hand${side}`, scale: she ? 0.88 : 1 }, (c) => handShape(c, s, o.hands?.[side] ?? 'open', o.hands?.color ?? skin, o.face?.bold, o.hands?.lines === false ? 'none' : size >= (she ? 1.24 : 1.1) ? 'big' : 'small'));
}
function leg(k: Kit, n: string, g: string, s: 1 | -1, o: Look, size: number, hidden: boolean, under: boolean, tuck: boolean): void {
  const side = s > 0 ? 'L' : 'R', skin = o.skin ?? SKIN.fair, L = o.legs ?? {}, col = (s < 0 ? L.right : undefined) ?? L.color ?? skin, w = o.sex === 'woman' ? 0.92 : 1, shoe = L.shoe ?? 'bare', sc = shoe === 'bare' ? L.color ?? skin : L.shoeColor ?? 0x7a4a2a, base = { group: g, res: 1.3 * size, soft: 0.5 };
  if (!hidden) {
    k.clay(`${n}.leg${side}.s`, { ...base, parent: `${n}.leg${side}` }, (c) => c.plate([[-THIGH - 1.5, 3.4 * w, 3.7 * w, 0, 0.3], [-20, 4.6 * w, 5.0 * w, 0, 0.4], [-6, 6.0 * w, 6.4 * w], [under ? -4 : 3, 5.6 * w, 6.2 * w]], col, { n: 8 }));
    k.clay(`${n}.shin${side}.s`, { ...base, parent: `${n}.shin${side}` }, (c) => {
      c.plate([[-SHIN - 1, 2.1 * w, 2.5 * w], [-19, 3.0 * w, 3.5 * w, 0, -0.6], [-9, 4.0 * w, 4.5 * w, 0, -1], [-1, 3.5 * w, 3.7 * w], [2.4, 2.8 * w, 3 * w]], col, { n: 8 });
      if (shoe === 'boot' || shoe === 'cuffed') c.plate([[-SHIN - 1, 2.9, 3.3], [-17, 3.9, 4.3, 0, -0.5], [-10, 4.6, 5.0, 0, -0.6]], sc, { n: 8 });
      if (shoe === 'cuffed') c.plate([[-15, 5.4, 5.8, 0, -0.5], [-9, 5.0, 5.4, 0, -0.5]], L.sole ?? mix(sc, 0xffffff, 0.35), { n: 8 });
    });
  }
  if (shoe === 'none') return;
  k.clay(`${n}.foot${side}.s`, { ...base, parent: `${n}.foot${side}` }, (c) => {
    if (tuck) c.at([0, -1.4, -0.6], [20, 0, 0], () => c.profile([[-2.6, -4], [-2.4, 1.6], [2, 1.8], [5.4, -1.4], [8, -2.8], [8.2, -4]], (x, z) => Math.abs(x) - 2.3 + Math.max(0, z - 5) * 0.3, sc));
    else if (shoe === 'bare') {
      c.profile([[-4, -5.4], [-3.8, 1.4], [2, 1.8], [6.4, -2.2], [11, -4], [11.2, -5.4]], (x, z) => Math.abs(x) - 2.6 - Math.max(0, Math.min(z, 7)) * 0.14 + Math.max(0, z - 8) * 0.3, sc);
      c.tint(() => { for (const x of [-1.5, -0.2, 1.2]) c.box(x + 0.5 * s, -4, 10, 0.4, 3, 3.6, 0, mix(sc, 0x6a3038, 0.5)); });
    } else c.profile([[-4.2, -5.4], [-4, 2.4], [2.4, 2.8], [7, -1.8], [15, -4.4], [15.4, -5.4]], (x, z) => Math.abs(x) - 3.3 + Math.max(0, z - 4) * 0.2, sc);
  });
}

/** One person, dressed. See the top of the file. */
export function person(k: Kit, n: string, pose: Pose, o: NodeOpts & { seated?: boolean } & Look = {}): void {
  const she = o.sex === 'woman', child = o.age === 'child', skin = o.skin ?? SKIN.fair, size = Math.max(0.6, Math.min(1.25, (o.scale ?? 1) * 0.75)), g = o.group ?? n, J = joints(pose);
  const look: Look = { ...o, face: { bold: Math.max(1, Math.min(1.7, 1.7 / (o.scale ?? 1))), ...o.face } }, seated = !!o.seated, S = she || child ? WOMAN : MAN;
  skeleton(k, n, pose, { width: child ? 0.8 : she ? 0.84 : 0.92, at: o.at, rot: o.rot, scale: o.scale, parent: o.parent, seated, group: g, pop: o.pop, shade: o.shade });
  const base = { group: g, res: 1.5 * size, soft: 0.5 };
  // Torso
  k.clay(`${n}.body.s`, { ...base, res: (o.top ? 2.3 : 1.7) * size, soft: she ? 1.6 : 0.8, parent: `${n}.body` }, (c) => {
    const T = o.top, p: Paint = T ? T.paint ?? T.color : skin, w = she ? 0.9 : 1, e = T ? 1 : 0.92;
    c.plate([[-6, 9.4 * e, 7.4 * e], [2, (she ? 6.8 : 8.0) * e, 6.2 * e], [9, (she ? 7.2 : 8.8) * e, 6.6 * e], [19, 10.9 * w * e, 7.6 * e, 0, 0.6], [27, 11.2 * w * e, 6.4 * e, 0, -0.2], [31.4, 8 * w, 5.4, 0, -0.6], [34, 4.0, 4.2, 0, -0.6]], p, { n: 10, turn: 18 });
    if (she) c.soft(2, () => c.mirror(() => c.at([4.1, 18.6, 5.6], [16, 10, 0], () => c.plate([T ? [-10, 2.4, 0.6] : [-4.4, 2.6, 2.4], [-1.2, 4.2, 4.0], [4.6, 2.2, 1.4]], p, { n: 8 }))));
    c.plate([[28, 3.6 * w, 3.7, 0, -0.8], [38, 3.1 * w, 3.3, 0, -0.4]], T?.neck === 'high' ? T.color : skin, { n: 8 });
    c.tint(() => {
      if (T && T.neck !== 'high' && T.neck !== 'none') { const deep = T.neck === 'v' ? 12 : 5, f = poly([[-6.4, 36], [-6.4, 44], [6.4, 44], [6.4, 36], [T.neck === 'v' ? 3.4 : 5.4, 30.5], [0, 33 - deep], [T.neck === 'v' ? -3.4 : -5.4, 30.5]]); if (T.trim !== undefined) c.shape([-9, 18, 0, 9, 38, 12], (x, y) => f(x, y) - 1.6, T.trim); c.shape([-7, 18, 0, 7, 38, 12], (x, y) => f(x, y), skin); }
    });
    if (o.top?.belt !== undefined) c.plate([[3, she ? 8.6 : 9.8, 8.0], [6.2, she ? 8.2 : 9.5, 7.7]], o.top.belt, { n: 10, turn: 18 });
  });
  // Head: small, on a clear neck. Two faces, so eyes can close.
  k.pivot(`${n}.skull`, { parent: `${n}.head`, at: [0, 1.6, 1], scale: child ? 1.12 : 0.88 });
  const top = { parent: `${n}.skull`, group: g, res: 2.6 * size, soft: 0.5 }, mood = o.face?.mood ?? 'calm';
  k.clay(`${n}.face`, top, (c) => face(c, look, mood));
  if (mood !== 'sleep') k.clay(`${n}.blink`, top, (c) => face(c, look, mood === 'cry' ? 'cry' : 'sleep'));
  if (o.face?.gaze) for (const [s, to] of [['R', -1], ['L', 1]] as const) k.clay(`${n}.gaze${s}`, { ...top, res: 4 }, (c) => glance(c, look, mood, to));
  if (o.hair && o.hair.style !== 'none') k.clay(`${n}.hair`, { ...top, group: `${g}.hair`, res: (o.hair.style === 'locks' ? 2.2 : 1.7) * size, turn: 0.2 }, (c) => hair(c, o.hair!, S));
  if (o.beard) k.clay(`${n}.beard`, { ...top, group: `${g}.hair`, res: 1.9 * size, turn: 0.2 }, (c) => beard(c, o.beard!));
  for (const s of [1, -1] as const) { arm(k, n, g, s, o, J, size); leg(k, n, g, s, o, size, !!o.skirt && !o.skirt.wrap && o.skirt.len > 50, !!o.skirt, !seated && !!o.skirt && !o.skirt.wrap && o.skirt.len >= 58 && !o.legs?.shoe); }
  const cloth = { group: `${g}.cloth`, res: 0.7 * size, turn: 0.3 }, sway = (a: V3 | undefined, len: number) => (a ? { from: [0, 0, 0] as V3, along: [0, -len, 0] as V3, amp: a, cycles: 1, waves: 0.6 } : undefined);
  if (o.skirt) {
    const K = o.skirt;
    if (seated) k.clay(`${n}.skirt`, { ...cloth, group: g, parent: `${n}.hips` }, (c) => lap(c, K, joints({ ...pose, hips: [0, 0, 0] })));
    else if (K.wrap) {
      const w = she ? 1 : 1.06, a = Math.min(K.len, THIGH + 1), down2 = K.len - THIGH, cloth2 = { ...cloth, group: g, res: 1.1 * size };
      for (const [side, x] of [['L', 1], ['R', -1]] as const) {
        k.clay(`${n}.wrap${side}`, { ...cloth2, parent: `${n}.leg${side}` }, (c) => c.plate([[-a, 6.4 * w + (down2 > 0 ? 0 : 2.4), 7.2 * w + (down2 > 0 ? 0 : 2.6), 0.5 * x], [-a * 0.45, 7.4 * w, 7.8 * w, 0.4 * x], [2, 6.6 * w, 7.2 * w], [6, 3.6, 5]], K.color, { n: 7, turn: 12 }));
        if (down2 > 0) k.clay(`${n}.wrap2${side}`, { ...cloth2, parent: `${n}.shin${side}` }, (c) => c.plate([[-down2, 6.2 + down2 * 0.12, 7 + down2 * 0.16], [-down2 * 0.4, 5.4, 6.4], [2, 5.9, 6.6], [5, 3.6, 4.4]], K.color, { n: 7, turn: 12 }));
      }
      k.clay(`${n}.skirt`, { ...cloth2, parent: `${n}.hips` }, (c) => c.plate([[-5, 11 * w, 8.8], [0, 10.6 * w, 8.4], [5.4, 7.7 * w, 6.9]], K.color, { n: 9, turn: 10 }));
    } else k.clay(`${n}.skirt`, { ...cloth, group: g, parent: `${n}.hips`, wave: sway(K.sway, K.len) }, (c) => hanging(c, K, she, n.length, joints({ ...pose, hips: [0, 0, 0] })));
  }
  if (o.cloak) {
    const C = o.cloak;
    k.clay(`${n}.cloak`, { ...cloth, parent: `${n}.body`, wave: C.sway && { from: [0, 28, 0], along: [0, -C.len, 0], amp: C.sway, cycles: 1, waves: 0.6 } }, (c) => cloakShape(c, C, seated));
    if (C.collar !== undefined) k.clay(`${n}.collar`, { ...cloth, parent: `${n}.body`, res: 1.1 * size }, (c) => c.plate([[23, 15.8, 11.4, 0, 0.4], [27.5, 14.6, 10.4], [31.6, 9, 7.4, 0, -0.4], [34.4, 6, 5.8, 0, -0.4]], C.collar!, { n: 10, turn: 18 }));
  }
  if (o.hood) {
    const H = o.hood, dark = H.lining ?? mix(H.color, 0x20122a, 0.62);
    if (H.up) k.clay(`${n}.hood`, { ...top, res: 1.5 * size, group: `${g}.cloth`, turn: 0.25 }, (c) => {
      carve(c, [[6.4, 16.4], [4.2, 12], [2.6, 6], [2.2, 0], [4.4, -6], [-9, -6], [-11.4, 4], [-11.6, 12], [-15.5, 15.4], [-8, 19.4], [1, 21.6], [5.4, 20.2]], [[0, 22], [4, 20.6], [7.4, 15.6], [8, 9], [8.2, 0], [10.4, -6], [0, -6]], [[0, 9], [4.4, 8.4], [8, 4], [9.6, -2], [7, -9], [2.6, -16], [0, -16]], H.color);
      c.cut(() => carve(c, [[12, 16.8], [-1, 17], [-4, 10], [-2, -7], [12, -7]], [[0, 18], [3.6, 17.4], [5.9, 14], [6.2, 8], [5.4, 0], [3.4, -7], [0, -7]], [[0, 14], [7, 14], [7, -4], [0, -4]], dark));
    });
    else k.clay(`${n}.hood`, { ...cloth, parent: `${n}.body`, res: 1.1 * size }, (c) => { c.plate([[25, 14, 10.4], [30, 10.6, 8.8, 0, -0.6], [34, 8.4, 8, 0, -1.6]], H.color, { n: 9 }); c.at([0, 30, -7], [-30, 0, 0], () => c.plate([[-6, 3, 1.6], [0, 7.4, 3.4], [5, 7.6, 4.4]], H.color, { n: 8 })); });
  }
}

/** Paint for `top` where the card has bare skin (use with neck: 'none'): a length of cloth over one shoulder and across the body. */
export const drape = (color: number, skin: number, shoulder: 1 | -1 = 1): Paint => (x, y) => (y < 25 + x * shoulder * 1.1 ? color : skin);

/** Quiet life: breath, a slow turn of the head, a blink now and then. t is the held time. `calm` scales it all. */
export function idle(r: Rig, n: string, t: number, o: { calm?: number; phase?: number; beats?: number; blinks?: readonly number[]; mood?: Mood; /** Where the eyes go (people built with face.gaze). */ gaze?: -1 | 0 | 1 } = {}): void {
  const { calm = 1, phase = 0, beats = 2, blinks = [0.31, 0.78] } = o, b = wave(t, beats, phase);
  r.turn(`${n}.body`, 1.1 * b * calm, 0, 0);
  r.turn(`${n}.head`, (-0.8 * b + 1.4 * wave(t, 1, phase + 0.2)) * calm, 3 * wave(t, 1, phase + 0.35) * calm, 0);
  for (const s of ['L', 'R']) r.turn(`${n}.arm${s}`, 0.9 * wave(t, beats, phase - 0.08) * calm, 0, (s === 'L' ? 0.8 : -0.8) * b * calm);
  if (o.mood !== 'sleep') { const shut = blinks.some((a) => Math.abs(((t + phase + 1) % 1) - a) < 0.014); r.show(`${n}.blink`, shut); r.show(`${n}.face`, !shut); if (o.gaze !== undefined) look(r, n, o.gaze, shut); }
}
/** Eyes to the person's right (−1), ahead (0) or left (1), for people built with `face: { gaze: true }`. Every frame; `shut` while they blink. */
export function look(r: Rig, n: string, to: -1 | 0 | 1, shut = false): void {
  r.show(`${n}.gazeR`, to < 0 && !shut); r.show(`${n}.gazeL`, to > 0 && !shut);
}

/** Show a person in another pose: call each frame after `idle` with the pose they were built in and the one wanted now (from `reach`, or your own). */
export function strike(r: Rig, n: string, built: Pose, now: Pose): void {
  for (const j of new Set([...Object.keys(built), ...Object.keys(now)]) as Set<Joint>) {
    const a = built[j] ?? [0, 0, 0], b = now[j] ?? [0, 0, 0], d = [0, 1, 2].map((i) => ((b[i] - a[i] + 540) % 360) - 180);
    if (d.some((v) => Math.abs(v) > 0.01)) r.turn(`${n}.${j}`, d[0], d[1], d[2]);
  }
}
/** Between two poses, t = 0…1. */
export const blend = (a: Pose, b: Pose, t: number): Pose => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)]) as Set<Joint>].map((j) => { const p = a[j] ?? [0, 0, 0], q = b[j] ?? [0, 0, 0]; return [j, [0, 1, 2].map((i) => p[i] + (((q[i] - p[i] + 540) % 360) - 180) * t)]; })) as Pose;

export const POSES = {
  stand: { armL: [6, 0, 8], foreL: [-16, 0, 0], armR: [6, 0, -8], foreR: [-16, 0, 0], legL: [0, 0, 3], legR: [0, 0, -3], footL: [0, 14, 0], footR: [0, -14, 0] },
  /** Hips at y = 0: put a `seated` figure at the height of the seat, plus about 5. */
  sit: { armL: [-22, 0, 14], foreL: [-62, -20, 0], armR: [-22, 0, -14], foreR: [-62, 20, 0], legL: [-84, 0, 14], shinL: [84, 0, -10], legR: [-84, 0, -14], shinR: [84, 0, 10], footL: [0, 10, 0], footR: [0, -10, 0] },
  stride: { body: [3, 0, 0], legL: [-24, 0, 3], shinL: [10, 0, 0], legR: [16, 0, -3], shinR: [18, 0, 0], armL: [18, 0, 8], foreL: [-20, 0, 0], armR: [-20, 0, -8], foreR: [-26, 0, 0] },
  kneel: { legL: [-88, 0, 6], shinL: [88, 0, 0], legR: [-2, 0, -4], shinR: [92, 0, 0], footR: [40, 0, 0], armL: [-30, 0, 6], foreL: [-60, 0, 0], armR: [-30, 0, -6], foreR: [-60, 0, 0] },
} satisfies Record<string, Pose>;

const stage = (k: Kit, r = 130) => {
  k.sky({ stops: [[-0.2, 0xe8dcc0], [0.05, 0xd8d8cc], [0.4, 0x9cc4cc], [1, 0x6aa4bc]] });
  k.light({ dir: [-0.6, 0.7, 0.55], tones: 'day', area: { r, at: [0, 60, 0] } });
  k.land({ rect: [-260, -160, 260, 160], color: 0xc8a870 });
};
/** Eight heads. */
export const heads = defineScene({ loop: 4, build(k) {
  stage(k);
  const L: Look[] = [
    { hair: { style: 'short', color: 0x4a2c20 }, face: { mood: 'stern' }, top: { color: 0xb8323a } },
    { sex: 'woman', skin: SKIN.fair, hair: { style: 'long', color: 0xe0a63e }, top: { color: 0x5a86a8 } },
    { age: 'old', skin: SKIN.warm, hair: { style: 'long', color: 0xe6e2dc }, beard: { style: 'long', color: 0xe6e2dc }, top: { color: 0x7e3a34 }, face: { mood: 'stern' } },
    { age: 'young', hair: { style: 'bob', color: 0xc98a34 }, skin: SKIN.fair, top: { color: 0x4f7a56 } },
    { sex: 'woman', skin: SKIN.warm, hair: { style: 'bun', color: 0x3a2430 }, face: { mood: 'sleep' }, top: { color: 0xe8e2d4, neck: 'v' } },
    { skin: SKIN.tan, hair: { style: 'curls', color: 0xf0c850 }, face: { mood: 'glad' }, top: { color: 0x8a5a9a } },
    { skin: SKIN.warm, hair: { style: 'fringe', color: 0x5a2c1c }, beard: { style: 'point', color: 0x5a2c1c }, face: { mood: 'sad' }, top: { color: 0x3a4a6a } },
    { skin: SKIN.brown, hair: { style: 'swept', color: 0x2a1a20 }, face: { mood: 'cry' }, top: { color: 0xd08a3a } },
  ];
  L.forEach((l, i) => person(k, `p${i}`, POSES.stand, { ...l, at: [(i % 4) * 52 - 78, i < 4 ? -70 : -150, i < 4 ? 0 : 60], scale: 1.6 }));
}, tick(r) { for (let i = 0; i < 8; i++) if (i !== 4) r.show(`p${i}.blink`, false); }, audio: { layers: [] } });
/** A wardrobe: tunic, gown, robe and cloak, seated queen, hermit. */
export const wardrobe = defineScene({ loop: 4, build(k) {
  stage(k, 200);
  person(k, 'page', POSES.stride, { at: [-150, 0, 0], rot: [0, 25, 0], hair: { style: 'bob', color: 0x8a4a28 }, top: { color: 0x3f6f58, sleeves: 'rolled', belt: 0x5a3424, trim: 0xe8d8a8 }, skirt: { color: 0x3f6f58, len: 26, flare: 1.6 }, legs: { color: 0xd8b880, shoe: 'cuffed', shoeColor: 0x8a5230 } });
  person(k, 'lady', POSES.stand, { at: [-95, 0, 0], sex: 'woman', hair: { style: 'long', color: 0xe0a63e }, top: { color: 0xe8e4da, sleeves: 'wide', lining: 0xb8c0d0 }, skirt: { color: 0xe8e4da, len: 60 } });
  person(k, 'mage', { ...POSES.stand, armR: [-150, 0, -18], foreR: [-20, 0, 0], armL: [-8, 0, 26], foreL: [-8, 0, 0] }, { at: [-32, 0, 0], hair: { style: 'short', color: 0x2c2028 }, top: { color: 0xe8e4da, sleeves: 'wide', sleeve: 0xb8323a, lining: 0xe8e4da, belt: 0x4a7a8a }, skirt: { color: 0xe8e4da, len: 58 }, cloak: { color: 0xb8323a, lining: 0x7e1e34, len: 90, open: 90 }, hands: { R: 'fist', L: 'point' } });
  k.clay('seat', { at: [38, 0, -8] }, (c) => c.box(0, 19, 0, 46, 38, 30, 1, 0x9a96a0));
  person(k, 'queen', POSES.sit, { at: [38, 43, 0], seated: true, sex: 'woman', hair: { style: 'long', color: 0xb8622c }, top: { color: 0xd8a83c, neck: 'v', trim: 0xf0e4c0 }, skirt: { color: 0xd8a83c, len: 62 }, cloak: { color: 0xe8e4da, lining: 0x9a90a8, len: 84, open: 130 }, hands: { R: 'fist', L: 'flat' }, legs: { shoe: 'shoe', shoeColor: 0x8a3a2a } });
  person(k, 'hermit', { ...POSES.stand, body: [8, 0, 0], head: [14, 0, 0], armR: [-86, 0, -10], foreR: [-10, 0, 0], armL: [-40, 0, 6], foreL: [-60, 0, 0] }, { at: [112, 0, 0], rot: [0, -40, 0], age: 'old', hair: { style: 'none', color: 0xe6e2dc }, beard: { style: 'long', color: 0xe6e2dc }, top: { color: 0x8a8690, sleeves: 'wide' }, skirt: { color: 0x8a8690, len: 61 }, cloak: { color: 0x9c98a0, len: 92, open: 70 }, hood: { color: 0x9c98a0, up: true }, hands: { R: 'fist', L: 'fist' }, legs: { shoe: 'shoe' } });
}, tick(r, t) { for (const n of ['page', 'lady', 'mage', 'queen', 'hermit']) idle(r, n, t); }, audio: { layers: [] } });
/** Bare arms and feet, a child, kneeling, a king in profile, hands. */
export const people2 = defineScene({ loop: 4, build(k) {
  stage(k, 200);
  person(k, 'angel', { ...POSES.stand, armR: [-40, 0, -20], foreR: [-70, 0, 0], armL: [-20, 0, 20], foreL: [-60, 0, 0] }, { at: [-140, 0, 0], sex: 'woman', hair: { style: 'curls', color: 0xf0c850 }, top: { color: 0xe8e4da, sleeves: 'wide', neck: 'round' }, skirt: { color: 0xe8e4da, len: 56 }, hands: { R: 'fist', L: 'fist' } });
  person(k, 'eve', POSES.stand, { at: [-90, 0, 0], sex: 'woman', hair: { style: 'long', color: 0xe0a63e }, skin: SKIN.fair, top: { color: 0xe8e0d0, sleeves: 'none', neck: 'none', paint: drape(0xe8e0d0, SKIN.fair) }, skirt: { color: 0xe8e0d0, len: 34, flare: 0.6 }, face: { mood: 'calm' }, hands: { L: 'palm', R: 'open' } });
  person(k, 'child', { ...POSES.stand, armR: [0, 0, -70], armL: [0, 0, 70] }, { at: [-40, 0, 0], scale: 0.62, age: 'child', hair: { style: 'curls', color: 0xe8b04a }, top: { color: 0xf0e8d8, sleeves: 'none' }, skirt: { color: 0xf0e8d8, len: 26 } });
  person(k, 'star', { ...POSES.kneel, body: [26, 0, 0] }, { at: [12, -28, 0], rot: [0, -60, 0], sex: 'woman', hair: { style: 'long', color: 0xe8b04a }, top: { color: 0xd8e4ea, sleeves: 'none', neck: 'none', paint: drape(0xd8e4ea, SKIN.fair) }, skirt: { color: 0xd8e4ea, len: 26, wrap: true }, hands: { R: 'fist', L: 'fist' } });
  k.clay('seat', { at: [82, 0, -4] }, (c) => c.box(0, 19, 0, 40, 38, 40, 1, 0x9a96a0));
  person(k, 'king', { ...POSES.sit, armR: [-50, 0, -20], foreR: [-50, 0, 0] }, { at: [82, 43, 0], rot: [0, -55, 0], seated: true, hair: { style: 'bob', color: 0xa8452a }, beard: { style: 'short', color: 0xa8452a }, top: { color: 0xc2502c, sleeves: 'wide', lining: 0xe0b050, neck: 'high' }, skirt: { color: 0xc2502c, len: 60, trim: 0xe0b050 }, cloak: { color: 0xd8a83c, lining: 0x7e3a34, len: 88, open: 120, collar: 0x3f6f58 }, hands: { R: 'fist', L: 'flat' }, legs: { shoe: 'shoe', shoeColor: 0x4f7a56 } });
  person(k, 'pope', { ...POSES.stand, armR: [-60, 0, -30], foreR: [-100, 0, 0] }, { at: [136, 0, 0], hood: { color: 0x3a5a8a, up: false }, hair: { style: 'fringe', color: 0x5a2c1c }, top: { color: 0x3a5a8a, sleeves: 'puff', sleeve: 0xd86a78, belt: 0x5a3424 }, skirt: { color: 0x3a5a8a, len: 28, flare: 1.4 }, legs: { color: 0xd86a78, right: 0xe8d8a8, shoe: 'boot', shoeColor: 0xb07a3a }, hands: { R: 'bless', L: 'open' } });
}, tick(r, t) { for (const n of ['angel', 'eve', 'child', 'star', 'king', 'pope']) idle(r, n, t); }, audio: { layers: [] } });
/** Pleats, eyes that look aside, knuckles. */
export const tailored = defineScene({ loop: 4, build(k) {
  stage(k, 200);
  person(k, 'a', POSES.stand, { at: [-60, 0, 0], face: { gaze: true }, hair: { style: 'short', color: 0x4a2c20 }, top: { color: 0xb8323a }, skirt: { color: 0xb8323a, len: 60, pleats: 13 }, hands: { L: 'fist', R: 'fist' } });
  person(k, 'b', POSES.stand, { at: [0, 0, 0], sex: 'woman', face: { gaze: true }, hair: { style: 'long', color: 0xe0a63e }, top: { color: 0x5a86a8 }, skirt: { color: 0x5a86a8, len: 60, pleats: 13, trim: 0xe8d8a8 }, cloak: { color: 0xd8c8a8, len: 88, pleats: 10 }, hands: { L: 'fist', R: 'fist' } });
  person(k, 'c', POSES.stride, { at: [60, 0, 0], face: { gaze: true, mood: 'stern' }, hair: { style: 'bob', color: 0x4a2c20 }, top: { color: 0x4f7a56 }, skirt: { color: 0x4f7a56, len: 26, pleats: 11, flare: 1.4 }, legs: { color: 0xd8b880, shoe: 'boot' }, hands: { L: 'fist', R: 'fist' } });
}, tick(r, t) { idle(r, 'a', 0, { gaze: -1 }); idle(r, 'b', 0, { gaze: 1 }); idle(r, 'c', 0); look(r, 'c', t < 0.5 ? 0 : -1); }, audio: { layers: [] } });
