// L0 far halls (art bible section 5; eblib.far_halls, far_coords): the room's own arcade redrawn
// at 0.62, 0.38, 0.23 and 0.14 toward a vanishing point on the tide line, in flat steps only:
// S1-S4 (A1-A4 in the upper works) then S5 (A5) haze where grate light reaches the halls, K1, K2,
// K2, K3 then K3 elsewhere. The crust crosses every step. No detail, no emitters.
// Far-hall pixels are exact writes (above the line) with their step number in mark.g and the
// FAR_STEP flag, so the composite can step the tank band down by it under water (ENGINE.md 4.2
// item 4). They carry no substrate and take no light (factor 0). Node-safe, erasable syntax only.
// `farhall` args: vp=x,y (tiles), steps=a,b,c,d, pitch (tiles), kind=colonnade, floor=<n> (the hall's floor is drawn in air), lit=1|0 (grate light
// reaches the halls: the lit ramp), haze=1 (the far end beyond the last hall is pale S5 / A5 haze
// even when the halls themselves are dark: r32's outfall, RULINGS R10).
// Round 2 (AD4, RULINGS R12): a colonnade is square piers under a flat lintel standing on a floor,
// as ref-2's cistern paints them: the piers run from the lintel to the floor in air and through
// every water band, and stand on a floor line (4 px in far coordinates); under the floor line the
// hall is open, as ref-2's floor is water. `gap=<tiles>` is the clear width between two far piers (default: the old 1.6 x the
// box's half-width) and `lintel=<row>` the far lintel's soffit in room tiles (default: the box's
// top row), so a farhall prop that spans a whole room keeps ref-2's proportions.
import { GEOM, H, LAYER, MARK, P, PAL, W, type Pal, type PropDef } from '../contracts';
import { inArch } from '../core/shapes';
import { asTerrain, type TerrainCtx } from './materials';
import { crustAt, tideRows } from './tidechart';

/** An opening in the back wall, as props.ts records it (room px). */
export interface Opening {
  kind: 'arch' | 'bay';
  x0: number; y0: number; x1: number; y1: number;   // box, inclusive
  cx: number; half: number; spring: number; base: number;   // the round head (arch), or the bay's width and top
  /** Round 2 (WD3): an arch whose `springing=` lies higher than a round head allows has a flat
   *  (elliptic) head: semi-axes `half` across and `rise` up from the springing. Absent: round. */
  rise?: number;
}

/** Inside an arch's opening (room px): the jambs below the springing, the head above it, round or
 *  elliptic (`rise`). `inArch` with no rise. */
export function inHead(x: number, y: number, cx: number, half: number, spring: number, base: number, rise?: number): boolean {
  if (rise === undefined) return inArch(x, y, cx, half, spring, base);
  const dx = x - cx;
  if (Math.abs(dx) < half && y >= spring && y < base) return true;
  if (y >= spring + 1) return false;
  const u = dx / half, v = (y - spring) / rise;
  return u * u + v * v < 1;
}

export const FAR_SCALES = [0.62, 0.38, 0.23, 0.14] as const;
const LIT_STONE: readonly Pal[] = [P.S1, P.S2, P.S3, P.S4];
const LIT_ASH: readonly Pal[] = [P.A1, P.A2, P.A3, P.A4];
const DARK: readonly Pal[] = [P.K1, P.K2, P.K2, P.K3];
// Round 2 polish (F1, R15 "the far vanishing point on the flood line"): a hall whose vanishing
// point stands above its floor shows that floor in air, one strip in front of each step. The
// strips in front of the nearest `floor=<n>` colonnades are K2, so the K1 piers stand on them;
// farther strips are the haze's own step. Under water every strip is open water (ref-2: the floor
// between far piers is water).
const DARK_FLOOR: Pal = P.K2, DARK_FLOOR_FAR: Pal = P.K3;
// `haze=dim`: the far end of a dark hall catches a little of the gallery's stone light, the
// dimmest step of the lit ramp (S1, A1 in the upper works): the two farthest floor strips and the
// haze beyond. The piers stay K, so they are silhouettes against it, as they are against lit
// water at flood.
const DIM_FLOOR_FROM = 2;

