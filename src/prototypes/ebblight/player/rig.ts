// The player's rig and drawing (ENGINE.md section 1, 4.1 "How an animal reaches the screen";
// CREATURES.md 3.1; MOTION.md 3.1; RULINGS R12, R14). Cosmetic only: it reads the pose player.ts
// publishes and never writes anything the sim reads, so the physics trace is the same with the
// rig on or off (R14, "the player's hands come first"). Node-safe (no DOM, no clock, no random).
//
// Round 2: the spine rig (motion critic's CM1, CM3, CM7).
//
// The body is the model sheet bent along a spine. The locked bit patterns of eblib.py section 12
// (PLAYER_STAND, PLAYER_DIM, PLAYER_REST, PLAYER_CURL) stay the texture: a straight spine at rest
// draws them pixel for pixel, so the silhouette, the 20 px length, the eye pixel and the sac under
// the chin (R11) are the sheet's in every pose. What moves:
//   - Spine: 8 points at 2.5 px from snout to tail tip (CREATURES 3.1). Points 1-4 follow their
//     rest targets through springs that lag more down the body (kit/spring follower), then a
//     follow-the-leader pass from the snout keeps the segment lengths and the 35 degree clamp
//     (a per-segment copy of kit/chain follow, below: the kit's takes one length, and the
//     take-off stretch and landing squash lengthen only the front segments).
//   - Tail: points 4-7 are a kit/chain rope pinned at point 4: it drags behind a run, hangs and
//     slaps on a jump, floats up under water; springs (kit/chain push) pull it toward its pose.
//   - Drawing: every pixel round the spine finds its nearest segment and samples the sheet at
//     (column = 19.5 - arc length, row = 4 + distance from the spine toward the belly). Depth is
//     scaled about the feet for squash and stretch, the front segments lengthened to keep the
//     drawn area (kit/motion squashPx, MOTION.md 2.1). A turn is drawn as the body foreshortening
//     about its middle, head first and tail last (the spine itself is mirrored on the turn tick).
//   - Legs: four 1 px stubs whose feet are planted in world space and re-stepped in diagonal pairs
//     on arcs (kit/motion swing, lift 2 px; MOTION 3.1 run: 8 ticks a stride, the fore foot of a
//     pair PAIR_LAG = 2 ticks before the hind, R16). A planted foot never moves; the body slides over it.
//   - Gills: two 3-point plumes whose tips follow the head through FOLLOW.PLUME springs.
//   - Alive at rest (R12, R14): breath (sac +1 px, 180 ticks), plume flick (1 px every 120-240
//     ticks), blink (3-4 ticks every 240-420), and after 300 still ticks the snout turns 1 px toward
//     the last sound or the nearest change of light and the tail tip curls up 2 px. Seeded; no two
//     start on one tick. Reduced motion drops them (MOTION 2.14); squash, stretch and the turn stay.
//   - Rim (CM7): with the draw env the B3 / B1 choice of the rim is made once for the whole animal
//     from the light at its body, with hysteresis, so no rim pixel flips as it crosses mortar.
//     Without the env it falls back to the per-pixel DYN.RIM_DARK of round 1.
//   - Climbing: drawn over foreground statics (DYN.OVER), so rungs never cut the body (CM1).
//   - Under the line the composite turns every pixel but the sac (KEEP_WET) to K1 (R12).
//
// Round 3 (Y3: the art critic's AD2, the motion critic's CM2, CM3, CM8; RULINGS R16):
//   - The rim is decided by what is behind the back, without the player's own lamp (decideRim).
//   - Poses built: eat-bite and eat-pry (eatPose), the swim burst's stretch and gill flick, the
//     sneak's footfalls (a shoulder or hip blade rising over a stepping leg), the curl's eased
//     in-betweens (CURL_STEPS, three more stamps in the sheet's hand).
//   - Glitches: the plume tips hold their whole pixel at rest (gillShow); nothing is drawn below
//     the feet on the floor; the eye takes the nearest flesh pixel when a squash, pitch or turn
//     moves its sampled place off the flesh. The diagonal pairs plant PAIR_LAG = 2 ticks apart.
//
// Wiring (player/player.ts): animate(env) { rig.animate(pose, env.reducedMotion, env) },
//   draw(env) { rig.draw(pose, env.layer, env.lamps, env) }, with pose.swim (mode === 'swim') and pose.buffer
//   (ticks of a buffered jump, 0 when none). Without an env (a test) the rig works from the pose alone: swimming
//   is inferred from the box, the snout looks up, the rim stays per pixel, and no tracked points are written.
import { DT, DYN, LIGHT, P, TILE, TRACK, WHO, type DrawEnv, type DynLayer, type LampList } from '../contracts';
import { hash2 } from '../core/rng';
import { push, rope, ropeCollide } from '../kit/chain';
import { SCRATCH, clearTones, line1 } from '../kit/raster';
import { follower, reset, track, type Follower } from '../kit/spring';
import { EASE, FOLLOW, liftAt, makeMove, mix, moveAt, nextAt, preset, pulse, smooth, span, squashPx, swing } from '../kit/motion';

/* ---------- the locked patterns (eblib.py section 12), facing right ---------- */

export const PLAYER_STAND = [
  '.........gg.........',
  '..........gggrrrrr..',
  '......rrrrrr######e#',
  '..rrrr########oOOo#.',
  'tttt##########oOOo..',
  '.....##....##..oo...',
] as const;
export const PLAYER_DIM = [
  '.........gg.........',
  '..........gggrrrrr..',
  '......rrrrrr######e#',
  '..rrrr#############.',
  'tttt###########o....',
  '.....##....##.......',
] as const;
export const PLAYER_CURL = [
  '....rrrrr.....',
  '..rr#####rr...',
  '.r#########rg.',
  't####oo#####gg',
  'tt###oo###ttg.',
  '.tttttttttt...',
] as const;
export const PLAYER_REST = [
  '.........gg.........',
  '..........gggrrrr...',
  '......rrrrrr######e#',
  't.rrrr#######ooo###.',
  'tt###########oOo##..',
] as const;
/** Round 2: the curl's first key pose (head and body tucked, the tail still out behind), drawn in
 *  the sheet's hand for the rest-curl action (MOTION 3.1: head first, body, tail wraps last). */
export const PLAYER_CURL_IN = [
  '........rrrrr.....',
  '......rr#####rr...',
  '.....r#########rg.',
  '..rrr####oo#####gg',
  'tttt#####oo###tg..',
  '.........##.......',
] as const;
/** Round 2: the curl's second key pose (MOTION 3.1 rest-curl, t12-20: the body rounded, the tail
 *  halfway round under it; it wraps last). */
export const PLAYER_CURL_MID = [
  '......rrrrr.....',
  '....rr#####rr...',
  '...r#########rg.',
  '.tr####oo#####gg',
  'tt#####oo###ttg.',
  '..ttttt.........',
] as const;

/** What player.ts publishes every tick for the rig. World px; the box is the collision box. */
export type PoseName = 'stand' | 'low' | 'rest' | 'curl' | 'climb';
export interface BodyPose {
  pose: PoseName;
  facing: 1 | -1;
  side: 1 | -1;                 // climb: the side the wall or rung is on (the belly faces it)
  x0: number; y0: number;       // box left and top
  w: number; h: number;
  speed: number;                // px/s along the ground or the wall, for the leg shuffle
  air: boolean;
  glow: number;                 // the sim's glow (also the lamp)
  alive: boolean;
  deadFor: number;              // seconds since death; the sac fades over 2 s
  /** Round 2, optional (lane Y2 fills them; the rig infers them when absent): swimming, and the
   *  ticks a jump has been buffered for (the crouch shown before a buffered take-off, R14). */
  swim?: boolean;
  buffer?: number;
  /** Round 3 (CM2), optional: what Eat is doing. 0 none, 1 biting growth, 2 prying a Stud. */
  eat?: number;
  /** Ticks into the eat cycle: growth, since Eat was pressed or since the last bite (the sim bites
   *  on t30, EAT_GROWTH_T); a Stud, since the pry began (PRY_T, 72 ticks). */
  eatT?: number;
  /** Bites the sim has taken since Eat was pressed (growth): the first cycle has its anticipation
   *  on t0-3, a later one starts with the snout coming back off the nick. */
  bites?: number;
  /** Round 3 (CM2), optional: ticks since a swim burst was pressed (t0 = the press), 999 none. */
  burst?: number;
}

/* ---------- tones and ramps ---------- */

const T_FLESH = 1, T_RIM = 2, T_EYE = 3, T_O1 = 4, T_O2 = 5;
const RIM_PIXEL = 0, RIM_B3 = 1, RIM_B1 = 2;
/** Six ramps: the rim per pixel (round 1), all B3 or all B1 (decided per animal), each plain or
 *  drawn over foreground statics (climbing). */
const RAMPS: Uint8Array[] = [];
for (let over = 0; over < 2; over++) for (let rimKind = 0; rimKind < 3; rimKind++) {
  const r = new Uint8Array(6 * 4), o = over ? DYN.OVER : 0;
  const set = (t: number, pal: number, mode: number, param: number, bloom: number) => {
    r[t * 4] = pal + 1; r[t * 4 + 1] = mode | o; r[t * 4 + 2] = param; r[t * 4 + 3] = bloom;
  };
  set(T_FLESH, P.B1, DYN.INK, 0, 0);
  if (rimKind === RIM_PIXEL) set(T_RIM, P.B3, DYN.RIM_DARK, P.B1 + 1, 0);
  else set(T_RIM, rimKind === RIM_B3 ? P.B3 : P.B1, DYN.INK, 0, 0);
  set(T_EYE, P.B4, DYN.INK, 0, 0);
  set(T_O1, P.O1, DYN.INK | DYN.KEEP_WET, 0, 170);
  set(T_O2, P.O2, DYN.INK | DYN.KEEP_WET, 0, 255);
  RAMPS.push(r);
}

const CHAR_TONE: Readonly<Record<string, number>> = {
  '#': T_FLESH, r: T_RIM, g: T_RIM, t: T_RIM, e: T_EYE, o: T_O1, O: T_O2,
};

function grid(rows: readonly string[]): { w: number; h: number; t: Uint8Array } {
  const h = rows.length, w = rows[0].length, t = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) t[y * w + x] = CHAR_TONE[rows[y][x]] ?? 0;
  return { w, h, t };
}

type Sac = 0 | 1 | 2 | 3;      // none, ember, half, full (CREATURES 3.2)
const sacOf = (g: number): Sac => (g <= 0.001 ? 0 : g < 0.15 ? 1 : g < 0.55 ? 2 : 3);

/* ---------- the sheets the spine samples (20 wide; rows from the top; floor under the last row) ---------- */

