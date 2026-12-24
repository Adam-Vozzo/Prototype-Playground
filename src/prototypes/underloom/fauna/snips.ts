/** Snips: scissors with opinions. Hangs about, cuts what is stretched, steals what shines, bullies Shuttlejaws in numbers. */
import * as T from 'three';
import type { Entity, Player, V3 } from '../game/types';
import { dread, foremost, panic, shelter, sleep, type Behaviour, type Known } from './brain';
import { Creature, type Nature } from './creature';
import { opinion } from './relations';
import { clamp, flat } from './society';

/** Somewhere to hang: a given perch, or the underside of something. */
function perch(c: Creature, from?: V3): V3 | null {
  const list = c.perches.length ? c.perches : c.nav?.hooks.map((h) => h.at);
  if (!list?.length) return null;
  let best: V3 | null = null,
    score = Infinity;
  for (let k = 0; k < 12; k++) {
    const p = list[(c.rand() * list.length) | 0];
    if (c.home && !c.home.containsPoint(p)) continue;
    if (c.society.creatures.some((o) => o !== c && o.mode === 'hang' && flat(o.pos, p) < 0.9)) continue;
    const s = p.distanceTo(c.pos) * 0.4 - (from ? p.distanceTo(from) : 0) + c.rand() * 14 + (c.sees(p) ? 0 : 9);
    if (s < score) {
      score = s;
      best = p;
    }
  }
  return best;
}
/** Fly up under a hook point and take hold of it. True once hanging. */
function settle(c: Creature, at: V3, speed: number): 'going' | 'there' | 'lost' {
  if (c.mode === 'hang') return 'there';
  under.set(at.x, at.y - c.height - 0.1, at.z);
  const went = c.go(under, speed, 0.5, 'fly');
  if (went === 'there') c.hang(at);
  return went;
}
const under = new T.Vector3();

function roost(c: Creature): Behaviour {
  let at: V3 | null = null,
    stay = 0,
    lap = 0;
  return {
    name: 'hanging about',
    want: () => 0.16,
    enter() {
      stay = 0;
      at = null;
    },
    run(dt) {
      if (!at) {
        // A turn round the room first, to see what has been left lying about.
        if ((lap -= dt) > 0) return hover(c);
        at = perch(c);
        stay = 5 + c.rand() * 12;
        if (!at) return hover(c);
      }
      const went = settle(c, at, c.nature.pace.walk);
      if (went === 'lost') at = null;
      if (went !== 'there') return;
      c.play('perch');
      if ((stay -= dt) < 0) {
        at = null;
        lap = 3 + c.rand() * 7;
        hover(c);
      }
    },
  };
}
/** Round and round, wider for some than for others. */
function hover(c: Creature) {
  const a = c.game.time * 0.55 + c.id,
    r = 6 + 6 * c.self.temper.bold,
    o = c.trailhead;
  under.set(o.x + Math.sin(a) * r, o.y + 1 + Math.sin(a * 1.7) * 1.5, o.z + Math.cos(a) * r);
  c.go(under, c.nature.pace.walk, 0.6, 'fly');
}

function flee(c: Creature): Behaviour {
  let to: V3 | null = null;
  return {
    name: 'making itself scarce',
    want() {
      const d = dread(c);
      if (d && d.level > 0.35) return 0.5 + 0.4 * d.level;
      return c.needs.fear > 0.45 ? 0.62 : 0;
    },
    enter() {
      const from = dread(c)?.of.ghost.pos ?? c.target?.pos ?? c.pos;
      to = perch(c, from) ?? c.den;
      c.say('snips-screech', 6, 'screech');
    },
    run() {
      if (!to) return hover(c);
      const went = settle(c, to, c.nature.pace.run * 0.8);
      if (went === 'there') c.play('perch');
      if (went === 'lost') to = perch(c);
    },
  };
}

