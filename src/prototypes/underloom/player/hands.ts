import * as T from 'three';
import type { Entity } from '../game/types';
import { ahead, clamp, massOf, turnTo, headingOf, UP, type Me } from './me';

/** What `use` does: talk, take, carry, put down, throw. */
export interface Hands {
  update(dt: number): void;
  /** Keep the carried thing in the arms. After moving. */
  hold(): void;
  take(e: Entity): void;
  /** Throw what is carried at `aim`. */
  toss(): void;
  /** Let go of it where it is. */
  drop(): void;
}

export function makeHands(me: Me, recallAll: () => boolean): Hands {
  const { p, g } = me;
  const q = new T.Vector3(),
    fwd = new T.Vector3();
  let age = -1;

  function pick(): Entity | null {
    if (me.frozen || me.stun > 0 || p.aiming || p.move === 'cling' || p.move === 'ledge' || p.move === 'swing') return null;
    let best: Entity | null = null,
      top = -19;
    for (const e of g.things.near(q.copy(p.pos).addScaledVector(UP, 0.6), 3.2)) {
      if (e === p || e === p.carrying || e.carriedBy) continue;
      const talks = !!e.interact && e.interact.ready?.() !== false;
      const lifts = !!e.carry && !p.carrying && !e.tags.has('pin');
      if (!talks && !lifts) continue;
      const aside = !!e.interact?.aside;
      if (aside && p.carrying) continue;
      const dx = e.pos.x - p.pos.x,
        dz = e.pos.z - p.pos.z,
        d = Math.max(0, Math.hypot(dx, dz) - e.radius);
      if (d > (talks ? e.interact!.radius : 1.1)) continue;
      const turn = Math.hypot(dx, dz) < 0.3 ? 0 : Math.abs(turnTo(p.yaw, Math.atan2(dx, dz))),
        seen = Math.abs(turnTo(me.view, Math.atan2(dx, dz)));
      const score = 1.6 - d - turn * 0.45 - seen * 0.2 + (e.tags.has('npc') ? 0.7 : 0) - (e.tags.has('pin') ? 0.5 : 0) - (aside ? 5 : 0);
      if (score > top) {
        top = score;
        best = e;
      }
    }
    return best;
  }
  function take(e: Entity) {
    if (p.carrying) drop();
    p.carrying = e;
    e.carriedBy = p;
    e.vel.set(0, 0, 0);
    g.sound.play('grab', e.pos);
    hold();
  }
  function hold() {
    const e = p.carrying;
    if (!e) return;
    if (e.gone || e.carriedBy !== p) {
      p.carrying = null;
      return;
    }
    ahead(p.yaw, fwd);
    e.pos.copy(p.pos).addScaledVector(fwd, 0.26 + e.radius * 0.8);
    e.pos.y += p.crouch ? 0.3 : clamp(0.95 - e.height * 0.5, 0.45, 0.85);
    e.yaw = p.yaw;
    e.vel.copy(p.vel);
  }
  function drop() {
    const e = p.carrying;
    if (!e) return;
    p.carrying = null;
    if (e.carriedBy === p) e.carriedBy = null;
    // Never leave it inside a wall you were facing.
    q.copy(p.pos).addScaledVector(UP, 0.5);
    ahead(p.yaw, fwd);
    const far = 0.32 + e.radius,
      h = g.solids.ray(q, fwd, far + e.radius);
    e.pos.copy(p.pos).addScaledVector(fwd, h ? Math.max(0, h.distance - e.radius - 0.03) : far);
    e.pos.y += 0.15;
    e.vel.copy(p.vel).multiplyScalar(0.5);
  }
  function toss() {
    const e = p.carrying;
    if (!e) return;
    p.carrying = null;
    e.carriedBy = null;
    const heavy = clamp(massOf(e) / 30, 0, 1),
      speed = 17 - heavy * 7;
    q.copy(p.pos).addScaledVector(UP, 0.8);
    const h = g.solids.ray(q, ahead(p.yaw, fwd), 0.5 + e.radius);
    if (h) e.pos.copy(p.pos).setY(p.pos.y + 0.6);
    const to = q.copy(p.aim).sub(e.pos);
    if (to.x * to.x + to.z * to.z > 1) p.yaw = headingOf(to);
    const far = clamp(to.length(), 1, 15);
    to.normalize();
    // Loft it so it comes down on what you were looking at.
    e.vel.copy(to).multiplyScalar(speed).addScaledVector(p.vel, 0.4);
    e.vel.y += clamp((far / speed) * 12, 1.5, 9);
    p.attack = { kind: 'throw', t: 0, dur: 0.28, hitAt: 0.04 };
    g.sound.play('swing', p.pos, { pitch: 0.8 });
    me.noise(3, 'throw');
  }
  function act(e: Entity) {
    if (e.interact && e.interact.ready?.() !== false) e.interact.use(g);
    else if (e.carry && !e.tags.has('pin')) take(e);
  }

  function update(dt: number) {
    const i = g.input,
      target = pick();
    p.using = target ?? p.carrying;
    const busy = me.frozen || me.stun > 0;
    if (i.pressed('use') && !busy) {
      age = 0;
      // With empty hands it happens on the press; with full hands a tap uses and a hold puts down. With pins out a hold calls them, whatever is at one's feet.
      if (!p.carrying && target && !(target.interact?.aside && p.pins < p.pinsMax)) {
        age = -1;
        act(target);
        return;
      }
    }
    if (age < 0) return;
    age += dt;
    const e = p.carrying;
    if (busy) age = -1;
    else if (e) {
      if (i.held('use') && age < 0.32) return;
      if (age >= 0.32) drop();
      else if (target) act(target);
      else if (e.interact && e.interact.ready?.() !== false) e.interact.use(g);
      else drop();
      age = -1;
    } else if (age > 0.4) {
      if (!recallAll()) g.sound.play('ui-no');
      age = -1;
    } else if (!i.held('use')) {
      if (target?.interact?.aside) act(target);
      age = -1;
    }
  }
  return { update, hold, take, toss, drop };
}
