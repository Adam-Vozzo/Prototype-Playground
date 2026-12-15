// Generic props (WORLD.md 4.1; ENGINE.md 1): arch, bay, pier, farhall, grille, gauge, pipe, rod,
// chain, fg, flange, door, slit, drain, pocket; the play-plane fixtures the tile grid implies
// (rungs, chains, one-way grates, the den bore); and a plain riveted stand-in for any machine that
// has no painter yet. All painters draw in room px and take every phase from world px.
// Ports: eblib.arch / ashlar for openings, eblib.grate for grille bars, eblib.gauge_board,
// eblib.verdigris_pipe, eblib.handwheel and ref3_pumphall.chain for foreground, ref4_den.py for the
// bore. Node-safe, erasable syntax only.
import {
  COLS, GEOM, H, LAYER, MARK, P, PAL, ROWS, TILE, TILE_ID, W,
  type Pal, type PropDef, type PropPainter, type RoomDef,
} from '../contracts';
import { inHead, paintFarHalls, farSpec, type Opening } from './farhalls';
import {
  COL, SUB, flange, hByte, hiddenLine, ironAt, layerAt, linRgb, paintAshlar, paintCopper,
  rivetRow, type Lin, type TerrainCtx,
} from './materials';
import { gaugeBoard, gaugeDial, rustRuns } from './tidechart';

const px = (t: number) => t * TILE;
/** A prop's box in room px, inclusive. */
export function propBox(p: PropDef): [number, number, number, number] {
  return [px(p.x), px(p.y), px(p.x + p.w) - 1, px(p.y + p.h) - 1];
}

/** Exact ink that is not a section: foreground, grate bars, fixtures. */
function ink(ctx: TerrainCtx, x: number, y: number, pal: Pal, layer: number, flags: number, geomFlags = 0): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = y * W + x, o = i * 4;
  ctx.exact(x, y, pal, flags);
  const c = PAL[pal];
  const a = ctx.bake.albedo;
  a[o] = c >> 16; a[o + 1] = (c >> 8) & 255; a[o + 2] = c & 255; a[o + 3] = 0;
  const g = ctx.bake.geom;
  g[o + 3] = (g[o + 3] & 0xc0) | layer | geomFlags;
}

/* ---------- openings: arch and bay ---------- */

/** The opening an `arch` or `bay` prop cuts in the back wall, and its stone surround. */
export function openingOf(p: PropDef): Opening | null {
  const [x0, y0, x1, y1] = propBox(p);
  if (p.kind === 'arch') {
    if (p.args.kind === 'vault-crown') return null;            // a crown pocket in a soffit: no far view
    const cx = (x0 + x1 + 1) / 2;
    const half = (x1 - x0 + 1) / 2 - 5;
    let spring = p.args.springing !== undefined ? px(Number(p.args.springing)) : y0 + 5 + half;
    if (!Number.isFinite(spring)) spring = y0 + 5 + half;
    // Round 2 (WD3): the gallery arcade springs at row 14 with its crowns at row 5 whatever the
    // span, so an arch with `head=flat` has an elliptic head from its springing to the box's top
    // less the 5 px ring: flatter than round for a wide arch (r11|r21), taller for a narrow one
    // (r01). Without it (and for a rise under 10 px) the head is round, as in round 1: the
    // springing drops until it fits.
    if (p.args.head === 'flat') {
      const rise = spring - (y0 + 5);
      if (rise >= 10) return { kind: 'arch', x0, y0, x1, y1, cx, half, spring, base: y1 + 2, rise };
    }
    if (spring < y0 + 5 + half) spring = y0 + 5 + half;
    return { kind: 'arch', x0, y0, x1, y1, cx, half, spring, base: y1 + 2 };
  }
  if (p.kind === 'bay') {
    const cx = (x0 + x1 + 1) / 2, half = (x1 - x0 + 1) / 2 - 5;
    if (p.args.shape === 'arch') return { kind: 'arch', x0, y0, x1, y1, cx, half, spring: y0 + 5 + half, base: y1 + 2 };
    return { kind: 'bay', x0, y0, x1, y1, cx, half, spring: y0 + 5, base: y1 + 2 };
  }
  return null;
}

