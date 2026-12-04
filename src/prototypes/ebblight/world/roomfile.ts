// STUB(foundation): replace this file
// Owner: world data (assignment 2). Parses `.room` files and `world.map` (WORLD.md section 4).
// The stub ignores the texts and returns a built-in test world: twelve rooms of solid masonry
// except r11 and r21, two small test rooms joined by an east-west exit on rows 20-29, so the
// walking skeleton has a room cut to cross. Node-safe.
import {
  COLS, MAP_COLS, ROWS, TILE_ID,
  type ExitDef, type LinkDef, type RoomDef, type RoomId, type WorldDef, type WorldSource,
} from '../contracts';

const IDS: RoomId[] = [];
for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) IDS.push(`r${col}${row}` as RoomId);

function solidRoom(index: number): RoomDef {
  const col = index % MAP_COLS, row = Math.floor(index / MAP_COLS);
  return {
    id: IDS[index], index, col, row, name: `Room ${IDS[index]}`,
    biome: row === 0 ? 'upper' : row === 1 ? 'tidal' : 'drowned', role: 'vista', lut: 'dry',
    tideLow: null, tideHigh: null, lag: 0,
    exits: [], pools: [], props: [], marks: [],
    tiles: new Uint8Array(COLS * ROWS).fill(TILE_ID.MASONRY),
  };
}

/** Carve a test room: 2-tile walls, a floor at row 30, a ledge, a grate and an iron block. */
function testRoom(def: RoomDef, side: 'E' | 'W'): void {
  const t = def.tiles;
  const set = (x0: number, y0: number, x1: number, y1: number, id: number) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t[y * COLS + x] = id;
  };
  set(2, 2, COLS - 3, 29, TILE_ID.AIR);                   // the hall
  if (side === 'E') set(COLS - 2, 20, COLS - 1, 29, TILE_ID.AIR);   // east exit
  else set(0, 20, 1, 29, TILE_ID.AIR);                    // west exit
  set(14, 24, 21, 25, TILE_ID.MASONRY);                   // a ledge to jump onto
  set(30, 22, 37, 22, TILE_ID.GRATE);                     // a one-way grate
  set(44, 28, 47, 29, TILE_ID.IRON);                      // an iron step, 2 tiles: jump it
  set(52, 12, 52, 29, TILE_ID.RUNG);                      // a ladder
  set(8, 4, 9, 18, TILE_ID.CHAIN);                        // a chain
}

export function parseWorld(src: WorldSource): WorldDef {
  void src;
  const rooms = IDS.map((_, i) => solidRoom(i));
  const a = rooms[5], b = rooms[6];                      // r11, r21
  a.name = 'Test West';
  b.name = 'Test East';
  testRoom(a, 'E');
  testRoom(b, 'W');
  const exitE: ExitDef = { side: 'E', from: 20, to: 29, lintel: false, secret: false, door: null };
  const exitW: ExitDef = { side: 'W', from: 20, to: 29, lintel: false, secret: false, door: null };
  a.exits = [exitE];
  b.exits = [exitW];
  a.marks = [{ kind: 'start', tx: 10, ty: 29 }];
  const link: LinkDef = { a: 'r11', b: 'r21', side: 'E', from: 20, to: 29, lintel: false, secret: false, door: null, opensFrom: null };
  return {
    rooms,
    links: [link],
    tide: { period: 270, lowSlack: 45, flood: 90, highSlack: 45, ebb: 90, low: 103, high: 46, slackJitter: 10, knockAt: 35 },
    dens: [],
    secrets: [],
    source: { room: 'r32', side: 'E' },
    start: { room: 'r11', tx: 10, ty: 29, cycleT: 200 },
  };
}
