import * as THREE from 'three';
import { LAMPS } from '../core/leg';
import { smooth } from '../core/rng';
import type { Mood, PlaceId } from '../core/types';
import { SURF_CITY } from './surfaces/city';
import { SURF_GENERIC } from './surfaces/generic';
import { NATURE_VERT, SURF_NATURE } from './surfaces/nature';
import { makeLeafAtlas } from './surfaces/nature-atlas';
import { SURF_ROAD } from './surfaces/road';

/** Uniforms every material shares: change one and the whole picture follows. */
export const shared = {
  uTime: { value: 0 },
  uZenith: { value: new THREE.Vector3() }, uMid: { value: new THREE.Vector3() }, uHorizon: { value: new THREE.Vector3() }, uGlow: { value: new THREE.Vector3() },
  uHaze: { value: new THREE.Vector3() }, uHazeDensity: { value: 0.001 },
  uAmbUp: { value: new THREE.Vector3() }, uAmbDown: { value: new THREE.Vector3() },
  uKey: { value: new THREE.Vector3() }, uKeyDir: { value: new THREE.Vector3(0, 1, 0) },
  uLamp: { value: new THREE.Vector3() }, uElectric: { value: 1 }, uWindows: { value: 0.5 }, /** 0 while the town is up, 1 once it sleeps. See asleep(). */ uAsleep: { value: 0 },
  uCloudRim: { value: new THREE.Vector3() }, uUnder: { value: new THREE.Vector3() }, uClouds: { value: new THREE.Vector4() }, uDrift: { value: 0 },
  uSunGlow: { value: new THREE.Vector3() }, uFar: { value: new THREE.Vector3() }, uWater: { value: new THREE.Vector3() },
  /** Moon and sun: degrees right of the sky's middle, degrees up, strength. The sky's middle turns slowly after the road: uSkyYaw, a heading in radians. */
  uMoonAt: { value: new THREE.Vector3() }, uSunAt: { value: new THREE.Vector3() }, uSkyYaw: { value: 0 },
  uCloudLit: { value: new THREE.Vector3() }, uCloudShade: { value: new THREE.Vector3() }, uCloudCover: { value: 0.5 }, uStars: { value: 1 },
  uWet: { value: 0 }, uRain: { value: 0 },
  /** Lamp spacing, distance in from the barrier, height, both sides (0/1). */
  uLamps: { value: new THREE.Vector4(40, 0.4, 9, 1) },
  /** No street lamp stands beyond this s (near a fork), nor at s = 0. Set per stretch by world.ts. */
  uLampEnd: { value: 1e9 },
  /** Where two roads join, both are lit alike: how brightly at s = 0, how brightly at the other end, and where that is (1e9: no join). Set per stretch by world.ts. */
  uLampJoin: { value: new THREE.Vector3(0, 0, 1e9) }, uLampFrom: { value: -1e9 },
  /** 0–1: the lamps' own switch, for a rest area. */
  uLampOn: { value: 1 }, uLampsOut: { value: 0 },
  /** Half width of the road at the car. */
  uHalf: { value: 7 },
  /** Where a stretch of road lies in the whole night: metres driven when it begins, how far its middle has moved to the side at forks, and its length. The pattern in the tarmac is counted from it, so it runs on over a join. Set per stretch by world.ts. */
  uRoute: { value: new THREE.Vector3(0, 0, 1e9) },
  /** 0 in the open, 1 inside a tunnel. */
  uTunnel: { value: 0 },
  /** Height of the picture in CSS pixels, for detail that depends on how big a thing looks. Set by view.ts. */
  uTall: { value: 720 },
  /** Your headlights (beam() in LIGHT): position, direction, strength (high beam = 2). */
  uBeamAt: { value: new THREE.Vector3() }, uBeamDir: { value: new THREE.Vector3(0, 0, -1) }, uBeam: { value: 1 },
  /** A patrol car's siren (cars/traffic.ts): where its lamp bar is; which way the two lamps in it shine, x z and x z; and (how lit 0–1, how far round they are in radians, 1 = reduced motion: both just glow). */
  uSirenAt: { value: new THREE.Vector3() }, uSiren: { value: new THREE.Vector4(0, -1, 0, 1) }, uBeacon: { value: new THREE.Vector3() },
  /** 0–1: nerve burning. The painter lifts the colour. Set by view.ts. */
  uBoost: { value: 0 },
  /** 0–1: fog, out of the mood; and how fast the road runs under you (view.ts), which draws the lamp pools beside you into each other. */
  uFog: { value: 0 }, uRush: { value: 0 },
  /** 0–1: how far a newly built stretch has bloomed onto the paper (world.ts sets it round each draw). */
  uBorn: { value: 1 },
  /** Where the land built so far ends: from y metres before s = x everything sinks towards the height z, and nothing is drawn under w, the water. Set per stretch by world.ts. */
  uSink: { value: new THREE.Vector4(1e9, 1, 0, -1e9) },
  tSigns: { value: null as THREE.Texture | null },
  /** Shop signs and hoardings: world/places/inner-signs.ts paints it the first time a city is built. */
  tCity: { value: null as THREE.Texture | null },
  /** Leaves, grass, whole trees: painted once by surfaces/nature-atlas.ts when the world material is made. */
  tLeaves: { value: null as THREE.Texture | null },
  /** Tiling pigment noise, made by the painter: r, g soft clouds; b paper height; a warped hills for backruns. See PAINT below. */
  tPaint: { value: null as THREE.Texture | null },
  /** The road at your car, as a plane: the wet road's mirror lies in it. Set by view.ts. */
  uRoadAt: { value: new THREE.Vector3() }, uRoadUp: { value: new THREE.Vector3(0, 1, 0) },
  /** Set by the painter. uMirror: 0 dry, 1 reflections ready, 2 the reflection is being drawn right now (leave the road out). */
  uMirror: { value: 0 }, uMirrorMat: { value: new THREE.Matrix4() }, tMirror: { value: null as THREE.Texture | null }, tMirrorSoft: { value: null as THREE.Texture | null },
};

/** How far the town has gone to bed, minutes after 21:00: signs and windows go out from one o'clock, and by a quarter to two only the few that matter are left. */
export const asleep = (clock: number): number => { const t = Math.min(1, Math.max(0, (clock - 240) / 45)); return t * t * (3 - 2 * t); };
/** Is the light of a sign with this seed out by now? Those above 0.9 burn all night. The same sum as in surfaces/city.ts. */
export const napping = (seed: number, late: number): boolean => seed <= 0.9 && seed / 0.9 < late * 0.86;

export function applyMood(m: Mood, place: PlaceId): void {
  const v = (u: { value: THREE.Vector3 }, a: readonly number[]): void => { u.value.set(a[0]!, a[1]!, a[2]!); };
  v(shared.uZenith, m.zenith); v(shared.uMid, m.mid); v(shared.uHorizon, m.horizon); v(shared.uGlow, m.glow); v(shared.uHaze, m.haze);
  v(shared.uAmbUp, m.ambientUp); v(shared.uAmbDown, m.ambientDown); v(shared.uKey, m.key); v(shared.uKeyDir, m.keyDir); shared.uKeyDir.value.normalize();
  v(shared.uLamp, m.lamp); v(shared.uCloudLit, m.cloudLit); v(shared.uCloudShade, m.cloudShade);
  v(shared.uCloudRim, m.cloudRim); v(shared.uUnder, m.underglow); v(shared.uSunGlow, m.sunGlow); v(shared.uFar, m.far); v(shared.uWater, m.water); v(shared.uMoonAt, m.moonAt); v(shared.uSunAt, m.sunAt);
  shared.uClouds.value.set(...m.clouds); shared.uDrift.value = m.drift; { const k = shared.uKeyDir.value, a = shared.uSkyYaw.value, c = Math.cos(a), n = Math.sin(a); k.set(k.x * c - k.z * n, k.y, k.z * c + k.x * n); }
  shared.uFog.value = Math.min(1, Math.max(0, (m.hazeDensity / 0.0013 - 1.15) / 2)) * (1 - shared.uRain.value);
  shared.uHazeDensity.value = m.hazeDensity; shared.uElectric.value = m.electric; shared.uLampsOut.value = m.lampsOut; shared.uWindows.value = m.windows; shared.uCloudCover.value = m.cloudCover; shared.uStars.value = m.stars;
  const l = LAMPS[place]; shared.uLamps.value.set(l.gap, l.d, l.h, l.both ? 1 : 0);
}

export const NOISE = /* glsl */ `
float sq(float x) { return x * x; } float pw(float x, float e) { return pow(max(x, 0.0), e); } // never pow() of something that can be negative, not even squared: phones answer "not a number", and it comes out black (test-strict.mjs)
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p) { vec2 i = floor(p), w = fract(p); w = w * w * (3.0 - 2.0 * w);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), w.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), w.x), w.y); }
float fbm(vec2 p) { return vnoise(p) * 0.52 + vnoise(p * 2.03 + 17.0) * 0.3 + vnoise(p * 4.1 - 9.0) * 0.18; }
`;

