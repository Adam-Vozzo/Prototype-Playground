/** The Thread of Fate followed over the plan: goal after goal, and room by room what has to be walked for it, with what one has by then. */
import { Atlas } from '../../../src/prototypes/underloom/world/atlas.ts';
import { regions } from '../../../src/prototypes/underloom/world/plan/index.ts';
import { courses, passable } from '../../../src/prototypes/underloom/fate/choose.ts';
import { readNeed } from '../../../src/prototypes/underloom/world/need.ts';

export const atlas = new Atlas(regions);
/** Where somebody stands who has just been given it: before Quillon, in the town. */
export const FIRST = { room: 'selvage.town', at: 'quillon', has: ['running', '#snarl', '#arrived'] };
/** Where there is more than one of the thing: on to these, one after the other, as the room says (`r.todo`). */
const REST = { 'tr-rope': ['tr-rope.2'] };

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
    let end = Object.values(goal.at)[0];
    // The feather is in the nest itself. Walk to it, so the way out starts there too.
    if (doors.length || goal.id === 'bias') leg(end, { [Object.keys(goal.at)[0]]: true });
    for (const more of REST[end] ?? []) {
      at = end;
      leg(more, { thing: true });
      end = more;
    }
    out.push({ goal, doors, secs, legs, others: all.slice(1) });
    // On from the thing itself. A fight or a scene has no one place: from the door one came by.
    if (!('spot' in goal.at)) at = end;
    for (const t of readNeed(goal.done)[0]) has.add(t);
  }
  if (!has.has('#end')) faults.push(`it stops in ${room} with ${[...has].join(' ')}`);
  return out;
}

/**
 * The same for whoever has strayed: at each stage, from every room they can have got to, the way to the door it names. One way to a door is enough,
 * from the door most likely come by; the thread joins it from anywhere. Without those that lie on the road itself.
 */
export function sides() {
  const known = new Set(stages().flatMap((s) => s.legs.map((l) => l.room + l.to))),
    out = [];
  for (const { goal, legs } of stages()) {
    if (!legs.length) continue;
    // The sluice comes in above the opposite rope. Either one may have been cut on an earlier visit.
    if (goal.id === 'left' || goal.id === 'right') {
      const { has, events } = legs[0], room = 'treadles.left';
      if (goal.id === 'left') {
        for (const [from, to] of [['dy-sluice', 'tr-rope.2'], ['dy-sluice', 'tr-rope'], ['tr-6', 'tr-rope.2'], ['tr-rope.2', 'tr-rope']])
          out.push({ room, from, to, has, events, thing: true });
        out.push({ room: 'treadles.divingbell', from: 'tr-3', to: 'tr-4', has, events });
      } else {
        for (const from of ['dy-sluice', 'tr-rope']) out.push({ room, from, to: 'tr-6', has, events });
      }
    }
    const { has, events } = legs[0],
      own = new Set([...has, ...events]),
      s = { has: (t) => own.has(t), open: () => false },
      seen = new Map([[FIRST.room, null]]);
    for (const [r] of seen)
      for (const d of atlas.rooms.get(r).doors) {
        const to = atlas.across(d, r);
        if (passable(atlas, s, d, r) && atlas.rooms.has(to) && !seen.has(to)) seen.set(to, d.id);
      }
    for (const [room, by] of seen) {
      const c = courses(atlas, { ...s, room }, goal.id)[0];
      if (!c?.doors.length || known.has(room + c.doors[0])) continue;
      const others = atlas.rooms.get(room).doors.filter((d) => d.id !== c.doors[0] && passable(atlas, s, d, atlas.across(d, room))),
        from = by && by !== c.doors[0] ? by : others[0]?.id;
      known.add(room + c.doors[0]);
      // The only door there is: in by it, and out again. Whoever stands anywhere in the room finds that by the map.
      if (from) out.push({ room, from, to: c.doors[0], has, events });
    }
  }
  return out;
}

