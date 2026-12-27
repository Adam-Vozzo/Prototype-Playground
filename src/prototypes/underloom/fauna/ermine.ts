/**
 * Ermine: swims in loose lint and cannot see. What it knows of you is your feet: a running step carries twenty metres, a
 * careful one four, and a person standing still is furniture. So is anybody on boards. It comes to where you stopped, puts
 * its nose out, asks, and goes away again. Take the lint from under it and it is two metres of white embarrassment.
 *
 * Well fed, it may mistake somebody standing still for wool, and card them. It does a tidy job.
 */
import * as T from 'three';
import type { Entity, V3 } from '../game/types';
import { clean } from '../sim/elements';
import { drawn, dread, foremost, investigate, panic, sleep, wander, type Behaviour, type Known } from './brain';
import type { Creature, Nature } from './creature';
import { opine, regard } from './relations';
import type { ErmineRig } from './rigs/ermine';
import { Ruck } from './ruck';
import { clamp, flat, forward, yawTo } from './society';

const WARN = 0.62;
const SWIM = 7.4;
/** On a floor. It hopes nobody is looking. */
const ROW = 1.25;

interface Mood {
  rig: ErmineRig;
  /** In loose lint, right now. */
  home: boolean;
  /** Wants to be out on top. */
  out: boolean;
  /** Where the lint is that it last was in. */
  left: V3 | null;
}
const DOWN = new T.Vector3(0, -1, 0);
const p = new T.Vector3(),
  way = new T.Vector3();

/** How much of a stir somebody makes in the lint, metres it carries. */
function stir(e: Entity) {
  const v = Math.hypot(e.vel.x, e.vel.z);
  if (v < 0.5) return 0;
  return (2.5 + clamp(v * v * 0.55, 0, 19)) * clamp(0.75 + (e.mass ?? 30) / 120, 0.75, 1.5);
}
/** Is there lint at this place that hangs together with where it is? Close enough: any lint will do. */
const loose = (c: Creature, at: V3) => !!c.around.lint(at);
/** Warm places are neutral ground. So are sleepers' beds: nobody hunts at the vent. */
const truce = (c: Creature, at: V3) => c.around.warm.some((s) => !s.who && s.at.distanceTo(at) < s.radius);

