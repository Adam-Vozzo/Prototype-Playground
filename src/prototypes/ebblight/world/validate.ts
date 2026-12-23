// The validator: WORLD.md 4.3 rules 1 to 10 with RULINGS R2 and R5(b), and the engine rules E1
// to E6 of ENGINE.md 4.5. Owner: world data (assignment 2). Node-safe: no DOM, no import.meta,
// erasable syntax only.
//
// Rule 1 (shape and legend) is checked by the parser (`parseWorldReport`); its errors come in
// through `options.parseErrors`. E1 and E2 need the water model's pure `fillWorld` and run only
// when the caller passes it and every room has a file; E4 needs the list of machine painters.
// Neither module may be imported from here (ENGINE.md section 1: across owners only contracts,
// rng, shapes and kit), so `tools/ecosystem-world/validate-rooms.mjs` injects them.
//
// The walk test and the coarse water model here are the validator's own, per room, from the
// rooms' `tide` headers (the round-0 reference validator's method): the real water model is
// assignment 7's and is checked against the headers by E2.
//
// Round 2 (WD2, WD5): the walk test's moves up and down need a passage as wide as the body that
// makes them (WALK.SWIM_W, CLIMB_W, FALL_W, from contracts PLAYER_BODY), and the swim leap's
// height is PLAYER_MOVE.LEAP's; rule 8 fails a light prop on an exit tile.
//
// Integration (assignment 15) changes:
// - Rule 5 follows RULINGS R2: `*` on any open tile whose back plane is brick (a pier's or bay's
//   box is brick); `+` touching iron or inside a machine's box; `!` with a solid or a machine's
//   bottom edge directly above, or, in the drowned row only, anchored to the bed directly below.
//   Round 2 polish (RULINGS R15): a bed-anchored `!` is legal in a tidal pool as well (its tile
//   under the low line), and no bed-anchored string is bound by the 16-tile reach to a pool mark.
// - Rule 8: a door prop no link names is legal (a door inside a room, r22's clack); it is noted.
// - Rule 9, the lead's ruling: each den is reachable from at least one exit at each tide, and from
//   every (non-secret, non-door) exit at some tide.
// - E2 reads the low line of a drowned room as its sheet: a body standing above the header's row
//   is legal when it is a sump (R5(a): 12 columns side by side, each 6 rows deep under its line).
//   A header of `above` holds when no open air in the room reaches an exit (air pockets under
//   the ceiling, r22's bell, are no line).
import {
  COLS, MAP_COLS, MAP_ROWS, PLAYER_BODY, PLAYER_MOVE, ROOM_COUNT, ROWS, TILE, TILE_ID,
  type ExitDef, type MarkDef, type MarkKind, type PropDef, type RoomDef, type Side, type WorldDef,
} from '../contracts';
import { isPlaceholder, MARK_CHAR, parsePoint, roomIndexOf } from './roomfile';

export interface ValidateOptions {
  /** Errors from `parseWorldReport` (rule 1 and syntax); they count as failures. */
  parseErrors?: readonly string[];
  /** E4: the `kind`s of the registered machine painters; null or empty = not landed yet. */
  machineKinds?: readonly string[] | null;
  /** E1, E2: water/tide.ts `fillWorld` (one body id per world tile, 0 dry; `level` is Lw in px). */
  fillWorld?: ((def: WorldDef, level: number, doors: Readonly<Record<string, boolean>>) => Uint8Array) | null;
  /** E4 failures become errors instead of warnings. */
  strict?: boolean;
}

export interface ValidationReport {
  ok: boolean;
  errors: string[];
  warnings: string[];
  text: string;                   // the printed report (WORLD.md 5.5)
}

/* ---------- the walk test's numbers (WORLD.md 0 and 4.3 rule 9, RULINGS R5(b)) ---------- */

// Round 2 (R13): the walk test's numbers come from the engine's own body and moves (contracts
// PLAYER_BODY, PLAYER_MOVE), so the validator and player/player.ts cannot disagree. Today they
// give the same four tile counts round 1 had written out: 2, 2, 4 and 10.
const tiles = (px: number) => Math.floor(px / TILE + 1e-9);
export const WALK = {
  TALL: Math.ceil(PLAYER_BODY.RUN_H / TILE),                                         // tiles: the coarse player's height (2)
  RISE: tiles((PLAYER_MOVE.JUMP_V * PLAYER_MOVE.JUMP_V) / (2 * PLAYER_MOVE.GRAV)),   // tiles a jump climbs: apex 14.1 px (2)
  GAP: tiles(((2 * PLAYER_MOVE.JUMP_V) / PLAYER_MOVE.GRAV) * PLAYER_MOVE.AIR),       // tiles of gap a jump clears: span 23.3 px (4; it lands GAP + 1 across)
  CLIMB: tiles(PLAYER_MOVE.CLIMB_UP * PLAYER_MOVE.GRIP_S),                           // tiles of climb on legal masonry per grip, R5(b): 54 px (10)
  // Round 2 (WD2, R13 seam e): the widths of the bodies that move up and down, in tiles. A passage
  // n tiles wide holds a body w px wide when n * TILE >= w (the engine's boxes touch walls exactly).
  // Swimming in a passage SHAFT_W wide or less the body turns upright (UPRIGHT_W), so a two-tile
  // water shaft passes and a one-tile one does not; wider water takes the level body (RUN_W).
  SWIM_W: PLAYER_BODY.UPRIGHT_W <= PLAYER_BODY.SHAFT_W ? Math.ceil(PLAYER_BODY.UPRIGHT_W / TILE) : Math.ceil(PLAYER_BODY.RUN_W / TILE),   // 2
  CLIMB_W: Math.ceil(PLAYER_BODY.CLIMB_W / TILE),                                     // 1: on a rung, a chain or a wall
  FALL_W: Math.ceil(PLAYER_BODY.RUN_W / TILE),                                        // 3: falling and jumping are the level body
  // The swim leap: from the top wet row the feet clear the line by LEAP px, and a rim is landed on
  // only when the feet pass above it (level is a miss, WD6), so it climbs 1 + floor((LEAP - e) / TILE)
  // rows of the coarse body: 2 for LEAP 10 (a rim one tile above the line), 3 for LEAP 12.
  // player.ts also mounts a rim up to LEDGE (2 px) above the feet, which the coarse rows cannot see
  // (it depends on where the line sits inside its tile). The test keeps the stricter count on
  // purpose: where the two differ, the validator only ever misses a route the engine has, never
  // claims one it lacks, so a room it passes cannot soft-lock on a swim leap.
  LEAP: 1 + tiles(PLAYER_MOVE.LEAP - 1e-3),
  REACH: 1,        // tiles: a growth point is in reach within this of the player's path
  THREAD: 8,        // tiles of bead-string that count for reach
  POOL_REACH: 16,   // tiles: every growth point lies this close to a pool (rule 5)
} as const;
const STATES = ['low', 'high'] as const;
export type TideStateName = (typeof STATES)[number];

/* ---------- tiles ---------- */

