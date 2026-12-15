// The creature store and the population: real and abstract switching, the census becoming
// individuals and back, the real step, deaths and drawing (ENGINE.md 3.1, 3.2, 4.4 item 5, 5.2).
// Owner: ecosystem (assignment 10). Node-safe, erasable syntax, no allocation per tick.
//
// Levels of detail (5.2). Real: a record with a registered species def whose body is within
// `radius + 16` px of the visible room (it leaves beyond `radius + 48`): `enter()`, then
// `sense()` every SENSE_EVERY ticks staggered by index and `update()` every tick. Abstract
// record: `abstractStep()` in its room's slot (tick % 12, dt 0.2 s), in the visible room as well
// when the record is not shown there. Count: Floats and Studs off-screen are numbers per nav node
// (growth.ts); the visible room's counts are stepped by the species' `abstractCount` on its slot
// too (what is left of them after the cut).
// Counts become bodies (RULINGS R13, EB5, CM7), spread over their species' own places, never
// stacked on a node's anchor: Studs on dry back-plane tiles near their node, two tiles apart from
// every other Stud; Floats along their pool's line at RAFT.SPACING, at most `poolCap` bodies a
// pool (R12), the rest staying counted; a Lintel record where it stands. A room shows one Lintel
// (R13): another record there stays abstract and waits. At a cut the whole room is realised; a
// count that arrives while the room is on screen (a migration, a release, a birth) comes in at
// the nearest exit its body can use, or waits for the next cut. When the view leaves a room its
// bodies' places are kept for MEMO_S seconds: coming back within that time puts them back where
// they were (seeds and reserves too) as long as their node still holds them.
// A species with no def yet runs the plain rules of eco/abstract.ts everywhere, the visible room
// included (on its slot), and is never drawn. Never more than 2 hunters real in one room.
// Deaths. `kill(i, by)` emits 'death'. A body that dies uneaten (by = -1) and the player's body
// always (RULINGS R4) leave a light-fall.
import {
  ABSTRACT_EVERY, BODY, COLS, DT, H, MAP_COLS, MAX_CREATURES, MAX_DRAWN, MAX_DYN_PIXELS, RAFT, ROOM_COUNT, ROWS, SENSE_EVERY, SPECIES, SPECIES_COUNT, TILE, W,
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
const MEMO_S = 30;                                  // seconds a room remembers where its bodies were
const MEMO_MAX = 64;                                // places remembered per room
const RAFT_GAP = 60;                                // px of open line between rafts put down at a cut (R16)
const RAFT_MOST = 4;                               // a raft put down at a cut holds two to four Floats (R16)
/** R16: an abstract Lintel record on its way to a goal outside `room` (a wade or the walk home:
 *  its target; the walk to the roost: the roost). species/lintel.ts's behaviour ids: WADE 4,
 *  ROOST 5, DOWN 6. */
function lintelPassing(e: SimEnv, i: number, room: number): boolean {
  const st = e.store, b = st.behaviour[i];
  const g = b === 4 || b === 6 ? st.target[i] : b === 5 ? e.nav.roosts(SPECIES.LINTEL)[0] ?? -1 : -1;
  return g >= 0 && e.nav.nodes[g].room !== room;
}
const STUD_REACH = 8;                               // tiles from its node a realised Stud may sit
const ARRIVE_PX = 12;                               // an arrival is first seen this close to an edge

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
      // the visible room's counts are what its cut left counted (a pool over its capacity): they
      // follow the same rule as everywhere else (interfaces 3)
      if (def) { if (def.abstractCount) def.abstractCount(room, e, dt); else if (!visible) abs.countStep(room, s, e, eco, nav, dt); }
      else abs.countStep(room, s, e, eco, nav, dt);
    }
    for (let i = 1; i < store.high; i++) {
      if (!store.alive[i] || store.real[i]) continue;
      if (roomOf(store.x[i], store.y[i]) !== room) continue;
      const def = defOf(i);
      // a record the visible room does not show (the second Lintel) waits, but it lives on
      if (def) { if (!visible || !COUNTED(store.species[i])) def.abstractStep(i, e, dt); }
      else if (!COUNTED(store.species[i])) abs.recordStep(i, e, eco, nav, dt);
    }
  };

  /* ---------- census <-> individuals ---------- */
  const px = new Float32Array(2);
  const span = new Int16Array(3);
  let lastView = -1;
  // where the visible room's counts stood after the last realise, per species: an increase is an
  // arrival (interfaces 13)
  const held = new Float32Array(SPECIES_COUNT);
  // memory of each room's bodies when the view left it
  const memoN = new Int16Array(ROOM_COUNT), memoTick = new Int32Array(ROOM_COUNT).fill(-1e9);
  const memoSp = new Uint8Array(ROOM_COUNT * MEMO_MAX), memoNode = new Int16Array(ROOM_COUNT * MEMO_MAX);
  const memoX = new Float32Array(ROOM_COUNT * MEMO_MAX), memoY = new Float32Array(ROOM_COUNT * MEMO_MAX);
  const memoSeed = new Uint32Array(ROOM_COUNT * MEMO_MAX), memoRes = new Float32Array(ROOM_COUNT * MEMO_MAX);
  const cand = new Int32Array(COLS * ROWS);           // candidate tiles, packed (score << 12 | tile)

  const roomCount = (eco: EcoEcology, room: number, s: number): number => {
    let n = 0;
    const ids = eco.table.byRoom[room];
    for (let k = 0; k < ids.length; k++) n += eco.counts[ids[k] * SPECIES_COUNT + s];
    return n;
  };

  /** Make one body of counted species s from node `id` at (x, y); false when the store is full. */
  const make = (e: SimEnv, eco: EcoEcology, s: number, id: number, x: number, y: number, seed: number, reserve: number): boolean => {
    const def = reg.defs[s];
    if (!def) return false;
    const i = store.spawn(s as SpeciesId, x, y, seed);
    if (i < 0) return false;
    store.reserve[i] = reserve < 0 ? 0 : reserve > 1 ? 1 : reserve;
    store.hunger[i] = 1 - store.reserve[i];
    store.node[i] = id; store.home[i] = id;
    store.real[i] = 1;
    const ci = id * SPECIES_COUNT + s;
    eco.counts[ci] -= 1;
    if (eco.counts[ci] <= 0) { eco.counts[ci] = 0; eco.reserves[ci] = 0; }
    def.enter(i, e);
    return true;
  };

  /** A Stud's place near node `id`: a back-plane tile it may hold, reached from the node over dry
   *  ground (any clamp-legal tile next to a drowned node), two tiles from every other Stud. */
  const studPlace = (nav: EcoNav, room: number, id: number, seed: number): boolean => {
    const a = nav.anchor(id, BODY.CRAWLER);
    if (a < 0) return false;
    const ax = a % COLS, ay = (a - ax) / COLS, step = nav.step;
    const wetNode = nav.depthAt(room, a, step) >= 0;
    const f = wetNode ? null : nav.field(room, BODY.CRAWLER, id);
    let n = 0;
    for (let dy = -STUD_REACH; dy <= STUD_REACH; dy++) for (let dx = -STUD_REACH; dx <= STUD_REACH; dx++) {
      const x = ax + dx, y = ay + dy;
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
      const t = y * COLS + x;
      if (!nav.legalTile(room, t, BODY.CRAWLER, step)) continue;
      const wet = nav.depthAt(room, t, step) >= 0;
      let d: number;
      if (f) { if (wet || f[t] < 0 || f[t] > STUD_REACH) continue; d = f[t]; }
      else { if (!wet) continue; d = Math.abs(dx) + Math.abs(dy); }
      // nearer first, ties broken by the body's own seed so two cuts give two different rows
      const jitter = hashU32(seed, t, 0x57d) & 3;
      cand[n++] = ((d * 4 + jitter) << 12) | t;
    }
    if (!n) return false;
    const list = cand.subarray(0, n);
    list.sort();
    const ox = (room % MAP_COLS) * W, oy = Math.floor(room / MAP_COLS) * H;
    for (let k = 0; k < n; k++) {
      const t = list[k] & 4095, x = t % COLS, y = (t - x) / COLS;
      const wx = ox + x * TILE + 2.5, wy = oy + y * TILE + 2.5;
      let free = true;
      for (let j = 1; j < store.high && free; j++) {
        if (!store.alive[j] || !store.real[j] || store.species[j] !== SPECIES.STUD) continue;
        if (Math.abs(store.x[j] - wx) < 2 * TILE && Math.abs(store.y[j] - wy) < 2 * TILE) free = false;   // R12: never 4-adjacent
      }
      if (!free) continue;
      px[0] = wx; px[1] = wy;
      return true;
    }
    return false;
  };

  /** A Float's place on node `id`'s pool line: RAFT.SPACING from every Float body on that line,
   *  as near the node's anchor as the line allows; false when the pool shows all it may (R12). */
  /** The real Floats on a line (x0..x1 at ly), sorted by x, in raftXs[0..n). */
  const raftXs = new Float64Array(64);
  let ecoRef: EcoEcology | null = null;   // the ecology of the realise() under way (floatPlace's counts)
  const lineFloats = (x0: number, x1: number, ly: number): number => {
    let n = 0;
    for (let j = 1; j < store.high && n < raftXs.length; j++) {
      if (!store.alive[j] || !store.real[j] || store.species[j] !== SPECIES.FLOAT) continue;
      if (store.x[j] < x0 - 3 || store.x[j] > x1 + 3 || Math.abs(store.y[j] - ly) > TILE + 2) continue;
      let k = n++;
      while (k > 0 && raftXs[k - 1] > store.x[j]) { raftXs[k] = raftXs[k - 1]; k--; }
      raftXs[k] = store.x[j];
    }
    return n;
  };
  /** R16's raft layout for a pool that will show `total` Floats: species/float.ts's own partition
   *  (ceil(total / RAFT_MOST) rafts, sizes as even as can be, the larger first along the line) at
   *  RAFT.SPACING inside a raft and RAFT_GAP between rafts (less where the pool is too short: the gap
   *  shrinks before the spacing), centred on the pool. The free slot nearest cx; px holds it. */
  const raftPlace = (x0: number, x1: number, ly: number, cx: number, total: number): boolean => {
    const n = lineFloats(x0, x1, ly);
    if (total < 1) return false;
    const r = Math.ceil(total / RAFT_MOST), base = Math.floor(total / r), extra = total - base * r;
    const inner = (total - r) * RAFT.SPACING;
    const gap = r > 1 ? Math.max(RAFT.SPACING, Math.min(RAFT_GAP, (x1 - x0 - inner) / (r - 1))) : 0;
    const width = inner + (r - 1) * gap;
    let sx = (x0 + x1 - width) * 0.5;
    if (sx < x0) sx = x0;
    let best = NaN, bd = Infinity, x = sx;
    for (let k = 0, q = 0; q < r; q++) {
      const size = q < extra ? base + 1 : base;
      for (let m = 0; m < size; m++, k++) {
        if (m > 0) x += RAFT.SPACING;
        if (x >= x0 - 0.5 && x <= x1 + 0.5) {
          let free = true;
          for (let j = 0; j < n && free; j++) if (Math.abs(raftXs[j] - x) < RAFT.SPACING - 1) free = false;
          if (free && Math.abs(x - cx) < bd) { bd = Math.abs(x - cx); best = x; }
        }
      }
      x += gap;
    }
    if (!(best === best)) return false;
    px[0] = best; px[1] = ly + TILE;
    return true;
  };

  /** Floats still counted on the nodes of `room` whose line is this one (row, first and last tile). */
  const span2 = new Int16Array(3);
  const countedOnLine = (nav: EcoNav, room: number, row: number, t0: number, t1: number): number => {
    const ids = nav.table.byRoom[room];
    let c = 0;
    for (let q = 0; q < ids.length; q++) {
      const k = nav.table.byRoom[room][q], ci = k * SPECIES_COUNT + SPECIES.FLOAT;
      if (ecoRef === null || ecoRef.counts[ci] < 1 || !nav.lineSpan(k, nav.step, span2)) continue;
      if (span2[0] === row && span2[1] === t0 && span2[2] === t1) c += Math.floor(ecoRef.counts[ci]);
    }
    return c;
  };

  const floatPlace = (nav: EcoNav, room: number, id: number, seed: number): boolean => {
    const step = nav.step;
    if (!nav.lineSpan(id, step, span)) return false;
    const cap = nav.poolCap(id, step);
    const ox = (room % MAP_COLS) * W, oy = Math.floor(room / MAP_COLS) * H;
    const x0 = ox + span[1] * TILE + 3, x1 = ox + (span[2] + 1) * TILE - 3, ly = oy + span[0] * TILE;
    let onLine = 0;
    for (let j = 1; j < store.high; j++) {
      if (!store.alive[j] || !store.real[j] || store.species[j] !== SPECIES.FLOAT) continue;
      if (store.x[j] >= x0 - 3 && store.x[j] <= x1 + 3 && Math.abs(store.y[j] - ly) <= TILE + 2) onLine++;
    }
    if (onLine >= cap) return false;
    nav.anchorPx(id, BODY.LINE, px);
    const cx = Math.max(x0, Math.min(x1, px[0])) + ((seed >>> 4) % 7) - 3;
    // Round 3 (R16, the Lintel and Float builder's request): Floats are put down in rafts, two to
    // four at RAFT.SPACING with RAFT_GAP px or more of open line between rafts and at most two
    // rafts a pool, so a still taken just after a cut shows rafts, not an even row. A full pool
    // shrinks the gap before the spacing (R16): the even spacing below is the last resort.
    const total = Math.min(cap, onLine + countedOnLine(nav, room, span[0], span[1], span[2]));
    if (raftPlace(x0, x1, ly, cx, total)) return true;
    // try the anchor, then outward along the line at RAFT.SPACING, alternating sides
    for (let k = 0; k < 64; k++) {
      const off = ((k + 1) >> 1) * RAFT.SPACING * (k & 1 ? 1 : -1);
      const x = cx + off;
      if (x < x0 || x > x1) { if (Math.abs(off) > x1 - x0 + RAFT.SPACING) break; continue; }
      let free = true;
      for (let j = 1; j < store.high && free; j++) {
        if (!store.alive[j] || !store.real[j] || store.species[j] !== SPECIES.FLOAT) continue;
        if (Math.abs(store.x[j] - x) < RAFT.SPACING && Math.abs(store.y[j] - ly) <= 3 * TILE) free = false;
      }
      if (!free) continue;
      px[0] = x; px[1] = ly + TILE;                 // enter() lifts it onto the line
      return true;
    }
    return false;
  };

  const place = (nav: EcoNav, s: number, room: number, id: number, seed: number): boolean =>
    s === SPECIES.STUD ? studPlace(nav, room, id, seed) : s === SPECIES.FLOAT ? floatPlace(nav, room, id, seed) : false;

  /** At a cut: the room's remembered bodies first, where they were; then every other count of
   *  the room spread over its species' places. What finds no place stays counted. */
  const realise = (e: SimEnv, eco: EcoEcology, nav: EcoNav, room: number) => {
    const salt = hashU32(e.rng.seed, e.tick, 0x4ea1);
    ecoRef = eco;
    if (e.tick - memoTick[room] <= MEMO_S / DT) {
      for (let m = 0; m < memoN[room]; m++) {
        const k = room * MEMO_MAX + m, s = memoSp[k];
        let id = memoNode[k];
        if (!reg.defs[s]) continue;
        if (eco.counts[id * SPECIES_COUNT + s] < 1) {
          // the count rules moved it a node over while the view was away: the nearest node of the
          // room that still holds one of its kind gives it back
          const ids = eco.table.byRoom[room], body = BODY_OF[s] as BodyType;
          let bd = Infinity;
          id = -1;
          for (let q = 0; q < ids.length; q++) {
            if (eco.counts[ids[q] * SPECIES_COUNT + s] < 1) continue;
            nav.anchorPx(ids[q], body, px);
            const d = Math.abs(px[0] - memoX[k]) + Math.abs(px[1] - memoY[k]);
            if (d < bd) { bd = d; id = ids[q]; }
          }
          if (id < 0) continue;
        }
        let mx = memoX[k], my = memoY[k];
        // R13, R12: a remembered Float comes back where it was only if that place is still on its
        // pool's line and RAFT.SPACING from every other Float; the tide may have moved the line or
        // the count rules put two on one spot while the view was away. Else it takes its pool's
        // next free place along the line (a stranded Float on a dry ledge keeps its place).
        if (s === SPECIES.FLOAT && nav.lineSpan(id, nav.step, span)) {
          const ly = Math.floor(room / MAP_COLS) * H + span[0] * TILE;
          let bad = Math.abs(my - ly) > TILE + 2 && my > ly;
          for (let j = 1; j < store.high && !bad; j++) {
            if (!store.alive[j] || !store.real[j] || store.species[j] !== SPECIES.FLOAT) continue;
            if (Math.abs(store.x[j] - mx) < RAFT.SPACING && Math.abs(store.y[j] - my) <= 3 * TILE) bad = true;
          }
          if (bad && floatPlace(nav, room, id, memoSeed[k])) { mx = px[0]; my = px[1]; }
        }
        make(e, eco, s, id, mx, my, memoSeed[k], memoRes[k]);
      }
    }
    memoN[room] = 0; memoTick[room] = -1e9;
    for (let s = 1; s < SPECIES_COUNT; s++) {
      const def = reg.defs[s];
      if (!COUNTED(s) || !def) continue;
      const ids = eco.table.byRoom[room];
      // round robin over the room's nodes, so a pool's capacity is shared and no node empties first
      for (let pass = 0; pass < 64; pass++) {
        let any = false;
        for (let q = 0; q < ids.length; q++) {
          const id = ids[q], ci = id * SPECIES_COUNT + s;
          if (eco.counts[ci] < 1) continue;
          const seed = hashU32(salt, room * 1024 + id, pass);
          if (!place(nav, s, room, id, seed)) continue;
          const spread = ((seed >>> 8) / 16777216 - 0.5) * 0.2;
          if (make(e, eco, s, id, px[0], px[1], seed, eco.reserves[ci] + spread)) any = true;
        }
        if (!any) break;
      }
      held[s] = roomCount(eco, room, s);
    }
  };

  /** Between cuts: counts that arrived in the visible room come in at an exit near their node,
   *  if their body can use one; else they wait, counted, for the next cut. */
  const arrive = (e: SimEnv, eco: EcoEcology, nav: EcoNav, room: number) => {
    for (let s = 1; s < SPECIES_COUNT; s++) {
      if (!COUNTED(s) || !reg.defs[s]) continue;
      const now = roomCount(eco, room, s);
      if (now <= held[s]) { held[s] = now; continue; }
      let extra = now - held[s];
      const ids = eco.table.byRoom[room], body = BODY_OF[s] as BodyType, step = nav.step;
      for (let q = 0; q < ids.length && extra > 0; q++) {
        const id = ids[q], ci = id * SPECIES_COUNT + s;
        if (eco.counts[ci] < 1) continue;
        // the exit of this room nearest the node whose own anchor its body may use
        let ex = -1, bd = Infinity;
        for (let m = 0; m < ids.length; m++) {
          const x = ids[m], n = nav.nodes[x];
          if (n.kind !== 'exit' || n.link < 0) continue;
          const t = nav.anchor(x, body);
          if (t < 0 || !nav.legalTile(room, t, body, step)) continue;
          if (s === SPECIES.FLOAT && nav.depthAt(room, t, step) < 0) continue;
          const d = Math.abs(n.tx - nav.nodes[id].tx) + Math.abs(n.ty - nav.nodes[id].ty);
          if (d < bd) { bd = d; ex = x; }
        }
        if (ex < 0) continue;
        nav.anchorPx(ex, body, px);
        const ox = (room % MAP_COLS) * W, oy = Math.floor(room / MAP_COLS) * H;
        // a Float comes in on the line, not at the exit's anchor: up a flooded shaft that line can
        // stand far inside the frame, and a body seen first there is a pop (CM7). It waits.
        if (s === SPECIES.FLOAT) {
          if (!nav.lineSpan(ex, step, span)) continue;
          px[1] = oy + span[0] * TILE;
        }
        const lx = px[0] - ox, ly = px[1] - oy;
        if (Math.min(lx, W - lx, ly, H - ly) > ARRIVE_PX) continue;
        let free = true;
        for (let j = 1; j < store.high && free; j++) {
          if (!store.alive[j] || !store.real[j] || store.species[j] !== s) continue;
          const gap = s === SPECIES.FLOAT ? RAFT.SPACING : 2 * TILE;
          if (Math.abs(store.x[j] - px[0]) < gap && Math.abs(store.y[j] - px[1]) < gap) free = false;
        }
        if (!free) continue;                          // the exit is busy: it waits a tick
        const seed = hashU32(e.rng.seed, e.tick, (room << 16) ^ (id << 4) ^ s);
        if (make(e, eco, s, id, px[0], px[1], seed, eco.reserves[ci])) { extra--; held[s] = Math.max(0, held[s]); }
      }
      held[s] = roomCount(eco, room, s);
      // what could not come in now is held back until the next cut
    }
  };

  const countBack = (eco: EcoEcology, nav: EcoNav, i: number) => {
    const s = store.species[i];
    const node = nav.nearest(store.x[i], store.y[i], BODY_OF[s] as BodyType);
    if (node >= 0) {
      const ci = node * SPECIES_COUNT + s, c = eco.counts[ci];
      eco.reserves[ci] = (eco.reserves[ci] * c + store.reserve[i]) / (c + 1);
      eco.counts[ci] = c + 1;
      // remember where it was, for a quick return to its room
      const room = roomOf(store.x[i], store.y[i]);
      if (room >= 0 && memoN[room] < MEMO_MAX && nav.nodes[node].room === room) {
        if (env && memoTick[room] !== env.tick) { if (env.tick - memoTick[room] > 2) memoN[room] = 0; memoTick[room] = env.tick; }
        const k = room * MEMO_MAX + memoN[room]++;
        memoSp[k] = s; memoNode[k] = node; memoX[k] = store.x[i]; memoY[k] = store.y[i];
        memoSeed[k] = store.seed[i]; memoRes[k] = store.reserve[i];
      }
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
      lastView = -1;
      for (let r = 0; r < ROOM_COUNT; r++) { memoN[r] = 0; memoTick[r] = -1e9; }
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
      // the visible room's slot: its leftover counts, its unshown records, species with no def
      if (e.tick % ABSTRACT_EVERY === e.view.room) stepRoom(e.view.room, e, true);
    },
    stepAbstract(room, e) {
      env = e;
      stepRoom(room, e, false);
    },
    retarget(e) {
      env = e;
      if (!isEcoEcology(e.eco) || !isEcoNav(e.nav)) return;
      const eco = e.eco, nav = e.nav, room = e.view.room;
      const cut = room !== lastView;
      let hunters = 0;
      for (let i = 1; i < store.high; i++) if (store.alive[i] && store.real[i] && HUNTER(store.species[i])) hunters++;
      // bodies that left the view first, so a cut remembers the old room before the new one is made
      for (let i = 1; i < store.high; i++) {
        if (!store.alive[i] || !store.real[i]) continue;
        const def = defOf(i);
        if (!def) continue;
        if (outside(e, store.x[i], store.y[i]) > def.radius + LEAVE_MARGIN) {
          def.leave(i, e);
          store.real[i] = 0; store.sim[i] = null; store.rig[i] = null;
          if (HUNTER(store.species[i])) hunters--;
          if (COUNTED(store.species[i])) countBack(eco, nav, i);
        }
      }
      if (cut) { lastView = room; realise(e, eco, nav, room); }
      else arrive(e, eco, nav, room);
      for (let i = 1; i < store.high; i++) {
        if (!store.alive[i] || store.real[i]) continue;
        const def = defOf(i);
        if (!def) continue;
        const d = outside(e, store.x[i], store.y[i]);
        if (COUNTED(store.species[i])) {
          if (d <= def.radius + ENTER_MARGIN) { store.real[i] = 1; def.enter(i, e); }   // e.g. a debug spawn in view
          else countBack(eco, nav, i);            // an abstract individual of a counted species joins its node's count
        } else if (d <= def.radius + ENTER_MARGIN) {
          if (HUNTER(store.species[i]) && hunters >= 2) continue;
          // R13: a room never shows two Lintels standing; the record with the lowest index is the
          // one shown. Round 3 (R16): a Lintel passing through, its goal in another room, is shown
          // beside the one that lives there
          const r = roomOf(store.x[i], store.y[i]);
          const pass = store.species[i] === SPECIES.LINTEL && lintelPassing(e, i, r >= 0 ? r : room) && lintelPassing(e, i, room);
          if (!pass && store.species[i] === SPECIES.LINTEL && eco.shows(r >= 0 ? r : room, SPECIES.LINTEL, i)) continue;
          if (!pass && store.species[i] === SPECIES.LINTEL && r !== room && eco.shows(room, SPECIES.LINTEL, i)) continue;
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