/** Down, along, up. The whole of its art. */
function hunt(c: Creature, m: Mood): Behaviour {
  let phase: 'follow' | 'peep' | 'windup' | 'burst' | 'recover' = 'follow',
    prey: Known | null = null,
    met = false,
    asked = 0,
    sulk = 0,
    round = 0;
  const aim = new T.Vector3(),
    jaws = new T.Vector3(),
    spot = new T.Vector3(),
    side = c.rand() < 0.5 ? -1 : 1;
  const pick = () => foremost(c, 'eats', 24, (k) => loose(c, k.ghost.pos) && !truce(c, k.ghost.pos));
  const caught = (): Entity | null => {
    for (const e of c.society.bodies) {
      if (e === c || e.gone || e.carriedBy || (e as { tucked?: boolean }).tucked || (e.hp ?? 1) <= 0) continue;
      const y = clamp(jaws.y, e.pos.y, e.pos.y + e.height);
      if (Math.hypot(e.pos.x - jaws.x, e.pos.z - jaws.z) < 0.62 + Math.min(0.6, e.radius) && Math.abs(y - jaws.y) < 0.75) return e;
    }
    return null;
  };
  const strike = () => {
    phase = 'windup';
    met = false;
    c.halt();
    c.busy = WARN + 1.6;
    c.play('windup', WARN, true);
    c.say('ermine.tell', 8, 'lint');
  };
  const give = (rest: number) => {
    sulk = c.game.time + rest;
    phase = 'follow';
    c.busy = 0;
    m.out = false;
  };
  return {
    name: 'hunting',
    want() {
      if (phase !== 'follow') return 0.93;
      if (!m.home || c.holding() || c.game.time < sulk || c.game.time < c.wary) return 0;
      const k = pick();
      if (!k) return 0;
      const s = k.score * (0.35 + 0.65 * c.needs.hunger) * (c.needs.hunger < 0.2 ? 0 : 1);
      return s > 0.03 ? 0.36 + 0.5 * Math.min(1, s * 1.8) : 0;
    },
    enter() {
      phase = 'follow';
      asked = 0;
      prey = pick();
      round = c.rand() * 6.3;
      if (prey) c.society.note(`${c.name} felt ${prey.who.name ?? prey.who.kind} walking about`);
    },
    run(dt) {
      // Sulking, until it has thought of something else.
      if (phase === 'follow' && (c.game.time < sulk || c.holding())) return c.play('idle');
      if (phase === 'follow') prey = pick() ?? prey;
      if (!prey) return give(3);
      const { ghost, who } = prey;
      c.target = who;
      if (phase === 'windup') {
        c.menace = 1;
        if (c.actTime < WARN - 0.22 && ghost.visible) aim.copy(ghost.pos).addScaledVector(ghost.vel, 0.55);
        // Slides along under it all the while. Where it comes up is settled a fifth of a second before.
        const d = flat(aim, c.pos);
        if (d > 1.1) c.chase(aim, SWIM * 1.1, 'windup');
        else c.halt();
        c.watch(aim, 1.4);
        c.play('windup', WARN);
        if (!c.over) return;
        phase = 'burst';
        m.out = true;
        forward(yawTo(c.pos, aim), way);
        // So that its jaws come down there, not its feet.
        const far = clamp(d - 0.7, 0.3, 3.3) * 2.9;
        c.launch(way.x * far, 5.6, way.z * far, 0.5);
        c.play('burst', 0.52, true);
        c.say('ermine.burst', 14, 'lint');
        c.game.fx.burst('lint', p.copy(c.pos).addScaledVector(way, 0.5), { count: 26, speed: 6 });
        c.game.shake(0.25, c.pos);
        return;
      }
      if (phase === 'burst') {
        c.menace = 1;
        c.play('burst');
        c.mouth(jaws);
        const e = met || c.actTime < 0.06 ? null : caught();
        if (e) {
          met = true;
          // Small things go down with it. Larger ones go up.
          const held = !('seize' in e) && c.grab(e);
          c.strike(e, 'bite', 1, held ? 0 : 6, held ? 0.2 : 1.4);
          if (held) {
            c.busy = 0;
            phase = 'follow';
            return;
          }
        }
        if (!c.over || !c.grounded) return;
        phase = 'recover';
        c.busy = 1;
        c.play('recover', met ? 0.7 : 1.15, true);
        return;
      }
      if (phase === 'recover') {
        c.play('recover');
        if (!c.over) return;
        c.game.fx.burst('lint', c.pos, { count: 8, speed: 2 });
        return give(met ? 3.2 : 0.8);
      }
      const d = flat(ghost.pos, c.pos);
      c.look = ghost.pos;
      if (phase === 'peep') {
        // "Hello?" Anything that moves now is dinner; anything that does not is not there.
        c.play('peep');
        c.menace = 0.45;
        if (ghost.visible && d < 3.6 && stir(who) > 1.5) return strike();
        if ((asked += dt) < 2.7 + 1.2 * c.needs.hunger) return;
        ghost.certainty = 0.12;
        c.society.note(`${c.name} asked after ${who.name ?? who.kind} and got no answer`);
        return give(3 + 7 * (1 - c.needs.hunger) + 3 * c.rand());
      }
      c.menace = 0.55 + 0.35 * clamp(1 - d / 8);
      const moves = ghost.visible && stir(who) > 1;
      if (moves && d < 2.6 && c.society.mayAttack(c, who)) return strike();
      if (!moves && d < 2.1) {
        // It was here. It is somewhere here.
        phase = 'peep';
        asked = 0;
        c.halt();
        c.busy = 4;
        c.watch(ghost.pos, 2);
        c.say('ermine.alert', 6, 'lint');
        return;
      }
      if (!moves && d < 5) {
        // The last few metres, slowly, and not straight.
        round += dt * 0.9 * side;
        spot.set(ghost.pos.x + Math.sin(round) * d * 0.45, ghost.pos.y, ghost.pos.z + Math.cos(round) * d * 0.45);
        c.doing = 'feeling about';
        if (c.go(loose(c, spot) ? spot : ghost.pos, 2.2, 0.6, 'walk') !== 'going') round += 0.8;
        return;
      }
      c.doing = 'following somebody’s feet';
      if (c.go(ghost.pos, SWIM * (0.85 + 0.2 * c.self.temper.bold), 1, 'run') === 'lost') give(6);
    },
    leave() {
      phase = 'follow';
      m.out = false;
    },
  };
}

