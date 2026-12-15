// In-page capture (ENGINE.md 6.1): snapshot, contact sheet, flicker, bench and the capture meta.
// Owner: debug and capture (assignment 12). Browser only; loaded inside the debug chunk.
//
// Every picture is read back in the task that drew it: game.render() then pipeline.read(), so
// nothing needs preserveDrawingBuffer. PNGs are made with a 2D canvas (toDataURL), scaled by
// nearest neighbour. Buffers are made once per call, never per frame of the game.
import {
  COLS, GEOM, H, LAYER, LINE_ABOVE, LINE_NONE, MAP_COLS, ROWS, SPECIES, TILE, TILE_ID, W, WHO, FX_EVERY,
  type BenchResult, type CaptureMeta, type FlickerResult, type Game, type RoomId, type Series, type SheetOpts,
} from '../contracts';

const SPECIES_NAMES = ['player', 'float', 'stud', 'turnkey', 'lintel', 'shutter', 'caisson'];

export const roomIdOf = (index: number): RoomId => `r${index % MAP_COLS}${Math.floor(index / MAP_COLS)}` as RoomId;
export const roomIndexOf = (id: RoomId): number => Number(id[2]) * MAP_COLS + Number(id[1]);
/** Room index of a world pixel. */
export const roomAt = (wx: number, wy: number): number =>
  Math.max(0, Math.min(2, Math.floor(wy / H))) * MAP_COLS + Math.max(0, Math.min(MAP_COLS - 1, Math.floor(wx / W)));

const N = W * H;
const PLAYER_BOX = 12;                 // half size of the player's crop box, px

/* ---------- PNG ---------- */

/** RGBA (top row first) to a PNG data URL, nearest-neighbour x scale. Alpha is forced opaque. */
export function toPNG(rgba: Uint8Array, w: number, h: number, scale = 1): string {
  const src = document.createElement('canvas');
  src.width = w; src.height = h;
  const g = src.getContext('2d')!;
  const data = new Uint8ClampedArray(w * h * 4);
  data.set(rgba.subarray(0, w * h * 4));
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  g.putImageData(new ImageData(data, w, h), 0, 0);
  if (scale === 1) return src.toDataURL('image/png');
  const out = document.createElement('canvas');
  out.width = w * scale; out.height = h * scale;
  const o = out.getContext('2d')!;
  o.imageSmoothingEnabled = false;
  o.drawImage(src, 0, 0, w * scale, h * scale);
  return out.toDataURL('image/png');
}

/** A 0/1 mask (W x H) to a PNG data URL: white where set. */
export function maskPNG(mask: Uint8Array): string {
  const rgba = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) { const v = mask[i] ? 255 : 0; rgba[i * 4] = v; rgba[i * 4 + 1] = v; rgba[i * 4 + 2] = v; }
  return toPNG(rgba, W, H, 1);
}

/* ---------- reading the frame ---------- */

/** Draw the present state and read it back, in one task. */
export function grab(game: Game, out: Uint8Array, fxStep?: number): void {
  game.render(fxStep);
  game.pipeline.read(out);
}

/** 1 where the dynamic layer wrote a pixel this frame: drawn through the `dyn` view, whose
 *  empty pixels are grey and whose written pixels are palette colours (never grey). */
export function dynMask(game: Game, scratch: Uint8Array, out: Uint8Array): void {
  const v = game.debugView;
  game.debugView = 'dyn';
  grab(game, scratch);
  game.debugView = v;
  for (let i = 0; i < N; i++) {
    const r = scratch[i * 4], g = scratch[i * 4 + 1], b = scratch[i * 4 + 2];
    out[i] = r === g && g === b ? 0 : 1;
  }
}

/** Under water (1) or not, per pixel, from the tide model's water tiles (round 2, AD8: round 1
 *  marked whole columns from the line down, so den interiors, grate shafts and dry rooms under a
 *  tank read as water and the rubric failed pixels that are not under any water).
 *  A pixel is wet when its tile belongs to a water body (RoomWater.body) and it lies below that
 *  body's surface: the drawn line row (lineY, ripples included) in a column whose top body it is,
 *  else the body's level. A solid tile that touches a wet water tile (its face against the water:
 *  the bed, a pier, a ledge's underside) is wet too, so a pale face under the line still fails.
 *  It counts only in columns that have a line, below that line: a wall beside the water, whose
 *  columns have no line over them, is drawn dry and is not measured as water. The line row itself
 *  is not wet (eblib: water = Y > line), as in the reference painters.
 *  `above` > 0 also marks that many px over every surface pixel (the flicker check's water zone). */
export function waterMask(game: Game, out: Uint8Array, above = 0): void {
  const env = game.sim.env;
  const rw = env.water.room(env.view.room);
  const line = rw.lineY, body = rw.body, level = rw.level;
  const world = env.world;
  const gx0 = (env.view.room % MAP_COLS) * COLS, gy0 = Math.floor(env.view.room / MAP_COLS) * ROWS;
  out.fill(0);
  // the top body of each tile column: the one the drawn line belongs to
  const topBody = new Uint8Array(COLS);
  for (let tx = 0; tx < COLS; tx++) for (let ty = 0; ty < ROWS; ty++) { const b = body[ty * COLS + tx]; if (b) { topBody[tx] = b; break; } }
  // surface row of a body in a pixel column: the first wet pixel row
  const surfaceRow = (b: number, x: number): number => {
    const tx = (x / TILE) | 0;
    if (topBody[tx] === b) {
      const ly = line[x];
      if (ly === LINE_ABOVE) return 0;
      if (ly !== LINE_NONE) return ly + 1;
    }
    const lv = level[b - 1];
    return lv < 0 ? 0 : Math.floor(lv + 0.5) + 1;
  };
  const tileWet = new Uint8Array(COLS * ROWS);           // 1: some pixel of this water tile is wet; 2: all of it
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
    const b = body[ty * COLS + tx];
    if (!b) continue;
    let any = 0, all = 1;
    for (let x = tx * TILE; x < tx * TILE + TILE; x++) {
      const y0 = Math.max(ty * TILE, surfaceRow(b, x));
      for (let y = y0; y < ty * TILE + TILE; y++) out[y * W + x] = 1;
      if (y0 < ty * TILE + TILE) any = 1;
      if (y0 > ty * TILE) all = 0;
    }
    tileWet[ty * COLS + tx] = any ? (all ? 2 : 1) : 0;
  }
  // solid faces against wet water tiles
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
    if (body[ty * COLS + tx] || !world.solid(gx0 + tx, gy0 + ty, WHO.PLAYER)) continue;
    const nb = (x: number, y: number) => x >= 0 && y >= 0 && x < COLS && y < ROWS && tileWet[y * COLS + x] > 0;
    const up = ty > 0 && tileWet[(ty - 1) * COLS + tx] === 2;
    const down = ty + 1 < ROWS && tileWet[(ty + 1) * COLS + tx] === 2;
    const left = nb(tx - 1, ty), right = nb(tx + 1, ty);
    const sideRow = (t: number, x: number) => surfaceRow(body[ty * COLS + t], x);
    for (let x = tx * TILE; x < tx * TILE + TILE; x++) {
      // a bed (water above) or a soffit (water below): the whole tile; beside the water: the 2 px
      // of the face that meets it, from that water's surface down
      let y0 = H;
      if (up || down) y0 = ty * TILE;
      else {
        const k = x - tx * TILE;
        if (left && k < 2) y0 = Math.min(y0, sideRow(tx - 1, tx * TILE - 1));
        if (right && k >= TILE - 2) y0 = Math.min(y0, sideRow(tx + 1, tx * TILE + TILE));
        y0 = Math.max(y0, ty * TILE);
      }
      // only where the column has a line: a wall beside the water is drawn dry (no line over it)
      const ly = line[x];
      if (ly === LINE_NONE) continue;
      if (ly !== LINE_ABOVE) y0 = Math.max(y0, ly + 1);
      for (let y = y0; y < ty * TILE + TILE; y++) out[y * W + x] = 1;
    }
  }
  if (above > 0) {
    const src = out.slice();
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
      if (!src[y * W + x] || (y > 0 && src[(y - 1) * W + x])) continue;
      for (let k = 1; k <= above + 1 && y - k >= 0; k++) out[(y - k) * W + x] = 1;
    }
  }
}

/** Grow a mask by r px (square). */
function dilate(src: Uint8Array, r: number, out: Uint8Array): void {
  const tmp = new Uint8Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let on = 0;
    for (let d = -r; d <= r && !on; d++) { const xx = x + d; if (xx >= 0 && xx < W && src[y * W + xx]) on = 1; }
    tmp[y * W + x] = on;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let on = 0;
    for (let d = -r; d <= r && !on; d++) { const yy = y + d; if (yy >= 0 && yy < H && tmp[yy * W + x]) on = 1; }
    out[y * W + x] = on;
  }
}

