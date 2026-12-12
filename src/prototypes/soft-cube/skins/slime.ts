/**
 * Slime: a glossy, translucent toy-slime cube. It sags and wobbles like jelly, splats flat
 * into walls, peels away on gooey strands, leaves dripping splats and flings flecks of goo.
 *
 * Translucency is faked (no transmission pass): the fragment shader traces the view ray
 * through the cube in local space, tints by how much slime it crossed, and draws a few
 * layers of suspended bubbles along the way.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { SkinDef } from './types';

const MAX_FLECKS = 160;
const MAX_DECALS = 8;
const MAX_STRANDS = 10;
const GRAVITY = 7;
const WALL_OFFSET = 0.004;

/** Shared look: absorption tint, wrap light, fake studio reflections, wet highlights. */
const SHADE = /* glsl */ `
float gGloss = 1.0;
// Thin slime is bright yellow-green, a thick slab goes deep bottle green.
vec3 slimeBody(float thick) {
  return mix(vec3(0.04, 0.42, 0.03), vec3(0.72, 1.0, 0.22), exp(-thick * 1.35));
}
vec3 slimeLit(vec3 base, vec3 N, vec3 V) {
  vec3 L = normalize(vec3(0.35, 0.9, 0.45));
  float ndl = dot(N, L) * 0.5 + 0.5;
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  vec3 col = base * (0.5 + 0.7 * ndl * ndl);
  // Light leaking round from behind.
  col += vec3(0.6, 0.9, 0.1) * pow(1.0 - ndv, 2.0) * 0.35;
  // A wet film: crisp Fresnel reflection of the room, with the ceiling panel as a hard shape.
  float F = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
  vec3 R = reflect(-V, N);
  vec3 env = mix(vec3(0.5, 0.56, 0.48), vec3(0.98), smoothstep(-0.3, 0.7, R.y));
  float box = 0.0;
  if (R.y > 0.06) {
    vec2 uv = R.xz / R.y - vec2(0.2, -0.1);
    vec2 q = abs(uv) - vec2(0.62, 0.36);
    float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.12;
    box = 1.0 - smoothstep(-0.02, 0.02, sd);
  }
  col = mix(col, env, F * 0.9 * gGloss);
  col += box * (0.4 + 1.6 * F) * gGloss;
  vec3 H = normalize(L + V);
  float ndh = max(dot(N, H), 0.0);
  col += vec3(1.0) * (pow(ndh, 260.0) * 2.6 + pow(ndh, 30.0) * 0.1) * (0.4 + 0.6 * gGloss);
  return col;
}
`;

const CUBE_VERT = /* glsl */ `
uniform vec3 uHalf;
uniform vec3 uCenter;
uniform vec3 uPen;
uniform float uSize;
uniform float uTime;
uniform float uCalm;
uniform float uImpact;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying float vFlat;

void main() {
  vLocal = position;
  vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
  mat3 m = mat3(modelMatrix);
  vec3 n = normalize(inverse(transpose(m)) * normal);

  // Ambient jelly wobble.
  vec3 q = position / uSize;
  float t = uTime;
  float wob = sin(q.x * 7.0 + t * 1.7) * sin(q.y * 6.0 - t * 1.3) + sin(q.z * 8.0 + t * 1.1) * sin(q.x * 5.0 - t * 0.9);
  wp += n * wob * 0.012 * uSize * uCalm;

  // Sag: heavier at the bottom.
  vec3 r = wp - uCenter;
  r.xz *= 1.0 + 0.11 * (-r.y / uSize);
  r.y *= 0.975;
  wp = uCenter + r;

  // Bulge sideways where the body is pressed into a wall (volume has to go somewhere).
  float deform = 0.0;
  float mush = 1.7 + 2.5 * uImpact;
  if (uPen.x != 0.0) {
    float wallDist = uHalf.x - sign(uPen.x) * wp.x;
    float f = smoothstep(uSize * 0.75, 0.0, wallDist) * abs(uPen.x) / uSize;
    wp.yz += (wp.yz - uCenter.yz) * f * mush;
    deform += f;
  }
  if (uPen.y != 0.0) {
    float wallDist = uHalf.y - sign(uPen.y) * wp.y;
    float f = smoothstep(uSize * 0.75, 0.0, wallDist) * abs(uPen.y) / uSize;
    wp.xz += (wp.xz - uCenter.xz) * f * mush;
    deform += f;
  }
  if (uPen.z < 0.0) {
    float wallDist = uHalf.z + wp.z;
    float f = smoothstep(uSize * 0.75, 0.0, wallDist) * abs(uPen.z) / uSize;
    wp.xy += (wp.xy - uCenter.xy) * f * mush;
    deform += f;
  }

  // Flatten against the room.
  vec3 before = wp;
  float e = 0.006;
  wp.x = clamp(wp.x, -uHalf.x + e, uHalf.x - e);
  wp.y = clamp(wp.y, -uHalf.y + e, uHalf.y - e);
  wp.z = max(wp.z, -uHalf.z + e);
  deform += length(wp - before) * 40.0;

  vFlat = clamp(deform * 2.5, 0.0, 1.0);
  vWorld = wp;
  vNormal = n;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`;

