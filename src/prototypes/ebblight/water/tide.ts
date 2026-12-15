// Where the water is (ENGINE.md 4.3; WORLD.md 2.1 to 2.3; RULINGS R5(a), R5(e)). Owner: water
// (assignment 7). Node-safe: no DOM, no clock reads, erasable syntax, no allocation per tick.
//
// The model, on the world tile grid (256 x 108), so rooms agree at every open edge:
//  1. Level. Lw from the clock, world px. Tile row y holds water at level L when y >= floor(L / 5)
//     (row y spans px 5y..5y+4; "line y 28" = row 28 is the first wet row, WORLD.md 0).
//  2. Sills, once per door state: a bottleneck flood from the source over water-open tiles gives
//     every tile its sill, the highest row it must pass to reach the source (max over paths of the
//     path's smallest row). A tile is connected when sill >= floor(Lw / 5) and then stands at Lw.
//     Otherwise, if high water reached its sill (sill >= the high row) and it lies below it, it is
//     a sill pool with its line on row sill + 1, the sill solid's top row (r01's kerb, r31's crest).
//     `prop drain a b` joins two tiles in this flood, so two pools share one level (r11).
//     R5(a): in the bottom row (biome `drowned`) a pool is kept only in a sump, a pit at least 6
//     tiles deep under its line and 12 tiles wide at it; any other pit there drains with the tide,
//     so at low tide the row is the 15 px sheet over bare beds.
//  3. Trapped air. Atmospheric air is the dry open air of the top-row rooms, the source's edge and
//     the open side of every placeholder exit, flooded through dry open tiles in any direction. A
//     candidate tile holds water only if it is reached from that air moving down or sideways,
//     never up. What is not reached is a pocket, dry, with its line at its lowest opening. `prop
//     pocket x,y line=ROW` pins the pocket holding (x, y) at ROW (r32's air bell, R5(e)).
//  4. Bodies: connected wet tiles of one level are one body (a drain's two ends count as joined).
//     Each room numbers the bodies it holds (1..MAX_BODIES) into `RoomWater.body`, and `version`
//     rises when that map changes, which is when a level crosses a tile row or a door moves. `~`
//     tiles are bodies with a fixed level at their group's top row. The visible room's lines and
//     wet band move every tick; every other room's in its room slot (tick % 12), like the coarse
//     step, so the cost stays with the visible room.
//  5. Lag: a tidal room whose links are all 6 tiles or narrower (r01) follows Lw with its `lag`
//     header as half-life; while a side link is wet beyond it and dry in it, the neighbour spills
//     in; once both sides are over the link's floor it closes on Lw at 12 px/s and locks. Every
//     other room stands at Lw, and its `lag` delays only the beat's surge there.
//  6. Surface: the visible room's springs (water/surface.ts). Elsewhere the surface is flat.
//  7. Currents: a flow field at tile resolution, toward the source in the ebb and away from it in
//     the flood: a breadth-first distance from the source over connected water; through each
//     distance layer passes the rate times the surface upstream of it, so narrow openings run
//     fast (the r31 stairwell's ebb spill is this field, one-way because the field is).
//  8. One surface per column: each column's line is its first wet run's surface.
//  9. Spill: where a lagging room's link stands at two levels, a falling sheet (fx/particles.ts).
//
// Placeholders. Until every room has a grid, a room without a file is solid masonry. Each exit of
// a real room into a placeholder stands for the placeholder's water: if the placeholder has a tide
// it is a reservoir whose line is its own low row at low water and Lw above it (a source seed whose
// sill is capped at the row above that low line), and its rows above that are air. A placeholder
// without a tide is all air. When every room has a grid this changes nothing: no placeholder is
// left, and the only source is the outfall (`source r32 E`).
import {
  ABSTRACT_EVERY, COLS, DT, H, LINE_ABOVE, LINE_NONE, MAP_COLS, MAX_BODIES, PHASE, ROOM_COUNT, ROWS, SURF_COLS, TICK_HZ, TILE, TILE_ID, W,
  WORLD_COLS, WORLD_ROWS,
  type Clock, type LightField, type RoomDef, type RoomWater, type Water, type WorldDef, type WorldGrid,
} from '../contracts';
import {
  KNOCK_V, MAX_SPILLS, SPLASH_LOG, S_EVERY, SURGE_V,
  computeS, createMarks, createSurface, createWaterFx, packCols, WET, type WaterFx, type WaterWithFx,
} from './surface';

/* ---------- numbers ---------- */

/** R5(a): a sump is a pit 6 tiles deep and 12 wide: 12 side-by-side columns that each keep 30 px
 *  (6 rows) under its line at the lowest ebb (r12's floor is 14 such columns, the Heart's 15). */
export const SUMP = { DEPTH: 6, WIDTH: 12 } as const;
/** ENGINE.md 4.3 item 5. */
export const LAG = { MAX_LINK: 6, CLOSE_PX_S: 12, DEFAULT_HALF_LIFE: 10 } as const;
/** Currents: speed = rate x min(upstream surface / cross-section, MAX_FACTOR) x K, px/s. With the
 *  flood's top rate of 4.8 px/s this gives about 23 px/s through a bottom-row arcade (a swimmer at
 *  26 to 32 px/s still makes way) and 35 px/s in a 16-tile stairwell under a three-room pool (it
 *  cannot be swum up, WORLD.md 2.3). */
export const FLOW = { K: 0.6, MAX_FACTOR: 12 } as const;
/** Splash: the velocity a body crossing the line gives the springs it covers. */
export const SPLASH = { K: 0.03, MAX_DV: 3, NEAR_PX: 12 } as const;

const N = WORLD_COLS * WORLD_ROWS;
const SURF_COLW = W / SURF_COLS;           // px per spring column (water/surface.ts COLW)
/** PF2: the fill job's tile arithmetic (WORLD_COLS is 256). */
const COL_SHIFT = 8, COL_MASK = WORLD_COLS - 1;
if (1 << COL_SHIFT !== WORLD_COLS) throw new Error('water/tide.ts: WORLD_COLS is no longer 256; change COL_SHIFT');
const KIND = { DRY: 0, CONNECTED: 1, POOL: 2, POCKET: 3, STANDING: 4 } as const;
const NO_LAG = -1;
const MAX_WORLD_BODIES = 255;

const solidToWater = (t: number) => t === TILE_ID.MASONRY || t === TILE_ID.IRON || t === TILE_ID.DOOR || t === TILE_ID.PIPE;
const roomOfTile = (tx: number, ty: number) => ((ty / ROWS) | 0) * MAP_COLS + ((tx / COLS) | 0);

/** A room without a room file: the loader's solid placeholder (WORLD.md 4.5.6). */
function isPlaceholderRoom(r: RoomDef): boolean {
  if (r.exits.length || r.props.length || r.marks.length) return false;
  const t = r.tiles;
  for (let i = 0; i < t.length; i++) if (t[i] !== TILE_ID.MASONRY) return false;
  return true;
}

const parsePoint = (s: string | undefined): [number, number] | null => {
  if (!s) return null;
  const m = /^(\d+),(\d+)$/.exec(s.trim());
  return m ? [Number(m[1]), Number(m[2])] : null;
};

/* ---------- the world model: sills once per door state, the fill once per row crossing ---------- */

interface VirtualExit {
  tile: number;          // the real room's border tile, world index
  room: number;          // the placeholder
  dir: number;           // 0 N, 1 E, 2 S, 3 W: where the placeholder lies from the tile
  across: number;        // world row of the placeholder's tile across the edge
}

/** One fill of the world at one key (the level's row, each lagging room's row, the door state)
 *  and its projection into the rooms: what a row crossing swaps in (PF2, RULINGS R13: "the tick
 *  does not rebuild the world's water"). Made once and reused; nothing in it is allocated per tick. */
interface FillOut {
  key: number;                               // -1: empty or being written
  version: number;                           // world.version the fill is for
  used: number;                              // LRU stamp
  readonly wbody: Uint8Array;                // per tile: world body id, 0 dry
  readonly bodyKind: Uint8Array;             // per world body
  readonly bodyParam: Int16Array;
  bodyCount: number;
  readonly fx: Float32Array;                 // per tile: direction toward the source x factor x K
  readonly fy: Float32Array;
  // the projection, per room
  readonly body: Uint8Array;                 // ROOM_COUNT x COLS x ROWS: local body ids
  readonly local: Uint8Array;                // ROOM_COUNT x (MAX_BODIES + 1): local id -> world id
  readonly localCount: Uint8Array;           // ROOM_COUNT
  readonly topRow: Uint8Array;               // ROOM_COUNT x COLS
  readonly topBody: Uint8Array;
  readonly bound: Uint8Array;
  /** Per room: does `body` differ from the room's body as it stood at `baseSerial` (PF2: the
   *  comparison is done in the job, not on the crossing tick). */
  readonly changed: Uint8Array;
  baseSerial: number;
}