/* ---------- creatures ---------- */

/** Bounding radius of a creature, px (the player: a fixed box). */
export function radiusOf(game: Game, id: number): number {
  if (id === 0) return PLAYER_BOX;
  const sp = game.sim.env.store.species[id];
  return Math.max(4, Math.ceil(game.sim.env.species.defs[sp]?.radius ?? 12));
}
export function posOf(game: Game, id: number): [number, number] {
  if (id === 0) { const p = game.sim.env.player; return [p.wx, p.wy]; }
  const st = game.sim.env.store;
  return [st.x[id], st.y[id]];
}

/** The C2 budget of the frame: 16 per hunter on screen, 48 for a Shutter (ART_BIBLE.md, CREATURES.md 0). */
export function carmineBudget(game: Game): number {
  const env = game.sim.env, st = env.store;
  let sum = 0;
  for (let i = 1; i < st.high; i++) {
    if (!st.alive[i] || !st.real[i]) continue;
    const x = st.x[i] - env.view.ox, y = st.y[i] - env.view.oy;
    if (x < -24 || y < -24 || x > W + 24 || y > H + 24) continue;
    const s = st.species[i];
    if (s === SPECIES.SHUTTER) sum += 48;
    else if (s === SPECIES.TURNKEY || s === SPECIES.LINTEL) sum += 16;
  }
  return sum;
}

/** Round 3 (EB6): creature i's awareness of `target` (0: the player) as its own memory holds it:
 *  the ghost slot that remembers the target (kit/senses.ts Ghosts), read from the species' private
 *  state where it keeps one (the Lintel); 0 when no slot remembers it, -1 when the species keeps no
 *  ghosts. SimEnv.trace.seenA is only the strongest target, so a Float in view hides the player. */
export function awarenessOf(game: Game, i: number, target = 0): number {
  const s = game.sim.env.store.sim[i] as { ghosts?: { id: Int16Array; a: Float32Array; n: number } } | null | undefined;
  const g = s?.ghosts;
  if (!g || !g.id || !g.a) return -1;
  for (let q = 0; q < g.n; q++) if (g.id[q] === target) return g.a[q];
  return 0;
}

/* ---------- meta ---------- */

export function captureMeta(game: Game, seed: number): CaptureMeta {
  const env = game.sim.env, r = env.view.room;
  const def = env.world.def.rooms[r];
  const line = env.water.room(r).lineY;
  const lineY: number[] = [];
  for (let x = 0; x < W; x++) lineY.push(line[x]);
  const water = new Uint8Array(N);
  waterMask(game, water);
  // bodies: play-plane solids and foreground from the bake, plus every dynamic pixel
  const body = new Uint8Array(N);
  const bake = game.bakeOf(r);
  if (bake) {
    for (let i = 0; i < N; i++) {
      const a = bake.geom[i * 4 + 3];
      const layer = a & GEOM.LAYER_MASK;
      if (layer === LAYER.SOLID || layer === LAYER.FRONT || (a & GEOM.OVER)) body[i] = 1;
    }
  } else {
    const ox = env.view.ox, oy = env.view.oy;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (env.world.solidAt(ox + x, oy + y, 0)) body[y * W + x] = 1;
  }
  // round 3 (R16 "the measure does not count a grate column as a body"): the pixels of a grating
  // tile ('=', TILE_ID.GRATE: its rail and bars, painted on the solid layer) are not bodies; the
  // engine draws the line over the rail, so its columns are measured like open water
  const tiles = def.tiles;
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
    if (tiles[ty * COLS + tx] !== TILE_ID.GRATE) continue;
    for (let y = ty * TILE; y < ty * TILE + TILE; y++) for (let x = tx * TILE; x < tx * TILE + TILE; x++) body[y * W + x] = 0;
  }
  const scratch = new Uint8Array(N * 4), dyn = new Uint8Array(N);
  dynMask(game, scratch, dyn);
  for (let i = 0; i < N; i++) if (dyn[i]) body[i] = 1;
  // the den region (R12, R15: "the den row is measured on the den region only"), for a room with a
  // rest mark: the bake's own flood from it, over the bake's solid pixels
  const den = game.sim.bakery.denMask(r);
  const denMask = den ? maskPNG(den) : undefined;
  game.render();
  return {
    room: roomIdOf(r), biome: def.biome, seed, tick: env.tick, tideT: env.clock.tide.t, hash: game.sim.hash(),
    lineY, waterMask: maskPNG(water), bodyMask: maskPNG(body), carmineMax: carmineBudget(game),
    ...(denMask ? { denMask } : {}),
  };
}

/* ---------- snapshot ---------- */

export function snapshot(game: Game, scale = 1, buf = new Uint8Array(N * 4)): string {
  grab(game, buf);
  return toPNG(buf, W, H, Math.max(1, Math.round(scale)));
}

/** The final picture with the overlay canvas drawn over it (overlay captures only). */
export function snapshotWithOverlay(game: Game, overlay: HTMLCanvasElement, scale = 1): string {
  const buf = new Uint8Array(N * 4);
  grab(game, buf);
  const c = document.createElement('canvas');
  c.width = W * scale; c.height = H * scale;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  const src = document.createElement('canvas');
  src.width = W; src.height = H;
  const data = new Uint8ClampedArray(N * 4);
  data.set(buf);
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  src.getContext('2d')!.putImageData(new ImageData(data, W, H), 0, 0);
  g.drawImage(src, 0, 0, W * scale, H * scale);
  g.drawImage(overlay, 0, 0, W * scale, H * scale);
  return c.toDataURL('image/png');
}

/* ---------- motion sheet ---------- */

/** N consecutive frames of one creature, `every` ticks apart, stepping the sim itself, cropped to
 *  the union of its boxes over the run. Frames where it is in another room are left dark. */
export interface SheetExtra {
  min?: number;                  // round 2 (CM8): the crop is at least this many px each way, round the creature
}
export function sheet(game: Game, o: SheetOpts & SheetExtra, step: (n: number) => void): string {
  const frames = Math.max(1, o.frames | 0), every = Math.max(1, o.every | 0), cols = Math.max(1, o.cols | 0);
  const scale = Math.max(1, o.scale | 0), pad = Math.max(0, o.pad | 0);
  const shots: Uint8Array[] = [];
  const boxes: [number, number][] = [];        // room px of the creature, or NaN when off screen
  const env = game.sim.env;
  const rad = radiusOf(game, o.id);
  for (let f = 0; f < frames; f++) {
    if (f > 0) step(every);
    const buf = new Uint8Array(N * 4);
    grab(game, buf);
    shots.push(buf);
    const [wx, wy] = posOf(game, o.id);
    const alive = o.id === 0 ? env.player.alive : env.store.alive[o.id] === 1;
    const inRoom = alive && roomAt(wx, wy) === env.view.room;
    boxes.push(inRoom ? [wx - env.view.ox, wy - env.view.oy] : [NaN, NaN]);
  }
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (const [x, y] of boxes) {
    if (Number.isNaN(x)) continue;
    x0 = Math.min(x0, Math.floor(x - rad)); y0 = Math.min(y0, Math.floor(y - rad));
    x1 = Math.max(x1, Math.ceil(x + rad)); y1 = Math.max(y1, Math.ceil(y + rad));
  }
  if (x1 <= x0) { x0 = 0; y0 = 0; x1 = W; y1 = H; }     // never seen: whole frames
  const min = Math.min(W, Math.max(0, (o.min ?? 0) | 0));
  if (x1 - x0 < min) { const c = (x0 + x1) >> 1; x0 = c - (min >> 1); x1 = x0 + min; if (x0 < 0) { x1 -= x0; x0 = 0; } if (x1 > W) { x0 -= x1 - W; x1 = W; } }
  if (y1 - y0 < Math.min(H, min)) { const m = Math.min(H, min), c = (y0 + y1) >> 1; y0 = c - (m >> 1); y1 = y0 + m; if (y0 < 0) { y1 -= y0; y0 = 0; } if (y1 > H) { y0 -= y1 - H; y1 = H; } }
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1);
  const bw = x1 - x0, bh = y1 - y0;
  const rows = Math.ceil(frames / cols);
  const cw = bw * scale + pad, chh = bh * scale + pad;
  const c = document.createElement('canvas');
  c.width = cols * cw + pad; c.height = rows * chh + pad;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#04060a';                      // K0
  g.fillRect(0, 0, c.width, c.height);
  const cell = document.createElement('canvas');
  cell.width = bw; cell.height = bh;
  const cg = cell.getContext('2d')!;
  for (let f = 0; f < frames; f++) {
    const data = new Uint8ClampedArray(bw * bh * 4);
    const s = shots[f];
    for (let y = 0; y < bh; y++) {
      data.set(s.subarray(((y0 + y) * W + x0) * 4, ((y0 + y) * W + x1) * 4), y * bw * 4);
    }
    for (let i = 3; i < data.length; i += 4) data[i] = 255;
    cg.putImageData(new ImageData(data, bw, bh), 0, 0);
    const cx = pad + (f % cols) * cw, cy = pad + Math.floor(f / cols) * chh;
    g.drawImage(cell, cx, cy, bw * scale, bh * scale);
    if (Number.isNaN(boxes[f][0])) { g.fillStyle = 'rgba(4,6,10,0.75)'; g.fillRect(cx, cy, bw * scale, bh * scale); }
  }
  return c.toDataURL('image/png');
}

