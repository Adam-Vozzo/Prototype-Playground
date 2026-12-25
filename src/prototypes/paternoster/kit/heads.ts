/** Things worn over the lamp. Origin at the top of the glass. */
import type { ItemDef } from '../core/types';
import { ISSUE_HEADS } from './heads-issue';
import { ODD_HEADS } from './heads-odd';

export const HEADS: ItemDef[] = [...ISSUE_HEADS, ...ODD_HEADS];
