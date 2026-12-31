import * as THREE from 'three';
import { shared } from '../paint/materials';

/**
 * Who's that, a hundred and fifty metres off? A rival's car is seven pixels wide there. So past some forty metres their lamps are painted
 * a little larger than life: the pattern of their own tail lamps, and one lamp nobody else carries. Each stays where it's bolted on, is never
 * more than a third of the car across, and shrinks as they draw away. In fog the lamps arrive before the car does.
 */
const enum Form { Round, Bar, Star, Keys }
/** Beats: 0 steady, 1 a slow turning beacon, 2 and 3 a pair taking turns, 4 a bass line. Sizes in metres: w and h as built, `far` how wide it's painted from a hundred metres on. */
interface Lamp { at?: readonly number[]; color: readonly [number, number, number]; w: number; h: number; far: number; form: Form; beat?: number; /** Only from behind. */ back?: boolean }
const RED = [1.5, 0.1, 0.06] as const, AMBER = [1.75, 0.72, 0.1] as const, WHITE = [1.5, 1.4, 1.1] as const;

/** How each body's tail lamps look from far off: x as a share of the lamp's own place. */
const TAILS: Record<string, readonly [x: number, w: number, h: number, far: number, form: Form][]> = {
  hachi: [[1, 0.36, 0.18, 0.4, Form.Bar]], kitsune: [[1.15, 0.4, 0.14, 0.46, Form.Bar]], suisei: [[1, 0.2, 0.2, 0.34, Form.Round], [0.45, 0.16, 0.12, 0.26, Form.Bar]], raijin: [[1.15, 0.2, 0.2, 0.32, Form.Round], [0.6, 0.16, 0.16, 0.26, Form.Round]],
  hako: [[0.95, 0.12, 0.3, 0.24, Form.Bar]], shiro: [[0.75, 0.6, 0.08, 0.7, Form.Bar]], oukan: [[0.8, 0.5, 0.14, 0.56, Form.Bar]], kaku: [[1, 0.2, 0.2, 0.34, Form.Bar]],
};
/** The one lamp. Where it stands comes from the model: see signs() in scripts/midnight-wash/cars/extras.py. */
const OWN: Record<string, Omit<Lamp, 'at'>> = {
  aoi: { color: [1.55, 1.4, 1.0], w: 0.17, h: 0.2, far: 0.46, form: Form.Round }, nami: { color: [0.2, 0.5, 1.9], w: 0.17, h: 0.2, far: 0.46, form: Form.Round },
  rin: { color: WHITE, w: 0.15, h: 0.15, far: 0.46, form: Form.Round, back: true }, ran: { color: WHITE, w: 0.15, h: 0.15, far: 0.46, form: Form.Round, back: true },
  baku: { color: [0.8, 0.2, 1.9], w: 0.5, h: 0.05, far: 0.58, form: Form.Bar, beat: 4, back: true },
  amamiya: { color: [0.35, 1.4, 1.2], w: 0.38, h: 0.12, far: 0.54, form: Form.Round },
  koto: { color: WHITE, w: 0.56, h: 0.07, far: 0.58, form: Form.Keys, back: true },
  morita: { color: AMBER, w: 0.12, h: 0.12, far: 0.44, form: Form.Round },
  hoshino: { color: [0.95, 1.3, 1.9], w: 0.07, h: 0.07, far: 0.3, form: Form.Star },
  yagi: { color: AMBER, w: 0.15, h: 0.13, far: 0.48, form: Form.Round, beat: 1 },
  tetsu: { color: AMBER, w: 0.14, h: 0.12, far: 0.44, form: Form.Round, beat: 2 },
  kuroda: { color: [1.7, 1.0, 0.22], w: 0.36, h: 0.13, far: 0.56, form: Form.Bar },
  ogawa: { color: [1.7, 0.62, 0.08], w: 0.56, h: 0.15, far: 0.58, form: Form.Bar },
  shirakawa: { color: [1.3, 1.55, 1.9], w: 0.58, h: 0.03, far: 0.58, form: Form.Bar, back: true },
};

