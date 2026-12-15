// The wall as a tide chart (art bible section 6 "Baked marks"; eblib.py section 7): the stain
// below high water, darker and greener toward low water (one flat step on a machine), the
// limescale crust at the high-water row across wall and machine, older mineral rings under it,
// enamel gauge boards with ticks only. Dry upper-works rooms get rust runs instead. The crust and
// stain are world heights: every room of a row draws them at the same height, far halls included
// (farhalls.ts calls crustAt with its own coordinates). The wet band is not baked: it follows the
// falling line in the composite (ENGINE.md 4.2 item 8). Node-safe, erasable syntax only.
import { H, LAYER, MARK, W, type PaintCtx, type RoomDef } from '../contracts';
import { hash2, vnoise } from '../core/rng';
import { COL, HEIGHT_UNIT, LIN8, SUB, hByte, layerAt, linRgb, subMaterial, MATERIAL } from './materials';

/** The rows of a room's tide chart in room px: crust (high water) and the low line. A drowned
 *  room is stained throughout and has no crust (its high water is above the frame). */
export interface TideRows { crust: number | null; low: number; stainTop: number; drowned: boolean }
export function tideRows(room: RoomDef): TideRows | null {
  if (room.tideLow === null) return null;
  const low = room.tideLow * 5;
  if (room.tideHigh === 'above') return { crust: null, low, stainTop: -40, drowned: true };
  if (room.tideHigh === null) return null;
  const crust = room.tideHigh * 5;
  return { crust, low, stainTop: crust, drowned: false };
}

/** eblib.crust_line in world px: one broken 1 px line with a ragged second row. `yh` is the
 *  high-water row in the same coordinates as `y`. */
export function crustAt(x: number, y: number, yh: number): boolean {
  const xi = Math.floor(x), yi = Math.floor(y);
  const rag = Math.round(0.9 * vnoise(x / 9.0, 0, 21));
  if (yi === yh + rag && hash2(Math.floor(xi / 3), 3, 20) > 0.16) return true;
  return yi === yh + rag + 1 && hash2(Math.floor(xi / 4), 4, 20) > 0.62;
}

/** eblib.mineral_rings: broken 5 px dashes that sag 1 px, at world rows `rows`. */
function ringAt(wx: number, wy: number, rows: readonly number[], seed: number, keep: number): boolean {
  for (let i = 0; i < rows.length; i++) {
    const sag = Math.round(Math.sin(wx / 19.0 + seed + i));
    if (wy === rows[i] + sag && hash2(Math.floor(wx / 5), seed + i, 34) > 1 - keep) return true;
  }
  return false;
}

const TINT = [0.62, 0.95, 0.78] as const;
const MACHINE_STAIN = [0.72, 0.9, 0.8] as const;

function readLin(a: Uint8Array, o: number, out: number[]): void { out[0] = LIN8[a[o]]; out[1] = LIN8[a[o + 1]]; out[2] = LIN8[a[o + 2]]; }
const c3 = [0, 0, 0];

/** Stain, mineral rings and crust over the wall (L1 masonry and fittings except copper) and the
 *  machine (L2). Call after the machine painters, before flora. */
/** A generator since round 2 (PF4): it yields every 45 rows, so no bake step runs past 2 ms. */
export function* paintTideChart(ctx: PaintCtx, room: RoomDef): Generator<number, void, void> {
  const tr = tideRows(room);
  if (!tr) return;
  const alb = ctx.bake.albedo;
  const span = Math.max(1, tr.low - tr.stainTop);
  const rings = tr.drowned
    ? [ctx.oy + 20, ctx.oy + 28]
    : [0.27, 0.52, 0.76].map((f) => ctx.oy + Math.round(tr.crust! + (tr.low - tr.crust!) * f));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (x === 0 && y > 0 && y % 30 === 0) yield 0.62;   // six steps (R13: 2 ms a step)
    const i = y * W + x;
    if (ctx.solid[i]) continue;
    const layer = layerAt(ctx, x, y);
    if (layer !== LAYER.WALL && layer !== LAYER.MACHINE) continue;
    const mat = subMaterial(ctx.substrate[i]);
    if (mat === MATERIAL.COPPER || mat === MATERIAL.NONE) continue;      // "wallish & ~pipe"
    const o = i * 4;
    let changed = false;
    readLin(alb, o, c3);
    if (y > tr.stainTop) {
      if (layer === LAYER.MACHINE) {
        // the stain on flat-graded iron is one step, not a ramp
        c3[0] *= MACHINE_STAIN[0]; c3[1] *= MACHINE_STAIN[1]; c3[2] *= MACHINE_STAIN[2];
      } else {
        const tz = Math.min(1, Math.max(0, (y - tr.stainTop) / span));
        const k = 1 - 0.34 * tz, g = 0.5;
        for (let c = 0; c < 3; c++) c3[c] *= k * ((1 - tz * g) + TINT[c] * tz * g);
      }
      changed = true;
      if (layer === LAYER.WALL && ringAt(ctx.ox + x, ctx.oy + y, rings, 31, 0.5)) {
        for (let c = 0; c < 3; c++) c3[c] = c3[c] * 1.45 + 0.012;
      }
    }
    if (changed) {
      const rgb = linRgb(c3[0], c3[1], c3[2]);
      alb[o] = rgb >> 16; alb[o + 1] = (rgb >> 8) & 255; alb[o + 2] = rgb & 255;
    }
    if (tr.crust !== null && crustAt(ctx.ox + x, ctx.oy + y, ctx.oy + tr.crust)) {
      const rgb = linRgb(COL.CRUST.r, COL.CRUST.g, COL.CRUST.b);
      alb[o] = rgb >> 16; alb[o + 1] = (rgb >> 8) & 255; alb[o + 2] = rgb & 255; alb[o + 3] = hByte(2.5);
      ctx.substrate[i] = (ctx.substrate[i] & SUB.MAT_MASK);                  // limescale: no joint, nothing grows
      if (ctx.bake.mark[o] === 0) ctx.bake.mark[o + 3] |= MARK.SCALE;        // round 2 (R12): the organ's ramp may show it in S; nothing reads it yet
    }
  }
}

