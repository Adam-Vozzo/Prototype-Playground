// The render pipeline (ENGINE.md 0.4, 3.2, 3.4, 4.1, 4.2; contracts section 12). Five texture
// sets (the visible room and up to four neighbours), four GPU passes per frame (composite, bloom
// across, bloom down, grade), every debug view and light switch, tiers A to C, context loss and
// restore from the CPU bakes, `read` for captures, and pass timing where the browser has timer
// queries. Browser only.
//
// Per set: albedo, geom, light, mark (RGBA8 320 x 180), food as 3 RGBA8 textures of 160 x 90
// (linear; channel c of texture k is group 4k + c), and the pool mask (R8 320 x 180).
// Per frame: the dynamic layer (RGBA8 320 x 180), `cols` (RGBA8 320 x 3: water/tide.ts's packed
// row; the column's water height under the line and its depth origin; the tank origin of round
// 2's polish, R15), all computed here from the bake and the water, and the water tile map (R8
// 64 x 36) when its version changes.
//
// Round 3: rows 1 and 2 of `cols` are kept from frame to frame and computed again only when what
// they are made from changes (PF2: the room, the bake's geometry, the water's version, a column's
// line byte or a body's level crossing a half pixel). The group gains take the tide's share
// (gfx/airshare.ts, R16: a pool dims as its colony drowns). The submerged organ's halo has a
// floor (HALO_MIN), and each held room's bores are found in its bake for the composite (u_bore:
// the bore does not leak light).
import {
  AMB_CODE, COLS, DIRTY, DROWNED_CODE, FOOD_H, FOOD_W, H, LAYER, LIGHT, LINE_ABOVE, LINE_NONE, MAX_BODIES, MAX_LIGHT_GROUPS, MAX_SITES, MAX_SMALL_LAMPS, ROWS,
  MARK, P, TILE, W, GEOM,
  type DebugView, type FrameInputs, type LightSwitches, type Pipeline, type RoomBake, type RoomId, type RoomWater, type Tier,
} from '../contracts';
import { createAirShare } from './airshare';
import { CAUSTIC_SIZE, causticTile } from './caustics';
import { createGl, fmt, type Gl, type PendingProg, type Prog, type Target } from './gl';
import { bloomFS } from './shaders/bloom';
import { COMPOSITE, compositeFS } from './shaders/composite';
import { gradeFS } from './shaders/grade';

const MAX_SETS = 5;
// light.r's code (contracts.ts AMB_CODE, DROWNED_CODE; AD3): x 196, and in the drowned row (map row 2)
// x 255 / 1.75. light/lightbake.ts ambientCode(room) is the same rule by biome.
const AMB_UNDER_DROWNED = 0.35;   // ref2_cistern.py and ref6_beds.py: amb_map x where(under, 0.35, 1.0)
const ambientCodeOfId = (id: string): number => (id.charAt(2) === '2' ? DROWNED_CODE : AMB_CODE);
const HALO_R0 = 6, HALO_RG = 10;
// Round 3 (RULINGS R16, "the player is always findable"): under water the halo is never smaller
// than 12 px, so at an ember the 14 px body still lies on lit water
const HALO_MIN = 12;
// An organ this close under its line is swimming at the surface and still lights the air above it,
// as ref7_tidestrip.py's swimmers (player 2 px under the line, the pool lit over it)
const SURFACE_PX = 4;   // R12: the submerged organ's halo, radius 6 + 10 x glow px

/** Is room pixel (x, y) under water: a wet tile under its column's line (or under a column whose
 *  line is above the frame). */
function underWater(w: RoomWater, x: number, y: number): boolean {
  const xi = Math.floor(x), yi = Math.floor(y);
  if (xi < 0 || yi < 0 || xi >= W || yi >= H) return false;
  if (!w.body[((yi / TILE) | 0) * COLS + ((xi / TILE) | 0)]) return false;
  const ly = w.lineY[xi];
  return ly === LINE_ABOVE || (ly !== LINE_NONE && yi > ly + SURFACE_PX);
}

/** Debug views in the order the shaders number them. */
export const VIEWS: readonly DebugView[] = [
  'final', 'presnap', 'albedo', 'height', 'geom', 'layers', 'owner',
  'ambient', 'grate', 'food', 'amber', 'water', 'emitters', 'dyn', 'exact', 'lut',
];
const SWITCH_BITS: readonly (keyof LightSwitches)[] = ['ambient', 'grate', 'food', 'organ', 'guts', 'bloom', 'caustics', 'mirror', 'snap'];
const TIER_NUM: Record<Tier, number> = { A: 0, B: 1, C: 2 };

interface SetTex {
  alb: WebGLTexture; geom: WebGLTexture; light: WebGLTexture; mark: WebGLTexture;
  food: WebGLTexture[]; pool: WebGLTexture;
}
/** A held room. `slot` is its texture set in the pool (PF5: five sets made once and refilled). */
interface TexSet {
  room: RoomId; bake: RoomBake; slot: number; used: number; bores: Float32Array; boreN: number;
  left: number;                        // round 3 (PF7): parts of a spread hold still to send (0: the set is whole)
}

/** Round 3 (PF7, ENGINE.md 3.2): a hold spread over frames sends one of these parts a frame: albedo,
 *  geom, light, the pool mask, mark, the three food textures (230 KB at most a frame, as the
 *  dynamic layer, against 1.15 MB in one frame before). Bit k is part k. */
const HOLD_PARTS = 6, HOLD_ALL = (1 << HOLD_PARTS) - 1;
/** The parts a bake's dirty bits ask for. */
const partsOf = (dirty: number): number => (dirty & DIRTY.ALBEDO ? 1 : 0) | (dirty & DIRTY.GEOM ? 2 : 0)
  | (dirty & DIRTY.LIGHT ? 4 | 8 : 0) | (dirty & DIRTY.MARK ? 16 : 0) | (dirty & DIRTY.FOOD ? 32 : 0);

