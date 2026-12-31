import type { PlaceId } from '../../core/types';
import type { Dresser } from '../chunk';
import { dressBayshore } from './bayshore';
import { dressCoast } from './coast';
import { dressInner } from './inner';
import { dressTouge } from './touge';

export const PLACES: Record<PlaceId, Dresser> = { bayshore: dressBayshore, inner: dressInner, touge: dressTouge, coast: dressCoast };
