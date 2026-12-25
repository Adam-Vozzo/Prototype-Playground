/**
 * How an animal makes up its mind. Five times a second every behaviour says how much it is wanted (0..1); the best one
 * runs, with a little loyalty to whatever is already going on. Needs rise and fall underneath.
 *
 * The behaviours most species share live here. Each species file adds its own.
 */
import type { Entity, V3 } from '../game/types';
import { burning, nearestWater } from '../sim/elements';
import type { Source } from './around';
import type { Creature } from './creature';
import { fade, regard, type Bond } from './relations';
import type { Ghost } from './senses';
import { clamp, flat, inside } from './society';

export interface Behaviour {
  name: string;
  want(): number;
  enter?(): void;
  run(dt: number): void;
  leave?(): void;
  /** May break in while something else is committed. */
  urgent?: boolean;
}
/** A ghost with this animal's feelings about it attached. */
export interface Known {
  ghost: Ghost;
  who: Entity;
  bond: Bond;
  force: number;
  d: number;
}

export function think(c: Creature, dt: number) {
  const { nature, needs } = c;
  if (nature.appetite) needs.hunger = Math.min(1, needs.hunger + (dt / nature.appetite) * (c.asleep ? 0.4 : 1));
  if (nature.stamina) needs.tired = clamp(needs.tired + dt / (c.asleep ? -nature.stamina * 0.12 : nature.stamina));
  needs.fear = Math.max(0, needs.fear - dt * (0.1 + 0.12 * c.self.temper.bold));
  needs.wonder = Math.max(0, needs.wonder - dt * 0.06);
  fade(c, dt);
  c.known.length = 0;
  for (const ghost of c.senses.ghosts.values()) {
    if (!ghost.certainty || (ghost.who.hp ?? 1) <= 0) continue;
    const { bond, force } = regard(c, ghost.who);
    // What is out of the cage may frighten it. Nothing else out there is any use to it.
    if (c.caged && bond !== 'fears' && !c.home!.containsPoint(ghost.pos)) continue;
    if (bond !== 'ignores') c.known.push({ ghost, who: ghost.who, bond, force, d: ghost.pos.distanceTo(c.pos) });
  }
  c.hp = Math.min(c.hpMax, c.hp + dt * c.hpMax * (c.asleep ? 0.02 : 0.003));
  if (c.daze > 0) return;
  let best: Behaviour | null = null,
    score = 0;
  for (const b of c.behaviours) {
    const s = b.want() + (b === c.current ? 0.07 : 0);
    if (s > score && (c.busy <= 0 || b === c.current || b.urgent)) {
      score = s;
      best = b;
    }
  }
  if (best === c.current) return;
  c.current?.leave?.();
  c.target = null;
  c.menace = 0;
  c.busy = 0;
  c.halt();
  c.current = best;
  c.doing = best?.name ?? 'at a loss';
  best?.enter?.();
  c.game.bus.emit('mood', { who: c, mood: c.doing });
}

/** The ghost with the strongest claim on it for one kind of feeling. Near things matter more. */
export function foremost(c: Creature, bond: Bond, reach: number, fit?: (k: Known) => boolean): (Known & { score: number }) | null {
  let best: Known | null = null,
    score = 0;
  for (const k of c.known) {
    if (k.bond !== bond || k.d > reach || (fit && !fit(k))) continue;
    const s = k.force * Math.min(1, k.ghost.certainty + 0.15) * (1 - (0.75 * k.d) / reach);
    if (s > score) {
      score = s;
      best = k;
    }
  }
  return best && Object.assign(best, { score });
}
/** How alarming the most alarming thing is, 0..1. A strong fear carries further, and fast things look worse. */
export function dread(c: Creature): { of: Known; level: number } | null {
  let best: Known | null = null,
    level = 0;
  const { fright } = c;
  for (const k of c.known) {
    // Just seen it do something unforgivable: never mind how we usually get on.
    if (fright && k.who === fright.who && c.game.time < fright.until && k.d < 20 && level < 0.8) {
      level = 0.8;
      best = k;
    }
    if (k.bond !== 'fears') continue;
    const reach = 3.5 + 10 * k.force * (0.75 + 0.5 * c.self.temper.nervous),
      rush = Math.min(1, k.ghost.vel.length() / 5);
    const s = Math.min(1, k.force * Math.min(1, k.ghost.certainty + 0.2) * clamp(1.35 - k.d / reach) * (0.62 + 0.5 * rush));
    if (s > level) {
      level = s;
      best = k;
    }
  }
  return best && { of: best, level };
}

