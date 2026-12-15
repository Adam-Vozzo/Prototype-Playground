// The player (ENGINE.md section 1, contracts 9, 10 and 13; assignment 9): body, moves, glow,
// reserve, eating, resting and dying. Node-safe: no DOM, no clock, erasable syntax only.
//
// Numbers are CREATURES.md 3.2 and 3.3 (first tuning values), with RULINGS R4 (rest: hold Down
// 1 s in a den region, time x 6 while curled, wake curled at the wake den) and R5(b) (climb dry
// masonry above the crust only, grip 3 s, then slide; never iron or stained masonry; rungs and
// chains everywhere).
//
// The body is one collision box in world px (tiles, solid movers and one-way platforms):
//   stand 14 x 6, low 14 x 5 (sneak, crawl, rest, curl), climb 5 x 14 (one tile wide) (head up against a wall or
//   on a rung). 14 px is the two chunks of 3.1 (r 2.5, bond 9). The tail overhangs the box
//   behind, as the pattern does. `view.wx, wy` is the head chunk: the front of the box, 4.5 px
//   from its middle, moving over (at 60 px/s) when the animal turns; on a wall, the top.
// Two half-steps of 1/120 s per tick, positions integrated exactly under constant gravity, so the
// jump's apex is 121^2 / (2 x 520) = 14.1 px and its span at 50 px/s is 23.3 px.
//
// Round 2 (Y2, world critic's WD6 and WD2, RULINGS R13, round-2-interfaces section 6):
//   - Ladders: with no side input the climbing box snaps to the rung's centre (at CENTRE_V, then
//     exactly), and a climb blocked off-centre by the masonry beside the rung is centred and goes
//     on. Round 1's `(rungX - cx) * 6` never reached the centre, so a box a hair west of the rung
//     stuck under every ledge whose west tile was solid (r02 x 12 and x 4, r30 x 8, r10 x 50).
//   - The swim leap: the feet clear the line by PLAYER_MOVE.LEAP, and the leap mounts a rim whose
//     top is level with the feet (within LEDGE px, the line's own ripple): round 1 landed it or not
//     by the ripple and the float error of the apex sample, so a 2-tile rim was a coin toss.
//   - The upright body (R13): swimming with Up or Down held and stopped by a passage SHAFT_W px wide
//     or less, the body turns upright, UPRIGHT_W wide and up to UPRIGHT_H tall, and turns back as
//     soon as no row it spans is that narrow. A leap leaves such a shaft upright. Climbing already
//     uses the CLIMB_W box, which is narrower than UPRIGHT_W. The rig is shown it as pose 'climb'.
// Round 2 (WD4, the movers builder; interfaces section 7):
//   - Currents: a swimmer's stroke (vx, vy) is relative to the water; the water carries it at
//     water.flow x FLOW_FEEL plus the velocity of any non-solid mover it is in (the r31 / r32 ebb
//     spill, world/movers.ts), so the spill stairwell is one-way while the ebb runs.
//   - Doors: pressing into a shut door tile flush against the box emits { kind: 'push', id, from }
//     (from = the side of the door the player is on); world/movers.ts opens r22's flap after an
//     unbroken push of 24 ticks. A door that shuts on the box puts the body out (unstick).
// Round 3 (Y3; world critic's WD2, motion critic's CM2):
//   - A rider is carried down as well as up: the solid mover under the feet is left out of the
//     collision for its own carry (r21's crosshead dropped away from its rider on every downstroke,
//     which fell 0 to 3 px behind it and could not jump until it landed again).
//   - The pose publishes what Eat is doing (growth or a Stud, the tick of its cycle, the bites
//     taken) and the ticks since a swim burst, for the rig's feeding and burst poses. Bookkeeping
//     only: the physics trace is the same with the rig on and off (R14).
import {
  BITE, COLS, DT, MAP_COLS, MAX_SITES, PLAYER_BODY, PLAYER_MOVE, ROWS, SPECIES, TILE, TILE_ID, WHO,
  type Input, type Mover, type Player, type PlayerView, type Side, type SimEnv, type SoundTag, type WorldDef, type WorldGrid,
} from '../contracts';
import { createRig, type BodyPose, type PoseName } from './rig';

/* ---------- tuning: CREATURES.md 3.3 ---------- */
const RUN = 56, RUN_ACC = RUN / 0.12, RUN_DEC = RUN / 0.08;
const SNEAK = 20, CRAWL = 12, STARVE_RUN = 0.75;
// Round 2 (R13): the numbers world/validate.ts must agree with live in contracts (PLAYER_MOVE,
// PLAYER_BODY): change them there, never here.
const GRAV: number = PLAYER_MOVE.GRAV, JUMP_V: number = PLAYER_MOVE.JUMP_V, AIR: number = PLAYER_MOVE.AIR, AIR_CTRL = 0.6, MIN_JUMP = 6;
const COYOTE = 6, BUFFER = 6;                         // ticks
const TERMINAL = 200;
const LOUD_FALL = 10, STUN_FALL = 60, STUN_FALL_2 = 120, STUN_T = 1, STUN_T_2 = 2.5;
const CLIMB_UP: number = PLAYER_MOVE.CLIMB_UP, CLIMB_DOWN = 24, CLIMB_SIDE = 14, GRIP: number = PLAYER_MOVE.GRIP_S, SLIDE = 6;
const WALL_JUMP_UP = 10, WALL_JUMP_OUT = 16;
const SWIM_SURF = 26, SWIM = 32, BURST = 60, BURST_T = 0.25, BURST_CD = 0.6, BUOY = 4, LEAP: number = PLAYER_MOVE.LEAP;
const SWIM_DRAG = 8;                                  // 1/s: how fast the body takes the swim speed
const LEDGE = 2;                                      // px: a swim leap mounts a rim this far above its feet (WD6)
const CENTRE_V = 30;                                  // px/s: a climbing box slides onto the rung's centre (WD6)
const FLOW_FEEL = 0.5;                                // WD4: share of water.flow a swimmer feels (the field runs to 30 px/s in the bottom row)
/* ---------- glow and reserve: CREATURES.md 3.2 ---------- */
const GLOW_MIN = 0.05, GLOW_UP = 1.2, GLOW_DOWN = 2.0, EMBER_T = 0.15;
const DOUBLE_TAP = 18;                                // ticks: 0.3 s
const FLASH_T = 0.3, FLASH_COST = 0.15;
const DRAIN_BASE = 0.0015, DRAIN_GLOW = 0.006, CURL_DRAIN = 0.25;
const STARVE_DIE = 180;
/* ---------- eating: CREATURES.md 3.3 and 3.2 ---------- */
const EAT_REACH = 3, EAT_GROWTH_T = 0.5, PRY_T = 1.2, FLOAT_WINDOW = 18;   // px, s, s, ticks
const BITE_R = 2;
const FOOD_STRING = 0.03, FOOD_RIVET = 0.05, FOOD_SEAM = 0.03, FOOD_STUD = 0.18, FOOD_FLOAT = 0.30;
const FOOD_SWOLLEN = 0.08, FOOD_FALL = 0.02;           // a swollen 4 x 4 rivet-button; one of a light-fall's 6 bites
const SWOLLEN_B = 0.9;                                // a rivet colony this full shows swollen heads (eblib.rivet_buttons)
/* ---------- rest: RULINGS R4 ---------- */
const REST_HOLD = 60, LIE_AFTER = 15;                 // ticks: curl after 1 s, lie down after 0.25 s

