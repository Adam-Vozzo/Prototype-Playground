// Movers: the machine parts that move with the Heart and the doors the sim steps (contracts
// `Movers`; RULINGS R13, R14; WORLD.md 1.4, 1.5, 2.3; MOTION.md 4; rounds/round-2-interfaces.md 7).
// Owner: world data (assignment 2); round 2: the movers builder (WD4). Node-safe: no DOM, no clock
// reads, no allocation per tick or per frame, erasable syntax only.
//
// The three timed routes of WORLD.md 2.3 (WD4):
//
// 1. The clack (`timed=clack`, r22's `clack22`, the valve chest S3). Open from the start of low
//    slack; at the knock it shudders (1 px up and back twice, ticks 0-12), grit falls from its seat
//    (ticks 0-40), it falls on its hinge easing in (ticks 30-40) and slams shut on tick 40, with a
//    1 px rebound (MOTION.md 4). Its tiles shut on tick 40 of the knock, not on the knock's own tick:
//    MOTION.md 4 asks 30 ticks or more of warning before anything shuts on the player, so `step`
//    reads "open while TideState.knocked is false" as "until DROP_T ticks after it turned true". At
//    the start of the next low slack it is driven up at a steady rate (24 ticks) and stops with a
//    1 px jolt. A player left in the doorway is put out of it by player.ts (unstick).
// 2. The Heart flap (`opens-from=S`, r22's `flap22`). A 'push' event from that side (player.ts
//    emits one on every tick the player presses into a shut door tile) strains it: it rises 1 px
//    and drops back twice (ticks 0-24 of an unbroken push). On tick STRAIN_T of the push it opens for
//    good (world state, saved in SaveState.doors): it swings up into r21 about its west hinge,
//    easing out (ticks 24-42), rebounds 1 px, and the counterweight lever falls past the guide and
//    jams 4 ticks later. Water sheets off its lip if the well above held any. Its x 39 tile column
//    opens as rungs (world/grid.ts), so the climb goes on from r22's rungs to r21's.
// 3. The ebb spill (r31's stairwell into r32). While the tide falls and the middle pool stands
//    over the weir crest (r31 x 22-27, row 28), the stairwell column (x 28-43, r31 rows 0-35 and r32
//    rows 0-33) runs down at up to SPILL.MAX px/s, and the water over the weir is drawn toward it.
//    The column and the draw are movers that are not solid and carry what is in them (vx, vy): the
//    swimming player (player.ts) is carried by them on top of water.flow. Floats (float.ts) lean
//    with them and with water.flow, a cosmetic lean only: a drift moved rafts over the column, and
//    the falling line then carried them down to r32, where Floats starve. The current starts when
//    the ebb starts and stops when the pool is back at the crest (about t 180 to 214, WORLD.md 2.3);
//    swimming up the column is impossible while it runs. Silt specks stream in the column (they
//    ride water.flow and the spill), so the current, and the flood's upward one, read in a still.
//
// Every door is drawn here, every frame, shut or open: the bake paints every door open
// (GridExt.bakeView), so the picture follows the door whenever its room was baked. A shut door
// is drawn as the bake drew iron (K0 with the iron hatch, rivets, cut lines), so a shut door looks
// as it did in round 1.
import {
  COLS, DT, DYN, MAP_COLS, P, PLAYER_BODY, ROWS, TICK_HZ, TILE, TILE_ID, WHO,
  type Clock, type DrawEnv, type Mover, type Movers, type Pal, type PropDef, type RoomDef, type SimEnv, type Side, type WorldGrid,
} from '../contracts';
import { hash2 } from '../core/rng';
import { easeIn, easeOut } from '../kit/motion';

/** MOTION.md 4, in ticks. */
export const CLACK = { SHUDDER: 12, FALL_AT: 30, DROP_T: 40, REBOUND: 3, LIFT_T: 24, SPECKS: 3 } as const;
export const FLAP = { STRAIN_T: 24, SWING_T: 18, REBOUND: 2, JAM_T: 4, SHEET_T: 50 } as const;
/** The r31 spill (WD4). Rows and columns are r31's tiles; the column goes on through r32. */
export const SPILL = {
  ROOM: 'r31', BELOW: 'r32',
  X0: 28, X1: 43,              // the stairwell column, rungs at x 43 included
  CREST_X: 24, CREST_ROW: 28,  // where the middle pool spills: the weir's top
  DRAW_X0: 22,                 // the water over the weir is drawn east toward the column
  BELOW_ROWS: 34,              // r32 rows 0-33
  MAX: 60,                     // px/s down the column: more than a swim burst's average (about 49 px/s)
  DRAW: 0.25,                  // share of it that draws the water over the weir toward the column
  RATE_FULL: 1.5,              // px/s of falling tide at which the spill runs at full
  HEAD_FULL: 2,                // px of water over the crest at which it runs at full
} as const;

/** The r21 crosshead (round 2 polish, X1; WORLD.md 2.3 and r21, MOTION.md 4). Ticks and room px. */
export const CROSS = {
  ROOM: 'r21',
  STROKE: 60,        // px of lift: deck top y 26 rows (rest) to y 14 rows, 12 rows
  ANT: 12,           // ticks of anticipation from the beat before the crank drives it
  TURN: 96,          // ticks of one crank turn at most (MOTION.md 4 flywheel: min(beat interval - 12, 96))
  EASE: 0.15,        // share of the turn over which the heavy wheel's angular speed eases in, and out
  SETTLE: 3,         // ticks of the 1 px jolt past each end and back
  VMAX: 2.5,         // px a tick the deck may move at most (it catches up with the crank after a hold)
  DECK_H: 10,        // the platform's height: 2 tiles
  COLLAR: 30,        // a coupling on the rod this far above the deck, and the gland nut 18 px below it
} as const;

