/**
 * Tangle: rope, as far as anybody knows. It has no eyes and nowhere to go, so it does by touch and patience what others do
 * by running. Whatever leans on it is wound up, wrung and kept in the knot. Full, it can't be bothered, and is as good a
 * rope as any. Ring a bell near one and it jerks twice and lets go of everything: it used to be a bell rope.
 */
import * as T from 'three';
import type { Bar } from '../game/solids';
import type { Entity, V3 } from '../game/types';
import { burning } from '../sim/elements';
import type { Behaviour } from './brain';
import type { Creature, Nature } from './creature';
import { regard } from './relations';
import type { TangleRig } from './rigs/tangle';
import { clamp, flat } from './society';

/** Below this it is full. */
const FULL = 0.35;
const WINDUP = 0.55;

interface Mood {
  rig: TangleRig;
  size: number;
  /** What is leaning on it, since when, and until when it remembers. */
  touch: Entity | null;
  felt: number;
  /** Until when it knows that you know. */
  seen: number;
  /** How wet it has got used to being. */
  soaked: number;
  /** Lit up by the hero's bell rope habit. */
  tugged: number;
  bar: Bar | null;
}
const p = new T.Vector3();

/** How far a thing's middle is from the rope, counting only the part that can move, and where. */
function reachOf(m: Mood, e: Entity, out: V3): number {
  let best = Infinity;
  const { points } = m.rig;
  for (let i = 4; i < points.length; i++) {
    const q = points[i];
    // Against its whole height, not its middle.
    const dy = Math.max(0, e.pos.y - q.y, q.y - (e.pos.y + e.height));
    const d = Math.hypot(q.x - e.pos.x, dy, q.z - e.pos.z) - e.radius;
    if (d < best) {
      best = d;
      out.copy(q);
    }
  }
  return best;
}
const wanted = (c: Creature, e: Entity) => regard(c, e).bond === 'eats' && !(e as { tucked?: boolean }).tucked && (e.mass ?? 1) <= c.mass * c.nature.lift!;

/** Something is leaning on it. Up, open, round. */
function take(c: Creature, m: Mood): Behaviour {
  let e: Entity | null = null,
    phase: 'windup' | 'lash' | 'missed' = 'windup';
  const at = new T.Vector3(),
    end = new T.Vector3();
  return {
    name: 'drawing itself up',
    want: () => (phase !== 'windup' ? 0.9 : m.touch && c.game.time > c.wary ? 0.9 : 0),
    enter() {
      e = m.touch;
      phase = 'windup';
      if (!e) return;
      c.busy = WINDUP + 0.3;
      c.play('windup', WINDUP, true);
      c.say('tangle.tell', 7, 'creak', 1.25 - 0.25 * m.size);
      p.copy(e.pos).y += e.height * 0.55;
      at.copy(p);
    },
    run() {
      if (!e) return;
      c.target = e;
      if (c.hold) return c.play('hold');
      c.menace = 1;
      if (phase === 'windup') {
        // Follows by feel until just before it goes. After that, being elsewhere is enough.
        if (c.actTime < WINDUP - 0.14 && !e.gone) at.copy(e.pos).y += e.height * 0.55;
        c.look = at;
        c.play('windup');
        if (!c.over) return;
        phase = 'lash';
        c.play('lash', 0.15, true);
        return;
      }
      c.look = at;
      if (phase === 'lash') {
        c.play('lash');
        if (!c.over) return;
        end.copy(m.rig.points[m.rig.points.length - 1]);
        const d = Math.hypot(e.pos.x - at.x, e.pos.y + e.height * 0.55 - at.y, e.pos.z - at.z),
          near = at.distanceTo(end) < 0.5 * m.size + 0.5;
        if (d < 0.42 + e.radius && near && !e.gone && c.grab(e)) {
          m.rig.prey = { radius: e.radius, height: e.height };
          c.say('tangle.grip', 6, 'creak');
          phase = 'windup';
          m.touch = null;
          return;
        }
        // Missed. It has thrown everything it had, and has to gather it in.
        phase = 'missed';
        c.game.sound.play('swing', end);
        c.busy = 1.1;
        c.play('slack', 1.1, true);
        return;
      }
      c.menace = 0;
      c.play('slack');
      if (c.over) {
        phase = 'windup';
        m.touch = null;
        c.wary = c.game.time + 0.6;
      }
    },
    leave() {
      phase = 'windup';
      if (!c.hold) m.touch = null;
    },
  };
}

