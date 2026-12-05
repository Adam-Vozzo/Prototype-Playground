// The pump rod's crosshead in its guide frame (r21 Rod Shaft; WORLD.md 3 r21 "Machine", RULINGS
// R13 "Stand-ins", WD1, AD7). Round 1 drew it plainly; round 2 paints it:
//   - two built-up guide columns (x 24-25 and x 40-41): a lit outer flange, a riveted web, a
//     polished inner flange, standing on bolted foot plates whose holding-down bolts run on into the
//     bed as hidden lines;
//   - four cross girders at rows 12, 16, 20 and 24 (where the room's rivet-button points sit),
//     riveted, with X braces in the bays between the middle two;
//   - two slide bars either side of the crosshead's path, bolted to every girder;
//   - the rod (x 30-31), polished, from r20's crank to the Heart's gland, running on through the
//     ceiling and the bed as hidden lines so it arrives in r20 and r22 at the same place;
//   - the crosshead at the bottom of its stroke (rows 26-27, 6 x 2 tiles: the round-2 mover's
//     platform), drawn in section: cut ink and hatch, an S1 cut line on its deck, the gudgeon pin's
//     boss lit in its middle, slipper shoes on the slide bars. Its bolts are Stud heads: the Studs
//     that ride it sit among them.
// Den D2's chamber (x 15-26, rows 2-9) is the den's own region (R5f): nothing here is drawn in it
// (WD fix 8). The prop box is x 24-41, full height (90 x 180 px); positions are fractions of an
// 18-tile box so a resized prop keeps its proportions. Node-safe, erasable syntax only.
import { COLS, H, ROWS, TILE, TILE_ID, W, type PaintCtx, type PropDef, type PropPainter } from '../../contracts';
import { hiddenLine } from '../materials';
import { cut, denTiles, head, headRow, iron, type Mask } from './draw';

