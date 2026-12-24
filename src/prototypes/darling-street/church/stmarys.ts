import { chimney, gable, glass, hipOver, lean, plate, sash, turn, type RoofSpec } from '../kit';
import { ground } from '../land';
import { Frame, hex, mixHex, type Mesher, type V3 } from '../mesher';
import { hedge, spill } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { lid, long, shell, sill, wall } from './bits';

const STONE = '#d3bd9b', WORN = '#b8a388', DRESSED = '#e4d5b6', SLATE = '#8b959b', DOOR = '#6b4a36', LEAD = '#5f6a72';

// ── Gothic pieces ───────────────────────────────────────────────────────────
/** The outline of a pointed arch, `e` metres outside an opening `w` by `h`: struck from the opposite springing points. */
function pointed(x: number, y: number, w: number, h: number, e = 0): P2[] {
  const r = w / 2, s = y + h - w * 0.866, R = w + e, t = Math.acos(r / R), out: P2[] = [[x + r + e, y]];
  for (let i = 0; i <= 5; i++) out.push([x - r + Math.cos((t * i) / 5) * R, s + Math.sin((t * i) / 5) * R]);
  for (let i = 4; i >= 0; i--) out.push([x + r - Math.cos((t * i) / 5) * R, s + Math.sin((t * i) / 5) * R]);
  return [...out, [x - r - e, y]];
}
let pane = 7;
/** A leaded window: one light, or two under a quatrefoil. */
function lancet(m: Mesher, f: Frame, x: number, y: number, w: number, h: number, lights: 1 | 2 = 1) {
  const hole = pointed(x, y, w, h), id = (pane = (pane + 13) % 59) + 1;
  plate(m, f, pointed(x, y, w, h, 0.17), 0, 0.05, DRESSED, M.RENDER);
  m.poly(hole.map(([a, b]) => f.at(a, b, 0.07)), '#73828b', M.GLASS, hole.flatMap(([a, b]) => [id + 0.02 + (0.96 * (a - x + w / 2)) / w, (b - y) / h]));
  if (lights === 2) {
    const s = y + h - w * 0.866, top = 0.62 * h;
    for (const e of [-1, 1]) {
      const P = pointed(x + e * w * 0.25, y, w * 0.4, top, 0.02).slice(1, -1);
      for (let i = 0; i < P.length - 1; i++) m.rod(f.at(...P[i], 0.1), f.at(...P[i + 1], 0.1), 0.05, 0.05, DRESSED, 4);
      m.poly(pointed(x + e * w * 0.25, y + 0.05, w * 0.36, top - 0.08).map(([a, b]) => f.at(a, b, 0.085)), LEAD);
    }
    m.box(f, x - 0.05, y, 0.06, x + 0.05, s, 0.13, DRESSED, M.PLAIN, 'btd');
    for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) m.poly(Array.from({ length: 8 }, (_, i): V3 => f.at(x + (a * 0.6 + Math.cos(i * 0.785)) * w * 0.11, y + h * 0.76 + (b * 0.6 + Math.sin(i * 0.785)) * w * 0.11, 0.1)), DRESSED);
  }
  const P = pointed(x, y, w, h, 0.28).slice(1, -1);
  for (let i = 0; i < P.length - 1; i++) m.rod(f.at(...P[i], 0.09), f.at(...P[i + 1], 0.09), 0.07, 0.07, mixHex(DRESSED, '#6a5c4a', 0.3), 4);
  m.box(f, x - w / 2 - 0.24, y - 0.16, 0, x + w / 2 + 0.24, y, 0.18, DRESSED, M.PLAIN, 'b');
}
/** A sloping stone shoulder that carries a buttress back into the wall. */
function weathering(m: Mesher, f: Frame, x0: number, x1: number, y: number, z0: number, z1: number, rise: number) {
  const c = mixHex(DRESSED, '#7d7264', 0.25);
  m.poly([f.at(x0, y, z1), f.at(x1, y, z1), f.at(x1, y + rise, z0), f.at(x0, y + rise, z0)], c, M.STONE);
  m.poly([f.at(x1, y, z1), f.at(x1, y, z0), f.at(x1, y + rise, z0)], c, M.STONE);
  m.poly([f.at(x0, y, z0), f.at(x0, y, z1), f.at(x0, y + rise, z0)], c, M.STONE);
}
function buttress(m: Mesher, f: Frame, x: number, lo: number, h: number, w = 0.62, z = 0, out = 0.85) {
  const a = x - w / 2, b = x + w / 2, c = mixHex(STONE, '#7b6a55', 0.18), half = out * 0.58;
  m.box(f, a, lo, z, b, h * 0.48, z + out, c, M.STONE, 'bdt'); weathering(m, f, a, b, h * 0.48, z + half, z + out, 0.4);
  m.box(f, a, h * 0.48, z, b, h * 0.84, z + half, c, M.STONE, 'bdt'); weathering(m, f, a, b, h * 0.84, z, z + half, 0.6);
}

