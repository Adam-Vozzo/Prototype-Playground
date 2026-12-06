// The pump-heart (r22 The Heart; WORLD.md 3 r22 "Machine", RULINGS R13 "Stand-ins", WD1, AD7).
// A double-acting pump standing over its pit: the beam engine's rod (r20's crank, down r21's
// guides) enters its gland at x 30-31 and drives a piston in the cylinder. The cylinder is drawn
// in section, cut down its middle: its walls are cut ink with the hatch and cut lines, and inside
// it the piston with its rings hangs on the rod, half way down the bore, between the two water
// chambers it pumps from in turn. A port at the top and one at the bottom of each side lead,
// in section, to the two valve chests: the suction chest west (its branch goes down into the
// rim and on to the suction main as hidden lines) and the delivery chest east, with the air
// vessel's dome on it and the rising main leaving up through the soffit as hidden lines. Two
// chambers, four valves, a dome that breathes: the room's heart.
//   Rhymes: the air vessel is the Float's dome (ribbed and riveted in courses); the chest covers'
// bolt circles and the flange rows are Stud heads, where the Studs of the casing sit among them.
// Growth (r22.room): `+` (17,12), (25,9), (37,15), (42,18) find heads on the suction chest's top
// flange, the gland, the cylinder's top cover and the delivery chest's covers within 16 px.
// Geometry is fractions of the prop box (r22: x 14-45, y 7-27, 160 x 105 px). Plate iron in flat
// steps (L2, FLAT), iron on the substrate, light factors 1.5 and 0.8 of the organ. Node-safe.
import { MARK, P, TILE, type PaintCtx, type PropDef, type PropPainter } from '../../contracts';
import { hiddenLine } from '../materials';
import { boltCircle, cut, dashes, head, headRow, iron, type Mask } from './draw';