/** Down with it, somewhere quiet, and eaten there. All anybody sees is the lint heaving. */
function under(c: Creature, m: Mood): Behaviour {
  let to: V3 | null = null,
    chew = 0;
  return {
    name: 'taking something under',
    want: () => (c.holding() ? 0.92 : 0),
    enter() {
      to = c.den && flat(c.den, c.pos) < 25 ? c.den : c.stroll(c.pos, 6);
      chew = 0.8;
      c.busy = 1.5;
    },
    run(dt) {
      const e = c.holding();
      if (!e) return;
      c.target = e;
      c.menace = 0.5;
      if (to && m.home && c.go(to, 4.2, 1, 'carry') === 'going' && c.stuck < 2) return;
      to = null;
      c.play('eat');
      if ((chew -= dt) > 0) return;
      chew = 1.1;
      c.say('eat', 4, 'eating');
      if (m.home) c.game.fx.burst('lint', c.pos, { count: 4, speed: 2 });
      if ((e.hp ?? 0) > 0) return void c.strike(e, 'bite', 3, 0);
      if (c.devour(e)) c.feed(0.55, e.kind);
      else c.release(0);
    },
    leave: () => c.release(1),
  };
}

/** No lint. Everybody can see all of it, and it knows. */
function ashore(c: Creature, m: Mood): Behaviour {
  let to: V3 | null = null,
    pause = 0,
    again = 0;
  const nearest = () => {
    // Round about it first; then wherever the maps say.
    for (let r = 1.2; r < 14; r += 1.3)
      for (let k = 0; k < 10; k++) {
        const a = k * 0.628 + r;
        p.set(c.pos.x + Math.sin(a) * r, c.pos.y + 0.6, c.pos.z + Math.cos(a) * r);
        const floor = c.game.solids.ray(p, DOWN, 4)?.point;
        // In it, not on the edge of it.
        if (floor && loose(c, floor) && loose(c, floor.clone().addScaledVector(way.set(Math.sin(a), 0, Math.cos(a)), 0.8))) return floor.clone();
      }
    let best: V3 | null = null,
      d = Infinity;
    for (const z of c.game.solids.zones) {
      if (z.kind !== 'trigger' || z.id !== 'lint' || z.on === false) continue;
      p.set(clamp(c.pos.x, z.box.min.x + 0.7, z.box.max.x - 0.7), z.box.max.y, clamp(c.pos.z, z.box.min.z + 0.7, z.box.max.z - 0.7));
      if (p.distanceTo(c.pos) < d) (d = p.distanceTo(c.pos)), (best = p.clone());
    }
    return best;
  };
  return {
    name: 'out of its depth',
    urgent: true,
    want: () => (c.holding() ? 0 : !m.home || (to && c.doing === 'out of its depth' && flat(to, c.pos) > 0.5) ? 0.86 : 0),
    enter() {
      to = nearest() ?? m.left;
      pause = 0.9;
      c.say('ermine.alert', 5, 'whine');
      c.society.note(`${c.name} is on a floor, and would like it not mentioned`);
    },
    run(dt) {
      if ((again -= dt) < 0) (again = 4), (to = (m.home && to) || (nearest() ?? m.left));
      // Two strokes and a rest to be ashamed in.
      if ((pause -= dt) > 0 || !to) return c.play('shame');
      if (c.go(to, ROW, 0.3, 'walk') !== 'going') (pause = 1), (to = null);
      if (c.rand() < dt * 0.35) pause = 0.7;
    },
  };
}