/** Every fragment shader writes both layers through emit(). */
export const OUT = /* glsl */ `
layout(location = 0) out vec4 oColor;  // linear colour, may pass 1; a = how much of it is light that should bleed
layout(location = 1) out vec4 oGuide;  // view normal xy, identity, class: 0 sky, 0.5 painted world, 0.6 the same laid flat (tarmac), 1 cel (cars)
uniform float uMirror;
void emit(vec3 c, float bleed, vec3 n, float id, float cls) { if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0); /* one broken dot would spread through every blur */ if (uMirror > 1.5) c = min(c, 2.2); /* one hot dot in so small a picture would blink */ oColor = vec4(c, bleed); oGuide = vec4(n.xy * 0.5 + 0.5, id, cls); }
`;

export const LIGHT = /* glsl */ `
uniform vec3 uHaze, uAmbUp, uAmbDown, uKey, uKeyDir, uLamp, uBeamAt, uBeamDir;
uniform float uFog, uRush, uTime, uHazeDensity, uElectric, uWindows, uWet, uRain, uHalf, uTunnel, uBeam;
uniform vec4 uLamps; uniform vec3 uLampJoin; uniform float uLampEnd, uLampOn, uLampsOut, uLampFrom;
#ifndef SMEAR
#define SMEAR 0.82
#endif
/** Street lamps repeat along the road, so their light is worked out from road space instead of being placed. */
/** Metres along from the nearest lamp there is: none stands at s = 0 or beyond "end", so light dies away smoothly at the ends of a road. */
float lampAlong(float s, float gap, float end) { return s - gap * clamp(floor(s / gap + 0.5), 1.0, max(1.0, floor(end / gap))); }
/** At dawn they go out one here, two there. The same sum as lampLit() below. */
float lampLit(float s, float gap, float end) { return 1.0 - step(end, 1e8) * smoothstep(0.0, 0.03, uLampsOut - 0.03 - 0.94 * fract(clamp(floor(s / gap + 0.5), 1.0, max(1.0, floor(end / gap))) * 0.618034)); }
float lampRow(vec3 road, vec3 up, float gap, float top, float both, float end) {
  float s = lampAlong(road.x, gap, end), h = top - road.z, blur = uRush * smoothstep(60.0, 14.0, distance(vWorld, cameraPosition)); s = mix(abs(s), gap * 0.21, min(1.0, SMEAR * blur)); // what rushes past you smears into one steady light. Cars keep a little of the slide (SMEAR)
  float side = uHalf - uLamps.y - 1.4, power = 1.75 * top * top, l = 0.0; // taller lamps burn brighter
  for (int i = 0; i < 2; i++) {
    if (i == 1 && both < 0.5) break;
    vec3 to = vec3(s, (i == 0 ? -side : side) - road.y, h);
    float r2 = dot(to, to);
    float c = max(0.0, h) / sqrt(r2); l += c * c * power / (r2 + 14.0) * (0.55 + 0.45 * up.y);
  }
  s /= top * 1.2; return l * exp(-s * s) * lampLit(road.x, gap, end); // hoods keep each pool to itself: dark lies between them, and slides over the cars
}
/** How much of the light is this road's own lamps: none where it joins another, all of it a few seconds' drive away. */
float lampOwn(float s) { return smoothstep(12.0, 170.0, min(s - uLampFrom, uLampJoin.z - s)); }
/** The even light two roads share where they join. */
float lampShared(vec3 road, vec3 up) { return (road.x - uLampFrom < uLampJoin.z - road.x ? uLampJoin.x : uLampJoin.y) * (1.0 - clamp(uLampsOut, 0.0, 1.0)) * (0.55 + 0.45 * up.y) * clamp(1.15 - road.z / 8.0, 0.0, 1.0) * exp(-road.y * road.y / 260.0); }
vec3 lampLight(vec3 road, vec3 up) { // in the mouth of a tunnel, some of each
  float l = 0.0;
  if (uTunnel < 0.99) { float own = lampOwn(road.x); l = lampRow(road, up, uLamps.x, uLamps.z, uLamps.w, uLampEnd) * own; if (own < 1.0) l += lampShared(road, up) * (1.0 - own); l *= 1.0 - uTunnel; }
  if (uTunnel > 0.01) l += uTunnel * lampRow(road, up, 14.0, 5.2, 1.0, 1e9);
  return uLamp * l * uElectric * uLampOn;
}
/** Your headlights: strongest a few car lengths out, thinning to nothing at the sides and beyond. wet (about -0.5–0.5): the paint's own unevenness, which breaks the edges. */
vec3 beam(vec3 wp, vec3 n, float wet) {
  vec3 to = wp - uBeamAt; float flat_ = max(length(uBeamDir.xz), 0.01); vec2 fw = uBeamDir.xz / flat_;
  float f = dot(to.xz, fw), d = dot(to.xz, vec2(-fw.y, fw.x)); if (f < 0.0 || uBeam < 0.01) return vec3(0.0);
  float high = clamp(uBeam - 1.0, 0.0, 1.0), rise = to.y - (uBeamDir.y / flat_ + 0.055) * f; // metres above the lamps
  float off = abs(d) / (2.0 + f * mix(0.27, 0.33, high)) * (1.0 + 0.9 * wet), side = exp(-1.5 * off * off);
  float reach = smoothstep(3.0, mix(14.0, 19.0, high), f * (1.0 + 0.5 * wet)) * exp(-f * mix(0.03, 0.016, high)), cut_ = mix(mix(0.12 * exp(-max(0.0, rise) * 0.6), 1.0, 1.0 - smoothstep(-0.05, 0.75, rise + wet * 0.3)), exp(-max(0.0, rise) * 0.2 * (1.0 + wet)), high);
  return vec3(1.0, 0.74, 0.4) * side * reach * cut_ * (0.5 + 0.5 * max(0.0, -dot(n, normalize(to)))) * mix(18.0, 13.0, high) * min(1.0, uBeam * 2.0) * uElectric; // half is a parked car's, and all there is: below that it's going out
}
/** Two red beams going round on a patrol car's roof, across whatever they meet. wet: as for beam(). */
uniform vec3 uSirenAt, uBeacon; uniform vec4 uSiren;
vec3 sweeps(vec3 wp, vec3 n, float wet) {
  if (uBeacon.x < 0.01) return vec3(0.0);
  vec3 to = wp - uSirenAt; float r = length(to); if (r > 55.0) return vec3(0.0);
  vec2 h = to.xz / max(length(to.xz), 0.4); float a = max(0.0, dot(h, uSiren.xy) + wet * 0.06), b = max(0.0, dot(h, uSiren.zw) + wet * 0.06); a *= a; a *= a; b *= b; b *= b;
  float sweep = mix(0.1 + a * a + b * b, 0.22, uBeacon.z), fall = smoothstep(55.0, 18.0, r) / (1.0 + r * r * 0.012) * mix(0.3, 1.0, smoothstep(1.2, 4.0, r)); // on its own bonnet, only a blush
  return vec3(1.0, 0.055, 0.06) * uBeacon.x * sweep * fall * (0.3 + 0.7 * max(0.0, -dot(n, to / max(r, 0.01)))) * (0.45 + 0.55 * uElectric);
}
vec3 hazed(vec3 c, float dist) { return mix(c, uHaze, 1.0 - exp(-dist * uHazeDensity * (1.0 + uFog))); }
`;

/** Paint that belongs to the world, not the screen, so it doesn't swim at speed. Needs vDist. */
export const PAINT = /* glsl */ `
uniform sampler2D tPaint;
/** Pigment at q (metres). The brush stays about the same size in the picture however far off the surface is: it swaps scale by distance. */
vec4 washes(vec2 q, float dist) {
  float l = log2(clamp(dist, 6.0, 1200.0) * 0.85), f = fract(l), k = exp2(-floor(l)); vec2 x = dFdx(q) * k, y = dFdy(q) * k; q *= k;
  return mix(textureGrad(tPaint, q, x, y), textureGrad(tPaint, q * 0.5, x * 0.5, y * 0.5), smoothstep(0.0, 1.0, f));
}
/** Light laid in separate washes, each about half as strong as the last, with edges that wander. x > 0. */
float layered(float x, float wander) { float y = log2(max(x, 0.002)) * 1.15 + wander, i = floor(y); return exp2((i + smoothstep(0.3, 0.7, y - i) - wander) / 1.15); }
`;

