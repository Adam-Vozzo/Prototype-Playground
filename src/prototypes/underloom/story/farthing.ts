/** Farthing goes ahead, stops, looks round, and taps a foot. Never far enough to lose you, never close enough to be thanked. And there is one of them. */
import { root } from '../game/bus';
import type { Entity, V3 } from '../game/types';
import type { Room } from '../world/types';
import type { Place } from './people';

const HOP = 0.34; // seconds in the air
const STRIDE = 1.15; // metres a hop, about
/** `hold`: a scene has them, and they stand where it puts them. */
type Acts = Entity & { play?(act: string, seconds?: number): void; hold?: boolean };

/** Where they are, in all the world: every room of their way has somewhere for them to stand, and more than one of those is in sight at once. */
interface Led {
  room: string;
  e: Entity;
  /** At the end of their way through it, with the hero at hand: whoever's room is next may have them. */
  done: boolean;
  /** The hero has been in the same room with them, near enough to know. */
  met: boolean;
}
const led = new WeakMap<object, Led>();
/** How far they have got in a room, as an index of their way through it. */
const reached = (room: Place, last: number) => Math.min(room.game.save.flags[`farthing.${room.id}`] ?? 0, last);

/**
 * Whether they may be in `room` now, on `way` through it: 'here', at the spot they had got to, as if they had been there all along; or
 * from a point of the world, out of the last room with a hop, or in at the door behind you when you ran on ahead of them. `seen`: could you see
 * somebody standing there?
 */
export function follows(room: Place, way: V3[], seen: (at: V3) => boolean): 'here' | V3 | null {
  const h = led.get(root(room.game)),
    here = room.game.world?.here,
    { player } = room.game,
    spot = way[reached(room, way.length - 1)];
  if (h?.room === room.id && !h.e.gone) return 'here';
  if (!h || h.e.gone) return !here || here.id === room.id ? 'here' : null;
  if (h.done && h.e.pos.distanceTo(way[0]) < 16) return h.e.pos.clone();
  if (here?.id !== room.id) return null;
  if (!h.met) return 'here';
  if (seen(h.e.pos)) return null;
  // Sent on through the door just now: they don't come back for somebody who is still standing at it.
  if (!seen(spot) && spot.distanceTo(player.pos) > 12) return 'here';
  const [door] = Object.values((room as Partial<Room>).doors ?? {})
      .map((d) => room.p(...d.at))
      .sort((a, b) => a.distanceTo(player.pos) - b.distanceTo(player.pos));
  return door && door.distanceTo(player.pos) > 2 && !seen(door) ? door : null;
}

/**
 * Takes `e` along `route` as the hero catches up. With nowhere to go they stand where they are and look at you. `go(i)`: may they go on to the
 * i-th place of it yet? `from`: where they come from to begin with.
 */
