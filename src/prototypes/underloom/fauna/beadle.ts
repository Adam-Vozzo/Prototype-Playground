/**
 * Beadle: keeps the quiet. It has nothing against anyone until they make a noise near it, and then it has something
 * against exactly that one, for a while. Armoured in front; the bell cracks if you come down on it often enough.
 */
import type { Entity, Events, Hit, Player, Rig, V3 } from '../game/types';
import { foremost, investigate, panic, shelter, sleep, wander, type Behaviour, type Known } from './brain';
import { Creature, type Nature } from './creature';
import { opine, opinion } from './relations';
import { clamp, flat, forward } from './society';

/** Sounds that are nobody's fault, or are its own trade. */
const LAWFUL = /^(ring|bell|fire|steam|tread|groan|slam)$/;
const CRACKS = 3;

interface Temper {
  cracks: number;
  /** When it last rang for help. */
  rang: number;
  /** Who has been let off, and until when small things don't count against them. */
  spared: Map<number, number>;
  /** Until when it is writing up the last one, and lets most things go by. */
  writing: number;
  /** Drops on its head in quick succession, and when the last was. */
  drops: number;
  dropped: number;
}

/** Slam: up slowly, down fast, and stuck in the floor long enough to be sorry. Sweep: for those who come too close. */
function confront(c: Creature, t: Temper): Behaviour {
  let foe: Known | null = null,
    phase: 'close' | 'brace' | 'raise' | 'slam' | 'draw' | 'sweep' | 'stuck' | 'ring' = 'close',
    done = false,
    square = 0,
    patience = 0,
    began = 0;
  const aim = c.pos.clone(),
    f = c.pos.clone(),
    over = c.pos.clone();
  const tip = c.rig.node.getObjectByName('tip');
  const pick = () => foremost(c, 'rivals', 30);
  const go = (p: typeof phase, act: string, dur: number, busy = dur) => {
    phase = p;
    done = false;
    c.busy = busy;
    c.play(act, dur, true);
  };
  const blow = () => {
    const { game } = c;
    if (tip) tip.getWorldPosition(aim).setY(c.pos.y);
    else aim.copy(c.pos).addScaledVector(forward(c.yaw, f), 1.7);
    c.say('beadle-slam', 17, 'slam');
    game.shake(0.55, aim);
    game.fx.burst('ring', aim, { size: 3.6 });
    game.fx.burst('dust', aim, { count: 16, speed: 3 });
    game.fx.decal('scuff', aim, c.up, 1.4);
    for (const e of game.things.near(aim, 3.6)) {
      if (e === c || !e.hit || e.carriedBy || e.kind === c.kind || Math.abs(e.pos.y - aim.y) > 1.6) continue;
      const d = flat(e.pos, aim) - e.radius;
      if (d < 0.75) c.strike(e, 'slam', e instanceof Creature ? 1.2 : 2, 10, 0.5);
      // The ring runs along the floor, so being off the floor is the answer to it.
      else if ((e as Player | Creature).grounded) c.strike(e, 'slam', 1, 6, 0.6);
    }
  };
  /** The pole goes up. Anybody over its head is in the way of it. */
  const prod = () => {
    for (const e of c.game.things.near(over.copy(c.pos).setY(c.pos.y + 3), 3)) {
      if (e === c || !e.hit || e.carriedBy || e.kind === c.kind) continue;
      const above = e.pos.y - c.pos.y;
      if (above < 1.2 || above > 5 || flat(e.pos, c.pos) > 0.9 + e.radius) continue;
      done = true;
      c.strike(e, 'slam', 1, 9, 0.6);
    }
  };
  return {
    name: 'having words',
    want() {
      if (phase !== 'close') return 0.95;
      const k = pick();
      return k && k.ghost.certainty > 0.2 ? 0.5 + 0.4 * k.force : 0;
    },
    enter() {
      foe = pick();
      phase = 'close';
      began = c.game.time;
      square = 0;
      patience = 16 + 14 * c.self.temper.bold;
      if (foe) c.society.note(`${c.name} objects to ${foe.who.name ?? foe.who.kind}`);
    },
    run(dt) {
      if (phase === 'close') foe = pick() ?? foe;
      if (!foe) return;
      const { ghost, who } = foe,
        d = flat(ghost.pos, c.pos) - Math.min(0.6, who.radius);
      c.target = who;
      if (t.drops >= 2) {
        // Once is an accident. After twice it is waiting for you.
        t.drops = 0;
        c.firm = c.game.time + 2;
        c.say('beadle-ring', 9, 'clink', 1.5);
        go('brace', 'guard', 0.4, 2.2);
      }
      switch (phase) {
        case 'brace':
          c.menace = 1;
          c.look = who.pos;
          c.play('guard');
          if (c.over) go('raise', 'windup', 0.72, 1.9);
          return;
        case 'raise':
          c.menace = 1;
          if (!done && c.actTime > 0.08 && c.actTime < 0.45) prod();
          if (c.actTime < 0.5 && ghost.visible) aim.copy(ghost.pos);
          c.watch(aim, 0.9);
          c.play('windup');
          if (c.over) go('slam', 'slam', 0.18, 1.4);
          return;
        case 'slam':
          c.play('slam');
          if (!c.over) return;
          blow();
          return go('stuck', 'recover', 1.05);
        case 'draw':
          c.menace = 1;
          c.watch(ghost.pos, 0.8);
          c.play('guard');
          if (c.over) go('sweep', 'sweep', 0.36, 0.9);
          return;
        case 'sweep':
          c.menace = 1;
          c.play('sweep');
          if (!done && c.actTime > 0.14) {
            done = true;
            c.say('swing', 7, 'slam');
            forward(c.yaw, f);
            for (const e of c.game.things.near(aim.copy(c.pos).setY(c.pos.y + 0.6), 2.1)) {
              if (e === c || !e.hit || e.carriedBy || e.kind === c.kind) continue;
              const dx = e.pos.x - c.pos.x,
                dz = e.pos.z - c.pos.z;
              if ((dx * f.x + dz * f.z) / (Math.hypot(dx, dz) || 1) > -0.1) c.strike(e, 'slam', 1, 11, 0.3);
            }
          }
          if (c.over) go('stuck', 'recover', 0.55);
          return;
        case 'stuck':
          c.play('recover');
          if (c.over) phase = 'close';
          return;
        case 'ring':
          c.play('ring');
          if (!done && c.actTime > 0.7) {
            done = true;
            const weak = t.cracks >= CRACKS;
            c.say('beadle-ring', weak ? 12 : 36, 'ring', weak ? 0.7 : c.self.pitch);
            c.game.bus.emit('bell', { at: c.pos.clone(), pitch: 0.25, source: c });
            c.game.fx.burst('ring', c.focus(aim).setY(c.pos.y + 2), { size: 2 });
          }
          if (c.over) phase = 'close';
          return;
      }
      c.look = ghost.pos;
      c.menace = clamp(0.8 - d * 0.03);
      if ((patience -= dt * (d > 7 || !ghost.visible ? 1.6 : 0.7)) < 0) {
        // Point made. The rest goes in the book.
        opine(c, who, -opinion(c, who));
        t.spared.set(who.id, c.game.time + 20);
        c.senses.ghosts.delete(who.id);
        c.society.note(`${c.name} let ${who.name ?? who.kind} off with a caution`);
        patience = 99;
        foe = null;
        return;
      }
      const now = c.game.time;
      const help = c.society.creatures.some((o) => o !== c && o.species === c.species && !o.dead && o.target !== who);
      // With room to do it in, or because it is losing.
      if (help && ghost.visible && (d > 4 || c.hp < c.hpMax * 0.75) && now - t.rang > 26) {
        t.rang = now;
        c.watch(ghost.pos);
        return go('ring', 'ring', 1.4);
      }
      if (ghost.visible && Math.abs(ghost.pos.y - c.pos.y) < 1.5 && d < 2.5 && c.society.mayAttack(c, who)) {
        aim.copy(ghost.pos);
        if (d < 1.3 && c.rand() < 0.6) return go('draw', 'guard', 0.5, 1.4);
        return go('raise', 'windup', 0.72, 1.9);
      }
      if (d < 2.3) {
        // Somebody else has their turn. Stand square and wait.
        c.watch(ghost.pos);
        square += dt;
        return c.play('guard');
      }
      if (!ghost.visible && d < 1.8) return c.senses.missed(ghost);
      if (c.go(ghost.pos, square > 0 ? 2.4 : c.nature.pace.run, 1.6, 'run') === 'lost') {
        c.play('guard');
        c.watch(ghost.pos);
        patience -= dt * 3;
      }
    },
    leave() {
      phase = 'close';
      if (c.game.time - began > 3) t.writing = c.game.time + 45 + 45 * c.rand();
    },
  };
}

