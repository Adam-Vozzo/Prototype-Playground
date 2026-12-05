// Parses `world/world.map` and `world/rooms/rCR.room` (WORLD.md section 4, with the additions of
// RULINGS R5(e); the exact syntax as implemented is WORLD.md 4.5).
// Owner: world data (assignment 2). Node-safe: no DOM, no import.meta, erasable syntax only.
//
// `parseWorld` throws on the first file that does not parse (the game must not start on bad data).
// `parseWorldReport` never throws: it returns the def it could build and every problem found, for
// the validator tool. A room listed in world.map with no room file yet becomes a solid placeholder
// (`isPlaceholder`); the validator reports it as "no grid in this file".
import {
  COLS, MAP_COLS, MAP_ROWS, ROOM_COUNT, ROWS, TILE_ID,
  type Biome, type ExitDef, type LinkDef, type MarkDef, type MarkKind, type PoolDef, type PropDef,
  type RegionName, type RoomDef, type RoomId, type RoomRole, type Side, type SpanDef, type SpeciesName, type TideParams, type TileId,
  type WorldDef, type WorldSource,
} from '../contracts';

type Weight = 'attract' | 'avoid' | 'forbid';

/* ---------- the legend (WORLD.md 4.2) ---------- */

/** Grid characters that set a tile. Every mark character is AIR (a `f` inside standing water is
 *  STANDING, see `markTile`). */
export const CHAR_TILE: Readonly<Record<string, TileId>> = {
  '#': TILE_ID.MASONRY, 'I': TILE_ID.IRON, 'X': TILE_ID.DOOR, '%': TILE_ID.PIPE, '.': TILE_ID.AIR,
  '=': TILE_ID.GRATE, 'H': TILE_ID.RUNG, '|': TILE_ID.CHAIN, '~': TILE_ID.STANDING, 'O': TILE_ID.BORE,
};
export const CHAR_MARK: Readonly<Record<string, MarkKind>> = {
  '*': 'seam', '+': 'rivet', '!': 'string',
  'd': 'rest', 'p': 'start',
  's': 'home-stud', 'f': 'home-float', 'l': 'home-lintel', 'h': 'home-shutter', 't': 'home-turnkey', 'c': 'home-caisson',
  'r': 'roost-lintel',                // round 2 (R13): the Lintels' roost; `l` is a lair (one Lintel each)
};
export const MARK_CHAR: Readonly<Record<MarkKind, string>> = {
  'seam': '*', 'rivet': '+', 'string': '!', 'rest': 'd', 'start': 'p',
  'home-stud': 's', 'home-float': 'f', 'home-lintel': 'l', 'home-shutter': 'h', 'home-turnkey': 't', 'home-caisson': 'c',
  'roost-lintel': 'r',
};

const BIOMES: readonly Biome[] = ['upper', 'den', 'tidal', 'drowned'];
const ROLES: readonly RoomRole[] = ['hub', 'feeding', 'gauntlet', 'den', 'secret', 'vista'];
const LUTS: readonly RegionName[] = ['dry', 'ash', 'den'];
const SIDES: readonly Side[] = ['N', 'E', 'S', 'W'];
/** Prop kinds of WORLD.md 4.1, the water props of R5(e), `valve` (a den's valve stack, painted by
 *  bake/machines' PROP_PAINTERS under its bare kind) and the `weights` header word, which is not
 *  a prop (it fills RoomDef.weights). */
export const PROP_KINDS: readonly string[] = [
  'machine', 'arch', 'bay', 'pier', 'farhall', 'grille', 'gauge', 'pipe', 'rod', 'chain', 'fg', 'flange',
  'door', 'slit', 'drain', 'pocket', 'valve', 'weights',
];
/** Species a room's `weights` header may name, and the three weights. */
export const WEIGHT_SPECIES: readonly string[] = ['float', 'stud', 'turnkey', 'lintel', 'shutter', 'caisson'];
export const WEIGHT_VALUES: readonly string[] = ['attract', 'avoid', 'forbid'];
/** Layer given to props that are never painted: `drain`, `pocket` (L4 is the water and
 *  is never baked, ENGINE.md 2.1 `LAYER`). */
export const LAYER_UNPAINTED = 4;

/* ---------- ids ---------- */

export const roomIndexOf = (id: RoomId): number => Number(id[2]) * MAP_COLS + Number(id[1]);
export const roomIdOf = (index: number): RoomId => `r${index % MAP_COLS}${Math.floor(index / MAP_COLS)}` as RoomId;
const isRoomId = (s: string): s is RoomId => /^r[0-3][0-2]$/.test(s);

