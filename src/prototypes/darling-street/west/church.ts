import { arched, door, gable, glass, lean, plate, sash, shopfront, turn, voussoirs, type RoofSpec } from '../kit';
import { ground } from '../land';
import { Frame, mixHex, hex, type Mesher, type V3 } from '../mesher';
import { bench, chair, cafeTable } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import type { Block } from '../town';

const STONE = '#a89d8a', DARK = '#8a857d', DRESSED = '#cfc4ad', SLATE = '#9c9d9f', IRONWORK = '#35373a';

// ── Gothic pieces ───────────────────────────────────────────────────────────
/** The outline of a pointed arch, `e` metres outside an opening `w` by `h`: struck from the opposite springing points. */
function pointed(x: number, y: number, w: number, h: number, e = 0): P2[] {
  const r = w / 2, s = y + h - w * 0.866, R = w + e, t = Math.acos(r / R), out: P2[] = [[x + r + e, y]];
  for (let i = 0; i <= 5; i++) out.push([x - r + Math.cos((t * i) / 5) * R, s + Math.sin((t * i) / 5) * R]);
  for (let i = 4; i >= 0; i--) out.push([x + r - Math.cos((t * i) / 5) * R, s + Math.sin((t * i) / 5) * R]);
  return [...out, [x - r - e, y]];
}
let pane = 3;
interface Lancet { trim?: string; hood?: boolean; fill?: string; lights?: 1 | 2 }
function lancet(m: Mesher, f: Frame, x: number, y: number, w: number, h: number, o: Lancet = {}) {
  const trim = o.trim ?? DRESSED, hole = pointed(x, y, w, h), id = (pane = (pane + 13) % 59) + 1;
  plate(m, f, pointed(x, y, w, h, 0.14), 0, 0.05, trim, M.RENDER);
  if (o.fill) m.poly(hole.map(([a, b]) => f.at(a, b, 0.07)), o.fill);
  else m.poly(hole.map(([a, b]) => f.at(a, b, 0.07)), '#7d8c94', M.GLASS, hole.flatMap(([a, b]) => [id + 0.02 + (0.96 * (a - x + w / 2)) / w, (b - y) / h]));
  if (!o.fill && !o.lights) { // a mullion that forks to meet the arch
    const s = y + h - w * 0.866, k = pointed(x, y, w, h);
    m.rod(f.at(x, y, 0.09), f.at(x, s, 0.09), 0.03, 0.03, trim, 4);
    for (const q of [k[3], k[9]]) m.rod(f.at(x, s, 0.09), f.at(q[0], q[1], 0.09), 0.03, 0.03, trim, 4);
  }
  if (o.hood !== false) {
    const P = pointed(x, y, w, h, 0.24).slice(1, -1);
    for (let i = 0; i < P.length - 1; i++) m.rod(f.at(...P[i], 0.08), f.at(...P[i + 1], 0.08), 0.055, 0.055, mixHex(trim, '#6a5c4a', 0.35), 4);
  }
  if (o.lights === 2) { // two lights and a quatrefoil over them
    for (const s of [-1, 1]) plate(m, f, pointed(x + s * w * 0.25, y, w * 0.38, h * 0.62, 0.035), 0.08, 0.1, trim);
    for (const s of [-1, 1]) m.poly(pointed(x + s * w * 0.25, y, w * 0.38, h * 0.62).map(([a, b]) => f.at(a, b, 0.11)), '#5f6b74');
    for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) m.poly(Array.from({ length: 8 }, (_, i): V3 => f.at(x + (a * 0.55 + Math.cos(i * 0.785)) * w * 0.12, y + h * 0.77 + (b * 0.55 + Math.sin(i * 0.785)) * w * 0.12, 0.1)), trim);
  }
  m.box(f, x - w / 2 - 0.2, y - 0.14, 0, x + w / 2 + 0.2, y, 0.16, trim, M.PLAIN, 'b');
}
/** A sloping stone shoulder that carries a buttress back into the wall. */
function weathering(m: Mesher, f: Frame, x0: number, x1: number, y: number, z0: number, z1: number, rise: number, c: string) {
  m.poly([f.at(x0, y, z1), f.at(x1, y, z1), f.at(x1, y + rise, z0), f.at(x0, y + rise, z0)], c, M.STONE);
  m.poly([f.at(x1, y, z1), f.at(x1, y, z0), f.at(x1, y + rise, z0)], c, M.STONE);
  m.poly([f.at(x0, y, z0), f.at(x0, y, z1), f.at(x0, y + rise, z0)], c, M.STONE);
}
function buttress(m: Mesher, f: Frame, x: number, lo: number, h: number) {
  const a = x - 0.28, b = x + 0.28, c = mixHex(STONE, '#6f6455', 0.18), top = mixHex(DRESSED, '#7d7264', 0.3);
  m.box(f, a, lo, 0, b, h * 0.42, 0.72, c, M.STONE, 'bdt'); weathering(m, f, a, b, h * 0.42, 0.42, 0.72, 0.32, top);
  m.box(f, a, h * 0.42, 0, b, h * 0.78, 0.42, c, M.STONE, 'bdt'); weathering(m, f, a, b, h * 0.78, 0, 0.42, 0.5, top);
}
/** A gablet with no cheeks: a triangle standing on the slope with its little roof running back into it. */
function gablet(m: Mesher, f: Frame, x: number, y: number, w: number, h: number, eave: number, pitch: number, tracery: boolean) {
  const at = (q: number): number => -(q - eave) / pitch, z = at(y) + 0.05, H = w / 2, back = f.at(x, y + h, at(y + h));
  const A = f.at(x - H, y, z), B = f.at(x + H, y, z), T = f.at(x, y + h, z);
  m.poly([A, B, T], tracery ? '#cbbda3' : '#3f3c3c', M.RENDER);
  m.poly([A, T, back], SLATE, M.SLATE);
  m.poly([B, back, T], SLATE, M.SLATE);
  for (const p of [A, B]) m.rod(p, T, 0.08, 0.08, tracery ? '#d8ccb4' : DARK, 5);
  m.rod(A, B, 0.07, 0.07, DARK, 5);
  if (tracery) for (const [a, b, r] of [[0, 0.56, 0.24], [-0.3, 0.24, 0.25], [0.3, 0.24, 0.25]]) for (const [u, v] of [[0, 1], [0.87, -0.5], [-0.87, -0.5]])
    m.poly(Array.from({ length: 8 }, (_, i): V3 => f.at(x + a * w * 0.62 + (u * 0.55 + Math.cos(i * 0.785) * 0.62) * r, y + b * h + (v * 0.55 + Math.sin(i * 0.785) * 0.62) * r, z + 0.03)), '#4d4b4c');
}
/** Eight sides between two heights, about the middle of `f`; r is out to the flats. */
function eight(m: Mesher, f: Frame, y0: number, r0: number, y1: number, r1: number, c: string, kind: number = M.STONE) {
  const p = (r: number, y: number, k: number): V3 => { const a = (k - 0.5) * 0.7854, R = r / 0.9239; return f.at(Math.sin(a) * R, y, Math.cos(a) * R); };
  for (let k = 0; k < 8; k++) m.poly([p(r0, y0, k), p(r0, y0, k + 1), p(r1, y1, k + 1), p(r1, y1, k)], c, kind);
}