const RB = COLS * ROWS;
function newFillOut(): FillOut {
  return {
    key: -1, version: -1, used: 0,
    wbody: new Uint8Array(N), bodyKind: new Uint8Array(MAX_WORLD_BODIES + 1), bodyParam: new Int16Array(MAX_WORLD_BODIES + 1),
    bodyCount: 0, fx: new Float32Array(N), fy: new Float32Array(N),
    body: new Uint8Array(ROOM_COUNT * RB), local: new Uint8Array(ROOM_COUNT * (MAX_BODIES + 1)),
    localCount: new Uint8Array(ROOM_COUNT), topRow: new Uint8Array(ROOM_COUNT * COLS), topBody: new Uint8Array(ROOM_COUNT * COLS),
    bound: new Uint8Array(ROOM_COUNT * COLS), changed: new Uint8Array(ROOM_COUNT), baseSerial: -1,
  };
}

interface Model {
  readonly def: WorldDef;
  readonly placeholder: Uint8Array;          // per room
  readonly lagRoom: Int8Array;               // per room: its index in `lagRooms`, or -1
  readonly lagRooms: number[];
  readonly open: Uint8Array;
  readonly sill: Int16Array;
  /** Sills, pool sumps, standing groups: after a door changes. Aborts a job in progress. */
  rebuild(): void;
  /** Start a fill into `out` (PF2): the level's row `Lrow` for every room, `lagRows[k]` for
   *  lagging room k. `cmp` (optional) is each room's present body map, so the job also marks the
   *  rooms whose bodies change; `serial` names that state. */
  begin(out: FillOut, Lrow: number, lagRows: Int32Array, key: number, cmp: ((r: number) => Uint8Array) | null, serial: number): void;
  /** Advance the job by about `budget` units of work (one unit is about one tile visited);
   *  true when it is done (or none is running). */
  run(budget: number): boolean;
  /** The buffer being written, or null. */
  readonly job: FillOut | null;
  /** Units the job has done so far, and what the last whole fill took. */
  readonly jobUnits: number;
  readonly lastUnits: number;
  /** The key the job is writing (meaningful while `job` is not null). */
  readonly jobKey: number;
  abort(): void;
}

// The job's phases, in order (each is resumable: `pi` is its position)
const PH = {
  IDLE: 0, CAND: 1, CLEAR: 2, ROOTS: 3, AIR: 4, VENT_SEED: 5, VENTS: 6, POCKET_CLEAR: 7, POCKETS: 8, UNREACHED: 9,
  BODY_CLEAR: 10, BODIES: 11, FLOW_CLEAR: 12, FLOW_BFS: 13, FLOW_LAYERS: 14, FLOW_DIR: 15, PROJECT: 16, DONE: 17,
} as const;
/** An unlimited budget for `run` (PF2). */
const RUN_ALL = 0x3fffffff;
/** Work units a room's projection counts for. */
const PROJECT_UNITS = RB + COLS * 4;

