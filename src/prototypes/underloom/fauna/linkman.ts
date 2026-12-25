/**
 * Linkman: carries a lamp for you, civilly, at your walking speed, to where the others are.
 *
 * There is one rule to it. It stands on the way from you to its larder (its den), five paces ahead of you. Walk, and it walks; stop, and it stops and
 * waits; turn round, and it is behind you at the same five paces. It only stops being civil when you are where it wants you, or close enough to touch.
 * Any other light on it, and it is a clothes-horse: it folds, and stays folded until it has been dark for a while.
 */
import * as T from 'three';
import type { Entity, V3 } from '../game/types';
import { panic, shelter, sleep, wander, type Behaviour, type Known } from './brain';
import { Creature, type Nature } from './creature';
import { Lantern } from './lantern';
import type { Path } from './nav';
import type { LinkmanRig } from './rigs/linkman';
import { clamp, flat, forward, yawTo } from './society';

/** How far ahead it keeps, how near its larder you have to be, and how much of somebody else's light it can stand. */
const AHEAD = 4.8,
  THERE = 3,
  BEARS = 0.3;
const LAMP = { color: 0xffc58a, radius: 8, power: 1.35, halo: 1.6 };
const way = new T.Vector3(),
  spot = new T.Vector3();

/** What it knows that its behaviours share. */
interface Mind {
  light: Lantern;
  /** Until when it has forgotten its manners, and who made it. */
  rude: number;
  /** Until when it is folded up at the least. */
  folded: number;
  /** Until when it keeps its lamp out and its distance. */
  gone: number;
  /** How much of somebody else's light is on it. */
  other: number;
}
const people = (e: Entity) => !(e instanceof Creature);
const larder = (c: Creature) => c.den ?? c.trailhead;
/** The nearest of those it would like to have to stay. People first. */
function guest(c: Creature, reach = 26): Known | null {
  let best: Known | null = null,
    score = 0;
  for (const k of c.known) {
    if (k.bond !== 'eats' || k.d > reach || k.who.carriedBy || (k.who instanceof Creature && k.who.tucked)) continue;
    if (c.home && !c.home.containsPoint(k.ghost.pos)) continue;
    const s = k.force * Math.min(1, k.ghost.certainty + 0.2) * (1 - (0.7 * k.d) / reach) * (people(k.who) ? 1.5 : 1);
    if (s > score) {
      score = s;
      best = k;
    }
  }
  return best;
}

/** By any light but its own there is nothing to it. */
function undone(c: Creature, mind: Mind): Behaviour {
  /** Seconds into getting up; -1 when it is up. */
  let up = -1;
  const { light } = mind;
  return {
    name: 'nothing but washing',
    urgent: true,
    want() {
      const { game } = c,
        lit = (mind.other = game.time - c.born < 0.6 ? 0 : light.others()) > BEARS,
        out = light.smothered < 0.3 || c.matter.wet > 0.6;
      if (lit) mind.folded = Math.max(mind.folded, game.time + 2.6);
      if (out) mind.folded = Math.max(mind.folded, game.time + 1.2);
      return up >= 0 || game.time < mind.folded ? 1 : 0;
    },
    enter() {
      up = 0;
      c.busy = 1e3;
      c.release(1);
      light.want = 0;
      light.haste = 14;
      c.say('linkman.out', 9, 'clatter');
      c.game.fx.burst('dust', c.pos, { count: 14, color: 0x8b8676, speed: 1.6 });
      c.play('undone', 0, true);
    },
    run(dt) {
      c.menace = 0;
      c.target = null;
      if (c.game.time < mind.folded) {
        up = 0;
        c.doing = 'nothing but washing';
        return c.play('undone');
      }
      if (up < 0) return;
      // Dark again. It gets itself up, a bar at a time.
      if (!up) c.say('linkman.step', 5, 'creak', 0.8);
      up += dt;
      c.doing = 'getting itself up';
      c.play('rise', 1.4);
      if (up < 1.4) return;
      up = -1;
      c.busy = 0;
      mind.gone = c.game.time + 3.5 + 2 * c.rand();
    },
    leave() {
      up = -1;
      light.haste = 6;
    },
  };
}