const SW = 20;
const STAND_H = 6, REST_H = 5;
/** Stand family with the sac of each size; gills and leg stubs taken out (the rig draws them). */
function standSheet(sac: Sac): Uint8Array {
  const g = (sac === 3 ? grid(PLAYER_STAND) : grid(PLAYER_DIM)).t;
  const at = (x: number, y: number, t: number) => { g[y * SW + x] = t; };
  if (sac === 0) at(15, 4, 0);
  if (sac === 2) { at(15, 4, T_O2); at(16, 4, T_O1); at(15, 5, T_O1); at(16, 5, T_O1); }
  for (let x = 0; x < 14; x++) if (g[5 * SW + x] === T_FLESH) g[5 * SW + x] = 0;
  stripGills(g);
  return g;
}
/** Rest family (lying: sneak, crawl, rest, death): the sac pressed between chin and floor. */
function restSheet(sac: Sac): Uint8Array {
  const g = grid(PLAYER_REST).t;
  if (sac !== 3) {
    const at = (x: number, y: number, t: number) => { g[y * SW + x] = t; };
    for (const [x, y] of [[13, 3], [14, 3], [15, 3], [13, 4], [14, 4], [15, 4]]) at(x, y, T_FLESH);
    if (sac === 1) at(14, 4, T_O1);
    if (sac === 2) { at(14, 3, T_O1); at(15, 3, T_O1); at(14, 4, T_O2); at(15, 4, T_O1); }
  }
  stripGills(g);
  return g;
}
/** The gill pixels of the sheet (rows 0-1, x 9-12) are drawn as plumes instead. */
function stripGills(g: Uint8Array): void {
  for (const [x, y] of [[9, 0], [10, 0], [10, 1], [11, 1], [12, 1]]) g[y * SW + x] = 0;
}
/** Where one breath adds its pixel of O1 (R12: the sac swells 1 px), per family and sac size. */
const BREATH_STAND: readonly (readonly number[])[] = [[], [15, 5], [17, 4], [17, 5]];
const BREATH_REST: readonly (readonly number[])[] = [[], [15, 4], [16, 4], [16, 4]];
const EYE_X = 18, EYE_Y = 2;

const STAND_SHEETS = [0, 1, 2, 3].map((s) => standSheet(s as Sac));
const REST_SHEETS = [0, 1, 2, 3].map((s) => restSheet(s as Sac));
const SHEET = new Uint8Array(SW * STAND_H);      // this frame's copy: blink and breath applied

/** Curl stamps (14 wide; the in-between 18): the sac a slow ember (2 x 2 O1; 1 px at an ember). */
function curlGrid(rows: readonly string[], sac: Sac): { w: number; h: number; t: Uint8Array } {
  const g = grid(rows);
  if (sac >= 2) return g;
  const sx = rows[3].indexOf('o');
  for (const [x, y] of [[sx, 3], [sx + 1, 3], [sx, 4], [sx + 1, 4]]) g.t[y * g.w + x] = T_FLESH;
  if (sac === 1) g.t[4 * g.w + sx] = T_O1;
  return g;
}
/** Round 3 (CM8): the curl's in-betweens, one column narrower each, in the sheet's hand: the back
 *  starts to round with the head still up (19), the dome with the tail half round (17), the tail
 *  wrapping under (15). With the three key poses they make a 20 to 14 px move on whole columns. */
export const PLAYER_CURL_19 = [
  '...................',
  '.......rrrrr.gg....',
  '....rrr#####rrr#e#.',
  '.rrrr######oo######',
  'ttt########oo####g.',
  '..........##.......',
] as const;
export const PLAYER_CURL_17 = [
  '.......rrrrr.....',
  '.....rr#####rr...',
  '....r#########rg.',
  '.rrr####oo#####gg',
  'ttt#####oo###tg..',
  '..ttt...##.......',
] as const;
export const PLAYER_CURL_15 = [
  '.....rrrrr.....',
  '...rr#####rr...',
  '..r#########rg.',
  'tr####oo#####gg',
  'tt####oo###ttg.',
  '.ttttttt.......',
] as const;
const CURL_GRIDS = [0, 1, 2, 3].map((s) => curlGrid(PLAYER_CURL, s as Sac));
const CURL_IN_GRIDS = [0, 1, 2, 3].map((s) => curlGrid(PLAYER_CURL_IN, s as Sac));
const CURL_MID_GRIDS = [0, 1, 2, 3].map((s) => curlGrid(PLAYER_CURL_MID, s as Sac));
const CURL_19_GRIDS = [0, 1, 2, 3].map((s) => curlGrid(PLAYER_CURL_19, s as Sac));
const CURL_17_GRIDS = [0, 1, 2, 3].map((s) => curlGrid(PLAYER_CURL_17, s as Sac));
const CURL_15_GRIDS = [0, 1, 2, 3].map((s) => curlGrid(PLAYER_CURL_15, s as Sac));
/** Round 3 (CM8, R14 6 slow in and slow out): the curl's 20 to 14 px on whole columns, one column
 *  a step, on the ticks where an eased 20-tick move crosses each column: 1 px at t3, t7, t10, t12,
 *  t15, t19 (gaps 4, 3, 2, 3, 4: slow in, slow out). Head first (stops t12 on the 16 px pose), the
 *  body, the tail wraps last (t19). Before t3 the lying spine is drawn. */
const CURL_STEPS = [3, 7, 10, 12, 15, 19];
const CURL_SEQ = [CURL_19_GRIDS, CURL_IN_GRIDS, CURL_17_GRIDS, CURL_MID_GRIDS, CURL_15_GRIDS, CURL_GRIDS];
const CURL_AT = 19;

/* ---------- the spine ---------- */

const N = 8, SEG = 2.5, SNOUT_C = 19.5, REF_ROW = 4;
const GILL_TIP_C = [9.5, 10.5];
const COS_T = Math.cos((35 * Math.PI) / 180), SIN_T = Math.sin((35 * Math.PI) / 180);
// Spine springs for points 1-4 (point 0 is the snout, set directly): stiffer at the head, later
// down the body. Lag 60 z / (pi f): 1.1, 1.6, 2.1, 2.6 ticks.
const SPINE_F = [0, 9, 7, 5.5, 4.4], SPINE_Z = [0, 0.55, 0.6, 0.6, 0.6];
// Tail rope (points 4-7): spring toward the pose, gravity, drag.
const TAIL_K = [0, 0, 0, 0, 0, 420, 340, 280];   // px/s^2 per px of error, points 5-7
const SPINE_MAX = [0, 0.5, 0.8, 1.1, 1.4];        // px a body point may trail its place
const TAIL_MAX = [0, 0, 0, 0, 0, 0.9, 1.6, 3];   // px a rope point may trail its place (5-6 carry the hips)
const TAIL_DRAG = 0.22, TAIL_G_AIR = 160, TAIL_G_GROUND = 0, TAIL_G_WET = -40;

/** kit/chain follow with one length per segment (the kit's takes one length for the chain). */
function followVar(pts: Float32Array, n: number, segs: Float32Array): void {
  let px = 0, py = 0, havePrev = false;
  for (let i = 1; i < n; i++) {
    const ax = pts[(i - 1) * 2], ay = pts[(i - 1) * 2 + 1];
    let dx = ax - pts[i * 2], dy = ay - pts[i * 2 + 1];
    let d = Math.sqrt(dx * dx + dy * dy);
    if (d < 1e-6) { dx = havePrev ? px : 1; dy = havePrev ? py : 0; d = 1; }
    dx /= d; dy /= d;
    if (havePrev && dx * px + dy * py < COS_T) {
      const s = px * dy - py * dx >= 0 ? SIN_T : -SIN_T;
      dx = px * COS_T - py * s; dy = px * s + py * COS_T;
    }
    pts[i * 2] = ax - dx * segs[i - 1];
    pts[i * 2 + 1] = ay - dy * segs[i - 1];
    px = dx; py = dy; havePrev = true;
  }
}

/* ---------- feet ---------- */

// Hip columns on the sheet (the stubs of row 5): hind far, hind near, fore far, fore near.
const HIP_C = [5.5, 6.5, 11.5, 12.5];
// Diagonal pairs (MOTION 3.1): pair A = fore far + hind near, pair B = fore near + hind far; the
// fore foot of a pair plants PAIR_LAG ticks before the hind (R16: two ticks apart, so the twin log
// does not count the pair; round 2 had 1). Phase offsets in strides (fore 0, hind +PAIR_LAG ticks).
const PAIR_LAG = 2;
const FOOT_PAIR = [1, 0, 0, 1];                 // 0 = A, 1 = B
const FOOT_FORE = [false, false, true, true];

/* ---------- the rig ---------- */

export interface PlayerRig {
  /** Every tick, cosmetic only. `env` (optional) gives sounds, light, water and the world. */
  animate(b: BodyPose, reducedMotion: boolean, env?: DrawEnv): void;
  /** Once per rendered frame: the body into the dynamic layer, the organ lamp into the list. */
  draw(b: BodyPose, layer: DynLayer, lamps: LampList, env?: DrawEnv): void;
  /** The sac's drawn size after its follower, 0..1 (for tests). */
  readonly sac: number;
  /** The drawn spine of the last draw, snout to tail tip, x, y packed (for tests and tools). */
  readonly spine: Float32Array;
}

const SEED = 0x51a7;                               // the player's own seed for its alive details
const IDLE_LOOK = 300, CURL_TAIL_AT = 314, CURL_TAIL_T = 30;
const BREATH_T = 180;

