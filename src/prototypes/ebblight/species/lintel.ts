// Lintel: the tall wading stalker, a sluice gate in its frame (CREATURES.md 2.4, 0, 1; RULINGS R5a,
// R5c, R6, R7, R10, R11). Owner: species (assignment 13b). Node-safe, erasable syntax, no
// allocation per tick.
//
// Sim body: two hip chunks (r 4, mass 6) bonded at the span (36 to 40 px by seed, stiffness 0.9),
// and two planted feet (kit/gait Foot). store.x is the middle of the beam, store.y the middle of
// the frame (half way from the hips to the feet), so the frame's bounding radius of 52 covers it.
// The feet are sim state: they bear the weight, and the body moves only as they allow.
//
// The walk (one stilt at a time; the body dragged, the legs late). A step is one second:
//   ticks 0-24  the beam is carried forward c px (smoothstep): the hip over the planted foot
//               carries it, and that side rises while the other sinks (a 3 degree tilt);
//   ticks 3-30  the trailing stilt swings (kit stepFeet: lift 3 px, plus half of any step up or
//               down), landing 12 px ahead of its hip; it lands after the beam has stopped;
//   then a hold of 0.5 s (0.8 s stalking) with both pads planted. The beam settles 1 px onto the
//               planted leg and the leaf jolts 1 px with it (the rig).
// c is 12 px (6 stalking), but never more than the planted foot's lead over its hip, so a planted
// pad never trails its hip by more than 12 px (the weight rule; kit holdBack is the backstop).
// Mean speed 12 px/s walking, 6 px/s stalking. Feet plant on floors and gratings (snap 1), step up
// or down at most 15 px, never into water over 45 px. Low ceilings make it duck (hip height 86 down
// to 70); lower than that it does not pass.
//
// The leaf (R11) is one rigid toothed plate: one number `drop` 0..1 slides the whole stamp (six
// tines, the translucent web between them, the scalloped hem) down its guides along the beam's
// own down-normal, so a tilted beam tilts the plate. No per-tooth motion, no sway, no reaching.
// The strike: the pits brighten for 6 ticks and flash twice (4 ticks each, 4 dark between), then
// the leaf drops 0 -> 1 in 6 ticks (46 px) while the beam sinks 20 px (knees out to 9 px); prey
// under the teeth is pinned where it is and eaten there over 2 s; the leaf lifts as a whole;
// 1.5 s of recovery. Reach: 66 px under the standing soffit.
//
// Legs: two-bone IK (kit twoBone). The stilts are drawn at the knee offset the design asks for
// (4.5 px standing, 9 px at full sink, +2 on a swinging leg), so the bone lengths stretch by a few
// per cent between poses (see the deviation in the report: 44 + 46 px bones over 86 px give a
// 13 px knee, which reads as a spider).
//
// Behaviours (store.behaviour): 0 frame, 1 stalk, 2 strike, 3 eat, 4 wade on, 5 roost, 6 come
// down, 7 retreat, 8 sleep. Abstract records use 0, 4, 5, 6, 7, 8.
//
// The three alive details (2.4): (1) on each landing the beam settles 1 px onto the planted leg,
// the leaf jolts 1 px, and a tooth at the line writes a T2 ring; (2) one pit brightens per Float
// in view, then dims (it is counting); (3) on a splash within 100 px it freezes mid-step for half
// a second, then plants its next foot toward the sound. Standing in water, its stilts ring the
// line every 2 to 4 s.
//
// Debug only: the capture scripts may set globalThis.__ebLintel = { id?, goalX?, strike?, hold? }
// to order a walk to a world x, a strike or a hold. It is read here, never written, and is absent
// in play. // CONTRACT: EbDebug has no way to order a creature's behaviour; this stands in for one.
import {
  BODY, COLS, DT, DYN, H, MAP_COLS, P, PHASE, SENSE_EVERY, SPECIES, SPECIES_COUNT, TILE, W, WHO,
  type DrawEnv, type SimEnv, type SpeciesDef,
} from '../contracts';
import { hash2, rnd } from '../core/rng';
import { bond, type Chunk } from '../kit/body';
import { pick } from '../kit/brain';
import { ground, makeFoot, stepFeet, type Foot } from '../kit/gait';
import { twoBone } from '../kit/ik';
import { SCRATCH, capsule, clearTones, dot, line1, poly, rim } from '../kit/raster';
import { aware, driftGhosts, ghostOf, hear, los, makeGhosts, type Ghosts } from '../kit/senses';
import { isEcoEcology, type EcoEcology } from '../eco/growth';
import { anchorPx, isEcoNav, type EcoNav } from '../eco/nav';
import { alarmOf } from './stud';

/** The Lintel's numbers (CREATURES.md 2.4). */
export const LINTEL = {
  HIP_H: 86, DUCK_H: 59, KNEE_MAX: 10, SINK: 20, KNEE: 4.5, KNEE_SINK: 9, KNEE_SWING: 2,
  CARRY: 12, CARRY_STALK: 6, CARRY_T: 24, SWING_AT: 3, SWING_T: 27, HOLD_T: 30, HOLD_STALK: 48,
  LIFT: 3, STEP_MAX: 15, LEVEL: 0.35, DEEP: 45, LEAD: 12, REACH_BACK: 12,
  TELL_T: 22, DROP_T: 6, SINK_T: 9, EAT_S: 2, MISS_HOLD: 12, LIFT_T: 30, RECOVER_S: 1.5, COMMIT_S: 0.4,
  REACH: 66, LEAF0: 12, LEAF1: 34, FURL: 0.12,
  HUNGER_S: 480, STARVE_S: 180, NO_PREY_S: 40, REST_S: 400, SLEEP_S: 120, HEAR_PX: 100,
  D0: 90, CONE_COS: 0.766, SEE_PX: 150, LEAK: 0.15, BACKLIT: 3,
  ARRIVE: 6, CATCH_S: 60, ABS_REACH: 60,
} as const;
/** What a catch restores: hunger taken off (CREATURES.md 4.3 and the plain rules of eco/abstract.ts: a catch sets hunger to 0; round 2 tunes hunters). */
export const CATCH = { FLOAT: 1, PLAYER: 1, TURNKEY: 1 } as const;

const B = { FRAME: 0, STALK: 1, STRIKE: 2, EAT: 3, WADE: 4, ROOST: 5, DOWN: 6, RETREAT: 7, SLEEP: 8 } as const;
const NB = 9;
const HOLD = 30;
const SENSE_DT = SENSE_EVERY * DT;
const R30 = 3;                                   // room index of the roost (r30)

interface LintelSim {
  hipL: Chunk; hipR: Chunk;
  feet: Foot[];
  span: number;
  bx: number;              // beam middle x
  hipH: number;            // hip height over the pads (86, less when ducking)
  sink: number;            // px the beam has sunk (strike)
  drop: number;            // leaf 0..1
  // walking
  stepK: number;           // foot swinging in the present step, -1 none
  stepT: number;           // ticks into the step
  stepC: number;           // carry of this step, px
  stepD: number;           // direction of this step
  bx0: number;
  toX: number; toY: number;
  holdT: number;           // ticks since the last landing (or since it stopped)
  landT: number;           // ticks since the last landing, for the rig
  landK: number;
  freeze: number;          // ticks frozen mid-step (a splash)
  blocked: number;         // seconds since a step was refused, or -1
  // goals
  wantX: number;           // world x it walks toward, NaN to stand
  badGoal: number;         // the last node it could not reach (skipped when it wades on)
  goal: number;            // nav node it walks toward, -1 none
  stalk: boolean;
  // hunting
  ghosts: Ghosts;
  prey: number;            // creature index, or -1
  preyA: number;
  strikeT: number;         // ticks into the strike, -1 none
  liftT: number;           // ticks into the lift, -1 none
  recover: number;         // seconds since the leaf went back up
  sinceCommit: number;
  eatT: number;
  caught: number; caughtSp: number; caughtX: number; caughtY: number;
  noPrey: number;
  count: number;           // Floats in view (alive detail 2)
  soundX: number; soundT: number;
  ppx: number; ppy: number;
  starve: number;
  atRoost: boolean;
  scores: Float32Array;
  heard: Float32Array;
}

