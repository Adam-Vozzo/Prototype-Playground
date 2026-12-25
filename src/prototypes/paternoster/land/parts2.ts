/** Heating: boilers, pipes, lagging, coal. Machinery you should notice has a yellow band on it. */
import { Shape, type V3 } from '../look/mesh';
import { decal, legs, mat, type PartDef } from './shapes';

const RUST = 0x7c4a38;
const SOOT = 0x3a3032;
const IRON = 0x6c6062;
const LAG = 0xcdb890;
const BRASS = 0xc89a48;
const YEL = 0xe0b030;

/** A lagged pipe with bands, along X. */
export function lagged(s: Shape, x0: number, x1: number, y: number, z: number, r: number, color = LAG): Shape {
  const len = x1 - x0;
  s.cyl(r, r, len, { at: [(x0 + x1) / 2, y, z], rot: [0, 0, Math.PI / 2], color, tile: 'canvas', sides: 7, open: true, uv: 1 });
  for (let x = x0 + 0.4; x < x1; x += 1.1) s.cyl(r * 1.12, r * 1.12, 0.07, { at: [x, y, z], rot: [0, 0, Math.PI / 2], color: 0x8a7a62, tile: 'steel', sides: 7 });
  return s;
}
export function wheel(s: Shape, x: number, y: number, z: number, r: number, color = YEL): Shape {
  s.torus(r, r * 0.13, { at: [x, y, z], color, tile: 'enamel', seg: 11, sides: 4 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI + 0.3;
    s.bar([x - Math.cos(a) * r, y - Math.sin(a) * r, z], [x + Math.cos(a) * r, y + Math.sin(a) * r, z], r * 0.09, { color });
  }
  return s.cyl(r * 0.2, r * 0.2, 0.1, { at: [x, y, z], rot: [Math.PI / 2, 0, 0], color: BRASS, tile: 'chrome', sides: 6 });
}
function coal(s: Shape, r: number, h: number, seed: number): Shape {
  s.cone(r, h, { base: true, color: 0x2c262c, top: 0x4c444c, tile: 'gravel', sides: 9, bend: 0.1 });
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + seed;
    const d = r * (0.35 + ((i * 7) % 10) / 14);
    s.lump(0.1 + ((i * 3) % 5) * 0.03, { at: [Math.sin(a) * d, h * (1 - d / r) + 0.05, Math.cos(a) * d], rot: [i, i * 2, 0], color: 0x3a343c, top: 0x6a626c, tile: 'plain' });
  }
  return s;
}

