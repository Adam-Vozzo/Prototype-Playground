/**
 * VEHICLES: boats, the Chariot and the Wheel of Fortune. All of flat planes, so they are cheap and crisp at any size.
 *
 *   punt(k, n)          swords-06, in figure units (person 120): 200 long, 48 wide, bow to +x, waterline at y = 0. Its floor is at y 5; mounts
 *                       `.stand` (on the stern deck, x −82), `.seat` (top of the middle board), `.bow` (floor before the bow, for the swords).
 *                       On the card it points up and away to the right: rot about [0, 32, 0], scale about 1.6
 *   ship(k, n, {kind})  'river' major-13: low dark boat with one billowing sail, 62 × 58 · 'tall' cups-14: three masts, red sails, 96 × 104 ·
 *                       'cog' any small trader, 52 × 58. Bow to +x, waterline at y = 0. `sail`, `hull` = colours
 *   rockBoat(r, n, t)   any of them on a swell, `beats` times a loop. The punt is long: `amp` 1 at most, or its stern goes under
 *   chariot(k, n)       major-07, in figure units (scale 2.2): the car 56 × 63, four posts, starred canopy up to y 141, winged disc and shield,
 *                       wheels 68 high outside. Stand the charioteer on `.stand` (floor at y 9): he shows from the hips up, his hands
 *                       rest on the rail at y 63, z 16. Parts `.wheelL .wheelR .drapeL .drapeR .back .swag`
 *   driveChariot(r, n, t, { turns, sway, jolt })   rolls the wheels by whole turns, sways the cloth
 *   fortuneWheel(k, n, { r })   major-10, scene units: r 71 as drawn, centre at the origin, facing +z, 9 thick. T A R O clockwise from the top,
 *                       Yod He Vav He between them, mercury, sulphur, water and salt on the spokes
 *   turnWheel(r, n, t, { notches, turns })   a notch, a dying swing, a rest; ends as it began. `wheelAngle(t, …)` gives the degrees for what rides on it
 *   studios             boats, fleet, car, fortune
 */
import type { Clay, P2, V3 } from '../engine/clay';
import { hash, mix } from '../engine/color';
import { defineScene, wave, type Kit, type NodeOpts, type Rig } from '../engine/kit';
import { person, POSES } from './people';
import { arc, cloth, crate, kite, node, ribbon, STONE, turned, type Stone } from './places';

export const TIMBER = { base: 0xc4502e, top: 0xe69a4e, line: 0x7c2c26, dark: 0x3a1e28 } satisfies Stone;
const INK = 0x2e2438;
type Named = NodeOpts;

