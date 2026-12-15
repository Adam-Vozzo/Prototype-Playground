// Creature kit: the tone grid (ENGINE.md 2.2; techniques.md 2.8).
// Owner: creature kit (assignment 8). Node-safe, erasable syntax, no allocation per frame.
//
// A creature is drawn into a scratch grid of tones, one byte a pixel, and then blitted to the
// dynamic layer through a per-species ramp (DynLayer.blit: ramp[tone * 4 ..] = palette index + 1,
// mode | flags, param, bloom). Tones are roles (body, rim, organ, thin, thread), not colours;
// 0 is empty. One shared grid of 224 x 224 (`SCRATCH`: the Shutter is 200 px long, the Lintel
// 98 px tall) is cleared per creature over the box it uses only.
//
// Coordinates. clearTones(t, w, h, ox, oy) makes cell (i, j) the pixel (ox + i, oy + j); every
// drawing call takes coordinates in that same space and subtracts (ox, oy) itself. Pass world
// px with ox, oy = the creature's box corner rounded to a whole pixel (techniques.md 2.8 item 41:
// round the root, not the parts), then blit with wx = ox, wy = oy. Pixel (x, y) covers
// [x, x + 1) x [y, y + 1); its centre is (x + 0.5, y + 0.5). Every primitive tests pixel centres.
//
//   capsule(t, a, b, ra, rb, tone)  tapered capsule (capsuleV: the same, its numbers in CAP) (radius ra at a, rb at b). Under 3 px wide
//                                   the ends snap to pixel centres first, so a thin limb does not
//                                   flicker between 1 and 2 px as it moves (item 35).
//   line1(t, a, b, tone)            1 px Bresenham taking the diagonal step in one move, so it never
//                                   makes an L corner (item 34): threads, stilts' far edges, hems.
//   poly(t, xy, n, tone)            filled polygon by scanline over pixel centres with half-open
//                                   spans [xa, xb) and half-open edges [y0, y1): two polygons that
//                                   share an edge neither gap nor double (the top-left rule of
//                                   item 37). Convex or not (slats, plates, leaves, fins, jaws).
//   stamp(t, rows, x, y, flip, map) a hand-written bit pattern (eyes, bosses, pads, teeth: a
//                                   computed 3 px disc looks wrong, item 38); characters missing
//                                   from `map` are transparent. flip mirrors it in its own width.
//   rim(t, body, tone, dx, dy, gap, salt)  every `body` cell whose neighbour toward (dx, dy) is
//                                   empty becomes `tone`: a lit or shaded edge on one side (the
//                                   art bible's broken K3 top rim). gap > 0 breaks it: about one
//                                   cell in `gap` is skipped, chosen by hash of the cell's grid
//                                   position and `salt`, so the breaks travel with the animal.
//   rimBox(t, ..., x0, y0, x1, y1, hx, hy, alt)  rim() over one box only, the breaks hashed from (hx, hy)
//                                   (round 3: a caller that knows where its body cells are).
//   outline(t, tone)                every empty cell with a filled 4-neighbour takes `tone` (the
//                                   player's seen-only outline; other animals have none).
//   steady(prev, x)                 hysteresis rounding for a part near a half pixel: it moves
//                                   only once x is 0.6 px past the cell it is in (item 41).
import { hash2 } from '../core/rng';

export interface Tones { data: Uint8Array; w: number; h: number; ox: number; oy: number }

export const TONES_MAX = 224;

/** A tone grid of size x size. */
export function createTones(size = TONES_MAX): Tones {
  return { data: new Uint8Array(size * size), w: 0, h: 0, ox: 0, oy: 0 };
}

/** The one shared scratch grid every creature draws into, in turn. */
export const SCRATCH: Tones = createTones(TONES_MAX);

export function clearTones(t: Tones, w: number, h: number, ox: number, oy: number): void {
  w = Math.max(0, Math.floor(w)); h = Math.max(0, Math.floor(h));
  const cap = t.data.length;
  if (w > cap) w = cap;
  if (w * h > cap) h = Math.floor(cap / Math.max(1, w));
  t.w = w; t.h = h; t.ox = Math.floor(ox); t.oy = Math.floor(oy);
  t.data.fill(0, 0, w * h);
}

/** Set one cell in grid space (no offset). */
function set(t: Tones, i: number, j: number, tone: number): void {
  if (i < 0 || j < 0 || i >= t.w || j >= t.h) return;
  t.data[j * t.w + i] = tone;
}

/** The tone at a point in the grid's coordinate space (0 outside). */
export function toneAt(t: Tones, x: number, y: number): number {
  const i = Math.floor(x) - t.ox, j = Math.floor(y) - t.oy;
  return i < 0 || j < 0 || i >= t.w || j >= t.h ? 0 : t.data[j * t.w + i];
}