export function createRig(): PlayerRig {
  // Sac follower: CREATURES 3.1 (FOLLOW.SAC: f 2 Hz, z 0.6, r 1.2: it swells past, then settles).
  let sac = -1;
  const sacF = preset(FOLLOW.SAC, 0);

  // Spine: simulated points (world px), springs, segment lengths.
  const pts = new Float32Array(N * 2);
  const tgt = new Float32Array(N * 2);
  const segs = new Float32Array(N - 1).fill(SEG);
  const fx: Follower[] = [], fy: Follower[] = [];
  for (let i = 0; i < 5; i++) { fx.push(follower(SPINE_F[i] || 1, SPINE_Z[i] || 1, 0, 0)); fy.push(follower(SPINE_F[i] || 1, SPINE_Z[i] || 1, 0, 0)); }
  const tail = new Float32Array(4 * 4);          // rope: points 4..7 (x, y, px, py)
  // Drawn spine (after the turn's foreshortening and the pixel snap).
  const dp = new Float32Array(N * 2);
  // Gill tips: [A, B] x [x, y] followers on the tips' world places; gillOff = where the spring
  // has the tip minus its rest place on the head (the lag, the flick, the sweep).
  const gill: Follower[] = [];
  for (let k = 0; k < 4; k++) gill.push(preset(FOLLOW.PLUME, 0));
  const gillOff = new Float32Array(4);
  const gillTipX = new Float32Array(2), gillTipY = new Float32Array(2);
  // Feet: planted world points; swing state.
  const footX = new Float32Array(4), footY = new Float32Array(4);
  const fromX = new Float32Array(4), fromY = new Float32Array(4);
  const swingU = new Float32Array(4).fill(-1);  // -1 planted, 0..1 swinging
  const out2 = new Float32Array(2);

  let have = false, tick = 0;
  let lastX = 0, lastY = 0, vx = 0, vy = 0;      // box velocity, px/s (measured from the pose)
  let facing: 1 | -1 = 1, wasAir = false, wasPose: PoseName = 'stand';
  let peakY = 0, airT = 0;
  // Action clocks (ticks since the event; large = none).
  let tTake = 999, tLand = 999, landPx = 0, tTurn = 999, tStart = 999, tStop = 999, tStroke = 999;
  let tCurl = 999, tUncurl = 999;
  let gaitPh = 0, prevSpeed = 0, still = 0;
  let wetGuess = 0;
  // Alive details.
  let nextFlick = 0, flickT = 999, flickWhich = 0, nextBlink = 0, blinkT = 999, blinkLen = 3;
  let breath0 = 0, lookDX = 0, lookDY = -1, soundX = 0, soundY = 0, soundAt = -9999;
  const lightRing = new Float32Array(8);
  let lightDir = -1, lightAt = -9999;
  let rimDark = -1;                              // -1 undecided, 0 B1, 1 B3
  // Pose layers computed in animate() for draw().
  let kyFront = 1, kyBody = 1, stretchFront = 0, pitchPx = 0, headDip = 0, hipDip = 0, hipBack = 0;
  let headAhead = 0, lookOn = 0, tailCurl = 0, breathOn = false, gillSweep = 0;
  let sheetH = STAND_H, gx = 0, gy = 1;          // the support direction (belly side): floor or wall
  // Round 2 polish (Mo2, MOTION 3.1 key ticks): the tail tip's keyed poses. While an action names
  // the tail's keys (run-start trail, run-stop swing, take-off hang, swim stroke, idle curl) the rope
  // is held on the body's line and the tip is drawn at its key offset: px behind the rest line
  // (along the body, away from the snout) and px up; points 5-6 take 1/3 and 2/3 of it. Between
  // keyed windows the rope simulates as before (R14 4: pose to pose, simulated between).
  let tailKeyed = false, tkBack = 0, tkUp = 0, tkWhip = false;   // whip: the bend is at the tip (the stroke)
  // the body's sub-pixel snap of the last draw (the tracked points are the rig's own, before it)
  let snapX = 0, snapY = 0;
  // run-stop: hips 1 px lower t1-5 (drawn on the spine points, after their springs)
  let stopDip = 0;
  const turnU = new Float32Array(N).fill(1);
  let isSwim = false;
  // Round 3 (CM2): eating. eatFwd is the snout's offset along the body this tick (+ forward to
  // the food, - pulled back); at a release it eases back from where it was over EAT_RELEASE ticks.
  let eatFwd = 0, eatWas = 0, eatRelT = 999, eatRelFrom = 0, eatLean = 0;
  // Round 3 (CM3): the plume tips' shown offsets, whole px, moved only past a dead band, so a tip
  // resting on a pixel boundary never toggles with the spring's last thousandths (the gill pixel
  // that blinked on a 24-tick period through the whole idle)
  const gillShow = new Float32Array(4);
  let wasQuiet = false;
  // Round 3 (CM8): the sneak's footfalls: a shoulder or hip blade rises 1 px over a stepping leg
  let sneaking = false;

  /** A cut, a placement or the first tick: the body laid down at rest where the pose is. */
  const start = (b: BodyPose) => {
    have = true; facing = b.facing; layDown(b); vx = 0; vy = 0;
    wasAir = b.air; wasPose = b.pose; peakY = b.y0 + b.h; schedule(tick);
    breath0 = Math.floor(hash2(SEED, 3) * BREATH_T);
    lastX = b.x0 + b.w / 2; lastY = b.y0 + b.h / 2;
    tTake = tLand = tTurn = tStart = tStop = tStroke = tCurl = tUncurl = 999;
    still = 0; gaitPh = 0; wetGuess = 0;
    eatFwd = 0; eatWas = 0; eatRelT = 999; eatRelFrom = 0; eatLean = 0; gillShow.fill(0);
  };

  const schedule = (now: number) => {
    // seeded, and never starting on the same tick as another alive detail (R14)
    nextFlick = nextAt(now, SEED, 1, 120, 240);
    nextBlink = nextAt(now + 37, SEED, 2, 240, 420);
    if (nextBlink === nextFlick) nextBlink++;
  };

  /** Where the snout is, and which way the body lies, for the pose: the rest targets. */
  const restTargets = (b: BodyPose) => {
    const floor = b.y0 + b.h;
    if (b.pose === 'climb') {
      gx = b.side; gy = 0;
      const face = b.side > 0 ? b.x0 + b.w : b.x0;
      const refX = face - 2 * b.side;
      for (let i = 0; i < N; i++) { tgt[i * 2] = refX; tgt[i * 2 + 1] = b.y0 + 0.5 + i * SEG + Math.min(i, 3) * stretchFront; }
      sheetH = STAND_H;
      return;
    }
    gx = 0; gy = 1;
    const low = b.pose === 'rest' || b.pose === 'low';
    sheetH = low ? REST_H : STAND_H;
    const refY = floor - (sheetH - REF_ROW);
    const snoutX = facing > 0 ? b.x0 + b.w - 0.5 : b.x0 + 0.5;
    for (let i = 0; i < N; i++) { tgt[i * 2] = snoutX - facing * (i * SEG + Math.min(i, 3) * stretchFront); tgt[i * 2 + 1] = refY; }
  };

  const layDown = (b: BodyPose) => {
    restTargets(b);
    pts.set(tgt);
    for (let i = 1; i < 5; i++) { reset(fx[i], pts[i * 2]); reset(fy[i], pts[i * 2 + 1]); }
    for (let k = 0; k < 4; k++) {
      const o = k * 4, j = (4 + k) * 2;
      tail[o] = pts[j]; tail[o + 1] = pts[j + 1]; tail[o + 2] = pts[j]; tail[o + 3] = pts[j + 1];
    }
    for (let k = 0; k < 2; k++) {
      fwdOn(pts, GILL_TIP_C[k], 0.5, sheetH, 1, 1);
      reset(gill[k * 2], out2[0]); reset(gill[k * 2 + 1], out2[1]);
      gillOff[k * 2] = 0; gillOff[k * 2 + 1] = 0;
    }
    for (let f = 0; f < 4; f++) { homeOf(f); footX[f] = out2[0]; footY[f] = out2[1]; swingU[f] = -1; }
    turnU.fill(1);
  };

  /** The rest place of foot f under its hip (out2), on the support line. */
  const homeOf = (f: number) => {
    // hip on the drawn spine at the stub's column, then 2 px toward the support (row 5's centre)
    const s = SNOUT_C - HIP_C[f];
    const j = Math.min(N - 2, Math.floor(s / SEG)), u = s / SEG - j;
    const x = mix(pts[j * 2], pts[j * 2 + 2], u), y = mix(pts[j * 2 + 1], pts[j * 2 + 3], u);
    const depth = sheetH - REF_ROW - 0.5;          // row 5's centre standing, row 4's lying
    out2[0] = x + gx * depth; out2[1] = y + gy * depth;
  };

  /** Mirror everything simulated about x = cx (the turn: drawn as a foreshortening). */
  const mirror = (cx: number) => {
    for (let i = 0; i < N; i++) pts[i * 2] = 2 * cx - pts[i * 2];
    for (let i = 1; i < 5; i++) { fx[i].y = 2 * cx - fx[i].y; fx[i].xp = 2 * cx - fx[i].xp; fx[i].yd = -fx[i].yd; }
    for (let k = 0; k < 4; k++) { tail[k * 4] = 2 * cx - tail[k * 4]; tail[k * 4 + 2] = 2 * cx - tail[k * 4 + 2]; }
    for (const k of [0, 2]) { gill[k].y = 2 * cx - gill[k].y; gill[k].xp = 2 * cx - gill[k].xp; gill[k].yd = -gill[k].yd; }
  };

  const rig: PlayerRig = {
    get sac() { return Math.max(0, sac); },
    get spine() { return dp; },

    animate(b, reducedMotion, env) {
      tick++;
      /* ---- sac follower ---- */
      let target = b.alive ? b.glow : b.glow * Math.max(0, 1 - b.deadFor / 2);
      if (!b.alive && b.deadFor >= 2) target = 0;
      if (sac < 0 || reducedMotion) { sac = target; reset(sacF, target); }
      else { sac = track(sacF, target); if (sac < 0) sac = 0; }

      /* ---- velocity, cuts and the pose's events ---- */
      const cx = b.x0 + b.w / 2, cy = b.y0 + b.h / 2;
      const jumpPx = have ? Math.abs(cx - lastX) + Math.abs(cy - lastY) : 999;
      if (!have || jumpPx > 12) { start(b); return; }
      vx = (cx - lastX) / DT; vy = (cy - lastY) / DT;
      lastX = cx; lastY = cy;
      tTake++; tLand++; tTurn++; tStart++; tStop++; tStroke++; tCurl++; tUncurl++;

      // swimming: from player.ts when it says so, else from the box (not in the air, not on a
      // tile boundary or moving up and down for 3 ticks running)
      if (b.swim !== undefined) isSwim = b.swim;
      else if (env) isSwim = env.sim.player.inWater && !b.air && b.pose === 'stand' && Math.abs(((b.y0 + b.h) / TILE) % 1) > 1e-3;
      else {
        const off = !b.air && b.pose === 'stand' && (Math.abs((((b.y0 + b.h) / TILE) % 1 + 1) % 1) > 1e-3 || Math.abs(vy) > 1);
        wetGuess = off ? Math.min(6, wetGuess + 1) : Math.max(0, wetGuess - 2);
        isSwim = wetGuess >= 3;
      }
      const ground = !b.air && !isSwim && b.pose !== 'climb' && b.pose !== 'curl';

      if (b.pose === 'curl' && wasPose !== 'curl') tCurl = 0;
      if (b.pose !== 'curl' && wasPose === 'curl') { tUncurl = 0; layDown(b); coilTail(b); }
      if (b.air && !wasAir) { airT = 0; peakY = b.y0 + b.h; if (vy < -30) tTake = 0; }
      if (b.air) { airT++; peakY = Math.min(peakY, b.y0 + b.h); }
      if (!b.air && wasAir && !isSwim && b.pose !== 'climb') { tLand = 0; landPx = b.y0 + b.h - peakY; }
      if (b.facing !== facing && b.pose !== 'climb') {
        // the turn: the spine is mirrored now and drawn foreshortening back, head first
        facing = b.facing; tTurn = 0; mirror(cx);
        for (let f = 0; f < 4; f++) if (swingU[f] >= 0) swingU[f] = -1;
      }
      if (b.pose === 'climb') facing = b.facing;
      const speed = b.speed;
      if (ground && speed >= 4 && prevSpeed < 4) tStart = 0;
      if (ground && prevSpeed > 30 && speed < prevSpeed - 4 && tStop > 30) tStop = 0;
      if (isSwim && speed > 4 && tStroke >= (speed > 45 ? 30 : 36)) tStroke = 0;     // 36 ticks a stroke (was 37)
      prevSpeed = speed;
      still = ground && speed < 1 && Math.abs(vy) < 1 ? still + 1 : 0;

      /* ---- pose layers (R14: poses over the physics, from the input tick) ---- */
      kyFront = 1; kyBody = 1; stretchFront = 0; pitchPx = 0; headDip = 0; hipDip = 0; hipBack = 0; headAhead = 0;
      gillSweep = 0;
      // take-off: stretch t0-5 (front 1 px thinner, segments +0.5 px, snout 2 px up), back by t10
      if (tTake <= 10 && b.air) {
        const u = tTake < 5 ? 1 : 1 - smooth(span(tTake, 5, 5));
        kyFront = mix(1, 5 / 6, u); stretchFront = TAKE_LEN * u; pitchPx = 2 * u;
      } else if (b.air && vy > 90) {
        kyFront = 5 / 6; stretchFront = 0.5;                         // falling fast: stretched, snout level
      }
      // buffered crouch (only when player.ts says a jump is buffered)
      if (b.air && (b.buffer ?? 0) > 0) { headDip = 1; kyFront = Math.min(kyFront, 5 / 6); }
      // landing: squash 2 px L0-L1, 1 px L2-L3, rest from L4 (under 6 px of fall: 1 px for 4 ticks)
      if (tLand <= 3 && !b.air) {
        const px = landPx < 6 ? 1 : tLand <= 1 ? 2 : 1;
        const len = squashPx(75, 6, -px) / 10;                   // front length that keeps its area
        kyFront = (6 - px) / 6; stretchFront = (len - 7.5) / 3; kyBody = (12 - px) / 12;
        if (tLand === 0 && landPx >= 6) for (let k = 1; k < 4; k++) push(tail, k, 0, 600 * k, 0);
      }
      // run-start: hips 1 px back and head 1 px down t0-2, front +1 px t0-6, head 1 px ahead t6, settle t14
      if (tStart <= 14 && ground) {
        if (tStart <= 2) { hipBack = 1; headDip = 1; }
        if (tStart <= 6) stretchFront = Math.max(stretchFront, 0.33);
        // the overshoot peaks on t6 and eases back (whole pixel t6-8); not inside a turn, whose run
        // restarts as the body comes round (Mo2: it held the head 1 px out t11-13 of the turn)
        if (tStart >= 6 && tStart <= 8 && tTurn > 24) headAhead = 1 - 0.15 * (tStart - 6);
      }
      // run-stop: hips 1 px lower and front 1 px longer t0-5, head 1 px past t5-7 and at rest on t8,
      // the tail's keys below. The rig sees the stop one tick late (physics still moves a whole
      // stride's tick on the release tick, so the speed first drops on t1): tStop 0 is t1, and the
      // keys are laid one tick earlier on tStop (Mo2: head at rest measured t10 against t8)
      stopDip = 0;
      if (tStop <= 20 && ground) {
        // (a turn's slowdown keeps the push-off's length but not the stop's dip and overshoot)
        if (tStop <= 4) { stopDip = tTurn > 24 ? 1 : 0; stretchFront = Math.max(stretchFront, 0.33); }
        if (tStop >= 4 && tStop <= 6 && tTurn > 24) headAhead = 1;
      }
      // the run cycle: hips dip 1 px once a stride (stride ticks 1-2)
      if (ground && speed >= 4) {
        const strideT = mix(16, 8, Math.min(1, Math.max(0, (speed - 20) / 36)));
        gaitPh += 1 / strideT;
        if (gaitPh >= 1) gaitPh -= 1;
        const k = gaitPh * 8;
        if (speed > 30 && k >= 1 && k < 3) hipDip = Math.max(hipDip, 1);
      } else if (b.pose === 'climb' && speed >= 4) {
        gaitPh += 1 / 12; if (gaitPh >= 1) gaitPh -= 1;
      }
      // the swim stroke: 8 ticks of stroke (tail sweeps 3 px down and back, front 1 px longer), then glide
      if (isSwim && tStroke <= 8) stretchFront = Math.max(stretchFront, 0.33);
      if (isSwim && tStroke > 8 && speed > 4) gillSweep = 1;
      // the swim burst (CM2, MOTION 3.1 swim-burst): t0 (the press) to t15 stretched, length +2 px
      // and depth 6 to 5; t15-27 back to rest (smooth); the gills flat t0-15, then 1 px past their
      // rest (forward) t18-22. Without the clock (a test) the burst's speed stands for it.
      const tb = b.burst ?? (isSwim && speed > 45 ? 0 : 999);
      if (isSwim && tb <= BURST_SETTLE) {
        const u = tb < BURST_HOLD ? 1 : 1 - smooth(span(tb, BURST_HOLD, BURST_SETTLE - BURST_HOLD));
        kyFront = Math.min(kyFront, mix(1, 5 / 6, u)); kyBody = Math.min(kyBody, mix(1, 11 / 12, u));
        stretchFront = Math.max(stretchFront, (2 / 3) * u);
        gillSweep = tb < BURST_HOLD ? 1.5 : tb >= 18 && tb <= 22 ? -1 : 0;
      }
      // eating (CM2, MOTION 3.1 eat-bite and eat-pry): the snout's offset along the body
      eatPose(b, !b.air && b.pose !== 'curl');
      if (eatFwd !== 0) {
        // forward: the front lengthens to the food and thins (area kept, R14 1); back: it bunches
        stretchFront += eatFwd / 3;
        if (eatFwd > 0) kyFront = Math.min(kyFront, mix(1, 5 / 6, Math.min(1, eatFwd / 2)));
        else kyFront = Math.max(kyFront, 1 + 0.12 * Math.min(1, -eatFwd / 2));
      }
      if (eatLean > 0) hipBack = Math.max(hipBack, eatLean);
      // the sneak (CM8): low on the floor and moving; its footfalls are drawn in drawSpine
      sneaking = ground && (b.pose === 'rest' || b.pose === 'low') && speed >= 4;

      /* ---- alive details (R12, R14) ---- */
      const alive = b.alive && b.pose !== 'curl' && !reducedMotion;
      if (env && alive) senseAround(env, b);
      if (alive && tick >= nextFlick) {
        flickT = 0; flickWhich = hash2(SEED, tick) < 0.5 ? 0 : 1;
        nextFlick = nextAt(tick, SEED, 1, 120, 240);
        if (nextFlick === nextBlink) nextFlick++;
      } else flickT++;
      if (b.alive && !reducedMotion && tick >= nextBlink) {
        blinkT = 0; blinkLen = 3 + (hash2(SEED, tick + 5) < 0.5 ? 0 : 1);
        nextBlink = nextAt(tick, SEED, 2, 240, 420);
        if (nextBlink === nextFlick) nextBlink++;
      } else blinkT++;
      breathOn = alive && still >= 30 && ((tick + breath0) % BREATH_T) < BREATH_T / 2;
      if (still === IDLE_LOOK) pickLook(b);
      // the look is 1 px: it is drawn whole from t300 (a 1 px move over 12 ticks shows as one step
      // on its middle tick, t306: Mo2), and holds
      lookOn = alive && still >= IDLE_LOOK ? 1 : 0;
      tailCurl = alive && still >= CURL_TAIL_AT ? smooth(span(still, CURL_TAIL_AT, CURL_TAIL_T)) : 0;
      tailKeys(b, ground, reducedMotion);

      /* ---- the spine ---- */
      if (b.pose === 'curl') { wasAir = b.air; wasPose = b.pose; return; }
      restTargets(b);
      // pose offsets on the targets (y down; "up" is -g)
      const ux = -gx, uy = -gy;                  // up, away from the support
      const bx = b.pose === 'climb' ? 0 : -facing, by = b.pose === 'climb' ? 1 : 0;   // along the body, snout to tail
      for (let i = 0; i < N; i++) {
        let up = 0, back = 0;
        if (i <= 3) up += pitchPx * (1 - i / 3);
        if (i === 0) { up -= headDip; back -= headAhead; }
        // eating: the front stretches (or bunches) by eatFwd and the whole line moves with it, so the
        // snout reaches eatFwd px and the body from point 3 back stays where it stands
        back -= eatFwd;
        if (i >= 4 && i <= 6) { up -= hipDip; back += hipBack; }   // the hips: the hind stubs hang from 5-6
        if (i === 0 && lookOn > 0) { back -= lookDX * lookOn; up -= lookDY * lookOn; }
        tgt[i * 2] += ux * up + bx * back; tgt[i * 2 + 1] += uy * up + by * back;
      }
      // segment lengths: the front stretches (take-off, landing squash, run push-off, stroke)
      for (let j = 0; j < N - 1; j++) segs[j] = j < 3 ? SEG + stretchFront : SEG;
      // snout set directly (the head leads); points 1-4 on their springs; then lengths and clamp
      pts[0] = tgt[0]; pts[1] = tgt[1];
      for (let i = 1; i < 5; i++) {
        if (reducedMotion) { reset(fx[i], tgt[i * 2]); reset(fy[i], tgt[i * 2 + 1]); }
        pts[i * 2] = track(fx[i], tgt[i * 2]); pts[i * 2 + 1] = track(fy[i], tgt[i * 2 + 1]);
        // a body point trails its place by at most SPINE_MAX px: late, never loose
        const ex = pts[i * 2] - tgt[i * 2], ey = pts[i * 2 + 1] - tgt[i * 2 + 1], e = Math.sqrt(ex * ex + ey * ey);
        if (e > SPINE_MAX[i]) {
          const k = SPINE_MAX[i] / e;
          pts[i * 2] = tgt[i * 2] + ex * k; pts[i * 2 + 1] = tgt[i * 2 + 1] + ey * k;
          fx[i].y = pts[i * 2]; fy[i].y = pts[i * 2 + 1];
        }
      }
      followVar(pts, 5, segs);
      // tail rope, pinned at point 4
      tail[0] = pts[8]; tail[1] = pts[9];
      const wet = isSwim;
      const gAcc = wet ? TAIL_G_WET : ground ? TAIL_G_GROUND : TAIL_G_AIR;
      // where the tail wants to be: straight on along the body (floats 1 px up under water; on a
      // run it swings 1 px either side a stride, 2 ticks late; idle: the tip curls up 2 px)
      const swingY = ground && speed > 30 ? Math.sin((gaitPh - 2 / 8) * 2 * Math.PI) : 0;
      const strokeY = wet && tStroke <= 8 ? 3 * Math.sin((tStroke / 8) * Math.PI) : 0;
      for (let k = 1; k < 4; k++) {
        const i = 4 + k;
        let up = wet ? 0.5 * k : 0;
        up += swingY * (k / 3);
        up -= strokeY * (k / 3);
        if (k === 3) up += 2 * tailCurl;
        let ax = (tgt[i * 2] + ux * up - tail[k * 4]) * TAIL_K[i], ay = (tgt[i * 2 + 1] + uy * up - tail[k * 4 + 1]) * TAIL_K[i];
        if (k === 3 && tailCurl > 0) ax -= bx * 120 * tailCurl;          // toward the body
        push(tail, k, ax, ay, 0);
      }
      rope(tail, 4, SEG, 0, gAcc, TAIL_DRAG, 3);
      for (let k = 1; k < 4; k++) {
        const i = 4 + k, o = k * 4;
        const ex = tail[o] - tgt[i * 2], ey = tail[o + 1] - tgt[i * 2 + 1], e = Math.sqrt(ex * ex + ey * ey);
        if (e > TAIL_MAX[i]) {
          const c = TAIL_MAX[i] / e, nx = tgt[i * 2] + ex * c, ny = tgt[i * 2 + 1] + ey * c;
          tail[o + 2] += nx - tail[o]; tail[o + 3] += ny - tail[o + 1];
          tail[o] = nx; tail[o + 1] = ny;
        }
      }
      if (env) ropeCollide(tail, 4, env.sim.world, WHO.PLAYER, 0.5, 0.3);
      if (ground || b.pose === 'rest' || b.pose === 'low') {
        // the tail lies on the floor: at most 1 px below the spine's rest line (a slap)
        const refY = b.y0 + b.h - (sheetH - REF_ROW) + 1;
        for (let k = 1; k < 4; k++) if (tail[k * 4 + 1] > refY) { tail[k * 4 + 1] = refY; tail[k * 4 + 3] = Math.min(tail[k * 4 + 3], refY); }
      }
      if (reducedMotion) {
        // MOTION 2.14: no follow-through; the tail lies on its rest line
        for (let k = 1; k < 4; k++) {
          const x = pts[8] + bx * k * SEG, y = pts[9] + by * k * SEG;
          tail[k * 4] = x; tail[k * 4 + 1] = y; tail[k * 4 + 2] = x; tail[k * 4 + 3] = y;
        }
      }
      for (let k = 1; k < 4; k++) { pts[(4 + k) * 2] = tail[k * 4]; pts[(4 + k) * 2 + 1] = tail[k * 4 + 1]; }
      // the 35 degree clamp down the whole chain, tail included (no kink the sheet cannot bend
      // round); the rope keeps its velocity through the correction
      followVar(pts, N, segs);
      for (let k = 1; k < 4; k++) {
        const o = k * 4, dx = pts[(4 + k) * 2] - tail[o], dy = pts[(4 + k) * 2 + 1] - tail[o + 1];
        tail[o] += dx; tail[o + 1] += dy; tail[o + 2] += dx; tail[o + 3] += dy;
      }
      if (tailKeyed) {
        // a keyed window: the tip lies on its rest target (the body's line, no spring lag), the
        // rope between it and the hip, still (it simulates again from there when the window ends);
        // the key offset is drawn in drawSpine
        // (on the ground the front's stretch does not push the tip back: the hip-to-tip run gives it)
        const tx = tgt[14] + (ground ? facing * 3 * stretchFront : 0), ty = tgt[15];
        for (let k = 1; k < 4; k++) {
          const o = k * 4, x = mix(pts[8], tx, k / 3), y = mix(pts[9], ty, k / 3);
          tail[o] = x; tail[o + 1] = y; tail[o + 2] = x; tail[o + 3] = y;
          pts[(4 + k) * 2] = x; pts[(4 + k) * 2 + 1] = y;
        }
      }

      /* ---- the turn: drawn foreshortening; the tail is flung up as the body flips and lands late ---- */
      if (tTurn === 4 && !reducedMotion) for (let k = 1; k < 4; k++) push(tail, k, -bx * 300 * k, -700 * k, 0);
      for (let i = 0; i < N; i++) turnU[i] = tTurn > 40 ? 1 : moveAt(TURN_MOVE, tTurn - TURN_LATE[i]);

      /* ---- gills: tips trail the head (FOLLOW.PLUME), flick, sweep back in a glide ---- */
      const flick = flickT < 12 ? pulse(flickT, 1, 4, 6, EASE.SMOOTH) : 0;
      const quiet = still >= GILL_SETTLE;      // the springs have settled: a body at rest on the floor
      for (let k = 0; k < 2; k++) {
        fwdOn(pts, GILL_TIP_C[k], 0.5, sheetH, kyFront, kyBody);
        const rx = out2[0], ry = out2[1];
        const up = flickWhich === k ? flick : 0;
        const tx = rx + bx * gillSweep + ux * up, ty = ry + by * gillSweep + uy * up;
        if (reducedMotion) { reset(gill[k * 2], tx); reset(gill[k * 2 + 1], ty); }
        gillOff[k * 2] = track(gill[k * 2], tx) - rx;
        gillOff[k * 2 + 1] = track(gill[k * 2 + 1], ty) - ry;
        const rawX = gillOff[k * 2], rawY = gillOff[k * 2 + 1];
        // a 1 px plume never trails more than 2 px from its place (a fall would stretch it)
        gillOff[k * 2] = Math.max(-1.5, Math.min(1.5, gillOff[k * 2]));
        // never raised like an ear (R11): a plume lifts only on its flick, and never trails up a fall
        const upMax = gy !== 0 ? 0.4 + up : 1;
        gillOff[k * 2 + 1] = Math.max(-upMax, Math.min(1, gillOff[k * 2 + 1]));
        // the spring holds what it shows (Mo2): a clamped plume keeps no hidden swing that
        // carries it on for 30 ticks after the body has stopped (run-stop gills t31 against t14)
        if (gillOff[k * 2] !== rawX) { gill[k * 2].y = rx + gillOff[k * 2]; gill[k * 2].yd = 0; }
        if (gillOff[k * 2 + 1] !== rawY) { gill[k * 2 + 1].y = ry + gillOff[k * 2 + 1]; gill[k * 2 + 1].yd = 0; }
        // what is drawn (CM3): while the body moves, the spring's own place; once it has been still
        // GILL_SETTLE ticks, whole px moved only past a dead band, so a tip at rest on a pixel
        // boundary never toggles
        for (let a = k * 2; a < k * 2 + 2; a++) {
          if (!quiet) gillShow[a] = gillOff[a];
          else if (!wasQuiet || reducedMotion || Math.abs(gillOff[a] - gillShow[a]) >= GILL_DEAD) gillShow[a] = Math.round(gillOff[a]);
        }
      }

      /* ---- feet ---- */
      stepFeetOwn(b, ground, speed);
      wasQuiet = quiet;

      wasAir = b.air; wasPose = b.pose;
    },

    draw(b, layer, lamps, env) {
      const g = sac < 0 ? b.glow : sac;
      const size = sacOf(g);
      const lampOn = b.alive || b.deadFor < 2;
      const rampIdx = (b.pose === 'climb' ? 3 : 0) + (env ? decideRim(env, b) : RIM_PIXEL);
      const ramp = RAMPS[rampIdx];
      let ox = 0, oy = 0, tw = 0, th = 0, tones: Uint8Array;
      let flesh = 0;
      if (!have) start(b);
      let step = -1;
      if (b.pose === 'curl') for (let k = 0; k < CURL_STEPS.length; k++) if (tCurl >= CURL_STEPS[k]) step = k;
      if (b.pose === 'curl' && step >= 0) {
        // curl: the eased in-betweens (CM8): head first, the body, the tail wraps last
        const cg = CURL_SEQ[step][size];
        tones = SCRATCH.data;
        clearTones(SCRATCH, cg.w, cg.h, 0, 0);
        const flip = b.facing < 0;
        for (let y = 0; y < cg.h; y++) for (let x = 0; x < cg.w; x++) SCRATCH.data[y * cg.w + (flip ? cg.w - 1 - x : x)] = cg.t[y * cg.w + x];
        if (tCurl >= CURL_AT && b.alive && ((tick + breath0) % (BREATH_T * 2)) < BREATH_T && size >= 1) {
          // a slow breath in sleep: the ember sac one pixel larger, half of a 6 s cycle
          const bx0 = size === 1 ? 6 : 7, sx = flip ? cg.w - 1 - bx0 : bx0;
          if (SCRATCH.data[4 * cg.w + sx] === T_FLESH) SCRATCH.data[4 * cg.w + sx] = T_O1;
        }
        tw = cg.w; th = cg.h;
        // the head end stays where the lying body had it (the box's front); the tail comes in
        // (round 2 centred each stamp, so the head stepped 2 px out and back as it curled)
        ox = flip ? Math.round(b.x0) : Math.round(b.x0 + b.w) - cg.w; oy = Math.round(b.y0 + b.h) - th;
        layer.blit(tones, tw, th, ox, oy, false, ramp);
      } else {
        drawSpine(b, size);
        tones = SCRATCH.data; tw = SCRATCH.w; th = SCRATCH.h; ox = SCRATCH.ox; oy = SCRATCH.oy;
        layer.blit(tones, tw, th, ox, oy, false, ramp);
      }
      // the organ lamp at the sac's centre (eblib.player 'lamp')
      let sx = 0, sy = 0, n = 0;
      for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
        const t = tones[y * tw + x];
        if (t !== 0) flesh++;
        if (t !== T_O1 && t !== T_O2) continue;
        sx += x; sy += y; n++;
      }
      lamps.heroOn = lampOn;
      if (n > 0) { lamps.heroX = ox + sx / n + 0.5; lamps.heroY = oy + sy / n + 0.5; }
      else { lamps.heroX = b.x0 + b.w / 2; lamps.heroY = b.y0 + b.h / 2; }
      const glow = b.alive ? b.glow : b.glow * Math.max(0, 1 - b.deadFor / 2);
      lamps.heroRadius = 16 + 40 * glow;
      lamps.heroGain = LIGHT.HERO_GAIN * (b.alive ? 1 : Math.max(0, 1 - b.deadFor / 2));
      // tracked points for the principles sheets (MOTION.md 7): the player is id 0
      if (env && env.motion.on && env.motion.id === 0) {
        const m = env.motion;
        if (b.pose === 'curl') {
          // the curl's own extent (Mo2): head and tail pixels of the stamp, so the sheet's body box
          // is the whole curl (with the centre alone it was clipped to 13 px)
          const fr = b.facing > 0;
          m.put(TRACK.CENTRE, b.x0 + b.w / 2, b.y0 + b.h / 2);
          m.put(TRACK.HEAD, fr ? ox + tw - 0.5 : ox + 0.5, oy + 2.5);
          m.put(TRACK.TAIL, fr ? ox + 0.5 : ox + tw - 0.5, oy + th - 1.5);
        } else {
          // the rig's own points, before the whole body's sub-pixel snap (Mo2): a part's offset
          // from the body is then exact, not the snap's 0-1 px sawtooth against the sim's position
          const qx = snapX, qy = snapY;
          m.put(TRACK.CENTRE, (dp[6] + dp[8]) / 2 - qx, (dp[7] + dp[9]) / 2 - qy);
          m.put(TRACK.HEAD, dp[0] - qx, dp[1] - qy);
          // the tail tip: its drawn pixel, 1.5 px on from the last spine point (sheet column 0)
          const tx = dp[14] - dp[12], ty = dp[15] - dp[13], tl = Math.sqrt(tx * tx + ty * ty) || 1;
          m.put(TRACK.TAIL, dp[14] + (tx / tl) * 1.5 - qx, dp[15] + (ty / tl) * 1.5 - qy);
          for (let f = 0; f < 4; f++) m.put(TRACK.FOOT, footX[f], footY[f]);
          m.put(TRACK.PART, gillTipX[0] - qx, gillTipY[0] - qy);
          m.put(TRACK.PART, gillTipX[1] - qx, gillTipY[1] - qy);
          m.put(TRACK.ACT0, dp[0] - 3 - qx, dp[1] - 3 - qy);
          m.put(TRACK.ACT1, dp[0] + 3 - qx, dp[1] + 3 - qy);
        }
        m.flesh = flesh; m.iron = 0;
      }
    },
  };

  /* ---------- helpers that need the rig's state ---------- */

  /** Eating (CM2; MOTION 3.1 eat-bite and eat-pry): sets eatFwd (px, the snout along the body,
   *  + toward the food) and eatLean (px the hips lean back on a tug). Poses only: the bite's nick
   *  and the pry's kill are the sim's, on the sim's ticks (player.ts eat()).
   *  - Bite, first cycle: t0-2 the head 1 px back (anticipation, from the press tick), t3-6 the
   *    snout 2 px forward to the growth (smooth), held to t30, the gills flick 1 px on t7.
   *  - Bite, a later cycle (the sim bit on t30 and starts again): t0-6 back off the nick to rest
   *    (smooth), t6-8 1 px back, t9-12 forward 2 px, held; the gills flick on t13.
   *  - Pry, three tugs of 24 ticks: t0-8 the head 2 px back (ease in; the hips lean 1 px back),
   *    t8-11 snaps forward to 1 px past rest (ease out), t11-24 holds against the shell.
   *  - Released early: the snout eases back to rest from where it was over EAT_RELEASE ticks. */
  const eatPose = (b: BodyPose, can: boolean) => {
    const kind = can && b.alive ? (b.eat ?? 0) : 0;
    const t = b.eatT ?? 0;
    eatLean = 0;
    if (kind === 1) {
      if ((b.bites ?? 0) === 0) {
        eatFwd = t < 3 ? -1 : t < 6 ? mix(-1, 2, smooth(span(t, 3, 3))) : 2;
        if (t === 7) flickNow(b);
      } else {
        eatFwd = t < 6 ? mix(2, 0, smooth(span(t, 0, 6))) : t < 9 ? -1 : t < 12 ? mix(-1, 2, smooth(span(t, 9, 3))) : 2;
        if (t === 13) flickNow(b);
      }
    } else if (kind === 2) {
      const p = t % PRY_TUG, from = t < PRY_TUG ? 0 : 1;
      if (p < 8) { const u = span(p, 0, 8); eatFwd = mix(from, -2, u * u); eatLean = u > 0.3 ? 1 : 0; }
      else if (p < 11) { const u = span(p, 8, 3); eatFwd = mix(-2, 1, 1 - (1 - u) * (1 - u)); }
      else eatFwd = 1;
    } else {
      if (eatWas !== 0) { eatRelT = 0; eatRelFrom = eatFwd; }
      eatFwd = eatRelT < EAT_RELEASE ? mix(eatRelFrom, 0, smooth(span(eatRelT + 1, 0, EAT_RELEASE))) : 0;
      eatRelT++;
    }
    eatWas = kind;
  };
  /** A plume flick now (the secondary action of a bite, R14 8): the alive details' flick, once. */
  const flickNow = (b: BodyPose) => {
    flickT = -1; flickWhich = b.facing > 0 ? 0 : 1;
  };

  /** The tail tip's keyed poses this tick (MOTION 3.1; Mo2): sets tailKeyed, tkBack, tkUp. The
   *  latest event's keys win (a stop replaces a start's trail, a take-off replaces both). */
  const tailKeys = (b: BodyPose, ground: boolean, rm: boolean) => {
    tailKeyed = false; tkBack = 0; tkUp = 0; tkWhip = false;
    if (rm || !b.alive || b.pose === 'climb' || b.pose === 'curl' || tTurn <= 30) return;   // a turn draws its own tail
    if (b.air && tTake <= 8) {
      // take-off: the tail hangs, lowest (2 px under the body line) on t3, level on t8
      const t = tTake;
      tailKeyed = true; tkUp = -(t < 1 ? 0 : t < 3 ? 1 : t < 5 ? 2 : t < 8 ? 1 : 0);
    } else if (isSwim) {
      // the stroke: the tip sweeps an arc 3 px down and back up, lowest on t4 (pulled in along the
      // body so the tail keeps its length); the glide: trailing straight (MOTION 3.1 swim)
      tailKeyed = true; tkWhip = true; tkUp = tStroke <= 8 ? -3 * Math.sin((tStroke / 8) * Math.PI) : 0;
      tkBack = -(TAIL_LEN - Math.sqrt(TAIL_LEN * TAIL_LEN - tkUp * tkUp));
    } else if (ground && tStop <= 19 && tStop < tStart) {
      // run-stop (tStop 0 is t1): the tip swings forward 1 px, 2 px and 1 px up at t5, settles t20
      const t = tStop + 1;
      tailKeyed = true; tkBack = -(t < 5 ? 1 : t < 13 ? 2 : t < 20 ? 1 : 0); tkUp = t >= 5 && t < 13 ? 1 : 0;
    } else if (ground && tStart <= 20) {
      // run-start: the tip holds its place to t2, trails from t3, 2 px behind its rest line t8-12,
      // settles t20
      const t = tStart;
      tailKeyed = true; tkBack = t < 3 ? 0 : t < 8 ? 1 : t < 13 ? 2 : t < 20 ? 1 : 0;
    } else if (tailCurl > 0) {
      // idle: the tip curls up toward the body, 1 px at t329 and 2 px at t344 (t314-344)
      tailKeyed = true; tkUp = still >= CURL_TAIL_AT + CURL_TAIL_T ? 2 : still >= CURL_TAIL_AT + CURL_TAIL_T / 2 ? 1 : 0; tkBack = -tkUp / 2;
    }
  };

  /** The tail coiled under the body (leaving the curl: it unwinds on its springs in ~8 ticks). */
  const coilTail = (b: BodyPose) => {
    const floor = b.y0 + b.h;
    for (let k = 1; k < 4; k++) {
      const x = pts[8] + facing * k * 1.6, y = floor - 2 - (k === 3 ? 1 : 0);
      tail[k * 4] = x; tail[k * 4 + 1] = y; tail[k * 4 + 2] = x; tail[k * 4 + 3] = y;
      pts[(4 + k) * 2] = x; pts[(4 + k) * 2 + 1] = y;
    }
  };

  /** Sounds and changes of light round the animal, for the idle look (R12). */
  const senseAround = (env: DrawEnv, b: BodyPose) => {
    const ev = env.sim.events.now;
    const cx = b.x0 + b.w / 2, cy = b.y0 + b.h / 2;
    for (let i = 0; i < ev.length; i++) {
      const e = ev[i];
      if (e.kind === 'sound' && e.by !== 0) { soundX = e.wx; soundY = e.wy; soundAt = tick; }
    }
    if (tick % 30 === 0) {
      // the light 20 px out in eight directions; the biggest change since the last look
      let best = 0.02, dir = -1;
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const v = env.sim.light.at(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20, 0);
        const d = Math.abs(v - lightRing[k]);
        if (lightAt > -9999 && d > best) { best = d; dir = k; }
        lightRing[k] = v;
      }
      if (dir >= 0) { lightDir = dir; lightAt = tick; } else if (lightAt === -9999) lightAt = tick - 9000;
    }
  };

  /** The idle look: 1 px toward the last sound, else the nearest change of light, else up. */
  const pickLook = (b: BodyPose) => {
    let dx = 0, dy = -1;
    const cx = b.x0 + b.w / 2, cy = b.y0 + b.h / 2;
    if (soundAt > lightAt && soundAt > -9999) { dx = soundX - cx; dy = soundY - cy; }
    else if (lightDir >= 0) { const a = (lightDir * Math.PI) / 4; dx = Math.cos(a); dy = Math.sin(a); }
    // in the body's own terms: forward (+) or back along the facing, up or down
    const fwd = dx * facing;
    if (Math.abs(dy) >= Math.abs(fwd) * 0.6) { lookDX = 0; lookDY = dy < 0 ? -1 : 1; }
    else { lookDX = fwd > 0 ? 1 : -1; lookDY = 0; }
    if (lookDY > 0 && b.pose !== 'climb') { lookDY = 0; lookDX = fwd >= 0 ? 1 : -1; }   // never into the floor
  };

  /** The rim's colour for the whole animal (CM7): B3 where what is behind it is dark, B1 where it
   *  is lit, with a 20 % hysteresis band so it never flips frame to frame. Round 3 (AD2, R16 "the
   *  player is always findable"): decided by what is behind the back row, never by its own lamp.
   *  Round 2 read the light at the body with the organ's lamp in it, so at any glow the rim was B1
   *  (0 rim px in all 24 lights-off stills and on every dark backdrop). Now: the mean of the light
   *  without the player's lamp (LightField.at's `except` 0) on the back row and the row above it,
   *  from behind the tail to the snout (on a wall: the column outside the back, and the body's). */
  const decideRim = (env: DrawEnv, b: BodyPose): number => {
    const L = env.sim.light;
    let v = 0;
    if (b.pose === 'climb') {
      const xo = b.side > 0 ? b.x0 - 1 : b.x0 + b.w + 1, xm = b.x0 + b.w / 2;
      for (let k = 0; k < 4; k++) { const y = b.y0 + 1 + (k * (b.h - 2)) / 3; v += L.at(xo, y, 0) + L.at(xm, y, 0); }
    } else {
      const tailX = facing > 0 ? b.x0 - 4 : b.x0 + b.w + 4;
      for (let k = 0; k < 4; k++) {
        const x = k === 3 ? tailX : b.x0 + 1 + (k * (b.w - 2)) / 2;
        v += L.at(x, b.y0 - 1, 0) + L.at(x, b.y0 + 1, 0);
      }
    }
    v /= 8;
    const hi = RIM_LIGHT * 1.2, lo = RIM_LIGHT / 1.2;
    if (rimDark < 0) rimDark = v < RIM_LIGHT ? 1 : 0;
    else if (rimDark === 1 && v > hi) rimDark = 0;
    else if (rimDark === 0 && v < lo) rimDark = 1;
    return rimDark === 1 ? RIM_B3 : RIM_B1;
  };

  /** Plant, lift and re-step the four feet (MOTION 3.1). Ground or wall; tucked in the air and
   *  trailing in water. */
  const stepFeetOwn = (b: BodyPose, ground: boolean, speed: number) => {
    const climbing = b.pose === 'climb';
    const support = ground || climbing;
    for (let f = 0; f < 4; f++) {
      homeOf(f);
      const hx = out2[0], hy = out2[1];
      if (!support) {
        // air and water: the feet ride with the body, tucked 1 px back (and up in water)
        const back = climbing ? 0 : -facing;
        // (in the air the stubs stay on the sheet's row 5, tucked back: the drawn area holds)
        footX[f] = hx + back * (isSwim ? 1.5 : 1); footY[f] = hy - (isSwim ? 1 : 0);
        swingU[f] = -1;
        continue;
      }
      // the support line: the floor (feet's y) or the wall face (feet's x); a foot that is off it
      // (a landing, a step up or down, a grab) is set on it under its hip at once
      const supY = b.y0 + b.h - 0.5, supX = b.side > 0 ? b.x0 + b.w - 0.5 : b.x0 + 0.5;
      const hxs = climbing ? supX : hx, hys = climbing ? hy : supY;
      if (swingU[f] < 0 && (climbing ? Math.abs(footX[f] - supX) > 0.6 : Math.abs(footY[f] - supY) > 0.6)) {
        footX[f] = hxs; footY[f] = hys;
      }
      const vAlong = climbing ? vy : vx;
      const moving = speed >= 4;
      const strideT = climbing ? 12 : mix(16, 8, Math.min(1, Math.max(0, (speed - 20) / 36)));
      if (swingU[f] >= 0) {
        // swinging: on an arc toward a spot ahead of the hip by a quarter of a stride
        swingU[f] += 2 / strideT;
        const lead = (vAlong * (strideT / 60)) / 4;
        const tx = climbing ? supX : hx + lead, ty = climbing ? hy + lead : supY;
        const u = Math.min(1, swingU[f]);
        swing(fromX[f], fromY[f], tx, ty, 2, -gx, -gy, u, EASE.SMOOTH, out2);
        footX[f] = out2[0]; footY[f] = out2[1];
        if (swingU[f] >= 1) { swingU[f] = -1; footX[f] = tx; footY[f] = ty; }
        continue;
      }
      // planted: lift on this foot's beat while moving; re-step when the body has left it
      const off = climbing ? Math.abs(footY[f] - hy) : Math.abs(footX[f] - hx);
      let lift = false;
      if (moving) {
        const ph = (((gaitPh - FOOT_PAIR[f] * 0.5 - (FOOT_FORE[f] ? 0 : PAIR_LAG / strideT)) % 1) + 1) % 1;
        lift = ph >= 0.5 && ph < 0.5 + 1.5 / strideT && off > 0.6;
      } else if (off > 1.6) {
        // standing: one foot at a time, the one left furthest behind
        let worst = -1, wd = 1.6;
        for (let k = 0; k < 4; k++) {
          if (swingU[k] >= 0) { worst = -2; break; }
          homeOf(k);
          const d = climbing ? Math.abs(footY[k] - out2[1]) : Math.abs(footX[k] - out2[0]);
          if (d > wd) { wd = d; worst = k; }
        }
        lift = worst === f;
        homeOf(f);
      }
      if (lift) { swingU[f] = 0; fromX[f] = footX[f]; fromY[f] = footY[f]; }
    }
  };

  /** Draw the bent body into SCRATCH: legs, then the sheet sampled along the spine, then gills. */
  const drawSpine = (b: BodyPose, size: Sac) => {
    // the sheet for this frame: family, sac size, breath, blink
    // (the curl's first ticks, before its first in-between, are the lying body: CURL_STEPS)
    const low = b.pose === 'rest' || b.pose === 'low' || b.pose === 'curl';
    const base = low ? REST_SHEETS[size] : STAND_SHEETS[size];
    const hS = low ? REST_H : STAND_H;
    SHEET.set(base.subarray(0, SW * hS));
    if (breathOn && size > 0) {
      const at = (low ? BREATH_REST : BREATH_STAND)[size];
      if (at.length) SHEET[at[1] * SW + at[0]] = T_O1;
    }
    // the eye is placed after the sampling (a turned head must never lose its one pixel)
    SHEET[EYE_Y * SW + EYE_X] = T_FLESH;
    const eyeOpen = b.alive && blinkT >= blinkLen;

    // the drawn spine: the turn's foreshortening about the box middle, then the pixel snap
    const cx = b.x0 + b.w / 2;
    for (let i = 0; i < N; i++) {
      let x = pts[i * 2], y = pts[i * 2 + 1];
      if (tTurn <= 40 && b.pose !== 'climb') {
        // the body flips on the move's middle (t4-5, when the physics head chunk crosses); a
        // foreshortened in-between drops columns of the sheet and breaks the area rule
        const c = turnU[i] < 0.5 ? -1 : 1;
        x = cx + (x - cx) * c;
        if (i === 0) y -= (tTurn <= 2 ? -1 : 0) + liftAt(1, Math.min(1, turnU[0]));
      }
      dp[i * 2] = x; dp[i * 2 + 1] = y;
    }
    if (tTurn <= 40 && b.pose !== 'climb' && turnU[4] >= 0.5) {
      // the late tail (MOTION 3.1 turn, follow-through): the body has flipped; the tail swings
      // round behind it TAIL_LATE ticks later, drawn foreshortened toward the hip (pointing at the
      // viewer) and growing out to its length, 1 px past, then back, the tip on a 1 px arc. A
      // shorter tail only drops pixels, so the drawn area stays inside the rule.
      const tu = moveAt(TAIL_TURN, tTurn - TAIL_LATE);
      const sh = isSwim ? TAIL_SHORT_WET : TAIL_SHORT;     // swimming, the legs trail inside the body: less to lose
      const f = tu < 0.5 ? sh : sh + (1 - sh) * (2 * tu - 1);
      const ax = dp[8], ay = dp[9];
      for (let i = 5; i < N; i++) {
        dp[i * 2] = ax + (dp[i * 2] - ax) * f;
        dp[i * 2 + 1] = ay + (dp[i * 2 + 1] - ay) * f - liftAt(1, Math.min(1, f)) * ((i - 4) / 3);
      }
    }
    // the tail tip's key offset (tailKeys) and the run-stop's dip of the hips, drawn over the
    // simulated spine (ground, air and water only: the keys are not laid on a climb)
    if (tailKeyed) {
      for (let k = 1; k < 4; k++) {
        const w = tkWhip ? WHIP[k] : k / 3;
        dp[(4 + k) * 2] += -facing * tkBack * w; dp[(4 + k) * 2 + 1] -= tkUp * w;
      }
    }
    if (stopDip > 0 && b.pose !== 'climb') for (let i = 2; i <= 6; i++) dp[i * 2 + 1] += stopDip * (i === 2 ? 0.5 : 1);
    // snap: the snout's pixel decides the whole body's sub-pixel offset (techniques 2.8 item 41)
    const sx = Math.floor(dp[0]) + 0.5 - dp[0];
    const syRaw = b.pose === 'climb' ? 0 : Math.round(dp[1]) - dp[1];
    const sxc = b.pose === 'climb' ? Math.round(dp[0]) - dp[0] : sx;
    const syc = b.pose === 'climb' ? Math.floor(dp[1]) + 0.5 - dp[1] : syRaw;
    for (let i = 0; i < N; i++) { dp[i * 2] += sxc; dp[i * 2 + 1] += syc; }
    snapX = sxc; snapY = syc;

    // the box round it
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < N; i++) {
      x0 = Math.min(x0, dp[i * 2]); x1 = Math.max(x1, dp[i * 2]);
      y0 = Math.min(y0, dp[i * 2 + 1]); y1 = Math.max(y1, dp[i * 2 + 1]);
    }
    for (let f = 0; f < 4; f++) { x0 = Math.min(x0, footX[f]); x1 = Math.max(x1, footX[f]); y0 = Math.min(y0, footY[f]); y1 = Math.max(y1, footY[f]); }
    const gx0 = Math.floor(x0) - 6, gy0 = Math.floor(y0) - 6;
    clearTones(SCRATCH, Math.ceil(x1) + 7 - gx0, Math.ceil(y1) + 7 - gy0, gx0, gy0);

    // legs: 1 px stubs from the hip (row 4 of the sheet) to the planted foot
    for (let f = 0; f < 4; f++) {
      const s = SNOUT_C - HIP_C[f];
      const j = Math.min(N - 2, Math.floor(s / SEG)), u = s / SEG - j;
      const hx = mix(dp[j * 2], dp[j * 2 + 2], u) + gx * 0.5, hy = mix(dp[j * 2 + 1], dp[j * 2 + 3], u) + gy * 0.5;
      // a stub is at most LEG_MAX px from hip to foot point (1 px of daylight at most, R14): a foot left
      // behind by a cut, an uncurl or a turn never draws a long leg (it caught up on its next step)
      let lx = footX[f] - hx, ly = footY[f] - hy;
      const ll = Math.sqrt(lx * lx + ly * ly);
      if (ll > LEG_MAX) { lx *= LEG_MAX / ll; ly *= LEG_MAX / ll; }
      line1(SCRATCH, hx, hy, hx + lx, hy + ly, T_FLESH);
    }

    // the body: each pixel samples the sheet at its nearest segment (a module function, so V8
    // optimises its loop and boxes no double: round 2's 49 KB a frame came from here, CRITICS 5.3)
    const T = SCRATCH, w = T.w, h = T.h, data = T.data;
    sampleSpine(dp, gx0, gy0, w, h, data, hS, kyFront, kyBody, gx, gy);

    // the sneak's footfalls (CM8): over a leg in the middle of its swing the shoulder (fore) or the
    // hip (hind) blade rises 1 px above the back, so the 16-tick stride shows as a 1 px wave down
    // the back, shoulder then hip, far side then near side (the low body hides the stubs)
    if (sneaking) {
      for (let f = 0; f < 4; f++) {
        if (!(swingU[f] >= 0.2 && swingU[f] < 0.8)) continue;
        fwdOn(dp, HIP_C[f], 2, hS, kyFront, kyBody);
        const i = Math.floor(out2[0]) - gx0;
        if (i < 0 || i >= w) continue;
        for (let j = 1; j < h; j++) if (data[j * w + i] !== 0) { if (data[(j - 1) * w + i] === 0) data[(j - 1) * w + i] = T_RIM; break; }
      }
    }

    // the eye: one B4 pixel where the sheet has it, on the bent head; shut in a blink (R14). CM3:
    // a squash, a pitch or the turn's flip can put the sampled place on a rim pixel or off the
    // body for a tick; the eye then takes the nearest flesh pixel of the head, back along the body
    // first, so it never drops out outside the blink
    if (eyeOpen) {
      fwdOn(dp, EYE_X + 0.5, EYE_Y + 0.5, hS, kyFront, kyBody);
      const ei = Math.floor(out2[0]) - gx0, ej = Math.floor(out2[1]) - gy0;
      const climbing = b.pose === 'climb';
      for (let k = 0; k < EYE_TRY.length; k += 2) {
        // EYE_TRY is in body terms: along (toward the tail), across (toward the belly)
        const a = EYE_TRY[k], c = EYE_TRY[k + 1];
        const x = ei + (climbing ? gx * c : -facing * a), y = ej + (climbing ? a : c);
        if (x >= 0 && y >= 0 && x < w && y < h && data[y * w + x] === T_FLESH) { data[y * w + x] = T_EYE; break; }
      }
    }

    // gills: two plumes from the back of the head, tips on their springs (drawn at their shown,
    // whole-pixel offsets: gillShow)
    for (let k = 0; k < 2; k++) {
      const rootC = k === 0 ? 12.5 : 11.5, tipC = GILL_TIP_C[k], midC = k === 0 ? 10.5 : 11;
      const rootR = 1.5, tipR = 0.5, midR = k === 0 ? 1.5 : 1;
      fwdOn(dp, rootC, rootR, hS, kyFront, kyBody); const rx = out2[0], ry = out2[1];
      fwdOn(dp, midC, midR, hS, kyFront, kyBody); let mx = out2[0], my = out2[1];
      fwdOn(dp, tipC, tipR, hS, kyFront, kyBody); let tx = out2[0], ty = out2[1];
      tx += gillShow[k * 2]; ty += gillShow[k * 2 + 1];
      mx += gillShow[k * 2] * 0.5; my += gillShow[k * 2 + 1] * 0.5;
      gillTipX[k] = tx; gillTipY[k] = ty;
      line1(SCRATCH, rx, ry, mx, my, T_RIM);
      line1(SCRATCH, mx, my, tx, ty, T_RIM);
    }

    // CM3: nothing below the feet. On the floor (standing, lying, the sneak, death) the body, the
    // sac and the tail stop at the row the feet stand on: a squash, the drop into the low pose
    // and the tail's slap had put 1 to 4 px into the floor's top row
    if (!b.air && !isSwim && b.pose !== 'climb') {
      const floorRow = Math.round(b.y0 + b.h) - gy0;
      for (let j = Math.max(0, floorRow); j < h; j++) data.fill(0, j * w, j * w + w);
    }
  };

  /** Sheet point (column c, row r, continuous) to world px on a spine (out2). */
  const fwdOn = (sp: Float32Array, c: number, r: number, hS: number, kF: number, kB: number) => {
    const s = SNOUT_C - c;
    const j = Math.max(0, Math.min(N - 2, Math.floor(s / SEG))), u = s / SEG - j;
    const ax = sp[j * 2], ay = sp[j * 2 + 1], dx = sp[j * 2 + 2] - ax, dy = sp[j * 2 + 3] - ay;
    const l = Math.sqrt(dx * dx + dy * dy);
    let nx = gx, ny = gy;
    if (l > 0.8) { nx = dy / l; ny = -dx / l; if (nx * gx + ny * gy < 0) { nx = -nx; ny = -ny; } }
    const ky = s <= 7.5 ? kF : s <= 12.5 ? mix(kF, kB, (s - 7.5) / 5) : kB;
    const perp = hS - (hS - r) * ky - REF_ROW;    // the row after the squash, about the feet
    out2[0] = ax + dx * u + nx * perp; out2[1] = ay + dy * u + ny * perp;
  };

  return rig;
}

