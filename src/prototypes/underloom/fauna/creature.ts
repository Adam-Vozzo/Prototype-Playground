/**
 * One animal's body: moving, falling, climbing, flying, being hit, held, eaten, drawn. What it wants is decided in
 * brain.ts and the species files; they steer it through `go`, `play`, `grab` and `strike` and never touch the rig.
 */
import * as T from 'three';
import type { Entity, Events, Game, Hit, HitKind, HitResult, Interact, Player, Rig, RigState, ScanCard, Species, Tag, Traits, V3, SoundLoop } from '../game/types';
import type { Loom } from '../game/game';
import { thing } from '../game/registry';
import { blobShadow, type Blob } from '../player/hero/shadow';
import { clean, slowed, splash } from '../sim/elements';
import { aroundOf, type Around, type Ring } from './around';
import { think, type Behaviour, type Known } from './brain';
import { cardFor } from './cards';
import { invent, type Self } from './names';
import { steer, type Body, type Climb, type Path } from './nav';
import { opine, opinion, regard } from './relations';
import { Senses } from './senses';
import { clamp, flat, societyOf, turnTo, yawTo, type Society } from './society';

export interface SpawnOptions {
  /** Where it sleeps and drags food to. */
  den?: V3;
  /** Points it likes to visit. The Heddle walks them in order. */
  haunts?: V3[];
  /** Snips: hook points to hang from. */
  perches?: V3[];
  /** Start 'asleep', 'tame' (trusts the hero), or 'caged' (hungry, and never leaves the place it is put). */
  mood?: string;
  name?: string;
  /** Be this very individual again: the `self` of one there was before. */
  self?: Self;
  /** It won't leave this box of its own will. */
  home?: T.Box3;
  /** For kinds that come in sizes: 1 is the ordinary one. */
  size?: number;
  /** For rooted kinds: which way it grows. Left out, it finds the nearest floor, wall or ceiling. */
  up?: V3;
}
/** Everything that is true of a whole species. */
export interface Nature {
  species: Species;
  body: Body;
  hp: number;
  mass: number;
  nourish: number;
  traits: Traits;
  /** Damage in quick succession that knocks it silly, and for how long. */
  poise: number;
  /** Once its windup has begun, ordinary blows don't talk it out of it. */
  braced?: boolean;
  daze: number;
  pace: { walk: number; run: number; accel: number; turn: number };
  /** `cone` is the cosine of half its field of view. */
  sight: { range: number; cone: number };
  /** Multiplies the radius of every noise. */
  hearing: number;
  flies?: boolean;
  /** At home in water at least `deep` metres; `land` is the best speed it manages out of it. */
  swims?: { deep: number; land: number };
  /** Grows where it is put and stays there: from the nearest floor, wall or ceiling, or for choice from what is overhead. */
  rooted?: 'near' | 'over';
  /** Minds bright places. */
  shy?: boolean;
  /** 0..1 how good it is to sit next to on a cold night. */
  warm?: number;
  /** Share of its own mass it can take hold of. Default 0.7. */
  lift?: number;
  /** Nothing of it is left when it dies. */
  frail?: boolean;
  /** Seconds from fed to starving, and from rested to worn out. 0 = never. */
  appetite: number;
  stamina: number;
  voice: { hurt: string; death: string };
  /** How big the k-th one asked for is, 1 being ordinary. `at` is where it is going to live. */
  sizes?(rand: () => number, k: number, at?: V3, game?: Game): number;
  mind(c: Creature): Behaviour[];
  /** Fraction of a blow that gets through; 0 rings off. */
  armour?(c: Creature, hit: Hit): number;
}
export type Going = 'going' | 'there' | 'lost';
type Mode = 'walk' | 'leap' | 'climb' | 'squeeze' | 'fly' | 'hang' | 'swim' | 'root';

/** What animals do to each other is written in the hero's scale (1 or 2 stitches); this makes it count for them. */
const WILD = 8;
const GRAVITY = 30;
const UP = new T.Vector3(0, 1, 0);
const DOWN = new T.Vector3(0, -1, 0);
const SIDES = [DOWN, UP, new T.Vector3(1, 0, 0), new T.Vector3(-1, 0, 0), new T.Vector3(0, 0, 1), new T.Vector3(0, 0, -1)];
const v = new T.Vector3();
const w = new T.Vector3();
const x = new T.Vector3();
const y = new T.Vector3();
const z = new T.Vector3();
const aim = new T.Vector3();
const m = new T.Matrix4();
const q = new T.Quaternion();

export class Creature implements Entity {
  id: number;
  kind: string;
  species: Species;
  tags: Set<Tag>;
  pos: V3;
  vel: V3;
  yaw = 0;
  radius: number;
  height: number;
  node: T.Object3D;
  gone = false;
  pogo = true;
  lockable = true;
  mass: number;
  carry = false;
  carriedBy: Entity | null = null;
  nourish = 0;
  hp: number;
  hpMax: number;
  matter = clean();
  traits: Traits;
  interact?: Interact;
  name: string;
  /** 0 hidden .. 1 plain; other animals see it by this. */
  visibility = 1;

  readonly nature: Nature;
  readonly game: Game;
  readonly society: Society;
  readonly around: Around;
  readonly rig: Rig;
  readonly senses: Senses;
  readonly self: Self;
  /** One of Selvage's own. */
  resident?: boolean;
  opinions = new Map<number, number>();
  needs = { hunger: 0.4, fear: 0, tired: 0.2, wonder: 0 };
  den: V3 | null;
  haunts: V3[];
  perches: V3[];
  home: T.Box3 | null;
  caged: V3 | null = null;
  /** Where it was first put. */
  readonly trailhead: V3;

  dead = false;
  asleep = false;
  /** Down its hole: cannot be seen or hit. */
  tucked = false;
  /** Taken for a thing: nobody locks on to it, and others hardly notice it. */
  passing = false;
  /** Shoving and gravity leave it alone. */
  immovable = false;
  grounded = false;
  /** What it is busy with, for the cards, the overlay and the music. */
  doing = 'waking';
  target: Entity | null = null;
  /** 0..1 how close it is to doing `target` harm. */
  menace = 0;
  /** What it can currently bring to mind, refreshed by think(). */
  known: Known[] = [];
  behaviours: Behaviour[];
  current: Behaviour | null = null;
  /** No changing its mind until this runs out. */
  busy = 0;
  /** Knocked silly for this many more seconds. */
  daze = 0;
  hold: Entity | null = null;
  /** Who last hurt it, and when. */
  sore: { who: Entity; when: number } | null = null;
  /** Until when nothing staggers it: it has just been staggered, and has learned. */
  firm = 0;
  /** Until when it would rather not try that again: its last catch fought its way out. */
  wary = 0;
  /** Who it has just seen hurt a friend, and how long that will keep it running. */
  fright: { who: Entity; until: number } | null = null;
  /** Who had it last, and when: an animal knows who dropped it dinner. */
  hands: { who: Entity; when: number } | null = null;
  meals = 0;
  born = 0;
  /** Seconds it has got nowhere while trying. */
  stuck = 0;
  look: V3 | null = null;
  /** Walk tail first this frame: how a heavy thing is dragged. */
  backwards = false;
  act = 'idle';
  actTime = 0;
  /** Hooks for species that need more than a brain. */
  each: ((dt: number) => void) | null = null;
  ended: (() => void) | null = null;
  heard: ((n: Events['noise'], loud: number) => void) | null = null;
  slain: (() => void) | null = null;
  /** A sense of its own, asked five times a second right after eyes: whatever it finds, it writes into `senses`. */
  feels: (() => void) | null = null;
  /** Too taken up with something to notice the hero further off than this, metres. */
  rapt: number | null = null;
  /** Ground it keeps to when it has the choice. */
  keeps: ((at: V3) => boolean) | null = null;
  /** A bell was heard. Return true if that is all there is to it; otherwise sleepers wake and a near one stops whatever is mid-leap. */
  rung: ((r: Ring) => boolean | void) | null = null;