export const HEATING: Record<string, PartDef> = {
  drainstrip: { make: () => mat(mat(new Shape(), 0, 0.012, 0, 4.4, 0.5, 'vent', 0x9a8c80, 0, [0, 0, 6, 1]), 0, 0.01, 0, 4.7, 0.8, 'plain', 0x3c3030) },
  boiler: {
    cells: [3, 2], h: 2.2, w: 3, lamp: { at: [0, 1, 1.7], r: 7, color: 0xff9040, halo: 0.9, cone: 0 },
    make: () => {
      const s = new Shape();
      s.box(2.5, 0.4, 1.8, { at: [0, 0.2, 0], color: 0x5a4844, tile: 'brick' });
      s.cyl(1.02, 1.02, 1.6, { at: [0, 1.25, -0.05], rot: [Math.PI / 2, 0, 0], color: 0x6c5050, top: 0x8a6a62, tile: 'rust', sides: 12 });
      s.cyl(1.1, 1.1, 0.14, { at: [0, 1.25, 0.76], rot: [Math.PI / 2, 0, 0], color: 0x7a6058, tile: 'steel', sides: 12 });
      // fire door, open a hand's width
      s.box(0.84, 0.56, 0.1, { at: [0, 0.86, 0.86], color: SOOT, tile: 'steel' });
      decal(s, 0, 0.86, 0.915, 0.66, 0.38, 'ember', 0xffd0a0, 1);
      for (let i = 0; i < 4; i++) s.bar([-0.24 + i * 0.16, 0.68, 0.94], [-0.24 + i * 0.16, 1.04, 0.94], 0.02, { color: SOOT });
      for (const [x, y] of [[-0.42, 1.68], [0.02, 1.86], [0.44, 1.66]]) s.cyl(0.19, 0.19, 0.08, { at: [x, y, 0.86], rot: [Math.PI / 2, 0, 0], color: BRASS, tile: 'chrome', sides: 9 }), decal(s, x, y, 0.905, 0.3, 0.3, 'dial', 0xf4ecd4, 0.45);
      decal(s, 0, 1.38, 0.835, 0.26, 0.26, 'number', 0xb0988c);
      s.tube([[0.4, 2.1, -0.3], [0.4, 2.7, -0.3], [0.4, 2.9, -0.9]], 0.2, { color: IRON, tile: 'pipe', sides: 7, steps: 4 });
      s.tube([[-0.55, 2, -0.2], [-0.55, 2.55, -0.2], [-1.4, 2.55, -0.2]], 0.1, { color: LAG, tile: 'canvas', sides: 5, steps: 5 });
      wheel(s, 1.16, 1.3, 0.9, 0.2);
      return mat(s, 0, 0.02, 1.35, 1.3, 0.7, 'plate', 0x7a6a60);
    },
  },
  furnace: {
    w: 2.2, lamp: { at: [0, 0.9, 0.9], r: 6.5, color: 0xff8a3c, halo: 0.8, cone: 0 },
    make: () => {
      const s = new Shape().box(2, 2.3, 0.3, { at: [0, 1.15, 0.15], color: 0x6a4238, top: 0x8a5a48, tile: 'brick' });
      s.box(1.24, 1.1, 0.12, { at: [0, 0.85, 0.32], color: SOOT, tile: 'steel' });
      decal(s, 0, 0.82, 0.385, 1, 0.82, 'ember', 0xffd0a0, 1);
      for (let i = 0; i < 5; i++) s.bar([-0.4 + i * 0.2, 0.42, 0.42], [-0.4 + i * 0.2, 1.24, 0.42], 0.028, { color: SOOT });
      s.box(1.5, 0.14, 0.2, { at: [0, 1.55, 0.36], color: YEL, tile: 'hazard' });
      return decal(s, 0, 1.96, 0.31, 0.44, 0.44, 'number', 0xc8a890);
    },
  },
  pipes: {
    w: 3,
    make: () => {
      const s = new Shape();
      lagged(s, -1.5, 1.5, 2.1, 0.24, 0.17);
      s.cyl(0.09, 0.09, 3, { at: [0, 1.62, 0.16], rot: [0, 0, Math.PI / 2], color: 0x9a5a48, tile: 'pipe', sides: 6, open: true });
      s.cyl(0.06, 0.06, 3, { at: [0, 1.4, 0.12], rot: [0, 0, Math.PI / 2], color: 0x8a8a92, tile: 'pipe', sides: 5, open: true });
      for (const x of [-1, 1]) s.box(0.08, 1.05, 0.2, { at: [x, 1.75, 0.1], color: SOOT });
      s.tube([[0.4, 1.62, 0.16], [0.4, 0.9, 0.2], [0.4, 0, 0.2]], 0.07, { color: 0x9a5a48, tile: 'pipe', sides: 5, steps: 3 });
      return wheel(s, 0.4, 1.1, 0.34, 0.17);
    },
  },
  gauges: {
    w: 1.8, lamp: { at: [0, 2.3, 0.5], r: 5, color: 0xffb060, halo: 0.6 },
    make: () => {
      const s = new Shape().box(1.7, 1.1, 0.12, { at: [0, 1.45, 0.06], color: 0x4e5a58, top: 0x6c7a74, tile: 'enamel' });
      for (const [x, y, r] of [[-0.5, 1.6, 0.26], [0.12, 1.66, 0.2], [0.56, 1.6, 0.2], [0.34, 1.2, 0.15], [-0.06, 1.2, 0.15]]) {
        s.cyl(r, r, 0.08, { at: [x, y, 0.15], rot: [Math.PI / 2, 0, 0], color: BRASS, tile: 'chrome', sides: 9 });
        decal(s, x, y, 0.195, r * 1.6, r * 1.6, 'dial', 0xf4ecd4, 0.4);
      }
      for (const [x, c] of [[-0.66, 0xff5a40], [-0.5, 0xffc060], [-0.34, 0xffc060]] as const) s.ball(0.05, { at: [x, 1.16, 0.15], color: c, glow: 1, seg: 4 });
      for (const x of [-0.5, 0.12, 0.56]) s.bar([x, 0, 0.1], [x, 0.9, 0.1], 0.04, { color: BRASS, tile: 'pipe' });
      return s.box(0.3, 0.1, 0.24, { at: [0, 2.32, 0.24], color: SOOT }).box(0.22, 0.05, 0.16, { at: [0, 2.26, 0.26], color: 0xffd8a0, glow: 1 });
    },
  },
  coalheap: { solid: [[0, 0, 0.95]], h: 0.9, make: () => coal(new Shape(), 1.15, 0.95, 1) },
  coalbig: { cells: [3, 2], h: 1.2, make: () => { const s = coal(new Shape(), 1.05, 1.25, 2); const b = coal(new Shape(), 0.85, 0.8, 5); s.add(b, { at: [0.95, 0, 0.1] }); s.add(b, { at: [-0.95, 0, -0.05], rot: [0, 2, 0] }); return s.box(3, 0.4, 0.1, { at: [0, 0.2, -0.95], color: 0x6a5a50, tile: 'plank' }).bar([0.7, 0.3, 0.8], [1.15, 1.3, 0.5], 0.03, { color: 0xa07850 }).box(0.3, 0.05, 0.34, { at: [0.62, 0.22, 0.86], rot: [0.9, 0.4, 0], color: 0x8a8a92, tile: 'steel' }); } },
  skip: {
    cells: [2, 1], h: 1.1,
    make: () => {
      const s = new Shape().box(1.7, 0.66, 0.8, { at: [0, 0.66, 0], color: 0x8a5a48, top: 0xa87460, tile: 'rust', taper: [1.15, 1.2] });
      s.box(1.76, 0.1, 0.8, { at: [0, 1, 0], color: 0x2c262c, top: 0x4a424a, tile: 'gravel' }).box(1.4, 0.12, 0.5, { at: [0, 0.3, 0], color: SOOT });
      for (const x of [-0.5, 0.5]) for (const z of [-0.34, 0.34]) s.cyl(0.2, 0.2, 0.1, { at: [x, 0.2, z], rot: [Math.PI / 2, 0, 0], color: 0x5a5458, tile: 'steel', sides: 8 });
      for (let i = 0; i < 5; i++) s.lump(0.17, { at: [-0.6 + i * 0.3, 1.08, (i % 2) * 0.3 - 0.15], rot: [i, i, 0], color: 0x3a343c, top: 0x6a626c });
      return decal(s, 0, 0.7, 0.44, 0.4, 0.4, 'number', 0xb88470);
    },
  },
  tank: {
    cells: [2, 2], h: 1.6,
    make: () => {
      const s = new Shape().cyl(0.96, 0.96, 1.4, { at: [0, 0.8, 0], color: 0x6a7272, top: 0x98a09a, tile: 'steel', sides: 12 });
      s.ball(0.96, { at: [0, 1.5, 0], scale: [1, 0.3, 1], color: 0x8c948e, top: 0xb4bab0, tile: 'steel', seg: 12, cut: 0.5 });
      for (const y of [0.4, 1.2]) s.cyl(1, 1, 0.09, { at: [0, y, 0], color: y > 1 ? YEL : IRON, tile: y > 1 ? 'hazard' : 'rust', sides: 12 });
      s.cyl(0.25, 0.25, 0.16, { at: [0.25, 1.82, 0], color: RUST, tile: 'steel', sides: 8 });
      for (let i = 0; i < 4; i++) s.bar([-0.2, 0.3 + i * 0.36, 0.98], [0.2, 0.3 + i * 0.36, 0.98], 0.03, { color: BRASS });
      return s.bar([-0.2, 0.1, 1], [-0.2, 1.7, 0.98], 0.03, { color: BRASS }).bar([0.2, 0.1, 1], [0.2, 1.7, 0.98], 0.03, { color: BRASS });
    },
  },
  manifold: {
    cells: [3, 1], h: 1.5,
    make: () => {
      const s = new Shape();
      lagged(s, -1.45, 1.45, 0.5, 0, 0.3);
      for (const [i, x] of [-0.9, 0, 0.9].entries()) {
        s.cyl(0.13, 0.13, 0.7, { at: [x, 1, 0], color: [0x9a5a48, 0x7a868c, 0x9a5a48][i], tile: 'pipe', sides: 6 });
        s.cyl(0.2, 0.2, 0.08, { at: [x, 0.84, 0], color: BRASS, tile: 'steel', sides: 7 });
        const w = wheel(new Shape(), 0, 0, 0, 0.26, i === 1 ? 0xb04038 : YEL);
        s.add(w, { at: [x, 1.4, 0], rot: [-Math.PI / 2 + 0.25, 0, 0] });
      }
      for (const x of [-1.2, 1.2]) s.box(0.16, 0.5, 0.5, { at: [x, 0.2, 0], color: 0x5a4c48, tile: 'concrete' });
      return s;
    },
  },
  lockers: {
    w: 2.1, solid: [[-0.7, 0.2, 0.3], [0, 0.2, 0.3], [0.7, 0.2, 0.3]], h: 1.8,
    make: () => {
      const s = new Shape().box(2, 1.8, 0.4, { at: [0, 0.9, 0.2], color: 0x5e6c66, top: 0x86948a, tile: 'grime' });
      for (let i = 0; i < 4; i++) {
        decal(s, -0.75 + i * 0.5, 0.9, 0.405, 0.45, 1.66, 'enamel', i === 2 ? 0xa88a5a : 0x88988c);
        for (let j = 0; j < 3; j++) decal(s, -0.75 + i * 0.5, 1.5 - j * 0.08, 0.41, 0.24, 0.03, 'plain', 0x2a2a2c);
      }
      s.box(0.4, 0.26, 0.3, { at: [-0.5, 1.94, 0.2], color: 0xb8a478, tile: 'cardboard' });
      // a towel, and boots that somebody is coming back for
      s.box(0.3, 0.6, 0.03, { at: [0.76, 1.1, 0.43], color: 0xb06868, tile: 'knit', sway: 0 });
      return s.box(0.14, 0.24, 0.32, { at: [0.2, 0.12, 0.6], color: 0x2e282c, tile: 'rubber' }).box(0.14, 0.24, 0.32, { at: [0.4, 0.12, 0.58], rot: [0, 0.2, 0], color: 0x2e282c, tile: 'rubber' });
    },
  },
  teacorner: {
    w: 2.6, solid: [[-0.6, 0.4, 0.42], [0.2, 0.4, 0.42], [1.1, 0.6, 0.3]], h: 0.9, lamp: { at: [0, 1.9, 0.8], r: 7, color: 0xffb468, halo: 0.9 },
    make: () => {
      const s = legs(new Shape().box(1.5, 0.07, 0.7, { at: [-0.3, 0.78, 0.42], color: 0xb08a5c, tile: 'plank' }), 1.4, 0.6, 0.76, 0.08, { at: [0, 0, 0], color: SOOT });
      s.box(0.46, 0.1, 0.4, { at: [-0.7, 0.86, 0.4], color: SOOT, tile: 'steel' }).cyl(0.13, 0.13, 0.03, { at: [-0.7, 0.92, 0.4], color: 0xff8a40, glow: 1, sides: 7 });
      s.cyl(0.13, 0.18, 0.24, { at: [-0.7, 1.06, 0.4], color: 0x9ab0b8, tile: 'enamel', sides: 8 }).tube([[-0.56, 1.04, 0.4], [-0.42, 1.1, 0.4], [-0.38, 1.18, 0.4]], 0.03, { color: 0x9ab0b8, sides: 4, steps: 3 });
      for (const x of [-0.2, 0, 0.22]) s.cyl(0.06, 0.05, 0.12, { at: [x, 0.88, 0.5], color: x ? 0xe0d4b8 : 0x90606a, sides: 6 });
      s.box(0.42, 0.44, 0.42, { at: [1.1, 0.22, 0.6], color: 0x9a7a50, tile: 'plank' }).box(0.44, 0.06, 0.44, { at: [1.1, 0.47, 0.6], color: 0xb06868, tile: 'quilt' });
      s.cyl(0.05, 0.2, 0.14, { at: [0, 2.02, 0.5], color: 0x4a6a60, tile: 'enamel', sides: 8 }).ball(0.08, { at: [0, 1.94, 0.5], color: 0xffe0a8, glow: 1, seg: 5 }).bar([0, 2.08, 0.5], [0, 2.7, 0.1], 0.018, { color: SOOT });
      decal(s, 0.1, 1.6, 0.02, 0.5, 0.6, 'poster', 0xffffff);
      return decal(s, -0.6, 1.6, 0.02, 0.36, 0.46, 'notice', 0xe4dcc4);
    },
  },
  buckets: {
    w: 1.6,
    make: () => {
      const s = new Shape().box(1.5, 0.1, 0.24, { at: [0, 1.5, 0.12], color: 0x7a3038, tile: 'enamel' });
      for (let i = 0; i < 4; i++) s.cyl(0.17, 0.11, 0.3, { at: [-0.54 + i * 0.36, 1.2, 0.2], color: i === 2 ? 0xd8b050 : 0x9a3a40, tile: 'enamel', sides: 7 }).torus(0.14, 0.014, { at: [-0.54 + i * 0.36, 1.38, 0.2], color: 0x88888c, seg: 6, sides: 3, arc: Math.PI });
      return decal(s, 0, 1.8, 0.02, 0.9, 0.36, 'sign', 0xffffff);
    },
  },
  ladder: {
    w: 0.7,
    make: () => {
      const s = new Shape();
      for (const x of [-0.24, 0.24]) s.bar([x, 0, 0.2], [x, 3, 0.2], 0.035, { color: YEL });
      for (let y = 0.3; y < 3; y += 0.33) s.bar([-0.24, y, 0.2], [0.24, y, 0.2], 0.026, { color: YEL });
      return s;
    },
  },
  hosereel: { w: 1, make: () => new Shape().box(0.86, 0.86, 0.2, { at: [0, 1.2, 0.1], color: 0x8a3a3c, tile: 'enamel' }).torus(0.28, 0.09, { at: [0, 1.22, 0.24], color: 0xb8a078, tile: 'canvas', seg: 10, sides: 5 }).tube([[0.28, 1.1, 0.24], [0.4, 0.5, 0.28], [0.1, 0.1, 0.4]], 0.045, { color: 0xb8a078, sides: 4, steps: 4 }) },
  sacks: {
    solid: [[-0.3, 0, 0.42], [0.35, 0, 0.42]], h: 0.9,
    make: () => {
      const s = new Shape();
      for (const [x, y, z, a] of [[-0.42, 0.18, 0.1, 0.1], [0.4, 0.18, -0.05, -0.2], [0, 0.5, 0, 0.3]]) s.box(0.84, 0.34, 0.56, { at: [x, y, z], rot: [0, a, 0], color: 0xa8926c, top: 0xc4ae84, tile: 'webbing', bend: 0.05, vary: 0.1 });
      return decal(s, 0.02, 0.5, 0.31, 0.3, 0.3, 'number', 0xc4ae84);
    },
  },
  /** Fire under your feet: a square of bars with the furnace below. */
  firegrate: {
    lamp: { at: [0, 0.3, 0], r: 4.5, color: 0xff7a30, halo: 0, cone: 0 },
    make: () => {
      const s = mat(new Shape(), 0, 0.01, 0, 1.8, 1.8, 'ember', 0xffffff, 0.9, [0, 0, 2, 2]);
      for (let i = 0; i < 7; i++) s.box(0.09, 0.05, 1.9, { at: [-0.84 + i * 0.28, 0.035, 0], color: 0x4a3c3a, tile: 'steel' });
      for (const k of [-1, 1]) s.box(2, 0.06, 0.12, { at: [0, 0.035, k * 0.95], color: YEL, tile: 'hazard' }).box(0.12, 0.06, 2, { at: [k * 0.97, 0.035, 0], color: 0x5a4a44, tile: 'steel' });
      return s;
    },
  },
  brickpier: { cells: [1, 1], h: 2.4, peek: true, make: () => decal(new Shape().box(0.92, 2.5, 0.92, { at: [0, 1.25, 0], color: 0x6c4238, top: 0x9a6a54, tile: 'brick' }).box(1, 0.22, 1, { at: [0, 0.11, 0], color: YEL, tile: 'hazard' }), 0, 1.7, 0.47, 0.5, 0.5, 'number', 0xc8b090) },
  boilerling: {
    cells: [2, 2], h: 1.7, lamp: { at: [0, 0.6, 1.3], r: 5, color: 0xff8a40, halo: 0.6, cone: 0 },
    make: () => {
      const s = new Shape().cyl(0.72, 0.86, 1.3, { at: [0, 0.75, 0], color: 0x74524a, top: 0x9a7260, tile: 'rust', sides: 10 });
      s.ball(0.72, { at: [0, 1.4, 0], scale: [1, 0.55, 1], color: 0x8a6a5c, tile: 'rust', seg: 10, cut: 0.5 }).cyl(0.16, 0.16, 0.8, { at: [0.2, 2, -0.15], color: IRON, tile: 'pipe', sides: 6 });
      s.box(0.5, 0.36, 0.1, { at: [0, 0.5, 0.82], color: SOOT }).box(0.94, 0.1, 0.94, { at: [0, 0.05, 0], color: SOOT });
      decal(s, 0, 0.5, 0.875, 0.38, 0.24, 'ember', 0xffd0a0, 1);
      return decal(s.cyl(0.16, 0.16, 0.06, { at: [0, 1.1, 0.76], rot: [Math.PI / 2, 0, 0], color: BRASS, sides: 8 }), 0, 1.1, 0.795, 0.25, 0.25, 'dial', 0xf4ecd4, 0.5);
    },
  },
  conveyor: {
    w: 5, solid: [[-2, 0.5, 0.4], [-1.2, 0.5, 0.4], [-0.4, 0.5, 0.4], [0.4, 0.5, 0.4], [1.2, 0.5, 0.4], [2, 0.5, 0.4]], h: 0.8,
    make: () => {
      const s = new Shape();
      s.box(4.8, 0.1, 0.72, { at: [0, 0.72, 0.5], color: 0x3a3236, tile: 'rubber' }).box(4.9, 0.12, 0.08, { at: [0, 0.68, 0.88], color: YEL, tile: 'hazard' });
      for (let x = -2.2; x <= 2.2; x += 1.1) s.box(0.12, 0.66, 0.6, { at: [x, 0.33, 0.5], color: IRON, tile: 'rust' });
      for (let i = 0; i < 9; i++) s.lump(0.14 + (i % 3) * 0.04, { at: [-2 + i * 0.5, 0.86, 0.42 + (i % 2) * 0.16], rot: [i, i, 0], color: 0x342e34, top: 0x6a626a });
      return s;
    },
  },
  pressuredoor: {
    w: 2, lamp: { at: [0, 2.4, 0.4], r: 5, color: 0xffb060, halo: 0.6 },
    make: () => {
      const s = new Shape().box(1.7, 2.3, 0.14, { at: [0, 1.15, 0.07], color: 0x5a4a48, tile: 'rust' });
      s.box(1.2, 2, 0.12, { at: [0, 1.05, 0.16], color: 0x7a8a86, top: 0x9caaa0, tile: 'steel' });
      wheel(s, 0, 1.1, 0.28, 0.3);
      decal(s, 0, 1.75, 0.225, 0.36, 0.36, 'number', 0xb8c4b8);
      return s.ball(0.08, { at: [0, 2.42, 0.14], color: 0xffd8a0, glow: 1, seg: 5 });
    },
  },
};

/** Big pipe for the outside: from a to b, wrapped or bare. */
export function bigPipe(s: Shape, a: V3, b: V3, r: number, wrapped: boolean): Shape {
  s.bar(a, b, r, { color: wrapped ? 0xa89470 : 0x7a4e40, tile: wrapped ? 'canvas' : 'rust', sides: 8, uv: 0.5 });
  return s;
}
