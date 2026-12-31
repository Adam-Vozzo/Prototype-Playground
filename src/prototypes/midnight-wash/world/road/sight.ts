import * as THREE from 'three';
import { shared } from '../../paint/materials';
import type { Mesher } from '../../paint/mesher';

/** How far the wet road's mirror sees (paint/painter.ts), and how far pictures of trees may reach past the points they hang on. */
const MIRROR = 420, LEAFY = 14;
/** A stretch's true shape: a box turned with the road, much tighter than a ball round it. */
export class Hull {
  readonly corners: THREE.Vector3[] = []; readonly ball = new THREE.Sphere();
  /** `lo` and `hi` are along the turned axes and measured from `origin`. */
  constructor(lo: THREE.Vector3, hi: THREE.Vector3, readonly origin: THREE.Vector3, heading: number) {
    const c = Math.cos(heading), n = Math.sin(heading), at = (a: number, y: number, b: number): THREE.Vector3 => new THREE.Vector3(a * c - b * n, y, a * n + b * c);
    this.ball.set(at((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, (lo.z + hi.z) / 2), lo.distanceTo(hi) / 2);
    lo.subScalar(LEAFY); hi.addScalar(LEAFY);
    for (let i = 0; i < 8; i++) this.corners.push(at(i & 1 ? hi.x : lo.x, i & 2 ? hi.y : lo.y, i & 4 ? hi.z : lo.z).add(origin));
  }
}

/** Works out once a frame which stretches the camera sees, and which the mirror sees. */
export class Sight {
  private frustum = new THREE.Frustum(); private m = new THREE.Matrix4(); private eye = new THREE.Vector3(); private ahead = new THREE.Vector3(); private v = new THREE.Vector3();
  look(camera: THREE.PerspectiveCamera): void {
    this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse.copy(camera.matrixWorld).invert()));
    this.eye.setFromMatrixPosition(camera.matrixWorld); this.ahead.set(0, 0, -1).transformDirection(camera.matrixWorld);
  }
  /** Seen straight on, or (mirrored) upside down in the road. A box is out only when all of it is behind one side of the view. */
  private sees(hull: Hull, mirrored: boolean): boolean {
    const up = shared.uRoadUp.value, at = shared.uRoadAt.value, V = this.v; let near = Infinity;
    // Measured by leaving each out in turn: stretches whose middle is this far off change nothing you can see in the road.
    if (mirrored && this.eye.distanceTo(hull.origin) > 320) return false;
    for (const p of this.frustum.planes) {
      let out = true;
      for (const c of hull.corners) { V.copy(c); if (mirrored) V.addScaledVector(up, -2 * ((c.x - at.x) * up.x + (c.y - at.y) * up.y + (c.z - at.z) * up.z)); if (p.distanceToPoint(V) >= 0) { out = false; break; } }
      if (out) return false;
    }
    if (mirrored) { for (const c of hull.corners) near = Math.min(near, V.copy(c).sub(this.eye).dot(this.ahead)); if (near > MIRROR) return false; }
    return true;
  }
  /** Layer 0 is drawn in both, layer 1 only in the picture. */
  sort(mesh: THREE.Mesh, hull: Hull): void { const both = this.sees(hull, true), seen = both || this.sees(hull, false); mesh.visible = seen; mesh.layers.mask = both ? 1 : 2; }
}

/** Corners looked at between two rests: well under a millisecond's worth. */
const SOME = 9000;
/**
 * Goes over a new stretch once, resting now and then. Finds its hull, and fills `index` with the triangles the wet road can mirror first and the rest
 * (the road itself, everything under the deck, hollows below it) last, so the mirror can draw a shorter list: `mirrored` is how long that is.
 */
export function* survey(a: ReturnType<Mesher['views']>, index: Uint32Array, origin: THREE.Vector3, heading: number): Generator<void, { hull: Hull; mirrored: number }> {
  const P = a.position.array as Float32Array, R = a.aRoad.array as Float32Array, U = a.uv.array as Float32Array, T = a.aTint.array as Uint8Array, n = a.position.count, c = Math.cos(heading), s = Math.sin(heading);
  let front = 0, back = n, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < n; i += 3) {
    if (i % SOME === 0 && i) yield;
    let above = false;
    for (let k = i; k < i + 3; k++) {
      const x = P[k * 3]!, y = P[k * 3 + 1]!, z = P[k * 3 + 2]!, u = x * c + z * s, v = -x * s + z * c;
      if (u < x0) x0 = u; if (u > x1) x1 = u; if (y < y0) y0 = y; if (y > y1) y1 = y; if (v < z0) z0 = v; if (v > z1) z1 = v;
      if (above) continue;
      const card = T[k * 4 + 3] === 65 ? U[k * 2 + 1]! : 0; // cards hang both ways from their middle
      above = Math.abs(R[k * 3 + 1]!) < 90 ? R[k * 3 + 2]! + card >= 0.04 : y + card > -12;
    }
    if (above) { index[front++] = i; index[front++] = i + 1; index[front++] = i + 2; } else { index[--back] = i + 2; index[--back] = i + 1; index[--back] = i; }
  }
  return { hull: new Hull(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1), origin, heading), mirrored: front };
}
