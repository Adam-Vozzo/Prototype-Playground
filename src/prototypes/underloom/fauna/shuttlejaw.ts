/** Shuttlejaw: the predator. Stalks, opens, lunges, and takes what it catches home. Light hurts its feelings. */
import type { Entity, Hit, V3 } from '../game/types';
import { dread, foremost, home, investigate, panic, shelter, sleep, wander, type Behaviour, type Known } from './brain';
import { Creature, type Nature } from './creature';
import { opine, opinion, regard } from './relations';
import { clamp, flat, forward, inside, yawTo } from './society';

const OPEN = new Set(['windup', 'lunge', 'recover', 'roar']);
/** Is the pale inside of its mouth showing? */
const palate = (c: Creature) => OPEN.has(c.act);

/** The one attack: open wide (the warning), throw the whole body, close. Used on dinner and on rivals alike. */
function lunger(c: Creature) {
  let phase: 'ready' | 'open' | 'fly' | 'shut' = 'ready',
    victim: Entity | null = null,
    met = false;
  const aim = c.pos.clone(),
    jaws = c.pos.clone(),
    way = c.pos.clone();
  /** Whatever is between the jaws this instant. */
  const caught = (): Entity | null => {
    for (const e of c.society.bodies) {
      if (e === c || e.gone || e.carriedBy) continue;
      const y = clamp(jaws.y, e.pos.y, e.pos.y + e.height);
      if (Math.hypot(e.pos.x - jaws.x, e.pos.z - jaws.z) > 0.7 + Math.min(e.radius, 0.6) || Math.abs(y - jaws.y) > 0.6) continue;
      if (e instanceof Creature && (e.tucked || e.dead || e.species === 'heddle')) continue;
      return e;
    }
    return null;
  };
  return {
    get busy() {
      return phase !== 'ready';
    },
    start(who: Entity, at: V3): boolean {
      // Not off the edge of something. It has only the one spine.
      if (phase !== 'ready' || !c.landing(at) || !c.society.mayAttack(c, who)) return false;
      victim = who;
      aim.copy(at);
      phase = 'open';
      met = false;
      const warn = 0.62 - 0.1 * c.self.temper.bold;
      c.busy = warn + 1.6;
      c.halt();
      c.play('windup', warn, true);
      c.say('jaw-open', 9, 'jaws');
      return true;
    },
    cancel() {
      phase = 'ready';
    },
    /** Call every frame while busy. Says what happened when it is over. */
    run(ghost: V3 | null): 'busy' | 'caught' | 'bit' | 'missed' {
      c.menace = 1;
      if (phase === 'open') {
        // It stops following you a moment before it goes: that moment is your chance.
        if (ghost && c.actTime < 0.24) {
          aim.copy(ghost);
          if (victim) aim.addScaledVector(victim.vel, 0.16);
        }
        c.watch(aim, 1.2);
        c.play('windup');
        if (!c.over) return 'busy';
        phase = 'fly';
        forward(yawTo(c.pos, aim), way);
        const far = clamp(flat(aim, c.pos) + 0.6, 1.5, 5.2);
        c.launch(way.x * (6.5 + far * 1.5), clamp((aim.y - c.pos.y) * 5, 0, 6) + 2.6, way.z * (6.5 + far * 1.5), 0.42);
        c.play('lunge', 0.44, true);
        c.say('jaw-bite', 10, 'jaws');
        return 'busy';
      }
      if (phase === 'fly') {
        c.play('lunge');
        jaws.copy(c.pos).addScaledVector(forward(c.yaw, way), 1.1).setY(c.pos.y + 0.46);
        const e = met ? null : caught();
        if (e) {
          met = true;
          const small = (e.mass ?? 40) < 12;
          // Hold first, hurt second: once bitten, people jump.
          const held = e.kind !== c.kind && c.grab(e);
          const got = c.strike(e, 'bite', small ? 0.3 : 1, small || held ? 0 : 4);
          if (held || got === 'hurt' || got === 'dead') c.vel.multiplyScalar(0.25);
          if (held) {
            phase = 'ready';
            c.busy = 0;
            return 'caught';
          }
        }
        if (!c.over) return 'busy';
        phase = 'shut';
        c.play('recover', met ? 0.7 : 1.05, true);
        return 'busy';
      }
      c.play('recover');
      if (!c.over) return 'busy';
      phase = 'ready';
      c.busy = 0;
      return met ? 'bit' : 'missed';
    },
  };
}

