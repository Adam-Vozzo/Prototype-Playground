/** Marks on floors, clutter on roofs, and the big pieces of the landing. */
import { Shape } from '../look/mesh';
import { c3, quad } from './bake';
import { decal, HUE, mat, type PartDef } from './shapes';

const H = HUE;

/** Flat things lying about; nobody trips over them. */
export const FLOORS: Record<string, PartDef> = {
  drainhole: { make: () => mat(new Shape(), 0, 0.014, 0, 0.7, 0.7, 'drain', 0xa8a0a8) },
  papers: {
    make: () => {
      const s = new Shape();
      [[-0.4, 0.1, 0.3], [0.1, -0.3, 1], [0.35, 0.3, 2.2], [-0.1, 0.5, 0.7]].forEach(([x, z, a], i) => s.box(0.34, 0.012, 0.25, { at: [x, 0.02 + i * 0.004, z], rot: [0, a, 0], color: i === 1 ? 0xb8c8cc : 0xd8d0bc, tile: 'notice', uv: 0 }));
      return s;
    },
  },
  weeds: {
    make: () => {
      const s = new Shape();
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4;
        const r = 0.08 * i;
        s.cone(0.05, 0.2 + (i % 3) * 0.07, { at: [Math.sin(a) * r, 0, Math.cos(a) * r], rot: [Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4], base: true, color: 0x546c44, top: 0x90a860, sides: 3, sway: 0.1 });
      }
      return s;
    },
  },
  /** A hopping game somebody drew before the rain. */
  chalk: {
    make: () => {
      const s = new Shape();
      const line = (x: number, z: number, w: number, d: number) => mat(s, x, 0.014, z, w, d, 'grime', 0xd8d4d8, 0.05);
      const cell = (x: number, z: number) => {
        line(x, z - 0.32, 0.66, 0.05);
        line(x, z + 0.32, 0.66, 0.05);
        line(x - 0.32, z, 0.05, 0.66);
        line(x + 0.32, z, 0.05, 0.66);
      };
      cell(0, 1.6);
      cell(0, 0.95);
      cell(-0.34, 0.3);
      cell(0.34, 0.3);
      cell(0, -0.35);
      cell(-0.34, -1);
      cell(0.34, -1);
      return s;
    },
  },
  bays: {
    make: () => {
      const s = new Shape();
      for (let i = 0; i < 4; i++) mat(s, -2.1 + i * 1.4, 0.013, 0, 0.09, 2, 'grime', 0xb8b0b0);
      return mat(s, 0, 0.013, -1, 4.3, 0.09, 'grime', 0xb8b0b0);
    },
  },
  stain: { make: () => mat(mat(new Shape(), 0, 0.012, 0, 1.3, 0.9, 'grime', 0x786c74, 0, [0, 0, 0.8, 0.6]), 0.5, 0.013, 0.4, 0.5, 0.4, 'grime', 0x6c6068, 0, [0, 0, 0.3, 0.3]) },
  oil: {
    make: () => {
      const s = new Shape();
      s.cyl(0.7, 0.7, 0.012, { at: [0, 0.01, 0], color: 0x5c4e4c, tile: 'plain', sides: 9 }).cyl(0.36, 0.36, 0.016, { at: [0.7, 0.01, 0.3], color: 0x5c4e4c, tile: 'plain', sides: 7 });
      return s.cyl(0.4, 0.4, 0.02, { at: [-0.1, 0.012, -0.05], color: 0x74646c, tile: 'plain', sides: 7 });
    },
  },
  coalbits: {
    make: () => {
      const s = new Shape();
      for (let i = 0; i < 8; i++) s.lump(0.06 + (i % 3) * 0.025, { at: [Math.sin(i * 2.4) * 0.09 * i, 0.04, Math.cos(i * 2.4) * 0.08 * i], color: 0x342c30, top: 0x5c5254 });
      return s;
    },
  },
  yellowline: { make: () => mat(new Shape(), 0, 0.013, 0, 3.4, 0.14, 'hazard', 0xe0d0b0, 0, [0, 0, 6, 0.3]) },
  footprints: {
    make: () => {
      const s = new Shape();
      for (let i = 0; i < 7; i++) mat(s, (i % 2 ? 0.14 : -0.14) + Math.sin(i) * 0.05, 0.014, 1.4 - i * 0.45, 0.17, 0.3, 'grime', 0x6c7890);
      return s;
    },
  },
  icepatch: { make: () => new Shape().cyl(0.95, 0.95, 0.014, { at: [0, 0.01, 0], scale: [1.3, 1, 0.8], color: 0x8ca2bc, tile: 'ice', sides: 9 }) },
  cables: {
    make: () => {
      const s = new Shape();
      for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) s.bar([-1.5 + i * 0.5, 0.03, k * 0.14 + Math.sin(i * 1.3 + k) * 0.12], [-1 + i * 0.5, 0.03, k * 0.14 + Math.sin((i + 1) * 1.3 + k) * 0.12], 0.028, { color: k ? 0x54404c : 0x383848, sides: 3, tile: 'cable' });
      return s;
    },
  },
  // ── on roofs nobody walks on ──
  roofpipe: {
    make: () => {
      const s = new Shape();
      for (const [z, r, c] of [[-0.4, 0.26, 0xb09c78], [0.3, 0.18, 0x9a5c48]] as const) {
        s.bar([-1.5, 0.45, z], [1.5, 0.45, z], r, { color: c, tile: r > 0.2 ? 'canvas' : 'rust', sides: 7 });
        for (const x of [-1, 1]) s.box(0.14, 0.4, r * 2.2, { at: [x, 0.2, z], color: 0x5c4c48, tile: 'steel' });
      }
      return s;
    },
  },
  roofglow: {
    lamp: { at: [0, 1.1, 0], r: 6, color: 0xff8a40, halo: 0, cone: 0 },
    make: () => new Shape().box(1.8, 0.4, 1.3, { at: [0, 0.2, 0], color: 0x5c4038, top: 0x7c5c50, tile: 'brick' }).box(1.5, 0.06, 1, { at: [0, 0.4, 0], color: 0xffa860, tile: 'vent', glow: 0.95, uv: 0 }),
  },
  stackpipe: {
    make: () => {
      const s = new Shape().cyl(0.5, 0.62, 2.2, { base: true, color: 0x6c4840, top: 0x94685a, tile: 'brick', sides: 8 }).cyl(0.6, 0.6, 0.2, { at: [0, 2.1, 0], base: true, color: 0x8c6c5c, sides: 8 });
      return s.cyl(0.42, 0.42, 0.04, { at: [0, 2.3, 0], color: 0xff9048, glow: 0.8, tile: 'plain', sides: 8 });
    },
  },
  gardenroof: {
    make: () => {
      const s = new Shape();
      for (const x of [-0.8, 0.5]) {
        s.box(1.1, 0.3, 0.6, { at: [x, 0.15, 0], color: 0x8a6a4c, top: 0x5c4838, tile: 'plank' });
        for (let i = 0; i < 4; i++) s.lump(0.2, { at: [x - 0.36 + i * 0.24, 0.42, (i % 2) * 0.16 - 0.08], color: i % 2 ? H.leaf : 0x88a058, top: 0xa8c078, tile: 'leaf', sway: 0.08 });
      }
      return s;
    },
  },
};