  mode: Mode;
  up = new T.Vector3(0, 1, 0);
  /** Where a rooted one grows from. */
  root = new T.Vector3();
  /** Nose up or down, in water. */
  private pitch = 0;
  private course: { next: V3; end: V3 } | null = null;
  private wish = new T.Vector3();
  /** The last step or two, off the end of the path. */
  private rest: V3 | null = null;
  private straight: V3 | null = null;
  private shoved = new T.Vector3();
  private speed = 0;
  private moving = false;
  private gait = 'walk';
  private path: Path | null = null;
  private next: Path | null = null;
  private leg = 0;
  private ask = 0;
  private loose = 0;
  private actDur = 0;
  private played = false;
  private arc = { from: new T.Vector3(), to: new T.Vector3(), t: 0, dur: 1, lift: 0 };
  private wall: { climb: Climb; points: V3[]; leg: number; rises: boolean } | null = null;
  private trail = { at: new T.Vector3(), since: 0 };
  private want = new T.Vector3();
  private whisker = 0;
  private detour: { at: V3; left: number } | null = null;
  private rounds = 0;
  private bound = new T.Vector3();
  /** Multiplies how fast it turns, for one step. */
  turnRate = 1;
  private hums = new Map<string, SoundLoop>();
  private facing: V3 | null = null;
  private thought: number;
  private hurtFor = 0;
  private skip = 0;
  private owed = 0;
  /** Length of this step; far animals take long ones. */
  private span = 1 / 60;
  private afloat = false;
  private rot = 0;
  private sunk = 0;
  private flatness = 1;
  private blob: Blob;
  private state: RigState;
  private wasHeld = false;
  /** How fast it was going a step ago: what it brings to a wall. */
  readonly lastVel = new T.Vector3();
  private ignore: { ignore?: import('../game/solids').Mover } = {};

  constructor(game: Game, nature: Nature, rig: Rig, at: V3, opts: SpawnOptions) {
    const base = thing(nature.species, rig.node, ['creature'], at);
    this.id = base.id;
    this.kind = this.species = nature.species;
    this.tags = base.tags;
    this.pos = base.pos;
    this.vel = base.vel;
    this.node = rig.node;
    this.nature = nature;
    this.game = game;
    this.rig = rig;
    this.radius = rig.size.radius;
    this.height = rig.size.height;
    this.society = societyOf(game);
    this.around = aroundOf(game);
    this.self = opts.self ?? invent(nature.species, this.society.rand, this.society.creatures.map((c) => c.name), opts.name);
    this.name = this.self.name;
    this.hpMax = this.hp = Math.round(nature.hp * (0.88 + 0.24 * this.self.temper.bold));
    this.mass = nature.mass;
    this.traits = nature.traits;
    this.den = opts.den?.clone() ?? null;
    this.trailhead = at.clone();
    this.haunts = opts.haunts ?? [];
    this.perches = opts.perches ?? [];
    this.home = opts.home ?? (this.game.area.bounds.containsPoint(at) ? this.game.area.bounds : null);
    this.mode = this.bearing;
    this.thought = this.rand() * 0.2;
    this.yaw = this.rand() * Math.PI * 2;
    this.needs.hunger = 0.2 + this.rand() * 0.45;
    this.needs.tired = this.rand() * 0.5;
    this.born = game.time;
    this.trail.at.copy(at);
    this.senses = new Senses(this);
    this.blob = blobShadow(game.scene);
    this.state = {
      dt: 0,
      time: 0,
      pos: this.pos,
      vel: this.vel,
      yaw: 0,
      up: this.up,
      grounded: true,
      act: 'idle',
      actPhase: 0,
      actTime: 0,
      look: null,
      mood: 0,
      dead: false,
      carrying: false,
    };
    if (opts.mood === 'asleep') this.needs.tired = 1;
    if (opts.mood === 'tame') this.opinions.set(game.player.id, 0.85);
    if (opts.mood === 'caged') {
      this.caged = at.clone();
      this.needs.hunger = 0.7;
      // The cage is seven metres round, and it can see ten beyond that. Up is out.
      this.home = opts.home ?? new T.Box3(at.clone().add(v.set(-17, -3, -17)), at.clone().add(v.set(17, 4.2, 17)));
    }
    if (nature.rooted) this.take(opts.up);
    this.society.join(this);
    this.behaviours = nature.mind(this);
  }
  rand = () => this.society.rand();
  get skin() {
    return this.rig.skin;
  }
  get body() {
    return this.nature.body;
  }
  /** The map of where it lives. */
  get nav() {
    return this.society.navFor(this.caged ? null : this.home);
  }
  get flies() {
    return !!this.nature.flies;
  }
  /** How it gets about when nothing special is going on. Swimmers find out about water by being in it. */
  private get bearing(): Mode {
    return this.nature.rooted ? 'root' : this.nature.flies ? 'fly' : 'walk';
  }
  /** Where it is: in water deep enough to be at home in. */
  get swimming() {
    return this.mode === 'swim';
  }
  /** Somewhere it could go from `from`, by whatever way it goes. */
  stroll(from: V3, far: number): V3 | null {
    const { body, height } = this;
    if (this.mode === 'swim') return this.around.drift(from, far, body.radius, height, this.rand, this.home ? (p) => this.home!.containsPoint(p) : undefined);
    for (let k = this.keeps ? 5 : 1; k--; ) {
      const p = this.nav?.stroll(from, far, body, this.rand, this.home) ?? null;
      if (!p || !this.keeps || this.keeps(p)) return p;
    }
    return null;
  }
  /** Which way its eyes point. */
  get gaze() {
    if (!this.look) return this.yaw + Math.sin(this.game.time * 0.9 + this.id) * (this.act === 'idle' || this.act === 'alert' ? 0.7 : 0.25);
    return this.yaw + clamp(turnTo(this.yaw, yawTo(this.pos, this.look)), -1.1, 1.1);
  }
  eyes(out: V3) {
    if (this.mode === 'hang') return out.copy(this.pos).setY(this.pos.y - 0.05);
    const r = this.body.radius;
    return out.set(this.pos.x + Math.sin(this.yaw) * r, this.pos.y + this.height * 0.85, this.pos.z + Math.cos(this.yaw) * r);
  }
  focus(out: V3) {
    return out.copy(this.pos).setY(this.pos.y + this.height * 0.55);
  }
  /** Where its mouth or hand is now. */
  mouth(out: V3) {
    this.node.updateWorldMatrix(true, false);
    this.rig.mouth.updateWorldMatrix(true, false);
    return out.setFromMatrixPosition(this.rig.mouth.matrixWorld);
  }

  /* ---------- what brains call ---------- */