// ── St Andrew’s ─────────────────────────────────────────────────────────────
/** The nave lies along the street with its tower at the Curtis Road end; `N` is its south wall, west to east. */
const NAVE: [number, number, number, number] = [-240.5, -62.5, -215.84, -51.27], LONG = 27.1, WIDE = 12.1, EAVE = 4, PITCH = 1.22;
function church({ chunks, solids }: Brush) {
  const [ax, az, bx, bz] = NAVE, g = [[ax, az], [bx, bz], [-235, -57.6], [-212, -52]].map(([x, z]) => ground(x, z)), base = Math.max(...g) + 0.12, lo = Math.min(...g) - base - 0.6;
  const f = Frame.wall(ax, az, bx, bz, base), n0 = f.at(LONG, 0, -WIDE), n = new Frame(n0[0], n0[1], n0[2], -f.ux, -f.uz);
  const m = chunks.at(-228, -62), roof: RoofSpec = { c: SLATE, kind: M.SLATE, trim: '#a69c8a', wall: STONE, wallKind: M.STONE, over: 0.32, side: 0.1 };
  const plan = (x0: number, x1: number, z0: number, z1: number): P2[] => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(([x, z]) => { const p = f.at(x, 0, z); return [p[0], p[2]]; });

  // Nave and lower chancel
  m.box(f, 0, lo, -WIDE, LONG, EAVE, 0, STONE, M.STONE, 'td');
  m.box(f, -0.12, lo, -WIDE - 0.12, LONG + 0.12, 0.45, 0.12, mixHex(STONE, '#5f5648', 0.3), M.STONE, 'd');
  gable(m, f, LONG, WIDE, EAVE, PITCH, roof);
  const c0 = f.at(-5.7, 0, -1), c = new Frame(c0[0], c0[1], c0[2], f.ux, f.uz);
  m.box(c, 0, lo, -10.1, 5.8, 3.6, 0, STONE, M.STONE, 'tdr');
  gable(m, c, 5.7, 10.1, 3.6, PITCH, roof);
  for (const w of [f, n]) {
    const south = w === f;
    for (let k = 0; k <= 8; k++) buttress(m, w, 0.3 + (k * (LONG - 0.6)) / 8, lo, EAVE);
    for (let k = 0; k < 8; k++) if (!south || k !== 1) lancet(m, w, 0.3 + ((k + 0.5) * (LONG - 0.6)) / 8, 1.05, 0.82, 2.3);
    for (const x of south ? [6.3, 20] : [LONG - 6.3, LONG - 19.7]) gablet(m, w, x, EAVE + 0.3, 3, 2.35, EAVE, PITCH, true);
    for (const x of south ? [9.8, 16.3] : [LONG - 9.8, LONG - 16.3]) gablet(m, w, x, 8.75, 1.45, 1.6, EAVE, PITCH, false);
  }
  // The gable ends, with a pale coping up each slope and a cross on the western one
  const east = turn(f, LONG), west = new Frame(...c.at(0, 0, -10.1), -f.uz, f.ux), top = EAVE + (PITCH * WIDE) / 2;
  for (const x of [1.7, WIDE - 1.7]) lancet(m, east, x, 1.2, 0.8, 2.4);
  for (const x of [3.3, 5.05, 6.8]) lancet(m, west, x, 1.5, 0.85, x === 5.05 ? 3.6 : 2.9);
  for (const s of [0, 1]) m.rod(f.at(LONG + 0.05, EAVE - 0.3, s ? 0.35 : -WIDE - 0.35), f.at(LONG + 0.05, top + 0.12, -WIDE / 2), 0.16, 0.16, DRESSED, 5);
  const x0 = c.at(0, 3.6 + PITCH * 5.05, -5.05); m.rod(x0, [x0[0], x0[1] + 1, x0[2]], 0.06, 0.05, DARK, 5); m.rod(c.at(0, 10.4, -5.35), c.at(0, 10.4, -4.75), 0.05, 0.05, DARK, 5);
  // South porch
  const p0 = f.at(5.05, 0, 1.55), p = new Frame(p0[0], p0[1], p0[2], f.ux, f.uz);
  m.box(p, 0, lo, -1.55, 3.2, 2.5, 0, STONE, M.STONE, 'tdb');
  gable(m, turn(p, 3.2), 1.9, 3.2, 2.5, 1.05, { ...roof, over: 0.2 });
  lancet(m, p, 1.6, 0, 1.45, 2.75, { fill: '#5b4334' });
  for (const s of [-0.36, 0.36]) m.box(p, 1.6 + s - 0.02, 0, 0.06, 1.6 + s + 0.02, 1.9, 0.09, '#3f2f26', M.PLAIN, 'btd');
  m.box(p, 0.5, lo, 0, 2.7, 0.02, 0.6, DRESSED, M.RENDER, 'bd');

  // The tower: square, weathered darker than the nave, tied with iron crosses
  const S = 2.3, o = f.at(LONG + 0.55, 0, -5.95), t = new Frame(o[0], o[1], o[2], f.ux, f.uz), tm = chunks.at(o[0], o[2]);
  const face = (k: number) => { let u = f.ux, v = f.uz; for (let i = 0; i < k; i++) [u, v] = [v, -u]; return new Frame(o[0] - u * S - v * S, o[1], o[2] - v * S + u * S, u, v); };
  tm.box(t, -S, lo, -S, S, 9.6, S, DARK, M.STONE, 'td');
  tm.box(t, -S - 0.16, lo, -S - 0.16, S + 0.16, 0.7, S + 0.16, mixHex(DARK, '#4f473c', 0.3), M.STONE, 'd');
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const [q, h] of [[0.32, 5.2], [0.18, 8.6]]) {
    const x = a * (S - 0.3 + q / 2), z = b * (S - 0.3 + q / 2), e = 0.3 + q / 2;
    tm.box(t, x - e, lo, z - e, x + e, h, z + e, mixHex(DARK, '#6b6153', 0.2), M.STONE, 'd');
  }
  for (const [y0, y1, e] of [[5.5, 5.68, 0.1], [9.45, 9.62, 0.24], [9.62, 9.8, 0.34]]) tm.box(t, -S - e, y0, -S - e, S + e, y1, S + e, mixHex(DRESSED, DARK, 0.4), M.STONE);
  const cross = (w: Frame, x: number, y: number, r = 0.3) => { for (const s of [-1, 1]) tm.rod(w.at(x - r, y - s * r, 0.06), w.at(x + r, y + s * r, 0.06), 0.05, 0.05, IRONWORK, 4); };
  const [sf, ef, nf] = [face(0), face(1), face(2)];
  lancet(tm, sf, 1.75, 3.6, 0.55, 1.6); lancet(tm, nf, 2.3, 3.6, 0.55, 1.6);
  cross(sf, 1, 8.3); cross(sf, 2.6, 5.9); tm.rod(sf.at(3, 6.4, 0.06), sf.at(3, 9.1, 0.06), 0.045, 0.045, IRONWORK, 4);
  for (const y of [7.1, 8.3]) tm.rod(sf.at(2.75, y, 0.06), sf.at(3.25, y, 0.06), 0.045, 0.045, IRONWORK, 4);
  lancet(tm, ef, 2.3, 5.95, 1.6, 3.1, { lights: 2 }); lancet(tm, ef, 2.3, 3.35, 0.6, 1.7); cross(ef, 0.95, 5); cross(ef, 3.65, 5); cross(nf, 1.1, 8.3);
  const sill = ground(...(([x, , z]) => [x, z] as const)(ef.at(2.3, 0, 0.8))) - base + 0.18; // the yard falls away towards Curtis Road
  lancet(tm, new Frame(...ef.at(0, 0, 0.17), ef.ux, ef.uz), 2.3, sill, 1.2, 2.55, { fill: '#5b4334' }); tm.box(ef, 1.3, lo - 1, 0, 3.3, sill, 0.7, DRESSED, M.RENDER, 'bd');
  // The broach, square below and eight-sided above
  const R = 1.68, y0 = 9.8, y1 = 12.3, q = R * 0.4142, E = S + 0.1, stone = mixHex(DARK, '#77716a', 0.35);
  let u = 1, v = 0;
  for (let k = 0; k < 4; k++) {
    const at = (x: number, y: number, z: number) => t.at(x * u + z * v, y, -x * v + z * u);
    tm.poly([at(-E, y0, E), at(E, y0, E), at(q, y1, R), at(-q, y1, R)], stone, M.STONE);
    tm.poly([at(E, y0, E), at(R, y1, q), at(q, y1, R)], stone, M.STONE);
    [u, v] = [-v, u];
  }
  eight(tm, t, y1, R, 13.1, R, stone); eight(tm, t, 13.1, R + 0.16, 13.3, R + 0.16, DRESSED); eight(tm, t, 13.3, R + 0.16, 13.42, 1.5, DRESSED, M.PLAIN);
  // The spire above here has gone; its stump is capped off flat.
  eight(tm, t, 13.42, 1.5, 13.6, 1.42, mixHex(STONE, DRESSED, 0.3)); eight(tm, t, 13.6, 1.42, 13.72, 0.02, '#a7aaa6', M.PLAIN);

  for (const [k, h] of [[plan(-0.4, LONG, -WIDE - 0.4, 0.5), EAVE], [plan(-5.7, 0, -11.1, -1), 3.6], [plan(5, 8.3, 0, 1.6), 2.5], [plan(LONG - 1.9, LONG + 3.1, -8.5, -3.4), 9.6]] as [P2[], number][]) solids.push({ p: k, top: base + h });
}

