import * as THREE from 'three';
import type { Leg } from '../../core/leg';
import { clamp, damp, lerp } from '../../core/rng';
import { OUT, shared } from '../../paint/materials';
import { Glows, K, Mesher } from '../../paint/mesher';
import type { Rgb } from '../../core/types';
import { nearLeg, nearS } from '../chunk';
import { RAIL_H, railOut, seaLevel, shoreOf } from './coast-shore';

/** Light in air and on water: laid over the picture, never dark. uShape 0: a streak along uv.x fading both ways; 1: a beam widening from uv.x = 0. */
const LIGHT_VERT = /* glsl */ `
uniform float uShape, uTurn; uniform vec3 uLen; out vec2 vQ; out float vFar, vShow; out vec3 vAt;
void main() {
  vQ = uv; vShow = 1.0; vec4 w = modelMatrix * vec4(position, 1.0);
  if (uShape > 0.5) { // a flat ribbon that keeps its face to you, swept round the tower
    float side = position.x < 0.0 ? -1.0 : 1.0, a = uTurn + (side < 0.0 ? 3.14159 : 0.0); vec3 o = modelMatrix[3].xyz, d = normalize(vec3(cos(a), 0.11, sin(a))), at = o + d * uv.x * uLen.x;
    vShow = smoothstep(0.05, 0.75, length(cross(d, normalize(cameraPosition - o)))); // edge on, there's nothing to see
    // Only a beam while you can see where it comes from: with the tower behind you it's just a pale smear along the horizon.
    vec4 tower = viewMatrix * vec4(o, 1.0); vShow *= smoothstep(-0.05, 0.35, -tower.z / length(tower.xyz));
    vec3 across = normalize(cross(d, cameraPosition - at) + vec3(0.0, 1e-3, 0.0)); w = vec4(at + across * (uv.y - 0.5) * mix(1.6, uLen.y, uv.x), 1.0);
  }
  vAt = w.xyz; vec4 v = viewMatrix * w; vFar = length(v.xyz); gl_Position = projectionMatrix * v;
}`;
const LIGHT_FRAG = /* glsl */ `precision highp float; in vec2 vQ; in float vFar, vShow; in vec3 vAt; uniform vec3 uColor; uniform float uShape, uElectric, uHazeDensity, uTime; uniform sampler2D tPaint;
${OUT}
void main() {
  float k; vec4 p = texture(tPaint, uShape > 0.5 ? vec2(vQ.x * 1.6 - uTime * 0.01, vQ.y * 0.4) : vec2(vAt.x + vAt.z, vAt.x - vAt.z) * 0.045 + vec2(0.0, uTime * 0.03));
  if (uShape > 0.5) { float e = 1.0 - abs(vQ.y - 0.5) * 2.0; k = vShow * 0.8 * smoothstep(70.0, 190.0, vFar) * smoothstep(0.0, 0.95, e + (p.r - 0.5) * 0.25) * pow(clamp(1.0 - vQ.x, 0.0, 1.0), 1.5) * (0.75 + 0.5 * p.g); }
  else { float e = smoothstep(0.0, 0.09, vQ.x) * smoothstep(1.0, 0.91, vQ.x); k = e * exp(-vQ.y * 2.6) * smoothstep(0.36 + vQ.y * 0.2, 0.5 + vQ.y * 0.2, p.r); }
  vec3 c = uColor * k * uElectric * exp(-vFar * uHazeDensity * 0.6); oColor = vec4(c, k * 0.25); oGuide = vec4(0.0);
}`;

