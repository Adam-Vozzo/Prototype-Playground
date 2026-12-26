/**
 * Moth: goes to any light and holds it until it stops shining so much. The dust on its wings sends things to sleep, which
 * it does not know. It means nobody harm, and three of them can put out a brazier.
 */
import * as T from 'three';
import type { Loom } from '../game/game';
import type { Lamp } from '../look/light';
import type { V3 } from '../game/types';
import { chemistry } from '../sim/elements';
import type { Source } from './around';
import { dread, panic, shelter, type Behaviour } from './brain';
import { Creature, type Nature } from './creature';
import { clamp, flat } from './society';

const spot = new T.Vector3(),
  way = new T.Vector3();
const DOWN = new T.Vector3(0, -1, 0);
const DUST = 0xe6d8bc;

/* ---------- lamps with moths on ---------- */

/** What each lamp was before anybody loved it, who does, and for how long between them. */
interface Love {
  by: Set<Creature>;
  on: number;
  set: number;
  long: number;
}
const loved = new WeakMap<Lamp, Love>();
function hold(lamp: Lamp, c: Creature) {
  let l = loved.get(lamp);
  if (!l) loved.set(lamp, (l = { by: new Set(), on: lamp.on, set: lamp.on, long: 0 }));
  l.by.add(c);
  dim(lamp, l);
}
function letGo(lamp: Lamp, c: Creature) {
  const l = loved.get(lamp);
  if (!l?.by.delete(c)) return;
  dim(lamp, l);
  if (!l.by.size) loved.delete(lamp);
}
function dim(lamp: Lamp, l: Love) {
  // Somebody else has lit it or put it out since: that is how it is now.
  if (lamp.on !== l.set) l.on = lamp.on;
  l.set = lamp.on = l.on * Math.max(0.16, 0.62 ** l.by.size);
}

/** A cloud of it. Whatever breathes some in finds that it has been a long day. */
function puff(c: Creature, strength: number) {
  const { game } = c;
  game.fx.burst('dust', way.copy(c.pos).setY(c.pos.y + 0.15), { count: 5 + 14 * strength, color: DUST, size: 0.8 + strength, speed: 0.7 });
  if (strength > 0.4) c.say('moth.dust', 0);
  const reach = 1.2 + 1.4 * strength;
  for (const o of c.society.bodies) {
    if (o === c || !(o instanceof Creature) || o.dead || o.species === 'moth' || (o.mass ?? 0) > 500) continue;
    const d = o.pos.distanceTo(c.pos) - o.radius;
    if (d > reach) continue;
    const k = strength * (1 - (0.5 * d) / reach);
    o.needs.tired = Math.min(1, o.needs.tired + k);
    o.needs.fear = Math.max(0, o.needs.fear - k);
    if (o.needs.tired < 0.98 || o.asleep) continue;
    // Too tired to finish what it was doing, or to remember what it was hungry for.
    o.needs.hunger = Math.min(o.needs.hunger, 0.2);
    o.busy = 0;
    c.society.note(`${o.name} breathed in some of ${c.name}`);
  }
}

