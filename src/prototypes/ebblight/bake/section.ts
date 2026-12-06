// Play-plane solids drawn as an engineer's section (art bible pillar 5, section 3; ENGINE.md 4.1
// "Solids"): flat K0 ink, a K2 hatch at 45 degrees every 8 px, cut lines (S1 on walkable edges,
// A2 in the upper works; K3 sides, K2 soffits) and K3 hidden lines. A port of eblib.section_cut
// without its rim light: the outer two rings are lit from the air by the composite, so here they
// carry their unlit colour as a FLOOR exact (the lit colour shows when it is brighter).
// Also the solid mask, depth into wall, signed distance field and normals of the G-buffer.
// Everything is computed on a margin of the world grid round the room, so edges, depths and the
// hatch phase ((wx + wy) % 8) agree across room edges. Node-safe, erasable syntax only.
import {
  COLS, H, LAYER, MARK, P, PAL, ROWS, TILE, TILE_ID, W, WHO,
  type Pal, type RoomDef, type WorldGrid,
} from '../contracts';
import { SUB, type TerrainCtx } from './materials';

export const MARGIN = 16;                       // px of world round the room
export const EW = W + 2 * MARGIN, EH = H + 2 * MARGIN;

// material of a drawn solid pixel in the extended buffer
export const SOLID_KIND = { AIR: 0, MASONRY: 1, IRON: 2, PIPE: 3, DOOR: 4 } as const;

/** World tile -> drawn solid kind. `%` is drawn as masonry with a dashed line; `X` while closed. */
function kindOf(world: WorldGrid, tx: number, ty: number): number {
  const t = world.tile(tx, ty);
  switch (t) {
    case TILE_ID.MASONRY: return SOLID_KIND.MASONRY;
    case TILE_ID.IRON: return SOLID_KIND.IRON;
    case TILE_ID.PIPE: return SOLID_KIND.PIPE;
    case TILE_ID.DOOR: return world.solid(tx, ty, WHO.PLAYER) ? SOLID_KIND.DOOR : SOLID_KIND.AIR;
    default: return SOLID_KIND.AIR;
  }
}

/** The drawn solid kinds of the room and a margin of its neighbours, (W + 2M) x (H + 2M).
 *  `open` (room px boxes, inclusive) are slots the room's props cut into the drawing (a grille
 *  over solid tiles): collision keeps them, the picture shows them open. */
export function solidKinds(world: WorldGrid, room: RoomDef, open: readonly (readonly [number, number, number, number])[], out: Uint8Array): Uint8Array {
  const otx = room.col * COLS, oty = room.row * ROWS;
  for (let ey = 0; ey < EH; ey++) {
    const ty = Math.floor((ey - MARGIN) / TILE) + oty;
    for (let ex = 0; ex < EW; ex++) {
      const tx = Math.floor((ex - MARGIN) / TILE) + otx;
      out[ey * EW + ex] = kindOf(world, tx, ty);
    }
  }
  for (const [x0, y0, x1, y1] of open) {
    for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++)
      for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) out[(y + MARGIN) * EW + x + MARGIN] = SOLID_KIND.AIR;
  }
  return out;
}

/** eblib.depth_in on the extended buffer (4-neighbour erosion count = city-block distance to air
 *  minus one), written for the room's pixels: -1 in air, 0 on the outer ring, capped at 7. */
export function depthIn(kinds: Uint8Array, out: Int8Array, scratch: Int32Array): void {
  const BIG = 1 << 20;
  for (let i = 0; i < EW * EH; i++) scratch[i] = kinds[i] ? BIG : 0;
  for (let y = 0; y < EH; y++) for (let x = 0; x < EW; x++) {
    const i = y * EW + x;
    if (!scratch[i]) continue;
    let v = scratch[i];
    if (x > 0 && scratch[i - 1] + 1 < v) v = scratch[i - 1] + 1;
    if (y > 0 && scratch[i - EW] + 1 < v) v = scratch[i - EW] + 1;
    scratch[i] = v;
  }
  for (let y = EH - 1; y >= 0; y--) for (let x = EW - 1; x >= 0; x--) {
    const i = y * EW + x;
    if (!scratch[i]) continue;
    let v = scratch[i];
    if (x < EW - 1 && scratch[i + 1] + 1 < v) v = scratch[i + 1] + 1;
    if (y < EH - 1 && scratch[i + EW] + 1 < v) v = scratch[i + EW] + 1;
    scratch[i] = v;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = scratch[(y + MARGIN) * EW + x + MARGIN];
    out[y * W + x] = v === 0 ? -1 : Math.min(7, v - 1);
  }
}

/* ---------- signed distance (exact, Felzenszwalb) and normals ---------- */

