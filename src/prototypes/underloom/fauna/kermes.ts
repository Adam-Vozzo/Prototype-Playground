/**
 * Kermes: a round red mite that sits where it is and hopes you take it for a pincushion. It is dinner, dye and a dinner bell: knock one and it
 * swells, and pops, and everything for thirty metres that eats Kermes knows where. They mind being carried much less than being looked at.
 */
import * as T from 'three';
import type { Entity } from '../game/types';
import { applyElement } from '../sim/elements';
import { dread, panic, wander, type Behaviour } from './brain';
import { Creature, type Nature } from './creature';
import { flat } from './society';

const RED = 0xb02a2c;
const p = new T.Vector3(),
  d = new T.Vector3();

interface Nerves {
  /** It has been knocked, by whom, and is going to go. */
  due: boolean;
  by: Entity | null;
  speed: number;
}
const nerves = new WeakMap<Creature, Nerves>();

/** Is it in anybody's picture? What nobody sees, nobody saw. */
function watched(c: Creature) {
  const { camera } = c.game;
  d.subVectors(p.copy(c.pos).setY(c.pos.y + 0.15), camera.position);
  const far = d.length();
  return far < 18 && camera.getWorldDirection(spare).dot(d) / far > 0.62;
}
const spare = new T.Vector3();

function pop(c: Creature, n: Nerves): Behaviour {
  return {
    name: 'about to pop',
    urgent: true,
    want: () => (n.due ? 0.99 : 0),
    enter() {
      c.halt();
      c.busy = 0.6;
      c.say('kermes.tell', 6);
      c.play('swell', 0.45, true);
    },
    run() {
      c.halt();
      if (!c.over) return c.play('swell', 0.45);
      n.due = false;
      c.hit({ kind: 'beat', damage: 99, from: n.by, at: c.pos.clone(), dir: c.up.clone(), knock: 0 }, c.game);
    },
  };
}
/** As if it had always been there. */
function sit(c: Creature): Behaviour {
  return {
    name: 'sitting',
    want: () => 0.3 + (watched(c) ? 0.4 : 0),
    run() {
      c.halt();
      c.doing = watched(c) ? 'being a pincushion' : 'sitting on the wall';
      if (c.rand() < 0.0012) c.say('kermes.idle');
    },
  };
}
function shuffle(c: Creature): Behaviour {
  let wait = 3 + 9 * c.rand();
  const walk = wander(c, { speed: 0.9, far: 3, pause: [0.2, 0.5] });
  let goes = 0;
  return {
    ...walk,
    name: 'moving along while nobody looks',
    want: () => (c.game.time > wait && !watched(c) ? 0.42 : 0),
    enter() {
      goes = c.game.time + 1.5 + 2.5 * c.rand();
      walk.enter?.();
    },
    run(dt) {
      walk.run(dt);
      if (c.game.time > goes) wait = c.game.time + 6 + 14 * c.rand();
    },
  };
}
function away(c: Creature): Behaviour {
  return {
    name: 'hurrying, for a Kermes',
    want() {
      const f = dread(c);
      return f && f.level > 0.4 && f.of.d < 5 ? 0.6 : 0;
    },
    run() {
      const f = dread(c);
      if (!f) return;
      p.copy(c.pos).multiplyScalar(2).sub(f.of.ghost.pos).setY(c.pos.y);
      if (c.go(p, c.nature.pace.run, 0.3, 'walk') === 'lost') c.halt();
    },
  };
}

const kermes: Nature = {
  species: 'kermes',
  body: { radius: 0.16, height: 0.26, step: 0.18, up: 0, across: 0, drop: 0.5, climb: false, wade: 0.15 },
  hp: 2,
  mass: 1.2,
  nourish: 1,
  traits: { flammable: 2, soft: true },
  poise: 99,
  daze: 0.2,
  pace: { walk: 0.9, run: 1.3, accel: 10, turn: 7 },
  sight: { range: 7, cone: -1 },
  hearing: 0.4,
  appetite: 1 / 900,
  stamina: 1 / 900,
  voice: { hurt: 'kermes.hurt', death: 'kermes.pop' },
  sizes: (rand) => 0.8 + 0.45 * rand(),
  // However it is hit, it goes the same way: there is a breath to throw it in.
  armour(c, hit) {
    const n = nerves.get(c);
    if (!n || hit.kind === 'beat') return 1;
    n.due = true;
    n.by = hit.from;
    return 0.001;
  },
  mind(c) {
    const n: Nerves = { due: false, by: null, speed: 0 };
    nerves.set(c, n);
    c.carry = true;
    c.each = () => {
      const now = c.vel.length();
      // Thrown, and met something.
      if (n.speed > 5 && (c.grounded || now < n.speed * 0.55) && c.hands && c.game.time - c.hands.when < 4) {
        n.due = true;
        n.by = c.hands.who;
      }
      n.speed = c.grounded ? 0 : now;
      if (n.speed > 5)
        for (const e of c.society.bodies)
          if (e !== c && e !== c.hands?.who && flat(e.pos, c.pos) < e.radius + 0.3 && c.pos.y > e.pos.y - 0.2 && c.pos.y < e.pos.y + e.height + 0.2) {
            c.vel.multiplyScalar(0.1);
            n.due = true;
            n.by = c.hands?.who ?? null;
          }
    };
    c.slain = () => {
      const { game } = c;
      p.copy(c.pos).setY(c.pos.y + 0.2);
      game.fx.burst('splash', p, { color: RED, count: 26, speed: 4 });
      game.fx.burst('lint', p, { color: 0xd98a72, count: 8, speed: 2 });
      game.shake(0.12, p);
      // It smells of jam and pennies.
      game.bus.emit('noise', { at: c.pos.clone(), radius: 30, source: c, kind: 'smell' });
      for (const e of game.things.near(p, 1.3)) if (e !== c && e.matter && !e.gone) applyElement(e, 'wet', 0.25, game, c);
    };
    return [panic(c), pop(c, n), away(c), sit(c), shuffle(c)];
  },
};
export default kermes;