const T = TILE_ID;
const idx = (x: number, y: number) => y * COLS + x;
const inRoom = (x: number, y: number) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
/** # I X %: the solids of rules 2 and 3. */
const isSolidChar = (t: number) => t === T.MASONRY || t === T.IRON || t === T.DOOR || t === T.PIPE;
/** Solid to the player (a closed door is solid; pipe and bore are open to the player). */
const solidP = (t: number) => t === T.MASONRY || t === T.IRON || t === T.DOOR;
/** Solid to animals and to water: the bore is a mouth only the player passes, but water fills it. */
const solidA = (t: number) => isSolidChar(t) || t === T.BORE;
const waterOpen = (t: number) => !isSolidChar(t);
const isGrowth = (k: MarkKind) => k === 'seam' || k === 'rivet' || k === 'string';
const markStr = (m: MarkDef) => `${MARK_CHAR[m.kind]}(${m.tx},${m.ty})`;
const opposite: Record<Side, Side> = { N: 'S', S: 'N', E: 'W', W: 'E' };
const inBox = (p: PropDef, x: number, y: number) => x >= p.x && y >= p.y && x < p.x + p.w && y < p.y + p.h;
const roomAt = (def: WorldDef, col: number, row: number): RoomDef | null =>
  col < 0 || row < 0 || col >= MAP_COLS || row >= MAP_ROWS ? null : def.rooms[row * MAP_COLS + col];
const neighbour = (def: WorldDef, r: RoomDef, side: Side): RoomDef | null =>
  roomAt(def, r.col + (side === 'E' ? 1 : side === 'W' ? -1 : 0), r.row + (side === 'S' ? 1 : side === 'N' ? -1 : 0));
/** Is the border tile (x, y) of a room inside exit e? */
function onExit(e: ExitDef, x: number, y: number): boolean {
  switch (e.side) {
    case 'N': return y === 0 && x >= e.from && x <= e.to;
    case 'S': return y === ROWS - 1 && x >= e.from && x <= e.to;
    case 'W': return x === 0 && y >= e.from && y <= e.to;
    case 'E': return x === COLS - 1 && y >= e.from && y <= e.to;
  }
}
function exitTiles(e: ExitDef): [number, number][] {
  const out: [number, number][] = [];
  for (let i = e.from; i <= e.to; i++) {
    if (e.side === 'N') out.push([i, 0]);
    else if (e.side === 'S') out.push([i, ROWS - 1]);
    else if (e.side === 'W') out.push([0, i]);
    else out.push([COLS - 1, i]);
  }
  return out;
}
const exitStr = (e: ExitDef) => `${e.side} ${e.from}-${e.to}${e.lintel ? ' lintel' : ''}${e.secret ? ' secret' : ''}${e.door ? ` door=${e.door}` : ''}`;

/* ---------- the back plane (R2) ---------- */

export type BackPlane = 'none' | 'brick' | 'iron';
/** What lies behind an open tile: a machine's plates (iron), a pier or bay (brick), a far hall or
 *  opening (none), else the back wall (brick). */
export function backPlane(room: RoomDef, x: number, y: number): BackPlane {
  let far = false, brick = false;
  for (const p of room.props) {
    if (!inBox(p, x, y)) continue;
    if (p.kind === 'machine') return 'iron';
    if (p.kind === 'pier' || p.kind === 'bay') brick = true;
    if (p.kind === 'farhall') far = true;
  }
  return brick || !far ? 'brick' : 'none';
}

/* ---------- the coarse water model ---------- */

/** The room's line row at a world level Lw (tiles): held between its high and low rows by its
 *  sills. Negative = above the frame. null = no tide. */
export function lineRowAt(room: RoomDef, lw: number): number | null {
  if (room.tideLow === null) return null;
  const hi = room.tideHigh === 'above' ? -Infinity : (room.tideHigh ?? room.tideLow);
  return Math.max(hi, Math.min(room.tideLow, lw - ROWS * room.row));
}

export interface RoomWaterTiles {
  line: number | null;            // in-room line row; negative = above the frame
  wet: Uint8Array;                // COLS * ROWS: 1 = water (tidal or standing)
  trapped: Uint8Array;            // 1 = air held under the line (a pocket)
  wetCount: number;
  trappedCount: number;
}

/** Water in one room at world level Lw (tiles): open tiles at or below the line, less air that
 *  cannot rise out (moving up or sideways to the air above the line, or out by a N, E or W exit),
 *  less bodies that drain through an exit into a neighbour standing lower; a `pocket` prop pins its
 *  pocket's line; `~` is always water. */
export function roomWaterAt(def: WorldDef, room: RoomDef, lw: number): RoomWaterTiles {
  const N = COLS * ROWS;
  const wet = new Uint8Array(N), trapped = new Uint8Array(N);
  const t = room.tiles;
  for (let i = 0; i < N; i++) if (t[i] === T.STANDING) wet[i] = 1;
  const line = lineRowAt(room, lw);
  if (line !== null) {
    const cand = new Uint8Array(N);
    for (let y = Math.max(0, Math.ceil(line)); y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const i = idx(x, y);
      if (waterOpen(t[i]) && t[i] !== T.STANDING) cand[i] = 1;
    }
    // Vent: reverse search from the free air, moving down or sideways into candidates.
    const vent = new Uint8Array(N);
    const q: number[] = [];
    const seed = (x: number, y: number) => {
      const i = idx(x, y);
      if (!vent[i] && cand[i]) { vent[i] = 1; q.push(i); }
    };
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const i = idx(x, y);
      if (cand[i] || !waterOpen(t[i]) || t[i] === T.STANDING) continue;
      // free air: spreads to the candidate below and beside it
      if (y + 1 < ROWS) seed(x, y + 1);
      if (x > 0) seed(x - 1, y);
      if (x + 1 < COLS) seed(x + 1, y);
    }
    for (const e of room.exits) {
      if (e.side === 'S' || e.door) continue;          // air does not leave downward; closed doors hold it
      for (const [x, y] of exitTiles(e)) seed(x, y);
    }
    while (q.length) {
      const i = q.pop()!;
      const x = i % COLS, y = (i - x) / COLS;
      if (y + 1 < ROWS) seed(x, y + 1);
      if (x > 0) seed(x - 1, y);
      if (x + 1 < COLS) seed(x + 1, y);
    }
    // Drain: a vented body touching an exit to a neighbour whose water stands lower is dry.
    const comp = new Int32Array(N).fill(-1);
    let nc = 0;
    const drained: boolean[] = [];
    for (let s = 0; s < N; s++) {
      if (!vent[s] || comp[s] >= 0) continue;
      const c = nc++;
      drained.push(false);
      const st = [s];
      comp[s] = c;
      while (st.length) {
        const i = st.pop()!;
        const x = i % COLS, y = (i - x) / COLS;
        const nb = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
        for (const [nx, ny] of nb) {
          if (!inRoom(nx, ny)) continue;
          const j = idx(nx, ny);
          if (vent[j] && comp[j] < 0) { comp[j] = c; st.push(j); }
        }
      }
    }
    const myLevel = ROWS * room.row + line;
    for (const e of room.exits) {
      if (e.door) continue;
      const nb = neighbour(def, room, e.side);
      if (!nb) continue;
      const nl = lineRowAt(nb, lw);
      const nLevel = nl === null ? Infinity : ROWS * nb.row + nl;
      if (nLevel <= myLevel) continue;
      for (const [x, y] of exitTiles(e)) { const c = comp[idx(x, y)]; if (c >= 0) drained[c] = true; }
    }
    for (let i = 0; i < N; i++) {
      if (vent[i] && !drained[comp[i]]) wet[i] = 1;
      else if (cand[i] && !vent[i]) trapped[i] = 1;
    }
    // Pockets: a `pocket` prop pins its pocket's line.
    for (const p of room.props) {
      if (p.kind !== 'pocket') continue;
      const pl = Number(p.args.line);
      if (!inRoom(p.x, p.y) || !trapped[idx(p.x, p.y)]) continue;
      const st = [idx(p.x, p.y)];
      const seen = new Uint8Array(N);
      seen[st[0]] = 1;
      while (st.length) {
        const i = st.pop()!;
        const x = i % COLS, y = (i - x) / COLS;
        if (y >= pl) { wet[i] = 1; trapped[i] = 0; }
        for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
          if (!inRoom(nx, ny)) continue;
          const j = idx(nx, ny);
          if (trapped[j] && !seen[j]) { seen[j] = 1; st.push(j); }
        }
      }
    }
  }
  let wetCount = 0, trappedCount = 0;
  for (let i = 0; i < N; i++) { wetCount += wet[i]; trappedCount += trapped[i]; }
  return { line, wet, trapped, wetCount, trappedCount };
}

