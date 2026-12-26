/**
 * Punch: runs on a card. One column in four has a hole in it, and on that column, wherever it has got to, the punch comes down and the lid
 * goes up. Between holes it walks its way. They all read off one clock, so they stamp together, and none of them knows you exist.
 * The lid is a floor: step on while it is low and ride it up, or be on it at the stamp and be thrown.
 */
import * as T from 'three';
import type { Entity, V3 } from '../game/types';
import { Mover } from '../game/solids';
import type { Behaviour } from './brain';
import type { Creature, Nature } from './creature';
import type { PunchRig } from './rigs/punch';
import { flat, inside } from './society';

/** Seconds a column of a card lasts (the Card Library's clock), and columns from one hole to the next. */
const STEP = 9 / 8;
const BAR = 4;
/** What a stamp throws a rider up at, metres a second. */
const THROW = 11;
const JAMMED = 7;

/** Where in the bar it is: 0 the moment of the stamp .. 4. One clock for every one of them. */
export const beat = (time: number) => (time / STEP) % BAR;
const smooth = (t: number) => ((t = Math.max(0, Math.min(1, t))), t * t * (3 - 2 * t));
/** How high the lid is, 0..1: up like a shot after the hole, held a column, lowered over two, and a dip just before the next. */
export function lidAt(p: number) {
  if (p < 0.3) return 1 - (1 - p / 0.3) ** 3;
  if (p < 1.5) return 1;
  if (p < 3.2) return 1 - smooth((p - 1.5) / 1.7);
  return p > 3.6 ? -0.03 * Math.sin(((p - 3.6) / 0.4) * Math.PI * 0.5) : 0;
}
/** How far down the punch is, 0..1: it draws up, then drives. */
export function dieAt(p: number) {
  if (p > 3.88) return smooth((p - 3.88) / 0.12);
  if (p > 3.45) return -0.18 * smooth((p - 3.45) / 0.3);
  return p < 0.25 ? 1 : 1 - smooth((p - 0.25) / 0.5);
}
export const walking = (p: number) => p > 1.0 && p < 3.3;

interface Works {
  /** Jammed until then. */
  stuck: number;
  held: number;
  last: number;
}
const states = new WeakMap<Creature, Works>();
const at = new T.Vector3(),
  up = new T.Vector3(),
  top = new T.Vector3();

/** The lid and what stands on it. */
function riders(c: Creature): Entity[] {
  const found: Entity[] = [];
  const bodies: Entity[] = [c.game.player, ...c.society.creatures];
  for (const e of bodies)
    if (e !== c && !e.gone && flat(e.pos, top) < 0.65 && e.pos.y > top.y - 0.2 && e.pos.y < top.y + 0.3 && e.vel.y < 1) found.push(e);
  return found;
}

function stamp(c: Creature, w: Works) {
  const { game } = c,
    far = game.player.pos.distanceTo(c.pos);
  if (far > 45) return;
  at.copy(c.pos);
  game.sound.play('punch.stamp', at, { gain: 0.8, pitch: 0.95 });
  game.bus.emit('noise', { at: at.clone(), radius: 10, source: c, kind: 'tread' });
  game.fx.burst('dust', at, { count: 8, speed: 2.4 });
  game.fx.burst('ring', at, { size: 1.6 });
  game.fx.decal('scuff', at, c.up, 0.5);
  if (far < 8) game.shake(0.12 * (1 - far / 9), at);
  // Whatever is under it, or has its toes there.
  for (const e of game.things.near(at, 1.1)) {
    if (e === c || e.carriedBy || !e.hit || e.kind === c.kind || Math.abs(e.pos.y - c.pos.y) > 0.3) continue;
    if (flat(e.pos, c.pos) < c.radius + e.radius + 0.25) c.strike(e, 'slam', 1, 8, 0.4);
  }
  for (const e of riders(c)) {
    if (e === game.player) game.player.launch(up.set(e.vel.x, THROW, e.vel.z));
    else e.vel.y = THROW;
    game.sound.play('punch.alert', e.pos, { gain: 0.6 });
  }
  void w;
}

