// The creature store and the population: real and abstract switching, the census becoming
// individuals and back, the real step, deaths and drawing (ENGINE.md 3.1, 3.2, 4.4 item 5, 5.2).
// Owner: ecosystem (assignment 10). Node-safe, erasable syntax, no allocation per tick.
//
// Levels of detail (5.2). Real: a record with a registered species def whose body is within
// `radius + 16` px of the visible room (it leaves beyond `radius + 48`): `enter()`, then
// `sense()` every SENSE_EVERY ticks staggered by index and `update()` every tick. Abstract
// record: `abstractStep()` in its room's slot (tick % 12, dt 0.2 s). Count: Floats and Studs
// off-screen are numbers per nav node (growth.ts); when their species has a def, the visible
// room's counts become individuals at their nodes (seeded by hash(world seed, room, node, k),
// reserves spread round the mean) and go back to the nearest node's count when the view leaves.
// A species with no def yet runs the plain rules of eco/abstract.ts everywhere, the visible room
// included (on its slot), and is never drawn. Never more than 2 hunters real in one room: a
// third stays abstract (it waits at the exit node, CREATURES.md 4.1).
// Deaths. `kill(i, by)` emits 'death'. A body that dies uneaten (by = -1) and the player's body
// always (RULINGS R4) leave a light-fall.
import {
  ABSTRACT_EVERY, H, MAP_COLS, MAX_CREATURES, MAX_DRAWN, MAX_DYN_PIXELS, SENSE_EVERY, SPECIES, SPECIES_COUNT, W,
  type BodyType, type CreatureStore, type DrawEnv, type Population, type SimEnv, type SpeciesDef, type SpeciesId, type SpeciesRegistry,
} from '../contracts';
import { hashU32 } from '../core/rng';
import { createAbstract, type Abstract } from './abstract';
import { BODY_OF, COUNTED } from './director';
import { isEcoEcology, type EcoEcology } from './growth';
import { isEcoNav, type EcoNav } from './nav';

const FALL_PX = [24, 12, 8, 16, 24, 24, 24];
const HUNTER = (s: number) => s === SPECIES.TURNKEY || s === SPECIES.LINTEL || s === SPECIES.SHUTTER;
const ENTER_MARGIN = 16, LEAVE_MARGIN = 48;

export interface EcoPopulation extends Population {
  readonly abstract: Abstract;
  /** Debug god mode: kill(0, ...) does nothing. */
  sparePlayer: boolean;
  /** Every real body becomes abstract (leave(), counted species back into their node's count),
   *  and the visible room's census is realised again at the next retarget. Sim.skipTo runs this
   *  first (RULINGS R4: no real bodies across the gap). */
  abstractAll(env: SimEnv): void;
}