/** Share of one crank turn done `u` (0..1) into it: angular speed eases in over the first
 *  CROSS.EASE of the turn and out over the last, steady between (a heavy wheel, MOTION.md 4). */
export function crankTurn(u: number): number {
  const e = CROSS.EASE, v = 1 / (1 - e);
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  if (u < e) return (v * u * u) / (2 * e);
  if (u > 1 - e) { const r = 1 - u; return 1 - (v * r * r) / (2 * e); }
  return v * (u - e / 2);
}

/** The crosshead's deck offset from rest, px (negative is up), `s` ticks after a beat whose
 *  interval is `iv` ticks (0: no beat seen). Pure: the drawing and the sim read the same curve.
 *  Ticks 0-11, the anticipation: the crank takes up the load, the deck sags 1 px and back twice
 *  (the beat's sound lands on tick 0). Then one turn of the crank, y = 30 (1 - cos a) (MOTION.md
 *  4): slow at both dead centres by geometry; at the top the gudgeon pin's slack knocks it 1 px
 *  past for 2 ticks; at the bottom it stops 1 px down past and comes back on the third tick. */
export function crossOffset(s: number, iv: number): number {
  if (iv <= 0 || s < 0) return 0;
  if (s < CROSS.ANT) return (s % 6) < 3 ? 1 : 0;
  const turn = crossTurnTicks(iv);
  const k = s - CROSS.ANT;
  if (k < turn) {
    const f = crankTurn(k / turn);
    const lift = (CROSS.STROKE / 2) * (1 - Math.cos(2 * Math.PI * f));
    // the top knock: the two ticks from the one on which the crank passes top dead centre (f = 1/2)
    const top = f >= 0.5 && crankTurn((k - 2) / turn) < 0.5 ? 1 : 0;
    return -lift - top;
  }
  if (k < turn + CROSS.SETTLE - 1) return 1;
  return 0;
}
/** Ticks of the crank's turn for a beat interval of `iv` ticks. */
export function crossTurnTicks(iv: number): number {
  return Math.max(48, Math.min(CROSS.TURN, iv - CROSS.ANT - CROSS.SETTLE));
}

/** What the sim reads besides the contract. */
export interface MoversExt extends Movers {
  /** Down-current in the r31 / r32 stairwell now, px/s (0 when the spill is not running). */
  readonly spill: number;
  /** The r21 crosshead (X1): its deck's top in world px now, the crank's target, and the ticks
   *  since the beat that drives it (debug and the capture tool; the sim reads the Mover). */
  readonly crosshead: { readonly top: number; readonly target: number; readonly since: number; readonly held: number } | null;
}

interface DoorRec {
  id: string;
  room: number;                    // the room whose file holds the prop
  def: PropDef;
  x: number; y: number; w: number; h: number;   // world px box
  kind: 'clack' | 'flap' | 'plain';
  from: Side | null;
  // sim-side timers (ticks; -1e9: long ago)
  knockTick: number; liftTick: number;          // clack
  pushStart: number; lastPush: number; openTick: number; sheet: boolean;   // flap
}

const LONG_AGO = -1e9;
const SIDES = ['N', 'E', 'S', 'W'] as const;

/* ---------- drawing helpers ---------- */

/** Solid as the bake saw a shut door: tile solid, or a door tile whatever its state. */
function shutSolid(world: WorldGrid, wx: number, wy: number): boolean {
  const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
  const t = world.tile(tx, ty);
  if (t === TILE_ID.MASONRY || t === TILE_ID.IRON || t === TILE_ID.DOOR || t === TILE_ID.PIPE) return true;
  return world.doorAt(tx, ty) !== null;
}
function reach(world: WorldGrid, wx: number, wy: number, dx: number, dy: number): number {
  for (let k = 1; k <= 6; k++) if (!shutSolid(world, wx + dx * k, wy + dy * k)) return k;
  return 7;
}

/** The door's box as the bake drew a shut door (bake/section.ts paintSection): K0 with the iron
 *  hatch every 4 px, K3 rivet heads 3 to 4 px in every 6 px, cut lines S1 on top, K3 at the sides,
 *  K2 underneath. `dy` lifts it (the flap's strain). */
function drawShut(env: DrawEnv, world: WorldGrid, d: DoorRec, dy: number): void {
  const layer = env.layer;
  for (let y = d.y; y < d.y + d.h; y++) for (let x = d.x; x < d.x + d.w; x++) {
    const up = reach(world, x, y, 0, -1), dn = reach(world, x, y, 0, 1);
    const lf = reach(world, x, y, -1, 0), rt = reach(world, x, y, 1, 0);
    const depth = Math.min(up, dn, lf, rt);
    let col: Pal, mode: number = DYN.INK;
    if (depth >= 2) {
      mode = DYN.INK | DYN.KEEP_WET;
      col = depth >= 3 && (x + y) % 4 === 0 ? P.K2 : P.K0;
      const v = Math.min(up, dn), h = Math.min(lf, rt);
      const along = v <= h ? x : y, across = v <= h ? v : h;
      if ((across === 3 || across === 4) && ((along % 6) + 6) % 6 < 2) col = P.K3;
    } else {
      col = up === 1 ? (d.room >= 0 && Math.floor(d.room / MAP_COLS) === 0 ? P.A2 : P.S1) : lf === 1 || rt === 1 ? P.K3 : P.K2;
    }
    layer.put(x, y + dy, col, mode, 0);
  }
}

