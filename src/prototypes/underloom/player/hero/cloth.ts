import * as T from 'three';
import { clamp, damp, UP } from './pose';
import type { Share } from './fuse';

/** What loose things bump into and are blown by. All in the world. */
export interface Surroundings {
  dt: number;
  time: number;
  wind: T.Vector3;
  /** The trunk, a capsule. */
  low: T.Vector3;
  high: T.Vector3;
  girth: number;
  /** The hat, a ball. */
  hat: T.Vector3;
  brim: number;
  floor: number;
}

const seg = new T.Vector3(),
  off = new T.Vector3(),
  along = new T.Vector3(),
  across = new T.Vector3(),
  thin = new T.Vector3(),
  held = new T.Vector3(),
  leap = new T.Vector3();
const m = new T.Matrix4();

function pushOut(p: T.Vector3, from: T.Vector3, r: number) {
  off.subVectors(p, from);
  const d = off.length();
  if (d < r && d > 1e-5) p.addScaledVector(off, r / d - 1);
}
/** One tail of the scarf: a row of points that fall, trail in the air and keep their distance. */
export class Ribbon {
  readonly bones: T.Object3D[];
  private at: T.Vector3[];
  private was: T.Vector3[];
  private vel: T.Vector3[];
  private wide: T.Vector3[];
  private gap: number;
  /** Of the whole hero. */
  size = 1;
  private fresh = true;

  /** `top` is the first point at rest in the model's own space; the ribbon hangs straight down from it. */
  constructor(root: T.Object3D, private top: T.Vector3, length: number, rows: number, private beat: number) {
    this.gap = length / (rows - 1);
    const many = <V>(make: (i: number) => V) => Array.from({ length: rows }, (_, i) => make(i));
    this.at = many(() => new T.Vector3());
    this.was = many(() => new T.Vector3());
    this.vel = many(() => new T.Vector3());
    this.wide = many(() => new T.Vector3(1, 0, 0));
    this.bones = many((i) => {
      const b = new T.Object3D();
      b.position.copy(top).y -= i * this.gap;
      root.add(b);
      return b;
    });
  }
  /** For fuse(): each row of the ribbon follows its own point. */
  share: Share = (p) => [[this.bones[Math.round(clamp((this.top.y - p.y) / this.gap, 0, this.bones.length - 1))], 1]];
  /** Once fused, the points place the bones directly. */
  loosen() {
    for (const b of this.bones) b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false;
  }
  /** `knot` is where it is tied, `out` the way it leaves, `left` across the body; all in the world. */
  update(s: Surroundings, knot: T.Vector3, out: T.Vector3, left: T.Vector3, length: number, broad = 1) {
    const { at, was, vel, wide, size } = this,
      gap = length * size / (at.length - 1),
      n = at.length,
      dt = Math.min(s.dt, 1 / 30);
    if (this.fresh) {
      for (let i = 0; i < n; i++) at[i].copy(knot).addScaledVector(out, 0.1 * gap * i).y -= gap * i;
      this.fresh = false;
    }
    // Moved here rather than walked: bring the ribbon along.
    if (leap.subVectors(knot, at[0]).lengthSq() > 1.4) for (const p of at) p.add(leap);
    if (dt > 0) {
      for (let i = 1; i < n; i++) {
        const p = at[i],
          v = vel[i],
          tip = i / (n - 1);
        was[i].copy(p);
        off.subVectors(s.wind, v);
        const rush = Math.min(off.length(), 14);
        // Air drags it, and makes it ripple from knot to tip the faster it goes.
        v.addScaledVector(off, Math.min(1, dt * (2.4 + 1.6 * tip)));
        v.y -= 8.5 * dt;
        // The long end sweeps out to one side rather than bunching up under the boots.
        if (length > 0.85) {
          v.addScaledVector(left, (length - 0.85) * (14 + 3 * rush) * tip * dt);
          v.y += Math.min(10, rush * 1.35) * tip * dt;
        }
        const ripple = Math.sin(s.time * (9 + rush * 0.9) * this.beat - i * 1.05) * (0.35 + rush) * 2.1 * tip * dt;
        v.addScaledVector(wide[i], ripple).addScaledVector(thin.crossVectors(wide[i], off).normalize(), ripple * 1.2);
        p.addScaledVector(v, dt);
      }
      at[0].copy(knot);
      held.copy(knot).addScaledVector(out, gap * 0.8).y -= gap * 0.6;
      at[1].lerp(held, 0.35);
      for (let pass = 0; pass < 5; pass++) {
        for (let i = 1; i < n; i++) {
          const a = at[i - 1],
            b = at[i];
          seg.subVectors(b, a);
          const d = seg.length() || 1e-5,
            stretch = (d - gap) / d;
          if (i === 1 || pass === 4) b.addScaledVector(seg, -stretch);
          else {
            a.addScaledVector(seg, stretch * 0.4);
            b.addScaledVector(seg, stretch * -0.6);
          }
          if (i === 1) continue;
          seg.subVectors(s.high, s.low);
          const k = clamp(off.subVectors(b, s.low).dot(seg) / seg.lengthSq());
          pushOut(b, held.copy(s.low).addScaledVector(seg, k), s.girth);
          pushOut(b, s.hat, s.brim);
          if (b.y < s.floor + 0.02) b.y = s.floor + 0.02;
        }
      }
      for (let i = 1; i < n; i++) vel[i].subVectors(at[i], was[i]).divideScalar(dt).clampLength(0, 40);
    }
    for (let i = 0; i < n; i++) {
      along.subVectors(at[Math.max(0, i - 1)], at[Math.min(n - 1, i + 1)]).normalize(); // up the ribbon
      const curl = Math.sin(s.time * 3.1 * this.beat - i * 0.7) * 0.4 * (i / n);
      across.copy(left).applyAxisAngle(along, curl);
      across.addScaledVector(along, -across.dot(along));
      if (across.lengthSq() < 0.02) across.copy(wide[i]).addScaledVector(along, -wide[i].dot(along));
      wide[i].lerp(across.normalize(), damp(14, dt)).addScaledVector(along, -wide[i].dot(along)).normalize();
      thin.crossVectors(wide[i], along);
      this.bones[i].matrixWorld.copy(m.makeBasis(wide[i], along, thin)).scale(grown.set(size * broad, size, size)).setPosition(at[i]);
    }
  }
}

