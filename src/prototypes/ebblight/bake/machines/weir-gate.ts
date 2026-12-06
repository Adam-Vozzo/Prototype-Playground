// The weir gate (r31 Spillway; WORLD.md 3 r31 "Machine", RULINGS R10 and R13 "Stand-ins", WD1,
// AD7). A flap gate on the weir crest, the sill of the whole middle pool, seen as the room sees
// everything: in section. Parts:
//   - the hinge: a bolted bearing block on the crest's top, its pin boss;
//   - the leaf, standing raised over its hinge: its skin and ribs drawn cut (K0, hatch, S1 on the
//     top of each rib), its downstream face a riveted plate;
//   - the counterweight arm: a laced box girder from the hinge boss rising west;
//   - the counterweight: a round cast weight with its rim, a bolt circle and the boss, hung at the
//     arm's end near (10,13) (WORLD.md): the round thing the Floats of this pool rhyme with;
//   - the rest post the arm drops onto when the gate lies down, standing in the pool on its foot,
//     held into the bed by bolts (hidden lines).
// Growth (r31.room): `+` (12,15) on the weight's bolt circle, (18,20) on the arm's chords, (24,24)
// on the leaf's face and the bearing block, (14,26) on the rest post, each within 16 px of heads.
// Geometry is fractions of the prop box (r31: x 8-27, y 12-30, 100 x 95 px), so the hinge stays on
// the box's lower east corner. Plate iron in flat steps (L2, FLAT), iron on the substrate, light
// factors 1.5 and 0.8 of the organ. Node-safe, erasable syntax only.
import { H, TILE, W, type PaintCtx, type PropDef, type PropPainter } from '../../contracts';
import { hiddenLine } from '../materials';
import { boltCircle, cut, head, headRow, iron, seg, type Mask } from './draw';

