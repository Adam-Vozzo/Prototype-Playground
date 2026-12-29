/**
 * The run of a boss fight: asleep, a short waking, then move after move (warn, strike, stuck), going down, changing its mind, the end,
 * and starting again when the hero dies. A boss's own file says what it is, what its moves are (moves.ts) and how its body takes each
 * of these; everything that has to be the same in every fight is here. How to make one: docs/underloom/bosses.md.
 */
import * as T from 'three';
import type { Mason } from '../areas/mason';
import type { Loom } from '../game/game';
import { focusOf, thing } from '../game/registry';
import type { Entity, Events, Hit, HitResult, Player, Tag, V3 } from '../game/types';
import type { Mark, P3, Place } from '../world/types';
import { blobShadow, type Blob } from '../player/hero/shadow';
import { alsoOf, landings, type Landing } from './landing';
import { reachOf, touches, type Legs, type Move, type Phase } from './moves';

/** Where a fight happens. A Room is one, and so is the yard (yard.ts). */
export interface Ring {
  id: string;
  game: Loom;
  m: Mason;
  box: T.Box3;
  doors: Record<string, { at: P3 }>;
  /** In a room that is being made: stop here if this frame has done enough, and go on in the next (Room.breath). */
  breath?(): Promise<void>;
  p(x: number, y: number, z: number): V3;
  has(name: string): boolean;
  mark(name: string): Mark;
  marks(name: string): Mark[];
  add<E extends Entity>(e: E): E;
  every(f: (dt: number) => void): void;
  onEnter(f: (from: string | null) => void): void;
  onLeave(f: () => void): void;
  off(f: () => void): void;
  get(key: string): number;
  set(key: string, value?: number): void;
  done(flag: string): void;
  flag(flag: string): boolean;
  is(need: string): boolean;
  item?(id: string, at: V3): Entity | null;
  /** What the plan says lies in here. */
  plan?: { items?: { id: string; kind: string; needs?: unknown }[] };
  /** What is still to be done in it (Room.todo). */
  todo?(f: () => Place[] | null): void;
  /** All its doors shut, and stay shut. */
  shut?(yes: boolean): void;
}

/** A second bout: asked for, for pleasure, in the same room and the same body, with a new idea. Nobody dies of it but, now and then, you. */
export interface Bout {
  /** '#dowager-again', and what has to have happened before they ask. Both are in the plan's events. */
  flag: string;
  needs: string;
  /** How they ask, and the two answers. */
  asks: string;
  yes?: string;
  no?: string;
  wants: string;
  phases: Phase[];
  /** Stitches the hero is sure to have by then. */
  owns: string[];
}
export interface BossPlan {
  id: string;
  name: string;
  /** '#snarl'. Set when it is over, however it ends. */
  flag: string;
  /** What it wants, in one sentence. If the fight doesn't show it, the fight is wrong. */
  wants: string;
  /** Stitches the hero is sure to have by now, for the judge. */
  owns: string[];
  phases: Phase[];
  /** Seconds: waking (3 at most; 0.8 when it has been seen before), changing phase, and coming to its end. */
  wakes: number;
  turns: number;
  ends: number;
  /** It keeps to its own ground: further from the middle than this many metres nobody is touched. Leave out if it goes everywhere. */
  keeps?: number;
  /**
   * Metres above its floor (or below) that still count as down there with it; 5 if left out. The fight begins when the hero has come down that far,
   * and one who climbs out and stays out for ten seconds is let go: it settles, and the doors open.
   */
  level?: number;
  /** Metres above it that count as well, where there is something of its own to stand on; as much as `level` if left out. */
  over?: number;
  /** Seconds one can be out of there before it is let go; 10 if left out. */
  patience?: number;
  /** For one that nobody has to fight, on somebody's road: the doors stay as they are, and whoever gets to one has got away. */
  loose?: boolean;
  /** Kinds of creature that live in the room and may stay for the fight. Everybody else steps out. */
  among?: string[];
  /** How the hero gets about in there, for the judge and the bots: `under` (moves.ts) at the bottom of a pool. */
  legs?: Legs;
  /** Models and so on. Runs while the room is being made. */
  make(f: Fight): Promise<Body>;
  /** A bare arena to try it in (yard.ts), with the marks it needs: `mark(name, x, y, z, yaw)`. Its own id is the middle. */
  yard(m: Mason, mark: (name: string, x: number, y: number, z: number, yaw?: number) => void): void;
  /** Whose light and air the yard has. */
  palette: keyof typeof import('../areas/palettes').palettes;
  /** Not read any more: going straight on from one move to the next took openings away, and only made fights longer. */
  eager?: string[];
  /** What is left of it, for whoever comes by when it is long over. One that talks: gives back who there is to talk to. */
  after(r: Ring, settled: boolean): Promise<Entity | void> | Entity | void;
  /** `make` is told by `f.again` which of the two it is for. `after` has to give back somebody, or there is nobody to ask. */
  again?: Bout;
}
export interface Body {
  /** What one locks on to, and what the camera leans to. */
  core: Entity;
  /** Every step, at every stage: put the body where `f.stage`, `f.k`, `f.id` and `f.at` say. */
  update(dt: number): void;
  /** Hold the pose and clock through a fall. Break off any unfinished attack. */
  waitsForHero?(dt: number): boolean;
  /** Between moves: move `f.at` to where it wants to be. False: not ready for the next one yet. */
  roam?(dt: number): boolean | void;
  /** Track a sound during the warning, until the same point of commitment as sight. */
  listen?(dt: number): void;
  /** Which of these next? Nothing: the fight chooses. */
  next?(could: string[]): string | null | undefined;
  /** A move begins its warning, lands, and has landed (or was beaten back). */
  warns?(id: string): void;
  lands?(id: string): void;
  spent?(id: string): void;
  /** One of the hero's has touched it: which part, and how much of it went in. On the same frame as everything else a blow does. */
  struck?(part: string, hit: Hit, soft: number): void;
  /** Metres round a blow that go pale. Without it all of it does. */
  pale?: number;
  /** A defence peculiar to this fight. True at contact spends the blow. */
  sheds?(id: string): boolean;
  /** A blow has touched the hero. */
  hits?(id: string): void;
  /** For one with a Voice: the phase that opens with `voice.turn()`, the scene that may end it there. */
  turnAt?: number;
  /** True: it sleeps on, whoever comes in, until its own `struck` or anything else has made this false. */
  sleeps?(): boolean;
  /** Asked once it is awake: would it let you by without a fight? */
  lets?(): boolean;
  /**
   * What the hero has to do for that, themselves: it stands and waits for it, and a blow, or doing nothing for long enough, begins the fight.
   * Leave out only where they have done it already, by bringing something say. Nobody should come away wondering where the fight was.
   */
  offer?: { label: string; seen: string; done: string };
  /** The next phase begins, counted from 0. */
  turns?(phase: number): void;
  /** What a pin would do good in just now. For the bots. */
  pin?(): Entity | null;
  /** And where it is best to stand while waiting. */
  stand?(out: V3): V3 | null;
  /** A blow that is best waited for there, until it has made up its mind. For the bots, once more. */
  baits?(id: string): boolean;
  /** For one that is climbed: where the feet go next, from where the hero is. Also for the bots. */
  climb?(out: V3): V3 | null;
  /** Would ringing the hat do something here and now? For the bots again. */
  rings?(): boolean;
  /** Where the hero hangs when a move takes hold of them. */
  grip?: T.Object3D;
  /** Back to how it was before anybody came. */
  reset(): void;
  dispose(): void;
}
/** What is said round a fight, by a boss that talks: `hand()` in story/index.ts gives one. It has the last word, and sets the flag. */
export interface Voice {
  before(): Promise<unknown>;
  says(moment: string): void;
  after(): Promise<unknown>;
  settle(): void;
  /** Half way: a scene that can end the fight then and there. True if it did. */
  turn(): Promise<boolean | unknown>;
}
export type Stage =
  | 'asleep'
  | 'talks' // a scene has the hero: before the fight, half way, or after
  | 'wakes'
  | 'waits' // it would let you by, if you did what it is waiting for
  | 'roam'
  | 'warn' // a move is announced
  | 'blow' // it can hurt
  | 'spent' // it is stuck: the opening
  | 'holds' // it has the hero
  | 'down' // staggered: the big opening
  | 'turns'
  | 'ends'
  | 'settles' // it lets you by
  | 'over'
  | 'lost'; // the hero died

