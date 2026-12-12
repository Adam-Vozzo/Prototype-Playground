/**
 * Water: a cube of clear water held together like a blob.
 *
 * The body is opaque to the renderer but shades itself as glass-clear water: it refracts
 * the view ray through the cube and shades the (analytic) room behind it, tints by depth,
 * adds a fresnel reflection of the room and its ceiling panel, and marches a few steps
 * through a whirlpool that spins up with the body. It sinks into walls (the vertex shader
 * flattens it against them), throws droplets that arc under gravity, and leaves ripple
 * rings and wet spots that dry out.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { SkinDef } from './types';

const MAX_DROPS = 320;
const MAX_DECALS = 48;
const GRAVITY = 7.5;

// A slow, rolling scalar field over the cube: the surface wobble and its ripple normals.
const waveGlsl = /* glsl */ `
float wave(vec3 p, float t) {
  float w = sin(p.x * 5.1 + t * 1.7 + sin(p.y * 3.3 - t * 1.1) * 1.2);
  w += sin(p.y * 4.3 - t * 1.3 + sin(p.z * 3.7 + t * 0.9) * 1.2);
  w += sin(p.z * 4.7 + t * 1.5 + sin(p.x * 2.9 - t * 1.2) * 1.2);
  return w / 3.0;
}
`;

const bodyVertex = /* glsl */ `
uniform vec3 uHalf;
uniform vec3 uCentre;
uniform vec3 uPenPos;
uniform vec3 uPenNeg;
uniform float uSize;
uniform float uWaveT;
uniform float uSlosh;
varying vec3 vWorld;
varying vec3 vLocal;
varying vec3 vNl;
${waveGlsl}
void main() {
  vec3 p = position;
  float amp = uSize * (0.006 + 0.05 * uSlosh);
  p += normal * wave(position / uSize, uWaveT) * amp;
  vLocal = p;
  vNl = normal;
  vec4 w = modelMatrix * vec4(p, 1.0);

  // Pressed into a wall: the part near the wall spreads sideways, then everything is
  // clamped to the room so the body flattens against it.
  float fall = uSize * 0.7;
  vec3 dP = max(uHalf - w.xyz, 0.0);
  vec3 dN = max(w.xyz + uHalf, 0.0);
  vec3 b = uPenPos * exp(-dP / fall) + uPenNeg * exp(-dN / fall);
  vec3 rel = clamp((w.xyz - uCentre) / (uSize * 0.5), -1.0, 1.0);
  // It mushrooms on impact, but never further than a lip: no thin flap along the wall.
  float k = 1.25 + 2.5 * uSlosh;
  vec3 sp = min(b * k, vec3(uSize * 0.12));
  w.yz += rel.yz * sp.x;
  w.xz += rel.xz * sp.y;
  w.xy += rel.xy * sp.z;
  float gap = 0.004;
  w.x = clamp(w.x, -uHalf.x + gap, uHalf.x - gap);
  w.y = clamp(w.y, -uHalf.y + gap, uHalf.y - gap);
  w.z = max(w.z, -uHalf.z + gap);

  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const bodyFragment = /* glsl */ `
uniform vec3 uHalf;
uniform vec2 uPanel;
uniform mat4 uInvModel;
uniform float uSize;
uniform float uWaveT;
uniform float uSlosh;
uniform vec3 uAxis;
uniform vec3 uB1;
uniform vec3 uB2;
uniform float uPhase;
uniform float uSwirl;
uniform vec3 uCentre;
varying vec3 vWorld;
varying vec3 vLocal;
varying vec3 vNl;
${waveGlsl}

