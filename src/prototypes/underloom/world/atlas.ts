/**
 * Every region's plan as one graph: rooms by full id, doors with full ids at both ends, and which doors a room has. Data in, data out,
 * so the game, the worker, the map and the scripts in tools/ (plain Node) all use it. Import nothing but types and need.ts.
 */
import type { DoorPlan, Doorway, P3, RegionPlan, RoomPlan } from './types';
import { readNeed } from './need.ts';

export interface PlacedRoom {
  id: string;
  region: RegionPlan;
  plan: RoomPlan;
  doors: DoorPlan[];
}
export type Face = NonNullable<DoorPlan['face']>;
export const WIDE = 2.6;
export const HIGH = 3;
const BACK: Record<Face, Face> = { n: 's', s: 'n', e: 'w', w: 'e', up: 'down', down: 'up' };
/** Yaw you face walking through a door with this face. North is -z. */
const YAW: Record<Face, number> = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2, up: 0, down: 0 };
export const opposite = (f: Face) => BACK[f];
export const yawOf = (f: Face) => YAW[f];

export class Atlas {
  regions: RegionPlan[];
  rooms = new Map<string, PlacedRoom>();
  doors = new Map<string, DoorPlan>();
  /** What is wrong with the plan itself, in words. */
  faults: string[] = [];

  constructor(regions: RegionPlan[]) {
    this.regions = regions;
    for (const region of regions)
      for (const [short, plan] of Object.entries(region.rooms)) {
        const id = `${region.id}.${short}`;
        if (this.rooms.has(id)) this.faults.push(`Two rooms are called ${id}`);
        this.rooms.set(id, { id, region, plan, doors: [] });
      }
    for (const region of regions)
      for (const raw of region.doors) {
        // Inside a region's own file a room may be named without its region.
        const full = (r: string) => (r.includes('.') ? r : `${region.id}.${r}`);
        const door: DoorPlan = { ...raw, a: full(raw.a), b: full(raw.b), ...(raw.from ? { from: full(raw.from) } : {}) };
        const say = (s: string) => this.faults.push(`Door ${door.id} (${region.id}): ${s}`);
        if (this.doors.has(door.id)) {
          say('another door has this id');
          continue;
        }
        this.doors.set(door.id, door);
        if (door.a === door.b) say('leads back into the same room');
        for (const end of new Set([door.a, door.b])) {
          const room = this.rooms.get(end);
          if (room) room.doors.push(door);
          else say(`there is no room ${end}`);
        }
        if (door.kind === 'latch' && door.from !== door.a && door.from !== door.b) say('a latch needs `from`: the room it is opened from');
        if (door.kind === 'seal' && !door.needs) say('a seal needs `needs`');
      }
  }

  /** What it takes to walk through `door` out of `room`. null: never this way. Says nothing of a latch still being shut. */
  need(door: DoorPlan, room: string): string[][] | null {
    if (room === door.a) return readNeed(door.needs);
    if (door.kind === 'drop' && door.back === undefined) return null;
    return readNeed(door.back ?? door.needs);
  }
  across = (door: DoorPlan, room: string) => (room === door.a ? door.b : door.a);

  /** The doors of a room in its own space. Only for rooms and doors that have been given their places. */
  doorways(id: string): Record<string, Doorway> {
    const room = this.rooms.get(id)!,
      out: Record<string, Doorway> = {};
    for (const door of room.doors) {
      const s = this.sill(door, id);
      if (!s || !room.plan.at) continue;
      const [x, y, z] = room.plan.at;
      out[door.id] = {
        id: door.id,
        plan: door,
        to: this.across(door, id),
        at: [s.at[0] - x, s.at[1] - y, s.at[2] - z],
        face: s.face,
        yaw: YAW[BACK[s.face]],
        wide: door.wide ?? WIDE,
        high: door.high ?? HIGH,
      };
    }
    return out;
  }
  /** Where a door's sill is on one room's side, in the world, and the way you face walking OUT of that room. A lift has two. */
  sill(door: DoorPlan, room: string): { at: P3; face: Face } | null {
    if (!door.at || !door.face) return null;
    if (room === door.a) return { at: door.at, face: door.face };
    if (door.kind === 'lift') return { at: door.atB ?? door.at, face: door.faceB ?? BACK[door.face] };
    return { at: door.at, face: BACK[door.face] };
  }
}