// ================================================================= boats
export function punt(k: Kit, name: string, o: Named & { wood?: Stone } = {}): string {
  const S = o.wood ?? TIMBER, L = 100, N = 12, top = (t: number) => 15 + 13 * Math.max(0, t - 0.35) ** 1.7 * 2, half = (t: number) => 21 + 4.5 * Math.sin(Math.min(1, t * 1.15) * Math.PI) - 7 * Math.max(0, t - 0.6) * 2.5 * Math.max(0, t - 0.6);
  // Section at t from stern to bow: v 0 at the keel edge, 1 at the gunwale.
  const side = (s: number, inn = 0) => (t: number, v: number): V3 => [-L + 2 * L * t + (t > 0.5 ? 1 : -1) * 4 * v * (Math.abs(t - 0.5) * 2) ** 6, -4 + (top(t) + 4) * v, s * ((half(t) - inn) * (0.84 + 0.16 * v))];
  k.pivot(name, node(o));
  k.clay(`${name}.hull`, { parent: name, res: 1 }, (c) => {
    for (const s of [1, -1]) {
      const out = side(s), inn = side(s, 3.4);
      cloth(c, (u, v) => out(u, [0, 0.42, 0.8, 0.86, 1][Math.round(v * 4)]), N, 4, (_i, j) => [mix(S.base, S.line, 0.5), S.base, S.line, mix(S.base, S.top, 0.35)][j]);
      cloth(c, (u, v) => inn(u, 0.42 + 0.58 * v), N, 2, (_i, j) => (j ? mix(S.dark, S.line, 0.45) : S.dark));
      cloth(c, (u, v) => (v ? inn(u, 1) : out(u, 1)), N, 1, S.top);
      // Nail strokes under the gunwale, thinning out toward the bow.
      for (let i = 0; i < 26; i++) { const t = 0.03 + i * 0.03, a = out(t, 0.78), b = out(t, 0.78 - 0.1 - 0.12 * hash(i, 3)); kite(c, [a[0], a[1], a[2] + s * 0.25], [a[0] + 0.9, a[1], a[2] + s * 0.25], [b[0], b[1], b[2] + s * 0.25], [b[0] + 0.9, b[1], b[2] + s * 0.25], S.line); }
    }
    for (const t of [0, 1]) { const a = side(1)(t, 1), b = side(1)(t, 0); kite(c, [b[0], b[1], -b[2]], b, [a[0], a[1], -a[2]], a, mix(S.base, S.line, 0.25)); }
    cloth(c, (u, v) => side(v ? 1 : -1, 3)(u, 0.42), N, 1, S.dark);
    // The floor boards over the dark bilge, with a gap between each.
    for (const z of [-11, 0, 11]) cloth(c, (u, v) => { const x = -66 + 146 * u; return [x, -4 + (top((x + L) / (2 * L)) + 4) * 0.42 + 0.9, z + (v - 0.5) * (9.6 - u * 1.4)]; }, 6, 1, mix(S.base, S.dark, 0.35));
  });
  k.clay(`${name}.boards`, { parent: name, res: 1 }, (c) => {
    const board = (x0: number, x1: number, drop = 1, thick = 2.4) => {
      const P = (x: number, s: number, d: number): V3 => { const t = Math.max(0, Math.min(1, (x + L) / (2 * L))); return [x, top(t) - drop - d, s * (half(t) - 2.6)]; };
      kite(c, P(x0, -1, 0), P(x0, 1, 0), P(x1, -1, 0), P(x1, 1, 0), S.top);
      for (const x of [x0, x1]) kite(c, P(x, -1, 0), P(x, 1, 0), P(x, -1, thick), P(x, 1, thick), S.line);
      for (let i = 0; i < 2; i++) { const z = (i ? 0.45 : -0.3) * half((x0 + L) / (2 * L)); kite(c, [x0 + 2, P(x0, 1, 0)[1] + 0.2, z], [x0 + 2, P(x0, 1, 0)[1] + 0.2, z + 0.7], [x1 - 3, P(x1, 1, 0)[1] + 0.2, z], [x1 - 3, P(x1, 1, 0)[1] + 0.2, z + 0.7], S.base); }
    };
    board(-103, -72, 0.4, 5); board(-60, -48, 3); board(-36, -22, 3); board(-4, 14, 3); board(84, 103, 0.4, 4);
  });
  k.pivot(`${name}.stand`, { parent: name, at: [-82, 14.6, 0] }); k.pivot(`${name}.seat`, { parent: name, at: [5, 18, 0] }); k.pivot(`${name}.bow`, { parent: name, at: [52, 7.3, 0] });
  return name;
}
interface Mast { x: number; h: number; rake?: number; /** Sails from below: [foot, head, width at the foot, width at the head]. */ sails: readonly (readonly [number, number, number, number])[]; pennant?: boolean; nest?: boolean }
interface Rigging { hull: readonly (readonly [number, number, number])[]; beam: number; masts: readonly Mast[]; sprit?: number }
const SHIPS: Record<'river' | 'tall' | 'cog', Rigging> = {
  // [x, height of the rail, fullness 0…1]
  river: { beam: 13, hull: [[-31, 17, 0.1], [-25, 10, 0.55], [-14, 7, 0.95], [6, 6.6, 1], [20, 9, 0.6], [31, 18, 0.06]], masts: [{ x: 0, h: 50, sails: [[14, 42, 32, 27]], pennant: true }] },
  tall: { beam: 25, sprit: 24, hull: [[-46, 33, 0.7], [-34, 31, 0.86], [-33, 22, 0.88], [-12, 15, 1], [18, 15, 1], [19, 24, 0.92], [34, 27, 0.6], [43, 30, 0.08]], masts: [{ x: -28, h: 76, sails: [[36, 66, 26, 17]], pennant: true }, { x: 0, h: 98, sails: [[24, 60, 40, 32], [63, 86, 28, 18]], pennant: true, nest: true }, { x: 27, h: 78, sails: [[34, 66, 28, 20]], pennant: true }] },
  cog: { beam: 17, sprit: 10, hull: [[-26, 19, 0.6], [-17, 17, 0.8], [-16, 11, 0.86], [2, 9, 1], [16, 12, 0.75], [26, 19, 0.06]], masts: [{ x: 0, h: 54, sails: [[17, 46, 34, 26]], pennant: true, nest: true }] },
};
export function ship(k: Kit, name: string, o: Named & { kind?: keyof typeof SHIPS; hull?: number; sail?: number; stripe?: number } = {}): string {
  const { kind = 'cog', hull = kind === 'river' ? 0x3a2c3c : 0x6a3a34, sail = kind === 'river' ? 0x9a5a72 : 0xd23c30, stripe = mix(sail, 0x3a1430, 0.22) } = o, S = SHIPS[kind], P = S.hull, n = P.length - 1, light = mix(hull, 0xf0a070, 0.4), dark = mix(hull, 0x1c1226, 0.55);
  k.pivot(name, node(o));
  k.clay(`${name}.hull`, { parent: name, res: 1 }, (c) => {
    const at = (i: number, v: number, s: number): V3 => { const [x, h, w] = P[i], y = -5 + (h + 5) * v; return [x * (0.72 + 0.28 * v ** 0.6), y, (s * S.beam * w * (0.45 + 0.55 * Math.sin(v * 1.9))) / 2]; };
    for (const s of [1, -1]) cloth(c, (u, v) => at(Math.round(u * n), [0, 0.4, 0.72, 0.8, 1][Math.round(v * 4)], s), n, 4, (_i, j) => [dark, hull, light, hull][j]);
    for (let i = 0; i < n; i++) kite(c, at(i, 0.84, -1), at(i, 0.84, 1), at(i + 1, 0.84, -1), at(i + 1, 0.84, 1), light);
    kite(c, at(0, 0, -1), at(0, 0, 1), at(0, 1, -1), at(0, 1, 1), hull);
    if (S.sprit) { const [x, h] = P[n]; kite(c, [x - 8, h - 6, 0], [x - 8, h - 4, 0], [x + S.sprit, h + S.sprit * 0.4 - 0.5, 0], [x + S.sprit, h + S.sprit * 0.4 + 0.5, 0], dark); }
  });
  S.masts.forEach((m, i) => {
    k.clay(`${name}.mast${i}`, { parent: name, res: 1 }, (c) => {
      const w = m.h * 0.012 + 0.35; crate(c, m.x, 4, 0, w * 2, m.h - 4, w * 2, { base: dark, top: dark, line: dark, dark });
      for (const [, hd, , w1] of m.sails) crate(c, m.x + 0.6, hd - 0.6, 0, 1.3, 1.3, w1 * 1.12, { base: dark, top: light, line: dark, dark });
      if (m.nest) turned(c, [[m.h * 0.86, 1.6], [m.h * 0.92, 2.9]], 6, light, m.x, 0);
      // Shrouds from the head of the mast to the rail.
      for (const s of [1, -1]) for (const d of [-9, -4]) kite(c, [m.x, m.h * 0.86, 0], [m.x + 0.5, m.h * 0.86, 0], [m.x + d, 12, s * S.beam * 0.46], [m.x + d + 0.6, 12, s * S.beam * 0.46], dark);
    });
    k.clay(`${name}.sail${i}`, { parent: name, at: [m.x, 0, 0], res: 1 }, (c) => {
      // Square sails braced round, so that they show their breadth from the side: full of wind toward the bow.
      for (const [y0, y1, w0, w1] of m.sails) { const f = (u: number, v: number): V3 => { const w = w1 + (w0 - w1) * v, a = 0.95, q = (u - 0.5) * w, b = Math.sin(u * Math.PI) * Math.sin((0.16 + v * 0.8) * Math.PI) * w * 0.3 + 1.2; return [q * Math.sin(a) + b * Math.cos(a), y1 + (y0 - y1) * v + (v === 1 ? 2.4 * Math.sin(u * Math.PI) : 0), q * Math.cos(a) - b * Math.sin(a) * 0.4]; }; cloth(c, f, 5, 4, (q) => (q % 2 ? sail : stripe)); }
    });
    if (m.pennant) k.clay(`${name}.pennant${i}`, { parent: name, at: [m.x, m.h, 0], res: 1 }, (c) => { kite(c, [0, 0, 0], [0, -3.4, 0], [m.h * 0.17, -1.2, 1], [m.h * 0.17, -1.2, 1], sail); });
  });
  return name;
}
/** Ride a swell: up, bow over, down again. `beats` swells a loop, `amp` degrees, `lift` units. */
export function rockBoat(r: Rig, name: string, t: number, o: { beats?: number; amp?: number; lift?: number; phase?: number } = {}): void {
  const { beats = 2, amp = 2.4, lift = 1.6, phase = 0 } = o;
  r.move(name, 0, lift * wave(t, beats, phase), 0); r.turn(name, amp * 0.5 * wave(t, beats, phase + 0.4), 0, amp * wave(t, beats, phase + 0.25));
}