export const paint: PropPainter = function* (ctx: PaintCtx, p: PropDef) {
  let rowTick = 0;   // round 2 (PF4): yield every 8 rows of a pixel loop, so no bake step runs past 2 ms
  const x0 = p.x * TILE, y0 = p.y * TILE, x1 = (p.x + p.w) * TILE - 1, y1 = (p.y + p.h) * TILE - 1;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const fx = (f: number) => x0 + Math.round(f * bw);
  const fy = (f: number) => y0 + Math.round(f * bh);

  /* the hinge on the crest: the first solid row under the box's east third */
  const HX = fx(0.82);
  let crest = y1 + 1;
  for (let y = fy(0.5); y <= Math.min(H - 1, y1 + 10); y++) { if ((++rowTick & 7) === 0) yield; if (ctx.solid[y * W + HX + 4]) { crest = y; break; } }
  const HY = crest - 4;                                            // the pin's centre
  /* the leaf */
  const LX0 = HX - 10, LX1 = HX, LY0 = fy(0.13), LY1 = HY - 3;     // skin + ribs [LX0, LX0+4], face [LX0+5, LX1]
  const RIB = 12;
  const leafCut: Mask = (x, y) => y >= LY0 && y <= LY1 && ((x >= LX0 && x <= LX0 + 4)
    || (x >= LX0 - 6 && x < LX0 && ((((y - LY0) % RIB) + RIB) % RIB) < 3));
  const leafFace: Mask = (x, y) => y >= LY0 + 2 && y <= LY1 && x >= LX0 + 5 && x <= LX1;
  /* the counterweight */
  const CX = fx(0.17), CY = fy(0.17), CR = 17.5;
  /* the arm: from the hinge to the weight, two chords and lacing */
  const AW = 4.5;                                                  // half depth
  const ax = HX, ay = HY, bx = CX, by = CY;
  const alen = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / alen, ny = (bx - ax) / alen;
  const armT = (x: number, y: number): [number, number] => {
    const t = seg(x, y, ax, ay, bx, by)[1];
    return [(x - ax) * nx + (y - ay) * ny, t];
  };
  const inArm = (x: number, y: number) => { const [d, t] = seg(x, y, ax, ay, bx, by); return d <= AW && t > 0.02 && t < 0.98; };
  /* the rest post under the arm's west end */
  const PX0 = fx(0.2), PX1 = PX0 + 6, PY0 = Math.round(CY + CR + 8), PY1 = y1;
  const post: Mask = (x, y) => x >= PX0 && x <= PX1 && y >= PY0 && y <= PY1;
  const postCap: Mask = (x, y) => x >= PX0 - 3 && x <= PX1 + 3 && y >= PY0 - 4 && y < PY0;
  /* the bearing block */
  const BX0 = HX - 9, BX1 = HX + 12, BY0 = HY - 5, BY1 = crest - 1;
  const block: Mask = (x, y) => x >= BX0 && x <= BX1 && y >= BY0 && y <= BY1;

  /* 1. the rest post on its trestle: two raking legs from under the cap to feet on the bed, a
   *    riveted web plate between them over the lower half (braces: they may be diagonal) */
  const SPREAD = 16, TY = Math.round(PY0 + (PY1 - PY0) * 0.45);
  const legL = (x: number, y: number) => seg(x, y, PX0, PY0 + 2, PX0 - SPREAD, PY1)[0] < 2.2;
  const legR = (x: number, y: number) => seg(x, y, PX1, PY0 + 2, PX1 + SPREAD, PY1)[0] < 2.2;
  const web: Mask = (x, y) => {
    if (y < TY || y > PY1) return false;
    const t = (y - (PY0 + 2)) / (PY1 - PY0 - 2);
    return x > PX0 - SPREAD * t && x < PX1 + SPREAD * t;
  };
  for (let y = PY0; y <= PY1; y++) { if ((++rowTick & 7) === 0) yield; for (let x = PX0 - SPREAD - 3; x <= PX1 + SPREAD + 3; x++) {
    const l = legL(x, y) || legR(x, y);
    if (l) iron(ctx, x, y, legL(x - 1, y) && legR(x + 1, y) ? 1.0 : !legL(x - 1, y) && legL(x, y) ? 1.8 : 1.1, 2.2);
    else if (web(x, y)) iron(ctx, x, y, y === TY ? 1.9 : 0.95, y === TY ? 2.2 : 1.3);
  } }
  headRow(ctx, PX0 - 6, TY + 2, PX1 + 6, TY + 2, 6, web);
  for (const fxp of [PX0 - SPREAD, PX1 + SPREAD]) hiddenLine(ctx, fxp, PY1 + 1, fxp, H - 1);

  /* 1a. the rest post and its cap */
  for (let y = PY0 - 4; y <= PY1; y++) { if ((++rowTick & 7) === 0) yield; for (let x = PX0 - 3; x <= PX1 + 3; x++) {
    if (post(x, y)) iron(ctx, x, y, x === PX0 ? 1.9 : x === PX1 ? 0.5 : 1.0, 2.0);
    else if (postCap(x, y)) iron(ctx, x, y, y === PY0 - 4 ? 2.1 : 1.3, 2.4);
  } }
  headRow(ctx, PX0 + 2, PY0 + 3, PX0 + 2, PY1 - 3, 6, post);
  hiddenLine(ctx, PX0 + 1, PY1 + 1, PX0 + 1, H - 1); hiddenLine(ctx, PX1 - 1, PY1 + 1, PX1 - 1, H - 1);

  /* 1b. the gusset: a riveted web plate between the leaf and the arm's root, so leaf and arm are
   *     one rigid quadrant that turns on the pin */
  const GT = 0.42, gax = ax + (bx - ax) * GT, gay = ay + (by - ay) * GT, gtx = LX0 + 5, gty = LY0 + 14;
  const sgn = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) => (px - rx) * (qy - ry) - (qx - rx) * (py - ry);
  const gusset: Mask = (x, y) => {
    const d1 = sgn(x, y, ax, ay, gax, gay), d2 = sgn(x, y, gax, gay, gtx, gty), d3 = sgn(x, y, gtx, gty, ax, ay);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)) && x < LX0;
  };
  for (let y = Math.floor(Math.min(gay, gty)); y <= ay; y++) { if ((++rowTick & 7) === 0) yield; for (let x = Math.floor(Math.min(gax, gtx)); x <= ax; x++) {
    if (!gusset(x, y)) continue;
    const edge = !gusset(x - 1, y) || !gusset(x, y - 1);
    iron(ctx, x, y, edge ? 1.8 : 1.0, edge ? 2.2 : 1.3);
  } }
  headRow(ctx, gtx - 4, gty + 4, gax + 3, gay - 1, 6, gusset);
  headRow(ctx, gax + 4, gay + 2, ax - 8, ay - 6, 6, gusset);

  /* 2. the leaf: riveted face, then the skin and ribs in section */
  for (let y = LY0; y <= LY1; y++) { if ((++rowTick & 7) === 0) yield; for (let x = LX0 + 5; x <= LX1; x++) {
    if (!leafFace(x, y)) continue;
    iron(ctx, x, y, x === LX1 ? 0.5 : x === LX0 + 5 ? 1.8 : 1.0, 1.8);
  } }
  headRow(ctx, LX0 + 6, LY0 + 5, LX0 + 6, LY1 - 2, 6, leafFace);
  headRow(ctx, LX1 - 2, LY0 + 8, LX1 - 2, LY1 - 2, 6, leafFace);
  cut(ctx, LX0 - 5, LY0, LX0 + 3, LY1, leafCut);
  // the lifting lug on the leaf's head
  for (let y = LY0 - 5; y < LY0; y++) { if ((++rowTick & 7) === 0) yield; for (let x = LX0 + 1; x <= LX0 + 6; x++) {
    if (Math.hypot(x + 0.5 - (LX0 + 4), y + 0.5 - (LY0 - 1)) < 4) iron(ctx, x, y, Math.hypot(x + 0.5 - (LX0 + 4), y + 0.5 - (LY0 - 1)) < 1.6 ? 0.3 : 1.7, 2.4);
  } }

  /* 3. the arm: two chords, lacing between at 10 px, rivets along both chords */
  const ya = Math.floor(Math.min(ay, by) - AW - 1), yb = Math.ceil(Math.max(ay, by) + AW + 1);
  const xa = Math.floor(Math.min(ax, bx) - AW - 1), xb = Math.ceil(Math.max(ax, bx) + AW + 1);
  for (let y = ya; y <= yb; y++) { if ((++rowTick & 7) === 0) yield; for (let x = xa; x <= xb; x++) {
    if (!inArm(x, y)) continue;
    const [side, t] = armT(x, y);
    const chordTop = side > AW - 2.2, chordBot = side < -AW + 2.2;
    const along = t * alen;
    const phase = ((along % 10) + 10) % 10;
    const lace = Math.abs(side - (phase - 5) * (AW / 5)) < 0.8;    // a zig of lacing bars
    if (!chordTop && !chordBot && !lace) continue;
    iron(ctx, x, y, chordTop ? (side > AW - 1 ? 2.1 : 1.3) : chordBot ? 0.9 : 1.1, chordTop || chordBot ? 2.4 : 1.8);
  } }
  const chord: Mask = (x, y) => { if (!inArm(x, y)) return false; const s = armT(x, y)[0]; return s > AW - 2.2 || s < -AW + 2.2; };
  for (let d = 10; d < alen - 12; d += 6) {
    const t = d / alen, cx = ax + (bx - ax) * t, cy = ay + (by - ay) * t;
    head(ctx, cx + nx * (AW - 1.5) - 0.5, cy + ny * (AW - 1.5) - 0.5, chord);
  }

  /* 4. the counterweight: rim, a sunk band, a bolt circle, the boss on the arm's pin */
  const cm: Mask = (x, y) => Math.hypot(x + 0.5 - CX, y + 0.5 - CY) < CR;
  for (let y = Math.floor(CY - CR); y <= CY + CR; y++) { if ((++rowTick & 7) === 0) yield; for (let x = Math.floor(CX - CR); x <= CX + CR; x++) {
    const d = Math.hypot(x + 0.5 - CX, y + 0.5 - CY);
    if (d >= CR) continue;
    const rim = d >= CR - 2.5, band = d >= 6.5 && d < 7.5, boss = d < 4;
    const lit = rim && (x + 0.5 - CX) + (y + 0.5 - CY) < -CR * 0.6;
    iron(ctx, x, y, lit ? 2.3 : rim ? 1.5 : band ? 0.4 : boss ? 1.8 : 0.9, rim || boss ? 2.6 : 1.4);
  } }
  boltCircle(ctx, CX, CY, CR - 5.5, 10, 0, cm);
  head(ctx, CX - 1, CY - 1, null, undefined, 0.4);

  /* 5. the hinge: the bearing block bolted to the crest, the pin boss */
  for (let y = BY0; y <= BY1; y++) { if ((++rowTick & 7) === 0) yield; for (let x = BX0; x <= BX1; x++) {
    if (!block(x, y)) continue;
    const d = Math.hypot(x + 0.5 - HX, y + 0.5 - HY);
    const boss = d < 4.5, pin = d < 1.8;
    iron(ctx, x, y, pin ? 0.3 : boss ? 2.0 : y === BY0 ? 1.9 : x === BX1 ? 0.5 : 1.1, boss ? 2.8 : 2.0);
  } }
  head(ctx, BX0 + 1, BY1 - 2, block); head(ctx, BX1 - 2, BY1 - 2, block);
  // its holding-down bolts run on into the crest
  hiddenLine(ctx, BX0 + 2, crest, BX0 + 2, Math.min(H - 1, crest + 14)); hiddenLine(ctx, BX1 - 2, crest, BX1 - 2, Math.min(H - 1, crest + 14));
};