const CUBE_FRAG = /* glsl */ `
uniform vec3 uEye;
uniform vec3 uLocalEye;
uniform float uSize;
uniform float uTime;
uniform float uCalm;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying float vFlat;
${SHADE}
float hash3(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
void main() {
  vec3 V = normalize(uEye - vWorld);
  vec3 N = normalize(vNormal);
  // Where the mesh was splatted or pulled, the true surface normal comes from the geometry.
  vec3 Ng = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  if (dot(Ng, V) < 0.0) Ng = -Ng;
  N = normalize(mix(N, Ng, vFlat));
  // Wet, slightly uneven surface.
  vec3 q = vLocal / uSize;
  float t = uTime * (0.3 + 0.7 * uCalm);
  N = normalize(N + 0.07 * vec3(sin(q.y * 11.0 + t), sin(q.z * 10.0 + t * 1.3), sin(q.x * 12.0 - t * 0.8)));
  if (dot(N, V) < 0.0) N = normalize(N - 2.0 * dot(N, V) * V * 0.55);

  // March the view ray through the cube in its own space: how much slime did we cross?
  vec3 ro = vLocal;
  vec3 rd = normalize(vLocal - uLocalEye);
  rd += vec3(1e-5);
  float h = uSize * 0.5;
  vec3 tx = (sign(rd) * h - ro) / rd;
  float tExit = max(min(tx.x, min(tx.y, tx.z)), 0.0);
  float thick = clamp(tExit / uSize, 0.0, 1.8);
  // Splatted or stretched goo has left the box the ray is traced through: keep it juicy.
  thick = mix(thick, max(thick, 0.75), vFlat);
  // Refraction makes the inside look shallower and brighter than a straight line would.
  // The heart of the block is the deepest, darkest part.
  float core = length(ro + rd * tExit * 0.5) / uSize;
  vec3 base = slimeBody(0.08 + thick + 0.7 * smoothstep(0.55, 0.05, core) * (1.0 - vFlat));

  // Suspended bubbles, three depths, drawn as little lenses: they darken what is behind
  // them, catch light along the lower rim and carry a small glint on top.
  vec3 bub = vec3(0.0);
  float bubDark = 1.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float d = (0.1 + 0.19 * fi) * uSize;
    if (d > tExit - 0.04 * uSize) continue;
    vec3 g = (ro + rd * d) / uSize * (3.4 - fi * 0.4) + vec3(fi * 7.3, -t * 0.11 + fi * 3.1, fi * 1.7);
    vec3 cell = floor(g);
    vec3 f = fract(g);
    float r1 = hash3(cell);
    if (r1 < 0.66) continue;
    float r2 = hash3(cell + 13.7);
    float r3 = hash3(cell + 31.1);
    float r4 = hash3(cell + 5.3);
    float rad = 0.04 + 0.26 * r2 * r2;
    vec3 c = vec3(0.5) + (vec3(r4, r1 * 2.9 - 1.9, r3) - 0.5) * 2.0 * (0.46 - rad);
    vec3 v = c - f;
    vec3 rel = -(v - rd * dot(v, rd)) / rad;
    float x = length(rel);
    if (x > 1.0) continue;
    float disc = smoothstep(1.0, 0.9, x);
    vec3 hd = normalize(vec3(-0.4, 0.8, 0.3));
    hd = normalize(hd - rd * dot(hd, rd));
    float low = clamp(dot(rel / max(x, 1e-3), -hd), 0.0, 1.0);
    float crescent = disc * smoothstep(0.5, 0.92, x) * low * low;
    float ring = disc * pow(x, 6.0);
    float glint = smoothstep(0.2, 0.06, length(rel - hd * 0.52));
    float fade = exp(-d * 2.0 / uSize);
    bubDark *= 1.0 - 0.25 * disc * fade;
    bub += (vec3(0.8, 1.0, 0.45) * (ring * 0.2 + crescent * 0.75) + vec3(1.0) * glint * 0.8) * fade;
  }
  base *= bubDark;

  gGloss = 1.0 - 0.65 * vFlat;
  vec3 col = slimeLit(base + bub * 0.55, N, V);
  // Soft ground contact: a touch deeper underneath.
  col *= 0.86 + 0.14 * smoothstep(-0.6, 0.3, N.y);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const FLECK_VERT = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  mat4 mm = modelMatrix * instanceMatrix;
  // In flight a fleck is stretched along z (its velocity): pinch the trailing end to a teardrop.
  float tear = clamp(length(instanceMatrix[2].xyz) / max(length(instanceMatrix[0].xyz), 1e-6) - 1.0, 0.0, 1.0);
  vec3 p = position;
  p.xy *= 1.0 - tear * 0.8 * smoothstep(0.35, -1.0, p.z);
  vec4 w = mm * vec4(p, 1.0);
  vWorld = w.xyz;
  vNormal = normalize(inverse(transpose(mat3(mm))) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

/** A strand of goo between a point on the cube (aA) and a point on the wall (aB). */
const STRAND_VERT = /* glsl */ `
attribute vec3 aA;
attribute vec3 aB;
attribute vec4 aP; // end radius, mid radius, retract 0..1, alive
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  float t = position.y + 0.5;
  float ret = aP.z;
  // Once snapped, each half shrinks back to its own anchor.
  float tt = t < 0.5 ? t * (1.0 - ret) : 1.0 - (1.0 - t) * (1.0 - ret);
  vec3 ax = aB - aA;
  float len = max(length(ax), 1e-4);
  vec3 d = ax / len;
  vec3 up = abs(d.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 u = normalize(cross(d, up));
  vec3 v = cross(u, d);
  float a = abs(2.0 * tt - 1.0);
  float rad = mix(aP.y, aP.x, a * a) + aP.x * 1.1 * pow(a, 10.0);
  if (ret > 0.0) {
    float tip = abs(2.0 * t - 1.0);
    rad = rad * (1.0 + ret * 0.9) * sqrt(clamp(tip * 5.0, 0.0, 1.0)) + aP.x * 0.5 * ret * smoothstep(0.35, 0.05, tip) * step(0.02, tip);
  }
  vec3 c = mix(aA, aB, tt) - vec3(0.0, 1.0, 0.0) * 0.1 * len * (1.0 - abs(d.y)) * 4.0 * tt * (1.0 - tt) * (1.0 - ret);
  vec3 w = c + (u * position.x + v * position.z) * rad;
  vWorld = w;
  vNormal = normalize(u * normal.x + v * normal.z + d * normal.y);
  gl_Position = aP.w > 0.5 ? projectionMatrix * viewMatrix * vec4(w, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}
`;

const FLECK_FRAG = /* glsl */ `
uniform vec3 uEye;
varying vec3 vWorld;
varying vec3 vNormal;
${SHADE}
void main() {
  vec3 V = normalize(uEye - vWorld);
  vec3 N = normalize(vNormal);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  vec3 col = slimeLit(slimeBody(0.05 + 1.2 * ndv * ndv), N, V);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const DECAL_VERT = /* glsl */ `
attribute vec4 aInfo; // seed, age, life, strength
attribute float aDrip;
varying vec2 vP;
varying vec4 vInfo;
varying float vDrip;
varying vec3 vWorld;
void main() {
  vInfo = aInfo;
  vDrip = aDrip;
  vec2 pl = vec2(position.x * 2.9, mix(position.y * 2.9, position.y * 3.7 - 0.4, aDrip));
  vP = pl;
  vec4 w = modelMatrix * instanceMatrix * vec4(pl, 0.0, 1.0);
  vWorld = w.xyz;
  gl_Position = aInfo.z > 0.0 ? projectionMatrix * viewMatrix * w : vec4(2.0, 2.0, 2.0, 1.0);
}
`;

const DECAL_FRAG = /* glsl */ `
uniform vec3 uHalf;
varying vec2 vP;
varying vec4 vInfo;
varying float vDrip;
varying vec3 vWorld;
float hash1(float x) { return fract(sin(x * 127.1) * 43758.5453); }
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float sdf(vec2 p) {
  float seed = vInfo.x;
  float age = vInfo.y;
  float str = vInfo.w;
  float grow = 1.0 - exp(-age * 14.0);
  float a = atan(p.y, p.x);
  float lob = 0.80 + 0.1 * sin(a * 3.0 + seed * 6.3) + 0.07 * sin(a * 5.0 + seed * 17.0) + 0.04 * sin(a * 9.0 + seed * 31.0);
  float d = length(p) - lob * str * grow;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float an = seed * 40.0 + fi * 1.9;
    float rr = (0.98 + 0.22 * hash1(fi + seed * 7.0)) * str * grow;
    float r = (0.035 + 0.07 * hash1(fi * 3.1 + seed)) * grow;
    d = smin(d, length(p - vec2(cos(an), sin(an)) * rr) - r, 0.07);
  }
  if (vDrip > 0.5) {
    float da = max(age - 0.2, 0.0);
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      float x = (hash1(fi * 5.7 + seed * 3.0) - 0.5) * 1.15 * str;
      float sp = 0.45 + 0.55 * hash1(fi + seed * 11.0);
      float len = (1.0 - exp(-da * 0.5 * sp)) * 1.45 * sp * str;
      float w = 0.05 + 0.045 * hash1(fi * 2.3 + seed * 5.0);
      vec2 top = vec2(x, -0.3 * str);
      vec2 qq = p - top;
      qq.y += clamp(-qq.y, 0.0, len);
      float cap = length(qq) - w;
      float bulb = length(p - top + vec2(0.0, len)) - w * 1.7;
      d = smin(d, smin(cap, bulb, 0.05), 0.06);
    }
  }
  return d;
}
void main() {
  if (abs(vWorld.x) > uHalf.x + 0.01 || abs(vWorld.y) > uHalf.y + 0.01 || abs(vWorld.z) > uHalf.z + 0.01) discard;
  vec2 p = vP;
  p.y += vInfo.y * 0.012 * vDrip;
  // Cheap bound first: most of the quad is empty.
  float str = vInfo.w;
  bool nearBlob = length(p) < 1.3 * str + 0.25;
  bool nearDrip = vDrip > 0.5 && p.y < 0.0 && abs(p.x) < 0.6 * str + 0.25;
  if (!nearBlob && !nearDrip) discard;
  float d = sdf(p);
  if (d > 0.1) discard;
  float e = 0.02;
  vec2 g = vec2(sdf(p + vec2(e, 0.0)) - d, sdf(p + vec2(0.0, e)) - d) / e;
  float h = smoothstep(0.0, -0.15, d);
  vec3 n = normalize(vec3(g * (1.0 - h) * 1.6, 1.0));
  vec3 l = normalize(vec3(-0.35, 0.6, 0.72));
  vec3 hv = normalize(l + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(n, hv), 0.0), 120.0);
  float diff = dot(n, l) * 0.5 + 0.5;
  vec3 col = mix(vec3(0.10, 0.50, 0.03), vec3(0.3, 0.8, 0.07), h) * (0.6 + 0.55 * diff);
  col += spec * 1.5;
  float aa = fwidth(d) + 0.002;
  float mask = smoothstep(aa, -aa, d);
  // A faint shadow thrown down and to the right lifts the goo off the wall.
  float sh = 0.2 * smoothstep(0.1, 0.0, d) * (0.3 + 0.7 * clamp(dot(normalize(g + 1e-5), vec2(0.35, -0.94)), 0.0, 1.0));
  col = mix(vec3(0.02, 0.07, 0.01), col, mask);
  float alpha = max(mask * mix(0.86, 0.97, h), sh * (1.0 - mask));
  float lifeT = vInfo.y / max(vInfo.z, 0.001);
  alpha *= 1.0 - smoothstep(0.7, 1.0, lifeT);
  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export default {
  id: 'slime',
  label: 'Slime',
  order: 2,
  create({ scene, size, radius, half, feel, reducedMotion }) {
    feel.restitution = 0.15;
    feel.squash = 1.5;
    feel.maxStrain = 0.6;
    feel.jellyFreq = 9;
    feel.jellyDamp = 0.14;
    feel.stretch = 0.07;
    feel.sink = 0.35;
    feel.wallFriction = 0.9;
    feel.posDamp = 0.38;
    feel.rotDamp = 0.42;

    const color = new THREE.Color(0x6fe01c);
    const calm = reducedMotion ? 0.25 : 1;
    const round = Math.min(size * 0.3, Math.max(radius, size * 0.2));

    // ---- the cube ----
    const geometry = new RoundedBoxGeometry(size, size, size, 14, round);
    const cubeUniforms = {
      uHalf: { value: half },
      uCenter: { value: new THREE.Vector3() },
      uPen: { value: new THREE.Vector3() },
      uSize: { value: size },
      uTime: { value: 0 },
      uCalm: { value: calm },
      uEye: { value: new THREE.Vector3() },
      uLocalEye: { value: new THREE.Vector3(0, 0, 5) },
      uImpact: { value: 0 },
    };
    const material = new THREE.ShaderMaterial({
      uniforms: cubeUniforms,
      vertexShader: CUBE_VERT,
      fragmentShader: CUBE_FRAG,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;

    // ---- flecks of goo ----
    const fleckGeo = new THREE.IcosahedronGeometry(1, 2);
    const fleckMat = new THREE.ShaderMaterial({
      uniforms: { uEye: cubeUniforms.uEye },
      vertexShader: FLECK_VERT,
      fragmentShader: FLECK_FRAG,
    });
    const flecks = new THREE.InstancedMesh(fleckGeo, fleckMat, MAX_FLECKS);
    flecks.frustumCulled = false;
    flecks.count = 0;
    scene.add(flecks);
    // Per fleck: px py pz vx vy vz nx ny nz r age life state(0 dead, 1 flying, 2 landed) slide
    const FS = 14;
    const fl = new Float32Array(MAX_FLECKS * FS);
    let fleckCursor = 0;

    // ---- strands of goo between the cube and the wall it just left ----
    const strandGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 10);
    const strandA = new THREE.InstancedBufferAttribute(new Float32Array(MAX_STRANDS * 3), 3);
    const strandB = new THREE.InstancedBufferAttribute(new Float32Array(MAX_STRANDS * 3), 3);
    const strandP = new THREE.InstancedBufferAttribute(new Float32Array(MAX_STRANDS * 4), 4);
    strandA.setUsage(THREE.DynamicDrawUsage);
    strandP.setUsage(THREE.DynamicDrawUsage);
    strandGeo.setAttribute('aA', strandA);
    strandGeo.setAttribute('aB', strandB);
    strandGeo.setAttribute('aP', strandP);
    const strandMat = new THREE.ShaderMaterial({
      uniforms: { uEye: cubeUniforms.uEye },
      vertexShader: STRAND_VERT,
      fragmentShader: FLECK_FRAG,
    });
    const strands = new THREE.InstancedMesh(strandGeo, strandMat, MAX_STRANDS);
    strands.frustumCulled = false;
    scene.add(strands);
    // Per strand: where it holds the cube (cube space), state (0 dead, 1 held, 2 snapped),
    // the length it snaps at, how long it has been stretched and may stay so, snap timer.
    const strandLocal = Array.from({ length: MAX_STRANDS }, () => new THREE.Vector3());
    const strandState = new Uint8Array(MAX_STRANDS);
    const strandSnap = new Float32Array(MAX_STRANDS);
    const strandHeld = new Float32Array(MAX_STRANDS);
    const strandPatience = new Float32Array(MAX_STRANDS);
    const strandT = new Float32Array(MAX_STRANDS);
    const strandR = new Float32Array(MAX_STRANDS);
    let strandCursor = 0;

    // ---- wall splats ----
    const decalGeo = new THREE.PlaneGeometry(1, 1);
    const decalInfo = new THREE.InstancedBufferAttribute(new Float32Array(MAX_DECALS * 4), 4);
    const decalDrip = new THREE.InstancedBufferAttribute(new Float32Array(MAX_DECALS), 1);
    decalInfo.setUsage(THREE.DynamicDrawUsage);
    decalGeo.setAttribute('aInfo', decalInfo);
    decalGeo.setAttribute('aDrip', decalDrip);
    const decalMat = new THREE.ShaderMaterial({
      uniforms: { uHalf: { value: half } },
      vertexShader: DECAL_VERT,
      fragmentShader: DECAL_FRAG,
      transparent: true,
      depthWrite: false,
    });
    const decals = new THREE.InstancedMesh(decalGeo, decalMat, MAX_DECALS);
    decals.frustumCulled = false;
    scene.add(decals);
    let decalCursor = 0;

    // ---- scratch ----
    const mat4 = new THREE.Matrix4();
    const inv = new THREE.Matrix4();
    const quat = new THREE.Quaternion();
    const v1 = new THREE.Vector3();
    const v2 = new THREE.Vector3();
    const t1 = new THREE.Vector3();
    const t2 = new THREE.Vector3();
    const scl = new THREE.Vector3();
    const Z = new THREE.Vector3(0, 0, 1);
    let sinkEnv = 0;
    let impact = 0;
    let seed = 1234567;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

    const tangents = (n: THREE.Vector3) => {
      t1.set(n.y, n.z, n.x);
      t2.crossVectors(n, t1);
    };

    const spawnFleck = (p: THREE.Vector3, vx: number, vy: number, vz: number, r: number) => {
      const o = fleckCursor * FS;
      fleckCursor = (fleckCursor + 1) % MAX_FLECKS;
      fl[o] = p.x; fl[o + 1] = p.y; fl[o + 2] = p.z;
      fl[o + 3] = vx; fl[o + 4] = vy; fl[o + 5] = vz;
      fl[o + 9] = r;
      fl[o + 10] = 0;
      fl[o + 11] = 2.6 + rnd() * 2.2;
      fl[o + 12] = 1;
      fl[o + 13] = 0.05 + rnd() * 0.12;
    };

    const burst = (point: THREE.Vector3, normal: THREE.Vector3, speed: number, count: number) => {
      tangents(normal);
      for (let i = 0; i < count; i++) {
        const a = rnd() * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const off = size * (0.25 + rnd() * 0.3);
        v1.copy(point).addScaledVector(t1, ca * off).addScaledVector(t2, sa * off).addScaledVector(normal, 0.03);
        const out = speed * (0.2 + rnd() * 0.4);
        const side = speed * (0.35 + rnd() * 0.6);
        spawnFleck(
          v1,
          normal.x * out + (t1.x * ca + t2.x * sa) * side,
          normal.y * out + (t1.y * ca + t2.y * sa) * side + 0.8 + rnd() * 1.4,
          normal.z * out + (t1.z * ca + t2.z * sa) * side,
          size * (0.028 + rnd() * rnd() * 0.075),
        );
      }
    };

    const spawnDecal = (point: THREE.Vector3, normal: THREE.Vector3, speed: number) => {
      const i = decalCursor;
      decalCursor = (decalCursor + 1) % MAX_DECALS;
      quat.setFromUnitVectors(Z, normal);
      v1.copy(point).addScaledVector(normal, WALL_OFFSET + i * 0.0004);
      const s = size * (0.78 + 0.22 * Math.min(speed / 5, 1));
      mat4.compose(v1, quat, scl.set(s, s, s));
      decals.setMatrixAt(i, mat4);
      decals.instanceMatrix.needsUpdate = true;
      decalInfo.setXYZW(i, rnd(), 0, 11 + rnd() * 3, 0.58 + 0.42 * Math.min(speed / 4, 1));
      decalDrip.setX(i, Math.abs(normal.y) > 0.5 ? 0 : 1);
      decalDrip.needsUpdate = true;
    };

    const hitN = new THREE.Vector3();
    const hitP = new THREE.Vector3();
    const cooldown = [0, 0, 0];
    const approach = [0, 0, 0];
    const touching = [0, 0, 0];
    /** Glue the cube to the wall: `inv` must hold the body's inverse matrix. */
    const spawnStrands = (point: THREE.Vector3, normal: THREE.Vector3) => {
      tangents(normal);
      const count = 3 + Math.floor(rnd() * 3);
      for (let k = 0; k < count; k++) {
        const i = strandCursor;
        strandCursor = (strandCursor + 1) % MAX_STRANDS;
        const a = rnd() * Math.PI * 2;
        const off = k === 0 ? size * 0.05 : size * (0.12 + rnd() * 0.2);
        v1.copy(point).addScaledVector(t1, Math.cos(a) * off).addScaledVector(t2, Math.sin(a) * off);
        strandB.setXYZ(i, v1.x - normal.x * 0.01, v1.y - normal.y * 0.01, v1.z - normal.z * 0.01);
        strandLocal[i].copy(v1).addScaledVector(normal, size * 0.16).applyMatrix4(inv);
        strandState[i] = 1;
        strandSnap[i] = size * (0.9 + rnd() * 0.5);
        strandHeld[i] = 0;
        strandPatience[i] = 0.45 + rnd() * 0.9;
        strandT[i] = 0;
        strandR[i] = size * 0.04 * (0.8 + rnd() * 0.5);
      }
      strandB.needsUpdate = true;
    };

    const onHit = (point: THREE.Vector3, normal: THREE.Vector3, speed: number) => {
      const front = normal.z < -0.5;
      impact = Math.max(impact, Math.min(1, speed / 2.5));
      if (speed > 0.45 && !front) {
        spawnDecal(point, normal, speed);
        spawnStrands(point, normal);
      }
      if (speed > 0.5) burst(point, normal, speed, Math.min(40, Math.round(6 + speed * 10)));
    };

    const landFleck = (o: number, nx: number, ny: number, nz: number) => {
      // Past the open front there is nothing to land on.
      if (fl[o + 2] > half.z) {
        fl[o + 12] = 0;
        return;
      }
      // Keep the flattened blob clear of the neighbouring surfaces.
      const m = fl[o + 9] * 2.7;
      if (ny === 0) fl[o + 1] = Math.min(half.y - m, Math.max(-half.y + m, fl[o + 1]));
      if (nx === 0) fl[o] = Math.min(half.x - m, Math.max(-half.x + m, fl[o]));
      if (nz === 0) fl[o + 2] = Math.max(-half.z + m, fl[o + 2]);
      fl[o + 6] = nx; fl[o + 7] = ny; fl[o + 8] = nz;
      fl[o + 10] = 0;
      fl[o + 12] = 2;
    };

    return {
      object: mesh,
      color,
      shadow: 0.72,
      update({ dt, time, body, eye }) {
        const u = cubeUniforms;
        u.uTime.value = time;
        u.uEye.value.copy(eye);
        u.uCenter.value.copy(body.pos);
        inv.copy(body.matrix).invert();
        u.uLocalEye.value.copy(eye).applyMatrix4(inv);

        // How far each side of the body pokes through its wall.
        const e = body.matrix.elements;
        const core = size / 2 - round;
        const reachX = (Math.abs(e[0]) + Math.abs(e[4]) + Math.abs(e[8])) * core + round;
        const reachY = (Math.abs(e[1]) + Math.abs(e[5]) + Math.abs(e[9])) * core + round;
        const reachZ = (Math.abs(e[2]) + Math.abs(e[6]) + Math.abs(e[10])) * core + round;
        const p = body.pos;

        // The faster it is going, the deeper it blobs into whatever it meets.
        sinkEnv = Math.max(Math.min(1, body.vel.length() / 3), sinkEnv * Math.exp(-dt * 3));
        feel.sink = Math.min(0.5, 0.2 + 0.3 * sinkEnv);
        impact *= Math.exp(-dt * 4);

        u.uPen.value.set(
          Math.max(0, Math.abs(p.x) + reachX - half.x) * Math.sign(p.x),
          Math.max(0, Math.abs(p.y) + reachY - half.y) * Math.sign(p.y),
          Math.max(0, Math.abs(p.z) + reachZ - half.z) * Math.sign(p.z),
        );

        // ---- impacts: the body's own wall hits, plus soft landings it does not report
        // (a dragged cube is eased up to the wall and never quite bounces) ----
        for (let a = 0; a < 3; a++) cooldown[a] = Math.max(0, cooldown[a] - dt);
        for (const hit of body.hits) {
          const a = hit.normal.x !== 0 ? 0 : hit.normal.y !== 0 ? 1 : 2;
          if (cooldown[a] > 0) continue;
          cooldown[a] = 0.4;
          touching[a] = 1;
          onHit(hit.point, hit.normal, Math.max(hit.speed, approach[a]));
        }
        for (let a = 0; a < 3; a++) {
          const pa = p.getComponent(a);
          const side = pa < 0 ? -1 : 1;
          const reach = a === 0 ? reachX : a === 1 ? reachY : reachZ;
          const dist = half.getComponent(a) - Math.abs(pa) - reach;
          approach[a] = Math.max(approach[a] * Math.exp(-dt * 2.5), body.vel.getComponent(a) * side);
          if (dist < 0.03) {
            if (!touching[a] && cooldown[a] <= 0 && approach[a] > 0.45) {
              cooldown[a] = 0.4;
              hitN.set(0, 0, 0).setComponent(a, -side);
              hitP.copy(p).setComponent(a, side * half.getComponent(a));
              onHit(hitP, hitN, approach[a]);
            }
            touching[a] = 1;
          } else if (dist > 0.09) {
            touching[a] = 0;
          }
        }

        u.uImpact.value = impact;

        // ---- strands: hold, neck, snap, shrink back ----
        for (let i = 0; i < MAX_STRANDS; i++) {
          if (strandState[i] === 0) continue;
          v1.copy(strandLocal[i]).applyMatrix4(body.matrix);
          strandA.setXYZ(i, v1.x, v1.y, v1.z);
          v2.set(strandB.getX(i), strandB.getY(i), strandB.getZ(i));
          const len = v1.distanceTo(v2);
          if (strandState[i] === 1) {
            if (len > size * 0.4) strandHeld[i] += dt;
            if (len > strandSnap[i] || strandHeld[i] > strandPatience[i]) {
              strandState[i] = 2;
              v1.lerp(v2, 0.5);
              v1.y -= len * 0.1;
              spawnFleck(v1, (rnd() - 0.5) * 0.5, rnd() * 0.3, (rnd() - 0.5) * 0.5, size * (0.03 + rnd() * 0.025));
            }
          } else {
            strandT[i] += dt / 0.25;
            if (strandT[i] >= 1) strandState[i] = 0;
          }
          const k = Math.min(1, len / strandSnap[i]);
          strandP.setXYZW(i, strandR[i], size * (0.034 - 0.026 * k), Math.min(strandT[i], 1), strandState[i] ? 1 : 0);
        }
        strandA.needsUpdate = true;
        strandP.needsUpdate = true;

        // ---- decals age ----
        const info = decalInfo.array as Float32Array;
        for (let i = 0; i < MAX_DECALS; i++) {
          const o = i * 4;
          if (info[o + 2] <= 0) continue;
          info[o + 1] += dt;
          if (info[o + 1] >= info[o + 2]) info[o + 2] = 0;
        }
        decalInfo.needsUpdate = true;

        // ---- flecks ----
        let n = 0;
        for (let i = 0; i < MAX_FLECKS; i++) {
          const o = i * FS;
          const state = fl[o + 12];
          if (state === 0) continue;
          fl[o + 10] += dt;
          const r = fl[o + 9];
          if (state === 1) {
            fl[o + 4] -= GRAVITY * dt;
            fl[o] += fl[o + 3] * dt;
            fl[o + 1] += fl[o + 4] * dt;
            fl[o + 2] += fl[o + 5] * dt;
            if (fl[o + 10] > 6 || fl[o + 2] > half.z + 1.5) {
              fl[o + 12] = 0;
              continue;
            }
            if (fl[o + 1] < -half.y) {
              fl[o + 1] = -half.y;
              landFleck(o, 0, 1, 0);
            } else if (fl[o + 1] > half.y) {
              fl[o + 1] = half.y - r;
              fl[o + 4] = 0;
            } else if (Math.abs(fl[o]) > half.x) {
              const s = Math.sign(fl[o]);
              fl[o] = s * half.x;
              landFleck(o, -s, 0, 0);
            } else if (fl[o + 2] < -half.z) {
              fl[o + 2] = -half.z;
              landFleck(o, 0, 0, 1);
            }
          }
          if (fl[o + 12] === 0) continue;
          if (fl[o + 12] === 1) {
            const sp = Math.hypot(fl[o + 3], fl[o + 4], fl[o + 5]);
            if (sp > 1e-3) quat.setFromUnitVectors(Z, v1.set(fl[o + 3] / sp, fl[o + 4] / sp, fl[o + 5] / sp));
            else quat.identity();
            const pop = Math.min(1, fl[o + 10] * 14);
            const st = 1 + Math.min(sp, 6) * 0.28;
            const thinR = (r * pop) / Math.sqrt(st);
            scl.set(thinR, thinR, r * pop * st);
            mat4.compose(v1.set(fl[o], fl[o + 1], fl[o + 2]), quat, scl);
          } else {
            const age = fl[o + 10];
            const k = age / fl[o + 11];
            if (k >= 1) {
              fl[o + 12] = 0;
              continue;
            }
            const ny = fl[o + 7];
            const onWall = Math.abs(ny) < 0.5;
            if (onWall) {
              // Slide down the wall, slowing as it thins out.
              const slide = fl[o + 13] * Math.exp(-age * 0.9) * dt;
              fl[o + 1] = Math.max(-half.y + r * 2.7, fl[o + 1] - slide);
            }
            const shrink = 1 - THREE.MathUtils.smoothstep(k, 0.45, 1);
            const spread = 1 + 0.8 * (1 - Math.exp(-age * 16));
            v2.set(fl[o + 6], ny, fl[o + 8]);
            quat.setFromUnitVectors(Z, v2);
            const w = r * spread * shrink;
            scl.set(w, w * (onWall ? 1.35 : 1), r * 0.35 * shrink + 1e-5);
            v1.set(fl[o], fl[o + 1], fl[o + 2]).addScaledVector(v2, r * 0.08 * shrink + 0.002);
            mat4.compose(v1, quat, scl);
          }
          flecks.setMatrixAt(n++, mat4);
        }
        flecks.count = n;
        flecks.instanceMatrix.needsUpdate = true;
      },
      dispose() {
        scene.remove(flecks);
        scene.remove(decals);
        scene.remove(strands);
        strands.dispose();
        strandGeo.dispose();
        strandMat.dispose();
        flecks.dispose();
        decals.dispose();
        geometry.dispose();
        material.dispose();
        fleckGeo.dispose();
        fleckMat.dispose();
        decalGeo.dispose();
        decalMat.dispose();
      },
    };
  },
} satisfies SkinDef;
