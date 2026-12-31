import * as THREE from 'three';
import { LIGHT, NOISE } from '../paint/materials';
import { BLOOM, fxUniforms, layer, PAINT_OUT } from './brush';

const CAP = 64;
export const E = { SPEED: 0, SWISH: 1, BLOT: 3 } as const;

/** Strokes on the picture itself: speed lines, the swish of a near miss, ink let go at the end of a duel. Never over the road ahead. */
export class Edge {
  readonly mesh: THREE.Mesh;
  private geo = new THREE.InstancedBufferGeometry(); private out = new Float32Array(CAP * 12); private buffer: THREE.InstancedInterleavedBuffer; private n = 0;
  constructor() {
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    const b = this.buffer = new THREE.InstancedInterleavedBuffer(this.out, 12); b.setUsage(THREE.DynamicDrawUsage);
    ['iA', 'iB', 'iC'].forEach((k, i) => this.geo.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4))); this.geo.instanceCount = 0;
    const m = layer('edge', false, /* glsl */ `
precision highp float; in vec4 iA, iB, iC; out vec2 vQ; out vec3 vC; flat out vec4 vI; out float vA; uniform float uAspect, uFrame;
${LIGHT}
// Units: half the short side of the picture. iA: x, y, to x, to y · iB: half width, kind, seed, age · iC: colour, strength
void main() {
  vec2 a = iA.xy, b = iA.zw, along = b - a, side = normalize(vec2(-along.y, along.x)), q = position.xy;
  vec2 p = iB.y > 2.5 ? a + vec2(q.x, q.y * 2.0 - 1.0) * iB.x : a + along * q.y + side * q.x * iB.x;
  vQ = iB.y > 2.5 ? vec2(q.x, q.y * 2.0 - 1.0) : q; vI = vec4(iB.y, iB.z, floor(uFrame), iB.w); vA = iC.a; vC = iC.rgb;
  if (iB.y < 0.5) vC *= mix(uAmbUp * 0.8 + uHaze * 0.7 + uLamp * 0.25 * uElectric, uLamp * 0.75, uTunnel * 0.8);
  gl_Position = vec4(uAspect > 1.0 ? vec2(p.x / uAspect, p.y) : vec2(p.x, p.y * uAspect), 0.0, 1.0);
}`, /* glsl */ `
precision highp float; in vec2 vQ; in vec3 vC; flat in vec4 vI; in float vA;
${NOISE}${PAINT_OUT}${BLOOM}
void main() {
  float y = vQ.y, seed = vI.y, t = vI.w; int k = int(vI.x + 0.5);
  if (k == ${E.SPEED}) {
    float w = pow(y, 0.6) * (1.0 - 0.25 * y), d = abs(vQ.x) / max(w, 0.01); if (d > 1.0) discard;
    float dry = vnoise(vec2(vQ.x * 5.0 + seed * 80.0, y * 0.8)) * 0.6 + vnoise(vec2(vQ.x * 13.0 + seed * 20.0, y * 2.6)) * 0.4;
    float a = smoothstep(-0.03, 0.03, dry - 0.62 + 0.26 * y) * vA * smoothstep(0.0, 0.35, y); if (a < 0.01) discard; lay(vC, a, 0.0);
  } else if (k == ${E.SWISH}) {
    // A dry brush whipped past: it lands heavy, then the hairs part.
    float s = abs(seed), bow = vQ.x + (y - y * y) * 1.1 * sign(seed), w = 0.5 * pow(y, 0.7) * (1.0 - 0.6 * smoothstep(0.75, 1.0, y)), d = abs(bow) / max(w, 0.01); if (d > 1.0) discard;
    float hair = vnoise(vec2(bow * 9.0 + s * 70.0, y * 1.1)) * 0.6 + vnoise(vec2(bow * 24.0 + s * 30.0, y * 2.4)) * 0.4;
    float a = step(0.4 + 0.3 * d * d + 0.16 * (1.0 - y) + t * 0.42, hair + 0.08) * vA * smoothstep(0.0, 0.12, y) * (1.0 - t * t); if (a < 0.01) discard;
    lay(vC, a, 0.0);
  } else {
    vec2 ink = inkBloom(vQ, seed, t); if (ink.x < 0.01) discard; lay(vC * mix(1.1, 0.55, ink.y), ink.x * vA, 0.0);
  }
}`, fxUniforms, false);
    this.mesh = new THREE.Mesh(this.geo, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 50; this.mesh.visible = false;
  }
  begin(): void { this.n = 0; }
  /** From (x0, y0) to (x1, y1), in halves of the short side from the middle of the picture. */
  stroke(kind: number, x0: number, y0: number, x1: number, y1: number, width: number, seed: number, age: number, r: number, g: number, b: number, a: number): void {
    if (this.n >= CAP || a < 0.01) return; const o = this.n++ * 12, O = this.out;
    O[o] = x0; O[o + 1] = y0; O[o + 2] = x1; O[o + 3] = y1; O[o + 4] = width; O[o + 5] = kind; O[o + 6] = seed; O[o + 7] = age; O[o + 8] = r; O[o + 9] = g; O[o + 10] = b; O[o + 11] = a;
  }
  flush(): void { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.buffer.clearUpdateRanges(); this.buffer.addUpdateRange(0, this.n * 12); this.buffer.needsUpdate = true; } }
  dispose(): void { this.geo.dispose(); }
}
