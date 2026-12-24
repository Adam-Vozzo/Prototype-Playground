import { arched, chimney, hip, plate, railing, sash, turn, type RoofSpec } from '../kit';
import { ground } from '../land';
import { Frame, hex, mixHex, type Mesher, type V3 } from '../mesher';
import { balustrade, urn } from '../parade';
import { bench, spill } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import type { House } from '../town';
import { archivolt, arc, column, course, dentils, dressed, gablet, joints, opening, rise, segment, shift, sides, spot, stair, turned } from './south-kit';

/** The Post Office and the Court House are one front, by James Barnet, 1885 to 1888: x runs west along the lot line from the corner, z is 0 on it. */
const LINE = [-757.9, -212.8, -811.8, -233.7] as const;
const flat = Frame.wall(...LINE, 0);
/** A spot along the front (metres west of the corner, metres in front of the lot line) on the map. */
export const at = (x: number, z: number): P2 => spot(flat, x, z);

const CREAM = '#ebe0c0', TRIM = '#f4ecd4', DEEP = '#d8c896', JOINT = '#d3c59f', PLINTH = '#cbb98f', SHADE = '#cdbf98', GREEN_DOOR = '#3f5f50', LEAD = '#8f979b', SLATE = '#6a6d72', DARK = '#4a5450';
/** The arcade: eleven arches from the Post Office porch to the dome. */
const A0 = 8, A1 = 33.8, N = 11, BAY = (A1 - A0) / N, FRONT = -3.7, BACK = -6.2;
const LOGGIA = 5.35, TOP = 9.7;

// ── The clock tower ─────────────────────────────────────────────────────────
function tower(m: Mesher, f: Frame) {
  const x0 = -0.45, x1 = 3.65, z1 = -3.3, z0 = -7.4, c = (x0 + x1) / 2, W = x1 - x0;
  const up = (lo: number, hi: number, inset: number, col = CREAM) => m.box(f, x0 + inset, lo, z0 + inset, x1 - inset, hi, z1 - inset, col, M.RENDER, 'td');
  const ring = (y: number, h: number, out: number, col = TRIM) => course(m, f, x0, x1, z0, z1, y, y + h, out, col);
  const faces = sides(f, x0, x1, z0, z1);
  up(-3, 10.4, 0); m.box(f, x0 - 0.1, -3, z0 - 0.1, x1 + 0.1, 0.1, z1 + 0.1, PLINTH, M.RENDER, 'd');
  ring(0.1, 0.16, 0.14); ring(LOGGIA - 0.75, 0.2, 0.08); ring(LOGGIA - 0.2, 0.32, 0.26); ring(5.95, 0.14, 0.1);
  for (const [g, w] of faces) { joints(m, g, 0, w, 0.3, LOGGIA - 0.8, JOINT, 0.4); for (const x of [0, w - 0.62]) m.box(g, x, 6.1, 0, x + 0.62, TOP - 0.6, 0.07, TRIM, M.RENDER, 'bd'); }
  // First floor: a tall window over a shelf on brackets.
  for (const g of [faces[0][0], faces[3][0]]) {
    dressed(m, g, W / 2, 6.75, 0.95, 1.75, DARK, TRIM, 'tri');
    m.box(g, W / 2 - 0.95, 6.32, 0, W / 2 + 0.95, 6.48, 0.55, TRIM, M.PLAIN, 'b');
    for (const e of [-0.6, 0.6]) m.box(g, W / 2 + e - 0.1, 5.98, 0, W / 2 + e + 0.1, 6.32, 0.36, TRIM, M.PLAIN, 'bt');
  }
  dressed(m, faces[3][0], W / 2, 1.5, 0.95, 1.9, DARK, TRIM, 'flat');
  ring(TOP - 0.6, 0.2, 0.08); ring(TOP - 0.18, 0.3, 0.3); ring(TOP + 0.12, 0.16, 0.18, DEEP);
  // Above the roofs: a blind stage, one with a long arched window, the clock, and an open lantern.
  up(10.2, 13.3, 0.06);
  for (const [g, w] of faces) { m.box(g, 0.7, 10.7, -0.06, w - 0.7, 12.7, 0, TRIM, M.RENDER, 'bd'); m.box(g, 0.88, 10.88, 0, w - 0.88, 12.52, 0.012, CREAM, M.RENDER, 'btdlr'); }
  ring(13.05, 0.14, 0.06); ring(13.3, 0.24, 0.22);
  up(13.5, 17.2, 0.16);
  for (const [g, w] of faces) {
    for (const x of [0.16, w - 0.76]) m.box(g, x, 13.55, -0.16, x + 0.6, 16.9, -0.06, TRIM, M.RENDER, 'bd');
    m.box(g, w / 2 - 0.85, 13.75, -0.16, w / 2 + 0.85, 13.9, 0.02, TRIM, M.PLAIN, 'b');
    arched(m, g, w / 2, 14.05, 0.82, 2.5, -0.15, TRIM, { edge: 0.2, bars: 2 });
    m.box(g, w / 2 - 0.12, 16.5, -0.16, w / 2 + 0.12, 16.95, 0.06, TRIM, M.PLAIN, 'b');
  }
  ring(16.95, 0.14, 0.02); ring(17.2, 0.3, 0.26);
  up(17.4, 20.5, 0.1);
  for (const [g, w] of faces) {
    for (const x of [0.1, w - 0.7]) m.box(g, x, 17.5, -0.1, x + 0.6, 20.4, 0.02, TRIM, M.RENDER, 'bd');
    const cy = 19.02, ringOf = (r: number, z: number): V3[] => Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return g.at(w / 2 + Math.cos(a) * r, cy + Math.sin(a) * r, z); });
    m.poly(ringOf(1.24, -0.04), DEEP); m.poly(ringOf(1.12, -0.02), '#5b564e'); m.poly(ringOf(1.02, 0), '#f3eedf');
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2, u = Math.sin(a), v = Math.cos(a), l = k % 3 ? 0.8 : 0.72, P = (r: number, s: number) => g.at(w / 2 + u * r + v * s, cy + v * r - u * s, 0.012); m.poly([P(l, -0.035), P(l, 0.035), P(0.95, 0.035), P(0.95, -0.035)].reverse(), '#4a4640'); }
    for (const [t, l, b] of [[5.32, 0.56, 0.055], [0.9, 0.84, 0.04]]) { const u = Math.sin(t), v = Math.cos(t), P = (r: number, s: number) => g.at(w / 2 + u * r + v * s, cy + v * r - u * s, 0.02); m.poly([P(-0.14, -b), P(-0.14, b), P(l, b * 0.5), P(l, -b * 0.5)].reverse(), '#3d3a37'); }
    segment(m, g, w / 2, 20.28, 2.5, 0.32, -0.1, 0.02, TRIM, TRIM, 0.1, 0.14, 8);
  }
  ring(20.5, 0.14, 0.12); ring(20.64, 0.24, 0.34);
  m.box(f, x0 + 0.55, 20.8, z0 + 0.55, x1 - 0.55, 22.4, z1 - 0.55, '#5d5a55', M.RENDER, 'td');
  for (const [g, w] of faces) {
    m.box(g, 0.2, 20.88, -0.45, w - 0.2, 21.2, -0.2, CREAM, M.RENDER, 'bd');
    for (const x of [0.2, 1.32, 2.36, w - 0.62]) m.box(g, x, 21.2, -0.6, x + 0.42, 22.15, -0.2, x === 0.2 || x > 3 ? CREAM : TRIM, M.RENDER, 'td');
    m.box(g, 0.2, 22.1, -0.62, w - 0.2, 22.4, -0.16, TRIM, M.RENDER, 'b');
    for (let k = 0; k < 7; k++) m.box(g, 0.2 + k * 0.6, 22.14, -0.16, 0.34 + k * 0.6, 22.4, 0.3, DEEP, M.PLAIN, 'bt');
  }
  course(m, f, x0, x1, z0, z1, 22.4, 22.58, 0.4, TRIM);
  // A slate roof that flares at the eaves, with lead on its hips.
  const cz = (z0 + z1) / 2, R = (h: number, y: number) => ([[c - h, cz + h], [c + h, cz + h], [c + h, cz - h], [c - h, cz - h]] as P2[]).map(([x, z]) => f.at(x, y, z));
  const lifts = [R(2.5, 22.58), R(1.75, 23.35), R(0.12, 26)];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; m.poly([lifts[j][i], lifts[j][k], lifts[j + 1][k], lifts[j + 1][i]], j ? SLATE : '#74777c', M.SLATE); m.rod(lifts[j][i], lifts[j + 1][i], 0.07, 0.06, '#a7afb2', 5); }
  m.blob(f.at(c, 26.15, cz), [0.2, 0.24, 0.2], LEAD, 1, 0, 8); m.rod(f.at(c, 26.2, cz), f.at(c, 27.5, cz), 0.045, 0.02, LEAD, 5); m.blob(f.at(c, 26.85, cz), [0.1, 0.1, 0.1], LEAD, 1, 0, 6);
}

