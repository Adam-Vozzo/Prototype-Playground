/**
 * Loose things: a sphere against the world, a shape for the eye. It falls, bounces, rolls, floats, comes to rest on a
 * sensible side, makes a noise when it lands and hurts what it hits. Asleep it costs one ray every half second.
 */
import * as T from 'three';
import type { Entity, Game, Hit, V3 } from '../../game/types';
import type { Mover } from '../../game/solids';
import { SURFACES } from '../../game/surfaces';
import { burning } from '../elements';

export interface BodySpec {
  form: 'box' | 'round' | 'ball';
  /** Half-extents. Round things: x is the radius and y half the height. */
  half: [number, number, number];
  bounce?: number;
  /** Slides less the higher it is, 1/s. */
  grip?: number;
  /** How hard it is on the ears: noise metres per m/s of impact. */
  loud?: number;
  sound?: string;
  /** Round things that would rather lie down and roll. */
  rolls?: boolean;
  /** Called on every knock worth hearing. Return true to stop the body (it broke). */
  knock?(speed: number, at: V3, into: Entity | null): boolean | void;
}
const GRAVITY = 30,
  FLAME = 0.5;
const up = new T.Vector3(0, 1, 0),
  down = new T.Vector3(0, -1, 0),
  a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3(),
  tilt = new T.Vector3(), // lift() only: it is called while the others are in use
  dq = new T.Quaternion(),
  axes = [new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1)];

const touches = (t: Entity, at: V3, r: number) =>
  Math.hypot(at.x - t.pos.x, at.y - Math.min(Math.max(at.y, t.pos.y), t.pos.y + t.height), at.z - t.pos.z) - t.radius < r;

export class Body {
  q = new T.Quaternion();
  spin = new T.Vector3();
  asleep = false;
  grounded = false;
  /** Whoever last let go of it, for blame, and how long ago. */
  thrower: Entity | null = null;
  air = 0;
  /** Solid to stand on while it rests. */
  mover: Mover | null = null;
  private held: Entity | null = null;
  private check = Math.random() * 0.5;
  private size: number;
  private still = 0;
  private hits = new Set<Entity>();
  private e: Entity;
  spec: BodySpec;

  constructor(e: Entity, spec: BodySpec) {
    this.e = e;
    this.spec = spec;
    this.size = Math.min(...spec.half) * 0.94;
    this.q.setFromAxisAngle(up, e.yaw);
  }
  /** The height it was set down at. */
  private first?: number;
  /** Height of the centre above the point it touches the floor with. */
  lift(): number {
    const [x, y, z] = this.spec.half;
    if (this.spec.form === 'ball') return x;
    const inv = tilt.copy(up).applyQuaternion(dq.copy(this.q).invert());
    if (this.spec.form === 'box') return Math.abs(inv.x) * x + Math.abs(inv.y) * y + Math.abs(inv.z) * z;
    return Math.abs(inv.y) * y + Math.sqrt(Math.max(0, 1 - inv.y * inv.y)) * x;
  }
  wake() {
    this.asleep = false;
    this.still = 0;
  }
  push(hit: Hit) {
    const k = Math.min(1.6, 9 / (this.e.mass ?? 5) + 0.25);
    this.e.vel.addScaledVector(hit.dir, hit.knock * k);
    this.e.vel.y += Math.min(4, hit.knock * 0.35 * k);
    this.spin.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(10 * k);
    if (hit.from) this.thrower = hit.from;
    this.hits.clear();
    this.air = 0;
    this.wake();
  }