// ── The churchyard ──────────────────────────────────────────────────────────
const YARD: P2[] = [
  [-251.4, -57.5], [-244.2, -54.2], [-233, -49.3], [-226.6, -46.6], [-220.5, -43.9], [-215.8, -41.9], [-206.8, -37.8], [-200.4, -34.7], [-196.4, -31.9], [-192.3, -30.9], [-189.4, -31.6],
  [-187.4, -36], [-187.9, -40.8], [-202.5, -60.9], [-212, -74.4], [-223.9, -90], [-229, -97], [-242.4, -92], [-245.9, -87.8], [-247, -74],
];
/** The low wall round the garden in front of the tower. */
const ROUND: P2[] = [[-215.7, -42.1], [-214.1, -45.2], [-212.5, -47], [-210.3, -48.3], [-208, -48.4], [-206.4, -47], [-205.3, -44.5], [-205, -42.3], [-205.7, -40], [-206.7, -38]];
const FRANGIPANI: [number, number, number][] = [[-212.8, -42.6, 2.9], [-208, -40.2, 3.1], [-204, -55.4, 2.2]];
const PIERS: P2[] = [[-190.5, -31.3], [-188.3, -33.4], [-244.4, -54.3], [-241.8, -53.15], [-211.2, -73.2], [-213, -75.6]];

