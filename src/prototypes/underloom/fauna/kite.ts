/**
 * Kite: five metres of cloth, a tail, and a string with a stick on the end and nobody holding it. It goes round and round over the place it
 * lives, and every so often comes low enough for the stick to be jumped for. Take it and it takes you: up, to the high places it knows, one
 * after another, waiting a moment at each. They sleep flat on roofs, where they are easily taken for roof.
 */
import * as T from 'three';
import { Mover } from '../game/solids';
import type { Bar } from '../game/solids';
import type { Entity, V3 } from '../game/types';
import { dread, foremost, panic, type Behaviour } from './brain';
import { Creature, type Nature } from './creature';
import type { Flyer } from './rigs/kite';
import { clamp, flat, inside, turnTo } from './society';

/** How high over the floor the stick passes when it comes low: a jump for somebody with nothing but legs. */
const REACH = 2.15;
/** And over a place it takes somebody to, so that their boots just clear it. */
const CLEAR = 2.3;
/** Seconds it waits at a place, and at the end for them to let go. */
const WAIT = 2.2,
  LAND = 5;
const DOWN = new T.Vector3(0, -1, 0),
  UP = new T.Vector3(0, 1, 0);
const spot = new T.Vector3(),
  p = new T.Vector3(),
  d = new T.Vector3();

interface Sail {
  rig: Flyer;
  bar: Bar;
  /** The stick, how it is moving, and the floor under the lot. */
  at: V3;
  vel: V3;
  floor: number | null;
  /** Seconds somebody has had hold of the stick, or been standing on it, and since they stopped. */
  held: number;
  ridden: number;
  /** Goes on being wary of the world until then. */
  wary: number;
  lies: V3 | null;
  /** The top of the room, for when it is minding its own business. */
  top: number;
}
/** The floor under a point, if there is one within reach. */
const under = (c: Creature, at: V3, far = 45, skip?: Mover) => c.game.solids.ray(d.copy(at).setY(at.y - 0.4), DOWN, far, skip)?.point.y ?? null;

/* ---------- somebody has the string ---------- */

function flown(c: Creature, s: Sail): Behaviour {
  let places: V3[] = [],
    to: V3 | null = null,
    waits = 0,
    since = 0,
    grace = 0,
    lost = 0,
    late = 0;
  /** High places it knows, the best first: far from here, and up. */
  const tour = () => {
    const known = [...c.perches, ...c.haunts].filter((h) => !c.home || inside(c.home, h, 0)),
      map = c.nav;
    for (let k = 0; map && k < 40 && known.length < 14; k++) {
      const at = map.any({ ...ground }, c.rand, c.home ?? c.game.area.bounds);
      if (at) known.push(at);
    }
    // There has to be room over it for five metres of cloth on seven of string.
    const roof = (h: V3) => c.game.solids.ray(p.copy(h).setY(h.y + 0.5), UP, s.rig.line + CLEAR + 1.5);
    const list = known.filter((h) => !roof(h));
    places = [];
    for (let n = 0; n < 3 && list.length; n++) {
      const from = places.at(-1) ?? s.at;
      list.sort((a, b) => score(b, from) - score(a, from));
      const next = list.shift()!;
      if (n && flat(next, from) < 5) continue;
      places.push(next.clone());
    }
  };
  const score = (h: V3, from: V3) => h.y * 1.4 + Math.min(18, flat(h, from)) * 0.8 - (flat(h, s.at) < 6 ? 14 : 0);
  return {
    name: 'being flown',
    urgent: true,
    want: () => (s.held > 0.12 || grace > 0 ? 0.96 : 0),
    enter() {
      c.say('kite.cry', 12, 'cry');
      since = lost = late = 0;
      tour();
      to = places.shift() ?? null;
      waits = 0;
    },
    run(dt) {
      since += dt;
      grace = s.held > 0 ? 0.5 : grace - dt;
      const { rig } = s;
      c.look = s.held > 0 ? s.at : null;
      if (since < 0.45) return void (c.play('alert'), c.halt());
      c.play('fly');
      const down = !to;
      if (to) {
        c.doing = 'taking somebody up';
        // Up first, or whoever is on the end of it is dragged through the furniture.
        const top = to.y + rig.line + CLEAR,
          off = flat(to, s.at);
        spot.set(to.x, top + (off > 5 ? 1.8 : 0), to.z);
        if (c.pos.y < top - 1.5 && off > 4) {
          d.subVectors(spot, c.pos).setY(0).setLength(Math.min(off, 3));
          spot.copy(c.pos).add(d).setY(top + 1);
        }
        const went = c.go(spot, off < 5 ? 2.4 : c.nature.pace.run, 0.3, 'fly');
        lost = went === 'lost' ? lost + 1 : lost;
        if (off < 1.4 && Math.abs(s.at.y - (to.y + CLEAR)) < 1) {
          waits += dt;
          c.doing = 'waiting for somebody to get off';
        }
        // Something is in the way, and has been for a while. There are other places.
        late += dt;
        if (waits > WAIT || lost > 3 || late > 14) {
          to = places.shift() ?? null;
          waits = lost = late = 0;
          if (to) c.say('kite.flap');
        }
      }
      if (down) {
        // That was all of them. Down again, and it looks at them until they let go.
        c.doing = 'putting somebody down';
        waits += dt;
        const home = c.den ?? c.trailhead,
          y = under(c, s.at) ?? s.at.y - 3;
        spot.set(home.x, y + rig.line + 1.9, home.z);
        if (flat(home, c.pos) < 4) spot.set(c.pos.x, y + rig.line + 1.9, c.pos.z);
        c.go(spot, 4, 0.4, 'fly');
        if (waits > LAND + 6) {
          tour();
          to = places.shift() ?? null;
          waits = late = 0;
        }
      }
    },
    leave() {
      s.wary = c.game.time + 2;
      grace = 0;
    },
  };
}
const ground = { radius: 0.7, height: 2, step: 0.4, up: 0, across: 0, drop: 0, climb: false, wade: 0 };

