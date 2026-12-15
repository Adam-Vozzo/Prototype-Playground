// Float: the tiny flocking grazer of the tide line (CREATURES.md 2.1, 4.2, 4.3; RULINGS R6, R12, R13;
// MOTION.md 3.2). Owner: species (assignment 13; round 2: S2). Node-safe, erasable syntax, no
// allocation per tick or per draw.
//
// Sim body: one chunk r 3, buoyant: its y is the line at its x (Water.surfaceY), and x is all it
// steers. It moves in darts (MOTION 3.2: one `Move` of 2 to 6 px, ant 3, act 6, over 2, settle 6
// ticks) with a seeded hold of 0.5 to 1.5 s between them, steered by 1D boids along the line:
// separation (R12: RAFT.SPACING, 26 px between centres, never closed by a dart), alignment of dart
// direction 0.5, cohesion toward the raft within RAFT.REACH, bead tips within 30 px 0.8 x hunger,
// light gradient 0.6 x hunger, flee 2.0. It cannot leave the line.
//
// One rule, watched or not (R13, EB2). A raft is RAFT.MIN or more Floats within RAFT.REACH px on one
// line (eco.raftAt, bodies and counts alike); spawning needs one. A pool shows at most
// floor(width / RAFT.POOL_PX) Floats (R12): a body over its pool's capacity drifts out through a
// water link at the pool's end when there is one (the tide carries it), and a count over capacity
// goes to nav.carry. On the knock the guts go dark one after another along the raft, RAFT.WAVE_S
// apart, and each Float drifts toward the deepest water of its pool; the round-1 8 px bunch is gone.
//
// Behaviours (store.behaviour): 0 raft, 1 graze, 2 seek light, 3 startle, 4 sink, 5 doze,
// 6 hush (the knock: gut dark, drifting deep), 7 stranded (its water drained away), 8 carried (over
// its pool's capacity, riding out through a link). Spawning at high slack is an act of the sense
// step. Needs: hunger = 1 - reserve, emptied in HUNGER_S; fear, half-life 4 s. A seedling's growth
// is store.timer (seconds left), two tides in all.
//
// Senses (EB7, R13). Shade: a moving body above it startles it only where there is still light to
// block (the light on the line at its column drops, or the static light there is lit); in the dark
// it feels nothing. Pressure: a body moving under it in water, or a hunter's stilts within 24 px.
// Vibration: ripples on its line (felt every tick) and sounds through kit/senses listen() every
// tick (nothing is lost between senses). Each sense writes env.trace (felt, heard) while it is on.
//
// What a bite restores (CREATURES.md 4.3, R6): one bead nibbled every 3 s while grazing takes
// 0.009 b from the string and gives back 0.04 of hunger; a light-fall on the line feeds it as
// grazing at the light-fall's b.
//
// Rig (cosmetic): the hull and keel are eblib.floater's stamped pattern, with MOTION 3.2's stretch
// stamp in a dart's action and its squash stamp at the overshoot; the hull dips into the line in a
// dart's anticipation and bobs 1 px above it mid-dart; the keel is a pendulum spring; the gut core
// slops 1 px behind; two outriggers of 3 + 3 px by two-bone IK to pads on the line, which step on
// a 2 px arc in 6 ticks (alternating) and ring the line where they plant. CM5: a pad's home folds
// in toward the hull where a wall is near, and no leg or pad pixel is ever drawn inside a solid.
//
// Round 2 (WD4, the movers builder): the rig leans the dome with the current along the line
// (water.flow plus any mover that carries what is in it, world/movers.ts), so a current reads on
// the raft. Cosmetic only: the sim body is not moved by it (a drift sent rafts down r31's spill).
import {
  BODY, DT, DYN, H, MAP_COLS, MAX_SITES, MAX_SMALL_LAMPS, P, PHASE, RAFT, REL, ROOM_COUNT, SENSE_EVERY, SPECIES, SPECIES_COUNT,
  TILE, TRACK, W, WHO,
  type DrawEnv, type Ecology, type Nav, type SimEnv, type SpeciesDef,
} from '../contracts';
import { hashU32, rnd } from '../core/rng';
import { decay, logistic, pick, relation, relIntensity, relType, urgency2 } from '../kit/brain';
import { twoBone } from '../kit/ik';
import { EASE, liftAt, makeMove, moveAt, movePhase, moveTicks, type Move } from '../kit/motion';
import { SCRATCH, clearTones, dot, line1, stamp } from '../kit/raster';
import { listen, makeEar, type Ear } from '../kit/senses';
import { follower, reset, track, type Follower } from '../kit/spring';
import { tellOver } from './lintel';
import { lampRank } from './stud';

/** WD4: px/s of current along the line that leans the dome its full 1 px (cosmetic). */
const LEAN_FLOW = 20;

/** The Float's numbers (CREATURES.md 2.1, 4.2, 4.3). */
export const BITE = {
  BEAD: 0.04,          // hunger restored by one bead (4.3, set by assignment 13)
  BEAD_S: 3,           // one bead per 3 s while grazing
  BEAD_B: 0.009,       // b one bead takes from its string (0.003 b/s, 1.3)
} as const;
export const FLOAT = {
  HUNGER_S: 810, STARVE_S: 60, FEAR_HALF_TICKS: 240, DART_PX: 6, HOLD0: 0.5, HOLD1: 1.5,
  SEP_SOFT: 34,        // separation pushes inside this; a dart never ends closer than RAFT.SPACING (R12)
  NEIGH_PX: 40, FOOD_PX: 30, LIGHT_PX: 40, VIB_PX: 24,
  TIP_MAX: 45, MOVE_B: 0.2, SEED_S: 540, GRAZE_DX: 3,
  HUSH_AFTER_S: 10,    // the guts stay dark this long into the flood, then relight
  SEEK_R: 0.5,         // under this reserve, with no tip on its line, a raft follows the water to food
  SEEK_S: 10,          // a count leaves for food at about one Float per SEEK_S seconds
  ROTATE_R: 0.7,       // a full pool takes a hungry newcomer only while its raft's mean reserve is over this
  FULL: 0.15,          // a Float at a tip grazes until its hunger is under this (a raft fills up to breed)
  TWINS: 1 / 3,        // a spawning raft releases 2 seedlings this often, else 1 (polish: with the drowned row no
                       // longer a sink few starve, and at 1 in 2 the census climbed 39 -> 47 in 20 tides)
  LIFT_S: 4,           // the flood lifts a drowned room's count at about one Float per LIFT_S seconds a node
} as const;

const B = { RAFT: 0, GRAZE: 1, LIGHT: 2, STARTLE: 3, SINK: 4, DOZE: 5, HUSH: 6, STRANDED: 7, CARRIED: 8 } as const;
const NB = 9;
const HOLD = 30;
const SENSE_DT = SENSE_EVERY * DT;
const WAVE_TICKS = Math.round(RAFT.WAVE_S / DT);    // 18: one gut after the next (MOTION 3.2 knock-wave)
const FADE_TICKS = 6;                               // a gut goes E3 to K1 over 6 ticks
const SPAN_STEP = 3;                                // px: the pool scan's stride

// MOTION 3.2: a dart of len px is one Move (ant 3, act 6, over 2, settle 6; 1 px back, 1 px past);
// a flee dart is ant 3, act 6, over 2, settle 4 (15 ticks, back to back).
const DART: Move[] = [];
for (let len = 0; len <= FLOAT.DART_PX; len++) DART.push(makeMove(3, 6, 2, 6, len > 0 ? 1 / len : 0, len > 0 ? 1 / len : 0, EASE.SMOOTH));
const FLEE = makeMove(3, 6, 2, 4, 1 / FLOAT.DART_PX, 1 / FLOAT.DART_PX, EASE.SMOOTH);

interface FloatSim {
  dartT: number;                   // ticks into the present dart, -1 none
  dartX0: number; dartLen: number; // where it started, signed length (px)
  dartFlee: boolean;
  holdT: number;                   // seconds to the next dart
  holdBase: number;                // this individual's hold, 0.5..1.5 s
  lastDir: number;                 // -1, 0, 1: the last dart's direction (alignment)
  flee: number; fleeDir: number;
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
  felt: number;                    // the creature whose shade or pressure it felt this sense, -1
  wander: number;
  spawnCycle: number;
  dartEnd: number;                 // ticks since the last dart ended (for the rig)
  push: number;                    // a neighbour's blocked dart asks it to make room: -1, 0, 1
  ear: Ear;
  // its pool (EB2, CM5): the open line it floats on, world px, scanned at each sense
  span0: number; span1: number; spanY: number; spanTick: number;
  edge: number;                    // -1 / 1: the line runs on past the room's west / east edge (a water link); 0 none; 2 both
  carried: number;                 // over its pool's capacity: -1 / 1 the way out, 0 not
  // the knock (R13): its gut goes dark at waveTick, then it drifts toward deepX
  knockCycle: number; waveTick: number; deepX: number;
  glowNow: number;                 // the gut's drawn level, faded per tick
  slideX: number; slideT: number;  // trapped under water with no line over it: where it slides to, next search
  tellJ: number; tellT: number;    // R15: the Lintel whose tell it last answered, and the tick
  cramped: boolean;                // round 3: inside RAFT.SPACING of a neighbour, or its hull over a Stud (a dozing Float still moves)
  scores: Float32Array;
}

interface FloatRig {
  bob: Follower; keel: Follower; lean: Follower;
  vx: number; ax: number; px: number;
  pad: Float32Array;               // x of the two pads
  from: Float32Array; to: Float32Array; t: Int8Array;   // a pad's step: from, to, tick (-1 planted)
  line: Float32Array;              // the line under each pad last tick
  next: number;                    // which pad steps next
  tilt: number;                    // dome tilt -1..1, set after a dart
  tiltT: number;
  ring: Float32Array; rings: number;   // rings to write on the line this frame (planted pads)
  // round 3 (CM4): ticks into a sink and into rising out of one (-1 none); ticks to the next dozing re-plant
  sinkT: number; riseT: number; dozeT: number;
}

const simOf = (env: SimEnv, i: number): FloatSim | null => (env.store.sim[i] as FloatSim | null) ?? null;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const roomOf = (wx: number, wy: number): number => {
  const c = Math.floor(wx / W), r = Math.floor(wy / H);
  return c < 0 || r < 0 || c >= MAP_COLS || r >= 3 ? -1 : r * MAP_COLS + c;
};

/** The line at x near y, or NaN when there is no water there. It looks just under y and just over
 *  it, so a Float sitting on a ledge finds the water that comes back over it (EB2: stranded ends
 *  when the water returns at its column). */
function lineAt(env: SimEnv, x: number, y: number): number {
  const s = env.water.surfaceY(x, y + 2);
  if (s === s) return s;
  const u = env.water.surfaceY(x, y - 2);
  return u === u && u >= y - 6 ? u : NaN;
}

/** Slack water +- 15 s (CREATURES.md 2.1: Doze). */
function slackish(env: SimEnv): boolean {
  const t = env.clock.tide, p = env.world.def.tide;
  if (t.phase === PHASE.LOW_SLACK || t.phase === PHASE.HIGH_SLACK) return true;
  const dur = t.phase === PHASE.FLOOD ? p.flood : p.ebb;
  return t.u * dur < 15 || (1 - t.u) * dur < 15;
}

/** From the knock to HUSH_AFTER_S into the flood: the guts stay dark (R13). */
function hushTime(env: SimEnv): boolean {
  const t = env.clock.tide;
  if (!t.knocked) return false;
  if (t.phase === PHASE.LOW_SLACK) return true;
  return t.phase === PHASE.FLOOD && t.u * env.world.def.tide.flood < FLOAT.HUSH_AFTER_S;
}

/** The open line through (x, ly) in x's room: s.span0..s.span1 (world px), and whether the water
 *  runs on past the room's edge. Wall: a solid pixel just under the line. */
function scanPool(env: SimEnv, s: FloatSim, xf: number, lyf: number): void {
  // integers in, so the world's calls take small integers (PF6); a pool changes only with the tide,
  // so a scan is kept while the Float stays inside it on the same line, for up to a second
  const x = Math.round(xf) | 0, ly = Math.round(lyf) | 0;
  if (ly === s.spanY && x >= s.span0 && x <= s.span1 && env.tick - s.spanTick < 60) return;
  s.spanTick = env.tick;
  const room = roomOf(x, ly);
  const ox = room >= 0 ? (room % MAP_COLS) * W : 0;
  const lo = ox, hi = ox + W - 1;
  const world = env.world, water = env.water;
  let a = x, b = x;
  for (let q = x - SPAN_STEP; q >= lo; q -= SPAN_STEP) {
    if (world.solidAt(q, ly + 1, WHO.ANIMAL)) break;
    const l = water.surfaceY(q, ly + 2);
    if (!(l === l) || Math.abs(l - ly) > 3) break;
    a = q;
  }
  for (let q = x + SPAN_STEP; q <= hi; q += SPAN_STEP) {
    if (world.solidAt(q, ly + 1, WHO.ANIMAL)) break;
    const l = water.surfaceY(q, ly + 2);
    if (!(l === l) || Math.abs(l - ly) > 3) break;
    b = q;
  }
  // refine each end to the pixel (at most SPAN_STEP - 1 more)
  for (let q = 1; q < SPAN_STEP && a - 1 >= lo && !world.solidAt(a - 1, ly + 1, WHO.ANIMAL); q++) a--;
  for (let q = 1; q < SPAN_STEP && b + 1 <= hi && !world.solidAt(b + 1, ly + 1, WHO.ANIMAL); q++) b++;
  s.span0 = a; s.span1 = b; s.spanY = ly;
  let edge = 0;
  if (a - lo < SPAN_STEP + 1) { const l = water.surfaceY(lo - 2, ly + 2); if (l === l && Math.abs(l - ly) <= 4 && !world.solidAt(lo - 2, ly + 1, WHO.ANIMAL)) edge = -1; }
  if (hi - b < SPAN_STEP + 1) { const l = water.surfaceY(hi + 2, ly + 2); if (l === l && Math.abs(l - ly) <= 4 && !world.solidAt(hi + 2, ly + 1, WHO.ANIMAL)) edge = edge === -1 ? 2 : 1; }
  s.edge = edge;
}