  step(dt: number, game: Game) {
    const e = this.e,
      s = this.spec,
      node = e.node;
    this.first ??= e.pos.y;
    if (e.carriedBy) {
      this.held = e.carriedBy;
      this.wake();
      if (this.mover) this.mover.solid = false;
      // In the arms it sits upright and turns with whoever holds it.
      this.q.slerp(dq.setFromAxisAngle(up, e.yaw), 1 - Math.exp(-dt * 14));
      return this.show(node);
    }
    if (this.held) {
      this.thrower = this.held;
      this.held = null;
      this.air = 0;
      this.hits.clear();
      this.grounded = false;
      a.copy(up).cross(e.vel);
      this.spin.copy(a).multiplyScalar(0.7).addScaledVector(up, (Math.random() - 0.5) * 6);
    }
    this.nudge(game);
    if (this.asleep) {
      if (e.vel.lengthSq() > 0.05) this.wake();
      else if ((this.check -= dt) < 0) {
        this.check = 0.5;
        const lift = this.lift();
        const h = game.solids.ray(a.copy(e.pos).setY(e.pos.y + lift), down, lift + 0.12, this.mover ?? undefined);
        if (!h || h.mover?.owner?.carriedBy) this.wake();
      }
      if (this.asleep) return this.firm(game);
    }
    this.firm(game);
    this.air += dt;
    const v = e.vel;
    v.y -= GRAVITY * dt;
    a.copy(e.pos).setY(e.pos.y + this.size);
    const pool = game.solids.zone('water', a);
    if (pool) {
      const deep = pool.box.max.y - e.pos.y - this.lift();
      if (e.traits?.buoyant) v.y += Math.min(2, Math.max(0, deep / this.size + 1)) * GRAVITY * dt;
      v.multiplyScalar(Math.exp(-dt * (e.traits?.buoyant ? 2.6 : 3.4)));
      this.spin.multiplyScalar(Math.exp(-dt * 3));
      if (e.traits?.buoyant) this.settle(dt * 0.3);
    }
    const fast = v.length();
    const r = game.solids.move(e.pos, b.copy(v).multiplyScalar(dt), this.size, Math.max(this.size * 2, s.half[1] * 1.6), {
      snap: this.grounded && v.y <= 0.5 && !this.mover ? 0.08 : 0,
      ignore: this.mover ?? undefined,
    });
    let knock = 0;
    const bounce = s.bounce ?? 0.25;
    if (r.wall) {
      const vn = -v.dot(r.wall);
      if (vn > 0) {
        v.addScaledVector(r.wall, vn * (1 + bounce));
        knock = Math.max(knock, vn);
      }
    }
    if (r.ceiling && v.y > 0) {
      knock = Math.max(knock, v.y);
      v.y *= -bounce;
    }
    if (r.grounded) {
      const vn = -v.dot(r.ground);
      if (vn > 0) {
        knock = Math.max(knock, vn);
        const spring = SURFACES[r.surface].bounce;
        if (spring && vn > 2) v.y = spring * 0.8;
        else v.addScaledVector(r.ground, vn > 1.6 ? vn * (1 + bounce) : vn);
      }
      if (r.mover) {
        // Ride along with lifts and trolleys.
        r.mover.velocityAt(e.pos, c);
        if (c.lengthSq() < 400) e.pos.addScaledVector(c, dt);
      }
      if (vn > 1.6) this.spin.multiplyScalar(0.55).add(a.copy(r.ground).cross(v).multiplyScalar(0.5));
    }
    this.grounded = r.grounded;
    if (r.grounded) this.roll(dt, r.ground);
    this.turn(dt);
    this.strike(game, fast);
    if (e.gone) return;
    if (knock > 1.8) {
      const at = a.copy(e.pos).setY(e.pos.y + 0.1);
      if (s.knock?.(knock, at.clone(), null)) return;
      this.clatter(game, knock);
    }
    // Fluff clings: it stays put on slopes a jar would roll down.
    const cling = e.traits?.soft && r.ground.y > 0.75 ? 0.5 : 0.05;
    if (r.grounded && v.lengthSq() < cling && this.spin.lengthSq() < cling * 60) {
      if ((this.still += dt) > 0.25) {
        this.asleep = true;
        this.thrower = null;
        v.set(0, 0, 0);
        this.spin.set(0, 0, 0);
        this.settle(1);
      }
    } else this.still = 0;
    // The hero's room may lie well above the one this was set down in, which is made while they are still next door.
    if (game.area && e.pos.y < Math.min(game.area.floor - 6, this.first - 30)) e.gone = true;
    this.show(node);
  }

