import type { AreaBuilder, Palette } from '../game/types';
import { palettes } from './palettes';
import { build as selvage } from './selvage';
import { build as sampler } from './sampler';

/** The two places built whole on the main thread. Selvage is a room of the world all the same; see world/room.ts. */
export const areas: Record<'selvage' | 'sampler', { build: AreaBuilder; palette: Palette; waiting: string }> = {
  selvage: { build: selvage, palette: palettes.selvage, waiting: 'Lighting the stoves at Selvage…' },
  sampler: { build: sampler, palette: palettes.sampler, waiting: 'Stretching the Sampler on its frame…' },
};
