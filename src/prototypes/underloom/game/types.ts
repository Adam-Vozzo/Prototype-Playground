/**
 * Underloom: the contracts every part of the game is built against.
 *
 * Units are metres and seconds. Y is up. Yaw 0 faces +Z: forward = (sin yaw, 0, cos yaw).
 * An entity's `pos` is the point on the ground between its feet, not its middle.
 *
 * This file has types only. Add an optional field when you need one; never rename or remove
 * a field without telling the coordinator, because several people build on it at once.
 */
import type * as T from 'three';
import type { Rung, Solids } from './solids';
import type { Input } from './input';
import type { Bus } from './bus';
import type { Registry } from './registry';
import type { Mason } from '../areas/mason';
import type { Skin } from '../look/materials';

export type V3 = T.Vector3;

/* ---------- what the world is made of ---------- */

/** What a collision triangle feels like. See SURFACES in game/surfaces.ts for what each one does. */
export type SurfaceName =
  | 'stone'
  | 'metal'
  | 'wood'
  | 'cloth' // soft: pins stick and become poles
  | 'cork' // soft wall made for pins
  | 'web' // sticky, climbable
  | 'grate' // climbable metal lattice
  | 'glass' // slick, nothing sticks
  | 'drum' // taut skin: bounces you
  | 'spikes' // hurts
  | 'earth';

/** The state of matter: 0..1 each. Owned and stepped by sim/elements.ts. */
export interface Matter {
  wet: number;
  heat: number; // burns at >= 1 when flammable
  charge: number;
  snared: number; // tangled in thread
}
export type Element = keyof Matter;

/** What matter can do to a thing. */
export interface Traits {
  flammable?: number; // seconds it burns for
  conductive?: boolean;
  fragile?: number; // breaks at this impact speed, m/s
  buoyant?: boolean;
  soft?: boolean; // pins stick in it
}

/* ---------- hits ---------- */

export type HitKind = 'strike' | 'plunge' | 'pin' | 'bite' | 'claw' | 'slam' | 'fall' | 'burn' | 'shock' | 'throw' | 'beat' | 'drown';
export interface Hit {
  kind: HitKind;
  damage: number;
  from: Entity | null;
  /** Where it landed. */
  at: V3;
  /** Direction the blow travels (unit). */
  dir: V3;
  knock: number; // m/s
  element?: Element;
  /** Armour doesn't turn it. */
  pierce?: boolean;
}
/** What came of it. `clink` = armour turned it; `parry` = it was deflected and the attacker should stagger. */
export type HitResult = 'hurt' | 'dead' | 'clink' | 'parry' | 'none';

/* ---------- entities ---------- */

export type Tag =
  | 'player'
  | 'creature'
  | 'npc'
  | 'prop'
  | 'pin'
  | 'anchor' // the line can latch on
  | 'food'
  | 'pickup'
  | 'shelter'
  | 'interact'
  | 'kept'; // this room can't do without it yet, so no other animal will touch it (world/life.ts)

export interface Interact {
  /** Verb phrase shown in the prompt, sentence case: "Ring the bell". May change over time. */
  label: string;
  radius: number;
  /** Return false to hide the prompt for now. */
  ready?(): boolean;
  /** A kindness, and no errand: whatever else one could do here comes first, and so does what is in one's arms. */
  aside?: boolean;
  use(game: Game): void;
}

/** What the Lens tells you about a thing. Prose is Caves-of-Qud lush: specific, strange, second person allowed. */
export interface ScanCard {
  /** Logbook key; entries with the same key are one page. */
  id: string;
  title: string;
  /** Small caps line: "PREY · LINT GRAZER", "MECHANISM", "NOTION". */
  sort: string;
  /** Colour coding in the Lens: threat red, useful amber, lore bone, alive green. */
  tone: 'threat' | 'use' | 'lore' | 'alive';
  text: string;
  /** Short facts: ["Eats: lint", "Fears: Shuttlejaw", "Mood: wary"]. Live values welcome. */
  facts?: string[];
}

export interface Entity {
  id: number;
  kind: string;
  tags: Set<Tag>;
  pos: V3;
  vel: V3;
  yaw: number;
  /** Capsule used for hits, bumps and looking at things. */
  radius: number;
  height: number;
  node: T.Object3D;
  /** Set true to have the registry remove and dispose it at the end of the frame. */
  gone: boolean;
  /** The plan's id for it: an item, a bed, a door's fitting. The map goes by it. */
  planned?: string;
  /** Its room is asleep: nobody can see in, and it isn't updated. */
  asleep?: boolean;
  update(dt: number, game: Game): void;
  dispose?(): void;