/* ---------- nobody has ---------- */

/** Round and round, high, and then low for once round. In still air it is mostly low. */
function wheel(c: Creature, s: Sail): Behaviour {
  let a = c.rand() * 6.3,
    alt = c.pos.y,
    low = c.rand() < 0.4,
    laps = 0;
  const way = c.rand() < 0.5 ? 1 : -1;
  return {
    name: 'going round',
    want: () => 0.2,
    enter() {
      alt = c.pos.y;
      // From where it is, not from wherever it left off.
      const home = c.den ?? c.trailhead;
      a = Math.atan2(c.pos.x - home.x, c.pos.z - home.z);
      if (s.ridden > 0) low = false;
    },
    run(dt) {
      const still = !!c.game.save.events['#kite'] || !c.game.solids.zones.some((z) => z.kind === 'wind'),
        home = c.den ?? c.trailhead,
        wide = c.home ? Math.min(c.home.max.x - c.home.min.x, c.home.max.z - c.home.min.z) / 2 : 20,
        r = clamp(wide - 4, 4, 11),
        // How far the stick hangs under it just now.
        line = c.pos.y - s.at.y,
        base = s.floor ?? alt - line - REACH,
        there = base + line + REACH,
        high = Math.min(s.top - 1.5, Math.max(home.y, base + s.rig.line + REACH + 7)),
        goal = low ? there : high;
      alt += clamp(goal - alt, -dt * 2, dt * 2);
      const near = Math.abs(c.pos.y - goal) < 1;
      a += (dt * way * (low ? 3.6 : 4.4)) / r;
      if (near) laps += (dt * 4) / r / 6.283;
      if (laps > (low ? (still ? 2 : 1.1) : still ? 0.4 : 1.4)) ((low = !low), (laps = 0));
      spot.set(home.x + Math.sin(a) * r, alt, home.z + Math.cos(a) * r);
      // Wherever it has got to, the next bit of the round is ahead of it.
      const behind = turnTo(Math.atan2(c.pos.x - home.x, c.pos.z - home.z), a) * way;
      if (behind > 0.7) a -= (behind - 0.7) * way;
      c.doing = low && near ? 'trailing its string' : 'going round';
      c.go(spot, low ? 3.8 : c.nature.pace.walk, 0.3, 'fly');
      if (c.rand() < dt * 0.05) c.say(c.rand() < 0.3 ? 'kite.idle' : 'kite.flap');
    },
  };
}

