// Growth: biomass, grazing, light-falls, group gains with bleed, the off-screen census
// (CREATURES.md 1.3; ENGINE.md 4.1, 4.5, 5.2; RULINGS R2, R6).
// Owner: ecosystem (assignment 10). Node-safe, erasable syntax, no allocation per tick.
//
// Sites. A room's sites are its growth marks in file order (`*` seam, `+` rivet, `!` string), at
// most MAX_SITES: the same order and the same pool group (the nearest of pools A-C) as
// bake/flora.ts, so `biomass[room * 64 + site]` means the same colony to the bake, the pipeline
// and the sim. `pixels` is an estimate until the bake has run (the bake's own list is the truth
// for drawing). A light-fall that fades on brick or iron sprouts a new site at b = 0.15 (EB8,
// RULINGS R13): one colony per tile (a fall on a tile that has one feeds it), at most SPROUT.MAX a
// room, the k-th in its own light group SPROUT.FIRST_GROUP + k. A sprout counts in roomBiomass
// (the figure R6 is judged on) only after sproutsLit(room); sproutBiomass reports sprouts apart.
// Round 2 (EB6): at each low slack the log gets one line per room for the tide just ended: the
// biomass grazed, the census moves, the hunters' catches, and for tidal rooms the Studs below the
// crust at the knock, the flood, the line entering the tidal row (round 3: the moment R16's climb
// is judged) and high slack; round 3 (EB4) adds the room's sites that went under 0.6 in the tide
// and its lowest site.
//
// Regrowth (1.3): b += (0.004 b (1 - b) + 0.0002) dt, x 1.5 under water, 0 above the crust of a
// tidal room. It runs in the room's slot (tick % 12) with dt = 0.2 s, for all twelve rooms.
//
// Census. Counted species (Float, Stud) off-screen are a count and a mean reserve per nav node:
// `counts[node * 7 + species]`, `reserves[...]`. eco/abstract.ts moves them; eco/director.ts
// stocks and clamps them.
import {
  ABSTRACT_EVERY, BITE, BODY, COLS, DT, H, MAP_COLS, MAX_LIGHT_GROUPS, MAX_SITES, P, RAFT, ROOM_COUNT, ROWS, SPECIES, SPECIES_COUNT, SPROUT, TILE, W, WHO,
  type EcoLog, type Ecology, type RoomBake, type SiteDef, type SimEnv, type SpeciesId, type WorldGrid,
} from '../contracts';
import { hash2, hashU32 } from '../core/rng';
import { createDirector, roomRange, type Director } from './director';
import { buildNodes, isEcoNav, type NodeTable } from './nav';

export const SLOT_DT = ABSTRACT_EVERY * DT;          // 0.2 s
export const REGROW = { LOGISTIC: 0.004, FLOOR: 0.0002, WET: 1.5 } as const;
export const LIGHT_FALL = { SECONDS: 90, SPROUT_B: 0.15, MAX: 32 } as const;
const SEAM_REACH = 14, RIVET_REACH = 16, STRING_MIN = 20, STRING_MAX = 45;   // R2; the string rule is bake/flora.ts stringLength
const PLAYER_BITE = 0.01;                             // CREATURES.md 1.3: the player 0.01 per bite
const FALL_BITES = 6;                                 // CREATURES.md 3.4: a light-fall gives 6 bites
const FALL_REACH = 6;                                 // px around a light-fall's point that a bite reaches

/** A short log of what the ecosystem did, for soak.mjs and the critics (R9): contracts `EcoLog`. */
function createLog(cap: number): EcoLog {
  const buf: string[] = [];
  return {
    push(tick, text) { if (buf.length < cap) buf.push(`${tick} ${text}`); },
    drain(out) { for (const s of buf) out.push(s); buf.length = 0; },
  };
}

/** What the ecosystem's own modules and the soak use beyond the contract. Everything species
 *  need is on `Ecology` itself since round 2 (RULINGS R13): species never import this file.
 *  Notes on contract members implemented here: `drawFalls` draws up to 24 px of E1 / E2 on the
 *  spot where the body lay, fading with the time left, and one gut lamp r 8 at gain 0.4
 *  (CREATURES.md 1.3). */