  /** Take a blow. Leave out if it can't be hit. */
  hit?(hit: Hit, game: Game): HitResult;
  /** Can the hero bounce off it with a plunge? Default: anything with `hit`. */
  pogo?: boolean;
  /** Lock-on target? */
  lockable?: boolean;
  /** Middle of the interesting part, for lock-on, looking and the line. Default: half its height. */
  focus?(out: V3): V3;
  /** The highest of it one has to see coming (a raised blade, a fist), for something that towers: locked on to it, the camera keeps that and the hero's boots both in the picture. */
  tops?(out: V3): V3;
  /** Where this opponent will finish a lunge. Make room for both figures even without a target lock. */
  duel?: V3;

  /** For the talking portrait: metres from the middle of the face to the edge of the picture. Default from its size. */
  face?: number;
  /** Which way the face looks, for one that turns its head: the portrait is taken from there. Default: the way they stand. */
  faces?(): number;
  /** How much higher than the face `focus` lies, for somebody with a tall head: the camera wants all of it in, the portrait only the face. */
  crown?: number;

  scan?(): ScanCard;
  interact?: Interact;
  /** The id an area gave a prop, or a creature's own name. */
  name?: string;
  /** Hanging things: sever what holds it up. True if there was something to cut. */
  cut?(game: Game, by: Entity | null): boolean;
  /** Grazing: take one mouthful of it. Returns true while there was something left to take. */
  bite?(game: Game): boolean;
  /** The look of it: hit flash, wet, burning, Lens mark. */
  skin?: Skin;

  matter?: Matter;
  traits?: Traits;
  mass?: number; // kg, for shoves and carrying
  /** Hero (or a creature's jaws) can carry and throw it. */
  carry?: boolean;
  /** Lives in Selvage and has a name there. Not for eating, killing or giving away. */
  resident?: boolean;
  carriedBy?: Entity | null;
  /** Food value in pips when eaten, 0 = none. */
  nourish?: number;
  hp?: number;
  hpMax?: number;
  /** What it is after, and how much harm it means, 0..1. The camera leans toward anything that is after the hero. */
  target?: Entity | null;
  menace?: number;
  /** Only this head of the Crook does anything to it: whoever owns it fits it for the one blow (player/combat.ts). */
  wants?: string;
  /** Lies there to be walked and fought on: only a plunge finds it. */
  underfoot?: boolean;
  /** Red stitching that can be pulled out of it. */
  seam?: Seam | null;
}

/**
 * Something sewn with red thread that Ravel can unpick (player/unpick.ts): a door, a prop, a stay, or a creature's armour after
 * a stagger. Put one on any entity as `seam`; the prompt, the pulling and the thread are done for you.
 */
export interface Seam {
  /** Along the stitches, in the world, first to last: two points or more. Ask again every step if it moves. */
  line(): V3[];
  /** How many pulls it takes. Default 6. */
  pulls?: number;
  /** Is it there to be pulled just now? Armour: only for a few seconds after a stagger. */
  open?(): boolean;
  /** Pull `k` of `n` has come out: loosen something. */
  pulled?(k: number, n: number, game: Game): void;
  /** The last of it is out. Take the seam off, or `open` should say false from now on. */
  undone(game: Game): void;
}

/* ---------- creatures ---------- */

/** Everything with a brain. What each is: docs/underloom/world.md §5, fauna/breeds. Who eats whom: fauna/web.ts. */
export type Species =
  | 'nib' | 'shuttlejaw' | 'snips' | 'heddle' | 'beadle' | 'tangle'
  | 'fleece' | 'teasel' | 'ermine' | 'quill' | 'spinner' | 'shears'
  | 'mordant' | 'kermes' | 'scald' | 'grub' | 'moth' | 'tatter'
  | 'linkman' | 'verger' | 'chorister' | 'glim' | 'eel' | 'pike'
  | 'deckle' | 'punch' | 'kite' | 'filament' | 'bristletail' | 'rubbing';

