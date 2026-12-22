/**
 * Pose solver: a port of tools/cat/rig.py (scripts/test-pet-the-cat.mjs compares the two).
 *
 * A pose is 115 plain numbers, so poses blend by lerping them. Legs are solved from the paws
 * up, which is what keeps planted feet planted.
 */
import type { CatData, PoseSource } from './data';

export const POS = 0;
export const ROT = 3;
export const SPINE = 6; // 7 joints × 3 euler degrees
export const TAIL = 27; // 9 joints × 3
export const JAW = 54;
export const LEGS = 55; // 4 legs × (ball, foot, toe, pole, scap) × 3
export const LEG = 15;
export const POSE_SIZE = LEGS + LEG * 4;
export const BALL = 0;
export const FOOT = 3;
export const TOE = 6;
export const POLE = 9;
export const SCAP = 12;

const SPINE_NAMES = ['pelvis', 'lumbar', 'thorax', 'chest', 'neck1', 'neck2', 'head'];
export const LEG_NAMES = ['FL', 'FR', 'HL', 'HR'] as const;
const DEG = Math.PI / 180;

export type Pose = Float32Array;

export function flattenPose(p: PoseSource): Pose {
  const o = new Float32Array(POSE_SIZE);
  o.set(p.pos, POS);
  o.set(p.rot, ROT);
  SPINE_NAMES.forEach((n, i) => o.set(p.spine[n], SPINE + i * 3));
  p.tail.forEach((t, i) => o.set(t, TAIL + i * 3));
  o[JAW] = p.jaw;
  LEG_NAMES.forEach((n, i) => {
    const l = p.legs[n];
    const at = LEGS + i * LEG;
    o.set(l.ball, at + BALL);
    o.set(l.foot, at + FOOT);
    o.set(l.toe, at + TOE);
    o.set(l.pole, at + POLE);
    o.set(l.scap, at + SCAP);
  });
  return o;
}

/** Yaw · pitch · roll in degrees, written as a row-major 3×3 at `o`. */
export function euler(m: Float32Array | Float64Array, o: number, p: number, y: number, r: number) {
  const cx = Math.cos(p * DEG), sx = Math.sin(p * DEG);
  const cy = Math.cos(y * DEG), sy = Math.sin(y * DEG);
  const cz = Math.cos(r * DEG), sz = Math.sin(r * DEG);
  m[o] = cy * cz + sy * sx * sz;
  m[o + 1] = -cy * sz + sy * sx * cz;
  m[o + 2] = sy * cx;
  m[o + 3] = cx * sz;
  m[o + 4] = cx * cz;
  m[o + 5] = -sx;
  m[o + 6] = -sy * cz + cy * sx * sz;
  m[o + 7] = sy * sz + cy * sx * cz;
  m[o + 8] = cy * cx;
}

type M = Float32Array | Float64Array;
function mul(out: M, o: number, a: M, i: number, b: M, j: number) {
  for (let r = 0; r < 3; r++) {
    const x = a[i + r * 3], y = a[i + r * 3 + 1], z = a[i + r * 3 + 2];
    for (let c = 0; c < 3; c++) out[o + r * 3 + c] = x * b[j + c] + y * b[j + 3 + c] + z * b[j + 6 + c];
  }
}

export interface Extra {
  /** Ear pitch, yaw, roll in degrees: left then right. */
  ears: number[];
  /** Per tail joint scale is shared: 1 = full length. */
  tail: number;
  /** Extra pitch, yaw, roll for the 7 spine joints, about the cat's own upright axes whatever the pose. */
  turn?: Float32Array;
}

export class Rig {
  readonly n: number;
  readonly R: Float64Array;
  readonly X: Float64Array;
  readonly J: Float64Array;
  readonly id: Record<string, number> = {};
  private data: CatData;
  private parent: number[];
  private kind: { spine: number; tail: number; scap: number; ear: number; jaw: boolean }[];
  private legs: { u: number; l: number; f: number; t: number; p: number; a: number; b: number; Fu: Float64Array; Fl: Float64Array }[];
  private L = new Float64Array(9);
  private T = new Float64Array(9);