// ── The Post Office porch: paired columns under a gable, and a green door ──
function porch({ chunks, signs }: Brush, f: Frame) {
  const m = chunks.at(...at(5, -2)), x0 = 1.8, x1 = 8, z = -1.9, mid = (x0 + x1) / 2, y = 4.35;
  m.box(f, x0 + 0.1, -3, FRONT - 0.1, x1 - 0.1, y, -2.75, CREAM, M.RENDER, 'td');
  const g = shift(f, 0, 0, -2.75);
  joints(m, g, x0 + 0.1, mid - 1.05, 1.1, y, JOINT); joints(m, g, mid + 1.05, x1 - 0.1, 1.1, y, JOINT);
  for (const s of [-1, 1]) {
    const e = mid + s * 2.2;
    m.box(f, e - 0.86, -2.2, -2.76, e + 0.86, 0.92, z + 0.06, CREAM, M.RENDER, 'bd'); m.box(f, e - 0.92, 0.92, -2.76, e + 0.92, 1.05, z + 0.13, TRIM, M.PLAIN, 'b'); m.box(f, e - 0.92, -2.2, -2.76, e + 0.92, -0.35, z + 0.13, PLINTH, M.RENDER, 'bd');
    for (const q of [-0.42, 0.42]) { column(m, f, e + q, -2.28, 1.05, y, 0.25, TRIM, TRIM); m.box(g, e + q - 0.24, 1.05, 0, e + q + 0.24, y, 0.08, TRIM, M.RENDER, 'bd'); }
  }
  arched(m, g, mid, 0, 1.55, 4.0, 0.02, TRIM, { edge: 0.26, kind: M.SHOP, door: GREEN_DOOR });
  plate(m, g, [[mid - 0.77, 3.15], [mid + 0.77, 3.15], ...arc(mid, 3.225, 0.77, 0.77, 0, 180, 10)], 0.09, 0.13, GREEN_DOOR);
  signs.add(g, mid, 3.5, 0.15, 0.9, 0.22, 'POST OFFICE', GREEN_DOOR, '#d9c27c'); signs.add(g, mid, 3.24, 0.15, 1.2, 0.2, 'BALMAIN 2041', GREEN_DOOR, '#d9c27c');
  archivolt(m, g, mid, 3.225, 2.07, 0.02, DEEP, 0.12, 0.08, 10);
  m.box(f, x0, y, FRONT - 0.1, x1, y + 0.3, z, TRIM, M.RENDER); m.box(f, x0 + 0.05, y + 0.3, FRONT - 0.1, x1 - 0.05, y + 0.8, z - 0.05, CREAM, M.RENDER, 'td');
  dentils(m, f, x0, x1, y + 0.66, 0.16, 0.14, TRIM, 0.36, z - 0.05);
  m.box(f, x0 - 0.26, y + 0.82, FRONT - 0.1, x1 + 0.26, y + 1.06, z + 0.26, TRIM, M.PLAIN);
  gablet(m, f, mid, y + 1.06, x1 - x0 + 0.3, 1.5, FRONT, z - 0.06, CREAM, TRIM, 0.34, 0.22);
  for (const s of [-1, 1]) m.poly((s > 0 ? [[mid, 1.5, z], [x1 + 0.2, 0, z], [x1 + 0.2, 0, FRONT], [mid, 1.5, FRONT]] : [[x0 - 0.2, 0, z], [mid, 1.5, z], [mid, 1.5, FRONT], [x0 - 0.2, 0, FRONT]]).map(([a, b, d]) => f.at(a, y + 1.06 + b + 0.02, d)), SHADE, M.RENDER);
  signs.add(f, mid, y + 0.36, z - 0.03, 3.4, 0.3, 'POST OFFICE', CREAM, '#6b5d42');
  stair(m, f, mid - 1.3, mid + 1.3, -2.5, -rise(f, mid, -0.4), '#cfc3a6', 0.3);
}

