import * as THREE from 'three';
import { LOW, RISE } from './sky';

/** Surface kinds, carried per vertex in the colour's alpha. Keep in step with `surface()` below. */
export const M = {
  PLAIN: 0, RENDER: 1, BRICK: 2, BOARD: 3, STONE: 4, IRON: 5, TILE: 6, SLATE: 7, GLASS: 8, LACE: 9,
  PALING: 10, STRIPE: 11, SHOP: 12, FROND: 13, PICKET: 14, MARK: 15, WATER: 16, HULL: 17, BARS: 18, LATTICE: 19, WIRE: 20,
} as const;

/** How many lines the painted area can be made of. */
export const LINES = 56;

/** Uniforms every material shares; change one and the whole picture follows. */
export const shared = {
  uTime: { value: 0 },
  uSun: { value: new THREE.Vector3(0.5, 0.74, -0.52).normalize() },
  uLight: { value: new THREE.Vector3(1.05, 1.01, 0.93) },
  uShade: { value: new THREE.Vector3(0.6, 0.6, 0.78) },
  uHaze: { value: new THREE.Vector3(0.9, 0.93, 0.95) },
  uGlow: { value: 0 },
  /** Where the painting runs out into bare paper: lines between two points, and how far either side of them it is painted. */
  uPath: { value: Array.from({ length: LINES }, () => new THREE.Vector4()) },
  uWide: { value: new Array<number>(LINES).fill(0) },
  uLines: { value: 0 },
  /** How wide a pixel is, in metres, a metre from the eye. */
  uPixel: { value: 0.001 },
  tShadow: { value: null as THREE.Texture | null },
  uShadowMat: { value: new THREE.Matrix4() },
  uShadowPx: { value: 1 / 2048 },
  /** Where the walker is; leaves part in front of them. w is 1 while they're in view. */
  uWho: { value: new THREE.Vector4(0, 0, 0, 1) },
  uDog: { value: new THREE.Vector3(0, -99, 0) },
  /** How far the walker and dog are scaled up, so you can find them from the air. */
  uBig: { value: 1 },
  /** How much air dims the distance: 1 on the ground, thin from above. */
  uAir: { value: 1 },
  /** Splash where you asked to walk to: x, z, age 0..1. */
  uGoal: { value: new THREE.Vector3(0, 0, 1) },
};

export const PAPER = 'vec3(0.968, 0.952, 0.915)';

export const NOISE = /* glsl */ `
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p), w = fract(p); w = w * w * (3.0 - 2.0 * w);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), w.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), w.x), w.y);
}
float fbm(vec2 p) { return vnoise(p) * 0.52 + vnoise(p * 2.03 + 17.0) * 0.3 + vnoise(p * 4.1 - 9.0) * 0.18; }
`;

/** Shared by everything standing in the scene: washes of light, cool shadow, and the paper edge. */
export const WASH = /* glsl */ `
uniform vec3 uSun, uLight, uShade, uHaze;
uniform float uGlow, uTime, uAir;
uniform sampler2D tShadow;
uniform mat4 uShadowMat;
uniform float uShadowPx;
float shadowAt(vec3 wp, vec3 n) {
  // A brush doesn't follow a ruler: the shadow's edge wanders a few centimetres.
  vec3 o = vec3(vnoise(wp.xz * 1.7 + wp.y), vnoise(wp.zx * 1.7 + 40.0 - wp.y), vnoise(wp.xy * 1.7 + 80.0)) - 0.5;
  o -= n * dot(o, n);
  vec4 s = uShadowMat * vec4(wp + n * 0.1 + o * 0.34, 1.0);
  vec3 c = s.xyz * 0.5 + 0.5;
  if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0) return 1.0;
  float z = c.z - 0.0003, lit = 0.0;
  lit += step(z, texture(tShadow, c.xy + vec2(-0.7, -0.3) * uShadowPx).r);
  lit += step(z, texture(tShadow, c.xy + vec2(0.7, 0.3) * uShadowPx).r);
  lit += step(z, texture(tShadow, c.xy + vec2(-0.3, 0.7) * uShadowPx).r);
  lit += step(z, texture(tShadow, c.xy + vec2(0.3, -0.7) * uShadowPx).r);
  return lit * 0.25;
}
/** Two washes, light and shade, with pigment that drifts in strength and hue. */
vec3 paint(vec3 base, vec3 n, vec3 wp, float sh) {
  vec2 q = abs(n.y) > 0.6 ? wp.xz : vec2(wp.x + wp.z, wp.y);
  float big = fbm(q * 0.23 + 3.0), fine = vnoise(q * 1.9);
  float ndl = dot(n, uSun);
  float lit = smoothstep(-0.02, 0.34, ndl + (fine - 0.5) * 0.16) * sh;
  float sky = 0.5 + 0.5 * n.y;
  vec3 shade = uShade * mix(vec3(1.06, 0.97, 0.93), vec3(0.95, 1.0, 1.07), sky);
  shade = mix(shade, shade * vec3(1.13, 1.0, 0.86), smoothstep(0.55, 0.85, fbm(q * 0.5 - 7.0)) * 0.8);
  vec3 c = base * mix(shade, uLight, lit);
  // Drifts: thin pigment lets the paper through, thick pigment runs a little cooler.
  c = mix(c, vec3(1.0, 0.985, 0.95), smoothstep(0.5, 0.86, big) * 0.2 * (0.35 + 0.65 * lit));
  c *= mix(vec3(1.0), vec3(0.88, 0.91, 0.97), smoothstep(0.52, 0.2, big) * 0.62);
  return c;
}
/** From the air the picture runs out into bare paper. On foot it melts into the ridge on the horizon, so that nothing looks torn. */
float onFoot() { return smoothstep(0.35, 0.9, uAir); }
vec3 blank() { return mix(${PAPER}, uHaze * vec3(0.85, 0.89, 0.875), onFoot()); }
/** 0 inside the picture, 1 past its edge. */
in float vEdge;
float bare(vec3 wp) {
  float d = vEdge;
  if (d < -34.0) return 0.0;
  float drift = (fbm(wp.xz * 0.09 + wp.y * 0.06) - 0.5) * 30.0 + (vnoise(wp.xz * 0.7 + wp.y) - 0.5) * 4.0;
  return mix(smoothstep(-14.0, 4.0, d + drift), smoothstep(-20.0, 14.0, d + drift * 0.25) * 0.98, onFoot());
}
vec3 finish(vec3 c, vec3 wp, float dist, float edge) {
  c = mix(c, uHaze, 1.0 - exp(-dist * 0.0036 * uAir));
  // Pigment pools in a tide-line just before the paper takes over.
  c *= 1.0 - 0.16 * smoothstep(0.0, 0.3, edge) * (1.0 - smoothstep(0.3, 0.62, edge)) * (1.0 - onFoot());
  return mix(c, blank(), smoothstep(mix(0.3, 0.05, onFoot()), 0.9, edge));
}
`;

