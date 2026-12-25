/**
 * Filament: a bit of lightning that was on its way down when it met a needle, and has been wound round it ever since, looking for the rest of the
 * way. It goes from metal to metal, and what it touches gets all of it. A pin standing in the ground is what it has wanted all along. While it is
 * making up its mind it can be told where to go, with a stick.
 */
import * as T from 'three';
import type { Loom } from '../game/game';
import type { Entity, V3 } from '../game/types';
import { discharge } from '../sim/elements';
import { dread, foremost, panic, type Behaviour } from './brain';
import { Creature, type Nature } from './creature';
import type { Spark } from './rigs/filament';
import { clamp } from './society';

/** How far it can jump; how long it takes to make up its mind; how long before the jump it stops following; and how long it is empty after. */
const JUMP = 3.1,
  TELL = 0.85,
  SURE = 0.45,
  EMPTY = 5;
const p = new T.Vector3(),
  d = new T.Vector3();

interface Wish {
  at: V3;
  of: Entity | null;
  worth: number;
  earth: boolean;
}
interface Mind {
  rig: Spark;
  wish: Wish | null;
  /** Until when it has nothing left to jump with. */
  empty: number;
  /** Where it has been, and when. */
  been: Map<Entity | V3, number>;
  /** Somebody has hit it at the right moment, and this is where it is going. */
  sent: { way: V3; by: Entity; left: number } | null;
}
const minds = new WeakMap<Creature, Mind>();
/** A pin that has been put in something: the way down. */
const stands = (e: Entity) => e.tags.has('pin') && e.tags.has('anchor');
/** The part of a thing that it goes for. */
const middle = (e: Entity, out: V3) => (e.focus && e.tags.has('pin') ? e.focus(out) : out.copy(e.pos).setY(e.pos.y + e.height * 0.6));

function look(c: Creature, m: Mind): Wish | null {
  const { things, solids, time } = c.game;
  let best: Wish | null = null;
  const from = p.copy(c.pos).setY(c.pos.y + 0.25).clone();
  const offer = (at: V3, of: Entity | null, worth: number, earth = false) => {
    if (best && best.worth >= worth) return;
    if (c.home && !c.home.containsPoint(at)) return;
    d.copy(at).lerp(from, Math.min(1, 0.4 / Math.max(0.4, at.distanceTo(from))));
    if (!solids.sight(from, d)) return;
    best = { at: at.clone(), of, worth, earth };
  };
  const tired = (k: Entity | V3, long: number) => time - (m.been.get(k) ?? -99) < long;
  for (const e of things.near(from, 15)) {
    if (e === c || e.gone || !e.matter || (e instanceof Creature && e.species === 'filament')) continue;
    const far = e.pos.distanceTo(from);
    if (stands(e)) offer(middle(e, p), e, 12 - far * 0.3, true);
    else if (e.traits?.conductive && !e.tags.has('pin') && !('liquid' in e) && !tired(e, 25)) offer(middle(e, p), e, 5 - far * 0.3);
  }
  // Somebody with metal on them.
  const who = foremost(c, 'curious', 11);
  if (who && who.ghost.visible && !tired(who.who, 7)) offer(middle(who.who, p), who.who, 2 + 4 * who.force - who.d * 0.3);
  for (const at of [...c.perches, ...c.haunts, ...(c.den ? [c.den] : [])]) {
    const far = at.distanceTo(from);
    if (far < 26 && !tired(at, 14)) offer(at, null, 3.4 - far * 0.1);
  }
  return best;
}

/** From rod to rod in fits and starts, like something that keeps remembering. */
function drift(c: Creature, m: Mind): Behaviour {
  let think = 0,
    dart = 0,
    idle = c.pos.clone();
  return {
    name: 'looking for the way down',
    want: () => 0.25,
    run(dt) {
      const { rig } = m;
      if ((think -= dt) < 0) {
        think = 0.5;
        m.wish = c.game.time > m.empty ? look(c, m) : null;
      }
      const { wish } = m;
      rig.aim = wish?.at ?? null;
      rig.tight = 0;
      rig.charge = c.game.time > m.empty ? 1 : 0.15;
      if (c.rand() < dt * 0.9 && rig.charge === 1) c.say('filament.tick');
      if (c.rand() < dt * 0.05) c.say('filament.idle');
      dart -= dt;
      if (wish) {
        if (wish.of) middle(wish.of, wish.at);
        c.doing = wish.earth ? 'going to earth' : wish.of ? 'going for something metal' : 'looking for the way down';
        // Not so near that it is there already.
        const far = c.pos.distanceTo(wish.at);
        if (far > JUMP * 0.8) {
          if (dart < -0.5) dart = 0.5;
          c.go(p.copy(wish.at).setY(wish.at.y + 0.1), dart > 0 ? c.nature.pace.run : 0.7, JUMP * 0.75, 'fly');
        }
        return;
      }
      c.doing = c.game.time > m.empty ? 'looking for the way down' : 'spent';
      if (dart < -0.9 || !idle) {
        dart = 0.6;
        const home = c.den ?? c.trailhead;
        idle.set(home.x + (c.rand() - 0.5) * 6, home.y + 0.4 + c.rand() * 2, home.z + (c.rand() - 0.5) * 6);
      }
      c.go(idle, dart > 0 ? c.nature.pace.walk : 0.3, 0.3, 'fly');
    },
  };
}