// ── The arcade and the long floor above it ──────────────────────────────────
function* arcade(b: Brush, f: Frame) {
  const { chunks, leaves, rand } = b, on = (x: number) => chunks.at(...at(x, FRONT));
  const spring = 2.95, w = 1.62;
  // The room behind: a shaded wall with tall windows and doors, a tiled floor, a boarded ceiling.
  for (let k = 0; k < N; k++) {
    const x0 = A0 + k * BAY, x1 = x0 + BAY, x = (x0 + x1) / 2, m = on(x), g = shift(f, 0, 0, BACK);
    opening(m, f, x0, x1, 0, LOGGIA - 0.95, w, spring, FRONT - 0.5, FRONT, CREAM, SHADE);
    archivolt(m, shift(f, 0, 0, FRONT), x, spring, w, 0, TRIM, 0.2, 0.07);
    const F = shift(f, 0, 0, FRONT);
    // Each pier: a flat pilaster on a base, with a moulding where the arches spring.
    m.box(F, x0 - 0.17, 0.2, 0, x0 + 0.17, LOGGIA - 1.05, 0.07, TRIM, M.RENDER, 'bd'); m.box(F, x0 - 0.36, 0, 0, x0 + 0.36, 0.26, 0.12, TRIM, M.PLAIN, 'b');
    for (const [a, e] of [[x0, x0 + (BAY - w) / 2 + 0.04], [x1 - (BAY - w) / 2 - 0.04, x1]]) m.box(F, a, spring - 0.12, -0.52, e, spring + 0.03, 0.11, TRIM, M.PLAIN);
    m.box(g, x0, 0, -0.05, x1, LOGGIA, 0, SHADE, M.RENDER, 'btdlr');
    if (k % 3 === 2 || k === 0) arched(m, g, x, 0, 1.2, 3.35, 0.01, '#e2d5b0', { door: GREEN_DOOR, edge: 0.14 }); else { arched(m, g, x, 0.95, 1.05, 2.35, 0.01, '#e2d5b0', { bars: 2, sill: TRIM, edge: 0.14 }); }
    m.poly([f.at(x0, 0, FRONT), f.at(x1, 0, FRONT), f.at(x1, 0, BACK), f.at(x0, 0, BACK)], '#b99a7c', M.TILE, undefined, [0, 1, 0]);
    m.poly([f.at(x1, LOGGIA - 0.95, FRONT - 0.5), f.at(x0, LOGGIA - 0.95, FRONT - 0.5), f.at(x0, LOGGIA - 0.95, BACK), f.at(x1, LOGGIA - 0.95, BACK)], '#d9cfb4', M.BOARD, undefined, [0, -1, 0]);
    // Plinth down to the ground, and a rail in every arch but the ways in.
    m.box(f, x0, -3, FRONT - 0.5, x1, 0.02, FRONT + 0.14, PLINTH, M.RENDER, 'btdlr'); m.box(f, x0, -0.12, FRONT - 0.1, x1, 0.02, FRONT + 0.2, TRIM, M.PLAIN, 'b');
    if (k !== 0 && k !== 2) { railing(m, f.at(x - w / 2, 0.04, FRONT - 0.25), f.at(x + w / 2, 0.04, FRONT - 0.25), 0.92, '#50685a', M.BARS); }
    // Entablature
    m.box(F, x0, LOGGIA - 0.95, -0.3, x1, LOGGIA - 0.72, 0.1, TRIM, M.PLAIN, 'btlr'); m.box(F, x0, LOGGIA - 0.72, -0.3, x1, LOGGIA - 0.3, 0.02, CREAM, M.RENDER, 'btdlr');
    dentils(m, F, x0, x1, LOGGIA - 0.44, 0.16, 0.18, TRIM, 0.39);
    m.box(F, x0, LOGGIA - 0.28, -2.5, x1, LOGGIA - 0.04, 0.42, TRIM, M.PLAIN, 'blr'); m.box(F, x0, LOGGIA - 0.04, -0.36, x1, LOGGIA + 0.2, 0.04, CREAM, M.RENDER, 'dlr');
    m.poly([f.at(x0, LOGGIA + 0.02, FRONT - 0.36), f.at(x1, LOGGIA + 0.02, FRONT - 0.36), f.at(x1, LOGGIA + 0.1, BACK), f.at(x0, LOGGIA + 0.1, BACK)], '#7d7f80', M.IRON);
    if (k % 4 === 3) yield;
  }
  // The gable over the middle of the arcade.
  const m1 = on(18.7);
  m1.box(f, 16.3, LOGGIA - 0.04, FRONT - 0.4, 21.1, LOGGIA + 0.22, FRONT + 0.34, TRIM, M.PLAIN); gablet(m1, f, 18.7, LOGGIA + 0.22, 4.7, 1.05, FRONT - 0.3, FRONT + 0.05, CREAM, TRIM, 0.34, 0.2);
  yield;

  // Upstairs: square-headed windows in moulded frames under a deep cornice and a balustrade.
  const U = shift(f, 0, 0, BACK), X0 = 3.6, X1 = A1 + 0.2, mid = 18.75, wide = 9.2, from = mid - wide / 2, to = mid + wide / 2, W = 13, step = (X1 - X0) / W;
  for (let k = 0; k < W; k++) {
    const x0 = X0 + k * step, x1 = x0 + step, x = (x0 + x1) / 2, m = on(x), fwd = x > from && x < to ? 0.14 : 0, V = shift(U, 0, 0, fwd);
    m.box(V, x0, LOGGIA, -0.4, x1, TOP - 0.5, 0, CREAM, M.RENDER, 'btd'); joints(m, V, x0, x1, LOGGIA + 0.9, TOP - 1, JOINT, 0.42, 0.01);
    dressed(m, V, x, 6.55, 1.0, 1.7, DARK, TRIM, 'flat');
    m.box(V, x0, 6.18, 0, x1, 6.32, 0.1, TRIM, M.PLAIN, 'b');
    m.box(V, x0, TOP - 1, 0, x1, TOP - 0.84, 0.07, TRIM, M.PLAIN, 'b');
    dentils(m, V, x0, x1, TOP - 0.52, 0.24, 0.3, TRIM, 0.5); m.box(V, x0, TOP - 0.62, -0.4, x1, TOP - 0.5, 0.1, TRIM, M.PLAIN, 'btlr');
    m.box(V, x0, TOP - 0.28, -0.5, x1, TOP, 0.52, TRIM, M.PLAIN, 'b');
    if (k % 4 === 3) yield;
  }
  for (const x of [from, to - 0.55, X0, X1 - 0.6]) m1.box(U, x, LOGGIA, 0, x + 0.55, TOP - 0.5, 0.22, TRIM, M.RENDER, 'bd');
  for (const [a, e] of [[3.9, from - 0.1], [to + 0.1, X1]]) {
    const n = Math.round((e - a) / 3.6), l = (e - a) / n;
    for (let k = 0; k < n; k++) { const m = on(a + l * (k + 0.5)); balustrade(m, U, a + l * k + 0.3, a + l * (k + 1) - 0.3, TOP, 0.95, 0.16, CREAM); }
    for (let k = 0; k <= n; k++) { const x = a + l * k; on(x).box(U, x - 0.3, TOP, -0.16, x + 0.3, TOP + 1.05, 0.22, CREAM, M.RENDER, 'd'); on(x).box(U, x - 0.36, TOP + 1.05, -0.22, x + 0.36, TOP + 1.17, 0.28, TRIM, M.PLAIN); }
  }
  yield;
  // The great gable, with a wreath round a bull's-eye.
  gablet(m1, U, mid, TOP, wide + 0.5, 2.1, -0.35, 0.18, CREAM, TRIM, 0.46, 0.3);
  const eye = (r: number, z: number, c: string) => m1.poly(arc(mid, TOP + 0.86, r, r, 0, 340, 17).map(([x, y]) => U.at(x, y, z)), c);
  eye(0.56, 0.2, TRIM); eye(0.42, 0.22, DEEP); eye(0.3, 0.24, '#5c6a72');
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) m1.blob(U.at(mid + s * (0.75 + k * 0.42), TOP + 0.66 - k * 0.09, 0.2), [0.24 - k * 0.03, 0.18 - k * 0.025, 0.1], TRIM, k, 0.2, 6);

  // Ways in: the ramp to the first arch and the steps to the third.
  const m = on(12), low = rise(f, 9.2, 0.2);
  const rx = A0 + BAY / 2, ramp = [[rx - 0.75, 0, FRONT], [rx + 0.75, 0, FRONT], [rx + 0.75, low + 0.04, -0.2], [rx - 0.75, low + 0.04, -0.2]];
  m.poly([ramp[3], ramp[2], ramp[1], ramp[0]].map(([a, h, d]) => f.at(a, h, d)), '#e6e1d2', M.RENDER);
  for (const e of [rx - 0.75, rx + 0.75]) {
    const q = [f.at(e, 0, FRONT), f.at(e, low, -0.2), f.at(e, low - 0.4, -0.2), f.at(e, low - 0.4, FRONT)]; m.poly(q, '#e6e1d2', M.RENDER); m.poly([...q].reverse(), '#e6e1d2', M.RENDER);
    for (const h of [0.5, 0.95]) m.rod(f.at(e, h, FRONT), f.at(e, low + h, -0.2), 0.025, 0.025, '#6e7a74', 5);
    for (const t of [0.05, 0.5, 0.98]) m.rod(f.at(e, low * t, FRONT + 3.5 * t), f.at(e, low * t + 0.95, FRONT + 3.5 * t), 0.025, 0.025, '#6e7a74', 5);
  }
  const sx = A0 + BAY * 2.5, foot = stair(m, f, sx - 0.95, sx + 0.95, FRONT + 0.1, -rise(f, sx, -1.4), '#cfc3a6', 0.3);
  for (const e of [sx - 1.2, sx + 1.2]) {
    m.box(f, e - 0.22, -2, FRONT, e + 0.22, 0.12, foot - 0.4, CREAM, M.RENDER, 'bd'); m.box(f, e - 0.28, 0.12, FRONT, e + 0.28, 0.24, foot - 0.34, TRIM, M.PLAIN);
    m.box(f, e - 0.32, -2, foot - 0.42, e + 0.32, 0.72, foot + 0.2, CREAM, M.RENDER, 'd'); m.box(f, e - 0.4, 0.72, foot - 0.5, e + 0.4, 0.88, foot + 0.28, TRIM, M.PLAIN);
  }
  // Beds along the foot of the arcade.
  for (let x = 17; x < 33; x += 1.25) { const [px, pz] = at(x, FRONT + 1.1 + (x % 2) * 0.2), h = 0.45 + rand() * 0.35; leaves.clump([px, ground(px, pz) + h * 0.7, pz], [0.75, h, 0.6], 13, 0.4, ['#7f9c5c', '#93ab62', '#a7b98f', '#c98f8f'].map(hex), rand, 0.4); }
}

