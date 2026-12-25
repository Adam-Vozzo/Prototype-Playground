/** Every foe by kind. */
import type { FoeDef, FoeKind } from '../core/types';
import { boiler, concierge, longlift } from './bosses';
import { chute, clerk, doorman, geyser, linesman, meter, radiator, sweeper, tannoy } from './staff';

export const FOES: Record<FoeKind, FoeDef> = { sweeper, meter, clerk, radiator, doorman, tannoy, chute, geyser, linesman, concierge, boiler, longlift };