// ── St Mary’s ───────────────────────────────────────────────────────────────
/** Its front, set at an angle behind the trees; `L` to `R` as you face it from Darling Street. */
const L: P2 = [546.6, -104.4], R: P2 = [556, -110.5], WIDE = long(L, R), EAVE = 5.5, PITCH = 0.98, DEEP = 14;
function church(b: Brush) {
  const { chunks, solids } = b, base = sill(L, R) + 0.25, f = wall(L, R, base), m = chunks.at(551, -110);
  const roof: RoofSpec = { c: SLATE, kind: M.SLATE, trim: '#a69c8a', wall: STONE, wallKind: M.STONE, over: 0.05, side: 0 };
  const mid = WIDE / 2, C = 2.15, top = EAVE + PITCH * mid, at = (x: number) => EAVE + PITCH * Math.min(x, WIDE - x);
  // Nave
  m.box(f, 0, -3, -DEEP, WIDE, EAVE, 0, STONE, M.STONE, 'tdf');
  gable(m, turn(f, WIDE), DEEP, WIDE, EAVE, PITCH, roof);
  // The front wall runs up past the roof to a coping, with the middle bay standing forward under a gable of its own.
  const F = (p: P2[], z: number, c: string) => m.poly(p.map(([x, y]) => f.at(x, y, z)), c, M.STONE, p.flat());
  F([[0, -3], [WIDE, -3], [WIDE, EAVE], [mid, top], [0, EAVE]], 0.06, STONE);
  const rake = (x0: number, y0: number, x1: number, y1: number, z: number) => { m.rod(f.at(x0, y0, z), f.at(x1, y1, z), 0.2, 0.2, DRESSED, 5, M.RENDER); };
  for (const [x, u] of [[0, mid - C], [WIDE, mid + C]]) {
    rake(x, at(x) + 0.16, u, at(u) + 0.16, -0.1);
    m.box(f, x - 0.32, EAVE - 0.5, -0.4, x + 0.32, EAVE + 0.2, 0.26, DRESSED, M.STONE); // kneelers
  }
  const Z = 0.62, shoulder = at(mid - C) + 0.55, peak = shoulder + C * 1.12, a = mid - C, e = mid + C;
  F([[a, -3], [e, -3], [e, shoulder], [mid, peak], [a, shoulder]], Z, mixHex(STONE, '#cdb794', 0.3));
  for (const [x, flip] of [[a, false], [e, true]] as const) {
    const q = [f.at(x, -3, -0.4), f.at(x, -3, Z), f.at(x, shoulder, Z), f.at(x, shoulder, -0.4)];
    m.poly(flip ? q.reverse() : q, STONE, M.STONE);
    m.box(f, x - 0.24, shoulder - 0.4, -0.44, x + 0.24, shoulder + 0.16, Z + 0.14, DRESSED, M.STONE);
    rake(x, shoulder + 0.14, mid, peak + 0.14, Z - 0.16);
    m.poly(flip ? [f.at(x, shoulder, Z), f.at(x, shoulder, -0.4), f.at(mid, peak, -0.4), f.at(mid, peak, Z)] : [f.at(x, shoulder, -0.4), f.at(x, shoulder, Z), f.at(mid, peak, Z), f.at(mid, peak, -0.4)], DRESSED, M.STONE);
  }
  F([[e, shoulder - 2], [a, shoulder - 2], [a, shoulder], [mid, peak], [e, shoulder]].map(([x, y]): P2 => [x, y]), -0.4, STONE);
  // A stone cross on the point
  m.box(f, mid - 0.09, peak + 0.2, Z - 0.26, mid + 0.09, peak + 1.25, Z - 0.08, DRESSED, M.RENDER); m.box(f, mid - 0.36, peak + 0.72, Z - 0.25, mid + 0.36, peak + 0.9, Z - 0.09, DRESSED, M.RENDER);
  // Base course and string course
  m.box(f, -0.12, -3, 0, WIDE + 0.12, 0.7, 0.18, WORN, M.STONE, 'bd'); m.box(f, a - 0.12, -3, Z, e + 0.12, 0.7, Z + 0.13, WORN, M.STONE, 'bd');
  m.box(f, a, 4.05, Z, e, 4.25, Z + 0.14, DRESSED, M.RENDER, 'b');
  const g = new Frame(...f.at(0, 0, Z), f.ux, f.uz), w = new Frame(...f.at(0, 0, 0.06), f.ux, f.uz);
  lancet(m, g, mid, 4.75, 1.7, 4.3, 2);
  lancet(m, w, (e + WIDE) / 2 + 0.05, 1.35, 1.65, 3.5, 2);
  lancet(m, w, a / 2 - 0.05, 1.9, 0.72, 2.7);
  // The door, under a square label
  plate(m, g, pointed(mid, 0.02, 1.5, 3, 0.3), 0, 0.07, DRESSED, M.RENDER);
  m.poly(pointed(mid, 0.02, 1.5, 3).map(([x, y]) => g.at(x, y, 0.09)), DOOR);
  for (let k = -3; k <= 3; k++) m.box(g, mid + k * 0.21 - 0.012, 0.05, 0.09, mid + k * 0.21 + 0.012, 1.75 + (3 - Math.abs(k)) * 0.36, 0.105, k ? '#573a2a' : '#3d2920', M.PLAIN, 'btd');
  for (const y of [0.55, 1.55]) for (const s of [-1, 1]) m.box(g, mid + s * 0.4 - 0.32, y, 0.1, mid + s * 0.4 + 0.32, y + 0.07, 0.12, '#33302e', M.PLAIN, 'b');
  m.box(g, mid - 1.25, 3.38, 0, mid + 1.25, 3.54, 0.2, DRESSED, M.RENDER, 'b'); for (const s of [-1, 1]) m.box(g, mid + s * 1.17 - 0.08, 2.7, 0, mid + s * 1.17 + 0.08, 3.4, 0.18, DRESSED, M.RENDER, 'b');
  for (const [k, y] of [[0, -0.02], [1, -0.18], [2, -0.34]]) m.box(g, mid - 1.3 - k * 0.15, y - 0.5, 0, mid + 1.3 + k * 0.15, y, 0.55 + k * 0.38, DRESSED, M.STONE, 'bd');
  for (const x of [a, e]) buttress(m, f, x, -3, 6.6, 0.66, Z - 0.05, 0.95);
  for (const x of [0.33, WIDE - 0.33]) buttress(m, f, x, -3, 5.2, 0.66, 0.05, 0.9);
  // The long sides, lancets between buttresses
  const l0 = f.at(0, 0, -DEEP), east = turn(f, WIDE), west = new Frame(l0[0], l0[1], l0[2], -f.uz, f.ux);
  for (const [s, from, to] of [[east, 0, DEEP], [west, DEEP - 6.4, DEEP]] as const) {
    m.box(s, from, -3, 0, to, 0.7, 0.13, WORN, M.STONE, 'bd');
    for (let x = s === east ? 0.4 : DEEP - 0.4, k = 0; x >= from && x <= to; x += s === east ? 3.3 : -3.3, k++) {
      buttress(m, s, x, -3, 4.7);
      const u = x + (s === east ? 1.65 : -1.65); if (u > from + 0.6 && u < to - 0.6) lancet(m, s, u, 1.7, 0.78, 2.7);
    }
  }
  const plan = (x0: number, x1: number, z0: number, z1: number) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(([x, z]): P2 => { const p = f.at(x, 0, z); return [p[0], p[2]]; });
  solids.push({ p: plan(-0.85, WIDE + 0.85, -DEEP, 0.95), top: base + EAVE }, { p: plan(a - 0.3, e + 0.3, 0.6, 1.5), top: base + 4 });
}