  /** Head for a place. Call every frame; it stops when you stop calling. */
  go(to: V3, speed: number, near = 0.5, gait?: string): Going {
    this.gait = gait ?? (speed > this.nature.pace.walk * 1.5 ? 'run' : 'walk');
    this.speed = speed;
    if (this.mode === 'root') return to.distanceTo(this.pos) < near ? 'there' : 'lost';
    if (this.nature.flies || this.mode === 'swim') return this.flyTo(to, speed, near);
    if (this.caged && !this.home!.containsPoint(to)) return (this.moving = false), 'lost';
    if (this.mode !== 'walk') return (this.moving = true), 'going';
    const d = flat(to, this.pos);
    if (d < near && Math.abs(to.y - this.pos.y) < 1.3) return 'there';
    this.moving = true;
    const { nav } = this;
    if (!nav) return 'going';
    const now = this.game.time;
    const known = this.next ?? this.path;
    if (now > this.ask && (!known || known.goal.distanceTo(to) > Math.max(0.6, d * 0.12) || (known === this.path && known.state === 'none'))) {
      nav.drop(this.next);
      this.next = nav.find(this.pos, to, this.body, this.shuns());
      this.ask = now + 0.3 + this.rand() * 0.15;
    }
    if (this.next && this.next.state !== 'waiting') {
      this.path = this.next;
      this.next = null;
      this.leg = 0;
    }
    const p = this.path;
    if (!p) return 'going';
    if (p.state === 'none') return (this.moving = false), 'lost';
    if (this.leg >= p.points.length) {
      if (p.whole && d < 2.2 && Math.abs(to.y - this.pos.y) < 1) {
        this.rest = to;
        return 'going';
      }
      if (this.next) return 'going';
      this.moving = false;
      return 'lost';
    }
    return 'going';
  }
  /** Straight at it without asking the way: for the last few metres after something that moves. */
  chase(to: V3, speed: number, gait: string) {
    if (this.mode !== 'walk') return;
    this.gait = gait;
    this.speed = speed;
    this.moving = true;
    this.straight = to;
  }
  /** No grip for so many seconds: it goes on the way it was going. */
  skid(seconds: number) {
    this.loose = Math.max(this.loose, seconds);
  }
  /** Extra costs for pathfinding: glare for those who mind it, whatever a behaviour adds. */
  shun: { at: V3; radius: number; weight: number }[] = [];
  private shuns() {
    return this.nature.shy ? [...this.society.glare, ...this.shun] : this.shun;
  }
  private flyTo(to: V3, speed: number, near: number): Going {
    if (this.mode === 'hang') this.unhook();
    if (this.mode !== 'fly' && this.mode !== 'swim') return 'going';
    if (this.home) to = aim.copy(to).clamp(this.home.min, y.copy(this.home.max).setY(this.home.max.y + (this.caged ? 0 : 2)));
    let d = to.distanceTo(this.pos);
    if (d < near) return 'there';
    if (this.mode === 'swim') {
      if (!this.course || this.whisker <= this.span) this.course = this.around.way(this.pos, to, this.body.radius, this.height);
      if (!this.course) return (this.moving = true), 'going';
      // As near as the water goes.
      d = this.course.end.distanceTo(this.pos);
      if (d < Math.max(0.35, near * 0.5)) return 'lost';
      to = aim.copy(this.course.next);
    }
    this.moving = true;
    if (this.bound.distanceToSquared(to) > 9) this.rounds = 0;
    this.bound.copy(to);
    if (this.stuck > 0.9 && !this.detour) {
      this.detour = this.wayRound(to);
      if (++this.rounds > 4) return (this.rounds = 0), 'lost';
    }
    if (this.detour && ((this.detour.left -= this.span) < 0 || this.detour.at.distanceTo(this.pos) < 0.9)) this.detour = null;
    if ((this.whisker -= this.span) <= 0) {
      this.whisker = 0.08;
      this.want.copy(this.detour?.at ?? to).sub(this.pos).normalize();
      v.copy(this.pos).setY(this.pos.y + this.height * 0.5);
      steer(this.game.solids, v, this.want, Math.min(d, 1.2 + speed * 0.35), this.ignore.ignore);
    }
    this.wish.copy(this.want).multiplyScalar(Math.min(1, 0.35 + d * 0.5));
    return 'going';
  }
  /** In the air there is no map: feel for an open spot that can see where we are going. */
  private wayRound(to: V3) {
    let best: V3 | null = null,
      score = Infinity;
    for (let k = 0; k < 14; k++) {
      const p = new T.Vector3(this.rand() - 0.5, this.rand() * 0.9 - 0.3, this.rand() - 0.5).setLength(3 + this.rand() * 7).add(this.pos);
      if (!this.sees(p) || (this.mode === 'swim' && !this.around.pool(p))) continue;
      w.copy(p).y += 0.2;
      const s = p.distanceTo(to) + (this.game.solids.sight(w, y.copy(to).setY(to.y + 0.3)) ? 0 : 20);
      if (s < score) {
        score = s;
        best = p;
      }
    }
    this.stuck = 0.4;
    // Shut in on every side means we are where we shouldn't be.
    if (!best) this.squeeze(w.copy(this.trailhead).sub(this.pos).setLength(1.8).add(this.pos));
    return { at: best ?? this.trailhead, left: 2.5 };
  }
  /** Nothing solid between here and there? */
  sees(p: V3) {
    return this.game.solids.sight(x.copy(this.pos).setY(this.pos.y + this.height * 0.5), z.copy(p).setY(p.y - 0.15));
  }
  /** Points still ahead, for the overlay. */
  route(): V3[] {
    return this.path?.state === 'ready' ? this.path.points.slice(this.leg).map((p) => p.at) : [];
  }
  halt() {
    this.path = null;
    this.detour = null;
    this.course = null;
    this.nav?.drop(this.next);
    this.next = null;
    this.stuck = 0;
  }
  /** Its room has gone to sleep: nothing goes on, and nothing of it is drawn. */
  offstage() {
    this.halt();
    this.hush();
    this.blob.hide();
  }
  /** Turn to a point without walking. `rate` multiplies how fast. */
  watch(p: V3, rate = 1) {
    this.facing = p;
    this.turnRate = rate;
    this.look = p;
  }
  /** Show an act. Timed ones (dur > 0) run on by themselves; others last as long as you keep calling. */
  play(act: string, dur = 0, again = false) {
    this.played = true;
    if (this.act === act && !again) return;
    this.act = act;
    this.actTime = 0;
    this.actDur = dur;
  }
  get over() {
    return this.actTime >= this.actDur;
  }
  say(sound: string, radius = 0, kind = sound, pitch = this.self.pitch) {
    this.game.sound.play(sound, this.pos, { pitch });
    if (radius) this.game.bus.emit('noise', { at: this.pos.clone(), radius, source: this, kind });
  }
  /** A sound it goes on making, 0..1. Ends by itself when it dies, leaves, or its room goes to sleep. */
  hum(name: string, level: number, pitch = this.self.pitch) {
    let l = this.hums.get(name);
    if (!l) {
      if (level <= 0) return;
      l = this.game.sound.loop?.(name, () => this.pos, { level, pitch });
      if (!l) return;
      this.hums.set(name, l);
    }
    l.level(level);
    l.pitch(pitch);
  }
  private hush() {
    for (const l of this.hums.values()) l.stop();
    this.hums.clear();
  }
  /** Jump in a curve to a point, whatever is between. */
  leap(to: V3, lift = 0.7, speed = 7) {
    const a = this.arc;
    a.from.copy(this.pos);
    a.to.copy(to);
    a.t = 0;
    a.lift = Math.max(lift, to.y - this.pos.y + 0.45);
    a.dur = Math.max(0.28, flat(a.from, a.to) / speed, Math.abs(to.y - this.pos.y) / 11 + 0.22);
    this.mode = 'leap';
    this.grounded = false;
  }
  /** Throw its weight in a direction; collisions still count. */
  launch(vx: number, vy: number, vz: number, seconds: number) {
    this.vel.set(vx, vy, vz);
    this.lastVel.copy(this.vel);
    this.loose = seconds;
    this.grounded = false;
  }
  strike(target: Entity, kind: HitKind, damage: number, knock: number, lift = 0.25): HitResult {
    if (!target.hit) return 'none';
    const dir = new T.Vector3(target.pos.x - this.pos.x, 0, target.pos.z - this.pos.z).normalize().setY(lift).normalize();
    const at = new T.Vector3(target.pos.x, target.pos.y + target.height * 0.5, target.pos.z);
    const hit: Hit = { kind, damage: damage * (this.game.tuning.life?.damage ?? 1), from: this, at, dir, knock };
    const result = target.hit(hit, this.game);
    this.game.bus.emit('hit', { target, hit, result });
    if (result === 'parry') this.stun(1.1);
    return result;
  }
  /** Take hold of something in mouth or claws. */
  grab(e: Entity): boolean {
    if (this.hold || e.carriedBy || e.gone) return false;
    if ('seize' in e) {
      if (!(e as Player).seize(this, this.rig.mouth)) return false;
    } else {
      if ((e.mass ?? 1) > this.mass * (this.nature.lift ?? 0.7)) return false;
      e.carriedBy = this;
    }
    this.hold = e;
    return true;
  }
  release(toss = 1.5) {
    const e = this.hold;
    this.hold = null;
    if (!e || e.gone) return;
    if ('seize' in e) {
      if ((e as Player).seizedBy === this) (e as Player).letGo();
    } else if (e.carriedBy === this) {
      e.carriedBy = null;
      e.vel.set(Math.sin(this.yaw) * toss, toss * 0.6, Math.cos(this.yaw) * toss);
    }
  }
  /** Is it still in our jaws? */
  holding(): Entity | null {
    const e = this.hold;
    if (!e) return null;
    const ours = 'seize' in e ? (e as Player).seizedBy === this : e.carriedBy === this;
    if (ours && !e.gone) return e;
    this.hold = null;
    return null;
  }
  stun(seconds: number) {
    if (this.dead) return;
    this.daze = Math.max(this.daze, seconds);
    this.firm = this.game.time + this.daze + 2;
    this.release(1);
    this.busy = 0;
    this.current?.leave?.();
    this.current = null;
    this.doing = 'reeling';
    this.target = null;
    this.menace = 0;
    this.asleep = false;
    if (this.mode === 'hang') this.unhook();
    if (this.mode === 'climb') {
      this.wall = null;
      this.mode = 'walk';
    }
    this.play('stagger', seconds, true);
  }
  hang(at: V3) {
    this.mode = 'hang';
    this.vel.set(0, 0, 0);
    this.pos.set(at.x, at.y - this.height, at.z);
    this.up.set(0, -1, 0);
    this.grounded = true;
    this.immovable = true;
  }
  /** Take root: grow from the nearest surface, or the one that faces `up`. */
  private take(up?: V3) {
    const { solids } = this.game;
    v.copy(this.pos).setY(this.pos.y + 0.3);
    this.root.copy(this.pos);
    this.up.copy(up ?? UP);
    const over = !up && this.nature.rooted === 'over' ? solids.ray(v, UP, this.height + 2.2) : null;
    if (over && over.normal.y < -0.5 && over.distance > this.height * 0.8) up = DOWN;
    let best = up ? 9 : 1.6;
    for (const d of up ? [z.copy(up).negate()] : SIDES) {
      const hit = solids.ray(v, d, best);
      if (!hit) continue;
      best = hit.distance;
      this.root.copy(hit.point);
      this.up.copy(up ?? hit.normal).normalize();
    }
    this.immovable = true;
    this.grounded = true;
    this.settle();
  }
  /** `pos` is the lowest point of a body, also of one that hangs from its root. */
  private settle() {
    const { up, root, height } = this;
    this.pos.copy(root);
    if (up.y < -0.5) this.pos.y -= height;
    else if (up.y < 0.5) this.pos.addScaledVector(up, this.radius).y -= height * 0.5;
  }
  /** Heard a bell. */
  chime(r: Ring) {
    if (this.tucked || this.rung?.(r)) return;
    if (this.asleep && r.loud > 0.3) this.asleep = false;
    if (r.loud > 0.5 && !r.source?.tags.has('player')) this.tolled(r.at);
  }
  /** The ring itself goes through it: whatever it was in the middle of, it isn't any more. The hero's bell calls this as it passes. */
  tolled(_at: V3) {
    const flung = this.mode === 'leap' || (!this.grounded && this.loose > 0 && this.mode !== 'fly');
    if (this.dead || this.tucked || this.asleep || !(flung || (this.menace > 0.5 && this.busy > 0 && this.mode !== 'root'))) return;
    if (this.mode === 'leap') this.mode = 'walk';
    this.vel.multiplyScalar(0.15);
    this.lastVel.copy(this.vel);
    this.loose = 0;
    this.stun(0.8);
  }
  private unhook() {
    this.mode = 'fly';
    this.up.set(0, 1, 0);
    this.immovable = false;
    this.pos.y -= 0.15;
  }
  feed(amount: number, what: string, pips = 1) {
    this.needs.hunger = clamp(this.needs.hunger - amount);
    this.hp = Math.min(this.hpMax, this.hp + this.hpMax * 0.25);
    this.meals++;
    this.society.tally.meals++;
    this.game.bus.emit('eat', { who: this, what, pips });
  }
  /** Swallow some of a dead thing. False when there is nothing left. */
  devour(e: Entity): boolean {
    if (e.gone || !e.nourish) return false;
    this.game.fx.burst('blood', e.pos, { count: 5, speed: 1.5 });
    e.nourish = Math.max(0, e.nourish - 1);
    if (e instanceof Creature && e.hands && e.hands.who !== this && this.game.time - e.hands.when < 45) opine(this, e.hands.who, 0.35);
    if (e.nourish <= 0) {
      if (this.hold === e) this.hold = null;
      e.carriedBy = null;
      e.gone = true;
    }
    return true;
  }
  /** A shoulder against it. Used up by the next step, so walls still count. */
  nudge(dx: number, dz: number) {
    if ((this.mode !== 'walk' && this.mode !== 'fly' && this.mode !== 'swim') || this.carriedBy || this.dead) return;
    this.shoved.x += dx;
    this.shoved.z += dz;
  }
  private takeShove(delta: V3) {
    const s = this.shoved,
      x = clamp(s.x * 0.35, -0.07, 0.07),
      z = clamp(s.z * 0.35, -0.07, 0.07);
    s.set(0, 0, 0);
    if (!x && !z) return delta;
    if (this.grounded && !this.footing(this.pos.x + x * 5, this.pos.z + z * 5)) return delta;
    delta.x += x;
    delta.z += z;
    return delta;
  }
  /** Somewhere it could come down after jumping at `p`? */
  landing(p: V3) {
    return !!this.game.solids.ray(w.copy(p).setY(p.y + 0.6), DOWN, 3.6);
  }
  /** Is there floor within a safe drop here? */
  private footing(px: number, pz: number) {
    w.set(px, this.pos.y + 0.6, pz);
    const g = this.game.solids.ray(w, DOWN, 0.6 + this.body.step + 0.95);
    return !!g;
  }

