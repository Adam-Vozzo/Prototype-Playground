import * as THREE from 'three';
import { NOISE, OUT, shared } from '../paint/materials';

/** The painted sky: a dome that travels with the camera. */
export function makeSky(): { root: THREE.Object3D; dispose(): void } {
  const m = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms: shared, side: THREE.BackSide, depthWrite: false,
    vertexShader: /* glsl */ `out vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `precision highp float; in vec3 vD; uniform vec3 uZenith, uMid, uHorizon, uGlow, uCloudLit, uCloudShade, uKeyDir, uKey, uHaze; uniform float uCloudCover, uStars, uTime;
${NOISE}${OUT}
void main() {
  vec3 d = normalize(vD); float h = max(0.0, d.y);
  vec3 c = mix(uHorizon, uMid, smoothstep(0.0, 0.22, h)); c = mix(c, uZenith, smoothstep(0.14, 0.75, h)); c += uGlow * exp(-h * 14.0) * 0.35;
  vec2 q = d.xz / (h + 0.18) * 1.3; float n = fbm(q + uTime * 0.004) * 0.7 + fbm(q * 3.0) * 0.3;
  float cl = smoothstep(1.0 - uCloudCover * 0.85, 1.05 - uCloudCover * 0.6, n + 0.12) * smoothstep(0.02, 0.2, h);
  float lit = smoothstep(0.35, 0.75, fbm(q * 1.4 + 0.35 * uKeyDir.xz));
  c = mix(c, mix(uCloudShade, uCloudLit, lit), cl * 0.85);
  c += vec3(0.8, 0.9, 1.0) * uStars * (1.0 - cl) * step(0.9975, hash(floor(d.xz / (d.y + 0.4) * 150.0))) * smoothstep(0.1, 0.4, h);
  float moon = smoothstep(0.9988, 0.9992, dot(d, uKeyDir)); c = mix(c, vec3(1.3, 1.25, 1.05), moon * (1.0 - cl * 0.6));
  if (d.y < 0.0) c = mix(c, uHaze, smoothstep(0.0, -0.05, d.y));
  emit(c, moon, vec3(0.0), 0.0, 0.0);
}`,
  });
  const g = new THREE.SphereGeometry(10, 32, 24), root = new THREE.Mesh(g, m);
  root.frustumCulled = false; root.renderOrder = -10;
  return { root, dispose: () => { g.dispose(); m.dispose(); } };
}
