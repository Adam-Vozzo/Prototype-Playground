/** Rooms of the Dyeworks: plain rooms, geometry only. See "How to build a room" in docs/underloom/engine.md. */
import type { Shapes } from '../../types';
import fire from './fire';
import { sluicehead } from './sluice';
import street from './street';
import top from './top';
import vats from './vats';

const shapes: Shapes = { ...top, ...vats, ...fire, ...street, sluicehead };
export default shapes;
