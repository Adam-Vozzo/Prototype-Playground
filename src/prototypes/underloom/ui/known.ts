/**
 * What the hero knows of the world, as opposed to what is there: rooms walked or told of, doors noticed, things seen and left,
 * people met, pins stuck in. The map draws this and nothing else. Kept in `save.map`, which only this file writes.
 */
import * as T from 'three';
import type { Entity, Game } from '../game/types';
import { focusOf } from '../game/registry';
import { web } from '../fauna/web';
import { Atlas } from '../world/atlas';
import { regions } from '../world/plan';
import { readNeed } from '../world/need';
import { stitches } from '../world/plan/stitches';
import { released } from '../world/regions/selvage/timetable';
import type { DoorPlan, P3, RoomPlan } from '../world/types';

export type PinShape = 'ball' | 'square' | 'bow' | 'cross';
export const PINS = 6;
export interface MapPin {
  room: string;
  at: P3;
  shape: PinShape;
}
export interface Change {
  id: string;
  room: string;
  line: string;
  picture: 'shuttle' | 'hoist' | 'pumps' | 'water';
  /** A precise destination within the room, and the thing to look at if near. World coordinates. */
  at?: P3;
  focus?: P3;
}
export interface Opening extends Change {
  shown?: boolean;
  visited?: boolean;
}
export interface MapSave {
  changes?: Record<string, Opening>;
  /** 1 told of by a map board, 2 walked in. */
  rooms: Record<string, 1 | 2>;
  /** 1 seen, 2 came up to it and it would not have you, 3 been through. */
  doors: Record<string, 1 | 2 | 3>;
  /** Planned things seen, and where: items, beds. */
  items: Record<string, P3>;
  /** Who, by kind: the room they were last in and where. */
  people: Record<string, { room: string; at: P3; name: string }>;
  pins: MapPin[];
  /** Doors gone through since the last bed, newest last. */
  trail: string[];
  /** The logbook's: animals seen near enough to tell what they were, engravings by entry (ui/plate.ts), and entries that have been opened. */
  animals?: Record<string, 1>;
  plates?: Record<string, string>;
  read?: Record<string, 1>;
  /** Regions whose card has been shown, so that the next time it can be a small one. */
  titled?: Record<string, 1>;
}
export type DoorStand =
  | 'been' // you have been through it
  | 'loose' // seen, and nobody has tried it yet: a loose end
  | 'stopped'; // you stood in front of it and could not go on

const fresh = (): MapSave => ({ rooms: {}, doors: {}, items: {}, people: {}, pins: [], trail: [] });

let shared: Atlas | null = null;
/** The world's rooms and doors. The game's own when it has one, or the plan's. */
export const atlasOf = (game: Game): Atlas => (game.world as { atlas?: Atlas } | null)?.atlas ?? (shared ??= new Atlas(regions));
/** The room the hero is in, by its full id. */
export function hereOf(game: Game): string | null {
  const a = game.area;
  return a?.room ?? (a?.id === 'selvage' ? 'selvage.town' : null);
}
/** The hero's place on the map, and only if the ground they stand on is the map's ground. */
export function standing(game: Game): P3 | null {
  if (!game.area?.room) return null;
  const p = game.player.pos;
  return [p.x, p.y, p.z];
}
export function knownOf(game: Game): MapSave {
  return (game.save.map ??= fresh());
}
/** Announce once, even when the room is built again. A room we've been to can change too. */
export function changed(game: Game, change: Change) {
  const map = knownOf(game), changes = (map.changes ??= {});
  changes[change.id] ??= { ...change };
  map.rooms[change.room] ??= 1;
}
export const been = (m: MapSave, room: string) => m.rooms[room] === 2;