interface LintelRig { settle: number; jolt: number; shift: number; shiftT: number; ringT: number; countT: number; shown: number; lastLand: number; ringLand: boolean; ringIdle: boolean }

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (u: number) => { const c = clamp01(u); return c * c * (3 - 2 * c); };
const roomOf = (wx: number, wy: number): number => {
  const c = Math.floor(wx / W), r = Math.floor(wy / H);
  return c < 0 || r < 0 || c >= MAP_COLS || r >= 3 ? -1 : r * MAP_COLS + c;
};
const simOf = (env: SimEnv, i: number): LintelSim | null => (env.store.sim[i] as LintelSim | null) ?? null;

interface Order { id?: number; goalX?: number; strike?: boolean; hold?: boolean }
/** The debug order (capture scripts only); see the header. */
function orderFor(i: number): Order | null {
  const o = (globalThis as { __ebLintel?: Order }).__ebLintel;
  if (!o || typeof o !== 'object') return null;
  if (typeof o.id === 'number' && o.id !== i) return null;
  return o;
}

const pxBuf = new Float32Array(2);
const groups = new Uint8Array(2);                // both stilts in one group: one at a time

/** The floor under (x, y) as the pad row (the floor's top minus 1), NaN if none within maxDrop. */
function padY(env: SimEnv, x: number, y: number, maxDrop: number): number {
  const g = ground(env.world, x, y, maxDrop, WHO.ANIMAL);
  return g === g ? g - 1 : NaN;
}

/** Water over a pad at (x, y): px, 0 when dry. */
function depthAt(env: SimEnv, x: number, y: number): number {
  const d = env.water.depth(x, y);
  return d > 0 ? d : 0;
}

/** The highest hip height (<= HIP_H) the beam has room for over [x0, x1] standing on padY,
 *  or 0 when even ducking it does not fit. */
function headroom(env: SimEnv, x0: number, x1: number, pad: number): number {
  let hBest: number = LINTEL.HIP_H;
  for (let x = x0; x <= x1 + 0.01; x += 4) {
    // the lowest solid above the pad, up to the beam's top when standing
    const ty0 = Math.floor((pad - 30) / TILE), ty1 = Math.floor((pad - LINTEL.HIP_H - 12) / TILE);
    for (let ty = ty0; ty >= ty1; ty--) {
      if (!env.world.solid(Math.floor(x / TILE), ty, WHO.ANIMAL)) continue;
      const ceil = (ty + 1) * TILE;               // bottom of that tile
      const h = pad + 1 - ceil - 11;              // the beam's top (hump 9 px, rim 2) under it
      if (h < hBest) hBest = h;
      break;
    }
  }
  return hBest >= LINTEL.DUCK_H ? Math.min(LINTEL.HIP_H, hBest) : 0;
}

/** Foot k's hip x for a beam at bx. */
const hipX = (s: LintelSim, k: number, bx: number) => bx + (k === 0 ? -0.5 : 0.5) * s.span;

/* ---------- senses ---------- */

/** What the Lintel sees of a point: sight from the soffit pits, looking down (cone +-40 degrees
 *  from vertical, d0 90 px), with the silhouette term: contrast against the light behind the target
 *  (lit water, pale halls), so a dark body over a bright line is seen at zero glow. */
function seeOf(env: SimEnv, s: LintelSim, tx: number, ty: number, glow: number, size: number, speed: number, except: number): number {
  const ex = s.bx, ey = (s.hipL.y + s.hipR.y) * 0.5 + 2;
  const dx = tx - ex, dy = ty - ey;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (dy <= 0 || d > LINTEL.SEE_PX) return 0;      // it never looks up or sideways past 40 degrees
  const c = dy / d;
  const cone = c >= LINTEL.CONE_COS ? 1 : c <= LINTEL.CONE_COS - 0.15 ? 0 : (c - (LINTEL.CONE_COS - 0.15)) / 0.15;
  if (cone <= 0) return 0;
  const light = env.light.at(tx, ty, except);
  const ux = dx / d, uy = dy / d;
  let back = env.light.at(tx + ux * 10, ty + uy * 10, except);
  const line = env.water.surfaceY(tx, ty);
  if (line === line && ty <= line + 3 && ty >= line - 14) back = Math.max(back, env.light.line(tx, ty) * 1.2);
  const contrast = Math.max(0, back - light * 0.6);
  const moving = speed >= 10 ? 1 : speed / 10;
  let st = ((glow + light + LINTEL.BACKLIT * contrast) * size * (0.4 + 0.6 * moving) * cone) / (1 + (d / LINTEL.D0) * (d / LINTEL.D0));
  if (st <= 0) return 0;
  if (!los(env.world, ex, ey, tx, ty, WHO.ANIMAL)) return 0;
  if ((env.water.depth(ex, ey) > 0) !== (env.water.depth(tx, ty) > 0)) st *= 0.5;
  return st;
}

/** The prey's point and whether it sits under the span, inside the leaf's reach. */
function underSpan(s: LintelSim, x: number, y: number): boolean {
  const soffit = (s.hipL.y + s.hipR.y) * 0.5 + s.sink * 0;   // the standing soffit (sink is 0 before a strike)
  return x >= s.hipL.x + 3 && x <= s.hipR.x - 3 && y >= soffit + 8 && y <= soffit + LINTEL.REACH - 2;
}

const seenV = new Float32Array(4), seenX = new Float32Array(4), seenY = new Float32Array(4);
const isPrey = (sp: number) => sp === SPECIES.FLOAT || sp === SPECIES.TURNKEY;