const WORLD_VERT = /* glsl */ `
uniform float uTime, uHalf; uniform vec4 uSink; in vec4 aTint; in vec4 aInfo; in vec3 aRoad;
out vec3 vWorld, vN, vTint, vRoad; out vec2 vUv2; flat out float vKind; out vec4 vInfo; out float vDist; out vec3 vLocal;
${NATURE_VERT}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  // aInfo.z: how far the wind moves it, up to a metre.
  w.xz += aInfo.z * 0.5 * vec2(sin(uTime * 1.1 + w.x * 0.15 + w.z * 0.11), cos(uTime * 0.8 + w.z * 0.17)) * (0.6 + 0.4 * sin(uTime * 2.7 + w.x));
  vWorld = w.xyz; vLocal = position;
  vN = normalize(mat3(modelMatrix) * normal); vTint = aTint.rgb; vKind = floor(aTint.a * 255.0 + 0.5); vInfo = aInfo; vUv2 = uv; vRoad = aRoad;
  // Land never ends in a cut edge: it slopes down into the water, the hills first and then the road (Shoreline in world/shore.ts).
  if (uSink.x < 1e8 && abs(vKind - 71.0) > 0.5) vWorld.y = w.y = mix(w.y, uSink.z, mix(smoothstep(uSink.x - 0.5 * uSink.y, uSink.x, aRoad.x), smoothstep(uSink.x - uSink.y, uSink.x - 0.1 * uSink.y, aRoad.x), smoothstep(uHalf + 2.0, uHalf + 50.0, abs(aRoad.y))));
  if (vKind > 59.5) natureVert(w); // cards turn to face you, wires keep their width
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
  float cel;    // 1: laid on top like the cars, sharp and still. For lettering
};
`;
const WORLD_FRAG = /* glsl */ `
precision highp float;
in vec3 vWorld, vN, vTint, vRoad, vLocal; in vec2 vUv2; flat in float vKind; in vec4 vInfo; in float vDist;
uniform float uBorn; uniform vec4 uSink; uniform sampler2D tSigns;
#define SMEAR 0.995
${NOISE}${LIGHT}${OUT}${PAINT}${SURF}
uniform sampler2D tMirror, tMirrorSoft; uniform mat4 uMirrorMat; uniform vec3 uRoadAt, uRoadUp, uMid, uHorizon, uWater, uFar;
${SURF_GENERIC}${SURF_ROAD}${SURF_CITY}${SURF_NATURE}
void main() {
  if (vWorld.y < uSink.w && abs(vKind - 71.0) > 0.5) discard; // under water
  Surf s; s.n = normalize(vN); if (!gl_FrontFacing) s.n = -s.n;
  s.color = vTint; s.glow = vTint * vInfo.x * 1.7; s.gloss = 0.0; s.drift = 1.0; s.alpha = 1.0; s.cel = 0.0;
  int k = int(vKind + 0.5);
  if (k < 20) surfGeneric(k, s); else if (k < 40) surfRoad(k, s); else if (k < 60) surfCity(k, s); else surfNature(k, s);
  if (s.alpha < 0.5) discard;
  // A new stretch comes as a pale wash that spreads, then darkens as it dries.
  float fresh = 1.0;
  if (uBorn < 1.0) { float w = uBorn * 1.5 - 0.62 * fbm(vWorld.xz * 0.045 + vWorld.y * 0.06) - 0.38 * clamp((vWorld.y - cameraPosition.y + 14.0) / 60.0, 0.0, 1.0); if (w < 0.0) discard; fresh = smoothstep(0.0, 0.5, w); }
  vec3 n = s.n; bool near = vRoad.y < 90.0;
  if (uMirror > 1.5 && near && vRoad.z < 0.04) discard; // the road isn't in its own mirror
  bool tar = k == 20; vec2 way = tar ? roadAt() : vRoad.xy;
  vec2 q = near ? (abs(n.y) > 0.6 ? way * vec2(0.075, 0.8) : vec2(vRoad.x + vRoad.y, vRoad.z)) : (abs(n.y) > 0.6 ? vLocal.xz : vec2(vLocal.x + vLocal.z, vLocal.y));
  // A tree stands at one place along the road: its bark and leaves carry their own marks, or every wash on them would lie in level stripes.
  if (k == 64) q = vUv2 * vec2(1.0, 0.3); else if (k == 65) q = vLocal.xy * vec2(1.4, 1.0) + vec2(vLocal.z, vLocal.z * 0.7);
  vec4 pig = washes(q + (tar ? 0.0 : vInfo.y * 37.0), vDist);
  bool said = k == 21 || k == 22 || k == 27 || k == 28 || k == 34; // things that tell you where to go stay plain to read
  // ── Light: a cool wash everywhere, the moon's wash where it turns to it, warm pools under the lamps.
  vec3 amb = mix(uAmbDown, uAmbUp, 0.5 + 0.5 * n.y);
  float black = (1.0 - smoothstep(0.03, 0.1, dot(uAmbUp, vec3(0.3, 0.5, 0.2)))) * uElectric; // the black hours
  if (near) amb *= 1.0 - uElectric * uElectric * mix(0.12, 0.46 - (tar ? 0.34 * black : 0.0), smoothstep(0.5, 0.9, n.y) * step(vRoad.z, 0.4)); // the road is the dark the lights are painted on, until the hour is as dark as that itself
  if (tar) pig.rg = mix(vec2(0.5), texture(tPaint, way * vec2(0.011, 0.09), 1.5).rg, 0.8); // tarmac: big quiet shapes that run with the road
  float key = smoothstep(0.0, 0.2, dot(n, uKeyDir) + (pig.g - 0.5) * 0.3) * (1.0 - uTunnel * step(abs(vRoad.y), uHalf + 1.0));
  vec3 light = amb * mix(vec3(0.86, 0.92, 1.12), vec3(1.0), key) + uKey * key, warm = vec3(0.0);
  if (near) warm += lampLight(vRoad, n);
  float w = max(warm.r, max(warm.g, warm.b));
  if (w > 0.002) warm *= mix(1.0, layered(w, (pig.r - 0.5) * 0.9) / w, tar ? 0.0 : 0.6);
  // A lamp's wash stops: past its pool the night's own blue comes back, instead of a thin tan over everything.
  float lampt = mix(1.0, smoothstep(0.1, 0.55, w * (0.8 + 0.4 * pig.g)), uElectric); warm *= 0.12 + 0.88 * lampt;
  // Your own light counts for most where there's no other. It has no such edge: it thins out through the wash it lies in.
  vec3 own = beam(k == 64 && vInfo.x > 0.01 ? vec3(vWorld.x, mix(uBeamAt.y, vWorld.y, 0.35), vWorld.z) : vWorld, n, (pig.r - 0.5) * 1.1 + (pig.a - 0.5) * 0.7) / (1.0 + 1.3 * warm.r); warm += own; w = max(warm.r, max(warm.g, warm.b)); lampt = max(lampt, smoothstep(0.0, 1.3, own.r));
  // Orange over ultramarine makes mud. A painter lets one win, with a rosy violet where they meet.
  float win = smoothstep(tar ? 0.5 : 0.42, tar ? 0.76 : 0.85, w / (w + 0.6 * max(amb.r, max(amb.g, amb.b)) + 1e-3)) * lampt;
  light = light * mix(1.0, 0.42, win) + warm * mix(vec3(0.5, 0.34, 0.62), vec3(1.0), win);
  // ── Pigment: thicker here, thinner there, two colours that never quite mixed, and now and then a backrun with a dried rim.
  // Away from the light, things are one dark shape: what they're made of goes first, then the brushwork.
  vec3 fall = light * vec3(0.3, 0.56, 0.14); float seen = mix(1.0, smoothstep(0.03, 0.3, fall.r + fall.g + fall.b), uElectric * (said || tar ? 0.0 : 1.0));
  if (k < 60) s.color = mix(vTint * 0.86, s.color, 0.3 + 0.7 * seen);
  float far = exp(-vDist * 0.0035), lay = (0.25 + 0.75 * seen) * s.drift * (0.35 + 0.65 * far) * (tar ? 0.22 : near && vRoad.z < 0.04 && n.y > 0.6 ? 0.5 : 1.0); // the road stays calm: it has to be read
  float run = smoothstep(0.66, 0.7, pig.a), rim = smoothstep(0.56, 0.665, pig.a) * (1.0 - run);
  float dens = 1.0 + lay * ((pig.r - 0.5) * 0.85 + rim * 0.22 - run * 0.2);
  vec3 lit = pow(max(s.color, 0.004), vec3(dens)) * light;
  lit *= mix(vec3(1.0), mix(vec3(0.84, 0.95, 1.14), vec3(1.16, 1.0, 0.88), smoothstep(0.25, 0.75, pig.g)), lay);
  lit = max(mix(vec3(dot(lit, vec3(0.3, 0.56, 0.14))), lit, 1.28), 0.0); // clean colour: no greys
  { float L = dot(lit, vec3(0.3, 0.56, 0.14)); lit *= mix(1.0, 0.42 + 0.58 * smoothstep(0.0, 0.085, L), uElectric * (said ? 0.0 : tar ? 0.35 * (1.0 - black) : near ? 0.7 - 0.7 * smoothstep(0.5, 0.8, n.y) : 1.0) * (1.0 + 0.2 * black)); } // whatever edges the road keeps its lit top
  { vec3 red = sweeps(vWorld, n, pig.r - 0.5) * (0.1 + 1.6 * s.color) * 2.9 * (0.75 + 0.5 * pig.g); lit += red / (1.0 + 1.1 * red.r); } // never so much that the whole road goes red under you
  // ── The wet road: what stands on it, dragged down towards you, broken where the tarmac is only damp.
  float shine = 0.0, g = max(s.glow.r, max(s.glow.g, s.glow.b));
  if (s.gloss > 0.02 && uMirror > 0.5 && uMirror < 1.5 && n.y > 0.6) {
    vec4 m = uMirrorMat * vec4(vWorld, 1.0); vec3 eye = normalize(cameraPosition - vWorld);
    vec4 stroke = near ? texture(tPaint, way * vec2(0.03, 0.55)) : washes(vWorld.xz, vDist); // long along the road, so it doesn't flicker past
    float puddle = smoothstep(0.5, 0.62, pig.a * 0.6 + pig.r * 0.4) * smoothstep(0.3, 0.9, s.gloss), graze = pw(1.0 - max(0.0, dot(eye, n)), 3.0);
    vec2 uv = m.xy / m.w + (stroke.rg - 0.5) * vec2(0.012, 0.045) * (1.0 - 0.75 * puddle);
    vec3 seen = mix(texture(tMirrorSoft, uv).rgb, texture(tMirror, uv).rgb, puddle * 0.75);
    seen = max(mix(vec3(dot(seen, vec3(0.3, 0.56, 0.14))), seen, 1.3), 0.0);
    seen *= 1.0 + 1.6 * smoothstep(0.35, 1.4, max(seen.r, max(seen.g, seen.b)));
    seen *= 1.0 - 0.6 * black * (1.0 - smoothstep(0.03, 0.3, dot(seen, vec3(0.3, 0.56, 0.14)))); // in the black hours only lights lie on the water, not the dull sky round them
    { float hot = max(seen.r, max(seen.g, seen.b)), rich = black * uRain * smoothstep(0.15, 0.7, hot); seen *= mix(vec3(1.0), mix(vec3(1.5), vec3(2.0, 1.4, 0.9), smoothstep(0.2, 0.6, (seen.r - seen.b) / max(hot, 0.01))), rich); } // and in rain they are the richest thing there is, a lamp more amber than itself
    float k = min(1.0, pw(s.gloss, 0.46) * mix(0.56, 1.0, graze) * mix(0.66 + 0.5 * smoothstep(0.35, 0.6, stroke.r), 1.15, puddle));
    if (near) k *= 1.0 - 0.85 * min(1.0, uRush) * smoothstep(60.0, 14.0, vDist) * (1.0 - smoothstep(0.5, 0.85, uWet)); // on a road that's only damp, what stands beside it would flick past under you
    lit = lit * (1.0 - min(0.75, k * 0.65)) + min(seen, vec3(3.0)) * k; shine = clamp(max(seen.r, max(seen.g, seen.b)) * k - 0.35, 0.0, 1.0) * 0.3;
  }
  // Fog or rain in the black hours: the picture steps back from you, darkest at your feet, paler with every layer. What has light on it stays out of that, and keeps its colour.
  float deep = black * max(uFog, 0.6 * uRain) * (said ? 0.4 : 1.0);
  if (deep > 0.01) {
    float has = smoothstep(0.08, 0.32, max(lit.r, lit.g * 0.75)); lit *= mix(1.0, 0.36 + 0.64 * smoothstep(12.0, 105.0, vDist), deep * (1.0 - has)); // blue is never the light here
    lit = max(mix(vec3(dot(lit, vec3(0.3, 0.56, 0.14))), lit, 1.0 + 0.12 * deep * has), 0.0) * mix(vec3(1.0), vec3(1.2, 0.93, 0.72), max(deep, 0.9 * black * uRain * float(!said)) * has * step(lit.b, lit.r)); // amber, not lemon
  }
  // ── Air: far things are fewer, paler, cooler washes, palest at their feet.
  float feet = near ? 0.0 : exp(-max(0.0, vWorld.y - uRoadAt.y + 6.0) * 0.045);
  float thick = vDist;
  if (uFog > 0.01) { // Fog is cut paper: a few flat sheets one behind the other, each a step nearer the colour of the air, and towers go into it from the top.
    float y = log2(max(vDist, 6.0) / 34.0) / 1.2 + (tar ? 0.0 : (pig.g - 0.5) * 0.3 + sin(vWorld.x * 0.05 + vWorld.z * 0.037) * 0.12), i = floor(y), step_ = 34.0 * exp2((i + smoothstep(0.36, 0.64, y - i)) * 1.2);
    step_ *= mix(0.3, 1.0, smoothstep(18.0, 62.0, vDist)); // the nearest sheet is still its own dark
    thick = mix(vDist, tar || near && vRoad.z < 0.04 ? vDist : step_, uFog) * (1.0 + 1.1 * uFog);
    float flat_ = uFog * smoothstep(30.0, 130.0, vDist) * (said ? 0.3 : 1.0); lit = mix(lit, mix(uFar, vec3(dot(lit, vec3(0.3, 0.56, 0.14))), 0.35), 0.8 * flat_);
    thick += uFog * smoothstep(9.0, 62.0, vWorld.y - uRoadAt.y) * smoothstep(25.0, 110.0, vDist) * 2.2 / uHazeDensity;
  }
  float air = 1.0 - exp(-thick * uHazeDensity * (1.0 + 1.6 * feet * (1.0 - 0.6 * uFog)) * (1.0 + (pig.r - 0.5) * 0.4 * (1.0 - uFog)));
  lit = mix(lit, uHaze, air); lit = mix(uHaze, lit, fresh); s.glow *= fresh;
  emit(lit + s.glow * uElectric * exp(-(uFog > 0.01 ? mix(vDist, thick, uFog) : vDist) * uHazeDensity * (0.6 + 0.3 * uFog)), max(shine, min(1.0, g * 0.6) * uElectric), (viewMatrix * vec4(n, 0.0)).xyz, tar ? 0.96 : fract(vKind * 0.137 + vInfo.y * 0.37 + dot(vTint, vec3(0.3, 0.5, 0.7))), s.cel > 0.5 ? 1.0 : tar ? 0.6 : 0.5);
}`;

