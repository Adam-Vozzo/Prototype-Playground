/**
 * Shears: a heron in mourning. Circles high, and its shadow gets there first. Picks up whatever dangles, takes it up and
 * lets go. At a death, or a bell, it comes down, bows, and puts its wings up like an umbrella until that is over.
 */
import * as T from 'three';
import type { Entity, V3 } from '../game/types';
import { foremost, panic, shelter, type Behaviour, type Known } from './brain';
import { Creature, type Nature } from './creature';
import { clamp, flat } from './society';

const spot = new T.Vector3(),
  over = new T.Vector3(),
  aim = new T.Vector3();
const UP = new T.Vector3(0, 1, 0);

/** Highest it can go above `p` without leaving its range or meeting a roof. */
function headroom(c: Creature, p: V3, want: number) {
  const hit = c.game.solids.ray(over.copy(p).setY(p.y + 1.6), UP, want + 2);
  const roof = hit ? p.y + 1.6 + hit.distance - 2.4 : Infinity;
  return Math.max(0, Math.min(p.y + want, roof, (c.home?.max.y ?? Infinity) - 0.6) - p.y);
}
/** Feet off the ground: on a line, on a ledge, in the middle of a jump, hung up to dry. */
const dangles = (e: Entity) => (e instanceof Creature && e.flies ? e.mode === 'hang' : (e as { grounded?: boolean }).grounded === false);

/** Come down to a place and stand there. */
function alight(c: Creature, at: V3, speed: number): 'going' | 'there' | 'lost' {
  const d = flat(at, c.pos),
    dy = c.pos.y - at.y;
  if (d < 0.9 && dy < 0.7) {
    // Fliers have no weight of their own, so lean on the ground, every step, to stay standing on it.
    c.vel.y = Math.min(c.vel.y, -1.6);
    return c.grounded ? 'there' : 'going';
  }
  // In from above, on a slope, not through the furniture.
  spot.copy(at).setY(at.y + Math.min(3, d * 0.45));
  return c.go(spot, d < 4 ? Math.max(2, speed * 0.5) : speed, 0.4, 'fly') === 'lost' ? 'lost' : 'going';
}

function circle(c: Creature): Behaviour {
  let hub: V3 = c.trailhead,
    stay = 0,
    way = c.rand() < 0.5 ? 1 : -1,
    a = c.rand() * 6.28;
  return {
    name: 'going round and round',
    want: () => 0.14,
    run(dt) {
      if ((stay -= dt) < 0) {
        // It likes to look into all the corners.
        hub = (c.haunts.length ? c.haunts[(c.rand() * c.haunts.length) | 0] : c.nav?.any(c.body, c.rand, c.home)) ?? c.trailhead;
        stay = 14 + 14 * c.rand();
        if (c.rand() < 0.3) way = -way;
      }
      const r = 6 + 4 * c.self.temper.bold,
        { walk } = c.nature.pace;
      a += (way * walk * dt) / r;
      const high = headroom(c, hub, 11);
      spot.set(hub.x + Math.sin(a) * r, hub.y + high * (0.86 + 0.1 * Math.sin(a * 0.7)), hub.z + Math.cos(a) * r);
      if (c.go(spot, walk, 0.5, 'fly') === 'lost') stay = 0;
    },
  };
}

