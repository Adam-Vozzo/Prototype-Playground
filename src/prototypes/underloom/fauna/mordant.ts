/**
 * Mordant: a newt that wears whatever it was last in. Out of madder it spits fire, out of woad it shocks, out of weld the floor it spits on is
 * no floor. It means none of it personally: come close and the bag under its chin fills, and if you are still there when it is full, that is
 * that. Dip it in another vat and it is another Mordant. Rinse it and it is a plain newt, and goes round by the wall.
 *
 * Everything it does it does by way of sim/elements.ts, and what it is standing in is told it by the Dyeworks' own soak.ts.
 */
import * as T from 'three';
import type { Loom } from '../game/game';
import { thing } from '../game/registry';
import type { Zone } from '../game/solids';
import type { Entity, Game, Player, V3 } from '../game/types';
import { discharge, puddle, splash } from '../sim/elements';
import { dread, foremost, investigate, panic, sleep, wander, type Behaviour, type Known } from './brain';
import { Creature, type Nature } from './creature';
import type { MordantRig } from './rigs/mordant';
import { clamp, flat } from './society';

type Dye = 'red' | 'blue' | 'yellow';
const DYES: Dye[] = ['red', 'blue', 'yellow'];
/** Painted by what light it throws: it has to be read by its own glow in a cellar. */
const paint = { red: new T.Color(1.05, 0.2, 0.13), blue: new T.Color(0.14, 0.38, 1.1), yellow: new T.Color(1.08, 0.72, 0.1), none: new T.Color(0.96, 0.92, 0.84) };
const drop = { red: 0xff7a3c, blue: 0x5aa6ff, yellow: 0xffd45c };
const WARN = 0.8;
/** How near is too near, and how far it can put a mouthful. */
const NEAR = 6,
  RANGE = 8.5;
const G = 14;
const p = new T.Vector3(),
  way = new T.Vector3(),
  DOWN = new T.Vector3(0, -1, 0);

interface Coat {
  rig: MordantRig;
  dye: Dye | null;
  /** Seconds since it was last in anything. */
  dry: number;
  /** 0..1 how much it has had of somebody. */
  cross: number;
  /** When it was rinsed. */
  bare: number;
  /** Until when the wet it stands in is its own. */
  own: number;
}
/** What it is standing in, by the rules of the Dyeworks once it has been near them; elsewhere by the colour of the water. */
let vat: ((g: Loom, e: Entity) => Dye | 'clean' | null) | null = null,
  asked = false;
const standsIn = (c: Creature): Dye | 'clean' | null => {
  const g = c.game as Loom;
  if (!asked && g.world?.here?.placed.region.id === 'dye') {
    asked = true;
    void import('../world/regions/dye/soak').then((m) => (vat = m.standsIn));
  }
  if (vat) return vat(g, c);
  const z = g.solids.zone('water', p.copy(c.pos).setY(c.pos.y + 0.05));
  return z ? (z.dye ?? 'clean') : null;
};
const vats = (g: Game) => g.solids.zones.filter((z): z is Zone & { dye: Dye } => z.kind === 'water' && z.on !== false && !!z.dye);