function sense(i: number, env: SimEnv): void {
  const st = env.store, s = simOf(env, i);
  if (!s) return;
  const x = s.bx, room = roomOf(x, st.y[i]);
  if (room < 0) return;
  const tide = env.clock.tide;
  const beh0 = st.behaviour[i];
  // ---- sight: Floats, the player, Turnkeys ----
  driftGhosts(s.ghosts, 0.7);
  let best = -1, bestA = 0, count = 0;
  let newJ = -1, newV = 0, newX = 0, newY = 0;
  seenV.fill(0);
  const p = env.player;
  const pvx = (p.wx - s.ppx) / SENSE_DT, pvy = (p.wy - s.ppy) / SENSE_DT;
  s.ppx = p.wx; s.ppy = p.wy;
  for (let j = 0; j < st.high; j++) {
    if (j === i || !st.alive[j]) continue;
    let tx: number, ty: number, glow: number, size: number, sp: number;
    if (j === 0) {
      if (!p.alive || p.curled) continue;
      tx = p.wx; ty = p.wy; glow = 0.1 + 0.9 * p.glow; size = 1; sp = Math.sqrt(pvx * pvx + pvy * pvy);
    } else {
      if (!st.real[j] || !isPrey(st.species[j])) continue;
      tx = st.x[j]; ty = st.y[j]; glow = st.glow[j];
      const d = env.species.defs[st.species[j]];
      size = Math.min(3, Math.max(0.3, (d ? d.radius : 4) / 6));
      sp = Math.sqrt(st.vx[j] * st.vx[j] + st.vy[j] * st.vy[j]);
    }
    if (Math.abs(tx - x) > LINTEL.SEE_PX) continue;
    const v = seeOf(env, s, tx, ty, glow, size, sp, j);
    if (v > 0 && j > 0 && st.species[j] === SPECIES.FLOAT) count++;
    // the remembered targets learn what they see now; of the rest only the strongest is noticed
    // (two ghost slots: fed every Float of a raft, they would evict each other and nothing would build)
    const q = ghostOf(s.ghosts, j);
    if (q >= 0) { seenV[q] = v; seenX[q] = tx; seenY[q] = ty; }
    else if (v > newV) { newV = v; newJ = j; newX = tx; newY = ty; }
  }
  for (let q = 0; q < s.ghosts.n; q++) {
    const id = s.ghosts.id[q];
    if (id < 0) continue;
    const a = aware(s.ghosts, id, seenV[q], LINTEL.LEAK, seenV[q] > 0 ? seenX[q] : s.ghosts.x[q], seenV[q] > 0 ? seenY[q] : s.ghosts.y[q]);
    if (a > bestA && (id === 0 ? p.alive : st.alive[id] === 1)) { bestA = a; best = id; }
  }
  if (newJ >= 0) {
    const a = aware(s.ghosts, newJ, newV, LINTEL.LEAK, newX, newY);
    if (a > bestA) { bestA = a; best = newJ; }
  }
  s.count = count;
  s.prey = best; s.preyA = bestA;
  if (bestA >= 0.3) s.noPrey = 0;
  // ---- hearing: a splash within 100 px freezes it mid-step, then it turns toward the sound ----
  const heard = hear(env, i, LINTEL.HEAR_PX, s.heard);
  if (heard >= 0.4 && s.strikeT < 0 && s.soundT <= 0) {
    s.soundX = s.heard[0]; s.soundT = 4;
    if (s.stepK >= 0) s.freeze = 30;
    st.facing[i] = s.soundX >= x ? 1 : -1;
  }
  // ---- needs and the ground under it ----
  const dL = depthAt(env, s.feet[0].x, s.feet[0].y - 1), dR = depthAt(env, s.feet[1].x, s.feet[1].y - 1);
  const deep = Math.max(dL, dR) > LINTEL.DEEP;
  let shutter = false;
  for (let j = 1; j < st.high; j++) {
    if (!st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.SHUTTER) continue;
    if (Math.abs(st.x[j] - x) < 80 && env.water.depth(st.x[j], st.y[j]) > LINTEL.DEEP) { shutter = true; break; }
  }
  const alarm = alarmOf(env);
  const ebb = tide.phase === PHASE.EBB;
  const hunger = st.hunger[i];
  // ---- scores ----
  const sc = s.scores;
  sc.fill(NaN);
  sc[B.FRAME] = 0.45;
  const eating = beh0 === B.EAT || beh0 === B.STRIKE;
  if (eating && (s.strikeT >= 0 || s.liftT >= 0 || s.eatT > 0)) sc[beh0] = 9;   // a strike runs to its end
  if (deep || shutter) sc[B.RETREAT] = 5;
  if (alarm) {
    if (tide.phase === PHASE.HIGH_SLACK && s.atRoost && (st.rest[i] > 0.7 || beh0 === B.SLEEP)) sc[B.SLEEP] = 1.2;
    else sc[B.ROOST] = 1;
  } else if (ebb && (beh0 === B.ROOST || beh0 === B.SLEEP || beh0 === B.DOWN || beh0 === B.RETREAT)) {
    sc[B.DOWN] = beh0 === B.DOWN && s.goal < 0 && s.wantX !== s.wantX ? NaN : 1;
  }
  if (best >= 0 && bestA >= 0.7 && hunger > 0.25) {
    sc[B.STALK] = Math.min(1.4, bestA) * hunger + 0.2;
    const px = best === 0 ? p.wx : st.x[best], py = best === 0 ? p.wy : st.y[best];
    if (bestA >= 1 && s.stepK < 0 && underSpan(s, px, py) && s.sinceCommit >= LINTEL.COMMIT_S && s.recover >= LINTEL.RECOVER_S) sc[B.STRIKE] = 2;
  }
  if (s.noPrey >= LINTEL.NO_PREY_S && !alarm) sc[B.WADE] = 0.6;
  if (beh0 === B.WADE && (s.goal >= 0 || s.wantX === s.wantX)) sc[B.WADE] = 0.6;
  // the debug order
  const ord = orderFor(i);
  if (ord) {
    sc.fill(NaN);
    const running = (beh0 === B.STRIKE || beh0 === B.EAT) && (s.strikeT >= 0 || s.liftT >= 0);
    if (running) sc[beh0] = 9;                         // an order never cuts a strike short
    else if (ord.strike) {
      if (s.stepK < 0 && s.recover >= LINTEL.RECOVER_S && s.sinceCommit >= LINTEL.COMMIT_S) sc[B.STRIKE] = 9;
      else sc[B.FRAME] = 9;
    }
    else if (typeof ord.goalX === 'number') sc[B.WADE] = 9;
    else sc[B.FRAME] = 9;
  }
  const beh = pick(sc, NB, beh0, 0.1, eating && sc[beh0] === 9 ? 0 : st.hold[i]);
  if (beh !== beh0) {
    st.behaviour[i] = beh; st.hold[i] = HOLD;
    if (beh === B.STRIKE) startStrike(s, best);
    if (beh === B.WADE) { s.goal = -1; s.wantX = NaN; s.noPrey = 0; }
    if (beh === B.DOWN || beh === B.ROOST || beh === B.RETREAT) { s.goal = -1; s.wantX = NaN; }
  }
  // ---- goals ----
  s.stalk = beh === B.STALK;
  const nav = isEcoNav(env.nav) ? env.nav : null, eco = isEcoEcology(env.eco) ? env.eco : null;
  const groundY = (s.feet[0].y + s.feet[1].y) * 0.5;
  if (ord && typeof ord.goalX === 'number' && !ord.strike) { s.wantX = ord.goalX; s.goal = -1; }
  else if (beh === B.FRAME || beh === B.SLEEP || beh === B.STRIKE || beh === B.EAT) {
    s.wantX = NaN; s.goal = -1;
    // a sound turns the frame toward it by its next step
    if (beh === B.FRAME && s.soundT > 0 && Math.abs(s.soundX - x) > 8) s.wantX = x + Math.sign(s.soundX - x) * 14;
  } else if (beh === B.STALK) {
    const q = ghostOf(s.ghosts, best);
    if (q >= 0) s.wantX = s.ghosts.x[q] + s.ghosts.vx[q] * 1.5;
    s.goal = -1;
  } else if (beh === B.RETREAT && !(nav && eco && nav.highestNode(room, BODY.WADER, nav.step) >= 0)) {
    // toward shallower water, upward: test both sides
    const dl = env.water.depth(x - 30, groundY - 1), dr = env.water.depth(x + 30, groundY - 1);
    const gl = padY(env, x - 30, groundY, 20), gr = padY(env, x + 30, groundY, 20);
    const sl = gl === gl ? (dl > 0 ? dl : 0) : 999, sr = gr === gr ? (dr > 0 ? dr : 0) : 999;
    s.wantX = x + (sl < sr ? -40 : 40); s.goal = -1;
  } else if (nav && eco) {
    if (s.goal < 0 || (beh === B.WADE && s.wantX !== s.wantX)) {
      let g = -1;
      if (beh === B.ROOST) g = roostNode(eco, nav, x, groundY);
      else if (beh === B.DOWN) g = st.home[i] >= 0 ? st.home[i] : wadeNode(env, eco, nav, i, x, groundY, true);
      else if (beh === B.WADE) g = wadeNode(env, eco, nav, i, x, groundY, hunger > 0.4, s.badGoal);
      else if (beh === B.RETREAT) g = nav.highestNode(room, BODY.WADER, nav.step);   // upward, to the room's highest ground it may stand on
      s.goal = g;
    }
    s.wantX = NaN;
    if (s.goal >= 0) {
      const here = nav.nearest(x, groundY - 2, BODY.WADER);
      const next = here >= 0 ? (here === s.goal ? s.goal : nav.nextHop(here, s.goal, BODY.WADER, nav.step)) : -1;
      const tgt = next >= 0 && nav.nodes[next].room === room ? next : s.goal;
      anchorPx(nav, tgt, BODY.WADER, pxBuf);
      const n = nav.nodes[tgt];
      // an exit: walk on through it, past the edge
      s.wantX = n.kind === 'exit' && (n.tx % COLS === 0 || n.tx % COLS === COLS - 1) ? pxBuf[0] + (n.tx % COLS === 0 ? -40 : 40) : pxBuf[0];
      const arrived = tgt === s.goal && Math.abs(pxBuf[0] - x) < LINTEL.ARRIVE + 4;
      if (arrived) {
        if (beh === B.ROOST) s.atRoost = true;
        if (beh === B.DOWN || beh === B.WADE) { st.behaviour[i] = B.FRAME; st.hold[i] = HOLD; }
        // retreating up out of the flood counts as roosting there: it comes down at the ebb
        if (beh === B.RETREAT) { st.behaviour[i] = alarm ? B.ROOST : B.FRAME; st.hold[i] = HOLD; s.atRoost = alarm; }
        s.wantX = NaN; s.goal = -1;
      }
    }
  }
  // a route its body cannot take (a wall too high, a roof too low): give it up and stand
  if (s.blocked >= 2 && !ord) {
    if (s.goal >= 0) s.badGoal = s.goal;
    s.wantX = NaN; s.goal = -1; s.blocked = -1;
    if (beh === B.WADE || beh === B.DOWN) { st.behaviour[i] = B.FRAME; st.hold[i] = HOLD * 4; s.noPrey = 0; }
  }
  if (beh !== B.ROOST && beh !== B.SLEEP) s.atRoost = false;
  // the roost: dark pits, asleep standing
  if (beh === B.SLEEP) { s.wantX = NaN; s.goal = -1; }
}

