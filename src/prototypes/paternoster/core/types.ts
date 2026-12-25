/** The contracts between the parts of the game. Read this first. */
import type * as THREE from 'three';
import type { Bus } from './bus';
import type { Rng } from './rng';
import type { CamRig } from '../look/camera';
import type { Stage } from '../look/stage';

// ───────────────────────────── kit ─────────────────────────────

/** Each slot changes your outline and one verb: tool = hit, arm = finisher, gun = shoot, legs = dodge, back = soup, head = a passive. */
export type Slot = 'tool' | 'gun' | 'head' | 'back' | 'arm' | 'legs' | 'device';
export const SLOTS: readonly Slot[] = ['tool', 'arm', 'gun', 'head', 'back', 'legs', 'device'];
/** Standard issue, Off the books, One of one. */
export type Grade = 'issue' | 'offbook' | 'oneoff';

/** All are fractions added together: { speed: 0.1 } is +10%. `guard` 0.1 means 10% less damage taken. */
export type Stat =
  | 'hp' | 'speed' | 'guard' | 'toolDmg' | 'toolSpeed' | 'reach' | 'finisherDmg' | 'push'
  | 'gunDmg' | 'gunSpeed' | 'ammo' | 'crit' | 'critDmg' | 'dodgeCd' | 'soupHeal' | 'soupCd'
  | 'deviceCd' | 'deviceDmg' | 'luck' | 'overtime' | 'leech' | 'lamp';
export type Mods = Partial<Record<Stat, number>>;

/** Behaviour hung on an item or implant. Every hook is optional. */
export interface Hooks {
  /** After the hero hurts a foe. `h.via` says how; check it to avoid chain reactions. */
  hit?(g: Game, h: HitInfo): void;
  kill?(g: Game, foe: Foe, h: HitInfo): void;
  hurt?(g: Game, amount: number, from: Foe | null): void;
  dodge?(g: Game): void;
  soup?(g: Game): void;
  shoot?(g: Game): void;
  device?(g: Game): void;
  finisher?(g: Game, x: number, z: number): void;
  tick?(g: Game, dt: number): void;
}
export interface Trait {
  /** One plain sentence with the numbers in it. */
  text: string;
  mods?: Mods;
  hooks?: Hooks;
}

export type SwingShape = 'sweep' | 'jab' | 'slam' | 'spin' | 'grab';
export interface Swing {
  shape: SwingShape;
  /** × base tool damage. */
  dmg: number;
  /** Metres from the hero's centre. */
  reach: number;
  /** Degrees, for sweeps and jabs. Slams hit a circle of `radius` at `reach`. */
  arc?: number;
  radius?: number;
  /** Seconds from the press to contact, then until the next swing can start. */
  hitAt: number;
  end: number;
  /** Metres of forward step. */
  step?: number;
  /** Knockback in m/s. */
  push?: number;
  /** Seconds of dizziness. */
  daze?: number;
  status?: Status;
}
export interface ToolSpec {
  /** Two or three light swings. The bolt-on arm then finishes the combo. */
  swings: Swing[];
  /** What it's made of, for sound and sparks. */
  stuff: Stuff;
}
export interface ArmSpec {
  finisher: Swing;
  /** Called on contact, on top of the swing's damage. */
  effect?(g: Game, x: number, z: number, targets: Foe[]): void;
  stuff: Stuff;
}
export interface GunSpec {
  dmg: number;
  /** Shots per second. */
  rate: number;
  speed: number;
  count?: number;
  /** Degrees. */
  spread?: number;
  /** Metres. */
  range?: number;
  pierce?: number;
  bounce?: number;
  /** Lobbed: lands where aimed. */
  lob?: boolean;
  splash?: number;
  push?: number;
  status?: Status;
  homing?: number;
  /** Ammo used per press. */
  cost?: number;
  /** Rounds in one crate of ammo, and the most you can carry. */
  max: number;
  /** Projectile look. Built once and reused. */
  shot?(): THREE.Object3D;
  sound?: 'rivet' | 'pop' | 'hose' | 'whirr' | 'thump' | 'zap' | 'twang';
}
export interface LegsSpec {
  /** How you dodge. */
  dodge: 'roll' | 'dash' | 'hop' | 'skate' | 'ram';
  dist: number;
  time: number;
  cd: number;
  /** Seconds you can't be hurt. */
  safe: number;
  /** Dodges stored. */
  charges?: number;
  land?(g: Game, x: number, z: number): void;
  /** How it walks: ordinary legs, bouncing, rolling on wheels or tracks, stilts. */
  gait: 'walk' | 'bounce' | 'roll' | 'stilt' | 'stomp';
  /** Extra height of the hips in metres. */
  lift?: number;
}
export interface BackSpec {
  /** Seconds between soups, share of health healed. Defaults come from tuning. */
  cd?: number;
  heal?: number;
  /** What else soup does with this on your back. */
  soup?(g: Game): void;
}
export interface DeviceSpec {
  cd: number;
  /** Returns false if it couldn't be used (cooldown isn't spent). */
  use(g: Game): boolean | void;
}