/** Somewhere high to stand on one leg. */
function perch(c: Creature, from?: V3): V3 | null {
  const list = c.perches.length ? c.perches : c.haunts;
  let best: V3 | null = null,
    score = -Infinity;
  for (let k = 0; k < 10; k++) {
    const p = list.length ? list[(c.rand() * list.length) | 0] : (c.nav?.any(c.body, c.rand, c.home) ?? null);
    if (!p || c.society.creatures.some((o) => o !== c && o.species === c.species && flat(o.pos, p) < 1.6)) continue;
    const s = p.y * 1.2 - p.distanceTo(c.pos) * 0.15 + (from ? p.distanceTo(from) * 0.6 : 0) + c.rand() * 3;
    if (s > score) {
      score = s;
      best = p;
    }
  }
  return best;
}
function rest(c: Creature): Behaviour {
  let at: V3 | null = null,
    left = 0,
    slept = false,
    next = c.game.time + c.rand() * 20;
  // One put down asleep sleeps until somebody wakes it, and goes back to it after a minute and a half.
  const deep = c.needs.tired >= 1;
  const tired = () => c.needs.tired > 0.72;
  return {
    name: 'standing on one leg',
    want: () => (at ? 0.3 : tired() || c.hp < c.hpMax * 0.35 ? 0.42 : c.game.time > next ? 0.27 : 0),
    enter() {
      at = perch(c, c.sore && c.game.time - c.sore.when < 12 ? c.sore.who.pos : undefined);
      left = 7 + 10 * c.rand();
    },
    run(dt) {
      if (!at) return void (next = c.game.time + 6);
      const went = alight(c, at, c.nature.pace.walk);
      if (went === 'lost') at = null;
      if (went !== 'there') return;
      if (deep && slept && !c.asleep) {
        // Somebody has. It wants to know who.
        slept = false;
        c.needs.tired = 0.35;
        c.say('shears.alert');
        next = c.game.time + 40;
        at = null;
        return;
      }
      if (tired() || c.asleep) {
        if (!c.asleep) c.society.tally.sleeps++;
        c.asleep = c.needs.tired > 0.06;
        slept = c.asleep;
        if (deep) c.needs.tired = 1;
        if (c.asleep) return c.play('sleep');
      }
      c.play('perch');
      if ((left -= dt) < 0) {
        at = null;
        next = c.game.time + 14 + c.rand() * 26;
      }
    },
    leave() {
      at = null;
      if (deep) c.needs.tired = Math.min(c.needs.tired, 0.35);
      c.asleep = false;
    },
  };
}

/** Shared between hunting and mourning: what has been seen off already, and until when a bell keeps it on the ground. */
interface Duties {
  seen: Set<number>;
  toll: { at: V3; until: number } | null;
  tired: number;
}