/** Only describe a way the hero can actually take. A flag alone is not a new skill. */
export function leftBehind(game: Game, room: string) {
  const m = knownOf(game);
  if (!been(m, room)) return [];
  const found = [];
  for (const item of atlasOf(game).rooms.get(room)?.plan.items ?? []) {
    const at = m.items[item.id];
    if (!at || game.save.taken?.[item.id]) continue;
    const road = readNeed(item.needs).find((all) =>
      all.some((id) => stitches[id]) && all.every((id) => stitches[id] ? game.player.stitches.has(id) : game.player.has(id)));
    const withWhat = road?.filter((id) => stitches[id]).map((id) => stitches[id].name.replace(/^The /, 'the ')).join(' and ');
    found.push({ at, kind: item.kind, withWhat });
  }
  return found;
}

/** How a door stands, or null if it hasn't been noticed. */
export function stand(m: MapSave, d: DoorPlan): DoorStand | null {
  const v = m.doors[d.id];
  if (!v) return null;
  // the foot of a drop is no way on
  if (d.kind === 'drop' && v !== 3 && !been(m, d.a)) return null;
  if (v === 3) return 'been';
  // walked in from the other side, or round: nothing is left to find out about it
  if (v === 2) return 'stopped';
  return been(m, d.a) && been(m, d.b) ? 'been' : 'loose';
}
/** What a door looks like from the side you saw it. Never what would open it. */
export function looks(d: DoorPlan, how: DoorStand): string {
  if (d.looks) return d.looks;
  if (d.kind === 'arch') return 'An open archway.';
  if (d.kind === 'shutter') return 'A shutter of split reed.';
  if (d.kind === 'lift') return 'A lift on two cords.';
  if (d.kind === 'drop') return 'A drop, and no way back up it.';
  if (d.kind === 'latch') return how === 'stopped' ? 'Latched on the other side.' : 'A latch, lifted.';
  return how === 'been' ? 'It was shut fast once.' : 'Shut fast.';
}

/** A map board has been read: everything in the region that isn't known already, in outline. Returns the rooms that are new. */
export function tell(game: Game, region: string): string[] {
  const m = knownOf(game),
    fresh: string[] = [];
  for (const r of atlasOf(game).rooms.values())
    // what is hidden on purpose stays off the board
    if (r.region.id === region && r.plan.role !== 'secret' && !m.rooms[r.id]) {
      m.rooms[r.id] = 1;
      fresh.push(r.id);
    }
  return fresh;
}

const planned = (r: RoomPlan | undefined, id: string) => !!r && (r.bed === id || !!r.items?.some((i) => i.id === id));
const SEE = 24, // metres at which a door or a thing counts as noticed
  TRY = 3.6; // and at which it counts as having been stood in front of

