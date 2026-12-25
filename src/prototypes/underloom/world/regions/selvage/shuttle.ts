/**
 * The shuttle (docs/underloom/world.md §6). After `#treadler` it comes in at the Berth, on time. You step aboard, turn the dial to one of its
 * stops, push the handle, and go up the track into the light with the valley in the windows. After `#row` it goes by itself, one stop a Beat.
 *
 * A room where it stops puts up its post: `shuttleStop(room, [x, y, z], yaw)` in its `live`. Ringing there brings you back to the Berth.
 */
import * as T from 'three';
import type { Coat, P } from '../../../areas/mason';
import { thing } from '../../../game/registry';
import type { Entity } from '../../../game/types';
import type { P3, Room } from '../../types';
import { beam, deco } from './kit';
import { STEEP, TRACK } from './berth';
import { green, iron, timber } from './bits';

export const stops: { room: string; name: string }[] = [
  { room: 'thrums.fringe', name: 'the Fringe' },
  { room: 'creel.counting', name: 'the Counting House' },
  { room: 'dye.mixing', name: 'the Mixing Floor' },
  { room: 'moth.moonroom', name: 'the Moon Room' },
  { room: 'harness.moorhead', name: 'the Mooring Head' },
];
const brass: Coat = { tex: 'iron', tint: 0xc09a58, solid: false, cell: 9 };
/** Where it stands at the stage, and where it is gone from sight. */
const HERE = -6.9,
  GONE = 10.6,
  /** From the rails to its floor. */
  LIFT = 1.1;

/** Its floor when it is at z: it swings level in its cradle, whatever the track does. */
function pose(z: number) {
  const u = (z - TRACK.bend) / 0.55,
    bent = 1 / (1 + Math.exp(-u));
  return { y: TRACK.low + LIFT + STEEP * 0.55 * Math.log(1 + Math.exp(u)) + bent * LIFT * (Math.hypot(1, STEEP) - 1), pitch: -Math.atan(STEEP) * bent };
}

/** The cabin: half walls, glass above, open on the side the stage is. Floor at y 0. */
function cabin(r: Room) {
  const { m } = r,
    [w, d, h] = [2.1, 3.2, 2.35],
    wood: Coat = { ...timber, tint: 0x9c7450, cell: 9 },
    paint: Coat = { ...wood, tint: green };
  m.box(0, -0.12, 0, w, 0.12, d, wood);
  m.box(0, h, 0, w + 0.3, 0.1, d + 0.4, { ...paint, tint: 0xb0553c });
  for (const s of [-1, 1]) {
    for (const z of [-1, 1]) m.box((s * (w - 0.1)) / 2, 0, (z * (d - 0.1)) / 2, 0.1, h, 0.1, wood, 'tb');
    m.box(0, 0, (s * (d - 0.08)) / 2, w - 0.2, 0.85, 0.08, paint, 'b');
    m.box(0, 0.85, (s * (d - 0.14)) / 2, w - 0.2, 0.06, 0.16, deco({ ...wood, tint: 0xc4a070 }));
    m.clip(0, 0.9, (s * d) / 2, w, h - 0.9, 0.06, 'glass');
  }
  m.box((w - 0.08) / 2, 0, 0, 0.08, 0.85, d - 0.2, paint, 'b');
  m.box((w - 0.14) / 2, 0.85, 0, 0.16, 0.06, d - 0.2, deco({ ...wood, tint: 0xc4a070 }));
  m.clip(w / 2, 0.9, 0, 0.06, h - 0.9, d, 'glass');
  // The bench along the window. Five have sat on it, and the middle one was small.
  m.box(0.72, 0.4, 0, 0.44, 0.07, 2.3, { ...wood, tint: 0xb0946e });
  for (const z of [-1, 1]) m.box(0.72, 0, z, 0.36, 0.4, 0.07, deco(wood), 'tb');
  // Straps to hold.
  for (const z of [-0.8, 0, 0.8]) m.bar([-0.35, h, z], [-0.35, h - 0.42, z], 0.018, deco({ tex: 'cloth', tint: 0xb04a34 }), 3);
}
/** What it swings in: a weaver's shuttle, two long sides coming to a point at each end, on wheels. */
function cradle(r: Room) {
  const { m } = r,
    wood: Coat = { ...timber, tint: 0xb48a58, solid: false, cell: 9 };
  for (const s of [-1, 1]) {
    const pts: P[] = [[s * 0.12, -0.28, -3.3], [s * 1.02, -0.3, -2], [s * 1.32, -0.3, -0.7], [s * 1.32, -0.3, 0.7], [s * 1.02, -0.3, 2], [s * 0.12, -0.28, 3.3]];
    for (let i = 1; i < pts.length; i++) beam(m, pts[i - 1], pts[i], 0.14, 0.46, wood);
    m.bar([s * 1.24, 0, 0], [s * 1.42, 0, 0], 0.16, brass, 8);
    m.bar([0, -0.28, s * 3.2], [0, -0.28, s * 3.6], 0.17, brass, 7, 0.03);
    for (const z of [-2.2, 2.2]) m.bar([s * 0.72, -0.72, z], [s * 0.88, -0.72, z], 0.3, { ...iron, solid: false, cell: 9 }, 9);
  }
  for (const z of [-2.2, 2.2]) {
    m.bar([-0.95, -0.72, z], [0.95, -0.72, z], 0.06, { ...iron, solid: false, cell: 9 }, 5);
    for (const s of [-0.8, 0.8]) m.bar([s, -0.72, z], [s, -0.4, z], 0.05, { ...iron, solid: false, cell: 9 }, 4);
  }
}

