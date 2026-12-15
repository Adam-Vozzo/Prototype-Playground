// window.__eb (ENGINE.md 6.1; EbDebug, contracts section 14). Owner: debug and capture
// (assignment 12). Loaded with import() only with ?debug=1 or in a dev build, so it is its own
// chunk. Only this file adds anything to `window`; Game.dispose deletes `window.__eb`.
// With &capture=1 the loop starts frozen (core/game.ts), so a script owns every tick; the HUD is
// left out of captures. With &bench=N the HUD runs the bench in the busiest room (phones, R8).
import {
  COLS, H, MAP_COLS, MAX_SITES, ROOM_COUNT, ROWS, SPECIES, SPECIES_COUNT, TILE, W, WHO,
  type CreatureInfo, type DebugView, type EbDebug, type Game, type Input, type LightSwitches, type RoomId,
  type SheetOpts, type SpeciesId, type SpeciesName, type Tier,
} from '../contracts';
import {
  awarenessOf, bench, captureMeta, flicker, maskPNG, principles, principlesPoses, roomAt, roomIdOf, roomIndexOf, sheet, snapshot, snapshotWithOverlay, waterMask,
  type BenchFull, type FlickerFull, type PoseStill, type PrinciplesOpts, type PrinciplesResult, type SheetExtra,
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
  bench(frames: number, state?: string): Promise<BenchFull>;
  /** The final picture with the overlay marks over it. */
  snapshotOverlay(scale?: number): string;
  /** Seconds into the cycle, phase and level right now; knocked: this cycle's first thud has landed. */
  tideState(): { t: number; phase: number; level: number; cycle: number; pinned: boolean; knocked: boolean };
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
  /** Round 2 (AD8): the visible room's water as the tide model holds it, and the capture mask. */
  water(): { room: RoomId; body: number[]; level: number[]; lineY: number[]; wetPixels: number; mask: string };
  /** Round 2 (WD7): a room's tiles as the player collides with them ('#' solid, '.' open, row-major), and the links. */
  tiles(room: RoomId): { room: RoomId; cols: number; rows: number; solid: string; links: object[] };
  /** Round 2: the visible room's line row per column (LINE_NONE 32767, LINE_ABOVE -32768). */
  lineY(): number[];
  /** Round 2 (EB6): what every real animal in the visible room last sensed (SimEnv.trace; the
   *  overlay's `senses` switches the trace on) and what it is doing. */
  senses(): SenseInfo[];
  /** Round 2 (EB6): the unwatched world: per room, real bodies, records and counts by species,
   *  and every nav node with its counts and records. */
  census(): CensusRoom[];
  /** Round 2 (CM8, R14): the principles sheet of one creature (MOTION.md 7). `script` holds input
   *  segments by tick: [{ at, input, ticks }]. */
  principles(o: PrinciplesOpts & { script?: { at: number; input: Partial<Input>; ticks: number }[] }): PrinciplesResult;
  /** Round 2 polish (MOTION.md 7.5): 1x greyscale key-pose stills of the last principles sheet. */
  principlesPoses(o: { ticks: number[]; labels?: string[]; rest: number; clear?: boolean }): { rest: PoseStill; poses: PoseStill[] } | null;
  /** Round 2: the sheet with a minimum crop (SheetExtra). */
  sheet(o: SheetOpts & SheetExtra): string;
  /** Round 2: this tick's events (env.events.now) as plain objects. */
  events(): { kind: string; [k: string]: unknown }[];
  /** Round 2 (EB6): the growth sites of a room (tiles), for staging the player beside food. Round 3:
   *  a bead-string's tip as the sim counts it (tipY, room px: its anchor's row plus
   *  Ecology.stringLength x (0.2 + 0.8 b), down from a soffit; the rule eco/director.ts feeds by). */
  sites(room: RoomId): { index: number; kind: string; tx: number; ty: number; biomass: number; tipY?: number; length?: number }[];
  /** Round 3 (CM1, EB6): the tidal row's crust (room tile row of RoomDef.tideHigh; growth and the
   *  knock's climb are judged against it), or -1 for a room without one. */
  crust(room: RoomId): number;
  /** Round 3 (EB6): set a creature's needs for a staged test (debug only; the species keeps
   *  updating them from there): hunger, fear, rest, each 0..1. */
  need(id: number, o: { hunger?: number; fear?: number; rest?: number }): void;
  /** Round 3 (CM1): draw the present state once with the rig trace on for creature `id` and return
   *  what its rig wrote (TRACK kinds, room px; flesh and iron px), for staging on a pose. */
  trace(id: number): { points: { kind: number; x: number; y: number }[]; flesh: number; iron: number };
  /** Round 3 (CM6): all light the sim's light field holds at a world pixel (LightField.at), for
   *  staging an animal on lit water. */
  lightAt(wx: number, wy: number): number;
  // caps(), resetStats() and attached() are in contracts.ts EbDebug since round 2's integration.
}
export interface SenseInfo {
  id: number; species: SpeciesName; wx: number; wy: number; behaviour: number; target: number;
  tick: number; range: number; axisX: number; axisY: number; coneCos: number;
  seen: number; seenA: number; heard: number; heardX: number; heardY: number; felt: number;
  hunger: number; fear: number; rest: number;
  /** Round 3 (EB6): its awareness of the player from its own memory (capture.ts awarenessOf): the
   *  ghost slot for id 0; 0 when none remembers the player; -1 for a species without ghosts. */
  playerA: number;
}
export interface CensusRoom {
  room: RoomId; real: Record<string, number>; records: Record<string, number>; counts: Record<string, number>;
  nodes: { id: number; kind: string; tx: number; ty: number; counts: Record<string, number>; records: number[] }[];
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