/** A model hung on the hero. Origins and axes per slot are in hero/frame.ts. */
export interface KitModel {
  object: THREE.Object3D;
  /** legs only: a separate right-hand piece. Otherwise legs are one chassis. */
  right?: THREE.Object3D;
  /** Loose parts: called every frame with the hero's motion. */
  update?(dt: number, m: KitMotion): void;
}
export interface KitMotion {
  t: number;
  /** Metres per second. */
  speed: number;
  /** Local velocity: +z forwards, +x to the model's left. */
  vx: number;
  vz: number;
  /** Turning, rad/s. */
  turn: number;
  /** 0–1 pulses that fade after the event. */
  swing: number;
  hit: number;
  shoot: number;
  soup: number;
  dodge: number;
  /** 0–1 health. */
  hp: number;
}

export interface ItemDef {
  id: string;
  slot: Slot;
  name: string;
  /** Deadpan, one line, under 90 characters. */
  blurb: string;
  grade: Grade;
  /** First floor it can drop on (1–3). */
  from?: 1 | 2 | 3;
  mods?: Mods;
  /** What makes it different to use. Required for offbook and oneoff. */
  trait?: Trait;
  tool?: ToolSpec;
  arm?: ArmSpec;
  gun?: GunSpec;
  legs?: LegsSpec;
  back?: BackSpec;
  device?: DeviceSpec;
  model(stage: Stage): KitModel;
}

export interface ImplantDef {
  id: string;
  name: string;
  /** Tier 1–3. */
  text(tier: number): string;
  slots: readonly Slot[];
  /** Heavy implants cost one more solder and are rarer. */
  heavy?: boolean;
  mods?(tier: number): Mods;
  hooks?(tier: number): Hooks;
}
/** One implant socket: pick one of the choices, then raise it to tier 3 with solder. */
export interface Socket {
  choices: string[];
  pick: string | null;
  tier: number;
}
/** A particular item in your bag. */
export interface Item {
  uid: number;
  def: string;
  /** Its strength. Bigger is better: see power() in core/tuning.ts. */
  volts: number;
  sockets: Socket[];
  isNew?: boolean;
}

// ───────────────────────────── bodies ─────────────────────────────

export type Stuff = 'metal' | 'wood' | 'cloth' | 'glass' | 'meat' | 'stone' | 'paper' | 'rubber' | 'electric';
/** damp: slow. dizzy: can't act. live: shocked, takes damage over time. rusty: takes more damage. */
export type Status = 'damp' | 'dizzy' | 'live' | 'rusty';

export interface Body {
  x: number;
  z: number;
  /** Floor height plus any hop. */
  y: number;
  vx: number;
  vz: number;
  /** Knockback, decays. */
  kx: number;
  kz: number;
  r: number;
  h: number;
  yaw: number;
  hp: number;
  hpMax: number;
  dead: boolean;
  /** Seconds left of each. */
  status: Record<Status, number>;
}

export interface HitInfo {
  foe: Foe;
  amount: number;
  crit: boolean;
  via: 'tool' | 'finisher' | 'gun' | 'device' | 'implant' | 'dodge';
  /** Direction of the blow. */
  dx: number;
  dz: number;
  killed: boolean;
}

export type FoeKind =
  | 'sweeper' | 'meter' | 'clerk' | 'radiator' | 'doorman' | 'tannoy' | 'chute' | 'geyser' | 'linesman'
  | 'concierge' | 'boiler' | 'longlift';