/** How far a spot is past the edge of the painting. Things are small enough to work it out at their corners. */
const EDGE = /* glsl */ `
uniform vec4 uPath[${LINES}]; uniform float uWide[${LINES}]; uniform int uLines;
out float vEdge;
float past(vec2 p) {
  float d = 1e4;
  for (int i = 0; i < uLines; i++) {
    vec2 a = p - uPath[i].xy, b = uPath[i].zw - uPath[i].xy;
    d = min(d, length(a - b * clamp(dot(a, b) / max(dot(b, b), 0.001), 0.0, 1.0)) - uWide[i]);
  }
  return d;
}
`;

const OUT = /* glsl */ `
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oGuide;
/** Guide layer for the pencil: normal in rgb, colour identity in a. */
void emit(vec3 c, vec3 n, float id, float lines) { oColor = vec4(c, lines); oGuide = vec4(n * 0.5 + 0.5, id); }
`;

const WORLD_VERT = /* glsl */ `${EDGE}
in vec4 aTint;
out vec3 vWorld, vNormal2, vTint;
out vec2 vUv2;
flat out float vKind;
out float vDist;
uniform float uLocal, uPixel;
void main() {
  vec3 at = position;
  float thin = 1.0;
  // A wire is never drawn finer than the picture can show, or it breaks up into dashes; it pales instead.
  if (floor(aTint.a * 255.0 + 0.5) == 20.0) { float r = max(0.016, 0.62 * uPixel * distance(position, cameraPosition)); at += normal * (r - 0.016); thin = 0.016 / r; }
  vec4 w = modelMatrix * vec4(at, 1.0);
  vWorld = mix(w.xyz, position + vec3(uLocal), step(0.5, uLocal));
  vNormal2 = normalize(mat3(modelMatrix) * normal);
  vTint = aTint.rgb; vKind = floor(aTint.a * 255.0 + 0.5); vUv2 = vKind == 20.0 ? vec2(thin) : uv;
  vEdge = uLocal > 0.5 ? -99.0 : past(w.xz);
  vec4 v = viewMatrix * w; vDist = length(v.xyz);
  gl_Position = projectionMatrix * v;
}`;

const CUTOUTS = /* glsl */ `
/** Holes in lace, pickets, railings, lattice and fronds. */
bool cut(float kind, vec2 p) {
  if (kind == 9.0) { // iron lace: scrolls between a top and bottom rail
    vec2 c = fract(p * vec2(3.1, 3.1)) - 0.5;
    float ring = abs(length(c) - 0.33), stem = min(abs(c.x), abs(c.x + c.y * 0.6));
    return ring > 0.085 && stem > 0.055;
  }
  if (kind == 14.0) { // pickets, with pointed tops; uv.y runs 0 to 1
    float x = abs(fract(p.x * 6.5) - 0.5);
    bool rail = abs(p.y - 0.28) < 0.045 || abs(p.y - 0.72) < 0.045;
    return (x > 0.33 && !rail) || p.y > 1.0 - x * 0.34;
  }
  if (kind == 18.0) return abs(fract(p.x * 7.0) - 0.5) > 0.15 && p.y > 0.09 && p.y < 0.93; // upright iron bars between two rails
  if (kind == 19.0) { vec2 c = abs(fract(p * 6.0) - 0.5); return max(c.x, c.y) < 0.31; } // garden lattice
  if (kind == 13.0) { // palm frond: uv.x across -1..1, uv.y along 0..1
    float w = (1.0 - p.y * p.y) * 0.95 + 0.05;
    return abs(p.x) > w || (abs(p.x) > 0.1 && fract(p.y * 17.0 - abs(p.x) * 2.4) > 0.66);
  }
  return false;
}
`;

