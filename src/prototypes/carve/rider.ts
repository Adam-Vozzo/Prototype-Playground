import * as THREE from 'three';
import { depthMaterial, material, shared } from './glsl';
import { clamp, lerp } from './mountain';

/**
 * The rider. Modelled in Blender with simulated cloth (tools/carve) and posed here from scratch
 * every frame: hips and spine from how you crouch and lean, legs solved down to the bindings,
 * arms copied from yours when the camera is on.
 *
 * Local space: +x is where the chest faces, +y up, and the left foot points down -z. Riding with
 * the left foot forward is "regular". Goofy riders are turned half round.
 */
type V3 = THREE.Vector3;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export interface ArmPose { upper: V3; fore: V3 }
export interface RiderPose {
  /** World transform of the board. */
  position: V3;
  quaternion: THREE.Quaternion;
  regular: boolean;
  crouch: number;
  /** Upper body: tip towards the chest, bend towards the nose, open towards travel. */
  tip: number;
  bend: number;
  twist: number;
  /** Arm directions in the travel frame (x right, y up, -z forward): left, then right. */
  arms: [ArmPose, ArmPose];
  look: number;
  /** World velocity, for the scarf and the wind in the clothes. */
  velocity: V3;
  limp: number;
  /** Moves the hips from where `crouch` puts them, in the rider's own space. The instructor uses this for exact shapes. */
  hips?: V3;
}

interface Head { verts: number; tris: number; lo: number[]; hi: number[]; bones: string[]; heads: number[][]; joints: Record<string, number[]> }

const toLocal = (a: number[]) => v3(a[0], a[2], -a[1]);

const SKIN_VERTEX = /* glsl */ `
in vec4 aNormal; in vec4 aBone; in vec4 aWeight; in float aPart;
uniform mat4 uBones[18]; uniform float uWind; uniform vec3 uPom;
out vec3 vP, vN, vRest; out float vAo, vArm; flat out int vPart;
void main() {
  int part = int(aPart + 0.5);
  vec3 p = position, n = aNormal.xyz;
  vRest = vec3(p.x, -p.z, p.y);
  if (part < 2 || part == 12) {
    // Loose fabric shivers in the wind, most at the hems.
    float loose = part == 1 ? smoothstep(0.75, 0.2, p.y) : smoothstep(1.35, 0.75, p.y) * 0.8 + 0.25;
    float w = sin(p.y * 38.0 + p.x * 21.0 - uTime * 31.0) + sin(p.z * 33.0 - p.y * 17.0 + uTime * 23.0) + 0.6 * sin((p.x + p.z) * 60.0 + uTime * 47.0);
    p += n * w * 0.0034 * loose * uWind;
  }
  if (part == 5) p += uPom;
  mat4 m = uBones[int(aBone.x)] * aWeight.x + uBones[int(aBone.y)] * aWeight.y + uBones[int(aBone.z)] * aWeight.z + uBones[int(aBone.w)] * aWeight.w;
  vArm = 0.0;
  for (int i = 0; i < 4; i++) { float b = aBone[i]; if ((b > 4.5 && b < 6.5) || (b > 10.5 && b < 12.5)) vArm += aWeight[i]; }
  vec4 w4 = modelMatrix * (m * vec4(p, 1.0));
  vP = w4.xyz; vN = mat3(modelMatrix) * (mat3(m) * n); vAo = aNormal.w * 0.5 + 0.5; vPart = part;
  vec4 v = viewMatrix * w4;
  // Goggles sit proud of hat and scarf, hems proud of the boots, however the cloth settles.
  float proud = part == 6 || part == 7 ? 0.024 : part == 1 ? 0.020 * smoothstep(0.36, 0.24, position.y) : 0.0;
  v.xyz *= 1.0 + proud / min(v.z, -0.2);
  gl_Position = projectionMatrix * v;
}`;

const CLOTH_LIGHT = /* glsl */ `
vec3 riderLight(vec3 albedo, vec3 N, vec3 V, float ao, float vis, float sheen) {
  float d = dot(N, uSun);
  float wrap = sat((d + 0.12) / 1.12);
  float fres = pow(1.0 - sat(dot(N, V)), 3.5);
  float behind = sat(0.55 - 0.75 * dot(V, uSun));
  vec3 fill = ambient(N) * ao * uFill;
  // Snow all around throws sunlight back up under the chin and jacket.
  vec3 bounce = uSunCol * 0.085 * sat(0.6 - N.y * 0.6) * ao;
  return albedo * (uSunCol * vis * wrap + fill + bounce) + uSunCol * vis * fres * behind * sheen * ao + uSky * fres * 0.10 * ao;
}
float riderShadow(vec3 P, vec3 N) {
  vec4 g = groundLight(vec2(P.x, -P.z));
  return ridgeShadow(g, 1.2, 1.0) * farShadow(P + N * 0.05, 0.002, 1.5) * nearShadow(P + N * 0.016, 0.0016);
}
`;