const MAX_BORES = 2;
/** Round 3 (R16, "the bore does not leak light"): the bores of a bake, as blocks in room px
 *  (x0, y0, x1, y1; x1 and y1 exclusive), into `out`; returns how many (MAX_BORES at most). A bore
 *  is what bake/props.ts paints for a run of `O` tiles: exact V1 that keeps its colour under the
 *  line, on copper substrate (materials.ts SUB.MAT_COPPER, 0x0c of 0x0c), between two K2 edges.
 *  Pixels are gathered into boxes (a pixel within 2 px of a box joins it); a box under 6 x 6 px is
 *  not a bore. */
function findBores(bake: RoomBake, out: Float32Array): number {
  const boxes: number[][] = [];
  const m = bake.mark, sub = bake.substrate;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4;
    if (m[o] !== P.V1 + 1 || !(m[o + 3] & MARK.KEEP_WET) || (sub[y * W + x] & 0x0c) !== 0x0c) continue;
    let hit: number[] | null = null;
    for (const b of boxes) if (x >= b[0] - 2 && x <= b[2] + 2 && y >= b[1] - 2 && y <= b[3] + 2) { hit = b; break; }
    if (hit) { if (x < hit[0]) hit[0] = x; if (x > hit[2]) hit[2] = x; if (y > hit[3]) hit[3] = y; }
    else boxes.push([x, y, x, y]);
  }
  let n = 0;
  for (const b of boxes) {
    if (n >= MAX_BORES || b[2] - b[0] < 5 || b[3] - b[1] < 5) continue;
    out[n * 4] = b[0]; out[n * 4 + 1] = b[1] - 1; out[n * 4 + 2] = b[2] + 1; out[n * 4 + 3] = b[3] + 2;   // with its K2 edges
    n++;
  }
  return n;
}

/** The pipeline as created here. roomUploadBytes, uploadMs and isHeld moved into contracts.ts
 *  Pipeline at round 2's integration; the name stays for core/game.ts. */
export type PipelineExt = Pipeline;

interface GpuState {
  g: Gl;
  comp: Prog | null; bloom: Prog | null; grade: Prog | null;   // null until the compile is finished (PF8)
  pending: PendingProg[];
  main: Target;                       // hdr + meta
  bloomFull: [Target, Target] | null;
  bloomHalf: [Target, Target] | null;
  dyn: WebGLTexture; cols: WebGLTexture; wtile: WebGLTexture; caus: WebGLTexture;
  hdrCode: number;                    // 1: RGBA8 with square-root coding
  timer: { ext: unknown; q: (WebGLQuery | null)[]; ms: Record<string, number> } | null;
}