/** Fill `data` (w x h at gx0, gy0) with the sheet sampled along the drawn spine `sp`: each pixel
 *  takes the sheet row at its distance across the nearest segment, squashed about the feet (the
 *  front by kF, the body by kB, the tail not at all). */
const ACC = new Float64Array(3);   // best d2, arc length, distance across: kept out of loop variables
/** Round 3 (PF3, the player's draw budget): each segment's reach, the box of the points it can
 *  give a pixel (t clamped as below) widened by SEG_REACH px; x0, y0, x1, y1 per segment. */
const SEG_BOX = new Float64Array(4 * 8);
/** A pixel further than this from a segment is never drawn from it (the sheet stops at d2 36, and
 *  a segment past 7 px can never be the nearest one that is drawn: the pixels are the same). */
const SEG_REACH = 7;
function sampleSpine(sp: Float32Array, gx0: number, gy0: number, w: number, h: number, data: Uint8Array,
  hS: number, kF: number, kB: number, gx: number, gy: number): void {
  for (let k = 0; k < N - 1; k++) {
    const ax = sp[k * 2], ay = sp[k * 2 + 1], dx = sp[k * 2 + 2] - ax, dy = sp[k * 2 + 3] - ay;
    const t0 = k === 0 ? -0.4 : 0, t1 = k === N - 2 ? 1.9 : 1;
    const xa = ax + dx * t0, xb = ax + dx * t1, ya = ay + dy * t0, yb = ay + dy * t1;
    SEG_BOX[k * 4] = (xa < xb ? xa : xb) - SEG_REACH; SEG_BOX[k * 4 + 2] = (xa < xb ? xb : xa) + SEG_REACH;
    SEG_BOX[k * 4 + 1] = (ya < yb ? ya : yb) - SEG_REACH; SEG_BOX[k * 4 + 3] = (ya < yb ? yb : ya) + SEG_REACH;
  }
  for (let j = 0; j < h; j++) {
    const py = gy0 + j + 0.5;
    for (let i = 0; i < w; i++) {
      const px = gx0 + i + 0.5;
      // (the running best lives in ACC, not in `let`s: V8's mid tier boxes a double carried round a
      // loop, and this loop runs some 3,000 times a frame)
      ACC[0] = 1e9; ACC[1] = 0; ACC[2] = 0;
      for (let k = 0; k < N - 1; k++) {
        const b = k * 4;
        if (px < SEG_BOX[b] || px > SEG_BOX[b + 2] || py < SEG_BOX[b + 1] || py > SEG_BOX[b + 3]) continue;
        const ax = sp[k * 2], ay = sp[k * 2 + 1], dx = sp[k * 2 + 2] - ax, dy = sp[k * 2 + 3] - ay;
        const l2 = dx * dx + dy * dy;
        if (l2 < 1e-4) continue;
        const t = Math.min(k === N - 2 ? 1.9 : 1, Math.max(k === 0 ? -0.4 : 0, ((px - ax) * dx + (py - ay) * dy) / l2));
        const ex = px - (ax + dx * t), ey = py - (ay + dy * t), d2 = ex * ex + ey * ey;
        if (d2 < ACC[0] - 1e-6) {
          ACC[0] = d2;
          const l = Math.sqrt(l2);
          // the belly normal: perpendicular to the segment, on the support's side
          const nx = dy / l, ny = -dx / l, sg = nx * gx + ny * gy < 0 ? -1 : 1;
          ACC[2] = l < 0.8 ? (px - ax) * gx + (py - ay) * gy : (px - ax) * (nx * sg) + (py - ay) * (ny * sg);
          ACC[1] = (k + t) * SEG;
        }
      }
      if (ACC[0] > 36) continue;
      const bs = ACC[1], bperp = ACC[2];
      const c = Math.floor(SNOUT_C - bs);
      if (c < 0 || c >= SW) continue;
      // squash and stretch about the feet: the front most, the body a little, the tail not at all
      const ky = bs <= 7.5 ? kF : bs <= 12.5 ? kF + (kB - kF) * ((bs - 7.5) / 5) : bs <= 15 ? kB + (1 - kB) * ((bs - 12.5) / 2.5) : 1;
      const ys = REF_ROW + bperp;
      const r = Math.floor(hS - (hS - ys) / ky);
      if (r < 0 || r >= hS) continue;
      const tone = SHEET[r * SW + c];
      if (tone) data[j * w + i] = tone;
    }
  }
}

