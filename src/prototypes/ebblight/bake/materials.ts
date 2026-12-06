// Materials of the terrain bake (ENGINE.md 1 and 2.2): brick, ashlar, plate iron, rivets, copper
// pipe, limescale. Ports of eblib.py section 6 (brick_wall, ashlar, iron, rivets_along,
// verdigris_pipe) with their constants. Every noise, course and dash phase is taken from world
// pixels (ctx.ox + x, ctx.oy + y), so walls meet across room edges.
//
// Also the colour and substrate helpers every bake file shares. Machine painters (assignment 4)
// may import anything exported here (ENGINE.md 1, "Rules for every file").
// Node-safe: no DOM, erasable syntax only. Allocation-free per pixel.
import { H, LAYER, MARK, P, PAL, W, type PaintCtx, type Pal } from '../contracts';
import { fbm, hash2 } from '../core/rng';

/* ---------- substrate: what the back plane is made of, per pixel (RULINGS R2) ---------- */

// One byte per pixel in PaintCtx.substrate. Bits 0-1 are the contract's feature (where flora may
// grow): 0 none, 1 mortar joint, 2 rivet head, 3 lip or soffit edge. Bits 2-3 are the material
// class R2 asks for: 0 none (an opening or far hall), 1 brick (any masonry: brick, ashlar),
// 2 iron, 3 copper. Write both with `setSub`, read them with `subFeature` / `subMaterial`.
// The packing is in the contract since round 2 (`RoomBake.substrate`, which is this same array:
// the bake keeps it, so growth seeded in play can read the back plane).
export const SUB = {
  NONE: 0, JOINT: 1, RIVET: 2, LIP: 3, FEATURE_MASK: 0x03,
  MAT_NONE: 0x00, MAT_BRICK: 0x04, MAT_IRON: 0x08, MAT_COPPER: 0x0c, MAT_MASK: 0x0c,
} as const;
export const MATERIAL = { NONE: 0, BRICK: 1, IRON: 2, COPPER: 3 } as const;

export function setSub(ctx: PaintCtx, x: number, y: number, feature: number, mat: number): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  ctx.substrate[y * W + x] = (feature & SUB.FEATURE_MASK) | (mat & SUB.MAT_MASK);
}
export const subFeature = (v: number): number => v & SUB.FEATURE_MASK;
export const subMaterial = (v: number): number => (v & SUB.MAT_MASK) >> 2;

/* ---------- height: eblib's hmap units to the albedo.a byte ---------- */

// eblib heights: 0 joint, 1 face, 2 and up raised fittings (pipe 2.0, crust 2.5, rivet 3.2).
// albedo.a = height x 64, clamped to 255.
export const HEIGHT_UNIT = 64;
export const hByte = (h: number): number => (h <= 0 ? 0 : h >= 3.98 ? 255 : Math.round(h * HEIGHT_UNIT));

/* ---------- colour: eblib works in linear light, albedo bytes are sRGB ---------- */