const INF = 1e20;
function edt1(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array): void {
  let k = 0;
  v[0] = 0; z[0] = -INF; z[1] = INF;
  for (let q = 1; q < n; q++) {
    let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
    k++; v[k] = q; z[k] = s; z[k + 1] = INF;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const dq = q - v[k];
    d[q] = dq * dq + f[v[k]];
  }
}

const N1 = Math.max(EW, EH);
const eF = new Float64Array(N1), eD = new Float64Array(N1), eZ = new Float64Array(N1 + 1), eV = new Int32Array(N1);
const toSolid = new Float64Array(EW * EH), toAir = new Float64Array(EW * EH);

/** Squared distance from every extended pixel to the nearest pixel of the given state
 *  (solid when `solid` is true, else air). */
// Round 2 (PF4): a generator that yields between its column and row passes (no bake step past 2 ms).
function* edt2(kinds: Uint8Array, solid: boolean, out: Float64Array): Generator<void, void, void> {
  for (let i = 0; i < EW * EH; i++) out[i] = (kinds[i] !== 0) === solid ? 0 : INF;
  for (let x = 0; x < EW; x++) {
    for (let y = 0; y < EH; y++) eF[y] = out[y * EW + x];
    edt1(eF, EH, eD, eV, eZ);
    for (let y = 0; y < EH; y++) out[y * EW + x] = eD[y];
  }
  yield;
  for (let y = 0; y < EH; y++) {
    for (let x = 0; x < EW; x++) eF[x] = out[y * EW + x];
    edt1(eF, EW, eD, eV, eZ);
    for (let x = 0; x < EW; x++) out[y * EW + x] = eD[x];
  }
}

/** Signed distance to the play-plane solid edge in px for the extended buffer: air positive,
 *  inside a solid negative, measured between pixel centres less half a pixel. */
export function* signedDistance(kinds: Uint8Array, out: Float32Array): Generator<void, void, void> {
  yield* edt2(kinds, true, toSolid);
  yield;
  yield* edt2(kinds, false, toAir);
  yield;
  for (let i = 0; i < EW * EH; i++) {
    out[i] = kinds[i] ? -(Math.sqrt(toAir[i]) - 0.5) : Math.sqrt(toSolid[i]) - 0.5;
  }
}

/** Unit vector toward open air per room pixel (eblib.normals, r 1.6: minus the gradient of the
 *  blurred solid mask), and where that gradient vanishes (deep in a solid or far out in the air)
 *  the gradient of the signed distance. Writes geom.r, geom.g (128 = 0) and geom.b. */
const blurA = new Float32Array(EW * EH), blurB = new Float32Array(EW * EH);
export function* writeGeom(kinds: Uint8Array, sd: Float32Array, geom: Uint8Array): Generator<void, void, void> {
  const R = 5, sig = 1.6;
  const kern = new Float64Array(2 * R + 1);
  let ks = 0;
  for (let i = -R; i <= R; i++) { kern[i + R] = Math.exp(-0.5 * (i / sig) * (i / sig)); ks += kern[i + R]; }
  for (let i = 0; i < kern.length; i++) kern[i] /= ks;
  const y0 = MARGIN - R - 1, y1 = MARGIN + H + R + 1, x0 = MARGIN - 2, x1 = MARGIN + W + 2;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    let s = 0;
    for (let k = -R; k <= R; k++) s += kern[k + R] * (kinds[y * EW + x + k] ? 1 : 0);
    blurA[y * EW + x] = s;
  }
  yield;
  for (let y = MARGIN - 2; y < MARGIN + H + 2; y++) for (let x = x0; x < x1; x++) {
    let s = 0;
    for (let k = -R; k <= R; k++) s += kern[k + R] * blurA[(y + k) * EW + x];
    blurB[y * EW + x] = s;
  }
  const b = blurB;
  yield;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ex = x + MARGIN, ey = y + MARGIN, e = ey * EW + ex;
    let gx = -(b[e + 1] - b[e - 1]) * 0.5, gy = -(b[e + EW] - b[e - EW]) * 0.5;
    let m = Math.sqrt(gx * gx + gy * gy);
    if (m < 1e-3) {
      gx = (sd[e + 1] - sd[e - 1]) * 0.5; gy = (sd[e + EW] - sd[e - EW]) * 0.5;
      m = Math.sqrt(gx * gx + gy * gy);
    }
    const o = (y * W + x) * 4;
    if (m > 1e-6) { gx /= m; gy /= m; } else { gx = 0; gy = 0; }
    geom[o] = Math.round(128 + 127 * gx);
    geom[o + 1] = Math.round(128 + 127 * gy);
    const s = Math.round(sd[e]);
    geom[o + 2] = 128 + (s < -127 ? -127 : s > 127 ? 127 : s);
  }
}

/* ---------- the section itself ---------- */

const isSolidE = (k: Uint8Array, x: number, y: number): boolean => k[(y + MARGIN) * EW + x + MARGIN] !== 0;