/** Where it wanted you. The lamp goes up to the roof, all of it goes up after the lamp, and the hook comes down. */
function reap(c: Creature, mind: Mind): Behaviour {
  let phase: 'ready' | 'up' | 'down' | 'after' = 'ready',
    foe: Known | null = null,
    who: Entity | null = null;
  const aim = c.pos.clone();
  /** The small ones get less ceremony. */
  const up = () => (who && people(who) ? 0.85 : 0.5);
  const done = () => {
    phase = 'ready';
    foe = null;
    c.busy = 0;
    mind.light.red = 0;
    mind.light.haste = 6;
  };
  return {
    name: 'seeing to somebody',
    want() {
      if (phase !== 'ready') return 0.97;
      if (c.game.time < mind.gone || c.holding()) return 0;
      foe = guest(c, 9);
      if (!foe?.ghost.visible || Math.abs(foe.ghost.pos.y - c.pos.y) > 1.6) return 0;
      const touching = foe.d < 2,
        there = people(foe.who) && flat(foe.ghost.pos, larder(c)) < THERE && foe.d < 4.2,
        rude = (c.game.time < mind.rude || !people(foe.who)) && foe.d < 2.9;
      return (touching || there || rude) && c.society.mayAttack(c, foe.who) ? 0.9 : 0;
    },
    run() {
      c.menace = 1;
      if (phase === 'ready') {
        if (!foe || c.game.time < mind.gone) return;
        c.target = who = foe.who;
        aim.copy(foe.ghost.pos);
        // Near enough for its arm? It has a long one.
        if (foe.d > 2.9) return void c.go(aim, c.nature.pace.walk * 1.3, 2.7, 'walk');
        phase = 'up';
        c.busy = 4;
        c.halt();
        c.play('windup', up(), true);
        c.say('linkman.tell', people(who) ? 12 : 0, 'clatter');
        mind.light.red = mind.light.want = 1;
        mind.light.haste = 9;
        return;
      }
      if (phase === 'up') {
        const ghost = who && c.senses.ghosts.get(who.id);
        // Where they will be, if they keep on as they are.
        if (ghost?.visible && c.actTime < up() * 0.65) aim.copy(ghost.pos).addScaledVector(ghost.vel, 0.22).setY(ghost.pos.y);
        c.watch(aim, 1.2);
        c.play('windup');
        if (!c.over) return;
        phase = 'down';
        forward(yawTo(c.pos, aim), way);
        const far = clamp(flat(aim, c.pos), 1.1, 3.1);
        if (far > 1.9) c.launch(way.x * (far - 1.6) * 5, 0.4, way.z * (far - 1.6) * 5, 0.18);
        spot.copy(c.pos).addScaledVector(way, far);
        aim.copy(spot);
        c.play('reap', 0.24, true);
        return;
      }
      if (phase === 'down') {
        c.play('reap');
        if (c.actTime < 0.1) return;
        // The hook lands in one place, and that place was decided a moment ago.
        phase = 'after';
        let got: Entity | null = null;
        for (const e of c.society.bodies) {
          if (e === c || e.gone || e.carriedBy || (e instanceof Creature && (e.dead || e.tucked || e.species === 'linkman'))) continue;
          if (flat(e.pos, aim) > (people(who!) ? 0.75 : 1.05) + e.radius || e.pos.y > c.pos.y + 1.9 || e.pos.y + e.height < c.pos.y - 0.4) continue;
          got = e;
          break;
        }
        c.game.fx.burst('dust', aim, { count: 10, speed: 2 });
        c.say('linkman.step', 10, 'thud', 0.7);
        if (got) {
          const hit = c.strike(got, 'claw', 1, 6, 0.4);
          if (hit !== 'parry' && !people(got) && !got.gone && (got.mass ?? 99) < 30) c.grab(got);
        }
        mind.light.red = 0;
        c.play('recover', c.holding() ? 0.4 : 1.15, true);
        return;
      }
      c.play('recover');
      if (!c.over) return;
      if (people(who!)) {
        // It has been seen doing it. Somewhere else, then, and from the beginning.
        mind.gone = c.game.time + 2.6 + 1.6 * c.rand();
        mind.rude = Math.max(mind.rude, c.game.time + 14);
      }
      done();
    },
    leave: done,
  };
}