/** Anything stretched tight is an invitation. Yours most of all, because you are on the end of it. */
function snip(c: Creature): Behaviour {
  let prey: { e: Entity; hanging: boolean } | null = null,
    phase: 'climb' | 'dive' = 'climb',
    rest = c.rand() * 10,
    wind = 0;
  const at = c.pos.clone();
  const point = (): V3 | null => {
    if (!prey || prey.e.gone || (prey.hanging && c.society.fallen.has(prey.e))) return null;
    if (prey.hanging) return at.copy(prey.e.pos).setY(prey.e.pos.y + prey.e.height + 0.3);
    const line = (prey.e as Player).line;
    if (!line || line.mode === 'fire' || line.mode === 'back') return null;
    return at.copy(prey.e.pos).setY(prey.e.pos.y + prey.e.height).lerp(line.to, 0.45);
  };
  const find = () => {
    for (const k of c.known) {
      if (!('cutLine' in k.who) || !k.ghost.visible || k.d > 22 || opinion(c, k.who) > 0.4) continue;
      prey = { e: k.who, hanging: false };
      if (point()) return true;
    }
    // A lamp with a Shuttlejaw under it is worth a detour. So, now and then, is a lamp.
    for (const e of c.society.hanging) {
      if (e.gone || !e.cut || e.pos.distanceTo(c.pos) > 20) continue;
      const foe = c.known.some((k) => k.bond === 'mobs' && flat(k.ghost.pos, e.pos) < 1.3 && k.ghost.pos.y < e.pos.y);
      if (foe || c.rand() < 0.002 + 0.006 * c.self.temper.bold) {
        prey = { e, hanging: true };
        return true;
      }
    }
    prey = null;
    return false;
  };
  return {
    name: 'cutting something',
    want() {
      if (c.game.time < rest || c.asleep) return 0;
      if (c.current?.name === 'cutting something') return point() ? 0.75 : 0;
      return find() ? 0.72 : 0;
    },
    enter() {
      phase = 'climb';
      wind = 0;
    },
    run(dt) {
      const p = point();
      if (!prey || !p) return;
      c.target = prey.e;
      c.look = p;
      if (phase === 'climb') {
        // Up above first, blades open, with a noise: the warning.
        under.copy(p);
        const away = Math.max(0.5, flat(c.pos, p));
        under.x += ((c.pos.x - p.x) / away) * 3;
        under.z += ((c.pos.z - p.z) / away) * 3;
        under.y += 2.2;
        c.menace = 0.5;
        const went = c.go(under, c.nature.pace.run * 0.7, 1.4, 'fly');
        if (went === 'lost') rest = c.game.time + 10;
        if (went !== 'there') return;
        if (!wind) c.say('snips-screech', 9, 'screech');
        c.watch(p);
        c.play('dive');
        if ((wind += dt) > 0.45) phase = 'dive';
        return;
      }
      c.menace = 0.8;
      // The blades open on the way in and meet as it arrives.
      if (p.distanceTo(c.pos) < 2.6) c.play('snip', 0.45);
      if (c.go(p, c.nature.pace.run * 1.1, 0.75, 'dive') !== 'there') return;
      c.say('snips-snip', 5, 'snip');
      let cut = true;
      if (prey.hanging) {
        cut = prey.e.cut?.(c.game, c) ?? false;
        c.society.fallen.add(prey.e);
      } else (prey.e as Player).cutLine();
      if (cut) c.society.note(`${c.name} cut ${prey.hanging ? 'down a ' + prey.e.kind : 'the line of ' + (prey.e.name ?? prey.e.kind)}`);
      c.needs.wonder = 0;
      rest = c.game.time + 14 + c.rand() * 12;
      prey = null;
    },
  };
}

/** Curiosity: circle whatever it is, and if it has strings, see what they do. */
function meddle(c: Creature): Behaviour {
  let of: Known | null = null,
    rest = 0,
    left = 0,
    near = false;
  return {
    name: 'taking an interest',
    want() {
      if (c.game.time < rest) return 0;
      const k = foremost(c, 'curious', 18);
      return k && k.ghost.certainty > 0.3 ? 0.17 + 0.4 * k.score : 0;
    },
    enter() {
      of = foremost(c, 'curious', 18);
      left = 5 + 6 * c.rand();
      near = c.rand() < 0.5;
    },
    run(dt) {
      if (!of || of.who.gone || (left -= dt) < 0) return void (rest = c.game.time + 15 + c.rand() * 25);
      const { who, ghost } = of,
        a = c.game.time * 1.1 + c.id;
      c.target = who;
      c.look = ghost.pos;
      if (near && who.height > 4) {
        under.copy(ghost.pos).y += who.height * 0.7;
        if (c.go(under, c.nature.pace.walk, 1.4, 'fly') !== 'there') return;
        near = false;
        c.play('snip', 0.3, true);
        c.game.sound.play('heddle-string', c.pos, { pitch: 1.6 });
        (who as Partial<Creature>).rig?.pluck?.((c.rand() * 8) | 0);
        c.society.note(`${c.name} plucked ${who.name ?? who.kind}`);
        return;
      }
      under.set(ghost.pos.x + Math.sin(a) * 3.4, ghost.pos.y + who.height + 1.8, ghost.pos.z + Math.cos(a) * 3.4);
      c.go(under, c.nature.pace.walk * 1.1, 0.4, 'fly');
    },
  };
}