/* ---------- flicker (art bible check 10: static light does not crawl) ---------- */

export interface FlickerFull extends FlickerResult { meanPercent: number; live: boolean; room: RoomId }

/** Run 1 (live = false): the sim frozen, only fxStep advancing (one step a frame). Run 2 (live):
 *  the sim stepping one tick a frame with no input. Pixels in the water zone (under water, or
 *  within 22 px above a line) are not static; run 2 also leaves out pixels within 6 px of a
 *  dynamic pixel in any frame. */
export function flicker(game: Game, frames: number, live: boolean, step: (n: number) => void): FlickerFull {
  const n = Math.max(2, frames | 0);
  const env = game.sim.env;
  const fx0 = Math.floor(env.tick / FX_EVERY);
  const shots: Uint8Array[] = [];
  const excl = new Uint8Array(N), wm = new Uint8Array(N), dyn = new Uint8Array(N), grow = new Uint8Array(N);
  const scratch = new Uint8Array(N * 4);
  for (let f = 0; f < n; f++) {
    if (f > 0 && live) step(1);
    // Run 1: the sim does not run; Game.render's fxStep override moves the cosmetic step one a frame.
    waterMask(game, wm, 22);
    for (let i = 0; i < N; i++) if (wm[i]) excl[i] = 1;
    if (live) {
      dynMask(game, scratch, dyn);
      dilate(dyn, 6, grow);
      for (let i = 0; i < N; i++) if (grow[i]) excl[i] = 1;
    }
    const buf = new Uint8Array(N * 4);
    grab(game, buf, live ? undefined : fx0 + f);
    shots.push(buf);
  }
  if (!live) game.render();
  let staticPixels = 0;
  for (let i = 0; i < N; i++) if (!excl[i]) staticPixels++;
  const heat = new Uint16Array(N);
  const changed: number[] = [];
  let worst = 0, sum = 0;
  for (let f = 1; f < n; f++) {
    const a = shots[f - 1], b = shots[f];
    let c = 0;
    for (let i = 0; i < N; i++) {
      const k = i * 4;
      if (a[k] !== b[k] || a[k + 1] !== b[k + 1] || a[k + 2] !== b[k + 2]) {
        heat[i]++;
        if (!excl[i]) c++;
      }
    }
    changed.push(c);
    const pc = staticPixels ? (c / staticPixels) * 100 : 0;
    worst = Math.max(worst, pc);
    sum += pc;
  }
  // heat map: excluded zone dark blue, static pixels black, changes from red to yellow
  let maxHeat = 1;
  for (let i = 0; i < N; i++) maxHeat = Math.max(maxHeat, heat[i]);
  const rgba = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) {
    const k = i * 4, h = heat[i];
    if (h > 0) { const t = h / maxHeat; rgba[k] = 255; rgba[k + 1] = Math.round(40 + 215 * t); rgba[k + 2] = excl[i] ? 160 : 0; }
    else if (excl[i]) { rgba[k] = 6; rgba[k + 1] = 17; rgba[k + 2] = 48; }
    else { const v = Math.round(shots[0][k + 1] * 0.25); rgba[k] = v; rgba[k + 1] = v; rgba[k + 2] = v; }
  }
  return {
    frames: n, staticPixels, changedStatic: changed, worstPercent: worst, meanPercent: changed.length ? sum / changed.length : 0,
    heatmap: toPNG(rgba, W, H, 1), live, room: roomIdOf(env.view.room),
  };
}

/* ---------- bench ---------- */

const median = (a: number[]) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
const pct = (a: number[], p: number) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };

export function rendererName(canvas: HTMLCanvasElement): string {
  const gl = canvas.getContext('webgl2');
  if (!gl) return 'none';
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
}

export interface BenchFull extends BenchResult {
  syncMs: { median: number; p95: number };      // render + a 1 x 1 read (the GPU finishes the frame), less render alone
  seconds: number;
  /** Round 2 (PF3): the rAF intervals as a series (p99 and frames over 3 x the median as well). */
  intervals: Series;
  /** Round 2 (PF3): real animals in the visible room by species when the bench ended. */
  inView: Record<string, number>;
  /** Round 3 (PF5, R16): each species' own draw call timed in the real loop (the species' draw and
   *  the player's wrapped for the run only): calls, total and mean microseconds a call and a frame. */
  drawCost: Record<string, { calls: number; frames: number; usPerCall: number; usPerFrame: number; maxUsPerCall: number }>;
  /** Round 3 (PF5): the smallest step performance.now() takes on this page, ms (0.1 when coarsened). */
  timerStepMs: number;
}

/** Round 3 (PF5): the smallest non-zero step of performance.now() over a short spin, ms. */
export function timerStep(): number {
  let best = Infinity, last = performance.now();
  for (let k = 0; k < 20000 && best > 1e-4; k++) {
    const t = performance.now();
    if (t > last) { best = Math.min(best, t - last); last = t; }
  }
  return Number.isFinite(best) ? +best.toFixed(4) : 0;
}

/** Round 3 (PF5, R16 "each species has a draw budget"): wrap every species' draw and the player's
 *  with a timer until the returned stop() is called. Nothing the sim reads changes: the wrapped
 *  call is the same function with the same arguments; only the debug chunk keeps the times. */
export function profileDraws(game: Game): { stop(): void; frames(): void; result(): BenchFull['drawCost'] } {
  type Drawable = { draw: (...a: never[]) => void };
  const acc = new Map<string, { calls: number; ms: number; max: number; frameCalls: number; frames: number }>();
  const restore: (() => void)[] = [];
  const wrap = (name: string, obj: Drawable) => {
    const orig = obj.draw;
    if (typeof orig !== 'function') return;
    const a = { calls: 0, ms: 0, max: 0, frameCalls: 0, frames: 0 };
    acc.set(name, a);
    const timed = function (this: unknown, ...args: never[]) {
      const t0 = performance.now();
      try { return (orig as (...x: never[]) => void).apply(this, args); } finally {
        const d = performance.now() - t0;
        a.calls++; a.frameCalls++; a.ms += d; if (d > a.max) a.max = d;
      }
    };
    (obj as { draw: unknown }).draw = timed;
    restore.push(() => { (obj as { draw: unknown }).draw = orig; });
  };
  const defs = game.sim.env.species.defs;
  for (let sp = 1; sp < defs.length; sp++) { const d = defs[sp]; if (d) wrap(d.name, d as unknown as Drawable); }
  wrap('player', game.sim.player as unknown as Drawable);
  return {
    stop() { for (const r of restore) r(); restore.length = 0; },
    /** Called once a rendered frame: counts the frames in which each species drew. */
    frames() { for (const a of acc.values()) { if (a.frameCalls > 0) a.frames++; a.frameCalls = 0; } },
    result() {
      const out: BenchFull['drawCost'] = {};
      for (const [k, a] of acc) {
        if (!a.calls) continue;
        out[k] = { calls: a.calls, frames: a.frames, usPerCall: +((a.ms / a.calls) * 1000).toFixed(2), usPerFrame: +((a.ms / Math.max(1, a.frames)) * 1000).toFixed(2), maxUsPerCall: +(a.max * 1000).toFixed(1) };
      }
      return out;
    },
  };
}

/** A Series (contracts) of a list of figures. */
export function seriesOf(a: readonly number[]): Series {
  const n = a.length;
  if (!n) return { n: 0, median: 0, p95: 0, p99: 0, max: 0, over3x: 0 };
  const s = a.slice().sort((x, y) => x - y);
  const q = (p: number) => s[Math.min(n - 1, Math.floor(n * p))];
  const med = s[n >> 1];
  let over = 0;
  for (const v of s) if (v > 3 * med) over++;
  return { n, median: med, p95: q(0.95), p99: q(0.99), max: s[n - 1], over3x: over };
}

/** An unfrozen run of `frames` frames through the real loop: frame intervals from
 *  requestAnimationFrame, the CPU split from Game.stats() sampled once a second, GPU per pass by
 *  timer query where the browser has one. Then 60 driven frames measure the GPU sync cost (a
 *  1 x 1 read after the frame) for browsers without timer queries. */
