/**
 * LOWERED EYES for people from people.ts: a heavy lid half over each eye, its lashes a dark line, the eye still open beneath.
 *
 *   lids(k, 'q', { skin })                 in build, after person(); builds `q.lids`
 *   lower(r, 'q', on)                      every frame, after idle(): down or not; they keep out of the way of a blink
 *
 * For looking down at something held or lying near: bow the head a little too (nod 6–16), the lids alone only look tired. Someone who
 * looks down for the whole loop gets them the same way, with `on` always true. Kings and queens alike; `drop` lowers them further.
 */
import type { Kit, Rig } from '../engine/kit';

export function lids(k: Kit, who: string, o: { skin: number; /** 0 = half closed … 1 = hardly open. */ drop?: number; ink?: number }): string {
  const { skin, drop = 0.3, ink = 0x32202a } = o, d = drop * 0.7;
  return k.clay(`${who}.lids`, { parent: `${who}.skull`, group: who, res: 3.4 }, (c) => c.mirror(() => {
    c.tube([[1.3, 9.35 - d, 5.7], [2.9, 9.55 - d, 5.4], [4.8, 9.15 - d, 3.8]], [0.5, 0.85, 0.5], skin);
    c.tube([[1.2, 8.8 - d, 6.1], [2.9, 8.56 - d, 5.9], [4.9, 8.7 - d, 4.1]], [0.25, 0.4, 0.25], ink);
  }));
}
export function lower(r: Rig, who: string, on: boolean): void { r.show(`${who}.lids`, on); }
