/** Legs decide how you dodge. See hero/frame.ts for the two ways to build them. */
import type { ItemDef } from '../core/types';
import { ODD_LEGS } from './legs-odd';
import { ISSUE_LEGS } from './legs-issue';

export const LEGS: ItemDef[] = [...ISSUE_LEGS, ...ODD_LEGS];