/* ---------- the walk test ---------- */

export interface WalkResult {
  reach: Uint8Array;              // COLS * ROWS: 1 where the player's body has been
  exits: boolean[];               // by room.exits index
}

/** Masonry the player may climb (R5(b)): `#` above the crust in a middle-row room, any `#` in the
 *  top row, none in the bottom row; never iron. Dry: wet tiles are never masonry here. */
export function climbable(room: RoomDef, x: number, y: number): boolean {
  if (!inRoom(x, y) || room.tiles[idx(x, y)] !== T.MASONRY) return false;
  if (room.row === 0) return true;
  if (room.row === MAP_ROWS - 1) return false;
  const crust = typeof room.tideHigh === 'number' ? room.tideHigh : -1;
  return y < crust;
}

/** Everywhere the coarse player gets from the given entry tiles (WORLD.md 4.3 rule 9): 2 tiles
 *  tall; walks, falls, jumps 2 up and lands up to 5 across (a 4-tile gap), climbs rungs and chains,
 *  swims and breaches 2, drops through grates, climbs 10 tiles of legal masonry per grip and wall
 *  jumps from it (the rise counts against the grip). */
/** Round 2 (WD2): falls and jumps take the level body's width (WALK.FALL_W), as player/player.ts
 *  does (a 14 px body does not drop through a 10 px hole). On; tools may turn it off to compare
 *  with round 1's one-tile walker (validate-rooms.mjs has no switch for that). */
let BODY_FALL = true;
export function setWalkFallWidth(on: boolean): void { BODY_FALL = on; }
export function walkRoom(room: RoomDef, wet: Uint8Array, starts: readonly [number, number][]): WalkResult {
  const t = room.tiles;
  const C1 = WALK.CLIMB + 1;
  const seen = new Uint8Array(COLS * ROWS * C1);
  const reach = new Uint8Array(COLS * ROWS);
  const exitAt = (side: Side, i: number) => room.exits.some((e) => !e.door && e.side === side && i >= e.from && i <= e.to);
  const open = (x: number, y: number): boolean => {
    if (inRoom(x, y)) return !solidP(t[idx(x, y)]);
    if (y === -1 && x >= 0 && x < COLS) return exitAt('N', x);
    if (y === ROWS && x >= 0 && x < COLS) return exitAt('S', x);
    if (x === -1 && y >= 0 && y < ROWS) return exitAt('W', y);
    if (x === COLS && y >= 0 && y < ROWS) return exitAt('E', y);
    return false;
  };
  const fits = (x: number, y: number) => inRoom(x, y) && open(x, y) && open(x, y - 1);
  /** Round 2 (WD2, R13): a body w tiles wide stands somewhere over column x with rows y0..y1 clear:
   *  the test a move up or down must pass, so a passage narrower than the body is shut to it. */
  const wide = (x: number, y0: number, y1: number, w: number): boolean => {
    for (let x0 = x - w + 1; x0 <= x; x0++) {
      let ok = true;
      for (let xx = x0; xx < x0 + w && ok; xx++) for (let yy = y0; yy <= y1 && ok; yy++) ok = open(xx, yy);
      if (ok) return true;
    }
    return false;
  };
  /** May the body move from row y to row y + dy (dy = +-1) over column x, swimming or climbing? */
  const shaft = (x: number, y: number, dy: number, swim: boolean, climb: boolean): boolean => {
    const y0 = Math.min(y, y + dy) - WALK.TALL + 1, y1 = Math.max(y, y + dy);
    return (swim && wide(x, y0, y1, WALK.SWIM_W)) || (climb && wide(x, y0, y1, WALK.CLIMB_W));
  };
  const FALL_CHECK = BODY_FALL;
  const wetAt = (x: number, y: number) => inRoom(x, y) && wet[idx(x, y)] === 1;
  const rung = (x: number, y: number) => inRoom(x, y) && (t[idx(x, y)] === T.RUNG || t[idx(x, y)] === T.CHAIN);
  const ground = (x: number, y: number) => {
    if (y + 1 >= ROWS) return !exitAt('S', x);
    const b = t[idx(x, y + 1)];
    return solidP(b) || b === T.GRATE;
  };
  const wall = (x: number, y: number) =>
    climbable(room, x - 1, y) || climbable(room, x + 1, y) || climbable(room, x - 1, y - 1) || climbable(room, x + 1, y - 1);
  const q: number[] = [];
  const push = (x: number, y: number, c: number) => {
    if (!fits(x, y)) return;
    const swim = wetAt(x, y) || wetAt(x, y - 1);
    if (ground(x, y) || swim || rung(x, y) || rung(x, y - 1)) c = 0;
    if (c > WALK.CLIMB) return;
    const s = idx(x, y) * C1 + c;
    if (seen[s]) return;
    seen[s] = 1;
    q.push(s);
  };
  // `bodyW`: the take-off's width. A leap out of water leaves upright (a swimmer in a two-tile shaft
  // breaches in its upright box: S1's throat), a jump from a floor or a rung is the level body.
  const jump = (x: number, y: number, c: number, fromWall: boolean, rise: number = WALK.RISE, bodyW: number = WALK.FALL_W) => {
    let k = 0;
    while (k < rise && fits(x, y - k - 1) && (!FALL_CHECK || fromWall || wide(x, y - k - WALK.TALL, y - k, bodyW))) {
      k++;
      push(x, y - k, fromWall ? c + k : c);
    }
    if (k === 0) return;
    const a = y - k, cc = fromWall ? c + k : c;
    for (const dir of [-1, 1]) {
      for (let d = 1; d <= WALK.GAP + 1; d++) {
        if (!fits(x + dir * d, a)) break;
        push(x + dir * d, a, cc);
      }
    }
  };
  for (const [x, y] of starts) push(x, y, 0);
  while (q.length) {
    const s = q.pop()!;
    const c = s % C1, i = (s - c) / C1;
    const x = i % COLS, y = (i - x) / COLS;
    reach[i] = 1;
    if (y > 0) reach[idx(x, y - 1)] = 1;
    const swim = wetAt(x, y) || wetAt(x, y - 1);
    const climb = rung(x, y) || rung(x, y - 1);
    const gr = ground(x, y);
    const sup = gr || swim || climb;
    if (sup) {
      push(x - 1, y, 0);
      push(x + 1, y, 0);
      if (climb || swim) {
        if (shaft(x, y, -1, swim, climb)) push(x, y - 1, 0);
        if (shaft(x, y, 1, swim, climb)) push(x, y + 1, 0);
      }
      if (gr && y + 1 < ROWS && t[idx(x, y + 1)] === T.GRATE) push(x, y + 1, 0);
      // the swim leap (only from water with no floor or rung) rises by LEAP, every other take-off by RISE
      if (swim && !gr && !climb) jump(x, y, 0, false, WALK.LEAP, WALK.SWIM_W);
      else jump(x, y, 0, false);
    } else if (!FALL_CHECK || wide(x, y - WALK.TALL + 1, y + 1, WALK.FALL_W)) {
      push(x, y + 1, c);
    } else if (wetAt(x, y + 1) && wide(x, y - WALK.TALL + 1, y + 1, WALK.SWIM_W)) {
      // the engine lets a body over a flooded passage SHAFT_W wide or less go Down into it upright
      // (player.ts; how S1 is left): a dry passage that narrow stays shut to a falling body
      push(x, y + 1, c);
    }
    if (wall(x, y)) {
      if (c < WALK.CLIMB) push(x, y - 1, c + 1);
      push(x, y + 1, c);
      if (!sup) jump(x, y, c, true);
    }
  }
  const exits = room.exits.map((e) => {
    for (const [x, y] of exitTiles(e)) if (reach[idx(x, y)]) return true;
    return false;
  });
  return { reach, exits };
}

