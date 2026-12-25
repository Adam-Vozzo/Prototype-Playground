/**
 * The world: rooms standing in one shared space, joined by doors. See docs/underloom/engine.md.
 *
 * `plan/*` is data only and is read by the game, the map and the planning script alike, so nothing here or there may
 * import code. A room is built in two halves: `shape` makes scenery, collision and baked light in a worker and must not
 * touch the game; `live` runs in the game when somebody comes near and puts in everything that moves.
 */
import type * as T from 'three';
import type { Mason } from '../areas/mason';
import type { Entity, Game, PlanItemKind, Species, V3 } from '../game/types';
import type { PropKind, PropOptions } from '../sim/props';
import type { EcosystemOptions, Warden } from '../fauna/warden';

export type P3 = [number, number, number];
export type RegionId = string;
/** Stitches, the things that open the world. Listed in plan/stitches.ts. */
export type StitchId = string;
/**
 * What it takes to get past something: 'line', 'line+glide' (both), 'dash|pins' (either; + binds tighter), or a flag set by
 * an event, '#treadle-raised'. Empty = nothing. 'never' = not at all, for the way back up a one-way step.
 */
export type Need = string;

/* ---------- the plan ---------- */

export type RoomRole = 'way' | 'hub' | 'test' | 'fight' | 'boss' | 'rest' | 'secret' | 'story' | 'vista' | 'shaft' | 'den' | 'shop';
export interface RoomPlan {
  name: string;
  role: RoomRole;
  /** What happens here and why it is worth remembering, one or two sentences. */
  idea: string;
  /** World position of the room's own (0,0,0): the middle of the bottom of its box. */
  at?: P3;
  /** Box: width x, height y, depth z. All it builds stays inside, bar what a door joins. */
  size?: P3;
  /** The sky is above: the Beat reaches in, and other regions can be seen. */
  open?: boolean;
  /** Minutes a first visit takes, and seconds to cross it once you know it. */
  mins: number;
  secs?: number;
  /** A place to sleep: saves, mends, brings you back. */
  bed?: string;
  /** Palette name, when not the region's own. */
  palette?: string;
  items?: ItemPlan[];
  /** Set for good when done here: a boss beaten, a machine moved. */
  events?: { flag: string; what: string; needs?: Need; mins?: number }[];
  /** Species that live here, with how many. */
  life?: Record<string, number>;
}
export interface ItemPlan {
  id: string;
  kind: PlanItemKind;
  /** For a stitch: which. For a notion, key or page: its id. For lint: how much. */
  what?: string | number;
  needs?: Need;
  /** Where it is and how you get to it, one line. */
  how?: string;
}
export type DoorKind =
  | 'arch' // just an opening: both rooms are always there
  | 'shutter' // a reed shutter that lifts as you come near, and drops behind you
  | 'lift' // a car that carries you; the far room is made on the way
  | 'drop' // one way, down
  | 'latch' // shortcut: opened for good from side `from`
  | 'seal'; // shut until `needs` is met, then a shutter
export interface DoorPlan {
  id: string;
  /** Room ids, 'region.room'. */
  a: string;
  b: string;
  kind: DoorKind;
  /** World position of the middle of the sill, on the face the two boxes share, and the way you face walking a to b. */
  at?: P3;
  face?: 'n' | 's' | 'e' | 'w' | 'up' | 'down';
  /** Lift: the same two for its stop in `b`, facing OUT of b. Everything else has one opening on a shared face. */
  atB?: P3;
  faceB?: 'n' | 's' | 'e' | 'w';
  /** Opening, metres. Default 2.6 x 3. */
  wide?: number;
  high?: number;
  /** To go from a to b, and from b to a when that differs. */
  needs?: Need;
  back?: Need;
  /** Latch: the room it is opened from. */
  from?: string;
  /** What the obstacle is, as the player sees it. */
  looks?: string;
}
export interface RegionPlan {
  id: RegionId;
  title: string;
  subtitle: string;
  palette: string;
  music: string;
  /** World box the region lives in. */
  box: { min: P3; max: P3 };
  /** Colour on the map. */
  tint: number;
  /** The one thing that is true here and nowhere else. Every room uses it. */
  rule: string;
  /** Who lived here, what stopped them, what the animals did after. */
  was: string;
  /** What you hear when nothing is happening, and what the light is like. */
  mood: string;
  /** The event that changes four or more built rooms, and how. */
  flip: string;
  /** Other places seen from here, from which room, and which way. True bearings. */
  sees: string[];
  /** Room id without the region -> room. */
  rooms: Record<string, RoomPlan>;
  doors: DoorPlan[];
}