export function createPopulation(reg: SpeciesRegistry): EcoPopulation {
  const N = MAX_CREATURES;
  let env: SimEnv | null = null;
  const abs = createAbstract();
  const store: CreatureStore = {
    high: 1,
    alive: new Uint8Array(N), real: new Uint8Array(N), species: new Uint8Array(N),
    seed: new Uint32Array(N), rng: new Uint32Array(N),
    x: new Float32Array(N), y: new Float32Array(N), vx: new Float32Array(N), vy: new Float32Array(N),
    facing: new Int8Array(N).fill(1), behaviour: new Uint8Array(N), hold: new Uint16Array(N),
    hunger: new Float32Array(N), fear: new Float32Array(N), rest: new Float32Array(N), reserve: new Float32Array(N),
    glow: new Float32Array(N), target: new Int16Array(N).fill(-1), home: new Int16Array(N).fill(-1),
    node: new Int16Array(N).fill(-1), timer: new Float32Array(N),
    sim: new Array(N).fill(null), rig: new Array(N).fill(null),
    order: new Array(N).fill(null),                       // debug orders (Sim.order): null in play
    spawn(species: SpeciesId, wx: number, wy: number, seed: number): number {
      if (species === SPECIES.PLAYER) return -1;
      let i = -1;
      for (let k = 1; k < store.high; k++) if (!store.alive[k]) { i = k; break; }
      if (i < 0) { if (store.high >= N) return -1; i = store.high++; }
      store.alive[i] = 1; store.real[i] = 0; store.species[i] = species;
      store.seed[i] = seed >>> 0; store.rng[i] = hashU32(seed, i, 0x5eed1);
      store.x[i] = wx; store.y[i] = wy; store.vx[i] = 0; store.vy[i] = 0;
      store.facing[i] = (seed & 1) ? 1 : -1; store.behaviour[i] = 0; store.hold[i] = 0;
      store.hunger[i] = 0.3; store.fear[i] = 0; store.rest[i] = 0; store.reserve[i] = 0.6; store.glow[i] = 0;
      store.target[i] = -1; store.home[i] = -1; store.node[i] = -1; store.timer[i] = 0;
      store.sim[i] = null; store.rig[i] = null; store.order[i] = null;
      return i;
    },
    kill(i: number, by: number) {
      if (i < 0 || i >= store.high || !store.alive[i]) return;
      if (i === 0 && pop.sparePlayer) return;
      store.alive[i] = 0;
      if (i !== 0) { store.real[i] = 0; store.sim[i] = null; store.rig[i] = null; }
      const sp = store.species[i];
      if (env) {
        env.events.emit({ kind: 'death', id: i, species: sp, wx: store.x[i], wy: store.y[i], by });
        if (by === -1 || i === 0) env.eco.lightFall(store.x[i], store.y[i], FALL_PX[sp] ?? 8);
      }
      while (store.high > 1 && !store.alive[store.high - 1]) store.high--;
    },
  };
  store.alive[0] = 1;
  store.real[0] = 1;
  store.species[0] = SPECIES.PLAYER;

  const defOf = (i: number): SpeciesDef | undefined => reg.defs[store.species[i]];
  const roomOf = (wx: number, wy: number) => {
    const c = Math.floor(wx / W), r = Math.floor(wy / H);
    return c < 0 || r < 0 || c >= MAP_COLS || r >= 3 ? -1 : r * MAP_COLS + c;
  };
  const outside = (e: SimEnv, wx: number, wy: number) => {
    const v = e.view;
    return Math.max(v.ox - wx, wx - (v.ox + W), v.oy - wy, wy - (v.oy + H), 0);
  };

  /* ---------- the coarse step of one room ---------- */
  const stepRoom = (room: number, e: SimEnv, visible: boolean) => {
    if (room < 0 || !isEcoEcology(e.eco) || !isEcoNav(e.nav)) return;
    const eco: EcoEcology = e.eco, nav: EcoNav = e.nav;
    const dt = ABSTRACT_EVERY / 60;
    for (let s = 1; s < SPECIES_COUNT; s++) {
      if (!COUNTED(s)) continue;
      const def = reg.defs[s];
      if (def) { if (!visible && def.abstractCount) def.abstractCount(room, e, dt); else if (!visible) abs.countStep(room, s, e, eco, nav, dt); }
      else abs.countStep(room, s, e, eco, nav, dt);
    }
    for (let i = 1; i < store.high; i++) {
      if (!store.alive[i] || store.real[i]) continue;
      if (roomOf(store.x[i], store.y[i]) !== room) continue;
      const def = defOf(i);
      if (def) { if (!visible) def.abstractStep(i, e, dt); }
      else if (!COUNTED(store.species[i])) abs.recordStep(i, e, eco, nav, dt);
    }
  };

  /* ---------- census <-> individuals ---------- */
  const px = new Float32Array(2);
  const anchorPx = (nav: EcoNav, node: number, body: BodyType) => {
    const n = nav.nodes[node], t = nav.anchor(node, body);
    if (t >= 0) {
      px[0] = ((n.room % MAP_COLS) * 64 + (t % 64)) * 5 + 2.5;
      px[1] = (Math.floor(n.room / MAP_COLS) * 36 + Math.floor(t / 64)) * 5 + 2.5;
    } else { px[0] = n.tx * 5 + 2.5; px[1] = n.ty * 5 + 2.5; }
  };
  let lastView = -1, lastRealised = -1;
  const realise = (e: SimEnv, eco: EcoEcology, nav: EcoNav, room: number) => {
    // the first realise of a view keeps the old seeds; later arrivals mix in the tick so two bodies
    // made from one node at different times do not share a seed
    const salt = room === lastRealised ? hashU32(e.rng.seed, e.tick, 0x4ea1) : e.rng.seed;
    lastRealised = room;
    for (let s = 1; s < SPECIES_COUNT; s++) {
      const def = reg.defs[s];
      if (!COUNTED(s) || !def) continue;
      for (const id of eco.table.byRoom[room]) {
        const ci = id * SPECIES_COUNT + s;
        const c = eco.counts[ci], mean = eco.reserves[ci];
        let made = 0;
        for (let k = 0; k < c; k++) {
          anchorPx(nav, id, BODY_OF[s] as BodyType);
          const seed = hashU32(salt, room * 1024 + id, k);
          const i = store.spawn(s as SpeciesId, px[0], px[1], seed);
          if (i < 0) break;
          const spread = ((seed >>> 8) / 16777216 - 0.5) * 0.2;
          store.reserve[i] = Math.max(0, Math.min(1, mean + spread));
          store.hunger[i] = 1 - store.reserve[i];
          store.node[i] = id; store.home[i] = id;
          store.real[i] = 1;
          def.enter(i, e);
          made++;
        }
        eco.counts[ci] = c - made;
        if (eco.counts[ci] <= 0) { eco.counts[ci] = 0; eco.reserves[ci] = 0; }
      }
    }
  };
  const countBack = (eco: EcoEcology, nav: EcoNav, i: number) => {
    const s = store.species[i];
    const node = nav.nearest(store.x[i], store.y[i], BODY_OF[s] as BodyType);
    if (node >= 0) {
      const ci = node * SPECIES_COUNT + s, c = eco.counts[ci];
      eco.reserves[ci] = (eco.reserves[ci] * c + store.reserve[i]) / (c + 1);
      eco.counts[ci] = c + 1;
    }
    store.alive[i] = 0; store.real[i] = 0; store.sim[i] = null; store.rig[i] = null;
    while (store.high > 1 && !store.alive[store.high - 1]) store.high--;
  };

  const order = new Int16Array(N), dist = new Float32Array(N);

  const pop: EcoPopulation = {
    store,
    abstract: abs,
    sparePlayer: false,
    abstractAll(e) {
      env = e;
      const eco = isEcoEcology(e.eco) ? e.eco : null, nav = isEcoNav(e.nav) ? e.nav : null;
      for (let i = 1; i < store.high; i++) {
        if (!store.alive[i] || !store.real[i]) continue;
        const def = defOf(i);
        if (def) def.leave(i, e);
        store.real[i] = 0; store.sim[i] = null; store.rig[i] = null;
        if (COUNTED(store.species[i]) && eco && nav) countBack(eco, nav, i);
      }
      lastView = -1; lastRealised = -1;
    },
    stepReal(e) {
      env = e;
      for (let i = 1; i < store.high; i++) {
        if (!store.alive[i] || !store.real[i]) continue;
        const def = defOf(i);
        if (!def) continue;
        if ((i + e.tick) % SENSE_EVERY === 0) def.sense(i, e);
        def.update(i, e);
      }
      // species with no def yet keep their plain rules in the visible room, on its slot
      if (e.tick % ABSTRACT_EVERY === e.view.room) stepRoom(e.view.room, e, true);
    },
    stepAbstract(room, e) {
      env = e;
      stepRoom(room, e, false);
    },
    retarget(e) {
      env = e;
      if (!isEcoEcology(e.eco) || !isEcoNav(e.nav)) return;
      const eco = e.eco, nav = e.nav;
      // Counts that land in the visible room (the opening stock, a release, a neighbour's migration)
      // become individuals at once, not only when the view changes rooms.
      if (e.view.room !== lastView) { lastView = e.view.room; lastRealised = -1; }
      realise(e, eco, nav, e.view.room);
      let hunters = 0;
      for (let i = 1; i < store.high; i++) if (store.alive[i] && store.real[i] && HUNTER(store.species[i])) hunters++;
      for (let i = 1; i < store.high; i++) {
        if (!store.alive[i]) continue;
        const def = defOf(i);
        if (!def) continue;
        const d = outside(e, store.x[i], store.y[i]);
        const counted = COUNTED(store.species[i]);
        if (store.real[i]) {
          if (d > def.radius + LEAVE_MARGIN) {
            def.leave(i, e);
            store.real[i] = 0; store.sim[i] = null; store.rig[i] = null;
            if (HUNTER(store.species[i])) hunters--;
            if (counted) countBack(eco, nav, i);
          }
        } else if (counted) {
          if (d <= def.radius + ENTER_MARGIN) { store.real[i] = 1; def.enter(i, e); }   // e.g. a debug spawn in view
          else countBack(eco, nav, i);            // an abstract individual of a counted species joins its node's count
        } else if (d <= def.radius + ENTER_MARGIN) {
          if (HUNTER(store.species[i]) && hunters >= 2) continue;
          store.real[i] = 1;
          def.enter(i, e);
          if (HUNTER(store.species[i])) hunters++;
        }
      }
    },
    animate(de: DrawEnv) {
      for (let i = 1; i < store.high; i++) {
        if (!store.alive[i] || !store.real[i]) continue;
        const def = defOf(i);
        if (def) def.animate(i, de);
      }
    },
    draw(de: DrawEnv) {
      const p = de.sim.player;
      let n = 0;
      for (let i = 1; i < store.high; i++) {
        if (!store.alive[i] || !store.real[i] || !defOf(i)) continue;
        order[n] = i;
        dist[i] = (store.x[i] - p.wx) * (store.x[i] - p.wx) + (store.y[i] - p.wy) * (store.y[i] - p.wy);
        n++;
      }
      // nearest first, keep MAX_DRAWN; then back to front by draw order (farther first within one)
      for (let a = 1; a < n; a++) { const v = order[a]; let b = a - 1; while (b >= 0 && dist[order[b]] > dist[v]) { order[b + 1] = order[b]; b--; } order[b + 1] = v; }
      if (n > MAX_DRAWN) n = MAX_DRAWN;
      const key = (i: number) => (defOf(i)?.drawOrder ?? 0) * 1e7 - Math.min(dist[i], 9e6);
      for (let a = 1; a < n; a++) { const v = order[a], kv = key(v); let b = a - 1; while (b >= 0 && key(order[b]) > kv) { order[b + 1] = order[b]; b--; } order[b + 1] = v; }
      for (let k = 0; k < n; k++) {
        if (de.layer.count >= MAX_DYN_PIXELS) break;
        const i = order[k];
        defOf(i)!.draw(i, de);
      }
    },
  };
  return pop;
}

