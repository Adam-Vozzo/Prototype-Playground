// STUB(foundation): replace this file
// Owner: world data (assignment 2). `WorldGrid`: one tile grid for the whole map, doors, `sd()`.
// The stub is usable: it stitches the rooms' tiles into the world grid, keeps door states and
// answers collision; `sd` is a coarse search over nearby tiles. Node-safe.
import {
  COLS, MAP_COLS, ROWS, TILE, TILE_ID, WHO, WORLD_COLS, WORLD_ROWS,
  type Mover, type TileId, type Who, type WorldDef, type WorldGrid,
} from '../contracts';

export function createGrid(def: WorldDef): WorldGrid {
  const tiles = new Uint8Array(WORLD_COLS * WORLD_ROWS).fill(TILE_ID.MASONRY);
  for (const r of def.rooms) {
    const ox = (r.index % MAP_COLS) * COLS, oy = Math.floor(r.index / MAP_COLS) * ROWS;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) tiles[(oy + y) * WORLD_COLS + ox + x] = r.tiles[y * COLS + x];
  }
  const doors = new Map<string, boolean>();
  for (const l of def.links) if (l.door) doors.set(l.door, false);
  const movers: Mover[] = [];

  const tile = (tx: number, ty: number): TileId => {
    if (tx < 0 || ty < 0 || tx >= WORLD_COLS || ty >= WORLD_ROWS) return TILE_ID.MASONRY;
    return tiles[ty * WORLD_COLS + tx] as TileId;
  };
  const solid = (tx: number, ty: number, who: Who): boolean => {
    const t = tile(tx, ty);
    switch (t) {
      case TILE_ID.MASONRY: case TILE_ID.IRON: case TILE_ID.DOOR: return true;   // stub: every door closed
      case TILE_ID.PIPE: case TILE_ID.BORE: return who === WHO.ANIMAL;
      default: return false;
    }
  };
  const g: WorldGrid = {
    def, tiles, movers, version: 0,
    tile,
    solid,
    solidAt: (wx, wy, who) => solid(Math.floor(wx / TILE), Math.floor(wy / TILE), who),
    sd(wx, wy, who) {
      const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
      const inside = solid(tx, ty, who);
      let best = 15;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        if (solid(tx + dx, ty + dy, who) === inside) continue;
        const x0 = (tx + dx) * TILE, y0 = (ty + dy) * TILE;
        const ex = Math.max(x0 - wx, 0, wx - x0 - TILE), ey = Math.max(y0 - wy, 0, wy - y0 - TILE);
        best = Math.min(best, Math.sqrt(ex * ex + ey * ey));
      }
      return inside ? -best : best;
    },
    doorOpen: (id) => doors.get(id) ?? false,
    setDoor(id, open) {
      if (doors.get(id) === open) return;
      doors.set(id, open);
      g.version++;
    },
  };
  return g;
}
