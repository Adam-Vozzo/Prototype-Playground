import * as THREE from 'three';
import { shared } from '../../paint/materials';

/** How far the wet road's mirror sees (paint/painter.ts), and how far pictures of trees may reach past the points they hang on. */
const MIRROR = 420, LEAFY = 14;
/** A stretch's true shape: a box turned with the road, much tighter than a ball round it. */
export class Hull {
  private lo = new THREE.Vector3(1e9, 1e9, 1e9); private hi = new THREE.Vector3(-1e9, -1e9, -1e9); private c: number; private n: number;
  readonly corners: THREE.Vector3[] = [];
  constructor(geo: THREE.BufferGeometry, readonly origin: THREE.Vector3, heading: number) {
    const p = geo.getAttribute('position').array as Float32Array, c = (this.c = Math.cos(heading)), n = (this.n = Math.sin(heading)), { lo, hi } = this;
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i]!, y = p[i + 1]!, z = p[i + 2]!, a = x * c + z * n, b = -x * n + z * c;
      if (a < lo.x) lo.x = a; if (a > hi.x) hi.x = a; if (y < lo.y) lo.y = y; if (y > hi.y) hi.y = y; if (b < lo.z) lo.z = b; if (b > hi.z) hi.z = b;
    }
    lo.subScalar(LEAFY); hi.addScalar(LEAFY);
    for (let i = 0; i < 8; i++) { const a = i & 1 ? hi.x : lo.x, y = i & 2 ? hi.y : lo.y, b = i & 4 ? hi.z : lo.z; this.corners.push(new THREE.Vector3(a * this.c - b * this.n, y, a * this.n + b * this.c).add(origin)); }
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
    // Half a stretch of road past what the mirror sees: only its far-off flanks could show, behind everything nearer.
    if (mirrored && this.eye.distanceTo(hull.origin) > MIRROR + 80) return false;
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

/**
 * Puts the triangles the wet road can mirror first and the rest (the road itself, everything under the deck, hollows below it) last, so the mirror can
 * draw a shorter list. Returns the length of that list.
 */
export function mirrorFirst(geo: THREE.BufferGeometry): number {
  const P = geo.getAttribute('position').array as Float32Array, R = geo.getAttribute('aRoad').array as Float32Array, U = geo.getAttribute('uv').array as Float32Array, T = geo.getAttribute('aTint').array as Uint8Array;
  const n = P.length / 3, index = new Uint32Array(n); let front = 0, back = n;
  for (let i = 0; i < n; i += 3) {
    let above = false;
    for (let k = i; k < i + 3 && !above; k++) {
      const card = T[k * 4 + 3] === 65 ? U[k * 2 + 1]! : 0; // cards hang both ways from their middle
      above = Math.abs(R[k * 3 + 1]!) < 90 ? R[k * 3 + 2]! + card >= 0.04 : P[k * 3 + 1]! + card > -12;
    }
    if (above) { index[front++] = i; index[front++] = i + 1; index[front++] = i + 2; } else { index[--back] = i + 2; index[--back] = i + 1; index[--back] = i; }
  }
  geo.setIndex(new THREE.BufferAttribute(index, 1)); return front;
}