export function inOpening(op: Opening, x: number, y: number): boolean {
  if (op.kind === 'arch') return inHead(x, y, op.cx, op.half, op.spring, op.base, op.rise);
  return Math.abs(x + 0.5 - op.cx) < op.half && y >= op.spring && y < op.base;
}

/** Mark the opening and paint its surround: a 5 px ashlar ring for an arch (eblib: the ring is
 *  arch(half + 5) less the opening), ashlar jambs and a lintel for a bay. */
export function paintOpening(ctx: TerrainCtx, op: Opening, layer: number): void {
  for (let y = Math.max(0, op.y0); y <= Math.min(H - 1, op.y1); y++) for (let x = Math.max(0, op.x0); x <= Math.min(W - 1, op.x1); x++) {
    if (inOpening(op, x, y)) { ctx.opening[y * W + x] = 1; ctx.substrate[y * W + x] = 0; }
  }
  const surround = op.kind === 'arch'
    ? (x: number, y: number) => inHead(x, y, op.cx, op.half + 5, op.spring, op.base, op.rise === undefined ? undefined : op.rise + 5) && !inOpening(op, x, y)
    : (x: number, y: number) => !inOpening(op, x, y);
  paintAshlar(ctx, op.x0, op.y0, op.x1, op.y1, layer, surround);
}

/* ---------- the stand-in machine ---------- */

/** A plain riveted machine for a `machine` prop whose kind has no painter: plate iron with a
 *  raised frame, stiffeners, plate seams and rivet rows at 6 px pitch, on L2, FLAT, light factors
 *  1.5 for every family and 0.8 for the organ (iron is darker than brick in the player's light).
 *  With `cx`, `cy`, `r` (tiles) it is a plain spoked wheel instead of a plate. */
export const standInMachine: PropPainter = (ctxIn, p) => {
  const ctx = ctxIn as TerrainCtx;
  const [x0, y0, x1, y1] = propBox(p);
  const upper = ctx.upper;
  const base: Lin = upper ? COL.IRON_UPPER : COL.IRON;
  const t: Lin = { r: 0, g: 0, b: 0 };
  const set = (x: number, y: number, k: number, h: number) => {
    if (x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x]) return;
    ironAt(ctx.ox + x, ctx.oy + y, t, 41, base);
    ctx.surface(x, y, linRgb(t.r * k, t.g * k, t.b * k), hByte(h), LAYER.MACHINE, GEOM.FLAT);
    ctx.substrate[y * W + x] = SUB.MAT_IRON;
    ctx.factor(x, y, 1.5, 0.8);
  };
  const cxA = Number(p.args.cx), cyA = Number(p.args.cy), rA = Number(p.args.r);
  if (Number.isFinite(cxA) && Number.isFinite(cyA) && Number.isFinite(rA)) {
    const cx = px(cxA) + 2.5, cy = px(cyA) + 2.5, r = px(rA), rim = 9, hub = 11;
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
      if (d >= r) continue;
      const onRim = d >= r - rim, onHub = d < hub;
      let spoke = false;
      for (let k = 0; k < 3 && !spoke; k++) {
        const a = (Math.PI * k) / 3;
        if (Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)) < 2.4) spoke = true;
      }
      if (!onRim && !onHub && !spoke) continue;
      const lip = onRim && (d >= r - 1.6 || d < r - rim + 1.4);
      set(x, y, lip || (onHub && d >= hub - 2) ? 1.9 : 0.85, lip ? 2.6 : 1.2);
    }
    const n = Math.round((2 * Math.PI * (r - 4.5)) / 6);
    for (let k = 0; k < n; k++) {
      const a = (2 * Math.PI * k) / n;
      const hx = Math.floor((ctx.ox + cx + (r - 4.5) * Math.cos(a)) / 2) * 2 - ctx.ox;
      const hy = Math.floor((ctx.oy + cy + (r - 4.5) * Math.sin(a)) / 2) * 2 - ctx.oy;
      rivetRow(ctx, hx, hy, hx + 1, hy, 6, 2);
    }
    return;
  }
  const frame = 4;
  const stiffs: number[] = [];
  for (let y = y0 + 28; y < y1 - 20; y += 30) stiffs.push(y);
  const seamsX: number[] = [];
  const nSeam = Math.max(0, Math.floor((x1 - x0) / 46));
  for (let k = 1; k <= nSeam; k++) seamsX.push(Math.round(x0 + ((x1 - x0) * k) / (nSeam + 1)));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const isFrame = x < x0 + frame || x > x1 - frame || y < y0 + frame || y > y1 - frame;
    const isStiff = stiffs.some((s) => y >= s && y < s + 4);
    const isSeam = !isFrame && !isStiff && seamsX.includes(x);
    set(x, y, isSeam ? 0.4 : isFrame || isStiff ? 2.2 : 0.85, isSeam ? 0.2 : isFrame || isStiff ? 2.4 : 1.0);
  }
  rivetRow(ctx, x0 + 7, y0 + 1, x1 - 6, y0 + 1, 6, 2);
  rivetRow(ctx, x0 + 7, y1 - 2, x1 - 6, y1 - 2, 6, 2);
  rivetRow(ctx, x0 + 1, y0 + 7, x0 + 1, y1 - 6, 6, 2);
  rivetRow(ctx, x1 - 2, y0 + 7, x1 - 2, y1 - 6, 6, 2);
  for (const s of stiffs) { rivetRow(ctx, x0 + 7, s - 3, x1 - 6, s - 3, 6, 2); rivetRow(ctx, x0 + 7, s + 5, x1 - 6, s + 5, 6, 2); }
  for (const sx of seamsX) { rivetRow(ctx, sx - 3, y0 + 7, sx - 3, y1 - 6, 6, 2); rivetRow(ctx, sx + 2, y0 + 10, sx + 2, y1 - 6, 6, 2); }
};