export const paint: PropPainter = (ctx: PaintCtx, p: PropDef) => {
  const x0 = p.x * TILE, x1 = (p.x + p.w) * TILE - 1;
  const y0 = p.y * TILE, y1 = (p.y + p.h) * TILE - 1;
  const bw = x1 - x0 + 1;
  const tx = (t: number) => x0 + Math.round((t * bw) / 18);
  const GL0 = tx(0), GL1 = tx(2) - 1, GR0 = tx(16), GR1 = tx(18) - 1;       // guide columns, inclusive
  const RD0 = tx(6), RD1 = tx(8) - 1;                                     // the rod
  const CH0 = tx(4), CH1 = tx(10) - 1;                                    // the crosshead
  const SL0 = CH0 - 5, SR0 = CH1 + 1;                                     // slide bars [S, S+4]
  const TIES = [12, 16, 20, 24].map((r) => r * TILE).filter((y) => y >= y0 && y + 5 <= y1);
  const CHY0 = Math.min(y1 - 2 * TILE, 26 * TILE) - 2, CHY1 = CHY0 + 2 * TILE + 3;
  let BED = y1 + 1;                                                       // the bed under the columns
  for (let y = TIES.length ? TIES[TIES.length - 1] : y0; y <= y1; y++) if (ctx.solid[y * W + GL0 + 4]) { BED = y; break; }

  // den D2's region: no machine pixel in it
  const den = denTiles(ctx, COLS, ROWS, (t) => t !== TILE_ID.MASONRY && t !== TILE_ID.IRON && t !== TILE_ID.DOOR && t !== TILE_ID.PIPE && t !== TILE_ID.BORE);
  const free: Mask = (x, y) => !den || !den[Math.floor(y / TILE) * COLS + Math.floor(x / TILE)];
  const put = (x: number, y: number, k: number, h: number) => { if (free(x, y)) iron(ctx, x, y, k, h); };
  const rivet: Mask = (x, y) => free(x, y);

  /* 1. X braces in the two bays between the middle girders (thin: they cast nothing) */
  if (TIES.length >= 3) {
    for (let b = 1; b < TIES.length - 1; b++) {
      const ya = TIES[b] + 5, yb = TIES[b + 1] - 1;
      for (const [xa, xb] of [[GL1 + 1, SL0 - 1], [SR0 + 5, GR0 - 1]]) {
        for (let y = ya; y <= yb; y++) {
          const t = (y - ya) / Math.max(1, yb - ya);
          const xd = Math.round(xa + (xb - xa) * t), xe = Math.round(xb - (xb - xa) * t);
          put(xd, y, 1.3, 1.8); put(xd + 1, y, 0.7, 1.6);
          put(xe, y, 1.3, 1.8); put(xe + 1, y, 0.7, 1.6);
        }
      }
    }
  }
  /* 2. cross girders: a lit top flange, a riveted web, a dark bottom flange */
  for (const ty of TIES) {
    for (let y = ty; y < ty + 5; y++) for (let x = GL1 + 1; x < GR0; x++) put(x, y, y === ty ? 2.0 : y === ty + 4 ? 0.6 : 1.0, y === ty || y === ty + 4 ? 2.2 : 1.4);
    headRow(ctx, GL1 + 3, ty + 2, GR0 - 3, ty + 2, 6, (x, y) => rivet(x, y) && (x < RD0 - 2 || x > RD1 + 2));
  }
  /* 3. the guide columns: outer flange lit, web riveted, inner flange polished */
  for (let y = y0; y < BED; y++) {
    for (let x = GL0; x <= GL1; x++) { const i = x - GL0; put(x, y, i === 0 ? 1.9 : i >= GL1 - GL0 - 1 ? (i === GL1 - GL0 ? 0.6 : 2.3) : 0.9, i === 0 || i >= GL1 - GL0 - 1 ? 2.4 : 1.4); }
    for (let x = GR0; x <= GR1; x++) { const i = GR1 - x; put(x, y, i === 0 ? 1.6 : i >= GR1 - GR0 - 1 ? (i === GR1 - GR0 ? 0.6 : 2.3) : 0.9, i === 0 || i >= GR1 - GR0 - 1 ? 2.4 : 1.4); }
  }
  for (let y = y0 + 3; y < BED - 6; y += 6) { head(ctx, GL0 + 3, y, rivet); head(ctx, GR1 - 4, y, rivet); }
  /* foot plates on the bed, and their bolts on into it */
  for (const [fa, fb] of [[GL0 - 4, GL1 + 4], [GR0 - 4, GR1 + 4]]) {
    for (let y = BED - 4; y < BED; y++) for (let x = fa; x <= fb; x++) put(x, y, y === BED - 4 ? 2.0 : 1.1, 2.4);
    head(ctx, fa + 1, BED - 3, rivet); head(ctx, fb - 2, BED - 3, rivet);
    hiddenLine(ctx, fa + 2, BED, fa + 2, H - 1); hiddenLine(ctx, fb - 1, BED, fb - 1, H - 1);
  }
  /* 4. slide bars beside the crosshead's path, from the first girder to the last */
  const SY0 = TIES.length ? TIES[0] : y0, SY1 = TIES.length ? TIES[TIES.length - 1] + 24 : y1;
  for (let y = SY0; y <= Math.min(SY1, BED - 1); y++) for (let i = 0; i < 5; i++) {
    put(SL0 + i, y, i === 4 ? 2.4 : i === 0 ? 0.6 : 1.2, 2.6);
    put(SR0 + i, y, i === 0 ? 2.4 : i === 4 ? 0.6 : 1.2, 2.6);
  }
  for (const ty of TIES) { head(ctx, SL0 + 1, ty + 1, rivet); head(ctx, SR0 + 2, ty + 1, rivet); }
  /* 5. the rod: polished, a highlight one px in from its west edge; through masonry, hidden lines */
  for (let y = y0; y <= y1; y++) for (let x = RD0; x <= RD1; x++) {
    if (y >= CHY0 && y <= CHY1) continue;
    put(x, y, x === RD0 + 1 ? 2.6 : x === RD0 || x === RD1 ? 0.6 : 1.2, 2.8);
  }
  hiddenLine(ctx, RD0, y0, RD0, y1); hiddenLine(ctx, RD1, y0, RD1, y1);
  /* 6. the crosshead in section, its shoes on the slide bars, the gudgeon pin's boss */
  const body: Mask = (x, y) => x >= CH0 && x <= CH1 && y >= CHY0 && y <= CHY1 && free(x, y)
    && Math.hypot(x + 0.5 - (RD0 + RD1 + 1) / 2, y + 0.5 - (CHY0 + CHY1 + 1) / 2) >= 5;
  for (const sx of [SL0, SR0]) for (let y = CHY0 - 2; y <= CHY1 + 2; y++) for (let i = 0; i < 5; i++) {
    put(sx + i, y, y === CHY0 - 2 ? 2.2 : y === CHY1 + 2 ? 0.5 : 1.5, 2.8);
  }
  for (const sx of [SL0 + 1, SR0 + 2]) { head(ctx, sx, CHY0 + 1, rivet); head(ctx, sx, CHY1 - 3, rivet); }
  cut(ctx, CH0, CHY0, CH1, CHY1, body);
  const pcx = (RD0 + RD1 + 1) / 2, pcy = (CHY0 + CHY1 + 1) / 2;
  for (let y = Math.floor(pcy - 5); y <= pcy + 5; y++) for (let x = Math.floor(pcx - 5); x <= pcx + 5; x++) {
    const d = Math.hypot(x + 0.5 - pcx, y + 0.5 - pcy);
    if (d >= 5) continue;
    put(x, y, d < 1.6 ? 0.4 : d >= 3.6 ? 2.4 : 1.4, 3.0);
  }
};
