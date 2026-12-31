import * as THREE from 'three';
import { LAMPS } from '../core/leg';
import type { Mood, PlaceId } from '../core/types';
import { SURF_CITY } from './surfaces/city';
import { SURF_GENERIC } from './surfaces/generic';
import { SURF_NATURE } from './surfaces/nature';
import { SURF_ROAD } from './surfaces/road';

/** Uniforms every material shares: change one and the whole picture follows. */
export const shared = {
  uTime: { value: 0 },
  uZenith: { value: new THREE.Vector3() }, uMid: { value: new THREE.Vector3() }, uHorizon: { value: new THREE.Vector3() }, uGlow: { value: new THREE.Vector3() },
  uHaze: { value: new THREE.Vector3() }, uHazeDensity: { value: 0.001 },
  uAmbUp: { value: new THREE.Vector3() }, uAmbDown: { value: new THREE.Vector3() },
  uKey: { value: new THREE.Vector3() }, uKeyDir: { value: new THREE.Vector3(0, 1, 0) },
  uLamp: { value: new THREE.Vector3() }, uElectric: { value: 1 }, uWindows: { value: 0.5 },
  uCloudLit: { value: new THREE.Vector3() }, uCloudShade: { value: new THREE.Vector3() }, uCloudCover: { value: 0.5 }, uStars: { value: 1 },
  uWet: { value: 0 }, uRain: { value: 0 },
  /** Lamp spacing, distance in from the barrier, height, both sides (0/1). */
  uLamps: { value: new THREE.Vector4(40, 0.4, 9, 1) },
  /** Half width of the road at the car. */
  uHalf: { value: 7 },
  /** 0 in the open, 1 inside a tunnel. */
  uTunnel: { value: 0 },
  /** Your headlights: position, direction, strength (high beam = 2). */
  uBeamAt: { value: new THREE.Vector3() }, uBeamDir: { value: new THREE.Vector3(0, 0, -1) }, uBeam: { value: 1 },
  tSigns: { value: null as THREE.Texture | null },
};

export function applyMood(m: Mood, place: PlaceId): void {
  const v = (u: { value: THREE.Vector3 }, a: readonly number[]): void => { u.value.set(a[0]!, a[1]!, a[2]!); };
  v(shared.uZenith, m.zenith); v(shared.uMid, m.mid); v(shared.uHorizon, m.horizon); v(shared.uGlow, m.glow); v(shared.uHaze, m.haze);
  v(shared.uAmbUp, m.ambientUp); v(shared.uAmbDown, m.ambientDown); v(shared.uKey, m.key); v(shared.uKeyDir, m.keyDir); shared.uKeyDir.value.normalize();
  v(shared.uLamp, m.lamp); v(shared.uCloudLit, m.cloudLit); v(shared.uCloudShade, m.cloudShade);
  shared.uHazeDensity.value = m.hazeDensity; shared.uElectric.value = m.electric; shared.uWindows.value = m.windows; shared.uCloudCover.value = m.cloudCover; shared.uStars.value = m.stars;
  const l = LAMPS[place]; shared.uLamps.value.set(l.gap, l.d, l.h, l.both ? 1 : 0);
}

export const NOISE = /* glsl */ `
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p) { vec2 i = floor(p), w = fract(p); w = w * w * (3.0 - 2.0 * w);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), w.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), w.x), w.y); }
float fbm(vec2 p) { return vnoise(p) * 0.52 + vnoise(p * 2.03 + 17.0) * 0.3 + vnoise(p * 4.1 - 9.0) * 0.18; }
`;

/** Every fragment shader writes both layers through emit(). */
export const OUT = /* glsl */ `
layout(location = 0) out vec4 oColor;  // linear colour, may pass 1; a = how much of it is light that should bleed
layout(location = 1) out vec4 oGuide;  // view normal xy, identity, class: 0 sky, 0.5 painted world, 1 cel (cars)
void emit(vec3 c, float bleed, vec3 n, float id, float cls) { oColor = vec4(c, bleed); oGuide = vec4(n.xy * 0.5 + 0.5, id, cls); }
`;