/** `signal` (RR8, optional): the mount's signal; aborting it disposes the pipeline. */
export function createPipeline(canvas: HTMLCanvasElement, tier: Tier, signal?: AbortSignal): PipelineExt {
  const opts: WebGLContextAttributes = { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false };
  const gl = canvas.getContext('webgl2', opts);
  if (!gl) throw new Error('This browser cannot run WebGL2, which Ebblight needs.');
  canvas.width = W;
  canvas.height = H;
  let current: Tier = tier;
  let floatTargets = true;
  let lost = false;
  let st: GpuState | null = null;
  const sets: TexSet[] = [];
  const pool: (SetTex | null)[] = new Array(MAX_SETS).fill(null);   // PF5: made in init, refilled by hold
  let visible: TexSet | null = null;
  let roomBytes = 0;
  let disposed = false;
  let useCount = 0;
  let lastFrame: FrameInputs | null = null;
  let timing = false;

  // scratch, made once
  const foodBuf = new Uint8Array(FOOD_W * FOOD_H * 4);
  const COLS_ROWS = 3;
  const colsBuf = new Uint8Array(W * COLS_ROWS * 4);
  const colH = new Uint8Array(W);              // per-column water height before it is pooled
  const colOrg = new Int32Array(W);            // per-column depth origin (room px), NO_ORIGIN none
  const NO_ORIGIN = -99999;
  const ORIGIN_SLACK = 2;                      // px: a body this close to its line is a free surface (the line's own ripple)
  const POOL_LINE_STEP = 3;                    // px: neighbouring columns whose lines differ by more are two pools
  // R15 (round 2's polish): the tank origin. Per tile column the body most of its water belongs
  // to and that body's first wet row; per body the lid its tank light counts from.
  const MAX_ROOM_BODIES = MAX_BODIES;          // RoomWater.level holds this many
  const colBody = new Uint8Array(COLS);        // tile column -> its main body (local id), 0 none
  const colTop = new Int16Array(COLS);         // tile column -> first water y of that body (room px)
  const bodyCnt = new Uint8Array(MAX_ROOM_BODIES + 1);
  const bodyTops = new Int16Array((MAX_ROOM_BODIES + 1) * COLS);
  const bodyTank = new Float64Array(MAX_ROOM_BODIES + 1).fill(NaN);   // per body: the tank origin (room px), NaN none (slot 0: no body)
  // the lid is the soffit three tenths of the body's columns reach (a well shaft is not the room).
  // Round 2 polish (F1): it was a quarter, and r32's stair shaft is 16 of its 62 wet columns (25.8 %),
  // so the whole Outfall counted its tank from the top of the frame and stood in W2 under its own
  // soffits (rows 8 and 13). No other room has a shaft between a quarter and three tenths.
  const TANK_SHARE = 0.30;
  const TANK_MIN = 1;                          // px: a level this close under its lid is the line's own business
  const gainBuf = new Float32Array(12);
  const boreBuf = new Float32Array(MAX_BORES * 4);
  // Round 3 (PF2): what rows 1 and 2 of colsBuf were made from. lineKey: each column's line byte;
  // levelKey: per body floor(2 x level) x 2 + (level not whole), which fixes every round, floor and
  // threshold the origin pass takes of a level; geomStamp counts uploads of the visible geometry.
  const lineKey = new Uint8Array(W);
  const levelKey = new Int32Array(MAX_BODIES);
  let colsRoom = -2, colsVersion = -2, colsGeom = -2, colsSet: TexSet | null = null, colsValid = false;
  let geomStamp = 0, markStamp = 0;
  const air = createAirShare();
  const bioBuf = new Float32Array(MAX_SITES);
  const smallBuf = new Float32Array(MAX_SMALL_LAMPS * 4);
  const readBuf = new Uint8Array(W * H * 4);
  const u1 = new Float32Array(1), u3 = new Float32Array(3), u4 = new Float32Array(4);
  let wtileRoom = -1, wtileVersion = -1;

  /* ---------- textures of one set ---------- */
  const F = () => fmt(gl);
  const packFood = (bake: RoomBake, k: number): Uint8Array => {
    const n = FOOD_W * FOOD_H;
    for (let c = 0; c < 4; c++) {
      const grp = k * 4 + c;
      if (grp >= MAX_LIGHT_GROUPS) { for (let i = 0; i < n; i++) foodBuf[i * 4 + c] = 0; continue; }
      const off = grp * n;
      for (let i = 0; i < n; i++) foodBuf[i * 4 + c] = bake.food[off + i];
    }
    return foodBuf;
  };
  /** An empty texture set (PF5: the five are made once, in init; a hold refills one). */
  const makeSet = (g: Gl): SetTex => {
    const f = F();
    return {
      alb: g.texture(W, H, f.RGBA8, null),
      geom: g.texture(W, H, f.RGBA8, null),
      light: g.texture(W, H, f.RGBA8, null),
      mark: g.texture(W, H, f.RGBA8, null),
      food: [g.texture(FOOD_W, FOOD_H, f.RGBA8, null, true), g.texture(FOOD_W, FOOD_H, f.RGBA8, null, true), g.texture(FOOD_W, FOOD_H, f.RGBA8, null, true)],
      pool: g.texture(W, H, f.R8, null),
    };
  };
  const uploadSet = (t: SetTex, bake: RoomBake, bits: number) => {
    const g = st!.g, f = F();
    const b0 = g.uploadBytes;
    if (bits & DIRTY.ALBEDO) g.upload(t.alb, W, H, f.RGBA8, bake.albedo);
    if (bits & DIRTY.GEOM) { g.upload(t.geom, W, H, f.RGBA8, bake.geom); geomStamp++; }
    if (bits & (DIRTY.MARK | DIRTY.GEOM)) markStamp++;
    if (bits & DIRTY.LIGHT) { g.upload(t.light, W, H, f.RGBA8, bake.light); g.upload(t.pool, W, H, f.R8, bake.poolMask); }
    if (bits & DIRTY.MARK) g.upload(t.mark, W, H, f.RGBA8, bake.mark);
    if (bits & DIRTY.FOOD) for (let k = 0; k < 3; k++) g.upload(t.food[k], FOOD_W, FOOD_H, f.RGBA8, packFood(bake, k));
    roomBytes += g.uploadBytes - b0;
  };
  /** Round 3 (PF7): one part of a spread hold (HOLD_PARTS), the same calls uploadSet makes for it. */
  const uploadPart = (t: SetTex, bake: RoomBake, k: number) => {
    const g = st!.g, f = F();
    const b0 = g.uploadBytes;
    if (k === 0) g.upload(t.alb, W, H, f.RGBA8, bake.albedo);
    else if (k === 1) { g.upload(t.geom, W, H, f.RGBA8, bake.geom); geomStamp++; markStamp++; }
    else if (k === 2) g.upload(t.light, W, H, f.RGBA8, bake.light);
    else if (k === 3) g.upload(t.pool, W, H, f.R8, bake.poolMask);
    else if (k === 4) { g.upload(t.mark, W, H, f.RGBA8, bake.mark); markStamp++; }
    else for (let q = 0; q < 3; q++) g.upload(t.food[q], FOOD_W, FOOD_H, f.RGBA8, packFood(bake, q));
    roomBytes += g.uploadBytes - b0;
  };
  const ALL = DIRTY.ALBEDO | DIRTY.GEOM | DIRTY.LIGHT | DIRTY.MARK | DIRTY.FOOD;

  /* ---------- boot and restore ---------- */
  // Bytes sent by the GL helpers of earlier contexts (a restore makes a new helper).
  let bytesBefore = 0;
  let gNow: Gl | null = null;
  let uploadMs = 0;                                  // PF3: frame()'s own upload in the last frame

  const init = () => {
    if (gNow) bytesBefore += gNow.uploadBytes;
    const g = createGl(gl);
    gNow = g;
    const f = fmt(gl);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    floatTargets = !!gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');
    let main = floatTargets ? g.target(W, H, [f.RGBA16F, f.RGBA8]) : null;
    let hdrCode = 0;
    if (!main) {
      floatTargets = false;
      main = g.target(W, H, [f.RGBA8, f.RGBA8]);
      hdrCode = 1;
    }
    if (!main) throw new Error('This GPU cannot draw into the targets Ebblight needs.');
    if (!floatTargets) current = 'C';
    const bf = floatTargets ? f.RGBA16F : f.RGBA8;
    const pair = (w: number, h: number): [Target, Target] | null => {
      const a = g.target(w, h, [bf], true), b = g.target(w, h, [bf], true);
      return a && b ? [a, b] : null;
    };
    const caus = g.texture(CAUSTIC_SIZE, CAUSTIC_SIZE, f.RGBA8, causticTile(), true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    const tq = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    // PF8: the three programs are started here and finished later (warm(), or the first frame)
    st = {
      g,
      comp: null, bloom: null, grade: null,
      pending: [g.programAsync('composite', compositeFS()), g.programAsync('bloom', bloomFS()), g.programAsync('grade', gradeFS())],
      main,
      bloomFull: pair(W, H),
      bloomHalf: pair(W >> 1, H >> 1),
      dyn: g.texture(W, H, f.RGBA8, null),
      cols: g.texture(W, COLS_ROWS, f.RGBA8, null),
      wtile: g.texture(COLS, ROWS, f.R8, null),
      caus,
      hdrCode,
      timer: tq ? { ext: tq, q: [null, null, null, null], ms: {} } : null,
    };
    // PF5: the five texture sets, made once and refilled by hold(); after a restore the rooms
    // held before are refilled from their CPU bakes
    for (let i = 0; i < MAX_SETS; i++) pool[i] = makeSet(g);
    for (const s of sets) { uploadSet(pool[s.slot]!, s.bake, ALL); s.left = 0; }
    wtileRoom = -1; wtileVersion = -1;
    colsValid = false;
  };

  /** PF8: wait for the programs (blocking if the driver is not done) and set their samplers. */
  const finishPrograms = (): boolean => {
    const s = st;
    if (!s) return false;
    if (s.comp && s.bloom && s.grade) return true;
    const comp = s.pending[0].finish(), bloom = s.pending[1].finish(), grade = s.pending[2].finish();
    const set1 = (p: Prog, name: string, unit: number) => { gl.useProgram(p.p); gl.uniform1i(p.u(name), unit); };
    const compUnits = ['u_alb', 'u_geom', 'u_light', 'u_mark', 'u_food0', 'u_food1', 'u_food2', 'u_pool', 'u_dyn', 'u_cols', 'u_wtile', 'u_caus'];
    for (let i = 0; i < compUnits.length; i++) set1(comp, compUnits[i], i);
    set1(bloom, 'u_src', 0);
    const gradeUnits = ['u_hdr', 'u_meta', 'u_bloom', 'u_cols'];
    for (let i = 0; i < gradeUnits.length; i++) set1(grade, gradeUnits[i], i);
    for (const p of [comp, bloom, grade]) { gl.useProgram(p.p); gl.uniform1i(p.u('u_hdrCode'), s.hdrCode); }
    s.comp = comp; s.bloom = bloom; s.grade = grade;
    return true;
  };

  // Round 2 (RR1): the game hears about the context through `Pipeline.onContext` (contracts). With
  // nobody listening (null) this is round 1's behaviour: a silent restore from the CPU bakes.
  const onLost = (e: Event) => {
    e.preventDefault(); lost = true; st?.g.forget(); st = null; pool.fill(null);
    pipe.onContext?.('lost');
  };
  const onRestored = () => {
    lost = false;
    let failed: string | null = null;
    try { init(); finishPrograms(); } catch (err) {
      console.error('[ebblight] restoring the GPU failed', err);
      lost = true;
      failed = err instanceof Error ? err.message : String(err);
    }
    if (failed === null) pipe.onContext?.('restored'); else pipe.onContext?.('failed', failed);
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);
  // RR8: when init() throws, nothing is left behind: the listeners go and every GL object made
  try { init(); } catch (err) {
    canvas.removeEventListener('webglcontextlost', onLost);
    canvas.removeEventListener('webglcontextrestored', onRestored);
    (gNow as Gl | null)?.freeAll();
    st = null;
    throw err;
  }

  /* ---------- per-frame uploads ---------- */
  /** Rows 1 and 2 of colsBuf: the pooled column height, each column's depth origin and its body's
   *  tank origin (round 2, AD1 and R15). Called only when its inputs changed (round 3, PF2). */
  const computeOrigins = (f: FrameInputs, cw: Uint8Array) => {
    const geom = visible?.bake.geom;
    for (let x = 0; x < W; x++) {
      const line = cw[x * 4];
      let h = 0;
      if (line !== 255 && geom) {
        const y0 = line === 254 ? 0 : line + 1;
        let y = y0;
        while (y < H && (geom[(y * W + x) * 4 + 3] & GEOM.LAYER_MASK) !== LAYER.SOLID) y++;
        h = line === 254 ? 255 : y - line;
      }
      colH[x] = h > 255 ? 255 : h;
    }
    // Round 2 (AD1): each column's DEPTH ORIGIN, the level of the body its water belongs to (room
    // px, -2048..2047, in row 1's g and b; a = 255 when there is one). A column capped by a solid
    // (a soffit, a deck at the crust) is painted from its pool's real level by the wet rule, not
    // from 1000 px overhead; where the body stands above the line it shows (a pocket under a
    // deep flood: ref-7 panel 5), the water under that line is as deep as the body is.
    const body = f.water.body, lvl = f.water.level;
    // the body most of a tile column's water belongs to, and its first wet row (R15: a two-tile
    // pocket at the top of a column must not paint the whole column as its own shallow pool)
    for (let tc = 0; tc < COLS; tc++) {
      bodyCnt.fill(0);
      let best = 0;
      for (let ty = 0; ty < ROWS; ty++) {
        const b = body[ty * COLS + tc];
        if (b && b <= MAX_ROOM_BODIES && ++bodyCnt[b] > bodyCnt[best]) best = b;
      }
      colBody[tc] = best;
      let top = 0;
      if (best) while (top < ROWS && body[top * COLS + tc] !== best) top++;
      colTop[tc] = top * TILE;
    }
    for (let x = 0; x < W; x++) {
      const line = cw[x * 4], tc = (x / TILE) | 0;
      let org = NO_ORIGIN;
      if (line === 254) {
        // no line in the frame: the level of the column's main body, or its first wet row if that is higher
        const b = colBody[tc];
        const l = b ? lvl[b - 1] : NaN;
        if (l === l) org = Math.round(Math.min(l, colTop[tc]));
      } else if (line !== 255) {
        for (let ty = Math.max(0, Math.floor(line / TILE)); ty < ROWS; ty++) {
          const b = body[ty * COLS + tc];
          if (!b) continue;
          const l = lvl[b - 1];
          if (l !== l) break;
          org = l < line - ORIGIN_SLACK ? Math.round(l) : line;
          break;
        }
      }
      colOrg[x] = org;
    }
    // CONTRACT (world/rooms/r12.room, the rooms builder): with this origin r12 at flood has ref-2's
    // bands, but its far colonnade is composed for a line at y 100 (`vp=40,20`), so the far lid
    // walls stand in front of the top band (two steps down, y 35 to 66). ART_BIBLE 5 puts the
    // vanishing point "on the line of the tide that room is composed for (the flood line in
    // ref-2)": `vp=40,7.6` gives the far piers from the line to their feet and the bright band
    // between them (tried in a scratch tree: captures/round-2/A1-light/r12-vp-experiment.png).
    // R15: THE TANK ORIGIN, one value per body. The tank's light (the far halls' own, the wet
    // rule's `hold`) counts its depth from the body's level while a line shows; once the level
    // stands above the pool's lid it counts from the lid, so a room flooded past its soffit keeps
    // ref-2's bands under the lid at every later height of the tide ("lit water is what a flood
    // is made of") instead of sinking to W2 with the real depth. The lid of a body is the first
    // water y that TANK_SHARE of its columns reach: a column with its line in the frame reaches
    // the level itself (so while a quarter of the pool shows a line the origin IS the level, and
    // nothing changes), a capped column its soffit. One value per body, so no seam is drawn at a
    // well shaft or a step in the roof.
    bodyCnt.fill(0);
    for (let tc = 0; tc < COLS; tc++) {
      const b = colBody[tc];
      if (!b) continue;
      const l = lvl[b - 1];
      if (l !== l) continue;
      const line = cw[(tc * TILE + 2) * 4];
      // a line in the frame at the body's own level: the level. A pocket's line under a higher
      // body (the level stands above the line it shows), or no line: the first water there is
      const top = line < 254 ? (l < line - ORIGIN_SLACK ? line : Math.round(l)) : Math.max(colTop[tc], Math.round(l));
      // insertion into the body's sorted list (64 values at most)
      const base = b * COLS;
      let k = bodyCnt[b]++;
      while (k > 0 && bodyTops[base + k - 1] > top) { bodyTops[base + k] = bodyTops[base + k - 1]; k--; }
      bodyTops[base + k] = top;
    }
    for (let b = 1; b <= MAX_ROOM_BODIES; b++) {
      const n = bodyCnt[b];
      if (!n) { bodyTank[b] = NaN; continue; }
      const lid = bodyTops[b * COLS + Math.min(n - 1, Math.floor(n * TANK_SHARE))];
      bodyTank[b] = lid - lvl[b - 1] >= TANK_MIN ? lid : NaN;
    }
    for (let x0 = 0; x0 < W;) {
      const l0 = cw[x0 * 4];
      let x1 = x0 + 1;
      if (l0 !== 255) {
        while (x1 < W && cw[x1 * 4] !== 255 && Math.abs(cw[x1 * 4] - cw[(x1 - 1) * 4]) <= POOL_LINE_STEP) x1++;
      }
      let hp = 0;
      for (let x = x0; x < x1; x++) hp = Math.max(hp, colH[x]);
      for (let x = x0; x < x1; x++) {
        const o = (W + x) * 4;
        const org = colOrg[x];
        const code = org === NO_ORIGIN ? 0 : Math.max(0, Math.min(4095, org + 2048));
        colsBuf[o] = l0 === 255 ? 0 : hp; colsBuf[o + 1] = code >> 8; colsBuf[o + 2] = code & 255; colsBuf[o + 3] = org === NO_ORIGIN ? 0 : 255;
        // row 2: the tank origin of the column's main body (r, g: room px + 2048; a = 255 when it has one)
        const o2 = (2 * W + x) * 4;
        const tk = l0 === 255 ? NaN : bodyTank[colBody[(x / TILE) | 0]];
        const tcode = tk === tk ? Math.max(0, Math.min(4095, Math.round(tk) + 2048)) : 0;
        colsBuf[o2] = tcode >> 8; colsBuf[o2 + 1] = tcode & 255; colsBuf[o2 + 2] = 0; colsBuf[o2 + 3] = tk === tk ? 255 : 0;
      }
      x0 = x1;
    }
  };

  const uploadFrame = (f: FrameInputs) => {
    const s = st!, fm = F();
    s.g.upload(s.dyn, W, H, fm.RGBA8, f.dyn.px);
    // cols row 0: the water module's packed row. Row 1: the height of the water column (px),
    // eblib.wet_water's `column`, from the line to the floor of the pool and ONE value per pool
    // (a run of columns whose line steps by POOL_LINE_STEP px at most takes its deepest column, as
    // the painters' BED - ys), so a bed standing in the water draws no seam (ART_BIBLE 6)
    const cw = f.water.cols;
    for (let i = 0; i < W * 4; i++) colsBuf[i] = cw[i];   // PF6: no subarray view per frame
    // PF2 (round 3): rows 1 and 2 change only with the room, its geometry, the water's bodies, a
    // column's line byte or a body's level; otherwise they are reused as they stand in colsBuf
    const lvlNow = f.water.level;
    let same = colsValid && colsSet === visible && colsRoom === f.water.room && colsVersion === f.water.version && colsGeom === geomStamp;
    for (let b = 0; b < MAX_ROOM_BODIES; b++) {
      const l = lvlNow[b];
      const k = l === l ? Math.floor(2 * Math.max(-4096, Math.min(4096, l))) * 2 + (Number.isInteger(l) ? 0 : 1) : 0x7fffffff;
      if (levelKey[b] !== k) { levelKey[b] = k; same = false; }
    }
    for (let x = 0; x < W; x++) {
      const line = cw[x * 4];
      if (lineKey[x] !== line) { lineKey[x] = line; same = false; }
    }
    if (!same) {
      colsSet = visible; colsRoom = f.water.room; colsVersion = f.water.version; colsGeom = geomStamp; colsValid = true;
      computeOrigins(f, cw);
    }
    s.g.upload(s.cols, W, COLS_ROWS, fm.RGBA8, colsBuf);
    if (f.water.room !== wtileRoom || f.water.version !== wtileVersion) {
      s.g.upload(s.wtile, COLS, ROWS, fm.R8, f.water.body);
      wtileRoom = f.water.room; wtileVersion = f.water.version;
    }
  };

  const bindTex = (unit: number, t: WebGLTexture | null) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };

  /* ---------- timing ---------- */
  type TimerExt = { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number };
  const PASS_NAMES = ['composite', 'bloomAcross', 'bloomDown', 'grade'];
  const beginPass = (i: number) => {
    const t = st?.timer;
    if (!timing || !t || t.q[i]) return;
    const q = gl.createQuery();
    if (!q) return;
    gl.beginQuery((t.ext as TimerExt).TIME_ELAPSED_EXT, q);
    t.q[i] = q;
  };
  const endPass = (i: number) => {
    const t = st?.timer;
    if (!timing || !t || !t.q[i]) return;
    gl.endQuery((t.ext as TimerExt).TIME_ELAPSED_EXT);
  };
  let pending: (WebGLQuery | null)[] = [];
  const collect = () => {
    const t = st?.timer;
    if (!t) return;
    if (pending.length) {
      const disjoint = gl.getParameter((t.ext as TimerExt).GPU_DISJOINT_EXT);
      let ready = true;
      for (const q of pending) if (q && !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) ready = false;
      if (!ready) return;
      for (let i = 0; i < pending.length; i++) {
        const q = pending[i];
        if (!q) continue;
        if (!disjoint) t.ms[PASS_NAMES[i]] = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
        gl.deleteQuery(q);
      }
      pending = [];
    }
    let anyQ = false;   // PF6: no closure per frame (timing is off in play: t.q stays empty)
    for (let i = 0; i < t.q.length; i++) if (t.q[i]) anyQ = true;
    if (anyQ) { pending = t.q.slice(); t.q = [null, null, null, null]; }
  };

  /* ---------- the four passes ---------- */
  const draw = (f: FrameInputs) => {
    const s = st!;
    const set = visible;
    const tn = TIER_NUM[current];
    const view = Math.max(0, VIEWS.indexOf(f.debugView));
    let swBits = 0;
    for (let i = 0; i < SWITCH_BITS.length; i++) if (f.lights[SWITCH_BITS[i]]) swBits |= 1 << i;   // PF6: no closure per frame
    const fx = f.fxStep | 0;
    gl.bindVertexArray(s.g.vao);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);

    // 1. composite
    beginPass(0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, s.main.fb);
    gl.viewport(0, 0, W, H);
    const c = s.comp!;
    gl.useProgram(c.p);
    const t = set ? pool[set.slot] : null;
    bindTex(0, t?.alb ?? null); bindTex(1, t?.geom ?? null); bindTex(2, t?.light ?? null); bindTex(3, t?.mark ?? null);
    bindTex(4, t?.food[0] ?? null); bindTex(5, t?.food[1] ?? null); bindTex(6, t?.food[2] ?? null); bindTex(7, t?.pool ?? null);
    bindTex(8, s.dyn); bindTex(9, s.cols); bindTex(10, s.wtile); bindTex(11, s.caus);
    const ox = Math.round(f.view.ox), oy = Math.round(f.view.oy);
    gl.uniform2i(c.u('u_origin'), ox, oy);
    gl.uniform1i(c.u('u_fx'), fx);
    gl.uniform1i(c.u('u_tier'), tn);
    gl.uniform1i(c.u('u_view'), view);
    gl.uniform1i(c.u('u_sw'), swBits);
    const ash = set?.bake.grateIsAsh ?? false;
    const gc = ash ? LIGHT.ASH : LIGHT.STONE;
    u3[0] = gc[0]; u3[1] = gc[1]; u3[2] = gc[2];   // PF6: vectors through made-once arrays, no boxed floats
    gl.uniform3fv(c.u('u_grateCol'), u3);
    u1[0] = ash ? COMPOSITE.GRATE_GAIN_ASH : COMPOSITE.GRATE_GAIN;
    gl.uniform1fv(c.u('u_grateGain'), u1);
    const so = set?.bake.shaftShadow ?? [-3, 3];
    gl.uniform2i(c.u('u_shadowOff'), so[0] | 0, so[1] | 0);
    const L = f.lamps;
    // Round 2 (AD2, R12): the organ's light stops at the line. Under water it lights no surface,
    // only a halo of lit water round the animal (radius 6 + 10 x glow; glow from 16 + 40 x glow)
    const hx = L.heroX - ox, hy = L.heroY - oy;
    const heroWet = L.heroOn && underWater(f.water, hx, hy);
    const glow = Math.max(0, Math.min(1, (L.heroRadius - 16) / 40));
    u4[0] = hx; u4[1] = hy; u4[2] = Math.max(1, L.heroRadius); u4[3] = L.heroOn && !heroWet ? L.heroGain : 0;
    gl.uniform4fv(c.u('u_hero'), u4);
    u4[0] = hx; u4[1] = hy; u4[2] = Math.max(HALO_MIN, HALO_R0 + HALO_RG * glow); u4[3] = heroWet && L.heroGain > 0 ? 1 : 0;
    gl.uniform4fv(c.u('u_halo'), u4);
    // round 3: the bores of the room (the organ's light does not pass one)
    boreBuf.fill(0);
    if (set) boreBuf.set(set.bores);
    gl.uniform4fv(c.u('u_bore'), boreBuf);
    gl.uniform1i(c.u('u_boreN'), set ? set.boreN : 0);
    const drowned = set ? ambientCodeOfId(set.room) !== AMB_CODE : false;
    u1[0] = drowned ? 1 / DROWNED_CODE : 1 / AMB_CODE;
    gl.uniform1fv(c.u('u_ambDec'), u1);
    u1[0] = drowned ? AMB_UNDER_DROWNED : 1;
    gl.uniform1fv(c.u('u_ambUnder'), u1);
    const nSmall = Math.min(L.smallCount, tn === 2 ? 6 : MAX_SMALL_LAMPS);
    for (let i = 0; i < nSmall; i++) {
      smallBuf[i * 4] = L.small[i * 4] - ox; smallBuf[i * 4 + 1] = L.small[i * 4 + 1] - oy;
      smallBuf[i * 4 + 2] = L.small[i * 4 + 2]; smallBuf[i * 4 + 3] = L.small[i * 4 + 3];
    }
    gl.uniform4fv(c.u('u_small'), smallBuf);
    gl.uniform1i(c.u('u_smallN'), nSmall);
    // round 3 (R16): a pool dims as its colony drowns: each group's gain x the share of its emitters in air
    if (set) air.update(set.bake, markStamp, ox, oy, f.water);
    for (let i = 0; i < 12; i++) gainBuf[i] = i < f.groupGain.length ? f.groupGain[i] * (set ? air.share[i] : 1) : 0;   // PF6: no subarray
    gl.uniform4fv(c.u('u_gain'), gainBuf);
    for (let i = 0; i < MAX_SITES; i++) bioBuf[i] = i < f.siteBiomass.length ? f.siteBiomass[i] : 0;
    gl.uniform4fv(c.u('u_bio'), bioBuf);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    endPass(0);

    // 2 and 3. bloom (tier C: the sigma-1 halo only, inside the grade)
    const pairT = tn === 1 ? s.bloomHalf : s.bloomFull;
    const doBloom = tn < 2 && f.lights.bloom && pairT !== null && view <= 1;
    if (doBloom) {
      const a = pairT![0], b = pairT![1];
      const half = tn === 1 ? 1 : 0;
      const bl = s.bloom!;
      gl.useProgram(bl.p);
      gl.uniform1i(bl.u('u_half'), half);
      beginPass(1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, a.fb);
      gl.viewport(0, 0, a.w, a.h);
      bindTex(0, s.main.tex[0]);
      gl.uniform1i(bl.u('u_axis'), 0);
      gl.uniform2i(bl.u('u_srcSize'), W, H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      endPass(1);
      beginPass(2);
      gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb);
      bindTex(0, a.tex[0]);
      gl.uniform1i(bl.u('u_axis'), 1);
      gl.uniform2i(bl.u('u_srcSize'), a.w, a.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      endPass(2);
    }

    // 4. grade, to the canvas
    beginPass(3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    const gr = s.grade!;
    gl.useProgram(gr.p);
    bindTex(0, s.main.tex[0]); bindTex(1, s.main.tex[1]);
    bindTex(2, doBloom ? pairT![1].tex[0] : null); bindTex(3, s.cols);
    gl.uniform1i(gr.u('u_toCanvas'), 1);
    gl.uniform1i(gr.u('u_tier'), tn);
    gl.uniform1i(gr.u('u_view'), view);
    gl.uniform1i(gr.u('u_sw'), swBits);
    gl.uniform1i(gr.u('u_fx'), fx);
    gl.uniform2i(gr.u('u_origin'), ox, oy);
    gl.uniform1i(gr.u('u_bloomHalf'), tn === 1 ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    endPass(3);
    gl.activeTexture(gl.TEXTURE0);
    collect();
  };

  /** PF8: one frame of each program into the offscreen targets, forced with a 1 x 1 read, so the
   *  driver's deferred work happens behind the status line and not on the first real frame. */
  const px1 = new Uint8Array(4);
  const warmDraw = () => {
    const s = st;
    if (!s || !s.comp || !s.bloom || !s.grade) return;
    gl.bindVertexArray(s.g.vao);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, s.main.fb);
    gl.viewport(0, 0, W, H);
    gl.useProgram(s.comp.p);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const pr = s.bloomFull ?? s.bloomHalf;
    if (pr) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, pr[0].fb);
      gl.viewport(0, 0, pr[0].w, pr[0].h);
      gl.useProgram(s.bloom.p);
      gl.uniform1i(s.bloom.u('u_axis'), 0);
      gl.uniform2i(s.bloom.u('u_srcSize'), W, H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, pr[1].fb);
    } else gl.bindFramebuffer(gl.FRAMEBUFFER, s.main.fb);
    gl.useProgram(s.grade.p);
    gl.uniform1i(s.grade.u('u_toCanvas'), 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, s.main.fb);
    gl.readBuffer(gl.COLOR_ATTACHMENT1);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px1);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  let warming: Promise<void> | null = null;

  /** A free slot of the pool, or -1. */
  const freeSlot = (): number => {
    for (let i = 0; i < MAX_SETS; i++) {
      let used = false;
      for (let k = 0; k < sets.length; k++) if (sets[k].slot === i) used = true;
      if (!used) return i;
    }
    return -1;
  };
  const setOf = (room: RoomId): TexSet | null => {
    for (let i = 0; i < sets.length; i++) if (sets[i].room === room) return sets[i];
    return null;
  };
  /** The set a hold of `bake` fills: the room's own, or a free one, or the one used least recently
   *  that is not on screen (evicted; its textures are reused). */
  const claim = (bake: RoomBake): TexSet => {
    let s = setOf(bake.room);
    if (!s) {
      let slot = freeSlot();
      if (slot < 0) {
        let worst = -1;
        for (let i = 0; i < sets.length; i++) if (sets[i] !== visible && (worst < 0 || sets[i].used < sets[worst].used)) worst = i;
        slot = sets[worst].slot;
        sets.splice(worst, 1);
      }
      s = { room: bake.room, bake, slot, used: ++useCount, bores: new Float32Array(MAX_BORES * 4), boreN: 0, left: 0 };
      sets.push(s);
    } else {
      s.bake = bake;
      s.used = ++useCount;
    }
    return s;
  };

  const pipe: PipelineExt = {
    onContext: null,                               // RR1: set by core/game.ts (rounds/round-2-interfaces.md 8)
    warm() {
      // PF8: resolves when the three programs have linked (polled, so the page keeps painting, where
      // KHR_parallel_shader_compile is there) and a warm-up frame was forced; rejects with the error
      if (warming) return warming;
      warming = new Promise<void>((resolve, reject) => {
        const poll = () => {
          const s = st;
          if (disposed || lost || !s) { resolve(); return; }
          if (!s.comp) {
            for (let i = 0; i < s.pending.length; i++) if (!s.pending[i].ready()) { setTimeout(poll, 4); return; }
          }
          try { finishPrograms(); warmDraw(); resolve(); } catch (err) { reject(err instanceof Error ? err : new Error(String(err))); }
        };
        poll();
      });
      return warming;
    },
    get uploadBytes() { return bytesBefore + (gNow ? gNow.uploadBytes : 0); },   // PF3, PF5: hold, patch and frame
    get roomUploadBytes() { return roomBytes; },   // hold and patch only (Stats.cut.uploadBytes)
    get uploadMs() { return uploadMs; },
    isHeld(room, bake) {
      const s = setOf(room);
      return s !== null && s.bake === bake && s.left === 0 && (bake.dirty & ALL) === 0;
    },
    get tier() { return current; },
    setTier(t) { current = floatTargets ? t : 'C'; },
    hold(bake) {
      // PF5: a held room refills a set of the pool with texSubImage2D; nothing is made or freed
      const s = claim(bake);
      const t = pool[s.slot];
      if (!lost && st && t) uploadSet(t, bake, ALL);
      s.left = 0;
      s.boreN = findBores(bake, s.bores);
      bake.dirty = 0;
    },
    holdStep(bake) {
      // Round 3 (PF7): the same hold, one part a frame. A part already sent whose layer changed
      // since (a bite, a solve) is sent again; the set counts as held once every part is up
      let s = setOf(bake.room);
      if (s && s.bake === bake && s.left === 0) { s.used = ++useCount; return true; }
      if (!s || s.bake !== bake) {
        s = claim(bake);
        s.left = HOLD_ALL;
        s.boreN = findBores(bake, s.bores);
        bake.dirty = 0;
      } else s.used = ++useCount;
      s.left |= partsOf(bake.dirty);
      bake.dirty = 0;
      const t = pool[s.slot];
      if (lost || !st || !t) return false;
      let k = 0;
      while (!(s.left & (1 << k))) k++;
      uploadPart(t, bake, k);
      s.left &= ~(1 << k);
      return s.left === 0;
    },
    show(room) {
      const s = setOf(room);
      if (!s) throw new Error(`pipeline.show(${room}): that room was never held`);
      visible = s;
      s.used = ++useCount;
    },
    patch(bake) {
      const s = setOf(bake.room);
      const t = s && s.bake === bake ? pool[s.slot] : null;
      if (t && !lost && st) uploadSet(t, bake, bake.dirty & ALL);
      bake.dirty = 0;
    },
    frame(f) {
      lastFrame = f;
      if (lost || !st) return;
      if (!finishPrograms()) return;
      const u0 = performance.now();
      uploadFrame(f);
      uploadMs = performance.now() - u0;
      draw(f);
    },
    read(out) {
      if (lost || !st || !lastFrame) return;
      if (!finishPrograms()) return;
      uploadFrame(lastFrame);
      draw(lastFrame);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, readBuf);
      for (let y = 0; y < H; y++) out.set(readBuf.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    },
    passTimes() {
      if (!st?.timer) return null;
      timing = true;
      return Object.keys(st.timer.ms).length ? { ...st.timer.ms } : null;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      signal?.removeEventListener('abort', onAbort);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      if (!lost && st) {
        for (const q of pending) if (q) gl.deleteQuery(q);
        for (const q of st.timer?.q ?? []) if (q) gl.deleteQuery(q);
        st.g.freeAll();
      }
      st = null;
      sets.length = 0;
      pool.fill(null);
      visible = null;
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
  // RR8: the mount's signal ends the pipeline too (game.dispose still calls dispose: it runs once)
  const onAbort = () => pipe.dispose();
  if (signal) {
    if (signal.aborted) pipe.dispose();
    else signal.addEventListener('abort', onAbort);
  }
  return pipe;
}
