import { itemEntity } from '../../sim/items';
import type { Room } from '../types';

/** One more chance to notice the same page on the way in. Keep its old id,
 * so the original in the side room and the one here share a single pickup. */
export function letter(r: Room, door: string, id: string, what: string, side: number) {
  const { game } = r;
  if (game.save.taken[id]) return;
  const { at: [x, y, z], yaw } = r.doors[door];
  const at = r.p(x + 2.5 * Math.sin(yaw) + side * Math.cos(yaw), y + 0.15, z + 2.5 * Math.cos(yaw) - side * Math.sin(yaw));
  const page = r.add(itemEntity(game, { id, what, kind: 'page' }, at));
  // The other room may still be warm when someone gets the letter there.
  r.off(game.bus.on('item', (e) => {
    if (e.kind === 'page' && e.what === what && game.area.room !== r.id) page.gone = true;
  }));
}
