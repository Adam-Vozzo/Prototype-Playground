// Flora: light is food (art bible section 8, RULINGS R2; eblib.py section 11). Three forms, each
// following the building: seam-glow in mortar joints on brick, rivet-buttons on rivet heads on
// iron, bead-strings hanging from lips. Growth points of the room grid become colonies here:
//   *  seam-glow along the joints within 14 px (eblib.seam_glow over an eblib.blob zone; in a dry
//      upper-works room a run down the wall from the leak instead, ref3_pumphall.seam_colony)
//   +  rivet-buttons on the heads within 16 px (eblib.rivet_buttons with its gaps rule)
//   !  the lip beads at the string's anchor; the string itself is drawn and moved by
//      fx/strings.ts, 20 to 45 px long by hash (stringLength below)
// Every flora pixel is an exact write in mark: r = palette index + 1 (E1, E2, E3), g = site + 1,
// b = the biomass threshold (the pixel shows while site biomass x 255 >= b: a colony shrinks to
// its heart as it is grazed), a = bloom class (E1 and E2 half, E3 full) | KEEP_WET. The albedo
// under it is left alone, so a pixel below its threshold is lit like the wall it grows on.
// Node-safe, erasable syntax only.
import { H, LAYER, MARK, MAX_SITES, P, W, type MarkDef, type RoomBake, type RoomDef, type SiteDef } from '../contracts';
import { fbm, hash2 } from '../core/rng';
import { SUB, MATERIAL, subFeature, subMaterial, layerAt, type TerrainCtx } from './materials';
import { tideRows } from './tidechart';

export const SEAM_REACH = 14;            // R2
export const RIVET_REACH = 16;
export const STRING_MIN = 20, STRING_MAX = 45;

/** The length of the bead-string a `!` anchor hangs, by hash (R2: 20 to 45 px). fx/strings.ts
 *  should use the same rule: hash2(anchor wx, anchor wy, 73). */
export function stringLength(wx: number, wy: number): number {
  return STRING_MIN + Math.floor(hash2(wx, wy, 73) * (STRING_MAX - STRING_MIN + 1));
}

const BLOOM_HALF = 1, BLOOM_FULL = 2;

interface Grow {
  ctx: TerrainCtx;
  site: number;
  cx: number; cy: number;                // room px
  reach: number;
  count: number;
}

/** Write one flora pixel unless another site already holds it. */
function put(g: Grow, x: number, y: number, pal: number): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const m = g.ctx.bake.mark, o = (y * W + x) * 4;
  if (m[o + 1] !== 0 && m[o + 1] !== g.site + 1) return;
  if (m[o + 3] & MARK.FAR_STEP) return;
  const wx = g.ctx.ox + x, wy = g.ctx.oy + y;
  const d = Math.min(1, Math.hypot(x - g.cx, y - g.cy) / g.reach);
  const t = 0.06 + 0.70 * d + 0.16 * hash2(wx, wy, 77);
  if (m[o + 1] === 0) g.count++;
  m[o] = pal + 1;
  m[o + 1] = g.site + 1;
  m[o + 2] = Math.min(240, Math.round(255 * t));
  m[o + 3] = (pal === P.E3 ? BLOOM_FULL : pal === P.E1 || pal === P.E2 ? BLOOM_HALF : 0) | MARK.KEEP_WET;
}

/** A baked grazed disc in a colony: one in most colonies, off the centre (art bible 8: colonies
 *  have gaps; a grazer sits in the hole it ate). */
function biteOf(ctx: TerrainCtx, cx: number, cy: number, salt: number): { x: number; y: number; r: number } | null {
  const wx = ctx.ox + cx, wy = ctx.oy + cy;
  if (hash2(wx, wy, 81 + salt) >= 0.6) return null;
  const a = hash2(wx, wy, 82 + salt) * Math.PI * 2, d = 6 + 3 * hash2(wx, wy, 83 + salt);
  return { x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, r: 6 + 2 * hash2(wx, wy, 84 + salt) };
}
const inBite = (b: { x: number; y: number; r: number } | null, x: number, y: number) => !!b && Math.hypot(x - b.x, y - b.y) < b.r;

/* ---------- seam-glow ---------- */

