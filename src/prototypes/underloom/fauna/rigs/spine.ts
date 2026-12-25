import * as T from 'three';
import type { V3 } from '../../game/types';
import type { Joint } from './kit';

const a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3(),
  x = new T.Vector3(),
  y = new T.Vector3(),
  z = new T.Vector3(),
  m = new T.Matrix4(),
  q = new T.Quaternion(),
  parent = new T.Quaternion();

/**
 * A long back that goes where the front has been. Joints hang along their own -Y (aft) with +Z up, as `aim((0, 0, -1), (0, 1, 0))`
 * in tools/underloom/fauna_kit.py leaves them. Each point is towed by the one before it, so it cuts corners like a snake;
 * `wave` shifts the points sideways and up on top of that, without moving what they are towed by.
 */
export class Spine {
  /** Where the joints and the end are, in the world, before the wave. */
  at: V3[];
  /** Sharpest turn from one joint to the next, radians. */
  bend: number;
  private joints: Joint[];
  private len: number[];
  private shown: V3[];
  private fresh = true;
  private last = new T.Vector3(0, 1, 0);
  constructor(joints: Joint[], end: number, scale: number, bend = 0.6) {
    this.joints = joints;
    this.len = joints.map((_, i) => (joints[i + 1] ? joints[i + 1].at.length() : end) * scale);
    this.at = Array.from({ length: joints.length + 1 }, () => new T.Vector3());
    this.shown = this.at.map(() => new T.Vector3());
    this.bend = bend;
  }
  get length() {
    return this.len.reduce((s, l) => s + l, 0);
  }
  /** Forget where it was: laid out straight behind. */
  reset() {
    this.fresh = true;
  }
  /**
   * Call with matrices above the first joint up to date. `back` points aft out of the front of the body. `ease` 0..1 per step
   * straightens it out behind; `each` may move a point (on to a floor) before the next is hung from it.
   */
  step(back: V3, ease = 0, each?: (p: V3, i: number) => void) {
    const { at, len, joints } = this;
    at[0].copy(joints[0].o.position).applyMatrix4(joints[0].o.parent!.matrixWorld);
    a.copy(back).normalize();
    for (let i = 0; i < joints.length; i++) {
      const p = at[i + 1];
      if (this.fresh || p.distanceToSquared(at[i]) > (len[i] * 5) ** 2) p.copy(at[i]).addScaledVector(a, len[i]);
      b.copy(p).sub(at[i]).normalize();
      if (ease) b.lerp(a, ease).normalize();
      if (b.angleTo(a) > this.bend) {
        // Swing it back towards the last one until it is no worse than allowed.
        c.crossVectors(a, b);
        if (c.lengthSq() < 1e-8) c.set(0, 1, 0);
        b.copy(a).applyAxisAngle(c.normalize(), this.bend);
      }
      p.copy(at[i]).addScaledVector(b, len[i]);
      each?.(p, i + 1);
      a.copy(p).sub(at[i]).normalize();
      if (each) p.copy(at[i]).addScaledVector(a, len[i]);
    }
    this.fresh = false;
  }
  /** On to the joints. `wave` gives metres to the side and up for point i; `roll` radians about the back itself. */
  lay(up: V3, wave?: (i: number) => [side: number, lift: number], roll?: (i: number) => number) {
    const { at, joints, shown } = this;
    for (let i = 0; i <= joints.length; i++) {
      shown[i].copy(at[i]);
      const w = wave && i ? wave(i) : null;
      if (!w) continue;
      y.copy(at[i]).sub(at[i - 1]).normalize();
      x.crossVectors(up, y).normalize();
      shown[i].addScaledVector(x, w[0]).addScaledVector(up, w[1]);
    }
    joints[0].o.parent!.getWorldQuaternion(parent);
    for (let i = 0; i < joints.length; i++) {
      y.copy(shown[i]).sub(shown[i + 1]).normalize();
      z.copy(up).addScaledVector(y, -up.dot(y));
      if (z.lengthSq() < 0.02) z.copy(this.last);
      z.normalize();
      this.last.copy(z);
      if (roll) z.applyAxisAngle(y, roll(i));
      x.crossVectors(y, z);
      q.setFromRotationMatrix(m.makeBasis(x, y, z));
      joints[i].o.quaternion.copy(parent.invert()).multiply(q);
      parent.copy(q);
    }
  }
}
