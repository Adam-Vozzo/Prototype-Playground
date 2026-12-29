/**
 * The shuttle (docs/underloom/world.md §6). After the first stay it comes in at the Berth, on time. You step aboard, turn the dial to one of its
 * stops, push the handle, and go up the track into the light with the valley in the windows.
 *
 * A room where it stops puts up its post (./stop.ts), and one gets off beside it. Ringing there brings one back to the Berth.
 */
import * as T from 'three';
import type { P } from '../../../areas/mason';
import { thing } from '../../../game/registry';
import type { Entity } from '../../../game/types';
import type { Room } from '../../types';
import { beam, deco, sign } from './kit';
import { arrivals, board, journey } from './stop';
import { railAt, STEEP, TRACK } from './berth';
import { iron, timber } from './bits';
import { brass, cabin, cradle, dialFace, handle, pointer } from './car';
import { timetable } from './timetable';

/** Where it stands at the stage, and where it is gone from sight. */
const HERE = -6.9,
  GONE = 17.2,
  /** From the rails to its floor. */
  LIFT = 1.1;

/** Its floor when it is at z: it swings level in its cradle, whatever the track does. */
function pose(z: number) {
  const u = (z - TRACK.bend) / 0.55,
    bent = 1 / (1 + Math.exp(-u));
  return { y: TRACK.low + LIFT + STEEP * 0.55 * Math.log(1 + Math.exp(u)) + bent * LIFT * (Math.hypot(1, STEEP) - 1), pitch: -Math.atan(STEEP) * bent };
}

/** The line goes on even before the first train runs. */
function straight(r: Room) {
  const { m } = r;
  // The last straight recedes into the sky. Beyond the last fixed hoop, run the sleepers
  // and the hoops past the window instead of taking the player outside the room.
  const end = railAt(TRACK.to),
    road = m.part(() => {
      for (const a of [-0.8, 0.8]) {
        beam(m, [a, 0, 0], [a, 90 * STEEP, 90], 0.18, 0.28, deco(iron));
        beam(m, [a, 0.14, 0], [a, 90 * STEEP + 0.14, 90], 0.09, 0.03, { ...brass, tint: 0xffe2ab, glow: 0.7 });
      }
    });
  m.place(road, end.x, TRACK.low + STEEP * (TRACK.to - TRACK.bend), end.z, end.yaw);
  const span = m.part(() => {
    for (let i = 0; i < 7; i++) m.box(0, i * STEEP - 0.4, i, 2.7, 0.24, 0.36, deco(timber));
    const point = (j: number): P => [2 * Math.cos(j * Math.PI / 10), 2.8 + 2 * Math.sin(j * Math.PI / 10), 0];
    for (let i = 0; i < 10; i++) m.bar(point(i), point(i + 1), 0.08, brass, 5);
    for (const side of [-2, 2]) m.bar([side, -0.54, 0], [side, 2.8, 0], 0.08, brass, 5);
    m.box(0, -0.59, 0, 4.3, 0.22, 0.36, deco(timber));
    m.lathe(0, 4.24, 0, [[0, 0.1], [0.28, 0.21], [0.55, 0.08]], 8, { ...brass, tint: 0xffefba, glow: 2 });
  });
  m.place(span, 0, 0, 0, end.yaw);
  const spans = [span.node];
  for (let i = 1; i < 12; i++) {
    const copy = span.node.clone();
    m.group.add(copy);
    spans.push(copy);
  }
  const spin = (run: number) => spans.forEach((span, i) => {
    const d = i * 7 + 0.6 - run % 7;
    span.position.copy(r.p(end.x + d, TRACK.low + STEEP * (TRACK.to + d - TRACK.bend), end.z));
  });
  spin(0);
  return spin;
}

