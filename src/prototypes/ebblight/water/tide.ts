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
  ABSTRACT_EVERY, COLS, DT, H, LINE_ABOVE, LINE_NONE, MAP_COLS, MAX_BODIES, ROOM_COUNT, ROWS, SURF_COLS, TICK_HZ, TILE, TILE_ID, W,
  WORLD_COLS, WORLD_ROWS,
  type Clock, type LightField, type RoomDef, type RoomWater, type Water, type WorldDef, type WorldGrid,
} from '../contracts';
import {
  KNOCK_V, MAX_SPILLS, SPLASH_LOG, S_EVERY, SURGE_V,
  computeS, createMarks, createSurface, createWaterFx, packCols, wetStep, WET, type WaterFx, type WaterWithFx,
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

interface Model {
  readonly def: WorldDef;
  readonly placeholder: Uint8Array;          // per room
  readonly lagRoom: Int8Array;               // per room: its index in `lagRooms`, or -1
  readonly lagRooms: number[];
  readonly kind: Uint8Array;                 // per tile, after fill
  readonly param: Int16Array;
  readonly wbody: Uint8Array;                // per tile: world body id, 0 dry
  readonly bodyKind: Uint8Array;             // per world body
  readonly bodyParam: Int16Array;
  bodyCount: number;
  readonly fx: Float32Array;                 // per tile: direction toward the source x factor x K
  readonly fy: Float32Array;
  readonly open: Uint8Array;
  readonly sill: Int16Array;
  /** Sills, pool sumps, standing groups: after a door changes. */
  rebuild(): void;
  /** Wetness, pockets, bodies and currents at these levels (world px, per room). */
  fill(levelPx: Float64Array, Lw: number): void;
}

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
  const kind = new Uint8Array(N), param = new Int16Array(N), wbody = new Uint8Array(N);
  const atm = new Uint8Array(N), reach = new Uint8Array(N), mark = new Uint8Array(N);
  const dist = new Int32Array(N);
  const fx = new Float32Array(N), fy = new Float32Array(N);
  const queue = new Int32Array(N);
  const bodyKind = new Uint8Array(MAX_WORLD_BODIES + 1), bodyParam = new Int16Array(MAX_WORLD_BODIES + 1);
  const layer = new Int32Array(N + 1), surf = new Int32Array(N + 1);
  const colBottom = new Int16Array(WORLD_COLS);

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

  function fill(levelPx: Float64Array, Lw: number): void {
    const Lrow = Math.floor(Lw / TILE);
    // 1. candidates and their level
    for (let i = 0; i < N; i++) {
      kind[i] = KIND.DRY; param[i] = 0;
      if (!open[i]) continue;
      const tx = i % WORLD_COLS, ty = (i - tx) / WORLD_COLS;
      const r = roomOfTile(tx, ty);
      const lr = lagRoom[r] >= 0 ? Math.floor(levelPx[r] / TILE) : Lrow;
      const s = sill[i];
      if (s >= 0 && s >= lr) { kind[i] = KIND.CONNECTED; param[i] = lagRoom[r] >= 0 ? r : NO_LAG; }
      else if (s >= 0 && s >= highRow && ty > s) {
        if (keep[i]) { kind[i] = KIND.POOL; param[i] = s; }
        else if (ty >= lr) { kind[i] = KIND.CONNECTED; param[i] = lagRoom[r] >= 0 ? r : NO_LAG; }
      }
      if (kind[i] === KIND.DRY && standTop[i] >= 0) { kind[i] = KIND.STANDING; param[i] = standTop[i]; }
    }

    // 2. atmospheric air: from its roots through dry open tiles, any direction
    atm.fill(0); reach.fill(0);
    let n = 0;
    const rootAir = (t: number) => { if (!atm[t] && open[t] && kind[t] === KIND.DRY) { atm[t] = 1; queue[n++] = t; } };
    for (const t of topRowAir) rootAir(t);
    for (const v of virt) {
      const vr = virtualRow(v.room, Lrow);
      if (v.dir === 0) { if (vr > def.rooms[v.room].row * ROWS) rootAir(v.tile); }
      else if (v.dir !== 2 && v.across < vr) rootAir(v.tile);
    }
    for (let h = 0; h < n; h++) {
      const k = queue[h], tx = k % WORLD_COLS, ty = (k - tx) / WORLD_COLS;
      if (tx > 0) rootAir(k - 1);
      if (tx < WORLD_COLS - 1) rootAir(k + 1);
      if (ty > 0) rootAir(k - WORLD_COLS);
      if (ty < WORLD_ROWS - 1) rootAir(k + WORLD_COLS);
    }

    // 3. vents: from that air, down or sideways into candidates
    let q = 0;
    for (let i = 0; i < N; i++) if (atm[i]) { reach[i] = 1; queue[q++] = i; }
    const reachSeed = (t: number) => { if (!reach[t]) { reach[t] = 1; queue[q++] = t; } };
    for (const v of virt) {
      const vr = virtualRow(v.room, Lrow);
      // air escapes up into a placeholder that has air, or sideways into its dry rows
      if (v.dir === 0 && vr > def.rooms[v.room].row * ROWS) reachSeed(v.tile);
      else if ((v.dir === 1 || v.dir === 3) && v.across < vr) reachSeed(v.tile);
    }
    const wetCand = (t: number) => kind[t] === KIND.CONNECTED || kind[t] === KIND.POOL;
    for (let h = 0; h < q; h++) {
      const k = queue[h], tx = k % WORLD_COLS, ty = (k - tx) / WORLD_COLS;
      if (tx > 0 && !reach[k - 1] && wetCand(k - 1)) { reach[k - 1] = 1; queue[q++] = k - 1; }
      if (tx < WORLD_COLS - 1 && !reach[k + 1] && wetCand(k + 1)) { reach[k + 1] = 1; queue[q++] = k + 1; }
      if (ty < WORLD_ROWS - 1 && !reach[k + WORLD_COLS] && wetCand(k + WORLD_COLS)) { reach[k + WORLD_COLS] = 1; queue[q++] = k + WORLD_COLS; }
    }

    // 4. pockets: pinned ones keep water below their line; the rest are dry
    mark.fill(0);
    for (const p of pockets) {
      if (!wetCand(p.tile) || reach[p.tile]) continue;
      let m = 0;
      queue[m++] = p.tile; mark[p.tile] = 1;
      for (let h = 0; h < m; h++) {
        const k = queue[h], tx = k % WORLD_COLS, ty = (k - tx) / WORLD_COLS;
        for (let d = 0; d < 4; d++) {
          const j = d === 0 ? (tx > 0 ? k - 1 : -1) : d === 1 ? (tx < WORLD_COLS - 1 ? k + 1 : -1)
            : d === 2 ? (ty > 0 ? k - WORLD_COLS : -1) : (ty < WORLD_ROWS - 1 ? k + WORLD_COLS : -1);
          if (j >= 0 && !mark[j] && !reach[j] && wetCand(j)) { mark[j] = 1; queue[m++] = j; }
        }
      }
      for (let h = 0; h < m; h++) {
        const k = queue[h];
        if (((k / WORLD_COLS) | 0) >= p.line) { kind[k] = KIND.POCKET; param[k] = p.line; reach[k] = 1; }
      }
    }
    for (let i = 0; i < N; i++) if (wetCand(i) && !reach[i]) { kind[i] = KIND.DRY; param[i] = 0; }

    // 5. bodies: 4-connected wet tiles of one kind and level
    wbody.fill(0);
    let nb = 0;
    for (let i = 0; i < N; i++) {
      if (kind[i] === KIND.DRY || wbody[i]) continue;
      if (nb < MAX_WORLD_BODIES) nb++;
      const kd = kind[i], pr = param[i];
      bodyKind[nb] = kd; bodyParam[nb] = pr;
      let m = 0;
      queue[m++] = i; wbody[i] = nb;
      for (let h = 0; h < m; h++) {
        const k = queue[h], tx = k % WORLD_COLS, ty = (k - tx) / WORLD_COLS;
        for (let j = 0; j < 5; j++) {
          const t = j === 0 ? (tx > 0 ? k - 1 : -1) : j === 1 ? (tx < WORLD_COLS - 1 ? k + 1 : -1)
            : j === 2 ? (ty > 0 ? k - WORLD_COLS : -1) : j === 3 ? (ty < WORLD_ROWS - 1 ? k + WORLD_COLS : -1) : partner[k];
          if (t >= 0 && !wbody[t] && kind[t] === kd && param[t] === pr) { wbody[t] = nb; queue[m++] = t; }
        }
      }
    }
    model.bodyCount = nb;

    // 6. currents: distance from the source over connected water
    dist.fill(-1); fx.fill(0); fy.fill(0);
    let m = 0;
    for (const t of waterSeedTile) if (kind[t] === KIND.CONNECTED && dist[t] < 0) { dist[t] = 0; queue[m++] = t; }
    let maxD = 0;
    for (let h = 0; h < m; h++) {
      const k = queue[h], tx = k % WORLD_COLS, ty = (k - tx) / WORLD_COLS, d = dist[k] + 1;
      for (let j = 0; j < 4; j++) {
        const t = j === 0 ? (tx > 0 ? k - 1 : -1) : j === 1 ? (tx < WORLD_COLS - 1 ? k + 1 : -1)
          : j === 2 ? (ty > 0 ? k - WORLD_COLS : -1) : (ty < WORLD_ROWS - 1 ? k + WORLD_COLS : -1);
        if (t >= 0 && dist[t] < 0 && kind[t] === KIND.CONNECTED) { dist[t] = d; if (d > maxD) maxD = d; queue[m++] = t; }
      }
    }
    for (let d = 0; d <= maxD + 1; d++) { layer[d] = 0; surf[d] = 0; }
    for (let h = 0; h < m; h++) {
      const k = queue[h], ty = (k / WORLD_COLS) | 0, d = dist[k];
      layer[d]++;
      if (ty === 0 || (open[k - WORLD_COLS] && kind[k - WORLD_COLS] === KIND.DRY)) surf[d]++;
    }
    for (let d = maxD - 1; d >= 0; d--) surf[d] += surf[d + 1];   // surface at this distance or farther
    for (let h = 0; h < m; h++) {
      const k = queue[h], tx = k % WORLD_COLS, ty = (k - tx) / WORLD_COLS, d = dist[k];
      if (d === 0) continue;
      let dx = 0, dy = 0;
      if (tx > 0 && dist[k - 1] === d - 1) dx -= 1;
      if (tx < WORLD_COLS - 1 && dist[k + 1] === d - 1) dx += 1;
      if (ty > 0 && dist[k - WORLD_COLS] === d - 1) dy -= 1;
      if (ty < WORLD_ROWS - 1 && dist[k + WORLD_COLS] === d - 1) dy += 1;
      const len = Math.hypot(dx, dy);
      if (len === 0) continue;
      const f = Math.min(FLOW.MAX_FACTOR, surf[d] / Math.max(1, layer[d])) * FLOW.K;
      fx[k] = (dx / len) * f; fy[k] = (dy / len) * f;
    }
  }

  const model: Model = {
    def, placeholder, lagRoom, lagRooms, kind, param, wbody, bodyKind, bodyParam, bodyCount: 0, fx, fy, open, sill,
    rebuild, fill,
  };
  rebuild();
  return model;
}