/** The turn: a move of 9 ticks with a 6 % overshoot and a 10-tick settle (MOTION 3.1 turn). */
const TURN_MOVE = makeMove(0, 9, 1, 10, 0, 0.06, EASE.SMOOTH);
/** Ticks each spine point starts its turn after the snout. One shape turns: a point turning on its
 *  own tick lands on the other side of its neighbours and the sheet cannot be drawn across that,
 *  so the tail's lateness comes from its rope instead (a flick as the body flips, below). */
const TURN_LATE = [0, 0, 0, 0, 0, 0, 0, 0];
/** The light behind the back (every light but the player's own lamp: round 3, R16) below which the
 *  rim shows B3: about L* 24 on the mid-grey wall the composite's RIM_DARK compares against. The
 *  lamp-free light at the capture set's places runs 0.07 (unlit masonry, far bays) to 0.8 (r30's
 *  ash shaft): B3 on the first, B1 where a shaft or a pool lights the wall behind the body. */
const RIM_LIGHT = 0.6;
/** The stroke's sweep by tail point (5, 6, 7): the thin end bends, the thick root stays on the
 *  body's line, so the sweep moves fewer pixels (the swim's drawn area stays inside 15 %). */
const WHIP = [0, 0, 0.35, 1];
/** The tail from the hip (spine point 4) to the tip's drawn pixel, px: 3 segments and 1.5. */
const TAIL_LEN = 3 * SEG + 1.5;
/** The longest drawn leg stub, hip to foot point, px. */
const LEG_MAX = 1.5;
/** Take-off stretch per front segment, px: MOTION 3.1 says 0.5 (front 7.5 to 9 px); the pitched
 *  spine samples a row thinner on the diagonal, so 0.6 keeps the drawn area inside 15 % (R14 1). */