/** What a brain tells a rig every frame. The rig only draws; it never decides or moves the entity. */
export interface RigState {
  dt: number;
  time: number;
  pos: V3;
  vel: V3;
  yaw: number;
  /** Surface normal it clings to; (0,1,0) on the ground. */
  up: V3;
  grounded: boolean;
  /** Current act, e.g. 'idle','walk','run','graze','alert','windup','attack','recover','stagger','flee','sleep','eat','carry','call','perch','dive'. */
  act: string;
  /** 0..1 through the act (or seconds for open-ended acts, see `actTime`). */
  actPhase: number;
  actTime: number;
  /** World point it is looking at, or null. */
  look: V3 | null;
  /** 0 calm .. 1 frantic. */
  mood: number;
  dead: boolean;
  /** Something in its jaws/claws, already re-parented by the brain. */
  carrying: boolean;
}
export interface Rig {
  node: T.Object3D;
  /** Light, flash, wet and burning all go through this. The brain lights it every frame. */
  skin: Skin;
  /** Named attachment points in the model: mouth/hand (things it carries), eye, back (riding/anchor). */
  mouth: T.Object3D;
  eye: T.Object3D;
  /** Body dimensions, metres. */
  size: { radius: number; height: number; length: number };
  update(s: RigState): void;
  /** Hit: white-hot, 0..1, and the body flattens at once and wobbles back. */
  flash(v: number): void;
  dispose(): void;
  /** Call once after making it: feet then plant on real ground and walls instead of a flat floor. */
  world?(solids: Solids): void;
  /** Assign to hear footfalls: which foot, where, and how hard (0..1). */
  onStep?: ((foot: number, at: V3, force: number) => void) | null;
  /** Feet, at the sole. */
  feet?: T.Object3D[];
  /** Where a rider stands (Heddle). Also findable by the name "back". */
  rider?: T.Object3D;
  /** Make string `i` ring visibly, and how many strings there are with where to find their middles (Heddle). */
  pluck?(i: number, strength?: number): void;
  strings?: T.Object3D[];
}
/** The same seed always gives the same individual: tint, a torn ear, a little over or under. `size`, for kinds that come in sizes: 1 is grown. */
export type RigMaker = (seed?: number, size?: number) => Promise<Rig>;

/* ---------- the hero ---------- */

export type Move =
  | 'ground'
  | 'air'
  | 'dash'
  | 'slide'
  | 'cling' // on a wall
  | 'ledge' // hanging or mantling
  | 'pole' // on a pin or a bar, standing or hanging
  | 'swing' // on the line
  | 'glide'
  | 'swim'
  | 'plunge'
  | 'stagger'
  | 'sit' // resting, sleeping
  | 'dead';

export type AttackKind = 'slash1' | 'slash2' | 'slash3' | 'rise' | 'plunge' | 'throw' | 'charge';

/** Everything others may read about the hero. Written only by player/. */
export interface Player extends Entity {
  move: Move;
  /** Seconds in the current move. */
  moveTime: number;
  grounded: boolean;
  groundSurface: SurfaceName;
  groundNormal: V3;
  wallNormal: V3 | null;
  /** Wanted direction on the ground, length 0..1, world space. */
  wish: V3;
  /** All in seconds: `t` since it began, `hitAt` when the blow first lands, `dur` the whole of it. */
  attack: { kind: AttackKind; t: number; dur: number; hitAt: number } | null;
  aiming: boolean;
  /** World point the camera is aiming at. */
  aim: V3;
  /** Lens up. */
  lens: boolean;
  /** What `use` would act on this instant; the interface hangs its prompt there. */
  using?: Entity | null;
  /** What the line would take if fired this instant, for the reticle. */
  reach?: { at: V3; target: Entity | null; kind: 'anchor' | 'pin' | 'creature' | 'thing' } | null;
  /** While aiming: would a pin stick where `aim` is? */
  sticks?: boolean;
  lock: Entity | null;
  /**
   * Live line. `player/line.ts` draws it from the hand to `to`. `mode`: 'fire' the end is still flying out, 'swing' hanging from it,
   * 'zip' being pulled along it, 'yank' pulling something here, 'back' winding in.
   */
  line: { to: V3; taut: number; target: Entity | null; mode?: 'fire' | 'swing' | 'zip' | 'yank' | 'back' } | null;
  /** While `move` is 'pole'. `stand` on top, `hang` by the hands, `climb` a steep one (facing it). */
  pole?: { a: V3; b: V3; stance: 'stand' | 'hang' | 'climb'; /** Hanging: turn round the bar, radians, + = feet towards `yaw`. */ turn: number; /** Climbing a ladder: its rungs. */ rung?: Rung | null; /** Whose bar it is: a kite's string. */ owner?: Entity | null } | null;
  /** While `move` is 'ledge': where the hands are, and 0..1 through pulling up (0 = hanging still). The hero faces the wall. */
  ledge?: { lip: V3; climb: number } | null;
  /** Metres the feet just jumped up a kerb, easing back to 0. Draw the model this much lower so stairs look smooth. */
  stepped?: number;
  /** Over the edge of the world and past saving (world/stream.ts `cross`): back to the last safe ground, for a stitch. */
  astray?: boolean;
  /** In the air of another room, on the way to its floor: the bottom of the room they come from doesn't count there. Set by the world. */
  guest?: boolean;
  /** Running flat out (dash held). */
  sprint?: boolean;
  /** 0..1 through mending, while standing still for it. */
  mending?: number;
  /** Seconds left during which nothing can hurt the hero. */
  mercy?: number;
  /** 0..1 how nearly free, while `seizedBy` is set. */
  struggle?: number;
  carrying: Entity | null;
  crouch: boolean;
  /** 0 hidden .. 1 in plain sight. Creatures use this with distance. */
  visibility: number;
  /** Landing impact speed this frame, else 0. */
  landed: number;