/** Small, bright and on the floor means it was left for somebody. */
function steal(c: Creature): Behaviour {
  let loot: Entity | null = null,
    eyed = 0,
    bored = 0,
    raid = c.game.time + 30 + 150 * c.rand();
  const nest = () => c.den ?? c.trailhead;
  const wants = (e: Entity) =>
    !e.gone && !e.carriedBy && (e.tags.has('pickup') || (e.tags.has('pin') && !!e.carry)) && e.vel.lengthSq() < 1 && !hoarded(e);
  /** In somebody's nest already. The greedy don't let that stop them, but they do let it wait. */
  const hoarded = (e: Entity) => {
    if (flat(e.pos, nest()) < 2.2) return true;
    if (c.game.time > raid) return false;
    return c.society.creatures.some((o) => o !== c && o.species === c.species && !o.dead && flat(e.pos, o.den ?? o.trailhead) < 2.2);
  };
  return {
    name: 'taking something shiny',
    want() {
      if (c.holding()) return 0.7;
      if (c.game.time < bored) return 0;
      if (!loot || !wants(loot)) {
        loot = null;
        let reach = 24;
        for (const e of c.society.shiny) {
          if (!wants(e)) continue;
          const d = e.pos.distanceTo(c.pos);
          if (d < reach && !c.known.some((k) => k.ghost.visible && k.who.pos.distanceTo(e.pos) < 2 + 3 * (1 - c.self.temper.bold))) {
            reach = d;
            loot = e;
          }
        }
        if (!loot) bored = c.game.time + 2;
        // Looks at it first with one handle, then the other. That is your chance to pick it up.
        eyed = c.game.time + 1.5 + 2.5 * (1 - c.self.temper.bold);
      }
      if (c.game.time < eyed) return 0;
      return loot ? 0.3 + 0.25 * c.self.temper.greedy : 0;
    },
    run() {
      const e = c.holding();
      if (e) {
        under.copy(nest()).y += 0.7;
        const went = c.go(under, c.nature.pace.walk * 1.2, 0.8, 'fly');
        if (went === 'going') return;
        c.play('steal', 0.4);
        c.release(0.6);
        c.society.note(`${c.name} added ${e.name ?? e.kind} to the hoard`);
        bored = c.game.time + 25;
        if (c.game.time > raid) raid = c.game.time + 60 + 200 * (1 - c.self.temper.greedy);
        loot = null;
        return;
      }
      if (!loot || !wants(loot)) return;
      c.look = loot.pos;
      under.copy(loot.pos).y += 0.1;
      const went = c.go(under, c.nature.pace.run * 0.8, 0.7, flat(loot.pos, c.pos) < 5 ? 'dive' : 'fly');
      if (went === 'lost') bored = c.game.time + 8;
      if (went !== 'there') return;
      c.play('steal', 0.35, true);
      if (c.grab(loot)) c.say('snips-snip', 4, 'snip');
      else bored = c.game.time + 6;
    },
    leave() {
      c.release(0.5);
    },
  };
}

/** Circle, scream, dive, nip, repeat. One is a nuisance; three are a reason to drop your dinner. */
function mob(c: Creature): Behaviour {
  let foe: Known | null = null,
    dive = 0,
    diving = false,
    tired = 0,
    began = 0;
  const pick = () => {
    const m = foremost(c, 'mobs', 24),
      r = foremost(c, 'rivals', 16);
    return m && r ? (m.score > r.score ? m : r) : (m ?? r);
  };
  return {
    name: 'mobbing',
    want() {
      if (c.game.time < tired || c.hp < c.hpMax * 0.4) return 0;
      const k = pick();
      if (!k || k.ghost.certainty < 0.25) return 0;
      // The point is to be rid of it. Once it is limping, the point is made.
      if (k.bond === 'mobs' && (k.who.hp ?? 1) < (k.who.hpMax ?? 1) * 0.45) return 0;
      let friends = 0;
      for (const o of c.society.creatures) if (o !== c && !o.dead && o.species === c.species && o.pos.distanceTo(k.ghost.pos) < 16) friends++;
      const theft = k.who instanceof Creature && k.who.hold ? 0.12 : 0;
      return 0.18 + 0.3 * k.score + 0.09 * Math.min(3, friends) + 0.14 * c.self.temper.bold + theft - (k.who instanceof Creature && k.who.asleep ? 0.25 : 0);
    },
    enter() {
      foe = pick();
      dive = 1 + c.rand() * 2;
      diving = false;
      began = c.game.time;
      c.say('snips-screech', 18, 'screech');
      if (foe) c.society.note(`${c.name} started on ${foe.who.name ?? foe.who.kind}`);
    },
    run(dt) {
      foe = pick() ?? foe;
      if (!foe || foe.who.gone) return;
      const { ghost, who } = foe,
        now = c.game.time;
      c.target = who;
      c.look = ghost.pos;
      if (now - began > 16 + 10 * c.self.temper.bold) {
        tired = now + 55;
        return;
      }
      if (diving) {
        c.menace = 0.9;
        dive -= dt;
        if (dive > 0) {
          // Hangs there a moment, red at the edges, so you can see it coming.
          c.watch(ghost.pos);
          return c.play('dive');
        }
        under.copy(ghost.pos).y += who.height * 0.8;
        if (under.distanceTo(c.pos) < 2.6) c.play('snip', 0.45);
        const went = c.go(under, c.nature.pace.run * 1.1, 0.7 + Math.min(0.5, who.radius), 'dive');
        if (went === 'going' && dive > -1.6) return;
        if (went === 'there' && ghost.visible) {
          c.say('snips-snip', 5, 'snip');
          c.strike(who, 'claw', who instanceof Creature ? 0.15 : 1, 2);
        }
        diving = false;
        dive = 1.6 + c.rand() * 2.2;
        c.vel.y = Math.max(c.vel.y, 5);
        return;
      }
      c.menace = 0.45;
      const a = now * 1.5 + c.id * 2.1;
      under.set(ghost.pos.x + Math.sin(a) * 3.6, ghost.pos.y + 3.2 + Math.sin(a * 2.3) * 0.5, ghost.pos.z + Math.cos(a) * 3.6);
      c.go(under, c.nature.pace.walk * 1.5, 0.3, 'fly');
      if ((dive -= dt) < 0 && c.society.mayAttack(c, who)) {
        diving = true;
        dive = 0.35;
        c.say('snips-screech', 14, 'screech');
      }
    },
  };
}

