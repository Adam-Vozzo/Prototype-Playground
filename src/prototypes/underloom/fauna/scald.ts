/**
 * Scald: a held breath. Hot, it goes up; as it cools it comes down, and has a cry about it, which is rain. Then it is a
 * wet cloth on two weights until it finds something warm. You can stand on one for two seconds. It bursts upwards and
 * outwards, and what is inside is water, so a fire underneath goes out.
 */
import * as T from 'three';
import { Mover, type Zone } from '../game/solids';
import type { Entity, Hit, SoundLoop, V3 } from '../game/types';
import { chemistry, puddle, splash, steam } from '../sim/elements';
import { dread, shelter, type Behaviour } from './brain';
import { Creature, type Nature } from './creature';
import type { Bag } from './rigs/scald';
import { clamp, flat } from './society';

/** Seconds it bears somebody, and seconds from a blow to the bang. */
const BEARS = 2,
  FUSE = 0.55;
/** From full to flat with nothing done to it, and from flat to full over a fire or by its own effort. */
const COOLS = 46,
  WARMS = 5,
  PUFFS = 17;
const DOWN = new T.Vector3(0, -1, 0),
  UP = new T.Vector3(0, 1, 0);
const spot = new T.Vector3(),
  p = new T.Vector3();

interface Breath {
  air: number;
  /** Seconds of weight on it. */
  load: number;
  /** Set when struck: when it goes. */
  fuse: number;
  by: Entity | null;
  gone: boolean;
}
/** Its own top is not the floor. */
type Bubble = Creature & { under?: Mover };
/** Is there a wind blowing up through it just now? */
const draught = (c: Creature) => c.game.solids.zones.some((z) => z.kind === 'updraft' && z.on !== false && z.box.containsPoint(p.copy(c.pos).setY(c.pos.y + 0.6)));
/** How far down the floor is, and where. */
function floor(c: Bubble, far = 30) {
  return c.game.solids.ray(p.copy(c.pos).setY(c.pos.y + 0.3), DOWN, far, c.under);
}

/** All of it at once. */
function burst(c: Bubble, b: Breath) {
  if (b.gone) return;
  b.gone = true;
  const { game } = c,
    full = b.air > 0.35,
    heart = c.pos.clone().setY(c.pos.y + c.height * 0.6);
  game.sound.play('scald.burst', heart, { gain: full ? 1 : 0.5, pitch: full ? c.self.pitch : 1.3 });
  game.fx.burst('splash', heart, { count: full ? 34 : 12, size: 1.3, speed: full ? 7 : 3 });
  game.fx.burst('lint', heart, { count: 14, color: 0xcfb39d, speed: 5 });
  if (full) {
    steam(game, heart, 2.1);
    game.fx.shockwave(heart, 2.3, 0xf0e0ca);
    game.shake(0.4, heart);
    game.bus.emit('noise', { at: heart.clone(), radius: 24, source: c, kind: 'burst' });
    // Hot, and it all has to go somewhere. Whoever was on top goes up.
    for (const e of game.things.near(heart, 2)) {
      if (e === c || !e.hit || e.carriedBy) continue;
      const above = e.pos.y > heart.y + 0.15,
        dir = above ? UP.clone() : p.copy(e.pos).setY(e.pos.y + e.height * 0.5).sub(heart).normalize().setY(0.45).normalize().clone();
      const at = e.pos.clone().setY(e.pos.y + e.height * 0.4);
      const hit: Hit = { kind: above ? 'slam' : 'burn', damage: game.tuning.life?.damage ?? 1, from: c, at, dir, knock: above ? 14 : 8 };
      game.bus.emit('hit', { target: e, hit, result: e.hit(hit, game) });
    }
  }
  shower(c, full ? 1 : 0.4, 2.4);
}
/** What was in it comes down, on whatever is under it. */
function shower(c: Bubble, amount: number, wide: number) {
  const { game } = c,
    land = floor(c, 14);
  splash(game, c.pos, wide, 'wet', 0.7 * amount, c);
  if (!land) return;
  const at = land.point;
  game.sound.play('scald.rain', at);
  game.fx.burst('splash', at, { count: 8 + 14 * amount, size: 0.8, speed: 2.4 });
  puddle(game, at, 0.6 + 0.9 * amount, 'water');
  splash(game, at, wide, 'wet', 0.8 * amount, c);
  for (const f of [...chemistry(game).fires.values()])
    if (flat(f.e.pos, at) < wide + f.e.radius && f.e.pos.y < c.pos.y + 1 && f.e.pos.y > at.y - 1.5) chemistry(game).douse(f.e);
}

