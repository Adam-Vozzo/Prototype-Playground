// Float: the tiny flocking grazer of the tide line (CREATURES.md 2.1, 4.2, 4.3; RULINGS R6).
// Owner: species (assignment 13). Node-safe, erasable syntax, no allocation per tick.
//
// Sim body: one chunk r 3, buoyant: its y is the line at its x (Water.surfaceY), and x is all
// it steers. It moves in darts (6 px in 4 ticks, peak 90 px/s) with a hold of 0.5 to 1.5 s
// between them (seeded per individual), steered by 1D boids along the line: separation 10 px
// (hard 8), alignment of dart direction 0.5, cohesion to the raft centre within 60 px 0.3, bead
// tips within 30 px 0.8 x hunger, light gradient 0.6 x hunger, flee 2.0. It cannot leave the line.
//
// Behaviours (store.behaviour): 0 raft, 1 graze, 2 seek light, 3 startle, 4 sink, 5 doze,
// 6 bunch (the priming knock, R6), 7 stranded (its water drained away). Spawning at high slack
// is an instant act of the sense step. Needs: hunger = 1 - reserve, emptied in 300 s; fear,
// half-life 4 s. A seedling's growth is store.timer (seconds left), two tides in all.
//
// What a bite restores (CREATURES.md 4.3, R6): one bead nibbled every 3 s while grazing takes
// 0.009 b from the string (0.003 b/s, 1.3) and gives back 0.04 of hunger; a light-fall on the
// line feeds it as grazing at the light-fall's b. Values confirmed by the soak run (BITE below).
//
// Rig (cosmetic): the hull and keel are eblib.floater's stamped pattern; the hull bobs on the
// line through a follower (f 2.5 Hz, z 0.35); the keel is a pendulum spring (f 1.5 Hz, z 0.3)
// against acceleration; the gut core leans -1..1 px with velocity; two outriggers of 3 + 3 px
// by two-bone IK to pads planted on the line, which skate (a pad over 4 px from its home steps,
// alternating, 4 ticks a step) and ring the line where they plant.
//
// The three alive details (2.1): (1) a pad re-plants whenever the line ripples under it, leaving
// pairs of T2 rings; (2) after every dart the keel swings and the dome tilts 1 px, and the gut
// light slops a pixel behind; (3) when a bead tip reaches the line nearby the whole raft leans
// toward it at once (alignment) before anyone darts.
import {
  BODY, DT, DYN, H, MAP_COLS, MAX_SITES, MAX_SMALL_LAMPS, P, PHASE, REL, SENSE_EVERY, SPECIES, SPECIES_COUNT,
  TILE, W, WHO,
  type DrawEnv, type SimEnv, type SpeciesDef,
} from '../contracts';
import { rnd } from '../core/rng';
import { decay, logistic, pick, relation, relIntensity, relType, urgency2 } from '../kit/brain';
import { twoBone } from '../kit/ik';
import { SCRATCH, clearTones, dot, line1, stamp } from '../kit/raster';
import { follower, reset, track, type Follower } from '../kit/spring';
import { stringLength } from '../bake/flora';
import { isEcoEcology, type EcoEcology } from '../eco/growth';
import { anchorPx, isEcoNav, type EcoNav } from '../eco/nav';
import { roomRange } from '../eco/director';
import { alarmOf, lampRank } from './stud';

/** The Float's numbers (CREATURES.md 2.1, 4.2, 4.3). */
export const BITE = {
  BEAD: 0.04,          // hunger restored by one bead (4.3, set by assignment 13)
  BEAD_S: 3,           // one bead per 3 s while grazing
  BEAD_B: 0.009,       // b one bead takes from its string (0.003 b/s, 1.3)
} as const;
export const FLOAT = {
  HUNGER_S: 300, STARVE_S: 60, FEAR_HALF_TICKS: 240, DART_TICKS: 4, DART_PX: 6, HOLD0: 0.5, HOLD1: 1.5,
  SEP: 10, SEP_HARD: 8, NEIGH_PX: 40, RAFT_PX: 60, FOOD_PX: 30, LIGHT_PX: 40, VIB_PX: 24,
  TIP_MAX: 45, MOVE_B: 0.2, SEED_S: 540, GRAZE_DX: 3,
} as const;

const B = { RAFT: 0, GRAZE: 1, LIGHT: 2, STARTLE: 3, SINK: 4, DOZE: 5, BUNCH: 6, STRANDED: 7 } as const;
const NB = 8;
const HOLD = 30;
const SENSE_DT = SENSE_EVERY * DT;

interface FloatSim {
  dartT: number; dartV: number;    // ticks left in a dart, px per tick
  holdT: number;                   // seconds to the next dart
  holdBase: number;                // this individual's hold, 0.5..1.5 s
  lastDir: number;                 // -1, 0, 1: the last dart's direction (alignment)
  flee: number; fleeDir: number; fleeGap: number;
  shutT: number;                   // seconds the gut stays shut
  blocked: boolean;                // the last dart hit the end of its water
  s0: Float32Array; s1: Float32Array;   // S(x) at x - 12, x, x + 12, one and two senses ago
  beadT: number;
  food: number; foodX: number;     // string site and the x of its tip, or -1
  leanT: number; leanDir: number;
  starve: number;
  bright: number;                  // seconds of the brighter gut after a bite
  ppx: number; ppy: number;        // the player one sense ago
  desire: number;
  threatX: number;
  wander: number;
  spawnCycle: number;
  dartEnd: number;                 // ticks since the last dart ended (for the rig)
  push: number;                    // a neighbour's blocked dart asks it to make room: -1, 0, 1
  scores: Float32Array;
}