/** Another Float body on the line at (cx, l) within RAFT.SPACING (R12: a slide never ends on one). */
function crowded(env: SimEnv, i: number, cx: number, l: number): boolean {
  const st = env.store;
  for (let j = 1; j < st.high; j++) {
    if (j === i || !st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.FLOAT) continue;
    if (Math.abs(st.x[j] - cx) < RAFT.SPACING && Math.abs(st.y[j] - l) <= 6) return true;
  }
  return false;
}

/** The nearest column within 64 px whose water has an open line over it, reached through water
 *  (no solid at the Float's height between), and no other Float within RAFT.SPACING of it there;
 *  the nearest crowded one when every column is; NaN for none. */
function openLineNear(env: SimEnv, i: number, x: number, y: number): number {
  const xi = Math.round(x) | 0, yi = Math.round(y) | 0;
  let fallback = NaN;
  const wedged = env.world.solidAt(xi, yi + 2, WHO.ANIMAL);   // inside masonry: any way out will do
  for (let dx = 2; dx <= 64; dx += 2) {
    for (let side = -1; side <= 1; side += 2) {
      const cx = xi + side * dx;
      const l = env.water.surfaceY(cx, yi + 2);
      if (!(l === l) || env.world.solidAt(cx, l - 2, WHO.ANIMAL) || env.world.solidAt(cx, l + 1, WHO.ANIMAL)) continue;
      let clear = true;
      for (let q = 2; q < dx && clear && !wedged; q += 2) if (env.world.solidAt(xi + side * q, yi + 2, WHO.ANIMAL)) clear = false;
      if (!clear) continue;
      if (!crowded(env, i, cx, l)) return cx;
      if (fallback !== fallback) fallback = cx;
    }
  }
  return fallback;
}

/** The deepest water of its pool: the column of s.span0..span1 with the most water under the line
 *  (scanned to the first solid pixel); ties go to the nearest to x. */
function deepestX(env: SimEnv, s: FloatSim, x: number): number {
  const ly = s.spanY, world = env.world;
  let best = x, bd = -1;
  for (let cx = s.span0 + 4; cx <= s.span1 - 4; cx += 4) {
    let d = 0;
    while (d < H && !world.solidAt(cx, ly + 1 + d, WHO.ANIMAL)) d += 2;
    if (d > bd || (d === bd && Math.abs(cx - x) < Math.abs(best - x))) { bd = d; best = cx; }
  }
  return best;
}

/** The nearest bead-string tip at the line within reach: its site, tip x in tipX[0]. */
const tipX = new Float32Array(1);
function tipNear(eco: Ecology, room: number, x: number, line: number, reach: number): number {
  const sites = eco.sites(room);
  const ox = (room % MAP_COLS) * W, oy = Math.floor(room / MAP_COLS) * H;
  let best = -1, bd = reach + 0.5;
  for (let k = 0; k < sites.length; k++) {
    const s = sites[k];
    if (s.kind !== 'string') continue;
    const b = eco.biomass[room * MAX_SITES + s.index];
    if (b < FLOAT.MOVE_B) continue;
    const ax = ox + s.tx * TILE + 2, ay = oy + s.ty * TILE;
    const len = Math.max(4, eco.stringLength(room, s.index) * (0.2 + 0.8 * b));
    if (Math.abs(line - ay) > len) continue;                // the tip does not reach the line
    const d = Math.abs(ax + 0.5 - x);
    if (d < bd) { bd = d; best = s.index; tipX[0] = ax + 0.5; }
  }
  return best;
}

/** Real Floats on its pool's line (x in the span, y within 3 px of the line). */
function onPool(env: SimEnv, s: FloatSim, j: number): boolean {
  const st = env.store;
  return st.x[j] >= s.span0 - 3 && st.x[j] <= s.span1 + 3 && Math.abs(st.y[j] - s.spanY) <= 3;
}

function sense(i: number, env: SimEnv): void {
  const st = env.store, s = simOf(env, i);
  if (!s) return;
  const eco = env.eco;
  const x = st.x[i], y = st.y[i], room = roomOf(x, y);
  if (room < 0) return;
  const hunger = st.hunger[i];
  const line = lineAt(env, x, y);
  const wet = line === line;
  if (wet) scanPool(env, s, x, line);
  s.felt = -1;
  // ---- shade (EB7): S(x) at x - 12, x, x + 12 is tracked; a body moving over it startles it only
  // where there is light to block: the line's light at its column dropped since the last sense, or
  // the static light there is lit. S carries the raft's own gut lamps, so a drop alone is no
  // shadow: it must come with a body overhead. In the dark nothing is felt. ----
  for (let k = 0; k < 3; k++) { s.s1[k] = s.s0[k]; s.s0[k] = env.light.line(x + (k - 1) * 12, y); }
  const lit = env.light.grate(x, y - 3) + env.light.food(x, y - 3) > 0.04 || s.s0[1] < s.s1[1] - 0.04;
  const p = env.player;
  const pvx = (p.wx - s.ppx) / SENSE_DT, pvy = (p.wy - s.ppy) / SENSE_DT;
  const pmoving = pvx * pvx + pvy * pvy > 12 * 12;
  s.ppx = p.wx; s.ppy = p.wy;
  if (p.alive && pmoving) {
    const dx = p.wx - x, dy = p.wy - y;
    // pressure: the player moving under it in the water (felt in the dark as well)
    if (Math.abs(dx) < 10 && dy > 0 && dy < 12 && p.inWater) { st.fear[i] += 0.75; s.threatX = p.wx; s.felt = 0; }
    // shade: the player moving over it, where there is light to block
    else if (lit && Math.abs(dx) < 8 && dy < -4 && dy > -40 && !p.inWater) { st.fear[i] += 0.5; s.threatX = p.wx; s.felt = 0; }
  }
  for (let j = 1; j < st.high; j++) {
    if (j === i || !st.alive[j] || !st.real[j]) continue;
    const sp = st.species[j];
    if (sp === SPECIES.FLOAT || sp === SPECIES.STUD) continue;
    const rel = relation(env.species, SPECIES.FLOAT, sp);
    if (relType(rel) !== REL.FEARS) continue;
    // pressure: a hunter's stilts moving in the water within 24 px
    const dx = st.x[j] - x, dy = st.y[j] - y;
    const v2 = st.vx[j] * st.vx[j] + st.vy[j] * st.vy[j];
    if (Math.abs(dx) < 24 && Math.abs(dy) < 60 && v2 > 16) { st.fear[i] += relIntensity(rel) * 0.5; s.threatX = st.x[j]; s.felt = j; }
  }
  // vibration: every sound since the last sense (kit/senses listen, from update)
  const heard = s.ear.loud, hx = s.ear.x, hy = s.ear.y;
  if (heard > 0) { st.fear[i] += heard; s.threatX = hx; }
  s.ear.loud = 0;
  // ---- the raft: Floats on the same line ----
  let sep = 0, align = 0, nAlign = 0, cx = 0, nc = 0, near = Infinity;
  let mine = 0, rank = 0;
  for (let j = 1; j < st.high; j++) {
    if (j === i || !st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.FLOAT) continue;
    if (wet && onPool(env, s, j)) { mine++; if (j < i) rank++; }
    const dx = st.x[j] - x;
    if (Math.abs(st.y[j] - y) > 6 || Math.abs(dx) > RAFT.REACH) continue;
    cx += dx; nc++;
    const ad = Math.abs(dx);
    if (ad < near) near = ad;
    if (ad > FLOAT.NEIGH_PX) continue;
    const sj = st.sim[j] as FloatSim | null;
    if (sj && sj.lastDir !== 0) { align += sj.lastDir; nAlign++; }
    // under RAFT.SPACING the push wins over food and the raft (2.5): it never stays that close
    if (ad < FLOAT.SEP_SOFT) sep -= (dx > 0 ? 1 : dx < 0 ? -1 : (i < j ? 1 : -1)) * (ad < RAFT.SPACING ? 2.5 : (FLOAT.SEP_SOFT - ad) / FLOAT.SEP_SOFT);
  }
  // cohesion: back toward the raft when it has drifted off (sociable), never into it
  const meanDx = nc > 0 ? cx / nc : 0;
  let coh = nc > 0 && near > RAFT.SPACING + 8 ? Math.max(-1, Math.min(1, meanDx / 30)) : 0;
  const ali = nAlign > 0 ? align / nAlign : 0;
  // ---- rafts, not strings (round 3, R16, AD8): the Floats of its pool stand in rafts of two to
  // four at RAFT.SPACING with RAFT_GAP px or more of open line between rafts, and a pool of eight or
  // fewer shows at most two. In order along the line, the pool's Floats are split into
  // ceil(n / 4) rafts (one for four or fewer), as even as can be; a Float keeps to its own
  // raft's neighbours (cohesion) and keeps RAFT_GAP from the next raft's (it gives way) ----
  let gap = 0;
  if (wet && mine > 0) {
    const raft = raftSlot(env, s, i, x);
    coh = raft.coh; gap = raft.gap;
  }
  // a Float never rests with its hull over a sat Stud on the wall behind the line (CM4: two Floats
  // and a Stud fused into one 17 px mass on r11's west pool): it moves off it
  let overStud = 0;
  for (let j = 1; j < st.high; j++) {
    if (!st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.STUD) continue;
    const dx = x - st.x[j];
    if (Math.abs(dx) < STUD_CLEAR && Math.abs(st.y[j] - y) < 10) { overStud = dx >= 0 ? 1 : -1; break; }
  }
  // (and, round 3, AD8: out of its raft's place, so a dozing pool still gathers into rafts: in round
  // 3's first pass dozing Floats held wherever the tide left them, four or five groups a pool)
  s.cramped = near < RAFT.SPACING || overStud !== 0 || Math.abs(coh) >= 0.3 || gap !== 0;
  // ---- its pool's capacity (R12): the Floats of lowest index stay; one over rides out ----
  // (and a hungry one with no tip on its line follows the water to a room with food: EB2, the
  // same rule as the counts' seekLink)
  const cap = wet ? Math.floor((s.span1 - s.span0 + 1) / RAFT.POOL_PX) : 0;
  const surplus = wet && rank >= Math.max(1, cap) && s.edge !== 0;
  let seek = 0;
  if (wet && s.edge !== 0 && st.reserve[i] < FLOAT.SEEK_R
    && tipNear(eco, room, (s.span0 + s.span1) * 0.5, line, (s.span1 - s.span0) * 0.5 + FLOAT.FOOD_PX) < 0) {
    const scent = scentOf(eco), ox = (room % MAP_COLS) * W;
    const rw = roomOf(ox - 2, line), re = roomOf(ox + W + 1, line);
    const west = s.edge !== 1 && rw >= 0 && scent[rw] > scent[room], east = s.edge !== -1 && re >= 0 && scent[re] > scent[room];
    seek = west && east ? (x - s.span0 < s.span1 - x ? -1 : 1) : west ? -1 : east ? 1 : 0;
  }
  if (s.carried === 0) {
    if (surplus) s.carried = s.edge === 2 ? (x - s.span0 < s.span1 - x ? -1 : 1) : s.edge;
    else if (seek !== 0) s.carried = seek;
  } else if (wet && room === env.view.room && !surplus && seek === 0) s.carried = 0;
  // ---- food: a bead tip at the line within 30 px ----
  const noEat = eco.total(env, SPECIES.FLOAT) > eco.clampMax(SPECIES.FLOAT) && (st.seed[i] & 3) === 0;
  const prevFood = s.food;
  s.food = wet && !noEat ? tipNear(eco, room, x, line, FLOAT.FOOD_PX) : -1;
  s.foodX = s.food >= 0 ? tipX[0] : -1;
  if (s.food >= 0 && prevFood < 0) {
    // alive detail 3: the raft leans toward it, in order of distance, 1 to 3 ticks apart (MOTION 3.2)
    const dir = s.foodX > x ? 1 : -1;
    for (let j = 1; j < st.high; j++) {
      if (!st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.FLOAT) continue;
      if (Math.abs(st.y[j] - y) > 6 || Math.abs(st.x[j] - x) > FLOAT.NEIGH_PX) continue;
      const sj = st.sim[j] as FloatSim | null;
      if (!sj || sj.leanT > 0) continue;
      const delay = (Math.abs(st.x[j] - s.foodX) / 10 + (st.seed[j] & 1)) * DT;
      sj.leanT = 0.4 + delay; sj.leanDir = s.foodX > st.x[j] ? 1 : -1; sj.holdT = Math.max(sj.holdT, 0.4 + delay);
    }
    s.leanDir = dir;
  }
  // ---- light: phototaxis within 40 px (food and the player's glow alike) ----
  const gl = env.light.at(x + 20, y - 4, i) - env.light.at(x - 20, y - 4, i);
  const grad = Math.min(1, Math.abs(gl) * 4);
  // ---- the knock (R13): from its wave tick it hushes and drifts toward the deepest water ----
  const tide = env.clock.tide;
  const hush = wet && hushTime(env) && s.knockCycle === tide.cycle && env.tick >= s.waveTick;
  // ---- scores ----
  const sc = s.scores;
  sc.fill(NaN);
  sc[B.RAFT] = 0.3;
  if (s.food >= 0) sc[B.GRAZE] = hunger < FLOAT.FULL * 0.5 ? urgency2(hunger) + 0.05 : 0.35 + urgency2(hunger);
  if (grad > 0.05) sc[B.LIGHT] = 0.6 * hunger * grad;
  sc[B.STARTLE] = logistic(st.fear[i], 0.4);
  if (sc[B.STARTLE] < 0.05) sc[B.STARTLE] = NaN;
  // sink (2.1): fear over 0.6 and no free water to dart into: the last dart hit the end of its water,
  // or the open line away from the threat is shorter than a dart (polish: only a blocked dart counted)
  const away = s.threatX > x ? x - s.span0 : s.span1 - x;
  if ((st.fear[i] > 0.6 && (s.blocked || (wet && away < FLOAT.DART_PX + 2))) || (st.behaviour[i] === B.SINK && st.fear[i] >= 0.2)) sc[B.SINK] = 1.5;
  // doze (2.1): slack water, calm and fed. 0.5 - hunger / 2 beats the raft's 0.3 (+0.1 held) while
  // hunger is under 0.2 (polish: at a flat 0.35 it never won against a raft already drifting)
  if (slackish(env) && st.fear[i] < 0.1 && hunger < 0.6) sc[B.DOZE] = 0.5 - 0.5 * hunger;
  if (hush) sc[B.HUSH] = 0.95;
  if (s.carried !== 0) sc[B.CARRIED] = 1.2;
  if (!wet) sc[B.STRANDED] = 3;
  const prev = st.behaviour[i];
  const beh = pick(sc, NB, prev, 0.1, st.hold[i]);
  if (beh !== prev) {
    st.behaviour[i] = beh; st.hold[i] = HOLD;
    if (beh === B.STARTLE) {
      s.flee = 3; s.shutT = 2;
      s.fleeDir = s.threatX > x ? -1 : s.threatX < x ? 1 : (rnd(st.rng, i) < 0.5 ? -1 : 1);
    }
  }
  // ---- the desire along the line ----
  if (rnd(st.rng, i) < 0.03) s.wander = rnd(st.rng, i) < 0.5 ? -0.25 : 0.25;
  const h = hunger;
  let kc = 0.3, kf = 0.8 * h, kl = 0.6 * h, kw = 1, kd = 0;
  if (beh === B.HUSH) { kc = 0; kw = 0; kf = 0; kl = 0; kd = 0.8; }
  else if (beh === B.CARRIED) { kc = 0; kw = 0; kf = 0; kl = 0; }
  else if (beh === B.DOZE) { kc = 0.6; kw = 0; kf = 0; kl = 0; }
  else if (beh === B.GRAZE) { kw = 0; kl = 0; kf = 1.2; }
  else if (beh === B.LIGHT) { kw = 0.3; kl = 0.9; }
  let food = 0;
  if (s.food >= 0) { const d = s.foodX - x; food = Math.abs(d) <= FLOAT.GRAZE_DX ? 0 : Math.max(-1, Math.min(1, d / 6)); }
  const deep = kd > 0 && Math.abs(s.deepX - x) > 3 ? Math.max(-1, Math.min(1, (s.deepX - x) / 12)) : 0;
  const kg = kc > 0 ? 1 : 0;                          // the gap between rafts holds wherever the raft does
  s.desire = sep + 0.5 * ali + kc * coh + kg * gap + kf * food + kl * (gl > 0 ? grad : -grad) + kw * s.wander + 0.6 * s.push + kd * deep
    + (beh === B.CARRIED ? 2 * s.carried : 0) + (kc > 0 ? overStud : 0);
  s.push = 0;
  // ---- spawn (R13): high slack, reserve over 0.8, in a raft (eco.raftAt), once per raft per cycle ----
  if (tide.phase === PHASE.HIGH_SLACK && wet && st.reserve[i] > 0.8 && s.spawnCycle !== tide.cycle
    && st.timer[i] <= 0 && !eco.noBreed(SPECIES.FLOAT) && eco.raftAt(env, x, line) >= RAFT.MIN) {
    const roomCap = Math.min(eco.roomRange(room, SPECIES.FLOAT)[1], env.nav.floatCap(room, env.nav.step));
    const inRoom = eco.roomTotal(env, room, SPECIES.FLOAT), all = eco.total(env, SPECIES.FLOAT);
    const k = Math.min(1 + (rnd(st.rng, i) < FLOAT.TWINS ? 1 : 0), roomCap - inRoom, eco.clampMax(SPECIES.FLOAT) - all);
    for (let j = 1; j < st.high; j++) {
      if (!st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.FLOAT) continue;
      if (Math.abs(st.y[j] - y) > 6 || Math.abs(st.x[j] - x) > RAFT.REACH) continue;
      const sj = st.sim[j] as FloatSim | null;
      if (sj) sj.spawnCycle = tide.cycle;
    }
    s.spawnCycle = tide.cycle;
    let born = 0;
    for (let n = 0; n < k; n++) {
      // a body where its pool shows one more at raft spacing; else it is born counted, on its node
      const sx = mine + 1 + born < cap ? freeSpot(env, s, x) : NaN;
      if (sx === sx) {
        const j = st.spawn(SPECIES.FLOAT, sx, line, (st.seed[i] * 2246822519 + env.tick * 31 + n) >>> 0);
        if (j < 0) break;
        st.real[j] = 1;
        st.reserve[j] = 0.3; st.hunger[j] = 0.7; st.timer[j] = FLOAT.SEED_S;
        def.enter(j, env);
      } else {
        const node = env.nav.nearest(x, line, BODY.LINE);
        if (node < 0 || env.nav.nodes[node].room !== room) break;
        const ci = node * SPECIES_COUNT + SPECIES.FLOAT, c = eco.counts[ci];
        eco.addCount(room, node, SPECIES.FLOAT, 1);
        eco.reserves[ci] = (eco.reserves[ci] * c + 0.3) / (c + 1);
      }
      born++;
      st.reserve[i] = Math.max(0, st.reserve[i] - 0.2);
    }
    if (born > 0) eco.log.push(env.tick, `spawn ${born} float seedling${born > 1 ? 's' : ''} in ${env.world.def.rooms[room]?.id} (real)`);
  }
  // ---- the sense overlay (EB6) ----
  if (env.trace.on) {
    env.trace.note(i, env.tick);
    env.trace.felt[i] = s.felt;
    env.trace.heard[i] = heard; env.trace.heardX[i] = hx; env.trace.heardY[i] = hy;
  }
}

