import * as THREE from 'three';
import { COARSE, FINE, SUN_S, SUN_X, type Mountain } from './mountain';

/** Uniforms every material shares. Change one here and the whole scene follows. */
export const shared = {
  uTime: { value: 0 },
  uEye: { value: new THREE.Vector3() },
  uSun: { value: new THREE.Vector3(SUN_X, 0.25, -SUN_S).normalize() },
  uSunTan: { value: 0.25 },
  uSunCol: { value: new THREE.Color(3.2, 2.4, 1.4) },
  uSky: { value: new THREE.Color(0.3, 0.42, 0.75) },
  uBounce: { value: new THREE.Color(0.3, 0.3, 0.35) },
  uZenith: { value: new THREE.Color(0.2, 0.3, 0.55) },
  uHorizon: { value: new THREE.Color(0.6, 0.6, 0.65) },
  uGlow: { value: new THREE.Color(1.4, 0.9, 0.45) },
  uFogDensity: { value: 0.004 },
  /** Extra light bounced onto the rider where ice and snow stand all around. */
  uFill: { value: 1 },
  /** Height and downhill slope of the ground near the rider: fog lies along this plane. */
  uFogPlane: { value: new THREE.Vector4() },
  tHeight: { value: null as THREE.Texture | null },
  tHeightC: { value: null as THREE.Texture | null },
  tLight: { value: null as THREE.Texture | null },
  tLightC: { value: null as THREE.Texture | null },
  tNear: { value: null as THREE.Texture | null },
  tFar: { value: null as THREE.Texture | null },
  uNear: { value: new THREE.Matrix4() },
  uFar: { value: new THREE.Matrix4() },
};
export type Shared = typeof shared;

export function uploadMountain(m: Mountain) {
  const heights = (a: Float32Array, g: typeof FINE) => {
    const t = new THREE.DataTexture(a as Float32Array<ArrayBuffer>, g.w, g.n, THREE.RedFormat, THREE.FloatType);
    t.needsUpdate = true;
    return t;
  };
  const light = (a: Float32Array, g: typeof FINE) => {
    const half = new Uint16Array(a.length);
    for (let i = 0; i < a.length; i++) half[i] = THREE.DataUtils.toHalfFloat(a[i]);
    const t = new THREE.DataTexture(half, g.w, g.n, THREE.RGBAFormat, THREE.HalfFloatType);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  };
  const made = [heights(m.height, FINE), heights(m.coarse, COARSE), light(m.light, FINE), light(m.coarseLight, COARSE)];
  [shared.tHeight.value, shared.tHeightC.value, shared.tLight.value, shared.tLightC.value] = made;
  return () => made.forEach((t) => t.dispose());
}

const f = (n: number) => (Number.isInteger(n) ? `${n}.0` : `${n}`);

