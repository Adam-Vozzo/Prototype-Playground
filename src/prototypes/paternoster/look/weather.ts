/**
 * Rain, snow, steam and dust in a box around the camera's focus. Every drop is worked out on the graphics card from a
 * number and the time, so nothing is uploaded after the start: one instanced draw, whatever the weather.
 * Rain only shows where there's light to catch it, which is what makes the lamps look wet.
 */
import * as THREE from 'three';
import type { Land, Mood } from '../core/types';
import { LIGHT_GLSL } from './material';
import type { Stage } from './stage';

const KIND = { none: 0, rain: 1, snow: 2, steam: 3, dust: 4 } as const;
/** How many of each. A fifth of the rain is splashes on the floor. */
const COUNT = { none: 0, rain: 420, snow: 380, steam: 34, dust: 90 } as const;
const MAX = 420;

const VERT = /* glsl */ `
attribute vec4 iA;
uniform float uTime, uKind, uWind;
uniform vec3 uFocus;
uniform vec2 uSnap;
uniform vec4 uDry[4];
varying vec2 vP;
varying vec4 vC; // shape, seed, alpha, warmth
varying vec3 vWorld;
float hash(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  vP = position.xy * 2.0;
  float t = uTime;
  vec3 box, p;
  float size = 0.05, shape = 0.0, a = 1.0;
  vec3 tail = vec3(0.0);
  if (uKind < 1.5) {
    if (iA.w < 0.8) {
      // falling: slanted by the wind, a little depth in the speeds
      box = vec3(26.0, 9.0, 22.0);
      float v = 13.0 + iA.w * 6.0;
      p = iA.xyz * box;
      p.y -= t * v;
      p.x += t * v * uWind * 0.55;
      tail = vec3(uWind * 0.55, -1.0, 0.0) * (0.42 + iA.w * 0.4);
      size = 0.0;
      a = 1.0;
    } else {
      // landing: a ring that spreads and is gone, somewhere new every time
      float n = t * 2.6 + iA.y * 7.0;
      float k = fract(n), id = floor(n);
      box = vec3(24.0, 1.0, 20.0);
      p = vec3(hash(id * 1.7 + iA.x * 91.0), 0.0, hash(id * 2.3 + iA.z * 57.0)) * box + vec3(uFocus.x, 0.0, uFocus.z);
      size = 0.09 + 0.3 * k;
      shape = 1.0;
      a = 1.0 - k * 0.9;
    }
  } else if (uKind < 2.5) {
    box = vec3(27.0, 8.0, 23.0);
    p = iA.xyz * box;
    float gust = sin(t * 0.37 + iA.z * 2.0) * 0.5 + sin(t * 0.13) * 0.8;
    p.y -= t * (1.1 + iA.w * 1.3);
    p.x += t * uWind * 6.5 + gust * uWind * 3.0 + sin(t * (1.0 + iA.w) + iA.x * 40.0) * 0.35;
    p.z += t * uWind * 1.6 + cos(t * (0.8 + iA.w) + iA.y * 40.0) * 0.3;
    size = iA.w > 0.86 ? 0.13 : 0.075;
    shape = 2.0;
    a = 0.95;
  } else if (uKind < 3.5) {
    // steam leaks upwards out of the floor, lingers and lets go
    float n = t * (0.16 + iA.w * 0.1) + iA.y * 5.0;
    float k = fract(n), id = floor(n);
    box = vec3(24.0, 1.0, 20.0);
    float g = floor(iA.x * 9.0);
    p = vec3(hash(g * 3.1 + floor(id * 0.34)), 0.0, hash(g * 5.7 + floor(id * 0.34) * 1.3)) * box + vec3(uFocus.x, 0.0, uFocus.z);
    p.x += sin(k * 5.0 + iA.z * 6.0) * 0.3 * k + uWind * k * 2.5 + (iA.z - 0.5) * 0.5;
    p.y = k * 3.0;
    size = 0.5 + k * 1.9;
    shape = 3.0;
    a = min(1.0, k * 6.0) * (1.0 - k);
  } else {
    box = vec3(22.0, 3.6, 19.0);
    p = iA.xyz * box;
    p += vec3(sin(t * 0.23 + iA.w * 30.0), sin(t * 0.31 + iA.x * 30.0) * 0.6, cos(t * 0.19 + iA.y * 30.0)) * 0.9;
    p.y += t * 0.05;
    size = 0.05;
    shape = 4.0;
    a = 0.3 + 0.7 * max(0.0, sin(t * (0.5 + iA.w) + iA.w * 60.0));
  }
  // keep the box wrapped round the focus: things far off to one side turn up on the other, out in the fog
  vec3 c = uFocus - box * 0.5;
  if (shape == 1.0 || shape == 3.0) {
    p.xz = c.xz + mod(p.xz - c.xz, box.xz);
    p.y += uFocus.y + 0.04;
  } else {
    p.xz = c.xz + mod(p.xz - c.xz, box.xz);
    p.y = uFocus.y + mod(p.y, box.y);
  }
  // under a roof: whatever falls, falls somewhere else
  if (uKind < 2.5)
    for (int i = 0; i < 4; i++)
      if (p.x > uDry[i].x && p.x < uDry[i].z && p.z > uDry[i].y && p.z < uDry[i].w) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }
  vWorld = p;
  vC = vec4(shape, iA.w, a, 0.0);
  vec4 m = viewMatrix * vec4(p, 1.0);
  if (shape < 0.5) {
    vec4 h = projectionMatrix * m;
    vec4 b = projectionMatrix * viewMatrix * vec4(p - tail, 1.0);
    vec2 ph = h.xy / h.w * uSnap, pb = b.xy / b.w * uSnap;
    vec2 d = normalize(ph - pb + 1e-4);
    float k = position.y + 0.5;
    vec4 o = mix(b, h, k);
    gl_Position = vec4((mix(pb, ph, k) + vec2(-d.y, d.x) * position.x * 1.25) / uSnap * o.w, o.z, o.w);
    vWorld = p - tail * (1.0 - k);
  } else if (shape == 1.0) {
    vWorld += vec3(position.x, 0.0, position.y) * size;
    m = viewMatrix * vec4(vWorld, 1.0);
    m.xyz *= 1.0 - 0.1 / length(m.xyz);
    gl_Position = projectionMatrix * m;
  } else {
    float px = -m.z / (projectionMatrix[1][1] * uSnap.y);
    m.xy += position.xy * max(size, px * 1.3);
    gl_Position = projectionMatrix * m;
  }
}`;
const FRAG = /* glsl */ `
varying vec2 vP;
varying vec4 vC;
varying vec3 vWorld;
${LIGHT_GLSL}
void main() {
  float by = bayer(gl_FragCoord.xy);
  float shape = vC.x, a = vC.z;
  vec3 c;
  float r = length(vP);
  if (shape < 0.5) {
    c = vec3(0.8, 0.88, 1.0);
    a *= 0.5 + 0.6 * (vP.y * 0.5 + 0.5);
  } else if (shape < 1.5) {
    // a dot, then the far and near lips of a crown; the sides are too thin to see from up here
    if (r > 1.0 || (a < 0.72 && (r < 0.6 || abs(vP.x) > 0.8))) discard;
    c = vec3(0.7, 0.78, 0.92);
  } else if (shape < 2.5) {
    c = vec3(1.0);
  } else if (shape < 3.5) {
    float an = atan(vP.y, vP.x);
    a *= clamp((1.0 - r - 0.13 * sin(an * 3.0 + vC.y * 20.0)) * 1.8, 0.0, 1.0);
    // the one soft thing in the game: a few flat veils, stippled where they meet
    a = floor(a * 4.0 + by) / 4.0 * 0.42;
    c = vec3(0.95, 0.88, 0.85);
  } else c = vec3(1.0, 0.92, 0.76);
  if (a <= 0.02) discard;
  vec3 l = lightAt(vWorld, vec3(0.0, 1.0, 0.0));
  float lum = dot(l, vec3(0.34));
  // rain and dust are only there where a lamp finds them
  if (shape < 0.5) a *= clamp(lum * 1.7 - 0.2, 0.1, 1.0);
  else if (shape < 1.5) a *= clamp(lum * 1.4 - 0.1, 0.1, 1.0);
  else if (shape > 3.5) a *= clamp(lum * 1.5 - 0.35, 0.0, 1.0);
  if (shape < 2.5 || shape > 3.5) {
    if (a <= by) discard;
    a = 1.0;
  }
  c *= shape > 1.5 && shape < 2.5 ? l * 0.9 + 0.22 : l * 0.95 + 0.1;
  float f = fogAt(vWorld);
  gl_FragColor = vec4(mix(c, uFog, f), a);
}`;