/** How far a point is from blocking the view of the walker: 0 in the way, 1 clear. */
const PART = /* glsl */ `
uniform float uBig;
float clearOf(vec3 p) {
  vec3 ab = uWho.xyz - cameraPosition; float t = dot(p - cameraPosition, ab) / max(dot(ab, ab), 0.01);
  float side = distance(p, cameraPosition + ab * clamp(t, 0.0, 1.0));
  return min(smoothstep(1.2, 3.2, distance(p, cameraPosition)), t > 1.05 ? 1.0 : max(smoothstep(0.5, 1.7, side / uBig), 1.0 - uWho.w));
}`;

const WORLD_FRAG = /* glsl */ `
precision highp float;
in vec3 vWorld, vNormal2, vTint;
in vec2 vUv2;
flat in float vKind;
in float vDist;
uniform float uLocal;
uniform vec4 uWho;
${NOISE}${WASH}${OUT}${CUTOUTS}${PART}
/** People take the light of the spot they stand in, not of each pixel. */
float bodyLight() {
  float s = 0.0;
  for (int i = 0; i < 5; i++) s += shadowAt(uWho.xyz + vec3(float(i - 2) * 0.22, 0.1, float((i * 3) % 5 - 2) * 0.22), vec3(0.0, 1.0, 0.0));
  return mix(0.25, 1.0, s / 5.0);
}
float stroke(float x, float w) { float f = fwidth(x), d = abs(fract(x) - 0.5); return smoothstep(0.5 - w - f, 0.5 - w * 0.4, d) * (1.0 - smoothstep(0.3, 0.75, f)); }
vec3 surface(vec3 c, vec3 wp, inout vec3 n, out float glow) {
  vec2 p = vUv2; float k = vKind; glow = 0.0;
  // Painters suggest a texture in patches rather than draw every brick.
  float patchy = smoothstep(0.4, 0.62, fbm(p * 0.55 + floor(wp.xz * 0.05) * 3.0));
  if (k == 2.0) {
    vec2 b = p / vec2(0.46, 0.155); b.x += 0.5 * mod(floor(b.y), 2.0);
    float far = 1.0 - smoothstep(0.25, 0.7, fwidth(b.y));
    c *= 1.0 + (hash(floor(b)) - 0.5) * 0.32 * far * (0.35 + 0.65 * patchy);
    c = mix(c, c * 0.45 + 0.5, max(stroke(b.x, 0.05), stroke(b.y, 0.09)) * 0.42 * patchy);
  } else if (k == 3.0) {
    c *= 1.0 - stroke(p.y / 0.21, 0.1) * 0.3 * (0.35 + 0.65 * patchy);
  } else if (k == 4.0) {
    vec2 b = p / vec2(0.86, 0.4); float row = floor(b.y); b.x += hash(vec2(row, 3.0)) * 0.9;
    float t = hash(floor(b) + 7.0);
    c = mix(c, t < 0.33 ? vec3(0.86, 0.66, 0.46) : t < 0.66 ? vec3(0.9, 0.84, 0.72) : vec3(0.82, 0.76, 0.66), 0.42);
    c *= 1.0 - 0.13 * smoothstep(0.35, 0.65, vnoise(vec2(p.x * 1.4, p.y * 8.0 + sin(p.x * 2.0 + t * 9.0) * 1.2))) * step(0.3, t);
    c *= 1.0 - max(stroke(b.x, 0.025), stroke(b.y, 0.05)) * 0.36;
  } else if (k == 5.0) {
    float s = p.x / 0.3, far = 1.0 - smoothstep(0.3, 0.8, fwidth(s));
    c *= 1.0 + (abs(fract(s) - 0.5) - 0.25) * 0.42 * far * (0.45 + 0.55 * patchy);
    c = mix(c, c * vec3(0.86, 0.62, 0.47), smoothstep(0.68, 0.86, fbm(vec2(p.x * 0.8, p.y * 0.3) + wp.xz * 0.03)) * 0.42);
  } else if (k == 6.0) {
    vec2 b = p / vec2(0.32, 0.36); float far = 1.0 - smoothstep(0.25, 0.7, fwidth(b.y));
    c *= 1.0 + (hash(floor(b)) - 0.5) * 0.34 * far;
    c *= 1.0 - (stroke(b.y, 0.14) * 0.34 + stroke(b.x, 0.08) * 0.16) * (0.4 + 0.6 * patchy);
  } else if (k == 7.0) {
    vec2 b = p / vec2(0.36, 0.3); b.x += 0.5 * mod(floor(b.y), 2.0); float far = 1.0 - smoothstep(0.25, 0.7, fwidth(b.y));
    c *= 1.0 + (hash(floor(b)) - 0.5) * 0.24 * far;
    c *= 1.0 - (stroke(b.y, 0.07) + stroke(b.x, 0.04)) * 0.24 * patchy;
  } else if (k == 8.0 || k == 12.0) {
    // Glass: a graded wash from dark at the sill to sky at the head, with one dry-brush reflection.
    vec2 q = vec2(fract(p.x), p.y); float g = clamp(p.y, 0.0, 1.0);
    vec3 deep = mix(vec3(0.27, 0.33, 0.42), vec3(0.42, 0.38, 0.36), step(12.0, k) * 0.7);
    float room = hash(vec2(floor(p.x), 7.0));
    c = mix(deep, vec3(0.66, 0.77, 0.85), smoothstep(0.1, 1.1, g + (vnoise(q * 3.0 + room * 20.0) - 0.5) * 0.5));
    c = mix(c, vec3(0.93, 0.95, 0.95), smoothstep(0.58, 0.72, vnoise(vec2((q.x + q.y * 0.7) * 3.1 + room * 9.0, room * 30.0))) * 0.4);
    // Room 0 is a car, which keeps its lights off.
    float on = step(0.36, room) * step(0.5, floor(p.x)) * uGlow; glow = on;
    c = mix(c, mix(vec3(1.0, 0.74, 0.37), vec3(1.0, 0.89, 0.6), g), on * 0.92);
  } else if (k == 10.0) {
    float s = p.x / 0.17; c *= 1.0 + (hash(vec2(floor(s), 2.0)) - 0.5) * 0.3;
    c *= 1.0 - stroke(s, 0.12) * 0.4;
  } else if (k == 11.0) {
    float s = p.x / 0.62; c = mix(c, vec3(0.97, 0.955, 0.915), smoothstep(0.46, 0.5, fract(s)) * (1.0 - smoothstep(0.96, 1.0, fract(s))));
  } else if (k == 13.0) {
    c *= 0.8 + 0.4 * p.y + 0.14 * sign(p.x);
  } else if (k == 15.0) {
    c = mix(c, vec3(0.6, 0.6, 0.62), smoothstep(0.5, 0.75, vnoise(wp.xz * 5.0)) * 0.5);
  } else if (k == 16.0) {
    c = mix(c, vec3(0.95, 0.99, 1.0), smoothstep(0.62, 0.7, vnoise(wp.xz * vec2(1.6, 3.4) + uTime * 0.15)) * 0.65);
  }
  return c;
}
void main() {
  if (cut(vKind, vUv2)) discard;
  if (vKind == 17.0 && hash(gl_FragCoord.xy) > smoothstep(0.6, 0.98, clearOf(vWorld))) discard;
  // Wires clear away close by, and wherever you look down through them at the street.
  if (vKind == 20.0 && hash(gl_FragCoord.xy) > smoothstep(3.0, 7.0, vDist) * (1.0 - smoothstep(-0.5, 1.0, cameraPosition.y - vWorld.y) * (1.0 - smoothstep(18.0, 34.0, vDist)))) discard;
  vec3 n = normalize(vNormal2); if (!gl_FrontFacing) n = -n;
  float edge = uLocal > 0.5 ? 0.0 : bare(vWorld);
  if (edge > 0.985) discard;
  float glow;
  // A painted line loses its outline, then sinks into the road, as it gets too fine to draw.
  float fine = vKind == 15.0 ? fwidth(vUv2.y) : 0.0;
  vec3 base = surface(vKind == 20.0 ? mix(uHaze, vTint, 0.45 + 0.55 * vUv2.x) : vTint, vWorld, n, glow);
  base = mix(base, vec3(0.72, 0.715, 0.73), 0.8 * smoothstep(0.4, 1.2, fine));
  float sh = uLocal > 1.5 ? 1.0 : uLocal > 0.5 ? bodyLight() : shadowAt(vWorld, n);
  vec3 c = mix(paint(base, n, vWorld, sh), base * 1.04, glow);
  float id = fine > 0.3 ? 0.31 : fract(dot(vTint, vec3(3.17, 5.71, 7.93)) + vKind * 0.137) * 0.95;
  float lines = (1.0 - smoothstep(0.1, 0.6, edge)) * (vKind == 17.0 || vKind == 20.0 ? 0.0 : vKind == 9.0 || vKind == 14.0 || vKind == 13.0 || vKind >= 18.0 ? 0.25 : 1.0);
  emit(finish(c, vWorld, vDist, edge), n, id, lines);
}`;