function jointAt(ctx: TerrainCtx, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= W || y >= H) return false;
  const s = ctx.substrate[y * W + x];
  return subFeature(s) === SUB.JOINT && subMaterial(s) === MATERIAL.BRICK;
}

/** Wall masonry a seam colony may use: a brick or ashlar joint on L1 or L2, not solid. */
function seamGround(ctx: TerrainCtx, x: number, y: number, top: number): boolean {
  if (y <= top || !jointAt(ctx, x, y)) return false;
  const i = y * W + x;
  if (ctx.solid[i]) return false;
  const l = layerAt(ctx, x, y);
  return l === LAYER.WALL || l === LAYER.MACHINE;
}

/** eblib.seam_glow on one pixel: beads every second joint pixel, a brighter third, 2 x 2 buds at
 *  joint crossings. `keep` is the chance a run of joint carries beads. */
function seamPixel(g: Grow, x: number, y: number, keep: number, budRate: number, zone: (x: number, y: number) => boolean,
  bite: { x: number; y: number; r: number } | null): void {
  const ctx = g.ctx, wx = ctx.ox + x, wy = ctx.oy + y, seed = 51;
  const bed = jointAt(ctx, x - 1, y) || jointAt(ctx, x + 1, y);
  const perp = jointAt(ctx, x, y - 1) || jointAt(ctx, x, y + 1);
  if (bed && perp && hash2(wx, wy, seed + 2) < budRate * keep) {
    for (const [dx, dy] of [[0, 0], [0, -1], [1, 0], [1, -1]]) {
      if (zone(x + dx, y + dy) && !inBite(bite, x + dx, y + dy)) put(g, x + dx, y + dy, P.E3);
    }
    return;
  }
  if (inBite(bite, x, y)) return;
  const isBed = bed || !perp;
  const on = isBed ? hash2(Math.floor(wx / 4), wy, seed) < keep && (wx & 1) === 0
    : hash2(wx, Math.floor(wy / 3), seed + 1) < keep * 0.9 && (wy & 1) === 1;
  if (!on) return;
  const m = ctx.bake.mark[(y * W + x) * 4];
  if (m === P.E3 + 1) return;                    // a bud already sits here
  put(g, x, y, hash2(wx, wy, seed + 3) < 0.34 ? P.E2 : P.E1);
}

/** A colony round one `*` in a wet room: an eblib.blob zone (an ellipse broken by fbm), densest
 *  at its heart (keep = clip(1.3 - d, 0.25, 1)). */
function seamBlob(g: Grow, top: number, salt: number): void {
  const ctx = g.ctx, rx = 15, ry = 10;
  const bite = biteOf(ctx, g.cx, g.cy, salt);
  const zone = (x: number, y: number): boolean => {
    if (!seamGround(ctx, x, y, top)) return false;
    if (Math.hypot(x - g.cx, y - g.cy) > SEAM_REACH) return false;
    const u = (x - g.cx) / rx, v = (y - g.cy) / ry, d = u * u + v * v;
    return fbm((ctx.ox + x) / 11.0, (ctx.oy + y) / 9.0, 62 + salt) + 0.55 * (1 - d) > 0.92;
  };
  for (let y = Math.floor(g.cy - SEAM_REACH); y <= g.cy + SEAM_REACH; y++) for (let x = Math.floor(g.cx - SEAM_REACH); x <= g.cx + SEAM_REACH; x++) {
    if (!zone(x, y)) continue;
    const u = (x - g.cx) / rx, v = (y - g.cy) / ry;
    const keep = Math.min(1, Math.max(0.25, 1.3 - (u * u + v * v)));
    seamPixel(g, x, y, keep, 0.3, zone, bite);
  }
}

/** A dry room's colony round one `*`: where water from the leak runs down the brick (along a bed
 *  joint to the next perpend, down a course, and on: ref3_pumphall.joint_paths), seam-glow in a
 *  ragged band round the path, thinning to nothing 2 px to either side (seam_colony). */