/* ---------- the two halves of a room ---------- */

export interface Doorway {
  id: string;
  plan: DoorPlan;
  /** Room on the other side. */
  to: string;
  /** Middle of the sill in the room's own space, the wall it is in, and the yaw you face as you walk IN. */
  at: P3;
  face: 'n' | 's' | 'e' | 'w' | 'up' | 'down';
  yaw: number;
  wide: number;
  high: number;
}
/** What `shape` gets besides the Mason, whose frame is already the room's own. */
export interface ShapeKit {
  id: string;
  plan: RoomPlan;
  w: number;
  h: number;
  d: number;
  doors: Record<string, Doorway>;
  /** Same numbers every time for the same room. */
  rand: () => number;
  /** Leave a point for `live`. The same name again adds to the list. */
  mark(name: string, x: number, y: number, z: number, yaw?: number): void;
  /** One wall of the box with the doorways cut out. `coat` as for the Mason; `out` pushes it outward, `thick` is how deep it is. */
  wall(side: 'n' | 's' | 'e' | 'w', coat: import('../areas/mason').Coat, opts?: { from?: number; to?: number; thick?: number; reveal?: import('../areas/mason').Coat }): void;
}
export type Shape = (m: Mason, r: ShapeKit) => void;

export interface Mark {
  at: V3;
  yaw: number;
}
/** What `live` gets. Positions given as numbers are in the room's own space; vectors are in the world. */
export interface Room {
  id: string;
  plan: RoomPlan;
  region: RegionPlan;
  game: Game;
  /** For moving parts only: `part`, `place`, `hold`, `zone`, `lamp`. Scenery belongs in `shape`. */
  m: Mason;
  doors: Record<string, Doorway>;
  rand: () => number;
  /** Room space to world space. */
  p(x: number, y: number, z: number): V3;
  mark(name: string): Mark;
  marks(name: string): Mark[];
  box: T.Box3;
  /** Everything added belongs to the room and goes when it does. */
  add<E extends Entity>(e: E): E;
  prop(kind: PropKind, at: V3 | P3, opts?: PropOptions): Entity;
  /** The planned item, standing at a place, unless it has been taken. */
  item(id: string, at: V3 | P3): Entity | null;
  /** Something the Lens can read: a mural, a machine, a skeleton. */
  read(id: string, at: V3 | P3, card: { title: string; sort?: string; text: string; tone?: 'lore' | 'use' | 'threat' | 'alive'; facts?: string[] }, radius?: number): Entity;
  /** The room's animals. `counts` defaults to the plan's `life`, thinned or swollen by what has happened to them. */
  life(opts: Partial<EcosystemOptions>): Promise<Warden>;
  spawn(species: Species, at: V3 | P3, opts?: object): Promise<Entity>;
  /** Kept in the save, for this room. */
  get(key: string): number;
  set(key: string, value?: number): void;
  /** Set a planned event's flag; doors and people elsewhere notice. */
  done(flag: string): void;
  is(need: Need): boolean;
  every(f: (dt: number) => void): void;
  /** Runs when the hero steps in, and out. */
  onEnter(f: (from: string | null) => void): void;
  onLeave(f: () => void): void;
  off(f: () => void): void;
}
export type Live = (r: Room) => void | Promise<void>;
/** What `regions/<id>/index.ts` exports as default: the live halves. Shapes are in `regions/<id>/shapes.ts`. */
export type Lives = Record<string, Live>;
export type Shapes = Record<string, Shape>;