function yard(b: Brush) {
  const { chunks, leaves, signs, rand, segs, solids } = b;
  for (const [x, z] of PIERS) {
    const m = chunks.at(x, z), f = new Frame(x, ground(x, z), z, 0.911, 0.413);
    m.box(f, -0.24, -0.3, -0.24, 0.24, 1.55, 0.24, '#cfc0a2', M.STONE, 'd'); m.box(f, -0.31, 1.55, -0.31, 0.31, 1.68, 0.31, '#ded1b6', M.STONE);
    for (const [ux, uz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) m.poly([f.at(ux * 0.31 + uz * 0.31, 1.68, uz * 0.31 - ux * 0.31), f.at(ux * 0.31 - uz * 0.31, 1.68, uz * 0.31 + ux * 0.31), f.at(0, 1.92, 0)].reverse() as V3[], '#ded1b6', M.STONE);
    solids.push({ p: [[x - 0.25, z - 0.25], [x + 0.25, z - 0.25], [x + 0.25, z + 0.25], [x - 0.25, z + 0.25]], top: f.oy + 1.7 });
  }
  // Frangipanis: grey candelabra of forked limbs, leafy only at the tips
  for (const [x, z, h] of FRANGIPANI) {
    const m = chunks.at(x, z), y = ground(x, z), bark = '#b5ac9e', grow = (p: V3, a: number, l: number, d: number, r: number) => {
      const s = d === 3 ? 0.15 : 0.46, e: V3 = [p[0] + Math.cos(a) * l * s, p[1] + l * (d === 3 ? 1 : 0.72), p[2] + Math.sin(a) * l * s];
      m.rod(p, e, r, r * 0.72, bark, 5, M.RENDER);
      if (!d) { if (rand() < 0.8) leaves.clump(e, [0.3, 0.2, 0.3], 6, 0.34, ['#a9bd62', '#8ea854', '#c4cc7e'].map(hex), rand, 0.25); return; }
      for (let i = 0; i < (d === 3 ? 4 : 2); i++) grow(e, a + (d === 3 ? i * 1.57 + rand() * 0.6 : (i - 0.5) * 1.7 + rand() * 0.4), l * 0.8, d - 1, r * 0.72);
    };
    grow([x, y - 0.1, z], rand() * 6, h * 0.33, 3, 0.11);
    b.discs.push([x, z, 0.2]);
  }
  // Agaves and lilies between the stones of the round garden
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4, r = Math.sqrt((i + 0.5) / 22) * 4.1, x = -210.3 + Math.cos(a) * r, z = -43.4 + Math.sin(a) * r * 0.95, k = i % 5;
    if (z > -39.4 - (x + 210.3) * -0.45 - 0.4) continue;
    if (k === 4) chunks.at(x, z).blob([x, ground(x, z) + 0.08, z], [0.3, 0.2, 0.24], '#bcae95', i, 0.4, 6);
    else leaves.clump([x, ground(x, z) + 0.26, z], [0.3, 0.32, 0.3], 9, 0.42, (k === 3 ? ['#b0685e', '#c98a6c'] : k ? ['#93ab62', '#b3bd72'] : ['#7f9c5c', '#a7b67c']).map(hex), rand, 0.4);
  }
  for (const [x, z, a] of [[-205.6, -47.6, -0.7], [-204.3, -44.3, -0.2], [-204.2, -41.6, 0.25]]) { bench(chunks.at(x, z), x, z, a, 1.5, '#cdbfa3', '#8b8478', false); segs.push([x + Math.sin(a) * 0.7, z - Math.cos(a) * 0.7, x - Math.sin(a) * 0.7, z + Math.cos(a) * 0.7]); }
  // The big blank board on posts behind the fence, and the church’s own beside the path
  const board = (ax: number, az: number, bx: number, bz: number, y: number, h: number, strip: boolean) => {
    const g = Math.max(ground(ax, az), ground(bx, bz)), f = Frame.wall(ax, az, bx, bz, g), w = Math.hypot(bx - ax, bz - az), m = chunks.at(ax, az);
    for (const x of strip ? [0.15, w / 2, w - 0.15] : [0.08, w - 0.08]) m.rod(f.at(x, -0.5, -0.06), f.at(x, y + h, -0.06), 0.06, 0.06, '#3a3c3f', 6);
    m.box(f, 0, y, -0.02, w, y + h, 0.04, '#eeebe2');
    if (strip) for (const [p, q] of [[y + h * 0.72, y + h * 0.75], [y, y + 0.04], [y + h - 0.04, y + h]]) m.box(f, 0, p, 0.03, w, q, 0.06, '#a9adb0', M.PLAIN, 'b');
    return [f, w] as const;
  };
  board(-202.5, -37.3, -198.5, -35.4, 2.05, 1.25, true);
  const [bf, bw] = board(-227, -47.6, -225, -46.7, 1.15, 1.35, false);
  signs.add(bf, bw / 2, 1.85, 0.05, bw - 0.2, 0.34, 'St Andrew’s Church', '#eeebe2', '#3f5a4c');
}

// ── 225–239 Darling Street ──────────────────────────────────────────────────
/** A spot in the shops’ row: `s` metres along the fronts from McDonald Street, `t` metres back down the skewed lots. */
const row = (s: number, t: number): P2 => [-289.13 + s * 0.911 + t * 0.511, -75.51 + s * 0.413 - t * 0.86];
const lot = (s0: number, s1: number, t0: number, t1: number): P2[] => [row(s0, t0), row(s0, t1), row(s1, t1), row(s1, t0)];
const west = (x: number, z: number, t: number): P2 => [x + t * 0.516, z - t * 0.857];
const FLAT = '#b9bdbc';
const shop = (s0: number, s1: number, t1: number, h: number, wc: string, rc: string, trim: string, no: string, c?: string): Block =>
  ({ at: `${no} Darling Street`, p: lot(s0, s1, 0, t1), h, storeys: h > 5 ? 2 : 1, gf: h > 5 ? 3.5 : undefined, wall: 'render', wc, rc, trim, shopEdges: [3], fronts: { 3: c ? [[0, 1, c]] : [] } });