/** Put one pixel (coordinates in the grid's space). */
export function dot(t: Tones, x: number, y: number, tone: number): void {
  set(t, Math.floor(x) - t.ox, Math.floor(y) - t.oy, tone);
}

const snapC = (v: number): number => Math.floor(v) + 0.5;

/** Round 3 (PF3): capsule()'s six numbers, for a caller that writes them here and calls capsuleV:
 *  V8 boxes every double argument of a call it does not inline, and capsule is too big to inline
 *  (a Lintel made some 30 such boxes a frame). The same capsule, to the bit. */
export const CAP = new Float64Array(6);

export function capsule(t: Tones, ax: number, ay: number, bx: number, by: number, ra: number, rb: number, tone: number): void {
  CAP[0] = ax; CAP[1] = ay; CAP[2] = bx; CAP[3] = by; CAP[4] = ra; CAP[5] = rb;
  capsuleV(t, tone);
}

/** capsule() of the numbers in CAP (ax, ay, bx, by, ra, rb). */
export function capsuleV(t: Tones, tone: number): void {
  let ax = CAP[0] - t.ox, ay = CAP[1] - t.oy, bx = CAP[2] - t.ox, by = CAP[3] - t.oy;
  const ra = CAP[4], rb = CAP[5];
  if (ra < 1.5 || rb < 1.5) { ax = snapC(ax); ay = snapC(ay); bx = snapC(bx); by = snapC(by); }
  const rm = Math.max(ra, rb);
  const i0 = Math.max(0, Math.floor(Math.min(ax, bx) - rm)), i1 = Math.min(t.w - 1, Math.ceil(Math.max(ax, bx) + rm));
  const j0 = Math.max(0, Math.floor(Math.min(ay, by) - rm)), j1 = Math.min(t.h - 1, Math.ceil(Math.max(ay, by) + rm));
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const inv = l2 > 1e-9 ? 1 / l2 : 0;
  const data = t.data, w = t.w;
  const ady = dy < 0 ? -dy : dy;
  for (let j = j0; j <= j1; j++) {
    const qy = j + 0.5 - ay;
    let inRow = false;                                  // a capsule is convex: one span a row
    // round 3 (PF1): only the columns this row can touch: the stretch of the axis within rm of the
    // row, widened by rm (the same pixel test; a tall thin stilt no longer scans its whole box)
    let r0 = i0, r1 = i1;
    if (ady > 1e-6) {
      let h0 = (qy - rm) / dy, h1 = (qy + rm) / dy;
      if (h0 > h1) { const tmp = h0; h0 = h1; h1 = tmp; }
      h0 = h0 < 0 ? 0 : h0 > 1 ? 1 : h0; h1 = h1 < 0 ? 0 : h1 > 1 ? 1 : h1;
      const xa = ax + dx * h0, xb = ax + dx * h1;
      const lo = Math.floor((xa < xb ? xa : xb) - rm) - 1, hi = Math.ceil((xa < xb ? xb : xa) + rm) + 1;
      if (lo > r0) r0 = lo;
      if (hi < r1) r1 = hi;
    }
    for (let i = r0; i <= r1; i++) {
      const qx = i + 0.5 - ax;
      let h = (qx * dx + qy * dy) * inv;
      h = h < 0 ? 0 : h > 1 ? 1 : h;
      const ex = qx - dx * h, ey = qy - dy * h;
      const r = ra + (rb - ra) * h;
      if (ex * ex + ey * ey < r * r) { data[j * w + i] = tone; inRow = true; } else if (inRow) break;
    }
  }
}