  hp: number;
  hpMax: number;
  /** Thread: spent on lines and mending, earned by hitting things. */
  thread: number;
  threadMax: number;
  pins: number;
  pinsMax: number;
  /** Notion id -> how many. */
  notions: Map<string, number>;
  /** Lint: small change. */
  lint: number;
  /** Stitches known, by the ids in world/plan/stitches.ts. */
  stitches: Set<string>;
  /** Is a Need met? 'catch', 'bell+plumb', 'catch|#row'. */
  has(need: string): boolean;
  /** The Sampler lends every stitch, and room for more pins and notions. Nothing of it is kept. */
  lent?: boolean;
  /** Which head is on the Crook (plan/stitches.ts `heads`). */
  crook?: string;
  /** A try at something not yet learned: which stitch, how long ago, and where the hand goes. For the pose. */
  fumble?: { id: string; t: number; to: V3 | null } | null;
  /** The flame on the Crook is lit. */
  flame?: boolean;
  /** Seconds since the hat was last rung, and whether the clapper is in it. */
  tolled?: { t: number; true: boolean } | null;
  /** Pulling a seam: 0..1 through it, and where the thread leaves the cloth. */
  unpicking?: { of: Entity; k: number; at: V3; beat: number } | null;
  /** Lead on, walking on the bottom. */
  deep?: boolean;
  /** Under water: air left in the bell, 1 full .. 0 none. Undefined with the head out. */
  breath?: number;
  /** Seconds since the last hop up a bare wall. */
  scrabble?: number;
  /** While carried by the waste tray. Returns false when the tin runs out. */
  chute?: { ahead: V3; step(dt: number): boolean };
  /** The opening's flying: player/flight.ts. Off everywhere else. */
  flight?: import('../player/flight').Flight;
  /** Turning in the air: seconds since it went (below 0 while it hangs), which way, and how hard, 0 a hop .. 1. */
  turn?: { t: number; dir: V3; power: number } | null;
  /** 0 warm .. 1 stiff with cold. Past 0.6 thread stops coming back. */
  cold?: number;
  /** The air moving past the hero, m/s, when it matters. */
  wind?: V3 | null;
  /** 0 in the open .. 1 out of the wind, behind something. */
  lee?: number;
  /** Sitting down to sew something in: what, and seconds since. */
  sewing?: { kind: 'patch' | 'spool' | 'temper'; t: number; done(): void } | null;
  /** A stitch just learned, being shown and then tried. A room can give the lesson something to face. */
  learning?: { id: string; t: number; face?: V3; pitch?: number; done(): void } | null;
  /** On their back on the floor: seconds since they began to get up, below 0 while they only lie there and look. */
  lain?: number | null;
  /** Lay the hero down where they stand, eyes open; false: up again, which takes a second and a half. They get up by themselves once nobody holds them. */
  lie?(on: boolean): void;

  hurt(hit: Hit, game: Game): HitResult;
  heal(n: number): void;
  /** Move instantly and kill momentum. */
  place(pos: V3, yaw: number): void;
  /** The ground they stand on has been moved by `m`, which only turns about Y (by `turn`): a lift set down at its other end. Nothing is let go of. */
  shift(m: import('three').Matrix4, turn: number): void;
  /** Hand control to a cutscene/dialogue and back. */
  freeze(on: boolean): void;
  launch(vel: V3): void;
  /** Snips do this: the line parts and the hero falls. */
  cutLine(): void;
  /**
   * Caught in jaws or hands: the hero hangs from `hold` until they struggle free (mash jump/strike) or `letGo` is called.
   * Returns false if they can't be caught now (dashing, just escaped).
   */
  seize(by: Entity, hold: T.Object3D): boolean;
  letGo(): void;
  seizedBy: Entity | null;
}

/** What a planned item can be; see world/types.ts and world/plan. */
export type PlanItemKind =
  | 'stitch' // opens the world
  | 'patch' // piece of a health stitch
  | 'spool' // piece of thread capacity
  | 'temper' // sharpens the Crook
  | 'pocket' // room to wear one more notion
  | 'notion'
  | 'pin'
  | 'key'
  | 'head' // another way for the Crook to cut
  | 'page' // story to read and keep
  | 'lint'; // small change