  constructor(data: CatData) {
    this.data = data;
    const { bones } = data;
    this.n = bones.length;
    this.R = new Float64Array(9 * this.n);
    this.X = new Float64Array(3 * this.n);
    this.J = new Float64Array(3 * this.n);
    this.parent = bones.map((b) => b.parent);
    bones.forEach((b, i) => {
      this.id[b.name] = i;
      this.J.set(b.at, i * 3);
    });
    this.kind = bones.map(({ name }) => ({
      spine: SPINE_NAMES.indexOf(name),
      tail: name.startsWith('tail') ? Number(name.slice(4)) : -1,
      scap: name === 'scapL' ? 0 : name === 'scapR' ? 1 : -1,
      ear: name === 'earL' ? 0 : name === 'earR' ? 1 : -1,
      jaw: name === 'jaw',
    }));
    this.legs = LEG_NAMES.map((n) => {
      const side = n[1], front = n[0] === 'F';
      const names = front ? ['hume', 'fore', 'hand', 'toeF'] : ['femu', 'tibi', 'meta', 'toeH'];
      const [u, l, f, t] = names.map((b) => this.id[b + side]);
      const at = (i: number) => [this.J[i * 3], this.J[i * 3 + 1], this.J[i * 3 + 2]];
      const sub = (p: number[], q: number[]) => p.map((v, i) => v - q[i]);
      const U = sub(at(l), at(u)), K = sub(at(f), at(l)), W = sub(at(f), at(u));
      const h = [W[1] * U[2] - W[2] * U[1], W[2] * U[0] - W[0] * U[2], W[0] * U[1] - W[1] * U[0]];
      const hl = Math.hypot(...h);
      const Fu = new Float64Array(9), Fl = new Float64Array(9);
      frame(Fu, U[0], U[1], U[2], h[0] / hl, h[1] / hl, h[2] / hl);
      frame(Fl, K[0], K[1], K[2], h[0] / hl, h[1] / hl, h[2] / hl);
      return { u, l, f, t, p: this.parent[u], a: Math.hypot(...U), b: Math.hypot(...K), Fu, Fl };
    });
  }

  solve(P: Pose, extra?: Extra) {
    const { R, X, J, L, T, parent, kind } = this;
    const root = new Float64Array(9);
    euler(root, 0, P[ROT], P[ROT + 1], P[ROT + 2]);
    for (let b = 0; b < this.n; b++) {
      const k = kind[b];
      if (k.spine >= 0) euler(L, 0, P[SPINE + k.spine * 3], P[SPINE + k.spine * 3 + 1], P[SPINE + k.spine * 3 + 2]);
      else if (k.tail >= 0) euler(L, 0, P[TAIL + k.tail * 3], P[TAIL + k.tail * 3 + 1], P[TAIL + k.tail * 3 + 2]);
      else if (k.jaw) euler(L, 0, (-this.data.ajar * (1 - P[JAW])) / DEG, 0, 0);
      else if (k.scap >= 0) {
        const o = LEGS + k.scap * LEG + SCAP;
        euler(L, 0, P[o], P[o + 1], P[o + 2]);
      } else if (k.ear >= 0 && extra) euler(L, 0, extra.ears[k.ear * 3], extra.ears[k.ear * 3 + 1], extra.ears[k.ear * 3 + 2]);
      else euler(L, 0, 0, 0, 0);
      const p = parent[b];
      if (p < 0) {
        mul(R, b * 9, root, 0, L, 0);
        X[b * 3] = P[POS];
        X[b * 3 + 1] = P[POS + 1];
        X[b * 3 + 2] = P[POS + 2];
      } else {
        mul(R, b * 9, R, p * 9, L, 0);
        const s = k.tail > 0 && extra ? extra.tail : 1;
        this.carry(p, b, s);
      }
      if (k.spine >= 0 && extra?.turn) {
        const o = k.spine * 3, w = extra.turn;
        if (w[o] || w[o + 1] || w[o + 2]) {
          euler(L, 0, w[o], w[o + 1], w[o + 2]);
          T.set(R.subarray(b * 9, b * 9 + 9));
          mul(R, b * 9, L, 0, T, 0);
        }
      }
    }
    for (let i = 0; i < 4; i++) {
      const { u, l, f, t, p, a, b, Fu, Fl } = this.legs[i];
      const o = LEGS + i * LEG;
      euler(R, f * 9, P[o + FOOT], P[o + FOOT + 1], P[o + FOOT + 2]);
      euler(R, t * 9, P[o + TOE], P[o + TOE + 1], P[o + TOE + 2]);
      this.carry(p, u, 1);
      const hx = X[u * 3], hy = X[u * 3 + 1], hz = X[u * 3 + 2];
      const jx = J[t * 3] - J[f * 3], jy = J[t * 3 + 1] - J[f * 3 + 1], jz = J[t * 3 + 2] - J[f * 3 + 2];
      const F = f * 9;
      const ox = R[F] * jx + R[F + 1] * jy + R[F + 2] * jz;
      const oy = R[F + 3] * jx + R[F + 4] * jy + R[F + 5] * jz;
      const oz = R[F + 6] * jx + R[F + 7] * jy + R[F + 8] * jz;
      let dx = P[o] - ox - hx, dy = P[o + 1] - oy - hy, dz = P[o + 2] - oz - hz;
      const D = Math.hypot(dx, dy, dz) || 1e-6;
      const Dm = Math.min(Math.max(D, Math.abs(a - b) + 0.6), (a + b) * 0.995);
      dx /= D; dy /= D; dz /= D;
      let px = P[o + POLE], py = P[o + POLE + 1], pz = P[o + POLE + 2];
      const pd = px * dx + py * dy + pz * dz;
      px -= dx * pd; py -= dy * pd; pz -= dz * pd;
      const pl = Math.hypot(px, py, pz) || 1e-6;
      px /= pl; py /= pl; pz /= pl;
      const ca = (a * a + Dm * Dm - b * b) / (2 * a * Dm);
      const along = a * ca, out = a * Math.sqrt(Math.max(0, 1 - ca * ca));
      const kx = hx + dx * along + px * out, ky = hy + dy * along + py * out, kz = hz + dz * along + pz * out;
      const ax = hx + dx * Dm, ay = hy + dy * Dm, az = hz + dz * Dm;
      const nx = dy * pz - dz * py, ny = dz * px - dx * pz, nz = dx * py - dy * px;
      frame(T, kx - hx, ky - hy, kz - hz, nx, ny, nz);
      mulT(R, u * 9, T, Fu);
      frame(T, ax - kx, ay - ky, az - kz, nx, ny, nz);
      mulT(R, l * 9, T, Fl);
      X[l * 3] = kx; X[l * 3 + 1] = ky; X[l * 3 + 2] = kz;
      X[f * 3] = ax; X[f * 3 + 1] = ay; X[f * 3 + 2] = az;
      X[t * 3] = ax + ox; X[t * 3 + 1] = ay + oy; X[t * 3 + 2] = az + oz;
    }
  }

