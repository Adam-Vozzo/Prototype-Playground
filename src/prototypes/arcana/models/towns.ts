/**
 * TOWNS: castles, cities and bridges in the distance, one for each card that has any; every outline is Smith's own.
 *
 * All of flat planes, so a whole castle is 500 to 3000 triangles and stays sharp however small it is seen.
 * They stand on y = 0, centred on x = 0, front near z = 0 and going back; about 100 wide, so choose `scale` by the scan.
 * What reaches below its foot (hills, water, trees) is yours. Give far ones `shade: 0.5` and `ink: 'soft'` if they come forward too much.
 *
 *   castle(k, name, kind, opts)   kind = card id, and which side of the picture where there are two:
 *     wands-01   60 × 72   pale stepped keep under a pointed turret, for a hilltop
 *     wands-04  190 × 122  long grey wall climbing to a great round tower, red roofs
 *     wands-10   96 × 62   yellow gatehouse with a red roof between garden walls
 *     cups-05    50 × 54   yellow ruin: a tower and a broken bastion
 *     cups-06   250 × 160  yellow court, near: battlemented tower and long slate-roofed house (put the children in front)
 *     cups-10    70 × 44   the little house with the red roof
 *     pentacles-04L 110 × 66, 04R 110 × 86  the city behind the miser: grey towers, yellow towers
 *     pentacles-08  80 × 60  white village with a church tower
 *     pentacles-10 130 × 130 red house, orange tower, yellow wall: what is seen through `archway`
 *     pentacles-14  70 × 150 crowded white towers with red, brown and green caps
 *     major-07L  90 × 100, 07R 90 × 100  the walled city behind the Chariot
 *     swords-08  110 × 118  castle on a stepped crag that falls away to the left
 *   twinTower   major-13 and major-18: one tapering tower with a single window, 44 × 150; put two up, `turn` one away
 *   bridge      cups-05: humped, two arches, 130 × 36
 *   archway     pentacles-10: the great dark gate, 208 × 260, opening to the right; arms, tapestry and chequered border
 *   studios     far1 far2 far3 (all of them in rows), near, feast, gate
 * Tools: tower house rampart slot plank, for a castle of your own.
 */
import type { Clay, P2 } from '../engine/clay';
import { hash, mix } from '../engine/color';
import { defineScene, type Kit, type NodeOpts } from '../engine/kit';
import { arc, block, kite, node, ribbon, STONE, turned, type Stone } from './places';

export const WALL = {
  grey: STONE.grey, white: STONE.white,
  yellow: { base: 0xe6cf78, top: 0xf6e6a4, line: 0x9a7a44, dark: 0x40322e },
  red: { base: 0xd4452e, top: 0xe86a48, line: 0x8c2a28, dark: 0x3c1c26 },
  orange: { base: 0xd9854c, top: 0xeea468, line: 0x9a5434, dark: 0x3c2430 },
} satisfies Record<string, Stone>;
const RED = 0xcf3526, SLATE = 0x9d97a4, INK = 0x2e2438;