const grown = new T.Vector3(),
  anchor = new T.Vector3(),
  want = new T.Vector3(),
  turn = new T.Quaternion(),
  DOWN = new T.Vector3(0, -1, 0);
/** Something hanging from a joint: hair, the clapper. Swings, but springs back to how it rests. */
export class Dangle {
  private bob = new T.Vector3();
  private vel = new T.Vector3();
  private rest: T.Quaternion;
  private fresh = true;
  /** `stiff` 0 hangs freely; `most` is the furthest it swings, radians. */
  constructor(
    private joint: T.Object3D,
    private length: number,
    private stiff: number,
    private drag: number,
    private most: number,
  ) {
    this.rest = joint.quaternion.clone();
  }
  /** After the parent's world matrix is up to date. */
  update(s: Surroundings) {
    const { joint, bob, vel, length } = this,
      dt = Math.min(s.dt, 1 / 30);
    joint.parent!.getWorldQuaternion(turn);
    anchor.copy(joint.position).applyMatrix4(joint.parent!.matrixWorld);
    want.copy(DOWN).applyQuaternion(this.rest).applyQuaternion(turn).multiplyScalar(length).add(anchor);
    if (this.fresh || bob.distanceToSquared(anchor) > 1) {
      bob.copy(want);
      vel.set(0, 0, 0);
      this.fresh = false;
    }
    vel.addScaledVector(off.subVectors(want, bob), this.stiff * dt);
    vel.addScaledVector(off.subVectors(s.wind, vel), Math.min(1, this.drag * dt));
    vel.y -= 12 * dt;
    held.copy(bob).addScaledVector(vel, dt).sub(anchor).normalize();
    // Never further from rest than it can go.
    want.sub(anchor).normalize();
    const cos = clamp(held.dot(want), -1, 1),
      limit = Math.cos(this.most);
    if (cos < limit) {
      off.copy(held).addScaledVector(want, -cos).normalize();
      held.copy(want).multiplyScalar(limit).addScaledVector(off, Math.sin(this.most));
    }
    held.multiplyScalar(length).add(anchor);
    if (dt > 0) vel.subVectors(held, bob).divideScalar(dt).clampLength(0, 30);
    bob.copy(held);
    held.sub(anchor).normalize().applyQuaternion(turn.invert());
    joint.quaternion.setFromUnitVectors(want.copy(DOWN).applyQuaternion(this.rest), held).multiply(this.rest);
  }
}