/** A rigid iron plate `len` x `thick` px about a hinge (u = (cos a, sin a) along it, n across, on
 *  the `nSign` side), rasterised into a mask and inked as the bake inks iron: S1 on faces open
 *  above, K3 on the sides, K2 underneath, K0 with the iron hatch inside. Its shape never changes. */
const PLATE_R = 32;
const plateMask = new Uint8Array((2 * PLATE_R) * (2 * PLATE_R));
function drawPlate(env: DrawEnv, hx: number, hy: number, a: number, len: number, thick: number, nSign: number): void {
  const ux = Math.cos(a), uy = Math.sin(a);
  const nx = -uy * nSign, ny = ux * nSign;
  const bx = Math.floor(hx) - PLATE_R, by = Math.floor(hy) - PLATE_R, S = 2 * PLATE_R;
  plateMask.fill(0);
  for (let l = 0; l < len * 2; l++) for (let t = 0; t < thick * 2; t++) {
    const fl = (l + 0.5) / 2, ft = (t + 0.5) / 2;
    const x = Math.floor(hx + ux * fl + nx * ft) - bx, y = Math.floor(hy + uy * fl + ny * ft) - by;
    if (x >= 0 && y >= 0 && x < S && y < S) plateMask[y * S + x] = 1;
  }
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < S && y < S && plateMask[y * S + x] === 1;
  const layer = env.layer;
  const cut: Pal = env.sim.view.room >= 0 && Math.floor(env.sim.view.room / MAP_COLS) === 0 ? P.A2 : P.S1;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    if (!at(x, y)) continue;
    const up = !at(x, y - 1), dn = !at(x, y + 1), side = !at(x - 1, y) || !at(x + 1, y);
    const wx = bx + x, wy = by + y;
    if (up || dn || side) layer.put(wx, wy, up ? cut : side ? P.K3 : P.K2, DYN.INK, 0);
    else layer.put(wx, wy, (wx + wy) % 4 === 0 ? P.K2 : P.K0, DYN.INK | DYN.KEEP_WET, 0);
  }
}

/** The rung tiles of an open door, as bake/props.ts paintFixtures draws rungs. */
function drawRungs(env: DrawEnv, world: WorldGrid, d: DoorRec): void {
  const layer = env.layer;
  const cut: Pal = Math.floor(d.room / MAP_COLS) === 0 ? P.A2 : P.S1;
  for (let y0 = d.y; y0 < d.y + d.h; y0 += TILE) for (let x0 = d.x; x0 < d.x + d.w; x0 += TILE) {
    if (world.tile(Math.floor(x0 / TILE), Math.floor(y0 / TILE)) !== TILE_ID.RUNG) continue;
    for (let y = y0; y < y0 + TILE; y++) { layer.put(x0, y, P.K0, DYN.INK, 0); layer.put(x0 + 4, y, P.K0, DYN.INK, 0); }
    for (let x = x0 + 1; x <= x0 + 3; x++) { layer.put(x, y0 + 1, cut, DYN.INK, 0); layer.put(x, y0 + 2, P.K0, DYN.INK, 0); }
  }
}

/** A falling 1 px speck: from (x, y0) released at tick t0, under 300 px/s², resting on y1. */
function speck(env: DrawEnv, x: number, y0: number, y1: number, t0: number, life: number, col: Pal): void {
  const t = env.sim.tick - t0;
  if (t < 0 || t > life) return;
  const s = t * DT;
  const y = Math.min(y1, y0 + 150 * s * s);
  env.layer.put(Math.floor(x), Math.floor(y), col, DYN.INK | DYN.NO_SHADOW, 0);
}

/* ---------- the factory ---------- */