/** Entry tiles for an exit: the border tiles where the player arrives. */
function entryStarts(e: ExitDef): [number, number][] {
  return exitTiles(e);
}

/** The tiles a growth point's food occupies for reach: the point, or 8 tiles of thread. */
function foodTiles(room: RoomDef, m: MarkDef): [number, number][] {
  if (m.kind !== 'string') return [[m.tx, m.ty]];
  const t = room.tiles;
  const above = m.ty > 0 && solidA(t[idx(m.tx, m.ty - 1)]);
  const dir = above || !(m.ty + 1 < ROWS && solidA(t[idx(m.tx, m.ty + 1)])) ? 1 : -1;
  const out: [number, number][] = [];
  for (let k = 0; k < WALK.THREAD; k++) {
    const y = m.ty + dir * k;
    if (!inRoom(m.tx, y) || (k > 0 && solidA(t[idx(m.tx, y)]))) break;
    out.push([m.tx, y]);
  }
  return out;
}
function inReach(reach: Uint8Array, tiles: readonly [number, number][]): boolean {
  const R = WALK.REACH;
  for (const [fx, fy] of tiles) {
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const x = fx + dx, y = fy + dy;
      if (inRoom(x, y) && reach[idx(x, y)]) return true;
    }
  }
  return false;
}

/* ---------- per-room analysis, for the report and for tools that draw it ---------- */

export interface EntryReach { label: string; reached: string }   // e.g. "E" -> "ESW"
export interface StateAnalysis {
  state: TideStateName;
  water: RoomWaterTiles;
  reach: Uint8Array;              // union over all entries
  entries: EntryReach[];
  pairs: boolean[][];             // [from exit][to exit]
  densFrom: boolean[];            // by exit: every den of the room is reached from it
  densReached: boolean;           // from at least one non-secret, non-door exit (or no dens)
  foodInReach: boolean[];         // by growth point (room.marks filtered by isGrowth)
}
export interface RoomAnalysis {
  room: RoomDef;
  growth: MarkDef[];
  states: StateAnalysis[];
}

/** The room as the game's grid sees it: a door prop with `state=open` is air (world/grid.ts). */
function withOpenDoors(room: RoomDef): RoomDef {
  const open = room.props.filter((p) => p.kind === 'door' && p.args.state === 'open');
  if (!open.length) return room;
  const tiles = room.tiles.slice();
  for (const p of open) for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) {
    if (inRoom(x, y) && tiles[idx(x, y)] === T.DOOR) tiles[idx(x, y)] = T.AIR;
  }
  return { ...room, tiles };
}