/** The roost node: r30's Lintel home, else its den, else the highest wader node of the room it is in. */
function roostNode(eco: EcoEcology, nav: EcoNav, x: number, y: number): number {
  const here = nav.nearest(x, y - 2, BODY.WADER);
  if (eco.table.gridded[R30]) {
    let any = -1;
    for (const id of eco.table.byRoom[R30]) {
      if (nav.anchor(id, BODY.WADER) < 0) continue;
      if (eco.table.home[id] === SPECIES.LINTEL) { any = id; break; }
      if (any < 0 || nav.nodes[id].kind === 'den') any = id;
    }
    if (any >= 0 && here >= 0 && nav.cost(here, any, BODY.WADER, nav.step) < Infinity) return any;
  }
  const r = roomOf(x, y);
  return r >= 0 ? nav.highestNode(r, BODY.WADER, nav.step) : -1;
}

/** A pool or a Lintel home on its ground, in its room or the next: near the most Floats when
 *  hungry, else one by its own stream. -1 if none. */
const cand: number[] = [];
const nb: number[] = [];
function wadeNode(env: SimEnv, eco: EcoEcology, nav: EcoNav, i: number, x: number, y: number, hungry: boolean, skip = -1): number {
  const at = nav.nearest(x, y - 2, BODY.WADER);
  if (at < 0) return -1;
  const room = nav.nodes[at].room, step = nav.step;
  cand.length = 0; nb.length = 0;
  nb.push(room);
  for (const id of eco.table.byRoom[room]) { const l = nav.nodes[id].link; if (l >= 0 && !nb.includes(nav.nodes[l].room)) nb.push(nav.nodes[l].room); }
  for (const r of nb) for (const id of eco.table.byRoom[r]) {
    const n = nav.nodes[id];
    if (id === at || id === skip || (n.kind !== 'water' && !(n.kind === 'home' && eco.table.home[id] === SPECIES.LINTEL))) continue;
    const a = nav.anchor(id, BODY.WADER);
    if (a < 0 || !nav.legalTile(n.room, a, BODY.WADER, step) || nav.cost(at, id, BODY.WADER, step) === Infinity) continue;
    anchorPx(nav, id, BODY.WADER, pxBuf);
    if (Math.abs(pxBuf[0] - x) < 20 && n.room === room) continue;
    cand.push(id);
  }
  if (!cand.length) return -1;
  if (hungry) {
    let pickId = -1, most = 0;
    for (const c of cand) {
      const cr = nav.nodes[c].room;
      anchorPx(nav, c, BODY.WADER, pxBuf);
      const cx = pxBuf[0];
      let f = 0;
      for (const id of eco.table.byRoom[cr]) {
        const fc = eco.counts[id * SPECIES_COUNT + SPECIES.FLOAT];
        if (fc <= 0) continue;
        anchorPx(nav, id, BODY.LINE, pxBuf);
        if (Math.abs(pxBuf[0] - cx) <= LINTEL.ABS_REACH) f += fc;
      }
      // the visible room's Floats are individuals, not counts
      const st = env.store;
      for (let j = 1; j < st.high; j++) {
        if (!st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.FLOAT) continue;
        if (roomOf(st.x[j], st.y[j]) === cr && Math.abs(st.x[j] - cx) <= LINTEL.ABS_REACH) f++;
      }
      if (f > most) { most = f; pickId = c; }
    }
    if (pickId >= 0) return pickId;
    // hungry and no rafts anywhere near: back to its own lair rather than into empty water
    const home = env.store.home[i];
    return home >= 0 && home !== at && nav.cost(at, home, BODY.WADER, step) < Infinity ? home : -1;
  }
  return cand[Math.floor(rnd(env.store.rng, i) * cand.length)];
}

/* ---------- the strike ---------- */

function startStrike(s: LintelSim, prey: number): void {
  s.strikeT = 0; s.liftT = -1; s.eatT = 0; s.caught = -1; s.prey = prey;
  s.sinceCommit = 0;
}

/** One tick of the strike: tell, drop, pin, eat, lift. Returns true while it runs. */
function strikeTick(i: number, env: SimEnv, s: LintelSim): boolean {
  const st = env.store;
  if (s.strikeT >= 0) {
    s.strikeT++;
    const t = s.strikeT - LINTEL.TELL_T;
    if (t > 0) {
      s.drop = clamp01(t / LINTEL.DROP_T);
      s.sink = LINTEL.SINK * smooth(t / LINTEL.SINK_T);
    }
    if (t === LINTEL.DROP_T) {
      // the gate is down: what is under the teeth is pinned where it is
      const soffit = (s.hipL.y + s.hipR.y) * 0.5 - s.sink;        // standing soffit (hips include the sink)
      const teeth = soffit + s.sink + LINTEL.LEAF0 + LINTEL.LEAF1;
      env.events.emit({ kind: 'sound', wx: s.bx, wy: teeth, loud: 0.8, tag: 'strike', by: i });
      let hit = -1;
      for (let j = 0; j < st.high; j++) {
        if (j === i || !st.alive[j]) continue;
        let px: number, py: number;
        if (j === 0) { if (!env.player.alive || env.player.curled) continue; px = env.player.wx; py = env.player.wy; }
        else { if (!st.real[j] || !isPrey(st.species[j])) continue; px = st.x[j]; py = st.y[j]; }
        if (px < s.hipL.x + 2 || px > s.hipR.x - 2 || py < soffit + 6 || py > teeth + 2) continue;
        if (hit < 0 || j === s.prey) hit = j;
      }
      if (hit >= 0) {
        s.caught = hit; s.caughtSp = hit === 0 ? SPECIES.PLAYER : st.species[hit];
        s.caughtX = hit === 0 ? env.player.wx : st.x[hit]; s.caughtY = hit === 0 ? env.player.wy : st.y[hit];
        // eaten on the spot (nothing is carried, R7): the body is gone, its pinned shape stays under the leaf
        st.kill(hit, i);
        st.behaviour[i] = B.EAT; st.hold[i] = HOLD;
        s.eatT = LINTEL.EAT_S;
        const k = s.caughtSp === SPECIES.FLOAT ? CATCH.FLOAT : s.caughtSp === SPECIES.PLAYER ? CATCH.PLAYER : CATCH.TURNKEY;
        st.hunger[i] = Math.max(0, st.hunger[i] - k);
        s.starve = 0;
      }
    }
    if (t >= LINTEL.DROP_T) {
      if (s.caught >= 0) { s.eatT -= DT; if (s.eatT <= 0) { s.strikeT = -1; s.liftT = 0; s.eatT = 0; } }
      else if (t >= LINTEL.DROP_T + LINTEL.MISS_HOLD) { s.strikeT = -1; s.liftT = 0; }
    }
    return true;
  }
  if (s.liftT >= 0) {
    s.liftT++;
    // the leaf lifts as a whole; the beam rises a little behind it
    s.drop = 1 - smooth(s.liftT / LINTEL.LIFT_T);
    s.sink = LINTEL.SINK * (1 - smooth((s.liftT - 6) / (LINTEL.LIFT_T + 10)));
    if (s.liftT >= LINTEL.LIFT_T + 16) {
      s.liftT = -1; s.drop = 0; s.sink = 0; s.recover = 0; s.caught = -1;
      st.behaviour[i] = B.FRAME; st.hold[i] = HOLD;
    }
    return true;
  }
  return false;
}

/* ---------- the walk ---------- */

/** Plan a step in direction d (or a square-up with d = 0 toward foot k's hip). False if refused. */
function planStep(env: SimEnv, s: LintelSim, d: number, square: number): boolean {
  const f0 = s.feet[0], f1 = s.feet[1];
  let k: number, c: number, tx: number;
  if (square >= 0) {
    k = square; c = 0; tx = hipX(s, k, s.bx);
    d = tx > s.feet[k].x ? 1 : -1;
  } else {
    // the foot most behind its hip in the walking direction swings
    const o0 = d * (f0.x - hipX(s, 0, s.bx)), o1 = d * (f1.x - hipX(s, 1, s.bx));
    k = o0 < o1 - 0.5 ? 0 : o1 < o0 - 0.5 ? 1 : (d > 0 ? (f0.x < f1.x ? 0 : 1) : (f0.x > f1.x ? 0 : 1));
    const other = k === 0 ? o1 : o0;
    const cmax = s.stalk ? LINTEL.CARRY_STALK : LINTEL.CARRY;
    c = Math.max(0, Math.min(cmax, other + LINTEL.REACH_BACK - cmax));
    // the weight rule: after the carry the planted pad trails its hip by at most REACH_BACK
    c = Math.min(c, Math.max(0, other + LINTEL.REACH_BACK));
    const lead = s.stalk ? LINTEL.CARRY_STALK : LINTEL.LEAD;
    tx = hipX(s, k, s.bx + d * c) + d * lead;
  }
  const f = s.feet[k];
  for (let tries = 0; tries < 2; tries++) {
    const py = padY(env, tx, f.y, LINTEL.STEP_MAX + 6);
    const ok = py === py && Math.abs(py - f.y) <= LINTEL.STEP_MAX && Math.abs(tx - f.x) >= 1
      && depthAt(env, tx, py - 1) <= Math.max(LINTEL.DEEP, depthAt(env, f.x, f.y - 1))
      && !env.world.solidAt(tx, py - 3, WHO.ANIMAL);
    if (ok) {
      // the beam must fit over both pads at the new place
      const bx1 = s.bx + d * c;
      const other = s.feet[1 - k];
      const hh = headroom(env, bx1 - s.span * 0.5 - 4, bx1 + s.span * 0.5 + 4, Math.min(py, other.y));
      if (hh > 0) {
        s.stepK = k; s.stepT = 0; s.stepC = c; s.stepD = d; s.bx0 = s.bx; s.toX = tx; s.toY = py;
        return true;
      }
    }
    // shorter: half the carry and half the reach
    if (square >= 0) break;
    c = Math.floor(c / 2);
    tx = hipX(s, k, s.bx + d * c) + d * Math.floor((s.stalk ? LINTEL.CARRY_STALK : LINTEL.LEAD) / 2);
  }
  return false;
}