function hunt(c: Creature): Behaviour {
  const attack = lunger(c);
  let prey: Known | null = null,
    chasing = false,
    wind = 1,
    sulk = 0,
    stare = 0,
    lurk = 0,
    hole: V3 | null = null,
    post = c.pos.clone();
  const front = { at: c.pos.clone(), radius: 7, weight: 9 };
  const { pace } = c.nature;
  // Things that are up in the air and staying there are only an annoyance; in reach they are dinner.
  const pick = () => foremost(c, 'eats', 30, (k) => !(k.who instanceof Creature && k.who.flies) || (k.d < 5 && k.ghost.pos.y < c.pos.y + 0.9));
  const give = (seconds: number, why: string) => {
    if (c.game.time < sulk) return;
    c.halt();
    sulk = c.game.time + seconds;
    c.busy = 0;
    if (prey) c.society.note(`${c.name} gave up on ${prey.who.name ?? prey.who.kind}: ${why}`);
  };
  return {
    name: 'hunting',
    want() {
      if (attack.busy) return 0.95;
      const now = c.game.time;
      // Sulking stops when somebody hits it.
      if (c.holding() || now < c.wary || (now < sulk && !(c.sore && now - c.sore.when < 2))) return 0;
      const k = pick();
      if (!k) return 0;
      // Hunger makes it bold. An insult does too.
      const appetite = c.needs.hunger < 0.25 ? 0 : 0.25 + 0.75 * c.needs.hunger,
        insult = opinion(c, k.who) < -0.3 && k.d < 9 ? 0.75 : 0;
      const s = k.score * Math.max(appetite, insult) * (1 - c.society.glareAt(k.ghost.pos));
      return s > 0.05 ? 0.33 + 0.5 * Math.min(1, s * 1.5) : 0;
    },
    enter() {
      prey = pick();
      chasing = false;
      wind = 1;
      stare = 0;
      hole = null;
      if (prey) c.society.note(`${c.name} is after ${prey.who.name ?? prey.who.kind}`);
    },
    run(dt) {
      if (!attack.busy) prey = pick() ?? prey;
      if (!prey) return;
      const { ghost, who } = prey,
        d = flat(ghost.pos, c.pos),
        dy = ghost.pos.y - c.pos.y;
      c.target = who;
      if (attack.busy) {
        const how = attack.run(ghost.visible ? ghost.pos : null);
        // It has its pride, and its wind.
        if (how === 'missed') {
          wind -= 0.3;
          chasing = true;
        }
        return;
      }
      if (c.holding()) return;
      c.look = ghost.pos;
      const here = c.society.glareAt(c.pos),
        there = c.society.glareAt(ghost.pos);
      if (here > 0.3 && there >= here) {
        // They are in the light. Prowl, hiss, and give it up.
        c.doing = 'hissing at the light';
        c.play('alert');
        c.menace = 0.3;
        if ((stare += dt) > 2) {
          c.say('jaw-hiss', 8, 'jaws');
          give(9, 'too bright');
        }
        return;
      }
      if (hole) {
        // Not on the doorstep, where it can be smelt: a little way off, low, and very patient.
        if ((lurk += dt) > 11 + 12 * (1 - c.self.temper.bold)) return give(6, 'gone to ground');
        if (ghost.visible) {
          hole = null;
          c.doing = 'chasing';
          wind = Math.max(wind, 0.6);
        } else {
          c.doing = 'waiting by the hole';
          c.menace = 0.5;
          ghost.certainty = Math.max(ghost.certainty, 0.4);
          ghost.pos.copy(hole);
          if (lurk < 5 && c.go(post, 2, 0.8, 'stalk') === 'going') return;
          c.watch(hole);
          return c.play('stalk');
        }
      }
      if (ghost.visible && d < 4.4 && Math.abs(dy) < 1.4 && attack.start(who, ghost.pos)) return;
      if (!ghost.visible && d < (chasing ? 2.6 : 1.6)) {
        // Went to ground here. Nothing that goes to ground stays there.
        if (!chasing) return c.senses.missed(ghost);
        hole = ghost.pos.clone();
        lurk = 0;
        post = c.nav?.stroll(hole, 4.5, c.body, c.rand, c.home) ?? c.pos.clone();
        return;
      }
      const runs = ghost.vel.length() > 2.6 && ghost.visible;
      if (!chasing && d < 15 && (runs || d < 3.2)) {
        chasing = true;
        if (wind > 0.9) c.say('jaw-hiss', 10, 'jaws');
      }
      if (chasing) {
        c.doing = 'chasing';
        c.menace = 0.85;
        wind -= dt / (5.5 + 3 * c.self.temper.bold);
        if (wind <= 0) return give(8 + 6 * c.rand(), 'out of breath');
        if (c.go(ghost.pos, pace.run * (0.88 + 0.2 * c.self.temper.bold), 1, 'run') === 'lost') give(7, 'no way there');
        return;
      }
      // Stalking: come at it from behind, and stop being there when it looks.
      c.doing = 'stalking';
      c.menace = 0.4;
      forward(who.yaw, front.at).multiplyScalar(5).add(ghost.pos);
      c.shun.push(front);
      const watched = ghost.visible && d < 17 && Math.cos(who.yaw - yawTo(who.pos, c.pos)) > 0.5;
      if (watched && stare < 2.2) {
        stare += dt;
        c.watch(ghost.pos, 0.4);
        return c.play('stalk');
      }
      if (!watched) stare = Math.max(0, stare - dt * 0.6);
      if (c.go(ghost.pos, watched ? 1 : 2.7, 1.2, 'stalk') === 'lost') give(10, 'no way there');
    },
    leave() {
      attack.cancel();
    },
  };
}

