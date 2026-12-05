// The coarse room step: the census of counted species and the travel of abstract records
// (ENGINE.md 5.2; CREATURES.md 2.1, 2.2, 2.4, 4.2, 4.3; RULINGS R2, R5, R6).
// Owner: ecosystem (assignment 10). Node-safe, erasable syntax, no allocation per tick.
//
// These are the plain count rules the ecosystem runs on until a species' own `abstractCount` or
// `abstractStep` lands (assignment 13 and 13b); a species with a def always runs its own.
//
// Studs (count per node, R2). Hunger empties in 360 s; a Stud at a dry site with b >= 0.2
// grazes a share g = (1 - reserve) / 0.3 of its time, drawing 0.002 b/s and restoring
// 0.010 x b per second of grazing (4.3). A site under 0.2, or a better one nearby (b over the
// Studs already on it, +0.25 for growth the falling line uncovered in the last 30 s), draws them
// across the back plane at 3 px/s; a light-fall within 80 px lures and feeds them. Under water a
// Stud is clamped: no grazing, no travel, reserve draining at half rate (shut). From the priming
// knock to the ebb, Studs below the crust of a tidal room stop grazing and creep above it; in the
// bottom row they creep up toward the highest back-plane node. Bud: reserve over 0.9 on a site
// over 0.6, room under its 4.1 cap, map under the clamp. Starve: 120 s at zero reserve.
// Floats (count per water node). Hunger empties in 300 s; a raft on the line within 60 px of a
// bead-string whose tip reaches the line grazes g = (1 - reserve) / 0.4 of its time, drawing
// 0.003/s and restoring 0.04 per bead (one bead per 3 s). A node whose water drained or whose
// line is above the frame sends its raft to the nearest node on the line, through an exit if
// the water joins there; with nowhere to go it sinks (no feeding). Spawn at high slack: a raft
// of 4 or more over 0.8 releases 1 or 2. Starve: 60 s at zero reserve.
// Lintels (records, R5c, R6). Hunger empties in 480 s; one catch per 60 s at a node with Floats
// within 60 px (a catch sets hunger to 0, 4.3). From the knock to high slack's end it walks to
// its roost (r30; the highest wader node of its room while r30 has no grid), at the ebb it
// comes down to its lair, and with no prey for 40 s it wades on to another pool. Water over 45
// px at its feet sends it to shallower ground. Starves 180 s at full hunger.
import {
  BODY, COLS, MAP_COLS, MAX_SITES, PHASE, SPECIES, SPECIES_COUNT, TILE, W, H,
  type BodyType, type SimEnv, type SpeciesId,
} from '../contracts';
import { rnd } from '../core/rng';
import { BODY_OF, roomRange, speciesName } from './director';
import type { EcoEcology } from './growth';
import type { EcoNav } from './nav';

export const STUD = { HUNGER_S: 360, GRAZE: 0.002, RESTORE: 0.010, STARVE_S: 120, CLAMP_DRAIN: 0.5, MOVE_B: 0.2, LURE_PX: 80, BUD_S: 120, G_SPAN: 0.3 } as const;
export const FLOAT = { HUNGER_S: 300, GRAZE: 0.003, RESTORE: 0.04 / 3, STARVE_S: 60, REACH_PX: 60, TIP_PX: 45, G_SPAN: 0.4, MOVE_B: 0.2 } as const;
export const LINTEL = { HUNGER_S: 480, STARVE_S: 180, CATCH_S: 60, REACH_PX: 60, WADE_ON_S: 40, DEEP_PX: 45, HUNT_HUNGER: 0.4 } as const;
const FALL_PX = [24, 12, 8, 16, 24, 24, 24];             // light-fall size by species (1.3: at most 24)

export interface Abstract {
  countStep(room: number, species: number, env: SimEnv, eco: EcoEcology, nav: EcoNav, dt: number): void;
  recordStep(i: number, env: SimEnv, eco: EcoEcology, nav: EcoNav, dt: number): void;
  /** True from the priming knock until the ebb (RULINGS R6). */
  alarm(env: SimEnv): boolean;
}