export function createMovers(world: WorldGrid): MoversExt {
  const list: Mover[] = world.movers;
  const def = world.def;
  const roomIndex = (id: string): number => { const r = def.rooms.find((q) => q.id === id); return r ? r.index : -1; };

  // the doors with a prop (a link door with no prop has no tiles and nothing to draw)
  const doors: DoorRec[] = [];
  for (const r of def.rooms) for (const p of r.props) {
    if (p.kind !== 'door' || !p.args.id) continue;
    const ox = (r.index % MAP_COLS) * COLS * TILE, oy = Math.floor(r.index / MAP_COLS) * ROWS * TILE;
    const from = (SIDES as readonly string[]).includes(p.args['opens-from'] ?? '') ? p.args['opens-from'] as Side : null;
    doors.push({
      id: p.args.id, room: r.index, def: p,
      x: ox + p.x * TILE, y: oy + p.y * TILE, w: p.w * TILE, h: p.h * TILE,
      kind: p.args.timed === 'clack' ? 'clack' : from ? 'flap' : 'plain', from,
      knockTick: LONG_AGO, liftTick: LONG_AGO, pushStart: -1, lastPush: LONG_AGO, openTick: LONG_AGO, sheet: false,
    });
  }

  const doorMover = (d: DoorRec, room: number, draw: (env: DrawEnv) => void): Mover => ({
    id: `${d.id}@${room}`, room, x: d.x, y: d.y, w: d.w, h: d.h, vx: 0, vy: 0, solid: false,
    update(_clock: Clock) { /* the door rules run in step */ },
    draw,
  });

  for (const d of doors) {
    if (d.kind === 'clack') list.push(doorMover(d, d.room, (env) => drawClack(env, d)));
    else if (d.kind === 'flap') {
      list.push(doorMover(d, d.room, (env) => drawFlap(env, d, true)));
      // the room the flap swings into (the one above it, for a door on its room's top edge)
      if (d.def.y === 0 && d.room >= MAP_COLS) list.push(doorMover(d, d.room - MAP_COLS, (env) => drawFlap(env, d, false)));
    } else list.push(doorMover(d, d.room, (env) => { if (!world.doorOpen(d.id)) drawShut(env, world, d, 0); }));
  }

  /* ---- the clack ---- */
  // Hinged at the top of its outer face (east): the plate (len = the door's height, 3 px thick)
  // hangs down over the opening when shut and stands out level, above it, when open.
  const drawClack = (env: DrawEnv, d: DoorRec) => {
    const t = env.sim.tick;
    const hx = d.x + d.w - 3, hy = d.y, len = d.h, thick = 3;
    const sinceKnock = t - d.knockTick, sinceLift = t - d.liftTick;
    const open = world.doorOpen(d.id);
    const SHUT = Math.PI / 2;
    if (open && sinceKnock >= 0 && sinceKnock < CLACK.DROP_T) {
      // the knock: shudder, grit from the seat, then the fall on its hinge
      let a = 0, dy = 0;
      if (sinceKnock < CLACK.SHUDDER) dy = sinceKnock % 6 < 3 ? -1 : 0;
      if (sinceKnock >= CLACK.FALL_AT) a = SHUT * easeIn((sinceKnock - CLACK.FALL_AT) / (CLACK.DROP_T - CLACK.FALL_AT));
      for (let k = 0; k < CLACK.SPECKS; k++) {
        const sx = d.x + 1 + Math.floor(hash2(d.knockTick, k, 31) * (d.w - 4));
        speck(env, sx, d.y, d.y + d.h - 1, d.knockTick + 2 + k * 11, 30, k === 1 ? P.S2 : P.K3);
      }
      drawPlate(env, hx, hy + dy, a, len, thick, -1);
      return;
    }
    if (open) {
      // driven up at the start of low slack at a steady rate, then a 1 px jolt past level
      let a = 0;
      if (sinceLift >= 0 && sinceLift < CLACK.LIFT_T) a = SHUT * (1 - sinceLift / CLACK.LIFT_T);
      else if (sinceLift >= CLACK.LIFT_T && sinceLift < CLACK.LIFT_T + 2) a = -1 / len;
      drawPlate(env, hx, hy, a, len, thick, -1);
      return;
    }
    // shut: slammed on DROP_T, 1 px rebound, then flush in its wall as the bake drew iron
    drawShut(env, world, d, 0);
    drawClackSeat(env, d, hx);
    // the slam's rebound: the free edge 1 px out on the tick after, back on the third
    if (sinceKnock > CLACK.DROP_T && sinceKnock < CLACK.DROP_T + CLACK.REBOUND) drawPlate(env, hx, hy, SHUT - 1.2 / len, len, thick, -1);
  };
  /** The shut clack's panel in its wall: the seat's lip under it and the plate's inner seam, so the
   *  door reads as a door and not as more wall. */
  const drawClackSeat = (env: DrawEnv, d: DoorRec, hx: number) => {
    const layer = env.layer;
    for (let y = d.y + 1; y < d.y + d.h - 1; y++) layer.put(hx - 1, y, P.K3, DYN.INK | DYN.KEEP_WET, 0);   // the plate's seam
    layer.put(hx + 1, d.y + 1, P.K3, DYN.INK, 0); layer.put(hx + 1, d.y + 2, P.K3, DYN.INK, 0);   // the hinge knuckle
    layer.put(hx + 1, d.y + d.h - 3, P.K3, DYN.INK, 0);                                               // a bolt on the plate
  };

  /* ---- the flap ---- */
  // Hinged on its west end, top face: shut it lies level in the ceiling; open it stands up in the
  // well above, against the well's west side. The counterweight lever is on the hinge pin, opposite.
  const drawFlap = (env: DrawEnv, d: DoorRec, home: boolean) => {
    const t = env.sim.tick;
    const open = world.doorOpen(d.id);
    const hx = d.x, hy = d.y;
    const OPEN = -Math.PI / 2;
    let a = 0, lever = Math.PI;
    if (!open) {
      if (!home) return;                            // shut: below the room above's frame
      const pushing = d.pushStart >= 0 && t - d.lastPush <= 1;
      const s = pushing ? t - d.pushStart : -1;
      const dy = s >= 0 && (s % 12) < 6 ? -1 : 0;   // the strain: up 1 px and back, twice in 24 ticks
      drawShut(env, world, d, dy);
      if (s >= 0) for (let k = 0; k < 2; k++) {
        const sx = d.x + 2 + Math.floor(hash2(d.pushStart, k, 47) * (d.w - 4));
        speck(env, sx, d.y + d.h, d.y + d.h + 40, d.pushStart + 4 + k * 9, 24, P.K3);
      }
      drawLever(env, hx, hy, lever);
      return;
    }
    const since = t - d.openTick;
    if (since >= 0 && since < FLAP.SWING_T) a = OPEN * easeOut(since / FLAP.SWING_T);
    else if (since >= FLAP.SWING_T && since < FLAP.SWING_T + FLAP.REBOUND) a = OPEN + 1 / d.w;
    else a = OPEN;
    const JAM = 0.45;                               // the lever's angle past straight down, jammed
    const lt = FLAP.SWING_T + FLAP.JAM_T;
    lever = since >= 0 && since < lt ? Math.PI + (OPEN - JAM) * easeIn(since / lt) : Math.PI + OPEN - JAM;
    if (home) drawRungs(env, world, d);
    drawPlate(env, hx, hy, a, d.w, d.h, 1);
    drawLever(env, hx, hy, lever);
    // water sheeting off its lip, if the well above held some when it opened
    if (d.sheet && since >= 0 && since < FLAP.SHEET_T) {
      for (let k = 0; k < 10; k++) {
        const sx = d.x + 2 + Math.floor(hash2(d.openTick, k, 53) * (d.w - 3));
        speck(env, sx, d.y, d.y + 160, d.openTick + 2 + Math.floor(hash2(d.openTick, k, 59) * (FLAP.SHEET_T - 20)), 22, k % 3 === 0 ? P.T1 : P.W4);
      }
    }
  };
  const drawLever = (env: DrawEnv, hx: number, hy: number, a: number) => {
    // a 1 px arm, 7 px from the pin, and a 2 x 2 weight
    const ux = Math.cos(a), uy = Math.sin(a);
    for (let l = 0; l <= 7; l++) env.layer.put(Math.floor(hx + ux * l), Math.floor(hy + uy * l), P.K0, DYN.INK, 0);
    const ex = Math.floor(hx + ux * 8), ey = Math.floor(hy + uy * 8);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) env.layer.put(ex + x - 1, ey + y - 1, y === 0 && x === 0 ? P.K3 : P.K1, DYN.INK, 0);
  };

  /* ---- the ebb spill ---- */
  const r31 = roomIndex(SPILL.ROOM), r32 = roomIndex(SPILL.BELOW);
  const spillMovers: Mover[] = [];
  let spill = 0;
  let crestWX = 0, crestWY = 0;
  if (r31 >= 0) {
    const ox = (r31 % MAP_COLS) * COLS * TILE, oy = Math.floor(r31 / MAP_COLS) * ROWS * TILE;
    crestWX = ox + SPILL.CREST_X * TILE + TILE / 2; crestWY = oy + SPILL.CREST_ROW * TILE;
    const col31 = makeSpill('spill31', r31, ox + SPILL.X0 * TILE, oy, (SPILL.X1 - SPILL.X0 + 1) * TILE, ROWS * TILE, 0, 1);
    const draw31 = makeSpill('spill31-draw', r31, ox + SPILL.DRAW_X0 * TILE, oy, (SPILL.X0 - SPILL.DRAW_X0) * TILE, SPILL.CREST_ROW * TILE, SPILL.DRAW, 0);
    spillMovers.push(col31, draw31);
    if (r32 >= 0) {
      const ox2 = (r32 % MAP_COLS) * COLS * TILE, oy2 = Math.floor(r32 / MAP_COLS) * ROWS * TILE;
      spillMovers.push(makeSpill('spill32', r32, ox2 + SPILL.X0 * TILE, oy2, (SPILL.X1 - SPILL.X0 + 1) * TILE, SPILL.BELOW_ROWS * TILE, 0, 1));
    }
    for (const m of spillMovers) list.push(m);
  }

  /** A current box: carries what is in it at (kx, ky) x the spill speed (set in update). Its draw
   *  is the silt in the column: specks that ride the water's whole current (water.flow and the spill). */
  function makeSpill(id: string, room: number, x: number, y: number, w: number, h: number, kx: number, ky: number): Mover {
    const N = ky ? 26 : 0;
    const sx = new Float32Array(N), sy = new Float32Array(N), sn = new Uint32Array(N);
    for (let k = 0; k < N; k++) { sx[k] = x + hash2(k, 1, 71) * w; sy[k] = y + hash2(k, 2, 71) * h; sn[k] = k; }
    let last = -1;
    const flow = new Float32Array(2);
    const m: Mover = {
      id, room, x, y, w, h, vx: 0, vy: 0, solid: false,
      update(_clock: Clock) { m.vx = kx * spill; m.vy = ky * spill; },
      draw(env: DrawEnv) {
        if (!N) return;
        const water = env.sim.water, tick = env.sim.tick;
        const steps = last < 0 || env.reducedMotion ? 0 : Math.max(0, Math.min(6, tick - last));
        last = tick;
        for (let k = 0; k < N; k++) {
          let px = sx[k], py = sy[k];
          water.flow(px, py, flow);
          const v = flow[1] + m.vy;
          if (steps) {
            py += v * steps * DT;
            px += flow[0] * steps * DT;
            const dry = !(water.depth(px, py) > 1) || world.solidAt(px, py, WHO.ANIMAL);
            if (py < y || py >= y + h || px < x || px >= x + w || dry) {
              // a new speck where the water comes from: the top of the wet column when it runs down
              sn[k] += N;
              px = x + 1 + hash2(sn[k], 3, 73) * (w - 2);
              if (v >= 0) {
                const s = water.surfaceY(px, y + 1);
                py = (s === s ? Math.max(y, s) : y) + 1 + hash2(sn[k], 4, 73) * 6;
              } else py = y + h - 1 - hash2(sn[k], 4, 73) * 6;
            }
            sx[k] = px; sy[k] = py;
          }
          const speed = Math.abs(v);
          if (speed < 3 || !(water.depth(px, py) > 1) || world.solidAt(px, py, WHO.ANIMAL)) continue;
          // a streak along the current: longer as it runs faster; the head leads
          const len = Math.max(1, Math.min(5, Math.round(speed / 14)));
          const dir = v > 0 ? -1 : 1;
          const ix = Math.floor(px), iy = Math.floor(py);
          env.layer.put(ix, iy, P.W5, DYN.INK | DYN.KEEP_WET | DYN.NO_SHADOW, 0);
          for (let j = 1; j < len; j++) env.layer.put(ix, iy + dir * j, j < 2 ? P.W4 : P.W3, DYN.INK | DYN.KEEP_WET | DYN.NO_SHADOW, 0);
        }
      },
    };
    return m;
  }

  /** The spill now: the tide falling and the middle pool over the weir crest. */
  const spillNow = (env: SimEnv): number => {
    if (r31 < 0) return 0;
    const rate = env.clock.tide.rate;
    if (!(rate < 0)) return 0;
    const s = env.water.surfaceY(crestWX, crestWY - 1);
    if (!(s === s) || !(env.water.depth(crestWX, crestWY - 0.5) > 0)) return 0;
    const head = crestWY - s;
    if (!(head > 0)) return 0;
    const k = Math.min(1, -rate / SPILL.RATE_FULL) * Math.min(1, head / SPILL.HEAD_FULL);
    return SPILL.MAX * k;
  };

  /* ---- the r21 crosshead (X1) ---- */
  const cross = makeCrosshead(world, def.rooms.find((q) => q.id === CROSS.ROOM) ?? null);
  if (cross) list.push(cross.mover);

  let first = true, prevKnocked = false;
  const sim: MoversExt = {
    list,
    get spill() { return spill; },
    get crosshead() { return cross ? cross.info : null; },
    step(env: SimEnv): void {
      const tick = env.tick, tide = env.clock.tide;
      spill = spillNow(env);
      for (let i = 0; i < list.length; i++) list[i].update(env.clock);
      if (cross) cross.step(env);
      // the clock's edges: the knock (knocked turns true) and the start of low slack (false again)
      const kn = tide.knocked;
      for (const d of doors) {
        if (d.kind !== 'clack') continue;
        if (first) { if (kn) d.knockTick = LONG_AGO; }
        else if (kn && !prevKnocked) d.knockTick = tick;
        else if (!kn && prevKnocked) d.liftTick = tick;
      }
      first = false; prevKnocked = kn;
      // pushes (events of the last tick)
      const ev = env.events.now;
      for (const d of doors) {
        if (d.kind !== 'flap') continue;
        let pushed = false;
        for (let k = 0; k < ev.length; k++) {
          const e = ev[k];
          if (e.kind === 'push' && e.id === d.id && e.from === d.from) { pushed = true; break; }
        }
        if (pushed) {
          if (d.pushStart < 0 || tick - d.lastPush > 1) d.pushStart = tick;
          d.lastPush = tick;
        } else if (tick - d.lastPush > 1) d.pushStart = -1;
      }
      // the door rules
      for (const d of doors) {
        const isOpen = world.doorOpen(d.id);
        let want = isOpen;
        if (d.kind === 'clack') want = !kn || tick - d.knockTick < CLACK.DROP_T;
        else if (d.kind === 'flap' && !isOpen && d.pushStart >= 0 && tick - d.pushStart >= FLAP.STRAIN_T) {
          want = true;
          d.openTick = tick;
          // water standing on it from above sheets off its lip
          d.sheet = env.water.depth(d.x + d.w / 2, d.y - 2) > 0;
          d.pushStart = -1;
        }
        if (want !== isOpen) {
          world.setDoor(d.id, want);
          env.events.emit({ kind: 'door', id: d.id, open: want });
        }
      }
    },
  };
  return sim;
}