export async function bench(game: Game, frames: number, state = ''): Promise<BenchFull> {
  const n = Math.max(30, frames | 0);
  const wasFrozen = game.frozen;
  game.resetStats();                            // round 2 (PF3): Stats.frames, heap and skip cover this run only
  game.pipeline.passTimes();                    // switches pass timing on where it exists
  const timerStepMs = timerStep();
  const prof = profileDraws(game);
  game.frozen = false;
  const intervals: number[] = [];
  const cpu = { tick: [] as number[], animate: [] as number[], draw: [] as number[], upload: [] as number[], render: [] as number[] };
  const t0 = performance.now();
  try {
  await new Promise<void>((resolve) => {
    let last = -1, count = 0, nextSample = performance.now() + 1100;
    const onFrame = (now: number) => {
      prof.frames();
      if (last >= 0) intervals.push(now - last);
      last = now;
      if (now >= nextSample) {
        const s = game.stats();
        cpu.tick.push(s.ms.tick); cpu.animate.push(s.ms.animate); cpu.draw.push(s.ms.draw);
        cpu.upload.push(s.ms.upload); cpu.render.push(s.ms.render);
        nextSample = now + 1000;
      }
      if (++count >= n) resolve();
      else requestAnimationFrame(onFrame);
    };
    requestAnimationFrame(onFrame);
  });
  } finally { prof.frames(); prof.stop(); }
  const drawCost = prof.result();
  const seconds = (performance.now() - t0) / 1000;
  game.frozen = true;
  // GPU sync cost: render alone vs render + 1 x 1 read
  const gl = game.shell.canvas.getContext('webgl2');
  const px = new Uint8Array(4), sync: number[] = [];
  for (let i = 0; i < 60 && gl; i++) {
    game.render();
    const b = performance.now();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    sync.push(performance.now() - b);
  }
  game.frozen = wasFrozen;
  const st = game.stats();
  const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const timed = game.pipeline.passTimes();
  const inView: Record<string, number> = {};
  {
    const env = game.sim.env, sto = env.store;
    for (let i = 1; i < sto.high; i++) {
      if (!sto.alive[i] || !sto.real[i] || roomAt(sto.x[i], sto.y[i]) !== env.view.room) continue;
      const k = SPECIES_NAMES[sto.species[i]] ?? `s${sto.species[i]}`;
      inView[k] = (inView[k] ?? 0) + 1;
    }
  }
  return {
    frames: n, room: st.room, tier: st.tier, renderer: rendererName(game.shell.canvas),
    frameMs: { median: median(intervals), p95: pct(intervals, 0.95), max: intervals.length ? Math.max(...intervals) : 0 },
    cpuMs: { tick: mean(cpu.tick), animate: mean(cpu.animate), draw: mean(cpu.draw), upload: mean(cpu.upload), render: mean(cpu.render) },
    gpuMs: timed ?? (sync.length ? { frameSync: median(sync) } : null),
    counts: st.counts,
    // round 2 (PF3, R13): copied as they stand; Game.stats() measures them (the game core builder)
    state, tide: st.tide, series: st.frames, heap: st.heap, cut: st.cut, boot: st.boot, skip: st.skip,
    syncMs: { median: median(sync), p95: pct(sync, 0.95) },
    seconds, intervals: seriesOf(intervals), inView, drawCost, timerStepMs,
  };
}

/** Tile under a world pixel, for the overlay and the API. */
export const tileOf = (w: number) => Math.floor(w / TILE);

/* ---------- round 2 (CM8, R14, MOTION.md 7): the principles sheet ---------- */

export interface PrinciplesOpts {
  id: number;                     // the creature (0 = the player)
  ticks: number;                  // one frame per tick
  axis?: 'x' | 'y' | 'auto';      // the action's axis (default auto: the centre's larger net move)
  pad?: number;                   // px round the union of the body's boxes (default 6)
}
export interface PrinciplesTick {
  tick: number;
  centre: [number, number];       // room px: TRACK.CENTRE, else the body pixels' centroid
  pos: [number, number];          // room px: the sim's own position of the body (physics), unrounded
  events: string[];               // the sim's events this tick (kinds; no sounds or ripples): 'knock', 'beat', 'death', ...
  points: { kind: number; x: number; y: number }[];   // the rig's tracked points, room px, in the order written
  area: number;                   // drawn px: flesh + iron where the rig counts them, else body pixels
  flesh: number; iron: number;    // -1 = the rig did not count them
  bodyPx: number;                 // dynamic-layer pixels in the creature's box
  box: [number, number, number, number];   // x0, y0, x1, y1 (inclusive) of the body pixels
  lead: number; trail: number;    // the body's leading and trailing edge along the axis (room px, signed axis)
  changed: number; changedAct: number;     // body-box pixels whose colour changed since the tick before; inside the acting part
  backL: number;                  // L* of the backdrop round the body (median of the non-body pixels in a 4 px ring)
  /** Round 3 (CM6): body px inside the acting part's box, above it, and the rest; null without ACT points. */
  parts: [number, number, number] | null;
}
export interface PrinciplesResult {
  id: number; room: RoomId; axis: 'x' | 'y'; sign: number; ticks: PrinciplesTick[];
  onion: string; onionGrey: string; spacing: string; volume: string;
  paths: { kind: number; order: number; chord: number; lift: number }[];   // per tracked point: path length vs chord, the largest distance from the chord
  timing: { part: string; start: number; stop: number; peak: number; peakAt: number; anticipation: number; anticipationPx: number; overshootPx: number; passesRest: boolean; startDelay: number }[];
  /** Round 2 polish (MOTION.md 7.6): every limb pair (each two points of one kind: feet, knees,
   *  loose parts) and every neighbour of the same species within 40 px. longestRun: the longest run
   *  of ticks both moved by the same step (0.5 px); sameStarts: moves both started on one tick;
   *  minRestDiff: for a limb pair, the smallest difference in px on any tick both stood still. */
  pairs: { pair: string; kind: 'limb' | 'neighbour'; longestRun: number; sameStarts: number; minRestDiff: number; ticks: number; firstA: number; firstB: number;
    /** Round 3 (R14 11, R16): limbs only: ticks on which the two hold mirror images about the body's
     *  centre line (whole drawn px), and the longest run of them; -1 for neighbours. longestRun now
     *  leaves out ticks with both limbs planted and runs whose lifts and plants are 2+ ticks apart. */
    mirrorTicks: number; mirrorRun: number }[];
  /** Round 2 polish (MOTION.md 7.3, the staging row): the parts whose contrast is measured: 'body'
   *  (every body pixel), 'act' (the box between ACT0 and ACT1), then each tracked point. */
  contrast: string[];
  /** Per part (as `contrast`), per tick: the largest L* difference from the backdrop (the median of
   *  the non-body pixels in a 4 px ring) of the body pixels within 2 px of it; NaN where absent. */
  contrastTicks: number[][];
  crop: [number, number, number, number];  // x0, y0, w, h of the onion skin's crop (room px)
}

const KIND_NAME = ['centre', 'head', 'tail', 'foot', 'knee', 'hem', 'part', 'act0', 'act1', 'pad'];
const PATH_COLOURS = ['#ffffff', '#ffb44a', '#ff7ab0', '#66dc78', '#8cdbe4', '#ff3f6c', '#ccd3b8', '#ffe08a', '#ffe08a', '#b9f79a'];
/** Round 3 (CM6): a synthetic tracked kind, the drawn pad under each FOOT point (principles only). */
const PAD_KIND = 9;

/** L* of an sRGB byte triple, for the greyscale onion skin. */
function lstar(r: number, g: number, b: number): number {
  const lin = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
}

/** Runs `ticks` ticks one at a time with the rig's MotionTrace on for creature `id`, and measures
 *  each frame: the tracked points, the drawn area (flesh and iron where the rig counts them), the
 *  body's box, its leading and trailing edges along the action's axis, and the pixels that changed.
 *  Draws the onion skin (4x colour and 1x greyscale, tracked paths with their chords), the spacing
 *  chart and the volume chart, and fills an automatic timing table and twin log.
 *  `before(t)` runs before tick t is stepped (scripted input). */