const SKIN_FRAGMENT = /* glsl */ `
in vec3 vP, vN, vRest; in float vAo, vArm; flat in int vPart; uniform vec3 uShoulder, uElbow; ${CLOTH_LIGHT}
#define line(x, w) (1.0 - smoothstep((w) * 0.6, (w), abs(x)))
#define band(x, a, b) (smoothstep((a) - 0.002, (a) + 0.002, x) * (1.0 - smoothstep((b) - 0.002, (b) + 0.002, x)))
const vec3 CREAM = vec3(0.68, 0.61, 0.46), TEAL = vec3(0.016, 0.155, 0.150), ORANGE = vec3(0.400, 0.098, 0.026), RUST = vec3(0.128, 0.032, 0.017), GOLD = vec3(0.66, 0.38, 0.035), INK = vec3(0.018, 0.017, 0.022);
void main() {
  if (vPart == 1 && vRest.z < 0.150 + 0.012 * sin(vRest.x * 31.0 + vRest.y * 23.0)) discard;
  vec3 q = vRest, V = normalize(uEye - vP), N = normalize(vN), c = vec3(0.5); float ao = vAo, sheen = 0.16, gloss = 0.0;
  if (!gl_FrontFacing) { N = -N; ao *= 0.35; }
  float s = sign(q.y), ay = abs(q.y);
  if (vPart == 0) {
    // Chevron across the body, matching bands round the sleeves.
    float body = q.z - 1.150 + ay * 0.12;
    vec3 u = normalize(uElbow - uShoulder); float along = dot(vec3(q.x, ay, q.z) - uShoulder, u);
    float t = mix(body, 0.262 - along, smoothstep(0.35, 0.65, vArm));
    bool hood = q.x < -0.05 && q.z > 1.24 && vArm < 0.2 && ay < 0.17;
    c = mix(ORANGE, RUST, smoothstep(-0.004, 0.004, t - 0.03));
    if (!hood) { c = mix(c, CREAM, band(t, -0.004, 0.030)); c = mix(c, TEAL, band(t, -0.034, -0.004)); }
    else c = RUST * (0.85 + 0.5 * smoothstep(1.46, 1.40, q.z));
    float front = step(0.02, q.x) * (1.0 - vArm);
    c = mix(c, INK, front * line(q.y, 0.006) * 0.85);
    c *= 1.0 - 0.45 * front * line(abs(q.y) - 0.024, 0.0035);
    float pocket = front * line(q.z - 0.90 - (ay - 0.09) * 0.9, 0.006) * band(ay, 0.055, 0.145);
    c = mix(c, INK, pocket * 0.8);
    c *= 1.0 - 0.35 * line(ay - 0.212 + (q.z - 1.2) * 0.05, 0.004) * smoothstep(1.0, 1.1, q.z) * (1.0 - vArm);
    sheen = 0.30;
  } else if (vPart == 1) {
    c = mix(vec3(0.042, 0.026, 0.064), vec3(0.070, 0.042, 0.104), smoothstep(0.2, 0.9, q.z));
    c *= 1.0 - 0.4 * line(q.x + 0.05 - (0.8 - q.z) * 0.12, 0.005) * step(0.1, ay);
    c = mix(c, c * 0.6, band(q.z, 0.0, 0.125));
    sheen = 0.20;
  } else if (vPart == 2) { c = mix(vec3(0.055, 0.040, 0.034), vec3(0.42, 0.33, 0.21), step(q.z, 0.034) * 0.9 + 0.5 * band(q.z, 0.12, 0.15)); gloss = 0.25; }
  else if (vPart == 3) { float k = vnoise(q.yz * 90.0); c = mix(vec3(0.52, 0.41, 0.24), INK * 1.8, max(smoothstep(0.892, 0.900, q.z), smoothstep(0.808, 0.796, q.z))) * (0.8 + 0.35 * k); c = mix(c, vec3(0.52, 0.41, 0.24), band(q.z, 0.925, 0.945)); }
  else if (vPart == 4) {
    float a = atan(q.y, q.x - 0.05), z = q.z - 1.615; // centre of the head
    float zig = abs(fract(a * 2.546) - 0.5) * 0.030;
    c = TEAL * 1.35;
    c = mix(c, CREAM, band(z, 0.062, 0.112)); c = mix(c, TEAL * 1.2, band(z - zig, 0.076, 0.086));
    c = mix(c, GOLD, band(z, 0.112, 0.121)); c = mix(c, TEAL * 0.8, step(z, 0.058));
    vec2 k = vec2(a * 44.0, q.z * 210.0); float knit = abs(sin(k.x + sin(k.y) * 0.8)) * 0.5 + 0.5; c *= 0.55 + 0.6 * knit; sheen = 0.34;
  }
  else if (vPart == 5) { c = GOLD * (0.55 + 0.7 * hash(floor(q.xy * 190.0) + floor(q.z * 190.0))); sheen = 0.5; }
  else if (vPart == 6) { c = INK; gloss = 0.35; if (q.x < 0.06) c = mix(c, ORANGE, band(q.z, 1.612, 1.626)); }
  else if (vPart == 7) {
    vec3 R = reflect(-V, N); vec3 e = R.y > 0.0 ? skyColor(R) : mix(uHorizon, uBounce * 2.2, sat(-R.y * 2.0));
    float f = 0.30 + 0.70 * pow(1.0 - sat(dot(N, V)), 4.0);
    vec3 tint = mix(vec3(1.0, 0.42, 0.12), vec3(0.55, 0.20, 0.55), sat((q.z - 1.57) * 9.0));
    float sp = pow(sat(dot(R, uSun)), 220.0) * riderShadow(vP, N);
    outColor = vec4(e * tint * f + uSunCol * sp * 6.0 + vec3(0.02, 0.006, 0.004), 1.0); return;
  }
  else if (vPart == 8) c = vec3(0.56, 0.31, 0.20);
  else if (vPart == 9) {
    float a = atan(q.y, q.x - 0.03); vec2 k = vec2(a * 5.0, q.z * 26.0 + a * 0.4);
    float chk = step(0.5, fract(k.x * 0.5)) + step(0.5, fract(k.y * 0.5));
    c = mix(GOLD, CREAM, abs(chk - 1.0) < 0.5 ? 0.0 : 0.72) * (0.75 + 0.35 * abs(sin(q.z * 520.0))); sheen = 0.36;
  }
  else if (vPart == 10) { c = vec3(0.030, 0.030, 0.036); if (hash(floor(q.xy * 60.0)) > 0.93) c *= 2.0; gloss = 0.4; }
  else if (vPart == 11) {
    float y = q.y, a = abs(y), w = q.x, up = step(-0.004 + 0.058 * pow(max(0.0, (a - 0.54) / 0.235), 1.9), q.z + 0.0015);
    float wave = a - 0.545 - 0.018 * sin(w * 30.0 + y * 3.0);
    vec3 top = mix(vec3(0.010, 0.090, 0.092), vec3(0.020, 0.215, 0.180), smoothstep(0.0, 0.5, a) + 0.18 * sin(y * 22.0 + w * 26.0));
    top = mix(top, CREAM, smoothstep(0.0, 0.004, wave)); top = mix(top, ORANGE * 1.15, smoothstep(0.036, 0.040, wave + 0.008 * sin(w * 40.0)));
    top = mix(top, RUST * 1.3, smoothstep(0.120, 0.124, wave));
    float ridge = abs(fract(y * 4.2 + abs(w) * 2.4) - 0.5); top = mix(top, top * 1.7, smoothstep(0.47, 0.49, ridge) * step(a, 0.46));
    vec3 base = mix(CREAM, ORANGE, smoothstep(0.0, 0.005, sin(y * 7.0 + w * 9.0) * 0.5 + w * 2.2)); base = mix(base, TEAL * 1.4, smoothstep(0.0, 0.005, abs(y + w * 0.8) - 0.50));
    float edge = step(abs(N.y), 0.45);
    c = mix(base, top, up); gloss = 0.7;
    if (edge > 0.5) { c = CREAM * 1.05; gloss = 0.8; }
  }
  else if (vPart == 12) { c = RUST * 0.8; c *= 0.7 + 0.4 * abs(sin(atan(q.y, q.x) * 60.0)); }
  else if (vPart == 13) { c = vec3(0.035, 0.020, 0.013); sheen = 0.5; }

  // Powder clings to whatever has been in it.
  float dust = vPart == 11 ? 0.10 : smoothstep(0.46, 0.0, q.z) * 0.42;
  float cling = smoothstep(0.74 - dust * 0.34, 0.80 - dust * 0.28, vnoise(q.xy * 34.0 + q.z * 27.0) * 0.55 + vnoise(q.yz * 88.0) * 0.45) * step(0.05, dust);
  c = mix(c, vec3(0.86, 0.90, 0.95), cling * 0.9); gloss *= 1.0 - cling;
  // Worn cloth: broad fades and grime so nothing reads as fresh paint.
  if (vPart < 2) { float wear = vnoise(vRest.yz * 7.0 + vRest.x * 5.0) * 0.6 + vnoise(vRest.zy * 21.0 + vRest.x * 13.0) * 0.4; c *= 0.72 + 0.56 * wear; }
  // Fine weave.
  if (vPart < 2) N = normalize(N + (vnoise(vRest.yz * 55.0 + vRest.x * 40.0) - 0.5) * 0.16);
  float vis = riderShadow(vP, N);
  vec3 o = riderLight(c, N, V, ao * mix(0.8, 1.0, ao), vis, sheen);
  if (gloss > 0.0) {
    vec3 R = reflect(-V, N), Hv = normalize(V + uSun); float f = 0.04 + 0.96 * pow(1.0 - sat(dot(N, V)), 5.0);
    o += gloss * (f * (R.y > 0.0 ? skyColor(R) : uBounce * 1.6) * ao + uSunCol * vis * pow(sat(dot(N, Hv)), 70.0) * 0.7);
  }
  outColor = vec4(o, 1.0);
}`;

