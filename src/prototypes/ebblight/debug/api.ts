// window.__eb (ENGINE.md 6.1; EbDebug, contracts section 14). Owner: debug and capture
// (assignment 12). Loaded with import() only with ?debug=1 or in a dev build, so it is its own
// chunk. Only this file adds anything to `window`; Game.dispose deletes `window.__eb`.
// With &capture=1 the loop starts frozen (core/game.ts), so a script owns every tick; the HUD is
// left out of captures. With &bench=N the HUD runs the bench in the busiest room (phones, R8).
import {
  COLS, MAP_COLS, ROOM_COUNT, ROWS, SPECIES, TILE, WHO,
  type CreatureInfo, type DebugView, type EbDebug, type Game, type Input, type LightSwitches, type RoomId,
  type SheetOpts, type SpeciesId, type SpeciesName, type Tier,
} from '../contracts';
import {
  bench, captureMeta, flicker, roomAt, roomIdOf, roomIndexOf, sheet, snapshot, snapshotWithOverlay,
  type BenchFull, type FlickerFull,
} from './capture';
import { createHud } from './hud';
import { createOverlay, type OverlayOpts } from './overlay';

/** Cycle seconds of the named tides (ENGINE.md 6.1). */
export const TIDE_AT = { low: 20, high: 157 } as const;

const VIEWS: readonly DebugView[] = [
  'final', 'presnap', 'albedo', 'height', 'geom', 'layers', 'owner', 'ambient', 'grate', 'food', 'amber', 'water', 'emitters', 'dyn', 'exact', 'lut',
];
const NAMES: SpeciesName[] = ['player', 'float', 'stud', 'turnkey', 'lintel', 'shutter', 'caisson'];

/** What the API offers beyond EbDebug (debug tooling only; the capture script uses these). */
export interface EbDebugExtra extends EbDebug {
  flicker(frames: number, live: boolean): FlickerFull;
  bench(frames: number): Promise<BenchFull>;
  /** The final picture with the overlay marks over it. */
  snapshotOverlay(scale?: number): string;
  /** Seconds into the cycle, phase and level right now. */
  tideState(): { t: number; phase: number; level: number; cycle: number; pinned: boolean };
  /** The seed the present world was built from. */
  seedOf(): number;
}

function urlParams(): URLSearchParams {
  return new URLSearchParams(location.hash.split('?')[1] ?? '');
}