// The room, shaded the way room.ts does but with one light sample: good enough to be
// seen bent through water. o must be inside the room.
vec3 roomColor(vec3 o, vec3 d) {
  d += (1.0 - step(1e-5, abs(d))) * 1e-5;
  vec3 tt = (sign(d) * uHalf - o) / d;
  float t = min(tt.x, min(tt.y, tt.z));
  vec3 P = o + d * t;
  vec3 N;
  if (t == tt.x) N = vec3(-sign(d.x), 0.0, 0.0);
  else if (t == tt.y) N = vec3(0.0, -sign(d.y), 0.0);
  else N = vec3(0.0, 0.0, -sign(d.z));
  if (N.z < -0.5) return vec3(0.80, 0.79, 0.78) * (0.85 + 0.15 * d.y); // the open front
  vec3 dd = uHalf - abs(P);
  dd.z = P.z + uHalf.z;
  vec3 a = mix(1.0 - 0.3 * exp(-dd / 0.5), vec3(1.0), abs(N));
  float corner = a.x * a.y * a.z;
  vec3 L = vec3(0.0, uHalf.y, 0.0) - P;
  float d2 = dot(L, L);
  vec3 l = L * inversesqrt(d2 + 1e-5);
  float hh = 4.0 * uHalf.y * uHalf.y;
  float E = max(dot(N, l), 0.0) * max(l.y, 0.0) / (d2 + 0.3 * hh) * 1.3 * hh * 1.08;
  vec3 col = vec3(0.86, 0.845, 0.82) * (vec3(0.46, 0.474, 0.5) * corner + vec3(1.0, 0.965, 0.91) * E);
  // Seen through water the floor is a shade darker, with a dark band where it meets the
  // walls, so the bent horizon reads.
  float fy = P.y + uHalf.y;
  if (N.y > 0.5) col *= vec3(0.66, 0.70, 0.76);
  else col *= 1.0 - 0.38 * exp(-fy / 0.07);
  if (N.y < -0.5) {
    vec2 q = abs(P.xz) - uPanel;
    float sd = max(q.x, q.y);
    col = mix(col, vec3(8.0, 7.8, 7.4), 1.0 - smoothstep(-0.04, 0.04, sd));
  }
  return col;
}

float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453); }

float field(vec3 p) {
  return wave(p, uWaveT) + 0.22 * wave(p * 3.1 + 7.3, uWaveT * 1.6);
}

