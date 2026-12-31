import * as THREE from 'three';
import { LIGHT, NOISE } from '../paint/materials';
import { fxUniforms, layer, PAINT_OUT } from './brush';

const RAIN = 620, LEAVES = 54, BOX = new THREE.Vector3(17, 9, 38);

/** Rain, and what the wind carries in each place. A box of air that travels with you; the GPU does the moving. */
export class Air {
  readonly mesh: THREE.Mesh;
  private geo = new THREE.InstancedBufferGeometry();
  private u = {
    uAirR: { value: new THREE.Vector3() }, uAirU: { value: new THREE.Vector3() }, uAirF: { value: new THREE.Vector3() }, uEye: { value: new THREE.Vector3() }, uRoad: { value: new THREE.Vector4() },
    uFell: { value: new THREE.Vector3() }, uRush: { value: new THREE.Vector3() }, uBlew: { value: new THREE.Vector3() }, uPull: { value: new THREE.Vector3() },
    uPour: { value: 0 }, uLeafA: { value: new THREE.Vector3() }, uLeafB: { value: new THREE.Vector3() }, uLeaf: { value: new THREE.Vector4() },
  };
  private was = new THREE.Vector3(); private first = true; private vel = new THREE.Vector3(); private t = 0;
  constructor() {
    const seeds = new Float32Array((RAIN + LEAVES) * 4); for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.geo.setAttribute('iSeed', new THREE.InstancedBufferAttribute(seeds, 4)); this.geo.instanceCount = RAIN + LEAVES;
    const m = layer('air', false, /* glsl */ `
precision highp float; in vec4 iSeed; out vec2 vQ; out vec3 vC; flat out vec4 vI; out float vA;
uniform vec3 uAirR, uAirU, uAirF, uEye, uFell, uRush, uBlew, uPull, uLeafA, uLeafB; uniform vec4 uLeaf, uRoad; uniform float uPour, uFrame;
${LIGHT}
void main() {
  const vec3 B = vec3(${BOX.x.toFixed(1)}, ${BOX.y.toFixed(1)}, ${BOX.z.toFixed(1)});
  bool rain = gl_InstanceID < ${RAIN}; float rank = rain ? float(gl_InstanceID) / ${RAIN}.0 : float(gl_InstanceID - ${RAIN}) / ${LEAVES}.0;
  vQ = position.xy; vA = 0.0; vI = vec4(rain ? 0.0 : 1.0, iSeed.w, floor(uFrame + iSeed.w * 9.0), rank); gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vC = vec3(0.0);
  if (rain ? rank > uPour : rank > uLeaf.x) return;
  // The box is wrapped in the camera's own directions, so nothing is wasted behind you.
  vec3 p = mod(iSeed.xyz * B + (rain ? uFell : uBlew), B) - vec3(B.x * 0.5, 2.6, -0.6);
  vec3 local, ax; float w;
  if (rain) {
    ax = uRush * (0.7 + 0.6 * iSeed.w); float dist = length(p); w = 0.005 + dist * 0.0012;
    vec3 side = cross(ax, p); side /= max(length(side), 1e-3); local = p + ax * position.y + side * position.x * w * 1.5;
    vA = smoothstep(1.6, 4.5, p.z) * smoothstep(B.z, B.z * 0.55, p.z) * (0.3 + 0.45 * iSeed.w);
    if (p.z < 8.5 && abs(p.x) < 1.5) vA = 0.0; // none between you and your own car: its ink would show through the stroke
  } else {
    float ph = uFrame / 12.0 * (1.5 + iSeed.w * 2.0) + iSeed.x * 20.0, fr = vI.z; p += vec3(sin(ph), cos(ph * 1.3) * 0.5, 0.0) * uLeaf.z;
    float turn = iSeed.y * 6.28 + floor(uFrame + iSeed.w * 9.0) * (iSeed.x - 0.5) * 1.3, c = cos(turn), s = sin(turn); vec2 q = vec2(position.x, position.y * 2.0 - 1.0);
    float flip = mix(0.25, 1.0, abs(sin(fr * 0.7 + iSeed.z * 9.0))), big = uLeaf.y * (0.7 + 0.7 * iSeed.w); vec2 r = mat2(c, s, -s, c) * (q * vec2(1.0, flip)) * big; vQ = q;
    local = p + vec3(r, 0.0) + uPull * (q.y * 0.5) * 0.55; vA = smoothstep(4.0, 9.0, p.z) * smoothstep(B.z, B.z * 0.6, p.z) * uLeaf.w;
  }
  vec3 wp = uEye + uAirR * local.x + uAirU * local.y + uAirF * local.z;
  vec3 lamp = lampLight(vec3(uRoad.x + p.z, uRoad.y + p.x, max(0.0, uRoad.z + p.y)), vec3(0.0, 1.0, 0.0));
  vC = rain ? (uHaze * 0.9 + uAmbUp * 0.85 + lamp * 1.7) : mix(uLeafA, uLeafB, iSeed.z) * (uAmbUp * 1.3 + uKey * 0.4 + lamp * 1.8);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`, /* glsl */ `
precision highp float; in vec2 vQ; in vec3 vC; flat in vec4 vI; in float vA; uniform vec4 uLeaf;
${NOISE}${PAINT_OUT}
void main() {
  if (vI.x < 0.5) { // a brush stroke: pressed, dragged, lifted, with the paper showing through
    float y = vQ.y, w = pow(sin(3.1416 * pow(y, 0.7)), 0.6); if (abs(vQ.x) > w) discard;
    float dry = step(0.24 + 0.22 * y, vnoise(vec2(y * 9.0 + vI.y * 60.0, vQ.x * 1.4 + vI.y * 9.0)) + 0.12);
    lay(vC, vA * dry, 0.0); return;
  }
  vec2 q = vQ;
  float leaf = abs(q.x) - (1.0 - q.y * q.y) * 0.62 + (q.y > 0.55 ? 0.35 * (0.3 - abs(q.x)) : 0.0); if (leaf > 0.0) discard;
  lay(vC * (q.x > 0.02 ? 0.72 : 1.0), vA, 0.0);
}`, { ...fxUniforms, ...this.u });
    this.mesh = new THREE.Mesh(this.geo, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }

  /** What's in the wind: how much 0–1, size in metres, how far it flutters, strength, and two colours. */
  carry(much: number, size: number, flutter: number, a: number, r: number, g: number, b: number, r2: number, g2: number, b2: number): void {
    this.u.uLeaf.value.set(much, size, flutter, a); this.u.uLeafA.value.set(r, g, b); this.u.uLeafB.value.set(r2, g2, b2);
  }

  /** `pour`: how much rain 0–1. s, d: where the camera is on the road. */
  update(cam: THREE.PerspectiveCamera, pour: number, s: number, d: number, wind: number, dt: number): void {
    const u = this.u, e = cam.matrixWorld.elements, R = u.uAirR.value, U = u.uAirU.value, F = u.uAirF.value, V = this.vel;
    // Level with the road, so rain falls down and not down the screen.
    F.set(-e[8]!, 0, -e[10]!).normalize(); U.set(0, 1, 0); R.crossVectors(F, U).normalize(); u.uEye.value.setFromMatrixPosition(cam.matrixWorld); this.t += dt;
    if (dt > 0) { V.copy(u.uEye.value).sub(this.was).divideScalar(dt); if (this.first || V.lengthSq() > 22500) V.set(0, 0, 0); this.first = false; this.was.copy(u.uEye.value); }
    const gust = wind * (1 + 0.5 * Math.sin(this.t * 0.7)), x = V.dot(R), y = V.y, z = V.dot(F);
    const move = (o: THREE.Vector3, vx: number, vy: number, vz: number): void => { o.x = mod(o.x + (vx - x) * dt, BOX.x); o.y = mod(o.y + (vy - y) * dt, BOX.y); o.z = mod(o.z + (vz - z) * dt, BOX.z); };
    move(u.uFell.value, gust * 1.5, -10, 0); move(u.uBlew.value, gust, -0.7, 0);
    // Exposure: long strokes at speed, but never so long they turn into a tunnel of lines.
    const k = 0.05 / (1 + Math.abs(z) * 0.012); u.uRush.value.set((gust * 1.5 - x) * k, (-10 - y) * k * 1.25, -z * k); u.uPull.value.set(-x, -y, -z).multiplyScalar(0.006);
    u.uPour.value = pour; u.uRoad.value.set(s, d, u.uEye.value.y, 0); u.uRoad.value.z = 1.7;
    this.mesh.visible = pour > 0.01 || u.uLeaf.value.x > 0;
  }
  clear(): void { this.first = true; }
  dispose(): void { this.geo.dispose(); }
}
const mod = (v: number, n: number): number => ((v % n) + n) % n;
