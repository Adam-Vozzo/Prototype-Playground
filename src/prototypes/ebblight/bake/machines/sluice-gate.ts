// The sluice gate (r11 Gate Gallery; ref-1, ref1_gallery.py stage 1 "the machine" and stage 2
// "the gate"). One colossal gate, raised: guides down both jambs, a ribbed leaf hung in them
// (frame, two stiffeners, two plate seams), a rack up its middle with its teeth, the gearbox
// and hand-wheel at the top, rivet rows at 6 px pitch down both frames, the rack's flank, along
// both edges of each stiffener and the bottom frame. Plate iron in flat steps (L2, FLAT), iron
// on the substrate, rivet heads on the substrate, light factors 1.5 for every family and 0.8 of
// the organ. The leaf is recessed in its bay: the pool whose point lies on the leaf lights only
// the bay (ref-1: g_gate * dilate(bay, 2)).
//
// Geometry is ref-1's, in ref-1's numbers: the prop box is the 100 px between the outer faces
// of the guides (ref x 125..224), its first open row is ref-1's ceiling (y 15), its bottom is
// ref-1's bed (165). Widths scale with the box; heights of rivet rows, stiffeners and frames do
// not (grain stays grain). Round 2 (AD7: "guides, rack, lip"): the guides are channel irons with a
// lit flange and the leaf's dark slot, the rack runs from the gearbox to the lip with proud teeth,
// and a cast lip bar closes the leaf's foot with a shadow line under it. Node-safe, erasable syntax only.
import { H, LAYER, TILE, W, type PaintCtx, type PropDef, type PropPainter } from '../../contracts';
import { COL, SUB, hByte, hiddenLine, linRgb, setSub } from '../materials';

const IRON = COL.IRON;                 // eblib '#59656b'
const ALL = 1.5, ORGAN = 0.8;          // light factors: ref-1 k_layer on the machine; iron 0.8 of the organ

function put(ctx: PaintCtx, x: number, y: number, k: number, h: number): void {
  if (x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x]) return;
  ctx.surface(x, y, linRgb(IRON.r * k, IRON.g * k, IRON.b * k), hByte(h), LAYER.MACHINE);
  setSub(ctx, x, y, SUB.NONE, SUB.MAT_IRON);
  ctx.factor(x, y, ALL, ORGAN);
}

/** eblib.handwheel with explicit rim, hub and spoke half-width. */
function wheel(x: number, y: number, cx: number, cy: number, r: number, spokes: number, rot: number, rim: number, hub: number, spoke: number): boolean {
  const px = x - cx, py = y - cy, d = Math.hypot(px, py);
  if ((d >= r - rim && d < r) || d < hub) return true;
  if (!(d < r - rim / 2)) return false;
  const odd = spokes % 2 === 1, n = odd ? spokes : spokes >> 1;
  for (let k = 0; k < n; k++) {
    const a = rot + (2 * Math.PI * k) / spokes;
    const along = px * Math.cos(a) + py * Math.sin(a), across = -px * Math.sin(a) + py * Math.cos(a);
    if (Math.abs(across) < spoke && (along > 0 || !odd)) return true;
  }
  return false;
}