/** Is it at home, near enough to go in? */
export const home = (c: Creature) => !!c.den && flat(c.den, c.pos) < 0.9 && Math.abs(c.den.y - c.pos.y) < 1.2;

/** On fire: water if there is any, else run in circles, which is what fire makes everything do. */
export function panic(c: Creature): Behaviour {
  let to: V3 | null = null,
    again = 0;
  return {
    name: 'on fire',
    urgent: true,
    want: () => (burning(c) ? 1 : 0),
    enter() {
      to = nearestWater(c.game, c.pos, 40);
      again = 1.5;
    },
    run(dt) {
      if ((again -= dt) <= 0 || !to) {
        again = 1.2;
        to = nearestWater(c.game, c.pos, 40) ?? c.stroll(c.pos, 7) ?? to;
      }
      if (to) c.go(to, c.nature.pace.run * 1.1, 0.4, 'flee');
      c.needs.fear = 1;
      c.look = null;
    },
  };
}

/** Is it time to get under something, and how badly? */
export function shelter(c: Creature, opts: { speed: number; tuck?: boolean; resting: string }): Behaviour {
  let place: V3 | null = null,
    settled = false;
  const { game } = c;
  const choose = () => {
    let best: V3 | null = c.den,
      score = c.den ? c.den.distanceTo(c.pos) * 0.8 : Infinity;
    for (const z of game.solids.zones) {
      if (z.kind !== 'shelter' || z.on === false) continue;
      const p = z.box.getCenter(c.pos.clone()).setY(z.box.min.y + 0.05);
      const d = p.distanceTo(c.pos);
      // Someone else's hole is a poor choice, but better than none.
      if (d + 6 < score) {
        score = d + 6;
        best = p;
      }
    }
    return best;
  };
  return {
    name: 'getting under cover',
    want() {
      const { phase, left } = game.cycle;
      if (phase === 'calm' || game.area.sheltered) return 0;
      const safe = game.cycle.covered(c.pos);
      if (phase === 'hush') return safe && settled ? 0.5 * clamp(left / 6) : 0;
      if (phase === 'beat') return 0.96;
      const d = c.den ? c.den.distanceTo(c.pos) : 20,
        margin = (d / opts.speed) * 1.5 + 6 + 10 * c.self.temper.nervous;
      return left > margin ? 0.2 : 0.94;
    },
    enter() {
      place = choose();
      settled = false;
    },
    run() {
      if (!place) {
        place = c.nav?.any(c.body, c.rand, c.home, (p) => game.cycle.covered(p), c.pos) ?? null;
        if (!place) return void c.play('alert');
      }
      if (settled) {
        c.doing = 'waiting out the Beat';
        c.tucked = !!opts.tuck;
        return void c.play(opts.resting);
      }
      const went = c.go(place, opts.speed, 0.45, 'run');
      if (went === 'there' || (game.cycle.covered(c.pos) && flat(place, c.pos) < 1)) settled = true;
      else if (went === 'lost') place = c.nav?.any(c.body, c.rand, c.home, (p) => game.cycle.covered(p), c.pos) ?? place;
    },
    leave() {
      c.tucked = false;
    },
  };
}