const TAKE_LEN = 0.6;
/** The tail's own turn: it starts TAIL_LATE ticks after the body, drawn at TAIL_SHORT of its
 *  length until it comes round, then out to full length and 16 % of the move past (the tip about
 *  1 px past its rest place). Shorter than 0.55 drops the drawn area under 56 px (R14 1). */
const TAIL_TURN = makeMove(0, 9, 6, 10, 0, 0.12, EASE.SMOOTH);   // Mo2: past rest t12-18, at rest t24 (was over 1: rest t19)
const TAIL_LATE = 3, TAIL_SHORT = 0.55, TAIL_SHORT_WET = 0.75;
/** Round 3 (CM2): the swim burst's stretch is held to BURST_HOLD (the physics' 15 ticks at 60 px/s)
 *  and back at rest on BURST_SETTLE; a pry's tug is PRY_TUG ticks (PRY_T 72 = three tugs); a bite
 *  released early eases back in EAT_RELEASE ticks (MOTION 3.1). */
const BURST_HOLD = 15, BURST_SETTLE = 27, PRY_TUG = 24, EAT_RELEASE = 6;
/** Round 3 (CM3): a plume tip's shown offset moves to the spring's whole pixel only once the spring
 *  is this far from what is shown (px): the dead band that stops a tip resting on a pixel boundary
 *  from toggling. A 1 px flick (its spring reaches about 1 px) still shows, a tick or so late. */
const GILL_DEAD = 0.65;
/** Ticks a body has been still on the floor before its plume tips go to whole pixels (the springs
 *  have settled by then; a landing or a stop keeps its sub-pixel follow-through). */
const GILL_SETTLE = 20;
/** Round 3 (CM3): where the eye goes when its sampled place is not flesh, in order, as (along the
 *  body toward the tail, across it toward the belly) px: its own place, then a pixel back, down,
 *  back and down, forward, up, two back. */
const EYE_TRY = [0, 0, 1, 0, 0, 1, 1, 1, -1, 0, 0, -1, 2, 0, 2, 1];
