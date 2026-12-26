/** Scenery of the Harness, by room. Runs in the worker. See "How to build a room" in docs/underloom/engine.md. */
import type { Shapes } from '../../types';
import front from './front';
import nave from './nave';
import under from './under';
import upper from './upper';

const shapes: Shapes = { ...front, ...nave, ...under, ...upper };
export default shapes;
