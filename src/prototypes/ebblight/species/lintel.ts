// Lintel: the tall wading stalker, a sluice gate in its frame (CREATURES.md 2.4, 0, 1; RULINGS R5a,
// R5c, R6, R7, R10, R11). Owner: species (assignment 13b). Node-safe, erasable syntax, no
// allocation per tick.
//
// Sim body: two hip chunks (r 4, mass 6) bonded at the span (36 to 40 px by seed, stiffness 0.9),
// and two planted feet (kit/gait Foot). store.x is the middle of the beam, store.y the middle of
// the frame (half way from the hips to the feet), so the frame's bounding radius of 52 covers it.
// The feet are sim state: they bear the weight, and the body moves only as they allow.
//
// The walk (one stilt at a time; the body dragged, the legs late; MOTION.md 3.4). A step is one second:
//   ticks 0-12  anticipation: the beam is drawn 1 px back and 1 px lower over the leg that will
//               carry it (the rig's draw offset; s.bx holds, the pads stay planted);
//   ticks 12-36 the beam is carried forward c px (smoothstep): the hip over the planted foot
//               carries it, and that side rises while the other sinks (a 3 degree tilt);
//   ticks 15-42 the trailing stilt swings (kit stepFeet: lift 3 px, plus half of any step up or
//               down), landing 12 px ahead of its hip; it lands 6 ticks after the beam has stopped;
//   then a hold of 18 ticks (36 stalking) with both pads planted, so both pads stand from t42 to
//               t15 of the next step. The beam settles 1 px onto the planted leg and the leaf jolts
//               1 px with it (the rig). At every hold the loaded leg's knee is 1 px straighter than
//               the other's, so the two stilts are never mirror images (the rig).
// c is 12 px (6 stalking), but never more than the planted foot's lead over its hip, so a planted
// pad never trails its hip by more than 12 px (the weight rule; kit holdBack is the backstop).
// Mean speed 12 px/s walking, 6 px/s stalking. Feet plant on floors and gratings (snap 1), step up
// or down at most 15 px, never into water over 45 px. Low ceilings make it duck (hip height 86 down
// to DUCK_H 59); on a stair under a low roof it stoops to STOOP_H 50 for those steps (polish: r21's
// kerb under the ledge); lower than that it does not pass. The beam's room is measured as placeBody
// levels it between the two pads (beamRoom).
//
// The comb (R11, R12; round 2 polish) is one rigid toothed plate of fixed size, nearly stilt to
// stilt: six tines on a head rail, the web between them filled all the way down to one straight K1
// hem with a 2 px sag to the middle (THIN, 0.35 of what is behind), a 3 px tooth under each tine
// (one a px longer, by seed) and a 1 px tooth half way between, in every pose. At rest it hangs 30 px below the soffit, as ref-1 paints it. It is drawn as one stamp in
// whole pixels, moved only by whole-pixel translation, so no tooth ever moves or grows on its own.
// The stilts are its guides: the strike slides the whole comb straight down them (SLIDE px, steady)
// while the beam sinks on its knees, and the lift slides it back up.
//
// The strike (MOTION.md 3.4, RULINGS R12, R13): the tell is 28 ticks. t0-5 the pits brighten one
// after another (light first); t6-11 the first flash (pits 2 px tall), a ring at each stilt on t6,
// the plate's hem shadow darkens the line under it from t6, the beam rises 2 px on straightening
// knees (t6-16, the left hip a tick ahead of the right) and holds; t12-17 dark; t18-23 the second
// flash, a ring at each stilt on t18; t24-27 steady. Drop: t28-34 the comb slides SLIDE px at a
// steady rate and stops dead (1 px past for 2 ticks, then back); the beam sinks 22 px (from +2) on
// its knees t28-37. The hit test runs on t34, when the slide is complete, against the full reach:
// the standing soffit + SINK + HANG + SLIDE = 70 px, so the comb reaches the line in its own pool
// (15 to 45 px of water). Prey under the teeth is pinned and eaten there over 2 s; then the lift:
// 12 ticks of dip (the beam 1 px lower), 30 ticks of steady rise, a 1 px stop past rest, drips from
// the tips that ring the line, 1.5 s of recovery. A Lintel never begins a strike within 8 s of its
// last (R13): commit and hold, not a jackhammer.
//
// The tide (R13, EB1): from the knock until the ebb a Lintel walks its route to the roost in r30
// (r11, r21, r31's stair, r30; nav.roosts) and stands there through the flood, asleep at high slack;
// from the ebb it walks back to its lair (store.home). Where the roost cannot be reached it keeps
// round 1's retreat to the highest ground of its room. A record never walks into the visible room
// while another Lintel is shown there: it waits at the link.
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
// Debug only: a capture script may order a walk to a world x, a strike or a hold through
// `__eb.order(id, { goalX?, strike?, hold? })` (EbDebug -> Sim.order -> CreatureStore.order[id]).
// The order is read in sense(), never written here, and is null in play.
import {
  BODY, COLS, DT, DYN, H, MAP_COLS, P, PHASE, ROWS, SENSE_EVERY, SPECIES, SPECIES_COUNT, TILE, TILE_ID, TRACK, W, WHO,
  type CreatureOrder, type DrawEnv, type Ecology, type Nav, type SimEnv, type SpeciesDef,
} from '../contracts';
import { hash2, rnd } from '../core/rng';
import { bond, type Chunk } from '../kit/body';
import { pick } from '../kit/brain';
import { ground, makeFoot, padLanding, stepFeet, type Foot } from '../kit/gait';
import { twoBone } from '../kit/ik';
import { CAP, SCRATCH, capsuleV, clearTones, dot, poly, rimBox, type Tones } from '../kit/raster';
import { aware, driftGhosts, ghostOf, listen, los, makeEar, makeGhosts, type Ear, type Ghosts } from '../kit/senses';

/** The Lintel's numbers (CREATURES.md 2.4). */
export const LINTEL = {
  HIP_H: 86, DUCK_H: 59, STOOP_H: 50, KNEE_MAX: 10, SINK: 20, KNEE: 4.5, KNEE_SINK: 9, KNEE_SWING: 2, KNEE_LOAD: 1.25,
  CARRY: 12, CARRY_STALK: 6, STEP_ANT: 12, CARRY_T: 24, SWING_AT: 15, SWING_T: 28, HOLD_T: 18, HOLD_STALK: 36,
  // round 3 (EB3, R16: home by the start of low slack): on its way home down the route it holds 6
  // ticks between steps, not 18 (R14 9: holds are what a hurry shortens), a 48-tick step: 15 px/s.
  // The abstract record keeps the same pace (HOME_PACE of the nav's 12 px/s travel time)
  HOLD_HOME: 6, HOME_PACE: 0.8,
  // (SWING_T 28, round 3: the kit counts the swing's first tick as 1, so 27 landed the pad on t41
  // and the beam's drop on t41 against MOTION 3.4's t42 and t43: CM5)
  // round 3 (CM5, R16): the duck is one 30-tick smooth move (DUCK_T for the full 27 px, a shorter
  // move in proportion, never under DUCK_MIN); differences under DUCK_EASE px still ease as before
  DUCK_T: 30, DUCK_MIN: 8, DUCK_EASE: 3,
  LIFT: 3, STEP_MAX: 15, LEVEL: 0.35, DEEP: 45, LEAD: 12, REACH_BACK: 12, GAP_REACH: 20, CLIMB_MAX: 30, PAD_SPREAD: 36,
  TELL_T: 28, DROP_T: 6, SINK_T: 6, EAT_S: 2, MISS_HOLD: 12, LIFT_ANT: 12, LIFT_T: 30, RECOVER_S: 1.5, GAP_S: 8,
  RISE: 2, RISE_AT: 6, RISE_T: 10, FLASH1: 6, FLASH2: 18, FLASH_T: 6,
  HANG: 30, SLIDE: 20, HEM: 3, REACH: 70,            // REACH = SINK + HANG + SLIDE: the teeth under the standing soffit, struck
  // R13's economy: hunger runs 0 -> 1 in 1440 s (5.3 tides), so one catch (hunger to 0) feeds it two
  // tides (HUNGRY 0.3 is 432 s away: it skips the next low slack and hunts at the one after; R15
  // polish: at 0.375 the second low slack came a few seconds too soon) and it starves only after six
  // tides without one (1440 + 180 s)
  HUNGER_S: 1440, STARVE_S: 180, NO_PREY_S: 40, NO_PREY_HUNGRY_S: 8, HUNGRY: 0.3, REST_S: 400, SLEEP_S: 120, HEAR_PX: 100,
  D0: 90, CONE_COS: 0.766, SEE_PX: 150, LEAK: 0.15, BACKLIT: 3,
  CAUGHT_PX: 10,                              // R15: prey within this of the comb's middle when it lands is caught
  AIM_PX: 10,                                 // R15: it commits with its prey this near the comb's middle
  // CATCH_S: the watched rate (R13, R15): with the tell answered, r11 held in view gave 19 catches
  // in 486 s of hungry hunting time with a Float within ABS_REACH of the beam (seeds 1-3, 20 tides,
  // polish-Eco1 watch2.mjs): one catch per 25 s. Round 2's 10 s was the rate before prey darted.
  // Round 3 (EB3): with the lair hunted and a fleeing Float free to close on a raft-mate (R15's
  // misses), r11 held in view gave 11 catches in 968 s of that time (seeds 1-3, 12 tides each):
  // one per 88 s, and with the rafts closed up 12 in 1143 s (95 s); watched it catches 0.39 a tide
  // and strikes 0.75; unwatched at 88 s the r11 Lintel catches 0.28 a tide (at 25 s: 0.53)
  ARRIVE: 6, CATCH_S: 88, ABS_REACH: 60,
} as const;
/** What a catch restores: hunger taken off (CREATURES.md 4.3 and the plain rules of eco/abstract.ts: a catch sets hunger to 0; round 2 tunes hunters). */
export const CATCH = { FLOAT: 1, PLAYER: 1, TURNKEY: 1 } as const;

const B = { FRAME: 0, STALK: 1, STRIKE: 2, EAT: 3, WADE: 4, ROOST: 5, DOWN: 6, RETREAT: 7, SLEEP: 8 } as const;
const NB = 9;
const HOLD = 30;
const SENSE_DT = SENSE_EVERY * DT;

interface LintelSim {
  hipL: Chunk; hipR: Chunk;
  feet: Foot[];
  span: number;
  bx: number;              // beam middle x
  hipH: number;            // hip height over the pads (86, less when ducking)
  sink: number;            // px the beam has sunk (strike); negative while it rises in the tell
  sinkR: number;           // the same for the right hip (it follows the left by a tick in the tell)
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
  via: number;             // the waypoint (nav node) it was last walking to, -1 none
  climb: number;           // a stair of landings under or over a N or S exit: -1 down, 1 up, 0 none
  wantY: number;           // the pad row of the waypoint it walks to, NaN none
  stalk: boolean;
  homeward: boolean;       // round 3 (EB3): walking home down the route (shorter holds)
  // the duck (round 3, CM5): one smooth move of the hips from dkFrom to dkTo over dkDur ticks; dkT -1 none
  dkFrom: number; dkTo: number; dkT: number; dkDur: number;
  // hunting
  ghosts: Ghosts;
  prey: number;            // creature index, or -1
  preyA: number;
  strikeT: number;         // ticks into the strike, -1 none
  liftT: number;           // ticks into the lift, -1 none
  recover: number;         // seconds since the leaf went back up
  sinceCommit: number;     // seconds since the last strike began (R13: 8 s at least between strikes)
  eatT: number;
  caught: number; caughtSp: number; caughtX: number; caughtY: number;
  noPrey: number;
  count: number;           // Floats in view (alive detail 2)
  soundX: number; soundT: number;
  ppx: number; ppy: number;
  starve: number;
  atRoost: boolean;
  scores: Float32Array;
  // round 3 (EB3): prey it stood over that its comb could not reach (it stood in the shallows, the
  // line too far under its soffit): seconds it has stood so, and the prey it gives up for SKIP_S
  outReach: number; skipPrey: number; skipT: number;
  ear: Ear;                // hearing (R13: every sound in range reaches it; kit/senses listen, from update)
}