/** Flat on the slates, being slates. */
function lie(c: Creature, s: Sail): Behaviour {
  return {
    name: 'lying on the roof',
    want: () => (s.lies && c.game.time > s.wary && c.needs.fear < 0.3 && (c.asleep || c.needs.tired > 0.75) ? 0.32 : 0),
    run(dt) {
      const at = s.lies!;
      if (flat(at, c.pos) > 0.7 || c.pos.y > at.y + 1.2) {
        c.doing = 'coming down';
        c.asleep = false;
        spot.copy(at).setY(at.y + (flat(at, c.pos) > 2 ? 3 : -0.4));
        if (c.go(spot, 3, 0.25, 'fly') === 'lost') s.wary = c.game.time + 20;
        return;
      }
      c.halt();
      c.vel.y = Math.min(c.vel.y, -1.4);
      c.asleep = true;
      c.doing = 'asleep, flat';
      c.play('sleep');
      c.needs.tired = Math.max(0, c.needs.tired - dt / 200);
      // Two people's worth of patience.
      if (s.ridden > 2.4) wake();
    },
    leave: () => void (c.asleep = false),
  };
  function wake() {
    c.asleep = false;
    c.needs.tired = 0;
    s.wary = c.game.time + 40;
    c.say('kite.cry', 14, 'cry');
  }
}

/** Something it would rather not meet, or that has just hit it. */
function off(c: Creature, s: Sail): Behaviour {
  return {
    name: 'getting away',
    urgent: true,
    want() {
      const f = dread(c);
      return c.needs.fear > 0.45 || (f && f.level > 0.35) ? 0.7 : 0;
    },
    run() {
      const from = dread(c)?.of.ghost.pos ?? c.trailhead;
      spot.copy(c.pos).sub(from).setY(0).normalize().multiplyScalar(6).add(c.pos).setY(c.pos.y + 5);
      if (c.home) spot.clamp(c.home.min, c.home.max);
      c.go(spot, c.nature.pace.run, 0.5, 'flap');
      s.wary = c.game.time + 6;
    },
  };
}

/** Filaments fizz. */
function snack(c: Creature): Behaviour {
  let last = 0;
  const prey = () => foremost(c, 'eats', 24, (k) => k.who.kind === 'filament');
  return {
    name: 'after a Filament',
    want: () => (c.game.time - last > 30 && c.needs.hunger > 0.5 && prey() ? 0.45 : 0),
    run() {
      const k = prey();
      if (!k) return;
      c.look = k.ghost.pos;
      const mouth = c.mouth(p);
      if (mouth.distanceTo(k.ghost.pos) < 1.1 && k.who instanceof Creature && !k.who.dead) {
        last = c.game.time;
        c.play('eat', 0.8, true);
        c.say('kite.flap');
        c.game.fx.burst('spark', mouth, { count: 14, speed: 3 });
        c.feed(0.5, 'filament');
        k.who.gone = true;
        return;
      }
      c.go(spot.copy(k.ghost.pos), c.nature.pace.run, 0.2, k.d < 7 ? 'dive' : 'fly');
    },
  };
}