// ================================================================= the Chariot
const STAR = 0xf8f2e4, NIGHT = { base: 0x5b9cc2, top: 0x8cc4dc, line: 0x35608c, dark: 0x2a3a5e } satisfies Stone;
/** Six-pointed star of two triangles lying on a cloth: `on` gives the place for two steps across and up from its middle. */
const star = (c: Clay, on: (x: number, y: number) => V3, r: number, turn: number, col = STAR): void => { for (const a0 of [0, 180]) { const P = (i: number): V3 => { const a = ((turn + a0 + i * 120) * Math.PI) / 180; return on(Math.sin(a) * r, Math.cos(a) * r); }; const A = P(0), B = P(1), C = P(2); kite(c, A, B, C, [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2, (B[2] + C[2]) / 2], col); } };
/** Starred cloth: f gives the surface in flat facets; stars are strewn in rows over w × h units of it, a little in front (`out`). */
function starry(c: Clay, f: (u: number, v: number) => V3, nu: number, nv: number, w: number, h: number, seed: number, out: V3, skip?: (u: number, v: number) => boolean): void {
  cloth(c, f, nu, nv, NIGHT.base);
  const facet = (u: number, v: number): V3 => { const i = Math.min(nu - 1, Math.max(0, Math.floor(u * nu))), j = Math.min(nv - 1, Math.max(0, Math.floor(v * nv))), a = u * nu - i, b = v * nv - j, [A, B, C, D] = [f(i / nu, j / nv), f((i + 1) / nu, j / nv), f(i / nu, (j + 1) / nv), f((i + 1) / nu, (j + 1) / nv)]; return [0, 1, 2].map((q) => (A[q] * (1 - a) + B[q] * a) * (1 - b) + (C[q] * (1 - a) + D[q] * a) * b + out[q]) as unknown as V3; };
  const step = 5.2, cols = Math.max(1, Math.round(w / step)), rows = Math.max(1, Math.round(h / step));
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const u = (i + 0.5 + ((j & 1) - 0.5) * 0.5 + (hash(i, j, seed) - 0.5) * 0.3) / cols, v = (j + 0.5 + (hash(i, j, seed + 1) - 0.5) * 0.3) / rows, r = hash(i, j, seed + 2) < 0.45 ? 1.75 : 1.05;
    if (u < 0.04 || u > 0.96 || skip?.(u, v)) continue;
    star(c, (x, y) => facet(u + x / w, v - y / h), r, hash(i, j, seed + 3) * 60);
  }
}
/** The winged disc of the sun over the shield, 48 wide, centred on x = 0 with the disc at y = 0. */
export function wingedDisc(c: Clay, z: number, blue: Stone = NIGHT): void {
  for (const s of [-1, 1]) {
    // Feathers hang from an arm that rises from the disc and runs out to the wrist: long ones, then a short row over them, then the arm itself.
    for (const [row, n, l0, l1, a0, a1, w] of [[0, 9, 7, 14.5, -84, -17, 1.75], [1, 7, 4.4, 8, -76, -12, 1.5]] as const) for (let i = 0; i < n; i++) {
      const t = i / (n - 1), a = ((a0 + (a1 - a0) * t ** 0.8) * Math.PI) / 180, l = l0 + (l1 - l0) * t, x0 = 2.4 + t * 9.4, y0 = 0.6 + 4.4 * Math.sin(t * 2.1), C = Math.cos(a), D = Math.sin(a), Z = z + row * 0.4 + i * 0.03;
      const P = (u: number, v: number, q: number): V3 => [s * (x0 + C * u - D * v), y0 + D * u + C * v, Z + q];
      kite(c, P(-1, 0, 0), P(l * 0.66, w * 0.8, 0), P(l * 0.66, -w * 0.8, 0), P(l + 1.2, 0, 0), INK); kite(c, P(-1, 0, 0.12), P(l * 0.66, w * 0.5, 0.12), P(l * 0.66, -w * 0.5, 0.12), P(l, 0, 0.12), row ? blue.top : blue.base);
    }
    const arm: P2[] = [[2, 1.4], [5.4, 4.4], [9, 6], [12.4, 5.6], [16.4, 3.2]].map(([x, y]): P2 => [s * x, y]);
    ribbon(c, arm, [2.6, 3.4, 3.4, 2.8, 0.8], z + 0.9, INK); ribbon(c, arm, [1.6, 2.3, 2.3, 1.7, 0], z + 1, blue.base);
  }
  const disc = (r: number, q: number, col: number) => { for (let i = 0; i < 6; i++) { const p = (j: number): V3 => [Math.sin((j * Math.PI) / 6) * r, Math.cos((j * Math.PI) / 6) * r, q]; kite(c, [0, 0, q], p(i * 2), p(i * 2 + 2), p(i * 2 + 1), col); } };
  disc(3.7, z + 1.1, INK); disc(3, z + 1.3, 0xf6cf4a);
}
/** The white and grey shield with the red spindle, 19 × 17, top edge at y = 0. */
export function chariotShield(c: Clay, z: number): void {
  const rim: readonly P2[] = [[0, 0], [9.6, 0], [9.4, -6], [7.6, -11], [4, -13.6], [1.8, -16.4], [0, -17]];
  for (const s of [-1, 1]) for (const [g, q, col] of [[1, 0, INK], [0.9, 0.2, s > 0 ? 0xf6f0e8 : 0xb9acb2]] as const) for (let i = 1; i < rim.length - 1; i++) { const P = (p: P2): V3 => [s * p[0] * g, -8 + (p[1] + 8) * g, z + q]; kite(c, P([0, -7]), P(rim[i]), P(rim[i + 1]), P(rim[i + 1]), col); kite(c, P([0, -7]), P([0, 0]), P(rim[1]), P(rim[1]), col); }
  const oval = (cy: number, rx: number, ry: number, q: number, col: number) => { for (let i = 0; i < 6; i++) { const p = (j: number): V3 => [Math.sin((j * Math.PI) / 6) * rx, cy + Math.cos((j * Math.PI) / 6) * ry, z + q]; kite(c, [0, cy, z + q], p(i * 2), p(i * 2 + 2), p(i * 2 + 1), col); } };
  const bar = (x: number, y0: number, y1: number, q: number, col: number) => kite(c, [-x, y0, z + q], [x, y0, z + q], [-x, y1, z + q], [x, y1, z + q], col);
  bar(1.3, -13, -2, 0.4, INK); bar(0.8, -12.5, -2.5, 0.5, 0xd23030); oval(-7, 4.7, 2.7, 0.6, INK); oval(-7, 4.2, 2.2, 0.7, 0xd23030); oval(-6.2, 2.6, 0.8, 0.8, INK); bar(0.8, -6.2, -2.5, 0.9, 0xd23030);
}
export function chariot(k: Kit, name: string, o: Named & { stone?: Stone; gold?: Stone } = {}): string {
  const S = o.stone ?? STONE.grey, G = o.gold ?? STONE.gold, W = 28, D = 21, H = 63, TOP = 141, F = 9;
  k.pivot(name, node(o));
  k.clay(`${name}.car`, { parent: name, res: 1 }, (c) => {
    // Four walls round a dark well, with a broad ledge on top.
    crate(c, 0, 5, D - 3, W * 2, H - 5, 6, S); for (const s of [-1, 1]) crate(c, s * (W - 3), 5, -3, 6, H - 5, D * 2 - 6, S); crate(c, 0, 5, -D + 2, W * 2 - 12, 26, 4, S);
    kite(c, [-W + 5, F, -D], [W - 5, F, -D], [-W + 5, F, D - 5], [W - 5, F, D - 5], S.dark);
    crate(c, 0, H - 1.6, D - 3.4, W * 2 + 2, 2.8, 8.4, { ...S, base: S.top }); crate(c, 0, 3, 0, W * 2 + 3, 4, D * 2 + 3, S, 0.8);
    // Hatching under the ledge.
    for (let i = 0; i < 24; i++) { const x = -W + 2.4 + i * 2.2 + hash(i, 4) * 0.8, l = 1.6 + 5.5 * hash(i, 5) * (0.35 + Math.abs(x) / W); kite(c, [x, H - 2, D + 0.2], [x + 0.55, H - 2, D + 0.2], [x, H - 2 - l, D + 0.2], [x + 0.55, H - 2 - l, D + 0.2], S.line); }
    // The axle and its boxes.
    crate(c, 0, 30, 0, W * 2 + 6, 8, 8, { ...S, base: S.line, top: S.base });
  });
  k.clay(`${name}.arms`, { parent: name, at: [0, 0, D], res: 1 }, (c) => { c.at([0, 51, 0], [0, 0, 0], () => wingedDisc(c, 0.7)); c.at([0, 47, 0], [0, 0, 0], () => chariotShield(c, 2.4)); });
  k.clay(`${name}.posts`, { parent: name, res: 1 }, (c) => {
    for (const s of [-1, 1]) for (const [x, z, w] of [[W - 2.4, D - 3.4, 4.6], [W - 6.4, -D + 2.6, 4.2]]) { crate(c, s * x, H, z, w, TOP - H - 2, w, S); crate(c, s * x, H, z, w + 2, 2.4, w + 2, S); crate(c, s * x, TOP - 26, z, w + 1.6, 1.8, w + 1.6, S); }
  });
  // Nothing of the cloth in front throws a shadow, or the charioteer's face would lie in the dark.
  k.clay(`${name}.roof`, { parent: name, res: 1, shadow: false }, (c) => crate(c, 0, TOP - 2.4, -1, W * 2 + 3, 2.4, D * 2 + 3, { base: NIGHT.line, top: NIGHT.base, line: INK, dark: 0x1e2238 }));
  // The front of the canopy: two swags drawn apart from the middle, and the rest of the pelmet round the sides.
  const pleat = (u: number, n: number, a: number) => (Math.round(u * n) % 2 ? a : -a), front = D + 1.4;
  k.clay(`${name}.swag`, { parent: name, at: [0, TOP, 0], res: 1, shadow: false }, (c) => {
    for (const s of [-1, 1]) {
      const low = (u: number) => -2.6 - 13.4 * (1 - (1 - u) ** 2.2), f = (u: number, v: number): V3 => [s * (0.2 + u * (W + 2.2)), low(u) * v + (1 - v) * 0.4, front + 0.6 * Math.sin(v * Math.PI) * 2 + pleat(v, 3, 0.35)];
      starry(c, f, 8, 3, W + 2, 13, s > 0 ? 3 : 8, [0, 0, 0.5], (u, v) => -low(u) < 5 || v < 0.1);
      ribbon(c, Array.from({ length: 9 }, (_, i): P2 => [s * (0.2 + (i / 8) * (W + 2.2)), low(i / 8)]), 0.9, front + 0.9, NIGHT.top);
      for (let i = 1; i < 26; i++) { const u = i / 26, x = s * (0.2 + u * (W + 2.2)), y = low(u) - 0.3; kite(c, [x - 0.35, y, front + 0.8], [x + 0.35, y, front + 0.8], [x - 0.35, y - 1.7, front + 0.8], [x + 0.35, y - 1.7, front + 0.8], i % 2 ? STAR : NIGHT.line); }
      cloth(c, (u, v) => [s * (W + 1.8 + pleat(u, 8, 0.3)), -9 * v - (v ? 1.4 * Math.sin(((u * 4) % 1) * Math.PI) : 0), front - u * (D * 2 + 2.4)], 16, 1, NIGHT.base);
    }
    cloth(c, (u, v) => [(u - 0.5) * W * 2.1, -9 * v, -D - 1 + pleat(u, 8, 0.4)], 8, 1, NIGHT.base);
  });
  for (const s of [-1, 1]) k.clay(`${name}.drape${s > 0 ? 'R' : 'L'}`, { parent: name, at: [s * (W + 0.4), TOP - 15.4, D - 1], res: 1, shadow: false }, (c) => {
    // Gathered in a cord, then falling open.
    const f = (u: number, v: number): V3 => { const a = (u - 0.5) * 2, w = 2.2 + 3.6 * v ** 0.7, i = Math.round(u * 8); return [a * w + s * v * 1.6, -v * (18 + (i % 2 ? 2.2 : 0)), 2.6 + Math.cos(a * 1.4) * 2 + (i % 2 ? 1 : -0.7) * (0.5 + v)]; };
    starry(c, f, 8, 3, 11, 17, s > 0 ? 21 : 34, [0, 0, 0.7]); cloth(c, (u, v) => { const p = f(u, v); return [p[0], p[1], 0.6 - p[2] * 0.4]; }, 4, 1, NIGHT.line);
    kite(c, [-3.2, 0.6, 4.6], [3.2, 0.6, 4.6], [-3, -1.6, 4.8], [3, -1.6, 4.8], G.base);
  });
  k.clay(`${name}.back`, { parent: name, at: [0, TOP - 2, -D + 1], res: 1 }, (c) => starry(c, (u, v) => [(u - 0.5) * 38, -v * 74, pleat(u, 14, 1.25)], 14, 1, 38, 74, 55, [0, 0, 0.8]));
  for (const s of [-1, 1]) k.clay(`${name}.wheel${s > 0 ? 'R' : 'L'}`, { parent: k.pivot(`${name}.axle${s > 0 ? 'R' : 'L'}`, { parent: name, at: [s * (W + 7.5), 34, 0], rot: [0, 0, 90] }), res: 1 }, (c) => {
    // A lathe about its axle (y). Broad tread, as on the card, where it is all one sees of it.
    const R = 34, T = 4.4, side = (_i: number, j: number) => [G.top, G.base, G.line, G.base][j];
    turned(c, [[-T, R - 6], [-T, R], [T, R], [T, R - 6], [-T, R - 6]], 28, (i, j) => (j === 1 ? (i % 7 ? G.top : G.line) : j === 3 ? G.line : side(i, 1)));
    turned(c, [[T + 0.15, R - 4.2], [T + 0.15, R - 3.4]], 28, G.line); turned(c, [[-T - 0.15, R - 4.2], [-T - 0.15, R - 3.4]], 28, G.line);
    turned(c, [[-7.4, 0], [-7.4, 3.6], [-5, 6], [5, 6], [7.4, 3.6], [7.4, 0]], 10, (_i, j) => (j === 2 ? G.base : G.top));
    for (let i = 0; i < 8; i++) c.at([0, 0, 0], [0, i * 45, 0], () => { kite(c, [-2, 1.5, 5], [2, 1.5, 5], [-1.3, 1.5, R - 5.6], [1.3, 1.5, R - 5.6], G.top); kite(c, [-2, -1.5, 5], [2, -1.5, 5], [-1.3, -1.5, R - 5.6], [1.3, -1.5, R - 5.6], G.top); for (const q of [-1, 1]) kite(c, [q * 2, -1.5, 5], [q * 2, 1.5, 5], [q * 1.3, -1.5, R - 5.6], [q * 1.3, 1.5, R - 5.6], G.line); });
  });
  k.pivot(`${name}.stand`, { parent: name, at: [0, F, -2] });
  return name;
}
export function driveChariot(r: Rig, name: string, t: number, o: { turns?: number; sway?: number; jolt?: number } = {}): void {
  const { turns = 0, sway = 4, jolt = 0 } = o;
  for (const q of ['L', 'R']) r.turn(`${name}.wheel${q}`, 0, -360 * turns * t, 0);
  if (jolt) r.move(name, 0, jolt * Math.abs(wave(t, 5)), 0);
  r.turn(`${name}.drapeL`, sway * wave(t, 2, 0.1), 0, sway * wave(t, 2)); r.turn(`${name}.drapeR`, sway * wave(t, 2, 0.4), 0, sway * wave(t, 2, 0.2)); r.turn(`${name}.swag`, sway * 0.25 * wave(t, 2, 0.6), 0, 0); r.turn(`${name}.back`, sway * 0.15 * wave(t, 1, 0.3), 0, 0);
}