/** Nearly had enough. Turns, and lets you know that it knows. */
function glower(c: Creature): Behaviour {
  let at: Known | null = null;
  const pick = () => c.known.find((k) => k.ghost.visible && k.d < 14 && opinion(c, k.who) < -0.1) ?? null;
  return {
    name: 'listening to somebody in particular',
    want: () => (pick() ? 0.42 : 0),
    run() {
      at = pick() ?? at;
      if (!at) return;
      c.target = at.who;
      c.menace = 0.2;
      c.watch(at.ghost.pos);
      c.play('alert');
    },
  };
}

export const beadle: Nature = {
  species: 'beadle',
  body: { radius: 0.45, height: 2.35, step: 0.42, up: 0, across: 0, drop: 0, climb: false, wade: 1 },
  hp: 60,
  mass: 160,
  nourish: 0,
  traits: { conductive: true },
  poise: 24,
  daze: 1.7,
  pace: { walk: 1.25, run: 3.5, accel: 13, turn: 3.2 },
  sight: { range: 20, cone: 0.1 },
  hearing: 1.35,
  appetite: 0,
  stamina: 420,
  voice: { hurt: 'clink', death: 'bell-low' },
  armour(c, hit: Hit) {
    const t = states.get(c)!;
    const on = c.act !== 'recover' && c.act !== 'stagger' && !c.asleep;
    if (hit.kind === 'plunge') {
      const now = c.game.time;
      // Not on to a raised pole.
      if (c.act === 'guard' && c.busy > 0) return 0;
      t.drops = now - t.dropped < 3 ? t.drops + 1 : 1;
      t.dropped = now;
      if (t.drops === 2) c.firm = now + 2;
      // Straight down on the bell.
      if (++t.cracks === CRACKS) {
        (c.rig as Rig & { crack?(on: boolean): void }).crack?.(true);
        c.game.bus.emit('mood', { who: c, mood: 'cracked' });
        c.game.sound.play('bell-low', c.pos, { pitch: 0.7 });
      }
      return 1.5;
    }
    if (t.cracks >= CRACKS || !on || hit.kind === 'burn' || hit.kind === 'shock' || hit.kind === 'beat') return 1;
    const along = hit.dir.x * Math.sin(c.yaw) + hit.dir.z * Math.cos(c.yaw);
    return along < -0.25 ? 0 : 1.25;
  },
  mind(c) {
    const t: Temper = { cracks: 0, rang: -99, spared: new Map(), writing: 0, drops: 0, dropped: -99 };
    c.rig.onStep = (_i, at, force) => c.game.sound.play('beadle-step', at, { gain: 0.35 + 0.65 * force, pitch: c.self.pitch });
    states.set(c, t);
    c.heard = (n, loud) => offence(c, n, loud);
    c.each = (dt) => {
      // It can only stay cross about noises for so long.
      for (const [id, v] of c.opinions) if (v < 0 && !c.senses.ghosts.get(id)?.visible) c.opinions.set(id, Math.min(0, v + dt * 0.022));
    };
    const cycle = shelter(c, { speed: 2.8, resting: 'guard' });
    return [
      panic(c),
      cycle,
      confront(c, t),
      glower(c),
      investigate(c, { speed: 2.2, interest: (kind) => (kind === 'ring' ? 1.4 : LAWFUL.test(kind) ? 0 : c.game.time < t.writing ? 0.3 : 1.1) }),
      sleep(c, { speed: 1.2 }),
      wander(c, { speed: 1.2, far: 15, pause: [2, 5] }),
    ];
  },
};
const states = new WeakMap<Creature, Temper>();

