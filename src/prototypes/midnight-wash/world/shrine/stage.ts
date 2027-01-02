import * as THREE from 'three';
import muralUrl from '../../assets/mural.webp?url';
import type { CarModel } from '../../cars/cars';
import { clamp, Rng, smooth } from '../../core/rng';
import { NOISE, shared, worldMaterial } from '../../paint/materials';
import { K, Mesher } from '../../paint/mesher';
import { BOX } from '../parking/shrine';
import { S } from '../parking/kit';
import { DOOR, T, type Visit } from './visit';

const SLATS = 34, HEAP = 64, MOST = 12;
/** Paint laid over what's there, with no lines of its own. Light bleeds into what's round it (that's what the picture's alpha says); paper doesn't. */
const over = (uniforms: Record<string, THREE.IUniform>, vertexShader: string, fragmentShader: string, bleeds = true): THREE.ShaderMaterial => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...shared, ...uniforms }, vertexShader, fragmentShader, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: bleeds ? THREE.OneFactor : THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
const PLAIN_VERT = /* glsl */ `out vec2 vQ; out vec3 vW; void main() { vQ = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const OUTS = /* glsl */ `precision highp float; layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oGuide; uniform float uTime, uGlare, uGap, uMirror;`;

/** Everything at the shrine that moves: the door with its mural, what shines behind it, the bell, your charms in the air, and the petals when it's yours. It only ever shows what a Visit says. */
export class Stage {
  readonly root = new THREE.Group();
  private own: { dispose(): void }[] = []; private door: THREE.BufferGeometry; private paint: THREE.ShaderMaterial; private sheet: THREE.Mesh; private fog: THREE.Mesh[] = []; private spill: THREE.Mesh; private bell = new THREE.Group(); private ring = 0; private rung = 0;
  private charms: THREE.InstancedMesh; private petals: THREE.Mesh; private glare = { value: 0 }; private gap = { value: 0 }; private since = { value: -1 }; private flare = { value: 0 }; private flares: THREE.Mesh[]; private mural = { value: blank() as THREE.Texture }; private gone = false;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private s = new THREE.Vector3(); private e = new THREE.Euler(); private from = new THREE.Vector3(-4, 1.1, -3);

  constructor(charm: HTMLCanvasElement) {
    const own = <X extends { dispose(): void }>(x: X): X => { this.own.push(x); return x; }, U = { uGlare: this.glare, uGap: this.gap }, Z = DOOR.z, W = DOOR.w, H = DOOR.h;
    // The mural takes the place of the road signs in a paint of its own, so the door is lit, hazed and brushed like everything else.
    this.paint = own(worldMaterial()); this.paint.uniforms = { ...shared, tSigns: this.mural };
    const loader = new THREE.TextureLoader(); loader.load(muralUrl, (t) => { if (this.gone) { t.dispose(); return; } t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; own(t); this.mural.value.dispose(); this.mural.value = t; });
    this.door = own(slats()); const door = new THREE.Mesh(this.door, this.paint); door.frustumCulled = false;
    // Behind it there's nothing but light. What's in there is only made out once it has died down, and it's empty by then: a room worked out behind the glass of the doorway, with a round paper window at the far end.
    this.sheet = new THREE.Mesh(own(new THREE.PlaneGeometry(W, H)), own(new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...shared, ...U }, vertexShader: PLAIN_VERT, fragmentShader: `${OUTS} in vec2 vQ; in vec3 vW; ${NOISE}