  hears(n: Events['noise'], loud: number) {
    if (this.asleep && loud > 0.45) {
      this.asleep = false;
      this.needs.tired = Math.min(this.needs.tired, 0.6);
    }
    this.needs.wonder = Math.min(1, this.needs.wonder + loud * 0.4);
    this.heard?.(n, loud);
  }

  /* ---------- being hit ---------- */

  hit(hit: Hit, game: Game): HitResult {
    if (this.tucked && hit.kind !== 'beat') return 'none';
    if (this.dead) {
      this.vel.addScaledVector(hit.dir, hit.knock * 0.5);
      return 'none';
    }
    const from = hit.from,
      wild = from instanceof Creature;
    // The room can't do without it until the hero has got through (world/life.ts).
    if (wild && this.tags.has('kept')) return 'none';
    const through = this.nature.armour?.(this, hit) ?? 1;
    if (from && !wild) this.senses.told(from, from.pos, 0.95);
    if (through <= 0) {
      game.fx.burst('clink', hit.at, { dir: hit.dir, count: 6 });
      return 'clink';
    }
    // One of the neighbours. It will not come to harm by your hand, nor forget it in a hurry.
    const spared = !!this.resident && !!from && from.tags.has('player') && !/burn|shock|beat/.test(hit.kind);
    if (spared) {
      opine(this, from!, Math.min(-0.45, -0.25 - opinion(this, from!)));
      this.fright = { who: from!, until: game.time + 8 };
      this.needs.fear = 1;
    }
    const damage = spared ? 0 : hit.damage * (wild ? WILD : 1) * through,
      escaped = !!from && from === this.hold;
    this.hp -= damage;
    this.rig.flash(1);
    this.asleep = false;
    // Set on what it is doing, or not to be caught out twice running.
    const braced = !!this.nature.braced && this.act === 'windup' && hit.kind === 'strike',
      steady = braced || game.time < this.firm;
    const push = hit.knock * Math.min(1.4, 22 / Math.sqrt(this.mass * 12 + 1)) * (steady ? 0.3 : 1);
    if (this.mode === 'walk' || this.mode === 'fly' || this.mode === 'swim') {
      this.vel.addScaledVector(hit.dir, push);
      this.lastVel.copy(this.vel);
      this.loose = Math.max(this.loose, 0.22);
    }
    if (from) {
      // Leaving somebody be is an offer, not a promise.
      if (!escaped) this.wary = 0;
      this.sore = { who: from, when: this.game.time };
      if (!spared) opine(this, from, -0.18 - (0.5 * damage) / this.hpMax);
      this.senses.told(from, from.pos, 1);
      // Dropping what you carry when somebody bites you is only sensible.
      if (wild && this.hold && this.rand() < 0.35) this.release(1);
    }
    this.needs.fear = Math.min(1, this.needs.fear + damage / this.hpMax);
    if (this.hp <= 0) {
      this.die(hit);
      return 'dead';
    }
    if (!steady) this.hurtFor += damage;
    if (this.hurtFor >= this.nature.poise || hit.kind === 'shock' || escaped) {
      this.hurtFor = 0;
      if (escaped) this.wary = this.game.time + this.nature.daze + 3;
      this.stun(this.nature.daze);
    }
    game.sound.play(this.nature.voice.hurt, this.pos, { pitch: this.self.pitch });
    return 'hurt';
  }
  private die(hit: Hit) {
    const { game } = this;
    this.hp = 0;
    this.dead = true;
    this.hush();
    this.release(1);
    this.current?.leave?.();
    this.current = null;
    this.doing = 'dead';
    this.target = null;
    this.menace = 0;
    this.asleep = false;
    this.tucked = false;
    this.lockable = false;
    this.pogo = false;
    this.halt();
    if (this.mode === 'hang') this.unhook();
    this.mode = this.nature.rooted ? 'root' : 'walk';
    this.immovable = this.grounded = this.mode === 'root';
    this.play('dead', 0, true);
    if (hit.kind === 'beat') this.flatness = 0.16;
    this.tags.delete('creature');
    this.nourish = this.nature.nourish;
    this.carry = this.mass < 30;
    const by = hit.from;
    if (this.nourish) {
      this.tags.add('food');
      this.interact = {
        label: `Eat what is left of ${this.name}`,
        radius: 1.4,
        ready: () => !this.carriedBy && !this.gone,
        use: (g) => {
          g.player.feed(this.nourish);
          g.sound.play('eat', this.pos);
          g.bus.emit('eat', { who: g.player, what: this.species, pips: this.nourish });
          this.gone = true;
        },
      };
    } else this.interact = undefined;
    game.sound.play(this.nature.voice.death, this.pos, { pitch: this.self.pitch });
    game.fx.burst(this.nourish ? 'lint' : 'dust', this.focus(v), { count: 14 });
    const { kills } = this.society.tally,
      cause = by && 'kind' in by ? by.kind : hit.kind;
    kills[`${this.species} by ${cause}`] = (kills[`${this.species} by ${cause}`] ?? 0) + 1;
    this.society.note(`${this.name} the ${this.species} died: ${hit.kind}${by ? ' from ' + ((by as Creature).name ?? by.kind) : ''}`);
    this.slain?.();
    game.bus.emit('death', { who: this, by, cause: hit.kind });
    if (this.nature.frail) this.gone = true;
  }

