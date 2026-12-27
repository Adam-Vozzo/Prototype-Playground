import * as T from 'three';
import type { V3 } from '../game/types';
import type { Line } from './line';
import type { Moves } from './moves';
import type { Turn } from './turn';
import { clamp, damp, DOWN, flat, headingOf, turnTo, UP, type Me } from './me';

/**
 * Before: the minute at the very start when Ravel can still do everything, on one key. Hold Jump in the air and the line goes
 * up into the white, where something has the other end; let go and all the swing goes the way you point. It is Catch and the Bias as they
 * really are, except that there is always something up there and nobody can fall. See areas/dream/opening.ts.
 */
export interface Flight {
  readonly on: boolean;
  /** `next`: what is worth flying at now. The line leans that way, less the harder the stick says otherwise. `floor`: where low is. `close`: that one hangs between walls, so the thread leads right up to it. */
  begin(next: () => V3 | null, floor?: number, close?: () => boolean): void;
  end(): void;
  /** Before the legs move. */
  input(dt: number): void;
  /** While `move` is 'swing' and it is the sky that is held. */
  swing(dt: number): void;
  readonly holds: boolean;
  /** What the air weighs just now, m/s². */
  readonly weight: number;
  /** Heading of what is worth flying at, for the camera to lead with. */
  readonly lead: number | null;
  /** Throws so far, and those made by a finger. */
  readonly throws: number;
  readonly own: number;
  /** The next throw goes this much harder, and steeper. Then it is 1 again. */
  gift: number;
  /** Off whatever they stand on, towards what is next: a throw nobody asked for. */
  pluck(): void;
  /** In the air somewhere else, going like this, and holding nothing. */
  carry(to: V3, vel: V3): void;
}
const LONG = 12.5, // of thread, when there is room under it
  HAND = 0.96;
const WEIGHT = 27; // on the line
/** What pulls in the air: less than anywhere else, up and down alike. */
const LIGHT_AIR = 20;