/** One draw, only while they're far enough off to need it. */
export class Signature {
  readonly mesh: THREE.Mesh; private geo = new THREE.InstancedBufferGeometry(); private mat: THREE.ShaderMaterial;
  constructor(who: string | undefined, body: string, tail: readonly number[], signs: readonly (readonly number[])[] | undefined) {
    const list: Lamp[] = [], own = who ? OWN[who] : undefined;
    for (const [x, w, h, far, form] of TAILS[body] ?? TAILS.hachi!) for (const s of [-1, 1]) list.push({ at: [tail[0]! * x * s, tail[1]!, tail[2]! + 0.02], color: RED, w, h, far, form, back: true });
    if (own) signs?.forEach((at, i) => { if (who !== 'baku' || i === 0) list.push({ ...own, at, beat: own.beat === 2 ? 2 + (i & 1) : own.beat }); });
    const n = list.length, at = new Float32Array(n * 4), color = new Float32Array(n * 4), size = new Float32Array(n * 4);
    list.forEach((l, i) => { at.set([l.at![0]!, l.at![1]!, l.at![2]!, l.form], i * 4); color.set([...l.color, l.back ? 1 : 0], i * 4); size.set([l.w, l.h, l.far, l.beat ?? 0], i * 4); });
    const g = this.geo; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('aColor', new THREE.InstancedBufferAttribute(color, 4)); g.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 4)); g.instanceCount = n;
    this.mat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { ...shared, uBrake: { value: 0 } },
      vertexShader: /* glsl */ `
in vec4 aAt, aColor, aSize; uniform float uTall, uTime, uFog, uHazeDensity, uElectric, uBrake; out vec2 vQ, vHalf; out vec3 vC; flat out int vForm;
void main() {
  vec3 mid = (modelMatrix * vec4(0.0, 0.7, 0.0, 1.0)).xyz, to = cameraPosition - mid; float d = length(to), far = smoothstep(26.0, 70.0, d);
  float mpp = d * 2.0 / (projectionMatrix[1][1] * uTall), k = uTall / 720.0, behind = dot(normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0)), to / d);
  float t = uTime, beat = aSize.w < 0.5 ? 1.0 : aSize.w < 1.5 ? 0.3 + pow(max(0.0, cos(t * 2.6)), 4.0) * 1.2 : aSize.w < 3.5 ? 0.22 + 1.0 * step(0.5, fract(t * 1.25 + (aSize.w - 2.0) * 0.5)) : 0.55 + 0.6 * exp(-fract(t * 2.05) * 3.5);
  float power = far * uElectric * beat * (aColor.a > 0.5 ? smoothstep(0.05, 0.4, behind) * (aColor.r > 1.6 && aColor.g < 0.2 ? 1.0 + 0.8 * uBrake : 1.0) : 1.0) * exp(-d * uHazeDensity * 0.35);
  vHalf = aSize.xy * 0.5; vHalf *= mix(1.0, aSize.z / aSize.x, smoothstep(35.0, 100.0, d)); vHalf.y = max(vHalf.y, min(0.7 * k * mpp, vHalf.x)); // at least a pixel and a half deep
  float halo = max(vHalf.y * 0.8, 1.3 * k * mpp) * (1.0 + 0.6 * uFog); vForm = int(aAt.w + 0.5); vC = aColor.rgb * power * (aColor.g > 0.15 ? 1.0 + 0.4 * smoothstep(60.0, 150.0, d) : 1.0);
  vec4 v = viewMatrix * modelMatrix * vec4(aAt.xyz, 1.0); v.xyz *= 1.0 - 1.2 / d; // in front of its own bodywork
  vec2 ext = vHalf + halo; vQ = position.xy * ext / halo; vHalf /= halo; v.xy += position.xy * ext;
  gl_Position = power < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * v; }`,
      fragmentShader: /* glsl */ `
precision highp float; in vec2 vQ, vHalf; in vec3 vC; flat in int vForm; uniform float uFog;
layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oGuide;
void main() {
  // vQ and vHalf are in widths of the halo: d is how far outside the lamp we are, 0 at its edge and 1 where its light ends.
  float r = vForm == 1 || vForm == 3 ? min(vHalf.x, vHalf.y) * 0.7 : min(vHalf.x, vHalf.y); vec2 q = abs(vQ) - (vHalf - r); float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  if (vForm == 2) { vec2 p = abs(vQ) / vHalf; d = min(d + r * 0.62, (pow(p.x, 0.6) + pow(p.y, 0.6) - 1.0) * 0.3); }
  float w = max(fwidth(d), 1e-3), core = smoothstep(w * 0.7, -w * 0.7, d), halo = pow(clamp(1.0 - max(d, 0.0), 0.0, 1.0), 2.8);
  if (vForm == 3) core *= 0.35 + 0.65 * step(0.24, fract(vQ.x / vHalf.x * 2.5));
  float lit = clamp(max(vC.r, max(vC.g, vC.b)), 0.0, 1.0);
  oColor = vec4(vC * (core * 1.15 + halo * 0.2 * (1.0 + 0.5 * uFog)), lit * (core * 0.95 + halo * 0.08)); oGuide = vec4(0.0); }`,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; /* over the glow the tail lamps make in fog, which would drown it */ this.mesh.visible = false;
  }
  update(off: number, brake: number): void { this.mesh.visible = off > 24; this.mat.uniforms.uBrake!.value = brake; }
  dispose(): void { this.geo.dispose(); this.mat.dispose(); }
}