/**
 * What only "Go back for them" asks for (src/prototypes/underloom/fate/back.ts), with everything beaten: from the town and from each of the places it can send one
 * to, on to every other, and to the last row. `flags`: with these in the save there is only this one still missing. Without what is on the road itself. The one end
 * that is no door is gone to as ways/fate.js says. checks/corners.js plays it through once.
 */
const CORNERS = {
  farthing: [['moth.farthing']],
  pim: [['crown.loft']],
  sixth: [['drifts.walk', null, 'back.sixth']],
  murrey: [['dye.tidemark'], ['dye.redroom', 'tide']],
  provost: [['harness.stopped'], ['harness.court', 'stopped']],
  treadler: [['treadles.lowroad'], ['treadles.foot', 'lowroad']],
  reader: [['cards.misfile'], ['cards.reading', 'misfile']],
  '': [['reed.hook'], ['harness.moorhead', null, 'back']],
};
const held = (c) => (c === 'pim' ? 'pim.down' : c === 'sixth' ? 'sixth.home' : 'forgiven.' + c);
export function backs() {
  const last = stages().at(-1).legs[0],
    events = [...new Set([...last.events, '#finisher'])],
    known = new Set(entries().map((l) => [l.room, l.from, l.to].join())),
    out = [],
    from = [FIRST.room, ...Object.values(CORNERS).flatMap((all) => all.map(([room]) => room))].filter((r) => r !== 'reed.hook');
  for (const [corner, all] of Object.entries(CORNERS))
    for (const [goal, page, end] of all) {
      const flags = { 'end.back': 1, ...Object.fromEntries(Object.keys(CORNERS).filter((c) => c && c !== corner && c !== 'farthing').map((c) => [held(c), 1])), ...(page && { ['page:' + page]: 1 }) },
        had = corner === 'farthing' ? events : [...events, '#farthing'],
        has = (t) => last.has.includes(t) || had.includes(t),
        add = (leg) => {
          const key = [leg.room, leg.from, leg.to].join();
          if (!known.has(key)) known.add(key), out.push({ ...leg, has: last.has, events: had, flags, goal: 'back.' + corner });
        };
      for (const start of from) {
        const [c] = courses(atlas, { room: start, has, open: () => false }, undefined, [{ id: 'back', room: goal, done: '#corner', at: { thing: '' } }]);
        if (!c) throw new Error(`there is no road from ${start} to ${goal}`);
        let room = start,
          by = null;
        for (const door of c.doors) {
          // From where it began one hasn't come by any door: the one that is nearest in the plan will do.
          const came = by ?? atlas.rooms.get(room).doors.find((d) => d.id !== door && passable(atlas, { has, open: () => false }, d, atlas.across(d, room)))?.id ?? door;
          add({ room, from: came, to: door });
          room = atlas.across(atlas.doors.get(door), room);
          by = door;
        }
        if (end && by) add({ room, from: by, to: end });
      }
    }
  return out;
}

/**
 * The rooms of the road by every door somebody can really have come in by at that stage, and not only by the road's own: people wander. One of each room, door
 * and way on, in the first state it comes up in.
 */
export function entries() {
  const known = new Set(),
    out = [];
  stages().forEach(({ goal, legs }, n) => {
    for (const [i, leg] of legs.entries()) {
      const own = new Set([...leg.has, ...leg.events]),
        s = { has: (t) => own.has(t), open: () => false },
        seen = new Set([FIRST.room]);
      for (const r of seen)
        for (const d of atlas.rooms.get(r).doors) {
          const to = atlas.across(d, r);
          if (passable(atlas, s, d, r) && atlas.rooms.has(to)) seen.add(to);
        }
      for (const d of atlas.rooms.get(leg.room).doors) {
        const before = atlas.across(d, leg.room);
        // From where the road starts one hasn't come anywhere yet.
        if (!seen.has(before) || !passable(atlas, s, d, before) || known.has([leg.room, d.id, leg.to].join())) continue;
        known.add([leg.room, d.id, leg.to].join());
        out.push({ ...leg, from: d.id, stage: n, step: i, goal: goal.id, own: d.id === leg.from });
      }
    }
  });
  return out;
}
