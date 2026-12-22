import * as THREE from 'three';
import type { Chunks } from './buildings';
import { ground } from './land';
import { hex, mixHex, rng, type RGB, type V3 } from './mesher';
import { M } from './shaders';
import { POLES, TREES, type TreeKind } from './town';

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
    return g;
  }
}

interface Habit { tones: string[]; bark: string; tall: (r: number) => number; clear: (r: number) => number; lobes: number; leaf: number; dense: number; flat: number; trunk: number }
const HABITS: Record<Exclude<TreeKind, 'palm' | 'shrub'>, Habit> = {
  fig: { tones: ['#4f6b45', '#5f7a4c', '#3f5a42', '#74874f', '#55704a'], bark: '#9a8d7c', tall: (r) => 4.4 + r * 1.05, clear: (r) => 2.7 + r * 0.12, lobes: 7, leaf: 1.15, dense: 7.2, flat: 0.62, trunk: 0.1 },
  plane: { tones: ['#8fae5b', '#a4bd66', '#7b9c55', '#b7c874', '#86a559'], bark: '#cfc4ad', tall: (r) => 4 + r * 1.55, clear: () => 3, lobes: 6, leaf: 0.92, dense: 9, flat: 0.95, trunk: 0.075 },
  gum: { tones: ['#8da283', '#9fae88', '#7a937c', '#b2b88f'], bark: '#e0d3c0', tall: (r) => 6 + r * 1.7, clear: (r) => 3.4 + r * 0.45, lobes: 8, leaf: 0.95, dense: 6, flat: 0.55, trunk: 0.07 },
  jac: { tones: ['#c0abe2', '#cfbdec', '#b098da', '#dccff2', '#c4afe0', '#a9bd86'], bark: '#a08f7e', tall: (r) => 4 + r * 1.05, clear: () => 2.9, lobes: 7, leaf: 0.88, dense: 8, flat: 0.62, trunk: 0.075 },
  gold: { tones: ['#d2c358', '#dfd06c', '#bdb350', '#e6dc8a'], bark: '#93806a', tall: (r) => 3.4 + r * 1.35, clear: () => 2.3, lobes: 5, leaf: 0.85, dense: 8.6, flat: 0.85, trunk: 0.06 },
  leafy: { tones: ['#7f9c5c', '#93ab62', '#6c8a55', '#a6b96f', '#76956a'], bark: '#8f7d69', tall: (r) => 2.7 + r * 1.35, clear: (r) => (r > 2.3 ? 1.9 : 1.1), lobes: 5, leaf: 0.82, dense: 8.6, flat: 0.9, trunk: 0.065 },
  autumn: { tones: ['#c46c4c', '#d58457', '#a8544a', '#dd9c62', '#b7614a'], bark: '#7f6b5e', tall: (r) => 2.7 + r * 1.35, clear: () => 1.6, lobes: 5, leaf: 0.8, dense: 8.6, flat: 0.88, trunk: 0.06 },
  magnolia: { tones: ['#55724e', '#668257', '#47634a', '#7a9162', '#55724e', '#f3ead9'], bark: '#8d7f70', tall: (r) => 3 + r * 1.3, clear: () => 1.6, lobes: 5, leaf: 0.86, dense: 8.2, flat: 0.92, trunk: 0.06 },
};