  scan(): ScanCard {
    return cardFor(this);
  }

  /* ---------- the frame ---------- */

  update(dt: number, game: Game) {
    const t0 = performance.now();
    this.society.tick(dt);
    this.around.tick();
    // Far animals take longer steps. Nobody can tell, and a crowded area stays cheap.
    this.owed += dt;
    if (--this.skip > 0) return this.clock(t0);
    const near = Math.min(this.pos.distanceTo(game.player.pos), this.pos.distanceTo(game.camera.position));
    this.skip = near < 38 ? 1 : near < 70 ? 2 : 3;
    dt = Math.min(this.owed, 0.06) * (game.tuning.life?.pace ?? 1);
    this.owed = 0;
    this.span = dt;
    this.actTime += dt;
    if (this.dead) this.lie(dt);
    else if (this.carriedBy) this.dangle(dt);
    else {
      if (this.wasHeld) this.dropped();
      this.live(dt);
    }
    if (!this.gone) this.draw(dt, near);
    this.clock(t0);
  }
  private clock(t0: number) {
    const { tally } = this.society;
    tally.ms += performance.now() - t0;
    tally.steps++;
  }

  private live(dt: number) {
    this.played = false;
    this.moving = false;
    this.facing = null;
    this.look = null;
    this.backwards = false;
    this.rest = null;
    this.straight = null;
    this.shun.length = 0;
    this.busy -= dt;
    this.hurtFor = Math.max(0, this.hurtFor - dt * this.nature.poise * 0.35);
    // Someone gave it a shove from outside (a line, a bell, a blast): let that carry it for a moment.
    if (this.vel.distanceToSquared(this.lastVel) > 9) {
      this.loose = Math.max(this.loose, 0.35);
      if (this.mode === 'climb' || this.mode === 'hang' || this.mode === 'squeeze') {
        this.mode = this.bearing;
        this.immovable = false;
        this.wall = null;
      }
    }
    if ((this.thought -= dt) <= 0) {
      this.thought += 0.2;
      if (this.thought < 0) this.thought = 0.2;
      this.senses.look(0.2);
      this.feels?.();
      think(this, 0.2);
    }
    if (this.daze > 0) {
      this.daze -= dt;
      this.play('stagger', this.daze);
      if (this.daze <= 0) this.hurtFor = 0;
    } else {
      this.current?.run(dt);
      this.each?.(dt);
    }
    if (this.gone) return;
    if (!this.played && (this.actDur <= 0 || this.over)) {
      const act = this.moving ? this.gait : 'idle';
      if (this.act !== act) {
        this.act = act;
        this.actTime = 0;
        this.actDur = 0;
      }
    }
    switch (this.mode) {
      case 'leap':
        this.arcing(dt);
        break;
      case 'climb':
        this.climbing(dt);
        break;
      case 'squeeze':
        this.squeezing(dt);
        break;
      case 'fly':
        this.flying(dt);
        break;
      case 'swim':
        this.stroking(dt);
        break;
      case 'root':
        this.settle();
        this.vel.set(0, 0, 0);
        break;
      case 'hang':
        this.vel.set(0, 0, 0);
        break;
      default:
        this.walking(dt);
    }
    this.lastVel.copy(this.vel);
    this.watchTrail(dt);
    if (this.pos.y < this.game.area.floor) this.lost();
  }
  private lost() {
    this.society.tally.falls++;
    this.die({ kind: 'fall', damage: 99, from: null, at: this.pos.clone(), dir: UP, knock: 0 });
    this.gone = true;
  }

