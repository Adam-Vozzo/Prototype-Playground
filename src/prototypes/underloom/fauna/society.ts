/**
 * What the animals of one area share: the map, who is about, who is attacking whom, what has been heard, what is on
 * fire. One per game; it starts afresh when the area changes.
 */
import * as T from 'three';
import type { Entity, Events, Game, Species, V3 } from '../game/types';
import type { Loom } from '../game/game';
import type { Chunk, Solids } from '../game/solids';
import { root } from '../game/bus';
import { random } from '../look/paint';
import { chemistry, nearestFire, veiled } from '../sim/elements';
import type { Creature } from './creature';
import { Nav, type Avoid } from './nav';
import { witness } from './relations';
import { Overlay } from './overlay';

/** No more than this many may be in the middle of attacking one target. */
const CROWD = 2;

export interface Tally {
  kills: Record<string, number>;
  meals: number;
  births: number;
  sleeps: number;
  falls: number;
  drags: number;
  /** Seconds spent getting nowhere, all animals together, and how often one had to be helped along. */
  stuck: number;
  nudges: number;
  /** Real milliseconds spent in animals. */
  ms: number;
  steps: number;
}
const fresh = (): Tally => ({ kills: {}, meals: 0, births: 0, sleeps: 0, falls: 0, drags: 0, stuck: 0, nudges: 0, ms: 0, steps: 0 });

export class Society {
  game: Game;
  /** One map per home range, and one for the whole area for those without. */
  private navs = new Map<T.Box3 | null, Nav>();
  creatures: Creature[] = [];
  /** Everything worth noticing: creatures, the hero, people. Refreshed a few times a second. */
  bodies: Entity[] = [];
  /** Things that hang by a thread, and things worth stealing. */
  hanging: Entity[] = [];
  /** Things that hung until somebody cut them. */
  fallen = new WeakSet<Entity>();
  shiny: Entity[] = [];
  /** Species and id -> what that species as a whole thinks of that individual. */
  fame = new Map<string, number>();
  /** Bright or burning places, for animals that mind. */
  glare: Avoid[] = [];
  rand = random(1);
  tally = fresh();
  /** One line per event worth telling, newest last. */
  diary: { t: number; text: string }[] = [];
  private grip = new Map<number, Map<number, number>>();
  private noises: Events['noise'][] = [];
  private last = -1;
  private soon = 0;
  private overlay = new Overlay();
  /** Those in rooms nobody can see into. */
  resting = new Set<Creature>();
  /** Rooms of the world: each has ground of its own. By the room's box, which is also its animals' home. */
  grounds = new Map<T.Box3, { chunk: Chunk; solids: Solids }>();

  constructor(game: Game) {
    this.game = game;
    game.bus.on('noise', (n) => {
      if (this.creatures.length && this.noises.length < 24) this.noises.push({ ...n, at: n.at.clone() });
    });
    game.bus.on('hit', ({ target, hit, result }) => {
      if (hit.from && (result === 'hurt' || result === 'dead')) this.saw(target, hit.from, result === 'dead' ? 1 : 0.35);
    });
  }
  /** Those who saw it done remember who did it. */
  private saw(victim: Entity, by: Entity, weight: number) {
    for (const c of this.creatures) {
      if (c.dead || c.tucked || c.pos.distanceToSquared(victim.pos) > 18 * 18) continue;
      if (c.senses.ghosts.get(by.id)?.visible || c.pos.distanceTo(victim.pos) < 11) witness(c, victim, by, weight);
    }
  }
  join(c: Creature) {
    // In the world this is one long story; elsewhere it starts afresh with the first of them.
    if (!this.creatures.length && !this.grounds.size) {
      this.tally = fresh();
      this.diary = [];
      this.fame.clear();
      this.grip.clear();
      this.noises = [];
      this.rand = random(this.game.save.area === 'selvage' ? 41 : 97);
      this.navs.clear();
    }
    this.creatures.push(c);
  }
  bench(c: Creature) {
    this.creatures = this.creatures.filter((o) => o !== c);
    this.resting.add(c);
    c.offstage();
  }
  unbench(c: Creature) {
    if (this.resting.delete(c) && !c.gone) this.creatures.push(c);
  }
  leave(c: Creature) {
    this.resting.delete(c);
    this.creatures = this.creatures.filter((o) => o !== c);
    for (const m of this.grip.values()) m.delete(c.id);
    if (!this.creatures.length) this.overlay.clear();
  }
  note(text: string) {
    this.diary.push({ t: this.game.time, text });
    if (this.diary.length > 400) this.diary.shift();
  }
  alive(species: Species) {
    let n = 0;
    for (const c of this.creatures) if (c.species === species && !c.dead) n++;
    return n;
  }

