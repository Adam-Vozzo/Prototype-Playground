// STUB(foundation): replace this file
// Owner: light bake (assignment 5). Ambient map, grate shafts, food-map solver, bleed groups.
// The stub writes a flat ambient (light.r = 0.5 x 196), no shaft, factors 1, and empty food
// maps, then marks every group solved. Node-safe.
import { DIRTY, H, W, type LightBaker, type RoomBake, type RoomDef, type WorldGrid } from '../contracts';

export function createLightBaker(world: WorldGrid): LightBaker {
  void world;
  return {
    *solve(room: RoomDef, bake: RoomBake) {
      void room;
      const L = bake.light;
      for (let i = 0; i < W * H; i++) {
        const o = i * 4;
        L[o] = 98; L[o + 1] = 0; L[o + 2] = 100; L[o + 3] = 255;
        if (i % (W * 30) === W * 30 - 1) yield i / (W * H);
      }
      for (const g of bake.groups) g.solved = true;
      bake.dirty |= DIRTY.LIGHT | DIRTY.FOOD;
    },
    *resolve(room: RoomDef, bake: RoomBake, group: number) {
      void room;
      bake.groups[group].solved = true;
      bake.dirty |= DIRTY.FOOD;
      yield 1;
    },
  };
}