function seamTrickle(g: Grow, salt: number): void {
  const ctx = g.ctx, B = 24, N = 2 * B + 1;
  const path = new Uint8Array(N * N);
  const bx = Math.round(g.cx) - B, by = Math.round(g.cy) - B;
  const wx0 = ctx.ox + Math.round(g.cx), wy0 = ctx.oy + Math.round(g.cy);
  const starts: [number, number][] = [[-2, 3], [3, 2]];
  for (let s = 0; s < starts.length; s++) {
    let x = wx0 + starts[s][0], y = wy0 - (wy0 % 5);
    for (let c = 0; c < starts[s][1]; c++) {
      const xo = (Math.floor(y / 5) & 1) * 5;
      const step = hash2(s + salt * 7, c, 51) < 0.5 ? 1 : -1;
      let xn = x + step;
      while ((((xn + xo) % 10) + 10) % 10 !== 0) xn += step;
      for (let k = Math.min(x, xn); k <= Math.max(x, xn); k++) setP(path, k - ctx.ox - bx, y - ctx.oy - by, N);
      for (let k = 0; k < 5; k++) setP(path, xn - ctx.ox - bx, y + k - ctx.oy - by, N);
      x = xn; y += 5;
    }
  }
  // blur sigma 2.2 (separable, radius 7)
  const sig = 2.2, R = 7, kern: number[] = [];
  let ks = 0;
  for (let i = -R; i <= R; i++) { const v = Math.exp(-0.5 * (i / sig) * (i / sig)); kern.push(v); ks += v; }
  const a = new Float32Array(N * N), soft = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let s = 0;
    for (let k = -R; k <= R; k++) { const xx = x + k; if (xx >= 0 && xx < N) s += kern[k + R] * path[y * N + xx]; }
    a[y * N + x] = s / ks;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let s = 0;
    for (let k = -R; k <= R; k++) { const yy = y + k; if (yy >= 0 && yy < N) s += kern[k + R] * a[yy * N + x]; }
    soft[y * N + x] = s / ks;
  }
  const peak = 1 / (Math.sqrt(2 * Math.PI) * sig);
  const bite = biteOf(ctx, g.cx, g.cy + 6, salt);
  const zone = (x: number, y: number): boolean => {
    const lx = x - bx, ly = y - by;
    if (lx < 0 || ly < 0 || lx >= N || ly >= N) return false;
    return soft[ly * N + lx] > 0.22 * peak && seamGround(ctx, x, y, -1);
  };
  for (let ly = 0; ly < N; ly++) for (let lx = 0; lx < N; lx++) {
    const x = bx + lx, y = by + ly;
    if (!zone(x, y)) continue;
    const keep = Math.min(0.85, Math.max(0.12, soft[ly * N + lx] / (1.1 * peak)))
      * Math.min(1, Math.max(0.25, 0.2 + 1.3 * fbm((ctx.ox + x) / 8.0, (ctx.oy + y) / 6.0, 60)));
    seamPixel(g, x, y, keep, 0.22, zone, bite);
  }
}
function setP(a: Uint8Array, x: number, y: number, n: number): void { if (x >= 0 && y >= 0 && x < n && y < n) a[y * n + x] = 1; }

/* ---------- rivet-buttons ---------- */

function rivetAt(ctx: TerrainCtx, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < W && y < H && subFeature(ctx.substrate[y * W + x]) === SUB.RIVET;
}

/** eblib.rivet_buttons round one `+`. A head is a run of rivet pixels; its origin is the pixel
 *  with no rivet to its left or above, and every hash is taken at the origin's world px. Gaps:
 *  heads in threes (6 px lattice) with one of each three bare and a third of the threes bare
 *  altogether, so a row never reads as indicator lights; two neighbours never both bloom. */
