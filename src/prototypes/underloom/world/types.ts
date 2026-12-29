/**
 * The world: rooms standing in one shared space, joined by doors. See docs/underloom/engine.md.
 *
 * `plan/*` is data only and is read by the game, the map and the planning script alike, so nothing here or there may
 * import code. A room is built in two halves: `shape` makes scenery, collision and baked light in a worker and must not
 * touch the game; `live` runs in the game when somebody comes near and puts in everything that moves.
 */
import type * as T from 'three';
import type { Mason } from '../areas/mason';
import type { Entity, Palette, PlanItemKind, Species, V3 } from '../game/types';
import type { PropKind, PropOptions } from '../sim/props';
import type { EcosystemOptions, Warden } from '../fauna/warden';
import type { Part } from '../fauna/staging';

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
  /** No ceiling of its own: the hall is above (the sky, on the Crown), and other regions can be seen. Not a licence for bare background: world.md §3. */
  open?: boolean;
  /** Openings in the side of a room under a roof that a body goes through as well as the eye: side, from and to along it (x or z), from and to in height. Over that edge it is as over any other. */
  gaps?: [side: 'n' | 's' | 'e' | 'w', a: number, b: number, y0: number, y1: number][];
  /** Minutes a first visit takes, and seconds to cross it once you know it. */
  mins: number;
  secs?: number;
  /** A place to sleep: saves, mends, brings you back. */
  bed?: string;
  /** Palette name, when not the region's own. */
  palette?: string;
  /** Another palette once an event has happened: { '#carder': 'driftsStill' }. The last one that has, wins. The room is made again for it. */
  palettes?: Record<string, string>;
  /** Seconds the air takes from the one to the other while the hero stands in it; 5 if it doesn't say. */
  turns?: number;
  items?: ItemPlan[];
  /** Set for good when done here: a boss beaten, a machine moved. */
  events?: { flag: string; what: string; needs?: Need; mins?: number }[];
  /** Species that live here, with how many. */
  life?: Record<string, number>;
  /** The first visit: who of `life` is where, doing what, when the hero first sees them. Once; then the living world has them. fauna/staging.ts. */
  staged?: Part[];
  /** Species this room can't do without: always there, and safe from one another, until the hero has once been through. */
  kept?: string[];
  /** Marks the shape must have because somebody will stand there: mark name, and what kind of spot it has to be. */
  stands?: Record<string, string>;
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
  /** Lift: the same two for its stop in `b`, facing OUT of b. A drop may have them too: a long fall that comes out over there. Everything else has one opening on a shared face. */
  atB?: P3;
  faceB?: 'n' | 's' | 'e' | 'w' | 'up';
  /** Opening, metres. Default 2.6 x 3. */
  wide?: number;
  high?: number;
  /** Shutter, latch or seal: once it could be opened it stays up while the hero is this near, metres. Default 4.4. For openings that should feel like one. */
  stays?: number;
  /**
   * The opening as a shape of its own, the same from both sides: from the left foot over the top to the right one as one walks from a to b, in half
   * widths (-1 to 1) and heights (0 to 1). Then there is no frame and no leaf, whatever `kind` says. Each room builds its half: hollow.ts, `mouth` and `half`.
   * A drop with one has no boards between its two ends either: the rooms have a throat of their own there. Nor does
   * one see through it: the upper room shows the lower one with `r.show`, and the lower one has a picture of what is overhead.
   */
  outline?: [x: number, y: number][];
  /** For an `outline`: from how many metres away one can see into it, in a and in b. From there on the other room is there. Left out: 12. */
  sight?: number | [inA: number, inB: number];
  /** To go from a to b, and from b to a when that differs. */
  needs?: Need;
  back?: Need;
  /** Planning only. An alternative to 'needs' for skilled players. Explicit 'back' and one-way drops still hold. */
  orBySkill?: Need;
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
  /** World box the region was meant for; plan/index.ts replaces it with the one its rooms fill. */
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
  /** A room under a roof gets no light from the sky, whatever gaps it has, unless you ask for it here. */
  daylight(): void;
  /** Has this event happened ('#carder')? Rooms that ask are made again after the answer has changed, once nobody can see them. Events only. */
  flag(flag: string): boolean;
  /** One can see out of this room into the hall, by a window or a gap, though it isn't `open`: draw the outside of the world as well. */
  outlook(): void;
  /** Leave a point for `live`. The same name again adds to the list. */
  mark(name: string, x: number, y: number, z: number, yaw?: number): void;
  /** One wall of the box with the doorways cut out, their sills included. */
  wall(side: 'n' | 's' | 'e' | 'w', coat: Coat, opts?: WallOptions): void;
  /** All four. */
  walls(coat: Coat, opts?: WallOptions): void;
  /** The ground, from wall to wall, open where a door goes down. Default y 0. `inset`: how far its edge stays in from the box, default 0.6. */
  floor(coat: Coat, opts?: { y?: number; inset?: number; reveal?: Coat }): void;
  /** The same overhead, open where a door goes up. Default y: 0.6 under the top of the box. */
  ceiling(coat: Coat, opts?: { y?: number; inset?: number; reveal?: Coat }): void;
  /** A soft glow in the air round a lamp or a window; `m.lamp` alone only lights the walls. All of a room's are one draw call. */
  halo(x: number, y: number, z: number, color: number, size: number, level?: number, waver?: number): void;
  /** Water to look at and to swim in (look/water.ts). `y` is the surface. `flow` over 0.3 m/s also carries what swims. Not turned by m.at. */
  water(x: number, y: number, z: number, w: number, d: number, depth: number, color?: number, look?: import('../look/water').WaterLook & { dye?: 'red' | 'blue' | 'yellow' }): void;
  /** A box of thicker air (look/mist.ts): `amount` 0.05 thin, 0.3 soup. Only the nearest two are drawn. Not turned by m.at. */
  mist(x: number, y: number, z: number, w: number, h: number, d: number, color: number, amount: number): void;
}
type Coat = import('../areas/mason').Coat;
/** `from`, `to`: heights, default floor to top of the box. `thick`: how far the wall's inner face stands in from the box, default 0.6. `reveal`: the inside of the doorways. */
export interface WallOptions {
  from?: number;
  to?: number;
  thick?: number;
  reveal?: Coat;
}
export type Shape = (m: Mason, r: ShapeKit) => void;