export const LANDING: Record<string, PartDef> = {
  /** A shade on a cord, bulb at the origin. */
  pendant: {
    peek: true,
    make: () => new Shape().bar([0, 0.2, 0], [0, 1.5, 0], 0.025, { color: 0x3c3440, sides: 3, tile: 'cable' }).cone(0.42, 0.26, { at: [0, 0.04, 0], base: true, color: 0x5c8078, top: 0x9cbcac, tile: 'enamel', sides: 9 }).ball(0.12, { color: 0xffe0a8, glow: 1, seg: 6, tile: 'plain' }),
  },
  /** Front of the shaft: two doorways without doors, brass and boards, and the housing above that hides the top. */
  shaftfront: {
    w: 5.4,
    make: () => {
      const s = new Shape();
      const wood = { color: 0x7c5040, top: 0xa87450, tile: 'plank' as const };
      for (const x of [-2.4, 0, 2.4]) s.box(x ? 0.5 : 0.3, 3.2, 0.4, { at: [x, 1.6, 0], ...wood }).box(0.08, 3, 0.06, { at: [x, 1.55, 0.22], color: 0xe8c070, tile: 'chrome' });
      s.box(5.3, 2.5, 0.4, { at: [0, 4.4, 0], color: 0x6c4438, top: 0x8c6048, tile: 'plank' });
      s.box(5.3, 0.16, 0.6, { at: [0, 3.16, 0.06], color: 0xe0b860, tile: 'chrome' }).box(5.4, 0.2, 0.66, { at: [0, 5.6, 0.04], color: 0xb88858, tile: 'plank' });
      // which way each side goes
      for (const [x, up] of [[-1.1, 1], [1.1, -1]] as const) {
        s.box(1.1, 0.5, 0.06, { at: [x, 3.56, 0.24], color: 0x2c2430, tile: 'plain' });
        const c = c3(0xffb860);
        quad(s, [x - 0.18 * up, 3.56 - 0.12 * up, 0.28], [x + 0.18 * up, 3.56 - 0.12 * up, 0.28], [x, 3.56 + 0.15 * up, 0.28], [x, 3.56 + 0.15 * up, 0.28], [0, 0, 1, 1], 'plain', [c, c, c, c], 1);
      }
      decal(s, 0, 4.6, 0.21, 1.2, 1.2, 'sign', 0xffffff, 0.3);
      for (const x of [-1.8, 1.8]) s.box(0.9, 1.3, 0.05, { at: [x, 4.6, 0.2], color: 0x8c5c48, top: 0xa87454, tile: 'plank' });
      // sill you step over, and the inside of the shaft
      for (const x of [-1.2, 1.2]) s.box(2, 0.06, 0.3, { at: [x, 0.03, 0.1], color: 0xffffff, tile: 'hazard', uv: 1 });
      s.box(4.8, 9, 0.1, { at: [0, -1.8, -1.9], color: 0x4c3430, top: 0x6c4c40, tile: 'brick' });
      for (const x of [-2.4, 0, 2.4]) s.box(0.16, 9, 1.7, { at: [x, -2, -1], color: 0x54383a, tile: 'steel' });
      return s;
    },
  },
  /** A wall of small panes looking over the block. */
  windowwall: {
    w: 6,
    make: () => {
      const s = new Shape().box(6.1, 0.5, 0.5, { at: [0, 0.25, 0], color: 0xa09088, top: 0xd0c0ac, tile: 'enamel' }).box(6.2, 0.1, 0.7, { at: [0, 0.53, 0.06], color: 0xb88c60, top: 0xe0b888, tile: 'plank' });
      for (let i = 0; i <= 5; i++) s.box(i % 5 ? 0.09 : 0.24, 2.3, 0.14, { at: [-3 + i * 1.2, 1.7, 0], color: 0x6c5448, top: 0xb08c68, tile: 'plank' });
      for (const y of [1.3, 2.1]) s.box(6, 0.07, 0.1, { at: [0, y, 0], color: 0x8c6c54, tile: 'plank' });
      s.box(6.2, 0.3, 0.3, { at: [0, 2.9, 0], color: 0x8c6c54, top: 0xc89c70, tile: 'plank' });
      const a = c3(0xffe0b0);
      const b = c3(0x9cb8d0);
      for (const [i, j] of [[0, 0], [1, 2], [3, 1], [4, 2]]) quad(s, [-2.95 + i * 1.2, 0.6 + j * 0.8, 0], [-1.85 + i * 1.2, 0.6 + j * 0.8, 0], [-1.85 + i * 1.2, 1.24 + j * 0.8, 0], [-2.95 + i * 1.2, 1.24 + j * 0.8, 0], [0, 0, 1, 1], 'glass', [b, b, a, a], 0.35);
      // what people leave on a sill
      for (const [x, c] of [[-2.3, 0xb85a4a], [-0.6, 0x7c9cb4], [1.8, 0xd0a040]] as const) s.cyl(0.13, 0.1, 0.22, { at: [x, 0.58, 0.12], base: true, color: c, sides: 7 }).lump(0.24, { at: [x, 0.98, 0.12], color: H.leaf, top: 0xa8c070, tile: 'leaf', sway: 0.06 });
      return s.box(0.3, 0.16, 0.2, { at: [0.6, 0.66, 0.1], color: 0x4c5c74, tile: 'enamel' });
    },
  },
  /** Coloured bulbs on a wire. */
  garland: {
    w: 6, peek: true,
    make: () => {
      const s = new Shape();
      const c = [0xffc060, 0xff8a70, 0xa8d880, 0x90c8f0, 0xffd890];
      const y = (x: number) => 2.7 + (x * x) / 14;
      for (let i = 0; i < 10; i++) {
        const x = -3 + i * 0.6;
        s.bar([x, y(x), 0], [x + 0.6, y(x + 0.6), 0], 0.02, { color: 0x3c3440, sides: 3, tile: 'cable' }).ball(0.085, { at: [x + 0.3, y(x + 0.3) - 0.1, 0], color: c[i % 5], glow: 1, seg: 5, tile: 'plain' });
      }
      return s;
    },
  },
  /** The landing's own patchwork of rugs. */
  bigrug: {
    make: () => {
      const s = mat(new Shape(), 0, 0.02, 0, 5.4, 4, 'canvas', 0xc09c70, 0, [0, 0, 5, 4]);
      mat(s, 0, 0.026, 0, 5, 3.7, 'knit', 0x5c4a68, 0, [0, 0, 6, 5]);
      mat(s, 0, 0.029, 0, 4.4, 3.1, 'knit', 0x9c5860, 0, [0, 0, 6, 4]);
      return mat(s, 0, 0.032, 0, 3.3, 2.2, 'carpet', 0xffffff, 0, [0, 0, 1, 1]);
    },
  },
};