/** Up behind you, round you, over you, down. Each step can be seen from the ground, if you look at the ground. */
function hunt(c: Creature, duty: Duties): Behaviour {
  let prey: Known | null = null,
    phase: 'circle' | 'loom' | 'stoop' | 'up' = 'circle',
    left = 0,
    turn = 0;
  const pick = () =>
    foremost(c, 'eats', 34, ({ who, ghost }) => {
      if (who.carriedBy || who.gone || (who instanceof Creature && (who.tucked || who.dead))) return false;
      return ghost.certainty > 0.3 && headroom(c, ghost.pos, 6) > 3;
    });
  const over_ = (h: number) => {
    const p = prey!.ghost.pos;
    return spot.copy(p).setY(p.y + headroom(c, p, h));
  };
  return {
    name: 'hunting',
    want() {
      if (phase === 'loom' || phase === 'stoop') return 0.9;
      if (c.game.time < duty.tired || c.holding() || c.hp < c.hpMax * 0.35) return 0;
      const k = pick();
      if (!k) return 0;
      // What hangs is as good as given. What stands on its feet has to be worth the trouble.
      const loose = dangles(k.who) ? 0.35 : 0;
      return c.needs.hunger < 0.3 && !loose ? 0 : 0.22 + 0.4 * k.score + loose + 0.2 * c.needs.hunger;
    },
    enter() {
      prey = pick();
      phase = 'circle';
      left = 2.4 + 2.4 * (1 - c.self.temper.bold);
      turn = Math.atan2(c.pos.x - (prey?.ghost.pos.x ?? 0), c.pos.z - (prey?.ghost.pos.z ?? 0));
    },
    run(dt) {
      if (phase === 'circle') prey = pick() ?? prey;
      if (!prey || prey.who.gone) return void (phase = 'circle');
      const { who, ghost } = prey,
        { pace } = c.nature;
      c.target = who;
      c.look = ghost.pos;
      if (phase === 'circle') {
        // The shadow goes round it, closer each time.
        c.doing = 'putting its shadow on somebody';
        c.menace = 0.4;
        left -= dt * (dangles(who) ? 2 : 1);
        turn += (pace.run * 0.62 * dt) / 4;
        over_(8.5);
        const r = clamp(left, 0, 2.5) * 1.5;
        spot.x += Math.sin(turn) * r;
        spot.z += Math.cos(turn) * r;
        const went = c.go(spot, pace.run * 0.72, 1.1, 'fly');
        if (went === 'lost') duty.tired = c.game.time + 6;
        if (left > 0 || !ghost.visible || flat(c.pos, ghost.pos) > 2.4) return;
        if (!c.society.mayAttack(c, who)) return void (left = 0.6);
        phase = 'loom';
        left = 0.85 - 0.15 * c.self.temper.bold;
        c.busy = 4;
        c.play('loom', left, true);
        c.say('shears.tell', 14, 'screech');
        return;
      }
      c.menace = 1;
      if (phase === 'loom') {
        c.doing = 'about to come down';
        c.play('loom');
        c.watch(ghost.pos, 1.5);
        over_(6.5);
        c.go(spot, pace.run, 0.3, 'loom');
        if ((left -= dt) > 0) return;
        phase = 'stoop';
        left = 1.1;
        aim.copy(ghost.pos);
        return;
      }
      if (phase === 'stoop') {
        // It follows you down, but a moment before it arrives it has to put its feet somewhere.
        const d = c.pos.distanceTo(aim);
        if (d > 3.4) aim.copy(ghost.pos).addScaledVector(who.vel, 0.12);
        left -= dt;
        // It holds things from above, so the feet want to be at shoulder height.
        const above = who.height * 0.75 + 0.25;
        spot.copy(aim).setY(aim.y + above);
        if (d < 2.6) c.play('snatch', 0.42);
        else c.play('stoop');
        const went = c.go(spot, pace.run * 1.35, 0.35, 'stoop');
        const high = c.pos.y - who.pos.y;
        const near = flat(c.pos, who.pos) < 0.75 + Math.min(0.5, who.radius) && high > above - 1.4 && high < above + 0.6;
        if (near && !who.gone) {
          const hung = dangles(who);
          if (c.grab(who)) {
            c.say('shears.grab', 9, 'screech');
            // Hanging, it is taken by the scarf. Standing, it is taken by whatever comes first, and that costs a stitch.
            if (!hung || who instanceof Creature) c.strike(who, 'claw', who instanceof Creature ? 0.2 : 1, 0);
            c.busy = 0;
            // Straight back up, before whoever it is can put their heels down.
            c.vel.set(c.vel.x * 0.3, 4.5, c.vel.z * 0.3);
            phase = 'circle';
            return;
          }
          if (c.strike(who, 'claw', who instanceof Creature ? 0.4 : 1, 5) !== 'none') left = 0;
        }
        if (went === 'going' && left > 0) return;
        phase = 'up';
        left = 0.9;
        return;
      }
      // Missed. Up and away, with what dignity there is.
      spot.copy(c.pos).addScaledVector(aim.set(Math.sin(c.yaw), 0.9, Math.cos(c.yaw)), 5);
      c.go(spot, pace.run, 0.4, 'flee');
      if ((left -= dt) > 0) return;
      phase = 'circle';
      c.busy = 0;
      duty.tired = c.game.time + 7 + 7 * c.rand();
    },
    leave() {
      phase = 'circle';
      c.busy = 0;
    },
  };
}