// ── The Court House porch: giant columns, a curved gable, and a copper dome ─
function* dome({ chunks, signs }: Brush, f: Frame) {
  const x0 = A1, x1 = 42.1, mid = (x0 + x1) / 2, back = -8.3, m = chunks.at(...at(mid, -4)), CAP = 8.9, EAVE = 11, low = rise(f, mid, 0.6);
  // The lobby inside the columns: arches on three sides, joints cut in its walls.
  const L0 = x0 + 0.35, L1 = x1 - 0.35, Z = -2.05, w = 2.7, spring = 4.1;
  opening(m, f, L0, L1, 0, CAP, w, spring, Z - 0.7, Z, CREAM, SHADE);
  m.box(f, L0, -3, back, L1, CAP, Z - 0.7, CREAM, M.RENDER, 'ftd');
  m.box(f, mid - 1.6, 0, -4.9, mid + 1.6, 6, -4.8, SHADE, M.RENDER, 'btdlr'); m.poly([f.at(mid - 1.6, 0.01, Z), f.at(mid + 1.6, 0.01, Z), f.at(mid + 1.6, 0.01, -4.8), f.at(mid - 1.6, 0.01, -4.8)], '#b7a58a', M.TILE);
  for (const s of [-1, 1]) m.poly([f.at(mid + s * 1.55, 0, s > 0 ? Z - 0.7 : -4.8), f.at(mid + s * 1.55, 0, s > 0 ? -4.8 : Z - 0.7), f.at(mid + s * 1.55, 6, s > 0 ? -4.8 : Z - 0.7), f.at(mid + s * 1.55, 6, s > 0 ? Z - 0.7 : -4.8)].reverse(), SHADE, M.RENDER);
  arched(m, shift(f, 0, 0, -4.8), mid, 0, 1.9, 4.1, 0.01, TRIM, { door: '#5a4a3c', edge: 0.2 });
  const g = shift(f, 0, 0, Z);
  archivolt(m, g, mid, spring, w, 0, TRIM, 0.32, 0.1, 12); m.box(g, L0, spring - 0.18, 0, mid - w / 2 + 0.02, spring + 0.04, 0.12, TRIM, M.PLAIN, 'b'); m.box(g, mid + w / 2 - 0.02, spring - 0.18, 0, L1, spring + 0.04, 0.12, TRIM, M.PLAIN, 'b');
  joints(m, g, L0, mid - w / 2, 0.9, spring - 0.2, JOINT); joints(m, g, mid + w / 2, L1, 0.9, spring - 0.2, JOINT);
  // Iron gates, standing open to the height of a man.
  for (const s of [-1, 1]) railing(m, f.at(mid + s * w / 2, 0.05, Z - 0.35), f.at(mid + s * 0.06, 0.05, Z - 0.35), 2.1, '#46554c', M.BARS);
  for (const s of [-1, 0, 1]) m.rod(f.at(mid + s * (w / 2 - 0.04), 0, Z - 0.35), f.at(mid + s * (w / 2 - 0.04), 2.35, Z - 0.35), 0.045, 0.045, '#46554c', 5);
  yield;
  // Flanks: a blind arch between flat piers.
  for (const [s, [q, l]] of [[0, sides(f, L0, L1, back, Z)[3]], [1, sides(f, L0, L1, back, Z)[1]]] as [number, [Frame, number]][]) {
    joints(m, q, 0, l, 0.9, CAP - 0.6, JOINT);
    const c = l / 2;
    for (const x of [0, l - 0.95]) { m.box(q, x, 0.9, 0, x + 0.95, CAP - 0.3, 0.2, TRIM, M.RENDER, 'bd'); m.box(q, x - 0.08, CAP - 0.55, 0, x + 1.03, CAP, 0.32, TRIM, M.PLAIN, 'b'); }
    dressed(m, q, c, 5.9, 1.05, 1.7, DARK, TRIM, 'flat'); m.box(q, 0, 4.3, 0, l, 4.5, 0.12, TRIM, M.PLAIN, 'b');
    if (s) dressed(m, q, c, 1.4, 1.1, 2.1, DARK, TRIM, 'arch');
  }
  // Pedestals and columns: a pair at each corner of the front.
  m.box(f, L0 - 0.1, -3, back - 0.1, L1 + 0.1, 0.9, Z - 0.02, PLINTH, M.RENDER, 'ftd');
  for (const [a, e] of [[x0, x0 + 2.35], [x1 - 2.35, x1]]) {
    m.box(f, a, -3, Z, e, 0.82, -0.05, CREAM, M.RENDER, 'bd'); m.box(f, a - 0.07, 0.82, Z, e + 0.07, 1, 0.03, TRIM, M.PLAIN, 'b'); m.box(f, a - 0.07, -3, Z, e + 0.07, low + 0.42, 0.03, PLINTH, M.RENDER, 'bd');
    for (const x of [a + 0.58, e - 0.58]) { column(m, f, x, -0.68, 1, CAP, 0.42, TRIM, TRIM, 14); m.box(f, x - 0.4, 1, Z, x + 0.4, CAP, Z + 0.16, TRIM, M.RENDER, 'bd'); }
  }
  stair(m, f, x0 + 2.35, x1 - 2.35, -1.55, -low, '#cfc3a6', 0.34);
  yield;
  // Entablature, name, curved gable and the arms in it.
  m.box(f, x0, CAP, back, x1, CAP + 0.62, -0.1, TRIM, M.RENDER); m.box(f, x0 + 0.06, CAP + 0.62, back, x1 - 0.06, EAVE - 0.6, -0.16, CREAM, M.RENDER, 'td');
  signs.add(f, mid, CAP + 0.72, -0.13, 4.6, 0.62, 'COURT HOUSE', CREAM, '#6b5d42');
  for (const [q, l] of sides(f, x0 + 0.06, x1 - 0.06, back, -0.16)) dentils(m, q, 0, l, EAVE - 0.62, 0.26, 0.3, TRIM, 0.52);
  course(m, f, x0, x1, back, -0.1, EAVE - 0.36, EAVE - 0.16, 0.42, TRIM); course(m, f, x0, x1, back, -0.1, EAVE - 0.16, EAVE, 0.54, TRIM);
  segment(m, f, mid, EAVE, 8.7, 2.05, -1.2, -0.2, CREAM, TRIM, 0.56, 0.36, 14);
  plate(m, f, [[mid, EAVE + 0.3], [mid + 0.42, EAVE + 0.45], [mid + 0.5, EAVE + 1.2], [mid, EAVE + 1.35], [mid - 0.5, EAVE + 1.2], [mid - 0.42, EAVE + 0.45]], -0.2, -0.06, DEEP); m.blob(f.at(mid, EAVE + 1.45, -0.12), [0.26, 0.17, 0.14], TRIM, 3, 0.2, 7);
  for (const s of [-1, 1]) { m.blob(f.at(mid + s * 0.85, EAVE + 0.72, -0.14), [0.3, 0.45, 0.13], TRIM, 5, 0.3, 7); m.blob(f.at(mid + s * 1.5, EAVE + 0.45, -0.14), [0.42, 0.2, 0.1], TRIM, 7, 0.3, 7); }
  // The dome on its ring, copper gone green, with raised ribs and an urn at each corner of the roof.
  const [cx, , cz] = f.at(mid, 0, -4.5), Y = f.oy + EAVE, r = 3.15;
  turned(m, cx, cz, [[r + 0.42, Y], [r + 0.42, Y + 0.3], [r + 0.2, Y + 0.34], [r + 0.2, Y + 0.95], [r + 0.36, Y + 1], [r + 0.36, Y + 1.16], [r - 0.05, Y + 1.2]], 20, (_, j) => (j === 3 ? CREAM : TRIM), M.PLAIN);
  const bow = Array.from({ length: 8 }, (_, k): P2 => { const a = (k / 7) * 1.44; return [Math.cos(a) * r, Y + 1.18 + Math.sin(a) * 4.35]; });
  turned(m, cx, cz, bow, 20, (i, j) => mixHex(['#a3b396', '#aebb98', '#9db094', '#b3b792'][(i * 7 + j * 3) % 4], '#cdbb92', j < 2 ? 0.35 : 0.08));
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; for (let k = 0; k < 7; k++) { const P = ([q, y]: P2): V3 => [cx + Math.cos(a) * (q + 0.02), y + 0.02, cz + Math.sin(a) * (q + 0.02)]; m.rod(P(bow[k]), P(bow[k + 1]), 0.075, 0.07, '#8ea58c', 4); } }
  const T = Y + 1.18 + 4.31;
  turned(m, cx, cz, [[0.62, T - 0.12], [0.62, T + 0.1], [0.36, T + 0.18], [0.36, T + 0.85], [0.58, T + 0.92], [0.5, T + 1.05], [0.2, T + 1.4], [0.05, T + 1.62]], 10, (_, j) => (j === 3 ? '#76897a' : '#93a68d'));
  m.rod([cx, T + 1.5, cz], [cx, T + 2.5, cz], 0.04, 0.02, '#76897a', 5); m.blob([cx, T + 1.85, cz], [0.14, 0.14, 0.14], '#93a68d', 1, 0, 7);
  for (const [u, v] of [[x0 + 0.75, -1.5], [x1 - 0.75, -1.5], [x0 + 0.75, back + 0.7], [x1 - 0.75, back + 0.7]]) urn(m, f, u, EAVE, v, TRIM, 1.35);
}

