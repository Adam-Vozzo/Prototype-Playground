/** The Tuning Room: a chord of four holds the Provost's door shut. Each voice of it stops for its own reason, and all four must have stopped at once. */
import * as T from 'three';
import type { Creature } from '../../../fauna/creature';
import type { Entity } from '../../../game/types';
import type { Place, Room } from '../../types';
import { handle, marks, own, SCALE } from './moving';
import { NOTE, boards, deco, k, timber } from './office';

interface Voice {
  at: T.Vector3;
  pitch: number;
  /** Is it humming? */
  on(): boolean;
  title: string;
  text: string;
}

export async function hushing(r: Room) {
  const { game, m } = r,
    { player: p, sound, fx, bus } = game,
    [bell, string, plate] = marks(r, 'hum').map((q) => q.at),
    done = () => r.flag('#tuned');

  // By hand. It stays hushed for as long as nobody rings anything at it.
  let held = r.get('bell') > 0 || done();
  handle(r, 'hush-bell', bell.clone().setY(r.box.min.y + 0.1), 'Put a hand on it', () => {
    held = true;
    r.set('bell');
    sound.play('hero.toll', bell, { gain: 0.25, pitch: 0.6 });
  }, () => !held, 2.6);
  r.off(
    bus.on('toll', ({ at }) => {
      if (done() || !r.box.containsPoint(at)) return;
      held = false;
      r.set('bell', 0);
    }),
  );

  // By weight, or a pin, or by standing there. The crates have come up in the dumb waiter.
  const crates = marks(r, 'crate').map((q) => r.prop('crate', q.at, { yaw: q.yaw }));
  const pressed = (at: T.Vector3, R: number, key: string) => {
    let k = 0,
      pinned = r.get(key) > 0;
    r.off(
      bus.on('pin', (e) => {
        if (e.kind !== 'stick' || Math.hypot(e.at.x - at.x, e.at.z - at.z) > R) return;
        if (key === 'plate' && e.at.y > at.y + 1) return;
        pinned = true;
        r.set(key);
      }),
    );
    let tried = false;
    const on = (e: Entity) => !e.gone && !e.carriedBy && Math.hypot(e.pos.x - at.x, e.pos.z - at.z) < R && Math.abs(e.pos.y - at.y) < 0.8;
    return {
      get down() {
        return pinned || done() || (p.grounded && on(p)) || game.things.near(at, R + 1).some((e) => e.kind === 'crate' && on(e));
      },
      /** Without anybody having to stay. */
      get kept() {
        return pinned || done() || game.things.near(at, R + 1).some((e) => e.kind === 'crate' && on(e));
      },
      on,
      /** Has somebody stood on it, and heard it start again? */
      get tried() {
        return tried;
      },
      ease(dt: number) {
        tried ||= p.grounded && on(p);
        return (k += ((this.down ? 1 : 0) - k) * (1 - Math.exp(-dt * 9)));
      },
    };
  };
  const pedalAt = string.clone().setY(r.box.min.y + 0.42),
    pedal = pressed(pedalAt, 1.05, 'string'),
    slabAt = plate.clone().setY(r.box.min.y + 0.24),
    slab = pressed(slabAt, 2.1, 'plate');
  const lever = m.part(() => {
      m.box(0, -0.14, 0, 1.7, 0.14, 1.7, { ...timber, cell: 2 }, '', { ...k.felt, cell: 2 });
      for (const s of [-1, 1]) m.box(s * 0.7, -0.02, 0, 0.12, 0.05, 1.5, deco({ tex: 'bellmetal', tint: k.hue.bell }));
    }, true),
    loose = m.part(() => m.box(0, -0.12, 0, 4, 0.12, 4, { ...boards, tex: 'bellmetal', tint: 0xcdb98c, solid: 'metal', cell: 2 }), true),
    [px, py, pz] = own(r, pedalAt),
    [sx, sy, sz] = own(r, slabAt);
  m.place(lever, px, py, pz + 1.6);
  m.place(loose, sx, sy, sz);
  pedalAt.z += 1.6;

  // By turning him over. He is on duty, technically.
  const q = r.mark('sleeper'),
    tucked = r.get('sleeper') > 0 || done();
  let turned = tucked,
    roll = tucked ? 1 : 0,
    him: Creature | null = null;
  if (!game.save.flags['ha.beadle.dead']) him = (await r.spawn('beadle', q.at, { mood: 'asleep', den: q.at })) as Creature;
  if (him) {
    him.yaw = q.yaw;
    const c = him;
    handle(r, 'hush-sleeper', q.at.clone().setY(q.at.y + 0.1), 'Turn him on his side', () => {
      turned = true;
      r.set('sleeper');
      sound.play('beadle.idle', c.pos, { gain: 0.6, pitch: 0.8 });
    }, () => !turned && c.asleep && !c.dead, 3);
  }

  const voices: Voice[] = [
    { at: bell, pitch: SCALE[0], on: () => !held, title: 'A Bell, Humming', text: 'Nobody has struck it. It has been going since the last time somebody did, out of politeness. A hand would stop it.' },
    { at: string, pitch: SCALE[1], on: () => !pedal.down, title: 'A Long String', text: 'Floor to roof, and humming all the way. The pedal that damps it is up. It would stay down under a weight, or a pin.' },
    { at: plate, pitch: SCALE[2] * 1.0, on: () => !slab.down, title: 'A Loose Plate', text: 'One slab of the floor sits badly in its bed and buzzes. It stops if somebody stands on it. It starts again when they have somewhere to be.' },
    { at: q.at.clone().setY(q.at.y + 1), pitch: SCALE[3], on: () => !!him && !him.dead && !him.gone && him.asleep && !turned, title: 'A Beadle, Asleep', text: 'He hums on his back and stops on his side. Everybody in the office knows it, and nobody has written it down.' },
  ];
  voices.forEach((o, i) => r.read('ha-hum-' + i, o.at.clone().setY(o.at.y - 0.4), { title: o.title, sort: 'ONE OF FOUR', tone: 'use', text: o.text }, 0.9));
  // Where one does something about each. What only stays down while somebody stands on it isn't done: then there is a crate to be fetched for it.
  const weights = [{ id: 'string', at: pedalAt, wide: 0.85, it: pedal }, { id: 'plate', at: slabAt, wide: 1.6, it: slab }];
  r.todo(() => {
    if (done()) return [];
    const open: Place[] = [],
      hands = p.carrying?.kind === 'crate',
      free = crates.filter((e) => !e.gone && !e.carriedBy && !weights.some(({ it }) => it.on(e))),
      near = (at: T.Vector3) => free.reduce<Entity | null>((a, b) => (!a || b.pos.distanceTo(at) < a.pos.distanceTo(at) ? b : a), null);
    for (const { id, at, wide, it } of weights) {
      // Nothing left to put on the plate: then somebody has to stay on it, and that comes last. While they do, there is nowhere else to go.
      if (it.kept || (it === slab && !hands && !free.length)) continue;
      const crate = it.tried && !hands ? near(at) : null;
      open.push(crate ? { id, at: crate.pos, wide: crate.radius, high: crate.height } : { id, at, wide, high: 0.8 });
    }
    // With a crate in one's arms it is about where that goes.
    if (hands && open.length) return open;
    if (voices[0].on()) open.push({ id: 'bell', at: bell.clone().setY(r.box.min.y + 0.1), wide: 0.9, high: 1.4 });
    if (voices[3].on()) open.push({ id: 'beadle', at: him!.pos, wide: 0.8, high: 0.9 });
    if (!open.length && !slab.down) open.push({ id: 'plate', at: slabAt, wide: 1.6, high: 0.8 });
    return open;
  });
  // The board under the landing: a lit eye for each that is still at it.
  const eyes = marks(r, 'light').map((o, i) => {
    const eye = m.part(() => {
      const n = 10,
        at = (a: number, R: number, z: number): [number, number, number] => [Math.sin((a / n) * 6.2832) * R, Math.cos((a / n) * 6.2832) * R, z];
      m.poly(Array.from({ length: n }, (_, a) => at(n - a, 0.52, 0.04)), { tint: NOTE[i], glow: 0.9, solid: false });
      m.poly(Array.from({ length: n }, (_, a) => at(n - a, 0.24, 0.07)), { tint: 0xfff0c8, glow: 1, solid: false });
    }, false);
    m.place(eye, ...own(r, o.at));
    return { node: eye.node, s: done() ? 0 : 1 };
  });
  const bolts = [-1, 1].map((side) => {
    const bolt = m.part(() => {
      m.box(side * 0.81, 0, 0, 1.6, 1.31, 0.19, deco({ tex: 'iron', tint: 0xab3032, glow: 0.54 }));
      m.box(side * 0.15, -0.04, 0, 0.19, 1.4, 0.26, deco({ tex: 'bellmetal', tint: 0xffb560, glow: 0.73 }));
    }, false);
    m.place(bolt, 7.4, 1.49, -14.69);
    return { side, node: bolt.node };
  });
  let release = done() ? 1 : 0;
  let beat = 0,
    quiet = 0;
  const was = voices.map((o) => o.on());
  r.every((dt) => {
    lever.node.position.y = pedalAt.y - 0.22 * pedal.ease(dt);
    loose.node.position.y = slabAt.y - 0.08 * slab.ease(dt);
    if (him && !him.dead) {
      roll += ((turned && him.asleep ? 1 : 0) - roll) * (1 - Math.exp(-dt * 3));
      him.rig.node.rotation.z = roll * 1.35;
      if (him.asleep) him.needs.tired = Math.max(him.needs.tired, 0.8);
      else if (turned && !done()) ((turned = false), r.set('sleeper', 0));
    }
    eyes.forEach((o, i) => {
      o.s += ((voices[i].on() && !done() ? 1 + 0.1 * Math.sin(game.time * 6 + i) : 0.1) - o.s) * (1 - Math.exp(-dt * 7));
      o.node.scale.set(o.s, o.s, 1);
    });
    if (done()) {
      release = Math.min(1, release + dt * 1.35);
      const travel = 1.7 * release * release * (3 - 2 * release);
      for (const { node, side } of bolts) node.position.x = q.at.x + side * travel;
      return;
    }
    let n = 0;
    voices.forEach((o, i) => {
      const on = o.on();
      if (on) n++;
      if (on !== was[i]) {
        was[i] = on;
        fx.burst('ring', o.at, { size: on ? 1 : 2.4, color: on ? 0xf2dca4 : 0x9fb2c8 });
        sound.play(on ? 'bell-mid' : 'bell-low', o.at, { pitch: o.pitch, gain: on ? 0.5 : 0.35 });
      }
    });
    if ((beat -= dt) < 0) {
      beat = 1.1;
      voices.forEach((o, i) => {
        if (!o.on()) return;
        sound.play('bell-low', o.at, { gain: 0.32, pitch: o.pitch * 1.5 });
        fx.burst('ring', o.at, { size: 1.1 + 0.2 * i, color: 0xe9d9a8 });
      });
    }
    // Four at once, and for a breath. Then the door hears itself, and lets go.
    quiet = n ? 0 : quiet + dt;
    if (quiet > 1.4) {
      r.done('#tuned');
      fx.burst('ring', r.p(7.4, 2.15, -14.57), { size: 3.6, color: 0xffcb64 });
      sound.play('bell.unlock', r.mark('sleeper').at);
      game.ui?.toast('Quiet. Somewhere above you a door lets go.', 'good');
      r.item('ha-pocket-tune', r.mark('pocket').at);
    }
  });
  if (done()) r.item('ha-pocket-tune', r.mark('pocket').at);
}
