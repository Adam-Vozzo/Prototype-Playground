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
// Off-screen (counted, abstractCount): a count and a mean reserve per node, with the same bite
// values, the knock's climb above the crust, the wet band, light-fall lures, budding, the
// over-the-clamp rule (the oldest stop eating) and starvation.
import {
  BODY, COLS, DT, DYN, H, MAP_COLS, MAX_SITES, MAX_SMALL_LAMPS, P, PHASE, REL, ROWS, SENSE_EVERY, SPECIES,
  SPECIES_COUNT, TILE, W, WHO,
  type DrawEnv, type SimEnv, type SpeciesDef,
} from '../contracts';
import { rnd } from '../core/rng';
import { decay, logistic, pick, relation, relIntensity, relType, urgency2 } from '../kit/brain';
import { isEcoEcology, type EcoEcology } from '../eco/growth';
import { anchorPx, isEcoNav, type EcoNav } from '../eco/nav';
import { roomRange } from '../eco/director';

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
  sideStep: number;        // hop counter: the diagonal pair of feet in side view
  side: boolean;           // walking along a floor: side pose
  scores: Float32Array;
}

interface StudRig { slot: number; slotV: number }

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

/** Site index -> its nav node, for one room. */
function siteNode(nav: EcoNav, room: number, site: number): number {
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
    if (here > 0) {
      // the neighbouring tile one step nearer, in a fixed order
      const nx = [1, -1, 0, 0], ny = [0, 0, 1, -1];
      for (let k = 0; k < 4; k++) {
        const ax = cx + nx[k], ay = cy + ny[k];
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
    st.x[i] = x + mx; st.y[i] = y + my;
    st.vx[i] = mx * 3; st.vy[i] = my * 3;
    if (mx !== 0) st.facing[i] = mx > 0 ? 1 : -1;
    s.hopped = 0; s.sideStep++;
    return true;
  }
  return false;
}

/** A disc centre on the site's colony: within reach of the anchor, on dry back plane. */
function pickDisc(env: SimEnv, i: number, s: StudSim, room: number, site: number): void {
  const st = env.store;
  const def = env.eco.sites(room)[site];
  const ox = (room % MAP_COLS) * W, oy = Math.floor(room / MAP_COLS) * H;
  const ax = ox + def.tx * TILE + 2, ay = oy + def.ty * TILE + 2;
  const reach = (def.kind === 'rivet' ? STUD.RIVET_REACH : STUD.SEAM_REACH) - 3;
  let bx = ax, by = ay, bd = Infinity;
  for (let k = 0; k < 6; k++) {
    const a = rnd(st.rng, i) * Math.PI * 2, r = rnd(st.rng, i) * reach;
    const px = Math.round(ax + Math.cos(a) * r), py = Math.round(ay + Math.sin(a) * r);
    if (!passable(env, px, py)) continue;
    // the disc's edge: near where it stands now
    const d = Math.abs(px - st.x[i]) + Math.abs(py - st.y[i]);
    if (d < bd) { bd = d; bx = px; by = py; }
  }
  s.site = site; s.gx = bx; s.gy = by; s.discT = 0;
  s.discR = STUD.DISC_R0 + Math.floor(rnd(st.rng, i) * (STUD.DISC_R1 - STUD.DISC_R0 + 1));
}

/** The best site to graze, scored b over the Studs on it, + 0.25 for the wet band, - distance. */
function bestSite(env: SimEnv, eco: EcoEcology, nav: EcoNav, i: number, room: number, below: number, out: Float32Array): number {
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
  const eco = isEcoEcology(env.eco) ? env.eco : null, nav = isEcoNav(env.nav) ? env.nav : null;
  if (!eco || !nav) return;
  const x = st.x[i], y = st.y[i], room = roomOf(x, y);
  if (room < 0) return;
  const rdef = env.world.def.rooms[room];
  const hunger = st.hunger[i];
  // ---- senses ----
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
  // something passing in front of a light near it (alive detail 1)
  if (light > 0.12) {
    for (let j = 0; j < st.high; j++) {
      if (j === i || !st.alive[j] || !st.real[j] || st.species[j] === SPECIES.STUD || st.species[j] === SPECIES.FLOAT) continue;
      const dx = st.x[j] - x, dy = st.y[j] - y;
      if (dx * dx + dy * dy > STUD.SHADE_PX * STUD.SHADE_PX) continue;
      const moving = j === 0 ? !env.player.still : st.vx[j] * st.vx[j] + st.vy[j] * st.vy[j] > 4;
      if (moving) { st.fear[i] += 0.8; break; }
    }
  }
  // fear of what the table says it fears (a Turnkey, F8)
  for (let j = 1; j < st.high; j++) {
    if (!st.alive[j] || !st.real[j] || j === i) continue;
    const rel = relation(env.species, SPECIES.STUD, st.species[j]);
    if (relType(rel) !== REL.FEARS && relType(rel) !== REL.UNEASY) continue;
    const dx = st.x[j] - x, dy = st.y[j] - y, d2 = dx * dx + dy * dy;
    if (d2 < 30 * 30) st.fear[i] += relIntensity(rel) * 0.6;
  }
  // a standoff (alive detail 3): another Stud on the same disc within 4 px
  if (s.meetT <= 0 && s.site >= 0) {
    for (let j = 1; j < st.high; j++) {
      if (j === i || !st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.STUD) continue;
      const sj = st.sim[j] as StudSim | null;
      if (!sj || sj.meetT > 0) continue;
      const dx = st.x[j] - x, dy = st.y[j] - y;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) continue;
      const t = 1.2 + rnd(st.rng, i) * 0.6;
      for (const k of [i, j]) {
        const sk = st.sim[k] as StudSim;
        sk.clampT = Math.max(sk.clampT, t); sk.meetT = 8;
        const ox = k === i ? st.x[j] : x, oy = k === i ? st.y[j] : y;
        sk.awayX = st.x[k] + Math.sign(st.x[k] - ox || (k === i ? -1 : 1)) * 8;
        sk.awayY = st.y[k] + Math.sign(st.y[k] - oy) * 3;
        sk.awayT = 6;
        sk.site = -1;
        st.behaviour[k] = B.CLAMP; st.hold[k] = Math.round(t * 60);
      }
      break;
    }
  }
  // ---- needs ----
  const wet = env.water.depth(x, y) >= 0;
  s.wet = wet;
  const alarm = alarmOf(env);
  const crust = rdef && rdef.biome === 'tidal' && typeof rdef.tideHigh === 'number' ? rdef.tideHigh : -1;
  const bottom = Math.floor(room / MAP_COLS) === 2;
  const ty = Math.floor((y - Math.floor(room / MAP_COLS) * H) / TILE);
  const below = alarm && ((crust >= 0 && ty >= crust) || bottom);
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
  const noEat = eco.director.total(env, eco, SPECIES.STUD) > eco.director.clampMax[SPECIES.STUD] && (st.seed[i] & 3) === 0;
  // graze where it is, or creep to the best site
  let target = -1;
  if (hungry && !noEat) {
    const cur = s.site;
    const curB = cur >= 0 ? eco.biomass[room * MAX_SITES + cur] : 0;
    const okCur = cur >= 0 && curB >= STUD.MOVE_B && !eco.siteWet(room, cur) && !(below && crust >= 0 && env.eco.sites(room)[cur].ty >= crust);
    if (okCur) {
      const atDisc = Math.abs(s.gx - x) + Math.abs(s.gy - y) <= 1;
      const wetBand = eco.uncovered(room, cur) < 30 ? 0.25 : 0;
      sc[atDisc ? B.GRAZE : B.CREEP] = 0.3 + urgency2(hunger) * curB + wetBand;
      target = cur;
    } else {
      const b = bestSite(env, eco, nav, i, room, below && crust >= 0 ? crust : -1, tmp2);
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
    for (const id of nav.table.byRoom[room]) {
      const a = nav.anchor(id, BODY.CRAWLER);
      if (a < 0 || nav.depthAt(room, a, nav.step) >= 0) continue;
      anchorPx(nav, id, BODY.CRAWLER, pxBuf);
      const d = Math.abs(pxBuf[0] - x) + Math.abs(pxBuf[1] - y);
      if (d < bd) { bd = d; wadeX = Math.round(pxBuf[0]); wadeY = Math.round(pxBuf[1]); }
    }
    if (bd < Infinity) { sc[B.CREEP] = 1.5; target = -3; }
  }
  // rest: to a den through its bore, or a deep joint
  if (st.rest[i] > 0.8 || (st.behaviour[i] === B.SHELTER && st.rest[i] > 0.1)) sc[B.SHELTER] = 0.6;
  // climb out at the knock (R6): score 1, over grazing and rest, not over a clamp
  if (below && !wet) sc[B.CLIMB] = 1;
  const prev = st.behaviour[i];
  const beh = pick(sc, NB, prev, 0.1, st.hold[i]);
  if (beh !== prev) { st.behaviour[i] = beh; st.hold[i] = HOLD; }
  s.wade = beh === B.CREEP && target === -3;
  // ---- goals ----
  if (beh === B.CLAMP && s.clampT <= 0 && !wet) s.clampT = STUD.CLAMP_MIN + rnd(st.rng, i) * (STUD.CLAMP_MAX - STUD.CLAMP_MIN) * clamp01(st.fear[i]);
  if (beh === B.GRAZE || beh === B.CREEP) {
    if (target === -3) { s.goal = -1; s.gx = wadeX; s.gy = wadeY; s.site = -1; }
    else if (target === -2) { s.goal = -1; s.gx = fallX; s.gy = fallY; s.site = -1; }
    else if (target >= 0 && target !== s.site) { pickDisc(env, i, s, room, target); s.goal = siteNode(nav, room, target); }
    else if (target >= 0 && s.goal < 0) s.goal = siteNode(nav, room, target);
    if (s.awayT > 0 && !s.wade) { s.gx = s.awayX; s.gy = s.awayY; s.goal = -1; }
  } else if (beh === B.LIGHT) {
    s.goal = -1; s.gx = x + Math.round(lgx * 4); s.gy = y + Math.round(lgy * 4); s.site = -1;
  } else if (beh === B.SHELTER) {
    if (prev !== B.SHELTER) {
      // the nearest den on the back plane within 120 px, else sleep where it is (a deep joint)
      let best = -1, bd = 24;
      for (const id of nav.table.byRoom[room]) {
        if (nav.nodes[id].kind !== 'den') continue;
        const d = stepsTo(env, room, id, x, y);
        if (d >= 0 && d < bd) { bd = d; best = id; }
      }
      s.goal = best; s.site = -1;
      if (best >= 0) { anchorPx(nav, best, BODY.CRAWLER, pxBuf); s.gx = pxBuf[0]; s.gy = pxBuf[1]; } else { s.gx = x; s.gy = y; }
    }
  } else if (beh === B.CLIMB) {
    if (prev !== B.CLIMB || s.goal < 0) {
      // the nearest dry node above the crust; in the bottom row the highest node it can reach
      let best = -1, bd = Infinity, by = Infinity;
      for (const id of nav.table.byRoom[room]) {
        const a = nav.anchor(id, BODY.CRAWLER);
        if (a < 0) continue;
        const ry = Math.floor(a / COLS);
        const d = stepsTo(env, room, id, x, y);
        if (d < 0) continue;
        if (crust >= 0) { if (ry < crust && d < bd) { bd = d; best = id; } }
        else if (ry < by || (ry === by && d < bd)) { by = ry; bd = d; best = id; }
      }
      s.goal = best; s.site = -1;
      if (best >= 0) { anchorPx(nav, best, BODY.CRAWLER, pxBuf); s.gx = pxBuf[0]; s.gy = pxBuf[1]; } else { s.gx = x; s.gy = y - 5; }
    }
  } else if (beh === B.SIT) {
    s.goal = -1; s.gx = x; s.gy = y;
  }
  // bud: reserve over 0.9 on a site over 0.6, the room under its cap, the map under the clamp
  if (beh === B.GRAZE && st.reserve[i] > 0.9 && s.site >= 0 && st.timer[i] <= 0) {
    const b = eco.biomass[room * MAX_SITES + s.site];
    if (b > 0.6 && !eco.director.noBreed[SPECIES.STUD] && rnd(st.rng, i) < SENSE_DT / STUD.BUD_S) {
      const [, cap] = roomRange(env.world.def, room, SPECIES.STUD);
      if (eco.director.roomTotal(env, eco, room, SPECIES.STUD) < cap && eco.director.total(env, eco, SPECIES.STUD) < eco.director.clampMax[SPECIES.STUD]) {
        const bx = passable(env, x + 4, y) ? x + 4 : x - 4;
        if (passable(env, bx, y)) {
          const j = st.spawn(SPECIES.STUD, bx, y, (st.seed[i] * 2654435761 + env.tick) >>> 0);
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
  const ev = env.events.now;
  for (let k = 0; k < ev.length; k++) {
    const e = ev[k];
    if (e.kind !== 'sound' || e.by === i || e.loud <= 0) continue;
    const dx = e.wx - x, dy = e.wy - y, d2 = dx * dx + dy * dy;
    if (d2 > STUD.VIB_PX * STUD.VIB_PX) continue;
    st.fear[i] += e.tag === 'pry' ? 1.5 : 0.6;
    if (e.tag === 'pry' && d2 <= 8 * 8) s.pryT = 0;
  }
  // a pry that stopped before it ended: knocked off, a rag-doll fall, righted in 1 s
  if (s.pryT >= 0) {
    s.pryT += DT;
    if (s.pryT > 1.4) { s.pryT = -1; s.fallV = 1; st.behaviour[i] = B.FALLEN; st.hold[i] = HOLD; }
  }
  // needs
  const clamped = st.behaviour[i] === B.CLAMP;
  const asleep = st.behaviour[i] === B.SHELTER && Math.abs(s.gx - x) + Math.abs(s.gy - y) <= 1;
  st.reserve[i] -= (DT / STUD.HUNGER_S) * (clamped || asleep ? STUD.CLAMP_DRAIN : 1);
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
        if (!passable(env, st.x[i], st.y[i]) && isEcoNav(env.nav)) {
          const n = env.nav.nearest(st.x[i], st.y[i], BODY.CRAWLER);
          if (n >= 0) { anchorPx(env.nav, n, BODY.CRAWLER, pxBuf); st.x[i] = Math.round(pxBuf[0]); st.y[i] = Math.round(pxBuf[1]); }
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
    if (isEcoEcology(env.eco) && s.site >= 0 && room >= 0) {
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
      if (s.discT >= STUD.DISC_S) pickDisc(env, i, s, room, s.site);   // to the disc's edge
    }
  } else if (beh === B.CREEP || beh === B.LIGHT || beh === B.SHELTER || beh === B.CLIMB) {
    // a light-fall it reached feeds it at the light-fall's b
    if (beh === B.CREEP && s.site < 0 && isEcoEcology(env.eco) && room >= 0) {
      const v = env.eco.fallFood(room, x, y, 12);
      if (v > 0) st.reserve[i] += BITE.RESTORE * v * DT;
    }
    if (--s.hop <= 0) { s.hop = STUD.HOP_TICKS; hopToward(env, i, s); }
  }
  // side view: walking along a floor
  s.side = (beh === B.CREEP || beh === B.CLIMB || beh === B.SHELTER || beh === B.LIGHT) && env.world.solidAt(st.x[i], st.y[i] + 3, WHO.SMALL);
  st.reserve[i] = clamp01(st.reserve[i]);
  st.hunger[i] = 1 - st.reserve[i];
  st.glow[i] = beh === B.GRAZE || beh === B.CREEP || beh === B.SIT || beh === B.LIGHT || beh === B.CLIMB ? 0.3 + 0.7 * st.reserve[i] : 0;
  // starvation: 120 s at zero reserve
  if (st.reserve[i] <= 0) {
    s.starve += DT;
    if (s.starve >= STUD.STARVE_S) st.kill(i, -1);
  } else s.starve = 0;
}

/* ---------- drawing ---------- */

// eblib.STUD_OPEN / STUD_SHUT / STUD_SIDE: r rim (K3 lit edge), l leg (K0 shaded edge), # flesh
// (K1), e organ (E3), E core (E4). The slot is a spring 0..2 px wide: 2 is the painted slot, 1 the
// core alone, 0 shut.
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
  let r = st.rig[i] as StudRig | null;
  if (!r) { r = { slot: 2, slotV: 0 }; st.rig[i] = r; }
  const beh = st.behaviour[i];
  const open = beh !== B.CLAMP && beh !== B.FALLEN && beh !== B.SHELTER && !s.wet;
  // slot: spring f 6 Hz, z 0.8, toward 2 open or 0 shut; a hop narrows it for 2 ticks
  let goal = open ? 2 : 0;
  if (open && s.hopped < 2) goal = 0.6;
  if (env.reducedMotion) { r.slot = goal; r.slotV = 0; return; }
  const w = 2 * Math.PI * 6, z = 0.8;
  r.slotV += (w * w * (goal - r.slot) - 2 * z * w * r.slotV) * DT;
  r.slot += r.slotV * DT;
  if (s.hopped < 2 && open) r.slot = Math.min(r.slot, 1);
}

function draw(i: number, env: DrawEnv): void {
  const st = env.sim.store, s = simOf(env.sim, i);
  if (!s) return;
  const r = st.rig[i] as StudRig | null;
  const slot = r ? r.slot : 2;
  const beh = st.behaviour[i];
  const x = Math.round(st.x[i]), y = Math.round(st.y[i]);
  const flip = st.facing[i] < 0;
  const asleep = beh === B.SHELTER && Math.abs(s.gx - st.x[i]) + Math.abs(s.gy - st.y[i]) <= 1;
  if (st.timer[i] > STUD.BUD_GROW_S * 0.5) {
    env.layer.blit(slot > 1 && !s.wet ? BUD_OPEN : BUD_SHUT, 3, 3, x - 1, y - 1, flip, RAMP);
  } else if (s.side || asleep) {
    const g = asleep ? SLEEP : slot < 0.5 || s.wet ? SIDE_SHUT : (s.sideStep & 1) ? SIDE_B : SIDE_A;
    // the ground point is the floor under it: the pattern's bottom row sits on it
    env.layer.blit(g, 6, 4, x - 2, y - 1, flip, RAMP);
  } else {
    const g = slot >= 1.5 && !s.wet ? OPEN : slot >= 0.5 && !s.wet ? NARROW : SHUT;
    env.layer.blit(g, 5, 5, x - 2, y - 2, false, RAMP);
  }
  // the gut lamp r 7, only while grazing, nearest the player first
  if (beh === B.GRAZE && st.glow[i] > 0.05 && lampRank(env, i) < MAX_SMALL_LAMPS) {
    env.lamps.addSmall(x + 0.5, y + 0.5, 7, 0.5 * st.glow[i]);
  }
}

const NUDGE = [5, 0, -5, 0, 0, 5, 0, -5, 5, 5, -5, -5, 5, -5, -5, 5, 10, 0, -10, 0, 0, 10, 0, -10];

function enter(i: number, env: SimEnv): void {
  const st = env.store;
  let x = Math.round(st.x[i]), y = Math.round(st.y[i]);
  if (!env.nav.legal(x, y, BODY.CRAWLER) && isEcoNav(env.nav)) {
    const n = env.nav.nearest(x, y, BODY.CRAWLER);
    if (n >= 0) { anchorPx(env.nav, n, BODY.CRAWLER, pxBuf); x = Math.round(pxBuf[0]); y = Math.round(pxBuf[1]); }
  }
  // several Studs realised from one node: each takes a free pixel near the anchor
  const taken = (px: number, py: number) => {
    for (let j = 1; j < st.high; j++) {
      if (j === i || !st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.STUD) continue;
      if (Math.abs(st.x[j] - px) < 5 && Math.abs(st.y[j] - py) < 5) return true;
    }
    return false;
  };
  if (taken(x, y)) {
    for (let k = 0; k < NUDGE.length; k += 2) {
      const nx = x + NUDGE[k], ny = y + NUDGE[k + 1];
      if (passable(env, nx, ny, true) && !taken(nx, ny)) { x = nx; y = ny; break; }
    }
  }
  st.x[i] = x; st.y[i] = y; st.vx[i] = 0; st.vy[i] = 0;
  const sim: StudSim = {
    goal: -1, gx: x, gy: y, hop: 1 + (st.seed[i] % STUD.HOP_TICKS), site: -1, discT: 0, discR: STUD.DISC_R0,
    clampT: 0, l1: 0, l2: 0, pryT: -1, fallV: 0, rightT: 0, meetT: 0, awayX: x, awayY: y, awayT: 0,
    starve: 0, wet: env.water.depth(x, y) >= 0, wade: false, hopped: 99, sideStep: 0, side: false, scores: new Float32Array(NB),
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

const scoreBuf = new Float32Array(256);
const nbRooms: number[] = [];

function exitRooms(eco: EcoEcology, nav: EcoNav, room: number): number[] {
  nbRooms.length = 0;
  for (const id of eco.table.byRoom[room]) {
    const l = nav.nodes[id].link;
    if (l < 0) continue;
    const r = nav.nodes[l].room;
    if (!nbRooms.includes(r)) nbRooms.push(r);
  }
  return nbRooms;
}

/** A room already holds its CREATURES.md 4.1 maximum of Studs: migration must not add to it. */
function full(env: SimEnv, eco: EcoEcology, room: number): boolean {
  const [, cap] = roomRange(env.world.def, room, SPECIES.STUD);
  return eco.director.roomTotal(env, eco, room, SPECIES.STUD) >= cap;
}

function abstractCount(room: number, env: SimEnv, dt: number): void {
  if (!isEcoEcology(env.eco) || !isEcoNav(env.nav)) return;
  const eco = env.eco, nav = env.nav;
  const sp = SPECIES.STUD, body = BODY.CRAWLER, step = nav.step;
  const ids = eco.table.byRoom[room];
  if (!ids.length) return;
  const rdef = env.world.def.rooms[room];
  const crust = rdef && rdef.biome === 'tidal' && typeof rdef.tideHigh === 'number' ? rdef.tideHigh : -1;
  const bottom = Math.floor(room / MAP_COLS) === 2;
  const climb = alarmOf(env) && (crust >= 0 || bottom);
  const wadeOut = strandedWet(env);
  const rng = env.rng.world;
  const dir = eco.director;
  const over = dir.total(env, eco, sp) > dir.clampMax[sp];
  const isFood = (id: number) => {
    const s = eco.table.site[id];
    return s >= 0 && eco.sites(room)[s]?.kind !== 'string';
  };
  // score of each node as a place to graze
  for (let k = 0; k < ids.length; k++) {
    const id = ids[k], s = eco.table.site[id], a = nav.anchor(id, body);
    scoreBuf[k] = -Infinity;
    if (!isFood(id) || a < 0 || nav.depthAt(room, a, step) >= 0) continue;
    const b = eco.biomass[room * MAX_SITES + s];
    if (b < STUD.MOVE_B) continue;
    if (climb && crust >= 0 && Math.floor(a / COLS) >= crust) continue;
    scoreBuf[k] = b / (1 + eco.counts[id * SPECIES_COUNT + sp]) + (eco.uncovered(room, s) < 30 ? 0.25 : 0);
  }
  for (let k = 0; k < ids.length; k++) {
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
        for (let m = 0; m < ids.length; m++) {
          const t = nav.anchor(ids[m], body);
          if (t < 0 || nav.depthAt(room, t, step) >= 0) continue;
          const d = Math.abs((t % COLS) - ax) + Math.abs(Math.floor(t / COLS) - ay);
          if (d < bd) { bd = d; dest = ids[m]; }
        }
        if (dest < 0) {
          for (let m = 0; m < ids.length; m++) {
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
        if (dest >= 0 && rng.chance(Math.min(1, (dt * n) / Math.max(2, (bd * TILE) / 3)))) {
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
      const below = climb && (crust >= 0 ? row >= crust : true);
      let dest = -1, destCost = Infinity;
      const lt = nav.local(id, body, step);
      if (below) {
        // the knock: creep above the crust (in the bottom row, up toward the highest node)
        let bestRow = crust >= 0 ? crust : row;
        for (let m = 0; m < ids.length; m++) {
          const t = nav.anchor(ids[m], body);
          if (t < 0 || lt[m] === Infinity || nav.depthAt(room, t, step) >= 0) continue;
          const ry = Math.floor(t / COLS);
          if (ry < bestRow || (ry === bestRow && dest >= 0 && lt[m] < destCost)) { bestRow = ry; dest = ids[m]; destCost = lt[m]; }
        }
      } else {
        const s = eco.table.site[id];
        const b = s >= 0 ? eco.biomass[room * MAX_SITES + s] : 0;
        const food = isFood(id) && b >= STUD.MOVE_B && !eco.siteWet(room, s);
        anchorPx(nav, id, body, pxBuf);
        const fall = eco.fallFood(room, pxBuf[0], pxBuf[1], STUD.LURE_PX);
        // the share of its time a Stud at this node grazes: what keeps its reserve up
        const g = over && (k & 1) === 0 ? 0 : clamp01((1 - R) / 0.3);
        if (food) {
          const want = n * g * BITE.GRAZE * dt;
          const took = eco.graze(room, s, want);
          R += (want > 0 ? took / want : 0) * g * BITE.RESTORE * b * dt;
        } else if (fall > 0) {
          R += g * BITE.RESTORE * fall * dt;
        }
        // a better site within reach
        const here = food ? b / n : fall > 0 ? fall : -1;
        let best = here + 0.05;
        for (let m = 0; m < ids.length; m++) {
          if (ids[m] === id || scoreBuf[m] === -Infinity || lt[m] === Infinity) continue;
          const sc = scoreBuf[m] - lt[m] / 200;
          if (sc > best) { best = sc; dest = ids[m]; destCost = lt[m]; }
        }
        if (dest < 0 && !food && fall <= 0 && !climb) {
          // nothing here: the nearest fed site through an exit
          for (const nb of exitRooms(eco, nav, room)) {
            if (full(env, eco, nb)) continue;                    // never into a room at its cap (CREATURES.md 4.1)
            for (const c of eco.table.byRoom[nb]) {
              const sc = eco.table.site[c];
              if (sc < 0 || eco.sites(nb)[sc]?.kind === 'string') continue;
              if (eco.biomass[nb * MAX_SITES + sc] < 0.4) continue;
              const cost = nav.cost(id, c, body, step);
              if (cost < destCost) { destCost = cost; dest = c; }
            }
          }
        }
        // bud
        if (food && R > 0.9 && b > 0.6 && !dir.noBreed[sp] && rng.chance((dt * n) / STUD.BUD_S)) {
          const [, cap] = roomRange(env.world.def, room, sp);
          if (dir.roomTotal(env, eco, room, sp) < cap && dir.total(env, eco, sp) < dir.clampMax[sp]) {
            eco.counts[ci] = n + 1;
            R = (R * n + 0.5) / (n + 1) - 0.1;
            n += 1;
            eco.log.push(env.tick, `bud stud in ${rdef?.id} node ${id}`);
          }
        }
      }
      if (dest >= 0 && rng.chance(Math.min(1, (dt * n) / Math.max(2, destCost)))) {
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
      if (rng.chance(Math.min(1, (dt * n) / STUD.STARVE_S))) {
        anchorPx(nav, id, body, pxBuf);
        eco.addCount(room, id, sp, -1);
        env.events.emit({ kind: 'death', id: -1, species: sp, wx: pxBuf[0], wy: pxBuf[1], by: -1 });
        eco.lightFall(pxBuf[0], pxBuf[1], 8);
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
