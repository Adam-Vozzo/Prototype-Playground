import type { Tuning } from './tuning/tuning.js';

import { bearing, centre, court, elevation, polar, radial, sector, treesBlock, walkable } from './court.ts';
import { bodyBlocks, bodyGap, clearPath, floorPoint, nextCorner } from './navigation.ts';

export const arena = { width: court.size, height: court.size };
export const walls = { left: 0, right: arena.width, top: 0, bottom: arena.height };
// 300 Hz gives exact steps for the five cast points and a readable 30 ms turn.
export const step = 1 / 300;
const radius = 26;
export type Point = { x: number, y: number };
export type Key = 'q' | 'w' | 'e' | 'd' | 'f';
type Owner = 'player' | 'hunter' | 'warden';
type ProjectileKind = 'wave' | 'dagger';
type Action = ProjectileKind | 'blink' | 'melee';
interface Cast {
  kind: Action;
  remaining: number;
  duration: number;
  aim: Point;
  target: Owner | null;
}
export interface Actor extends Point {
  id: Owner;
  alive: boolean;
  guard: number;
  stone: number;
  boost: number;
  facing: number;
  goal: Point | null;
  lastSeen: Point | null;
  target: Owner | null;
  cast: Cast | null;
  meleeCooldown: number;
  cooldowns: Record<Key, number>;
  kills: number;
  walk: number;
  recovery: number;
}
export interface Projectile extends Point {
  kind: ProjectileKind;
  owner: Owner;
  target: Owner | null;
  dir: Point;
  spent: number;
  age: number;
  range: number;
  speed: number;
  boosted: boolean;
  reflected: boolean;
  hit: Owner[];
}
export type Cue = 'order' | 'stop' | 'blink' | 'melee' | 'guard' | 'block' | 'fall' | 'wave' | 'dagger' |
  'evade' | 'lock' | 'aim' | 'restore' | 'stone' | 'break' | 'reflect' | 'raise';
export interface Effect extends Point {
  type: Cue;
  owner: Owner;
  age: number;
  facing: number;
  from?: Point;
  meleeBlock?: boolean;
}

export const point = (p: Point): Point => ({ x: p.x, y: p.y });
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const shift = (p: Point, dir: Point, d: number) => ({ x: p.x + d * dir.x, y: p.y + d * dir.y });
export const direction = (a: Point, b: Point): Point => {
  const d = distance(a, b);
  return d ? { x: (b.x - a.x) / d, y: (b.y - a.y) / d } : { x: 1, y: 0 };
};
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const remaining = (value: number, dt = step) => value <= dt + 1e-8 ? 0 : value - dt;
const keys: Key[] = ['q', 'w', 'e', 'd', 'f'];
const clearTimers = () => ({ q: 0, w: 0, e: 0, d: 0, f: 0 });
function actor(id: Owner, x: number, y: number, facing = 0): Actor {
  return { id, x, y, facing, alive: true, guard: 0, stone: 0, boost: 0, meleeCooldown: 0, cast: null,
    target: null, goal: null, lastSeen: null, cooldowns: clearTimers(), kills: 0, walk: 0, recovery: 0 };
}

// Distance to contact with the piercing wave's front, excluding its faded tail.
function waveContact(shot: Projectile, victim: Point, width: number) {
  const dx = victim.x - shot.x, dy = victim.y - shot.y;
  const along = dx * shot.dir.x + dy * shot.dir.y;
  const across = Math.abs(dx * shot.dir.y - dy * shot.dir.x);
  return along < -radius || across > width + radius ? Infinity : Math.max(0, along - radius);
}

