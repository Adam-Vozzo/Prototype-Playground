// The director: population clamps, restocking, the pressure valve, the opening stock, and the
// tide's log lines (CREATURES.md 4.1 and 4.2; RULINGS R6, R9).
// Owner: ecosystem (assignment 10). Node-safe, erasable syntax.
//
// Clamps (4.2 item 4) are map totals for twelve rooms: Floats 20-60, Studs 60-140, Turnkeys 2-4,
// Lintels 2-4, Shutters 2, Caisson 1. While some rooms are still solid placeholders, every clamp
// and opening stock is scaled by the share of the species' room capacity (the table of 4.1, at
// low tide) that the gridded rooms hold, a hunter keeping at least one; with all twelve rooms the
// share is 1 and the clamps are the table's. A species is stocked only when it has a lair (a home
// mark) in a gridded room and it is in play: a round-1 species (Float, Stud, Lintel, RULINGS R7)
// or one with a registered def.
//
// Under the minimum, the lair releases one at the next slack water; a dead hunter is replaced
// from its lair two tides after it died. Over the maximum nothing breeds (`noBreed`).
// Round 2 (RULINGS R13, EB1, EB2): a hunter goes only to a lair no living animal of its kind calls
// home (one Lintel per lair), never in view or in a room that already shows one; lairs are spread
// before prey is weighed, a lair with no route to the roost comes last, and the release count is
// mixed into the seed. A release the clamp does not force (the opening stock beyond the floor, a
// replacement) needs LAIR_PREY Floats in the lair's room. A hunter's lairs are `nav.lairs` (the
// Lintel's: one per tidal-row room, R13). Floats are stocked in rafts on fed lines (a string's tip
// reaches the line at some step of the tide, so none are put in the dry-hung tanks of the top row)
// and never past a room's pools' capacity; a released Float goes to the room with the most
// bead-string a raft can graze over the whole tide per Float already there, away from hunters,
// onto the raft already feeding. The director's releases are counted (R13 caps them at 8 a
// species in 20 tides; soak.mjs checks).
// Pressure valve (4.2 item 6): when the player has eaten more than 30 % of a room's grazers in
// one tide, `pressure(room)` is 0.2 for the rest of that tide.
import {
  BODY, COLS, MAP_COLS, MAX_SITES, PHASE, ROOM_COUNT, SPECIES, SPECIES_COUNT, TILE,
  type SimEnv, type SpeciesId, type WorldDef,
} from '../contracts';
import { hashU32 } from '../core/rng';
import type { EcoEcology } from './growth';
import { isEcoNav, type EcoNav, type NodeTable } from './nav';

export const CLAMP: readonly (readonly [number, number, number])[] = [
  // [min, max, opening stock] for the whole map, by SpeciesId
  [0, 0, 0],       // player
  [20, 60, 40],    // Float
  [60, 140, 100],  // Stud
  [2, 4, 3],       // Turnkey
  [2, 4, 3],       // Lintel
  [2, 2, 2],       // Shutter
  [1, 1, 1],       // Caisson
];
/** Floats a lair's room must hold for a hunter released there by choice (not by the clamp). */
export const LAIR_PREY = 3;
export const ROUND1: readonly number[] = [SPECIES.FLOAT, SPECIES.STUD, SPECIES.LINTEL];
export const COUNTED = (sp: number) => sp === SPECIES.FLOAT || sp === SPECIES.STUD;
export const BODY_OF: readonly number[] = [BODY.AMPHIBIAN, BODY.LINE, BODY.CRAWLER, BODY.ROLLER, BODY.WADER, BODY.SWIMMER, BODY.GIANT];