/* ---------- the other generic props ---------- */

/** eblib.grate: K0 bars `bar` px wide every `pitch` px, a cross bar at 0.45 of the height, over
 *  the slot the baker opened in the drawn solid. Drawn over animals (OVER). */
const grille: PropPainter = (ctxIn, p) => {
  const ctx = ctxIn as TerrainCtx;
  const [x0, y0, x1, y1] = propBox(p);
  const yc = Math.round(y0 + (y1 + 1 - y0) * 0.45);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    // round 2 (WD5): a grille laid over a row of `=` (r11's well mouth) is that grating: the
    // fixture painter draws it, so the grille paints no bars of its own there
    if (x >= 0 && y >= 0 && x < W && y < H && ctx.room.tiles[Math.floor(y / TILE) * COLS + Math.floor(x / TILE)] === TILE_ID.GRATE) continue;
    if ((x - x0) % 7 < 2 || y === yc) ink(ctx, x, y, P.K0, LAYER.FRONT, MARK.KEEP_WET, GEOM.OVER);
  }
  if (ctx.upper) rustRuns(ctx, 11 + p.x, y1 + 10, 30, x0 - 22, x1 + 1);
};

const gauge: PropPainter = (ctxIn, p) => {
  const ctx = ctxIn as TerrainCtx;
  const [x0, y0, x1, y1] = propBox(p);
  const stained = ctx.room.tideLow !== null;
  if (p.args.kind === 'master-gauge' || p.w > 2) {
    gaugeDial(ctx, (x0 + x1 + 1) / 2, (y0 + y1 + 1) / 2, Math.min(x1 - x0 + 1, y1 - y0 + 1) / 2 - 0.5);
    return;
  }
  gaugeBoard(ctx, x0 - 1, y0 + 2, x1 + 1, y1 - 4, stained);
};

/** A pipe: `hidden=1` runs inside masonry as a pair of dashed lines; otherwise a 5 px copper run
 *  on the wall with flanged brackets every ~38 px and a flange at its `leak=x,y` joint. */