/** A mouthful, on its way. Falls like anything else, and is whatever colour it was. */
function mouthful(c: Creature, dye: Dye, at: V3, to: V3) {
  const { game: g } = c,
    ball = new T.Mesh(shape, new T.MeshBasicMaterial({ color: drop[dye] })),
    e: Entity = { ...thing('spit', ball, [], at), radius: 0.16, height: 0.3, lockable: false, update() {} };
  const t = clamp(flat(at, to) / 11, 0.28, 0.8);
  e.vel.set((to.x - at.x) / t, (to.y + 0.3 - at.y) / t + 0.5 * G * t, (to.z - at.z) / t);
  let life = 3,
    trail = 0;
  const land = (floor: V3 | null, who: Entity | null) => {
    e.gone = true;
    g.fx.burst('splash', e.pos, { count: 16, speed: 4, color: drop[dye] });
    g.sound.play('splash', e.pos, { pitch: 1.3, gain: 0.7 });
    if (dye === 'red') {
      // In the face it is a scald, and out. Straw, webs and oil take it further.
      if (who) c.strike(who, 'burn', 1, 5);
      splash(g, e.pos, 1.2, 'heat', 0.7, c);
      g.fx.burst('ember', e.pos, { count: 14, speed: 4 });
      // What missed goes on burning for a little on the floor.
      const pool = !who && floor && puddle(g, floor, 0.8, 'oil');
      if (pool) pool.matter!.heat = 1;
    } else if (floor) slippery(g, puddle(g, floor, 1.9, 'oil'));
  };
  e.update = (dt) => {
    e.vel.y -= G * dt;
    const step = way.copy(e.vel).multiplyScalar(dt),
      far = step.length();
    if ((life -= dt) < 0) return void (e.gone = true);
    for (const o of c.society.bodies)
      if (o !== c && !o.gone && Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z) < o.radius + 0.3 && e.pos.y > o.pos.y - 0.2 && e.pos.y < o.pos.y + o.height + 0.2) {
        const floor = g.solids.ray(p.copy(o.pos).setY(o.pos.y + 0.3), DOWN, 2);
        return land(floor?.point ?? null, o);
      }
    const hit = g.solids.ray(e.pos, step.normalize(), far + 0.12);
    if (hit) {
      e.pos.copy(hit.point).addScaledVector(hit.normal, 0.05);
      const floor = hit.normal.y > 0.6 ? hit : g.solids.ray(e.pos, DOWN, 5);
      return land(floor?.point ?? null, null);
    }
    e.pos.addScaledVector(e.vel, dt);
    ball.position.copy(e.pos);
    ball.scale.setScalar(1 + 0.2 * Math.sin(g.time * 40));
    if ((trail -= dt) < 0) {
      trail = 0.04;
      g.fx.burst(dye === 'red' ? 'ember' : 'splash', e.pos, { count: 1, speed: 0.4, color: drop[dye] });
    }
  };
  e.dispose = () => {
    ball.removeFromParent();
    ball.material.dispose();
  };
  g.things.add(e);
}
const shape = new T.IcosahedronGeometry(0.17, 1);
const tint = (pool: ReturnType<typeof puddle>, color: number) => void pool?.skin?.uniforms.uTint.value.setHex(color).multiplyScalar(2);
/** Weld on a floor: nothing on it has any grip, whoever they are. */
function slippery(g: Game, pool: ReturnType<typeof puddle>) {
  if (!pool) return;
  tint(pool, drop.yellow);
  const was = pool.update;
  pool.update = (dt) => {
    was.call(pool, dt, g);
    for (const e of g.things.near(pool.pos, pool.radius)) {
      if (Math.abs(e.pos.y - pool.pos.y) > 0.3) continue;
      if ('groundSurface' in e) (e as Player).groundSurface = 'glass';
      else if (e instanceof Creature && e.species !== 'mordant' && !e.dead) e.skid(0.2);
    }
  };
}

