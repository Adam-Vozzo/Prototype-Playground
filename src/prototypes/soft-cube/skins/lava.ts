/**
 * Lava: a cube of molten rock. A cooled basalt crust broken into plates, the melt
 * churning underneath and showing through the cracks. It lights the room, and a wall
 * hit splits the crust open on that side, throws embers and scorches the wall.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { SkinDef } from './types';

const MAX_EMBERS = 260;
const MAX_SCORCH = 8;
const GRAVITY = 6.5;

const NOISE = /* glsl */ `
float hash1(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
vec3 hash3(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
float vnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash1(i), hash1(i + vec3(1, 0, 0)), f.x), mix(hash1(i + vec3(0, 1, 0)), hash1(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash1(i + vec3(0, 0, 1)), hash1(i + vec3(1, 0, 1)), f.x), mix(hash1(i + vec3(0, 1, 1)), hash1(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
// Incandescent ramp: dull red, orange, yellow, and white only at the very top.
vec3 fire(float t) {
  float c = clamp(t, 0.0, 1.0);
  return vec3(min(c * 3.0, 1.0), pow(c, 2.2) * 1.5, pow(c, 6.0) * 0.45);
}
`;

const cubeVertex = /* glsl */ `
uniform vec3 uHalf;
uniform vec3 uPen;
uniform vec3 uCenter;
uniform float uSize;
varying vec3 vObj;
varying vec3 vWorld;
varying vec3 vN;
void main() {
  vObj = position;
  vec4 w = modelMatrix * vec4(position, 1.0);
  // Pressed into a wall, the goo has to go somewhere: it bulges sideways at the contact.
  vec3 rel = w.xyz - uCenter;
  vec3 side = sign(uPen);
  vec3 d = max(uHalf - side * w.xyz, 0.0);
  vec3 fall = exp(-d / (uSize * 0.3)) * abs(uPen) / uSize * 2.4;
  w.yz += rel.yz * fall.x;
  w.xz += rel.xz * fall.y;
  w.xy += rel.xy * fall.z;
  // The body sinks into walls: flatten against them like thick goo.
  w.xy = clamp(w.xy, -uHalf.xy + 0.003, uHalf.xy - 0.003);
  w.z = max(w.z, -uHalf.z + 0.003);
  vWorld = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const cubeFragment = /* glsl */ `
uniform float uSize;
uniform float uFlow;
uniform float uHeat;
uniform vec3 uCenter;
uniform vec3 uLightPos;
uniform vec4 uHit[3];
varying vec3 vObj;
varying vec3 vWorld;
varying vec3 vN;
${NOISE}
float fbm(vec3 p) {
  return vnoise(p) * 0.65 + vnoise(p * 2.13 + 4.1) * 0.35;
}
// x: distance to the nearest cell point, y: a rough distance to the cell's edge.
vec2 voronoi(vec3 x) {
  vec3 n = floor(x);
  vec3 f = fract(x);
  float d1 = 8.0;
  float d2 = 8.0;
  for (int k = -1; k <= 1; k++) {
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec3 g = vec3(float(i), float(j), float(k));
        vec3 r = g + hash3(n + g) - f;
        float d = dot(r, r);
        if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
      }
    }
  }
  d1 = sqrt(d1);
  return vec2(d1, sqrt(d2) - d1);
}