/** eblib.rust_runs on brick: vertical runs hanging below row `top` between x0 and x1, each 1 px
 *  column its own length (world-column hashes). Dry rooms have these instead of the stain. */
export function rustRuns(ctx: PaintCtx, seed: number, top: number, length: number, x0: number, x1: number, keep = 0.66): void {
  const alb = ctx.bake.albedo;
  for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, Math.ceil(x1)); x++) {
    const wx = ctx.ox + x;
    if (!(hash2(wx, 1, seed) > keep)) continue;
    const ln = length * (0.35 + 0.65 * hash2(wx, 0, seed));
    for (let y = Math.max(0, Math.floor(top)); y < Math.min(H, top + ln); y++) {
      const i = y * W + x;
      if (ctx.solid[i] || layerAt(ctx, x, y) !== LAYER.WALL || subMaterial(ctx.substrate[i]) !== MATERIAL.BRICK) continue;
      const o = i * 4;
      const rgb = linRgb(LIN8[alb[o]] * 0.62, LIN8[alb[o + 1]] * 0.62, LIN8[alb[o + 2]] * 0.62);
      alb[o] = rgb >> 16; alb[o + 1] = (rgb >> 8) & 255; alb[o + 2] = rgb & 255;
    }
  }
}

/** eblib.gauge_board: a pale enamel staff gauge (stained), ruler ticks down one edge with a longer
 *  tick every second mark. A tick never spans the board, so it never reads as a ladder. Ticks
 *  only: no numerals. Box in room px, x1 and y1 exclusive. */
export function gaugeBoard(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number, stained: boolean, pitch = 5): void {
  const w = x1 - x0;
  const k = stained ? 0.45 : 0.7;
  const board = linRgb(COL.ENAMEL.r * k, COL.ENAMEL.g * k, COL.ENAMEL.b * k);
  const tick = linRgb(COL.TICK.r, COL.TICK.g, COL.TICK.b);
  for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) {
    if (ctx.solid[y * W + x]) continue;
    const m = (((y - y0) % (pitch * 2)) + pitch * 2) % (pitch * 2);
    const t = (m === 2 && x >= x0 + Math.floor(w / 3)) || (m === 2 + pitch && x >= x0 + Math.floor((2 * w) / 3));
    ctx.surface(x, y, t ? tick : board, hByte(2.4), LAYER.WALL);
    ctx.substrate[y * W + x] = SUB.MAT_IRON;                                 // an enamelled plate: nothing grows in its joints
  }
}

/** The master gauge (the Gauge Loft, r20). Round 3 (RULINGS R16 "a gauge is a quadrant with one
 *  pointer"): no full dial and no second hand, so nothing in the frame reads as a clock. A quarter
 *  fan of enamel opening upward from a pivot at its foot, an iron rim on its arc and its two
 *  straight edges, nine ruler ticks along the arc (a longer one every second), and one pointer
 *  from the pivot's boss; no numerals. (cx, cy, r) is the box's centre and half its short side:
 *  the pivot stands at (cx, cy + r) and the fan's radius is 2r, so it fills the box's height. */
export function gaugeDial(ctx: PaintCtx, cx: number, cy: number, r: number): void {
  const face = linRgb(COL.ENAMEL.r * 0.55, COL.ENAMEL.g * 0.55, COL.ENAMEL.b * 0.55);
  const ink = linRgb(COL.TICK.r, COL.TICK.g, COL.TICK.b);
  const rimC = linRgb(COL.IRON.r * 1.6, COL.IRON.g * 1.6, COL.IRON.b * 1.6);
  const px = Math.round(cx), py = Math.round(cy + r), R = 2 * r;
  const HALF = Math.PI / 4, PTR = 0.42;
  for (let y = Math.floor(py - R - 1); y <= py; y++) for (let x = Math.floor(px - R); x <= Math.ceil(px + R); x++) {
    if (x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x]) continue;
    const dx = x - px, up = py - y, d = Math.hypot(dx, up);
    if (d >= R) continue;
    const a = Math.atan2(dx, up);                       // 0 straight up, + to the east
    if (Math.abs(a) > HALF + 0.6 / Math.max(1, d) && d > 2) continue;
    let rgb = face, h = 2.4;
    const edge = d > 2 && Math.abs(a) * d > HALF * d - 1.2;
    if (d >= R - 1.5 || edge) { rgb = rimC; h = 2.8; }
    else {
      let tick = false;
      for (let k = 0; k <= 8 && !tick; k++) {
        const ta = -HALF + (k * 2 * HALF) / 8;
        if (Math.abs(a - ta) * d < 0.6 && d >= R - (k % 2 === 0 ? 5.5 : 3.5)) tick = true;
      }
      const along = dx * Math.sin(PTR) + up * Math.cos(PTR), across = dx * Math.cos(PTR) - up * Math.sin(PTR);
      const pointer = Math.abs(across) < 0.6 && along > 0 && d < R - 2.5;
      if (tick || pointer || d < 2) rgb = ink;
    }
    ctx.surface(x, y, rgb, Math.round(h * HEIGHT_UNIT), LAYER.WALL);
    ctx.substrate[y * W + x] = SUB.MAT_IRON;
  }
}