void main() {
  vec3 V = normalize(vWorld - cameraPosition);
  mat3 inv3 = mat3(uInvModel);

  // ---- surface normal: the smooth cube plus moving ripples ----
  vec3 nl = normalize(vNl);
  vec3 pw = vLocal / uSize;
  float e = 0.02;
  float f0 = field(pw);
  vec3 g = vec3(field(pw + vec3(e, 0.0, 0.0)), field(pw + vec3(0.0, e, 0.0)), field(pw + vec3(0.0, 0.0, e))) - f0;
  g /= e;
  g -= nl * dot(g, nl);
  vec3 nlr = normalize(nl - g * (0.026 + 0.10 * uSlosh));
  vec3 N = normalize(nlr * inv3);
  if (dot(N, V) > -0.02) N = normalize(N - V * (dot(N, V) + 0.02));
  float NV = clamp(-dot(N, V), 0.0, 1.0);
  float F = 0.035 + 0.965 * pow(1.0 - NV, 5.0);

  vec3 roomMax = uHalf * 0.998;
  vec3 po = clamp(vWorld, -roomMax, roomMax);

  // ---- reflection ----
  vec3 refl = roomColor(po, reflect(V, N));

  // ---- refraction through the body ----
  vec3 T = refract(V, N, 1.0 / 1.33);
  float h = uSize * 0.5;
  vec3 pl = clamp(vLocal, vec3(-h * 0.999), vec3(h * 0.999));
  vec3 dl = inv3 * T;
  dl += (1.0 - step(1e-5, abs(dl))) * 1e-5;
  vec3 tt = (sign(dl) * h - pl) / dl;
  float tExit = max(min(tt.x, min(tt.y, tt.z)), 0.02);
  // The far side is a smooth superellipsoid (no per-face normal flips) wobbling with the near one.
  vec3 ple = pl + dl * tExit;
  vec3 nle = normalize(sign(ple) * pow(abs(ple / h), vec3(5.0)) + dl * 1e-3 - g * 0.03);
  vec3 Ne = normalize(nle * inv3);
  vec3 T2 = refract(T, -Ne, 1.33);
  float tir = step(dot(T2, T2), 1e-6);
  T2 = mix(T2, T, tir);
  vec3 pe = clamp(vWorld + T * tExit, -roomMax, roomMax);
  vec3 behind = roomColor(pe, normalize(T2));

  float thick = tExit / uSize;
  vec3 trans = exp(-vec3(0.8, 0.20, 0.06) * thick);
  // Caustic shimmer on what is seen through it.
  float ca = 1.0 - abs(wave(ple / uSize * 2.6 + 3.1, uWaveT * 1.3));
  behind *= 1.0 + 0.22 * pow(ca, 6.0);
  vec3 scatter = vec3(0.04, 0.36, 0.62) * (1.0 - exp(-thick * 1.1)) * 0.12;
  vec3 col = behind * trans + scatter;

  // ---- the whirlpool: a funnel with an air core, a dark shell line and spiral arms ----
  float accShell = 0.0;
  float accFoam = 0.0;
  float accCore = 0.0;
  const int STEPS = 14;
  float dtS = tExit / float(STEPS);
  for (int i = 0; i < STEPS; i++) {
    vec3 x = (pl + dl * (dtS * (float(i) + 0.5))) / h;
    float hg = dot(x, uAxis);
    vec3 rv = x - uAxis * hg;
    float r = length(rv);
    float ang = atan(dot(rv, uB2), dot(rv, uB1));
    float up = clamp(hg * 0.5 + 0.5, 0.0, 1.0);
    float rc = mix(0.03, 0.50, pow(up, 2.2));
    float wdt = mix(0.03, 0.055, up);
    float sh = (r - rc) / wdt;
    float shell = exp(-sh * sh);
    float tw = 2.0 * ang + 12.0 * hg - uPhase + 3.0 / (r + 0.25);
    float streak = pow(0.5 + 0.5 * cos(tw), 3.0);
    float fade = smoothstep(0.98, 0.7, abs(hg)) * smoothstep(1.0, 0.8, r);
    float arms = pow(0.5 + 0.5 * cos(3.0 * ang - uPhase * 0.7 + 11.0 * r + 2.5 * hg), 6.0)
      * exp(-pow((r - 0.62) / 0.28, 2.0)) * smoothstep(0.0, 0.8, hg);
    accShell += shell * fade * (0.5 + 0.5 * streak);
    accFoam += (shell * streak * streak * 0.7 + arms * 0.7) * fade;
    accCore += smoothstep(rc * 0.55, rc * 0.3, r) * fade * smoothstep(-0.7, 0.1, hg);
  }
  float stepLen = dtS / uSize;
  float deep = 1.0 - exp(-accShell * stepLen * 20.0 * uSwirl);
  float foam = 1.0 - exp(-accFoam * stepLen * 24.0 * uSwirl);
  float core = 1.0 - exp(-accCore * stepLen * 9.0 * uSwirl);
  col = mix(col, vec3(0.9, 0.98, 1.0), core * 0.6);
  col = mix(col, vec3(0.0, 0.25, 0.6), deep * 0.8);
  col += vec3(0.85, 0.97, 1.0) * foam * 0.8;

  // Micro-bubbles caught in the swirl, orbiting the axis.
  float bub = 0.0;
  float dd2 = dot(dl, dl);
  for (int i = 0; i < 30; i++) {
    float fi = float(i);
    float h1 = hash1(fi + 1.0);
    float h2 = hash1(fi + 31.7);
    float h3 = hash1(fi + 77.3);
    float hb = mix(-0.7, 0.8, fract(h1 + uWaveT * 0.03 * (0.5 + h2)));
    float rcb = mix(0.03, 0.50, pow(hb * 0.5 + 0.5, 2.2));
    float rb = min(rcb + 0.04 + 0.30 * h2 * h2, 0.8);
    float ab = h3 * 6.2832 + uPhase * (0.25 + 0.22 / (rb + 0.15));
    vec3 c = (uAxis * hb + (uB1 * cos(ab) + uB2 * sin(ab)) * rb) * h;
    float tb = clamp(dot(c - pl, dl) / dd2, 0.0, tExit);
    float db = length(pl + dl * tb - c);
    float rad = h * (0.018 + 0.03 * h1 * h3);
    float inb = 1.0 - smoothstep(rad * 0.75, rad, db);
    bub += inb * (0.25 + 0.75 * smoothstep(rad * 0.35, rad * 0.9, db)) * smoothstep(-0.7, -0.5, hb) * smoothstep(0.8, 0.65, hb);
  }
  col += vec3(0.9, 0.98, 1.0) * min(bub, 1.0) * 0.5 * min(uSwirl, 1.2);

  // ---- put it together ----
  float lift = clamp((vWorld.y - uCentre.y) / uSize + 0.5, 0.0, 1.0);
  col *= mix(vec3(0.88, 0.93, 0.97), vec3(1.08, 1.06, 1.04), smoothstep(0.0, 1.0, lift));
  float rim = pow(1.0 - NV, 4.0);
  col *= mix(vec3(0.93, 1.0, 1.0), vec3(0.10, 0.45, 0.80), rim); // depth colour gathers at the edges
  col = mix(col, refl, F);
  col += vec3(0.60, 0.88, 1.0) * pow(1.0 - NV, 4.0) * 0.22;
  // A glint from the panel that stays alive on the ripples.
  vec3 Lk = normalize(vec3(0.0, uHalf.y, 0.0) - vWorld);
  float sp = pow(max(dot(reflect(V, N), Lk), 0.0), 60.0);
  col += vec3(1.0, 0.98, 0.94) * (sp * 0.9 + pow(max(dot(reflect(V, N), Lk), 0.0), 10.0) * 0.14);

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const dropVertex = /* glsl */ `
varying vec3 vN;
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(instanceMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const dropFragment = /* glsl */ `
varying vec3 vN;
varying vec3 vW;
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  float NV = clamp(dot(N, V), 0.0, 1.0);
  float F = pow(1.0 - NV, 3.0);
  // A clear lens: near-white inside (the room upside down: light at the bottom), blue at the rim.
  vec3 col = vec3(0.94, 0.98, 1.0) * mix(0.80, 1.06, smoothstep(0.7, -0.7, N.y));
  col = mix(col, vec3(0.22, 0.55, 0.88), F * 0.8);
  col *= mix(vec3(0.62, 0.80, 0.94), vec3(1.0), smoothstep(0.95, 0.35, N.y)); // the dark room-top band a lens shows
  vec3 H = normalize(V + normalize(vec3(0.15, 1.0, 0.35)));
  float sp = pow(max(dot(N, H), 0.0), 140.0);
  col += vec3(1.0) * sp * 1.4;
  gl_FragColor = vec4(col, clamp(0.72 + 0.2 * F + sp, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const decalVertex = /* glsl */ `
attribute vec4 aData; // age 0..1, kind, seed, strength
varying vec2 vUv;
varying vec4 vData;
void main() {
  vUv = uv;
  vData = aData;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
  if (aData.x >= 1.0) gl_Position = vec4(2.0); // dead: no fragments at all
}
`;

const decalFragment = /* glsl */ `
varying vec2 vUv;
varying vec4 vData;
void main() {
  float age = vData.x;
  if (age >= 1.0) discard;
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float up = p.y / max(r, 1e-3);
  vec3 col;
  float a;
  if (vData.y < 0.5) {
    // A ripple running out across the wall: two rings, lit from above.
    float e = 1.0 - pow(1.0 - age, 3.0);
    float R1 = mix(0.14, 0.9, e);
    float w = mix(0.035, 0.075, age);
    float ring1 = exp(-pow((r - R1) / w, 2.0));
    float ring2 = exp(-pow((r - R1 * 0.62) / w, 2.0)) * 0.55;
    float rings = ring1 + ring2;
    float fade = pow(1.0 - age, 1.5);
    float hl = clamp(0.5 + 0.5 * up * sign(r - R1 * 0.81), 0.0, 1.0);
    col = mix(vec3(0.22, 0.52, 0.80), vec3(1.0), hl * 0.75);
    float film = (1.0 - smoothstep(R1 * 0.6, R1, r)) * 0.10;
    col = mix(vec3(0.50, 0.72, 0.86), col, clamp(rings, 0.0, 1.0));
    a = (rings * 0.85 + film * 1.6) * fade * 2.0;
  } else {
    // A wet spot: a faint soft-edged film with one glint, drying from the edge in.
    float ang = atan(p.y, p.x);
    float s = vData.z;
    float edge = 0.70 + 0.07 * sin(ang * 3.0 + s * 40.0) + 0.04 * sin(ang * 5.0 + s * 91.0);
    edge *= mix(0.55, 1.0, smoothstep(0.0, 0.05, age)) * mix(1.0, 0.7, smoothstep(0.4, 1.0, age));
    float sd = r - edge;
    float body = 1.0 - smoothstep(-0.16, 0.06, sd);
    float rimr = exp(-pow((sd + 0.12) / 0.10, 2.0)) * body;
    float fade = smoothstep(0.0, 0.02, age) * (1.0 - smoothstep(0.5, 1.0, age));
    vec2 gp = p - vec2(-0.18, 0.22) * edge;
    float glint = exp(-dot(gp, gp) / 0.012) * body;
    col = mix(vec3(0.52, 0.72, 0.86), vec3(1.0), clamp(glint + rimr * 0.3, 0.0, 1.0));
    float lr = exp(-pow((r - mix(0.2, 0.9, age * 10.0)) / 0.05, 2.0)) * (1.0 - smoothstep(0.0, 0.1, age));
    a = (body * 0.18 + rimr * 0.15 + glint * 0.45) * fade + lr * 0.25;
  }
  gl_FragColor = vec4(col, clamp(a * vData.w, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export default {
  id: 'water',
  label: 'Water',
  order: 1,
  create({ scene, size, radius, half, feel, reducedMotion }) {
    // A wobblier, bouncier body that sinks into walls before it springs back.
    feel.restitution = 0.5;
    feel.jellyFreq = 11;
    feel.jellyDamp = 0.13;
    feel.squash = 1.35;
    feel.stretch = 0.085;
    feel.maxStrain = 0.55;
    feel.sink = 0.25;
    feel.wallFriction = 0.35;

    const color = new THREE.Color(0.42, 0.78, 0.96);
    const inner = size / 2 - radius;

    // ---------- the body ----------
    const geometry = new RoundedBoxGeometry(size, size, size, 14, radius);
    const uniforms = {
      uHalf: { value: new THREE.Vector3().copy(half) },
      uPanel: { value: new THREE.Vector2(0.6, 0.56) },
      uCentre: { value: new THREE.Vector3() },
      uPenPos: { value: new THREE.Vector3() },
      uPenNeg: { value: new THREE.Vector3() },
      uInvModel: { value: new THREE.Matrix4() },
      uSize: { value: size },
      uWaveT: { value: 0 },
      uSlosh: { value: 0 },
      uAxis: { value: new THREE.Vector3(0, 1, 0) },
      uB1: { value: new THREE.Vector3(1, 0, 0) },
      uB2: { value: new THREE.Vector3(0, 0, 1) },
      uPhase: { value: 0 },
      uSwirl: { value: 0.8 },
    };
    const material = new THREE.ShaderMaterial({ uniforms, vertexShader: bodyVertex, fragmentShader: bodyFragment });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false; // the vertex shader moves it

    // ---------- droplets ----------
    const dropGeo = new THREE.IcosahedronGeometry(1, 1);
    const dropMat = new THREE.ShaderMaterial({ vertexShader: dropVertex, fragmentShader: dropFragment, transparent: true });
    const drops = new THREE.InstancedMesh(dropGeo, dropMat, MAX_DROPS);
    drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    drops.frustumCulled = false;
    drops.count = 0;
    drops.renderOrder = 3;
    scene.add(drops);
    const dPos = new Float32Array(MAX_DROPS * 3);
    const dVel = new Float32Array(MAX_DROPS * 3);
    const dRad = new Float32Array(MAX_DROPS);
    const dAge = new Float32Array(MAX_DROPS);
    let dropCount = 0;

    // ---------- ripples and wet spots ----------
    const decalGeo = new THREE.PlaneGeometry(1, 1);
    const decalData = new THREE.InstancedBufferAttribute(new Float32Array(MAX_DECALS * 4), 4);
    decalData.setUsage(THREE.DynamicDrawUsage);
    decalGeo.setAttribute('aData', decalData);
    const decalMat = new THREE.ShaderMaterial({
      vertexShader: decalVertex,
      fragmentShader: decalFragment,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const decals = new THREE.InstancedMesh(decalGeo, decalMat, MAX_DECALS);
    decals.frustumCulled = false;
    decals.renderOrder = 2;
    const decalAge = new Float32Array(MAX_DECALS);
    const decalLife = new Float32Array(MAX_DECALS);
    const decalSurf = new Int8Array(MAX_DECALS).fill(-1);
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < MAX_DECALS; i++) {
      decals.setMatrixAt(i, zero);
      decalData.setXYZW(i, 1, 0, 0, 0);
    }
    scene.add(decals);
    let decalNext = 0;
    let decalsAlive = 0;

    // ---------- scratch ----------
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const qInv = new THREE.Quaternion();
    const v1 = new THREE.Vector3();
    const v2 = new THREE.Vector3();
    const v3 = new THREE.Vector3();
    const scl = new THREE.Vector3();
    const UP = new THREE.Vector3(0, 1, 0);
    const FWD = new THREE.Vector3(0, 0, 1);
    const axisW = new THREE.Vector3(0, 1, 0);
    const rotM = new THREE.Matrix4();
    const hitN = new THREE.Vector3();
    const hitP = new THREE.Vector3();
    const near = new Uint8Array(6);
    const cool = new Float32Array(6);
    const peak = new Float32Array(6);
    let swirl = 0.8;
    let sinkEnv = 0;
    let swirlDir = 1;
    let slosh = 0;

    const addDecal = (point: THREE.Vector3, normal: THREE.Vector3, diameter: number, kind: number, life: number, strength: number) => {
      const surf = normal.x > 0.5 ? 0 : normal.x < -0.5 ? 1 : normal.y > 0.5 ? 2 : normal.y < -0.5 ? 3 : 4;
      if (kind > 0.5) {
        // Keep it to a few puddles per surface, none of them huge.
        let live = 0;
        for (let j = 0; j < MAX_DECALS; j++) if (decalSurf[j] === surf && decalAge[j] < 1) live++;
        if (live >= 10) return;
        diameter = Math.min(diameter, size * 1.3);
      }
      const i = decalNext;
      decalNext = (decalNext + 1) % MAX_DECALS;
      decalSurf[i] = kind > 0.5 ? surf : -1;
      q.setFromUnitVectors(FWD, normal);
      if (kind > 0.5) {
        // Spin wet spots about the wall normal so no two look alike.
        qInv.setFromAxisAngle(FWD, Math.random() * Math.PI * 2);
        q.multiply(qInv);
      }
      v3.copy(point).addScaledVector(normal, 0.003);
      scl.set(diameter, diameter, 1);
      m4.compose(v3, q, scl);
      decals.setMatrixAt(i, m4);
      decals.instanceMatrix.needsUpdate = true;
      decalAge[i] = 0;
      decalLife[i] = life;
      decalData.setXYZW(i, 0, kind, Math.random(), strength);
      decalData.needsUpdate = true;
      decalsAlive = MAX_DECALS; // rescan
    };

    const addDrop = (px: number, py: number, pz: number, vx: number, vy: number, vz: number, r: number) => {
      if (dropCount >= MAX_DROPS) return;
      const i = dropCount++;
      dPos[i * 3] = px; dPos[i * 3 + 1] = py; dPos[i * 3 + 2] = pz;
      dVel[i * 3] = vx; dVel[i * 3 + 1] = vy; dVel[i * 3 + 2] = vz;
      dRad[i] = r;
      dAge[i] = 0;
    };

    const killDrop = (i: number) => {
      const j = --dropCount;
      if (i === j) return;
      dPos[i * 3] = dPos[j * 3]; dPos[i * 3 + 1] = dPos[j * 3 + 1]; dPos[i * 3 + 2] = dPos[j * 3 + 2];
      dVel[i * 3] = dVel[j * 3]; dVel[i * 3 + 1] = dVel[j * 3 + 1]; dVel[i * 3 + 2] = dVel[j * 3 + 2];
      dRad[i] = dRad[j];
      dAge[i] = dAge[j];
    };

    const splash = (normal: THREE.Vector3, point: THREE.Vector3, speed: number, velocity: THREE.Vector3) => {
      const s = Math.min(speed, 7);
      // The wall rings out and stays wet where the body pressed in.
      const ringD = size * Math.min(2.6, 1.5 + 0.28 * s);
      const solid = normal.z > -0.5; // the open front has no wall to wet
      if (solid && s > 0.35) addDecal(point, normal, ringD, 0, 1.1 + 0.08 * s, Math.min(1, 0.6 + 0.2 * s));
      if (solid && s > 0.8) addDecal(point, normal, size * (0.75 + 0.07 * s), 1, 3.2 + 0.3 * s, Math.min(0.8, 0.25 + 0.1 * s));

      // A crown of droplets thrown out along the wall and back into the room.
      v1.set(normal.y, normal.z, normal.x); // any tangent: the normals are axis-aligned
      v2.crossVectors(normal, v1);
      const vn = velocity.dot(normal);
      const tx = velocity.x - normal.x * vn;
      const ty = velocity.y - normal.y * vn;
      const tz = velocity.z - normal.z * vn;
      const count = Math.min(90, Math.floor(14 + s * 26));
      const floorHit = normal.y > 0.5 ? 1 : 0;
      for (let n = 0; n < count; n++) {
        const a = Math.random() * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const dx = v1.x * ca + v2.x * sa;
        const dy = v1.y * ca + v2.y * sa;
        const dz = v1.z * ca + v2.z * sa;
        const off = size * (0.36 + 0.2 * Math.random());
        const out = (1.0 + 0.85 * s) * (0.3 + 0.7 * Math.random());
        const back = (0.7 + 0.65 * s) * (0.2 + 0.8 * Math.random() * Math.random()) * (1 + 1.2 * floorHit);
        const big = Math.random();
        const r = size * (0.03 + 0.075 * big * big) * Math.min(1, 0.7 + 0.1 * s) * 0.72;
        addDrop(
          point.x + dx * off + normal.x * 0.04,
          point.y + dy * off + normal.y * 0.04,
          point.z + dz * off + normal.z * 0.04,
          dx * out + normal.x * back + tx * 0.3,
          dy * out + normal.y * back + ty * 0.3 + 0.6 * s * Math.abs(normal.x + normal.z),
          dz * out + normal.z * back + tz * 0.3,
          r,
        );
      }
      // The crown: an even ring of drops leaving the surface at a shallow angle.
      if (s > 1) {
        const crown = 20;
        const a0 = Math.random() * Math.PI * 2;
        for (let n = 0; n < crown; n++) {
          const a = a0 + ((n + 0.6 * (Math.random() - 0.5)) / crown) * Math.PI * 2;
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          const dx = v1.x * ca + v2.x * sa;
          const dy = v1.y * ca + v2.y * sa;
          const dz = v1.z * ca + v2.z * sa;
          const el = (20 + 15 * Math.random()) * (Math.PI / 180);
          const sp = (1.3 + 0.7 * s) * (0.85 + 0.3 * Math.random());
          const co = Math.cos(el) * sp;
          const si = Math.sin(el) * sp;
          const off = size * 0.56;
          addDrop(
            point.x + dx * off + normal.x * 0.04,
            point.y + dy * off + normal.y * 0.04,
            point.z + dz * off + normal.z * 0.04,
            dx * co + normal.x * si + tx * 0.3,
            dy * co + normal.y * si + ty * 0.3 + 0.3 * s * Math.abs(normal.x + normal.z),
            dz * co + normal.z * si + tz * 0.3,
            size * (0.03 + 0.022 * Math.random()),
          );
        }
      }
    };

    const updateDrops = (dt: number) => {
      const hx = half.x;
      const hy = half.y;
      const hz = half.z;
      for (let i = dropCount - 1; i >= 0; i--) {
        const o = i * 3;
        dAge[i] += dt;
        dVel[o + 1] -= GRAVITY * dt;
        const drag = 1 - 0.4 * dt;
        dVel[o] *= drag; dVel[o + 1] *= drag; dVel[o + 2] *= drag;
        let x = dPos[o] + dVel[o] * dt;
        let y = dPos[o + 1] + dVel[o + 1] * dt;
        let z = dPos[o + 2] + dVel[o + 2] * dt;
        const r = dRad[i];
        let landed = false;
        if (y < -hy + r * 0.5) {
          y = -hy;
          v2.set(0, 1, 0);
          landed = true;
        } else if (y > hy) {
          y = hy;
          v2.set(0, -1, 0);
          landed = true;
        } else if (Math.abs(x) > hx) {
          v2.set(-Math.sign(x), 0, 0);
          x = Math.sign(x) * hx;
          landed = true;
        } else if (z < -hz) {
          z = -hz;
          v2.set(0, 0, 1);
          landed = true;
        }
        if (landed || dAge[i] > 4 || z > hz + 1.5) {
          // There is no floor (or wall) outside the open front to wet.
          if (landed && z <= hz) {
            v1.set(x, y, z);
            const floor = v2.y > 0.5;
            const d = Math.min(size * 0.5, r * (floor ? 5 + 3 * Math.random() : 4 + 2 * Math.random()));
            addDecal(v1, v2, d, 1, floor ? 5 + 3 * Math.random() : 3 + 2 * Math.random(), 0.9);
          }
          killDrop(i);
          continue;
        }
        dPos[o] = x; dPos[o + 1] = y; dPos[o + 2] = z;
      }
      // Stretched along their flight, like real drops in the air.
      for (let i = 0; i < dropCount; i++) {
        const o = i * 3;
        v1.set(dVel[o], dVel[o + 1], dVel[o + 2]);
        const sp = v1.length();
        if (sp > 1e-4) q.setFromUnitVectors(UP, v1.multiplyScalar(1 / sp));
        else q.identity();
        const grow = Math.min(1, dAge[i] * 14 + 0.35);
        const r = dRad[i] * grow;
        const st = 1 + Math.min(1.6, sp * 0.15);
        scl.set(r / Math.sqrt(st), r * st, r / Math.sqrt(st));
        v2.set(dPos[o], dPos[o + 1], dPos[o + 2]);
        m4.compose(v2, q, scl);
        drops.setMatrixAt(i, m4);
      }
      drops.count = dropCount;
      if (dropCount > 0) drops.instanceMatrix.needsUpdate = true;
    };

    const updateDecals = (dt: number) => {
      if (decalsAlive === 0) return;
      let alive = 0;
      const arr = decalData.array as Float32Array;
      for (let i = 0; i < MAX_DECALS; i++) {
        if (decalAge[i] >= 1) continue;
        decalAge[i] = Math.min(1, decalAge[i] + dt / decalLife[i]);
        arr[i * 4] = decalAge[i];
        if (decalAge[i] < 1) alive++;
      }
      decalData.needsUpdate = true;
      decalsAlive = alive;
    };
    decalAge.fill(1);
    decalLife.fill(1);
    decalsAlive = 0;

    return {
      object: mesh,
      color,
      shadow: 0.45,
      update({ dt, body }) {
        const step = Math.min(dt, 0.05);
        const u = uniforms;
        u.uHalf.value.copy(half);
        u.uPanel.value.set(Math.min(0.95, Math.max(0.58, half.x * 0.5)), 0.56);
        u.uCentre.value.copy(body.pos);
        u.uInvModel.value.copy(body.matrix).invert();

        // How far the body has pressed into each wall (same reach as the physics).
        const e = rotM.makeRotationFromQuaternion(body.quat).elements;
        const rx = (Math.abs(e[0]) + Math.abs(e[4]) + Math.abs(e[8])) * inner + radius;
        const ry = (Math.abs(e[1]) + Math.abs(e[5]) + Math.abs(e[9])) * inner + radius;
        const rz = (Math.abs(e[2]) + Math.abs(e[6]) + Math.abs(e[10])) * inner + radius;
        u.uPenPos.value.set(
          Math.max(0, body.pos.x + rx - half.x),
          Math.max(0, body.pos.y + ry - half.y),
          0,
        );
        u.uPenNeg.value.set(
          Math.max(0, -body.pos.x + rx - half.x),
          Math.max(0, -body.pos.y + ry - half.y),
          Math.max(0, -body.pos.z + rz - half.z),
        );

        // Impacts: slosh, splash, ripple.
        // A dragged cube is eased against the wall and may never "hit" in the physics, so
        // first contact is watched for here too; a short cooldown per wall keeps it to one splash.
        for (let i = 0; i < 5; i++) {
          const a = i < 2 ? 'x' : i < 4 ? 'y' : 'z';
          const side = i === 4 ? -1 : i % 2 === 0 ? 1 : -1;
          const reach = i < 2 ? rx : i < 4 ? ry : rz;
          const gapTo = half[a] - (body.pos[a] * side + reach);
          const into = body.vel[a] * side;
          peak[i] = Math.max(into, peak[i] * Math.exp(-step * 5));
          cool[i] -= step;
          if (gapTo < 0.02) {
            if (!near[i] && cool[i] <= 0) {
              const sp = Math.max(into, 0.75 * peak[i]);
              if (sp > 0.3) {
                v1.set(0, 0, 0);
                v1[a] = -side;
                v2.copy(body.pos);
                v2[a] = side * half[a];
                hitN.copy(v1);
                hitP.copy(v2);
                splash(hitN, hitP, sp, body.vel);
                slosh = Math.min(1, slosh + sp * 0.22);
                cool[i] = 0.4;
              }
            }
            near[i] = 1;
          } else if (gapTo > 0.07) near[i] = 0;
        }
        for (const hit of body.hits) {
          slosh = Math.min(1, slosh + hit.speed * 0.22);
          const n = hit.normal;
          const i = n.x < -0.5 ? 0 : n.x > 0.5 ? 1 : n.y < -0.5 ? 2 : n.y > 0.5 ? 3 : n.z > 0.5 ? 4 : 5;
          if (cool[i] > 0) continue;
          cool[i] = 0.4;
          splash(n, hit.point, hit.speed, hit.velocity);
        }
        slosh *= Math.exp(-step * 2.0);
        const calm = reducedMotion ? 0.3 : 1;
        u.uSlosh.value = slosh;
        u.uWaveT.value += step * calm * (1 + 2.2 * slosh);

        // The whirlpool: stands upright at rest, leans toward the spin axis and winds up
        // with spin and speed, then unwinds slowly.
        const spin = body.spin.length();
        const speed = body.vel.length();
        v1.copy(UP);
        if (spin > 0.6) {
          v2.copy(body.spin).multiplyScalar(1 / spin);
          const along = v2.dot(axisW);
          if (along < 0) v2.negate();
          if (Math.abs(along) > 0.3) swirlDir = along < 0 ? -1 : 1;
          v1.addScaledVector(v2, Math.min(1.6, spin / 3.5));
        }
        v1.normalize();
        axisW.lerp(v1, Math.min(1, step * 3.5)).normalize();
        // The faster it is going, the deeper it blobs into whatever it meets.
        sinkEnv = Math.max(Math.min(1, speed / 3), sinkEnv * Math.exp(-step * 3));
        feel.sink = Math.min(0.5, 0.15 + 0.33 * sinkEnv);
        const target = Math.min(1.5, 0.8 + spin / 6 + speed / 6);
        swirl += (target - swirl) * Math.min(1, step * (target > swirl ? 6 : 0.9));
        u.uSwirl.value = swirl;
        u.uPhase.value = (u.uPhase.value + step * swirlDir * (reducedMotion ? 0.5 : 1.3 + 9 * swirl * swirl - 2.2)) % (Math.PI * 200);
        qInv.copy(body.quat).invert();
        v2.crossVectors(axisW, FWD).normalize();
        v3.crossVectors(v2, axisW).normalize();
        u.uAxis.value.copy(axisW).applyQuaternion(qInv);
        u.uB1.value.copy(v2).applyQuaternion(qInv);
        u.uB2.value.copy(v3).applyQuaternion(qInv);

        updateDrops(step);
        updateDecals(step);
      },
      dispose() {
        scene.remove(drops);
        scene.remove(decals);
        drops.dispose();
        decals.dispose();
        geometry.dispose();
        material.dispose();
        dropGeo.dispose();
        dropMat.dispose();
        decalGeo.dispose();
        decalMat.dispose();
      },
    };
  },
} satisfies SkinDef;