void main() {
  vec3 p = vObj / uSize;
  vec3 warp = vec3(vnoise(p * 2.3 + 11.0), vnoise(p * 2.3 + 23.0), vnoise(p * 2.3 + 37.0)) - 0.5;
  float e = voronoi(p * 3.0 + warp * 0.6 + 2.7).y;
  float e2 = voronoi(p * 7.3 + warp * 1.3 + 9.1).y;
  float fine = 1.0 - smoothstep(0.0, 0.08 + fwidth(e2) * 2.0, e2);
  float wide = vnoise(p * 3.3 + 50.0);
  // A few big master cracks at a larger scale break up the even plating.
  float eM = voronoi(p * 1.35 + warp * 0.5 + 5.3).y;

  // The melt: noise carried along a slow flow field, two phases cross-faded.
  vec3 fdir = warp.zxy * 2.2;
  float ph = fract(uFlow);
  float m1 = fbm(p * 4.6 - fdir * ph);
  float m2 = fbm(p * 4.6 - fdir * fract(uFlow + 0.5) + 3.7);
  float m = mix(m1, m2, abs(1.0 - 2.0 * ph));

  // Heat: overall, plus a flash on the side that hit a wall.
  vec3 dir = normalize(vWorld - uCenter);
  float local = 0.0;
  for (int i = 0; i < 3; i++) local += uHit[i].w * smoothstep(-0.15, 0.85, dot(dir, uHit[i].xyz));
  float heat = clamp(uHeat + local, 0.0, 1.5);
  float hw = min(heat, 1.0);

  // Many seams are sealed, a few gape, and the widest dissolve into open pools.
  float wn = pow(smoothstep(0.2, 0.8, wide), 1.5);
  float w = mix(0.06, 0.1, hw) * mix(0.0, 2.8, wn) + local * 0.05;
  float core = (1.0 - smoothstep(0.0, max(w, 1e-4), e)) * smoothstep(0.0, 0.03, w);
  core = pow(core, 1.5);
  float wM = 0.04 + 0.03 * hw + 0.03 * wide;
  float coreM = pow(1.0 - smoothstep(0.0, wM, eM), 1.5);
  float pool = smoothstep(0.72, 0.8, wide + (m - 0.5) * 0.08);
  float open = max(max(core, coreM), pool);
  float deep = max(max(core * wn, coreM * 0.7), pool * 0.8);
  float under = max(exp(-e / (w * 1.1 + 0.02)) * smoothstep(0.0, 0.15, wn), exp(-eM / (wM * 1.1 + 0.02)));
  under *= 1.0 - pool;
  float mm = smoothstep(0.2, 0.8, m);
  float temp = open * (0.38 + 0.27 * mm + 0.12 * heat + 0.25 * deep * open)
    + (1.0 - open) * local * 0.3 * (0.3 + mm)
    + (1.0 - open) * fine * (0.06 * uHeat + 0.4 * local)
    + under * 0.06 * (1.0 + heat);
  vec3 emissive = fire(temp);

  // Crust: plates stand proud of the cracks, with a fine pitted grain.
  float grain = vnoise(p * 15.0);
  float h = min(smoothstep(0.0, w + 0.1, e), smoothstep(0.0, wM + 0.08, eM)) * (1.0 - pool) * 0.8
    + (grain - 0.5) * 0.22 + (wide - 0.5) * 0.5 - fine * 0.07;
  vec3 N = normalize(vN);
  vec3 dpx = dFdx(vWorld);
  vec3 dpy = dFdy(vWorld);
  vec3 r1 = cross(dpy, N);
  vec3 r2 = cross(N, dpx);
  float det = dot(dpx, r1);
  vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  N = normalize(abs(det) * N - 0.08 * grad);

  vec3 V = normalize(cameraPosition - vWorld);
  vec3 L = normalize(uLightPos - vWorld);
  float nl = max(dot(N, L), 0.0);
  float nv = max(dot(N, V), 0.0);
  vec3 rock = vec3(0.05, 0.05, 0.055) * (0.5 + 0.9 * grain) * (0.6 + 0.8 * wide) * (1.0 - 0.3 * fine);
  float spec = pow(max(dot(N, normalize(L + V)), 0.0), 36.0) * (0.25 + 0.5 * grain);
  vec3 lit = rock * (vec3(0.5, 0.52, 0.56) * (0.6 + 0.4 * N.y) + nl * 1.7) + spec * 0.07;
  // The melt lights the plate edges from below, and the whole thing glows at grazing angles.
  lit += rock * fire(0.5) * under * (4.0 + 5.0 * heat);
  vec3 rim = vec3(1.0, 0.3, 0.05) * pow(1.0 - nv, 3.0) * (0.06 + 0.35 * heat);

  vec3 col = lit * (1.0 - open) + emissive + rim;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const billboardVertex = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// Not additive: the room is white, so the halo has to tint it rather than add to it.
const haloFragment = /* glsl */ `
uniform float uI;
uniform float uTime;
uniform float uWob;
uniform vec3 uHalf;
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float ang = atan(p.y, p.x);
  float a = pow(max(1.0 - r, 0.0), 2.3);
  a *= 1.0 + uWob * 0.14 * sin(ang * 5.0 + uTime * 1.3 + r * 7.0) * sin(ang * 3.0 - uTime * 0.9);
  vec3 c = mix(vec3(1.0, 0.3, 0.04), vec3(1.0, 0.7, 0.28), a);
  // Fade out before a wall or the floor so the quad never cuts one with a hard edge.
  vec2 dw = uHalf.xy - abs(vWorld.xy);
  a *= smoothstep(0.0, 0.2, min(dw.x, dw.y));
  a = clamp(a * uI, 0.0, 1.0);
  gl_FragColor = vec4(c * a, a * 0.72);
}
`;

const emberVertex = /* glsl */ `
varying vec3 vC;
varying vec3 vNv;
void main() {
  vC = vec3(1.0);
  #ifdef USE_INSTANCING_COLOR
  vC = instanceColor;
  #endif
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vNv = normalize(normalMatrix * mat3(instanceMatrix) * normal);
  gl_Position = projectionMatrix * mv;
}
`;

// Hot face-on, dark at the rim: a lump of clinker, not a glossy bead.
const emberFragment = /* glsl */ `
varying vec3 vC;
varying vec3 vNv;
void main() {
  float f = max(normalize(vNv).z, 0.0);
  vec3 col = vC * mix(0.12, 1.0, f * f);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const scorchFragment = /* glsl */ `
uniform float uHeat;
uniform float uFade;
uniform float uSeed;
uniform float uPow;
varying vec2 vUv;
${NOISE}
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float ang = atan(p.y, p.x);
  float wob = 1.0 + 0.08 * sin(ang * 3.0 + uSeed) + 0.05 * sin(ang * 5.0 + uSeed * 2.3);
  float rr = r * wob;
  float n = vnoise(vec3(p * 3.5, uSeed));
  float soot = smoothstep(1.0, 0.4, rr + (n - 0.5) * 0.3) * smoothstep(1.0, 0.8, r);
  // Ragged rays thrown outward, strongest at the rim; the middle stays solid soot.
  float ray = vnoise(vec3(cos(ang) * 4.5, sin(ang) * 4.5, uSeed)) * 0.7 + 0.3 * (0.5 + 0.5 * sin(ang * 14.0 + n * 6.0));
  soot *= 1.0 - 0.75 * smoothstep(0.15, 0.8, r) * smoothstep(0.65, 0.3, ray);
  float hotA = uHeat * (0.45 + 0.55 * uPow) * smoothstep(0.65, 0.0, rr + (n - 0.5) * 0.25);
  vec3 col = mix(vec3(0.035, 0.024, 0.018), fire(0.2 + 0.55 * hotA), clamp(hotA * 1.4, 0.0, 1.0));
  float a = max(soot * (0.35 + 0.4 * uPow), clamp(hotA * 1.3, 0.0, 0.95)) * uFade;
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const EMBER_STOPS: [number, number, number, number][] = [
  [0.05, 0.1, 0.09, 0.09], // charcoal
  [0.18, 0.5, 0.05, 0.0],
  [0.45, 1.0, 0.45, 0.05],
  [0.85, 1.0, 0.92, 0.5],
];
/** Ember colour for a temperature: straw yellow, orange, dull red, then charcoal. */
function emberColor(t: number, out: THREE.Color): THREE.Color {
  const S = EMBER_STOPS;
  if (t <= S[0][0]) return out.setRGB(S[0][1], S[0][2], S[0][3]);
  for (let i = 1; i < S.length; i++) {
    if (t <= S[i][0]) {
      const k = (t - S[i - 1][0]) / (S[i][0] - S[i - 1][0]);
      return out.setRGB(
        S[i - 1][1] + (S[i][1] - S[i - 1][1]) * k,
        S[i - 1][2] + (S[i][2] - S[i - 1][2]) * k,
        S[i - 1][3] + (S[i][3] - S[i - 1][3]) * k,
      );
    }
  }
  const L = S[S.length - 1];
  return out.setRGB(L[1], L[2], L[3]);
}

export default {
  id: 'lava',
  label: 'Lava',
  order: 3,
  create({ scene, size, radius, half, feel, reducedMotion }) {
    // Heavy and viscous: thuds, sinks in a little, wobbles slowly and settles.
    feel.restitution = 0.2;
    feel.jellyFreq = 9;
    feel.jellyDamp = 0.3;
    feel.squash = 1.4;
    feel.stretch = 0.06;
    feel.maxStrain = 0.5;
    feel.sink = 0.1; // driven by speed every frame: a fast hit sinks deep, then oozes back out
    feel.posDamp = 0.42;
    feel.rotDamp = 0.5;
    feel.wallFriction = 0.9;

    const color = new THREE.Color(0.22, 0.07, 0.025);
    const glow = new THREE.Vector3();

    // ---- the cube ----
    const hitUniform = [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()];
    const geometry = new RoundedBoxGeometry(size, size, size, 14, radius);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uSize: { value: size },
        uFlow: { value: 0 },
        uHeat: { value: 0 },
        uCenter: { value: new THREE.Vector3() },
        uLightPos: { value: new THREE.Vector3(0, 1, 0) },
        uHalf: { value: new THREE.Vector3(1, 1, 1) },
        uPen: { value: new THREE.Vector3() },
        uHit: { value: hitUniform },
      },
      vertexShader: cubeVertex,
      fragmentShader: cubeFragment,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;

    // ---- halo: a soft warm bloom behind the cube ----
    const plane = new THREE.PlaneGeometry(1, 1);
    const haloMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uI: { value: 0.4 },
        uTime: { value: 0 },
        uWob: { value: reducedMotion ? 0 : 1 },
        uHalf: { value: new THREE.Vector3(1, 1, 1) },
      },
      vertexShader: billboardVertex,
      fragmentShader: haloFragment,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      toneMapped: false,
    });
    const halo = new THREE.Mesh(plane, haloMaterial);
    halo.frustumCulled = false;
    halo.renderOrder = 2;
    scene.add(halo);

    // ---- scorch marks ----
    const scorches: { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; age: number; life: number }[] = [];
    for (let i = 0; i < MAX_SCORCH; i++) {
      const mat = new THREE.ShaderMaterial({
        uniforms: { uHeat: { value: 0 }, uFade: { value: 0 }, uSeed: { value: i * 1.7 }, uPow: { value: 1 } },
        vertexShader: billboardVertex,
        fragmentShader: scorchFragment,
        transparent: true,
        depthWrite: false,
      });
      const m = new THREE.Mesh(plane, mat);
      m.visible = false;
      m.renderOrder = 1;
      scene.add(m);
      scorches.push({ mesh: m, mat, age: 0, life: 0 });
    }
    let nextScorch = 0;

    // ---- embers ----
    const emberGeometry = new THREE.IcosahedronGeometry(1, 1);
    const emberMaterial = new THREE.ShaderMaterial({ vertexShader: emberVertex, fragmentShader: emberFragment });
    const embers = new THREE.InstancedMesh(emberGeometry, emberMaterial, MAX_EMBERS);
    embers.frustumCulled = false;
    embers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const ePos = new Float32Array(MAX_EMBERS * 3);
    const eVel = new Float32Array(MAX_EMBERS * 3);
    const eAge = new Float32Array(MAX_EMBERS);
    const eLife = new Float32Array(MAX_EMBERS); // 0 = dead
    const eSize = new Float32Array(MAX_EMBERS);
    const eBounce = new Uint8Array(MAX_EMBERS); // 1 = splatted on the floor
    const eSpark = new Uint8Array(MAX_EMBERS); // 1 = a light spark that rises and flutters
    const eRest = new Float32Array(MAX_EMBERS); // seconds spent on the floor
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    const tmpColor = new THREE.Color(0, 0, 0);
    for (let i = 0; i < MAX_EMBERS; i++) {
      embers.setMatrixAt(i, zero);
      embers.setColorAt(i, tmpColor);
    }
    scene.add(embers);
    let nextEmber = 0;
    let liveEmbers = 0;

    const tA = new THREE.Vector3();
    const tB = new THREE.Vector3();
    const tV = new THREE.Vector3();
    const tS = new THREE.Vector3();
    const tQ = new THREE.Quaternion();
    const tM = new THREE.Matrix4();
    const Z = new THREE.Vector3(0, 0, 1);

    let heat = 0;
    let flash = 0; // overall impact heat, for the room light
    let flow = 0;
    let nextHit = 0;
    let sinkEnv = 0;
    let peak = 0; // recent top speed: a dragged hit arrives slow, but it was thrown fast
    const wallCool = new Float32Array(6);
    const inner = size / 2 - radius;

    function spawnEmbers(point: THREE.Vector3, normal: THREE.Vector3, velocity: THREE.Vector3, speed: number): void {
      if (speed < 0.3) return;
      const count = Math.min(60, Math.floor(6 + speed * 16));
      const k = 0.7 + speed / 4;
      // Two tangents of the wall.
      tA.set(normal.y, normal.z, normal.x);
      tB.crossVectors(normal, tA);
      for (let n = 0; n < count; n++) {
        const i = nextEmber;
        nextEmber = (nextEmber + 1) % MAX_EMBERS;
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.sqrt(Math.random()) * size * 0.45;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const out = (0.4 + Math.random() * 1.9) * k;
        const side = (0.8 + Math.random() * 2.6) * k;
        for (let a = 0; a < 3; a++) {
          const nn = normal.getComponent(a);
          const ta = tA.getComponent(a);
          const tb = tB.getComponent(a);
          const tangential = velocity.getComponent(a) - nn * velocity.dot(normal);
          ePos[i * 3 + a] = point.getComponent(a) + nn * 0.04 + (ta * ca + tb * sa) * rad;
          eVel[i * 3 + a] = nn * out + (ta * ca + tb * sa) * side + tangential * 0.3;
        }
        eVel[i * 3 + 1] += 0.9 * k;
        eAge[i] = 0;
        eBounce[i] = 0;
        eRest[i] = 0;
        if (Math.random() < 0.3) {
          eSpark[i] = 1;
          eLife[i] = 0.6 + Math.random() * 0.6;
          eSize[i] = size * (0.004 + Math.random() * 0.006);
        } else {
          const r = Math.random();
          eSpark[i] = 0;
          eLife[i] = 4 + Math.random() * 4;
          eSize[i] = size * (0.009 + r * r * 0.027);
        }
      }
      liveEmbers = MAX_EMBERS; // scan the pool until it empties again
    }

    function spawnScorch(point: THREE.Vector3, normal: THREE.Vector3, speed: number): void {
      if (speed < 0.4 || normal.z < -0.5) return; // the front of the room is open
      const s = scorches[nextScorch];
      nextScorch = (nextScorch + 1) % MAX_SCORCH;
      s.age = 0;
      s.life = 6 + 0.5 * speed;
      const d = 2 * size * (0.6 + 0.15 * Math.min(1, speed / 4));
      s.mesh.scale.set(d, d, 1);
      s.mesh.position.copy(point).addScaledVector(normal, 0.004);
      s.mesh.quaternion.setFromUnitVectors(Z, normal);
      s.mesh.rotateZ(Math.random() * Math.PI * 2);
      s.mat.uniforms.uSeed.value = Math.random() * 40;
      s.mat.uniforms.uPow.value = Math.min(1, speed / 3.5);
      s.mesh.visible = true;
    }

    function updateEmbers(dt: number): void {
      if (liveEmbers === 0) return;
      let live = 0;
      const floor = -half.y;
      for (let i = 0; i < MAX_EMBERS; i++) {
        if (eLife[i] === 0) continue;
        eAge[i] += dt;
        if (eAge[i] >= eLife[i]) {
          eLife[i] = 0;
          embers.setMatrixAt(i, zero);
          continue;
        }
        live++;
        const j = i * 3;
        const r = eSize[i];
        const resting = eBounce[i] === 1;
        const spark = eSpark[i] === 1;
        if (resting) {
          eRest[i] += dt;
        } else {
          const drag = Math.exp(-(spark ? 2 : 0.9) * dt);
          eVel[j] *= drag;
          eVel[j + 1] = eVel[j + 1] * drag - (spark ? -1.5 : GRAVITY) * dt;
          eVel[j + 2] *= drag;
          if (spark) {
            eVel[j] += Math.sin(eAge[i] * 23 + i) * 4 * dt;
            eVel[j + 2] += Math.cos(eAge[i] * 19 + i * 1.7) * 4 * dt;
          }
          ePos[j] += eVel[j] * dt;
          ePos[j + 1] += eVel[j + 1] * dt;
          ePos[j + 2] += eVel[j + 2] * dt;
          if (ePos[j + 1] < floor + r) {
            ePos[j + 1] = floor + r;
            if (spark) {
              eVel[j + 1] = Math.abs(eVel[j + 1]) * 0.3;
            } else {
              // Splat: it lands once and stays where it fell.
              eBounce[i] = 1;
              ePos[j + 1] = floor + r * 0.35;
              eVel[j] = eVel[j + 1] = eVel[j + 2] = 0;
            }
          }
          const lx = half.x - r;
          if (Math.abs(ePos[j]) > lx) {
            ePos[j] = Math.sign(ePos[j]) * lx;
            eVel[j] *= -0.4;
          }
          if (ePos[j + 2] < -half.z + r) {
            ePos[j + 2] = -half.z + r;
            eVel[j + 2] *= -0.4;
          }
          if (ePos[j + 2] > half.z - r) {
            ePos[j + 2] = half.z - r;
            eVel[j + 2] *= -0.4;
          }
          if (ePos[j + 1] > half.y - r) {
            ePos[j + 1] = half.y - r;
            eVel[j + 1] *= -0.3;
          }
        }
        const u = eAge[i] / eLife[i];
        // Cools from straw yellow through red to charcoal; the cold floor quenches it faster.
        const temp = 0.85 * Math.exp(-eAge[i] * 1.1 - eRest[i] * 2.5);
        embers.setColorAt(i, emberColor(temp, tmpColor).multiplyScalar(1 + 2.2 * temp));
        const s = r * Math.min(1, (1 - u) / 0.15);
        tV.set(eVel[j], eVel[j + 1], eVel[j + 2]);
        const sp = tV.length();
        if (eBounce[i] === 1) {
          tQ.identity();
          tS.set(s * 1.5, s * 0.35, s * 1.5);
        } else if (sp < 1e-3) {
          tQ.identity();
          tS.set(s, s, s);
        } else {
          tQ.setFromUnitVectors(Z, tV.multiplyScalar(1 / sp));
          tS.set(s, s, s * (1 + Math.min(0.4 * sp, 2.5)));
        }
        tA.set(ePos[j], ePos[j + 1], ePos[j + 2]);
        embers.setMatrixAt(i, tM.compose(tA, tQ, tS));
      }
      liveEmbers = live;
      embers.instanceMatrix.needsUpdate = true;
      if (embers.instanceColor) embers.instanceColor.needsUpdate = true;
    }

    const u = material.uniforms;
    return {
      object: mesh,
      color,
      glow,
      shadow: 0.35,
      update({ dt, time, body }) {
        // ---- heat from motion: quick to rise, slow to cool ----
        const motion = Math.min(1, body.vel.length() / 5 + body.spin.length() / 11);
        heat += (motion - heat) * (1 - Math.exp(-dt * (motion > heat ? 7 : 1.3)));

        // How deep it may sink into a wall follows its speed, and eases back as it slows.
        const speedNow = body.vel.length();
        sinkEnv = Math.max(Math.min(1, speedNow / 3), sinkEnv * Math.exp(-dt * 3));
        feel.sink = 0.1 + 0.25 * sinkEnv;
        peak = Math.max(speedNow, peak * Math.exp(-dt * 3));
        for (let i = 0; i < 6; i++) wallCool[i] = Math.max(0, wallCool[i] - dt);

        for (const hit of body.hits) {
          const n = hit.normal;
          const axis = Math.abs(n.x) > 0.5 ? 0 : Math.abs(n.y) > 0.5 ? 1 : 2;
          const wall = axis * 2 + (n.getComponent(axis) > 0 ? 1 : 0);
          if (wallCool[wall] > 0) continue;
          wallCool[wall] = 0.25;
          const s = Math.max(hit.speed, 0.7 * peak);
          const power = Math.min(1.1, Math.max(0.12, s / 4));
          const slot = hitUniform[nextHit];
          nextHit = (nextHit + 1) % hitUniform.length;
          slot.set(-n.x, -n.y, -n.z, power);
          flash = Math.max(flash, power);
          spawnEmbers(hit.point, n, hit.velocity, s);
          spawnScorch(hit.point, n, s);
        }
        const cool = Math.exp(-dt * 2.4);
        for (const h of hitUniform) h.w *= cool;
        flash *= Math.exp(-dt * 2.8);

        const ambient = reducedMotion ? 0.3 : 1;
        flow += dt * (0.07 * ambient + 0.3 * heat);
        u.uFlow.value = flow;
        u.uHeat.value = heat * 0.75;
        (u.uCenter.value as THREE.Vector3).copy(body.pos);
        (u.uLightPos.value as THREE.Vector3).set(0, half.y, 0);
        (u.uHalf.value as THREE.Vector3).copy(half);
        // How far the body is pressed past each wall, signed by which side.
        const re = tM.makeRotationFromQuaternion(body.quat).elements;
        const pen = u.uPen.value as THREE.Vector3;
        for (let a = 0; a < 3; a++) {
          const reach = (Math.abs(re[a]) + Math.abs(re[a + 4]) + Math.abs(re[a + 8])) * inner + radius;
          const c = body.pos.getComponent(a);
          const over = Math.max(0, Math.abs(c) + reach - half.getComponent(a));
          pen.setComponent(a, a === 2 && c > 0 ? 0 : Math.sign(c) * Math.min(over, size * 0.3));
        }
        (haloMaterial.uniforms.uHalf.value as THREE.Vector3).copy(half);

        const pulse = reducedMotion ? 1 : 1 + 0.07 * Math.sin(time * 1.7) + 0.04 * Math.sin(time * 4.1 + 1.3);
        const level = (0.42 + 0.5 * heat + 1.5 * flash) * pulse;
        glow.set(2.2 * level, 0.7 * level, 0.15 * level);

        halo.position.copy(body.pos);
        halo.position.z = Math.max(halo.position.z, -half.z + 0.02);
        const hs = size * (2.3 + 0.7 * flash + 0.2 * heat);
        halo.scale.set(hs, hs, 1);
        haloMaterial.uniforms.uI.value = (0.5 + 0.3 * heat + 0.7 * flash) * pulse;
        haloMaterial.uniforms.uTime.value = time;

        for (const s of scorches) {
          if (!s.mesh.visible) continue;
          s.age += dt;
          if (s.age >= s.life) {
            s.mesh.visible = false;
            continue;
          }
          s.mat.uniforms.uHeat.value = Math.exp(-s.age * 1.1);
          const left = 1 - s.age / s.life;
          s.mat.uniforms.uFade.value = Math.min(1, left * 3) * Math.min(1, s.age * 30);
        }

        updateEmbers(dt);
      },
      dispose() {
        scene.remove(halo, embers);
        for (const s of scorches) {
          scene.remove(s.mesh);
          s.mat.dispose();
        }
        geometry.dispose();
        material.dispose();
        plane.dispose();
        haloMaterial.dispose();
        emberGeometry.dispose();
        emberMaterial.dispose();
        embers.dispose();
      },
    };
  },
} satisfies SkinDef;