/* ---------- areas ---------- */

export interface Palette {
  /** Fog and horizon. The most important colour in the scene: distant things flatten into it. */
  fog: number;
  fogNear: number;
  fogFar: number;
  skyTop: number;
  skyLow: number;
  /** Painted cloud tint. */
  cloud: number;
  /** What distance turns everything into out of doors: one flat colour, and another than the sky's, or what is far off has no outline. Left out: made from `fog`. */
  haze?: number;
  /** 0 the plain fog of a room .. 1 that haze. The world sets it (world/stream.ts): 1 in rooms without walls. */
  hazy?: number;
  /** How much light and shade that haze leaves on what stands in it, 0 none (a cut-out) .. 1. */
  relief?: number;
  /** 0..1 how much less of that haze lies on the far country, looked at from here: a clear hour at one window. `vista` says how far one sees then. Left out: 0. */
  clear?: number;
  /** Metres: what stands nearer than this keeps its haze, however clear it is behind it. Left out: 0, it is as clear close by as far off. */
  clearFrom?: number;
  /** 1: one sees this room's own air and nothing past it, though it has no walls. No country far off, no clouds, no sun. */
  blind?: number;
  /** Flat silhouettes on the horizon, slightly lighter or darker than the fog. */
  far: number;
  sun: number;
  sunDir: [number, number, number];
  sunPower: number;
  ambient: number;
  /** Bounce from below. */
  ground: number;
  shadow: number;
  accent: number;
  /** Thick coloured air at the bottom of things: below height `y`, reaching full strength `soften` metres further down. */
  low?: { y: number; color: number; thickness: number; soften: number };
  /** Screen grade: 0 none .. 1 full. */
  grade?: number;
  /** Clouds that move: the Crown's weather, and the country beyond the valley. Everywhere else it is the one sky that stopped (look/sky.ts). */
  outside?: boolean;
  /** How much the sunlight has bleached what it falls on, 0..1. Left out: 0.42. */
  faded?: number;
  /** 0..1 the lamps are out and the sun has gone in (look/air.ts, uWan). Not asked when walls are baked: they are as they were, in another light. Left out: 0. */
  wan?: number;
  /** What is different in a room one can see out of: for places dark inside, the daylight beyond the window. */
  out?: Partial<Palette>;
  /** Fog, near and far, for a room one can see out of. Left out: twice and 2.6 times as far as indoors, 330 m at least. */
  vista?: [near: number, far: number];
}

export interface Spawn {
  pos: V3;
  yaw: number;
}

export interface Area {
  id: AreaId;
  /** In the world: the room the hero is in, its region, and the room's own name. */
  room?: string;
  region?: string;
  name?: string;
  title: string;
  subtitle: string;
  palette: Palette;
  spawns: Record<string, Spawn>;
  /** Falling below this puts you back on the last safe ground. */
  floor: number;
  /** Boxes creatures may use, for the nav builder. */
  bounds: T.Box3;
  /** Under a roof of its own. */
  sheltered?: boolean;
  ambience: string;
  /** Places the pause menu can take you to (the Sampler's stitches). `id` is a key of `spawns`. */
  stations?: { id: string; label: string; detail?: string }[];
  /** A composed view for the title screen; the camera drifts slowly around it. */
  vista?: { pos: V3; look: V3 };
  /** Its solids are in place: whatever was made elsewhere can join them. */
  stood?(): void;
  update?(dt: number, game: Game): void;
  dispose?(): void;
}
/** 'dream': the opening. 'sampler': a bare floor to try things on, which nothing in the game leads to. 'world': a room of the world; which one is in `Area.room`. The rooms of Selvage still answer to 'selvage'. */
export type AreaId = 'selvage' | 'sampler' | 'dream' | 'world';
/** `breath`: await it now and then while building, so that the game can go on meanwhile. */
/** `spawn`: where the hero is going to be put, for a place that is built differently depending on it. */
export type AreaBuilder = (game: Game, mason: Mason, breath?: () => Promise<void>, spawn?: string) => Promise<Area>;

/* ---------- services ---------- */

