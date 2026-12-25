/** The shaders behind fx.ts. Everything is an instanced quad, box or strip; see-through is always a stipple, never a blur. */
import * as THREE from 'three';
import { LIGHT_GLSL, type WorldUniforms } from './material';

const INST = /* glsl */ `
attribute vec4 iA, iB, iC, iD;
uniform vec2 uSnap;
`;

/** Solid scraps: A = position + 1 if pointed, B = axis + angle, C = colour + glow, D = size. */
const SOLID_V = /* glsl */ `
${INST}
varying vec3 vCol, vWorld, vNor;
varying float vGlow;
vec3 spin(vec3 v, vec3 k, float a) {
  float c = cos(a), s = sin(a);
  return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c);
}
void main() {
  vec3 p = position;
  if (iA.w > 0.5) p.xz *= p.y > 0.0 ? 0.1 : 1.0;
  p = spin(p * iD.xyz, iB.xyz, iB.w);
  vNor = spin(normal, iB.xyz, iB.w);
  vWorld = iA.xyz + p;
  vCol = iC.rgb;
  vGlow = iC.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}`;
const SOLID_F = /* glsl */ `
varying vec3 vCol, vWorld, vNor;
varying float vGlow;
${LIGHT_GLSL}
void main() {
  vec3 l = lightAt(vWorld, normalize(vNor)) * 1.1 + 0.08;
  vec3 o = vCol * mix(l, vec3(1.1), vGlow);
  gl_FragColor = vec4(mix(o, uFog, fogAt(vWorld) * (1.0 - vGlow * 0.7)), 1.0);
}`;

/**
 * Flat things that face the camera: A = position + size, B = tail (ribbons) + turn, C = colour + alpha,
 * D = shape, glow, seed, pull towards the camera. Shapes: 0 streak, 1 puff, 2 star, 3 arc of current, 4 drop, 5 beam, 6 disc.
 */
const SPRITE_V = /* glsl */ `
${INST}
varying vec2 vP;
varying vec4 vC, vD;
varying vec3 vWorld;
void main() {
  vP = position.xy * 2.0;
  vC = iC;
  vD = iD;
  vWorld = iA.xyz;
  float shape = iD.x;
  vec4 m = viewMatrix * vec4(iA.xyz, 1.0);
  if (shape < 0.5 || shape == 3.0 || shape == 5.0) {
    // a ribbon from the head back along the tail, never thinner than a pixel
    vec4 a = projectionMatrix * m;
    vec4 b = projectionMatrix * viewMatrix * vec4(iA.xyz - iB.xyz, 1.0);
    vec2 pa = a.xy / a.w * uSnap, pb = b.xy / b.w * uSnap;
    vec2 d = pa - pb;
    float len = length(d);
    d = len > 0.4 ? d / len : vec2(0.0, 1.0);
    float k = position.y + 0.5;
    float w = max(iA.w * projectionMatrix[1][1] * uSnap.y / a.w, shape < 0.5 ? 1.35 : 2.0);
    vec2 q = mix(pb - d * 0.6, pa + d * 0.6, k) + vec2(-d.y, d.x) * position.x * w;
    vec4 c = mix(b, a, k);
    gl_Position = vec4(q / uSnap * c.w, c.z, c.w);
  } else {
    float c = cos(iB.w), s = sin(iB.w);
    m.xyz *= 1.0 - iD.w / length(m.xyz);
    m.xy += mat2(c, s, -s, c) * position.xy * iA.w;
    gl_Position = projectionMatrix * m;
  }
}`;
const SPRITE_F = /* glsl */ `
varying vec2 vP;
varying vec4 vC, vD;
varying vec3 vWorld;
${LIGHT_GLSL}
void main() {
  float by = bayer(gl_FragCoord.xy);
  float shape = vD.x, glow = vD.y, seed = vD.z;
  vec3 c = vC.rgb;
  float a = vC.a;
  float r = length(vP);
  if (shape < 0.5) {
    float k = vP.y * 0.5 + 0.5;
    a *= 0.15 + 1.2 * k;
    c = mix(c, vec3(1.0, 0.97, 0.86), k * k * 0.75 * glow);
  } else if (shape < 1.5) {
    float an = atan(vP.y, vP.x);
    float e = r + 0.13 * sin(an * 3.0 + seed * 9.0) + 0.07 * sin(an * 5.0 - seed * 5.0);
    // it's eaten away from the edge instead of thinning to a few stray dots
    a = clamp((a * 1.35 - e) * 2.4, 0.0, 0.84);
    c *= 0.86 + 0.3 * step(0.05, vP.y + vP.x * 0.4 - 0.2 * sin(seed * 7.0));
  } else if (shape < 2.5) {
    float an = atan(vP.y, vP.x);
    // four long points and four short ones between them
    float e = r / max(1.0 / (1.0 + 6.5 * abs(sin(an * 2.0))), 0.56 / (1.0 + 5.0 * abs(cos(an * 2.0))));
    if (e > 1.0) discard;
    c = e < 0.55 ? vec3(1.0, 0.99, 0.94) : c;
  } else if (shape < 3.5) {
    float k = vP.y * 0.5 + 0.5;
    float z = k * 5.0 + seed * 7.0;
    float off = (abs(fract(z) - 0.5) * 4.0 - 1.0) * (0.35 + 0.65 * fract(sin(floor(z * 2.0) * 12.7) * 43.7)) * (1.0 - abs(k * 2.0 - 1.0) * 0.7);
    float dx = abs(vP.x - off * 0.7);
    if (dx > 0.34) discard;
    c = dx < 0.17 ? vec3(1.0) : c;
  } else if (shape < 4.5) {
    if (r > 1.0) discard;
    c *= vP.x < 0.1 && vP.y > 0.1 ? 1.35 : 0.95;
  } else if (shape < 5.5) {
    float x = abs(vP.x);
    c = x < 0.45 ? mix(c, vec3(1.0), 0.75) : c;
    a *= x < 0.5 ? 1.0 : 0.6;
  } else {
    if (r > 1.0) discard;
    a *= r < 0.72 ? 1.0 : 0.55;
  }
  if (a <= by) discard;
  if (glow < 0.99) c *= mix(lightAt(vWorld, vec3(0.0, 1.0, 0.0)) + 0.06, vec3(1.1), glow);
  gl_FragColor = vec4(mix(c, uFog, fogAt(vWorld) * (1.0 - glow * 0.7)), 1.0);
}`;