/** The big hipped house that has grown on to the back of the church, all under grey iron. */
function* rectory({ chunks, solids }: Brush) {
  const p: P2[] = [[531.6, -110.9], [542.3, -117.8], [535.6, -128.2], [525, -121.3]], y = sill(p[0], p[1]) + 0.2, m = chunks.at(533, -119), c = '#cdb898', k = '#9fb0b1';
  shell(m, p, y, 6, c, M.STONE); hipOver(m, new Frame(0, 0, 0, 1, 0), p, y + 6, 0.5, 0.4, k, M.IRON, '#ece5d4');
  const s = wall(p[0], p[1], y), w = wall(p[3], p[0], y);
  for (const x of [1.7, 4.6, 7.5]) { sash(m, s, x, 3.75, 1, 1.75, 0, '#ece5d4', { panes: 2 }); sash(m, s, x, 0.75, 1, 1.85, 0, '#ece5d4', { panes: 2 }); }
  for (const x of [2.2, 5.2, 8.2, 11]) { sash(m, w, x, 3.75, 0.95, 1.7, 0, '#ece5d4', { panes: 2 }); if (x !== 5.2) sash(m, w, x, 0.75, 0.95, 1.8, 0, '#ece5d4', { panes: 2 }); }
  lean(m, s, 0.4, 8, 3.2, 2.4, 0.35, k, '#ece5d4'); for (const x of [0.6, 4.2, 7.8]) m.box(s, x - 0.08, -1, 2.2, x + 0.08, 2.85, 2.36, '#ece5d4', M.PLAIN, 'td');
  chimney(m, w, 8.6, -3, 5, 10.2, '#c9ad88', M.STONE);
  solids.push({ p, top: y + 6 }); yield;
  // The lower range between house and church
  const q: P2[] = [[542.4, -117.6], [549.4, -121.4], [544, -128.6], [536.6, -127.4]], z = sill(q[2], q[3]) + 0.2;
  shell(m, q, z, 4.4, c, M.STONE); hipOver(m, new Frame(0, 0, 0, 1, 0), q, z + 4.4, 0.32, 0.3, k, M.IRON, '#ece5d4');
  solids.push({ p: q, top: z + 4.4 });
}