/** What a foe looks like and how it moves its body. */
export interface FoeView {
  object: THREE.Object3D;
  /** Called every frame after the foe has thought and moved. */
  pose(f: Foe, dt: number, t: number): void;
  flash(v: number): void;
  tint(r: number, g: number, b: number, k: number): void;
  /** 0 solid – 1 dissolved. */
  gone(v: number): void;
  dispose(): void;
}
export interface FoeDef {
  kind: FoeKind;
  name: string;
  /** For the encounter mixer. */
  role: 'fodder' | 'swarm' | 'ranged' | 'tank' | 'shield' | 'support' | 'spawner' | 'exploder' | 'ambush' | 'boss';
  /** In light tool hits at equal power (1 = dies in one). */
  toughness: number;
  /** Share of the hero's base health per hit (0.1 = ten hits). */
  bite: number;
  speed: number;
  r: number;
  h: number;
  /** Knockback divisor. Infinity never moves. */
  mass: number;
  /** Encounter budget. */
  cost: number;
  overtime: number;
  stuff: Stuff;
  view(stage: Stage, f: Foe): FoeView;
  /** Runs once after spawning. */
  init?(f: Foe, g: Game): void;
  /** Set f.wx/f.wz (wanted velocity), f.yaw, f.state; attack with g.*. Not called while dizzy or dead. */
  think(f: Foe, g: Game, dt: number): void;
  /** Change or refuse a hit. Return the new amount. */
  guard?(f: Foe, g: Game, amount: number, dx: number, dz: number, how: { via: HitInfo['via']; crit: boolean; splash: boolean }): number;
  onDeath?(f: Foe, g: Game): void;
}
/** Modifiers on promoted (elite) foes. */
export type Quirk = 'brisk' | 'padded' | 'charged' | 'twinned' | 'magnetic' | 'leaky' | 'loud' | 'sprung';

export interface Foe extends Body {
  id: number;
  kind: FoeKind;
  def: FoeDef;
  view: FoeView;
  bite: number;
  /** Wanted velocity in m/s; the simulation applies status, separation and walls. */
  wx: number;
  wz: number;
  state: string;
  /** Seconds in this state. */
  st: number;
  /** Seconds since spawn. */
  age: number;
  /** 0–1: how far through winding up an attack. Drives poses and telegraphs. */
  tell: number;
  /** 0 idle, 1 has noticed the hero. */
  awake: boolean;
  quirks: Quirk[];
  promoted: boolean;
  /** Set by a tannoy: seconds of being shouted at (faster, tougher). */
  hyped: number;
  enc: Encounter | null;
  /** Per-foe scratch space for think() and pose(). */
  mem: Record<string, number>;
  /** 0–1 pulse after being hurt. */
  ouch: number;
  /** Off the ground, untouchable (mid-drop, inside a chute). */
  away: boolean;
}

export interface Shot {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  dmg: number;
  from: 'hero' | 'foe' | 'friend';
  life: number;
  gravity: number;
  pierce: number;
  bounce: number;
  splash: number;
  push: number;
  homing: number;
  status?: Status;
  via: HitInfo['via'];
  object: THREE.Object3D | null;
  spin: number;
  hits: Set<number>;
  owner: Foe | null;
  dead: boolean;
  onHit?(g: Game, s: Shot, target: Foe | null): void;
  onLand?(g: Game, s: Shot): void;
}
export type ShotSpec = Partial<Shot> & Pick<Shot, 'x' | 'z' | 'vx' | 'vz' | 'dmg' | 'from'>;

// ───────────────────────────── land ─────────────────────────────

export type FloorId = 0 | 1 | 2 | 3; // 0 is the landing (hub)