/** Steps from (x, y) to the nearest air pixel straight up, down, left, right; 9 if none in 8. */
function reach(k: Uint8Array, x: number, y: number, dx: number, dy: number): number {
  for (let s = 1; s <= 8; s++) if (!isSolidE(k, x + dx * s, y + dy * s)) return s;
  return 9;
}

/** Write the section of every drawn solid pixel: exact ink, hatch, hidden lines, cut lines, and
 *  rivet heads on iron solids (so `+` growth points beside the gantry have heads to light).
 *  Albedo carries the drawn colour so the albedo view shows the section. */
export function paintSection(ctx: TerrainCtx, kinds: Uint8Array): void {
  const floor: Pal = ctx.upper ? P.A2 : P.S1;
  const { depth, hidden } = ctx;
  const g = ctx.bake.geom, alb = ctx.bake.albedo;
  const nearHidden = (x: number, y: number): boolean => {
    const at = (xx: number, yy: number) => xx >= 0 && yy >= 0 && xx < W && yy < H && hidden[yy * W + xx] === 1 && depth[yy * W + xx] >= 3;
    return at(x, y) || at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1);
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const kind = kinds[(y + MARGIN) * EW + x + MARGIN];
    if (!kind) continue;
    const d = depth[i];
    const wx = ctx.ox + x, wy = ctx.oy + y;
    const iron = kind === SOLID_KIND.IRON || kind === SOLID_KIND.DOOR;
    let col: Pal, flags: number, feature: number = SUB.NONE;
    if (d >= 2) {
      col = P.K0; flags = MARK.KEEP_WET;
      const pitch = iron ? 4 : 8;
      let hatch = d >= 3 && (wx + wy) % pitch === 0;
      if (hidden[i] && d >= 3) col = P.K3;
      else if (hatch && nearHidden(x, y)) hatch = false;
      if (col === P.K0 && hatch) col = P.K2;
      if (iron && d <= 3 && col !== P.K3) {
        // a rivet head 2 x 2 just inside the cut line, every 6 px along the face (world phase)
        const up = reach(kinds, x, y, 0, -1), dn = reach(kinds, x, y, 0, 1);
        const lf = reach(kinds, x, y, -1, 0), rt = reach(kinds, x, y, 1, 0);
        const v = Math.min(up, dn), h = Math.min(lf, rt);
        const along = v <= h ? wx : wy;
        const across = v <= h ? v : h;
        if ((across === 3 || across === 4) && ((along % 6) + 6) % 6 < 2) { col = P.K3; feature = SUB.RIVET; }
      }
    } else {
      flags = MARK.FLOOR;
      const up = !isSolidE(kinds, x, y - 1), dn = !isSolidE(kinds, x, y + 1);
      const lr = !isSolidE(kinds, x - 1, y) || !isSolidE(kinds, x + 1, y);
      col = up ? floor : lr ? P.K3 : dn ? P.K2 : P.K0;
    }
    const o = i * 4;
    ctx.exact(x, y, col, flags);
    const c = PAL[col];
    alb[o] = c >> 16; alb[o + 1] = (c >> 8) & 255; alb[o + 2] = c & 255; alb[o + 3] = 0;
    g[o + 3] = (g[o + 3] & 0xc0) | LAYER.SOLID;
    ctx.substrate[i] = feature | (iron ? SUB.MAT_IRON : SUB.MAT_BRICK);
  }
}

/** Hidden lines for the `%` tiles of the room: a pair of dashed lines along each run, 6 px apart,
 *  as the references draw a pipe that runs on inside the masonry. */
export function pipeTileLines(ctx: TerrainCtx, room: RoomDef): void {
  const at = (tx: number, ty: number) => tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS && room.tiles[ty * COLS + tx] === TILE_ID.PIPE;
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
    if (!at(tx, ty)) continue;
    let hz = 1, vt = 1;                           // the run's length each way decides its axis
    for (let k = tx - 1; at(k, ty); k--) hz++;
    for (let k = tx + 1; at(k, ty); k++) hz++;
    for (let k = ty - 1; at(tx, k); k--) vt++;
    for (let k = ty + 1; at(tx, k); k++) vt++;
    const x0 = tx * TILE, y0 = ty * TILE;
    const mark = (x: number, y: number) => {
      const ph = hz >= vt ? ctx.ox + x : ctx.oy + y;
      if (ph % 7 < 4 && ctx.solid[y * W + x]) ctx.hidden[y * W + x] = 1;
    };
    if (hz >= vt) {
      const ly = at(tx, ty - 1) ? 3 : 2;          // the lower tile of a two-tile band: the second line
      for (let x = x0; x < x0 + TILE; x++) mark(x, y0 + ly);
    } else {
      const lx = at(tx - 1, ty) ? 3 : 2;
      for (let y = y0; y < y0 + TILE; y++) mark(x0 + lx, y);
    }
  }
}