export function s2l(c: number): number { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
export function l2s(c: number): number {
  const v = c < 0 ? 0 : c > 1 ? 1 : c;
  return v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
}
/** sRGB byte -> linear, as a table. */
export const LIN8 = new Float32Array(256);
for (let i = 0; i < 256; i++) LIN8[i] = s2l(i / 255);

/** A linear colour, as eblib.lin('#rrggbb'). */
export interface Lin { r: number; g: number; b: number }
export function hexLin(rgb: number): Lin { return { r: LIN8[rgb >> 16], g: LIN8[(rgb >> 8) & 255], b: LIN8[rgb & 255] }; }
export function palLin(p: Pal): Lin { return hexLin(PAL[p]); }
/** Linear 0..1 -> sRGB byte, as a table of 65536 steps (exact to the byte everywhere). */
const ENC = new Uint8Array(65536);
for (let i = 0; i < 65536; i++) ENC[i] = (l2s(i / 65535) * 255 + 0.5) | 0;
export function encByte(c: number): number { return ENC[c <= 0 ? 0 : c >= 1 ? 65535 : (c * 65535 + 0.5) | 0]; }
/** Linear r, g, b -> 0xRRGGBB sRGB, rounded as eblib.save does (x 255 + 0.5). */
export function linRgb(r: number, g: number, b: number): number {
  return (encByte(r) << 16) | (encByte(g) << 8) | encByte(b);
}

// Material colours of eblib.py section 6 and the reference scripts.
export const COL = {
  BRICK_A: hexLin(0x874032), BRICK_B: hexLin(0xa05538),
  ASHLAR: hexLin(0x8f8f80),
  IRON: hexLin(0x59656b), RUST: hexLin(0x6b4a36), IRON_UPPER: hexLin(0x66503f),
  COPPER: hexLin(0x3f9a7c), FLANGE: hexLin(0x4fae8c),
  CRUST: hexLin(0xd6d8c0),
  ENAMEL: hexLin(0xd9dccb), TICK: hexLin(0x20262a),
} as const;

/* ---------- the internal paint context the terrain baker hands out ---------- */

// PaintCtx is the contract. The baker's own context carries a few more buffers the bake files
// share; these helpers read them when they are there and fall back to the contract when not.
export interface TerrainCtx extends PaintCtx {
  readonly depth: Int8Array;        // W * H: depth into a solid, 0 on the outer ring (eblib.depth_in, 4-neighbour), -1 in air
  readonly hidden: Uint8Array;      // W * H: 1 = engineer's hidden line, drawn by the section stage
  readonly opening: Uint8Array;     // W * H: 1 = the back wall is open here (arch, bay): far halls
  readonly claimed: Uint8Array;     // W * H: 1 = a prop has painted this pixel (after the base wall)
  readonly upper: boolean;          // the upper works: ash cut line, no tide chart
}
export function asTerrain(ctx: PaintCtx): TerrainCtx | null {
  return (ctx as Partial<TerrainCtx>).depth instanceof Int8Array ? (ctx as TerrainCtx) : null;
}

/** The layer bits a pixel already carries (geom.a & LAYER_MASK). */
export function layerAt(ctx: PaintCtx, x: number, y: number): number { return ctx.bake.geom[(y * W + x) * 4 + 3] & 0x07; }

function clampBox(x0: number, y0: number, x1: number, y1: number): [number, number, number, number] {
  return [
    Math.max(0, Math.floor(Math.min(x0, x1))), Math.max(0, Math.floor(Math.min(y0, y1))),
    Math.min(W - 1, Math.floor(Math.max(x0, x1))), Math.min(H - 1, Math.floor(Math.max(y0, y1))),
  ];
}

/* ---------- brick and ashlar (eblib.brick_wall, eblib.ashlar) ---------- */

export interface Joint { mortar: boolean; bed: boolean; perp: boolean; hash: number }
const J: Joint = { mortar: false, bed: false, perp: false, hash: 0 };

/** Running bond in world px: bricks bw x bh, half a brick offset every second course. Fills the
 *  shared Joint record (no allocation) and returns it. */
export function bond(wx: number, wy: number, bw: number, bh: number, seed: number): Joint {
  const row = Math.floor(wy / bh);
  const xo = (row & 1) * (bw >> 1);
  const col = Math.floor((wx + xo) / bw);
  const lx = wx + xo - col * bw, ly = wy - row * bh;
  J.bed = ly === 0; J.perp = lx === 0; J.mortar = J.bed || J.perp;
  J.hash = hash2(col, row, seed);
  return J;
}

/** Linear albedo of brick at a world pixel (eblib.brick_wall defaults); writes into `out`. */
export function brickAt(wx: number, wy: number, out: Lin, seed = 1): Joint {
  const j = bond(wx, wy, 10, 5, seed);
  const f = j.hash > 0.72 ? COL.BRICK_B : COL.BRICK_A;
  let k = 0.80 + 0.40 * j.hash;
  if (j.mortar) k *= 0.5;
  out.r = f.r * k; out.g = f.g * k; out.b = f.b * k;
  return j;
}

/** Linear albedo of ashlar (eblib.ashlar, as the references call it: 15 x 10 blocks). */
export function ashlarAt(wx: number, wy: number, out: Lin, bw = 15, bh = 10, seed = 5): Joint {
  const j = bond(wx, wy, bw, bh, seed);
  let k = 0.85 + 0.3 * j.hash;
  if (j.mortar) k *= 0.45;
  out.r = COL.ASHLAR.r * k; out.g = COL.ASHLAR.g * k; out.b = COL.ASHLAR.b * k;
  return j;
}

const tmp: Lin = { r: 0, g: 0, b: 0 };

/** Paint the back wall in brick over a room box (inclusive), on `layer`. Joints go to the
 *  substrate as mortar on brick. Solid pixels are left to the section. */
export function paintBrick(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number, layer: number = LAYER.WALL): void {
  const [xa, ya, xb, yb] = clampBox(x0, y0, x1, y1);
  for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
    if (ctx.solid[y * W + x]) continue;
    const j = brickAt(ctx.ox + x, ctx.oy + y, tmp);
    ctx.surface(x, y, linRgb(tmp.r, tmp.g, tmp.b), j.mortar ? 0 : HEIGHT_UNIT, layer);
    setSub(ctx, x, y, j.mortar ? SUB.JOINT : SUB.NONE, SUB.MAT_BRICK);
  }
}

