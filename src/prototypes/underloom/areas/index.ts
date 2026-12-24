import type { AreaBuilder, AreaId, Palette } from '../game/types';
import { palettes } from './palettes';
import { build as selvage } from './selvage';
import { build as sampler } from './sampler';

export const areas: Record<AreaId, { build: AreaBuilder; palette: Palette; waiting: string }> = {
  selvage: { build: selvage, palette: palettes.selvage, waiting: 'Lighting the stoves at Selvage…' },
  sampler: { build: sampler, palette: palettes.sampler, waiting: 'Stretching the Sampler on its frame…' },
};
