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
import type { Solids } from './solids';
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

export type HitKind = 'strike' | 'plunge' | 'pin' | 'bite' | 'claw' | 'slam' | 'fall' | 'burn' | 'shock' | 'throw' | 'beat';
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
  | 'interact';

export interface Interact {
  /** Verb phrase shown in the prompt, sentence case: "Ring the bell". May change over time. */
  label: string;
  radius: number;
  /** Return false to hide the prompt for now. */
  ready?(): boolean;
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

  /** For the talking portrait: metres from the middle of the face to the edge of the picture. Default from its size. */
  face?: number;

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
/** The same seed always gives the same individual: size, tint, a torn ear. */
export type RigMaker = (seed?: number) => Promise<Rig>;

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
  pole?: { a: V3; b: V3; stance: 'stand' | 'hang' | 'climb'; /** Hanging: turn round the bar, radians, + = feet towards `yaw`. */ turn: number } | null;
  /** While `move` is 'ledge': where the hands are, and 0..1 through pulling up (0 = hanging still). The hero faces the wall. */
  ledge?: { lip: V3; climb: number } | null;
  /** Metres the feet just jumped up a kerb, easing back to 0. Draw the model this much lower so stairs look smooth. */
  stepped?: number;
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
  /** Food pips in the belly, and how many a night's sleep costs. */
  food: number;
  foodMax: number;
  foodSleep: number;
  pins: number;
  pinsMax: number;
  /** Notion id -> how many. */
  notions: Map<string, number>;
  /** Lint: small change. */
  lint: number;

  hurt(hit: Hit, game: Game): HitResult;
  heal(n: number): void;
  feed(pips: number): void;
  /** Move instantly and kill momentum. */
  place(pos: V3, yaw: number): void;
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
}

export interface Spawn {
  pos: V3;
  yaw: number;
}

export interface Area {
  id: AreaId;
  title: string;
  subtitle: string;
  palette: Palette;
  spawns: Record<string, Spawn>;
  /** Falling below this puts you back on the last safe ground. */
  floor: number;
  /** Boxes creatures may use, for the nav builder. */
  bounds: T.Box3;
  /** Is the hero safe from the Beat here? */
  sheltered?: boolean;
  /** Does the Toll cycle run here? Seconds of calm, or 0 for only when called. */
  calm: number;
  ambience: string;
  /** Places the pause menu can take you to (the Sampler's stitches). `id` is a key of `spawns`. */
  stations?: { id: string; label: string; detail?: string }[];
  /** A composed view for the title screen; the camera drifts slowly around it. */
  vista?: { pos: V3; look: V3 };
  update?(dt: number, game: Game): void;
  dispose?(): void;
}
export type AreaId = 'selvage' | 'sampler';
export type AreaBuilder = (game: Game, mason: Mason) => Promise<Area>;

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
  /** One-shot. Unknown names are ignored, so call it freely. `at` makes it positional. */
  play(name: string, at?: V3 | null, opts?: { gain?: number; pitch?: number }): void;
  /** Continuous layers: 'wind','loom','fire'… 0 stops it. */
  layer(name: string, level: number, at?: V3 | null): void;
  /** 0 calm .. 1 hunted; music follows it. */
  tension(v: number): void;
  area(ambience: string): void;
  update(dt: number, game: Game): void;
  muted: boolean;
  dispose(): void;
}

export interface TalkLine {
  who: string;
  text: string;
  /** Choices end the line. */
  choices?: { label: string; then: () => TalkLine[] | void }[];
  act?: string;
  run?: (game: Game) => void;
}

export interface Ui {
  /** Small line at the lower middle for a few seconds. */
  toast(text: string, kind?: 'plain' | 'good' | 'bad'): void;
  /** Big area card: title and subtitle. */
  title(title: string, subtitle: string): void;
  /** Runs a conversation; resolves when it closes. Freezes the hero meanwhile. */
  talk(speaker: Entity, lines: TalkLine[]): Promise<void>;
  /** Modal list: shop, travel, bench. Resolves with the chosen id or null. */
  choose(title: string, options: ChooseOption[], note?: string): Promise<string | null>;
  /** Fade to a colour and back around `mid`. */
  fade(mid: () => void | Promise<void>, seconds?: number): Promise<void>;
  /** Teaching prompt with key glyphs: "Jump", 'jump'. Shows once per id. */
  hint(id: string, text: string, action?: string): void;
  /** True while a menu or conversation has the controls. */
  readonly busy: boolean;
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

/** The Toll cycle. Owned by sim/cycle.ts. */
export interface Cycle {
  phase: 'calm' | 'toll' | 'beat' | 'hush';
  /** Seconds left in the phase; Infinity when it only runs on call. */
  left: number;
  /** 0..1 how hard the Beat is pressing now, for shake, sound and light. */
  force: number;
  /** Seconds since the reed last struck; large when it hasn't. The picture of the blow hangs on this. */
  since: number;
  /** 0..1 how far the reed is drawn up for the next blow. 0 outside the Beat, 1 the moment before it falls. */
  gather: number;
  call(): void;
  /** Creatures and hero ask this: is this point safe during the Beat? */
  covered(at: V3): boolean;
  update(dt: number, game: Game): void;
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
  cycle: Cycle;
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

  go(area: AreaId, spawn?: string): Promise<void>;
  /** Freeze the simulation briefly for impact. */
  hitstop(seconds: number): void;
  shake(amount: number, at?: V3): void;
  /** Anything waiting for `node` removal, async models etc. should check this. */
  readonly signal: AbortSignal;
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
  /** The state they were in, so that coming back is neither a meal lost nor a wound healed. */
  body?: { hp: number; food: number; thread: number };
  /** The Nib in their arms: who it is, so the same one is there after a gate or a reload. */
  arms?: object | null;
  settings: { sound: number; music: number; sensitivity: number; invertY: boolean; shake: boolean; pixels: number };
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
  eat: { who: Entity; what: string; pips: number };
  cycle: { phase: Cycle['phase'] };
  sleep: { at: V3; ok: boolean };
  area: { id: AreaId };
  /** A bell was struck: bells are how this world talks. pitch 0..1. */
  bell: { at: V3; pitch: number; source: Entity | null };
  break: { what: Entity; at: V3 };
  ignite: { what: Entity };
  mood: { who: Entity; mood: string };
  commission: { id: string; state: 'open' | 'done' | 'paid' };
  talk: { who: Entity; open: boolean };
}