const PANELS = 8;
const WAIST = { y: 0.094, r: 0.112 };
const HEM = { r: 0.186, drop: 0.228, long: 0.24 };
const REST = Math.atan2(HEM.r - WAIST.r, HEM.drop);
const THIGH = 0.082;
/** The smock below the belt: eight hinged panels that lag behind, belly out in a fall and ride over the thighs. */
export class Skirt {
  private panels: { joint: T.Object3D; dir: T.Vector3; axis: T.Vector3; a: number; v: number }[] = [];
  constructor(private hips: T.Object3D) {
    for (let i = 0; i < PANELS; i++) {
      const t = (i / PANELS) * Math.PI * 2,
        dir = new T.Vector3(Math.sin(t), 0, Math.cos(t)),
        joint = new T.Object3D();
      joint.position.copy(dir).multiplyScalar(WAIST.r).y = WAIST.y;
      hips.add(joint);
      this.panels.push({ joint, dir, axis: new T.Vector3(-dir.z, 0, dir.x), a: 0, v: 0 });
    }
  }
  /** For fuse(): every point hangs between its two nearest panels. */
  share: Share = (p) => {
    const at = (((Math.atan2(p.x, p.z - this.hips.position.z) / (Math.PI * 2)) * PANELS) + PANELS) % PANELS,
      i = Math.floor(at),
      k = at - i;
    return [[this.panels[i % PANELS].joint, 1 - k], [this.panels[(i + 1) % PANELS].joint, k]];
  };
  /** `legs` point from hip to knee and `flow` is the air going past, both in the hips' space. */
  update(dt: number, legs: readonly T.Vector3[], flow: T.Vector3, time: number, floor: number, size = 1, spring = 0, coat = 0) {
    this.hips.getWorldQuaternion(turn);
    // Let down: from the hip to below the knee.
    const long = 1 + 0.36 * coat;
    const up = across.copy(UP).applyQuaternion(turn.invert()),
      high = (this.hips.getWorldPosition(held).y - floor) / size;
    for (const p of this.panels) {
      // The highest the thighs hold this side of the cloth.
      let least = -0.16;
      for (let i = 0; i < 2; i++) {
        const t = legs[i];
        along.copy(t).normalize();
        thin.copy(p.dir).multiplyScalar(0.5).add(UP);
        thin.addScaledVector(along, -thin.dot(along)).normalize();
        for (const s of [0.55, 1]) {
          off.copy(t).multiplyScalar(s).addScaledVector(thin, THIGH);
          off.x += i ? -0.056 : 0.056;
          off.y -= 0.01;
          const wide = Math.abs(off.x * p.dir.z - off.z * p.dir.x),
            near = 1 - clamp((wide - 0.07) / 0.1);
          if (near <= 0) continue;
          const lift = Math.atan2(off.dot(p.dir) - WAIST.r, WAIST.y - off.y) - REST;
          least = Math.max(least, lift * near);
        }
      }
      const blown = clamp(flow.dot(p.dir) * 0.09, -0.5, 0.75) + clamp(flow.y * 0.065, -0.1, 1.05);
      const flap = Math.sin(time * 17 + p.dir.x * 5 + p.dir.z * 3) * Math.min(flow.length(), 14) * 0.009;
      p.v += ((blown + flap - p.a) * 190 - p.v * 17) * dt;
      p.a += p.v * dt;
      if (p.a < least) {
        p.a = least;
        p.v = Math.max(p.v, 0);
      }
      // Spreads on the floor when Ravel sits.
      for (let k = 0; k < 3; k++) {
        const t = REST + p.a;
        off.copy(p.dir).multiplyScalar(WAIST.r + HEM.long * long * Math.sin(t)).y = WAIST.y - HEM.long * long * Math.cos(t);
        const under = 0.012 - high - off.dot(up);
        if (under > 0) p.a += Math.min(0.5, under / (HEM.long * long));
      }
      p.a = Math.min(p.a, 1.9);
      p.joint.scale.y = long + 0.2 * spring;
      p.joint.quaternion.setFromAxisAngle(p.axis, p.a);
    }
  }
}
