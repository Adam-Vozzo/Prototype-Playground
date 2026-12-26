/** Rooms of the Dyeworks: plain rooms, geometry only. See "How to build a room" in docs/underloom/engine.md. */
import type { Shapes } from '../../types';
import fire from './fire';
import { mixing } from './mixing';
import { redroom } from './red';
import { madder } from './roots';
import { weld } from './dish';
import { woad } from './cables';
import { kermeswall } from './chalk';
import { waxworks } from './candle';
import { sluicehead } from './sluice';
import street from './street';
import top from './top';
import { ventfoot } from './vent';

const shapes: Shapes = { ...top, ...fire, ...street, mixing, redroom, sluicehead, ventfoot, madder, weld, woad, waxworks, kermeswall };
export default shapes;