/** A flat board between two points of the plan, from y0 up to y1 (which may differ at its two ends). */
export const plank = (c: Clay, a: P2, b: P2, y0: number, y1: number, col: number, y1b = y1): void => kite(c, [a[0], y0, a[1]], [b[0], y0, b[1]], [a[0], y1, a[1]], [b[0], y1b, b[1]], col);
/** A dark opening on a wall that faces us: middle x, sill y. `round` gives it an arched head. */
export function slot(c: Clay, x: number, y: number, z: number, w: number, h: number, col = INK, round = false): void {
  const t = round ? h - w / 2 : h; plank(c, [x - w / 2, z], [x + w / 2, z], y, y + t, col);
  if (round) kite(c, [x - w / 2, y + t, z], [x + w / 2, y + t, z], [x - w * 0.24, y + h, z], [x + w * 0.24, y + h, z], col);
}
interface TowerOpts {
  y?: number; S?: Stone; /** 4 = square, more = round. */ n?: number; /** Width of the head against the foot. */ taper?: number; turn?: number;
  top?: 'teeth' | 'cone' | 'flat' | 'dome'; /** Height of the roof, its colour, how far it stands over. */ roof?: number; color?: number; eave?: number;
  /** Windows: across (−1…1), height as a part of the tower, size. */ win?: readonly (readonly [number, number, number?])[]; pole?: number; flag?: number;
}
/** Tower at x, z; w wide, h to the foot of its roof. */
export function tower(c: Clay, x: number, z: number, w: number, h: number, o: TowerOpts = {}): void {
  const { y = 0, S = STONE.grey, n = 4, taper = 1, top = 'teeth', color = RED, roof = w * 0.8, eave = 1.18, win = [], pole = 0 } = o, R = w / 2 / Math.cos(Math.PI / n);
  c.at([x, y, z], [0, o.turn ?? 0, 0], () => {
    const t = Math.min(w * 0.16, 5), r = R * taper;
    turned(c, [[0, R], [h, r]], n, S.base);
    if (top === 'teeth') {
      const q = r * 1.1; turned(c, [[h - t * 1.2, r], [h - t * 0.6, q], [h + t * 0.4, q], [h + t * 0.4, 0]], n, (_i, j) => (j === 2 ? S.line : j === 1 ? S.base : S.line));
      const m = n > 5 ? 1 : 5, P = (i: number, j: number): P2 => { const a = ((i - 0.5) / n) * 6.28319, b = ((i + 0.5) / n) * 6.28319, u = j / m; return [q * (Math.sin(a) * (1 - u) + Math.sin(b) * u), q * (Math.cos(a) * (1 - u) + Math.cos(b) * u)]; };
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if ((n > 5 ? i : j) % 2 === 0) { const A = P(i, j), B = P(i, j + 1), y1 = h + t * 1.6; plank(c, A, B, h, y1, S.base); if (w > 20) kite(c, [A[0], y1, A[1]], [B[0], y1, B[1]], [A[0] * 0.8, y1, A[1] * 0.8], [B[0] * 0.8, y1, B[1] * 0.8], S.top); }
    } else if (top === 'flat') turned(c, [[h - t * 0.5, r * 1.06], [h, r * 1.06], [h, 0]], n, (_i, j) => (j ? S.top : S.base));
    else if (top === 'dome') turned(c, [[h, r * 1.06], [h + roof * 0.35, r * 1.02], [h + roof * 0.7, r * 0.66], [h + roof, 0]], n, color);
    else { const e = Math.min(roof * 0.12, 3); turned(c, [[h, r * 0.9], [h - e, r * eave]], n, S.dark); turned(c, [[h - e, r * eave], [h + roof * 0.3, r * 0.68], [h + roof, 0]], n, color); }
    const tip = h + (top === 'cone' || top === 'dome' ? roof : 0);
    if (pole) { plank(c, [-0.4, 0], [0.4, 0], tip - 1, tip + pole, INK); if (o.flag !== undefined) kite(c, [0.4, tip + pole, 0], [0.4, tip + pole * 0.62, 0], [pole * 0.5, tip + pole * 0.84, 1], [pole * 0.5, tip + pole * 0.7, 1], o.flag); }
    for (const [u, v, s = 1] of win) { const g = R + (r - R) * v; slot(c, u * w * 0.36, v * h, g * Math.cos(Math.PI / n) + 0.25, w * 0.13 * s, w * 0.22 * s); }
  });
}
interface HouseOpts { y?: number; S?: Stone; color?: number; /** Ridge along x (roof faces us) or z (gable faces us). */ along?: 'x' | 'z'; eave?: number; chimney?: number; win?: readonly (readonly [number, number, number?])[]; turn?: number }
/** House: w × d on plan, walls h high, roof another `roof`. x, z = middle of its plan. */
export function house(c: Clay, x: number, z: number, w: number, d: number, h: number, roof: number, o: HouseOpts = {}): void {
  const { y = 0, S = STONE.grey, color = RED, along = 'x', eave = 0.08, win = [] } = o, turnIt = along === 'z', W = (turnIt ? d : w) / 2, D = (turnIt ? w : d) / 2;
  c.at([x, y, z], [0, o.turn ?? 0, 0], () => {
    c.at([0, 0, 0], [0, turnIt ? 90 : 0, 0], () => {
      plank(c, [-W, D], [W, D], 0, h, S.base); plank(c, [-W, -D], [W, -D], 0, h, S.base);
      for (const s of [-1, 1]) { plank(c, [s * W, -D], [s * W, D], 0, h, S.base); kite(c, [s * W, h, -D], [s * W, h, D], [s * W, h + roof, 0], [s * W, h + roof, 0], S.base); }
      const e = roof * eave * 1.6, X = W * (1 + eave), Z = D * (1 + eave * 1.6);
      for (const s of [-1, 1]) kite(c, [-X, h - e, s * Z], [X, h - e, s * Z], [-X, h + roof + 0.4, 0], [X, h + roof + 0.4, 0], color);
      if (turnIt) for (const s of [-1, 1]) kite(c, [-X, h - e, s * Z], [-X, h - e - roof * 0.12, s * Z * 0.94], [-X, h + roof + 0.4, 0], [-X, h + roof * 0.86, 0], color); // the verge, so a gable shows its roof from the front
      if (o.chimney !== undefined) tower(c, o.chimney * W, 0, roof * 0.3, roof * 0.7, { y: h + roof * 0.6, S, top: 'flat' });
    });
    for (const [u, v, s = 1] of win) slot(c, u * w * 0.46, v * h, d / 2 + 0.25, Math.min(w, h) * 0.13 * s, Math.min(w, h) * 0.22 * s);
  });
}
/** A wall through points [x, z, height]; stepped where the height changes. `tooth` = width of a merlon, 0 = none. */
export function rampart(c: Clay, p: readonly (readonly [number, number, number])[], S: Stone = STONE.grey, tooth = 4, thick = 5): void {
  for (let i = 0; i < p.length - 1; i++) {
    const [ax, az, h] = p[i], [bx, bz] = p[i + 1], L = Math.hypot(bx - ax, bz - az), n = tooth ? Math.max(1, Math.round((L / tooth - 1) / 2)) * 2 + 1 : 0, at = (t: number): P2 => [ax + (bx - ax) * t, az + (bz - az) * t];
    plank(c, [ax, az], [bx, bz], 0, h, S.base); kite(c, [ax, h, az], [bx, h, bz], [ax, h, az - thick], [bx, h, bz - thick], S.top);
    plank(c, [ax, az], [ax, az - thick], 0, h, S.base); plank(c, [bx, bz], [bx, bz - thick], 0, h, S.base);
    for (let j = 0; j < n; j += 2) plank(c, at(j / n), at((j + 1) / n), h, h + tooth * 0.9, S.base);
  }
}
/** A few drawn stones or slates on a wall that faces us: short strokes, never a pattern. */
function marks(c: Clay, x0: number, y0: number, x1: number, y1: number, z: number, n: number, col: number, len = 6, seed = 1, slope = 0): void {
  for (let i = 0; i < n; i++) { const v = (i + hash(i, 2, seed) * 0.8) / n, x = x0 + (x1 - x0 - len) * hash(i, 1, seed), y = y0 + (y1 - y0) * v; plank(c, [x, z - slope * v], [x + len * (0.5 + 0.5 * hash(i, 3, seed)), z - slope * v], y, y + 0.7, col); }
}
/** Rock that faces us in upright folds under a stepped edge [x, height]. */
function crag(c: Clay, edge: readonly P2[], z: number, col: number, deep: number): void {
  for (let i = 0; i < edge.length - 1; i++) {
    const [x0, h0] = edge[i], [x1, h1] = edge[i + 1], n = Math.max(1, Math.round((x1 - x0) / 7));
    for (let j = 0; j < n; j++) { const X = (t: number) => x0 + ((x1 - x0) * t) / n, H = (t: number) => h0 + ((h1 - h0) * t) / n, Z = (t: number) => z + (((Math.round(X(t) * 0.9) % 3) + 3) % 3) * 1.6, foot = 1.16; kite(c, [X(j) * foot, 0, Z(j) + 6], [X(j + 1) * foot, 0, Z(j + 1) + 6], [X(j), H(j), Z(j)], [X(j + 1), H(j + 1), Z(j + 1)], hash(i, j, 4) < 0.3 ? deep : col); kite(c, [X(j), H(j), Z(j)], [X(j + 1), H(j + 1), Z(j + 1)], [X(j), H(j), z - 26], [X(j + 1), H(j + 1), z - 26], mix(col, 0xffffff, 0.25)); }
  }
}

