import * as T from 'three';
import { normalAt, radius } from './orbit.ts';
import type { Flock } from './flock';

// x,z are distances on the unrolled sheet. Keep neighbours on their own
// layer even when another section of the same floor is inches overhead.
export class Fold {
  private orientation = new T.Quaternion();
  dream: number;
  t = 0;
  strength = 0;
  flip = 0;
  constructor(dream: number) {
    this.dream = dream;
  }
  update(game: Flock, t: number, dt: number, calm: boolean) {
    if (game.orbit) this.orientation.copy(game.orbit.orientation);
    this.t = calm ? 0 : t;
    const wish = calm ? 0 : game.radius / 10;
    this.strength += (wish - this.strength) * (1 - Math.exp(-dt * 3.8));
    this.flip += (game.tuned / game.goal - this.flip) * (1 - Math.exp(-dt * 1.7));
  }
  sample(x: number, z: number, out: T.Vector3) {
    const t = this.t;
    switch (this.dream) {
      case 3: {
        const seam = 10 + 1.6 * Math.cos(z * 0.14 + t * 0.34);
        const r = 6.3 + 0.6 * Math.sin(t * 0.61);
        const a = Math.max(0, Math.abs(x) - seam) / r;
        return out.set(
          Math.sign(x) * (Math.min(Math.abs(x), seam) + r * Math.sin(a)),
          r * (1 - Math.cos(a)) + 0.6 * Math.cos(z * 0.27 + t * 0.53),
          z,
        );
      }
      case 4: {
        const r = 9.6 + 0.71 * Math.sin(0.52 * t);
        const a = Math.max(0, -z - 1) / r;
        return out.set(
          x,
          r * (1 - Math.cos(a)) + 0.3 * Math.sin(x * 0.43 + z * 0.36 + t * 1.5),
          Math.max(z, -1) - r * Math.sin(a),
        );
      }
      case 5: {
        // The tape winds through a full turn along its length.
        const a = (8 - z) * 0.113 + 0.21 * Math.sin(t * 0.71 + z * 0.09);
        return out.set(
          x * Math.cos(a) + 2.7 * Math.sin(z * 0.17),
          x * Math.sin(a) + 2.35 * Math.sin(z * 0.22 + 1.1),
          z,
        );
      }
      case 6: {
        const r = 8.42 - 1.45 * this.strength + 0.56 * Math.sin(t * 0.53 + z * 0.13);
        const a = (Math.sign(x) * Math.max(0, Math.abs(x) - 4.5)) / r;
        const quilt = 0.29 * Math.cos(x * 1.07) * Math.cos(z * 1.07);
        return out.set(
          T.MathUtils.clamp(x, -4.5, 4.5) + (r - quilt) * Math.sin(a),
          r - (r - quilt) * Math.cos(a) + 0.67 * Math.cos(z * 0.36 + t * 0.61),
          z,
        );
      }
      case 7:
        return normalAt(x, z, out).multiplyScalar(radius).applyQuaternion(this.orientation);
      case 8: {
        // The last transmission spools up as the herd is broadcast.
        const a = (10 - z) / (11.6 - 2.02 * this.flip) + 0.13 * Math.sin(0.63 * t + z * 0.13);
        const r = 10 + 0.071 * z + 0.58 * Math.sin(0.37 * t + x * 0.24);
        return out.set(x + 2.2 * Math.sin(a), 10 - r * Math.cos(a), -r * Math.sin(a));
      }
      default:
        return out.set(x, 0, z);
    }
  }

  private p = new T.Vector3();
  private u = new T.Vector3();
  private n = new T.Vector3();
  private w = new T.Vector3();
  private matrix = new T.Matrix4();
  private globe = new T.Matrix4();
  // Borrowed until the next call. The order of the cross products makes
  // "up" point into the curl, including on the ceiling.
  private other = new T.Vector3();
  frame = (x: number, z: number, span = 0.015) => {
    const { p, u, n, w, matrix } = this;
    this.sample(x, z, p);
    if (this.dream === 7) {
      const axis = this.n.set(z, 0, -x).normalize();
      matrix.makeRotationAxis(axis, Math.hypot(x, z) / radius);
      this.globe.makeRotationFromQuaternion(this.orientation);
      return matrix.premultiply(this.globe).setPosition(p);
    }
    this.sample(x + span, z, u)
      .sub(this.sample(x - span, z, this.other))
      .normalize();
    this.sample(x, z + span, w).sub(this.sample(x, z - span, this.other));
    n.crossVectors(w, u).normalize();
    w.crossVectors(u, n);
    return matrix.makeBasis(u, n, w).setPosition(p);
  };
}
