/**
 * The Fitter's strings. A pose is a flat set of numbers in his own space (+Z forwards, +X his left, feet on y 0), so acts
 * can be mixed and any jump between them carried over and faded out instead of popping.
 */
import * as THREE from 'three';

export const KEYS = [
  // whole body: pitch and yaw about a pivot at height rh, lift, squash
  'rp', 'rh', 'ry', 'ru', 'sq',
  // pelvis: offset from standing height, then absolute pitch, yaw, roll
  'hx', 'hy', 'hz', 'hp', 'hw', 'hr',
  // ribcage: absolute pitch (stoop), yaw (twist), roll
  'bp', 'bw', 'br',
  // right arm: upper, fore, tool shaft, tool edge (directions)
  'ux', 'uy', 'uz', 'fx', 'fy', 'fz', 'tx', 'ty', 'tz', 'ex', 'ey', 'ez',
  // left arm: upper, bolt-on, its palm
  'vx', 'vy', 'vz', 'gx', 'gy', 'gz', 'px', 'py', 'pz',
  // shoulder shrugs, up and forwards
  'sr', 'sl', 'qr', 'ql',
  // lamp: absolute pitch (down is +), yaw, roll; neck slack
  'lp', 'lw', 'lr', 'nk',
  // lids: how far shut (1 = resting, 2.3 = shut), tilt (+ is weary), left minus right; where the filament looks; its size
  'li', 'lt', 'ld', 'wx', 'wy', 'wk',
  // soup: flask out, tool hung on the belt
  'fk', 'hb',
] as const;
export type Key = (typeof KEYS)[number];
export type Pose = Record<Key, number>;
export const blank = (): Pose => Object.fromEntries(KEYS.map((k) => [k, 0])) as Pose;

export type Dir = readonly [number, number, number];
/** A direction from a yaw (+ is his left) and an elevation. */
export const dir = (yaw: number, up: number): Dir => [Math.sin(yaw) * Math.cos(up), Math.sin(up), Math.cos(yaw) * Math.cos(up)];
/** A direction in the plane he faces: 0 is forwards, PI/2 up, PI behind. `out` leans it sideways. */
export const wheel = (a: number, out = 0): Dir => [out, Math.sin(a), Math.cos(a)];

type Limb = 'u' | 'f' | 't' | 'e' | 'v' | 'g' | 'p';
export const aim = (q: Pose, l: Limb, d: Dir): void => {
  q[`${l}x` as Key] = d[0];
  q[`${l}y` as Key] = d[1];
  q[`${l}z` as Key] = d[2];
};
export const mix = (a: Pose, b: Pose, k: number): void => {
  if (k <= 0) return;
  for (const n of KEYS) a[n] += (b[n] - a[n]) * k;
};

const X = new THREE.Vector3();
const Y = new THREE.Vector3();
const Z = new THREE.Vector3();
const M = new THREE.Matrix4();
/** Orientation whose +Y runs along `along` (or against it) and whose +Z is as near `front` as it can be. */
export function frameOf(out: THREE.Quaternion, along: THREE.Vector3, front: THREE.Vector3, down = false): THREE.Quaternion {
  Y.copy(along).normalize();
  if (down) Y.negate();
  Z.copy(front).addScaledVector(Y, -front.dot(Y));
  if (Z.lengthSq() < 1e-5) Z.set(0, Y.z > 0 ? 1 : -1, 0.01).addScaledVector(Y, -Z.dot(Y));
  Z.normalize();
  X.crossVectors(Y, Z);
  return out.setFromRotationMatrix(M.makeBasis(X, Y, Z));
}
