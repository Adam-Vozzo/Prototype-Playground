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
  /** The player beyond CreatureInfo: rest, death and the wake den (RULINGS R4). */
  playerState(): { alive: boolean; curled: boolean; wakeDen: number; reserve: number; glow: number; room: RoomId; deadTicks: number; god: boolean };
  /** Light-falls still leaking in a room (default: the visible one). */
  fallCount(room?: RoomId): number;
  /** Moves the ecosystem's log lines ("tick text": deaths, light-falls, sprouts, ...) out to the caller. */
  ecoLog(): string[];
  /** Eat once at the player's mouth now, as one held Eat bite would: what Ecology.bite reports
   *  (a site index, -2 a light-fall, -1 nothing). The 'bite' event is stamped after the next tick. */
  biteAt(wx: number, wy: number, r?: number): number;
}

function urlParams(): URLSearchParams {
  return new URLSearchParams(location.hash.split('?')[1] ?? '');
}

export function install(game: Game, mountSignal: AbortSignal): void {
  const q = urlParams();
  const capture = q.get('capture') === '1';
  const benchArg = Number(q.get('bench'));
  const autoBench = Number.isFinite(benchArg) && benchArg > 0 ? Math.round(benchArg) : 0;
  const urlSeed = q.has('seed') && Number.isFinite(Number(q.get('seed'))) ? Number(q.get('seed')) >>> 0 : 1;

  // Cleanup follows mount's signal; the API's own loop also stops if the canvas leaves the page.
  // Game.dispose deletes window.__eb.
  const ctl = new AbortController();
  const signal = ctl.signal;
  if (mountSignal.aborted) ctl.abort();
  else mountSignal.addEventListener('abort', () => ctl.abort(), { once: true });

  let seed = (game.sim as unknown as { seed?: number }).seed ?? urlSeed;
  let followId: number | null = null;
  const overlay = createOverlay(game);

  /* ---------- per-tick hook: follow (god mode is the game's own, Game.godmode) ---------- */
  const afterTick = () => {
    const env = game.sim.env;
    if (followId !== null && followId > 0) {
      const st = env.store;
      if (!st.alive[followId]) { followId = null; game.setView(-1); return; }
      const r = roomAt(st.x[followId], st.y[followId]);
      if (r !== env.view.room) game.setView(r);   // the view cuts; the player stays where it is
    }
  };
  const stepN = (n: number) => {
    const k = Math.max(0, Math.floor(n));
    if (followId === null || followId === 0) { game.stepTicks(k); return; }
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
      game.setView(-1);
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
      // id 0 kills the player as starvation would (by = -1): one light-fall from the death event,
      // the 2 s hold, then the jump to the next low slack (RULINGS R4). God mode refuses it.
      if (id < 0) throw new Error('__eb.kill: no creature -1');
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
      if (id === null || id === 0) game.setView(-1);   // back to the player
      else afterTick();
    },
    // player
    input(state: Partial<Input>, ticks: number) { game.shell.input.script(state, Math.max(0, Math.floor(ticks))); },
    glow(v: number) { game.sim.env.player.glow = Math.max(0, Math.min(1, v)); },
    godmode(on: boolean) { game.godmode = on; },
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
    playerState() {
      const env = game.sim.env, p = env.player;
      const ws = game.sim as unknown as { deadTicks?: number };
      return {
        alive: p.alive, curled: p.curled, wakeDen: p.wakeDen, reserve: p.reserve, glow: p.glow,
        room: roomIdOf(env.view.room), deadTicks: ws.deadTicks ?? 0, god: game.godmode,
      };
    },
    fallCount(room) {
      const eco = game.sim.env.eco as unknown as { fallCount?: (r: number) => number };
      return eco.fallCount ? eco.fallCount(room === undefined ? game.sim.env.view.room : roomIndex(room)) : 0;
    },
    ecoLog() {
      const eco = game.sim.env.eco as unknown as { log?: { drain(out: string[]): void } };
      const out: string[] = [];
      eco.log?.drain(out);
      return out;
    },
    biteAt(wx, wy, r = 2) { return game.sim.env.eco.bite(wx, wy, r); },
  };
  window.__eb = api;
}