function rivetColony(g: Grow, top: number, salt: number): void {
  const ctx = g.ctx, seed = 55, R = RIVET_REACH + 2;
  const bite = biteOf(ctx, g.cx, g.cy, salt);
  const lit: { x: number; y: number; w: number; h: number }[] = [];
  for (let y = Math.max(0, Math.floor(g.cy - R)); y <= Math.min(H - 1, g.cy + R); y++) {
    for (let x = Math.max(0, Math.floor(g.cx - R)); x <= Math.min(W - 1, g.cx + R); x++) {
      if (!rivetAt(ctx, x, y) || rivetAt(ctx, x - 1, y) || rivetAt(ctx, x, y - 1)) continue;
      if (y <= top) continue;
      const d = Math.hypot(x - g.cx, y - g.cy);
      if (d > RIVET_REACH || inBite(bite, x, y)) continue;
      const wx = ctx.ox + x, wy = ctx.oy + y;
      const dens = Math.min(1, Math.max(0, 1.5 * Math.exp(-((d / 12) ** 2)) * (0.6 + 0.8 * fbm(wx / 9.0, wy / 9.0, 66))));
      if (!(hash2(wx, wy, seed) < dens)) continue;
      const ix = Math.floor(wx / 6), iy = Math.floor(wy / 6), gx = Math.floor(ix / 3), gy = Math.floor(iy / 3);
      if (ix % 3 === Math.floor(hash2(gx, gy, seed + 11) * 3) || iy % 3 === Math.floor(hash2(gx, gy, seed + 12) * 3)) continue;
      // the head's pixels
      const head: [number, number][] = [];
      for (let yy = y; yy < y + 4 && rivetAt(ctx, x, yy); yy++) for (let xx = x; xx < x + 4 && rivetAt(ctx, xx, yy); xx++) head.push([xx, yy]);
      const big = hash2(wx, wy, seed + 4) < 0.5 && (ix + iy) % 2 === 0;
      const spent = !big && hash2(wx, wy, 59) < 0.36;
      const hot = big || hash2(wx, wy, seed + 6) < 0.5;
      // round 3 (AD5, R16 "growth is beaded seams, not columns of lamps"): a head that is neither
      // big nor hot is a bead, not a lamp: one E2 pixel on its origin and
      // E1 on the rest of the head: a dim bead with one bright pixel, never a lamp (ref-1's beads on
      // the gate's rivet rows), and as many emitter pixels as round 2's head
      if (spent) for (const [hx, hy] of head) put(g, hx, hy, P.E1);
      else if (hot) { for (const [hx, hy] of head) put(g, hx, hy, P.E2); put(g, x, y, P.E3); }
      else {
        put(g, x, y, P.E2);
        for (const [hx, hy] of head) if (hx !== x || hy !== y) put(g, hx, hy, P.E1);
      }
      lit.push({ x, y, w: head.reduce((a, h) => Math.max(a, h[0] - x + 1), 1), h: head.reduce((a, h) => Math.max(a, h[1] - y + 1), 1) });
      if (big) {
        for (const [hx, hy] of head) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const bx = hx + dx, by = hy + dy;
          if (bx < 0 || by < 0 || bx >= W || by >= H || rivetAt(ctx, bx, by) || inBite(bite, bx, by)) continue;
          if (layerAt(ctx, bx, by) === LAYER.FAR) continue;
          put(g, bx, by, P.E1);
        }
      }
    }
  }
  seamBeads(g, lit, bite);
}

/** Round 2 (AD5): dim beads fill the seam between two lit heads of one rivet row (ref-2's dotted
 *  rows on the volute): E1 on every second pixel of the gap, on the plate the heads sit on, where
 *  the heads are 14 px apart or less (one bare head between). The beads keep the colony's own thresholds (they go first as
 *  it is grazed, being farther from the heart than nothing: put() takes the distance).
 *  Round 3 (AD5): every grown head joins the seam, lamps, beads and spent heads alike, so a rivet
 *  row is a beaded seam with a lamp here and there. */
/** Round 3: the widest gap a seam of beads bridges between two grown heads of one row (two bare
 *  heads between at the 6 px pitch). */
const SEAM_GAP = 20;
function seamBeads(g: Grow, lit: readonly { x: number; y: number; w: number; h: number }[], bite: { x: number; y: number; r: number } | null): void {
  const ctx = g.ctx;
  const bead = (x: number, y: number): void => {
    if (x < 0 || y < 0 || x >= W || y >= H || rivetAt(ctx, x, y) || inBite(bite, x, y)) return;
    if (ctx.solid[y * W + x] || layerAt(ctx, x, y) !== LAYER.MACHINE) return;
    if (((ctx.ox + x + ctx.oy + y) & 1) !== 0) return;
    if (ctx.bake.mark[(y * W + x) * 4 + 1] !== 0) return;
    put(g, x, y, P.E1);
  };
  for (const a of lit) for (const b of lit) {
    if (b === a) continue;
    const yc = a.y + (a.h >> 1), xc = a.x + (a.w >> 1);
    if (Math.abs(b.y - a.y) <= 1 && b.x > a.x + a.w && b.x - (a.x + a.w) <= SEAM_GAP) {
      for (let x = a.x + a.w; x < b.x; x++) bead(x, yc);
    } else if (Math.abs(b.x - a.x) <= 1 && b.y > a.y + a.h && b.y - (a.y + a.h) <= SEAM_GAP) {
      for (let y = a.y + a.h; y < b.y; y++) bead(xc, y);
    }
  }
}