export const paint: PropPainter = function* (ctx: PaintCtx, p: PropDef) {
  let rowTick = 0;   // round 2 (PF4): yield every 8 rows of a pixel loop, so no bake step runs past 2 ms
  const x0 = p.x * TILE, y0 = p.y * TILE;
  const x1 = (p.x + p.w) * TILE - 1, y1 = (p.y + p.h) * TILE - 1;
  const bw = x1 - x0 + 1;
  const sx = bw / 100;
  const rx = (refX: number) => x0 + Math.round((refX - 125) * sx);   // ref-1 x to room x
  const cxm = (x0 + x1) >> 1;

  // T: the first open row in the box, under the crown (ref-1's CEIL)
  let T = y0;
  while (T < y1 && ctx.solid[T * W + cxm]) T++;
  const sy = (y1 + 1 - T) / 150;                                      // ref-1: ceiling 15 to bed 165
  const PT = T + 15;                                                  // plate top (ref 30)
  const LIP = T + Math.round(105 * sy);                               // lower edge of the raised leaf (ref 120)
  const GX0 = rx(125), GX1 = rx(130), GX2 = rx(220), GX3 = Math.max(rx(225), GX2 + 1);   // guides [GX0,GX1) [GX2,GX3)
  const FX0 = rx(134), FX1 = rx(216);                                 // inside of the side frames
  const RK0 = rx(172), RK1 = RK0 + 6, TH1 = RK1 + 3;                  // rack and its teeth
  const SEAMS = [rx(152), rx(198)];
  const GB0 = rx(155), GB1 = rx(197), GBY0 = T + 3, GBY1 = T + 15;    // gearbox
  const WCX = rx(176), WCY = T + 12;                                  // hand-wheel on the gearbox

  // stiffeners at ref-1's fractions of the leaf, pushed out of any solid band (the gantry)
  const stiffs: number[] = [];
  for (const f of [28 / 90, 58 / 90]) {
    let s = PT + Math.round((LIP - PT) * f);
    while (s < LIP - 12 && (ctx.solid[s * W + cxm] || ctx.solid[(s + 3) * W + cxm])) s++;
    if (stiffs.length && s - stiffs[stiffs.length - 1] < 14) s = Math.min(LIP - 12, stiffs[stiffs.length - 1] + 14);
    stiffs.push(s);
  }

  const inPlate = (x: number, y: number) => x >= GX1 && x < GX2 && y >= PT && y < LIP;
  const isStiff = (x: number, y: number) => x >= FX0 && x < FX1 && stiffs.some((s) => y >= s && y < s + 4);

  /* the leaf: frame, stiffeners, rack, teeth raised; seams sunk; the rest flat */
  for (let y = PT; y < LIP; y++) { if ((++rowTick & 7) === 0) yield; for (let x = GX1; x < GX2; x++) {
    const frame = !(x >= FX0 && x < FX1 && y < LIP - 5);
    const stiff = isStiff(x, y);
    const rack = x >= RK0 && x < RK1 && y < LIP - 5;
    const teeth = x >= RK1 && x < TH1 && y < LIP - 5 && (((ctx.oy + y) % 4) + 4) % 4 < 2;
    const seam = SEAMS.includes(x) && !stiff && !frame;
    const raised = frame || stiff || rack || teeth;
    put(ctx, x, y, seam ? 0.4 : raised ? 2.2 : 0.85, raised ? 2.4 : seam ? 0.2 : 1.0);
  } }
  /* guides down both jambs, top to bed (round 2, AD7): channel irons, each a lit outer flange, its
   * web, and the dark slot the leaf runs in, bolted to the pier every 12 px */
  const GW = GX1 - GX0;
  for (let y = T; y <= y1; y++) { if ((++rowTick & 7) === 0) yield; for (let i = 0; i < GW; i++) {
    const outer = i === 0, slot = i === GW - 1;
    put(ctx, GX0 + i, y, outer ? 2.3 : slot ? 0.35 : 1.5, outer ? 2.6 : slot ? 0.5 : 2.2);
    const xr = GX3 - 1 - i;
    put(ctx, xr, y, outer ? 0.7 : slot ? 0.35 : 1.4, outer ? 2.6 : slot ? 0.5 : 2.2);
  } }
  /* the rack (round 2): from the gearbox down the leaf's middle to the lip, teeth 3 px proud,
   * 2 on 2 off by world phase, their tops lit */
  for (let y = GBY1; y < LIP - 5; y++) { if ((++rowTick & 7) === 0) yield;
    for (let x = RK0; x < RK1; x++) put(ctx, x, y, x === RK0 ? 2.4 : x === RK1 - 1 ? 0.6 : 1.8, 2.6);
    const ph = (((ctx.oy + y) % 4) + 4) % 4;
    if (ph < 2) for (let x = RK1; x < RK1 + 3; x++) put(ctx, x, y, ph === 0 ? 2.6 : 1.3, 3.0);
    else put(ctx, RK1, y, 0.3, 0.4);
  }
  /* the lip: a cast bar along the leaf's foot, proud of the frame, a shadow line under it */
  for (let y = LIP; y < LIP + 4; y++) { if ((++rowTick & 7) === 0) yield; for (let x = GX1 - 1; x <= GX2; x++) {
    put(ctx, x, y, y === LIP ? 2.4 : y === LIP + 3 ? 0.35 : 1.3, y === LIP + 3 ? 1.0 : 2.8);
  } }
  /* gearbox, then the hand-wheel over it */
  for (let y = GBY0; y < GBY1; y++) { if ((++rowTick & 7) === 0) yield; for (let x = GB0; x < GB1; x++) put(ctx, x, y, 1.3, 2.0); }
  const WR = 11.5;
  for (let y = Math.floor(WCY - WR); y <= WCY + WR; y++) { if ((++rowTick & 7) === 0) yield; for (let x = Math.floor(WCX - WR); x <= WCX + WR; x++) {
    if (wheel(x, y, WCX, WCY, WR, 4, 0.4, 2.5, 2.5, 0.9)) put(ctx, x, y, 2.6, 3.0);
  } }

  /* rivets: 2 x 2 heads on the even world lattice, 6 px pitch, on the leaf only */
  const vx = [rx(131), rx(217), rx(169)];
  const head = (hx: number, hy: number) => {
    hx = Math.floor((ctx.ox + hx) / 2) * 2 - ctx.ox; hy = Math.floor((ctx.oy + hy) / 2) * 2 - ctx.oy;
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
      const x = hx + dx, y = hy + dy;
      if (!inPlate(x, y) || x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x]) continue;
      ctx.surface(x, y, linRgb(IRON.r * 2.0, IRON.g * 2.0, IRON.b * 2.0), hByte(3.2), LAYER.MACHINE);
      setSub(ctx, x, y, SUB.RIVET, SUB.MAT_IRON);
      ctx.factor(x, y, ALL, ORGAN);
    }
  };
  for (const x of vx) for (let y = PT + 4; y < LIP - 8; y += 6) head(x, y);
  const nearV = (x: number, y: number) => vx.some((v) => {
    for (let yy = PT + 4; yy < LIP - 8; yy += 6) if (Math.abs(x - v) + Math.abs(y - yy) <= 3) return true;
    return false;
  });
  const HX0 = rx(137), HX1 = rx(214);
  for (const s of stiffs) for (const y of [s - 3, s + 6]) {
    for (let x = HX0; x < HX1; x += 6) {
      if (x + 1 >= rx(165) && x < rx(184)) continue;         // clear of the rack
      if (nearV(x, y)) continue;
      head(x, y);
    }
  }
  for (let x = HX0; x < HX1; x += 6) {
    if (x + 1 >= rx(171) && x < rx(181)) continue;
    head(x, LIP - 4);
  }

  /* the rack runs on up through the crown as an engineer's hidden line */
  if (T > 0) { hiddenLine(ctx, RK0, 0, RK0, T - 1); hiddenLine(ctx, RK0 + 7, 0, RK0 + 7, T - 1); }

  /* the leaf is recessed in its bay: a pool whose point lies on the leaf lights the bay only */
  ctx.room.pools.forEach((pool, g) => {
    if (g > 7) return;
    const px = pool.tx * TILE + 2, py = pool.ty * TILE + 2;
    if (!(px >= GX0 && px < GX3 && py >= T && py < LIP)) return;
    const bit = 1 << g;
    const bx0 = x0 - 2, bx1 = x1 + 2, by0 = y0 - 2, by1 = y1 + 2;
    const mask = ctx.bake.poolMask;
    for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) {
      if (x >= bx0 && x <= bx1 && y >= by0 && y <= by1) continue;
      const i = y * W + x;
      ctx.maskPool(x, y, mask[i] & ~bit);
    } }
  });
};
