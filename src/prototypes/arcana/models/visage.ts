/**
 * VISAGE: faces drawn as Smith drew them: a head of a few planes with thin strokes laid on it. For `person` through `drawnOn`:
 *
 *   const EVE: Features = { head: HERS, skin, dim, brow, lips, mouth };                    // `half`: one side in shade · `shut`: lids lowered
 *   person(drawnOn(k, faces('e', EVE), { 'e.face': { turn: -0.25 } }), 'e', POSE, { ...PLACE, skin, face: { gaze: true }, … });
 *
 * For a face of its own, `carve` a Head and put strokes on it with `pencil` (the Magician, major-01).
 */
import { curve, poly, type Clay, type P2, type V3 } from '../engine/clay';
import { mix } from '../engine/color';
import { ease } from '../engine/kit';
import { carve } from './people';

export interface Head { side: P2[]; front: P2[]; plan: P2[]; nose: P2[]; noseW: P2[] }
/** A man's head, or an angel's, and a woman's: outlines from the side (z, y), the front (x, y; half) and above (x, z; half), and the nose. */
export const HIS: Head = {
  side: [[4.9, 15], [6.1, 11.8], [5.5, 9.7], [5.9, 6], [6.4, 5], [6.1, 4.2], [6.2, 3.4], [5.6, 2.4], [6, 0.8], [4.8, -0.9], [0.2, 1.6], [-2.4, 3], [-7, 7], [-7.7, 12], [-5, 16.6], [0, 18.2], [3.2, 17.2]],
  front: [[0, 18.2], [3.2, 17.6], [5.2, 15], [5.6, 11], [5.3, 7.4], [4.5, 3.4], [2.4, -0.2], [1.2, -0.9], [0, -0.9]], plan: [[0, 7.4], [1.9, 6.9], [3.7, 5], [5.2, 2.2], [5.7, -1], [5.2, -5], [2.6, -7.8], [0, -7.9]],
  nose: [[4.8, 11], [6, 10.6], [8.2, 6.8], [7.8, 5.9], [4.8, 5.6]], noseW: [[0.45, 11], [0.6, 8.6], [1.15, 6.6], [0.9, 5.6]],
}, HERS: Head = {
  side: [[5, 15], [6, 12], [5.5, 9.8], [5.7, 6.2], [6.2, 5.2], [6, 4.4], [6.1, 3.7], [5.4, 2.7], [5.7, 1.2], [4.6, -0.2], [0.2, 2.2], [-2.4, 3.4], [-6.8, 7], [-7.5, 12], [-5, 16.6], [0, 18.2], [3.2, 17.2]],
  front: [[0, 18.2], [3.2, 17.6], [5, 15], [5.3, 11], [4.9, 7.6], [4, 4.2], [2, 0.6], [0.9, -0.2], [0, -0.2]], plan: [[0, 7], [1.9, 6.5], [3.6, 4.9], [5, 2.2], [5.4, -1], [5, -5], [2.6, -7.6], [0, -7.7]],
  nose: [[4.8, 10.8], [5.8, 10.4], [7.6, 6.9], [7.2, 6.1], [4.8, 5.9]], noseW: [[0.4, 10.8], [0.5, 8.6], [0.95, 6.8], [0.75, 5.9]],
};
const flip = (p: readonly P2[]): P2[] => p.map(([x, y]) => [-x, y]), as = (p: readonly P2[]): readonly P2[] => p;
/** Puts strokes on a head, full in the middle and thin at the ends; or, with `low`, fills the field between two lines (`w` then lifts it over the one before). */
export const pencil = (c: Clay, h: Head, over = 0) => {
  const whole = (p: P2[]) => poly([[-2, p[0][1]], ...p, [-2, p[p.length - 1][1]]]), S = poly(h.side), F = whole(h.front), P = whole(h.plan), N = poly(h.nose), W = whole(h.noseW);
  const skin = (x: number, y: number, d: number): V3 => { const X = Math.abs(x); let z = 9; while (z > 0 && Math.min(Math.max(S(z, y), F(X, y), P(X, z)), Math.max(N(z, y), W(X, y))) > 0) z -= 0.08; return [x, y, z + d + over]; };
  const at = (q: readonly P2[], v: number) => curve(q.map(([x, y]): V3 => [x, y, 0]), v * (q.length - 1));
  return (col: number, w: number, p: readonly P2[], low?: readonly P2[]): void => { c.sheet(Object.assign((u: number, v: number): V3 => { const a = at(p, v), b = low && at(low, v), t = at(p, Math.min(1, v + 0.02)), q = at(p, Math.max(0, v - 0.02)), l = Math.hypot(t[0] - q[0], t[1] - q[1]) || 1, r = ((1 - 2 * u) * w * (0.35 + 0.65 * Math.sin(Math.PI * (0.1 + 0.8 * v)))) / l; return b ? skin(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 0.12 + w) : skin(a[0] - r * (t[1] - q[1]), a[1] + r * (t[0] - q[0]), 0.24); }, { grid: [low ? 3 : 1, 10] as const, exact: true }), 0.12, col); };
};
export interface Features { head: Head; skin: number; /** Skin in shade, brow, lips, the line between them. */ dim: number; brow: number; lips?: number; mouth: number; /** One side of the face lies in shade. */ half?: boolean; shut?: boolean }
const LASH = 0x3c2230, PALE = 0xf6dcc4;
/** One face: calm, brows a little lifted. */
export const visage = (o: Features) => (c: Clay): void => {
  const { head: h, skin, dim } = o, draw = pencil(c, h), edge = (y: number) => 1.2 + 2.9 * ease(Math.min(1, Math.max(0, (y + 1) / 9)));
  carve(c, h.side, h.front, h.plan, o.half ? (x, y) => (x > edge(y) ? dim : skin) : skin);
  carve(c, h.nose, h.noseW, [[0, 9], [1.5, 9], [1.5, 4], [0, 4]], (x, y) => ((o.half && x > 0.2) || y < h.noseW[3][1] + 0.45 ? dim : skin));
  c.mirror(() => c.at([5.5, 7.6, -1], [0, 18, 6], () => c.plate([[-1.9, 0.5, 0.9], [0, 0.8, 1.5], [2, 0.8, 1.7]], skin)));
  for (const m of [as, flip]) {
    draw(o.brow, 0.34, m([[1, 11.1], [2.2, 11.75], [3.6, 11.8], [5, 11]]));
    // Lowered or closed, a lid with its lashes; or an open eye under them.
    if (o.shut) { draw(mix(skin, dim, 0.45), 0, m([[1.2, 9.2], [2.2, 9.75], [3.6, 9.75], [4.7, 9.1]]), m([[1.2, 8.8], [2.2, 8.15], [3.6, 8.1], [4.7, 8.7]])); draw(LASH, 0.36, m([[1, 8.95], [2.1, 8.15], [3.6, 8.05], [5, 8.95]])); }
    else { draw(PALE, 0, m([[1.5, 9.2], [2.9, 9.6], [4.3, 9.1]]), m([[1.6, 8.65], [2.9, 8.3], [4.1, 8.55]])); draw(LASH, 0.08, m([[2, 9.5], [3.8, 9.5]]), m([[2.2, 8.05], [3.6, 8.05]])); draw(LASH, 0.4, m([[1.1, 8.95], [2.1, 9.55], [3.5, 9.65], [5, 8.8]])); }
  }
  if (o.lips !== undefined) draw(o.lips, 0, [[-1.7, 4.2], [0, 4.5], [1.7, 4.2]], [[-1.4, 3.7], [0, 3.1], [1.4, 3.7]]); else draw(dim, 0.22, [[-0.9, 3.05], [0, 2.9], [0.9, 3.05]]);
  draw(o.mouth, 0.36, [[-2.1, 4.16], [-0.7, 4.04], [0.7, 4.04], [2.1, 4.16]]);
};
/** The same eyes looking aside, laid over the others: `to` = −1 their right, 1 their left. */
const aside = (o: Features, to: 1 | -1) => (c: Clay): void => {
  const draw = pencil(c, o.head, 0.2);
  for (const m of [1, -1]) { const e = (p: readonly P2[]): P2[] => p.map(([x, y]) => [m * x, y]), k = 2.9 + 0.55 * to * m; draw(PALE, 0, e([[1.4, 9.2], [2.9, 9.65], [4.4, 9.1]]), e([[1.5, 8.6], [2.9, 8.2], [4.2, 8.5]])); draw(LASH, 0.08, e([[k - 0.85, 9.5], [k + 0.85, 9.5]]), e([[k - 0.7, 8], [k + 0.7, 8]])); draw(LASH, 0.42, e([[1.1, 8.95], [2.1, 9.55], [3.5, 9.65], [5, 8.8]])); }
};
/** All the faces of one person: awake, blinking, and glancing. */
export const faces = (n: string, o: Features): Record<string, (c: Clay) => void> => ({ [`${n}.face`]: visage(o), [`${n}.blink`]: visage({ ...o, shut: true }), [`${n}.gazeR`]: aside(o, -1), [`${n}.gazeL`]: aside(o, 1) });