/**
 * Things lying on the floor: A = position + yaw, B = width or radius, length, half arc, kind, C = colour + alpha, D = progress, fade.
 * Kinds: 0 blob shadow, 1 ring, 2 circle, 3 lane, 4 fan.
 */
const FLOOR_V = /* glsl */ `
${INST}
varying vec2 vP;
varying vec4 vB, vC, vD;
varying vec3 vWorld;
void main() {
  vB = iB;
  vC = iC;
  vD = iD;
  const float pad = 0.12;
  vec2 q = position.xy;
  vec2 p = iB.w == 3.0 ? vec2(q.x * (iB.x + 2.0 * pad), (q.y + 0.5) * (iB.y + 2.0 * pad) - pad) : q * 2.0 * (iB.x + pad);
  vP = p;
  float c = cos(iA.w), s = sin(iA.w);
  vWorld = iA.xyz + vec3(p.x * c + p.y * s, 0.0, p.y * c - p.x * s);
  vec4 m = viewMatrix * vec4(vWorld, 1.0);
  // danger is drawn over kerbs and stair noses, but behind anybody standing in it
  m.xyz *= 1.0 - (iB.w < 0.5 ? 0.05 : 0.3) / length(m.xyz);
  gl_Position = projectionMatrix * m;
}`;
const FLOOR_F = /* glsl */ `
varying vec2 vP;
varying vec4 vB, vC, vD;
varying vec3 vWorld;
${LIGHT_GLSL}
void main() {
  float by = bayer(gl_FragCoord.xy);
  float kind = vB.w;
  float r = length(vP);
  if (kind < 0.5) {
    float e = 1.0 - r / vB.x;
    if (e <= 0.0) discard;
    float a = e > 0.42 ? 0.62 : e > 0.16 ? 0.42 : 0.22;
    gl_FragColor = vec4(uFog * 0.35, a * vC.a * (1.0 - fogAt(vWorld)));
    return;
  }
  float px = max(length(dFdx(vP)), length(dFdy(vP)));
  if (kind < 1.5) {
    float k = vD.x;
    float R = vB.x * (0.3 + 0.7 * (1.0 - (1.0 - k) * (1.0 - k)));
    float d = R - r;
    float w = min(1.3, vB.x * 0.3) * (1.0 - k) + px * 1.5;
    if (d < 0.0 || d > w) discard;
    if (d > px * 1.6 && (1.0 - d / w) * (1.0 - k) * 0.6 < by) discard;
    if (1.2 - k < by) discard;
    gl_FragColor = vec4(d < px * 1.6 ? mix(vC.rgb, vec3(1.0, 0.97, 0.9), 0.35) : vC.rgb, 1.0);
    return;
  }
  float d, along;
  if (kind < 2.5) {
    d = r - vB.x;
    along = r / vB.x;
  } else if (kind < 3.5) {
    d = max(abs(vP.x) - vB.x * 0.5, max(-vP.y, vP.y - vB.y));
    along = vP.y / vB.y;
  } else {
    float an = abs(atan(vP.x, vP.y)) - vB.z;
    float side = an < 1.5 ? sin(an) * r : r;
    d = max(r - vB.x, vB.z > 3.13 ? -r : side);
    along = r / vB.x;
  }
  if (d > 0.0) discard;
  float k = vD.x, fade = vD.y;
  if (fade < by) discard;
  // settings: "Clearer danger" doubles the edge and fills it in
  bool plain = vC.a > 1.5;
  bool rim = d > -px * (plain ? 3.6 : 1.7);
  bool full = along <= k;
  bool front = !full ? false : along > k - px * 1.4 / (kind < 3.5 && kind > 2.5 ? vB.y : vB.x) && k < 0.985;
  vec3 c = vC.rgb;
  float a;
  if (rim) { c = mix(c, vec3(1.0, 0.95, 0.7), plain ? 0.95 : 0.72); a = 1.0; }
  else if (front) { c = mix(c, vec3(1.0, 0.82, 0.6), 0.6); a = 1.0; }
  else if (full) { a = plain ? 1.0 : 0.68 + 0.32 * smoothstep(0.8, 1.0, k); c *= plain ? 1.25 : 1.05; }
  else {
    // warning tape creeping across the part that hasn't filled yet
    float tape = fract((vP.x + vP.y) * 1.25 - uTime * 0.35);
    a = plain ? (tape < 0.5 ? 0.8 : 0.5) : tape < 0.5 ? 0.46 : 0.2;
    c *= 0.92;
  }
  if (a <= by) discard;
  gl_FragColor = vec4(c, 1.0);
}`;

