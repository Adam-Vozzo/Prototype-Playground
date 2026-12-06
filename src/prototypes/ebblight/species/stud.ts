// Stud: the small wall-crawling grazer of the back plane (CREATURES.md 2.2, 4.2, 4.3; RULINGS R2,
// R5d, R6). Owner: species (assignment 13). Node-safe, erasable syntax, no allocation per tick.
//
// Where it lives (R2). The back plane, never the play plane: a Stud stands on any tile the nav's
// CRAWLER class allows (open to a small body, brick or iron behind it, 4-connected; a den's bore
// passes it, R5d) and moves in whole-pixel hops, 1 px every 0.33 s. Under water it clamps shut
// where it is and stays shut until the line has passed. It is drawn on the wall, behind the
// player and every other animal (drawOrder 0, the lowest).
//
// Sim body: one chunk r 2 at (x, y), the boss's centre, always on a whole pixel. Behaviours
// (store.behaviour): 0 graze, 1 creep to food, 2 light-creep, 3 clamp, 4 shelter (asleep),
// 5 climb out (the knock, R6), 6 sit (fed), 7 fallen (a failed pry). Needs: hunger = 1 - reserve,
// emptied in 360 s; fear (half-life 1.5 s); rest (sleeps about once in ten minutes).
//
// What a bite restores (CREATURES.md 4.3, R6): grazing a site draws 0.002 b/s from it and gives
// back 0.015 x b of hunger per second of grazing (first value 0.010); a light-fall feeds at its own b.
// The soak (three seeds, 20 tides) set these; CREATURES.md 4.3 should carry them (contract request).
//
// The three alive details (2.2): (1) a slot blinks shut when something passes in front of a
// light within 14 px, so a wave of slots closes along a wall ahead of a walking animal; (2)
// every hop narrows the slot for 2 ticks; (3) two Studs meeting at the edge of one disc both
// clamp, then turn away.
//
// Round 2 (R12, AD6): a slot is open only while its Stud grazes, and at most STUD.OPEN_MAX are
// open in view at once (a hungry Stud waits, shut, for a turn); a resting Stud is shut, one more
// bolt. No Stud stands 4-adjacent to another: its disc, its climb goal and the place it sits are
// two tiles (10 px) or more from every other Stud, and one that finds itself closer makes room.
// Life at rest (CM3, R14, MOTION 3.3): while grazing, the bite (slot to NARROW for 3 ticks every
// 120 to 240, seeded) drops a 1 px crumb 3 px over 6 ticks; a hop (personal period 18 to 22
// ticks) jolts the leading rim pixel for 2 ticks, and a hop on the same tick as a neighbour's within
// 40 px puts the next one a tick later (the untwin); a clamp from an open slot runs its keys (flare
// WIDE t0-2, NARROW t3, SHUT t4, a 1 px K0 slit t5-6 as its overshoot, flush t7); an unclamp to an
// open slot peeks NARROW for 12 ticks first. No light ever slides inside the slot (R14: a pupil).
// Senses (EB7, R13): shade (a body passing in front of a light within 14 px, or the light at its
// pixel dropping) and vibration (every sound since its last sense, kit/senses listen); what the
// species table says it fears reaches it only through those, never as a bare distance.
//
// Off-screen (counted, abstractCount): a count and a mean reserve per node, with the same bite
// values, the knock's climb above the crust, the wet band, light-fall lures, budding, the
// over-the-clamp rule (the oldest stop eating) and starvation.
import {
  BODY, COLS, DT, DYN, H, MAP_COLS, MAX_SITES, MAX_SMALL_LAMPS, P, PHASE, ROOM_COUNT, ROWS, SENSE_EVERY, SPECIES,
  SPECIES_COUNT, TILE, TRACK, W, WHO,
  type DrawEnv, type Ecology, type Nav, type SimEnv, type SpeciesDef,
} from '../contracts';
import { hashU32, rnd } from '../core/rng';
import { decay, logistic, pick, urgency2 } from '../kit/brain';
import { nextAt, personal } from '../kit/motion';
import { listen, makeEar, type Ear } from '../kit/senses';

/** The Stud's numbers (CREATURES.md 2.2, 4.2, 4.3). */
export const BITE = {
  RESTORE: 0.015,      // hunger per second of grazing, times the site's b (4.3: first value 0.010, raised by
                       // assignment 13 from the soak: tidal-room Studs lose the knock-to-ebb window)
  GRAZE: 0.002,        // b per second a grazing Stud draws (1.3)
} as const;
export const STUD = {
  HUNGER_S: 360, STARVE_S: 120, HOP_TICKS: 20, CLAMP_MIN: 2, CLAMP_MAX: 10, FEAR_HALF_TICKS: 90,
  DISC_S: 40, DISC_R0: 6, DISC_R1: 9, FOOD_PX: 60, LURE_PX: 80, LIGHT_PX: 30, VIB_PX: 20, SHADE_PX: 14,
  MOVE_B: 0.2, START_HUNGER: 0.35, STOP_HUNGER: 0.1, REST_S: 600, SLEEP_S: 90, BUD_S: 120, BUD_GROW_S: 270,
  SEAM_REACH: 14, RIVET_REACH: 16, CLAMP_DRAIN: 0.5,
  OPEN_MAX: 4,         // R12: open slots in view at once
  APART: 2 * TILE,     // R12: px (Chebyshev) between any two Studs: never 4-adjacent
  EYES_PX: 20,         // two open slots on one row never closer than this (no pair of eyes)
  NODE_MAX: 2,         // EB4: Studs a climb sends to one node
  BITE0: 120, BITE1: 240,   // ticks between bites while grazing (MOTION 3.3)
  TWIN_PX: 40,         // R14 11: neighbours this close never hop on the same tick twice running
  PEEK: 12,            // MOTION 3.3: ticks an unclamping slot holds NARROW before it opens
  BUD_K: 0.88,         // budding stops at this share of the map's ceiling (EB4)
  STUCK_S: 12,         // s: a creep or climb with no headway this long gives its goal up
} as const;

const B = { GRAZE: 0, CREEP: 1, LIGHT: 2, CLAMP: 3, SHELTER: 4, CLIMB: 5, SIT: 6, FALLEN: 7 } as const;
const NB = 8;
const SENSE_DT = SENSE_EVERY * DT;
const HOLD = 30;                                  // ticks: the minimum hold, 0.5 s

interface StudSim {
  goal: number;            // nav node it is creeping toward, or -1
  gx: number; gy: number;  // the exact point it wants (a disc centre, a lure), world px
  hop: number;             // ticks to the next hop
  site: number;            // site index of the disc it grazes, or -1
  discT: number;           // seconds into the present disc
  discR: number;
  clampT: number;          // seconds left clamped
  l1: number; l2: number;  // light at its pixel one and two senses ago
  pryT: number;            // seconds since it heard a pry on itself, -1 none
  fallV: number; rightT: number;
  meetT: number;           // a standoff's cooldown, seconds
  awayX: number; awayY: number;   // turn away from here after a standoff
  awayT: number;
  starve: number;
  wet: boolean;
  wade: boolean;           // creeping out of water the tide never uncovers (strandedWet)
  hopped: number;         // ticks since the last hop (the slot narrows for 2)
  hopTick: number;         // the sim tick of its last hop (the untwin test), -1 none
  sideStep: number;        // hop counter: the diagonal pair of feet in side view
  side: boolean;           // walking along a floor: side pose
  hopPeriod: number;       // ticks: its own hop period, 18 to 22 (MOTION 3.3)
  hopDx: number; hopDy: number;   // the last hop's direction (the rim jolt's side)
  ear: Ear;
  felt: number;            // what it felt this sense, for the trace: a creature, -1
  // a creep that makes no headway for STUCK_S gives its goal up (no Stud starves on one pixel)
  bestD: number; bestT: number; bestGx: number; bestGy: number;
  hush: boolean;           // the knock to the ebb, above the crust: it sits it out shut, at the clamp's drain
  climbNone: number;       // the tide cycle in which the knock found no dry node above the crust it could reach
  scores: Float32Array;
}

interface StudRig {
  slot: number; slotV: number;
  biteAt: number;          // sim tick of the next bite while grazing
  biteT: number;           // sim tick the last bite started, -1e9 none
  wasOpen: boolean;        // the slot was open on the last tick (a clamp from it runs the clamp's keys)
  clampK: number;          // ticks into a clamp's keys (MOTION 3.3: flare t0-2, NARROW t3, SHUT t4, slit t5-6), -1 none
  wasClamp: boolean; peekT: number;   // an unclamp to an open slot peeks NARROW for STUD.PEEK ticks first
}

