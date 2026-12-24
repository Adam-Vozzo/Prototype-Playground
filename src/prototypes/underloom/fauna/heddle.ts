/**
 * Heddle: a harp on stilts, six metres tall and in no hurry. Walks from one combing place to the next, combs lint out of
 * the air and lets it fall, which is what the Nibs live on. Minds nobody; steps on things. When the Beat comes it kneels,
 * and whatever is underneath it is under cover.
 */
import * as T from 'three';
import type { Entity, V3 } from '../game/types';
import { Mover, type Zone } from '../game/solids';
import { prop } from '../sim/props';
import { panic, type Behaviour } from './brain';
import type { Creature, Nature } from './creature';
import { Creature as Animal } from './creature';
import { clamp, flat } from './society';

/** More tufts than this and it combs without dropping. */
const PLENTY = 16;
const STROKE = 5.6; // seconds to comb once
const UP = new T.Vector3(0, 1, 0);

function comb(c: Creature): Behaviour {
  let to: V3 | null = null,
    leg = 0,
    work = 0,
    drawn = 0;
  /** Places on the round it has found it can't get to. */
  const shut = new Set<V3>();
  const next = () => {
    for (let k = 0; k < c.haunts.length; k++) {
      const p = c.haunts[leg++ % c.haunts.length];
      if (!shut.has(p)) return p;
    }
    return c.nav?.stroll(c.pos, 14, c.body, c.rand, c.home) ?? null;
  };
  // Start with the nearest place, not across the whole floor.
  if (c.haunts.length) leg = c.haunts.reduce((b, p, i) => (p.distanceTo(c.pos) < c.haunts[b].distanceTo(c.pos) ? i : b), 0);
  return {
    name: 'walking its rounds',
    want: () => 0.3,
    enter() {
      to = null;
    },
    run(dt) {
      if (work > 0) {
        work -= dt;
        c.doing = 'combing the air';
        c.play('comb');
        // Lint comes away as each stroke draws down.
        const stroke = Math.floor(c.actTime / STROKE - 0.4);
        if (stroke > drawn) {
          drawn = stroke;
          drop(c);
          drop(c);
        }
        return;
      }
      if (!to) to = next();
      if (!to) return c.play('idle');
      c.doing = 'walking its rounds';
      const went = c.go(to, c.nature.pace.walk, 1.6, 'walk');
      if (went === 'going' && c.stuck < 4) return;
      if (went !== 'there') shut.add(to);
      to = null;
      work = went === 'there' ? STROKE * (c.rand() < 0.4 ? 2 : 1) : 0;
      drawn = -1;
    },
  };
}
function drop(c: Creature) {
  const { game } = c;
  if (game.things.all.filter((e) => e.kind === 'lint' && !e.gone).length > PLENTY) return;
  const a = c.rand() * Math.PI * 2,
    r = 1 + c.rand() * 1.8;
  const at = new T.Vector3(c.pos.x + Math.sin(a) * r, c.pos.y + 3.4, c.pos.z + Math.cos(a) * r);
  if (!game.solids.fits(at, 0.2, 0.4)) return;
  prop(game, 'lint', at);
  game.fx.burst('lint', at, { count: 6, speed: 0.6 });
  twang(c, 0.5);
}
/** One string, heard and seen: the long ones are low. */
function twang(c: Creature, gain: number) {
  const i = (c.rand() * 8) | 0;
  c.rig.pluck?.(i, 0.5 + gain);
  c.game.sound.play('heddle-string', c.rig.strings?.[i] ? c.rig.strings[i].getWorldPosition(new T.Vector3()) : c.pos, { gain, pitch: 0.6 + i * 0.11 });
}

function kneel(c: Creature, down: { k: number }): Behaviour {
  return {
    name: 'kneeling',
    want() {
      const { phase, left } = c.game.cycle;
      if (c.game.area.sheltered) return 0;
      if (phase === 'beat' || (phase === 'toll' && left < 11)) return 0.9;
      return down.k > 0.5 && phase === 'hush' && left > 3 ? 0.9 : 0;
    },
    enter() {
      c.say('heddle-string', 20, 'groan');
    },
    run() {
      c.play('kneel');
      c.doing = 'kneeling, for the ones underneath';
    },
  };
}