// ================================================================= one for each card. Layers from back to front: ink runs between them
type Layer = (c: Clay) => void;
const { grey: G, white: W, yellow: Y, red: Rd, orange: O } = WALL;
const CASTLES = {
  'wands-01': [
    (c) => { tower(c, -1, -16, 26, 42, { S: W, win: [[-0.5, 0.78], [0.5, 0.78]] }); tower(c, 0, -14, 13, 58, { S: W, win: [[0, 0.88, 1.2]] }); },
    (c) => { tower(c, 0, -14, 7, 64, { S: W, top: 'cone', color: W.base, roof: 9, eave: 1.3, pole: 3 }); tower(c, 15, -9, 16, 32, { S: W, win: [[0, 0.7]] }); tower(c, -15, -9, 14, 27, { S: W }); },
    (c) => { rampart(c, [[-25, -2, 15], [-8, 0, 20], [10, 0, 17], [27, -3, 17]], W, 3); tower(c, 26, -5, 10, 22, { S: W }); tower(c, -26, -5, 9, 18, { S: W }); slot(c, 8, 0, 0.6, 7, 10, INK, true); },
  ],
  'wands-04': [
    (c) => { rampart(c, [[34, -14, 66], [96, -18, 66]], G, 5); house(c, 66, -20, 13, 10, 12, 9, { y: 62, win: [[0, 0.3]] }); tower(c, 73, -20, 5, 16, { y: 62, top: 'cone', roof: 7 }); },
    (c) => { tower(c, 14, -20, 34, 88, { n: 10, top: 'cone', roof: 32, eave: 1.26, pole: 7, win: [[0, 0.88, 1.1]] }); tower(c, -48, -12, 9, 50, { top: 'cone', roof: 13, eave: 1.4, pole: 4 }); tower(c, -62, -10, 7, 36, { top: 'cone', roof: 10, eave: 1.4, pole: 3 }); },
    (c) => { rampart(c, [[-44, 0, 42], [-22, 0, 47], [2, 0, 52], [30, 0, 52]], G, 5); rampart(c, [[-66, -4, 30], [-44, 0, 30]], G, 4); rampart(c, [[-92, -7, 17], [-66, -4, 17]], G, 4); rampart(c, [[30, 0, 60], [96, 0, 60]], G, 0); tower(c, -84, -9, 9, 21, { top: 'cone', roof: 11, eave: 1.4, pole: 4 }); marks(c, 36, 12, 92, 54, 0.15, 5, G.line, 9, 3); marks(c, -40, 8, 26, 40, 0.15, 5, G.line, 8, 5); },
  ],
  'wands-10': [
    (c) => { house(c, 20, -16, 26, 16, 38, 14, { S: Y, chimney: 0.8, win: [[-0.4, 0.8], [0.4, 0.8]] }); },
    (c) => { tower(c, 14, -14, 38, 30, { S: Y, win: [[-0.7, 0.6], [0.1, 0.62], [0.7, 0.4]] }); house(c, -26, -12, 22, 12, 12, 9, { S: Y }); },
    (c) => { rampart(c, [[-48, 0, 9], [-6, 2, 9]], Y, 0); rampart(c, [[33, 0, 13], [48, -2, 13]], Y, 0); house(c, 15, 3, 13, 12, 11, 9, { S: Y, along: 'z' }); slot(c, 15, 0, 9.4, 6, 10, INK, true); marks(c, 24, 8, 34, 26, 5.4, 3, Y.line, 5, 2); },
  ],
  'cups-05': [
    (c) => { tower(c, -9, -8, 15, 50, { S: Y, top: 'flat', taper: 0.92, win: [[0, 0.8, 1.6]] }); },
    (c) => { turned(c, [[0, 15], [27, 13.4]], 9, Y.base, 9, -9); rampart(c, [[-1, 3.4, 25], [5, 4.6, 30], [12, 4.4, 24], [18, 2, 28], [21, -2, 28]], Y, 0, 8); slot(c, 9, 0, 6.4, 6, 9, INK, true); slot(c, 3, 15, 5.2, 2.4, 4); slot(c, 13, 16, 5, 2.4, 4); },
  ],
  'cups-06': [
    (c) => { house(c, 74, -34, 112, 46, 58, 44, { S: Y, color: SLATE, chimney: 0.9, eave: 0.05 }); marks(c, 28, 62, 126, 98, -9, 22, 0x736c80, 9, 3, 22); },
    (c) => { tower(c, -72, -36, 66, 112, { S: Y, win: [[-0.8, 0.72, 0.9], [0.55, 0.74, 0.7], [0.7, 0.42, 0.7]] }); tower(c, -72, -36, 54, 114, { S: Y, top: 'cone', roof: 34, color: SLATE, eave: 1 }); marks(c, -100, 14, -42, 104, -2.8, 12, Y.line, 11, 7); },
    (c) => {
      house(c, 0, -22, 50, 50, 54, 42, { S: Y, color: SLATE, along: 'z', eave: 0.07 });
      // A gothic pair of lights in the gable, low mullioned windows along the house, the stable door.
      for (const s of [-1, 1]) { slot(c, s * 3.4, 60, 3.4, 5, 15, INK, true); slot(c, s * 4 + 92, 26, -10.6, 6.6, 12); slot(c, s * 4 + 118, 26, -10.6, 6.6, 12); slot(c, s * 4 + 50, 26, -10.6, 6.6, 12); }
      ribbon(c, [[-29, 48], [0, 98], [29, 48]], 4, 5.6, W.base); slot(c, 72, 0, -10.6, 12, 34); marks(c, -20, 8, 20, 50, 3.4, 6, Y.line, 9, 8);
    },
  ],
  'cups-10': [
    (c) => { house(c, 20, -10, 22, 14, 9, 8, { S: Y, color: 0x9a6a4a }); tower(c, 8, -16, 6, 36, { S: G, top: 'flat' }); },
    (c) => { house(c, -4, -10, 42, 22, 13, 21, { S: W, win: [[-0.6, 0.3, 1.2], [0.1, 0.3, 1.2]] }); house(c, 11, -4, 15, 18, 12, 15, { S: W, along: 'z', win: [[0, 0.2, 1.8]] }); },
  ],
  'pentacles-04L': [
    (c) => { tower(c, -44, -26, 13, 50, { win: [[-0.5, 0.7], [0.5, 0.7], [0, 0.5]] }); tower(c, -7, -28, 12, 60, { top: 'flat', win: [[0, 0.86], [0, 0.7], [0, 0.54]] }); tower(c, 24, -28, 12, 48, { top: 'flat', win: [[0, 0.84], [0, 0.68]] }); },
    (c) => { tower(c, -24, -24, 9, 42, { top: 'flat', win: [[0, 0.84]] }); tower(c, 13, -22, 8, 38, { top: 'flat', win: [[0, 0.84]] }); tower(c, -36, -20, 7, 34, { S: G, top: 'flat', pole: 24, flag: INK }); house(c, 10, -20, 14, 10, 24, 9, { S: G, color: Y.base }); },
    (c) => { tower(c, -32, -8, 22, 21, { S: Y, n: 8, top: 'cone', roof: 13, eave: 1.34, pole: 4, win: [[-0.3, 0.6], [0.7, 0.6]] }); tower(c, -7, -14, 15, 28, { S: Y, n: 8, top: 'cone', roof: 10, eave: 1.3 }); tower(c, -51, -8, 12, 27, { S: G }); },
    (c) => { house(c, 8, -4, 30, 14, 16, 10, { win: [[-0.6, 0.45], [0, 0.45]] }); tower(c, 34, -7, 15, 21, { n: 8, top: 'cone', roof: 12, eave: 1.3, pole: 4, win: [[0, 0.6]] }); rampart(c, [[-54, 0, 11], [-44, 1, 11]], Y, 0); },
  ],
  'pentacles-04R': [
    (c) => { tower(c, -30, -24, 12, 48, { S: Y, top: 'flat', win: [[-0.4, 0.82], [0.4, 0.82]] }); tower(c, -7, -26, 14, 72, { S: Y, top: 'dome', roof: 9, eave: 1.1, pole: 6, win: [[0, 0.84, 1.3], [-0.5, 0.6], [0.5, 0.46]] }); tower(c, 22, -24, 13, 58, { S: Y, top: 'flat', win: [[0, 0.88], [0, 0.7], [-0.4, 0.55]] }); },
    (c) => { tower(c, 48, -18, 9, 46, { S: Rd, top: 'flat', win: [[0, 0.8], [0, 0.6]] }); rampart(c, [[-52, -8, 17], [2, -6, 17]], Y, 4); },
    (c) => { tower(c, 13, -10, 27, 32, { S: Y, top: 'flat', win: [[-0.7, 0.7], [0.5, 0.7], [0.5, 0.44]] }); for (const s of [-1, 1]) slot(c, 13 + s * 6, 0, 4, 8, 11, INK, true); tower(c, 36, -8, 17, 34, { S: G, n: 10, top: 'cone', roof: 14, eave: 1.24, win: [[-0.4, 0.8], [0.5, 0.8]] }); },
  ],
  'pentacles-08': [
    (c) => { house(c, -14, -12, 24, 12, 19, 10, { S: W, win: [[-0.5, 0.5], [0.4, 0.5]] }); tower(c, 18, -12, 11, 40, { S: W, top: 'cone', roof: 6, eave: 1.2, pole: 9, win: [[-0.4, 0.84], [0.4, 0.84], [0, 0.6]] }); },
    (c) => { house(c, -31, -8, 17, 16, 20, 12, { S: W, along: 'z', win: [[0, 0.9]] }); rampart(c, [[-22, 0, 11], [14, 1, 13], [36, 0, 13]], W, 0); slot(c, 18, 0, 1.4, 9, 10, INK, true); },
  ],
  'pentacles-10': [
    (c) => { house(c, -30, -26, 60, 30, 52, 24, { S: Rd, color: 0xe5583a, win: [[-0.8, 0.84, 0.6], [-0.55, 0.84, 0.6], [0.5, 0.5, 0.8], [-0.3, 0.3, 0.8]] }); tower(c, -50, -26, 7, 9, { y: 74, S: Rd, top: 'cone', roof: 8, eave: 1.4, pole: 4 }); },
    (c) => { tower(c, 24, -20, 30, 122, { S: O, top: 'flat', win: [[-0.3, 0.86, 1.2], [0.2, 0.86, 1.2], [-0.5, 0.62], [0.4, 0.46], [-0.5, 0.26]] }); },
    (c) => { rampart(c, [[-66, 0, 26], [66, 0, 30]], Y, 6); for (const x of [-44, 44, 52]) slot(c, x, 10, 0.4, 3, 7); },
  ],
  'pentacles-14': [
    (c) => { tower(c, 8, -30, 20, 118, { S: W, top: 'flat', win: [[-0.4, 0.8, 0.8], [0.2, 0.92, 0.7]] }); house(c, 8, -30, 24, 22, 3, 13, { y: 117, S: W }); tower(c, 26, -34, 17, 108, { S: W, top: 'flat', win: [[0, 0.8]] }); house(c, 26, -34, 18, 18, 4, 14, { y: 108, S: W, along: 'z', color: W.line, win: [[0, 0.4, 2]] }); },
    (c) => { turned(c, [[0, 7], [44, 7.6], [54, 11], [78, 11]], 10, W.base, 10, -14); tower(c, 10, -14, 22, 24, { y: 54, S: W, n: 10, top: 'cone', roof: 26, eave: 1.24, color: 0x8a4a36, win: [[-0.3, 0.5, 0.8], [0.5, 0.5, 0.8]] }); marks(c, 2, 56, 17, 70, -3.4, 3, W.line, 6, 2); },
    (c) => { turned(c, [[0, 7.6], [32, 7.6], [37, 9.6]], 10, W.base, -17, -8); tower(c, -17, -8, 19, 14, { y: 37, S: W, n: 10, top: 'cone', roof: 25, eave: 1.3, color: 0x3f8a72, pole: 12, flag: INK, win: [[0, 0.4, 0.8]] }); rampart(c, [[-28, 2, 15], [34, 0, 15]], W, 5); slot(c, -17, 20, 0.1, 2.4, 5); },
  ],
  'major-07L': [
    (c) => { tower(c, -13, -26, 16, 76, { top: 'cone', roof: 15, eave: 1.2, pole: 6, win: [[-0.4, 0.9, 0.9], [0.4, 0.9, 0.9]] }); tower(c, 24, -24, 10, 60, { top: 'cone', roof: 14, eave: 1.3, pole: 5, win: [[0, 0.84]] }); },
    (c) => { tower(c, -29, -20, 9, 46, { top: 'cone', roof: 11, eave: 1.34, pole: 4 }); house(c, 12, -20, 18, 12, 46, 9, {}); house(c, 28, -18, 22, 12, 36, 13, { win: [[0.2, 0.8]] }); house(c, -34, -14, 18, 10, 30, 9, {}); },
    (c) => { house(c, -8, -12, 18, 12, 29, 9, {}); house(c, 14, -10, 16, 14, 28, 13, { along: 'z', win: [[0, 0.8, 1.2]] }); rampart(c, [[-45, 0, 24], [45, 0, 24]], G, 4); for (const x of [-30, -26, 30]) slot(c, x, 12, 0.4, 2, 4); },
  ],
  'major-07R': [
    (c) => { tower(c, 2, -28, 40, 62, { n: 12, win: [[-0.5, 0.86, 0.5], [-0.3, 0.86, 0.5], [0.4, 0.86, 0.5]] }); turned(c, [[62, 19], [74, 8]], 12, G.top, 2, -28); tower(c, 2, -28, 14, 14, { y: 72, n: 10, top: 'cone', roof: 13, eave: 1.24, pole: 6, win: [[-0.3, 0.4], [0.4, 0.4]] }); },
    (c) => { turned(c, [[30, 4], [38, 9]], 8, G.base, -24, -18); tower(c, -24, -18, 17, 12, { y: 38, n: 8, win: [[0, 0.4, 0.8]] }); rampart(c, [[-30, -14, 34], [6, -14, 34]], G, 0); house(c, 34, -18, 20, 14, 42, 17, { along: 'z', color: 0x8c4a40, win: [[0, 0.8]] }); },
    (c) => { tower(c, 12, -10, 11, 30, { n: 8, top: 'dome', roof: 9, eave: 1.2, pole: 4 }); house(c, 32, -8, 18, 10, 28, 7, {}); rampart(c, [[-45, 0, 26], [45, 0, 26]], G, 4.4); for (const x of [-32, -28, 6, 34]) slot(c, x, 14, 0.4, 2, 4); },
  ],
  'swords-08': [
    (c) => { rampart(c, [[28, -26, 96], [44, -26, 92], [56, -26, 84]], G, 4); tower(c, 24, -22, 11, 96, { top: 'cone', roof: 15, eave: 1.3, pole: 6, win: [[0, 0.92]] }); },
    (c) => { house(c, 8, -14, 30, 18, 78, 13, { win: [[-0.7, 0.86, 0.5], [0.3, 0.86, 0.5]] }); },
    (c) => crag(c, [[-56, 6], [-44, 22], [-38, 24], [-28, 38], [-22, 40], [-16, 52], [-7, 54], [-7, 60], [14, 62], [26, 70], [40, 74], [56, 78]], 0, G.base, mix(G.base, G.line, 0.5)),
  ],
} satisfies Record<string, Layer[]>;
export type CastleKind = keyof typeof CASTLES;
const layers = (k: Kit, name: string, o: NodeOpts, L: readonly Layer[]): string => { k.pivot(name, node(o)); L.forEach((f, i) => k.clay(`${name}.${i}`, { parent: name, res: 1 }, f)); return name; };
export const castle = (k: Kit, name: string, kind: CastleKind, o: NodeOpts = {}): string => layers(k, name, o, CASTLES[kind]);