function walkTick(env: SimEnv, s: LintelSim, i: number): void {
  const st = env.store;
  if (s.freeze > 0) { s.freeze--; return; }               // frozen mid-step: everything holds
  if (s.stepK >= 0) {
    s.stepT++;
    const u = s.stepT / LINTEL.CARRY_T;
    s.bx = s.bx0 + s.stepD * s.stepC * smooth(u);
    if (s.stepT === LINTEL.SWING_AT) {
      const f = s.feet[s.stepK];
      f.fromX = f.x; f.fromY = f.y; f.toX = s.toX; f.toY = s.toY; f.planted = false; f.t = 0;
    }
  } else {
    s.holdT++;
    const holdNeed = s.stalk ? LINTEL.HOLD_STALK : LINTEL.HOLD_T;
    if (s.holdT >= holdNeed) {
      const want = s.wantX;
      let d = 0;
      if (want === want && Math.abs(want - s.bx) > LINTEL.ARRIVE) d = want > s.bx ? 1 : -1;
      if (d !== 0) {
        if (!planStep(env, s, d, -1)) { if (s.blocked < 0) s.blocked = 0; s.holdT = 0; }
        else { s.blocked = -1; st.facing[i] = d; }
      } else if (s.holdT > 150) {
        // square up: a pad far from under its hip steps back under it
        const o0 = s.feet[0].x - hipX(s, 0, s.bx), o1 = s.feet[1].x - hipX(s, 1, s.bx);
        const k = Math.abs(o0) >= Math.abs(o1) ? 0 : 1;
        if (Math.max(Math.abs(o0), Math.abs(o1)) > 7 && !planStep(env, s, 0, k)) s.holdT = 0;
      }
    }
  }
  // the swinging stilt (kit gait: homes are the planted pads, so it starts nothing by itself)
  for (let k = 0; k < 2; k++) { const f = s.feet[k]; if (f.planted) { f.homeX = f.x; f.homeY = f.y; } else { f.homeX = f.toX; f.homeY = f.toY; } }
  const wasUp = !s.feet[0].planted || !s.feet[1].planted;
  stepFeet(s.feet, groups, 30, 0, 0, env.world, WHO.ANIMAL, LINTEL.SWING_T, 0, LINTEL.LIFT, 1);
  if (wasUp && s.feet[0].planted && s.feet[1].planted) {
    s.landT = 0; s.landK = s.stepK;
    const f = s.feet[s.stepK >= 0 ? s.stepK : 0];
    const d = env.water.depth(f.x, f.y - 1);
    env.events.emit({ kind: 'sound', wx: f.x, wy: f.y, loud: d > 0 ? 0.15 : 0.1, tag: 'step', by: i });
  }
  if (s.stepK >= 0 && s.stepT >= Math.max(LINTEL.CARRY_T, LINTEL.SWING_AT + 1) && s.feet[s.stepK].planted) {
    s.bx = s.bx0 + s.stepD * s.stepC;
    s.stepK = -1; s.holdT = 0;
  }
}

const gyBuf = new Float32Array(2);
/** Hips and the store from the feet, the beam, the sink and the duck. */
function placeBody(env: SimEnv, s: LintelSim, i: number): void {
  const st = env.store;
  let u = 0, k = -1;
  if (s.stepK >= 0) { u = Math.sin(Math.PI * clamp01(s.stepT / LINTEL.CARRY_T)); k = s.stepK; }
  const tiltA = s.stepC > 0 ? 1.2 : 0.4;
  // a swinging leg's pad height runs from one floor to the other over the swing; the beam keeps
  // only LEVEL of the difference between the two pads (stairs tilt it a little, the knees take the rest)
  for (let q = 0; q < 2; q++) { const f = s.feet[q]; gyBuf[q] = f.planted ? f.y : f.fromY + (f.toY - f.fromY) * clamp01(f.t / LINTEL.SWING_T); }
  const mean = (gyBuf[0] + gyBuf[1]) * 0.5;
  for (let q = 0; q < 2; q++) {
    const gy = mean + (gyBuf[q] - mean) * LINTEL.LEVEL;
    const tilt = k < 0 ? 0 : q === k ? tiltA * u : -tiltA * u;
    const c = q === 0 ? s.hipL : s.hipR;
    c.px = c.x; c.py = c.y;
    c.x = hipX(s, q, s.bx);
    c.y = gy + 1 - s.hipH + s.sink + tilt;
  }
  bond(s.hipL, s.hipR, s.span, 0.9);
  const ox = st.x[i];
  st.x[i] = s.bx;
  st.y[i] = (s.hipL.y + s.hipR.y) * 0.5 + 43;
  st.vx[i] = (s.bx - ox) / DT;
  st.vy[i] = 0;
}

function update(i: number, env: SimEnv): void {
  const st = env.store, s = simOf(env, i);
  if (!s) return;
  if (st.hold[i] > 0) st.hold[i]--;
  const beh = st.behaviour[i];
  // needs
  const asleep = beh === B.SLEEP;
  st.hunger[i] = Math.min(1, st.hunger[i] + (DT / LINTEL.HUNGER_S) * (asleep ? 0.5 : 1));
  if (asleep) st.rest[i] = Math.max(0, st.rest[i] - DT / LINTEL.SLEEP_S);
  else st.rest[i] = Math.min(1, st.rest[i] + DT / LINTEL.REST_S);
  st.reserve[i] = 1 - st.hunger[i];
  if (st.hunger[i] >= 1) {
    s.starve += DT;
    if (s.starve >= LINTEL.STARVE_S) { st.kill(i, -1); return; }
  } else s.starve = 0;
  s.sinceCommit += DT; s.recover += DT; s.noPrey += DT;
  if (s.soundT > 0) s.soundT -= DT;
  if (s.blocked >= 0) s.blocked += DT;
  if (s.landT < 1000) s.landT++;
  // a strike in progress owns the body: pads planted, beam still
  const striking = (beh === B.STRIKE || beh === B.EAT || s.strikeT >= 0 || s.liftT >= 0) && strikeTick(i, env, s);
  if (!striking) {
    if (beh === B.STRIKE && s.strikeT < 0 && s.liftT < 0) { st.behaviour[i] = B.FRAME; }
    if (beh !== B.SLEEP) walkTick(env, s, i);
  }
  // duck: hip height eases toward what the roof allows over the beam
  const top = Math.min(s.feet[0].y, s.feet[1].y);
  const room = headroom(env, s.hipL.x - 4, s.hipR.x + 4, top);
  const goalH = room > 0 ? room : LINTEL.DUCK_H;
  s.hipH += (goalH - s.hipH) * 0.08;
  placeBody(env, s, i);
  st.glow[i] = 0;                                         // carmine never casts light; nothing glows
}

/* ---------- drawing ---------- */

