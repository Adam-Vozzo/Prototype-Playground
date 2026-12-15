// The volute (r12 Volute Cistern; ref-2, ref2_cistern.py stage 1 "the machine" and stage 2 "the
// machine: plate iron in flat steps"). A pump casing standing on its bed-plate: the scroll opens
// to the west, where the discharge nozzle rises into the riser (the rising main); a cover with its
// bolt circle and ring, the hub and shaft end, six ribs, the horizontal split line with a rivet row
// either side, the edge flange round the scroll with its rivets, flanges on the nozzle and riser,
// and the stub of the suction main leaving east along the bed. Plate iron (L2, FLAT), iron on the
// substrate, rivet heads on the substrate, light factors 1.5 for every family and 0.8 of the
// organ. ref-2's numbers, scaled so the scroll fills the prop box's width (ref-2: 102 px; r12's
// box: 95); rivet pitch stays 6 px. Round 3 (R15, deferred from round 2): r12's box is 21 tiles
// (105 px, scale 1.03), so the casing is ref-2's size (about 92 px across), and it stands on the sump's
// bed at y 160, as ref-2's does; strings stand on its crown (validator rule 5, fx/strings.ts) and its
// discharge joins the room's hidden rising main (below). Node-safe, erasable syntax only.
import { H, LAYER, TILE, W, type PaintCtx, type PropDef, type PropPainter } from '../../contracts';
import { COL, SUB, hByte, hiddenLine, linRgb, setSub } from '../materials';

const IRON = COL.IRON;                 // eblib '#59656b'
const ALL = 1.5, ORGAN = 0.8;