interface FloatRig {
  bob: Follower; keel: Follower; lean: Follower;
  vx: number; ax: number;
  pad: Float32Array;               // x of the two pads
  from: Float32Array; to: Float32Array; t: Int8Array;   // a pad's step: from, to, tick (-1 planted)
  line: Float32Array;              // the line under each pad last tick
  next: number;                    // which pad steps next
  tilt: number;                    // dome tilt -1..1, set after a dart
  tiltT: number;
  ring: Float32Array; rings: number;   // rings to write on the line this frame (planted pads)
}

const simOf = (env: SimEnv, i: number): FloatSim | null => (env.store.sim[i] as FloatSim | null) ?? null;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const roomOf = (wx: number, wy: number): number => {
  const c = Math.floor(wx / W), r = Math.floor(wy / H);
  return c < 0 || r < 0 || c >= MAP_COLS || r >= 3 ? -1 : r * MAP_COLS + c;
};

/** The line at x near y, or NaN when there is no water there. */
function lineAt(env: SimEnv, x: number, y: number): number {
  const s = env.water.surfaceY(x, y + 2);
  return s === s ? s : NaN;
}

/** Slack water +- 15 s (CREATURES.md 2.1: Doze). */
function slackish(env: SimEnv): boolean {
  const t = env.clock.tide, p = env.world.def.tide;
  if (t.phase === PHASE.LOW_SLACK || t.phase === PHASE.HIGH_SLACK) return true;
  const dur = t.phase === PHASE.FLOOD ? p.flood : p.ebb;
  return t.u * dur < 15 || (1 - t.u) * dur < 15;
}

/** The nearest bead-string tip at the line within reach: its site, tip x in tipX[0]. */
const tipX = new Float32Array(1);
function tipNear(eco: EcoEcology, room: number, x: number, line: number, reach: number): number {
  const sites = eco.sites(room);
  const ox = (room % MAP_COLS) * W, oy = Math.floor(room / MAP_COLS) * H;
  let best = -1, bd = reach + 0.5;
  for (let k = 0; k < sites.length; k++) {
    const s = sites[k];
    if (s.kind !== 'string') continue;
    const b = eco.biomass[room * MAX_SITES + s.index];
    if (b < FLOAT.MOVE_B) continue;
    const ax = ox + s.tx * TILE + 2, ay = oy + s.ty * TILE;
    const len = Math.max(4, stringLength(ax, ay) * (0.2 + 0.8 * b));
    if (Math.abs(line - ay) > len) continue;                // the tip does not reach the line
    const d = Math.abs(ax + 0.5 - x);
    if (d < bd) { bd = d; best = s.index; tipX[0] = ax + 0.5; }
  }
  return best;
}