/** Everything about it at the Berth. */
export function shuttle(r: Room) {
  const { game, m } = r,
    body = m.part(() => cabin(r), true),
    low = m.part(() => cradle(r));
  m.place(body, TRACK.x, 0, HERE);
  m.place(low, TRACK.x, 0, HERE);
  const flags = game.save.flags,
    first = !r.get('came');
  let z = first ? GONE : HERE,
    speed = 0,
    /** -1 coming in, 1 going out, 0 standing. */
    way = first ? -1 : 0,
    ringing = 0,
    beat = game.cycle.phase,
    leaving = false,
    next = Math.max(0, Math.min(stops.length - 1, flags['shuttle.next'] ?? 0));
  const at = (dx: number, y: number, dz: number) => r.p(TRACK.x + dx, pose(z).y + y, z + dz),
    aboard = () => {
      const p = game.player.pos.clone().sub(at(0, 0, 0));
      return Math.abs(p.x) < 1.15 && Math.abs(p.z) < 1.7 && p.y > -0.3 && p.y < 2.3;
    },
    put = () => {
      const { y, pitch } = pose(z);
      body.node.position.copy(r.p(TRACK.x, y, z));
      low.node.position.copy(body.node.position);
      low.node.rotation.x = pitch;
    },
    hum = game.sound.loop?.('lift', () => body.node.position, { level: 0 });
  r.off(() => hum?.stop());
  put();
  const go = () => {
    if (way || leaving) return;
    way = 1;
    game.sound.play('shuttle.leave', at(0, 1, 0));
    game.save.flags['shuttle.next'] = (next + 1) % stops.length;
  };
  const post = (dz: number, build: () => void, label: () => string, use: () => void) => {
    const part = m.part(build),
      e: Entity = {
        ...thing('lever', part.node, ['interact'], new T.Vector3()),
        radius: 0.25,
        height: 1.2,
        interact: { get label() { return label(); }, radius: 1.15, ready: () => !way && !leaving && aboard(), use },
        update(dt: number) {
          e.pos.copy(at(0.1, 0, dz));
          part.node.position.copy(e.pos);
          part.skin.light(game.light, e.pos.clone().setY(e.pos.y + 1), dt);
        },
      };
    r.add(e);
    return part.node;
  };
  // The dial says where; the handle goes there.
  const hand = new T.Group();
  const dial = post(-1.25, () => {
    m.box(0, 0, 0, 0.12, 0.95, 0.12, deco({ ...timber, tint: 0x7c5c3e }));
    m.bar([0, 1.05, 0.02], [0, 1.05, 0.12], 0.25, brass, 10);
    for (let i = 0; i < stops.length; i++) {
      const a = ((i - 2) * Math.PI) / 5;
      m.bar([Math.sin(a) * 0.18, 1.05 + Math.cos(a) * 0.18, 0.11], [Math.sin(a) * 0.18, 1.05 + Math.cos(a) * 0.18, 0.14], 0.03, { ...brass, tint: 0xf0e2c0 }, 6);
    }
  }, () => `Turn the dial from ${stops[next].name}`, () => {
    next = (next + 1) % stops.length;
    game.sound.play('clink', at(0, 1, -1.2), { pitch: 1.3 + next * 0.08, gain: 0.5 });
    game.ui.toast(`Next stop, ${stops[next].name}`);
  });
  const needle = m.part(() => m.box(0, 0, 0.15, 0.035, 0.16, 0.02, deco({ ...iron, tint: 0x8a2f22 })));
  hand.position.set(0, 1.05, 0);
  hand.add(needle.node);
  dial.add(hand);
  post(1.2, () => {
    m.box(0, 0, 0, 0.14, 0.8, 0.14, deco({ ...timber, tint: 0x7c5c3e }));
    m.bar([0, 0.78, 0], [0, 1.18, -0.16], 0.03, brass, 5);
    m.bar([0, 1.14, -0.15], [0, 1.24, -0.19], 0.06, deco({ ...timber, tint: 0xb04a34 }), 7);
  }, () => `Go to ${stops[next].name}`, go);
  r.add<Entity>({
    ...thing('shuttle', new T.Object3D(), [], r.p(TRACK.x, 1.2, HERE)),
    radius: 1.6,
    height: 2,
    scan: () => ({ id: 'se-shuttle', kind: 'shuttle', title: 'The Shuttle', sort: 'ON TIME', tone: 'lore' as const, text: 'Two points, one cabin, five straps. It was due at ten past, eleven generations ago. The driver’s stool has a cushion on it, still plumped.', facts: ['Free', 'It swings level whatever the track does'] }),
    update(this: Entity) { this.pos.copy(body.node.position).y += 1; },
  });
  if (way < 0) {
    r.set('came');
    game.sound.play('shuttle.arrive', at(0, 0, 0));
  }

  r.every((dt) => {
    const was = beat;
    beat = game.cycle.phase;
    // After the row it keeps its own hours: one stop to a Beat, whoever is aboard.
    if (r.flag('#row') && was === 'beat' && beat !== 'beat' && aboard()) ringing = 2.2;
    if (ringing > 0 && (ringing -= dt) <= 0) go();
    hand.rotation.z += (-((next - 2) * Math.PI) / 5 - hand.rotation.z) * Math.min(1, dt * 9);
    if (!way) return;
    const goal = way > 0 ? GONE : HERE,
      left = Math.abs(goal - z);
    // It waits, once it has shut, for anybody standing on the rails in front of it.
    speed = Math.min(3.4, speed + dt * 1.1, way < 0 ? Math.sqrt(2 * 1.2 * left) + 0.05 : 9);
    const p = game.player.pos.clone().sub(at(0, 0, 0));
    if (!aboard() && way < 0 && Math.abs(p.x) < 1.6 && p.z < 0 && p.z > -4.5 && Math.abs(p.y) < 3 + -p.z) speed = 0;
    // Metres along the track, not along the ground.
    const step = (speed * dt) / Math.hypot(1, z > TRACK.bend ? STEEP : 0);
    z += Math.sign(goal - z) * Math.min(left, step);
    put();
    hum?.level(speed / 3.4);
    if (way > 0 && z > GONE - 3.4 && !leaving && aboard()) {
      leaving = true;
      const to = stops[next];
      void game.go('world', to.room, { seconds: 1.4 }).then(() => {
        leaving = false;
        z = HERE;
        way = speed = 0;
        next = (next + 1) % stops.length;
        put();
      });
    }
    if (left > step) return;
    speed = 0;
    hum?.level(0);
    if (way < 0) game.sound.play('lift.stop', at(0, 0, 0));
    // Nobody stayed on: it's back before you have finished waving.
    way = way > 0 && !leaving ? -1 : 0;
  });
}

