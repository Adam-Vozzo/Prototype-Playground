import * as THREE from 'three';
import { LIGHT, NOISE, shared } from '../paint/materials';

/**
 * Car windows you can see through: a blue wash over the seats and whoever is driving, a hard slab of sky where it reflects,
 * and the street lamps sliding over it. Drawn after the cars; leaves the painter's guide layer alone.
 */
export function glassMaterial(instanced = false): THREE.ShaderMaterial & { uniforms: { uAt: { value: THREE.Vector3 } } } {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, side: THREE.DoubleSide, transparent: true, depthWrite: false, defines: instanced ? { MANY: 1 } : {},
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...shared, uAt: { value: new THREE.Vector3() } },
    vertexShader: /* glsl */ `
uniform vec3 uAt;
#ifdef MANY
in vec4 iAt;
#endif
out vec3 vNL, vVL, vRoad, vWorld; out float vDist;
void main() {
#ifdef MANY
  mat4 M = modelMatrix * instanceMatrix; vec2 at = iAt.xy;
#else
  mat4 M = modelMatrix; vec2 at = uAt.xy;
#endif
  vec4 w = M * vec4(position, 1.0); vWorld = w.xyz; vNL = normal; vVL = transpose(mat3(M)) * (cameraPosition - w.xyz); vRoad = vec3(at.x - position.z, at.y + position.x, position.y);
  vec4 v = viewMatrix * w; vDist = length(v.xyz); gl_Position = projectionMatrix * v; }`,
    fragmentShader: /* glsl */ `
precision highp float;
in vec3 vNL, vVL, vRoad, vWorld; in float vDist; uniform vec3 uMid, uHorizon;
layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oGuide;
${NOISE}${LIGHT}
float cut(float x, float e) { float w = max(fwidth(x), 1e-4) * 0.8; return smoothstep(e - w, e + w, x); }
void main() {
  vec3 n = normalize(vNL), v = normalize(vVL); bool inside = dot(n, v) < 0.0; if (inside) n = -n;
  vec3 r = reflect(-v, n); float graze = 1.0 - max(0.0, dot(n, v)), b = 0.0;
  // The far pane, seen from inside, only tints a little.
  if (inside) { oColor = vec4(uAmbUp * 0.03, 0.12); oGuide = vec4(0.0); return; }
  if (r.y > 0.05) {
    float gap = mix(uLamps.x, 14.0, uTunnel), t = (mix(uLamps.z, 5.2, uTunnel) - vRoad.z) / r.y, side = uHalf - uLamps.y - 1.4, s = vRoad.x - r.z * t, on = lampLit(s, gap, mix(uLampEnd, 1e9, step(0.5, uTunnel))); s = lampAlong(s, gap, mix(uLampEnd, 1e9, step(0.5, uTunnel)));
    for (int i = 0; i < 2; i++) { if (i == 1 && uLamps.w < 0.5 && uTunnel < 0.5) break; b = max(b, 1.0 - cut(length(vec2(s * 0.34, vRoad.y + r.x * t - (i == 0 ? -side : side))), 1.0)); }
    b *= step(t, 60.0) * uLampOn * lampOwn(vRoad.x) * on;
  }
  vec3 sky = mix(uHorizon, uMid, smoothstep(0.05, 0.6, r.y)); float hor = cut(r.y, 0.04);
  // Two slanting strokes of paler wash, the way glass is drawn on a cel.
  float k = (vRoad.y - 0.0) * 0.8 + vRoad.z * 1.1 - vRoad.x * 0.0 + n.x * 0.5, q = fract(k * 0.8), slash = cut(q, 0.60) * (1.0 - cut(q, 0.78)) + cut(q, 0.83) * (1.0 - cut(q, 0.87));
  float a = 0.34 + 0.22 * hor * cut(graze, 0.6) + 0.12 * slash;
  vec3 c = mix(uAmbUp * vec3(0.10, 0.13, 0.18), sky * 0.75, hor * (0.28 + 0.3 * slash + 0.35 * cut(graze, 0.6)));
  c = mix(c, uHaze, 1.0 - exp(-vDist * uHazeDensity)) * a;
  float lit = b * uElectric * 0.6; oColor = vec4(c * (1.0 - lit) + uLamp * lit * 0.9, a + (1.0 - a) * lit); oGuide = vec4(0.0);
}`,
  }) as unknown as THREE.ShaderMaterial & { uniforms: { uAt: { value: THREE.Vector3 } } };
}
