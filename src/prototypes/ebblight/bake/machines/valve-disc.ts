// The fallen valve disc (r02 Low Beds; WORLD.md r02: "a fallen valve disc 115 px across lying
// half-buried across beds B and C", L2). No reference frame paints it, so it is built from the
// hardware vocabulary the frames lock (ref-2's casing, ref-4's valve, ref-1's ribbed plate): the
// disc of a colossal butterfly valve from the drowned main, fallen out of its body and lying tipped
// against the beds. Seen face on, a little foreshortened (0.92) and leaning 0.33 rad (art bible 8:
// diagonals only for fallen things). Read from the rim in: a bronze seat ring (copper on the
// substrate, verdigris: the one non-iron part) with its dark outer lip; the bolt row that clamps it,
// 6 px pitch; the cast face, flat iron with rust runs and a sunk seam under the ring; across the
// diameter the shaft's spine, raised with two lit edges, its two clamp-bolt rows at 6 px pitch and
// the central boss; the two trunnions standing out past the rim, one snapped short. The beds, which
// are play-plane solids, bury its lower part. Plate iron (L2, FLAT), iron or copper on the
// substrate, rivet heads on the substrate, light factors 1.5 for every family and 0.8 of the organ.
// Node-safe, erasable syntax only.
import { GEOM, H, LAYER, TILE, W, type PaintCtx, type PropDef, type PropPainter } from '../../contracts';
import { fbm } from '../../core/rng';
import { COL, SUB, hByte, hexLin, linRgb, setSub, type Lin } from '../materials';

const IRON = COL.IRON;                 // eblib '#59656b'
const RUST = hexLin(0x7a3f24);
const BRONZE = COL.COPPER;             // eblib '#3f9a7c': the seat ring is verdigris
const ALL = 1.5, ORGAN = 0.8;
const TILT = -0.33, FORE = 0.92;
const SEAT = 5, LIPW = 1.2;            // the bronze ring and its outer lip
const SPINE = 6.5, BOSS = 10;          // half-width of the shaft's spine; the central boss
const TRUN = 4, TRUN_LONG = 10, TRUN_SHORT = 4;