export class Fight {
  readonly arena = arena;
  readonly walls = walls;
  private readonly routes = new Map<Actor, { goal: Point, corner: Point }>();
  private readonly contacts = new Map<Actor, Point>();
  private firstPursuer: Actor | null = null;
  player = actor('player', centre.x, centre.y + court.landing, -Math.PI / 2);
  warden = actor('warden', centre.x, centre.y - court.landing, Math.PI / 2);
  hunter = actor('hunter', centre.x, centre.y - court.landing, Math.PI / 2);
  readonly opponents: Actor[];
  readonly actors: Actor[];
  phase: 'ready' | 'fight' | 'won' | 'lost' = 'ready';
  aim = point(centre);
  queuedMove: Point | null = null;
  queuedTarget: Owner | null = null;
  time = 0;
  cause = '';
  projectiles: Projectile[] = [];
  effects: Effect[] = [];
  pressed = clearTimers();
  notice = '';
  private noticeTime = 0;
  private nextCast: { key: 'e' | 'f', aim: Point, target: Actor | null } | null = null;
  private readonly v: Tuning['values'];
  private readonly plans: {
    bot: Actor, side: number, think: number, attack: number, sword: number, exit: number,
    arrivals: number, cover: boolean, search: number
  }[];

  constructor(tuning: Tuning, readonly seed: number, readonly round: number, private cue: (kind: Cue) => void) {
    this.v = tuning.values;
    this.warden.alive = round % 2 === 1;
    this.hunter.alive = !this.warden.alive;
    const rival = this.warden.alive ? this.warden : this.hunter;
    this.opponents = [rival];
    this.actors = [this.player, rival];
    this.plans = this.opponents.map(bot => ({
      bot, side: (bot === this.hunter ? 1 : -1) * (seed & 1 ? 1 : -1),
      think: 0, attack: 0, sword: 0, exit: 0, arrivals: 0, cover: false, search: -1,
    }));
  }

  get over() { return this.phase === 'lost' || this.phase === 'won'; }
  get visionRadius() { return this.v['vision.radius']; }
  hasHighSight(p: Point) { return elevation(p) >= 0.75 - 1e-8; }
  canSee(observer: Actor, target: Point) {
    const d = distance(observer, target);
    if (d > this.visionRadius || treesBlock(observer, target)) return false;
    if (radial(target) < court.high - 1e-6 || this.hasHighSight(observer)) return true;
    // A fighter on the next few steps is visible across an open stair lip.
    // This reveals only their body, never the terrain or shots behind them.
    return (target === this.player || target === this.opponents[0])
      && d <= Math.max(this.v['melee.reach'], bodyGap + 2 * radius) && clearPath(observer, target);
  }

  snapshot() {
    const { phase, seed, round, time, arena, walls, player, opponents, aim, projectiles,
      queuedMove, queuedTarget, cause, effects, notice } = this;
    const inspect = (a: Actor) => ({ ...a, visible: this.canSee(player, a), seesPlayer: this.canSee(a, player),
      elevation: elevation(a), highSight: this.hasHighSight(a) });
    return structuredClone({ phase, seed, round, time, arena, walls, player: inspect(player),
      opponents: opponents.map(inspect), visionRadius: this.visionRadius, aim, projectiles,
      cause, effects, notice, goal: player.goal, queuedMove, queuedTarget, queuedSkill: this.nextCast?.key ?? null });
  }

  private effect(type: Cue, owner: Actor, from?: Point, at: Point = owner) {
    const effect: Effect = { type, owner: owner.id, ...point(at), age: 0, facing: owner.facing, from };
    this.effects.push(effect);
    if (this.v['fx.enabled'] && (owner === this.player || this.canSee(this.player, at))) this.cue(type);
    return effect;
  }

  notify(text: string) {
    this.notice = text;
    this.noticeTime = 0.7;
  }

  attackTargetAt(p: Point): Actor | null {
    // At sword range the rival's generous click area reaches our own feet.
    // Leave the player's body available for short ground orders.
    return distance(this.player, p) <= radius ? null : this.enemyAt(p, 84);
  }

  private enemyAt(p: Point, reach: number): Actor | null {
    return this.opponents.filter(b => b.alive && this.canSee(this.player, b) && distance(b, p) <= reach)
      .sort((a, b) => distance(a, p) - distance(b, p))[0] ?? null;
  }

  private interrupt(a: Actor) {
    this.routes.delete(a);
    a.goal = null;
    a.target = null;
    a.cast = null;
    if (a === this.player) {
      this.nextCast = null;
      this.queuedMove = null;
      this.queuedTarget = null;
    }
  }

  private unstone(a: Actor) {
    a.stone = 0;
    this.effect('break', a);
  }

  private walkTo(a: Actor, goal: Point) {
    this.interrupt(a);
    if (a.stone) this.unstone(a);
    a.goal = floorPoint(goal);
  }

