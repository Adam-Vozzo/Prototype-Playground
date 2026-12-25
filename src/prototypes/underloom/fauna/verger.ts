/**
 * Verger: a junior Beadle with a lamp. It is stone deaf where a Beadle is all ears: it goes its round and sees what the lamp falls on.
 * Dark hides you, and so does crouching on felt. Seen, it points, tuts, holds the beam on you and fetches any Beadle to it.
 * The lamp can be borrowed from behind: then it gropes about for it, and you are carrying a light, which everybody can see.
 */
import * as T from 'three';
import type { Player, V3 } from '../game/types';
import { panic, shelter, sleep, wander, type Behaviour } from './brain';
import { Creature, type Nature } from './creature';
import { Lantern } from './lantern';
import { opine } from './relations';
import type { VergerRig } from './rigs/verger';
import { clamp, flat, yawTo } from './society';

const RANGE = 9,
  /** Half the width of the beam, radians. */
  HALF = 0.5;
/** Less of you showing than this and it looks straight past. */
const HIDDEN = 0.22;
const LAMP = { color: 0xffd694, radius: 7, power: 1.15, halo: 0.85 };
/** How long you may keep the lamp before it has groped its way to it regardless. */
const LOAN = 45;

interface Watch {
  lamp: Lantern;
  /** 0 nothing there .. 1 that is certainly somebody. */
  sure: number;
  /** Where it last had you, and when. */
  last: V3;
  when: number;
  /** When the lamp was taken, or -1. */
  taken: number;
  /** Seconds it has yet to go on polishing, once somebody is by to see: the first sight of a Verger is from behind, busy. */
  fresh: number;
}
const states = new WeakMap<Creature, Watch>();
const eye = new T.Vector3(),
  spot = new T.Vector3(),
  hand = new T.Vector3();

const provost = (c: Creature) => !!c.game.save.flags['#provost'];
/** How much of you there is to see: dark and crouching are the player's to use, and felt eats the lamp. */
export function shows(p: Player): number {
  return p.visibility * (p.grounded && p.groundSurface === 'cloth' && p.crouch ? 0.3 : 1);
}
/** Is the hero in the light of it, and how near? 0 = no. */
function caught(c: Creature): number {
  const p = c.game.player;
  if (p.hp !== undefined && p.hp <= 0) return 0;
  const d = flat(p.pos, c.pos);
  if (d > RANGE || Math.abs(p.pos.y - c.pos.y) > 2.6) return 0;
  const off = Math.atan2(Math.sin(yawTo(c.pos, p.pos) - c.gaze), Math.cos(yawTo(c.pos, p.pos) - c.gaze));
  // Under its nose it sees all the way round to its own ears.
  if (Math.abs(off) > (d < 1.2 ? 1.9 : HALF + 0.3 / Math.max(1, d))) return 0;
  eye.copy(c.pos).setY(c.pos.y + 1.1);
  spot.copy(p.pos).setY(p.pos.y + p.height * 0.6);
  if (!c.game.solids.sight(eye, spot) || c.society.veiled(eye, spot)) return 0;
  return 1.6 - d / RANGE;
}

/** Seen. It points, says so, follows you with the light, and raps you over the knuckles if it gets there. */
function officious(c: Creature, w: Watch): Behaviour {
  let phase: 'point' | 'follow' | 'raise' | 'rap' | 'sorry' = 'point',
    tut = 0,
    told = 0;
  const go = (to: typeof phase, act: string, dur: number) => {
    phase = to;
    c.busy = dur;
    c.play(act, dur, true);
  };
  /** Every Beadle in earshot of a Verger now knows where you are, and what it thinks of you. */
  const fetch = () => {
    const p = c.game.player;
    for (const o of c.society.creatures) {
      if (o.species !== 'beadle' || o.dead || o.pos.distanceTo(c.pos) > 40) continue;
      o.senses.told(p, w.last, 0.9);
      if (c.game.time > told) opine(o, p, -0.4);
    }
    told = c.game.time + 8;
  };
  return {
    name: 'pointing at somebody',
    want: () => (w.taken < 0 && !provost(c) && (w.sure >= 1 || (c.current?.name === 'pointing at somebody' && c.game.time - w.when < 6)) ? 0.9 : 0),
    enter() {
      c.say('verger.alert', 0);
      tut = 1.2;
      go('point', 'windup', 0.55);
      c.society.note(`${c.name} has seen something`);
    },
    run(dt) {
      const p = c.game.player,
        seen = c.game.time - w.when < 0.25,
        d = flat(w.last, c.pos);
      c.target = p;
      c.menace = 0.55;
      c.watch(w.last, 0.9);
      if (seen) fetch();
      switch (phase) {
        case 'point':
          if (c.over) phase = 'follow';
          return;
        case 'raise':
          if (c.over) {
            go('rap', 'attack', 0.3);
            c.say('swing', 6, 'tread', 1.5);
            if (flat(p.pos, c.pos) < 1.7 && Math.abs(p.pos.y - c.pos.y) < 1.2) c.strike(p, 'slam', 1, 8, 0.35);
          }
          return;
        case 'rap':
          if (c.over) go('sorry', 'recover', 0.9);
          return;
        case 'sorry':
          if (c.over) phase = 'follow';
          return;
      }
      if ((tut -= dt) < 0 && seen) {
        tut = 1.6 + c.rand();
        c.say('verger.tut', 0);
        return c.play('call', 0.9, true), void (c.busy = 0.7);
      }
      if (seen && d < 1.5 && c.society.mayAttack(c, p)) return go('raise', 'windup', 0.6);
      // Not near enough to touch: keeps you at arm's length of the light.
      if (d > (seen ? 2.6 : 0.8) && c.go(w.last, c.nature.pace.run, 0.6, 'run') !== 'lost') return;
      if (c.act !== 'call' || c.over) c.play('alert');
    },
    leave() {
      phase = 'point';
      w.sure = Math.min(w.sure, 0.3);
    },
  };
}