export const paint: PropPainter = (ctx: PaintCtx, p: PropDef) => {
  const x0 = p.x * TILE, y0 = p.y * TILE, x1 = (p.x + p.w) * TILE - 1, y1 = (p.y + p.h) * TILE - 1;
  const R = (x1 - x0 + 1) / 2 - 0.5;                     // 115 px across in r02's 115 px box
  const cx = (x0 + x1 + 1) / 2;
  const cy = y0 + 2 + R * FORE;                            // its crown just under the box top
  const ca = Math.cos(TILT), sa = Math.sin(TILT);
  // disc frame: u along the shaft, v across it, foreshortened
  const uOf = (x: number, y: number) => (x - cx) * ca + (y - cy) * sa;
  const vOf = (x: number, y: number) => (-(x - cx) * sa + (y - cy) * ca) / FORE;
  const toXY = (u: number, v: number): [number, number] => [cx + u * ca - v * FORE * sa, cy + u * sa + v * FORE * ca];
  // the painter may reach a trunnion's length past the box's sides; never above or below it
  const inArea = (x: number, y: number) => x >= x0 - TRUN_LONG && x <= x1 + TRUN_LONG && y >= y0 && y <= y1;

  const put = (x: number, y: number, c: Lin, k: number, h: number, copper: boolean, feature: number) => {
    if (x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x]) return;
    ctx.surface(x, y, linRgb(c.r * k, c.g * k, c.b * k), hByte(h), LAYER.MACHINE);
    setSub(ctx, x, y, feature, copper ? SUB.MAT_COPPER : SUB.MAT_IRON);
    if (copper) ctx.bake.geom[(y * W + x) * 4 + 3] |= GEOM.COPPER;
    ctx.factor(x, y, ALL, ORGAN);
  };

  const ext = R + TRUN_LONG + 2;
  for (let y = Math.max(0, Math.floor(cy - ext)); y <= Math.min(H - 1, Math.ceil(cy + ext)); y++) {
    for (let x = Math.max(0, Math.floor(cx - ext)); x <= Math.min(W - 1, Math.ceil(cx + ext)); x++) {
      if (!inArea(x, y)) continue;
      const u = uOf(x, y), v = vOf(x, y), d = Math.hypot(u, v);
      if (d >= R) {
        // a trunnion: the long one at +u, the snapped one at -u (ragged end by hash)
        const len = u > 0 ? TRUN_LONG : TRUN_SHORT + 2 * ctx.hash(ctx.ox + x, ctx.oy + y, 93);
        if (Math.abs(v) < TRUN && Math.abs(u) < R + len) {
          const edge = Math.abs(v) >= TRUN - 1.2;
          put(x, y, IRON, edge ? 2.2 : 1.4, edge ? 2.8 : 2.4, false, SUB.NONE);
        }
        continue;
      }
      const wx = ctx.ox + x, wy = ctx.oy + y;
      if (d >= R - SEAT) {                                  // the bronze seat ring
        const outer = d >= R - LIPW, inner = d < R - SEAT + 1;
        put(x, y, BRONZE, outer ? 0.5 : inner ? 1.5 : 1.0, outer ? 1.6 : 2.4, true, SUB.NONE);
        continue;
      }
      const av = Math.abs(v);
      const spine = av < SPINE;
      const spineEdge = spine && av >= SPINE - 1.5;
      const boss = d < BOSS, bossRing = d >= BOSS - 2 && d < BOSS, nut = d < 2.2;
      const seam = d >= R - SEAT - 1;
      const rusty = fbm(wx / 2.2, wy / 46.0, 47) > 0.66 && fbm(wx / 30.0, wy / 30.0, 49) > 0.45;
      let c: Lin = IRON, k = 0.85, h = 1.0;
      if (rusty) { c = RUST; k = 0.75; }
      if (spine) { c = IRON; k = 1.2; h = 1.8; }
      if (boss) { c = IRON; k = 1.3; h = 2.2; }
      if (spineEdge || bossRing) { c = IRON; k = 2.2; h = 2.6; }
      if (nut) { c = IRON; k = 0.4; h = 0.6; }
      if (seam) { c = IRON; k = 0.45; h = 0.3; }
      put(x, y, c, k, h, false, SUB.NONE);
    }
  }

  /* bolts: 2 x 2 heads on the even world lattice. The seat ring's clamp row at 6 px along the arc
   * (clear of the spine), and the spine's two rows at 6 px (clear of the boss) */
  const head = (fx: number, fy: number) => {
    const hx = Math.floor((ctx.ox + Math.round(fx)) / 2) * 2 - ctx.ox, hy = Math.floor((ctx.oy + Math.round(fy)) / 2) * 2 - ctx.oy;
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
      const x = hx + dx, y = hy + dy;
      if (!inArea(x, y)) continue;
      const u = uOf(x, y), v = vOf(x, y), d = Math.hypot(u, v);
      if (d >= R - SEAT - 1) continue;
      put(x, y, IRON, 2.0, 3.2, false, SUB.RIVET);
    }
  };
  const rb = R - SEAT - 3.5;
  const n = Math.round((2 * Math.PI * rb) / 6);
  for (let k = 0; k < n; k++) {
    const a = (2 * Math.PI * k) / n;
    const u = rb * Math.cos(a), v = rb * Math.sin(a);
    if (Math.abs(v) < SPINE + 2) continue;
    const [hx, hy] = toXY(u, v);
    head(hx - 0.5, hy - 0.5);
  }
  for (let u = -R + SEAT + 6; u < R - SEAT - 4; u += 6) {
    if (Math.abs(u) < BOSS + 2) continue;
    for (const v of [-3, 3]) { const [hx, hy] = toXY(u, v); head(hx - 0.5, hy - 0.5); }
  }
};
