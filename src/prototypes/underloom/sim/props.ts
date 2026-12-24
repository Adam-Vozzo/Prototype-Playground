import type { Entity, Game, V3 } from '../game/types';
import { brazier, drum, ring, target } from './goods/fixed';
import { bell, gauze, lamp } from './goods/hanging';
import { bobbin, crate, jar, lint, spark } from './goods/loose';

export { pickup } from './goods/pickup';
export { board, shelter } from './goods/places';

export type PropKind =
  | 'crate' // stand on it, stack it, burn it
  | 'oil' // jar of lamp oil: breaks, spreads, burns
  | 'water' // jar of water: douses, conducts
  | 'spark' // bulb that shocks when it breaks
  | 'brazier' // standing fire
  | 'gauze' // hanging curtain: hides you, burns, can be cut. `at` is the rod, `drop` its length
  | 'lamp' // hangs on a thread from `at`: cut it down
  | 'drum' // bounces you
  | 'bell' // rings when struck, or plunged; opts.pitch 0 low..1 high. In a frame, or from a hook with `drop`
  | 'bobbin' // rolls and rattles
  | 'lint' // tuft: Nib food, burns fast
  | 'ring' // anchor for the line; `at` is its middle, and it finds its own cord
  | 'target'; // practice dummy: shows damage, never dies

export interface PropOptions {
  yaw?: number;
  size?: number;
  pitch?: number;
  /** Main colour. The detail colour stays. */
  color?: number;
  /** Hanging things: how far below `at` they hang. */
  drop?: number;
  /** Kept as `entity.name`. */
  id?: string;
}
const makers: Record<PropKind, (game: Game, at: V3, opts: PropOptions) => Entity> = {
  crate,
  oil: (g, at, o) => jar(g, 'oil', at, o),
  water: (g, at, o) => jar(g, 'water', at, o),
  spark,
  brazier,
  gauze,
  lamp,
  drum,
  bell,
  bobbin,
  lint,
  ring,
  target,
};
/** Make a thing and put it in the world. `at` is what it stands on, or the hook for things that hang. */
export const prop = (game: Game, kind: PropKind, at: V3, opts: PropOptions = {}): Entity => makers[kind](game, at, opts);