const all: THREE.Material[] = [];
const keep = <T extends THREE.Material>(m: T): T => { all.push(m); return m; };

/** One material for all scenery. */
export function worldMaterial(): THREE.ShaderMaterial {
  shared.tLeaves.value ??= makeLeafAtlas();
  return keep(new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: shared, vertexShader: WORLD_VERT, fragmentShader: WORLD_FRAG, side: THREE.DoubleSide }));
}

/**
 * ── Cars: how to encode a model for celMaterial() ─────────────────────────────
 * Attributes: position, normal (car space: x right, y up, nose towards -Z, origin on the tarmac), aTint (vec4), aInfo (vec4). No uv needed.
 *   aTint.rgb  colour of this bit (linear). On part 0 it is MULTIPLIED by the paint colour if one is set, so leave body panels white (1,1,1),
 *              and use e.g. 0.8 grey for a darker second tone. Without a paint colour it is used as it is.
 *   aTint.a    part id as a byte (id / 255 in a float attribute or a normalised Uint8; Mesher's `kind: id` does exactly this):
 *     0 body paint     1 glass            2 bright trim, chrome   3 rubber, black plastic, grilles, gaps
 *     4 tail lamp      5 headlamp         6 left indicator        7 right indicator
 *     8 wheel metal    9 decal or plate (flat colour, always readable, never tinted by the paint)
 *    10 brake light only (high-mount); on instanced traffic, a patrol car's red lamps, lit by its siren    11 reversing/fog, dim lamp glass    12 a lit thing: taxi roof sign, a lorry's marker lamps (glow = aInfo.x)
 *    13 print on a number plate, close up   14 the same, simpler, from far off   15 the plate itself. No ink lines between these three.
 *    16 hair, no ink between its colours   17 underneath, where no light gets
 *   aInfo.x    glow 0–1 for anything not a lamp (dashboard, neon under the sill). Lamps 4–7 and 10 light themselves from the uniforms.
 *   aInfo.y    seed 0–1: neighbouring panels with different seeds get an ink line between them (door shuts, bonnet edge). Same seed + same part = no line.
 * Uniforms (one material per car): uAt = (s, d, 0) every frame, uBrake 0–1, uLights 0 off / 1 on / 2 high beam, uBlink -1 left / 0 / 1 right / 2 hazards
 *   (it flashes by itself), uPaint = linear rgb for part 0, or x < 0 for none.
 * Instanced traffic: use a THREE.InstancedMesh with this same material (celMaterial(true)); per instance add InstancedBufferAttributes
 *   iAt (s, d, brake + 2 with the siren on, blink) and iPaint (r, g, b, lights + 0.25 + up to 0.2 more for a nose that dips, less for one that lifts). They replace the uniforms.
 * ART (one car with a livery, cars/liveries.ts): a sheet of graphics laid over part 0 by which way it faces.
 * Under every car put a flat quad with shadowMaterial() (see below): it is what holds the car on the road.
 */