// Tones: K1 mass (beam, legs, pads), K1 tines and hem (no shadow, no rim), the web (THIN, 0.35 of
// what is behind), the unlit K3 top rim, the lit S4 rim (RIM_LIT toward the light above), C2 and
// C1 pits (keep their colour under the line), the pinned catch's dying light.
const T_MASS = 1, T_TINE = 2, T_WEB = 3, T_K3 = 4, T_LIT = 5, T_PIT = 6, T_PITDIM = 7, T_PITHOT = 8, T_CATCH = 9, T_CATCHLIT = 10;
const RAMP = new Uint8Array(11 * 4);
const setTone = (t: number, pal: number, mode: number, param: number, bloom: number) => {
  RAMP[t * 4] = pal + 1; RAMP[t * 4 + 1] = mode; RAMP[t * 4 + 2] = param; RAMP[t * 4 + 3] = bloom;
};
setTone(T_MASS, P.K1, DYN.INK, 0, 0);
setTone(T_TINE, P.K1, DYN.INK | DYN.NO_SHADOW, 0, 0);
setTone(T_WEB, P.K1, DYN.THIN | DYN.NO_SHADOW, 0, 0);
setTone(T_K3, P.K3, DYN.INK, 0, 0);
setTone(T_LIT, P.S4, DYN.RIM_LIT, 13, 0);              // the shaft light sampled 2 px up and a little right
setTone(T_PIT, P.C2, DYN.INK | DYN.KEEP_WET, 0, 0);
setTone(T_PITDIM, P.C1, DYN.INK | DYN.KEEP_WET, 0, 0);
setTone(T_PITHOT, P.C2, DYN.INK | DYN.KEEP_WET, 0, 40);
setTone(T_CATCH, P.K1, DYN.INK, 0, 0);
setTone(T_CATCHLIT, P.E3, DYN.INK | DYN.KEEP_WET, 0, 90);

function animate(i: number, env: DrawEnv): void {
  const st = env.sim.store, s = simOf(env.sim, i);
  if (!s) return;
  let r = st.rig[i] as LintelRig | null;
  if (!r) { r = { settle: 0, jolt: 0, shift: 0, shiftT: 120, ringT: 90, countT: 0, shown: 0, lastLand: 999, ringLand: false, ringIdle: false }; st.rig[i] = r; }
  const cos = env.sim.rng.cosmetic;
  // alive detail 1: on a landing the beam settles 1 px onto the planted leg, the leaf jolts 1 px
  if (s.landT < r.lastLand) { r.settle = 12; r.jolt = 6; r.ringLand = true; }
  r.lastLand = s.landT;
  if (r.settle > 0) r.settle--;
  if (r.jolt > 0) r.jolt--;
  // standing still, it shifts its weight from one stilt to the other every 3 to 5 s
  const still = s.stepK < 0 && s.strikeT < 0 && s.liftT < 0;
  if (still && !env.reducedMotion) {
    if (--r.shiftT <= 0) { r.shift = r.shift === 0 ? (cos.next() < 0.5 ? -1 : 1) : 0; r.shiftT = 180 + Math.floor(cos.next() * 120); }
  } else r.shift = 0;
  // alive detail 2: one pit per Float in view, held a second, then dimming one by one
  if (s.count > r.shown) { r.shown = Math.min(5, s.count); r.countT = 60; }
  else if (r.countT > 0) r.countT--;
  else if (r.shown > 0) { r.shown--; r.countT = 12; }
  if (--r.ringT <= 0) { r.ringIdle = true; r.ringT = 120 + Math.floor(cos.next() * 120); }
}

const knee = new Float32Array(4);
const polyBuf = new Float32Array(32);
const PITS = 5, TINES = 6;
const tineA = new Float32Array(TINES * 2), tineB = new Float32Array(TINES * 2);

/** Two-bone IK at a chosen knee offset: the bone lengths that put the knee `k` px off the line at
 *  44 / 90 of the way down, then the kit's closed form. Writes knee (0, 1) and the foot (2, 3). */
function leg(hx: number, hy: number, fx: number, fy: number, k: number, side: 1 | -1): void {
  const dx = fx - hx, dy = fy - hy, d = Math.sqrt(dx * dx + dy * dy);
  const p = d * (44 / 90);
  const a = Math.sqrt(p * p + k * k), b = Math.sqrt((d - p) * (d - p) + k * k);
  twoBone(hx, hy, fx, fy, a, b, side, knee);
}

