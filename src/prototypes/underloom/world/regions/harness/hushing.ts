/** The Tuning Room: a chord of four holds the Provost's door shut. Each voice of it stops for its own reason, and all four must have stopped at once. */
import * as T from 'three';
import type { Creature } from '../../../fauna/creature';
import type { Entity } from '../../../game/types';
import type { Room } from '../../types';
import { handle, marks, own, SCALE } from './moving';
import { grille } from './grille';
import { boards, deco, k, timber } from './office';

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

  // By hand. Once the damper is on, a toll elsewhere cannot undo it.
  let held = r.get('bell') > 0 || done();
  handle(r, 'hush-bell', bell.clone().setY(r.box.min.y + 0.1), 'Put a hand on it', () => {
    held = true;
    r.set('bell');
    sound.play('hero.toll', bell, { gain: 0.25, pitch: 0.6 });
  }, () => !held, 2.6);

  // The dumb waiter sends up iron-bound spares. They are weights, not an endless supply of lint.
  for (const [i, q] of marks(r, 'crate').entries()) {
    const chest = r.prop('crate', q.at, { yaw: q.yaw });
    r.off(bus.on('break', ({ what }) => {
      if (what !== chest) return;
      const spare = r.prop('crate', [-14, 2.3, 6.25 + i * 2.1], { color: 0x778194 });
      spare.traits = { buoyant: true };
      spare.hit = () => 'clink';
    }));
  }

  // The catches take the first full stroke. Feet, chests and pins all work, in any order.
  const pressed = (at: T.Vector3, R: number, key: string) => {
    let k = 0,
      caught = r.get(key) > 0 || done();
    const latch = () => {
      if (!caught) r.set(key);
      caught = true;
    };
    r.off(
      bus.on('pin', (e) => {
        if (e.kind !== 'stick' || Math.hypot(e.at.x - at.x, e.at.z - at.z) > R) return;
        if (key === 'plate' && e.at.y > at.y + 1) return;
        latch();
      }),
    );
    const on = (e: Entity) => !e.gone && !e.carriedBy && Math.hypot(e.pos.x - at.x, e.pos.z - at.z) < R && Math.abs(e.pos.y - at.y) < 0.8;
    return {
      get down() {
        return caught;
      },
      ease(dt: number) {
        if (!caught && ((p.grounded && on(p)) || game.things.near(at, R + 1).some((e) => e.kind === 'crate' && on(e)))) latch();
        return (k += ((caught ? 1 : 0) - k) * (1 - Math.exp(-dt * 9)));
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
    awake = 0,
    him: Creature | null = null;
  if (!game.save.flags['ha.beadle.dead']) him = (await r.spawn('beadle', q.at, { mood: 'asleep', den: q.at })) as Creature;
  if (him) {
    him.yaw = q.yaw;
    const c = him;
    const bunk = handle(r, 'hush-sleeper', q.at.clone().setY(q.at.y + 0.1), 'Turn him on his side', () => {
      turned = true;
      r.set('sleeper');
      sound.play('beadle.idle', c.pos, { gain: 0.6, pitch: 0.8 });
    }, () => !turned && c.asleep && !c.dead && !c.gone, 3);
    // Lay the dozing figure along the mattress after the walking pose is applied.
    bunk.update = (dt) => {
      if (!c.asleep || c.dead || c.gone || c.pos.distanceTo(q.at) > 2.4) return;
      c.needs.tired = Math.max(c.needs.tired, 0.8);
      roll += ((turned ? 1 : 0) - roll) * (1 - Math.exp(-dt * 3));
      c.node.rotation.set(0, (1 - roll) * 1.5, 1.68 - roll * 0.21, 'ZXY');
      c.node.position.copy(c.pos).y += 0.42;
    };
  }

  const voices: Voice[] = [
    { at: bell, pitch: SCALE[0], on: () => !held, title: 'A Bell, Humming', text: 'Nobody has struck it. It has been going since the last time somebody did, out of politeness. A hand would stop it.' },
    { at: string, pitch: SCALE[1], on: () => !pedal.down, title: 'A Long String', text: 'Floor to roof, and humming all the way. The little pedal is worn as smooth as a spoon.' },
    { at: plate, pitch: SCALE[2] * 1.0, on: () => !slab.down, title: 'A Loose Plate', text: 'One slab of the floor sits badly in its bed and buzzes. It stops if somebody stands on it.' },
    { at: q.at.clone().setY(q.at.y + 1), pitch: SCALE[3], on: () => !!him && !him.dead && !him.gone && !turned, title: 'A Beadle, Asleep', text: 'He hums on his back and stops on his side. Everybody in the office knows it, and nobody has written it down.' },
  ];
  const pages = voices.map((o, i) => r.read('ha-hum-' + i, o.at.clone().setY(o.at.y - 0.4), { title: o.title, sort: 'ONE OF FOUR', tone: 'use', text: o.text }, 0.9));
  // Each catch keeps its stroke, so the thread can go straight on to the next voice.
  const places = [
    { id: 'bell', at: bell.clone().setY(r.box.min.y + 0.1), wide: 0.9, high: 1.4 },
    { id: 'string', at: pedalAt, wide: 0.85, high: 0.8 },
    { id: 'plate', at: slabAt, wide: 1.6, high: 0.8 },
    { id: 'beadle', at: q.at, wide: 0.8, high: 0.9 },
  ];
  r.todo(() => done() ? [] : places.filter((_, i) => voices[i].on()));
  const move = grille(r, done());
  let beat = 0,
    quiet = 0;
  const was = voices.map((o) => o.on());
  r.every((dt) => {
    lever.node.position.y = pedalAt.y - 0.22 * pedal.ease(dt);
    loose.node.position.y = slabAt.y - 0.08 * slab.ease(dt);
    // An empty bunk cannot hum, even if its occupant falls asleep somewhere else.
    // A newly spawned Beadle chooses sleep on his first turn. Give him that turn.
    awake = him?.asleep ? 0 : awake + dt;
    if (!turned && (!him || him.dead || him.gone || awake > 1 || him.pos.distanceTo(q.at) > 2.4)) {
      turned = true;
      r.set('sleeper');
    }
    if (!him || him.dead || him.gone || awake > 1 || him.pos.distanceTo(q.at) > 2.4) pages[3].gone = true;
    move(dt, was, done());
    if (done()) return;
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
      const gate = r.mark('grille').at;
      fx.burst('ring', gate, { size: 3.6, color: 0xffcb64 });
      sound.play('bell.unlock', p.pos);
      sound.play('door.shutter-up', gate);
      r.item('ha-pocket-tune', r.mark('pocket').at);
    }
  });
  if (done()) r.item('ha-pocket-tune', r.mark('pocket').at);
}
