// In-page capture (ENGINE.md 6.1): snapshot, contact sheet, flicker, bench and the capture meta.
// Owner: debug and capture (assignment 12). Browser only; loaded inside the debug chunk.
//
// Every picture is read back in the task that drew it: game.render() then pipeline.read(), so
// nothing needs preserveDrawingBuffer. PNGs are made with a 2D canvas (toDataURL), scaled by
// nearest neighbour. Buffers are made once per call, never per frame of the game.
import {
  GEOM, H, LAYER, LINE_ABOVE, LINE_NONE, MAP_COLS, SPECIES, TILE, W, FX_EVERY,
  type BenchResult, type CaptureMeta, type FlickerResult, type Game, type RoomId, type SheetOpts,
} from '../contracts';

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

/** Under water (1) or not, from the visible room's line rows. One surface per column (ENGINE.md 0.7). */
export function waterMask(game: Game, out: Uint8Array, above = 0): void {
  const env = game.sim.env;
  const line = env.water.room(env.view.room).lineY;
  out.fill(0);
  for (let x = 0; x < W; x++) {
    const ly = line[x];
    if (ly === LINE_NONE) continue;
    const y0 = ly === LINE_ABOVE ? 0 : Math.max(0, ly - above);
    for (let y = y0; y < H; y++) out[y * W + x] = 1;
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
  const scratch = new Uint8Array(N * 4), dyn = new Uint8Array(N);
  dynMask(game, scratch, dyn);
  for (let i = 0; i < N; i++) if (dyn[i]) body[i] = 1;
  game.render();
  return {
    room: roomIdOf(r), biome: def.biome, seed, tick: env.tick, tideT: env.clock.tide.t, hash: game.sim.hash(),
    lineY, waterMask: maskPNG(water), bodyMask: maskPNG(body), carmineMax: carmineBudget(game),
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
export function sheet(game: Game, o: SheetOpts, step: (n: number) => void): string {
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
  game.frozen = false;
  const intervals: number[] = [];
  const cpu = { tick: [] as number[], animate: [] as number[], draw: [] as number[], upload: [] as number[], render: [] as number[] };
  const t0 = performance.now();
  await new Promise<void>((resolve) => {
    let last = -1, count = 0, nextSample = performance.now() + 1100;
    const onFrame = (now: number) => {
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
  return {
    frames: n, room: st.room, tier: st.tier, renderer: rendererName(game.shell.canvas),
    frameMs: { median: median(intervals), p95: pct(intervals, 0.95), max: intervals.length ? Math.max(...intervals) : 0 },
    cpuMs: { tick: mean(cpu.tick), animate: mean(cpu.animate), draw: mean(cpu.draw), upload: mean(cpu.upload), render: mean(cpu.render) },
    gpuMs: timed ?? (sync.length ? { frameSync: median(sync) } : null),
    counts: st.counts,
    // round 2 (PF3, R13): copied as they stand; Game.stats() measures them (the game core builder)
    state, tide: st.tide, series: st.frames, heap: st.heap, cut: st.cut, boot: st.boot, skip: st.skip,
    syncMs: { median: median(sync), p95: pct(sync, 0.95) },
    seconds,
  };
}

/** Tile under a world pixel, for the overlay and the API. */
export const tileOf = (w: number) => Math.floor(w / TILE);
