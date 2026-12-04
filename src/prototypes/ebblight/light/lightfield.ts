// STUB(foundation): replace this file
// Owner: light bake (assignment 5). `LightField`: what the senses read. The stub returns the
// ambient floor everywhere plus the player's organ (store index 0) as a plain falloff, with no
// line of sight. The water is passed late (a getter) because the water reads the light field
// for S(x) and is built after it. Node-safe.
import { LIGHT, type CreatureStore, type Ecology, type LightField, type RoomBake, type Water, type WorldGrid } from '../contracts';

export function createLightField(world: WorldGrid, store: CreatureStore, eco: Ecology, water: () => Water | null): LightField {
  void world; void eco;
  const ambient = 0.13 * 0.5;
  let room = -1, bake: RoomBake | null = null;
  const organ = (wx: number, wy: number) => {
    const g = store.glow[0];
    if (!store.alive[0] || g <= 0) return 0;
    const r = 16 + 40 * g;
    const dx = wx - store.x[0], dy = wy - store.y[0];
    const q = 1 - (dx * dx + dy * dy) / (r * r);
    return q > 0 ? q * q * LIGHT.HERO_GAIN : 0;
  };
  return {
    at: (wx, wy) => ambient + organ(wx, wy),
    food: () => 0,
    grate: () => 0,
    line(wx, wy) {
      const w = water();
      if (!w) return 0;
      return Number.isNaN(w.surfaceY(wx, wy)) ? 0 : 0.2;
    },
    attach(r, b) {
      room = r;
      bake = b;
      void room; void bake;
    },
  };
}