const pipe: PropPainter = (ctxIn, p) => {
  const ctx = ctxIn as TerrainCtx;
  const [x0, y0, x1, y1] = propBox(p);
  const horiz = x1 - x0 >= y1 - y0;
  if (p.args.hidden === '1' && p.args.kind === 'culvert') { culvert(ctx, x0, y0, x1, y1); return; }
  if (p.args.hidden === '1') {
    const thick = horiz ? y1 - y0 + 1 : x1 - x0 + 1;
    const a = thick >= 8 ? 1 : 0, b = thick >= 8 ? thick - 3 : thick - 1;
    if (horiz) { hiddenLine(ctx, x0, y0 + a, x1, y0 + a); hiddenLine(ctx, x0, y0 + b, x1, y0 + b); }
    else { hiddenLine(ctx, x0 + a, y0, x0 + a, y1); hiddenLine(ctx, x0 + b, y0, x0 + b, y1); }
    return;
  }
  const layer = p.layer === LAYER.MACHINE ? LAYER.MACHINE : LAYER.WALL;
  const colour = ctx.room.tideHigh === 'above' ? { r: 0.028, g: 0.19, b: 0.15 } : COL.COPPER;   // ref2's darker '#2f7862' in the drowned row
  let lx = -1, ly = -1;
  if (p.args.leak) { const [a, b] = p.args.leak.split(',').map(Number); lx = px(a) + 2; ly = px(b) + 2; }
  if (horiz) {
    const c = Math.round((y0 + y1) / 2), top = c - 2;
    paintCopper(ctx, x0, top, x1, top + 4, layer, colour);
    for (let x = x0 + 18; x <= x1 - 3; x += 38) {
      flange(ctx, x, top - 2, x + 2, top + 6, layer);
      if (ctx.upper) rustRuns(ctx, 20 + x, top + 7, 16, x - 1, x + 4, 0.4);
    }
    if (lx >= 0) { flange(ctx, lx - 2, top - 2, lx + 2, top + 6, layer); }
  } else {
    const c = Math.round((x0 + x1) / 2), left = c - 2;
    paintCopper(ctx, left, y0, left + 4, y1, layer, colour);
    for (let y = y0 + 18; y <= y1 - 3; y += 38) flange(ctx, left - 2, y, left + 6, y + 2, layer);
    if (ly >= 0) flange(ctx, left - 2, ly - 2, left + 6, ly + 2, layer);
  }
};

/** Round 3 (WD4): a culvert in the masonry, `pipe ... hidden=1 kind=culvert`: an engineer's hidden
 *  drawing of a vaulted conduit inside a solid mass (r31's east tower: the spillway's escape
 *  culvert behind the stair). Its outline in dashes (walls, a round crown, the invert), the lining
 *  3 px inside it, the springing line across, and a stepped stilling sill on the invert. It marks
 *  only masonry pixels (hiddenLine), so the section reads as a building with a void drawn in it. */
function culvert(ctx: TerrainCtx, x0: number, y0: number, x1: number, y1: number): void {
  const cx = (x0 + x1) / 2, half = (x1 - x0) / 2, spring = y0 + half;
  for (const inset of [0, 3]) {
    const r = half - inset, yb = y1 - inset;
    hiddenLine(ctx, Math.round(cx - r), Math.round(spring), Math.round(cx - r), yb);
    hiddenLine(ctx, Math.round(cx + r), Math.round(spring), Math.round(cx + r), yb);
    hiddenLine(ctx, Math.round(cx - r), yb, Math.round(cx + r), yb);
    const n = Math.max(8, Math.round(r / 2));
    for (let k = 0; k < n; k++) {
      const a0 = Math.PI + (Math.PI * k) / n, a1 = Math.PI + (Math.PI * (k + 1)) / n;
      hiddenLine(ctx, Math.round(cx + r * Math.cos(a0)), Math.round(spring + r * Math.sin(a0)),
        Math.round(cx + r * Math.cos(a1)), Math.round(spring + r * Math.sin(a1)));
    }
  }
  hiddenLine(ctx, Math.round(cx - half), Math.round(spring), Math.round(cx + half), Math.round(spring));
  // the stilling sill: three steps down the invert toward the east
  const sx = Math.round(cx - half + 3), sw = Math.round((2 * half - 6) / 3);
  for (let k = 0; k < 3; k++) {
    const top = y1 - 3 - 6 * (3 - k);
    hiddenLine(ctx, sx + k * sw, top, sx + (k + 1) * sw, top);
    hiddenLine(ctx, sx + (k + 1) * sw, top, sx + (k + 1) * sw, top + 6);
  }
}