/** Home with the shopping. */
function haul(c: Creature): Behaviour {
  let ate = 0;
  return {
    name: 'seeing somebody home',
    want: () => (c.holding() ? 0.86 : 0),
    enter: () => void (ate = 0),
    run(dt) {
      const e = c.holding();
      if (!e) return;
      c.menace = 0.5;
      if (!ate && c.go(larder(c), c.nature.pace.walk * 1.35, 0.9, 'haul') === 'going') return;
      ate += dt;
      c.play('eat');
      if (ate < 1.6) return;
      if (e instanceof Creature && !e.dead) return void c.strike(e, 'claw', 4, 0);
      if (!c.devour(e)) c.release(0);
      else c.feed(0.5, e.kind, 1);
      ate = 0.8;
    },
    leave: () => c.release(0.5),
  };
}

/** Lamp out, and off into the dark. You can hear it go. */
function vanish(c: Creature, mind: Mind): Behaviour {
  let to: V3 | null = null;
  return {
    name: 'gone, for the moment',
    want: () => (c.game.time < mind.gone ? 0.84 : 0),
    enter() {
      to = null;
      mind.light.want = 0;
      mind.light.haste = 9;
    },
    run() {
      const from = guest(c)?.ghost.pos ?? c.sore?.who.pos ?? c.pos;
      to ??= c.nav?.refuge(c.pos, from, c.body, c.rand, c.home) ?? null;
      if (!to || c.go(to, c.nature.pace.run, 0.8, 'sneak') !== 'going') {
        if (to && flat(c.pos, from) < 7) to = null;
        c.watch(from);
        c.play('idle');
      }
    },
    leave() {
      mind.light.haste = 6;
    },
  };
}