function createModel(def: WorldDef, tiles: Uint8Array): Model {
  const highRow = Math.round(def.tide.high);
  const placeholder = new Uint8Array(ROOM_COUNT);
  for (let r = 0; r < ROOM_COUNT; r++) placeholder[r] = def.rooms[r] && !isPlaceholderRoom(def.rooms[r]) ? 0 : 1;

  // the lagging rooms (4.3 item 5)
  const lagRoom = new Int8Array(ROOM_COUNT).fill(-1);
  const lagRooms: number[] = [];
  for (let r = 0; r < ROOM_COUNT; r++) {
    const d = def.rooms[r];
    if (!d || placeholder[r] || d.tideLow === null) continue;
    const mine = def.links.filter((l) => l.a === d.id || l.b === d.id);
    if (mine.length && mine.every((l) => l.to - l.from + 1 <= LAG.MAX_LINK)) { lagRoom[r] = lagRooms.length; lagRooms.push(r); }
  }

  const open = new Uint8Array(N), sill = new Int16Array(N), keep = new Uint8Array(N), standTop = new Int16Array(N);
  const partner = new Int32Array(N);
  const kind = new Uint8Array(N), param = new Int16Array(N);
  const atm = new Uint8Array(N), reach = new Uint8Array(N), mark = new Uint8Array(N);
  const dist = new Int32Array(N);
  const queue = new Int32Array(N);
  const layer = new Int32Array(N + 1), surf = new Int32Array(N + 1);
  const colBottom = new Int16Array(WORLD_COLS);
  const tileRoom = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const tx = i % WORLD_COLS; tileRoom[i] = roomOfTile(tx, (i - tx) / WORLD_COLS); }
  const roomTx0 = new Int32Array(ROOM_COUNT), roomTy0 = new Int32Array(ROOM_COUNT);
  for (let r = 0; r < ROOM_COUNT; r++) {
    const d = def.rooms[r];
    roomTx0[r] = (d ? d.col : r % MAP_COLS) * COLS; roomTy0[r] = (d ? d.row : Math.floor(r / MAP_COLS)) * ROWS;
  }

  // static seed lists, built in rebuild()
  const virt: VirtualExit[] = [];
  const waterSeedTile: number[] = [], waterSeedValue: number[] = [];
  const topRowAir: number[] = [];            // open tiles of the real top-row rooms and the source edge
  const pockets: { tile: number; line: number }[] = [];

  const crestOf = (r: number): number => {
    const d = def.rooms[r];
    return d && d.tideLow !== null ? d.row * ROWS + d.tideLow - 1 : -1;
  };
  /** The placeholder's water line row (world) at this Lw; WORLD_ROWS = no water. */
  const virtualRow = (r: number, Lrow: number): number => {
    const c = crestOf(r);
    if (c < 0) return WORLD_ROWS;
    return Lrow <= c ? Lrow : c + 1;
  };

  function rebuild(): void {
    abort();
    // open tiles, standing groups
    for (let i = 0; i < N; i++) open[i] = solidToWater(tiles[i]) ? 0 : 1;
    standTop.fill(-1);
    for (let i = 0; i < N; i++) {
      if (tiles[i] !== TILE_ID.STANDING || standTop[i] >= 0) continue;
      let n = 0, top = WORLD_ROWS;
      queue[n++] = i; standTop[i] = 0;
      for (let h = 0; h < n; h++) {
        const k = queue[h], tx = k % WORLD_COLS, ty = (k - tx) / WORLD_COLS;
        if (ty < top) top = ty;
        const nb = [tx > 0 ? k - 1 : -1, tx < WORLD_COLS - 1 ? k + 1 : -1, ty > 0 ? k - WORLD_COLS : -1, ty < WORLD_ROWS - 1 ? k + WORLD_COLS : -1];
        for (const m of nb) if (m >= 0 && standTop[m] < 0 && tiles[m] === TILE_ID.STANDING) { standTop[m] = 0; queue[n++] = m; }
      }
      for (let h = 0; h < n; h++) standTop[queue[h]] = top;
    }

    // drains and pockets
    partner.fill(-1);
    pockets.length = 0;
    for (const d of def.rooms) {
      if (!d) continue;
      const ox = d.col * COLS, oy = d.row * ROWS;
      for (const p of d.props) {
        if (p.kind === 'drain') {
          const a = parsePoint(p.args.a), b = parsePoint(p.args.b);
          if (!a || !b) continue;
          const ia = (oy + a[1]) * WORLD_COLS + ox + a[0], ib = (oy + b[1]) * WORLD_COLS + ox + b[0];
          partner[ia] = ib; partner[ib] = ia;
        } else if (p.kind === 'pocket') {
          const line = Number(p.args.line);
          if (!Number.isFinite(line)) continue;
          pockets.push({ tile: (oy + p.y) * WORLD_COLS + ox + p.x, line: oy + line });
        }
      }
    }

    // seeds: placeholder exits, the source edge, the top row's air
    virt.length = 0; waterSeedTile.length = 0; waterSeedValue.length = 0; topRowAir.length = 0;
    const roomIndex = (id: string) => def.rooms.findIndex((r) => r && r.id === id);
    for (const l of def.links) {
      const a = roomIndex(l.a), b = roomIndex(l.b);
      if (a < 0 || b < 0 || placeholder[a] === placeholder[b]) continue;
      const ra = def.rooms[a];
      for (let k = l.from; k <= l.to; k++) {
        // the tile on each side of the edge, world coordinates
        let txa: number, tya: number, txb: number, tyb: number;
        if (l.side === 'E') { txa = ra.col * COLS + COLS - 1; tya = ra.row * ROWS + k; txb = txa + 1; tyb = tya; }
        else { txa = ra.col * COLS + k; tya = ra.row * ROWS + ROWS - 1; txb = txa; tyb = tya + 1; }
        if (!placeholder[a]) {
          const t = tya * WORLD_COLS + txa;
          if (open[t]) virt.push({ tile: t, room: b, dir: l.side === 'E' ? 1 : 2, across: tyb });
        } else {
          const t = tyb * WORLD_COLS + txb;
          if (open[t]) virt.push({ tile: t, room: a, dir: l.side === 'E' ? 3 : 0, across: tya });
        }
      }
    }
    for (const v of virt) {
      const c = crestOf(v.room);
      if (c < 0) continue;
      const row = (v.tile / WORLD_COLS) | 0;
      waterSeedTile.push(v.tile); waterSeedValue.push(Math.min(row, c));
    }
    const si = roomIndex(def.source.room);
    if (si >= 0 && !placeholder[si]) {
      const d = def.rooms[si], ox = d.col * COLS, oy = d.row * ROWS;
      const nSeed0 = waterSeedTile.length;   // only the source edge's own seeds decide the fallback
      for (let k = 0; k < (def.source.side === 'E' || def.source.side === 'W' ? ROWS : COLS); k++) {
        let tx = ox, ty = oy;
        if (def.source.side === 'E') { tx = ox + COLS - 1; ty = oy + k; }
        else if (def.source.side === 'W') { ty = oy + k; }
        else if (def.source.side === 'N') { tx = ox + k; }
        else { tx = ox + k; ty = oy + ROWS - 1; }
        const t = ty * WORLD_COLS + tx;
        if (open[t]) { waterSeedTile.push(t); waterSeedValue.push(ty); topRowAir.push(t); }
      }
      if (waterSeedTile.length === nSeed0 && d.tideLow !== null) {
        // a source room with no opening on its side: the river stands in its own low water
        for (let y = d.tideLow; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
          const t = (oy + y) * WORLD_COLS + ox + x;
          if (open[t]) { waterSeedTile.push(t); waterSeedValue.push(oy + y); }
        }
      }
    }
    for (let r = 0; r < MAP_COLS; r++) {
      if (placeholder[r]) continue;
      const d = def.rooms[r], ox = d.col * COLS;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const t = y * WORLD_COLS + ox + x;
        if (open[t] && tiles[t] !== TILE_ID.STANDING) topRowAir.push(t);
      }
    }

    // sills: bottleneck flood from the seeds, highest value first (bucket queue by row)
    sill.fill(-1);
    const buckets: number[][] = [];
    for (let v = 0; v <= WORLD_ROWS; v++) buckets.push([]);
    for (let s = 0; s < waterSeedTile.length; s++) {
      const t = waterSeedTile[s], v = waterSeedValue[s];
      if (v > sill[t]) { sill[t] = v; buckets[v].push(t); }
    }
    for (let v = WORLD_ROWS; v >= 0; v--) {
      const b = buckets[v];
      while (b.length) {
        const k = b.pop()!;
        if (sill[k] !== v) continue;
        const tx = k % WORLD_COLS, ty = (k - tx) / WORLD_COLS;
        for (let d = 0; d < 5; d++) {
          let m: number;
          if (d === 0) m = tx > 0 ? k - 1 : -1;
          else if (d === 1) m = tx < WORLD_COLS - 1 ? k + 1 : -1;
          else if (d === 2) m = ty > 0 ? k - WORLD_COLS : -1;
          else if (d === 3) m = ty < WORLD_ROWS - 1 ? k + WORLD_COLS : -1;
          else m = partner[k];
          if (m < 0 || !open[m]) continue;
          const my = (m / WORLD_COLS) | 0;
          const nv = v < my ? v : my;
          if (nv > sill[m]) { sill[m] = nv; buckets[nv].push(m); }
        }
      }
    }

    // pools and R5(a): a pool component is the 4-connected tiles of one sill value lying below it
    keep.fill(0);
    mark.fill(0);
    for (let i = 0; i < N; i++) {
      const s = sill[i];
      if (mark[i] || s < 0 || s < highRow || ((i / WORLD_COLS) | 0) <= s) continue;
      let n = 0, drowned = false;
      queue[n++] = i; mark[i] = 1;
      colBottom.fill(-1);
      for (let h = 0; h < n; h++) {
        const k = queue[h], tx = k % WORLD_COLS, ty = (k - tx) / WORLD_COLS;
        if (ty > colBottom[tx]) colBottom[tx] = ty;
        const d = def.rooms[roomOfTile(tx, ty)];
        if (d && d.biome === 'drowned') drowned = true;
        const nb0 = tx > 0 ? k - 1 : -1, nb1 = tx < WORLD_COLS - 1 ? k + 1 : -1;
        const nb2 = ty > 0 ? k - WORLD_COLS : -1, nb3 = ty < WORLD_ROWS - 1 ? k + WORLD_COLS : -1;
        for (let j = 0; j < 5; j++) {
          const m = j === 0 ? nb0 : j === 1 ? nb1 : j === 2 ? nb2 : j === 3 ? nb3 : partner[k];
          if (m < 0 || mark[m] || !open[m] || sill[m] !== s || ((m / WORLD_COLS) | 0) <= s) continue;
          mark[m] = 1; queue[n++] = m;
        }
      }
      // a sump: SUMP.WIDTH side-by-side columns each holding SUMP.DEPTH rows under the line
      let run = 0, best = 0;
      for (let x = 0; x < WORLD_COLS; x++) {
        run = colBottom[x] - s >= SUMP.DEPTH ? run + 1 : 0;
        if (run > best) best = run;
      }
      const kept = !drowned || best >= SUMP.WIDTH;
      if (kept) for (let h = 0; h < n; h++) keep[queue[h]] = 1;
    }
  }

  /* ---------- the fill as a resumable job (PF2) ----------
   * The same passes, in the same order, as round 1's one-call fill: candidates and their level;
   * atmospheric air; vents; pockets; bodies; currents; then the projection into each room. Every
   * pass keeps its position, so the job can stop after any tile and go on next tick; with an
   * unlimited budget it runs straight through. Results do not depend on where it stopped. */
  let out: FillOut | null = null;
  let ph: number = PH.IDLE;
  let pi = 0, qn = 0, qh = 0, nb = 0, bkd = 0, bpr = 0, inBody = false, maxD = 0, units = 0, lastUnits = 0;
  let Lrow = 0, serial = -1, pendingKey = -1;
  let cmpOf: ((r: number) => Uint8Array) | null = null;
  const lrRoom = new Int32Array(ROOM_COUNT);
  const worldToLocal = new Int16Array(MAX_WORLD_BODIES + 1);

  function abort(): void {
    if (out) out.key = -1;
    out = null; ph = PH.IDLE; cmpOf = null;
  }

  function begin(o: FillOut, lrow: number, lagRows: Int32Array, key: number, cmp: ((r: number) => Uint8Array) | null, ser: number): void {
    abort();
    out = o; o.key = -1;
    Lrow = lrow;
    for (let r = 0; r < ROOM_COUNT; r++) lrRoom[r] = lagRoom[r] >= 0 ? lagRows[lagRoom[r]] : lrow;
    cmpOf = cmp; serial = ser;
    ph = PH.CAND; pi = 0; units = 0;
    o.bodyCount = 0;
    pendingKey = key;
  }

  const wetCand = (t: number) => kind[t] === KIND.CONNECTED || kind[t] === KIND.POOL;

  /** Atmospheric air from tile t (step 2's rootAir). */
  const rootAir = (t: number): void => {
    if (!atm[t] && open[t] && kind[t] === KIND.DRY) { atm[t] = 1; queue[qn++] = t; }
  };

  /** The job is written: it becomes a cached fill. */
  function finish(spent: number): void {
    units += spent;
    lastUnits = units;
    out = null; ph = PH.IDLE; cmpOf = null;
  }

  function run(budget: number): boolean {
    const o = out;
    if (!o) return true;
    // a small integer, so the job's arithmetic stays in V8's small-integer range (an unlimited
    // budget is 2^30 units, far more than a fill)
    const B = budget >= RUN_ALL ? RUN_ALL : Math.max(1, Math.floor(budget));
    let left = B;
    work: while (left > 0) {
      switch (ph) {
        case PH.CAND: {
          // 1. candidates and their level
          const end = Math.min(N, pi + left);
          for (let i = pi; i < end; i++) {
            kind[i] = KIND.DRY; param[i] = 0;
            if (!open[i]) continue;
            const ty = i >> COL_SHIFT;
            const r = tileRoom[i];
            const lr = lrRoom[r];
            const s = sill[i];
            if (s >= 0 && s >= lr) { kind[i] = KIND.CONNECTED; param[i] = lagRoom[r] >= 0 ? r : NO_LAG; }
            else if (s >= 0 && s >= highRow && ty > s) {
              if (keep[i]) { kind[i] = KIND.POOL; param[i] = s; }
              else if (ty >= lr) { kind[i] = KIND.CONNECTED; param[i] = lagRoom[r] >= 0 ? r : NO_LAG; }
            }
            if (kind[i] === KIND.DRY && standTop[i] >= 0) { kind[i] = KIND.STANDING; param[i] = standTop[i]; }
          }
          left -= end - pi; pi = end;
          if (pi >= N) { ph = PH.CLEAR; pi = 0; }
          break;
        }
        case PH.CLEAR: {
          const end = Math.min(N, pi + (left < N ? left : N) * 4);
          atm.fill(0, pi, end); reach.fill(0, pi, end);
          left -= ((end - pi) >> 2) + 1; pi = end;
          if (pi >= N) { ph = PH.ROOTS; pi = 0; qn = 0; }
          break;
        }
        case PH.ROOTS: {
          // 2. atmospheric air: its roots
          const end = Math.min(topRowAir.length, pi + left);
          for (let k = pi; k < end; k++) rootAir(topRowAir[k]);
          left -= end - pi + 1; pi = end;
          if (pi >= topRowAir.length) {
            for (let k = 0; k < virt.length; k++) {
              const v = virt[k];
              const vr = virtualRow(v.room, Lrow);
              if (v.dir === 0) { if (vr > def.rooms[v.room].row * ROWS) rootAir(v.tile); }
              else if (v.dir !== 2 && v.across < vr) rootAir(v.tile);
            }
            ph = PH.AIR; qh = 0;
          }
          break;
        }
        case PH.AIR: {
          // ... through dry open tiles, any direction
          let h = qh;
          for (; h < qn && left > 0; h++, left -= 2) {
            const k = queue[h], tx = k & COL_MASK, ty = k >> COL_SHIFT;
            if (tx > 0) rootAir(k - 1);
            if (tx < WORLD_COLS - 1) rootAir(k + 1);
            if (ty > 0) rootAir(k - WORLD_COLS);
            if (ty < WORLD_ROWS - 1) rootAir(k + WORLD_COLS);
          }
          qh = h;
          if (qh >= qn) { ph = PH.VENT_SEED; pi = 0; qn = 0; }
          break;
        }
        case PH.VENT_SEED: {
          // 3. vents: from that air, down or sideways into candidates
          const end = Math.min(N, pi + left);
          for (let i = pi; i < end; i++) if (atm[i]) { reach[i] = 1; queue[qn++] = i; }
          left -= end - pi; pi = end;
          if (pi >= N) {
            for (let k = 0; k < virt.length; k++) {
              const v = virt[k];
              const vr = virtualRow(v.room, Lrow);
              // air escapes up into a placeholder that has air, or sideways into its dry rows
              const seed = (v.dir === 0 && vr > def.rooms[v.room].row * ROWS) || ((v.dir === 1 || v.dir === 3) && v.across < vr);
              if (seed && !reach[v.tile]) { reach[v.tile] = 1; queue[qn++] = v.tile; }
            }
            ph = PH.VENTS; qh = 0;
          }
          break;
        }
        case PH.VENTS: {
          let h = qh;
          for (; h < qn && left > 0; h++, left -= 2) {
            const k = queue[h], tx = k & COL_MASK, ty = k >> COL_SHIFT;
            if (tx > 0 && !reach[k - 1] && wetCand(k - 1)) { reach[k - 1] = 1; queue[qn++] = k - 1; }
            if (tx < WORLD_COLS - 1 && !reach[k + 1] && wetCand(k + 1)) { reach[k + 1] = 1; queue[qn++] = k + 1; }
            if (ty < WORLD_ROWS - 1 && !reach[k + WORLD_COLS] && wetCand(k + WORLD_COLS)) { reach[k + WORLD_COLS] = 1; queue[qn++] = k + WORLD_COLS; }
          }
          qh = h;
          if (qh >= qn) { ph = PH.POCKET_CLEAR; pi = 0; }
          break;
        }
        case PH.POCKET_CLEAR: {
          const end = Math.min(N, pi + (left < N ? left : N) * 8);
          mark.fill(0, pi, end);
          left -= ((end - pi) >> 3) + 1; pi = end;
          if (pi >= N) { ph = PH.POCKETS; pi = 0; }
          break;
        }
        case PH.POCKETS: {
          // 4. pockets: pinned ones keep water below their line; the rest are dry (one a step)
          if (pi < pockets.length) {
            const p = pockets[pi++];
            if (!wetCand(p.tile) || reach[p.tile]) { left -= 1; break; }
            let m = 0;
            queue[m++] = p.tile; mark[p.tile] = 1;
            for (let h = 0; h < m; h++) {
              const k = queue[h], tx = k & COL_MASK, ty = k >> COL_SHIFT;
              for (let d = 0; d < 4; d++) {
                const j = d === 0 ? (tx > 0 ? k - 1 : -1) : d === 1 ? (tx < WORLD_COLS - 1 ? k + 1 : -1)
                  : d === 2 ? (ty > 0 ? k - WORLD_COLS : -1) : (ty < WORLD_ROWS - 1 ? k + WORLD_COLS : -1);
                if (j >= 0 && !mark[j] && !reach[j] && wetCand(j)) { mark[j] = 1; queue[m++] = j; }
              }
            }
            for (let h = 0; h < m; h++) {
              const k = queue[h];
              if ((k >> COL_SHIFT) >= p.line) { kind[k] = KIND.POCKET; param[k] = p.line; reach[k] = 1; }
            }
            left -= 2 * m + 1;
          } else { ph = PH.UNREACHED; pi = 0; }
          break;
        }
        case PH.UNREACHED: {
          const end = Math.min(N, pi + left);
          for (let i = pi; i < end; i++) if (wetCand(i) && !reach[i]) { kind[i] = KIND.DRY; param[i] = 0; }
          left -= end - pi; pi = end;
          if (pi >= N) { ph = PH.BODY_CLEAR; pi = 0; }
          break;
        }
        case PH.BODY_CLEAR: {
          const end = Math.min(N, pi + (left < N ? left : N) * 8);
          o.wbody.fill(0, pi, end);
          left -= ((end - pi) >> 3) + 1; pi = end;
          if (pi >= N) { ph = PH.BODIES; pi = 0; nb = 0; inBody = false; }
          break;
        }
        case PH.BODIES: {
          // 5. bodies: 4-connected wet tiles of one kind and level
          const wbody = o.wbody;
          if (inBody) {
            let h = qh;
            for (; h < qn && left > 0; h++, left -= 3) {
              const k = queue[h], tx = k & COL_MASK, ty = k >> COL_SHIFT;
              for (let j = 0; j < 5; j++) {
                const t = j === 0 ? (tx > 0 ? k - 1 : -1) : j === 1 ? (tx < WORLD_COLS - 1 ? k + 1 : -1)
                  : j === 2 ? (ty > 0 ? k - WORLD_COLS : -1) : j === 3 ? (ty < WORLD_ROWS - 1 ? k + WORLD_COLS : -1) : partner[k];
                if (t >= 0 && !wbody[t] && kind[t] === bkd && param[t] === bpr) { wbody[t] = nb; queue[qn++] = t; }
              }
            }
            qh = h;
            if (qh >= qn) { inBody = false; pi++; }
            break;
          }
          let i = pi;
          for (; i < N && left > 0; i++, left--) {
            if (kind[i] === KIND.DRY || wbody[i]) continue;
            if (nb < MAX_WORLD_BODIES) nb++;
            bkd = kind[i]; bpr = param[i];
            o.bodyKind[nb] = bkd; o.bodyParam[nb] = bpr;
            qn = 0; qh = 0;
            queue[qn++] = i; wbody[i] = nb;
            inBody = true;
            break;
          }
          pi = i;
          if (!inBody && pi >= N) { o.bodyCount = nb; ph = PH.FLOW_CLEAR; pi = 0; }
          break;
        }
        case PH.FLOW_CLEAR: {
          // 6. currents: distance from the source over connected water
          const end = Math.min(N, pi + (left < N ? left : N) * 4);
          dist.fill(-1, pi, end); o.fx.fill(0, pi, end); o.fy.fill(0, pi, end);
          left -= ((end - pi) >> 2) + 1; pi = end;
          if (pi >= N) {
            qn = 0;
            for (let s = 0; s < waterSeedTile.length; s++) {
              const t = waterSeedTile[s];
              if (kind[t] === KIND.CONNECTED && dist[t] < 0) { dist[t] = 0; queue[qn++] = t; }
            }
            maxD = 0; qh = 0;
            ph = PH.FLOW_BFS;
          }
          break;
        }
        case PH.FLOW_BFS: {
          let h = qh;
          for (; h < qn && left > 0; h++, left -= 2) {
            const k = queue[h], tx = k & COL_MASK, ty = k >> COL_SHIFT, d = dist[k] + 1;
            for (let j = 0; j < 4; j++) {
              const t = j === 0 ? (tx > 0 ? k - 1 : -1) : j === 1 ? (tx < WORLD_COLS - 1 ? k + 1 : -1)
                : j === 2 ? (ty > 0 ? k - WORLD_COLS : -1) : (ty < WORLD_ROWS - 1 ? k + WORLD_COLS : -1);
              if (t >= 0 && dist[t] < 0 && kind[t] === KIND.CONNECTED) { dist[t] = d; if (d > maxD) maxD = d; queue[qn++] = t; }
            }
          }
          qh = h;
          if (qh >= qn) {
            for (let d = 0; d <= maxD + 1; d++) { layer[d] = 0; surf[d] = 0; }
            ph = PH.FLOW_LAYERS; pi = 0; left -= (maxD >> 3) + 1;
          }
          break;
        }
        case PH.FLOW_LAYERS: {
          const end = Math.min(qn, pi + left);
          for (let h = pi; h < end; h++) {
            const k = queue[h], ty = k >> COL_SHIFT, d = dist[k];
            layer[d]++;
            if (ty === 0 || (open[k - WORLD_COLS] && kind[k - WORLD_COLS] === KIND.DRY)) surf[d]++;
          }
          left -= end - pi + 1; pi = end;
          if (pi >= qn) {
            for (let d = maxD - 1; d >= 0; d--) surf[d] += surf[d + 1];   // surface at this distance or farther
            left -= (maxD >> 3) + 1;
            ph = PH.FLOW_DIR; pi = 0;
          }
          break;
        }
        case PH.FLOW_DIR: {
          const fx = o.fx, fy = o.fy;
          const end = Math.min(qn, pi + Math.ceil(left / 2));
          for (let h = pi; h < end; h++) {
            const k = queue[h], tx = k & COL_MASK, ty = k >> COL_SHIFT, d = dist[k];
            if (d === 0) continue;
            let dx = 0, dy = 0;
            if (tx > 0 && dist[k - 1] === d - 1) dx -= 1;
            if (tx < WORLD_COLS - 1 && dist[k + 1] === d - 1) dx += 1;
            if (ty > 0 && dist[k - WORLD_COLS] === d - 1) dy -= 1;
            if (ty < WORLD_ROWS - 1 && dist[k + WORLD_COLS] === d - 1) dy += 1;
            // Math.hypot of two of -1, 0, 1 is exactly this square root (PF6: no hypot)
            const len = Math.sqrt(dx * dx + dy * dy);
            if (len === 0) continue;
            const f = Math.min(FLOW.MAX_FACTOR, surf[d] / Math.max(1, layer[d])) * FLOW.K;
            fx[k] = (dx / len) * f; fy[k] = (dy / len) * f;
          }
          left -= 2 * (end - pi) + 1; pi = end;
          if (pi >= qn) { ph = PH.PROJECT; pi = 0; }
          break;
        }
        case PH.PROJECT: {
          // the projection of one room: local bodies, `body`, column tops
          const r = pi, wb = o.wbody;
          const tx0 = roomTx0[r], ty0 = roomTy0[r];
          const bo = r * RB, lo = r * (MAX_BODIES + 1), co = r * COLS;
          worldToLocal.fill(-1);
          let count = 0;
          for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
            const w = wb[(ty0 + y) * WORLD_COLS + tx0 + x];
            let l = 0;
            if (w) {
              if (worldToLocal[w] < 0) {
                if (count < MAX_BODIES) { count++; o.local[lo + count] = w; worldToLocal[w] = count; }
                else worldToLocal[w] = MAX_BODIES;   // more than 8 bodies in a room: the rest share the last id
              }
              l = worldToLocal[w];
            }
            o.body[bo + y * COLS + x] = l;
          }
          o.localCount[r] = count;
          for (let x = 0; x < COLS; x++) {
            o.topRow[co + x] = 255; o.topBody[co + x] = 0; o.bound[co + x] = 1;
            for (let y = 0; y < ROWS; y++) {
              const l = o.body[bo + y * COLS + x];
              if (!l) continue;
              o.topRow[co + x] = y; o.topBody[co + x] = l;
              const above = (ty0 + y - 1) * WORLD_COLS + tx0 + x;
              if (ty0 + y - 1 < 0) o.bound[co + x] = 1;
              else if (wb[above]) o.bound[co + x] = 1;
              else o.bound[co + x] = open[above] ? 0 : 1;
              break;
            }
          }
          let ch = 1;
          if (cmpOf) {
            const cur = cmpOf(r);
            ch = 0;
            for (let i = 0; i < RB; i++) if (o.body[bo + i] !== cur[i]) { ch = 1; break; }
          }
          o.changed[r] = ch;
          left -= PROJECT_UNITS;
          pi++;
          if (pi >= ROOM_COUNT) {
            o.baseSerial = cmpOf ? serial : -1;
            o.key = pendingKey;
            ph = PH.DONE;
          }
          break;
        }
        default:
          break work;
      }
    }
    if (ph === PH.DONE) { finish(B - left); return true; }
    units += B - left;
    return false;
  }

  const model: Model = {
    def, placeholder, lagRoom, lagRooms, open, sill,
    rebuild, begin, run, abort,
    get job() { return out; },
    get jobUnits() { return units; },
    get lastUnits() { return lastUnits; },
    get jobKey() { return pendingKey; },
  };
  rebuild();
  return model;
}