/** Things on the coast that move by themselves: the little train on its causeway, and the lighthouse's beam. */
export class CoastLive {
  readonly root = new THREE.Group();
  private cars: THREE.Group[] = []; private bin: { dispose(): void }[] = [];
  private beam: THREE.Mesh; private turn = { value: 0 };
  private leg: Leg | null = null; private at = 0; private v = 26; private dir: 1 | -1 = 1; private beside = 0; private post = 0; private time = -1;
  constructor(paint: THREE.Material, glow: THREE.Material, quad: THREE.BufferGeometry) {
    for (let i = 0; i < 2; i++) { const g = railcar(paint, glow, quad, i, this.bin); this.cars.push(g); this.root.add(g); }
    const light = (shape: number, color: Rgb, len: [number, number]): THREE.ShaderMaterial => {
      const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: LIGHT_VERT, fragmentShader: LIGHT_FRAG,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
        uniforms: { uShape: { value: shape }, uColor: { value: new THREE.Vector3(...color) }, uLen: { value: new THREE.Vector3(len[0], len[1], 0) }, uTurn: this.turn, uElectric: shared.uElectric, uHazeDensity: shared.uHazeDensity, uTime: shared.uTime, tPaint: shared.tPaint } });
      this.bin.push(m); return m;
    };
    // The train's windows lying on the water, both sides of the causeway.
    const spill = new THREE.BufferGeometry(), flat = new THREE.PlaneGeometry(1, 1).toNonIndexed(), sides = [-1, 1].map((s) => flat.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(s * (3.4 + 6.5), 0.12 - RAIL_H, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 'YXZ')), new THREE.Vector3(18, -13, 1))));
    for (const n of ['position', 'uv']) spill.setAttribute(n, new THREE.Float32BufferAttribute(sides.flatMap((p) => [...(p.getAttribute(n).array as Float32Array)]), n === 'uv' ? 2 : 3));
    this.bin.push(spill); const pool = light(0, [0.95, 0.5, 0.2], [0, 0]); for (const car of this.cars) { const m = new THREE.Mesh(spill, pool); m.renderOrder = 4; car.add(m); }
    const g = new THREE.BufferGeometry(), N = 10, P: number[] = [], U: number[] = [];
    for (const s of [-1, 1]) for (let i = 0; i < N; i++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const) { P.push(s, 0, 0); U.push((i + a) / N, b); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); this.bin.push(g);
    this.beam = new THREE.Mesh(g, light(1, [0.62, 0.54, 0.36], [230, 15])); this.beam.frustumCulled = false; this.beam.renderOrder = 4; this.root.add(this.beam);
  }

  /** Call every frame with the road you're on. */
  frame(leg: Leg, s: number, speed: number): void {
    const now = shared.uTime.value, dt = this.time < 0 ? 0 : clamp(now - this.time, 0, 0.1); this.time = now;
    const on = nearLeg(leg, s, 'coast', 700, 700), mine = on ? nearS(on, leg, s) : 0;
    this.root.visible = !!on; if (!on) { this.leg = null; return; }
    if (on !== this.leg) {
      this.leg = on; this.dir = 1; this.beside = 0; this.post = 0; this.v = 26; this.at = Math.max(mine + 62, 300);
      const q = shoreOf(on).sights.find((l) => l.kind === 'light'); this.beam.visible = !!q;
      if (q) { const f = on.at(q.s), d = shoreOf(on).sea * (f.half + q.out); this.beam.position.set(f.x + Math.cos(f.heading) * d, seaLevel(on, q.s) + 18.6, f.z + Math.sin(f.heading) * d); }
    }
    this.turn.value = now * 0.42;
    // It keeps you company for a while when you draw level, then gets on with its night. Once it's far behind, another comes the other way.
    let gap = this.at - mine;
    // It keeps its appointments: at each village on its bend it's there beside you, lit up, the length of the place. Coming up to one it hangs back or hurries to be on time.
    const posts = shoreOf(on).posts; while (this.post < posts.length && mine > posts[this.post]! + 260) this.post++;
    const date = posts[this.post], due = date === undefined ? 1e9 : date - mine;
    if (due < 450 && (this.dir > 0 || gap < -40 || gap > 480)) {
      if (gap < -60 || gap > 520) { this.at = Math.min(on.length - 60, mine + clamp(due + 40, 300, 480)); gap = this.at - mine; } // out of sight either way: nobody sees it step
      this.dir = 1; this.beside = 0; this.v = damp(this.v, clamp(due > 60 ? speed * (1 - (gap - 100) / due) : speed + (100 - gap) * 0.25, 4, 62), 2.5, dt);
    }
    else if (this.dir > 0) { if (Math.abs(gap) < 75 && this.beside < 16) { this.beside += dt; this.v = damp(this.v, clamp(speed * 0.96, 20, 44), 1.6, dt); } else this.v = damp(this.v, 26, 3, dt); } else this.v = 26;
    this.at += this.v * this.dir * dt;
    if (gap < -320 && mine < on.length - 900 && due > 1500) { this.dir = -1; this.at = Math.min(on.length - 60, mine + 1000); this.beside = 99; }
    const sea = shoreOf(on).sea, L = 18.6;
    this.cars.forEach((g, i) => {
      const c = this.at - i * L * 1, a = this.place(on, c - 6, sea, A), b = this.place(on, c + 6, sea, B), ok = c > 20 && c < on.length - 20;
      g.visible = ok; if (!ok) return; g.children[g.children.length - 1]!.visible = Math.abs(gap) < 500; // its windows on the water
      g.position.set(lerp(a[0]!, b[0]!, 0.5), a[1]! + RAIL_H, lerp(a[2]!, b[2]!, 0.5)); g.rotation.set(0, Math.atan2(a[0]! - b[0]!, a[2]! - b[2]!), 0); g.updateMatrixWorld(true);
    });
  }
  private place(leg: Leg, s: number, sea: number, out: number[]): number[] { const f = leg.at(s), d = sea * (f.half + railOut(leg, s)); out[0] = f.x + Math.cos(f.heading) * d; out[1] = seaLevel(leg, s); out[2] = f.z + Math.sin(f.heading) * d; return out; }
  clear(): void { this.leg = null; this.time = -1; }
  dispose(): void { for (const b of this.bin) b.dispose(); }
}
const A = [0, 0, 0], B = [0, 0, 0];