/** The loom, the mill's walls and the outside of every region, at their true places. Made by world/vistas.ts, looked after by stream.ts. */
export interface Outside {
  /** Leave out stretches of the hills that cannot enter this picture. */
  frame?(frustum: T.Frustum): void;
  /** Always in the scene, in world coordinates. Shown while any room that is being drawn can see out. */
  group: T.Object3D;
  /** What it is made of, for the card to take one at a time: all of it together holds up a picture. */
  loads?: (T.Object3D | ((r: T.WebGLRenderer) => void))[];
  /** The rooms that are being drawn themselves, and the one the hero is in: leave your stand-ins for those out. Called when that changes. */
  real(rooms: ReadonlySet<string>, here: string, glimpsed?: ReadonlySet<string>): void;
  /** Once a frame while it is shown. `mood` is the palette of the moment. */
  update?(dt: number, camera: T.PerspectiveCamera, mood: Palette): void;
  dispose(): void;
}

/** Something to stand on that goes between stops (world/ride.ts). Numbers are in the room's own space. */
export interface RideOptions {
  /** Its place in the save: it is where it was left when you come back. */
  id: string;
  /** Middle of its floor at the first stop, when the stops are given as heights. */
  at: P3;
  /** Width and depth of the floor. */
  size: [w: number, d: number];
  /** Heights above `at`, or whole positions. */
  stops: (number | P3)[];
  /** What it looks like, built in its own space with the floor's top at y 0. Solid. Left out, a plain board. */
  build?(): void;
  yaw?: number;
  /** Metres per second at the most, default 5. It starts and stops softly by itself. */
  speed?: number;
  /** How hard it starts and stops: metres per second, each second. Default 1.6. */
  pull?: number;
  /** Where the handle stands on board (x, z), or false: you start it yourself with `go`. */
  lever?: [number, number];
  levers?: boolean;
  /** Beside each stop, where a handle to call it stands. */
  calls?: (P3 | null)[];
  /** What the handle on board says when that stop is next. */
  names?: string[];
  /** Should it come to the stop the hero arrives by? Default yes. 'now': it is the floor behind a door, so it stands there at once, wherever it was. */
  meet?: boolean | 'now';
  sounds?: { start?: string; stop?: string; going?: string };
}
export interface Ride {
  node: T.Object3D;
  readonly stop: number;
  readonly goal: number;
  readonly moving: boolean;
  /** Its handles do nothing and `go` neither. */
  locked: boolean;
  /** False if it won't: locked, or there already. */
  go(stop: number): boolean;
  onStop(f: (stop: number) => void): void;
  /** Is this point of the world on it? */
  aboard(p: V3): boolean;
  /** Where its floor stands at each stop, in the world. */
  readonly spots: V3[];
  /** The platform, along x and z before its yaw. */
  readonly size: [number, number];
}

