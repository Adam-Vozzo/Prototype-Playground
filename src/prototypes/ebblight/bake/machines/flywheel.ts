// The flywheel (r20 Pump Hall; ref-3, ref3_pumphall.py stage 1 "the machine" and stage 2 "the
// flywheel"). One colossal wheel of rusted cast iron: a heavy rim cast in six segments with a lip
// on both edges, six flanged spokes (two raised edges each), the hub with its ring and boss, a
// crank web from the hub to the big end, two staggered rows of rivet heads round the rim and six
// on the hub. Everything is stepped (L2, FLAT). Iron on the substrate, rivet heads on the
// substrate, light factors 1.5 for every family and 0.8 of the organ.
//
// The prop gives the centre and radius in tiles (`cx`, `cy`, `r`); without them the wheel fills
// the box. The crank points at the room's `rod` prop of kind `crank-rod` when there is one inside
// the wheel (r20: the rod down to r21 at x 30-31), else straight up at top dead centre with its
// rod running on to the box's top (ref-3). Node-safe, erasable syntax only.
//
// Round 3 (X3-movers, WD6; RULINGS R16 "the baked wheel no longer draws the part that moves"): the
// wheel turns one revolution per beat of the Heart, so the parts that turn (the six spokes, the
// crank web and its big end) are drawn every frame by world/movers.ts (`makeFlywheel`, the same
// geometry: keep RIM, HUB and SPOKE in step with its `FLY`). This painter keeps what stands still
// at 1x or carries growth: the rim with its lips, rust and rivet rows, and the hub with its ring,
// boss and bolt circle. Where the spokes were, the wall and the bays behind show, as they do between
// the spokes of a turning wheel. The rim's six segment seams are left out with them: a dark seam
// that stood still under turning spokes would show the rim standing still, and a seam drawn turning
// would cross the rivet heads that carry the growth; a plain cast rim reads the same at any angle.
import { H, LAYER, TILE, W, type PaintCtx, type PropDef, type PropPainter } from '../../contracts';
import { fbm } from '../../core/rng';
import { COL, SUB, hByte, hexLin, hiddenLine, linRgb, setSub, type Lin } from '../materials';

const IRON = COL.IRON_UPPER;           // eblib '#66503f': the upper works' rusted cast iron
const RUST = hexLin(0x7a3f24);
const ALL = 1.5, ORGAN = 0.8;
const RIM = 9, HUB = 11;   // round 3: the spokes (2.4 px either side of three lines) are world/movers.ts's FLY
const N_RIV = 56;

function put(ctx: PaintCtx, x: number, y: number, c: Lin, k: number, h: number, feature: number = SUB.NONE): void {
  if (x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x]) return;
  ctx.surface(x, y, linRgb(c.r * k, c.g * k, c.b * k), hByte(h), LAYER.MACHINE);
  setSub(ctx, x, y, feature, SUB.MAT_IRON);
  ctx.factor(x, y, ALL, ORGAN);
}

const fmod = (a: number, m: number) => a - m * Math.floor(a / m);   // Python's %