/** The parish hall: a long shed of ribbed iron, gable end to the street, with an aisle down its east side. */
function* hall({ chunks, solids }: Brush) {
  const a: P2 = [504.6, -97.9], e: P2 = [520.4, -100.7], y = sill(a, e) + 0.25, f = wall(a, e, y), m = chunks.at(512, -112), W = 11.7, D = 26.6, H = 4.6, wc = '#ddd0b4', rc = '#aab3b7', trim = '#f1ece0';
  m.box(f, 0, -3, -D, W, H, 0, wc, M.RENDER, 'td'); m.box(f, W, -3, -D, 16, 3.1, -0.3, wc, M.RENDER, 'tdl');
  gable(m, turn(f, W), D, W, H, 0.42, { c: rc, kind: M.IRON, trim, wall: wc, wallKind: M.RENDER, over: 0.3, side: 0.35 });
  m.poly([f.at(W, H - 0.35, 0.05), f.at(16.3, 3.05, 0.05), f.at(16.3, 3.05, -D - 0.2), f.at(W, H - 0.35, -D - 0.2)], mixHex(rc, '#ffffff', 0.12), M.IRON);
  m.poly([f.at(W, 3.1, -0.3), f.at(16, 3.1, -0.3), f.at(W, H - 0.3, -0.3)], wc, M.RENDER);
  m.box(f, W, 2.98, -D - 0.2, 16.36, 3.12, 0.1, trim, M.PLAIN, 'ld');
  yield;
  m.box(f, W / 2 - 1.2, 0, 0, W / 2 + 1.2, 2.75, 0.1, trim, M.PLAIN, 'bd'); m.box(f, W / 2 - 1.05, 0, 0.08, W / 2 + 1.05, 2.4, 0.14, '#5d6f66', M.BOARD, 'bd'); m.box(f, W / 2 - 0.02, 0, 0.13, W / 2 + 0.02, 2.4, 0.16, '#46564e', M.PLAIN, 'btd');
  m.box(f, W / 2 - 1.6, -0.6, 0, W / 2 + 1.6, 0, 1.3, '#cfc6b2', M.RENDER, 'bd'); lean(m, f, W / 2 - 1.7, W / 2 + 1.7, 3.35, 1.4, 0.35, rc, trim);
  for (const x of [1.6, 3.4, W - 3.4, W - 1.6]) sash(m, f, x, 0.95, 0.95, 2.2, 0, trim, { panes: 2 });
  sash(m, f, W / 2, 4.5, 1.2, 1.3, 0.02, trim, { panes: 3 }); sash(m, f, W + 2.1, 0.95, 1, 1.5, -0.3, trim, { panes: 2 });
  const r = turn(f, 16), l0 = f.at(0, 0, -D), l = new Frame(l0[0], l0[1], l0[2], -f.uz, f.ux);
  for (let k = 0; k < 7; k++) { sash(m, r, 2.4 + k * 3.7, 0.9, 1.15, 1.5, 0, trim, { panes: 2 }); if (k < 6) sash(m, l, 3 + k * 4.1, 1.2, 1.1, 1.9, 0, trim, { panes: 2 }); }
  solids.push({ p: [a, e, [515.4, -126.8], [499.8, -124.1]], top: y + 3 });
}