/** Round 3 (AD5; RULINGS R16, art bible 8: "two neighbours never both bloom"). After every colony
 *  is grown, the lamps (heads with 3 px or more of E2/E3) are walked along each rivet row and
 *  column, across colonies: a lamp is dimmed to a bead (its origin E2, the rest E1) when the last
 *  lamp kept is 8 px or less before it (two neighbours at the 6 px pitch), or when it would make a
 *  third in a line whose gaps are 14 px or less (three lamps in a row never happen, whatever bare
 *  heads stand between). The pixels keep their sites and thresholds, so the sim's counts and the
 *  emitter pixels are unchanged: only bright lamps become dim beads. */
function breakLampRows(ctx: TerrainCtx): void {
  const m = ctx.bake.mark;
  const isE = (o: number) => m[o] === P.E2 + 1 || m[o] === P.E3 + 1;
  const lamps: { x: number; y: number; cx: number; cy: number; px: number[] }[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!rivetAt(ctx, x, y) || rivetAt(ctx, x - 1, y) || rivetAt(ctx, x, y - 1)) continue;
    const px: number[] = [];
    let n = 0, sx = 0, sy = 0;
    for (let yy = y; yy < y + 4 && rivetAt(ctx, x, yy); yy++) for (let xx = x; xx < x + 4 && rivetAt(ctx, xx, yy); xx++) {
      const o = (yy * W + xx) * 4;
      px.push(o);
      if (isE(o)) { n++; sx += xx; sy += yy; }
    }
    if (n >= 3) lamps.push({ x, y, cx: sx / n, cy: sy / n, px });
  }
  const dim = new Set<number>();
  const walk = (axis: 0 | 1): void => {
    const live = lamps.filter((_, i) => !dim.has(i)).map((l) => lamps.indexOf(l));
    const key = (i: number) => (axis === 0 ? lamps[i].cy : lamps[i].cx);
    const pos = (i: number) => (axis === 0 ? lamps[i].cx : lamps[i].cy);
    const done = new Set<number>();
    for (const i of live) {
      if (done.has(i)) continue;
      const line = live.filter((j) => Math.abs(key(j) - key(i)) <= 1).sort((a, b) => pos(a) - pos(b));
      for (const j of line) done.add(j);
      const kept: number[] = [];
      for (const j of line) {
        const n = kept.length;
        const a = n > 0 ? pos(j) - pos(kept[n - 1]) : 99;
        const b = n > 1 ? pos(kept[n - 1]) - pos(kept[n - 2]) : 99;
        if (a <= 8 || (a <= 14 && b <= 14)) dim.add(j); else kept.push(j);
      }
    }
  };
  walk(0); walk(1);
  for (const i of dim) {
    const l = lamps[i];
    l.px.forEach((o, k) => {
      if (m[o + 1] === 0) return;
      const pal = k === 0 ? P.E2 : P.E1;
      if (m[o] === 0 || m[o] - 1 < P.E1 || m[o] - 1 > P.E3) return;
      m[o] = pal + 1;
      m[o + 3] = (m[o + 3] & ~MARK.BLOOM_MASK) | BLOOM_HALF;
    });
  }
}

/* ---------- bead-string anchors ---------- */

/** The lip beads round a `!` anchor in a wet room: two or three dim beads on every second pixel
 *  of the soffit (or of the floor, for a string that floats up), broken by hash. A dry room's
 *  strings hang alone below their leak (R11): no beads on the lip. */