/** Somebody is on it, or has hit it. */
function strain(c: Creature, b: Breath): Behaviour {
  return {
    name: 'holding it in',
    urgent: true,
    want: () => (b.fuse || (b.load > 0.05 && b.air > 0.35) ? 0.99 : 0),
    enter() {
      c.say('scald.tell', 0);
    },
    run() {
      c.look = b.by?.pos ?? null;
      c.busy = 0.1;
      // Down, slowly, with great dignity. Unless there is a draught under the two of you, and then it is a lift.
      if (draught(c)) c.go(spot.copy(c.pos).setY(c.pos.y + 6), 6.5, 0.1, 'fly');
      else c.go(spot.copy(c.pos).setY(c.pos.y - 3), b.load > 0 ? 1.1 : 0.4, 0.1, 'fly');
      c.play('strain');
    },
  };
}

/** Everything about where to be follows from how hot it is. */
function float(c: Creature, b: Breath): Behaviour {
  let over: V3 | null = null,
    ride: Zone | null = null,
    stay = 0,
    low = 0,
    high = 6,
    puff = 0;
  const shaft = () => {
    let best: Zone | null = null,
      d = 26;
    for (const z of c.game.solids.zones) {
      if (z.kind !== 'updraft') continue;
      const to = flat(z.box.getCenter(p), c.pos);
      if (to < d && (!c.home || c.home.intersectsBox(z.box))) ((d = to), (best = z));
    }
    return best as Zone | null;
  };
  return {
    name: 'rising',
    want: () => (b.air > 0.22 && !c.grounded ? 0.3 : b.air > 0.8 ? 0.34 : 0),
    run(dt) {
      if (!over || (stay -= dt) < 0) {
        stay = 12 + 14 * c.rand();
        // For pleasure, if there is a draught anywhere: they go up it, and come down, and go up it.
        const z = (ride = c.rand() < 0.75 ? shaft() : null);
        over = z ? z.box.getCenter(new T.Vector3()).setY(z.box.min.y) : (c.stroll(c.trailhead, 9)?.clone() ?? c.trailhead.clone());
        const down = c.game.solids.ray(p.copy(over).setY(over.y + 1), DOWN, 20);
        low = (down?.point.y ?? over.y) + 0.7;
        const lid = c.game.solids.ray(p.copy(over).setY(low + 1), UP, 24);
        high = Math.min(low + (z ? 14 : 7.5), (lid?.point.y ?? 1e3) - c.height - 0.5, (c.home?.max.y ?? 1e3) - c.height);
      }
      const { x, z } = over;
      // Some draughts come and go. Then it is up with a rush and down again, and up, and it never gets tired of it.
      const blown = !!ride && draught(c),
        k = blown ? 1 : ride?.on === false ? 0 : clamp((b.air - 0.22) / 0.7);
      if (blown) b.air = Math.min(1, b.air + dt * 0.12);
      spot.set(x + 0.5 * Math.sin(c.game.time * 0.31 + c.id), low + (high - low) * k, z + 0.5 * Math.cos(c.game.time * 0.27 + c.id));
      c.doing = c.vel.y > 0.08 ? 'rising' : c.vel.y < -0.08 ? 'coming down' : 'floating';
      if (c.go(spot, blown ? 5 : ride ? 2 : c.nature.pace.walk, 0.35, 'fly') === 'lost') stay = 0;
      if ((puff -= dt) < 0) {
        puff = 2.5 + 4 * c.rand();
        c.game.fx.steam(c.mouth(p), DOWN, 0.5);
        if (c.rand() < 0.3) c.say('scald.idle');
      }
    },
  };
}