/** The white block of flats on the corner of Duke Street: three floors, balconies to the south. */
function* flats({ chunks, solids }: Brush) {
  const p: P2[] = [[566.6, -105.8], [576.4, -112], [557.2, -140], [547.6, -133.2]], y = sill(p[0], p[1]) + 0.3, m = chunks.at(562, -122), c = '#e9e6dd', H = 8.9, f = wall(p[0], p[1], y), w = long(p[0], p[1]);
  shell(m, p, y, H, c, M.RENDER, -4); lid(m, p, y + H - 0.25, '#e6e4dc', M.IRON);
  p.forEach((q, i) => { const e = p[(i + 1) % 4]; m.box(wall(q, e, y), -0.1, H - 0.3, -0.2, long(q, e) + 0.1, H + 0.1, 0.14, '#f4f1e8'); });
  for (const fl of [0, 1, 2]) {
    const z = fl * 2.9 + 0.1;
    for (const x of [0.5, w / 2 + 0.25]) {
      m.box(f, x, z + 0.05, 0, x + w / 2 - 0.75, z + 2.35, 0.06, '#5a6066', M.PLAIN, 'b');
      for (let k = 0; k < 3; k++) glass(m, f, x + 0.06 + (k * (w / 2 - 0.8)) / 3, z + 0.12, x + ((k + 1) * (w / 2 - 0.8)) / 3, z + 2.28, 0.08);
    }
    if (!fl) continue;
    m.box(f, 0.1, z - 0.2, 0, w - 0.1, z, 1.7, '#f4f1e8', M.RENDER, 'b'); m.box(f, 0.1, z, 1.6, w - 0.1, z + 0.95, 1.7, '#dcdad2', M.BOARD, 'd');
    for (const x of [0.1, w / 2 - 0.06, w - 0.2]) m.box(f, x, z, 0, x + 0.1, z + (fl === 2 ? 2.5 : 2.7), 1.6, '#f4f1e8', M.RENDER, 'bd');
  }
  m.box(f, 0, 8.4, 0, w, 8.6, 1.8, '#f4f1e8', M.RENDER, 'b'); yield;
  for (const [a, e] of [[p[1], p[2]], [p[3], p[0]]]) {
    const s = wall(a, e, y), l = long(a, e), n = 9;
    for (let k = 0; k < n; k++) for (const fl of [0, 1, 2]) {
      const x = (l * (k + 0.5)) / n, q = s.at(x, 0, 0.5); if (ground(q[0], q[2]) > y + fl * 2.9 + 0.7) continue;
      const wd = k % 3 === 1 ? 0.5 : 0.95; m.box(s, x - wd - 0.07, fl * 2.9 + 0.95, 0, x + wd + 0.07, fl * 2.9 + 2.3, 0.05, '#f4f1e8', M.PLAIN, 'b');
      for (const h of [-1, 0]) glass(m, s, x + h * wd + 0.03, fl * 2.9 + 1.02, x + (h + 1) * wd - 0.03, fl * 2.9 + 2.23, 0.065);
    }
    yield;
  }
  solids.push({ p, top: y + H });
  // Its low carport, flat and dark, beside the big tree
  const q: P2[] = [[559.6, -104.6], [564.6, -105.6], [562.6, -110.6], [557.8, -109.4]], g = Math.max(...q.map(([x, z]) => ground(x, z)));
  lid(m, q, g + 2.55, '#5c5e62'); m.poly(q.map(([x, z]): V3 => [x, g + 2.35, z]).reverse(), '#77736c', M.BOARD);
  q.forEach((a, i) => { m.box(wall(a, q[(i + 1) % 4], g), 0, 2.33, -0.04, long(a, q[(i + 1) % 4]), 2.57, 0.03, '#4a4c50'); m.rod([a[0], ground(...a) - 0.1, a[1]], [a[0], g + 2.35, a[1]], 0.06, 0.06, '#4a4c50', 5); });
}