  /** Point `wish` along the path; start hops and climbs when their turn comes. */
  private follow() {
    const p = this.path;
    if (!p || p.state !== 'ready') return;
    const last = p.points.length - 1;
    while (this.leg <= last) {
      const wp = p.points[this.leg],
        d = flat(wp.at, this.pos);
      if (wp.kind === 'walk') {
        const reach = this.leg === last ? 0.2 : Math.min(0.55, 0.3 + this.body.radius * 0.4);
        if (d < reach && (this.afloat || Math.abs(wp.at.y - this.pos.y) < 1.6)) {
          this.leg++;
          continue;
        }
        this.wish.set(wp.at.x - this.pos.x, 0, wp.at.z - this.pos.z).divideScalar(d || 1);
        // Ease into the last point, but not into corners.
        if (this.leg === last) this.wish.multiplyScalar(Math.min(1, 0.3 + d / 0.8));
        return;
      }
      if (!this.grounded) return;
      if (wp.kind === 'climb') {
        this.leg++;
        return this.mount(wp.climb!, wp.at);
      }
      this.leg++;
      if (d > this.body.across + 2.5) {
        this.path = null;
        return;
      }
      this.leap(wp.at, this.species === 'nib' ? 0.6 : 0.8, this.species === 'nib' ? 5 : 7.5);
      if (this.mass > 5) this.say('jump');
      return;
    }
    if (this.rest) this.wish.set(this.rest.x - this.pos.x, 0, this.rest.z - this.pos.z).normalize();
  }
  /** Normal of the ground underfoot. */
  readonly slope = new T.Vector3(0, 1, 0);
  private walking(dt: number) {
    const { solids } = this.game,
      { body } = this,
      { accel, turn } = this.nature.pace;
    this.wish.set(0, 0, 0);
    if (this.straight) this.wish.subVectors(this.straight, this.pos).setY(0).normalize();
    else if (this.moving) this.follow();
    if (this.mode !== 'walk') return;
    // Light things swim, badly. Heavy ones walk along the bottom. Some were born to it.
    const { swims } = this.nature,
      pool = swims || this.mass < 120 ? solids.zone('water', w.copy(this.pos).setY(this.pos.y + 0.1)) : null,
      deep = pool ? pool.box.max.y - this.pos.y - (swims ? swims.deep : Math.max(body.wade, this.height * 0.5)) : 0;
    if (swims && deep > 0) {
      if (this.vel.y < -3) this.plop(-this.vel.y);
      this.mode = 'swim';
      this.halt();
      return this.stroking(dt);
    }
    this.afloat = deep > 0 && this.loose <= 0.1;
    const slow = slowed(this) * (this.afloat ? 0.6 : 1),
      top = (swims ? Math.min(this.speed, swims.land) : this.speed) * slow,
      flow = this.afloat ? this.around.current(pool) : null;
    let vx = this.wish.x * top + (flow?.x ?? 0),
      vz = this.wish.z * top + (flow?.z ?? 0);
    const pace = Math.hypot(vx, vz);
    // Turn first, then go: long bodies can't walk sideways.
    const to = this.facing ? yawTo(this.pos, this.facing) : pace > 0.1 ? Math.atan2(vx, vz) + (this.backwards ? Math.PI : 0) : this.yaw;
    const off = turnTo(this.yaw, to);
    const rate = turn * this.turnRate * (1 + Math.min(1, pace / this.nature.pace.run) * 0.6) * slow;
    this.yaw += clamp(off * Math.min(1, dt * 12), -rate * dt, rate * dt);
    this.turnRate = 1;
    if (pace > 0.1 && !this.facing) {
      const k = clamp(Math.cos(off) * 1.25, 0.12, 1);
      vx *= k;
      vz *= k;
    }
    this.loose = Math.max(0, this.loose - dt);
    if (this.grounded || this.loose <= 0) {
      const grip = (this.grounded ? accel : 5) * (this.loose > 0 ? 0.12 : 1) * dt;
      const dx = vx - this.vel.x,
        dz = vz - this.vel.z,
        d = Math.hypot(dx, dz),
        k = d > grip ? grip / d : 1;
      this.vel.x += dx * k;
      this.vel.z += dz * k;
    }
    // Look before you step, unless you were thrown.
    const now = Math.hypot(this.vel.x, this.vel.z);
    if (this.grounded && !this.afloat && this.loose <= 0 && now > 0.25) {
      const f = (body.radius * 0.5 + 0.2 + now * dt) / now;
      if (!this.footing(this.pos.x + this.vel.x * f, this.pos.z + this.vel.z * f)) {
        this.vel.x = this.vel.z = 0;
        this.stuck += dt * 1.5;
      }
    }
    if (this.afloat) this.vel.y += (clamp(deep * 5, 0, 1.6) - this.vel.y) * (1 - Math.exp(-dt * 7));
    else this.vel.y -= GRAVITY * dt;
    if (this.vel.y < -22) this.vel.y = -22;
    const fall = this.vel.y;
    v.copy(this.vel).multiplyScalar(dt);
    // Feet planted: walk along the slope. Pushed level into a bank, slow heavy things slide back as fast as they climb.
    if (this.grounded && !this.afloat && this.loose <= 0 && this.vel.y <= 0) {
      const n = this.slope;
      v.y = -(v.x * n.x + v.z * n.z) / n.y - 0.001;
    }
    const r = solids.move(this.pos, this.takeShove(v), body.radius, Math.max(body.height, body.radius * 2), {
      step: body.step,
      snap: this.grounded && this.vel.y <= 0 ? 0.35 : 0,
      ...this.ignore,
    });
    if (r.grounded && this.vel.y <= 0) {
      if (!this.grounded && fall < -13 && this.species !== 'nib') this.hit({ kind: 'fall', damage: (-fall - 12) * 1.5, from: null, at: this.pos.clone(), dir: UP, knock: 0 }, this.game);
      if (!this.grounded && fall < -6 && this.mass > 30) this.game.bus.emit('noise', { at: this.pos.clone(), radius: 8, source: this, kind: 'thud' });
      this.vel.y = 0;
      if (r.mover) {
        r.mover.velocityAt(this.pos, w);
        this.pos.addScaledVector(w, dt);
      }
      this.grounded = true;
      this.slope.copy(r.ground);
      this.up.lerp(r.ground, 1 - Math.exp(-dt * 10)).normalize();
    } else {
      this.grounded = this.afloat;
      this.up.lerp(UP, 1 - Math.exp(-dt * 5)).normalize();
    }
    if (r.wall && this.loose > 0) {
      const k = this.vel.dot(r.wall);
      if (k < 0) this.vel.addScaledVector(r.wall, -k);
    }
  }
  /** Lets the Heddle walk through its own deck. */
  ignoring(mover: import('../game/solids').Mover) {
    this.ignore = { ignore: mover };
  }