/** One carriage of a country railcar, nose towards -Z, standing on the rail head. */
function railcar(paint: THREE.Material, glow: THREE.Material, quad: THREE.BufferGeometry, index: number, bin: { dispose(): void }[]): THREE.Group {
  const m = new Mesher(new THREE.Vector3()), W = 1.4, H = 3.5, F = 0.95, L = 8.9, g = new THREE.Group(), lamps = new Glows(new THREE.Vector3());
  const body = { color: [0.66, 0.6, 0.46] as Rgb, kind: K.RAILCAR, seed: 0.2, glow: 0.9 };
  m.near(0, 99, 0).use(body);
  m.quad([W, F, L], [W, F, -L], [W, H, -L], [W, H, L], { uv: [0, 0, 17.8, H - F] }); m.quad([-W, F, -L], [-W, F, L], [-W, H, L], [-W, H, -L], { uv: [0, 0, 17.8, H - F] });
  m.use({ color: [0.66, 0.6, 0.46], kind: K.RAILCAR, seed: 0.6, glow: 0.9 });
  m.quad([-W, F, L], [W, F, L], [W, H, L], [-W, H, L], { uv: [20, 0, 22.8, H - F] }); m.quad([W, F, -L], [-W, F, -L], [-W, H, -L], [W, H, -L], { uv: [20, 0, 22.8, H - F] });
  m.use({ color: [0.24, 0.25, 0.3], kind: K.METAL, seed: 0.4 });
  const R = [[-W, H], [-W * 0.8, H + 0.26], [0, H + 0.4], [W * 0.8, H + 0.26], [W, H]] as const;
  for (let i = 0; i < 4; i++) { const a = R[i]!, b = R[i + 1]!; m.quad([a[0], a[1], L], [b[0], b[1], L], [b[0], b[1], -L], [a[0], a[1], -L]); }
  for (const z of [-L, L]) m.quad([-W, H, z], [W, H, z], [W * 0.7, H + 0.3, z], [-W * 0.7, H + 0.3, z]);
  for (const z of [-4.5, 0, 4.5]) m.box(0, H + 0.36, z, 0, 0.9, 0.24, 1.4);
  m.use({ color: [0.05, 0.05, 0.07], kind: K.METAL, seed: 0.8 }); m.box(0, 0.35, 0, 0, 2.3, 0.6, 16.6);
  for (const z of [-6, 6]) for (const x of [-0.6, 0.6]) for (const k of [-0.95, 0.95]) m.box(x, 0, z + k, 0, 0.12, 0.78, 0.78);
  if (index === 0) { m.use({ color: [1, 0.9, 0.7], kind: K.PLAIN, glow: 1 }); for (const x of [-0.85, 0.85]) { m.box(x, 1.35, -L - 0.03, 0, 0.26, 0.26, 0.06); lamps.add([x, 1.48, -L - 0.2], [1, 0.8, 0.5], 1.5, 1); } } else { m.use({ color: [1, 0.08, 0.04], kind: K.PLAIN, glow: 1 }); for (const x of [-0.95, 0.95]) { m.box(x, 1.35, L + 0.03, 0, 0.2, 0.2, 0.06); lamps.add([x, 1.45, L + 0.2], [1, 0.12, 0.06], 0.8, 1); } }
  for (let z = -7; z <= 7; z += 3.5) for (const x of [-1, 1]) lamps.add([x * 1.7, 2.6, z], [0.4, 0.23, 0.1], 2.6, 0.4);
  const geo = m.build(); bin.push(geo); g.add(new THREE.Mesh(geo, paint));
  const lg = new THREE.InstancedBufferGeometry(); lg.index = quad.index; lg.setAttribute('position', quad.getAttribute('position')); bin.push(lg);
  lg.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(lamps.at), 3)); lg.setAttribute('aColor', new THREE.InstancedBufferAttribute(new Float32Array(lamps.color), 3)); lg.setAttribute('aSize', new THREE.InstancedBufferAttribute(new Float32Array(lamps.size), 2));
  lg.instanceCount = lamps.size.length / 2; lg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 14);
  const l = new THREE.Mesh(lg, glow); l.renderOrder = 5; g.add(l);
  return g;
}
