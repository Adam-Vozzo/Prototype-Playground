import type { Rgb } from '../../core/types';
import { K } from '../../paint/mesher';
import { LEAF } from '../../paint/surfaces/nature-atlas';
import { cat } from '../parking-people';
import { broad, GREEN, limb, stand, sugi, tone } from '../places/touge-plants';
import { boulder, lantern, roof, torii, VERMILION, type Spot } from '../places/touge-props';
import { DOOR } from '../shrine/visit';
import { DARK, S, W, type Kit, type Site } from './kit';

/** The shrine in the woods with a garage for a hall. Two stone cats keep the door, and the door is somebody's masterpiece (the door itself, its light and the bell are in world/shrine/stage.ts). */
const Q: Spot = { x: 0, y: 0, z: 0, heading: Math.PI / 2, side: 1 };
/** Low behind the hall, so there's sky over the roof, and the moon in it. */
const open = (x: number): number => 0.16 + 0.84 * Math.min(1, Math.max(0, (Math.abs(x + 2) - 10) / 20));
const hill = (x: number, z: number): number => { const u = Math.max(0, -18 - z), side = Math.max(0, Math.abs(x) - 15) * 0.1; return u * 0.42 * open(x) + Math.sin(x * 0.23 + z * 0.15) * Math.min(1, u / 8) * 0.7 + (z < -11 ? side : 0); };
const GOLD: Rgb = [0.9, 0.47, 0.11], RED = W(VERMILION, K.WOOD, 0, 0.3), WHITE: Rgb = [0.78, 0.74, 0.66], TILE: Rgb = [0.11, 0.14, 0.2];

