/**
 * The room: five matte walls lit by one soft ceiling panel, shaded analytically.
 *
 * There is no shadow map. Each pixel traces a handful of rays to points on the
 * panel and tests them against the cube's (deformed, rotated) box, which gives a
 * real penumbra: tight where the cube is close to a wall, wide where it is far.
 * A closed-form box occlusion adds the contact darkening and the colour the cube
 * bleeds onto nearby walls, and the floor carries a faint blurred reflection.
 */
import * as THREE from 'three';

const vertexShader = /* glsl */ `
varying vec3 vWorld;
varying vec3 vN;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vN = -normal; // we are inside the box
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const fragmentShader = /* glsl */ `
#define NS 6 // shadow rays per axis
#define NE 4 // irradiance samples per axis

uniform vec3 uHalf;      // room half extents
uniform vec3 uLightC;    // panel centre (on the ceiling)
uniform vec2 uLightH;    // panel half size (x, z)
uniform vec3 uLightL;    // panel radiance
uniform float uFall;     // softens the inverse-square falloff
uniform vec3 uAlbedo;
uniform vec3 uAmbient;
uniform vec3 uBounce;    // light bounced off the lit floor
uniform mat4 uBoxInv;    // world -> cube space
uniform vec3 uBoxRad;    // cube half size
uniform vec3 uBoxPos;    // cube centre
uniform float uBoxReach; // radius of a sphere that always contains it
uniform float uBoxOn;    // 0 while baking the environment map
uniform vec3 uCubeCol;
uniform vec3 uGlow;       // light the cube itself gives off
uniform float uShadowK;  // how opaque the cube's shadow is
uniform float uPost;     // vignette + grain (0 while baking)
uniform vec2 uRes;
uniform float uTime;

varying vec3 vWorld;
varying vec3 vN;