/** Somebody made a noise. Work out who, and how much worse that makes them. */
function offence(c: Creature, n: Events['noise'], loud: number) {
  const who: Entity | null = n.source;
  if (!who || LAWFUL.test(n.kind)) {
    // A colleague rings: whoever they are cross with, so are we.
    if (n.kind === 'ring' && who instanceof Creature && who.species === c.species && who.target) {
      const of = who.target;
      c.senses.told(of, who.senses.ghosts.get(of.id)?.pos ?? of.pos, 0.95);
      if (opinion(c, of) > -0.6) opine(c, of, -0.6);
    }
    return;
  }
  if (who instanceof Creature && who.species === c.species) return;
  // A frightened squeak is a smaller matter than a roar.
  const each = /step|chatter|eating/.test(n.kind) ? 0.09 : /alarm|squeal|sleep|screech|snip/.test(n.kind) ? 0.15 : 0.34;
  const t = states.get(c)!,
    now = c.game.time,
    spared = (t.spared.get(who.id) ?? 0) > now ? 0.25 : now < t.writing ? 0.3 : 1;
  opine(c, who, -each * spared * loud * (0.6 + 0.8 * c.self.temper.bold));
  const at: V3 = n.at;
  c.senses.told(who, at, 0.3 + 0.4 * loud);
}