  private pursue(a: Actor, target: Actor) {
    if (a.target === target.id || a.stone || !this.canSee(a, target)) return;
    this.interrupt(a);
    a.lastSeen = point(target);
    a.target = target.id;
    this.firstPursuer = target.target === a.id ? target : a;
    this.trySwing(a, target);
  }

  private trySwing(a: Actor, target: Actor) {
    if (a.cast || a.meleeCooldown || a.stone || !target.alive || distance(a, target) > this.v['melee.reach']) return;
    if (a !== this.player && this.time < this.plans[0].sword) return;
    if (this.canSee(a, target) && clearPath(a, target)) this.start(a, 'melee', target, target);
  }

  move(aim: Point, initial = true) {
    if (this.over) return false;
    const target = initial ? this.attackTargetAt(aim) : null;
    const p = this.player;
    if (target && p.stone) {
      this.notify('Right-click ground to leave Stone.');
      return false;
    }
    this.phase = 'fight';
    this.notice = '';
    if (p.cast && p.cast.kind !== 'melee') {
      // Only spells buffer orders through the turn and cast point.
      if (target) p.lastSeen = point(target);
      this.queuedMove = target ? null : floorPoint(aim);
      this.queuedTarget = target?.id ?? null;
    } else if (target) this.pursue(p, target);
    else this.walkTo(p, aim);
    if (initial) this.effect('order', p, undefined, target ?? floorPoint(aim));
    return !target;
  }

  stop() {
    this.notice = '';
    if (this.phase === 'ready' || !this.player.alive) return;
    this.interrupt(this.player);
    this.effects = this.effects.filter(fx => fx.type !== 'order');
    this.effect('stop', this.player);
  }

  private resumeOrder() {
    if (this.queuedMove) this.walkTo(this.player, this.queuedMove);
    else if (this.queuedTarget) {
      const target = this[this.queuedTarget];
      this.queuedTarget = null;
      if (target.alive && this.canSee(this.player, target)) this.pursue(this.player, target);
      else if (this.player.lastSeen) this.walkTo(this.player, this.player.lastSeen);
    }
  }

  press(key: Key) {
    if (this.over) return;
    const p = this.player;
    this.pressed[key] = 0.12;
    if (p.stone) return this.notify('Right-click ground to leave Stone.');
    if (p.cooldowns[key]) return;
    const target = key === 'f' ? this.enemyAt(this.aim, 116) : null;
    if (key === 'f' && !target) return this.notify('Aim F at your rival.');
    if (key === 'f' && target && p.cast?.kind !== 'blink' && distance(p, target) > this.v['dagger.range']) {
      return this.notify('Dagger out of range.');
    }
    this.phase = 'fight';
    this.notice = '';
    // Only retain a deliberate follow-up pressed during the last part of Blink.
    if ((key === 'e' || key === 'f') && p.cast?.kind === 'blink' && p.cast.remaining <= this.v['blink.buffer']) {
      this.nextCast = { key, aim: point(this.aim), target };
      return;
    }
    this.ability(p, key, this.aim, target);
  }

  private ability(a: Actor, key: Key, aim: Point, target: Actor | null = null) {
    const v = this.v;
    if (a.stone || a.cooldowns[key]) return;
    if (key === 'q') {
      a.guard = v['guard.time'];
      a.cooldowns.q = v['guard.cooldown'];
      if (a !== this.player) this.plans[0].sword = this.time + v[a.id + '.react'];
      this.effect('guard', a);
      return;
    }
    if (key === 'f' && (!target?.alive || !this.canSee(a, target) || distance(a, target) > v['dagger.range'])) return;
    this.interrupt(a);
    if (key === 'd') {
      a.stone = v['stone.time'];
      a.cooldowns.d = v['stone.cooldown'];
      this.effect('stone', a);
      return;
    }
    const kind = key === 'w' ? 'blink' : key === 'e' ? 'wave' : 'dagger';
    this.start(a, kind, aim, target);
  }

