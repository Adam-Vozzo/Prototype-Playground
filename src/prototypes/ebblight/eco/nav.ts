// Navigation: nodes, tile classes per body type, distance fields, tide-step costs (ENGINE.md 4.6,
// 5.2; CREATURES.md 4.2 item 5; RULINGS R2, R5c, R5d).
// Owner: ecosystem (assignment 10). Node-safe, erasable syntax.
//
// Nodes. Built once from the world data, in room-index order, so every module that calls
// `buildNodes(def)` gets the same ids: per room, its exits (one node at the middle of each exit
// on the border, linked to the neighbour's), dens, pools (`water`), growth points (`site`, in
// the bake's site order: the n-th growth mark is site n) and home marks (`home`). A room whose
// grid is all solid (a placeholder until its room file lands) has no nodes.
//
// Tile classes. Static per room and body type, from tiles and props (no bake needed in Node):
//   CRAWLER (Studs, R2): a tile open to a small body (a bore passes it, R5d; a pipe does not)
//     whose back plane is brick or iron: iron inside a `machine` box, brick inside a `pier`,
//     none inside a `farhall`, copper on a drawn copper pipe, brick elsewhere. 4-connected.
//     Under water a Stud clamps where it is: wet tiles are legal but not passable.
//   WADER (Lintel, R5c): an open tile (gratings never block its body) standing on a solid or a
//     grating, with 14 open rows of headroom (it ducks to 14), water at its feet 45 px or less.
//     Steps of 3 tiles up or down at most. It never swims.
//   ROLLER (Turnkey): standing tiles and rungs or chains, water at its feet under 4 px.
//   GIANT (Caisson): standing tiles of the bottom row, any depth.
//   SWIMMER (Shutter): water at least 20 px deep. LINE (Float): any wet tile, carried.
//   AMPHIBIAN (the player): any tile open to the player.
//
// Water. The live depth is read from `Water.room(r)` (bodies and levels) into one snapshot per
// room per tide step (`TideState.step6`, six per cycle). A snapshot is taken when the room's
// bodies change (`invalidate`) and when the step changes (`sync`, called by the ecology every
// tick). Costs for a step that has not been seen yet use an estimate from the world level, until
// the tide reaches that step for the first time. Everything is a pure function of the sim's
// history, so it is deterministic.
import {
  BODY, COLS, MAP_COLS, RAFT, ROOM_COUNT, ROWS, SPECIES, SPECIES_COUNT, TILE, TILE_ID,
  type BodyType, type Nav, type NavNode, type NavTable, type RoomDef, type Side, type Water, type WorldDef, type WorldGrid,
} from '../contracts';

export const STEPS = 6;
const N = COLS * ROWS;
const BODIES = 7;
const DRY = -1;                       // snapshot value of a dry tile
const BIG = 32000;
const NONE: readonly number[] = [];   // PF6: the empty answer, made once
const STRIDE = 6;                     // tiles a wader steps across (RULINGS R5c; species/lintel.ts span 36-40 px)

/** Abstract travel speeds, px/s (CREATURES.md section 2). */
export const SPEED: readonly number[] = [
  5,    // LINE: a Float cruising on the line
  3,    // CRAWLER: a Stud, 1 px every 0.33 s
  40,   // ROLLER: a Turnkey between rolls and prowls
  12,   // WADER: a Lintel walking or wading, one stilt at a time with half-second holds (RULINGS R12)
  40,   // SWIMMER: a Shutter cruising
  4,    // GIANT: the Caisson
  40,   // AMPHIBIAN: the player
];

/** Which species a home mark houses. */
const HOME_SPECIES: Readonly<Record<string, number>> = {
  'home-float': 1, 'home-stud': 2, 'home-turnkey': 3, 'home-lintel': 4, 'home-shutter': 5, 'home-caisson': 6,
};

/** The contract's NavTable (byRoom, site, home, roost, gridded, back) with the node list. */
const ROOST_SPECIES: Readonly<Record<string, number>> = { 'roost-lintel': 4 };

export interface NodeTable extends NavTable {
  readonly nodes: readonly NavNode[];
  /** Round 3 (R16): 1 for a perch, a Stud's place above the crust at the knock. A perch is a
   *  'home' node that houses no species (home -1) and holds only a crawler anchor. */
  // CONTRACT: NavNode.kind could take 'perch' and NavTable carry this array (species tell a perch
  // by kind 'home' with home -1 until then).
  readonly perch: Uint8Array;
}

const tables = new WeakMap<WorldDef, NodeTable>();

const roomOx = (r: number) => (r % MAP_COLS) * COLS;
const roomOy = (r: number) => Math.floor(r / MAP_COLS) * ROWS;

/** The back-plane class of every tile of a room (ENGINE.md 4.6, WORLD.md 4.1). */
function backPlane(room: RoomDef): Uint8Array {
  const b = new Uint8Array(N).fill(1);
  const fill = (x0: number, y0: number, w: number, h: number, v: number) => {
    for (let y = Math.max(0, y0); y < Math.min(ROWS, y0 + h); y++) for (let x = Math.max(0, x0); x < Math.min(COLS, x0 + w); x++) b[y * COLS + x] = v;
  };
  for (const p of room.props) if (p.kind === 'farhall') fill(p.x, p.y, p.w, p.h, 0);
  for (const p of room.props) if (p.kind === 'pier') fill(p.x, p.y, p.w, p.h, 1);
  for (const p of room.props) if (p.kind === 'machine') fill(p.x, p.y, p.w, p.h, 2);
  for (const p of room.props) if (p.kind === 'pipe' && p.args.hidden !== '1' && (p.args.kind ?? '').includes('copper')) fill(p.x, p.y, p.w, p.h, 3);
  return b;
}

