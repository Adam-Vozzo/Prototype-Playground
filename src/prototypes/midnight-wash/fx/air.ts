import * as THREE from 'three';
import { lerp } from '../core/rng';
import { LIGHT, NOISE } from '../paint/materials';
import { fxUniforms, layer, PAINT_OUT } from './brush';

const RAIN = 260, LEAVES = 80, BOX = new THREE.Vector3(17, 9, 38);

/** Rain, and what the wind carries in each place. A box of air that travels with you; the GPU does the moving. */
export class Air {
  readonly mesh: THREE.Mesh;
  private geo = new THREE.InstancedBufferGeometry();
  private u = {
    uAirR: { value: new THREE.Vector3() }, uAirU: { value: new THREE.Vector3() }, uAirF: { value: new THREE.Vector3() }, uEye: { value: new THREE.Vector3() }, uRoad: { value: new THREE.Vector4() },
    uFell: { value: new THREE.Vector3() }, uClear: { value: new THREE.Vector4() }, uLean: { value: new THREE.Vector3() }, uBlew: { value: new THREE.Vector3() }, uPull: { value: new THREE.Vector3() },
    uPour: { value: 0 }, uLeafA: { value: new THREE.Vector3() }, uLeafB: { value: new THREE.Vector3() }, uLeaf: { value: new THREE.Vector4() },
  };
  private was = new THREE.Vector3(); private first = true; private vel = new THREE.Vector3(); private t = 0;
  constructor() {
    const seeds = new Float32Array((RAIN + LEAVES) * 4); for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.geo.setAttribute('iSeed', new THREE.InstancedBufferAttribute(seeds, 4)); this.geo.instanceCount = RAIN + LEAVES;
    const m = layer('air', false, /* glsl */ `
precision highp float; in vec4 iSeed; out vec2 vQ; out vec3 vC; flat out vec4 vI; out float vA;
uniform vec3 uAirR, uAirU, uAirF, uEye, uFell, uLean, uBlew, uPull, uLeafA, uLeafB; uniform vec4 uLeaf, uRoad; uniform vec4 uClear; uniform float uPour, uFrame, uAspect;
vec3 vWorld; // where the light is asked for
${LIGHT}
void main() {
  const vec3 B = vec3(${BOX.x.toFixed(1)}, ${BOX.y.toFixed(1)}, ${BOX.z.toFixed(1)});
  bool rain = gl_InstanceID < ${RAIN}; float rank = rain ? float(gl_InstanceID) / ${RAIN}.0 : float(gl_InstanceID - ${RAIN}) / ${LEAVES}.0;
  vQ = position.xy; vA = 0.0; vI = vec4(rain ? 0.0 : 1.0, iSeed.w, floor(uFrame + iSeed.w * 9.0), rank); gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vC = vec3(0.0);
  if (rain ? rank > uPour : rank > uLeaf.x) return;
  // The box is wrapped in the camera's own directions, so nothing is wasted behind you.
  const vec3 RB = vec3(22.0, 11.0, 24.0);
  vec3 p = rain ? mod(iSeed.xyz * RB + uFell, RB) - vec3(11.0, 4.2, -3.5) : mod(iSeed.xyz * B + uBlew, B) - vec3(B.x * 0.5, 2.6, -0.6);
  vec3 local, ax; float w;
  if (rain) {
    // Drawn the way a painter draws rain: every stroke falls and leans the same way, however fast you go. It never streams at you.
    ax = uLean * (0.55 + 0.75 * iSeed.w); w = 0.005 + p.z * 0.0012; local = p + ax * (position.y - 0.5) + vec3(position.x * w, 0.0, 0.0);
    vec4 mid = projectionMatrix * viewMatrix * vec4(uEye + uAirR * p.x + uAirU * p.y + uAirF * p.z, 1.0); vec2 at = mid.xy / mid.w * vec2(max(uAspect, 1.0), max(1.0 / uAspect, 1.0));
    // Clear where you look: the end of the road, and whoever you're chasing.
    float open = smoothstep(0.2, 0.62, length((at - uClear.xy) * vec2(0.75, 1.0))) * smoothstep(0.12, 0.34, length(at - uClear.zw));
    vA = open * smoothstep(3.5, 5.5, p.z) * smoothstep(27.5, 20.0, p.z) * (0.2 + 0.24 * iSeed.w) * mix(0.35, 1.25, smoothstep(0.35, 0.75, 0.5 + 0.5 * sin(p.x * 0.62 + p.z * 0.27 + uTime * 0.7) * cos(p.x * 0.23 - p.z * 0.4 + uTime * 0.31)));
    if (p.z < 8.5 && abs(p.x) < 1.6) vA = 0.0; // none between you and your own car: its ink would show through the stroke
  } else {
    float ph = uFrame / 12.0 * (1.5 + iSeed.w * 2.0) + iSeed.x * 20.0, fr = vI.z; p += vec3(sin(ph), cos(ph * 1.3) * 0.5, 0.0) * uLeaf.z;
    float turn = iSeed.y * 6.28 + floor(uFrame + iSeed.w * 9.0) * (iSeed.x - 0.5) * 1.3, c = cos(turn), s = sin(turn); vec2 q = vec2(position.x, position.y * 2.0 - 1.0);
    float flip = mix(0.25, 1.0, abs(sin(fr * 0.7 + iSeed.z * 9.0))), big = uLeaf.y * (0.7 + 0.7 * iSeed.w); vec2 r = mat2(c, s, -s, c) * (q * vec2(1.0, flip)) * big; vQ = q;
    local = p + vec3(r, 0.0) + uPull * (q.y * 0.5) * 0.55; vA = smoothstep(4.0, 9.0, p.z) * smoothstep(B.z, B.z * 0.6, p.z) * uLeaf.w;
  }
  vec3 wp = uEye + uAirR * local.x + uAirU * local.y + uAirF * local.z;
  vWorld = wp; vec3 lamp = lampLight(vec3(uRoad.x + p.z, uRoad.y + p.x, max(0.0, uRoad.z + p.y)), vec3(0.0, 1.0, 0.0));
  if (rain) vA *= mix(0.45, 1.5, smoothstep(0.02, 0.5, max(lamp.r, lamp.g))); // nearly gone in the dark, brightest under a lamp
  vC = rain ? (uHaze * 0.7 + uAmbUp * 0.5 + lamp * 1.1) : mix(uLeafA, uLeafB, iSeed.z) * (uAmbUp * 1.3 + uKey * 0.4 + lamp * 1.8);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`, /* glsl */ `
precision highp float; in vec2 vQ; in vec3 vC; flat in vec4 vI; in float vA; uniform vec4 uLeaf;
${NOISE}${PAINT_OUT}
void main() {
  if (vI.x < 0.5) { // a brush stroke: pressed, dragged, lifted, with the paper showing through
    float y = vQ.y, d = abs(vQ.x) / max(pow(sin(3.1416 * pow(y, 0.6)), 0.8), 0.02); if (d > 1.0) discard;
    float dry = smoothstep(1.0, 0.55, d) * (0.55 + 0.45 * smoothstep(0.3, 0.5, vnoise(vec2(y * 5.0 + vI.y * 60.0, vI.y * 9.0))));
    lay(vC, vA * dry, 0.0); return;
  }
  vec2 q = vQ;
  float leaf = abs(q.x) - (1.0 - q.y * q.y) * 0.62 + (q.y > 0.55 ? 0.35 * (0.3 - abs(q.x)) : 0.0); if (leaf > 0.0) discard;
  lay(vC * (q.x > 0.02 ? 0.72 : 1.0), vA, 0.0);
}`, { ...fxUniforms, ...this.u });
    this.mesh = new THREE.Mesh(this.geo, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }

  /** What's in the wind: how much 0–1, size in metres, how far it flutters, strength, and two colours. */
  carry(much: number, size: number, flutter: number, a: number, r: number, g: number, b: number, r2: number, g2: number, b2: number, dt: number): void {
    // The next road has other leaves: these turn into those over a second, never in a frame.
    const k = this.first ? 1 : 1 - Math.exp(-dt / 0.4), L = this.u.uLeaf.value, A = this.u.uLeafA.value, B = this.u.uLeafB.value;
    L.set(lerp(L.x, much, k), lerp(L.y, size, k), lerp(L.z, flutter, k), lerp(L.w, a, k)); A.set(lerp(A.x, r, k), lerp(A.y, g, k), lerp(A.z, b, k)); B.set(lerp(B.x, r2, k), lerp(B.y, g2, k), lerp(B.z, b2, k));
  }

  /** Where no rain falls: the end of the road and the car ahead, in halves of the picture's short side. */
  clearing(x: number, y: number, x2: number, y2: number): void { this.u.uClear.value.set(x, y, x2, y2); }
  /** `pour`: how much rain 0–1. s, d: where the camera is on the road. */
  update(cam: THREE.PerspectiveCamera, pour: number, s: number, d: number, wind: number, dt: number): void {
    const u = this.u, e = cam.matrixWorld.elements, R = u.uAirR.value, U = u.uAirU.value, F = u.uAirF.value, V = this.vel;
    // Level with the road, so rain falls down and not down the screen.
    F.set(-e[8]!, 0, -e[10]!).normalize(); U.set(0, 1, 0); R.crossVectors(F, U).normalize(); u.uEye.value.setFromMatrixPosition(cam.matrixWorld); this.t += dt;
    if (dt > 0) { V.copy(u.uEye.value).sub(this.was).divideScalar(dt); if (this.first || V.lengthSq() > 22500) V.set(0, 0, 0); this.first = false; this.was.copy(u.uEye.value); }
    const gust = wind * (1 + 0.5 * Math.sin(this.t * 0.7)), x = V.dot(R), y = V.y, z = V.dot(F);
    const move = (o: THREE.Vector3, vx: number, vy: number, vz: number): void => { o.x = mod(o.x + (vx - x) * dt, BOX.x); o.y = mod(o.y + (vy - y) * dt, BOX.y); o.z = mod(o.z + (vz - z) * dt, BOX.z); };
    move(u.uBlew.value, gust, -0.7, 0); u.uPull.value.set(-x, -y, -z).multiplyScalar(0.006);
    // Rain has its own wind: a lean that grows a little with speed, and a slow drift towards you.
    const lean = 0.16 + 0.05 * Math.sin(this.t * 0.4) + Math.min(0.26, Math.abs(z) * 0.0048), fall = 17 * dt, W = u.uFell.value;
    u.uLean.value.set(lean, -1, 0).multiplyScalar(0.95); W.x = mod(W.x + lean * fall, 22); W.y = mod(W.y - fall, 11); W.z = mod(W.z - Math.min(6, Math.abs(z) * 0.12) * dt, 24);
    u.uPour.value = pour; u.uRoad.value.set(s, d, u.uEye.value.y, 0); u.uRoad.value.z = 1.7;
    this.mesh.visible = pour > 0.01 || u.uLeaf.value.x > 0;
  }
  clear(): void { this.first = true; }
  dispose(): void { this.geo.dispose(); }
}
const mod = (v: number, n: number): number => ((v % n) + n) % n;
