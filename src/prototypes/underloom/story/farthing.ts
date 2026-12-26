/** Farthing goes ahead, stops, looks round, and taps a foot. Never far enough to lose you, never close enough to be thanked. */
import type { Entity, V3 } from '../game/types';
import type { Place } from './people';

const HOP = 0.34; // seconds in the air
const STRIDE = 1.15; // metres a hop, about
/** `hold`: a scene has them, and they stand where it puts them. */
type Acts = Entity & { play?(act: string, seconds?: number): void; hold?: boolean };

/** Takes `e` along `route` as the hero catches up. With nowhere to go they stand where they are and look at you. */
export function lead(room: Place, e: Entity, route: V3[]) {
  const { game } = room,
    f = game.save.flags,
    key = `farthing.${room.id}`,
    act = (name: string, s?: number) => (e as Acts).play?.(name, s);
  let next = Math.min(f[key] ?? 0, route.length),
    hop = 0,
    bored = 0,
    rest = 0;
  const from = e.pos.clone(),
    to = e.pos.clone();
  if (next) from.copy(to.copy(e.pos.copy(route[next - 1])));
  const tick = e.update.bind(e);
  e.update = (dt, g) => {
    const hero = g.player,
      far = Math.hypot(hero.pos.x - e.pos.x, hero.pos.z - e.pos.z);
    if ((e as Acts).hold) hop = 0;
    else if (hop > 0) {
      hop = Math.max(0, hop - dt);
      const k = 1 - hop / HOP;
      e.pos.lerpVectors(from, to, k);
      e.pos.y += Math.sin(k * Math.PI) * 0.42;
      if (!hop) {
        rest = 0.05;
        g.sound.play('step-nib', e.pos, { gain: 0.5 });
      }
    } else if ((rest -= dt) <= 0 && next < route.length) {
      const goal = route[next],
        left = goal.distanceTo(e.pos);
      if (left < 0.15) {
        // Arrived. Wait here until they are nearly caught up with.
        if (far < 5.5) {
          next++;
          f[key] = next;
          bored = 0;
        }
      } else if (far < 14) {
        from.copy(e.pos);
        const stride = Math.min(left, STRIDE);
        to.copy(goal).sub(from).multiplyScalar(stride / left).add(from);
        e.yaw = Math.atan2(to.x - from.x, to.z - from.z);
        hop = HOP;
      }
    }
    if (hop <= 0) {
      const face = Math.atan2(hero.pos.x - e.pos.x, hero.pos.z - e.pos.z),
        d = Math.atan2(Math.sin(face - e.yaw), Math.cos(face - e.yaw));
      e.yaw += d * Math.min(1, dt * 7);
      bored += dt;
      if (bored > 5) {
        bored = -4 - Math.random() * 5;
        act('tap', 1.6);
        g.sound.play('talk-farthing', e.pos, { gain: 0.7, pitch: 0.9 + Math.random() * 0.1 });
      }
    }
    tick(dt, g);
  };
}