const GIGI: Block = { ...shop(1.3, 6.8, 11.5, 6.9, '#8b9cba', FLAT, '#56606f', '239'), shopEdges: [3, 0], fronts: { 3: [], 0: [] } };
const S237 = shop(6.8, 12.4, 22, 6.2, '#d6d0c2', '#e8e7e1', '#8d8a84', '237', '#4a4038');
const PHAMOUS = shop(12.4, 17.9, 25, 5.9, '#6b6a6b', '#9fb0b6', '#3d3c3e', '235');
const S233 = shop(17.9, 22.6, 17, 6, '#ddd3bf', '#a3b3b8', '#efe8d8', '233', '#2f2e30');
const PILASTERS = shop(22.6, 26.8, 17, 6.7, '#cfa68f', '#a3b3b8', '#efe8d8', '231');
const S229 = shop(26.8, 31.4, 17, 6.1, '#e2d8c4', FLAT, '#efe8d8', '229', '#39434a');
const S225: Block = { at: '225–227 Darling Street', p: [[-260, -62], [-254, -72], [-247.2, -68.1], [-252.2, -57.7]], h: 5, storeys: 1, wall: 'render', wc: '#4a4b50', rc: '#eceae4', trim: '#5d5e63', shopEdges: [3, 2], fronts: { 3: [[0, 0.5, '#2f3033'], [0.5, 1, '#2f3033']], 2: [] } };
const S241: Block = { at: '241 Darling Street', p: [[-308.4, -78.9], west(-308.4, -78.9, 32), [-284.4, -104.4], [-301.1, -76.9]], h: 6.5, storeys: 1, wall: 'render', wc: '#8a929d', rc: '#c6c8c3', trim: '#93b58c', shopEdges: [3, 2], fronts: { 3: [], 2: [] } };
const plainShop = (ax: number, az: number, bx: number, bz: number, t: number, h: number, wc: string, rc: string, c: string, no: string): Block =>
  ({ at: `${no} Darling Street`, p: [[ax, az], west(ax, az, t), west(bx, bz, t), [bx, bz]], h, storeys: 2, gf: 3.5, wall: 'render', wc, rc, trim: '#efe8d8', shopEdges: [3], fronts: { 3: [[0, 1, c]] } });
const FURTHER: [Block, string, string?][] = [
  [plainShop(-315.8, -80.3, -308.8, -78.6, 25, 6.6, '#cbbfae', '#a87567', '#3c3a3a', '243'), '#5b5a5a'],
  [plainShop(-323.3, -82, -315.8, -80.3, 27, 6.9, '#8f8c88', '#b9bdbc', '#2f3230', '245'), '#3c3f3e', 'Hill of Content Bookshop'],
  [plainShop(-330, -83.6, -323.3, -82, 27, 7, '#e6c86a', '#8798a6', '#33363a', '247'), '#efe6cf'],
  [plainShop(-337.4, -85.6, -330, -83.6, 25, 6.7, '#d9d3c6', '#8d9296', '#4a4543', '249'), '#efe6cf'],
];
/** The frame a block’s own shopfront is drawn in, so that what is added by hand sits level with it. */
const front = (b: Block, e = 3) => {
  const [K, L] = [b.p[3], b.p[0]], [B, A] = [b.p[e], b.p[(e + 1) % 4]];
  return [Frame.wall(A[0], A[1], B[0], B[1], (ground(...K) + ground(...L)) / 2 + 0.06), Math.hypot(B[0] - A[0], B[1] - A[1])] as const;
};

/** A flat awning hung off the front on rods, with a deep fascia. */
function canopy({ chunks, signs }: Brush, b: Block, d: number, c: string, name?: string, fg = '#f3eee0', x0 = 0) {
  const [f, w] = front(b), m = chunks.at(f.ox, f.oz);
  m.box(f, x0, 3.12, 0, w, 3.24, d, mixHex(c, '#ffffff', 0.35), M.RENDER); m.box(f, x0, 3, d - 0.05, w, 3.46, d + 0.05, c);
  for (const x of [x0, w]) m.box(f, x - 0.04, 3, 0, x + 0.04, 3.4, d, c);
  for (const x of [x0 + 0.5, w - 0.5]) m.rod(f.at(x, 3.4, d - 0.2), f.at(x, 4.5, 0.02), 0.02, 0.02, '#8d8a86', 4);
  if (name) signs.add(f, (x0 + w) / 2, 3.05, d + 0.06, Math.min(w - 0.4, 4.6), 0.36, name, c, fg);
}