  private start(a: Actor, kind: Action, aim: Point, target: Actor | null) {
    const v = this.v;
    const duration = kind === 'melee' ? v['melee.point'] * 100 / v['melee.speed'] : v[kind + '.cast'];
    a.cast = { kind, duration, remaining: duration, aim: point(aim), target: target?.id ?? null };
    if (kind !== 'blink') this.effect(kind === 'melee' ? 'raise' : kind === 'wave' ? 'aim' : 'lock', a);
  }

  private blocker(a: Actor, p: Point) {
    return this.actors.find(b => b !== a && b.alive && distance(b, p) < bodyGap - 1e-6);
  }

  private landing(a: Actor, aim: Point): Point {
    const reach = this.v['blink.range'];
    const dir = direction(a, aim);
    let wanted = floorPoint(shift(a, dir, Math.min(reach, distance(a, aim))));
    if (distance(a, wanted) > reach + 1e-6) {
      // Snapping an aim inside the cliff to the far lip can overshoot Blink's range.
      let low = 0, high = reach;
      for (let i = 0; i < 16; i++) {
        const mid = (low + high) / 2;
        if (distance(a, floorPoint(shift(a, dir, mid))) > reach) high = mid;
        else low = mid;
      }
      wanted = floorPoint(shift(a, dir, low));
    }
    const obstacle = this.blocker(a, wanted);
    if (!obstacle) return wanted;
    // Search the near side first so blinking onto a rival leaves sword range.
    // A fraction of a screen pixel should not decide which side of the body.
    if (distance(wanted, obstacle) < 2) wanted = point(obstacle);
    const start = Math.atan2(a.y - obstacle.y, a.x - obstacle.x);
    let best = point(a);
    let bestDistance = this.blocker(a, best) ? Infinity : distance(wanted, best);
    for (let i = 0; i < 32; i++) {
      const angle = start + i * Math.PI / 16;
      const p = floorPoint(shift(obstacle, { x: Math.cos(angle), y: Math.sin(angle) }, bodyGap));
      if (distance(a, p) > reach || this.blocker(a, p)) continue;
      if (distance(wanted, p) < bestDistance - 1e-6) {
        best = p;
        bestDistance = distance(wanted, p);
      }
    }
    return best;
  }

  private waypoint(a: Actor, goal: Point) {
    const other = a === this.player ? this.opponents[0] : this.player;
    // A body can block the top of the stairs just before it becomes visible.
    // Steer around the point of contact without following movement in fog.
    const contact = this.contacts.get(a);
    const visible = this.canSee(a, other);
    if (contact && (visible || distance(a, contact) > bodyGap + radius)) this.contacts.delete(a);
    const body = visible ? other : this.contacts.get(a);
    const avoid = other.alive && body && distance(goal, body) >= bodyGap ? body : undefined;
    const clear = (p: Point) => clearPath(a, p) && (!avoid || !bodyBlocks(a, p, avoid));
    if (clear(goal)) {
      this.routes.delete(a);
      return goal;
    }
    let route = this.routes.get(a);
    if (!route || distance(route.goal, goal) > radius || distance(a, route.corner) < 1e-5
        || !clear(route.corner)) {
      route = { goal: point(goal), corner: nextCorner(a, goal, avoid) };
      this.routes.set(a, route);
    }
    return route.corner;
  }

  private walk(a: Actor, goal: Point, travel: number) {
    let next = shift(a, direction(a, goal), travel);
    const obstacle = this.blocker(a, next);
    if (obstacle) {
      if (!this.canSee(a, obstacle)) this.contacts.set(a, point(obstacle));
      // Slide around another body only on this side of the cliff.
      const normal = direction(obstacle, a);
      const tangent = { x: -normal.y, y: normal.x };
      const options = [shift(a, tangent, travel), shift(a, tangent, -travel)];
      next = options.filter(p => walkable(p) && clearPath(a, p) && !this.blocker(a, p))
        .sort((p, q) => distance(p, goal) - distance(q, goal))[0] ?? point(a);
    }
    a.walk += distance(a, next);
    Object.assign(a, next);
  }

