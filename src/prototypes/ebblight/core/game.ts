// The browser composition root (ENGINE.md 1, 3.2, 3.4, 4.4): sim, bakers, pipeline and shell;
// the view, the bake queue, the room cut, the tier governor and stats. Browser only.
//
// Bake queue. The bakes themselves are the sim's (`Sim.bakery`, core/bakery.ts: the same CPU code
// in Node and in the browser); this file only decides when their steps run and uploads the result.
// Every room is baked (terrain, then light solve) once, in background slices of
// 1.8 ms or whatever is left under 12 ms of frame work, nearest first: the rooms through the
// visible room's exits (the one beyond the exit nearest the player first), then the rest by map
// distance. The start room and its neighbours are baked behind the boot status line.
// Texture sets. The pipeline keeps five; the game holds the visible room and its neighbours.
// At most one hold per frame in the background. The game mirrors the pipeline's eviction rule:
// holding a sixth room evicts the set held or shown least recently, never the visible one.
// After a cut the game re-shows the wanted rooms (no upload) so they are the most recent and
// only rooms no longer wanted are evicted.
// The cut. Sim step 7 moves the view; right after that tick the game finishes the room's bake
// if it is not ready (the frame waits; the sim cannot tell), shows it, has the sim attach its
// light maps (`Sim.attachView`) and settles the cosmetic step 20 times.
// Rest. While the player is curled the loop runs exactly REST_TICKS ticks a frame (RULINGS R4).
// Death. The sim holds 2 s on the body, skips to the next low slack and wakes the player at its
// wake den by itself (core/sim.ts step 9); the view change it makes is cut here like any other.
// Bites. A 'bite' event on a site has the baker stamp the grazed disc into that room's `mark`
// layer; the next render patches the visible room's changed layers to the GPU.
// Restart (Shell.onRestart) resets with the same seed; Pause is the shell's (the sim never reads
// Input.pause).
import {
  DIRTY, FX_EVERY, MAP_COLS, MAX_DRAWN, MAX_LIGHT_GROUPS, MAX_SITES, ROOM_COUNT, TILE, TILE_ID, W, H, COLS, ROWS, WHO,
  type DebugView, type DrawEnv, type FrameInputs, type Game, type Input,
  type LightSwitches, type Pipeline, type RoomBake, type Series, type Shell, type Stats, type Tier, type WorldSource,
} from '../contracts';
import { createParticles } from '../fx/particles';
import { createStrings } from '../fx/strings';
import { createDynLayer, createLampList, createMotionTrace } from '../gfx/dynlayer';
import { createPipeline } from '../gfx/pipeline';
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
const SLICE_MS = 1.8, FRAME_WORK_MS = 12;
const GOV_FRAMES = 120, GOV_LIMIT_MS = 18.5;
const SETTLE_STEPS = 20;
const REST_TICKS = 6;                    // ticks a frame while curled (RULINGS R4)

const NULL_PIPELINE: Pipeline = {
  tier: 'C', setTier() {}, hold() {}, show() {}, patch() {}, frame() {}, read() {}, passTimes: () => null, dispose() {},
  onContext: null, warm: () => Promise.resolve(), uploadBytes: 0,
};

/** Round 2 (PF3): the new Stats fields are named in contracts and still empty here. The game
 *  core builder fills them (rounds/round-2-interfaces.md section 11). */
const NO_SERIES: Series = { n: 0, median: 0, p95: 0, p99: 0, max: 0, over3x: 0 };