const roomOx = (r: number) => (r % MAP_COLS) * W;
const roomOy = (r: number) => Math.floor(r / MAP_COLS) * H;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export function createAbstract(): Abstract {
  const px = new Float32Array(2);
  const scoreBuf = new Float32Array(256);
  let knockCycle = -1, knockTick = -1;

  const anchorPx = (nav: EcoNav, node: number, body: BodyType) => {
    const n = nav.nodes[node], t = nav.anchor(node, body);
    const r = n.room;
    if (t >= 0) { px[0] = roomOx(r) + (t % COLS) * TILE + 2.5; px[1] = roomOy(r) + Math.floor(t / COLS) * TILE + 2.5; }
    else { px[0] = n.tx * TILE + 2.5; px[1] = n.ty * TILE + 2.5; }
  };

  const alarm = (env: SimEnv): boolean => {
    const t = env.clock.tide;
    for (const e of env.events.now) if (e.kind === 'knock' && knockCycle !== t.cycle) { knockCycle = t.cycle; knockTick = env.tick; }
    if (t.phase === PHASE.FLOOD || t.phase === PHASE.HIGH_SLACK) return true;
    return t.phase === PHASE.LOW_SLACK && knockCycle === t.cycle && knockTick >= 0;
  };

  const die = (env: SimEnv, eco: EcoEcology, nav: EcoNav, node: number, species: number, body: BodyType) => {
    anchorPx(nav, node, body);
    eco.addCount(nav.nodes[node].room, node, species as SpeciesId, -1);
    env.events.emit({ kind: 'death', id: -1, species, wx: px[0], wy: px[1], by: -1 });
    eco.lightFall(px[0], px[1], FALL_PX[species]);
  };

  const moved = (env: SimEnv, eco: EcoEcology, nav: EcoNav, from: number, to: number, species: number) => {
    const a = nav.nodes[from].room, b = nav.nodes[to].room;
    if (a !== b) eco.log.push(env.tick, `migrate ${speciesName(species)} ${env.world.def.rooms[a]?.id} -> ${env.world.def.rooms[b]?.id}`);
  };

  /* ---------- Studs ---------- */
  const studStep = (room: number, env: SimEnv, eco: EcoEcology, nav: EcoNav, dt: number) => {
    const sp = SPECIES.STUD, body = BODY.CRAWLER, step = nav.step;
    const ids = eco.table.byRoom[room];
    if (!ids.length) return;
    const def = env.world.def.rooms[room];
    const crust = def && def.biome === 'tidal' && typeof def.tideHigh === 'number' ? def.tideHigh : -1;
    const bottom = Math.floor(room / MAP_COLS) === 2;
    const climb = alarm(env) && (crust >= 0 || bottom);
    const rng = env.rng.world;
    // score of each node as a place to graze
    for (let k = 0; k < ids.length; k++) {
      const id = ids[k], s = eco.table.site[id], a = nav.anchor(id, body);
      scoreBuf[k] = -Infinity;
      if (s < 0 || a < 0 || nav.depthAt(room, a, step) >= 0) continue;
      const b = eco.biomass[room * MAX_SITES + s];
      if (b < STUD.MOVE_B) continue;
      scoreBuf[k] = b / (1 + eco.counts[id * SPECIES_COUNT + sp]) + (eco.uncovered(room, s) < 30 ? 0.25 : 0);
    }
    for (let k = 0; k < ids.length; k++) {
      const id = ids[k], i = id * SPECIES_COUNT + sp;
      let n = eco.counts[i];
      if (n <= 0) continue;
      const a = nav.anchor(id, body);
      let R = eco.reserves[i];
      const wet = a >= 0 && nav.depthAt(room, a, step) >= 0;
      if (wet) {                                    // clamped shut where it is
        R -= (dt / STUD.HUNGER_S) * STUD.CLAMP_DRAIN;
      } else {
        R -= dt / STUD.HUNGER_S;
        const row = a >= 0 ? Math.floor(a / COLS) : 0;
        const below = climb && (crust >= 0 ? row >= crust : true);
        let dest = -1, destCost = Infinity;
        if (below) {
          // creep above the crust (or up toward the highest back-plane node in the bottom row)
          const lt = nav.local(id, body, step);
          let bestRow = crust >= 0 ? crust : row;
          for (let m = 0; m < ids.length; m++) {
            const t = nav.anchor(ids[m], body);
            if (t < 0 || lt[m] === Infinity || nav.depthAt(room, t, step) >= 0) continue;
            const ry = Math.floor(t / COLS);
            if (ry < bestRow || (ry === bestRow && lt[m] < destCost && dest >= 0)) { bestRow = ry; dest = ids[m]; destCost = lt[m]; }
          }
        } else {
          const s = eco.table.site[id];
          const b = s >= 0 ? eco.biomass[room * MAX_SITES + s] : 0;
          const food = s >= 0 && b >= STUD.MOVE_B && !eco.siteWet(room, s);
          anchorPx(nav, id, body);
          const fall = eco.fallFood(room, px[0], px[1], STUD.LURE_PX);
          const g = clamp01((1 - R) / STUD.G_SPAN);
          if (food) {
            const want = n * g * STUD.GRAZE * dt;
            const took = eco.graze(room, s, want);
            R += (want > 0 ? took / want : 0) * g * STUD.RESTORE * b * dt;
          } else if (fall > 0) {
            R += g * STUD.RESTORE * fall * dt;
          }
          // a better site within reach: b over the Studs already there
          const here = food ? b / n : fall > 0 ? fall : -1;
          const lt = nav.local(id, body, step);
          let best = here + 0.05;
          for (let m = 0; m < ids.length; m++) {
            if (ids[m] === id || scoreBuf[m] === -Infinity || lt[m] === Infinity) continue;
            if (climb && crust >= 0 && Math.floor(nav.anchor(ids[m], body) / COLS) >= crust) continue;
            const sc = scoreBuf[m] - lt[m] / 200;
            if (sc > best) { best = sc; dest = ids[m]; destCost = lt[m]; }
          }
          if (dest < 0 && !food && fall <= 0 && !climb) {
            // nothing in this room: the nearest fed site through an exit
            for (const nb of exitRooms(eco, nav, room)) {
              for (const c of eco.table.byRoom[nb]) {
                const sc = eco.table.site[c];
                if (sc < 0) continue;
                const bb = eco.biomass[nb * MAX_SITES + sc];
                if (bb < 0.4) continue;
                const cost = nav.cost(id, c, body, step);
                if (cost < destCost) { destCost = cost; dest = c; }
              }
            }
          }
          // bud
          if (food && R > 0.9 && b > 0.6 && !eco.director.noBreed[sp] && rng.chance((dt * n) / STUD.BUD_S)) {
            const [, cap] = roomRange(env.world.def, room, sp);
            if (eco.director.roomTotal(env, eco, room, sp) < cap && eco.director.total(env, eco, sp) < eco.director.clampMax[sp]) {
              eco.counts[i] = n + 1;
              R = (R * n + 0.5) / (n + 1) - 0.1;
              n += 1;
              eco.log.push(env.tick, `bud stud in ${def?.id} node ${id}`);
            }
          }
        }
        if (dest >= 0 && rng.chance(Math.min(1, (dt * n) / Math.max(2, destCost)))) {
          eco.reserves[i] = clamp01(R);
          eco.moveCount(id, dest, sp, 1);
          moved(env, eco, nav, id, dest, sp);
          n = eco.counts[i];
          if (n <= 0) continue;
          R = eco.reserves[i];
        }
      }
      if (R <= 0) {
        R = 0;
        eco.reserves[i] = 0;
        if (rng.chance(Math.min(1, (dt * n) / STUD.STARVE_S))) { die(env, eco, nav, id, sp, body); continue; }
      }
      eco.reserves[i] = clamp01(R);
    }
  };

  const nbRooms: number[] = [];
  const exitRooms = (eco: EcoEcology, nav: EcoNav, room: number): number[] => {
    nbRooms.length = 0;
    for (const id of eco.table.byRoom[room]) {
      const l = nav.nodes[id].link;
      if (l < 0) continue;
      const r = nav.nodes[l].room;
      if (!nbRooms.includes(r)) nbRooms.push(r);
    }
    return nbRooms;
  };

  /* ---------- Floats ---------- */
  const surfaceOk = (env: SimEnv, nav: EcoNav, id: number): number => {
    const a = nav.anchor(id, BODY.LINE);
    const r = nav.nodes[id].room;
    if (a < 0 || nav.depthAt(r, a, nav.step) < 0) return NaN;
    anchorPx(nav, id, BODY.LINE);
    const s = env.water.surfaceY(px[0], px[1]);
    return s === s && s >= roomOy(r) ? s : NaN;
  };
  const foodNode = new Int16Array(256);              // per node of the room: how many strings it reaches
  const foodList = new Int16Array(256 * 8);          // and which (at most 8)
  const floatFood = (env: SimEnv, eco: EcoEcology, nav: EcoNav, room: number, k: number, id: number, surface: number): number => {
    anchorPx(nav, id, BODY.LINE);
    const nx = px[0];
    let n = 0;
    for (const s of eco.sites(room)) {
      if (s.kind !== 'string' || n >= 8) continue;
      const b = eco.biomass[room * MAX_SITES + s.index];
      if (b < FLOAT.MOVE_B) continue;              // a string grazed under 0.2 is left to regrow (4.2 item 1)
      const ax = roomOx(room) + s.tx * TILE + 2.5, ay = roomOy(room) + s.ty * TILE + 2.5;
      if (Math.abs(ax - nx) > FLOAT.REACH_PX) continue;
      const line = env.water.surfaceY(ax, ay);
      if (line !== line || Math.abs(line - ay) > FLOAT.TIP_PX || Math.abs(line - surface) > 10) continue;
      foodList[k * 8 + n++] = s.index;
    }
    return n;
  };
  const isFloatNode = (eco: EcoEcology, nav: EcoNav, id: number) => {
    const n = nav.nodes[id];
    if (nav.anchor(id, BODY.LINE) < 0) return false;
    return n.kind === 'water' || n.kind === 'exit' || (n.kind === 'home' && eco.table.home[id] === SPECIES.FLOAT);
  };

  const floatStep = (room: number, env: SimEnv, eco: EcoEcology, nav: EcoNav, dt: number) => {
    const sp = SPECIES.FLOAT;
    const ids = eco.table.byRoom[room];
    if (!ids.length) return;
    const rng = env.rng.world;
    const tide = env.clock.tide;
    const bunch = tide.phase === PHASE.LOW_SLACK && alarm(env);    // from the knock to the first beat (R6)
    // where the line is, and what each node on it can eat
    for (let k = 0; k < ids.length; k++) {
      const id = ids[k];
      scoreBuf[k] = isFloatNode(eco, nav, id) ? surfaceOk(env, nav, id) : NaN;
      foodNode[k] = scoreBuf[k] === scoreBuf[k] ? floatFood(env, eco, nav, room, k, id, scoreBuf[k]) : 0;
    }
    for (let k = 0; k < ids.length; k++) {
      const id = ids[k], i = id * SPECIES_COUNT + sp;
      let n = eco.counts[i];
      if (n <= 0) continue;
      let R = eco.reserves[i] - dt / FLOAT.HUNGER_S;
      const surface = scoreBuf[k];
      let dest = -1;
      anchorPx(nav, id, BODY.LINE);
      const hx = px[0], hy = px[1];
      if (surface !== surface) {
        // the water left this node, or the line is above the frame: ride to the nearest line
        let bd = Infinity;
        for (let m = 0; m < ids.length; m++) {
          if (scoreBuf[m] !== scoreBuf[m]) continue;
          anchorPx(nav, ids[m], BODY.LINE);
          const d = Math.hypot(px[0] - hx, px[1] - hy);
          if (d < bd) { bd = d; dest = ids[m]; }
        }
        if (dest < 0) {
          // through an exit where the water joins
          for (let m = 0; m < ids.length && dest < 0; m++) {
            const l = nav.nodes[ids[m]].link;
            if (l < 0 || nav.nodes[ids[m]].kind !== 'exit') continue;
            const a = nav.anchor(ids[m], BODY.LINE);
            if (a < 0 || nav.depthAt(room, a, nav.step) < 0) continue;
            if (surfaceOk(env, nav, l) === surfaceOk(env, nav, l)) dest = l;
          }
        }
        if (dest >= 0) {
          eco.reserves[i] = clamp01(R);
          eco.moveCount(id, dest, sp, n);
          moved(env, eco, nav, id, dest, sp);
          continue;
        }
      } else if (bunch) {
        // the priming knock: rafts close up into the biggest raft on the same line within 60 px
        let big = -1, most = n;
        for (let m = 0; m < ids.length; m++) {
          if (ids[m] === id || scoreBuf[m] !== scoreBuf[m] || Math.abs(scoreBuf[m] - surface) > 10) continue;
          const c = eco.counts[ids[m] * SPECIES_COUNT + sp];
          if (c < most) continue;
          anchorPx(nav, ids[m], BODY.LINE);
          if (Math.abs(px[0] - hx) > FLOAT.REACH_PX) continue;
          most = c; big = ids[m];
        }
        if (big >= 0) {
          eco.reserves[i] = clamp01(R);
          eco.moveCount(id, big, sp, 1);
          n = eco.counts[i];
          if (n <= 0) continue;
          R = eco.reserves[i];
        }
      } else {
        const nf = foodNode[k];
        const g = clamp01((1 - R) / FLOAT.G_SPAN);
        if (nf > 0) {
          // the raft spreads over every tip it reaches, in proportion to what each has left
          const want = n * g * FLOAT.GRAZE * dt;
          let sum = 0, took = 0;
          for (let q = 0; q < nf; q++) sum += eco.biomass[room * MAX_SITES + foodList[k * 8 + q]];
          for (let q = 0; q < nf && sum > 0; q++) {
            const si = foodList[k * 8 + q];
            took += eco.graze(room, si, (want * eco.biomass[room * MAX_SITES + si]) / sum);
          }
          R += (want > 0 ? took / want : 0) * g * FLOAT.RESTORE * dt;
        } else {
          // drift toward a node on the line that has food
          let bd = Infinity;
          for (let m = 0; m < ids.length; m++) {
            if (foodNode[m] <= 0 || ids[m] === id) continue;
            anchorPx(nav, ids[m], BODY.LINE);
            if (Math.abs(scoreBuf[m] - surface) > 10) continue;
            const d = Math.abs(px[0] - hx) + eco.counts[ids[m] * SPECIES_COUNT + sp] * 4;
            if (d < bd) { bd = d; dest = ids[m]; }
          }
          if (dest >= 0 && rng.chance(Math.min(1, (dt * n * 5) / Math.max(5, bd)))) {
            eco.reserves[i] = clamp01(R);
            eco.moveCount(id, dest, sp, 1);
            moved(env, eco, nav, id, dest, sp);
            n = eco.counts[i];
            if (n <= 0) continue;
            R = eco.reserves[i];
          }
        }
        // spawn at high slack, once per node per cycle
        // a raft is every count on the same line within 60 px (rafts of 3 to 9 span a few nodes)
        let raft = 0;
        if (tide.phase === PHASE.HIGH_SLACK && R > 0.8 && spawned[id] !== tide.cycle) {
          for (let m = 0; m < ids.length; m++) {
            if (scoreBuf[m] !== scoreBuf[m] || Math.abs(scoreBuf[m] - surface) > 10) continue;
            anchorPx(nav, ids[m], BODY.LINE);
            if (Math.abs(px[0] - hx) <= FLOAT.REACH_PX) raft += eco.counts[ids[m] * SPECIES_COUNT + sp];
          }
        }
        if (tide.phase === PHASE.HIGH_SLACK && raft >= 4 && R > 0.8 && !eco.director.noBreed[sp] && spawned[id] !== tide.cycle) {
          for (let m = 0; m < ids.length; m++) {            // one spawning per raft
            if (scoreBuf[m] !== scoreBuf[m] || Math.abs(scoreBuf[m] - surface) > 10) continue;
            anchorPx(nav, ids[m], BODY.LINE);
            if (Math.abs(px[0] - hx) <= FLOAT.REACH_PX) spawned[ids[m]] = tide.cycle;
          }
          spawned[id] = tide.cycle;
          const [, cap] = roomRange(env.world.def, room, sp);
          const room_n = eco.director.roomTotal(env, eco, room, sp);
          const all = eco.director.total(env, eco, sp);
          const k2 = Math.min(1 + rng.int(2), cap - room_n, eco.director.clampMax[sp] - all);
          if (k2 > 0) {
            eco.counts[i] = n + k2;
            R = (R * n + 0.3 * k2) / (n + k2);
            n += k2;
            eco.log.push(env.tick, `spawn ${k2} float seedling${k2 > 1 ? 's' : ''} in ${env.world.def.rooms[room]?.id} node ${id}`);
          }
        }
      }
      if (R <= 0) {
        R = 0;
        eco.reserves[i] = 0;
        if (rng.chance(Math.min(1, (dt * n) / FLOAT.STARVE_S))) { die(env, eco, nav, id, sp, BODY.LINE); continue; }
      }
      eco.reserves[i] = clamp01(R);
    }
  };
  let spawned = new Int32Array(0);

  /* ---------- records ---------- */
  const roostOf = (env: SimEnv, eco: EcoEcology, nav: EcoNav, i: number, room: number): number => {
    // the r30 roost: its Lintel home, else its den, else any wader node of r30
    const r30 = 3;
    if (eco.table.gridded[r30]) {
      let any = -1;
      for (const id of eco.table.byRoom[r30]) {
        if (nav.anchor(id, BODY.WADER) < 0) continue;
        if (eco.table.home[id] === SPECIES.LINTEL) return id;
        if (any < 0 || nav.nodes[id].kind === 'den') any = id;
      }
      if (any >= 0 && nav.cost(env.store.node[i], any, BODY.WADER, nav.step) < Infinity) return any;
    }
    return nav.highestNode(room, BODY.WADER, nav.step);
  };

  /** A pool or a Lintel lair on its ground in this room or the next: near the most Floats when
   *  hungry, else one by the creature's own stream. */
  const wadeGoal = (i: number, env: SimEnv, eco: EcoEcology, nav: EcoNav, at: number, hungry: boolean): number => {
    const st = env.store, body = BODY.WADER, step = nav.step, room = nav.nodes[at].room;
    const cand: number[] = scratchList;
    cand.length = 0;
    const consider = (r: number) => {
      for (const id of eco.table.byRoom[r]) {
        const n = nav.nodes[id];
        if (id === at || (n.kind !== 'water' && !(n.kind === 'home' && eco.table.home[id] === SPECIES.LINTEL))) continue;
        if (nav.anchor(id, body) < 0 || nav.cost(at, id, body, step) === Infinity) continue;
        cand.push(id);
      }
    };
    consider(room);
    for (const r of exitRooms(eco, nav, room)) consider(r);
    if (!cand.length) return -1;
    let pick = -1, most = 0;
    if (hungry) {
      for (const c of cand) {
        const cr = nav.nodes[c].room;
        anchorPx(nav, c, body);
        const cx = px[0];
        let f = 0;
        for (const id of eco.table.byRoom[cr]) {
          const fc = eco.counts[id * SPECIES_COUNT + SPECIES.FLOAT];
          if (fc <= 0) continue;
          anchorPx(nav, id, BODY.LINE);
          if (Math.abs(px[0] - cx) <= LINTEL.REACH_PX) f += fc;
        }
        if (f > most) { most = f; pick = c; }
      }
    }
    return pick >= 0 ? pick : cand[Math.floor(rnd(st.rng, i) * cand.length)];
  };

  const lintelStep = (i: number, env: SimEnv, eco: EcoEcology, nav: EcoNav, dt: number) => {
    const st = env.store, body = BODY.WADER, step = nav.step;
    if (st.node[i] < 0) st.node[i] = nav.nearest(st.x[i], st.y[i], body);
    if (st.node[i] < 0) return;
    if (st.home[i] < 0) st.home[i] = st.node[i];
    // needs
    st.hunger[i] = Math.min(1, st.hunger[i] + dt / LINTEL.HUNGER_S);
    if (st.hunger[i] >= 1) {
      st.reserve[i] -= dt / LINTEL.STARVE_S;
      if (st.reserve[i] <= 0) { st.kill(i, -1); return; }
    } else st.reserve[i] = 1;
    st.rest[i] = Math.min(1, st.rest[i] + dt / LINTEL.WADE_ON_S);   // plain rules: "no prey seen" timer as a need
    // travel
    if (st.timer[i] > 0) {
      st.timer[i] -= dt;
      if (st.timer[i] > 0) return;
      const from = nav.nearest(st.x[i], st.y[i], body);
      anchorPx(nav, st.node[i], body);
      st.x[i] = px[0]; st.y[i] = px[1];
      if (from >= 0) moved(env, eco, nav, from, st.node[i], SPECIES.LINTEL);
    }
    const at = st.node[i], room = nav.nodes[at].room, tide = env.clock.tide;
    const a = nav.anchor(at, body);
    const depth = a >= 0 ? nav.depthAt(room, a, step) : 0;
    // behaviour (the plain ids: 0 frame, 1 wade on, 2 roost, 3 come down, 4 retreat)
    let goal = -1, beh = 0;
    const roosting = alarm(env);
    if (depth > LINTEL.DEEP_PX || (a >= 0 && !nav.legalTile(room, a, body, step))) {
      beh = 4;
      let bd = Infinity;
      const lt = nav.local(at, body, step);
      const ids = eco.table.byRoom[room];
      for (let m = 0; m < ids.length; m++) {
        const t = nav.anchor(ids[m], body);
        if (t < 0 || ids[m] === at || !nav.legalTile(room, t, body, step)) continue;
        const c = lt[m] === Infinity ? 1e6 + Math.abs(nav.nodes[ids[m]].ty - nav.nodes[at].ty) : lt[m];
        if (c < bd) { bd = c; goal = ids[m]; }
      }
    } else if (roosting) {
      beh = 2;
      goal = roostOf(env, eco, nav, i, room);
    } else if (tide.phase === PHASE.EBB && st.behaviour[i] === 2) {
      // come down within 20 s of the ebb: to its lair, or hungry, after the rafts on the falling water
      beh = 3;
      goal = st.hunger[i] >= LINTEL.HUNT_HUNGER ? wadeGoal(i, env, eco, nav, at, true) : st.home[i];
      st.target[i] = goal;
    } else if (st.behaviour[i] === 3 && st.target[i] >= 0 && at !== st.target[i] && tide.phase === PHASE.EBB) {
      beh = 3; goal = st.target[i];
    } else {
      // frame here; a catch when Floats come within reach
      anchorPx(nav, at, body);
      const lx = px[0], ly = px[1];
      let prey = -1, most = 0;
      for (const id of eco.table.byRoom[room]) {
        const c = eco.counts[id * SPECIES_COUNT + SPECIES.FLOAT];
        if (c <= 0) continue;
        anchorPx(nav, id, BODY.LINE);
        if (Math.abs(px[0] - lx) > LINTEL.REACH_PX || Math.abs(px[1] - ly) > 66) continue;
        if (c > most) { most = c; prey = id; }
      }
      if (prey >= 0 && st.hunger[i] >= LINTEL.HUNT_HUNGER && rnd(st.rng, i) < dt / LINTEL.CATCH_S) {
        anchorPx(nav, prey, BODY.LINE);
        eco.addCount(room, prey, SPECIES.FLOAT, -1);
        env.events.emit({ kind: 'death', id: -1, species: SPECIES.FLOAT, wx: px[0], wy: px[1], by: i });
        st.hunger[i] = 0; st.rest[i] = 0;
      }
      if (prey >= 0) st.rest[i] = Math.min(st.rest[i], 0.5);
      if (st.behaviour[i] === 1 && st.target[i] >= 0 && st.target[i] !== at) { beh = 1; goal = st.target[i]; }
      else if (st.rest[i] >= 1) {
        // wade on: a pool or a lair on its ground, toward the rafts when hungry
        goal = wadeGoal(i, env, eco, nav, at, st.hunger[i] >= LINTEL.HUNT_HUNGER);
        if (goal >= 0) { beh = 1; st.target[i] = goal; }
        st.rest[i] = 0;
      }
    }
    if (beh !== st.behaviour[i]) st.behaviour[i] = beh;
    if (beh !== 1 && beh !== 3) st.target[i] = -1;
    if (goal < 0 || goal === at) { if (beh === 1) { st.behaviour[i] = 0; st.target[i] = -1; } return; }
    const next = nav.nextHop(at, goal, body, step);
    if (next < 0) { if (beh === 1) { st.behaviour[i] = 0; st.target[i] = -1; } return; }
    st.timer[i] = Math.max(dt, nav.cost(at, next, body, step));
    st.node[i] = next;
  };
  const scratchList: number[] = [];

  const genericStep = (i: number, env: SimEnv, _eco: EcoEcology, nav: EcoNav, dt: number) => {
    // a species with no def and no plain rules yet: it holds its lair (round 2 and 3 species)
    const st = env.store;
    if (st.node[i] < 0) st.node[i] = nav.nearest(st.x[i], st.y[i], BODY_OF[st.species[i]] as BodyType);
    if (st.timer[i] > 0) st.timer[i] = Math.max(0, st.timer[i] - dt);
  };

  return {
    alarm,
    countStep(room, species, env, eco, nav, dt) {
      if (spawned.length !== nav.nodes.length) spawned = new Int32Array(nav.nodes.length).fill(-1);
      if (species === SPECIES.STUD) studStep(room, env, eco, nav, dt);
      else if (species === SPECIES.FLOAT) floatStep(room, env, eco, nav, dt);
    },
    recordStep(i, env, eco, nav, dt) {
      if (env.store.species[i] === SPECIES.LINTEL) lintelStep(i, env, eco, nav, dt);
      else genericStep(i, env, eco, nav, dt);
    },
  };
}