/** Hungry and nothing in sight: go where dinner usually is. Its nose is good to within a room or so. */
function prowl(c: Creature): Behaviour {
  let to: V3 | null = null,
    again = 0;
  const scent = () => {
    let best: V3 | null = null,
      score = -Infinity;
    for (const o of c.society.bodies) {
      if (o.gone || o.carriedBy || regard(c, o).bond !== 'eats' || (o instanceof Creature && o.flies)) continue;
      if (c.home && !(c.caged ? c.home.containsPoint(o.pos) : inside(c.home, o.pos))) continue;
      const s = -o.pos.distanceTo(c.pos) + c.rand() * 25;
      if (s > score) {
        score = s;
        best = o.pos;
      }
    }
    return best && (c.nav?.stroll(best, 3 + c.rand() * 5, c.body, c.rand, c.home) ?? null);
  };
  return {
    name: 'on the prowl',
    want: () => (c.game.time < again || c.needs.hunger < 0.35 ? 0 : 0.14 + 0.2 * c.needs.hunger),
    enter() {
      to = scent();
      if (!to) again = c.game.time + 5;
    },
    run() {
      if (!to) return;
      const went = c.go(to, c.nature.pace.walk * 1.25, 1.2);
      if (went === 'going' && c.stuck < 3) return;
      // Stand, listen, look about, choose again.
      again = c.game.time + 1.5 + c.rand() * 3;
    },
  };
}

/** Home with dinner. */
function drag(c: Creature): Behaviour {
  let meal = 0,
    worry = 0,
    there = false;
  return {
    name: 'dragging it home',
    want: () => (c.holding() ? 0.92 : 0),
    enter() {
      meal = 0;
      worry = 0;
      there = false;
      c.society.tally.drags++;
      if (c.hold) c.society.note(`${c.name} caught ${c.hold.name ?? c.hold.kind}`);
    },
    run(dt) {
      const e = c.holding();
      if (!e) return;
      c.target = e;
      c.menace = 0.9;
      if (!there) {
        const light = (e.mass ?? 40) < 12;
        c.backwards = !light;
        const den = c.den ?? c.caged,
          went = den ? c.go(den, light ? 3.4 : 2.1, 0.8, light ? 'carry' : 'drag') : 'there';
        if (went === 'going') return;
        there = true;
        c.doing = 'eating';
      }
      c.menace = 0.6;
      c.play('eat');
      if ((e.hp ?? 0) > 0) {
        if ((worry -= dt) > 0) return;
        worry = 1.3;
        c.say('jaw-bite', 5, 'jaws');
        const got = c.strike(e, 'bite', 'seize' in e ? 1 : 3, 0);
        if (got === 'dead' && 'seize' in e) c.release(0);
        return;
      }
      if ((meal += dt) < 1.7) return;
      meal = 0;
      c.say('eat', 4, 'eating');
      if (c.devour(e)) c.feed(0.6, e.kind);
      else c.release(0);
    },
    leave() {
      c.release(1);
    },
  };
}