/** Fire is the one thing it can feel coming. */
function flee(c: Creature): Behaviour {
  let to: V3 | null = null,
    again = 0;
  const cause = () => {
    const f = c.society.fire(c.pos, 5.5),
      d = dread(c),
      { sore } = c;
    if (sore && !sore.who.gone && c.hp < c.hpMax * 0.35 && c.game.time - sore.when < 9) return { from: sore.who.pos, level: 0.9 };
    if (f) return { from: f.pos, level: 0.88 };
    return d && d.level > 0.5 ? { from: d.of.ghost.pos, level: 0.45 + 0.45 * d.level } : null;
  };
  return {
    name: 'diving',
    urgent: true,
    want: () => cause()?.level ?? 0,
    enter() {
      to = null;
      again = 0;
      c.busy = 1.4;
      c.release(1);
    },
    run(dt) {
      const from = cause()?.from;
      if ((again -= dt) <= 0 && from) {
        again = 1.4;
        let far = -1;
        for (let k = 0; k < 7; k++) {
          const q = c.stroll(c.pos, 11);
          if (q && loose(c, q) && flat(q, from) > far) (far = flat(q, from)), (to = q);
        }
        to ??= c.nav?.refuge(c.pos, from, c.body, c.rand, c.home) ?? null;
      }
      c.needs.fear = Math.max(c.needs.fear, 0.8);
      if (to) c.go(to, SWIM, 1, 'flee');
      else c.play('alert');
    },
  };
}

/** Full, idle, and here is something soft that keeps still. It has a card in each hand, and was brought up to use them. */
function card(c: Creature, m: Mood): Behaviour {
  let who: Entity | null = null,
    done = 0,
    until = 0;
  const wool = () => {
    if (!m.home || c.needs.hunger > 0.42 || c.game.time < until) return null;
    for (const e of c.society.bodies) {
      if (e === c || e.gone || e.carriedBy || (e.hp ?? 0) <= 0 || !loose(c, e.pos) || flat(e.pos, c.pos) > 9) continue;
      if (Math.hypot(e.vel.x, e.vel.z) > 0.3 || (e.mass ?? 0) < 20 || (e.mass ?? 0) > 120 || regard(c, e).bond !== 'eats') continue;
      return e;
    }
    return null;
  };
  return {
    name: 'finding some wool',
    want: () => (who && done > 0 ? 0.5 : (who = wool()) ? 0.33 : 0),
    enter() {
      done = 0;
    },
    run(dt) {
      if (!who || who.gone) return void (who = null);
      const d = flat(who.pos, c.pos);
      if (Math.hypot(who.vel.x, who.vel.z) > 0.9) {
        // Wool does not do that.
        until = c.game.time + 30;
        who = null;
        return;
      }
      if (!done && d > 1.5) return void (c.go(who.pos, 1.8, 1.3, 'walk') === 'lost' && ((until = c.game.time + 20), (who = null)));
      c.halt();
      c.watch(who.pos, 1);
      c.look = who.pos;
      c.play('card');
      c.doing = 'carding somebody';
      const was = done;
      done += dt;
      if ((was / 1.02) | 0 ? ((done / 1.02) | 0) !== ((was / 1.02) | 0) : false) c.game.fx.burst('lint', p.copy(who.pos).setY(who.pos.y + who.height * 0.6), { count: 3, speed: 1 });
      if (done < 5) return;
      // Burrs, damp, dye and scorch: all out. It is a professional.
      if (who.matter) Object.assign(who.matter, clean());
      opine(c, who, 0.25);
      c.society.note(`${c.name} carded ${who.name ?? who.kind}, very nicely`);
      until = c.game.time + 60;
      who = null;
    },
    leave() {
      who = null;
      done = 0;
    },
  };
}