function sense(i: number, env: SimEnv): void {
  const st = env.store, s = simOf(env, i);
  if (!s) return;
  const eco = isEcoEcology(env.eco) ? env.eco : null;
  if (!eco) return;
  const x = st.x[i], y = st.y[i], room = roomOf(x, y);
  if (room < 0) return;
  const hunger = st.hunger[i];
  const line = lineAt(env, x, y);
  const wet = line === line;
  // ---- shadow: S(x) at x - 12, x, x + 12 is tracked for the rig; the startle is a body moving
  // over it (S itself carries the raft's own gut lamps, so its drops are not shadows: a raft
  // would startle itself every time a neighbour's gut shut) ----
  for (let k = 0; k < 3; k++) { s.s1[k] = s.s0[k]; s.s0[k] = env.light.line(x + (k - 1) * 12, y); }
  // something moving over it (a shadow), or under it (pressure, F6 for the player moving under)
  const p = env.player;
  const pvx = (p.wx - s.ppx) / SENSE_DT, pvy = (p.wy - s.ppy) / SENSE_DT;
  const pmoving = pvx * pvx + pvy * pvy > 12 * 12;
  s.ppx = p.wx; s.ppy = p.wy;
  if (p.alive && pmoving) {
    const dx = p.wx - x, dy = p.wy - y;
    if (Math.abs(dx) < 10 && dy > 0 && dy < 12 && p.inWater) { st.fear[i] += 0.75; s.threatX = p.wx; }
    else if (Math.abs(dx) < 8 && dy < -4 && dy > -40 && !p.inWater) { st.fear[i] += 0.5; s.threatX = p.wx; }
  }
  for (let j = 1; j < st.high; j++) {
    if (j === i || !st.alive[j] || !st.real[j]) continue;
    const sp = st.species[j];
    if (sp === SPECIES.FLOAT || sp === SPECIES.STUD) continue;
    const rel = relation(env.species, SPECIES.FLOAT, sp);
    if (relType(rel) !== REL.FEARS) continue;
    const dx = st.x[j] - x, dy = st.y[j] - y;
    const v2 = st.vx[j] * st.vx[j] + st.vy[j] * st.vy[j];
    if (Math.abs(dx) < 24 && Math.abs(dy) < 60 && v2 > 16) { st.fear[i] += relIntensity(rel) * 0.5; s.threatX = st.x[j]; }
  }
  // ---- the raft: Floats on the same line ----
  let sep = 0, align = 0, nAlign = 0, cx = 0, nc = 0, raft = 1;
  const bunchOn = alarmOf(env) && env.clock.tide.phase === PHASE.LOW_SLACK;
  const dozeOn = slackish(env) && st.fear[i] < 0.1;
  const SEP = bunchOn ? 8 : st.behaviour[i] === B.DOZE ? 9 : FLOAT.SEP;
  for (let j = 1; j < st.high; j++) {
    if (j === i || !st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.FLOAT) continue;
    const dx = st.x[j] - x;
    if (Math.abs(st.y[j] - y) > 6 || Math.abs(dx) > FLOAT.RAFT_PX) continue;
    raft++;
    cx += dx; nc++;
    if (Math.abs(dx) > FLOAT.NEIGH_PX) continue;
    const sj = st.sim[j] as FloatSim | null;
    if (sj && sj.lastDir !== 0) { align += sj.lastDir; nAlign++; }
    const ad = Math.abs(dx);
    if (ad < SEP) sep -= (dx > 0 ? 1 : dx < 0 ? -1 : (i < j ? 1 : -1)) * ((SEP - ad) / SEP) * (ad < FLOAT.SEP_HARD ? 2 : 1);
  }
  const coh = nc > 0 ? Math.max(-1, Math.min(1, cx / nc / 30)) : 0;
  const ali = nAlign > 0 ? align / nAlign : 0;
  // ---- food: a bead tip at the line within 30 px ----
  const noEat = eco.director.total(env, eco, SPECIES.FLOAT) > eco.director.clampMax[SPECIES.FLOAT] && (st.seed[i] & 3) === 0;
  const prevFood = s.food;
  s.food = wet && !noEat ? tipNear(eco, room, x, line, FLOAT.FOOD_PX) : -1;
  s.foodX = s.food >= 0 ? tipX[0] : -1;
  if (s.food >= 0 && prevFood < 0) {
    // alive detail 3: the raft leans toward it at once, before anyone darts
    const dir = s.foodX > x ? 1 : -1;
    for (let j = 1; j < st.high; j++) {
      if (!st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.FLOAT) continue;
      if (Math.abs(st.y[j] - y) > 6 || Math.abs(st.x[j] - x) > FLOAT.NEIGH_PX) continue;
      const sj = st.sim[j] as FloatSim | null;
      if (!sj || sj.leanT > 0) continue;
      sj.leanT = 0.4; sj.leanDir = s.foodX > st.x[j] ? 1 : -1; sj.holdT = Math.max(sj.holdT, 0.4);
    }
    s.leanDir = dir;
  }
  // ---- light: phototaxis within 40 px (food and the player's glow alike) ----
  const gl = env.light.at(x + 20, y - 4, i) - env.light.at(x - 20, y - 4, i);
  const grad = Math.min(1, Math.abs(gl) * 4);
  // ---- scores ----
  const sc = s.scores;
  sc.fill(NaN);
  sc[B.RAFT] = 0.3;
  if (s.food >= 0) sc[B.GRAZE] = urgency2(hunger) * 1.0 + 0.05;
  if (grad > 0.05) sc[B.LIGHT] = 0.6 * hunger * grad;
  sc[B.STARTLE] = logistic(st.fear[i], 0.4);
  if (sc[B.STARTLE] < 0.05) sc[B.STARTLE] = NaN;
  if ((st.fear[i] > 0.6 && s.blocked) || (st.behaviour[i] === B.SINK && st.fear[i] >= 0.2)) sc[B.SINK] = 1.5;
  if (dozeOn && hunger < 0.6) sc[B.DOZE] = 0.35;
  if (bunchOn) sc[B.BUNCH] = 0.95;
  if (!wet) sc[B.STRANDED] = 3;
  const prev = st.behaviour[i];
  const beh = pick(sc, NB, prev, 0.1, st.hold[i]);
  if (beh !== prev) {
    st.behaviour[i] = beh; st.hold[i] = HOLD;
    if (beh === B.STARTLE) {
      s.flee = 3; s.fleeGap = 0; s.shutT = 2;
      s.fleeDir = s.threatX > x ? -1 : s.threatX < x ? 1 : (rnd(st.rng, i) < 0.5 ? -1 : 1);
    }
  }
  // ---- the desire along the line ----
  if (rnd(st.rng, i) < 0.03) s.wander = rnd(st.rng, i) < 0.5 ? -0.25 : 0.25;
  const h = hunger;
  let kc = 0.3, kf = 0.8 * h, kl = 0.6 * h, kw = 1;
  if (beh === B.BUNCH) { kc = 0.9; kw = 0; }
  else if (beh === B.DOZE) { kc = 0.6; kw = 0; kf = 0; kl = 0; }
  else if (beh === B.GRAZE) { kw = 0; kl = 0; kf = 1.2; }
  else if (beh === B.LIGHT) { kw = 0.3; kl = 0.9; }
  let food = 0;
  if (s.food >= 0) { const d = s.foodX - x; food = Math.abs(d) <= FLOAT.GRAZE_DX ? 0 : Math.max(-1, Math.min(1, d / 6)); }
  s.desire = sep + 0.5 * ali + kc * coh + kf * food + kl * (gl > 0 ? grad : -grad) + kw * s.wander + 0.6 * s.push;
  s.push = 0;
  // ---- spawn: high slack, reserve over 0.8, a raft of 4 or more, once per raft ----
  const tide = env.clock.tide;
  if (tide.phase === PHASE.HIGH_SLACK && st.reserve[i] > 0.8 && raft >= 4 && s.spawnCycle !== tide.cycle
    && st.timer[i] <= 0 && !eco.director.noBreed[SPECIES.FLOAT]) {
    const [, cap] = roomRange(env.world.def, room, SPECIES.FLOAT);
    const inRoom = eco.director.roomTotal(env, eco, room, SPECIES.FLOAT), all = eco.director.total(env, eco, SPECIES.FLOAT);
    const k = Math.min(1 + (rnd(st.rng, i) < 0.5 ? 1 : 0), cap - inRoom, eco.director.clampMax[SPECIES.FLOAT] - all);
    for (let j = 1; j < st.high; j++) {
      if (!st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.FLOAT) continue;
      if (Math.abs(st.y[j] - y) > 6 || Math.abs(st.x[j] - x) > FLOAT.RAFT_PX) continue;
      const sj = st.sim[j] as FloatSim | null;
      if (sj) sj.spawnCycle = tide.cycle;
    }
    s.spawnCycle = tide.cycle;
    for (let n = 0; n < k; n++) {
      const sx = x + (n === 0 ? -3 : 3);
      if (!(lineAt(env, sx, y) === lineAt(env, sx, y))) continue;
      const j = st.spawn(SPECIES.FLOAT, sx, y, (st.seed[i] * 2246822519 + env.tick * 31 + n) >>> 0);
      if (j < 0) break;
      st.real[j] = 1;
      st.reserve[j] = 0.3; st.hunger[j] = 0.7; st.timer[j] = FLOAT.SEED_S;
      def.enter(j, env);
      st.reserve[i] = Math.max(0, st.reserve[i] - 0.2);
    }
    if (k > 0) eco.log.push(env.tick, `spawn ${k} float seedling${k > 1 ? 's' : ''} in ${env.world.def.rooms[room]?.id} (real)`);
  }
}