export interface Mark {
  at: V3;
  yaw: number;
}
/** What `live` gets. Positions given as numbers are in the room's own space; vectors are in the world. */
/**
 * Something still to be done in a room, and where one does it: the pedal, not the string it damps. `wide`, `high`: how big it is, for a thread to go round it.
 * Not `wide`: an empty place, a gap say, and the thread is tied in it at that height.
 * `aside`: worth a stop for whoever is in the room anyway, though what comes next is somewhere else. It is never what one is led here for.
 */
export interface Place {
  id: string;
  at: V3;
  wide?: number;
  high?: number;
  aside?: boolean;
}
export interface Room {
  id: string;
  plan: RoomPlan;
  region: RegionPlan;
  /** The game, as this room sees it: what you add to its `things`, `solids` or `light` is this room's. Don't use one you got elsewhere. */
  game: import('../game/game').Loom;
  /** For moving parts only: `part`, `place`, `hold`, `zone`, `lamp`. Scenery belongs in `shape`. */
  m: Mason;
  doors: Record<string, Doorway>;
  rand: () => number;
  /** Room space to world space. */
  p(x: number, y: number, z: number): V3;
  /** A point the shape left. Asking for one that isn't there is an error that lists those that are. */
  mark(name: string): Mark;
  marks(name: string): Mark[];
  has(name: string): boolean;
  box: T.Box3;
  /** `await r.breath()` between pieces of work, so that none holds up the game for more than a few milliseconds. */
  breath(): Promise<void>;
  /** Everything added belongs to the room and goes when it does. */
  add<E extends Entity>(e: E): E;
  prop(kind: PropKind, at: V3 | P3, opts?: PropOptions): Entity;
  /** The planned item, standing at a place, unless it has been taken. */
  item(id: string, at: V3 | P3): Entity | null;
  /** Something the Lens can read: a mural, a machine, a skeleton. */
  read(id: string, at: V3 | P3, card: { title: string; sort?: string; text: string; tone?: 'lore' | 'use' | 'threat' | 'alive'; facts?: string[] }, radius?: number): Entity;
  /** The planned bed: sleep here, wake here. `out`: where the hero stands afterwards. */
  bed(at: V3 | P3, opts?: { yaw?: number; out?: V3 | P3; look?: boolean }): Entity;
  /** The room's animals. `counts` defaults to the plan's `life`, thinned or swollen by what has happened to them. */
  life(opts: Partial<EcosystemOptions>): Promise<Warden>;
  spawn(species: Species, at: V3 | P3, opts?: object): Promise<Entity>;
  /** Kept in the save, for this room. */
  get(key: string): number;
  set(key: string, value?: number): void;
  /** Set a planned event's flag; doors and people elsewhere notice. */
  done(flag: string): void;
  is(need: Need): boolean;
  /** Has this event happened? */
  flag(flag: string): boolean;
  /** A platform, cage or ferry that takes the hero from stop to stop. */
  ride(o: RideOptions): Ride;
  /** Draw a neighbouring room though no open door leads to it: for looking in through a gap. It is only a picture, nothing in it moves. */
  show(room: string, on: boolean): void;
  /** All doors of this room drop and stay down, for both sides, until `false` or until the hero is gone. None closes on anybody. */
  shut(on: boolean): void;
  /** Every step while somebody can see in. */
  every(f: (dt: number) => void): void;
  /**
   * What is still to be done here as things stand now, for the Thread of Fate (fate/index.ts): it goes to the nearest, and to the next when that one is no
   * longer in the list. Asked several times a second, so cheap. Null: nobody is to be led anywhere just now, there is a fight on.
   */
  todo(f: () => Place[] | null): void;
  /** Runs when the hero steps in, and out. `from` is the room they came from, null after waking or loading. */
  onEnter(f: (from: string | null) => void): void;
  onLeave(f: () => void): void;
  off(f: () => void): void;
}
export type Live = (r: Room) => void | Promise<void>;
/** What `regions/<id>/index.ts` exports as default: the live halves. Shapes are in `regions/<id>/shapes.ts`. */
export type Lives = Record<string, Live>;
export type Shapes = Record<string, Shape>;
