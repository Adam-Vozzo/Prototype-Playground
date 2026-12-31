import * as THREE from 'three';
import type { Leg } from '../core/leg';
import { NOISE, shared } from '../paint/materials';
import { fxUniforms, layer, PAINT_OUT } from './brush';
import { locate } from './sprites';

const N = 60, GAP = 1 / 50, ACROSS = 2;

/** One lamp's path through the last second. */
class Path {
  legs = new Array<Leg | null>(N).fill(null);
  /** s, d, h, power, age, stroke coordinate, sideways speed */
  v = new Float32Array(N * 7);
  head = 0; count = 0; since = 1; run = 0; seed = Math.random();
  push(leg: Leg, s: number, d: number, h: number, power: number, fling: number): void {
    this.head = (this.head + 1) % N; this.count = Math.min(N, this.count + 1);
    const o = this.head * 7, V = this.v; this.legs[this.head] = leg;
    V[o] = s; V[o + 1] = d; V[o + 2] = h; V[o + 3] = power; V[o + 4] = 0; V[o + 5] = this.run; V[o + 6] = fling;
  }
  clear(): void { this.count = 0; this.since = 1; }
}

/**
 * Tail lamps as wet red paint: a long exposure of where each lamp has been. The paint is dragged a little by the car it
 * came from (`hold`), so the car you follow leaves a whole second of its line inside the picture instead of a tenth.
 */
