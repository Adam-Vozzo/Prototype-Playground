/** Every palette a room can name: the shared ones, and each region's own from regions/<region>/palette.ts (`export default { name: {...} }`). */
import { palettes as shared } from '../areas/palettes';
import type { Palette } from '../game/types';
import type { PlacedRoom } from './atlas';
import { flagTerm } from './need';

const own = import.meta.glob<Record<string, Palette>>('./regions/*/palette.ts', { eager: true, import: 'default' });
export const palettes: Record<string, Palette> = Object.assign({}, ...Object.values(own), shared);
const told = new Set<string>();
/** `flag`: has this event happened? The last entry of the plan's `palettes` whose event has, wins. */
export function paletteOf(room: PlacedRoom, flag: (term: string) => boolean): Palette {
  let name = room.plan.palette ?? room.region.palette;
  for (const [f, other] of Object.entries(room.plan.palettes ?? {})) if (flag(flagTerm(f))) name = other;
  const p = palettes[name];
  if (p) return p;
  if (!told.has(name)) {
    told.add(name);
    console.warn(`underloom: ${room.id} asks for a palette called '${name}', which nobody has mixed yet. Put it in world/regions/${room.region.id}/palette.ts`);
  }
  return room.plan.open ? palettes.sampler : palettes.shaft;
}