export interface CelUniforms { uAt: { value: THREE.Vector3 }; uBrake: { value: number }; uLights: { value: number }; uBlink: { value: number }; uPaint: { value: THREE.Vector3 }; /** 0 whole, 1 wrecked: scuffs, then dead lamps. */ uHurt: { value: number } }
export type CelMaterial = THREE.ShaderMaterial & { uniforms: typeof shared & CelUniforms };
/** A corner knocked in (cars/hero.ts): how deep, at a point of the car as built. uBash = where the corner was, and how hard it was hit, 0–1. Folds, not a bowl: a panel creases. */
const DENT = /* glsl */ `
#ifdef LIMBS
uniform vec4 uBash; const vec3 BASH = vec3(0.68, 0.10, -0.72);
float dent(vec3 p) { vec3 q = (p - uBash.xyz) * vec3(2.3, 2.5, 2.1); float f = max(0.0, 1.0 - dot(q, q)); if (f <= 0.0) return 0.0;
  float a = abs(fract(q.y * 1.3 + q.x * 0.9 + 0.1) - 0.5), b = abs(fract(q.x * 1.7 - q.y * 0.8 + q.z * 0.5 + 0.35) - 0.5); return uBash.w * 0.19 * f * (0.45 + 0.75 * a + 0.55 * b); }
#endif
`;
const CEL = 'cel', SHADE = 'shade';
interface Drawn { groupOrder: number; renderOrder: number; materialVariant: number; z: number; id: number; material: THREE.Material }
const turn = (o: Drawn): number => (o.material.name === SHADE ? 0.5 : o.material.name === CEL ? o.renderOrder + 0.6 : o.renderOrder);
/** What the solid things are drawn in (Painter): the ground, then the shadows on it, then the cars and people standing in them, then the sky. */
export const order = (a: Drawn, b: Drawn): number => a.groupOrder - b.groupOrder || turn(a) - turn(b) || a.material.id - b.material.id || a.materialVariant - b.materialVariant || a.z - b.z || a.id - b.id;
/** Flat animation-cel paint for cars: hard-edged tones, lamps sliding over the bodywork, no texture. */
export function celMaterial(instanced = false): CelMaterial {
  return keep(new THREE.ShaderMaterial({
    name: CEL, glslVersion: THREE.GLSL3, side: THREE.DoubleSide, defines: instanced ? { MANY: 1 } : {},
    uniforms: { ...shared, uAt: { value: new THREE.Vector3() }, uBrake: { value: 0 }, uLights: { value: 1 }, uBlink: { value: 0 }, uPaint: { value: new THREE.Vector3(-1, 0, 0) }, uHurt: { value: 0 } },
    vertexShader: /* glsl */ `
in vec4 aTint; in vec4 aInfo; uniform vec3 uAt, uPaint; uniform float uBrake, uLights, uBlink, uHurt;
#ifdef MANY
in vec4 iAt, iPaint;
#endif
#ifdef LIMBS // one car's moving pieces (cars/hero.ts): aBone = bone, second bone, how much of the second 0–255
in vec4 aBone; uniform mat4 uBones[LIMBS];
#endif
${DENT}uniform float uTall;
#ifdef ART
out vec3 vArt, vArtN;
#endif
out vec3 vWorld, vN, vNL, vVL, vTint, vRoad, vOwn; flat out vec4 vState; out vec4 vInfo; out float vDist; flat out float vKind, vSame;
void main() {
#ifdef MANY
  mat4 M = modelMatrix * instanceMatrix; vec2 at = iAt.xy; vState = vec4(iAt.z, iPaint.a, iAt.w, 0.0); vec3 body = iPaint.rgb;
#else
  mat4 M = modelMatrix; vec2 at = uAt.xy; vState = vec4(uBrake, uLights, uBlink, uHurt); vec3 body = uPaint;
#endif
  vec3 at0 = position, nrm = normal;
#ifdef ART
  vArt = position; vArtN = normal;
#endif
#ifdef MANY
  float dip = fract(iPaint.a); if (dip > 0.01) at0.y += (dip - 0.25) * 0.14 * at0.z * smoothstep(0.1, 0.7, at0.y); // the body dives on its springs; the tyres stay where they are
#endif
#ifdef LIMBS
  mat4 B = uBones[int(aBone.x + 0.5)]; if (aBone.z > 0.5) B = B * (1.0 - aBone.z / 255.0) + uBones[int(aBone.y + 0.5)] * (aBone.z / 255.0);
  at0 = (B * vec4(position + (uBash.w > 0.0 ? BASH * dent(position) : vec3(0.0)), 1.0)).xyz; nrm = normalize(mat3(B) * normal);
#endif
  vec4 w = M * vec4(at0, 1.0); vWorld = w.xyz; vN = normalize(mat3(M) * nrm); vNL = nrm; vVL = transpose(mat3(M)) * (cameraPosition - w.xyz);
#ifdef WHEEL // spinning parts, instanced within one car: shade them in the car's space, so the light doesn't turn with them
  vNL = normalize(mat3(instanceMatrix) * normal); vVL = transpose(mat3(modelMatrix)) * (cameraPosition - w.xyz);
#endif
  vKind = floor(aTint.a * 255.0 + 0.5); vInfo = aInfo; vTint = aTint.rgb * (vKind < 0.5 && body.x >= 0.0 ? body : vec3(1.0));
  vOwn = at0; vRoad = vec3(at.x - at0.z, at.y + at0.x, at0.y); vec4 v = viewMatrix * w; vDist = length(v.xyz); gl_Position = projectionMatrix * v;
  // Number plates: the small print up close, four fat figures from any further off. Judged once for the whole car, by how many pixels a metre gets.
  // Shop lettering the same way, each word at its own size: aInfo.z = 2 mm steps, + 128 for the mark that stands in for it.
  float word = floor(aInfo.z * 255.0 + 0.5), far = step(127.5, word); word -= 128.0 * far; vSame = word > 0.5 && far < 0.5 ? dot(body.x >= 0.0 ? body : vec3(0.0), vec3(0.31, 0.57, 0.73)) + 0.05 : -1.0;
  if (word > 0.5 || (vKind > 12.5 && vKind < 14.5)) { float mpp = length((viewMatrix * M[3]).xyz) * 2.0 / (projectionMatrix[1][1] * uTall); if (word > 0.5 ? (mpp < word * 0.002) != (far < 0.5) : (mpp < 0.0055) != (vKind < 13.5)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); } }`,
    fragmentShader: /* glsl */ `
precision highp float;
${DENT}#ifdef LIMBS
uniform mat4 modelMatrix;
#endif
in vec3 vWorld, vN, vNL, vVL, vTint, vRoad, vOwn; flat in vec4 vState; in vec4 vInfo; in float vDist; flat in float vKind, vSame;
uniform vec3 uMid, uHorizon, uZenith;
${NOISE}${LIGHT}${OUT}
#ifdef ART // graphics over the paint (cars/liveries.ts): one sheet, five pieces, and each bit of the car wears the piece it faces most
uniform sampler2D uArt; uniform vec4 uArtAt[5]; uniform vec3 uArtMore; in vec3 vArt, vArtN;
/** What's painted here: its light and how thickly. */
vec4 livery(inout int part) {
  float seen = dot(vNL, vVL) < 0.0 ? -1.0 : 1.0; vec3 p = vArt, n = normalize(vArtN + vec3(0.0, 1e-5, 0.0)) * seen, m = abs(n); vec2 gx, gy, q; vec3 dx = dFdx(p), dy = dFdy(p);
  int r = n.y > max(m.x, m.z) * 0.9 ? 2 : m.x > m.z ? (p.x < 0.0 ? 0 : 1) : n.z > 0.0 ? 3 : 4;
  // The black plastic at the back, its lip and bumper, is painted too where a design reaches it: it's what you see from behind. Not holes, not seals.
  bool back = part == 3 && p.z > uArtMore.x && vTint.r > 0.02 && p.y > 0.28 && (r == 2 || r == 3); if (part != 0 && !back) return vec4(0.0);
  if (seen < 0.0 && (r < 2 || (r > 2 && (r == 3) != (p.z > 0.0)))) return vec4(0.0); // the inside of the far door, through a window
  if (r == 2) { q = p.zx; gx = dx.zx; gy = dy.zx; } else if (r < 2) { float s = r == 0 ? 1.0 : -1.0; q = vec2(p.z * s, -p.y); gx = vec2(dx.z * s, -dx.y); gy = vec2(dy.z * s, -dy.y); } else { float s = r == 3 ? 1.0 : -1.0; q = vec2(p.x * s, -p.y); gx = vec2(dx.x * s, -dx.y); gy = vec2(dy.x * s, -dy.y); }
  vec4 at = uArtAt[r], c = textureGrad(uArt, q * at.xy + at.zw, gx * at.xy, gy * at.xy); if (c.a < 0.004) return vec4(0.0);
  c.rgb /= c.a; if (back && c.a > 0.5) part = 0; return vec4(pw(c.r, 2.2), pw(c.g, 2.2), pw(c.b, 2.2), c.a);
}
#endif
/** Bodywork is watercolour like everything round it: deeper where the wash pooled, thinner where it ran off, and here and there the edge of a second coat. p: where on the car, in metres. The painted graphics (dev/art/wet.ts) dry the same way. */
vec3 washed(vec3 t, vec3 p, float k) {
  vec2 q = vec2(p.z + p.x * 0.4, p.y * 1.15 + abs(p.x) * 0.7); float grit = vnoise(q * 15.0), n = (vnoise(q * vec2(1.7, 2.3) + 3.0) * 0.56 + vnoise(q * vec2(4.1, 5.3) + 11.0) * 0.32 + grit * 0.12 - 0.5) * 2.6;
  float glaze = vnoise(q * vec2(1.3, 2.1) + 31.0) * 0.74 + vnoise(q * vec2(4.4, 5.6) + 9.0) * 0.2 + grit * 0.06, w = max(fwidth(glaze), 0.012); // a second coat that stops somewhere, its edge half lost
  n += 0.62 * smoothstep(0.52 - w, 0.52 + w, glaze) * smoothstep(0.75, 0.52, glaze) + 0.5 * smoothstep(0.75, 0.25, p.y) - 0.3; n *= k;
  float pool = max(n, 0.0), thin = max(-n, 0.0); t = vec3(pw(t.r, 1.0 + 0.2 * n), pw(t.g, 1.0 + 0.2 * n), pw(t.b, 1.0 + 0.2 * n)) * (1.0 - pool * vec3(0.3, 0.27, 0.13)); return t + thin * (vec3(0.02, 0.022, 0.05) + t * 0.1);
}
/** A hard edge, one pixel soft. */
float cut(float x, float e) { float w = max(fwidth(x), 1e-4) * 0.8; return smoothstep(e - w, e + w, x); }
/** Street lamps mirrored in the bodywork: hard-edged blobs that slide back over the car as it passes under them. */
float lampBlob(vec3 r) {
  if (r.y < 0.06) return 0.0;
  float gap = mix(uLamps.x, 14.0, uTunnel), t = (mix(uLamps.z, 5.2, uTunnel) - vRoad.z) / r.y, side = uHalf - uLamps.y - 1.4, s = vRoad.x - r.z * t, b = 0.0, lit = lampLit(s, gap, mix(uLampEnd, 1e9, step(0.5, uTunnel)));
  s = lampAlong(s, gap, mix(uLampEnd, 1e9, step(0.5, uTunnel)));
  for (int i = 0; i < 2; i++) { if (i == 1 && uLamps.w < 0.5 && uTunnel < 0.5) break;
    b = max(b, 1.0 - cut(length(vec2(s * 0.34, vRoad.y + r.x * t - (i == 0 ? -side : side))), 1.0)); }
  return b * step(t, 60.0) * uLampOn * lampOwn(vRoad.x) * lit;
}
void main() {
  float flip = gl_FrontFacing ? 1.0 : -1.0;
  vec3 n = normalize(vN) * flip, nl = normalize(vNL) * flip, vl = normalize(vVL); float knock = 0.0;
#ifdef LIMBS
  if (uBash.w > 0.0) { // folds drawn sharp even where the mesh is coarse
    vec3 p = vOwn - BASH * dent(vOwn) * 0.8; knock = dent(p); vec2 e = vec2(0.006, 0.0); vec3 g = vec3(dent(p + e.xyy), dent(p + e.yxy), dent(p + e.yyx)) - knock;
    if (knock > 0.001) { g /= e.x; vec3 m = (1.0 + dot(g, BASH)) * nl - g * dot(BASH, nl); nl = normalize(m + 1e-4 * nl); n = normalize(mat3(modelMatrix) * nl); }
  }
#endif
  vec3 r = reflect(-vl, nl);
  int part = int(vKind + 0.5); float siren = step(1.5, vState.x), brake = vState.x - 2.0 * siren, /* 2 more when the siren's on */ on = step(0.5, vState.y), high = step(1.5, vState.y);
  float pulse = step(fract(uTime * 1.45), 0.52), left = (vState.z < -0.5 || vState.z > 1.5 ? 1.0 : 0.0) * pulse, right = (vState.z > 0.5 ? 1.0 : 0.0) * pulse;
  vec3 lamp = lampLight(vRoad, vec3(0.0, 1.0, 0.0)), beamed = beam(vWorld, n, 0.0) * smoothstep(-0.15, 0.25, -dot(n, normalize(vWorld - uBeamAt))) * smoothstep(0.7, 2.2, dot(vWorld - uBeamAt, uBeamDir)); // headlamps behind a car don't light its nose, nor your own bumper
  float graze = 1.0 - max(0.0, dot(nl, vl)), blob = lampBlob(r) * uElectric;
  // Three flat tones: turned to the sky, upright, tucked under.
  float up = nl.y + 0.22 * dot(n, uKeyDir);
  vec3 low = uAmbUp * 0.55 + uAmbDown * 0.45, mid = uAmbUp * 1.15 + uAmbDown * 0.35 + lamp * 0.22, top = uAmbUp * 1.7 + uKey * 0.45 + lamp * 0.95;
  vec3 light = mix(low, mix(mid, top, cut(up, 0.4)), cut(up, -0.16)) + beamed * 0.9;
  float dark = (1.0 - smoothstep(0.03, 0.1, dot(uAmbUp, vec3(0.3, 0.5, 0.2)))) * uElectric; // the black hours: a car keeps its colour there, and a line of light round its shoulders
  light = mix(light, vec3(dot(light, vec3(0.3, 0.5, 0.2))), 0.42 + 0.2 * dark) * (1.0 + 0.45 * dark); // a cel keeps its own colour better than the scenery does: orange stays orange under blue trees
  // Knocked about: dry-brush scuffs along the flanks and corners, bare metal in the worst of them. vState.w 0 whole … 1 wrecked.
  vec3 tint = vTint; float hurt = vState.w;
#ifdef ART
  vec4 art = livery(part); float bare = 1.0 - art.a;
#else
  const float bare = 1.0;
#endif
  if (part == 0 || part == 3) tint = washed(tint, vOwn, (part == 0 ? 1.25 : 0.6) * bare);
#ifdef ART
  tint = mix(tint, art.rgb, art.a);
#endif
  if (hurt > 0.02 && part == 0) {
    vec2 q = vec2(vOwn.z + vOwn.x * 0.7, vOwn.y); float where = smoothstep(1.0, 0.45, vOwn.y) * (0.55 + 0.45 * smoothstep(0.9, 1.9, abs(vOwn.z)));
    float s = vnoise(q * vec2(2.1, 7.0)) * 0.62 + vnoise(q * vec2(5.0, 46.0)) * 0.38 + where * 0.22, e = 0.96 - 0.2 * smoothstep(0.12, 0.2, hurt) - 0.26 * hurt;
    tint = mix(tint, tint * 0.42 + vec3(0.05, 0.045, 0.05), cut(s, e) * 0.85); tint = mix(tint, vec3(0.42, 0.43, 0.46), cut(s, e + 0.13));
  }
  // White paint in the dark is white by its hue, not its brightness: clean and cool, its planes set apart, and warm again under a lamp.
  float most = max(tint.r, max(tint.g, tint.b)), white = part == 0 ? dark * (1.0 - smoothstep(0.1, 0.32, 1.0 - min(tint.r, min(tint.g, tint.b)) / max(most, 0.01))) * smoothstep(0.4, 0.7, most) * (1.0 - mix(0.4, 1.0, cut(up, 0.4)) * smoothstep(0.3, 1.0, dot(lamp + beamed, vec3(0.3, 0.5, 0.2)))) : 0.0; // under a lamp only its lit top turns warm; the shaded side stays cool
  light = mix(light, vec3(0.8, 1.0, 1.28) * dot(light, vec3(0.3, 0.5, 0.2)) * mix(0.8, mix(1.3, 1.5, cut(up, 0.4)), cut(up, -0.16)), white); tint = mix(tint, vec3(dot(tint, vec3(0.3, 0.5, 0.2))), 0.7 * white);
  vec3 c = tint * light, glow = vTint * vInfo.x * 2.2; float bleed = vInfo.x, shown = uElectric;
  // What a shiny side sees: a dark road, a hard horizon, the sky.
  vec3 sky = mix(uHorizon, uMid, smoothstep(0.05, 0.55, r.y)), ground = uAmbDown * 0.22; float hor = cut(r.y, 0.02);
  if (part == 0) {
    vec3 shine = mix(ground, sky, hor) * (0.05 + 0.3 * cut(graze, 0.62)) * (1.0 - 0.6 * white) + uLamp * blob * (0.4 + 0.5 * vTint);
#ifdef ART
    shine *= 1.0 - 0.94 * art.a; // painted, not polished: a bonnet full of sky and street lamps would bleach what's on it
    float most = max(art.r, max(art.g, art.b)), lit = uArtMore.y * art.a * smoothstep(uArtMore.z - 0.03, uArtMore.z, most + 0.001); glow = art.rgb * lit; bleed = 0.25 * lit * smoothstep(0.1, 0.5, most); // z: only what's at least this bright shines
#endif
    c += shine;
  } else if (part == 1) {
    float slash = cut(fract((nl.x * 0.6 + vRoad.y * 0.55 + vRoad.z * 0.9) * 0.9 + 0.2), 0.62);
    c = mix(uAmbUp * vec3(0.16, 0.18, 0.22), sky * 0.55 + uAmbUp * 0.1, hor * (0.35 + 0.4 * cut(graze, 0.55))) * (1.0 + 0.3 * slash);
    c += vTint * 0.12 * light + uLamp * blob * 0.75 + beamed * 0.12;
  } else if (part == 2) {
    c = vTint * mix(ground * 0.8 + low * 0.2, sky * 1.1 + top * 0.35, hor) + uLamp * blob;
  } else if (part == 3) {
    c = vTint * light * 0.9 + uAmbUp * vec3(0.045, 0.05, 0.075) + uLamp * 0.05 * cut(graze, 0.7) * step(0.0, nl.y);
  } else if (part == 8) {
    c = vTint * mix(low, mid + lamp * 0.35, cut(nl.y + nl.x * nl.x * 0.35, 0.18));
  } else if (part == 17) { c = uAmbUp * vec3(0.03, 0.035, 0.06);
  } else if (part == 9 || part > 12) {
    c = vTint * (mid + lamp * 0.4 + beamed * 0.6 + 0.04);
  } else if (part == 12) { c = vTint * 0.4; glow = vTint * (0.5 + vInfo.x * 1.8) * on; bleed = 0.7 * on; }
  else if (part >= 4) {
    float lit = part == 4 ? max(0.42 * on, brake * 1.9) : part == 5 ? on * (2.2 + high * 1.8) : part == 6 ? left * 1.7 : part == 7 ? right * 1.7 : part == 10 ? brake * 1.9 : 0.12 * on;
#ifdef MANY
    // A patrol car. In each half of its roof bar a lamp goes round: you see the beam cross the red glass, and the whole of it flare as it comes past you. The lamps below take turns, and so do its headlamps.
    if (part == 10 || (part == 5 && siren > 0.5)) { float way = sin(uBeacon.y), turn = mix(0.5 + 0.5 * clamp(way * (vOwn.x > 0.0 ? 4.0 : -4.0), -1.0, 1.0), 0.55, uBeacon.z);
      if (part == 5) lit *= mix(0.3, 1.5, turn); else if (siren < 0.5) lit = vOwn.y > 1.2 ? 0.16 * on : 0.0; else if (vOwn.y < 1.3) lit = 0.25 + 2.3 * turn;
      else { vec2 ray = vec2(way, vOwn.x > 0.0 ? -cos(uBeacon.y) : cos(uBeacon.y)), q = vOwn.xz - vec2(vOwn.x > 0.0 ? 0.39 : -0.39, 0.31), eye = vl.xz / max(length(vl.xz), 0.01);
        lit = mix(0.55 + 1.5 * cut(dot(q / max(length(q), 0.02), ray), 0.72) + 3.0 * pw(dot(ray, eye), 4.0), 1.5, uBeacon.z); } }
#endif
    // The left tail lamp starts to stutter, then goes; last of all, the right headlamp.
    if (hurt > 0.599 && vOwn.x < 0.0 && (part == 4 || part == 10)) lit *= hurt > 0.799 ? 0.0 : step(0.35, fract(sin(floor(uTime * 11.0) * 12.9898) * 43758.5453));
    if (hurt > 0.68 && vOwn.x > 0.0 && part == 5) lit *= 0.0;
    vec3 hue = part == 5 ? mix(vec3(1.0, 0.86, 0.6), vTint, 0.3) : part == 6 || part == 7 ? vec3(1.0, 0.42, 0.05) : part == 11 ? vTint : vec3(1.0, 0.07, 0.04);
    c = vTint * light * (part == 5 ? 0.8 : 0.5) * (hurt > 0.5 && lit <= 0.0 ? 0.4 : 1.0) + sky * 0.1 * hor;
    // A lit lens has a hot middle and a deep rim.
#ifdef MANY
    if (part == 10) { hue = mix(vec3(1.0, 0.015, 0.05), vec3(1.0, 0.3, 0.2), 0.6 * smoothstep(2.2, 3.6, lit)); c *= 0.6; shown = 0.45 + 0.55 * uElectric; } // red all the way, and a hot white heart as it looks at you. It isn't put out by the dawn
#endif
    glow = hue * lit * (0.75 + 0.6 * cut(max(0.0, dot(nl, vl)), 0.6)); bleed = min(1.0, lit * 0.6);
  }
  c += sweeps(vWorld, n, 0.0) * (0.03 + tint) * 2.6;
  // In the dark a cool line runs round the shoulders too. Only where the body curves: a lorry's flat side seen edge-on has no shoulder.
  if (part < 4) c += uKey * 0.7 * dark * cut(graze, 0.7) * smoothstep(0.08, 0.5, length(fwidth(nl)) / max(length(fwidth(vOwn)), 1e-5)) * step(-0.05, nl.y) * (part == 3 ? 0.3 : 1.0);
  // Warm rim where the lamplight comes over the shoulder.
  if (part < 4) c += (lamp * 0.5 + uLamp * 0.06 * uElectric + uKey * 0.14) * cut(graze, 0.8) * step(-0.05, nl.y) * (part == 3 ? 0.3 : 1.0);
#ifndef WHEEL
  if (part < 4 && vOwn.y < 0.36 && dot(vNL, vl) < 0.0) c *= 0.22; // the far bumper seen from underneath the car: no light gets in there
#endif
  emit(hazed(c, vDist) + glow * shown * exp(-vDist * uHazeDensity * 0.6), bleed * shown, (viewMatrix * vec4(n, 0.0)).xyz, vSame > 0.0 ? fract(vSame) : part == 16 ? 0.83 : part == 17 ? 0.31 : part > 12 ? 0.47 : fract(vKind * 0.137 + 0.05 + vInfo.y * 0.71 + dot(vTint, vec3(0.31, 0.57, 0.73))), 1.0);
}`,
  })) as CelMaterial;
}