const DEPTH_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv2; flat in float vKind; in vec3 vWorld;
${CUTOUTS}
layout(location = 0) out vec4 o;
void main() { if (vKind == 20.0 || cut(vKind, vUv2)) discard; o = vec4(1.0); }`;

export function worldMaterial(local = 0) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: WORLD_VERT, fragmentShader: WORLD_FRAG, side: THREE.DoubleSide,
    uniforms: { ...shared, uLocal: { value: local } },
  });
}
export function worldDepthMaterial() {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: WORLD_VERT, fragmentShader: DEPTH_FRAG, side: THREE.DoubleSide, uniforms: { uPath: shared.uPath, uWide: shared.uWide, uLines: { value: 0 }, uLocal: { value: 0 }, uPixel: { value: 0 } },
  });
}

// ── Ground ──────────────────────────────────────────────────────────────────
export function groundMaterial(mask: THREE.Texture, [x, z, w, d]: [number, number, number, number]) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: { ...shared, tMask: { value: mask }, uSpan: { value: new THREE.Vector2(w, d) }, uMid: { value: new THREE.Vector2(x, z) } },
    vertexShader: /* glsl */ `${EDGE}
out vec3 vWorld, vNormal2; out float vDist;
void main() { vWorld = position; vNormal2 = normal; vEdge = past(position.xz); vec4 v = viewMatrix * vec4(position, 1.0); vDist = length(v.xyz); gl_Position = projectionMatrix * v; }`,
    fragmentShader: /* glsl */ `