function draw(i: number, env: DrawEnv): void {
  const st = env.sim.store, s = simOf(env.sim, i);
  if (!s) return;
  const r = st.rig[i] as LintelRig | null;
  const beh = st.behaviour[i];
  const t = SCRATCH;
  const bxr = Math.round(s.bx);
  clearTones(t, 104, 124, bxr - 52, Math.round(Math.min(s.hipL.y, s.hipR.y)) - 16);
  // the beam: hips with the rig's settle and idle weight shift
  let lx = s.hipL.x, ly = s.hipL.y, rx = s.hipR.x, ry = s.hipR.y;
  if (r && !env.reducedMotion) {
    if (r.settle > 0 && s.landK >= 0) { const v = r.settle > 6 ? 1 : 0.5; if (s.landK === 0) ly += v; else ry += v; }
    if (r.shift < 0) ly += 1; else if (r.shift > 0) ry += 1;
  }
  const span = Math.sqrt((rx - lx) * (rx - lx) + (ry - ly) * (ry - ly));
  const ux = (rx - lx) / span, uy = (ry - ly) / span;
  const nx = uy, ny = -ux;                                       // up, out of the hump
  const thick = 5, rise = 4;
  // the leaf first (the beam is drawn over its top edge): one rigid plate, `drop` slides it
  const jolt = r && r.jolt > 0 && !env.reducedMotion ? 1 : 0;
  // furled is not flat: it rests a little open, as painted on ref-5 (drop 0.12)
  const length = LINTEL.LEAF0 + LINTEL.LEAF1 * (LINTEL.FURL + (1 - LINTEL.FURL) * s.drop) + jolt;
  const seed = st.seed[i];
  for (let q = 0; q < TINES; q++) {
    const tt = 0.14 + 0.72 * q / (TINES - 1);
    const ax = lx + (rx - lx) * tt, ay = ly + (ry - ly) * tt;
    const ln = length * (0.82 + 0.18 * Math.sin(tt * Math.PI)) * (0.86 + 0.28 * hash2(q, 7, 5 + (seed & 7)));
    tineA[q * 2] = ax; tineA[q * 2 + 1] = ay;
    tineB[q * 2] = ax - nx * ln; tineB[q * 2 + 1] = ay - ny * ln;
  }
  for (let q = 0; q < TINES - 1; q++) {
    const ax = tineA[q * 2], ay = tineA[q * 2 + 1], cx = tineA[q * 2 + 2], cy = tineA[q * 2 + 3];
    const bx = tineB[q * 2], by = tineB[q * 2 + 1], dx = tineB[q * 2 + 2], dy = tineB[q * 2 + 3];
    const hlx = bx + nx * 5, hly = by + ny * 5, hrx = dx + nx * 5, hry = dy + ny * 5;   // hem 5 px above the points
    const mx = (hlx + hrx) * 0.5 + nx * 2.5, my = (hly + hry) * 0.5 + ny * 2.5;      // scallop up between teeth
    polyBuf[0] = ax; polyBuf[1] = ay; polyBuf[2] = cx; polyBuf[3] = cy; polyBuf[4] = hrx; polyBuf[5] = hry;
    polyBuf[6] = mx; polyBuf[7] = my; polyBuf[8] = hlx; polyBuf[9] = hly;
    poly(t, polyBuf, 5, T_WEB);
    line1(t, hlx, hly, mx, my, T_TINE);
    line1(t, mx, my, hrx, hry, T_TINE);
  }
  for (let q = 0; q < TINES; q++) {
    const ax = tineA[q * 2], ay = tineA[q * 2 + 1], bx = tineB[q * 2], by = tineB[q * 2 + 1];
    line1(t, ax, ay, bx, by, T_TINE);
    line1(t, ax + ux, ay + uy, ax + ux + (bx - ax) * 0.45, ay + uy + (by - ay) * 0.45, T_TINE);
  }
  // the legs: thick at the hip, a knee boss, thin below, a 7 x 2 pad
  const kneeOut = LINTEL.KNEE + (LINTEL.KNEE_SINK - LINTEL.KNEE) * (s.sink / LINTEL.SINK);
  for (let q = 0; q < 2; q++) {
    const f = s.feet[q];
    const hx = q === 0 ? lx : rx, hy = q === 0 ? ly : ry;
    const fx = Math.floor(f.x) + 0.5, fy = Math.floor(f.y) + 0.5;
    // a leg shorter than standing (the higher pad on a stair) bends its knee out further
    const dl = Math.sqrt((fx - hx) * (fx - hx) + (fy - 1 - hy) * (fy - 1 - hy));
    // (capped: a wide crouch reads as a spider; past the cap the stilts telescope instead)
    const kOut = Math.min(LINTEL.KNEE_MAX, kneeOut + Math.max(0, s.hipH - s.sink - dl) * 0.8
      + (f.planted ? 0 : LINTEL.KNEE_SWING * Math.sin(Math.PI * clamp01(f.t / LINTEL.SWING_T))));
    leg(hx, hy, fx, fy - 1, kOut, q === 0 ? 1 : -1);
    const kx = knee[0], ky = knee[1];
    capsule(t, hx, hy, kx, ky, 2.8, 2.0, T_MASS);
    capsule(t, kx, ky, kx, ky, 2.7, 2.7, T_MASS);
    capsule(t, kx, ky, fx, fy - 1, 1.8, 1.3, T_MASS);
    const pxl = Math.floor(f.x), pyl = Math.floor(f.y);
    for (let yy = pyl - 1; yy <= pyl; yy++) for (let xx = pxl - 3; xx <= pxl + 3; xx++) dot(t, xx, yy, T_MASS);
  }
  // the beam: straight soffit, humped back, a boss at each hip, notched every seventh of the span
  let n = 0;
  for (let q = 0; q <= 10; q++) {
    const tt = -0.08 + 1.16 * q / 10, tc = clamp01(tt);
    const off = rise * Math.pow(Math.sin(tc * Math.PI), 0.7) + thick;
    polyBuf[n++] = lx + ux * span * tt + nx * off; polyBuf[n++] = ly + uy * span * tt + ny * off;
  }
  polyBuf[n++] = lx + ux * span * 1.08 - nx; polyBuf[n++] = ly + uy * span * 1.08 - ny;
  polyBuf[n++] = lx - ux * span * 0.08 - nx; polyBuf[n++] = ly - uy * span * 0.08 - ny;
  poly(t, polyBuf, n / 2, T_MASS);
  capsule(t, lx, ly, lx, ly, 4.2, 4.2, T_MASS);
  capsule(t, rx, ry, rx, ry, 4.2, 4.2, T_MASS);
  for (let q = 1; q < 7; q++) {
    const tt = q / 7, h = rise * Math.pow(Math.sin(tt * Math.PI), 0.7) + thick + 0.4;
    const cx = lx + (rx - lx) * tt + nx * h, cy = ly + (ry - ly) * tt + ny * h;
    capsule(t, cx, cy, cx, cy, 1.25, 1.25, 0);
  }
  // rims: the lit S4 edge where the shaft reaches it, the unlit K3 one where it does not (broken)
  rim(t, T_MASS, T_LIT, 0, -1, 3, 91 + (seed & 3));
  rim(t, T_MASS, T_K3, 0, -1, 0, 93);
  // the pits along the soffit: dark asleep, C1 at rest, C2 aware, the tell, the count
  const asleep = beh === B.SLEEP;
  if (!asleep) {
    const aware7 = s.preyA >= 0.7;
    let hot = aware7 ? PITS : 0;
    let flash = false;
    if (s.strikeT >= 0) {
      const tt = s.strikeT;
      // brighten 6 ticks (one pit after another), then two flashes of 4 ticks, 4 dark between
      if (tt < 6) hot = Math.min(PITS, 1 + Math.floor(tt * PITS / 6));
      else if (tt < 10) hot = 0;
      else if (tt < 14) { hot = PITS; flash = true; }
      else if (tt < 18) hot = 0;
      else if (tt < LINTEL.TELL_T) { hot = PITS; flash = true; }
      else hot = PITS;
    } else if (r && r.shown > hot) hot = r.shown;
    for (let q = 0; q < PITS; q++) {
      const tt = 0.2 + 0.6 * q / (PITS - 1);
      const px = Math.round(lx + (rx - lx) * tt), py = Math.round(ly + (ry - ly) * tt);
      // counting lights the pits from the middle outward
      const order = q === 2 ? 0 : q === 1 ? 1 : q === 3 ? 2 : q === 0 ? 3 : 4;
      const lit = order < hot;
      dot(t, px, py, lit ? (flash ? T_PITHOT : T_PIT) : T_PITDIM);
      dot(t, px, py + 1, T_PITDIM);
    }
  }
  // the catch, pinned where it was under the teeth, its light going out
  if (s.caught >= 0 && s.eatT > 0) {
    const cx = Math.floor(s.caughtX), cy = Math.floor(s.caughtY);
    const big = s.caughtSp === SPECIES.PLAYER;
    for (let yy = -1; yy <= 1; yy++) for (let xx = big ? -4 : -3; xx <= (big ? 4 : 3); xx++) if (Math.abs(xx) + Math.abs(yy) < (big ? 5 : 4)) dot(t, cx + xx, cy + yy, T_CATCH);
    if (s.eatT > LINTEL.EAT_S * 0.35 && (s.eatT > LINTEL.EAT_S * 0.7 || ((env.sim.tick >> 2) & 1) === 0)) dot(t, cx, cy - 1, T_CATCHLIT);
  }
  env.layer.blit(t.data, t.w, t.h, t.ox, t.oy, false, RAMP);
  // rings where the stilts break the line: on a landing, every 2 to 4 s standing, and where a
  // tooth at the line touches it (alive detail 1)
  if (r && (r.ringLand || r.ringIdle)) {
    const w = env.sim.water;
    for (let q = 0; q < 2; q++) {
      const f = s.feet[q];
      const ln = w.surfaceY(f.x, f.y - 1);
      if (!(ln === ln) || ln >= f.y - 1 || ln < f.y - LINTEL.HIP_H) continue;
      if ((r.ringLand && q === s.landK) || (r.ringIdle && f.planted)) { w.ringAt(f.x - 2, ln); w.ringAt(f.x + 2, ln); }
    }
    if (r.ringLand) {
      for (let q = 0; q < TINES; q++) {
        const bx = tineB[q * 2], by = tineB[q * 2 + 1];
        const ln = w.surfaceY(bx, by);
        if (ln === ln && Math.abs(by - ln) <= 1.5) { w.ringAt(bx, ln); break; }
      }
    }
    r.ringLand = false; r.ringIdle = false;
  }
}

/* ---------- real <-> abstract ---------- */

function enter(i: number, env: SimEnv): void {
  const st = env.store;
  const x = st.x[i];
  // its ground: the floor under the record's point (an anchor just over a floor, or the frame's middle)
  let pad = padY(env, x, st.y[i], 120);
  if (!(pad === pad)) pad = padY(env, x, st.y[i] - 40, 160);
  if (!(pad === pad)) pad = st.y[i] + 2;
  const span = 36 + (st.seed[i] % 5);
  const sim: LintelSim = {
    hipL: { x: x - span / 2, y: pad + 1 - LINTEL.HIP_H, px: x - span / 2, py: pad + 1 - LINTEL.HIP_H, r: 4, m: 6 },
    hipR: { x: x + span / 2, y: pad + 1 - LINTEL.HIP_H, px: x + span / 2, py: pad + 1 - LINTEL.HIP_H, r: 4, m: 6 },
    feet: [], span, bx: x, hipH: LINTEL.HIP_H, sink: 0, drop: 0,
    stepK: -1, stepT: 0, stepC: 0, stepD: 0, bx0: x, toX: x, toY: pad, holdT: 0, landT: 999, landK: -1, freeze: 0, blocked: -1,
    wantX: NaN, goal: -1, badGoal: -1, stalk: false,
    ghosts: makeGhosts(2), prey: -1, preyA: 0, strikeT: -1, liftT: -1, recover: 9, sinceCommit: 9, eatT: 0,
    caught: -1, caughtSp: 0, caughtX: 0, caughtY: 0, noPrey: (st.seed[i] >>> 8) / 16777216 * 20,
    count: 0, soundX: x, soundT: 0, ppx: env.player.wx, ppy: env.player.wy, starve: 0, atRoost: false,
    scores: new Float32Array(NB), heard: new Float32Array(2),
  };
  for (let k = 0; k < 2; k++) {
    const fx = x + (k === 0 ? -0.5 : 0.5) * span;
    const py = padY(env, fx, pad, 30);
    sim.feet.push(makeFoot(fx, py === py ? py : pad));
  }
  const hh = headroom(env, x - span / 2 - 4, x + span / 2 + 4, Math.min(sim.feet[0].y, sim.feet[1].y));
  sim.hipH = hh > 0 ? hh : LINTEL.DUCK_H;
  st.sim[i] = sim;
  st.rig[i] = null;
  if (st.home[i] < 0) st.home[i] = env.nav.nearest(x, pad - 2, BODY.WADER);   // its lair: where it was first met
  const b = st.behaviour[i];
  st.behaviour[i] = b === B.ROOST || b === B.DOWN || b === B.SLEEP || b === B.WADE || b === B.RETREAT ? b : B.FRAME;
  st.hold[i] = 0;
  st.vx[i] = 0; st.vy[i] = 0;
  placeBody(env, sim, i);
}