/* ---------- the pure fill, for the validator (rules E1, E2) ---------- */

const pureCache = new WeakMap<WorldDef, { key: string; model: Model; tiles: Uint8Array }>();
const pureLevels = new Float64Array(ROOM_COUNT);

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
    c = { key, tiles, model: createModel(def, tiles) };
    pureCache.set(def, c);
  }
  pureLevels.fill(level);
  c.model.fill(pureLevels, level);
  return c.model.wbody.slice();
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
}

export function createWater(world: WorldGrid, clock: Clock, light: LightField): WorldWater {
  const def = world.def;
  const model = createModel(def, world.tiles);
  let modelVersion = world.version;
  const fxLog: WaterFx = createWaterFx();
  const surface = createSurface(), marks = createMarks();
  const tmpS = new Float32Array(SURF_COLS);
  const scratchBody = new Uint8Array(COLS * ROWS);
  const worldToLocal = new Int16Array(MAX_WORLD_BODIES + 1);
  const bodyLevel = new Float64Array(MAX_WORLD_BODIES + 1);   // world px, per world body, this tick
  const levelPx = new Float64Array(ROOM_COUNT);               // per room: Lw, or the lagging level

  // lag state
  const lagLevel = new Float64Array(model.lagRooms.length);
  const lagLocked = new Uint8Array(model.lagRooms.length);
  const lagLinks = model.lagRooms.map((r) => def.links.filter((l) => l.a === def.rooms[r].id || l.b === def.rooms[r].id));
  const roomIndex = (id: string) => def.rooms.findIndex((d) => d && d.id === id);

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

  let lastRow = -1;
  const lastLagRow = new Int32Array(model.lagRooms.length).fill(-1);
  let visible = -1;
  let force = true;

  const Lw = () => clock.tide.level;

  function bodyLevelOf(id: number): number {
    const k = model.bodyKind[id], p = model.bodyParam[id];
    if (k === KIND.CONNECTED) return p === NO_LAG ? Lw() : levelPx[p];
    if (k === KIND.POOL) return (p + 1) * TILE;
    return p * TILE;                           // pocket line, standing top
  }

  /** Map the world fill into each room: local bodies, `body`, `version`, column tops. */
  function project(): void {
    const wb = model.wbody;
    for (let r = 0; r < ROOM_COUNT; r++) {
      const st = rooms[r], rw = st.rw;
      const d = def.rooms[r];
      const tx0 = (d ? d.col : r % MAP_COLS) * COLS, ty0 = (d ? d.row : Math.floor(r / MAP_COLS)) * ROWS;
      worldToLocal.fill(-1);
      let count = 0;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const w = wb[(ty0 + y) * WORLD_COLS + tx0 + x];
        let l = 0;
        if (w) {
          if (worldToLocal[w] < 0) {
            if (count < MAX_BODIES) { count++; st.local[count] = w; worldToLocal[w] = count; }
            else worldToLocal[w] = MAX_BODIES;   // more than 8 bodies in a room: the rest share the last id
          }
          l = worldToLocal[w];
        }
        scratchBody[y * COLS + x] = l;
      }
      st.localCount = count;
      let changed = false;
      for (let i = 0; i < COLS * ROWS; i++) if (scratchBody[i] !== rw.body[i]) { changed = true; break; }
      if (changed) { rw.body.set(scratchBody); rw.version++; }
      for (let x = 0; x < COLS; x++) {
        st.topRow[x] = 255; st.topBody[x] = 0; st.bound[x] = 1;
        for (let y = 0; y < ROWS; y++) {
          const l = scratchBody[y * COLS + x];
          if (!l) continue;
          st.topRow[x] = y; st.topBody[x] = l;
          const above = (ty0 + y - 1) * WORLD_COLS + tx0 + x;
          if (ty0 + y - 1 < 0) st.bound[x] = 1;
          else if (wb[above]) st.bound[x] = 1;
          else st.bound[x] = model.open[above] ? 0 : 1;
          break;
        }
      }
    }
  }

  function refillNow(): void {
    if (modelVersion !== world.version) { model.rebuild(); modelVersion = world.version; }
    model.fill(levelPx, Lw());
    project();
  }

  function updateLag(): void {
    const L = Lw();
    for (let k = 0; k < model.lagRooms.length; k++) {
      const r = model.lagRooms[k];
      const d = def.rooms[r];
      if (force) { lagLevel[k] = L; lagLocked[k] = 1; }
      let cur = lagLevel[k];
      // side links: both sides over the link's floor lock the room to its neighbour
      let bothOver = false, anyOver = false;
      for (const l of lagLinks[k]) {
        if (l.side !== 'E') continue;
        const floorPx = (d.row * ROWS + l.to + 1) * TILE;
        const other = roomIndex(l.a === d.id ? l.b : l.a);
        const otherL = other >= 0 && model.lagRoom[other] >= 0 ? lagLevel[model.lagRoom[other]] : L;
        if (otherL < floorPx) { anyOver = true; if (cur < floorPx) bothOver = true; }
      }
      if (lagLocked[k] && !anyOver) lagLocked[k] = 0;
      if (lagLocked[k]) cur = L;
      else if (bothOver) {
        const step = LAG.CLOSE_PX_S * DT;
        cur = Math.abs(L - cur) <= step ? L : cur + Math.sign(L - cur) * step;
        if (cur === L) lagLocked[k] = 1;
      } else {
        const half = d.lag > 0 ? d.lag : LAG.DEFAULT_HALF_LIFE;
        cur += (L - cur) * (1 - Math.pow(2, -DT / half));
      }
      lagLevel[k] = cur;
      levelPx[r] = cur;
    }
  }

  function addSpill(wx: number, y0: number, y1: number, width: number): void {
    const o = fxLog.spillCount * 4;
    fxLog.spills[o] = wx; fxLog.spills[o + 1] = y0; fxLog.spills[o + 2] = y1; fxLog.spills[o + 3] = width;
    fxLog.spillCount++;
  }

  /** Falling sheets at a lagging room's links (4.3 item 9). */
  function findSpills(): void {
    fxLog.spillCount = 0;
    for (let k = 0; k < model.lagRooms.length; k++) {
      const r = model.lagRooms[k], d = def.rooms[r];
      for (const l of lagLinks[k]) {
        if (fxLog.spillCount >= MAX_SPILLS) return;
        const a = roomIndex(l.a), b = roomIndex(l.b);
        if (a < 0 || b < 0) continue;
        const la = levelPx[a], lb = levelPx[b];
        if (l.side === 'E') {
          const floorPx = (d.row * ROWS + l.to + 1) * TILE;
          const edge = (def.rooms[b].col * COLS) * TILE;
          if (la < floorPx && lb > floorPx + 1) addSpill(edge, floorPx, lb, 3);
          else if (lb < floorPx && la > floorPx + 1) addSpill(edge - 1, floorPx, la, 3);
        } else {
          const edgeY = def.rooms[b].row * ROWS * TILE;
          const cx = (def.rooms[a].col * COLS + (l.from + l.to + 1) / 2) * TILE;
          const wpx = (l.to - l.from + 1) * TILE;
          if (la < edgeY && lb > edgeY + 1) addSpill(cx, edgeY, lb, wpx);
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
      const y = Math.floor(base + (isView ? surface.at(x) : 0) + 0.5);
      rw.lineY[x] = y < 0 ? LINE_ABOVE : y > H - 1 ? H - 1 : y;
      const m = wetStep(st.mark[x], base, dt);
      st.mark[x] = m;
      const w = Math.round(base - m);
      rw.wet[x] = w > WET.MAX ? WET.MAX : w < 0 ? 0 : w;
    }
  }

  /** Lines, wet band, springs, S, packing. */
  function surfaceStep(view: number): void {
    const tick = clock.tide.tick;
    if (view !== visible) {
      if (visible >= 0) { rooms[visible].rw.S.fill(0); }
      visible = view;
      surface.reset(); marks.reset();
    }
    // beat surge, delayed by the visible room's `lag` (not in the lagging room: there it is a half-life)
    if (clock.tide.beat) { pendingBeat[pendingNext] = tick; pendingNext = (pendingNext + 1) % pendingBeat.length; }
    const vd = def.rooms[view];
    const delay = vd && model.lagRoom[view] < 0 ? Math.round(vd.lag * TICK_HZ) : 0;
    for (let i = 0; i < pendingBeat.length; i++) {
      if (pendingBeat[i] >= 0 && tick >= pendingBeat[i] + delay) { surface.surge(-SURGE_V); pendingBeat[i] = -1; }
    }
    if (clock.tide.knock) surface.surge(-KNOCK_V);

    // the visible room every tick; the others in their room slot (tick % 12), as the coarse step
    // a start or a jump (load, the skip after a death) on a falling tide: the band is already full
    if (force && clock.tide.rate < 0) for (let r = 0; r < ROOM_COUNT; r++) rooms[r].mark.fill(-Infinity);
    for (let r = 0; r < ROOM_COUNT; r++) {
      if (r === view) roomLines(r, true, DT);
      else if (force || r === tick % ABSTRACT_EVERY) roomLines(r, false, DT * ABSTRACT_EVERY);
    }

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

  function step(view: number): void {
    const L = Lw();
    for (let r = 0; r < ROOM_COUNT; r++) if (model.lagRoom[r] < 0) levelPx[r] = L;
    updateLag();
    const row = Math.floor(L / TILE);
    let lagChanged = false;
    for (let k = 0; k < model.lagRooms.length; k++) {
      const lr = Math.floor(lagLevel[k] / TILE);
      if (lr !== lastLagRow[k]) { lastLagRow[k] = lr; lagChanged = true; }
    }
    if (force || row !== lastRow || lagChanged || modelVersion !== world.version) {
      lastRow = row;
      refillNow();
    }
    for (let b = 1; b <= model.bodyCount; b++) bodyLevel[b] = bodyLevelOf(b);
    findSpills();
    surfaceStep(view);
    force = false;
  }

  /* ---------- point queries (world px) ---------- */

  const wetAt = (t: number) => model.wbody[t] !== 0;
  /** World y of the surface over (wx, wy), or NaN. */
  function surfaceY(wx: number, wy: number): number {
    const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
    if (tx < 0 || ty < 0 || tx >= WORLD_COLS || ty >= WORLD_ROWS) return NaN;
    let t = ty * WORLD_COLS + tx;
    let top = ty;
    if (wetAt(t)) {
      while (top > 0 && wetAt(t - WORLD_COLS)) { top--; t -= WORLD_COLS; }
    } else {
      if (!model.open[t]) return NaN;
      while (top < WORLD_ROWS - 1) {
        t += WORLD_COLS; top++;
        if (wetAt(t)) break;
        if (!model.open[t]) return NaN;
      }
      if (!wetAt(t)) return NaN;
    }
    const lvl = bodyLevel[model.wbody[t]];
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
    get worldBodies() { return model.wbody; },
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
      if (!model.wbody[t]) return;
      const rate = clock.tide.rate;
      out[0] = -model.fx[t] * rate;
      out[1] = -model.fy[t] * rate;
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
    refill() { force = true; },
  };

  // the first fill, so rooms are right before the first tick
  for (let r = 0; r < ROOM_COUNT; r++) levelPx[r] = Lw();
  for (let k = 0; k < model.lagRooms.length; k++) { lagLevel[k] = Lw(); lagLocked[k] = 1; levelPx[model.lagRooms[k]] = Lw(); }
  refillNow();
  for (let b = 1; b <= model.bodyCount; b++) bodyLevel[b] = bodyLevelOf(b);
  for (let r = 0; r < ROOM_COUNT; r++) {
    if (clock.tide.rate < 0) rooms[r].mark.fill(-Infinity);
    roomLines(r, false, DT); packCols(rooms[r].rw, null);
  }
  return water;
}