const TAILS = [
  { n: 17, len: 1.22, width: 0.140, at: v3(-0.085, 1.475, -0.075) },
  { n: 13, len: 0.84, width: 0.130, at: v3(-0.05, 1.455, -0.105) },
];

export interface Rider {
  readonly group: THREE.Object3D;
  pose(p: RiderPose, dt: number): void;
  /** World position of a joint after the last pose. */
  joint(name: string, out: V3): V3;
  settle(): void;
  dispose(): void;
}

export async function createRider(scene: THREE.Scene, shadowScenes: THREE.Scene[], url: string, signal: AbortSignal): Promise<Rider> {
  const buf = await (await fetch(url, { signal })).arrayBuffer();
  const headLen = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, headLen))) as Head;
  let o = 4 + headLen;
  const take = (bytes: number) => {
    const at = o;
    o += bytes + (-bytes & 3);
    return at;
  };
  const n = head.verts;
  const q16 = new Uint16Array(buf, take(n * 6), n * 3);
  const nor = new Int8Array(buf, take(n * 4), n * 4);
  const bone = new Uint8Array(buf, take(n * 4), n * 4);
  const weight = new Uint8Array(buf, take(n * 4), n * 4);
  const part = new Uint8Array(buf, take(n), n);
  const index = new Uint16Array(buf, o, head.tris * 3);
  const pos = new Float32Array(n * 3);
  const nn = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const p = [0, 1, 2].map((k) => lerp(head.lo[k], head.hi[k], q16[i * 3 + k] / 65535));
    pos.set([p[0], p[2], -p[1]], i * 3);
    nn.set([nor[i * 4], nor[i * 4 + 2], -nor[i * 4 + 1], nor[i * 4 + 3]], i * 4);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aNormal', new THREE.BufferAttribute(nn, 4, true));
  geo.setAttribute('aBone', new THREE.BufferAttribute(new Float32Array(bone), 4));
  geo.setAttribute('aWeight', new THREE.BufferAttribute(weight, 4, true));
  geo.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(part), 1));
  geo.setIndex(new THREE.BufferAttribute(index, 1));

  const id = Object.fromEntries(head.bones.map((b, i) => [b, i]));
  const rest = Object.fromEntries(Object.entries(head.joints).map(([k, a]) => [k, toLocal(a)])) as Record<string, V3>;
  const restHead = head.heads.map(toLocal);
  const mats = head.bones.map(() => new THREE.Matrix4());
  const uniforms = {
    uBones: { value: mats },
    uWind: { value: 0 },
    uPom: { value: v3() },
    uShoulder: { value: new THREE.Vector3(...(head.joints.shoulderL as [number, number, number])) },
    uElbow: { value: new THREE.Vector3(...(head.joints.elbowL as [number, number, number])) },
  };
  const mat = material({ vertex: SKIN_VERTEX, fragment: SKIN_FRAGMENT, uniforms, side: THREE.DoubleSide });
  const shadowMat = depthMaterial(SKIN_VERTEX.replace(/^out .*$/m, 'vec3 vP, vN, vRest; float vAo, vArm; int vPart;'), uniforms);
  const group = new THREE.Object3D();
  group.matrixAutoUpdate = false;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  group.add(mesh);
  scene.add(group);

  // ---------- scarf ----------
  const across = 4;
  const count = TAILS.reduce((a, t) => a + t.n * across, 0);
  const sp = new Float32Array(count * 3);
  const sn = new Float32Array(count * 3);
  const su = new Float32Array(count * 3);
  const si: number[] = [];
  {
    let b = 0;
    TAILS.forEach((t, ti) => {
      for (let i = 0; i < t.n; i++)
        for (let k = 0; k < across; k++) {
          su.set([(i / (t.n - 1)) * t.len, k / (across - 1), ti], (b + i * across + k) * 3);
          if (i && k) {
            const a = b + i * across + k;
            si.push(a, a - 1, a - across - 1, a, a - across - 1, a - across);
          }
        }
      b += t.n * across;
    });
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3).setUsage(THREE.DynamicDrawUsage));
  sg.setAttribute('normal', new THREE.BufferAttribute(sn, 3).setUsage(THREE.DynamicDrawUsage));
  sg.setAttribute('aUv', new THREE.BufferAttribute(su, 3));
  sg.setIndex(si);
  const FRINGE = `float len = vUv.z < 0.5 ? ${TAILS[0].len.toFixed(2)} : ${TAILS[1].len.toFixed(2)}; if (vUv.x > len - 0.075 && fract(vUv.y * 9.0) > 0.52) discard;`;
  const sv = 'in vec3 aUv; out vec3 vP, vN, vUv; void main() { vP = position; vN = normal; vUv = aUv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }';
  const scarfMat = material({
    vertex: sv,
    side: THREE.DoubleSide,
    fragment: `in vec3 vP, vN, vUv; ${CLOTH_LIGHT}
      void main() {
        ${FRINGE}
        vec3 V = normalize(uEye - vP), N = normalize(vN); if (dot(N, V) < 0.0) N = -N;
        vec2 k = vec2(vUv.y * 2.0 + 0.10 * sin(vUv.x * 9.0), vUv.x * 6.6 + 0.22 * sin(vUv.x * 5.0 + vUv.z)); float chk = mod(floor(k.x) + floor(k.y), 2.0);
        vec3 c = mix(vec3(0.74, 0.42, 0.030), vec3(0.74, 0.65, 0.46), chk * 0.85);
        c = mix(c, vec3(0.42, 0.22, 0.03), 0.6 * step(0.86, fract(k.y)) * chk);
        c *= 0.80 + 0.28 * abs(sin(vUv.x * 420.0)); if (vUv.x > len - 0.075) c = vec3(0.80, 0.70, 0.48);
        float vis = riderShadow(vP, N);
        // Thin wool lights up when the sun is behind it.
        vec3 o = riderLight(c, N, V, 0.95, vis, 0.35) + c * c * uSunCol * vis * sat(-dot(N, uSun)) * 0.85;
        outColor = vec4(o, 1.0);
      }`,
  });
  const scarfShadow = depthMaterial(sv.replace('out vec3 vP, vN, vUv;', 'vec3 vP, vN; out vec3 vUv;'), {}, `in vec3 vUv; void main() { ${FRINGE} outColor = vec4(1.0); }`);
  const scarf = new THREE.Mesh(sg, scarfMat);
  scarf.frustumCulled = false;
  scene.add(scarf);
  for (const s of shadowScenes) {
    const a = new THREE.Mesh(geo, shadowMat);
    a.frustumCulled = false;
    a.matrixAutoUpdate = false;
    a.matrix = group.matrix;
    a.matrixWorldAutoUpdate = true;
    const b = new THREE.Mesh(sg, scarfShadow);
    b.frustumCulled = false;
    s.add(a, b);
  }
  const chains = TAILS.map((t) => ({ p: Array.from({ length: t.n }, () => v3()), v: Array.from({ length: t.n }, () => v3()) }));
  let fresh = true;

  // ---------- posing ----------
  const q = (axis: V3, a: number) => new THREE.Quaternion().setFromAxisAngle(axis, a);
  const X = v3(1, 0, 0);
  const Y = v3(0, 1, 0);
  const Z = v3(0, 0, 1);
  const m4 = new THREE.Matrix4();
  const basis = (dir: V3, pole: V3) => {
    const a = dir.clone().normalize();
    const c = new THREE.Vector3().crossVectors(a, pole).normalize();
    const b = new THREE.Vector3().crossVectors(c, a);
    return new THREE.Matrix4().makeBasis(a, b, c);
  };
  /** Rotation taking a limb from its rest direction and bend plane to the posed ones. */
  const aim = (restDir: V3, restPole: V3, dir: V3, pole: V3) =>
    new THREE.Quaternion().setFromRotationMatrix(basis(dir, pole).multiply(basis(restDir, restPole).transpose()));
  const set = (name: string, at: V3, rot: THREE.Quaternion, size = 1) => {
    const i = id[name];
    mats[i].compose(at, rot, new THREE.Vector3(size, size, size));
    m4.makeTranslation(-restHead[i].x, -restHead[i].y, -restHead[i].z);
    mats[i].multiply(m4);
  };
  const posed: Record<string, V3> = {};
  const offset = (parent: V3, rot: THREE.Quaternion, a: string, b: string) => rest[b].clone().sub(rest[a]).applyQuaternion(rot).add(parent);
  const elbowOut = v3();
  const pom = { p: v3(), v: v3() };
  const prevHead = v3();
  const tmp = v3();
  const wind = v3();

  const pose = (p: RiderPose, dt: number) => {
    group.matrix.compose(p.position, p.quaternion, v3(1, 1, 1));
    group.matrixWorld.copy(group.matrix);
    const m = p.regular ? 1 : -1;
    const c = clamp(p.crouch, -0.35, 1);
    const tip = p.tip + 0.16 + Math.max(0, c) * 0.62;
    const pelvis = rest.pelvis.clone().add(v3(-0.10 * Math.max(0, c) - 0.02, -0.33 * c, -0.02 * m));
    if (p.hips) pelvis.add(p.hips);
    // Rotations about the chest's own axes, shared out along the spine.
    const spineRot = (k: number) => q(Y, p.twist * m * k * k).multiply(q(X, p.bend * k)).multiply(q(Z, -(tip - 0.16) * k));
    const r0 = spineRot(0.35);
    const r1 = spineRot(0.7);
    const r2 = spineRot(1);
    const spine = offset(pelvis, r0, 'pelvis', 'spine');
    const chest = offset(spine, r1, 'spine', 'chest');
    const neck = offset(chest, r2, 'chest', 'neck');
    // The face looks down the hill whatever the chest is doing.
    const yaw = clamp((Math.PI / 2 - 0.25) * m + p.look * m, -1.5, 1.5);
    const headRot = q(Y, yaw).multiply(q(Z, 0.10 - 0.15 * Math.max(0, c)));
    const neckRot = r2.clone().slerp(headRot, 0.5);
    const skull = offset(neck, neckRot, 'neck', 'head');
    set('pelvis', pelvis, r0);
    set('spine', spine, r1);
    set('chest', chest, r2);
    set('neck', neck, neckRot);
    set('head', skull, headRot, 1.03);
    set('board', v3(), new THREE.Quaternion());
    Object.assign(posed, { pelvis, spine, chest, neck, head: skull });

    for (const [k, side] of [['L', -1], ['R', 1]] as const) {
      const hip = offset(pelvis, r0, 'pelvis', `hip${k}`);
      const ankle = rest[`ankle${k}`];
      const la = 0.43;
      const lb = 0.42;
      const d = ankle.clone().sub(hip);
      const len = Math.min(d.length(), (la + lb) * 0.998);
      const u = d.normalize();
      const a = (la * la - lb * lb + len * len) / (2 * len);
      const pole = v3(1, 0, side * (0.35 - 0.25 * Math.max(0, c)));
      const bend = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
      const knee = hip.clone().addScaledVector(u, a).addScaledVector(bend, Math.sqrt(Math.max(la * la - a * a, 0)));
      const rp = v3(1, 0, side * 0.35);
      set(`thigh${k}`, hip, aim(rest[`knee${k}`].clone().sub(rest[`hip${k}`]), rp, knee.clone().sub(hip), pole));
      set(`shin${k}`, knee, aim(ankle.clone().sub(rest[`knee${k}`]), rp, ankle.clone().sub(knee), pole));
      set(`foot${k}`, ankle, new THREE.Quaternion());
      posed[`knee${k}`] = knee;

      const arm = p.arms[k === 'L' ? 0 : 1];
      const shoulder = offset(chest, r2, 'chest', `shoulder${k}`);
      const up = v3(arm.upper.x * m, arm.upper.y, arm.upper.z * m).normalize();
      const fo = v3(arm.fore.x * m, arm.fore.y, arm.fore.z * m).normalize();
      // Keep sleeves out of the ribs.
      const outward = v3(0, 0, side).applyQuaternion(r2);
      const into = up.dot(outward);
      if (into < 0.22) up.addScaledVector(outward, 0.22 - into).normalize();
      const elbow = shoulder.clone().addScaledVector(up, 0.285);
      const wrist = elbow.clone().addScaledVector(fo, 0.255);
      const ru = rest[`elbow${k}`].clone().sub(rest[`shoulder${k}`]).normalize();
      const rf = rest[`wrist${k}`].clone().sub(rest[`elbow${k}`]).normalize();
      const rpole = v3(1, 0, 0);
      // The inside of the elbow faces wherever the forearm swings.
      elbowOut.copy(fo).addScaledVector(up, -fo.dot(up));
      const straight = 1 - clamp(elbowOut.length() * 2.5);
      elbowOut.normalize().multiplyScalar(1 - straight).addScaledVector(X, straight + 0.15);
      const qa = aim(ru, rpole, up, elbowOut);
      const fpole = elbowOut.clone().addScaledVector(up, -0.4);
      const qf = aim(rf, v3(1, 0.4, 0), fo, fpole);
      set(`upper${k}`, shoulder, qa);
      set(`fore${k}`, elbow, qf);
      set(`hand${k}`, wrist, qf);
      posed[`shoulder${k}`] = shoulder;
      posed[`elbow${k}`] = elbow;
      posed[`wrist${k}`] = wrist;
    }
    uniforms.uWind.value = clamp(p.velocity.length() / 18, 0.05, 1.5);

    // Pompom on a spring.
    tmp.copy(skull).applyMatrix4(group.matrix);
    if (fresh) prevHead.copy(tmp);
    if (dt > 0) {
      const jolt = tmp.clone().sub(prevHead).divideScalar(dt).sub(p.velocity);
      pom.v.addScaledVector(jolt.multiplyScalar(-0.10).addScaledVector(p.velocity, -0.012).sub(pom.p.clone().multiplyScalar(16)), dt * 14).multiplyScalar(Math.exp(-dt * 7));
      pom.p.addScaledVector(pom.v, dt).clampLength(0, 0.03);
      uniforms.uPom.value.copy(pom.p).applyQuaternion(p.quaternion.clone().invert());
    }
    prevHead.copy(tmp);
    simulateScarf(p, dt);
  };

  const simulateScarf = (p: RiderPose, dt: number) => {
    const t0 = performance.now() / 1000;
    const steps = fresh ? 90 : Math.max(1, Math.min(4, Math.ceil(dt / 0.009)));
    const h = fresh ? 0.012 : dt / steps;
    const ribs = [posed.pelvis, posed.spine, posed.chest, posed.neck].map((v) => v.clone().applyMatrix4(group.matrix));
    let b = 0;
    TAILS.forEach((tail, ti) => {
      const { p: P, v: Vv } = chains[ti];
      const anchor = tail.at.clone().applyMatrix4(mats[id.neck]).applyMatrix4(group.matrix);
      const segLen = tail.len / (tail.n - 1);
      if (fresh) P.forEach((q2, i) => q2.copy(anchor).add(v3(0, -0.2 * i * segLen, i * segLen)));
      for (let s = 0; s < steps && h > 0; s++) {
        const time = t0 + s * h;
        // Particles live in a frame that slides with the rider, so the wind is minus our velocity.
        wind.copy(p.velocity).multiplyScalar(-1);
        const speed = wind.length();
        for (let i = 1; i < tail.n; i++) {
          const f = i / tail.n;
          const gust = 0.16 + 0.05 * speed;
          tmp.copy(wind).add(v3(Math.sin(time * 9 + i * 0.62 + ti * 2) * gust * 7.0, Math.cos(time * 11.3 + i * 0.70 + ti) * gust * 8.4 + 1.0, Math.sin(time * 7.7 + i * 0.6) * gust * 2));
          Vv[i].addScaledVector(tmp.sub(Vv[i]), clamp(h * 2.3 * (0.8 + f)));
          Vv[i].y -= 9.8 * h;
        }
        const prev = P.map((q2) => q2.clone());
        for (let i = 1; i < tail.n; i++) P[i].addScaledVector(Vv[i], h);
        P[0].copy(anchor);
        for (let it = 0; it < 5; it++) {
          for (let i = 1; i < tail.n; i++) {
            tmp.subVectors(P[i], P[i - 1]);
            const l = tmp.length() || 1e-5;
            const k = (l - segLen) / l;
            if (i === 1) P[i].addScaledVector(tmp, -k);
            else {
              P[i].addScaledVector(tmp, -k * 0.5);
              P[i - 1].addScaledVector(tmp, k * 0.5);
            }
          }
          for (let i = 2; i < tail.n; i++)
            for (const [j, rr] of [[0, 0.24], [1, 0.24], [2, 0.23], [3, 0.14]] as const) {
              tmp.subVectors(P[i], ribs[j]);
              const l = tmp.length();
              if (l < rr) P[i].addScaledVector(tmp, (rr - l) / Math.max(l, 1e-4));
            }
        }
        for (let i = 1; i < tail.n; i++) Vv[i].subVectors(P[i], prev[i]).divideScalar(h).multiplyScalar(0.995);
      }
      // Skin the ribbon, rippling its width as it streams.
      const side = v3();
      const tan = v3();
      const nrm = v3();
      const last = v3(0, 1, 0).applyQuaternion(p.quaternion);
      for (let i = 0; i < tail.n; i++) {
        tan.subVectors(P[Math.min(tail.n - 1, i + 1)], P[Math.max(0, i - 1)]).normalize();
        side.copy(last).addScaledVector(tan, -last.dot(tan)).normalize();
        const twist = Math.sin(t0 * 6.5 - i * 0.55 + ti * 1.7) * 0.15 * (0.3 + i / tail.n) + 0.03;
        side.applyAxisAngle(tan, twist);
        last.copy(side);
        // Lean the ribbon towards the lens so it never thins to a wire.
        tmp.subVectors(shared.uEye.value, P[i]).cross(tan).normalize();
        if (tmp.dot(side) < 0) tmp.negate();
        side.lerp(tmp, 0.5).normalize();
        nrm.crossVectors(tan, side);
        const gather = lerp(0.55, 1, clamp(i / 3));
        for (let k = 0; k < across; k++) {
          const e = (k / (across - 1) - 0.5) * tail.width * gather;
          const cup = Math.sin((k / (across - 1)) * Math.PI) * 0.016 * Math.sin(t0 * 8 - i * 0.8);
          const j = (b + i * across + k) * 3;
          sp[j] = P[i].x + side.x * e + nrm.x * cup;
          sp[j + 1] = P[i].y + side.y * e + nrm.y * cup;
          sp[j + 2] = P[i].z + side.z * e + nrm.z * cup;
          const bow = (k / (across - 1) - 0.5) * 0.9;
          sn[j] = nrm.x + side.x * bow;
          sn[j + 1] = nrm.y + side.y * bow;
          sn[j + 2] = nrm.z + side.z * bow;
        }
      }
      b += tail.n * across;
    });
    fresh = false;
    sg.attributes.position.needsUpdate = sg.attributes.normal.needsUpdate = true;
  };

  let lastPos: V3 | null = null;
  return {
    group,
    pose(p, dt) {
      // Carry the scarf along with the rider before simulating it against the wind.
      if (lastPos && !fresh) {
        tmp.subVectors(p.position, lastPos);
        const shift = tmp.clone();
        for (const c of chains) for (const q2 of c.p) q2.add(shift);
      }
      lastPos = (lastPos ?? v3()).copy(p.position);
      pose(p, dt);
    },
    joint: (name, out) => out.copy(posed[name] ?? rest[name]).applyMatrix4(group.matrix),
    settle() {
      fresh = true;
      chains.forEach((c) => c.v.forEach((q2) => q2.set(0, 0, 0)));
    },
    dispose() {
      for (const g of [geo, sg]) g.dispose();
      for (const x of [mat, shadowMat, scarfMat, scarfShadow]) x.dispose();
    },
  };
}