/** Up with it, and then not. If it has a nest to go to, that is where it lets go. */
function haul(c: Creature, duty: Duties): Behaviour {
  let from = 0,
    letting = 0,
    left = 0;
  const top = c.pos.clone();
  return {
    name: 'taking somebody up',
    want: () => (c.holding() ? 0.93 : 0),
    enter() {
      from = c.pos.y;
      letting = 0;
      left = 7;
      c.society.tally.drags++;
      const e = c.hold;
      if (e) c.society.note(`${c.name} picked up ${e.name ?? e.kind}`);
      if (c.den && flat(c.den, c.pos) < 40) top.copy(c.den).setY(Math.min(c.den.y + 3, (c.home?.max.y ?? Infinity) + 1));
      else {
        top.copy(c.pos);
        top.y += headroom(c, c.pos, 13);
        left = 4.6;
      }
    },
    run(dt) {
      const e = c.holding();
      if (!e) return;
      c.target = e;
      c.menace = 0.6;
      if (letting > 0) {
        c.play('drop');
        if ((letting -= dt) > 0) return;
        c.say('shears.drop', 8, 'screech');
        const live = (e.hp ?? 0) > 0;
        c.release(0);
        c.society.note(`${c.name} dropped ${e.name ?? e.kind} from ${Math.round(c.pos.y - from)} m`);
        if (e instanceof Creature && live && !e.flies) e.vel.y = -5;
        duty.tired = c.game.time + (e instanceof Creature ? 9 : 16) + 8 * c.rand();
        return;
      }
      // What can fly is no use dropping. It gets shaken instead.
      if (e instanceof Creature && e.flies && !e.dead && c.pos.y - from > 3 && c.rand() < dt * 2.5) {
        c.play('carry', 0.3, true);
        c.strike(e, 'claw', 0.35, 0);
      }
      c.play('carry');
      // Higher first; the horizontal part can wait until there is nothing to hit.
      const low = top.y - c.pos.y;
      spot.copy(top);
      if (low > 4) spot.set(c.pos.x + (top.x - c.pos.x) * 0.3, top.y, c.pos.z + (top.z - c.pos.z) * 0.3);
      const went = c.go(spot, c.nature.pace.walk * ((e.mass ?? 40) > 12 ? 0.85 : 1.2), 1, 'carry');
      if (went === 'going' && (left -= dt) > 0) return;
      letting = 0.5;
    },
    leave() {
      c.release(0);
    },
  };
}

/** A death, or a bell, which it takes to be about one. Comes down, bows, and is not to be hurried. */
function mourn(c: Creature, duty: Duties): Behaviour {
  let body: Creature | null = null,
    where: V3 | null = null,
    left = 0,
    long = 0,
    said = false;
  const find = () => {
    let best: Creature | null = null,
      reach = 28;
    for (const o of c.society.creatures) {
      if (!o.dead || o.gone || o.carriedBy || duty.seen.has(o.id)) continue;
      const d = o.pos.distanceTo(c.pos);
      if (d < reach) {
        reach = d;
        best = o;
      }
    }
    return best;
  };
  return {
    name: 'paying its respects',
    want() {
      if (c.holding()) return duty.toll ? 0.95 : 0;
      if (where) return 0.86;
      if (duty.toll) return 0.88;
      return find() ? 0.6 : 0;
    },
    enter() {
      body = duty.toll ? null : find();
      left = 5 + 2 * c.rand();
      long = 14;
      said = false;
      const at = body?.pos ?? duty.toll?.at;
      if (!at) return;
      // They stand round it, not on it. A bell can be a long way off; under where they are will do.
      const a = c.id * 2.39996,
        r = body ? 1.9 + body.radius : 0;
      const p = body || flat(at, c.pos) < 12 ? spot.set(at.x + Math.sin(a) * (r || 3), at.y, at.z + Math.cos(a) * (r || 3)) : spot.copy(c.pos);
      const down = c.game.solids.ray(over.copy(p).setY(p.y + 1.2), aim.set(0, -1, 0), 30);
      where = down ? down.point.clone() : at.clone();
      duty.toll = null;
      c.busy = 0;
    },
    run(dt) {
      if (!where) return;
      const near = body && !body.gone ? body.pos : where;
      if ((long -= dt) < 0) where = null;
      if (!where) return void (body && duty.seen.add(body.id));
      if (alight(c, where, c.nature.pace.walk * 1.1) !== 'there') return;
      c.play('bow');
      if (body) c.watch(near, 0.5);
      if (!said) c.society.note(`${c.name} bowed ${body ? 'over ' + body.name : 'to a bell'}`);
      said = true;
      if ((left -= dt) > 0) return;
      if (body) duty.seen.add(body.id);
      where = null;
      body = null;
    },
    leave() {
      where = null;
      body = null;
    },
  };
}