/* ---------- results ---------- */

export interface WorldParse {
  def: WorldDef;
  errors: string[];                 // "file:line: message"
  warnings: string[];
  /** Rooms that have a room file, in map order. The rest are solid placeholders. */
  gridded: RoomId[];
  /** Raw grid rows of each gridded room (36 strings of 64), for tools that draw the map. */
  grids: Partial<Record<RoomId, string[]>>;
}

const placeholders = new WeakSet<RoomDef>();
/** True for a room the world lists but that has no room file yet (all masonry, no exits). */
export function isPlaceholder(room: RoomDef): boolean { return placeholders.has(room); }

/* ---------- small helpers ---------- */

/** Split a header line into words; `"quoted words"` stay one word; `#` starts a comment. */
function words(line: string): string[] {
  const out: string[] = [];
  let i = 0;
  const n = line.length;
  while (i < n) {
    const c = line[i];
    if (c === ' ' || c === '\t') { i++; continue; }
    if (c === '#') break;
    if (c === '"') {
      const j = line.indexOf('"', i + 1);
      const e = j < 0 ? n : j;
      out.push(line.slice(i + 1, e));
      i = e + 1;
      continue;
    }
    let j = i;
    while (j < n && line[j] !== ' ' && line[j] !== '\t') j++;
    out.push(line.slice(i, j));
    i = j;
  }
  return out;
}

const INT = /^-?\d+$/;
const NUM = /^-?\d+(\.\d+)?$/;

/** "a-b" (inclusive) or "a". */
function parseRange(s: string): [number, number] | null {
  const m = /^(\d+)(?:-(\d+))?$/.exec(s);
  if (!m) return null;
  const a = Number(m[1]), b = m[2] === undefined ? a : Number(m[2]);
  return a <= b ? [a, b] : null;
}