  private release(a: Actor, cast: Cast) {
    const v = this.v;
    const { kind, aim } = cast;
    const target = cast.target && this[cast.target];
    a.cast = null;
    if (kind === 'melee') {
      // Allow for at most one simulation step of walking at contact.
      if (!target?.alive || !this.canSee(a, target) || !clearPath(a, target)
          || distance(a, target) > v['melee.reach'] + v['run.speed'] * step) return;
      a.recovery = 0.14;
      a.meleeCooldown = Math.max(0, v['melee.interval'] * 100 / v['melee.speed'] - cast.duration);
      this.effect('melee', a);
      this.strike(a, target, kind);
      return;
    }
    a.recovery = 0.14;
    if (kind === 'blink') {
      const from = point(a);
      const to = this.landing(a, aim);
      Object.assign(a, to);
      const other = a === this.player ? this.opponents[0] : this.player;
      if (distance(from, to) > 1e-6 && other.cast?.kind === 'melee') other.cast = null;
      a.cooldowns.w = v['blink.cooldown'];
      a.boost = v['boost.window'];
      this.effect('blink', a, from);
      if (a === this.player) this.observeLanding(from);
      this.projectiles = this.projectiles.filter(shot => {
        if (shot.kind !== 'dagger' || shot.target !== a.id) return true;
        this.effect('evade', a, undefined, shot);
        return false;
      });
      if (a === this.player && this.nextCast) {
        const next = this.nextCast;
        this.nextCast = null;
        if (next.key === 'e') this.start(a, 'wave', next.aim, null);
        else if (next.target?.alive && this.canSee(a, next.target) && distance(a, next.target) <= v['dagger.range']) {
          this.start(a, 'dagger', next.aim, next.target);
        } else this.notify('Dagger out of range.');
      }
      return;
    }
    if (kind === 'dagger' && !target?.alive) return;
    const boosted = kind === 'wave' && a.boost > 0;
    const prefix = boosted ? 'boost' : kind;
    a.cooldowns[kind === 'wave' ? 'e' : 'f'] = v[kind + '.cooldown'];
    if (boosted) a.boost = 0;
    this.projectiles.push({ ...point(a), owner: a.id, target: cast.target, kind, dir: direction(a, target ?? aim),
      spent: 0, age: 0, hit: [], range: v[prefix + '.range'], speed: v[prefix + '.speed'], boosted, reflected: false });
    this.effect(kind, a);
  }

  private strike(owner: Actor, victim: Actor, kind: ProjectileKind | 'melee') {
    if (victim.stone || victim.guard) {
      const block = this.effect('block', victim);
      if (kind === 'melee') block.meleeBlock = true;
      return;
    }
    victim.alive = false;
    this.interrupt(victim);
    this.effect('fall', victim, point(owner));
    owner.kills++;
    owner.cooldowns = clearTimers();
    this.effect('restore', owner);
    if (victim === this.player) {
      this.phase = 'lost';
      this.cause = (owner === this.hunter ? 'Hunter’s ' : 'Warden’s ') + (kind === 'melee' ? 'sword' : kind);
    } else if (!this.opponents.some(b => b.alive)) this.phase = 'won';
    if (this.over) {
      // Let the player finish an ordered escape, even after a lethal hit.
      const exit = owner === this.player ? this.queuedMove ?? owner.goal : null;
      this.projectiles = [];
      for (const a of this.actors) this.interrupt(a);
      if (exit) this.player.goal = exit;
    }
  }

  private fly(shot: Projectile): boolean {
    const { owner, kind } = shot;
    const travel = kind === 'dagger' ? shot.speed * step : Math.min(shot.speed * step, shot.range - shot.spent);
    shot.age += step;
    if (kind === 'dagger') {
      const target = this[shot.target!];
      if (!target.alive) return false;
      shot.dir = direction(shot, target);
      if (distance(shot, target) <= travel + radius) {
        if (target.guard > 0 && !target.stone && this[owner].alive) {
          this.effect('reflect', target);
          Object.assign(shot, point(target), { owner: target.id, target: owner, age: 0, spent: 0, reflected: true,
            dir: direction(target, this[owner]) });
          return true;
        }
        this.strike(this[owner], target, kind);
        return false;
      }
    } else {
      for (const victim of owner === 'player' ? this.opponents : [this.player]) {
        if (!victim.alive || shot.hit.includes(victim.id)) continue;
        if (waveContact(shot, victim, this.v['wave.radius']) <= travel) {
          this.strike(this[owner], victim, kind);
          shot.hit.push(victim.id);
        }
      }
    }
    Object.assign(shot, shift(shot, shot.dir, travel));
    shot.spent += travel;
    return kind === 'dagger' || shot.spent < shot.range;
  }

