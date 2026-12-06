// The header tank (r10 Header Loft; WORLD.md 3 r10 "Set pieces" and "Machine", RULINGS R13
// "Stand-ins", WD1, AD7). An open-topped riveted iron tank hung from the roof on two rods. Its end
// walls and bottom are play-plane iron (the room's `I` tiles, drawn in section by section.ts) and
// it holds standing water, so what the painter draws is what the section shows behind and around
// that: parts, top to bottom:
//   - the two hanger lugs on the rim, each a clevis plate with its pin, where the `rod` props end;
//   - the far side of the tank behind the water: plate courses joined by riveted butt straps every
//     ~32 px, a lap seam a third of the way down with its rivet row, the rim angle along the top
//     with its own row, and a corner gusset at each end; flat steps (L2, FLAT);
//   - under the bottom: the bottom angle's flange with a rivet row (where the `+` of r10.room's
//     row 19 find their heads), two bearer stubs under the hangers, and the scour outlet at the
//     middle: a flanged branch, a small gate valve and its hand-wheel.
// The louvre's six ash bars fall across the far plate and the wall above it (WORLD.md: the only
// striped light in the map). Upper-works iron (#66503f). Geometry is read from the tiles inside
// the prop box (rim row, water, floor), so it follows the room file. Node-safe, erasable syntax only.
import { H, TILE, W, type PaintCtx, type PropDef, type PropPainter } from '../../contracts';
import { COL, hiddenLine } from '../materials';
import { head, headRow, iron, type Mask } from './draw';

const IRON = COL.IRON_UPPER;