/** Go home and sleep. */
export function sleep(c: Creature, opts: { speed: number; tuck?: boolean; act?: string; at?: () => V3 | null }): Behaviour {
  let down = false;
  const bed = () => opts.at?.() ?? c.den;
  return {
    name: 'going to sleep',
    want() {
      if (down) return c.needs.tired > 0.05 && c.asleep ? 0.55 : 0;
      return c.needs.tired > 0.7 ? 0.25 + 0.4 * c.needs.tired * (1 - c.needs.hunger * 0.7) : 0;
    },
    enter() {
      down = false;
    },
    run() {
      const b = bed();
      if (!down) {
        const went = b ? c.go(b, opts.speed, 0.5) : 'there';
        if (went === 'there' || (went === 'lost' && c.stuck <= 0)) {
          down = c.asleep = true;
          c.society.tally.sleeps++;
          c.doing = 'asleep';
          c.say('sleep');
        }
        return;
      }
      c.tucked = !!opts.tuck && home(c);
      c.play(opts.act ?? 'sleep');
    },
    leave() {
      down = false;
      c.asleep = false;
      c.tucked = false;
    },
  };
}

/** Go and see what that was. */
export function investigate(c: Creature, opts: { speed: number; interest: (kind: string) => number; act?: string; fit?: (at: V3) => boolean }): Behaviour {
  let at: V3 | null = null,
    looking = 0,
    of = 0;
  const pull = () => {
    const h = c.senses.heard;
    if (!h || h.when === of || (opts.fit && !opts.fit(h.at))) return 0;
    const age = c.game.time - h.when;
    return h.loud * opts.interest(h.kind) * clamp(1 - age / 9);
  };
  return {
    name: 'looking into a noise',
    want() {
      if (at) return 0.38;
      const p = pull();
      return p > 0.08 ? 0.24 + 0.35 * p : 0;
    },
    enter() {
      const h = c.senses.heard;
      at = h ? h.at.clone() : null;
      of = h?.when ?? 0;
      looking = 0;
    },
    run(dt) {
      const h = c.senses.heard;
      if (h && h.when !== of && pull() > 0.2) {
        at = h.at.clone();
        of = h.when;
        looking = 0;
      }
      if (!at) return;
      c.look = at;
      if (!looking) {
        // Stop short: the thing that made the noise may still be there.
        const went = c.go(at, opts.speed, 2.2);
        if (went !== 'going' || c.stuck > 1.5) looking = 0.01;
        return;
      }
      looking += dt;
      c.play(opts.act ?? 'alert');
      if (looking > 2.6) at = null;
    },
    leave() {
      at = null;
    },
  };
}

/** Nothing better to do. Haunts first, then anywhere. */
export function wander(c: Creature, opts: { speed: number; far: number; pause: [number, number]; idle?: () => void; high?: boolean }): Behaviour {
  let to: V3 | null = null,
    rest = 0,
    last = -1,
    tries = 0,
    glance = 0;
  const spot = c.pos.clone();
  const pick = () => {
    const { nav } = c;
    if (c.caged) {
      const p = nav?.stroll(c.caged, 2.5, c.body, c.rand) ?? null;
      return p && p.distanceTo(c.caged) < 5 ? p : c.caged;
    }
    if (c.haunts.length && c.rand() < 0.6) {
      let k = (c.rand() * c.haunts.length) | 0;
      if (k === last) k = (k + 1) % c.haunts.length;
      last = k;
      return c.haunts[k];
    }
    if (c.home && !inside(c.home, c.pos)) return c.den ?? nav?.any(c.body, c.rand, c.home) ?? null;
    if (opts.high && c.rand() < 0.4) return nav?.any(c.body, c.rand, c.home, (p) => p.y > c.pos.y + 2) ?? null;
    return c.stroll(c.pos, opts.far * (0.4 + c.rand()));
  };
  return {
    name: 'wandering',
    want: () => 0.12,
    enter() {
      to = null;
      rest = c.rand() * opts.pause[0];
    },
    run(dt) {
      if (to) {
        const went = c.go(to, opts.speed, 0.7);
        if (went === 'going' && c.stuck < 3) return;
        if (went === 'lost') tries++;
        else tries = 0;
        to = null;
        c.halt();
        rest = tries > 2 ? 3 : opts.pause[0] + c.rand() * (opts.pause[1] - opts.pause[0]);
        return;
      }
      if ((rest -= dt) > 0) {
        // Standing about is mostly looking about.
        if ((glance -= dt) < 0) {
          glance = 0.8 + c.rand() * 1.4;
          const a = c.yaw + (c.rand() - 0.5) * 4;
          spot.set(c.pos.x + Math.sin(a) * 6, c.pos.y + c.height * 0.6, c.pos.z + Math.cos(a) * 6);
        }
        c.watch(spot, 0.35);
        return opts.idle?.();
      }
      to = pick();
      if (!to) rest = 1;
    },
  };
}

