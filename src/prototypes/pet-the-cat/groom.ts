/**
 * The state of the coat, held in a texture laid out over the skin: which way each patch of fur
 * has been pushed and how flat it's been pressed. Fingers stamp into it; the fur slowly springs
 * back. Distances are measured on the posed cat, so texture seams don't matter.
 */
import {
  BufferGeometry, HalfFloatType, LinearFilter, Mesh, OrthographicCamera, RawShaderMaterial, RGBAFormat, GLSL3, NoBlending,
  Scene, Vector3, WebGLRenderTarget, type WebGLRenderer, BufferAttribute,
} from 'three';
import { TEX_W, type Skin } from './skin';

export interface Stroke {
  from: Vector3;
  to: Vector3;
  normal: Vector3;
  /** Unit direction of travel, or zero for a pat. */
  dir: Vector3;
  radius: number;
  strength: number;
  press: number;
}

const VERT = /* glsl */ `
  precision highp float; precision highp int;
  in vec2 uv; in float weld;
  uniform highp sampler2D uPos, uFrame;
  out vec2 vUv; out vec3 vP, vN, vT;
  vec3 oct(vec2 e) {
    vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y));
    if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0);
    return normalize(v);
  }
  void main() {
    int i = int(weld + 0.5); ivec2 c = ivec2(i % ${TEX_W}, i / ${TEX_W});
    vP = texelFetch(uPos, c, 0).xyz; vec4 f = texelFetch(uFrame, c, 0);
    vN = oct(f.xy); vT = oct(f.zw); vUv = uv;
    gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
  }`;

const FRAG = /* glsl */ `
  precision highp float;
  in vec2 vUv; in vec3 vP, vN, vT;
  uniform sampler2D uPrev;
  uniform vec3 uA, uB, uNormal, uDir;
  uniform vec4 uHand;   // radius, strength, press, dt
  out vec4 o;
  void main() {
    vec4 s = texture(uPrev, vUv);
    vec2 g = s.xy;
    float dt = uHand.w;
    // big disturbances spring back quickly, the last of it lingers for a while
    g *= exp(-dt * mix(0.05, 0.42, smoothstep(0.1, 1.6, length(g))));
    float flatness = s.z * exp(-dt * (s.z > 0.0 ? 1.7 : 0.8));
    if (uHand.y > 0.0) {
      vec3 n = normalize(vN), t = normalize(vT - n * dot(vT, n)), b = cross(n, t);
      vec3 ab = uB - uA, ap = vP - uA;
      float k = clamp(dot(ap, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
      vec3 d3 = ap - ab * k;
      float d = length(d3);
      float facing = smoothstep(-0.15, 0.35, dot(n, uNormal));
      float w = smoothstep(1.0, 0.30, d / uHand.x) * facing;
      if (w > 0.0) {
        vec2 dir = vec2(dot(uDir, t), dot(uDir, b));
        // fur parts around the finger as well as following it
        vec3 away = d3 - n * dot(d3, n);
        vec2 part = vec2(dot(away, t), dot(away, b)) / uHand.x;
        vec2 want = dir * 1.45 + part * 0.5 - vec2(1.0, 0.0) * step(0.01, dot(uDir, uDir));
        want = mix(part * 1.1, want, step(0.01, dot(uDir, uDir)));
        g = mix(g, want, clamp(w * uHand.y, 0.0, 1.0));
        flatness = max(flatness, w * uHand.z);
      }
      // a little wave of fur stands up ahead of the fingertip and along its sides
      if (dot(uDir, uDir) > 0.01) {
        vec3 ahead = vP - uB;
        float r = d / uHand.x, wave = smoothstep(0.62, 0.95, r) * smoothstep(1.75, 1.1, r) * facing;
        wave *= 0.45 + 0.55 * smoothstep(-0.2, 0.9, dot(ahead, uDir) / uHand.x);
        flatness = mix(flatness, -0.95, wave * min(1.0, uHand.y * 1.2) * 0.7);
      }
    }
    o = vec4(g, flatness, 1.0);
  }`;

const FILL = /* glsl */ `
  precision highp float;
  uniform sampler2D uPrev; uniform vec2 uTexel;
  out vec4 o;
  void main() {
    // bleed values just past the edge of each patch so filtering never sees the gap
    vec2 uv = gl_FragCoord.xy * uTexel;
    vec4 s = vec4(0.0); float n = 0.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec4 q = texture(uPrev, uv + vec2(x, y) * uTexel);
      if (q.a > 0.5) { s += q; n += 1.0; }
    }
    o = n > 0.0 ? vec4(s.xyz / n, 0.0) : vec4(0.0);
  }`;

export class Groom {
  private a: WebGLRenderTarget;
  private b: WebGLRenderTarget;
  private scene = new Scene();
  private cam = new OrthographicCamera();
  private mat: RawShaderMaterial;
  private fill: RawShaderMaterial;
  private quad: Mesh;
  private mesh: Mesh;

  constructor(skin: Skin, geometry: BufferGeometry, aspect: number, size = 512) {
    const make = () =>
      new WebGLRenderTarget(size, Math.round(size / aspect), {
        type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false,
      });
    this.a = make();
    this.b = make();
    const common = { glslVersion: GLSL3, depthTest: false, depthWrite: false, blending: NoBlending };
    this.fill = new RawShaderMaterial({
      ...common, vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FILL,
      uniforms: { uPrev: { value: null }, uTexel: { value: [1 / this.a.width, 1 / this.a.height] } },
    });
    this.mat = new RawShaderMaterial({
      ...common, vertexShader: VERT, fragmentShader: FRAG, side: 2,
      uniforms: {
        uPrev: { value: null }, uPos: { value: skin.posTex }, uFrame: { value: skin.frameTex },
        uA: { value: new Vector3() }, uB: { value: new Vector3() }, uNormal: { value: new Vector3() }, uDir: { value: new Vector3() },
        uHand: { value: [1, 0, 0, 0] },
      },
    });
    const tri = new BufferGeometry();
    tri.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.quad = new Mesh(tri, this.fill);
    this.mesh = new Mesh(geometry, this.mat);
    this.quad.frustumCulled = this.mesh.frustumCulled = false;
    this.quad.renderOrder = 0;
    this.mesh.renderOrder = 1;
    this.scene.add(this.quad, this.mesh);
  }

  get texture() {
    return this.a.texture;
  }

  step(gl: WebGLRenderer, dt: number, s: Stroke | null) {
    const u = this.mat.uniforms;
    u.uPrev.value = this.fill.uniforms.uPrev.value = this.a.texture;
    u.uHand.value = s ? [s.radius, s.strength, s.press, dt] : [1, 0, 0, dt];
    if (s) {
      u.uA.value.copy(s.from);
      u.uB.value.copy(s.to);
      u.uNormal.value.copy(s.normal);
      u.uDir.value.copy(s.dir);
    }
    const prev = gl.getRenderTarget();
    gl.setRenderTarget(this.b);
    gl.render(this.scene, this.cam);
    gl.setRenderTarget(prev);
    [this.a, this.b] = [this.b, this.a];
  }

  /** Fresh cat, tidy coat. */
  reset(gl: WebGLRenderer) {
    const prev = gl.getRenderTarget();
    for (const t of [this.a, this.b]) {
      gl.setRenderTarget(t);
      gl.clear();
    }
    gl.setRenderTarget(prev);
  }

  dispose() {
    this.a.dispose();
    this.b.dispose();
    this.mat.dispose();
    this.fill.dispose();
    this.quad.geometry.dispose();
  }
}
