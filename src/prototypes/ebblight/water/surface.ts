// The visible room's water surface (ENGINE.md 4.1 "Water light", 4.2, 4.3 item 6; T §5.2):
// surface springs, splashes, the beat surge, rings, lift, shade, S(x) and the packing of
// `RoomWater.cols`. Owner: water (assignment 7). Only water/tide.ts and fx/particles.ts import it.
// Node-safe: no DOM, no clock reads, erasable syntax only, no allocation per tick.
//
// Sim and cosmetic halves. The springs are sim state (Floats ride them; `lineY` and the sim hash
// include them) and are moved only by `splash()` and the beat. Rings, lift and shade are set from
// species' draw() calls, which are cosmetic (ENGINE.md 5.1 rule 3), so they never reach anything
// the sim reads: they live only in the packed `cols` row the pipeline uploads. `lineY` therefore
// holds the line with its ripples but without lift (the composite subtracts `cols.b & 3` itself),
// and `S` holds the light at the line without `shade()`; `cols.g` carries S x (1 - 0.7 x shade).
import {
  DT, H, LINE_ABOVE, LINE_NONE, SURF_COLS, W,
  type LightField, type RoomWater,
} from '../contracts';

/** T §5.2 starting values, per 60 Hz tick. */
export const SPRING = { TENSION: 0.025, DAMPING: 0.025, SPREAD: 0.1, PASSES: 8, MAX_H: 4 } as const;
/** Upward kick per beat: a 1 px surge (WORLD.md 2.1) is v0 / sqrt(tension), so v0 = 0.16 px/tick. */
export const SURGE_V = 0.16;
/** The priming knock: "every line in the map twitches twice" (WORLD.md 2.3), half a surge each. */
export const KNOCK_V = 0.08;
/** eblib.surface_row and its callers in the ref scripts: floor, cap, and the three parts. */
export const S_FLOOR = 0.2, S_CAP = 1.4;
export const S_SHAFT = { UP: 2, GAIN: 0.95 } as const;
export const S_FOOD = { UP: 4, GAIN: 0.9 } as const;
export const S_ORGAN = { UP: 3, GAIN: 0.7 } as const;
/** eblib.column_shadow use in ref2/ref4: S x (1 - 0.7 x shadow). */
export const SHADE_K = 0.7;
/** S(x) is recomputed every this many ticks: 10 Hz, the rate water effects step at (art bible 9).
 *  It is sampled on every S_STRIDE-th spring column (4 px apart) and filled between; the blur of
 *  eblib.row_of smooths it anyway. */
export const S_EVERY = 6, S_STRIDE = 2;
/** Rings: two 3 px dashes either side of x (eblib.ripple_rings), spreading 1 px per 10 Hz step. */
export const RING = { MAX: 16, LIFE: 36, HALF0: 2, STEP: 6 } as const;
/** Lift and shade hold for this many ticks after the last call, then fall 1 px (lift) or fade. */
export const HOLD_TICKS = 8;

const COLW = W / SURF_COLS;                  // 2 px per spring column
/** Below this (largest |h| + |v|, px) the surface is put to rest and the passes are skipped. */
const REST = 0.004;

/** Cosmetic events the water records for fx/particles.ts (same owner). Ring buffers, no allocation. */
export interface WaterFx {
  /** Splashes in world px: wx, wy, vy, width; `splashCount` counts every splash ever recorded. */
  readonly splashes: Float32Array;           // SPLASH_LOG * 4
  splashCount: number;
  /** Falling sheets this tick (ENGINE.md 4.3 item 9): wx, y0, y1 (world px), width px. */
  readonly spills: Float32Array;             // MAX_SPILLS * 4
  spillCount: number;
}
export const SPLASH_LOG = 16;
export const MAX_SPILLS = 8;

export function createWaterFx(): WaterFx {
  return { splashes: new Float32Array(SPLASH_LOG * 4), splashCount: 0, spills: new Float32Array(MAX_SPILLS * 4), spillCount: 0 };
}

/** The extra field the Water object carries for fx/particles.ts (not part of the contract). */
export interface WaterWithFx { readonly fx: WaterFx }

export interface Surface {
  readonly h: Float32Array;                  // SURF_COLS: displacement of the line, px, + is down
  readonly v: Float32Array;                  // px per tick
  readonly wall: Uint8Array;                 // 1: no line in this column (reflects)
  /** Start flat (a room cut, ENGINE.md 4.4 item 5). */
  reset(): void;
  /** One tick of the springs. `wall` must be set first. */
  step(): void;
  /** Add a velocity over room px x0..x1 (inclusive). */
  kick(x0: number, x1: number, dv: number): void;
  /** Every non-wall column at once (the beat, the knock). */
  surge(dv: number): void;
  /** The line's displacement at a room pixel column, px. */
  at(x: number): number;
}