export function lead(room: Place, e: Entity, route: V3[], { from: start, go }: { from?: V3; go?(i: number): boolean } = {}) {
  const { game } = room,
    f = game.save.flags,
    key = `farthing.${room.id}`,
    act = (name: string, s?: number) => (e as Acts).play?.(name, s),
    way = [e.pos.clone(), ...route],
    me: Led = { room: room.id, e, done: false, met: !!start },
    last = led.get(root(game));
  // The one there was goes in the same moment.
  if (last && last.e !== e) last.e.gone = true;
  led.set(root(game), me);
  // A room that has been taken down is not to be kept for its guide's sake.
  room.off(() => void (led.get(root(game)) === me && led.delete(root(game))));
  // From outside they go to whatever part of the way is nearest, and on from there.
  let at = start ? way.reduce((n, p, i) => (p.distanceTo(start) < way[n].distanceTo(start) ? i : n), 0) : reached(room, route.length),
    /** Told to wait; and told to go, which they do whether the hero is there or not. */
    word: '' | 'wait' | 'go' = '',
    /** Somebody is talking to them. */
    spoken = false,
    hop = 0,
    air = HOP,
    high = 0.42,
    bored = 0,
    rest = 0;
  e.pos.copy(start ?? way[at]);
  const from = e.pos.clone(),
    to = e.pos.clone(),
    probe = e.pos.clone();
  /** The next hop: a stride along the floor, whatever it does; hand over hand where it goes straight up; and where there is no floor, across. */
  const spring = (goal: V3) => {
    from.copy(e.pos);
    const [dx, dy, dz] = [goal.x - from.x, goal.y - from.y, goal.z - from.z],
      flat = Math.hypot(dx, dz),
      left = goal.distanceTo(from);
    air = HOP;
    high = 0.42;
    if (Math.abs(dy) > 2 * flat && left > 1.8) {
      to.copy(goal).sub(from).multiplyScalar(STRIDE / left).add(from);
      high = 0.12;
      return;
    }
    to.copy(goal);
    if (left <= STRIDE) return;
    const k = Math.min(1, STRIDE / Math.max(flat, 0.01));
    probe.set(from.x + dx * k, from.y, from.z + dz * k);
    const floor = flat > STRIDE ? game.solids.ground(probe, 0.08, 1.45, 1.3) : null;
    if (floor) {
      to.set(probe.x, floor.y, probe.z);
      high += Math.max(0, floor.y - from.y) * 0.4;
      return;
    }
    air = Math.min(1.5, HOP + left * 0.085);
    high = 0.5 + left * 0.13;
  };
  /** Spoken to, they stay for it; and from halfway up a rope they come down again, to the last place of theirs that is level with whoever is speaking. */
  const heed = (hero: V3) => {
    const floor = game.solids.ground(e.pos, 0.08, 0.3, 0.5);
    if (Math.abs(hero.y - e.pos.y) < 1.3 && floor && Math.abs(floor.y - e.pos.y) < 0.15) return false;
    for (let i = at; i >= 0; i--) {
      if (Math.abs(hero.y - way[i].y) > 1.3 || way[i].distanceTo(hero) > 6) continue;
      if (way[i].distanceTo(e.pos) < 0.15) return false;
      if (i < at) f[key] = at = i + 1;
      spring(way[i]);
      return true;
    }
    return false;
  };
  const tick = e.update.bind(e);
  e.update = (dt, g) => {
    const hero = g.player,
      far = Math.hypot(hero.pos.x - e.pos.x, hero.pos.z - e.pos.z),
      close = far < 5.5 && Math.abs(hero.pos.y - e.pos.y) < 3.5;
    me.met ||= far < 20 && g.world?.here?.id === room.id;
    const talk = g.ui.talking === e && !(e as Acts).hold;
    if (spoken && !talk) {
      // That is that. The foot says so, and then they are off.
      act('tap', 1.3);
      rest = 1.3;
      bored = 0;
    }
    spoken = talk;
    if ((e as Acts).hold) hop = 0;
    else if (hop > 0) {
      hop = Math.max(0, hop - dt);
      const k = 1 - hop / air;
      e.pos.lerpVectors(from, to, k);
      e.pos.y += Math.sin(k * Math.PI) * high;
      if (!hop) {
        rest = 0.05;
        g.sound.play('step-nib', e.pos, { gain: 0.5 });
      }
    } else if ((rest -= dt) <= 0 && spoken) {
      if (heed(hero.pos)) hop = air;
    } else if (rest <= 0) {
      const goal = way[at];
      if (goal.distanceTo(e.pos) < 0.15) {
        // Arrived. Wait here until they are nearly caught up with; but nobody waits halfway up a rope.
        const more = at < route.length,
          on = more && (go?.(at) ?? true);
        if (on && (close || word === 'wait' || !game.solids.ground(goal, 0.08, 0.5, 1))) {
          f[key] = ++at;
          bored = 0;
          word = word === 'wait' ? 'go' : '';
        } else word = more && !on ? 'wait' : '';
        me.done = at === route.length && close;
      } else if (far < 14 || word === 'go') {
        spring(goal);
        e.yaw = Math.atan2(to.x - from.x, to.z - from.z);
        hop = air;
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