export interface Fx {
  /** Named burst: 'dust','spark','lint','splash','ember','smoke','blood','thread','ring','pinhit','clink','feather','steam','notion'. */
  burst(name: string, at: V3, opts?: { dir?: V3; count?: number; color?: number; size?: number; speed?: number }): void;
  /** Floating number or word in the world (hits, "+1"). */
  word(text: string, at: V3, color?: number): void;
  /** The reed strikes: a flash, and dust closing in on `at` from all sides. */
  blow(at: V3, power: number): void;
  /** Flat mark on the ground or wall. */
  decal(name: 'splat' | 'scorch' | 'puddle' | 'scuff', at: V3, normal: V3, size: number, color?: number): void;
  /** Slash arc drawn in the air. */
  arc(at: V3, dir: V3, up: V3, radius: number, color?: number): void;
  /** A ribbon behind `object`, until `stop()`. */
  trail(object: T.Object3D, color?: number, width?: number): { stop(): void };
  /** A ring racing out over the ground (or the plane `up` stands on), with dust under it. */
  shockwave(at: V3, radius: number, color?: number, up?: V3): void;
  /** Thin lines thrown along `dir`: speed, wind, something passing. */
  streaks(at: V3, dir: V3, count?: number, color?: number): void;
  /** One breath of steam. Call it again and again for a leak. */
  steam(at: V3, dir?: V3, size?: number): void;
  update(dt: number, game: Game): void;
}

export interface Sound {
  /**
   * One-shot. Unknown names are ignored, so call it freely. `at` makes it positional. `lasts`, seconds: for a warning, which has to be exactly as long
   * as what it warns of. Say beforehand (`ready`) which lengths there will be. A function for `at`: whatever makes the sound is on the move, and takes it along.
   */
  play(name: string, at?: V3 | (() => V3) | null, opts?: { gain?: number; pitch?: number; lasts?: number }): void;
  /** Have these made now, before anything else, and keep them until the next such list. True when every one that exists can be played at once. */
  ready?(wanted: { name: string; lasts?: number }[]): boolean;
  /** Stop a one-shot that is no longer true: a warning whose blow won't come. */
  cut?(name: string): void;
  /** Continuous layers: 'wind','loom','fire'… 0 stops it. */
  layer(name: string, level: number, at?: V3 | null): void;
  /** 0 calm .. 1 hunted; music follows it. */
  tension(v: number): void;
  area(ambience: string): void;
  /** Where the hero is now: which music, how large it sounds and what lives in the air. Call as they step into a room. */
  place?(p: { region: string; room: string; size: [number, number, number]; open?: boolean }): void;
  /** Have a region's sounds ready; call when a door to it comes near. */
  near?(region: string): void;
  /**
   * Music for a boss of docs/underloom/world.md §7: 'snarl','carder','dowager','murrey','tinea','provost','pike','treadler','reader','kite','snell'.
   * Phase 0 is the silence before; 1, 2, 3 the fight; null when it is over. Also 'ending-hold','ending-finish','ending-tie'.
   */
  boss?(id: string | null, phase?: number): void;
  /** A sound that goes on (an engine, a lamp, a held breath) and moves. Costs nothing while nobody could hear it. */
  loop?(name: string, at: V3 | (() => V3) | null, opts?: { level?: number; pitch?: number }): SoundLoop;
  update(dt: number, game: Game): void;
  muted: boolean;
  dispose(): void;
}

export interface SoundLoop {
  /** 0..1, eased. */
  level(v: number): void;
  pitch(v: number): void;
  stop(): void;
}

export interface TalkLine {
  who: string;
  text: string;
  /** Choices end the line. */
  choices?: { label: string; news?: boolean; goodbye?: boolean; then: () => TalkLine[] | void }[];
  act?: string;
  run?: (game: Game) => void;
}

