/** The first trip home from each far end. Match the main road's room seconds. Run with node. */
import { atlas, stages } from './fate-stages.mjs';
import { passable } from '../../../src/prototypes/underloom/fate/choose.ts';
import { timetable } from '../../../src/prototypes/underloom/world/regions/selvage/timetable.ts';

// After which gift or meeting, the short way, and anything done off the main road.
const trips = [
  ['thrums.jawrun', 'provost', 'th-13'],
  ['selvage.cellar', 'row', 'se-stove'],
  ['drifts.blowroom', 'tacking', 'dr-11', '#carder'],
  ['creel.run', 'catch', 'cr-hoist'],
  ['moth.moonroom', 'ladder', 'mo-13'],
  ['harness.court', 'provost', 'ha-14 ha-19'],
  ['cards.lastcard', 'unpick', 'ca-chute'],
  ['dye.redroom', 'dyer', 'dy-16'],
  ['treadles.foot', 'treadler', 'tr-climb'],
  ['roll.core', 'row', 'ro-10'],
  ['crown.roost', 'bias', 'kr-fall'],
  ['reed.hook', 'finisher', 're-7'],
];
const steps = stages();

function home(room, goal, skip, extra) {
  const end = steps.findIndex((s) => s.goal.id === goal),
    { has, events } = steps.slice(end + 1).find((s) => s.legs.length).legs[0],
    inventory = new Set([...has, ...events, extra]),
    used = new Set(steps.slice(0, end + 1).flatMap((s) => s.doors)),
    state = { has: (t) => inventory.has(t), open: (id) => used.has(id) },
    stops = new Set(['selvage.town', 'selvage.berth', ...timetable(state.has).map((s) => s.room)]),
    times = new Map([[room, { time: 0, doors: [] }]]),
    todo = new Set([room]);
  while (todo.size) {
    let r;
    for (const id of todo) if (!r || times.get(id).time < times.get(r).time) r = id;
    todo.delete(r);
    const { time, doors } = times.get(r);
    if (stops.has(r)) return { time, stop: r, doors };
    const site = atlas.rooms.get(r);
    for (const d of site.doors) {
      if (skip.includes(d.id) || !passable(atlas, state, d, r)) continue;
      const to = atlas.across(d, r),
        t = time + (site.plan.secs ?? 20) + (d.kind === 'lift' ? 8 : d.id === 'kr-fall' ? 17 : 0);
      if (t >= (times.get(to)?.time ?? Infinity)) continue;
      todo.add(to);
      times.set(to, { time: t, doors: [...doors, d.id] });
    }
  }
  throw new Error('No way back from ' + room);
}

for (const [room, goal, door, extra] of trips) {
  const long = home(room, goal, door.split(' '), extra), short = home(room, goal, [], extra);
  console.log(room, long.time, long.stop, long.doors.join(' '), '->', short.time, short.stop, short.doors.join(' '));
}
const legs = steps.flatMap((s) => s.legs).filter((l) => atlas.doors.has(l.to)),
  seconds = legs.reduce((t, l) => t + (atlas.rooms.get(l.room).plan.secs ?? 20), 0),
  rooms = new Set([...legs.map((l) => l.room), steps.at(-1).goal.room]).size;
console.log(legs.length, 'doors,', rooms, 'rooms,', legs.length + 1 - rooms, 'return visits,', seconds, 's');