export const heddle: Nature = {
  species: 'heddle',
  body: { radius: 1.1, height: 5.6, step: 0.45, up: 0, across: 0, drop: 0, climb: false, wade: 4 },
  hp: 220,
  mass: 900,
  nourish: 0,
  traits: {},
  poise: 60,
  daze: 1.6,
  pace: { walk: 0.85, run: 1.4, accel: 2.2, turn: 0.55 },
  sight: { range: 22, cone: -0.9 },
  hearing: 0.4,
  appetite: 0,
  stamina: 0,
  voice: { hurt: 'heddle-string', death: 'heddle-string' },
  mind(c) {
    const { game } = c,
      { solids } = game;
    c.tags.add('anchor');
    c.immovable = true;
    const down = { k: 0 };

    // The deck: something to land on. It follows the rig's own back.
    const back = c.rig.rider ?? c.rig.node;
    const deck = new T.Object3D(),
      slab = new T.BoxGeometry(1.4, 0.3, 2.1).translate(0, -0.15, 0);
    deck.position.copy(c.pos).setY(c.pos.y + 4.8);
    const mover = solids.addMover(new Mover(deck, slab, 'wood'));
    mover.owner = c;
    slab.dispose();
    c.ignoring(mover);
    const cover: Zone = { kind: 'shelter', box: new T.Box3(), on: false, id: 'heddle' };
    solids.zones.push(cover);

    /** One foot comes down. Whatever was there finds out. */
    const stomp = (at: V3) => {
      game.sound.play('heddle-step', at);
      game.bus.emit('noise', { at: at.clone(), radius: 9, source: c, kind: 'tread' });
      game.shake(0.12, at);
      game.fx.burst('dust', at, { count: 5, speed: 1 });
      for (const e of game.things.near(at, 0.34)) {
        if (e === c || e.carriedBy || !e.hit || e.pos.y > at.y + 0.8 || e.kind === 'lint') continue;
        // Small quick things are nearly always elsewhere by then.
        if (e instanceof Animal && (e.tucked || (!e.asleep && c.rand() < 0.93))) continue;
        c.strike(e, 'slam', 1, 6, 0.5);
      }
    };
    c.rig.onStep = (_i, at) => stomp(at);

    c.each = (dt) => {
      const kneeling = c.current?.name === 'kneeling';
      down.k += ((kneeling ? 1 : 0) - down.k) * (1 - Math.exp(-dt * 0.9));
      back.updateWorldMatrix(true, false);
      deck.position.setFromMatrixPosition(back.matrixWorld);
      deck.rotation.y = c.yaw;
      const safe = down.k > 0.6;
      if (safe && !cover.on) {
        cover.box.min.set(c.pos.x - 2, c.pos.y - 0.5, c.pos.z - 2);
        cover.box.max.set(c.pos.x + 2, c.pos.y + 3, c.pos.z + 2);
      }
      cover.on = safe && !c.dead;
      if (c.vel.lengthSq() > 0.1 && c.rand() < dt * 0.35) twang(c, 0.35);
    };
    // Where a line or an eye finds it: the edge of the deck on your side, so its own back isn't in the way. Stays put
    // while you hang from it.
    const edge = new T.Vector3(0, 0.1, 0);
    c.focus = (out) => {
      const you = game.player;
      if (you.line?.target !== c) {
        const cos = Math.cos(c.yaw),
          sin = Math.sin(c.yaw),
          x = you.pos.x - deck.position.x,
          z = you.pos.z - deck.position.z,
          lx = x * cos - z * sin,
          lz = x * sin + z * cos,
          k = Math.min(1, 0.82 / Math.max(1e-3, Math.abs(lx)), 1.17 / Math.max(1e-3, Math.abs(lz)));
        edge.set(lx * k, 0.1, lz * k);
      }
      return out.copy(edge).applyAxisAngle(UP, c.yaw).add(deck.position);
    };
    c.ended = () => {
      solids.removeMover(mover);
      solids.zones = solids.zones.filter((z) => z !== cover);
      mover.bvh.geometry.dispose();
    };
    c.slain = () => {
      mover.solid = false;
      cover.on = false;
      c.tags.delete('anchor');
    };
    return [panic(c), kneel(c, down), leaveIt(c), comb(c)];
  },
};

/** Struck, it doesn't strike back. It goes and is sad somewhere else. */
function leaveIt(c: Creature): Behaviour {
  let to: V3 | null = null;
  return {
    name: 'leaving, hurt',
    want: () => (c.needs.fear > 0.05 ? 0.5 + 0.3 * clamp(c.needs.fear * 3) : 0),
    enter() {
      const from: Entity | null = c.known.find((k) => k.bond === 'fears')?.who ?? null;
      to = (from && c.nav?.refuge(c.pos, from.pos, c.body, c.rand, c.home)) || c.haunts.reduce<V3 | null>((b, h) => (!b || flat(h, c.pos) > flat(b, c.pos) ? h : b), null);
      c.say('heddle-string', 24, 'groan');
    },
    run() {
      if (!to || c.go(to, c.nature.pace.run, 1.5, 'walk') !== 'going') c.play('call');
    },
  };
}
