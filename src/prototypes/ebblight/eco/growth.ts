// STUB(foundation): replace this file
// Owner: ecosystem (assignment 10). Biomass, grazing, light-falls, group gains. The stub holds
// every site at full biomass and nothing grows or is eaten. Node-safe.
import { MAX_LIGHT_GROUPS, MAX_SITES, ROOM_COUNT, type Ecology, type SiteDef, type WorldGrid } from '../contracts';

export function createEcology(world: WorldGrid): Ecology {
  void world;
  const biomass = new Float32Array(ROOM_COUNT * MAX_SITES).fill(1);
  const none: readonly SiteDef[] = [];
  return {
    biomass,
    sites: () => none,
    graze: () => 0,
    bite: () => 0,
    groupGain(room, out) { void room; out.fill(1, 0, Math.min(out.length, MAX_LIGHT_GROUPS)); },
    count: () => 0,
    addCount() {},
    meanReserve: () => 0,
    lightFall() {},
    step() {},
  };
}