export const paint: PropPainter = (ctx: PaintCtx, p: PropDef) => {
  const x0 = p.x * TILE, y0 = p.y * TILE, x1 = (p.x + p.w) * TILE - 1, y1 = (p.y + p.h) * TILE - 1;
  const cxm = (x0 + x1) >> 1;
  const solid = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x] === 1;
  const put = (x: number, y: number, k: number, h: number) => iron(ctx, x, y, k, h, undefined, IRON);
  const rivet = (x: number, y: number, on: Mask | null) => head(ctx, x, y, on, IRON);

  /* the tank's inside, from the tiles: rim top (first solid of the west end wall), the floor's top
   * (first solid under the middle), and the inner faces of the end walls */
  let rimY = y0;
  while (rimY < y1 && !solid(x0 + 2, rimY)) rimY++;
  let floorY = rimY + 2;
  while (floorY < y1 && !solid(cxm, floorY)) floorY++;
  let botY = floorY;                                                 // the bottom's underside
  while (botY < H - 1 && solid(cxm, botY)) botY++;
  const midY = (rimY + floorY) >> 1;
  let xa = x0;
  while (xa < cxm && solid(xa, midY)) xa++;
  let xb = x1;
  while (xb > cxm && solid(xb, midY)) xb--;

  /* 1. the far plate behind the water */
  const STRAP = 32, LAP = rimY + Math.round((floorY - rimY) * 0.38);
  const straps: number[] = [];
  for (let x = xa + 22; x < xb - 14; x += STRAP) straps.push(x);
  const onStrap = (x: number) => straps.some((s) => x >= s && x < s + 4);
  const plate: Mask = (x, y) => x >= xa && x <= xb && y >= rimY && y < floorY;
  for (let y = rimY; y < floorY; y++) for (let x = xa; x <= xb; x++) {
    let k = y < LAP ? 1.0 : 0.85, h = 1.0;
    if (y < rimY + 3) { k = y === rimY ? 2.1 : 1.5; h = 2.4; }         // the rim angle
    else if (y === LAP) { k = 0.35; h = 0.3; }                          // the lap's shadow line
    else if (y === LAP + 1) { k = 1.6; h = 1.8; }                       // the lap's lit edge
    else if (onStrap(x)) { const s = straps.find((v) => x >= v && x < v + 4)!; k = x === s ? 1.9 : x === s + 3 ? 0.55 : 1.25; h = 2.0; }
    // a corner gusset at each end: a raking triangle from the rim angle down the end wall
    const gx = x - xa, gxr = xb - x, gy = y - rimY;
    if ((gx >= 0 && gx < 10 && gy >= 3 && gx + gy < 14) || (gxr >= 0 && gxr < 10 && gy >= 3 && gxr + gy < 14)) { k = gx + gy === 13 || gxr + gy === 13 ? 0.5 : 1.35; h = 1.9; }
    put(x, y, k, h);
  }
  headRow(ctx, xa + 4, rimY + 4, xb - 4, rimY + 4, 6, plate, IRON);
  headRow(ctx, xa + 12, LAP - 3, xb - 12, LAP - 3, 6, plate, IRON);
  for (const s of straps) for (let y = rimY + 8; y < floorY - 2; y += 6) {
    if (Math.abs(y - LAP) < 3) continue;
    rivet(s - 3, y, plate); rivet(s + 5, y, plate);
  }

  /* 2. the hanger lugs on the rim, under each rod that ends on it */
  for (const q of ctx.room.props) {
    if (q.kind !== 'rod') continue;
    const rx0 = q.x * TILE, rx1 = (q.x + q.w) * TILE - 1, ry1 = (q.y + q.h) * TILE - 1;
    if (rx1 < x0 || rx0 > x1 || ry1 < y0 - TILE || ry1 > rimY + TILE) continue;
    const lcx = (rx0 + rx1) / 2, L0 = rimY - 7;
    for (let y = L0; y < rimY; y++) for (let x = Math.floor(lcx - 5); x <= Math.ceil(lcx + 5); x++) {
      const d = Math.hypot(x + 0.5 - lcx, y + 0.5 - (L0 + 3));
      const plateL = y >= L0 + 3 ? Math.abs(x + 0.5 - lcx) < 5 : d < 5;
      if (!plateL) continue;
      const pin = d < 1.6, edge = d >= 4 && y < L0 + 3;
      put(x, y, pin ? 0.3 : edge || y === rimY - 1 ? 1.9 : 1.15, pin ? 0.5 : 2.6);
    }
    rivet(lcx - 4, rimY - 3, null); rivet(lcx + 2, rimY - 3, null);
  }

  /* 3. under the bottom: the bottom angle's flange and its rivet row, bearer stubs, the outlet */
  const UY0 = botY, UY1 = botY + 3;
  const under: Mask = (x, y) => x >= xa - 6 && x <= xb + 6 && y >= UY0 && y <= UY1;
  for (let y = UY0; y <= UY1; y++) for (let x = xa - 6; x <= xb + 6; x++) put(x, y, y === UY1 ? 0.45 : y === UY0 ? 1.7 : 1.05, 2.0);
  headRow(ctx, xa - 4, UY0 + 1, xb + 4, UY0 + 1, 6, under, IRON);
  // bearer stubs: a short tee under each hanger line, carrying the bottom
  for (const q of ctx.room.props) {
    if (q.kind !== 'rod') continue;
    const bx = q.x * TILE + 2;
    if (bx < xa || bx > xb) continue;
    for (let y = UY1 + 1; y <= UY1 + 7; y++) for (let x = bx - 2; x <= bx + 2; x++) {
      if (y > UY1 + 4 && Math.abs(x - bx) > 2 - (y - UY1 - 4)) continue;
      put(x, y, x === bx - 2 ? 1.8 : x === bx + 2 ? 0.5 : 1.0, 1.8);
    }
  }
  // the scour outlet: branch, flange, a small gate valve and its wheel
  const OX = Math.round((xa + xb) / 2) + 9;
  for (let y = UY1 + 1; y <= UY1 + 14; y++) for (let x = OX - 3; x <= OX + 3; x++) {
    const flangeRow = y === UY1 + 1 || y === UY1 + 2 || y === UY1 + 13 || y === UY1 + 14;
    const body = y >= UY1 + 6 && y <= UY1 + 10;
    if (!flangeRow && !body && Math.abs(x - OX) > 2) continue;
    put(x, y, flangeRow ? 1.8 : body ? 0.9 : x === OX - 2 ? 1.6 : x === OX + 2 ? 0.55 : 1.1, flangeRow ? 2.6 : 2.0);
  }
  for (let y = UY1 + 4; y <= UY1 + 12; y++) for (let x = OX + 4; x <= OX + 13; x++) {
    const d = Math.hypot(x + 0.5 - (OX + 9), y + 0.5 - (UY1 + 8));
    const spoke = Math.abs(x + 0.5 - (OX + 9)) < 0.8 || Math.abs(y + 0.5 - (UY1 + 8)) < 0.8;
    if ((d >= 3 && d < 4.6) || (d < 3 && spoke) || (y === UY1 + 8 && x <= OX + 5)) put(x, y, 2.2, 2.8);
  }
  // the outlet's pipe drops to the floor and runs on down through it
  let fy = UY1 + 15;
  for (; fy < H && !solid(OX, fy); fy++) for (let x = OX - 2; x <= OX + 2; x++) put(x, fy, x === OX - 2 ? 1.6 : x === OX + 2 ? 0.55 : 1.0, 1.8);
  for (let x = OX - 3; x <= OX + 3; x++) { put(x, fy - 1, 1.8, 2.6); put(x, fy - 2, 1.8, 2.6); }
  hiddenLine(ctx, OX - 2, fy, OX - 2, H - 1); hiddenLine(ctx, OX + 2, fy, OX + 2, H - 1);
};