export function plant(chunks: Chunks, leaves: Leaves, dense: number): { trunks: [number, number, number][] } {
  const trunks: [number, number, number][] = [];
  TREES.forEach(([x, z, r, kind], i) => {
    if (r <= 0) return;
    const rand = rng(i * 131 + 5), m = chunks.at(x, z), y = ground(x, z);
    if (kind === 'palm') {
      const h = 5 + r * 0.9, lean = (rand() - 0.5) * 0.8;
      m.rod([x, y - 0.3, z], [x + lean * 0.5, y + h * 0.5, z], 0.24, 0.18, '#b3a58d', 7);
      m.rod([x + lean * 0.5, y + h * 0.5, z], [x + lean, y + h, z], 0.18, 0.15, '#a7b08c', 7);
      const n = 11, greens = ['#7c9a5a', '#8dab62', '#698a55'];
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 6.283 + rand() * 0.3, up = k % 3 === 0 ? 1.25 : 0.55 + rand() * 0.4, len = Math.min(r, 3.4) * (0.85 + rand() * 0.25), dx = Math.cos(a), dz = Math.sin(a), wd = 0.5;
        let prev: [V3, V3] | undefined;
        for (let s = 0; s <= 5; s++) {
          const t = s / 5, px = x + lean + dx * len * t, pz = z + dz * len * t, py = y + h + 0.2 + len * (up * t - 1.15 * t * t);
          const e: [V3, V3] = [[px + dz * wd, py - 0.12, pz - dx * wd], [px - dz * wd, py - 0.12, pz + dx * wd]];
          if (prev) m.poly([prev[0], e[0], e[1], prev[1]], greens[k % 3], M.FROND, [-1, t - 0.2, -1, t, 1, t, 1, t - 0.2], [0, 1, 0]);
          prev = e;
        }
      }
      trunks.push([x, z, 0.3]);
      return;
    }
    if (kind === 'shrub') {
      const s = Math.min(r, 2.2), c: V3 = [x, y + s * 0.55, z], tones = ['#7d9a5e', '#8fa966', '#6d8b58', '#a4b673'].map(hex);
      m.blob(c, [s * 0.82, s * 0.62, s * 0.82], '#5f7a52', i, 0.2, 7, M.HULL);
      leaves.clump(c, [s, s * 0.8, s], Math.round((14 + s * s * 9) * dense), 0.62, tones, rand, 0.5);
      if (rand() < 0.4) leaves.clump(c, [s * 1.02, s * 0.83, s * 1.02], 7, 0.26, [hex(rand() < 0.5 ? '#e08a9b' : '#f4e6c4')], rand, 0);
      trunks.push([x, z, s * 0.6]);
      return;
    }
    const q = HABITS[kind], tones = q.tones.map(hex), top = q.tall(r), clear = Math.min(q.clear(r), top * 0.55);
    const tr = Math.max(0.12, r * q.trunk), fork = clear + (top - clear) * 0.12;
    const lean = (rand() - 0.5) * r * 0.12;
    m.rod([x, y - 0.4, z], [x + lean, y + fork, z], tr * 1.35, tr, q.bark, 8, M.RENDER);
    if (kind === 'fig') for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + rand() * 0.4; // buttress roots
      m.rod([x + Math.cos(a) * tr * 2.6, y - 0.12, z + Math.sin(a) * tr * 2.6], [x + Math.cos(a) * tr * 0.5, y + 1.3, z + Math.sin(a) * tr * 0.5], tr * 0.2, tr * 0.34, q.bark, 5, M.RENDER);
    }
    const mid = (clear + top) / 2, half = (top - clear) / 2, shade = mixHex(q.tones[0], '#4a5560', 0.24);
    // A main dome with lobes budding off it, like stacked puffs of wash.
    const lobes: [V3, V3][] = [[[x + lean, y + mid + half * 0.18, z], [r * 0.72, half * 0.84, r * 0.72]]];
    for (let k = 0; k < q.lobes; k++) {
      const a = (k / q.lobes) * 6.283 + rand() * 0.7, s = r * (0.4 + rand() * 0.14), up = (rand() - 0.55) * half * 0.75;
      lobes.push([[x + lean + Math.cos(a) * (r - s) * 1.02, y + mid + up, z + Math.sin(a) * (r - s) * 1.02], [s, Math.max(s * q.flat, half * 0.42), s]]);
    }
    lobes.forEach(([c, e], k) => {
      m.blob(c, [e[0] * 0.76, e[1] * 0.72, e[2] * 0.76], shade, i * 31 + k, 0.3, k ? 6 : 8, M.HULL);
      const size = q.leaf * (0.72 + Math.min(r, 6) * 0.075);
      leaves.clump(c, e, Math.round((8 + e[0] * (e[1] + e[0]) * 0.5 * q.dense * 1.45) * dense), size, tones, rand, 0.86);
      if (k && k < 5) m.rod([x + lean, y + fork - 0.3, z], [c[0] * 0.7 + (x + lean) * 0.3, c[1] - e[1] * 0.35, c[2] * 0.7 + z * 0.3], tr * 0.55, tr * 0.24, q.bark, 5, M.RENDER);
    });
    // Fallen petals and leaves underneath.
    const litter = kind === 'jac' ? 46 : kind === 'autumn' ? 22 : kind === 'fig' ? 16 : 7;
    for (let k = 0; k < litter * dense; k++) {
      const a = rand() * 6.283, d = Math.sqrt(rand()) * r * 1.1, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      leaves.add(px, ground(px, pz) + 0.05, pz, 0.2 + rand() * 0.22, [0, 1, 0], -(0.01 + rand() * 0.9), hex(kind === 'jac' ? (k % 3 ? '#bda8e0' : '#d3c4ee') : kind === 'fig' ? '#8d6f4a' : q.tones[k % 3]));
    }
    trunks.push([x, z, tr * 1.3 + (kind === 'fig' ? 0.3 : 0)]);
  });
  for (const [x, z] of POLES) trunks.push([x, z, 0.2]);
  return { trunks };
}