export function createSurface(): Surface {
  const h = new Float32Array(SURF_COLS), v = new Float32Array(SURF_COLS), wall = new Uint8Array(SURF_COLS);
  const d = new Float32Array(SURF_COLS);
  return {
    h, v, wall,
    reset() { h.fill(0); v.fill(0); },
    step() {
      const k = SPRING.TENSION, c = SPRING.DAMPING, s = SPRING.SPREAD, m = SPRING.MAX_H;
      let live = 0;
      for (let i = 0; i < SURF_COLS; i++) {
        if (wall[i]) { h[i] = 0; v[i] = 0; continue; }
        v[i] += -k * h[i] - c * v[i];
        h[i] += v[i];
        if (h[i] > m) { h[i] = m; v[i] = 0; } else if (h[i] < -m) { h[i] = -m; v[i] = 0; }
        const a = (h[i] < 0 ? -h[i] : h[i]) + (v[i] < 0 ? -v[i] : v[i]);
        if (a > live) live = a;
      }
      if (live < REST) { if (live > 0) { h.fill(0); v.fill(0); } return; }
      // the tutorial's neighbour passes, per edge: each column hands `spread` of its height
      // difference to the neighbour, as velocity and as height, from the heights before the pass
      for (let p = 0; p < SPRING.PASSES; p++) {
        for (let e = 0; e < SURF_COLS - 1; e++) d[e] = wall[e] || wall[e + 1] ? 0 : s * (h[e] - h[e + 1]);
        for (let e = 0; e < SURF_COLS - 1; e++) {
          const de = d[e];
          if (de === 0) continue;
          v[e + 1] += de; v[e] -= de; h[e + 1] += de; h[e] -= de;
        }
      }
    },
    kick(x0, x1, dv) {
      const c0 = Math.max(0, Math.floor(x0 / COLW)), c1 = Math.min(SURF_COLS - 1, Math.floor(x1 / COLW));
      for (let i = c0; i <= c1; i++) if (!wall[i]) v[i] += dv;
    },
    surge(dv) { for (let i = 0; i < SURF_COLS; i++) if (!wall[i]) v[i] += dv; },
    at(x) {
      const c = Math.floor(x / COLW);
      return c < 0 || c >= SURF_COLS ? 0 : h[c];
    },
  };
}

/** Rings, lift and shade of the visible room: cosmetic, set from draw(), decayed per tick. */
export interface Marks {
  readonly lift: Uint8Array;                 // W: 0..3 px
  readonly ring: Uint8Array;                 // W: 1 where a ring dash sits on the line
  readonly shade: Float32Array;              // SURF_COLS: 0..1
  reset(): void;
  addRing(x: number): void;                  // room px
  addLift(x0: number, x1: number, px: number): void;
  addShade(x0: number, x1: number, k: number): void;
  step(): void;
}

export function createMarks(): Marks {
  const lift = new Uint8Array(W), liftHold = new Uint8Array(W), ring = new Uint8Array(W);
  const shade = new Float32Array(SURF_COLS), shadeHold = new Uint8Array(SURF_COLS);
  const rx = new Float32Array(RING.MAX), rage = new Int16Array(RING.MAX).fill(-1);
  let next = 0;
  const paint = () => {
    ring.fill(0);
    for (let k = 0; k < RING.MAX; k++) {
      if (rage[k] < 0) continue;
      const half = RING.HALF0 + Math.floor(rage[k] / RING.STEP);
      const x = Math.round(rx[k]);
      for (let d = 0; d < 3; d++) {
        const a = x - half - 2 + d, b = x + half + d;
        if (a >= 0 && a < W) ring[a] = 1;
        if (b >= 0 && b < W) ring[b] = 1;
      }
    }
  };
  return {
    lift, ring, shade,
    reset() { lift.fill(0); liftHold.fill(0); ring.fill(0); shade.fill(0); shadeHold.fill(0); rage.fill(-1); },
    addRing(x) {
      rx[next] = x; rage[next] = 0;
      next = (next + 1) % RING.MAX;
      paint();
    },
    addLift(x0, x1, px) {
      const p = Math.max(0, Math.min(3, Math.round(px)));
      const a = Math.max(0, Math.floor(x0)), b = Math.min(W - 1, Math.floor(x1));
      for (let x = a; x <= b; x++) { if (p > lift[x]) lift[x] = p; liftHold[x] = HOLD_TICKS; }
    },
    addShade(x0, x1, k) {
      const kk = Math.max(0, Math.min(1, k));
      const a = Math.max(0, Math.floor(x0 / COLW)), b = Math.min(SURF_COLS - 1, Math.floor(x1 / COLW));
      for (let c = a; c <= b; c++) { if (kk > shade[c]) shade[c] = kk; shadeHold[c] = HOLD_TICKS; }
    },
    step() {
      for (let x = 0; x < W; x++) {
        if (liftHold[x] > 0) liftHold[x]--;
        else if (lift[x] > 0) { lift[x]--; liftHold[x] = HOLD_TICKS >> 1; }
      }
      for (let c = 0; c < SURF_COLS; c++) {
        if (shadeHold[c] > 0) shadeHold[c]--;
        else if (shade[c] > 0) shade[c] = Math.max(0, shade[c] - 0.1);
      }
      let any = false;
      for (let k = 0; k < RING.MAX; k++) {
        if (rage[k] < 0) continue;
        rage[k]++;
        if (rage[k] >= RING.LIFE) rage[k] = -1;
        any = true;
      }
      if (any) paint();
    },
  };
}