/** Nodes of the whole world, memoised per world definition. */
export function buildNodes(def: WorldDef): NodeTable {
  const cached = tables.get(def);
  if (cached) return cached;
  const nodes: NavNode[] = [];
  const site: number[] = [], home: number[] = [], roost: number[] = [];
  const byRoom: number[][] = [];
  const gridded = new Uint8Array(ROOM_COUNT);
  const back: Uint8Array[] = [];
  const exitNode: { room: number; side: Side; from: number; to: number; id: number }[] = [];
  for (let r = 0; r < ROOM_COUNT; r++) {
    const room = def.rooms[r];
    const ids: number[] = [];
    byRoom.push(ids);
    back.push(room ? backPlane(room) : new Uint8Array(N));
    if (!room) continue;
    let open = false;
    for (let i = 0; i < N && !open; i++) if (room.tiles[i] !== TILE_ID.MASONRY) open = true;
    if (!open) continue;
    gridded[r] = 1;
    const ox = roomOx(r), oy = roomOy(r);
    const add = (kind: NavNode['kind'], tx: number, ty: number, s: number, h: number, ro = -1): number => {
      const id = nodes.length;
      nodes.push({ id, room: r, kind, tx: ox + tx, ty: oy + ty, link: -1 });
      site.push(s); home.push(h); roost.push(ro); ids.push(id);
      return id;
    };
    for (const e of room.exits) {
      const mid = Math.floor((e.from + e.to) / 2);
      const [tx, ty] = e.side === 'W' ? [0, mid] : e.side === 'E' ? [COLS - 1, mid] : e.side === 'N' ? [mid, 0] : [mid, ROWS - 1];
      exitNode.push({ room: r, side: e.side, from: e.from, to: e.to, id: add('exit', tx, ty, -1, -1) });
    }
    for (const d of def.dens) if (d.room === room.id) add('den', d.tx, d.ty, -1, -1);
    for (const p of room.pools) add('water', p.tx, p.ty, -1, -1);
    let s = 0;
    for (const m of room.marks) {
      if (m.kind !== 'seam' && m.kind !== 'rivet' && m.kind !== 'string') continue;
      if (s < 64) add('site', m.tx, m.ty, s, -1);
      s++;
    }
    for (const m of room.marks) {
      const sp = HOME_SPECIES[m.kind];
      if (sp !== undefined) add('home', m.tx, m.ty, -1, sp);
    }
    // Round 2 (R13): roost marks come last, so adding one never renumbers a room's other nodes.
    // A roost is not a lair: `home` stays -1 for it, so nothing is stocked or released there.
    for (const m of room.marks) {
      const sp = ROOST_SPECIES[m.kind];
      if (sp !== undefined) add('roost', m.tx, m.ty, -1, -1, sp);
    }
  }
  // links: the exit node of the neighbour on the opposite side whose range overlaps
  const opposite: Readonly<Record<Side, Side>> = { N: 'S', S: 'N', E: 'W', W: 'E' };
  for (const a of exitNode) {
    const col = a.room % MAP_COLS, row = Math.floor(a.room / MAP_COLS);
    const nc = col + (a.side === 'E' ? 1 : a.side === 'W' ? -1 : 0), nr = row + (a.side === 'S' ? 1 : a.side === 'N' ? -1 : 0);
    if (nc < 0 || nr < 0 || nc >= MAP_COLS || nr >= 3) continue;
    const nb = nr * MAP_COLS + nc;
    for (const b of exitNode) {
      if (b.room !== nb || b.side !== opposite[a.side]) continue;
      if (b.to < a.from || b.from > a.to) continue;
      nodes[a.id].link = b.id;
      break;
    }
  }
  // Round 3 (R16, EB1): perches. A tidal room offers its Studs places to climb to at the knock:
  // brick back-plane tiles two tiles or more above the crust, reachable along the back plane from
  // below it. They are appended after every room's own nodes, so no other node is renumbered (the
  // census, the lairs and the saved summary keep their ids), and only a crawler stands on one.
  const perch: number[] = [];
  for (let k = 0; k < nodes.length; k++) perch.push(0);
  for (let r = 0; r < ROOM_COUNT; r++) {
    const room = def.rooms[r];
    if (!room || !gridded[r] || room.biome !== 'tidal' || typeof room.tideHigh !== 'number') continue;
    for (const [tx, ty] of perchTiles(room, back[r], room.tideHigh)) {
      const id = nodes.length;
      nodes.push({ id, room: r, kind: 'home', tx: roomOx(r) + tx, ty: roomOy(r) + ty, link: -1 });
      site.push(-1); home.push(-1); roost.push(-1); perch.push(1); byRoom[r].push(id);
    }
  }
  const t: NodeTable = { nodes, byRoom, site: Int16Array.from(site), home: Int8Array.from(home), roost: Int8Array.from(roost), gridded, back, perch: Uint8Array.from(perch) };
  tables.set(def, t);
  return t;
}

/** Perch spacing, tiles (Chebyshev): two Studs share a perch two tiles apart (R12), so perches sit
 *  four apart and no Stud on one is 4-adjacent to a Stud on the next. */
export const PERCH_GAP = 4;
/** At most this many perches in a room (a tidal room holds up to 12 Studs, two to a perch). */
export const PERCH_MAX = 12;

/** The perches of a tidal room (R16): brick back plane, open to a small body, dry (no standing
 *  water), two tiles or more above the crust, joined along the back plane to a tile below the
 *  crust; PERCH_GAP apart, the rows nearest the crust first (the shortest climbs). */
