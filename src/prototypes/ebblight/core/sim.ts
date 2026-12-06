// The simulation: builds the SimEnv and owns the tick order of ENGINE.md 3.1, the state hash
// and save / load. This and core/game.ts are the only places factories are wired together.
// Node-safe: no DOM, no WebGL, no import.meta, no clock reads, erasable syntax only.
import {
  ABSTRACT_EVERY, COLS, H, MAP_COLS, MAP_ROWS, MAX_BODIES, PHASE, ROOM_COUNT, ROWS, SPECIES, SPECIES_COUNT, TICK_HZ, TILE, W,
  type CreatureOrder, type Input, type RoomBake, type RoomId, type SaveState, type Sim, type SimEnv, type SpeciesId, type ViewState, type Water,
  type WorldSource,
} from '../contracts';
import { createEcology } from '../eco/growth';
import { createNav } from '../eco/nav';
import { createPopulation } from '../eco/population';
import { createRegistry } from '../eco/registry';
import { createSenseTrace } from '../kit/senses';
import { createLightField } from '../light/lightfield';
import { createPlayer, denWorldPoint, type PlayerSim } from '../player/player';
import { SPECIES_DEFS } from '../species/index';
import { createWater } from '../water/tide';
import { createGrid } from '../world/grid';
import { createMovers } from '../world/movers';
import { parseWorld } from '../world/roomfile';
import { createBakery } from './bakery';
import { createClock, type WorldClock } from './clock';
import { createEvents } from './events';
import { makeStreams } from './rng';

/** The view moves when the head is this far past the room's edge (ENGINE.md 4.4 item 1).
 *  Going back needs the same distance past the new room's edge: 4 px of travel in all. */
export const CUT_PX = 2;

/** RULINGS R4: the picture holds this many ticks on the body (the sim keeps running), then the
 *  world skips to the next low slack and the player wakes curled at its wake den. */
export const DEATH_HOLD = 2 * TICK_HZ;
export const WAKE_RESERVE = 0.35;

/** Round 2 (PF1, RULINGS R13): with this on, tick() and skipTo() first make sure the visible
 *  room's bake is attached to the light field (`attachView`), so the senses read the baked light
 *  in Node exactly as in the browser. It is off after the architect's pass so that round 1's Node
 *  hashes still hold; lane E turns it on as the first edit of its first task (every soak hash
 *  moves on that edit: record it before and after). In the browser core/game.ts already calls
 *  `attachView` in every cut, so nothing changes there. */
export const VIEW_BAKE = true;

/** What core/game.ts and the tools need beyond the contract. */
export interface WorldSim extends Sim {
  readonly clock: WorldClock;
  /** Move the view to a room now (debug jump, load). Emits nothing; game.ts does the cut. */
  setView(room: number): void;
  /** Debug: keep the view on this room whatever the player does (step 7 is skipped while held);
   *  null releases it, and the next tick's step 7 brings the view back to the player. */
  holdView(room: number | null): void;
  readonly player: PlayerSim;
  /** Debug god mode: the player's reserve stays full and nothing kills it. */
  godmode: boolean;
  /** The tick the next low slack starts (cycle second 0 of the next cycle). */
  nextLowSlack(): number;
  /** The jump after a death (RULINGS R4) at once: what is left of the skip (all of it if none
   *  has started: skipTo(nextLowSlack())), then wake at the wake den with reserve 0.35, view on
   *  the den's room. tick() does the same spread over the hold (PF7, `skipLeft`) and wakes the
   *  player DEATH_HOLD ticks after its alive flag went false. Exposed for tools; returns the tick
   *  it woke at. */
  revive(): number;
}

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

export const roomIndexOf = (id: RoomId): number => Number(id[2]) * MAP_COLS + Number(id[1]);
export const roomIdOf = (index: number): RoomId => `r${index % MAP_COLS}${Math.floor(index / MAP_COLS)}` as RoomId;