/** S(x) for the visible room (eblib.surface_row): 0.2 + shaft 2 rows above the line x 0.95 +
 *  food 4 rows above x 0.9 + organ 3 rows above x 0.7, blurred along x (row_of, r 2 px), capped at
 *  1.4; 0 in columns with no line in the frame. `lineY` is the room's line row per pixel column. */
export function computeS(S: Float32Array, lineY: Int16Array, ox: number, oy: number, light: LightField, tmp: Float32Array): void {
  // CONTRACT: LightField has no organ-only read. The organ is taken as at(p) - at(p, except = 0),
  // through light/lightfield.ts's optional third argument; if that argument is ever dropped the
  // organ term is 0 and S loses only the player's part. Requested: `LightField.organ(wx, wy)`.
  const at3 = light.at as (wx: number, wy: number, except?: number) => number;
  for (let c = 0; c < SURF_COLS; c++) {
    const x = c * COLW + 1;
    const ly = lineY[x];
    if (ly === LINE_NONE || ly === LINE_ABOVE || ly < 0 || ly >= H) { tmp[c] = -1; continue; }
    if (c % S_STRIDE !== 0) { tmp[c] = -2; continue; }       // filled from its sampled neighbours below
    const wx = ox + x, wy = oy + ly;
    let s = S_FLOOR;
    if (light.grate(wx, wy - S_SHAFT.UP) > 0) s += S_SHAFT.GAIN;
    s += S_FOOD.GAIN * light.food(wx, wy - S_FOOD.UP);
    const oyO = wy - S_ORGAN.UP;
    const organ = light.at(wx, oyO) - at3.call(light, wx, oyO, 0);
    if (organ > 0) s += S_ORGAN.GAIN * organ;
    tmp[c] = s;
  }
  for (let c = 0; c < SURF_COLS; c++) {
    if (tmp[c] !== -2) continue;
    const l = c > 0 && tmp[c - 1] >= 0 ? tmp[c - 1] : -1, r = c < SURF_COLS - 1 && tmp[c + 1] >= 0 ? tmp[c + 1] : -1;
    tmp[c] = l >= 0 && r >= 0 ? 0.5 * (l + r) : l >= 0 ? l : r >= 0 ? r : S_FLOOR;
  }
  for (let c = 0; c < SURF_COLS; c++) {
    const m = tmp[c];
    if (m < 0) { S[c] = 0; continue; }
    const l = c > 0 && tmp[c - 1] >= 0 ? tmp[c - 1] : m;
    const r = c < SURF_COLS - 1 && tmp[c + 1] >= 0 ? tmp[c + 1] : m;
    const v = 0.25 * l + 0.5 * m + 0.25 * r;
    S[c] = v > S_CAP ? S_CAP : v < 0 ? 0 : v;
  }
}

/** Pack one room's row for upload (contracts 7): line row (255 none, 254 above), S x 180,
 *  lift | ring << 2, wet band px. `marks` and `shade` only for the visible room. */
export function packCols(rw: RoomWater, marks: Marks | null): void {
  const cols = rw.cols, lineY = rw.lineY, S = rw.S, wet = rw.wet;
  for (let x = 0; x < W; x++) {
    const ly = lineY[x], o = x * 4;
    const c = (x / COLW) | 0;
    if (ly === LINE_NONE) { cols[o] = 255; cols[o + 1] = 0; cols[o + 2] = 0; cols[o + 3] = 0; continue; }
    cols[o] = ly === LINE_ABOVE || ly < 0 ? 254 : ly > H - 1 ? H - 1 : ly;
    const s = marks ? S[c] * (1 - SHADE_K * marks.shade[c]) : S[c];
    const g = Math.round(s * 180);
    cols[o + 1] = g > 255 ? 255 : g < 0 ? 0 : g;
    const lift = marks ? marks.lift[x] : 0, ring = marks ? marks.ring[x] : 0;
    rw.lift[x] = lift; rw.ring[x] = ring;
    cols[o + 2] = (lift & 3) | (ring << 2);
    cols[o + 3] = wet[x];
  }
}

/** The wet band of one column (ENGINE.md 4.2 item 8): `mark` is the highest the line has been
 *  lately (px, + is down), raised to 16 px behind a falling line and drying at 0.5 px/s. */
export const WET = { MAX: 16, DRY_PX_S: 0.5 } as const;
export function wetStep(mark: number, line: number, dt: number = DT): number {
  if (mark !== mark) return line;                            // NaN: no water seen yet
  if (line <= mark) return line;
  let m = mark + WET.DRY_PX_S * dt;
  if (m < line - WET.MAX) m = line - WET.MAX;
  return m > line ? line : m;
}