/** Its post at one of the other stops, with a bell on it. Nothing at all before `#treadler`. */
export function shuttleStop(r: Room, at: P3, yaw = 0) {
  if (!r.flag('#treadler')) return;
  const { game, m } = r,
    part = m.part(() => {
      m.box(0, 0, 0, 0.5, 0.16, 0.5, { tex: 'iron', tint: 0x4a4540, solid: 'metal', cell: 9 }, 'b');
      m.box(0, 0, 0, 0.14, 2.7, 0.14, { ...timber, tint: green, cell: 9 }, 'b');
      for (const s of [-1, 1]) m.poly([[s * 0.95, 2.45, s * 0.05], [s * 0.5, 2.68, s * 0.05], [-s * 0.5, 2.68, s * 0.05], [-s * 0.95, 2.45, s * 0.05], [-s * 0.5, 2.22, s * 0.05], [s * 0.5, 2.22, s * 0.05]].slice().reverse() as P[], deco({ ...timber, tint: 0xb48a58 }));
      m.lathe(0.36, 1.5, 0, [[0, 0.15], [0.05, 0.12], [0.16, 0.09], [0.22, 0.02]], 8, brass);
      m.bar([0, 1.74, 0], [0.38, 1.74, 0], 0.03, { ...iron, solid: false, cell: 9 }, 4);
    }, true);
  m.place(part, ...at, yaw);
  const e: Entity = {
    ...thing('bell-pull', part.node, ['interact'], r.p(...at)),
    radius: 0.4,
    height: 2.6,
    interact: {
      label: 'Ring for the shuttle',
      radius: 1.7,
      use: () => {
        game.sound.play('shuttle.arrive', e.pos);
        void game.go('world', 'selvage.berth:shuttle', { seconds: 1.4 });
      },
    },
    scan: () => ({ id: 'se-stop', kind: 'stop', title: 'Shuttle Stop', sort: 'IN SERVICE', tone: 'use' as const, text: 'A post, a bell, and a patch of ground worn by feet that gave up and walked.' }),
    update() {},
  };
  r.add(e);
}
