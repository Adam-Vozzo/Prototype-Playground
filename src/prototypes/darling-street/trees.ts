import * as THREE from 'three';
import { covered, type Chunks } from './buildings';
import { ground, verge } from './land';
import { hex, mixHex, rng, type RGB, type V3 } from './mesher';
import { M } from './shaders';
import type { Job, Section } from './section';
import type { TreeKind } from './town';

/** Billboarded brush dabs, gathered into one instanced draw. */
export class Leaves {
  place: number[] = [];
  leaf: number[] = [];
  col: number[] = [];
  add(x: number, y: number, z: number, size: number, n: V3, seed: number, c: RGB) {
    this.place.push(x, y, z, size);
    this.leaf.push(n[0], n[1], n[2], seed);
    this.col.push(c[0], c[1], c[2]);
  }
  /** Dabs over the upper part of an ellipsoid. */
  clump(c: V3, r: V3, count: number, size: number, tones: RGB[], rand: () => number, under = 0.35) {
    for (let i = 0; i < count; i++) {
      const y = 1 - (1 + under) * ((i + rand() * 0.8) / count), a = i * 2.39996 + rand() * 0.5, k = Math.sqrt(Math.max(0, 1 - y * y)), q = 0.9 + rand() * 0.2;
      const n: V3 = [Math.cos(a) * k, y, Math.sin(a) * k];
      this.add(c[0] + n[0] * r[0] * q, c[1] + n[1] * r[1] * q, c[2] + n[2] * r[2] * q, size * (0.7 + rand() * 0.6), n, 0.01 + rand() * 0.98, tones[Math.floor(rand() * tones.length)]);
    }
  }
  geometry() {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aPlace', new THREE.InstancedBufferAttribute(new Float32Array(this.place), 4));
    g.setAttribute('aLeaf', new THREE.InstancedBufferAttribute(new Float32Array(this.leaf), 4));
    g.setAttribute('aCol', new THREE.InstancedBufferAttribute(new Uint8Array(this.col), 3, true));
    g.instanceCount = this.col.length / 3;
    const box = new THREE.Box3(), v = new THREE.Vector3();
    for (let i = 0; i < this.place.length; i += 4) box.expandByPoint(v.fromArray(this.place, i));
    g.boundingSphere = box.expandByScalar(2).getBoundingSphere(new THREE.Sphere());
    return g;
  }
}

interface Habit { tones: string[]; bark: string; tall: (r: number) => number; clear: (r: number) => number; lobes: number; leaf: number; dense: number; flat: number; trunk: number }
const HABITS: Record<Exclude<TreeKind, 'palm' | 'shrub'>, Habit> = {
  fig: { tones: ['#4f6b45', '#5f7a4c', '#3f5a42', '#74874f', '#55704a'], bark: '#9a8d7c', tall: (r) => 4.4 + r * 1.05, clear: (r) => 2.7 + r * 0.12, lobes: 7, leaf: 1.15, dense: 7.2, flat: 0.62, trunk: 0.1 },
  plane: { tones: ['#8fae5b', '#a4bd66', '#7b9c55', '#b7c874', '#86a559'], bark: '#9a8b78', tall: (r) => 4 + r * 1.55, clear: () => 3, lobes: 6, leaf: 0.92, dense: 9, flat: 0.95, trunk: 0.07 },
  gum: { tones: ['#8da283', '#9fae88', '#7a937c', '#b2b88f'], bark: '#8d8274', tall: (r) => 6 + r * 1.7, clear: (r) => 3.4 + r * 0.45, lobes: 8, leaf: 0.95, dense: 6, flat: 0.55, trunk: 0.048 },
  jac: { tones: ['#c0abe2', '#cfbdec', '#b098da', '#dccff2', '#c4afe0', '#a9bd86'], bark: '#85776a', tall: (r) => (r > 4.6 ? 6 + r * 1.15 : 4 + r * 1.05), clear: (r) => (r > 4.6 ? 5.2 : 2.9), lobes: 7, leaf: 0.84, dense: 6.6, flat: 0.5, trunk: 0.052 },
  gold: { tones: ['#d2c358', '#dfd06c', '#bdb350', '#e6dc8a'], bark: '#93806a', tall: (r) => 3.4 + r * 1.35, clear: () => 2.3, lobes: 5, leaf: 0.85, dense: 8.6, flat: 0.85, trunk: 0.06 },
  leafy: { tones: ['#7f9c5c', '#93ab62', '#6c8a55', '#a6b96f', '#76956a'], bark: '#8f7d69', tall: (r) => 2.7 + r * 1.35, clear: (r) => (r > 4.4 ? 3.8 : r > 2.3 ? 1.9 : 1.1), lobes: 5, leaf: 0.82, dense: 8.6, flat: 0.9, trunk: 0.065 },
  autumn: { tones: ['#c46c4c', '#d58457', '#a8544a', '#dd9c62', '#b7614a'], bark: '#7f6b5e', tall: (r) => 2.7 + r * 1.35, clear: () => 1.6, lobes: 5, leaf: 0.8, dense: 8.6, flat: 0.88, trunk: 0.06 },
  lime: { tones: ['#b4cc52', '#c6d868', '#a3bd4a', '#d6e27e'], bark: '#85735f', tall: (r) => 3 + r * 1.3, clear: () => 2.2, lobes: 6, leaf: 0.8, dense: 7.6, flat: 0.7, trunk: 0.055 },
  plum: { tones: ['#6f4d54', '#85595d', '#5c4149', '#97696a'], bark: '#6d5c55', tall: (r) => 2.9 + r * 1.3, clear: () => 1.6, lobes: 6, leaf: 0.78, dense: 8.4, flat: 0.88, trunk: 0.05 },
  magnolia: { tones: ['#55724e', '#668257', '#47634a', '#7a9162', '#55724e', '#f3ead9'], bark: '#8d7f70', tall: (r) => 3 + r * 1.3, clear: () => 1.6, lobes: 5, leaf: 0.86, dense: 8.2, flat: 0.92, trunk: 0.06 },
};