const kite: Nature = {
  species: 'kite',
  body: { radius: 0.9, height: 0.7, step: 0.2, up: 0, across: 0, drop: 0, climb: false, wade: 0 },
  hp: 9,
  mass: 26,
  nourish: 0,
  traits: { flammable: 5 },
  poise: 4,
  daze: 0.5,
  pace: { walk: 4.6, run: 7.5, accel: 9, turn: 1.7 },
  sight: { range: 34, cone: -0.3 },
  hearing: 0.6,
  flies: true,
  appetite: 1 / 300,
  stamina: 1 / 260,
  voice: { hurt: 'kite.hurt', death: 'kite.death' },
  mind(c) {
    const { game } = c,
      { solids } = game,
      rig = c.rig as Flyer,
      at = c.pos.clone().add(p.set(0, -rig.line + 0.4, 0)),
      bar: Bar = { a: at.clone(), b: at.clone(), kind: 'rail', owner: c, load: 0 },
      s: Sail = { rig, bar, at, vel: new T.Vector3(), floor: null, held: 0, ridden: 0, wary: 0, lies: null, top: c.home?.max.y ?? 1e3 };
    // With somebody on the string it may go out at the top of the room: the string is longer than most of them are high.
    if (c.home) (c.home = c.home.clone()).max.y += rig.line + CLEAR + 1;
    rig.winder = at;
    solids.bars.add(bar);
    c.tags.add('anchor');
    c.focus = (out) => out.copy(at);

    // Something to stand on, for as long as it puts up with it.
    const deck = new T.Object3D(),
      board = new T.BoxGeometry(1.5, 0.14, 2.7).translate(0, -0.07, 0),
      mover = solids.addMover(new Mover(deck, board, 'cloth'));
    deck.position.copy(c.pos);
    mover.owner = c;
    mover.solid = false;
    board.dispose();
    c.ignoring(mover);

    // One that lives on a floor sleeps there.
    const den = c.den ?? c.pos,
      y = solids.ray(p.copy(den).setY(den.y + 0.8), DOWN, 2.4, mover)?.point.y;
    if (y !== undefined && c.den) {
      s.lies = den.clone().setY(y);
      if (c.asleep || c.rand() < 0.8) {
        c.pos.copy(s.lies);
        c.needs.tired = 1;
        c.asleep = true;
      }
    }
    let look = 0;
    c.each = (dt) => {
      const down = c.act === 'sleep';
      if ((look -= dt) < 0) {
        look = 0.3;
        s.floor = under(c, c.pos, 50, mover);
      }
      // Who has hold of it? The stick knows by its weight; the line has to be asked.
      const { line } = game.player,
        pulled = bar.load > 0.004 || (line?.target === c && line.mode === 'swing');
      s.held = pulled ? s.held + dt : 0;
      rig.taut += ((pulled ? 1 : 0) - rig.taut) * (1 - Math.exp(-dt * (pulled ? 9 : 3)));

      // The stick swings on its string, and the string is only so long.
      const drag = Math.exp(-dt * (pulled ? 2.6 : 1.4));
      s.vel.y -= 13 * dt;
      p.copy(c.vel).multiplyScalar(pulled ? 0.8 : 0.5);
      s.vel.sub(p).multiplyScalar(drag).add(p);
      d.copy(at);
      at.addScaledVector(s.vel, dt);
      p.copy(c.pos).y += 0.4;
      if (down) {
        // Lying beside it, where it was dropped.
        spot.set(Math.cos(c.yaw), 0, -Math.sin(c.yaw)).multiplyScalar(2.1).add(c.pos).setY(c.pos.y + 0.09);
        at.lerp(spot, 1 - Math.exp(-dt * 5));
      } else {
        const long = at.distanceTo(p);
        if (long > rig.line) at.sub(p).multiplyScalar(rig.line / long).add(p);
        if (at.distanceToSquared(c.pos) > rig.line * rig.line * 4) at.copy(p).y -= rig.line;
        if (s.floor !== null && at.y < s.floor + 0.12) at.y = s.floor + 0.12;
      }
      s.vel.copy(at).sub(d).divideScalar(Math.max(dt, 1e-3));
      if (s.vel.lengthSq() > 200) s.vel.setLength(14);
      rig.turned += clamp(turnTo(rig.turned, c.yaw), -dt * 1.2, dt * 1.2);
      p.set(Math.cos(rig.turned), 0, -Math.sin(rig.turned)).multiplyScalar(0.46);
      bar.a.copy(at).sub(p);
      bar.b.copy(at).add(p);

      // Its back.
      rig.rider!.updateWorldMatrix(true, false);
      deck.position.setFromMatrixPosition(rig.rider!.matrixWorld);
      deck.rotation.y = c.yaw;
      let over = false,
        on: Entity | null = null;
      if (!c.dead)
        for (const e of c.society.bodies) {
          if (e === c || e.carriedBy || (e.mass ?? 1) < 3 || e.pos.y < deck.position.y - 0.3 || flat(e.pos, deck.position) > 4) continue;
          over = true;
          if (flat(e.pos, deck.position) < 1.4 && Math.abs(e.pos.y - deck.position.y) < 0.25) on = e;
        }
      // Reeling from a blow it has no back to speak of: that swings metres away from under whoever is there.
      mover.solid = over && c.act !== 'stagger';
      s.ridden = on ? s.ridden + dt : Math.max(0, s.ridden - dt * 2);
      rig.level += ((on && !down ? 1 : 0) - rig.level) * (1 - Math.exp(-dt * 4));
      c.needs.fear = Math.max(0, c.needs.fear - dt * 0.12);
    };
    const gone = () => {
      solids.bars.delete(bar);
      mover.solid = false;
      c.tags.delete('anchor');
    };
    c.slain = () => {
      gone();
      rig.taut = 0;
      rig.winder = null;
      rig.line = 1.2;
    };
    c.ended = () => {
      gone();
      solids.removeMover(mover);
      mover.bvh.geometry.dispose();
    };
    return [panic(c), flown(c, s), off(c, s), snack(c), lie(c, s), wheel(c, s)];
  },
};
export default kite;