/** Wring it, and when it stops, keep it. */
function keep(c: Creature, m: Mood): Behaviour {
  let since = 0,
    squeeze = 0,
    began = false;
  const let_go = (rest: number, why: string) => {
    c.release(0.5);
    c.wary = c.game.time + rest;
    c.doing = why;
    c.busy = 1.6;
    c.play('slack', 1.6, true);
    c.say('tangle.letgo', 5, 'creak');
  };
  return {
    name: 'holding on',
    urgent: true,
    want: () => (c.holding() ? 0.85 : 0),
    enter() {
      since = 0;
      squeeze = 2.2;
      began = false;
    },
    run(dt) {
      const e = c.holding();
      if (!e) return;
      since += dt;
      squeeze -= dt;
      const hero = 'seize' in e,
        lives = (e.hp ?? 0) > 0,
        k = e.mass ? clamp(e.mass / c.mass, 0, 1) : 0.4;
      if (!lives && !hero) {
        if (!began) {
          began = true;
          squeeze = 0.9;
        }
        c.play('eat');
        c.doing = 'putting something away';
        if (squeeze > 0) return;
        squeeze = 1.3;
        c.say('eat', 4, 'eating');
        if (!c.devour(e)) return let_go(1, 'dropping what was no good');
        c.feed(0.45, 'kind' in e ? e.kind : 'something');
        return;
      }
      c.target = e;
      c.menace = 1;
      c.look = e.pos;
      c.play('hold');
      c.hum('tangle.grip', 0.5 + 0.5 * clamp(1 - squeeze));
      if (squeeze <= 0) {
        squeeze = hero ? 3 : 1.1;
        // Big things are only held: it hasn't the wood for wringing them.
        if (c.strike(e, 'bite', hero ? 1 : 1 - 0.75 * k, 0) === 'dead' && hero) return let_go(4, 'leaving it');
        c.game.fx.burst('lint', e.pos, { count: 3 });
      }
      // Holding is work. The heavier, the sooner it has had enough.
      if (since > (hero ? 7 : 14 - 7 * k)) {
        if (!hero) c.hit({ kind: 'bite', damage: 1.2 * k, from: e, at: e.pos.clone(), dir: c.up.clone(), knock: 0 }, c.game);
        if (!c.dead) let_go(5, 'getting its breath');
      }
    },
    leave() {
      m.rig.prey = null;
      c.hum('tangle.grip', 0);
    },
  };
}

