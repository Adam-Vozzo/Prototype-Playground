/**
 * Something to stand on that goes from stop to stop inside one room: a cage in a shaft, a tread-wheel lift, a ferry. It starts and
 * stops softly, takes whoever stands on it along, comes to meet the hero at the stop they arrive by, and never comes down on anybody.
 */
import * as T from 'three';
import type { Coat, Mason } from '../areas/mason';
import type { Loom } from '../game/game';
import { thing } from '../game/registry';
import type { Entity, Sound, V3 } from '../game/types';
import type { P3, Ride, RideOptions } from './types';

type SoundLoop = ReturnType<NonNullable<Sound['loop']>>;
/** Metres per second, each second: what you can stand through without bending your knees. */
const PULL = 1.6;
const iron: Coat = { tex: 'iron', tint: 0x6a655c },
  plank: Coat = { tex: 'plank', tint: 0x9a8468 };
const v = new T.Vector3();

/** What it needs of the room that has it. */
export interface Host {
  game: Loom;
  m: Mason;
  p(x: number, y: number, z: number): V3;
  add<E extends Entity>(e: E): E;
  get(key: string): number;
  set(key: string, value: number): void;
  every(f: (dt: number) => void): void;
  onEnter(f: (from: string | null) => void): void;
  off(f: () => void): void;
}