  clatter(game: Game, speed: number) {
    const e = this.e;
    game.sound.play(this.spec.sound ?? 'step-wood', e.pos, { gain: Math.min(1, speed / 9), pitch: 0.9 + Math.random() * 0.2 });
    if (speed > 3) game.fx.burst('dust', e.pos, { count: Math.min(8, Math.round(speed)), speed: 1.2 });
    const radius = Math.min(16, speed * (this.spec.loud ?? 1.1));
    if (radius > 2.5) game.bus.emit('noise', { at: e.pos.clone(), radius, source: e, kind: 'thud' });
  }
  private show(node: T.Object3D) {
    node.position.set(this.e.pos.x, this.e.pos.y + this.lift(), this.e.pos.z);
    node.quaternion.copy(this.q);
  }
  /** Friction. A round thing on its side keeps going one way and drags the other. */
  private roll(dt: number, n: V3) {
    const v = this.e.vel,
      s = this.spec;
    const side = s.form === 'round' ? a.copy(axes[1]).applyQuaternion(this.q) : null;
    if (s.form === 'ball' || (side && Math.abs(side.y) < 0.45)) {
      const r = s.half[0];
      if (side) {
        side.setY(0).normalize();
        const along = v.dot(side);
        v.addScaledVector(side, -along * (1 - Math.exp(-dt * 7)));
      }
      const drag = Math.exp(-dt * (this.e.traits?.soft ? 5 : v.lengthSq() < 0.4 ? 3 : 0.55));
      v.x *= drag;
      v.z *= drag;
      // Turn exactly as fast as the floor goes by.
      this.spin.lerp(b.copy(n).cross(v).divideScalar(r), 1 - Math.exp(-dt * 24));
      if (side) this.settle(dt * 8);
    } else {
      const drag = Math.exp(-dt * (s.grip ?? 7));
      v.x *= drag;
      v.z *= drag;
      this.spin.multiplyScalar(Math.exp(-dt * 9));
      this.settle(dt * 11);
    }
  }
  /** Ease toward the nearest way it could lie. */
  private settle(k: number) {
    const s = this.spec;
    if (s.form === 'ball') return;
    let best = 0,
      axis = 1;
    for (let i = 0; i < 3; i++) {
      const y = c.copy(axes[i]).applyQuaternion(this.q).y;
      if (Math.abs(y) > Math.abs(best)) {
        best = y;
        axis = i;
      }
    }
    if (s.form === 'round') {
      const y = c.copy(axes[1]).applyQuaternion(this.q).y;
      const stand = s.rolls ? Math.abs(y) > 0.93 : y > 0.55;
      if (stand) b.set(0, Math.sign(y), 0);
      else {
        b.copy(c).setY(0);
        if (b.lengthSq() < 1e-4) b.set(1, 0, 0);
        b.normalize();
      }
    } else {
      c.copy(axes[axis]).applyQuaternion(this.q);
      b.set(0, Math.sign(best) || 1, 0);
    }
    dq.setFromUnitVectors(c, b);
    a.set(dq.x, dq.y, dq.z);
    // A fraction of the way round.
    const half = Math.acos(Math.min(1, Math.abs(dq.w))) * Math.min(1, k),
      l = a.length();
    if (l < 1e-5) return;
    a.multiplyScalar((Math.sin(half) / l) * Math.sign(dq.w || 1));
    dq.set(a.x, a.y, a.z, Math.cos(half));
    this.q.premultiply(dq).normalize();
  }
  private turn(dt: number) {
    const w = this.spin.length();
    if (w < 1e-3) return;
    if (w > 26) this.spin.multiplyScalar(26 / w);
    dq.setFromAxisAngle(a.copy(this.spin).divideScalar(w), Math.min(26, w) * dt);
    this.q.premultiply(dq).normalize();
  }
  /** Flying into someone. */
  private strike(game: Game, fast: number) {
    const e = this.e;
    if (fast < 4.5 || this.hits.size > 3) return;
    c.copy(e.pos).setY(e.pos.y + this.lift());
    // Fire stands taller than what burns, and is enough to crack a jar.
    const jar = !!e.traits?.fragile && e.kind !== 'crate';
    for (const t of game.things.near(c, this.size + (jar ? FLAME : 0.06))) {
      if (t === e || t.gone || !t.hit || this.hits.has(t) || t.carriedBy || (t === this.thrower && this.air < 0.5)) continue;
      const body = t.tags.has('creature') || t.tags.has('player') || t.tags.has('npc');
      const fire = t.kind === 'brazier' || burning(t);
      if (jar && !burning(t) && !touches(t, c, this.size + 0.06)) continue;
      if (!body && !fire && t.kind !== 'bell' && t.kind !== 'target' && t.kind !== 'lamp' && t.kind !== 'gauze') continue;
      this.hits.add(t);
      const dir = e.vel.clone().normalize(),
        hero = t.tags.has('player');
      const hit: Hit = {
        kind: 'throw',
        damage: hero ? 1 : Math.round(1 + (e.mass ?? 2) * fast * 0.05),
        from: this.thrower,
        at: c.clone(),
        dir,
        knock: Math.min(9, 1.5 + (e.mass ?? 2) * 0.5),
      };
      const result = t.hit(hit, game);
      game.bus.emit('hit', { target: t, hit, result });
      if (t.kind === 'gauze') {
        e.vel.multiplyScalar(0.35);
        continue;
      }
      if (this.spec.knock?.(jar && fire ? 99 : fast, c.clone(), t)) return;
      this.clatter(game, fast * 0.7);
      e.vel.addScaledVector(dir, -1.35 * e.vel.dot(dir));
      e.vel.y += 2;
      return;
    }
  }
  /** The hero's shins. Light things skitter away, solid ones slide if leaned on. */
  private nudge(game: Game) {
    const e = this.e,
      p = game.player;
    if (!p || this.thrower === p || p.pos.y > e.pos.y + e.height * 0.8 || p.pos.y + p.height < e.pos.y) return;
    const dx = e.pos.x - p.pos.x,
      dz = e.pos.z - p.pos.z,
      d = Math.hypot(dx, dz) || 1e-3,
      gap = d - e.radius - p.radius;
    if (gap > 0.06 || p.wish.lengthSq() < 0.1) return;
    const push = (p.wish.x * dx + p.wish.z * dz) / d;
    if (push < 0.35) return;
    const speed = Math.min(5, 26 / (e.mass ?? 5)) * push;
    if (e.vel.x * dx + e.vel.z * dz > speed * d) return;
    e.vel.x = (dx / d) * speed;
    e.vel.z = (dz / d) * speed;
    this.wake();
  }
  /** Solid while it is on the floor, unless that would trap the hero inside it. */
  private firm(game: Game) {
    const m = this.mover;
    if (!m) return;
    if (!this.grounded && !this.asleep) m.solid = false;
    else if (!m.solid) {
      const p = game.player,
        e = this.e,
        reach = this.spec.half[0] * 1.2 + p.radius;
      m.solid = Math.abs(p.pos.y - e.pos.y) > e.height - 0.05 || Math.abs(p.pos.x - e.pos.x) > reach || Math.abs(p.pos.z - e.pos.z) > reach;
    }
  }
}