// ================================================================= the Wheel of Fortune
/** Letters and signs as brush lines in a square −1…1, y up = away from the hub. [width of the line, points…] */
type Brush = readonly [number, readonly P2[]];
const O8 = (cx: number, cy: number, rx: number, ry = rx): P2[] => arc(cx, cy, rx, ry, 0, 360, 14), LETTERS: Record<string, readonly Brush[]> = {
  T: [[0.42, [[-0.86, 0.79], [0.86, 0.79]]], [0.24, [[-0.8, 0.42], [-0.8, 0.9]]], [0.24, [[0.8, 0.42], [0.8, 0.9]]], [0.44, [[0, 0.8], [0, -0.9]]], [0.24, [[-0.4, -0.88], [0.4, -0.88]]]],
  A: [[0.24, [[-0.42, 0.88], [0.34, 0.88]]], [0.3, [[-0.06, 0.86], [-0.66, -0.9]]], [0.44, [[0.02, 0.86], [0.62, -0.9]]], [0.24, [[-0.44, -0.22], [0.42, -0.22]]], [0.24, [[-0.92, -0.88], [-0.4, -0.88]]], [0.24, [[0.32, -0.88], [0.92, -0.88]]]],
  R: [[0.44, [[-0.42, -0.9], [-0.42, 0.9]]], [0.24, [[-0.76, 0.88], [0.1, 0.88]]], [0.24, [[-0.76, -0.88], [-0.1, -0.88]]], [0.34, [[0.05, 0.84], [0.42, 0.72], [0.56, 0.44], [0.42, 0.16], [0.05, 0.02], [-0.3, 0.02]]], [0.42, [[0.06, 0.02], [0.72, -0.9]]]],
  O: [[0.38, O8(0, 0, 0.66, 0.76)]],
  // Hebrew, read with the hub below: the foot of each letter points inward.
  yod: [[0.5, [[-0.5, 0.66], [0.06, 0.52], [0.28, 0.14]]], [0.34, [[0.28, 0.24], [0.04, -0.44]]]],
  he: [[0.44, [[-0.72, 0.62], [0.6, 0.62]]], [0.4, [[0.52, 0.7], [0.5, -0.86]]], [0.36, [[-0.48, 0.12], [-0.54, -0.86]]]],
  vav: [[0.44, [[-0.36, 0.7], [0.16, 0.6]]], [0.36, [[0.16, 0.72], [0.18, 0], [0.1, -0.9]]]],
};
const SIGNS: Record<'mercury' | 'sulphur' | 'water' | 'salt', readonly Brush[]> = {
  mercury: [[0.2, O8(0, 0.06, 0.44)], [0.2, arc(0, 0.98, 0.46, 0.46, 200, 340, 8)], [0.2, [[-0.42, -0.8], [0.42, -0.8]]]],
  sulphur: [[0.2, [[-0.62, -0.3], [0.02, 0.9]]], [0.2, [[0.62, -0.3], [-0.02, 0.9]]], [0.2, [[-0.66, -0.3], [0.66, -0.3]]], [0.2, [[-0.44, -0.72], [0.44, -0.72]]]],
  water: [0.32, -0.32].map((y): Brush => [0.22, [[-0.92, y - 0.1], [-0.6, y + 0.16], [-0.3, y + 0.06], [0, y - 0.12], [0.3, y - 0.14], [0.62, y + 0.12], [0.92, y - 0.06]]]),
  salt: [[0.2, O8(0, 0, 0.5)]],
};
export function fortuneWheel(k: Kit, name: string, o: Named & { r?: number; color?: number; ink?: never; line?: number } = {}): string {
  const { r = 71, color = 0xe8853a, line = 0x33202e } = o, s = r / 71, N = 56, pale = mix(color, 0xffd080, 0.28), deep = mix(color, 0x7a2c28, 0.45), { r: _r, color: _c, line: _l, ...rest } = o;
  k.pivot(name, { ...node(rest), scale: (o.scale ?? 1) * s });
  // Built lying on its back and stood up: `turned` makes rings about y.
  k.clay(`${name}.rim`, { parent: name, rot: [90, 0, 0], res: 1 }, (c) => {
    turned(c, [[-4.5, 0], [-4.5, 68]], N / 2, deep); turned(c, [[-4.5, 71.6], [4.5, 71.6]], N, deep); turned(c, [[-4.5, 68], [-4.5, 71.6]], N, line);
    turned(c, [[4.5, 71.6], [4.5, 69.2]], N, line); turned(c, [[4.5, 69.2], [4.5, 48.6]], N, color); turned(c, [[4.5, 48.6], [4.5, 46.2]], N, line); turned(c, [[4.5, 46.2], [4.3, 46.2]], N, line); turned(c, [[4.3, 46.4], [4.3, 0]], N / 2, pale);
    turned(c, [[4.5, 16.4], [4.5, 14]], 24, line); turned(c, [[4.3, 3], [6, 3], [6, 0]], 8, line);
  });
  k.clay(`${name}.signs`, { parent: name, res: 1 }, (c) => {
    const draw = (b: readonly Brush[], y: number, q: number, w = q) => (z: number) => { for (const [t, p] of b) ribbon(c, p.map(([a, h]): P2 => [a * w, y + h * q]), t * q, z, line); };
    const ring = ['T', 'yod', 'A', 'he', 'R', 'vav', 'O', 'he'], signs = ['mercury', 'sulphur', 'water', 'salt'] as const;
    for (let i = 0; i < 8; i++) c.at([0, 0, 0], [0, 0, -45 * i], () => {
      draw(LETTERS[ring[i]], 58.8, i % 2 ? 6.4 : 7.4)(4.9);
      ribbon(c, [[0, 2], [0, 41.6]], i % 2 ? 1.6 : 1.7, 4.6, line); ribbon(c, [[-2.6, 42], [2.6, 42]], 1.7, 4.6, line);
      if (i % 2 === 0) draw(SIGNS[signs[i / 2]], 29, 9, 9)(4.7);
    });
  });
  return name;
}
/** Degrees of the wheel at t (0…1), clockwise: `notches` steps a loop, each a pull, a dying swing and a rest. A notch of 45° leaves a letter on top. */
export function wheelAngle(t: number, o: { notches?: number; turns?: number } = {}): number {
  const { notches = 8, turns = 1 } = o, x = t * notches, i = Math.floor(x), u = Math.min(1, (x - i) / 0.72), go = u >= 1 ? 1 : 1 - (1 - u) ** 2 * Math.exp(-2.4 * u) * Math.cos(u * Math.PI * 4);
  return ((i + go) * 360 * turns) / notches;
}
export function turnWheel(r: Rig, name: string, t: number, o: { notches?: number; turns?: number } = {}): void { r.turn(name, 0, 0, -wheelAngle(t, o)); }