/** The whole of its trade: five paces ahead of you, on the way it would like you to go. */
function light(c: Creature, mind: Mind): Behaviour {
  let k: Known | null = null,
    met = -1e9,
    asked: Path | null = null,
    route: Path | null = null,
    again = 0,
    idle = 0,
    bored = 0,
    bow = 0;
  const from = c.pos.clone(),
    at = c.pos.clone();
  let placed = false;
  /** So far along the way from the guest to the larder. False when that way is shorter. */
  const along = (far: number) => {
    const a = k!.ghost.pos,
      pts = route?.state === 'ready' ? route.points : [];
    // The map was asked for a moment ago, and they have walked on since: start from the part of it they are on.
    let first = 0,
      near = Infinity;
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i].at,
        q = pts[i + 1].at,
        dx = q.x - p.x,
        dz = q.z - p.z,
        t = clamp(((a.x - p.x) * dx + (a.z - p.z) * dz) / (dx * dx + dz * dz + 1e-6)),
        d = Math.hypot(p.x + dx * t - a.x, p.z + dz * t - a.z);
      if (d < near - 0.05) {
        near = d;
        first = i + 1;
      }
    }
    let left = far;
    way.copy(a);
    for (let i = first; i <= pts.length; i++) {
      // The last of the way, or all of it when there is no map: straight on.
      const p = pts[i]?.at ?? larder(c),
        d = flat(p, way);
      if (d > left) return at.copy(way).lerp(p, left / d), true;
      left -= d;
      way.copy(p);
    }
    return false;
  };
  return {
    name: 'lighting somebody the way',
    want() {
      if (c.game.time < bored) return 0;
      k = guest(c);
      if (!k || !people(k.who)) return 0;
      // One to a guest. The other bows itself out.
      for (const o of c.society.creatures) if (o !== c && o.species === 'linkman' && o.target === k.who && !o.dead && (c.target !== k.who || o.pos.distanceTo(k.who.pos) < k.d)) return 0;
      return c.game.time < mind.rude ? 0 : 0.6;
    },
    enter() {
      mind.light.want = 1;
      idle = 0;
      placed = false;
      if (c.game.time - met > 60) {
        bow = 1.9;
        c.say('linkman.alert', 0);
      }
    },
    run(dt) {
      if (!k) return;
      const { game } = c,
        guestAt = k.ghost.pos,
        pace = Math.hypot(k.ghost.vel.x, k.ghost.vel.z);
      met = game.time;
      c.target = k.who;
      c.menace = 0.25;
      if ((again -= dt) <= 0 || !route) {
        if (asked && asked.state !== 'waiting') {
          route = asked;
          asked = null;
        }
        if (!asked && (again <= 0 || !route)) {
          again = 0.7;
          from.copy(guestAt);
          asked = c.nav?.find(from, larder(c), c.body, c.shun) ?? null;
        }
      }
      const ahead = along(AHEAD);
      if (!ahead) {
        // The larder itself: on the far side of it, so that you come all the way in.
        forward(yawTo(guestAt, larder(c)), way);
        at.copy(larder(c)).addScaledVector(way, 2.1);
        if (!c.landing(at) || !c.game.solids.sight(spot.copy(larder(c)).setY(larder(c).y + 0.8), way.copy(at).setY(at.y + 0.8))) at.copy(larder(c));
      }
      const off = flat(at, c.pos);
      // Not on top of anybody: if they come at it, it backs off at the same pace.
      if (off > (placed ? 1.1 : 0.45)) {
        placed = false;
        idle = 0;
        const went = c.go(at, clamp(pace * 0.95 + (off - 0.6) * 1.1, 0.7, c.nature.pace.run), 0.4, off > 9 ? 'walk' : 'lead');
        c.look = guestAt;
        c.doing = 'lighting somebody the way';
        if (went === 'going') return;
        if (went === 'lost') idle += dt;
      }
      placed = true;
      c.watch(guestAt, 0.7);
      idle += dt;
      if (bow > 0) {
        bow -= dt;
        c.doing = 'introducing itself';
        return c.play('bow', 1.9);
      }
      if (!ahead && flat(guestAt, larder(c)) < 9) {
        c.doing = 'showing somebody in';
        return c.play('host');
      }
      // Waiting is most of the job. Now and then: this way.
      c.doing = 'waiting for somebody';
      const turn = idle % 7.5;
      if (turn > 3.2 && turn < 5.8) {
        if (c.act !== 'beckon') c.say('linkman.alert', 0, 'cough', 1.1);
        c.play('beckon');
      } else c.play('wait');
      // They aren't coming. No hard feelings.
      if (idle > 45 && k.d > 3.5) {
        bored = game.time + 25 + 20 * c.rand();
        idle = 0;
      }
    },
    leave() {
      c.nav?.drop(asked);
      asked = route = null;
    },
  };
}

/** Nibs won't be led. Neither will anybody who has seen what comes at the end of it. */
function stalk(c: Creature, mind: Mind): Behaviour {
  let k: Known | null = null;
  return {
    name: 'coming to fetch somebody',
    want() {
      k = guest(c);
      if (!k) return 0;
      if (people(k.who)) return c.game.time < mind.rude ? 0.62 : 0;
      return c.needs.hunger > 0.35 ? 0.3 + 0.3 * c.needs.hunger : 0;
    },
    run() {
      if (!k) return;
      const guests = people(k.who);
      // For the small ones it doesn't light a lamp. They would only run.
      mind.light.want = guests ? 0.32 : 0;
      c.target = k.who;
      c.menace = 0.5;
      const went = c.go(k.ghost.pos, k.d > 6 ? c.nature.pace.run * 0.75 : c.nature.pace.walk * 1.5, 2.4, guests ? 'walk' : 'sneak');
      if (went !== 'going') {
        c.watch(k.ghost.pos);
        c.play('wait');
      }
    },
  };
}

