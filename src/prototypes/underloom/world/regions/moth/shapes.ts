/** What stands in Mothwood, by room. The hillside itself is in wood.ts; see "How to build a room" in docs/underloom/engine.md. */
import type { Shapes } from '../../types';
import { high } from './high';
import { low } from './low';

const shapes: Shapes = { ...low, ...high };
export default shapes;