/** "x,y" in tiles. */
export function parsePoint(s: string | undefined): [number, number] | null {
  if (!s) return null;
  const m = /^(\d+),(\d+)$/.exec(s);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

/** key=value words; bare words become key "" entries in `flags`. */
function keyValues(ws: readonly string[], args: Record<string, string>, flags: string[], err: (m: string) => void): void {
  for (const w of ws) {
    const k = w.indexOf('=');
    if (k < 0) { flags.push(w); continue; }
    const key = w.slice(0, k), val = w.slice(k + 1);
    if (!key || !val) { err(`bad key=value "${w}"`); continue; }
    if (key in args) err(`"${key}" given twice`);
    args[key] = val;
  }
}

/* ---------- world.map ---------- */

interface MapRoom { id: RoomId; name: string; biome: Biome; role: RoomRole; low: number | null; high: number | 'above' | null; line: number }

interface MapParse {
  rooms: Map<RoomId, MapRoom>;
  links: LinkDef[];
  tide: TideParams;
  start: number;
  dens: WorldDef['dens'][number][];
  secrets: WorldDef['secrets'][number][];
  source: WorldDef['source'] | null;
  spans: SpanDef[];
}

function parseTideRow(s: string, allowAbove: boolean): number | 'above' | null | undefined {
  if (s === '-') return null;
  if (s === 'above' && allowAbove) return 'above';
  if (INT.test(s)) { const v = Number(s); return v >= 0 && v < ROWS ? v : undefined; }
  return undefined;
}

function parseMap(text: string, errors: string[]): MapParse {
  const F = 'world.map';
  const out: MapParse = {
    rooms: new Map(), links: [],
    tide: { period: 270, lowSlack: 45, flood: 90, highSlack: 45, ebb: 90, low: 103, high: 46, slackJitter: 10, knockAt: 35 },
    start: 200, dens: [], secrets: [], source: null, spans: [],
  };
  let sawGrid = false, sawTide = false;
  const lines = text.split(/\r?\n/);
  for (let li = 0; li < lines.length; li++) {
    const ws = words(lines[li]);
    if (ws.length === 0) continue;
    const at = `${F}:${li + 1}`;
    const err = (m: string) => errors.push(`${at}: ${m}`);
    const [key, ...rest] = ws;
    switch (key) {
      case 'grid': {
        sawGrid = true;
        if (rest.length !== 2 || Number(rest[0]) !== MAP_COLS || Number(rest[1]) !== MAP_ROWS) err(`grid must be "grid ${MAP_COLS} ${MAP_ROWS}"`);
        break;
      }
      case 'tide': {
        sawTide = true;
        const args: Record<string, string> = {}, flags: string[] = [];
        keyValues(rest, args, flags, err);
        if (flags.length) err(`tide takes key=value words only (got "${flags.join(' ')}")`);
        const need = ['period', 'phases', 'low', 'high', 'jitter', 'knock', 'start'];
        for (const k of need) if (!(k in args)) err(`tide needs ${k}=`);
        for (const k of Object.keys(args)) if (!need.includes(k)) err(`tide: unknown key "${k}"`);
        const num = (k: string): number => {
          const v = args[k];
          if (v === undefined) return NaN;
          if (!NUM.test(v)) { err(`tide ${k}= is not a number`); return NaN; }
          return Number(v);
        };
        const ph = (args.phases ?? '').split(',');
        if (args.phases !== undefined && (ph.length !== 4 || !ph.every((p) => NUM.test(p)))) err('tide phases= needs four seconds: low slack, flood, high slack, ebb');
        const t = out.tide;
        const period = num('period');
        if (ph.length === 4 && ph.every((p) => NUM.test(p))) {
          [t.lowSlack, t.flood, t.highSlack, t.ebb] = ph.map(Number);
          if (Number.isFinite(period) && Math.abs(t.lowSlack + t.flood + t.highSlack + t.ebb - period) > 1e-9) err(`tide phases sum to ${t.lowSlack + t.flood + t.highSlack + t.ebb}, not period=${period}`);
        }
        if (Number.isFinite(period)) t.period = period;
        const low = num('low'), high = num('high'), jit = num('jitter'), knock = num('knock'), start = num('start');
        if (Number.isFinite(low)) t.low = low;
        if (Number.isFinite(high)) t.high = high;
        if (Number.isFinite(jit)) t.slackJitter = jit;
        if (Number.isFinite(knock)) t.knockAt = knock;
        if (Number.isFinite(start)) out.start = start;
        if (t.high >= t.low) err('tide high= must be a smaller (higher) world row than low=');
        if (t.knockAt < 0 || t.knockAt > t.lowSlack) err('tide knock= must lie inside the low slack');
        if (out.start < 0 || out.start >= t.period) err('tide start= must lie inside the cycle');
        if (t.slackJitter < 0 || t.slackJitter >= Math.min(t.lowSlack, t.highSlack)) err('tide jitter= must be smaller than either slack');
        break;
      }
      case 'room': {
        if (rest.length !== 6) { err('room needs: id "name" biome role low high'); break; }
        const [id, name, biome, role, low, high] = rest;
        if (!isRoomId(id)) { err(`bad room id "${id}"`); break; }
        if (out.rooms.has(id)) { err(`room ${id} listed twice`); break; }
        if (!BIOMES.includes(biome as Biome)) err(`room ${id}: bad biome "${biome}"`);
        if (!ROLES.includes(role as RoomRole)) err(`room ${id}: bad role "${role}"`);
        const lo = parseTideRow(low, false), hi = parseTideRow(high, true);
        if (lo === undefined || lo === 'above') err(`room ${id}: bad low line "${low}"`);
        if (hi === undefined) err(`room ${id}: bad high line "${high}"`);
        out.rooms.set(id, {
          id, name, biome: biome as Biome, role: role as RoomRole,
          low: lo === undefined || lo === 'above' ? null : lo, high: hi === undefined ? null : hi, line: li + 1,
        });
        break;
      }
      case 'link': {
        if (rest.length < 4) { err('link needs: a side b range [flags]'); break; }
        const [a, side, b, range, ...more] = rest;
        if (!isRoomId(a) || !isRoomId(b)) { err('link: bad room id'); break; }
        if (side !== 'E' && side !== 'S') { err('link side must be E or S (b lies east or south of a)'); break; }
        const r = parseRange(range);
        if (!r) { err(`link: bad range "${range}"`); break; }
        const args: Record<string, string> = {}, flags: string[] = [];
        keyValues(more, args, flags, err);
        for (const f of flags) if (f !== 'lintel' && f !== 'secret') err(`link: unknown flag "${f}"`);
        for (const k of Object.keys(args)) if (k !== 'door' && k !== 'opens-from') err(`link: unknown key "${k}"`);
        const of = args['opens-from'];
        if (of !== undefined && !SIDES.includes(of as Side)) err(`link: bad opens-from "${of}"`);
        if ((of !== undefined) !== (args.door !== undefined)) err('link: door= and opens-from= go together');
        out.links.push({
          a, b, side, from: r[0], to: r[1],
          lintel: flags.includes('lintel'), secret: flags.includes('secret'),
          door: args.door ?? null, opensFrom: (of as Side | undefined) ?? null,
        });
        break;
      }
      case 'den': {
        if (rest.length !== 4 || !isRoomId(rest[1]) || !INT.test(rest[2]) || !INT.test(rest[3])) { err('den needs: id room x y'); break; }
        out.dens.push({ id: rest[0], room: rest[1] as RoomId, tx: Number(rest[2]), ty: Number(rest[3]) });
        break;
      }
      case 'secret': {
        if (rest.length !== 3 || !isRoomId(rest[1])) { err('secret needs: id room kind'); break; }
        out.secrets.push({ id: rest[0], room: rest[1] as RoomId, kind: rest[2] });
        break;
      }
      case 'source': {
        if (rest.length !== 2 || !isRoomId(rest[0]) || !SIDES.includes(rest[1] as Side)) { err('source needs: room side'); break; }
        if (out.source) err('source given twice');
        out.source = { room: rest[0] as RoomId, side: rest[1] as Side };
        break;
      }
      case 'span': {
        // Round 2 (R13, "a seam is drawn once"): `span <id> <kind> <layer> <wx> <wy> <w> <h> [key=value ...]`,
        // a prop in WORLD tiles that crosses a room edge. `parseWorldReport` copies it into every room it touches.
        const [id, ...more] = rest;
        if (!id || more.length < 6) { err('span needs: id kind layer wx wy w h [key=value ...]'); break; }
        if (out.spans.some((sp) => sp.id === id)) { err(`span ${id} given twice`); break; }
        if (more[0] === 'drain' || more[0] === 'pocket' || more[0] === 'door') { err(`span: a ${more[0]} belongs to one room`); break; }
        const p = parseProp(more, err, MAP_COLS * COLS, MAP_ROWS * ROWS);
        if (p) out.spans.push({ id, prop: p });
        break;
      }
      default:
        err(`unknown line "${key}"`);
    }
  }
  if (!sawGrid) errors.push(`${F}: no grid line`);
  if (!sawTide) errors.push(`${F}: no tide line`);
  if (!out.source) errors.push(`${F}: no source line`);
  for (let i = 0; i < ROOM_COUNT; i++) if (!out.rooms.has(roomIdOf(i))) errors.push(`${F}: room ${roomIdOf(i)} is not listed`);
  return out;
}

/* ---------- one room file ---------- */

export interface RoomParse {
  room: RoomDef;
  grid: string[];
}

/** The tile a mark character stands for: AIR, except a `f` with standing water beside it, which
 *  floats on that water and is STANDING (WORLD.md 5.3 and 5.4 put `f` inside a `~` run). */
function markTile(row: string, x: number, ch: string): TileId {
  if (ch === 'f' && (row[x - 1] === '~' || row[x + 1] === '~')) return TILE_ID.STANDING;
  return TILE_ID.AIR;
}

export function parseRoom(id: RoomId, text: string, errors: string[], warnings: string[]): RoomParse | null {
  const F = `${id}.room`;
  const index = roomIndexOf(id);
  const room = {
    id, index, col: index % MAP_COLS, row: Math.floor(index / MAP_COLS), name: '',
    biome: 'upper' as Biome, role: 'vista' as RoomRole, lut: 'dry' as RegionName,
    tideLow: null as number | null, tideHigh: null as number | 'above' | null, lag: 0,
    exits: [] as ExitDef[], pools: [] as PoolDef[], props: [] as PropDef[], marks: [] as MarkDef[],
    weights: undefined as Partial<Record<SpeciesName, Weight>> | undefined,
    tiles: new Uint8Array(COLS * ROWS).fill(TILE_ID.MASONRY),
    light: undefined as RoomLight | undefined,   // round 2: the `light` header (a drowned room); see roomLight()
  };
  const seen = new Set<string>();
  const once = (k: string, err: (m: string) => void) => { if (seen.has(k)) err(`"${k}" given twice`); seen.add(k); };
  const lines = text.split(/\r?\n/);
  let li = 0;
  let gridAt = -1;
  for (; li < lines.length; li++) {
    const raw = lines[li];
    const ws = words(raw);
    if (ws.length === 0) continue;
    const at = `${F}:${li + 1}`;
    const err = (m: string) => errors.push(`${at}: ${m}`);
    const [key, ...rest] = ws;
    if (key === 'grid') { gridAt = li + 1; li++; break; }
    switch (key) {
      case 'id':
        once(key, err);
        if (rest[0] !== id) err(`id "${rest[0] ?? ''}" does not match the file name ${id}`);
        break;
      case 'name': {
        once(key, err);
        // The name is the rest of the line up to a comment, quotes optional.
        const m = /^\s*name\s+(.*?)\s*(?:#.*)?$/.exec(raw);
        room.name = (m ? m[1] : rest.join(' ')).replace(/^"(.*)"$/, '$1');
        if (!room.name) err('empty name');
        break;
      }
      case 'biome':
        once(key, err);
        if (!BIOMES.includes(rest[0] as Biome)) err(`bad biome "${rest[0] ?? ''}"`);
        else room.biome = rest[0] as Biome;
        break;
      case 'role':
        once(key, err);
        if (!ROLES.includes(rest[0] as RoomRole)) err(`bad role "${rest[0] ?? ''}"`);
        else room.role = rest[0] as RoomRole;
        break;
      case 'lut':
        once(key, err);
        if (!LUTS.includes(rest[0] as RegionName)) err(`bad lut "${rest[0] ?? ''}"`);
        else room.lut = rest[0] as RegionName;
        break;
      case 'tide': {
        once(key, err);
        if (rest.length !== 2) { err('tide needs: low high'); break; }
        const lo = parseTideRow(rest[0], false), hi = parseTideRow(rest[1], true);
        if (lo === undefined || lo === 'above') err(`bad low line "${rest[0]}"`);
        else room.tideLow = lo;
        if (hi === undefined) err(`bad high line "${rest[1]}"`);
        else room.tideHigh = hi;
        if ((room.tideLow === null) !== (room.tideHigh === null)) err('tide: low and high are both "-" or neither');
        if (typeof room.tideLow === 'number' && typeof room.tideHigh === 'number' && room.tideHigh > room.tideLow) err('tide: the high line is above (a smaller row than) the low line');
        break;
      }
      case 'lag':
        once(key, err);
        if (rest.length !== 1 || !NUM.test(rest[0]) || Number(rest[0]) < 0) err('lag needs seconds >= 0');
        else room.lag = Number(rest[0]);
        break;
      case 'exit': {
        if (rest.length < 2) { err('exit needs: side range [flags]'); break; }
        const [side, range, ...more] = rest;
        if (!SIDES.includes(side as Side)) { err(`exit: bad side "${side}"`); break; }
        const r = parseRange(range);
        const lim = side === 'N' || side === 'S' ? COLS : ROWS;
        if (!r || r[1] >= lim) { err(`exit: bad range "${range}"`); break; }
        const args: Record<string, string> = {}, flags: string[] = [];
        keyValues(more, args, flags, err);
        for (const f of flags) if (f !== 'lintel' && f !== 'secret') err(`exit: unknown flag "${f}"`);
        for (const k of Object.keys(args)) if (k !== 'door') err(`exit: unknown key "${k}"`);
        room.exits.push({ side: side as Side, from: r[0], to: r[1], lintel: flags.includes('lintel'), secret: flags.includes('secret'), door: args.door ?? null });
        break;
      }
      case 'pool': {
        if (rest.length !== 3 || !INT.test(rest[1]) || !INT.test(rest[2])) { err('pool needs: name x y'); break; }
        if (room.pools.some((p) => p.name === rest[0])) err(`pool ${rest[0]} given twice`);
        room.pools.push({ name: rest[0], tx: Number(rest[1]), ty: Number(rest[2]) });
        break;
      }
      case 'weights': {
        once(key, err);
        const args: Record<string, string> = {}, flags: string[] = [];
        keyValues(rest, args, flags, err);
        if (flags.length || rest.length === 0) err('weights takes species=attract|avoid|forbid words');
        for (const [k, v] of Object.entries(args)) {
          if (!WEIGHT_SPECIES.includes(k)) err(`weights: unknown species "${k}"`);
          if (!WEIGHT_VALUES.includes(v)) err(`weights: "${v}" is not attract, avoid or forbid`);
        }
        // RoomDef.weights (RULINGS R5e): species -> attract | avoid | forbid; absent = neutral.
        const wts: Partial<Record<SpeciesName, Weight>> = {};
        for (const [k, v] of Object.entries(args)) {
          if (WEIGHT_SPECIES.includes(k) && WEIGHT_VALUES.includes(v)) wts[k as SpeciesName] = v as Weight;
        }
        room.weights = wts;
        break;
      }
      case 'light': {
        // Round 2 (AD3, lane P's request): the reference whose light a drowned room takes,
        // `light ref-2` (r12) or `light ref-6` (the rest of the drowned row). See roomLight().
        once(key, err);
        if (rest.length !== 1 || !ROOM_LIGHTS.includes(rest[0] as RoomLight)) err(`light needs one of: ${ROOM_LIGHTS.join(', ')}`);
        else if (room.biome !== 'drowned' && seen.has('biome')) err('light: only a drowned room names the reference it takes its light from');
        else room.light = rest[0] as RoomLight;
        break;
      }
      case 'prop': {
        const p = parseProp(rest, err);
        if (p) room.props.push(...splitBars(p, err));
        break;
      }
      default:
        err(`unknown header line "${key}"`);
    }
  }
  for (const k of ['id', 'name', 'biome', 'role', 'lut', 'tide', 'lag']) if (!seen.has(k)) errors.push(`${F}: header has no ${k}`);
  if (gridAt < 0) { errors.push(`${F}: no grid`); return null; }

  // The grid: exactly 36 rows of 64 legend characters, then `end` (rule 1).
  const grid: string[] = [];
  let ended = false;
  for (; li < lines.length; li++) {
    const row = lines[li].replace(/\s+$/, '');
    if (row === 'end') { ended = true; li++; break; }
    grid.push(row);
  }
  if (!ended) errors.push(`${F}: grid has no "end" line`);
  for (; li < lines.length; li++) if (words(lines[li]).length) { errors.push(`${F}:${li + 1}: text after "end"`); break; }
  if (grid.length !== ROWS) errors.push(`${F}:${gridAt + 1}: grid has ${grid.length} rows, not ${ROWS}`);
  for (let y = 0; y < Math.min(grid.length, ROWS); y++) {
    const row = grid[y];
    const at = `${F}:${gridAt + 1 + y}`;
    if (row.length !== COLS) errors.push(`${at}: grid row ${y} has ${row.length} characters, not ${COLS}`);
    for (let x = 0; x < Math.min(row.length, COLS); x++) {
      const ch = row[x];
      const t = CHAR_TILE[ch];
      if (t !== undefined) { room.tiles[y * COLS + x] = t; continue; }
      const m = CHAR_MARK[ch];
      if (m === undefined) { errors.push(`${at}: "${ch}" at (${x},${y}) is not a legend character`); continue; }
      room.tiles[y * COLS + x] = markTile(row, x, ch);
      room.marks.push({ kind: m, tx: x, ty: y });
    }
  }
  void warnings;
  return { room, grid };
}

/** `prop <kind> <layer> <x> <y> <w> <h> [key=value ...]`, or the two water props of R5(e):
 *  `prop drain <x1>,<y1> <x2>,<y2> [key=value ...]` and `prop pocket <x>,<y> line=<row> [key=value ...]`. */
function parseProp(ws: readonly string[], err: (m: string) => void, maxX = COLS, maxY = ROWS): PropDef | null {
  const kind = ws[0];
  if (!kind) { err('prop needs a kind'); return null; }
  if (!PROP_KINDS.includes(kind) || kind === 'weights') err(`prop: unknown kind "${kind}"`);
  const args: Record<string, string> = {}, flags: string[] = [];
  if (kind === 'drain') {
    const a = parsePoint(ws[1]), b = parsePoint(ws[2]);
    if (!a || !b) { err('prop drain needs: x1,y1 x2,y2 (a tile in each pool)'); return null; }
    keyValues(ws.slice(3), args, flags, err);
    if (flags.length) err(`prop drain: unexpected "${flags.join(' ')}"`);
    args.a = `${a[0]},${a[1]}`;
    args.b = `${b[0]},${b[1]}`;
    const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]);
    return { kind, layer: LAYER_UNPAINTED, x, y, w: Math.abs(a[0] - b[0]) + 1, h: Math.abs(a[1] - b[1]) + 1, args };
  }
  if (kind === 'pocket') {
    const a = parsePoint(ws[1]);
    if (!a) { err('prop pocket needs: x,y line=ROW (a tile inside the pocket)'); return null; }
    keyValues(ws.slice(2), args, flags, err);
    if (flags.length) err(`prop pocket: unexpected "${flags.join(' ')}"`);
    if (!args.line || !INT.test(args.line) || Number(args.line) < 0 || Number(args.line) >= ROWS) err('prop pocket needs line=<row 0-35>');
    return { kind, layer: LAYER_UNPAINTED, x: a[0], y: a[1], w: 1, h: 1, args };
  }
  const [, layer, xs, ys, wsz, hs] = ws;
  const lm = /^L?([0-5])$/.exec(layer ?? '');
  if (!lm) { err(`prop ${kind}: bad layer "${layer ?? ''}" (L0 to L5)`); return null; }
  const nums = [xs, ys, wsz, hs];
  if (!nums.every((n) => n !== undefined && INT.test(n))) { err(`prop ${kind}: needs x y w h in tiles`); return null; }
  const [x, y, w, h] = nums.map(Number);
  if (w <= 0 || h <= 0) err(`prop ${kind}: w and h must be positive`);
  if (maxX !== COLS && (x < 0 || y < 0 || x + w > maxX || y + h > maxY)) err(`span ${kind}: its box leaves the map`);
  keyValues(ws.slice(6), args, flags, err);
  if (flags.length) err(`prop ${kind}: unexpected "${flags.join(' ')}"`);
  if (kind === 'machine' && !args.kind) err('prop machine needs kind=<painter>');
  if (kind === 'door' && !args.id) err('prop door needs id=<door id>');
  return { kind, layer: Number(lm[1]), x, y, w, h, args };
}

