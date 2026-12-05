// `WorldGrid`: one tile grid for the whole map (ENGINE.md 2.1 contract 3), doors, `sd()`.
// Owner: world data (assignment 2). Node-safe: no DOM, no import.meta, erasable syntax only.
//
// Doors. Each `prop door ... id=<id>` covers `X` tiles. While the door is closed they are DOOR
// (solid to everyone); when it opens they become AIR in `tiles` itself, so every reader of the
// grid (water fill, nav, bake) sees the opening, and `version` rises. Closing puts DOOR back.
// A door named by a link but with no prop yet (its room has no file) has a state and no tiles.
// Who. PIPE is open to the player only; BORE to the player and Studs (WHO.SMALL); the creature
// kit's collide() passes `who` straight through, so a Stud body clears a bore and stops at a pipe.
import {
  COLS, MAP_COLS, ROWS, TILE, TILE_ID, WHO, WORLD_COLS, WORLD_ROWS,
  type Mover, type TileId, type Who, type WorldDef, type WorldGrid,
} from '../contracts';

/** Distances from `sd` are exact up to this many px and clamped to it beyond (sign kept). */
export const SD_MAX = 15;
const SD_REACH = Math.ceil(SD_MAX / TILE) + 1;   // tiles searched around the point

export function createGrid(def: WorldDef): WorldGrid {
  const tiles = new Uint8Array(WORLD_COLS * WORLD_ROWS).fill(TILE_ID.MASONRY);
  for (const r of def.rooms) {
    const ox = (r.index % MAP_COLS) * COLS, oy = Math.floor(r.index / MAP_COLS) * ROWS;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) tiles[(oy + y) * WORLD_COLS + ox + x] = r.tiles[y * COLS + x];
  }

  // Door ids, their X tiles (world tile indices) and their state.
  const doorIds: string[] = [];
  const doorTiles: number[][] = [];
  const doorState: boolean[] = [];
  const doorIndex = (id: string): number => {
    let i = doorIds.indexOf(id);
    if (i < 0) { i = doorIds.length; doorIds.push(id); doorTiles.push([]); doorState.push(false); }
    return i;
  };
  for (const l of def.links) if (l.door) doorIndex(l.door);
  for (const r of def.rooms) {
    const ox = (r.index % MAP_COLS) * COLS, oy = Math.floor(r.index / MAP_COLS) * ROWS;
    for (const p of r.props) {
      if (p.kind !== 'door' || !p.args.id) continue;
      const d = doorIndex(p.args.id);
      for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) {
        if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
        const i = (oy + y) * WORLD_COLS + ox + x;
        if (tiles[i] === TILE_ID.DOOR) doorTiles[d].push(i);
      }
      if (p.args.state === 'open') doorState[d] = true;
    }
  }
  for (let d = 0; d < doorIds.length; d++) if (doorState[d]) for (const i of doorTiles[d]) tiles[i] = TILE_ID.AIR;

  const movers: Mover[] = [];

  const tile = (tx: number, ty: number): TileId => {
    if (tx < 0 || ty < 0 || tx >= WORLD_COLS || ty >= WORLD_ROWS) return TILE_ID.MASONRY;
    return tiles[ty * WORLD_COLS + tx] as TileId;
  };
  const solid = (tx: number, ty: number, who: Who): boolean => {
    switch (tile(tx, ty)) {
      case TILE_ID.MASONRY: case TILE_ID.IRON: case TILE_ID.DOOR: return true;
      case TILE_ID.PIPE: return who !== WHO.PLAYER;              // open to the player only
      case TILE_ID.BORE: return who === WHO.ANIMAL;              // open to the player and Studs (WHO.SMALL, RULINGS R5d)
      default: return false;
    }
  };

  const g: WorldGrid = {
    def, tiles, movers, version: 0,
    doors: doorIds,                               // round 2: link doors first, then doors only a prop names (the clack)
    tile,
    solid,
    solidAt: (wx, wy, who) => solid(Math.floor(wx / TILE), Math.floor(wy / TILE), who),
    sd(wx, wy, who) {
      const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
      const inside = solid(tx, ty, who);
      // Squared distance from the point to the nearest tile of the other kind.
      let best = SD_MAX * SD_MAX;
      for (let dy = -SD_REACH; dy <= SD_REACH; dy++) {
        const y0 = (ty + dy) * TILE;
        const ey = Math.max(y0 - wy, 0, wy - y0 - TILE);
        const ey2 = ey * ey;
        if (ey2 >= best) continue;
        for (let dx = -SD_REACH; dx <= SD_REACH; dx++) {
          if (solid(tx + dx, ty + dy, who) === inside) continue;
          const x0 = (tx + dx) * TILE;
          const ex = Math.max(x0 - wx, 0, wx - x0 - TILE);
          const d2 = ex * ex + ey2;
          if (d2 < best) best = d2;
        }
      }
      const d = Math.sqrt(best);
      return inside ? -d : d;
    },
    doorOpen(id) {
      const d = doorIds.indexOf(id);
      return d >= 0 && doorState[d];
    },
    setDoor(id, open) {
      const d = doorIndex(id);
      if (doorState[d] === open) return;
      doorState[d] = open;
      const t = open ? TILE_ID.AIR : TILE_ID.DOOR;
      for (const i of doorTiles[d]) tiles[i] = t;
      g.version++;
    },
    doorAt(tx, ty) {
      // round 2 (WD4): which door owns this tile, open or shut (a handful of doors: a scan is fine)
      if (tx < 0 || ty < 0 || tx >= WORLD_COLS || ty >= WORLD_ROWS) return null;
      const i = ty * WORLD_COLS + tx;
      for (let d = 0; d < doorIds.length; d++) if (doorTiles[d].includes(i)) return doorIds[d];
      return null;
    },
  };
  return g;
}