export const LIGHT = /* glsl */ `
uniform vec3 uHaze, uAmbUp, uAmbDown, uKey, uKeyDir, uLamp, uBeamAt, uBeamDir;
uniform float uTime, uHazeDensity, uElectric, uWindows, uWet, uRain, uHalf, uTunnel, uBeam;
uniform vec4 uLamps;
/** Street lamps repeat along the road, so their light is worked out from road space instead of being placed. */
vec3 lampLight(vec3 road, vec3 up) {
  float gap = mix(uLamps.x, 14.0, uTunnel), s = road.x - gap * floor(road.x / gap + 0.5);
  float h = mix(uLamps.z, 5.2, uTunnel) - road.z, side = uHalf - uLamps.y - 1.4;
  float l = 0.0;
  for (int i = 0; i < 2; i++) {
    if (i == 1 && uLamps.w < 0.5 && uTunnel < 0.5) break;
    vec3 to = vec3(s, (i == 0 ? -side : side) - road.y, h);
    float r2 = dot(to, to);
    l += max(0.0, h) / sqrt(r2) * 30.0 / (r2 + 14.0) * (0.55 + 0.45 * up.y);
  }
  return uLamp * l * uElectric;
}
vec3 beam(vec3 wp, vec3 n) {
  vec3 to = wp - uBeamAt; float r = length(to); to /= max(r, 0.01);
  float cone = smoothstep(0.86, 0.985, dot(to, uBeamDir));
  return vec3(1.0, 0.93, 0.78) * cone * uBeam * uElectric * (0.35 + 0.65 * max(0.0, -dot(n, to))) * 34.0 / (r * r * 0.25 + 60.0);
}
vec3 hazed(vec3 c, float dist) { return mix(c, uHaze, 1.0 - exp(-dist * uHazeDensity)); }
`;

const WORLD_VERT = /* glsl */ `
uniform float uTime; in vec4 aTint; in vec4 aInfo; in vec3 aRoad;
out vec3 vWorld, vN, vTint, vRoad; out vec2 vUv2; flat out float vKind; out vec4 vInfo; out float vDist; out vec3 vLocal;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  // aInfo.z: how far the wind moves it, up to a metre.
  w.xz += aInfo.z * 0.5 * vec2(sin(uTime * 1.1 + w.x * 0.15 + w.z * 0.11), cos(uTime * 0.8 + w.z * 0.17)) * (0.6 + 0.4 * sin(uTime * 2.7 + w.x));
  vWorld = w.xyz; vLocal = position;
  vN = normalize(mat3(modelMatrix) * normal); vTint = aTint.rgb; vKind = floor(aTint.a * 255.0 + 0.5); vInfo = aInfo; vUv2 = uv; vRoad = aRoad;
  vec4 v = viewMatrix * w; vDist = length(v.xyz); gl_Position = projectionMatrix * v;
}`;

/** What a surface shader fills in; the light and the paint are added afterwards, the same for everything. */
const SURF = /* glsl */ `
struct Surf {
  vec3 color;   // pigment (linear)
  vec3 glow;    // light it gives off, already coloured; 1 = a lit window, 2+ = a lamp
  vec3 n;       // world normal, may be bent
  float gloss;  // 0 dry … 1 mirror-wet: how much of the reflection shows
  float drift;  // how much the wash varies in strength, 1 = normal
  float alpha;  // below 0.5 is cut out
};
`;
const WORLD_FRAG = /* glsl */ `
precision highp float;
in vec3 vWorld, vN, vTint, vRoad, vLocal; in vec2 vUv2; flat in float vKind; in vec4 vInfo; in float vDist;
uniform sampler2D tSigns;
${NOISE}${LIGHT}${OUT}${SURF}
${SURF_GENERIC}${SURF_ROAD}${SURF_CITY}${SURF_NATURE}
void main() {
  Surf s; s.n = normalize(vN); if (!gl_FrontFacing) s.n = -s.n;
  s.color = vTint; s.glow = vTint * vInfo.x * 1.7; s.gloss = 0.0; s.drift = 1.0; s.alpha = 1.0;
  int k = int(vKind + 0.5);
  if (k < 20) surfGeneric(k, s); else if (k < 40) surfRoad(k, s); else if (k < 60) surfCity(k, s); else surfNature(k, s);
  if (s.alpha < 0.5) discard;
  vec3 n = s.n;
  bool near = vRoad.y < 90.0;
  vec2 q = near ? (abs(n.y) > 0.6 ? vRoad.xy : vec2(vRoad.x + vRoad.y, vRoad.z)) : (abs(n.y) > 0.6 ? vLocal.xz : vec2(vLocal.x + vLocal.z, vLocal.y));
  float big = fbm(q * 0.21 + vInfo.y * 37.0), fine = vnoise(q * 1.7);
  vec3 amb = mix(uAmbDown, uAmbUp, 0.5 + 0.5 * n.y);
  float key = smoothstep(-0.05, 0.4, dot(n, uKeyDir) + (fine - 0.5) * 0.2);
  vec3 light = amb + uKey * key * (1.0 - uTunnel * step(abs(vRoad.y), uHalf + 1.0));
  if (near) light += lampLight(vRoad, n);
  light += beam(vWorld, n);
  vec3 lit = s.color * light;
  lit *= mix(vec3(1.0), mix(vec3(0.8, 0.86, 1.0), vec3(1.12, 1.06, 0.98), smoothstep(0.25, 0.75, big)), s.drift); // pigment drifts
  float g = max(s.glow.r, max(s.glow.g, s.glow.b));
  emit(hazed(lit, vDist) + s.glow * uElectric * exp(-vDist * uHazeDensity * 0.6), min(1.0, g * 0.6) * uElectric, (viewMatrix * vec4(n, 0.0)).xyz, fract(vKind * 0.137 + vInfo.y * 0.37 + dot(vTint, vec3(0.3, 0.5, 0.7))), 0.5);
}`;