/** Round 2 (WD1, r10's louvre): `bars=N` on a `grille` is N slots across its box, with masonry
 *  between them, so the roof throws N separate bars of light and not one wedge. The parser writes it
 *  as N grille props, slot i at x + round(i * w / N), round(w / N * open) tiles wide (`open=`, default 0.72;
 *  1 at least, and a tile of masonry between),
 *  each with `bar=i/N` and every other argument of the original. The light bake, the slot the baker
 *  opens and the painter all see N ordinary grilles. Without `bars=` (or bars=1) nothing changes. */
export function splitBars(p: PropDef, err: (m: string) => void): PropDef[] {
  if (p.kind !== 'grille' || p.args.bars === undefined) return [p];
  const n = Number(p.args.bars);
  if (!INT.test(p.args.bars) || n < 1) { err('prop grille: bars=<N> needs a whole number 1 or more'); return [p]; }
  if (n === 1) return [p];
  const open = p.args.open !== undefined ? Number(p.args.open) : 0.72;
  if (!(open > 0 && open < 1)) { err('prop grille: open=<fraction> must lie between 0 and 1'); return [p]; }
  const pitch = p.w / n, sw = Math.max(1, Math.min(Math.ceil(pitch) - 1, Math.round(pitch * open)));
  if (pitch < 2) { err(`prop grille: bars=${n} needs a box ${2 * n} tiles wide or more (it is ${p.w})`); return [p]; }
  const out: PropDef[] = [];
  for (let i = 0; i < n; i++) {
    const args: Record<string, string> = { ...p.args, bar: `${i}/${n}` };
    delete args.bars; delete args.open;
    out.push({ kind: p.kind, layer: p.layer, x: p.x + Math.round(i * pitch), y: p.y, w: sw, h: p.h, args });
  }
  return out;
}