precision highp float;
in vec3 vWorld, vNormal2; in float vDist;
uniform sampler2D tMask; uniform vec2 uSpan, uMid; uniform vec4 uWho; uniform vec3 uDog, uGoal; uniform float uBig;
${NOISE}${WASH}${OUT}
/** A soft puddle of shade stretching away from the sun. */
float puddle(vec3 at, float r) {
  vec2 d = vWorld.xz - at.xz, away = -normalize(uSun.xz + 1e-4); d -= away * r * 0.7;
  float l = dot(d, away), s = dot(d, vec2(-away.y, away.x)), q = length(vec2(l / 1.6, s)) / r + (vnoise(vWorld.xz * 6.0) - 0.5) * 0.35;
  return (1.0 - smoothstep(0.75, 1.0, q)) * step(abs(vWorld.y - at.y), 2.2 * uBig);
}
void main() {
  float edge = bare(vWorld);
  if (edge > 0.985) discard;
  vec2 p = vWorld.xz;
  vec2 wob = (vec2(vnoise(p * 1.3), vnoise(p * 1.3 + 31.0)) - 0.5) * 0.22;
  vec4 m = texture(tMask, (p + wob - uMid) / uSpan + 0.5);
  float road = smoothstep(0.42, 0.58, m.r), green = smoothstep(0.42, 0.58, m.g), dirt = smoothstep(0.42, 0.58, m.b);
  float a = fbm(p * 0.3), b = vnoise(p * 2.6), s = vnoise(p * 9.0);
  // Footpath: pale asphalt with the odd slab line.
  vec3 path = mix(vec3(0.87, 0.845, 0.805), vec3(0.8, 0.79, 0.79), a);
  path *= 1.0 - 0.07 * step(0.62, b);
  vec3 tar = mix(vec3(0.66, 0.665, 0.705), vec3(0.745, 0.73, 0.735), smoothstep(0.3, 0.7, a + (b - 0.5) * 0.25));
  tar *= 1.0 - 0.06 * smoothstep(0.6, 0.8, vnoise(p * vec2(0.5, 3.0)));
  vec3 grass = mix(vec3(0.56, 0.66, 0.39), vec3(0.73, 0.74, 0.47), smoothstep(0.3, 0.72, a + (b - 0.5) * 0.4));
  grass = mix(grass, vec3(0.71, 0.61, 0.47), smoothstep(0.55, 0.75, fbm(p * 0.5 + 60.0)) * 0.75);
  grass *= 1.0 - 0.17 * smoothstep(0.6, 0.72, vnoise(p * vec2(6.0, 4.0)));
  vec3 gravel = mix(vec3(0.85, 0.78, 0.65), vec3(0.77, 0.67, 0.53), a) * (1.0 - 0.13 * step(0.7, s));
  vec3 c = mix(path, grass, green); c = mix(c, gravel, dirt); c = mix(c, tar, road);
  // Leaf litter along the gutters and under the figs.
  float gutter = smoothstep(0.1, 0.45, m.r) * (1.0 - smoothstep(0.55, 0.95, m.r));
  c = mix(c, vec3(0.69, 0.48, 0.31), step(0.66, vnoise(p * 7.0)) * gutter * 0.55);
  // Where two washes meet, pigment gathers.
  float seam = max(max(m.r * (1.0 - m.r), m.g * (1.0 - m.g)), m.b * (1.0 - m.b)) * 4.0;
  c *= 1.0 - 0.17 * smoothstep(0.5, 1.0, seam);
  vec3 n = normalize(vNormal2);
  float feet = max(puddle(uWho.xyz, 0.36 * uBig) * uWho.w, puddle(uDog, 0.25 * uBig));
  c = paint(c, normalize(mix(n, vec3(0, 1, 0), 0.4)), vWorld, shadowAt(vWorld, n) * (1.0 - feet));
  c *= 1.0 - 0.14 * feet;
  float ring = distance(p, uGoal.xy) + (vnoise(p * 5.0) - 0.5) * 0.3, rr = (0.18 + uGoal.z * 0.5) * uBig;
  c = mix(c, vec3(0.8, 0.36, 0.28), (1.0 - smoothstep(0.06, 0.14, abs(ring - rr) / uBig)) * (1.0 - uGoal.z));
  emit(finish(c, vWorld, vDist, edge), n, 0.31 * road + 0.17 * green + 0.07 * dirt, 0.55 * (1.0 - smoothstep(0.1, 0.6, edge)));
}`,
  });
}

// ── The harbour ─────────────────────────────────────────────────────────────
/** Flat washes of blue-green, wetter and paler towards the light. Open water about `uShore` is painted well past the edge of the town: x, z, how far. */
export function waterMaterial() {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: { ...shared, uShore: { value: [new THREE.Vector3(), new THREE.Vector3()] } },
    vertexShader: /* glsl */ `out vec3 vWorld; void main() { vWorld = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
precision highp float;
in vec3 vWorld;
uniform vec3 uShore[2];
uniform vec4 uPath[${LINES}]; uniform float uWide[${LINES}]; uniform int uLines;
${NOISE}${WASH.replace('in float vEdge;', 'float vEdge;')}${OUT}
void main() {
  vec2 p = vWorld.xz; vec3 to = cameraPosition - vWorld; float dist = length(to);
  float d = 1e4;
  for (int i = 0; i < uLines; i++) {
    vec2 a = p - uPath[i].xy, b = uPath[i].zw - uPath[i].xy;
    d = min(d, length(a - b * clamp(dot(a, b) / max(dot(b, b), 0.001), 0.0, 1.0)) - uWide[i]);
  }
  for (int i = 0; i < 2; i++) d = min(d, uShore[i].z > 0.0 ? distance(p, uShore[i].xy) - uShore[i].z : 1e4);
  vEdge = d;
  float edge = bare(vWorld);
  if (edge > 0.985) discard;
  float t = uTime, graze = 1.0 - to.y / dist, near = 1.0 - smoothstep(30.0, 160.0, dist);
  float slow = fbm(p * vec2(0.021, 0.034) + vec2(t * 0.006, 3.0)), swell = fbm(p * vec2(0.13, 0.3) + vec2(t * 0.03, -t * 0.02));
  vec3 c = mix(vec3(0.36, 0.55, 0.6), vec3(0.55, 0.71, 0.73), smoothstep(0.25, 0.75, slow));
  c = mix(c, vec3(0.31, 0.47, 0.55), smoothstep(0.52, 0.66, swell) * 0.55);
  // Seen flat, water takes the colour of the sky.
  c = mix(c, mix(vec3(0.72, 0.82, 0.86), uHaze, 0.4), smoothstep(0.75, 1.0, graze) * 0.62);
  // Dry-brushed ripples left as paper, thinner further off.
  float ripple = vnoise(p * vec2(0.55, 1.7) + vec2(t * 0.22, t * 0.1)) * 0.65 + vnoise(p * vec2(1.4, 3.9) - vec2(t * 0.3, 0.0)) * 0.35;
  c = mix(c, vec3(0.97, 0.975, 0.96), smoothstep(0.66, 0.74, ripple) * 0.5 * near);
  c *= 1.0 - 0.13 * smoothstep(0.36, 0.28, ripple) * near;
  c *= mix(uShade, uLight, mix(0.55, 1.0, shadowAt(vWorld, vec3(0.0, 1.0, 0.0)))) * 1.02;
  emit(finish(c, vWorld, dist * 0.55, edge), vec3(0.0, 1.0, 0.0), 0.77, 0.0);
}`,
  });
}

// ── Leaves: brush dabs that always face you ─────────────────────────────────
const LEAF_VERT = /* glsl */ `${EDGE}
in vec4 aPlace; in vec4 aLeaf; in vec3 aCol;
out vec2 vQ; out vec3 vWorld, vNormal2, vCol; out float vSeed, vDist;
uniform float uTime, uWind; uniform vec4 uWho;
${PART}
void main() {
  // aPlace: centre xyz, size. aLeaf: normal xyz, seed (negative lies flat, as fallen petals).
  vec3 p = aPlace.xyz; float seed = abs(aLeaf.w), a = seed * 6.2832 * 7.0, flat2 = step(aLeaf.w, 0.0);
  p.x += sin(uTime * 1.1 + p.x * 0.5 + p.z * 0.3) * 0.05 * uWind * (1.0 - flat2) * clamp(p.y * 0.05, 0.0, 1.0);
  vec2 q = position.xy; vec2 r = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a)) * aPlace.w;
  if (uWind > 0.0 && flat2 < 0.5) r *= clearOf(p);
  vec4 v = viewMatrix * vec4(p, 1.0);
  if (flat2 > 0.5) v = viewMatrix * vec4(p + vec3(r.x, 0.0, r.y), 1.0); else v.xy += r * vec2(1.0, 0.8);
  vQ = q * 2.0; vSeed = seed; vNormal2 = aLeaf.xyz; vCol = aCol; vWorld = p; vDist = length(v.xyz); vEdge = past(p.xz);
  gl_Position = projectionMatrix * v;
}`;
const DAB = /* glsl */ `
bool dab(vec2 q, float seed) {
  float r = length(q), a = atan(q.y, q.x);
  return r > 0.72 + 0.13 * sin(a * 3.0 + seed * 40.0) + 0.1 * sin(a * 7.0 + seed * 90.0) + (hash(floor(q * 14.0) + seed * 50.0) - 0.5) * 0.09;
}`;
export function leafMaterial(wind: number) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms: { ...shared, uWind: { value: wind } }, vertexShader: LEAF_VERT, side: THREE.DoubleSide,
    fragmentShader: /* glsl */ `
