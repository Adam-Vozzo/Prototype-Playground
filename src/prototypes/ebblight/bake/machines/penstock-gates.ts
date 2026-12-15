// The penstock gates (r01 West Sluice; WORLD.md 3 r01 "Machine", RULINGS R13 "Stand-ins", WD1,
// AD7). Three penstock gates on screw spindles with their headbeam: the nursery's sluice. The
// headbeam and the walkway are play-plane iron and masonry (drawn in section); the painter draws
// what hangs from them and stands on them. Each gate, from the top:
//   - the headstock on the beam: a cast pedestal with its cap and a hand-wheel, the spindle's
//     thread standing up out of it as high as the gate is open (a rising spindle);
//   - the spindle down through the beam to the leaf's lifting lug, threaded (2 px pitch);
//   - two channel guides from the beam to the bed, the leaf sliding in them: a riveted plate with
//     its frame, two stiffeners and a centre rib, a cast lip along its foot;
//   - under a raised leaf, the culvert mouth it uncovers: a dark opening with its sill.
// The west gate is raised, the middle one shut to the bed, the east one (under the walkway, whose
// top carries its headstock) half open. Growth (r01.room): `+` (15,22), (30,18), (46,24), one on
// each leaf, within 16 px of heads. Strings `!` hang from the beam in front of the leaves.
// Geometry comes from the tiles in the prop box (the beam, the walkway, the bed), so it follows the
// room file. Plate iron (L2, FLAT), iron on the substrate, light factors 1.5 and 0.8 of the organ.
// Node-safe, erasable syntax only.
import { H, TILE, W, type PaintCtx, type PropDef, type PropPainter } from '../../contracts';
import { hiddenLine } from '../materials';
import { head, headRow, iron, type Mask } from './draw';

interface Gate { gx0: number; gx1: number; top: number; leaf0: number; leaf1: number; bed: number; stand: number; rise: number }