/* ---------- a drowned room's light (round 2) ---------- */

/** The references a drowned room may take its ambient light from (light/lightbake.ts
 *  `drownedStyle`): ref-6 is the drowned row's own, ref-2 is r12's (RULINGS R1), ref-1 the
 *  tidal row's. */
export const ROOM_LIGHTS = ['ref-1', 'ref-2', 'ref-6'] as const;
export type RoomLight = (typeof ROOM_LIGHTS)[number];
// CONTRACT: RoomDef wants `light?: 'ref-1' | 'ref-2' | 'ref-6'` (lane P reads it in
// light/lightbake.ts drownedStyle, which today keeps its own table). Until then the parser sets
// the field on the RoomDef object and this reads it.
/** The `light` header of a room, or null when it has none. */
export function roomLight(room: RoomDef): RoomLight | null {
  return (room as RoomDef & { light?: RoomLight }).light ?? null;
}

/* ---------- the world ---------- */

function placeholderRoom(m: MapRoom | undefined, index: number): RoomDef {
  const id = roomIdOf(index);
  const room: RoomDef = {
    id, index, col: index % MAP_COLS, row: Math.floor(index / MAP_COLS),
    name: m?.name ?? id, biome: m?.biome ?? 'upper', role: m?.role ?? 'vista',
    lut: m?.biome === 'den' ? 'den' : 'dry',
    tideLow: m?.low ?? null, tideHigh: m?.high ?? null, lag: 0,
    exits: [], pools: [], props: [], marks: [],
    tiles: new Uint8Array(COLS * ROWS).fill(TILE_ID.MASONRY),
  };
  placeholders.add(room);
  return room;
}