/** Round 3 (R16): px of open line kept between two rafts, and the most Floats in one raft. */
const RAFT_GAP = 60, RAFT_MAX = 4;
/** Over this fear a Float darts only away from the threat (round 3, CM4). */
const FEAR_BACK = 0.2;
/** Round 3 (EB3): the closest a flight from a Lintel's tell may land to another Float (hull to hull). */
const FLEE_GAP = 12;
/** px either side of a Stud's x that a resting Float's hull keeps clear of (its dome is 7 wide). */
const STUD_CLEAR = 7;
const poolX = new Float32Array(64), poolJ = new Int16Array(64);
const raftOut = { coh: 0, gap: 0 };
/** The raft of the k-th Float along the line, when `extra` rafts hold base + 1 and the rest base. */
const raftOf = (k: number, base: number, extra: number): number => {
  const big = extra * (base + 1);
  return k < big ? Math.floor(k / (base + 1)) : extra + Math.floor((k - big) / base);
};
/** Float i's place among the rafts of its pool (see sense): the cohesion toward its own raft's
 *  neighbours (-1..1) and the push away from another raft's within RAFT_GAP (-1..1). */
function raftSlot(env: SimEnv, s: FloatSim, i: number, x: number): { coh: number; gap: number } {
  const st = env.store;
  let n = 0;
  for (let j = 1; j < st.high && n < poolX.length; j++) {
    if (!st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.FLOAT || !onPool(env, s, j)) continue;
    // in order along the line (insertion: a pool holds ten at most)
    const xj = j === i ? x : st.x[j];
    let k = n++;
    while (k > 0 && (poolX[k - 1] > xj || (poolX[k - 1] === xj && poolJ[k - 1] > j))) { poolX[k] = poolX[k - 1]; poolJ[k] = poolJ[k - 1]; k--; }
    poolX[k] = xj; poolJ[k] = j;
  }
  raftOut.coh = 0; raftOut.gap = 0;
  let me = -1;
  for (let k = 0; k < n; k++) if (poolJ[k] === i) me = k;
  if (me < 0 || n < 2) return raftOut;
  // n Floats in r rafts, sizes as even as can be (the larger first)
  const r = Math.ceil(n / RAFT_MAX), base = Math.floor(n / r), extra = n - base * r;
  const mine = raftOf(me, base, extra);
  for (let side = -1; side <= 1; side += 2) {
    const k = me + side;
    if (k < 0 || k >= n) continue;
    const d = Math.abs(poolX[k] - x);
    if (raftOf(k, base, extra) === mine) {
      // its own raft: close up to RAFT.SPACING + 4 (the separation keeps it from closer)
      // (round 3: over 10 px, was 20, so a raft-mate 35 px off closes up and is not left between rafts)
      if (d > RAFT.SPACING + 6) raftOut.coh += side * Math.min(1, (d - RAFT.SPACING - 4) / 10);
    }
  }
  // the open line to the next raft on each side: every Float of the raft gives way until RAFT_GAP
  // lies between, so a raft moves as one (round 3, AD8: only the edge Float felt it, and it could not
  // dart into its raft-mates, so rafts stood 35 to 59 px apart, neither one raft nor two)
  let f = me, l = me;
  while (f > 0 && raftOf(f - 1, base, extra) === mine) f--;
  while (l < n - 1 && raftOf(l + 1, base, extra) === mine) l++;
  for (let side = -1; side <= 1; side += 2) {
    const k = side < 0 ? f - 1 : l + 1;
    if (k < 0 || k >= n) continue;
    const d = Math.abs(poolX[k] - poolX[side < 0 ? f : l]);
    if (d < RAFT_GAP) raftOut.gap -= side * Math.min(1, 0.5 + (RAFT_GAP - d) / RAFT_GAP);
  }
  if (raftOut.coh > 1) raftOut.coh = 1; else if (raftOut.coh < -1) raftOut.coh = -1;
  return raftOut;
}

/** A free x on its pool's line, RAFT.SPACING from every Float body, nearest x; NaN for none. */
function freeSpot(env: SimEnv, s: FloatSim, x: number): number {
  const st = env.store;
  for (let k = 1; k < 24; k++) {
    const cx = x + ((k + 1) >> 1) * 4 * (k & 1 ? 1 : -1);
    if (cx < s.span0 + 4 || cx > s.span1 - 4) continue;
    let free = true;
    for (let j = 1; j < st.high && free; j++) {
      if (!st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.FLOAT) continue;
      if (Math.abs(st.x[j] - cx) < RAFT.SPACING && Math.abs(st.y[j] - s.spanY) <= 6) free = false;
    }
    if (free) return cx;
  }
  return NaN;
}

/** A dart ending at tx keeps the raft spacing (R12): no Float on the line ends up (or sits) within
 *  RAFT.SPACING of tx unless it is already that close (a dart never closes a gap below it). */
function landingClear(env: SimEnv, i: number, x: number, y: number, tx: number, push: number, gap: number = RAFT.SPACING): boolean {
  const st = env.store;
  for (let j = 1; j < st.high; j++) {
    if (j === i || !st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.FLOAT) continue;
    if (Math.abs(st.y[j] - y) > 6) continue;
    const sj = st.sim[j] as FloatSim | null;
    const xj = sj && sj.dartT >= 0 ? sj.dartX0 + sj.dartLen : st.x[j];
    const after = Math.abs(xj - tx);
    if (after < gap && after < Math.abs(xj - x)) {
      if (push !== 0 && sj) { sj.push = push; sj.holdT = Math.min(sj.holdT, 0.15); }
      return false;
    }
  }
  return true;
}

/** Hull clearance: the hull (x +- 3) and a pad's fold need 4 px of open line on the leading side. */
/** WD4 (cosmetic): the current along the line at (x, y), px/s: water.flow just under the line plus
 *  every mover that carries what is in it (not solid, vx set: the water drawn toward r31's spill). */