/** The bag fills while you stand there. If you have gone before it is full, nothing happened. */
function mind(c: Creature, m: Coat): Behaviour {
  let phase: 'look' | 'windup' | 'let go' | 'recover' = 'look',
    who: Known | null = null,
    rest = 0;
  const aim = new T.Vector3(),
    at = new T.Vector3();
  const pick = () => foremost(c, 'rivals', 12) ?? (c.sore && !c.sore.who.gone && c.game.time - c.sore.when < 12 ? (c.known.find((k) => k.who === c.sore!.who) ?? null) : null);
  return {
    name: 'minding its colour',
    want() {
      if (phase !== 'look') return 0.95;
      if (!m.dye || c.game.time < rest) return 0;
      const k = pick();
      return k && k.ghost.visible && k.d < NEAR + 3 + 3 * m.cross ? 0.42 + 0.4 * m.cross : 0;
    },
    enter() {
      phase = 'look';
      if (!m.cross) c.say('mordant.alert', 6, 'puff');
    },
    run(dt) {
      if (phase === 'look') who = pick() ?? who;
      if (!who) return;
      const { ghost } = who,
        d = flat(ghost.pos, c.pos);
      c.target = who.who;
      if (phase === 'look') {
        c.menace = 0.3 + 0.4 * m.cross;
        const sore = c.sore?.who === who.who && c.game.time - c.sore.when < 12;
        // Closing on it is ruder than being there.
        const closing = ghost.vel.x * (c.pos.x - ghost.pos.x) + ghost.vel.z * (c.pos.z - ghost.pos.z) > 0.5 ? 1 : 0.45;
        m.cross = clamp(m.cross + dt * (sore ? 1.5 : ghost.visible && d < NEAR ? 0.7 * closing * (1.5 - d / NEAR) : -0.3));
        c.watch(ghost.pos, 1);
        const reach = m.dye === 'blue' ? 2.5 : RANGE;
        // Woad has no reach. It has to come and do it in person.
        if (m.cross >= 1 && d > reach && d < RANGE + 3) return void c.go(ghost.pos, 2.6, reach * 0.75, 'walk');
        c.halt();
        c.play('alert');
        if (m.cross >= 1 && ghost.visible && d < reach && c.society.mayAttack(c, who.who)) {
          phase = 'windup';
          c.busy = WARN + 1.8;
          c.play('windup', WARN, true);
          c.say('mordant.tell', 9, 'puff');
          // It runs off it, blue, and it is what the shock will run through. Get out of the wet.
          if (m.dye === 'blue') {
            tint(puddle(c.game, c.pos, 2.7), drop.blue);
            m.own = c.game.time + 9;
          }
        }
        return;
      }
      if (phase === 'windup') {
        c.menace = 1;
        c.play('windup', WARN);
        if (c.actTime < WARN - 0.25 && ghost.visible) aim.copy(ghost.pos).addScaledVector(ghost.vel, 0.35);
        c.watch(aim, 1.6);
        if (m.dye === 'blue' && c.rand() < dt * 14) c.game.fx.burst('spark', p.copy(c.pos).setY(c.pos.y + 0.35), { count: 2, speed: 2, color: drop.blue });
        if (!m.dye) return void ((phase = 'recover'), c.play('recover', 0.6, true));
        if (!c.over) return;
        phase = 'let go';
        if (m.dye === 'blue') {
          c.play('shock', 0.5, true);
          c.say('mordant.spark', 12, 'shock');
          discharge(c.game, at.copy(c.pos).setY(c.pos.y + 0.3), 1, c);
        } else {
          c.play(m.dye === 'red' ? 'spit' : 'slick', 0.45, true);
          c.say('mordant.' + (m.dye === 'red' ? 'spit' : 'slick'), 12, 'puff');
          mouthful(c, m.dye, c.mouth(at).clone(), aim);
        }
        return;
      }
      if (phase === 'let go') {
        if (!c.over) return;
        phase = 'recover';
        c.play('recover', 1.1, true);
        return;
      }
      c.play('recover');
      if (!c.over) return;
      // Empty. It would now like to be somewhere else for a bit.
      phase = 'look';
      m.cross = 0.35;
      c.busy = 0;
      rest = c.game.time + 2.6 + c.rand() * 1.4;
    },
    leave() {
      phase = 'look';
    },
  };
}