function perchTiles(room: RoomDef, back: Uint8Array, crust: number): [number, number][] {
  const T = room.tiles;
  const crawl = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const t = T[i];
    const open = t === TILE_ID.AIR || t === TILE_ID.GRATE || t === TILE_ID.RUNG || t === TILE_ID.CHAIN || t === TILE_ID.STANDING || t === TILE_ID.BORE;
    crawl[i] = open && (back[i] === 1 || back[i] === 2) ? 1 : 0;
  }
  // flood from every crawler tile below the crust
  const seen = new Uint8Array(N), q: number[] = [];
  for (let i = crust * COLS; i < N; i++) if (crawl[i]) { seen[i] = 1; q.push(i); }
  while (q.length) {
    const i = q.pop() as number, x = i % COLS, y = (i - x) / COLS;
    const nb = [x > 0 ? i - 1 : -1, x < COLS - 1 ? i + 1 : -1, y > 0 ? i - COLS : -1, y < ROWS - 1 ? i + COLS : -1];
    for (const j of nb) if (j >= 0 && crawl[j] && !seen[j]) { seen[j] = 1; q.push(j); }
  }
  const out: [number, number][] = [];
  for (let y = crust - 2; y >= 0 && out.length < PERCH_MAX; y--) {
    for (let x = 0; x < COLS && out.length < PERCH_MAX; x++) {
      const i = y * COLS + x;
      if (!seen[i] || back[i] !== 1 || T[i] === TILE_ID.STANDING) continue;
      let clear = true;
      for (const [px, py] of out) if (Math.abs(px - x) < PERCH_GAP && Math.abs(py - y) < PERCH_GAP) { clear = false; break; }
      if (clear) out.push([x, y]);
    }
  }
  return out;
}

/** What the ecosystem's own modules use beyond the contract. Everything species need is on `Nav`
 *  itself since round 2 (RULINGS R13): species never import this file. */
export interface EcoNav extends Nav {
  readonly table: NodeTable;
  sync(step6: number): void;                               // the ecology calls it every tick
  /** The ecology hands over its census once, so `carry` can see which pools are full. */
  bindCensus(counts: Float32Array): void;
  /** The open line through a node's LINE anchor at a step: out = [row, x0, x1] in room tiles;
   *  false when dry, with no anchor, or with the line above the frame (eco/population.ts). */
  lineSpan(node: number, step6: number, out: Int16Array): boolean;
}