// ================================================================= studios
const room = (sky: number, land: number, build: (k: Kit) => void, tick?: (r: Rig, t: number) => void) => defineScene({ loop: 8, build(k) {
  k.sky({ stops: [[-0.2, mix(sky, 0xffffff, 0.4)], [0.05, mix(sky, 0xffffff, 0.2)], [0.5, sky]] });
  k.light({ dir: [-0.6, 0.66, 0.46], tones: 'day', ink: 0.55, area: { r: 260, at: [0, 70, 0] } });
  k.land({ rect: [-500, -400, 500, 500], color: land });
  build(k);
}, tick: tick && ((r, t) => tick(r, t)), audio: { layers: [] } });
export const boats = room(0xd8cfd0, 0x6fb0cc, (k) => punt(k, 'p'), (r, t) => rockBoat(r, 'p', t, { amp: 1, lift: 1 }));
export const fleet = room(0xbfd8e0, 0x4f8fae, (k) => { ship(k, 'a', { kind: 'river', at: [-90, 0, 0] }); ship(k, 'b', { kind: 'tall' }); ship(k, 'c', { at: [84, 0, 0], sail: 0xe2c04a }); }, (r, t) => { for (const [i, n] of ['a', 'b', 'c'].entries()) rockBoat(r, n, t, { phase: i * 0.3 }); });
export const car = room(0xf2dc54, 0x8fae5c, (k) => chariot(k, 'c'), (r, t) => driveChariot(r, 'c', t, { turns: 1 }));
export const asMajor07 = room(0xf2dc54, 0x8fae5c, (k) => { chariot(k, 'c'); person(k, 'p', POSES.stand, { parent: 'c.stand', skirt: { len: 40, color: 0x2c3a5c }, top: { color: 0x7fb4cc } }); });
export const asSwords06 = room(0xd8cfd0, 0x6fb0cc, (k) => { k.pivot('b', { rot: [0, 38, 0] }); punt(k, 'p', { parent: 'b' }); person(k, 'f', POSES.stand, { parent: 'p.stand', rot: [0, 90, 0], skirt: { len: 26, color: 0xc97a3c }, top: { color: 0xd98a44 } }); person(k, 'w', POSES.sit, { parent: 'p.seat', seated: true, rot: [0, 90, 0], skirt: { len: 56, color: 0xe0a04a }, top: { color: 0xe0a04a } }); });
export const fortune = room(0x8ccbe2, 0xb9b0b4, (k) => fortuneWheel(k, 'w', { at: [0, 80, 0] }), (r, t) => turnWheel(r, 'w', t));
export const studio = car;