/** Fire: up out of reach, dropping whatever it had. This is what a lamp is for. */
function cringe(c: Creature): Behaviour {
  let left = 0;
  const heat = () => Math.max(c.around.warmthAt(p.copy(c.pos).setY(c.pos.y + c.height * 0.2)), c.around.warmthAt(c.focus(p)));
  return {
    name: 'keeping out of the heat',
    urgent: true,
    want: () => (heat() > 0.12 ? 0.98 : left > 0 ? 0.5 : 0),
    enter() {
      c.release(0.5);
      c.say('tangle.alert', 5, 'creak');
      left = 1.4;
    },
    run(dt) {
      if (heat() > 0.12) left = 1.4;
      left -= dt;
      c.needs.fear = 1;
      c.play('cringe');
    },
  };
}
/** Alight: nothing to be done about it but thrash. */
function burn(c: Creature): Behaviour {
  return {
    name: 'on fire',
    urgent: true,
    want: () => (burning(c) ? 1 : 0),
    enter: () => c.release(0.5),
    run() {
      c.needs.fear = 1;
      c.play('stagger', 0.8, c.over);
    },
  };
}
/** Something it would like is going past. The end drifts a little that way. */
function feel(c: Creature, m: Mood): Behaviour {
  const near = () => {
    let best: Entity | null = null,
      d = 1.1 * m.size + 0.9;
    for (const k of c.known) {
      const far = reachOf(m, k.who, p);
      if (far < d && k.ghost.visible && k.who.vel.lengthSq() > 0.3 && wanted(c, k.who)) {
        d = far;
        best = k.who;
      }
    }
    return best;
  };
  let of: Entity | null = null,
    until = 0;
  return {
    name: 'being a rope, with interest',
    want() {
      const n = near();
      if (n) {
        of = n;
        until = c.game.time + 1.2;
      }
      return c.game.time < until ? 0.4 : 0;
    },
    run() {
      if (!of) return;
      c.look = of.pos;
      c.menace = 0.25;
      c.play('reach');
    },
  };
}
function sit(c: Creature, m: Mood): Behaviour {
  return {
    name: 'being a rope',
    want: () => 0.1,
    run() {
      const now = c.game.time;
      c.doing = now < m.tugged ? 'remembering something' : c.needs.hunger < FULL ? 'full, and a rope' : 'being a rope';
      if (now < m.tugged) return c.play('tug');
      if (now < m.seen) return c.play('seen');
      if (c.needs.tired > 0.85 && !c.asleep) {
        c.asleep = true;
        c.society.tally.sleeps++;
      } else if (c.needs.tired < 0.05) c.asleep = false;
      if (c.asleep) c.doing = 'asleep, like a rope';
      c.play(c.asleep ? 'sleep' : 'idle');
    },
  };
}

