/**
 * Glim: a dozen fish that are mostly lamp. They keep to their own bit of water and light it. When there is something bad about they line
 * up and point, all of them, directly away from it, long before you can see it yourself. When it is close they go out.
 */
import * as T from 'three';
import type { Loom } from '../game/game';
import type { Entity, V3 } from '../game/types';
import { beached, type Behaviour } from './brain';
import { Creature, type Nature } from './creature';
import { regard } from './relations';
import type { Shoal } from './rigs/glim';
import { clamp } from './society';

/** They know about it from this far, get out of its way inside this, and go out inside this. */
const KNOW = 34,
  LEAVE = 10,
  HIDE = 6;
const spot = new T.Vector3(),
  p = new T.Vector3();

interface Mind {
  /** What they are pointing away from. */
  bad: { at: V3; who: Entity | null; until: number; d: number } | null;
  scare: number;
}

/** The worst thing near enough to matter. They are never wrong about this, and cannot be asked how they know. */
function look(c: Creature, s: Mind) {
  const { game } = c;
  let best: Entity | null = null,
    score = 0,
    far = 0;
  for (const o of c.society.bodies) {
    if (o === c || o.gone || (o instanceof Creature && o.dead) || o.carriedBy) continue;
    const r = regard(c, o);
    if (r.bond !== 'fears') continue;
    const d = o.pos.distanceTo(c.pos);
    // Somebody with a hat on is only a nuisance, and only in a hurry.
    const reach = r.force > 0.6 ? KNOW : 4.5;
    if (d > reach || (r.force <= 0.6 && 'vel' in o && (o as { vel: V3 }).vel.lengthSq() < 9)) continue;
    const k = r.force * (1.1 - d / reach);
    if (k > score) ((best = o), (score = k), (far = d));
  }
  // The big ones that fights are made of are told apart by name.
  for (const o of game.things.all) {
    if (o.kind !== 'target' || o.gone || !o.name?.startsWith('pike.')) continue;
    const d = o.pos.distanceTo(c.pos);
    if (d < KNOW * 1.5 && (!best || d < far)) ((best = o), (far = d));
  }
  if (best) s.bad = { at: best.pos, who: best, until: game.time + 2.5, d: far };
  else if (s.bad) {
    s.bad.d = s.bad.at.distanceTo(c.pos);
    if (game.time > s.bad.until) s.bad = null;
  }
}

function point(c: Creature, s: Mind): Behaviour {
  return {
    name: 'pointing',
    urgent: true,
    want: () => (s.bad ? 0.8 : 0),
    enter() {
      c.say('glim.alert');
    },
    run() {
      const { bad } = s;
      if (!bad) return;
      c.doing = bad.d < LEAVE ? 'getting out of the way' : 'pointing away from trouble';
      c.play(bad.d < LEAVE ? 'flee' : 'alert');
      const off = p.copy(c.pos).sub(bad.at).normalize();
      if (bad.d < LEAVE) c.go(spot.copy(c.pos).addScaledVector(off, 5), c.nature.pace.run, 0.4, 'flee');
      // Or stay where they belong, or the light would leave with them.
      else if (c.pos.distanceTo(c.den ?? c.trailhead) > 5) c.go(c.den ?? c.trailhead, c.nature.pace.walk, 1, 'swim');
      else c.halt();
    },
  };
}

/** Round and about where they belong; and round anybody who keeps still, who will find it easier to see. */
function about(c: Creature): Behaviour {
  let to: V3 | null = null,
    left = 0,
    round = c.rand() * 6.3;
  return {
    name: 'swimming about',
    want: () => 0.2,
    run(dt) {
      const home = c.den ?? c.trailhead,
        still = c.known.find((k) => k.d < 11 && k.bond === 'fears' && k.force < 0.6 && k.ghost.visible && k.ghost.vel.lengthSq() < 1.5 && !!c.around.pool(k.ghost.pos));
      if (still && c.pos.distanceTo(home) < 16) {
        c.doing = `having a look at somebody`;
        round += dt * 0.5;
        const { pos } = still.ghost;
        c.go(spot.set(pos.x + 1.7 * Math.sin(round), pos.y + 0.7, pos.z + 1.7 * Math.cos(round)), c.nature.pace.walk, 0.4, 'swim');
        return;
      }
      if (!to || (left -= dt) < 0) {
        left = 5 + 6 * c.rand();
        to = c.stroll(home, 6);
      }
      if (to && c.go(to, c.nature.pace.walk * 0.6, 0.6, 'swim') !== 'going') to = null;
      if (c.rand() < dt * 0.04) c.say('glim.idle');
    },
  };
}