export const paint: PropPainter = function* (ctx: PaintCtx, p: PropDef) {
  let rowTick = 0;   // round 2 (PF4): yield every 8 rows of a pixel loop, so no bake step runs past 2 ms
  const x0 = p.x * TILE, y0 = p.y * TILE, x1 = (p.x + p.w) * TILE - 1, y1 = (p.y + p.h) * TILE - 1;
  const s = (x1 - x0 + 1) / 102;
  const R1 = 51 * s, R0 = 34 * s;
  const A0 = Math.acos(R0 / R1);                                   // the tongue of the volute
  const MCX = x0 + Math.round(R1);
  const MCY = y1 + 1 - Math.round(45 * s);                         // ref-2: the bed is 45 px under the centre
  const NOZ0 = Math.floor(MCX - R1), NOZ1 = Math.floor(MCX - R0);
  const NOZT = MCY - Math.round(40 * s);                           // nozzle top
  const MAIN0 = MCY + Math.round(29 * s), MAIN1 = MCY + Math.round(43 * s);
  const BED = y1 + 1;
  const SAD0 = MCY + Math.round(39 * s);
  const RCOV = 22 * s, RRING = 19.5 * s, RBOLT = 15.5 * s;

  const inBox = (x: number, y: number) => x >= x0 && x <= x1 + 60 && y >= y0 && y <= y1;
  const rv = (x: number, y: number) => {
    const ang = Math.atan2(-(y - MCY), MCX - x);
    const turn = ((((ang - A0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI);
    return R0 + (R1 - R0) * turn;
  };
  const dmOf = (x: number, y: number) => Math.hypot(x - MCX, y - MCY);
  const casing = (x: number, y: number) => dmOf(x, y) < rv(x, y);
  const R = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => x >= ax && x < bx && y >= ay && y < by;
  const nozzle = (x: number, y: number) => R(x, y, NOZ0, NOZT, NOZ1, MCY);
  // the riser climbs from the nozzle to the first masonry above it (the lid), out of the box if it must
  const rcx = (NOZ0 + NOZ1) >> 1;
  let RTOP = y0;
  while (RTOP > 0 && !ctx.solid[(RTOP - 1) * W + rcx]) RTOP--;
  const riser = (x: number, y: number) => R(x, y, NOZ0 + 1, RTOP, NOZ1 - 1, NOZT);
  const flNoz = (x: number, y: number) => R(x, y, NOZ0 - 3, NOZT - 2, NOZ1 + 3, NOZT + 2);
  // the riser's flanges, where it is long enough to carry them (ref-2: 8 px under the lid, and midway)
  const riserLen = NOZT - RTOP;
  const flTopY = riserLen >= 24 ? RTOP + 8 : -99, flMidY = riserLen >= 44 ? RTOP + Math.round(riserLen * 0.65) : -99;
  const flTop = (x: number, y: number) => R(x, y, NOZ0 - 2, flTopY, NOZ1 + 2, flTopY + 3);
  const flMid = (x: number, y: number) => R(x, y, NOZ0 - 2, flMidY, NOZ1 + 2, flMidY + 3);
  const saddles = (x: number, y: number) => R(x, y, MCX - Math.round(28 * s), SAD0, MCX + Math.round(30 * s), BED);
  // round 2 (AD7): the suction main runs on east past the box to the next pier or solid, where it
  // ends in a flange and goes on behind the pier
  let MEND = x1 + 1;
  const pierAt = (x: number) => ctx.room.props.some((q) => q.kind === 'pier' && x >= q.x * TILE && x < (q.x + q.w) * TILE);
  while (MEND < W - 1 && MEND < x1 + 60 && !pierAt(MEND) && !ctx.solid[((MAIN0 + MAIN1) >> 1) * W + MEND]) MEND++;
  const main = (x: number, y: number) => R(x, y, MCX + Math.round(20 * s), MAIN0, MEND, MAIN1);
  const flMain = (x: number, y: number) => R(x, y, MEND - 4, MAIN0 - 3, MEND, MAIN1 + 3);
  const machine = (x: number, y: number) => casing(x, y) || nozzle(x, y) || riser(x, y) || flNoz(x, y) || flTop(x, y)
    || flMid(x, y) || saddles(x, y) || main(x, y) || flMain(x, y);
  const body = (x: number, y: number) => casing(x, y) || nozzle(x, y);

  const put = (x: number, y: number, k: number, h: number, feature: number) => {
    if (x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x]) return;
    ctx.surface(x, y, linRgb(IRON.r * k, IRON.g * k, IRON.b * k), hByte(h), LAYER.MACHINE);
    setSub(ctx, x, y, feature, SUB.MAT_IRON);
    ctx.factor(x, y, ALL, ORGAN);
  };

  for (let y = Math.max(0, Math.min(y0, RTOP)); y <= Math.min(H - 1, y1); y++) { if ((++rowTick & 7) === 0) yield; for (let x = Math.max(0, x0 - 3); x <= Math.min(W - 1, x1 + 60); x++) {
    if (!machine(x, y)) continue;
    if (!inBox(x, y) && !flNoz(x, y) && !flTop(x, y) && !flMid(x, y) && !riser(x, y)) continue;
    const cas = casing(x, y), dm = dmOf(x, y), r = rv(x, y);
    const edgeRing = cas && dm >= r - 3;
    const cover = dm < RCOV, coverRing = dm >= RRING && dm < RCOV;
    const hub = dm < 2.6, shaftEnd = dm < 1.2;
    let rib = false;
    if (cas) for (let k = 0; k < 6 && !rib; k++) {
      const a = Math.PI / 6 + (k * Math.PI) / 3;
      const along = (MCX - x) * Math.cos(a) - (y - MCY) * Math.sin(a);
      const across = (MCX - x) * Math.sin(a) + (y - MCY) * Math.cos(a);
      if (Math.abs(across) < 1.0 && along > 22 * s) rib = true;
    }
    const split = cas && !cover && y === MCY;
    const mn = main(x, y) && !cas;
    const raised = edgeRing || coverRing || hub || rib || flNoz(x, y) || flMid(x, y) || flTop(x, y) || flMain(x, y)
      || (nozzle(x, y) && (x === NOZ0 || x === NOZ1 - 1)) || (mn && y < MAIN0 + 3);
    // round 2 (AD7): a solid casting, not an outline. The scroll steps from a lit crown to a dark
    // belly (flat steps by height), its edge flange is lit over the crown and shaded under, the
    // outermost pixel of the lower half is a dark silhouette line, the cover stands proud of the
    // scroll behind a sunk groove, and the neck (nozzle) is a lit-east, shaded-west column
    const up = y < MCY - 0.35 * r, low = y > MCY + 0.35 * r;
    let k = cas ? (up ? 1.25 : low ? 0.62 : 0.92) : 0.85;
    if (nozzle(x, y) && !cas) k = x >= NOZ1 - 4 ? 1.35 : x < NOZ0 + 3 ? 0.6 : 1.0;
    if (cover) k = 1.45;
    if (raised) k = edgeRing ? (y < MCY || x < MCX - 0.5 * r ? 2.4 : 1.45) : 2.2;
    if (cas && dm >= RCOV && dm < RCOV + 1.2) k = 0.35;                     // the groove round the cover
    if (cas && dm >= r - 1 && y > MCY) k = 0.4;                             // the belly's silhouette
    if (split || shaftEnd) k = 0.4;
    if (riser(x, y)) k = x >= NOZ1 - 5 ? 1.5 : x < NOZ0 + 4 ? 0.6 : 1.0;   // lit east flank, shaded west
    if (saddles(x, y)) k = 1.0;
    if (mn && y >= MAIN1 - 4) k = 0.5;                                      // the main's belly
    let h = raised ? 2.4 : 1.0;
    if (split) h -= 0.8;
    if (cover && !coverRing) h += 0.5;
    put(x, y, k, h, SUB.NONE);
  } }

  /* rivet heads (2 x 2, even world lattice): the edge flange at 6 px along the scroll, the cover's
   * bolt circle of 12, both sides of the split line, up the nozzle, the nozzle flange, the seam
   * along the suction main */
  const pts: number[] = [];
  for (let a = 0; a < 2 * Math.PI;) {
    const tt = ((((a - A0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI);
    const r = R0 + (R1 - R0) * tt - 2.0;
    pts.push(MCX - r * Math.cos(a) - 1, MCY - r * Math.sin(a) - 1);
    a += 6.0 / r;
  }
  for (let k = 0; k < 12; k++) {
    const a = Math.PI / 12 + (k * Math.PI) / 6;
    pts.push(MCX + RBOLT * Math.cos(a) - 1, MCY - RBOLT * Math.sin(a) - 1);
  }
  for (let xv = MCX - Math.round(48 * s); xv < MCX + Math.round(44 * s); xv += 6) pts.push(xv, MCY - 4, xv, MCY + 2);
  for (let yv = MCY - Math.round(36 * s); yv < MCY - 2; yv += 6) pts.push(NOZ1 - 4, yv);
  for (let xv = NOZ0 - 2; xv < NOZ1 + 2; xv += 6) pts.push(xv, NOZT - 2);
  for (let xv = MCX + Math.round(48 * s); xv < MEND - 6; xv += 6) pts.push(xv, MAIN0 + 6);
  const nearFlMain = (x: number, y: number) => {
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) + Math.abs(dy) <= 2 && flMain(x + dx, y + dy)) return true;
    return false;
  };
  for (let i = 0; i < pts.length; i += 2) {
    const hx = Math.floor((ctx.ox + Math.round(pts[i])) / 2) * 2 - ctx.ox;
    const hy = Math.floor((ctx.oy + Math.round(pts[i + 1])) / 2) * 2 - ctx.oy;
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
      const x = hx + dx, y = hy + dy;
      if (!inBox(x, y) && !flNoz(x, y)) continue;
      const dm = dmOf(x, y);
      const on = body(x, y) || flNoz(x, y) || (main(x, y) && !nearFlMain(x, y));
      if (!on || (dm >= RRING && dm < RCOV) || dm < 2.6) continue;
      put(x, y, 2.0, 3.2, SUB.RIVET);
    }
  }

  /* the rising main runs on up through the lid as an engineer's hidden line */
  // (hiddenLine marks only pixels inside masonry, so the whole run can be named)
  // Round 3 (WD8): one pipe. Where the room has a hidden `rising-main` pipe, the discharge's two
  // lines climb into the lid and taper west into the main's two lines (as pipe() draws them in
  // props.ts) at the main's foot, so the volute's discharge and the main that goes on into r11
  // are one run, not two parallel lines.
  const rm = ctx.room.props.find((q) => q.kind === 'pipe' && q.args.hidden === '1' && q.args.kind === 'rising-main');
  if (rm && rm.w < rm.h) {
    const thick = rm.w * TILE, a = thick >= 8 ? 1 : 0, b = thick >= 8 ? thick - 3 : thick - 1;
    const mA = rm.x * TILE + a, mB = rm.x * TILE + b, foot = (rm.y + rm.h) * TILE;
    const bend = Math.max(foot + 4, Math.min(NOZT, RTOP - 3));
    hiddenLine(ctx, NOZ0 + 1, bend, NOZ0 + 1, NOZT); hiddenLine(ctx, NOZ1 - 2, bend, NOZ1 - 2, NOZT);
    hiddenLine(ctx, NOZ0 + 1, bend, mA, foot); hiddenLine(ctx, NOZ1 - 2, bend, mB, foot);
  } else {
    hiddenLine(ctx, NOZ0 + 1, 0, NOZ0 + 1, NOZT); hiddenLine(ctx, NOZ1 - 2, 0, NOZ1 - 2, NOZT);
  }
};