export interface PartOptions {
  name: string;
  radius: number;
  height: number;
  /** Its middle, in the world: something that moves with the body, or a function. */
  on: T.Object3D | ((out: V3) => V3);
  /** Share of a blow that goes in. Default: all of it while it is open, a third otherwise. 0 rings like armour. */
  soft?: (hit: Hit) => number;
  /** A timed parry can turn this blow aside without wounding its owner. */
  deflectOnly?: boolean;
  /** Is it there to be hit just now? */
  live?: () => boolean;
  /** Before anything else happens to a blow. Return a result to have dealt with it. */
  struck?: (hit: Hit) => HitResult | void;
  lock?: boolean;
  pogo?: boolean;
  /** Keeps the hero out of it. A number: this far, for one whose hittable middle is smaller than what there is to walk into. */
  wall?: boolean | number;
  /** The shadow under it, metres from its middle to its edge. Without one it looks as if it floats. */
  shade?: number;
  tags?: Tag[];
}

/** The middle of its arena: the mark with its name, or `<name>.floor` where a room calls it that. */
export const middle = (ring: Ring, id: string) => ring.mark(ring.has(id) ? id : id + '.floor');
/** Seconds a first showing of a move takes, against later ones. */
const SHOWN = 1.25;
/** And how long it stands waiting to be shown something, before it has waited long enough. */
const PATIENCE = 25;
const chest = new T.Vector3(),
  v = new T.Vector3(),
  w = new T.Vector3(),
  heard = new T.Vector3();
export const clamp = (n: number, a = 0, b = 1) => (n < a ? a : n > b ? b : n);
export const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
/** The short way round from one heading to another. */
export const turnTo = (from: number, to: number) => {
  const d = (to - from) % (Math.PI * 2);
  return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d;
};