/** The colour one step up the same ramp: what the crust's x 1.45 lands on after the snap. */
function brighter(p: Pal): Pal {
  switch (p) {
    case P.K1: return P.K2; case P.K2: return P.K3; case P.K3: return P.S1;
    case P.S1: return P.S2; case P.S2: return P.S3; case P.S3: return P.S4; case P.S4: return P.S5;
    case P.A1: return P.A2; case P.A2: return P.A3; case P.A3: return P.A4; case P.A4: return P.A5;
    default: return p;
  }
}

/** The colour one step down the same ramp (a lit hall's floor strip). */
function darker(p: Pal): Pal {
  switch (p) {
    case P.K2: return P.K1; case P.K3: return P.K2; case P.S1: return P.K3;
    case P.S2: return P.S1; case P.S3: return P.S2; case P.S4: return P.S3; case P.S5: return P.S4;
    case P.A1: return P.K3; case P.A2: return P.A1; case P.A3: return P.A2; case P.A4: return P.A3; case P.A5: return P.A4;
    default: return p;
  }
}

function parseList(s: string | undefined, def: readonly number[]): number[] {
  if (!s) return def.slice();
  const v = s.split(',').map(Number).filter((n) => Number.isFinite(n) && n > 0 && n < 1);
  return v.length ? v : def.slice();
}

export interface FarSpec {
  vx: number; vy: number;                 // vanishing point, room px
  scales: number[];
  lit: boolean;                           // grate light reaches the far halls
  haze: boolean;                          // the far end is pale haze whatever `lit` says
  dim?: boolean;                          // `haze=dim` on a dark hall: the far end is the lit ramp's first step
  ash: boolean;                           // the upper works' ramp
  colonnade: boolean;                     // piers under a flat lintel (drowned row) instead of arches
  /** Round 2 polish (A2, R12 "arcades in flat steps"): `kind=arcade`, round-headed arches whose
   *  crowns stand at the `lintel=` row, on piers to the hall's floor (ref-6's east end). */
  arcade?: boolean;
  cx: number; half: number; spring: number; base: number; pitch: number;   // the far arcade, room px
  rise?: number;                          // an elliptic head (WD3), scaled with the far half
  lintel: number;                         // colonnade: the far lintel's soffit, room px (v above it is wall)
  /** Round 2 polish (F1): `floor=<n>` on a colonnade or an arcade. In air the hall's own floor is
   *  drawn under each step's floor line, K2 in front of the nearest n colonnades and the haze's
   *  step beyond (a lit hall: its ramp one step down), so a hall composed for the flood line
   *  (ART_BIBLE 5; R15) is a dark arcade on a dark floor at low water and not a field of far
   *  haze. Under the line nothing changes: the floor between far piers is water (ref-2), the
   *  step number stays the open hall's. 0 or absent: no floor (round 2's picture). */
  floor: number;
  crust: number | null;                   // the high-water row, room px
}

/** The far arcade's wall mask at far coordinates (u, v). */
function wallAt(s: FarSpec, u: number, v: number): boolean {
  const k = Math.round((u - s.cx) / s.pitch);
  const cx = s.cx + s.pitch * k;
  // piers under a flat lintel, standing on the hall's floor (R12: to the floor in air, and seen
  // through every water band)
  if (s.colonnade) return (Math.abs(u - cx) > s.half && v < s.base + 4) || v < s.lintel || (v >= s.base && v < s.base + 4);
  // round heads under the lintel row, open under the floor line as the colonnade is (ref-6)
  if (s.arcade) return v >= s.base + 4 ? false : v >= s.base ? true : !inArch(u, v, cx, s.half, s.lintel + s.half, s.base);
  return !inHead(u, v, cx, s.half, s.spring, s.base, s.rise);
}

/** Build the far spec of a `farhall` prop (or of an opening that has none) from its arguments
 *  and the opening it looks through. */