/** Colours and weather. All colours are display-space hex. */
export interface Mood {
  fog: number;
  fogNear: number;
  fogFar: number;
  sky: number;
  ground: number;
  sun: number;
  sunDir: readonly [number, number, number];
  wet: number;
  wind: number;
  weather: 'none' | 'rain' | 'snow' | 'steam' | 'dust';
  /** The hero's lamp reach in metres. */
  lamp: number;
}
export interface Spot {
  x: number;
  z: number;
}
export interface Encounter extends Spot {
  id: number;
  kind: 'patrol' | 'ambush' | 'arena' | 'horde' | 'guard' | 'boss';
  /** The hero coming this close starts it. */
  r: number;
  /** Where foes can appear (at least 4). */
  spots: Spot[];
  /** 1 = a couple of sweepers. */
  budget: number;
  waves: number;
  promoted?: boolean;
  /** Gates that shut until it's over. */
  gates: number[];
  boss?: FoeKind;
  state: 'idle' | 'live' | 'done';
}
export interface Gate extends Spot {
  id: number;
  shut: boolean;
  /** The land owns collision and animation. */
  set(shut: boolean): void;
}
export interface Prop extends Spot {
  id: number;
  kind: 'crate' | 'chest' | 'bigchest' | 'soup' | 'ammo' | 'switch' | 'tenant' | 'lift' | 'bench' | 'stall' | 'mirror' | 'hatch' | 'other';
  r: number;
  h: number;
  /** Hits to break it, 0 if it can't be broken. */
  hp: number;
  stuff: Stuff;
  /** Text on the prompt: "Open", "Pull". Missing = not usable. */
  label?: string;
  used: boolean;
  /** Bodies bump into it. */
  solid: boolean;
  tag?: string;
  object: THREE.Object3D;
  /** The simulation calls these; loot and rewards are its job, looks are the land's. */
  onUse?(g: Game): void;
  onHit?(g: Game, dx: number, dz: number): void;
  onBreak?(g: Game, dx: number, dz: number): void;
}
export type PropKindOf = Prop['kind'];
/** Stretches of the critical path, in order, for the map, the music and the objective line. */
export interface Beat extends Spot {
  kind: 'start' | 'walk' | 'fight' | 'rest' | 'loot' | 'arena' | 'setpiece' | 'secret' | 'boss' | 'exit';
  label?: string;
  /** On the way to the exit, or a side path. */
  main: boolean;
  r: number;
}
export interface Land {
  floor: FloorId;
  name: string;
  sub: string;
  seed: number;
  mood: Mood;
  /** Rooms with a roof, as [x0, z0, x1, z1]: no rain or snow falls in them. */
  dry?: [number, number, number, number][];
  /** One cell is 1 m. Index = (z - oz) * w + (x - ox). 0 blocked, 1 floor. */
  grid: { w: number; h: number; ox: number; oz: number; walk: Uint8Array };
  start: Spot & { yaw: number };
  encounters: Encounter[];
  gates: Gate[];
  props: Prop[];
  beats: Beat[];
  /** On the landing: where each tenant you've found lives. */
  homes?: { id: string; x: number; z: number; yaw: number }[];
  root: THREE.Group;
  heightAt(x: number, z: number): number;
  /** Push a circle out of walls, props and shut gates. */
  /** Push a circle out of walls and furniture; `bare` minds the walls only. */
  collide(p: Spot, r: number, bare?: boolean): void;
  /** Can a shot or a glance get from a to b? */
  sight(ax: number, az: number, bx: number, bz: number): boolean;
  /** Distance to the first wall in a direction, at most `max`. For the head lamp's shadows. */
  ray(x: number, z: number, dx: number, dz: number, max: number): number;
  update(dt: number, t: number, g: Game): void;
  dispose(): void;
}

// ───────────────────────────── look ─────────────────────────────

export type Burst = 'spark' | 'chip' | 'dust' | 'steam' | 'paper' | 'glass' | 'oil' | 'coin' | 'soup' | 'bolt' | 'ember' | 'splash' | 'feather' | 'smoke' | 'star';
export type Telegraph = {
  /** 0–1 fill; it goes off at 1. */
  set(k: number): void;
  move(x: number, z: number, yaw?: number): void;
  end(): void;
};
export interface Fx {
  burst(kind: Burst, x: number, y: number, z: number, o?: { dx?: number; dz?: number; power?: number; n?: number; color?: number }): void;
  ring(x: number, z: number, r: number, color: number, life?: number): void;
  /** Danger on the floor. Always drawn above the floor and never hidden by it. */
  circle(x: number, z: number, r: number, color?: number): Telegraph;
  lane(x: number, z: number, yaw: number, length: number, width: number, color?: number): Telegraph;
  fan(x: number, z: number, yaw: number, r: number, arcDeg: number, color?: number): Telegraph;
  number(x: number, y: number, z: number, text: string, style?: 'hit' | 'crit' | 'hurt' | 'heal' | 'info'): void;
  /** The smear a tool leaves. */
  slash(x: number, y: number, z: number, yaw: number, reach: number, arcDeg: number, color: number, flip: boolean): void;
  beam(ax: number, ay: number, az: number, bx: number, by: number, bz: number, color: number, life?: number, width?: number): void;
  /** Stays for the rest of the floor. */
  mark(kind: 'scorch' | 'oil' | 'scratch' | 'wet' | 'bolts', x: number, z: number, size: number): void;
  /** Column of light over something worth walking to. Returns a remover. */
  pillar(x: number, z: number, color: number): () => void;
  /** Dark blob under a body, for this frame only. */
  shadow(x: number, y: number, z: number, r: number): void;
  update(dt: number, t: number): void;
  clear(): void;
  dispose(): void;
}

// ───────────────────────────── input ─────────────────────────────