/**
 * Drawn to light, or to warmth: goes to the best of it in reach and stays about. Fliers circle, walkers settle down.
 * `pull` is how much it wants to, 0..1, with a good lamp in front of its nose.
 */
export function drawn(c: Creature, opts: { to: 'light' | 'warmth'; pull: number; reach: number; speed: number; near?: number; act?: string; fit?: (s: Source) => boolean }): Behaviour {
  let to: Source | null = null,
    turn = c.rand() * 6.3;
  const near = opts.near ?? 1.6,
    way = c.rand() < 0.5 ? -1 : 1,
    at = c.pos.clone();
  const pick = () => (opts.to === 'light' ? c.around.brightest(c, opts.reach, opts.fit) : c.around.warmest(c, opts.reach, opts.fit));
  return {
    name: opts.to === 'light' ? 'drawn to a light' : 'getting warm',
    want() {
      to = pick();
      return to ? opts.pull * Math.min(1, 0.45 + 0.55 * to.power) : 0;
    },
    run(dt) {
      if (!to) return;
      const d = flat(to.at, c.pos);
      if (c.flies || c.swimming) {
        turn += (dt * way * opts.speed * 0.5) / near;
        at.set(to.at.x + Math.sin(turn) * near, to.at.y + Math.sin(turn * 0.7 + c.id) * near * 0.4, to.at.z + Math.cos(turn) * near);
        c.go(at, d > near * 3 ? opts.speed : opts.speed * 0.6, 0.2);
        c.look = to.at;
        return;
      }
      if (d > near + 0.4 && c.go(to.at, opts.speed, near) === 'going') return;
      c.watch(to.at, 0.5);
      c.play(opts.act ?? 'idle');
    },
  };
}
/** Can't abide light, or heat: gets out of it, away from its source. `mind` is how much of it (0..1) it will put up with. */
export function shuns(c: Creature, opts: { from: 'light' | 'warmth'; mind: number; speed: number }): Behaviour {
  let to: V3 | null = null,
    again = 0;
  const level = (p: V3) => (opts.from === 'light' ? c.around.lightAt(p) : c.around.warmthAt(p));
  return {
    name: opts.from === 'light' ? 'getting out of the light' : 'getting away from the heat',
    want: () => clamp((level(c.pos) - opts.mind) * 3, 0, 0.8),
    enter() {
      to = null;
      again = 0;
    },
    run(dt) {
      if ((again -= dt) <= 0 || !to) {
        again = 1;
        let best = Infinity;
        for (let k = 0; k < 6; k++) {
          const p = c.stroll(c.pos, 9);
          if (p && level(p) < best) {
            best = level(p);
            to = p;
          }
        }
      }
      if (to && c.go(to, opts.speed, 0.5, 'flee') !== 'going') again = 0;
    },
  };
}
/** Out of water and not built for it: back in, by the shortest way. After `gasp` seconds it starts to tell. */
export function beached(c: Creature, opts: { gasp: number }): Behaviour {
  let dry = 0,
    to: V3 | null = null;
  return {
    name: 'out of the water',
    urgent: true,
    want() {
      if (c.mode !== 'walk') dry = 0;
      else dry += 0.2;
      return dry > 0.3 ? 0.97 : 0;
    },
    enter() {
      to = c.around.shore(c.pos, 30, c.body.radius, c.nature.swims?.deep ?? 0.5);
    },
    run(dt) {
      c.needs.fear = 1;
      if (to) c.go(to, c.nature.pace.run, 0.2, 'flop');
      c.play('flop');
      if (dry > opts.gasp && (c.hp -= dt * c.hpMax * 0.06) <= 0) c.hit({ kind: 'fall', damage: 99, from: null, at: c.pos.clone(), dir: c.up.clone(), knock: 0 }, c.game);
    },
  };
}