const flowScratch = new Float32Array(2);
function currentX(env: SimEnv, x: number, y: number): number {
  env.water.flow(x, y + 2, flowScratch);
  let v = flowScratch[0];
  const ms = env.world.movers;
  for (let k = 0; k < ms.length; k++) {
    const m = ms[k];
    if (m.solid || m.vx === 0) continue;
    if (x >= m.x && x < m.x + m.w && y >= m.y && y < m.y + m.h) v += m.vx;
  }
  return v;
}
function hullClear(env: SimEnv, nx: number, nl: number, dir: number): boolean {
  const hx = Math.floor(nx + dir * 4) | 0, ly = Math.floor(nl) | 0;
  return !env.world.solidAt(hx, ly + 1, WHO.ANIMAL) && !env.world.solidAt(hx, ly - 3, WHO.ANIMAL);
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
  const tide = env.clock.tide;
  // the knock (R13): on its first tick every Float takes its place in the wave along its raft
  if (tide.knocked && s.knockCycle !== tide.cycle && tide.phase === PHASE.LOW_SLACK) {
    s.knockCycle = tide.cycle;
    let rank = 0;
    for (let j = 1; j < st.high; j++) {
      if (j === i || !st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.FLOAT) continue;
      // round 3 (CM4): its place along the whole pool's line, not within RAFT.REACH of itself (two
      // Floats 27 px apart each counted two to the west and went dark on the same tick)
      if (s.span1 > s.span0 ? !onPool(env, s, j) : Math.abs(st.y[j] - y) > 6 || Math.abs(st.x[j] - x) > RAFT.REACH) continue;
      if (st.x[j] < x || (st.x[j] === x && j < i)) rank++;
    }
    s.waveTick = env.tick + 1 + rank * WAVE_TICKS;
    s.deepX = s.span1 > s.span0 ? deepestX(env, s, x) : x;
  }
  // line vibration: ripples within 24 px (felt every tick); sounds through the ear
  const ev = env.events.now;
  for (let k = 0; k < ev.length; k++) {
    const e = ev[k];
    if (e.kind === 'ripple' && Math.abs(e.wx - x) < FLOAT.VIB_PX && Math.abs(e.wy - y) < 12) { st.fear[i] += 0.35; s.threatX = e.wx; }
  }
  listen(env, i, FLOAT.VIB_PX, s.ear);
  // R15, prey read the tell: on a Lintel's second flash every Float under its span darts away from
  // the comb's middle at once (3 flee darts); one with no free water that way sinks where it is
  for (let j = 1; j < st.high; j++) {
    if (!st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.LINTEL || Math.abs(st.x[j] - x) > 40) continue;
    if (j === s.tellJ && env.tick - s.tellT < 60) continue;
    const mid = tellOver(env, j, x, y);
    if (!(mid === mid)) continue;
    s.tellJ = j; s.tellT = env.tick;
    st.fear[i] = Math.max(st.fear[i], 1); s.threatX = mid;
    s.fleeDir = mid > x ? -1 : mid < x ? 1 : (rnd(st.rng, i) < 0.5 ? -1 : 1);
    const room = (s.fleeDir < 0 ? x - s.span0 : s.span1 - x) - FLOAT.DART_PX;
    // round 3 (EB3, R15's misses): running from a falling comb it may close on a raft-mate to
    // FLEE_GAP (hull clear of hull), not RAFT.SPACING; the raft spaces itself again after
    if (room < 2 || !landingClear(env, i, x, y, x + s.fleeDir * (FLOAT.DART_PX + 1), 0, FLEE_GAP)) {
      st.behaviour[i] = B.SINK; st.hold[i] = HOLD; s.flee = 0;
    } else {
      st.behaviour[i] = B.STARTLE; st.hold[i] = HOLD; s.flee = 3; s.shutT = 2;
      if (!s.dartFlee) s.dartT = -1;                      // the flight cuts a drift dart short
    }
    break;
  }
  // needs
  const beh = st.behaviour[i];
  st.reserve[i] -= DT / FLOAT.HUNGER_S;
  // darts: a flee is 3 darts back to back; otherwise the desire, after the hold
  if (s.dartT < 0) {
    if (beh === B.STARTLE && s.flee > 0) {
      s.dartT = 0; s.dartX0 = x; s.dartLen = s.fleeDir * FLOAT.DART_PX; s.dartFlee = true; s.flee--;
    } else if (beh !== B.SINK && beh !== B.STRANDED) {
      s.holdT -= DT;
      const need = beh === B.DOZE && !s.cramped ? 0.45 : 0.15;
      // CONTRACT: (tools/ecosystem-world/scenarios.json, principles float-dart) the sheet picks the
      // east Float of r11 at t 20, which now dozes and so holds still (the lead's ruling); it should
      // pick a Float in RAFT ("behaviour": 0) or wait for a dart, over 300 ticks or more
      // round 3 (CM4): a dozing Float does not dart (only to make room, off a Stud, or back to its
      // raft's place: `cramped`), and on the
      // knock each holds still until its own dark tick, its dip and a seeded hold after it
      // (MOTION 3.2 knock-wave: round 2's drift darts began on the dark tick and hid the dip)
      const still = (beh === B.DOZE && !s.cramped)
        || (s.knockCycle === tide.cycle && hushTime(env) && env.tick < s.waveTick + FADE_TICKS + Math.round(s.holdBase / DT));
      if (!still && s.holdT <= 0 && s.leanT <= 0 && Math.abs(s.desire) > need) {
        const dir = s.desire > 0 ? 1 : -1;
        // the longest dart, 6 px down to 2, whose overshoot (len + 1) lands clear of the raft
        let len: number = FLOAT.DART_PX;
        while (len >= 2 && !landingClear(env, i, x, y, x + dir * (len + 1), len === 2 ? dir : 0)) len--;
        // round 3 (CM4): still frightened, it never darts back toward what frightened it (round 2:
        // after three flee darts it darted 8 px back toward the player with fear at 0.76)
        if (st.fear[i] > FEAR_BACK && (s.threatX - x) * dir > 0) len = 0;
        if (len >= 2) {
          s.dartT = 0; s.dartX0 = x; s.dartLen = dir * len; s.dartFlee = false;
          s.holdT = s.holdBase * (0.8 + 0.4 * rnd(st.rng, i));
        } else s.holdT = 0.1;
      }
    }
  }
  st.vx[i] = 0; st.vy[i] = 0;
  if (s.dartT >= 0) {
    const len = Math.abs(s.dartLen), dir = s.dartLen > 0 ? 1 : -1;
    const m = s.dartFlee ? FLEE : DART[len];
    s.dartT++;
    const nx = s.dartX0 + s.dartLen * moveAt(m, s.dartT);
    const nl = lineAt(env, nx, y);
    const step = nx - x;
    const ahead = step === 0 ? true : hullClear(env, nx, nl === nl ? nl : y, step > 0 ? 1 : -1);
    if (nl === nl && Math.abs(nl - y) <= 4 && ahead) {
      st.vx[i] = step * 60; x = nx; st.x[i] = x; s.blocked = false;
      s.lastDir = dir;
      st.facing[i] = dir;
    } else {
      // blocked mid-way: it stops where it is (MOTION 3.2)
      s.blocked = true; s.dartT = -1; s.dartEnd = 0;
      // round 3 (CM4): a flight turns back only when that is not toward what it flees; else it
      // stops there (round 2 turned and darted back under a falling comb)
      if (beh === B.STARTLE) { if ((s.threatX - x) * -s.fleeDir > 0 && st.fear[i] > FEAR_BACK) s.flee = 0; else s.fleeDir = -s.fleeDir; }
    }
    if (s.dartT >= moveTicks(m)) { s.dartT = -1; s.dartEnd = 0; }
  }
  // ride the line; with no water under it, settle onto whatever it was floating over
  const line = lineAt(env, x, y);
  if (line === line) st.y[i] = line;
  else if (env.water.depth(x, y) >= 0 || env.world.solidAt(x, y - 2, WHO.ANIMAL)) {
    // under water with no line over its column (a pocket under a soffit as the flood closes it),
    // or wedged: it is buoyant, so it slides along to the nearest open line and bobs up there
    if (env.tick >= s.slideT) { s.slideT = env.tick + 30; s.slideX = openLineNear(env, i, x, y); }
    if (s.slideX === s.slideX) {
      const d = s.slideX - x;
      if (Math.abs(d) <= 1) {
        const l2 = env.water.surfaceY(s.slideX, y + 2);
        if (l2 === l2) { st.x[i] = s.slideX; st.y[i] = l2; s.slideX = NaN; }
      } else { st.x[i] = x + (d > 0 ? 1 : -1); st.vx[i] = d > 0 ? 60 : -60; }
    }
  } else if (!env.world.solidAt(x, y + 4, WHO.ANIMAL)) { st.y[i] = y + 1; st.vy[i] = 60; }
  // graze: one bead every 3 s with the tip within 3 px
  if (beh === B.GRAZE && s.food >= 0 && Math.abs(s.foodX - x) <= FLOAT.GRAZE_DX + 1) {
    s.beadT -= DT;
    if (s.beadT <= 0) {
      s.beadT = BITE.BEAD_S;
      const room = roomOf(x, st.y[i]);
      const took = env.eco.graze(room, s.food, BITE.BEAD_B);
      if (took > 0) { st.reserve[i] += BITE.BEAD * (took / BITE.BEAD_B); s.bright = 3; }
    }
  } else if (beh !== B.STARTLE && beh !== B.SINK) {
    // a light-fall on the line feeds it as grazing at its own b
    const room = roomOf(x, st.y[i]);
    const v = room >= 0 ? env.eco.fallFood(room, x, st.y[i], 10) : 0;
    if (v > 0 && st.hunger[i] > 0.3) st.reserve[i] += (BITE.BEAD / BITE.BEAD_S) * v * DT;
  }
  st.reserve[i] = clamp01(st.reserve[i]);
  st.hunger[i] = 1 - st.reserve[i];
  const dark = (s.knockCycle === tide.cycle && hushTime(env) && env.tick >= s.waveTick) || beh === B.HUSH;
  const shut = s.shutT > 0 || beh === B.SINK || beh === B.STARTLE || beh === B.STRANDED || dark;
  const want = shut ? 0 : (beh === B.DOZE ? 0.5 : 1) * Math.min(1, 0.3 + 0.7 * st.reserve[i] + (s.bright > 0 ? 0.3 : 0));
  // the gut fades over FADE_TICKS (the knock's wave and relighting); a startle shuts it at once
  if (want < s.glowNow && !dark) s.glowNow = want;
  else s.glowNow += Math.max(-1 / FADE_TICKS, Math.min(1 / FADE_TICKS, want - s.glowNow));
  st.glow[i] = s.glowNow < 0.02 ? 0 : s.glowNow;
  // starvation: 60 s at zero reserve
  if (st.reserve[i] <= 0) {
    s.starve += DT;
    if (s.starve >= FLOAT.STARVE_S) st.kill(i, -1);
  } else s.starve = 0;
}

/* ---------- the rig ---------- */

const PAD_OUT = 8;                  // pad home: hip (x +- 3) + 5 px out
const PAD_TICKS = 6;                // a pad step (MOTION 3.2): 6 ticks on a 2 px arc
const LIFT = new Int8Array(PAD_TICKS + 1);   // the arc's lift by tick, whole px (liftAt, once)
for (let k = 0; k <= PAD_TICKS; k++) LIFT[k] = Math.round(liftAt(2, k / PAD_TICKS));

/** The pad's home on side k (0 west, 1 east), folded in so the pad stays 1 px clear of a wall. */
function padHome(s: FloatSim, x: number, k: number): number {
  if (k === 0) return Math.max(x - PAD_OUT, Math.min(x - 4, s.span0 + 1));
  return Math.min(x + PAD_OUT, Math.max(x + 4, s.span1 - 1));
}

function animate(i: number, env: DrawEnv): void {
  const st = env.sim.store, s = simOf(env.sim, i);
  if (!s) return;
  const x = st.x[i], y = st.y[i];
  let r = st.rig[i] as FloatRig | null;
  if (!r) {
    r = {
      bob: follower(2.5, 0.35, 0, y), keel: follower(1.5, 0.3, 0, 0), lean: follower(3, 0.5, 0, 0),
      vx: 0, ax: 0, px: x, pad: Float32Array.of(padHome(s, x, 0), padHome(s, x, 1)), from: new Float32Array(2), to: new Float32Array(2),
      t: Int8Array.of(-1, -1), line: Float32Array.of(y, y), next: st.seed[i] & 1, tilt: 0, tiltT: 0, ring: new Float32Array(4), rings: 0,
      sinkT: -1, riseT: -1, dozeT: DOZE_REPLANT + (st.seed[i] % DOZE_REPLANT),
    };
    st.rig[i] = r;
  }
  const beh = st.behaviour[i];
  const sunk = beh === B.SINK;
  const vx = (x - r.px) * 60;
  r.px = x;
  r.ax = (vx - r.vx) / 60; r.vx = vx;
  // the sink's own clock (MOTION 3.2 sink; drawn by sinkPose): into it, and out of it over 20 ticks
  if (sunk) { r.sinkT = r.sinkT < 0 ? 0 : Math.min(r.sinkT + 1, 999); r.riseT = -1; }
  else if (r.sinkT >= 0) { r.sinkT = -1; r.riseT = 0; }
  else if (r.riseT >= 0 && ++r.riseT > SINK_RISE) r.riseT = -1;
  if (env.reducedMotion) {
    reset(r.bob, y); reset(r.keel, 0); reset(r.lean, 0); r.tilt = 0;
  } else {
    track(r.bob, y);
    // the keel swings opposite the dart (MOTION 3.2, FOLLOW.KEEL's pendulum): kicked as the action
    // starts, so it moves on t5, passes rest by 1 px and is still by about t35 (Mo2: the
    // acceleration alone never moved it a whole pixel)
    if (s.dartT >= 0) {
      const m = s.dartFlee ? FLEE : DART[Math.abs(s.dartLen)];
      if (m && s.dartT === m.ant + 1) r.keel.yd = -(s.dartLen > 0 ? 1 : -1) * KEEL_KICK;
    }
    track(r.keel, Math.max(-1, Math.min(1, -r.ax * 0.8)));
    // WD4: a current leans it too (the dome lags the keel the water pushes): 1 px at 20 px/s
    track(r.lean, Math.max(-1, Math.min(1, -vx / 60 - currentX(env.sim, x, y) / LEAN_FLOW)));
    // alive detail 2: the dome tilts 1 px after every dart
    if (s.dartEnd === 0) { r.tilt = s.lastDir; r.tiltT = 14; }
    if (s.leanT > 0 && s.leanT < 0.4) { r.tilt = s.leanDir; r.tiltT = Math.max(r.tiltT, 2); }
    if (r.tiltT > 0 && --r.tiltT === 0) r.tilt = 0;
  }
  // pads skate on the line: a pad over 4 px from its home steps, alternating, 6 ticks a step
  for (let k = 0; k < 2; k++) {
    const home = padHome(s, x, k);
    const ln = env.sim.water.surfaceY(r.pad[k], y + 2);
    const lineNow = ln === ln ? ln : y;
    const stepping = r.t[k] >= 0;
    if (!stepping) {
      const other = r.t[1 - k] >= 0;
      const far = Math.abs(r.pad[k] - home) > 4;
      // alive detail 1: the line rippling under a planted pad makes it re-plant
      const rippled = Math.abs(lineNow - r.line[k]) >= 0.75 && !env.reducedMotion;
      if (!other && (far || rippled) && (r.next === k || !far || Math.abs(r.pad[1 - k] - padHome(s, x, 1 - k)) <= 4)) {
        r.from[k] = r.pad[k];
        r.to[k] = far ? home + (vx > 0 ? 1 : vx < 0 ? -1 : 0) : r.pad[k] + (r.pad[k] < home ? 1 : -1);
        r.t[k] = 0; r.next = 1 - k;
      }
    }
    // the step moves from the tick it is decided on (Mo2: it showed 2 ticks after, at t8 of a dart
    // against MOTION 3.2's t6)
    if (r.t[k] >= 0) {
      r.t[k]++;
      const u = r.t[k] / PAD_TICKS;
      r.pad[k] = r.from[k] + (r.to[k] - r.from[k]) * (u < 1 ? u * u * (3 - 2 * u) : 1);
      if (r.t[k] >= PAD_TICKS) { r.t[k] = -1; if (r.rings < 2 && !sunk) r.ring[r.rings++] = r.pad[k]; }
    }
    // never past its fold (a wall is near): the pad is pulled in at once
    if (k === 0 && r.pad[k] < s.span0 + 1) r.pad[k] = Math.min(home, s.span0 + 1);
    if (k === 1 && r.pad[k] > s.span1 - 1) r.pad[k] = Math.max(home, s.span1 - 1);
    r.line[k] = lineNow;
    if (sunk || env.reducedMotion) { r.pad[k] = home; r.t[k] = -1; }
  }
  // round 3 (CM4, MOTION 3.2 doze; R14 11): at rest the two pads are never mirror images. When both
  // stand planted at the same distance either side of the hull, the next pad re-plants 1 px; and a
  // dozing Float re-plants one pad 1 px every DOZE_REPLANT to twice that (seeded), with its ring
  if (!sunk && !env.reducedMotion && r.t[0] < 0 && r.t[1] < 0 && s.dartT < 0) {
    const xi = Math.floor(x);
    const o0 = Math.floor(r.pad[0]) - xi, o1 = Math.floor(r.pad[1]) - xi;
    let replant = o0 === -o1;
    if (beh === B.DOZE) {
      if (--r.dozeT <= 0) { replant = true; r.dozeT = DOZE_REPLANT + Math.floor(env.sim.rng.cosmetic.next() * DOZE_REPLANT); }
    }
    if (replant) {
      const k = r.next, ok = k === 0 ? o0 : o1, oo = k === 0 ? o1 : o0;
      const home = padHome(s, x, k);
      // 1 px toward its home, or away when it is home; never onto the other pad's mirror
      let d = r.pad[k] < home - 0.5 ? 1 : r.pad[k] > home + 0.5 ? -1 : (k === 0 ? -1 : 1);
      if (ok + d === -oo) d = -d;
      r.from[k] = r.pad[k]; r.to[k] = Math.floor(r.pad[k]) + d + 0.5; r.t[k] = 0; r.next = 1 - k;
    }
  }
}