export interface Input {
  /** Screen space, length 0–1: +x right, +z down the screen (toward the camera). */
  mx: number;
  mz: number;
  /** World point under the mouse, or a direction from the right stick; null = aim for me. */
  aim: Spot | null;
  tool: boolean;
  gun: boolean;
  /** True for one step after the press. */
  dodge: boolean;
  soup: boolean;
  use: boolean;
  device: [boolean, boolean, boolean];
  wave: boolean;
  bag: boolean;
  map: boolean;
  pause: boolean;
}

// ───────────────────────────── game ─────────────────────────────

export interface Hero extends Body {
  /** What it's doing now. */
  act: 'free' | 'swing' | 'dodge' | 'soup' | 'down' | 'wave';
  /** Seconds in this act. */
  st: number;
  swing: Swing | null;
  /** 0, 1, 2… ; the finisher has index -1. */
  combo: number;
  dodgeDir: Spot;
  ammo: number;
  ammoMax: number;
  /** Seconds left. */
  soupCd: number;
  soupMax: number;
  dodgeCd: number;
  dodgeMax: number;
  charges: number;
  deviceCd: [number, number, number];
  deviceMax: [number, number, number];
  fuses: number;
  safe: number;
  /** Aim direction, for the shoulder gun. */
  aimYaw: number;
  pulse: { swing: number; hit: number; shoot: number; soup: number; dodge: number };
}

/** What foes, kit and scenery can do to the world. */
export interface Game {
  readonly stage: Stage;
  readonly cam: CamRig;
  readonly fx: Fx;
  readonly bus: Bus;
  readonly rng: Rng;
  readonly land: Land;
  readonly hero: Hero;
  readonly foes: Foe[];
  readonly shots: Shot[];
  readonly friends: Friend[];
  /** Seconds of simulated time. */
  time: number;
  /** Volts of this floor's foes. */
  level: number;
  /** 1–3: how many times you've gone over the top. */
  turn: number;

  /** Final value of a stat: 1 + everything you're wearing. */
  stat(s: Stat): number;
  /** Tool damage of a ×1 swing right now. Use for implants and devices so they scale. */
  base(slot?: 'tool' | 'gun' | 'device'): number;

  spawn(kind: FoeKind, x: number, z: number, o?: { promoted?: boolean; quirks?: Quirk[]; enc?: Encounter | null; awake?: boolean }): Foe;
  shoot(spec: ShotSpec): Shot;
  /** The hero (or a friend) hurts a foe. `amount` is absolute; start from base(). */
  /** `splash`: from a blast, so shields can tell. `quiet`: no damage number. */
  hurtFoe(f: Foe, amount: number, dx: number, dz: number, o?: { via?: HitInfo['via']; push?: number; status?: Status; crit?: boolean; daze?: number; splash?: boolean; quiet?: boolean }): void;
  /** `share` of the hero's base health, e.g. f.bite. Returns false if dodged. */
  hurtHero(share: number, from: Foe | null, dx: number, dz: number, o?: { push?: number; status?: Status }): boolean;
  /** Everything standing in a circle, cone or lane. */
  foesIn(x: number, z: number, r: number): Foe[];
  heroIn(x: number, z: number, r: number): boolean;
  heroInFan(x: number, z: number, yaw: number, r: number, arcDeg: number): boolean;
  heroInLane(x: number, z: number, yaw: number, length: number, width: number): boolean;
  /** A blast: hurts foes (from hero) or the hero (from foe), breaks crates. */
  blast(x: number, z: number, r: number, from: 'hero' | 'foe', dmg: number, o?: { push?: number; status?: Status; via?: HitInfo['via'] }): void;
  nearest(x: number, z: number, r: number, ok?: (f: Foe) => boolean): Foe | null;
  heal(share: number): void;
  afflict(b: Body, s: Status, seconds: number): void;
  /** Ask before winding up. Only 3 melee and 1 ranged attack run at once, so a crowd stays readable. Lasts `seconds`. */
  claim(f: Foe, kind: 'melee' | 'ranged', seconds?: number): boolean;
  /** Unit vector to follow the walkable route from here to the hero. */
  route(x: number, z: number): Spot;
  dropLoot(x: number, z: number, o: { item?: Item; coupons?: number; ammo?: boolean; soup?: boolean }): void;
  /** Hit-stop, kick and shake, all from one number 0–1. */
  impact(power: number, dx?: number, dz?: number): void;
  /** Run something later in simulated time. */
  after(seconds: number, fn: () => void): void;
  say(text: string, who?: string): void;
}

/** A tenant you've found, tagging along. */
export interface Friend extends Body {
  id: string;
  name: string;
  /** home: standing about on the landing. follow, throw, cower, wave: on a floor with you. */
  state: string;
  st: number;
  mem: Record<string, number>;
}
