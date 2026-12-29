import type { Game } from '../game/types';
import { lacks, notions } from '../sim/notions';

/** Tailor's Chalk can already hold a line. Only the extra turn waits for a stitch. */
export function requirement(game: Game, id: string) {
  const n = notions[id], early = lacks(game, id), later = lacks(game, id, true);
  if (later && n.half) return { early: false, effect: n.half.now, note: `${n.half.later}. Requires ${later}.` };
  return { early: !!early, effect: n.effect, note: early ? `Requires ${early}.` : '' };
}
