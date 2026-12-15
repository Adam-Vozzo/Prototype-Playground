// Movers: the machine parts that move with the Heart and the doors the sim steps (contracts
// `Movers`; RULINGS R13, R14; WORLD.md 1.4, 1.5, 2.3; MOTION.md 4; rounds/round-2-interfaces.md 7).
// Owner: world data (assignment 2); round 2: the movers builder (WD4). Node-safe: no DOM, no clock
// reads, no allocation per tick or per frame, erasable syntax only.
//
// The three timed routes of WORLD.md 2.3 (WD4), and the hardware that shows the tide (round 3):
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
//    swimming up the column is impossible while it runs. Round 3 (WD3): its form is drawn here
//    (`drawSpill`): a sheet off every landing's lip piling on the landing below, the draw-down at
//    the weir crest and a churn on r32's bed; fx/particles.ts still draws its thin film on the lips.
// 4. Round 3 (WD6): the r20 flywheel turns one revolution per beat on the crosshead's crank
//    (`makeFlywheel`, `flyAngle`), and the r21 crosshead warns before each beat (`drawPreBeat`).
//
// Every door is drawn here, every frame, shut or open: the bake paints every door open
// (GridExt.bakeView), so the picture follows the door whenever its room was baked. A shut door
// is drawn as the bake drew iron (K0 with the iron hatch, rivets, cut lines), so a shut door looks
// as it did in round 1.
import {
  COLS, DT, DYN, LINE_ABOVE, LINE_NONE, MAP_COLS, MAX_DYN_PIXELS, P, PLAYER_BODY, ROWS, TICK_HZ, TILE, TILE_ID, WHO,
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
  PRE: 14,           // round 3: ticks before a beat in which the frame warns (drawn only; see drawPreBeat)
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
 *  above (or `lit`), K3 on the sides, K2 underneath, K0 with the iron hatch inside. Its shape never
 *  changes. */
const PLATE_R = 32;
const plateMask = new Uint8Array((2 * PLATE_R) * (2 * PLATE_R));
function drawPlate(env: DrawEnv, hx: number, hy: number, a: number, len: number, thick: number, nSign: number, lit: Pal | -1 = -1): void {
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
  const cut: Pal = lit >= 0 ? lit as Pal : env.sim.view.room >= 0 && Math.floor(env.sim.view.room / MAP_COLS) === 0 ? P.A2 : P.S1;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    if (!at(x, y)) continue;
    const up = !at(x, y - 1), dn = !at(x, y + 1), side = !at(x - 1, y) || !at(x + 1, y);
    const wx = bx + x, wy = by + y;
    if (up || dn || side) layer.put(wx, wy, up ? cut : side ? P.K3 : P.K2, DYN.INK, 0);
    else if (lit >= 0 && !at(x, y - 2)) layer.put(wx, wy, P.S1, DYN.INK, 0);    // a lit face is 2 px deep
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
      // round-2 polish (A2's request): the raised plate's top face is lit (S2), so open reads at 1x
      // as a bright bar over a dark hole and shut as a dark panel in its wall
      drawPlate(env, hx, hy, a, len, thick, -1, P.S2);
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

  /** A current box: carries what is in it at (kx, ky) x the spill speed (set in update). Round 3
   *  (WD3, R16 "readable in a still"): the column boxes draw the spill's form (`drawSpill`); the
   *  draw box over the weir draws nothing of its own. */
  function makeSpill(id: string, room: number, x: number, y: number, w: number, h: number, kx: number, ky: number): Mover {
    const stair = ky > 0 ? scanStair(world, x, y, w, h) : null;
    const m: Mover = {
      id, room, x, y, w, h, vx: 0, vy: 0, solid: false,
      update(_clock: Clock) { m.vx = kx * spill; m.vy = ky * spill; },
      draw(env: DrawEnv) { if (stair) drawSpill(env, stair, spill, room === r31 ? crestWX : NaN, room === r32); },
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

  /* ---- the r20 flywheel (round 3, WD6) ---- */
  const fly = makeFlywheel(world, def.rooms.find((q) => q.id === FLY.ROOM) ?? null);
  if (fly) list.push(fly.mover);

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
      if (fly) fly.step(env);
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
// too (round 3, WD2): player.ts leaves the carrying deck out of the collision for its own carry, so
// the rider ends each tick on the deck's new top (m.y + m.vy * DT) and no longer falls 0 to 3 px
// behind it. (A measure of rider overlap should test that end-of-tick place, not the box the
// player met at the start of the tick.)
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
// Round 3 (WD2): the carry down is player.ts's (the player builder: a rider on a solid mover is
// carried with a tolerance of |vy| DT + 0.5 px, so a body follows the sinking deck). Nothing here
// changes for it: the box a body meets in a tick is still `top` with this tick's `move` as its vy, a
// rider carried down ends the tick with its feet on `top + move` (which `on()` reads as standing on
// the deck), and the deck's sinking path checks only for a body below it, never one on it.
// CONTRACT (contracts.ts PlayerView, not this owner): PlayerView publishing the collision box
// (x0, y0, w, h) would let this drop the head-chunk inference above.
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
    if (!(Math.abs(dx) < 20)) head = facing * PLAYER_BODY.HEAD_OFF;   // placed (player.ts placeBox keeps its facing)
    else if (Math.abs(dx) > 0.5) facing = dx > 0 ? 1 : -1;
    const want = facing * PLAYER_BODY.HEAD_OFF;
    head = head < want ? Math.min(want, head + 1) : Math.max(want, head - 1);
    prevWx = pv.wx;
    // Its height: 5 px (low) when PlayerView says so (sneaking, curled, dead) or when its feet as a
    // low body stand on a tile edge or on the deck (a crawl under a ceiling is low and not
    // 'sneaking'); 6 px (stand) when its feet as a standing body do; else either (a body in the
    // air or the water that could not stand up: player.ts keeps it low), and each test below takes
    // the side of that doubt that keeps the deck off it.
    const lowFeet = pv.wy + PLAYER_BODY.LOW_H / 2, runFeet = pv.wy + PLAYER_BODY.RUN_H / 2;
    const cx = pv.wx - head, half = PLAYER_BODY.RUN_W / 2;
    const swims = env.water.depth(cx, pv.wy) > 1;                 // player.ts swims a body whose middle is 1 px under
    const on = (y: number) => !swims && (Math.abs(y - Math.round(y / TILE) * TILE) < 0.01 || Math.abs(y - (top + move)) < 0.01);
    const low = pv.sneaking || pv.curled || !pv.alive || on(lowFeet);
    const run = !low && on(runFeet);
    const hMin = low ? PLAYER_BODY.LOW_H : run ? PLAYER_BODY.RUN_H : PLAYER_BODY.LOW_H;
    const hMax = low ? PLAYER_BODY.LOW_H : PLAYER_BODY.RUN_H;
    const topHi = pv.wy - hMax / 2, topLo = pv.wy - hMin / 2;     // its top: highest and lowest it can be
    const botHi = pv.wy + hMin / 2, botLo = pv.wy + hMax / 2;     // its feet, the same
    const xo = cx - half < X1 && cx + half > X0;                                  // over the deck, as estimated
    const reachW = half + PLAYER_BODY.HEAD_OFF;
    const xc = pv.wx - reachW < X1 && pv.wx + reachW > X0;                        // over it, whichever way it faces

    // 1. the move of the last tick, checked against where the body ended up
    let at = top + move;
    if (move < 0 && botLo > at + 1e-3 && topHi < at + H) {
      // the deck rose into the body: a rider stopped by a ceiling, or a body that came down onto it
      if (xo || (xc && underCeiling(world, pv.wx - reachW, pv.wx + reachW, topHi))) at = Math.min(top, botLo);
    } else if (move > 0 && xo && topLo >= top + H - 1e-3 && topHi < at + H) {
      at = Math.max(top, topHi - H);                                              // it sank onto a body below
    }
    // the last resort: a body inside the box it would meet (it moved in, or was put there) is let
    // out on the side its middle is on
    if (xo && botHi > at + 1e-3 && topLo < at + H - 1e-3) at = pv.wy > at + H / 2 ? topHi - H : botLo;
    top = at;

    // 2. this tick's move: toward the crank, at VMAX at most, stopping at a body in its path
    const target = targetAt(tick);
    let m = Math.max(-CROSS.VMAX, Math.min(CROSS.VMAX, target - top));
    // a body above it that it would not carry (not standing on it, or swimming: player.ts carries
    // a body on its feet only), and a body below it
    const onIt = !swims && (low || run) && Math.abs(botLo - top) <= 0.01;
    if (xo && m < 0 && !onIt && botHi <= top + 1e-3 && botLo > top + m) m = Math.min(0, botLo - top);
    if (xo && m > 0 && topLo >= top + H - 1e-3 && topHi < top + H + m) m = Math.max(0, topHi - top - H);   // a body below
    move = m;
    mover.y = top; mover.vy = move / DT;
    info.top = top + move; info.target = target; info.since = sinceBeat(tick);
    info.held = Math.abs(top + move - target) > 0.5 ? info.held + 1 : 0;
  };

  /** Where a speck falling from (x, y) stops: the line below it, else the first solid. */
  const landOnIn = (water: SimEnv['water'], x: number, y: number): number => {
    const sy = water.surfaceY(x, y);
    let fy = y;
    while (fy < oy + ROWS * TILE && !world.solidAt(x, fy, WHO.ANIMAL)) fy++;
    return sy === sy && sy > y && sy < fy ? sy : fy - 1;
  };
  /** Ticks until the next beat lands (from the clock's beat phase), or -1 when the Heart is silent. */
  const preBeat = (env: DrawEnv): number => {
    const ivS = env.sim.clock.tide.beatInterval;
    const ph = (env.sim.clock as { beatPhase?: number }).beatPhase;
    if (!(ivS > 0) || typeof ph !== 'number') return -1;
    return Math.round((1 - ph) * ivS * TICK_HZ);
  };
  /** The tell before the beat: grit off the shoes (released PRE, PRE - 5 and PRE - 10 ticks before
   *  it, still falling after it) and the ring on the line where the guide frame crosses it. */
  const drawPreBeat = (env: DrawEnv, pre: number, yT: number) => {
    const tick = env.sim.tick, water = env.sim.water;
    // the burst before the coming beat, and the one before the beat that has just landed
    for (let b = 0; b < 2; b++) {
      const beatAt = b === 0 ? (pre > 0 ? tick + pre : LONG_AGO) : beatTick;
      if (beatAt <= LONG_AGO || tick < beatAt - CROSS.PRE || tick > beatAt + 40) continue;
      for (let k = 0; k < 6; k++) {
        const sx = (k & 1 ? SR0 : SL0) + 1 + Math.floor(hash2(beatAt, k, 89) * 3);
        const t0 = beatAt - CROSS.PRE + (k >> 1) * 5;
        if (water.depth(sx, yT) > 0) {
          // under water the deck sheds air instead (the shoes are inside the guide columns): beads
          // of W5 off its top corners, rising to the line
          const bx = (k & 1 ? X1 - 3 : X0 + 1) + Math.floor(hash2(beatAt, k, 97) * 3);
          const y0 = yT - 2, age = tick - t0;
          if (age < 0 || age > 60) continue;
          const sy = water.surfaceY(bx, y0);
          const y = y0 - 24 * age * DT;
          if (!(sy === sy) || y <= sy + 2) continue;
          env.layer.put(bx + ((age >> 3) & 1), Math.floor(y), P.W5, DYN.INK | DYN.KEEP_WET | DYN.NO_SHADOW, 0);
        } else {
          const y0 = yT + H + 2;
          speck(env, sx, y0, landOnIn(water, sx, y0), t0, 40, k < 2 ? P.S2 : P.K3);
        }
      }
    }
    // the ring on the line: out from the rod, 1 px every 2 ticks, over the last PRE ticks
    if (!(pre > 0 && pre <= CROSS.PRE)) return;
    const rw = water.room(room.index);
    const lx = Math.round(RC) - ox;
    if (lx < 0 || lx >= COLS * TILE) return;
    const ly = rw.lineY[lx];
    if (ly === LINE_NONE || ly === LINE_ABOVE) return;
    // as the water's own rings are drawn: hot T2 dashes on the line row (T stays on the line, R12)
    const f = DYN.INK | DYN.KEEP_WET | DYN.NO_SHADOW;
    for (let ring = 0; ring < 2; ring++) {
      const r = Math.floor((CROSS.PRE - pre) / 2) + 3 - ring * 5;
      if (r < 2) continue;
      for (let sg = -1; sg <= 1; sg += 2) {
        const x = lx + sg * r;
        if (x < 1 || x >= COLS * TILE - 1 || rw.lineY[x] !== ly || rw.lineY[x - sg] !== ly) continue;
        env.layer.put(ox + x, oy + ly, P.T2, f, 0);
        env.layer.put(ox + x - sg, oy + ly, P.T2, f, 0);
      }
    }
  };

  /* drawing: the platform in section (as bake/machines/draw.ts cut() drew it), its slipper shoes
     on the slide bars, the gudgeon pin's boss, two marks on the rod that ride with it, and the
     secondary action: grit shaken off the shoes as it takes the load and off its corners at the
     bottom jolt, and water running off its underside as it comes up out of the pool */
  const drawCross = (env: DrawEnv) => {
    const layer = env.layer;
    const yT = Math.round(info.top);
    // the rod's marks: a coupling above the platform, the gland nut under it
    for (let mk = 0; mk < 2; mk++) {
      const ya = mk === 0 ? yT - CROSS.COLLAR : yT + H + 5, rows = mk === 0 ? 2 : 3;
      for (let r = 0; r < rows; r++) for (let x = RD0 - 1; x <= RD1 + 1; x++) {
        const y = ya + r;
        if (world.solidAt(x, y, WHO.PLAYER)) continue;
        layer.put(x, y, r === 0 ? cutCol : x === RD0 - 1 || x === RD1 + 1 ? P.K2 : r === rows - 1 ? P.K1 : P.K3, DYN.INK, 0);
      }
    }
    // round 3 (the lead: "the crosshead's anticipation is small at 1x: something in the frame warns
    // before the beat"): the beat is periodic, so the clock says when the next one lands
    // (`beatPhase`). In the PRE ticks before it the crank takes up the slack: the shoes' gibs
    // glint, grit sifts off both shoes, and where the line crosses the guide frame the water
    // shivers first (R14: a tell shows in water or light first), a ring running out along the
    // line from the rod. All drawn: the deck itself keeps the crank's curve, so a rider is not moved.
    const pre = preBeat(env);
    const glint = pre > 0 && pre <= 8 && ((pre >> 1) & 1) === 0;
    // slipper shoes on the slide bars, 2 px proud of the platform at each end
    for (let sh = 0; sh < 2; sh++) {
      const sx = sh === 0 ? SL0 : SR0;
      for (let y = yT - 2; y <= yT + H + 1; y++) for (let i = 0; i < 5; i++) {
        const x = sx + i;
        const edge = y === yT - 2 ? cutCol : y === yT + H + 1 ? P.K1 : (i === 0 && sx === SL0) || (i === 4 && sx === SR0) ? P.K2 : P.K3;
        layer.put(x, y, edge, DYN.INK, 0);
      }
      for (let g = 0; g < 2; g++) {
        const by = g === 0 ? yT : yT + H - 3;
        for (let j = 0; j < 4; j++) layer.put(sx + 1 + (j & 1), by + (j >> 1), j === 0 || (glint && j < 3) ? P.S2 : P.K1, DYN.INK | DYN.KEEP_WET, 0);
      }
    }
    if (!env.reducedMotion && beatIv > 0) drawPreBeat(env, pre, yT);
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
    // grit off the shoes as the crank takes the load (ticks 1 and 7 of the anticipation)
    if (s < CROSS.ANT + 40) for (let k = 0; k < 4; k++) {
      const x = (k & 1 ? SR0 + 1 : SL0 + 1) + Math.floor(hash2(t0, k, 61) * 3);
      const y0 = REST + H + 2;
      speck(env, x, y0, landOnIn(water, x, y0), t0 + 1 + (k >> 1) * 6, 36, k === 2 ? P.S2 : P.K3);
    }
    // grit off its corners at the bottom jolt
    const tj = t0 + CROSS.ANT + turn;
    if (env.sim.tick >= tj && env.sim.tick < tj + 40) for (let k = 0; k < 2; k++) {
      const x = k ? X1 - 2 : X0 + 1, y0 = REST + H + 1;
      speck(env, x, y0, landOnIn(water, x, y0), tj + k, 36, P.K3);
    }
    // water off its underside, if the pool stood over its rest bottom when the beat came
    const tt = t0 + CROSS.ANT + Math.round(turn / 2);
    if (env.sim.tick >= tt - 20 && env.sim.tick < tt + 40 && water.depth(X0 + 3, REST + H - 2) > 0) {
      for (let k = 0; k < 5; k++) {
        const rel = tt - 18 + Math.floor(hash2(t0, k, 67) * 30);
        const x = X0 + 2 + Math.floor(hash2(t0, k, 71) * (X1 - X0 - 4));
        const y0 = REST + crossOffset(rel - t0, beatIv) + H + 1;
        if (water.depth(x, y0) > 0) continue;
        speck(env, x, y0, landOnIn(water, x, y0), rel, 40, k % 2 ? P.W4 : P.T1);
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

/* ---------- the r20 flywheel (round 3, WD6) ---------- */
//
// WORLD.md 2.3 and 2.4 item 6, MOTION.md 4 (flywheel), RULINGS R14 and R16 ("r20's flywheel turns
// with the beat, on the crank the crosshead already uses"). The wheel is the upper works' tide sign:
// it turns one revolution per beat of the Heart (t 45-180) and stands still in the ebb and at low
// slack. Driven hardware: the beat's sound lands on tick 0 and the wheel backs 2 px at the rim over
// 4 ticks while the crank takes up the load (the crosshead's sag, `crossOffset` ticks 0-11); then one
// turn on `crankTurn` (the crosshead's own curve, so the r21 deck is at the top of its stroke when the
// crank is half way round), steady between a 15 % ease in and out (a heavy wheel); at the end it runs
// 1 px past its rest at the rim and comes back (the jolt and the settle, `CROSS.SETTLE`).
//
// What turns is drawn here, every frame: the six flanged spokes, the crank web from the hub to the
// big end and the big end (bake/machines/flywheel.ts no longer paints them). The rim, its rivet rows
// and the hub stay in the bake: the rim's rivet heads carry the room's growth (`+` sites a Stud grazes),
// which cannot ride a turning wheel, and at 1x a cast rim reads the same at any angle. The spokes are
// iron in the art bible's two readings (ref-3): K3 on K2 against the wall, ink against a lit bay or
// the ash shaft (DYN.RIM_DARK), with an A4 lip on the flange that faces up where the shaft lights it,
// so the turning spokes chop the shaft (MOTION.md 4's strobe; they cast their shadow in it too). The
// spokes pass behind the crank rod (r20's `rod kind=crank-rod`), the play-plane solids, the ladder's
// rails and rungs and any animal already drawn. Cosmetic: no state the sim reads.
//
// The wheel's geometry is bake/machines/flywheel.ts's (the prop's cx, cy, r; RIM, HUB, SPOKE): the
// two files are different owners (lint-sim), so the numbers are kept in step here by hand.
export const FLY = {
  ROOM: 'r20',
  RIM: 9, HUB: 11, SPOKE: 2.4, LINES: 3,   // bake/machines/flywheel.ts: rim 9 px, hub radius 11, spokes 2.4 px either side of three lines
  CRANK_HALF: 3.5,                         // the crank web is 7 px wide
  BACK: 2,                                 // px the rim backs at the beat (MOTION.md 4)
  BACK_T: 4,                               // ticks it takes
  BLEND: 8,                                // ticks over which the backing is taken up into the turn
  PAST: 1,                                 // px at the rim past rest at the stop
  MAX_PX: 4096,                            // pixels of one pose at most (about 2,000 drawn)
} as const;

/** The wheel's angle from rest in radians (clockwise on screen: the crank pin, west of the hub at
 *  rest, rises first, as the r21 deck does) `s` ticks after a beat whose interval is `iv` ticks, for
 *  a wheel of rim radius `R` px. Pure, on the crosshead's clock (`crossOffset`). */
export function flyAngle(s: number, iv: number, R: number): number {
  if (iv <= 0 || s < 0) return 0;
  const back = -FLY.BACK / R;
  if (s < CROSS.ANT) return back * easeOut(Math.min(1, s / FLY.BACK_T));
  const turn = crossTurnTicks(iv);
  const k = s - CROSS.ANT;
  if (k < turn) return 2 * Math.PI * crankTurn(k / turn) + back * (1 - easeIn(Math.min(1, k / FLY.BLEND)));
  if (k < turn + CROSS.SETTLE - 1) return FLY.PAST / R;
  return 0;
}

interface FlywheelRec {
  readonly mover: Mover;
  step(env: SimEnv): void;
}

function makeFlywheel(world: WorldGrid, room: RoomDef | null): FlywheelRec | null {
  if (!room) return null;
  const p = room.props.find((q) => q.kind === 'machine' && q.args.kind === 'flywheel');
  if (!p) return null;
  const ox = (room.index % MAP_COLS) * COLS * TILE, oy = Math.floor(room.index / MAP_COLS) * ROWS * TILE;
  // bake/machines/flywheel.ts: the centre and radius from the prop, else the box
  const bx0 = p.x * TILE, by0 = p.y * TILE, bx1 = (p.x + p.w) * TILE - 1, by1 = (p.y + p.h) * TILE - 1;
  const cA = Number(p.args.cx), cB = Number(p.args.cy), rA = Number(p.args.r);
  const hasC = Number.isFinite(cA) && Number.isFinite(cB) && Number.isFinite(rA);
  const cx = hasC ? cA * TILE + 2 : (bx0 + bx1 + 1) / 2;
  const cy = hasC ? cB * TILE + 2 : (by0 + by1 + 1) / 2;
  const R = hasC ? rA * TILE : Math.min(bx1 - bx0 + 1, by1 - by0 + 1) / 2;
  const rIn = R - FLY.RIM;                                    // the spokes run from the hub to the rim's inside
  // the crank: toward the crank rod if the room has one inside the wheel, else top dead centre
  let pinX = cx, pinY = cy - 28.5;
  let rod: [number, number, number, number] | null = null;   // the crank rod's box, room px [x0, y0, x1, y1)
  for (const q of room.props) {
    if (q.kind !== 'rod' || q.args.kind !== 'crank-rod') continue;
    const rxc = (q.x * TILE + (q.x + q.w) * TILE - 1) / 2;
    if (Math.abs(rxc - cx) < R - FLY.RIM) { pinX = rxc; pinY = cy; }
    rod = [q.x * TILE, q.y * TILE, (q.x + q.w) * TILE, (q.y + q.h) * TILE];
    break;
  }
  const clen = Math.hypot(pinX - cx, pinY - cy) || 1;
  const a0 = Math.atan2(pinY - cy, pinX - cx);               // the crank's direction at rest

  // Where a turning part may be drawn, room px over the wheel's box: not in a play-plane solid, not
  // on a fixture the bake draws over the machine (bake/props.ts paintFixtures: rails, rungs, chain
  // links, grate bars), not on the crank rod, which is in front of the wheel.
  const mx0 = Math.max(0, Math.floor(cx - R)), my0 = Math.max(0, Math.floor(cy - R));
  const mx1 = Math.min(COLS * TILE - 1, Math.ceil(cx + R)), my1 = Math.min(ROWS * TILE - 1, Math.ceil(cy + R));
  const mw = mx1 - mx0 + 1, mh = my1 - my0 + 1;
  if (mw > 256 || mh > 256) return null;                     // the kept poses store mask x, y in a byte
  const free = new Uint8Array(mw * mh), taken = new Uint8Array(mw * mh);
  for (let y = my0; y <= my1; y++) for (let x = mx0; x <= mx1; x++) {
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE), lx = x - tx * TILE, ly = y - ty * TILE;
    const t = world.tile(Math.floor(ox / TILE) + tx, Math.floor(oy / TILE) + ty);
    let ok = t !== TILE_ID.MASONRY && t !== TILE_ID.IRON && t !== TILE_ID.PIPE && t !== TILE_ID.DOOR;
    if (t === TILE_ID.RUNG && (lx === 0 || lx === 4 || ly === 1 || ly === 2)) ok = false;
    if (t === TILE_ID.CHAIN && (lx === 2 || lx === 3)) ok = false;
    if (t === TILE_ID.GRATE && ly <= 2) ok = false;
    if (rod && x >= rod[0] && x < rod[2] && y >= rod[1] && y < rod[3]) ok = false;
    free[(y - my0) * mw + x - mx0] = ok ? 1 : 0;
  }

  // one pose, rasterised: world px, palette index, mode and param, kept while the angle holds
  const posX = new Int16Array(FLY.MAX_PX), posY = new Int16Array(FLY.MAX_PX);
  const pal = new Uint8Array(FLY.MAX_PX), mode = new Uint8Array(FLY.MAX_PX), prm = new Uint8Array(FLY.MAX_PX);
  let n = 0, poseAngle = NaN;
  const emit = (x: number, y: number, c: Pal, m: number, q: number) => {
    if (n >= FLY.MAX_PX) return;
    posX[n] = ox + x; posY[n] = oy + y; pal[n] = c; mode[n] = m; prm[n] = q; n++;
  };
  const DARK = DYN.RIM_DARK;
  /** Iron on the wall or ink against light (ref-3): `c` where the backdrop is dark, else `lit`. */
  const iron = (x: number, y: number, c: Pal, lit: Pal) => emit(x, y, c, DARK, lit + 1);

  /** A band of half-width `hw` about the line through the hub at angle `a`, between radii r0 and
   *  r1 (both sides of the hub when `both`, else only along +a and up to `len`), as flanged iron. */
  const band = (a: number, hw: number, r0: number, r1: number, both: boolean, len: number, body: Pal) => {
    const c = Math.cos(a), s = Math.sin(a);
    // the contact shadow on the wall (ref-3: K1, offset down and to the west as the shaft leans):
    // one more px on the side whose normal faces that way
    const shPos = 0.27 * s + 0.96 * c > 0;
    const lo0 = shPos ? -hw : -hw - 1, hi0 = shPos ? hw + 1 : hw;
    const r02 = r0 * r0, r12 = r1 * r1;
    const yA = Math.max(my0, Math.floor(cy - r1 - 1)), yB = Math.min(my1, Math.ceil(cy + r1 + 1));
    for (let y = yA; y <= yB; y++) {
      const dy = y - cy;
      // |across| < hw, across = -dx s + dy c: an interval of dx (all of it when the band is level)
      let lo: number, hi: number;
      if (Math.abs(s) < 1e-6) {
        if (!(dy * c >= lo0 && dy * c < hi0)) continue;
        lo = -r1 - 1; hi = r1 + 1;
      } else {
        const e0 = (dy * c - hi0) / s, e1 = (dy * c - lo0) / s;
        lo = Math.min(e0, e1); hi = Math.max(e0, e1);
      }
      // and inside the outer radius on this row
      const r2y = r1 * r1 - dy * dy;
      if (!(r2y > 0)) continue;
      const xr = Math.sqrt(r2y);
      const xA = Math.max(mx0, Math.floor(cx + Math.max(lo, -xr))), xB = Math.min(mx1, Math.ceil(cx + Math.min(hi, xr)));
      const row = (y - my0) * mw - mx0;
      for (let x = xA; x <= xB; x++) {
        if (free[row + x] === 0 || taken[row + x] === 1) continue;
        const dx = x - cx;
        const across = -dx * s + dy * c;
        if (!(across >= lo0 && across < hi0)) continue;
        const d2 = dx * dx + dy * dy;
        if (!(d2 >= r02 && d2 < r12)) continue;
        if (!both) { const along = dx * c + dy * s; if (!(along >= 0 && along <= len)) continue; }
        taken[row + x] = 1;
        if (across < -hw || across >= hw) { emit(x, y, P.K1, DYN.INK, 0); continue; }   // the contact shadow
        const edge = across < -hw + 1 || across >= hw - 1;
        if (!edge) { iron(x, y, (x + y) % 4 === 0 ? P.K1 : body, P.K1); continue; }
        // the flange facing up takes the shaft (A4 where the backdrop is lit), the other is K3
        const up = Math.abs(c) > 0.3 && across * c < 0;
        iron(x, y, P.K3, up ? P.A4 : P.K0);
      }
    }
  };
  // The spokes repeat every sixth of a turn: their poses are kept per 1/Q of that (0.9 px at the
  // rim's inside), made the first time the wheel passes through each, so a turning wheel rasterises
  // only its crank each frame. A pose is mask indices and a code into the (colour, mode, param) list.
  const Q = 64, SIXTH = Math.PI / FLY.LINES;
  const poseX: (Uint8Array | null)[] = [], poseY: (Uint8Array | null)[] = [], poseCode: (Uint8Array | null)[] = [];
  for (let q = 0; q < Q; q++) { poseX.push(null); poseY.push(null); poseCode.push(null); }
  const codeP: number[] = [], codeM: number[] = [], codeQ: number[] = [];
  const codeOf = (c: number, m: number, q: number): number => {
    for (let i = 0; i < codeP.length; i++) if (codeP[i] === c && codeM[i] === m && codeQ[i] === q) return i;
    codeP.push(c); codeM.push(m); codeQ.push(q);
    return codeP.length - 1;
  };
  let spokeQ = -1;
  const spokesAt = (q: number) => {
    if (poseX[q]) return;
    const n0 = n;
    taken.fill(0);
    const th = (q * SIXTH) / Q;
    for (let k = 0; k < FLY.LINES; k++) band(th + k * SIXTH, FLY.SPOKE, FLY.HUB, rIn, true, 0, P.K2);
    const m = n - n0, xs = new Uint8Array(m), ys = new Uint8Array(m), code = new Uint8Array(m);
    for (let i = 0; i < m; i++) {
      xs[i] = posX[n0 + i] - ox - mx0; ys[i] = posY[n0 + i] - oy - my0;
      code[i] = codeOf(pal[n0 + i], mode[n0 + i], prm[n0 + i]);
    }
    poseX[q] = xs; poseY[q] = ys; poseCode[q] = code;
    n = n0;
  };
  const raster = (th: number) => {
    n = 0;
    const tq = ((th % SIXTH) + SIXTH) % SIXTH;
    spokeQ = Math.round((tq / SIXTH) * Q) % Q;
    spokesAt(spokeQ);
    taken.fill(0);
    // front to back (the first pixel written wins): the big end, the crank web over the hub, the spokes
    const ac = a0 + th;
    const uc = Math.cos(ac), us = Math.sin(ac);
    const px = cx + uc * clen, py = cy + us * clen;
    for (let y = Math.floor(py - 6); y <= Math.ceil(py + 6); y++) for (let x = Math.floor(px - 6); x <= Math.ceil(px + 6); x++) {
      if (x < mx0 || y < my0 || x > mx1 || y > my1 || free[(y - my0) * mw + x - mx0] === 0) continue;
      const ax = x - px, ay = y - py, along = ax * uc + ay * us, across = -ax * us + ay * uc;
      if (!(along >= -2.5 && along < 2.5 && across >= -4.5 && across < 4.5)) continue;
      const edge = along < -1.5 || along >= 1.5 || across < -3.5 || across >= 3.5;
      taken[(y - my0) * mw + x - mx0] = 1;
      if (Math.abs(ax) < 1 && Math.abs(ay) < 1) emit(x, y, P.A3, DYN.INK, 0);   // the pin's cut face
      else iron(x, y, edge ? P.K3 : P.K2, edge ? P.K0 : P.K1);
    }
    band(ac, FLY.CRANK_HALF, 0, clen + 3, false, clen, P.K3);
    poseAngle = th;
  };

  // the beat that drives it (as the crosshead follows it)
  let beatTick = LONG_AGO, beatIv = 0, lastTick = -1;
  const sinceBeat = (tick: number) => (beatIv > 0 && beatTick > LONG_AGO ? tick - beatTick : -1);

  const mover: Mover = {
    id: 'flywheel20', room: room.index, x: ox + mx0, y: oy + my0, w: mw, h: mh, vx: 0, vy: 0, solid: false,
    update(_clock: Clock) { /* followed in step() */ },
    draw(env: DrawEnv) {
      const tick = env.sim.tick;
      const s = sinceBeat(tick);
      const th = flyAngle(s, beatIv, R);
      if (th !== poseAngle) raster(th);
      // behind anything already drawn (animals and strings are drawn before the movers). Written
      // straight into the layer's buffer as DynLayer.put writes it (index + 1, mode, param, no
      // bloom; the count and its cap kept): the put() call was half the wheel's draw.
      const layer = env.layer, buf = layer.px;
      const vx = Math.round(env.sim.view.ox), vy = Math.round(env.sim.view.oy);
      const RW = COLS * TILE, RH = ROWS * TILE;
      let count = layer.count;
      for (let i = 0; i < n; i++) {
        const lx = posX[i] - vx, ly = posY[i] - vy;
        if (lx < 0 || ly < 0 || lx >= RW || ly >= RH) continue;
        const o = (ly * RW + lx) * 4;
        if (buf[o] !== 0) continue;
        if (count >= MAX_DYN_PIXELS) break;
        count++;
        buf[o] = pal[i] + 1; buf[o + 1] = mode[i]; buf[o + 2] = prm[i]; buf[o + 3] = 0;
      }
      // the spokes, behind the crank
      const xs = poseX[spokeQ], ys = poseY[spokeQ], code = poseCode[spokeQ];
      if (xs && ys && code) {
        const bx = ox + mx0 - vx, by = oy + my0 - vy;
        for (let i = 0; i < xs.length; i++) {
          const lx: number = bx + xs[i], ly: number = by + ys[i];
          if (lx < 0 || ly < 0 || lx >= RW || ly >= RH) continue;
          const o = (ly * RW + lx) * 4;
          if (buf[o] !== 0) continue;
          if (count >= MAX_DYN_PIXELS) break;
          count++;
          const cd = code[i];
          buf[o] = codeP[cd] + 1; buf[o + 1] = codeM[cd]; buf[o + 2] = codeQ[cd]; buf[o + 3] = 0;
        }
      }
      layer.count = count;
      // the secondary: grit shaken off the rim's lower flanks into the pit at the stop's jolt
      if (s < 0 || env.reducedMotion) return;
      const tj = beatTick + CROSS.ANT + crossTurnTicks(beatIv);
      if (tick < tj || tick >= tj + 40) return;
      for (let k = 0; k < 3; k++) {
        const gx = Math.round(cx + (k === 1 ? 32 : -30 - 6 * k) + hash2(beatTick, k, 83) * 4);   // off the rim's lower flanks
        const gy = Math.round(cy + Math.sqrt(Math.max(0, R * R - (gx - cx) * (gx - cx)))) + 1;
        let fy = gy;
        while (fy < ROWS * TILE - 1 && free[Math.min(mh - 1, Math.max(0, fy - my0)) * mw + Math.min(mw - 1, Math.max(0, gx - mx0))] === 1 && fy - gy < 30) fy++;
        if (env.sim.water.depth(ox + gx, oy + gy) > -1) continue;      // the rim's foot is in the pit's water
        const sy = env.sim.water.surfaceY(ox + gx, oy + gy);
        const land = sy === sy && sy > oy + gy && sy < oy + fy ? Math.floor(sy) - oy - 1 : fy - 1;   // on the line, not in it
        speck(env, ox + gx, oy + gy, oy + land, tj + k * 3, 30, P.K3);
      }
    },
  };

  const step = (env: SimEnv) => {
    const tick = env.tick, tide = env.clock.tide;
    if (lastTick < 0 || tick !== lastTick + 1) {
      const ph = (env.clock as { beatPhase?: number }).beatPhase;
      if (tide.beatInterval > 0 && typeof ph === 'number') {
        beatIv = Math.round(tide.beatInterval * TICK_HZ);
        beatTick = tick - Math.round(ph * tide.beatInterval * TICK_HZ);
      } else { beatIv = 0; beatTick = LONG_AGO; }
    }
    if (tide.beat) { beatTick = tick; beatIv = Math.round(tide.beatInterval * TICK_HZ); }
    lastTick = tick;
  };

  return { mover, step };
}

/* ---------- the ebb spill's form (round 3, WD3) ---------- */
//
// RULINGS R16: "readable from the room means readable in a still"; the lead: "the spill is water
// running down a shaft (a sheet on the stair's lips, piling at each landing), not streaks in open
// air". While the spill runs (`spill` > 3 px/s) the column movers draw, under the line only:
// - on each landing, a skin of water 2 px deep running to its open end (dashes toward the lip);
// - off each lip, a sheet 2 to 3 px wide down the face of the drop, W4 with W5 dashes falling at the
//   current's speed and a broken W3 edge, to the landing below;
// - where it lands, a heap of broken water 3 px high and 7 to 13 px wide, churning;
// - in r31, at the weir crest, the draw-down: the line dips 1 to 2 px over the crest's east end and
//   the water under it is pulled into a funnel, its walls and the surface dashes running in;
// - in r32, at the column's foot, a churn on the bed under the whole column (x 140-219).
// fx/particles.ts (not this owner) draws its own thinner pour on the same lips; the two agree in
// colour (the W ramp only) and this one is the one a still reads. W ramp and K1 only: R15's wet rule
// (no light lands under the line) is kept, since this is the water itself, not light on anything.
interface StairRec {
  readonly room: number;
  readonly x0: number; readonly x1: number; readonly y1: number;     // the column, world px [x0, x1), its bottom y1
  readonly lipX: number[]; readonly lipY: number[]; readonly lipDir: number[]; readonly lipEnd: number[]; readonly lipFrom: number[];
}

/** The landings of a stair column (a run of grate tiles across it) and the open end of each. */
function scanStair(world: WorldGrid, x: number, y: number, w: number, h: number): StairRec {
  const tx0 = Math.floor(x / TILE), tx1 = Math.floor((x + w - 1) / TILE);
  const ty0 = Math.floor(y / TILE), ty1 = Math.floor((y + h - 1) / TILE);
  const room = Math.floor(ty0 / ROWS) * MAP_COLS + Math.floor(tx0 / COLS);
  const st: StairRec = { room, x0: x, x1: x + w, y1: y + h, lipX: [], lipY: [], lipDir: [], lipEnd: [], lipFrom: [] };
  const ledge = (tx: number, ty: number) => world.tile(tx, ty) === TILE_ID.GRATE;
  const isWall = (tx: number, ty: number) => { const k = world.tile(tx, ty); return k === TILE_ID.MASONRY || k === TILE_ID.IRON || k === TILE_ID.GRATE; };
  for (let ty = ty0; ty <= ty1; ty++) {
    let tx = tx0;
    while (tx <= tx1) {
      if (!ledge(tx, ty)) { tx++; continue; }
      let e = tx;
      while (e + 1 <= tx1 && ledge(e + 1, ty)) e++;
      // the open end: open air beyond it (a ladder's rungs beside the wall are not where it pours)
      const air = (x: number) => world.tile(x, ty) === TILE_ID.AIR;
      const eastOpen = e + 1 <= tx1 && air(e + 1), westOpen = tx - 1 >= tx0 && air(tx - 1);
      if (eastOpen !== westOpen) {
        const dir = eastOpen ? 1 : -1;
        const lx = eastOpen ? (e + 1) * TILE : tx * TILE - 1;
        let fy = ty + 1;
        while (fy <= ty1 + 1 && !isWall(Math.floor(lx / TILE) + dir, fy) && !isWall(Math.floor(lx / TILE), fy)) fy++;
        st.lipX.push(lx); st.lipY.push(ty * TILE); st.lipDir.push(dir); st.lipEnd.push(Math.min(fy * TILE, y + h)); st.lipFrom.push(eastOpen ? tx * TILE : (e + 1) * TILE - 1);
      }
      tx = e + 1;
    }
  }
  return st;
}

const SPILL_FX = DYN.INK | DYN.KEEP_WET | DYN.NO_SHADOW;
let spillWorld: WorldGrid | null = null, spillLayer: DrawEnv['layer'] | null = null, spillSurf = 0;
/** A W-ramp pixel of the spill where the column's water is 2 px deep or more and not in a wall. */
function putWet(x: number, y: number, c: Pal): void {
  if (!(y > spillSurf + 2) || !spillWorld || !spillLayer) return;
  const tl = spillWorld.tile(Math.floor(x / TILE), Math.floor(y / TILE));
  if (tl !== TILE_ID.MASONRY && tl !== TILE_ID.IRON) spillLayer.put(x, y, c, SPILL_FX, 0);
}
const frac = (u: number) => u - Math.floor(u);

/** The spill's form (see above). `v` the current (px/s); `crestX` the r31 crest's world x (NaN
 *  elsewhere); `foot` the room where the column meets its bed (r32). */
function drawSpill(env: DrawEnv, st: StairRec, v: number, crestX: number, foot: boolean): void {
  if (!(v > 3)) return;
  const L = env.layer, water = env.sim.water;
  const t = env.reducedMotion ? 0 : env.sim.tick * DT;
  const k = Math.min(1, v / 40);                                       // how hard it runs, 0..1
  // the column is one body: its surface once a frame, then wet is a row test (and not in a wall);
  // module state rather than closures, so a frame allocates nothing
  const surf = water.surfaceY((st.x0 + st.x1) / 2, st.y1 - 1);
  if (!(surf === surf)) return;
  spillWorld = env.sim.world; spillLayer = L; spillSurf = surf;
  const put = putWet;
  const churnT = Math.floor(t * 12);
  for (let i = 0; i < st.lipX.length; i++) {
    const lx = st.lipX[i], ly = st.lipY[i], dir = st.lipDir[i], y1 = st.lipEnd[i];
    // the skin on the landing, running to the lip
    const run = Math.abs(lx - st.lipFrom[i]);
    for (let d = 1; d <= run; d++) {
      const x = lx - dir * d;
      const u = frac((d + t * v * 0.6) / 5);
      if (u < 0.7) put(x, ly - 1, P.W5);
      if (k > 0.4 && u < 0.4 && d < run - 1) put(x, ly - 2, P.W4);
    }
    // the sheet off the lip: it leaves the lip with the run's speed and falls clear of the face (fx/
    // particles.ts draws a thin film on the face itself, after this): a W5 core 2 px wide, 1 px out
    // from the face at the lip and 2 px out lower down, a W4 skin outside it and broken spray
    for (let y = ly - 1; y < y1 - 1; y++) {
      const out = y < ly + 2 ? 1 : 2;
      const u = frac((y - t * v) / 7), u2 = frac((y - t * v) / 5 + 0.4);
      put(lx + dir * out, y, P.W5);
      put(lx + dir * (out + 1), y, u < 0.7 ? P.W5 : P.W4);
      if (u2 < 0.6) put(lx + dir * (out + 2), y, P.W4);
      if (k > 0.5 && u2 < 0.15 && y > ly + 2) put(lx + dir * (out + 3), y, P.W3);
    }
    // the heap where it lands: broken water up to 4 px high, churning
    const cx = lx + dir * 3, w = 4 + Math.round(3 * k);
    for (let dx = -w; dx <= w; dx++) {
      const a = Math.abs(dx), hgt = a <= 1 ? 4 : a <= 3 ? 3 : a <= w - 2 ? 2 : 1;
      for (let dy = 0; dy < hgt; dy++) {
        const c = hash2(cx + dx, churnT + dy * 7, 0x6c);
        if (c > 0.45 + 0.45 * k) continue;
        put(cx + dx, y1 - 1 - dy, c < 0.6 ? P.W5 : P.W4);
      }
    }
  }
  if (crestX === crestX) drawDrawDown(env, st, crestX, t, v, k);
  if (foot) {
    // the churn on the bed under the whole column: broken water 2-4 px high, silt in it
    for (let x = st.x0; x < st.x1; x++) {
      const hgt = 2 + Math.round(2 * k * (0.5 + 0.5 * Math.sin(x * 0.7 + t * 3)));
      for (let dy = 0; dy < hgt; dy++) {
        const y = st.y1 - 1 - dy;
        const c = hash2(x, churnT + dy * 13, 0x5c);
        if (c < 0.12 + 0.3 * k) put(x, y, dy === hgt - 1 ? P.W5 : c < 0.2 ? P.W5 : P.W4);
        else if (c > 0.96) put(x, y - 2, P.K3);                        // silt thrown up
      }
    }
  }
}

/** The line's row in room column x, or -1 (none, or above the frame). */
function lineRow(lineY: Int16Array, x: number): number {
  if (x < 0 || x >= COLS * TILE) return -1;
  const y = lineY[x];
  return y === LINE_NONE || y === LINE_ABOVE ? -1 : y;
}

/** r31's draw-down at the weir crest: the line dips over the crest's east end, a funnel opens
 *  under it toward the stairwell and the surface dashes run in from both sides. */
function drawDrawDown(env: DrawEnv, st: StairRec, crestX: number, t: number, v: number, k: number): void {
  const L = env.layer, water = env.sim.water;
  const rw = water.room(st.room);
  const ox = (st.room % MAP_COLS) * COLS * TILE, oy = Math.floor(st.room / MAP_COLS) * ROWS * TILE;
  // over the crest's east end, between the weir's middle and the stairwell (x 22-27 and 28)
  const xc = Math.round((crestX + st.x0) / 2) - ox;
  const ly0 = lineRow(rw.lineY, xc);
  if (ly0 < 0) return;
  const deep = k > 0.5 ? 2 : 1;
  for (let dx = -26; dx <= 26; dx++) {
    const x = xc + dx, ly = lineRow(rw.lineY, x);
    if (ly < 0) continue;
    const a = Math.abs(dx);
    // the dip, drawn under the line so the line stays on its row (the measure's line, and R12's T
    // only on the line): the line dims to W5 over the hollow and a dark V hangs from it, 1-3 px
    const dd = a <= 2 ? deep + 1 : a <= 5 ? deep : a <= 8 ? 1 : 0;
    if (a <= 3) L.put(ox + x, oy + ly, P.W5, SPILL_FX, 0);
    for (let r = 1; r <= dd; r++) L.put(ox + x, oy + ly + r, r === dd ? P.W2 : P.W1, SPILL_FX, 0);
    // the surface dashes running in, on the row under the line (dark on the lit band)
    if (a >= 4) {
      const u = frac((a + t * v * 0.5) / 7);
      if (u < 0.35) L.put(ox + x, oy + ly + 2, P.W2, SPILL_FX, 0);
    }
  }
  // the funnel: two walls narrowing down from the dip, dark (the hollow) with a lit inner edge; on
  // the band of lit water under the line a dark stroke is what reads
  for (let r = 1; r <= 7; r++) {
    const hw = Math.round(8 - r * 1.1);
    const u = frac((r + t * v * 0.25) / 3);
    const y = oy + ly0 + deep + 1 + r;
    for (let sgn = -1; sgn <= 1; sgn += 2) {
      const x = ox + xc + sgn * hw;
      if (!(water.depth(x + 0.5, y + 0.5) > 1) || env.sim.world.solidAt(x, y, WHO.ANIMAL)) continue;
      L.put(x, y, u < 0.5 ? P.W1 : P.W2, SPILL_FX, 0);
      if (r <= 4) L.put(x - sgn, y, P.W5, SPILL_FX, 0);
    }
  }
}