const roomOf = (wx: number, wy: number): number => {
  const c = Math.floor(wx / W), r = Math.floor(wy / H);
  return c < 0 || r < 0 || c >= MAP_COLS || r >= 3 ? -1 : r * MAP_COLS + c;
};
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** From the priming knock to the turn to ebb (RULINGS R6), stateless: the knock leads the flood
 *  by lowSlack - knockAt seconds, and the low slack's length this cycle is t / u. */
export function alarmOf(env: SimEnv): boolean {
  const t = env.clock.tide;
  if (t.phase === PHASE.FLOOD || t.phase === PHASE.HIGH_SLACK) return true;
  if (t.phase !== PHASE.LOW_SLACK || t.pinned || !(t.u > 0)) return false;
  const p = env.world.def.tide, lead = p.lowSlack - p.knockAt;
  const left = t.t / t.u - t.t;
  return left <= lead + 1e-6;
}

const simOf = (env: SimEnv, i: number): StudSim | null => (env.store.sim[i] as StudSim | null) ?? null;

/** The tile the nav calls back plane for a Stud, and dry (a wet tile is legal but not passable,
 *  except to a Stud wading out at low slack, `wade`). */
function passable(env: SimEnv, wx: number, wy: number, wade = false): boolean {
  if (!env.nav.legal(wx, wy, BODY.CRAWLER)) return false;
  return wade || !(env.water.depth(wx, wy) >= 0);
}

/** Low slack before the knock: the line will go no lower, so a Stud still under water has been
 *  left in water the tide never uncovers (a sump, a released Stud on a drowned bed). It stops
 *  waiting for the line, and creeps out along the wall, shut, to the nearest dry back plane. */
function strandedWet(env: SimEnv): boolean {
  return env.clock.tide.phase === PHASE.LOW_SLACK && !alarmOf(env);
}

const pxBuf = new Float32Array(2);

/** Is (px, py) two tiles or more (Chebyshev) from every other real Stud and from every other Stud's
 *  goal point, and, for an open slot, EYES_PX from every open slot on its row? (R12) */
function roomFor(env: SimEnv, i: number, px: number, py: number, open: boolean): boolean {
  const st = env.store;
  for (let j = 1; j < st.high; j++) {
    if (j === i || !st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.STUD) continue;
    const dx = Math.abs(st.x[j] - px), dy = Math.abs(st.y[j] - py);
    if (dx < STUD.APART && dy < STUD.APART) return false;
    const sj = st.sim[j] as StudSim | null;
    if (sj && (sj.goal >= 0 || sj.site >= 0) && Math.abs(sj.gx - px) < STUD.APART && Math.abs(sj.gy - py) < STUD.APART) return false;
    if (open && st.behaviour[j] === B.GRAZE && dy <= 3 && dx < STUD.EYES_PX) return false;
  }
  return true;
}

/** Real Studs in view with an open slot (grazing and dry), other than i. */
function openCount(env: SimEnv, i: number): number {
  const st = env.store;
  let n = 0;
  for (let j = 1; j < st.high; j++) {
    if (j === i || !st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.STUD || st.behaviour[j] !== B.GRAZE) continue;
    const sj = st.sim[j] as StudSim | null;
    if (sj && !sj.wet) n++;
  }
  return n;
}

// a ring of offsets, nearest first: where a crowded Stud looks for room (px)
const ROOM_RING = [10, 0, -10, 0, 0, 10, 0, -10, 10, 10, -10, 10, 10, -10, -10, -10, 15, 0, -15, 0, 0, 15, 0, -15, 15, 5, -15, 5, 15, -5, -15, -5, 20, 0, -20, 0, 0, 20, 0, -20];

/** A free point near (x, y) two tiles from every other Stud, written to pxBuf; false for none. */
function freeNear(env: SimEnv, i: number, x: number, y: number): boolean {
  for (let k = 0; k < ROOM_RING.length; k += 2) {
    const px = x + ROOM_RING[k], py = y + ROOM_RING[k + 1];
    if (!passable(env, px, py)) continue;
    if (!roomFor(env, i, px, py, false)) continue;
    pxBuf[0] = px; pxBuf[1] = py;
    return true;
  }
  return false;
}

/** Site index -> its nav node, for one room. */
function siteNode(nav: Nav, room: number, site: number): number {
  const ids = nav.table.byRoom[room];
  for (let k = 0; k < ids.length; k++) if (nav.table.site[ids[k]] === site) return ids[k];
  return -1;
}

/** Steps along the back plane from (wx, wy) to a node (nav field), or -1. */
function stepsTo(env: SimEnv, room: number, node: number, wx: number, wy: number): number {
  if (node < 0) return -1;
  const f = env.nav.field(room, BODY.CRAWLER, node);
  const tx = Math.floor(wx / TILE) - (room % MAP_COLS) * COLS, ty = Math.floor(wy / TILE) - Math.floor(room / MAP_COLS) * ROWS;
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return -1;
  return f[ty * COLS + tx];
}

const NX = [1, -1, 0, 0], NY = [0, 0, 1, -1];

/** A hop from (x, y) to (nx, ny) would bring i closer to a moving Stud already within two tiles. */
function closing(env: SimEnv, i: number, x: number, y: number, nx: number, ny: number): boolean {
  const st = env.store;
  for (let j = 1; j < st.high; j++) {
    if (j === i || !st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.STUD) continue;
    const b = st.behaviour[j], sj = st.sim[j] as StudSim | null;
    // only one that is really on the move (hopped in the last second): a stalled one never holds
    // the file up (two climbers waiting on each other would wait for ever)
    if ((b !== B.CREEP && b !== B.CLIMB && b !== B.LIGHT) || !sj || sj.hopped > 60) continue;
    const ax = Math.abs(st.x[j] - nx), ay = Math.abs(st.y[j] - ny);
    if (ax >= STUD.APART || ay >= STUD.APART) continue;
    if (ax + ay < Math.abs(st.x[j] - x) + Math.abs(st.y[j] - y)) return true;
  }
  return false;
}

/** Another real Stud within R14's 40 px hopped on this very tick (earlier in the store's order)
 *  and hops next in `next` ticks, as this one would. */
function hoppedWith(env: SimEnv, i: number, x: number, y: number, next: number): boolean {
  const st = env.store;
  for (let j = 1; j < st.high; j++) {
    if (j === i || !st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.STUD) continue;
    const sj = st.sim[j] as StudSim | null;
    if (!sj || sj.hopTick !== env.tick || sj.hop !== next) continue;
    const dx = st.x[j] - x, dy = st.y[j] - y;
    if (dx * dx + dy * dy <= STUD.TWIN_PX * STUD.TWIN_PX) return true;
  }
  return false;
}

/** One hop: 1 px toward the goal point, following the nav field when the goal is a node. */
function hopToward(env: SimEnv, i: number, s: StudSim): boolean {
  const st = env.store;
  const x = st.x[i], y = st.y[i];
  let tx = s.gx, ty = s.gy;
  const room = roomOf(x, y);
  if (s.goal >= 0 && room >= 0 && env.nav.nodes[s.goal]?.room === room) {
    const f = env.nav.field(room, BODY.CRAWLER, s.goal);
    const ox = (room % MAP_COLS) * COLS, oy = Math.floor(room / MAP_COLS) * ROWS;
    const cx = Math.floor(x / TILE) - ox, cy = Math.floor(y / TILE) - oy;
    const here = cx >= 0 && cy >= 0 && cx < COLS && cy < ROWS ? f[cy * COLS + cx] : -1;
    // the field leads to the node's tile, not to the disc point: once it is no farther from the node
    // than the point is, it goes straight for the point (else it hops to and fro between the node's
    // tile and the next, as stud #4 did at 189,114 in r00 until it starved)
    const gcx = Math.floor(tx / TILE) - ox, gcy = Math.floor(ty / TILE) - oy;
    const there = gcx >= 0 && gcy >= 0 && gcx < COLS && gcy < ROWS ? f[gcy * COLS + gcx] : -1;
    if (here > 0 && !(there >= 0 && here <= there)) {
      // the neighbouring tile one step nearer, in a fixed order
      for (let k = 0; k < 4; k++) {
        const ax = cx + NX[k], ay = cy + NY[k];
        if (ax < 0 || ay < 0 || ax >= COLS || ay >= ROWS) continue;
        if (f[ay * COLS + ax] === here - 1) { tx = (ox + ax) * TILE + 2; ty = (oy + ay) * TILE + 2; break; }
      }
    }
  }
  const dx = tx - x, dy = ty - y;
  if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return false;
  // the larger axis first; the other if that pixel is not back plane
  const sx = dx > 0.5 ? 1 : dx < -0.5 ? -1 : 0, sy = dy > 0.5 ? 1 : dy < -0.5 ? -1 : 0;
  const first = Math.abs(dx) >= Math.abs(dy);
  for (let k = 0; k < 2; k++) {
    const useX = (k === 0) === first;
    const mx = useX ? sx : 0, my = useX ? 0 : sy;
    if (mx === 0 && my === 0) continue;
    if (!passable(env, x + mx, y + my, s.wade)) continue;
    // R12: never closes on a moving Stud within two tiles (a file of climbers keeps its spacing;
    // the one behind waits its turn)
    if (closing(env, i, x, y, x + mx, y + my)) return false;
    st.x[i] = x + mx; st.y[i] = y + my;
    st.vx[i] = mx * 3; st.vy[i] = my * 3;
    if (mx !== 0) st.facing[i] = mx > 0 ? 1 : -1;
    s.hopped = 0; s.hopTick = env.tick; s.sideStep++; s.hopDx = mx; s.hopDy = my;
    return true;
  }
  return false;
}

