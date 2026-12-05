// The render pipeline (ENGINE.md 0.4, 3.2, 3.4, 4.1, 4.2; contracts section 12). Five texture
// sets (the visible room and up to four neighbours), four GPU passes per frame (composite, bloom
// across, bloom down, grade), every debug view and light switch, tiers A to C, context loss and
// restore from the CPU bakes, `read` for captures, and pass timing where the browser has timer
// queries. Browser only.
//
// Per set: albedo, geom, light, mark (RGBA8 320 x 180), food as 3 RGBA8 textures of 160 x 90
// (linear; channel c of texture k is group 4k + c), and the pool mask (R8 320 x 180).
// Per frame: the dynamic layer (RGBA8 320 x 180), `cols` (RGBA8 320 x 2: water/tide.ts's packed
// row, then the column's water height under the line, computed here from the bake), and the
// water tile map (R8 64 x 36) when its version changes.
import {
  COLS, DIRTY, FOOD_H, FOOD_W, H, LAYER, LIGHT, LINE_ABOVE, LINE_NONE, MAX_LIGHT_GROUPS, MAX_SITES, MAX_SMALL_LAMPS, ROWS,
  TILE, W, GEOM,
  type DebugView, type FrameInputs, type LightSwitches, type Pipeline, type RoomBake, type RoomId, type RoomWater, type Tier,
} from '../contracts';
import { CAUSTIC_SIZE, causticTile } from './caustics';
import { createGl, fmt, type Gl, type Prog, type Target } from './gl';
import { bloomFS } from './shaders/bloom';
import { compositeFS } from './shaders/composite';
import { gradeFS } from './shaders/grade';

const MAX_SETS = 5;
// light.r's code (light/lightbake.ts AMB_CODE, DROWNED_CODE, ambientCodeOfId; AD3): x 196, and in
// the drowned row (map row 2) x 255 / 1.75. CONTRACT: the lint keeps gfx/ from importing light/;
// these two numbers belong in contracts.ts section 4 beside the light.r comment. Copied until then.
const AMB_CODE = 196, DROWNED_CODE = 255 / 1.75;
const AMB_UNDER_DROWNED = 0.35;   // ref2_cistern.py and ref6_beds.py: amb_map x where(under, 0.35, 1.0)
const ambientCodeOfId = (id: string): number => (id.charAt(2) === '2' ? DROWNED_CODE : AMB_CODE);
const HALO_R0 = 6, HALO_RG = 10;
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
interface TexSet { room: RoomId; bake: RoomBake; tex: SetTex | null; used: number }

interface GpuState {
  g: Gl;
  comp: Prog; bloom: Prog; grade: Prog;
  main: Target;                       // hdr + meta
  bloomFull: [Target, Target] | null;
  bloomHalf: [Target, Target] | null;
  dyn: WebGLTexture; cols: WebGLTexture; wtile: WebGLTexture; caus: WebGLTexture;
  hdrCode: number;                    // 1: RGBA8 with square-root coding
  timer: { ext: unknown; q: (WebGLQuery | null)[]; ms: Record<string, number> } | null;
}

