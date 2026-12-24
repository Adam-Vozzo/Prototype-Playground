/** Nib: prey, and nervous about it. Grazes lint in a loose herd, squeaks the alarm along, hides in holes and under Heddles. */
import type { Entity, V3 } from '../game/types';
import { opine, opinion } from './relations';
import { dread, foremost, home, panic, shelter, sleep, wander, type Behaviour } from './brain';
import { Creature, type Nature } from './creature';
import { clamp, flat } from './society';

/** Is `p` within `r` of the straight way from `a` to `b`? */
function between(a: V3, b: V3, p: V3, r: number) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1));
  return Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z) < r;
}

function flee(c: Creature): Behaviour {
  let to: V3 | null = null,
    hole = false,
    freeze = 0,
    again = 0,
    running = false;
  const choose = (from: V3) => {
    const { den, pos } = c;
    hole = !!den && flat(den, pos) < 24 && flat(den, from) > 2.5 && !between(pos, den, from, 2.2);
    if (hole) return den;
    // Something enormous and kind is as good as a roof.
    for (const k of c.known)
      if (k.who.height > 4 && k.bond === 'tolerates' && k.d < 15 && k.who.pos.distanceTo(from) > 4) return k.who.pos;
    return c.nav?.refuge(pos, from, c.body, c.rand, c.home) ?? null;
  };
  return {
    name: 'running away',
    want() {
      const d = dread(c);
      if (d && d.level > 0.27) {
        c.needs.fear = Math.max(c.needs.fear, d.level);
        return 0.5 + 0.45 * d.level;
      }
      return running && c.needs.fear > 0.18 ? 0.45 : 0;
    },
    enter() {
      const d = dread(c);
      running = true;
      // Far off and not looking this way: hold still and be a pebble.
      freeze = d && d.level < 0.5 && d.of.d > 5 && c.rand() < 0.65 ? 1 + c.rand() * 2 : 0;
      to = null;
      again = 0;
    },
    run(dt) {
      const d = dread(c);
      c.target = d?.of.who ?? c.target;
      if (d) c.look = d.of.ghost.pos;
      if (freeze > 0) {
        freeze -= dt;
        c.doing = 'pretending to be a thimble';
        if (d && (d.level > 0.6 || d.of.d < 4)) freeze = 0;
        return c.play('hide');
      }
      if (home(c) && hole) {
        c.doing = 'down its hole';
        c.tucked = true;
        return c.play('hide');
      }
      c.tucked = false;
      if (d && ((again -= dt) <= 0 || !to)) {
        again = 1.4 + c.rand();
        to = choose(d.of.ghost.pos);
      }
      if (!to) return c.play('hide');
      c.look = null;
      const went = c.go(to, c.nature.pace.run * (0.9 + 0.25 * c.self.temper.nervous), hole ? 0.4 : 0.8, 'flee');
      c.doing = hole ? 'running for its hole' : 'running away';
      if (went === 'there') c.play('hide');
      else if (went === 'lost') {
        hole = false;
        to = d ? (c.nav?.refuge(c.pos, d.of.ghost.pos, c.body, c.rand, c.home) ?? null) : null;
      }
    },
    leave() {
      c.tucked = false;
      running = false;
    },
  };
}

function graze(c: Creature): Behaviour {
  let tuft: Entity | null = null,
    chew = 0,
    seek = 0,
    mouthfuls = 0;
  const find = () => {
    let best: Entity | null = null,
      score = 26;
    for (const e of c.game.things.all) {
      if (e.kind !== 'lint' || e.gone || e.carriedBy || (e.matter && e.matter.heat >= 1)) continue;
      if (Math.abs(e.pos.y - c.pos.y) > 4 || e.vel.y < -1 || c.game.solids.zone('water', e.pos)) continue;
      const d = e.pos.distanceTo(c.pos);
      // Company is good; a crowd round one tuft is not.
      let crowd = 0;
      for (const o of c.society.creatures) if (o !== c && o.species === c.species && flat(o.pos, e.pos) < 0.8) crowd += 3;
      if (d + crowd < score) {
        score = d + crowd;
        best = e;
      }
    }
    return best;
  };
  return {
    name: 'grazing',
    want() {
      if (c.needs.hunger < 0.12) return 0;
      if (!tuft || tuft.gone || (seek -= 0.2) <= 0) {
        seek = 2.5;
        tuft = find();
      }
      return tuft ? 0.17 + 0.42 * c.needs.hunger : 0;
    },
    enter() {
      chew = 0;
      mouthfuls = 0;
    },
    run(dt) {
      if (!tuft || tuft.gone) return c.play('idle');
      const went = c.go(tuft.pos, c.nature.pace.walk * (1 + c.needs.hunger), 0.42 + Math.min(0.5, c.stuck * 0.6)); // there is room for several
      if (went === 'lost') {
        tuft = null;
        return;
      }
      if (went !== 'there') return;
      c.watch(tuft.pos);
      c.play('graze');
      if ((chew += dt) < 0.9) return;
      chew = 0;
      const more = tuft.bite ? tuft.bite(c.game) : (tuft.gone = true);
      if (!more) return;
      c.needs.hunger = clamp(c.needs.hunger - 0.2);
      if (++mouthfuls % 3 === 2) c.feed(0.05, 'lint', 0);
      // Eating while something frightening does nothing at all is how it stops being frightening.
      for (const k of c.known)
        if ((k.bond === 'fears' || k.bond === 'curious') && k.ghost.visible && k.d < 7 && k.who.vel.length() < 1.8) opine(c, k.who, 0.06);
    },
  };
}