/**
 * The dark a car sits in. Use on a flat quad lying on the road (PlaneGeometry(1, 1) turned face up; scale x = car width + 0.7, z = car length + 0.7, y about 0.03).
 * uv 0–1 across it. It multiplies what's under it, so it also puts out the reflection there. Works on an InstancedMesh.
 * Drawn after the ground and before anything standing on it (order() below): it is tested nearer than it lies, and drawn last it blacked out the bottom 8 cm of every tyre, flat as a cut.
 * Darkest where the tyres stand: uFeet = (half track, front axle z, rear axle z, half tyre width) from the middle of the quad; without it they're guessed from the size.
 */
export function shadowMaterial(): THREE.ShaderMaterial {
  return keep(new THREE.ShaderMaterial({
    name: SHADE,
    glslVersion: THREE.GLSL3, uniforms: { ...shared, uFeet: { value: new THREE.Vector4(-1, 0, 0, 0) } }, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.SrcAlphaFactor,
    vertexShader: /* glsl */ `
out vec2 vQ; out vec2 vP;
void main() {
#ifdef USE_INSTANCING
  mat4 M = modelMatrix * instanceMatrix;
#else
  mat4 M = modelMatrix;
#endif
  vP = vec2(length(M[0].xyz), max(length(M[1].xyz), length(M[2].xyz))) * 0.5; vec2 grow = vP.x > 1.0 ? 1.0 + 0.4 / vP : vec2(1.0); // room for the soft edge
  vQ = (uv * 2.0 - 1.0) * grow; vec4 v = viewMatrix * M * vec4(position * vec3(grow.x, 1.0, grow.y), 1.0), near = projectionMatrix * vec4(v.xyz * (1.0 - 0.14 / length(v.xyz)), 1.0);
  gl_Position = projectionMatrix * v; gl_Position.z = near.z / near.w * gl_Position.w; } // tested a hand nearer than it lies, so a cambered road doesn't cut it
`,
    fragmentShader: /* glsl */ `
precision highp float; in vec2 vQ, vP; uniform vec4 uFeet; uniform vec3 uAmbUp;
layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oGuide;
${NOISE}
void main() {
  // Whole from tyre to tyre, blackest at the rubber, then thinning all the way out with no edge of its own: a rim behind the car would read as a gap under it.
  vec2 p = vQ * vP, body = vP - (vP.x > 1.0 ? 0.35 : 0.3); float rough = (vnoise(p * 2.4) - 0.5) * 0.24 + (vnoise(p * 9.0) - 0.5) * 0.06, k;
  if (vP.x > 1.0) {
    vec4 feet = uFeet.x > 0.0 ? uFeet : vec4(body.x - 0.14, -body.y * 0.6, body.y * 0.6, 0.12); float z = -p.y, nose = min(feet.y - 0.1, 0.8 - body.y), tail = max(feet.z + 0.28, body.y - 0.28);
    vec2 past = max(vec2((abs(p.x) - feet.x - feet.w - 0.02) / 0.54, max((nose - z) / (body.y + 0.68 + nose), (z - tail) / (body.y + 0.72 - tail))), 0.0);
    float out_ = clamp(1.0 - length(past) * (1.0 + rough), 0.0, 1.0); k = 0.95 * mix(out_, out_ * out_ * (3.0 - 2.0 * out_), 0.7);
    vec2 t = max(abs(vec2(abs(p.x) - feet.x, min(abs(z - feet.y), abs(z - feet.z)))) - vec2(feet.w, 0.1), 0.0);
    k = 1.0 - (1.0 - k) * (1.0 - 0.95 * exp(-dot(t, t) * 16.0 * (1.0 + rough)));
  } else { vec2 q = abs(p) - (body - 0.35); float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.35 + rough * 0.6; k = 0.94 * (1.0 - smoothstep(-0.16, 0.3, d)); }
  // Next to nothing shows through, and ink the colour of tarmac in the dark makes up for it. Only darkening what's there left white road lettering shining in it like holes.
  float through = 1.0 - min(1.0, k * 1.035);
  oColor = vec4(uAmbUp * vec3(0.3, 0.3, 0.4) * max(1.0 - k * vec3(0.945, 0.945, 0.83) - through, 0.0), through); oGuide = vec4(0.0, 0.0, 0.0, 1.0);
}`,
  }));
}