/** One of the pair between which Death's sun stands and the Moon's path goes: it narrows upward and spreads at the foot. */
export const twinTower = (k: Kit, name: string, o: NodeOpts & { h?: number; w?: number; stone?: Stone } = {}): string => {
  const { h = 150, w = 40, stone: S = STONE.grey } = o, R = w * 0.7071;
  return layers(k, name, o, [(c) => { turned(c, [[0, R * 1.18], [h * 0.12, R * 1.06], [h * 0.3, R], [h, R * 0.9], [h + 1.5, R * 0.9], [h + 1.5, 0]], 4, (_i, j) => (j > 3 ? S.top : S.base)); slot(c, 0, h * 0.88, w * 0.47, w * 0.2, w * 0.2); marks(c, -w * 0.4, h * 0.08, w * 0.4, h * 0.8, w * 0.5 + 0.6, 6, S.line, 8, 3); }]);
};
/** Humped stone bridge over two round arches; the road runs along x. */
export const bridge = (k: Kit, name: string, o: NodeOpts & { w?: number; h?: number; d?: number; stone?: Stone } = {}): string => {
  const { w = 130, h = 36, d = 26, stone: S = STONE.grey } = o, road = (x: number) => h * (0.4 + 0.6 * Math.cos((x / w) * Math.PI)), r = w * 0.13, X = [-w * 0.17, w * 0.17], under = (x: number) => { for (const m of X) if (Math.abs(x - m) < r) return 4 + Math.sqrt(Math.max(0, r * r - (x - m) ** 2)) * 1.1; return 0; };
  return layers(k, name, o, [(c) => {
    const xs = [...new Set([-w / 2, -w / 3, 0, w / 3, w / 2, ...X.flatMap((m) => Array.from({ length: 11 }, (_, i) => m - r * Math.cos((i / 10) * Math.PI)))])].sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i++) {
      const [a, b] = [xs[i], xs[i + 1]], m = (a + b) / 2, on = under(m) > 0, ua = on ? under(a + 1e-3) : 0, ub = on ? under(b - 1e-3) : 0;
      for (const z of [d / 2, -d / 2]) kite(c, [a, ua, z], [b, ub, z], [a, road(a) + 3, z], [b, road(b) + 3, z], S.base);
      if (on) kite(c, [a, ua, d / 2], [b, ub, d / 2], [a, ua, -d / 2], [b, ub, -d / 2], S.line);
      kite(c, [a, road(a), d / 2], [b, road(b), d / 2], [a, road(a), -d / 2], [b, road(b), -d / 2], S.top);
      for (const q of [[d / 2, d / 2 - 2.4], [-d / 2, -d / 2 + 2.4]]) kite(c, [a, road(a) + 3, q[0]], [b, road(b) + 3, q[0]], [a, road(a) + 3, q[1]], [b, road(b) + 3, q[1]], S.top);
    }
    // The ring of each arch, and the pier that parts the water.
    for (const m of X) ribbon(c, arc(m, 4, r + 1.6, r * 1.1 + 1.6, 0, 180, 10), 2.6, d / 2 + 0.4, S.top);
    kite(c, [-r * 0.32, 0, d / 2], [0, 0, d / 2 + 7], [-r * 0.32, h * 0.44, d / 2], [0, h * 0.4, d / 2 + 5], S.base); kite(c, [0, 0, d / 2 + 7], [r * 0.32, 0, d / 2], [0, h * 0.4, d / 2 + 5], [r * 0.32, h * 0.44, d / 2], S.base);
  }]);
};
/**
 * The gate the old man sits in (pentacles-10), in card units: 208 wide (x −104 … 104) and 260 high from the sill, front at z = 0,
 * 24 deep. The opening begins at x = −40 and runs off to the right; its arch springs at y = 96 and is highest, 236, at the right edge.
 */