/* ---------- the r21 crosshead (round 2 polish, X1) ---------- */
//
// WORLD.md 2.3 and r21, MOTION.md 4, RULINGS R13 ("the crosshead's moving rod follows when its
// machine is painted") and R14 (iron slides straight on its guides and stops with a jolt).
//
// The platform, 6 x 2 tiles (x 28-33), strokes from its rest (deck top y 26 rows) up 12 rows to y
// 14 and back, once per beat of the Heart (t 45-180), on the crank's curve (`crossOffset`). Between
// beats, in the ebb and at low slack it rests at the bottom. It is a solid Mover: the player and
// the animals stand on it and are carried up; near the top its deck passes y 17, level with the
// ledge's east end (x 27), so a player who rides it steps west onto the ledge (WORLD.md r21, the
// tide-gated route).
//
// How a rider is carried. The sim steps the movers before the player, and player.ts carries a body
// whose feet are within 0.5 px of a solid mover's top by that mover's vy, after its own move. The
// crank lifts the deck up to 2.4 px a tick, so the box the player meets in a tick is where the deck
// stood at the end of the last one (`top`), and its velocity is this tick's move: the rider's feet
// are on `top`, the carry takes them to `top + move`, and the deck is drawn there. On the way down
// player.ts cannot carry a body faster than 0.5 px a tick: the deck drops away under it, as a crank
// lets go of a load, and it falls the 0 to 3 px back onto it (CONTRACT: see the request below).
//
// It never shuts on anyone (MOTION.md 4: no part may close on the player without warning; here it
// never closes at all). Each tick, before the box is moved, the player's box (from the head chunk
// and the pose flags in PlayerView; the head's offset from the box is followed as player.ts turns
// it) is tested against the deck's path: rising into a body that is not riding it, or sinking onto
// one below it, the deck stops at the body's edge and waits (the crank slips) and catches up with
// the crank at VMAX once it is clear. A rider whose carry is stopped by a ceiling (the ledge's
// underside, the den mass) is caught on the next tick, from its feet not following the deck: the
// deck goes back to its feet and waits there. Animals are pushed out by kit/body.ts as for any
// solid mover.
//
// CONTRACT (player/player.ts, contracts.ts PlayerView; owner: player): (1) carry a rider on a solid
// mover before the half steps, with a tolerance of |vy| DT + 0.5 px, and let a body on a sinking
// mover follow it down (today a sinking deck drops away from a rider faster than 0.5 px a tick);
// (2) publish the collision box in PlayerView (x0, y0, w, h), so a mover does not have to infer it
// from the head chunk.
interface CrossheadRec {
  readonly mover: Mover;
  readonly info: { top: number; target: number; since: number; held: number };
  step(env: SimEnv): void;
}