export function createPipeline(canvas: HTMLCanvasElement, tier: Tier): Pipeline {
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
  let visible: TexSet | null = null;
  let useCount = 0;
  let lastFrame: FrameInputs | null = null;
  let timing = false;

  // scratch, made once
  const foodBuf = new Uint8Array(FOOD_W * FOOD_H * 4);
  const colsBuf = new Uint8Array(W * 2 * 4);
  const colH = new Uint8Array(W);              // per-column water height before it is pooled
  const colOrg = new Int32Array(W);            // per-column depth origin (room px), NO_ORIGIN none
  const NO_ORIGIN = -99999;
  const ORIGIN_SLACK = 2;                      // px: a body this close to its line is a free surface (the line's own ripple)
  const POOL_LINE_STEP = 3;                    // px: neighbouring columns whose lines differ by more are two pools
  const gainBuf = new Float32Array(12);
  const bioBuf = new Float32Array(MAX_SITES);
  const smallBuf = new Float32Array(MAX_SMALL_LAMPS * 4);
  const readBuf = new Uint8Array(W * H * 4);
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
  const makeSet = (bake: RoomBake): SetTex => {
    const g = st!.g, f = F();
    return {
      alb: g.texture(W, H, f.RGBA8, bake.albedo),
      geom: g.texture(W, H, f.RGBA8, bake.geom),
      light: g.texture(W, H, f.RGBA8, bake.light),
      mark: g.texture(W, H, f.RGBA8, bake.mark),
      food: [0, 1, 2].map((k) => g.texture(FOOD_W, FOOD_H, f.RGBA8, packFood(bake, k), true)),
      pool: g.texture(W, H, f.R8, bake.poolMask),
    };
  };
  const uploadSet = (t: SetTex, bake: RoomBake, bits: number) => {
    const g = st!.g, f = F();
    if (bits & DIRTY.ALBEDO) g.upload(t.alb, W, H, f.RGBA8, bake.albedo);
    if (bits & DIRTY.GEOM) g.upload(t.geom, W, H, f.RGBA8, bake.geom);
    if (bits & DIRTY.LIGHT) { g.upload(t.light, W, H, f.RGBA8, bake.light); g.upload(t.pool, W, H, f.R8, bake.poolMask); }
    if (bits & DIRTY.MARK) g.upload(t.mark, W, H, f.RGBA8, bake.mark);
    if (bits & DIRTY.FOOD) for (let k = 0; k < 3; k++) g.upload(t.food[k], FOOD_W, FOOD_H, f.RGBA8, packFood(bake, k));
  };
  const freeSet = (t: SetTex | null) => {
    if (!t || !st) return;
    for (const x of [t.alb, t.geom, t.light, t.mark, t.pool, ...t.food]) st.g.free(x);
  };
  const ALL = DIRTY.ALBEDO | DIRTY.GEOM | DIRTY.LIGHT | DIRTY.MARK | DIRTY.FOOD;

  /* ---------- boot and restore ---------- */
  const init = () => {
    const g = createGl(gl);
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
    st = {
      g,
      comp: g.program('composite', compositeFS()),
      bloom: g.program('bloom', bloomFS()),
      grade: g.program('grade', gradeFS()),
      main,
      bloomFull: pair(W, H),
      bloomHalf: pair(W >> 1, H >> 1),
      dyn: g.texture(W, H, f.RGBA8, null),
      cols: g.texture(W, 2, f.RGBA8, null),
      wtile: g.texture(COLS, ROWS, f.R8, null),
      caus,
      hdrCode,
      timer: tq ? { ext: tq, q: [null, null, null, null], ms: {} } : null,
    };
    const set1 = (p: Prog, name: string, unit: number) => { gl.useProgram(p.p); gl.uniform1i(p.u(name), unit); };
    ['u_alb', 'u_geom', 'u_light', 'u_mark', 'u_food0', 'u_food1', 'u_food2', 'u_pool', 'u_dyn', 'u_cols', 'u_wtile', 'u_caus']
      .forEach((n, i) => set1(st!.comp, n, i));
    set1(st.bloom, 'u_src', 0);
    ['u_hdr', 'u_meta', 'u_bloom', 'u_cols'].forEach((n, i) => set1(st!.grade, n, i));
    for (const p of [st.comp, st.bloom, st.grade]) { gl.useProgram(p.p); gl.uniform1i(p.u('u_hdrCode'), hdrCode); }
    for (const s of sets) s.tex = makeSet(s.bake);
    wtileRoom = -1; wtileVersion = -1;
  };

  // Round 2 (RR1): the game hears about the context through `Pipeline.onContext` (contracts). With
  // nobody listening (null) this is round 1's behaviour: a silent restore from the CPU bakes.
  const onLost = (e: Event) => {
    e.preventDefault(); lost = true; st?.g.forget(); st = null; for (const s of sets) s.tex = null;
    pipe.onContext?.('lost');
  };
  const onRestored = () => {
    lost = false;
    let failed: string | null = null;
    try { init(); } catch (err) {
      console.error('[ebblight] restoring the GPU failed', err);
      lost = true;
      failed = err instanceof Error ? err.message : String(err);
    }
    if (failed === null) pipe.onContext?.('restored'); else pipe.onContext?.('failed', failed);
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);
  init();

  /* ---------- per-frame uploads ---------- */
  const uploadFrame = (f: FrameInputs) => {
    const s = st!, fm = F();
    s.g.upload(s.dyn, W, H, fm.RGBA8, f.dyn.px);
    // cols row 0: the water module's packed row. Row 1: the height of the water column (px),
    // eblib.wet_water's `column`, from the line to the floor of the pool and ONE value per pool
    // (a run of columns whose line steps by POOL_LINE_STEP px at most takes its deepest column, as
    // the painters' BED - ys), so a bed standing in the water draws no seam (ART_BIBLE 6)
    const cw = f.water.cols;
    colsBuf.set(cw.subarray(0, W * 4), 0);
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
    for (let x = 0; x < W; x++) {
      const line = cw[x * 4], tc = (x / TILE) | 0;
      let org = NO_ORIGIN;
      if (line !== 255) {
        const ty0 = line === 254 ? 0 : Math.max(0, Math.floor(line / TILE));
        for (let ty = ty0; ty < ROWS; ty++) {
          const b = body[ty * COLS + tc];
          if (!b) continue;
          const l = lvl[b - 1];
          if (l !== l) break;
          if (line === 254) org = Math.round(Math.min(l, ty * TILE));
          else org = l < line - ORIGIN_SLACK ? Math.round(l) : line;
          break;
        }
      }
      colOrg[x] = org;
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
      }
      x0 = x1;
    }
    s.g.upload(s.cols, W, 2, fm.RGBA8, colsBuf);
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
      pending.forEach((q, i) => {
        if (!q) return;
        if (!disjoint) t.ms[PASS_NAMES[i]] = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
        gl.deleteQuery(q);
      });
      pending = [];
    }
    if (t.q.some((q) => q)) { pending = t.q.slice(); t.q = [null, null, null, null]; }
  };

  /* ---------- the four passes ---------- */
  const draw = (f: FrameInputs) => {
    const s = st!;
    const set = visible;
    const tn = TIER_NUM[current];
    const view = Math.max(0, VIEWS.indexOf(f.debugView));
    let swBits = 0;
    SWITCH_BITS.forEach((k, i) => { if (f.lights[k]) swBits |= 1 << i; });
    const fx = f.fxStep | 0;
    gl.bindVertexArray(s.g.vao);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);

    // 1. composite
    beginPass(0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, s.main.fb);
    gl.viewport(0, 0, W, H);
    const c = s.comp;
    gl.useProgram(c.p);
    const t = set?.tex ?? null;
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
    gl.uniform3f(c.u('u_grateCol'), gc[0], gc[1], gc[2]);
    const so = set?.bake.shaftShadow ?? [-3, 3];
    gl.uniform2i(c.u('u_shadowOff'), so[0] | 0, so[1] | 0);
    const L = f.lamps;
    // Round 2 (AD2, R12): the organ's light stops at the line. Under water it lights no surface,
    // only a halo of lit water round the animal (radius 6 + 10 x glow; glow from 16 + 40 x glow)
    const hx = L.heroX - ox, hy = L.heroY - oy;
    const heroWet = L.heroOn && underWater(f.water, hx, hy);
    const glow = Math.max(0, Math.min(1, (L.heroRadius - 16) / 40));
    gl.uniform4f(c.u('u_hero'), hx, hy, Math.max(1, L.heroRadius), L.heroOn && !heroWet ? L.heroGain : 0);
    gl.uniform4f(c.u('u_halo'), hx, hy, HALO_R0 + HALO_RG * glow, heroWet && L.heroGain > 0 ? 1 : 0);
    const drowned = set ? ambientCodeOfId(set.room) !== AMB_CODE : false;
    gl.uniform1f(c.u('u_ambDec'), drowned ? 1 / DROWNED_CODE : 1 / AMB_CODE);
    gl.uniform1f(c.u('u_ambUnder'), drowned ? AMB_UNDER_DROWNED : 1);
    const nSmall = Math.min(L.smallCount, tn === 2 ? 6 : MAX_SMALL_LAMPS);
    for (let i = 0; i < nSmall; i++) {
      smallBuf[i * 4] = L.small[i * 4] - ox; smallBuf[i * 4 + 1] = L.small[i * 4 + 1] - oy;
      smallBuf[i * 4 + 2] = L.small[i * 4 + 2]; smallBuf[i * 4 + 3] = L.small[i * 4 + 3];
    }
    gl.uniform4fv(c.u('u_small'), smallBuf);
    gl.uniform1i(c.u('u_smallN'), nSmall);
    gainBuf.set(f.groupGain.subarray(0, 12));
    gl.uniform4fv(c.u('u_gain'), gainBuf);
    bioBuf.set(f.siteBiomass.subarray(0, MAX_SITES));
    gl.uniform4fv(c.u('u_bio'), bioBuf);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    endPass(0);

    // 2 and 3. bloom (tier C: the sigma-1 halo only, inside the grade)
    const pairT = tn === 1 ? s.bloomHalf : s.bloomFull;
    const doBloom = tn < 2 && f.lights.bloom && pairT !== null && view <= 1;
    if (doBloom) {
      const [a, b] = pairT!;
      const half = tn === 1 ? 1 : 0;
      gl.useProgram(s.bloom.p);
      gl.uniform1i(s.bloom.u('u_half'), half);
      beginPass(1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, a.fb);
      gl.viewport(0, 0, a.w, a.h);
      bindTex(0, s.main.tex[0]);
      gl.uniform1i(s.bloom.u('u_axis'), 0);
      gl.uniform2i(s.bloom.u('u_srcSize'), W, H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      endPass(1);
      beginPass(2);
      gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb);
      bindTex(0, a.tex[0]);
      gl.uniform1i(s.bloom.u('u_axis'), 1);
      gl.uniform2i(s.bloom.u('u_srcSize'), a.w, a.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      endPass(2);
    }

    // 4. grade, to the canvas
    beginPass(3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    const gr = s.grade;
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

  const pipe: Pipeline = {
    // Round 2 stubs (lane P fills them in: rounds/round-2-interfaces.md sections 8 and 11).
    onContext: null,                               // RR1: set by core/game.ts
    warm: () => Promise.resolve(),                 // PF8: programs are still compiled synchronously in init()
    get uploadBytes() { return 0; },               // PF3, PF5: not counted yet
    get tier() { return current; },
    setTier(t) { current = floatTargets ? t : 'C'; },
    hold(bake) {
      let s = sets.find((x) => x.room === bake.room);
      if (!s) {
        if (sets.length >= MAX_SETS) {
          // evict the set used least recently that is not on screen
          let worst = -1;
          for (let i = 0; i < sets.length; i++) if (sets[i] !== visible && (worst < 0 || sets[i].used < sets[worst].used)) worst = i;
          const [gone] = sets.splice(worst, 1);
          if (!lost) freeSet(gone.tex);
        }
        s = { room: bake.room, bake, tex: null, used: ++useCount };
        sets.push(s);
        if (!lost && st) s.tex = makeSet(bake);
      } else {
        s.bake = bake;
        s.used = ++useCount;
        if (!lost && st && s.tex) uploadSet(s.tex, bake, ALL);
      }
      bake.dirty = 0;
    },
    show(room) {
      const s = sets.find((x) => x.room === room);
      if (!s) throw new Error(`pipeline.show(${room}): that room was never held`);
      visible = s;
      s.used = ++useCount;
    },
    patch(bake) {
      const s = sets.find((x) => x.room === bake.room && x.bake === bake);
      if (s && s.tex && !lost && st) uploadSet(s.tex, bake, bake.dirty & ALL);
      bake.dirty = 0;
    },
    frame(f) {
      lastFrame = f;
      if (lost || !st) return;
      uploadFrame(f);
      draw(f);
    },
    read(out) {
      if (lost || !st || !lastFrame) return;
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
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      if (!lost && st) {
        for (const q of pending) if (q) gl.deleteQuery(q);
        for (const q of st.timer?.q ?? []) if (q) gl.deleteQuery(q);
        st.g.freeAll();
      }
      st = null;
      sets.length = 0;
      visible = null;
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
  return pipe;
}