/** The camphor laurel at the kerb: a crowd of heavy limbs from one great foot. */
function giant({ chunks, rand }: Brush) {
  const x = 559, z = -98.7, y = ground(x, z), m = chunks.at(x, z), bark = '#8b7a66';
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + rand() * 0.3, r = 1 + rand() * 0.5; m.rod([x + Math.cos(a) * r, y - 0.15, z + Math.sin(a) * r], [x + Math.cos(a) * 0.3, y + 1.3, z + Math.sin(a) * 0.3], 0.16, 0.34, bark, 5, M.RENDER); }
  m.rod([x, y - 0.3, z], [x, y + 1.7, z], 0.95, 0.72, bark, 9, M.RENDER);
  for (let i = 0; i < 7; i++) {
    const a = 0.3 + i * 0.9 + rand() * 0.3, k = 2 + rand() * 0.8, e: V3 = [x + 0.7 + Math.cos(a) * k, y + 4.2 + rand() * 0.8, z - 0.3 + Math.sin(a) * k];
    m.rod([x + Math.cos(a) * 0.35, y + 1.3, z + Math.sin(a) * 0.35], e, 0.36, 0.24, bark, 6, M.RENDER);
    for (const s of [-0.5, 0.45]) m.rod(e, [x + 2 + Math.cos(a + s) * (5 + rand() * 1.4), y + 7.6 + rand() * 2, z - 0.9 + Math.sin(a + s) * (5 + rand() * 1.2)], 0.23, 0.08, bark, 5, M.RENDER);
  }
}

