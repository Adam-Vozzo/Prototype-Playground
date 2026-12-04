// STUB(foundation): replace this file
// Owner: terrain bake (assignment 3). `Baker`: step list, `PaintCtx`, solid mask, distance
// field, normals. The stub paints every tile flat in one colour per tile id (solid tiles get a
// darker top and left edge so the grid reads), writes a plain geom and an empty mark, and
// yields progress every 12 rows. Registered painters are kept but not called. Node-safe.
import {
  COLS, FOOD_H, FOOD_W, GEOM, H, LAYER, MAP_COLS, MAX_LIGHT_GROUPS, PAL, ROWS, TILE, TILE_ID, W, WHO,
  type Baker, type LightGroup, type PropPainter, type RoomBake, type RoomDef, type WorldGrid,
} from '../contracts';

const FLAT: Record<number, number> = {
  [TILE_ID.AIR]: PAL[2],        // K2: the back wall, flat
  [TILE_ID.MASONRY]: PAL[5],    // S2
  [TILE_ID.IRON]: PAL[4],       // S1
  [TILE_ID.DOOR]: PAL[15],      // B2
  [TILE_ID.PIPE]: PAL[22],      // V2
  [TILE_ID.GRATE]: PAL[7],      // S4
  [TILE_ID.RUNG]: PAL[11],      // A3
  [TILE_ID.CHAIN]: PAL[10],     // A2
  [TILE_ID.STANDING]: PAL[32],  // W3
  [TILE_ID.BORE]: PAL[1],       // K1
};

/** A blank RoomBake with every layer allocated. Shared by the stub light baker's tests. */
export function emptyBake(room: RoomDef): RoomBake {
  const groups: LightGroup[] = [];
  for (let g = 0; g < MAX_LIGHT_GROUPS; g++) groups.push({ kind: 'pool', side: null, from: -1, weights: [0, 0, 0], solved: false });
  return {
    room: room.id,
    albedo: new Uint8Array(W * H * 4), geom: new Uint8Array(W * H * 4),
    light: new Uint8Array(W * H * 4), mark: new Uint8Array(W * H * 4),
    food: new Uint8Array(MAX_LIGHT_GROUPS * FOOD_W * FOOD_H),
    poolMask: new Uint8Array(W * H),
    groups, sites: [], grateIsAsh: false, shaftShadow: [-3, 3], dirty: 0,
  };
}

export function createBaker(world: WorldGrid, seed: number): Baker {
  void seed;
  const painters = new Map<string, PropPainter>();
  return {
    register(kind, painter) { painters.set(kind, painter); },
    *bake(room: RoomDef) {
      const b = emptyBake(room);
      const otx = (room.index % MAP_COLS) * COLS, oty = Math.floor(room.index / MAP_COLS) * ROWS;
      for (let y = 0; y < H; y++) {
        const ty = Math.floor(y / TILE);
        for (let x = 0; x < W; x++) {
          const tx = Math.floor(x / TILE);
          const id = room.tiles[ty * COLS + tx];
          const solid = world.solid(otx + tx, oty + ty, WHO.PLAYER);
          let rgb = FLAT[id] ?? PAL[0];
          if (solid && (x % TILE === 0 || y % TILE === 0)) rgb = PAL[4];   // S1 grid edge on solids
          const o = (y * W + x) * 4;
          b.albedo[o] = rgb >> 16; b.albedo[o + 1] = (rgb >> 8) & 255; b.albedo[o + 2] = rgb & 255;
          b.albedo[o + 3] = solid ? 0 : 64;
          b.geom[o] = 128; b.geom[o + 1] = 128; b.geom[o + 2] = solid ? 120 : 136;
          b.geom[o + 3] = (solid ? LAYER.SOLID : LAYER.WALL) | GEOM.FLAT;
        }
        if (y % 12 === 11) yield (y + 1) / H;
      }
      b.dirty = 1 | 2 | 8;   // DIRTY.ALBEDO | GEOM | MARK
      return b;
    },
    stampBite(bake, x, y, r) {
      void x; void y; void r;
      bake.dirty |= 8;       // DIRTY.MARK
    },
  };
}
