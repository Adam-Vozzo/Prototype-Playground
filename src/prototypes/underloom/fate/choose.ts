/**
 * Which goal, and which door on the way to it. Rooms, doors and what the player has, nothing else, so tools/ asks the same questions
 * (tools/underloom/plan/fate.mjs). Import only what plain Node can read.
 */
import type { Atlas } from '../world/atlas';
import type { DoorPlan } from '../world/types';
import { met, readNeed } from '../world/need.ts';
import { goals, type Goal } from './goals.ts';

export interface Standing {
  room: string;
  /** Has the player this stitch or key, or has this '#flag' happened? */
  has: (term: string) => boolean;
  /** Has this latch been opened? */
  open: (door: string) => boolean;
}
export interface Course {
  goal: Goal;
  /** Doors to go through from here, in order; empty in the goal's own room. */
  doors: string[];
  /** Seconds, about. */
  secs: number;
}
/** Seconds for a room that doesn't say, and more for a lift. */
const CROSS = 20,
  RIDE = 8,
  /** A step that can't be taken back is taken only if there is no other within this. */
  ONEWAY = 600,
  /** So much nearer has a goal to be to go before the one in front of it, for every place it is behind. */
  PLACE = 240,
  /** And so much nearer before a goal that has been set is dropped for it. */
  LOYAL = 180;

/**
 * Seconds more for a door that is a hard way to go for somebody new, though a short one: the thread shows the road one enjoys. By the door, and
 * the room it is gone through from.
 */
const STEEP: Record<string, Record<string, number>> = {
  // Back up the Long Drop takes longer than going on through the door at the water's edge.
  'th-17': { 'thrums.landing': 35 },
  // Up a seam of the Gallery hold by hold, out over the lip of the goods chute, and seventeen metres down. The bobbin hoist goes there from under the town.
  'cr-thrums': { 'thrums.gallery': 240 },
};

export function passable(atlas: Atlas, s: Pick<Standing, 'has' | 'open'>, door: DoorPlan, from: string) {
  // Earlier saves could open the arm with the Core alone. An open seal stays open.
  if (door.id === 'kr-10' && s.open(door.id)) return true;
  const need = atlas.need(door, from);
  if (!need?.some((all) => all.every(s.has))) return false;
  return door.kind !== 'latch' || door.from === from || s.open(door.id);
}

/** Shortest times from a room to everywhere, and the door each room is come to by. */
function roads(atlas: Atlas, s: Standing) {
  const secs = new Map([[s.room, 0]]),
    by = new Map<string, { from: string; door: string }>(),
    todo = new Set([s.room]);
  while (todo.size) {
    let room = '';
    for (const r of todo) if (!room || secs.get(r)! < secs.get(room)!) room = r;
    todo.delete(room);
    const { plan, doors } = atlas.rooms.get(room)!,
      cross = (plan.secs ?? CROSS) / (room === s.room ? 2 : 1);
    for (const door of doors) {
      if (!passable(atlas, s, door, room)) continue;
      const to = atlas.across(door, room);
      if (!atlas.rooms.has(to)) continue;
      // Its own latch is open behind whoever comes through it.
      const back = passable(atlas, { has: s.has, open: (d) => d === door.id || s.open(d) }, door, to),
        // The chute lands beside the working lift. The side flap to the Racks is still a detour.
        ride = door.id === 'ca-waste' && s.has('unpick'),
        // Until the moon latch is lifted, show the new climb home from the gift. The Beds remain open.
        home = room === s.room && room === 'moth.casemakers' && door.id === 'mo-5' && s.has('ladder') && !s.open('mo-13') ? 50 : 0,
        t = secs.get(room)! + home + cross + (door.kind === 'lift' ? RIDE : 0) + (back || ride ? 0 : ONEWAY) + (STEEP[door.id]?.[room] ?? 0);
      if (t >= (secs.get(to) ?? Infinity)) continue;
      secs.set(to, t);
      by.set(to, { from: room, door: door.id });
      todo.add(to);
    }
  }
  return { secs, by };
}
/** Can one get from `room` to `to`? */
function leads(atlas: Atlas, s: Standing, to: string) {
  const seen = new Set([s.room]);
  for (const r of seen) for (const d of atlas.rooms.get(r)!.doors) if (passable(atlas, s, d, r)) seen.add(atlas.across(d, r));
  return seen.has(to);
}
/** Where everybody can always go on from. */
const HOME = 'selvage.town';

/** All that could be done now, the best first. `kept`: the goal that was set the last time. `list`: other goals than the road's, and then only how far they are counts. */
export function courses(atlas: Atlas, s: Standing, kept?: string, list?: Goal[]): Course[] {
  const { secs, by } = roads(atlas, s),
    found: (Course & { weight: number })[] = [];
  let place = 0;
  for (const goal of list ?? goals) {
    if (met(goal.done, s.has) || !met(goal.needs, s.has) || !secs.has(goal.room)) continue;
    if ((goal.id === 'kite' || goal.id === 'bias') && (s.has('#finisher') || s.open('kr-10') || s.room === 'crown.swordarm' || s.room.startsWith('reed.'))) continue;
    // Whoever has done it must be able to come away again. Not so the last road of all.
    const after = new Set(readNeed(goal.done).flat());
    if (!goal.room.startsWith('reed.') && !leads(atlas, { ...s, room: goal.room, has: (t) => after.has(t) || s.has(t) }, HOME)) continue;
    const doors: string[] = [];
    for (let r = goal.room; r !== s.room; r = by.get(r)!.from) doors.unshift(by.get(r)!.door);
    const t = secs.get(goal.room)!;
    found.push({ goal, doors, secs: t, weight: t + (list ? 0 : PLACE * place++) - (goal.id === kept ? LOYAL : 0) });
  }
  return found.sort((a, b) => a.weight - b.weight);
}