  private arcing(dt: number) {
    const a = this.arc;
    a.t = Math.min(1, a.t + dt / a.dur);
    const s = a.t,
      peak = a.lift,
      dy = a.to.y - a.from.y;
    v.lerpVectors(a.from, a.to, s);
    // Height: a parabola through both ends that tops out at `lift` above the start.
    const h = 4 * Math.max(0.15, peak - dy * 0.5) * s * (1 - s) + dy * s;
    v.y = a.from.y + h;
    this.vel.copy(v).sub(this.pos).divideScalar(Math.max(dt, 1e-3));
    this.pos.copy(v);
    const to = yawTo(a.from, a.to);
    this.yaw += clamp(turnTo(this.yaw, to), -dt * 14, dt * 14);
    this.up.lerp(UP, 1 - Math.exp(-dt * 8)).normalize();
    if (s >= 1) {
      this.mode = 'walk';
      this.vel.multiplyScalar(0.35).setY(0);
      this.grounded = true;
      if (this.mass > 30) this.game.bus.emit('noise', { at: this.pos.clone(), radius: 6, source: this, kind: 'thud' });
    }
  }
  /** Start up or down a wall. */
  private mount(climb: Climb, end: V3) {
    const rises = end.y > this.pos.y;
    const { foot, lip, normal } = climb;
    const low = new T.Vector3(lip.x, foot.y + 0.25, lip.z).addScaledVector(normal, 0.05),
      high = new T.Vector3(lip.x, lip.y - 0.12, lip.z).addScaledVector(normal, 0.05),
      over = new T.Vector3(lip.x, lip.y, lip.z).addScaledVector(normal, -0.55),
      out = new T.Vector3(foot.x, foot.y, foot.z).addScaledVector(normal, 0.4);
    this.wall = { climb, rises, leg: 0, points: rises ? [out, low, high, over] : [over, high, low, out] };
    this.mode = 'climb';
  }
  private climbing(dt: number) {
    const c = this.wall;
    if (!c) return void (this.mode = 'walk');
    const to = c.points[c.leg],
      upright = c.leg === 0 || c.leg === 3;
    const speed = (upright ? this.nature.pace.walk * 1.5 : this.nature.pace.run * 0.5) * slowed(this);
    v.copy(to).sub(this.pos);
    const d = v.length(),
      go = Math.min(d, speed * dt);
    if (d > 1e-4) this.vel.copy(v).multiplyScalar(speed / d);
    this.pos.addScaledVector(this.vel, go / speed);
    this.up.lerp(upright ? UP : c.climb.normal, 1 - Math.exp(-dt * 9)).normalize();
    const n = c.climb.normal,
      side = c.rises ? Math.atan2(-n.x, -n.z) : Math.atan2(n.x, n.z);
    this.yaw += clamp(turnTo(this.yaw, side), -dt * 6, dt * 6);
    this.grounded = true;
    this.play('climb');
    if (go >= d - 1e-3 && ++c.leg > 3) {
      this.wall = null;
      this.mode = 'walk';
      this.vel.set(0, 0, 0);
    }
  }
  /** Which way its nose points on a wall: along the climb. */
  private heading(out: V3) {
    const c = this.wall;
    if (this.mode === 'climb' && c && c.leg > 0 && c.leg < 3) return out.set(0, c.rises ? 1 : -1, 0);
    return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
  }
  private squeeze(to: V3) {
    this.society.tally.nudges++;
    this.arc.from.copy(this.pos);
    this.arc.to.copy(to);
    this.arc.t = 0;
    this.arc.dur = Math.max(0.25, to.distanceTo(this.pos) / 2.2);
    this.mode = 'squeeze';
    this.stuck = 0;
  }
  /** Last resort when wedged: ease through to the next point, whatever is in the way. */
  private squeezing(dt: number) {
    const a = this.arc;
    a.t = Math.min(1, a.t + dt / a.dur);
    v.lerpVectors(a.from, a.to, a.t);
    this.vel.copy(v).sub(this.pos).divideScalar(Math.max(dt, 1e-3)).setY(0);
    this.pos.copy(v);
    this.yaw += clamp(turnTo(this.yaw, yawTo(a.from, a.to)), -dt * 6, dt * 6);
    if (a.t >= 1) {
      this.mode = this.bearing;
      this.grounded = !this.nature.flies;
      this.vel.set(0, 0, 0);
    }
  }
  private flying(dt: number) {
    const { accel, turn } = this.nature.pace;
    this.loose = Math.max(0, this.loose - dt);
    if (this.daze > 0) {
      this.vel.y -= GRAVITY * 0.6 * dt;
      this.vel.x *= Math.exp(-dt * 2);
      this.vel.z *= Math.exp(-dt * 2);
    } else {
      if (!this.moving) this.wish.set(0, 0, 0);
      const k = 1 - Math.exp((-dt * accel * (this.loose > 0 ? 0.15 : 1)) / Math.max(2, this.speed));
      v.copy(this.wish).multiplyScalar(this.speed * slowed(this));
      this.vel.lerp(v, k);
    }
    const r = this.game.solids.move(this.pos, this.takeShove(y.copy(this.vel).multiplyScalar(dt)), this.body.radius, Math.max(this.height, this.body.radius * 2), this.ignore);
    this.grounded = r.grounded;
    if (r.grounded && this.vel.y < 0) this.vel.y = 0;
    if (r.wall) {
      const into = this.vel.dot(r.wall);
      if (into < 0) this.vel.addScaledVector(r.wall, -into);
    }
    const flatSpeed = Math.hypot(this.vel.x, this.vel.z);
    const to = this.facing ? yawTo(this.pos, this.facing) : flatSpeed > 0.4 ? Math.atan2(this.vel.x, this.vel.z) : this.yaw,
      off = turnTo(this.yaw, to);
    this.yaw += clamp(off * Math.min(1, dt * 9), -turn * dt, turn * dt);
    this.up.lerp(UP, 1 - Math.exp(-dt * 6)).normalize();
  }

  /** In water, in all directions. Keeping still in a current is work, and it is done nose upstream. */
  private stroking(dt: number) {
    const { accel, turn } = this.nature.pace,
      pool = this.around.pool(w.copy(this.pos).setY(this.pos.y + 0.05)),
      flow = this.around.current(pool),
      limp = this.daze > 0;
    this.loose = Math.max(0, this.loose - dt);
    this.grounded = false;
    if (!pool) this.vel.y -= GRAVITY * 0.8 * dt;
    else if (this.loose <= 0 || limp) {
      if (!this.moving || limp) this.wish.set(0, 0, 0);
      const k = 1 - Math.exp((-dt * accel) / Math.max(2, this.speed));
      v.copy(this.wish).multiplyScalar(this.speed * (1 - 0.62 * this.matter.snared));
      if (this.moving || limp) v.addScaledVector(flow, limp ? 1 : 0.5);
      if (limp) v.y += 0.25;
      this.vel.lerp(v, k);
      // The top of the water is a ceiling, unless it means to come out.
      const room = pool.box.max.y - this.height * 0.75 - this.pos.y;
      if (this.vel.y * dt > room) this.vel.y = room > 0 ? room / Math.max(dt, 1e-3) : Math.max(-2.5, room * 5);
    } else this.vel.multiplyScalar(Math.exp(-dt * 0.7));
    const was = this.pos.y,
      r = this.game.solids.move(this.pos, this.takeShove(y.copy(this.vel).multiplyScalar(dt)), this.body.radius, Math.max(this.height, this.body.radius * 2), this.ignore);
    if (r.wall) {
      const into = this.vel.dot(r.wall);
      if (into < 0) this.vel.addScaledVector(r.wall, -into);
    }
    if (pool) {
      const top = pool.box.max.y - this.height * 0.5;
      if (was > top !== this.pos.y > top && Math.abs(this.vel.y) > 3) this.plop(Math.abs(this.vel.y));
    } else if (r.grounded) {
      // High and dry.
      this.vel.y = 0;
      this.mode = 'walk';
      this.pitch = 0;
      this.halt();
    }
    // Relative to the water: a thing holding its place in a stream is swimming.
    v.copy(this.vel);
    if (pool) v.sub(flow);
    const level = Math.hypot(v.x, v.z),
      to = this.facing ? yawTo(this.pos, this.facing) : level > 0.3 ? Math.atan2(v.x, v.z) : this.yaw,
      off = turnTo(this.yaw, to);
    if (!limp) this.yaw += clamp(off * Math.min(1, dt * 9), -turn * this.turnRate * dt, turn * this.turnRate * dt);
    this.turnRate = 1;
    let nose = level > 0.3 || !pool ? Math.atan2(this.vel.y, Math.max(0.6, level)) : 0;
    if (this.facing) nose = Math.atan2(this.facing.y - this.pos.y - this.height * 0.5, Math.max(0.5, flat(this.facing, this.pos)));
    this.pitch += (clamp(nose, -1.1, 1.1) - this.pitch) * (1 - Math.exp(-dt * 6));
    const s = -Math.sin(this.pitch);
    this.up.set(Math.sin(this.yaw) * s, Math.cos(this.pitch), Math.cos(this.yaw) * s);
  }
  /** Through the top of the water, one way or the other. */
  private plop(speed: number) {
    const { game } = this,
      size = clamp((this.mass / 60) ** 0.4 * speed * 0.12, 0.2, 1.6);
    game.fx.burst('splash', this.pos, { count: Math.round(6 + 14 * size), speed: 2 + 3 * size });
    this.say('splash', 5 + 10 * size, 'splash');
    if (size > 0.7) splash(game, this.pos, 1.2 * size, 'wet', 0.6, this);
  }