const vec3 LO = vec3(-3.3, 0.0, ${(Z - 7.6).toFixed(1)}), HI = vec3(3.3, 3.9, ${(Z - 0.1).toFixed(1)}), LAMP = vec3(0.0, 2.05, ${(Z - 7.5).toFixed(1)});
void main() {
  vec3 d = normalize(vW - cameraPosition), a = (LO - vW) / d, b = (HI - vW) / d, m = max(a, b); float t = min(m.x, min(m.y, m.z)); vec3 p = vW + d * t, n = t == m.x ? vec3(-sign(d.x), 0, 0) : t == m.y ? vec3(0, -sign(d.y), 0) : vec3(0, 0, 1);
  vec2 q = n.x != 0.0 ? p.zy : n.y != 0.0 ? p.xz : p.xy; float w = fbm(q * 1.7 + 4.0), far = length(p - LAMP), near = 1.0 / (1.0 + far * far * 0.075); vec3 pig = vec3(0.62, 0.36, 0.17);
  if (n.x != 0.0) { float e = abs(fract(p.z / 1.5) - 0.5); pig = mix(vec3(0.66, 0.17, 0.08), pig, smoothstep(0.11, 0.13, e)) * (p.y < 1.1 ? 0.6 : 1.0); pig *= 0.75 + 0.25 * smoothstep(0.0, 0.03, abs(p.y - 1.1)); }
  else if (n.y > 0.0) pig = vec3(0.5, 0.27, 0.13) * (0.8 + 0.2 * step(0.06, fract(p.x / 0.55))); else if (n.y < 0.0) pig = mix(vec3(0.2, 0.08, 0.05), vec3(0.34, 0.17, 0.09), smoothstep(0.16, 0.19, abs(fract(p.z / 1.5) - 0.5)));
  vec3 c = pig * (0.16 + 2.5 * near * max(0.35, dot(n, normalize(LAMP + vec3(0, 0, 0.6) - p)) * 0.8 + 0.3)) * vec3(1.0, 0.8, 0.52) * (0.86 + 0.3 * w);
  if (n.z > 0.0) { vec2 r = p.xy - LAMP.xy; float o = length(r), bars = min(abs(fract(r.x / 0.52 + 0.5) - 0.5), abs(fract(r.y / 0.52 + 0.5) - 0.5)), on = smoothstep(1.34, 1.3, o); c = mix(c, vec3(0.3, 0.07, 0.04), smoothstep(1.5, 1.46, o)); c = mix(c, mix(vec3(1.5, 1.14, 0.68), vec3(1.3, 0.74, 0.3), o / 1.3) * (0.9 + 0.2 * w) * mix(0.5, 1.0, smoothstep(0.03, 0.06, bars)), on); c += vec3(1.0, 0.5, 0.18) * 0.3 * exp(-max(0.0, o - 1.3) * 1.6) * (1.0 - on); }
  if (n.y > 0.0) c += vec3(1.0, 0.62, 0.28) * 0.5 * exp(-abs(p.x) * 1.3) * smoothstep(HI.z, LO.z, p.z) * (0.7 + 0.5 * w);
  vec2 g = (vQ - vec2(0.5, 0.36)) * vec2(1.35, 1.0); float f = fbm(vQ * vec2(5.0, 3.0) + vec2(uTime * 0.25, -uTime * 0.4)), r = length(g) + (f - 0.5) * 0.34, k = uGlare, ray = vnoise(vec2(atan(g.y + 0.22, g.x) * 7.0, uTime * 0.5));
  float e = r + 0.2 * (ray - 0.5); vec3 L = mix(mix(vec3(1.5, 1.4, 1.1), vec3(1.34, 0.8, 0.34), smoothstep(0.06, 0.34, e)), vec3(0.98, 0.34, 0.14), smoothstep(0.3, 0.72, e));
  c = mix(c * smoothstep(0.0, 0.3, k), L * smoothstep(0.0, 0.5, k), smoothstep(0.44, 0.8, k)); if (uMirror > 1.5) c = min(c, 2.2);
  oColor = vec4(c, 0.5 * k * k); oGuide = vec4(0.5, 0.5, 0.31, 0.5); }` })));
    this.sheet.position.set(0, H / 2, Z - 0.13); this.sheet.frustumCulled = false;
    // The glow hangs in the air before the door, in a few sheets one behind the other, so a car comes through it instead of out of a wall.
    const haze = own(over(U, PLAIN_VERT, `${OUTS} in vec2 vQ; in vec3 vW; ${NOISE}