/** A disc centre on the site's colony: within reach of the anchor, on dry back plane, with room
 *  round it (R12); false when the colony has no such point now. */
function pickDisc(env: SimEnv, i: number, s: StudSim, room: number, site: number): boolean {
  const st = env.store;
  const def = env.eco.sites(room)[site];
  const ox = (room % MAP_COLS) * W, oy = Math.floor(room / MAP_COLS) * H;
  const ax = ox + def.tx * TILE + 2, ay = oy + def.ty * TILE + 2;
  const reach = (def.kind === 'rivet' ? STUD.RIVET_REACH : STUD.SEAM_REACH) - 3;
  let bx = ax, by = ay, bd = Infinity;
  for (let k = 0; k < 10; k++) {
    const a = rnd(st.rng, i) * Math.PI * 2, r = rnd(st.rng, i) * reach;
    const px = Math.round(ax + Math.cos(a) * r), py = Math.round(ay + Math.sin(a) * r);
    if (!passable(env, px, py)) continue;
    // R12: two tiles from every other Stud, and no pair of open slots on one row
    if (!roomFor(env, i, px, py, true)) continue;
    // the disc's edge: near where it stands now
    const d = Math.abs(px - st.x[i]) + Math.abs(py - st.y[i]);
    if (d < bd) { bd = d; bx = px; by = py; }
  }
  if (bd === Infinity) return false;
  s.site = site; s.gx = bx; s.gy = by; s.discT = 0;
  s.discR = STUD.DISC_R0 + Math.floor(rnd(st.rng, i) * (STUD.DISC_R1 - STUD.DISC_R0 + 1));
  return true;
}

/** The best site to graze, scored b over the Studs on it, + 0.25 for the wet band, - distance. */
function bestSite(env: SimEnv, eco: Ecology, nav: Nav, i: number, room: number, below: number, out: Float32Array): number {
  const st = env.store, sites = eco.sites(room);
  let best = -1, bs = -Infinity;
  for (let k = 0; k < sites.length; k++) {
    const sd = sites[k];
    if (sd.kind === 'string') continue;               // Studs graze seams and rivets; Floats take the tips
    const b = eco.biomass[room * MAX_SITES + sd.index];
    if (b < STUD.MOVE_B || eco.siteWet(room, sd.index)) continue;
    if (below >= 0 && sd.ty >= below) continue;      // the knock: nothing below the crust
    const node = siteNode(nav, room, sd.index);
    const steps = stepsTo(env, room, node, st.x[i], st.y[i]);
    if (steps < 0) continue;
    // Studs already on it (real neighbours within the colony)
    let n = 0;
    for (let j = 1; j < st.high; j++) {
      if (j === i || !st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.STUD) continue;
      const sj = st.sim[j] as StudSim | null;
      if (sj && sj.site === sd.index && st.behaviour[j] === B.GRAZE) n++;
    }
    const wet = eco.uncovered(room, sd.index) < 30 ? 0.25 : 0;
    const d = steps * TILE;
    const sc = b / (1 + n) + wet - d / 200;
    if (sc > bs) { bs = sc; best = sd.index; out[0] = d; out[1] = node; }
  }
  return best;
}

const tmp2 = new Float32Array(2);

