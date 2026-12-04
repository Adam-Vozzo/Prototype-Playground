// The pump rod's crosshead in its guide frame (r21 Rod Shaft; WORLD.md section 3, r21 "Machine").
// Integration (assignment 15 part 2): r21 is ref-4's compare room, so it may not bake as the
// stand-in plate. This is the plainest honest drawing of the machine, in the sluice gate's idiom
// (iron in flat steps on L2, iron substrate, rivet heads, light factors 1.5 and 0.8 of the organ);
// the art pass of round 2 may replace it.
//
// The prop box is x 24-41, full height (90 x 180 px). Two iron guide columns (x 24-25 and x
// 40-41) carry four cross ties at rows 12, 16, 20 and 24, where the room's rivet-button points
// sit (WORLD.md: (26,12), (35,16), (38,20), (29,24)). The rod (x 30-31) runs the full height,
// from r20's crank to the Heart's top cover, polished and darker than plate. The crosshead, an
// iron block 6 x 2 tiles (x 28-33), is drawn at the bottom of its stroke (rows 26-27), with its
// gudgeon pin. It is a mover in round 2; here it is drawn and does not collide. Node-safe.
import { H, LAYER, TILE, W, type PaintCtx, type PropDef, type PropPainter } from '../../contracts';
import { COL, SUB, hByte, linRgb, setSub } from '../materials';

const IRON = COL.IRON;
const ALL = 1.5, ORGAN = 0.8;

function put(ctx: PaintCtx, x: number, y: number, k: number, h: number, sub: number = SUB.NONE): void {
  if (x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x]) return;
  ctx.surface(x, y, linRgb(IRON.r * k, IRON.g * k, IRON.b * k), hByte(h), LAYER.MACHINE);
  setSub(ctx, x, y, sub, SUB.MAT_IRON);
  ctx.factor(x, y, ALL, ORGAN);
}

export const paint: PropPainter = (ctx: PaintCtx, p: PropDef) => {
  const x0 = p.x * TILE, x1 = (p.x + p.w) * TILE - 1;
  const y0 = p.y * TILE, y1 = (p.y + p.h) * TILE - 1;
  const bw = x1 - x0 + 1;
  // positions as fractions of the 18-tile box, so a resized prop keeps its proportions
  const tx = (t: number) => x0 + Math.round((t * TILE * bw) / (18 * TILE));
  const GL0 = tx(0), GL1 = tx(2), GR0 = tx(16), GR1 = tx(18);      // guide columns [GL0,GL1) [GR0,GR1)
  const RD0 = tx(6), RD1 = tx(8);                                  // the rod
  const CH0 = tx(4), CH1 = tx(10);                                 // the crosshead block
  const TIES = [12, 16, 20, 24].map((r) => r * TILE).filter((y) => y >= y0 && y + 4 <= y1);
  const CHY0 = Math.min(y1 - 2 * TILE, 26 * TILE), CHY1 = CHY0 + 2 * TILE;

  /* cross ties between the guides: a raised flange top and bottom, a sunk web between */
  for (const ty of TIES) for (let y = ty; y < ty + 4; y++) for (let x = GL1; x < GR0; x++) {
    const flange = y === ty || y === ty + 3;
    put(ctx, x, y, flange ? 1.8 : 1.0, flange ? 2.2 : 1.4);
  }
  /* the guide columns, top to bed: an outer flange and a lit inner face */
  for (let y = y0; y <= y1; y++) {
    for (let x = GL0; x < GL1; x++) put(ctx, x, y, x === GL1 - 1 ? 2.0 : 1.4, 2.4);
    for (let x = GR0; x < GR1; x++) put(ctx, x, y, x === GR0 ? 2.0 : 1.4, 2.4);
  }
  /* the rod: polished, a highlight line one px in from its left edge */
  for (let y = y0; y <= y1; y++) for (let x = RD0; x < RD1; x++) {
    const hi = x === RD0 + 1, edge = x === RD0 || x === RD1 - 1;
    put(ctx, x, y, hi ? 2.6 : edge ? 0.6 : 1.2, 2.8);
  }
  /* the crosshead at the bottom of its stroke: a frame, two slipper shoes, the gudgeon pin */
  const pinX = (RD0 + RD1) >> 1, pinY = (CHY0 + CHY1) >> 1;
  for (let y = CHY0; y < CHY1; y++) for (let x = CH0; x < CH1; x++) {
    const frame = y === CHY0 || y === CHY1 - 1 || x === CH0 || x === CH1 - 1;
    const pin = Math.hypot(x - pinX, y - pinY) < 2.6;
    put(ctx, x, y, pin ? 2.8 : frame ? 2.2 : 1.1, pin ? 3.4 : frame ? 2.6 : 1.8);
  }
  for (const sx of [CH0 - 2, CH1]) for (let y = CHY0 + 1; y < CHY1 - 1; y++) for (let x = sx; x < sx + 2; x++) put(ctx, x, y, 1.7, 2.4);

  /* rivet heads: 2 x 2 on the even world lattice, 6 px pitch, down both guides and along each tie */
  const head = (hx: number, hy: number) => {
    hx = Math.floor((ctx.ox + hx) / 2) * 2 - ctx.ox; hy = Math.floor((ctx.oy + hy) / 2) * 2 - ctx.oy;
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
      const x = hx + dx, y = hy + dy;
      if (x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x]) continue;
      ctx.surface(x, y, linRgb(IRON.r * 2.0, IRON.g * 2.0, IRON.b * 2.0), hByte(3.2), LAYER.MACHINE);
      setSub(ctx, x, y, SUB.RIVET, SUB.MAT_IRON);
      ctx.factor(x, y, ALL, ORGAN);
    }
  };
  for (let y = y0 + 3; y < y1 - 2; y += 6) { head(GL0 + 2, y); head(GR1 - 4, y); }
  for (const ty of TIES) for (let x = GL1 + 3; x < GR0 - 2; x += 6) if (x + 1 < RD0 - 1 || x > RD1 + 1) head(x, ty + 1);
};