// ── Behind: the court under its big roof, the police wing, the mail room ────
function rear(m: Mesher, f: Frame) {
  const slate: RoofSpec = { c: '#77787c', kind: M.SLATE, trim: TRIM, wall: CREAM, wallKind: M.RENDER, over: 0.35, side: 0.2 };
  const mass = (x0: number, x1: number, z0: number, z1: number, h: number, c = CREAM) => m.box(f, x0, -3, z0, x1, h, z1, c, M.RENDER, 'td');
  mass(3.6, 21, -14.2, BACK - 0.4, 9.2); mass(21, A1 + 0.2, -12.6, BACK - 0.4, 9.2);
  hip(m, shift(f, 4, 0, BACK - 0.6), 16.8, 7.4, 9.2, 0.42, { ...slate, over: 0.1 });
  m.box(f, 21, 9.2, -12.6, A1 + 0.2, 9.215, BACK - 0.4, '#d9cda6', M.RENDER, 'fbd');
  for (const [x, z] of [[8, -10], [17.5, -11], [24, -9.6], [30, -10.4]]) chimney(m, f, x, z, 9, 12, '#e6dab6', M.RENDER);
  m.box(f, 27.4, 9.2, -10.6, 30.8, 10.3, -8.4, '#b9bcb8', M.IRON, 'd');
  // The court itself
  mass(20.6, 34.6, -26.4, -12.6, 7.4); hip(m, shift(f, 20.6, 0, -12.8), 14, 13.6, 7.4, 0.5, { ...slate, c: '#7f7370' });
  // The police wing, running back from the dome beside the garden.
  const w0 = 34.2, w1 = 41.8, z0 = -22.2, z1 = -8.3, wing = sides(f, w0, w1, z0, z1), [west, l] = wing[1];
  mass(w0, w1, z0, z1, 8.4);
  hip(m, west, l, w1 - w0, 8.4, 0.52, slate);
  joints(m, west, 0, l, -0.4, 4, JOINT, 0.42); m.box(west, 0, 4.1, 0, l, 4.3, 0.1, TRIM, M.PLAIN, 'b'); m.box(west, 0, 8, 0, l, 8.3, 0.24, TRIM, M.PLAIN, 'b');
  for (const x of [1.9, 5.2, 8.5, 11.8]) { dressed(m, west, x, 5.2, 0.95, 1.7, DARK, TRIM, 'flat'); if (x > 8) dressed(m, west, x, 1.05, 0.95, 1.9, DARK, TRIM, 'flat'); }
  arched(m, west, 5.2, Math.max(-0.3, rise(west, 5.2)), 1.15, 2.9, 0.02, TRIM, { door: '#3d566b', edge: 0.18 }); dressed(m, west, 1.9, 1.05, 0.95, 1.9, DARK, TRIM, 'flat');
  chimney(m, f, 38, -15, 9, 12.2, '#e6dab6', M.RENDER);
  // The mail room and its yard
  mass(-0.4, 14, -23.8, -14.2, 5.6, '#e4dabc'); m.poly([f.at(-0.7, 5.6, -13.9), f.at(14.2, 5.6, -13.9), f.at(14.2, 6.6, -24), f.at(-0.7, 6.6, -24)], '#cfd5d4', M.IRON);
  m.poly([f.at(14, 5.6, -23.8), f.at(-0.4, 5.6, -23.8), f.at(-0.4, 6.6, -23.8), f.at(14, 6.6, -23.8)], '#e4dabc', M.RENDER);
  mass(14, 20.6, -21, -14.2, 6.6); hip(m, turn(shift(f, 14, 0, -14.2), 6.6), 6.8, 6.6, 6.6, 0.5, slate);
  const east = sides(f, -0.4, 14, -23.8, -14.2)[3][0], main = sides(f, 3.6, 21, -14.2, BACK - 0.4)[3][0];
  for (const x of [1.6, 4.8, 8]) sash(m, east, x, 1.3, 1, 1.9, 0, DARK, { panes: 2, sill: TRIM });
  for (const x of [2.2, 5.6]) { sash(m, main, x, 5.8, 0.95, 1.8, 0, DARK, { panes: 2, sill: TRIM }); }
}