/** Round 3 (CM4, MOTION 3.2 sink): t0-4 the hull rises 1 px (anticipation); t4-16 it goes 2 px down
 *  (ease in: it floods); t16-26 one 1 px bob up and back; then it rides 2 px low. Rising out runs
 *  back over SINK_RISE ticks. sinkOut[0]: the hull's offset (px, down), sinkOut[1]: how far the
 *  outriggers are folded (0..1, from t7, folded on t15). */
const SINK_RISE = 20;
const sinkOut = new Float32Array(2);
function sinkPose(r: FloatRig | null, sunk: boolean, reduced: boolean): void {
  sinkOut[0] = 0; sinkOut[1] = 0;
  if (reduced || !r) { if (sunk) { sinkOut[0] = 2; sinkOut[1] = 1; } return; }
  if (r.sinkT >= 0) {
    const t = r.sinkT;
    sinkOut[0] = t <= 4 ? -smoothU(t / 4) : t <= 16 ? -1 + 3 * ((t - 4) / 12) * ((t - 4) / 12) : t <= 26 ? 2 - Math.sin(Math.PI * (t - 16) / 10) : 2;
    sinkOut[1] = smoothU((t - 7) / 8);
  } else if (r.riseT >= 0) {
    const u = smoothU(r.riseT / SINK_RISE);
    sinkOut[0] = 2 * (1 - u); sinkOut[1] = 1 - u;
  }
}
const smoothU = (u: number): number => { const c = u < 0 ? 0 : u > 1 ? 1 : u; return c * c * (3 - 2 * c); };
/** A dozing Float re-plants one pad every DOZE_REPLANT to 2 x DOZE_REPLANT ticks (MOTION 3.2: 240-480). */
const DOZE_REPLANT = 240;

// eblib.floater, columns dx -3..3 and rows dy -5..4 from (x, ys): r V3 rim, o E3 window (the core
// replaces one at the lean), # K1 hull and keel. Rows 0-4 are the dome (27 px), 5-9 the hull and keel.
const HULL: readonly (readonly string[])[] = [
  ['..rrr..'],
  ['.rooor.'],
  ['.#ooo#.'],
  ['#######'],
  ['#######'],
  ['#######'],
  ['.#####.'],
  ['..###..'],
  ['...#...'],
  ['...#...'],
];
// MOTION 3.2: the dome's stretch (8 x 4, 26 px) in a dart's action and squash (6 x 6, 28 px) at its
// overshoot, drawn facing the dart (columns from x - 3, mirrored for a dart west).
const STRETCH: readonly string[] = ['..rrrr..', '.roooor.', '##ooo###', '########'];
const SQUASH: readonly string[] = ['..rr..', '.rrrr.', '.roor.', '#ooo##', '######', '######'];
const SEED_HULL = ['rrr', '#o#'];
const T_BODY = 1, T_RIM = 2, T_ORGAN = 3, T_CORE = 4, T_LEG = 5, T_DIM = 6, T_DIMCORE = 7, T_EDGE = 8;
const RAMP = new Uint8Array(9 * 4);
const setTone = (t: number, pal: number, mode: number, bloom: number, param = 0) => {
  RAMP[t * 4] = pal + 1; RAMP[t * 4 + 1] = mode; RAMP[t * 4 + 2] = param; RAMP[t * 4 + 3] = bloom;
};
setTone(T_BODY, P.K1, DYN.INK, 0);
setTone(T_RIM, P.V3, DYN.INK, 0);
setTone(T_ORGAN, P.E3, DYN.INK, 110);
setTone(T_CORE, P.E4, DYN.INK, 220);
setTone(T_LEG, P.K1, DYN.INK | DYN.NO_SHADOW, 0);
setTone(T_DIM, P.E2, DYN.INK, 50);
setTone(T_DIMCORE, P.E3, DYN.INK, 90);
setTone(T_EDGE, P.V3, DYN.RIM_DARK, 0, P.K1 + 1);     // round 3: the cap's outline, V3 only on a dark backdrop
const MAP_OPEN: Readonly<Record<string, number>> = { '#': T_BODY, r: T_RIM, o: T_ORGAN };
const MAP_DIM: Readonly<Record<string, number>> = { '#': T_BODY, r: T_RIM, o: T_DIM };
const MAP_SHUT: Readonly<Record<string, number>> = { '#': T_BODY, r: T_RIM, o: T_BODY };
const knee = new Float32Array(4);

/** The keel's kick at a dart's action, px/s (with FOLLOW.KEEL and the dart's own push: it moves on
 *  t4-5, swings 1 px, passes rest by 1 px and is still by about t35). */
const KEEL_KICK = 20;

/** Where a dart draws the hull (whole px), from its start and its tick (draw sees dartT 1..16 for
 *  a 17-tick dart: t = dartT - 1). */
function dartPixel(s: FloatSim): number {
  const len = Math.abs(s.dartLen), dir = s.dartLen > 0 ? 1 : -1;
  const m = s.dartFlee ? FLEE : DART[len];
  const x0 = Math.floor(s.dartX0);
  if (!m) return x0;
  const t = s.dartT - 1;
  let px: number;
  if (t <= m.ant) px = m.ant > 0 ? -1 : 0;
  else if (t < m.ant + m.act) px = Math.round(len * moveAt(m, t));
  else if (t < moveTicks(m)) px = len + (m.overAmt > 0 ? 1 : 0);
  else px = len;
  return x0 + dir * px;
}

function draw(i: number, env: DrawEnv): void {
  const st = env.sim.store, s = simOf(env.sim, i);
  if (!s) return;
  const r = st.rig[i] as FloatRig | null;
  const beh = st.behaviour[i];
  let x = Math.floor(st.x[i]);
  let ys = Math.round(r ? r.bob.y : st.y[i]);
  // the dart drawn on its key pixels (MOTION 3.2; Mo2): 1 px back t0-3, the action rounded from
  // the Move, +len+1 held from the overshoot (t9) to the settle's end, +len on t17 when the dart
  // ends and the body is drawn where the sim has it again (len is whole, so the two meet). Floor of
  // the sim's place showed the back step 2 ticks, reached +7 on t7 and settled on t13.
  if (s.dartT >= 0 && !env.reducedMotion) x = dartPixel(s);
  const sunk = beh === B.SINK;
  const glow = st.glow[i];
  const tick = env.sim.tick;
  // the sink (round 3, CM4): its rise, its flooding and its bob, drawn on MOTION 3.2's ticks
  sinkPose(r, sunk, env.reducedMotion);
  const sinkDy = Math.round(sinkOut[0]), fold = sinkOut[1];
  ys += sinkDy;
  // the dart's key poses (MOTION 3.2): dip in the anticipation, bob up mid-action, stamps
  let pose = 0;                                   // 0 rest, 1 stretch, 2 squash
  if (s.dartT >= 0 && !env.reducedMotion) {
    const m = s.dartFlee ? FLEE : DART[Math.abs(s.dartLen)];
    const ph = movePhase(m, s.dartT);
    if (ph === 0) ys += 1;
    else if (ph === 1) {
      const a = s.dartT - m.ant;
      if (a >= 2 && a <= 4) ys -= 1;
      if (a >= 1 && a <= 4) pose = 1;
    } else if (ph === 2) pose = 2;
  }
  // the knock's wave: the hull dips 1 px for 6 ticks on its own dark tick
  if (s.knockCycle === env.sim.clock.tide.cycle && tick >= s.waveTick && tick < s.waveTick + FADE_TICKS) ys += 1;
  const t = SCRATCH;
  const gx = x - 11, gy = ys - 7;
  clearTones(t, 23, 14, gx, gy);
  if (st.timer[i] > FLOAT.SEED_S * 0.5) {
    // a seedling: the dome only, 3 x 2
    stamp(t, SEED_HULL, x - 1, ys - 2, false, glow > 0 ? MAP_OPEN : MAP_SHUT);
  } else {
    const map = glow <= 0 ? MAP_SHUT : beh === B.DOZE || glow < 0.4 ? MAP_DIM : MAP_OPEN;
    const tilt = r ? r.tilt : 0;
    const keel = r ? Math.round(r.keel.y) : 0;
    const lean = r ? Math.round(r.lean.y) : 0;
    const top = ys - 5;
    const west = s.dartLen < 0;
    if (pose === 1) stamp(t, STRETCH, west ? x - 4 : x - 3, ys - 4, west, map);
    else if (pose === 2) stamp(t, SQUASH, west ? x - 2 : x - 3, ys - 6, west, map);
    for (let row = pose === 0 ? 0 : 5; row < HULL.length; row++) {
      // the dome above the window's bottom row tilts; the keel's tip swings
      // WD4: between darts, with no tilt, the dome leans with the current (lean is 0 in still water)
      const dx = row <= 2 ? (tilt !== 0 ? tilt : s.dartT < 0 ? lean : 0) : row >= 7 ? keel : 0;
      if (sinkDy >= 2 && row < 1) continue;                   // sunk: the hull rides low, its crown awash
      stamp(t, HULL[row], x - 3 + dx, top + row, false, map);
    }
    if (glow > 0 && pose === 0) {
      const core = Math.max(-1, Math.min(1, lean));
      dot(t, x + core + tilt, ys - 4, beh === B.DOZE || glow < 0.4 ? T_DIMCORE : T_CORE);
    }
    // round 3 (CM4): the dome's whole cap is outlined where the backdrop is dark. Every flesh pixel
    // above the line with open air over it or beside it is an edge (T_EDGE, RIM_DARK: V3 over a
    // backdrop darker than L* 24, else the body's K1), so a Float on an unlit wall, and a shut one,
    // keeps its silhouette; on lit water and the far halls nothing changes
    {
      const data = t.data, w = t.w, jl = Math.min(t.h, ys - t.oy);
      for (let jy = 0; jy < jl; jy++) for (let jx = 0; jx < w; jx++) {
        const q = jy * w + jx;
        if (data[q] !== T_BODY) continue;
        if (jy === 0 || data[q - w] === 0 || jx === 0 || data[q - 1] === 0 || jx === w - 1 || data[q + 1] === 0) data[q] = T_EDGE;
      }
    }
    // outriggers: 3 + 3 px by two-bone IK from the hips to the pads on the line; folded when sunk
    // (whole-pixel arguments throughout: line1 snaps to pixel centres anyway, and small integers
    // cross the calls unboxed, PF6)
    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? -1 : 1;
      const hx = (x + side * 3) | 0, hy = (ys - 3) | 0;
      if (fold >= 1) { line1(t, hx, hy + 1, (x + side * 5) | 0, ys | 0, T_LEG); continue; }
      // folding (the sink, from t7) or unfolding (rising out): the pad drawn on its way to the fold
      const px0 = r ? Math.floor(r.pad[k]) : x + side * PAD_OUT;
      const px = Math.round(px0 + (x + side * 5 - px0) * fold) | 0;
      const lift = r && r.t[k] >= 0 ? LIFT[r.t[k]] : 0;
      const fy = Math.round((ys - 1 - lift) + fold) | 0;
      twoBone(hx, hy, px, fy, 3, 3, k === 0 ? 1 : -1, knee);
      const kx = Math.floor(knee[0]) | 0, ky = Math.floor(knee[1]) | 0;
      line1(t, hx, hy, kx, ky, T_LEG);
      line1(t, kx, ky, px, fy, T_LEG);
      // the pad: 3 x 1 on the surface
      for (let q = -1; q <= 1; q++) dot(t, px + q, fy, T_LEG);
    }
    // CM5: no leg or pad pixel inside a solid
    const world = env.sim.world, data = t.data;
    for (let jy = 0; jy < t.h; jy++) for (let jx = 0; jx < t.w; jx++) {
      const q = jy * t.w + jx;
      if (data[q] === T_LEG && world.solidAt(t.ox + jx, t.oy + jy, WHO.ANIMAL)) data[q] = 0;
    }
  }
  env.layer.blit(t.data, t.w, t.h, t.ox, t.oy, false, RAMP);
  if (env.motion.on && env.motion.id === i) {
    // R14 1 (Mo2): the drawn area is the dome's flesh (above the line) and the hull and keel (below
    // it); the outriggers are 1 px lines whose pixel count follows their IK, not a body's area. The
    // sheet's own count took every dynamic pixel joined to the Float (a neighbour, a ring): 93.5 %
    let flesh = 0, iron = 0;
    const data = t.data;
    for (let jy = 0; jy < t.h; jy++) for (let jx = 0; jx < t.w; jx++) {
      const v = data[jy * t.w + jx];
      if (v === 0 || v === T_LEG) continue;
      if (t.oy + jy < ys) flesh++; else iron++;
    }
    env.motion.flesh = flesh; env.motion.iron = iron;
  }
  // rings where the pads planted (T2 marks on the line, cosmetic)
  if (r && r.rings > 0) {
    for (let k = 0; k < r.rings; k++) env.sim.water.ringAt(Math.floor(r.ring[k]) | 0, ys | 0);
    r.rings = 0;
  }
  if (env.motion.on && env.motion.id === i) {
    env.motion.put(TRACK.CENTRE, x, ys - 2);
    if (r) { env.motion.put(TRACK.FOOT, r.pad[0], ys - 1); env.motion.put(TRACK.FOOT, r.pad[1], ys - 1); }
    env.motion.put(TRACK.PART, x + (r ? Math.round(r.keel.y) : 0), ys + 4);
  }
  // the gut lamp r 8, gain 0.3 + 0.7 reserve; nearest the player first
  if (glow > 0.05 && lampRank(env, i) < MAX_SMALL_LAMPS) env.lamps.addSmall(x + 0.5, ys - 3, 8, 0.5 * glow);
}