/** Marks that stay: A = position + yaw, B = size, seed, –, kind (0 scorch, 1 oil, 2 scratch, 3 wet, 4 bolts). */
const MARK_V = /* glsl */ `
${INST}
varying vec2 vP;
varying vec4 vB;
varying vec3 vWorld;
void main() {
  vB = iB;
  vP = position.xy * 2.0;
  vec2 p = vP * iB.x;
  float c = cos(iA.w), s = sin(iA.w);
  vWorld = iA.xyz + vec3(p.x * c + p.y * s, 0.0, p.y * c - p.x * s);
  vec4 m = viewMatrix * vec4(vWorld, 1.0);
  m.xyz *= 1.0 - 0.06 / length(m.xyz);
  gl_Position = projectionMatrix * m;
}`;
const MARK_F = /* glsl */ `
varying vec2 vP;
varying vec4 vB;
varying vec3 vWorld;
${LIGHT_GLSL}
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1)) + vB.y) * 4758.5); }
void main() {
  float by = bayer(gl_FragCoord.xy);
  float kind = vB.w, s = vB.y;
  float r = length(vP), an = atan(vP.y, vP.x);
  vec3 up = vec3(0.0, 1.0, 0.0);
  vec3 c = uFog * 0.3;
  float a = 0.0;
  if (kind < 0.5) {
    float e = 0.62 + 0.2 * sin(an * 5.0 + s) + 0.12 * sin(an * 9.0 - s * 2.0) + 0.08 * sin(an * 17.0 + s);
    a = clamp((e - r) * 2.4, 0.0, 0.82);
    a = floor(a * 4.0 + by) / 4.0;
  } else if (kind < 1.5) {
    float e = 0.7 + 0.18 * sin(an * 3.0 + s) + 0.1 * sin(an * 5.0 - s * 2.0);
    a = r < e ? 0.86 : 0.0;
    c = vec3(0.05, 0.03, 0.05) + glossAt(vWorld) * 0.8 + (r > e - 0.14 && vP.y > 0.0 ? uSky * 0.35 : vec3(0.0));
  } else if (kind < 2.5) {
    for (int i = 0; i < 3; i++) {
      float y = (float(i) - 1.0) * 0.34 + 0.05 * sin(vP.x * 3.0 + s);
      float d = vP.y - y, len = 0.5 + 0.45 * hash(vec2(float(i), 1.0));
      if (abs(vP.x + 0.2 * (hash(vec2(float(i), 2.0)) - 0.5)) < len) {
        if (abs(d) < 0.07) a = 0.7;
        else if (d > 0.0 && d < 0.16) { a = 0.4; c = lightAt(vWorld, up) * 0.9; }
      }
    }
  } else if (kind < 3.5) {
    float e = 0.74 + 0.16 * sin(an * 3.0 + s) + 0.08 * sin(an * 7.0 + s * 3.0);
    a = r < e ? 0.4 : 0.0;
    c = uFog * 0.7 + glossAt(vWorld) * 1.4;
  } else {
    a = r < 0.62 + 0.14 * sin(an * 4.0 + s) ? 0.3 : 0.0;
    vec2 g = vP * 3.2 + 8.0;
    vec2 id = floor(g);
    float h = hash(id);
    if (h < 0.42 && length(id + 0.5 - 8.0) < 3.1) {
      vec2 q = fract(g) - 0.5 - (vec2(hash(id + 3.0), hash(id + 7.0)) - 0.5) * 0.5;
      float t = h * 40.0, cs = cos(t), sn = sin(t);
      q = mat2(cs, sn, -sn, cs) * q;
      vec2 sz = h < 0.14 ? vec2(0.3, 0.1) : h < 0.28 ? vec2(0.17, 0.15) : vec2(0.24, 0.07);
      if (abs(q.x) < sz.x && abs(q.y) < sz.y) {
        a = 1.0;
        c = (h < 0.12 ? vec3(0.78, 0.6, 0.32) : h < 0.28 ? vec3(0.6, 0.6, 0.62) : vec3(0.34, 0.27, 0.27)) * lightAt(vWorld, up);
      }
    }
  }
  a *= 1.0 - fogAt(vWorld);
  if (a <= 0.01) discard;
  gl_FragColor = vec4(c, a);
}`;