export class Trails {
  readonly mesh: THREE.Mesh;
  /** The car each ribbon belongs to (you, rival): where it stands and its right-hand side. */
  private at = [new THREE.Vector4(), new THREE.Vector4()]; private right = [new THREE.Vector3(), new THREE.Vector3()]; private up = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 0)];
  private paths: Path[]; private geo = new THREE.BufferGeometry();
  private pos: Float32Array; private info: Float32Array; private more: Float32Array; private index: Uint16Array;
  private nv = 0; private ni = 0;
  constructor(lamps: number) {
    this.paths = Array.from({ length: lamps }, () => new Path());
    const verts = lamps * 2 * (N + 1) * ACROSS;
    this.pos = new Float32Array(verts * 3); this.info = new Float32Array(verts * 4); this.more = new Float32Array(verts * 4); this.index = new Uint16Array(lamps * 2 * N * 6);
    const add = (name: string, a: Float32Array, n: number): void => { const b = new THREE.BufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute(name, b); };
    add('position', this.pos, 3); add('aU', this.info, 4); add('aP', this.more, 4);
    const ix = new THREE.BufferAttribute(this.index, 1); ix.setUsage(THREE.DynamicDrawUsage); this.geo.setIndex(ix);
    const m = layer('trails', true, /* glsl */ `
precision highp float; in vec4 aU; in vec4 aP; out vec4 vU; out vec4 vP; out float vNear; out vec3 vW; uniform float uHazeDensity;
void main() { vU = aU; vP = aP; vW = position; vec4 v = viewMatrix * vec4(position, 1.0); float d = length(v.xyz); vNear = smoothstep(0.8, 2.6, d) * exp(-d * uHazeDensity * 0.5); gl_Position = projectionMatrix * v; }`, /* glsl */ `
precision highp float; in vec4 vU; in vec4 vP; in float vNear; in vec3 vW; uniform float uElectric, uFrame, uWet; uniform mat4 projectionMatrix;
uniform vec4 uAt[2]; uniform vec3 uRight[2], uUp[2];
${NOISE}${PAINT_OUT}
/** The line leaves the lamps towards you, so it would cross the car's own back. Seen through the car it counts as lying on the road beyond: the car hides it. */
float behind(int c) {
  vec3 ray = vW - cameraPosition; float fall = dot(ray, uUp[c]), k = 1.0;
  if (fall < -1e-3) { float reach = dot(uAt[c].xyz - cameraPosition, uUp[c]) / fall, side = abs(dot(cameraPosition + ray * max(1.0, uAt[c].w / max(length(ray), 0.1)) - uAt[c].xyz, uRight[c])); if (side < 2.9) k = max(1.0, reach * 0.97); }
  float z = (viewMatrix * vec4(cameraPosition + ray * k, 1.0)).z; return 0.5 - 0.5 * (projectionMatrix[2][2] * z + projectionMatrix[3][2]) / z;
}
void main() {
  // vU: age 0–1, across -1…1, metres of stroke, 0 in the air / 1 lying on the road · vP: power, seed, warmth, whose
  gl_FragDepth = vU.w > 0.5 ? gl_FragCoord.z : behind(int(vP.w + 0.5));
  float u = vU.x, v = vU.y, p = vP.x, m = vU.z;
  if (vU.w > 0.5) { // its light smeared down the wet road
    float n = vnoise(vec2(v * 4.0 + vP.y * 40.0, m * 0.4)), a = smoothstep(1.0, 0.0, abs(v)) * (0.4 + 0.6 * n) * (1.0 - u) * (1.0 - u) * smoothstep(0.0, 0.05, u) * p * (0.2 - 0.1 * uWet) * vNear * uElectric;
    if (a < 0.006) discard; oColor = vec4(mix(vec3(0.95, 0.05, 0.09), vec3(1.0, 0.3, 0.08), vP.z) * a, a * 0.55); oGuide = vec4(0.0); return;
  }
  // A loaded brush: hairs that hold different amounts of paint, so the line parts into strands as it runs out.
  float hair = vnoise(vec2(v * 4.0 + vP.y * 40.0, m * 0.22)) * 0.55 + vnoise(vec2(v * 10.0 + vP.y * 90.0, m * 0.5)) * 0.45, wander = (vnoise(vec2(m * 0.9, vP.y * 70.0 + step(0.0, v) * 9.0)) - 0.5) * 0.5;
  float edge = 1.0 - abs(v) + wander - 0.1; if (edge < 0.0) discard;
  float left = 1.02 - u * 1.0 - abs(v) * 0.24, full = smoothstep(0.03, -0.03, (1.0 - hair) - left), pool = smoothstep(0.24, 0.06, edge);
  vec3 body = mix(mix(vec3(1.25, 0.085, 0.07), vec3(0.62, 0.02, 0.2), smoothstep(0.1, 0.8, u)), vec3(1.6, 0.26, 0.08), vP.z * (1.0 - u * 0.8));
  // The lamp itself burns through the middle for the first stretch.
  float core = smoothstep(0.0, 0.05, 0.34 - abs(v + (hair - 0.5) * 0.35) - u * 1.7);
  vec3 c = mix(body * mix(1.0, 0.66, pool), mix(vec3(2.1, 0.75, 0.45), vec3(2.4, 1.5, 0.7), vP.z), core);
  float a = max(full * mix(0.9, 0.5, u), 0.3 * (1.0 - u) * (1.0 - u)) * (1.0 - smoothstep(0.7, 1.0, u)) * smoothstep(0.08, 0.5, p) * smoothstep(0.0, 0.2, edge) * vNear * mix(0.3, 1.0, uElectric);
  if (a < 0.01) discard; oColor = vec4(c * a, a * mix(0.34, 0.85, core)); oGuide = vec4(0.0);
}`, { ...fxUniforms, uWet: shared.uWet, uAt: { value: this.at }, uRight: { value: this.right }, uUp: { value: this.up } });
    this.mesh = new THREE.Mesh(this.geo, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.visible = false;
  }

  begin(): void { this.nv = this.ni = 0; }
  /** Where car `i` stands this frame, so its own ribbons pass behind it. */
  car(i: number, leg: Leg, s: number, d: number, yaw: number, eye: THREE.Vector3): void {
    const a = locate(leg, s, d, 0), c = Math.cos(yaw), n = Math.sin(yaw); this.at[i]!.set(a.x, a.y, a.z, Math.hypot(a.x - eye.x, a.y - eye.y, a.z - eye.z));
    this.right[i]!.set(a.rx * c - a.fx * n, a.ry * c - a.fy * n, a.rz * c - a.fz * n); this.up[i]!.set(a.ry * a.fz - a.rz * a.fy, a.rz * a.fx - a.rx * a.fz, a.rx * a.fy - a.ry * a.fx); if (this.up[i]!.y < 0) this.up[i]!.negate(); this.up[i]!.normalize();
  }

  /** Draw one lamp's ribbon. `speed`: the car's, `hold`: how much of it the paint keeps, `life`: seconds until it's dry, `fling`: m/s it leaves the lamp sideways, `wash`: the least its light shows on the road. */
  lamp(i: number, leg: Leg, s: number, d: number, h: number, power: number, warm: number, speed: number, hold: number, life: number, width: number, fling: number, wash: number, eye: THREE.Vector3, dt: number): void {
    const p = this.paths[i]!, V = p.v; p.since += dt; p.run += speed * (1 - hold) * dt; const settle = Math.exp(-dt / 0.2);
    for (let k = 0; k < p.count; k++) { const o = ((p.head - k + N) % N) * 7; V[o]! += speed * hold * dt; V[o + 4]! += dt; V[o + 1]! += V[o + 6]! * dt; V[o + 6]! *= settle; V[o + 2]! += dt * 0.1; }
    while (p.count && V[((p.head - p.count + 1 + N) % N) * 7 + 4]! > life) p.count--;
    if (dt > 0 && p.since >= GAP) { p.since = Math.min(p.since - GAP, GAP); p.push(leg, s, d, h, power, fling); }
    if (p.count < 2) return; let most = power; for (let k = 0; k < p.count; k++) most = Math.max(most, V[((p.head - k + N) % N) * 7 + 3]!);
    for (let layer = most > 0.08 ? 0 : 1; layer < 2; layer++) {
      const from = this.nv; let px = 0, py = 0, pz = 0, ox = 0, oy = 0, oz = 0, rows = 0;
      for (let k = -1; k < p.count; k++) {
        const o = ((p.head - Math.max(k, 0) + N) % N) * 7, live = k < 0;
        const L = live ? leg : p.legs[(p.head - k + N) % N]!, age = live ? 0 : V[o + 4]! / life, pw = live ? power : V[o + 3]!;
        const at = locate(L, live ? s : V[o]!, live ? d : V[o + 1]!, layer ? 0.035 : live ? h : V[o + 2]!);
        const x = at.x, y = at.y, z = at.z; let wx: number, wy: number, wz: number;
        if (layer) { wx = at.rx; wy = at.ry; wz = at.rz; }
        else {
          // Turned to face you, like a brush stroke on the glass.
          let tx = live ? -at.fx : x - px, ty = live ? -at.fy : y - py, tz = live ? -at.fz : z - pz; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
          const ex = eye.x - x, ey = eye.y - y, ez = eye.z - z; wx = ty * ez - tz * ey; wy = tz * ex - tx * ez; wz = tx * ey - ty * ex; const m = Math.hypot(wx, wy, wz) || 1; wx /= m; wy /= m; wz /= m;
          // A brush can't flip over: turn it gradually, whichever way the line doubles back.
          if (rows > 0) { if (wx * ox + wy * oy + wz * oz < 0) { wx = -wx; wy = -wy; wz = -wz; } wx = ox * 0.6 + wx * 0.4; wy = oy * 0.6 + wy * 0.4; wz = oz * 0.6 + wz * 0.4; const e = Math.hypot(wx, wy, wz) || 1; wx /= e; wy /= e; wz /= e; }
          ox = wx; oy = wy; oz = wz;
        }
        // Pressed at the lamp, swelling, lifted at the end.
        const swell = Math.min(1, 0.38 + age * 4) * (1 - Math.max(0, age - 0.4) ** 1.5 * 1.6), near = Math.min(1, Math.hypot(eye.x - x, eye.y - y, eye.z - z) / 5);
        const w = (layer ? 0.34 : width) * (0.3 + 0.7 * Math.min(1, pw)) * Math.max(0.04, swell) * (layer ? 1 : near);
        px = x; py = y; pz = z;
        for (let e = -1; e <= 1; e += 2) {
          const q = this.nv++, a = q * 3, b = q * 4, M = this.more;
          this.pos[a] = x + wx * w * e; this.pos[a + 1] = y + wy * w * e; this.pos[a + 2] = z + wz * w * e;
          this.info[b] = age; this.info[b + 1] = e; this.info[b + 2] = live ? p.run : V[o + 5]!; this.info[b + 3] = layer; M[b] = layer ? Math.max(pw, wash) : pw; M[b + 1] = p.seed; M[b + 2] = warm; M[b + 3] = i >> 1;
        }
        rows++;
      }
      for (let r = 0; r < rows - 1; r++) { const a = from + r * 2, I = this.index; I[this.ni++] = a; I[this.ni++] = a + 1; I[this.ni++] = a + 3; I[this.ni++] = a; I[this.ni++] = a + 3; I[this.ni++] = a + 2; }
    }
  }
  /** Forget a car's line, e.g. when another takes its place. */
  drop(from: number, to: number): void { for (let i = from; i < to; i++) this.paths[i]!.clear(); }

  flush(): void {
    this.mesh.visible = this.ni > 0; this.geo.setDrawRange(0, this.ni); if (!this.ni) return;
    const up = (a: THREE.BufferAttribute, n: number): void => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
    const g = this.geo.attributes; up(g.position as THREE.BufferAttribute, this.nv); up(g.aU as THREE.BufferAttribute, this.nv); up(g.aP as THREE.BufferAttribute, this.nv); up(this.geo.index!, this.ni);
  }
  clear(): void { for (const p of this.paths) p.clear(); this.nv = this.ni = 0; this.mesh.visible = false; }
  dispose(): void { this.geo.dispose(); }
}