export interface Ui {
  /** Small line at the lower middle for a few seconds. */
  toast(text: string, kind?: 'plain' | 'good' | 'bad'): void;
  /** Big area card: title and subtitle. */
  title(title: string, subtitle: string): void;
  /** Draw the whole picture itself, a map say. True if it did, and the world isn't drawn. */
  draw?(renderer: import('three').WebGLRenderer): boolean | void;
  /** Get the map and the menus' pictures ready behind the loading screen: see world/warm.ts. */
  warm?(renderer: import('three').WebGLRenderer): void;
  /** The name of a room, small, for a moment. */
  place?(name: string): void;
  /** A map board has been read: opens the map and copies that region's rooms on to it, in outline. */
  board?(region: string): void;
  /** Runs a conversation; resolves when it closes. Freezes the hero meanwhile. */
  talk(speaker: Entity, lines: TalkLine[]): Promise<void>;
  /** Modal list: shop, travel, bench. Resolves with the chosen id or null. */
  choose(title: string, options: ChooseOption[], note?: string): Promise<string | null>;
  /** Fade to a colour and back around `mid`. */
  fade(mid: () => void | Promise<void>, seconds?: number): Promise<void>;
  /** Teaching prompt with key glyphs: "Jump", 'jump'. Shows once per id. */
  hint(id: string, text: string, action?: string): void;
  /** The card for something just handed over: what it is, one line, how to use it. */
  got?(item: { kind: PlanItemKind; name: string; line: string; how?: string }): void;
  /** A stitch learned: its name, what it gives and the right keys. Resolves when the player has read it. */
  stitch?(id: string): Promise<void>;
  /** True while a menu or conversation has the controls. */
  readonly busy: boolean;
  /** There is a title screen to come before anybody plays. */
  readonly standing: boolean;
  /** Nobody would feel a short stop: the screen is curtained, or the title stands and nothing has been pressed lately. */
  readonly calm: boolean;
  /** Opens the tuning panel. */
  bench?(): void;
  /** Who the hero is talking to, for the camera to frame. */
  readonly talking?: Entity | null;
  /** How the current speaker should carry themselves: the line's `act`, and whether they are still talking. */
  readonly act?: { who: string; act: string; typing: boolean } | null;
  /** Called after the camera is placed each step; the title screen moves it here. */
  view?(camera: T.PerspectiveCamera, dt: number): void;
  /** Called after the frame is drawn, for the speaker's portrait. */
  overlay?(renderer: T.WebGLRenderer): void;
  update(dt: number, game: Game): void;
  dispose(): void;
}
export interface ChooseOption {
  id: string;
  label: string;
  detail?: string;
  /** Under the detail, one to a line. */
  lines?: string[];
  cost?: string;
  disabled?: boolean;
}

/** Numbers you can change live in the Sampler's workbench. Keep every feel constant here. */
export interface Tuning {
  [group: string]: Record<string, number>;
}
/** Range and label for a tuning number, for the workbench panel. */
export interface Knob {
  group: string;
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
}

export interface Game {
  scene: T.Scene;
  camera: T.PerspectiveCamera;
  renderer: T.WebGLRenderer;
  /** Seconds of game time (stops in menus and hit-stop). */
  time: number;
  input: Input;
  solids: Solids;
  things: Registry;
  bus: Bus;
  player: Player;
  area: Area;
  fx: Fx;
  sound: Sound;
  ui: Ui;
  tuning: Tuning;
  knobs: Knob[];
  /** Saved between visits. Plain JSON. */
  save: Save;
  cheats: { god: boolean; showAi: boolean; showSolids: boolean; timescale: number };
  /** Set on a room's own window on the game: the game behind it. Use `root(game)` from bus.ts. */
  readonly root?: Game;

  /** Rooms that come and go round the hero. Null in the Sampler. */
  world: import('../world/stream').World | null;
  /** 'world': `spawn` is a room, and where in it: 'thrums.stair', 'thrums.stair:bed', 'thrums.stair:th-3' (a door), 'selvage.town:gate'. */
  go(area: AreaId, spawn?: string, opts?: { /** No card with the place's name. */ quiet?: boolean; /** Milliseconds to wait for what is seen through its arches. */ patience?: number; seconds?: number }): Promise<boolean>;
  /** Scripted moments (story/director.ts): has the camera after everybody else. While `on`, no area card shows. */
  director?: { view(camera: import('three').PerspectiveCamera, dt: number): void; step(dt: number): void; readonly on: boolean; readonly stood: string | null };
  /** Something has happened for good: '#snarl'. Doors, people and rooms hear of it on the bus as 'flag'. */
  done(flag: string): void;
  /** Freeze the simulation briefly for impact. */
  hitstop(seconds: number): void;
  shake(amount: number, at?: V3): void;
  /** Anything waiting for `node` removal, async models etc. should check this. */
  readonly signal: AbortSignal;
}