/* ---------- FNV-1a over bytes ---------- */
const FNV_OFFSET = 0x811c9dc5, FNV_PRIME = 0x01000193;
const scratch = new Float64Array(1);
const scratchBytes = new Uint8Array(scratch.buffer);
function fnvBytes(h: number, b: Uint8Array, n = b.length): number {
  for (let i = 0; i < n; i++) h = Math.imul(h ^ b[i], FNV_PRIME);
  return h >>> 0;
}
function fnvNum(h: number, v: number): number {
  scratch[0] = v;
  return fnvBytes(h, scratchBytes);
}
function fnvArr(h: number, a: ArrayBufferView, count: number, elemBytes: number): number {
  return fnvBytes(h, new Uint8Array(a.buffer, a.byteOffset, Math.min(a.byteLength, count * elemBytes)));
}
function fnvStr(h: number, s: string): number {
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ (s.charCodeAt(i) & 255), FNV_PRIME);
  return h >>> 0;
}

export function createSim(src: WorldSource, seed: number): WorldSim {
  const def = parseWorld(src);
  const world = createGrid(def);
  const movers = createMovers(world);
  const rng = makeStreams(seed);
  const clock = createClock(def.tide, def.start.cycleT, rng.seed);
  const events = createEvents();
  const species = createRegistry();
  for (const d of SPECIES_DEFS) species.register(d);
  const population = createPopulation(species);
  const store = population.store;
  const eco = createEcology(world);
  let water: Water | null = null;
  const light = createLightField(world, store, eco, () => water);
  water = createWater(world, clock, light);
  const nav = createNav(world, water);
  const player = createPlayer();
  // WD4: the bake paints every door open (world/grid.ts bakeView); world/movers.ts draws each door
  // shut or open every frame, so a room's picture does not depend on when it was baked.
  const bakery = createBakery(world.bakeView, rng.seed, (room) => eco.sites(room));

  const doorIds: string[] = [];
  for (const l of def.links) if (l.door && !doorIds.includes(l.door)) doorIds.push(l.door);
  for (const r of def.rooms) for (const p of r.props) if (p.kind === 'door' && p.args.id && !doorIds.includes(p.args.id)) doorIds.push(p.args.id);
  doorIds.sort();

  const startRoom = roomIndexOf(def.start.room);
  const view: ViewState = { room: startRoom, ox: 0, oy: 0 };
  const setView = (room: number) => {
    view.room = room;
    view.ox = (room % MAP_COLS) * W;
    view.oy = Math.floor(room / MAP_COLS) * H;
  };
  setView(startRoom);
  player.place(view.ox + def.start.tx * TILE + TILE / 2, view.oy + def.start.ty * TILE + TILE / 2);

  const env: Mutable<SimEnv> = {
    tick: 0, world, clock, water, light, store, species, eco, nav, events, rng, player: player.view, view,
    trace: createSenseTrace(),
  };

  const waterVersions = new Int32Array(ROOM_COUNT);
  for (let r = 0; r < ROOM_COUNT; r++) waterVersions[r] = water.room(r).version;
  let doorVersion = world.version;

  const syncPlayerRecord = () => {
    const v = player.view;
    store.x[0] = v.wx; store.y[0] = v.wy;
    store.glow[0] = v.glow; store.reserve[0] = v.reserve;
    store.alive[0] = v.alive ? 1 : 0;
    store.real[0] = 1;
    store.species[0] = SPECIES.PLAYER;
  };
  syncPlayerRecord();

  const w = water;
  let prevPhase: number = clock.tide.phase;
  let deadTicks = 0;
  let viewHeld = false;
  /** PF7 (RULINGS R13): the death skip in progress, the tick it runs to; -1 when none. */
  let skipTarget = -1;

  /** Steps 1 to 3 of the tick: clock (and its events), movers, water and the nav fields it drops. */
  const stepWorld = (waterView: number) => {
    clock.step();
    env.tick = clock.tide.tick;
    if (clock.tide.beat) events.emit({ kind: 'beat' });
    if (clock.tide.knock) events.emit({ kind: 'knock' });
    if (clock.tide.phase === PHASE.EBB && prevPhase !== PHASE.EBB) events.emit({ kind: 'ebb' });   // RULINGS R6
    prevPhase = clock.tide.phase;
    movers.step(env);
    if (world.version !== doorVersion) { doorVersion = world.version; w.refill(); }
    w.step(waterView);                             // -1 in the death skip: no surface springs (PF7)
    for (let r = 0; r < ROOM_COUNT; r++) {
      const v = w.room(r).version;
      if (v !== waterVersions[r]) { waterVersions[r] = v; nav.invalidate(r); }
    }
  };

  const nextLowSlack = () => {
    const t = clock.tide;
    const left = Math.round(t.period * TICK_HZ) - Math.round(t.t * TICK_HZ);
    return env.tick + Math.max(1, left);
  };

  /** One tick of the death skip: the clock, movers, water and growth, and the unwatched rules
   *  of the tick's room slot, whichever room is visible (every body is a record by then). The bus
   *  flips as in a played tick, so the knock and the deaths of the gap reach the unwatched rules
   *  that read them; nothing is left on it when the skip ends (see dropEvents). */
  const skipTick = () => {
    events.flip();
    stepWorld(-1);                                 // every body is a record: no room's surface is seen
    eco.step(env);
    population.stepAbstract(env.tick % ABSTRACT_EVERY, env);
  };
  /** The events of the gap are dropped, not replayed (ENGINE.md 5.3): both lists emptied. */
  const dropEvents = () => { events.flip(); events.flip(); };

  /** The hold after a death starts (PF7): every real body becomes a record now, and the world
   *  will run to the next low slack in shares over the hold. */
  const startSkip = () => {
    population.abstractAll(env);
    skipTarget = nextLowSlack();
  };
  /** One hold tick's share: what is left over the hold ticks still to run (this one included),
   *  rounded up, so the skip ends on the last hold tick and every share is within one tick of
   *  the others. A count, never a clock: the same ticks in Node and in the browser. */
  const skipShare = () => {
    const holdLeft = Math.max(1, DEATH_HOLD - deadTicks);
    const left = skipTarget - env.tick;
    const n = Math.ceil(left / holdLeft);
    for (let k = 0; k < n && env.tick < skipTarget; k++) skipTick();
    dropEvents();
  };

  const revive = (): number => {
    if (skipTarget >= 0) {
      while (env.tick < skipTarget) skipTick();
      dropEvents();
      skipTarget = -1;
    } else sim.skipTo(nextLowSlack());
    const [wx, wy] = denWorldPoint(def, player.wakeDen);
    const room = Math.max(0, Math.min(ROOM_COUNT - 1, Math.floor(wy / H) * MAP_COLS + Math.floor(wx / W)));
    const from = view.room;
    viewHeld = false;
    setView(room);
    player.wake(wx, wy, WAKE_RESERVE);
    syncPlayerRecord();
    deadTicks = 0;
    if (from !== room) events.emit({ kind: 'room', from, to: room });
    population.retarget(env);
    return env.tick;
  };

  /** Contracts `Sim.attachView` (PF1): the visible room's bake, attached and pinned. */
  const attachView = (): RoomBake => {
    const room = view.room;
    const bake = bakery.ensure(room);
    if (light.attached !== room) {
      light.attach(room, bake);
      bakery.pin(room);
      eco.sproutsLit(room, bake);                  // EB8 / R13: a colony seeded there counts once its group is solved in this bake
    }
    return bake;
  };

  const sim: WorldSim = {
    env, player, population, clock, seed: rng.seed, bakery, movers,
    attachView,
    get skipLeft() { return skipTarget >= 0 ? Math.max(0, skipTarget - env.tick) : 0; },   // PF7: spread over the hold
    order(id: number, order: CreatureOrder | null) {
      if (id > 0 && id < store.high && store.alive[id]) store.order[id] = order;
    },
    setView,
    holdView(room: number | null) {
      viewHeld = room !== null;
      if (room !== null) setView(room);
    },
    get godmode() { return player.god; },
    set godmode(on: boolean) {
      player.god = on;
      population.sparePlayer = on;
      if (on && !player.view.alive) {
        // a skip in progress stops where it is: the world goes on from that tick, and the next
        // tick's retarget makes the visible room's records bodies again
        player.view.alive = true; player.view.reserve = 1; deadTicks = 0; skipTarget = -1; syncPlayerRecord();
      }
    },
    get deadTicks() { return deadTicks; },
    nextLowSlack,
    revive,
    tick(input: Input) {
      if (VIEW_BAKE) attachView();                 // R13: a room is never ticked before its bake is attached
      // 9 (continued). The hold after a death (RULINGS R4, R13; PF7): no player, no real bodies,
      // no events; each tick runs a share of the skip to the next low slack, so no frame carries
      // all of it, and the last hold tick wakes the player.
      if (skipTarget >= 0) {
        skipShare();
        if (++deadTicks >= DEATH_HOLD) revive();
        return;
      }
      // 0. last tick's events become events.now
      events.flip();
      // 1. clock ('beat', 'knock', 'ebb'); 2. movers; 3. water: a room whose bodies changed (a
      // level crossed a tile row, a door moved) drops its nav fields
      stepWorld(view.room);
      // 4. room slot: growth for room r; the coarse step if r is not visible
      const r = env.tick % ABSTRACT_EVERY;
      eco.step(env);
      if (r !== view.room) population.stepAbstract(r, env);
      // 5. player
      player.update(input, env);
      syncPlayerRecord();
      // 6. real creatures
      population.stepReal(env);
      // 7. view: the head 2 px or more outside the visible room moves it
      const hx = player.view.wx, hy = player.view.wy;
      if (!viewHeld && (hx <= view.ox - CUT_PX || hx >= view.ox + W + CUT_PX || hy <= view.oy - CUT_PX || hy >= view.oy + H + CUT_PX)) {
        const col = Math.max(0, Math.min(MAP_COLS - 1, Math.floor(hx / W)));
        const row = Math.max(0, Math.min(MAP_ROWS - 1, Math.floor(hy / H)));
        const to = row * MAP_COLS + col;
        if (to !== view.room) {
          const from = view.room;
          setView(to);
          events.emit({ kind: 'room', from, to });
        }
      }
      // 8. real and abstract switching
      population.retarget(env);
      // 9. death (RULINGS R4): the picture holds 2 s on the body while the world skips to the next
      // low slack in shares (above), then the player wakes
      if (player.view.alive) deadTicks = 0;
      else if (deadTicks === 0) { deadTicks = 1; startSkip(); }
    },
    hash() {
      let h = FNV_OFFSET;
      h = fnvStr(h, 'eb1');
      h = fnvNum(h, env.tick);
      const t = clock.tide;
      h = fnvNum(h, t.cycle); h = fnvNum(h, t.t); h = fnvNum(h, t.level); h = fnvNum(h, t.phase);
      h = fnvNum(h, clock.offset); h = fnvNum(h, clock.beatPhase); h = fnvNum(h, t.pinned ? 1 : 0);
      for (const id of doorIds) h = fnvNum(h, world.doorOpen(id) ? 1 : 0);
      h = fnvNum(h, view.room);
      for (let r = 0; r < ROOM_COUNT; r++) {
        const rw = w.room(r);
        h = fnvArr(h, rw.level, MAX_BODIES, 4);
        h = fnvArr(h, rw.lineY, W, 2);
        h = fnvArr(h, rw.body, COLS * ROWS, 1);
      }
      const v = player.view;
      h = fnvNum(h, v.wx); h = fnvNum(h, v.wy); h = fnvNum(h, v.glow); h = fnvNum(h, v.reserve);
      h = fnvNum(h, (v.alive ? 1 : 0) | (v.inWater ? 2 : 0) | (v.sneaking ? 4 : 0) | (v.still ? 8 : 0) | (v.sheltered ? 16 : 0));
      const n = store.high;
      h = fnvNum(h, n);
      h = fnvArr(h, store.alive, n, 1); h = fnvArr(h, store.real, n, 1); h = fnvArr(h, store.species, n, 1);
      h = fnvArr(h, store.seed, n, 4); h = fnvArr(h, store.rng, n, 4);
      h = fnvArr(h, store.x, n, 4); h = fnvArr(h, store.y, n, 4); h = fnvArr(h, store.vx, n, 4); h = fnvArr(h, store.vy, n, 4);
      h = fnvArr(h, store.facing, n, 1); h = fnvArr(h, store.behaviour, n, 1); h = fnvArr(h, store.hold, n, 2);
      h = fnvArr(h, store.hunger, n, 4); h = fnvArr(h, store.fear, n, 4); h = fnvArr(h, store.rest, n, 4);
      h = fnvArr(h, store.reserve, n, 4); h = fnvArr(h, store.glow, n, 4);
      h = fnvArr(h, store.target, n, 2); h = fnvArr(h, store.home, n, 2); h = fnvArr(h, store.node, n, 2);
      h = fnvArr(h, store.timer, n, 4);
      h = fnvArr(h, eco.biomass, eco.biomass.length, 4);
      for (const node of nav.nodes) for (let s = 1; s < SPECIES_COUNT; s++) h = fnvNum(h, eco.count(node.room, node.id, s as SpeciesId));
      // Streams: the world stream only. The cosmetic stream is advanced by rendering, which a
      // Node run never does, so it is left out (ENGINE.md 5.1 rule 3).
      h = fnvNum(h, rng.world.state);
      return h.toString(16).padStart(8, '0');
    },
    save(): SaveState {
      const doors: Record<string, boolean> = {};
      for (const id of doorIds) doors[id] = world.doorOpen(id);
      const creatures: number[] = [];
      for (let i = 1; i < store.high; i++) {
        if (!store.alive[i]) continue;
        creatures.push(store.species[i], store.seed[i], store.rng[i], store.x[i], store.y[i], store.hunger[i],
          store.fear[i], store.rest[i], store.reserve[i], store.home[i], store.node[i]);
      }
      const census: number[] = [];
      for (const node of nav.nodes) for (let s = 1; s < SPECIES_COUNT; s++) {
        const c = eco.count(node.room, node.id, s as SpeciesId);
        if (c) census.push(node.id, s, c);
      }
      return {
        version: 1, seed: rng.seed, tick: env.tick, doors,
        clockOffset: clock.offset, worldRng: rng.world.state, wakeDen: player.wakeDen,
        secrets: 0,                                            // round 2: one bit per secret found
        player: { wx: player.view.wx, wy: player.view.wy, glow: player.view.glow, reserve: player.view.reserve },
        biomass: Array.from(eco.biomass), creatures, census,
      };
    },
    load(s: SaveState) {
      // Round 2 completes this (creature records go through population once it can spawn).
      // Round 2: restore clockOffset, worldRng, wakeDen and secrets (now in SaveState). Until then a
      // load continues from `tick` with the start offset, and the world stream restarts from the seed.
      skipTarget = -1;                             // a load ends a death skip in progress
      clock.setTick(s.tick);
      env.tick = s.tick;
      for (const id of doorIds) world.setDoor(id, !!s.doors[id]);
      eco.biomass.set(s.biomass.slice(0, eco.biomass.length));
      player.place(s.player.wx, s.player.wy);
      player.view.glow = s.player.glow;
      player.view.reserve = s.player.reserve;
      syncPlayerRecord();
      setView(Math.max(0, Math.min(ROOM_COUNT - 1,
        Math.floor(s.player.wy / H) * MAP_COLS + Math.floor(s.player.wx / W))));
      w.refill();
    },
    skipTo(tick: number) {
      // After a death (RULINGS R4; ENGINE.md 5.3). Every real body becomes abstract first; then
      // the clock, movers, water, growth and the coarse step of every room, the visible one
      // included, with no player and no real bodies, one tick at a time so beats, knocks and
      // tide jitter stay the world stream's. Events of the gap are dropped, not replayed: the
      // bus is flipped every tick and emptied at the end.
      // tick() itself spreads the same steps over the hold (skipShare); this runs them all now.
      if (VIEW_BAKE) attachView();
      population.abstractAll(env);
      while (env.tick < tick) skipTick();
      dropEvents();
    },
  };
  return sim;
}