export class Weather {
  private geo = new THREE.InstancedBufferGeometry();
  private mat: THREE.ShaderMaterial;
  private mesh: THREE.Mesh;
  private kind: Mood['weather'] = 'none';
  private dry: NonNullable<Land['dry']> = [];

  constructor(readonly stage: Stage) {
    const quad = new THREE.PlaneGeometry(1, 1);
    this.geo.index = quad.index;
    this.geo.setAttribute('position', quad.attributes.position);
    const seeds = new Float32Array(MAX * 4);
    for (let i = 0; i < MAX * 4; i++) seeds[i] = Math.random();
    this.geo.setAttribute('iA', new THREE.InstancedBufferAttribute(seeds, 4));
    this.geo.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: { ...stage.world, uKind: { value: 0 }, uDry: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) } },
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.mesh.visible = false;
    stage.scene.add(this.mesh);
  }
  set(m: Mood, dry: Land['dry'] = []): void {
    this.dry = dry;
    this.kind = m.weather;
    this.mat.uniforms.uKind.value = KIND[m.weather];
  }
  update(_dt: number, focus: THREE.Vector3): void {
    if (this.dry.length && this.kind !== 'none') {
      // the four nearest roofs are all that can be in the picture
      const far = (q: readonly number[]) => Math.max(q[0] - focus.x, focus.x - q[2], q[1] - focus.z, focus.z - q[3], 0);
      const near = [...this.dry].sort((a, b) => far(a) - far(b));
      (this.mat.uniforms.uDry.value as THREE.Vector4[]).forEach((v, i) => (near[i] ? v.fromArray(near[i]) : v.set(0, 0, 0, 0)));
    }
    // reduced motion: a few drops, enough to say what the weather is
    const n = Math.round(COUNT[this.kind] * (this.stage.calm() ? 0.3 : 1));
    this.geo.instanceCount = n;
    this.mesh.visible = n > 0;
  }
}
