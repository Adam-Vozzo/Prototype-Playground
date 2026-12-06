// The bar screen (r32 Outfall; WORLD.md 3 r32 "Machine", RULINGS R13 "Stand-ins", WD1, AD7).
// The outfall arch is the room's vista (R10, R12): its far hall ends in pale grate haze, and the
// screen stands across it as open bars, so the haze shows between them and the bars read as
// silhouettes against it, lit or not. Parts, top to bottom:
//   - the head girder across the arch at springing height: a plate girder with flanges, web
//     stiffeners and two rivet rows, running on into the east wall as hidden lines;
//   - the rake's trolley on the girder's top flange (two wheels, the winch drum and its hub);
//   - nine flat bars, 5 px at 9 px pitch (a lit west edge), hung from the girder; one is broken
//     out in the middle, its two stubs left;
//   - a channel post at each jamb, the guides the rake ran in;
//   - two spacer ties across the bars, riveted at 6 px;
//   - the seating angle and, under it, the cast cill (its end in section: K0, hatch, S1 cut line),
//     held down into the bed by bolts shown as hidden lines (its west end drawn cut);
//   - the raking arm, fallen: its toothed head lies on the cill at the screen's foot and its shaft
//     leans east against the bars. A beam with teeth hanging from it: the Lintel's leaf, which the
//     Lintels walk past on their way down the spillway.
// Growth (r32.room): `+` (46,30), (52,26), (58,31) find bolt heads on the seating angle and the
// lower tie within 16 px. Geometry is in fractions of the prop box (r32: x 44-61, y 8-33, 90 x 130
// px), so a resized box keeps its proportions. Node-safe, erasable syntax only.
import { H, TILE, W, type PaintCtx, type PropDef, type PropPainter } from '../../contracts';
import { hiddenLine } from '../materials';
import { cut, head, iron, seg } from './draw';