/** Love at first sight, every time. */
function adore(c: Creature): Behaviour {
  let to: Source | null = null,
    lamp: Lamp | null = null,
    on: Lamp | null = null,
    enough = 0,
    bored = 0,
    turn = c.rand() * 6.28,
    dust = 0,
    busy = false;
  const { light } = c.game as Loom;
  const mine = (s: Source) => {
    // Four to a lamp. More would be a crowd, except round a fire.
    const l = light.lamps.find((l) => l.at === s.at);
    return !l || s.who?.kind === 'brazier' || (loved.get(l)?.by.size ?? 0) < 4;
  };
  const still = () => !!lamp && light.lamps.includes(lamp) && lamp.power * (loved.get(lamp)?.on ?? lamp.on) > 0.1;
  const off = () => {
    if (on) letGo(on, c);
    on = null;
  };
  return {
    name: 'in love with a light',
    want() {
      if (busy) return to && still() && c.game.time < enough ? 0.5 : 0;
      if (c.game.time < bored) return 0;
      const s = c.around.brightest(c, 30, mine);
      if (!s) return 0;
      if (s !== to) {
        to = s;
        lamp = light.lamps.find((l) => l.at === s.at) ?? null;
      }
      return 0.34 + 0.16 * Math.min(1, s.power);
    },
    enter() {
      busy = true;
      enough = c.game.time + 26 + 40 * c.rand();
      dust = 2;
    },
    run(dt) {
      if (!to) return;
      const fire = to.who && chemistry(c.game).fires.has(to.who) ? to.who : null,
        live = to.who && !fire && !('nature' in to.who && (to.who as Creature).dead) ? to.who : null,
        d = c.pos.distanceTo(to.at);
      c.look = to.at;
      if (d > 2.4 || live) {
        off();
        // Round whoever carries it, not in their face: a lampshade with ideas.
        turn += dt * 2.1;
        const r = live ? 0.95 + 0.25 * Math.sin(turn * 0.6) : 0.4;
        spot.set(to.at.x + Math.sin(turn + c.id) * r, to.at.y + 0.25 + 0.35 * Math.sin(turn * 1.7), to.at.z + Math.cos(turn + c.id) * r);
        c.doing = live ? 'keeping somebody company' : 'in love with a light';
        flutter(c, spot, d > 3 ? c.nature.pace.run * 0.7 : c.nature.pace.walk, 0.1);
        if (live && c.rand() < dt * 0.1) puff(c, 0.15);
        return;
      }
      // Its place on the glass: they share it out.
      const others = lamp ? (loved.get(lamp)?.by.size ?? 0) : 0;
      const a = c.id * 2.39996;
      spot.set(to.at.x + Math.sin(a) * 0.3, to.at.y - 0.18 + 0.1 * Math.cos(a * 3), to.at.z + Math.cos(a) * 0.3);
      if (c.go(spot, c.nature.pace.walk * 0.7, on ? 0.35 : 0.14, 'fly') !== 'there') return;
      if (!on && lamp) {
        if (!fire && !mine(to)) {
          // No room left on it. It will find it hard to look at another one, for a bit.
          enough = 0;
          return;
        }
        on = lamp;
        hold(lamp, c);
        puff(c, 0.2);
      }
      c.doing = 'holding a lamp';
      c.watch(to.at, 1.4);
      c.play('hug');
      if ((dust -= dt) < 0) {
        dust = 3 + 4 * c.rand();
        c.game.fx.burst('dust', c.pos, { count: 2, color: DUST, size: 0.6, speed: 0.3 });
      }
      const l = on && loved.get(on);
      if (!fire || !l || others < 3) return;
      if ((l.long += dt) > 14) {
        // Enough of them for long enough, and there is no air left in it.
        chemistry(c.game).douse(fire);
        c.game.fx.burst('smoke', to.at, { count: 10 });
        c.society.note(`${c.name} and ${others - 1} more loved a ${fire.kind} until it went out`);
        puff(c, 0.6);
        enough = 0;
      }
    },
    leave() {
      off();
      busy = false;
      to = null;
      bored = c.game.time + 9 + 14 * c.rand();
    },
  };
}

/** Never in a straight line. */
function flutter(c: Creature, to: V3, speed: number, near = 0.6) {
  const t = c.game.time * 2.3 + c.id * 7,
    d = Math.min(1, c.pos.distanceTo(to) * 0.3);
  way.set(to.x + Math.sin(t * 1.3) * 1.1 * d, to.y + (Math.sin(t * 2.1) * 0.8 + 0.3) * d, to.z + Math.cos(t * 1.1) * 1.1 * d);
  return c.go(way, speed, near, 'fly');
}

/** A bit of wall, or the floor, or underneath something. */
function rest(c: Creature): Behaviour {
  let at: V3 | null = null,
    normal = new T.Vector3(),
    left = 0,
    look = 0;
  const find = () => {
    for (let k = 0; k < 6; k++) {
      way.set(c.rand() - 0.5, c.rand() * 0.8 - 0.35, c.rand() - 0.5).normalize();
      const hit = c.game.solids.ray(spot.copy(c.pos).setY(c.pos.y + 0.3), way, 11);
      if (!hit || hit.distance < 0.8 || (c.home && !c.home.containsPoint(hit.point))) continue;
      at = hit.point.clone();
      normal = hit.normal.clone();
      if (normal.dot(way) > 0) normal.negate();
      // Not down by the skirting board, where there is no room to let go.
      if (normal.y < 0.7 && c.game.solids.ray(spot.copy(at).addScaledVector(normal, 0.3), DOWN, 0.8)) continue;
      return;
    }
    at = null;
  };
  const sleepy = () => c.needs.tired > 0.7;
  return {
    name: 'resting its wings',
    want: () => (at ? 0.26 : sleepy() ? 0.4 : 0.18),
    enter() {
      find();
      left = 6 + 14 * c.rand();
      look = 0;
    },
    run(dt) {
      if (!at) {
        if ((look -= dt) < 0) {
          look = 1;
          find();
        }
        return void flutter(c, spot.copy(c.trailhead).setY(c.trailhead.y + 1.6), c.nature.pace.walk);
      }
      const floor = normal.y > 0.7;
      if (floor && c.grounded && flat(c.pos, at) < 1) c.halt();
      else if (c.mode !== 'hang') {
        spot.copy(at).addScaledVector(normal, 0.45);
        const went = flutter(c, spot, c.nature.pace.walk, 0.4);
        if (went === 'lost') at = null;
        if (went !== 'there' || !at) return;
        if (floor) return void (c.vel.y = -1.6);
        c.hang(at);
        c.up.copy(normal);
        // Sideways on, so that there is a wall to lie along.
        if (Math.abs(normal.y) < 0.7) c.yaw = Math.atan2(normal.x, normal.z) + Math.PI / 2;
        c.say('moth.idle');
      }
      if (floor) c.vel.y = -1.6;
      if (sleepy() || c.asleep) c.asleep = c.needs.tired > 0.06;
      c.play(c.asleep ? 'sleep' : 'cling');
      if (!c.asleep && (left -= dt) < 0) {
        if (c.mode === 'hang') c.pos.addScaledVector(normal, 0.25);
        at = null;
      }
    },
    leave() {
      at = null;
      c.asleep = false;
      if (c.mode === 'hang') c.pos.addScaledVector(normal, 0.25);
    },
  };
}

