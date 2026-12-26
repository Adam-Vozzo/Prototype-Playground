/**
 * What is round about that an animal may care for and that isn't another animal: light, warmth, water and what it does,
 * loose lint, and bells. Looked over three times a second and shared by all of them.
 */
import * as T from 'three';
import type { Entity, Events, Game, V3 } from '../game/types';
import type { Loom } from '../game/game';
import type { Zone } from '../game/solids';
import { root } from '../game/bus';
import { chemistry } from '../sim/elements';
import type { Creature } from './creature';
import { clamp, societyOf } from './society';

/** A light, or something warm. `at` moves with it. */
export interface Source {
  at: V3;
  /** 1 is a good lamp, or a fire you could sit at. */
  power: number;
  /** Metres to nothing. */
  radius: number;
  /** Who carries it, or what is burning. */
  who: Entity | null;
}
/** A bell as one animal hears it. */
export interface Ring {
  at: V3;
  /** 0..1 here. */
  loud: number;
  /** 0 low .. 1 high. */
  pitch: number;
  /** Who or what rang. The hero's own bell comes from the hero. */
  source: Entity | null;
}
/** Water boxes that touch, so that one can be swum to from the other. */
interface Pool {
  zone: Zone;
  next: { pool: Pool; at: V3 }[];
  far: number;
}
const SWIM_GAP = 0.3;
const p = new T.Vector3();
const box = new T.Box3();
const none = new T.Vector3();
const down = new T.Vector3(0, -1, 0);
const LOOSE = new Set(['earth', 'cloth']);
const stream = new T.Vector3();

export class Around {
  lights: Source[] = [];
  warm: Source[] = [];
  private pools: Pool[] = [];
  private game: Game;
  private stamp = -1;

  constructor(game: Game) {
    this.game = game;
    game.bus.on('bell', (b) => this.rang(b));
  }
  /** Called by every creature; does its work now and then. */
  tick() {
    const { game } = this;
    if (game.time >= this.stamp && game.time < this.stamp + 0.35) return;
    this.stamp = game.time;
    const { bodies } = societyOf(game),
      fires = [...chemistry(game).fires.values()].map((f) => f.e).filter((e) => !e.gone);
    this.lights = [];
    for (const l of (game as Loom).light.lamps) {
      const power = l.power * l.on;
      if (power < 0.15) continue;
      // A lamp made at run time belongs to whoever it is on.
      let who: Entity | null = null;
      if (l.live) for (const e of [...fires, ...bodies]) if (p.copy(e.pos).setY(e.pos.y + e.height * 0.5).distanceTo(l.at) < e.height * 0.5 + 0.9) who ??= e;
      this.lights.push({ at: l.at, power, radius: l.radius, who });
    }
    this.warm = fires.map((e) => ({ at: e.pos, power: 1, radius: e.kind === 'brazier' ? 7 : 5, who: e }));
    for (const e of bodies) {
      const heat = Math.max((e as Partial<Creature>).dead ? 0 : ((e as Partial<Creature>).nature?.warm ?? 0), e.matter?.heat ?? 0);
      if (heat > 0.1 && !fires.includes(e)) this.warm.push({ at: e.pos, power: heat, radius: 2.5 + 2.5 * heat, who: e });
    }
    if (game.player.flame) this.warm.push({ at: game.player.pos, power: 0.8, radius: 3.2, who: game.player });
    for (const z of game.solids.zones)
      if (z.id === 'warm' && z.on !== false) this.warm.push({ at: z.box.getCenter(new T.Vector3()).setY(z.box.min.y), power: 1, radius: 1 + z.box.getSize(p).length() * 0.5, who: null });
    this.link();
  }

  /** 0 dark .. 1 as bright as it gets. Lamps and fires only: daylight is nobody's lure. */
  lightAt(at: V3) {
    return most(this.lights, at);
  }
  warmthAt(at: V3) {
    return most(this.warm, at);
  }
  /** The light it would go to: the brightest seen from here that nothing stands in front of. */
  brightest(c: Creature, reach: number, fit?: (s: Source) => boolean) {
    return this.strongest(this.lights, c, reach, fit);
  }
  warmest(c: Creature, reach: number, fit?: (s: Source) => boolean) {
    return this.strongest(this.warm, c, reach, fit);
  }
  private strongest(list: Source[], c: Creature, reach: number, fit?: (s: Source) => boolean) {
    const ranked: { s: Source; score: number }[] = [];
    for (const s of list) {
      const d = s.at.distanceTo(c.pos);
      if (d > reach || s.who === c || (c.home && !c.home.containsPoint(s.at)) || (fit && !fit(s))) continue;
      ranked.push({ s, score: s.power * (1 - d / (reach * 1.2)) });
    }
    ranked.sort((a, b) => b.score - a.score);
    for (const { s } of ranked.slice(0, 4)) if (c.sees(s.at)) return s;
    return null;
  }

  /**
   * Loose lint deep enough to be under: all over the Drifts wherever it lies more than a hand deep on the boards, and elsewhere wherever a
   * 'trigger' zone called 'lint' says, up to a little over its top. Boards laid across it are boards.
   */
  lint(at: V3): boolean {
    const { solids } = this.game,
      under = solids.ray(p.copy(at).setY(at.y + 0.35), down, 1.3);
    if (!under || !LOOSE.has(under.surface)) return false;
    for (const z of solids.zones)
      if (z.kind === 'trigger' && z.id === 'lint' && z.on !== false && at.x > z.box.min.x && at.x < z.box.max.x && at.z > z.box.min.z && at.z < z.box.max.z && at.y > z.box.min.y - 0.1 && at.y < z.box.max.y + 1.4) return true;
    const site = under.surface === 'earth' ? (this.game as Loom).world?.home(at) : null;
    return !!site && site.placed.region.id === 'drifts' && under.point.y > site.p(0, 0, 0).y + 0.2;
  }