/** Works in vertex and fragment shaders. Ground coordinates are p = (x, s), s = -z. */
export const COMMON = /* glsl */ `
uniform float uTime;
uniform vec3 uEye, uSun, uSunCol, uSky, uBounce, uZenith, uHorizon, uGlow;
uniform float uSunTan, uFogDensity, uFill;
uniform vec4 uFogPlane;
#define sat(x) clamp(x, 0.0, 1.0)
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vnoise(vec2 p) {
  vec2 i = floor(p), w = fract(p); w = w * w * (3.0 - 2.0 * w);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), w.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), w.x), w.y);
}
/** Value noise with its gradient: (d/dx, d/dy, value). */
vec3 dnoise(vec2 p) {
  vec2 i = floor(p), w = fract(p), u = w * w * (3.0 - 2.0 * w), du = 6.0 * w * (1.0 - w);
  float a = hash(i), b = hash(i + vec2(1, 0)), c = hash(i + vec2(0, 1)), d = hash(i + vec2(1, 1));
  return vec3(du * vec2(mix(b - a, d - c, u.y), mix(c - a, d - b, u.x)), mix(mix(a, b, u.x), mix(c, d, u.x), u.y));
}
float fbm(vec2 p) { return vnoise(p) * 0.55 + vnoise(p * 2.03 + 17.0) * 0.28 + vnoise(p * 4.1 - 9.0) * 0.17; }
vec3 skyColor(vec3 d) {
  float y = d.y;
  vec3 c = mix(uHorizon, uZenith, pow(sat(y * 1.9 + 0.02), 0.62));
  float m = sat(dot(d, uSun));
  float low = exp(-max(y, 0.0) * 4.5);
  return c + uGlow * (0.62 * pow(m, 2.0) * (0.2 + 0.8 * low) + 0.35 * pow(m, 14.0) + 0.6 * pow(m, 90.0));
}
/** What distant haze looks like in a direction: sky at the horizon, warmed towards the sun. */
vec3 hazeColor(vec3 d) {
  float m = sat(dot(normalize(vec3(d.x, d.y * 0.3, d.z)), normalize(vec3(uSun.x, 0.06, uSun.z))));
  return mix(uHorizon, uZenith, 0.12) * 0.94 + uGlow * (0.66 * pow(m, 2.0) + 0.35 * pow(m, 12.0));
}
float fogRel(vec3 p) { return p.y - (uFogPlane.x + uFogPlane.y * (-p.z - uFogPlane.z)); }
`;

export const GROUND = /* glsl */ `
precision highp sampler2D;
uniform sampler2D tHeight, tHeightC;
float cub(vec4 h, float t) { return h.y + 0.5 * t * (h.z - h.x + t * (2.0 * h.x - 5.0 * h.y + 4.0 * h.z - h.w + t * (3.0 * (h.y - h.z) + h.w - h.x))); }
float H(ivec2 i) { return texelFetch(tHeight, clamp(i, ivec2(0), ivec2(${FINE.w - 1}, ${FINE.n - 1})), 0).r; }
float fineMask(vec2 p) {
  return (1.0 - smoothstep(110.0, 125.0, abs(p.x))) * smoothstep(${f(FINE.s0 + 4)}, ${f(FINE.s0 + 24)}, p.y) * (1.0 - smoothstep(${f(FINE.s0 + FINE.n - 26)}, ${f(FINE.s0 + FINE.n - 6)}, p.y));
}
float heightFine(vec2 p) {
  vec2 q = p - vec2(${f(FINE.x0)}, ${f(FINE.s0)}); vec2 b = floor(q), t = q - b; ivec2 i = ivec2(b);
  vec4 r;
  for (int j = 0; j < 4; j++) { int y = i.y + j - 1; r[j] = cub(vec4(H(ivec2(i.x - 1, y)), H(ivec2(i.x, y)), H(ivec2(i.x + 1, y)), H(ivec2(i.x + 2, y))), t.x); }
  return cub(r, t.y);
}
float heightCoarse(vec2 p) {
  vec2 q = clamp((p - vec2(${f(COARSE.x0)}, ${f(COARSE.s0)})) / ${f(COARSE.d)}, vec2(0.0), vec2(${f(COARSE.w - 1.01)}, ${f(COARSE.n - 1.01)})); vec2 t = fract(q); ivec2 i = ivec2(q);
  return mix(mix(texelFetch(tHeightC, i, 0).r, texelFetch(tHeightC, i + ivec2(1, 0), 0).r, t.x), mix(texelFetch(tHeightC, i + ivec2(0, 1), 0).r, texelFetch(tHeightC, i + ivec2(1, 1), 0).r, t.x), t.y);
}
float groundHeight(vec2 p) {
  float m = fineMask(p);
  return m > 0.999 ? heightFine(p) : m < 0.001 ? heightCoarse(p) : mix(heightCoarse(p), heightFine(p), m);
}
`;