precision highp float;
in vec2 vQ; in vec3 vWorld, vNormal2, vCol; in float vSeed, vDist;
${NOISE}${WASH}${OUT}${DAB}
void main() {
  if (dab(vQ, vSeed)) discard;
  float edge = bare(vWorld); if (edge > 0.985) discard;
  vec3 n = normalize(vNormal2);
  float sh = mix(0.55, 1.0, shadowAt(vWorld + n * 0.5, n));
  float top = 0.5 + 0.5 * n.y;
  vec3 c = vCol * mix(0.84, 1.1, fract(vSeed * 37.0));
  c = mix(c * vec3(0.74, 0.8, 0.95), c, smoothstep(0.1, 0.75, top + (fract(vSeed * 91.0) - 0.5) * 0.4));
  c = paint(c, normalize(n + vec3(0, 0.35, 0)), vWorld, sh);
  c *= 1.0 - 0.1 * smoothstep(0.45, 0.8, length(vQ));
  emit(finish(c, vWorld, vDist, edge), vec3(0, 1, 0), 0.5, 0.0);
}`,
  });
}
export function leafDepthMaterial() {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms: { uPath: shared.uPath, uWide: shared.uWide, uLines: { value: 0 }, uTime: { value: 0 }, uWind: { value: 0 }, uWho: shared.uWho, uBig: shared.uBig }, vertexShader: LEAF_VERT, side: THREE.DoubleSide,
    fragmentShader: `precision highp float; in vec2 vQ; in float vSeed; layout(location = 0) out vec4 o; ${NOISE}${DAB} void main() { if (dab(vQ * 1.15, vSeed)) discard; o = vec4(1.0); }`,
  });
}

// ── Signs ───────────────────────────────────────────────────────────────────
export function signMaterial(atlas: THREE.Texture) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms: { ...shared, tAtlas: { value: atlas } },
    vertexShader: `${EDGE}out vec2 vT; out vec3 vWorld, vNormal2; out float vDist; void main() { vT = uv; vWorld = position; vNormal2 = normal; vEdge = past(position.xz); vec4 v = viewMatrix * vec4(position, 1.0); vDist = length(v.xyz); gl_Position = projectionMatrix * v; }`,
    fragmentShader: /* glsl */ `
