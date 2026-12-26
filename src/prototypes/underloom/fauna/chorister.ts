/**
 * Chorister: a round bird with one note in it, and a rule against letting it out. Startle one and out it comes, and
 * whatever is tuned to that note answers. The big ones are low. When the rule is lifted they sing the whole tune, one
 * note each, which is the only way any of them ever knew how.
 */
import * as T from 'three';
import type { V3 } from '../game/types';
import { dread, panic, shelter, type Behaviour } from './brain';
import { Creature, type Nature } from './creature';
import { flat } from './society';

/** From the lowest: how high each sings (1 is the A above the A above middle C), and how big a bird that takes. */
export const NOTES = [0.75, 1, 9 / 8, 4 / 3, 3 / 2];
const SIZES = [1.42, 1.2, 1, 0.86, 0.74];
/** What a bell of that note calls itself, 0..1. */
const pitchOf = (note: number) => 0.1 + 0.2 * note;
export const noteOf = (c: Creature) => {
  const size = c.self.size || 1;
  let best = 0;
  SIZES.forEach((s, i) => Math.abs(s - size) < Math.abs(SIZES[best] - size) && (best = i));
  return best;
};

/** The tune, as places in the scale; -1 is a breath. Everybody knows it. It is the one Oakum hums. */
const TUNE = [0, 2, 3, 2, 4, -1, 3, 2, 1, 2, 0, -1, 1, 3, 4, 3, 2, -1, 1, 1, 0, -1, -1, -1];
const BEAT = 0.42;

const spot = new T.Vector3(),
  way = new T.Vector3();
interface Breath {
  /** Until when it has none left. */
  short: number;
  /** It has to come out between these two. */
  due: number;
  burst: number;
  /** Who did that. */
  from: V3 | null;
}
/** In a row, they look the way the row looks; the first to sit looks at the room, and a choir looks at whoever came. */
function face(c: Creature, to?: V3) {
  const next = !to && c.society.creatures.find((o) => o !== c && o.species === c.species && o.grounded && !o.dead && o.id < c.id && o.pos.distanceTo(c.pos) < 1.3);
  if (next) way.set(Math.sin(next.yaw), 0, Math.cos(next.yaw)).add(c.pos);
  else if (to) way.copy(to);
  else (c.home ?? c.game.area.bounds).getCenter(way);
  c.watch(way, 3);
}
const free = (c: Creature) => !!c.game.save.flags['#provost'];

/** Settle on a point, or hop to it. */
function sit(c: Creature, at: V3, speed: number) {
  if (flat(c.pos, at) < 0.16 && Math.abs(c.pos.y - at.y) < 0.35) {
    c.halt();
    c.vel.y = Math.min(c.vel.y, -1.4);
    return c.grounded || Math.abs(c.pos.y - at.y) < 0.05 ? 'there' : 'going';
  }
  if (c.grounded && flat(c.pos, at) < 1.6 && Math.abs(c.pos.y - at.y) < 0.3) {
    const went = c.go(spot.copy(at).setY(c.pos.y), 1.1, 0.12, 'walk');
    c.vel.y = -1.4;
    return went;
  }
  return c.go(spot.copy(at).setY(at.y + 0.22), speed, 0.12, 'fly') === 'lost' ? 'lost' : 'going';
}

/** Out with it. This is a bell as far as anything that listens for bells can tell. */
function note(c: Creature, loud = 1) {
  const n = noteOf(c);
  way.copy(c.pos).setY(c.pos.y + c.height);
  c.say('chorister.sing', 16 * loud, 'song', NOTES[n]);
  c.game.fx.burst('ring', way, { size: 0.5 + 0.16 * (4 - n), color: 0xe9d9a8 });
  c.game.fx.burst('lint', way, { count: 3, color: 0xe0d2ba, speed: 1.2 });
  if (loud >= 1) c.game.bus.emit('bell', { at: way.clone(), pitch: pitchOf(n), source: c });
}

/** Startled. Hold it, hold it. */
function burst(c: Creature, air: Breath): Behaviour {
  let step = 0,
    stood = false;
  return {
    name: 'trying not to sing',
    urgent: true,
    want: () => (step ? 0.97 : air.burst > c.game.time && c.game.time > Math.max(air.short, air.due) ? 0.93 : 0),
    enter() {
      step = 1;
      c.busy = 2.2;
      c.asleep = false;
      stood = c.grounded;
      c.halt();
      c.say('chorister.tell', 0);
      c.play('swell', 0.6, true);
    },
    run() {
      if (stood) c.vel.y = Math.min(c.vel.y, -1.4);
      if (air.from) c.look = air.from;
      if (step === 1) {
        c.vel.multiplyScalar(0.8);
        if (!c.over) return c.play('swell', 0.6);
        step = 2;
        c.play('sing', 0.85, true);
        note(c);
        air.short = c.game.time + 5 + 2 * c.rand();
        c.doing = 'singing';
        // It is catching. The others get as far as a deep breath.
        for (const o of c.society.creatures)
          if (o !== c && o.species === c.species && !o.dead && !o.busy && o.mode !== 'hang' && o.pos.distanceTo(c.pos) < 9 && !free(c)) o.play('swell', 0.5 + 0.3 * c.rand());
        return;
      }
      if (step === 2) {
        if (!c.over) return c.play('sing', 0.85);
        step = free(c) ? 0 : 3;
        c.play('gulp', 1.3, true);
        return;
      }
      if (step === 3) {
        c.doing = 'pretending it was somebody else';
        if (!c.over) return c.play('gulp', 1.3);
        step = 0;
      }
    },
    leave() {
      step = 0;
      air.burst = 0;
      c.needs.fear = Math.max(c.needs.fear, 0.35);
    },
  };
}