/** Paint dressed stone (piers, lintels, arch rings) where `inside(x, y)` holds within a box. */
export function paintAshlar(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number, layer: number,
  inside: ((x: number, y: number) => boolean) | null, bw = 15, bh = 10, seed = 5, k = 1): void {
  const [xa, ya, xb, yb] = clampBox(x0, y0, x1, y1);
  for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
    if (ctx.solid[y * W + x]) continue;
    if (inside && !inside(x, y)) continue;
    const j = ashlarAt(ctx.ox + x, ctx.oy + y, tmp, bw, bh, seed);
    ctx.surface(x, y, linRgb(tmp.r * k, tmp.g * k, tmp.b * k), j.mortar ? hByte(0.3) : hByte(1.5), layer);
    setSub(ctx, x, y, j.mortar ? SUB.JOINT : SUB.NONE, SUB.MAT_BRICK);
  }
}

/* ---------- plate iron, rivets, copper (eblib.iron, rivets_along, verdigris_pipe) ---------- */

/** Linear albedo of plate iron at a world pixel: near-neutral grey in two flat steps with vertical
 *  rust runs, never blotches (eblib.iron, runs 0.5). */
export function ironAt(wx: number, wy: number, out: Lin, seed = 41, base: Lin = COL.IRON): void {
  const streak = fbm(wx / 2.2, wy / 46.0, seed + 3) > 0.70 && fbm(wx / 30.0, wy / 30.0, seed + 5) > 0.5;
  if (streak) { out.r = COL.RUST.r * 0.8; out.g = COL.RUST.g * 0.8; out.b = COL.RUST.b * 0.8; return; }
  const k = 0.94 + (fbm(wx / 17.0, wy / 40.0, seed) > 0.5 ? 0.12 : 0);
  out.r = base.r * k; out.g = base.g * k; out.b = base.b * k;
}

/** Riveted plate iron over a box (inclusive corners). Iron on the substrate. A machine painter's
 *  plate: height 1, its own layer (2 for a machine), FLAT is added for the machine layer. */
export function ironPlate(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number, salt: number, layer: number): void {
  const [xa, ya, xb, yb] = clampBox(x0, y0, x1, y1);
  for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
    if (ctx.solid[y * W + x] && layer < LAYER.SOLID) continue;
    ironAt(ctx.ox + x, ctx.oy + y, tmp, 41 + (salt | 0));
    ctx.surface(x, y, linRgb(tmp.r, tmp.g, tmp.b), HEIGHT_UNIT, layer);
    setSub(ctx, x, y, SUB.NONE, SUB.MAT_IRON);
  }
}

/** Rivet heads (size x size) along a horizontal or vertical run from (x0, y0) toward (x1, y1),
 *  `pitch` px apart (eblib.rivets_along: range(x0, x1, pitch)). Heads snap to the even 2 px
 *  lattice the rivet-button rule reads (eblib.rivet_buttons), go to the substrate as rivet
 *  heads on iron, and keep the layer of the pixel they sit on (a machine if it was air). */
export function rivetRow(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number, pitch: number, size: number): void {
  const p = Math.max(1, Math.round(pitch)), s = Math.max(1, Math.round(size));
  const horiz = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
  const a0 = Math.round(horiz ? Math.min(x0, x1) : Math.min(y0, y1));
  const a1 = Math.round(horiz ? Math.max(x0, x1) : Math.max(y0, y1));
  const c = Math.round(horiz ? y0 : x0);
  const rgb = linRgb(COL.IRON.r * 2.0, COL.IRON.g * 2.0, COL.IRON.b * 2.0);
  for (let a = a0; a < Math.max(a1, a0 + 1); a += p) {
    let hx = horiz ? a : c, hy = horiz ? c : a;
    if (s === 2) { hx = Math.floor((ctx.ox + hx) / 2) * 2 - ctx.ox; hy = Math.floor((ctx.oy + hy) / 2) * 2 - ctx.oy; }
    for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) {
      const x = hx + dx, y = hy + dy;
      if (x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x]) continue;
      const l = layerAt(ctx, x, y);
      const layer = l === LAYER.WALL || l === LAYER.MACHINE || l === LAYER.FRONT ? l : LAYER.MACHINE;
      ctx.surface(x, y, rgb, hByte(3.2), layer);
      setSub(ctx, x, y, SUB.RIVET, SUB.MAT_IRON);
    }
  }
}