/** Somewhere in this room with water in it: the world is full of other people's. */
function wet(c: Creature): V3 | null {
  const { solids } = c.game,
    room = c.home ?? c.game.area.bounds,
    b = new T.Box3(),
    pools = solids.zones.filter((z) => z.kind === 'water' && z.on !== false && z.box.intersectsBox(room) && z.box.max.y - z.box.min.y > 0.9);
  for (let k = 0; k < 60 && pools.length; k++) {
    b.copy(pools[(c.rand() * pools.length) | 0].box).intersect(room);
    p.set(b.min.x + c.rand() * (b.max.x - b.min.x), 0, b.min.z + c.rand() * (b.max.z - b.min.z)).y = Math.max(b.min.y + 0.1, b.max.y - 1.1 - c.rand() * 2.5);
    if (solids.fits(p, 0.5, 1)) return p.clone();
  }
  return null;
}

const glim: Nature = {
  species: 'glim',
  body: { radius: 0.35, height: 0.7, step: 0.2, up: 0, across: 0, drop: 0, climb: false, wade: 0 },
  hp: 3,
  mass: 2,
  nourish: 0,
  traits: { flammable: 0, conductive: true },
  poise: Infinity,
  daze: 0.1,
  pace: { walk: 1.1, run: 4.2, accel: 5, turn: 3 },
  sight: { range: 26, cone: -1 },
  hearing: 1,
  swims: { deep: 0.25, land: 0.2 },
  frail: true,
  appetite: 0,
  stamina: 0,
  voice: { hurt: 'glim.hurt', death: 'glim.death' },
  // Hit one and the rest have gone out.
  armour(c, hit) {
    // They are mostly lamp. A shock is only good for them, and shows.
    if (hit.kind === 'shock') return (c.rig.flash(0.6), 0);
    const s = minds.get(c);
    if (!s) return 1;
    s.scare = 5;
    s.bad ??= { at: hit.at.clone(), who: null, until: c.game.time + 5, d: 1 };
    return 1;
  },
  mind(c) {
    const { game } = c,
      rig = c.rig as Shoal,
      s: Mind = { bad: null, scare: 0 };
    // Put down on the floor of a room, they are in the wrong part of it.
    if (!c.around.pool(p.copy(c.pos).setY(c.pos.y + 0.1))) {
      const at = c.den && c.around.pool(c.den) ? c.den : (c.haunts.find((h) => c.around.pool(h)) ?? wet(c));
      if (at) c.pos.set(at.x + c.rand() - 0.5, at.y, at.z + c.rand() - 0.5);
    }
    const den = c.den ?? c.pos.clone();
    c.den = den;
    c.trailhead.copy(den);
    const lamp = (game as Loom).light.lamp(c.pos, 0xffd792, 7.5, 0.95);
    lamp.live = true;
    let wait = c.rand() * 0.3,
      lit = 1;
    const aim = new T.Vector3(0, 0, 1);
    c.each = (dt) => {
      if ((wait -= dt) < 0) {
        wait = 0.25;
        look(c, s);
      }
      s.scare = Math.max(0, s.scare - dt);
      const { bad } = s,
        to = s.scare > 0 || (bad && bad.d < HIDE) ? 0.04 : bad && bad.d < LEAVE + 4 ? 0.55 : 1;
      lit += (to - lit) * (1 - Math.exp(-dt * (to < lit ? 6 : 1.2)));
      if (bad) aim.copy(c.pos).sub(bad.at).setY((c.pos.y - bad.at.y) * 0.5).normalize();
      if (bad && !rig.aim) c.say('glim.turn');
      rig.aim = bad ? aim : null;
      rig.tight += ((bad ? 1 : 0) - rig.tight) * (1 - Math.exp(-dt * (bad ? 5 : 1.5)));
      rig.lit = lit;
      rig.many = Math.max(3, Math.round(13 * clamp(0.3 + (0.7 * c.hp) / c.hpMax)));
      lamp.at.copy(c.pos).y += 0.5;
      lamp.on = lit;
    };
    minds.set(c, s);
    // They point at what they hear as well, if it is big enough.
    c.heard = (n, loud) => {
      if (loud < 0.35 || n.radius < 16 || s.bad?.who || regard(c, n.source ?? c).bond === 'tolerates') return;
      s.bad = { at: n.at.clone(), who: null, until: game.time + 4, d: n.at.distanceTo(c.pos) };
    };
    c.ended = () => {
      const { lamps } = (game as Loom).light,
        i = lamps.indexOf(lamp);
      if (i >= 0) lamps.splice(i, 1);
    };
    return [beached(c, { gasp: 9 }), point(c, s), about(c)];
  },
};
const minds = new WeakMap<Creature, Mind>();
export default glim;