export function principles(game: Game, o: PrinciplesOpts, step: (n: number) => void, before?: (t: number) => void): PrinciplesResult {
  const env = game.sim.env;
  const n = Math.max(2, o.ticks | 0), id = o.id;
  const rad = Math.ceil(radiusOf(game, id) * 1.5);          // a body can reach past its bounding radius (a Lintel's stilts)
  const frames: Uint8Array[] = [], masks: Uint8Array[] = [];
  const raw: { pts: { kind: number; x: number; y: number }[]; flesh: number; iron: number; pos: [number, number]; tick: number; events: string[] }[] = [];
  const scratch = new Uint8Array(N * 4);
  const mo = game.motion;
  // neighbours: real creatures of the same species within 40 px at tick 0 (MOTION.md 7.6)
  const st0 = env.store, sp0 = id === 0 ? -1 : st0.species[id];
  const neigh: number[] = [];
  if (id > 0) {
    const [x0, y0] = posOf(game, id);
    for (let j = 1; j < st0.high; j++) {
      if (j === id || !st0.alive[j] || !st0.real[j] || st0.species[j] !== sp0) continue;
      if (Math.hypot(st0.x[j] - x0, st0.y[j] - y0) <= 40) neigh.push(j);
    }
  }
  const neighXY = neigh.map(() => [] as [number, number][]);
  const selfXY: [number, number][] = [];
  for (let t = 0; t < n; t++) {
    before?.(t);
    if (t > 0) step(1);
    mo.on = true; mo.id = id;
    const buf = new Uint8Array(N * 4);
    grab(game, buf);                                   // render clears the trace, then the rig writes it
    const pts: { kind: number; x: number; y: number }[] = [];
    for (let k = 0; k < mo.n; k++) pts.push({ kind: mo.kind[k], x: mo.x[k] - env.view.ox, y: mo.y[k] - env.view.oy });
    const flesh = mo.flesh, iron = mo.iron;
    const dm = new Uint8Array(N);
    dynMask(game, scratch, dm);
    mo.on = false; mo.id = -1;
    const [wx, wy] = posOf(game, id);
    selfXY.push([wx, wy]);
    neigh.forEach((j, k) => neighXY[k].push(st0.alive[j] ? [st0.x[j], st0.y[j]] : [NaN, NaN]));
    frames.push(buf); masks.push(dm);
    const evs: string[] = [];
    for (const e of env.events.now) if (e.kind !== 'sound' && e.kind !== 'ripple' && !evs.includes(e.kind)) evs.push(e.kind);
    raw.push({ pts, flesh, iron, pos: [wx - env.view.ox, wy - env.view.oy], tick: env.tick, events: evs });
  }
  game.render();
  // body pixels: dynamic pixels within the creature's box (its bounding radius round its position)
  const ticks: PrinciplesTick[] = [];
  let ux0 = W, uy0 = H, ux1 = -1, uy1 = -1;
  // Round 2 polish: only the dynamic pixels joined (8-connected) to a tracked point of the rig, so
  // rings, strings and other animals inside the box are not counted as the body; with no tracked
  // point, every dynamic pixel in the box (as before).
  const stack = new Int32Array(N);
  const bodyOf = (t: number): Uint8Array => {
    const m = new Uint8Array(N), [px, py] = raw[t].pos;
    const x0 = Math.max(0, Math.floor(px - rad)), x1 = Math.min(W - 1, Math.ceil(px + rad));
    const y0 = Math.max(0, Math.floor(py - rad)), y1 = Math.min(H - 1, Math.ceil(py + rad));
    const pts = raw[t].pts, mk = masks[t];
    if (!pts.length) {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (mk[y * W + x]) m[y * W + x] = 1;
      return m;
    }
    // and inside the tracked points' own box grown by 6 px (a string or a ring touching a pad stays out)
    let qx0 = W, qy0 = H, qx1 = -1, qy1 = -1;
    for (const p of pts) { qx0 = Math.min(qx0, p.x); qy0 = Math.min(qy0, p.y); qx1 = Math.max(qx1, p.x); qy1 = Math.max(qy1, p.y); }
    const bx0 = Math.max(x0, Math.floor(qx0) - 6), bx1 = Math.min(x1, Math.ceil(qx1) + 6), by0 = Math.max(y0, Math.floor(qy0) - 6), by1 = Math.min(y1, Math.ceil(qy1) + 6);
    let sp = 0;
    const seed = (x: number, y: number) => {
      if (x < bx0 || x > bx1 || y < by0 || y > by1) return;
      const i = y * W + x;
      if (mk[i] && !m[i]) { m[i] = 1; stack[sp++] = i; }
    };
    for (const p of pts) {
      const cx = Math.round(p.x - 0.5), cy = Math.round(p.y - 0.5);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) seed(cx + dx, cy + dy);
    }
    while (sp > 0) {
      const i = stack[--sp], x = i % W, y = (i - x) / W;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) seed(x + dx, y + dy);
    }
    return m;
  };
  const bodies = raw.map((_, t) => bodyOf(t));
  // Round 3 (CM6): the drawn pad. A rig's FOOT point is where the foot is meant to be (a Float's pad
  // point sits on the line row even while the drawn pad is lifted), so each FOOT also gets a PAD
  // point (kind 9) at the lowest body pixel in its column and the columns beside it, from 8 px over
  // the point to 3 px under it: the pad as drawn.
  for (let t = 0; t < n; t++) {
    const b = bodies[t], pts = raw[t].pts, add: { kind: number; x: number; y: number }[] = [];
    for (const p of pts) {
      if (p.kind !== 3) continue;
      const cx = Math.round(p.x - 0.5);
      let low = -1;
      for (let y = Math.min(H - 1, Math.round(p.y) + 3); y >= Math.max(0, Math.round(p.y) - 8) && low < 0; y--) {
        for (let dx = -1; dx <= 1; dx++) { const x = cx + dx; if (x >= 0 && x < W && b[y * W + x]) { low = y; break; } }
      }
      if (low >= 0) add.push({ kind: PAD_KIND, x: p.x, y: low + 0.5 });
    }
    pts.push(...add);
  }
  for (let t = 0; t < n; t++) {
    const b = bodies[t];
    let cnt = 0, sx = 0, sy = 0, x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (b[y * W + x]) {
      cnt++; sx += x; sy += y;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (cnt) { ux0 = Math.min(ux0, x0); uy0 = Math.min(uy0, y0); ux1 = Math.max(ux1, x1); uy1 = Math.max(uy1, y1); }
    const c = raw[t].pts.find((p) => p.kind === 0);
    const centre: [number, number] = c ? [c.x, c.y] : cnt ? [sx / cnt, sy / cnt] : raw[t].pos;
    const r = raw[t];
    // round 3 (CM6, "report iron area per part"): the body's pixels split by the acting part's box
    // (ACT0-ACT1: a comb, a slot, a snout), what lies above that box's top (a beam) and the rest
    // (stilts, legs): px each, from the drawn pixels
    const a0 = r.pts.find((p) => p.kind === 7), a1 = r.pts.find((p) => p.kind === 8);
    let parts: [number, number, number] | null = null;
    if (a0 && a1 && cnt) {
      const bx0 = Math.min(a0.x, a1.x) - 0.5, bx1 = Math.max(a0.x, a1.x) + 0.5, by0 = Math.min(a0.y, a1.y) - 0.5, by1 = Math.max(a0.y, a1.y) + 0.5;
      let pa = 0, pu = 0, po = 0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        if (!b[y * W + x]) continue;
        if (x >= bx0 && x <= bx1 && y >= by0 && y <= by1) pa++;
        else if (y < by0) pu++;
        else po++;
      }
      parts = [pa, pu, po];
    }
    ticks.push({
      tick: r.tick, centre, pos: [+r.pos[0].toFixed(3), +r.pos[1].toFixed(3)], events: r.events, points: r.pts, flesh: r.flesh, iron: r.iron, bodyPx: cnt,
      area: r.flesh >= 0 || r.iron >= 0 ? Math.max(0, r.flesh) + Math.max(0, r.iron) : cnt,
      box: cnt ? [x0, y0, x1, y1] : [NaN, NaN, NaN, NaN], lead: NaN, trail: NaN, changed: 0, changedAct: 0, backL: NaN, parts,
    });
  }
  // the axis and its sign
  const dx = ticks[n - 1].centre[0] - ticks[0].centre[0], dy = ticks[n - 1].centre[1] - ticks[0].centre[1];
  let axis: 'x' | 'y' = o.axis === 'x' || o.axis === 'y' ? o.axis : Math.abs(dy) > Math.abs(dx) ? 'y' : 'x';
  if (o.axis === 'auto' || !o.axis) {
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) {     // no net move: the axis of the widest swing of any point
      let rx = 0, ry = 0;
      for (const t of ticks) for (const p of t.points) { rx = Math.max(rx, Math.abs(p.x - (ticks[0].points.find((q) => q.kind === p.kind)?.x ?? p.x))); ry = Math.max(ry, Math.abs(p.y - (ticks[0].points.find((q) => q.kind === p.kind)?.y ?? p.y))); }
      axis = ry > rx ? 'y' : 'x';
    }
  }
  const net = axis === 'x' ? dx : dy;
  const sign = net < 0 ? -1 : 1;
  const A = (x: number, y: number) => (axis === 'x' ? x : y) * sign;
  // edges and changed pixels
  for (let t = 0; t < n; t++) {
    const b = bodies[t];
    let lo = Infinity, hi = -Infinity;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (b[y * W + x]) { const a = A(x, y); if (a < lo) lo = a; if (a > hi) hi = a; }
    ticks[t].lead = hi; ticks[t].trail = lo;
    if (t > 0) {
      const a = frames[t - 1], c = frames[t];
      const act0 = ticks[t].points.find((p) => p.kind === 7), act1 = ticks[t].points.find((p) => p.kind === 8);
      let ch = 0, chA = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (!b[i] && !bodies[t - 1][i]) continue;
        const k = i * 4;
        if (a[k] === c[k] && a[k + 1] === c[k + 1] && a[k + 2] === c[k + 2]) continue;
        ch++;
        if (act0 && act1 && x >= Math.min(act0.x, act1.x) - 1 && x <= Math.max(act0.x, act1.x) + 1 && y >= Math.min(act0.y, act1.y) - 1 && y <= Math.max(act0.y, act1.y) + 1) chA++;
      }
      ticks[t].changed = ch; ticks[t].changedAct = chA;
    }
  }
  // the crop
  const pad = o.pad ?? 6;
  if (ux1 < 0) { ux0 = 0; uy0 = 0; ux1 = W - 1; uy1 = H - 1; }
  const cx0 = Math.max(0, ux0 - pad), cy0 = Math.max(0, uy0 - pad), cx1 = Math.min(W - 1, ux1 + pad), cy1 = Math.min(H - 1, uy1 + pad);
  const bw = cx1 - cx0 + 1, bh = cy1 - cy0 + 1;
  // onion skin: the last frame dimmed, then each tick's body pixels, older ones dimmer
  const onion = new Uint8ClampedArray(bw * bh * 4);
  const last = frames[n - 1];
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    const s = ((cy0 + y) * W + cx0 + x) * 4, d = (y * bw + x) * 4;
    onion[d] = last[s] * 0.35; onion[d + 1] = last[s + 1] * 0.35; onion[d + 2] = last[s + 2] * 0.35; onion[d + 3] = 255;
  }
  for (let t = 0; t < n; t++) {
    const a = n > 1 ? 0.2 + 0.8 * (t / (n - 1)) : 1, f = frames[t], b = bodies[t];
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      const i = (cy0 + y) * W + cx0 + x;
      if (!b[i]) continue;
      const s = i * 4, d = (y * bw + x) * 4;
      for (let c = 0; c < 3; c++) onion[d + c] = onion[d + c] * (1 - a) + f[s + c] * a;
    }
  }
  const grey = new Uint8ClampedArray(onion.length);
  for (let i = 0; i < onion.length; i += 4) { const v = Math.round(lstar(onion[i], onion[i + 1], onion[i + 2]) * 2.55); grey[i] = grey[i + 1] = grey[i + 2] = v; grey[i + 3] = 255; }
  // tracked paths: per (kind, order of that kind)
  const series = new Map<string, { kind: number; order: number; xy: [number, number][] }>();
  for (let t = 0; t < n; t++) {
    const seen = new Map<number, number>();
    for (const p of ticks[t].points) {
      const k = seen.get(p.kind) ?? 0; seen.set(p.kind, k + 1);
      const key = `${p.kind}.${k}`;
      if (!series.has(key)) series.set(key, { kind: p.kind, order: k, xy: Array.from({ length: n }, () => [NaN, NaN] as [number, number]) });
      series.get(key)!.xy[t] = [p.x, p.y];
    }
  }
  const S = 4;
  const oc = document.createElement('canvas');
  oc.width = bw * S; oc.height = bh * S;
  const og = oc.getContext('2d')!;
  og.imageSmoothingEnabled = false;
  const tmp = document.createElement('canvas'); tmp.width = bw; tmp.height = bh;
  tmp.getContext('2d')!.putImageData(new ImageData(onion, bw, bh), 0, 0);
  og.drawImage(tmp, 0, 0, bw * S, bh * S);
  const paths: PrinciplesResult['paths'] = [];
  for (const s of series.values()) {
    const pts = s.xy.filter((p) => !Number.isNaN(p[0]));
    if (pts.length < 2) continue;
    og.strokeStyle = PATH_COLOURS[s.kind] ?? '#ffffff'; og.lineWidth = 1; og.globalAlpha = 0.9;
    og.beginPath();
    pts.forEach((p, k) => { const X = (p[0] - cx0 + 0.5) * S, Y = (p[1] - cy0 + 0.5) * S; if (k) og.lineTo(X, Y); else og.moveTo(X, Y); });
    og.stroke();
    const [ax, ay] = pts[0], [bx, by] = pts[pts.length - 1];
    og.globalAlpha = 0.4; og.setLineDash([2, 2]);
    og.beginPath(); og.moveTo((ax - cx0 + 0.5) * S, (ay - cy0 + 0.5) * S); og.lineTo((bx - cx0 + 0.5) * S, (by - cy0 + 0.5) * S); og.stroke();
    og.setLineDash([]); og.globalAlpha = 1;
    const len = Math.hypot(bx - ax, by - ay);
    let lift = 0;
    for (const [x, y] of pts) lift = Math.max(lift, len > 1e-6 ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / len : Math.hypot(x - ax, y - ay));
    paths.push({ kind: s.kind, order: s.order, chord: +len.toFixed(2), lift: +lift.toFixed(2) });
  }
  const gc = document.createElement('canvas'); gc.width = bw; gc.height = bh;
  gc.getContext('2d')!.putImageData(new ImageData(grey, bw, bh), 0, 0);
  // the timing table: per part, displacement along the axis from tick 0
  const parts: { name: string; v: number[] }[] = [];
  parts.push({ name: 'centre', v: ticks.map((t) => A(t.centre[0], t.centre[1])) });
  parts.push({ name: 'lead edge', v: ticks.map((t) => t.lead) });
  parts.push({ name: 'trail edge', v: ticks.map((t) => t.trail) });
  for (const s of series.values()) if (s.kind !== 0) parts.push({ name: `${KIND_NAME[s.kind] ?? s.kind}${s.order ? ' ' + (s.order + 1) : ''}`, v: s.xy.map(([x, y]) => A(x, y)) });
  const timing: PrinciplesResult['timing'] = [];
  let bodyStart = -1;
  for (const p of parts) {
    const v0 = p.v.find((x) => Number.isFinite(x)) ?? 0;
    const d = p.v.map((x) => (Number.isFinite(x) ? x - v0 : 0));
    const r = d.map((x) => Math.round(x));
    let start = -1, stop = -1;
    for (let t = 1; t < n; t++) if (r[t] !== r[t - 1]) { if (start < 0) start = t; stop = t; }
    const end = d[n - 1];
    let peak = 0, peakAt = 0;
    for (let t = 0; t < n; t++) if (Math.abs(d[t]) > Math.abs(peak)) { peak = d[t]; peakAt = t; }
    const dir = Math.sign(end) || Math.sign(peak) || 1;
    let ant = 0, antPx = 0;
    for (let t = Math.max(0, start); t >= 0 && t < n; t++) { if (d[t] * dir < -0.5) { ant++; antPx = Math.max(antPx, -d[t] * dir); } else if (d[t] * dir > 0.5) break; }
    let over = 0;
    for (let t = 0; t < n; t++) over = Math.max(over, (d[t] - end) * dir);
    const passes = d.some((x, t) => t > peakAt && x * dir < -0.5);
    if (p.name === 'centre') bodyStart = start;
    timing.push({ part: p.name, start, stop, peak: +peak.toFixed(2), peakAt, anticipation: ant, anticipationPx: +antPx.toFixed(2), overshootPx: +over.toFixed(2), passesRest: passes, startDelay: start >= 0 && bodyStart >= 0 ? start - bodyStart : NaN });
  }
  // every limb pair and every neighbour (MOTION.md 7.6)
  const pairs: PrinciplesResult['pairs'] = [];
  const ok2 = (p: [number, number]) => Number.isFinite(p[0]) && Number.isFinite(p[1]);
  /** a, b: the two series as matched (limbs: against the body); wa, wb: the same in room px (limbs
   *  only), so a foot planted on the ground (it does not move in the room) is known as planted. */
  const pairOf = (name: string, kind: 'limb' | 'neighbour', a: [number, number][], b: [number, number][], rest: boolean, wa?: [number, number][], wb?: [number, number][]) => {
    let run = 0, best = 0, same = 0, minDiff = Infinity, both = 0, runStart = -1;
    let movingA = false, movingB = false, firstA = -1, firstB = -1;
    // round 3 (R16, Y3): planted (0.25 px or less in the room this tick) and the lift and plant
    // ticks of each limb, so two planted feet (both move against the body exactly as the body
    // moves) are not a match, and a pair whose lifts or plants come 2 ticks or more apart (the
    // player's diagonal pairs, PAIR_LAG) is not a twin even where its steps match
    const planted = (w: [number, number][] | undefined, t: number) => !!w && ok2(w[t]) && ok2(w[t - 1]) && Math.hypot(w[t][0] - w[t - 1][0], w[t][1] - w[t - 1][1]) <= 0.25;
    const evA: number[] = [], evB: number[] = [];
    if (wa && wb) for (let t = 2; t < n; t++) {
      if (planted(wa, t) !== planted(wa, t - 1)) evA.push(t);
      if (planted(wb, t) !== planted(wb, t - 1)) evB.push(t);
    }
    const lastAt = (ev: number[], t: number) => { let r = -1; for (const x of ev) if (x <= t) r = x; return r; };
    // the run's phase: each limb's last lift or plant at or before the run's end; 2 ticks or more apart = lagged
    const lagged = (_s: number, e: number) => { const la = lastAt(evA, e), lb = lastAt(evB, e); return la >= 0 && lb >= 0 && Math.abs(la - lb) >= 2; };
    const close = (t: number) => { if (run > 0 && !(wa && wb && lagged(runStart, t - 1))) best = Math.max(best, run); run = 0; };
    // mirrored poses (R14 11: two limbs never hold mirror images on one tick): limbs only, on whole
    // drawn pixels, about the body's centre line (the sim's x)
    let mirror = 0, mirrorRun = 0, mrun = 0;
    for (let t = 1; t < n; t++) {
      const [a0, a1, b0, b1] = [a[t - 1], a[t], b[t - 1], b[t]];
      if (![a0, a1, b0, b1].every(ok2)) { close(t); mrun = 0; continue; }
      both++;
      const da = [a1[0] - a0[0], a1[1] - a0[1]], db = [b1[0] - b0[0], b1[1] - b0[1]];
      const ma = Math.hypot(da[0], da[1]) > 0.25, mb = Math.hypot(db[0], db[1]) > 0.25;
      const bothPlanted = planted(wa, t) && planted(wb, t);
      const match = (ma || mb) && !bothPlanted && Math.abs(da[0] - db[0]) <= 0.5 && Math.abs(da[1] - db[1]) <= 0.5;
      if (match) { if (run === 0) runStart = t; run++; } else close(t);
      if (ma && !movingA && mb && !movingB) same++;
      if (ma && firstA < 0) firstA = t;
      if (mb && firstB < 0) firstB = t;
      movingA = ma; movingB = mb;
      if (rest && !ma && !mb) {
        const c = ticks[t].centre, cx = c[0] - ticks[t].pos[0];
        minDiff = Math.min(minDiff, Math.abs(a1[1] - b1[1]) + Math.abs(Math.abs(a1[0] - cx) - Math.abs(b1[0] - cx)));
      }
      if (rest && wa && wb && ok2(wa[t]) && ok2(wb[t])) {
        const cx = ticks[t].pos[0];
        const isMirror = Math.round(wa[t][1]) === Math.round(wb[t][1]) && Math.round(wa[t][0] - cx) === -Math.round(wb[t][0] - cx) && Math.round(wa[t][0]) !== Math.round(wb[t][0]);
        if (isMirror) { mirror++; mrun++; mirrorRun = Math.max(mirrorRun, mrun); } else mrun = 0;
      }
    }
    close(n);
    pairs.push({ pair: name, kind, longestRun: best, sameStarts: same, minRestDiff: rest && Number.isFinite(minDiff) ? +minDiff.toFixed(2) : -1, ticks: both, firstA, firstB,
      mirrorTicks: rest ? mirror : -1, mirrorRun: rest ? mirrorRun : -1 });
  };
  for (const k of [3, 4, 6, 1, 2]) {
    const ss = [...series.values()].filter((x) => x.kind === k);
    for (let i = 0; i < ss.length; i++) for (let j = i + 1; j < ss.length; j++) {
      // limbs against the body: each point less the sim's position, so the body's own travel is not a match
      const rel = (xy: [number, number][]) => xy.map(([x, y], t) => [x - ticks[t].pos[0], y - ticks[t].pos[1]] as [number, number]);
      pairOf(`${KIND_NAME[k]} ${ss[i].order + 1} / ${KIND_NAME[k]} ${ss[j].order + 1}`, 'limb', rel(ss[i].xy), rel(ss[j].xy), true, ss[i].xy, ss[j].xy);
    }
  }
  neigh.forEach((j, k) => pairOf(`#${id} / #${j} (same species, within 40 px at tick 0)`, 'neighbour', selfXY, neighXY[k], false));
  // contrast per part (MOTION.md 7.3): L* of the body pixels near each part against the backdrop
  const Lof = (f: Uint8Array, i: number) => lstar(f[i * 4], f[i * 4 + 1], f[i * 4 + 2]);
  const partList: { name: string; pt: (t: number) => [number, number] | null; act?: boolean; all?: boolean }[] = [];
  partList.push({ name: 'body', pt: () => null, all: true });
  partList.push({ name: 'act', pt: () => null, act: true });
  for (const sr of series.values()) partList.push({ name: `${KIND_NAME[sr.kind] ?? sr.kind}${sr.order ? ' ' + (sr.order + 1) : ''}`, pt: (t) => (Number.isFinite(sr.xy[t][0]) ? sr.xy[t] : null) });
  const contrastTicks: number[][] = partList.map(() => new Array<number>(n).fill(NaN));
  const ring: number[] = [];
  for (let t = 0; t < n; t++) {
    const f = frames[t], b = bodies[t], bx = ticks[t].box;
    if (!Number.isFinite(bx[0])) continue;
    ring.length = 0;
    for (let y = Math.max(0, bx[1] - 4); y <= Math.min(H - 1, bx[3] + 4); y++) for (let x = Math.max(0, bx[0] - 4); x <= Math.min(W - 1, bx[2] + 4); x++) {
      const i = y * W + x;
      if (!b[i] && !masks[t][i]) ring.push(Lof(f, i));
    }
    ring.sort((p, q) => p - q);
    const back = ring.length ? ring[ring.length >> 1] : 0;
    ticks[t].backL = +back.toFixed(1);
    const act0 = ticks[t].points.find((p) => p.kind === 7), act1 = ticks[t].points.find((p) => p.kind === 8);
    partList.forEach((pp, k) => {
      let best = 0, any = false;
      const c = pp.all || pp.act ? null : pp.pt(t);
      if (!pp.all && !pp.act && !c) return;
      if (pp.act && !(act0 && act1)) return;
      for (let y = bx[1]; y <= bx[3]; y++) for (let x = bx[0]; x <= bx[2]; x++) {
        const i = y * W + x;
        if (!b[i]) continue;
        if (c && (Math.abs(x - c[0]) > 2.5 || Math.abs(y - c[1]) > 2.5)) continue;
        if (pp.act && (x < Math.min(act0!.x, act1!.x) - 1 || x > Math.max(act0!.x, act1!.x) + 1 || y < Math.min(act0!.y, act1!.y) - 1 || y > Math.max(act0!.y, act1!.y) + 1)) continue;
        any = true;
        best = Math.max(best, Math.abs(Lof(f, i) - back));
      }
      if (any) contrastTicks[k][t] = +best.toFixed(1);
    });
  }
  const contrast = partList.map((pp) => pp.name);
  // kept for principlesPoses (the key-pose row), until the next sheet
  lastSheet = { frames, bodies, ticks, crop: [cx0, cy0, bw, bh] };
  return {
    id, room: roomIdOf(env.view.room), axis, sign, ticks, paths, timing, pairs, contrast, contrastTicks, crop: [cx0, cy0, bw, bh],
    onion: oc.toDataURL('image/png'), onionGrey: gc.toDataURL('image/png'),
    spacing: spacingChart(parts, n, axis, sign), volume: volumeChart(ticks),
  };
}