export const LIGHTING = /* glsl */ `
precision highp sampler2DShadow;
uniform sampler2D tLight, tLightC;
uniform sampler2DShadow tNear, tFar;
uniform mat4 uNear, uFar;
/** xy: slope towards -x and -s. z: sun height that clears the terrain. w: and the trees. */
vec4 groundLight(vec2 p) {
  vec4 f = texture(tLight, (p - vec2(${f(FINE.x0 - 0.5)}, ${f(FINE.s0 - 0.5)})) / vec2(${f(FINE.w)}, ${f(FINE.n)}));
  vec4 c = texture(tLightC, (p - vec2(${f(COARSE.x0 - COARSE.d / 2)}, ${f(COARSE.s0 - COARSE.d / 2)})) / vec2(${f(COARSE.w * COARSE.d)}, ${f(COARSE.n * COARSE.d)}));
  float m = (1.0 - smoothstep(110.0, 125.0, abs(p.x))) * smoothstep(${f(FINE.s0 + 4)}, ${f(FINE.s0 + 24)}, p.y) * (1.0 - smoothstep(${f(FINE.s0 + FINE.n - 26)}, ${f(FINE.s0 + FINE.n - 6)}, p.y));
  return mix(c, f, m);
}
float shadowTap(sampler2DShadow m, vec3 c, float r) {
  vec2 t = r / vec2(textureSize(m, 0));
  return 0.25 * (texture(m, c + vec3(-t.x, -t.y * 0.4, 0)) + texture(m, c + vec3(t.x * 0.4, -t.y, 0)) + texture(m, c + vec3(t.x, t.y * 0.4, 0)) + texture(m, c + vec3(-t.x * 0.4, t.y, 0)));
}
float farShadow(vec3 P, float bias, float r) {
  vec3 c = (uFar * vec4(P, 1.0)).xyz; vec2 e = abs(c.xy - 0.5);
  float k = max(e.x, e.y);
  return k > 0.5 ? 1.0 : mix(shadowTap(tFar, c - vec3(0, 0, bias), r), 1.0, smoothstep(0.44, 0.5, k));
}
float farRange(vec3 P) { vec3 c = (uFar * vec4(P, 1.0)).xyz; vec2 e = abs(c.xy - 0.5); return 1.0 - smoothstep(0.42, 0.49, max(e.x, e.y)); }
float nearShadow(vec3 P, float bias) {
  vec3 c = (uNear * vec4(P, 1.0)).xyz; vec2 e = abs(c.xy - 0.5);
  return max(e.x, e.y) > 0.49 || c.z > 1.0 ? 1.0 : 0.5 * (shadowTap(tNear, c - vec3(0, 0, bias), 1.1) + shadowTap(tNear, c - vec3(0, 0, bias), 2.9));
}
/** Sun reaching a point \`up\` metres above ground whose light sample is g. */
float ridgeShadow(vec4 g, float up, float range) {
  float need = mix(g.w, g.z, range) - up * 0.022;
  return smoothstep(-0.03, 0.035, uSunTan - need);
}
/** Blue light from the open sky plus light bounced up off the snow. */
vec3 ambient(vec3 N) { return mix(uBounce, uSky, sat(N.y * 0.5 + 0.5)); }
`;

export const material = (o: {
  vertex: string;
  fragment: string;
  uniforms?: Record<string, THREE.IUniform>;
  defines?: Record<string, string | number>;
  side?: THREE.Side;
}) =>
  new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: COMMON + o.vertex,
    fragmentShader: `layout(location = 0) out highp vec4 outColor;\n${COMMON}${LIGHTING}${o.fragment}`,
    uniforms: { ...shared, ...o.uniforms },
    ...(o.defines && { defines: o.defines }),
    side: o.side ?? THREE.FrontSide,
  });

/** Depth-only twin for the shadow maps. */
export const depthMaterial = (vertex: string, uniforms: Record<string, THREE.IUniform> = {}, fragment = 'void main() { outColor = vec4(1.0); }', defines?: Record<string, string | number>) =>
  new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: COMMON + vertex,
    fragmentShader: `layout(location = 0) out highp vec4 outColor;\n${fragment}`,
    uniforms: { ...shared, ...uniforms },
    ...(defines && { defines }),
    colorWrite: false,
    side: THREE.DoubleSide,
  });