/** A copper pipe run over a box (inclusive corners), verdigris with a lit top edge and a shaded
 *  belly (eblib.verdigris_pipe: shade 1.5 in the first fifth, 0.5 past 0.7). The axis is the
 *  box's long side. Where the run passes through masonry it carries on as a pair of hidden lines. */
export function copperPipe(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number, layer: number): void {
  paintCopper(ctx, x0, y0, x1, y1, layer, COL.COPPER);
}

export function paintCopper(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number, layer: number, colour: Lin): void {
  const [xa, ya, xb, yb] = clampBox(x0, y0, x1, y1);
  const horiz = xb - xa >= yb - ya;
  const lo = horiz ? ya : xa, hi = horiz ? yb : xb;
  const span = Math.max(hi - lo, 1);
  for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
    if (ctx.solid[y * W + x]) continue;
    const t = ((horiz ? y : x) - lo) / span;
    const k = t < 0.2 ? 1.5 : t > 0.7 ? 0.5 : 1.0;
    ctx.surface(x, y, linRgb(colour.r * k, colour.g * k, colour.b * k), hByte(2.0), layer);
    setSub(ctx, x, y, SUB.NONE, SUB.MAT_COPPER);
  }
  // the run goes on inside the masonry: a hidden line on each edge (art bible pillar 5)
  if (horiz) { hiddenLine(ctx, xa, ya, xb, ya); hiddenLine(ctx, xa, yb, xb, yb); }
  else { hiddenLine(ctx, xa, ya, xa, yb); hiddenLine(ctx, xb, ya, xb, yb); }
}

/** A copper or iron flange: a raised block (the reference flanges are 3 x 9 px). */
export function flange(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number, layer: number, copper = true): void {
  const [xa, ya, xb, yb] = clampBox(x0, y0, x1, y1);
  const c = copper ? COL.FLANGE : COL.IRON;
  const k = copper ? 1 : 1.5;
  for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
    if (ctx.solid[y * W + x]) continue;
    ctx.surface(x, y, linRgb(c.r * k, c.g * k, c.b * k), hByte(2.6), layer);
    setSub(ctx, x, y, SUB.NONE, copper ? SUB.MAT_COPPER : SUB.MAT_IRON);
  }
}

/* ---------- limescale ---------- */

/** Limescale on a pixel (the crust): pale, proud. Round 2 (R12 "what amber shows"): the pixel is
 *  flagged MARK.SCALE, so the organ's ramp may show it in S. Nothing reads the flag yet. */
export function limescale(ctx: PaintCtx, x: number, y: number): void {
  const l = layerAt(ctx, x, y);
  ctx.surface(x, y, linRgb(COL.CRUST.r, COL.CRUST.g, COL.CRUST.b), hByte(2.5), l, ctx.bake.geom[(y * W + x) * 4 + 3] & 0x18);
  if (x >= 0 && y >= 0 && x < W && y < H && !ctx.solid[y * W + x]) ctx.bake.mark[(y * W + x) * 4 + 3] |= MARK.SCALE;
}

/* ---------- hidden lines (eblib.dashes) ---------- */

/** An engineer's hidden line, dashed 4 on and 3 off with the phase taken from world px, so a line
 *  continues across a room edge. Only pixels inside masonry carry it: the section stage draws it
 *  in K3, 3 px or more from the cut line, and clears the hatch beside it (eblib.section_cut). A
 *  context without the terrain baker's buffers gets the K3 pixels at once. */
export function hiddenLine(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number): void {
  const t = asTerrain(ctx);
  const horiz = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
  const len = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= len; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / len), y = Math.round(y0 + ((y1 - y0) * i) / len);
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const ph = horiz ? ctx.ox + x : ctx.oy + y;
    if (((ph % 7) + 7) % 7 >= 4) continue;
    const k = y * W + x;
    if (!ctx.solid[k]) continue;
    if (t) t.hidden[k] = 1;
    else ctx.exact(x, y, P.K3);
  }
}