function shops(b: Brush) {
  const { chunks } = b;
  { // Gigi’s: black brick and red joinery on the corner, blue down McDonald Street
    const [f, w] = front(GIGI), m = chunks.at(f.ox, f.oz), red = '#a5403b', black = '#3b3839';
    m.box(f, 0, -0.6, 0, w, 3.3, 0.1, black, M.BRICK, 'bd'); m.box(f, 0, 3.3, 0, w, 6.6, 0.05, '#d5d6d2', M.RENDER, 'bd');
    for (const x of [1.5, w - 1.5]) sash(m, f, x, 4.35, 1.1, 1.5, 0.05, '#efece4', { panes: 2 });
    m.box(f, 0.35, 0, 0.1, 2.05, 2.75, 0.17, red, M.PLAIN, 'bd');
    for (const s of [0, 1]) { glass(m, f, 0.47 + s * 0.79, 0.28, 1.14 + s * 0.79, 2.1, 0.19, M.SHOP); glass(m, f, 0.47 + s * 0.79, 2.2, 1.14 + s * 0.79, 2.66, 0.19); }
    m.box(f, 2.4, 0.82, 0.1, w - 0.3, 2.75, 0.17, red, M.PLAIN, 'b');
    const n = 5, bw = (w - 2.9) / n;
    for (let i = 0; i < n; i++) glass(m, f, 2.5 + i * bw + 0.04, 0.92, 2.5 + (i + 1) * bw - 0.04, 2.66, 0.19, M.SHOP);
    m.box(f, 2.3, 0.7, 0.1, w - 0.2, 0.82, 0.26, '#5a5253', M.PLAIN, 'b');
    canopy(b, GIGI, 2.2, '#3f3c3d', 'Gigi’s');
    // The lower, paler blue rooms behind, with a red door
    const [A, B] = [row(1.3, 11.5), row(1.3, 17.6)], r = Frame.wall(B[0], B[1], A[0], A[1], Math.max(ground(...A), ground(...B)) + 0.08), q = chunks.at(B[0], B[1]);
    door(q, r, 3.3, 0, 0, red, '#e9edf0'); sash(q, r, 1.3, 0.85, 0.95, 1.4, 0, '#e9edf0'); sash(q, r, 5, 0.85, 0.9, 1.4, 0, '#e9edf0');
  }
  canopy(b, S237, 2.2, '#8b857b');
  { // Phamous Kitchen: a long black front with a low sill
    const [f, w] = front(PHAMOUS), m = chunks.at(f.ox, f.oz), black = '#2c2b2d';
    m.box(f, 0, -0.5, 0, w, 3.2, 0.08, black, M.RENDER, 'bd');
    for (let i = 0; i < 4; i++) glass(m, f, 0.3 + (i * (w - 1.9)) / 4, 0.62, 0.22 + ((i + 1) * (w - 1.9)) / 4, 2.65, 0.1, M.SHOP);
    m.box(f, 0.2, 0.5, 0.08, w - 1.6, 0.6, 0.24, '#57504a', M.PLAIN, 'b');
    m.box(f, w - 1.35, 0, 0.08, w - 0.35, 2.65, 0.12, '#4d4038', M.PLAIN, 'bd'); glass(m, f, w - 1.22, 0.4, w - 0.48, 2.5, 0.14, M.SHOP);
    canopy(b, PHAMOUS, 2.3, black, 'Phamous Kitchen');
  }
  canopy(b, S233, 2.2, '#38373a');
  { // White pilasters, black doors with a round white badge on each, and a cream blind rolled up over them
    const [f, w] = front(PILASTERS), m = chunks.at(f.ox, f.oz), white = '#ece9df', n = 3, bw = w / n;
    for (let i = 0; i <= n; i++) m.box(f, Math.max(0, i * bw - 0.2), -0.4, 0, Math.min(w, i * bw + 0.2), 3.15, 0.2, white, M.RENDER, 'bd');
    for (let i = 0; i < n; i++) {
      m.box(f, i * bw + 0.2, -0.2, 0, (i + 1) * bw - 0.2, 2.8, 0.06, '#2f2e30', M.PLAIN, 'bd');
      glass(m, f, i * bw + 0.3, 0.25, (i + 1) * bw - 0.3, 2.65, 0.08, M.SHOP);
      const x = (i + 0.5) * bw, ring = (r: number, z: number, c: string) => m.poly(Array.from({ length: 16 }, (_, k): V3 => f.at(x + Math.cos(k * 0.3927) * r, 1.75 + Math.sin(k * 0.3927) * r, z)), c);
      ring(0.36, 0.1, '#eceae2'); ring(0.32, 0.105, '#2f2e30'); for (const [k, y] of [[0.13, 1.88], [0.22, 1.74], [0.1, 1.62]]) m.box(f, x - k, y, 0.1, x + k, y + 0.045, 0.115, '#eceae2', M.PLAIN, 'b');
    }
    m.box(f, 0, 2.8, 0, w, 3.15, 0.24, white, M.RENDER, 'b'); m.rod(f.at(0.1, 3.3, 0.35), f.at(w - 0.1, 3.3, 0.35), 0.16, 0.16, '#e9dfc4', 8);
    lean(m, f, 0.1, w - 0.1, 3.42, 1, 0.45, '#ece3ca', '#d9cdb0');
  }
  canopy(b, S229, 2.1, '#39434a');
  { // 225–227: dark, low, along the churchyard’s edge
    const [f, w] = front(S225), m = chunks.at(f.ox, f.oz);
    lean(m, f, 0.1, w - 0.1, 3.2, 1.5, 0.45, '#5a5c61', '#46484c');
  }
  { // 241: grey, tall and arched, with a green parapet
    const [f, w] = front(S241), [g, l] = front(S241, 2), m = chunks.at(f.ox, f.oz), c = '#8a929d', lite = '#a4abb4', frame = '#54595f';
    for (const x of [0, w - 2.1, w - 0.5]) m.box(f, x, -0.6, 0, x + 0.5, 4.6, 0.14, lite, M.RENDER, 'bd');
    shopfront(m, f, 0.55, w - 2.15, 0, 0.02, frame, 3, 0.4);
    m.box(f, w - 1.6, 0, 0, w - 0.5, 2.9, 0.08, '#2b2a2b', M.PLAIN, 'bd');
    for (let i = 0; i < 8; i++) { const x = w - 1.32 + (i % 2) * 0.54, y = 0.5 + Math.floor(i / 2) * 0.62; m.poly(Array.from({ length: 12 }, (_, k): V3 => f.at(x + Math.cos(k * 0.5236) * 0.21, y + Math.sin(k * 0.5236) * 0.21, 0.1)), '#c9a65c'); }
    lean(m, f, 0.2, w - 2.2, 3.62, 1.7, 0.6, '#eeece6', '#d9d6cd'); lean(m, f, w - 2, w - 0.1, 3.62, 1.2, 0.5, '#eeece6', '#d9d6cd');
    for (const [q, len] of [[f, w], [g, l]] as [Frame, number][]) for (const [y0, y1, e] of [[4.6, 4.75, 0.1], [5.15, 5.35, 0.22], [5.35, 5.5, 0.36]]) m.box(q, -0.02, y0, 0, len + 0.02, y1, e, lite, M.PLAIN, 'b');
    const n = 7, at = (i: number) => 4.4 + i * 3.35;
    for (let i = 0; i < n; i++) {
      const q = chunks.at(...(([x, , z]) => [x, z] as const)(g.at(at(i), 0, 0)));
      arched(q, g, at(i), 1.15, 1.2, 2.75, 0.02, '#e3e4e1', { bars: 2, sill: lite, edge: 0.06 }); q.box(g, at(i) - 0.6, 2.35, 0.08, at(i) + 0.6, 2.42, 0.14, '#e3e4e1', M.PLAIN, 'b');
      voussoirs(q, g, at(i), 1.15, 1.32, 2.81, 0.05, lite, 0.2);
      for (const s of [-1, 1]) q.box(g, at(i) + s * 0.76 - 0.1, 1.15, 0, at(i) + s * 0.76 + 0.1, 3.3, 0.06, lite, M.RENDER, 'bd');
    }
    m.box(g, 0, -0.6, 0, l, 0.55, 0.08, mixHex(c, '#5f666f', 0.3), M.RENDER, 'bd');
  }
  for (const [q, c, name] of FURTHER) canopy(b, q, 1.9, c, name);

  // Tables out under the trees: bare timber with ladder-backed chairs, and black bentwoods outside Gigi’s
  const out = (s: number, d: number): P2 => [-289.13 + s * 0.911 - d * 0.413, -75.51 + s * 0.413 + d * 0.911];
  for (const [s, d, turned] of [[13.8, 3.9, 0], [16.4, 3.7, 1], [19.2, 3.9, 0], [21.8, 3.6, 1], [24.4, 3.9, 0], [27, 3.6, 1], [29.4, 3.7, 0]]) {
    const [x, z] = out(s, d), a = turned ? -1.146 : 0.4255, f = new Frame(x, ground(x, z), z, Math.cos(a), Math.sin(a)), m = chunks.at(x, z);
    m.box(f, -0.62, 0.7, -0.37, 0.62, 0.76, 0.37, '#c39a68', M.BOARD);
    for (const u of [-0.52, 0.52]) for (const v of [-0.28, 0.28]) m.box(f, u - 0.035, 0, v - 0.035, u + 0.035, 0.7, v + 0.035, '#55504b', M.PLAIN, 'td');
    for (const [u, v] of [[-0.3, 0.62], [0.32, 0.62], [0, -0.62]]) { const p = f.at(u, 0, v); chair(m, p[0], p[2], a - Math.sign(v) * 1.571, '#cf8f4e'); }
    b.solids.push({ p: ([[-0.65, 0.4], [0.65, 0.4], [0.65, -0.4], [-0.65, -0.4]] as P2[]).map(([u, v]): P2 => { const p = f.at(u, 0, v); return [p[0], p[2]]; }), top: f.oy + 0.8 });
  }
  for (const [s, d] of [[4.4, 3.4], [7.2, 4], [10.5, 3.5]]) { const [x, z] = out(s, d); cafeTable(chunks.at(x, z), x, z, { top: '#6d6a68', chairs: [0.4, 2.5, 4.6], tone: '#4a4846', r: 0.36 }); b.discs.push([x, z, 0.4]); }
}