const ermine: Nature = {
  species: 'ermine',
  body: { radius: 0.4, height: 0.5, step: 0.45, up: 0.9, across: 1.6, drop: 3, climb: false, wade: 0.6 },
  hp: 70,
  mass: 62,
  nourish: 2,
  traits: { flammable: 9 },
  poise: 9,
  daze: 1.7,
  pace: { walk: 2.4, run: SWIM, accel: 22, turn: 4.2 },
  // It smells what it bumps into.
  sight: { range: 0.9, cone: -1 },
  hearing: 1.25,
  appetite: 150,
  stamina: 240,
  voice: { hurt: 'ermine.hurt', death: 'ermine.death' },
  armour(c, hit) {
    const { sunk } = c.rig as ErmineRig;
    if (hit.kind === 'burn' || hit.kind === 'shock' || hit.kind === 'beat' || hit.kind === 'plunge') return 1;
    // Half a metre of lint is a good coat. Out on a floor it has only the one it came in.
    return c.act === 'windup' || c.act === 'peep' ? 1.2 : sunk > 0.6 ? 0.25 : 1.3;
  },
  mind(c) {
    const rig = c.rig as ErmineRig,
      m: Mood = { rig, home: true, out: false, left: null },
      { height } = rig.size;
    let wake = 0;
    rig.plough(new Ruck(c.game.scene, rig.skin));
    c.focus = (v) => v.copy(c.pos).setY(c.pos.y + (rig.sunk > 0.5 && c.act !== 'peep' ? 0.12 : 0.45));
    c.keeps = (at) => !m.home || loose(c, at);
    c.each = (dt) => {
      const lint = c.grounded ? c.around.lint(c.pos) : m.home ? c.around.lint(p.copy(c.pos).setY(c.pos.y - 0.5)) : null;
      if (c.grounded) {
        m.home = !!lint;
        if (lint) (m.left ??= new T.Vector3()).copy(c.pos);
      }
      rig.lint = m.home;
      rig.under = m.home && !m.out && !/recover|stagger|struggle|burst/.test(c.act) ? 1 : 0;
      const deep = rig.sunk > 0.6;
      c.height = deep && c.act !== 'peep' && c.act !== 'card' ? height * 0.6 : height + (c.act === 'peep' || c.act === 'card' ? 0.35 : 0);
      const v = c.vel.length();
      // A bump in the lint among other bumps, until it goes somewhere.
      c.passing = deep && v < 0.4 && (c.asleep || c.act === 'idle');
      c.visibility = c.passing ? 0.05 : deep ? 0.12 + 0.4 * clamp(v / 6) : 1;
      if (!m.home) c.turnRate = 0.5;
      c.hum('ermine.swim', deep ? clamp(v / SWIM) : 0);
      if (deep && v > 3 && (wake -= dt) < 0) {
        wake = 0.16;
        c.game.fx.burst('lint', p.copy(c.pos).addScaledVector(forward(c.yaw, way), 0.7), { count: 2, speed: 1.6 });
      }

    };
    // Its one sense that matters: what the lint tells it.
    c.feels = () => {
      if (!m.home) return;
      for (const e of c.society.bodies) {
        if (e === c || e.gone || e.carriedBy || !e.vel) continue;
        const reach = stir(e) * (c.asleep ? 0.45 : 0.8 + 0.7 * c.needs.hunger) * (c.game.tuning.life?.senses ?? 1),
          d = flat(e.pos, c.pos);
        if (!(e as { grounded?: boolean }).grounded) continue;
        if (!reach || d > reach || regard(c, e).bond === 'ignores' || !loose(c, e.pos)) {
          // No more steps: then it is where the last one was.
          c.senses.ghosts.get(e.id)?.vel.set(0, 0, 0);
          continue;
        }
        c.senses.felt(e);
        if (c.asleep && d < reach * 0.5) c.asleep = false;
      }
    };
    c.slain = () => {
      rig.under = 0;
    };
    return [
      panic(c),
      flee(c),
      ashore(c, m),
      under(c, m),
      hunt(c, m),
      card(c, m),
      // Things that land in lint make rings in it. A thrown pin is as good as a foot.
      investigate(c, { speed: 4.5, fit: (at) => loose(c, at), interest: (kind) => (m.home && /step|land|thud|clink|smash|jump|squeal|bell/.test(kind) ? 0.3 + 0.7 * c.needs.hunger : 0), act: 'peep' }),
      drawn(c, { to: 'warmth', pull: 0.3, reach: 20, speed: 2, near: 1.8, act: 'idle', fit: (s) => !s.who || !!(s.who as Partial<Creature>).nature }),
      sleep(c, { speed: 2.4 }),
      wander(c, { speed: 2.6, far: 12, pause: [1.5, 7] }),
    ];
  },
};
export default ermine;