export class Fight {
  readonly plan: BossPlan;
  readonly ring: Ring;
  readonly game: Loom;
  body!: Body;
  stage: Stage = 'asleep';
  /** Seconds in this stage, how long it lasts, and 0..1 through it. */
  t = 0;
  dur = Infinity;
  phase = 0;
  /** Of this phase. */
  hp = 0;
  /** The move being made, or the last one. */
  id = '';
  /** Its ground point and the way it is turned. The boss moves these; blows are measured from them. */
  at = new T.Vector3();
  yaw = 0;
  /** Where it means to hit, and the way it is aimed. Follows the hero until it is sure. */
  aim = new T.Vector3();
  way = 0;
  /** Height of the arena's floor. */
  floor = 0;
  /** 1 as a blow goes in, dying away in a fifth of a second. And which way it went. */
  flinch = 0;
  flinchTo = new T.Vector3();
  /** Radians a second it can turn to follow. */
  turn = 7;
  rand: () => number = Math.random;
  /** People who asked for less motion. */
  readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Who has died how often at it, for tuning and for talk. */
  tries = 0;
  /** How long this move's warning was, and how many moves there have been. */
  dur0 = 0;
  moves = 0;
  parts: { e: Entity; o: PartOptions }[] = [];
  /** How often each move has been made in this phase. */
  private made = new Map<string, number>();
  /** Moves shown so far; the first time is slower. */
  private shown = new Set<string>();
  private last = ['', ''];
  private strain = 0;
  private touched = false;
  private spoiled = false;
  private bitten = 0;
  private lent = 0;
  /** What the hero had left in their lungs when the fighting stopped. */
  private air: number | undefined;
  private flashed = -9;
  private told = '';
  private left = false;

  /** The second bout: it begins at once, and ends with both of them on their feet. */
  readonly again: boolean;
  /** Set for a second bout: it is over, one way or the other. */
  closed: ((won: boolean) => void) | null = null;
  private shutDown = false;

  constructor(plan: BossPlan, ring: Ring, again = false) {
    this.again = again;
    this.plan = again ? { ...plan, ...plan.again!, wakes: Math.min(plan.wakes, 1.2) } : plan;
    this.ring = ring;
    this.game = ring.game;
  }
  get hero(): Player {
    return this.game.player;
  }
  get move(): Move {
    return this.plan.phases[this.phase].moves[this.id];
  }
  get now(): Phase {
    return this.plan.phases[this.phase];
  }
  get k() {
    return this.dur === Infinity ? 0 : clamp(this.t / this.dur);
  }
  /** Is it a fight just now: does the hero have to mind, and do blows count? */
  get on() {
    return /^(roam|warn|blow|spent|holds|down)$/.test(this.stage);
  }
  /** The hero is on some other floor than it is. */
  private get above() {
    const { level = 5, over = level } = this.plan,
      up = this.hero.pos.y - middle(this.ring, this.plan.id).at.y;
    return up > over || up < -level;
  }
  private aloft = 0;
  get open() {
    return this.stage === 'spent' || this.stage === 'down';
  }
  /** 0..1 of the whole. */
  get health() {
    if (/ends|over|settles/.test(this.stage) || this.hp <= 0) return 0;
    const all = this.plan.phases.map((p) => p.hp),
      sum = all.reduce((a, b) => a + b, 0);
    return (all.slice(this.phase + 1).reduce((a, b) => a + b, 0) + Math.max(0, this.hp)) / sum;
  }
  /** How far off the hero is, along the ground. */
  get apart() {
    return Math.hypot(this.hero.pos.x - this.at.x, this.hero.pos.z - this.at.z);
  }

  /* ---------- setting up ---------- */

  async make() {
    const { ring, plan, game } = this;
    this.hp = plan.phases[0].hp;
    this.body = await plan.make(this);
    if (game.signal.aborted) return this.body.dispose();
    this.body.reset();
    const offs = [
      game.bus.on('death', ({ who }) => who === game.player && this.lose()),
      // Everything put up afresh: a loading screen, or waking after a death.
      game.bus.on('area', () => this.stage !== 'over' && this.stage !== 'asleep' && this.reset()),
    ];
    ring.onEnter(() => (this.left = false));
    ring.onLeave(() => {
      if (this.shutDown) return;
      this.left = true;
      if (this.stage !== 'over') this.reset();
      this.music(null);
    });
    ring.every((dt) => this.step(dt));
    this.offs = offs;
    ring.off(() => this.close());
  }
  private offs: (() => void)[] = [];
  private blobs: Blob[] = [];
  /** Take it down altogether. */
  close() {
    if (this.shutDown) return;
    this.shutDown = true;
    for (const f of this.offs) f();
    this.quiet();
    this.music(null);
    for (const { e } of this.parts) e.gone = true;
    for (const b of this.blobs) b.dispose();
    this.body.dispose();
  }
  /** Something of it that can be hit. Goes where `on` goes. */
  part(o: PartOptions): Entity {
    const where = (out: V3) => (typeof o.on === 'function' ? o.on(out) : out.setFromMatrixPosition(o.on.matrixWorld)),
      e: Entity = {
        // 'target' is what blows earn thread from and thrown things burst on, without its being one of the animals.
        ...thing('target', new T.Object3D(), o.tags ?? []),
        name: `${this.plan.id}.${o.name}`,
        radius: o.radius,
        height: o.height,
        lockable: o.lock,
        pogo: o.pogo,
        traits: { soft: true } as Entity['traits'],
        focus: (out) => out.copy(e.pos).setY(e.pos.y + e.height / 2),
        update: (dt) => {
          const x = e.pos.x,
            y = e.pos.y,
            z = e.pos.z;
          where(e.pos).y -= e.height / 2;
          // What sticks in it, a pin above all, comes along with it. Unless a body hangs in there that is posed in the world (Snell).
          if (!e.node.children.length) {
            e.node.position.copy(e.pos);
            e.node.rotation.y = this.yaw;
          }
          // So that whoever talks to it, and whoever films it, knows which way it looks.
          if (e === this.body?.core) e.yaw = this.yaw;
          if (dt > 0) e.vel.set((e.pos.x - x) / dt, (e.pos.y - y) / dt, (e.pos.z - z) / dt).clampLength(0, 30);
          const live = this.stage !== 'over' && (o.live?.() ?? true);
          e.hit = live ? blow : undefined;
          e.lockable = !!o.lock && live && this.stage !== 'asleep' && this.stage !== 'ends';
          blob?.update(e.pos, o.shade!, this.game.solids, this.yaw);
          if (o.wall && live) this.keepOut(e, typeof o.wall === 'number' ? o.wall : e.radius, dt);
        },
      },
      blow = (hit: Hit) => this.struck(e, o, hit),
      blob = o.shade ? blobShadow(this.game.scene) : null;
    if (blob) this.blobs.push(blob);
    e.hit = blow;
    where(e.pos).y -= e.height / 2;
    this.parts.push({ e, o });
    return this.ring.add(e);
  }
  /** The hero and it are not both there. */
  private keepOut(e: Entity, r: number, dt: number) {
    const p = this.hero;
    if (p.seizedBy || p.move === 'dash' || p.pos.y > e.pos.y + e.height - 0.1 || p.pos.y + p.height < e.pos.y) return;
    v.set(p.pos.x - e.pos.x, 0, p.pos.z - e.pos.z);
    const d = v.length(),
      deep = r + p.radius - d;
    if (deep <= 0) return;
    if (d < 1e-3) v.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    else v.divideScalar(d);
    this.game.solids.move(p.pos, v.multiplyScalar(Math.min(deep, dt * 9)), p.radius, p.height);
  }