  /** Made on first use, when the area is finished. One for each home range, and one of all the ground there is. */
  navFor(home: T.Box3 | null): Nav | null {
    const own = home && this.groundOf(home);
    if (own) {
      let nav = this.navs.get(home);
      if (!nav) this.navs.set(home, (nav = new Nav(own.solids, reach(home), own.chunk)));
      return nav;
    }
    const { solids, area } = this.game,
      { geometry } = solids;
    if (!geometry) return null;
    // An area's bounds say where animals like to be, not where the floor ends: people call them up elsewhere.
    const key = home === area.bounds ? null : home;
    let nav = this.navs.get(key);
    if (!nav || nav.chunk?.geometry !== geometry) {
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      const box = key ? key.clone().expandByScalar(3) : area.bounds.clone().union(geometry.boundingBox!);
      this.navs.set(key, (nav = new Nav(solids, box)));
    }
    return nav;
  }
  private groundOf(home: T.Box3) {
    if (!this.grounds.size) return null;
    const exact = this.grounds.get(home);
    if (exact) return exact;
    home.getCenter(mid);
    for (const [box, g] of this.grounds) if (box.containsPoint(mid)) return g;
    return null;
  }
  /** Draw a room's map a little at a time, before anybody needs it. */
  *survey(home: T.Box3): Generator<void, void> {
    const own = this.groundOf(home);
    if (!own || this.navs.has(home)) return;
    const nav = new Nav(own.solids, reach(home), own.chunk, false);
    yield* nav.build();
    this.navs.set(home, nav);
  }
  /** The room is gone, and its ground with it. */
  forget(home: T.Box3) {
    const own = this.grounds.get(home);
    this.grounds.delete(home);
    for (const [box, nav] of this.navs) if (own && nav.chunk === own.chunk) this.navs.delete(box);
  }
  /** Called by every creature; does its work once per step. */
  tick(dt: number) {
    const { game } = this;
    if (game.time === this.last) return;
    this.last = game.time;
    // All of them together: exploring ahead may wait, the next picture may not.
    const until = performance.now() + 3;
    for (const n of this.navs.values()) if (!this.grounds.size || game.solids.chunks.includes(n.chunk!)) n.tick(until);
    if ((this.soon -= dt) <= 0) {
      this.soon = 0.35;
      this.bodies = game.things.all.filter((e) => !e.gone && (e.tags.has('creature') || e.tags.has('player') || e.tags.has('npc')));
      this.hanging = game.things.all.filter((e) => !e.gone && !!e.cut && !this.fallen.has(e));
      this.shiny = game.things.all.filter((e) => !e.gone && (e.tags.has('pickup') || (e.tags.has('pin') && !!e.carry)));
      this.lights();
    }
    const heard = this.noises.splice(0);
    for (const n of heard)
      for (const c of this.creatures) {
        if (c.dead || n.source === c) continue;
        const loud = c.senses.hear(n);
        if (loud > 0) c.hears(n, loud);
      }
    this.shove();
    let hunted = 0;
    for (const c of this.creatures) if (c.target === game.player && !c.dead) hunted = Math.max(hunted, c.menace);
    game.sound.tension(hunted);
    this.overlay.update(game, this);
  }