function lipBeads(g: Grow, tx: number, ty: number): void {
  const ctx = g.ctx;
  if (ctx.upper) return;
  const above = ty > 0 && ctx.solid[(ty * 5 - 1) * W + tx * 5 + 2] === 1;
  const machineAbove = ty > 0 && layerAt(ctx, tx * 5 + 2, ty * 5 - 1) === LAYER.MACHINE;
  // round 2 (AD5): a string under a painted machine's lower edge a pixel or two above its tile (r11's
  // leaf ends at y 118 over a row-24 anchor) has its beads on that lip
  let lip = -1;
  for (let k = 2; k <= 3 && !above && !machineAbove; k++) {
    if (ty * 5 - k >= 0 && layerAt(ctx, tx * 5 + 2, ty * 5 - k) === LAYER.MACHINE) { lip = ty * 5 - k + 1; break; }
  }
  // round 3 (R15): a string standing on a machine's crown (validator rule 5) has its beads on the
  // machine's painted top edge, up to 5 px under its tile
  const below = ty * 5 + 5 < H && ctx.solid[(ty * 5 + 5) * W + tx * 5 + 2] === 1;
  for (let k = 0; k <= 5 && lip < 0 && !above && !machineAbove && !below; k++) {
    const yy = ty * 5 + 4 + k;
    if (yy < H && layerAt(ctx, tx * 5 + 2, yy) === LAYER.MACHINE) lip = yy;
  }
  const y = lip >= 0 ? lip : above || machineAbove || ty === 0 ? ty * 5 : ty * 5 + 4;
  for (let x = tx * 5 - 1; x <= tx * 5 + 5; x++) {
    if (x < 0 || x >= W) continue;
    const wx = ctx.ox + x;
    if ((wx & 1) !== 0 || !(hash2(Math.floor(wx / 3), 9, 57) > 0.3)) continue;
    if (ctx.solid[y * W + x]) continue;
    put(g, x, y, P.E1);
  }
}

/* ---------- the colonies of a room ---------- */

/** Site kind of a mark, or null. */
function siteKind(m: MarkDef): SiteDef['kind'] | null {
  return m.kind === 'seam' ? 'seam' : m.kind === 'rivet' ? 'rivet' : m.kind === 'string' ? 'string' : null;
}

/** Grow every growth point of the room into its colony; returns the sites (at most MAX_SITES). */
/** A generator since round 2 (PF4): it yields after every 8 sites, so no bake step runs past 2 ms;
 *  its return value is the site list. */
export function* growFlora(ctx: TerrainCtx, room: RoomDef): Generator<number, SiteDef[], void> {
  const tr = tideRows(room);
  // In tidal rooms nothing grows above the crust (art bible 8): 4 px below it.
  const top = tr && tr.crust !== null ? tr.crust + 4 : -1;
  const dry = room.row === 0;
  const sites: SiteDef[] = [];
  const pools = room.pools;
  for (const m of room.marks) {
    const kind = siteKind(m);
    if (!kind || sites.length >= MAX_SITES) continue;
    const index = sites.length;
    let group = 0, best = Infinity;
    for (let p = 0; p < pools.length && p < 3; p++) {
      const d = Math.hypot(pools[p].tx - m.tx, pools[p].ty - m.ty);
      if (d < best) { best = d; group = p; }
    }
    const g: Grow = { ctx, site: index, cx: m.tx * 5 + 2, cy: m.ty * 5 + 2, reach: SEAM_REACH, count: 0 };
    if (kind === 'seam') {
      if (dry) seamTrickle(g, index); else seamBlob(g, top, index);
    } else if (kind === 'rivet') {
      g.reach = RIVET_REACH;
      rivetColony(g, top, index);
    } else {
      g.reach = 8;
      lipBeads(g, m.tx, m.ty);
      const len = stringLength(ctx.ox + m.tx * 5 + 2, ctx.oy + m.ty * 5);
      g.count += Math.floor(len / 4) + 1;          // the beads and hot tip fx/strings.ts draws
    }
    sites.push({ index, kind, tx: m.tx, ty: m.ty, group, pixels: g.count });
    if (sites.length % 8 === 0) yield 0.85;
  }
  yield 0.9;
  breakLampRows(ctx);
  return sites;
}

/** A grazed disc: every flora pixel in it needs full biomass to show again (thresholds raised to
 *  255), so a feeding grazer sits in the hole it ate until the site regrows. */
export function stampBite(bake: RoomBake, x: number, y: number, r: number): void {
  const m = bake.mark;
  let hit = false;
  for (let py = Math.max(0, Math.floor(y - r)); py <= Math.min(H - 1, Math.ceil(y + r)); py++) {
    for (let px = Math.max(0, Math.floor(x - r)); px <= Math.min(W - 1, Math.ceil(x + r)); px++) {
      if ((px - x) * (px - x) + (py - y) * (py - y) >= r * r) continue;
      const o = (py * W + px) * 4;
      if (m[o + 1] === 0 || (m[o + 3] & MARK.FAR_STEP)) continue;
      m[o + 2] = 255;
      hit = true;
    }
  }
  if (hit) bake.dirty |= 8;    // DIRTY.MARK
}