/** It pulls in, everything points one way, and it goes. */
function jump(c: Creature, m: Mind): Behaviour {
  let step = 0,
    t = 0,
    sound = false;
  const to = new T.Vector3();
  return {
    name: 'jumping',
    urgent: true,
    want: () => (step ? 0.95 : m.wish && c.game.time > m.empty && c.pos.distanceTo(m.wish.at) < JUMP ? 0.8 : 0),
    enter() {
      step = 1;
      t = 0;
      sound = false;
      c.busy = TELL + 0.4;
      c.halt();
      to.copy(m.wish!.at);
    },
    run(dt) {
      const { rig, wish } = m;
      if (!wish) return void (step = 0);
      t += dt;
      if (step === 1) {
        c.halt();
        c.vel.multiplyScalar(Math.exp(-dt * 12));
        if (!sound) ((sound = true), c.say('filament.tell', wish.of ? 6 : 0));
        c.play('windup', TELL);
        if (wish.of && t < TELL - SURE) to.copy(middle(wish.of, p));
        // Whoever walks off in the meantime has walked off.
        if (to.distanceTo(c.pos) > JUMP * 1.7) return void ((step = 0), (m.empty = c.game.time + 0.8));
        rig.aim = to;
        rig.tight = Math.min(1, t / (TELL * 0.6));
        c.menace = wish.of && !wish.earth ? 1 : 0;
        if (t < TELL) return;
        step = 2;
        t = 0;
        c.play('strike', 0.3, true);
      }
      // There. It is lightning: the way it went is only seen afterwards.
      const { game } = c;
      c.menace = 0;
      d.subVectors(to, p.copy(c.pos).setY(c.pos.y + 0.22));
      const far = d.length(),
        wall = game.solids.ray(p, d.divideScalar(Math.max(far, 1e-3)), far),
        reach = wall ? Math.max(0, wall.distance - 0.2) : far;
      for (let k = 0.15; k < 1; k += 0.14) game.fx.burst('spark', idleAt.copy(p).addScaledVector(d, reach * k), { count: 2, speed: 1, color: 0xdfeaff });
      c.pos.copy(p.addScaledVector(d, Math.max(0, reach - 0.25))).y -= 0.22;
      c.vel.copy(d).multiplyScalar(-1.5);
      c.say('filament.strike', 14, 'spark');
      discharge(game, to, 1, c);
      m.been.set(wish.of ?? wish.at, game.time);
      if (!wish.of) for (const at of [...c.perches, ...c.haunts, ...(c.den ? [c.den] : [])]) if (at.distanceTo(to) < 0.1) m.been.set(at, game.time);
      m.empty = game.time + EMPTY;
      m.wish = null;
      rig.tight = 0;
      rig.aim = null;
      step = 0;
      if (wish.earth && wish.of && !wish.of.gone) {
        // Home.
        if (wish.of.matter) wish.of.matter.charge = 1;
        game.fx.burst('ring', to, { size: 1.6, color: 0xdfeaff });
        c.doing = 'gone to earth';
        c.hit({ kind: 'beat', damage: 99, from: null, at: to, dir: c.up.clone(), knock: 0 }, game);
      }
    },
    leave() {
      step = 0;
      m.rig.tight = 0;
      c.menace = 0;
    },
  };
}
const idleAt = new T.Vector3();

