/** The Thread of Fate followed over the plan: goal after goal, and room by room what has to be walked for it, with what one has by then. */
import { Atlas } from '../../../src/prototypes/underloom/world/atlas.ts';
import { regions } from '../../../src/prototypes/underloom/world/plan/index.ts';
import { courses } from '../../../src/prototypes/underloom/fate/choose.ts';
import { readNeed } from '../../../src/prototypes/underloom/world/need.ts';

export const atlas = new Atlas(regions);
/** Where somebody stands who has just been given it: before Quillon, in the town. */
export const FIRST = { room: 'selvage.town', at: 'quillon', has: ['running', '#snarl', '#arrived'] };

export function stages(faults = []) {
  const has = new Set(FIRST.has),
    open = new Set(),
    out = [];
  let { room, at } = FIRST,
    kept;
  const next = () => courses(atlas, { room, has: (t) => has.has(t), open: (d) => open.has(d) }, kept);
  for (let n = 0; n < 60; n++) {
    const all = next();
    if (!all.length) break;
    const { goal, doors, secs } = all[0],
      legs = [],
      leg = (to, more = {}) => legs.push({ room, from: at, to, has: [...has].filter((t) => t[0] !== '#'), events: [...has].filter((t) => t[0] === '#'), ...more });
    kept = goal.id;
    for (const id of doors) {
      const door = atlas.doors.get(id);
      leg(id);
      if (door.kind === 'latch') open.add(id);
      room = atlas.across(door, room);
      at = id;
      const now = next()[0];
      if (now?.goal.id !== goal.id) faults.push(`in ${room}, on the way to ${goal.id}, it turns to ${now?.goal.id ?? 'nothing'}`);
    }
    if (room !== goal.room) faults.push(`${goal.id}: the doors lead to ${room}`);
    const end = Object.values(goal.at)[0];
    if (doors.length) leg(end, { [Object.keys(goal.at)[0]]: true });
    out.push({ goal, doors, secs, legs, others: all.slice(1) });
    // On from the thing itself; the way back is walked from the door one came by, which the nav joins.
    for (const t of readNeed(goal.done)[0]) has.add(t);
  }
  if (!has.has('#end')) faults.push(`it stops in ${room} with ${[...has].join(' ')}`);
  return out;
}