/* ---------- a colony seeded in play (round 2 polish, A2: RULINGS R13, contracts Baker.sprout) ---------- */

/** How far a sprout's first colony reaches (px from the tile's centre): one small colony, smaller
 *  than any baked one, so a light-fall reads as a beginning and not as a new pool of food. */
export const SPROUT_REACH = { seam: 7, rivet: 8 } as const;

/** Paint a colony seeded in play on a finished bake: exact E pixels in `mark` with the site's
 *  index and the usual biomass thresholds, on the substrate the bake kept (brick joints for a seam,
 *  rivet heads for a rivet). Nothing above the crust (+4 px), on a far step, in a solid or on
 *  another site's pixels. Returns the pixels painted (0: nothing could grow there). */
export function growSprout(room: RoomDef, bake: RoomBake, site: SiteDef): number {
  const ox = room.col * W, oy = room.row * H;
  const solid = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) solid[i] = (bake.geom[i * 4 + 3] & 0x07) === LAYER.SOLID ? 1 : 0;
  // only what put(), the seam and rivet helpers read: mark, substrate, solid, geom (layerAt), origin
  const ctx = { room, ox, oy, bake, solid, substrate: bake.substrate, upper: room.row === 0 } as unknown as TerrainCtx;
  const tr = tideRows(room);
  const top = tr && tr.crust !== null ? tr.crust + 4 : -1;
  const cx = site.tx * 5 + 2, cy = site.ty * 5 + 2;
  const g: Grow = { ctx, site: site.index, cx, cy, reach: SPROUT_REACH.seam, count: 0 };
  if (site.kind === 'rivet') {
    // the heads within reach, nearest first; two at most, the nearest hot, the next spent or dim
    g.reach = SPROUT_REACH.rivet;
    const heads: { x: number; y: number; d: number }[] = [];
    const R = SPROUT_REACH.rivet;
    for (let y = Math.max(0, cy - R); y <= Math.min(H - 1, cy + R); y++) for (let x = Math.max(0, cx - R); x <= Math.min(W - 1, cx + R); x++) {
      if (!rivetAt(ctx, x, y) || rivetAt(ctx, x - 1, y) || rivetAt(ctx, x, y - 1) || y <= top) continue;
      const d = Math.hypot(x - cx, y - cy);
      if (d <= R && bake.mark[(y * W + x) * 4 + 1] === 0) heads.push({ x, y, d });   // a head no colony holds yet
    }
    heads.sort((a, b) => a.d - b.d);
    for (let k = 0; k < heads.length && k < 2; k++) {
      const { x, y } = heads[k];
      for (let yy = y; yy < y + 4 && rivetAt(ctx, x, yy); yy++) for (let xx = x; xx < x + 4 && rivetAt(ctx, xx, yy); xx++) put(g, xx, yy, k === 0 ? P.E2 : P.E1);
      if (k === 0) put(g, x, y, P.E3);
    }
    breakLampRows(ctx);
  } else {
    // a small seam blob: the joints round the tile, densest at the heart, no bite (it is new)
    const rx = 7, ry = 5;
    const zone = (x: number, y: number): boolean => {
      if (!seamGround(ctx, x, y, top)) return false;
      if (Math.hypot(x - cx, y - cy) > SPROUT_REACH.seam) return false;
      const u = (x - cx) / rx, v = (y - cy) / ry;
      return fbm((ox + x) / 7.0, (oy + y) / 6.0, 64) + 0.7 * (1 - (u * u + v * v)) > 0.92;
    };
    for (let y = cy - SPROUT_REACH.seam; y <= cy + SPROUT_REACH.seam; y++) for (let x = cx - SPROUT_REACH.seam; x <= cx + SPROUT_REACH.seam; x++) {
      if (!zone(x, y)) continue;
      const u = (x - cx) / rx, v = (y - cy) / ry;
      seamPixel(g, x, y, Math.min(1, Math.max(0.35, 1.3 - (u * u + v * v))), 0.3, zone, null);
    }
  }
  return g.count;
}