/** A rod (the crank rod, a pump rod): plate iron 6 px wide with raised edges; where it passes
 *  through masonry it runs on as two hidden lines. */
const rod: PropPainter = (ctxIn, p) => {
  const ctx = ctxIn as TerrainCtx;
  const [x0, y0, x1, y1] = propBox(p);
  const horiz = x1 - x0 > y1 - y0;
  const base = ctx.upper ? COL.IRON_UPPER : COL.IRON;
  const t: Lin = { r: 0, g: 0, b: 0 };
  const c = horiz ? Math.round((y0 + y1) / 2) : Math.round((x0 + x1) / 2);
  const a = c - 3, b = c + 2;
  for (let s = horiz ? x0 : y0; s <= (horiz ? x1 : y1); s++) for (let q = a; q <= b; q++) {
    const x = horiz ? s : q, y = horiz ? q : s;
    if (x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x]) continue;
    const edge = q === a || q === b;
    ironAt(ctx.ox + x, ctx.oy + y, t, 44, base);
    const k = edge ? 1.6 : 1.25;
    ctx.surface(x, y, linRgb(t.r * k, t.g * k, t.b * k), hByte(edge ? 2.6 : 2.0), LAYER.MACHINE, GEOM.FLAT);
    ctx.substrate[y * W + x] = SUB.MAT_IRON;
    ctx.factor(x, y, 1.5, 0.8);
  }
  if (horiz) { hiddenLine(ctx, x0, a, x1, a); hiddenLine(ctx, x0, b, x1, b); }
  else { hiddenLine(ctx, a, y0, a, y1); hiddenLine(ctx, b, y0, b, y1); }
};

/** Square ashlar piers (L2 colonnade piers, or L1 pilasters). */
const pier: PropPainter = (ctxIn, p) => {
  const ctx = ctxIn as TerrainCtx;
  const [x0, y0, x1, y1] = propBox(p);
  paintAshlar(ctx, x0, y0, x1, y1, p.layer === LAYER.MACHINE ? LAYER.MACHINE : LAYER.WALL, null, 15, 10, 5, p.layer === LAYER.MACHINE ? 0.9 : 1);
};

/** A chain drawn link by link along a smoothed polyline (ref3_pumphall.chain): a 4 px face-on
 *  link 2 px wide, then a 2 px edge-on link 1 px wide. */
function chainPath(pts: [number, number][], each: (x: number, y: number) => void): void {
  let q = pts.map((v) => [v[0], v[1]] as [number, number]);
  for (let it = 0; it < 4; it++) {
    const r: [number, number][] = [q[0]];
    for (let i = 0; i < q.length - 1; i++) {
      const [ax, ay] = q[i], [bx, by] = q[i + 1];
      r.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
    }
    r.push(q[q.length - 1]);
    q = r;
  }
  let total = 0;
  const seg: number[] = [0];
  for (let i = 1; i < q.length; i++) { total += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); seg.push(total); }
  const n = Math.max(2, Math.round(total * 1.6));
  let j = 0;
  for (let k = 0; k < n; k++) {
    const s = (total * k) / (n - 1);
    while (j < seg.length - 2 && seg[j + 1] < s) j++;
    const f = (s - seg[j]) / Math.max(1e-9, seg[j + 1] - seg[j]);
    const x = Math.round(q[j][0] + (q[j + 1][0] - q[j][0]) * f), y = Math.round(q[j][1] + (q[j + 1][1] - q[j][1]) * f);
    const ph = s % 7.0;
    if (ph < 4.0) { each(x, y); each(x + 1, y); each(x, y + 1); each(x + 1, y + 1); }
    else if (ph >= 4.8 && ph < 6.2) each(x, y);
  }
}