/* ---------- the pure fill, for the validator (rules E1, E2) ---------- */

const pureCache = new WeakMap<WorldDef, { key: string; model: Model; tiles: Uint8Array; out: FillOut }>();
const pureLags = new Int32Array(ROOM_COUNT);

/** Pure fill of the world at one level, for the validator (rules E1, E2): one body id per world
 *  tile (0 dry), WORLD_COLS x WORLD_ROWS. `level` is Lw in world px. No lag: every room stands at
 *  `level` (the lagging room has closed on it at low and high slack). */
export function fillWorld(def: WorldDef, level: number, doors: Readonly<Record<string, boolean>>): Uint8Array {
  const key = Object.keys(doors).sort().map((k) => `${k}=${doors[k] ? 1 : 0}`).join(',');
  let c = pureCache.get(def);
  if (!c || c.key !== key) {
    const tiles = new Uint8Array(N);
    for (const d of def.rooms) {
      if (!d) continue;
      const ox = d.col * COLS, oy = d.row * ROWS;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) tiles[(oy + y) * WORLD_COLS + ox + x] = d.tiles[y * COLS + x];
      for (const p of d.props) {
        if (p.kind !== 'door' || !p.args.id || !doors[p.args.id]) continue;
        for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) {
          const t = (oy + y) * WORLD_COLS + ox + x;
          if (tiles[t] === TILE_ID.DOOR) tiles[t] = TILE_ID.AIR;
        }
      }
    }
    c = { key, tiles, model: createModel(def, tiles), out: newFillOut() };
    pureCache.set(def, c);
  }
  const row = Math.floor(level / TILE);
  pureLags.fill(row);
  c.model.begin(c.out, row, pureLags, 0, null, -1);
  c.model.run(Infinity);
  return c.out.wbody.slice();
}