/** Rinsed. It has nothing to say for itself, and goes the long way round to the nearest vat. */
function bare(c: Creature, m: Coat): Behaviour {
  let to: V3 | null = null,
    again = 0;
  return {
    name: 'not itself',
    urgent: true,
    want: () => (m.dye ? 0 : 0.6),
    enter() {
      again = 0;
      c.busy = 1;
      c.society.note(`${c.name} has come out in the wash`);
    },
    run(dt) {
      c.needs.fear = Math.max(c.needs.fear, 0.4);
      if (c.game.time - m.bare < 2.6) return c.play('shame');
      if ((again -= dt) < 0) {
        again = 3;
        let best = 30;
        to = null;
        for (const z of vats(c.game)) {
          // In at the edge, as far as its middle.
          const d = z.box.distanceToPoint(c.pos);
          if (d >= best) continue;
          best = d;
          to = z.box.clampPoint(c.pos, new T.Vector3());
          to.lerp(p.copy(z.box.min).add(z.box.max).multiplyScalar(0.5), clamp(0.9 / Math.max(0.9, flat(to, p))));
        }
        to ??= c.nav?.refuge(c.pos, c.game.player.pos, c.body, c.rand, c.home) ?? null;
      }
      if (!to || c.go(to, 2.4, 0.4, 'walk') !== 'going') c.play('shame');
      // What it does about it when nobody can see is its own affair.
      if (c.game.time - m.bare > 25 && c.game.player.pos.distanceTo(c.pos) > 12 && !c.game.solids.sight(c.game.camera.position, p.copy(c.pos).setY(c.pos.y + 0.3))) dress(c, m, nearest(c) ?? DYES[(c.rand() * 3) | 0], false);
    },
  };
}
/** Kermes, by preference. Failing that, a Nib that wasn't looking. */
function graze(c: Creature, m: Coat): Behaviour {
  let meal: Known | null = null,
    chew = 0;
  const pick = () => foremost(c, 'eats', 16);
  return {
    name: 'grazing',
    want() {
      if (c.holding()) return 0.7;
      const k = pick();
      return k && m.dye ? k.score * c.needs.hunger * 1.3 : 0;
    },
    enter() {
      meal = pick();
      chew = 0;
    },
    run(dt) {
      const e = c.holding();
      if (e) {
        c.play('eat');
        if ((chew += dt) < 0.8) return;
        chew = 0;
        c.say('eat', 3, 'eating');
        // A Kermes goes off like a grape. That is the point of them.
        if ((e.hp ?? 0) > 0) return void c.strike(e, e.kind === 'kermes' ? 'beat' : 'bite', e.kind === 'kermes' ? 99 : 2, 0);
        if (c.devour(e)) c.feed(0.5, e.kind);
        else c.release(0);
        return;
      }
      meal = pick() ?? meal;
      if (!meal || meal.who.gone) return;
      c.target = meal.who;
      if (c.go(meal.ghost.pos, meal.who.kind === 'nib' ? 3.4 : 2, 0.55 + meal.who.radius) === 'going') return;
      if (flat(meal.who.pos, c.pos) > 0.9 + meal.who.radius) return;
      c.watch(meal.who.pos);
      c.play('eat', 0.4);
      if (c.over || c.actTime > 0.35) {
        if (meal.who.kind !== 'kermes') c.strike(meal.who, 'bite', 1, 0);
        if (!meal.who.gone) c.grab(meal.who);
      }
    },
    leave: () => c.release(1),
  };
}
function flee(c: Creature, m: Coat): Behaviour {
  let to: V3 | null = null,
    again = 0;
  const cause = () => {
    const d = dread(c),
      low = c.sore && !c.sore.who.gone && c.hp < c.hpMax * 0.4 && c.game.time - c.sore.when < 8 ? { from: c.sore.who.pos, level: 0.9 } : null;
    if (low) return low;
    // Undressed, everybody is somebody to get away from.
    if (!m.dye && c.game.time - m.bare > 2.6) for (const k of c.known) if (k.ghost.visible && k.d < 5 && (k.who.mass ?? 0) > 20 && k.who.kind !== 'mordant') return { from: k.ghost.pos, level: 0.7 };
    return d && d.level > 0.45 ? { from: d.of.ghost.pos, level: 0.5 + 0.45 * d.level } : null;
  };
  return {
    name: 'getting out of the way',
    urgent: true,
    want: () => cause()?.level ?? 0,
    enter() {
      to = null;
      again = 0;
      c.release(1);
    },
    run(dt) {
      const from = cause()?.from;
      if ((again -= dt) <= 0 && from) {
        again = 1.5;
        to = c.nav?.refuge(c.pos, from, c.body, c.rand, c.home) ?? null;
      }
      if (to) c.go(to, 5.2, 0.6, 'flee');
      else c.play('alert');
    },
  };
}