void main() { float out_ = vW.z - (${Z.toFixed(1)}), x = vW.x / (${(W / 2).toFixed(2)} + out_ * 0.34), y = vW.y / (uGap * (1.0 + 0.05 * out_) + 0.05 + out_ * 0.16), n = fbm(vec2(vW.x * 0.7 + out_ * 3.0, vW.y * 0.8 - uTime * 0.5));
  float a = smoothstep(1.06, 0.45, abs(x) + (n - 0.5) * 0.35) * smoothstep(1.12, 0.3, y + (n - 0.5) * 0.3) * smoothstep(0.02, 0.1, uGap); a *= uGlare * uGlare * mix(0.4, 1.0, smoothstep(0.45, 0.8, uGlare)) * mix(0.24, 0.1, clamp(out_ / 3.4, 0.0, 1.0)) * (0.75 + 0.5 * n); if (uMirror > 1.5) a *= 0.5;
  vec3 c = mix(vec3(1.0, 0.62, 0.26), vec3(1.0, 0.94, 0.76), a) * 1.25; oColor = vec4(c * a, a * 0.8); oGuide = vec4(0.0); }`));
    const plane = own(new THREE.PlaneGeometry(1, 1)); for (const o of [0.35, 0.95, 1.7, 2.6]) { const f = new THREE.Mesh(plane, haze); f.scale.set(W + 1 + o * 2, H + 1.4, 1); f.position.set(0, (H + 1.4) / 2, Z + o); f.renderOrder = 6; f.frustumCulled = false; this.fog.push(f); }
    // And runs out over the wet ground, as far as the gap lets it.
    this.spill = new THREE.Mesh(own(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), own(over(U, PLAIN_VERT, `${OUTS} in vec2 vQ; in vec3 vW; ${NOISE}