export function line1(t: Tones, ax: number, ay: number, bx: number, by: number, tone: number): void {
  let x = Math.floor(ax) - t.ox, y = Math.floor(ay) - t.oy;
  const x1 = Math.floor(bx) - t.ox, y1 = Math.floor(by) - t.oy;
  const dx = Math.abs(x1 - x), dy = -Math.abs(y1 - y), sx = x < x1 ? 1 : -1, sy = y < y1 ? 1 : -1;
  let err = dx + dy;
  for (let guard = 0; guard < 4096; guard++) {
    set(t, x, y, tone);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}

const xs = new Float32Array(64);       // scanline crossings (a polygon of up to 64 edges)

export function poly(t: Tones, xy: Float32Array, n: number, tone: number): void {
  if (n < 3) return;
  if (n > 64) n = 64;
  let ymin = Infinity, ymax = -Infinity;
  for (let k = 0; k < n; k++) { const y = xy[k * 2 + 1] - t.oy; if (y < ymin) ymin = y; if (y > ymax) ymax = y; }
  const j0 = Math.max(0, Math.floor(ymin)), j1 = Math.min(t.h - 1, Math.ceil(ymax));
  const data = t.data, w = t.w;
  for (let j = j0; j <= j1; j++) {
    const yc = j + 0.5;
    let m = 0;
    for (let k = 0; k < n; k++) {
      const k2 = k + 1 === n ? 0 : k + 1;
      const x0 = xy[k * 2] - t.ox, y0 = xy[k * 2 + 1] - t.oy, x1 = xy[k2 * 2] - t.ox, y1 = xy[k2 * 2 + 1] - t.oy;
      // half-open in y: an edge owns [ylo, yhi)
      if ((y0 <= yc && yc < y1) || (y1 <= yc && yc < y0)) {
        xs[m++] = x0 + ((yc - y0) / (y1 - y0)) * (x1 - x0);
      }
    }
    // insertion sort (m is tiny)
    for (let a = 1; a < m; a++) { const v = xs[a]; let b = a - 1; while (b >= 0 && xs[b] > v) { xs[b + 1] = xs[b]; b--; } xs[b + 1] = v; }
    for (let a = 0; a + 1 < m; a += 2) {
      // pixel centres i + 0.5 in [xa, xb)
      const i0 = Math.max(0, Math.ceil(xs[a] - 0.5)), i1 = Math.min(w - 1, Math.ceil(xs[a + 1] - 0.5) - 1);
      for (let i = i0; i <= i1; i++) data[j * w + i] = tone;
    }
  }
}

export function stamp(t: Tones, rows: readonly string[], x: number, y: number, flip: boolean, map: Readonly<Record<string, number>>): void {
  const i0 = Math.floor(x) - t.ox, j0 = Math.floor(y) - t.oy;
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r], len = row.length;
    for (let c = 0; c < len; c++) {
      const tone = map[row[c]];
      if (tone === undefined) continue;
      set(t, i0 + (flip ? len - 1 - c : c), j0 + r, tone);
    }
  }
}

export function rim(t: Tones, body: number, tone: number, dx: number, dy: number, gap: number, salt: number): void {
  rimBox(t, body, tone, dx, dy, gap, salt, t.ox, t.oy, t.ox + t.w - 1, t.oy + t.h - 1, t.ox, t.oy);
}

/** rim() over the box [x0, x1] x [y0, y1] only (the grid's coordinate space, inclusive; clipped to
 *  the grid), for a caller that knows where its `body` cells are (round 3, PF1: the Lintel's six
 *  rims each rescanned its whole 104 x 124 grid). The breaks hash the cell's position relative to
 *  (hx, hy), so a caller that tightens its grid keeps the same breaks by passing its old corner
 *  (rim() passes the grid's own corner: unchanged). Cells outside the grid count as empty, as in rim.
 *  alt > 0: a cell the gap skips takes `alt` instead (two rims of one body and side in one pass:
 *  rimBox(lit, gap, alt = k3) is rim(lit, gap) then rim(k3, 0)). */
export function rimBox(t: Tones, body: number, tone: number, dx: number, dy: number, gap: number, salt: number,
  x0: number, y0: number, x1: number, y1: number, hx: number, hy: number, alt = 0): void {
  const l = Math.sqrt(dx * dx + dy * dy);
  if (l < 1e-6) return;
  const ni = Math.round(dx / l), nj = Math.round(dy / l);
  const skip = gap > 0 ? 1 / gap : 0;
  const data = t.data, w = t.w, h = t.h;
  const i0 = Math.max(0, Math.floor(x0) - t.ox), i1 = Math.min(w - 1, Math.floor(x1) - t.ox);
  const j0 = Math.max(0, Math.floor(y0) - t.oy), j1 = Math.min(h - 1, Math.floor(y1) - t.oy);
  const hi = t.ox - Math.floor(hx), hj = t.oy - Math.floor(hy);
  for (let j = j0; j <= j1; j++) {
    const row = j * w;
    for (let i = i0; i <= i1; i++) {
      if (data[row + i] !== body) continue;
      const a = i + ni, b = j + nj;
      const empty = a < 0 || b < 0 || a >= w || b >= h || data[b * w + a] === 0;
      if (!empty) continue;
      if (skip > 0 && hash2(i + hi, j + hj, salt) < skip) { if (alt) data[row + i] = alt; continue; }
      data[row + i] = tone;
    }
  }
}

const snap = new Uint8Array(TONES_MAX * TONES_MAX);

export function outline(t: Tones, tone: number): void {
  const data = t.data, w = t.w, h = t.h, n = w * h;
  snap.set(data.subarray(0, n));
  for (let j = 0; j < h; j++) {
    const row = j * w;
    for (let i = 0; i < w; i++) {
      const k = row + i;
      if (snap[k] !== 0) continue;
      if ((i > 0 && snap[k - 1] !== 0) || (i < w - 1 && snap[k + 1] !== 0)
        || (j > 0 && snap[k - w] !== 0) || (j < h - 1 && snap[k + w] !== 0)) data[k] = tone;
    }
  }
}

export function steady(prev: number, x: number): number {
  return x >= prev - 0.1 && x < prev + 1.1 ? prev : Math.floor(x);
}