function dress(c: Creature, m: Coat, dye: Dye | null, wet = true) {
  if (m.dye === dye) return;
  const was = m.dye;
  m.dye = dye;
  m.cross = 0;
  m.rig.dye.copy(paint[dye ?? 'none']);
  m.rig.pride = dye ? 0.75 : 0.05;
  // Fire doesn't catch on what spits it, nor a shock what makes it. Undyed, it is a wet newt.
  c.traits = { flammable: dye === 'yellow' ? 4 : 0, conductive: dye === 'blue' };
  if (!dye) m.bare = c.game.time;
  if (!wet) return;
  c.game.sound.play('mordant.rinse', c.pos, { gain: 0.8 });
  c.game.fx.burst('splash', p.copy(c.pos).setY(c.pos.y + 0.3), { count: 14, color: dye ? drop[dye] : was ? drop[was] : 0xffffff });
  c.game.bus.emit('noise', { at: c.pos.clone(), radius: 6, source: c, kind: 'splash' });
}
/** The colour of the nearest vat. */
const nearest = (c: Creature): Dye | null => {
  let best: Dye | null = null,
    d = 45;
  for (const z of vats(c.game)) {
    const far = z.box.distanceToPoint(c.pos);
    if (far < d) (d = far), (best = z.dye);
  }
  return best;
};

const mordant: Nature = {
  species: 'mordant',
  body: { radius: 0.3, height: 0.34, step: 0.42, up: 1.1, across: 1.2, drop: 3, climb: false, wade: 0.5 },
  hp: 26,
  mass: 24,
  nourish: 1,
  traits: {},
  poise: 5,
  daze: 1.4,
  pace: { walk: 1.3, run: 4.2, accel: 16, turn: 5 },
  sight: { range: 13, cone: -0.2 },
  hearing: 0.8,
  appetite: 170,
  stamina: 260,
  voice: { hurt: 'mordant.hurt', death: 'mordant.death' },
  armour(c, hit) {
    if (hit.kind === 'burn') return coats.get(c)?.dye === 'red' ? 0 : 1;
    if (hit.kind === 'shock') return coats.get(c)?.dye === 'blue' ? 0 : 1.2;
    return 1;
  },
  mind(c) {
    const rig = c.rig as MordantRig,
      m: Coat = { rig, dye: null, dry: 9, cross: 0, bare: -99, own: 0 };
    coats.set(c, m);
    dress(c, m, nearest(c) ?? DYES[(c.rand() * 3) | 0], false);
    let dip = 0;
    c.feels = () => {
      const at = standsIn(c);
      m.dry = at ? 0 : m.dry + 0.2;
      if (at && at !== (m.dye ?? 'clean')) {
        // A step in it won't do. A moment will.
        if ((dip += 0.2) >= 0.4) dress(c, m, at === 'clean' ? null : at);
      } else dip = 0;
      // A bucket, a burst pipe, a jar of rain.
      if (c.game.time < m.own) c.matter.wet = 0;
      else if (m.dye && m.dry > 1 && c.matter.wet > 0.6) dress(c, m, null);
      else if (!at && c.matter.wet > 0.3 && m.dry > 1) c.matter.wet *= 0.8;
      if (c.doing !== 'minding its colour') m.cross = Math.max(0, m.cross - 0.03);
      // Weld is a poor thing to try and hold.
      if (m.dye === 'yellow' && c.carriedBy instanceof Creature && c.rand() < 0.35) c.carriedBy.release(4);
    };
    c.each = () => {
      if (c.act === 'idle' && standsIn(c)) c.play('dip');
    };
    return [
      panic(c),
      flee(c, m),
      bare(c, m),
      mind(c, m),
      graze(c, m),
      // Somewhere a Kermes has gone off. Whoever threw it knows where they will all be going.
      investigate(c, { speed: 3.4, interest: (kind) => (kind === 'smell' ? 1.2 : 0), fit: (at) => flat(at, c.pos) > 3 }),
      sleep(c, { speed: 1.3 }),
      wander(c, { speed: 1.2, far: 9, pause: [2, 8] }),
    ];
  },
};
const coats = new WeakMap<Creature, Coat>();
/** What colour somebody's Mordant is in just now. For checks. */
export const wearing = (c: Creature) => coats.get(c)?.dye ?? null;
export default mordant;