function flee(c: Creature): Behaviour {
  let to: V3 | null = null;
  return {
    name: 'being somewhere else',
    want() {
      const d = dread(c);
      return d && d.level > 0.3 ? 0.5 + 0.4 * d.level : 0;
    },
    enter() {
      to = null;
      c.say('chorister.alert');
    },
    run() {
      const from = dread(c)?.of.ghost.pos ?? c.pos;
      if (!to || c.pos.distanceTo(to) < 0.8) to = seat(c, from) ?? c.pos.clone().multiplyScalar(2).sub(from).setY(c.pos.y + 2);
      if (c.go(to, c.nature.pace.run, 0.6, 'flee') === 'lost') to = null;
    },
  };
}

/** Somewhere to be: a perch if the room has them, beside somebody one note away for choice. */
function seat(c: Creature, from?: V3): V3 | null {
  const taken = (p: V3) => c.society.creatures.some((o) => o !== c && o.species === c.species && !o.dead && o.pos.distanceTo(p) < 0.15 * ((o.self.size ?? 1) + (c.self.size ?? 1)));
  let best: V3 | null = null,
    score = -Infinity;
  const mine = noteOf(c);
  const weigh = (p: V3, by = 0) => {
    if (taken(p) || (c.home && !c.home.containsPoint(p))) return;
    const s = by - p.distanceTo(c.pos) * 0.12 + (from ? Math.min(8, p.distanceTo(from)) * 0.8 : 0) + c.rand() * 1.2;
    if (s > score) {
      score = s;
      best = p.clone();
    }
  };
  // Low ones at the end the list starts from.
  c.perches.forEach((p, i, { length }) => weigh(p, 3 - 3 * Math.abs(i / Math.max(1, length - 1) - mine / 4)));
  for (const o of c.society.creatures) {
    if (o === c || o.species !== c.species || o.dead || !o.grounded || o.pos.distanceTo(c.pos) > 20) continue;
    // In order of size, like jars.
    const step = noteOf(o) - mine;
    for (const s of [-1, 1]) {
      way.set(Math.cos(o.yaw) * s, 0, -Math.sin(o.yaw) * s).multiplyScalar(0.36).add(o.pos);
      if (c.game.solids.ray(spot.copy(way).setY(way.y + 0.3), DOWN, 0.6)) weigh(way, 1.6 - 0.5 * Math.abs(Math.abs(step) - 1) + (Math.sign(step) === s ? 0.8 : 0));
    }
  }
  if (!best || c.rand() < 0.25) {
    const p = c.nav?.stroll(c.pos, 12, c.body, c.rand, c.home);
    if (p) weigh(p, 0.4);
  }
  return best;
}
const DOWN = new T.Vector3(0, -1, 0);

function perch(c: Creature, air: Breath): Behaviour {
  let at: V3 | null = null,
    left = 0,
    itch = 3 + 6 * c.rand(),
    look = 0;
  const sleepy = () => c.needs.tired > 0.75;
  return {
    name: 'sitting quietly',
    want: () => 0.2,
    run(dt) {
      if (!at) {
        if ((look -= dt) > 0) return;
        look = 0.7;
        at = seat(c);
        left = 9 + 16 * c.rand();
        return;
      }
      const went = sit(c, at, c.nature.pace.walk);
      if (went === 'lost') at = null;
      if (went !== 'there') return;
      if (sleepy() || c.asleep) {
        c.asleep = c.needs.tired > 0.05;
        if (c.asleep) return c.play('sleep');
      }
      if (!c.over) return;
      face(c);
      // It nearly gets out by itself, several times an hour.
      if ((itch -= dt) < 0) {
        itch = 7 + 10 * c.rand();
        if (c.act !== 'swell' && c.rand() < 0.7) {
          c.doing = 'thinking about singing';
          c.say('chorister.idle');
          return c.play('swell', 1.1);
        }
      }
      if (c.act === 'swell') return c.play('gulp', 1);
      c.play('idle');
      if ((left -= dt) < 0) at = null;
    },
    leave() {
      at = null;
      c.asleep = false;
      void air;
    },
  };
}