/** Per-room grazer ranges of CREATURES.md 4.1 (the larger of the low and high tide figures). */
export function roomRange(def: WorldDef, room: number, species: number): readonly [number, number] {
  const r = def.rooms[room];
  if (!r) return [0, 0];
  const row = Math.floor(room / MAP_COLS);
  if (species === SPECIES.STUD) return r.biome === 'den' ? [0, 2] : row === 0 ? [6, 10] : row === 1 ? [6, 12] : [8, 14];
  if (species === SPECIES.FLOAT) return r.biome === 'den' ? [0, 0] : row === 0 ? [0, 3] : row === 1 ? [3, 10] : [2, 6];
  // hunters and the giant: where they live at low tide (the r30 roost at high tide is a visit)
  if (species === SPECIES.TURNKEY) return r.biome === 'den' ? [0, 0] : [0, 1];
  if (species === SPECIES.LINTEL) return row === 1 ? [1, 1] : row === 2 ? [0, 1] : [0, 0];
  if (species === SPECIES.SHUTTER) return r.id === 'r12' || r.id === 'r22' ? [1, 1] : [0, 0];
  if (species === SPECIES.CAISSON) return row === 2 ? [0, 1] : [0, 0];
  return [0, 0];
}

export interface Director {
  readonly clampMin: Int16Array;              // by SpeciesId, as scaled for the gridded rooms
  readonly clampMax: Int16Array;
  readonly stock: Int16Array;
  readonly share: Float32Array;               // by SpeciesId: share of the map's capacity in gridded rooms
  readonly inPlay: Uint8Array;                // by SpeciesId
  readonly noBreed: Uint8Array;
  readonly lairs: readonly (readonly number[])[];   // home nodes by SpeciesId
  seeded: boolean;
  total(env: SimEnv, eco: EcoEcology, species: number): number;
  roomTotal(env: SimEnv, eco: EcoEcology, room: number, species: number): number;
  pressure(room: number): number;
  tick(env: SimEnv, eco: EcoEcology): void;
}