/** The frames of the last principles sheet (one at a time; the next sheet replaces them). */
let lastSheet: { frames: Uint8Array[]; bodies: Uint8Array[]; ticks: PrinciplesTick[]; crop: [number, number, number, number] } | null = null;

export interface PoseStill { tick: number; label: string; url: string; box: [number, number, number, number]; outlineDiff: number; area: number }
/** Round 2 polish (MOTION.md 7.5): 1x greyscale stills of the last principles sheet at the given
 *  ticks (clamped into the sheet), each cropped to the sheet's crop, with its silhouette's
 *  difference from the rest tick's in px (the two body masks laid over each other at their tracked
 *  centres, pixels in one and not the other) and its body box. `clear` frees the frames. */
export function principlesPoses(o: { ticks: number[]; labels?: string[]; rest: number; clear?: boolean }): { rest: PoseStill; poses: PoseStill[] } | null {
  const L = lastSheet;
  if (!L) return null;
  const n = L.frames.length, [cx0, cy0, bw, bh] = L.crop;
  const clampT = (t: number) => Math.max(0, Math.min(n - 1, Math.round(t)));
  const still = (t0: number, label: string, rest: number): PoseStill => {
    const t = clampT(t0), f = L.frames[t], b = L.bodies[t];
    const rgba = new Uint8Array(bw * bh * 4);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      const s = ((cy0 + y) * W + cx0 + x) * 4, d = (y * bw + x) * 4;
      const v = Math.round(lstar(f[s], f[s + 1], f[s + 2]) * 2.55);
      rgba[d] = rgba[d + 1] = rgba[d + 2] = v; rgba[d + 3] = 255;
    }
    // silhouette difference from the rest tick, aligned at the tracked centres
    const r = clampT(rest), br = L.bodies[r];
    const ca = L.ticks[t].centre, cr = L.ticks[r].centre;
    const ox = Math.round(ca[0] - cr[0]), oy = Math.round(ca[1] - cr[1]);
    let diff = 0, area = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const inA = b[i] === 1;
      const xr = x - ox, yr = y - oy;
      const inR = xr >= 0 && yr >= 0 && xr < W && yr < H && br[yr * W + xr] === 1;
      if (inA) area++;
      if (inA !== inR) diff++;
    }
    const bx = L.ticks[t].box;
    return { tick: t, label, url: toPNG(rgba, bw, bh, 1), box: [bx[0], bx[1], bx[2], bx[3]], outlineDiff: diff, area };
  };
  const rest = still(o.rest, 'rest', o.rest);
  const poses = o.ticks.map((t, k) => still(t, o.labels?.[k] ?? `t${t}`, o.rest));
  if (o.clear) lastSheet = null;
  return { rest, poses };
}