/** A dart ending at tx keeps the hard spacing: no Float on the line lands (or sits) within 8 px
 *  of tx unless it is already that close (a dart never closes a gap below 8 px). */
function landingClear(env: SimEnv, i: number, x: number, y: number, tx: number, push = 0): boolean {
  const st = env.store;
  for (let j = 1; j < st.high; j++) {
    if (j === i || !st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.FLOAT) continue;
    if (Math.abs(st.y[j] - y) > 6) continue;
    const sj = st.sim[j] as FloatSim | null;
    const xj = st.x[j] + (sj && sj.dartT > 0 ? sj.dartV * sj.dartT : 0);
    const after = Math.abs(xj - tx);
    if (after < FLOAT.SEP_HARD && after < Math.abs(xj - x)) {
      if (push !== 0 && sj) { sj.push = push; sj.holdT = Math.min(sj.holdT, 0.15); }
      return false;
    }
  }
  return true;
}

function update(i: number, env: SimEnv): void {
  const st = env.store, s = simOf(env, i);
  if (!s) return;
  if (st.hold[i] > 0) st.hold[i]--;
  st.fear[i] = decay(st.fear[i], FLOAT.FEAR_HALF_TICKS);
  if (s.shutT > 0) s.shutT -= DT;
  if (s.bright > 0) s.bright -= DT;
  if (s.leanT > 0) s.leanT -= DT;
  if (st.timer[i] > 0) st.timer[i] = Math.max(0, st.timer[i] - DT);
  s.dartEnd++;
  let x = st.x[i];
  const y = st.y[i];
  // line vibration: ripples, splashes, drips within 24 px (events of this tick)
  const ev = env.events.now;
  for (let k = 0; k < ev.length; k++) {
    const e = ev[k];
    if (e.kind === 'ripple') {
      if (Math.abs(e.wx - x) < FLOAT.VIB_PX && Math.abs(e.wy - y) < 12) { st.fear[i] += 0.35; s.threatX = e.wx; }
    } else if (e.kind === 'sound' && (e.tag === 'splash' || e.tag === 'burst' || e.tag === 'drip' || e.tag === 'strike' || e.tag === 'land')) {
      if (Math.abs(e.wx - x) < FLOAT.VIB_PX && Math.abs(e.wy - y) < 16) { st.fear[i] += e.loud; s.threatX = e.wx; }
    }
  }
  // needs
  const beh = st.behaviour[i];
  st.reserve[i] -= DT / FLOAT.HUNGER_S;
  // darts: a flee is 3 darts 0.25 s apart; otherwise the desire, after the hold
  if (s.dartT <= 0) {
    if (beh === B.STARTLE && s.flee > 0) {
      if (--s.fleeGap <= 0) { s.dartT = FLOAT.DART_TICKS; s.dartV = s.fleeDir * FLOAT.DART_PX / FLOAT.DART_TICKS; s.flee--; s.fleeGap = 15; }
    } else if (beh !== B.SINK && beh !== B.STRANDED) {
      s.holdT -= DT;
      const need = beh === B.DOZE ? 0.45 : 0.15;
      if (s.holdT <= 0 && s.leanT <= 0 && Math.abs(s.desire) > need) {
        const dir = s.desire > 0 ? 1 : -1;
        // the longest dart, 6 px down to 2, that lands clear of the raft
        let len: number = FLOAT.DART_PX;
        while (len >= 2 && !landingClear(env, i, x, y, x + dir * len, len === 2 ? dir : 0)) len--;
        if (len >= 2) {
          s.dartT = FLOAT.DART_TICKS; s.dartV = dir * len / FLOAT.DART_TICKS;
          s.holdT = s.holdBase * (0.8 + 0.4 * rnd(st.rng, i));
        } else s.holdT = 0.1;
      }
    }
  }
  st.vx[i] = 0; st.vy[i] = 0;
  if (s.dartT > 0) {
    const nx = x + s.dartV;
    const nl = lineAt(env, nx, y);
    if (nl === nl && Math.abs(nl - y) <= 4 && !env.world.solidAt(nx + (s.dartV > 0 ? 3 : -3), nl + 1, WHO.ANIMAL)) {
      x = nx; st.x[i] = x; st.vx[i] = s.dartV * 60; s.blocked = false;
      s.lastDir = s.dartV > 0 ? 1 : -1;
      st.facing[i] = s.dartV > 0 ? 1 : -1;
    } else { s.blocked = true; s.dartT = 1; if (beh === B.STARTLE) s.fleeDir = -s.fleeDir; }
    if (--s.dartT <= 0) s.dartEnd = 0;
  }
  // ride the line; with no water under it, settle onto whatever it was floating over
  const line = lineAt(env, x, y);
  if (line === line) st.y[i] = line;
  else if (!env.world.solidAt(x, y + 4, WHO.ANIMAL)) { st.y[i] = y + 1; st.vy[i] = 60; }
  // graze: one bead every 3 s with the tip within 3 px
  if (beh === B.GRAZE && s.food >= 0 && Math.abs(s.foodX - x) <= FLOAT.GRAZE_DX + 1 && isEcoEcology(env.eco)) {
    s.beadT -= DT;
    if (s.beadT <= 0) {
      s.beadT = BITE.BEAD_S;
      const room = roomOf(x, st.y[i]);
      const took = env.eco.graze(room, s.food, BITE.BEAD_B);
      if (took > 0) { st.reserve[i] += BITE.BEAD * (took / BITE.BEAD_B); s.bright = 3; }
    }
  } else if (isEcoEcology(env.eco) && beh !== B.STARTLE && beh !== B.SINK) {
    // a light-fall on the line feeds it as grazing at its own b
    const room = roomOf(x, st.y[i]);
    const v = room >= 0 ? env.eco.fallFood(room, x, st.y[i], 10) : 0;
    if (v > 0 && st.hunger[i] > 0.3) st.reserve[i] += (BITE.BEAD / BITE.BEAD_S) * v * DT;
  }
  st.reserve[i] = clamp01(st.reserve[i]);
  st.hunger[i] = 1 - st.reserve[i];
  const shut = s.shutT > 0 || beh === B.SINK || beh === B.STARTLE || beh === B.STRANDED;
  st.glow[i] = shut ? 0 : (beh === B.DOZE ? 0.5 : 1) * Math.min(1, 0.3 + 0.7 * st.reserve[i] + (s.bright > 0 ? 0.3 : 0));
  // starvation: 60 s at zero reserve
  if (st.reserve[i] <= 0) {
    s.starve += DT;
    if (s.starve >= FLOAT.STARVE_S) st.kill(i, -1);
  } else s.starve = 0;
}