export const paint: PropPainter = function* (ctx: PaintCtx, p: PropDef) {
  let rowTick = 0;   // round 2 (PF4): yield every 8 rows of a pixel loop, so no bake step runs past 2 ms
  const bx0 = p.x * TILE, by0 = p.y * TILE, bx1 = (p.x + p.w) * TILE - 1, by1 = (p.y + p.h) * TILE - 1;
  const cA = Number(p.args.cx), cB = Number(p.args.cy), rA = Number(p.args.r);
  const hasC = Number.isFinite(cA) && Number.isFinite(cB) && Number.isFinite(rA);
  const cx = hasC ? cA * TILE + 2 : (bx0 + bx1 + 1) / 2;
  const cy = hasC ? cB * TILE + 2 : (by0 + by1 + 1) / 2;
  const R = hasC ? rA * TILE : Math.min(bx1 - bx0 + 1, by1 - by0 + 1) / 2;

  /* the crank: toward the crank rod if the room has one inside the wheel, else top dead centre */
  let pinX = cx, pinY = cy - 28.5, rodUp = true;
  for (const q of ctx.room.props) {
    if (q.kind !== 'rod' || q.args.kind !== 'crank-rod') continue;
    const rxc = (q.x * TILE + (q.x + q.w) * TILE - 1) / 2;
    if (Math.abs(rxc - cx) < R - RIM) { pinX = rxc; pinY = cy; rodUp = false; }
    break;
  }
  const cdx = pinX - cx, cdy = pinY - cy, clen = Math.hypot(cdx, cdy) || 1;
  const ux = cdx / clen, uy = cdy / clen;
  // crank web 7 px wide from the hub to the pin (ref 205..211 x 66..92); big end 9 x 5 at the pin
  const inCrank = (x: number, y: number) => {
    const ax = x - cx, ay = y - cy, along = ax * ux + ay * uy, across = -ax * uy + ay * ux;
    return along >= 0 && along <= clen && across >= -3.5 && across < 3.5;
  };
  const inBigEnd = (x: number, y: number) => {
    const ax = x - pinX, ay = y - pinY, along = ax * ux + ay * uy, across = -ax * uy + ay * ux;
    return along >= -2.5 && along < 2.5 && across >= -4.5 && across < 4.5;
  };
  // without a rod prop the connecting rod runs up from the big end (ref 206..210, to the crown)
  const rodX0 = Math.round(pinX) - 2, rodX1 = rodX0 + 5, rodY1 = Math.round(pinY) - 3;
  const inRod = (x: number, y: number) => rodUp && x >= rodX0 && x < rodX1 && y >= by0 && y < rodY1;

  const inWheel = (x: number, y: number): number => {   // 0 none, 1 rim, 2 hub (round 3: no spokes, 3)
    const px = x - cx, py = y - cy, d = Math.hypot(px, py);
    if (d >= R - RIM && d < R) return 1;
    if (d < HUB) return 2;
    return 0;
  };
  // round 3: the crank turns with the wheel, so only the no-rod case (ref-3's crank at top dead
  // centre, with its rod up to the crown) still paints it here
  const crankStill = rodUp;

  const ya = Math.max(0, Math.floor(Math.min(cy - R, by0))), yb = Math.min(H - 1, Math.ceil(cy + R));
  const xa = Math.max(0, Math.floor(cx - R)), xb = Math.min(W - 1, Math.ceil(cx + R));
  for (let y = ya; y <= yb; y++) { if ((++rowTick & 7) === 0) yield; for (let x = xa; x <= xb; x++) {
    const part = inWheel(x, y);
    const crank = crankStill && inCrank(x, y), big = crankStill && inBigEnd(x, y), rod = inRod(x, y);
    if (!part && !crank && !big && !rod) continue;
    const px = x - cx, py = y - cy, d = Math.hypot(px, py), a = Math.atan2(py, px);
    const rim = part === 1;
    const lip = rim && (d >= R - 1.6 || d < R - RIM + 1.4);
    const seam = crankStill && rim && !lip && Math.abs(fmod(a + Math.PI / 6, Math.PI / 3) - Math.PI / 6) * d < 0.6;   // six cast segments
    const hubRing = d >= 9.0 && d < 11.0;
    const boss = d < 2.6;
    const wx = ctx.ox + x, wy = ctx.oy + y;
    const rusty = fbm(wx / 2.2, wy / 46.0, 44) > 0.66 && fbm(wx / 30.0, wy / 30.0, 46) > 0.45;
    let c: Lin = IRON, k = 0.85;
    if (rusty) { c = RUST; k = 0.75; }
    const raised = lip || (part && hubRing) || (part && boss) || big;
    if (raised) { c = IRON; k = 1.9; }
    if (seam) { c = IRON; k = 0.35; }
    if (rod || (crank && !big)) { c = IRON; k = 1.25; }
    let h = raised ? 2.6 : 1.2;
    if (seam) h -= 0.9;
    if (rod || crank) h += 0.8;
    put(ctx, x, y, c, k, h);
  } }

  /* rivets: two staggered rows round the rim (56 heads each), six on the hub; 2 x 2 on the even
   * world lattice; on the rim only (ref-3 arc_heads, zigzag) */
  const heads = (r: number, n: number, phase: number, rimOnly: boolean) => {
    for (let k = 0; k < n; k++) {
      const a = (2 * Math.PI * (k + phase)) / n;
      const hx = Math.floor((ctx.ox + cx + r * Math.cos(a)) / 2) * 2 - ctx.ox;
      const hy = Math.floor((ctx.oy + cy + r * Math.sin(a)) / 2) * 2 - ctx.oy;
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
        const x = hx + dx, y = hy + dy;
        if (rimOnly && inWheel(x, y) !== 1) continue;
        if (crankStill && (inCrank(x, y) || inBigEnd(x, y))) continue;
        put(ctx, x, y, IRON, 1.5, 3.2, SUB.RIVET);
      }
    }
  };
  heads(R - 2.9, N_RIV, 0, true);
  heads(R - 6.3, N_RIV, 0.5, true);
  heads(6.5, Math.round((2 * Math.PI * 6.5) / 6.8), 0, false);

  /* the rod runs on up through the crown (ref-3: dashes at 206 and 210) */
  if (rodUp) { hiddenLine(ctx, rodX0, 0, rodX0, rodY1); hiddenLine(ctx, rodX1 - 1, 0, rodX1 - 1, rodY1); }
};