  /* ---------- the run of it ---------- */

  private pull(by: number, from: number) {
    const p = this.hero,
      d = this.apart;
    if (d > from || d < 1.2 || p.hp <= 0) return;
    this.game.solids.move(p.pos, v.set(this.at.x - p.pos.x, 0, this.at.z - p.pos.z).multiplyScalar(by / d), p.radius, p.height);
  }
  private to(stage: Stage, dur = Infinity) {
    // Broken off: what was announced isn't coming.
    if (this.stage === 'warn' && stage !== 'blow') this.game.sound.cut?.(this.word(this.id));
    if (stage !== 'blow') this.sounds = [];
    this.stage = stage;
    this.t = 0;
    this.dur = dur;
    this.tell();
  }
  /** Tell the bus, if there is something new to tell. */
  private tell() {
    const s = this.stage,
      state: Events['boss']['state'] | null = s === 'asleep' || s === 'over' || s === 'talks' || s === 'waits' ? null : s === 'wakes' || s === 'turns' || s === 'lost' ? s : s === 'ends' ? (this.again ? 'settled' : 'beaten') : s === 'settles' ? 'settled' : s === 'down' ? 'open' : 'fight';
    if (!state) return void (this.told = '');
    const { phases, id, name } = this.plan,
      sum = phases.reduce((a, p) => a + p.hp, 0),
      hp = +this.health.toFixed(4),
      key = `${state} ${this.phase} ${hp}`;
    if (key === this.told) return;
    this.told = key;
    let rest = 1;
    const notches = phases.slice(0, -1).map((p) => +(rest -= p.hp / sum).toFixed(4));
    this.game.bus.emit('boss', { id, name, state, phase: this.phase, hp, notches });
  }
  step(dt: number) {
    if (this.shutDown) return;
    const { game, body, hero } = this,
      p = this.now;
    if ((this.on || this.stage === 'turns') && body.waitsForHero?.(dt)) {
      if (this.stage === 'warn' || this.stage === 'blow') this.to('roam');
      return;
    }
    this.t += dt;
    this.flinch *= Math.exp(-dt * 11);
    if (this.stage === 'lost' && hero.hp > 0 && hero.move !== 'dead') this.reset();
    if (this.stage === 'asleep') this.wait(dt);
    // Up on a ledge with their legs over the side: nobody has to go on being fought from there.
    this.aloft = this.on && hero.grounded && this.above ? this.aloft + dt : this.on && !hero.grounded ? this.aloft : 0;
    if (this.aloft > (this.plan.patience ?? 10) && !this.again) {
      this.reset();
      this.music(null);
    }
    if (this.on || this.stage === 'turns') {
      if (hero.pos.y < game.area.floor) hero.place(middle(this.ring, this.plan.id).at, hero.yaw);
    }
    switch (this.stage) {
      case 'wakes':
        if (this.t >= this.dur) !body.lets?.() || this.again ? this.settleIn() : body.offer ? this.waits() : this.settle();
        break;
      case 'waits':
        this.follow(dt);
        this.yaw = this.way;
        if (this.t >= PATIENCE) this.settleIn();
        break;
      case 'roam': {
        const ready = body.roam?.(dt);
        // Under water a jump lasts a second and a half. Nobody can answer anything from up there, so it waits until they are down.
        const hangs = !!this.plan.legs?.sink && !!hero.deep && !hero.grounded && this.t < p.rest + 1.6;
        if (this.t >= p.rest && ready !== false && hero.hp > 0 && !hangs) {
          const id = this.choose();
          if (id) this.begin(id);
        }
        break;
      }
      case 'warn':
        if (this.t < this.dur - (this.move.sure ?? 0.25)) this.follow(dt);
        if (this.move.pulls && this.t > this.dur * 0.25) this.pull(this.move.pulls * dt, this.move.far ?? 14);
        if (this.t >= this.dur) {
          this.to('blow', this.move.active);
          this.touched = false;
          this.sounds = landings(this.plan.id, this.id, this.move);
          body.lands?.(this.id);
          this.land();
        }
        break;
      case 'blow':
        this.land();
        this.strikes(dt);
        if (this.stage === 'blow' && this.t >= this.dur) this.after();
        break;
      case 'holds':
        this.hold(dt);
        break;
      case 'spent':
      case 'down':
        if (this.t >= this.dur) this.to('roam');
        break;
      case 'turns':
        if (this.t < this.dur) break;
        if (this.voice && body.turnAt === this.phase) this.talk(this.voice.turn(), (over) => (over === true ? this.settle() : this.to('roam')));
        else this.to('roam');
        break;
      case 'ends':
      case 'settles':
        if (this.t >= this.dur) this.finish();
        break;
    }
    // Nobody drowns of being talked to, or of having won.
    if (this.stage === 'talks' || this.stage === 'turns' || this.stage === 'ends' || this.stage === 'settles') {
      this.air ??= hero.breath;
      if (this.air !== undefined && hero.breath !== undefined) hero.breath = Math.max(0.15, this.air, hero.breath);
    } else this.air = undefined;
    const { core } = body;
    core.target = this.on ? hero : null;
    core.menace = this.on ? 1 : 0;
    if (this.due > 0 && --this.due === 0) this.dark?.hide();
    body.update(dt);
  }
  /** Asleep. Silence once somebody is in the room with it, and the fight when they are clear of the door. */
  private wait(dt: number) {
    const { hero, ring } = this;
    const inside = ring.box.containsPoint(hero.pos);
    if (!inside || this.t < 3) this.alone();
    if (!inside) this.came = this.t;
    if (!this.voiced && (this.asked -= dt) <= 0) {
      this.asked = 0.1;
      this.voiced = this.game.sound.ready?.(this.words()) ?? true;
    }
    if (this.left || !inside || hero.hp <= 0) return;
    this.music(0);
    if (this.body.sleeps?.()) return;
    if (!hero.grounded || this.above) return;
    for (const d of Object.values(ring.doors)) if (ring.p(...d.at).distanceTo(hero.pos) < 3.2) return;
    // Its voice first, for two seconds at most: a warning that comes late is worse than none.
    if (!this.voiced && this.t - this.came < 2) return;
    if (!this.voice || this.again) return this.wake();
    ring.shut?.(true);
    this.talk(this.voice.before(), () => this.wake());
  }
  /** Whoever else lives in here is somewhere else until it is over, unless the boss wants them or the hero brought them. */
  private alone() {
    for (const e of this.game.things.all) {
      if (!e.tags.has('creature') || e.gone || this.plan.among?.includes(e.kind) || !this.ring.box.containsPoint(e.pos)) continue;
      if (((e as { opinions?: Map<number, number> }).opinions?.get(this.hero.id) ?? 0) < 0.6) e.gone = true;
    }
  }
  /** A scene plays, and then: unless the hero has gone, or the room has. */
  private talk(scene: Promise<unknown>, then: (what: unknown) => void) {
    this.to('talks');
    const at = this.spoken;
    void scene.catch((e) => console.error(`underloom boss ${this.plan.id}: its scene failed`, e)).then((what) => {
      if (this.stage === 'talks' && at === this.spoken && !this.game.signal.aborted) then(what);
    });
  }
  /** Goes up at every reset, so that a scene begun before one doesn't start anything after it. */
  private spoken = 0;
  wake() {
    const { ring, plan, hero, game } = this,
      met = ring.get('met.' + plan.id);
    ring.set('met.' + plan.id, met + 1);
    this.tries = met;
    if (!plan.loose || this.again) ring.shut?.(true);
    this.lent = game.save.settings.assist?.hearts ?? 0;
    hero.hpMax += this.lent;
    hero.heal(this.lent);
    const long = met ? Math.min(0.8, plan.wakes) : plan.wakes;
    this.say('wake', 1, undefined, long);
    this.follow(9);
    this.to('wakes', long);
  }
  private waits() {
    const { core, offer } = this.body;
    core.tags.add('interact');
    core.interact = {
      label: offer!.label,
      radius: 3,
      ready: () => this.stage === 'waits',
      use: () => {
        this.ring.set('shown.' + this.plan.id, 1);
        this.settle();
        this.game.ui.toast(offer!.done);
      },
    };
    this.game.ui.toast(offer!.seen);
    this.to('waits');
  }
  private settleIn() {
    this.music(1);
    this.to('roam');
  }
  /** Turn after the hero, no faster than it can. */
  private follow(dt: number) {
    if (this.stage === 'warn' && this.body.listen) return this.body.listen(dt);
    const { pos } = this.hero;
    this.aim.set(pos.x, this.floor, pos.z);
    this.way += clamp(turnTo(this.way, Math.atan2(pos.x - this.at.x, pos.z - this.at.z)), -this.turn * dt, this.turn * dt);
  }
  /** One that reaches them, not the same three times running, and sooner one they haven't seen. Null: too far off for any, so go on roaming. */
  private choose(): string | null {
    const { moves, rest } = this.now,
      far = this.apart,
      all = Object.keys(moves).filter((id) => moves[id].only !== 'then'),
      reach = (id: string) => moves[id].far ?? reachOf(moves[id]) + 0.5;
    let could = all.filter((id) => far >= (moves[id].near ?? 0) && far <= reach(id));
    if (could.length > 1) could = could.filter((id) => !(id === this.last[0] && id === this.last[1]));
    // It can't stand there for ever.
    if (!could.length && this.t > rest + 4) could = [all.sort((a, b) => reach(b) - reach(a))[0]];
    if (!could.length) return null;
    // Nothing is asked a third time while there is something left that has been asked less.
    const fresh = could.filter((id) => (this.made.get(id) ?? 0) < 2);
    if (fresh.length) could = fresh;
    const told = this.body.next?.(could);
    if (told) return told;
    const weigh = (id: string) => (moves[id].weight ?? 1) * (id === this.last[0] ? 0.3 : 1) * (this.shown.has(this.phase + id) ? 1 : 2.5);
    let n = this.rand() * could.reduce((a, id) => a + weigh(id), 0);
    for (const id of could) if ((n -= weigh(id)) <= 0) return id;
    return could[could.length - 1];
  }
  begin(id: string) {
    const key = this.phase + id,
      slow = (this.game.save.settings.assist?.slow ?? 1) * (this.shown.has(key) ? 1 : SHOWN);
    this.shown.add(key);
    this.made.set(id, (this.made.get(id) ?? 0) + 1);
    this.last = [id, this.last[0]];
    this.id = id;
    if (!this.now.wears) this.strain = 0;
    this.spoiled = false;
    this.way = this.yaw;
    this.moves++;
    this.dur0 = this.move.tell * slow;
    this.to('warn', this.dur0);
    // One sound for a warning, as long as it, with the kind of answer in its shape: audio/bank/warn.ts.
    this.say(id, 1, undefined, this.dur0);
    this.body.warns?.(id);
  }
  /** Does it touch the hero in this step? */
  private strikes(dt: number) {
    const p = this.hero,
      m = this.move,
      b = clamp(this.t / this.dur),
      a = clamp((this.t - dt) / this.dur);
    if (this.touched || p.hp <= 0 || !m.danger.some((d) => touches(d, this.at, this.way, this.aim, { x: p.pos.x, y: p.pos.y, z: p.pos.z, radius: p.radius, height: p.height }, a, b, this.floor))) return;
    if (this.body.sheds?.(this.id)) {
      this.touched = true;
      return;
    }
    if (m.holds && this.body.grip) {
      if (!p.seize(this.body.core, this.body.grip)) return;
      this.touched = true;
      this.bitten = m.holds.every;
      this.body.hits?.(this.id);
      return this.to('holds', m.holds.long);
    }
    chest.copy(p.pos).y += p.height * 0.55;
    // Away from it, unless it was standing right there.
    v.set(p.pos.x - this.at.x, 0, p.pos.z - this.at.z);
    if (v.lengthSq() < 0.01) v.set(Math.sin(this.way), 0, Math.cos(this.way));
    const hit: Hit = { kind: 'slam', damage: m.harm, from: this.body.core, at: chest.clone(), dir: v.normalize().clone(), knock: m.knock ?? 7 };
    // A dash goes through it; standing in it afterwards doesn't.
    if (p.hurt(hit, this.game) === 'none') return;
    this.touched = true;
    this.body.hits?.(this.id);
  }
  private hold(dt: number) {
    const p = this.hero,
      m = this.move;
    if (p.seizedBy !== this.body.core) return this.down(1.6);
    this.bitten -= dt;
    if (this.bitten <= 0 && m.holds) {
      this.bitten = m.holds.every;
      chest.copy(p.pos).y += 0.7;
      p.hurt({ kind: 'bite', damage: 1, from: this.body.core, at: chest.clone(), dir: v.set(0, 1, 0).clone(), knock: 0 }, this.game);
      this.say('squeeze');
    }
    if (this.t < this.dur || p.hp <= 0) return;
    p.letGo();
    p.launch(v.set(Math.sin(this.way) * 7, 6, Math.cos(this.way) * 7).clone());
    this.after();
  }
  /** What of this blow has still to be heard. */
  private sounds: Landing[] = [];
  /** It comes down, goes by, goes round: heard where and when that is seen. */
  private land(last = false) {
    if (!this.sounds.length) return;
    const k = last ? 1 : this.t / this.dur;
    this.sounds = this.sounds.filter(({ name, when, where, lasts }) => {
      if (when > k) return true;
      const at = where === 'aim' ? w.copy(this.aim) : w.copy(this.at);
      if (typeof where === 'number') at.x += Math.sin(this.way) * where, (at.z += Math.cos(this.way) * where);
      at.y = this.floor + 0.2;
      this.game.sound.play(name, where === 'body' ? this.place : at, { lasts });
      return false;
    });
  }
  /** The blow is over: on to the next in a row, or stuck. */
  private after() {
    const { then, recover } = this.move;
    this.land(true);
    this.body.spent?.(this.id);
    if (then) return this.begin(then);
    // Out of breath by the third time: whoever has seen all of it twice gets longer to do something about it.
    this.to('spent', recover * ((this.made.get(this.id) ?? 0) > 2 ? 1.5 : 1));
  }
  /** Staggered: everything it has is soft. */
  down(seconds: number) {
    if (!this.on) return;
    if (this.hero.seizedBy === this.body.core) this.hero.letGo();
    this.strain = 0;
    this.say('down');
    this.to('down', seconds);
  }