function* build(k: Kit): Generator<void, void> {
  const { m, g, r, near, box, face, round } = k, Z = DOOR.z, D = DOOR.w / 2, H = DOOR.h, X = 4.7;
  // The forecourt: wet and dark, so whatever shines lies in it. Flagstones lead to the door.
  k.tar(-16, -8.2, 16, 9, 1); yield; k.tar(-16, 9, 16, 34, 12); k.tar(-60, -8.2, -16, 34, 14); k.tar(16, -8.2, 60, 34, 14);
  yield; k.floor(W([0.3, 0.3, 0.33], K.STONE, 0, 0.5), -6.4, Z - 0.1, 6.4, -7.6, 0.8, 0.05); box(W([0.34, 0.34, 0.37], K.STONE, 0, 0.3), 0, 0, -7.6, 12.8, 0.07, 0.3);
  k.floor(W([0.11, 0.14, 0.075], K.SOIL, 0, 0.3), -20, -18, 20, -7.9, 1.5, -0.01); yield; for (const s of [-1, 1]) { const a = s < 0 ? -90 : 20, b = s < 0 ? -20 : 90; m.use(W([0.1, 0.13, 0.07], K.SOIL, 0, 0.3)).near(S(0), 60, 0); m.quad([a, 0, -7.9], [b, 0, -7.9], [b, 0, -18], [a, 0, -18]); }
  yield; for (let x = -90; x < 90; x += 6) for (const [a, b] of [[-18, -22], [-22, -28], [-28, -37], [-37, -52], [-52, -72]] as const) { const v = (u: number, z: number): [number, number, number] => [u, hill(u, z), z]; m.use(W([0.09, 0.12, 0.075], K.SOIL, 0, 0.3)).near(S(x), 40, 1); m.quad(v(x, a), v(x + 6, a), v(x + 6, b), v(x, b)); }
  yield; for (let x = -19; x < 19; x += 0.9) { if (Math.abs(x) < 6.9) continue; near(x, -8.1); m.use(W([0.36, 0.36, 0.37], K.STONE, 0, r.next())); boulder(m, r, x + r.range(-0.2, 0.2), 0, -8.05 + r.range(-0.12, 0.12), r.range(0.34, 0.52), r.range(0.14, 0.26), r.range(0.24, 0.34)); yield; }

  // ── The hall. White plaster between red posts, and the door takes up most of the front.
  const wall = W(WHITE, K.PLASTER, 0, 0.4), F = Z - 0.16, B = -17.9;
  yield; face(wall, -X, 0.5, -D - 0.2, 4.7, F); face(wall, D + 0.2, 0.5, X, 4.7, F); face(wall, -D - 0.2, H + 0.5, D + 0.2, 4.9, F); for (const s of [-1, 1]) face(W([0.16, 0.1, 0.08], K.WOOD), s < 0 ? -X : D + 0.2, 0, s < 0 ? -D - 0.2 : X, 1.25, F + 0.02);
  for (const s of [-1, 1]) { m.near(S(s * X), -13, 2).use(wall); const q = [[s * X, 0, F], [s * X, 0, B], [s * X, 4.8, B], [s * X, 4.8, F]] as [number, number, number][]; if (s < 0) q.reverse(); m.quad(q[0]!, q[1]!, q[2]!, q[3]!); }
  yield; for (const x of [-X, -D - 0.24, D + 0.24, X]) { near(x, Z); round(RED, [[x, 0.25, Z, 0.2], [x, 4.75, Z, 0.18]], 10); round(W([0.05, 0.05, 0.065], K.METAL), [[x, 0, Z, 0.25], [x, 0.34, Z, 0.24], [x, 0.36, Z, 0.19]], 10); round(W(GOLD, K.METAL, 0.06), [[x, 3.9, Z, 0.205], [x, 4.0, Z, 0.205]], 10); }
  yield; box(RED, 0, H + 0.12, Z + 0.02, X * 2 + 0.9, 0.3, 0.3, 0, true); box(RED, 0, 4.5, Z + 0.02, X * 2 + 1.1, 0.32, 0.34, 0, true); for (const s of [-1, 1]) for (const y of [H + 0.16, 4.55]) box(W(GOLD, K.METAL, 0.08), s * (X + 0.5), y, Z + 0.02, 0.06, 0.22, 0.37);
  // Brackets under the eaves, and the box the shutter rolls into.
  yield; for (let i = -4; i <= 4; i++) { const x = (i * X) / 4; box(W([0.52, 0.075, 0.045], K.WOOD), x, 4.82, Z + 0.28, 0.2, 0.2, 0.75, 0, true); box(W([0.8, 0.74, 0.6], K.PLASTER), x, 4.84, Z + 0.66, 0.16, 0.15, 0.03); } box(W([0.15, 0.17, 0.2], K.METAL), 0, H - 0.02, Z + 0.05, DOOR.w + 0.14, 0.18, 0.24, 0, true);
  for (const s of [-1, 1]) box(W([0.2, 0.22, 0.26], K.METAL), s * (D + 0.03), 0, Z + 0.04, 0.09, H, 0.16);

  // ── Inside: planks between red posts, a floor worn by tyres, beams, and at the far end a round paper window with a light behind it. Real walls, seen whenever the door's up.
  { const w = 3.55, top = 3.95, front = Z - 0.18, back = -17.6, plank = W([0.62, 0.095, 0.03], K.WOOD, 0.04, 0.35), low = W([0.34, 0.14, 0.07], K.WOOD, 0.05, 0.6), post = W([0.5, 0.1, 0.05], K.WOOD, 0, 0.3), n = 6, dz = (front - back) / n;
    yield; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = front - i * dz, b = a - dz; for (const [y0, y1, c] of [[0, 1.1, low], [1.1, 2.5, plank], [2.5, top, plank]] as const) { m.near(S(s * w), (a + b) / 2, (y0 + y1) / 2).use(c); const q = [[s * w, y0, a], [s * w, y0, b], [s * w, y1, b], [s * w, y1, a]] as [number, number, number][]; if (s > 0) q.reverse(); m.quad(q[0]!, q[1]!, q[2]!, q[3]!, { uv: [a, y0, b, y1] }); } box(post, s * (w - 0.06), 0, b + 0.1, 0.16, top, 0.2); }
    yield; for (let x = -w; x < w - 0.01; x += w / 3) for (const [y0, y1, c] of [[0, 1.1, low], [1.1, 2.5, plank], [2.5, top, plank]] as const) face(c, x, y0, x + w / 3, y1, back);
    k.floor(W([0.44, 0.17, 0.08], K.WOOD, 0.03, 0.5), -w, back, w, front + 0.1, 0.9, 0.035); for (let i = 0; i < n; i++) { const a = front - i * dz, b = a - dz; m.near(S(0), a, top).use(W([0.2, 0.11, 0.065], K.WOOD)); m.quad([-w, top, b], [w, top, b], [w, top, a], [-w, top, a]); box(post, 0, top - 0.26, b + 0.1, w * 2, 0.26, 0.22, 0, true); }
    face(W([0.2, 0.11, 0.065], K.WOOD), -w, H + 0.02, w, top, front); for (const s of [-1, 1]) face(low, s < 0 ? -w : D, 0, s < 0 ? -D : w, top, front);
    // The window: paper with a lamp behind it, in a red ring, crossed by thin bars.
    yield; const cx = 0, cy = 2.1, R = 1.25, z = back + 0.05, q = 28, ring = (c: ReturnType<typeof W>, r0: number, r1: number, at: number): void => { m.near(S(cx), at, cy).use(c); for (let i = 0; i < q; i++) { const t = (i / q) * 6.2832, u = ((i + 1) / q) * 6.2832, P = (r_: number, v: number): [number, number, number] => [cx + Math.cos(v) * r_, cy + Math.sin(v) * r_, at]; m.quad(P(r0, t), P(r1, t), P(r1, u), P(r0, u)); } };
    ring(W([1, 0.72, 0.36], K.PLAIN, 0.62, 0.4), 0.001, R, z); ring(W([0.46, 0.08, 0.04], K.WOOD, 0, 0.4), R, R + 0.15, z + 0.06); for (let i = -2; i <= 2; i++) { const o = i * 0.44, l = Math.sqrt(R * R - o * o); box(post, cx + o, cy - l, z + 0.03, 0.035, l * 2, 0.03); box(post, cx, cy + o - 0.018, z + 0.03, l * 2, 0.035, 0.03); } g.add([cx, cy, z + 0.5], [0.62, 0.34, 0.12], 2.3, 2);
    // Somebody works in here: tyres in a stack, a red tool chest, two cans and a bench with a lamp.
    yield; for (const [x, zz, h] of [[-2.85, -16.6, 4], [-2.15, -17.0, 2]] as const) for (let i = 0; i < h; i++) k.drum(W([0.07, 0.07, 0.085], K.PLASTER, 0, 0.2 + i * 0.15), x + (i % 2) * 0.05, 0.04 + i * 0.25, zz, 0.36, 0.23);
    box(W([0.55, 0.07, 0.045], K.METAL, 0, 0.4), 2.75, 0.04, -16.9, 0.95, 1.0, 0.6); for (let i = 0; i < 4; i++) box(W([0.78, 0.74, 0.66], K.METAL), 2.75, 0.2 + i * 0.22, -16.59, 0.5, 0.035, 0.03); box(W([0.12, 0.13, 0.16], K.METAL), 2.75, 1.04, -16.9, 1.0, 0.05, 0.64); for (const [x, c] of [[1.95, [0.16, 0.34, 0.3]], [1.62, [0.6, 0.4, 0.1]]] as const) box(W(c as unknown as Rgb, K.METAL), x, 0.04, -17.1, 0.26, 0.42, 0.18);
    box(low, -3.1, 0.82, -12.6, 0.7, 0.07, 2.4, 0, true); for (const zz of [-11.5, -13.7]) box(low, -2.85, 0.04, zz, 0.08, 0.78, 0.08); box(W([0.14, 0.3, 0.4], K.METAL), -3.1, 0.89, -12.1, 0.3, 0.2, 0.44); box(W([0.62, 0.42, 0.12], K.METAL), -3.15, 0.89, -13.1, 0.26, 0.28, 0.26);
  }

  // ── The roof: tiles, deep eaves, and over the door a gable that rises and falls like a wave.
  yield; near(0, -13); roof(m, Q, 0, -12.9, 5.0, X * 2 + 3.4, 10.4, 3.5, 2.2, TILE, K.KAWARA);
  { const w = 3.95, y0 = 5.02, up = 1.5, front = Z + 1.75, back = -12, n = 22, h = (u: number): number => y0 + up * Math.pow(0.5 + 0.5 * Math.cos(Math.PI * u), 0.86) + 0.2 * Math.pow(Math.abs(u), 7), at = (i: number): [number, number] => { const u = (i / n) * 2 - 1; return [u * w, h(u)]; };
    for (let i = 0; i < n; i++) {
      const [a, ya] = at(i), [b, yb] = at(i + 1), rim = 0.2, gold = 0.07; m.near(S(a), front, ya);
      m.use(W(TILE, K.KAWARA, 0, 0.4)); m.quad([a, ya + rim, front + 0.1], [b, yb + rim, front + 0.1], [b, yb + rim, back], [a, ya + rim, back], { uv: [a, 0, b, 5] });
      m.use(W([0.1, 0.12, 0.17], K.TILE, 0, 0.6)); m.quad([a, ya + 0.02, front + 0.1], [b, yb + 0.02, front + 0.1], [b, yb + rim, front + 0.1], [a, ya + rim, front + 0.1]);
      m.use(W(GOLD, K.METAL, 0.1)); m.quad([a, ya - gold, front + 0.04], [b, yb - gold, front + 0.04], [b, yb + 0.02, front + 0.04], [a, ya + 0.02, front + 0.04]);
      m.use(RED); m.quad([a, ya - 0.34, front], [b, yb - 0.34, front], [b, yb - gold, front], [a, ya - gold, front]); m.use(DARK); m.quad([b, yb - 0.34, front], [a, ya - 0.34, front], [a, ya - 0.34, Z], [b, yb - 0.34, Z]);
      const lo = 4.86; if (ya - 0.34 > lo || yb - 0.34 > lo) { m.use(W([0.82, 0.77, 0.66], K.PLASTER, 0.12, 0.4)); m.quad([a, lo, front - 0.5], [b, lo, front - 0.5], [b, Math.max(lo, yb - 0.3), front - 0.5], [a, Math.max(lo, ya - 0.3), front - 0.5]); }
    }
    yield; box(RED, 0, 4.74, front - 0.44, w * 1.72, 0.2, 0.2, 0, true); for (const s of [-1, 1]) { near(s * 3.3, front - 0.4); round(RED, [[s * 3.3, 0.25, front - 0.44, 0.15], [s * 3.3, 4.8, front - 0.44, 0.13]], 9); round(W([0.3, 0.3, 0.32], K.STONE), [[s * 3.3, 0, front - 0.44, 0.27], [s * 3.3, 0.28, front - 0.44, 0.22], [s * 3.3, 0.29, front - 0.44, 0.1]], 9); }
    // The crest: a cat's paw in gold.
    yield; const paw = (x: number, y: number, a: number, b: number): void => { const z = front - 0.47, q = 14; m.near(S(x), z, y).use(W([1, 0.46, 0.1], K.METAL, 0.3)); for (let i = 0; i < q; i++) { const t = (i / q) * 6.2832, u = ((i + 1) / q) * 6.2832; m.quad([x, y, z + 0.02], [x + Math.cos(t) * a, y + Math.sin(t) * b, z], [x + Math.cos(u) * a, y + Math.sin(u) * b, z], [x, y, z + 0.02]); } };
    paw(0, 5.36, 0.27, 0.21); for (const [x, y] of [[-0.34, 5.6], [-0.12, 5.76], [0.12, 5.76], [0.34, 5.6]] as const) paw(x, y, 0.095, 0.12); g.add([0, 5.5, front - 0.2], [0.5, 0.3, 0.08], 0.8, 3);
    // A rope as thick as your leg, with paper folded into lightning.
    yield; const sag = (u: number): [number, number] => [u * 3.1, 4.46 - 0.34 * (1 - u * u)], z = front - 0.3; for (const j of [0, 1]) { const pts: number[][] = []; for (let i = 0; i <= 40; i++) { const u = (i / 40) * 2 - 1, [x, y] = sag(u), t = i * 0.95 + j * Math.PI, q = 0.15 * (1 - 0.5 * u * u); pts.push([x, y + Math.sin(t) * q * 0.5, z + Math.cos(t) * q * 0.5, q * 0.72]); } round(W([0.72, 0.58, 0.32], K.GRASS, 0.04, 0.3 + j * 0.3), pts, 7); yield; }
    for (const u of [-0.66, -0.24, 0.24, 0.66]) { const [x, y] = sag(u); for (let i = 0; i < 4; i++) { const o = (i % 2 ? 0.11 : -0.04) + i * 0.015, t = y - 0.16 - i * 0.17; m.near(S(x), z, t).use({ color: [0.92, 0.9, 0.84], kind: K.PLASTER, glow: 0.16, seed: 0.2 + i * 0.1, sway: 0.03 + i * 0.012 }); m.quad([x + o - 0.1, t - 0.2, z + 0.16], [x + o + 0.07, t - 0.15, z + 0.16], [x + o + 0.1, t + 0.03, z + 0.15], [x + o - 0.07, t - 0.02, z + 0.15]); } }
    for (const s of [-1, 1]) { near(s * 3.1, z); round(W([0.72, 0.58, 0.32], K.GRASS), [[s * 3.1, 4.45, z, 0.1], [s * 3.12, 4.1, z, 0.06], [s * 3.12, 4.02, z, 0.11], [s * 3.13, 3.62, z, 0.16], [s * 3.13, 3.61, z, 0.02]], 7); } }

  // ── By the door: big paper lanterns, the box you drop your charms in, and the cats.
  yield; for (const s of [-1, 1]) { const x = s * 3.72, z = -7.15; near(x, z); round(W([1, 0.3, 0.13], K.PLAIN, 0.5, 0.3), [[x, 3.05, z, 0.17], [x, 3.12, z, 0.31], [x, 3.4, z, 0.41], [x, 3.72, z, 0.41], [x, 4.0, z, 0.31], [x, 4.07, z, 0.17]], 14); for (const y of [3.0, 4.06]) round(W([0.05, 0.045, 0.06], K.METAL), [[x, y, z, 0.19], [x, y + 0.08, z, 0.19]], 12); round(DARK, [[x, 4.1, z, 0.02], [x, 4.8, z, 0.02]], 4); g.add([x, 3.55, z + 0.3], [1, 0.4, 0.14], 1.5, 0.8); }
  yield; { const x = BOX.x, z = BOX.z, c = W([0.36, 0.2, 0.11], K.WOOD, 0, 0.5); near(x, z); box(DARK, x, 0, z, 1.5, 0.12, 0.86); box(c, x, 0.12, z, 1.36, 0.62, 0.72); for (let i = -4; i <= 4; i++) box(W([0.46, 0.27, 0.15], K.WOOD, 0, 0.1 * (i + 5)), x + i * 0.15, 0.74, z, 0.07, 0.07, 0.74); box(W(GOLD, K.METAL, 0.12), x, 0.4, z + 0.365, 0.3, 0.2, 0.01); for (const s of [-1, 1]) for (const y of [0.13, 0.64]) box(W(GOLD, K.METAL, 0.08), x + s * 0.64, y, z + 0.365, 0.11, 0.11, 0.012); }
  yield; for (const s of [-1, 1]) { const x = s * 6.0, z = -7.0; near(x, z); const st = W([0.33, 0.335, 0.35], K.STONE, 0, 0.6); box(st, x, 0, z, 1.2, 0.3, 1.2); box(st, x, 0.3, z, 0.86, 0.62, 0.86); box(st, x, 0.92, z, 1.04, 0.14, 1.04); }
  // Stone lanterns up both sides, and a path of red gates that climbs into the wood.
  yield; for (const [x, z] of [[-7.9, -6.6], [7.9, -6.6]] as const) { near(x, z); lantern(m, g, Q, x, z, 0, 1.15); yield; }
  yield; for (let i = 0; i < 9; i++) { const u = i / 8, x = 10.6 + u * 4.4 + Math.sin(u * 3) * 0.8, z = -8.8 - i * 2.1, y = Math.max(hill(x, z), i * 0.24); near(x, z); torii(m, Q, x, z, y, 2.5, 2.9); box(W([0.3, 0.31, 0.32], K.STONE, 0, (i * 0.13) % 1), x, y - 0.4, z + 0.6, 2.2, 0.44, 1.2); g.add([x, y + 1.3, z - 0.9], [0.5, 0.2, 0.06], 1.3, 3); if (i % 2) yield; }

  // ── The wood: maples lit from under, then cedars, tier on tier.
  yield; near(-8.4, -12.4); broad(m, r, -8.6, 0, -12.6, 9.2, [0.44, 0.1, 0.045], { cells: LEAF.MAPLE, lean: [1.5, 1.6], near: true }); yield; near(7.6, -14.4); broad(m, r, 7.8, 0, -14.8, 8.8, [0.42, 0.2, 0.05], { cells: LEAF.MAPLE, lean: [-0.8, 1.0], near: true });
  yield; for (const [x, z, h] of [[-12.5, -11, 24], [-16.5, -14, 26], [-20, -10.5, 22], [18.2, -12.5, 25], [21.5, -9.8, 22], [14.5, -22.5, 26], [-16.2, -21, 26]] as const) { near(x, z); sugi(m, r, x, hill(x, z), z, h, true); yield; }
  yield; for (let i = 0; i < 42; i++) { const x = -68 + i * 3.3 + r.range(-1.4, 1.4), z = r.range(-27, -47); near(x, 60); sugi(m, r, x, hill(x, z), z, r.range(18, 27) * (0.3 + 0.7 * open(x)), false); if (i % 6 === 5) yield; }
  yield; for (let i = 0; i < 60; i++) { const s = r.chance(0.5) ? -1 : 1, x = s * r.range(7.4, 20), z = i < 30 ? r.range(-8.4, -10.5) : r.range(-11, -19); if (x > 9 && x < 13 && z > -12) continue; const w = r.range(0.4, 0.9); near(x, z); stand(m, x, hill(x, z) - 0.05, z, w, w * 0.9, r.pick(i % 3 ? LEAF.FERN : LEAF.SHRUB), tone(i % 3 ? GREEN.fern : GREEN.shrub, r), r.next(), 0.06); }
  yield; for (const [x, z] of [[-7.1, -8.5], [-9.3, -8.8], [7.0, -8.6], [8.8, -8.9], [-11.2, -9.1]] as const) { near(x, z); stand(m, x, -0.05, z, 0.78, 0.64, r.pick(LEAF.HYDRANGEA), tone(GREEN.shrub, r), r.next(), 0.05, 0.5); }
  yield; for (let i = 0; i < 46; i++) { const x = r.range(-14, 14), z = r.range(-7.4, -1), a = r.next() * 6, w = 0.07; if (Math.abs(x) < 3 && r.chance(0.5)) continue; m.near(S(x), z, 0.03).use(W(r.chance(0.6) ? [0.5, 0.1, 0.04] : [0.5, 0.26, 0.05], K.PLASTER, 0, r.next())); m.quad([x + Math.cos(a) * w, 0.02, z + Math.sin(a) * w], [x - Math.sin(a) * w, 0.02, z + Math.cos(a) * w], [x - Math.cos(a) * w, 0.035, z - Math.sin(a) * w], [x + Math.sin(a) * w, 0.02, z - Math.cos(a) * w]); }
  yield; for (const [x, y, z, s] of MIST) g.add([x, y, z], [0.05, 0.085, 0.14], s * 1.9, 0); near(0, 0); limb(m, [[-6.9, 0, -8.6, 0.2], [-6.9, 0.5, -8.6, 0.24], [-6.9, 0.55, -8.6, 0.05]], 9);
}
/** The box your charms go in. */
export const BOX = { x: 4.35, z: -7.35, y: 0.82 } as const;
const MIST = [[-16, 6, -26, 14], [-1, 4, -30, 13], [14, 8, -26, 14], [26, 7, -30, 14], [-30, 6, -28, 14]] as const, FLIES = 16;
export const shrine: Site = {
  lamps: 0, build,
  // Two lamps on arms light the door, so you can see who painted it.
  pools: [{ x: 0, y: 2.2, z: -15.9, c: [3.4, 1.35, 0.5], r: 4.2 }, { x: 0, y: 3, z: -12, c: [2.5, 0.95, 0.36], r: 4 }, { x: -1.5, y: 3.9, z: -7.1, c: [2.0, 1.55, 1.1], r: 3.4 }, { x: 1.5, y: 3.9, z: -7.1, c: [2.0, 1.55, 1.1], r: 3.4 }, { x: -3.72, y: 3.3, z: -6.9, c: [2.3, 0.95, 0.35], r: 3.2 }, { x: 3.72, y: 3.3, z: -6.9, c: [2.3, 0.95, 0.35], r: 3.2 }, { x: 0, y: 5.5, z: -6.2, c: [0.9, 0.6, 0.3], r: 3 }, { x: -7.9, y: 1.5, z: -6, c: [1.9, 0.95, 0.34], r: 2.8 }, { x: 7.9, y: 1.5, z: -6, c: [1.9, 0.95, 0.34], r: 2.8 }, { x: 11, y: 1.8, z: -11, c: [1.6, 0.7, 0.26], r: 3.2 }, { x: 13.6, y: 3, z: -18, c: [1.4, 0.6, 0.24], r: 3.4 }, { x: -2, y: 4.4, z: 3, c: [0.55, 0.5, 0.5], r: 6 }, { x: 0, y: 6.2, z: -5.6, c: [1.7, 1.15, 0.62], r: 2.6 }],
  people(_who, P) {
    // Keepers in stone, bigger than life, in red bibs; and one of flesh, on the step.
    for (const s of [-1, 1]) big(P, s * 6.0, 1.06, -7.0, s * 0.22);
    cat(P, 5.45, 0.02, -6.55, 2.7, [0.82, 0.8, 0.74]);
  },
  steam: [[-9, 0.3, -7, 1.6, 4], [10, 0.3, -8, 1.8, 4]],
  friends: { who: [], at: [] }, traffic: [],
  live: {
    make(g) { for (let i = 0; i < FLIES; i++) g.add([0, 0, 0], [0.62, 0.9, 0.24], 0.2, 1); },
    move(at, t) { for (let i = 0; i < FLIES; i++) { const k = i * 2.399, s = i % 2 ? 1 : -1, x = s * (6.5 + ((i * 3.7) % 8)), blink = Math.sin(t * 0.9 + k * 3) > -0.1 ? 0 : -40; at.setXYZ(i, x + Math.sin(t * 0.33 + k) * 1.5, blink + 0.7 + (i % 5) * 0.4 + Math.sin(t * 0.52 + k * 2) * 0.3, -6.5 - ((i * 2.1) % 5) + Math.cos(t * 0.27 + k) * 1.1); } },
  },
  camera: { wide: [0, 1.8, 6, 0, 2.4, -9, 40], tall: [0, 3, 9, 0, 2, -9, 56] },
};

