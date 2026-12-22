import * as THREE from 'three';
import { Mesher, type V3 } from './mesher';
import { M } from './shaders';
import survey from './survey.json';
import { HOUSES, PATCHES, POOLS, ROADS, ZEBRA } from './town';

const G = survey.ground;
const cm = (i: number, j: number) => G.cm[Math.min(Math.max(j, 0), G.n - 1) * G.n + Math.min(Math.max(i, 0), G.n - 1)];
const BASE = cm((G.n - 1) / 2, (G.n - 1) / 2);

/** Ground height in metres relative to number 200, from the LiDAR grid through a quadratic B-spline. */
export function ground(x: number, z: number): number {
  const u = (x + G.half) / G.step, v = (z + G.half) / G.step;
  const i = Math.round(u), j = Math.round(v), a = u - i, b = v - j;
  const wx = [0.5 * (0.5 - a) ** 2, 0.75 - a * a, 0.5 * (0.5 + a) ** 2], wz = [0.5 * (0.5 - b) ** 2, 0.75 - b * b, 0.5 * (0.5 + b) ** 2];
  let h = 0;
  for (let q = 0; q < 3; q++) for (let p = 0; p < 3; p++) h += wx[p] * wz[q] * cm(i + p - 1, j + q - 1);
  return (h - BASE) / 100;
}

export function inside(p: [number, number][], x: number, z: number) {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i], [bx, bz] = p[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit;
  }
  return hit;
}
export const roadAt = (x: number, z: number) => ROADS.find((r) => inside(r.p, x, z));

export const SPAN = 280;

/** Which wash goes where: red is road, green is garden, blue is gravel, black is path. */
export function groundMask(): THREE.Texture {
  const size = 2048;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const k = size / SPAN;
  const shape = (p: ArrayLike<number>) => {
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo((p[i] + SPAN / 2) * k, (p[i + 1] + SPAN / 2) * k);
    g.closePath();
  };
  g.fillStyle = '#000';
  g.fillRect(0, 0, size, size);
  g.filter = 'blur(1.6px)'; // Safari ignores this and gets slightly crisper edges
  g.fillStyle = '#0f0';
  for (const l of survey.lots) {
    shape(l);
    g.fill();
  }
  for (const p of PATCHES) {
    shape(p.p.flat());
    g.fillStyle = p.k === 'gravel' ? '#00f' : p.k === 'grass' ? '#0f0' : '#000';
    g.fill();
  }
  // Shops open straight onto the footpath.
  g.fillStyle = '#000';
  for (const h of HOUSES) if (h.shop || h.awn || (h.special && h.special !== 'watchhouse')) {
    const [ax, az, bx, bz] = h.f, l = Math.hypot(bx - ax, bz - az), nx = (-(bz - az) / l) * 5, nz = ((bx - ax) / l) * 5;
    shape([ax, az, bx, bz, bx + nx, bz + nz, ax + nx, az + nz]);
    g.fill();
  }
  g.fillStyle = '#f00';
  for (const r of ROADS) {
    shape(r.p.flat());
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.colorSpace = THREE.NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
}

export function groundGeometry(): THREE.BufferGeometry {
  const R = 152, step = 1.45, n = Math.ceil((R * 2) / step) + 1;
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], id = new Int32Array(n * n).fill(-1);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = -R + i * step, z = -R + j * step;
      if (Math.hypot(x, z) > R) continue;
      id[j * n + i] = pos.length / 3;
      pos.push(x, ground(x, z), z);
      const v = new THREE.Vector3(ground(x - 1, z) - ground(x + 1, z), 2, ground(x, z - 1) - ground(x, z + 1)).normalize();
      nor.push(v.x, v.y, v.z);
    }
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = id[j * n + i], b = id[j * n + i + 1], c = id[(j + 1) * n + i], d = id[(j + 1) * n + i + 1];
      if (a >= 0 && b >= 0 && c >= 0) idx.push(a, c, b);
      if (b >= 0 && c >= 0 && d >= 0) idx.push(b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/** Lies a strip on the ground, in short pieces so it follows the slope. */
export function strip(m: Mesher, ax: number, az: number, bx: number, bz: number, w: number, c: string, kind: number, lift = 0.03) {
  const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 1.5));
  const px = (-(bz - az) / l) * (w / 2), pz = ((bx - ax) / l) * (w / 2);
  const at = (t: number, s: number): V3 => {
    const x = ax + (bx - ax) * t + px * s, z = az + (bz - az) * t + pz * s;
    return [x, ground(x, z) + lift, z];
  };
  for (let i = 0; i < n; i++) m.poly([at(i / n, 1), at((i + 1) / n, 1), at((i + 1) / n, -1), at(i / n, -1)], c, kind);
}

const LIMIT = 134;