  /* ---------- being hit ---------- */

  private struck(e: Entity, o: PartOptions, hit: Hit): HitResult {
    const { game } = this;
    if (hit.from !== this.hero && hit.from && !hit.from.tags.has('pin') && !hit.from.carry) return 'none';
    const own = o.struck?.(hit);
    if (own) return own;
    // That is an answer too.
    if (this.stage === 'waits') this.settleIn();
    if (!this.on) return 'none';
    const m = this.move;
    // Struck back at the very moment: the blow never comes.
    if (this.stage === 'warn' && m.beat && !this.spoiled && this.t > this.dur - m.beat && (hit.kind === 'strike' || hit.kind === 'plunge')) {
      game.hitstop(0.13);
      this.shake(0.5);
      game.sound.play('clink', hit.at, { pitch: 0.7 });
      game.fx.burst('spark', hit.at, { dir: hit.dir.clone().negate(), count: 16, speed: 7 });
      if (!o.deflectOnly) this.react(e, hit, 1, o.name);
      this.body.spent?.(this.id);
      this.down(m.daze ?? 2.2);
      // It takes nerve to stand there: worth three blows.
      if (!o.deflectOnly) this.wound(hit.damage * 3);
      return 'hurt';
    }
    // Too soon, and that was the chance: otherwise swinging without looking would beat everything back.
    // (A swing that was already on its way when the warning began isn't that.)
    if (this.stage === 'warn' && hit.kind === 'strike' && this.t > 0.35) this.spoiled = true;
    const soft = o.soft ? o.soft(hit) : this.open ? 1 : 0.34;
    if (soft <= 0) {
      this.say('armour');
      return 'clink';
    }
    this.react(e, hit, soft, o.name);
    return this.wound(hit.damage * soft);
  }
  /** When it last gave, and last rang, and how many gave in a row. */
  private gave = -9;
  private rang = -9;
  private row = 0;
  private react(e: Entity, hit: Hit, soft: number, part: string) {
    this.flinch = Math.max(this.flinch, 0.4 + 0.6 * soft);
    this.flinchTo.copy(hit.dir);
    // It gives, or it rings: is this the place to hit, and the time? One swing goes through several parts of it, and it says so once: the best of them.
    const { time } = this.game,
      gives = soft > 0.5;
    // One that pales only where it was struck pales only where it gives, so that this says something too.
    if (gives || !this.body.pale) this.flash(0.35 + 0.65 * soft, hit.at);
    if (gives) {
      if (time !== this.gave) {
        // Blow after blow in the right place goes up a little each time.
        this.row = time - this.gave < 1.1 ? Math.min(this.row + 1, 7) : 0;
        if (time === this.rang) this.game.sound.cut?.(this.word('armour'));
        this.say('hurt', 1 + 0.045 * this.row);
      }
      this.gave = time;
    } else if (time !== this.gave && time !== this.rang) {
      this.rang = time;
      this.say('armour');
    }
    this.body.struck?.(part, hit, soft);
    void e;
  }
  /** Take this off its health. For the boss's own rules as well: a lamp dropped on it, a gear stopped. */
  wound(damage: number): HitResult {
    if (!this.on) return 'none';
    this.hp -= damage;
    // What it is dealt while it is down already is no reason to go down again as soon as it is up.
    if (this.open && !(this.now.wears && this.stage === 'down')) this.strain += damage;
    if (this.hp <= 0) {
      if (this.phase < this.plan.phases.length - 1) this.next();
      else {
        this.beaten();
        return this.again ? 'hurt' : 'dead';
      }
    } else if (this.now.poise && this.strain >= this.now.poise && this.stage !== 'down') this.down(this.now.daze ?? 2);
    this.tell();
    return 'hurt';
  }
  /**
   * Paler for an instant, and never white: they fill half the picture, and one wants to see them most just when they are being hit. (The shader
   * begins at 0.22 and is all white at 0.55.) Well under three times a second, whatever hits them. The flinch, the stop and the sound say the rest.
   * It fades, and they have the light of their room, by `Mason.lightParts` for a `piece`. A body with a `Skin` of its own calls `skin.light` itself.
   */
  flash(n: number, at?: V3) {
    const { skin } = this.body.core,
      { pale } = this.body;
    if (!skin || this.game.time - this.flashed < (pale ? 0.34 : 0.45)) return;
    this.flashed = this.game.time;
    skin.flash(Math.min(0.42, 0.3 + 0.12 * n) * (this.game.save.settings.dim ? 0.65 : 1), pale ? at : undefined, pale);
  }
  private next() {
    if (this.hero.seizedBy === this.body.core) this.hero.letGo();
    this.phase++;
    this.strain = 0;
    this.hp = this.now.hp;
    this.last = ['', ''];
    this.made.clear();
    this.game.hitstop(0.16);
    this.shake(0.7);
    this.say('turn');
    this.music(this.phase + 1);
    this.to('turns', this.plan.turns);
    this.body.turns?.(this.phase);
  }
  private beaten() {
    if (this.hero.seizedBy === this.body.core) this.hero.letGo();
    this.game.hitstop(0.28);
    this.shake(1);
    this.say('end');
    this.music(null);
    this.quiet();
    this.to('ends', this.plan.ends);
  }
  /** Somebody has got to its ear: what is said there, and then it is over. */
  hear() {
    if (!this.on) return;
    if (!this.voice || this.again) return this.settle();
    this.music(null);
    this.talk(this.voice.turn(), () => this.settle());
  }
  /** They have parted without killing. */
  settle() {
    if (this.stage === 'over' || this.stage === 'ends' || this.stage === 'settles' || this.stage === 'lost') return;
    if (this.hero.seizedBy === this.body.core) this.hero.letGo();
    this.say('settle');
    this.music(null);
    this.quiet();
    this.to('settles', this.plan.ends);
    this.ring.done(this.plan.flag + '-settled');
  }
  private finish() {
    const done = () => {
      this.to('over');
      this.ring.shut?.(false);
      this.ring.done(this.plan.flag);
      this.over?.();
      this.closed?.(true);
    };
    // Whoever talks has the last word, and sets the flag with it; `done` is only sure of it.
    if (this.voice && !this.again) this.talk(this.voice.after(), done);
    else done();
  }
  voice: Voice | null = null;
  /** Set by index.ts: what the winner gets. */
  over: (() => void) | null = null;