/** It has cooled. It minds. */
function rain(c: Creature, b: Breath): Behaviour {
  let left = 0,
    drip = 0;
  return {
    name: 'raining',
    urgent: true,
    want: () => (left > 0 ? 0.8 : b.air <= 0.22 && b.air > 0.02 && !c.grounded ? 0.7 : 0),
    enter() {
      left = 4.5;
      drip = 0;
    },
    run(dt) {
      left -= dt;
      b.air = Math.max(0.02, b.air - dt * 0.05);
      c.go(spot.copy(c.pos).setY(c.pos.y - 1), 0.35, 0.05, 'fly');
      c.play('rain');
      if ((drip -= dt) > 0) return;
      drip = 0.75;
      shower(c, 0.3, 1.1);
      c.game.fx.burst('splash', c.mouth(p), { dir: DOWN, count: 5, size: 0.7, speed: 1.5 });
      if (left <= 0) b.air = 0;
    },
    leave() {
      left = 0;
      b.air = Math.min(b.air, 0.02);
    },
  };
}

/** A wet cloth on two weights, going to look for a fire. */
function refill(c: Creature, b: Breath): Behaviour {
  let to: V3 | null = null,
    warm = false,
    look = 0,
    hum: SoundLoop | null = null;
  const quiet = () => {
    hum?.stop();
    hum = null;
  };
  return {
    name: 'looking for something warm',
    want: () => (b.air < 0.98 && (c.grounded || b.air <= 0.22) ? 0.33 : 0),
    enter() {
      to = null;
      look = 0;
    },
    run(dt) {
      // On its feet, more or less.
      c.vel.y = Math.min(c.vel.y, -1.2 + b.air);
      if (!c.grounded) return void c.play('idle');
      if ((look -= dt) < 0) {
        look = 1.5;
        const s = c.around.warmest(c, 26);
        warm = !!s;
        // Beside it, not in it.
        if (s) {
          p.copy(c.pos).sub(s.at).setY(0);
          if (p.lengthSq() < 0.01) p.set(1, 0, 0);
          to = p.setLength((s.who?.radius ?? 0.3) + 0.85).add(s.at).clone();
          to.y = c.pos.y;
        }
      }
      const hot = c.around.warmthAt(c.pos);
      if (to && warm && flat(to, c.pos) > 0.5 && b.air < 0.5) {
        quiet();
        c.doing = 'looking for something warm';
        const went = c.go(spot.copy(to).setY(c.pos.y), 0.75, 0.4, 'walk');
        c.vel.y = -1.2;
        if (went !== 'lost') return;
        to = null;
        warm = false;
      }
      c.halt();
      // With no fire anywhere it has to do it all itself.
      c.doing = hot > 0.15 ? 'filling up' : 'breathing in, and in';
      if (c.asleep) return;
      b.air = Math.min(1, b.air + dt * Math.max(1 / PUFFS, hot / WARMS));
      c.play('fill');
      hum ??= c.game.sound.loop?.('scald.fill', () => c.pos, { level: 0.2 }) ?? null;
      hum?.level(0.2 + 0.8 * b.air);
      if (b.air > 0.97) c.vel.y = 1.2;
    },
    leave: quiet,
  };
}

function away(c: Creature, b: Breath): Behaviour {
  return {
    name: 'keeping out of reach',
    want() {
      const d = dread(c);
      return d && d.level > 0.3 && b.air > 0.35 ? 0.4 + 0.4 * d.level : 0;
    },
    run() {
      const from = dread(c)?.of.ghost.pos;
      if (from) c.go(spot.copy(c.pos).multiplyScalar(2).sub(from).setY(c.pos.y + 2.5), c.nature.pace.run, 0.3, 'flee');
    },
  };
}

