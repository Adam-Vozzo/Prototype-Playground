import * as THREE from 'three';
import type { Leg } from '../core/leg';
import { clamp } from '../core/rng';
import { NOISE, shared } from '../paint/materials';
import { fxUniforms, layer, PAINT_OUT } from './brush';
import { IN, locateIn } from './sprites';

/** Where the brush was a moment ago: the last point, which way the stroke ran, which way the brush faced. In one array so nothing is allocated per point. */
const Z = new Float64Array(9);
const N = 60, GAP = 1 / 50, ACROSS = 2, HELD = 0.14;

/** Lines of air a frame, and points along each. */
const LINES = 20, BITS = 16;
/** Fill this in for `air`: s, d, h of each point, from the end it's blowing to. */
export const AIR = new Float64Array(BITS * 3);
export const AIR_POINTS = BITS;
const W = new Float64Array(BITS * 3);

/** One lamp's path through the last second. */
class Path {
  legs = new Array<Leg | null>(N).fill(null);
  /** s, d, h, power, age, stroke coordinate, sideways speed */
  v = new Float32Array(N * 7);
  head = 0; count = 0; since = 1; run = 0; throw = 0; seed = Math.random();
  /** Where the lamp was a frame ago, across and up, and on which road. */
  d = 0; h = 0; leg: Leg | null = null;
  push(leg: Leg, s: number, d: number, h: number, power: number, fling: number): void {
    this.head = (this.head + 1) % N; this.count = Math.min(N, this.count + 1);
    const o = this.head * 7, V = this.v; this.legs[this.head] = leg;
    V[o] = s; V[o + 1] = d; V[o + 2] = h; V[o + 3] = power; V[o + 4] = 0; V[o + 5] = this.run; V[o + 6] = fling;
  }
  clear(): void { this.count = 0; this.since = 1; this.throw = 0; this.leg = null; }
}

/**
 * Tail lamps as wet red paint: a long exposure of where each lamp has been. The paint is dragged a little by the car it
 * came from (`hold`), so the car you follow leaves a whole second of its line inside the picture instead of a tenth.
 */