function sense(i: number, env: SimEnv): void {
  const st = env.store, s = simOf(env, i);
  if (!s) return;
  const eco = env.eco, nav = env.nav;
  // a Stud stands on whole pixels: small integers pass to the world's calls unboxed (PF6)
  const x = Math.round(st.x[i]) | 0, y = Math.round(st.y[i]) | 0, room = roomOf(x, y);
  if (room < 0) return;
  const rdef = env.world.def.rooms[room];
  const hunger = st.hunger[i];
  s.felt = -1;
  // ---- senses (EB7): shade and vibration; nothing reaches it as a bare distance ----
  const light = env.light.at(x, y, i);
  const ref = Math.max(s.l1, s.l2);
  // shade: a 30 % drop in 0.15 s; the absolute floor keeps a neighbour's gut lamp going out from
  // reading as a shadow
  // (a hop of its own across a light's edge is not a change in the light)
  const still = s.hopped >= 2 * SENSE_EVERY;
  if (still && ref > 0.06 && light < ref * 0.7 && ref - light > 0.2) st.fear[i] += 0.7;
  const low = Math.min(s.l1, s.l2);
  if (still && low > 0.02 && light > low * 1.45 && light - low > 0.25) st.fear[i] += 0.5;  // a sudden brightening
  s.l2 = s.l1; s.l1 = light;
  // something passing in front of a light near it (alive detail 1): the player or any other animal
  // that is not a grazer, whatever the table says of it (a feared one reaches it this way)
  if (light > 0.12) {
    for (let j = 0; j < st.high; j++) {
      if (j === i || !st.alive[j] || !st.real[j] || st.species[j] === SPECIES.STUD || st.species[j] === SPECIES.FLOAT) continue;
      const dx = st.x[j] - x, dy = st.y[j] - y;
      if (dx * dx + dy * dy > STUD.SHADE_PX * STUD.SHADE_PX) continue;
      const moving = j === 0 ? !env.player.still : st.vx[j] * st.vx[j] + st.vy[j] * st.vy[j] > 4;
      if (moving) { st.fear[i] += 0.8; s.felt = j; break; }
    }
  }
  // vibration through the wall: every sound since the last sense (listen, from update)
  const heard = s.ear.loud, hx = s.ear.x, hy = s.ear.y;
  if (heard > 0) st.fear[i] += 0.6 * Math.min(1, heard * 2);
  s.ear.loud = 0;
  // a standoff (alive detail 3): another Stud on the same disc within 4 px
  if (s.meetT <= 0 && s.site >= 0) {
    for (let j = 1; j < st.high; j++) {
      if (j === i || !st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.STUD) continue;
      const sj = st.sim[j] as StudSim | null;
      if (!sj || sj.meetT > 0) continue;
      const dx = st.x[j] - x, dy = st.y[j] - y;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) continue;
      const t = 1.2 + rnd(st.rng, i) * 0.6;
      standoff(env, i, j, t);
      standoff(env, j, i, t);
      break;
    }
  }
  // ---- needs ----
  const wet = env.water.depth(x, y) >= 0;
  s.wet = wet;
  const alarm = alarmOf(env);
  const crust = rdef && rdef.biome === 'tidal' && typeof rdef.tideHigh === 'number' ? rdef.tideHigh : -1;
  const ty = Math.floor((y - Math.floor(room / MAP_COLS) * H) / TILE);
  // the knock (R6): above the crust in a tidal room. In the bottom row the whole room floods: it
  // clamps where the water finds it (R2), as the counts do (EB4)
  const below = alarm && crust >= 0 && ty >= crust;
  s.hush = alarm && crust >= 0 && ty < crust;
  // ---- scores ----
  const sc = s.scores;
  sc.fill(NaN);
  const fearK = logistic(st.fear[i], 0.3, 12);
  const wadeOut = wet && strandedWet(env);
  sc[B.CLAMP] = (wet && !wadeOut) || s.clampT > 0 ? 2 : fearK > 0.5 ? fearK : NaN;
  if (s.rightT > 0 || st.behaviour[i] === B.FALLEN && s.fallV !== 0) sc[B.FALLEN] = 3;
  const eating = st.behaviour[i] === B.GRAZE;
  const hungry = eating ? hunger > STUD.STOP_HUNGER : hunger > STUD.START_HUNGER;
  sc[B.SIT] = 0.2;
  const noEat = eco.total(env, SPECIES.STUD) > eco.clampMax(SPECIES.STUD) && (st.seed[i] & 3) === 0;
  // R12: at most OPEN_MAX slots open in view; a Stud that would open one more waits, shut
  const mayOpen = eating || openCount(env, i) < STUD.OPEN_MAX;
  // graze where it is, or creep to the best site
  let target = -1;
  if (hungry && !noEat) {
    const cur = s.site;
    const curB = cur >= 0 ? eco.biomass[room * MAX_SITES + cur] : 0;
    const okCur = cur >= 0 && curB >= STUD.MOVE_B && !eco.siteWet(room, cur) && !(below && env.eco.sites(room)[cur].ty >= crust);
    if (okCur) {
      const atDisc = Math.abs(s.gx - x) + Math.abs(s.gy - y) <= 1;
      const wetBand = eco.uncovered(room, cur) < 30 ? 0.25 : 0;
      if (!atDisc || mayOpen) sc[atDisc ? B.GRAZE : B.CREEP] = 0.3 + urgency2(hunger) * curB + wetBand;
      target = cur;
    } else {
      const b = bestSite(env, eco, nav, i, room, below ? crust : -1, tmp2);
      if (b >= 0) {
        const d = tmp2[0];
        sc[B.CREEP] = 0.3 + hunger * Math.max(0.1, 1 - d / STUD.FOOD_PX);
        target = b;
      }
    }
  }
  // light-creep: a slow, steady glow within 30 px (the player can farm it)
  let lgx = 0, lgy = 0;
  if (hunger > 0.2) {
    const k = STUD.LIGHT_PX;
    const ex = env.light.at(x + k, y, i) - env.light.at(x - k, y, i);
    const ey = env.light.at(x, y + k, i) - env.light.at(x, y - k, i);
    const g = Math.sqrt(ex * ex + ey * ey);
    const steady = Math.abs(light - ref) < 0.1 * SENSE_DT * 2 + 0.02;
    if (g > 0.05 && steady) {
      sc[B.LIGHT] = 0.4 * hunger * Math.min(1, g * 3) + 0.1;
      lgx = ex / g; lgy = ey / g;
    }
  }
  // a light-fall within 80 px lures it (L6) and feeds it at its own b
  let fallX = 0, fallY = 0, fallB = 0;
  if (hunger > 0.2 && !noEat) {
    for (let oy = -STUD.LURE_PX; oy <= STUD.LURE_PX; oy += 20) for (let ox = -STUD.LURE_PX; ox <= STUD.LURE_PX; ox += 20) {
      const v = eco.fallFood(room, x + ox, y + oy, 12);
      if (v > fallB && passable(env, x + ox, y + oy)) { fallB = v; fallX = x + ox; fallY = y + oy; }
    }
    if (fallB > 0) {
      const sc6 = 0.3 + hunger * 0.6 * fallB;
      if (!(sc[B.CREEP] >= sc6) && !(sc[B.GRAZE] >= sc6)) { sc[B.CREEP] = sc6; target = -2; }
    }
  }
  // left under water at low slack: creep out, shut, to the nearest dry back plane (strandedWet)
  let wadeX = x, wadeY = y;
  if (wadeOut) {
    let bd = Infinity;
    const ids = nav.table.byRoom[room];
    for (let k = 0; k < ids.length; k++) {
      const id = ids[k], a = nav.anchor(id, BODY.CRAWLER);
      if (a < 0 || nav.depthAt(room, a, nav.step) >= 0) continue;
      nav.anchorPx(id, BODY.CRAWLER, pxBuf);
      const d = Math.abs(pxBuf[0] - x) + Math.abs(pxBuf[1] - y);
      if (d < bd) { bd = d; wadeX = Math.round(pxBuf[0]); wadeY = Math.round(pxBuf[1]); }
    }
    if (bd < Infinity) { sc[B.CREEP] = 1.5; target = -3; }
  }
  // rest: to a den through its bore, or a deep joint
  if (st.rest[i] > 0.8 || (st.behaviour[i] === B.SHELTER && st.rest[i] > 0.1)) sc[B.SHELTER] = 0.6;
  // climb out at the knock (R6): score 1, over grazing and rest, not over a clamp
  // (with no dry node above the crust in reach this tide it stays, and clamps where the water finds
  // it, as in the bottom row: R2; it no longer climbs on the spot beside a neighbour)
  if (below && !wet && s.climbNone !== env.clock.tide.cycle) sc[B.CLIMB] = 1;
  // R12: too close to another Stud and both at rest: the one of higher index makes room
  let crowd = false;
  const climbing = st.behaviour[i] === B.CLIMB && Math.abs(s.gx - x) + Math.abs(s.gy - y) > 1;
  if (!wet && s.awayT <= 0 && !climbing && st.behaviour[i] !== B.FALLEN) {
    for (let j = 1; j < st.high && !crowd; j++) {
      if (j === i || !st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.STUD) continue;
      if (Math.abs(st.x[j] - x) >= STUD.APART || Math.abs(st.y[j] - y) >= STUD.APART) continue;
      const sj = st.sim[j] as StudSim | null;
      const jMoving = st.behaviour[j] === B.CREEP || st.behaviour[j] === B.CLIMB || st.behaviour[j] === B.LIGHT;
      if (j < i || jMoving || (sj && sj.wet)) crowd = true;
    }
    if (crowd && freeNear(env, i, x, y)) { s.awayX = pxBuf[0]; s.awayY = pxBuf[1]; s.awayT = 6; }
  }
  if (s.awayT > 0 && !wet && (Math.abs(s.awayX - x) + Math.abs(s.awayY - y) > 0)) sc[B.CREEP] = Math.max(sc[B.CREEP] >= 0 ? sc[B.CREEP] : 0, 0.9);
  const prev = st.behaviour[i];
  const beh = pick(sc, NB, prev, 0.1, st.hold[i]);
  if (beh !== prev) { st.behaviour[i] = beh; st.hold[i] = HOLD; }
  s.wade = beh === B.CREEP && target === -3;
  // ---- goals ----
  if (beh === B.CLAMP && s.clampT <= 0 && !wet) s.clampT = STUD.CLAMP_MIN + rnd(st.rng, i) * (STUD.CLAMP_MAX - STUD.CLAMP_MIN) * clamp01(st.fear[i]);
  if (beh === B.GRAZE || beh === B.CREEP) {
    if (target === -3) { s.goal = -1; s.gx = wadeX; s.gy = wadeY; s.site = -1; }
    else if (target === -2) { s.goal = -1; s.gx = fallX; s.gy = fallY; s.site = -1; }
    else if (target >= 0 && target !== s.site) { if (pickDisc(env, i, s, room, target)) s.goal = siteNode(nav, room, target); }
    else if (target >= 0 && s.goal < 0) s.goal = siteNode(nav, room, target);
    if (s.awayT > 0 && !s.wade) { s.gx = s.awayX; s.gy = s.awayY; s.goal = -1; }
  } else if (beh === B.LIGHT) {
    s.goal = -1; s.gx = x + Math.round(lgx * 4); s.gy = y + Math.round(lgy * 4); s.site = -1;
  } else if (beh === B.SHELTER) {
    if (prev !== B.SHELTER) {
      // the nearest den on the back plane within 120 px, else sleep where it is (a deep joint)
      let best = -1, bd = 24;
      const ids = nav.table.byRoom[room];
      for (let k = 0; k < ids.length; k++) {
        const id = ids[k];
        if (nav.nodes[id].kind !== 'den') continue;
        const d = stepsTo(env, room, id, x, y);
        if (d >= 0 && d < bd) { bd = d; best = id; }
      }
      s.goal = best; s.site = -1;
      if (best >= 0) { nav.anchorPx(best, BODY.CRAWLER, pxBuf); s.gx = pxBuf[0]; s.gy = pxBuf[1]; } else { s.gx = x; s.gy = y; }
    }
  } else if (beh === B.CLIMB) {
    if (prev !== B.CLIMB || s.goal < 0) climbGoal(env, i, s, room, crust, x, y);
  } else if (beh === B.SIT) {
    s.goal = -1; s.gx = x; s.gy = y;
  }
  // bud: reserve over 0.9 on a site over 0.6, the room under its cap, the map under the clamp
  if (beh === B.GRAZE && st.reserve[i] > 0.9 && s.site >= 0 && st.timer[i] <= 0) {
    const b = eco.biomass[room * MAX_SITES + s.site];
    if (b > 0.6 && !eco.noBreed(SPECIES.STUD) && rnd(st.rng, i) < (SENSE_DT / STUD.BUD_S) * budRoom(env, eco)) {
      const cap = capOf(eco, room);
      if (eco.roomTotal(env, room, SPECIES.STUD) < cap && eco.total(env, SPECIES.STUD) < eco.clampMax(SPECIES.STUD)) {
        // a bud is set down two tiles off, with room round it (R12)
        if (freeNear(env, i, x, y)) {
          const j = st.spawn(SPECIES.STUD, pxBuf[0], pxBuf[1], (st.seed[i] * 2654435761 + env.tick) >>> 0);
          if (j >= 0) {
            st.real[j] = 1;
            st.reserve[j] = 0.5; st.hunger[j] = 0.5; st.timer[j] = STUD.BUD_GROW_S;
            st.reserve[i] -= 0.3; st.hunger[i] = 1 - st.reserve[i];
            def.enter(j, env);
            eco.log.push(env.tick, `bud stud in ${rdef?.id} (real #${j})`);
          }
        }
      }
    }
  }
  // ---- the sense overlay (EB6) ----
  if (env.trace.on) {
    env.trace.note(i, env.tick);
    env.trace.felt[i] = s.felt;
    env.trace.heard[i] = heard; env.trace.heardX[i] = hx; env.trace.heardY[i] = hy;
  }
}