export const paint: PropPainter = function* (ctx: PaintCtx, p: PropDef) {
  let rowTick = 0;   // round 2 (PF4): yield every 8 rows of a pixel loop, so no bake step runs past 2 ms
  const x0 = p.x * TILE, y0 = p.y * TILE, x1 = (p.x + p.w) * TILE - 1, y1 = (p.y + p.h) * TILE - 1;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const fy = (f: number) => y0 + Math.round(f * bh);
  // the rod's centre: the room's pump-rod prop if it has one, else the box's middle
  let rc = (x0 + x1 + 1) / 2;
  for (const q of ctx.room.props) if (q.kind === 'rod' && q.args.kind === 'pump-rod') { rc = q.x * TILE + (q.w * TILE) / 2; break; }
  const RC = Math.floor(rc);
  const R = (ax: number, ay: number, bx: number, by: number): Mask => (x, y) => x >= ax && x <= bx && y >= ay && y <= by;

  /* the parts, as boxes */
  const CW = Math.round(0.19 * bw);                                   // half width of the cylinder (outer)
  const CX0 = RC - CW, CX1 = RC + CW - 1, CY0 = fy(0.33), CY1 = fy(0.89);
  const WALL = 8;
  const cyl = R(CX0, CY0, CX1, CY1);
  const bore = R(CX0 + WALL, CY0 + WALL, CX1 - WALL, CY1 - WALL);
  const topCover = R(CX0 - 6, CY0 - 6, CX1 + 6, CY0 - 1);
  const botCover = R(CX0 - 6, CY1 + 1, CX1 + 6, CY1 + 5);
  const GL0 = RC - 12, GL1 = RC + 11, GLY0 = fy(0.1), GLY1 = CY0 - 7;   // the gland (stuffing box)
  const gland = R(GL0 + 3, GLY0 + 3, GL1 - 3, GLY1);
  const glandFl = R(GL0, GLY0, GL1, GLY0 + 3);
  const ROD0 = RC - 3, ROD1 = RC + 2;                                 // the rod, 6 px
  const PY0 = Math.round((CY0 + CY1) / 2) - 7, PY1 = PY0 + 12;        // the piston
  const SCX0 = x0 + Math.round(0.09 * bw), SCX1 = CX0 - 8, SCY0 = fy(0.33), SCY1 = fy(0.87);   // suction chest
  const DCX0 = CX1 + 8, DCX1 = x1 - 3, DCY0 = SCY0, DCY1 = SCY1;      // delivery chest
  const VCX = (DCX0 + DCX1 + 1) / 2, VR = (DCX1 - DCX0 + 1) / 2 - 3, VY1 = DCY0 - 1, VY0 = y0 + 2;   // the air vessel
  const VCY = VY0 + VR;
  const vessel: Mask = (x, y) => y <= VY1 && y >= VY0 && (y >= VCY ? Math.abs(x + 0.5 - VCX) < VR : Math.hypot(x + 0.5 - VCX, y + 0.5 - VCY) < VR);
  // ports: in section, through the cylinder wall into each chest, at the top and the bottom
  const PT0 = CY0 + WALL + 2, PT1 = PT0 + 4, PB1 = CY1 - WALL - 2, PB0 = PB1 - 4;
  const port: Mask = (x, y) => ((y >= PT0 && y <= PT1) || (y >= PB0 && y <= PB1)) && ((x >= SCX1 - 5 && x <= CX0 + WALL - 1) || (x >= CX1 - WALL + 1 && x <= DCX0 + 5));
  const BED0 = y1 - 4;                                                // the bed-plate over the pit
  const bed = R(x0 + 4, BED0, x1 - 4, y1);

  /* 1. the bed-plate: a riveted girder from rim to rim */
  for (let y = BED0; y <= y1; y++) { if ((++rowTick & 7) === 0) yield; for (let x = x0 + 4; x <= x1 - 4; x++) iron(ctx, x, y, y === BED0 ? 2.0 : y === y1 ? 0.5 : 1.0, 2.0); }
  headRow(ctx, x0 + 6, BED0 + 2, x1 - 6, BED0 + 2, 6, bed);

  /* 2. the chests: plate boxes with a raised frame and two bolted valve covers each */
  const chest = (cx0: number, cy0: number, cx1: number, cy1: number) => {
    const m = R(cx0, cy0, cx1, cy1);
    for (let y = cy0; y <= cy1; y++) { for (let x = cx0; x <= cx1; x++) {
      const fr = x - cx0 < 3 || cx1 - x < 3 || y - cy0 < 3 || cy1 - y < 3;
      const lit = (y === cy0) || (x === cx0);
      iron(ctx, x, y, lit ? 2.1 : fr ? 1.5 : 1.0, fr ? 2.4 : 1.2);
    } }
    headRow(ctx, cx0 + 4, cy0 + 1, cx1 - 4, cy0 + 1, 6, m);
    headRow(ctx, cx0 + 4, cy1 - 2, cx1 - 4, cy1 - 2, 6, m);
    headRow(ctx, cx0 + 1, cy0 + 7, cx0 + 1, cy1 - 6, 6, m);
    headRow(ctx, cx1 - 2, cy0 + 7, cx1 - 2, cy1 - 6, 6, m);
    const ccx = (cx0 + cx1 + 1) / 2, rr = Math.min(11, (cx1 - cx0) / 2 - 4);
    for (const cy of [cy0 + Math.round((cy1 - cy0) * 0.3), cy0 + Math.round((cy1 - cy0) * 0.72)]) {
      for (let y = Math.floor(cy - rr); y <= cy + rr; y++) { for (let x = Math.floor(ccx - rr); x <= ccx + rr; x++) {
        const d = Math.hypot(x + 0.5 - ccx, y + 0.5 - cy);
        if (d >= rr) continue;
        const rim = d >= rr - 2, boss = d < 3, ring = d >= 5 && d < 6;
        iron(ctx, x, y, rim ? 2.2 : boss ? 1.9 : ring ? 0.45 : 1.15, rim || boss ? 2.6 : 1.6);
      } }
      boltCircle(ctx, ccx, cy, rr - 3.5, 8, Math.PI / 8, m);
    }
  };
  chest(SCX0, SCY0, SCX1, SCY1);
  chest(DCX0, DCY0, DCX1, DCY1);

  /* 3. the air vessel: a dome in riveted courses, its crown flange, the rising main above */
  for (let y = VY0; y <= VY1; y++) { if ((++rowTick & 7) === 0) yield; for (let x = Math.floor(VCX - VR); x <= VCX + VR; x++) {
    if (!vessel(x, y)) continue;
    const d = Math.hypot(x + 0.5 - VCX, y + 0.5 - VCY);
    const course = y > VCY && ((y - VY1) % 8 + 8) % 8 === 0;
    const edge = !vessel(x - 1, y) || !vessel(x + 1, y) || !vessel(x, y - 1);
    const lit = (x + 0.5 - VCX) < -VR + 3 || (y < VCY && d >= VR - 2 && x < VCX);
    iron(ctx, x, y, edge ? (lit ? 2.2 : 1.6) : course ? 0.5 : lit ? 1.5 : 1.15, edge || lit ? 2.4 : 1.4);
  } }
  for (let y = VY1 - 4; y > VCY; y -= 8) { if ((++rowTick & 7) === 0) yield; headRow(ctx, VCX - VR + 3, y, VCX + VR - 4, y, 6, vessel); }
  for (let k = 0; k < 9; k++) {                                        // a ring of heads round the crown
    const a = Math.PI + (Math.PI * (k + 0.5)) / 9;
    head(ctx, VCX + (VR - 3.5) * Math.cos(a) - 0.5, VCY + (VR - 3.5) * Math.sin(a) - 0.5, vessel);
  }
  const RMX = Math.round(VCX);
  hiddenLine(ctx, RMX - 3, 0, RMX - 3, VY0); hiddenLine(ctx, RMX + 2, 0, RMX + 2, VY0);

  /* 3b. the rod's guide yoke: two columns from the top cover up to a riveted crossbar over the
   *     gland, which carries the rod's upper guide (the pump's crosshead guide) */
  const YX0 = CX0 + 2, YX1 = CX1 - 2, YW = 5, YY0 = GLY0 - 8, YY1 = YY0 + 6;
  const yokeBar = R(YX0, YY0, YX1, YY1);
  for (let y = YY0; y < CY0 - 6; y++) { if ((++rowTick & 7) === 0) yield; for (let x = YX0; x <= YX1; x++) {
    const col = x - YX0 < YW || YX1 - x < YW, bar = yokeBar(x, y);
    if (!col && !bar) continue;
    const lit = (bar && y === YY0) || x === YX0 || x === YX1 - YW + 1;
    iron(ctx, x, y, lit ? 2.0 : bar && y === YY1 ? 0.5 : 1.1, 2.2);
  } }
  headRow(ctx, YX0 + 2, YY0 + 2, YX1 - 2, YY0 + 2, 6, yokeBar);
  headRow(ctx, YX0 + 1, YY1 + 4, YX0 + 1, CY0 - 10, 6, null);
  headRow(ctx, YX1 - 3, YY1 + 4, YX1 - 3, CY0 - 10, 6, null);

  /* 4. the covers, the gland and the rod above the cylinder */
  for (const [m, ya, yb] of [[topCover, CY0 - 6, CY0 - 1], [botCover, CY1 + 1, CY1 + 5]] as [Mask, number, number][]) {
    for (let y = ya; y <= yb; y++) { if ((++rowTick & 7) === 0) yield; for (let x = CX0 - 6; x <= CX1 + 6; x++) if (m(x, y)) iron(ctx, x, y, y === ya ? 2.2 : y === yb ? 0.6 : 1.3, 2.4); }
    headRow(ctx, CX0 - 4, ya + 2, CX1 + 4, ya + 2, 6, (x, y) => m(x, y) && (x < ROD0 - 2 || x > ROD1 + 2));
  }
  for (let y = GLY0; y <= GLY1; y++) { if ((++rowTick & 7) === 0) yield; for (let x = GL0; x <= GL1; x++) {
    if (!gland(x, y) && !glandFl(x, y)) continue;
    const fl = glandFl(x, y);
    iron(ctx, x, y, fl ? (y === GLY0 ? 2.2 : 1.5) : x === GL0 + 3 ? 1.8 : x === GL1 - 3 ? 0.6 : 1.1, fl ? 2.6 : 2.0);
  } }
  head(ctx, GL0 + 1, GLY0 + 1, glandFl); head(ctx, GL1 - 2, GLY0 + 1, glandFl);
  const rodPx = (x: number, y: number) => { const hi = x === ROD0 + 1; iron(ctx, x, y, hi ? 2.6 : x === ROD1 ? 0.6 : 1.3, 2.8); };
  for (let y = y0 - TILE * 2; y < GLY0; y++) { if ((++rowTick & 7) === 0) yield; for (let x = ROD0; x <= ROD1; x++) rodPx(x, y); }
  hiddenLine(ctx, ROD0, 0, ROD0, y0); hiddenLine(ctx, ROD1, 0, ROD1, y0);

  /* 5. the cylinder in section: the far wall of the bore (iron, lit), the piston on its rod, the
   *    walls and covers' cut faces as ink, the ports through to the chests */
  for (let y = CY0; y <= CY1; y++) { if ((++rowTick & 7) === 0) yield; for (let x = CX0; x <= CX1; x++) {
    if (!bore(x, y)) continue;
    const t = (x - (CX0 + WALL)) / (CX1 - CX0 - 2 * WALL);                // curved far wall: dark, one sheen
    iron(ctx, x, y, t > 0.28 && t < 0.36 ? 1.1 : t < 0.1 || t > 0.9 ? 0.45 : 0.7, 0.6);
  } }
  for (let y = CY0 + WALL; y < PY0; y++) { if ((++rowTick & 7) === 0) yield; for (let x = ROD0; x <= ROD1; x++) rodPx(x, y); }
  for (let y = PY0; y <= PY1; y++) { if ((++rowTick & 7) === 0) yield; for (let x = CX0 + WALL; x <= CX1 - WALL; x++) {
    const ringG = y === PY0 + 3 || y === PY1 - 3;
    iron(ctx, x, y, y === PY0 ? 2.4 : ringG ? 0.4 : y === PY1 ? 0.6 : 1.7, ringG ? 1.4 : 2.4);
  } }
  head(ctx, RC - 1, (PY0 + PY1) / 2 - 1, null, undefined, 2.4);         // the piston nut
  const cutWall: Mask = (x, y) => cyl(x, y) && !bore(x, y) && !port(x, y);
  cut(ctx, CX0, CY0, CX1, CY1, cutWall);
  // the ports: open passages cut through the walls, water in them (K1, as an opening in a section)
  for (let y = PT0; y <= PB1; y++) { if ((++rowTick & 7) === 0) yield; for (let x = SCX1 - 5; x <= DCX0 + 5; x++) {
    if (!port(x, y)) continue;
    iron(ctx, x, y, 0.3, 0.4);
    ctx.exact(x, y, P.K1, MARK.KEEP_WET);
  } }
  // the piston's stroke: hidden lines in the bore where its crown rides at the top and bottom
  dashes(ctx, CX0 + WALL + 1, CY0 + WALL + 2, CX1 - WALL - 1, CY0 + WALL + 2, (x) => x < ROD0 - 1 || x > ROD1 + 1);
  dashes(ctx, CX0 + WALL + 1, CY1 - WALL - 2, CX1 - WALL - 1, CY1 - WALL - 2, null);

  /* 6. the suction branch: from the chest's foot down into the rim, then west to the main, as
   *    hidden lines (the main's own run is `prop pipe ... kind=suction-main`) */
  const SBX0 = SCX0 + 6, SBX1 = SBX0 + 9;
  for (let y = SCY1 + 1; y < BED0; y++) { if ((++rowTick & 7) === 0) yield; for (let x = SBX0; x <= SBX1; x++) iron(ctx, x, y, x === SBX0 ? 1.8 : x === SBX1 ? 0.5 : 1.0, 2.0); }
  let main = -1;
  for (const q of ctx.room.props) if (q.kind === 'pipe' && q.args.kind === 'suction-main') { main = q.y * TILE; break; }
  if (main > 0) {
    hiddenLine(ctx, SBX0, y1, SBX0, main + 1); hiddenLine(ctx, SBX1, y1, SBX1, main + 8);
    hiddenLine(ctx, 0, main + 1, SBX0, main + 1); hiddenLine(ctx, 0, main + 8, SBX1, main + 8);
  }
};