/** Keeps `save.map` true as the hero goes about. */
export function makeKnown(game: Game) {
  const at = new T.Vector3(),
    eye = new T.Vector3(),
    v = new T.Vector3();
  let wait = 0,
    was: string | null = null,
    /** Rooms and doors learned since the map was last looked at. */
    news = new Set<string>();
  const inView = (p: T.Vector3) => {
    v.copy(p).project(game.camera);
    return v.z < 1 && Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.94;
  };
  /** Nothing solid between, give or take the frame the thing is set in. */
  const clear = (p: T.Vector3, slack: number) => {
    eye.copy(game.player.pos).setY(game.player.pos.y + 1.2);
    const far = eye.distanceTo(p);
    if (far < slack) return true;
    v.subVectors(p, eye).normalize();
    const wall = game.solids.ray(eye, v, far);
    return !wall || wall.distance > far - slack;
  };

  function enter(room: string) {
    const m = knownOf(game),
      atlas = atlasOf(game);
    if (m.rooms[room] !== 2) {
      m.rooms[room] = 2;
      news.add(room);
    }
    const from = was;
    was = room;
    if (!from || from === room) return;
    const door = atlas.rooms.get(from)?.doors.find((d) => atlas.across(d, from) === room);
    if (!door) {
      m.trail = []; // carried off, or woke up somewhere else
      return;
    }
    m.doors[door.id] = 3;
    // back the way you came winds the thread in again
    if (m.trail.at(-1) === door.id) m.trail.pop();
    else m.trail.push(door.id);
    if (m.trail.length > 40) m.trail.shift();
  }

  const offs = [
    game.bus.on('flag', ({ flag }) => {
      if (released(flag)) changed(game, { id: 'shuttle', room: 'selvage.berth', picture: 'shuttle', line: 'One giant let go. The shuttle runs from the Berth in Selvage.' });
      // The drain can clear locally or in Pim's scene while the hero is still up in the Crown.
      if (flag === '#drained') changed(game, {
        id: 'drained', room: 'selvage.town', at: atlasOf(game).rooms.get('selvage.town')?.plan.at,
        picture: 'water', line: 'The water has gone down. You can cross the square again.',
      });
    }),
    game.bus.on('sleep', () => (knownOf(game).trail = [])),
    game.bus.on('area', () => (was = null)),
  ];
  return {
    /** What has been learned since last asked. */
    news() {
      const n = news;
      news = new Set();
      return n;
    },
    look(dt: number) {
      if ((wait -= dt) > 0) return;
      wait = 0.25;
      const room = hereOf(game);
      if (!room || !game.player || game.player.hp <= 0) return;
      if (room !== was) enter(room);
      const m = knownOf(game);
      if (!standing(game)) return;
      const atlas = atlasOf(game),
        p = game.player.pos;
      if (m.changes && !game.director?.on) for (const c of Object.values(m.changes)) {
        if (!c.visited && c.room === room && (!c.at || p.distanceToSquared(at.set(...c.at)) < 16)) c.visited = true;
      }
      for (const d of atlas.rooms.get(room)?.doors ?? []) {
        if (m.doors[d.id] === 3) continue;
        const s = atlas.sill(d, room);
        if (!s) continue;
        at.set(...s.at).y += 1.4;
        const far = at.distanceTo(p);
        if (far > SEE || (m.doors[d.id] === 2 && far > TRY)) continue;
        if (!m.doors[d.id] && inView(at) && clear(at, 1.2)) {
          m.doors[d.id] = 1;
          news.add(d.id);
        }
        if (m.doors[d.id] === 1 && far < TRY && !passable(d, room)) m.doors[d.id] = 2;
      }
      for (const e of game.things.all as (Entity & { planned?: string })[]) {
        if (e.gone || e.asleep) continue;
        if (e.tags.has('npc')) {
          // Somebody seen across the square belongs in the book too. Never reveal them through a wall.
          const far = e.pos.distanceTo(p);
          if (far < 7 || (far < SEE && e.interact && inView(focusOf(e, at)) && clear(at, e.radius))) note(m, e, room);
          continue;
        }
        if (e.tags.has('creature') && e.kind in web && !m.animals?.[e.kind] && e.pos.distanceTo(p) < 16 && inView(focusOf(e, at)) && clear(at, 1)) (m.animals ??= {})[e.kind] = 1;
        const id = e.planned;
        if (!id || m.items[id] || !planned(atlas.rooms.get(room)?.plan, id)) continue;
        if (e.pos.distanceTo(p) < SEE && inView(focusOf(e, at)) && clear(at, 0.6)) m.items[id] = [e.pos.x, e.pos.y, e.pos.z];
      }
    },
    dispose: () => offs.forEach((f) => f()),
  };

  function passable(d: DoorPlan, room: string) {
    if (d.kind === 'latch') return !!game.save.doors?.[d.id] || d.from === room;
    if (d.kind === 'seal' && game.save.doors?.[d.id]) return true;
    const need = room === d.a ? d.needs : d.kind === 'drop' ? 'never' : (d.back ?? d.needs);
    return !need || game.player.has(need);
  }
  function note(m: MapSave, e: Entity, room: string) {
    const name = e.name ?? e.scan?.().title ?? e.kind;
    m.people[e.kind] = { room, at: [e.pos.x, e.pos.y, e.pos.z], name };
  }
}
export type Known = ReturnType<typeof makeKnown>;
