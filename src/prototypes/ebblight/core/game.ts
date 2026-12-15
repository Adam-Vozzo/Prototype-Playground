// The browser composition root (ENGINE.md 1, 3.2, 3.4, 4.4): sim, bakers, pipeline and shell;
// the view, the bake queue, the room cut, the tier governor and stats. Browser only.
//
// Boot (PF8, RR1). createGame makes the sim and returns; everything else runs in `ready`, behind
// the status line: the pipeline is made after the first status line has painted, the start room
// and its neighbours are baked in slices of 40 ms or less (the page stays responsive), then the
// shaders are finished and warmed (`Pipeline.warm`), the first real frame is drawn and forced
// with a read, and only then is the status line cleared and the loop started. Anything thrown on
// the way is a message on the shell's panel, never a frozen status line.
//
// Bake queue. The bakes themselves are the sim's (`Sim.bakery`, core/bakery.ts: the same CPU code
// in Node and in the browser); this file only decides when their steps run and uploads the result.
// Once play has started (RULINGS R13) background work takes at most 4 ms of a frame: at most one
// texture job (a hold, or a patch of a held room whose bake changed), then generator steps of the
// bakery, started only while the time left covers the running estimate of a step. Order: the
// visible room, the rooms through its exits (the one beyond the exit nearest the player first),
// then the rest by map distance. Finished rooms still take steps when the ecology seeds a colony
// there (core/bakery.ts); a held room changed that way is patched.
// Texture sets. The pipeline keeps five; the game holds the visible room and its neighbours.
// The game mirrors the pipeline's eviction rule: holding a sixth room evicts the set held or
// shown least recently, never the visible one. After a cut the game re-shows the wanted rooms
// (no upload) so they are the most recent and only rooms no longer wanted are evicted.
// The cut. Sim step 7 moves the view; right after that tick the game finishes the room's bake
// if it is not ready (the frame waits; the sim cannot tell), shows it, has the sim attach its
// light maps (`Sim.attachView`: R13, the sim never ticks a room whose bake is not attached) and
// settles the cosmetic step 20 times. Nothing is uploaded on the cut frame or the two after it
// (R13), unless the room was never held (a debug jump, or a cut faster than the background):
// then the cut waits and uploads, and `Stats.cut` says so.
// Rest. While the player is curled the loop runs exactly REST_TICKS ticks a frame (RULINGS R4).
// Death (PF7). The sim spreads the skip to the next low slack over the 2 s hold (`Sim.skipLeft`);
// the loop runs one tick a frame while it lasts and the picture and the cosmetic step hold on
// the body. The view change at the wake is cut here like any other.
// Bites. A 'bite' event on a site has the baker stamp the grazed disc into that room's `mark`
// layer; the visible room is patched by the next render, any other held room by a background slice.
// Failure (RR1, rounds/round-2-interfaces.md 8). A lost GPU context stops the loop and shows the
// shell's recoverable panel; a restore within 5 s gives play back, otherwise the panel is final.
// A bake step or solve that throws stops the loop and fails with FAIL.BAKE, once.
// Restart (Shell.onRestart) resets with the same seed; Pause is the shell's (the sim never reads
// Input.pause).
import {
  DIRTY, FAIL, FX_EVERY, MAP_COLS, MAX_DRAWN, MAX_LIGHT_GROUPS, MAX_SITES, ROOM_COUNT, TILE, TILE_ID, W, H, COLS, ROWS, WHO,
  type ContextState, type DebugView, type DrawEnv, type FrameInputs, type Game, type Input,
  type LightSwitches, type RoomBake, type Series, type Shell, type Stats, type Tier, type WorldSource,
} from '../contracts';
import { createParticles } from '../fx/particles';
import { createStrings } from '../fx/strings';
import { createDynLayer, createLampList, createMotionTrace } from '../gfx/dynlayer';
import { createPipeline, type PipelineExt } from '../gfx/pipeline';
import { startLoop, type Loop } from './loop';
import { createSim, roomIdOf, type WorldSim } from './sim';

export interface GameOpts {
  seed: number;
  signal: AbortSignal;
  capture: boolean;              // start frozen: a script owns every tick (?capture=1)
  reducedMotion: boolean;
  tier?: Tier;
}

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

const MAX_SETS = 5;
const BG_MS = 4;                         // R13: background work per frame once play has started
const BG_PLAN_MS = BG_MS - 1;                 // background steps are planned to end by this, a 1 ms margin under BG_MS
const STEP_EST_MS = 1;                   // first guess of a bake step's cost, before one is measured
const BOOT_SLICE_MS = 40;                // boot bakes run in slices under the 50 ms long-task line
const CUT_QUIET = 3;                     // R13: no uploads on the cut frame and the two after it
const LOST_WAIT_MS = 5000;               // interfaces 8: no 'restored' within 5 s is final
const LONG_TASK_WINDOW_MS = 5000;        // Stats.boot.longestTaskMs: tasks in the first 5 s of play
const GOV_FRAMES = 120, GOV_LIMIT_MS = 18.5;
const SETTLE_STEPS = 20;
const REST_TICKS = 6;                    // ticks a frame while curled (RULINGS R4)
const SERIES_N = 1200;                   // Stats.frames: the last 1,200 frames