/** Something was there. Stops, turns the lamp on it, and leans. */
function peer(c: Creature, w: Watch): Behaviour {
  return {
    name: 'having a look',
    want: () => (w.taken < 0 && !provost(c) && w.sure > (c.current?.name === 'having a look' ? 0.05 : 0.2) ? 0.6 : 0),
    enter: () => c.say('verger.idle', 0),
    run() {
      c.watch(w.last, 0.5);
      c.menace = w.sure * 0.4;
      // A step at a time towards it, the lamp first.
      if (w.sure > 0.45 && flat(w.last, c.pos) > 3) c.go(w.last, 0.45, 2, 'walk');
      c.play('alert');
    },
  };
}

/** Without its lamp it is blind, and goes towards the only bright thing it can still make out: its own lamp. */
function grope(c: Creature, w: Watch): Behaviour {
  return {
    name: 'looking for its head',
    urgent: true,
    want: () => (w.taken >= 0 ? 0.97 : 0),
    run() {
      const p = c.game.player,
        out = c.game.time - w.taken;
      c.play('grope');
      if (out < 2.5 || flat(p.pos, c.pos) < 0.9) return;
      c.go(p.pos, out > LOAN * 0.7 ? 1.6 : 0.75, 0.8, 'walk');
      c.play('grope');
    },
  };
}

/** The round: the same places in the same order, the same way about, for eleven generations. */
function round(c: Creature, w: Watch): Behaviour {
  // Put into a circuit whichever way round the room listed them.
  const mid = c.haunts.reduce((m, p) => m.add(p), new T.Vector3()).divideScalar(c.haunts.length || 1);
  const way = [...c.haunts].sort((a, b) => Math.atan2(a.x - mid.x, a.z - mid.z) - Math.atan2(b.x - mid.x, b.z - mid.z));
  let at = -1,
    rest = 0,
    habit = 'idle',
    stops = 0;
  const away = new T.Vector3();
  return {
    name: 'doing its round',
    want: () => (way.length > 1 ? 0.2 : 0),
    enter() {
      // On from wherever it has got to.
      at = way.reduce((best, p, i) => (p.distanceTo(c.pos) < way[best].distanceTo(c.pos) ? i : best), 0);
      at = (at + 1) % way.length;
      rest = 0;
    },
    run(dt) {
      if (w.fresh > 0 && !provost(c)) {
        // Back to whoever is coming, until they have had a good look.
        const p = c.game.player.pos;
        if (flat(p, c.pos) < 16 && Math.abs(p.y - c.pos.y) < 6) w.fresh -= dt;
        c.watch(away.copy(c.pos).multiplyScalar(2).sub(p).setY(c.pos.y), 0.4);
        return c.play('polish');
      }
      if (rest > 0) {
        rest -= dt;
        if (provost(c)) return c.play('conduct');
        return c.play(habit);
      }
      const went = c.go(way[at], c.nature.pace.walk, 0.6, 'walk');
      c.play('walk');
      if (went === 'going' && c.stuck < 2.5) return;
      at = (at + 1) % way.length;
      // At most corners it only looks about; now and then, if nothing has happened lately, it forgets itself.
      const alone = c.game.time - w.when > 20;
      habit = alone && ++stops % 3 === 1 ? 'polish' : alone && stops % 3 === 2 ? 'read' : 'idle';
      rest = provost(c) ? 6 + 4 * c.rand() : went !== 'there' ? 0.4 : habit === 'idle' ? 1.5 + 2 * c.rand() : 4.5 + 2 * c.rand();
    },
  };
}

/** Since the Provost let go, there is nothing to be quiet about, and it has found its real calling. */
function conduct(c: Creature): Behaviour {
  return {
    name: 'conducting',
    want: () => (provost(c) && c.haunts.length < 2 ? 0.4 : 0),
    run: () => c.play('conduct'),
  };
}