/** Flying numbers: A = world position + x offset in game pixels, B = y offset, scale, glyph, alpha, C = colour. */
const GLYPH_V = /* glsl */ `
${INST}
varying vec2 vUv;
varying vec4 vC;
void main() {
  vec4 c = projectionMatrix * viewMatrix * vec4(iA.xyz, 1.0);
  vec2 px = floor((c.xy / c.w + 1.0) * uSnap + 0.5) + floor(vec2(iA.w, iB.x) + 0.5) + (position.xy + 0.5) * 12.0 * iB.y;
  gl_Position = vec4(px / uSnap - 1.0, 0.0, 1.0);
  vec2 cell = vec2(mod(iB.z, 8.0), floor(iB.z / 8.0));
  vUv = (cell + vec2(position.x + 0.5, 0.5 - position.y)) / 8.0;
  vC = vec4(iC.rgb, iB.w);
}`;
const GLYPH_F = /* glsl */ `
varying vec2 vUv;
varying vec4 vC;
uniform sampler2D uGlyphs;
${LIGHT_GLSL}
void main() {
  vec4 t = texture2D(uGlyphs, vUv);
  if (t.a < 0.5 || vC.a <= bayer(gl_FragCoord.xy)) discard;
  gl_FragColor = vec4(t.r > 0.5 ? vC.rgb * (t.g > 0.5 ? 1.0 : 0.82) : vec3(0.1, 0.05, 0.075), 1.0);
}`;

/** The smear behind a swing: A = position + yaw, B = reach, arc, direction, time 0–1, C = colour + weight, D = seed. */
const SLASH_V = /* glsl */ `
${INST}
varying vec2 vP;
varying vec4 vC;
varying vec2 vK;
void main() {
  float u = position.x, v = position.y, t = iB.w;
  // the head whips round and stops; the tail chases it in
  float head = 1.0 - pow(1.0 - min(1.0, t / 0.42 + 0.3), 2.4);
  float tail = smoothstep(0.12, 1.0, t) * 0.92;
  float a = iA.w + (mix(tail * head, head, u) - 0.5) * iB.y * iB.z;
  float w = pow(u, 0.9) * (1.0 - pow(u, 10.0)) * mix(0.5, 0.62, iC.w);
  float r = iB.x * (1.03 - (1.0 - v) * w - 0.05 * (1.0 - u));
  vec3 p = iA.xyz + vec3(sin(a) * r, (u - 0.6) * 0.5 + (v - 0.5) * 0.16, cos(a) * r);
  vP = vec2(u, v);
  vC = iC;
  vK = vec2(t, iD.x);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const SLASH_F = /* glsl */ `