precision highp float; in vec2 vT; in vec3 vWorld, vNormal2; in float vDist; uniform sampler2D tAtlas;
${NOISE}${WASH}${OUT}
void main() {
  float edge = bare(vWorld); if (edge > 0.9) discard;
  vec3 c = paint(texture(tAtlas, vT).rgb, vNormal2, vWorld, shadowAt(vWorld, vNormal2));
  emit(finish(c, vWorld, vDist, edge), vNormal2, 1.0, 0.0);
}`,
  });
}

// ── Sky, with what you'd really see on the horizon ──────────────────────────
export function skyMaterial() {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false,
    uniforms: { ...shared, tHorizon: { value: null as THREE.Texture | null }, tNext: { value: null as THREE.Texture | null }, uTurn: { value: 0 }, uSkyTop: { value: new THREE.Vector3(0.5, 0.7, 0.86) }, uSkyLow: { value: new THREE.Vector3(0.93, 0.92, 0.88) } },
    vertexShader: `out vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
precision highp float; in vec3 vDir; uniform sampler2D tHorizon, tNext; uniform float uTurn; uniform vec3 uSkyTop, uSkyLow, uHaze; uniform float uTime, uAir;
${NOISE}${OUT}
void main() {
  vec3 d = normalize(vDir); float el = asin(clamp(d.y, -1.0, 1.0)), az = atan(d.x, -d.z);
  vec2 q = d.xz / (abs(d.y) + 0.32);
  float drift = uTime * 0.0035;
  float cloud = fbm(q * 1.15 + drift) + (fbm(q * 3.4 - drift) - 0.5) * 0.45;
  float wash = smoothstep(0.0, 0.85, el + (fbm(q * 0.8 + 5.0) - 0.5) * 0.3);
  vec3 c = mix(uSkyLow, uSkyTop, wash);
  float white = smoothstep(0.5, 0.63, cloud) * smoothstep(-0.02, 0.2, el);
  c = mix(c, vec3(0.985, 0.975, 0.95), white * 0.9);
  // The wet edge of a lifted-out cloud.
  c *= 1.0 - 0.09 * smoothstep(0.44, 0.52, cloud) * (1.0 - smoothstep(0.52, 0.6, cloud)) * smoothstep(0.02, 0.2, el);
  vec2 t = vec2(az / 6.28318 + 0.5, (el - ${LOW.toFixed(3)}) / ${RISE.toFixed(3)});
  if (t.y > 0.0 && t.y < 1.0) { vec4 h = mix(texture(tHorizon, t), texture(tNext, t), uTurn); c = mix(c, h.rgb * mix(0.94, 1.06, fbm(vec2(az * 30.0, el * 40.0))), h.a * 0.62); }
  c = mix(c, mix(${PAPER}, uHaze * vec3(0.85, 0.89, 0.875), smoothstep(0.35, 0.9, uAir)), smoothstep(0.012, -0.05, el + (vnoise(vec2(az * 14.0, 1.0)) - 0.5) * 0.02));
  emit(c, vec3(0.0, 0.0, 1.0), 0.0, 0.0);
}`,
  });
}

// ── The picture itself ──────────────────────────────────────────────────────
const FULL = `out vec2 vT; void main() { vT = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** Kuwahara: each point takes the calmest of four neighbourhoods, which turns detail into flat washes. */
export function washMaterial() {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
    uniforms: { tScene: { value: null }, uPx: { value: new THREE.Vector2() }, uBrush: { value: 1.3 } },
    vertexShader: FULL,
    fragmentShader: /* glsl */ `
precision highp float; in vec2 vT; uniform sampler2D tScene; uniform vec2 uPx; uniform float uBrush; layout(location = 0) out vec4 o;
void main() {
  vec3 best = vec3(0.0); float low = 1e9;
  for (int k = 0; k < 4; k++) {
    vec2 s = vec2((k & 1) == 0 ? 1.0 : -1.0, k < 2 ? 1.0 : -1.0) * uPx * uBrush;
    vec3 sum = vec3(0.0), sq = vec3(0.0);
    for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) { vec3 c = texture(tScene, vT + vec2(float(i), float(j)) * s).rgb; sum += c; sq += c * c; }
    sum /= 9.0; vec3 v = sq / 9.0 - sum * sum; float q = v.r + v.g + v.b;
    if (q < low) { low = q; best = sum; }
  }
  o = vec4(best, 1.0);
}`,
  });
}