interface LintelRig {
  settle: number; jolt: number; shift: number; shiftT: number; ringT: number; countT: number; shown: number; lastLand: number; ringLand: boolean; ringIdle: boolean;
  lastStrikeT: number; lastLiftT: number; ringTell: boolean;   // the tell's rings (t6, t18), seen across frames
  drips: Float32Array; dripN: number;                          // after the lift: x, y, vy per drip
  // Mo2 (MOTION 3.4 duck): the drawn anticipation, the hips 1 px up before the beam ducks under a
  // roof it is walking toward. duckT: ticks into it (-1 none); duckOut: ticks into its release
  duckT: number; duckOut: number; prevBx: number; prevHipH: number; duckUp: number;
  // round 3: the hips' height over the last DUCK_LEAD + 1 ticks (the duck's trailing knee)
  hipLag: Float32Array; lagAt: number;
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (u: number) => { const c = clamp01(u); return c * c * (3 - 2 * c); };
const roomOf = (wx: number, wy: number): number => {
  const c = Math.floor(wx / W), r = Math.floor(wy / H);
  return c < 0 || r < 0 || c >= MAP_COLS || r >= 3 ? -1 : r * MAP_COLS + c;
};
const simOf = (env: SimEnv, i: number): LintelSim | null => (env.store.sim[i] as LintelSim | null) ?? null;

/** The debug order (capture scripts only); see the header. */
const orderFor = (env: SimEnv, i: number): CreatureOrder | null => env.store.order[i] ?? null;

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

/** Polish (the procession's stall on r21's kerb, under the ledge): the highest hip height (<= HIP_H)
 *  the beam has room for at bx with its pads at padL and padR, the beam's height at each x taken as
 *  placeBody levels it (LEVEL of the pads' difference, from hip to hip), not from the higher pad
 *  for the whole span; 0 when even stooping (STOOP_H) it does not fit. A Lintel climbing a stair
 *  whose foot stands under a low roof stoops below DUCK_H for those steps. */
function beamRoom(env: SimEnv, bx: number, span: number, padL: number, padR: number): number {
  const mean = (padL + padR) * 0.5;
  const gL = mean + (padL - mean) * LINTEL.LEVEL, gR = mean + (padR - mean) * LINTEL.LEVEL;
  const x0 = bx - span * 0.5 - 4, x1 = bx + span * 0.5 + 4;
  let hBest: number = LINTEL.HIP_H;
  for (let x = x0; x <= x1 + 0.01; x += 4) {
    const u = clamp01((x - (bx - span * 0.5)) / span);
    const pad = gL + (gR - gL) * u;
    const ty0 = Math.floor((pad - 30) / TILE), ty1 = Math.floor((pad - LINTEL.HIP_H - 12) / TILE);
    for (let ty = ty0; ty >= ty1; ty--) {
      if (!env.world.solid(Math.floor(x / TILE), ty, WHO.ANIMAL)) continue;
      const h = pad + 1 - (ty + 1) * TILE - 11;
      if (h < hBest) hBest = h;
      break;
    }
  }
  return hBest >= LINTEL.STOOP_H ? Math.min(LINTEL.HIP_H, hBest) : 0;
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

/** The standing soffit: where the beam's underside is with both pads planted and no strike (the
 *  hips' row less the sink and the walk's tilt), from the pads, so it is right on any tick. */
const standingSoffit = (s: LintelSim): number => (s.feet[0].y + s.feet[1].y) * 0.5 + 1 - s.hipH;

/** Whether a point sits under the span, inside the comb's reach when struck. */
function underSpan(s: LintelSim, x: number, y: number): boolean {
  const soffit = standingSoffit(s);
  return x >= s.hipL.x + 3 && x <= s.hipR.x - 3 && y >= soffit + 8 && y <= soffit + LINTEL.REACH;
}

const seenV = new Float32Array(4), seenX = new Float32Array(4), seenY = new Float32Array(4);
const isPrey = (sp: number) => sp === SPECIES.FLOAT || sp === SPECIES.TURNKEY;

function sense(i: number, env: SimEnv): void {
  const st = env.store, s = simOf(env, i);
  if (!s) return;
  // the room its pads stand in (on a stair under a N exit the beam can already be in the room above)
  const x = s.bx, room = roomOf(x, (s.feet[0].y + s.feet[1].y) * 0.5 - 2);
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
    if (j === i || !st.alive[j] || (j === s.skipPrey && s.skipT > 0)) continue;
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
  // ---- hearing: a splash within 100 px freezes it mid-step, then it turns toward the sound. The ear
  // keeps the loudest sound since the last sense (listen runs every tick in update), so one splash is
  // heard whatever tick it lands on (R13 "hearing loses nothing") ----
  const ear = s.ear, heard = ear.loud, heardX = ear.x, heardY = ear.y;
  ear.loud = 0;
  if (heard >= 0.4 && s.strikeT < 0 && s.soundT <= 0) {
    s.soundX = heardX; s.soundT = 4;
    if (s.stepK >= 0) s.freeze = 30;
    st.facing[i] = s.soundX >= x ? 1 : -1;
  }
  // ---- needs and the ground under it ----
  const dL = depthAt(env, s.feet[0].x, s.feet[0].y - 1), dR = depthAt(env, s.feet[1].x, s.feet[1].y - 1);
  const deep = Math.max(dL, dR) > LINTEL.DEEP;
  // the Shutter (not in play yet): a distance test, not a sense (CREATURES.md 2.4 names it so): a
  // Shutter in deep water within 80 px of the beam sends the Lintel up
  let shutter = false;
  for (let j = 1; j < st.high; j++) {
    if (!st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.SHUTTER) continue;
    if (Math.abs(st.x[j] - x) < 80 && env.water.depth(st.x[j], st.y[j]) > LINTEL.DEEP) { shutter = true; break; }
  }
  // the tide (R13): from the knock to the ebb it goes to the roost; then home
  const alarm = tide.knocked && tide.phase !== PHASE.EBB;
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
  } else if ((beh0 === B.ROOST || beh0 === B.SLEEP || beh0 === B.DOWN || beh0 === B.RETREAT) && st.home[i] >= 0
    && (env.nav.nearest(x, (s.feet[0].y + s.feet[1].y) * 0.5 - 2, BODY.WADER) !== st.home[i] || !atLair(env, s, st.home[i]))) {
    // back down the route to its lair; round 3 (EB3): all the way to the lair mark (round 2 stopped
    // where the lair became the nearest node, up to 25 px short, and waded off to the next room)
    sc[B.DOWN] = 1;
  }
  // it hunts only off the tide's route: from the ebb's end at its lair to the knock
  if (s.skipT > 0) s.skipT -= SENSE_DT;
  if (!alarm && best >= 0 && bestA >= 0.7 && hunger > LINTEL.HUNGRY) {
    sc[B.STALK] = Math.min(1.4, bestA) * hunger + 0.2;
    const px = best === 0 ? p.wx : st.x[best], py = best === 0 ? p.wy : st.y[best];
    // round 3 (EB3): standing over its prey in the shallows, where the line lies further under its
    // soffit than the comb reaches, it gives that prey up after OUT_REACH_S and wades on (round 2
    // stood over a Float it could not reach for 20 s of a low slack)
    if (beh0 === B.STALK && canCommit(s) && Math.abs(px - s.bx) <= LINTEL.AIM_PX && py > standingSoffit(s) + LINTEL.REACH) {
      s.outReach += SENSE_DT;
      if (s.outReach >= OUT_REACH_S) {
        const q = ghostOf(s.ghosts, best);
        if (q >= 0) s.ghosts.a[q] = 0;
        s.skipPrey = best; s.skipT = SKIP_S; s.outReach = 0;
        s.noPrey = LINTEL.NO_PREY_HUNGRY_S; sc[B.STALK] = NaN;
      }
    } else s.outReach = 0;
    // R15: it strikes when it is hungry and the prey it is watching is under its span, near the
    // comb's middle (the stalk walks the span over it)
    if (canCommit(s) && underSpan(s, px, py) && Math.abs(px - s.bx) <= LINTEL.AIM_PX && s.sinceCommit >= LINTEL.GAP_S && s.recover >= LINTEL.RECOVER_S) sc[B.STRIKE] = 2;
  }
  // nothing seen for a while: it wades on, after the rafts when hungry (sooner, as the low-water
  // window is short), else along its own stream
  const wadeAfter = hunger > LINTEL.HUNGRY ? LINTEL.NO_PREY_HUNGRY_S : LINTEL.NO_PREY_S;
  if (s.noPrey >= wadeAfter && !alarm) sc[B.WADE] = 0.6;
  if (beh0 === B.WADE && !alarm && (s.goal >= 0 || s.wantX === s.wantX)) sc[B.WADE] = 0.6;
  // the debug order
  const ord = orderFor(env, i);
  if (ord) {
    sc.fill(NaN);
    const running = (beh0 === B.STRIKE || beh0 === B.EAT) && (s.strikeT >= 0 || s.liftT >= 0);
    if (running) sc[beh0] = 9;                         // an order never cuts a strike short
    else if (ord.strike) {
      if (canCommit(s) && s.recover >= LINTEL.RECOVER_S && s.sinceCommit >= LINTEL.GAP_S) sc[B.STRIKE] = 9;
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
  s.homeward = beh === B.DOWN;
  const nav = env.nav, eco = env.eco;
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
  } else if (beh === B.RETREAT && !(nav.highestNode(room, BODY.WADER, nav.step) >= 0)) {
    // toward shallower water, upward: test both sides
    const dl = env.water.depth(x - 30, groundY - 1), dr = env.water.depth(x + 30, groundY - 1);
    const gl = padY(env, x - 30, groundY, 20), gr = padY(env, x + 30, groundY, 20);
    const sl = gl === gl ? (dl > 0 ? dl : 0) : 999, sr = gr === gr ? (dr > 0 ? dr : 0) : 999;
    s.wantX = x + (sl < sr ? -40 : 40); s.goal = -1;
  } else {
    if (s.goal < 0 || (beh === B.WADE && s.wantX !== s.wantX)) {
      let g = -1;
      if (beh === B.ROOST) g = roostNode(nav, x, groundY);
      else if (beh === B.DOWN) g = st.home[i] >= 0 ? st.home[i] : wadeNode(env, eco, nav, i, x, groundY, true);
      else if (beh === B.WADE) g = wadeNode(env, eco, nav, i, x, groundY, hunger > LINTEL.HUNGRY, s.badGoal);
      else if (beh === B.RETREAT) g = nav.highestNode(room, BODY.WADER, nav.step);   // upward, to the room's highest ground it may stand on
      s.goal = g;
    }
    s.wantX = NaN;
    if (s.goal >= 0) {
      const here = nav.nearest(x, groundY - 2, BODY.WADER);
      let from = here, next = here >= 0 ? (here === s.goal ? s.goal : hopToward(nav, here, s.goal)) : -1;
      // the nearest node can be one its route does not pass (a site on a mound, over a shaft): then
      // it goes on from the waypoint it was walking to
      if (next < 0 && s.via >= 0 && s.via !== here && nav.nodes[s.via].room === room) {
        from = s.via; next = from === s.goal ? s.goal : hopToward(nav, from, s.goal);
        if (next >= 0 && nav.nodes[next].room === room) {
          nav.anchorPx(from, BODY.WADER, pxBuf);
          if (Math.abs(pxBuf[0] - x) >= LINTEL.ARRIVE + 4) next = from;   // not there yet: on to it first
        }
      }
      // the next node in this room; across a link, the exit it leaves by; none: it waits where it is
      let tgt = next < 0 ? -1 : nav.nodes[next].room === room ? next : from;
      // standing on a waypoint already (nearest() can lag on uneven ground): on to the one after it
      for (let hop = 0; hop < 3 && tgt >= 0 && tgt !== s.goal && tgt !== from; hop++) {
        nav.anchorPx(tgt, BODY.WADER, pxBuf);
        if (Math.abs(pxBuf[0] - x) >= LINTEL.ARRIVE + 4) break;
        from = tgt; next = hopToward(nav, from, s.goal);
        tgt = next < 0 ? from : nav.nodes[next].room === room ? next : from;
      }
      s.via = tgt;
      s.climb = 0; s.wantY = NaN;
      if (tgt >= 0) {
        nav.anchorPx(tgt, BODY.WADER, pxBuf);
        s.wantY = pxBuf[1] + 2.5;
        const n = nav.nodes[tgt];
        // an exit: walk on through it, past the edge
        s.wantX = n.kind === 'exit' && (n.tx % COLS === 0 || n.tx % COLS === COLS - 1) ? pxBuf[0] + (n.tx % COLS === 0 ? -40 : 40) : pxBuf[0];
        // a N or S exit, or a waypoint well above or below its pads: it climbs the landings there
        const vert = n.kind === 'exit' && (n.ty % ROWS === 0 || n.ty % ROWS === ROWS - 1) && next >= 0 && nav.nodes[next].room !== room;
        const dy = pxBuf[1] - groundY;
        if (Math.abs(pxBuf[0] - x) < 30 && (vert || Math.abs(dy) > 12)) s.climb = vert ? (n.ty % ROWS === 0 ? 1 : -1) : dy < 0 ? 1 : -1;
      }
      const arrived = tgt === s.goal && Math.abs(pxBuf[0] - x) < LINTEL.ARRIVE + 4;
      if (arrived) {
        if (beh === B.ROOST) s.atRoost = true;
        // home (round 3, EB3): it looks over its lair pool afresh before it wades anywhere
        if (beh === B.DOWN) { st.target[i] = -1; s.noPrey = 0; }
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
    // (on its way home it tries again from where it stands: the route is re-planned next sense)
    if (beh === B.WADE) { st.behaviour[i] = B.FRAME; st.hold[i] = HOLD * 4; s.noPrey = 0; }
  }
  if (beh !== B.ROOST && beh !== B.SLEEP) s.atRoost = false;
  // the roost: dark pits, asleep standing
  if (beh === B.SLEEP) { s.wantX = NaN; s.goal = -1; }
  // the sense overlay (debug data; nothing in the sim reads it)
  const tr = env.trace;
  if (tr.on) {
    tr.note(i, env.tick);
    tr.range[i] = LINTEL.SEE_PX; tr.axisX[i] = 0; tr.axisY[i] = 1; tr.coneCos[i] = LINTEL.CONE_COS;
    tr.seen[i] = best; tr.seenA[i] = bestA;
    tr.heard[i] = heard; tr.heardX[i] = heardX; tr.heardY[i] = heardY;
  }
}

/** Round 3 (EB3): seconds it stands over prey its comb cannot reach before giving it up, and how
 *  long it then leaves that prey alone. */
const OUT_REACH_S = 2, SKIP_S = 20;

/** Round 3 (EB3): whether room r holds the lair of a living Lintel other than i. */
function otherLair(env: SimEnv, i: number, r: number): boolean {
  const st = env.store;
  for (let j = 1; j < st.high; j++) {
    if (j === i || !st.alive[j] || st.species[j] !== SPECIES.LINTEL || st.home[j] < 0) continue;
    if (env.nav.nodes[st.home[j]].room === r) return true;
  }
  return false;
}

/** Round 3 (EB3): its beam within ARRIVE + 4 px of its lair's mark, in the lair's room. */
function atLair(env: SimEnv, s: LintelSim, home: number): boolean {
  env.nav.anchorPx(home, BODY.WADER, pxBuf);
  return Math.abs(pxBuf[0] - s.bx) < LINTEL.ARRIVE + 4 && roomOf(s.bx, (s.feet[0].y + s.feet[1].y) * 0.5 - 2) === env.nav.nodes[home].room;
}

/** The next node from `a` toward `b` for a wader: nextHop at this tide step; when the whole route
 *  is shut now (the water still over a lower stretch), the next hop of the route as it opens at a
 *  lower step, if that one hop is open now. So on the ebb it starts down as soon as the first
 *  stretch is dry, and waits at the water's edge for the rest. -1 when nothing is open. */
function hopToward(nav: Nav, a: number, b: number): number {
  const now = nav.step;
  const n0 = nav.nextHop(a, b, BODY.WADER, now);
  if (n0 >= 0) return n0;
  for (let k = now - 1; k >= 0; k--) {
    const n = nav.nextHop(a, b, BODY.WADER, k);
    if (n >= 0) return nav.cost(a, n, BODY.WADER, now) < Infinity ? n : -1;
  }
  return -1;
}

/** Where the tide sends it: the roost (nav.roosts, the `r` mark in r30) when its route there is
 *  open at this tide step, else round 1's retreat, the highest ground of the room it is in. */
function roostNode(nav: Nav, x: number, y: number): number {
  const here = nav.nearest(x, y - 2, BODY.WADER);
  const roost = nav.roosts(SPECIES.LINTEL)[0] ?? -1;
  if (roost >= 0 && here >= 0 && (here === roost || nav.cost(here, roost, BODY.WADER, nav.step) < Infinity)) return roost;
  const r = here >= 0 ? nav.nodes[here].room : roomOf(x, y);
  return r >= 0 ? nav.highestNode(r, BODY.WADER, nav.step) : -1;
}

/** A pool or a Lintel home on its ground, in its room or the next: near the most Floats when
 *  hungry, else one by its own stream. -1 if none. */
const cand: number[] = [];
const nb: number[] = [];
function wadeNode(env: SimEnv, eco: Ecology, nav: Nav, i: number, x: number, y: number, hungry: boolean, skip = -1): number {
  const at = nav.nearest(x, y - 2, BODY.WADER);
  if (at < 0) return -1;
  const room = nav.nodes[at].room, step = nav.step;
  cand.length = 0; nb.length = 0;
  nb.push(room);
  for (const id of nav.table.byRoom[room]) { const l = nav.nodes[id].link; if (l >= 0 && !nb.includes(nav.nodes[l].room)) nb.push(nav.nodes[l].room); }
  for (const r of nb) {
    // round 3 (EB3, R13 one Lintel per lair): another Lintel's lair room is its hunting ground, not this one's
    if (r !== room && otherLair(env, i, r)) continue;
    for (const id of nav.table.byRoom[r]) {
      const n = nav.nodes[id];
      if (id === at || id === skip || (n.kind !== 'water' && !(n.kind === 'home' && nav.table.home[id] === SPECIES.LINTEL))) continue;
      const a = nav.anchor(id, BODY.WADER);
      if (a < 0 || !nav.legalTile(n.room, a, BODY.WADER, step) || nav.cost(at, id, BODY.WADER, step) === Infinity) continue;
      nav.anchorPx(id, BODY.WADER, pxBuf);
      if (Math.abs(pxBuf[0] - x) < 20 && n.room === room) continue;
      cand.push(id);
    }
  }
  if (!cand.length) return -1;
  if (hungry) {
    let pickId = -1, most = 0;
    for (const c of cand) {
      const cr = nav.nodes[c].room;
      nav.anchorPx(c, BODY.WADER, pxBuf);
      const cx = pxBuf[0];
      let f = 0;
      for (const id of nav.table.byRoom[cr]) {
        const fc = eco.counts[id * SPECIES_COUNT + SPECIES.FLOAT];
        if (fc <= 0) continue;
        nav.anchorPx(id, BODY.LINE, pxBuf);
        if (Math.abs(pxBuf[0] - cx) <= LINTEL.ABS_REACH) f += fc;
      }
      // the visible room's Floats are individuals, not counts
      const st = env.store;
      for (let j = 1; j < st.high; j++) {
        if (!st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.FLOAT) continue;
        if (roomOf(st.x[j], st.y[j]) === cr && Math.abs(st.x[j] - cx) <= LINTEL.ABS_REACH) f++;
      }
      // round 3 (EB3, R13 "a lair is where the food is"): Floats in its own lair's room count
      // double, so a hungry Lintel hunts its lair pool and does not wade off into the next room
      // for one more Float there (round 2: the r11 Lintel caught most of its prey in r21)
      const lair = st.home[i];
      if (lair >= 0 && nav.nodes[lair].room === cr) f *= 2;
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

/** R15, prey read the tell: while Lintel j's tell is in its second flash or later and its comb has
 *  not landed, the comb's middle x when (x, y) is under its span (the comb's reach); NaN otherwise.
 *  The Floats read it (species/float.ts): the flash is light on the line over them. */
export function tellOver(env: SimEnv, j: number, x: number, y: number): number {
  const st = env.store;
  if (j <= 0 || j >= st.high || !st.alive[j] || !st.real[j] || st.species[j] !== SPECIES.LINTEL) return NaN;
  const s = simOf(env, j);
  if (!s || s.strikeT < LINTEL.FLASH2 || s.strikeT >= LINTEL.TELL_T + LINTEL.DROP_T) return NaN;
  return underSpan(s, x, y) ? s.bx : NaN;
}

/** Both pads planted and the beam where they hold it: standing, or a step still in its
 *  anticipation (t0-12: the beam not yet carried, the swing not begun), which the strike cancels. */
const canCommit = (s: LintelSim): boolean => s.stepK < 0 || (s.stepT < LINTEL.STEP_ANT && s.feet[0].planted && s.feet[1].planted);

function startStrike(s: LintelSim, prey: number): void {
  if (s.stepK >= 0) { s.bx = s.bx0; s.stepK = -1; s.holdT = 0; }
  s.strikeT = 0; s.liftT = -1; s.eatT = 0; s.caught = -1; s.prey = prey;
  s.sinceCommit = 0;
}

/** The beam's offset in the tell: 0 until RISE_AT, then up RISE px on straightening knees over
 *  RISE_T ticks (smooth), held. Negative is up. */
const tellRise = (t: number): number => -LINTEL.RISE * smooth((t - LINTEL.RISE_AT) / LINTEL.RISE_T);
/** The tell's rise as drawn (Mo2): the same 2 px over the same ticks, eased out (1 - (1 - u)^3), so
 *  its first whole pixel shows on t7, not t9. Cosmetic: the sim keeps tellRise. */
const tellRiseDrawn = (t: number): number => { const u = clamp01((t - LINTEL.RISE_AT) / LINTEL.RISE_T); return -LINTEL.RISE * (1 - (1 - u) ** 3); };
/** The beam's offset in the drop, d ticks after the tell: from +RISE up to SINK down. Round 3 (CM5,
 *  R16): the beam's sink ends on the comb's stop (t34, SINK_T = DROP_T), so the hem stops dead in
 *  one tick and nothing creeps after it; the beam falls onto its knees (ease in: slow from the
 *  hold, fastest as it lands), and the knees take the blow after (the rig: out to 9 px on t37 and
 *  8 px on t39). Round 2 sank over 9 ticks on a smoothstep: the hem eased in over t35-37. */
const dropSink = (d: number): number => { const u = clamp01(d / LINTEL.SINK_T); return -LINTEL.RISE + (LINTEL.SINK + LINTEL.RISE) * u * u; };

/** One tick of the strike: tell, drop, pin, eat, lift. Returns true while it runs. Tick t of the
 *  strike is s.strikeT after its increment here: t1..t28 the tell, t29..t34 the drop. */
function strikeTick(i: number, env: SimEnv, s: LintelSim): boolean {
  const st = env.store;
  if (s.strikeT >= 0) {
    s.strikeT++;
    const t = s.strikeT, d = t - LINTEL.TELL_T;
    if (d <= 0) {
      // the tell: the gate rises 2 px and holds; the right hip a tick behind the left
      s.sink = tellRise(t); s.sinkR = tellRise(t - 1); s.drop = 0;
    } else {
      // the drop: the comb slides at a steady rate (driven iron), the beam sinks on its knees
      s.drop = clamp01(d / LINTEL.DROP_T);
      s.sink = dropSink(d); s.sinkR = s.sink;             // both hips land together (the tell's lag is over)
    }
    if (d === LINTEL.DROP_T) {
      // the comb is down: what is under the teeth is pinned where it is. The test is against the
      // full reach under the standing soffit (the slide is complete on this tick, the sink nearly)
      const soffit = standingSoffit(s);
      const teeth = soffit + LINTEL.REACH;
      env.events.emit({ kind: 'sound', wx: s.bx, wy: teeth, loud: 0.8, tag: 'strike', by: i });
      let hit = -1;
      for (let j = 0; j < st.high; j++) {
        if (j === i || !st.alive[j]) continue;
        let px: number, py: number;
        if (j === 0) { if (!env.player.alive || env.player.curled) continue; px = env.player.wx; py = env.player.wy; }
        else { if (!st.real[j] || !isPrey(st.species[j])) continue; px = st.x[j]; py = st.y[j]; }
        // R15 (prey read the tell): only what is still within CAUGHT_PX of the comb's middle when it
        // lands is caught; the rest of the span had the second flash's 16 ticks to dart clear
        if (Math.abs(px - s.bx) > LINTEL.CAUGHT_PX || py < soffit + 6 || py > teeth + 3) continue;
        if (hit < 0 || j === s.prey || Math.abs(px - s.bx) < Math.abs((hit === 0 ? env.player.wx : st.x[hit]) - s.bx)) hit = j;
      }
      if (hit >= 0) {
        s.caught = hit; s.caughtSp = hit === 0 ? SPECIES.PLAYER : st.species[hit];
        s.caughtX = hit === 0 ? env.player.wx : st.x[hit]; s.caughtY = hit === 0 ? env.player.wy : st.y[hit];
        // eaten on the spot (nothing is carried, R7): the body is gone, its pinned shape stays under the comb
        st.kill(hit, i);
        st.behaviour[i] = B.EAT; st.hold[i] = HOLD;
        s.eatT = LINTEL.EAT_S;
        const k = s.caughtSp === SPECIES.FLOAT ? CATCH.FLOAT : s.caughtSp === SPECIES.PLAYER ? CATCH.PLAYER : CATCH.TURNKEY;
        st.hunger[i] = Math.max(0, st.hunger[i] - k);
        s.starve = 0;
      } else {
        // a miss: what it was watching is forgotten (it starts again from nothing)
        const q = ghostOf(s.ghosts, s.prey);
        if (q >= 0) s.ghosts.a[q] = 0;
      }
    }
    if (d >= LINTEL.DROP_T) {
      if (s.caught >= 0) { s.eatT -= DT; if (s.eatT <= 0) { s.strikeT = -1; s.liftT = 0; s.eatT = 0; } }
      else if (d >= LINTEL.DROP_T + LINTEL.MISS_HOLD) { s.strikeT = -1; s.liftT = 0; }
    }
    return true;
  }
  if (s.liftT >= 0) {
    s.liftT++;
    const u = s.liftT - LINTEL.LIFT_ANT;
    if (u <= 0) {
      // the dip before the lift: the beam 1 px lower on its knees
      s.sink = s.sinkR = LINTEL.SINK + smooth(s.liftT / LINTEL.LIFT_ANT);
      s.drop = 1;
    } else {
      // the comb rises at a steady rate; the beam rises on its knees (smooth)
      s.drop = 1 - clamp01(u / LINTEL.LIFT_T);
      s.sink = (LINTEL.SINK + 1) * (1 - smooth(u / LINTEL.LIFT_T));
      s.sinkR = (LINTEL.SINK + 1) * (1 - smooth((u - 1) / LINTEL.LIFT_T));
    }
    if (u >= LINTEL.LIFT_T + 2) {
      s.liftT = -1; s.drop = 0; s.sink = 0; s.sinkR = 0; s.recover = 0; s.caught = -1;
      st.behaviour[i] = B.FRAME; st.hold[i] = HOLD;
    }
    return true;
  }
  return false;
}

/* ---------- the walk ---------- */

/** Plan a step in direction d (or a square-up with d = 0 toward foot k's hip). False if refused.
 *  forceK: the foot to swing (polish: when the foot most behind cannot go forward, the other one
 *  goes; without it a frame under r21's ledge re-planned the same stilt in place for ever). */
function planStep(env: SimEnv, s: LintelSim, d: number, square: number, forceK = -1): boolean {
  const f0 = s.feet[0], f1 = s.feet[1];
  let k: number, c: number, tx: number;
  if (square >= 0) {
    k = square; c = 0; tx = hipX(s, k, s.bx);
    d = tx > s.feet[k].x ? 1 : -1;
  } else {
    // the foot most behind its hip in the walking direction swings
    const o0 = d * (f0.x - hipX(s, 0, s.bx)), o1 = d * (f1.x - hipX(s, 1, s.bx));
    k = forceK >= 0 ? forceK : o0 < o1 - 0.5 ? 0 : o1 < o0 - 0.5 ? 1 : (d > 0 ? (f0.x < f1.x ? 0 : 1) : (f0.x > f1.x ? 0 : 1));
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
      && Math.abs(py - s.feet[1 - k].y) <= LINTEL.PAD_SPREAD
      && depthAt(env, tx, py - 1) <= Math.max(LINTEL.DEEP, depthAt(env, f.x, f.y - 1))
      && !env.world.solidAt(tx, py - 3, WHO.ANIMAL);
    // a square-up the kit would land back on its own pad (a riser at r31's top landing) is no step:
    // refused, so it plays no 'step' sound and waits (E2's note; kit/gait padLanding)
    if (ok && square >= 0 && Math.abs(padLanding(env.world, tx, py, WHO.ANIMAL) - f.x) < 2) return false;
    if (ok) {
      // the beam must fit over both pads at the new place
      const bx1 = s.bx + d * c;
      const other = s.feet[1 - k];
      const hh = beamRoom(env, bx1, s.span, k === 0 ? py : other.y, k === 0 ? other.y : py);
      // no step: no carry, and the kit would land the pad back where it stands (a riser)
      const still = c === 0 && Math.abs(padLanding(env.world, tx, py, WHO.ANIMAL) - f.x) < 1;
      if (hh > 0 && !still) {
        s.stepK = k; s.stepT = 0; s.stepC = c; s.stepD = d; s.bx0 = s.bx; s.toX = tx; s.toY = py;
        return true;
      }
    }
    // shorter: half the carry and half the reach
    if (square >= 0) break;
    c = Math.floor(c / 2);
    tx = hipX(s, k, s.bx + d * c) + d * Math.floor((s.stalk ? LINTEL.CARRY_STALK : LINTEL.LEAD) / 2);
  }
  // uneven ground (a stair of narrow landings, a mound) or a gap under the step (a shaft, a channel
  // too deep to wade): with the full carry, the stilt tries every 2 px from just short of its usual
  // place back toward its hip, then reaches across, up to GAP_REACH px further, so the frame climbs
  // a stepped mound or straddles a gap (R13: the route to the roost crosses r21's flap well). The
  // planted pad's weight rule is unchanged.
  if (square < 0 && !s.stalk) {
    const cmax = LINTEL.CARRY, o0 = d * (s.feet[0].x - hipX(s, 0, s.bx)), o1 = d * (s.feet[1].x - hipX(s, 1, s.bx));
    const other = k === 0 ? o1 : o0;
    const cc = Math.min(Math.max(0, Math.min(cmax, other + LINTEL.REACH_BACK - cmax)), Math.max(0, other + LINTEL.REACH_BACK));
    const bx1 = s.bx + d * cc, oth = s.feet[1 - k];
    const SHORT = (LINTEL.LEAD + LINTEL.REACH_BACK) / 2;    // 12 tries back: as far as the hip less REACH_BACK
    for (let m = 0; m < SHORT + 6; m++) {
      const g = m < SHORT ? -2 - 2 * m : 4 * (m - SHORT + 1);  // -2 .. -24, then +4 .. +GAP_REACH
      if (g > LINTEL.GAP_REACH) break;
      const gx = hipX(s, k, bx1) + d * (LINTEL.LEAD + g);
      if (d * (gx - f.x) < 2) continue;                       // a step goes forward
      const py = padY(env, gx, f.y, LINTEL.STEP_MAX + 6);
      if (!(py === py) || Math.abs(py - f.y) > LINTEL.STEP_MAX || depthAt(env, gx, py - 1) > Math.max(LINTEL.DEEP, depthAt(env, f.x, f.y - 1))
        || env.world.solidAt(gx, py - 3, WHO.ANIMAL) || Math.abs(py - oth.y) > LINTEL.PAD_SPREAD) continue;
      if (beamRoom(env, bx1, s.span, k === 0 ? py : oth.y, k === 0 ? oth.y : py) <= 0) continue;
      if (cc === 0 && Math.abs(padLanding(env.world, gx, py, WHO.ANIMAL) - f.x) < 1) continue;
      s.stepK = k; s.stepT = 0; s.stepC = cc; s.stepD = d; s.bx0 = s.bx; s.toX = gx; s.toY = py;
      return true;
    }
  }
  if (square < 0 && forceK < 0) return planStep(env, s, d, -1, 1 - k);
  return false;
}

const floorTile = (env: SimEnv, tx: number, ty: number) => env.world.solid(tx, ty, WHO.ANIMAL) || env.world.tile(tx, ty) === TILE_ID.GRATE;
/** The pad row of the nearest landing above (dir 1) or below (dir -1) a pad at (x, y): a floor or
 *  grate top with open air over it, 5 to CLIMB_MAX px away. NaN if none. */
function landing(env: SimEnv, x: number, y: number, dir: number): number {
  const tx = Math.floor(x / TILE), row = Math.floor((y + 1) / TILE);        // the row the pad stands on
  for (let k = 1; k * TILE <= LINTEL.CLIMB_MAX; k++) {
    const ty = row - dir * k;
    if (floorTile(env, tx, ty) && !floorTile(env, tx, ty - 1) && !env.world.solid(tx, ty - 2, WHO.ANIMAL)) return ty * TILE - 1;
  }
  return NaN;
}

/** A step up (dir 1) or down (-1) a stair of landings, standing over a N or S exit: the lower pad
 *  climbs to the nearest landing above (the higher pad to the nearest below), near where it is or
 *  toward its hip. The beam rises or sinks with the pads (LEVEL keeps it nearly level). */
function planClimb(env: SimEnv, s: LintelSim, dir: number): boolean {
  const f0 = s.feet[0], f1 = s.feet[1];
  // up: the lower pad goes first; down: the higher one
  const first = dir > 0 ? (f0.y >= f1.y ? 0 : 1) : (f0.y <= f1.y ? 0 : 1);
  for (let a = 0; a < 2; a++) {
    const k = a === 0 ? first : 1 - first, f = s.feet[k], hx = hipX(s, k, s.bx);
    for (let m = 0; m < 9; m++) {
      const off = m === 0 ? 0 : (m & 1 ? 1 : -1) * 2 * ((m + 1) >> 1);     // 0, +2, -2, +4, -4 ... px
      const gx = f.x + off;
      if (Math.abs(gx - hx) > LINTEL.REACH_BACK + 2) continue;
      const py = landing(env, gx, f.y, dir);
      if (!(py === py) || env.world.solidAt(gx, py - 3, WHO.ANIMAL)) continue;
      if (depthAt(env, gx, py - 1) > LINTEL.DEEP) continue;
      const oth = s.feet[1 - k];
      if (Math.abs(py - oth.y) > LINTEL.PAD_SPREAD) continue;              // the two pads within one flight
      if (beamRoom(env, s.bx, s.span, k === 0 ? py : oth.y, k === 0 ? oth.y : py) <= 0) continue;
      s.stepK = k; s.stepT = 0; s.stepC = 0; s.stepD = gx >= f.x ? 1 : -1; s.bx0 = s.bx; s.toX = gx; s.toY = py;
      return true;
    }
  }
  return false;
}

function walkTick(env: SimEnv, s: LintelSim, i: number): void {
  const st = env.store;
  if (s.freeze > 0) { s.freeze--; return; }               // frozen mid-step: everything holds
  if (s.stepK >= 0) {
    s.stepT++;
    // t0-12 the anticipation (a draw offset, the rig's: s.bx holds), t12-36 the carry
    const u = (s.stepT - LINTEL.STEP_ANT) / LINTEL.CARRY_T;
    s.bx = s.bx0 + s.stepD * s.stepC * smooth(u);
    if (s.stepT === LINTEL.SWING_AT) {
      const f = s.feet[s.stepK];
      f.fromX = f.x; f.fromY = f.y; f.toX = s.toX; f.toY = s.toY; f.planted = false; f.t = 0;
    }
  } else {
    s.holdT++;
    const holdNeed = s.stalk ? LINTEL.HOLD_STALK : s.homeward ? LINTEL.HOLD_HOME : LINTEL.HOLD_T;
    if (s.holdT >= holdNeed) {
      const want = s.wantX;
      let d = 0;
      if (want === want && Math.abs(want - s.bx) > LINTEL.ARRIVE) d = want > s.bx ? 1 : -1;
      if (d !== 0) {
        // a walk; where the ground in front is a flight of landings up or down, a climb toward them
        const pad = (s.feet[0].y + s.feet[1].y) * 0.5, wy = s.wantY;
        const cl = wy === wy && Math.abs(wy - pad) > 12 ? (wy < pad ? 1 : -1) : 0;
        if (!planStep(env, s, d, -1) && !(cl !== 0 && planClimb(env, s, cl))) { if (s.blocked < 0) s.blocked = 0; s.holdT = 0; }
        else { s.blocked = -1; st.facing[i] = d; }
      } else if (s.climb !== 0 && want === want) {
        if (!planClimb(env, s, s.climb)) { if (s.blocked < 0) s.blocked = 0; s.holdT = 0; }
        else s.blocked = -1;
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
  if (s.stepK >= 0 && s.stepT >= Math.max(LINTEL.STEP_ANT + LINTEL.CARRY_T, LINTEL.SWING_AT + 1) && s.feet[s.stepK].planted) {
    s.bx = s.bx0 + s.stepD * s.stepC;
    s.stepK = -1; s.holdT = 0;
  }
}

/** MOTION 3.4's duck (round 3, CM5, R16): one smooth move of DUCK_T ticks from 86 to 59 (shorter
 *  for a smaller change, in proportion), and the same reversed rising back; a new roof lower than
 *  the move's end starts a new move from where the hips are. Under DUCK_EASE px the hips ease as
 *  round 2's did (a quarter of the gap a tick, at most 1 px). Round 2 eased every change that way:
 *  linear at 1 px a tick and then a 40-tick tail, the lowest point on t54 against t42. */
function duckTick(s: LintelSim, goalH: number): void {
  if (s.dkT >= 0) {
    // a roof lower than the move's end (or a rise cut short by one) starts again from here
    if (goalH < s.dkTo - 0.5 && (s.dkTo < s.dkFrom || goalH < s.hipH - 0.5)) s.dkT = -1;
    else {
      s.dkT++;
      s.hipH = s.dkFrom + (s.dkTo - s.dkFrom) * smooth(s.dkT / s.dkDur);
      if (s.dkT >= s.dkDur) { s.hipH = s.dkTo; s.dkT = -1; }
      return;
    }
  }
  const gap = goalH - s.hipH;
  if (Math.abs(gap) > LINTEL.DUCK_EASE) {
    s.dkFrom = s.hipH; s.dkTo = goalH; s.dkT = 1;
    s.dkDur = Math.max(LINTEL.DUCK_MIN, Math.round(LINTEL.DUCK_T * Math.abs(gap) / (LINTEL.HIP_H - LINTEL.DUCK_H)));
    s.hipH = s.dkFrom + gap * smooth(1 / s.dkDur);
    return;
  }
  const dh = gap * 0.25;
  s.hipH += dh > 1 ? 1 : dh < -1 ? -1 : dh;
}

const gyBuf = new Float32Array(2);
/** Hips and the store from the feet, the beam, the sink and the duck. */
function placeBody(env: SimEnv, s: LintelSim, i: number): void {
  const st = env.store;
  let u = 0, k = -1;
  if (s.stepK >= 0) { u = Math.sin(Math.PI * clamp01((s.stepT - LINTEL.STEP_ANT) / LINTEL.CARRY_T)); k = s.stepK; }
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
    c.y = gy + 1 - s.hipH + (q === 0 ? s.sink : s.sinkR) + tilt;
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
  listen(env, i, LINTEL.HEAR_PX, s.ear);
  if (s.soundT > 0) s.soundT -= DT;
  if (s.blocked >= 0) s.blocked += DT;
  if (s.landT < 1000) s.landT++;
  // a strike in progress owns the body: pads planted, beam still
  const striking = (beh === B.STRIKE || beh === B.EAT || s.strikeT >= 0 || s.liftT >= 0) && strikeTick(i, env, s);
  if (!striking) {
    if (beh === B.STRIKE && s.strikeT < 0 && s.liftT < 0) { st.behaviour[i] = B.FRAME; }
    if (beh !== B.SLEEP) walkTick(env, s, i);
  }
  // duck: the hips go to what the roof allows over the beam
  const room = beamRoom(env, s.bx, s.span, s.feet[0].y, s.feet[1].y);
  const goalH = room > 0 ? room : LINTEL.DUCK_H;
  duckTick(s, goalH);
  placeBody(env, s, i);
  st.glow[i] = 0;                                         // carmine never casts light; nothing glows
}

/* ---------- drawing ---------- */

// Tones: K1 mass (beam, pads), K1 stilts left and right and knee bosses (apart, for their side
// rims), K1 tines, head rail and hem (no shadow, no rim), the web (THIN, 0.35 of what is behind),
// the unlit K3 rim (top edges, and broken down the stilts' outer sides and both sides of the knee
// bosses, so an unlit room keeps the whole frame), the lit S4 rim (RIM_LIT toward the light above),
// C2 and C1 pits (keep their colour under the line), the pinned catch's dying light, drips (S5).
const T_MASS = 1, T_TINE = 2, T_WEB = 3, T_K3 = 4, T_LIT = 5, T_PIT = 6, T_PITDIM = 7, T_PITHOT = 8, T_CATCH = 9, T_CATCHLIT = 10;
const T_LEGL = 11, T_LEGR = 12, T_KNEE = 13, T_DRIP = 14;
const RAMP = new Uint8Array(15 * 4);
const setTone = (t: number, pal: number, mode: number, param: number, bloom: number) => {
  RAMP[t * 4] = pal + 1; RAMP[t * 4 + 1] = mode; RAMP[t * 4 + 2] = param; RAMP[t * 4 + 3] = bloom;
};
setTone(T_MASS, P.K1, DYN.INK, 0, 0);
setTone(T_LEGL, P.K1, DYN.INK, 0, 0);
setTone(T_LEGR, P.K1, DYN.INK, 0, 0);
setTone(T_KNEE, P.K1, DYN.INK, 0, 0);
setTone(T_TINE, P.K1, DYN.INK | DYN.NO_SHADOW, 0, 0);
setTone(T_WEB, P.K1, DYN.THIN | DYN.NO_SHADOW, 0, 0);
setTone(T_K3, P.K3, DYN.INK, 0, 0);
setTone(T_LIT, P.S4, DYN.RIM_LIT, 13, 0);              // the shaft light sampled 2 px up and a little right
setTone(T_PIT, P.C2, DYN.INK | DYN.KEEP_WET, 0, 0);
setTone(T_PITDIM, P.C1, DYN.INK | DYN.KEEP_WET, 0, 0);
setTone(T_PITHOT, P.C2, DYN.INK | DYN.KEEP_WET, 0, 40);
setTone(T_CATCH, P.K1, DYN.INK, 0, 0);
setTone(T_CATCHLIT, P.E3, DYN.INK | DYN.KEEP_WET, 0, 90);
setTone(T_DRIP, P.S5, DYN.INK | DYN.NO_SHADOW, 0, 0);

const DRIPS = 4;

function animate(i: number, env: DrawEnv): void {
  const st = env.sim.store, s = simOf(env.sim, i);
  if (!s) return;
  let r = st.rig[i] as LintelRig | null;
  if (!r) {
    r = { settle: 0, jolt: 0, shift: 0, shiftT: 120, ringT: 90, countT: 0, shown: 0, lastLand: 999, ringLand: false, ringIdle: false,
      lastStrikeT: -1, lastLiftT: -1, ringTell: false, drips: new Float32Array(DRIPS * 3), dripN: 0,
      duckT: -1, duckOut: -1, prevBx: s.bx, prevHipH: s.hipH, duckUp: 0,
      hipLag: new Float32Array(DUCK_LEAD + 1).fill(s.hipH), lagAt: 0 };
    st.rig[i] = r;
  }
  const cos = env.sim.rng.cosmetic;
  // alive detail 1: on a landing the beam settles 1 px onto the planted leg, the comb jolts 1 px
  // (MOTION 3.4 step, Mo2: the comb jolts on the contact tick and the next, t42-43, back t44; the
  // beam drops onto the planted leg a tick after contact, t43, and is back by t54)
  if (s.landT < r.lastLand) { r.settle = 13; r.jolt = 3; r.ringLand = true; }
  r.lastLand = s.landT;
  if (r.settle > 0) r.settle--;
  if (r.jolt > 0) r.jolt--;
  // the tell's rings: one at each stilt on the first flash and one on the second (R12)
  const tt = s.strikeT;
  if (tt >= 0 && ((r.lastStrikeT < LINTEL.FLASH1 && tt >= LINTEL.FLASH1) || (r.lastStrikeT < LINTEL.FLASH2 && tt >= LINTEL.FLASH2))) r.ringTell = true;
  r.lastStrikeT = tt;
  // the lift's stop: 2 to 4 drips fall from the tips and ring the line
  const stopT = LINTEL.LIFT_ANT + LINTEL.LIFT_T;
  if (s.liftT >= stopT && r.lastLiftT < stopT && !env.reducedMotion) {
    r.dripN = 2 + Math.floor(cos.next() * 3);
    for (let k = 0; k < r.dripN; k++) {
      const q = Math.floor(cos.next() * TINES);
      r.drips[k * 3] = tineX[q] + 0.5; r.drips[k * 3 + 1] = tipY[q] + 1 + Math.floor(cos.next() * 6); r.drips[k * 3 + 2] = 0.5 + cos.next() * 0.5;
    }
  }
  r.lastLiftT = s.liftT;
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
  duckAnticipation(env, s, r);
  r.lagAt = (r.lagAt + 1) % (DUCK_LEAD + 1); r.hipLag[r.lagAt] = s.hipH;
}
/** The knees' extra bow in a duck: KNEE_MAX at DUCK_H, none standing at HIP_H. */
const duckOf = (h: number): number => clamp01((LINTEL.HIP_H - h) / (LINTEL.HIP_H - LINTEL.DUCK_H)) * (LINTEL.KNEE_MAX - LINTEL.KNEE);
/** The duck's leading knee bows DUCK_LEAD ticks before the other (MOTION 3.4). */
const DUCK_LEAD = 2;

/** The duck's anticipation (MOTION 3.4: 12 ticks, hips rise 1 px), drawn: the sim ducks when the
 *  roof comes over the beam's span, so the rig looks DUCK_LOOK px ahead (what a walking beam covers
 *  in 12 ticks), and when the roof there is lower than the beam, the hips rise 1 px (peak on t6)
 *  and come back down by t12, as the sim's duck begins. Cosmetic: the sim reads none of it. */
function duckAnticipation(env: DrawEnv, s: LintelSim, r: LintelRig): void {
  const v = s.bx - r.prevBx, sinking = s.hipH < r.prevHipH - 0.01;
  r.prevBx = s.bx; r.prevHipH = s.hipH;
  const busy = s.strikeT >= 0 || s.liftT >= 0 || env.reducedMotion;
  if (r.duckT < 0 && !busy && Math.abs(v) > 0.05 && !sinking) {
    const now = beamRoom(env.sim, s.bx, s.span, s.feet[0].y, s.feet[1].y);
    const then = beamRoom(env.sim, s.bx + Math.sign(v) * DUCK_LOOK, s.span, s.feet[0].y, s.feet[1].y);
    // (room for the 1 px: no roof within reach here, the cap HIP_H, or a roof 1 px clear)
    if ((now >= LINTEL.HIP_H || now >= s.hipH + 1) && then > 0 && then < s.hipH - 0.5 && r.duckOut < 0) r.duckT = 0;
  }
  if (r.duckT >= 0) {
    r.duckT++;
    if (r.duckT > DUCK_ANT + 1 || busy) { r.duckT = -1; r.duckOut = 1; }
  }
  // one anticipation a roof: no new one until the beam has stood clear of a roof again
  if (r.duckOut > 0 && !sinking && s.hipH >= LINTEL.HIP_H - 0.5 && r.duckT < 0) r.duckOut = -1;
  // up over 7 ticks, down over 6: the look ahead sees the roof a tick before the anticipation's t0,
  // so the peak falls on t6 and the last of it on the duck's first tick
  const h = DUCK_ANT / 2 + 1;
  r.duckUp = r.duckT >= 0 ? (r.duckT <= h ? smooth(r.duckT / h) : 1 - smooth((r.duckT - h) / (DUCK_ANT / 2))) : 0;
}
/** px the duck's anticipation looks ahead: 12 ticks of a walking beam (about 0.55 px a tick). */
const DUCK_LOOK = 7;
const DUCK_ANT = 12;

const knee = new Float32Array(4);
const kOutQ = new Float32Array(2);
/** Each leg's box this frame (world px, inclusive): x0, y0, x1, y1 per leg; and whether a solid or
 *  grating tile lies in it (legHit), so a leg in open water or air costs no clip and no knee search. */
const legBox = new Int32Array(8);
const legHit = new Uint8Array(2);
const legRim = new Int32Array(8);
/** Round 3 (PF1): the box of leg q, from its hip, knee and pad (a knee bows KNEE_MAX at most, its
 *  boss 2.7 more; a pad 3 px each side), and whether any solid or grating tile touches it. */
function legBoxOf(wg: DrawEnv['sim']['world'], q: number, hx: number, hy: number, fx: number, fy: number): void {
  const x0 = Math.floor(Math.min(hx, fx)) - LINTEL.KNEE_MAX - 5, x1 = Math.ceil(Math.max(hx, fx)) + LINTEL.KNEE_MAX + 5;
  const y0 = Math.floor(Math.min(hy, fy)) - 4, y1 = Math.floor(Math.max(hy, fy)) + 1;
  legBox[q * 4] = x0; legBox[q * 4 + 1] = y0; legBox[q * 4 + 2] = x1; legBox[q * 4 + 3] = y1;
  let hit = 0;
  for (let ty = Math.floor(y0 / TILE), te = Math.floor(y1 / TILE); ty <= te && !hit; ty++) {
    for (let tx = Math.floor(x0 / TILE), xe = Math.floor(x1 / TILE); tx <= xe; tx++) {
      if (wg.solid(tx, ty, WHO.ANIMAL) || wg.tile(tx, ty) === TILE_ID.GRATE) { hit = 1; break; }
    }
  }
  legHit[q] = hit;
}
/** Clears the legs' pixels (stilts, knee bosses, pads) that stand inside a solid tile, and a
 *  swinging pad's pixels inside a grating tile (the pad passes behind it). Round 3 (PF1): the same
 *  rule, tested once per 5 px tile over the legs' boxes, and only for a leg whose box touches a
 *  solid or a grating (the polish pass's version scanned all 12,896 cells and asked the world for
 *  every leg pixel: 40 us a frame). */
function clipLegs(t: Tones, wg: DrawEnv['sim']['world'], s: LintelSim): void {
  const d = t.data, w = t.w, h = t.h;
  for (let q = 0; q < 2; q++) {
    if (!legHit[q]) continue;
    const bx0 = legBox[q * 4], by0 = legBox[q * 4 + 1], bx1 = legBox[q * 4 + 2], by1 = legBox[q * 4 + 3];
    for (let ty = Math.floor(by0 / TILE), te = Math.floor(by1 / TILE); ty <= te; ty++) {
      for (let tx = Math.floor(bx0 / TILE), xe = Math.floor(bx1 / TILE); tx <= xe; tx++) {
        const solid = wg.solid(tx, ty, WHO.ANIMAL);
        if (!solid && wg.tile(tx, ty) !== TILE_ID.GRATE) continue;
        const i0 = Math.max(0, tx * TILE - t.ox), i1 = Math.min(w - 1, tx * TILE + TILE - 1 - t.ox);
        const j0 = Math.max(0, ty * TILE - t.oy), j1 = Math.min(h - 1, ty * TILE + TILE - 1 - t.oy);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const k = j * w + i, tone = d[k];
          if (tone !== T_LEGL && tone !== T_LEGR && tone !== T_KNEE && tone !== T_MASS) continue;
          const x = i + t.ox, y = j + t.oy;
          if (tone === T_MASS) {                                      // the beam is not clipped, a pad is
            let pad = false;
            for (let p = 0; p < 2; p++) { const f = s.feet[p]; if (Math.abs(x - Math.floor(f.x)) <= 3 && y >= Math.floor(f.y) - 1 && y <= Math.floor(f.y)) pad = true; }
            if (!pad) continue;
          }
          if (solid) { d[k] = 0; continue; }
          for (let p = 0; p < 2; p++) {
            const f = s.feet[p];
            if (!f.planted && Math.abs(x - f.x) <= 4 && y >= f.y - 4 && y <= f.y + 1) { d[k] = 0; break; }
          }
        }
      }
    }
  }
}
/** Whether the knee in `knee` (its boss, r 2.7, and the thigh from the hip) touches a solid tile. */
function kneeInWall(wg: DrawEnv['sim']['world'], q: number): boolean {
  const hx = HIP[q * 2], hy = HIP[q * 2 + 1];
  const kx = knee[0], ky = knee[1];
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4;
    if (wg.solidAt(kx + Math.cos(a) * 2.7, ky + Math.sin(a) * 2.7, WHO.ANIMAL)) return true;
  }
  for (let u = 0.5; u < 1; u += 0.25) {
    const x = hx + (kx - hx) * u, y = hy + (ky - hy) * u, r = 2.8 - 0.8 * u;
    if (wg.solidAt(x - r, y, WHO.ANIMAL) || wg.solidAt(x + r, y, WHO.ANIMAL)) return true;
  }
  return false;
}
const kneeXY = new Float32Array(4);
/** The two hips this draw (left x, y, right x, y), read by kneeOf and kneeInWall from here and not
 *  passed: V8 boxes every double argument of a call it does not inline (PF3, round 3). */
const HIP = new Float64Array(4);
/** Round 3 (CM5): the knees take the strike's blow after the beam stops: the free knee reaches
 *  KNEE_SINK on t37 (9 ticks into the drop), the loaded one 1 px less on t39 (11). */
const KNEE_A_T = 9, KNEE_B_T = 11;
/** How far the two drawn knees are from mirror images about the beam's middle cx: the twin log's
 *  measure (MOTION 7.6), their heights' difference plus their distances' from cx. */
const mirrorOf = (cx: number): number => Math.abs(kneeXY[1] - kneeXY[3]) + Math.abs(Math.abs(kneeXY[0] - cx) - Math.abs(kneeXY[2] - cx));
/** Leg q's knee at offset kOut (two-bone IK), moved out of any wall (CM7), into kneeXY; and its box. */
function kneeOf(wg: DrawEnv['sim']['world'], s: LintelSim, q: number, kOut: number): void {
  const hx = HIP[q * 2], hy = HIP[q * 2 + 1];
  const f = s.feet[q];
  const fx = Math.floor(f.x) + 0.5, fy = Math.floor(f.y) + 0.5;
  const side = q === 0 ? 1 : -1;
  leg(hx, hy, fx, fy - 1, kOut, side);
  legBoxOf(wg, q, hx, hy, fx, fy);
  // CM7: a knee never stands inside a wall (r31's stair, x 220): the knee bows less, down to a
  // straight stilt, until its boss and thigh are clear of solid tiles; if even a straight stilt
  // touches the wall, the knee bows the other way, under the beam (PF1: searched only when a
  // solid or grating tile is in reach of the leg)
  if (legHit[q]) for (let kk = kOut - 1; kk >= -LINTEL.KNEE && kneeInWall(wg, q); kk -= 1) leg(hx, hy, fx, fy - 1, Math.abs(kk), kk >= 0 ? side : side === 1 ? -1 : 1);
  kneeXY[q * 2] = knee[0]; kneeXY[q * 2 + 1] = knee[1];
}
const polyBuf = new Float32Array(32);
const PITS = 5, TINES = 6;
// the comb as drawn this frame, world px (whole pixels): each tine's x, its tip's y, the hem's y
const tineX = new Float32Array(TINES), tipY = new Float32Array(TINES), hemY = new Float32Array(TINES);

/** Two-bone IK at a chosen knee offset: the bone lengths that put the knee `k` px off the line at
 *  44 / 90 of the way down, then the kit's closed form. Writes knee (0, 1) and the foot (2, 3). */
function leg(hx: number, hy: number, fx: number, fy: number, k: number, side: 1 | -1): void {
  const dx = fx - hx, dy = fy - hy, d = Math.sqrt(dx * dx + dy * dy);
  const p = d * (44 / 90);
  const a = Math.sqrt(p * p + k * k), b = Math.sqrt((d - p) * (d - p) + k * k);
  twoBone(hx, hy, fx, fy, a, b, side, knee);
}

/** Round 3 (R16): the comb tilts with the beam by whole columns. combShear(x) is the whole px column
 *  x of the plate sits below its untilted place: the beam's slope (shearK, set per draw) from its
 *  middle (shearX), rounded per column. */
let shearK = 0, shearX = 0;
// (| 0: a whole number either way, but never -0, so it stays a small integer; PF3, round 3)
const combShear = (x: number): number => Math.round(shearK * (x + 0.5 - shearX)) | 0;
/** The web (round 3, CM5): WEB_SOLID rows of solid K1 under the rail (the plate's head), then thin
 *  K1 strands every second column between the tines, WEB_STRAND to WEB_STRAND + WEB_VARY of the
 *  depth, over the THIN web: it darkens from the head down and ends in a fringe, as ref-1's does. */
const WEB_SOLID = 2, WEB_STRAND = 0.3, WEB_VARY = 0.5;
/** The comb's plate (R12, MOTION 3.4): T0 the outer tines' place along the span, SAG the hem's fall to the middle. */
const COMB = { T0: 0.07, SAG: 2 } as const;
/** The comb's fixed shape for one animal: tine q's x offset from the middle of the span, and the
 *  hem's row under it (px below the head rail's row + 1). Both depend only on the span,
 *  so the plate never changes (R12). The plate runs nearly stilt to stilt (ref-1), its hem one
 *  straight edge with a fixed 2 px sag to the middle: a rigid plate, not strands. */
function combShape(span: number, q: number, out: Float32Array): void {
  const tt = COMB.T0 + (1 - 2 * COMB.T0) * q / (TINES - 1);
  out[0] = Math.round((tt - 0.5) * span);
  out[1] = LINTEL.HANG - LINTEL.HEM - COMB.SAG + Math.round(COMB.SAG * Math.sin(tt * Math.PI));
}
/** The tooth under tine q: HEM px, one of them (fixed by the seed) a px longer, as ref-1's hem has. */
const toothOf = (seed: number, q: number): number => LINTEL.HEM + (q === 1 + (seed % (TINES - 2)) ? 1 : 0);
const shapeBuf = new Float32Array(2);

/** Whole px the comb sits below its rest place on its guides, this frame (the slide, and the
 *  1 px stops: past on the drop's stop and on the lift's, and the landing jolt). */
function combSlide(s: LintelSim, r: LintelRig | null, still: boolean): number {
  let y = Math.round(LINTEL.SLIDE * s.drop);
  if (still) return y;
  const d = s.strikeT - LINTEL.TELL_T;
  if (s.strikeT >= 0 && d >= LINTEL.DROP_T && d < LINTEL.DROP_T + 2) y += 1;          // dead stop, 1 px past, back
  const u = s.liftT - LINTEL.LIFT_ANT;
  if (s.liftT >= 0 && u >= LINTEL.LIFT_T && u < LINTEL.LIFT_T + 2) y -= 1;           // the lift's stop
  if (r && r.jolt > 0 && s.strikeT < 0 && s.liftT < 0) y += 1;                         // a landing
  return y;
}

function draw(i: number, env: DrawEnv): void {
  const st = env.sim.store, s = simOf(env.sim, i);
  if (!s) return;
  const r = st.rig[i] as LintelRig | null;
  const beh = st.behaviour[i];
  const rm = env.reducedMotion;
  const t = SCRATCH;
  const bxr = Math.round(s.bx);
  // the grid's frame of reference (its corner hashes the rims' breaks, so they travel with the
  // animal); round 3 (PF1) clears and scans only the box the frame is drawn in, inside this one
  // (PF3, round 3: whole numbers held as small integers, `| 0`, wherever they are passed to a call:
  // V8 boxes a double argument, whole or not, and the Lintel's draw made 18 KB of them a frame)
  const gox = (bxr - 52) | 0, goy = (Math.round(Math.min(s.hipL.y, s.hipR.y)) - 16) | 0;
  // the beam: hips with the rig's settle and idle weight shift
  let lx = s.hipL.x, ly = s.hipL.y, rx = s.hipR.x, ry = s.hipR.y;
  if (r && !rm) {
    if (r.settle > 0 && r.settle <= 11 && s.landK >= 0) { const v = r.settle > 6 ? 1 : 0.5; if (s.landK === 0) ly += v; else ry += v; }
    if (r.shift < 0) ly += 1; else if (r.shift > 0) ry += 1;
  }
  // the tell's rise drawn on MOTION 3.4's keys (Mo2): the gate leaves its rest on t6 and is risen
  // 2 px by t16. The sim's smooth rise first showed a whole pixel on t9; drawn, it eases out (fast
  // from the knees' first push, slow into the hold), the right hip a tick behind the left. A pose:
  // it stays under reduced motion
  if (s.strikeT >= 0 && s.strikeT <= LINTEL.TELL_T) {
    ly += tellRiseDrawn(s.strikeT) - tellRise(s.strikeT);
    ry += tellRiseDrawn(s.strikeT - 1) - tellRise(s.strikeT - 1);
  }
  // the duck's anticipation: hips 1 px up (duckAnticipation)
  if (r && r.duckUp > 0) { ly -= r.duckUp; ry -= r.duckUp; }
  // the step's anticipation (MOTION 3.4, t0-12): the beam drawn 1 px back against the carry and
  // 1 px lower over the leg that will carry it, then carried from there (-1 to +c over t12-36). A
  // pose, not a cosmetic, so it stays under reduced motion (MOTION 2.14)
  if (s.stepK >= 0) {
    const a = s.stepT <= LINTEL.STEP_ANT ? smooth(s.stepT / LINTEL.STEP_ANT) : 1 - smooth((s.stepT - LINTEL.STEP_ANT) / LINTEL.CARRY_T);
    lx -= s.stepD * a; rx -= s.stepD * a;
    if (s.stepK === 0) ry += a; else ly += a;
  }
  // the loaded leg (MOTION 3.4, solid drawing): the one carrying the beam in a step, the one the
  // idle weight shift is over, else the one that landed last; its knee is 1 px straighter
  const loaded = s.stepK >= 0 ? 1 - s.stepK : r && r.shift !== 0 && !rm ? (r.shift < 0 ? 0 : 1) : s.landK >= 0 ? s.landK : (st.seed[i] & 1);
  const span = Math.sqrt((rx - lx) * (rx - lx) + (ry - ly) * (ry - ly));
  const ux = (rx - lx) / span, uy = (ry - ly) / span;
  const nx = uy, ny = -ux;                                       // up, out of the hump
  const thick = 5, rise = 4;
  // the comb first (the beam is drawn over its head rail): one rigid stamp in whole pixels, hung
  // down its guides from the middle of the soffit, moved by translation. Round 3 (R16, CM5): it is
  // rigid with the beam, so when the beam tilts (the carry, the tell's lag) the comb tilts with it,
  // drawn by shifting whole columns (combShear), never by rotating pixels: no wedge opens at the
  // soffit, and no tine changes length or shape
  const seed = st.seed[i];
  const cx0 = Math.round((lx + rx) * 0.5), cy0 = Math.round((ly + ry) * 0.5) + combSlide(s, r, rm);
  const rail = cy0 - 1;
  shearK = (ry - ly) / (rx - lx); shearX = (lx + rx) * 0.5;
  let tipMax = rail;
  for (let q = 0; q < TINES; q++) {
    combShape(s.span, q, shapeBuf);
    tineX[q] = cx0 + shapeBuf[0]; hemY[q] = cy0 + shapeBuf[1]; tipY[q] = hemY[q] + toothOf(seed, q) + combShear(tineX[q]);
    if (tipY[q] > tipMax) tipMax = tipY[q];
  }
  // round 3 (PF1): the box the frame is drawn in this tick, inside the old fixed 104 x 124 grid:
  // hips (the beam's ends, hump and bosses), pads, knees bowed at most KNEE_MAX, the comb's teeth,
  // the pinned catch and the falling drips. Clearing, rims and the blit then touch only it
  {
    let x0 = Math.min(lx, rx, s.feet[0].x, s.feet[1].x), x1 = Math.max(lx, rx, s.feet[0].x, s.feet[1].x);
    let y1 = Math.max(s.feet[0].y, s.feet[1].y, tipMax + 1);
    if (s.caught >= 0 && s.eatT > 0) { x0 = Math.min(x0, s.caughtX); x1 = Math.max(x1, s.caughtX); y1 = Math.max(y1, s.caughtY); }
    if (r && r.dripN > 0) for (let k = 0; k < r.dripN; k++) { const dy = r.drips[k * 3 + 1]; if (dy === dy) y1 = Math.max(y1, dy + r.drips[k * 3 + 2] + 2); }
    const bx0 = Math.max(gox, Math.floor(x0) - LINTEL.KNEE_MAX - 6), bx1 = Math.min(gox + 103, Math.ceil(x1) + LINTEL.KNEE_MAX + 6);
    const by0 = Math.max(goy, Math.floor(Math.min(ly, ry)) - 14), by1 = Math.min(goy + 123, Math.ceil(y1) + 2);
    clearTones(t, (bx1 - bx0 + 1) | 0, (by1 - by0 + 1) | 0, bx0 | 0, by0 | 0);
  }
  // the plate, column by column (each column shifted whole by combShear): the head rail; under it
  // the web, solid K1 for WEB_SOLID rows (the plate's head), thin fixed strands between the tines,
  // and THIN (0.35 of what is behind) all the way down to one straight K1 hem, so it darkens from
  // the head down as ref-1's does (round 3, CM5: with the web all THIN and six 2 px tines the
  // resting comb read as six bars); a 1 px tooth under the hem half way between
  // tines, so the edge is toothed but rigid (R12). Written straight into the grid a column at a
  // time (PF1: a dot() call per web pixel cost 6 us)
  const td = t.data, tw = t.w, th = t.h;
  for (let q = 0; q < TINES - 1; q++) {
    const ax = tineX[q] | 0, bx = tineX[q + 1] | 0;          // whole px (combShape rounds them)
    for (let x = ax; x < bx; x++) {
      const sh = combShear(x);
      const hy = Math.round(hemY[q] + (hemY[q + 1] - hemY[q]) * (x - ax) / (bx - ax));
      const deep = hy - rail;
      // a strand: every second column clear of the tines, its length fixed by the seed and its place
      // on the plate (it never changes, R12), WEB_STRAND of the depth plus up to WEB_VARY more
      const strand = x > ax + 1 && x < bx - 1 && ((x - ax) & 1) === 0
        ? Math.round(deep * (WEB_STRAND + WEB_VARY * hash2((x - cx0) | 0, 7, seed & 1023))) : 0;
      const ii = x - t.ox;
      if (ii >= 0 && ii < tw) {
        for (let k = 1; k < deep; k++) {
          const jj = rail + k + sh - t.oy;
          if (jj >= 0 && jj < th) td[jj * tw + ii] = k <= WEB_SOLID || k <= strand ? T_TINE : T_WEB;
        }
      }
      dot(t, x, (rail + sh) | 0, T_TINE);                              // the head rail
      dot(t, x, (hy + sh) | 0, T_TINE);                                // the hem
    }
    const mx = Math.round((ax + bx) * 0.5) | 0;
    const my = Math.round(hemY[q] + (hemY[q + 1] - hemY[q]) * (mx - ax) / (bx - ax));
    dot(t, mx, (my + 1 + combShear(mx)) | 0, T_TINE);
  }
  for (let q = 0; q < TINES; q++) {
    const x = tineX[q] | 0, sh0 = combShear(x), sh1 = combShear(x + 1);
    for (let y = rail | 0; y <= tipY[q] - sh0; y++) dot(t, x, y + sh0, T_TINE);
    // 2 px wide at the head, tapering (round 3: to 0.45 of the depth, was 0.7: thinner bars)
    const y1 = rail + Math.round((hemY[q] - rail) * 0.45);
    for (let y = rail | 0; y <= y1; y++) dot(t, x + 1, y + sh1, T_TINE);
  }
  // the legs: thick at the hip, a knee boss, thin below, a 7 x 2 pad. The knees straighten as the
  // beam rises in the tell and bow out as it sinks
  const sinkMid = (s.sink + s.sinkR) * 0.5;
  const kneeOut = Math.max(2.5, LINTEL.KNEE + (LINTEL.KNEE_SINK - LINTEL.KNEE) * (sinkMid / LINTEL.SINK));
  // each knee's bow: the stance's, more on a leg shorter than standing (the higher pad on a stair),
  // more on a swinging leg; measured from the sim's hip, so the rig's 1 px poses (settle, weight
  // shift, anticipation) do not undo the loaded leg's straighter knee. (Capped: a wide crouch reads
  // as a spider; past the cap the stilts telescope instead.)
  for (let q = 0; q < 2; q++) {
    const f = s.feet[q], sh = q === 0 ? s.hipL : s.hipR;
    const fx = Math.floor(f.x) + 0.5, fy = Math.floor(f.y) + 0.5;
    const dl = Math.sqrt((fx - sh.x) * (fx - sh.x) + (fy - 1 - sh.y) * (fy - 1 - sh.y));
    kOutQ[q] = Math.min(LINTEL.KNEE_MAX, kneeOut + Math.max(0, s.hipH - sinkMid - dl) * 0.8
      + (f.planted ? 0 : LINTEL.KNEE_SWING * Math.sin(Math.PI * clamp01(f.t / LINTEL.SWING_T))));
  }
  const dT = s.strikeT - LINTEL.TELL_T;
  const duckOut = duckOf(s.hipH), duckLag = r ? duckOf(r.hipLag[(r.lagAt + 1) % (DUCK_LEAD + 1)]) : duckOut;
  if (s.strikeT >= 0 && dT > 0) {
    // round 3 (CM5, R16): the drop and the pin. The beam has stopped on t34 (its sink ends with the
    // comb's slide); the knees take the blow after it, the free one out to KNEE_SINK on t37, the
    // loaded one to 1 px less on t39 (follow-through: beam, knee, knee stop on three ticks)
    const k28 = LINTEL.KNEE - (LINTEL.KNEE_SINK - LINTEL.KNEE) * (LINTEL.RISE / LINTEL.SINK);   // the tell's risen knee
    const a = 1 - loaded;
    kOutQ[a] = Math.min(LINTEL.KNEE_MAX, kOutQ[a] - kneeOut + k28 + (LINTEL.KNEE_SINK - k28) * smooth(dT / KNEE_A_T));
    kOutQ[loaded] = Math.min(LINTEL.KNEE_MAX, kOutQ[loaded] - kneeOut + k28 + (LINTEL.KNEE_SINK - 1 - k28) * smooth(dT / KNEE_B_T));
  } else if (s.liftT >= 0) {
    // the lift: the loaded knee 1 px straighter than the other, as at the end of the pin
    kOutQ[loaded] = Math.max(0, Math.min(kOutQ[loaded], kOutQ[1 - loaded] - 1));
  } else if (duckOut > 0) {
    // the duck (MOTION 3.4): the knees bow out as the hips come down, up to KNEE_MAX at DUCK_H, the
    // leading knee DUCK_LEAD ticks before the other (the trailing one bows from the hips' height then)
    const lead = st.facing[i] > 0 ? 1 : 0;
    kOutQ[lead] = Math.min(LINTEL.KNEE_MAX, kOutQ[lead] + duckOut);
    kOutQ[1 - lead] = Math.min(LINTEL.KNEE_MAX, kOutQ[1 - lead] + duckLag);
    kOutQ[loaded] = Math.max(0, Math.min(kOutQ[loaded], kOutQ[1 - loaded] - 1));
  } else {
    // MOTION 3.4: the loaded leg's knee at least KNEE_LOAD straighter than the other's, so the two
    // stilts are never mirror images
    kOutQ[loaded] = Math.max(0, Math.min(kOutQ[loaded], kOutQ[1 - loaded] - LINTEL.KNEE_LOAD));
  }
  // round 3 (CM5): iron knees ratchet. Where the knees flex under load (the drop and pin, the lift,
  // the duck) each bow moves in whole px, the two half a px out of phase, so they step on different
  // ticks: round 2's knees moved in step for 23 ticks of the lift and 8 of the duck (R14 11: no twins)
  if ((s.strikeT >= 0 && dT > 0) || s.liftT >= 0 || duckOut > 0) {
    kOutQ[0] = Math.round(kOutQ[0]); kOutQ[1] = Math.round(kOutQ[1] + 0.5) - 0.5;
  }
  const wg = env.sim.world;
  // the knees first (IK, the knee-in-wall search), then the stilts drawn
  HIP[0] = lx; HIP[1] = ly; HIP[2] = rx; HIP[3] = ry;
  for (let q = 0; q < 2; q++) kneeOf(wg, s, q, kOutQ[q]);
  // round 3 (CM5): at a hold the two drawn knees are never mirror images. The loaded leg's knee is
  // KNEE_LOAD straighter, but its pad can stand nearer its hip than the other's, so the drawn knees
  // still mirrored to 0.54 px (the twin log's measure: the knees' heights and their distances from
  // the beam's middle). Where they are within 1 px of mirrored, the loaded knee straightens more
  if (s.strikeT < 0 && s.liftT < 0) {
    const cx = (lx + rx) * 0.5;
    // (each pass tries the loaded knee straighter and the other knee more bowed by the shortfall,
    // and keeps whichever leaves the pair further from mirrored: which one works depends on where
    // the pads stand under the hips)
    const other = 1 - loaded;
    for (let pass = 0; pass < 4; pass++) {
      const mir = mirrorOf(cx);
      if (mir >= LINTEL.KNEE_LOAD - 0.01) break;
      const dk = LINTEL.KNEE_LOAD - mir + 0.1;
      const kl = kOutQ[loaded], ko = kOutQ[other];
      kneeOf(wg, s, loaded, Math.max(0, kl - dk));
      const mA = kl - dk >= 0 ? mirrorOf(cx) : -1;
      kneeOf(wg, s, loaded, Math.max(0, kl));
      kneeOf(wg, s, other, Math.min(LINTEL.KNEE_MAX, ko + dk));
      const mB = mirrorOf(cx);
      if (mA > mB) {
        kneeOf(wg, s, other, ko);
        kOutQ[loaded] = kl - dk;
        kneeOf(wg, s, loaded, kOutQ[loaded]);
      } else kOutQ[other] = Math.min(LINTEL.KNEE_MAX, ko + dk);
    }
  }
  for (let q = 0; q < 2; q++) {
    const f = s.feet[q];
    const hx = q === 0 ? lx : rx, hy = q === 0 ? ly : ry;
    const fx = Math.floor(f.x) + 0.5, fy = Math.floor(f.y) + 0.5;
    const kx = kneeXY[q * 2], ky = kneeXY[q * 2 + 1];
    // the stilt's own box (its capsules 2.8 px at most from hip, knee and foot; the pad 3 px each side)
    legRim[q * 4] = Math.floor(Math.min(hx, kx, fx)) - 4; legRim[q * 4 + 1] = Math.floor(Math.min(hy, ky)) - 4;
    legRim[q * 4 + 2] = Math.ceil(Math.max(hx, kx, fx)) + 4; legRim[q * 4 + 3] = Math.floor(fy) + 1;
    const tl = q === 0 ? T_LEGL : T_LEGR;
    // (PF3: the numbers go through CAP, not as arguments, so none is boxed)
    CAP[0] = hx; CAP[1] = hy; CAP[2] = kx; CAP[3] = ky; CAP[4] = 2.8; CAP[5] = 2.0; capsuleV(t, tl);
    CAP[0] = kx; CAP[1] = ky; CAP[2] = fx; CAP[3] = fy - 1; CAP[4] = 1.8; CAP[5] = 1.3; capsuleV(t, tl);
    CAP[0] = kx; CAP[1] = ky; CAP[2] = kx; CAP[3] = ky; CAP[4] = 2.7; CAP[5] = 2.7; capsuleV(t, T_KNEE);
    const pxl = Math.floor(f.x) | 0, pyl = Math.floor(f.y) | 0;
    for (let yy = pyl - 1; yy <= pyl; yy++) for (let xx = pxl - 3; xx <= pxl + 3; xx++) dot(t, xx, yy, T_MASS);
  }
  // CM7, R12: no stilt, knee or pad pixel inside a solid tile (a shin passing a stair's corner, a
  // thigh at the edge of r31's shaft), and a swinging pad rising through a grating it is about to
  // stand on stays behind the grating until it is over it
  clipLegs(t, env.sim.world, s);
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
  CAP[0] = lx; CAP[1] = ly; CAP[2] = lx; CAP[3] = ly; CAP[4] = 4.2; CAP[5] = 4.2; capsuleV(t, T_MASS);
  CAP[0] = rx; CAP[1] = ry; CAP[2] = rx; CAP[3] = ry; CAP[4] = 4.2; CAP[5] = 4.2; capsuleV(t, T_MASS);
  for (let q = 1; q < 7; q++) {
    const tt = q / 7, h = rise * Math.pow(Math.sin(tt * Math.PI), 0.7) + thick + 0.4;
    const cx = lx + (rx - lx) * tt + nx * h, cy = ly + (ry - ly) * tt + ny * h;
    CAP[0] = cx; CAP[1] = cy; CAP[2] = cx; CAP[3] = cy; CAP[4] = 1.25; CAP[5] = 1.25; capsuleV(t, 0);
  }
  // rims: the lit S4 edge where the shaft reaches it, the unlit K3 one where it does not (broken);
  // K3 also down the outer side of each stilt (about 1 px in 3) and on both sides of the knee
  // bosses, so in an unlit room the frame keeps its legs (CM6)
  // (PF1: each over the box its body tone lies in, the breaks hashed from the old grid's corner)
  {
    const mx0 = (Math.floor(Math.min(lx, rx)) - 10) | 0, mx1 = (Math.ceil(Math.max(lx, rx)) + 10) | 0;
    const my0 = (Math.floor(Math.min(ly, ry)) - 14) | 0, my1 = (Math.ceil(Math.max(ly, ry)) + 6) | 0;
    rimBox(t, T_MASS, T_LIT, 0, -1, 3, 91 + (seed & 3), mx0, my0, mx1, my1, gox, goy, T_K3);
    for (let q = 0; q < 2; q++) {
      const px = Math.floor(s.feet[q].x) | 0, py = Math.floor(s.feet[q].y) | 0;
      rimBox(t, T_MASS, T_LIT, 0, -1, 3, 91 + (seed & 3), px - 3, py - 1, px + 3, py, gox, goy, T_K3);
    }
    for (let q = 0; q < 2; q++) {
      const kx = Math.floor(kneeXY[q * 2]) | 0, ky = Math.floor(kneeXY[q * 2 + 1]) | 0;
      rimBox(t, T_KNEE, T_K3, -1, 0, 0, 94, kx - 4, ky - 4, kx + 4, ky + 4, gox, goy);
      rimBox(t, T_KNEE, T_K3, 1, 0, 0, 95, kx - 4, ky - 4, kx + 4, ky + 4, gox, goy);
    }
    rimBox(t, T_LEGL, T_K3, -1, 0, 1.5, 96 + (seed & 3), legRim[0], legRim[1], legRim[2], legRim[3], gox, goy);
    rimBox(t, T_LEGR, T_K3, 1, 0, 1.5, 97 + (seed & 3), legRim[4], legRim[5], legRim[6], legRim[7], gox, goy);
  }
  // the pits along the soffit: dark asleep, C1 at rest, C2 aware, the tell, the count
  const asleep = beh === B.SLEEP;
  if (!asleep) {
    const aware7 = s.preyA >= 0.7;
    let hot = aware7 ? PITS : 0;
    let flash = false;
    if (s.strikeT >= 0) {
      const tt = s.strikeT;
      // brighten over 6 ticks (one pit after another), then two flashes of 6 ticks, 6 dark between,
      // then steady to the drop (MOTION.md 3.4: t0-5, t6-11, t12-17, t18-23, t24-27)
      if (tt < LINTEL.FLASH1) hot = Math.min(PITS, 1 + Math.floor(tt * PITS / LINTEL.FLASH1));
      else if (tt < LINTEL.FLASH1 + LINTEL.FLASH_T) { hot = PITS; flash = true; }
      else if (tt < LINTEL.FLASH2) hot = 0;
      else if (tt < LINTEL.FLASH2 + LINTEL.FLASH_T) { hot = PITS; flash = true; }
      else hot = PITS;
    } else if (r && r.shown > hot) hot = r.shown;
    for (let q = 0; q < PITS; q++) {
      const tt = 0.2 + 0.6 * q / (PITS - 1);
      const px = Math.round(lx + (rx - lx) * tt) | 0, py = Math.round(ly + (ry - ly) * tt) | 0;
      // counting lights the pits from the middle outward
      const order = q === 2 ? 0 : q === 1 ? 1 : q === 3 ? 2 : q === 0 ? 3 : 4;
      const lit = order < hot;
      dot(t, px, py, lit ? (flash ? T_PITHOT : T_PIT) : T_PITDIM);
      dot(t, px, py + 1, lit && flash ? T_PITHOT : T_PITDIM);     // a flash is 2 px tall
    }
  }
  // the catch, pinned where it was under the teeth, its light going out
  if (s.caught >= 0 && s.eatT > 0) {
    const cx = Math.floor(s.caughtX) | 0, cy = Math.floor(s.caughtY) | 0;
    const big = s.caughtSp === SPECIES.PLAYER;
    for (let yy = -1; yy <= 1; yy++) for (let xx = big ? -4 : -3; xx <= (big ? 4 : 3); xx++) if (Math.abs(xx) + Math.abs(yy) < (big ? 5 : 4)) dot(t, cx + xx, cy + yy, T_CATCH);
    if (s.eatT > LINTEL.EAT_S * 0.35 && (s.eatT > LINTEL.EAT_S * 0.7 || ((env.sim.tick >> 2) & 1) === 0)) dot(t, cx, cy - 1, T_CATCHLIT);
  }
  // drips after the lift: 1 x 2 px, falling to the line, where each rings
  const w = env.sim.water;
  if (r && r.dripN > 0) {
    let live = 0;
    for (let k = 0; k < r.dripN; k++) {
      const o = k * 3;
      if (!(r.drips[o + 1] === r.drips[o + 1])) continue;
      r.drips[o + 2] += 0.12; r.drips[o + 1] += r.drips[o + 2];
      const x = r.drips[o], y = r.drips[o + 1], ln = w.surfaceY(x, y);
      if ((ln === ln && y >= ln) || env.sim.world.solidAt(x, y, WHO.ANIMAL)) {
        if (ln === ln && y >= ln) w.ringAt(x, ln);
        r.drips[o + 1] = NaN; continue;
      }
      dot(t, Math.floor(x), Math.floor(y), T_DRIP); dot(t, Math.floor(x), Math.floor(y) - 1, T_DRIP);
      live++;
    }
    if (!live) r.dripN = 0;
  }
  // (gfx/dynlayer.ts blit has the fast path the Lintel builder asked for: the write inlined, the
  // ramp's entry read once per tone run, empty words skipped)
  env.layer.blit(t.data, t.w, t.h, t.ox, t.oy, false, RAMP);
  // the plate's hem shadow on the line under it, from the tell's first flash until the comb is up
  const padMid = (s.feet[0].y + s.feet[1].y) * 0.5 - 1;
  const ln0 = w.surfaceY(s.bx, padMid);
  const shading = (s.strikeT >= LINTEL.FLASH1) || s.liftT >= 0 || (s.caught >= 0 && s.eatT > 0);
  if (shading && ln0 === ln0 && ln0 > rail && ln0 < padMid) w.shade(tineX[0], tineX[TINES - 1] + 1, ln0, 0.8);
  // rings where the stilts break the line: on a landing, every 2 to 4 s standing, on the tell's two
  // flashes, and where a tooth at the line touches it (alive detail 1)
  if (r && (r.ringLand || r.ringIdle || r.ringTell)) {
    for (let q = 0; q < 2; q++) {
      const f = s.feet[q];
      const ln = w.surfaceY(f.x, f.y - 1);
      if (!(ln === ln) || ln >= f.y - 1 || ln < f.y - LINTEL.HIP_H) continue;
      if ((r.ringLand && q === s.landK) || ((r.ringIdle || r.ringTell) && f.planted)) { w.ringAt(f.x - 2, ln); w.ringAt(f.x + 2, ln); }
    }
    if (r.ringLand) {
      for (let q = 0; q < TINES; q++) {
        const ln = w.surfaceY(tineX[q], tipY[q]);
        if (ln === ln && Math.abs(tipY[q] - ln) <= 1.5) { w.ringAt(tineX[q], ln); break; }
      }
    }
    r.ringLand = false; r.ringIdle = false; r.ringTell = false;
  }
  // the tracked points for the principles sheets (debug data, MOTION.md 7)
  const mo = env.motion;
  if (mo.on && mo.id === i) {
    mo.put(TRACK.CENTRE, (lx + rx) * 0.5, (ly + ry) * 0.5);
    for (let q = 0; q < 2; q++) mo.put(TRACK.FOOT, s.feet[q].x, s.feet[q].y);
    for (let q = 0; q < 2; q++) mo.put(TRACK.KNEE, kneeXY[q * 2], kneeXY[q * 2 + 1]);
    mo.put(TRACK.HEM, cx0, (hemY[2] + hemY[3]) * 0.5 + combShear(cx0));
    mo.put(TRACK.ACT0, tineX[0], rail + combShear(tineX[0]));
    mo.put(TRACK.ACT1, tineX[TINES - 1] + 1, Math.max(tipY[0], tipY[1], tipY[2], tipY[3], tipY[4], tipY[5]));
    let iron = 0;
    const d = t.data, nn = t.w * t.h;
    for (let k = 0; k < nn; k++) if (d[k] !== 0) iron++;
    mo.flesh = 0; mo.iron = iron;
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
    feet: [], span, bx: x, hipH: LINTEL.HIP_H, sink: 0, sinkR: 0, drop: 0,
    stepK: -1, stepT: 0, stepC: 0, stepD: 0, bx0: x, toX: x, toY: pad, holdT: 0, landT: 999, landK: -1, freeze: 0, blocked: -1,
    wantX: NaN, wantY: NaN, goal: -1, via: -1, climb: 0, badGoal: -1, stalk: false, homeward: false,
    dkFrom: 0, dkTo: 0, dkT: -1, dkDur: 1,
    ghosts: makeGhosts(2), prey: -1, preyA: 0, strikeT: -1, liftT: -1, recover: 9, sinceCommit: LINTEL.GAP_S, eatT: 0,
    outReach: 0, skipPrey: -1, skipT: 0,
    caught: -1, caughtSp: 0, caughtX: 0, caughtY: 0, noPrey: (st.seed[i] >>> 8) / 16777216 * 20,
    count: 0, soundX: x, soundT: 0, ppx: env.player.wx, ppy: env.player.wy, starve: 0, atRoost: false,
    scores: new Float32Array(NB), ear: makeEar(),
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
 *  tide step re-plans its route. From the knock to the ebb it walks to the r30 roost (the same goal
 *  and nextHop as a body) and sleeps there through high slack; from the ebb it walks back to its
 *  lair; with no prey for 40 s it wades on; water over 45 px sends it to shallower ground; at a pool
 *  node with Floats within reach, one catch per CATCH_S when hungry, the rate measured on watched
 *  Lintels (R13). It never steps into the visible room to stay while a Lintel is shown there: it
 *  waits at the link; one only passing through walks on (R16). Starves 180 s at full hunger. */
function abstractStep(i: number, env: SimEnv, dt: number): void {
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
    nav.anchorPx(st.node[i], body, pxBuf);
    st.x[i] = pxBuf[0]; st.y[i] = pxBuf[1];
    const to = nav.nodes[st.node[i]].room;
    if (from !== to && from >= 0) eco.log.push(env.tick, `migrate lintel #${i} ${env.world.def.rooms[from]?.id} -> ${env.world.def.rooms[to]?.id}`);
  }
  const at = st.node[i], room = nav.nodes[at].room;
  const a = nav.anchor(at, body);
  const depth = a >= 0 ? nav.depthAt(room, a, step) : -1;
  const alarm = tide.knocked && tide.phase !== PHASE.EBB;
  const roost = alarm ? nav.roosts(SPECIES.LINTEL)[0] ?? -1 : -1;
  const routed = roost >= 0 && (roost === at || nav.cost(at, roost, body, step) < Infinity);
  let beh: number = B.FRAME, goal = -1;
  if (alarm && routed) {
    // the tide's walk to the roost, and the night there
    if (roost === at) beh = tide.phase === PHASE.HIGH_SLACK && (st.rest[i] > 0.7 || beh0 === B.SLEEP) ? B.SLEEP : B.ROOST;
    else { beh = B.ROOST; goal = roost; }
  } else if (depth > LINTEL.DEEP || (a >= 0 && !nav.legalTile(room, a, body, step))) {
    beh = B.RETREAT;
    const lt = nav.local(at, body, step), ids = nav.table.byRoom[room];
    let bd = Infinity;
    for (let m = 0; m < ids.length; m++) {
      const tt = nav.anchor(ids[m], body);
      if (tt < 0 || ids[m] === at || !nav.legalTile(room, tt, body, step)) continue;
      const c = lt[m] === Infinity ? 1e6 + Math.abs(nav.nodes[ids[m]].ty - nav.nodes[at].ty) : lt[m];
      if (c < bd) { bd = c; goal = ids[m]; }
    }
  } else if (alarm) {
    nav.anchorPx(at, body, pxBuf);
    const roost = roostNode(nav, pxBuf[0], pxBuf[1] + 2);
    if (roost === at || roost < 0) beh = tide.phase === PHASE.HIGH_SLACK && (st.rest[i] > 0.7 || beh0 === B.SLEEP) ? B.SLEEP : B.ROOST;
    else { beh = B.ROOST; goal = roost; }
  } else if (!alarm && st.home[i] >= 0 && st.home[i] !== at && (beh0 === B.ROOST || beh0 === B.SLEEP || beh0 === B.RETREAT || beh0 === B.DOWN)) {
    // from the ebb: back down the route to its lair (interfaces 2.3)
    beh = B.DOWN;
    st.target[i] = st.home[i];
    goal = st.home[i];
  } else {
    // frame here: a catch when Floats come within reach of the pool
    nav.anchorPx(at, body, pxBuf);
    const lx = pxBuf[0], ly = pxBuf[1];
    let prey = -1, most = 0;
    for (const id of nav.table.byRoom[room]) {
      const c = eco.counts[id * SPECIES_COUNT + SPECIES.FLOAT];
      if (c <= 0) continue;
      nav.anchorPx(id, BODY.LINE, pxBuf);
      if (Math.abs(pxBuf[0] - lx) > LINTEL.ABS_REACH || Math.abs(pxBuf[1] - ly) > LINTEL.REACH) continue;
      if (c > most) { most = c; prey = id; }
    }
    if (prey >= 0 && st.hunger[i] > LINTEL.HUNGRY && rnd(st.rng, i) < dt / LINTEL.CATCH_S) {
      nav.anchorPx(prey, BODY.LINE, pxBuf);
      eco.addCount(room, prey, SPECIES.FLOAT, -1);
      env.events.emit({ kind: 'death', id: -1, species: SPECIES.FLOAT, wx: pxBuf[0], wy: pxBuf[1], by: i });
      st.hunger[i] = Math.max(0, st.hunger[i] - CATCH.FLOAT);
    }
    // abstract records keep the "no prey seen" clock in vx (they do not move between nodes by it)
    st.vx[i] = prey >= 0 ? 0 : st.vx[i] + dt;
    if (beh0 === B.WADE && st.target[i] >= 0 && st.target[i] !== at) { beh = B.WADE; goal = st.target[i]; }
    else if (st.vx[i] >= (st.hunger[i] > LINTEL.HUNGRY ? LINTEL.NO_PREY_HUNGRY_S : LINTEL.NO_PREY_S)) {
      nav.anchorPx(at, body, pxBuf);
      goal = wadeNode(env, eco, nav, i, pxBuf[0], pxBuf[1] + 2, st.hunger[i] > LINTEL.HUNGRY);
      if (goal >= 0) { beh = B.WADE; st.target[i] = goal; }
      st.vx[i] = 0;
    }
  }
  st.behaviour[i] = beh;
  if (beh !== B.WADE && beh !== B.DOWN) st.target[i] = -1;
  if (goal < 0 || goal === at) { if (beh === B.WADE || beh === B.DOWN) { st.behaviour[i] = B.FRAME; st.target[i] = -1; } return; }
  const next = beh === B.DOWN ? hopToward(nav, at, goal) : nav.nextHop(at, goal, body, step);
  if (next < 0) {
    // on the ebb a route home that is still under water is waited for; one that never opens is not
    const wait = beh === B.DOWN && nav.cost(at, goal, body, 0) < Infinity;
    if (!wait && (beh === B.WADE || beh === B.DOWN)) { st.behaviour[i] = B.FRAME; st.target[i] = -1; }
    return;
  }
  // one Lintel standing per room (R13): the visible room shows another, so a Lintel whose goal is
  // in that room waits at the link. Round 3 (R16): one passing through, its goal beyond, walks on
  // past the one that lives there (eco/population.ts makes it real while it crosses the room).
  const nr = nav.nodes[next].room;
  if (nr !== room && nr === env.view.room && nav.nodes[goal].room === nr && eco.shows(nr, SPECIES.LINTEL, i)) return;
  // (round 3, EB3: home down the route at the body's homeward pace, HOLD_HOME)
  st.timer[i] = Math.max(dt, nav.cost(at, next, body, step) * (beh === B.DOWN ? LINTEL.HOME_PACE : 1));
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