/** Something is already dead. How convenient. */
function scavenge(c: Creature): Behaviour {
  let body: Creature | null = null,
    meal = 0;
  const find = () => {
    let best: Creature | null = null,
      reach = 17;
    for (const o of c.society.creatures) {
      if (!o.dead || !o.nourish || o.gone || o.carriedBy || o.species === c.species) continue;
      const d = o.pos.distanceTo(c.pos);
      if (d < reach && c.society.glareAt(o.pos) < 0.5) {
        reach = d;
        best = o;
      }
    }
    return best;
  };
  return {
    name: 'smelling dinner',
    want() {
      if (c.needs.hunger < 0.3 || c.holding()) return 0;
      if (!body || body.gone || body.carriedBy) body = find();
      return body ? 0.3 + 0.35 * c.needs.hunger : 0;
    },
    run(dt) {
      if (!body || body.gone) return;
      c.look = body.pos;
      const went = c.go(body.pos, c.nature.pace.walk * 1.6, 0.95);
      if (went === 'lost') body = null;
      if (went !== 'there' || !body || c.grab(body)) return;
      c.play('eat');
      if ((meal += dt) < 1.6) return;
      meal = 0;
      if (c.devour(body)) c.feed(0.6, body.kind);
    },
  };
}

const cowed = new WeakMap<Creature, { of: Entity; until: number }>();
/** Two of them in one place is one too many. Roar, compare, and one of them remembers an appointment. */
function rivalry(c: Creature): Behaviour {
  const attack = lunger(c);
  let foe: Known | null = null,
    roared = false,
    over = 0,
    blows = 0;
  const might = (o: Creature) =>
    (o.hp / o.hpMax) * (0.7 + 0.8 * o.self.temper.bold) + (o.den && flat(o.den, o.pos) < 9 ? 0.35 : 0) + (o.hold ? 0.15 : 0);
  return {
    name: 'seeing off a rival',
    want() {
      if (attack.busy) return 0.95;
      if (c.game.time < over || c.holding()) return 0;
      const k = foremost(c, 'rivals', 13);
      return k && k.ghost.certainty > 0.5 && k.force > 0.15 ? 0.45 + 0.4 * k.score : 0;
    },
    enter() {
      foe = foremost(c, 'rivals', 13);
      roared = false;
      blows = 0;
    },
    run() {
      if (!foe || foe.who.gone || foe.who.hp === 0) return void (over = c.game.time + 5);
      const { ghost, who } = foe,
        now = c.game.time,
        d = flat(ghost.pos, c.pos);
      c.target = who;
      c.menace = 0.5;
      if (attack.busy) {
        if (attack.run(ghost.pos) !== 'busy' && ++blows >= 2) over = now + 20;
        return;
      }
      c.watch(ghost.pos, 0.8);
      if (!roared) {
        if (c.act !== 'roar') {
          c.play('roar', 1.5, true);
          c.busy = 1.5;
          c.say('jaw-roar', 28, 'roar');
          c.game.shake(0.25, c.pos);
          c.society.note(`${c.name} roared at ${who.name ?? who.kind}`);
        } else c.play('roar');
        if (!c.over) return;
        roared = true;
        if (!(who instanceof Creature) || who.species !== c.species) return;
        const edge = might(c) - might(who);
        if (edge < -0.12) {
          over = now + 25;
          opine(c, who, 0.3); // respect
          cowed.set(c, { of: who, until: now + 9 });
          c.society.note(`${c.name} thought better of it`);
        } else if (edge > 0.12) over = now + 25;
        return;
      }
      if (d < 4.2) attack.start(who, ghost.pos);
      else if (d > 14 || c.go(ghost.pos, c.nature.pace.run * 0.6, 1.5) === 'lost') over = now + 10;
    },
    leave() {
      attack.cancel();
    },
  };
}

