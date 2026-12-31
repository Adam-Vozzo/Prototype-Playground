import * as THREE from 'three';
import type { Leg } from '../core/leg';
import { LIGHT, NOISE } from '../paint/materials';
import { fxUniforms, layer, PAINT_OUT } from './brush';
import { locate } from './sprites';

const CAP = 1400;

/** Rubber on the road and paint on the wall. They stay until 1,400 newer ones have been laid. One draw call. */
export class Marks {
  readonly mesh: THREE.Mesh;
  private geo = new THREE.BufferGeometry(); private next = 0; private made = 0; private lo = CAP; private hi = -1; private wrapped = false;
  private pos = new Float32Array(CAP * 12); private tint = new Uint8Array(CAP * 16); private uv = new Float32Array(CAP * 12); private road = new Float32Array(CAP * 12);
  /** Where each pen last touched: left and right edge in the world, so the next stretch joins on. */
  private pens = new Map<number, { x: Float32Array; s: number; u: number; a: number; age: number; road: Float32Array }>();
  constructor() {
    const add = (name: string, a: THREE.TypedArray, n: number, norm = false): void => { const b = new THREE.BufferAttribute(a, n, norm); b.setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute(name, b); };
    add('position', this.pos, 3); add('aTint', this.tint, 4, true); add('aUv', this.uv, 3); add('aRoad', this.road, 3);
    const ix = new Uint16Array(CAP * 6); for (let i = 0; i < CAP; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 3, i * 4, i * 4 + 3, i * 4 + 2], i * 6);
    this.geo.setIndex(new THREE.BufferAttribute(ix, 1)); this.geo.setDrawRange(0, 0);
    const m = layer('marks', false, /* glsl */ `
precision highp float; in vec4 aTint; in vec3 aUv, aRoad; out vec4 vT; out vec3 vU; out vec3 vL; out float vD; vec3 vWorld; // where the light is asked for
${LIGHT}
void main() { vec4 v = viewMatrix * vec4(position, 1.0); vD = length(v.xyz); vT = aTint; vU = aUv; vWorld = position; vL = uAmbUp + lampLight(aRoad, vec3(0.0, 1.0, 0.0)); gl_Position = projectionMatrix * v; float z = v.z + 0.03 + 0.004 * vD; gl_Position.z = -(projectionMatrix[2][2] * z + projectionMatrix[3][2]) / z * gl_Position.w; } // lifted a few centimetres, never through a car`, /* glsl */ `
precision highp float; in vec4 vT; in vec3 vU, vL; in float vD; uniform float uHazeDensity;
${NOISE}${PAINT_OUT}
void main() {
  // vU: metres along, across -1…1, 0 rubber / 1 paint
  float x = abs(vU.y), n = vnoise(vec2(vU.x * 1.3, vU.y * 3.0)), grit = vnoise(vec2(vU.x * 0.9, vU.y * 11.0 + 5.0)); float a;
  if (vU.z < 0.5) a = smoothstep(1.0, 0.72, x + (n - 0.5) * 0.35) * (0.5 + 0.5 * smoothstep(0.3, 0.6, grit)) * mix(1.0, 1.25, smoothstep(0.45, 0.75, x)); // two darker edges, like a loaded tyre
  else a = step(0.34 + x * 0.3, grit * 0.7 + n * 0.3);
  a *= vT.a * exp(-vD * uHazeDensity * 1.4); if (a < 0.02) discard;
  lay(vT.rgb * vL, min(a, 0.95), 0.0);
}`, fxUniforms);
    this.mesh = new THREE.Mesh(this.geo, m); this.mesh.frustumCulled = this.mesh.visible = false; this.mesh.renderOrder = 1;
    // Uploaded by now: only what's drawn after this needs sending. (Several steps can pass between two pictures.)
    this.mesh.onBeforeRender = () => { this.lo = CAP; this.hi = -1; this.wrapped = false; };
  }

  /**
   * Drag a pen along: the same `pen` number joins up, a gap in time or place starts anew.
   * On the road it lies flat, `width` metres across; on a wall (`wall` -1/1) it stands, centred on height h.
   */
  drag(pen: number, leg: Leg, s: number, d: number, h: number, width: number, wall: number, r: number, g: number, b: number, a: number, now: number): void {
    let p = this.pens.get(pen); if (!p) { p = { x: new Float32Array(6), s: -1e9, u: 0, a: 0, age: -9, road: new Float32Array(6) }; this.pens.set(pen, p); }
    const at = locate(leg, s, d, h), A = here, R = hereRoad;
    if (wall) { A[0] = at.x; A[1] = at.y - width / 2; A[2] = at.z; A[3] = at.x; A[4] = at.y + width / 2; A[5] = at.z; }
    else { const w = width / 2; A[0] = at.x - at.rx * w; A[1] = at.y - at.ry * w; A[2] = at.z - at.rz * w; A[3] = at.x + at.rx * w; A[4] = at.y + at.ry * w; A[5] = at.z + at.rz * w; }
    R[0] = s; R[1] = d - (wall ? 0 : width / 2); R[2] = h; R[3] = s; R[4] = d + (wall ? 0 : width / 2); R[5] = h;
    const gx = A[0]! - p.x[0]!, gz = A[2]! - p.x[2]!, step = Math.sqrt(gx * gx + gz * gz), joined = now - p.age < 0.12 && step < 6;
    if (joined && step < 0.45) return;
    if (joined) {
      const i = this.next, o = i * 12, P = this.pos, U = this.uv, T = this.tint;
      P.set(p.x, o); P.set(A, o + 6); this.road.set(p.road, o); this.road.set(R, o + 6);
      for (let k = 0; k < 4; k++) { const e = k < 2 ? p.u : p.u + step; U[o + k * 3] = e; U[o + k * 3 + 1] = k % 2 ? 1 : -1; U[o + k * 3 + 2] = wall ? 1 : 0; const c = i * 16 + k * 4; T[c] = r * 255; T[c + 1] = g * 255; T[c + 2] = b * 255; T[c + 3] = Math.min(1, k < 2 ? p.a : a) * 255; }
      this.lo = Math.min(this.lo, i); this.hi = Math.max(this.hi, i); this.next = (i + 1) % CAP; if (!this.next) this.wrapped = true; this.made = Math.min(CAP, this.made + 1); p.u += step;
    }
    p.x.set(A); p.road.set(R); p.a = joined ? a : 0; p.age = now;
  }

  flush(): void {
    if (this.hi < 0) return;
    this.geo.setDrawRange(0, this.made * 6); this.mesh.visible = true;
    for (const k in this.geo.attributes) {
      const a = this.geo.attributes[k] as THREE.BufferAttribute, n = a.itemSize * 4; a.clearUpdateRanges();
      // Wrapped round the end this frame: send it all, once.
      if (this.wrapped) a.addUpdateRange(0, CAP * n); else a.addUpdateRange(this.lo * n, (this.hi - this.lo + 1) * n);
      a.needsUpdate = true;
    }
  }
  clear(): void { this.next = this.made = 0; this.pens.clear(); this.geo.setDrawRange(0, 0); this.mesh.visible = false; this.lo = CAP; this.hi = -1; }
  dispose(): void { this.geo.dispose(); }
}
const here = new Float32Array(6), hereRoad = new Float32Array(6);