/** Walks its places in turn, when the card says walk. */
function card(c: Creature, w: Works): Behaviour {
  let to: V3 | null = null,
    k = (c.rand() * 8) | 0,
    lost = 0;
  /** The next place on the card; if that can't be got to, anywhere at all nearby. */
  const next = () => {
    to = lost < 2 && c.haunts.length > 1 ? c.haunts[k++ % c.haunts.length] : c.stroll(c.pos, 7);
    c.halt();
  };
  return {
    name: 'running on its card',
    want: () => 0.5,
    run() {
      const p = beat(c.game.time);
      if (c.game.time < w.stuck) return c.play('stagger');
      // Standing still is just not being told to go.
      if (!walking(p)) return c.play(p > 3.3 ? 'windup' : 'idle');
      c.play('walk');
      if (!to) return next();
      const went = c.go(to, c.nature.pace.walk, 0.6, 'walk');
      if (went === 'going' && c.stuck < 2) return;
      lost = went === 'there' ? 0 : lost + 1;
      next();
    },
  };
}

export const punch: Nature = {
  species: 'punch',
  body: { radius: 0.46, height: 0.96, step: 0.42, up: 0, across: 0, drop: 0, climb: false, wade: 0.3 },
  hp: 90,
  mass: 320,
  nourish: 0,
  traits: { conductive: true },
  poise: 1000,
  daze: 0.5,
  pace: { walk: 0.95, run: 0.95, accel: 6, turn: 1.8 },
  sight: { range: 0, cone: 1 },
  hearing: 0,
  appetite: 0,
  stamina: 0,
  voice: { hurt: 'punch.hurt', death: 'punch.death' },
  // Iron. A pin or a thrown thing in the works does it no harm and stops it dead for a while.
  armour(c, hit) {
    const w = states.get(c)!;
    if ((hit.kind === 'pin' || hit.kind === 'throw') && c.game.time >= w.stuck) {
      w.stuck = c.game.time + JAMMED;
      c.say('punch.jam', 8, 'clink');
      c.halt();
    }
    return hit.kind === 'burn' || hit.kind === 'shock' ? 0.5 : 0;
  },
  mind(c) {
    const { game } = c,
      { solids } = game,
      rig = c.rig as PunchRig,
      w: Works = { stuck: 0, held: 0, last: beat(game.time) };
    states.set(c, w);
    c.firm = Infinity;
    rig.onStep = (_i, p) => c.game.player.pos.distanceTo(p) < 18 && c.game.sound.play('punch.idle', p, { gain: 0.16, pitch: 1.6 });

    const lid = new T.Object3D(),
      slab = new T.BoxGeometry(1.02, 0.12, 1.02).translate(0, -0.06, 0);
    lid.position.copy(c.pos).setY(c.pos.y + 0.96);
    const mover = solids.addMover(new Mover(lid, slab, 'wood'));
    mover.owner = c;
    slab.dispose();
    c.ignoring(mover);

    c.each = () => {
      const jammed = game.time < w.stuck,
        p = beat(game.time);
      if (!jammed) w.held = p;
      // Coming out of a jam it waits for the hole, and is back in step with the rest.
      else w.last = p;
      const q = c.dead ? 3.4 : w.held;
      rig.lift += (lidAt(q) - rig.lift) * (jammed ? 0 : 1);
      rig.die = c.dead ? 0 : dieAt(q);
      rig.warn = !jammed && !c.dead && q > 3.3 ? smooth((q - 3.3) / 0.4) : 0;
      c.menace = rig.warn * 0.4;
      // The hole has come round: this is the frame it lands.
      if (!jammed && !c.dead && p < w.last && inside(c.game.area.bounds, c.pos)) stamp(c, w);
      w.last = p;
      top.set(c.pos.x, c.pos.y + 0.965 + rig.lift * 1.75, c.pos.z);
      lid.position.copy(top);
      lid.rotation.y = c.yaw;
    };
    c.ended = () => {
      solids.removeMover(mover);
      mover.bvh.geometry.dispose();
    };
    return [card(c, w)];
  },
};
export default punch;
