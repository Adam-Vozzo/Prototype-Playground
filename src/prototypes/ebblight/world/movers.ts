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
  COLS, DT, DYN, MAP_COLS, P, ROWS, TILE, TILE_ID, WHO,
  type Clock, type DrawEnv, type Mover, type Movers, type Pal, type PropDef, type SimEnv, type Side, type WorldGrid,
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

/** What the sim reads besides the contract. */
export interface MoversExt extends Movers {
  /** Down-current in the r31 / r32 stairwell now, px/s (0 when the spill is not running). */
  readonly spill: number;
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

  let first = true, prevKnocked = false;
  const sim: MoversExt = {
    list,
    get spill() { return spill; },
    step(env: SimEnv): void {
      const tick = env.tick, tide = env.clock.tide;
      spill = spillNow(env);
      for (let i = 0; i < list.length; i++) list[i].update(env.clock);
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