export function* plant(chunks: Chunks, leaves: Leaves, dense: number, sec: Section): Job<{ trunks: [number, number, number][] }> {
  const trunks: [number, number, number][] = [], from = sec.n * 1000;
  for (const [n, [cx, cz, r, kind, rootX = cx, rootZ = cz]] of sec.trees.entries()) {
    const i = from + n;
    if (r <= 0) continue;
    yield;
    // Nothing grows out of the road: a trunk mapped there steps to the nearest verge and leans back out.
    const small = kind === 'palm' || kind === 'shrub', [bx, bz] = verge(rootX, rootZ, kind === 'shrub' ? Math.min(r, 2.2) * 0.7 : 0.55, covered);
    const x = small ? bx : cx, z = small ? bz : cz;
    const rand = rng(i * 131 + 5), m = chunks.at(x, z), y = ground(small ? x : bx, small ? z : bz);
    if (kind === 'palm') {
      // The big ones are Canary Island date palms: a stout trunk under a mop of drooping fronds.
      const date = r > 3.3, h = date ? 8.4 : 5 + r * 0.9, lean = (rand() - 0.5) * (date ? 0.3 : 0.8), top = y + h;
      m.rod([x, y - 0.3, z], [x + lean * 0.5, y + h * 0.5, z], date ? 0.42 : 0.24, date ? 0.36 : 0.18, date ? '#8f7f6a' : '#b3a58d', 8);
      m.rod([x + lean * 0.5, y + h * 0.5, z], [x + lean, top, z], date ? 0.36 : 0.18, date ? 0.42 : 0.15, date ? '#a08c6c' : '#a7b08c', 8);
      const n = date ? 34 : 11, greens = date ? ['#6f8a52', '#83a05c', '#5b7649', '#95a868'] : ['#7c9a5a', '#8dab62', '#698a55'];
      for (let k = 0; k < n; k++) {
        const a = date ? k * 2.39996 : (k / n) * 6.283 + rand() * 0.3, up = date ? 1.5 - (k / n) * 1.9 : k % 3 === 0 ? 1.25 : 0.55 + rand() * 0.4;
        const len = Math.min(r, date ? 3.9 : 3.4) * (0.85 + rand() * 0.25) * (date ? 1 - (k / n) * 0.2 : 1), sag = date ? 1.25 - (k / n) * 0.45 : 1.15, dx = Math.cos(a), dz = Math.sin(a), wd = date ? 0.42 : 0.5;
        let prev: [V3, V3] | undefined;
        for (let s = 0; s <= 5; s++) {
          const t = s / 5, px = x + lean + dx * len * t, pz = z + dz * len * t, py = top + 0.2 + len * (up * t - sag * t * t);
          const e: [V3, V3] = [[px + dz * wd, py - 0.12, pz - dx * wd], [px - dz * wd, py - 0.12, pz + dx * wd]];
          if (prev) m.poly([prev[0], e[0], e[1], prev[1]], greens[k % greens.length], M.FROND, [-1, t - 0.2, -1, t, 1, t, 1, t - 0.2], [0, 1, 0]);
          prev = e;
        }
      }
      trunks.push([x, z, 0.3]);
      continue;
    }
    if (kind === 'shrub') {
      const s = Math.min(r, 2.2), c: V3 = [x, y + s * 0.55, z], tones = ['#7d9a5e', '#8fa966', '#6d8b58', '#a4b673'].map(hex);
      m.blob(c, [s * 0.74, s * 0.56, s * 0.74], '#5f7a52', i, 0.26, 7, M.HULL);
      leaves.clump(c, [s, s * 0.8, s], Math.round((22 + s * s * 12) * dense), Math.min(0.62, 0.3 + s * 0.22), tones, rand, 0.7);
      if (rand() < 0.4) leaves.clump(c, [s * 1.02, s * 0.83, s * 1.02], 7, 0.26, [hex(rand() < 0.5 ? '#e08a9b' : '#f4e6c4')], rand, 0);
      trunks.push([x, z, s * 0.6]);
      continue;
    }
    const q = HABITS[kind], tones = q.tones.map(hex), top = q.tall(r), clear = Math.min(q.clear(r), top * 0.55);
    const tr = Math.max(0.12, r * q.trunk), fork = clear + (top - clear) * 0.12;
    const lean = (rand() - 0.5) * r * 0.12;
    // The trunk stands nearly straight; the limbs reach out to wherever the canopy is.
    const fx = bx + (x - bx) * 0.2 + lean, fz = bz + (z - bz) * 0.2, airy = kind === 'jac';
    m.rod([bx, y - 0.4, bz], [fx, y + fork, fz], tr * 1.35, tr, q.bark, 8, M.RENDER);
    m.blob([fx, y + fork, fz], [tr * 1.04, tr * 1.3, tr * 1.04], q.bark, i, 0.1, 8, M.RENDER);
    if (Math.hypot(x - bx, z - bz) > 0.8) m.rod([fx, y + fork - 0.1, fz], [x + lean, y + (clear + top) / 2, z], tr * 0.9, tr * 0.4, q.bark, 6, M.RENDER);
    if (kind === 'fig') for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + rand() * 0.4; // buttress roots
      m.rod([bx + Math.cos(a) * tr * 2.6, y - 0.12, bz + Math.sin(a) * tr * 2.6], [bx + Math.cos(a) * tr * 0.5, y + 1.3, bz + Math.sin(a) * tr * 0.5], tr * 0.2, tr * 0.34, q.bark, 5, M.RENDER);
    }
    const mid = (clear + top) / 2, half = (top - clear) / 2, shade = mixHex(q.tones[0], '#4a5560', 0.24);
    // A main dome with lobes budding off it, like stacked puffs of wash.
    const lobes: [V3, V3][] = [[[x + lean, y + mid + half * 0.18, z], [r * 0.72, half * 0.84, r * 0.72]]];
    for (let k = 0; k < q.lobes; k++) {
      const a = (k / q.lobes) * 6.283 + rand() * 0.7, s = r * (0.4 + rand() * 0.14), up = (rand() - 0.55) * half * 0.75;
      lobes.push([[x + lean + Math.cos(a) * (r - s) * 1.02, y + mid + up, z + Math.sin(a) * (r - s) * 1.02], [s, Math.max(s * q.flat, half * 0.42), s]]);
    }
    for (const [k, [c, e]] of lobes.entries()) {
      yield;
      const core = airy ? 0.6 : 0.76;
      m.blob(c, [e[0] * core, e[1] * core * 0.95, e[2] * core], shade, i * 31 + k, 0.3, k ? 6 : 8, M.HULL);
      const size = q.leaf * (0.72 + Math.min(r, 6) * 0.075);
      leaves.clump(c, e, Math.round((8 + e[0] * (e[1] + e[0]) * 0.5 * q.dense * 1.45) * dense), size, tones, rand, 0.86);
      if (k && k < (airy ? 8 : 5)) m.rod([fx, y + fork - 0.2, fz], [c[0] * 0.8 + (x + lean) * 0.2, c[1] - e[1] * (airy ? 0.1 : 0.35), c[2] * 0.8 + z * 0.2], tr * (airy ? 0.5 : 0.62), tr * 0.2, q.bark, 5, M.RENDER);
    }
    // Fallen petals and leaves underneath.
    const litter = kind === 'jac' ? 46 : kind === 'autumn' ? 22 : kind === 'fig' ? 16 : 7;
    for (let k = 0; k < litter * dense; k++) {
      const a = rand() * 6.283, d = Math.sqrt(rand()) * r * 1.1, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      leaves.add(px, ground(px, pz) + 0.05, pz, 0.2 + rand() * 0.22, [0, 1, 0], -(0.01 + rand() * 0.9), hex(kind === 'jac' ? (k % 3 ? '#bda8e0' : '#d3c4ee') : kind === 'fig' ? '#8d6f4a' : q.tones[k % 3]));
    }
    trunks.push([bx, bz, tr * 1.3 + (kind === 'fig' ? 0.3 : 0)]);
  }
  for (const [x, z] of [...sec.poles, ...sec.lamps]) trunks.push([x, z, 0.2]);
  return { trunks };
}