const scald: Nature = {
  species: 'scald',
  body: { radius: 0.45, height: 1.3, step: 0.2, up: 0, across: 0, drop: 0, climb: false, wade: 0 },
  hp: 6,
  mass: 9,
  nourish: 0,
  traits: { flammable: 0, buoyant: true, conductive: true },
  poise: Infinity,
  daze: 0.4,
  pace: { walk: 0.85, run: 2, accel: 2.2, turn: 1.1 },
  sight: { range: 20, cone: -0.6 },
  hearing: 0.5,
  flies: true,
  frail: true,
  warm: 0.45,
  appetite: 0,
  stamina: 0,
  voice: { hurt: 'scald.hurt', death: '' },
  // Touch it and it holds its breath. That never helps.
  armour(c, hit) {
    const b = breaths.get(c);
    if (!b || hit.damage > 90) return 1;
    if (b.air <= 0.35) return 1;
    if (!b.fuse) b.fuse = c.game.time + (hit.kind === 'pin' || hit.kind === 'shock' ? FUSE * 0.8 : FUSE);
    b.by = hit.from;
    return 0.01;
  },
  mind(c: Bubble) {
    const { game } = c,
      { solids } = game,
      rig = c.rig as Bag;
    const b: Breath = { air: 0.5 + 0.5 * c.rand(), load: 0, fuse: 0, by: null, gone: false };
    breaths.set(c, b);
    const tall = c.height,
      round = c.radius;

    // The top of it, to stand on. It says so for two seconds.
    const top = new T.Object3D(),
      drum = new T.CylinderGeometry(0.44, 0.4, 0.14, 10).translate(0, -0.07, 0);
    top.position.copy(c.pos).setY(c.pos.y + tall);
    const mover = solids.addMover(new Mover(top, drum, 'cloth'));
    mover.owner = c;
    drum.dispose();
    c.ignoring(mover);
    c.under = mover;

    c.each = (dt) => {
      b.air = Math.max(0, b.air - (c.grounded ? 0 : dt / COOLS));
      rig.air = b.air;
      c.height = tall * (0.42 + 0.58 * b.air);
      c.radius = round * (0.6 + 0.4 * b.air);
      rig.rider!.updateWorldMatrix(true, false);
      top.position.setFromMatrixPosition(rig.rider!.matrixWorld);
      if (b.air > 0.35 && c.vel.y < 6.5 && draught(c)) c.vel.y += (6.5 - c.vel.y) * (1 - Math.exp(-dt * 3));
      c.matter.heat = Math.min(c.matter.heat, 0.3);
      // There is only a top when there is somebody to stand on it.
      let rider: Entity | null = null,
        over = false;
      if (b.air > 0.35 && !c.dead)
        for (const e of c.society.bodies) {
          if (e === c || e.carriedBy || (e.mass ?? 1) < 3 || e.pos.y < top.position.y - 0.5 || flat(e.pos, top.position) > 3.5) continue;
          over = true;
          if (flat(e.pos, top.position) < 0.6 && Math.abs(e.pos.y - top.position.y) < 0.22 && e.vel.y < 1.5) rider = e;
        }
      mover.solid = over;
      if (rider) b.by = rider;
      b.load = clamp(b.load + (rider ? dt : -1.6 * dt), 0, BEARS);
      const fuse = b.fuse ? 1 - (b.fuse - game.time) / FUSE : 0;
      rig.press = Math.max(b.load / BEARS, fuse);
      // The blow shows as the seams do.
      c.menace = rig.press > 0.35 ? rig.press : 0;
      if (b.load >= BEARS || fuse >= 1) c.hit({ kind: 'slam', damage: 99, from: b.by, at: c.pos.clone(), dir: UP.clone(), knock: 0 }, game);
    };
    c.slain = () => {
      mover.solid = false;
      burst(c, b);
    };
    c.ended = () => {
      solids.removeMover(mover);
      mover.bvh.geometry.dispose();
    };
    // Nothing in it to ring.
    c.rung = () => true;
    return [strain(c, b), rain(c, b), shelter(c, { speed: 1.4, resting: 'idle' }), away(c, b), float(c, b), refill(c, b)];
  },
};
const breaths = new WeakMap<Creature, Breath>();
export default scald;