/** Come down to what somebody else has finished with. */
function pick(c: Creature): Behaviour {
  let body: Creature | null = null,
    peck = 0;
  return {
    name: 'picking at the dead',
    want() {
      if (c.needs.hunger < 0.35) return 0;
      if (!body || body.gone || body.carriedBy) {
        body = null;
        let reach = 24;
        for (const o of c.society.creatures) {
          if (!o.dead || !o.nourish || o.carriedBy || o.species === c.species) continue;
          const d = o.pos.distanceTo(c.pos);
          if (d < reach) {
            reach = d;
            body = o;
          }
        }
      }
      return body ? 0.2 + 0.4 * c.needs.hunger : 0;
    },
    run(dt) {
      if (!body) return;
      under.copy(body.pos).y += 0.2;
      c.look = body.pos;
      const went = c.go(under, c.nature.pace.walk, 0.8, 'fly');
      if (went === 'lost') body = null;
      if (went !== 'there' || !body) return;
      c.play('eat');
      if ((peck += dt) < 2) return;
      peck = 0;
      if (c.devour(body)) c.feed(0.6, body.kind);
    },
  };
}

export const snips: Nature = {
  species: 'snips',
  body: { radius: 0.28, height: 0.5, step: 0.3, up: 0, across: 0, drop: 0, climb: false, wade: 0 },
  hp: 10,
  mass: 6,
  nourish: 1,
  traits: { flammable: 3, conductive: true },
  poise: 5,
  daze: 1.6,
  pace: { walk: 4.6, run: 10.5, accel: 26, turn: 5.5 },
  sight: { range: 26, cone: -0.5 },
  hearing: 1,
  flies: true,
  appetite: 160,
  stamina: 150,
  voice: { hurt: 'snips-screech', death: 'snips-screech' },
  mind(c) {
    let bed: V3 | null = null;
    c.each = () => {
      c.visibility = c.mode === 'hang' ? 0.5 : 1;
      if (c.mode === 'hang' && !c.asleep) c.needs.tired = clamp(c.needs.tired - 0.0006);
    };
    const nap = sleep(c, { speed: 5 });
    return [
      panic(c),
      shelter(c, { speed: 7, resting: 'perch' }),
      flee(c),
      snip(c),
      mob(c),
      steal(c),
      pick(c),
      meddle(c),
      {
        ...nap,
        name: 'sleeping upside down',
        want: () => (c.asleep ? (c.needs.tired > 0.05 ? 0.5 : 0) : c.needs.tired > 0.75 ? 0.3 : 0),
        enter() {
          bed = perch(c) ?? c.den;
        },
        run() {
          if (!bed) return hover(c);
          if (!c.asleep) {
            const went = settle(c, bed, c.nature.pace.walk);
            if (went === 'lost') bed = perch(c);
            if (went !== 'there') return;
            c.asleep = true;
            c.society.tally.sleeps++;
          }
          c.play('sleep');
        },
        leave() {
          c.asleep = false;
        },
      },
      roost(c),
    ];
  },
};