export function pictureMaterial() {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
    uniforms: {
      tWash: { value: null }, tScene: { value: null }, tGuide: { value: null }, tDepth: { value: null },
      uPx: { value: new THREE.Vector2() }, uCss: { value: new THREE.Vector2() }, uDpr: { value: 1 }, uFine: { value: 1 }, uNear: { value: 0.1 }, uFar: { value: 600 }, uAspect: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) },
    },
    vertexShader: FULL,
    fragmentShader: /* glsl */ `
precision highp float; in vec2 vT;
uniform sampler2D tWash, tScene, tGuide, tDepth; uniform vec2 uPx, uCss; uniform float uDpr, uFine, uNear, uFar, uAspect; uniform vec3 uTint;
layout(location = 0) out vec4 o;
${NOISE}
float dist(vec2 t) { float z = texture(tDepth, t).r * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
float lum(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
void main() {
  vec2 px = gl_FragCoord.xy / uDpr;
  // Cold-press paper: broad dimples and fine tooth.
  float tooth = vnoise(px * 0.55) * 0.5 + vnoise(px * 1.15 + 9.0) * 0.32 + vnoise(px * 0.16 + 70.0) * 0.18;
  vec2 hand = (vec2(vnoise(px * 0.021), vnoise(px * 0.021 + 55.0)) - 0.5) * 2.6 + (vec2(vnoise(px * 0.11), vnoise(px * 0.11 + 25.0)) - 0.5) * 1.5;
  vec2 t = vT + hand * uCss;
  vec3 c = texture(tWash, t).rgb;
  // Lettering stays crisp; everything else is brushed.
  vec2 still = vT + hand * uCss * 0.25;
  float ink = smoothstep(0.975, 0.99, texture(tGuide, still).a);
  c = mix(c, texture(tScene, still).rgb, ink);
  vec3 near = textureLod(tWash, t, 2.3).rgb, wide = textureLod(tWash, t, 4.2).rgb;
  // Pigment settles where a wash dries against a lighter one, and sinks into the tooth of the paper.
  float pool = clamp((lum(near) - lum(c)) * 2.6 + (lum(wide) - lum(c)) * 0.7, -0.35, 0.9);
  pool *= 1.0 - ink;
  float dark = 1.0 - lum(c);
  float dens = 1.0 + pool * 0.95 + (0.5 - tooth) * (0.26 + 0.6 * dark) + (fbm(px * 0.012 + 4.0) - 0.5) * 0.5;
  c = c * (1.0 - (1.0 - c) * (dens - 1.0));
  // Wet-in-wet: colours lean on their neighbours.
  c = mix(c, c * (0.55 + 0.45 * wide / max(vec3(lum(wide)), 0.05)), 0.3);
  // Pencil under the paint, where form or colour changes, lifting off with distance and on the hollows of the paper.
  vec2 e = uPx * max(uFine * 0.75, 1.0), l = vT + hand * uCss * 0.35;
  float d0 = dist(l);
  vec4 a = texture(tGuide, l + vec2(e.x, 0)), b = texture(tGuide, l - vec2(e.x, 0)), f = texture(tGuide, l + vec2(0, e.y)), g = texture(tGuide, l - vec2(0, e.y));
  float bend = length(a.xyz - b.xyz) + length(f.xyz - g.xyz);
  float tone = step(0.012, abs(a.a - b.a)) + step(0.012, abs(f.a - g.a));
  float step2 = abs(dist(l + vec2(e.x, 0)) + dist(l - vec2(e.x, 0)) - 2.0 * d0) + abs(dist(l + vec2(0, e.y)) + dist(l - vec2(0, e.y)) - 2.0 * d0);
  float line = max(smoothstep(0.35, 0.9, bend), max(min(tone, 1.0) * 0.72, smoothstep(0.03, 0.12, step2 / d0)));
  line *= (1.0 - ink) * texture(tScene, l).a * mix(1.0, 0.22, smoothstep(12.0, 75.0, d0)) * smoothstep(0.24, 0.5, tooth * 0.5 + vnoise(px * 0.045 + 12.0) * 0.6);
  c = mix(c, c * vec3(0.4, 0.36, 0.42), line * 0.62);
  c *= uTint;
  c *= 0.965 + 0.07 * tooth;
  // The sheet's edge: a ragged margin of unpainted paper.
  vec2 m = min(vT, 1.0 - vT) * vec2(uAspect, 1.0) * (1.0 / min(uAspect, 1.0));
  float rim = min(m.x, m.y) + (fbm(px * 0.017) - 0.5) * 0.022 + (vnoise(px * 0.12) - 0.5) * 0.004;
  c *= 1.0 - 0.13 * smoothstep(0.012, 0.018, rim) * (1.0 - smoothstep(0.018, 0.032, rim));
  c = mix(${PAPER} * (0.97 + 0.05 * tooth), c, smoothstep(0.008, 0.016, rim));
  o = vec4(c, 1.0);
}`,
  });
}