/** What stands in front: the red post boxes, the old pillar box, lamps, seats, a police sign in the garden. */
function forecourt(b: Brush) {
  const { chunks, signs, discs } = b;
  const on = (x: number, z: number) => { const [px, pz] = at(x, z); return { m: chunks.at(px, pz), x: px, z: pz, y: ground(px, pz) }; };
  // Street posting boxes, back to the kerb.
  for (const [x, c] of [[3.6, '#c23a37'], [5, '#e3b93e'], [6.4, '#8f9a94']] as [number, string][]) {
    const q = on(x, 3.9), g = new Frame(q.x, q.y, q.z, flat.ux, flat.uz);
    q.m.box(g, -0.55, 0.12, -0.34, 0.55, 1.12, 0.34, c, M.PLAIN); for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI, e = ((k + 1) / 4) * Math.PI; q.m.poly([g.at(-0.55, 1.12 + Math.sin(a) * 0.2, Math.cos(a) * 0.34), g.at(0.55, 1.12 + Math.sin(a) * 0.2, Math.cos(a) * 0.34), g.at(0.55, 1.12 + Math.sin(e) * 0.2, Math.cos(e) * 0.34), g.at(-0.55, 1.12 + Math.sin(e) * 0.2, Math.cos(e) * 0.34)], mixHex(c, '#ffffff', 0.12)); }
    q.m.box(g, -0.3, 0.92, -0.37, 0.3, 1, -0.34, '#3a3a3e', M.PLAIN, 'f'); for (const e of [-0.45, 0.45]) q.m.box(g, e - 0.05, 0, -0.25, e + 0.05, 0.12, 0.25, '#55565a', M.PLAIN);
    discs.push([q.x, q.z, 0.5]);
  }
  const p = on(8.3, 4); // the pillar box: turned, with a domed cap
  turned(p.m, p.x, p.z, [[0.3, p.y], [0.3, p.y + 0.16], [0.24, p.y + 0.2], [0.24, p.y + 1.15], [0.31, p.y + 1.2], [0.31, p.y + 1.28], [0.18, p.y + 1.42], [0.01, p.y + 1.5]], 10, '#bb3b38'); discs.push([p.x, p.z, 0.32]);
  { // the post office's red sign on its mast
    const q = on(-1.4, -0.8), g = new Frame(q.x, q.y, q.z, flat.ux, flat.uz); q.m.rod([q.x, q.y, q.z], [q.x, q.y + 4.3, q.z], 0.05, 0.05, '#8f9294', 6);
    q.m.box(g, -0.62, 2.5, -0.05, 0.62, 4.3, 0.05, '#c8322f', M.PLAIN);
    for (const s of [1, -1]) for (const [r, d, c] of [[0.34, 0.06, '#f6efe4'], [0.2, 0.07, '#c8322f']] as [number, number, string][]) q.m.poly(Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return g.at(Math.cos(a) * r * s, 3.65 + Math.sin(a) * r, d * s); }), c);
    signs.add(g, 0, 2.62, 0.07, 1.1, 0.24, 'POST', '#c8322f', '#f6efe4'); signs.add(new Frame(q.x, q.y, q.z, -flat.ux, -flat.uz), 0, 2.62, 0.07, 1.1, 0.24, 'POST', '#c8322f', '#f6efe4');
  }
  { // the police's blue pillar in the garden
    const q = on(45.4, -0.5), g = new Frame(q.x, q.y, q.z, flat.ux, flat.uz);
    q.m.box(g, -0.14, 0, -0.09, 0.14, 3.1, 0.09, '#2f4d8f', M.PLAIN); q.m.box(g, -0.14, 2.1, -0.1, 0.72, 3.45, 0.1, '#2f4d8f', M.PLAIN);
    for (const s of [1, -1]) { const k = s > 0 ? g : new Frame(q.x, q.y, q.z, -flat.ux, -flat.uz), o = s > 0 ? 0 : -0.58; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) q.m.box(k, o - 0.02 + i * 0.1, 3 + j * 0.1, 0.1, o + 0.08 + i * 0.1, 3.1 + j * 0.1, 0.11, '#eef0f2', M.PLAIN, 'btdlr'); signs.add(k, o + 0.29, 2.6, 0.12, 0.76, 0.24, 'Police', '#2f4d8f', '#f4f5f6'); }
    discs.push([q.x, q.z, 0.25]);
  }
  for (const [x, z] of [[36.4, 1.5], [39.8, 1.5]]) { const q = on(x, z); bench(q.m, q.x, q.z, Math.atan2(flat.ux, -flat.uz), 1.7, '#9c5f48', '#4a4d50', false); discs.push([q.x, q.z, 0.6]); }
  for (const [x, z] of [[22.6, -1], [27.5, -0.9]]) { const q = on(x, z); bench(q.m, q.x, q.z, Math.atan2(flat.ux, -flat.uz), 1.8, '#6f8f62', '#4a5a4c'); discs.push([q.x, q.z, 0.7]); }
  // Cordylines and agaves between the tower and the corner, and shade plants under the garden's trees.
  const red = ['#8a4b55', '#a5606a', '#6f8a52'], pale = ['#a7b98f', '#93ab62', '#b7c4a0'];
  for (const [x, z, k] of [[-0.6, -1.3, 0], [0.5, -0.8, 1], [1.2, -2, 0], [0, -2.4, 1], [43.6, -1.6, 1], [44.4, -3.4, 0], [46.8, -2.4, 1], [48.4, -1.2, 1], [50, -3.4, 0], [47.6, -5, 1], [44, -6, 1], [51.6, -1.6, 1]]) { const [px, pz] = at(x, z); spill(b, px, pz, 0.45, [0.55, 0.55, 0.55], k ? pale : red, 18, 0.42); }
}