export function createDirector(def: WorldDef, table: NodeTable): Director {
  const clampMin = new Int16Array(SPECIES_COUNT), clampMax = new Int16Array(SPECIES_COUNT), stock = new Int16Array(SPECIES_COUNT);
  const share = new Float32Array(SPECIES_COUNT).fill(1);
  const inPlay = new Uint8Array(SPECIES_COUNT), noBreed = new Uint8Array(SPECIES_COUNT);
  const lairs: number[][] = [];
  for (let s = 0; s < SPECIES_COUNT; s++) lairs.push([]);
  for (const n of table.nodes) { const h = table.home[n.id]; if (h > 0) lairs[h].push(n.id); }
  for (let sp = 1; sp < SPECIES_COUNT; sp++) {
    let all = 0, have = 0;
    for (let r = 0; r < ROOM_COUNT; r++) {
      const [lo, hi] = roomRange(def, r, sp), mid = (lo + hi) / 2;
      all += mid;
      if (table.gridded[r]) have += mid;
    }
    share[sp] = all > 0 ? have / all : 0;
  }
  for (let s = 1; s < SPECIES_COUNT; s++) {
    const [lo, hi, st] = CLAMP[s];
    const k = share[s];
    clampMin[s] = Math.floor(lo * k); clampMax[s] = Math.ceil(hi * k); stock[s] = Math.round(st * k);
    // a hunter or the giant with any ground at all keeps at least one
    if (!COUNTED(s) && k > 0) { clampMin[s] = Math.max(1, clampMin[s]); clampMax[s] = Math.max(1, clampMax[s]); stock[s] = Math.max(clampMin[s], Math.min(clampMax[s], stock[s])); }
  }

  const deathCycle: number[][] = [];          // hunters: the cycle each death happened in, waiting for a replacement
  for (let s = 0; s < SPECIES_COUNT; s++) deathCycle.push([]);
  let lastPhase = -1, lastCycle = -1, beats = 0;
  const eaten = new Float32Array(ROOM_COUNT), base = new Float32Array(ROOM_COUNT), bonus = new Float32Array(ROOM_COUNT);
  const roomName = (r: number) => def.rooms[r]?.id ?? `room${r}`;
  const roomOfXY = (wx: number, wy: number) => Math.floor(wy / (TILE * 36)) * MAP_COLS + Math.floor(wx / (TILE * COLS));

  const recordCount = (env: SimEnv, species: number, room: number) => {
    const st = env.store;
    let n = 0;
    for (let i = 1; i < st.high; i++) {
      if (!st.alive[i] || st.species[i] !== species) continue;
      if (room >= 0 && roomOfXY(st.x[i], st.y[i]) !== room) continue;
      n++;
    }
    return n;
  };
  const total = (env: SimEnv, eco: EcoEcology, species: number) => {
    let n = recordCount(env, species, -1);
    if (COUNTED(species)) for (let id = 0; id < table.nodes.length; id++) n += eco.counts[id * SPECIES_COUNT + species];
    return n;
  };
  const roomTotal = (env: SimEnv, eco: EcoEcology, room: number, species: number) => {
    let n = recordCount(env, species, room);
    if (COUNTED(species)) for (const id of table.byRoom[room]) n += eco.counts[id * SPECIES_COUNT + species];
    return n;
  };

  const px = new Float32Array(2);
  const nodePx = (nav: EcoNav, node: number, body: number) => {
    const n = table.nodes[node], t = nav.anchor(node, body as never);
    const ox = (n.room % MAP_COLS) * COLS, oy = Math.floor(n.room / MAP_COLS) * 36;
    px[0] = (t >= 0 ? ox + (t % COLS) : n.tx) * TILE + 2.5;
    px[1] = (t >= 0 ? oy + Math.floor(t / COLS) : n.ty) * TILE + 2.5;
  };

  /** The bead-string biomass a raft on node `id` can graze over a tide: each string within 60 px
   *  of the node's LINE anchor, weighted by the share of the six tide steps at which the node is
   *  wet and the string's tip reaches the line over the string (the rule of `tideFood`). */
  const nodeFood = (nav: EcoNav, eco: EcoEcology, r: number, id: number, ox: number): number => {
    const a = nav.anchor(id, BODY.LINE);
    if (a < 0) return 0;
    const nx = table.nodes[id].tx * TILE + 2.5;
    let food = 0;
    for (const st of eco.sites(r)) {
      if (st.kind !== 'string' || Math.abs(ox + st.tx * TILE + 2.5 - nx) > 60) continue;
      const b = Math.max(0.2, eco.biomass[r * MAX_SITES + st.index]);
      const len = Math.max(4, eco.stringLength(r, st.index) * (0.2 + 0.8 * b));
      let steps = 0;
      for (let s6 = 0; s6 < 6; s6++) {
        if (nav.depthAt(r, a, s6) < 0) continue;
        const d = nav.depthAt(r, st.ty * COLS + st.tx, s6);
        if (d >= 0) { if (d <= TILE + 10) steps++; continue; }
        for (let y = st.ty + 1; y < 36 && (y - st.ty) * TILE <= len + TILE; y++) {
          if (nav.depthAt(r, y * COLS + st.tx, s6) >= 0) { steps++; break; }
        }
      }
      food += (b * steps) / 6;
    }
    return food;
  };

  /** Nodes where a counted species may sit in a room, for stocking. */
  const grazerNodes = (nav: EcoNav, eco: EcoEcology, room: number, species: number): number[] => {
    const out: number[] = [];
    const body = BODY_OF[species];
    const ox = (room % MAP_COLS) * COLS * TILE;
    for (const id of table.byRoom[room]) {
      const n = table.nodes[id];
      if (nav.anchor(id, body as never) < 0) continue;
      // a raft needs a bead-string within its 60 px reach along the line whose tip reaches that
      // line at some step of the tide (CREATURES.md 2.1; R13: no Float is stocked where nothing
      // feeds it, as in the tanks of r10, r20 and r30, whose strings hang clear of the water)
      const hasString = species === SPECIES.FLOAT && nodeFood(nav, eco, room, id, ox) > 0;
      // a Stud's node must be dry at the low-tide step (a node drowned at every tide is no home)
      if (species === SPECIES.STUD && nav.depthAt(room, nav.anchor(id, body as never), 0) >= 0) continue;
      if (species === SPECIES.STUD && (n.kind === 'site' || (n.kind === 'home' && table.home[id] === SPECIES.STUD))) out.push(id);
      if (species === SPECIES.FLOAT && hasString && (n.kind === 'water' || (n.kind === 'home' && table.home[id] === SPECIES.FLOAT))) out.push(id);
    }
    return out;
  };

  /** Room a counted species may still take: its 4.1 range, and for Floats the sum of its pools'
   *  capacities at the present tide step (R13: a room holds at most that many). */
  const roomRoom = (env: SimEnv, eco: EcoEcology, nav: EcoNav, r: number, species: number): number => {
    const [, hi] = roomRange(def, r, species);
    const cap = species === SPECIES.FLOAT ? Math.min(hi, nav.floatCap(r, nav.step)) : hi;
    return cap - roomTotal(env, eco, r, species);
  };
  /** The bead-string biomass a raft can graze in a room over a whole tide: each string (b 0.2 or
   *  more) weighted by the share of the six tide steps at which its tip reaches the line (the
   *  line no more than 10 px over its anchor and no lower than its tip). The bottom row's strings
   *  reach the line only at low water, a tank's at every step. */
  const tideFood = (nav: EcoNav, eco: EcoEcology, r: number): number => {
    let food = 0;
    for (const st of eco.sites(r)) {
      if (st.kind !== 'string') continue;
      const b = eco.biomass[r * MAX_SITES + st.index];
      if (b < 0.2) continue;
      const len = Math.max(4, eco.stringLength(r, st.index) * (0.2 + 0.8 * b));
      let steps = 0;
      for (let s6 = 0; s6 < 6; s6++) {
        const d = nav.depthAt(r, st.ty * COLS + st.tx, s6);
        if (d >= 0) { if (d <= TILE + 10) steps++; continue; }
        for (let y = st.ty + 1; y < 36 && (y - st.ty) * TILE <= len + TILE; y++) {
          if (nav.depthAt(r, y * COLS + st.tx, s6) >= 0) { steps++; break; }
        }
      }
      food += (b * steps) / 6;
    }
    return food;
  };
  /** Hunters in a room: living records and bodies (a lair is never filled twice, R13). */
  const huntersIn = (env: SimEnv, room: number): number => {
    let n = 0;
    for (let s = 1; s < SPECIES_COUNT; s++) if (!COUNTED(s) && s !== SPECIES.CAISSON) n += recordCount(env, s, room);
    return n;
  };
  /** A lair no living animal of the species has as its home (one Lintel per lair, R13). */
  const lairFree = (env: SimEnv, species: number, node: number): boolean => {
    const st = env.store;
    for (let i = 1; i < st.high; i++) if (st.alive[i] && st.species[i] === species && st.home[i] === node) return false;
    return true;
  };
  const released = new Int32Array(SPECIES_COUNT);
  // R16 (EB5): hunters of the opening stock that found no lair with prey wait; each low slack a
  // lair whose room holds a raft takes one ("the third lair fills once r21 holds a raft")
  const waiting = new Int16Array(SPECIES_COUNT);

  const release = (env: SimEnv, eco: EcoEcology, nav: EcoNav, species: number, why: string, forced = true): boolean => {
    const rng = env.rng.world;
    if (COUNTED(species)) {
      // A room with room under its range (and for Floats under its pools' capacity), not the
      // visible one; Floats go where rafts are feeding and no hunter stands, onto the node that
      // already holds the most of them on a fed line, so the newcomer joins a raft that can spawn.
      let room = -1, bestScore = -Infinity;
      for (let r = 0; r < ROOM_COUNT; r++) {
        if (!table.gridded[r] || r === env.view.room) continue;
        const left = roomRoom(env, eco, nav, r, species);
        if (left <= 0) continue;
        const nodes = grazerNodes(nav, eco, r, species);
        if (!nodes.length) continue;
        let score = left + rng.next() * 0.01;
        if (species === SPECIES.FLOAT) {
          // the most standing bead-string biomass per Float already there, away from hunters
          const food = tideFood(nav, eco, r);
          // ... where the Floats already there are fed (a room whose rafts starve through its
          // tide, as the bottom row's do at high water, is a trap whatever it holds now)
          const n = roomTotal(env, eco, r, species), fed = n > 0 ? eco.meanReserve(r, species) : 0.5;
          score = food > 0 ? (10 * food * fed) / (1 + n) - 4 * huntersIn(env, r) + rng.next() * 0.01 : -50 + 0.1 * left;
        }
        if (score > bestScore) { bestScore = score; room = r; }
      }
      if (room < 0) return false;
      const nodes = grazerNodes(nav, eco, room, species);
      let node = nodes[rng.int(nodes.length)];
      if (species === SPECIES.FLOAT) {
        let most = 0;
        for (const id of nodes) { const c = eco.counts[id * SPECIES_COUNT + species]; if (c > most && c < Math.max(1, nav.poolCap(id, nav.step))) { most = c; node = id; } }
      }
      eco.addCount(room, node, species as SpeciesId, 1);
      const i = node * SPECIES_COUNT + species;
      eco.reserves[i] = eco.counts[i] === 1 ? 0.6 : eco.reserves[i];
      released[species]++;
      eco.log.push(env.tick, `release ${speciesName(species)} at ${roomName(room)} node ${node} (${why})`);
      return true;
    }
    const lair = lairs[species];
    if (!lair.length) return false;
    // One animal per lair (R13): only a lair no living animal of the species calls home, never in
    // view or in a room that already shows one. The lairs are spread before prey is weighed: a
    // room with fewer hunters first, then a lair with a route to the roost, then the most prey
    // (for a Lintel the Floats, the only prey in play), then the world stream.
    const roost = species === SPECIES.LINTEL ? nav.roosts(SPECIES.LINTEL)[0] ?? -1 : -1;
    let node = -1, fewest = Infinity;
    for (const id of lair) {
      const r = table.nodes[id].room;
      if (r === env.view.room || !lairFree(env, species, id)) continue;   // never in view (4.2 item 2)
      if (eco.shows(r, species as SpeciesId, -1)) continue;
      const routed = roost < 0 || nav.cost(id, roost, BODY_OF[species] as never, 0) < Infinity;
      const prey = species === SPECIES.LINTEL ? roomTotal(env, eco, r, SPECIES.FLOAT) : 0;
      // a release the clamp does not force (the opening stock beyond the floor, a replacement)
      // goes only to a lair with prey to live on: a hunter set down where nothing feeds it starves
      // and is released again, which is the director topping up, not an ecosystem (R13)
      if (!forced && species === SPECIES.LINTEL && prey < LAIR_PREY) continue;
      const c = 1000 * recordCount(env, species, r) + (routed ? 0 : 100) - Math.min(99, prey) + rng.next() * 0.01;
      if (c < fewest) { fewest = c; node = id; }
    }
    if (node < 0) return false;
    nodePx(nav, node, BODY_OF[species]);
    released[species]++;
    const seed = hashU32(env.rng.seed, env.tick ^ (released[species] << 20), (species << 16) ^ node);
    const i = env.store.spawn(species as SpeciesId, px[0], px[1], seed);
    if (i < 0) return false;
    env.store.home[i] = node;
    env.store.node[i] = node;
    env.store.timer[i] = 0;
    env.store.hunger[i] = 0.3;
    env.store.reserve[i] = 1;
    eco.log.push(env.tick, `release ${speciesName(species)} #${i} at ${roomName(table.nodes[node].room)} node ${node} (${why})`);
    return true;
  };

  const seedWorld = (env: SimEnv, eco: EcoEcology, nav: EcoNav) => {
    const rng = env.rng.world;
    // a hunter's lairs are nav's (R13: the Lintel's are in the tidal row, one per room)
    for (let s = 1; s < SPECIES_COUNT; s++) {
      if (COUNTED(s)) continue;
      const nl = nav.lairs(s as SpeciesId);
      if (nl.length) { lairs[s].length = 0; for (const id of nl) lairs[s].push(id); }
    }
    for (let s = 1; s < SPECIES_COUNT; s++) {
      inPlay[s] = (ROUND1.includes(s) || env.species.defs[s] !== undefined) && lairs[s].length > 0 ? 1 : 0;
      if (COUNTED(s) && inPlay[s]) {
        // a lair is any home of the species; the census may also sit on feeding nodes
        let ok = false;
        for (let r = 0; r < ROOM_COUNT; r++) if (grazerNodes(nav, eco, r, s).length) ok = true;
        if (!ok) inPlay[s] = 0;
      }
    }
    for (const sp of [SPECIES.STUD, SPECIES.FLOAT]) {
      if (!inPlay[sp]) continue;
      // share the opening stock over rooms by their 4.1 range, then over their nodes
      const want: number[] = [];
      let sum = 0;
      for (let r = 0; r < ROOM_COUNT; r++) {
        const ok = table.gridded[r] && grazerNodes(nav, eco, r, sp).length > 0;
        const [lo, hi] = roomRange(def, r, sp);
        want.push(ok ? (lo + hi) / 2 : 0);
        sum += want[r];
      }
      let left = stock[sp];
      const place = (n: number, nodes: readonly number[]) => {
        if (sp === SPECIES.STUD) {
          for (let k = 0; n > 0; k++, n--) {
            const node = nodes[(k + rng.int(nodes.length)) % nodes.length];
            const i = node * SPECIES_COUNT + sp;
            eco.counts[i] += 1;
            eco.reserves[i] = 0.6 + 0.2 * rng.next();
          }
          return;
        }
        // Floats in rafts (R13: three or more within 120 px on one line spawn): fill a fed node up
        // to its pool's capacity (three at least) before the next
        let at = rng.int(nodes.length);
        for (let guard = 0; n > 0 && guard < 4 * nodes.length + 64; guard++) {
          const node = nodes[at], i = node * SPECIES_COUNT + sp;
          if (eco.counts[i] >= Math.max(3, nav.poolCap(node, nav.step))) { at = (at + 1) % nodes.length; continue; }
          eco.counts[i] += 1;
          eco.reserves[i] = 0.6 + 0.2 * rng.next();
          n--;
        }
      };
      for (let r = 0; r < ROOM_COUNT && sum > 0; r++) {
        const nodes = grazerNodes(nav, eco, r, sp);
        if (!nodes.length) continue;
        let n = Math.min(Math.round((stock[sp] * want[r]) / sum), left);
        if (sp === SPECIES.FLOAT) n = Math.min(n, Math.max(0, nav.floatCap(r, nav.step)));   // R13: its pools' capacity
        left -= n;
        place(n, nodes);
      }
      // what a full room could not take goes to the rooms with room left, most room first
      for (let guard = 0; left > 0 && guard < ROOM_COUNT; guard++) {
        let best = -1, most = 0;
        for (let r = 0; r < ROOM_COUNT; r++) {
          if (!table.gridded[r] || !grazerNodes(nav, eco, r, sp).length) continue;
          const room = roomRoom(env, eco, nav, r, sp);
          if (room > most) { most = room; best = r; }
        }
        if (best < 0) break;
        const n = Math.min(left, most);
        left -= n;
        place(n, grazerNodes(nav, eco, best, sp));
      }
    }
    for (let s = 1; s < SPECIES_COUNT; s++) {
      if (!inPlay[s] || COUNTED(s)) continue;
      for (let k = 0; k < stock[s]; k++) if (!release(env, eco, nav, s, 'opening stock', k < clampMin[s])) waiting[s]++;
    }
    for (let s = 1; s < SPECIES_COUNT; s++) if (inPlay[s]) {
      eco.log.push(env.tick, `stock ${speciesName(s)} ${total(env, eco, s)} (clamp ${clampMin[s]}-${clampMax[s]}${share[s] < 1 ? `, share ${share[s].toFixed(2)} of the map` : ''})`);
    }
  };

  const d: Director = {
    clampMin, clampMax, stock, share, inPlay, noBreed, lairs,
    seeded: false,
    total, roomTotal,
    pressure: (room) => (room >= 0 && room < ROOM_COUNT ? bonus[room] : 0),
    tick(env, eco) {
      const nav = isEcoNav(env.nav) ? env.nav : null;
      if (!nav) return;
      const tide = env.clock.tide;
      if (!d.seeded) {
        d.seeded = true;
        seedWorld(env, eco, nav);
        lastPhase = tide.phase; lastCycle = tide.cycle;
        for (let r = 0; r < ROOM_COUNT; r++) base[r] = roomTotal(env, eco, r, SPECIES.STUD) + roomTotal(env, eco, r, SPECIES.FLOAT);
      }
      // the tide's own events, for the log (R9)
      for (const e of env.events.now) {
        if (e.kind === 'knock') eco.log.push(env.tick, 'knock');
        else if (e.kind === 'death') {
          const r = roomOfXY(e.wx, e.wy);
          eco.log.push(env.tick, `death ${speciesName(e.species)}${e.id >= 0 ? ` #${e.id}` : ''} in ${roomName(r)} by ${e.by < 0 ? 'starvation' : e.by === 0 ? 'the player' : `#${e.by}`}`);
          if (e.by === 0 && (e.species === SPECIES.STUD || e.species === SPECIES.FLOAT) && r >= 0 && r < ROOM_COUNT) {
            eaten[r]++;
            if (base[r] > 0 && eaten[r] / base[r] > 0.3 && bonus[r] === 0) { bonus[r] = 0.2; eco.log.push(env.tick, `pressure valve ${roomName(r)}: hunters +0.2 to investigate`); }
          }
          if (!COUNTED(e.species) && e.species !== SPECIES.PLAYER) deathCycle[e.species].push(tide.cycle);
        }
      }
      if (tide.beat) beats++;
      if (tide.phase === lastPhase) return;
      // a phase change
      const was = lastPhase;
      lastPhase = tide.phase;
      if (tide.phase === PHASE.FLOOD) eco.log.push(env.tick, `flood, cycle ${tide.cycle}`);
      if (tide.phase === PHASE.EBB) eco.log.push(env.tick, `ebb, ${beats} beats this tide`);
      if (tide.cycle !== lastCycle) {
        lastCycle = tide.cycle;
        beats = 0;
        for (let r = 0; r < ROOM_COUNT; r++) {
          eaten[r] = 0; bonus[r] = 0;
          base[r] = roomTotal(env, eco, r, SPECIES.STUD) + roomTotal(env, eco, r, SPECIES.FLOAT);
        }
      }
      if (tide.phase !== PHASE.LOW_SLACK && tide.phase !== PHASE.HIGH_SLACK) return;
      void was;
      eco.log.push(env.tick, tide.phase === PHASE.LOW_SLACK ? 'low slack' : 'high slack');
      for (let s = 1; s < SPECIES_COUNT; s++) {
        if (!inPlay[s]) continue;
        const n = total(env, eco, s);
        noBreed[s] = n >= clampMax[s] ? 1 : 0;
        if (n < clampMin[s]) {
          // the lairs release what the clamp is short of, one at a time
          for (let k = n; k < clampMin[s]; k++) if (!release(env, eco, nav, s, `under the clamp: ${k} < ${clampMin[s]}`)) break;
          continue;
        }
        // the opening stock's waiting hunter takes a lair whose room now holds a raft (LAIR_PREY
        // Floats), at low slack only, and never in view; it is the opening stock, not a release
        if (waiting[s] > 0 && tide.phase === PHASE.LOW_SLACK && release(env, eco, nav, s, 'opening stock', false)) waiting[s]--;
        // a dead hunter comes back from its lair after two tides
        const dc = deathCycle[s];
        if (dc.length && tide.cycle - dc[0] >= 2) {
          dc.shift();
          if (n < stock[s]) release(env, eco, nav, s, 'replacement after two tides', false);
        }
      }
    },
  };
  return d;
}

export function speciesName(s: number): string {
  return ['player', 'float', 'stud', 'turnkey', 'lintel', 'shutter', 'caisson'][s] ?? `species${s}`;
}