  private lights() {
    this.glare = [];
    for (const f of chemistry(this.game).fires.values())
      if (!f.e.gone) this.glare.push({ at: f.e.pos, radius: f.e.kind === 'brazier' ? 6.5 : 4 + Math.min(2, f.e.radius * 2), weight: 40 });
    for (const e of this.game.things.all)
      if (e.matter && e.matter.charge > 0.3 && !e.gone) this.glare.push({ at: e.pos, radius: 4, weight: 40 });
    for (const l of (this.game as Loom).light.lamps)
      if (l.on && l.power >= 0.8) this.glare.push({ at: l.at, radius: l.radius * 0.35, weight: 7 });
  }
  /** 0..1 how badly a light-hater would mind standing here. Lamps count for less than fire. */
  glareAt(p: V3): number {
    let v = 0;
    for (const g of this.glare) {
      const d = p.distanceTo(g.at);
      if (d < g.radius) v = Math.max(v, (g.weight > 20 ? 1 : 0.45) * Math.min(1, (1 - d / g.radius) * 2.2));
    }
    return v;
  }
  fire(at: V3, r: number) {
    return nearestFire(this.game, at, r);
  }
  veiled(a: V3, b: V3) {
    return veiled(this.game, a, b);
  }

  /** Ask before attacking: true if there is room round the target. The place is kept for a second at a time. */
  mayAttack(who: Creature, target: Entity): boolean {
    let m = this.grip.get(target.id);
    if (!m) this.grip.set(target.id, (m = new Map()));
    const now = this.game.time;
    for (const [id, until] of m) if (until < now) m.delete(id);
    if (!m.has(who.id) && m.size >= CROWD) return false;
    m.set(who.id, now + 1.2);
    return true;
  }

  /** Bodies don't share a place. Also keeps them off the hero's toes. */
  private shove() {
    const list = this.creatures,
      p = this.game.player;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (c.immovable) continue;
      for (let j = i + 1; j < list.length; j++) {
        const o = list[j];
        if (o.immovable || Math.abs(c.pos.y - o.pos.y) > Math.max(c.height, o.height)) continue;
        push(c, o, c.nature.body.radius + o.nature.body.radius);
      }
      if (p && p.seizedBy !== c && p.carrying !== c && c.pos.y - p.pos.y < Math.max(c.height, 1.2) && p.pos.y - c.pos.y < Math.max(0.5, c.height * 0.8) && c.species !== 'heddle') {
        const dx = c.pos.x - p.pos.x,
          dz = c.pos.z - p.pos.z,
          d = Math.hypot(dx, dz),
          want = c.nature.body.radius + p.radius;
        if (d < want && d > 0.01) c.nudge((dx / d) * (want - d), (dz / d) * (want - d));
      }
    }
  }
}
const mid = new T.Vector3();
/** A little past the edge, so that thresholds are on the map as well. */
const reach = (home: T.Box3) => home.clone().expandByScalar(1);
function push(a: Creature, b: Creature, want: number) {
  const dx = b.pos.x - a.pos.x,
    dz = b.pos.z - a.pos.z,
    d2 = dx * dx + dz * dz;
  if (d2 >= want * want || d2 < 1e-6) return;
  const d = Math.sqrt(d2),
    total = a.mass + b.mass,
    k = (want - d) / d;
  a.nudge(-dx * k * (b.mass / total), -dz * k * (b.mass / total));
  b.nudge(dx * k * (a.mass / total), dz * k * (a.mass / total));
}

const societies = new WeakMap<Game, Society>();
export function societyOf(game: Game): Society {
  game = root(game);
  let s = societies.get(game);
  if (!s) societies.set(game, (s = new Society(game)));
  return s;
}
export const flat = (a: V3, b: V3) => Math.hypot(a.x - b.x, a.z - b.z);
export const turnTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
export const yawTo = (from: V3, to: V3) => Math.atan2(to.x - from.x, to.z - from.z);
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const forward = (yaw: number, out: V3) => out.set(Math.sin(yaw), 0, Math.cos(yaw));
export const inside = (box: T.Box3, p: V3, slack = 1) =>
  p.x > box.min.x - slack && p.x < box.max.x + slack && p.z > box.min.z - slack && p.z < box.max.z + slack;
