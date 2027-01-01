import * as THREE from 'three';
import { Rng } from '../../core/rng';
import type { Rgb } from '../../core/types';
import { OUT, SKY } from './wash';

type U = Record<string, THREE.IUniform>;
/** Small touches of paint far away: stars, lamps, windows, birds. Placed in sky degrees, sized in degrees. */
export class Dabs {
  private at: number[] = []; private color: number[] = []; private extra: number[] = [];
  /** `blink` seconds per blink (0 steady); `tall` stretches it upright; `kind` 0 lamp, 1 reflection in water. */
  add(x: number, y: number, size: number, c: Rgb, o: { blink?: number; phase?: number; tall?: number; kind?: number } = {}): this {
    this.at.push(x, y, size, size * (o.tall ?? 1)); this.color.push(c[0], c[1], c[2]); this.extra.push(o.blink ?? 0, o.phase ?? 0, o.kind ?? 0); return this;
  }
  mesh(m: THREE.ShaderMaterial): THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(this.at), 4)); g.setAttribute('aColor', new THREE.InstancedBufferAttribute(new Float32Array(this.color), 3)); g.setAttribute('aExtra', new THREE.InstancedBufferAttribute(new Float32Array(this.extra), 3));
    g.instanceCount = this.at.length / 4;
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh;
  }
}

/** mode 0 stars, 1 birds, 2 lights on the horizon (needs uShow). */
export function dabMaterial(uniforms: U, mode: 0 | 1 | 2): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms, defines: { MODE: mode }, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: mode ? THREE.OneMinusSrcAlphaFactor : THREE.OneFactor, blendSrcAlpha: mode === 1 ? THREE.ZeroFactor : THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: /* glsl */ `precision highp sampler2DArray; in vec4 aAt; in vec3 aColor, aExtra; out vec2 vQ; out vec3 vC; out float vK; flat out float vSeed;
#if MODE == 2
uniform float uShow;
#endif
${SKY}
void main() {
  vec2 p = aAt.xy; float a = 1.0; vec2 size = aAt.zw; vQ = position.xy; vK = aExtra.z; vSeed = fract(aAt.x * 7.31 + aAt.y * 3.17);
#if MODE == 0
  vec4 t = sheet(0.0, p + vec2(uDrift, 0.0)), f = sheet(1.0, p + vec2(uDrift * 1.9 + uTime * 0.02, 0.0)), w = sheet(3.0, p + vec2(uDrift * 1.5 + uTime * 0.03, 0.0));
  a = uStars * (1.0 - t.a * uClouds.x) * (1.0 - f.a * uClouds.y) * (1.0 - w.a * uClouds.w * 0.8) * smoothstep(1.5, 9.0, p.y) * smoothstep(1.5, 6.0, length(p - uMoonAt.xy) + 6.0 * (1.0 - uMoonAt.z));
  a *= 0.82 + 0.18 * sin(uTime * (0.6 + vSeed) + vSeed * 60.0);
#elif MODE == 1
  p.x += uTime * aExtra.x; p.y += sin(uTime * 0.5 + aExtra.y * 6.0) * 0.25; vK = sin(uTime * (7.0 + aExtra.y * 2.0) + aExtra.y * 40.0) * step(0.2, fract(uTime * 0.13 + aExtra.y)); a = smoothstep(-1.0, 0.4, uSunAt.y);
#else
  p.y = p.y * uShow - (1.0 - uShow) * 1.4; a = uElectric * uElectric * uShow * (1.0 - shutIn());
  if (aExtra.x > 0.0) a *= smoothstep(0.0, 0.25, sin((uTime / aExtra.x + aExtra.y) * 6.2832) + 0.35);
  if (aExtra.x < 0.0) a *= 0.25 + 0.75 * smoothstep(0.1, 0.6, sin((uTime / aExtra.x + aExtra.y) * 6.2832) * 0.5 + 0.5);
#endif
  vC = aColor * a;
  vec4 c = projectionMatrix * vec4(mat3(viewMatrix) * fromSky(p) * 100.0, 1.0);
  c.xy += position.xy * size * 0.0174533 * vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * c.w;
  gl_Position = a < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : c.xyww;
}`,
    fragmentShader: /* glsl */ `precision highp float; in vec2 vQ; in vec3 vC; in float vK; flat in float vSeed; uniform float uTime; ${OUT}
float h1(float x) { return fract(sin(x * 91.7) * 4375.5); }
void main() {
  oGuide = vec4(0.0);
#if MODE == 1
  float x = abs(vQ.x), y = vQ.y - (sqrt(x) - 0.45) * vK * 0.8 + 0.1; float w = smoothstep(0.24, 0.1, abs(y) / (1.0 - x * 0.75)) * smoothstep(1.0, 0.85, x);
  if (w < 0.02) discard; oColor = vec4(vC * w, w);
#else
  if (vK > 0.5) { // a light lying on water: a broken upright streak
    float row = floor((vQ.y + 1.0) * 9.0), off = (h1(row + floor(uTime * 1.6 + vSeed * 9.0) + vSeed * 77.0) - 0.5) * 0.9; float x = abs(vQ.x + off), v = 1.0 - (1.0 - vQ.y) * 0.5;
    float g = smoothstep(1.0, 0.2, x) * v * v * (0.35 + 0.65 * h1(row * 3.1 + vSeed * 13.0)); oColor = vec4(vC * g * 0.55, g * 0.25); return; }
  float a = atan(vQ.y, vQ.x + 1e-6), r = length(vQ) * (1.0 + 0.08 * sin(a * 3.0 + vSeed * 20.0) + 0.06 * sin(a * 5.0 - vSeed * 31.0)); if (r > 1.0) discard;
  float g = smoothstep(0.52, 0.34, r) + 0.28 * (1.0 - r) * (1.0 - r); oColor = vec4(vC * g, min(1.0, g) * min(1.0, dot(vC, vec3(0.7))));
#endif
}`,
  });
}