export const archway = (k: Kit, name: string, o: NodeOpts & { stone?: Stone } = {}): string => {
  const S = o.stone ?? { base: 0x7d7180, top: 0xa99ba4, line: 0x4a3f55, dark: 0x2c2438 }, cx = 150, rx = 190, ry = 150, y0 = 90, H = 262, arch = (x: number) => y0 + ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2)), D = 24;
  const curve = arc(cx, y0, rx, ry, 180, 90, 18).filter(([x]) => x < 130);
  return layers(k, name, o, [
    (c) => {
      plank(c, [-130, 0], [cx - rx, 0], 0, H, S.base); plank(c, [cx - rx, 0], [cx - rx, -D], 0, y0, S.line);
      for (let i = 0; i < curve.length - 1; i++) { const [ax, ay] = curve[i], [bx, by] = curve[i + 1]; kite(c, [ax, ay, 0], [bx, by, 0], [ax, H, 0], [bx, H, 0], S.base); kite(c, [ax, ay, 0], [bx, by, 0], [ax, ay, -D], [bx, by, -D], S.line); }
      // Long upright strokes, close together under the cornice and thinning out: Smith's shadow on the wall.
      for (let i = 0; i < 44; i++) { const x = -78 + i * 4.6 + hash(i, 1) * 2, lo = x > cx - rx ? arch(x) + 16 : 60, top = 236, len = (20 + 70 * hash(i, 2)); if (top - lo > 14) plank(c, [x, 0.3], [x + 1, 0.3], Math.max(lo, top - len), top, S.line); }
      block(c, 0, 240, -D / 2, 260, 24, D + 10, STONE.grey); block(c, 0, 236, -D / 2, 260, 4, D + 4, STONE.white);
    },
    (c) => {
      // Voussoirs standing a little proud, each with its joint.
      ribbon(c, curve.map(([x, y]) => { const n = Math.hypot((x - cx) / rx ** 2, (y - y0) / ry ** 2); return [x + ((x - cx) / rx ** 2 / n) * 5.5, y + ((y - y0) / ry ** 2 / n) * 5.5] as const; }), 11, 1.4, S.top);
      for (const [x, y] of arc(cx, y0, rx, ry, 178, 92, 40)) if (x < 128) { const n = Math.hypot((x - cx) / rx ** 2, (y - y0) / ry ** 2), ux = (x - cx) / rx ** 2 / n, uy = (y - y0) / ry ** 2 / n; ribbon(c, [[x, y], [x + ux * 11, y + uy * 11]], 1.1, 1.8, S.line); }
      block(c, -62, y0 - 8, 1, 46, 8, 10, S);
      // The chequered border down the left edge.
      for (let i = 0; i < 21; i++) for (const q of [0, 1]) plank(c, [-86 + q * 5, 1], [-81 + q * 5, 1], i * 11, i * 11 + 11, (i + q) & 1 ? S.dark : S.top);
      for (let i = 0; i < 3; i++) for (const q of [0, 1]) plank(c, [-104 + i * 8, 1], [-96 + i * 8, 1], 226 + q * 5, 231 + q * 5, (i + q) & 1 ? S.dark : S.top);
    },
    (c) => {
      // Arms over the pier: a red-barred hanging, a castle on a pointed shield.
      plank(c, [-66, 1.2], [-30, 1.2], 196, 214, S.dark); for (const x of [-58, -48, -38]) plank(c, [x - 3.6, 1.6], [x + 3.6, 1.6], 198, 211, 0xa8202c);
      plank(c, [-59, 1.2], [-37, 1.2], 160, 192, S.dark); kite(c, [-59, 160, 1.2], [-37, 160, 1.2], [-48, 146, 1.2], [-48, 146, 1.2], S.dark);
      plank(c, [-55, 1.8], [-41, 1.8], 162, 178, S.top); for (const x of [-53, -48, -43]) plank(c, [x - 1.7, 1.8], [x + 1.7, 1.8], 178, 183, S.top); plank(c, [-51, 2], [-45, 2], 183, 188, S.top); slot(c, -48, 162, 2.2, 5, 8, S.dark, true); for (const x of [-52, -44]) slot(c, x, 172, 2.2, 1.8, 3, S.dark);
      // The panel below: two red windows over a drawing of ships and hills.
      plank(c, [-68, 1.2], [-42, 1.2], 18, 80, S.dark); for (const x of [-61, -49]) plank(c, [x - 3.6, 1.6], [x + 3.6, 1.6], 62, 76, 0xa8202c);
      for (const [x, h] of [[-62, 26], [-54, 34], [-47, 22]]) kite(c, [x - 5, 24, 1.6], [x + 5, 24, 1.6], [x, 24 + h, 1.6], [x, 24 + h, 1.6], S.line);
    },
  ]);
};

