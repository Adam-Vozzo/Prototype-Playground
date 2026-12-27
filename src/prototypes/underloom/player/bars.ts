import * as T from 'three';
import type { Entity, V3 } from '../game/types';
import type { Bar, Rung } from '../game/solids';
import type { Moves } from './moves';
import { ahead, clamp, damp, DOWN, flat, headingOf, LOW, REACH, STAND, turnTo, UP, type Me } from './me';

/** Pins, rails, poles and cables: standing on them, hanging, swinging round and climbing. */
export interface Bars {
  /** Try to catch a bar while falling. `was` is where the feet were a step ago. */
  take(was: V3): boolean;
  /** Arrive at a bar from the line: hang from the point nearest `at`. */
  grab(bar: Bar, at: V3): void;
  /** A plunge struck this bar: it whips. */
  kick(bar: Bar, amount: number): void;
  update(dt: number): void;
  /** Bent bars spring back. Every step, whatever the hero is doing. */
  spring(dt: number): void;
}

const THICK = 0.045; // soles above the middle of the bar
const steep = (b: Bar) => Math.abs(b.b.y - b.a.y) > 0.7 * b.a.distanceTo(b.b);

export function makeBars(me: Me, moves: () => Moves): Bars {
  const { p, g } = me;
  /** The bar in hand or underfoot: `s` metres along it from `a`. */
  let bar: Bar | null = null,
    s = 0,
    pace = 0,
    spin = 0,
    /** On a ladder: how far one is off its middle, to the climber's right, and how far out from it. */
    across = 0,
    apart = 0,
    left: Bar | null = null,
    leftFor = 0;
  const pole = { a: new T.Vector3(), b: new T.Vector3(), stance: 'stand' as 'stand' | 'hang' | 'climb', turn: 0, rung: null as Rung | null, owner: null as Entity | null };
  const side = new T.Vector3(1, 0, 0),
    dir = new T.Vector3(),
    at = new T.Vector3(),
    cross = new T.Vector3(),
    q = new T.Vector3(),
    mid = new T.Vector3(),
    old = new T.Vector3();
  const bent = new Map<Bar, { v: number; rest: number }>();

  const lengthOf = (b: Bar) => b.a.distanceTo(b.b);
  /** Point `s` metres along, sagging under the weight. */
  function point(out: V3): V3 {
    const L = lengthOf(bar!),
      k = L ? s / L : 0;
    out.lerpVectors(bar!.a, bar!.b, k);
    out.y -= bar!.load * (bar!.kind === 'pin' ? k * k : 4 * k * (1 - k));
    return out;
  }
  function flex(b: Bar) {
    let f = bent.get(b);
    if (!f) bent.set(b, (f = { v: 0, rest: 0 }));
    return f;
  }
  function hold(b: Bar, along: number, stance: typeof pole.stance) {
    bar = b;
    s = clamp(along, 0, lengthOf(b));
    pole.stance = stance;
    pole.a.copy(b.a);
    pole.b.copy(b.b);
    pole.turn = 0;
    pole.rung = stance === 'climb' ? (b.rung ?? null) : null;
    pole.owner = bar!.owner;
    p.pole = pole;
    p.ledge = null;
    p.wallNormal = null;
    p.sprint = false;
    me.ride = null;
    me.rising = false;
    me.peak = p.pos.y;
    moves().refresh();
    me.to('pole');
    flex(b).rest = b.kind === 'pin' ? 0.13 : b.kind === 'cable' ? 0.05 : 0.02;
  }
  function release(cooldown: number) {
    if (bar) flex(bar).rest = 0;
    left = bar;
    leftFor = cooldown;
    bar = null;
    p.pole = null;
    pace = spin = 0;
  }

  /** The rungs lie at (dx, dz) from the hero. Can they be taken from here, and is that what is wanted? One climbs on its face: whoever comes from behind swings round. */
  function facing(rung: Rung, dx: number, dz: number, asked = true): boolean {
    const [x, , z] = rung.face,
      out = -(dx * x + dz * z);
    side.set(x, 0, z);
    // Looking at it, the climber's right is (side.z, -side.x).
    across = -(dx * side.z - dz * side.x);
    apart = out;
    if (!asked) return true;
    const into = -p.wish.dot(side) * (out < 0 ? -1 : 1);
    return Math.abs(out) < p.radius + 0.26 && Math.abs(across) < rung.wide / 2 + 0.12 && into > (p.grounded ? 0.45 : 0.2) * p.wish.length() && into > 0.2;
  }
  function take(was: V3): boolean {
    const crouching = g.input.held('crouch');
    for (const b of g.solids.bars) {
      if (b === left && leftFor > 0) continue;
      const L = lengthOf(b);
      if (L < 0.2) continue;
      dir.copy(b.b).sub(b.a).divideScalar(L);
      if (steep(b)) {
        // Chest near a pole you are moving toward.
        const k = clamp(q.copy(p.pos).addScaledVector(UP, 0.8).sub(b.a).dot(dir), 0, L);
        at.copy(b.a).addScaledVector(dir, k);
        const dy = at.y - p.pos.y,
          dx = at.x - p.pos.x,
          dz = at.z - p.pos.z,
          far = Math.hypot(dx, dz);
        if (b.rung) {
          if (dy < 0.35 || dy > 1.5 || p.vel.y > 6 || crouching || !facing(b.rung, dx, dz)) continue;
          hold(b, k, 'climb');
          pace = 0;
          g.sound.play('grab', at);
          return true;
        }
        if (far > p.radius + 0.24 || dy < 0.35 || dy > 1.5 || p.vel.y > 6 || crouching) continue;
        if (dx * p.wish.x + dz * p.wish.z < 0.25 * far * p.wish.length() || p.wish.lengthSq() < 0.09) continue;
        side.set(-dx, 0, -dz);
        if (side.lengthSq() < 1e-4) ahead(p.yaw + Math.PI, side);
        side.normalize();
        hold(b, k, 'climb');
        pace = 0;
        g.sound.play('grab', at);
        return true;
      }
      if (p.vel.y > 0.6) continue;
      // The spot straight above or below, however the bar slopes.
      const k = clamp(((p.pos.x - b.a.x) * dir.x + (p.pos.z - b.a.z) * dir.z) / (dir.x * dir.x + dir.z * dir.z), 0, L);
      at.copy(b.a).addScaledVector(dir, k);
      const far = Math.hypot(at.x - p.pos.x, at.z - p.pos.z),
        top = at.y + THICK;
      // Feet: the sole crossed it this step, or is a hand's breadth under it.
      if (!crouching && far < 0.42 && was.y >= top - 0.12 && p.pos.y <= top + 0.1 && p.pos.y > top - 0.55 && !inside(q.copy(at).setY(top))) {
        const impact = -p.vel.y;
        pace = p.vel.x * dir.x + p.vel.z * dir.z;
        hold(b, k, 'stand');
        flex(b).v += impact * 0.16;
        p.landed = impact;
        me.since.ground = 0;
        g.sound.play('grab', at, { pitch: 0.85 });
        g.bus.emit('land', { at: at.clone(), surface: 'metal', speed: impact });
        me.noise(clamp(impact * 0.3, 1, 5), 'land');
        return true;
      }
      // Hands, on the way down.
      const hand = at.y - p.pos.y;
      if (!crouching && far < 0.45 && hand > 1.0 && hand < 1.95 && swingFrom(b, k)) return true;
    }
    return false;
  }
  /** Where along the bar there is room to hang, as near to `k` as may be: many end in the middle of the post they are tied to. */
  function berth(b: Bar, k: number): number | null {
    const L = lengthOf(b),
      under = (s: number) => q.lerpVectors(b.a, b.b, L ? s / L : 0).addScaledVector(UP, -REACH);
    if (!inside(under(k))) return k;
    for (const off of [0.2, 0.4, 0.6, 0.9, 1.2])
      for (const s of [k + off, k - off]) if (s >= 0 && s <= L && g.solids.fits(under(s), p.radius * 0.7, STAND) && !inside(q)) return s;
    return null;
  }
  const inside = (feet: V3) => g.solids.buried(mid.copy(feet).addScaledVector(UP, STAND / 2));
  function swingFrom(b: Bar, want: number): boolean {
    const L = lengthOf(b),
      k = berth(b, want);
    if (k === null) return false;
    dir.copy(b.b).sub(b.a).divideScalar(L);
    // Face across the bar, the way you were going.
    cross.set(dir.z, 0, -dir.x).normalize();
    const go = p.vel.x * cross.x + p.vel.z * cross.z;
    ahead(p.yaw, q);
    if (Math.abs(go) > 0.6 ? go < 0 : q.dot(cross) < 0) cross.negate();
    const speed = Math.abs(go),
      impact = -p.vel.y;
    pace = b.kind === 'cable' ? p.vel.x * dir.x + p.vel.y * dir.y + p.vel.z * dir.z : 0;
    hold(b, k, 'hang');
    p.yaw = headingOf(cross);
    p.grounded = false;
    spin = clamp(speed * 0.95, 0, 9);
    flex(b).v += impact * 0.08;
    g.sound.play('grab', at.copy(b.a).addScaledVector(dir, k));
    return true;
  }
  /** Pulled to the foot of a pole that goes on down into the floor, one takes hold as high up as the legs need. `at` and `side` are set. */
  function footing(k: number, L: number): number {
    const floor = g.solids.ray(q.copy(at).addScaledVector(side, p.radius + 0.06), DOWN, 0.8);
    return floor && floor.normal.y > 0.6 ? clamp(k + (0.81 - floor.distance) / dir.y, 0, L) : k;
  }
  function grab(b: Bar, where: V3) {
    const L = lengthOf(b);
    dir.copy(b.b).sub(b.a).divideScalar(L || 1);
    const k = clamp(q.copy(where).sub(b.a).dot(dir), 0, L);
    if (steep(b) && b.rung) {
      at.copy(b.a).addScaledVector(dir, k);
      facing(b.rung, at.x - p.pos.x, at.z - p.pos.z, false);
      hold(b, footing(k, L), 'climb');
    } else if (steep(b)) {
      side.copy(p.pos).sub(at.copy(b.a).addScaledVector(dir, k)).setY(0);
      if (side.lengthSq() < 1e-4) ahead(p.yaw + Math.PI, side);
      side.normalize();
      hold(b, footing(k, L), 'climb');
    } else if (p.pos.y > b.a.y + (b.b.y - b.a.y) * (k / (L || 1)) - 0.35) {
      pace = 0;
      hold(b, k, 'stand');
      me.since.ground = 0;
    } else if (!swingFrom(b, k)) moves().fall();
  }
  function kick(b: Bar, amount: number) {
    flex(b).v += amount;
  }

  /** Off the end of one length of cable and onto the next. */
  function onward(end: 0 | 1): boolean {
    const tip = end ? bar!.b : bar!.a;
    const next = g.solids.nearBar(tip, 0.12, bar);
    if (!next || steep(next.bar) !== steep(bar!)) return false;
    const rest = flex(bar!).rest;
    flex(bar!).rest = 0;
    const turned = q.copy(next.bar.b).sub(next.bar.a).normalize().dot(dir) < 0;
    if (turned) pace = -pace;
    bar = next.bar;
    s = clamp(next.t * lengthOf(bar), 0.02, lengthOf(bar) - 0.02);
    flex(bar).rest = rest;
    pole.a.copy(bar.a);
    pole.b.copy(bar.b);
    return true;
  }
  function slide(amount: number, L: number) {
    s += amount;
    if (s < 0 && !onward(0)) s = 0;
    else if (s > L && !onward(1)) s = L;
  }

  function update(dt: number) {
    if (!bar || !g.solids.bars.has(bar)) {
      release(0);
      return moves().fall();
    }
    pole.a.copy(bar.a);
    pole.b.copy(bar.b);
    const L = lengthOf(bar);
    dir.copy(bar.b).sub(bar.a).divideScalar(L || 1);
    if (pole.stance === 'stand') stand(dt, L);
    else if (pole.stance === 'hang') hang(dt, L);
    else climb(dt, L);
  }
  const can = () => !me.frozen && me.stun <= 0;
  const jumped = () => can() && g.input.buffered('jump', me.t.move.buffer);

  function off(up: number, x: number, z: number, cooldown: number) {
    release(cooldown);
    p.vel.set(x, 0, z);
    moves().leap('pole', up);
    if (flat(p.vel) > 1) p.yaw = headingOf(p.vel);
  }
  function stand(dt: number, L: number) {
    const i = g.input,
      run = me.t.move.run;
    me.since.ground = 0;
    p.grounded = true;
    p.groundSurface = 'metal';
    p.groundNormal.copy(UP);
    if (!can()) {
      // Knocked off balance.
      if (me.stun > 0) {
        release(0.4);
        return moves().fall();
      }
    }
    if (jumped()) {
      // A bar still bent under you gives a little back.
      const spring = clamp(bar!.load * 9, 0, 1.3);
      return off(me.t.jump.speed + spring, p.wish.x * run * 0.95, p.wish.z * run * 0.95, 0.12);
    }
    if (can() && i.buffered('crouch', 0.12) && !steep(bar!)) {
      i.consume('crouch');
      q.copy(p.pos).y -= REACH;
      if (g.solids.fits(q, p.radius, STAND)) {
        const b = bar!,
          k = s;
        p.vel.set(0, 0, 0);
        if (swingFrom(b, k)) return;
      }
    }
    if (can() && i.buffered('dash', 0.13) && p.wish.lengthSq() > 0.04) {
      i.consume('dash');
      const c = me.t.move.sprint;
      return off(6.5, p.wish.x * c, p.wish.z * c, 0.2);
    }
    const want = can() && !steep(bar!) ? (p.wish.x * dir.x + p.wish.z * dir.z) * (i.held('dash') ? 5.2 : 3.2) : 0;
    pace += (want - pace) * damp(11, dt);
    const before = s,
      wasBar = bar!;
    slide(pace * dt, L);
    point(at).y += THICK;
    q.copy(at).y += 0.02;
    if (!g.solids.fits(q, p.radius * 0.8, STAND)) {
      // Against the wall the bar sticks out of: stay where there is room.
      if (bar === wasBar) s = before;
      pace = 0;
      point(at).y += THICK;
      const room = (along: number) => along >= 0 && along <= L && g.solids.fits(q.lerpVectors(bar!.a, bar!.b, along / (L || 1)).setY(q.y + THICK + 0.02), p.radius * 0.8, LOW);
      // Out to the tip of a pin; off the end of a rope that is tied to a post, the other way.
      if (!room(s) && (s < L || L > 2)) s = clamp(s + (!room(s + 0.4) && room(s - 0.4) ? -2 : 2) * dt, 0, L);
    }
    p.pos.x += (at.x - p.pos.x) * damp(26, dt);
    p.pos.z += (at.z - p.pos.z) * damp(26, dt);
    p.pos.y += (at.y - p.pos.y) * damp(40, dt);
    p.vel.set(dir.x * pace, 0, dir.z * pace);
    if (p.lock) me.face(headingOf(q.copy(p.lock.pos).sub(p.pos)), dt, 12);
    else if (p.aiming) me.face(me.view, dt, 16);
    else if (p.wish.lengthSq() > 0.04) me.face(headingOf(p.wish), dt, 12);
  }

  function hang(dt: number, L: number) {
    const i = g.input;
    p.grounded = false;
    // `cross` is the way the hero faces, square to the bar.
    q.set(dir.z, 0, -dir.x).normalize();
    if (q.dot(cross) < 0) q.negate();
    cross.copy(q);
    const push = can() ? p.wish.x * cross.x + p.wish.z * cross.z : 0,
      along = can() ? p.wish.x * dir.x + p.wish.z * dir.z : 0;
    const sin = Math.sin(pole.turn),
      cos = Math.cos(pole.turn);
    if (jumped()) {
      // Let go: the swing's speed carries on, plus a pull of the arms.
      const speed = spin * 1.15,
        out = cos * speed,
        up = Math.max(10.8, sin * speed * 0.7 + 9.5);
      const x = cross.x * out + dir.x * pace + p.wish.x * me.t.move.run * 0.75,
        z = cross.z * out + dir.z * pace + p.wish.z * me.t.move.run * 0.75;
      const k = clamp(Math.hypot(x, z), 0, 12.5) / Math.max(1e-3, Math.hypot(x, z));
      return off(Math.min(up, 15.5), x * k, z * k, 0.1);
    }
    if (can() && i.buffered('crouch', 0.12)) {
      i.consume('crouch');
      release(0.45);
      p.vel.set(cross.x * cos * spin, sin * spin, cross.z * cos * spin);
      return moves().fall();
    }
    // Pendulum. Leaning into a swing that already goes your way pumps it, right over the top if you keep at it.
    const helps = Math.sign(spin) === Math.sign(push) && Math.abs(spin) > 0.3;
    const was = pole.turn,
      wasS = s;
    spin += (-27 * sin + push * (helps ? 19 : 9)) * dt;
    spin *= Math.exp(-(Math.abs(push) > 0.2 ? 0.25 : 1.4) * dt);
    spin = clamp(spin, -10.5, 10.5);
    pole.turn += spin * dt;
    // A sloping cable is a slide: hands run down it unless you pull the other way.
    const slope = bar!.kind === 'cable' && Math.abs(dir.y) > 0.1 ? -dir.y * 26 : 0;
    if (slope && Math.sign(along) !== -Math.sign(slope)) {
      pace = clamp(pace + (slope - pace * 0.55) * dt, -14, 14);
      if (Math.random() < dt * 12) g.fx.burst('spark', at, { count: 1, speed: 2 });
    } else pace += (along * 2.1 - pace) * damp(12, dt);
    const wasBar = bar!;
    slide(pace * dt, L);
    if (bar === wasBar && Math.abs(s - wasS) < 1e-4) pace = 0;
    old.copy(p.pos);
    seat();
    if (!g.solids.fits(p.pos, p.radius * 0.7, STAND)) {
      pole.turn = was;
      if (bar === wasBar) s = wasS;
      pace = 0;
      spin *= -0.3;
      seat();
      if (!g.solids.fits(p.pos, p.radius * 0.7, STAND) && !tuck(was)) {
        p.pos.copy(old);
        release(0.4);
        return moves().fall();
      }
    }
    // The legs reach further than the body that is felt for: they don't swing into a post either.
    if (kicks(pole.turn) && !kicks(was)) {
      pole.turn = was;
      spin *= -0.3;
      seat();
    }
    p.pos.lerpVectors(old, q.copy(p.pos), damp(34, dt));
    if (pole.turn > Math.PI) pole.turn -= Math.PI * 2;
    else if (pole.turn < -Math.PI) pole.turn += Math.PI * 2;
    p.vel.set(cross.x * cos * spin + dir.x * pace, sin * spin + dir.y * pace, cross.z * cos * spin + dir.z * pace);
    p.yaw = headingOf(cross);
    me.peak = p.pos.y;
    // Hanging still and turned round: face the way you are pushing.
    if (push < -0.6 && Math.abs(pole.turn) < 0.25 && Math.abs(spin) < 1.2) {
      cross.negate();
      pole.turn *= -1;
      spin *= -1;
    }
  }
  /** Out of the upright: are the feet up against something? */
  function kicks(turn: number): boolean {
    const sin = Math.sin(turn);
    if (Math.cos(turn) > 0.85) return false;
    const reach = REACH - 0.14;
    return g.solids.distance(q.copy(at).addScaledVector(cross, sin * reach).addScaledVector(UP, -Math.cos(turn) * reach), 0.1) < 0.1;
  }
  /** Took hold with a wall in the way: swing the body to the nearest side where there is room for it. Not to the other side of the wall. */
  function tuck(from: number): boolean {
    const here = old.clone().addScaledVector(UP, STAND / 2);
    for (const a of [0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9]) {
      pole.turn = from + a;
      seat();
      if (g.solids.fits(p.pos, p.radius * 0.7, STAND) && !g.solids.crossed(here, mid.copy(p.pos).addScaledVector(UP, STAND / 2))) return true;
    }
    return false;
  }
  /** Feet of an upright body whose middle hangs 0.8 m from the hands. */
  function seat() {
    point(at);
    p.pos
      .copy(at)
      .addScaledVector(cross, Math.sin(pole.turn) * (REACH - 0.56))
      .addScaledVector(UP, -Math.cos(pole.turn) * (REACH - 0.56) - 0.56);
  }

  /** Up and down a ladder, and along its rungs as far as they go. Always facing it. */
  function ladder(dt: number, L: number, rung: Rung) {
    const i = g.input,
      up = dir.y > 0 ? 1 : -1,
      right = cross.set(side.z, 0, -side.x),
      into = -p.wish.dot(side),
      // Forward is up, however one looks at it; so is walking at the wall when it is seen from beside.
      rise = Math.abs(i.move.y) > 0.3 ? i.move.y : into,
      along = Math.abs(i.move.x) > 0.6 * Math.abs(i.move.y) ? p.wish.dot(right) : 0;
    p.grounded = false;
    if (jumped()) {
      // Pushing at it, the jump goes up it; pushing away or not at all, off it backwards.
      const w = q.copy(p.wish);
      if (into > 0.2) w.addScaledVector(side, into);
      else if (w.lengthSq() < 0.09) w.copy(side);
      return off(me.t.jump.wallUp, w.x * 6.4, w.z * 6.4, 0.3);
    }
    if (!can() || i.buffered('crouch', 0.12)) {
      i.consume('crouch');
      release(0.4);
      return moves().fall();
    }
    pace += (rise * (rise > 0 ? me.t.move.climb : 5) * up - pace) * damp(16, dt);
    // Over the edge it leads to, before the hands run out of rungs.
    const left = up > 0 ? L - s : s;
    if (rise > 0.3 && left < 1.5 && moves().over(q.copy(side).negate())) return release(0.4);
    const was = s,
      stood = across,
      half = Math.max(0, rung.wide / 2 - 0.2);
    slide(pace * dt, L);
    across = clamp(across + along * 1.7 * dt, -Math.max(half, Math.abs(across) - 3 * dt), Math.max(half, Math.abs(across) - 3 * dt));
    apart += (p.radius + 0.06 - apart) * damp(14, dt);
    const place = (out: number) => p.pos.copy(point(at)).addScaledVector(side, out).addScaledVector(right, across).addScaledVector(UP, -0.8);
    // Cloth bellies out between the stitches: lean away from it as far as arms are long.
    const free = () => [0, 0.12, 0.24, 0.36].some((more) => g.solids.fits(place(apart + more), p.radius * 0.85, STAND));
    if (!free()) {
      const floor = rise < 0 && g.solids.ground(p.pos, p.radius, 0.5, 0.25);
      if (floor) {
        p.pos.y = floor.y;
        release(0.3);
        return moves().fall();
      }
      s = was;
      across = stood;
      pace = 0;
      place(apart);
    }
    p.vel.set(0, pace * dir.y, 0);
    p.yaw += turnTo(p.yaw, headingOf(side) + Math.PI) * damp(18, dt);
    me.peak = p.pos.y;
  }
  function climb(dt: number, L: number) {
    if (bar!.rung) return ladder(dt, L, bar!.rung);
    const i = g.input,
      up = dir.y > 0 ? 1 : -1;
    p.grounded = false;
    if (jumped()) {
      const w = p.wish.lengthSq() > 0.09 ? p.wish : side;
      return off(me.t.jump.wallUp, w.x * 6.4, w.z * 6.4, 0.3);
    }
    if (!can() || i.buffered('crouch', 0.12)) {
      i.consume('crouch');
      release(0.4);
      return moves().fall();
    }
    const want = i.move.y * (i.move.y > 0 ? me.t.move.climb : 5) * up;
    pace += (want - pace) * damp(16, dt);
    const before = s;
    old.copy(side);
    // Left and right walk you round it.
    side.applyAxisAngle(UP, i.move.x * 2.8 * dt);
    slide(pace * dt, L);
    point(at);
    const place = () => p.pos.copy(at).addScaledVector(side, p.radius + 0.06).addScaledVector(UP, -0.8);
    place();
    // A long cord is several end to end, and a knot in it is not the top. What is only tied to it there (a washing line) doesn't go on up.
    const more = (up > 0 ? s > L - 0.06 : s < 0.06) && g.solids.nearBar(up > 0 ? bar!.b : bar!.a, 0.12, bar!),
      top = more === null || (more && !steep(more.bar));
    if (top && i.move.y > 0.3) {
      q.copy(up > 0 ? bar!.b : bar!.a).y += THICK;
      if (g.solids.fits(q, p.radius * 0.8, STAND)) {
        s = up > 0 ? L : 0;
        pole.stance = 'stand';
        p.pos.y += 0.5;
        pace = 0;
        return;
      }
    }
    if (!g.solids.fits(p.pos, p.radius * 0.85, STAND)) {
      // Feet on the floor at the bottom: step off.
      const floor = i.move.y < 0 && g.solids.ground(p.pos, p.radius, 0.5, 0.25);
      if (floor) {
        p.pos.y = floor.y;
        release(0.3);
        moves().fall();
        return;
      }
      s = before;
      side.copy(old);
      pace = 0;
      point(at);
      place();
    }
    p.vel.set(0, pace * dir.y, 0);
    p.yaw = headingOf(side) + Math.PI;
    me.peak = p.pos.y;
  }

  function spring(dt: number) {
    leftFor -= dt;
    // Anything that takes the hero off a bar without asking (a bite, a door) lets go of it here.
    if (bar && p.move !== 'pole') release(0.3);
    for (const [b, f] of bent) {
      f.v += ((f.rest - b.load) * 260 - f.v * 9) * dt;
      b.load = clamp(b.load + f.v * dt, -0.2, 0.3);
      if (!f.rest && Math.abs(b.load) < 1e-3 && Math.abs(f.v) < 1e-2) {
        b.load = 0;
        bent.delete(b);
      }
    }
  }
  return { take, grab, kick, update, spring };
}