/** Keep near somebody it has decided to trust. */
function follow(c: Creature): Behaviour {
  const whom = () => foremost(c, 'curious', 18);
  let skip = 0;
  return {
    name: 'tagging along',
    want() {
      const k = whom();
      if (!k || k.force < 0.4) return 0;
      return k.d > 2.6 ? 0.34 + 0.15 * k.force : 0.2;
    },
    run(dt) {
      const k = whom();
      if (!k) return;
      c.target = k.who;
      c.look = k.ghost.pos;
      if (c.go(k.ghost.pos, k.d > 5 ? c.nature.pace.run : c.nature.pace.walk * 1.6, 1.7) !== 'there') return;
      if ((skip -= dt) < 0) {
        skip = 1.5 + c.rand() * 3;
        c.play('hop', 0.5, true);
        if (c.rand() < 0.3) c.say('nib-squeak', 3, 'chatter');
      }
    },
  };
}

function herd(c: Creature): Behaviour {
  const centre = c.pos.clone();
  const gather = () => {
    let n = 0;
    centre.set(0, 0, 0);
    for (const o of c.society.creatures) {
      if (o === c || o.species !== c.species || o.dead || o.tucked || o.carriedBy || o.pos.distanceToSquared(c.pos) > 20 * 20) continue;
      centre.add(o.pos);
      n++;
    }
    if (n) centre.divideScalar(n);
    return n;
  };
  return {
    name: 'keeping with the others',
    want() {
      if (c.caged || !gather()) return 0;
      const d = flat(centre, c.pos);
      return d > 5 ? 0.16 + 0.012 * d : 0;
    },
    run() {
      if (c.go(centre, c.nature.pace.walk * 1.5, 2.2) === 'lost') c.play('alert');
    },
  };
}

/** The cry goes round: each one that hears it looks the same way, and some pass it on. */
function cries(c: Creature) {
  let quiet = 0,
    relay = 0;
  const cry = () => {
    quiet = 6 + c.rand() * 5;
    relay = 0;
    c.say('nib-alarm', 13, 'alarm');
  };
  c.each = (dt) => {
    quiet -= dt;
    c.visibility = c.act === 'hide' ? 0.3 : c.act === 'graze' ? 0.85 : 1;
    if (relay > 0 && (relay -= dt) <= 0 && quiet <= 0) return cry();
    if (quiet > 0 || c.asleep) return;
    const d = dread(c);
    if (d && d.level > 0.5 && d.of.force > 0.55 && d.of.ghost.visible) {
      c.target = d.of.who;
      cry();
    }
  };
  c.heard = (n, loud) => {
    if (n.kind !== 'alarm' || !(n.source instanceof Creature) || n.source.species !== c.species) return;
    const of = n.source.target;
    c.needs.fear = clamp(c.needs.fear + 0.3 * loud);
    if (!of) return;
    c.senses.told(of, n.source.senses.ghosts.get(of.id)?.pos ?? of.pos, 0.45 + 0.35 * loud);
    if (quiet <= 0 && c.rand() < 0.35 + 0.4 * c.self.temper.nervous) {
      relay = 0.25 + c.rand() * 0.5;
      c.target = of;
    }
  };
}

export const nib: Nature = {
  species: 'nib',
  body: { radius: 0.16, height: 0.38, step: 0.4, up: 1.05, across: 2.7, drop: 5, climb: false, wade: 0.25 },
  hp: 5,
  mass: 4,
  nourish: 1,
  traits: { flammable: 4 },
  poise: 3,
  daze: 0.8,
  pace: { walk: 1.4, run: 5.2, accel: 34, turn: 13 },
  sight: { range: 15, cone: -0.35 },
  hearing: 1.2,
  appetite: 75,
  stamina: 230,
  voice: { hurt: 'nib-squeak', death: 'nib-alarm' },
  mind(c) {
    c.carry = true;
    cries(c);
    c.interact = {
      label: `Offer ${c.name} some lint`,
      radius: 1.3,
      ready: () =>
        !c.dead && !c.tucked && !c.carriedBy && c.game.player.lint > 0 && c.needs.hunger > 0.1 && opinion(c, c.game.player) < 0.85,
      use(game) {
        game.player.lint--;
        c.needs.hunger = clamp(c.needs.hunger - 0.35);
        c.needs.fear = 0;
        opine(c, game.player, 0.4);
        c.feed(0.1, 'lint', 0);
        c.play('eat', 1.2, true);
        c.say('nib-squeak');
      },
    };
    return [
      panic(c),
      shelter(c, { speed: 4.8, tuck: true, resting: 'hide' }),
      flee(c),
      graze(c),
      follow(c),
      herd(c),
      sleep(c, { speed: 1.8, tuck: true }),
      wander(c, {
        speed: 1.3,
        far: 7,
        pause: [1, 3.5],
        idle: () => {
          if (c.over && c.rand() < 0.012) c.play('hop', 0.5, true);
        },
      }),
    ];
  },
};