export function makeFlight(me: Me, parts: { line(): Line; moves(): Moves; turn(): Turn }): Flight {
  const { p, g } = me;
  const q = new T.Vector3(),
    way = new T.Vector3(),
    sky = new T.Vector3(),
    side = new T.Vector3();
  let next: (() => V3 | null) | null = null,
    ground = 0,
    close: (() => boolean) | undefined;
  /** The line is out: 'slack' until the hero starts to come down on it. */
  let state: 'none' | 'slack' | 'taut' = 'none',
    since = 9,
    thrown = 9,
    byItself = false,
    yaw = 0,
    slope = 0, // of the path, which is also how far round the swing the hero is: 0 at the bottom
    speed = 0,
    long = LONG,
    lean = 0,
    throws = 0,
    own = 0,
    hum = 0;

  const held = () => byItself || g.input.held('jump');
  const goal = () => next?.() ?? null;
  const bearing = (to: V3) => Math.atan2(to.x - p.pos.x, to.z - p.pos.z);
  const above = (to: V3) => clamp((p.pos.y - to.y - 2) / 14, 0, 1);
  /** The same of whatever is next, 0..1. A key that is never let go would climb for ever. */
  const high = () => {
    const to = goal();
    return to ? above(to) : 0;
  };
  const astray = (to: V3) => Math.hypot(to.x - p.pos.x, to.z - p.pos.z) > 60;
  const floorUnder = (at: V3, far: number) => {
    const h = g.solids.ray(q.copy(at).addScaledVector(UP, 0.6), DOWN, far);
    return h ? h.point.y : -1e3;
  };
  /** Ahead and up, off along the thread: it is drawn far past where it turns, and the white has the rest. */
  function lend() {
    q.set(Math.sin(yaw), 0, Math.cos(yaw));
    side.set(q.z, 0, -q.x);
    sky.copy(p.pos).addScaledVector(UP, HAND);
    const up = state === 'taut' ? slope : -0.75;
    sky.addScaledVector(q, -Math.sin(up) * long * 3.4).addScaledVector(UP, Math.cos(up) * long * 3.4).addScaledVector(side, lean * long * 1.6);
    parts.line().lend(sky);
  }
  function heading() {
    if (flat(p.vel) > 3) return headingOf(p.vel);
    if (p.wish.lengthSq() > 0.04) return headingOf(p.wish);
    return g.rigging.yaw;
  }
  function out(itself: boolean) {
    byItself = itself;
    state = 'slack';
    since = 0;
    yaw = heading();
    lean = 0;
    long = LONG;
    if (p.move === 'glide') me.to('air');
    if (p.attack && p.attack.kind !== 'plunge') p.attack = null;
    me.rising = false;
    g.sound.play('line-fire', p.pos, { gain: 0.8 });
    lend();
    if (steepEnough()) tighten();
  }
  /** The line goes tight once there is a fall to make a swing of, or no room left for one. */
  const steepEnough = () => p.vel.y < -(0.62 + 0.9 * high()) * flat(p.vel) || (p.vel.y < 0 && (since > 0.8 || p.pos.y - floorUnder(p.pos, 6) < 3));
  function tighten() {
    state = 'taut';
    since = 0;
    yaw = heading();
    speed = Math.max(12, p.vel.length());
    slope = clamp(Math.asin(clamp(p.vel.y / Math.max(1, p.vel.length()), -1, 1)), -1.1, -0.12);
    // As long as there is room for, at the bottom of it.
    way.set(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(-Math.sin(slope) * LONG).add(p.pos);
    const spare = Math.max(0.3, p.pos.y - Math.max(floorUnder(p.pos, 30), floorUnder(way, 30)) - 1.1);
    long = clamp(spare / (1 - Math.cos(slope)), 7, LONG);
    if (long * (1 - Math.cos(slope)) > spare) slope = -Math.acos(1 - Math.min(1, spare / long));
    me.to('swing');
    g.sound.play('line-latch', p.pos, { pitch: 0.9 });
    g.fx.burst('thread', q.copy(p.pos).addScaledVector(UP, HAND), { count: 5, color: 0xe9b44c, speed: 2 });
    lend();
  }
  /** Between walls there is no room for a swing: 0..1, how much she is only led along the thread to the next bell, as long as it can be seen from here. */
  function led() {
    const to = close?.() ? goal() : null;
    if (!to) return 0;
    q.copy(to).sub(p.pos).y -= 0.7;
    const far = q.length();
    if (far > 30 || q.dot(p.vel) < 0 || !g.solids.sight(side.copy(p.pos).setY(p.pos.y + 0.7), to)) return 0;
    return 1 - T.MathUtils.smoothstep(far, 20, 30);
  }
  /** `q` is the way to it, from led(). The key is a push. */
  function lead(k: number, dt: number) {
    const far = q.length();
    let fast = clamp(p.vel.length(), 11, 15.5);
    if (g.input.buffered('jump', 0.15)) {
      g.input.consume('jump');
      own++;
      fast = Math.min(20, fast + 4);
      g.sound.play('line-fire', p.pos, { gain: 0.5 });
    }
    p.vel.lerp(q.multiplyScalar(fast / Math.max(far, 0.1)), damp(9 * k, dt)).setLength(fast);
    thrown = Math.max(thrown, 0.2);
    me.regrab = Math.max(me.regrab, 0.1);
  }
  function swing(dt: number) {
    since += dt;
    if (led() > 0.3) {
      state = 'none';
      thrown = 0;
      throws++;
      byItself = false;
      parts.line().lend(null);
      return me.to('air');
    }
    /* round it goes: as fast as the fall makes it, and a push from nobody when it is slow */
    speed += (-WEIGHT * Math.sin(slope) + 17 * Math.max(0, 1 - speed / 27)) * dt;
    speed = clamp(speed, 9.5, 30);
    slope += (speed / long) * dt;
    /* steering turns the whole swing round */
    const w = p.wish.length(),
      to = goal();
    let rate = 0;
    if (w > 0.1) rate = clamp(turnTo(yaw, headingOf(p.wish)) * 3.2, -2, 2) * w;
    if (to) {
      const off = turnTo(yaw, bearing(to));
      // Out past the last of it there is only white, and every way leads back.
      if (w < 0.1 || astray(to)) rate = clamp(off * 2, -1.6, 1.6);
      else if (Math.abs(turnTo(headingOf(p.wish), yaw + off)) < 1.1) rate += clamp(off * 1.6, -0.8, 0.8);
    }
    yaw += rate * dt;
    lean += (clamp(rate * 0.24, -0.42, 0.42) - lean) * damp(6, dt);
    way.set(Math.sin(yaw) * Math.cos(slope), Math.sin(slope), Math.cos(yaw) * Math.cos(slope));
    p.vel.copy(way).multiplyScalar(speed);
    /* and never quite touches the ground */
    if (slope < 0.05) {
      const gap = p.pos.y - floorUnder(p.pos, 6);
      if (gap < 1.6) slope = Math.min(0.12, slope + dt * 5 * (1.6 - gap));
    }
    const r = g.solids.move(p.pos, q.copy(p.vel).multiplyScalar(dt), p.radius, p.height, { step: 0.4 });
    if (r.wall) {
      const into = p.vel.dot(r.wall);
      if (into < -0.45 * speed) return away(r.wall);
      p.vel.addScaledVector(r.wall, -into * 1.3);
      yaw = headingOf(p.vel);
    }
    if (r.ceiling) slope = Math.min(slope, 0);
    me.peak = p.pos.y;
    me.face(yaw, dt, 12);
    lend();
    // The rush of it, loudest at the bottom.
    if ((hum -= dt) < 0) {
      hum = 0.16;
      me.noise(3, 'line');
    }
    // A tap is worth a whole swing too: it is let go on the way up, not the moment the finger is.
    if ((!held() && slope > 0.16) || slope > (byItself ? 0.75 : 1.2) - 0.8 * high()) fling();
  }
  /** Flat into something: off it again, and up. */
  function away(n: V3) {
    yaw = headingOf(way.copy(p.vel).addScaledVector(n, -2 * p.vel.dot(n)));
    slope = 0.9;
    speed = Math.max(13, speed * 0.7);
    fling();
  }
  /** What the bias does with a swing: all of it, the way they point. */
  function fling() {
    const to = goal(),
      mine = !byItself;
    let steep = clamp(0.36 + slope * 0.6 - (g.rigging.pitch - 0.24) * 0.45, 0.25, 1.05),
      v = clamp(speed * 1.16, 17, 26) * (mine ? 1 : 0.85);
    // Well above what they are flying at, more of it goes along than up.
    if (to) steep = clamp(steep - 0.6 * above(to) + 0.5 * clamp((to.y - p.pos.y - 3) / 10, 0, 1), 0.12, 1.2);
    // From low down it is always enough to see over things again.
    const low = clamp((9 - p.pos.y + ground) / 8, 0, 1);
    if (low) steep = Math.max(steep, 0.55 + 0.4 * low);
    v = Math.max(v, 16 + 4.5 * low);
    if (to) {
      const far = Math.hypot(to.x - p.pos.x, to.z - p.pos.z),
        off = turnTo(yaw, bearing(to));
      // Going the wrong way it goes less far.
      v -= (v - 15) * 0.7 * T.MathUtils.smoothstep(Math.abs(off), 0.7, 1.8);
      if (Math.abs(off) < 0.75 && far > 4) {
        yaw += off * 0.7;
        // The throw that would pass through it, if there is one.
        const y = to.y - p.pos.y - 0.6,
          root = v ** 4 - LIGHT_AIR * (LIGHT_AIR * far * far + 2 * y * v * v);
        if (root > 0) steep += (clamp(Math.atan((v * v - Math.sqrt(root)) / (LIGHT_AIR * far)), 0.1, 1.15) - steep) * 0.75;
        else steep = Math.max(steep, 0.95);
      }
    }
    if (flight.gift > 1) {
      v *= flight.gift;
      steep = 1.05;
      flight.gift = 1;
    }
    state = 'none';
    thrown = 0;
    throws++;
    if (mine) own++;
    byItself = false;
    parts.line().lend(null);
    me.to('air');
    p.grounded = false;
    way.set(Math.sin(yaw) * Math.cos(steep), Math.sin(steep), Math.cos(yaw) * Math.cos(steep));
    p.vel.copy(way).multiplyScalar(v);
    me.peak = p.pos.y;
    me.rising = false;
    parts.moves().refresh();
    parts.turn().away(way, v);
  }
  function input(dt: number) {
    if (!next) return;
    thrown += dt;
    // Thrown off it, seized, set down somewhere else: it has let go.
    if (state === 'taut' && p.move !== 'swing') state = 'none';
    const aloft = !p.grounded && (p.move === 'air' || p.move === 'glide');
    // Going this fast, walls and edges are for passing.
    if (p.vel.length() > 9 || throws) me.regrab = Math.max(me.regrab, 0.1);
    if (state === 'slack') {
      since += dt;
      if (!aloft) {
        state = 'none';
        return parts.line().lend(null);
      }
      yaw = heading();
      // It draws the rise in: nobody who has asked for a swing wants to wait for the fall.
      p.vel.y -= (p.vel.y > 0 ? 24 : 14) * dt;
      if (steepEnough()) return tighten();
      return lend();
    }
    if (state === 'taut' || !aloft || me.frozen) return;
    const along = led();
    if (along > 0) return lead(along, dt);
    if (me.since.ground > me.t.move.coyote && g.input.buffered('jump', 0.15)) {
      g.input.consume('jump');
      return out(false);
    }
    if (g.input.held('jump') && p.vel.y < -1.5 && thrown > 0.4 && me.since.ground > 0.2) return out(false);
    // Nobody is left to fall. The thread finds the hand by itself, a good while after a finger would have.
    const drop = p.pos.y - floorUnder(p.pos, 60);
    if (drop > 5 && p.vel.y < (drop > 50 && p.pos.y < ground + 6 ? -7 : -17)) out(true);
    // Leaning towards the next thing, in the air as well.
    const to = goal();
    if (to && thrown < 3 && flat(p.vel) > 6) {
      const off = turnTo(headingOf(p.vel), bearing(to)),
        fast = p.vel.length();
      if (Math.abs(off) < 0.8) p.vel.applyAxisAngle(UP, clamp(off, -0.5 * dt, 0.5 * dt));
      // And close by it is drawn in: the thread goes through the bell, and the hero is on the thread.
      q.copy(to).sub(p.pos).y -= 0.7;
      const far = q.length(),
        k = 1 - T.MathUtils.smoothstep(far, 7, 17);
      if (k > 0 && q.dot(p.vel) > 0.35 * far * fast) p.vel.lerp(q.multiplyScalar(fast / far), damp(6 * k, dt)).setLength(fast);
    }
  }
  const flight: Flight = {
    gift: 1,
    get on() {
      return !!next;
    },
    get holds() {
      return state === 'taut';
    },
    get weight() {
      // Too high over the way on, the air is only air.
      return LIGHT_AIR + (p.vel.y < 0 ? 26 * high() : 0);
    },
    get lead() {
      const to = goal();
      return to && bearing(to);
    },
    get throws() {
      return throws;
    },
    get own() {
      return own;
    },
    begin(n, floor = 0, tight) {
      next = n;
      close = tight;
      ground = floor;
      throws = own = 0;
      flight.gift = 1;
      state = 'none';
    },
    end() {
      next = null;
      if (state === 'none') return;
      state = 'none';
      parts.line().lend(null);
      if (p.move === 'swing') me.to('air');
    },
    pluck() {
      const to = goal();
      yaw = to ? bearing(to) : p.yaw;
      slope = 0.8;
      speed = 20;
      byItself = true;
      g.sound.play('line-latch', p.pos, { pitch: 0.9 });
      g.fx.burst('thread', q.copy(p.pos).addScaledVector(UP, HAND), { count: 6, color: 0xe9b44c, speed: 3 });
      fling();
    },
    carry(to, vel) {
      state = 'none';
      byItself = false;
      thrown = 0;
      parts.line().lend(null);
      me.to('air');
      p.grounded = false;
      p.pos.copy(to);
      p.vel.copy(vel);
      me.peak = to.y;
      me.rising = false;
      parts.moves().refresh();
    },
    input,
    swing,
  };
  return flight;
}