export function createGame(shell: Shell, src: WorldSource, opts: GameOpts): Game {
  let sim: WorldSim = createSim(src, opts.seed);

  let pipeline: Pipeline = NULL_PIPELINE;
  let failed = false;
  try {
    pipeline = createPipeline(shell.canvas, opts.tier ?? 'A');
  } catch (err) {
    failed = true;
    shell.fail(err instanceof Error ? err.message : String(err));
  }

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

  /** Round 2 (RR1), debug: `Game.fault('bake')` makes the next bake step throw, as a painter with
   *  a bug would. Nothing catches it yet (round 1's behaviour); the game core builder does. */
  let faultBake = false;
  let loseExt: WEBGL_lose_context | null = null;   // kept from before the loss: a lost context hands out no extensions

  /** Advance room r's bake by one generator step; true when nothing is left to do for it. */
  const stepJob = (r: number): boolean => {
    if (faultBake) { faultBake = false; throw new Error('debug fault: the bake was told to fail'); }
    const was = sim.bakery.bakeOf(r) !== null;
    const done = sim.bakery.step(r);
    if (!was && sim.bakery.bakeOf(r) !== null) bgStats.bakedAt[r] = performance.now();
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
    const t0 = performance.now();
    pipeline.hold(b);
    ms.upload += performance.now() - t0;
  };
  const isHeld = (r: number) => heldBake[r] !== null && heldBake[r] === bakeOf(r);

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
  const bgStats = { bakedAt: new Float64Array(ROOM_COUNT) };
  let fps = 0, fpsFrames = 0, fpsT = performance.now();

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

  /* ---------- tick, cosmetic step, cut, draw ---------- */
  const cosmetic = () => {
    sim.population.animate(drawEnv);
    sim.player.animate(drawEnv);
    strings.animate(drawEnv);
    particles.animate(drawEnv);
  };

  const cut = (r: number) => {
    const t0 = performance.now();
    ensure(r);
    if (!isHeld(r)) holdRoom(r);
    pipeline.show(roomIdOf(r));
    shown = r;
    touch(r);
    // Re-show the other wanted rooms that are held (binding only) so eviction spares them.
    for (const n of neighbours[r]) if (isHeld(n)) { pipeline.show(roomIdOf(n)); touch(n); }
    pipeline.show(roomIdOf(r));
    touch(r);
    sim.attachView();                              // r is the visible room: its bake goes to the light field (PF1)
    strings.enterRoom(drawEnv);
    particles.enterRoom(drawEnv);
    for (let i = 0; i < SETTLE_STEPS; i++) cosmetic();
    priority();
    ms.background += performance.now() - t0;
  };

  /** Events of the tick before the one that just ran (the bus is double-buffered). */
  const handleEvents = () => {
    const now = sim.env.events.now;
    for (let k = 0; k < now.length; k++) {
      const e = now[k];
      if (e.kind !== 'bite' || e.site < 0) continue;
      const b = bakeOf(e.room);
      if (!b) continue;
      const ox = (e.room % MAP_COLS) * W, oy = Math.floor(e.room / MAP_COLS) * H;
      sim.bakery.stampBite(e.room, e.wx - ox, e.wy - oy, e.r);
      // a held room that is not visible gets its patch now; the visible one in render()
      if (e.room !== sim.env.view.room && isHeld(e.room) && b.dirty & (DIRTY.MARK | DIRTY.FOOD)) pipeline.patch(b);
    }
  };

  const tickOnce = () => {
    const t0 = performance.now();
    shell.input.read(input);
    sim.tick(input);
    handleEvents();
    const t1 = performance.now();
    if (sim.env.view.room !== shown) cut(sim.env.view.room);
    const t2 = performance.now();
    cosmetic();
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
    if (failed) return;
    const t0 = performance.now();
    const env = sim.env, r = env.view.room;
    layer.clear(env.view.ox, env.view.oy);
    lamps.clear();
    motion.clear();
    strings.draw(drawEnv);
    sim.population.draw(drawEnv);
    env.eco.drawFalls(drawEnv);                   // light-falls: E1 / E2 on the spot, a gut lamp
    for (const m of env.world.movers) if (m.room === r) m.draw(drawEnv);
    sim.player.draw(drawEnv);
    particles.draw(drawEnv);
    const t1 = performance.now();
    const b = bakeOf(r);
    if (b && b.dirty & (DIRTY.MARK | DIRTY.FOOD)) pipeline.patch(b);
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
    ms.upload += t2 - t1;
    ms.render += t3 - t2;
    ticksSinceRender = 0;
  };

  /** Background work after a frame: one hold, then bake slices until the budget is spent. */
  const idle = (frameStart: number) => {
    if (!bootDone) return;
    const t0 = performance.now();
    const budget = Math.max(SLICE_MS, FRAME_WORK_MS - (t0 - frameStart));
    for (let i = 0; i < ROOM_COUNT; i++) {
      const r = order[i];
      if (wanted(r) && bakeOf(r) && !isHeld(r)) { holdRoom(r); break; }
    }
    for (let i = 0; i < ROOM_COUNT && performance.now() - t0 < budget; i++) {
      const r = order[i];
      while (performance.now() - t0 < budget && !stepJob(r)) { /* one generator step at a time */ }
    }
    ms.background += performance.now() - t0;
  };

  const frame = (_ticks: number, now: number) => {
    if (halfRate && ticksSinceRender < 2) return;
    render();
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
  let loop: Loop | null = null;
  let frozen = opts.capture, timeScale = 1, disposed = false, bootDone = false;
  const breathe = () => new Promise<void>((res) => {
    const t = setTimeout(res, 50);
    requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); res(); }, 0));
  });

  const bootRooms = async () => {
    const v = sim.env.view.room;
    priority();
    shell.status('Baking the first room…');
    await breathe();
    if (disposed) return;
    ensure(v);
    const near = neighbours[v];
    for (let i = 0; i < near.length; i++) {
      shell.status(`Baking the rooms next door (${i + 1} of ${near.length})…`);
      await breathe();
      if (disposed) return;
      ensure(near[i]);
    }
    holdRoom(v);
    for (const n of near) holdRoom(n);
    cut(v);
  };

  const ready = (async () => {
    if (failed) return;
    shell.status('Reading the world…');
    await bootRooms();
    if (disposed) return;
    render();
    bootDone = true;
    shell.status(null);
    loop = startLoop({ tick: tickOnce, frame, idle, burst: () => (sim.env.player.curled ? REST_TICKS : 0) }, opts.signal);
    loop.frozen = frozen;
    loop.timeScale = timeScale;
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
    set frozen(on: boolean) { frozen = on; if (loop) loop.frozen = on; },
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
    stepTicks(n: number) { for (let i = 0; i < n; i++) tickOnce(); },
    render,
    reset(seed: number) {
      const god = sim.godmode;
      sim = createSim(src, seed);
      sim.godmode = god;
      drawEnv.sim = sim.env;
      buildTopology();
      bindSites();
      shown = -1;
      const v = sim.env.view.room;
      ensure(v);
      cut(v);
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
          particles: 0, passes: pipeline.tier === 'C' ? 2 : 4,
        },
        tide: { t: t.t, phase: t.phase, level: t.level },
        // round 2 (PF3, PF5, PF7, PF8): named in contracts, measured by the game core builder
        frames: { cpu: NO_SERIES, background: NO_SERIES, uploadBytes: NO_SERIES },
        heap: null, cut: null, skip: null,
        boot: { totalMs: 0, compileMs: 0, warmMs: 0, longestTaskMs: 0 },
      };
    },
    resetStats() { /* round 2 (PF3): the game core builder starts a new window here */ },
    fault(kind) {
      // Round 2 (RR1), debug only (contracts `Fault`). 'bake': the next bake step throws, in the
      // next frame's background slice or in a cut, whichever comes first.
      if (kind === 'bake') { faultBake = true; return; }
      loseExt ??= shell.canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context') ?? null;
      if (kind === 'lose') loseExt?.loseContext(); else loseExt?.restoreContext();
    },
    dispose() {
      disposed = true;
      loop?.stop();
      pipeline.dispose();
      delete window.__eb;
    },
  };
  return game;
}