const CHART_COLOURS = ['#ffffff', '#ffb44a', '#8cdbe4', '#66dc78', '#ff7ab0', '#ccd3b8', '#ffe08a', '#ff3f6c', '#b9f79a', '#30808c'];

function chartFrame(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = '#04060a'; g.fillRect(0, 0, w, h);
  g.font = '10px monospace'; g.textBaseline = 'top';
  return [c, g];
}

function plot(g: CanvasRenderingContext2D, v: number[], x0: number, y0: number, w: number, h: number, lo: number, hi: number, colour: string, width = 1): void {
  const n = v.length, k = hi > lo ? h / (hi - lo) : 1;
  g.strokeStyle = colour; g.lineWidth = width;
  g.beginPath();
  let on = false;
  for (let t = 0; t < n; t++) {
    if (!Number.isFinite(v[t])) { on = false; continue; }
    const X = x0 + (n > 1 ? (t / (n - 1)) * w : 0), Y = y0 + h - (v[t] - lo) * k;
    if (on) g.lineTo(X, Y); else g.moveTo(X, Y);
    on = true;
  }
  g.stroke();
}

/** Displacement along the axis from tick 0 (top) and per-tick spacing (bottom), per part. */
function spacingChart(parts: { name: string; v: number[] }[], n: number, axis: string, sign: number): string {
  const w = Math.max(480, n * 4 + 140), h = 360, L = 40, R = 110, pw = w - L - R;
  const [c, g] = chartFrame(w, h);
  const disp = parts.map((p) => { const v0 = p.v.find((x) => Number.isFinite(x)) ?? 0; return p.v.map((x) => x - v0); });
  const sp = parts.map((p) => p.v.map((x, t) => (t ? x - p.v[t - 1] : 0)));
  const range = (vs: number[][]) => { let lo = 0, hi = 0; for (const v of vs) for (const x of v) if (Number.isFinite(x)) { lo = Math.min(lo, x); hi = Math.max(hi, x); } if (hi - lo < 2) { hi += 1; lo -= 1; } return [lo, hi]; };
  const [d0, d1] = range(disp), [s0, s1] = range(sp);
  const panels: [number, number, number, number, number[][], string][] = [[14, 180, d0, d1, disp, `displacement along ${sign < 0 ? '-' : '+'}${axis} (px)`], [214, 130, s0, s1, sp, 'spacing per tick (px)']];
  for (const [y0, ph, lo, hi, vs, title] of panels) {
    g.strokeStyle = '#3d5254'; g.lineWidth = 1; g.strokeRect(L + 0.5, y0 + 0.5, pw, ph);
    const zy = y0 + ph - (0 - lo) * (ph / (hi - lo));
    g.beginPath(); g.moveTo(L, zy + 0.5); g.lineTo(L + pw, zy + 0.5); g.stroke();
    for (let t = 0; t < n; t += 10) { const X = L + (t / Math.max(1, n - 1)) * pw; g.fillStyle = '#3d5254'; g.fillRect(Math.round(X), y0 + ph, 1, 3); }
    g.fillStyle = '#ccd3b8'; g.fillText(title, L, y0 - 12); g.fillText(hi.toFixed(1), 2, y0); g.fillText(lo.toFixed(1), 2, y0 + ph - 10);
    vs.forEach((v, k) => plot(g, v, L, y0, pw, ph, lo, hi, CHART_COLOURS[k % CHART_COLOURS.length], k === 0 ? 2 : 1));
  }
  parts.forEach((p, k) => { g.fillStyle = CHART_COLOURS[k % CHART_COLOURS.length]; g.fillText(p.name, L + pw + 8, 14 + k * 12); });
  g.fillStyle = '#ccd3b8'; g.fillText(`ticks 0-${n - 1}, a mark every 10`, L, h - 12);
  return c.toDataURL('image/png');
}