/** Where a mass of the rear stands, as a house front: from x0 to x1 facing the street, z back from the lot line. */
const row = (x0: number, x1: number, z: number): [number, number, number, number] => [...at(x0, z), ...at(x1, z)];
const plain: Pick<House, 'wall' | 'wc' | 'trim' | 'plain' | 'rk'> = { wall: 'render', wc: '#e6dbb9', trim: '#f4ecd4', plain: true, rk: 'slate' };

export const CIVIC: Part = {
  houses: [
    { ...plain, f: row(17.4, 38, -26.6), d: 6, s: 2, eave: 5.6, roof: 'gable', rc: '#77787c' },
    { ...plain, f: row(23.8, 33.4, -36), d: 10, s: 1, roof: 'hip', rc: '#6f7276' },
    { ...plain, f: row(13.6, 20.2, -33.4), d: 11, s: 1, roof: 'gableF', rc: '#7f7370' },
  ],
  *build(b) {
    const y = ground(...at(20, FRONT)) + 0.66, f = Frame.wall(...LINE, y), m = b.chunks.at(...at(2, -5));
    tower(m, f); yield;
    porch(b, f); yield;
    yield* arcade(b, f);
    yield* dome(b, f); yield;
    rear(b.chunks.at(...at(25, -16)), f); yield;
    forecourt(b);
    const box = (x0: number, x1: number, z0: number, z1: number, top: number) => b.solids.push({ p: [at(x0, z1), at(x1, z1), at(x1, z0), at(x0, z0)], top: y + top });
    box(-0.5, 3.65, -7.4, -3.3, 24); box(1.8, 8, FRONT, -1.9, 6); box(3.6, A1, -14.2, FRONT, 9); box(A1, 42.1, -8.3, 0, 11.5); box(34.2, 41.8, -22.2, -8.3, 9.5); box(20.6, 34.6, -26.4, -14.2, 8); box(-0.4, 20.6, -23.8, -14.2, 6);
    const sx = A0 + BAY * 2.5; box(sx - 1.4, sx + 1.4, FRONT, -1.6, 0.8); box(A0 + BAY / 2 - 0.8, A0 + BAY / 2 + 0.8, FRONT, -0.4, 0.9);
  },
  marks: [
    { x: at(6, 0)[0], z: at(6, 0)[1], at: 'Balmain Post Office' }, { x: at(16, 0)[0], z: at(16, 0)[1], at: 'Balmain Post Office' },
    { x: at(27, 0)[0], z: at(27, 0)[1], at: 'Balmain Court House' }, { x: at(38, 1)[0], z: at(38, 1)[1], at: 'Balmain Court House' }, { x: at(46, 0)[0], z: at(46, 0)[1], at: 'Balmain Police Station' },
  ],
};