// ================================================================= studios
const room = (sky: number, land: number, build: (k: Kit) => void) => defineScene({ loop: 6, build(k) {
  k.sky({ stops: [[-0.2, mix(sky, 0xffffff, 0.4)], [0.05, mix(sky, 0xffffff, 0.2)], [0.5, sky]] });
  k.light({ dir: [-0.6, 0.66, 0.46], tones: 'day', ink: 0.55, area: { r: 420, at: [0, 100, 0] } });
  k.land({ rect: [-700, -500, 700, 500], color: land });
  build(k);
}, audio: { layers: [] } });
const row = (kinds: readonly CastleKind[], gap = 130) => (k: Kit) => kinds.forEach((q, i) => castle(k, q, q, { at: [(i - (kinds.length - 1) / 2) * gap, 0, 0], rot: [0, 0, 0] }));
export const far1 = room(0xbfd8e0, 0x8fae5c, row(['wands-01', 'cups-05', 'cups-10', 'pentacles-08', 'wands-10'], 100));
export const far2 = room(0xf0dc58, 0x8fae5c, row(['major-07L', 'major-07R', 'pentacles-04L', 'pentacles-04R'], 120));
export const far3 = room(0xbfd8e0, 0x8fae5c, (k) => { castle(k, 'a', 'swords-08', { at: [-190, 0, 0] }); castle(k, 'b', 'pentacles-14', { at: [-90, 0, 0] }); castle(k, 'c', 'pentacles-10', { at: [30, 0, 0] }); twinTower(k, 'd', { at: [130, 0, 0] }); twinTower(k, 'e', { at: [196, 0, -10], rot: [0, -32, 0] }); });
export const near = room(0x9fd0e2, 0xd8b968, (k) => { castle(k, 'a', 'cups-06'); });
export const feast = room(0xf2dc54, 0xd8b968, (k) => { castle(k, 'a', 'wands-04', { at: [-60, 0, 0] }); bridge(k, 'b', { at: [120, 0, 40] }); });
export const gate = room(0x8ccbe2, 0xd8c07a, (k) => { archway(k, 'g'); castle(k, 'c', 'pentacles-10', { at: [30, 0, -170], scale: 1.25 }); });
export const studio = far1;