function peck(c: Creature): Behaviour {
  let to: V3 | null = null,
    left = 0;
  return {
    name: 'eating dust',
    want: () => (c.needs.hunger > 0.45 ? 0.16 + 0.3 * c.needs.hunger : left > 0 ? 0.26 : 0),
    enter() {
      to = null;
      left = 4;
    },
    run(dt) {
      to ??= c.nav?.stroll(c.pos, 6, c.body, c.rand, c.home)?.clone() ?? null;
      if (!to) return;
      const went = sit(c, to, c.nature.pace.walk);
      if (went === 'lost') to = null;
      if (went !== 'there') return;
      c.play('eat');
      if ((left -= dt) > 0) return;
      c.feed(0.25, 'dust');
      left = 3;
      to = null;
    },
    leave() {
      left = 0;
    },
  };
}

/** Since the Provost. One bird, one note, each in its place, all evening. */
function choir(c: Creature): Behaviour {
  let at: V3 | null = null,
    last = -1,
    from = 0,
    until = 0;
  const others = () => c.society.creatures.filter((o) => o.species === c.species && !o.dead && o.pos.distanceTo(c.pos) < 26).length;
  return {
    name: 'in the choir',
    want() {
      if (!free(c)) return 0;
      if (c.game.time < until) return 0.42;
      return c.game.time > from && others() > 1 ? 0.36 : 0;
    },
    enter() {
      until = c.game.time + 40 + 30 * c.rand();
      at = null;
    },
    run() {
      at ??= seat(c) ?? c.pos.clone();
      const went = sit(c, at, c.nature.pace.walk);
      if (went === 'lost') at = null;
      if (went !== 'there') return;
      c.doing = 'singing, out loud';
      const guest = c.known.find((k) => k.who.tags.has('player') || k.who.tags.has('npc'));
      face(c, guest?.who.pos);
      // All by the same clock, so whoever is here is in time, and nobody has to lead.
      const beat = Math.floor(c.game.time / BEAT),
        mine = TUNE[beat % TUNE.length] === noteOf(c);
      if (beat !== last && mine) {
        c.play('sing', BEAT * 1.6, true);
        // The room hears each of them; the strings get the first bird of each note.
        note(c, first(c) ? 1 : 0.5);
      }
      last = beat;
      if (c.over) c.play('choir');
    },
    leave() {
      from = c.game.time + 20 + 30 * c.rand();
      until = 0;
    },
  };
}
const first = (c: Creature) => c.society.creatures.find((o) => o.species === c.species && !o.dead && noteOf(o) === noteOf(c) && o.current?.name === 'in the choir') === c;

const chorister: Nature = {
  species: 'chorister',
  body: { radius: 0.13, height: 0.3, step: 0.12, up: 0, across: 0, drop: 0, climb: false, wade: 0 },
  hp: 4,
  mass: 1.2,
  nourish: 1,
  traits: { flammable: 3, soft: true },
  poise: 1,
  daze: 0.7,
  pace: { walk: 3.4, run: 7.5, accel: 18, turn: 9 },
  sight: { range: 16, cone: -0.5 },
  hearing: 1.2,
  flies: true,
  appetite: 150,
  stamina: 150,
  voice: { hurt: 'chorister.hurt', death: 'chorister.death' },
  // One of each as they come, so any five of them have the whole scale.
  sizes: (rand, k) => SIZES[[2, 0, 4, 1, 3][k % 5]] * (0.985 + 0.03 * rand()),
  mind(c) {
    const air: Breath = { short: 0, due: 0, burst: 0, from: null };
    c.carry = true;
    const jump = (from: V3 | null, late = 0) => {
      air.due = c.game.time + late;
      air.burst = air.due + 0.6;
      air.from = from;
    };
    // One bang, a whole row of them: it goes off from the bottom of the scale to the top.
    const up = () => 0.17 * noteOf(c) + 0.05 * c.rand();
    c.each = () => {
      // In somebody's hands it holds its breath. Let go of it, and it lets go too.
      if (c.hands && c.game.time - c.hands.when < 0.2) jump(c.hands.who.pos);
      c.visibility = c.act === 'sing' || c.act === 'choir' ? 1 : 0.6;
      if (c.game.time < air.short) return;
      // Anything large that is suddenly close.
      for (const { who, ghost } of c.known) {
        if (who.kind === c.kind || !ghost.visible || who.gone || (who.mass ?? 0) < 8) continue;
        const v = who.vel ? Math.hypot(who.vel.x, who.vel.y, who.vel.z) : 0;
        if (v > 2.6 && who.pos.distanceTo(c.pos) < 1.2 + 0.22 * v * (1.2 - 0.5 * c.self.temper.bold)) jump(who.pos);
      }
    };
    c.heard = (n, loud) => {
      if (loud > 0.55 && n.source !== c && (n.source as Partial<Creature> | null)?.species !== 'chorister') jump(n.at, up());
    };
    // A bell is somebody else's mistake. They all look at it, and at each other.
    c.rung = (r) => {
      if ((r.source as Partial<Creature> | null)?.species !== 'chorister' && r.loud > 0.4 && c.rand() < 0.6) jump(r.at, up());
      return true;
    };
    return [panic(c), burst(c, air), shelter(c, { speed: 5, resting: 'sleep' }), flee(c), choir(c), peck(c), perch(c, air)];
  },
};
export default chorister;