  /** Place joint b relative to its parent p. */
  private carry(p: number, b: number, s: number) {
    const { R, X, J } = this;
    const x = (J[b * 3] - J[p * 3]) * s, y = (J[b * 3 + 1] - J[p * 3 + 1]) * s, z = (J[b * 3 + 2] - J[p * 3 + 2]) * s;
    const o = p * 9;
    X[b * 3] = X[p * 3] + R[o] * x + R[o + 1] * y + R[o + 2] * z;
    X[b * 3 + 1] = X[p * 3 + 1] + R[o + 3] * x + R[o + 4] * y + R[o + 5] * z;
    X[b * 3 + 2] = X[p * 3 + 2] + R[o + 6] * x + R[o + 7] * y + R[o + 8] * z;
  }

  /** Where a rest-space point carried by bone b is now. */
  point(b: number, x: number, y: number, z: number, out: { x: number; y: number; z: number }) {
    const { R, X, J } = this;
    const o = b * 9;
    x -= J[b * 3]; y -= J[b * 3 + 1]; z -= J[b * 3 + 2];
    out.x = X[b * 3] + R[o] * x + R[o + 1] * y + R[o + 2] * z;
    out.y = X[b * 3 + 1] + R[o + 3] * x + R[o + 4] * y + R[o + 5] * z;
    out.z = X[b * 3 + 2] + R[o + 6] * x + R[o + 7] * y + R[o + 8] * z;
    return out;
  }
}

/** Columns: x along the bone, z along the hinge. */
function frame(m: Float64Array, x: number, y: number, z: number, hx: number, hy: number, hz: number) {
  const l = Math.hypot(x, y, z) || 1e-9;
  x /= l; y /= l; z /= l;
  m[0] = x; m[3] = y; m[6] = z;
  m[1] = hy * z - hz * y; m[4] = hz * x - hx * z; m[7] = hx * y - hy * x;
  m[2] = hx; m[5] = hy; m[8] = hz;
}

/** out = a · bᵀ */
function mulT(out: Float64Array, o: number, a: Float64Array, b: Float64Array) {
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) out[o + r * 3 + c] = a[r * 3] * b[c * 3] + a[r * 3 + 1] * b[c * 3 + 1] + a[r * 3 + 2] * b[c * 3 + 2];
}