  // Turning consumes only the part of the tick needed to enter the facing cone.
  private turn(a: Actor, aim: Point): number {
    if (distance(a, aim) < 0.01) return step;
    const angle = Math.atan2(aim.y - a.y, aim.x - a.x);
    const delta = Math.atan2(Math.sin(angle - a.facing), Math.cos(angle - a.facing));
    const speed = this.v['run.turn'] / 0.03;
    const tolerance = this.v['run.tolerance'] * Math.PI / 180;
    a.facing += clamp(delta, -speed * step, speed * step);
    a.facing = Math.atan2(Math.sin(a.facing), Math.cos(a.facing));
    return Math.max(0, step - Math.max(0, Math.abs(delta) - tolerance) / speed);
  }

  // Remember a position, never a live reference into the fog. Released
  // projectiles and ground-aimed casts do not need a visible target.
  private observe(a: Actor, other: Actor) {
    if (this.canSee(a, other)) {
      // Searching in fog can take longer than the opening cooldown. Give
      // the rival its normal reaction time from the first actual sighting.
      if (!a.lastSeen && a !== this.player) {
        const plan = this.plans.find(plan => plan.bot === a)!;
        plan.sword = this.time + this.v[a.id + '.react'];
        plan.attack = Math.max(plan.attack, plan.sword);
      }
      a.lastSeen ??= point(other);
      a.lastSeen.x = other.x;
      a.lastSeen.y = other.y;
      return;
    }
    if (a === this.player) {
      if (this.queuedTarget) {
        this.queuedTarget = null;
        this.queuedMove = a.lastSeen && point(a.lastSeen);
      }
      if (this.nextCast?.target) this.nextCast = null;
    }
    if (a.target || a.cast?.kind === 'melee') {
      if (a.lastSeen) this.walkTo(a, a.lastSeen);
      else this.interrupt(a);
    } else if (a.cast?.target) {
      a.cast = null;
      if (a === this.player) this.resumeOrder();
    }
  }

  private updateActor(a: Actor) {
    if (!a.alive) return;
    for (const k of keys) a.cooldowns[k] = remaining(a.cooldowns[k]);
    a.guard = remaining(a.guard);
    a.boost = remaining(a.boost);
    a.meleeCooldown = remaining(a.meleeCooldown);
    a.recovery = remaining(a.recovery);
    if (a.stone) {
      a.stone = remaining(a.stone);
      if (!a.stone) this.unstone(a);
      return;
    }
    if (a.cast) {
      const cast = a.cast;
      if (cast.kind === 'melee') return;
      if (cast.target) {
        if (!this[cast.target].alive) return this.interrupt(a);
        cast.aim = point(this[cast.target]);
      }
      const dt = this.turn(a, cast.aim);
      if (dt <= 0) return;
      cast.remaining = remaining(cast.remaining, dt);
      if (cast.remaining <= 0) {
        this.release(a, cast);
        if (a === this.player && !a.cast && !this.over) this.resumeOrder();
      }
      return;
    }
    const target = a.target && this[a.target];
    if (target && !target.alive) return this.interrupt(a);
    const goal = target ?? a.goal;
    if (!goal) {
      if (a !== this.player && this.canSee(a, this.player) && this.player.stone) this.turn(a, this.player);
      return;
    }
    const waypoint = this.waypoint(a, goal);
    const dt = this.turn(a, waypoint);
    if (!dt) return;
    const d = distance(a, waypoint);
    if (target && waypoint === target && d <= this.v['melee.reach']) return;
    const delta = Math.min(d, this.v['run.speed'] * dt);
    this.walk(a, waypoint, delta);
    if (waypoint === a.goal && d <= delta) a.goal = null;
  }