function enter(i: number, env: SimEnv): void {
  const st = env.store;
  let x = st.x[i], y = st.y[i];
  let l = lineAt(env, x, y - 6);
  // put down dry on a ledge (a stranded count becoming a body): it stays stranded where it was put
  // until the water comes back over it (E1), never moved to a line nearby
  const onLedge = !(l === l) && !env.world.solidAt(x, y, WHO.ANIMAL) && !(env.water.depth(x, y) >= 0)
    && (env.world.solidAt(x, y + 2, WHO.ANIMAL) || env.world.solidAt(x, y + 4, WHO.ANIMAL));
  if (!onLedge && (!(l === l) || env.world.solidAt(x, l + 1, WHO.ANIMAL))) {
    // put down off its line (an exit's anchor, a pool that moved): the nearest open line within 24 px
    let bd = Infinity, bx = x, bl = NaN;
    for (let dy = -24; dy <= 24; dy += 4) for (let dx = -24; dx <= 24; dx += 2) {
      const q = env.water.surfaceY(x + dx, y + dy);
      if (!(q === q) || env.world.solidAt(x + dx, q + 1, WHO.ANIMAL) || env.world.solidAt(x + dx, q - 2, WHO.ANIMAL)) continue;
      const d = Math.abs(dx) + Math.abs(q - y);
      if (d < bd) { bd = d; bx = x + dx; bl = q; }
    }
    if (bl === bl) { x = bx; l = bl; st.x[i] = x; }
  }
  if (l === l) y = l;
  st.y[i] = y; st.vx[i] = 0; st.vy[i] = 0;
  const hb = FLOAT.HOLD0 + ((st.seed[i] >>> 8) / 16777216) * (FLOAT.HOLD1 - FLOAT.HOLD0);
  const sim: FloatSim = {
    dartT: -1, dartX0: x, dartLen: 0, dartFlee: false, holdT: hb * ((st.seed[i] & 255) / 255), holdBase: hb, lastDir: 0,
    flee: 0, fleeDir: 1, shutT: 0, blocked: false,
    s0: new Float32Array(3), s1: new Float32Array(3), beadT: BITE.BEAD_S, food: -1, foodX: -1,
    leanT: 0, leanDir: 0, starve: 0, bright: 0, ppx: env.player.wx, ppy: env.player.wy, desire: 0,
    threatX: x, felt: -1, wander: (st.seed[i] & 2) ? 0.25 : -0.25, spawnCycle: -1, dartEnd: 99, push: 0,
    ear: makeEar(), span0: x - PAD_OUT - 1, span1: x + PAD_OUT + 1, spanY: -1, spanTick: -1e9, edge: 0, carried: 0,
    knockCycle: env.clock.tide.knocked ? env.clock.tide.cycle : -1, waveTick: 0, deepX: x,
    glowNow: 0.3 + 0.7 * st.reserve[i], slideX: NaN, slideT: 0, tellJ: -1, tellT: -1e9, cramped: false, scores: new Float32Array(NB),
  };
  if (l === l) {
    scanPool(env, sim, x, y);
    // R12: put down within RAFT.SPACING of another Float (several counts realised at one node), it
    // takes the nearest free place along its own pool's line; with none free it stays where it is put
    // (eco/population.ts spreads realised and remembered Floats itself; this is the fallback)
    if (crowded(env, i, x, y)) {
      for (let d = 2; d <= W; d += 2) {
        let found = false;
        for (let side = -1; side <= 1 && !found; side += 2) {
          const cx = x + side * d;
          if (cx < sim.span0 + 4 || cx > sim.span1 - 4 || crowded(env, i, cx, y)) continue;
          x = cx; found = true;
        }
        if (found) { st.x[i] = x; sim.dartX0 = x; sim.threatX = x; scanPool(env, sim, x, y); break; }
        if (x - d < sim.span0 && x + d > sim.span1) break;
      }
    }
  }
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

const NODE_MAX = 256;
/** rng.chance(p) without boxing p (PF6): a whole-number draw (a Smi crosses a call unboxed) against
 *  p in 1/65536ths; one draw, as before. */
const chance = (rng: { int(n: number): number }, p: number): boolean => rng.int(65536) < p * 65536;
const pxBuf = new Float32Array(2);
const lineBuf = new Float32Array(NODE_MAX);
const xBuf = new Float32Array(NODE_MAX);
const widthBuf = new Float32Array(NODE_MAX);
const poolOf = new Int16Array(NODE_MAX);         // k -> the first k of its pool, -1 none
const foodN = new Int16Array(NODE_MAX);
const occBuf = new Float32Array(NODE_MAX);      // a pool root's Floats (counts, and bodies on screen)
const poolFood = new Uint8Array(NODE_MAX);
const resBuf = new Float32Array(NODE_MAX);      // a pool root: the sum of its counts' reserves
const tried = new Uint8Array(NODE_MAX);         // the surplus step: a node already offered to the tide      // a pool root: a tip reaches one of its nodes
const foodList = new Int16Array(NODE_MAX * 8);
/** Per sim: the tide cycle each node's raft last spawned in (one spawning per raft per high slack). */
const spawnedBy = new WeakMap<object, Int32Array>();
/** Per sim: each room's pools with a bead tip at the line and room for more, as its last count step
 *  found them (bodies read it too: one rule). */
const fedBy = new WeakMap<object, Int16Array>();
function fedRooms(eco: Ecology): Int16Array {
  let f = fedBy.get(eco);
  if (!f) { f = new Int16Array(ROOM_COUNT * 2); fedBy.set(eco, f); }
  return f;
}
/** The scent of food per room (FED_SCENT where pools have food and room, one less per link away). */
function scentOf(eco: Ecology): Int16Array {
  return fedRooms(eco).subarray(ROOM_COUNT);
}
const FED_SCENT = 1;        // 1: a hungry raft seeks only a fed room next door (a longer scent drew every raft to the two
                            // fed rooms, where the Lintel waits: births fell 43 -> 11 and releases rose 7 -> 25)

function nodeLine(env: SimEnv, nav: Nav, id: number): number {
  const a = nav.anchor(id, BODY.LINE);
  const r = nav.nodes[id].room;
  if (a < 0 || nav.depthAt(r, a, nav.step) < 0) return NaN;
  nav.anchorPx(id, BODY.LINE, pxBuf);
  const s = env.water.surfaceY(pxBuf[0], pxBuf[1]);
  return s === s && s >= Math.floor(r / MAP_COLS) * H ? s : NaN;
}

function isFloatNode(nav: Nav, id: number): boolean {
  const n = nav.nodes[id];
  if (nav.anchor(id, BODY.LINE) < 0) return false;
  return n.kind === 'water' || n.kind === 'exit' || (n.kind === 'home' && nav.table.home[id] === SPECIES.FLOAT);
}

/** Float bodies on the line of node k's pool (the visible room only has bodies). */
function bodiesOn(env: SimEnv, k: number): number {
  const st = env.store, w = widthBuf[k], lx = xBuf[k], ly = lineBuf[k];
  let n = 0;
  for (let j = 1; j < st.high; j++) {
    if (!st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.FLOAT) continue;
    if (Math.abs(st.x[j] - lx) <= w && Math.abs(st.y[j] - ly) <= 3) n++;
  }
  return n;
}

/** A death's light-fall: a hashed offset inside the node's reach, never all on the anchor (EB8). */
function fallPoint(env: SimEnv, id: number, reach: number, salt: number): void {
  const h = hashU32(id, env.tick, salt);
  pxBuf[0] += ((h & 0xffff) / 65535 * 2 - 1) * reach;
  pxBuf[1] += (((h >>> 16) & 0xff) / 255 * 2 - 1) * 2;
}

/** Per sim: the tide phase (cycle * 4 + phase) in which a raft last landed on each node by being
 *  carried. A carried raft stays where it lands until the tide's next phase (polish: rafts over a
 *  room's capacity shuttled between rooms on every count step). */
const landedBy = new WeakMap<object, Int32Array>();
function landedOf(eco: Ecology, n: number): Int32Array {
  let l = landedBy.get(eco);
  if (!l || l.length !== n) { l = new Int32Array(n).fill(-1); landedBy.set(eco, l); }
  return l;
}
const phaseKey = (env: SimEnv) => env.clock.tide.cycle * 4 + env.clock.tide.phase;

/** Counted Floats on the pool of node `id` in room `rb` (nodes on the same line, the same width,
 *  within that width of it), bodies included when rb is on screen. */
function poolLoad(env: SimEnv, nav: Nav, rb: number, id: number, line: number, w: number): number {
  nav.anchorPx(id, BODY.LINE, pxBuf);
  const x = pxBuf[0], step = nav.step;
  let n = 0;
  for (const m of nav.table.byRoom[rb]) {
    const c = env.eco.counts[m * SPECIES_COUNT + SPECIES.FLOAT];
    if (c <= 0 || nav.poolWidth(m, step) !== w) continue;
    const lm = nodeLine(env, nav, m);
    nav.anchorPx(m, BODY.LINE, pxBuf);
    if (lm === lm && Math.abs(lm - line) <= 2 && Math.abs(pxBuf[0] - x) <= w) n += c;
  }
  if (rb === env.view.room) {
    const st = env.store;
    for (let j = 1; j < st.high; j++) {
      if (!st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.FLOAT) continue;
      if (Math.abs(st.x[j] - x) <= w && Math.abs(st.y[j] - line) <= 3) n++;
    }
  }
  return n;
}

/** The flood lifts the drowned row (CREATURES.md 2.1 "Tide": at high tide the rafts are lifted into
 *  the middle row; polish: the rafts the ebb and the low slack carried down and along the drowned
 *  row ride back up through the same water links). From room `room` (row 2): the node of a pool with
 *  room in the tidal room over a link wet on both sides, nearest that link; -1 none. */
function liftDest(env: SimEnv, nav: Nav, room: number, ids: readonly number[], nk: number): number {
  const step = nav.step;
  let best = -1, bd = Infinity;
  for (let m = 0; m < nk; m++) {
    const e = ids[m], nd = nav.nodes[e], l = nd.link;
    if (nd.kind !== 'exit' || l < 0) continue;
    const rb = nav.nodes[l].room;
    if (Math.floor(rb / MAP_COLS) !== Math.floor(room / MAP_COLS) - 1) continue;      // up a row only
    const a = nav.anchor(e, BODY.LINE), b = nav.anchor(l, BODY.LINE);
    if (a < 0 || b < 0 || nav.depthAt(room, a, step) < 0 || nav.depthAt(rb, b, step) < 0) continue;
    if (env.eco.roomTotal(env, rb, SPECIES.FLOAT) >= env.eco.roomRange(rb, SPECIES.FLOAT)[1]) continue;   // 4.1: 10 at most
    const lx = nav.nodes[l].tx, ly = nav.nodes[l].ty;
    for (const c of nav.table.byRoom[rb]) {
      if (!isFloatNode(nav, c) || nav.nodes[c].kind === 'exit') continue;
      const line = nodeLine(env, nav, c);
      if (line !== line) continue;
      const w = nav.poolWidth(c, step), cap = Math.floor(w / RAFT.POOL_PX);
      if (cap <= 0) continue;
      const d = Math.abs(nav.nodes[c].tx - lx) + Math.abs(nav.nodes[c].ty - ly);
      if (d >= bd || poolLoad(env, nav, rb, c, line, w) >= cap) continue;
      bd = d; best = c;
    }
  }
  return best;
}

/** A drowned room with no lift of its own (r22): the node of a pool with room in a drowned room next
 *  door, over a link wet on both sides, that has a link up to the tidal row; -1 none. */
function hasLift(nav: Nav, room: number): boolean {
  const row = Math.floor(room / MAP_COLS);
  for (const c of nav.table.byRoom[room]) {
    const lc = nav.nodes[c].link;
    if (nav.nodes[c].kind === 'exit' && lc >= 0 && Math.floor(nav.nodes[lc].room / MAP_COLS) === row - 1 && nav.anchor(c, BODY.LINE) >= 0) return true;
  }
  return false;
}
function alongDest(env: SimEnv, nav: Nav, room: number, ids: readonly number[], nk: number): number {
  const step = nav.step, row = Math.floor(room / MAP_COLS);
  if (hasLift(nav, room)) return -1;                 // it waits for its own link to open
  for (let m = 0; m < nk; m++) {
    const e = ids[m], nd = nav.nodes[e], l = nd.link;
    if (nd.kind !== 'exit' || l < 0) continue;
    const rb = nav.nodes[l].room;
    if (rb === room || Math.floor(rb / MAP_COLS) !== row) continue;
    const a = nav.anchor(e, BODY.LINE), b = nav.anchor(l, BODY.LINE);
    if (a < 0 || b < 0 || nav.depthAt(room, a, step) < 0 || nav.depthAt(rb, b, step) < 0) continue;
    if (!hasLift(nav, rb)) continue;
    // the pool nearest the link on that side, with room
    let best = -1, bd = Infinity;
    for (const c of nav.table.byRoom[rb]) {
      if (!isFloatNode(nav, c) || nav.nodes[c].kind === 'exit') continue;
      const line = nodeLine(env, nav, c);
      if (line !== line) continue;
      const w = nav.poolWidth(c, step), cap = Math.floor(w / RAFT.POOL_PX);
      const d = Math.abs(nav.nodes[c].tx - nav.nodes[l].tx) + Math.abs(nav.nodes[c].ty - nav.nodes[l].ty);
      if (cap <= 0 || d >= bd || poolLoad(env, nav, rb, c, line, w) >= cap) continue;
      bd = d; best = c;
    }
    if (best >= 0) return best;
  }
  return -1;
}

/** The far node of a link out of `room` that is wet on both sides and leads to a room with fed
 *  pools (the lowest such node id first); -1 none. */
function seekLink(nav: Nav, room: number, ids: readonly number[], nk: number, scent: Int16Array): number {
  const step = nav.step;
  let best = -1, bs = scent[room];
  for (let m = 0; m < nk; m++) {
    const e = ids[m], nd = nav.nodes[e], l = nd.link;
    if (nd.kind !== 'exit' || l < 0) continue;
    const rb = nav.nodes[l].room;
    if (rb === room || scent[rb] <= bs) continue;
    const a = nav.anchor(e, BODY.LINE), b = nav.anchor(l, BODY.LINE);
    if (a < 0 || b < 0 || nav.depthAt(room, a, step) < 0 || nav.depthAt(rb, b, step) < 0) continue;
    best = l; bs = scent[rb];
  }
  return best;
}

/* ---------- round 3 (R16, EB2): capacity is the world's, watched or not ----------
   The ebb narrows every pool. A pool's rafts leave while the water links are still wet, so that at
   low water no room holds more than its pools' capacity (pool width / 30, R12), and a cut shows
   the census. They ride through links wet now, up to LOW_HOPS rooms away, to a pool that will
   still have room at low water. */
const LOW_STEP = 0;                    // the tide step of low water (TideState.step6)
const LOW_HOPS = 3;
const LCOLS = W / TILE;                // tiles across a room (contracts COLS)
const spanA = new Int16Array(3), spanB = new Int16Array(3);
const hopRoom = new Int16Array(16), hopFrom = new Int16Array(16);

/** The open line through a node's LINE anchor at tide step s: out = [row, x0, x1] in room tiles;
 *  false when dry or with the line above the frame (the rule of eco/nav.ts lineSpan, which
 *  species may not import). */
function lineSpanOf(nav: Nav, node: number, s: number, out: Int16Array): boolean {
  const a = nav.anchor(node, BODY.LINE);
  if (a < 0) return false;
  const r = nav.nodes[node].room;
  if (nav.depthAt(r, a, s) < 0) return false;
  const x = a % LCOLS;
  let y = (a - x) / LCOLS;
  while (y > 0 && nav.depthAt(r, (y - 1) * LCOLS + x, s) >= 0) y--;
  if (y === 0 && nav.depthAt(r, x, s) > TILE) return false;
  let x0 = x, x1 = x;
  while (x0 > 0 && nav.depthAt(r, y * LCOLS + x0 - 1, s) >= 0) x0--;
  while (x1 < LCOLS - 1 && nav.depthAt(r, y * LCOLS + x1 + 1, s) >= 0) x1++;
  out[0] = y; out[1] = x0; out[2] = x1;
  return true;
}

/** Free places at tide step s on the pool node c floats on then: its capacity less the Floats
 *  counted on nodes of the same run (and, on screen, the Float bodies over that run); -1 when c
 *  has no open line at s. */
function poolFree(env: SimEnv, nav: Nav, c: number, s: number): number {
  if (!isFloatNode(nav, c) || nav.nodes[c].kind === 'exit' || !lineSpanOf(nav, c, s, spanA)) return -1;
  const room = nav.nodes[c].room, cap = Math.floor(((spanA[2] - spanA[1] + 1) * TILE) / RAFT.POOL_PX);
  let load = 0;
  for (const m of nav.table.byRoom[room]) {
    const n = env.eco.counts[m * SPECIES_COUNT + SPECIES.FLOAT];
    if (n > 0 && lineSpanOf(nav, m, s, spanB) && spanB[0] === spanA[0] && spanB[1] === spanA[1]) load += n;
  }
  if (room === env.view.room) {
    const st = env.store, ox = (room % MAP_COLS) * W;
    const x0 = ox + spanA[1] * TILE, x1 = ox + (spanA[2] + 1) * TILE;
    for (let j = 1; j < st.high; j++) {
      if (!st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.FLOAT) continue;
      if (st.x[j] >= x0 && st.x[j] < x1 && Math.floor(st.y[j] / H) * MAP_COLS + Math.floor(st.x[j] / W) === room) load++;
    }
  }
  return cap - load;
}

/** Per sim: each room's capacity at its last low water (the least floatCap seen in its last low
 *  slack; the nav's step-0 snapshot is retaken as the flood starts, so it cannot say this), and the
 *  cycle it was seen in. -1: no low slack seen yet (the step-0 snapshot stands in). */
const lowCapBy = new WeakMap<object, Int16Array>();
function lowCapOf(env: SimEnv, nav: Nav, room: number): number {
  let a = lowCapBy.get(env.eco);
  if (!a) { a = new Int16Array(ROOM_COUNT * 2).fill(-1); lowCapBy.set(env.eco, a); }
  const tide = env.clock.tide;
  if (tide.phase === PHASE.LOW_SLACK) {
    const c = nav.floatCap(room, nav.step);
    if (a[room * 2 + 1] !== tide.cycle) { a[room * 2] = c; a[room * 2 + 1] = tide.cycle; }
    else if (c < a[room * 2]) a[room * 2] = c;
  }
  // before the first low slack the step-0 snapshot is the nav's estimate from the world level, which
  // drowns or drains whole pools: no low water is known yet, and the rule waits (the opening stock
  // stands as placed)
  return a[room * 2] >= 0 ? a[room * 2] : Infinity;
}

/** Counted Floats of a room, and its bodies when it is on screen. */
function floatsIn(env: SimEnv, room: number): number {
  return env.eco.roomTotal(env, room, SPECIES.FLOAT);
}

/** A pool with room at low water, in another room reached through links wet on both sides at
 *  step s (breadth first, LOW_HOPS rooms at most); -1 none. */
function lowDest(env: SimEnv, nav: Nav, room: number, s: number, low: boolean): number {
  let n = 1, h = 0;
  hopRoom[0] = room; hopFrom[0] = 0;
  while (h < n) {
    const r = hopRoom[h], depth = hopFrom[h++];
    if (r !== room && floatsIn(env, r) < (low ? Math.min(lowCapOf(env, nav, r), nav.floatCap(r, s)) : nav.floatCap(r, s))) {
      let best = -1, bf = 0;
      for (const c of nav.table.byRoom[r]) {
        if (!isFloatNode(nav, c) || nav.nodes[c].kind === 'exit' || !lineSpanOf(nav, c, s, spanA)) continue;
        const live = nodeLine(env, nav, c);
        if (live !== live) continue;                     // the live line is above the frame there
        const f = low ? poolFree(env, nav, c, LOW_STEP) : 1;
        const fs = poolFree(env, nav, c, s);
        if (fs > 0 && (low ? f > bf : fs > bf)) { bf = low ? f : fs; best = c; }
      }
      if (best >= 0) return best;
    }
    if (depth >= LOW_HOPS) continue;
    for (const e of nav.table.byRoom[r]) {
      const nd = nav.nodes[e], l = nd.link;
      if (nd.kind !== 'exit' || l < 0) continue;
      const rb = nav.nodes[l].room, a = nav.anchor(e, BODY.LINE), b = nav.anchor(l, BODY.LINE);
      if (a < 0 || b < 0 || nav.depthAt(r, a, s) < 0 || nav.depthAt(rb, b, s) < 0) continue;
      let seen = false;
      for (let q = 0; q < n; q++) if (hopRoom[q] === rb) seen = true;
      if (seen || n >= hopRoom.length) continue;
      hopRoom[n] = rb; hopFrom[n] = depth + 1; n++;
    }
  }
  return -1;
}

function abstractCount(room: number, env: SimEnv, dt: number): void {
  const eco = env.eco, nav = env.nav, sp = SPECIES.FLOAT, step = nav.step;
  const ids = nav.table.byRoom[room];
  if (!ids.length) return;
  let spawned = spawnedBy.get(eco);
  if (!spawned || spawned.length !== nav.nodes.length) { spawned = new Int32Array(nav.nodes.length).fill(-1); spawnedBy.set(eco, spawned); }
  const rng = env.rng.world, tide = env.clock.tide;
  const over = eco.total(env, sp) > eco.clampMax(sp);
  const visible = room === env.view.room;
  const ox = (room % MAP_COLS) * W, oy = Math.floor(room / MAP_COLS) * H;
  const sites = eco.sites(room);
  const nk = ids.length < NODE_MAX ? ids.length : NODE_MAX;
  // the line at each node, its pool, and the tips each reaches within a raft's reach
  for (let k = 0; k < nk; k++) {
    const id = ids[k];
    lineBuf[k] = isFloatNode(nav, id) ? nodeLine(env, nav, id) : NaN;
    foodN[k] = 0; poolOf[k] = -1; widthBuf[k] = 0;
    if (lineBuf[k] !== lineBuf[k]) continue;
    nav.anchorPx(id, BODY.LINE, pxBuf);
    const nx = pxBuf[0];
    xBuf[k] = nx;
    widthBuf[k] = nav.poolWidth(id, step);
    // one pool: the same line, the same width, within the width of each other
    for (let m = 0; m < k && poolOf[k] < 0; m++) {
      if (poolOf[m] !== m) continue;
      if (Math.abs(lineBuf[m] - lineBuf[k]) <= 2 && widthBuf[m] === widthBuf[k] && Math.abs(xBuf[m] - nx) <= widthBuf[k]) poolOf[k] = m;
    }
    if (poolOf[k] < 0) poolOf[k] = k;
    for (let q = 0; q < sites.length; q++) {
      const s = sites[q];
      if (s.kind !== 'string' || foodN[k] >= 8) continue;
      const b = eco.biomass[room * MAX_SITES + s.index];
      if (b < FLOAT.MOVE_B) continue;
      const ax = ox + s.tx * TILE + 2, ay = oy + s.ty * TILE;
      if (Math.abs(ax - nx) > RAFT.REACH / 2) continue;
      const line = env.water.surfaceY(ax, ay);
      if (line !== line || Math.abs(line - lineBuf[k]) > 10) continue;
      const len = Math.max(4, eco.stringLength(room, s.index) * (0.2 + 0.8 * b));
      if (Math.abs(line - ay) > len) continue;
      foodList[k * 8 + foodN[k]++] = s.index;
    }
  }
  // each pool's occupancy (counts, and bodies in the room on screen) and whether a tip reaches it
  for (let k = 0; k < nk; k++) { occBuf[k] = 0; poolFood[k] = 0; resBuf[k] = 0; }
  for (let k = 0; k < nk; k++) {
    const p = poolOf[k];
    if (p < 0) continue;
    if (p === k && visible) occBuf[k] += bodiesOn(env, k);
    const ck = ids[k] * SPECIES_COUNT + sp;
    occBuf[p] += eco.counts[ck];
    resBuf[p] += eco.counts[ck] * eco.reserves[ck];
    if (foodN[k] > 0) poolFood[p] = 1;
  }
  // the room's fed pools with room in them, for hungry rafts next door: counted per pool, not per
  // node (E1: per node, a full pool still called r11 fed, and r11 and r12 traded Floats every 8 ticks)
  const fed = fedRooms(eco);
  let nFed = 0;
  for (let k = 0; k < nk; k++) {
    if (poolOf[k] !== k || !poolFood[k]) continue;
    // a pool with room feeds one more; a full one only while its raft is well fed (one of them will
    // ride on and the newcomer takes its place: a slow rotation, not a trade every count step)
    const cap = nav.poolCap(ids[k], step);
    if (occBuf[k] + 1 <= cap || (occBuf[k] <= cap && resBuf[k] > FLOAT.ROTATE_R * occBuf[k])) nFed++;
  }
  fed[room] = nFed;
  // the scent of food through the map's links: FED_SCENT in a fed room, one less per room away
  // (relaxed a little at every count step, so it follows the tide)
  const scent = scentOf(eco);
  let up = 0;
  for (let m = 0; m < nk; m++) {
    const nd = nav.nodes[ids[m]], l = nd.link;
    if (nd.kind !== 'exit' || l < 0) continue;
    const rb = nav.nodes[l].room;
    if (rb !== room && scent[rb] > up) up = scent[rb];
  }
  scent[room] = nFed > 0 ? FED_SCENT : up > 0 ? up - 1 : 0;
  // ---- R12, R13: a pool holds poolCap; the surplus rides the tide (nav.carry) ----
  // A raft carried in this phase of the tide stays where it landed until the next phase (polish:
  // without it the surplus of a full room shuttled between two rooms on every count step).
  const landed = landedOf(eco, nav.nodes.length), key = phaseKey(env);
  for (let k = 0; k < nk; k++) {
    if (poolOf[k] !== k) continue;
    const cap = nav.poolCap(ids[k], step);
    let surplus = Math.floor(occBuf[k] - cap);
    // the best fed leave first (a full raft rotates: the hungry that came for its food stay, the fed
    // ride on), one node at a time, each node once
    let fresh = false;
    for (let m = k; m < nk; m++) if (poolOf[m] === k) { tried[m] = 0; if (landed[ids[m]] === key) fresh = true; }
    // a pool the tide filled in this phase keeps what it holds until the next (no trade of residents
    // for newcomers on every count step)
    while (surplus > 0 && !fresh) {
      let m = -1, br = -1;
      for (let q = k; q < nk; q++) {
        if (poolOf[q] !== k || tried[q]) continue;
        const cq = ids[q] * SPECIES_COUNT + sp;
        if (eco.counts[cq] >= 1 && eco.reserves[cq] > br) { br = eco.reserves[cq]; m = q; }
      }
      if (m < 0) break;
      tried[m] = 1;
      const id = ids[m], c = eco.counts[id * SPECIES_COUNT + sp];
      const dest = nav.carry(id, step);
      if (dest < 0) continue;
      const rb = nav.nodes[dest].room;
      // never into the pool of a room on screen that its bodies already fill
      if (rb === env.view.room && rb !== room && nav.poolCap(dest, step) <= eco.counts[dest * SPECIES_COUNT + sp] + 1) continue;
      // R16: on the ebb never into a room that low water will leave over its capacity (it would only
      // send them back: r01 and r02 traded 900 Floats in 20 tides)
      if (rb !== room && (tide.phase === PHASE.EBB || tide.phase === PHASE.LOW_SLACK) && floatsIn(env, rb) + 1 > lowCapOf(env, nav, rb)) continue;
      const kk = Math.min(Math.floor(c), surplus);
      eco.moveCount(id, dest, sp, kk);
      landed[dest] = key;
      surplus -= kk;
      occBuf[k] -= kk;
      if (rb === room) for (let q = 0; q < nk; q++) if (ids[q] === dest && poolOf[q] >= 0) occBuf[poolOf[q]] += kk;
      if (rb !== room) for (let q = 0; q < kk; q++) eco.log.push(env.tick, `migrate float ${env.world.def.rooms[room]?.id} -> ${env.world.def.rooms[rb]?.id} (the tide)`);
    }
  }
  // ---- R16 (EB2): a room over its capacity sends the surplus on through links wet now (the best
  // fed first, from the fullest pool). On the ebb and at low slack the capacity is the room's at
  // low water, so the rafts leave while the links are still wet and the low slack finds every room
  // within its pools' capacity; on the flood and at high slack it is the present step's (a rising
  // line narrows r11's pool under the soffit). Either way a cut shows all the room counts ----
  {
    const low = (tide.phase === PHASE.EBB || tide.phase === PHASE.LOW_SLACK) && lowCapOf(env, nav, room) < Infinity;
    let surplus = Math.floor(floatsIn(env, room) - (low ? lowCapOf(env, nav, room) : nav.floatCap(room, step)));
    for (let guard = 0; surplus > 0 && guard < 8; guard++) {
      let m = -1, bo = -Infinity;
      for (let q = 0; q < nk; q++) {
        const cq = ids[q] * SPECIES_COUNT + sp;
        if (eco.counts[cq] < 1) continue;
        // the node whose pool at low water is fullest; ties to the best fed
        const f = poolFree(env, nav, ids[q], low ? LOW_STEP : step);
        const o = (f < 0 ? 100 : -f) * 2 + eco.reserves[cq];
        if (o > bo) { bo = o; m = q; }
      }
      if (m < 0) break;
      const dest = lowDest(env, nav, room, step, low);
      if (dest < 0) break;
      const id = ids[m];
      eco.moveCount(id, dest, sp, 1);
      landed[dest] = key;
      surplus--;
      eco.log.push(env.tick, `migrate float ${env.world.def.rooms[room]?.id} -> ${env.world.def.rooms[nav.nodes[dest].room]?.id} (the tide)`);
    }
  }
  // ---- the flood lifts the drowned row (polish): from the flood to the end of high slack the
  // rafts of a drowned room ride up through a water link wet on both sides into the tidal room over
  // it, while its pools have room; a drowned room with no such link sends them along the row to one
  // that has. On the ebb the shrinking tidal pools carry them down again (the surplus rule above):
  // the same links both ways, so the drowned row is not a sink. ----
  if (Math.floor(room / MAP_COLS) === 2 && (tide.phase === PHASE.FLOOD || tide.phase === PHASE.HIGH_SLACK)) {
    let up = liftDest(env, nav, room, ids, nk);
    const along = up < 0 && tide.phase === PHASE.FLOOD ? alongDest(env, nav, room, ids, nk) : -1;
    for (let k = 0; k < nk && (up >= 0 || along >= 0); k++) {
      const id = ids[k], ci = id * SPECIES_COUNT + sp;
      const n = eco.counts[ci];
      if (n < 1 || !chance(rng, Math.min(1, (dt * n) / FLOAT.LIFT_S))) continue;
      const dest = up >= 0 ? up : along;
      eco.moveCount(id, dest, sp, 1);
      landed[dest] = key;
      eco.log.push(env.tick, `migrate float ${env.world.def.rooms[room]?.id} -> ${env.world.def.rooms[nav.nodes[dest].room]?.id} (the tide)`);
      if (up >= 0) up = liftDest(env, nav, room, ids, nk);
    }
  }
  for (let k = 0; k < nk; k++) {
    const id = ids[k], ci = id * SPECIES_COUNT + sp;
    let n = eco.counts[ci];
    if (n <= 0) continue;
    let R = eco.reserves[ci] - dt / FLOAT.HUNGER_S;
    const surface = lineBuf[k];
    nav.anchorPx(id, BODY.LINE, pxBuf);
    const hx = pxBuf[0], hy = pxBuf[1];
    let dest = -1;
    if (surface !== surface) {
      // its water drained, or the line is above the frame: the tide takes it where there is room
      // (with carry -1 they stay under round 1's stranded rule, as a body does: E1, interfaces 3)
      dest = nav.carry(id, step);
      // EB7: only onto a line the water shows now (the step's snapshot and the live water disagree
      // for part of a step: r32's nodes 330 and 331 traded their raft 1,300 times a tide)
      if (dest >= 0) { const dl = nodeLine(env, nav, dest); if (dl !== dl) dest = -1; }
      const a = nav.anchor(id, BODY.LINE);
      const drained = a < 0 || nav.depthAt(room, a, step) < 0;
      if (dest < 0 && !drained) {
        // its line is above the frame and no pool has room: it is buoyant, so it rises to the
        // nearest node on open line in the room, else through an exit (a drained pool's raft stays
        // where it is, stranded: CREATURES.md 2.1 "with nowhere to go they stay, stranded")
        let bd = Infinity;
        for (let m = 0; m < nk; m++) {
          if (lineBuf[m] !== lineBuf[m]) continue;
          nav.anchorPx(ids[m], BODY.LINE, pxBuf);
          const d = Math.abs(pxBuf[0] - hx) + Math.abs(pxBuf[1] - hy);
          if (d < bd) { bd = d; dest = ids[m]; }
        }
        for (let m = 0; m < nk && dest < 0; m++) {
          const l = nav.nodes[ids[m]].link;
          if (l < 0 || nav.nodes[ids[m]].kind !== 'exit') continue;
          const a = nav.anchor(ids[m], BODY.LINE);
          if (a < 0 || nav.depthAt(room, a, step) < 0) continue;
          const nl = nodeLine(env, nav, l);
          if (nl === nl) dest = l;
        }
      }
      if (dest >= 0) {
        eco.reserves[ci] = clamp01(R);
        eco.moveCount(id, dest, sp, n);
        landed[dest] = key;
        const rb = nav.nodes[dest].room;
        if (rb !== room) for (let q = 0; q < n; q++) eco.log.push(env.tick, `migrate float ${env.world.def.rooms[room]?.id} -> ${env.world.def.rooms[rb]?.id} (the tide)`);
        continue;
      }
      // stranded with nowhere to go: sunk, not feeding
    } else {
      const nf = foodN[k];
      // the share of its time a raft grazes: what keeps the reserve up; over the clamp, half stop
      const g = over && (k & 1) === 0 ? 0 : clamp01((1 - R) / FLOAT.FULL);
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
        const fall = eco.fallFood(room, hx, surface, RAFT.REACH / 2);
        if (fall > 0) R += g * (BITE.BEAD / BITE.BEAD_S) * fall * dt;
        // drift toward a node of the same pool that has food
        let bd = Infinity;
        for (let m = 0; m < nk; m++) {
          if (foodN[m] <= 0 || ids[m] === id || poolOf[m] !== poolOf[k]) continue;
          const d = Math.abs(xBuf[m] - hx) + eco.counts[ids[m] * SPECIES_COUNT + sp] * 4;
          if (d < bd) { bd = d; dest = ids[m]; }
        }
        if (dest >= 0 && chance(rng, Math.min(1, (dt * n * 5) / Math.max(5, bd)))) {
          eco.reserves[ci] = clamp01(R);
          eco.moveCount(id, dest, sp, 1);
          n = eco.counts[ci];
          if (n <= 0) continue;
          R = eco.reserves[ci];
        } else if (dest < 0 && R < FLOAT.SEEK_R) {
          // a hungry raft with no tip on its line rides the water through a wet link toward a room
          // whose pools have food and room (EB2: carried by the tide, watched or not)
          const out = seekLink(nav, room, ids, nk, scent);
          if (out >= 0 && chance(rng, Math.min(1, (dt * n) / FLOAT.SEEK_S))) {
            eco.reserves[ci] = clamp01(R);
            eco.moveCount(id, out, sp, 1);
            const rb = nav.nodes[out].room;
            eco.log.push(env.tick, `migrate float ${env.world.def.rooms[room]?.id} -> ${env.world.def.rooms[rb]?.id} (to food)`);
            n = eco.counts[ci];
            if (n <= 0) continue;
            R = eco.reserves[ci];
          }
        }
      }
      // spawn at high slack (R13): in a raft (eco.raftAt), over 0.8, once per raft per cycle
      if (tide.phase === PHASE.HIGH_SLACK && R > 0.8 && spawned[id] !== tide.cycle && !eco.noBreed(sp)
        && eco.raftAt(env, hx, surface) >= RAFT.MIN) {
        for (let m = 0; m < nk; m++) {
          if (lineBuf[m] !== lineBuf[m] || Math.abs(lineBuf[m] - surface) > 10) continue;
          if (Math.abs(xBuf[m] - hx) <= RAFT.REACH) spawned[ids[m]] = tide.cycle;
        }
        spawned[id] = tide.cycle;
        const cap = Math.min(eco.roomRange(room, sp)[1], nav.floatCap(room, step));
        const k2 = Math.min(1 + (chance(rng, FLOAT.TWINS) ? 1 : 0), cap - eco.roomTotal(env, room, sp), eco.clampMax(sp) - eco.total(env, sp));
        if (k2 > 0) {
          eco.counts[ci] = n + k2;
          R = (R * n + 0.3 * k2) / (n + k2);
          n += k2;
          eco.log.push(env.tick, `spawn ${k2} float seedling${k2 > 1 ? 's' : ''} in ${env.world.def.rooms[room]?.id} node ${id}`);
        }
      }
    }
    if (R <= 0) {
      R = 0;
      eco.reserves[ci] = 0;
      if (chance(rng, Math.min(1, (dt * n) / FLOAT.STARVE_S))) {
        nav.anchorPx(id, BODY.LINE, pxBuf);
        fallPoint(env, id, widthBuf[k] > 0 ? Math.min(20, widthBuf[k] / 2) : 6, 0xf10a7);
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