  let seed = game.sim.seed ?? urlSeed;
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
    order(id, order) { game.sim.order(id, order); },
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
    sheet(o: SheetOpts & SheetExtra) { return sheet(game, o, stepN); },
    flicker(frames: number, live: boolean) { return flicker(game, frames, live, stepN); },
    bench(frames: number, state?: string) { return bench(game, frames, state); },
    fault(kind) { game.fault(kind); },
    hash() { return game.sim.hash(); },
    stats() { return game.stats(); },
    meta() { return captureMeta(game, seed); },
    tideState() {
      const t = game.sim.env.clock.tide;
      return { t: t.t, phase: t.phase, level: t.level, cycle: t.cycle, pinned: t.pinned, knocked: t.knocked };
    },
    seedOf() { return seed; },
    playerState() {
      const env = game.sim.env, p = env.player;
      return {
        alive: p.alive, curled: p.curled, wakeDen: p.wakeDen, reserve: p.reserve, glow: p.glow,
        room: roomIdOf(env.view.room), deadTicks: game.sim.deadTicks, god: game.godmode,
      };
    },
    fallCount(room) {
      return game.sim.env.eco.fallCount(room === undefined ? game.sim.env.view.room : roomIndex(room));
    },
    ecoLog() {
      const out: string[] = [];
      game.sim.env.eco.log.drain(out);
      return out;
    },
    biteAt(wx, wy, r = 2) { return game.sim.env.eco.bite(wx, wy, r); },
    water() {
      const env = game.sim.env, rw = env.water.room(env.view.room);
      const m = new Uint8Array(W * H);
      waterMask(game, m);
      let wet = 0;
      for (let i = 0; i < m.length; i++) wet += m[i];
      return { room: roomIdOf(env.view.room), body: Array.from(rw.body), level: Array.from(rw.level), lineY: Array.from(rw.lineY), wetPixels: wet, mask: maskPNG(m) };
    },
    senses() {
      const env = game.sim.env, st = env.store, tr = env.trace, out: SenseInfo[] = [];
      for (let i = 1; i < st.high; i++) {
        if (!st.alive[i] || !st.real[i] || roomAt(st.x[i], st.y[i]) !== env.view.room) continue;
        out.push({
          id: i, species: NAMES[st.species[i]] ?? 'float', wx: st.x[i], wy: st.y[i], behaviour: st.behaviour[i], target: st.target[i],
          tick: tr.tick[i], range: tr.range[i], axisX: tr.axisX[i], axisY: tr.axisY[i], coneCos: tr.coneCos[i],
          seen: tr.seen[i], seenA: tr.seenA[i], heard: tr.heard[i], heardX: tr.heardX[i], heardY: tr.heardY[i], felt: tr.felt[i],
          hunger: st.hunger[i], fear: st.fear[i], rest: st.rest[i], playerA: awarenessOf(game, i, 0),
        });
      }
      return out;
    },
    census() {
      const env = game.sim.env, st = env.store, nav = env.nav, eco = env.eco;
      const rooms: CensusRoom[] = [];
      for (let r = 0; r < ROOM_COUNT; r++) rooms.push({ room: roomIdOf(r), real: {}, records: {}, counts: {}, nodes: [] });
      const byNode = new Map<number, number[]>();
      for (let i = 1; i < st.high; i++) {
        if (!st.alive[i]) continue;
        const name = NAMES[st.species[i]] ?? 'float';
        const room = rooms[roomAt(st.x[i], st.y[i])];
        if (st.real[i]) room.real[name] = (room.real[name] ?? 0) + 1;
        else { room.records[name] = (room.records[name] ?? 0) + 1; const l = byNode.get(st.node[i]) ?? []; l.push(i); byNode.set(st.node[i], l); }
      }
      for (const n of nav.nodes) {
        const counts: Record<string, number> = {};
        for (let sp = 1; sp < SPECIES_COUNT; sp++) {
          const c = eco.counts[n.id * SPECIES_COUNT + sp] || 0;
          if (c > 0) { counts[NAMES[sp]] = +c.toFixed(2); rooms[n.room].counts[NAMES[sp]] = +((rooms[n.room].counts[NAMES[sp]] ?? 0) + c).toFixed(2); }
        }
        const base = n.room;
        const tx = n.tx - (base % MAP_COLS) * COLS, ty = n.ty - Math.floor(base / MAP_COLS) * ROWS;
        rooms[n.room].nodes.push({ id: n.id, kind: n.kind, tx, ty, counts, records: byNode.get(n.id) ?? [] });
      }
      return rooms;
    },
    principles(o) {
      const script = o.script ?? [];
      return principles(game, o, stepN, (t) => { for (const s of script) if (s.at === t) game.shell.input.script(s.input, Math.max(0, s.ticks | 0)); });
    },
    principlesPoses(o) { return principlesPoses(o); },
    events() { return game.sim.env.events.now.map((e) => ({ ...e })) as { kind: string; [k: string]: unknown }[]; },
    sites(room) {
      const r = roomIndex(room), eco = game.sim.env.eco;
      return eco.sites(r).map((s) => {
        const b = eco.biomass[r * MAX_SITES + s.index];
        if (s.kind !== 'string') return { index: s.index, kind: s.kind, tx: s.tx, ty: s.ty, biomass: b };
        const length = Math.max(4, eco.stringLength(r, s.index) * (0.2 + 0.8 * Math.max(0.2, b)));
        return { index: s.index, kind: s.kind, tx: s.tx, ty: s.ty, biomass: b, length: +length.toFixed(1), tipY: +(s.ty * TILE + length).toFixed(1) };
      });
    },
    crust(room) {
      const d = game.sim.env.world.def.rooms[roomIndex(room)] as { biome?: string; tideHigh?: unknown };
      return d.biome === 'tidal' && typeof d.tideHigh === 'number' ? d.tideHigh : -1;
    },
    trace(id) {
      const mo = game.motion, env = game.sim.env;
      mo.on = true; mo.id = id;
      try {
        game.render();
        const points: { kind: number; x: number; y: number }[] = [];
        for (let k = 0; k < mo.n; k++) points.push({ kind: mo.kind[k], x: mo.x[k] - env.view.ox, y: mo.y[k] - env.view.oy });
        return { points, flesh: mo.flesh, iron: mo.iron };
      } finally { mo.on = false; mo.id = -1; }
    },
    lightAt(wx, wy) { return game.sim.env.light.at(wx, wy); },
    need(id, o) {
      const st = game.sim.env.store;
      if (id <= 0 || id >= st.high || !st.alive[id]) return;
      const c = (v: number) => Math.max(0, Math.min(1, v));
      if (o.hunger !== undefined) { st.hunger[id] = c(o.hunger); st.reserve[id] = 1 - st.hunger[id]; }
      if (o.fear !== undefined) st.fear[id] = c(o.fear);
      if (o.rest !== undefined) st.rest[id] = c(o.rest);
    },
    caps(room) {
      const r = roomIndex(room), env = game.sim.env;
      return { float: env.nav.floatCap(r, env.nav.step), stud: env.eco.roomRange(r, SPECIES.STUD)[1], lintel: 1 };
    },
    resetStats() { game.resetStats(); },
    attached() { return game.sim.env.light.attached; },
    lineY() { const env = game.sim.env; return Array.from(env.water.room(env.view.room).lineY); },
    tiles(room) {
      const r = roomIndex(room), w = game.sim.env.world;
      const gx0 = (r % MAP_COLS) * COLS, gy0 = Math.floor(r / MAP_COLS) * ROWS;
      let solid = '';
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) solid += w.solid(gx0 + x, gy0 + y, WHO.PLAYER) ? '#' : '.';
      return { room, cols: COLS, rows: ROWS, solid, links: game.sim.env.world.def.links.map((l) => ({ ...l })) };
    },
  };
  window.__eb = api;
}