/** Sent. Whatever it meets on the way gets what somebody else was going to. */
function sent(c: Creature, m: Mind): Behaviour {
  return {
    name: 'going where it was sent',
    urgent: true,
    want: () => (m.sent ? 0.99 : 0),
    enter() {
      c.busy = 0.8;
      m.rig.aim = null;
      m.rig.tight = 0;
      c.play('fly');
    },
    run(dt) {
      const { game } = c,
        s = m.sent;
      // Got there; it is a moment before it thinks of something else.
      if (!s) return;
      s.left -= dt;
      // Behind a tail of itself, and straight.
      c.launch(s.way.x * 19, s.way.y * 19, s.way.z * 19, 0.1);
      game.fx.burst('spark', p.copy(c.pos).setY(c.pos.y + 0.22), { count: 3, speed: 1.2, color: 0xdfeaff });
      let met = s.left <= 0 || !!game.solids.ray(p, s.way, 0.4 + 19 * dt);
      for (const e of c.society.bodies) met ||= e !== c && e !== s.by && !e.gone && e.hp !== 0 && Math.hypot(e.pos.x - c.pos.x, e.pos.z - c.pos.z) < e.radius + 0.55 && c.pos.y + 0.6 > e.pos.y && c.pos.y - 0.3 < e.pos.y + e.height;
      if (!met) return;
      const far = p.distanceTo(middle(s.by, idleAt)) > 1.8;
      m.sent = null;
      m.empty = game.time + EMPTY * 1.6;
      c.busy = 0;
      c.launch(-s.way.x * 2, 1, -s.way.z * 2, 0.1);
      c.say('filament.strike', 16, 'spark');
      game.fx.burst('ring', p, { size: 1.3, color: 0xdfeaff });
      if (far) discharge(game, p.clone(), 1, s.by);
    },
  };
}

/** Kites like them. They fizz. */
function off(c: Creature): Behaviour {
  return {
    name: 'not being eaten',
    want() {
      const f = dread(c);
      return f && f.level > 0.35 ? 0.6 : 0;
    },
    run() {
      const f = dread(c);
      if (!f) return;
      p.copy(c.pos).multiplyScalar(2).sub(f.of.ghost.pos).setY(c.pos.y - 1);
      c.go(p, c.nature.pace.run * 1.2, 0.3, 'fly');
    },
  };
}

const filament: Nature = {
  species: 'filament',
  body: { radius: 0.2, height: 0.44, step: 0.1, up: 0, across: 0, drop: 0, climb: false, wade: 0 },
  hp: 1,
  mass: 0.4,
  nourish: 0,
  traits: { flammable: 0 },
  poise: 99,
  daze: 0.3,
  pace: { walk: 2.2, run: 4.4, accel: 26, turn: 12 },
  sight: { range: 15, cone: -1 },
  hearing: 0.2,
  flies: true,
  frail: true,
  stamina: 1 / 4000,
  appetite: 0,
  voice: { hurt: 'filament.hurt', death: 'filament.death' },
  armour(c, hit) {
    const m = minds.get(c);
    // It can't be burnt, or struck by itself. Another one's lightning is as good as its own, and it wants to be rid of it.
    if (hit.kind === 'shock' && hit.from !== c && m) m.empty = Math.min(m.empty, c.game.time + 0.3 + 0.5 * c.rand());
    if (hit.kind === 'shock' || hit.kind === 'burn') return 0;
    if (hit.kind === 'strike' && hit.from && m && c.act === 'windup') {
      // It was going anyway. It is not particular.
      const way = hit.dir.clone().setY(clamp(hit.dir.y, -0.05, 0.25)).normalize();
      // Near enough is good enough: at whoever stands most nearly that way.
      let best = 0.82;
      for (const e of c.society.bodies) {
        if (e === c || e === hit.from || e.gone || !e.hit || (e.hp ?? 1) <= 0) continue;
        middle(e, p).sub(c.pos).y -= 0.22;
        const far = p.length(),
          near = (p.x * way.x + p.z * way.z) / Math.max(0.1, Math.hypot(p.x, p.z));
        if (far > 13 || near < best) continue;
        best = near;
        d.copy(p).normalize();
      }
      if (best > 0.82) way.copy(d);
      m.sent = { way, by: hit.from, left: 0.75 };
      m.wish = null;
      c.game.shake(0.3, c.pos);
      c.game.sound.play('filament.strike', c.pos, { pitch: 1.35, gain: 0.7 });
      return 1e-4;
    }
    // Whatever it is struck with has another end, and somebody is holding that.
    if (hit.kind === 'strike' && hit.from && hit.from.matter && hit.from.pos.distanceTo(c.pos) < 3) {
      const at = middle(hit.from, new T.Vector3());
      c.say('filament.strike', 14, 'spark');
      discharge(c.game, at, 1, c);
    }
    return 1;
  },
  mind(c) {
    const m: Mind = { rig: c.rig as Spark, wish: null, empty: c.game.time + 1 + 2 * c.rand(), been: new Map(), sent: null },
      { light } = c.game as Loom,
      lamp = light.lamp(c.pos.clone(), 0xcfdcff, 5.5, 0.9);
    lamp.live = true;
    minds.set(c, m);
    c.each = () => {
      lamp.at.copy(c.pos).y += 0.3;
      lamp.power = 0.25 + 0.75 * m.rig.charge + 0.5 * m.rig.tight;
    };
    c.ended = () => {
      const i = light.lamps.indexOf(lamp);
      if (i >= 0) light.lamps.splice(i, 1);
    };
    return [panic(c), sent(c, m), jump(c, m), off(c), drift(c, m)];
  },
};
export default filament;