const tangle: Nature = {
  species: 'tangle',
  body: { radius: 0.2, height: 0.4, step: 0, up: 0, across: 0, drop: 0, climb: false, wade: 9 },
  rooted: 'over',
  hp: 30,
  mass: 130,
  lift: 0.95,
  nourish: 0,
  traits: { flammable: 5 },
  poise: 9,
  daze: 2.2,
  pace: { walk: 0, run: 0, accel: 1, turn: 1 },
  sight: { range: 6.5, cone: -1 },
  hearing: 1,
  appetite: 260,
  stamina: 340,
  voice: { hurt: 'tangle.hurt', death: 'tangle.death' },
  armour(c, hit) {
    if (hit.kind === 'burn' || hit.kind === 'beat') return 1;
    // Loose rope only swings. Pulled tight, with the knot out, it can be hurt.
    return /windup|lash|hold|eat|slack|stagger/.test(c.act) ? 1.4 : 0.3;
  },
  /** Little, middling or long; under a ceiling, as long as it takes to nearly touch the floor. */
  sizes(rand, _k, at, game) {
    const over = at && game?.solids.ray(p.copy(at).setY(at.y + 0.5), new T.Vector3(0, 1, 0), 4.6);
    return over ? clamp((over.distance + 0.45) / 2.86, 0.5, 1.6) : [0.55, 1, 1.55][(rand() * 3) | 0];
  },
  mind(c) {
    const rig = c.rig as TangleRig,
      size = rig.size.height / 2.86,
      m: Mood = { rig, size, touch: null, felt: 0, seen: 0, soaked: 0, tugged: 0, bar: null };
    c.mass = 130 * size * size;
    c.hp = c.hpMax = Math.round(c.hpMax * (0.45 + 0.55 * size));
    // Nobody hangs a fresh one.
    c.needs.hunger = Math.max(c.needs.hunger, 0.55);
    const { solids } = c.game,
      hangs = c.up.y < 0.5,
      out = new T.Vector3(),
      // The rest of a long one lies about on the floor.
      drop = Math.min(rig.size.height, (hangs && solids.ray(p.copy(c.root).addScaledVector(c.up, 0.15), c.up, 12)?.distance) || 99);
    if (hangs) c.height = drop;

    /** Something to climb, for as long as it doesn't mind. */
    const climbable = (yes: boolean) => {
      if (yes === !!m.bar) return;
      if (m.bar) solids.bars.delete(m.bar);
      m.bar = null;
      if (!yes) return;
      const top = c.root.clone(),
        end = c.root.clone();
      top.y -= 0.15;
      end.y -= c.height - 0.12;
      solids.bars.add((m.bar = { a: end, b: top, kind: 'pole', owner: c, load: 0 }));
    };
    const showing = () => c.act !== 'idle' && c.act !== 'reach' && c.act !== 'sleep';

    // The camera can ask before the first draw, or while the knot is out of sight.
    c.focus = (v) => rig.knot.getWorldPosition(v);
    c.each = (dt) => {
      const now = c.game.time,
        full = c.needs.hunger < FULL,
        hero = c.game.player;
      if (hangs) c.height = c.act === 'cringe' ? drop * 0.35 : drop;
      else c.height = showing() && c.act !== 'cringe' && c.act !== 'slack' && c.act !== 'seen' ? 1.5 * size : 0.3 * size + 0.1;
      rig.fed = clamp((FULL + 0.15 - c.needs.hunger) * 2);
      const water = c.around.pool(c.focus(p));
      rig.stream.copy(c.around.current(water));

      // A bucket over it. One that has always hung in water doesn't mind water.
      const wet = c.matter.wet;
      if (wet - m.soaked > 0.3 && !water) {
        if (c.hold) c.say('tangle.letgo', 5, 'creak');
        c.release(0.5);
        c.stun(2.4);
      }
      m.soaked = water ? 1 : wet + (Math.max(m.soaked, wet) - wet) * Math.exp(-dt * 0.4);

      // The Lens knows rope from what isn't.
      if (hero.lens && !showing() && hero.pos.distanceTo(c.pos) < 16) {
        c.focus(p).sub(c.game.camera.position);
        const d = p.length(),
          f = c.game.camera.getWorldDirection(out);
        if (p.dot(f) / d > 0.965 && c.sees(c.game.camera.position)) {
          if (now > m.seen) c.say('tangle.alert', 4, 'creak');
          m.seen = now + 3;
        }
      }
      c.passing = !showing() && !c.hold && now > m.seen;
      c.visibility = c.passing ? 0.04 : 1;

      // Who is touching it?
      if (!c.hold && !c.asleep) {
        const lash = c.current?.name === 'drawing itself up';
        for (const e of c.society.bodies) {
          if (e === c || e.gone || e.carriedBy || flat(e.pos, c.root) > 3.2 * size) continue;
          const d = reachOf(m, e, out);
          if (d > 0.3) continue;
          if (d < 0.22 && e.vel.lengthSq() > 0.4) rig.brush(out, e.vel);
          // Once it is feeling about, near is as good as touching.
          if (d > (c.act === 'reach' ? 0.28 : 0.12) || full || lash || !wanted(c, e) || (e.hp ?? 0) <= 0) continue;
          m.touch = e;
          m.felt = now;
        }
        if (m.touch && !lash && now - m.felt > 0.5) m.touch = null;
      }
      const idle = c.act === 'idle' || c.act === 'sleep';
      rig.taut = full && idle;
      climbable(hangs && full && idle);
    };
    c.rung = (r) => {
      if (r.loud < 0.2) return true;
      m.tugged = c.game.time + 0.75;
      m.touch = null;
      c.asleep = false;
      if (c.hold) c.say('tangle.letgo', 5, 'creak');
      c.release(1);
      c.wary = c.game.time + 2.5;
      c.current?.leave?.();
      c.current = null;
      c.busy = 0;
      return true;
    };
    c.slain = () => {
      rig.prey = null;
      rig.taut = true;
      c.passing = false;
      climbable(hangs);
      c.society.note(`${c.name} is only rope now`);
    };
    c.ended = () => climbable(false);
    return [burn(c), cringe(c), keep(c, m), take(c, m), feel(c, m), sit(c, m)];
  },
};
export default tangle;
