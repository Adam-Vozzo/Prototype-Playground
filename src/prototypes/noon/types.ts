/** The contract between the core and the places. See docs/noon/design.md. */
import type { Object3D, ShaderMaterial, Vector3 } from 'three';
import type { Kit } from './kit';
import type { Day } from './time';

/** What every per-frame callback gets. */
export interface Frame {
  /** Local hour where the player stands, 0–24. All motion that means "time" should be a function of this. */
  hour: number;
  /** How far the hour moved since last frame (signed; 0 while the player stands still or walks north/south). */
  dHour: number;
  /** Real seconds, for idle life (bobbing, flicker). Keep it subtle. */
  time: number;
  dt: number;
  day: Day;
  /** Player's feet. */
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Seconds since the player last moved. */
  still: number;
  /** Distance from the player to this place's centre. */
  near: number;
  sun: Vector3;
}

/** Convex solid whose shadow you can walk on. Points are world space. */
export type Hull = Vector3[];

/** A hole in the land. Its rim is at the place's pad height. */
export type Pit =
  | { shape: 'circle'; x: number; z: number; r: number }
  | { shape: 'box'; x: number; z: number; hw: number; hd: number };

export interface PlaceSpec {
  /** Stable id: used in the save. */
  id: string;
  /** Shown the first time you arrive. */
  name: string;
  /** One short line under the name. Optional, used sparingly. */
  line?: string;
  x: number;
  z: number;
  /** Counts as visited (and exists tomorrow) once you come this close. */
  r: number;
  /** The land is levelled within this radius, blending out to 1.5×. */
  flat?: number;
  /** Height of that level. Defaults to the natural height at the centre. */
  level?: number;
  pits?: Pit[];
  /** Days it exists in at all. Defaults to all three. */
  days?: Day[];
  /** No arrival card and no sign on the map: scenery between the places. */
  quiet?: boolean;
  /** Build it for a day. Called when the day is entered; must be cheap (< 30 ms). */
  build(b: Builder): PlaceLive | void;
}

export interface PlaceLive {
  /** Runs every frame while the player is within `reach` (default r + 260 m). */
  update?(f: Frame): void;
  reach?: number;
}

export interface OrbSpec {
  /** Stable id. Moments use one of MOMENTS (moments.ts); anything else is a private switch. */
  id: string;
  x: number;
  y: number;
  z: number;
  r?: number;
  /** Runs once when it is touched, live (not on later loads: check b.found(id) / b.has(flag) when building). */
  onTouch?(): void;
  /** Return false while it cannot be touched yet (e.g. inside an unbroken vase). */
  enabled?(f: Frame): boolean;
  /** Can the player simply walk into it as well? Default true. */
  byHand?: boolean;
}

export interface Orb {
  readonly id: string;
  /** Move it freely in update(). */
  readonly pos: Vector3;
  readonly found: boolean;
  visible: boolean;
}

export interface LampSpec {
  x: number;
  y: number;
  z: number;
  /** Reach in metres. */
  r: number;
  color: string;
  power?: number;
}
export interface Lamp {
  readonly pos: Vector3;
  power: number;
}

/** Things the player bumps into or stands on. */
export type Solid = (
  | {
      kind: 'box';
      x: number;
      z: number;
      hw: number;
      hd: number;
      /** Rotation about y, radians, same sense as Object3D.rotation.y. */
      rot?: number;
      y0: number;
      y1: number;
      /** For ramps: height of the top at the local +z end (y1 is then the top at local -z). */
      y2?: number;
    }
  | { kind: 'cyl'; x: number; z: number; r: number; y0: number; y1: number }
) & {
  /** Set while it moves: whoever stands on it is carried. Metres and radians a second; `w` turns about (cx, cz). */
  carry?: { vx: number; vz: number; w: number; cx: number; cz: number };
};

export interface Builder {
  readonly day: Day;
  readonly spec: PlaceSpec;
  /** Height of the place's pad (or of the natural ground at its centre). */
  readonly y: number;
  /** Natural walkable height anywhere (ignores pits and solids). */
  ground(x: number, z: number): number;
  /** Start a merged mesh. Coordinates are world space. Finish with `add(kit)`. */
  kit(): Kit;
  /** Add a finished kit or any Object3D. Uses the plaster material unless given one. */
  add(what: Kit | Object3D, material?: ShaderMaterial): Object3D;
  solid(s: Solid): Solid;
  /** Stop a solid from counting (or change its fields directly). */
  unsolid(s: Solid): void;
  /** A red ball: touched by your shadow. */
  orb(o: OrbSpec): Orb;
  lamp(l: LampSpec): Lamp;
  /** Upright thing that should cast shadows from lamps (at most 9 near any lamp). */
  lampCaster(x: number, y: number, z: number, height: number, radius: number): void;
  /** Make this solid's shadow walkable where it falls across one of the place's pits. */
  caster(h: Hull): Hull;
  /** Words set into the world. flat: lying on the ground. Read from +z looking north when rot = 0. */
  words(text: string, o: { x: number; y: number; z: number; rot?: number; size?: number; flat?: boolean; ink?: string }): Object3D;
  /** Has this moment been found? */
  found(id: string): boolean;
  /** Lasting facts about the world. Setting one makes every other day rebuild. */
  has(flag: string): boolean;
  set(flag: string): void;
  /** Repeatable random numbers, 0–1. */
  rand(): number;
  /** One-shot sound at a point: see sound/index.ts for names. */
  sound(name: string, x: number, y: number, z: number, gain?: number, pitch?: number): void;
  /** A caption near the bottom of the screen for a few seconds. Use very rarely. */
  say(text: string): void;
  /** Step through to another spot today or in the current day (doors). Yaw is the new heading. */
  travel(x: number, z: number, yaw: number): void;
  /** The walk is over: fades out and shows the finished drawing. Only the day after calls this. */
  finish(): void;
}