export function makeRide(r: Host, o: RideOptions): Ride {
  const { game, m } = r,
    [w, d] = o.size,
    top = o.speed ?? 5,
    pull = o.pull ?? PULL,
    key = 'ride:' + o.id,
    stops = o.stops.map((s): P3 => (Array.isArray(s) ? s : [o.at[0], o.at[1] + s, o.at[2]])),
    spots = stops.map((s) => r.p(...s)),
    yaw = o.yaw ?? 0;
  if (stops.length < 2) throw new Error(`The ride '${o.id}' needs two stops or more`);
  const body = m.part(() => {
    if (o.build) return o.build();
    m.box(0, -0.3, 0, w, 0.3, d, { ...plank, solid: 'wood' });
    for (const s of [-1, 1]) m.box((s * (w - 0.16)) / 2, -0.42, 0, 0.16, 0.2, d, iron);
  }, true);
  const { node, mover } = body;
  m.place(body, ...o.at, yaw);
  let stop = Math.min(stops.length - 1, r.get(key)),
    goal = stop,
    pace = 0,
    held = 0,
    hum: SoundLoop | null = null;
  const at = spots[stop].clone(),
    way = new T.Vector3(),
    // So that a snap to another stop isn't a movement, and throws nobody.
    settle = () => {
      node.position.copy(at);
      mover?.tick(1 / 60);
      mover?.tick(1 / 60);
    },
    ended: ((stop: number) => void)[] = [];
  settle();

  const ride: Ride = {
    node,
    get stop() {
      return stop;
    },
    get goal() {
      return goal;
    },
    get moving() {
      return pace > 0 || goal !== stop;
    },
    locked: false,
    go(to) {
      to = Math.max(0, Math.min(stops.length - 1, to));
      if (ride.locked || (to === goal && ride.moving) || (to === stop && !ride.moving)) return false;
      if (!ride.moving) {
        game.sound.play(o.sounds?.start ?? 'lift.start', at);
        hum ??= game.sound.loop?.(o.sounds?.going ?? 'lift', () => at, { level: 0 }) ?? null;
      }
      goal = to;
      return true;
    },
    spots,
    size: [w, d],
    onStop: (f) => void ended.push(f),
    aboard: (p) => {
      v.copy(p).sub(at).applyAxisAngle(T.Object3D.DEFAULT_UP, -yaw);
      return Math.abs(v.x) < w / 2 + 0.2 && Math.abs(v.z) < d / 2 + 0.2 && v.y > -0.4 && v.y < 2.6;
    },
  };
  /** Somebody underneath while it comes down? */
  const inTheWay = () => {
    if (goal === stop && !pace) return false;
    if (way.y > -0.1) return false;
    for (const e of [game.player as Entity, ...game.things.all]) {
      if (e !== game.player && !e.tags.has('creature')) continue;
      v.copy(e.pos).sub(at).applyAxisAngle(T.Object3D.DEFAULT_UP, -yaw);
      if (Math.abs(v.x) < w / 2 + e.radius && Math.abs(v.z) < d / 2 + e.radius && v.y < -0.5 && v.y + e.height > -0.42 - Math.max(0.5, pace * 0.6)) return true;
    }
    return false;
  };
  r.every((dt) => {
    if (ride.moving) {
      const to = spots[goal],
        left = way.copy(to).sub(at).length();
      if (left > 1e-3) way.divideScalar(left);
      if (inTheWay()) {
        // It hangs there until they have stepped aside, and goes back if they won't.
        pace = 0;
        if (!held) game.sound.play('clink', at, { gain: 0.5, pitch: 0.7 });
        if ((held += dt) > 6) {
          held = 0;
          [goal, stop] = [stop, goal];
        }
      } else {
        held = 0;
        // As fast as can still be stopped in what is left.
        pace = Math.min(top, pace + pull * dt, Math.sqrt(2 * pull * left) + 0.02);
        const go = Math.min(left, pace * dt);
        at.addScaledVector(way, go);
        if (left - go < 2e-3) {
          at.copy(to);
          pace = 0;
          stop = goal;
          r.set(key, stop);
          hum?.stop();
          hum = null;
          game.sound.play(o.sounds?.stop ?? 'lift.stop', at);
          if (ride.aboard(game.player.pos)) game.shake(0.08);
          for (const f of ended) f(stop);
        }
      }
      hum?.level(pace / top);
      node.position.copy(at);
    }
  });
  // It isn't at the bottom when you come in at the top.
  r.onEnter(() => {
    const now = o.meet === 'now';
    if (ride.locked || (ride.moving && !now) || o.meet === false) return;
    const { pos } = game.player,
      near = spots.reduce((best, s, i) => (s.distanceToSquared(pos) < spots[best].distanceToSquared(pos) - 1 ? i : best), stop);
    if ((near === stop && !ride.moving) || ride.aboard(pos)) return;
    // Out of sight it may as well have been there all along.
    if (now || at.distanceTo(pos) > 26) {
      at.copy(spots[near]);
      pace = held = 0;
      hum?.stop();
      hum = null;
      settle();
      r.set(key, (stop = goal = near));
    } else ride.go(near);
  });
  r.off(() => hum?.stop());

  if (o.levers !== false) {
    const say = (i: number) => o.names?.[i] ?? (stops.length === 2 ? (stops[i][1] > stops[1 - i][1] + 1 ? 'Up' : stops[i][1] < stops[1 - i][1] - 1 ? 'Down' : 'Across') : `Stop ${i + 1}`);
    /** A post with a handle. On board it asks for the next stop that way; beside a stop it calls. */
    const lever = (label: () => string, ready: () => boolean, use: () => void) => {
      const part = m.part(() => {
          m.box(0, 0, 0, 0.16, 0.95, 0.16, { ...plank, tint: 0x7c6a54, solid: false });
          m.box(0.16, 0.8, 0, 0.3, 0.07, 0.07, { ...iron, solid: false });
          m.box(0.3, 0.76, 0, 0.09, 0.16, 0.09, { tex: 'plain', tint: 0xb5452f, solid: false });
        }),
        e: Entity = {
          ...thing('lever', part.node, ['interact'], new T.Vector3()),
          radius: 0.3,
          height: 1,
          interact: {
            get label() {
              return label();
            },
            radius: 2,
            ready,
            use: () => {
              tug = 1;
              use();
            },
          },
          update(dt: number) {
            tug = Math.max(0, tug - dt * 1.6);
            part.node.rotation.z = -tug * 0.5;
            part.skin.light(game.light, v.copy(e.pos).setY(e.pos.y + 1), dt);
          },
        };
      let tug = 0;
      return r.add(e);
    };
    const [lx, lz] = o.lever ?? [w / 2 - 0.35, 0],
      next = () => (stops.length === 2 ? 1 - stop : (stop + 1) % stops.length),
      on = lever(
        () => say(next()),
        () => !ride.locked && !ride.moving,
        () => ride.go(next()),
      );
    r.every(() => {
      on.pos.set(lx, 0, lz).applyAxisAngle(T.Object3D.DEFAULT_UP, yaw).add(at);
      on.node.position.copy(on.pos);
      on.node.rotation.y = yaw;
    });
    stops.forEach((s, i) => {
      const c = o.calls?.[i];
      if (!c) return;
      const e = lever(
        () => 'Call it',
        () => !ride.locked && !ride.moving && stop !== i,
        () => ride.go(i),
      );
      e.pos.copy(r.p(...c));
      e.node.position.copy(e.pos);
      e.node.rotation.y = Math.atan2(s[0] - c[0], s[2] - c[2]);
    });
  }
  return ride;
}
