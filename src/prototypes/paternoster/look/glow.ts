/** Light you can see: soft additive shapes around bulbs, under lamps and over loot. One draw call, rebuilt every frame. */
import * as THREE from 'three';
import type { WorldUniforms } from './material';

const MAX = 128;
const FLOATS = 12;

const VERT = /* glsl */ `
attribute vec4 iA;
attribute vec4 iB;
attribute vec4 iC;
varying vec2 vP;
varying vec4 vC;
varying vec2 vK;
void main() {
  // iA: position, half-width.  iB: colour, kind.  iC: height, seed
  vP = position.xy;
  vC = iB;
  vK = iC.xy;
  vec4 m;
  if (iB.w < 0.5) {
    m = viewMatrix * vec4(iA.xyz, 1.0);
    m.xy += position.xy * iA.w;
    // step towards the camera, so a bulb against a wall isn't cut in half
    m.xyz *= 1.0 - 0.5 / length(m.xyz);
  } else {
    // upright, facing south, where the camera always is
    vec3 p = iA.xyz;
    float y = position.y * 0.5 + 0.5;
    float w = iB.w < 1.5 ? mix(1.0, 0.16, y) : 1.0;
    p.x += position.x * iA.w * w;
    p.y += iB.w < 1.5 ? (y - 1.0) * iC.x : y * iC.x;
    m = viewMatrix * vec4(p, 1.0);
  }
  gl_Position = projectionMatrix * m;
}`;
const FRAG = /* glsl */ `
varying vec2 vP;
varying vec4 vC;
varying vec2 vK;
uniform float uTime;
float bayer(vec2 p) {
  ivec2 i = ivec2(p) & 3;
  int x = i.x ^ i.y;
  int v = ((x & 1) << 3) | ((i.y & 1) << 2) | (x & 2) | ((i.y & 2) >> 1);
  return (float(v) + 0.5) / 16.0;
}
void main() {
  float f;
  if (vC.w < 0.5) {
    float r = length(vP);
    float g = max(0.0, 1.0 - r);
    f = g * g * 0.5 + max(0.0, 1.0 - r * 4.0) * 0.5;
  } else if (vC.w < 1.5) {
    float y = vP.y * 0.5 + 0.5;
    float x = max(0.0, 1.0 - abs(vP.x));
    f = min(1.0, x * 1.6) * y * y * 0.55;
  } else {
    float y = vP.y * 0.5 + 0.5;
    float x = abs(vP.x);
    float up = fract(y * 2.2 - uTime * 0.55 + vK.y);
    f = (max(0.0, 1.0 - x * 2.6) * 0.95 + max(0.0, 1.0 - x) * 0.34) * (1.0 - y) * (1.0 - y * 0.4) * (0.75 + 0.5 * step(0.82, up));
  }
  // light in a few steps with a stipple between them, like everything else here
  f = floor(f * 10.0 + bayer(gl_FragCoord.xy)) / 10.0;
  if (f <= 0.0) discard;
  gl_FragColor = vec4(vC.rgb * f, 1.0);
}`;

export class Glows {
  readonly mesh: THREE.Mesh;
  private data = new Float32Array(MAX * FLOATS);
  private buf: THREE.InstancedInterleavedBuffer;
  private geo = new THREE.InstancedBufferGeometry();
  private n = 0;

  constructor(world: WorldUniforms) {
    const quad = new THREE.PlaneGeometry(2, 2);
    this.geo.index = quad.index;
    this.geo.setAttribute('position', quad.attributes.position);
    this.buf = new THREE.InstancedInterleavedBuffer(this.data, FLOATS, 1).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedInterleavedBuffer;
    ['iA', 'iB', 'iC'].forEach((k, i) => this.geo.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)));
    this.geo.instanceCount = 0;
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: { uTime: world.uTime },
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(this.geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 8;
  }

  private put(x: number, y: number, z: number, w: number, r: number, g: number, b: number, kind: number, h: number, seed: number): void {
    if (this.n >= MAX) return;
    this.data.set([x, y, z, w, r, g, b, kind, h, seed, 0, 0], this.n++ * FLOATS);
  }
  /** Round glow, `r` metres across the radius. Colours are 0–1 and multiply out to brightness. */
  halo(x: number, y: number, z: number, r: number, cr: number, cg: number, cb: number): void {
    this.put(x, y, z, r, cr, cg, cb, 0, 0, 0);
  }
  /** Shaft of light hanging from (x, y, z), `h` long and `w` to each side at the bottom. */
  cone(x: number, y: number, z: number, w: number, h: number, cr: number, cg: number, cb: number): void {
    this.put(x, y, z, w, cr, cg, cb, 1, h, 0);
  }
  /** Column standing on the ground at (x, y, z). */
  pillar(x: number, y: number, z: number, w: number, h: number, cr: number, cg: number, cb: number, seed: number): void {
    this.put(x, y, z, w, cr, cg, cb, 2, h, seed);
  }

  /** Called once a frame by the stage, after everybody has added theirs. */
  flush(): void {
    this.geo.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    if (this.n) {
      this.buf.clearUpdateRanges();
      this.buf.addUpdateRange(0, this.n * FLOATS);
      this.buf.needsUpdate = true;
    }
    this.n = 0;
  }
}