function flee(c: Creature): Behaviour {
  return {
    name: 'going somewhere else',
    want() {
      const d = dread(c);
      return d && d.level > 0.3 ? 0.55 + 0.4 * d.level : c.needs.fear > 0.4 ? 0.62 : 0;
    },
    enter() {
      if (c.sore && c.game.time - c.sore.when < 1) c.say('moth.alert');
    },
    run() {
      const from = dread(c)?.of.ghost.pos ?? c.sore?.who.pos ?? c.pos;
      way.copy(c.pos).sub(from).setY(0);
      if (way.lengthSq() < 0.1) way.set(Math.sin(c.yaw), 0, Math.cos(c.yaw));
      spot.copy(c.pos).addScaledVector(way.normalize(), 6).setY(c.pos.y + 1.6);
      flutter(c, spot, c.nature.pace.run, 0.4);
    },
  };
}

/** Out for a flutter: from one thing to the next, never far. */
function drift(c: Creature): Behaviour {
  let to: V3 | null = null,
    left = 0;
  return {
    name: 'fluttering about',
    want: () => (left > 0 ? 0.24 : 0.17),
    enter() {
      left = 5 + 9 * c.rand();
      to = null;
    },
    run(dt) {
      left -= dt;
      if (!to) {
        const p = c.nav?.stroll(c.pos, 9, c.body, c.rand, c.home) ?? c.trailhead;
        to = p.clone().setY(p.y + 1 + 2.2 * c.rand());
        if (c.home && flat(to, c.trailhead) > 22) to.copy(c.trailhead).y += 1.5;
      }
      if (flutter(c, to, c.nature.pace.walk) !== 'going' || c.stuck > 1.5) to = null;
    },
    leave() {
      left = 0;
    },
  };
}

const moth: Nature = {
  species: 'moth',
  body: { radius: 0.2, height: 0.35, step: 0.2, up: 0, across: 0, drop: 0, climb: false, wade: 0 },
  hp: 4,
  mass: 0.6,
  nourish: 0,
  // All dust and no stuffing: it goes to fires and comes away warm.
  traits: { flammable: 0 },
  poise: 1,
  daze: 0.9,
  pace: { walk: 2.6, run: 5.6, accel: 9, turn: 5 },
  sight: { range: 22, cone: -0.8 },
  hearing: 0.5,
  flies: true,
  appetite: 0,
  // Beat an eiderdown and see what comes out.
  armour: (c) => (puff(c, 0.85), 1),
  stamina: 130,
  voice: { hurt: 'moth.hurt', death: 'moth.death' },
  mind(c) {
    let hum = c.rand() * 3;
    c.each = (dt) => {
      c.visibility = c.mode === 'hang' ? 0.35 : 0.8;
      if ((hum -= dt) < 0 && c.act === 'fly') {
        hum = 1.6 + 2 * c.rand();
        c.game.sound.play('moth.flutter', c.pos, { gain: 0.5, pitch: c.self.pitch });
      }
      c.needs.fear = clamp(c.needs.fear - dt * 0.1);
    };
    // It all comes off at once.
    c.slain = () => puff(c, 1);
    // A bell is only a lamp with no light in it.
    c.rung = () => true;
    const doze = rest(c);
    return [panic(c), shelter(c, { speed: 4, resting: 'cling' }), flee(c), adore(c), doze, drift(c)];
  },
};
export default moth;
