import * as T from 'three';
import type { AreaBuilder } from '../game/types';
import { palettes } from './palettes';

/**
 * Selvage is a room of the world now: world/regions/selvage. What is left here is a bare deck at its true place, for as long as
 * anything still asks for the old area. `selvage/*` beside this file builds the town, quarter by quarter, for the room.
 */
export const build: AreaBuilder = async (_game, m) => {
  m.box(0, -14.5, -4, 46, 0.5, 94, { tex: 'plank', tint: 0x9a8264 });
  m.lamp(0, -10, 0, 0xffb765, 30, 1);
  const at = (x: number, z: number, yaw: number) => ({ pos: new T.Vector3(x, -13.9, z), yaw });
  return {
    id: 'selvage',
    title: 'Selvage',
    subtitle: 'The edge that does not fray',
    palette: palettes.selvage,
    spawns: { start: at(4, 22, Math.PI), gate: at(2, -30, 0), oakum: at(9.4, -3.4, Math.PI / 2), loft: at(-12, -12, Math.PI), eyelet: at(-16, -40, 0) },
    floor: -30,
    bounds: new T.Box3(new T.Vector3(-24, -20, -52), new T.Vector3(24, 34, 44)),
    calm: 0,
  } as never;
};