/** Stars as single touches of the brush: many faint, a few you could name, some warm. */
export function stars(m: THREE.ShaderMaterial): THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  const r = new Rng(88), d = new Dabs(), hues: Rgb[] = [[0.85, 0.93, 1], [1, 0.94, 0.8], [0.7, 0.85, 1], [1, 0.78, 0.6]];
  for (let i = 0; i < 620; i++) {
    const x = r.range(-180, 180), y = 3 + 60 * Math.pow(r.next(), 1.25), big = Math.pow(r.next(), 7), c = r.pick(hues), k = 0.28 + 0.5 * r.next() * r.next() + big * 1.5;
    d.add(x, y, 0.13 + 0.1 * r.next() + big * 0.2, [c[0] * k, c[1] * k, c[2] * k]);
  }
  // Dust along the Milky Way (its line is in clouds.ts).
  for (let i = 0; i < 340; i++) { const t = r.range(-30, 34), o = (r.next() + r.next() + r.next() - 1.5) * 5, x = -12 + t * 0.866 + o * 0.5, y = 20 + t * 0.5 - o * 0.866, k = r.range(0.14, 0.42); if (y > 6 && y < 44) d.add(x, y, r.range(0.1, 0.15), [k, k * 0.95, k * 1.1]); }
  // A handful of loose constellations, so the eye finds shapes.
  for (const [x, y] of [[-34, 22], [12, 27], [52, 24], [-70, 19], [100, 25], [-130, 22]] as const) { let a = x, b = y; for (let i = 0; i < 6; i++) { d.add(a, b, r.range(0.24, 0.34), [0.7 + (i % 3) * 0.2, 0.75 + (i % 3) * 0.2, 0.9 + (i % 3) * 0.2]); a += r.range(1.5, 4); b += r.range(-2.6, 2.6); } }
  const mesh = d.mesh(m); mesh.renderOrder = 4.1; return mesh;
}

export function birds(m: THREE.ShaderMaterial): THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  const r = new Rng(5), d = new Dabs(), c: Rgb = [0.1, 0.12, 0.3];
  for (const [x, y, n, v] of [[-26, 9, 9, 0.5], [28, 13, 6, 0.42], [4, 17, 5, 0.6]] as const) for (let i = 0; i < n; i++) {
    const k = i % 2 ? 1 : -1, j = Math.ceil(i / 2); d.add(x - j * 1.15 + r.range(-0.3, 0.3), y + j * 0.5 * k + r.range(-0.2, 0.2), r.range(0.42, 0.6), c, { blink: v, phase: r.next(), tall: 0.75 });
  }
  const mesh = d.mesh(m); mesh.renderOrder = 4.6; return mesh;
}