export function farSpec(ctx: TerrainCtx, op: Opening, prop: PropDef | null, lit: boolean, ash: boolean): FarSpec {
  const tr = tideRows(ctx.room);
  let vx = op.cx, vy = tr ? tr.low : op.base - 1;
  const vp = prop?.args.vp;
  if (vp) {
    const [a, b] = vp.split(',').map(Number);
    if (Number.isFinite(a) && Number.isFinite(b)) { vx = a * 5; vy = b * 5; }
  }
  const colonnade = (prop?.args.kind ?? '') === 'colonnade';
  const arcade = (prop?.args.kind ?? '') === 'arcade';
  // The hall behind is wider than our opening (ref-1: our half 31, the long hall's 40, 124 apart).
  const gap = Number(prop?.args.gap);
  const half = colonnade || arcade ? (gap > 0 ? gap * 2.5 : Math.max(20, op.half * 1.6)) : op.half * 1.3;
  const lintelArg = Number(prop?.args.lintel);
  const pitch = Number(prop?.args.pitch) > 0 ? Number(prop!.args.pitch) * 5 : colonnade || arcade ? half * 2 + 25 : op.half * 4;
  const litArg = prop?.args.lit;
  return {
    vx, vy,
    scales: parseList(prop?.args.steps, FAR_SCALES),
    lit: litArg === undefined ? lit : litArg === '1' || litArg === 'true',
    haze: prop?.args.haze === '1' || prop?.args.haze === 'true',
    dim: prop?.args.haze === 'dim',
    ash, colonnade, arcade,
    floor: (colonnade || arcade) && Number(prop?.args.floor) > 0 ? Math.floor(Number(prop!.args.floor)) : 0,
    cx: op.cx, half, spring: op.spring, base: op.base, pitch,
    rise: op.rise !== undefined && !colonnade ? op.rise * (half / Math.max(1, op.half)) : undefined,
    lintel: prop?.args.lintel !== undefined && Number.isFinite(lintelArg) ? lintelArg * 5 : op.y0,
    crust: tr && tr.crust !== null ? tr.crust : null,
  };
}

/** Paint far halls into the opening pixels of `mask` (room px, 1 = paint here). Pixels already
 *  claimed by a nearer layer are not touched: call before the machine. Returns pixels written. */
export function paintFarHalls(ctxIn: TerrainCtx, s: FarSpec, inBox: (x: number, y: number) => boolean): number {
  const ctx = asTerrain(ctxIn)!;
  const ramp = s.lit ? (s.ash ? LIT_ASH : LIT_STONE) : DARK;
  const dimEnd: Pal = s.ash ? P.A1 : P.S1;
  const beyond: Pal = s.lit || s.haze ? (s.ash ? P.A5 : P.S5) : s.dim ? dimEnd : P.K3;
  const n = s.scales.length;
  const alb = ctx.bake.albedo, geom = ctx.bake.geom, mark = ctx.bake.mark, light = ctx.bake.light;
  let count = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (!ctx.opening[i] || ctx.solid[i] || !inBox(x, y)) continue;
    let step = n, col: Pal = beyond;
    for (let k = 0; k < n; k++) {                    // nearer walls cover farther ones
      const u = s.vx + (x - s.vx) / s.scales[k], v = s.vy + (y - s.vy) / s.scales[k];
      if (wallAt(s, u, v)) {
        step = k;
        col = ramp[Math.min(k, ramp.length - 1)];
        if (s.crust !== null && crustAt(u, v, s.crust)) col = brighter(col);
        break;
      }
      // under this step's floor line and in front of it: the hall's floor (in air), open water
      // at flood (step n, as before: nothing farther stands there)
      if (s.floor > 0 && v >= s.base + 4 && s.vy < s.base) {
        col = s.lit ? darker(ramp[Math.min(k, ramp.length - 1)])
          : k < s.floor ? DARK_FLOOR : s.dim && k >= DIM_FLOOR_FROM ? dimEnd : DARK_FLOOR_FAR;
        break;
      }
    }
    const o = i * 4, c = PAL[col];
    alb[o] = c >> 16; alb[o + 1] = (c >> 8) & 255; alb[o + 2] = c & 255; alb[o + 3] = 0;
    geom[o + 3] = (geom[o + 3] & 0xc0) | LAYER.FAR | GEOM.FLAT;
    mark[o] = col + 1; mark[o + 1] = step; mark[o + 2] = 0; mark[o + 3] = MARK.FAR_STEP;
    light[o + 2] = 0; light[o + 3] = 0;
    ctx.substrate[i] = 0;
    count++;
  }
  return count;
}