/* ---------- the rig ---------- */

const PAD_OUT = 8;                  // pad home: hip (x +- 3) + 5 px out

function animate(i: number, env: DrawEnv): void {
  const st = env.sim.store, s = simOf(env.sim, i);
  if (!s) return;
  const x = st.x[i], y = st.y[i];
  let r = st.rig[i] as FloatRig | null;
  if (!r) {
    r = {
      bob: follower(2.5, 0.35, 0, y), keel: follower(1.5, 0.3, 0, 0), lean: follower(3, 0.5, 0, 0),
      vx: 0, ax: 0, pad: Float32Array.of(x - PAD_OUT, x + PAD_OUT), from: new Float32Array(2), to: new Float32Array(2),
      t: Int8Array.of(-1, -1), line: Float32Array.of(y, y), next: 0, tilt: 0, tiltT: 0, ring: new Float32Array(4), rings: 0,
    };
    st.rig[i] = r;
  }
  const beh = st.behaviour[i];
  const sunk = beh === B.SINK;
  const vx = st.vx[i];
  r.ax = (vx - r.vx) / 60; r.vx = vx;
  if (env.reducedMotion) {
    reset(r.bob, y + (sunk ? 2 : 0)); reset(r.keel, 0); reset(r.lean, 0); r.tilt = 0;
  } else {
    track(r.bob, y + (sunk ? 2 : 0));
    track(r.keel, Math.max(-1, Math.min(1, -r.ax * 0.8)));
    track(r.lean, Math.max(-1, Math.min(1, -vx / 60)));
    // alive detail 2: the dome tilts 1 px after every dart
    if (s.dartEnd === 0) { r.tilt = s.lastDir; r.tiltT = 14; }
    if (s.leanT > 0) { r.tilt = s.leanDir; r.tiltT = Math.max(r.tiltT, 2); }
    if (r.tiltT > 0 && --r.tiltT === 0) r.tilt = 0;
  }
  // pads skate on the line: a pad over 4 px from its home steps, alternating, 4 ticks a step
  for (let k = 0; k < 2; k++) {
    const home = x + (k === 0 ? -PAD_OUT : PAD_OUT);
    const ln = env.sim.water.surfaceY(r.pad[k], y + 2);
    const lineNow = ln === ln ? ln : y;
    if (r.t[k] >= 0) {
      r.t[k]++;
      const u = r.t[k] / 4;
      r.pad[k] = r.from[k] + (r.to[k] - r.from[k]) * Math.min(1, u);
      if (r.t[k] >= 4) { r.t[k] = -1; if (r.rings < 2 && !sunk) r.ring[r.rings++] = r.pad[k]; }
    } else {
      const other = r.t[1 - k] >= 0;
      const far = Math.abs(r.pad[k] - home) > 4;
      // alive detail 1: the line rippling under a planted pad makes it re-plant
      const rippled = Math.abs(lineNow - r.line[k]) >= 0.75 && !env.reducedMotion;
      if (!other && (far || rippled) && (r.next === k || !far || Math.abs(r.pad[1 - k] - (x + (k === 0 ? PAD_OUT : -PAD_OUT))) <= 4)) {
        r.from[k] = r.pad[k];
        r.to[k] = far ? home + Math.sign(vx) * 1 : r.pad[k] + (r.pad[k] < home ? 1 : -1);
        r.t[k] = 0; r.next = 1 - k;
      }
    }
    r.line[k] = lineNow;
    if (sunk || env.reducedMotion) { r.pad[k] = home; r.t[k] = -1; }
  }
}