/** A cat in stone, sitting up and looking your way, two and a half times life size. */
function big(m: Parameters<Site['people']>[1], x: number, y: number, z: number, turn: number): void {
  const k = 2.6, c = Math.cos(turn), n = Math.sin(turn), at = (a: number, h: number, f: number, rad: number): number[] => [x + k * (c * a + n * f), y + k * h, z + k * (f * c - a * n), rad * k], st = { color: [0.4, 0.41, 0.44] as Rgb, kind: 16 as never, seed: 0.35 };
  m.use(st); limb(m, [at(0, 0, -0.05, 0.02), at(0, 0.02, -0.05, 0.115), at(0, 0.12, -0.03, 0.115), at(0, 0.24, 0.03, 0.075), at(0, 0.29, 0.05, 0.05)], 12); limb(m, [at(0, 0.25, 0.05, 0.02), at(0, 0.27, 0.065, 0.06), at(0, 0.325, 0.075, 0.076), at(0, 0.38, 0.07, 0.05), at(0, 0.395, 0.07, 0.005)], 12);
  for (const s of [-1, 1]) { limb(m, [at(s * 0.042, 0.37, 0.07, 0.027), at(s * 0.056, 0.45, 0.068, 0.002)], 6); limb(m, [at(s * 0.04, 0.18, 0.07, 0.028), at(s * 0.04, 0.0, 0.1, 0.024)], 7); }
  m.use({ color: [0.6, 0.06, 0.04], kind: 16 as never, seed: 0.7 }); limb(m, [at(-0.066, 0.272, 0.05, 0.018), at(0, 0.235, 0.115, 0.022), at(0.066, 0.272, 0.05, 0.018)], 6); m.quad(at(-0.055, 0.14, 0.137, 0), at(0.055, 0.14, 0.137, 0), at(0.06, 0.25, 0.118, 0), at(-0.06, 0.25, 0.118, 0)); m.use({ color: GOLD, kind: 16 as never, seed: 0.9 }); limb(m, [at(0, 0.24, 0.135, 0.004), at(0, 0.226, 0.142, 0.02), at(0, 0.21, 0.14, 0.004)], 7);
  m.use({ color: [0.12, 0.12, 0.15], kind: 16 as never, seed: 0.5 }); for (const s of [-1, 1]) m.quad(at(s * 0.032 - 0.016, 0.329, 0.147, 0), at(s * 0.032 + 0.016, 0.329, 0.147, 0), at(s * 0.032 + 0.013, 0.341, 0.146, 0), at(s * 0.032 - 0.013, 0.341, 0.146, 0));
}