export const paint: PropPainter = (ctx: PaintCtx, p: PropDef) => {
  const x0 = p.x * TILE, y0 = p.y * TILE, x1 = (p.x + p.w) * TILE - 1, y1 = (p.y + p.h) * TILE - 1;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const fy = (f: number) => y0 + Math.round(f * bh);
  const fx = (f: number) => x0 + Math.round(f * bw);

  /* the head girder: [GY0, GY1] */
  const GY0 = fy(0.215), GY1 = GY0 + 11;
  const inGirder = (x: number, y: number) => x >= x0 && x <= x1 && y >= GY0 && y <= GY1;
  /* the cill (section) and the seating angle above it */
  const CY0 = y1 - 8, AY0 = CY0 - 6;
  /* bars */
  const PW = 7;                                                      // the side posts (rake guides) [x0, x0+PW) and (x1-PW, x1]
  const BX0 = x0 + PW + 1, PITCH = 9, BW = 5;
  const bars: number[] = [];
  for (let x = BX0; x + BW - 1 <= x1 - PW - 2; x += PITCH) bars.push(x);
  const broken = bars.length >> 1;                                  // the bar knocked out
  const BRK0 = fy(0.42), BRK1 = fy(0.86);
  /* spacer ties */
  const TIES = [fy(0.505), fy(0.705)];

  /* 1. bars, from the girder's underside to the seating angle */
  for (let b = 0; b < bars.length; b++) {
    const bx = bars[b];
    for (let y = GY1 + 1; y < AY0; y++) {
      if (b === broken && y >= BRK0 && y <= BRK1) continue;
      const stub = b === broken && (y === BRK0 - 1 || y === BRK1 + 1);
      for (let i = 0; i < BW; i++) {
        const lit = i === 0;
        iron(ctx, bx + i, y, stub ? 0.5 : lit ? 1.9 : 0.8, lit ? 2.4 : 1.6);
      }
    }
  }
  /* 1b. the side posts: channel guides the rake ran in, flanges lit, web riveted at 6 px */
  for (let y = GY1 + 1; y < AY0; y++) for (let i = 0; i < PW; i++) {
    const fl = i === 0 || i === PW - 1, inner = i === PW - 2 || i === 1;
    iron(ctx, x0 + i, y, fl ? 1.8 : inner ? 0.6 : 0.95, fl ? 2.4 : 1.4);
    iron(ctx, x1 - i, y, fl ? 1.8 : inner ? 0.6 : 0.95, fl ? 2.4 : 1.4);
  }
  for (let y = GY1 + 4; y < AY0 - 2; y += 6) { head(ctx, x0 + 2, y, null); head(ctx, x1 - 4, y, null); }

  /* 2. spacer ties: a 3 px flat with a lit top, a bolt where it crosses each bar */
  for (const ty of TIES) {
    for (let y = ty; y < ty + 3; y++) for (let x = bars[0] - 2; x <= bars[bars.length - 1] + BW + 1; x++) {
      iron(ctx, x, y, y === ty ? 1.8 : 0.9, y === ty ? 2.4 : 1.8);
    }
    for (let x = bars[0] + 1; x <= bars[bars.length - 1] + BW; x += 6) head(ctx, x, ty + 1, null);
  }
  // spacer bolts through the bars every 12 px between the ties (their tubes sit behind the bars):
  // the heads rivet-buttons grow on
  const SPY = (GY1 + TIES[0]) >> 1;
  for (let y = SPY; y < AY0 - 4; y += 12) {
    if (TIES.some((t) => Math.abs(y - t) < 5)) continue;
    for (let b = 0; b < bars.length; b++) if (b !== broken || y < BRK0 || y > BRK1) head(ctx, bars[b] + 2, y, null);
  }
  /* 3. the head girder: flanges raised, web flat, stiffeners every 18 px, two rivet rows */
  for (let y = GY0; y <= GY1; y++) for (let x = x0; x <= x1; x++) {
    const flange = y <= GY0 + 1 || y >= GY1 - 1;
    const stiff = !flange && (((ctx.ox + x) % 18) + 18) % 18 < 2;
    const edge = y === GY0 || y === GY1;
    iron(ctx, x, y, edge && y === GY0 ? 2.2 : flange || stiff ? 1.7 : 0.8, flange || stiff ? 2.4 : 1.2);
  }
  for (let x = x0 + 3; x < x1 - 2; x += 6) {
    if ((((ctx.ox + x) % 18) + 18) % 18 < 3) continue;
    head(ctx, x, GY0 + 3, inGirder); head(ctx, x, GY1 - 4, inGirder);
  }
  // the girder runs on into the east wall, and its bearing into the west jamb's masonry if any
  hiddenLine(ctx, x1 + 1, GY0, W - 1, GY0); hiddenLine(ctx, x1 + 1, GY1, W - 1, GY1);

  /* 4. the rake's trolley on the top flange: a frame on two wheels, the winch drum above */
  const TX0 = fx(0.64), TX1 = TX0 + 22, TY1 = GY0 - 1, TY0 = TY1 - 9;
  const DCX = TX0 + 11, DCY = TY0 - 2, DR = 7.5;
  for (let y = TY0; y <= TY1; y++) for (let x = TX0; x <= TX1; x++) {
    const w1 = Math.hypot(x - (TX0 + 4.5), y - (TY1 - 2.5)) < 3.6, w2 = Math.hypot(x - (TX1 - 4.5), y - (TY1 - 2.5)) < 3.6;
    const frame = y >= TY0 && y <= TY0 + 3;
    if (!w1 && !w2 && !frame) continue;
    const hub = Math.hypot(x - (TX0 + 4.5), y - (TY1 - 2.5)) < 1.2 || Math.hypot(x - (TX1 - 4.5), y - (TY1 - 2.5)) < 1.2;
    iron(ctx, x, y, hub ? 0.4 : frame && y === TY0 ? 2.0 : w1 || w2 ? 1.5 : 1.0, 2.2);
  }
  for (let y = Math.floor(DCY - DR); y <= DCY + DR; y++) for (let x = Math.floor(DCX - DR); x <= DCX + DR; x++) {
    const d = Math.hypot(x - DCX, y - DCY);
    if (d >= DR) continue;
    const rim = d >= DR - 2, hubR = d < 2.5, groove = !rim && !hubR && Math.abs(((x + ctx.ox) % 3 + 3) % 3) === 0;
    iron(ctx, x, y, rim ? 2.0 : hubR ? 1.6 : groove ? 0.5 : 0.9, rim ? 2.6 : 1.6);
  }
  head(ctx, DCX - 1, DCY - 1, null, undefined, 0.4);

  /* 5. the seating angle (lit iron, bolts at 6 px) and the cill under it in section */
  for (let y = AY0; y < CY0; y++) for (let x = x0 + 1; x <= x1; x++) iron(ctx, x, y, y === AY0 ? 2.0 : 1.1, y === AY0 ? 2.4 : 1.8);
  for (let x = x0 + 4; x < x1 - 1; x += 6) head(ctx, x, AY0 + 2, null);
  // the cill: a cast-iron sole plate on the bed, under water at every tide, lit like plate so the
  // food on the angle's bolts shows on it; only its two ends are drawn cut (in section)
  for (let y = CY0; y <= y1; y++) for (let x = x0 + 1; x <= x1; x++) {
    const rib = (((ctx.ox + x) % 18) + 18) % 18 < 2;
    iron(ctx, x, y, y === CY0 ? 1.6 : rib ? 1.3 : 0.85, rib ? 2.2 : 1.4);
  }
  cut(ctx, x0 + 1, CY0, x0 + 5, y1, (x, y) => x >= x0 + 1 && x <= x0 + 5 && y >= CY0 && y <= y1);
  for (let k = 0; k < 4; k++) {                                       // holding-down bolts into the bed
    const hx = x0 + 10 + Math.round((k * (bw - 20)) / 3);
    hiddenLine(ctx, hx, y1 + 1, hx, H - 1);
  }

  /* 6. the fallen raking arm: the toothed head on the cill, the shaft leaning on the bars */
  const RH0 = x0 + 6, RH1 = x0 + Math.round(0.34 * bw), RHY = CY0 - 21;   // head bar [RH0, RH1], top row RHY
  const SAX = RH1, SAY = RHY + 1, SBX = x1 - 3, SBY = fy(0.47);
  const shaft = (x: number, y: number) => seg(x, y, SAX, SAY, SBX, SBY)[0] < 2.1;
  const ra = Math.min(RHY - 1, SBY - 3), rb = Math.max(y1, SAY + 3);
  for (let y = ra; y <= rb; y++) for (let x = RH0 - 1; x <= x1; x++) {
    const bar = x >= RH0 && x <= RH1 && y >= RHY && y < RHY + 4;
    const tine = x >= RH0 && x <= RH1 - 1 && y >= RHY + 4 && y < RHY + 13 && (((x - RH0) % 4) + 4) % 4 < 2;
    const sh = !bar && !tine && shaft(x, y);
    if (!bar && !tine && !sh) continue;
    const top = (bar && y === RHY) || (sh && !shaft(x, y - 1));
    iron(ctx, x, y, top ? 2.0 : tine ? 0.7 : 1.0, top ? 2.6 : 2.0);
  }
  for (let x = RH0 + 2; x < RH1 - 1; x += 6) head(ctx, x, RHY + 1, (_x, y) => y === RHY + 1 || y === RHY + 2);
};