  // Both fighters have moved before either can claim reach. Follow an open
  // line just far enough to keep an already committed cut in range.
  private updateSword(a: Actor, previous: Cast | null) {
    const cast = a.cast;
    if (!cast) {
      if (a.target) this.trySwing(a, this[a.target]);
      return;
    }
    if (cast.kind !== 'melee' || cast !== previous) return;
    const target = this[cast.target!];
    if (!target.alive || !this.canSee(a, target) || !clearPath(a, target)) {
      a.cast = null;
      return;
    }
    cast.aim = point(target);
    const dt = this.turn(a, target);
    if (!dt) return;
    const gap = distance(a, target) - this.v['melee.reach'];
    if (gap > 0) this.walk(a, target, Math.min(gap, this.v['run.speed'] * dt));
    cast.remaining = remaining(cast.remaining, dt);
    if (cast.remaining <= 0) this.release(a, cast);
  }

  // Inside this distance a boosted wave could arrive before the rival can react
  // to its release. They can gamble on guarding the landing itself instead.
  private observeLanding(from: Point) {
    for (const plan of this.plans) {
      const { bot } = plan;
      const delay = this.v[bot.id + '.react'];
      if (!bot.alive || bot.stone || !this.canSee(bot, this.player)) continue;
      const d = distance(bot, this.player);
      if (d <= this.v['melee.reach'] * 1.5) plan.sword = this.time + delay;
      if (d > this.v['boost.speed'] * delay + radius) continue;
      plan.think = this.time + delay;
      plan.sword = plan.think;
      // One reproducible roll per rival per landing, independent of the next order.
      const hunter = bot === this.hunter;
      const roll = Math.imul(this.seed + this.round * 79 + plan.arrivals++ * 17 + Number(hunter), 0x9e3779b1);
      plan.cover = ((roll ^ (roll >>> 16)) >>> 0) % 100 < (hunter ? 40 : 60);
      // Let the rival finish its step toward the old position before reacting.
      if (bot.target === this.player.id) {
        bot.target = null;
        bot.goal = point(from);
      }
    }
  }

  // Rivals only consider a shot once it has been in the world long enough to see.
  private incoming(a: Actor) {
    const v = this.v;
    return this.projectiles.find(shot => {
      if (shot.owner !== 'player' || shot.age < v[a.id + '.react'] || !this.canSee(a, shot)) return false;
      if (shot.kind === 'dagger') return shot.target === a.id && distance(a, shot) / shot.speed < 0.45;
      const d = waveContact(shot, a, v['wave.radius']);
      return !shot.hit.includes(a.id) && d <= shot.range - shot.spent && d / shot.speed < 0.4;
    });
  }

  // Check the last sighting, then climb the nearest stair. Sweep the
  // terrace in a fixed direction and revisit the centre after each lap.
  private search(plan: Fight['plans'][number]) {
    const { bot, side } = plan;
    const last = bot.lastSeen ?? centre;
    // With no sighting, cross the open court and check the south stairs.
    const first = bot.lastSeen ? Math.round(bearing(last) / sector) : court.stairs / 4;
    // Close each lap at the starting stair. With short sight, also search
    // the lower ring where a pass through the centre leaves blind spots.
    const lap = court.stairs + 1;
    const home = this.visionRadius < court.low + bodyGap ? 2 * lap : lap;
    const patrol = () => {
      if (plan.search < 0) return last;
      if (plan.search >= home) return centre;
      return polar(plan.search < lap ? court.landing : court.ring, (first + side * (plan.search % lap)) * sector);
    };
    if (distance(bot, patrol()) < bodyGap + 10) plan.search = (plan.search + 1) % (home + 1);
    const goal = patrol();
    if (!bot.goal || distance(bot.goal, goal) > 1) this.walkTo(bot, goal);
  }