/** Alive detail 3: Stud k clamps for t seconds and turns away from Stud o. */
function standoff(env: SimEnv, k: number, o: number, t: number): void {
  const st = env.store, sk = st.sim[k] as StudSim | null;
  if (!sk) return;
  sk.clampT = Math.max(sk.clampT, t); sk.meetT = 8;
  sk.awayX = st.x[k] + Math.sign(st.x[k] - st.x[o] || (k < o ? -1 : 1)) * STUD.APART;
  sk.awayY = st.y[k] + Math.sign(st.y[k] - st.y[o]) * 3;
  sk.awayT = 6;
  sk.site = -1;
  st.behaviour[k] = B.CLAMP; st.hold[k] = Math.round(t * 60);
}

/** The knock (R6, EB4): the nearest dry node above the crust it can reach, a node with a site
 *  first, at most NODE_MAX Studs to a node; the goal point is a free spot two tiles from the rest. */
function climbGoal(env: SimEnv, i: number, s: StudSim, room: number, crust: number, x: number, y: number): void {
  const st = env.store, nav = env.nav, ids = nav.table.byRoom[room];
  let best = -1, bd = Infinity;
  for (let k = 0; k < ids.length; k++) {
    const id = ids[k], a = nav.anchor(id, BODY.CRAWLER);
    if (a < 0 || Math.floor(a / COLS) >= crust || nav.depthAt(room, a, nav.step) >= 0) continue;
    const d = stepsTo(env, room, id, x, y);
    if (d < 0) continue;
    let taken = 0;
    for (let j = 1; j < st.high; j++) {
      if (j === i || !st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.STUD) continue;
      const sj = st.sim[j] as StudSim | null;
      if (sj && sj.goal === id && st.behaviour[j] === B.CLIMB) taken++;
    }
    if (taken >= STUD.NODE_MAX) continue;
    const cost = d + (nav.table.site[id] >= 0 ? 0 : 6) + taken * 4;
    if (cost < bd) { bd = cost; best = id; }
  }
  s.goal = best; s.site = -1;
  if (best >= 0) {
    nav.anchorPx(best, BODY.CRAWLER, pxBuf);
    const ax = Math.round(pxBuf[0]), ay = Math.round(pxBuf[1]);
    if (roomFor(env, i, ax, ay, false) || !freeNear(env, i, ax, ay)) { s.gx = ax; s.gy = ay; }
    else { s.gx = pxBuf[0]; s.gy = pxBuf[1]; }
  } else { s.gx = x; s.gy = y; s.climbNone = env.clock.tide.cycle; }
}

function update(i: number, env: SimEnv): void {
  const st = env.store, s = simOf(env, i);
  if (!s) return;
  if (st.hold[i] > 0) st.hold[i]--;
  st.fear[i] = decay(st.fear[i], STUD.FEAR_HALF_TICKS);
  if (s.meetT > 0) s.meetT -= DT;
  if (s.awayT > 0) s.awayT -= DT;
  if (st.timer[i] > 0) st.timer[i] = Math.max(0, st.timer[i] - DT);   // a bud growing to 5 x 5
  s.hopped++;
  const x = st.x[i], y = st.y[i];
  st.vx[i] = 0; st.vy[i] = 0;
  // vibration through the wall within 20 px; a pry on itself (events of this tick)
  // (every other sound reaches it through the ear: listen() keeps the loudest until its sense)
  const ev = env.events.now;
  for (let k = 0; k < ev.length; k++) {
    const e = ev[k];
    if (e.kind !== 'sound' || e.by === i || e.loud <= 0 || e.tag !== 'pry') continue;
    const dx = e.wx - x, dy = e.wy - y, d2 = dx * dx + dy * dy;
    if (d2 > STUD.VIB_PX * STUD.VIB_PX) continue;
    st.fear[i] += 1.5;
    if (d2 <= 8 * 8) s.pryT = 0;
  }
  listen(env, i, STUD.VIB_PX, s.ear);
  // a pry that stopped before it ended: knocked off, a rag-doll fall, righted in 1 s
  if (s.pryT >= 0) {
    s.pryT += DT;
    if (s.pryT > 1.4) { s.pryT = -1; s.fallV = 1; st.behaviour[i] = B.FALLEN; st.hold[i] = HOLD; }
  }
  // needs
  const clamped = st.behaviour[i] === B.CLAMP;
  const asleep = st.behaviour[i] === B.SHELTER && Math.abs(s.gx - x) + Math.abs(s.gy - y) <= 1;
  // clamped, asleep, or sitting the flood out above the crust (shut and still): half the drain
  const still = clamped || asleep || (s.hush && st.behaviour[i] === B.SIT);
  st.reserve[i] -= (DT / STUD.HUNGER_S) * (still ? STUD.CLAMP_DRAIN : 1);
  if (asleep) st.rest[i] = Math.max(0, st.rest[i] - DT / STUD.SLEEP_S);
  else st.rest[i] = Math.min(1, st.rest[i] + DT / STUD.REST_S);
  // the behaviour
  const beh = st.behaviour[i];
  const room = roomOf(x, y);
  if (beh === B.FALLEN) {
    if (s.fallV !== 0) {
      s.fallV = Math.min(240, s.fallV + 400 * DT);
      const ny = y + s.fallV * DT;
      if (env.world.solidAt(x, ny + 2, WHO.SMALL) || env.water.depth(x, ny) >= 0) { s.fallV = 0; s.rightT = 1; st.y[i] = Math.floor(ny); }
      else { st.y[i] = ny; st.vy[i] = s.fallV; }
    } else if (s.rightT > 0) {
      s.rightT -= DT;
      if (s.rightT <= 0) {
        st.y[i] = Math.round(st.y[i]);
        if (!passable(env, st.x[i], st.y[i])) {
          const n = env.nav.nearest(st.x[i], st.y[i], BODY.CRAWLER);
          if (n >= 0) { env.nav.anchorPx(n, BODY.CRAWLER, pxBuf); st.x[i] = Math.round(pxBuf[0]); st.y[i] = Math.round(pxBuf[1]); }
        }
        st.behaviour[i] = B.SIT; st.hold[i] = 0;
      }
    }
  } else if (beh === B.CLAMP) {
    if (s.clampT > 0 && !s.wet) {
      s.clampT -= DT;
      // the clamp ran its course and nothing new came: it settles (one fright, one clamp)
      if (s.clampT <= 0) st.fear[i] = Math.min(st.fear[i], 0.2);
    }
  } else if (beh === B.GRAZE) {
    if (s.site >= 0 && room >= 0) {
      const eco = env.eco;
      const b = eco.biomass[room * MAX_SITES + s.site];
      const want = BITE.GRAZE * DT;
      const took = eco.graze(room, s.site, want);
      st.reserve[i] += (took / want) * BITE.RESTORE * b * DT;
      if (s.discT === 0) {
        const ox = (room % MAP_COLS) * W, oy = Math.floor(room / MAP_COLS) * H;
        env.events.emit({ kind: 'bite', room, site: s.site, wx: x - ox, wy: y - oy, r: s.discR });
      }
      s.discT += DT;
      if (s.discT >= STUD.DISC_S && !pickDisc(env, i, s, room, s.site)) s.discT = 0;   // to the disc's edge
    }
  } else if (beh === B.CREEP || beh === B.LIGHT || beh === B.SHELTER || beh === B.CLIMB) {
    // a light-fall it reached feeds it at the light-fall's b
    if (beh === B.CREEP && s.site < 0 && room >= 0) {
      const v = env.eco.fallFood(room, x, y, 12);
      if (v > 0) st.reserve[i] += BITE.RESTORE * v * DT;
    }
    if (--s.hop <= 0) {
      s.hop = s.hopPeriod;
      // MOTION 3.3 untwin: a hop on the same tick as a neighbour's within 40 px whose next hop
      // would fall on the same tick again puts its own next hop 1 tick later, so two Studs never
      // hop together twice running (R14 11; a plain +1 would lock a period of 18 onto one of 19)
      if (hopToward(env, i, s)) for (let k = 0; k < 3 && hoppedWith(env, i, st.x[i], st.y[i], s.hop); k++) s.hop++;
    }
    // headway: the nearest it has come to this goal point; none for STUCK_S and it gives the goal up
    const d = Math.abs(s.gx - st.x[i]) + Math.abs(s.gy - st.y[i]);
    if (s.gx !== s.bestGx || s.gy !== s.bestGy || d < s.bestD) { s.bestD = d; s.bestT = 0; s.bestGx = s.gx; s.bestGy = s.gy; }
    else if (d > 1 && (s.bestT += DT) > STUD.STUCK_S && beh !== B.SHELTER) {
      s.site = -1; s.goal = -1; s.awayT = 0; s.gx = st.x[i]; s.gy = st.y[i]; s.bestT = 0;
      st.behaviour[i] = B.SIT; st.hold[i] = HOLD;
    }
  }
  // side view: walking along a floor
  s.side = (beh === B.CREEP || beh === B.CLIMB || beh === B.SHELTER || beh === B.LIGHT) && env.world.solidAt(st.x[i], st.y[i] + 3, WHO.SMALL);
  st.reserve[i] = clamp01(st.reserve[i]);
  st.hunger[i] = 1 - st.reserve[i];
  // R12: its light shows only through an open slot, and the slot opens only while it grazes
  st.glow[i] = beh === B.GRAZE && !s.wet ? 0.3 + 0.7 * st.reserve[i] : 0;
  // starvation: 120 s at zero reserve
  if (st.reserve[i] <= 0) {
    s.starve += DT;
    if (s.starve >= STUD.STARVE_S) st.kill(i, -1);
  } else s.starve = 0;
}