  /** Notice getting nowhere, and do something about it, a little more each time. */
  private watchTrail(dt: number) {
    const t = this.trail;
    if (!this.moving || this.daze > 0 || this.speed < 0.2 || (this.mode !== 'walk' && this.mode !== 'fly' && this.mode !== 'swim')) {
      t.since = 0;
      t.at.copy(this.pos);
      if (this.mode !== 'walk' && this.mode !== 'fly' && this.mode !== 'swim') this.stuck = 0;
      return;
    }
    const got = t.at.distanceTo(this.pos),
      should = this.speed * 0.5;
    if ((t.since += dt) < 0.5) return;
    if (got < should * 0.22) {
      this.stuck += t.since;
      if (this.stuck > 1) this.society.tally.stuck += t.since;
    } else this.stuck = Math.max(0, this.stuck - t.since * 3);
    t.since = 0;
    t.at.copy(this.pos);
    if (this.nature.flies || this.mode === 'swim' || !this.grounded || this.stuck < 1.2) return;
    const nav = this.nav,
      p = this.path,
      wp = p?.state === 'ready' ? p.points[Math.min(this.leg, p.points.length - 1)] : null;
    if (!nav) return;
    if (this.stuck > 2.4) {
      const id = nav.nearest(this.pos, this.body),
        to = wp && flat(wp.at, this.pos) < 3 && Math.abs(wp.at.y - this.pos.y) < 1.2 ? wp.at : id >= 0 ? nav.point(id) : null;
      if (to) this.squeeze(to);
      this.path = null;
    } else {
      if (wp) nav.wear(wp.node);
      this.path = null;
      this.ask = 0;
    }
  }

  /** In somebody's hands or jaws. They write our position. */
  private dangle(dt: number) {
    const by = this.carriedBy!;
    if (!this.wasHeld) {
      this.wasHeld = true;
      this.current?.leave?.();
      this.current = null;
      this.asleep = false;
      this.tucked = false;
      this.halt();
      this.mode = this.bearing;
      this.immovable = false;
    }
    if (by.gone || (by instanceof Creature && by.hold !== this)) {
      this.carriedBy = null;
      return;
    }
    this.hands = { who: by, when: this.game.time };
    this.vel.set(0, 0, 0);
    this.lastVel.set(0, 0, 0);
    this.up.set(0, 1, 0);
    this.grounded = false;
    const calm = regard(this, by).bond !== 'fears' && opinion(this, by) > 0.35;
    this.doing = calm ? 'being carried, and not minding' : 'trying to get free';
    this.needs.fear = clamp(this.needs.fear + (calm ? -0.3 : 0.4) * dt);
    this.play(calm ? 'held' : 'struggle');
    if (!calm && this.rand() < dt * 0.9) this.say(this.nature.voice.hurt, 7, 'squeal');
  }
  private dropped() {
    this.wasHeld = false;
    this.grounded = false;
    this.trail.at.copy(this.pos);
    this.lastVel.copy(this.vel);
    this.loose = 0.5;
  }

  /** Dead. It falls, lies, can be carried or eaten, and in the end the floor takes it. */
  private lie(dt: number) {
    this.play('dead');
    if (this.carriedBy) {
      this.hands = { who: this.carriedBy, when: this.game.time };
      this.grounded = false;
      this.vel.set(0, 0, 0);
      if (this.carriedBy.gone) this.carriedBy = null;
      return;
    }
    this.rot += dt;
    if (this.mode === 'root') {
      // What grew there stays there, until nobody is looking.
      this.settle();
      if (this.rot > 240 && this.pos.distanceTo(this.game.player.pos) > 30) this.gone = true;
      return;
    }
    const pool = this.around.pool(w.copy(this.pos).setY(this.pos.y + 0.1));
    if (!this.grounded || this.vel.lengthSq() > 0.01 || pool) {
      // What lived in water comes up; the rest goes slowly down. The stream takes both.
      if (pool) {
        const flow = this.around.current(pool),
          up = this.nature.swims ? clamp((pool.box.max.y - this.height * 0.8 - this.pos.y) * 3, -1, 0.9) : -1.3,
          b = 1 - Math.exp(-dt * 3);
        this.vel.x += (flow.x - this.vel.x) * b;
        this.vel.y += (up - this.vel.y) * b;
        this.vel.z += (flow.z - this.vel.z) * b;
      } else this.vel.y -= GRAVITY * dt;
      const k = pool ? 1 : Math.exp(-dt * (this.grounded ? 6 : 0.4));
      this.vel.x *= k;
      this.vel.z *= k;
      const r = this.game.solids.move(this.pos, v.copy(this.vel).multiplyScalar(dt), this.body.radius * 0.7, Math.max(0.3, this.body.radius * 1.4), { ...this.ignore });
      this.grounded = r.grounded;
      if (r.grounded) {
        this.vel.y = 0;
        this.up.lerp(r.ground, 1 - Math.exp(-dt * 8)).normalize();
      }
    }
    if (this.pos.y < this.game.area.floor) this.gone = true;
    if (this.rot > 75) {
      this.sunk += dt * 0.25;
      if (this.sunk > this.height + 0.2) this.gone = true;
    }
  }

  private draw(dt: number, near: number) {
    const { rig, node, game } = this;
    // Down the hole and up again.
    if (!this.dead) this.sunk += ((this.tucked ? this.height * 1.25 : 0) - this.sunk) * (1 - Math.exp(-dt * 6));
    node.visible = this.sunk < this.height * 1.2 || this.dead;
    this.lockable = !this.dead && !this.tucked && !this.passing;
    this.heading(z);
    y.copy(this.up);
    x.crossVectors(y, z);
    if (x.lengthSq() < 1e-4) x.set(1, 0, 0);
    x.normalize();
    z.crossVectors(x, y);
    q.setFromRotationMatrix(m.makeBasis(x, y, z));
    node.quaternion.slerp(q, 1 - Math.exp(-dt * (this.mode === 'climb' ? 12 : 30)));
    node.position.copy(this.pos);
    if (this.mode === 'hang') node.position.y += this.height;
    if (this.mode === 'root') node.position.copy(this.root);
    node.position.y -= this.sunk;
    if (this.dead && this.flatness < 1) node.scale.y += (this.flatness - node.scale.y) * (1 - Math.exp(-dt * 20));
    if (near < 45) this.blob.update(this.pos, this.radius * 0.9 * (this.tucked ? 0.3 : 1), game.solids, this.yaw, Math.max(1, rig.size.length / (rig.size.radius * 3)));
    else this.blob.hide();
    rig.skin.light((game as Loom).light, v.copy(this.pos).setY(this.pos.y + Math.min(1.6, this.height * 0.6)), dt);
    rig.skin.matter(this.matter);
    const s = this.state;
    s.dt = dt;
    s.time = game.time;
    s.yaw = this.yaw;
    s.grounded = this.grounded;
    s.act = this.act;
    s.actTime = this.actTime;
    s.actPhase = this.actDur > 0 ? clamp(this.actTime / this.actDur) : this.actTime % 1;
    s.look = this.look;
    s.mood = Math.max(this.needs.fear, this.menace);
    s.dead = this.dead;
    s.carrying = !!this.hold;
    // Feet are planted in world space, so the rig has to know where it is before it poses.
    node.updateWorldMatrix(true, false);
    rig.update(s);
    const e = this.holding();
    if (e && !('seize' in e)) {
      this.mouth(v);
      // A live Nib is drawn hanging by its middle; anything else hangs by its own.
      e.pos.set(v.x, v.y - (e instanceof Creature && e.species === 'nib' && !e.dead ? 0 : e.height * 0.5), v.z);
      e.yaw = this.yaw + Math.PI / 2;
      e.node.position.copy(e.pos);
    }
  }
  dispose() {
    // Lists of who is about are a moment old: a room thrown away must not leave ghosts in them.
    this.gone = true;
    this.hush();
    this.release(0);
    if (this.carriedBy) {
      const p = this.game.player;
      if (p.carrying === this) p.carrying = null;
      this.carriedBy = null;
    }
    this.current?.leave?.();
    this.ended?.();
    this.nav?.drop(this.next);
    this.society.leave(this);
    this.blob.dispose();
    this.rig.dispose();
  }
}