  private decide(plan: Fight['plans'][number]) {
    const { bot, side } = plan, p = this.player, v = this.v;
    if (!bot.alive || this.time < plan.think || bot.cast) return;
    plan.think = this.time + 0.08;
    const visible = this.canSee(bot, p);
    if (visible) plan.search = -1;
    const sighting = visible ? p : bot.lastSeen ?? centre;
    const dir = direction(bot, sighting);
    const across = { x: -dir.y * side, y: dir.x * side };
    const d = distance(bot, sighting);
    const hunter = bot === this.hunter;
    if (plan.cover) {
      plan.cover = false;
      if (visible && !p.stone && d <= v['boost.speed'] * v[bot.id + '.react'] + radius) this.ability(bot, 'q', bot);
    }
    if (bot.stone) {
      if (this.time >= plan.exit) this.walkTo(bot, shift(bot, across, 160));
      return;
    }
    const incoming = !bot.guard && this.incoming(bot);
    if (incoming) {
      if (hunter && incoming.kind === 'dagger' && !bot.cooldowns.w && d > 450) {
        this.ability(bot, 'w', shift(bot, across, 535));
        plan.attack = this.time + 0.25;
        return;
      }
      if (!bot.cooldowns.q) this.ability(bot, 'q', bot);
      else if (!bot.cooldowns.d) {
        this.ability(bot, 'd', bot);
        plan.exit = this.time + v['bot.stone'];
        return;
      } else if (!bot.cooldowns.w) {
        this.ability(bot, 'w', shift(bot, across, 520));
        return;
      }
    }
    if (!visible) return this.search(plan);
    // When holding position against someone on the terrace, avoid stepping
    // down the stairs and immediately turning back to search for them.
    const holdLevel = (goal: Point) => radial(p) >= court.high - 1e-6 && radial(goal) < court.high + radius
      ? polar(court.high + radius, bearing(goal)) : floorPoint(goal);
    if (p.stone) {
      const inward = direction(p, centre);
      const lateral = { x: -inward.y, y: inward.x };
      const watch = holdLevel(shift(shift(p, inward, hunter ? 340 : 150), lateral, hunter ? -230 : 130));
      if (distance(bot, watch) > 2) this.walkTo(bot, watch);
      return;
    }
    if (d < v['melee.reach'] * 1.5) {
      this.pursue(bot, p);
      return;
    }
    const canAttack = this.time >= Math.max(plan.attack, v[bot.id + '.start']);
    if (canAttack && !p.guard) {
      const wave = !bot.cooldowns.e && d < (bot.boost ? v['boost.range'] : v['wave.range']);
      const dagger = !bot.cooldowns.f && d <= v['dagger.range'];
      if (wave || dagger) {
        if (dagger && (!wave || (hunter && !bot.boost))) this.ability(bot, 'f', p, p);
        else this.ability(bot, 'e', p);
        plan.attack = this.time + v['bot.pause'];
        return;
      }
      if (d > 950 && !bot.cooldowns.w) {
        this.ability(bot, 'w', shift(p, across, 185));
        plan.attack = this.time + 0.25;
        return;
      }
    }
    // Hunter closes while Warden holds a little distance to cover an exit.
    if (this.time < 0.36) return;
    if (hunter && d < 500) this.pursue(bot, p);
    else {
      const approach = shift(bot, dir, clamp(d - (hunter ? 340 : 610), -260, 480));
      this.walkTo(bot, holdLevel(shift(approach, across, 140)));
    }
  }

  tick() {
    for (const k of keys) this.pressed[k] = remaining(this.pressed[k]);
    this.noticeTime = remaining(this.noticeTime);
    if (!this.noticeTime) this.notice = '';
    for (const fx of this.effects) fx.age += step;
    if (this.effects[0]?.age >= 0.85) this.effects = this.effects.filter(fx => fx.age < 0.85);
    if (this.phase === 'won') return this.updateActor(this.player);
    if (this.phase !== 'fight') return;
    this.time += step;
    const rival = this.opponents[0];
    const playerCast = this.player.cast, rivalCast = rival.cast;
    for (const a of this.actors) {
      this.observe(a, a === this.player ? rival : this.player);
      this.updateActor(a);
      if (this.over) return;
    }
    this.observe(this.player, rival);
    this.observe(rival, this.player);
    // If both chases meet on this step, honour the earlier attack order.
    if (this.firstPursuer === rival) {
      this.updateSword(rival, rivalCast);
      if (!this.over) this.updateSword(this.player, playerCast);
    } else {
      this.updateSword(this.player, playerCast);
      if (!this.over) this.updateSword(rival, rivalCast);
    }
    if (this.over) return;
    this.projectiles = this.projectiles.filter(shot => !this.over && this.fly(shot));
    if (this.over) {
      this.projectiles = [];
      return;
    }
    for (const plan of this.plans) this.decide(plan);
  }
}