/* ---------- the live water ---------- */

interface RoomState {
  readonly rw: RoomWater & { version: number };
  readonly ox: number; readonly oy: number;  // world px
  readonly local: Uint8Array;                // local body id -> world body id
  localCount: number;
  readonly topRow: Uint8Array;               // COLS: first wet tile row, 255 none
  readonly topBody: Uint8Array;              // COLS: its local body
  readonly bound: Uint8Array;                // COLS: 0 open dry air above the run, 1 closed (solid, or wet from above)
  readonly mark: Float32Array;               // W: the wet band's top (px, room), NaN none, -Infinity above the frame
}

/** What the sim and tools may read beyond the contract (core/sim.ts uses only `Water`). */
export interface WorldWater extends Water, WaterWithFx {
  /** Level of a room's lagging water (world px), or Lw. */
  roomLevel(room: number): number;
  /** Debug: the world tile map of bodies (0 dry) after the last fill. */
  readonly worldBodies: Uint8Array;
  /** PF2 (E2's request for the death skip): the levels, the lag over `ticks` x DT and the fill
   *  for the present clock, with no lines, springs, S, packing or spills. The next `step()` brings
   *  every room's lines up to date. `step(-1)` (no visible room) is the per-tick form. */
  stepCoarse(ticks: number): void;
  /** Debug and tools (PF2): the fill cache, and the work done ahead of the crossings. */
  readonly fillStats: { hits: number; misses: number; jobs: number; syncUnits: number; aheadUnits: number; lastJob: number; lastKey: number };
}

/** PF2: fills kept ready (the present one, the ones just left, the ones ahead). */
const FILL_SLOTS = 6;
/** PF2: work units (about one tile visited) a tick may spend on the fill ahead at the least, and
 *  the ticks before a predicted crossing the job aims to be done by. */
const AHEAD_UNITS = 4000, AHEAD_MARGIN = 3, AHEAD_CLOSE = 10;
/** Keys pack the level's row and each lagging room's row, 8 bits each (rows are under 255). */
const KEY_FIELDS = 6;