/** Foreground (L5): flat K0, no line, touching a frame edge, drawn over everything. A hanging
 *  chain loop for kinds with "chain", else a spoked hand-wheel at the box's corner on the frame
 *  edge (ref-1). */
const fg: PropPainter = (ctxIn, p) => {
  const ctx = ctxIn as TerrainCtx;
  const [x0, y0, x1, y1] = propBox(p);
  const put = (x: number, y: number) => ink(ctx, x, y, P.K0, LAYER.FRONT, MARK.KEEP_WET, GEOM.OVER);
  const kind = p.args.kind ?? '';
  if (kind.includes('chain')) {
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    const top = y0 <= 5 ? -2 : y0;
    if (w >= 25) {
      chainPath([[x0 + w * 0.08, top], [x0 + w * 0.2, y0 + h * 0.42], [x0 + w * 0.36, y0 + h * 0.86], [x0 + w * 0.5, y1],
        [x0 + w * 0.66, y0 + h * 0.86], [x0 + w * 0.8, y0 + h * 0.48], [x0 + w * 0.92, top]], put);
    } else {
      // a slack length hanging off the frame edge and lying in a heap at the foot
      const ex = x0 <= 2 ? x0 : x1;
      chainPath([[ex + (x0 <= 2 ? 1 : -1) * w * 0.3, top], [ex + (x0 <= 2 ? 1 : -1) * w * 0.55, y0 + h * 0.5],
        [ex + (x0 <= 2 ? 1 : -1) * w * 0.4, y1 - 3], [ex, y1 - 1]], put);
    }
    return;
  }
  const right = x1 >= W - 6, bottom = y1 >= H - 6;
  const cx = right ? W : x0, cy = bottom ? H - 6 : y0;
  const r = Math.min(x1 - x0 + 1, y1 - y0 + 1);
  const rim = 4, hub = 6, spoke = 1.6, rot = -0.5;
  for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(H, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(W, cx + r); x++) {
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
    let on = (d >= r - rim && d < r) || d < hub;
    for (let k = 0; k < 2 && !on; k++) {
      const a = rot + Math.PI * k / 2;
      if (Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)) < spoke && d < r - rim / 2) on = true;
    }
    if (on) put(x, y);
  }
};

/** A flange prop. `kind=bore-flange` is drawn with the bore (paintFixtures); others are a raised
 *  copper block. */
const flangeProp: PropPainter = (ctxIn, p) => {
  if (p.args.kind === 'bore-flange') return;
  const [x0, y0, x1, y1] = propBox(p);
  flange(ctxIn, x0, y0, x1, y1, p.layer === LAYER.MACHINE ? LAYER.MACHINE : LAYER.WALL);
};

const nothing: PropPainter = () => { /* light, water or collision only */ };

/** Round 2 polish (A2): a timed door in a wall (r22's clack, `timed=clack`). The bake draws every
 *  door open (world/movers.ts draws the shut plate over it), so what the bake paints in the door's
 *  box is what an OPEN clack shows: the passage behind it, a K0 throat with a K1 rim and an S1 sill
 *  on its floor, unlit. Shut, the mover's iron plate covers it; open, the hole reads as a hole at
 *  1x, so the two states differ in value and not only by a 1 px plate edge. */
const door: PropPainter = (ctx, p) => {
  if (p.args.timed !== 'clack') return;
  const [x0, y0, x1, y1] = propBox(p);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x]) continue;
    const rim = x === x0 || y === y0;
    const sill = y === y1;
    const pal = sill ? P.S1 : rim ? P.K1 : P.K0;
    ctx.exact(x, y, pal);
    ctx.factor(x, y, 0, 0);
  }
};

/** The generic painters, by prop kind. `arch`, `bay` and `farhall` are staged by the baker itself
 *  (openings first, then far halls), so their entries here do nothing. */
