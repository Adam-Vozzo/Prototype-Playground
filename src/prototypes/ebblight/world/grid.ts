// `WorldGrid`: one tile grid for the whole map (ENGINE.md 2.1 contract 3), doors, `sd()`.
// Owner: world data (assignment 2); round 2 (WD4): the movers builder. Node-safe: no DOM, no
// import.meta, erasable syntax only.
//
// Doors. Each `prop door ... id=<id>` covers `X` tiles. While the door is closed they are DOOR
// (solid to everyone); when it opens they become open tiles in `tiles` itself, so every reader of
// the grid (water fill, nav, light field) sees the opening, and `version` rises. Closing puts DOOR
// back. An open door tile is AIR, or RUNG where it carries on a ladder: the first tile that is not
// this door's, above it and below it in its column, are both rungs or chains (WD4: r22's flap at x
// 39 joins r21's rungs, rows 28-35, to r22's, rows 2-27, so Up does not stop under the open flap).
// A door named by a link but with no prop yet (its room has no file) has a state and no tiles.
// Who. PIPE is open to the player only; BORE to the player and Studs (WHO.SMALL); the creature
// kit's collide() passes `who` straight through, so a Stud body clears a bore and stops at a pipe.
//
// Round 2 (WD4): `GridExt.bakeView` is the same map with every door open, frozen. The bakery
// paints from it (core/sim.ts), so a room's bake no longer depends on when it was baked: a door is
// drawn by world/movers.ts every frame, shut or open, over a bake that shows the opening. Without it
// a door that moved after its room was baked kept its old picture until the next bake.
import {
  COLS, MAP_COLS, ROWS, TILE, TILE_ID, WHO, WORLD_COLS, WORLD_ROWS,
  type Mover, type TileId, type Who, type WorldDef, type WorldGrid,
} from '../contracts';

/** What the sim and the movers need beyond the contract. */
export interface GridExt extends WorldGrid {
  /** The map with every door open (its tiles as `setDoor(id, true)` leaves them), for the bake
   *  only: frozen (`setDoor` does nothing), `version` 0, `doorOpen` true for every door. */
  readonly bakeView: WorldGrid;
}

/** Distances from `sd` are exact up to this many px and clamped to it beyond (sign kept). */
export const SD_MAX = 15;
const SD_REACH = Math.ceil(SD_MAX / TILE) + 1;   // tiles searched around the point
const SD_WIN_R = SD_REACH + 1, SD_WIN = 2 * SD_WIN_R + 1;   // sdGrad's window (round 3)

export function createGrid(def: WorldDef): GridExt {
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
  // What each door tile becomes when its door is open (WD4): a rung where it carries on a ladder.
  const climb = (t: number) => t === TILE_ID.RUNG || t === TILE_ID.CHAIN;
  const doorOpenTile: number[][] = doorTiles.map((list) => list.map((i) => {
    const tx = i % WORLD_COLS;
    let up = i - WORLD_COLS, dn = i + WORLD_COLS;
    while (up >= 0 && list.includes(up)) up -= WORLD_COLS;
    while (dn < tiles.length && list.includes(dn)) dn += WORLD_COLS;
    const above = up >= 0 ? tiles[up] : TILE_ID.MASONRY, below = dn < tiles.length ? tiles[dn] : TILE_ID.MASONRY;
    return tx >= 0 && climb(above) && climb(below) ? TILE_ID.RUNG : TILE_ID.AIR;
  }));
  const paint = (into: Uint8Array, d: number, open: boolean) => {
    const list = doorTiles[d], to = doorOpenTile[d];
    for (let k = 0; k < list.length; k++) into[list[k]] = open ? to[k] : TILE_ID.DOOR;
  };
  for (let d = 0; d < doorIds.length; d++) if (doorState[d]) paint(tiles, d, true);

  const g: GridExt = {
    ...assemble(def, tiles, [], doorIds, doorTiles, (d) => doorState[d]),
    version: 0,
    setDoor(id, open) {
      const d = doorIndex(id);
      if (doorState[d] === open) return;
      doorState[d] = open;
      paint(tiles, d, open);
      g.version++;
    },
    get bakeView(): WorldGrid {
      if (!bakeView) {
        const t = tiles.slice();
        for (let d = 0; d < doorIds.length; d++) paint(t, d, true);
        bakeView = { ...assemble(def, t, [], doorIds, doorTiles, () => true), version: 0, setDoor() { /* frozen */ } };
      }
      return bakeView;
    },
  };
  let bakeView: WorldGrid | null = null;
  return g;
}