export class Trails {
  readonly mesh: THREE.Mesh;
  private paths: Path[]; private geo = new THREE.BufferGeometry();
  private pos: Float32Array; private info: Float32Array; private more: Float32Array; private index: Uint16Array;
  private nv = 0; private ni = 0;
  constructor(lamps: number) {
    this.paths = Array.from({ length: lamps }, () => new Path());
    const verts = (lamps * 2 * (N + 1) + LINES * BITS) * ACROSS;
    this.pos = new Float32Array(verts * 3); this.info = new Float32Array(verts * 4); this.more = new Float32Array(verts * 4); this.index = new Uint16Array((lamps * 2 * N + LINES * (BITS - 1)) * 6);
    const add = (name: string, a: Float32Array, n: number): void => { const b = new THREE.BufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute(name, b); };
    add('position', this.pos, 3); add('aU', this.info, 4); add('aP', this.more, 4);
    const ix = new THREE.BufferAttribute(this.index, 1); ix.setUsage(THREE.DynamicDrawUsage); this.geo.setIndex(ix);
    const m = layer('trails', true, /* glsl */ `
precision highp float; in vec4 aU; in vec4 aP; out vec4 vU; out vec4 vP; out float vNear; uniform float uHazeDensity;
void main() { vU = aU; vP = aP; vec4 v = viewMatrix * vec4(position, 1.0); float d = length(v.xyz); vNear = smoothstep(0.8, 2.6, d) * exp(-d * uHazeDensity * 0.5); gl_Position = projectionMatrix * v;
  // It hangs in the air between the lamp and you, so it crosses the bumper: never send it behind the car, or it seems to start underneath.
  if (aU.w > 1.5) vNear = smoothstep(1.6, 3.6, d) * exp(-d * uHazeDensity * 0.5); else if (aU.w < 0.5) { float z = min(v.z + 0.45 - aU.w, -0.2); gl_Position.z = -(projectionMatrix[2][2] * z + projectionMatrix[3][2]) / z * gl_Position.w; }
}`, /* glsl */ `
precision highp float; in vec4 vU; in vec4 vP; in float vNear; uniform float uElectric, uWet;
${NOISE}${PAINT_OUT}
void main() {
  // vU: age 0–1, across -1…1, metres of stroke, 0–0.4 in the air, more the further from the lamp / 1 lying on the road, 2 a line of air · vP: power, seed, warmth, height
  float u = vU.x, v = vU.y, p = vP.x, m = vU.z;
  if (vU.w > 1.5) { // air, brushed on thin and dry: cool, so it's never taken for a lamp or for the warm strokes of speed
    float s = vP.y * 53.0, bow = v + (vnoise(vec2(m * 0.5, s)) - 0.5) * 0.5; if (abs(bow) > 1.0) discard;
    float hair = vnoise(vec2(bow * 2.3 + s, m * 0.22)) * 0.55 + vnoise(vec2(bow * 6.0 + s * 1.7, m * 0.6)) * 0.45, over = hair - 0.3 - 0.34 * smoothstep(0.25, 1.0, u) - 0.16 * bow * bow, e = 0.05 + fwidth(over);
    float a = smoothstep(-e, e, over) * smoothstep(1.0, 0.7, abs(bow)) * smoothstep(0.0, 0.14, u) * (1.0 - smoothstep(0.55, 1.0, u)) * p * vNear; if (a < 0.01) discard;
    vec3 c = mix(vec3(0.95, 1.12, 1.16), vec3(0.5, 0.86, 0.98), uElectric); float lee = smoothstep(0.1, 0.5, bow); c = mix(c, vec3(0.2, 0.42, 0.56), lee * 0.75); oColor = vec4(c * a, a * mix(0.72, 0.9, lee)); oGuide = vec4(0.0); return;
  }
  if (vU.w > 0.5) { // its light smeared down the wet road
    float n = vnoise(vec2(v * 4.0 + vP.y * 40.0, m * 0.4)), a = smoothstep(1.0, 0.0, abs(v)) * (0.4 + 0.6 * n) * (1.0 - u) * (1.0 - u) * smoothstep(0.0, 0.05, u) * p * (0.2 - 0.1 * uWet) * vNear * uElectric;
    if (a < 0.006) discard; oColor = vec4(mix(vec3(0.95, 0.05, 0.09), vec3(1.0, 0.3, 0.08), vP.z) * a, a * 0.55); oGuide = vec4(0.0); return;
  }
  // A dry brush: a few hairs, each with its own load of paint. They part, skip and lift off one after another; the night shows between them.
  float s = vP.y * 60.0, bow = v + (vnoise(vec2(m * 0.7, s)) - 0.5) * 0.7 * smoothstep(0.0, 0.3, u);
  if (abs(bow) > 1.0) discard;
  float hair = vnoise(vec2(bow * 2.6 + s, m * 0.16)) * 0.58 + vnoise(vec2(bow * 7.0 + s * 1.7, m * 0.42)) * 0.42, skip = vnoise(vec2(m * 0.55, s + 7.0)), tooth = vnoise(vec2(bow * 5.0 + s, m * 3.4));
  float load = 0.2 + 0.72 * pw(u, 0.55) + 0.2 * bow * bow + 0.36 * (skip - 0.42) * smoothstep(0.02, 0.35, u) - 0.12 * p, over = hair + (tooth - 0.5) * 0.22 * smoothstep(0.05, 0.4, u) - load, soft = 0.035 + fwidth(over);
  float ink = smoothstep(-soft, soft, over) * smoothstep(1.0, 0.8, abs(bow));
  // Burning where it leaves the lamp, then ember, then a red so dark it is nearly the road's own.
  vec3 c = mix(vec3(1.7, 0.34, 0.12), vec3(1.05, 0.075, 0.045), smoothstep(0.0, 0.1, u)); c = mix(c, vec3(0.4, 0.01, 0.035), smoothstep(0.06, 0.6, u)); c = mix(c, vec3(1.7, 0.42, 0.1), vP.z * (1.0 - u) * 0.8);
  float a = ink * (1.0 - u) * (1.0 - 0.35 * u) * smoothstep(0.05, 0.5, p) * vNear * mix(0.3, 0.92, uElectric);
  if (a < 0.01) discard; oColor = vec4(c * a, a * mix(0.3, 0.7, smoothstep(0.2, 0.0, u))); oGuide = vec4(0.0);
}`, { ...fxUniforms, uWet: shared.uWet });
    this.mesh = new THREE.Mesh(this.geo, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.visible = false;
  }

  begin(): void { this.nv = this.ni = 0; }

  /** Draw one lamp's ribbon. `speed`: the car's, `hold`: how much of it the paint keeps, `life`: seconds until it's dry, `fling`: m/s it leaves the lamp sideways, `wash`: the least its light shows on the road. */
  lamp(i: number, leg: Leg, s: number, d: number, h: number, power: number, warm: number, speed: number, hold: number, life: number, width: number, fling: number, wash: number, eye: THREE.Vector3, dt: number): void {
    const p = this.paths[i]!, V = p.v; p.since += dt; p.run += speed * 0.45 * dt; const settle = Math.exp(-dt / 0.2), ease = 0.5 * (1 - Math.exp(-dt * 40)); p.throw += (fling - p.throw) * (1 - Math.exp(-dt / 0.22));
    // Its first tenth of a second is still on the lamp: it goes wherever the lamp goes (a lean, a squat, the tail stepping out), less and less, so the line leaves the glass in a curve and never with a kink.
    const dd = p.leg === leg ? d - p.d : 0, dh = p.leg === leg ? h - p.h : 0; p.leg = leg; p.d = d; p.h = h;
    for (let k = 0; k < p.count; k++) { const o = ((p.head - k + N) % N) * 7, held = Math.max(0, 1 - V[o + 4]! / HELD), grip = held * held * (3 - 2 * held); V[o]! += speed * hold * dt; V[o + 4]! += dt; V[o + 1]! += V[o + 6]! * dt * (1 - grip) + dd * grip; V[o + 6]! *= settle; V[o + 2]! += dt * 0.1 * (1 - grip) + dh * grip; }
    // Wet paint pulls itself smooth: a knock leaves a bend, not a step.
    for (let k = 1; k < p.count - 1; k++) { const o = ((p.head - k + N) % N) * 7, a = ((p.head - k + 1 + N) % N) * 7, b = ((p.head - k - 1 + N) % N) * 7; if (p.legs[a / 7] === p.legs[b / 7]) V[o + 1]! += ((V[a + 1]! + V[b + 1]!) / 2 - V[o + 1]!) * ease; }
    while (p.count && V[((p.head - p.count + 1 + N) % N) * 7 + 4]! > life) p.count--;
    if (dt > 0 && p.since >= GAP) { p.since = Math.min(p.since - GAP, GAP); p.push(leg, s, d, h, power, p.throw); }
    if (p.count < 2) return; let most = power; for (let k = 0; k < p.count; k++) most = Math.max(most, V[((p.head - k + N) % N) * 7 + 3]!);
    if (most < 0.08 && shared.uElectric.value < 0.1) return;
    for (let layer = most > 0.08 ? 0 : 1; layer < 2; layer++) {
      const from = this.nv; let rows = 0; Z.fill(0);
      for (let k = -1; k < p.count; k++) {
        const o = ((p.head - Math.max(k, 0) + N) % N) * 7, live = k < 0;
        const L = live ? leg : p.legs[(p.head - k + N) % N]!, age = live ? 0 : V[o + 4]! / life, pw = live ? power : V[o + 3]!;
        IN[0] = live ? s : V[o]!; IN[1] = live ? d : V[o + 1]!; IN[2] = layer ? 0.035 : live ? h : V[o + 2]!;
        const at = locateIn(L), x = at.x, y = at.y, z = at.z, ex = eye.x - x, ey = eye.y - y, ez = eye.z - z;
        if (layer) { Z[3] = at.rx; Z[4] = at.ry; Z[5] = at.rz; }
        else {
          // Turned to face you, like a brush stroke on the glass. A knock throws the lamp sideways between two points: the brush keeps its line instead of turning into a slab.
          const x0 = live ? -at.fx : x - Z[0]!, y0 = live ? -at.fy : y - Z[1]!, z0 = live ? -at.fz : z - Z[2]!, l = 1 / (Math.sqrt(x0 * x0 + y0 * y0 + z0 * z0) || 1), keep = rows > 0 ? 0.7 : 0, take = (1 - keep) * l;
          const x1 = Z[6]! * keep + x0 * take, y1 = Z[7]! * keep + y0 * take, z1 = Z[8]! * keep + z0 * take, m = 1 / (Math.sqrt(x1 * x1 + y1 * y1 + z1 * z1) || 1), tx = x1 * m, ty = y1 * m, tz = z1 * m; Z[6] = tx; Z[7] = ty; Z[8] = tz;
          const ax = ty * ez - tz * ey, ay = tz * ex - tx * ez, az = tx * ey - ty * ex, a = 1 / (Math.sqrt(ax * ax + ay * ay + az * az) || 1);
          // It can't flip over either: turn it gradually, whichever way the line doubles back.
          const old = rows > 0 ? 0.6 : 0, now = (1 - old) * a * (rows > 0 && ax * Z[3]! + ay * Z[4]! + az * Z[5]! < 0 ? -1 : 1);
          const bx = Z[3]! * old + ax * now, by = Z[4]! * old + ay * now, bz = Z[5]! * old + az * now, b = 1 / (Math.sqrt(bx * bx + by * by + bz * bz) || 1); Z[3] = bx * b; Z[4] = by * b; Z[5] = bz * b;
        }
        Z[0] = x; Z[1] = y; Z[2] = z;
        // Pressed at the lamp, swelling, lifted at the end.
        const late = Math.max(0, age - 0.4), swell = Math.min(1, 0.32 + age * 2.4) * (1 - late * Math.sqrt(late) * 1.6), near = Math.min(1, Math.sqrt(ex * ex + ey * ey + ez * ez) / 5);
        const w = (layer ? 0.34 : width) * (0.3 + 0.7 * Math.min(1, pw)) * Math.max(0.04, swell) * (layer ? 1 : near);
        const off = live ? 0 : clamp((V[o + 4]! * speed * (1 - hold) - 0.02) / 0.08, 0, 1), hang = layer ? 1 : off * off * (3 - 2 * off) * 0.4, M = this.more, A = this.pos, B = this.info;
        for (let e = -1; e <= 1; e += 2) {
          const q = this.nv++, a = q * 3, b = q * 4;
          A[a] = x + Z[3]! * w * e; A[a + 1] = y + Z[4]! * w * e; A[a + 2] = z + Z[5]! * w * e;
          B[b] = age; B[b + 1] = e; B[b + 2] = live ? p.run : V[o + 5]!; B[b + 3] = hang; M[b] = layer ? Math.max(pw, wash) : pw; M[b + 1] = p.seed; M[b + 2] = warm; M[b + 3] = live ? h : V[o + 2]!;
        }
        rows++;
      }
      for (let r = 0; r < rows - 1; r++) { const a = from + r * 2, I = this.index; I[this.ni++] = a; I[this.ni++] = a + 1; I[this.ni++] = a + 3; I[this.ni++] = a; I[this.ni++] = a + 3; I[this.ni++] = a + 2; }
    }
  }
  /** One brushed line of air through the points in `AIR`, for this frame only. `run`: metres along it where its bristles are, so they travel with it. */
  air(leg: Leg, power: number, seed: number, width: number, run: number, eye: THREE.Vector3): void {
    if (power < 0.01 || (this.nv + BITS * ACROSS) * 3 > this.pos.length) return; const from = this.nv, A = this.pos, B = this.info, M = this.more; let m = run;
    for (let k = 0; k < BITS; k++) { const o = k * 3; IN[0] = AIR[o]!; IN[1] = AIR[o + 1]!; IN[2] = AIR[o + 2]!; const at = locateIn(leg); W[o] = at.x; W[o + 1] = at.y; W[o + 2] = at.z; }
    for (let k = 0; k < BITS; k++) {
      const o = k * 3, b = Math.max(0, k - 1) * 3, f = Math.min(BITS - 1, k + 1) * 3, tx = W[f]! - W[b]!, ty = W[f + 1]! - W[b + 1]!, tz = W[f + 2]! - W[b + 2]!, ex = eye.x - W[o]!, ey = eye.y - W[o + 1]!, ez = eye.z - W[o + 2]!;
      const ax = ty * ez - tz * ey, ay = tz * ex - tx * ez, az = tx * ey - ty * ex, u = k / (BITS - 1), w = (width * Math.sin(Math.PI * Math.sqrt(0.02 + 0.96 * u)) ** 0.8) / (Math.sqrt(ax * ax + ay * ay + az * az) || 1);
      if (k) m += Math.sqrt((W[o]! - W[o - 3]!) ** 2 + (W[o + 1]! - W[o - 2]!) ** 2 + (W[o + 2]! - W[o - 1]!) ** 2);
      for (let e = -1; e <= 1; e += 2) { const q = this.nv++, a = q * 3, n = q * 4; A[a] = W[o]! + ax * w * e; A[a + 1] = W[o + 1]! + ay * w * e; A[a + 2] = W[o + 2]! + az * w * e; B[n] = u; B[n + 1] = e; B[n + 2] = m; B[n + 3] = 2; M[n] = power; M[n + 1] = seed; M[n + 2] = 0; M[n + 3] = AIR[o + 2]!; }
      if (k) { const a = from + k * 2 - 2, I = this.index; I[this.ni++] = a; I[this.ni++] = a + 1; I[this.ni++] = a + 3; I[this.ni++] = a; I[this.ni++] = a + 3; I[this.ni++] = a + 2; }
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
