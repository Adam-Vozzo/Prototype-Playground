import * as THREE from 'three';
import { NOISE, shared } from './materials';

const QUAD = /* glsl */ `out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** Turns the 3D scene into a painting: scene → bleed (light soaking outwards) → paper. */
export class Painter {
  readonly renderer: THREE.WebGLRenderer;
  private scene!: THREE.WebGLRenderTarget;
  private soft: THREE.WebGLRenderTarget[] = [];
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private flat = new THREE.Scene();
  private eye = new THREE.Camera();
  private blur: THREE.ShaderMaterial; private final: THREE.ShaderMaterial;
  private w = 0; private h = 0;
  /** Device pixels per CSS pixel actually drawn. The loop lowers it when frames run long. */
  scale = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the last pass does its own curve
    this.quad.frustumCulled = false; this.flat.add(this.quad);
    this.blur = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { tIn: { value: null }, uStep: { value: new THREE.Vector2() }, uFirst: { value: 1 } }, vertexShader: QUAD,
      fragmentShader: /* glsl */ `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D tIn; uniform vec2 uStep; uniform float uFirst;
void main() { vec3 c = vec3(0.0); float w = 0.0; for (int i = -5; i <= 5; i++) { float g = exp(-float(i * i) * 0.09); vec4 t = texture(tIn, vUv + uStep * float(i)); c += (uFirst > 0.5 ? t.rgb * min(t.a, 1.0) : t.rgb) * g; w += g; } o = vec4(c / w, 1.0); }`,
    });
    this.final = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: QUAD,
      uniforms: { tColor: { value: null }, tGuide: { value: null }, tDepth: { value: null }, tSoft0: { value: null }, tSoft1: { value: null }, uPx: { value: new THREE.Vector2() }, uUnit: { value: 1 }, uTime: shared.uTime },
      fragmentShader: /* glsl */ `precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D tColor, tGuide, tDepth, tSoft0, tSoft1; uniform vec2 uPx; uniform float uUnit, uTime;
${NOISE}
float lin(vec2 u) { float z = texture(tDepth, u).r; return 0.2 / (1.0001 - z); }
void main() {
  vec2 px = vUv / uPx / uUnit; // CSS-ish pixels
  float grain = vnoise(px * 0.55) * 0.55 + vnoise(px * 1.3 + 9.0) * 0.45;
  vec2 wob = (vec2(vnoise(px * 0.035), vnoise(px * 0.035 + 50.0)) - 0.5) * 3.0 + (vec2(vnoise(px * 0.2), vnoise(px * 0.2 + 50.0)) - 0.5) * 1.4;
  vec4 g0 = texture(tGuide, vUv); vec2 u = vUv + wob * uPx * uUnit * (g0.a > 0.9 ? 0.12 : 1.0);
  vec4 c = texture(tColor, u), g = texture(tGuide, u); float z = lin(u);
  // Edges: where identity, normal or depth changes, pigment gathers.
  vec2 e = uPx * uUnit * (g.a > 0.9 ? 0.8 : 1.25); float edge = 0.0;
  for (int i = 0; i < 4; i++) { vec2 dir = i == 0 ? vec2(1, 0) : i == 1 ? vec2(0, 1) : i == 2 ? vec2(-1, 0) : vec2(0, -1);
    vec4 h = texture(tGuide, u + dir * e); float zz = lin(u + dir * e);
    edge += step(0.02, abs(h.b - g.b)) * 0.4 + smoothstep(0.25, 0.7, distance(h.rg, g.rg)) * 0.5 + smoothstep(0.08, 0.3, abs(zz - z) / min(z, zz)) * 0.6; }
  edge = min(edge, 1.0) * (g.a < 0.2 ? 0.0 : 1.0);
  vec3 col = c.rgb;
  col += texture(tSoft0, u).rgb * 0.75 + texture(tSoft1, vUv).rgb * 0.95;
  col = 1.0 - exp(-col * 1.55); col = pow(col, vec3(1.0 / 2.0));
  float ink = g.a > 0.9 ? 0.72 : 0.42 * exp(-z * 0.006);
  col = pow(col, vec3(1.0 + edge * ink * vec3(1.5, 1.35, 1.0)));
  // Granulation: pigment settles in the paper's valleys, most in the mid-darks.
  float lum = dot(col, vec3(0.3, 0.55, 0.15));
  float amt = (g.a > 0.9 ? 0.25 : 1.0) * smoothstep(0.02, 0.25, lum) * (1.0 - lum);
  col = pow(col, vec3(1.0 + (grain - 0.5) * 0.75 * amt));
  col = mix(col, vec3(0.96, 0.94, 0.89) * col + 0.012, 1.0);
  o = vec4(col, 1.0);
}`,
    });
  }

  resize(cssW: number, cssH: number): void {
    const w = Math.max(2, Math.round(cssW * this.scale)), h = Math.max(2, Math.round(cssH * this.scale));
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    this.renderer.setPixelRatio(1); this.renderer.setSize(w, h, false);
    this.scene?.dispose(); this.scene?.depthTexture?.dispose(); this.soft.forEach((t) => t.dispose());
    this.scene = new THREE.WebGLRenderTarget(w, h, { count: 2, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    const mk = (d: number): THREE.WebGLRenderTarget => new THREE.WebGLRenderTarget(Math.max(2, w >> d), Math.max(2, h >> d), { type: THREE.HalfFloatType, depthBuffer: false });
    this.soft = [mk(2), mk(2), mk(4), mk(4)];
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    const r = this.renderer, S = this.soft;
    r.setRenderTarget(this.scene); r.setClearColor(0, 0); r.clear(); r.render(scene, camera);
    const go = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null): void => { this.quad.material = m; r.setRenderTarget(to); r.render(this.flat, this.eye); };
    const b = this.blur.uniforms;
    const soft = (src: THREE.Texture, a: THREE.WebGLRenderTarget, z: THREE.WebGLRenderTarget, first: number): void => {
      b.tIn!.value = src; b.uFirst!.value = first; b.uStep!.value.set(1 / a.width, 0); go(this.blur, a);
      b.tIn!.value = a.texture; b.uFirst!.value = 0; b.uStep!.value.set(0, 1 / a.height); go(this.blur, z);
    };
    soft(this.scene.textures[0]!, S[0]!, S[1]!, 1); soft(S[1]!.texture, S[2]!, S[3]!, 0);
    const f = this.final.uniforms;
    f.tColor!.value = this.scene.textures[0]; f.tGuide!.value = this.scene.textures[1]; f.tDepth!.value = this.scene.depthTexture; f.tSoft0!.value = S[1]!.texture; f.tSoft1!.value = S[3]!.texture;
    f.uPx!.value.set(1 / this.w, 1 / this.h); f.uUnit!.value = this.scale;
    go(this.final, null);
  }

  dispose(): void { this.scene?.dispose(); this.scene?.depthTexture?.dispose(); this.soft.forEach((t) => t.dispose()); this.blur.dispose(); this.final.dispose(); this.quad.geometry.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss(); }
}