export function install(game: Game): void {
  const q = urlParams();
  const capture = q.get('capture') === '1';
  const benchArg = Number(q.get('bench'));
  const autoBench = Number.isFinite(benchArg) && benchArg > 0 ? Math.round(benchArg) : 0;
  const urlSeed = q.has('seed') && Number.isFinite(Number(q.get('seed'))) ? Number(q.get('seed')) >>> 0 : 1;

  // CONTRACT: install(game) gets no AbortSignal. The API's own loop watches the game canvas and
  // cleans up when the shell removes it (mount's cleanup); Game.dispose deletes window.__eb.
  const ctl = new AbortController();
  const signal = ctl.signal;

  let seed = (game.sim as unknown as { seed?: number }).seed ?? urlSeed;
  let god = false;
  let followId: number | null = null;
  const overlay = createOverlay(game);

  /* ---------- per-tick hooks: godmode and follow ---------- */
  const afterTick = () => {
    const env = game.sim.env;
    if (god) {
      // CONTRACT: Player has no godmode; the API tops the reserve up and keeps the player alive.
      env.player.reserve = 1;
      env.player.alive = true;
    }
    if (followId !== null) {
      const st = env.store;
      if (followId > 0 && !st.alive[followId]) { followId = null; return; }
      const wx = followId === 0 ? env.player.wx : st.x[followId], wy = followId === 0 ? env.player.wy : st.y[followId];
      const r = roomAt(wx, wy);
      // CONTRACT: Game has no way to move the view without moving the player; follow moves the
      // player to a safe tile in the creature's room, which moves the view with it.
      if (r !== env.view.room) game.showRoom(r);
    }
  };
  const stepN = (n: number) => {
    const k = Math.max(0, Math.floor(n));
    if (!god && followId === null) { game.stepTicks(k); return; }
    for (let i = 0; i < k; i++) { game.stepTicks(1); afterTick(); }
  };

  /* ---------- the API's own frame loop: live hooks, overlay redraw, cleanup ---------- */
  let raf = 0;
  const onFrame = () => {
    if (!game.shell.canvas.isConnected) { ctl.abort(); return; }
    raf = requestAnimationFrame(onFrame);
    if (!game.frozen) afterTick();
    overlay.draw();
  };
  raf = requestAnimationFrame(onFrame);
  signal.addEventListener('abort', () => cancelAnimationFrame(raf), { once: true });

  if (!capture) {
    createHud(game, signal, (frames) => {
      const busiest = busiestRoom();
      if (busiest !== game.sim.env.view.room) game.showRoom(busiest);
      return bench(game, frames);
    }, autoBench);
  }

  const busiestRoom = (): number => {
    const st = game.sim.env.store;
    const n = new Int32Array(ROOM_COUNT);
    for (let i = 1; i < st.high; i++) if (st.alive[i]) n[roomAt(st.x[i], st.y[i])]++;
    let best = roomIndexOf('r11');
    for (let r = 0; r < ROOM_COUNT; r++) if (n[r] > n[best]) best = r;
    return best;
  };

  const roomIndex = (id: RoomId): number => {
    const r = roomIndexOf(id);
    if (!/^r[0-3][0-2]$/.test(id) || !(r >= 0 && r < ROOM_COUNT)) throw new Error(`__eb: no room ${id}`);
    return r;
  };

  const info = (i: number): CreatureInfo => {
    const env = game.sim.env, st = env.store;
    const wx = i === 0 ? env.player.wx : st.x[i], wy = i === 0 ? env.player.wy : st.y[i];
    return {
      id: i, species: NAMES[st.species[i]] ?? 'float', room: roomIdOf(roomAt(wx, wy)), real: i === 0 || st.real[i] === 1,
      wx, wy, behaviour: `b${st.behaviour[i]}`,
      hunger: st.hunger[i], fear: st.fear[i], rest: st.rest[i],
      reserve: i === 0 ? env.player.reserve : st.reserve[i], glow: i === 0 ? env.player.glow : st.glow[i],
    };
  };

  let spawnCount = 0;
  const api: EbDebugExtra = {
    ready: game.ready,
    // time
    freeze(on = true) { game.frozen = on; },
    step(ticks = 1) { stepN(ticks); },
    render() { game.render(); overlay.draw(); },
    tick() { return game.sim.env.tick; },
    seed(s: number) {
      seed = s >>> 0;
      followId = null;
      game.reset(seed);
      overlay.draw();
    },
    tide(at) {
      const t = at === null ? null : typeof at === 'number' ? at : TIDE_AT[at];
      if (t !== null && !Number.isFinite(t)) throw new Error(`__eb.tide: ${String(at)} is not a tide`);
      game.sim.env.clock.pin(t);
    },
    timeScale(k: number) { game.timeScale = Math.max(0, k); },
    // space
    rooms() {
      return game.sim.env.world.def.rooms.map((r, i) => {
        const b = game.bakeOf(i);
        return { id: r.id, name: r.name, baked: b !== null, solved: b !== null && b.groups.every((g) => g.solved || g.kind !== 'pool') };
      });
    },
    go(room, tx, ty) {
      const r = roomIndex(room);
      let x = tx, y = ty;
      if (x !== undefined && y !== undefined) {
        const w = game.sim.env.world;
        const gx = (r % MAP_COLS) * COLS + Math.round(x), gy = Math.floor(r / MAP_COLS) * ROWS + Math.round(y);
        const bad = x < 0 || y < 0 || x >= COLS || y >= ROWS || w.solid(gx, gy, WHO.PLAYER);
        if (bad) { x = undefined; y = undefined; }       // a safe tile instead
        else { x = Math.round(x); y = Math.round(y); }
      }
      game.showRoom(r, x, y);
      overlay.draw();
    },
    door(id, open) { game.sim.env.world.setDoor(id, open); },
    // creatures
    spawn(species, tx, ty) {
      const id = SPECIES[species.toUpperCase() as keyof typeof SPECIES] as SpeciesId | undefined;
      if (id === undefined || id === SPECIES.PLAYER) throw new Error(`__eb.spawn: no species ${species}`);
      const env = game.sim.env;
      const wx = env.view.ox + tx * TILE + TILE / 2, wy = env.view.oy + ty * TILE + TILE / 2;
      const s = (Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(env.tick + 1, 0xc2b2ae35) ^ ++spawnCount * 0x27d4eb2f) >>> 0;
      const i = env.store.spawn(id, wx, wy, s);
      if (i >= 0) game.sim.population.retarget(env);
      return i;
    },
    kill(id) {
      if (id <= 0) throw new Error('__eb.kill: the player cannot be killed from here');
      const st = game.sim.env.store;
      if (id < st.high && st.alive[id]) st.kill(id, -1);
    },
    list(room) {
      const st = game.sim.env.store, out: CreatureInfo[] = [];
      for (let i = 0; i < st.high; i++) {
        if (!st.alive[i] && i !== 0) continue;
        const c = info(i);
        if (room === undefined || c.room === room) out.push(c);
      }
      return out;
    },
    follow(id) {
      followId = id;
      if (id !== null) afterTick();
    },
    // player
    input(state: Partial<Input>, ticks: number) { game.shell.input.script(state, Math.max(0, Math.floor(ticks))); },
    glow(v: number) { game.sim.env.player.glow = Math.max(0, Math.min(1, v)); },
    godmode(on: boolean) { god = on; if (on) afterTick(); },
    // views
    view(name) {
      if (!VIEWS.includes(name)) throw new Error(`__eb.view: no view ${name}`);
      game.debugView = name;
    },
    lights(o: Partial<LightSwitches>) { Object.assign(game.lights, o); },
    overlay(o: Partial<OverlayOpts>) { overlay.set(o); },
    tier(t: Tier | 'auto') {
      if (t === 'auto') { game.autoTier = true; return; }
      game.autoTier = false;
      game.pipeline.setTier(t);
    },
    reducedMotion(on: boolean) { game.reducedMotion = on; },
    // capture and checks
    snapshot(scale = 1) { return snapshot(game, scale); },
    snapshotOverlay(scale = 1) { overlay.draw(); return snapshotWithOverlay(game, game.shell.overlay, scale); },
    sheet(o: SheetOpts) { return sheet(game, o, stepN); },
    flicker(frames: number, live: boolean) { return flicker(game, frames, live, stepN); },
    bench(frames: number) { return bench(game, frames); },
    hash() { return game.sim.hash(); },
    stats() { return game.stats(); },
    meta() { return captureMeta(game, seed); },
    tideState() {
      const t = game.sim.env.clock.tide;
      return { t: t.t, phase: t.phase, level: t.level, cycle: t.cycle, pinned: t.pinned };
    },
    seedOf() { return seed; },
  };
  window.__eb = api;
}
