/** Finds the `shape` half of a room. Each region's file is loaded when the first of its rooms is wanted. */
import { regions } from './plan';
import proof from './plan/proof';
import { Atlas } from './atlas';
import { palettes } from '../areas/palettes';
import { DREAMT, shapeRoom, type Shaped } from './bake';
import { paletteOf } from './palettes';
import type { Shape, Shapes } from './types';

const files = import.meta.glob<{ default: Shapes }>('./regions/*/shapes.ts');
/** The proof region is always known here; whether it is in the world is for the game to say. */
export const atlas = new Atlas([...regions, proof]);

/** `flags`: the events that have happened. `blind`: only what is solid. */
export async function* makeShape(id: string, flags: string[] = [], blind = false): AsyncGenerator<number, Shaped> {
  const [region, room] = id.split('.'),
    load = files[`./regions/${region}/shapes.ts`];
  let shape: Shape | null = null,
    lost: string | undefined;
  try {
    if (load) shape = (await load()).default[room] ?? null;
  } catch (e) {
    lost = `regions/${region}/shapes.ts will not load. ${e instanceof Error ? (e.stack ?? e.message) : e}`;
  }
  const placed = atlas.rooms.get(id)!,
    now = new Set(flags),
    asked: Record<string, boolean> = {},
    s = yield* shapeRoom(atlas, id, shape, now.has(DREAMT) ? palettes.dream : paletteOf(placed, (f) => (asked[f] = now.has(f))), now, blind);
  Object.assign(s.asked, asked);
  if (lost) s.broken = lost;
  return s;
}