/** Sandstone kerbs, lane paint, the zebra crossing and backyard pools. */
export function streetworks(m: Mesher) {
  const STONE = '#cdbfa4', PAINT = '#f3f0e6';
  for (const r of ROADS)
    for (let i = 0; i < r.p.length; i++) {
      const [ax, az] = r.p[i], [bx, bz] = r.p[(i + 1) % r.p.length];
      const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 1.7));
      const cut = Array.from({ length: n + 1 }, (_, k) => k / n), where = (t: number) => {
        const x = ax + (bx - ax) * t, z = az + (bz - az) * t, px = (-(bz - az) / l) * 0.4, pz = ((bx - ax) / l) * 0.4;
        return (roadAt(x + px, z + pz) ? 1 : 0) + (roadAt(x - px, z - pz) ? 2 : 0);
      };
      // Where a kerb runs into a side street, find the corner instead of overshooting it.
      for (let k = n; k > 0; k--) {
        let a = cut[k - 1], b = cut[k];
        const from = where(a + 1e-4);
        if (from === where(b - 1e-4)) continue;
        for (let q = 0; q < 7; q++) { const t = (a + b) / 2; if (where(t) === from) a = t; else b = t; }
        if (b - cut[k - 1] > 0.02 / l && cut[k] - b > 0.02 / l) cut.splice(k, 0, b);
      }
      for (let k = 0; k + 1 < cut.length; k++) {
        const x0 = ax + (bx - ax) * cut[k], z0 = az + (bz - az) * cut[k], x1 = ax + (bx - ax) * cut[k + 1], z1 = az + (bz - az) * cut[k + 1];
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, px = -(bz - az) / l, pz = (bx - ax) / l;
        if (Math.hypot(mx, mz) > LIMIT) continue;
        const left = !!roadAt(mx + px * 0.4, mz + pz * 0.4), right = !!roadAt(mx - px * 0.4, mz - pz * 0.4);
        if (left === right) continue;
        const s = left ? -1 : 1; // kerb sits on the side that isn't road
        const P = (x: number, z: number, o: number, y: number): V3 => [x + px * o * s, ground(x, z) + y, z + pz * o * s];
        const top = [P(x0, z0, 0, 0.12), P(x1, z1, 0, 0.12), P(x1, z1, 0.26, 0.12), P(x0, z0, 0.26, 0.12)];
        const face = [P(x0, z0, 0, -0.05), P(x1, z1, 0, -0.05), P(x1, z1, 0, 0.12), P(x0, z0, 0, 0.12)];
        const back = [P(x0, z0, 0.26, 0.12), P(x1, z1, 0.26, 0.12), P(x1, z1, 0.26, -0.05), P(x0, z0, 0.26, -0.05)];
        const col = (Math.floor(mx * 0.6) + Math.floor(mz * 0.6)) % 3 ? STONE : '#bfae92';
        for (const q of [top, face, back]) m.poly(s > 0 ? q.reverse() : q, col, M.RENDER);
      }
    }
  // Darling Street's centre line.
  const mid = (x: number) => -23.35 - (x + 20) * 0.052 + (x > 0 ? -0.9 : 0) * Math.min(x / 20, 1);
  for (let x = -118; x < 118; x += 6) if (x + 3 < ZEBRA.x0 - 3 || x > ZEBRA.x1 + 3) strip(m, x, mid(x), x + 3, mid(x + 3), 0.14, PAINT, M.MARK);
  strip(m, -16, mid(-16), 2, mid(2), 0.14, PAINT, M.MARK, 0.034);
  // Zebra bars run along the street.
  const { x0, x1, z0, z1 } = ZEBRA;
  for (let z = z0 + 0.7; z < z1 - 0.3; z += 1.12) strip(m, x0 + 2.8, z + 0.05, x1 - 2.6, z - 0.12, 0.6, PAINT, M.MARK);
  // Piano keys, long and short, on the ramps either side.
  for (const [x, way] of [[x0, 1], [x1, -1]]) {
    strip(m, x, z0 + 0.4, x, z1 - 0.2, 0.16, PAINT, M.MARK);
    for (let z = z0 + 0.6, k = 0; z < z1 - 0.2; z += 0.52, k++) strip(m, x, z, x + way * (k % 2 ? 0.85 : 1.75), z - 0.03, 0.24, PAINT, M.MARK);
  }
  // Give-way lines at the side streets.
  for (const [ax, az, bx, bz] of [[-46.2, -16.4, -42, -16.6], [21.6, -20, 25, -20.2], [-83.4, -29, -83.4, -34], [-88.4, -30.4, -84, -30.6]]) strip(m, ax, az, bx, bz, 0.2, PAINT, M.MARK);
  for (const p of POOLS) {
    const y = Math.max(...p.p.map(([x, z]) => ground(x, z))) + 0.12;
    m.poly([...p.p].reverse().map(([x, z]): V3 => [x, y, z]), p.c, M.WATER);
    p.p.forEach(([ax, az], i) => {
      const [bx, bz] = p.p[(i + 1) % p.p.length];
      strip(m, ax, az, bx, bz, 0.7, '#e2d4b8', M.RENDER, 0.16);
    });
  }
}