/* ---------- the body ---------- */
const BW: number = PLAYER_BODY.RUN_W, STAND_H: number = PLAYER_BODY.RUN_H, LOW_H: number = PLAYER_BODY.LOW_H;
const CLIMB_W: number = PLAYER_BODY.CLIMB_W, CLIMB_H: number = PLAYER_BODY.CLIMB_H, HEAD_OFF: number = PLAYER_BODY.HEAD_OFF;
const UPRIGHT_W: number = PLAYER_BODY.UPRIGHT_W, UPRIGHT_H: number = PLAYER_BODY.UPRIGHT_H, SHAFT_W: number = PLAYER_BODY.SHAFT_W;
const EPS = 1e-4;

type Mode = 'ground' | 'air' | 'wall' | 'ladder' | 'swim' | 'curl' | 'dead';
/** 'upright': the swimming body in a narrow vertical passage (R13), UPRIGHT_W x up to UPRIGHT_H. */
type Shape = 'stand' | 'low' | 'climb' | 'upright';

/** What sim.ts and the tools can read beyond the contract. */
export interface PlayerSim extends Player {
  /** Index into `WorldDef.dens` of the wake den (RULINGS R4): the last den curled up in; 0 is D1. */
  readonly wakeDen: number;
  /** The mode the body is in, for tests and the debug overlay. */
  readonly mode: string;
  /** The rig's pose, as published to the drawing. */
  readonly pose: Readonly<BodyPose>;
  /** Debug god mode (Game.godmode): the reserve stays full and nothing kills the player. */
  god: boolean;
}

/** World px of the centre of a den's `d` tile, for `wake()` (RULINGS R4, ENGINE.md 5.3). */
export function denWorldPoint(def: WorldDef, den: number): [number, number] {
  const d = def.dens[Math.max(0, Math.min(def.dens.length - 1, den))];
  if (!d) return [def.start.tx * TILE + TILE / 2, def.start.ty * TILE + TILE / 2];
  const col = Number(d.room[1]), row = Number(d.room[2]);
  return [(col * COLS + d.tx) * TILE + TILE / 2, (row * ROWS + d.ty) * TILE + TILE / 2];
}