function leave(i: number, env: SimEnv): void {
  const st = env.store, s = simOf(env, i);
  if (s) {
    // the record stands on its ground: the floor's top, 2.5 px up (a nav anchor's centre)
    st.y[i] = Math.max(s.feet[0].y, s.feet[1].y) - 1.5;
    st.x[i] = s.bx;
    if (st.behaviour[i] === B.STRIKE || st.behaviour[i] === B.EAT || st.behaviour[i] === B.STALK) st.behaviour[i] = B.FRAME;
  }
  st.node[i] = env.nav.nearest(st.x[i], st.y[i], BODY.WADER);
  st.timer[i] = 0;
  st.target[i] = -1;
  st.sim[i] = null; st.rig[i] = null;
}

/** The abstract record (CREATURES.md 2.4 "Off-screen"): individual on nodes of its ground; each
 *  tide step re-plans its route. From the knock to high slack's end it walks to the r30 roost and
 *  sleeps there through high slack; at the ebb it comes down to its lair; with no prey for 40 s it
 *  wades on; water over 45 px sends it to shallower ground; at a pool node with Floats within
 *  60 px, one catch per 60 s when hungry. Starves 180 s at full hunger. */
function abstractStep(i: number, env: SimEnv, dt: number): void {
  if (!isEcoEcology(env.eco) || !isEcoNav(env.nav)) return;
  const st = env.store, eco = env.eco, nav = env.nav, body = BODY.WADER, step = nav.step;
  if (st.node[i] < 0) st.node[i] = nav.nearest(st.x[i], st.y[i], body);
  if (st.node[i] < 0) return;
  if (st.home[i] < 0) st.home[i] = st.node[i];
  const tide = env.clock.tide;
  const beh0 = st.behaviour[i];
  // needs
  const asleep = beh0 === B.SLEEP;
  st.hunger[i] = Math.min(1, st.hunger[i] + (dt / LINTEL.HUNGER_S) * (asleep ? 0.5 : 1));
  st.reserve[i] = 1 - st.hunger[i];
  if (st.hunger[i] >= 1) {
    st.fear[i] += dt;                                  // the abstract starvation clock
    if (st.fear[i] >= LINTEL.STARVE_S) { st.kill(i, -1); return; }
  } else st.fear[i] = 0;
  if (asleep) st.rest[i] = Math.max(0, st.rest[i] - dt / LINTEL.SLEEP_S);
  else st.rest[i] = Math.min(1, st.rest[i] + dt / LINTEL.REST_S);
  // travel: arrive at the node it set out for
  if (st.timer[i] > 0) {
    st.timer[i] -= dt;
    if (st.timer[i] > 0) return;
    const from = roomOf(st.x[i], st.y[i]);
    anchorPx(nav, st.node[i], body, pxBuf);
    st.x[i] = pxBuf[0]; st.y[i] = pxBuf[1];
    const to = nav.nodes[st.node[i]].room;
    if (from !== to && from >= 0) eco.log.push(env.tick, `migrate lintel #${i} ${env.world.def.rooms[from]?.id} -> ${env.world.def.rooms[to]?.id}`);
  }
  const at = st.node[i], room = nav.nodes[at].room;
  const a = nav.anchor(at, body);
  const depth = a >= 0 ? nav.depthAt(room, a, step) : -1;
  const alarm = alarmOf(env);
  let beh: number = B.FRAME, goal = -1;
  if (depth > LINTEL.DEEP || (a >= 0 && !nav.legalTile(room, a, body, step))) {
    beh = B.RETREAT;
    const lt = nav.local(at, body, step), ids = eco.table.byRoom[room];
    let bd = Infinity;
    for (let m = 0; m < ids.length; m++) {
      const tt = nav.anchor(ids[m], body);
      if (tt < 0 || ids[m] === at || !nav.legalTile(room, tt, body, step)) continue;
      const c = lt[m] === Infinity ? 1e6 + Math.abs(nav.nodes[ids[m]].ty - nav.nodes[at].ty) : lt[m];
      if (c < bd) { bd = c; goal = ids[m]; }
    }
  } else if (alarm) {
    anchorPx(nav, at, body, pxBuf);
    const roost = roostNode(eco, nav, pxBuf[0], pxBuf[1] + 2);
    if (roost === at || roost < 0) beh = tide.phase === PHASE.HIGH_SLACK && (st.rest[i] > 0.7 || beh0 === B.SLEEP) ? B.SLEEP : B.ROOST;
    else { beh = B.ROOST; goal = roost; }
  } else if (tide.phase === PHASE.EBB && (beh0 === B.ROOST || beh0 === B.SLEEP || beh0 === B.RETREAT || (beh0 === B.DOWN && st.target[i] >= 0 && st.target[i] !== at))) {
    // come down within 20 s of the ebb: to its lair, or hungry, after the rafts
    beh = B.DOWN;
    if (beh0 !== B.DOWN) {
      anchorPx(nav, at, body, pxBuf);
      st.target[i] = st.hunger[i] >= 0.4 ? wadeNode(env, eco, nav, i, pxBuf[0], pxBuf[1] + 2, true) : st.home[i];
      if (st.target[i] < 0) st.target[i] = st.home[i];
    }
    goal = st.target[i];
  } else {
    // frame here: a catch when Floats come within reach of the pool
    anchorPx(nav, at, body, pxBuf);
    const lx = pxBuf[0], ly = pxBuf[1];
    let prey = -1, most = 0;
    for (const id of eco.table.byRoom[room]) {
      const c = eco.counts[id * SPECIES_COUNT + SPECIES.FLOAT];
      if (c <= 0) continue;
      anchorPx(nav, id, BODY.LINE, pxBuf);
      if (Math.abs(pxBuf[0] - lx) > LINTEL.ABS_REACH || Math.abs(pxBuf[1] - ly) > LINTEL.REACH) continue;
      if (c > most) { most = c; prey = id; }
    }
    if (prey >= 0 && st.hunger[i] >= 0.4 && rnd(st.rng, i) < dt / LINTEL.CATCH_S) {
      anchorPx(nav, prey, BODY.LINE, pxBuf);
      eco.addCount(room, prey, SPECIES.FLOAT, -1);
      env.events.emit({ kind: 'death', id: -1, species: SPECIES.FLOAT, wx: pxBuf[0], wy: pxBuf[1], by: i });
      st.hunger[i] = Math.max(0, st.hunger[i] - CATCH.FLOAT);
    }
    // abstract records keep the "no prey seen" clock in vx (they do not move between nodes by it)
    st.vx[i] = prey >= 0 ? 0 : st.vx[i] + dt;
    if (beh0 === B.WADE && st.target[i] >= 0 && st.target[i] !== at) { beh = B.WADE; goal = st.target[i]; }
    else if (st.vx[i] >= LINTEL.NO_PREY_S) {
      anchorPx(nav, at, body, pxBuf);
      goal = wadeNode(env, eco, nav, i, pxBuf[0], pxBuf[1] + 2, st.hunger[i] >= 0.4);
      if (goal >= 0) { beh = B.WADE; st.target[i] = goal; }
      st.vx[i] = 0;
    }
  }
  st.behaviour[i] = beh;
  if (beh !== B.WADE && beh !== B.DOWN) st.target[i] = -1;
  if (goal < 0 || goal === at) { if (beh === B.WADE || beh === B.DOWN) { st.behaviour[i] = B.FRAME; st.target[i] = -1; } return; }
  const next = nav.nextHop(at, goal, body, step);
  if (next < 0) { if (beh === B.WADE || beh === B.DOWN) { st.behaviour[i] = B.FRAME; st.target[i] = -1; } return; }
  st.timer[i] = Math.max(dt, nav.cost(at, next, body, step));
  st.node[i] = next;
}

export const def: SpeciesDef = {
  id: SPECIES.LINTEL,
  name: 'lintel',
  body: BODY.WADER,
  radius: 58,
  drawOrder: 10,             // in front of the wall's Studs, behind the Floats on the line
  counted: false,
  enter, sense, update, animate, draw, abstractStep, leave,
};