  /* ---------- losing, and once more ---------- */

  private lose() {
    if (!this.on && this.stage !== 'turns' && this.stage !== 'wakes') return;
    this.music(null);
    this.quiet();
    this.ring.shut?.(false);
    this.to('lost');
  }
  /** What the fight itself lent, back. */
  private quiet() {
    if (!this.lent) return;
    this.hero.hpMax -= this.lent;
    this.hero.hp = Math.min(this.hero.hp, this.hero.hpMax);
    this.lent = 0;
  }
  reset() {
    this.spoken++;
    this.quiet();
    this.ring.shut?.(false);
    if (this.hero.seizedBy === this.body.core) this.hero.letGo();
    this.phase = 0;
    this.hp = this.plan.phases[0].hp;
    this.id = '';
    this.last = ['', ''];
    this.strain = this.flinch = this.aloft = 0;
    this.made.clear();
    this.voiced = false;
    this.asked = this.came = 0;
    const begun = this.stage !== 'asleep';
    this.to('asleep');
    // Lost, or walked out of: they will ask again.
    if (this.again && begun) return this.closed?.(false);
    this.body.reset();
  }

  /* ---------- small services ---------- */

  /** Where it is, for a sound that has to come along: a warning goes up with it, or out to one side. */
  private place = () => focusOf(this.body.core, heard);
  private word = (name: string) => `boss.${this.plan.id}.${name}`;
  /** A sound of its own: 'boss.<id>.<name>'. Names nobody has made yet are silent. `lasts`: seconds, for what has to be as long as something else. */
  say(name: string, pitch = 1, at?: V3, lasts?: number) {
    this.game.sound.play(this.word(name), at ?? (lasts ? this.place : focusOf(this.body.core, w)), { pitch, lasts });
  }
  /** Have they all been made, when were they last asked for, and when did the hero come in? */
  private voiced = false;
  private asked = 0;
  private came = 0;
  /** Everything it can say, warnings in both lengths: the first time a move is shown it takes longer. */
  private words() {
    const { phases, wakes } = this.plan,
      slow = this.game.save.settings.assist?.slow ?? 1,
      out: { name: string; lasts?: number }[] = [wakes, Math.min(0.8, wakes)].map((lasts) => ({ name: this.word('wake'), lasts }));
    for (const { moves } of phases) for (const [id, m] of Object.entries(moves)) {
      for (const k of [1, SHOWN]) out.push({ name: this.word(id), lasts: m.tell * k * slow });
      out.push(...landings(this.plan.id, id, m));
    }
    for (const n of ['hurt', 'armour', 'down', 'squeeze', 'turn', 'end', 'settle']) out.push({ name: this.word(n) });
    for (const name of alsoOf(this.plan.id)) out.push({ name });
    return out;
  }
  music(phase: number | null) {
    if (phase === this.tune) return;
    this.tune = phase;
    this.game.sound.boss?.(phase === null ? null : this.plan.id, phase ?? undefined);
  }
  private tune: number | null = null;
  /** The shadow of something on its way down, for as long as this is called every step. `k` 0..1: how near it is. */
  omen(at: V3, r: number, k = 1) {
    if (!this.dark) this.blobs.push((this.dark = blobShadow(this.game.scene)));
    this.due = 2;
    this.dark.update(w.copy(at).setY(this.floor + 0.05), r, this.game.solids, 0, 1, 0.35 + 0.65 * k);
  }
  private dark: Blob | null = null;
  private due = 0;
  shake(n: number, at?: V3) {
    if (!this.still) this.game.shake(n, at);
  }
  /** Keep a point inside a circle round the arena's middle. */
  within(p: V3, r: number) {
    const mid = middle(this.ring, this.plan.id).at,
      x = p.x - mid.x,
      z = p.z - mid.z,
      d = Math.hypot(x, z);
    if (d > r) p.set(mid.x + (x / d) * r, p.y, mid.z + (z / d) * r);
    return p;
  }
}