export function createPlayer(): PlayerSim {
  const view: PlayerView = {
    id: 0, wx: 0, wy: 0, glow: 0.5, reserve: 0.8,
    alive: true, inWater: false, sneaking: false, still: true, sheltered: false, curled: false, wakeDen: 0,
  };
  const rig = createRig();
  const pose: BodyPose = {
    pose: 'stand', facing: 1, side: 1, x0: 0, y0: 0, w: BW, h: STAND_H, speed: 0, air: false,
    glow: view.glow, alive: true, deadFor: 0,
  };

  // body
  let bx = 0, by = 0, bw = BW, bh = STAND_H;          // box left, top, size
  let shape: Shape = 'stand';
  let vx = 0, vy = 0, facing: 1 | -1 = 1, headOff = HEAD_OFF;
  let mode: Mode = 'air';
  let side: 1 | -1 = 1;                               // wall or rung side while climbing
  // timers (ticks unless named _s)
  let coyote = 0, buffer = 0, dropTicks = 0;
  let jumpY = 0, jumpCut = false, jumpRising = false, leapAir = false;
  let peakY = 0;                                      // highest feet y since leaving the ground
  let stun_s = 0, grip_s = 0, wallLock_s = 0;
  let burst_s = 0, burstCd_s = 0, ring_s = 0;
  let stepAcc = 0;
  let restHold = 0, needRelease = false;
  let flash_s = 0, preFlash = 0, ember_s = 0, emberFrom = 0;
  let lastUp = -999, lastDown = -999, tickNo = 0;
  let eat_s = 0, prey = -1, floatTouch = -999, floatId = -1;
  let starve_s = 0, dead_s = 0, skipStoreCheck = true;
  let wakeDen = 0, god = false;
  // round 3 (CM2): what the rig is shown of eating and the burst (bookkeeping only: nothing here
  // is read back by the physics, so the trace is the same with the rig on or off)
  let eatKind = 0, eatClock = 0, bites = 0, bitThisTick = false, bitLastTick = false;
  let burstStarted = false, burstT = 999;
  // world caches
  let denWorld: WorldGrid | null = null;
  let denOf: Int8Array | null = null;                 // per world tile: den index, -1 none

  /* ---------- collision ---------- */
  let W = null as unknown as WorldGrid;               // set at the top of update()
  let haveWorld = false;

  const solidPx = (tx: number, ty: number) => W.solid(tx, ty, WHO.PLAYER);
  // round 3 (WD2): the mover a rider is being carried down by is not in the way of its own carry
  let carrier: Mover | null = null;
  const blocked = (x0: number, y0: number, x1: number, y1: number): boolean => {
    const tx0 = Math.floor(x0 / TILE), tx1 = Math.floor((x1 - EPS) / TILE);
    const ty0 = Math.floor(y0 / TILE), ty1 = Math.floor((y1 - EPS) / TILE);
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (solidPx(tx, ty)) return true;
    const ms = W.movers;
    for (let i = 0; i < ms.length; i++) {
      const m = ms[i];
      if (m === carrier) continue;
      if (m.solid && x0 < m.x + m.w && x1 > m.x && y0 < m.y + m.h && y1 > m.y) return true;
    }
    return false;
  };
  const freeBox = (x0: number, y0: number, w: number, h: number) => !blocked(x0, y0, x0 + w, y0 + h);
  const isClimbTile = (t: number) => t === TILE_ID.RUNG || t === TILE_ID.CHAIN;
  const tileAt = (px: number, py: number) => W.tile(Math.floor(px / TILE), Math.floor(py / TILE));

  /** A one-way top at this boundary row under [x0, x1): gratings, and the top rung of a ladder. */
  const platformAt = (x0: number, x1: number, boundary: number): boolean => {
    const ty = Math.round(boundary / TILE);
    for (let tx = Math.floor(x0 / TILE); tx <= Math.floor((x1 - EPS) / TILE); tx++) {
      const t = W.tile(tx, ty);
      if (t === TILE_ID.GRATE) return true;
      if (isClimbTile(t) && !isClimbTile(W.tile(tx, ty - 1))) return true;
    }
    return false;
  };
  const onBoundary = (y: number) => Math.abs(y - Math.round(y / TILE) * TILE) < EPS;

  /** R5(b): `#` above the room's crust row. Upper works have no crust; the bottom row's is above it. */
  const climbable = (px: number, py: number): boolean => {
    const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
    if (W.tile(tx, ty) !== TILE_ID.MASONRY) return false;
    const row = Math.floor(ty / ROWS), col = Math.floor(tx / COLS);
    const room = W.def.rooms[row * MAP_COLS + col];
    if (!room) return false;
    const hi = room.tideHigh;
    if (hi === null) return true;
    if (hi === 'above') return false;
    return ty - row * ROWS < hi;
  };

  const setBox = (x0: number, y0: number, w: number, h: number, s: Shape) => { bx = x0; by = y0; bw = w; bh = h; shape = s; };
  /** Change shape keeping the feet and the middle; try small sideways nudges. */
  const reshape = (s: Shape, anchorX?: number): boolean => {
    const w = s === 'climb' ? CLIMB_W : s === 'upright' ? UPRIGHT_W : BW;
    const h = s === 'stand' ? STAND_H : s === 'low' ? LOW_H : s === 'upright' ? UPRIGHT_H : CLIMB_H;
    const cx = anchorX ?? bx + bw / 2, feet = by + bh;
    for (const d of [0, -2, 2, -4, 4, -6, 6]) {
      const x0 = cx - w / 2 + d;
      if (freeBox(x0, feet - h, w, h)) { setBox(x0, feet - h, w, h, s); return true; }
    }
    return false;
  };

  /* ---------- the upright body (R13, interfaces 6) ---------- */
  /** The open span of tile row `ty` through tile column `tx`, in tiles: [first, last], or null
   *  when that tile is solid. Looks at most SHAFT_W / TILE + 2 tiles to each side. */
  const spanAt = (tx: number, ty: number): [number, number] | null => {
    if (solidPx(tx, ty)) return null;
    const reach = Math.ceil(SHAFT_W / TILE) + 2;
    let a = tx, b = tx;
    while (a > tx - reach && !solidPx(a - 1, ty)) a--;
    while (b < tx + reach && !solidPx(b + 1, ty)) b++;
    return [a, b];
  };
  const narrowSpan = (s: [number, number] | null) => s !== null && (s[1] - s[0] + 1) * TILE <= SHAFT_W;
  /** Some tile row the box spans is a passage SHAFT_W wide or less at the box's middle. */
  const inShaft = (): boolean => {
    const tx = Math.floor((bx + bw / 2) / TILE);
    for (let ty = Math.floor(by / TILE); ty <= Math.floor((by + bh - EPS) / TILE); ty++) if (narrowSpan(spanAt(tx, ty))) return true;
    return false;
  };
  /** Stopped going `dir` (-1 up, 1 down) by a passage SHAFT_W wide or less that the box overlaps:
   *  turn upright under (or over) it, the far end of the box at the passage. */
  const toUpright = (dir: number): boolean => {
    const ty = Math.floor((dir < 0 ? by - 0.5 : by + bh + 0.5) / TILE);
    const cx = bx + bw / 2;
    let best: [number, number] | null = null, bestD = Infinity;
    for (let tx = Math.floor(bx / TILE); tx <= Math.floor((bx + bw - EPS) / TILE); tx++) {
      const s = spanAt(tx, ty);
      if (!s || !narrowSpan(s) || (s[1] - s[0] + 1) * TILE < UPRIGHT_W) continue;
      const d = Math.abs((s[0] + s[1] + 1) * TILE / 2 - cx);
      if (d < bestD) { best = s; bestD = d; }
      tx = s[1];
    }
    if (!best) return false;
    const x0 = (best[0] + best[1] + 1) * TILE / 2 - UPRIGHT_W / 2;
    for (let h = UPRIGHT_H; h >= STAND_H; h -= 2) {
      const y0 = dir < 0 ? by + bh - h : by;
      if (freeBox(x0, y0, UPRIGHT_W, h)) { setBox(x0, y0, UPRIGHT_W, h, 'upright'); return true; }
    }
    return false;
  };
  /** Back to the level body once no row of the box is a narrow passage: keep the feet, the top or
   *  the middle, whichever fits first (with reshape's sideways nudges). */
  const fromUpright = (): boolean => {
    if (inShaft()) return false;
    const feet = by + bh, top = by, mid = by + bh / 2, cx = bx + bw / 2;
    for (const y0 of [feet - STAND_H, top, mid - STAND_H / 2]) {
      for (const d of [0, -2, 2, -4, 4, -6, 6]) {
        const x0 = cx - BW / 2 + d;
        if (freeBox(x0, y0, BW, STAND_H)) { setBox(x0, y0, BW, STAND_H, 'stand'); return true; }
      }
    }
    return false;
  };

  /** Move along x; on contact snap to the tile edge. Returns the side touched (0 none). */
  const moveX = (dx: number): number => {
    if (dx === 0) return 0;
    const nx = bx + dx;
    if (!blocked(nx, by, nx + bw, by + bh)) { bx = nx; return 0; }
    if (dx > 0) {
      const edge = Math.floor((nx + bw) / TILE) * TILE;
      if (edge - bw >= bx - EPS && !blocked(edge - bw, by, edge, by + bh)) bx = Math.max(bx, edge - bw);
      return 1;
    }
    const edge = Math.ceil(nx / TILE) * TILE;
    if (edge <= bx + EPS && !blocked(edge, by, edge + bw, by + bh)) bx = Math.min(bx, edge);
    return -1;
  };
  /** Move along y; lands on solids and (falling, not dropping) on one-way tops. */
  const moveY = (dy: number, platforms: boolean): number => {
    if (dy === 0) return 0;
    const ny = by + dy;
    if (dy > 0 && platforms) {
      const oldFeet = by + bh, newFeet = ny + bh;
      const b0 = Math.floor((oldFeet - EPS) / TILE) + 1;
      for (let b = b0; b * TILE <= newFeet + EPS; b++) {
        if (platformAt(bx, bx + bw, b * TILE) && !blocked(bx, b * TILE - bh, bx + bw, b * TILE)) {
          by = b * TILE - bh;
          return 1;
        }
      }
    }
    if (!blocked(bx, ny, bx + bw, ny + bh)) { by = ny; return 0; }
    if (dy > 0) {
      const edge = Math.floor((ny + bh) / TILE) * TILE;
      if (!blocked(bx, edge - bh, bx + bw, edge)) by = Math.max(by, edge - bh);
      return 1;
    }
    const edge = Math.ceil(ny / TILE) * TILE;
    if (!blocked(bx, edge, bx + bw, edge + bh)) by = Math.min(by, edge);
    return -1;
  };
  const grounded = (): boolean => {
    const feet = by + bh;
    if (blocked(bx, by + 0.05, bx + bw, feet + 0.05)) return true;
    return dropTicks === 0 && onBoundary(feet) && platformAt(bx, bx + bw, Math.round(feet / TILE) * TILE);
  };
  /** Out of a solid after `place()`: the nearest free spot within 12 px. */
  const unstick = () => {
    if (freeBox(bx, by, bw, bh)) return;
    for (let r = 1; r <= 12; r++) for (const [dx, dy] of [[0, -r], [r, 0], [-r, 0], [0, r], [r, -r], [-r, -r]]) {
      if (freeBox(bx + dx, by + dy, bw, bh)) { bx += dx; by += dy; return; }
    }
  };

  /* ---------- dens (RULINGS R5f: flood fill from `d`, bounded by solids and the O block) ---------- */
  const buildDens = (w: WorldGrid) => {
    denWorld = w;
    const total = w.tiles.length, wc = COLS * MAP_COLS;
    denOf = new Int8Array(total).fill(-1);
    const stack: number[] = [];
    w.def.dens.forEach((d, i) => {
      const col = Number(d.room[1]), row = Number(d.room[2]);
      const gx0 = col * COLS, gy0 = row * ROWS;
      stack.length = 0;
      stack.push((gy0 + d.ty) * wc + gx0 + d.tx);
      let n = 0;
      while (stack.length && n < 1500) {
        const k = stack.pop()!;
        const tx = k % wc, ty = (k - tx) / wc;
        if (tx < gx0 || tx >= gx0 + COLS || ty < gy0 || ty >= gy0 + ROWS) continue;
        if (denOf![k] >= 0) continue;
        const t = w.tiles[k];
        if (t === TILE_ID.MASONRY || t === TILE_ID.IRON || t === TILE_ID.DOOR || t === TILE_ID.BORE || t === TILE_ID.PIPE) continue;
        denOf![k] = i; n++;
        stack.push(k - 1, k + 1, k - wc, k + wc);
      }
    });
  };
  const denAt = (px: number, py: number): number => {
    if (!denOf) return -1;
    const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE), wc = COLS * MAP_COLS;
    if (tx < 0 || ty < 0 || tx >= wc || ty * wc >= denOf.length) return -1;
    return denOf[ty * wc + tx];
  };

  /* ---------- helpers ---------- */
  const sound = (env: SimEnv, tag: SoundTag, loud: number) => {
    env.events.emit({ kind: 'sound', wx: bx + bw / 2, wy: by + bh / 2, loud, tag, by: 0 });
  };
  const approach = (v: number, target: number, rate: number, dt: number) =>
    v < target ? Math.min(target, v + rate * dt) : Math.max(target, v - rate * dt);
  const depthMid = (env: SimEnv) => env.water.depth(bx + bw / 2, by + bh / 2);
  const toAir = () => { mode = 'air'; peakY = by + bh; coyote = 0; };
  const land = (env: SimEnv) => {
    const fall = by + bh - peakY;
    mode = 'ground';
    jumpRising = false; leapAir = false;
    grip_s = 0;
    if (fall > LOUD_FALL) sound(env, 'land', 0.4);
    if (fall > STUN_FALL_2) stun_s = STUN_T_2;
    else if (fall > STUN_FALL) stun_s = STUN_T;
  };
  const startJump = (v: number) => {
    vy = -v; jumpY = by + bh; jumpCut = false; jumpRising = true;
    toAir(); buffer = 0;
    if (vx > AIR) vx = AIR; else if (vx < -AIR) vx = -AIR;
  };

  /* ---------- round 2 (WD4): currents and doors ---------- */
  /** The current at a point, px/s, into `cur`: the tide's flow field (water.flow) at FLOW_FEEL,
   *  plus every mover that carries what is in it (not solid, with a velocity: the r31 spill). */
  const cur = new Float32Array(2);
  const current = (env: SimEnv, x: number, y: number) => {
    env.water.flow(x, y, cur);
    cur[0] *= FLOW_FEEL; cur[1] *= FLOW_FEEL;
    const ms = W.movers;
    for (let i = 0; i < ms.length; i++) {
      const m = ms[i];
      if (m.solid || (m.vx === 0 && m.vy === 0)) continue;
      if (x >= m.x && x < m.x + m.w && y >= m.y && y < m.y + m.h) { cur[0] += m.vx; cur[1] += m.vy; }
    }
  };
  /** The box overlaps a shut door's tile (only a door that shut on it can do that). */
  const inDoor = (): boolean => {
    for (let ty = Math.floor(by / TILE); ty <= Math.floor((by + bh - EPS) / TILE); ty++) {
      for (let tx = Math.floor(bx / TILE); tx <= Math.floor((bx + bw - EPS) / TILE); tx++) if (W.tile(tx, ty) === TILE_ID.DOOR) return true;
    }
    return false;
  };
  /** A 'push' (interfaces 7) on a tick the player presses into a shut door tile flush against the
   *  box: Up into a door above (from 'S'), Down into one below ('N'), Right ('W'), Left ('E'). */
  const pressDoors = (input: Input, env: SimEnv) => {
    if (mode === 'dead' || mode === 'curl' || stun_s > 0) return;
    const mx = input.moveX, my = input.moveY;
    const tryEdge = (x0: number, y0: number, x1: number, y1: number, from: Side): boolean => {
      for (let ty = Math.floor(y0 / TILE); ty <= Math.floor((y1 - EPS) / TILE); ty++) {
        for (let tx = Math.floor(x0 / TILE); tx <= Math.floor((x1 - EPS) / TILE); tx++) {
          if (W.tile(tx, ty) !== TILE_ID.DOOR) continue;
          const id = W.doorAt(tx, ty);
          if (id && !W.doorOpen(id)) { env.events.emit({ kind: 'push', id, from }); return true; }
        }
      }
      return false;
    };
    if (my < -0.5 && tryEdge(bx, by - 0.5, bx + bw, by, 'S')) return;
    if (my > 0.5 && tryEdge(bx, by + bh, bx + bw, by + bh + 0.5, 'N')) return;
    if (mx > 0.5 && tryEdge(bx + bw, by, bx + bw + 0.5, by + bh, 'W')) return;
    if (mx < -0.5) tryEdge(bx - 0.5, by, bx, by + bh, 'E');
  };

  /* ---------- the half step ---------- */
  const half = (input: Input, env: SimEnv, dt: number, first: boolean) => {
    const starving = view.reserve <= 0;
    const stunned = stun_s > 0;
    const mx = stunned ? 0 : input.moveX, my = stunned ? 0 : input.moveY;
    const wantJump = !stunned && buffer > 0;

    if (mode === 'dead' || mode === 'curl') {
      // Lies where it is; falls if the floor goes.
      vx = 0;
      vy = Math.min(vy + GRAV * dt, TERMINAL);
      const r = moveY(vy * dt + 0.5 * GRAV * dt * dt, true);
      if (r) vy = 0;
      return;
    }

    // Water: the body's middle under the line is swimming.
    const dMid = depthMid(env);
    if (mode !== 'swim' && dMid > 1 && !(mode === 'air' && vy < 0)) {
      if (Math.abs(vy) > 40) { env.water.splash(bx + bw / 2, by + bh / 2, vy, bw); sound(env, 'splash', 0.6); }
      mode = 'swim'; grip_s = 0; jumpRising = false; leapAir = false;
      // a climbing box in a shaft too narrow for the level body swims upright (R13)
      if (shape === 'climb') reshape('stand') || reshape('low') || reshape('upright');
    }

    if (mode !== 'air') leapAir = false;           // only the flight of a swim leap mounts a level rim
    switch (mode) {
      case 'swim': {
        // out of the water: the middle 1 px above the line; an upright body (R13) once only its
        // lowest 2 px are wet, so the slosh of a narrow column does not throw it out and back
        if (dMid < -1 - (bh - STAND_H) / 2) {
          if (grounded()) land(env); else toAir();
          break;
        }
        const atSurface = dMid < 4;
        // WD6: Up at the line under a rung or chain takes hold of it, if the climbing body would
        // stand with its middle out of the water (round 1 reached a rung only by coasting out of
        // the line, so a swimmer resting under r22's x 59 ladder never did)
        if (atSurface && my < -0.5 && !stunned && Math.abs(mx) < 0.5) {
          const feet = by + bh, cx = bx + bw / 2;
          let rx = NaN;
          for (let tx = Math.floor(bx / TILE); tx <= Math.floor((bx + bw - EPS) / TILE); tx++) {
            const px = tx * TILE + TILE / 2;
            if ((isClimbTile(W.tile(tx, Math.floor((by - 1) / TILE))) || isClimbTile(W.tile(tx, Math.floor((by + bh / 2) / TILE)))) &&
              (Number.isNaN(rx) || Math.abs(px - cx) < Math.abs(rx - cx))) rx = px;
          }
          if (!Number.isNaN(rx) && env.water.depth(rx, feet - CLIMB_H / 2) <= 1 && freeBox(rx - CLIMB_W / 2, feet - CLIMB_H, CLIMB_W, CLIMB_H)) {
            setBox(rx - CLIMB_W / 2, feet - CLIMB_H, CLIMB_W, CLIMB_H, 'climb');
            mode = 'ladder'; vx = 0; vy = 0; side = facing;
            break;
          }
        }
        const speed = (atSurface ? SWIM_SURF : SWIM) * (starving ? STARVE_RUN : 1);
        if (mx > 0.3) facing = 1; else if (mx < -0.3) facing = -1;
        if (wantJump && first) {
          if (atSurface && my <= 0.3) {                 // leap: the feet clear the line by 10 px
            const sY = env.water.surfaceY(bx + bw / 2, by + bh / 2);
            const under = Number.isFinite(sY) ? Math.max(0, by + bh - sY) : bh;
            startJump(Math.sqrt(2 * GRAV * (under + LEAP)));
            vx = mx * AIR; leapAir = true;
            sound(env, 'splash', 0.6);
            env.water.splash(bx + bw / 2, by + bh / 2, vy, bw);
            break;
          }
          if (burstCd_s <= 0) {                         // swim burst: a pulse the Shutter feels
            const l = Math.hypot(mx, my);
            const ux = l > 0.1 ? mx / l : facing, uy = l > 0.1 ? my / l : 0;
            vx = ux * BURST; vy = uy * BURST;
            burst_s = BURST_T; burstCd_s = BURST_CD; buffer = 0; burstStarted = true;
            sound(env, 'burst', 0.5);
          }
        }
        if (burst_s <= 0) {
          let ty = my * speed;
          if (Math.abs(my) < 0.2) ty = atSurface ? Math.max(-BUOY, Math.min(BUOY, (dMid - 2) * -4)) : -BUOY;
          if (atSurface && my < 0 && dMid < 2.5) ty = Math.max(ty, 0);   // the line holds it: leap to leave
          const k = Math.min(1, SWIM_DRAG * dt);
          vx += (mx * speed - vx) * k;
          vy += (ty - vy) * k;
          // Y2: an upright body holding Up stops half a px above the line. (The level body keeps
          // round 1's coast out of the line and back, which is how it reaches a rung from the water.)
          if (shape === 'upright' && atSurface && my < 0 && dMid < 2.5 && vy < 0) vy = Math.max(vy, -Math.max(0, dMid + 0.5) * 2 * SWIM_DRAG);
        }
        // WD4: the water carries the swimmer: vx, vy are its own stroke, relative to the water
        current(env, bx + bw / 2, by + bh / 2);
        moveX((vx + cur[0]) * dt);
        const r = moveY((vy + cur[1]) * dt, false);
        if (r) {
          vy = 0;
          // R13: stopped by a passage too narrow for the level body while swimming into it: upright
          if (r * my > 0.3 && shape !== 'upright' && shape !== 'climb' && !toUpright(r) && Math.abs(mx) < 0.3) {
            // Y2: an opening up to a tile to one side of the box (r01's three-tile shaft at x 4 under a
            // level body a few px west of it): slide over to it, at the swim speed
            for (let d = 0.5; d <= TILE; d += 0.5) {
              const s = freeBox(bx - d, by + r, bw, bh) && freeBox(bx - d, by, bw, bh) ? -1
                : freeBox(bx + d, by + r, bw, bh) && freeBox(bx + d, by, bw, bh) ? 1 : 0;
              if (s) { moveX(s * Math.min(d, speed * dt)); break; }
            }
          }
        }
        if (shape === 'upright' || shape === 'climb') fromUpright();
        else if (shape !== 'stand' && !input.sneak) reshape('stand');
        break;
      }

      case 'ladder': {
        const cx = bx + bw / 2;
        const rungX = Math.floor(cx / TILE) * TILE + TILE / 2;
        if (wantJump && first) {                        // jump off
          if (reshape('stand') || reshape('low')) { startJump(JUMP_V * 0.8); vx = mx * AIR; }
          break;
        }
        vy = my < -0.3 ? -CLIMB_UP : my > 0.3 ? CLIMB_DOWN : 0;
        const centreX = rungX - bw / 2;                 // the box's left edge on the rung's centre
        if (Math.abs(mx) > 0.5) {
          vx = Math.sign(mx) * CLIMB_SIDE;
          facing = mx > 0 ? 1 : -1;
          moveX(vx * dt);
        } else {
          // WD6: slide onto the rung's centre and then sit on it exactly
          const off = centreX - bx;
          vx = Math.sign(off) * CENTRE_V;
          if (Math.abs(off) <= CENTRE_V * dt && freeBox(centreX, by, bw, bh)) bx = centreX;
          else moveX(vx * dt);
        }
        // WD6: a climb stopped off-centre by the masonry beside the rung is centred and goes on
        if (vy !== 0 && bx !== centreX && blocked(bx, by + vy * dt, bx + bw, by + bh + vy * dt) &&
          freeBox(centreX, by, bw, bh) && freeBox(centreX, by + vy * dt, bw, bh)) bx = centreX;
        const ncx = bx + bw / 2;
        const onRung = (y: number) => isClimbTile(tileAt(ncx, y));
        if (!onRung(by + 1) && !onRung(by + bh / 2) && !onRung(by + bh - 0.01) && !onRung(by + bh + 0.5)) {   // stepped off the side
          if (!reshape('stand')) reshape('low');
          toAir();
          break;
        }
        const r = moveY(vy * dt, false);
        if (vy > 0 && (r > 0 || grounded())) {    // down to the floor
          if (reshape('stand') || reshape('low')) land(env);
          vy = 0;
          break;
        }
        if (vy < 0 && !onRung(by + bh - 0.5)) {        // above the top rung: stand on it
          const top = Math.floor((by + bh) / TILE) * TILE;  // the top rung's top edge, just above the feet
          if (freeBox(bx, top - bh, bw, bh)) by = top - bh;
          if (reshape('stand') || reshape('low')) { land(env); vy = 0; }
          else vy = 0;
        }
        if (r < 0) vy = 0;
        break;
      }

      case 'wall': {
        const faceX = side > 0 ? bx + bw + 0.5 : bx - 0.5;
        const headY = by + 2, footY = by + bh - 3;
        const headOk = climbable(faceX, headY), footOk = climbable(faceX, footY);
        if (starving || (!headOk && !footOk) || (mx * side < -0.5 && !wantJump)) {   // let go
          vx = -side * 10;
          toAir();
          break;
        }
        if (wantJump && first) {                        // wall jump: 10 px up, 16 px out at the apex
          const v = Math.sqrt(2 * GRAV * WALL_JUMP_UP);
          if (reshape('stand') || reshape('low')) {
            startJump(v);
            vx = -side * WALL_JUMP_OUT / (v / GRAV);
            wallLock_s = v / GRAV;
            facing = side > 0 ? -1 : 1;
            jumpCut = true;                             // a wall jump is never cut short
          }
          break;
        }
        grip_s += dt;
        if (grip_s < GRIP) vy = my < -0.3 ? -CLIMB_UP : my > 0.3 ? CLIMB_DOWN : 0;
        else vy = my > 0.3 ? CLIMB_DOWN : SLIDE;
        if (vy < 0 && !headOk) {
          // The face ends above the head: mantle onto the top if it is open there.
          if (!solidPx(Math.floor(faceX / TILE), Math.floor(headY / TILE))) {
            let topY = by + 2;
            for (let i = 0; i < 6 && !solidPx(Math.floor(faceX / TILE), Math.floor(topY / TILE)); i++) topY += TILE;
            const top = Math.floor(topY / TILE) * TILE;
            const lx = side > 0 ? Math.floor(faceX / TILE) * TILE : Math.floor(faceX / TILE) * TILE + TILE - BW;
            let up = false;
            for (const d of [0, -side * 4, -side * 7]) {
              if (freeBox(lx + d, top - STAND_H, BW, STAND_H)) {
                setBox(lx + d, top - STAND_H, BW, STAND_H, 'stand');
                vx = 0; vy = 0; peakY = top; land(env);
                up = true;
                break;
              }
            }
            if (up) break;
          }
          vy = 0;                                       // iron or stained masonry above: no higher
        }
        vx = 0;
        const r = moveY(vy * dt, false);
        if (r < 0) vy = 0;
        if (vy > 0 && (r > 0 || grounded())) {
          if (reshape('stand') || reshape('low')) land(env);
          vy = 0;
        }
        break;
      }

      case 'ground':
      case 'air': {
        const ground = mode === 'ground';
        // horizontal
        if (Math.abs(mx) > 0.3 && wallLock_s <= 0) facing = mx > 0 ? 1 : -1;
        const sneaking = input.sneak || (Math.abs(mx) > 0.05 && Math.abs(mx) < 0.5);
        if (ground) {
          const crawling = shape === 'low' && !freeBox(bx, by + bh - STAND_H, bw, STAND_H);
          const top = crawling ? CRAWL : sneaking ? SNEAK : RUN;
          const target = (Math.abs(mx) > 0.05 ? Math.sign(mx) * top : 0) * (starving ? STARVE_RUN : 1);
          vx = approach(vx, target, Math.abs(target) > Math.abs(vx) && target * vx >= 0 ? RUN_ACC : RUN_DEC, dt);
        } else if (wallLock_s <= 0) {
          const target = mx * AIR;
          vx = approach(vx, target, RUN_ACC * AIR_CTRL, dt);
        }
        // jump, drop
        if (wantJump && first && (ground || coyote > 0)) {
          if (my > 0.5 && ground && onBoundary(by + bh) && platformAt(bx, bx + bw, by + bh) &&
            !blocked(bx, by + 0.05, bx + bw, by + bh + 0.05)) {
            dropTicks = 8; buffer = 0; toAir();
          } else startJump(JUMP_V);
        }
        // R13: Down on the rim of a flooded passage SHAFT_W wide or less: turn upright and swim down
        // into it (how the S1 bell is left). A dry hole that narrow stays shut, as the walk test says.
        if (ground && mode === 'ground' && my > 0.5 && !stunned && shape !== 'upright' && Math.abs(mx) < 0.3) {
          const x0 = bx, y0 = by, w0 = bw, h0 = bh, s0 = shape;
          if (toUpright(1)) {
            if (env.water.depth(bx + bw / 2, by + bh - 1) > 0) { toAir(); vx = 0; }
            else setBox(x0, y0, w0, h0, s0);
          }
        }
        // jump release: vertical speed x 0.5, once, after at least 6 px of rise
        if (mode === 'air' && jumpRising && !jumpCut && !input.jump && vy < 0 && jumpY - (by + bh) >= MIN_JUMP) {
          vy *= 0.5; jumpCut = true;
        }
        // x
        let touched = moveX(vx * dt);
        // WD6: a swim leap pushed into a rim whose top is level with the feet (within LEDGE) mounts it
        if (touched && leapAir && touched === Math.sign(mx)) {
          const feet = by + bh, top = Math.floor(feet / TILE) * TILE;
          const short = feet - (vy < 0 ? vy * vy / (2 * GRAV) : 0) - top;   // how far the apex will miss the top by
          if (short > 0 && short <= LEDGE && freeBox(bx, top - bh, bw, bh) && freeBox(bx + touched, top - bh, bw, bh)) {
            by = top - bh;
            if (vy > 0) vy = 0;
            touched = moveX(vx * dt);
          }
        }
        if (touched) {
          // Into a wall: a low slot ahead? Duck into it.
          if (ground && shape === 'stand' && touched === Math.sign(mx) &&
            freeBox(bx + touched * 1, by + bh - LOW_H, bw, LOW_H) && reshape('low')) moveX(vx * dt);
          else vx = 0;
        }
        // y: exact parabola over the half step
        const vy0 = vy;
        vy = Math.min(vy + GRAV * dt, TERMINAL);
        const dy = vy0 < TERMINAL ? vy0 * dt + 0.5 * GRAV * dt * dt : vy0 * dt;
        const r = moveY(Math.min(dy, TERMINAL * dt), dropTicks === 0);
        if (r < 0) { vy = 0; jumpRising = false; }
        if (vy >= 0) jumpRising = false;
        if (mode === 'air') peakY = Math.min(peakY, by + bh);
        const g = vy >= 0 && grounded();
        if (g) {
          vy = 0;
          if (mode === 'air') land(env);
          coyote = COYOTE;
        } else if (mode === 'ground') {
          toAir();
          coyote = COYOTE;
        }
        // shape: low when sneaking or in a slot, stand when it fits
        if (mode === 'ground') {
          if (sneaking && shape === 'stand') reshape('low');
          else if (!sneaking && shape !== 'stand') reshape('stand');
        } else if (shape !== 'stand') reshape('stand');
        // grab: a rung or chain with up or down held; a climbable wall pushed against
        if (stunned) break;
        // the rung column under the box nearest its middle
        const cx = bx + bw / 2;
        let rx = NaN, rungAtBody = false, rungBelow = false;
        for (let tx = Math.floor(bx / TILE); tx <= Math.floor((bx + bw - EPS) / TILE); tx++) {
          const px = tx * TILE + TILE / 2;
          const atBody = isClimbTile(W.tile(tx, Math.floor((by + bh / 2) / TILE))) || isClimbTile(W.tile(tx, Math.floor((by + bh - 1) / TILE)));
          const below = mode === 'ground' && isClimbTile(W.tile(tx, Math.floor((by + bh + 1) / TILE))) && denAt(px, by + bh - 1) < 0;
          if ((atBody || below) && (Number.isNaN(rx) || Math.abs(px - cx) < Math.abs(rx - cx))) { rx = px; rungAtBody = atBody; rungBelow = below; }
        }
        if (!Number.isNaN(rx) && ((my < -0.5 && rungAtBody) || (my > 0.5 && (rungBelow || (mode === 'air' && rungAtBody))))) {
          const feet = by + bh;
          if (freeBox(rx - CLIMB_W / 2, feet - CLIMB_H, CLIMB_W, CLIMB_H) || reshape('climb', rx)) {
            if (shape !== 'climb') setBox(rx - CLIMB_W / 2, feet - CLIMB_H, CLIMB_W, CLIMB_H, 'climb');
            mode = 'ladder'; vx = 0; vy = 0; grip_s = 0; jumpRising = false;
            side = facing;
            break;
          }
        }
        const push = Math.abs(mx) > 0.5 ? (mx > 0 ? 1 : -1) : 0;
        // walls: pushed against in the air once the rise has nearly spent itself, or Up on the floor;
        // never from the water (the body swims there)
        if (!starving && push !== 0 && (mode === 'air' ? vy > -40 : my < -0.5) && depthMid(env) < -2) {
          const faceX = push > 0 ? bx + bw + 0.5 : bx - 0.5;
          const contact = blocked(push > 0 ? bx + bw : bx - 0.5, by, push > 0 ? bx + bw + 0.5 : bx, by + bh);
          if (contact && climbable(faceX, by + bh / 2)) {
            const x0 = push > 0 ? bx + bw - CLIMB_W : bx;
            const midY = by + bh / 2;
            for (const top of [midY - CLIMB_H / 2, by + bh - CLIMB_H, midY - CLIMB_H / 2 + 3]) {
              if (freeBox(x0, top, CLIMB_W, CLIMB_H) && climbable(faceX, top + 2)) {
                setBox(x0, top, CLIMB_W, CLIMB_H, 'climb');
                mode = 'wall'; side = push; vx = 0; vy = 0; jumpRising = false;
                break;
              }
            }
          }
        }
        break;
      }
    }
  };

  /* ---------- the tick ---------- */
  const update = (input: Input, env: SimEnv) => {
    W = env.world; haveWorld = true;
    if (denWorld !== env.world) buildDens(env.world);
    tickNo++;
    const st = env.store;

    // Death by a hunter: the store's record was killed (CreatureStore.kill(0, by)).
    if (skipStoreCheck) skipStoreCheck = false;
    else if (view.alive && mode !== 'dead' && st.alive[0] === 0) die(env, false);
    if (mode === 'dead' && view.alive) { mode = 'air'; dead_s = 0; starve_s = 0; skipStoreCheck = true; }   // revived (godmode)
    if (!view.alive && mode !== 'dead') { mode = 'dead'; dead_s = 0; }

    // per-tick timers
    if (input.jumpPressed) buffer = BUFFER; else if (buffer > 0) buffer--;
    if (coyote > 0 && mode !== 'ground') coyote--;
    if (dropTicks > 0) dropTicks--;
    stun_s = Math.max(0, stun_s - DT);
    wallLock_s = Math.max(0, wallLock_s - DT);
    burst_s = Math.max(0, burst_s - DT);
    burstCd_s = Math.max(0, burstCd_s - DT);

    // curled: any input, after a release, uncurls
    if (mode === 'curl') {
      const any = input.moveX !== 0 || input.moveY !== 0 || input.jump || input.eat || input.glowUp || input.glowDown ||
        input.jumpPressed || input.eatPressed || input.glowUpPressed || input.glowDownPressed;
      if (!any) needRelease = false;
      else if (!needRelease) { mode = 'ground'; view.curled = false; restHold = 0; buffer = 0; }
    }

    // rest: hold Down for 1 s, still, on the floor of a den region
    if (mode === 'ground' && view.alive) {
      const den = denAt(bx + bw / 2, by + bh - 1);
      if (den >= 0 && input.moveY > 0.5 && Math.abs(input.moveX) < 0.3 && !input.jump && Math.abs(vx) < 1 && stun_s <= 0) {
        restHold++;
        if (restHold >= REST_HOLD) {
          mode = 'curl'; view.curled = true; needRelease = true; wakeDen = den; view.wakeDen = den;
          vx = 0;
          reshape('low');
        }
      } else restHold = 0;
    } else if (mode !== 'curl') restHold = 0;

    // WD4: a door shut on the body (the clack at its drop) puts it out to the nearest open spot
    if (mode !== 'dead' && inDoor()) unstick();
    const x0 = bx, y0 = by;
    half(input, env, DT / 2, true);
    half(input, env, DT / 2, false);
    pressDoors(input, env);
    // riders: a solid mover under the feet carries the body. Round 3 (WD2): on the way down too.
    // The mover stands this tick where it ended the last (world/movers.ts steps it before the
    // player) and its vy is this tick's move, so a body carried down would meet the deck's own
    // box: the carrier is left out of the collision for its carry, and the rider ends the tick
    // on the deck's new top (round 2's rider fell 0 to 3 px behind r21's crosshead on every
    // downstroke and could not jump until it landed again)
    if (mode === 'ground') {
      const feet = by + bh;
      for (const m of W.movers) {
        if (m.solid && Math.abs(m.y - feet) < 0.5 && bx < m.x + m.w && bx + bw > m.x) {
          carrier = m;
          moveX(m.vx * DT); moveY(m.vy * DT, true);
          carrier = null;
          break;
        }
      }
    }
    burstT = burstStarted ? 0 : Math.min(999, burstT + 1);
    burstStarted = false;

    glowAndReserve(input, env);
    eat(input, env);

    // footsteps (silent when sneaking), rings at the line
    const moved = Math.abs(bx - x0);
    if (mode === 'ground' && shape === 'stand' && moved > 0) {
      stepAcc += moved;
      if (stepAcc >= 8) { stepAcc -= 8; sound(env, 'step', 0.1); }
    }
    if (mode === 'swim') {
      ring_s -= DT;
      if (ring_s <= 0 && depthMid(env) < 4 && (Math.abs(bx - x0) + Math.abs(by - y0)) > 0.05) { ring_s = 0.5; env.water.ringAt(bx + bw / 2, by); }
    }

    publish(env);
  };

  const die = (env: SimEnv, starved: boolean) => {
    if (god) { if (!env.store.alive[0]) env.store.alive[0] = 1; starve_s = 0; return; }
    mode = 'dead'; dead_s = 0;
    view.curled = false;
    if (starved && env.store.alive[0]) env.store.kill(0, -1);   // emits 'death'; the light-fall follows it
    view.alive = false;
    reshape('low');
  };

  const glowAndReserve = (input: Input, env: SimEnv) => {
    if (mode === 'dead') {
      dead_s += DT;
      return;
    }
    let g = view.glow, R = view.reserve;
    const cap = R <= 0 ? GLOW_MIN : 0.2 + 0.8 * Math.min(1, R / 0.3);
    if (mode !== 'curl') {
      if (input.glowUpPressed) {
        if (tickNo - lastUp <= DOUBLE_TAP && flash_s <= 0 && R > 0) {   // flash
          preFlash = g; flash_s = FLASH_T; R = Math.max(0, R - FLASH_COST);
          lastUp = -999;
        } else lastUp = tickNo;
      }
      if (input.glowDownPressed) {
        if (tickNo - lastDown <= DOUBLE_TAP) { ember_s = EMBER_T; emberFrom = g; lastDown = -999; }   // snap to ember
        else lastDown = tickNo;
      }
    }
    if (flash_s > 0) {
      flash_s -= DT;
      g = flash_s > 0 ? 1 : Math.min(preFlash, cap);
    } else if (ember_s > 0) {
      ember_s = Math.max(0, ember_s - DT);
      g = GLOW_MIN + (emberFrom - GLOW_MIN) * (ember_s / EMBER_T);
    } else if (mode !== 'curl') {
      if (input.glowUp) g += GLOW_UP * DT;
      if (input.glowDown) g -= GLOW_DOWN * DT;
    }
    if (flash_s <= 0 && g > cap) g = Math.max(cap, g - GLOW_DOWN * DT);   // a starving animal cannot shine
    g = Math.max(GLOW_MIN, Math.min(1, g));
    // stored light: dR/dt = -(0.0015 + 0.006 g^2); a quarter while curled
    R -= (DRAIN_BASE + DRAIN_GLOW * g * g) * DT * (mode === 'curl' ? CURL_DRAIN : 1);
    R = Math.max(0, Math.min(1, R));
    if (god) R = 1;
    view.glow = g; view.reserve = R;
    if (R <= 0) {
      starve_s += DT;
      if (starve_s >= STARVE_DIE) die(env, true);
    } else starve_s = 0;
  };

  /** Eat, then what the rig is shown of it (round 3, CM2): the kind (0 none, 1 growth, 2 a Stud),
   *  the ticks into its cycle (t0 the first tick, and the tick after each bite of growth) and the
   *  bites taken since Eat was pressed. */
  const eat = (input: Input, env: SimEnv) => {
    bitThisTick = false;
    eatInner(input, env);
    const kind = mode === 'dead' || mode === 'curl' || stun_s > 0 || !input.eat ? 0 : prey > 0 ? 2 : 1;
    if (kind !== eatKind) { eatClock = 0; if (kind !== 1) bites = 0; }
    else if (bitLastTick && kind === 1) { eatClock = 0; bites++; }
    else eatClock++;
    eatKind = kind; bitLastTick = bitThisTick;
  };
  const eatInner = (input: Input, env: SimEnv) => {
    if (mode === 'dead' || mode === 'curl' || stun_s > 0) { eat_s = 0; prey = -1; return; }
    const st = env.store;
    const sx = mode === 'wall' || mode === 'ladder' ? bx + bw / 2 : facing > 0 ? bx + bw : bx;
    const sy = mode === 'wall' || mode === 'ladder' ? by : by + bh / 2;
    const near = (i: number, r: number) => Math.abs(st.x[i] - sx) <= r && Math.abs(st.y[i] - sy) <= r;
    // a Float taken from below the line: Eat within 0.3 s of touching its keel
    if (mode === 'swim') {
      for (let i = 1; i < st.high; i++) {
        if (!st.alive[i] || !st.real[i] || st.species[i] !== SPECIES.FLOAT) continue;
        if (near(i, EAT_REACH + 2) && sy >= st.y[i] - 1) { floatTouch = tickNo; floatId = i; break; }
      }
      if ((input.eatPressed || input.eat) && floatId > 0 && tickNo - floatTouch <= FLOAT_WINDOW &&
        st.alive[floatId] && st.species[floatId] === SPECIES.FLOAT) {
        st.kill(floatId, 0);
        view.reserve = Math.min(1, view.reserve + FOOD_FLOAT);
        floatId = -1; eat_s = 0;
        return;
      }
    }
    if (!input.eat) { eat_s = 0; prey = -1; return; }
    // a Stud pried off the wall: 1.2 s, it clamps, loudness 0.3
    if (prey > 0 && !(st.alive[prey] && st.real[prey] && near(prey, EAT_REACH + 1))) { prey = -1; eat_s = 0; }
    if (prey < 0) {
      for (let i = 1; i < st.high; i++) {
        if (st.alive[i] && st.real[i] && st.species[i] === SPECIES.STUD && near(i, EAT_REACH + 2)) {
          prey = i; eat_s = 0; sound(env, 'pry', 0.3); break;
        }
      }
    }
    eat_s += DT;
    if (prey > 0) {
      if (eat_s >= PRY_T) {
        st.kill(prey, 0);
        view.reserve = Math.min(1, view.reserve + FOOD_STUD);
        prey = -1; eat_s = 0;
      }
      return;
    }
    // growth: one bite (a 2 px nick) per 0.5 s held, where a site's growth is within reach
    if (eat_s < EAT_GROWTH_T) return;
    eat_s = 0; bitThisTick = true;
    const room = env.view.room;
    const col = room % MAP_COLS, row = Math.floor(room / MAP_COLS);
    const ox = col * COLS * TILE, oy = row * ROWS * TILE;
    let kind = '';
    let best = Infinity;
    for (const s of env.eco.sites(room)) {
      if (env.eco.biomass[room * MAX_SITES + s.index] < 0.05) continue;
      const ax = ox + s.tx * TILE + TILE / 2, ay = oy + s.ty * TILE + TILE / 2;
      let d: number;
      if (s.kind === 'string') {
        // a string hangs (or floats up) from its anchor, 20 to 45 px
        const dx = Math.abs(sx - ax), dy = sy - ay;
        d = dx <= EAT_REACH + 1 && Math.abs(dy) <= 45 + EAT_REACH ? dx : Infinity;
      } else d = Math.hypot(sx - ax, sy - ay) - (s.kind === 'seam' ? 14 : 16);
      if (d <= EAT_REACH && d < best) { best = d; kind = s.kind; }
    }
    // Ecology.bite looks for a light-fall within reach first, then the nearest site, so it is
    // asked even when no site is in reach here; `kind` is the fallback if its site list moved.
    const what = env.eco.bite(sx, sy, BITE_R);
    if (what === BITE.NONE) return;
    let v: number;
    if (what === BITE.FALL) v = FOOD_FALL;
    else {
      const site = env.eco.sites(room)[what];
      const k = site ? site.kind : kind;
      // the bite has already taken 0.01: a colony that was this full shows swollen heads
      const swollen = k === 'rivet' && env.eco.biomass[room * MAX_SITES + what] + 0.01 >= SWOLLEN_B;
      v = k === 'string' ? FOOD_STRING : k === 'rivet' ? (swollen ? FOOD_SWOLLEN : FOOD_RIVET) : FOOD_SEAM;
    }
    view.reserve = Math.min(1, view.reserve + v);
  };

  const publish = (env: SimEnv) => {
    // head chunk: the front of the box, turning over at 60 px/s; on a wall or rung, the top
    const target = facing * HEAD_OFF;
    headOff = headOff < target ? Math.min(target, headOff + 60 * DT) : Math.max(target, headOff - 60 * DT);
    if (shape === 'climb' || shape === 'upright') { view.wx = bx + bw / 2; view.wy = by + 2.5; }
    else { view.wx = bx + bw / 2 + headOff; view.wy = by + bh / 2; }
    const dMid = depthMid(env);
    view.inWater = dMid > 0 || env.water.depth(bx + bw / 2, by + bh - 1) > 0;
    const crawling = shape === 'low' && !freeBox(bx, by + bh - STAND_H, bw, STAND_H);
    view.sneaking = mode === 'ground' && shape === 'low' && !crawling;
    view.still = (mode === 'ground' || mode === 'curl' || mode === 'dead') && Math.abs(vx) < 1 && Math.abs(vy) < 1;
    view.sheltered = denAt(bx + bw / 2, by + bh - 1) >= 0 || crawling;
    view.curled = mode === 'curl';
    let p: PoseName = 'stand';
    if (mode === 'curl') p = 'curl';
    else if (mode === 'dead') p = 'rest';
    else if (shape === 'climb' || shape === 'upright') p = 'climb';   // the rig lays a level body into any other box
    else if (shape === 'low' || restHold >= LIE_AFTER) p = 'rest';
    pose.pose = p;
    pose.facing = facing; pose.side = shape === 'upright' ? facing : side;
    pose.swim = mode === 'swim';
    pose.buffer = buffer > 0 ? BUFFER - buffer + 1 : 0;
    pose.eat = eatKind; pose.eatT = eatClock; pose.bites = bites; pose.burst = burstT;
    pose.x0 = bx; pose.y0 = by; pose.w = bw; pose.h = bh;
    pose.speed = mode === 'wall' || mode === 'ladder' ? Math.abs(vy) : Math.abs(vx);
    pose.air = mode === 'air';
    pose.glow = view.glow; pose.alive = view.alive; pose.deadFor = dead_s;
  };

  const resetMotion = () => {
    vx = 0; vy = 0; coyote = 0; buffer = 0; dropTicks = 0; jumpRising = false; jumpCut = false; leapAir = false;
    stun_s = 0; grip_s = 0; wallLock_s = 0; burst_s = 0; burstCd_s = 0; restHold = 0;
    flash_s = 0; ember_s = 0; eat_s = 0; prey = -1; floatId = -1;
    eatKind = 0; eatClock = 0; bites = 0; bitThisTick = false; bitLastTick = false; burstStarted = false; burstT = 999;
  };
  const placeBox = (wx: number, wy: number, s: Shape) => {
    const h = s === 'stand' ? STAND_H : LOW_H;
    const feet = Math.floor(wy / TILE) * TILE + TILE;
    setBox(wx - BW / 2, feet - h, BW, h, s);
    if (haveWorld) unstick();
    peakY = by + bh;
    headOff = facing * HEAD_OFF;
    view.wx = bx + bw / 2 + headOff; view.wy = by + bh / 2;
    pose.x0 = bx; pose.y0 = by; pose.w = bw; pose.h = bh;
  };

  const player: PlayerSim = {
    view,
    get wakeDen() { return wakeDen; },
    get god() { return god; },
    set god(on: boolean) { god = on; },
    get mode() { return mode; },
    get pose() { return pose; },
    place(wx, wy) {
      resetMotion();
      placeBox(wx, wy, 'stand');
      mode = view.alive ? 'air' : 'dead';
      view.curled = false;
      pose.pose = 'stand';
    },
    wake(wx, wy, reserve) {
      resetMotion();
      view.alive = true; view.reserve = Math.max(0, Math.min(1, reserve));
      view.glow = Math.max(GLOW_MIN, Math.min(view.glow, 0.35));
      starve_s = 0; dead_s = 0; skipStoreCheck = true;
      placeBox(wx, wy, 'low');
      mode = 'curl'; view.curled = true; needRelease = true;
      pose.pose = 'curl'; pose.alive = true; pose.deadFor = 0;
    },
    update,
    // Y1's request: the draw env turns on the per-animal rim, looking toward sounds, rope
    // collision, the MotionTrace points and the buffered crouch. Cosmetic: nothing here is read back.
    animate(env) { rig.animate(pose, env.reducedMotion, env); },
    draw(env) { rig.draw(pose, env.layer, env.lamps, env); },
  };
  return player;
}