const NULL_PIPELINE: PipelineExt = {
  tier: 'C', setTier() {}, hold() {}, holdStep: () => true, show() {}, patch() {}, frame() {}, read() {}, passTimes: () => null, dispose() {},
  onContext: null, warm: () => Promise.resolve(), uploadBytes: 0, roomUploadBytes: 0, uploadMs: 0, isHeld: () => false,
};

const NO_SERIES: Series = { n: 0, median: 0, p95: 0, p99: 0, max: 0, over3x: 0 };

/** A bake step or light solve threw (RR1): FAIL.BAKE, not FAIL.BOOT. */
class BakeError extends Error {
  readonly inner: unknown;
  constructor(inner: unknown) {
    super(inner instanceof Error ? inner.message : String(inner));
    this.name = 'BakeError';
    this.inner = inner;
  }
}

/** A ring of the last SERIES_N per-frame figures and its summary. */
function createRing() {
  const buf = new Float64Array(SERIES_N);
  let n = 0, pos = 0;
  return {
    push(v: number) { buf[pos] = v; pos = (pos + 1) % SERIES_N; if (n < SERIES_N) n++; },
    clear() { n = 0; pos = 0; },
    series(): Series {
      if (n === 0) return { ...NO_SERIES };
      const s = buf.slice(0, n).sort();
      const q = (p: number) => s[Math.min(n - 1, Math.floor(n * p))];
      const median = q(0.5);
      let over = 0;
      for (let i = 0; i < n; i++) if (s[i] > 3 * median) over++;
      return { n, median, p95: q(0.95), p99: q(0.99), max: s[n - 1], over3x: over };
    },
  };
}

/** Yield to the browser without the 4 ms clamp or the hidden-tab throttle of setTimeout. */
const yieldTask = () => new Promise<void>((res) => {
  const ch = new MessageChannel();
  ch.port1.onmessage = () => { ch.port1.close(); res(); };
  ch.port2.postMessage(0);
});