const linkman: Nature = {
  species: 'linkman',
  body: { radius: 0.32, height: 2.2, step: 0.45, up: 1.1, across: 2.2, drop: 3, climb: false, wade: 1 },
  hp: 46,
  mass: 42,
  nourish: 0,
  traits: { flammable: 4 },
  poise: 10,
  daze: 1.4,
  braced: true,
  pace: { walk: 1.45, run: 5.2, accel: 14, turn: 4.5 },
  sight: { range: 30, cone: -0.4 },
  hearing: 1.2,
  appetite: 200,
  stamina: 320,
  voice: { hurt: 'linkman.hurt', death: 'linkman.death' },
  armour(c, hit) {
    if (hit.kind === 'burn') return 1.6;
    // Folded up it is firewood; standing, most of what you swing at it goes between the bars.
    return c.act === 'undone' || c.act === 'rise' || c.act === 'recover' ? 2 : 0.55;
  },
  mind(c) {
    const lamp = new Lantern(c, LAMP),
      mind: Mind = { light: lamp, rude: 0, folded: 0, gone: 0, other: 0 },
      hum = c.game.sound.loop?.('linkman.lamp', () => lamp.pos, { level: 0.5 }),
      rig = c.rig as LinkmanRig;
    rig.onStep = (_foot, at, force) => force > 0.1 && c.game.sound.play('linkman.step', at, { gain: 0.35 + 0.5 * force, pitch: c.self.pitch });
    c.ended = () => {
      lamp.dispose();
      hum?.stop();
    };
    c.slain = () => {
      lamp.want = 0;
      lamp.haste = 12;
      hum?.stop();
      c.game.sound.play('linkman.out', c.pos);
    };
    const { hit } = c;
    c.hit = (h, game) => {
      const r = hit.call(c, h, game);
      if (r === 'none' || r === 'clink' || c.dead) return r;
      // The hand that holds the lamp.
      if (lamp.lit > 0.3 && h.at.distanceTo(lamp.pos) < 0.55 && h.kind !== 'burn') {
        lamp.want = 0;
        mind.folded = game.time + 4;
      }
      if (h.from) mind.rude = game.time + 25;
      return r;
    };
    c.each = () => {
      rig.seen = Math.max(0.12, clamp(mind.other * 2.4), c.act === 'windup' || c.act === 'reap' ? 0.75 : 0);
      hum?.level(0.5 * lamp.lit);
      // It is seen by its lamp.
      c.visibility = 0.25 + 0.75 * clamp(lamp.lit * 1.5);
      // It goes round other people's lamps, even when that is the long way.
      for (const s of c.around.lights) if (s.at !== lamp.pos && s.at.distanceTo(c.pos) < s.radius + 9) c.shun.push({ at: s.at, radius: s.radius * 0.75, weight: 7 });
    };
    const withLamp = (b: Behaviour, level: number): Behaviour => ({
      ...b,
      enter() {
        lamp.want = level;
        b.enter?.();
      },
    });
    return [
      panic(c),
      undone(c, mind),
      reap(c, mind),
      shelter(c, { speed: 3.4, resting: 'sleep' }),
      haul(c),
      vanish(c, mind),
      stalk(c, mind),
      light(c, mind),
      withLamp(sleep(c, { speed: 1.4 }), 0.12),
      { ...withLamp(wander(c, { speed: 1.35, far: 12, pause: [2, 6], idle: () => c.play('idle') }), 1), name: 'going its rounds' },
    ];
  },
};
export default linkman;