/** Drawn area (flesh, iron, all; the 15 % band round the first tick's), box w and h, changed pixels. */
function volumeChart(ticks: PrinciplesTick[]): string {
  const n = ticks.length, w = Math.max(480, n * 4 + 140), h = 360, L = 40, R = 110, pw = w - L - R;
  const [c, g] = chartFrame(w, h);
  const area = ticks.map((t) => t.area), flesh = ticks.map((t) => (t.flesh >= 0 ? t.flesh : NaN)), iron = ticks.map((t) => (t.iron >= 0 ? t.iron : NaN));
  const bw = ticks.map((t) => t.box[2] - t.box[0] + 1), bh = ticks.map((t) => t.box[3] - t.box[1] + 1);
  const ch = ticks.map((t) => t.changed), chA = ticks.map((t) => t.changedAct);
  const a0 = area.find((x) => x > 0) ?? 1;
  const hiA = Math.max(...area.filter(Number.isFinite), a0 * 1.2, 1);
  // area panel
  g.strokeStyle = '#3d5254'; g.strokeRect(L + 0.5, 14.5, pw, 150);
  const yOf = (v: number) => 14 + 150 - (v / hiA) * 150;
  g.fillStyle = 'rgba(102,220,120,0.15)'; g.fillRect(L, yOf(a0 * 1.15), pw, yOf(a0 * 0.85) - yOf(a0 * 1.15));
  plot(g, area, L, 14, pw, 150, 0, hiA, '#ffffff', 2);
  plot(g, flesh, L, 14, pw, 150, 0, hiA, '#ffb44a');
  plot(g, iron, L, 14, pw, 150, 0, hiA, '#8cdbe4');
  g.fillStyle = '#ccd3b8'; g.fillText('drawn area px (band: tick 0 +/- 15 %)', L, 2); g.fillText(String(Math.round(hiA)), 2, 14);
  // box panel
  const hiB = Math.max(...bw.filter(Number.isFinite), ...bh.filter(Number.isFinite), 4);
  g.strokeStyle = '#3d5254'; g.strokeRect(L + 0.5, 190.5, pw, 70);
  plot(g, bw, L, 190, pw, 70, 0, hiB, '#66dc78'); plot(g, bh, L, 190, pw, 70, 0, hiB, '#ff7ab0');
  g.fillStyle = '#ccd3b8'; g.fillText('box w (green) h (pink) px', L, 178); g.fillText(String(hiB), 2, 190);
  // changed pixels
  const hiC = Math.max(4, ...ch);
  g.strokeStyle = '#3d5254'; g.strokeRect(L + 0.5, 284.5, pw, 60);
  for (let t = 0; t < n; t++) {
    const X = L + (t / Math.max(1, n - 1)) * pw;
    g.fillStyle = '#3d5254'; g.fillRect(Math.round(X), 284 + 60 - Math.round((ch[t] / hiC) * 60), 2, Math.round((ch[t] / hiC) * 60));
    g.fillStyle = '#ffe08a'; g.fillRect(Math.round(X), 284 + 60 - Math.round((chA[t] / hiC) * 60), 2, Math.round((chA[t] / hiC) * 60));
  }
  g.fillStyle = '#ccd3b8'; g.fillText('changed px per tick (yellow: inside the acting part)', L, 272); g.fillText(String(hiC), 2, 284);
  [['all', '#ffffff'], ['flesh', '#ffb44a'], ['iron', '#8cdbe4']].forEach(([t, col], k) => { g.fillStyle = col; g.fillText(t, L + pw + 8, 14 + k * 12); });
  return c.toDataURL('image/png');
}