float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Slab test in cube space. Returns the entry distance along rd (negative if ro is
// inside), or a large negative number for a miss.
float boxHit(vec3 ro, vec3 rd, vec3 rad, out vec3 nor) {
  rd += (1.0 - step(1e-6, abs(rd))) * 1e-6;
  vec3 m = 1.0 / rd;
  vec3 n = m * ro;
  vec3 k = abs(m) * rad;
  vec3 t1 = -n - k;
  vec3 t2 = -n + k;
  float tN = max(max(t1.x, t1.y), t1.z);
  float tF = min(min(t2.x, t2.y), t2.z);
  nor = -sign(rd) * step(t1.yzx, t1.xyz) * step(t1.zxy, t1.xyz);
  return (tN > tF || tF < 0.0) ? -1e9 : tN;
}

// Closed-form ambient occlusion of a box (Inigo Quilez): the cosine-weighted
// solid angle of the box's silhouette hexagon as seen from the surface.
float boxOcclusion(vec3 p, vec3 n, vec3 rad) {
  vec3 f = rad * sign(p);
  vec3 s = sign(rad - abs(p));
  vec3 v0 = normalize(vec3(1.0, 1.0, -1.0) * f - p);
  vec3 v1 = normalize(vec3(1.0, s.x, s.x) * f - p);
  vec3 v2 = normalize(vec3(1.0, -1.0, 1.0) * f - p);
  vec3 v3 = normalize(vec3(s.z, s.z, 1.0) * f - p);
  vec3 v4 = normalize(vec3(-1.0, 1.0, 1.0) * f - p);
  vec3 v5 = normalize(vec3(s.y, 1.0, s.y) * f - p);
  #define EDGE(a, b) (dot(n, normalize(cross(a, b) + 1e-7)) * acos(clamp(dot(a, b), -1.0, 1.0)))
  return abs(EDGE(v0, v1) + EDGE(v1, v2) + EDGE(v2, v3) + EDGE(v3, v4) + EDGE(v4, v5) + EDGE(v5, v0)) / 6.2831853;
}

float panelWeight(vec3 L, vec3 N) {
  float d2 = dot(L, L);
  vec3 l = L * inversesqrt(d2);
  return max(dot(N, l), 0.0) * max(l.y, 0.0) / (d2 + uFall);
}

void main() {
  vec3 P = vWorld;
  vec3 N = normalize(vN);

  // ---- the panel: smooth irradiance from fixed samples, shadow from jittered ones ----
  vec3 pB = (uBoxInv * vec4(P, 1.0)).xyz;
  vec3 nB = normalize((uBoxInv * vec4(N, 0.0)).xyz);
  vec3 cB = (uBoxInv * vec4(uLightC, 1.0)).xyz;
  vec3 axB = (uBoxInv * vec4(uLightH.x, 0.0, 0.0, 0.0)).xyz;
  vec3 azB = (uBoxInv * vec4(0.0, 0.0, uLightH.y, 0.0)).xyz;
  vec2 jit = vec2(ign(gl_FragCoord.xy), ign(gl_FragCoord.yx + 71.37));
  vec3 rad = uBoxRad * 0.95; // the cube's corners are round, so its shadow is a touch smaller
  vec3 hn;
  float E = 0.0;
  for (int i = 0; i < NE; i++) {
    for (int j = 0; j < NE; j++) {
      vec2 c = (vec2(float(i), float(j)) + 0.5) / float(NE) * 2.0 - 1.0;
      E += panelWeight(uLightC + vec3(c.x * uLightH.x, 0.0, c.y * uLightH.y) - P, N);
    }
  }
  E *= 4.0 * uLightH.x * uLightH.y / float(NE * NE);

  // Most of the room can't be in the cube's shadow: skip the rays unless the cone
  // from this point up to the panel passes near the cube.
  float shadow = 1.0;
  vec3 toL = uLightC - P;
  vec3 toC = uBoxPos - P;
  float tc = clamp(dot(toC, toL) / dot(toL, toL), 0.0, 1.0);
  float miss = length(toC - toL * tc) - (uBoxReach + length(uLightH) * tc);
  if (uBoxOn > 0.5 && miss < 0.0) {
    float wSum = 0.0;
    float vSum = 0.0;
    for (int i = 0; i < NS; i++) {
      for (int j = 0; j < NS; j++) {
        vec2 cj = (vec2(float(i), float(j)) + jit) / float(NS) * 2.0 - 1.0;
        float w = panelWeight(uLightC + vec3(cj.x * uLightH.x, 0.0, cj.y * uLightH.y) - P, N);
        float t = boxHit(pB, cB + cj.x * axB + cj.y * azB - pB, rad, hn);
        wSum += w;
        vSum += w * ((t < -1e8 || t > 1.0) ? 1.0 : 0.0);
      }
    }
    shadow = mix(1.0, vSum / max(wSum, 1e-6), uShadowK);
  }

  // ---- soft corners: walls shade each other where they meet ----
  vec3 d = uHalf - abs(P);
  d.z = P.z + uHalf.z; // the front of the room is open
  vec3 a = mix(1.0 - 0.3 * exp(-d / 0.5), vec3(1.0), abs(N));
  float corner = a.x * a.y * a.z;

  // ---- one bounce off the pool of light on the floor ----
  vec3 Lb = vec3(0.0, -uHalf.y, 0.0) - P;
  float db = dot(Lb, Lb);
  vec3 lb = Lb * inversesqrt(db + 1e-4);
  float bounce = max(dot(N, lb), 0.0) * max(-lb.y, 0.0) / (db + uFall);

  // ---- the cube: contact occlusion and colour bleed ----
  // (A hard-cornered stand-in for the rounded cube can dip into a wall; treat that as fully covered.)
  bool inside = all(lessThan(abs(pB), rad));
  float occ = uBoxOn * uShadowK * (inside ? 1.0 : clamp(boxOcclusion(pB, nB, rad), 0.0, 1.0));
  vec3 fill = (uAmbient + uBounce * bounce) * corner;
  vec3 toCube = uBoxPos - P;
  float dc = dot(toCube, toCube);
  vec3 glow = uBoxOn * uGlow * max(dot(N, toCube * inversesqrt(dc + 1e-4)), 0.0) / (dc + 0.12);
  vec3 irr = uLightL * E * shadow + fill * (1.0 - occ * 0.85) + glow;
  vec3 col = uAlbedo * irr + uAlbedo * uCubeCol * occ * (fill * 0.9 + uLightL * E * 0.35);

  // ---- floor: a faint, blurred reflection of the cube ----
  if (uBoxOn > 0.5 && N.y > 0.5) {
    vec3 V = normalize(P - cameraPosition);
    vec3 R = reflect(V, N);
    vec3 roff = vec3(jit.x - 0.5, 0.0, jit.y - 0.5) * 0.12;
    vec3 rdB = (uBoxInv * vec4(R + roff, 0.0)).xyz;
    float t = boxHit(pB, rdB, uBoxRad * 0.97, hn);
    if (t > 0.0) {
      float fres = 0.035 + 0.4 * pow(1.0 - max(dot(-V, N), 0.0), 3.0);
      float shade = 0.55 + 0.45 * hn.y;
      col = mix(col, uCubeCol * shade * (uAmbient * 2.2 + 0.25) + uGlow * 0.12, fres * exp(-t * 0.9));
    }
  }

  // ---- the panel itself, with a soft halo on the ceiling ----
  if (N.y < -0.5) {
    float r = 0.06;
    vec2 q = abs(P.xz - uLightC.xz) - (uLightH - r);
    float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
    float aa = max(fwidth(sd), 1e-4);
    col += uLightL * 0.05 * exp(-max(sd, 0.0) / 0.16);
    col = mix(col, uLightL * 1.6, 1.0 - smoothstep(-aa, aa, sd));
  }

  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 vc = uv - 0.5;
  col *= 1.0 - uPost * 0.3 * dot(vc, vc);

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Grain hides banding in the long soft gradients.
  gl_FragColor.rgb += uPost * (hash12(gl_FragCoord.xy + fract(uTime) * 311.7) - 0.5) * 0.022;
}
`;

export interface Room {
  mesh: THREE.Mesh;
  uniforms: Record<string, THREE.IUniform>;
  /** Fit the room to new half extents and relight it. */
  resize(half: THREE.Vector3): void;
  dispose(): void;
}

export function createRoom(cubeColor: THREE.Color, cubeHalf: number): Room {
  const uniforms: Record<string, THREE.IUniform> = {
    uHalf: { value: new THREE.Vector3(1, 1, 1) },
    uLightC: { value: new THREE.Vector3() },
    uLightH: { value: new THREE.Vector2(0.6, 0.55) },
    uLightL: { value: new THREE.Vector3() },
    uFall: { value: 0.4 },
    uAlbedo: { value: new THREE.Color(0.86, 0.845, 0.82) },
    uAmbient: { value: new THREE.Vector3(0.4, 0.412, 0.435) },
    uBounce: { value: new THREE.Vector3() },
    uBoxInv: { value: new THREE.Matrix4() },
    uBoxRad: { value: new THREE.Vector3(cubeHalf, cubeHalf, cubeHalf) },
    uBoxPos: { value: new THREE.Vector3() },
    uBoxReach: { value: cubeHalf * 1.732 * 1.45 },
    uBoxOn: { value: 1 },
    uCubeCol: { value: cubeColor },
    uGlow: { value: new THREE.Vector3() },
    uShadowK: { value: 1 },
    uPost: { value: 1 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
  };
  const geometry = new THREE.BoxGeometry(2, 2, 2);
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: THREE.BackSide });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;

  return {
    mesh,
    uniforms,
    resize(half) {
      mesh.scale.copy(half);
      (uniforms.uHalf.value as THREE.Vector3).copy(half);
      (uniforms.uLightC.value as THREE.Vector3).set(0, half.y, 0);
      const hx = Math.min(0.95, Math.max(0.58, half.x * 0.5));
      const hz = 0.56;
      (uniforms.uLightH.value as THREE.Vector2).set(hx, hz);
      // A tall room would be dim at the bottom with a true inverse-square falloff,
      // so soften it with the room's height and aim for the same floor brightness.
      const height = half.y * 2;
      const fall = 0.3 * height * height;
      uniforms.uFall.value = fall;
      const floorE = (4 * hx * hz) / (height * height + fall);
      const L = 1.08 / floorE;
      (uniforms.uLightL.value as THREE.Vector3).set(L, L * 0.965, L * 0.91);
      const b = 0.5 * (height * height * 0.25 + fall);
      (uniforms.uBounce.value as THREE.Vector3).set(b, b * 0.95, b * 0.88);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
