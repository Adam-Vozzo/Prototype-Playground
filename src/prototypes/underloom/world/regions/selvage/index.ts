/** What moves, lives and can be used in the region, by room. See "How to build a room" in docs/underloom/engine.md. */
import type { Lives } from '../../types';
import { town } from './town.live';

const lives: Lives = { town };
export default lives;