// eblib.floater, columns dx -3..3 and rows dy -5..4 from (x, ys): r V3 rim, o E3 window (the core
// replaces one at the lean), # K1 hull and keel.
const HULL = [
  '..rrr..',
  '.rooor.',
  '.#ooo#.',
  '#######',
  '#######',
  '#######',
  '.#####.',
  '..###..',
  '...#...',
  '...#...',
];
const HULL_ROWS: readonly (readonly string[])[] = HULL.map((r) => [r]);
const SEED_HULL = ['rrr', '#o#'];
const T_BODY = 1, T_RIM = 2, T_ORGAN = 3, T_CORE = 4, T_LEG = 5, T_DIM = 6, T_DIMCORE = 7;
const RAMP = new Uint8Array(8 * 4);
const setTone = (t: number, pal: number, mode: number, bloom: number) => {
  RAMP[t * 4] = pal + 1; RAMP[t * 4 + 1] = mode; RAMP[t * 4 + 2] = 0; RAMP[t * 4 + 3] = bloom;
};
setTone(T_BODY, P.K1, DYN.INK, 0);
setTone(T_RIM, P.V3, DYN.INK, 0);
setTone(T_ORGAN, P.E3, DYN.INK, 110);
setTone(T_CORE, P.E4, DYN.INK, 220);
setTone(T_LEG, P.K1, DYN.INK | DYN.NO_SHADOW, 0);
setTone(T_DIM, P.E2, DYN.INK, 50);
setTone(T_DIMCORE, P.E3, DYN.INK, 90);
const MAP_OPEN: Readonly<Record<string, number>> = { '#': T_BODY, r: T_RIM, o: T_ORGAN };
const MAP_DIM: Readonly<Record<string, number>> = { '#': T_BODY, r: T_RIM, o: T_DIM };
const MAP_SHUT: Readonly<Record<string, number>> = { '#': T_BODY, r: T_RIM, o: T_BODY };
const knee = new Float32Array(4);

function draw(i: number, env: DrawEnv): void {
  const st = env.sim.store, s = simOf(env.sim, i);
  if (!s) return;
  const r = st.rig[i] as FloatRig | null;
  const beh = st.behaviour[i];
  const x = Math.floor(st.x[i]);
  const ys = Math.round(r ? r.bob.y : st.y[i]);
  const sunk = beh === B.SINK;
  const glow = st.glow[i];
  const t = SCRATCH;
  clearTones(t, 23, 12, x - 11, ys - 6);
  if (st.timer[i] > FLOAT.SEED_S * 0.5) {
    // a seedling: the dome only, 3 x 2
    stamp(t, SEED_HULL, x - 1, ys - 2, false, glow > 0 ? MAP_OPEN : MAP_SHUT);
  } else {
    const map = glow <= 0 ? MAP_SHUT : beh === B.DOZE ? MAP_DIM : MAP_OPEN;
    const tilt = r ? r.tilt : 0;
    const keel = r ? Math.round(r.keel.y) : 0;
    const lean = r ? Math.round(r.lean.y) : 0;
    const top = ys - 5;
    for (let row = 0; row < HULL.length; row++) {
      // the dome above the window's bottom row tilts; the keel's tip swings
      const dx = row <= 2 ? tilt : row >= 7 ? keel : 0;
      if (sunk && row < 1) continue;                          // sunk: the hull rides low, its crown awash
      stamp(t, HULL_ROWS[row], x - 3 + dx, top + row, false, map);
    }
    if (glow > 0) {
      const core = Math.max(-1, Math.min(1, lean));
      dot(t, x + core + tilt, ys - 4, beh === B.DOZE ? T_DIMCORE : T_CORE);
    }
    // outriggers: 3 + 3 px by two-bone IK from the hips to the pads on the line; folded when sunk
    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? -1 : 1;
      const hx = x + side * 3 + 0.5, hy = ys - 2.5;
      if (sunk) { line1(t, hx, hy + 1, x + side * 5 + 0.5, ys + 0.5, T_LEG); continue; }
      const px = r ? r.pad[k] : x + side * PAD_OUT;
      const lift = r && r.t[k] >= 0 ? 1 : 0;
      const fy = ys - 0.5 - lift;
      twoBone(hx, hy, px + 0.5, fy, 3, 3, k === 0 ? 1 : -1, knee);
      line1(t, hx, hy, knee[0], knee[1], T_LEG);
      line1(t, knee[0], knee[1], knee[2], knee[3], T_LEG);
      // the pad: 3 x 1 on the surface
      const pxi = Math.floor(px);
      for (let q = -1; q <= 1; q++) dot(t, pxi + q, ys - 1 - lift, T_BODY);
    }
  }
  env.layer.blit(t.data, t.w, t.h, t.ox, t.oy, false, RAMP);
  // rings where the pads planted (T2 marks on the line, cosmetic)
  if (r && r.rings > 0) {
    for (let k = 0; k < r.rings; k++) env.sim.water.ringAt(r.ring[k], ys);
    r.rings = 0;
  }
  // the gut lamp r 8, gain 0.3 + 0.7 reserve; nearest the player first
  if (glow > 0.05 && lampRank(env, i) < MAX_SMALL_LAMPS) env.lamps.addSmall(x + 0.5, ys - 3, 8, 0.5 * glow);
}

function enter(i: number, env: SimEnv): void {
  const st = env.store;
  const x = st.x[i];
  let y = st.y[i];
  const l = lineAt(env, x, y - 6);
  if (l === l) y = l;
  st.y[i] = y; st.vx[i] = 0; st.vy[i] = 0;
  const hb = FLOAT.HOLD0 + ((st.seed[i] >>> 8) / 16777216) * (FLOAT.HOLD1 - FLOAT.HOLD0);
  const sim: FloatSim = {
    dartT: 0, dartV: 0, holdT: hb * ((st.seed[i] & 255) / 255), holdBase: hb, lastDir: 0,
    flee: 0, fleeDir: 1, fleeGap: 0, shutT: 0, blocked: false,
    s0: new Float32Array(3), s1: new Float32Array(3), beadT: BITE.BEAD_S, food: -1, foodX: -1,
    leanT: 0, leanDir: 0, starve: 0, bright: 0, ppx: env.player.wx, ppy: env.player.wy, desire: 0,
    threatX: x, wander: (st.seed[i] & 2) ? 0.25 : -0.25, spawnCycle: -1, dartEnd: 99, push: 0, scores: new Float32Array(NB),
  };
  for (let k = 0; k < 3; k++) { const v = env.light.line(x + (k - 1) * 12, y); sim.s0[k] = v; sim.s1[k] = v; }
  st.sim[i] = sim;
  st.rig[i] = null;
  st.behaviour[i] = B.RAFT; st.hold[i] = 0;
  st.hunger[i] = 1 - st.reserve[i];
}