export const verger: Nature = {
  species: 'verger',
  body: { radius: 0.4, height: 1.42, step: 0.42, up: 0, across: 0, drop: 0, climb: false, wade: 0.5 },
  hp: 24,
  mass: 55,
  nourish: 0,
  traits: {},
  poise: 8,
  daze: 2.6,
  pace: { walk: 1.0, run: 2.9, accel: 9, turn: 2.6 },
  // Its eyes are the lamp, and that is worked out in `mind`; this is only enough to know of whoever walks into it.
  sight: { range: 3, cone: 0.4 },
  hearing: 0,
  appetite: 0,
  stamina: 500,
  voice: { hurt: 'verger.hurt', death: 'verger.death' },
  armour(c, hit) {
    const along = hit.dir.x * Math.sin(c.yaw) + hit.dir.z * Math.cos(c.yaw);
    return along > 0.25 ? 1.6 : 1;
  },
  mind(c) {
    const rig = c.rig as VergerRig,
      w: Watch = { lamp: new Lantern(c, LAMP), sure: 0, last: c.pos.clone(), when: -99, taken: -1, fresh: 7 };
    states.set(c, w);
    rig.sees = { range: RANGE, half: HALF };
    rig.onStep = (_i, at) => c.game.sound.play('step-cloth', at, { gain: 0.4, pitch: 0.8 * c.self.pitch });
    const giveBack = () => {
      if (w.taken < 0) return;
      w.taken = -1;
      rig.carried = null;
      c.say('verger.lamp', 0);
      c.stun(0.1);
    };
    c.interact = {
      get label() {
        return w.taken < 0 ? 'Borrow the lamp' : 'Give the lamp back';
      },
      radius: 1.7,
      ready() {
        if (w.taken >= 0) return true;
        if (c.dead) return false;
        // Not to its face: from behind, or while it is asleep or seeing stars.
        const off = Math.cos(yawTo(c.pos, c.game.player.pos) - c.yaw);
        return c.asleep || c.daze > 0 || (w.sure < 0.6 && off < 0.2);
      },
      use() {
        if (w.taken >= 0) return giveBack();
        w.taken = c.game.time;
        w.sure = 0;
        c.asleep = false;
        rig.carried = { at: c.pos.clone().setY(c.pos.y + 1.1), yaw: c.yaw };
        c.say('verger.lamp', 0);
        c.say('verger.alert', 0);
        c.society.note(`${c.name} has lent its head`);
      },
    };
    // The loan is seen to with the body, which goes on while the brain is seeing stars.
    const { update } = rig;
    rig.update = (state) => {
      follow(state.dt);
      update(state);
    };
    const follow = (dt: number) => {
      const p = c.game.player,
        now = c.game.time;
      if (w.taken < 0 || !rig.carried) return;
      // It floats along at your shoulder, a little behind, as a thing on a string would.
      const s = Math.sin(p.yaw),
        k = Math.cos(p.yaw);
      hand.set(p.pos.x - k * 0.5 + s * 0.15, p.pos.y + 0.75 + Math.sin(now * 2.6) * 0.04, p.pos.z + s * 0.5 + k * 0.15);
      rig.carried.at.lerp(hand, 1 - Math.exp(-dt * 11));
      rig.carried.yaw = p.yaw;
      const reached = flat(p.pos, c.pos) < 1 && Math.abs(p.pos.y - c.pos.y) < 1.2 && now - w.taken > 6;
      if (reached || now - w.taken > LOAN || flat(p.pos, c.pos) > 30 || c.dead || (p.hp ?? 1) <= 0) giveBack();
    };
    c.each = (dt) => {
      const p = c.game.player,
        now = c.game.time;
      // Stunned, asleep or lampless, it sees nothing.
      const can = w.taken < 0 && !c.dead && !c.asleep && c.daze <= 0 && !provost(c);
      const near = can && c.act !== 'polish' ? caught(c) : 0,
        much = near ? shows(p) : 0;
      if (much > HIDDEN) {
        w.sure = Math.min(1, w.sure + dt * much * near * (c.opinions.get(p.id)! < -0.4 ? 1.8 : 0.9));
        w.last.copy(p.pos);
        w.when = now;
      } else w.sure = Math.max(0, w.sure - dt * 0.35);
      w.lamp.want = c.dead ? 0.6 : c.asleep ? 0.2 : 1;
      w.lamp.red = w.taken < 0 && !c.dead ? clamp(w.sure * w.sure) : 0;
    };
    c.ended = () => w.lamp.dispose();
    const offstage = c.offstage.bind(c);
    c.offstage = () => {
      w.taken = -1;
      rig.carried = null;
      offstage();
    };
    return [
      panic(c),
      grope(c, w),
      shelter(c, { speed: 2.4, resting: 'sleep' }),
      officious(c, w),
      peer(c, w),
      sleep(c, { speed: 0.9 }),
      conduct(c),
      round(c, w),
      wander(c, { speed: 0.9, far: 10, pause: [2, 5] }),
    ];
  },
};
export default verger;