/** The read side of a grid over `tiles` (shared by the live grid and its bake view). */
function assemble(
  def: WorldDef, tiles: Uint8Array, movers: Mover[], doorIds: string[], doorTiles: number[][], isOpen: (d: number) => boolean,
): Omit<WorldGrid, 'version' | 'setDoor'> {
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
  // sdGrad's window: the tiles any of its five points can reach (SD_REACH round each, and one more
  // for the half px either way), read once per call
  const sdWin = new Uint8Array(SD_WIN * SD_WIN);
  /** sd() of (wx, wy) with the tiles read from sdWin (corner tx0, ty0): the same loops and sums. */
  const sdIn = (tx0: number, ty0: number, wx: number, wy: number): number => {
    const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
    const inside = sdWin[(ty - ty0) * SD_WIN + tx - tx0];
    let best = SD_MAX * SD_MAX;
    for (let dy = -SD_REACH; dy <= SD_REACH; dy++) {
      const y0 = (ty + dy) * TILE;
      const ey = Math.max(y0 - wy, 0, wy - y0 - TILE);
      const ey2 = ey * ey;
      if (ey2 >= best) continue;
      const row = (ty + dy - ty0) * SD_WIN + tx - tx0;
      for (let dx = -SD_REACH; dx <= SD_REACH; dx++) {
        if (sdWin[row + dx] === inside) continue;
        const x0 = (tx + dx) * TILE;
        const ex = Math.max(x0 - wx, 0, wx - x0 - TILE);
        const d2 = ex * ex + ey2;
        if (d2 < best) best = d2;
      }
    }
    const d = Math.sqrt(best);
    return inside ? -d : d;
  };
  return {
    def, tiles, movers,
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
    sdGrad(wx, wy, who, out) {
      // Round 3 (PF4): sd at (wx, wy) and its two central differences (+-0.5 px), as five sd()
      // calls give them, from one read of the tiles around the point (11 x 11 solid() calls, not
      // 5 x 81). Each value is the same minimum over the same tiles, so the numbers are identical.
      const tx0 = Math.floor(wx / TILE) - SD_WIN_R, ty0 = Math.floor(wy / TILE) - SD_WIN_R;
      for (let j = 0; j < SD_WIN; j++) for (let i = 0; i < SD_WIN; i++) sdWin[j * SD_WIN + i] = solid(tx0 + i, ty0 + j, who) ? 1 : 0;
      out[0] = sdIn(tx0, ty0, wx, wy);
      out[1] = sdIn(tx0, ty0, wx + 0.5, wy) - sdIn(tx0, ty0, wx - 0.5, wy);
      out[2] = sdIn(tx0, ty0, wx, wy + 0.5) - sdIn(tx0, ty0, wx, wy - 0.5);
    },
    doorOpen(id) {
      const d = doorIds.indexOf(id);
      return d >= 0 && isOpen(d);
    },
    doorAt(tx, ty) {
      // round 2 (WD4): which door owns this tile, open or shut (a handful of doors: a scan is fine)
      if (tx < 0 || ty < 0 || tx >= WORLD_COLS || ty >= WORLD_ROWS) return null;
      const i = ty * WORLD_COLS + tx;
      for (let d = 0; d < doorIds.length; d++) if (doorTiles[d].includes(i)) return doorIds[d];
      return null;
    },
  };
}