function makeCrosshead(world: WorldGrid, room: RoomDef | null): CrossheadRec | null {
  if (!room) return null;
  const p = room.props.find((q) => q.kind === 'machine' && q.args.kind === 'crosshead');
  if (!p) return null;
  const ox = (room.index % MAP_COLS) * COLS * TILE, oy = Math.floor(room.index / MAP_COLS) * ROWS * TILE;
  // the same fractions of the 18-tile box as bake/machines/crosshead.ts
  const bx0 = p.x * TILE, bw = p.w * TILE;
  const tx = (t: number) => bx0 + Math.round((t * bw) / 18);
  const X0 = ox + tx(4), X1 = ox + tx(10);                      // the platform, [X0, X1)
  const RD0 = ox + tx(6), RD1 = ox + tx(8) - 1;                 // the rod
  const RC = (RD0 + RD1 + 1) / 2;
  const SL0 = X0 - 5, SR0 = X1;                                 // the slide bars [S, S + 4]
  const REST = oy + Math.min((p.y + p.h) * TILE - 2 * TILE, 26 * TILE);
  const H = CROSS.DECK_H;
  const cutCol: Pal = Math.floor(room.index / MAP_COLS) === 0 ? P.A2 : P.S1;

  // state: the deck's top as the bodies meet it this tick, and this tick's move
  let top = REST, move = 0;
  let beatTick = LONG_AGO, beatIv = 0, lastTick = -1;
  // the player's head chunk offset from its box, followed as player.ts turns it (publish())
  let prevWx = NaN, facing = 1, head = 0;
  const info = { top: REST, target: REST, since: -1, held: 0 };

  const mover: Mover = {
    id: 'crosshead21', room: room.index, x: X0, y: REST, w: X1 - X0, h: H, vx: 0, vy: 0, solid: true,
    update(_clock: Clock) { /* moved in step(), which also reads the player */ },
    draw(env: DrawEnv) { drawCross(env); },
  };

  /** Ticks since the beat that drives the stroke now, or -1. */
  const sinceBeat = (tick: number) => (beatIv > 0 && beatTick > LONG_AGO ? tick - beatTick : -1);
  const targetAt = (tick: number) => REST + crossOffset(sinceBeat(tick), beatIv);

  const step = (env: SimEnv) => {
    const tick = env.tick, tide = env.clock.tide;
    // the beat that drives it; after a load or a jump of the clock, the last beat from the beat phase
    if (lastTick < 0 || tick !== lastTick + 1) {
      const ph = (env.clock as { beatPhase?: number }).beatPhase;
      if (tide.beatInterval > 0 && typeof ph === 'number') {
        beatIv = Math.round(tide.beatInterval * TICK_HZ);
        beatTick = tick - Math.round(ph * tide.beatInterval * TICK_HZ);
      } else { beatIv = 0; beatTick = LONG_AGO; }
      top = targetAt(tick); move = 0;
    }
    if (tide.beat) { beatTick = tick; beatIv = Math.round(tide.beatInterval * TICK_HZ); }
    lastTick = tick;

    // the player's box, as near as PlayerView gives it (level bodies; see the CONTRACT above)
    const pv = env.player;
    const dx = pv.wx - prevWx;
    if (!(Math.abs(dx) < 20)) { head = 0; facing = 1; }
    else if (Math.abs(dx) > 0.5) facing = dx > 0 ? 1 : -1;
    const want = facing * PLAYER_BODY.HEAD_OFF;
    head = head < want ? Math.min(want, head + 1) : Math.max(want, head - 1);
    prevWx = pv.wx;
    const bh = pv.sneaking || pv.curled || !pv.alive ? PLAYER_BODY.LOW_H : PLAYER_BODY.RUN_H;
    const py0 = pv.wy - bh / 2, py1 = pv.wy + bh / 2;
    const cx = pv.wx - head, half = PLAYER_BODY.RUN_W / 2;
    const xo = cx - half < X1 && cx + half > X0;                                  // over the deck, as estimated
    const reachW = half + PLAYER_BODY.HEAD_OFF;
    const xc = pv.wx - reachW < X1 && pv.wx + reachW > X0;                        // over it, whichever way it faces

    // 1. the move of the last tick, checked against where the body ended up
    let at = top + move;
    if (move < 0 && py1 > at + 0.05 && py0 < at + H) {
      // the deck rose into the body: a rider stopped by a ceiling, or a body that came down onto it
      if (xo || (xc && underCeiling(world, pv.wx - reachW, pv.wx + reachW, py0))) at = Math.min(top, py1);
    } else if (move > 0 && xo && py0 >= top + H - 0.05 && py0 < at + H) {
      at = Math.max(top, py0 - H);                                                // it sank onto a body below
    }
    top = at;

    // 2. this tick's move: toward the crank, at VMAX at most, stopping at a body in its path
    const target = targetAt(tick);
    let m = Math.max(-CROSS.VMAX, Math.min(CROSS.VMAX, target - top));
    // a body above it that it would not carry (not on it, or swimming: player.ts carries a body on
    // its feet only), and a body below it
    const swims = env.water.depth(cx, pv.wy) > 1;
    const onIt = Math.abs(py1 - top) <= 0.05 && !swims;
    if (xo && m < 0 && !onIt && py1 <= top + 0.05 && py1 > top + m) m = Math.min(0, py1 - top);
    if (xo && m > 0 && py0 >= top + H - 0.05 && py0 < top + H + m) m = Math.max(0, py0 - top - H);      // a body below
    move = m;
    mover.y = top; mover.vy = move / DT;
    info.top = top + move; info.target = target; info.since = sinceBeat(tick);
    info.held = Math.abs(top + move - target) > 0.5 ? info.held + 1 : 0;
  };

  /* drawing: the platform in section (as bake/machines/draw.ts cut() drew it), its slipper shoes
     on the slide bars, the gudgeon pin's boss, two marks on the rod that ride with it, and the
     secondary action: grit shaken off the shoes as it takes the load and off its corners at the
     bottom jolt, and water running off its underside as it comes up out of the pool */
  const drawCross = (env: DrawEnv) => {
    const layer = env.layer;
    const yT = Math.round(info.top);
    // the rod's marks: a coupling above the platform, the gland nut under it
    for (const [ya, rows] of [[yT - CROSS.COLLAR, 2], [yT + H + 5, 3]] as const) {
      for (let r = 0; r < rows; r++) for (let x = RD0 - 1; x <= RD1 + 1; x++) {
        const y = ya + r;
        if (world.solidAt(x, y, WHO.PLAYER)) continue;
        layer.put(x, y, r === 0 ? cutCol : x === RD0 - 1 || x === RD1 + 1 ? P.K2 : r === rows - 1 ? P.K1 : P.K3, DYN.INK, 0);
      }
    }
    // slipper shoes on the slide bars, 2 px proud of the platform at each end
    for (const sx of [SL0, SR0]) {
      for (let y = yT - 2; y <= yT + H + 1; y++) for (let i = 0; i < 5; i++) {
        const x = sx + i;
        const edge = y === yT - 2 ? cutCol : y === yT + H + 1 ? P.K1 : (i === 0 && sx === SL0) || (i === 4 && sx === SR0) ? P.K2 : P.K3;
        layer.put(x, y, edge, DYN.INK, 0);
      }
      for (const by of [yT, yT + H - 3]) for (let j = 0; j < 4; j++) layer.put(sx + 1 + (j & 1), by + (j >> 1), j === 0 ? P.S2 : P.K1, DYN.INK, 0);
    }
    // the platform in section: K0 with the iron hatch, the cut line on top, K3 sides, K2 under
    const cyc = yT + H / 2;
    for (let y = yT; y < yT + H; y++) for (let x = X0; x < X1; x++) {
      const d = Math.hypot(x + 0.5 - RC, y + 0.5 - cyc);
      let col: Pal;
      if (d < 5) col = d >= 3.6 ? (y + 0.5 < cyc ? cutCol : P.K3) : d < 1.6 ? P.K1 : P.K2;   // the gudgeon pin's boss
      else if (y === yT) col = cutCol;
      else if (x === X0 || x === X1 - 1) col = P.K3;
      else if (y === yT + H - 1) col = P.K2;
      else col = (x + y) % 4 === 0 ? P.K2 : P.K0;
      layer.put(x, y, col, DYN.INK | DYN.KEEP_WET, 0);
    }
    // the secondary action (cosmetic: hashed from the beat, no state)
    const s = info.since;
    if (s < 0 || env.reducedMotion) return;
    const t0 = beatTick, turn = crossTurnTicks(beatIv);
    const water = env.sim.water;
    const landOn = (x: number, y: number): number => {
      const sy = water.surfaceY(x, y);
      let fy = y;
      while (fy < oy + ROWS * TILE && !world.solidAt(x, fy, WHO.ANIMAL)) fy++;
      return sy === sy && sy > y && sy < fy ? sy : fy - 1;
    };
    // grit off the shoes as the crank takes the load (ticks 1 and 7 of the anticipation)
    if (s < CROSS.ANT + 40) for (let k = 0; k < 4; k++) {
      const x = (k & 1 ? SR0 + 1 : SL0 + 1) + Math.floor(hash2(t0, k, 61) * 3);
      const y0 = REST + H + 2;
      speck(env, x, y0, landOn(x, y0), t0 + 1 + (k >> 1) * 6, 36, k === 2 ? P.S2 : P.K3);
    }
    // grit off its corners at the bottom jolt
    const tj = t0 + CROSS.ANT + turn;
    if (env.sim.tick >= tj && env.sim.tick < tj + 40) for (let k = 0; k < 2; k++) {
      const x = k ? X1 - 2 : X0 + 1, y0 = REST + H + 1;
      speck(env, x, y0, landOn(x, y0), tj + k, 36, P.K3);
    }
    // water off its underside, if the pool stood over its rest bottom when the beat came
    const tt = t0 + CROSS.ANT + Math.round(turn / 2);
    if (env.sim.tick >= tt - 20 && env.sim.tick < tt + 40 && water.depth(X0 + 3, REST + H - 2) > 0) {
      for (let k = 0; k < 5; k++) {
        const rel = tt - 18 + Math.floor(hash2(t0, k, 67) * 30);
        const x = X0 + 2 + Math.floor(hash2(t0, k, 71) * (X1 - X0 - 4));
        const y0 = REST + crossOffset(rel - t0, beatIv) + H + 1;
        if (water.depth(x, y0) > 0) continue;
        speck(env, x, y0, landOn(x, y0), rel, 40, k % 2 ? P.W4 : P.T1);
      }
    }
  };

  return { mover, info, step };
}

/** A tile row of solid (to the player) directly over a body whose top is `top`, on a tile edge. */
function underCeiling(world: WorldGrid, x0: number, x1: number, top: number): boolean {
  const ty = Math.round(top / TILE);
  if (Math.abs(top - ty * TILE) > 0.05) return false;
  for (let tx = Math.floor(x0 / TILE); tx <= Math.floor((x1 - 1e-4) / TILE); tx++) if (world.solid(tx, ty - 1, WHO.PLAYER)) return true;
  return false;
}