/* ---------- drawing ---------- */

// eblib.STUD_OPEN / STUD_SHUT / STUD_SIDE: r rim (K3 lit edge), l leg (K0 shaded edge), # flesh
// (K1), e organ (E3), E core (E4). The slot is a spring 0..2.5: 2.25 and over WIDE (the clamp's
// flare), 1.5 OPEN (the painted slot), 0.5 NARROW (the core alone), under 0.5 shut. Every stamp has
// the same 21 px outline (iron never changes shape).
const T_FLESH = 1, T_RIM = 2, T_LEG = 3, T_ORGAN = 4, T_CORE = 5, T_SLIT = 6;
const RAMP = new Uint8Array(7 * 4);
const setTone = (t: number, pal: number, mode: number, bloom: number) => {
  RAMP[t * 4] = pal + 1; RAMP[t * 4 + 1] = mode; RAMP[t * 4 + 2] = 0; RAMP[t * 4 + 3] = bloom;
};
setTone(T_FLESH, P.K1, DYN.INK, 0);
setTone(T_RIM, P.K3, DYN.INK, 0);
setTone(T_LEG, P.K0, DYN.INK, 0);
setTone(T_ORGAN, P.E3, DYN.INK, 110);
setTone(T_CORE, P.E4, DYN.INK, 220);
setTone(T_SLIT, P.K0, DYN.INK, 0);
const MAP: Readonly<Record<string, number>> = { '#': T_FLESH, r: T_RIM, l: T_LEG, e: T_ORGAN, E: T_CORE, s: T_SLIT };

const grid = (rows: readonly string[]): Uint8Array => {
  const h = rows.length, w = rows[0].length, g = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y * w + x] = MAP[rows[y][x]] ?? 0;
  return g;
};
const OPEN = grid(['.rrr.', 'r###l', '#eEe#', 'l###l', '.lll.']);
const NARROW = grid(['.rrr.', 'r###l', '##E##', 'l###l', '.lll.']);
const SHUT = grid(['.rrr.', 'r###l', '#####', 'l###l', '.lll.']);
const WIDE = grid(['.rrr.', 'r###l', 'eeEee', 'l###l', '.lll.']);   // MOTION 3.3: the clamp's flare
const SLIT = grid(['.rrr.', 'r###l', '#sss#', 'l###l', '.lll.']);   // MOTION 3.3: the clamp's overshoot, a K0 slit
const SIDE_A = grid(['.rrr..', 'r####.', '#eE###', 'l....l']);
const SIDE_B = grid(['.rrr..', 'r####.', '#eE###', '.l..l.']);
const SIDE_SHUT = grid(['.rrr..', 'r####.', '######', 'l....l']);
const SLEEP = grid(['.rrr..', 'r####.', '#ss###', 'l....l']);
const BUD_OPEN = grid(['.r.', 'rEl', '.l.']);
const BUD_SHUT = grid(['.r.', 'r#l', '.l.']);

/** Lamps go to the grazers nearest the player first (CREATURES.md 2.2: they share the cap of 12). */
export function lampRank(env: DrawEnv, i: number): number {
  const st = env.sim.store, p = env.sim.player;
  const d = (st.x[i] - p.wx) ** 2 + (st.y[i] - p.wy) ** 2;
  let rank = 0;
  for (let j = 1; j < st.high; j++) {
    if (j === i || !st.alive[j] || !st.real[j] || st.glow[j] <= 0.05) continue;
    const sp = st.species[j];
    if (sp === SPECIES.STUD ? st.behaviour[j] !== B.GRAZE : sp !== SPECIES.FLOAT) continue;
    const dj = (st.x[j] - p.wx) ** 2 + (st.y[j] - p.wy) ** 2;
    if (dj < d || (dj === d && j < i)) rank++;
  }
  return rank;
}

function animate(i: number, env: DrawEnv): void {
  const st = env.sim.store, s = simOf(env.sim, i);
  if (!s) return;
  const tick = env.sim.tick;
  let r = st.rig[i] as StudRig | null;
  if (!r) {
    r = { slot: 0, slotV: 0, biteAt: nextAt(tick, st.seed[i], 1, STUD.BITE0, STUD.BITE1), biteT: -1e9, wasOpen: false, clampK: -1, wasClamp: false, peekT: 0 };
    st.rig[i] = r;
  }
  const beh = st.behaviour[i];
  // R12: the slot is open only while it grazes (and is dry); at rest it is shut, one more bolt
  const open = beh === B.GRAZE && !s.wet;
  // a clamp from an open slot runs its keys (MOTION 3.3): t0-2 the flare WIDE (anticipation the
  // other way), t3 NARROW, t4 SHUT, t5-6 the overshoot (a 1 px K0 slit where the slot was), t7 flush
  if (beh === B.CLAMP && r.wasOpen) { r.clampK = 0; r.wasOpen = false; }
  else if (r.clampK >= 0 && (beh !== B.CLAMP || ++r.clampK >= 7)) r.clampK = -1;
  if (open) r.wasOpen = true; else if (beh !== B.CLAMP) r.wasOpen = false;
  // the unclamp to an open slot: SHUT to NARROW, held STUD.PEEK ticks (a peek), then OPEN
  if (r.wasClamp && beh !== B.CLAMP && open) r.peekT = STUD.PEEK;
  r.wasClamp = beh === B.CLAMP;
  // the bite (CM3, R14): OPEN to NARROW for 3 ticks every 120 to 240 ticks while grazing
  if (open && tick >= r.biteAt) { r.biteT = tick; r.biteAt = nextAt(tick, st.seed[i], 1, STUD.BITE0, STUD.BITE1); }
  else if (!open && r.biteAt < tick) r.biteAt = nextAt(tick, st.seed[i], 1, STUD.BITE0, STUD.BITE1);
  let goal = open ? 2 : 0;
  if (open && tick - r.biteT < 3) goal = 0.9;
  if (r.clampK >= 0) goal = r.clampK < 3 ? 2.5 : r.clampK === 3 ? 1 : 0;
  const peek = r.peekT > 0 && open;
  if (r.peekT > 0) r.peekT--;
  if (peek) goal = 1;
  if (env.reducedMotion) { r.slot = goal > 2 ? 2 : goal; r.slotV = 0; return; }
  // slot: spring f 6 Hz, z 0.8 (the joint eases; the stamps change whole)
  const w = 2 * Math.PI * 6, z = 0.8;
  r.slotV += (w * w * (goal - r.slot) - 2 * z * w * r.slotV) * DT;
  r.slot += r.slotV * DT;
  // iron keys change whole stamps on their ticks: the clamp's and the peek's are set, not sprung
  if (r.clampK >= 0 || peek) { r.slot = goal; r.slotV = 0; }
  if (open && tick - r.biteT < 3) r.slot = Math.min(r.slot, 1.4);
}