/** How lit the i-th street lamp of a road is: 1, until its turn to go out at dawn. */
export const lampLit = (i: number): number => 1 - smooth(0, 0.03, shared.uLampsOut.value - 0.03 - 0.94 * lampTurn(i));
export const lampTurn = (i: number): number => (i * 0.618034) % 1;
/** Soft round lights (lamps, tail lights, signs seen from afar): attributes aColor (rgb), aSize (metres, streak). */
export function glowMaterial(): THREE.ShaderMaterial {
  return keep(new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms: shared, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: /* glsl */ `
in vec3 aAt, aColor; in vec2 aSize; out vec2 vQ; out vec3 vC; out float vCore, vDisc; out vec2 vFoot; uniform vec3 uLamp, uRoadAt, uRoadUp; uniform float uFog, uRush, uHazeDensity, uElectric, uBeam, uBorn, uLampsOut; uniform vec3 uBeamAt, uBeamDir;
void main() { vec4 v = viewMatrix * modelMatrix * vec4(aAt, 1.0); float d = length(v.xyz); vQ = position.xy; vC = aColor * uElectric * uBorn * exp(-d * uHazeDensity * 0.7); vFoot = vec2(1.0, 0.0);
  // 2 to 3: a street lamp, and its turn to go out at dawn.
  if (aSize.y >= 2.0 && aSize.y < 3.0) vC *= (1.0 - smoothstep(0.0, 0.03, uLampsOut - 0.03 - 0.94 * (aSize.y - 2.0))) * uLamp / vec3(1.0, 0.6, 0.28); // the colour of its pool
  // 3 to 4: only the bloom, with no bright bulb in the middle: light coming off a window or a whole tree.
  vCore = 1.0 - step(3.0, aSize.y) * step(aSize.y, 4.5);
  vDisc = aSize.y < 0.0 || aSize.y > 9.5 ? 0.0 : uFog * smoothstep(0.3, 1.6, aSize.x) * smoothstep(4.0, 2.4, aSize.x); // a lamp swells in fog; what comes off a whole shop front is wide enough already
  // Close to you, or climbing out of the top of the picture, the disc draws back in to the lamp: overhead it would be a tan sheet over the sky and the trees.
  { vec4 at = projectionMatrix * v; float top = at.y / max(at.w, 0.1); vDisc *= smoothstep(9.0, 30.0, d) * (1.0 - smoothstep(0.5 - 0.3 * uRush, 1.05 - 0.25 * uRush, top));
    if (aSize.y >= 2.0 && aSize.y < 3.0) vC *= 1.0 - min(1.0, 0.8 * uRush) * smoothstep(0.3, 0.95, top); } // at speed one lamp after another leaves that way: let each go quietly, or the top of the picture beats

  // A negative streak is a reflector: it only shows when your headlights find it.
  if (aSize.y < 0.0) { vec3 to = (modelMatrix * vec4(aAt, 1.0)).xyz - uBeamAt; float r = length(to); vC *= smoothstep(0.8, 0.97, dot(to / r, uBeamDir)) * uBeam * 1.3 * exp(-r * 0.009) * smoothstep(3.0, 12.0, r); }
  // Past 10: the same light seen in water lying (streak - 10) metres under it, drawn out towards you. Hidden by whatever stands before that patch of water.
  if (aSize.y > 9.5) {
    vec3 p = (modelMatrix * vec4(aAt, 1.0)).xyz; float H = aSize.y - 10.0, sea = p.y - H, above = max(0.5, cameraPosition.y - sea); vec3 m = vec3(p.x, sea - H, p.z);
    vec4 q = viewMatrix * vec4(m, 1.0), hit = projectionMatrix * viewMatrix * vec4(mix(cameraPosition, m, above / (above + H)), 1.0);
    q.xy += position.xy * vec2(aSize.x * 0.55 + d * 0.003, min(H * 0.96, aSize.x * 3.0 + H * 0.5 + d * 0.012)); gl_Position = projectionMatrix * q; gl_Position.z = (hit.z / hit.w - 1e-5) * gl_Position.w; vC *= 0.7; return;
  }
  float R = aSize.x * (1.0 + 1.5 * vDisc) + d * (0.0035 + 0.0055 * vDisc);
  // The light is a card standing in the scene. Near you, let it run out before it reaches the road, or the tarmac would cut it off along a straight line.
  float high = dot((modelMatrix * vec4(aAt, 1.0)).xyz - uRoadAt, uRoadUp), rise = dot(vec2(dot(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), uRoadUp), dot(vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), uRoadUp)), position.xy) * R;
  if (aSize.y >= 0.0) vFoot = vec2((high + rise) / max(0.2, min(R * 0.55, high * 0.9)), smoothstep(0.3, 1.2, high) * smoothstep(75.0, 40.0, d));
  v.xy += position.xy * R; vC *= exp(-d * uHazeDensity * 1.5 * vDisc); gl_Position = projectionMatrix * v; }`,
    fragmentShader: /* glsl */ `
precision highp float; in vec2 vQ; in vec3 vC; in float vCore, vDisc; in vec2 vFoot;
layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oGuide;
uniform float uMirror;
void main() { float r = length(vQ); if (r > 1.0) discard; float g = pow(1.0 - r, 2.6) * 0.55 + smoothstep(0.24, 0.12, r) * vCore;
  g = mix(g, 0.13 * smoothstep(1.0, 0.5, r) + 0.2 * exp(-r * r * 6.0) + smoothstep(0.15, 0.05, r) * vCore, vDisc); // in fog a lamp is one soft disc of lit paper
  g *= mix(1.0, smoothstep(0.0, 1.0, vFoot.x), vFoot.y); vec3 c = vC * g; if (uMirror > 1.5) c = min(c, 2.2); oColor = vec4(c, g * 0.6); oGuide = vec4(0.0); }`,
  }));
}

export function disposeMaterials(): void { for (const m of all) m.dispose(); all.length = 0; shared.tCity.value?.dispose(); shared.tCity.value = null; shared.tLeaves.value?.dispose(); shared.tLeaves.value = null; }