export function analyseRoom(def: WorldDef, room0: RoomDef): RoomAnalysis {
  const room = withOpenDoors(room0);
  const growth = room.marks.filter((m) => isGrowth(m.kind));
  const dens = room.marks.filter((m) => m.kind === 'rest');
  const states: StateAnalysis[] = [];
  for (const state of STATES) {
    const water = roomWaterAt(def, room, state === 'low' ? def.tide.low : def.tide.high);
    const reach = new Uint8Array(COLS * ROWS);
    const pairs: boolean[][] = [];
    const densFrom: boolean[] = [];
    const byLabel = new Map<string, Set<Side>>();
    room.exits.forEach((e, ei) => {
      const w = walkRoom(room, water.wet, entryStarts(e));
      for (let i = 0; i < reach.length; i++) reach[i] |= w.reach[i];
      pairs[ei] = w.exits;
      densFrom[ei] = dens.every((d) => w.reach[idx(d.tx, d.ty)] === 1);
      if (e.door) return;
      const label = e.side + (e.secret ? '*' : '');
      const set = byLabel.get(label) ?? new Set<Side>();
      w.exits.forEach((ok, j) => { if (ok && !room.exits[j].door) set.add(room.exits[j].side); });
      byLabel.set(label, set);
    });
    const densReached = dens.length === 0 || room.exits.some((e, ei) => !e.secret && !e.door && densFrom[ei]);
    const entries = [...byLabel.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .map(([label, set]) => ({ label, reached: [...set].sort().join('') }));
    const foodInReach = growth.map((m) => inReach(reach, foodTiles(room, m)));
    states.push({ state, water, reach, entries, pairs, densFrom, densReached, foodInReach });
  }
  return { room, growth, states };
}

/* ---------- the validator ---------- */

export function validate(def: WorldDef, options: ValidateOptions = {}): ValidationReport {
  const errors: string[] = [...(options.parseErrors ?? [])];
  const warnings: string[] = [];
  const notes: string[] = [];
  const lines: string[] = [];
  const gridded = def.rooms.filter((r) => !isPlaceholder(r));
  const isGridded = (r: RoomDef | null) => !!r && !isPlaceholder(r);

  /* ----- rule 10: the world ----- */
  const err10 = (m: string) => errors.push(`world: ${m}`);
  if (def.rooms.length !== ROOM_COUNT) err10(`${def.rooms.length} rooms, not ${ROOM_COUNT}`);
  const pairKeys = new Set<string>();
  const parent = Array.from({ length: ROOM_COUNT }, (_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  let doorLinks = 0;
  def.links.forEach((l, li) => {
    const a = roomIndexOf(l.a), b = roomIndexOf(l.b);
    const ra = def.rooms[a], rb = def.rooms[b];
    const what = `link ${l.a} ${l.side} ${l.b} ${l.from}-${l.to}`;
    const ok = l.side === 'E' ? rb.col === ra.col + 1 && rb.row === ra.row : rb.row === ra.row + 1 && rb.col === ra.col;
    if (!ok) err10(`${what}: the rooms are not neighbours on that side`);
    const lim = l.side === 'E' ? ROWS : COLS;
    if (l.to >= lim) err10(`${what}: range leaves the edge`);
    const span = l.to - l.from + 1;
    if (span < 2) err10(`${what}: opening narrower than 2 tiles`);
    if (l.lintel && span < (l.side === 'E' ? 21 : 12)) err10(`${what}: a lintel link needs ${l.side === 'E' ? '21 rows' : '12 columns'} or more`);
    if (l.door) doorLinks++;
    if (l.secret && l.door) err10(`${what}: a link is secret or a door, not both`);
    for (let k = 0; k < li; k++) {
      const o = def.links[k];
      if (o.a === l.a && o.b === l.b && o.side === l.side && o.from <= l.to && l.from <= o.to) err10(`${what}: overlaps link ${o.from}-${o.to}`);
    }
    pairKeys.add(`${l.a}-${l.b}`);
    parent[find(a)] = find(b);
  });
  let components = 0;
  for (let i = 0; i < ROOM_COUNT; i++) if (find(i) === i) components++;
  const cycleRank = pairKeys.size - ROOM_COUNT + components;
  if (components !== 1) err10(`the room graph has ${components} components`);
  if (cycleRank < 2) err10(`cycle rank ${cycleRank}, needs 2 or more`);
  if (doorLinks < 1) err10('no door link');
  if (def.dens.length !== 3) err10(`${def.dens.length} dens, not 3`);
  if (def.secrets.length !== 3) err10(`${def.secrets.length} secrets, not 3`);
  {
    const s = def.rooms[roomIndexOf(def.source.room)];
    if (!s || neighbour(def, s, def.source.side)) err10(`source ${def.source.room} ${def.source.side} is not on the map's outer edge`);
    else if (s.tideLow === null) err10(`source ${def.source.room} has no tide`);
  }
  for (const d of def.dens) {
    const r = def.rooms[roomIndexOf(d.room)];
    if (!isGridded(r)) continue;
    if (!r.marks.some((m) => m.kind === 'rest' && m.tx === d.tx && m.ty === d.ty)) err10(`den ${d.id}: no d at (${d.tx},${d.ty}) in ${d.room}`);
  }
  for (const r of gridded) for (const m of r.marks) {
    if (m.kind === 'rest' && !def.dens.some((d) => d.room === r.id && d.tx === m.tx && d.ty === m.ty)) errors.push(`${r.id}: rule 4: d at (${m.tx},${m.ty}) is not a den in world.layout`);
  }
  for (const s of def.secrets) if (!/^r[0-3][0-2]$/.test(s.room)) err10(`secret ${s.id}: bad room`);
  lines.push(`  world: ${def.rooms.length} rooms, ${pairKeys.size} room links, ${components} component${components === 1 ? '' : 's'}, cycle rank ${cycleRank}, ${doorLinks} door${doorLinks === 1 ? '' : 's'}, ${def.dens.length} dens, ${def.secrets.length} secrets`);

  /* ----- per gridded room ----- */
  const machineKinds = options.machineKinds && options.machineKinds.length ? options.machineKinds : null;
  const standIns: string[] = [];
  for (const room of gridded) {
    const id = room.id;
    const e = (rule: string, m: string) => errors.push(`${id}: ${rule}: ${m}`);
    const t = room.tiles;
    const tileAt = (x: number, y: number) => (inRoom(x, y) ? t[idx(x, y)] : T.MASONRY);
    const analysis = analyseRoom(def, room);
    const [low, high] = analysis.states;

    /* rule 2: border and exits */
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (x !== 0 && y !== 0 && x !== COLS - 1 && y !== ROWS - 1) continue;
      if (isSolidChar(t[idx(x, y)])) continue;
      if (!room.exits.some((ex) => onExit(ex, x, y))) e('rule 2', `open border tile (${x},${y}) outside every exit`);
    }
    for (const ex of room.exits) {
      const nb = neighbour(def, room, ex.side);
      if (!nb) { e('rule 2', `exit ${exitStr(ex)} leads off the map`); continue; }
      const link = def.links.find((l) => l.from === ex.from && l.to === ex.to &&
        ((l.a === id && l.b === nb.id && l.side === ex.side) || (l.b === id && l.a === nb.id && opposite[l.side] === ex.side)));
      if (!link) { e('rule 2', `exit ${exitStr(ex)} matches no link in world.layout`); }
      else if (link.lintel !== ex.lintel || link.secret !== ex.secret || link.door !== ex.door) e('rule 2', `exit ${exitStr(ex)}: flags differ from its link`);
      for (const [x, y] of exitTiles(ex)) {
        const c = t[idx(x, y)];
        const okTile = ex.secret ? c === T.PIPE || !isSolidChar(c) : ex.door ? c === T.DOOR || !isSolidChar(c) : !isSolidChar(c);
        if (!okTile) e('rule 2', `exit ${exitStr(ex)}: tile (${x},${y}) is solid`);
      }
      if (isGridded(nb)) {
        const back = nb.exits.find((o) => o.side === opposite[ex.side] && o.from === ex.from && o.to === ex.to);
        if (!back) e('rule 2', `exit ${exitStr(ex)}: ${nb.id} declares no exit ${opposite[ex.side]} ${ex.from}-${ex.to}`);
      }
    }
    for (const l of def.links) {
      const side: Side | null = l.a === id ? l.side : l.b === id ? opposite[l.side] : null;
      if (!side) continue;
      if (!room.exits.some((ex) => ex.side === side && ex.from === l.from && ex.to === l.to)) e('rule 2', `link ${l.a} ${l.side} ${l.b} ${l.from}-${l.to} has no exit ${side} here`);
    }

    /* rule 3: solids are 2 tiles thick */
    const thin: string[] = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (!isSolidChar(t[idx(x, y)])) continue;
      let ok = false;
      for (let oy = -1; oy <= 0 && !ok; oy++) for (let ox = -1; ox <= 0 && !ok; ox++) {
        const x0 = x + ox, y0 = y + oy;
        if (x0 < 0 || y0 < 0 || x0 + 1 >= COLS || y0 + 1 >= ROWS) continue;
        ok = isSolidChar(t[idx(x0, y0)]) && isSolidChar(t[idx(x0 + 1, y0)]) && isSolidChar(t[idx(x0, y0 + 1)]) && isSolidChar(t[idx(x0 + 1, y0 + 1)]);
      }
      if (!ok) thin.push(`(${x},${y})`);
    }
    if (thin.length) e('rule 3', `solid tiles in no 2 x 2 block: ${thin.slice(0, 12).join(' ')}${thin.length > 12 ? ` and ${thin.length - 12} more` : ''}`);

    /* rule 4: bores and dens */
    const bore = (x: number, y: number) => tileAt(x, y) === T.BORE;
    const boreSeen = new Uint8Array(COLS * ROWS);
    const blocks: [number, number][][] = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (!bore(x, y) || boreSeen[idx(x, y)]) continue;
      const cells: [number, number][] = [];
      const st: [number, number][] = [[x, y]];
      boreSeen[idx(x, y)] = 1;
      while (st.length) {
        const [cx, cy] = st.pop()!;
        cells.push([cx, cy]);
        for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
          if (bore(nx, ny) && !boreSeen[idx(nx, ny)]) { boreSeen[idx(nx, ny)] = 1; st.push([nx, ny]); }
        }
      }
      const xs = cells.map((c) => c[0]), ys = cells.map((c) => c[1]);
      const w = Math.max(...xs) - Math.min(...xs) + 1, h = Math.max(...ys) - Math.min(...ys) + 1;
      if (cells.length !== 4 || w !== 2 || h !== 2) e('rule 4', `O tiles at (${x},${y}) are not one 2 x 2 block`);
      blocks.push(cells);
    }
    const blockOk = blocks.map(() => false);
    for (const d of room.marks.filter((m) => m.kind === 'rest')) {
      const region = new Uint8Array(COLS * ROWS);
      const st = [idx(d.tx, d.ty)];
      region[st[0]] = 1;
      let size = 0, touchesBore = false;
      while (st.length) {
        const i = st.pop()!;
        size++;
        const x = i % COLS, y = (i - x) / COLS;
        for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
          if (!inRoom(nx, ny)) continue;
          const j = idx(nx, ny);
          if (t[j] === T.BORE) {
            touchesBore = true;
            blocks.forEach((cells, bi) => { if (cells.some(([bx, by]) => bx === nx && by === ny)) blockOk[bi] = true; });
            continue;
          }
          if (region[j] || solidP(t[j])) continue;
          region[j] = 1;
          st.push(j);
        }
      }
      if (!touchesBore) e('rule 4', `the den at (${d.tx},${d.ty}) has no bore (O) on its region`);
      const inside = room.marks.filter((m) => region[idx(m.tx, m.ty)]);
      const growthIn = inside.filter((m) => isGrowth(m.kind));
      if (growthIn.length) e('rule 4', `den region of (${d.tx},${d.ty}) holds growth points ${growthIn.map(markStr).join(' ')}`);
      const restIn = inside.filter((m) => m.kind === 'rest');
      if (restIn.length !== 1) e('rule 4', `den region of (${d.tx},${d.ty}) holds ${restIn.length} d marks`);
      let wetIn = 0;
      for (let i = 0; i < region.length; i++) if (region[i] && (low.water.wet[i] || high.water.wet[i])) wetIn++;
      if (wetIn) e('rule 4', `den region of (${d.tx},${d.ty}) holds ${wetIn} wet tiles`);
      lines.push(`  ${id}: den region of (${d.tx},${d.ty}) is ${size} tiles`);
    }
    blocks.forEach((cells, bi) => { if (!blockOk[bi]) e('rule 4', `the bore at (${cells[0][0]},${cells[0][1]}) opens onto no den (d)`); });

    /* rule 5: growth points */
    const solidAbove = (x: number, y: number) => isSolidChar(tileAt(x, y - 1)) && y > 0;
    const machines = room.props.filter((p) => p.kind === 'machine');
    for (const m of analysis.growth) {
      const n4 = [tileAt(m.tx - 1, m.ty), tileAt(m.tx + 1, m.ty), tileAt(m.tx, m.ty - 1), tileAt(m.tx, m.ty + 1)];
      let bedString = false;
      if (m.kind === 'seam' && !n4.some((c) => c === T.MASONRY || c === T.PIPE) && backPlane(room, m.tx, m.ty) !== 'brick') e('rule 5', `${markStr(m)} touches no # or % and its back plane is not brick (R2)`);
      if (m.kind === 'rivet' && !n4.some((c) => c === T.IRON) && !machines.some((p) => inBox(p, m.tx, m.ty))) e('rule 5', `${markStr(m)} touches no I and lies in no machine's box (R2)`);
      if (m.kind === 'string') {
        // round 2 (AD5): a painted machine's lower edge lies inside its box (r11's leaf ends at row 23 of
        // a box to row 30), so a string under the machine's body inside the box hangs from it too;
        // the bake's lip beads find the painted edge
        const hangs = solidAbove(m.tx, m.ty) || machines.some((p) => inBox(p, m.tx, m.ty - 1));
        // Round 2 polish (RULINGS R15, "a string may rise from any pool's bed"; this widens R2): a
        // string anchored to the bed directly below it is legal in the drowned row, where it lies
        // along the bed at low tide, and in a tidal pool, where its tile is under the low line.
        bedString = !hangs && m.ty + 1 < ROWS && isSolidChar(tileAt(m.tx, m.ty + 1))
          && (room.biome === 'drowned' || (room.biome === 'tidal' && low.water.wet[idx(m.tx, m.ty)] === 1));
        // Round 3 (RULINGS R15 "a string may rise from a machine's top edge under the line", the
        // volute's crown in ref-2): a `!` on an open tile with a machine's box directly below it
        // stands on the machine's top edge. Legal where a bed string is (the drowned row, or a
        // tidal pool under its low line), and like one it is its own light group.
        if (!hangs && !bedString && m.ty + 1 < ROWS && !isSolidChar(tileAt(m.tx, m.ty + 1))
          && machines.some((p) => inBox(p, m.tx, m.ty + 1)) && !machines.some((p) => inBox(p, m.tx, m.ty))
          && (room.biome === 'drowned' || (room.biome === 'tidal' && low.water.wet[idx(m.tx, m.ty)] === 1))) bedString = true;
        if (!hangs && !bedString) e('rule 5', `${markStr(m)} has no solid or machine edge directly above, nor a bed below it in a pool (a drowned room's bed, or a tidal pool's under its low line: R15)`);
      }
      if (room.biome === 'tidal' && typeof room.tideHigh === 'number' && m.ty < room.tideHigh) e('rule 5', `${markStr(m)} lies above the high line (row ${room.tideHigh})`);
      // R15: a bed-anchored string is its own small light group (light/lightbake.ts: a string no
      // longer enters a pool's extent), so the reach-to-a-pool rule does not bind it. This is how
      // r22's Float lines are fed, 23 tiles from the nearest pool mark.
      const near = bedString || room.pools.some((p) => Math.hypot(p.tx - m.tx, p.ty - m.ty) <= WALK.POOL_REACH);
      if (!near) e('rule 5', `${markStr(m)} is more than ${WALK.POOL_REACH} tiles from every pool`);
    }
    if (room.pools.length > 3) e('rule 5', `${room.pools.length} pools, at most 3`);
    for (const p of room.pools) if (!inRoom(p.tx, p.ty)) e('rule 5', `pool ${p.name} lies outside the room`);

    /* rule 6: standing water */
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (t[idx(x, y)] !== T.STANDING) continue;
      if (room.biome !== 'upper' && room.biome !== 'den') { e('rule 6', `~ at (${x},${y}) in a ${room.biome} room`); continue; }
      const held = (c: number) => c === T.STANDING || isSolidChar(c);
      if (!held(tileAt(x, y + 1)) || !held(tileAt(x - 1, y)) || !held(tileAt(x + 1, y))) e('rule 6', `~ at (${x},${y}) is not held below and on both sides`);
    }

    /* rule 7: marks stand where they must */
    const floorBelow = (m: MarkDef) => { const c = tileAt(m.tx, m.ty + 1); return isSolidChar(c) || c === T.GRATE; };
    const touchesSolid = (m: MarkDef) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => isSolidChar(tileAt(m.tx + dx, m.ty + dy)));
    for (const m of room.marks) {
      if (solidA(t[idx(m.tx, m.ty)]) && m.kind !== 'home-float') e('rule 7', `${markStr(m)} is on a solid tile`);
      switch (m.kind) {
        case 'start': case 'home-stud': case 'home-lintel': case 'roost-lintel': case 'rest':
          if (!floorBelow(m)) e('rule 7', `${markStr(m)} does not stand on solid or =`);
          break;
        case 'home-turnkey':
          if (!touchesSolid(m)) e('rule 7', `${markStr(m)} touches no solid`);
          break;
        case 'home-caisson':
          if (room.row !== MAP_ROWS - 1 || !floorBelow(m)) e('rule 7', `${markStr(m)} must stand on solid in a bottom-row room`);
          break;
        case 'home-float': {
          const onLine = room.tideLow !== null && m.ty === room.tideLow;
          const onStanding = t[idx(m.tx, m.ty)] === T.STANDING && tileAt(m.tx, m.ty - 1) !== T.STANDING;
          if (!onLine && !onStanding) e('rule 7', `${markStr(m)} is neither on the low line row nor on the top row of standing water`);
          break;
        }
        default: break;
      }
    }

    /* rule 8: props */
    const doorIds = new Set<string>();
    if (machines.length > 1) e('rule 8', `${machines.length} machine props; a room has one`);
    for (const p of room.props) {
      // a room's copy of a span (round 2, world.layout `span`) crosses the room edge by design: the parser checked its box against the map
      if (!p.args.span && (p.x < 0 || p.y < 0 || p.x + p.w > COLS || p.y + p.h > ROWS)) e('rule 8', `prop ${p.kind} at ${p.x} ${p.y} ${p.w} ${p.h} leaves the room`);
      if (p.kind === 'door') {
        doorIds.add(p.args.id);
        for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) {
          if (tileAt(x, y) !== T.DOOR) { e('rule 8', `door ${p.args.id} covers (${x},${y}), which is not X`); y = ROWS; break; }
        }
        if (!def.links.some((l) => l.door === p.args.id && (l.a === id || l.b === id))) notes.push(`${id}: rule 8: door ${p.args.id} is named by no link: a door inside the room`);
      }
      if (p.kind === 'drain') {
        const a = parsePoint(p.args.a), b = parsePoint(p.args.b);
        for (const q of [a, b]) if (!q || !inRoom(q[0], q[1]) || !waterOpen(tileAt(q[0], q[1]))) e('rule 8', `drain point ${q ? q.join(',') : '?'} is not an open tile in the room`);
        if (a && b && a[0] === b[0] && a[1] === b[1]) e('rule 8', 'drain joins a tile to itself');
      }
      if (p.kind === 'pocket' && (!inRoom(p.x, p.y) || !waterOpen(tileAt(p.x, p.y)))) e('rule 8', `pocket point ${p.x},${p.y} is not an open tile`);
      // Round 2 (WD5, R13 "light needs an opening you can see"): no grille and no lit slit sits on an
      // exit tile. Light that comes down through an exit is the room above's grille, with fall=.
      if (p.kind === 'grille' || (p.kind === 'slit' && p.args.light)) {
        const on: string[] = [];
        for (let y = Math.max(0, p.y); y < Math.min(ROWS, p.y + p.h); y++) for (let x = Math.max(0, p.x); x < Math.min(COLS, p.x + p.w); x++) {
          if (room.exits.some((ex) => onExit(ex, x, y))) on.push(`(${x},${y})`);
        }
        if (on.length) e('rule 8', `${p.kind} at ${p.x} ${p.y} ${p.w} ${p.h} covers exit tiles ${on.slice(0, 4).join(' ')}${on.length > 4 ? ' ...' : ''}: the room above owns the opening (fall=)`);
        if (p.args.fall !== undefined && !(Number(p.args.fall) > 0)) e('rule 8', `${p.kind} at ${p.x} ${p.y}: fall=${p.args.fall} is not a length in px`);
      }
    }
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (t[idx(x, y)] !== T.DOOR) continue;
      if (!room.props.some((p) => p.kind === 'door' && inBox(p, x, y))) e('rule 8', `X at (${x},${y}) is in no door prop`);
    }
    for (const ex of room.exits) if (ex.door && !doorIds.has(ex.door)) {
      // The door's prop may live in the neighbour (it is drawn there); it must exist somewhere.
      const nb = neighbour(def, room, ex.side);
      const there = nb && nb.props.some((p) => p.kind === 'door' && p.args.id === ex.door);
      if (isGridded(nb) && !there) e('rule 8', `exit ${exitStr(ex)}: no door prop ${ex.door} here or in ${nb!.id}`);
    }

    /* rule 9: the walk test */
    const normal = room.exits.map((ex, i) => ({ ex, i })).filter(({ ex }) => !ex.secret && !ex.door);
    for (const { ex: a, i } of normal) for (const { ex: b, i: j } of normal) {
      if (i === j) continue;
      if (!low.pairs[i][j] && !high.pairs[i][j]) e('rule 9', `from exit ${exitStr(a)} the player reaches exit ${exitStr(b)} at neither tide`);
    }
    for (const s of analysis.states) if (!s.densReached) e('rule 9', `at ${s.state} tide no exit reaches the den (d)`);
    if (room.marks.some((m) => m.kind === 'rest')) {
      for (const { ex, i } of normal) if (!low.densFrom[i] && !high.densFrom[i]) e('rule 9', `from exit ${exitStr(ex)} the den (d) is out of reach at both tides`);
    }
    const reachedEver = analysis.growth.map((_, k) => low.foodInReach[k] || high.foodInReach[k]);
    const nReach = reachedEver.filter(Boolean).length;
    if (analysis.growth.length && nReach * 2 < analysis.growth.length) e('rule 9', `only ${nReach} of ${analysis.growth.length} growth points are in the player's reach`);
    for (const s of analysis.states) {
      const tag = s.state === 'low' ? 'low ' : 'high';
      const from = s.entries.map((en) => `${en.label}->${en.reached}`).join(', ');
      const food = s.foodInReach.filter(Boolean).length;
      let line = `  ${id} ${tag}: from entry ${from || '(none)'}; dens reached ${s.densReached ? 'True' : 'False'}; food in reach ${food}/${analysis.growth.length}; wet tiles ${s.water.wetCount}`;
      if (s.water.trappedCount) {
        let y0 = ROWS, y1 = -1;
        for (let i = 0; i < s.water.trapped.length; i++) if (s.water.trapped[i]) { const y = Math.floor(i / COLS); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        line += `; trapped air tiles ${s.water.trappedCount} rows ${y0}-${y1}`;
      }
      lines.push(line);
    }
    const grazerOnly = analysis.growth.filter((_, k) => !reachedEver[k]);
    if (grazerOnly.length) lines.push(`  ${id}: grazer-only growth points (player never in reach): ${grazerOnly.map(markStr).join(' ')}`);

    /* E3: cross-edge props have partners */
    for (const p of room.props) {
      for (const key of ['to', 'from']) {
        const side = p.args[key] as Side | undefined;
        if (side === undefined) continue;
        if (!['N', 'E', 'S', 'W'].includes(side)) { e('E3', `prop ${p.kind} ${key}=${side} is not a side`); continue; }
        const touches = side === 'N' ? p.y === 0 : side === 'S' ? p.y + p.h === ROWS : side === 'W' ? p.x === 0 : p.x + p.w === COLS;
        if (!touches) { e('E3', `prop ${p.kind} ${key}=${side} does not reach the ${side} edge`); continue; }
        const nb = neighbour(def, room, side);
        if (!nb) { e('E3', `prop ${p.kind} ${key}=${side} leaves the map`); continue; }
        if (!isGridded(nb)) { notes.push(`${id}: E3: prop ${p.kind} ${key}=${side}: partner in ${nb.id} unchecked (no grid yet)`); continue; }
        const span = side === 'N' || side === 'S' ? [p.x, p.x + p.w - 1] : [p.y, p.y + p.h - 1];
        const back = opposite[side];
        const partner = nb.props.some((o) => {
          if (o.kind !== p.kind) return false;
          const at = back === 'N' ? o.y === 0 : back === 'S' ? o.y + o.h === ROWS : back === 'W' ? o.x === 0 : o.x + o.w === COLS;
          const os = back === 'N' || back === 'S' ? [o.x, o.x + o.w - 1] : [o.y, o.y + o.h - 1];
          return at && os[0] === span[0] && os[1] === span[1];
        });
        if (!partner) e('E3', `prop ${p.kind} ${key}=${side} has no ${p.kind} partner in ${nb.id} on ${side === 'N' || side === 'S' ? 'columns' : 'rows'} ${span[0]}-${span[1]}`);
      }
    }

    /* E4: machine painters */
    for (const p of machines) {
      if (machineKinds && !machineKinds.includes(p.args.kind)) {
        const m = `${id}: E4: machine kind=${p.args.kind} has no registered painter (the bake draws the stand-in)`;
        if (options.strict) errors.push(m); else standIns.push(m);
      }
    }

    /* E5: light groups and sites */
    const sides = new Set(room.exits.map((ex) => ex.side));
    const groups = room.pools.length + sides.size;
    if (groups > 12) e('E5', `${groups} light groups (pools ${room.pools.length} + bleed sides ${sides.size}), at most 12`);
    if (analysis.growth.length > 64) e('E5', `${analysis.growth.length} growth points (feeding sites), at most 64`);

    /* E6: home marks on tiles legal for their body type at some tide step */
    const steps: RoomWaterTiles[] = [];
    for (let k = 0; k <= 5; k++) steps.push(roomWaterAt(def, room, def.tide.low + (def.tide.high - def.tide.low) * k / 5));
    const surfaceRow = (w: RoomWaterTiles, x: number, y: number) => {
      let s = y;
      while (s > 0 && w.wet[idx(x, s - 1)]) s--;
      return s;
    };
    const depthAt = (w: RoomWaterTiles, x: number, y: number) => (w.wet[idx(x, y)] ? (y + 1 - surfaceRow(w, x, y)) * 5 : 0);
    for (const m of room.marks) {
      const { tx: x, ty: y } = m;
      let ok = true, why = '';
      switch (m.kind) {
        case 'home-stud':
          ok = !solidA(t[idx(x, y)]) && backPlane(room, x, y) !== 'none';
          why = 'a Stud needs a back plane of brick or iron (R2)';
          break;
        case 'home-float':
          ok = steps.some((w) => w.wet[idx(x, y)] === 1 && (y === 0 || (!w.wet[idx(x, y - 1)] && !isSolidChar(tileAt(x, y - 1)))));
          why = 'a Float needs the line at some tide step';
          break;
        case 'home-lintel':
          ok = floorBelow(m) && steps.some((w) => depthAt(w, x, y) <= 45);
          why = 'a Lintel needs a floor dry or under at most 45 px of water';
          break;
        case 'roost-lintel':   // round 2 (R13): the roost stands out the flood, so it must be dry at every step
          ok = floorBelow(m) && steps.every((w) => depthAt(w, x, y) === 0);
          why = 'the Lintels\' roost needs a floor that stays dry at every tide step';
          break;
        case 'home-shutter':
          ok = steps.some((w) => depthAt(w, x, y) >= 20);
          why = 'a Shutter needs water 20 px deep or more';
          break;
        case 'home-turnkey':
          ok = touchesSolid(m) && steps.some((w) => depthAt(w, x, y) < 4);
          why = 'a Turnkey needs a dry tile against a solid';
          break;
        case 'home-caisson':
          ok = room.row === MAP_ROWS - 1 && floorBelow(m);
          why = 'a Caisson needs a floor in the bottom row';
          break;
        default: break;
      }
      if (!ok) e('E6', `${markStr(m)}: ${why}`);
    }
  }

  /* E1, E2: the water model against the headers */
  if (!options.fillWorld) notes.push('E1, E2: waiting for water/tide.ts fillWorld (assignment 7)');
  else if (gridded.length < ROOM_COUNT) notes.push(`E1, E2: skipped until every room has a grid (${ROOM_COUNT - gridded.length} missing)`);
  else checkWater(def, options.fillWorld, errors);
  if (options.machineKinds !== undefined && !machineKinds) notes.push('E4: waiting for the machine painters (assignment 4)');
  for (const s of standIns) warnings.push(s);

  for (const r of def.rooms) if (isPlaceholder(r)) lines.push(`  ${r.id}: no grid in this file (exits checked only through links)`);
  const text = [
    ...lines,
    ...notes.map((n) => `  note: ${n}`),
    ...warnings.map((w) => `  warning: ${w}`),
    ...errors.map((x) => `  error: ${x}`),
    '',
    errors.length ? `FAIL: ${errors.length} error${errors.length === 1 ? '' : 's'}` : 'OK: no errors',
  ].join('\n');
  return { ok: errors.length === 0, errors, warnings, text };
}