function leave(i: number, env: SimEnv): void {
  const st = env.store;
  st.node[i] = env.nav.nearest(st.x[i], st.y[i], BODY.LINE);
  st.sim[i] = null; st.rig[i] = null;
}

function abstractStep(i: number, env: SimEnv, dt: number): void {
  // an abstract Float record (spawned off-screen): it joins its node's count at the next retarget
  const st = env.store;
  st.reserve[i] = clamp01(st.reserve[i] - dt / FLOAT.HUNGER_S);
  st.hunger[i] = 1 - st.reserve[i];
}

/* ---------- the count rules (off-screen, per water node) ---------- */

const pxBuf = new Float32Array(2);
const lineBuf = new Float32Array(256);
const foodN = new Int16Array(256);
const foodList = new Int16Array(256 * 8);
/** Per sim: the tide cycle each node's raft last spawned in (one spawning per raft per high slack). */
const spawnedBy = new WeakMap<object, Int32Array>();

function nodeLine(env: SimEnv, nav: EcoNav, id: number): number {
  const a = nav.anchor(id, BODY.LINE);
  const r = nav.nodes[id].room;
  if (a < 0 || nav.depthAt(r, a, nav.step) < 0) return NaN;
  anchorPx(nav, id, BODY.LINE, pxBuf);
  const s = env.water.surfaceY(pxBuf[0], pxBuf[1]);
  return s === s && s >= Math.floor(r / MAP_COLS) * H ? s : NaN;
}

function isFloatNode(eco: EcoEcology, nav: EcoNav, id: number): boolean {
  const n = nav.nodes[id];
  if (nav.anchor(id, BODY.LINE) < 0) return false;
  return n.kind === 'water' || n.kind === 'exit' || (n.kind === 'home' && eco.table.home[id] === SPECIES.FLOAT);
}