const RAIL = { h: 1.2, c: '#3b4441', k: 'bars', base: [0.48, '#a39a88', 'stone'] } as const;
/** The wide footpath in front of the shops, from McDonald Street to the churchyard. */
const FRONTS: P2[] = [[-293, -72], [-288, -76], [-260, -63.4], [-250.8, -58.4], [-252, -54], [-262, -56], [-284, -65]];
const sheds = (p: P2[], h: number, rc: string, wc: string): Block => ({ p, h, storeys: h > 5 ? 2 : 1, wall: 'render', wc, rc });

/** St Andrew’s and its grounds, and the shops from 225 to 249. */
export const CHURCH: Part = {
  places: [{ name: 'St Andrew’s Church', note: 'Sandstone church and its shady grounds', x: -199.4, z: -11.6, look: [-213.4, -56.5] }],
  blocks: [
    GIGI, S237, PHAMOUS, S233, PILASTERS, S229, S225, S241, ...FURTHER.map(([b]) => b),
    { p: lot(1.3, 6.8, 11.5, 17.6), h: 3.5, storeys: 1, wall: 'render', wc: '#adc3dd', rc: FLAT, trim: '#dfe6ec', shopEdges: [1, 0], fronts: { 0: [], 1: [] } },
    sheds([[-265.3, -91.5], [-262.2, -97.3], [-258.3, -95.5], [-261.6, -89.8]], 3, '#9cc0ac', '#d9d3c4'),
    sheds([[-260.6, -88.2], [-257.6, -95.2], [-254, -93.5], [-257.2, -86.6]], 3, '#668f82', '#cfc8b8'),
    sheds([[-251.1, -96.3], [-240, -115.3], [-229, -97], [-235.8, -86.5], [-242.4, -92]], 6.3, '#eceae4', '#e3dac6'),
    sheds([[-243.8, -112.8], [-247.5, -121], [-242.2, -123.8], [-238.8, -117.2]], 5.6, '#e6e4dc', '#d8c9ae'),
  ],
  houses: [
    // The church hall, end-on to the back of the nave
    { f: [-239.3, -75.6, -230.4, -71.3], d: 17.5, s: 1, eave: 3.4, roof: 'gableF', rc: '#6f6a6a', rk: 'slate', wall: 'stone', wc: '#a8967d', trim: '#e4dac4', plain: true, pitch: 0.62, at: 'St Andrew’s Church' },
    // McDonald Street, east side, going down the hill
    { f: [-267.2, -109, -269.7, -104.7], d: 13, s: 1, roof: 'gable', rc: '#b9bab4', rk: 'iron', wall: 'board', wc: '#e9ecec', trim: '#f4f2ea', door: '#4f6f8f', at: '1 McDonald Street', ver: { d: 1.2, c: '#9aa4aa' }, dn: 'dw' },
    { f: [-264.7, -112.5, -266.9, -108.8], d: 9, s: 1, roof: 'gable', rc: '#77716e', rk: 'iron', wall: 'board', wc: '#b9cddd', trim: '#f4f2ea', door: '#3f4d5c', at: '3 McDonald Street', ver: { d: 1.2, c: '#7d868c' }, dn: 'dw' },
    { f: [-262.5, -115.6, -264.7, -112.5], d: 9, s: 1, roof: 'gable', rc: '#77716e', rk: 'iron', wall: 'board', wc: '#efece2', trim: '#f7f4ea', door: '#7a4a40', at: '5 McDonald Street', ver: { d: 1.2, c: '#7d868c' }, dn: 'wd' },
    { f: [-259.7, -120, -262.5, -115.6], d: 9, s: 1, roof: 'gable', rc: '#4a505c', rk: 'iron', wall: 'board', wc: '#d5dfe3', trim: '#f4f2ea', door: '#33414a', at: '7 McDonald Street', ver: { d: 1.2, c: '#5b6169' }, dn: 'dw' },
    { f: [-256, -127.2, -260, -120.3], d: 7.5, s: 1, roof: 'hip', rc: '#a8604c', rk: 'iron', wall: 'render', wc: '#e6dcc6', door: '#4c4a48', at: '9 McDonald Street', dn: 'wdw' },
    { f: [-275.9, -116.9, -268.1, -130.3], d: 8, s: 1, roof: 'hip', rc: '#4f8274', rk: 'iron', wall: 'render', wc: '#e4dccb', door: '#4a5a58', at: '2 McDonald Street', dn: 'wdww' },
    // Hoffmans Lane
    { f: [-290, -122.6, -284.3, -120], d: 10, s: 1, roof: 'gable', rc: '#c9ccc8', rk: 'iron', wall: 'board', wc: '#dfe2dd', door: '#5a4a44', at: '1 Hoffmans Lane', dn: 'dw' },
    { f: [-298.6, -125, -291.3, -121.7], d: 10, s: 1, roof: 'gable', rc: '#d9dad5', rk: 'iron', wall: 'render', wc: '#e8dfca', door: '#4c5a55', at: '3 Hoffmans Lane', dn: 'wdw' },
  ],
  trees: [
    // The corner of Curtis Road
    [-198.9, -49, 6, 'leafy'], [-193.5, -44.5, 4.6, 'leafy'], [-199, -56.4, 4, 'gum', -201.6, -56], [-197.6, -35.6, 4.4, 'gum'], [-192.8, -34, 3.2, 'leafy'], [-190, -39.4, 2.7, 'lime'],
    [-207, -67.2, 3, 'leafy', -208.9, -67.4], [-205, -64.4, 2.5, 'leafy', -206.7, -64.4], [-214, -72.3, 2.3, 'leafy', -216, -71], [-222, -77, 3.8, 'leafy'], [-219.5, -85.4, 4.6, 'leafy', -222.2, -84.6],
    // Jacarandas along the street
    [-228.9, -50.9, 5.2, 'jac'], [-245.4, -58.8, 4.5, 'jac'],
    [-272.9, -97, 2.6, 'magnolia'],
  ],
  fences: [
    { ...RAIL, base: [...RAIL.base], p: [-251.4, -57.5, -244.7, -54.45] }, { ...RAIL, base: [...RAIL.base], p: [-241.5, -53, -233, -49.3, -226.6, -46.6, -220.5, -43.9, -215.8, -41.9, -206.8, -37.8, -200.4, -34.7, -196.4, -31.9, -192.3, -30.9, -190.8, -31.2] },
    { ...RAIL, base: [...RAIL.base], p: [-188.2, -33.7, -187.4, -36, -187.9, -40.8, -202.5, -60.9, -211, -72.9] }, { ...RAIL, base: [...RAIL.base], p: [-213.2, -75.9, -223.9, -90] },
    { h: 0.45, c: '#d3c6aa', k: 'stone', p: ROUND.flat() },
  ],
  grounds: [{ at: 'St Andrew’s Church', p: [[-254, -59], [-244, -51], [-226, -43], [-206, -34], [-196, -28], [-186, -29], [-184.6, -42], [-222.8, -92], [-229, -97], [-242.4, -92], [-247.4, -76]] }],
  open: [[[-254, -59], [-244, -51], [-226, -43], [-206, -34], [-196, -28], [-186, -29], [-184.6, -42], [-222.8, -92], [-229, -97], [-242.4, -92], [-247.4, -76]], FRONTS, [[-291, -73], [-286, -73], [-269, -100], [-274, -102]], [[-303, -76], [-299, -76], [-278, -110], [-282, -112]], [[-303, -73], [-299, -78], [-337, -87.5], [-338.5, -83.5]]],
  patches: [
    { k: 'pave', p: [[-254, -59], [-248, -53.5], [-226, -43], [-206, -34], [-196, -28], [-186, -29], [-184.6, -42], [-222.8, -92], [-226, -92], [-214, -62], [-240, -60]] },
    { k: 'gravel', p: YARD },
    // Pale path from the west gate past the porch to the tower, and flags from there to the corner
    { k: 'pave', p: [[-243.5, -54], [-242.4, -58.4], [-236.5, -58.8], [-232.6, -54.8], [-222.8, -51.2], [-217.2, -49.2], [-212.4, -50.4], [-210.8, -52.4], [-209.2, -51], [-211.4, -48.6], [-217, -46.9], [-222.2, -48.8], [-232, -52.5], [-241.4, -56.2], [-242.3, -53.6]] },
    { k: 'pave', p: [[-210.8, -52.4], [-208.6, -53.8], [-208.4, -60], [-211.4, -66.4], [-214.8, -73.8], [-211.6, -73.6], [-207.6, -64], [-206.6, -55.4], [-203.6, -51], [-202.6, -45], [-196.4, -41], [-187.6, -33.6], [-187, -31.6], [-190, -30], [-197.6, -38.6], [-204, -42.6], [-205.6, -48.8], [-209.2, -51]] },
    // The footpath runs right up to the shops; behind them are gravel yards
    { k: 'pave', p: FRONTS }, { k: 'pave', p: [[-303, -73], [-300, -79], [-337, -87.5], [-338.5, -83.5]] }, { k: 'gravel', p: lot(1.3, 31.4, 17, 30) },
  ],
  *build(b) {
    yield church(b);
    yield yard(b);
    shops(b);
  },
};