  /* ---------- water ---------- */

  pool(at: V3): Zone | null {
    return this.game.solids.zone('water', at);
  }
  /** How the water moves here, metres a second. */
  current(z: Zone | null): V3 {
    return z?.way ? stream.set(...z.way) : none;
  }
  private link() {
    const zones = this.game.solids.zones.filter((z) => z.kind === 'water' && z.on !== false);
    if (zones.length === this.pools.length && zones.every((z, i) => this.pools[i].zone === z)) return;
    this.pools = zones.map((zone) => ({ zone, next: [], far: 0 }));
    for (const a of this.pools)
      for (const b of this.pools) {
        if (a === b) continue;
        box.copy(a.zone.box).expandByScalar(SWIM_GAP).intersect(p2(b.zone.box));
        if (!box.isEmpty() && box.max.y - box.min.y > 0.5) a.next.push({ pool: b, at: box.getCenter(new T.Vector3()) });
      }
  }
  /**
   * The way from one place to another without leaving the water. `end` is as near to `to` as water goes; `next` is where to
   * head for now. Null when not in any.
   */
  way(from: V3, to: V3, radius: number, height: number): { next: V3; end: V3 } | null {
    const here = this.pools.filter((q) => q.zone.box.containsPoint(from));
    if (!here.length) return null;
    const seen = reach(here);
    let goal = here[0],
      best = Infinity;
    const end = new T.Vector3();
    for (const q of seen) {
      within(q.zone.box, to, radius, height, p);
      const d = p.distanceTo(to) - (here.includes(q) ? 0.3 : 0);
      if (d < best) {
        best = d;
        goal = q;
        end.copy(p);
      }
    }
    if (here.includes(goal)) return { next: end, end };
    for (const q of this.pools) q.far = Infinity;
    goal.far = 0;
    const list = [goal];
    for (const q of list) for (const { pool } of q.next) if (pool.far === Infinity) (pool.far = q.far + 1), list.push(pool);
    const at = here.reduce((a, b) => (b.far < a.far ? b : a)),
      door = at.next.find((n) => n.pool.far === at.far - 1);
    return door ? { next: door.at.clone(), end } : null;
  }
  /** Somewhere else in the same water. */
  drift(from: V3, far: number, radius: number, height: number, rand: () => number, fit?: (at: V3) => boolean): V3 | null {
    const here = this.pools.filter((q) => q.zone.box.containsPoint(from)),
      seen = here.length ? reach(here) : this.pools;
    if (!seen.length) return null;
    for (let k = 0; k < 10; k++) {
      const { box: b } = seen[(rand() * seen.length) | 0].zone;
      p.set(b.min.x + rand() * (b.max.x - b.min.x), b.min.y + rand() * (b.max.y - b.min.y), b.min.z + rand() * (b.max.z - b.min.z));
      const d = p.distanceTo(from);
      if (here.length && d > far) p.sub(from).multiplyScalar(far / d).add(from);
      const at = this.pool(p) && within(this.pool(p)!.box, p, radius, height, new T.Vector3());
      if (!at || (fit && !fit(at))) continue;
      // Not inside a pier.
      if (this.game.solids.fits(p.copy(at).setY(at.y + 0.1), radius, Math.max(height, radius * 2))) return at;
    }
    return null;
  }
  /** Nearest water worth getting back into. */
  shore(from: V3, reachOut: number, radius: number, height: number): V3 | null {
    let best: V3 | null = null;
    for (const q of this.pools) {
      if (q.zone.box.max.y - q.zone.box.min.y < height) continue;
      const at = within(q.zone.box, from, radius + 0.6, height, new T.Vector3());
      if (at.distanceTo(from) < (best ? best.distanceTo(from) : reachOut)) best = at;
    }
    return best;
  }

  /* ---------- bells ---------- */

  private rang(b: Events['bell']) {
    const reachOut = 22 - 6 * b.pitch;
    for (const c of societyOf(this.game).creatures) {
      if (c === b.source || c.dead) continue;
      const loud = 1 - c.pos.distanceTo(b.at) / (reachOut * c.nature.hearing || 1);
      if (loud > 0) c.chime({ at: b.at, loud: c.sees(b.at) ? loud : loud * 0.6, pitch: b.pitch, source: b.source });
    }
  }
}
const spare = new T.Box3();
const p2 = (b: T.Box3) => spare.copy(b).expandByScalar(SWIM_GAP);
function most(list: Source[], at: V3) {
  let v = 0;
  for (const s of list) {
    const d = s.at.distanceTo(at);
    if (d < s.radius) v = Math.max(v, s.power * (1 - d / s.radius));
  }
  return clamp(v);
}
function reach(from: Pool[]) {
  const seen = [...from];
  for (const q of seen) for (const { pool } of q.next) if (!seen.includes(pool)) seen.push(pool);
  return seen;
}
/** Nearest point in a box that a body fits at, feet to crown. Shallow water pins it to the bottom. */
function within(b: T.Box3, to: V3, radius: number, height: number, out: V3) {
  const fit = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : clamp(v, lo, hi));
  return out.set(
    fit(to.x, b.min.x + radius, b.max.x - radius),
    lowest(to.y, b.min.y + 0.05, b.max.y - height),
    fit(to.z, b.min.z + radius, b.max.z - radius),
  );
}
const lowest = (v: number, lo: number, hi: number) => (lo > hi ? lo : clamp(v, lo, hi));

const all = new WeakMap<Game, Around>();
export function aroundOf(game: Game): Around {
  game = root(game);
  let a = all.get(game);
  if (!a) all.set(game, (a = new Around(game)));
  return a;
}