/** Upgrades found, and what is worn and fitted. Notions owned are in `Save.notions`. */
export interface Kit {
  patches: number;
  spools: number;
  tempers: number;
  pockets: number;
  pins: number;
  /** Notion ids, in the order they were put on. */
  worn: string[];
  crooks: string[];
  crook: string;
  pages: string[];
}
export interface Save {
  area: AreaId;
  spawn: string;
  lint: number;
  notions: Record<string, number>;
  /** Logbook: scan id -> card seen. */
  log: Record<string, { title: string; sort: string; text: string; tone: string; facts?: string[] }>;
  flags: Record<string, number>;
  commissions: Record<string, 'open' | 'done' | 'paid'>;
  /** Seconds played, and when last. */
  played: number;
  when: number;
  /** The state they were in, so that coming back is neither a meal lost nor a wound healed. */
  body?: { hp: number; thread: number };
  /** The Nib in their arms: who it is, so the same one is there after a gate or a reload. */
  arms?: object | null;
  /** What Ravel has become: sim/items.ts. */
  kit?: Kit;
  /** The world: which room, and which room the last bed is in. */
  room: string;
  bedRoom: string;
  /** Where in it, when there was no bed: they lay down by something warm. */
  camp?: { at: [number, number, number]; yaw: number };
  /** Which of the Sampler's stitches they were last at. */
  station?: string;
  /** Where the dropped lint lies. */
  knotRoom: string;
  /** Stitches known, and keys carried, by id. */
  stitches: string[];
  keys: string[];
  /** Planned items taken, events that have happened ('#snarl'), latches and seals that are open. */
  taken: Record<string, 1>;
  events: Record<string, 1>;
  doors: Record<string, 1>;
  /** What a room remembers of itself, how often it has been entered, and how many of each animal live there. */
  rooms: Record<string, Record<string, number>>;
  seen: Record<string, number>;
  heads: Record<string, Record<string, number>>;
  settings: { sound: number; music: number; sensitivity: number; invertY: boolean; shake: boolean; pixels: number; /** Reduced loudness: loud things come down to meet quiet ones. */ soft?: boolean; /** The small map in the corner. Unset: on, except on a phone. */ corner?: boolean; /** Less flashing: white hits are dimmed and nothing blinks. */ dim?: boolean; /** Help in fights. `slow`: warnings last this many times as long (1 .. 2). `hearts`: this many more stitches. */ assist?: { slow?: number; hearts?: number } } & import('../ui/prefs').Prefs;
  /** What the map shows. Only ui/known.ts writes it. */
  map?: import('../ui/known').MapSave;
  /** For what people say. Only story/ writes it: how the hero died last, and the last rumour heard. */
  story?: { died?: { cause: string; by: string; room: string }; rumour?: { id: string; at: number }; words?: Record<string, string> };
}

/* ---------- events ---------- */

export interface Events {
  /** Something made a noise creatures can hear. radius in metres. */
  noise: { at: V3; radius: number; source: Entity | null; kind: string };
  hit: { target: Entity; hit: Hit; result: HitResult };
  death: { who: Entity; by: Entity | null; cause: HitKind };
  /** Hero footfall / landing / jump, for sound and dust. */
  step: { at: V3; surface: SurfaceName; speed: number };
  land: { at: V3; surface: SurfaceName; speed: number };
  jump: { at: V3; kind: 'ground' | 'wall' | 'air' | 'pole' | 'pogo' };
  dash: { at: V3; dir: V3 };
  line: { at: V3; kind: 'fire' | 'latch' | 'miss' | 'release' };
  pin: { at: V3; kind: 'throw' | 'stick' | 'clink' | 'recall' | 'flesh' };
  scan: { card: ScanCard; first: boolean; target: Entity };
  pickup: { kind: string; at: V3; count: number };
  notion: { id: string; count: number };
  /** The hero was given something from the plan. */
  item: { id: string; kind: PlanItemKind; what: string | number };
  /** Another head on the Crook. */
  head: { id: string };
  /** The hero rang their own bell. It reaches `radius` metres and gets there at 26 m/s. `call`: held, the thin note for friends. */
  toll: { at: V3; radius: number; call?: boolean };
  /** Red thread: pull k of n came out of `what`; k = n is the last. */
  unpick: { what: Entity; k: number; n: number };
  eat: { who: Entity; what: string; pips: number };
  sleep: { at: V3 };
  /** Everything has been cleared away and put up afresh: after a loading screen, a death, a gate. Not when walking from room to room. */
  area: { id: AreaId };
  /** The hero has stepped into a room. `first`: never been here. `region`: it is another region than the last. */
  room: { id: string; from: string | null; first: boolean; region: boolean };
  /** An event that has happened for good. */
  flag: { flag: string };
  /** A bell was struck: bells are how this world talks. pitch 0..1. */
  bell: { at: V3; pitch: number; source: Entity | null };
  break: { what: Entity; at: V3 };
  ignite: { what: Entity };
  mood: { who: Entity; mood: string };
  commission: { id: string; state: 'open' | 'done' | 'paid' };
  talk: { who: Entity; open: boolean };
  /**
   * A boss fight (bosses/fight.ts), told again whenever any of it changes. `hp` 0..1 of the whole, `notches`: where in it the phases change.
   * 'wakes' it has seen you, no readout yet; 'fight'; 'turns' into the next phase; 'open' it is down, hit it; then 'beaten', 'settled' (parted
   * without killing), or 'lost' (you died). ui/ draws it.
   */
  boss: { id: string; name: string; state: 'wakes' | 'fight' | 'turns' | 'open' | 'beaten' | 'settled' | 'lost'; phase: number; hp: number; notches: number[] };
}