/** Out of the light, away from whatever is worse than itself. */
function retreat(c: Creature): Behaviour {
  let to: V3 | null = null,
    from: V3 | null = null,
    again = 0;
  const cause = (): { from: V3; level: number } | null => {
    // Badly hurt: drop everything, go home and think about it.
    const { sore } = c,
      enough = c.caged ? 0 : sore?.who instanceof Creature ? 0.6 : 0.3;
    if (sore && !sore.who.gone && c.hp < c.hpMax * enough && c.game.time - sore.when < 14 && sore.who.pos.distanceTo(c.pos) < 18)
      return { from: sore.who.pos, level: 0.94 };
    const glare = c.society.glareAt(c.pos);
    if (glare > 0.5) {
      const f = c.society.fire(c.pos, 12);
      if (f) return { from: f.pos, level: 0.75 + 0.2 * glare };
    }
    const cow = cowed.get(c);
    if (cow && c.game.time < cow.until && !cow.of.gone) return { from: cow.of.pos, level: 0.8 };
    const d = dread(c);
    if (d && d.level > (c.holding() ? 0.75 : 0.5)) return { from: d.of.ghost.pos, level: 0.45 + 0.5 * d.level };
    return null;
  };
  return {
    name: 'backing off',
    urgent: true,
    want: () => cause()?.level ?? 0,
    enter() {
      to = null;
      from = cause()?.from ?? null;
      c.busy = 2.5;
      c.release(1);
      c.say('jaw-hiss', 7, 'jaws');
    },
    run(dt) {
      from = cause()?.from ?? from;
      if (!from) return;
      if (!to || (again -= dt) <= 0) {
        again = 2;
        const den = c.den && flat(c.den, from) > 7 && c.society.glareAt(c.den) < 0.4 ? c.den : null;
        to = den ?? c.nav?.refuge(c.pos, from, c.body, c.rand, c.home) ?? null;
      }
      if (!to) return c.play('alert');
      if (c.go(to, c.nature.pace.run * 0.8, 1) === 'lost') to = null;
    },
  };
}

export const shuttlejaw: Nature = {
  species: 'shuttlejaw',
  body: { radius: 0.55, height: 0.95, step: 0.5, up: 2.1, across: 4.2, drop: 8, climb: true, wade: 1.2 },
  hp: 110,
  mass: 95,
  nourish: 3,
  traits: { flammable: 5 },
  poise: 12,
  daze: 1.5,
  braced: true,
  pace: { walk: 2.1, run: 7.6, accel: 26, turn: 4.6 },
  sight: { range: 26, cone: -0.1 },
  hearing: 1.1,
  shy: true,
  appetite: 130,
  stamina: 260,
  voice: { hurt: 'jaw-hiss', death: 'jaw-roar' },
  armour(c, hit: Hit) {
    const along = hit.dir.x * Math.sin(c.yaw) + hit.dir.z * Math.cos(c.yaw);
    if (hit.kind === 'plunge' || hit.kind === 'burn' || hit.kind === 'shock' || hit.kind === 'beat') return 1;
    // Lately staggered, it keeps its plates shut: the open mouth is still open.
    if (along > -0.35) return c.act !== 'stagger' && c.game.time < c.firm ? 0.6 : 1;
    // Straight into the open mouth is the one place it is soft.
    if (palate(c)) return hit.kind === 'pin' ? 2.6 : 1.8;
    return hit.kind === 'pin' ? 0 : 0.35;
  },
  mind(c) {
    const ahead = c.pos.clone();
    c.focus = (out) => {
      out.copy(c.pos).setY(c.pos.y + 0.52);
      return palate(c) ? out.addScaledVector(forward(c.yaw, ahead), 1.05) : out;
    };
    c.each = () => {
      c.visibility = c.act === 'stalk' ? 0.45 : c.asleep ? 0.5 : 1;
    };
    return [
      panic(c),
      shelter(c, { speed: 5, resting: 'sleep' }),
      retreat(c),
      drag(c),
      hunt(c),
      prowl(c),
      rivalry(c),
      scavenge(c),
      investigate(c, {
        speed: 2.8,
        interest: (kind) => (/alarm|squeal|step|thud|smash|bell|chatter/.test(kind) ? 0.35 + 0.65 * c.needs.hunger : 0),
      }),
      sleep(c, { speed: 2.2 }),
      wander(c, {
        speed: 2,
        far: 16,
        pause: [2, 6],
        high: true,
        idle: () => home(c) && c.needs.hunger < 0.3 && c.play('sleep'),
      }),
    ];
  },
};