/** Having said something suitable, it eats. */
function dine(c: Creature, duty: Duties): Behaviour {
  let body: Creature | null = null,
    peck = 0;
  return {
    name: 'eating, now that that is over',
    want() {
      if (c.needs.hunger < 0.3) return 0;
      if (!body || body.gone || body.carriedBy || !body.nourish) {
        body = c.society.creatures.find((o) => o.dead && !o.gone && !!o.nourish && !o.carriedBy && duty.seen.has(o.id) && o.pos.distanceTo(c.pos) < 18) ?? null;
      }
      return body ? 0.42 + 0.36 * c.needs.hunger : 0;
    },
    run(dt) {
      if (!body) return;
      const a = c.id * 2.39996;
      aim.set(body.pos.x + Math.sin(a) * 1.3, body.pos.y, body.pos.z + Math.cos(a) * 1.3);
      const went = alight(c, aim, c.nature.pace.walk);
      c.look = body.pos;
      if (went === 'lost') body = null;
      if (went !== 'there' || !body) return;
      c.watch(body.pos, 0.8);
      c.play('eat');
      if ((peck += dt) < 1.6) return;
      peck = 0;
      c.say('eat', 4, 'eating');
      if (c.devour(body)) c.feed(0.4, body.kind);
    },
  };
}

/** The sky is not for sharing. */
function quarrel(c: Creature): Behaviour {
  let foe: Known | null = null,
    rest = 0,
    left = 0;
  return {
    name: 'having words',
    want() {
      if (c.game.time < rest || c.holding()) return 0;
      const k = foremost(c, 'rivals', 16);
      return k && k.ghost.visible && !(k.who instanceof Creature && k.who.dead) ? 0.24 + 0.4 * k.score : 0;
    },
    enter() {
      foe = foremost(c, 'rivals', 16);
      left = 6;
      c.say('shears.alert', 16, 'screech');
    },
    run(dt) {
      if (!foe || foe.who.gone || (left -= dt) < 0) return void (rest = c.game.time + 25);
      const { ghost, who } = foe;
      c.target = who;
      c.menace = 0.5;
      c.look = ghost.pos;
      spot.copy(ghost.pos).setY(ghost.pos.y + who.height * 0.7);
      const d = c.pos.distanceTo(spot);
      if (d < 5) c.play('loom');
      if (c.go(spot, c.nature.pace.run * 0.85, 1.4, 'fly') !== 'there') return;
      c.play('snatch', 0.42, true);
      c.strike(who, 'claw', 0.25, 6);
      c.vel.y = 6;
      rest = c.game.time + 18 + 14 * c.rand();
    },
  };
}

const shears: Nature = {
  species: 'shears',
  body: { radius: 0.5, height: 1.5, step: 0.3, up: 0, across: 0, drop: 0, climb: false, wade: 0 },
  hp: 32,
  mass: 34,
  nourish: 2,
  lift: 1,
  traits: { flammable: 2, conductive: true },
  poise: 9,
  daze: 2.2,
  pace: { walk: 5.6, run: 10.5, accel: 16, turn: 2.6 },
  sight: { range: 44, cone: -0.3 },
  hearing: 0.9,
  flies: true,
  appetite: 200,
  stamina: 260,
  voice: { hurt: 'shears.hurt', death: 'shears.death' },
  mind(c) {
    const duty: Duties = { seen: new Set(), toll: null, tired: c.game.time + 4 + 6 * c.rand() };
    c.each = () => {
      if (c.act === 'fly' && c.rand() < 0.0025) c.say('shears.wings');
    };
    c.rung = (r) => {
      if (r.loud < 0.12 || c.dead) return true;
      if (c.asleep) c.asleep = false;
      // Whatever it was holding, it puts its hand to its hat.
      if (c.holding()) c.release(0);
      c.busy = 0;
      if (c.current?.name !== 'paying its respects') duty.toll = { at: r.at.clone(), until: c.game.time + 6 };
      return true;
    };
    return [panic(c), shelter(c, { speed: 8, resting: 'bow' }), haul(c, duty), mourn(c, duty), hunt(c, duty), quarrel(c), dine(c, duty), rest(c), circle(c)];
  },
  // The screw is easy to reach while it has its head down.
  armour: (c) => (c.act === 'bow' || c.act === 'eat' || c.daze > 0 ? 1.6 : 1),
};
export default shears;