void main() { float d = vW.z - (${Z.toFixed(1)}), far = 1.6 + uGap * 3.3, x = abs(vW.x) / (${(W / 2).toFixed(2)} + d * 0.3), n = fbm(vW.xz * vec2(0.9, 0.35) + 3.0);
  float a = smoothstep(1.08, 0.62, x + (n - 0.5) * 0.36) * smoothstep(far, 0.0, d + (n - 0.5) * 1.6) * smoothstep(0.02, 0.1, uGap) * uGlare * (0.6 + 0.3 * n); oColor = vec4(mix(vec3(0.95, 0.42, 0.2), vec3(1.0, 0.82, 0.5), a) * a * 0.72, a * 0.6); oGuide = vec4(0.0); }`))); this.spill.scale.set(17, 1, 17); this.spill.position.set(0, 0.03, Z + 8.5 - 0.1); this.spill.renderOrder = 4; this.spill.frustumCulled = false;
    // The bell over the box, on a rope in red and white.
    { const g = new Mesher(new THREE.Vector3()); g.near(S(BOX.x), BOX.z, 2); const turn = (pts: number[][], n: number): void => { for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < n; j++) { const a = (j / n) * 6.2832, b = ((j + 1) / n) * 6.2832, [h0, r0] = pts[i]!, [h1, r1] = pts[i + 1]!, at = (h: number, r: number, t: number): [number, number, number] => [Math.cos(t) * r, h, -Math.sin(t) * r]; g.quad(at(h0!, r0!, a), at(h0!, r0!, b), at(h1!, r1!, b), at(h1!, r1!, a)); } };
      for (let i = 0; i < 12; i++) { g.use({ color: i % 2 ? [0.84, 0.8, 0.72] : [0.62, 0.07, 0.045], kind: K.PLASTER, seed: 0.3 + i * 0.05 }); turn([[-0.55 - i * 0.17, 0.052], [-0.38 - i * 0.17, 0.06]], 8); }
      g.use({ color: [0.62, 0.07, 0.045], kind: K.PLASTER, seed: 0.2 }); turn([[-2.95, 0.11], [-2.5, 0.06]], 9); g.use({ color: [0.86, 0.56, 0.16], kind: K.METAL, glow: 0.14, seed: 0.5 }); turn([[-0.4, 0.02], [-0.38, 0.13], [-0.25, 0.2], [-0.12, 0.16], [-0.02, 0.05], [0.06, 0.03]], 14);
      const mesh = new THREE.Mesh(own(g.build()), own(worldMaterial())); mesh.frustumCulled = false; this.bell.add(mesh); this.bell.position.set(BOX.x, 4.62, BOX.z - 0.05); }
    // Two headlamps, straight at you: all you get to see of it at first.
    this.flares = [0, 1].map(() => { const f = new THREE.Mesh(plane, own(over({ uFlare: this.flare }, `out vec2 vQ; void main() { vQ = uv * 2.0 - 1.0; vec4 e = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); e.xy += position.xy * length(modelMatrix[0].xyz); e.z += 0.4; gl_Position = projectionMatrix * e; }`, `${OUTS} in vec2 vQ; uniform float uFlare; void main() { float r = length(vQ), edge = smoothstep(1.0, 0.25, r), core = exp(-r * r * 90.0), ring = exp(-pow((r - 0.34) * 16.0, 2.0)) * 0.1, a = 0.0; for (int i = 0; i < 3; i++) { float t = float(i) * 1.047 + 0.26; vec2 d = vec2(cos(t), sin(t)); a += exp(-abs(dot(vQ, d)) * 42.0) * exp(-abs(dot(vQ, vec2(-d.y, d.x))) * (i == 0 ? 2.6 : 5.0)); }
  float k = clamp((core * 1.6 + exp(-r * 7.0) * 0.55 + a * 0.62 + ring) * edge * uFlare, 0.0, 1.0); oColor = vec4(mix(vec3(1.0, 0.86, 0.62), vec3(1.25, 1.22, 1.12), k) * k, k * 0.9); oGuide = vec4(0.0); }`))); f.renderOrder = 9; f.frustumCulled = false; f.layers.set(1); this.root.add(f); return f; });
    // Your charms, one behind the other through the air.
    const map = own(new THREE.CanvasTexture(charm)); map.colorSpace = THREE.SRGBColorSpace;
    this.charms = new THREE.InstancedMesh(plane, own(over({ tCharm: { value: map } }, `out vec2 vQ; void main() { vQ = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`, `${OUTS} in vec2 vQ; uniform sampler2D tCharm; void main() { vec4 t = texture(tCharm, vQ); if (t.a < 0.02) discard; oColor = vec4(t.rgb * 1.15 * t.a, t.a); oGuide = vec4(0.0); }`, false)), MOST); this.own.push(this.charms); this.charms.frustumCulled = false; this.charms.renderOrder = 7;
    // Petals: each one's whole flight follows from when it began, so there's nothing to keep.
    { const g = own(new THREE.InstancedBufferGeometry()), r = new Rng(77), a = new Float32Array(HEAP * 4), c = new Float32Array(HEAP * 3); g.index = plane.index; g.setAttribute('position', plane.getAttribute('position')); for (let i = 0; i < HEAP; i++) { a.set([r.next(), r.next(), r.next(), r.next()], i * 4); c.set(r.pick([[1, 0.6, 0.62], [1, 0.72, 0.7], [1, 0.86, 0.8], [0.98, 0.66, 0.2], [0.86, 0.16, 0.1]]), i * 3); } g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 3));
      this.petals = new THREE.Mesh(g, own(over({ uSince: this.since }, /* glsl */ `in vec4 aR; in vec3 aC; out vec2 vQ; out vec3 vC; out float vA; uniform float uSince;
void main() { float t = max(0.0, uSince - aR.w * 0.25), drag = (1.0 - exp(-t * 2.1)) / 2.1, a = (aR.x - 0.5) * 2.3; vec3 v = vec3(sin(a) * (3.0 + 6.0 * aR.y), 1.4 + 5.2 * aR.z, 4.0 + cos(a) * 9.0 * aR.y); vec3 p = vec3((aR.x - 0.5) * 4.0, 0.9 + 1.6 * aR.z, ${(Z + 0.3).toFixed(1)}) + v * drag; p.y -= 0.62 * max(0.0, t - 0.35) * (0.8 + 0.4 * aR.w); p.x += sin(t * 1.7 + aR.w * 30.0) * 0.3 * min(1.0, t); p.z += cos(t * 1.3 + aR.x * 30.0) * 0.25 * min(1.0, t);
  vA = step(0.001, uSince - aR.w * 0.25) * smoothstep(0.02, 0.25, p.y); p.y = max(p.y, 0.03); float w = t * (2.0 + 4.0 * aR.y) + aR.x * 6.3, u = t * 3.1 + aR.z * 6.3; vec2 q = position.xy * (0.1 + 0.09 * aR.w); mat2 m = mat2(cos(w), sin(w), -sin(w), cos(w)); q = m * vec2(q.x * (0.35 + 0.65 * abs(cos(u))), q.y * 1.3); vec4 e = viewMatrix * vec4(p, 1.0); e.xy += q; vQ = position.xy * 2.0; vC = aC; gl_Position = projectionMatrix * e; }`,
      `${OUTS} in vec2 vQ; in vec3 vC; in float vA; void main() { float r = length(vec2(vQ.x * (1.25 + 0.5 * vQ.y), vQ.y)), a = smoothstep(1.0, 0.86, r) * vA; if (a < 0.02) discard; oColor = vec4(vC * (0.72 + 0.28 * r) * a, a); oGuide = vec4(0.0); }`, false))); this.petals.frustumCulled = false; this.petals.renderOrder = 8; }
    this.root.add(door, this.sheet, ...this.fog, this.spill, this.bell, this.charms, this.petals); for (const o of [this.charms, this.petals, ...this.fog, this.spill]) o.layers.set(1); this.move(null, null, null, 0);
  }

  /** Shows this moment of the visit. `you`: the car the charms fly out of. `them`: the one that comes. */
  move(V: Visit | null, you: CarModel | null, them: CarModel | null, dt: number): void {
    const t = V?.part === 'open' ? V.t : -1, up = V?.lift ?? 0, shake = V?.shake ?? 0, H = DOOR.h; this.glare.value = V?.glare ?? 0; this.gap.value = clamp(up, 0, H);
    // The shutter goes up into its box: each slat stays as it is, and those that are in the box aren't there.
    { const p = this.door.getAttribute('position') as THREE.BufferAttribute, rest = this.door.userData.rest as Float32Array, a = p.array as Float32Array, jx = shake * 0.016 * Math.sin(t * 71), jy = shake * 0.02 * Math.sin(t * 93); for (let i = 0; i < a.length; i += 3) { const y = rest[i + 1]! + up + jy; a[i] = rest[i]! + jx; a[i + 1] = Math.min(H, Math.max(0, y)); a[i + 2] = rest[i + 2]! + shake * 0.03 * Math.sin(y * 9 + t * 60); } p.needsUpdate = true; }
    const lit = this.glare.value > 0.01; for (const f of this.fog) f.visible = lit; this.spill.visible = lit; this.sheet.visible = up > 0.001;
    if (t >= T.bell && this.rung < T.bell) this.ring = 1; this.rung = t; this.ring *= Math.exp(-dt * 1.5); this.bell.rotation.set(this.ring * 0.1 * Math.sin(t * 11), 0, this.ring * 0.2 * Math.sin(t * 8.5) + 0.006 * Math.sin(shared.uTime.value * 0.9));
    this.since.value = t >= T.burst ? t - T.burst : -1; this.petals.visible = this.since.value >= 0 && this.since.value < 9;
    { const out = them && t >= 0 ? V!.lit : 0, k = (this.flare.value = out * (0.34 + 0.66 * (1 - smooth(T.burst + 0.1, T.burst + 0.7, t)) + 0.5 * Math.exp(-Math.max(0, t - T.flare) * 7)) * (1 - 0.72 * smooth(T.stop - 0.2, T.stop + 0.4, t))); for (let i = 0; i < 2; i++) { const f = this.flares[i]!; if (!(f.visible = k > 0.01)) continue; them!.root.localToWorld(f.position.copy(them!.points.head[i]!)); const deep = Math.max(0, DOOR.z + 0.12 - f.position.z); f.position.z += deep; /* the light comes through the light */ f.scale.setScalar(3.4 - 1.5 * smooth(0, 4, deep)); } }
    // From the driver's window, over the bonnet, into the box.
    const n = V && t >= 0 && t < 1.5 ? Math.min(MOST, V.paid) : 0; this.charms.visible = n > 0; this.charms.count = n; if (!n) return;
    if (you) you.root.localToWorld(this.from.set(0.7, 1.15, 0));
    for (let i = 0; i < n; i++) { const u = clamp((t - 0.02 - (i / n) * 0.62) / 0.5, 0, 1), k = u * u * (3 - 2 * u) * 0.5 + u * 0.5, side = Math.sin(i * 2.4) * 0.34 * Math.sin(u * Math.PI); this.p.copy(this.from).lerp(this.s.set(BOX.x + Math.sin(i * 5.1) * 0.3, BOX.y, BOX.z), k); this.p.y += Math.sin(k * Math.PI) * 2.4 + side; this.p.z += side; const size = 0.5 * smooth(0, 0.16, u) * (1 - smooth(0.93, 1, u)); this.e.set(0, 0, Math.sin(i * 1.7 + u * 7) * 0.55); this.q.setFromEuler(this.e); this.m.compose(this.p, this.q, this.s.set(size * 0.7, size, 1)); this.charms.setMatrixAt(i, this.m); }
    this.charms.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { this.gone = true; this.mural.value.dispose(); for (const o of this.own) o.dispose(); }
}

/** One grey dot, until the mural's here. */
const blank = (): THREE.DataTexture => { const t = new THREE.DataTexture(new Uint8Array([70, 78, 110, 255]), 1, 1); t.needsUpdate = true; return t; };
/** The shutter: slats that bulge, each with its strip of the mural. */
function slats(): THREE.BufferGeometry {
  const m = new Mesher(new THREE.Vector3()), W = DOOR.w / 2, H = DOOR.h, h = H / SLATS, Z = DOOR.z, cols = 8; m.use({ color: [1, 1, 1], kind: K.SIGN, glow: 0.17, seed: 0.5 });
  for (let i = 0; i < SLATS; i++) for (let j = 0; j < 3; j++) for (let c = 0; c < cols; c++) { const bulge = (k: number): number => Z + 0.035 * Math.sin((k / 3) * Math.PI), y0 = (i + j / 3) * h, y1 = (i + (j + 1) / 3) * h, x0 = -W + (c / cols) * W * 2, x1 = -W + ((c + 1) / cols) * W * 2; m.near(S((x0 + x1) / 2), Z, 1.5); m.quad([x0, y0, bulge(j)], [x1, y0, bulge(j)], [x1, y1, bulge(j + 1)], [x0, y1, bulge(j + 1)], { uv: [c / cols, y0 / H, (c + 1) / cols, y1 / H] }); }
  m.use({ color: [0.2, 0.21, 0.24], kind: K.METAL, seed: 0.2 }).near(S(0), Z, 0.1); m.quad([-W, 0, Z + 0.05], [W, 0, Z + 0.05], [W, 0.07, Z + 0.05], [-W, 0.07, Z + 0.05]); m.quad([-W, 0, Z + 0.05], [-W, 0, Z - 0.03], [W, 0, Z - 0.03], [W, 0, Z + 0.05]);
  const g = m.build(); g.userData.rest = (g.getAttribute('position').array as Float32Array).slice(); (g.getAttribute('position') as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage); return g;
}