function draw(i: number, env: DrawEnv): void {
  const st = env.sim.store, s = simOf(env.sim, i);
  if (!s) return;
  const r = st.rig[i] as StudRig | null;
  const slot = r ? r.slot : 0;
  const beh = st.behaviour[i];
  const x = Math.round(st.x[i]), y = Math.round(st.y[i]);
  const flip = st.facing[i] < 0;
  const asleep = beh === B.SHELTER && Math.abs(s.gx - st.x[i]) + Math.abs(s.gy - st.y[i]) <= 1;
  const tick = env.sim.tick;
  let drawn: Uint8Array;
  if (st.timer[i] > STUD.BUD_GROW_S * 0.5) {
    drawn = slot > 1 && !s.wet ? BUD_OPEN : BUD_SHUT;
    env.layer.blit(drawn, 3, 3, x - 1, y - 1, flip, RAMP);
  } else if (s.side || asleep) {
    const g = asleep ? SLEEP : slot < 0.5 || s.wet ? SIDE_SHUT : (s.sideStep & 1) ? SIDE_B : SIDE_A;
    // the ground point is the floor under it: the pattern's bottom row sits on it
    env.layer.blit(g, 6, 4, x - 2, y - 1, flip, RAMP);
    drawn = g;
  } else {
    const slit = r !== null && r.clampK >= 5 && !env.reducedMotion;
    const g = slit ? SLIT : s.wet ? SHUT : slot >= 2.25 ? WIDE : slot >= 1.5 ? OPEN : slot >= 0.5 ? NARROW : SHUT;
    env.layer.blit(g, 5, 5, x - 2, y - 2, false, RAMP);
    drawn = g;
    // the hop's jolt (MOTION 3.3): the leading rim pixel drops K3 to K1 for 2 ticks
    if (s.hopped < 2 && !env.reducedMotion) env.layer.put(x + s.hopDx, y - 2 + (s.hopDy > 0 ? 4 : 0), P.K1, DYN.INK);
  }
  // the bite's crumb (CM3): 1 px of the growth's own tone leaves the lower edge and falls 3 px over 6 ticks
  if (r && beh === B.GRAZE && !env.reducedMotion) {
    const ct = tick - r.biteT;
    if (ct >= 0 && ct < 6) env.layer.put(x + ((st.seed[i] & 1) ? 1 : -1), y + 3 + (ct >> 1), P.E2, DYN.INK);
  }
  if (env.motion.on && env.motion.id === i) {
    env.motion.put(TRACK.CENTRE, x, y);
    env.motion.put(TRACK.ACT0, x - 1, y);
    env.motion.put(TRACK.ACT1, x + 1 + Math.round(slot * 10) / 100, y);
    // R14: the Stud is iron; its own pixels only, so a neighbour in the sheet's box is not counted
    let iron = 0;
    for (let k = 0; k < drawn.length; k++) if (drawn[k] !== 0) iron++;
    env.motion.flesh = 0; env.motion.iron = iron;
  }
  // the gut lamp r 7, only while grazing, nearest the player first
  if (beh === B.GRAZE && st.glow[i] > 0.05 && slot >= 0.5 && lampRank(env, i) < MAX_SMALL_LAMPS) {
    env.lamps.addSmall(x + 0.5, y + 0.5, 7, 0.5 * st.glow[i]);
  }
}

function enter(i: number, env: SimEnv): void {
  const st = env.store;
  let x = Math.round(st.x[i]), y = Math.round(st.y[i]);
  if (!env.nav.legal(x, y, BODY.CRAWLER)) {
    const n = env.nav.nearest(x, y, BODY.CRAWLER);
    if (n >= 0) { env.nav.anchorPx(n, BODY.CRAWLER, pxBuf); x = Math.round(pxBuf[0]); y = Math.round(pxBuf[1]); }
  }
  // several Studs realised near one node: each takes a free place two tiles from the rest (R12)
  if (!roomFor(env, i, x, y, false)) {
    for (let k = 0; k < ROOM_RING.length; k += 2) {
      const nx = x + ROOM_RING[k], ny = y + ROOM_RING[k + 1];
      if (passable(env, nx, ny, true) && roomFor(env, i, nx, ny, false)) { x = nx; y = ny; break; }
    }
  }
  st.x[i] = x; st.y[i] = y; st.vx[i] = 0; st.vy[i] = 0;
  const period = Math.round(personal(st.seed[i], 0, STUD.HOP_TICKS, 0.1));
  const sim: StudSim = {
    goal: -1, gx: x, gy: y, hop: 1 + (st.seed[i] % period), site: -1, discT: 0, discR: STUD.DISC_R0,
    clampT: 0, l1: 0, l2: 0, pryT: -1, fallV: 0, rightT: 0, meetT: 0, awayX: x, awayY: y, awayT: 0,
    starve: 0, wet: env.water.depth(x, y) >= 0, wade: false, hopped: 99, hopTick: -1, sideStep: 0, side: false,
    hopPeriod: period, hopDx: 0, hopDy: 0, ear: makeEar(), felt: -1, hush: false, climbNone: -1,
    bestD: 0, bestT: 0, bestGx: x, bestGy: y, scores: new Float32Array(NB),
  };
  st.sim[i] = sim;
  st.rig[i] = null;
  st.behaviour[i] = B.SIT; st.hold[i] = 0;
  st.hunger[i] = 1 - st.reserve[i];
  st.rest[i] = (st.seed[i] >>> 8) / 16777216 * 0.6;
}

function leave(i: number, env: SimEnv): void {
  const st = env.store;
  st.node[i] = env.nav.nearest(st.x[i], st.y[i], BODY.CRAWLER);
  st.timer[i] = 0;
  st.sim[i] = null; st.rig[i] = null;
}

function abstractStep(i: number, env: SimEnv, dt: number): void {
  // an abstract Stud record (one spawned off-screen): the population folds it into its node's
  // count at the next retarget; until then it only gets hungrier
  const st = env.store;
  st.reserve[i] = clamp01(st.reserve[i] - dt / STUD.HUNGER_S);
  st.hunger[i] = 1 - st.reserve[i];
}

/* ---------- the count rules (off-screen, per node) ---------- */

const NODE_MAX = 256;
/** rng.chance(p) without boxing p (PF6): a whole-number draw (a Smi crosses a call unboxed) against
 *  p in 1/65536ths; one draw, as before. */
const chance = (rng: { int(n: number): number }, p: number): boolean => rng.int(65536) < p * 65536;
const scoreBuf = new Float32Array(NODE_MAX);
const nbRooms = new Int16Array(8);
let nbN = 0;

/** The rooms an exit of `room` leads to, into nbRooms[0..nbN). */
function exitRooms(nav: Nav, room: number): void {
  nbN = 0;
  const ids = nav.table.byRoom[room];
  for (let k = 0; k < ids.length; k++) {
    const l = nav.nodes[ids[k]].link;
    if (l < 0) continue;
    const r = nav.nodes[l].room;
    let seen = false;
    for (let q = 0; q < nbN; q++) if (nbRooms[q] === r) seen = true;
    if (!seen && nbN < nbRooms.length) nbRooms[nbN++] = r;
  }
}

/** Budding slows as the map fills (EB4: the total settles under the ceiling, 95 to 125): 1 when
 *  empty, 0 at STUD.BUD_K of the clamp's ceiling. Bodies and counts alike. */
function budRoom(env: SimEnv, eco: Ecology): number {
  return clamp01(1 - eco.total(env, SPECIES.STUD) / (STUD.BUD_K * eco.clampMax(SPECIES.STUD)));
}

/** Per sim: each room's CREATURES.md 4.1 maximum of Studs, read once (eco.roomRange makes a new
 *  pair on every call: PF6). */
const capBy = new WeakMap<object, Int16Array>();
function capOf(eco: Ecology, room: number): number {
  let c = capBy.get(eco);
  if (!c) { c = new Int16Array(ROOM_COUNT).fill(-1); capBy.set(eco, c); }
  if (c[room] < 0) c[room] = eco.roomRange(room, SPECIES.STUD)[1];
  return c[room];
}

/** A room already holds its CREATURES.md 4.1 maximum of Studs: migration must not add to it. */
function full(env: SimEnv, eco: Ecology, room: number): boolean {
  return eco.roomTotal(env, room, SPECIES.STUD) >= capOf(eco, room);
}

/** A grazing site node of the room (not a string). */
function isFood(eco: Ecology, nav: Nav, room: number, id: number): boolean {
  const s = nav.table.site[id];
  if (s < 0) return false;
  const sites = eco.sites(room);
  return s < sites.length && sites[s].kind !== 'string';
}