export const GENERIC: Readonly<Record<string, PropPainter>> = {
  arch: nothing, bay: nothing, farhall: nothing,
  pier, grille, gauge, pipe, rod, fg, chain: fg, flange: flangeProp,
  door, slit: nothing, drain: nothing, pocket: nothing,
};

/** Far halls for every opening: each `farhall` prop paints the openings in its box; an opening
 *  no farhall covers gets the default arcade (four steps toward a point on its low line). */
export function* paintOpenings(ctx: TerrainCtx, room: RoomDef, openings: readonly Opening[], ash: boolean): Generator<number, void, void> {
  const lit = room.props.some((p) => p.kind === 'grille' || p.kind === 'slit');
  const halls = room.props.filter((p) => p.kind === 'farhall');
  for (const op of openings) {
    let prop: PropDef | null = null;
    for (const f of halls) {
      const [fx0, fy0, fx1, fy1] = propBox(f);
      if (op.cx >= fx0 && op.cx <= fx1 && op.spring >= fy0 && op.spring <= fy1) { prop = f; break; }
    }
    const spec = farSpec(ctx, op, prop, lit, ash);
    paintFarHalls(ctx, spec, (x, y) => x >= op.x0 && x <= op.x1 && y >= op.y0 && y <= op.y1 && inOpening(op, x, y));
    yield 0.37;   // round 2 (PF4): one far hall a step
  }
  // a farhall with no arch or bay under it looks through its whole box (a colonnade bay)
  for (const f of halls) {
    const [fx0, fy0, fx1, fy1] = propBox(f);
    if (openings.some((op) => op.cx >= fx0 && op.cx <= fx1 && op.spring >= fy0 && op.spring <= fy1)) continue;
    const op: Opening = { kind: 'bay', x0: fx0, y0: fy0, x1: fx1, y1: fy1, cx: (fx0 + fx1 + 1) / 2, half: (fx1 - fx0 + 1) / 2, spring: fy0, base: fy1 + 2 };
    for (let y = Math.max(0, fy0); y <= Math.min(H - 1, fy1); y++) for (let x = Math.max(0, fx0); x <= Math.min(W - 1, fx1); x++) {
      // only where nothing nearer stands: the back wall is open between the near piers
      if (!ctx.solid[y * W + x] && layerAt(ctx, x, y) === LAYER.WALL && !isPainted(ctx, x, y)) { ctx.opening[y * W + x] = 1; }
    }
    const spec = farSpec(ctx, op, f, lit, ash);
    paintFarHalls(ctx, spec, (x, y) => x >= fx0 && x <= fx1 && y >= fy0 && y <= fy1);
    yield 0.38;
  }
}

/** Pixels a prop has already painted on L1 (stonework, fittings) keep their paint. */
function isPainted(ctx: TerrainCtx, x: number, y: number): boolean {
  return ctx.claimed[y * W + x] === 1;
}

/* ---------- fixtures the tile grid implies ---------- */

/** Rungs, chains, one-way grates and the den bore, drawn from the room's tiles. Rungs and grate
 *  tops carry a FLOOR cut line (S1, A2 in the upper works) so a ladder reads with the lights off;
 *  rails, links and bars are K0. The bore is copper in section (art bible section 7): V1 inside,
 *  K2 crown and invert, V2 flanges 6 x 24 px at both mouths, the one surface that holds V with no
 *  light on it. */