export interface EcoEcology extends Ecology {
  readonly table: NodeTable;
  readonly director: Director;
  /** Set a node's count and mean reserve outright. */
  setCount(node: number, species: SpeciesId, n: number, reserve: number): void;
}

export function createEcology(world: WorldGrid): EcoEcology {
  const def = world.def;
  const table = buildNodes(def);
  const NN = table.nodes.length;
  const biomass = new Float32Array(ROOM_COUNT * MAX_SITES).fill(1);
  const counts = new Float32Array(Math.max(1, NN) * SPECIES_COUNT);
  const reserves = new Float32Array(Math.max(1, NN) * SPECIES_COUNT);
  const log = createLog(20000);
  const director = createDirector(def, table);

  /* ---------- sites ---------- */
  const sites: SiteDef[][] = [];
  const crust = new Int16Array(ROOM_COUNT).fill(-1);    // first row where growth may live, -1 none
  for (let r = 0; r < ROOM_COUNT; r++) {
    const room = def.rooms[r];
    const list: SiteDef[] = [];
    sites.push(list);
    if (!room || !table.gridded[r]) continue;
    if (room.biome === 'tidal' && typeof room.tideHigh === 'number') crust[r] = room.tideHigh;
    for (const m of room.marks) {
      if (m.kind !== 'seam' && m.kind !== 'rivet' && m.kind !== 'string') continue;
      if (list.length >= MAX_SITES) break;
      let group = 0, best = Infinity;
      for (let p = 0; p < room.pools.length && p < 3; p++) {
        const d = Math.hypot(room.pools[p].tx - m.tx, room.pools[p].ty - m.ty);
        if (d < best) { best = d; group = p; }
      }
      list.push({ index: list.length, kind: m.kind, tx: m.tx, ty: m.ty, group, pixels: m.kind === 'string' ? 10 : m.kind === 'rivet' ? 18 : 28 });
    }
  }
  const wetSince = new Float64Array(ROOM_COUNT * MAX_SITES).fill(-1e9);   // tick the site was last uncovered
  const wasWet = new Uint8Array(ROOM_COUNT * MAX_SITES);

  /* ---------- group gains, with bleed weights (ENGINE.md 4.5) ---------- */
  const SIDES = ['N', 'E', 'S', 'W'] as const;
  const bleedFrom = new Int8Array(ROOM_COUNT * 4).fill(-1);
  const bleedW = new Float32Array(ROOM_COUNT * 4 * 3);
  const blocked = (tx: number, ty: number) => world.solid(tx, ty, WHO.PLAYER);
  const lineOfSight = (x0: number, y0: number, x1: number, y1: number): boolean => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2) + 1;
    for (let k = 1; k < n; k++) {
      const x = x0 + ((x1 - x0) * k) / n, y = y0 + ((y1 - y0) * k) / n;
      if (blocked(Math.floor(x / TILE), Math.floor(y / TILE))) return false;
    }
    return true;
  };
  for (let r = 0; r < ROOM_COUNT; r++) {
    const room = def.rooms[r];
    if (!room || !table.gridded[r]) continue;
    const col = r % MAP_COLS, row = Math.floor(r / MAP_COLS), ox = col * W, oy = row * H;
    for (let s = 0; s < 4; s++) {
      const side = SIDES[s];
      const nc = col + (side === 'E' ? 1 : side === 'W' ? -1 : 0), nr = row + (side === 'S' ? 1 : side === 'N' ? -1 : 0);
      if (nc < 0 || nr < 0 || nc >= MAP_COLS || nr >= 3) continue;
      const from = nr * MAP_COLS + nc, nb = def.rooms[from];
      if (!nb || !table.gridded[from]) continue;
      let any = false;
      for (let p = 0; p < 3 && p < nb.pools.length; p++) {
        const px = nc * W + nb.pools[p].tx * TILE + 2.5, py = nr * H + nb.pools[p].ty * TILE + 2.5;
        let best = 0;
        for (const e of room.exits) {
          if (e.side !== side) continue;
          any = true;
          const m = ((e.from + e.to + 1) / 2) * TILE;
          const mx = side === 'W' ? ox : side === 'E' ? ox + W : ox + m, my = side === 'N' ? oy : side === 'S' ? oy + H : oy + m;
          const d = Math.hypot(mx - px, my - py) / 80;
          if (d >= 1) continue;
          const ix = mx + (side === 'W' ? -1 : side === 'E' ? 1 : 0), iy = my + (side === 'N' ? -1 : side === 'S' ? 1 : 0);
          if (!lineOfSight(px, py, ix, iy)) continue;
          const q = (1 - d * d) * (1 - d * d);
          if (q > best) best = q;
        }
        bleedW[(r * 4 + s) * 3 + p] = best;
      }
      if (any) bleedFrom[r * 4 + s] = from;
    }
  }
  const poolGain = new Float32Array(ROOM_COUNT * 3);
  const gainVersion = new Int32Array(ROOM_COUNT).fill(-1);
  const roomVersion = new Int32Array(ROOM_COUNT);
  const pAcc = new Float32Array(3), pW = new Float32Array(3);
  const refreshPools = (r: number) => {
    if (gainVersion[r] === roomVersion[r]) return;
    gainVersion[r] = roomVersion[r];
    pAcc.fill(0); pW.fill(0);
    for (const s of sites[r]) {
      if (s.group > 2) continue;
      pAcc[s.group] += biomass[r * MAX_SITES + s.index] * s.pixels;
      pW[s.group] += s.pixels;
    }
    for (let g = 0; g < 3; g++) poolGain[r * 3 + g] = pW[g] > 0 ? 0.25 + 0.75 * (pAcc[g] / pW[g]) : 1;
  };
  const touch = (r: number) => { roomVersion[r]++; };

  /* ---------- light-falls ---------- */
  const fx = new Float32Array(LIGHT_FALL.MAX), fy = new Float32Array(LIGHT_FALL.MAX);
  const fpix = new Float32Array(LIGHT_FALL.MAX), ft = new Float32Array(LIGHT_FALL.MAX);
  const froom = new Int8Array(LIGHT_FALL.MAX).fill(-1);
  const roomOf = (wx: number, wy: number) => {
    const c = Math.floor(wx / W), rr = Math.floor(wy / H);
    return c < 0 || rr < 0 || c >= MAP_COLS || rr >= 3 ? -1 : rr * MAP_COLS + c;
  };
  let lastEnv: SimEnv | null = null;

  // EB8 (R13, interfaces 10): one colony per tile; at most SPROUT.MAX a room, the k-th in group
  // SPROUT.FIRST_GROUP + k, appended after the room file's sites; it counts in roomBiomass only
  // once sproutsLit(room) has run since it was seeded (its light group painted and solved).
  const sprouts = new Int8Array(ROOM_COUNT);
  const lit = new Uint8Array(ROOM_COUNT * MAX_SITES);          // 1: a file site, or a sprout the bake has shown
  for (let r = 0; r < ROOM_COUNT; r++) for (const st of sites[r]) lit[r * MAX_SITES + st.index] = 1;
  const sprout = (k: number) => {
    const r = froom[k];
    froom[k] = -1;
    const room = def.rooms[r];
    if (!room) return;
    const lx = Math.floor((fx[k] - (r % MAP_COLS) * W) / TILE), ly = Math.floor((fy[k] - Math.floor(r / MAP_COLS) * H) / TILE);
    if (lx < 0 || ly < 0 || lx >= COLS || ly >= ROWS) return;
    if (crust[r] >= 0 && ly <= crust[r]) return;                    // nothing grows above the crust
    const back = table.back[r][ly * COLS + lx];
    if (back !== 1 && back !== 2) return;                           // a joint (brick) or a rivet (iron) only
    // a colony already on this tile, or a sprout within reach when the room has all it may: the
    // light-fall feeds it instead of seeding another
    let near = -1, nd = Infinity;
    for (const st of sites[r]) {
      const d = Math.abs(st.tx - lx) + Math.abs(st.ty - ly);
      if (d === 0 || (sprouts[r] >= SPROUT.MAX && st.group >= SPROUT.FIRST_GROUP && d <= 3)) { if (d < nd) { nd = d; near = st.index; } }
    }
    if (near >= 0) {
      const i = r * MAX_SITES + near;
      biomass[i] = Math.min(1, biomass[i] + LIGHT_FALL.SPROUT_B);
      touch(r);
      if (lastEnv) log.push(lastEnv.tick, `light-fall feeds ${room.id} site ${near} at ${lx},${ly}`);
      return;
    }
    if (sprouts[r] >= SPROUT.MAX || sites[r].length >= MAX_SITES) return;
    const index = sites[r].length;
    const group = SPROUT.FIRST_GROUP + sprouts[r]++;
    sites[r].push({ index, kind: back === 2 ? 'rivet' : 'seam', tx: lx, ty: ly, group, pixels: 8 });
    biomass[r * MAX_SITES + index] = LIGHT_FALL.SPROUT_B;
    lit[r * MAX_SITES + index] = 0;
    touch(r);
    if (lastEnv) log.push(lastEnv.tick, `sprout ${room.id} site ${index} group ${group} at ${lx},${ly}`);
  };

  let bound = false;
  /* ---------- the per-tide record (EB6): what each room did, logged at each low slack ---------- */
  const tideGrazed = new Float32Array(ROOM_COUNT), tideMoves = new Int32Array(ROOM_COUNT), tideCatch = new Int16Array(ROOM_COUNT);
  // Studs below the crust at the knock, the flood, the line entering the tidal row (round 3: "before
  // the line first rises", R16) and high slack
  const belowAt = new Int16Array(ROOM_COUNT * 4).fill(-1);
  let lineIn = -1;                                           // the cycle whose line has entered the tidal row
  let statPhase = -1, statCycle = -1;
  // round 3 (EB4): each room's lowest site this tide and how many of its sites went under 0.6
  const tideLow = new Float32Array(ROOM_COUNT).fill(2), tideUnder = new Int16Array(ROOM_COUNT);
  const underSeen = new Uint8Array(ROOM_COUNT * MAX_SITES);
  const studsBelow = (env: SimEnv, slot: number) => {
    for (let r = 0; r < ROOM_COUNT; r++) {
      const c = crust[r];
      if (c < 0) continue;
      let n = 0;
      const ids = table.byRoom[r];
      for (let q = 0; q < ids.length; q++) {
        const v = counts[ids[q] * SPECIES_COUNT + SPECIES.STUD];
        if (v <= 0) continue;
        const a = env.nav.anchor(ids[q], BODY.CRAWLER);
        if (a >= 0 && Math.floor(a / COLS) >= c) n += v;
      }
      const st = env.store, oy = Math.floor(r / MAP_COLS) * H, ox = (r % MAP_COLS) * W;
      for (let i = 1; i < st.high; i++) {
        if (!st.alive[i] || !st.real[i] || st.species[i] !== SPECIES.STUD) continue;
        if (st.x[i] < ox || st.x[i] >= ox + W || st.y[i] < oy || st.y[i] >= oy + H) continue;
        if (Math.floor((st.y[i] - oy) / TILE) >= c) n++;
      }
      belowAt[r * 4 + slot] = n;
    }
  };
  const tideStats = (env: SimEnv) => {
    const st = env.store;
    for (const e of env.events.now) {
      if (e.kind === 'knock') studsBelow(env, 0);
      else if (e.kind === 'death' && e.by > 0 && e.by < st.high && st.species[e.by] !== SPECIES.PLAYER) {
        const r = roomOf(e.wx, e.wy);
        if (r >= 0) tideCatch[r]++;
      }
    }
    const t = env.clock.tide;
    // the line reaches the tidal row's bottom (world px 2 H): the moment a climb has to be done by
    if (t.phase === 1 && t.level < 2 * H && lineIn !== t.cycle) { lineIn = t.cycle; studsBelow(env, 2); }
    if (t.phase === statPhase) return;
    statPhase = t.phase;
    if (t.phase === 1) studsBelow(env, 1);                                    // PHASE.FLOOD
    else if (t.phase === 2) studsBelow(env, 3);                               // PHASE.HIGH_SLACK
    else if (t.phase === 0 && t.cycle !== statCycle) {                        // PHASE.LOW_SLACK: the tide is over
      if (statCycle >= 0) {
        for (let r = 0; r < ROOM_COUNT; r++) {
          if (!table.gridded[r]) continue;
          const b = (k: number) => (belowAt[r * 4 + k] < 0 ? '-' : String(belowAt[r * 4 + k]));
          log.push(env.tick, `tide ${statCycle} ${def.rooms[r]?.id}: grazed ${tideGrazed[r].toFixed(3)} b, node moves ${tideMoves[r]}, catches ${tideCatch[r]}` +
            (crust[r] >= 0 ? `, studs below the crust at knock/flood/line/high ${b(0)}/${b(1)}/${b(2)}/${b(3)}` : '') +
            `, sites under 0.6 ${tideUnder[r]}, lowest site ${(tideLow[r] > 1 ? 1 : tideLow[r]).toFixed(2)}`);
        }
      }
      statCycle = t.cycle;
      tideGrazed.fill(0); tideMoves.fill(0); tideCatch.fill(0); belowAt.fill(-1); tideUnder.fill(0); tideLow.fill(2); underSeen.fill(0);
    }
  };
  const navOf = (env: SimEnv) => (isEcoNav(env.nav) ? env.nav : null);
  const raftPx = new Float32Array(2);

  const eco: EcoEcology = {
    biomass, table, counts, reserves, log, director,
    sites: (room) => (room >= 0 && room < ROOM_COUNT ? sites[room] : sites[0]),
    graze(room, site, amount) {
      if (room < 0 || room >= ROOM_COUNT || site < 0 || site >= sites[room].length || !(amount > 0)) return 0;
      const i = room * MAX_SITES + site;
      const take = Math.min(biomass[i], amount);
      biomass[i] -= take;
      tideGrazed[room] += take;
      if (take > 0) touch(room);
      return take;
    },
    bite(wx, wy, r) {
      // Returns what was bitten (contracts BITE): the site index, BITE.FALL, or BITE.NONE.
      const room = roomOf(wx, wy);
      if (room < 0) return BITE.NONE;
      // a light-fall still leaking within reach: each bite takes a sixth of its time
      for (let k = 0; k < LIGHT_FALL.MAX; k++) {
        if (froom[k] !== room || ft[k] <= 0) continue;
        const reach = FALL_REACH + r;
        if ((fx[k] - wx) * (fx[k] - wx) + (fy[k] - wy) * (fy[k] - wy) > reach * reach) continue;
        ft[k] -= LIGHT_FALL.SECONDS / FALL_BITES;
        if (lastEnv) lastEnv.events.emit({ kind: 'bite', room, site: -1, wx, wy, r });
        if (ft[k] <= 0) sprout(k);
        return BITE.FALL;
      }
      const ox = (room % MAP_COLS) * W, oy = Math.floor(room / MAP_COLS) * H;
      let best = -1, bd = Infinity;
      for (const s of sites[room]) {
        const b = biomass[room * MAX_SITES + s.index];
        if (b <= 0) continue;
        const ax = ox + s.tx * TILE + 2.5, ay = oy + s.ty * TILE + 2.5;
        let d: number;
        if (s.kind === 'string') {
          const dx = Math.abs(wx - ax), dy = wy - ay;
          d = dx <= r + 1 && Math.abs(dy) <= STRING_MAX + r ? dx : Infinity;
        } else d = Math.sqrt((wx - ax) * (wx - ax) + (wy - ay) * (wy - ay)) - (s.kind === 'seam' ? SEAM_REACH : RIVET_REACH);
        if (d <= r && d < bd) { bd = d; best = s.index; }
      }
      if (best < 0) return BITE.NONE;
      const taken = eco.graze(room, best, PLAYER_BITE);
      if (!(taken > 0)) return BITE.NONE;
      if (lastEnv) lastEnv.events.emit({ kind: 'bite', room, site: best, wx, wy, r });
      return best;
    },
    pressure: (room) => director.pressure(room),
    groupGain(room, out) {
      const n = Math.min(out.length, MAX_LIGHT_GROUPS);
      if (room < 0 || room >= ROOM_COUNT) { out.fill(1, 0, n); return; }
      refreshPools(room);
      for (let g = 0; g < n; g++) out[g] = 1;
      for (let g = 0; g < 3 && g < n; g++) out[g] = poolGain[room * 3 + g];
      // a sprouted colony is its own group: 0.25 + 0.75 x its biomass (interfaces 10)
      const list = sites[room];
      for (let q = 0; q < list.length; q++) {
        const g = list[q].group;
        if (g >= SPROUT.FIRST_GROUP && g < n) out[g] = 0.25 + 0.75 * biomass[room * MAX_SITES + list[q].index];
      }
      for (let s = 0; s < 4 && 3 + s < n; s++) {
        const from = bleedFrom[room * 4 + s];
        if (from < 0) { out[3 + s] = 0; continue; }
        refreshPools(from);
        let v = 0;
        for (let p = 0; p < 3; p++) v += bleedW[(room * 4 + s) * 3 + p] * poolGain[from * 3 + p];
        out[3 + s] = v > 1 ? 1 : v;
      }
    },
    count(room, node, species) {
      if (node < 0 || node >= NN || table.nodes[node].room !== room) return 0;
      return counts[node * SPECIES_COUNT + species];
    },
    addCount(room, node, species, d) {
      if (node < 0 || node >= NN || table.nodes[node].room !== room) return;
      const i = node * SPECIES_COUNT + species;
      const n = counts[i] + d;
      counts[i] = n > 0 ? n : 0;
      if (counts[i] === 0) reserves[i] = 0;
      else if (d > 0 && counts[i] === d) reserves[i] = 0.6;
    },
    setCount(node, species, n, reserve) {
      const i = node * SPECIES_COUNT + species;
      counts[i] = n > 0 ? n : 0;
      reserves[i] = counts[i] > 0 ? Math.max(0, Math.min(1, reserve)) : 0;
    },
    moveCount(from, to, species, k) {
      if (from === to || from < 0 || to < 0 || from >= NN || to >= NN) return;
      tideMoves[table.nodes[from].room]++;
      const a = from * SPECIES_COUNT + species, b = to * SPECIES_COUNT + species;
      const m = Math.min(k, counts[a]);
      if (m <= 0) return;
      const nb = counts[b] + m;
      reserves[b] = (reserves[b] * counts[b] + reserves[a] * m) / nb;
      counts[b] = nb;
      counts[a] -= m;
      if (counts[a] <= 0) { counts[a] = 0; reserves[a] = 0; }
    },
    meanReserve(room, species) {
      if (room < 0 || room >= ROOM_COUNT) return 0;
      let n = 0, s = 0;
      for (const id of table.byRoom[room]) { const i = id * SPECIES_COUNT + species; n += counts[i]; s += counts[i] * reserves[i]; }
      return n > 0 ? s / n : 0;
    },
    lightFall(wx, wy, pixels) {
      const room = roomOf(wx, wy);
      if (room < 0) return;
      let k = -1;
      for (let j = 0; j < LIGHT_FALL.MAX; j++) if (froom[j] < 0) { k = j; break; }
      if (k < 0) {   // full: the oldest one fades now
        let lo = Infinity;
        for (let j = 0; j < LIGHT_FALL.MAX; j++) if (ft[j] < lo) { lo = ft[j]; k = j; }
        sprout(k);
      }
      // EB8: deaths counted on one node land on its anchor; a fall on a spot another still leaks
      // on moves along the floor or line by a hashed 4 to 10 px, inside the room
      for (let tries = 0; tries < 4; tries++) {
        let clash = false;
        for (let j = 0; j < LIGHT_FALL.MAX && !clash; j++) {
          if (j === k || froom[j] !== room || ft[j] <= 0) continue;
          if (Math.abs(fx[j] - wx) < 4 && Math.abs(fy[j] - wy) < 4) clash = true;
        }
        if (!clash) break;
        const h = hashU32(Math.round(wx), Math.round(wy), tries + (lastEnv ? lastEnv.tick : 0));
        const ox = (room % MAP_COLS) * W;
        const nx = wx + ((h & 1) ? 1 : -1) * (4 + ((h >>> 1) % 7));
        wx = nx < ox + 2 ? ox + 2 : nx > ox + W - 3 ? ox + W - 3 : nx;
      }
      fx[k] = wx; fy[k] = wy; fpix[k] = Math.min(24, pixels); ft[k] = LIGHT_FALL.SECONDS; froom[k] = room;
      if (lastEnv) log.push(lastEnv.tick, `light-fall ${def.rooms[room]?.id ?? room} at ${Math.round(wx)},${Math.round(wy)} ${Math.round(fpix[k])} px`);
    },
    drawFalls(de) {
      const room = de.sim.view.room, layer = de.layer;
      for (let k = 0; k < LIGHT_FALL.MAX; k++) {
        if (froom[k] !== room || ft[k] <= 0) continue;
        const left = ft[k] / LIGHT_FALL.SECONDS;
        const n = Math.max(1, Math.round(fpix[k] * left));
        const cx = Math.round(fx[k]), cy = Math.round(fy[k]);
        // the patch lies on the body's spot: a low blob, 9 x 5 px, settled onto the floor under it
        let floor = cy;
        for (let d = 0; d < 6 && !world.solidAt(cx, floor + 1, WHO.ANIMAL); d++) floor++;
        let put = 0;
        for (let j = 0; j < 45 && put < n; j++) {
          const h = hashU32(k * 977 + cx, cy, j);
          const x = cx - 4 + (j % 9), y = floor - Math.floor(j / 9);
          if (world.solidAt(x, y, WHO.ANIMAL)) continue;
          if ((h & 3) === 0 && j > 8) continue;                 // ragged, with gaps (art bible 8)
          const hot = (h >>> 8) % 5 === 0 && left > 0.4;
          layer.glow(x, y, hot ? P.E2 : P.E1, hot ? 94 : 102);   // bloom bytes: EMIT x 170 (gfx/palette.ts)
          put++;
        }
        de.lamps.addSmall(cx, floor - 2, 8, 0.4 * left);
      }
    },
    fallCount(room) {
      let n = 0;
      for (let k = 0; k < LIGHT_FALL.MAX; k++) if (froom[k] === room && ft[k] > 0) n++;
      return n;
    },
    fallFood(room, wx, wy, reach) {
      let best = 0;
      for (let k = 0; k < LIGHT_FALL.MAX; k++) {
        if (froom[k] !== room) continue;
        if ((fx[k] - wx) * (fx[k] - wx) + (fy[k] - wy) * (fy[k] - wy) > reach * reach) continue;
        const v = ft[k] / LIGHT_FALL.SECONDS;
        if (v > best) best = v;
      }
      return best;
    },
    uncovered(room, site) {
      if (!lastEnv) return Infinity;
      const t = (lastEnv.tick - wetSince[room * MAX_SITES + site]) * DT;
      return t >= 0 && t < 60 ? t : Infinity;
    },
    roomBiomass(room) {
      // the room file's sites and the sprouts the bake has shown (R13: a sprout counts for nothing
      // until it shines)
      const list = sites[room];
      if (!list) return NaN;
      let s = 0, n = 0;
      for (let q = 0; q < list.length; q++) {
        const i = room * MAX_SITES + list[q].index;
        if (!lit[i]) continue;
        s += biomass[i]; n++;
      }
      return n > 0 ? s / n : NaN;
    },
    siteWet(room, site) { return wasWet[room * MAX_SITES + site] === 1; },
    /* ---- round 2 (RR3): what species used to import from eco/ and bake/ ---- */
    stringLength(room, site) {
      const s = sites[room]?.[site];
      if (!s || s.kind !== 'string') return 0;
      // the anchor bake/flora.ts and fx/strings.ts hash: the mark's tile, x + 2 px
      const ax = (room % MAP_COLS) * W + s.tx * TILE + 2, ay = Math.floor(room / MAP_COLS) * H + s.ty * TILE;
      return STRING_MIN + Math.floor(hash2(ax, ay, 73) * (STRING_MAX - STRING_MIN + 1));
    },
    sproutBiomass(room) {
      const list = sites[room];
      let n = 0, s = 0;
      if (list) for (const st of list) if (st.group >= SPROUT.FIRST_GROUP) { n++; s += biomass[room * MAX_SITES + st.index]; }
      return n > 0 ? s / n : NaN;
    },
    sproutsLit(room: number, bake?: RoomBake) {
      // R13 ("a sprout counts for nothing until it shines"; polish, A1's request): with the room's
      // bake given, a sprout is lit only when its light group is painted and solved there
      // (light/lightbake.ts solves a sprout group only when its map holds light); a file site always
      // counts. core/sim.ts attachView() passes the bake; without it every sprout seeded so far is
      // taken as shown.
      if (room < 0 || room >= ROOM_COUNT) return;
      for (const st of sites[room]) {
        const solved = !bake || st.group < SPROUT.FIRST_GROUP || bake.groups[st.group]?.solved === true;
        if (solved) lit[room * MAX_SITES + st.index] = 1;
      }
    },
    roomRange: (room, species) => roomRange(def, room, species),
    total: (env, species) => director.total(env, eco, species),
    roomTotal: (env, room, species) => director.roomTotal(env, eco, room, species),
    clampMin: (species) => director.clampMin[species],
    clampMax: (species) => director.clampMax[species],
    noBreed: (species) => director.noBreed[species] === 1,
    /* ---- round 2 (EB1, EB2): thin first versions; the rules are lane E's ---- */
    shows(room, species, except) {
      if (!lastEnv) return false;
      const st = lastEnv.store;
      for (let i = 1; i < st.high; i++) {
        if (i === except || !st.alive[i] || !st.real[i] || st.species[i] !== species) continue;
        if (roomOf(st.x[i], st.y[i]) === room) return true;
      }
      return false;
    },
    raftAt(env, wx, wy) {
      const room = roomOf(wx, wy);
      if (room < 0) return 0;
      const line = env.water.surfaceY(wx, wy);
      if (line !== line) return 0;
      const st = env.store, nav = env.nav;
      let n = 0;
      for (let i = 1; i < st.high; i++) {
        if (!st.alive[i] || !st.real[i] || st.species[i] !== SPECIES.FLOAT) continue;
        if (Math.abs(st.x[i] - wx) <= RAFT.REACH && Math.abs(env.water.surfaceY(st.x[i], st.y[i]) - line) <= 2) n++;
      }
      for (const id of table.byRoom[room]) {
        const c = counts[id * SPECIES_COUNT + SPECIES.FLOAT];
        if (c <= 0) continue;
        nav.anchorPx(id, 0, raftPx);                              // BODY.LINE
        if (Math.abs(raftPx[0] - wx) <= RAFT.REACH && Math.abs(env.water.surfaceY(raftPx[0], raftPx[1]) - line) <= 2) n += c;
      }
      return n;
    },
    step(env) {
      lastEnv = env;
      const nav = navOf(env);
      if (nav) { if (!bound) { bound = true; nav.bindCensus(counts); } nav.sync(env.clock.tide.step6); }
      director.tick(env, eco);
      tideStats(env);
      const r = env.tick % ABSTRACT_EVERY;
      if (r >= ROOM_COUNT) return;
      // regrowth for room r
      const list = sites[r];
      const top = crust[r];
      for (const s of list) {
        const i = r * MAX_SITES + s.index;
        let wet = false;
        if (nav) {
          const a = s.ty * COLS + s.tx;
          wet = nav.depthAt(r, a, nav.step) >= 0;
        }
        if (wet) wasWet[i] = 1;
        else if (wasWet[i]) { wasWet[i] = 0; wetSince[i] = env.tick; }
        const b = biomass[i];
        if (b < tideLow[r]) tideLow[r] = b;
        if (b < 0.6 && !underSeen[i]) { underSeen[i] = 1; tideUnder[r]++; }
        if (top >= 0 && s.ty <= top) continue;
        const rate = (REGROW.LOGISTIC * b * (1 - b) + REGROW.FLOOR) * (wet ? REGROW.WET : 1);
        const nb = b + rate * SLOT_DT;
        biomass[i] = nb > 1 ? 1 : nb;
      }
      if (list.length) touch(r);
      // light-falls of room r
      for (let k = 0; k < LIGHT_FALL.MAX; k++) {
        if (froom[k] !== r) continue;
        ft[k] -= SLOT_DT;
        if (ft[k] <= 0) sprout(k);
      }
    },
  };
  return eco;
}

export const isEcoEcology = (e: Ecology): e is EcoEcology => typeof (e as EcoEcology).setCount === 'function';