export function parseWorldReport(src: WorldSource): WorldParse {
  const errors: string[] = [], warnings: string[] = [];
  const map = parseMap(src.map, errors);
  const rooms: RoomDef[] = [];
  const gridded: RoomId[] = [];
  const grids: Partial<Record<RoomId, string[]>> = {};
  for (const key of Object.keys(src.rooms)) {
    if (!isRoomId(key) || roomIndexOf(key) >= ROOM_COUNT) errors.push(`${key}.room: not a room id of the 4 x 3 map`);
  }
  for (let i = 0; i < ROOM_COUNT; i++) {
    const id = roomIdOf(i);
    const text = src.rooms[id];
    const m = map.rooms.get(id);
    if (text === undefined) { rooms.push(placeholderRoom(m, i)); continue; }
    const parsed = parseRoom(id, text, errors, warnings);
    if (!parsed) { rooms.push(placeholderRoom(m, i)); continue; }
    const r = parsed.room;
    gridded.push(id);
    grids[id] = parsed.grid;
    rooms.push(r);
    if (m) {
      const at = `${id}.room`;
      if (r.name !== m.name) errors.push(`${at}: name "${r.name}" differs from world.map "${m.name}"`);
      if (r.biome !== m.biome) errors.push(`${at}: biome ${r.biome} differs from world.map ${m.biome}`);
      if (r.role !== m.role) errors.push(`${at}: role ${r.role} differs from world.map ${m.role}`);
      if (r.tideLow !== m.low || r.tideHigh !== m.high) errors.push(`${at}: tide ${r.tideLow ?? '-'} ${r.tideHigh ?? '-'} differs from world.map ${m.low ?? '-'} ${m.high ?? '-'}`);
    }
  }

  // The start: the one `p` mark in the world.
  const starts: { room: RoomId; tx: number; ty: number }[] = [];
  for (const r of rooms) for (const k of r.marks) if (k.kind === 'start') starts.push({ room: r.id, tx: k.tx, ty: k.ty });
  if (starts.length > 1) errors.push(`world: ${starts.length} player starts (p); there must be one`);
  if (starts.length === 0 && gridded.length > 0) errors.push('world: no player start (p) in any room');
  const s0 = starts[0] ?? { room: gridded[0] ?? ('r00' as RoomId), tx: COLS >> 1, ty: ROWS >> 1 };

  // Round 2 (R13): each span becomes a prop of every gridded room its box touches, in that room's
  // tiles (x or y may be negative, x + w may pass COLS: painters clip), marked `span=<id>`. A `vp=`
  // argument (a far hall's vanishing point) is a world tile too and moves with it.
  for (const sp of map.spans) {
    const p = sp.prop;
    for (const r of rooms) {
      if (isPlaceholder(r)) continue;
      const ox = r.col * COLS, oy = r.row * ROWS;
      if (p.x + p.w <= ox || p.x >= ox + COLS || p.y + p.h <= oy || p.y >= oy + ROWS) continue;
      const args: Record<string, string> = { ...p.args, span: sp.id };
      const vp = parsePoint(p.args.vp);
      if (vp) args.vp = `${vp[0] - ox},${vp[1] - oy}`;
      // Round 2 (WD3): a row argument (an arch's `springing`, a colonnade's `lintel`) is a world row
      // in a span too, so a span may cross a N-S edge and keep one springing line.
      for (const k of ['springing', 'lintel']) {
        if (p.args[k] !== undefined && INT.test(p.args[k])) args[k] = String(Number(p.args[k]) - r.row * ROWS);
      }
      // Round 2 (B4): a pipe's `leak=x,y` joint is a world tile in a span too. Only the room that
      // holds it keeps it (fx/particles.ts drips from it, the pipe painter draws its flange).
      const leak = parsePoint(p.args.leak);
      if (leak) {
        const lx = leak[0] - ox, ly = leak[1] - oy;
        if (lx >= 0 && ly >= 0 && lx < COLS && ly < ROWS) args.leak = `${lx},${ly}`;
        else delete args.leak;
      }
      (r.props as PropDef[]).push({ kind: p.kind, layer: p.layer, x: p.x - ox, y: p.y - oy, w: p.w, h: p.h, args });
    }
  }

  const def: WorldDef = {
    rooms, links: map.links, tide: map.tide, dens: map.dens, secrets: map.secrets,
    source: map.source ?? { room: 'r32', side: 'E' },
    start: { room: s0.room, tx: s0.tx, ty: s0.ty, cycleT: map.start },
    spans: map.spans,
  };
  return { def, errors, warnings, gridded, grids };
}

/** The world for the game and the sim. Throws with every parse error listed. */
export function parseWorld(src: WorldSource): WorldDef {
  const r = parseWorldReport(src);
  if (r.errors.length) throw new Error(`Ebblight world data does not parse:\n  ${r.errors.join('\n  ')}`);
  return r.def;
}