export function paintFixtures(ctx: TerrainCtx, room: RoomDef): void {
  const cut: Pal = ctx.upper ? P.A2 : P.S1;
  const tile = (tx: number, ty: number) => (tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS ? room.tiles[ty * COLS + tx] : TILE_ID.MASONRY);
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
    const t = tile(tx, ty), x0 = tx * TILE, y0 = ty * TILE;
    if (t === TILE_ID.RUNG) {
      for (let y = y0; y < y0 + TILE; y++) {
        ink(ctx, x0, y, P.K0, LAYER.SOLID, 0);
        ink(ctx, x0 + 4, y, P.K0, LAYER.SOLID, 0);
      }
      for (let x = x0 + 1; x <= x0 + 3; x++) { ink(ctx, x, y0 + 1, cut, LAYER.SOLID, MARK.FLOOR); ink(ctx, x, y0 + 2, P.K0, LAYER.SOLID, 0); }
    } else if (t === TILE_ID.CHAIN) {
      for (let y = y0; y < y0 + TILE; y++) {
        const ph = (((ctx.oy + y) % 7) + 7) % 7;
        if (ph < 4) { ink(ctx, x0 + 2, y, P.K0, LAYER.SOLID, 0); ink(ctx, x0 + 3, y, P.K0, LAYER.SOLID, 0); }
        else if (ph === 5) ink(ctx, x0 + 2, y, P.K0, LAYER.SOLID, 0);
      }
    } else if (t === TILE_ID.GRATE) {
      for (let x = x0; x < x0 + TILE; x++) {
        ink(ctx, x, y0, cut, LAYER.SOLID, MARK.FLOOR);
        if ((((ctx.ox + x) % 3) + 3) % 3 !== 2) { ink(ctx, x, y0 + 1, P.K0, LAYER.SOLID, 0); ink(ctx, x, y0 + 2, P.K0, LAYER.SOLID, 0); }
      }
    }
  }
  // the bore: 2 x 2 blocks of O
  for (let ty = 0; ty < ROWS - 1; ty++) for (let tx = 0; tx < COLS - 1; tx++) {
    if (tile(tx, ty) !== TILE_ID.BORE || tile(tx - 1, ty) === TILE_ID.BORE || tile(tx, ty - 1) === TILE_ID.BORE) continue;
    let tx1 = tx; while (tile(tx1 + 1, ty) === TILE_ID.BORE) tx1++;
    let ty1 = ty; while (tile(tx, ty1 + 1) === TILE_ID.BORE) ty1++;
    const bx0 = tx * TILE, by0 = ty * TILE, bx1 = (tx1 + 1) * TILE - 1, by1 = (ty1 + 1) * TILE - 1;
    const horiz = bx1 - bx0 >= by1 - by0;
    for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
      const edge = horiz ? y === by0 || y === by1 : x === bx0 || x === bx1;
      ink(ctx, x, y, edge ? P.K2 : P.V1, LAYER.WALL, MARK.KEEP_WET);
      ctx.substrate[y * W + x] = SUB.MAT_COPPER;
    }
    const fl = (fx0: number, fy0: number, fx1: number, fy1: number) => {
      for (let y = fy0; y <= fy1; y++) for (let x = fx0; x <= fx1; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        if (x >= bx0 && x <= bx1 && y >= by0 && y <= by1) continue;
        ink(ctx, x, y, P.V2, ctx.solid[y * W + x] ? LAYER.SOLID : LAYER.WALL, MARK.KEEP_WET);
        ctx.substrate[y * W + x] = SUB.MAT_COPPER;
      }
    };
    if (horiz) {
      const cy = Math.round((by0 + by1) / 2);
      fl(bx0 - 4, cy - 12, bx0 + 1, cy + 11);
      fl(bx1 - 1, cy - 12, bx1 + 4, cy + 11);
    } else {
      const cx = Math.round((bx0 + bx1) / 2);
      fl(cx - 12, by0 - 4, cx + 11, by0 + 1);
      fl(cx - 12, by1 - 1, cx + 11, by1 + 4);
    }
  }
}

/** Soffits and lips: the first air pixel under a solid or under a machine's lower edge is where
 *  bead-strings hang from (substrate feature 3). */
export function markLips(ctx: TerrainCtx): void {
  for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (ctx.solid[i]) continue;
    const above = ctx.solid[i - W] === 1 || (layerAt(ctx, x, y - 1) === LAYER.MACHINE && layerAt(ctx, x, y) !== LAYER.MACHINE);
    if (above) ctx.substrate[i] = (ctx.substrate[i] & SUB.MAT_MASK) | SUB.LIP;
  }
}