export const paint: PropPainter = function* (ctx: PaintCtx, p: PropDef) {
  let rowTick = 0;   // round 2 (PF4): yield every 8 rows of a pixel loop, so no bake step runs past 2 ms
  const x0 = p.x * TILE, y0 = p.y * TILE, x1 = (p.x + p.w) * TILE - 1, y1 = (p.y + p.h) * TILE - 1;
  const solid = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x] === 1;
  const down = (x: number, y: number) => { while (y < H - 1 && !solid(x, y)) y++; return y; };   // first solid at or below
  const under = (x: number, y: number) => { while (y < H - 1 && solid(x, y)) y++; return y; };   // first open at or below

  /* the headbeam: the first solid row in the box's west part, its underside and its east end */
  const bx = x0 + 20;
  const beamTop = down(bx, y0), beamBot = under(bx, beamTop);
  let beamEnd = bx;
  while (beamEnd < x1 && solid(beamEnd + 1, beamTop + 2)) beamEnd++;
  /* the walkway east of the beam carries the third gate */
  const wx = x1 - 16;
  const walkTop = down(wx, beamBot), walkBot = under(wx, walkTop);

  const span = beamEnd - x0 - 8, GW = Math.min(58, Math.floor(span / 2) - 6);
  const gates: Gate[] = [];
  const gA = x0 + 6, gB = gA + GW + 12;
  const bedA = down(gA + (GW >> 1), beamBot), bedB = down(gB + (GW >> 1), beamBot), bedC = down(wx, walkBot);
  // west: raised (leaf from under the beam, 45 px tall), the spindle standing high
  gates.push({ gx0: gA, gx1: gA + GW, top: beamBot, leaf0: beamBot + 2, leaf1: beamBot + 48, bed: bedA, stand: beamTop, rise: 34 });
  // middle: shut, its foot on the bed
  gates.push({ gx0: gB, gx1: gB + GW, top: beamBot, leaf0: beamBot + 26, leaf1: bedB - 1, bed: bedB, stand: beamTop, rise: 6 });
  // east, under the walkway: half open
  const CW = Math.min(GW - 12, x1 - (beamEnd + 18));
  if (CW > 24) gates.push({ gx0: x1 - 6 - CW, gx1: x1 - 6, top: walkBot, leaf0: walkBot + 3, leaf1: walkBot + 3 + Math.round((bedC - walkBot) * 0.55), bed: bedC, stand: walkTop, rise: 18 });

  for (const g of gates) {
    const G = 5;                                                   // guide width
    const L0 = g.gx0 + G, L1 = g.gx1 - G;                          // the leaf between the guides
    const cx = (g.gx0 + g.gx1) >> 1;

    /* the culvert mouth under a raised leaf */
    if (g.leaf1 < g.bed - 8) {
      // Round 3 (AD8: "r01-high's open penstock is a flat K1 hole 49 x 49 px"): the mouth is drawn
      // as the culvert's barrel seen down its length: the frame's reveal, two lining rings stepping
      // in (lit on their top and west edges, as every iron edge here), the ring joints between them
      // and the dark barrel at the middle, so under water it keeps its drawing in the dark steps.
      const mt = g.leaf1 + 1, mb = g.bed - 4;
      for (let y = mt; y < g.bed; y++) { if ((++rowTick & 7) === 0) yield; for (let x = L0; x <= L1; x++) {
        const sill = y >= g.bed - 3;
        if (sill) { iron(ctx, x, y, y === g.bed - 3 ? 1.6 : 0.9, 2.0); continue; }
        const dx = Math.min(x - L0, L1 - x), dy = Math.min(y - mt, mb - y), d = Math.min(dx, dy);
        const litEdge = (dy === d && y - mt === d) || (dx === d && x - L0 === d);
        let k = y < mt + 3 ? 0.12 : 0.3;
        if (d === 3 || d === 8) k = litEdge ? (d === 3 ? 1.0 : 0.75) : 0.45;
        else if (d > 3 && d < 8) k = 0.55;
        else if (d > 8) k = (dx > 8 && dy > 8 && ((x - L0) - (y - mt)) % 7 === 0 && dy === d) ? 0.3 : 0.16;
        iron(ctx, x, y, k, d === 3 || d === 8 ? 1.4 : 0.6);
      } }
    }
    /* guides: channel irons, lit west flange, dark slot, bolted to the wall every 12 px */
    const guide: Mask = (x, y) => y >= g.top && y < g.bed && ((x >= g.gx0 && x < L0) || (x > L1 && x <= g.gx1));
    for (let y = g.top; y < g.bed; y++) { if ((++rowTick & 7) === 0) yield; for (let i = 0; i < G; i++) {
      for (const [x, west] of [[g.gx0 + i, true], [g.gx1 - i, false]] as [number, boolean][]) {
        const outer = i === 0, slot = i === G - 1;
        iron(ctx, x, y, outer ? (west ? 1.9 : 0.6) : slot ? 0.3 : 1.2, outer ? 2.4 : slot ? 0.6 : 1.8);
      }
    } }
    for (let y = g.top + 4; y < g.bed - 2; y += 12) { if ((++rowTick & 7) === 0) yield; { head(ctx, g.gx0 + 1, y, guide); head(ctx, g.gx1 - 2, y, guide); } }

    /* the leaf */
    const ST = [g.leaf0 + Math.round((g.leaf1 - g.leaf0) * 0.34), g.leaf0 + Math.round((g.leaf1 - g.leaf0) * 0.68)];
    const leaf: Mask = (x, y) => x >= L0 && x <= L1 && y >= g.leaf0 && y <= g.leaf1;
    for (let y = g.leaf0; y <= g.leaf1; y++) { if ((++rowTick & 7) === 0) yield; for (let x = L0; x <= L1; x++) {
      const frame = x < L0 + 3 || x > L1 - 3 || y < g.leaf0 + 3;
      const lip = y > g.leaf1 - 4;
      const stiff = ST.some((s) => y >= s && y < s + 3);
      const rib = Math.abs(x - cx) <= 1;
      let k = 1.0, h = 1.0;
      if (frame || stiff || rib) { k = 1.6; h = 2.2; }
      if ((frame && (x === L0 || y === g.leaf0)) || (stiff && ST.includes(y))) k = 2.1;
      if (x === L1) k = 0.5;
      if (lip) { k = y === g.leaf1 - 3 ? 2.0 : y === g.leaf1 ? 0.4 : 1.3; h = 2.6; }
      iron(ctx, x, y, k, h);
    } }
    for (const s of ST) {
      headRow(ctx, L0 + 5, s - 3, cx - 4, s - 3, 6, leaf);
      headRow(ctx, cx + 4, s + 4, L1 - 4, s + 4, 6, leaf);
    }
    headRow(ctx, L0 + 1, g.leaf0 + 5, L0 + 1, g.leaf1 - 6, 6, leaf);
    headRow(ctx, L1 - 2, g.leaf0 + 5, L1 - 2, g.leaf1 - 6, 6, leaf);
    headRow(ctx, L0 + 5, g.leaf1 - 6, L1 - 4, g.leaf1 - 6, 6, leaf);
    // the lifting lug on the leaf's head
    for (let y = g.leaf0 - 4; y < g.leaf0; y++) { if ((++rowTick & 7) === 0) yield; for (let x = cx - 3; x <= cx + 3; x++) {
      const d = Math.hypot(x + 0.5 - (cx + 0.5), y + 0.5 - g.leaf0);
      if (d < 4) iron(ctx, x, y, d < 1.5 ? 0.3 : 1.8, 2.4);
    } }

    /* the spindle: from the lug up through the beam (hidden) to the headstock, threaded */
    const thread = (x: number, y: number) => {
      const t = (((ctx.oy + y) % 2) + 2) % 2 === 0;
      iron(ctx, x, y, x === cx - 1 ? (t ? 2.0 : 1.2) : x === cx + 1 ? 0.5 : t ? 1.5 : 0.9, t ? 2.6 : 2.0);
    };
    for (let y = g.top; y < g.leaf0 - 4; y++) { if ((++rowTick & 7) === 0) yield; for (let x = cx - 1; x <= cx + 1; x++) thread(x, y); }
    hiddenLine(ctx, cx - 1, g.stand, cx - 1, g.top - 1); hiddenLine(ctx, cx + 2, g.stand, cx + 2, g.top - 1);

    /* the headstock on the beam: pedestal, cap, hand-wheel, the spindle standing out of it */
    const PB = g.stand - 1, PT = g.stand - 11;
    for (let y = PT; y <= PB; y++) { if ((++rowTick & 7) === 0) yield;
      const half = y > PB - 2 ? 8 : y < PT + 3 ? 6 : 4;          // foot, cap, waist
      for (let x = cx - half; x <= cx + half; x++) {
        const lit = x === cx - half || y === PT || y === PB - 1;
        iron(ctx, x, y, lit ? 1.9 : x === cx + half ? 0.5 : 1.05, 2.4);
      }
    }
    head(ctx, cx - 7, PB - 1, null); head(ctx, cx + 6, PB - 1, null);
    const WY = PT - 3, WR = 7;
    for (let y = WY - WR; y <= WY + 1; y++) { if ((++rowTick & 7) === 0) yield; for (let x = cx - WR - 1; x <= cx + WR + 1; x++) {
      // the hand-wheel seen edge-on from a little above: a flat ellipse, rim and two spokes
      const u = (x + 0.5 - (cx + 0.5)) / (WR + 1), v = (y + 0.5 - WY) / 2.2;
      const d = Math.hypot(u, v);
      if (d < 1 && (d >= 0.7 || Math.abs(u) < 0.12)) iron(ctx, x, y, v < 0 ? 2.2 : 1.2, 2.8);
    } }
    for (let y = PT - 1 - g.rise; y < PT; y++) { if ((++rowTick & 7) === 0) yield; for (let x = cx - 1; x <= cx + 1; x++) if (!(y > WY - 3 && y < WY + 2)) thread(x, y); }
    // the thread's cap nut
    for (let y = PT - 3 - g.rise; y < PT - 1 - g.rise; y++) { if ((++rowTick & 7) === 0) yield; for (let x = cx - 2; x <= cx + 2; x++) iron(ctx, x, y, 1.8, 2.6); }
  }
  void y1;
};