const AZALEA = ['#7b9a58', '#93ab62', '#a9b96c'];
function* garden(b: Brush) {
  const { chunks, signs, leaves, rand } = b;
  // Azaleas along the front of the churchyard, with a gap for the path to the door
  for (const [ax, az, bx, bz, h] of [[530.6, -96, 538, -97.4, 0.85], [539.4, -97.8, 548.4, -99.4, 0.95], [551.4, -100, 554.8, -100.6, 0.9], [507.6, -91.8, 521.6, -94.4, 1.05]]) { hedge(b, ax, az, bx, bz, h, AZALEA, '#eec3cc'); yield; }
  for (const [x, z, h] of [[545.4, -101.6, 0.7], [554.8, -106, 0.9], [548.4, -103, 0.6], [557, -107.6, 0.7]]) spill(b, x, z, h * 0.6, [0.8, h * 0.6, 0.7], AZALEA, 26, 0.42);
  // A sandstone path from the gate
  const m = chunks.at(550, -102), P: P2[] = [[549.9, -99.3], [550.2, -102.2], [551.9, -105.4]];
  for (let i = 0; i < 2; i++) { const [a, e] = [P[i], P[i + 1]], f = wall(a, e, 0), l = long(a, e); for (let k = 0; k < 5; k++) m.poly([[k, -0.8], [k, 0.8], [k + 1, 0.8], [k + 1, -0.8]].map(([u, v]): V3 => { const p = f.at((u * l) / 5, 0, v); return [p[0], ground(p[0], p[2]) + 0.035, p[2]]; }), i % 2 === k % 2 ? '#d8c8aa' : '#cfbd9d', M.STONE, undefined, [0, 1, 0]); }
  // The church’s board
  const y = Math.max(ground(542, -99), ground(544, -99.4)), s = wall([542, -98.97], [544, -99.34], y);
  for (const x of [0.06, 1.97]) m.rod(s.at(x, -0.3, 0), s.at(x, 2.05, 0), 0.05, 0.05, '#4d5a50', 5);
  m.box(s, 0, 0.95, -0.04, 2.03, 2, 0.04, '#f0ebde'); signs.add(s, 1.015, 1.45, 0.05, 1.85, 0.4, 'St Mary’s Church', '#f0ebde', '#3f5a4c');
  yield;
  // A white pipe rail up from the drive, and creeper over the car park wall
  const q: P2[] = [[528.4, -96.2], [529.2, -98.6], [530.6, -101.6]]; for (let i = 0; i < 2; i++) for (const h of [0.45, 0.9]) m.rod([q[i][0], ground(...q[i]) + h, q[i][1]], [q[i + 1][0], ground(...q[i + 1]) + h, q[i + 1][1]], 0.03, 0.03, '#f0ede4', 5);
  for (const [x, z] of q) m.rod([x, ground(x, z) - 0.1, z], [x, ground(x, z) + 0.9, z], 0.03, 0.03, '#f0ede4', 5);
  for (let i = 0; i < 8; i++) leaves.clump([521 + i * 0.05, ground(521, -104 - i * 2) + 0.4, -104 - i * 2], [0.35, 0.5, 0.9], 10, 0.4, AZALEA.map(hex), rand, 0.4);
}

const NAVE = wall(L, R, 0), back = (x: number): P2 => { const q = NAVE.at(x, 0, -DEEP); return [q[0], q[2]]; };
export const PARISH: Part = {
  plans: [
    { p: [L, R, back(WIDE), back(0)], c: SLATE },
    { p: [[531.6, -110.9], [542.3, -117.8], [535.6, -128.2], [525, -121.3]], c: '#9fb0b1' }, { p: [[542.4, -117.6], [549.4, -121.4], [544, -128.6], [536.6, -127.4]], c: '#9fb0b1' },
    { p: [[504.6, -97.9], [520.4, -100.7], [515.4, -126.8], [499.8, -124.1]], c: '#aab3b7' }, { p: [[566.6, -105.8], [576.4, -112], [557.2, -140], [547.6, -133.2]], c: '#e6e4dc' },
  ],
  open: [[[505, -90], [539, -96], [566, -101], [560, -108], [557, -118], [551, -122], [545, -131], [525, -127], [517, -121], [503, -100]]],
  fences: [
    // Low brick in front of the flats
    { p: [565.8, -101.9, 580.6, -104.6], h: 0.65, c: '#a87f68', k: 'brick', cap: '#d9cdb6' },
  ],
  marks: [{ x: 551.3, z: -106.6, at: 'St Mary’s Church' }, { x: 512, z: -98.6, at: '85A Darling Street' }, { x: 571.5, z: -108, at: '83 Darling Street' }],
  grounds: [{ at: 'St Mary’s Churchyard', p: [[528, -95], [564, -101.4], [557, -112], [547, -104.4], [541, -113], [531.6, -110], [521, -121], [521, -101]] }],
  houses: [
    { f: [520.3, -124.6, 524.8, -127.8], d: 9.5, s: 1, roof: 'hip', rc: '#e4e2da', rk: 'iron', wall: 'board', wc: '#ddd8c9', plain: true },
  ],
  *build(b) {
    church(b); yield; yield* rectory(b); yield; yield* hall(b); yield; yield* flats(b); yield; giant(b); yield; yield* garden(b);
    hedge(b, 566.4, -102.8, 579.6, -105.2, 1.15);
  },
};
