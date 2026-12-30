import { Quaternion, Vector3 } from 'three';

type Point = { x: number; z: number };
export const radius = 8.25;

// Walking distances in a local chart, centred on the captain. Parallel transport
// keeps forward continuous over both poles and across the back of the planet.
export function normalAt(x: number, z: number, out: Vector3) {
  const length = Math.hypot(x, z),
    angle = length / radius;
  const k = length > 1e-9 ? Math.sin(angle) / length : 1 / radius;
  return out.set(x * k, Math.cos(angle), z * k);
}
function project(n: Vector3, p: Point) {
  const span = Math.hypot(n.x, n.z);
  const k = (radius * Math.atan2(span, n.y)) / Math.max(1e-12, span);
  p.x = n.x * k;
  p.z = n.z * k;
}
export class Orbit {
  orientation = new Quaternion();
  private turn = new Quaternion();
  private inverse = new Quaternion();
  private axis = new Vector3();
  private point = new Vector3();
  travel(x: number, z: number) {
    const distance = Math.hypot(x, z);
    this.axis.set(z, 0, -x).normalize();
    this.turn.setFromAxisAngle(this.axis, distance / radius);
    this.orientation.multiply(this.turn).normalize();
    this.inverse.copy(this.orientation).invert();
    this.turn.invert();
  }
  carry(p: Point) {
    project(normalAt(p.x, p.z, this.point).applyQuaternion(this.turn), p);
  }
  station(s: number, p: Point) {
    // Successive destinations follow one great circle around the orchard.
    this.point.set(0, Math.cos(s), -Math.sin(s)).applyQuaternion(this.inverse);
    project(this.point, p);
  }
}
