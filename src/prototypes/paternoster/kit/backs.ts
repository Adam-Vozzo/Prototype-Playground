/** Things carried on the back; they change what soup does. Origin between the shoulder blades, -Z is outwards. */
import type { ItemDef } from '../core/types';
import { ISSUE_BACKS } from './backs-issue';
import { ODD_BACKS } from './backs-odd';

export const BACKS: ItemDef[] = [...ISSUE_BACKS, ...ODD_BACKS];