export function createGame(shell: Shell, src: WorldSource, opts: GameOpts): Game {
  const mountAt = performance.now();
  let sim: WorldSim = createSim(src, opts.seed);

  // PF8: the pipeline is made in `ready`, after the first status line has painted
  let pipeline: PipelineExt = NULL_PIPELINE;
  let failed = false;                    // no pipeline could be made: the shell shows why
  let stopped = false;                   // RR1: the game failed for good (shell.fail was called)
  let pictureLost = false;               // RR1: the GPU context is gone for now
  let lostTimer: ReturnType<typeof setTimeout> | undefined;

  const layer = createDynLayer();
  const lamps = createLampList();
  const motion = createMotionTrace();           // round 2 (R14): rig points for the principles sheets; off in play
  const strings = createStrings();
  const particles = createParticles();
  const drawEnv: Mutable<DrawEnv> = { sim: sim.env, layer, lamps, reducedMotion: opts.reducedMotion, motion };
  const input: Input = {
    moveX: 0, moveY: 0, sneak: false, jump: false, jumpPressed: false, eat: false, eatPressed: false,
    glowUp: false, glowUpPressed: false, glowDown: false, glowDownPressed: false, pause: false,
  };

  /* ---------- rooms: neighbours, exits, bake jobs, texture sets ---------- */
  let neighbours: number[][] = [];
  let exitsOf: { to: number; x: number; y: number }[][] = [];
  const buildTopology = () => {
    neighbours = Array.from({ length: ROOM_COUNT }, () => []);
    exitsOf = Array.from({ length: ROOM_COUNT }, () => []);
    const idx = (id: string) => Number(id[2]) * MAP_COLS + Number(id[1]);
    for (const l of sim.env.world.def.links) {
      const a = idx(l.a), b = idx(l.b);
      const col = a % MAP_COLS, row = Math.floor(a / MAP_COLS);
      const mid = ((l.from + l.to + 1) / 2) * TILE;
      const x = l.side === 'E' ? (col + 1) * W : col * W + mid;
      const y = l.side === 'E' ? row * H + mid : (row + 1) * H;
      if (!neighbours[a].includes(b)) neighbours[a].push(b);
      if (!neighbours[b].includes(a)) neighbours[b].push(a);
      exitsOf[a].push({ to: b, x, y });
      exitsOf[b].push({ to: a, x, y });
    }
  };
  buildTopology();

  // The bakes are the sim's own (Sim.bakery): a reset makes a new sim and so a new bakery.
  const bakeOf = (r: number): RoomBake | null => sim.bakery.bakeOf(r);

  /** RR1, debug: `Game.fault('bake')` makes the next bake step throw, as a painter with a bug would. */
  let faultBake = false;
  let loseExt: WEBGL_lose_context | null = null;   // kept from before the loss: a lost context hands out no extensions

  /** Running estimate of one bake step (ms): a decaying maximum, so the 4 ms budget is kept. */
  let stepEst = STEP_EST_MS;
  /** Advance room r's bake by one generator step; true when nothing is left to do for it.
   *  A throw comes out as a BakeError. */
  const stepJob = (r: number): boolean => {
    const t0 = performance.now();
    let done: boolean;
    try {
      if (faultBake) { faultBake = false; throw new Error('debug fault: the bake was told to fail'); }
      done = sim.bakery.step(r);
    } catch (err) {
      throw err instanceof BakeError ? err : new BakeError(err);
    }
    if (!done) {
      const d = performance.now() - t0;
      // a slow-falling worst case, not a mean: one heavy step in a run of light ones must not find
      // the estimate low and overrun the 4 ms (integration, R13)
      stepEst = Math.max(d, stepEst * 0.98, 0.05);
    }
    return done;
  };
  const ensure = (r: number) => { while (!stepJob(r)) { /* the cut waits for the bake */ } };

  // Mirror of the pipeline's texture sets: rooms in order of use, most recent last.
  const lru: number[] = [];
  const heldBake: (RoomBake | null)[] = new Array(ROOM_COUNT).fill(null);
  let shown = -1;
  const touch = (r: number) => { const i = lru.indexOf(r); if (i >= 0) lru.splice(i, 1); lru.push(r); };
  const holdRoom = (r: number) => {
    const b = bakeOf(r);
    if (!b) return;
    if (!lru.includes(r) && lru.length >= MAX_SETS) {
      const vi = lru.findIndex((x) => x !== shown);
      heldBake[lru[vi]] = null;
      lru.splice(vi, 1);
    }
    touch(r);
    heldBake[r] = b;
    pipeline.hold(b);
  };
  /** Round 3 (PF7, ENGINE.md 3.2): the background's hold, one part of the set a frame. The eviction
   *  mirror runs on the first part, as the pipeline claims the set then; the room counts as held
   *  (heldBake) once the last part is up. */
  const holdRoomStep = (r: number) => {
    const b = bakeOf(r);
    if (!b) return;
    if (!lru.includes(r) && lru.length >= MAX_SETS) {
      const vi = lru.findIndex((x) => x !== shown);
      heldBake[lru[vi]] = null;
      lru.splice(vi, 1);
    }
    touch(r);
    if (pipeline.holdStep(b)) heldBake[r] = b;
    else if (heldBake[r] !== b) heldBake[r] = null;
  };
  /** The room has a texture set holding its present bake (its layers may still want a patch). */
  const isHeld = (r: number) => heldBake[r] !== null && heldBake[r] === bakeOf(r);
  const PATCH_BITS = DIRTY.ALBEDO | DIRTY.GEOM | DIRTY.LIGHT | DIRTY.MARK | DIRTY.FOOD;

  /** Rooms in bake priority order from the view: visible, neighbours by the player's distance
   *  to their exit, then the rest by map distance. */
  const order = new Int8Array(ROOM_COUNT);
  const priority = () => {
    const v = sim.env.view.room, p = sim.env.player;
    const score = new Float64Array(ROOM_COUNT);
    for (let r = 0; r < ROOM_COUNT; r++) {
      const dc = Math.abs((r % MAP_COLS) - (v % MAP_COLS)), dr = Math.abs(Math.floor(r / MAP_COLS) - Math.floor(v / MAP_COLS));
      score[r] = 1e6 * (dc + dr) + r;
    }
    score[v] = -1;
    for (const e of exitsOf[v]) {
      const d = Math.hypot(e.x - p.wx, e.y - p.wy);
      score[e.to] = Math.min(score[e.to], d);
    }
    const idx = Array.from({ length: ROOM_COUNT }, (_, i) => i).sort((a, b) => score[a] - score[b]);
    for (let i = 0; i < ROOM_COUNT; i++) order[i] = idx[i];
  };
  const wanted = (r: number) => r === sim.env.view.room || neighbours[sim.env.view.room].includes(r);

  /* ---------- stats ---------- */
  const ms = { tick: 0, animate: 0, draw: 0, upload: 0, render: 0, background: 0 };
  const msAvg = { tick: 0, animate: 0, draw: 0, upload: 0, render: 0, background: 0 };
  let fps = 0, fpsFrames = 0, fpsT = performance.now();
  let particlePx = 0;                            // pixels the particles drew in the last frame (1 or 2 each)
  // PF3: per-frame series, heap, the last cut, boot and the last death skip
  const ringCpu = createRing(), ringBg = createRing(), ringUp = createRing();
  // performance.memory is a snapshot taken when it is read (Chrome): read it again every frame
  const perfMem = performance as unknown as { memory?: { usedJSHeapSize: number } };
  const hasMem = perfMem.memory !== undefined;
  const heap = { last: -1, grown: 0, frames: 0, drops: 0, values: new Set<number>() };
  let frameCpu = 0;                              // the loop frame in progress: ticks + draw + upload + render, ms
  let upAt = 0, roomUpAt = 0;                    // the pipeline's byte counters at the end of the last frame
  let inLoop = false;                            // a loop frame is running (cuts made in it are timed with it)
  let quiet = 0;                                 // frames left in which nothing may be uploaded (R13)
  let lastCut: Mutable<NonNullable<Stats['cut']>> | null = null;
  let cutRec: { stage: 0 | 1 | 2 | 3; up0: number; base: number } | null = null;
  const boot = { totalMs: 0, compileMs: 0, warmMs: 0, longestTaskMs: 0 };
  let playAt = -1;
  let skipRec: { ticks: number; frames: number; maxFrameMs: number } | null = null;
  let skipFrame = false;                         // this loop frame ran a share of the death skip
  const snapBytes = () => { upAt = pipeline.uploadBytes; roomUpAt = pipeline.roomUploadBytes; };

  // Stats.boot.longestTaskMs (PF8): the longest task in the first 5 s of play, where the browser reports them
  let longObs: PerformanceObserver | null = null;
  try {
    longObs = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (playAt < 0 || e.startTime < playAt - 1) continue;
        if (e.startTime > playAt + LONG_TASK_WINDOW_MS) { longObs?.disconnect(); longObs = null; return; }
        boot.longestTaskMs = Math.max(boot.longestTaskMs, e.duration);
      }
    });
    longObs.observe({ type: 'longtask', buffered: true });
  } catch { longObs = null; }

  /* ---------- the tier governor (ENGINE.md 3.4) ---------- */
  const intervals = new Float32Array(GOV_FRAMES);
  let govN = 0, govStrikes = 0, lastFrameAt = -1, halfRate = false, ticksSinceRender = 0;
  const governor = (now: number) => {
    if (lastFrameAt >= 0) intervals[govN++] = now - lastFrameAt;
    lastFrameAt = now;
    if (govN < GOV_FRAMES) return;
    govN = 0;
    const median = Float32Array.from(intervals).sort()[GOV_FRAMES >> 1];
    govStrikes = median > GOV_LIMIT_MS ? govStrikes + 1 : 0;
    if (govStrikes < 2 || !game.autoTier) return;
    govStrikes = 0;
    const t = pipeline.tier;
    if (t === 'A') pipeline.setTier('B');
    else if (t === 'B') pipeline.setTier('C');
    else halfRate = true;                 // below C: 30 pictures a second, 60 Hz simulation
  };

  /* ---------- failure (RR1) ---------- */
  let loop: Loop | null = null;
  /** Final: stop everything and show the shell's panel with Reload. Once. */
  const halt = (message: string) => {
    if (stopped) return;
    stopped = true;
    loop?.stop();
    if (lostTimer !== undefined) { clearTimeout(lostTimer); lostTimer = undefined; }
    shell.fail(message);
  };
  const fatal = (err: unknown) => {
    if (err instanceof BakeError) {
      console.error('[ebblight] a room could not be baked', err.inner);
      halt(FAIL.BAKE);
    } else {
      console.error('[ebblight] the game stopped', err);
      halt(playAt >= 0 ? FAIL.CRASH : FAIL.BOOT);   // a throw in play is not a boot failure
    }
  };
  const onContext = (state: ContextState, detail?: string) => {
    if (stopped || disposed) return;
    if (state === 'lost') {
      pictureLost = true;
      if (loop) loop.halted = true;               // no ticks, no frames: the player cannot drown unseen
      shell.interrupt(FAIL.LOST);
      if (lostTimer !== undefined) clearTimeout(lostTimer);
      lostTimer = setTimeout(() => { lostTimer = undefined; if (pictureLost) halt(FAIL.RESTORE); }, LOST_WAIT_MS);
      return;
    }
    if (state === 'failed') {
      console.error('[ebblight] the picture could not be restored', detail ?? '');
      halt(FAIL.RESTORE);
      return;
    }
    // 'restored': the pipeline refilled every held set from the CPU bakes; show and draw once
    if (lostTimer !== undefined) { clearTimeout(lostTimer); lostTimer = undefined; }
    pictureLost = false;
    try {
      if (shown >= 0) pipeline.show(roomIdOf(shown));
      if (bootDone) render();
    } catch (err) {
      console.error('[ebblight] the picture could not be restored', err);
      halt(FAIL.RESTORE);
      return;
    }
    snapBytes();
    shell.interrupt(null);
    if (loop) loop.halted = false;
  };

  /* ---------- tick, cosmetic step, cut, draw ---------- */
  const cosmetic = () => {
    sim.population.animate(drawEnv);
    sim.player.animate(drawEnv);
    strings.animate(drawEnv);
    particles.animate(drawEnv);
  };

  // Round 3 (PF4): a cut in play settles the ropes until they are still (50 of fx/strings.ts's 150
  // ticks at least) and leaves the ticks that would move them less than 0.002 px to the quiet frames
  // after it (settleLater). A cut made outside the loop (a debug jump, a still, a reset) settles
  // at once, as before. The cosmetic settle (SETTLE_STEPS) stays whole on the cut frame: spread,
  // it ran the rigs' idle motion several ticks in one frame on the frames after the cut.
  let stringsOwed = 0;
  const STRING_SETTLE_NOW = 50;
  const settleLater = () => {
    if (stringsOwed > 0) stringsOwed = strings.settle(drawEnv, STRING_SETTLE_NOW);
  };

  const cut = (r: number) => {
    if (stopped) return;
    const t0 = performance.now();
    const room0 = pipeline.roomUploadBytes;
    const from = shown;
    try { ensure(r); } catch (err) { fatal(err); return; }
    const waitMs = performance.now() - t0;
    if (!isHeld(r)) holdRoom(r);                   // never held ahead: the cut uploads it (Stats.cut says so)
    pipeline.show(roomIdOf(r));
    shown = r;
    touch(r);
    // Re-show the other wanted rooms that are held (binding only) so eviction spares them.
    for (const n of neighbours[r]) if (isHeld(n)) { pipeline.show(roomIdOf(n)); touch(n); }
    pipeline.show(roomIdOf(r));
    touch(r);
    const t1 = performance.now();
    try { sim.attachView(); } catch (err) { fatal(new BakeError(err)); return; }   // PF1: r's bake goes to the light field
    const t2 = performance.now();
    const spread = inLoop;
    if (spread) { strings.enterSpread(drawEnv, STRING_SETTLE_NOW); stringsOwed = 1; }
    else { strings.enterRoom(drawEnv); stringsOwed = 0; }
    const t3 = performance.now();
    particles.enterRoom(drawEnv);
    const t4 = performance.now();
    for (let i = 0; i < SETTLE_STEPS; i++) cosmetic();
    const t5 = performance.now();
    priority();
    quiet = CUT_QUIET;
    const cpuMs = performance.now() - t0;
    ms.background += cpuMs;
    lastCut = {
      tick: sim.env.tick, from: roomIdOf(from >= 0 ? from : r), to: roomIdOf(r),
      cpuMs, waitMs, uploadBytes: 0, uploadsNext2: 0,
      // round 3 (PF4): where the cut's own time went, so the next regression shows its cause
      parts: {
        waitMs, showMs: t1 - t0 - waitMs, attachMs: t2 - t1, stringsMs: t3 - t2, particlesMs: t4 - t3,
        settleMs: t5 - t4, otherMs: cpuMs - (t5 - t0), tickMs: 0, laterMs: 0, spread,
      },
    };
    if (inLoop) cutRec = { stage: 0, up0: roomUpAt, base: 0 };
    else {
      // a debug cut: its own time and bytes now, the two loop frames after it later
      lastCut.uploadBytes = pipeline.roomUploadBytes - room0;
      cutRec = { stage: 1, up0: room0, base: pipeline.roomUploadBytes };
    }
  };

  /** Events of the tick before the one that just ran (the bus is double-buffered). A bite marks
   *  the bake; the visible room is patched by render(), any other held room by idle(). */
  const handleEvents = () => {
    const now = sim.env.events.now;
    for (let k = 0; k < now.length; k++) {
      const e = now[k];
      if (e.kind !== 'bite' || e.site < 0) continue;
      if (!bakeOf(e.room)) continue;
      const ox = (e.room % MAP_COLS) * W, oy = Math.floor(e.room / MAP_COLS) * H;
      sim.bakery.stampBite(e.room, e.wx - ox, e.wy - oy, e.r);
    }
  };

  const tickOnce = () => {
    if (stopped || pictureLost) return;
    const t0 = performance.now();
    shell.input.read(input);
    const skipping = sim.skipLeft > 0;
    sim.tick(input);
    handleEvents();
    const t1 = performance.now();
    const left = sim.skipLeft;
    if (left > 0 && !skipping) skipRec = { ticks: left, frames: 0, maxFrameMs: 0 };   // PF7: a skip starts
    if (left > 0 || skipping) skipFrame = true;
    if (sim.env.view.room !== shown) { cut(sim.env.view.room); if (lastCut?.parts) lastCut.parts.tickMs = t1 - t0; }
    const t2 = performance.now();
    if (left === 0) cosmetic();                    // PF7: the cosmetic step holds on the body
    ms.tick += t1 - t0;
    ms.animate += performance.now() - t2;
    ticksSinceRender++;
  };

  const siteViews: Float32Array[] = [];
  const groupGain = new Float32Array(MAX_LIGHT_GROUPS);
  let fxFrozenAt = 0;
  const frameIn: FrameInputs = {
    dyn: layer, lamps, water: sim.env.water.room(sim.env.view.room), view: sim.env.view,
    groupGain, siteBiomass: new Float32Array(MAX_SITES), fxStep: 0, debugView: 'final',
    lights: { ambient: true, grate: true, food: true, organ: true, guts: true, bloom: true, caustics: true, mirror: true, snap: true },
  };
  const bindSites = () => {
    siteViews.length = 0;
    for (let r = 0; r < ROOM_COUNT; r++) siteViews.push(sim.env.eco.biomass.subarray(r * MAX_SITES, (r + 1) * MAX_SITES));
  };
  bindSites();

  const render = (fxStep?: number) => {
    if (failed || stopped || pictureLost) return;
    const t0 = performance.now();
    if (stringsOwed > 0 && sim.skipLeft === 0) {
      settleLater();                              // PF4: the rest of a cut's settle, over the quiet frames
      if (lastCut?.parts) lastCut.parts.laterMs += performance.now() - t0;
    }
    const env = sim.env, r = env.view.room;
    layer.clear(env.view.ox, env.view.oy);
    lamps.clear();
    motion.clear();
    strings.draw(drawEnv);
    sim.population.draw(drawEnv);
    env.eco.drawFalls(drawEnv);                   // light-falls: E1 / E2 on the spot, a gut lamp
    for (const m of env.world.movers) if (m.room === r) m.draw(drawEnv);
    sim.player.draw(drawEnv);
    const px0 = layer.count;
    particles.draw(drawEnv);
    particlePx = layer.count - px0;
    const t1 = performance.now();
    const b = bakeOf(r);
    // R13: the visible room's changed layers go up, but not on the cut frame or the two after it
    if (b && quiet === 0 && isHeld(r) && b.dirty & PATCH_BITS) pipeline.patch(b);
    env.eco.groupGain(r, groupGain);
    frameIn.water = env.water.room(r);
    frameIn.view = env.view;
    frameIn.siteBiomass = siteViews[r];
    frameIn.fxStep = fxStep !== undefined ? fxStep : game.reducedMotion ? fxFrozenAt : Math.floor(env.tick / FX_EVERY);
    frameIn.debugView = game.debugView;
    frameIn.lights = game.lights;
    const t2 = performance.now();
    pipeline.frame(frameIn);
    shell.setGlow(env.player.glow);
    const t3 = performance.now();
    ms.draw += t1 - t0;
    const up = pipeline.uploadMs;                 // frame()'s own upload (the dynamic layer, cols)
    ms.upload += t2 - t1 + up;                    // the patch of the visible room, and frame()'s upload
    ms.render += t3 - t2 - up;
    ticksSinceRender = 0;
  };

  /** Background work after a frame (R13): within BG_MS, at most one texture job (outside the
   *  quiet frames after a cut), then bake steps while the time left covers a step. */
  const background = () => {
    const t0 = performance.now();
    let did = false;
    if (quiet === 0) {
      for (let i = 0; i < ROOM_COUNT && !did; i++) {
        const r = order[i];
        if (wanted(r) && bakeOf(r) && !isHeld(r)) { holdRoomStep(r); did = true; }
      }
      for (let i = 0; i < lru.length && !did; i++) {
        const r = lru[i], b = bakeOf(r);
        if (r !== shown && b && isHeld(r) && b.dirty & PATCH_BITS) { pipeline.patch(b); did = true; }
      }
    }
    // a frame that sent a room's textures bakes nothing more (round 3, PF7: a hold now sends one
    // part, 230 KB at most, a frame, where it sent 1.4 MB in one; a bake step after the part could
    // still overrun BG_MS when a step runs long, so the frame stops there as before)
    if (did) return performance.now() - t0;
    let steps = 0;
    outer: for (let i = 0; i < ROOM_COUNT; i++) {
      const r = order[i];
      for (;;) {
        const el = performance.now() - t0;
        // a step starts only if the estimate fits; one step a frame may start on a fresh budget
        // whatever the estimate says, so a heavy job still advances
        // (planned to BG_PLAN_MS, so a step that runs over its estimate, or a collection inside it,
        // still ends inside BG_MS)
        if (el >= BG_PLAN_MS || (el + stepEst > BG_PLAN_MS && (steps > 0 || el > 0.5))) break outer;
        if (stepJob(r)) break;
        steps++;
      }
    }
    if (steps === 0) stepEst = Math.max(STEP_EST_MS * 0.25, stepEst * 0.95);
    return performance.now() - t0;
  };

  /** End of a loop frame: background work, then this frame's figures. */
  const idle = (frameStart: number, ticks: number) => {
    let bg = 0;
    if (bootDone && !stopped && !pictureLost) {
      try { bg = background(); } catch (err) { fatal(err); }
      ms.background += bg;
    }
    if (stopped) return;
    if (ticks > 0) {
      ringCpu.push(frameCpu);
      ringBg.push(bg);
      ringUp.push(pipeline.uploadBytes - upAt);
      if (hasMem) {
        const v = perfMem.memory!.usedJSHeapSize;
        if (heap.last >= 0) {
          if (v >= heap.last) heap.grown += v - heap.last; else heap.drops++;
          heap.frames++;
        }
        heap.last = v;
        if (heap.values.size < 64) heap.values.add(v);
      }
      if (skipFrame && skipRec) {
        skipRec.frames++;
        skipRec.maxFrameMs = Math.max(skipRec.maxFrameMs, frameCpu);
      }
    }
    skipFrame = false;
    if (cutRec && lastCut) {
      const now = pipeline.roomUploadBytes;
      if (cutRec.stage === 0) {
        lastCut.cpuMs = frameCpu;                 // the whole cut frame, not only the cut
        lastCut.uploadBytes = now - cutRec.up0;
        cutRec.stage = 1;
        cutRec.base = now;
      } else {
        lastCut.uploadsNext2 = now - cutRec.base;
        if (++cutRec.stage > 2) cutRec = null;
      }
    }
    if (quiet > 0) quiet--;
    void frameStart;
    snapBytes();
    inLoop = false;
  };

  const frame = (_ticks: number, now: number, start: number) => {
    if (stopped || pictureLost) return;
    const hold = sim.skipLeft > 0;               // PF7: the picture holds on the body
    if (!hold && !(halfRate && ticksSinceRender < 2)) render();
    frameCpu = performance.now() - start;
    governor(now);
    fpsFrames++;
    if (now - fpsT >= 1000) {
      fps = (fpsFrames * 1000) / (now - fpsT);
      fpsFrames = 0;
      fpsT = now;
      for (const k of Object.keys(ms) as (keyof typeof ms)[]) { msAvg[k] = ms[k] / Math.max(1, fps); ms[k] = 0; }
    }
  };

  /* ---------- boot ---------- */
  let frozen = opts.capture, timeScale = 1, disposed = false, bootDone = false;
  const breathe = () => new Promise<void>((res) => {
    const t = setTimeout(res, 50);
    requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); res(); }, 0));
  });

  /** Bake a room to the end in slices, yielding between them (the status line is up). */
  const bootBake = async (r: number): Promise<boolean> => {
    let t = performance.now();
    while (!stepJob(r)) {
      if (performance.now() - t > BOOT_SLICE_MS) {
        await yieldTask();
        if (disposed || stopped) return false;
        t = performance.now();
      }
    }
    return true;
  };

  const bootRooms = async (): Promise<boolean> => {
    const v = sim.env.view.room;
    priority();
    shell.status('Baking the first room…');
    await breathe();
    if (disposed) return false;
    if (!(await bootBake(v))) return false;
    const near = neighbours[v];
    for (let i = 0; i < near.length; i++) {
      shell.status(`Baking the rooms next door (${i + 1} of ${near.length})…`);
      await breathe();
      if (disposed) return false;
      if (!(await bootBake(near[i]))) return false;
    }
    holdRoom(v);
    for (const n of near) holdRoom(n);
    cut(v);
    return !stopped;
  };

  const ready = (async () => {
    try {
      shell.status('Reading the world…');
      await breathe();
      if (disposed) return;
      try {
        pipeline = createPipeline(shell.canvas, opts.tier ?? 'A', opts.signal);
      } catch (err) {
        failed = true;                           // the no-WebGL2 panel: the pipeline's own words
        shell.fail(err instanceof Error ? err.message : String(err));
        return;
      }
      pipeline.onContext = onContext;
      if (!(await bootRooms()) || disposed) return;
      shell.status('Lighting the first frame…');
      await breathe();
      if (disposed || stopped) return;
      const tc = performance.now();
      await pipeline.warm();                     // a rejection is FAIL.BOOT (below)
      if (disposed || stopped) return;
      const tw = performance.now();
      boot.compileMs = tw - tc;
      render();
      if (!pictureLost) {
        const px = new Uint8Array(W * H * 4);
        pipeline.read(px);                       // forces the first real frame behind the status line
      }
      boot.warmMs = performance.now() - tw;
      bootDone = true;
      snapBytes();
      shell.status(null);
      playAt = performance.now();
      boot.totalMs = playAt - mountAt;
      loop = startLoop({
        tick: () => { inLoop = true; tickOnce(); },
        frame,
        idle,
        burst: () => (sim.env.player.curled ? REST_TICKS : sim.skipLeft > 0 ? 1 : 0),
        error: fatal,
      }, opts.signal);
      loop.frozen = frozen;
      loop.timeScale = timeScale;
      loop.halted = pictureLost;
    } catch (err) {
      if (disposed) return;
      if (err instanceof BakeError) fatal(err);
      else { console.error('[ebblight] the game could not start', err); halt(FAIL.BOOT); }
    }
  })();

  shell.onPause = (on) => { if (loop) loop.paused = on; shell.setPaused(on); };
  shell.onRestart = () => { game.reset(sim.seed); };
  shell.onSetting = (key, value) => {
    if (key === 'tier') {
      if (value === 'auto') game.autoTier = true;
      else { game.autoTier = false; pipeline.setTier(value as Tier); halfRate = false; }
    } else game.reducedMotion = value === 'true' || value === 'on' || value === '1';
  };

  const safeTile = (room: number): [number, number] => {
    const w = sim.env.world, col = room % MAP_COLS, row = Math.floor(room / MAP_COLS);
    for (let d = 0; d < ROWS; d++) for (const ty of [Math.floor(ROWS / 2) + d, Math.floor(ROWS / 2) - d]) {
      if (ty < 1 || ty >= ROWS - 1) continue;
      for (let tx = 2; tx < COLS - 2; tx++) {
        const gx = col * COLS + tx, gy = row * ROWS + ty;
        if (!w.solid(gx, gy, WHO.PLAYER) && !w.solid(gx, gy - 1, WHO.PLAYER) && (w.solid(gx, gy + 1, WHO.PLAYER) || w.tile(gx, gy + 1) === TILE_ID.GRATE)) return [tx, ty];
      }
    }
    return [COLS >> 1, ROWS >> 1];
  };

  const game: Game = {
    get sim() { return sim; },
    get pipeline() { return pipeline; },
    shell,
    motion,
    ready,
    get frozen() { return frozen; },
    set frozen(on: boolean) { frozen = on; if (loop) loop.frozen = on; snapBytes(); },
    get timeScale() { return timeScale; },
    set timeScale(k: number) { timeScale = k; if (loop) loop.timeScale = k; },
    debugView: 'final' as DebugView,
    lights: frameIn.lights as LightSwitches,
    get reducedMotion() { return drawEnv.reducedMotion; },
    set reducedMotion(on: boolean) {
      if (on && !drawEnv.reducedMotion) fxFrozenAt = Math.floor(sim.env.tick / FX_EVERY);
      drawEnv.reducedMotion = on;
    },
    autoTier: opts.tier === undefined,
    get godmode() { return sim.godmode; },
    set godmode(on: boolean) { sim.godmode = on; },
    stepTicks(n: number) { for (let i = 0; i < n && !stopped && !pictureLost; i++) tickOnce(); },
    render,
    reset(seed: number) {
      if (stopped) return;
      const god = sim.godmode;
      sim = createSim(src, seed);
      sim.godmode = god;
      drawEnv.sim = sim.env;
      buildTopology();
      bindSites();
      shown = -1;
      skipRec = null;
      cut(sim.env.view.room);
      render();
    },
    showRoom(index: number, tx?: number, ty?: number) {
      const [sx, sy] = tx !== undefined && ty !== undefined ? [tx, ty] : safeTile(index);
      sim.holdView(null);
      sim.setView(index);
      const ox = (index % MAP_COLS) * W, oy = Math.floor(index / MAP_COLS) * H;
      sim.player.place(ox + sx * TILE + TILE / 2, oy + sy * TILE + TILE / 2);
      sim.population.retarget(sim.env);
      cut(index);
    },
    setView(index: number) {
      if (index < 0 || index >= ROOM_COUNT) { sim.holdView(null); return; }   // released: the view goes back to the player
      sim.holdView(index);
      sim.population.retarget(sim.env);
      cut(index);
    },
    bakeOf,
    stats(): Stats {
      const st = sim.env.store;
      let real = 0, abstract = 0;
      for (let i = 0; i < st.high; i++) if (st.alive[i]) { if (st.real[i]) real++; else abstract++; }
      const t = sim.env.clock.tide;
      return {
        tick: sim.env.tick, room: roomIdOf(sim.env.view.room), tier: pipeline.tier, fps,
        ms: { ...msAvg },
        gpu: pipeline.passTimes(),
        counts: {
          real, drawn: Math.min(real, MAX_DRAWN), abstract, smallLamps: lamps.smallCount, dynPixels: layer.count,
          particles: particles.live ?? particlePx, passes: pipeline.tier === 'C' ? 2 : 4,
        },
        tide: { t: t.t, phase: t.phase, level: t.level },
        frames: { cpu: ringCpu.series(), background: ringBg.series(), uploadBytes: ringUp.series() },
        heap: hasMem && heap.frames > 0
          ? { bytesPerFrame: heap.grown / heap.frames, gcDrops: heap.drops, exact: heap.values.size > 8 }
          : null,
        cut: lastCut ? { ...lastCut, parts: lastCut.parts ? { ...lastCut.parts } : undefined } : null,
        boot: { ...boot },
        skip: skipRec ? { ...skipRec } : null,
      };
    },
    resetStats() {
      ringCpu.clear(); ringBg.clear(); ringUp.clear();
      heap.last = -1; heap.grown = 0; heap.frames = 0; heap.drops = 0; heap.values.clear();
      skipRec = null;
      snapBytes();
    },
    fault(kind) {
      // RR1, debug only (contracts `Fault`). 'bake': the next bake step throws, in the next
      // frame's background slice or in a cut, whichever comes first.
      if (kind === 'bake') { faultBake = true; return; }
      loseExt ??= shell.canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context') ?? null;
      if (kind === 'lose') loseExt?.loseContext(); else loseExt?.restoreContext();
    },
    dispose() {
      disposed = true;
      loop?.stop();
      if (lostTimer !== undefined) clearTimeout(lostTimer);
      longObs?.disconnect();
      pipeline.dispose();
      delete window.__eb;
    },
  };
  return game;
}