/** R5(a): a sump keeps 6 rows (30 px) of water under its line across 12 columns or more. */
const SUMP_DEPTH = 6, SUMP_WIDTH = 12;

/** Is any dry open tile of the room joined (4-connected, through dry open tiles) to an open exit
 *  tile? Such air sets a line in the room; air held only under the ceiling is a pocket. */
function freeAir(r: RoomDef, wet: (x: number, y: number) => boolean): boolean {
  const seen = new Uint8Array(COLS * ROWS);
  const st: number[] = [];
  const dry = (x: number, y: number) => inRoom(x, y) && waterOpen(r.tiles[idx(x, y)]) && r.tiles[idx(x, y)] !== T.STANDING && !wet(x, y);
  for (const e of r.exits) for (const [x, y] of exitTiles(e)) if (dry(x, y) && !seen[idx(x, y)]) { seen[idx(x, y)] = 1; st.push(idx(x, y)); }
  return st.length > 0;
}

/** E1 (one surface per column at 12 levels) and E2 (lines at low and high equal the headers). */
function checkWater(def: WorldDef, fill: NonNullable<ValidateOptions['fillWorld']>, errors: string[]): void {
  const doors: Record<string, boolean> = {};
  for (const l of def.links) if (l.door) doors[l.door] = false;
  const WC = COLS * MAP_COLS;
  const tileW = (r: RoomDef, x: number, y: number) => r.tiles[idx(x, y)];
  for (let k = 0; k < 12; k++) {
    const lw = def.tide.low + (def.tide.high - def.tide.low) * k / 11;
    const body = fill(def, lw * 5, doors);
    for (const r of def.rooms) {
      const ox = r.col * COLS, oy = r.row * ROWS;
      for (let x = 0; x < COLS; x++) {
        let surfaces = 0;
        for (let y = 0; y < ROWS; y++) {
          const wetHere = body[(oy + y) * WC + ox + x] !== 0;
          const above = y === 0 ? (oy === 0 ? 0 : body[(oy - 1) * WC + ox + x]) : body[(oy + y - 1) * WC + ox + x];
          const openAbove = y === 0 ? oy > 0 : waterOpen(tileW(r, x, y - 1));
          if (wetHere && !above && openAbove) surfaces++;
        }
        if (surfaces > 1) { errors.push(`${r.id}: E1: column ${x} holds ${surfaces} surfaces at Lw ${lw.toFixed(1)}`); break; }
      }
    }
    if (k !== 0 && k !== 11) continue;
    for (const r of def.rooms) {
      const ox = r.col * COLS, oy = r.row * ROWS;
      const wetAt = (x: number, y: number) => body[(oy + y) * WC + ox + x] !== 0 && tileW(r, x, y) !== T.STANDING;
      // each column's surface: its first tidal wet row, and how many rows its wet run is deep
      const surf = new Int16Array(COLS).fill(ROWS), deep = new Int16Array(COLS);
      for (let x = 0; x < COLS; x++) {
        for (let y = 0; y < ROWS; y++) if (wetAt(x, y)) { surf[x] = y; break; }
        for (let y = surf[x]; y < ROWS && wetAt(x, y); y++) deep[x]++;
      }
      const want = k === 0 ? r.tideLow : r.tideHigh;
      const name = k === 0 ? 'low' : 'high';
      let top = ROWS;
      for (let x = 0; x < COLS; x++) top = Math.min(top, surf[x]);
      if (want === null) { if (top !== ROWS) errors.push(`${r.id}: E2: tidal water at row ${top} at ${name} tide in a room with no tide`); continue; }
      if (want === 'above') {
        if (top !== 0 && freeAir(r, (x, y) => wetAt(x, y))) errors.push(`${r.id}: E2: the water model puts the ${name} line at row ${top === ROWS ? 'none' : top}, the header says above`);
        continue;
      }
      // R5(a): in the drowned row the low header is the sheet; a sump may stand above it
      let line = top;
      if (k === 0 && r.biome === 'drowned' && top < want) {
        line = ROWS;
        // a run of columns sharing one surface above the header is a sump (stepped sides included)
        // when 12 side-by-side columns of it are 6 rows deep or more
        for (let x = 0; x < COLS;) {
          if (surf[x] >= want) { line = Math.min(line, surf[x]); x++; continue; }
          let end = x, best = 0, cur = 0;
          while (end < COLS && surf[end] === surf[x]) {
            cur = deep[end] >= SUMP_DEPTH ? cur + 1 : 0;
            best = Math.max(best, cur);
            end++;
          }
          if (best < SUMP_WIDTH) line = Math.min(line, surf[x]);   // not a sump: it is the line
          x = end;
        }
      }
      if (line !== want) errors.push(`${r.id}: E2: the water model puts the ${name} line at row ${line === ROWS ? 'none' : line}, the header says ${want}`);
    }
  }
}

