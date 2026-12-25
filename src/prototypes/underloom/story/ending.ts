import { root } from '../game/bus';
import type { Room } from '../world/types';
import { scene, type Props } from './scenes';

/** The last row. Resolves when the credits have gone by, or at once if they'd rather think about it. The world is left as it was. */
export async function ending(room: Room, props: Props = {}): Promise<'hold' | 'finish' | 'tie' | null> {
  const game = root(room.game),
    f = game.save.flags;
  f['end.pick'] = 0;
  await scene(room, 'end.choose', props).play();
  const pick = (['hold', 'finish', 'tie'] as const)[f['end.pick'] - 1];
  f['end.pick'] = 0;
  if (!pick) return null;
  if (!(await scene(room, 'end.' + pick, props).play())) return null;
  game.done('#end');
  // Back to where it could have gone another way.
  await game.go('world', 'reed.hook', { quiet: true, seconds: 2 });
  return pick;
}