export function createWater(world: WorldGrid, clock: Clock, light: LightField): WorldWater {
  const def = world.def;
  const model = createModel(def, world.tiles);
  let modelVersion = world.version;
  const fxLog: WaterFx = createWaterFx();
  const surface = createSurface(), marks = createMarks();
  const surfH = surface.h;
  const tmpS = new Float32Array(SURF_COLS);
  const bodyLevel = new Float64Array(MAX_WORLD_BODIES + 1);   // world px, per world body, this tick
  const levelPx = new Float64Array(ROOM_COUNT);               // per room: Lw, or the lagging level
  const nLag = model.lagRooms.length;
  const predict = nLag + 1 <= KEY_FIELDS;                     // more lagging rooms than a key holds: fill on the crossing

  // lag state
  const lagLevel = new Float64Array(nLag);
  const lagPrev = new Float64Array(nLag);
  const lagLocked = new Uint8Array(nLag);
  const roomIndex = (id: string) => def.rooms.findIndex((d) => d && d.id === id);
  // each lagging room's links, flat (PF6: no iterators or lookups per tick): a, b, side E, floor px,
  // the other room's index; the spill's edge and width
  const lagLinkStart = new Int32Array(nLag + 1);
  const linkA: number[] = [], linkB: number[] = [], linkE: number[] = [], linkFloor: number[] = [], linkOther: number[] = [];
  const linkEdge: number[] = [], linkCx: number[] = [], linkW: number[] = [];
  for (let k = 0; k < nLag; k++) {
    lagLinkStart[k] = linkA.length;
    const r = model.lagRooms[k], d = def.rooms[r];
    for (const l of def.links) {
      if (l.a !== d.id && l.b !== d.id) continue;
      const a = roomIndex(l.a), b = roomIndex(l.b);
      linkA.push(a); linkB.push(b); linkE.push(l.side === 'E' ? 1 : 0);
      linkFloor.push((d.row * ROWS + l.to + 1) * TILE);
      linkOther.push(roomIndex(l.a === d.id ? l.b : l.a));
      linkEdge.push(b >= 0 ? (l.side === 'E' ? def.rooms[b].col * COLS * TILE : def.rooms[b].row * ROWS * TILE) : 0);
      linkCx.push(a >= 0 ? (def.rooms[a].col * COLS + (l.from + l.to + 1) / 2) * TILE : 0);
      linkW.push((l.to - l.from + 1) * TILE);
    }
  }
  lagLinkStart[nLag] = linkA.length;

  // beats waiting for the visible room's surge delay (WORLD.md 2.1: the `lag` header)
  const pendingBeat = new Float64Array(8).fill(-1);
  let pendingNext = 0;

  const rooms: RoomState[] = [];
  for (let r = 0; r < ROOM_COUNT; r++) {
    const d = def.rooms[r];
    const cols = new Uint8Array(W * 4);
    for (let x = 0; x < W; x++) cols[x * 4] = 255;
    const rw = {
      room: r,
      body: new Uint8Array(COLS * ROWS),
      level: new Float32Array(MAX_BODIES).fill(-1),
      lineY: new Int16Array(W).fill(LINE_NONE),
      S: new Float32Array(SURF_COLS),
      lift: new Uint8Array(W),
      ring: new Uint8Array(W),
      wet: new Uint8Array(W),
      cols,
      version: 0,
    };
    rooms.push({
      rw, ox: (d ? d.col : r % MAP_COLS) * W, oy: (d ? d.row : Math.floor(r / MAP_COLS)) * H,
      local: new Uint8Array(MAX_BODIES + 1), localCount: 0,
      topRow: new Uint8Array(COLS).fill(255), topBody: new Uint8Array(COLS), bound: new Uint8Array(COLS),
      mark: new Float32Array(W).fill(NaN),
    });
  }
  const bodyOf = (r: number): Uint8Array => rooms[r].rw.body;

  let visible = -1;
  let force = true;
  let linesStale = false;

  const Lw = () => clock.tide.level;

  /* ---------- the fill cache (PF2) ---------- */
  const slots: FillOut[] = [];
  for (let i = 0; i < FILL_SLOTS; i++) slots.push(newFillOut());
  let cur: FillOut = slots[0];
  let curKey = -2;
  let stamp = 0, serial = 0;
  const stats = { hits: 0, misses: 0, jobs: 0, syncUnits: 0, aheadUnits: 0, lastJob: -1, lastKey: -1 };
  const rowsTmp = new Int32Array(Math.max(1, nLag));
  const candLag = new Int32Array(Math.max(1, nLag));
  const candEta = new Float64Array(4), candKey = new Float64Array(4);
  const candStay = new Uint8Array(Math.max(1, nLag));

  const packKey = (lrow: number, lags: Int32Array): number => {
    let k = lrow + 1;
    for (let i = 0; i < nLag; i++) k = k * 256 + (lags[i] + 1);
    return k;
  };
  /** Unpack a key's rows into rowsTmp; the level's row is returned. */
  const unpackKey = (key: number): number => {
    let k = key;
    for (let i = nLag - 1; i >= 0; i--) { rowsTmp[i] = (k % 256) - 1; k = Math.floor(k / 256); }
    return k - 1;
  };
  const find = (key: number): FillOut | null => {
    for (let i = 0; i < FILL_SLOTS; i++) {
      const s = slots[i];
      if (s.key === key && s.version === world.version) return s;
    }
    return null;
  };
  /** A slot to write: an empty one, else the one used least recently (never the present fill). */
  const freeSlot = (): FillOut => {
    let best: FillOut | null = null;
    for (let i = 0; i < FILL_SLOTS; i++) {
      const s = slots[i];
      if (s === cur || s === model.job) continue;
      if (s.key < 0 || s.version !== world.version) return s;
      if (!best || s.used < best.used) best = s;
    }
    return best ?? slots[slots[0] === cur ? 1 : 0];
  };
  const startJob = (key: number, out: FillOut): void => {
    const lrow = unpackKey(key);
    out.version = world.version;
    out.used = ++stamp;
    model.begin(out, lrow, rowsTmp, key, bodyOf, serial);
    stats.jobs++; stats.lastJob = key;
  };

  /** Make `f` the present fill: swap the world maps, copy each room's projection. */
  function apply(f: FillOut): void {
    const known = f.baseSerial === serial;
    for (let r = 0; r < ROOM_COUNT; r++) {
      const st = rooms[r], rw = st.rw, bo = r * RB;
      let ch = 1;
      if (known) ch = f.changed[r];
      else {
        ch = 0;
        for (let i = 0; i < RB; i++) if (f.body[bo + i] !== rw.body[i]) { ch = 1; break; }
      }
      if (ch) { for (let i = 0; i < RB; i++) rw.body[i] = f.body[bo + i]; rw.version++; }
      const lo = r * (MAX_BODIES + 1), co = r * COLS;
      for (let i = 0; i <= MAX_BODIES; i++) st.local[i] = f.local[lo + i];
      st.localCount = f.localCount[r];
      for (let x = 0; x < COLS; x++) { st.topRow[x] = f.topRow[co + x]; st.topBody[x] = f.topBody[co + x]; st.bound[x] = f.bound[co + x]; }
    }
    serial++;
    cur = f;
    qStamp++;                                      // surfaceY's column walks are of the old fill
    f.used = ++stamp;
  }

  /** The fill for `key`, now: cached, finished from the job ahead, or made on this tick. */
  function fillFor(key: number): void {
    let f = find(key);
    if (f) stats.hits++;
    else {
      stats.misses++;
      const job = model.job;
      if (job && model.jobKey === key) {
        const u0 = model.jobUnits;
        model.run(Infinity);
        stats.syncUnits += model.lastUnits - u0;
        f = job;
      } else {
        model.abort();
        f = freeSlot();
        startJob(key, f);
        model.run(Infinity);
        stats.syncUnits += model.lastUnits;
      }
    }
    apply(f);
    curKey = key; stats.lastKey = key;
  }

  /** The rows now, as a key. */
  const keyNow = (): number => {
    const L = Lw();
    for (let k = 0; k < nLag; k++) candLag[k] = Math.floor(lagLevel[k] / TILE);
    return packKey(Math.floor(L / TILE), candLag);
  };

  /** PF2: after the tick's fill, the next fills the clock will want are made ahead, a slice a
   *  tick. The level's next row is known from the tide's phase; a lagging room's from its last
   *  move (or with the level while it is locked to it). The nearest missing candidate is the
   *  job; its slice grows as its crossing nears. */
  function ahead(ticks: number): void {
    if (!predict) return;
    const t = clock.tide;
    if (t.pinned) return;
    {
      const L = Lw(), lrow = Math.floor(L / TILE);
      const sL = t.rate > 0 ? -1 : t.rate < 0 ? 1 : t.phase === PHASE.HIGH_SLACK ? 1 : -1;   // rate is the rise: the level (px) falls as it rises
      const vL = Math.abs(t.rate) * DT;
      const etaL = vL > 0 ? (sL > 0 ? (lrow + 1) * TILE - L : L - lrow * TILE) / vL : 1e9;
      // the lagging room that moves next, alone
      // (a room standing still moves toward the level next, some time)
      let kNext = -1, etaK = 1e9, sK = 0, kStill = false;
      for (let k = 0; k < nLag; k++) {
        if (lagLocked[k]) continue;
        const lv = lagLevel[k], v = lv - lagPrev[k];
        const s = v > 0 ? 1 : v < 0 ? -1 : L > lv ? 1 : L < lv ? -1 : 0;
        if (s === 0) continue;
        const r = Math.floor(lv / TILE);
        const eta = v !== 0 ? (s > 0 ? (r + 1) * TILE - lv : lv - r * TILE) / Math.abs(v) : 1e8;
        if (eta < etaK) { etaK = eta; kNext = k; sK = s; kStill = v === 0; }
      }
      // a locked room unlocks on the crossing when, just past the edge, no side link has water
      // over its floor (updateLag's rule); it then keeps its row for that tick
      const edge = sL > 0 ? (lrow + 1) * TILE : lrow * TILE;
      for (let k = 0; k < nLag; k++) {
        candStay[k] = 0;
        if (!lagLocked[k]) continue;
        let over = false;
        for (let j = lagLinkStart[k]; j < lagLinkStart[k + 1]; j++) {
          if (!linkE[j]) continue;
          const o = linkOther[j];
          if (o >= 0 && model.lagRoom[o] >= 0) { if (lagLevel[model.lagRoom[o]] < linkFloor[j]) over = true; }
          else if (sL > 0 ? edge < linkFloor[j] : edge <= linkFloor[j]) over = true;
        }
        if (!over) candStay[k] = 1;
      }
      // the candidates, as a sequence: the nearer crossing, then both (the one after it). 0 the
      // level moves (a locked room with it, unless it unlocks); 1 unused;
      // 2 the next lagging room moves alone; 3 both. When the two crossings are close the farther
      // one alone is made as well, in case they come the other way round (a lagging room's speed
      // is a guess from its last tick, so 'close' is within half the nearer time).
      const levelFirst = etaL <= etaK, close = Math.abs(etaL - etaK) < Math.max(AHEAD_CLOSE, 0.5 * Math.min(etaL, etaK));
      candEta[0] = levelFirst || close ? etaL : -1;
      candEta[1] = -1;                           // (kept for the numbering: the unlock is in candidate 0)
      candEta[2] = kNext >= 0 && (!levelFirst || close || kStill) ? Math.min(etaK, etaL + 1) : -1;
      candEta[3] = kNext >= 0 ? Math.max(etaL, etaK) + 0.5 : -1;
      for (let c = 0; c < 4; c++) {
        if (candEta[c] < 0) { candKey[c] = -1; continue; }
        const useL = c !== 2, follow = c === 0 || c === 3, useK = c >= 2;
        for (let k = 0; k < nLag; k++) {
          const r = Math.floor(lagLevel[k] / TILE);
          candLag[k] = lagLocked[k] && follow && !candStay[k] ? r + sL : k === kNext && useK ? r + sK : r;
        }
        candKey[c] = packKey(useL ? lrow + sL : lrow, candLag);
      }
      // the ones already made drop out; a job still wanted goes on, any other is dropped
      for (let c = 0; c < 4; c++) if (candKey[c] >= 0 && (candKey[c] === curKey || find(candKey[c]))) candKey[c] = -1;
      if (model.job) {
        let keepIt = false;
        for (let c = 0; c < 4; c++) if (candKey[c] >= 0 && candKey[c] === model.jobKey) keepIt = true;
        if (!keepIt) model.abort();
      }
      if (!model.job) {
        let c = -1;
        for (let i = 0; i < 4; i++) if (candKey[i] >= 0 && (c < 0 || candEta[i] < candEta[c])) c = i;
        if (c < 0) return;
        startJob(candKey[c], freeSlot());
      }
      // the slice: everything still missing, by the nearest crossing it serves (at least AHEAD_UNITS)
      let others = 0, minEta = 1e9;
      for (let c = 0; c < 4; c++) {
        if (candKey[c] < 0) continue;
        if (candEta[c] < minEta) minEta = candEta[c];
        if (candKey[c] !== model.jobKey) others++;
      }
      const per = model.lastUnits || 400000;
      const left = Math.max(0, per - model.jobUnits) + others * per;
      const budget = Math.max(AHEAD_UNITS, Math.ceil(left / Math.max(1, Math.floor(minEta) - AHEAD_MARGIN))) * ticks;
      const u0 = model.jobUnits;
      const done = model.run(budget);
      stats.aheadUnits += (done ? model.lastUnits : model.jobUnits) - u0;
    }
  }

  function bodyLevelOf(id: number): number {
    const k = cur.bodyKind[id], p = cur.bodyParam[id];
    if (k === KIND.CONNECTED) return p === NO_LAG ? Lw() : levelPx[p];
    if (k === KIND.POOL) return (p + 1) * TILE;
    return p * TILE;                           // pocket line, standing top
  }

  function updateLag(dt: number): void {
    const L = Lw();
    for (let k = 0; k < nLag; k++) {
      const r = model.lagRooms[k];
      const d = def.rooms[r];
      if (force) { lagLevel[k] = L; lagLocked[k] = 1; }
      let lv = lagLevel[k];
      lagPrev[k] = lv;
      // side links: both sides over the link's floor lock the room to its neighbour
      let bothOver = false, anyOver = false;
      for (let j = lagLinkStart[k]; j < lagLinkStart[k + 1]; j++) {
        if (!linkE[j]) continue;
        const floorPx = linkFloor[j];
        const other = linkOther[j];
        const otherL = other >= 0 && model.lagRoom[other] >= 0 ? lagLevel[model.lagRoom[other]] : L;
        if (otherL < floorPx) { anyOver = true; if (lv < floorPx) bothOver = true; }
      }
      if (lagLocked[k] && !anyOver) lagLocked[k] = 0;
      if (lagLocked[k]) lv = L;
      else if (bothOver) {
        const step = LAG.CLOSE_PX_S * dt;
        lv = Math.abs(L - lv) <= step ? L : lv + Math.sign(L - lv) * step;
        if (lv === L) lagLocked[k] = 1;
      } else {
        const half = d.lag > 0 ? d.lag : LAG.DEFAULT_HALF_LIFE;
        lv += (L - lv) * (1 - Math.pow(2, -dt / half));
      }
      lagLevel[k] = lv;
      levelPx[r] = lv;
    }
  }

  function addSpill(wx: number, y0: number, y1: number, width: number): void {
    const o = fxLog.spillCount * 4;
    fxLog.spills[o] = wx; fxLog.spills[o + 1] = y0; fxLog.spills[o + 2] = y1; fxLog.spills[o + 3] = width;
    fxLog.spillCount++;
  }

  /** Where the sheet over an east link's floor falls: from the shared edge (world px) walk into
   *  the room on side `dir` (+1 east, -1 west) along the floor's tile row to the first open tile;
   *  the middle column of a 3 px sheet that stands flush against that lip. NaN: the floor runs on
   *  across the whole room (no sheet). */
  function spillX(edge: number, floorPx: number, dir: number): number {
    const ty = Math.floor(floorPx / TILE);
    if (ty < 0 || ty >= WORLD_ROWS) return NaN;
    const tx0 = Math.floor(edge / TILE) + (dir > 0 ? 0 : -1);
    for (let k = 0; k < COLS; k++) {
      const tx = tx0 + dir * k;
      if (tx < 0 || tx >= WORLD_COLS) return NaN;
      if (model.open[ty * WORLD_COLS + tx]) return dir > 0 ? tx * TILE + 1 : (tx + 1) * TILE - 2;
    }
    return NaN;
  }

  /** Falling sheets at a lagging room's links (4.3 item 9). */
  function findSpills(): void {
    fxLog.spillCount = 0;
    for (let k = 0; k < nLag; k++) {
      for (let j = lagLinkStart[k]; j < lagLinkStart[k + 1]; j++) {
        if (fxLog.spillCount >= MAX_SPILLS) return;
        const a = linkA[j], b = linkB[j];
        if (a < 0 || b < 0) continue;
        const la = levelPx[a], lb = levelPx[b];
        if (linkE[j]) {
          const floorPx = linkFloor[j];
          const edge = linkEdge[j];
          // Round 2 polish: the sheet falls where the link's floor ends inside the room that takes
          // the water, one pixel off that lip, and never over masonry. (It used to stand on the
          // room edge, 3 px wide round the last column: a column of lit water down the wall under
          // the exit, one pixel of it in the neighbour: r11 x 0, y 100-140 at mid flood.)
          if (la < floorPx && lb > floorPx + 1) { const x = spillX(edge, floorPx, 1); if (x === x) addSpill(x, floorPx, lb, 3); }
          else if (lb < floorPx && la > floorPx + 1) { const x = spillX(edge, floorPx, -1); if (x === x) addSpill(x, floorPx, la, 3); }
        } else {
          const edgeY = linkEdge[j];
          if (la < edgeY && lb > edgeY + 1) addSpill(linkCx[j], edgeY, lb, linkW[j]);
        }
      }
    }
  }

  /** One room's levels, line rows (springs in the visible room) and wet band, over `dt` seconds. */
  function roomLines(r: number, isView: boolean, dt: number): void {
    const st = rooms[r], rw = st.rw;
    for (let b = 1; b <= MAX_BODIES; b++) rw.level[b - 1] = b <= st.localCount ? bodyLevel[st.local[b]] - st.oy : -1;
    for (let x = 0; x < W; x++) {
      const tc = (x / TILE) | 0;
      const top = st.topRow[tc];
      let base: number;
      if (top === 255) base = NaN;
      else {
        const lvl = rw.level[st.topBody[tc] - 1];
        const topPx = top * TILE;
        base = lvl > topPx ? lvl : st.bound[tc] === 0 ? topPx : -Infinity;
      }
      if (base !== base) { rw.lineY[x] = LINE_NONE; st.mark[x] = NaN; rw.wet[x] = 0; continue; }
      if (base === -Infinity) { rw.lineY[x] = LINE_ABOVE; st.mark[x] = -Infinity; rw.wet[x] = 0; continue; }
      // PF6: surface.at and wetStep written out here (a double returned from a call is boxed)
      const y = Math.floor(base + (isView ? surfH[(x / SURF_COLW) | 0] : 0) + 0.5);
      rw.lineY[x] = y < 0 ? LINE_ABOVE : y > H - 1 ? H - 1 : y;
      const mk = st.mark[x];
      let m: number;
      if (mk !== mk || base <= mk) m = base;
      else {
        m = mk + WET.DRY_PX_S * dt;
        if (m < base - WET.MAX) m = base - WET.MAX;
        if (m > base) m = base;
      }
      st.mark[x] = m;
      const w = Math.round(base - m);
      rw.wet[x] = w > WET.MAX ? WET.MAX : w < 0 ? 0 : w;
    }
  }

  /** Lines, wet band, springs, S, packing. `view` < 0: no visible room (lines of the slot only). */
  function surfaceStep(view: number): void {
    const tick = clock.tide.tick;
    if (view !== visible) {
      if (visible >= 0) { rooms[visible].rw.S.fill(0); }
      visible = view;
      surface.reset(); marks.reset();
    }
    // beat surge, delayed by the visible room's `lag` (not in the lagging room: there it is a half-life)
    if (clock.tide.beat) { pendingBeat[pendingNext] = tick; pendingNext = (pendingNext + 1) % pendingBeat.length; }
    const vd = view >= 0 ? def.rooms[view] : null;
    const delay = vd && model.lagRoom[view] < 0 ? Math.round(vd.lag * TICK_HZ) : 0;
    for (let i = 0; i < pendingBeat.length; i++) {
      if (pendingBeat[i] >= 0 && tick >= pendingBeat[i] + delay) { surface.surge(-SURGE_V); pendingBeat[i] = -1; }
    }
    if (clock.tide.knock) surface.surge(-KNOCK_V);

    // the visible room every tick; the others in their room slot (tick % 12), as the coarse step
    // a start or a jump (load, the skip after a death) on a falling tide: the band is already full
    if (force && clock.tide.rate < 0) for (let r = 0; r < ROOM_COUNT; r++) rooms[r].mark.fill(-Infinity);
    const all = force || linesStale;
    for (let r = 0; r < ROOM_COUNT; r++) {
      if (r === view) roomLines(r, true, DT);
      else if (all || r === tick % ABSTRACT_EVERY) roomLines(r, false, DT * ABSTRACT_EVERY);
    }
    linesStale = false;
    if (view < 0) return;

    // springs of the visible room: walls where a column has no line in the frame
    const vw = rooms[view].rw;
    for (let c = 0; c < SURF_COLS; c++) {
      const ly = vw.lineY[c * 2];
      surface.wall[c] = ly === LINE_NONE || ly === LINE_ABOVE ? 1 : 0;
    }
    surface.step();
    marks.step();
    if (tick % S_EVERY === 0 || force) computeS(vw.S, vw.lineY, rooms[view].ox, rooms[view].oy, light, tmpS);
    packCols(vw, marks);
  }

  /** Levels, lag and the fill for the present clock (steps 1 to 5 of the model). */
  function levels(dt: number): void {
    const L = Lw();
    for (let r = 0; r < ROOM_COUNT; r++) if (model.lagRoom[r] < 0) levelPx[r] = L;
    updateLag(dt);
    if (modelVersion !== world.version) { model.rebuild(); modelVersion = world.version; qStamp++; }
    const key = keyNow();
    if (force || key !== curKey || cur.version !== world.version) fillFor(key);
    for (let b = 1; b <= cur.bodyCount; b++) bodyLevel[b] = bodyLevelOf(b);
  }

  function step(view: number): void {
    levels(DT);
    findSpills();
    surfaceStep(view);
    force = false;
    ahead(1);
  }

  function stepCoarse(ticks: number): void {
    levels(DT * Math.max(1, ticks));
    fxLog.spillCount = 0;
    linesStale = true;
    force = false;
    // no fill is made ahead here: a coarse call's crossings come too fast to guess (each costs one fill)
  }

  /* ---------- point queries (world px) ---------- */

  const wetAt = (t: number) => cur.wbody[t] !== 0;
  /* Round 3 (PF4, PF3): the column walk of surfaceY, remembered per tile. For a start tile, the wet
   * tile at the top of its run (the same walk: up through a wet run, or down through open dry tiles
   * to the first wet one), or -1 where the walk ends on a closed tile or the map's floor. It depends
   * on the fill and the open tiles only, so it holds until the fill or the model changes (qStamp);
   * a rope settle asked the same columns thousands of times per cut. */
  const qTop = new Int32Array(WORLD_COLS * WORLD_ROWS);
  const qAt = new Int32Array(WORLD_COLS * WORLD_ROWS);
  let qStamp = 1;
  const walk = (t0: number): number => {
    let t = t0;
    if (wetAt(t)) {
      while (t >= WORLD_COLS && wetAt(t - WORLD_COLS)) t -= WORLD_COLS;
      return t;
    }
    if (!model.open[t]) return -1;
    while (t < (WORLD_ROWS - 1) * WORLD_COLS) {
      t += WORLD_COLS;
      if (wetAt(t)) break;
      if (!model.open[t]) return -1;
    }
    return wetAt(t) ? t : -1;
  };
  /** World y of the surface over (wx, wy), or NaN. */
  function surfaceY(wx: number, wy: number): number {
    const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
    if (tx < 0 || ty < 0 || tx >= WORLD_COLS || ty >= WORLD_ROWS) return NaN;
    const t0 = ty * WORLD_COLS + tx;
    let t: number;
    if (qAt[t0] === qStamp) t = qTop[t0];
    else { t = walk(t0); qTop[t0] = t; qAt[t0] = qStamp; }
    if (t < 0) return NaN;
    const top = (t / WORLD_COLS) | 0;
    const lvl = bodyLevel[cur.wbody[t]];
    const topPx = top * TILE;
    const aboveOpenDry = top > 0 && model.open[t - WORLD_COLS] && !wetAt(t - WORLD_COLS);
    let y = lvl > topPx ? lvl : aboveOpenDry ? topPx : lvl;
    // the visible room's springs ride on its columns' first run
    if (visible >= 0) {
      const r = roomOfTile(tx, top);
      if (r === visible) {
        const st = rooms[r];
        const lx = wx - st.ox;
        if (st.topRow[tx - (st.ox / TILE)] === top - st.oy / TILE && y > st.oy) y += surface.at(lx);
      }
    }
    return y;
  }

  const water: WorldWater = {
    fx: fxLog,
    get worldBodies() { return cur.wbody; },
    fillStats: stats,
    roomLevel: (r) => levelPx[r],
    room: (i) => rooms[i].rw,
    depth(wx, wy) {
      const s = surfaceY(wx, wy);
      return s !== s ? -Infinity : wy - s;
    },
    surfaceY,
    flow(wx, wy, out) {
      const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
      out[0] = 0; out[1] = 0;
      if (tx < 0 || ty < 0 || tx >= WORLD_COLS || ty >= WORLD_ROWS) return;
      const t = ty * WORLD_COLS + tx;
      if (!cur.wbody[t]) return;
      const rate = clock.tide.rate;
      out[0] = -cur.fx[t] * rate;
      out[1] = -cur.fy[t] * rate;
    },
    splash(wx, wy, vy, width) {
      if (visible < 0) return;
      const st = rooms[visible];
      const lx = wx - st.ox, ly = wy - st.oy;
      if (lx < -width || lx > W + width || ly < -SPLASH.NEAR_PX || ly > H + SPLASH.NEAR_PX) return;
      const x0 = lx - width / 2, x1 = lx + width / 2;
      const ncols = Math.max(1, Math.round(width / (W / SURF_COLS)));
      let dv = vy * SPLASH.K;
      dv = dv > SPLASH.MAX_DV ? SPLASH.MAX_DV : dv < -SPLASH.MAX_DV ? -SPLASH.MAX_DV : dv;
      surface.kick(x0, x1, dv / Math.sqrt(ncols));
      const o = (fxLog.splashCount % SPLASH_LOG) * 4;
      fxLog.splashes[o] = wx; fxLog.splashes[o + 1] = wy; fxLog.splashes[o + 2] = vy; fxLog.splashes[o + 3] = width;
      fxLog.splashCount++;
    },
    ringAt(wx, wy) {
      void wy;
      if (visible < 0) return;
      marks.addRing(wx - rooms[visible].ox);
    },
    liftOver(wx0, wx1, wy, px) {
      void wy;
      if (visible < 0) return;
      const ox = rooms[visible].ox;
      marks.addLift(wx0 - ox, wx1 - ox, px);
    },
    shade(wx0, wx1, wy, k) {
      void wy;
      if (visible < 0) return;
      const ox = rooms[visible].ox;
      marks.addShade(wx0 - ox, wx1 - ox, k);
    },
    step,
    stepCoarse,
    refill() { force = true; },
  };

  // the first fill, so rooms are right before the first tick
  for (let r = 0; r < ROOM_COUNT; r++) levelPx[r] = Lw();
  for (let k = 0; k < nLag; k++) { lagLevel[k] = Lw(); lagPrev[k] = Lw(); lagLocked[k] = 1; levelPx[model.lagRooms[k]] = Lw(); }
  fillFor(keyNow());
  for (let b = 1; b <= cur.bodyCount; b++) bodyLevel[b] = bodyLevelOf(b);
  for (let r = 0; r < ROOM_COUNT; r++) {
    if (clock.tide.rate < 0) rooms[r].mark.fill(-Infinity);
    roomLines(r, false, DT); packCols(rooms[r].rw, null);
  }
  return water;
}