varying vec2 vP;
varying vec4 vC;
varying vec2 vK;
${LIGHT_GLSL}
void main() {
  // bristles: each lane of the smear starts a different way back
  float lane = floor(vP.y * 6.0);
  float h = fract(sin(lane * 17.3 + vK.y) * 437.5);
  float a = smoothstep(h * 0.55, h * 0.55 + 0.4, vP.x) * (1.0 - vK.x * vK.x * 0.9);
  a *= vP.y > 0.8 ? 1.4 : 0.55 + 0.35 * vP.y;
  if (a <= bayer(gl_FragCoord.xy)) discard;
  gl_FragColor = vec4(mix(vC.rgb, vec3(1.0, 0.98, 0.92), vP.y > 0.8 ? 0.8 : vP.x * 0.35), 1.0);
}`;

const make = (world: WorldUniforms, v: string, f: string, o: Partial<THREE.ShaderMaterialParameters> = {}, extra: Record<string, THREE.IUniform> = {}) =>
  new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: { ...world, ...extra }, ...o });

export const solidMat = (w: WorldUniforms) => make(w, SOLID_V, SOLID_F);
export const spriteMat = (w: WorldUniforms) => make(w, SPRITE_V, SPRITE_F, { side: THREE.DoubleSide });
const lying = { transparent: true, depthWrite: false, side: THREE.DoubleSide } as const;
export const floorMat = (w: WorldUniforms) => make(w, FLOOR_V, FLOOR_F, lying);
export const markMat = (w: WorldUniforms) => make(w, MARK_V, MARK_F, lying);
export const slashMat = (w: WorldUniforms) => make(w, SLASH_V, SLASH_F, { transparent: true, depthWrite: false, side: THREE.DoubleSide });
export const glyphMat = (w: WorldUniforms, glyphs: THREE.Texture) => make(w, GLYPH_V, GLYPH_F, { transparent: true, depthWrite: false, depthTest: false }, { uGlyphs: { value: glyphs } });

/** Many copies of one small shape in one draw call. Write with `at()`, then `flush()` once a frame. */
export class Batch {
  readonly data: Float32Array;
  readonly mesh: THREE.Mesh;
  n = 0;
  private buf: THREE.InstancedInterleavedBuffer;
  private geo = new THREE.InstancedBufferGeometry();
  constructor(
    base: THREE.BufferGeometry,
    mat: THREE.Material,
    readonly max: number,
    order: number,
  ) {
    this.data = new Float32Array(max * 16);
    this.geo.index = base.index;
    this.geo.setAttribute('position', base.attributes.position);
    if (base.attributes.normal) this.geo.setAttribute('normal', base.attributes.normal);
    this.buf = new THREE.InstancedInterleavedBuffer(this.data, 16, 1);
    this.buf.setUsage(THREE.DynamicDrawUsage);
    ['iA', 'iB', 'iC', 'iD'].forEach((k, i) => this.geo.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)));
    this.geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = order;
  }
  /** Add one. Silently full after `max`. */
  put(a0: number, a1: number, a2: number, a3: number, b0: number, b1: number, b2: number, b3: number, c0: number, c1: number, c2: number, c3: number, d0 = 0, d1 = 0, d2 = 0, d3 = 0): void {
    if (this.n >= this.max) return;
    this.set(this.n++, a0, a1, a2, a3, b0, b1, b2, b3, c0, c1, c2, c3, d0, d1, d2, d3);
  }
  set(n: number, a0: number, a1: number, a2: number, a3: number, b0: number, b1: number, b2: number, b3: number, c0: number, c1: number, c2: number, c3: number, d0 = 0, d1 = 0, d2 = 0, d3 = 0): void {
    const d = this.data;
    const i = n * 16;
    d[i] = a0; d[i + 1] = a1; d[i + 2] = a2; d[i + 3] = a3;
    d[i + 4] = b0; d[i + 5] = b1; d[i + 6] = b2; d[i + 7] = b3;
    d[i + 8] = c0; d[i + 9] = c1; d[i + 10] = c2; d[i + 11] = c3;
    d[i + 12] = d0; d[i + 13] = d1; d[i + 14] = d2; d[i + 15] = d3;
  }
  /** Send what was written to the card. `keep` leaves it in place for next frame. */
  flush(keep = false): void {
    this.geo.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    if (this.n) {
      this.buf.clearUpdateRanges();
      this.buf.addUpdateRange(0, this.n * 16);
      this.buf.needsUpdate = true;
    }
    if (!keep) this.n = 0;
  }
  dispose(): void {
    this.mesh.removeFromParent();
    this.geo.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