function abstractCount(room: number, env: SimEnv, dt: number): void {
  if (!isEcoEcology(env.eco) || !isEcoNav(env.nav)) return;
  const eco = env.eco, nav = env.nav, sp = SPECIES.FLOAT;
  const ids = eco.table.byRoom[room];
  if (!ids.length) return;
  let spawned = spawnedBy.get(eco);
  if (!spawned || spawned.length !== nav.nodes.length) { spawned = new Int32Array(nav.nodes.length).fill(-1); spawnedBy.set(eco, spawned); }
  const rng = env.rng.world, tide = env.clock.tide, dir = eco.director;
  const bunch = tide.phase === PHASE.LOW_SLACK && alarmOf(env);   // from the knock to the first beat (R6)
  const over = dir.total(env, eco, sp) > dir.clampMax[sp];
  const ox = (room % MAP_COLS) * W, oy = Math.floor(room / MAP_COLS) * H;
  // the line at each node, and the tips each reaches within 60 px (a raft spans 60 px)
  for (let k = 0; k < ids.length && k < 256; k++) {
    const id = ids[k];
    lineBuf[k] = isFloatNode(eco, nav, id) ? nodeLine(env, nav, id) : NaN;
    foodN[k] = 0;
    if (lineBuf[k] !== lineBuf[k]) continue;
    anchorPx(nav, id, BODY.LINE, pxBuf);
    const nx = pxBuf[0];
    for (const s of eco.sites(room)) {
      if (s.kind !== 'string' || foodN[k] >= 8) continue;
      const b = eco.biomass[room * MAX_SITES + s.index];
      if (b < FLOAT.MOVE_B) continue;
      const ax = ox + s.tx * TILE + 2, ay = oy + s.ty * TILE;
      if (Math.abs(ax - nx) > FLOAT.RAFT_PX) continue;
      const line = env.water.surfaceY(ax, ay);
      if (line !== line || Math.abs(line - lineBuf[k]) > 10) continue;
      const len = Math.max(4, stringLength(ax, ay) * (0.2 + 0.8 * b));
      if (Math.abs(line - ay) > len) continue;
      foodList[k * 8 + foodN[k]++] = s.index;
    }
  }
  for (let k = 0; k < ids.length && k < 256; k++) {
    const id = ids[k], ci = id * SPECIES_COUNT + sp;
    let n = eco.counts[ci];
    if (n <= 0) continue;
    let R = eco.reserves[ci] - dt / FLOAT.HUNGER_S;
    const surface = lineBuf[k];
    anchorPx(nav, id, BODY.LINE, pxBuf);
    const hx = pxBuf[0], hy = pxBuf[1];
    let dest = -1;
    if (surface !== surface) {
      // its water drained, or the line is above the frame: ride the line to the nearest node on it
      let bd = Infinity;
      for (let m = 0; m < ids.length && m < 256; m++) {
        if (lineBuf[m] !== lineBuf[m]) continue;
        anchorPx(nav, ids[m], BODY.LINE, pxBuf);
        const d = Math.abs(pxBuf[0] - hx) + Math.abs(pxBuf[1] - hy);
        if (d < bd) { bd = d; dest = ids[m]; }
      }
      if (dest < 0) {
        // through an exit where the water joins
        for (let m = 0; m < ids.length && dest < 0; m++) {
          const l = nav.nodes[ids[m]].link;
          if (l < 0 || nav.nodes[ids[m]].kind !== 'exit') continue;
          const a = nav.anchor(ids[m], BODY.LINE);
          if (a < 0 || nav.depthAt(room, a, nav.step) < 0) continue;
          const nl = nodeLine(env, nav, l);
          if (nl === nl) dest = l;
        }
      }
      if (dest >= 0) {
        eco.reserves[ci] = clamp01(R);
        eco.moveCount(id, dest, sp, n);
        const rb = nav.nodes[dest].room;
        if (rb !== room) eco.log.push(env.tick, `migrate float ${env.world.def.rooms[room]?.id} -> ${env.world.def.rooms[rb]?.id}`);
        continue;
      }
      // stranded with nowhere to go: sunk, not feeding
    } else if (bunch) {
      // the priming knock: rafts close up into the biggest raft on the same line within 60 px
      let big = -1, most = n;
      for (let m = 0; m < ids.length && m < 256; m++) {
        if (ids[m] === id || lineBuf[m] !== lineBuf[m] || Math.abs(lineBuf[m] - surface) > 10) continue;
        const c = eco.counts[ids[m] * SPECIES_COUNT + sp];
        if (c < most) continue;
        anchorPx(nav, ids[m], BODY.LINE, pxBuf);
        if (Math.abs(pxBuf[0] - hx) > FLOAT.RAFT_PX) continue;
        most = c; big = ids[m];
      }
      if (big >= 0) {
        eco.reserves[ci] = clamp01(R);
        eco.moveCount(id, big, sp, 1);
        n = eco.counts[ci];
        if (n <= 0) continue;
        R = eco.reserves[ci];
      }
    } else {
      const nf = foodN[k];
      // the share of its time a raft grazes: what keeps the reserve up; over the clamp, half stop
      const g = over && (k & 1) === 0 ? 0 : clamp01((1 - R) / 0.4);
      if (nf > 0) {
        const want = n * g * (BITE.BEAD_B / BITE.BEAD_S) * dt;
        let sum = 0, took = 0;
        for (let q = 0; q < nf; q++) sum += eco.biomass[room * MAX_SITES + foodList[k * 8 + q]];
        for (let q = 0; q < nf && sum > 0; q++) {
          const si = foodList[k * 8 + q];
          took += eco.graze(room, si, (want * eco.biomass[room * MAX_SITES + si]) / sum);
        }
        R += (want > 0 ? took / want : 0) * g * (BITE.BEAD / BITE.BEAD_S) * dt;
      } else {
        // a light-fall on its line feeds it at its own b
        const fall = eco.fallFood(room, hx, surface, FLOAT.RAFT_PX);
        if (fall > 0) R += g * (BITE.BEAD / BITE.BEAD_S) * fall * dt;
        // drift toward a node on the same line that has food
        let bd = Infinity;
        for (let m = 0; m < ids.length && m < 256; m++) {
          if (foodN[m] <= 0 || ids[m] === id || Math.abs(lineBuf[m] - surface) > 10) continue;
          anchorPx(nav, ids[m], BODY.LINE, pxBuf);
          const d = Math.abs(pxBuf[0] - hx) + eco.counts[ids[m] * SPECIES_COUNT + sp] * 4;
          if (d < bd) { bd = d; dest = ids[m]; }
        }
        if (dest >= 0 && rng.chance(Math.min(1, (dt * n * 5) / Math.max(5, bd)))) {
          eco.reserves[ci] = clamp01(R);
          eco.moveCount(id, dest, sp, 1);
          n = eco.counts[ci];
          if (n <= 0) continue;
          R = eco.reserves[ci];
        }
      }
      // spawn at high slack: a raft of 4 or more over 0.8, once per raft per cycle
      if (tide.phase === PHASE.HIGH_SLACK && R > 0.8 && spawned[id] !== tide.cycle && !dir.noBreed[sp]) {
        let raft = 0;
        for (let m = 0; m < ids.length && m < 256; m++) {
          if (lineBuf[m] !== lineBuf[m] || Math.abs(lineBuf[m] - surface) > 10) continue;
          anchorPx(nav, ids[m], BODY.LINE, pxBuf);
          if (Math.abs(pxBuf[0] - hx) <= FLOAT.RAFT_PX) raft += eco.counts[ids[m] * SPECIES_COUNT + sp];
        }
        if (raft >= 4) {
          for (let m = 0; m < ids.length && m < 256; m++) {
            if (lineBuf[m] !== lineBuf[m] || Math.abs(lineBuf[m] - surface) > 10) continue;
            anchorPx(nav, ids[m], BODY.LINE, pxBuf);
            if (Math.abs(pxBuf[0] - hx) <= FLOAT.RAFT_PX) spawned[ids[m]] = tide.cycle;
          }
          spawned[id] = tide.cycle;
          const [, cap] = roomRange(env.world.def, room, sp);
          const k2 = Math.min(1 + rng.int(2), cap - dir.roomTotal(env, eco, room, sp), dir.clampMax[sp] - dir.total(env, eco, sp));
          if (k2 > 0) {
            eco.counts[ci] = n + k2;
            R = (R * n + 0.3 * k2) / (n + k2);
            n += k2;
            eco.log.push(env.tick, `spawn ${k2} float seedling${k2 > 1 ? 's' : ''} in ${env.world.def.rooms[room]?.id} node ${id}`);
          }
        }
      }
    }
    if (R <= 0) {
      R = 0;
      eco.reserves[ci] = 0;
      if (rng.chance(Math.min(1, (dt * n) / FLOAT.STARVE_S))) {
        anchorPx(nav, id, BODY.LINE, pxBuf);
        eco.addCount(room, id, sp, -1);
        env.events.emit({ kind: 'death', id: -1, species: sp, wx: pxBuf[0], wy: pxBuf[1], by: -1 });
        eco.lightFall(pxBuf[0], pxBuf[1], 12);
        continue;
      }
    }
    eco.reserves[ci] = clamp01(R);
  }
}

export const def: SpeciesDef = {
  id: SPECIES.FLOAT,
  name: 'float',
  body: BODY.LINE,
  radius: 10,
  drawOrder: 20,
  counted: true,
  enter, sense, update, animate, draw, abstractStep, abstractCount, leave,
};