function abstractCount(room: number, env: SimEnv, dt: number): void {
  const eco = env.eco, nav = env.nav;
  const sp = SPECIES.STUD, body = BODY.CRAWLER, step = nav.step;
  const ids = nav.table.byRoom[room];
  if (!ids.length) return;
  const nk = ids.length < NODE_MAX ? ids.length : NODE_MAX;
  const rdef = env.world.def.rooms[room];
  const crust = rdef && rdef.biome === 'tidal' && typeof rdef.tideHigh === 'number' ? rdef.tideHigh : -1;
  // the knock (R6, EB4): tidal rooms only; in the bottom row the water finds them and they clamp (R2)
  const climb = alarmOf(env) && crust >= 0;
  const wadeOut = strandedWet(env);
  const rng = env.rng.world;
  const total = eco.total(env, sp), over = total > eco.clampMax(sp);
  const budK = clamp01(1 - total / (STUD.BUD_K * eco.clampMax(sp)));
  // score of each node as a place to graze
  for (let k = 0; k < nk; k++) {
    const id = ids[k], s = nav.table.site[id], a = nav.anchor(id, body);
    scoreBuf[k] = -Infinity;
    if (!isFood(eco, nav, room, id) || a < 0 || nav.depthAt(room, a, step) >= 0) continue;
    const b = eco.biomass[room * MAX_SITES + s];
    if (b < STUD.MOVE_B) continue;
    if (climb && Math.floor(a / COLS) >= crust) continue;
    scoreBuf[k] = b / (1 + eco.counts[id * SPECIES_COUNT + sp]) + (eco.uncovered(room, s) < 30 ? 0.25 : 0);
  }
  for (let k = 0; k < nk; k++) {
    const id = ids[k], ci = id * SPECIES_COUNT + sp;
    let n = eco.counts[ci];
    if (n <= 0) continue;
    const a = nav.anchor(id, body);
    let R = eco.reserves[ci];
    const wet = a >= 0 && nav.depthAt(room, a, step) >= 0;
    if (wet) {
      R -= (dt / STUD.HUNGER_S) * STUD.CLAMP_DRAIN;              // clamped shut where it is
      if (wadeOut && a >= 0) {
        // left in water the tide never uncovers: creep out, shut, to the nearest dry back plane,
        // in this room, or through an exit to a room where the exit's far side is dry
        const ax = a % COLS, ay = Math.floor(a / COLS);
        let dest = -1, bd = Infinity;
        for (let m = 0; m < nk; m++) {
          const t = nav.anchor(ids[m], body);
          if (t < 0 || nav.depthAt(room, t, step) >= 0) continue;
          const d = Math.abs((t % COLS) - ax) + Math.abs(Math.floor(t / COLS) - ay);
          if (d < bd) { bd = d; dest = ids[m]; }
        }
        if (dest < 0) {
          for (let m = 0; m < nk; m++) {
            const nd = nav.nodes[ids[m]], l = nd.link;
            if (nd.kind !== 'exit' || l < 0) continue;
            const t = nav.anchor(l, body), lr = nav.nodes[l].room;
            if (t < 0 || nav.depthAt(lr, t, step) >= 0) continue;
            if (full(env, eco, lr)) continue;                    // the far room is at its cap (CREATURES.md 4.1)
            const d = Math.abs(nd.tx - ax) + Math.abs(nd.ty - ay);
            if (d < bd) { bd = d; dest = l; }
          }
        }
        // 1 px per hop, 3 px a second
        if (dest >= 0 && chance(rng, Math.min(1, (dt * n) / Math.max(2, (bd * TILE) / 3)))) {
          eco.reserves[ci] = clamp01(R);
          eco.moveCount(id, dest, sp, 1);
          const rb = nav.nodes[dest].room;
          if (rb !== room) eco.log.push(env.tick, `migrate stud ${rdef?.id} -> ${env.world.def.rooms[rb]?.id} (out of standing water)`);
          n = eco.counts[ci];
          if (n <= 0) continue;
          R = eco.reserves[ci];
        }
      }
    } else {
      R -= dt / STUD.HUNGER_S;
      const row = a >= 0 ? Math.floor(a / COLS) : 0;
      const below = climb && row >= crust;
      let dest = -1, destCost = Infinity;
      const lt = nav.local(id, body, step);
      if (below) {
        // the knock (EB4, R13): the nearest dry node above the crust in its own range, a node with a
        // grazing site first, one or two to a node (never all to one tile)
        for (let m = 0; m < nk; m++) {
          const t = nav.anchor(ids[m], body);
          if (t < 0 || lt[m] === Infinity || nav.depthAt(room, t, step) >= 0 || Math.floor(t / COLS) >= crust) continue;
          const held = eco.counts[ids[m] * SPECIES_COUNT + sp];
          if (held >= STUD.NODE_MAX) continue;
          const c = lt[m] + (isFood(eco, nav, room, ids[m]) ? 0 : 5) + held * 3;
          if (c < destCost) { destCost = c; dest = ids[m]; }
        }
      } else {
        const s = nav.table.site[id];
        const b = s >= 0 ? eco.biomass[room * MAX_SITES + s] : 0;
        const food = isFood(eco, nav, room, id) && b >= STUD.MOVE_B && !eco.siteWet(room, s);
        nav.anchorPx(id, body, pxBuf);
        const fall = eco.fallFood(room, pxBuf[0] | 0, pxBuf[1] | 0, STUD.LURE_PX);
        // the share of its time a Stud at this node grazes: what keeps its reserve up
        const g = over && (k & 1) === 0 ? 0 : clamp01((1 - R) / 0.3);
        // the knock to the ebb above the crust with nothing to graze: it sits shut, at the clamp's
        // drain, as a body does (the same rule; r31 has no site above its crust)
        if (climb && !food && fall <= 0) R += (dt / STUD.HUNGER_S) * (1 - STUD.CLAMP_DRAIN);
        if (food) {
          const want = n * g * BITE.GRAZE * dt;
          const took = eco.graze(room, s, want);
          R += (want > 0 ? took / want : 0) * g * BITE.RESTORE * b * dt;
        } else if (fall > 0) {
          R += g * BITE.RESTORE * fall * dt;
        }
        // a better site within reach, never onto a node that holds NODE_MAX already
        const here = food ? b / n : fall > 0 ? fall : -1;
        let best = here + 0.05 - (n > STUD.NODE_MAX ? 1 : 0);
        for (let m = 0; m < nk; m++) {
          if (ids[m] === id || scoreBuf[m] === -Infinity || lt[m] === Infinity) continue;
          if (eco.counts[ids[m] * SPECIES_COUNT + sp] >= STUD.NODE_MAX) continue;
          const sc = scoreBuf[m] - lt[m] / 200;
          if (sc > best) { best = sc; dest = ids[m]; destCost = lt[m]; }
        }
        if (dest < 0 && !food && fall <= 0 && !climb) {
          // nothing here: the nearest fed site through an exit
          exitRooms(nav, room);
          for (let q = 0; q < nbN; q++) {
            const nb = nbRooms[q];
            if (full(env, eco, nb)) continue;                    // never into a room at its cap (CREATURES.md 4.1)
            const nids = nav.table.byRoom[nb];
            for (let m = 0; m < nids.length; m++) {
              const c = nids[m];
              if (!isFood(eco, nav, nb, c)) continue;
              if (eco.biomass[nb * MAX_SITES + nav.table.site[c]] < 0.4) continue;
              if (eco.counts[c * SPECIES_COUNT + sp] >= STUD.NODE_MAX) continue;
              const cost = nav.cost(id, c, body, step);
              // (cost * 1: a float, so destCost stays an unboxed double in the optimised loop, PF6)
              if (cost < destCost) { destCost = cost * 1; dest = c; }
            }
          }
        }
        // bud
        if (food && R > 0.9 && b > 0.6 && !eco.noBreed(sp) && chance(rng, ((dt * n) / STUD.BUD_S) * budK)) {
          if (eco.roomTotal(env, room, sp) < capOf(eco, room) && eco.total(env, sp) < eco.clampMax(sp)) {
            eco.counts[ci] = n + 1;
            R = (R * n + 0.5) / (n + 1) - 0.1;
            n += 1;
            eco.log.push(env.tick, `bud stud in ${rdef?.id} node ${id}`);
          }
        }
      }
      if (dest >= 0 && chance(rng, Math.min(1, (dt * n) / Math.max(2, destCost)))) {
        eco.reserves[ci] = clamp01(R);
        eco.moveCount(id, dest, sp, 1);
        const rb = nav.nodes[dest].room;
        if (rb !== room) eco.log.push(env.tick, `migrate stud ${rdef?.id} -> ${env.world.def.rooms[rb]?.id}`);
        n = eco.counts[ci];
        if (n <= 0) continue;
        R = eco.reserves[ci];
      }
    }
    if (R <= 0) {
      R = 0;
      eco.reserves[ci] = 0;
      if (chance(rng, Math.min(1, (dt * n) / STUD.STARVE_S))) {
        nav.anchorPx(id, body, pxBuf);
        // EB8: a hashed offset inside the node's reach, never all on the anchor
        const h = hashU32(id, env.tick, 0x57d0);
        const fx = pxBuf[0] + ((h & 0xff) / 255 * 2 - 1) * 12, fy = pxBuf[1] + (((h >>> 8) & 0xff) / 255 * 2 - 1) * 8;
        eco.addCount(room, id, sp, -1);
        env.events.emit({ kind: 'death', id: -1, species: sp, wx: fx, wy: fy, by: -1 });
        eco.lightFall(fx, fy, 8);
        continue;
      }
    }
    eco.reserves[ci] = clamp01(R);
  }
}

export const def: SpeciesDef = {
  id: SPECIES.STUD,
  name: 'stud',
  body: BODY.CRAWLER,
  radius: 3,
  drawOrder: 0,              // on the wall, behind the player and every other animal (R2)
  counted: true,
  enter, sense, update, animate, draw, abstractStep, abstractCount, leave,
};
