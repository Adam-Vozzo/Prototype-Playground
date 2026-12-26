import type { AreaBuilder, Palette } from '../game/types';
import { palettes } from './palettes';
import { build as selvage } from './selvage';
import { build as sampler } from './sampler';

/** The places that aren't rooms of the world, and Selvage. Selvage is a room of the world all the same; see world/room.ts. */
export const areas: Record<'selvage' | 'sampler' | 'dream', { build: AreaBuilder; palette: Palette; waiting: string }> = {
  selvage: { build: selvage, palette: palettes.selvage, waiting: 'Lighting the stoves at Selvage…' },
  dream: { build: async (game, m) => (await import('./dream/opening')).opening(game, m), palette: palettes.dream, waiting: 'Threading the needle…' },
  /** For whoever works on the game: `area=sampler` in the address. */
  sampler: { build: sampler, palette: palettes.sampler, waiting: 'Stretching the Sampler on its frame…' },
};