export function createNav(world: WorldGrid, water: Water): EcoNav {
  const def = world.def;
  const table = buildNodes(def);
  const nodes = table.nodes;
  const NN = nodes.length;

  /* ---------- static classes ---------- */
  const tileOf = (r: number, x: number, y: number) => world.tile(roomOx(r) + x, roomOy(r) + y);
  const openAnimal = (t: number) => t === TILE_ID.AIR || t === TILE_ID.GRATE || t === TILE_ID.RUNG || t === TILE_ID.CHAIN || t === TILE_ID.STANDING;
  const openSmall = (t: number) => openAnimal(t) || t === TILE_ID.BORE;                  // R5d
  const openPlayer = (t: number) => openAnimal(t) || t === TILE_ID.BORE || t === TILE_ID.PIPE;
  const floorAt = (r: number, x: number, y: number) => {
    const t = y + 1 >= ROWS ? world.tile(roomOx(r) + x, roomOy(r) + y + 1) : tileOf(r, x, y + 1);
    return !openAnimal(t) || t === TILE_ID.GRATE;
  };
  // class bits per tile: 1 crawler, 2 standing (wader headroom), 4 roller, 8 giant, 16 open animal, 32 open player
  const cls: Uint8Array[] = [];
  const buildClasses = (r: number) => {
    const c = new Uint8Array(N);
    if (table.gridded[r]) {
      const back = table.back[r];
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const t = tileOf(r, x, y), i = y * COLS + x;
        let v = 0;
        if (openSmall(t) && (back[i] === 1 || back[i] === 2)) v |= 1;
        if (openAnimal(t)) {
          v |= 16;
          const fl = floorAt(r, x, y);
          if (fl) {
            let head = 0;
            for (let yy = y; yy >= 0 && head < 14 && openAnimal(tileOf(r, x, yy)); yy--) head++;
            if (head >= 14 || (y - head < 0)) v |= 2;
            v |= 4;
            if (r >= 2 * MAP_COLS) v |= 8;
          }
          if (t === TILE_ID.RUNG || t === TILE_ID.CHAIN) v |= 4;
        }
        if (openPlayer(t)) v |= 32;
        c[i] = v;
      }
    }
    cls[r] = c;
  };
  for (let r = 0; r < ROOM_COUNT; r++) buildClasses(r);
  let doorVersion = world.version;

  /* ---------- anchors ---------- */
  const anchors = new Int16Array(NN * BODIES).fill(-1);
  const computeAnchors = () => {
    anchors.fill(-1);
    for (const n of nodes) {
      const r = n.room, c = cls[r];
      const lx = n.tx - roomOx(r), ly = n.ty - roomOy(r);
      // a perch (R16) is a crawler's place only: its own tile, and no anchor for any other body,
      // so no wader, Float or roller route ever passes through one
      if (table.perch[n.id]) {
        if (c[ly * COLS + lx] & 1) anchors[n.id * BODIES + BODY.CRAWLER] = ly * COLS + lx;
        continue;
      }
      // crawler: the tile itself or a back-plane tile within 2 tiles (a colony reaches 14 px)
      let best = -1, bd = 99;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const x = lx + dx, y = ly + dy;
        if (x < 0 || y < 0 || x >= COLS || y >= ROWS || !(c[y * COLS + x] & 1)) continue;
        const d = Math.abs(dx) + Math.abs(dy);
        if (d < bd) { bd = d; best = y * COLS + x; }
      }
      anchors[n.id * BODIES + BODY.CRAWLER] = best;
      // walkers: lift out of a solid by up to 3, then drop to the floor
      let y = ly;
      for (let k = 0; k < 3 && y > 0 && !(c[y * COLS + lx] & 16); k++) y--;
      if (c[y * COLS + lx] & 16) {
        while (y < ROWS - 1 && (c[y * COLS + lx] & 16) && !floorAt(r, lx, y)) y++;
        const i = y * COLS + lx;
        if (c[i] & 2) anchors[n.id * BODIES + BODY.WADER] = i;
        if (c[i] & 4) anchors[n.id * BODIES + BODY.ROLLER] = i;
        if (c[i] & 8) anchors[n.id * BODIES + BODY.GIANT] = i;
      }
      // Round 2 (EB1): a node whose own column gives a wader nothing to stand on (an exit tile in
      // a shaft mouth, a mark over a step) takes the nearest standing tile within 4 tiles, so the
      // stair landing beside r30's S exit joins the route. Sites keep the plain rule.
      if (anchors[n.id * BODIES + BODY.WADER] < 0 && n.kind !== 'site') {
        let wb = -1, wd = 99;
        for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
          const x = lx + dx, yy = ly + dy;
          if (x < 0 || yy < 0 || x >= COLS || yy >= ROWS || !(c[yy * COLS + x] & 2)) continue;
          const d = Math.abs(dx) + Math.abs(dy);
          if (d < wd) { wd = d; wb = yy * COLS + x; }
        }
        anchors[n.id * BODIES + BODY.WADER] = wb;
      }
      const own = ly * COLS + lx;
      if (c[own] & 16) { anchors[n.id * BODIES + BODY.LINE] = own; anchors[n.id * BODIES + BODY.SWIMMER] = own; }
      if (c[own] & 32) anchors[n.id * BODIES + BODY.AMPHIBIAN] = own;
    }
  };
  computeAnchors();

  /* ---------- water snapshots ---------- */
  const snap: Int16Array[] = [];                 // [room * STEPS + step]
  const tide = def.tide;
  for (let r = 0; r < ROOM_COUNT; r++) for (let s = 0; s < STEPS; s++) {
    const a = new Int16Array(N).fill(DRY);
    // estimate: the world level at the middle of the step floods every open tile below it;
    // standing water is wet from the top of its run
    const lw = (tide.low - ((s + 0.5) / STEPS) * (tide.low - tide.high)) * TILE;
    const c = cls[r], oy = roomOy(r) * TILE;
    if (table.gridded[r]) {
      for (let x = 0; x < COLS; x++) {
        let top = -1;
        for (let y = 0; y < ROWS; y++) {
          const i = y * COLS + x, t = tileOf(r, x, y);
          if (t === TILE_ID.STANDING) { if (top < 0) top = y; a[i] = Math.min(BIG, (y + 1 - top) * TILE); continue; }
          top = -1;
          const bottom = oy + (y + 1) * TILE;
          if ((c[i] & 16) && r >= MAP_COLS && bottom > lw) a[i] = Math.min(BIG, Math.round(bottom - lw));
        }
      }
    }
    snap.push(a);
  }
  let cur = -1;
  const takeSnapshot = (r: number, s: number) => {
    const a = snap[r * STEPS + s];
    a.fill(DRY);
    if (!table.gridded[r]) return;
    const rw = water.room(r);
    for (let i = 0; i < N; i++) {
      const b = rw.body[i];
      if (!b) continue;
      const lvl = rw.level[b - 1];
      const y = Math.floor(i / COLS);
      const d = (y + 1) * TILE - lvl;
      a[i] = d < 0 ? 0 : d > BIG ? BIG : Math.round(d);
    }
  };

  /* ---------- caches (PF6: made once, then invalidated and refilled in place, so a tick that
     drops them allocates nothing) ---------- */
  // fields: [(room * BODIES + body) * NN + goal], valid for the present step only
  const fieldBuf: (Int16Array | null)[] = new Array(ROOM_COUNT * BODIES * NN).fill(null);
  const fieldOk = new Uint8Array(ROOM_COUNT * BODIES * NN);
  const fieldLive: number[] = [];
  // locals: [(step * BODIES + body) * NN + node], one Float32Array per node of its room's length
  const localBuf: (Float32Array | null)[] = new Array(STEPS * BODIES * NN).fill(null);
  const localOk = new Uint8Array(STEPS * BODIES * NN);
  // routes: [(step * BODIES + body) * NN + node]
  const routeDist: (Float32Array | null)[] = new Array(STEPS * BODIES * NN).fill(null);
  const routePrev: (Int16Array | null)[] = new Array(STEPS * BODIES * NN).fill(null);
  const routeOk = new Uint8Array(STEPS * BODIES * NN);
  const routeLive: number[][] = [];
  for (let s = 0; s < STEPS; s++) routeLive.push([]);
  const clearFields = (room: number) => {
    let w = 0;
    for (let k = 0; k < fieldLive.length; k++) {
      const key = fieldLive[k];
      if (room < 0 || Math.floor(key / NN / BODIES) === room) fieldOk[key] = 0;
      else fieldLive[w++] = key;
    }
    fieldLive.length = w;
  };
  const clearRoutes = (s: number) => {
    const live = routeLive[s];
    for (let k = 0; k < live.length; k++) routeOk[live[k]] = 0;
    live.length = 0;
  };
  // passable tiles: [(room * STEPS + step) * BODIES + body], one N-byte mask each (1 pass, 0 not),
  // made on a BFS's first need and dropped with the room's locals (integration, PF2/PF7: the BFS
  // asked passTile some 90 times a tile for a wader; a route rebuilt after a water change ran
  // 6 to 11 ms in r11 and r31)
  const passBuf = new Uint8Array(ROOM_COUNT * STEPS * BODIES * N);
  const passOk = new Uint8Array(ROOM_COUNT * STEPS * BODIES);
  const dropRoom = (r: number, s: number) => {
    for (let b = 0; b < BODIES; b++) passOk[(r * STEPS + s) * BODIES + b] = 0;
    const ids = table.byRoom[r];
    for (let k = 0; k < ids.length; k++) for (let b = 0; b < BODIES; b++) localOk[(s * BODIES + b) * NN + ids[k]] = 0;
    clearRoutes(s);
    if (s === cur) clearFields(r);
  };
  const clearAll = () => {
    passOk.fill(0);
    localOk.fill(0); fieldOk.fill(0); routeOk.fill(0);
    fieldLive.length = 0;
    for (let s = 0; s < STEPS; s++) routeLive[s].length = 0;
  };

  const depthAt = (r: number, i: number, s: number) => snap[r * STEPS + s][i];
  const legalTile = (r: number, i: number, body: BodyType, s: number): boolean => {
    const c = cls[r][i], d = depthAt(r, i, s);
    switch (body) {
      case BODY.CRAWLER: return (c & 1) !== 0;
      case BODY.WADER: return (c & 2) !== 0 && d <= 45;
      case BODY.ROLLER: return (c & 4) !== 0 && d < 4;
      case BODY.GIANT: return (c & 8) !== 0;
      case BODY.SWIMMER: return (c & 16) !== 0 && d >= 20;
      case BODY.LINE: return (c & 16) !== 0 && d >= 0;
      default: return (c & 32) !== 0;
    }
  };
  // passable for travel: a clamped Stud does not move under water
  const passTile = (r: number, i: number, body: BodyType, s: number): boolean =>
    legalTile(r, i, body, s) && (body !== BODY.CRAWLER || depthAt(r, i, s) < 0);

  // BFS in one room at one step from a start tile; writes steps into out (-1 unreachable)
  const queue = new Int16Array(N);
  const passMask = (r: number, body: BodyType, s: number): number => {
    const m = (r * STEPS + s) * BODIES + body, o = m * N;
    if (!passOk[m]) {
      for (let i = 0; i < N; i++) passBuf[o + i] = passTile(r, i, body, s) ? 1 : 0;
      passOk[m] = 1;
    }
    return o;
  };
  const bfs = (r: number, start: number, body: BodyType, s: number, out: Int16Array) => {
    out.fill(-1);
    if (start < 0 || !legalTile(r, start, body, s)) return;
    const po = passMask(r, body, s), pass = passBuf;
    let qh = 0, qt = 0;
    out[start] = 0; queue[qt++] = start;
    const walker = body === BODY.WADER || body === BODY.ROLLER || body === BODY.GIANT;
    const up = body === BODY.WADER ? 3 : 2, down = body === BODY.WADER ? 3 : body === BODY.ROLLER ? 6 : 2;
    while (qh < qt) {
      const i = queue[qh++], x = i % COLS, y = (i - x) / COLS, dn = out[i] + 1;
      if (walker) {
        for (let dx = -1; dx <= 1; dx += 2) {
          const nx = x + dx;
          if (nx < 0 || nx >= COLS) continue;
          for (let dy = -up; dy <= down; dy++) {
            const ny = y + dy;
            if (ny < 0 || ny >= ROWS) continue;
            const j = ny * COLS + nx;
            if (out[j] >= 0 || !pass[po + j]) continue;
            out[j] = dn + Math.abs(dy); queue[qt++] = j;
          }
        }
        if (body === BODY.WADER) {
          // a stride: a Lintel's feet stand 36 to 40 px apart, so it steps over a gap of up to
          // STRIDE tiles (a pit, a shaft mouth, a channel) when nothing solid stands in between
          for (let dx = -STRIDE; dx <= STRIDE; dx++) {
            if (dx >= -1 && dx <= 1) continue;
            const nx = x + dx;
            if (nx < 0 || nx >= COLS) continue;
            for (let dy = -up; dy <= down; dy++) {
              const ny = y + dy;
              if (ny < 0 || ny >= ROWS) continue;
              const j = ny * COLS + nx;
              if (out[j] >= 0 || !pass[po + j]) continue;
              const top = ny < y ? ny : y, sx = dx > 0 ? 1 : -1;
              let clear = true;
              for (let k = sx; k !== dx && clear; k += sx) for (let yy = top - 2; yy <= top && clear; yy++) clear = yy < 0 || (cls[r][yy * COLS + x + k] & 16) !== 0;
              if (!clear) continue;
              out[j] = dn + Math.abs(dx) - 1 + Math.abs(dy); queue[qt++] = j;
            }
          }
        }
        if (body === BODY.ROLLER) {
          // rungs and chains: straight up and down
          for (let dy = -1; dy <= 1; dy += 2) {
            const ny = y + dy;
            if (ny < 0 || ny >= ROWS) continue;
            const j = ny * COLS + x, t = tileOf(r, x, ny);
            if (out[j] >= 0 || (t !== TILE_ID.RUNG && t !== TILE_ID.CHAIN) || !pass[po + j]) continue;
            out[j] = dn; queue[qt++] = j;
          }
        }
      } else {
        if (body === BODY.CRAWLER && depthAt(r, i, s) >= 0 && i !== start) continue;
        if (x > 0) { const j = i - 1; if (out[j] < 0 && pass[po + j]) { out[j] = dn; queue[qt++] = j; } }
        if (x < COLS - 1) { const j = i + 1; if (out[j] < 0 && pass[po + j]) { out[j] = dn; queue[qt++] = j; } }
        if (y > 0) { const j = i - COLS; if (out[j] < 0 && pass[po + j]) { out[j] = dn; queue[qt++] = j; } }
        if (y < ROWS - 1) { const j = i + COLS; if (out[j] < 0 && pass[po + j]) { out[j] = dn; queue[qt++] = j; } }
      }
    }
  };
  const scratch = new Int16Array(N);
  const noField = new Int16Array(N);

  const local = (a: number, body: BodyType, s: number): Float32Array => {
    const key = (s * BODIES + body) * NN + a;
    const r = nodes[a].room, ids = table.byRoom[r];
    let t = localBuf[key];
    if (t && localOk[key]) return t;
    if (!t) { t = new Float32Array(ids.length); localBuf[key] = t; }
    t.fill(Infinity);
    const start = anchors[a * BODIES + body];
    if (start >= 0) {
      bfs(r, start, body, s, scratch);
      for (let k = 0; k < ids.length; k++) {
        const e = anchors[ids[k] * BODIES + body];
        if (e >= 0 && scratch[e] >= 0) t[k] = (scratch[e] * TILE) / SPEED[body];
      }
    }
    localOk[key] = 1;
    return t;
  };

  // Dijkstra from one node over local edges and exit links (fewer than 1000 nodes: a linear scan is fine)
  const done = new Uint8Array(NN);
  const route = (a: number, body: BodyType, s: number) => {
    const key = (s * BODIES + body) * NN + a;
    let dist = routeDist[key], prev = routePrev[key];
    if (dist && prev && routeOk[key]) return key;
    if (!dist || !prev) { dist = new Float32Array(NN); prev = new Int16Array(NN); routeDist[key] = dist; routePrev[key] = prev; }
    dist.fill(Infinity); prev.fill(-1); done.fill(0);
    dist[a] = 0;
    for (;;) {
      let u = -1, best = Infinity;
      for (let i = 0; i < NN; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
      if (u < 0) break;
      done[u] = 1;
      const ids = table.byRoom[nodes[u].room], lt = local(u, body, s);
      for (let k = 0; k < ids.length; k++) {
        const v = ids[k], c = best + lt[k];
        if (c < dist[v]) { dist[v] = c; prev[v] = u; }
      }
      const l = nodes[u].link;
      if (l >= 0 && anchors[l * BODIES + body] >= 0 && anchors[u * BODIES + body] >= 0
        && legalTile(nodes[l].room, anchors[l * BODIES + body], body, s)) {
        const c = best + TILE / SPEED[body];
        if (c < dist[l]) { dist[l] = c; prev[l] = u; }
      }
    }
    routeOk[key] = 1;
    routeLive[s].push(key);
    return key;
  };

  const clampStep = (s: number) => (s < 0 ? 0 : s >= STEPS ? STEPS - 1 : s | 0);
  const present = () => (cur < 0 ? 0 : cur);

  /* ---------- round 2: lairs, roosts and pools (RULINGS R12, R13). Thin first versions: the
     rules are lane E's (rounds/round-2-interfaces.md sections 2 and 3) ---------- */
  const lairList: number[][] = [], roostList: number[][] = [];
  for (let sp = 0; sp < SPECIES_COUNT; sp++) { lairList.push([]); roostList.push([]); }
  for (const n of nodes) {
    const h = table.home[n.id], ro = table.roost[n.id];
    if (h > 0) lairList[h].push(n.id);
    if (ro > 0) roostList[ro].push(n.id);
  }
  // r30's `r` mark (27,28) is the Lintels' roost. A world with no mark (a test room set) falls back
  // to r30's node a wader can stand on that stays dry at every tide step and lies nearest the S exit.
  if (!roostList[SPECIES.LINTEL].length) {
    const r30 = def.rooms.findIndex((r) => r && r.id === 'r30');
    const ids = r30 >= 0 ? table.byRoom[r30] : [];
    let sx = -1, sy = -1;
    for (const id of ids) if (nodes[id].kind === 'exit' && nodes[id].ty - roomOy(r30) === ROWS - 1 && anchors[id * BODIES + BODY.WADER] >= 0) {
      const a = anchors[id * BODIES + BODY.WADER];
      sx = a % COLS; sy = (a - sx) / COLS;
    }
    let best = -1, bd = Infinity;
    for (const id of ids) {
      const k = nodes[id].kind, a = anchors[id * BODIES + BODY.WADER];
      if (k === 'exit' || k === 'site' || a < 0 || sx < 0) continue;
      let dry = true;
      for (let st = 0; st < STEPS && dry; st++) dry = snap[r30 * STEPS + st][a] < 0;
      if (!dry) continue;
      const d = Math.abs((a % COLS) - sx) + Math.abs(Math.floor(a / COLS) - sy);
      if (d < bd) { bd = d; best = id; }
    }
    if (best >= 0) roostList[SPECIES.LINTEL].push(best);
  }
  // Lairs (RULINGS R13, "Rulings made during round 2"): a Lintel's lairs are in the tidal row only
  // (r01, r11, r21, r31; r01 has none, as no wader can enter it), one per room, each with a route
  // to the roost at low water. A lair mark in the drowned row is not a lair: no route leaves it at
  // the knock. A tidal-row room a wader can reach the roost from but whose file has no `l` yet
  // takes, as its lair, its pool node with a route to the roost that lies nearest the room's Float
  // homes ("a lair is where the food is"). The room files mark r11 (57,32), r21 (22,32) and
  // r31 (12,32), so today this fallback is used only by test room sets.
  {
    const L = SPECIES.LINTEL, roost = roostList[L][0] ?? -1;
    const routed = (id: number) => roost >= 0 && anchors[id * BODIES + BODY.WADER] >= 0
      && (routeDist[route(id, BODY.WADER, 0)] as Float32Array)[roost] < Infinity;
    const marked = lairList[L];
    const keep: number[] = [];
    for (let r = MAP_COLS; r < 2 * MAP_COLS; r++) {
      if (!table.gridded[r]) continue;
      const ids = table.byRoom[r];
      let lair = -1;
      for (let k = 0; k < marked.length && lair < 0; k++) if (nodes[marked[k]].room === r) lair = marked[k];
      if (lair < 0) {
        let fx = 0, fy = 0, fn = 0;
        for (let k = 0; k < ids.length; k++) if (table.home[ids[k]] === SPECIES.FLOAT) { fx += nodes[ids[k]].tx; fy += nodes[ids[k]].ty; fn++; }
        let bd = Infinity;
        for (let k = 0; k < ids.length; k++) {
          const id = ids[k];
          if (nodes[id].kind !== 'water' || !routed(id)) continue;
          const d = fn ? Math.abs(nodes[id].tx - fx / fn) + Math.abs(nodes[id].ty - fy / fn) : 0;
          if (d < bd) { bd = d; lair = id; }
        }
      }
      if (lair >= 0) keep.push(lair);
    }
    keep.sort((a, b) => a - b);
    lairList[L] = keep;
  }
  /** The wet run at the surface row through a node's LINE anchor: run = [row, x0, x1] (room
   *  tiles). False when the anchor is dry or the line is above the frame. */
  const run = new Int16Array(3);
  const lineRun = (node: number, s: number): boolean => {
    const a = anchors[node * BODIES + BODY.LINE];
    if (a < 0) return false;
    const d = snap[nodes[node].room * STEPS + s];
    if (d[a] < 0) return false;
    const x = a % COLS;
    let y = (a - x) / COLS;
    while (y > 0 && d[(y - 1) * COLS + x] >= 0) y--;
    if (y === 0 && d[x] > TILE) return false;
    let x0 = x, x1 = x;
    while (x0 > 0 && d[y * COLS + x0 - 1] >= 0) x0--;
    while (x1 < COLS - 1 && d[y * COLS + x1 + 1] >= 0) x1++;
    run[0] = y; run[1] = x0; run[2] = x1;
    return true;
  };
  const poolWidth = (node: number, s: number): number => (node >= 0 && node < NN && lineRun(node, s) ? (run[2] - run[1] + 1) * TILE : 0);
  const poolCap = (node: number, s: number): number => Math.floor(poolWidth(node, s) / RAFT.POOL_PX);
  const isPool = (id: number) => nodes[id].kind === 'water' || (nodes[id].kind === 'home' && table.home[id] === SPECIES.FLOAT);
  /** Counted Floats on the open line `key` (row * COLS + x0) of a room: every node whose LINE
   *  anchor floats on that run. Uses the census bound by the ecology; leaves `run` as it found it. */
  let census: Float32Array | null = null;
  const occupancy = (room: number, key: number, s: number): number => {
    if (!census) return 0;
    const r0 = run[0], r1 = run[1], r2 = run[2];
    const ids = table.byRoom[room];
    let n = 0;
    for (let k = 0; k < ids.length; k++) {
      const c = census[ids[k] * SPECIES_COUNT + SPECIES.FLOAT];
      if (c > 0 && lineRun(ids[k], s) && run[0] * COLS + run[1] === key) n += c;
    }
    run[0] = r0; run[1] = r1; run[2] = r2;
    return n;
  };

  // carry's running best (no closure per call, PF6)
  let carryHome = -1, carryBest = -1, carryD = Infinity;
  const carryConsider = (node: number, id: number, far: number, s: number) => {
    if (id === node || !isPool(id)) return;
    const cap = poolCap(id, s);
    if (cap <= 0) return;
    const key = run[0] * COLS + run[1];
    if (nodes[id].room === nodes[node].room && key === carryHome) return;   // the same pool: no room there either
    if (census && occupancy(nodes[id].room, key, s) >= cap) return;
    const d = far + Math.abs(nodes[id].tx - nodes[node].tx) + Math.abs(nodes[id].ty - nodes[node].ty);
    if (d < carryD) { carryD = d; carryBest = id; }
  };

  const nav: EcoNav = {
    nodes, table,
    get step() { return present(); },
    sync(step6) {
      if (world.version !== doorVersion) {
        doorVersion = world.version;
        for (let r = 0; r < ROOM_COUNT; r++) buildClasses(r);
        computeAnchors();
        clearAll();
      }
      const s = clampStep(step6);
      if (s === cur) return;
      cur = s;
      clearFields(-1);
      for (let r = 0; r < ROOM_COUNT; r++) { takeSnapshot(r, s); dropRoom(r, s); }
    },
    anchor: (node, body) => anchors[node * BODIES + body],
    anchorPx: (node, body, out) => anchorPx(nav, node, body, out),
    lairs: (species) => lairList[species] ?? NONE,
    roosts: (species) => roostList[species] ?? NONE,
    poolWidth: (node, step6) => poolWidth(node, clampStep(step6)),
    poolCap: (node, step6) => poolCap(node, clampStep(step6)),
    floatCap(room, step6) {
      // each distinct run of open line counts once, however many nodes float on it
      const s = clampStep(step6), ids = table.byRoom[room] ?? NONE;
      let cap = 0;
      for (let k = 0; k < ids.length; k++) {
        if (!isPool(ids[k]) || !lineRun(ids[k], s)) continue;
        const key = run[0] * COLS + run[1], w = (run[2] - run[1] + 1) * TILE;
        let seen = false;
        for (let j = 0; j < k && !seen; j++) seen = isPool(ids[j]) && lineRun(ids[j], s) && run[0] * COLS + run[1] === key;
        if (!seen) cap += Math.floor(w / RAFT.POOL_PX);
      }
      return cap;
    },
    carry(node, step6) {
      if (node < 0 || node >= NN) return -1;
      const s = clampStep(step6), r = nodes[node].room;
      carryHome = lineRun(node, s) ? run[0] * COLS + run[1] : -1;
      carryBest = -1; carryD = Infinity;
      const ids = table.byRoom[r];
      for (let k = 0; k < ids.length; k++) carryConsider(node, ids[k], 0, s);
      for (let k = 0; k < ids.length; k++) {
        const e = ids[k], l = nodes[e].link;
        if (nodes[e].kind !== 'exit' || l < 0) continue;
        const a = anchors[e * BODIES + BODY.LINE], b = anchors[l * BODIES + BODY.LINE];
        if (a < 0 || b < 0 || depthAt(r, a, s) < 0 || depthAt(nodes[l].room, b, s) < 0) continue;   // a water link is wet on both sides
        const nb = table.byRoom[nodes[l].room];
        for (let m = 0; m < nb.length; m++) carryConsider(node, nb[m], 64, s);   // another room only when this one has no room
      }
      return carryBest;
    },
    bindCensus(counts) { census = counts; },
    lineSpan(node, step6, out) {
      if (node < 0 || node >= NN || !lineRun(node, clampStep(step6))) return false;
      out[0] = run[0]; out[1] = run[1]; out[2] = run[2];
      return true;
    },
    depthAt: (r, i, s) => depthAt(r, i, clampStep(s)),
    legalTile: (r, i, body, s) => legalTile(r, i, body, clampStep(s)),
    local: (a, body, s) => local(a, body, clampStep(s)),
    field(room, body, goal) {
      if (!(goal >= 0 && goal < NN && nodes[goal].room === room)) { noField.fill(-1); return noField; }
      const key = (room * BODIES + body) * NN + goal;
      let f = fieldBuf[key];
      if (f && fieldOk[key]) return f;
      if (!f) { f = new Int16Array(N); fieldBuf[key] = f; }
      bfs(room, anchors[goal * BODIES + body], body, present(), f);
      fieldOk[key] = 1;
      fieldLive.push(key);
      return f;
    },
    cost(a, b, body, step6) {
      if (a < 0 || b < 0 || a >= NN || b >= NN) return Infinity;
      if (a === b) return 0;
      return (routeDist[route(a, body, clampStep(step6))] as Float32Array)[b];
    },
    nextHop(a, b, body, step6) {
      if (a < 0 || b < 0 || a >= NN || b >= NN) return -1;
      if (a === b) return b;
      const key = route(a, body, clampStep(step6));
      const dist = routeDist[key] as Float32Array, prev = routePrev[key] as Int16Array;
      if (dist[b] === Infinity) return -1;
      let v = b;
      while (prev[v] !== a && prev[v] >= 0) v = prev[v];
      return prev[v] === a ? v : -1;
    },
    highestNode(room, body, step6) {
      let best = -1, by = Infinity;
      const ids = table.byRoom[room];
      for (let k = 0; k < ids.length; k++) {
        const id = ids[k], t = anchors[id * BODIES + body];
        if (t < 0 || !legalTile(room, t, body, clampStep(step6))) continue;
        const y = Math.floor(t / COLS);
        if (y < by) { by = y; best = id; }
      }
      return best;
    },
    legal(wx, wy, body) {
      const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
      const col = Math.floor(tx / COLS), row = Math.floor(ty / ROWS);
      if (col < 0 || row < 0 || col >= MAP_COLS || row >= 3) return false;
      const r = row * MAP_COLS + col;
      return legalTile(r, (ty - row * ROWS) * COLS + (tx - col * COLS), body, present());
    },
    nearest(wx, wy, body) {
      const col = Math.floor(wx / (COLS * TILE)), row = Math.floor(wy / (ROWS * TILE));
      if (col < 0 || row < 0 || col >= MAP_COLS || row >= 3) return -1;
      const r = row * MAP_COLS + col;
      let best = -1, bd = Infinity;
      const ids = table.byRoom[r];
      for (let k = 0; k < ids.length; k++) {
        const id = ids[k], t = anchors[id * BODIES + body];
        if (t < 0) continue;
        const ax = (roomOx(r) + (t % COLS)) * TILE + 2.5, ay = (roomOy(r) + Math.floor(t / COLS)) * TILE + 2.5;
        const d = (ax - wx) * (ax - wx) + (ay - wy) * (ay - wy);
        if (d < bd) { bd = d; best = id; }
      }
      return best;
    },
    invalidate(room) {
      if (room < 0 || room >= ROOM_COUNT) return;
      const s = present();
      takeSnapshot(room, s);
      dropRoom(room, s);
    },
  };
  return nav;
}

/** World px of a node's anchor for a body (the node's own tile when it has none). Also
 *  `Nav.anchorPx`, which is what species call. */
export function anchorPx(nav: Nav, node: number, body: BodyType, out: Float32Array): void {
  const n = nav.nodes[node];
  const t = nav.anchor(node, body);
  const ox = roomOx(n.room), oy = roomOy(n.room);
  const tx = t >= 0 ? ox + (t % COLS) : n.tx, ty = t >= 0 ? oy + Math.floor(t / COLS) : n.ty;
  out[0] = tx * TILE + 2.5; out[1] = ty * TILE + 2.5;
}

export const isEcoNav = (n: Nav): n is EcoNav => typeof (n as EcoNav).sync === 'function';