const all: THREE.Material[] = [];
const keep = <T extends THREE.Material>(m: T): T => { all.push(m); return m; };

/** One material for all scenery. */
export function worldMaterial(): THREE.ShaderMaterial {
  return keep(new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: shared, vertexShader: WORLD_VERT, fragmentShader: WORLD_FRAG, side: THREE.DoubleSide }));
}

/** Where a car is, for its lighting: road space s, d and its half-road width. */
export interface CelUniforms { uAt: { value: THREE.Vector3 }; uBrake: { value: number }; uLights: { value: number } }
/** Flat animation-cel paint for cars: two tones and a rim, no texture. aInfo.x > 0 glows. */
export function celMaterial(): THREE.ShaderMaterial & { uniforms: typeof shared & CelUniforms } {
  return keep(new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: { ...shared, uAt: { value: new THREE.Vector3() }, uBrake: { value: 0 }, uLights: { value: 1 } },
    vertexShader: /* glsl */ `
in vec4 aTint; in vec4 aInfo; uniform vec3 uAt;
out vec3 vWorld, vN, vTint, vRoad; out vec4 vInfo; out float vDist; flat out float vKind;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vTint = aTint.rgb; vKind = floor(aTint.a * 255.0 + 0.5); vInfo = aInfo;
  vRoad = vec3(uAt.x - position.z, uAt.y + position.x, position.y); vec4 v = viewMatrix * w; vDist = length(v.xyz); gl_Position = projectionMatrix * v; }`,
    fragmentShader: /* glsl */ `
precision highp float;
in vec3 vWorld, vN, vTint, vRoad; in vec4 vInfo; in float vDist; flat in float vKind;
uniform float uBrake, uLights;
${NOISE}${LIGHT}${OUT}
void main() {
  vec3 n = normalize(vN), v = normalize(cameraPosition - vWorld);
  vec3 lamp = lampLight(vRoad, vec3(0.0, 1.0, 0.0));
  float top = step(0.35, n.y + 0.25 * dot(n, uKeyDir)), side = step(-0.1, n.y);
  vec3 light = mix(uAmbDown * 0.9, mix(uAmbUp * 0.9, uAmbUp * 1.25 + uKey * 0.5 + lamp, top), side) + lamp * 0.25;
  float rim = step(0.72, 1.0 - max(0.0, dot(n, v))) * step(0.0, n.y);
  vec3 c = vTint * light + (uLamp * 0.25 + uKey * 0.2) * rim * uElectric;
  emit(hazed(c, vDist) + vTint * vInfo.x * 2.2, vInfo.x, (viewMatrix * vec4(n, 0.0)).xyz, fract(vKind * 0.137 + dot(vTint, vec3(0.31, 0.57, 0.73))), 1.0);
}`,
  })) as THREE.ShaderMaterial & { uniforms: typeof shared & CelUniforms };
}

/** Soft round lights (lamps, tail lights, signs seen from afar): attributes aColor (rgb), aSize (metres, streak). */
export function glowMaterial(): THREE.ShaderMaterial {
  return keep(new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms: shared, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: /* glsl */ `
in vec3 aAt, aColor; in vec2 aSize; out vec2 vQ; out vec3 vC; uniform float uHazeDensity, uElectric;
void main() { vec4 v = viewMatrix * modelMatrix * vec4(aAt, 1.0); float d = length(v.xyz); vQ = position.xy; vC = aColor * uElectric * exp(-d * uHazeDensity * 0.7);
  v.xy += position.xy * (aSize.x + d * 0.0035); gl_Position = projectionMatrix * v; }`,
    fragmentShader: /* glsl */ `
precision highp float; in vec2 vQ; in vec3 vC;
layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oGuide;
void main() { float r = length(vQ); if (r > 1.0) discard; float g = pow(1.0 - r, 2.6) * 0.55 + smoothstep(0.24, 0.12, r); oColor = vec4(vC * g, g * 0.6); oGuide = vec4(0.0); }`,
  }));
}

export function disposeMaterials(): void { for (const m of all) m.dispose(); all.length = 0; }