/** Everything about it at the Berth. */
export async function shuttle(r: Room) {
  const spin = straight(r);
  const stops = timetable(r.flag);
  // The same enamel as the bells at the other end, facing the walk from town.
  const name = board('Shuttle'), plate = r.m.part(() => {
    for (const angle of [0, Math.PI]) sign(r.m, 0, 0, 0, 4.8, 1.35, angle, { tex: name, tint: 0xfffbe8, glow: 0.62 });
  });
  r.m.place(plate, -6.95, 3.26, -4.58, 0);
  if (!stops.length) return;
  await r.breath();
  const { game, m } = r,
    body = m.part(() => cabin(m), true),
    low = m.part(() => cradle(m));
  m.place(body, TRACK.x, 0, HERE);
  m.place(low, TRACK.x, 0, HERE);
  const flags = game.save.flags,
    first = !r.get('came');
  let z = first ? GONE : HERE,
    speed = 0,
    coming = first,
    riding = false,
    next = Math.max(0, Math.min(stops.length - 1, flags['shuttle.next'] ?? 0));
  const at = (dx: number, y: number, dz: number) => {
      const a = railAt(z, dx, dz);
      return r.p(a.x, pose(z).y + y, a.z);
    },
    aboard = () => {
      const p = game.player.pos.clone().sub(at(0, 0, 0));
      return Math.abs(p.x) < 1.15 && Math.abs(p.z) < 1.7 && p.y > -0.3 && p.y < 2.3;
    },
    put = () => {
      const { y, pitch } = pose(z), a = railAt(z);
      body.node.position.copy(r.p(a.x, y, a.z));
      body.node.rotation.y = a.yaw;
      low.node.position.copy(body.node.position);
      low.node.rotation.set(pitch, a.yaw, 0, 'YXZ');
    },
    hum = game.sound.loop?.('lift', () => body.node.position, { level: 0 });
  r.off(() => hum?.stop());
  put();

  const home = () => {
    riding = coming = false;
    speed = 0;
    z = HERE;
    hum?.level(0);
    body.skin.uniforms.uTint.value.setRGB(1, 1, 1);
    put();
    spin(0);
  };
  const go = () => {
    if (coming || riding) return;
    journey(game, stops[next].room, (s) => {
      riding = true;
      game.sound.play('shuttle.leave', at(0, 1, 0));
      flags['shuttle.next'] = (next + 1) % stops.length;
      const stop = s.every((_, t) => {
        const run = HERE + 1.48 * Math.min(t, 4) ** 2 + Math.max(0, t - 4) * 11.84;
        z = Math.min(GONE, run);
        put();
        const beyond = Math.max(0, run - GONE);
        spin(beyond);
        const light = T.MathUtils.smoothstep(z, 10, GONE) * (0.65 + 0.35 * Math.cos((beyond - 1.4) * Math.PI * 2 / 7));
        body.skin.uniforms.uTint.value.setRGB(1 + light, 1 + 0.65 * light, 1 + 0.32 * light);
        hum?.level(Math.min(1, t / 3));
        const up = T.MathUtils.smoothstep(z, TRACK.bend - 2.4, TRACK.bend + 0.5);
        void s.shot(at(-0.48, 1.38, 0.69), at(-0.18 + Math.sin(railAt(z).yaw * 2), 1.26 + up * 2.2, 5), { fov: 74 });
      });
      const off = game.bus.on('area', () => {
        stop();
        home();
        next = flags['shuttle.next'];
      });
      s.finally(() => { off(); home(); });
      return 3.92;
    });
  };
  // The same car runs down to the quay on the return. Slow to rest beside the white line.
  arrivals.set(game.area, (s) => {
    home();
    if (s.skipped) return 0;
    riding = true;
    const spawn = game.area.spawns.shuttle;
    const roll = (t: number) => {
      const k = Math.max(0, 1 - t / 3.1);
      z = HERE + (GONE - HERE) * k * k;
      put();
      hum?.level(k);
      const step = T.MathUtils.smoothstep(t, 2.95, 3.65);
      void s.shot(at(-0.59 - 2.6 * step, 1.56 - step * 0.2, -0.34), at(-1.3 - (1 - k) * 4 - step * 3, 1.18 - 1.7 * T.MathUtils.smoothstep(z, -5, -2), -4.8), { fov: 74 });
    };
    roll(0);
    game.player.place(at(0, 0.03, 0), railAt(z).yaw + Math.PI);
    game.sound.play('shuttle.arrive', at(0, 1, 0));
    s.every((_, t) => roll(t));
    s.finally(() => {
      home();
      if (game.world?.here?.id === 'selvage.berth') {
        game.player.place(spawn.pos, spawn.yaw);
        game.rigging.yaw = spawn.yaw;
      }
    });
    return 3.55;
  });
  const post = (dz: number, build: () => void, label: () => string, use: () => void) => {
    const part = m.part(build),
      e: Entity = {
        ...thing('lever', part.node, ['interact'], new T.Vector3()),
        radius: 0.25,
        height: 1.2,
        interact: { get label() { return label(); }, radius: 1.15, ready: () => !coming && !riding && aboard(), use },
        update(dt: number) {
          e.pos.copy(at(0.1, 0, dz));
          part.node.position.copy(e.pos);
          part.node.rotation.y = railAt(z).yaw;
          part.skin.light(game.light, e.pos.clone().setY(e.pos.y + 1), dt);
        },
      };
    r.add(e);
    return part.node;
  };
  // The dial says where; the handle goes there.
  const hand = new T.Group();
  const dial = post(-1.25, () => dialFace(m, stops.length), () => `Turn the dial from ${stops[next].name}`, () => {
    next = (next + 1) % stops.length;
    game.sound.play('clink', at(0, 1, -1.2), { pitch: 1.3 + next * 0.08, gain: 0.5 });
    game.ui.toast(`Next stop, ${stops[next].name}`);
  });
  const needle = m.part(() => pointer(m));
  hand.position.set(0, 1.05, 0);
  hand.add(needle.node);
  dial.add(hand);
  post(1.2, () => handle(m), () => `Go to ${stops[next].name}`, go);
  r.add<Entity>({
    ...thing('shuttle', new T.Object3D(), [], r.p(TRACK.x, 1.2, HERE)),
    radius: 1.6,
    height: 2,
    scan: () => ({ id: 'se-shuttle', kind: 'shuttle', title: 'The Shuttle', sort: 'ON TIME', tone: 'lore' as const, text: 'Two points, one cabin, five straps. It was due at ten past, eleven generations ago. The driver’s stool has a cushion on it, still plumped.', facts: ['Free', 'It swings level whatever the track does'] }),
    update(this: Entity) { this.pos.copy(body.node.position).y += 1; },
  });
  if (coming) {
    r.set('came');
    game.sound.play('shuttle.arrive', at(0, 0, 0));
  }

  r.every((dt) => {
    hand.rotation.z += (-((next - 2) * Math.PI) / 5 - hand.rotation.z) * Math.min(1, dt * 9);
    if (!coming) return;
    const left = z - HERE;
    speed = Math.min(6, speed + dt * 2, Math.sqrt(2 * 2.4 * left) + 0.05);
    const p = game.player.pos.clone().sub(at(0, 0, 0));
    if (!aboard() && Math.abs(p.x) < 1.6 && p.z < 0 && p.z > -4.5 && Math.abs(p.y) < 3 - p.z) speed = 0;
    const step = (speed * dt) / Math.hypot(1, z > TRACK.bend ? STEEP : 0);
    z -= Math.min(left, step);
    put();
    hum?.level(speed / 6);
    if (left <= step) {
      home();
      game.sound.play('lift.stop', at(0, 0, 0));
    }
  });
}
