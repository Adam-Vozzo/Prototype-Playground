/** The roofs: tar paper, snow, wire and birds. Red lamps mark anything tall enough to be hit by weather. */
import { Shape } from '../look/mesh';
import { c3, quad } from './bake';
import { decal, HUE, legs, mat, washing, type PartDef } from './shapes';

const SNOW = 0xc6d2e2;
const TAR = 0x4c4a5a;
const BRICK = 0x7e5a5c;
const WOOD = 0x8a7258;
const GREY = 0x868a9a;
const RED = 0xff4a38;

const cap = (s: Shape, x: number, y: number, z: number, w: number, d: number, h = 0.12) => s.box(w, h, d, { at: [x, y + h / 2, z], color: 0xa8b6cc, top: 0xd8e2ee, tile: 'snow', bend: 0.04, taper: 0.86 });
const chimneyAt = (s: Shape, x: number, h: number, pots: number) => {
  s.box(0.86, h, 0.8, { at: [x, h / 2, 0], color: BRICK, top: 0xa07a76, tile: 'brick' }).box(0.98, 0.14, 0.92, { at: [x, h, 0], color: 0x9a8a90, tile: 'concrete' });
  for (let i = 0; i < pots; i++) s.cyl(0.12, 0.16, 0.36, { at: [x - 0.2 + i * 0.4, h + 0.07, 0], base: true, color: 0xb07a64, sides: 7 });
  return cap(s, x, h + 0.06, 0.26, 0.9, 0.36, 0.1);
};

export const ROOFS: Record<string, PartDef> = {
  chimney: { cells: [1, 1], h: 1.7, make: () => chimneyAt(new Shape(), 0, 1.45, 2) },
  chimneys: {
    cells: [3, 1], h: 1.9,
    make: () => {
      const s = new Shape().box(2.8, 1.3, 0.82, { at: [0, 0.65, 0], color: BRICK, top: 0xa07a76, tile: 'brick' }).box(2.96, 0.14, 0.96, { at: [0, 1.36, 0], color: 0x9a8a90, tile: 'concrete' });
      for (let i = 0; i < 5; i++) s.cyl(0.13, 0.17, 0.3 + (i % 2) * 0.2, { at: [-1.1 + i * 0.55, 1.42, -0.1], base: true, color: i === 3 ? 0x6a6a74 : 0xb07a64, sides: 7 });
      cap(s, -0.6, 1.42, 0.3, 1.4, 0.3);
      return cap(s, 0.9, 1.42, 0.3, 0.8, 0.3);
    },
  },
  skylight3: {
    cells: [3, 2], h: 0.7, lamp: { at: [0, 0.9, 0], r: 7, color: 0xffb060, halo: 0, cone: 0 },
    make: () => {
      const s = new Shape().box(2.9, 0.42, 1.9, { at: [0, 0.21, 0], color: TAR, top: 0x7a7888, tile: 'roofing' });
      const lit = c3(0xffc878);
      const dim = c3(0xf0a858);
      // a glass tent with somebody's kitchen under it
      for (const k of [1, -1]) quad(s, [-1.4 * k, 0.44, 0.9 * k], [1.4 * k, 0.44, 0.9 * k], [1.4 * k, 0.92, 0], [-1.4 * k, 0.92, 0], [0, 0, 4, 1], 'plain', [dim, dim, lit, lit], 0.92);
      for (const k of [1, -1]) s.slab([[-0.9, 0.42], [0.9, 0.42], [0, 0.94]], 0.06, { at: [1.42 * k, 0, 0], rot: [0, Math.PI / 2, 0], color: GREY });
      s.box(2.96, 0.07, 0.12, { at: [0, 0.94, 0], color: GREY });
      for (const x of [-0.7, 0, 0.7]) s.bar([x, 0.46, 0.92], [x, 0.95, 0], 0.03, { color: GREY });
      return cap(s, -0.8, 0.95, -0.1, 0.9, 0.4, 0.08);
    },
  },
  skylight2: {
    cells: [2, 2], h: 0.6, lamp: { at: [0, 0.8, 0], r: 6, color: 0xffb060, halo: 0, cone: 0 },
    make: () => {
      const s = new Shape().box(1.8, 0.4, 1.8, { at: [0, 0.2, 0], color: TAR, top: 0x7a7888, tile: 'roofing' });
      s.ball(0.82, { at: [0, 0.4, 0], scale: [1, 0.55, 1], color: 0xffb868, top: 0xffdca0, glow: 0.85, tile: 'plain', seg: 8, cut: 0.5 });
      for (let i = 0; i < 4; i++) s.torus(0.83, 0.025, { at: [0, 0.4, 0], rot: [0, (i * Math.PI) / 4, 0], scale: [1, 0.55, 1], color: GREY, seg: 7, sides: 3, arc: Math.PI });
      return s;
    },
  },
  mast: {
    solid: [[0, 0, 0.2]], h: 3, peek: true,
    make: () => {
      const s = new Shape().box(0.5, 0.2, 0.5, { at: [0, 0.1, 0], color: 0x7a7888, tile: 'concrete' }).bar([0, 0, 0], [0, 3.4, 0], 0.045, { color: GREY, tile: 'steel' });
      for (let i = 0; i < 5; i++) s.bar([-0.75 + i * 0.11, 2.1 + i * 0.26, 0], [0.75 - i * 0.11, 2.1 + i * 0.26, 0], 0.028, { color: 0xb8bcc8 });
      s.bar([0, 2.1, -0.4], [0, 2.1, 0.4], 0.028, { color: 0xb8bcc8 });
      for (const [x, z] of [[-0.9, 0.5], [0.9, 0.5], [0, -1]]) s.bar([0, 2, 0], [x, 0.05, z], 0.014, { color: 0x6a6e7c, tile: 'cable' });
      return s;
    },
  },
  mastred: {
    solid: [[0, 0, 0.24]], h: 3, peek: true, lamp: { at: [0, 3.6, 0], r: 7.5, color: 0xff4a38, halo: 1.1, cone: 0 },
    make: () => {
      const s = new Shape();
      for (const [x, z] of [[-0.24, 0.2], [0.24, 0.2], [0, -0.24]]) s.bar([x, 0, z], [x * 0.3, 3.4, z * 0.3], 0.035, { color: 0xa8a4ac });
      for (let y = 0.4; y < 3.2; y += 0.55) {
        const k = 1 - y / 4.8;
        s.bar([-0.24 * k, y, 0.2 * k], [0.24 * k, y + 0.28, 0.2 * k], 0.022, { color: 0xa8a4ac }).bar([0.24 * k, y, 0.2 * k], [0, y + 0.28, -0.24 * k], 0.022, { color: 0xa8a4ac });
      }
      return s.ball(0.13, { at: [0, 3.55, 0], color: RED, glow: 1, seg: 6 });
    },
  },
  beacon: {
    solid: [[0, 0, 0.16]], h: 1.2, lamp: { at: [0, 1.25, 0], r: 5.5, color: 0xff4a38, halo: 0.9, cone: 0 },
    make: () => new Shape().box(0.34, 0.16, 0.34, { at: [0, 0.08, 0], color: 0x7a7888 }).cyl(0.06, 0.08, 1, { base: true, color: 0xd8c050, tile: 'hazard', sides: 6 }).ball(0.13, { at: [0, 1.14, 0], color: RED, glow: 1, seg: 6 }).cyl(0.02, 0.15, 0.08, { at: [0, 1.28, 0], color: TAR, sides: 6 }),
  },
  loft: {
    cells: [3, 2], h: 2, w: 3, lamp: { at: [0, 1.5, 1.5], r: 6.5, color: 0xffb468, halo: 0.8, cone: 0 },
    make: () => {
      const s = legs(new Shape(), 2.6, 1.6, 0.5, 0.12, { color: WOOD, tile: 'plank' });
      s.box(2.7, 1.25, 1.6, { at: [0, 1.1, -0.05], color: 0x7a8c9c, top: 0x9cb0be, tile: 'plank' });
      s.slab([[-1.5, 1.7], [1.5, 1.7], [1.5, 1.85], [0, 2.35], [-1.5, 1.85]], 1.9, { color: BRICK, tile: 'corrugated' });
      cap(s, -0.7, 2.06, 0.1, 1.2, 1.4, 0.1);
      for (let i = 0; i < 5; i++) {
        s.box(0.3, 0.34, 0.03, { at: [-1.02 + i * 0.51, 1.3, 0.76], color: i === 3 ? 0xffc070 : 0x2a2630, glow: i === 3 ? 0.9 : 0 });
        s.box(0.4, 0.04, 0.24, { at: [-1.02 + i * 0.51, 1.09, 0.86], color: 0xd8ceb4, tile: 'plank' });
      }
      // residents
      for (const [x, y, z, c] of [[-0.95, 1.17, 0.9, 0xb0b8c8], [0.05, 1.17, 0.9, 0xd8d4cc], [0.9, 2.12, 0.6, 0x9aa0b4], [-0.3, 0.88, 0.95, 0xc8c0b8]] as const) s.ball(0.1, { at: [x, y, z], scale: [0.8, 0.9, 1.3], color: c, tile: 'feather', seg: 5 }).ball(0.055, { at: [x, y + 0.1, z + 0.1], color: 0x7a86a0, seg: 4 });
      s.box(2.7, 0.06, 0.6, { at: [0, 0.76, 0.9], color: WOOD, tile: 'plank' });
      s.box(0.5, 0.05, 1, { at: [1.05, 0.4, 1.25], rot: [0.62, 0, 0], color: WOOD, tile: 'plank' });
      return decal(s, -0.98, 0.68, 0.765, 0.5, 0.3, 'notice', HUE.paper);
    },
  },
  watertank: {
    cells: [2, 2], h: 1.2, peek: true,
    make: () => {
      const s = legs(new Shape(), 1.7, 1.7, 1.3, 0.14, { color: WOOD, tile: 'plank' });
      s.bar([-0.8, 0.1, 0.8], [0.8, 1.2, 0.8], 0.05, { color: WOOD }).bar([0.8, 0.1, 0.8], [-0.8, 1.2, 0.8], 0.05, { color: WOOD });
      s.cyl(0.92, 0.98, 1.3, { at: [0, 1.95, 0], color: 0x7a6250, top: 0xa08468, tile: 'plank', sides: 11 });
      for (const y of [1.5, 2.3]) s.cyl(1, 1, 0.07, { at: [0, y, 0], color: GREY, tile: 'steel', sides: 11 });
      return s.cone(1.06, 0.5, { at: [0, 2.6, 0], base: true, color: 0xb0bccc, top: 0xe0e8f0, tile: 'snow', sides: 11 });
    },
  },
  cowl: { solid: [[0, 0, 0.3]], h: 1, make: () => new Shape().cyl(0.2, 0.24, 0.8, { base: true, color: GREY, tile: 'steel', sides: 7 }).cyl(0.12, 0.42, 0.24, { at: [0, 0.92, 0], color: 0x9a9eac, tile: 'steel', sides: 8 }).cyl(0.14, 0.36, 0.08, { at: [0, 1.06, 0], color: SNOW, tile: 'snow', sides: 7 }) },
  duct: {
    cells: [3, 1], h: 1.1,
    make: () => {
      const s = new Shape().box(2.9, 0.7, 0.8, { at: [0, 0.65, 0], color: 0x747a8a, top: 0x9ca2b2, tile: 'vent' });
      for (const x of [-1.1, 0, 1.1]) s.box(0.1, 0.8, 0.9, { at: [x, 0.62, 0], color: 0x646a7a, tile: 'steel' });
      s.box(0.12, 0.3, 0.6, { at: [-1.2, 0.15, 0], color: TAR }).box(0.12, 0.3, 0.6, { at: [1.2, 0.15, 0], color: TAR });
      return cap(s, 0.3, 1, 0, 1.9, 0.6);
    },
  },
  drift: { make: () => new Shape().ball(0.9, { scale: [1.3, 0.28, 0.8], color: 0x9aa8c0, top: 0xd4deea, tile: 'snow', seg: 7, cut: 0.5 }) },
  duckboard: {
    make: () => {
      const s = new Shape();
      for (let i = 0; i < 6; i++) s.box(1.7, 0.05, 0.22, { at: [0, 0.05, -0.8 + i * 0.32], color: 0x9a8468, tile: 'plank', vary: 0.12 });
      return s;
    },
  },
  roofdoor: {
    cells: [3, 2], h: 2.4, w: 3, lamp: { at: [0, 2.2, 1.4], r: 7.5, color: 0xffb060, halo: 1 },
    make: () => {
      const s = new Shape().box(2.8, 2.3, 1.9, { at: [0, 1.15, 0], color: 0x767688, top: 0xa0a0b0, tile: 'panel', uv: 0.34 }).box(3, 0.16, 2.1, { at: [0, 2.36, 0], color: TAR, tile: 'roofing' });
      cap(s, 0.2, 2.44, 0, 2.4, 1.7);
      decal(s, -0.4, 1.02, 0.96, 0.95, 2, 'door', 0x7898b0);
      s.box(0.1, 2.1, 0.08, { at: [-0.94, 1.05, 0.98], color: GREY }).box(0.1, 2.1, 0.08, { at: [0.14, 1.05, 0.98], color: GREY });
      decal(s, 0.8, 1.45, 0.96, 0.56, 0.6, 'windowlit', 0xffffff, 0.95);
      s.ball(0.1, { at: [-0.4, 2.2, 1.05], color: 0xffe0a8, glow: 1, seg: 5 });
      return decal(s, 0.8, 0.7, 0.96, 0.4, 0.5, 'notice', HUE.paper);
    },
  },
  billboard: {
    cells: [4, 1], h: 1.4, peek: true,
    make: () => {
      // seen from behind, as everything up here is
      const s = new Shape();
      for (const x of [-1.7, 0, 1.7]) s.box(0.14, 2.3, 0.14, { at: [x, 1.15, 0.05], color: 0x6a6c7c, tile: 'steel' }).bar([x, 1.7, 0.05], [x, 0.05, 0.45], 0.05, { color: 0x6a6c7c });
      for (let i = 0; i < 6; i++) s.box(3.9, 0.3, 0.05, { at: [0, 0.6 + i * 0.32, -0.08], color: 0x8a7a72, tile: 'plank', vary: 0.14 });
      return cap(s, 0, 2.36, -0.06, 3.8, 0.24, 0.1);
    },
  },
  deckchair: { solid: [[0, 0, 0.36]], h: 0.8, make: () => new Shape().bar([-0.3, 0, 0.4], [-0.3, 0.9, -0.4], 0.035, { color: WOOD }).bar([0.3, 0, 0.4], [0.3, 0.9, -0.4], 0.035, { color: WOOD }).bar([-0.3, 0, -0.4], [-0.3, 0.5, 0.35], 0.035, { color: WOOD }).bar([0.3, 0, -0.4], [0.3, 0.5, 0.35], 0.035, { color: WOOD }).box(0.54, 0.04, 1, { at: [0, 0.5, -0.02], rot: [0.72, 0, 0], color: 0xb06a72, tile: 'canvas' }).box(0.5, 0.06, 0.4, { at: [0, 0.4, 0.14], rot: [0.6, 0, 0], color: SNOW, tile: 'snow' }) },
  snowman: {
    solid: [[0, 0, 0.42]], h: 1.3,
    make: () => {
      // dressed as an official
      const s = new Shape().ball(0.44, { at: [0, 0.36, 0], color: 0xa8b6cc, top: 0xdce6f0, tile: 'snow', seg: 8 }).ball(0.31, { at: [0, 0.9, 0], color: 0xb0bed2, top: 0xe0e8f2, tile: 'snow', seg: 7 }).ball(0.22, { at: [0, 1.28, 0], color: 0xb8c6d8, top: 0xe4ecf4, tile: 'snow', seg: 7 });
      s.box(0.42, 0.1, 0.42, { at: [0, 1.48, 0], color: 0x4a5a78, tile: 'canvas' }).box(0.3, 0.14, 0.3, { at: [0, 1.56, 0], color: 0x4a5a78, tile: 'canvas' });
      s.box(0.24, 0.3, 0.02, { at: [0.05, 0.86, 0.31], color: HUE.paper, tile: 'notice', uv: 0 });
      return s.bar([-0.28, 0.98, 0], [-0.8, 1.2, 0.12], 0.025, { color: WOOD }).bar([0.28, 0.98, 0], [0.7, 0.8, 0.3], 0.025, { color: WOOD }).cyl(0.05, 0.05, 0.05, { at: [0, 1.28, 0.22], rot: [Math.PI / 2, 0, 0], color: 0x2a2630, sides: 6 });
    },
  },
  line5r: { solid: [[-2.5, 0, 0.12], [2.5, 0, 0.12]], h: 2.1, peek: true, make: () => { const s = new Shape(); for (const x of [-2.5, 2.5]) s.box(0.12, 2.1, 0.12, { at: [x, 1.05, 0], color: WOOD, tile: 'plank' }); return washing(s, 5, 2, 0, 1); } },
  winchhouse: {
    w: 3.4, solid: [[-1, 0.5, 0.5], [0, 0.5, 0.5], [1, 0.5, 0.5]], h: 1.4, lamp: { at: [0.9, 1.9, 0.9], r: 7, color: 0xffb468, halo: 0.9 },
    make: () => {
      const s = new Shape().box(3, 0.4, 0.9, { at: [0, 0.2, 0.5], color: 0x6a6878, tile: 'concrete' });
      s.cyl(0.42, 0.42, 1.3, { at: [-0.5, 0.86, 0.5], rot: [0, 0, Math.PI / 2], color: 0x8a6a50, tile: 'cable', sides: 10 });
      for (const x of [-1.2, 0.2]) s.cyl(0.56, 0.56, 0.1, { at: [x, 0.86, 0.5], rot: [0, 0, Math.PI / 2], color: 0xe0b030, tile: 'hazard', sides: 10 });
      s.box(0.8, 0.66, 0.7, { at: [0.85, 0.74, 0.5], color: 0x5a7a88, top: 0x86a4b0, tile: 'vent' });
      return s.ball(0.09, { at: [0.9, 1.9, 0.4], color: 0xffe0a8, glow: 1, seg: 5 }).bar([0.9, 2, 0.4], [0.9, 2.3, 0.02], 0.02, { color: TAR });
    },
  },
  stove: {
    solid: [[0, 0, 0.45]], h: 1, lamp: { at: [0, 0.7, 0.8], r: 7, color: 0xff9a50, halo: 0.8, cone: 0 },
    make: () => {
      const s = legs(new Shape(), 0.6, 0.6, 0.2, 0.08, { color: 0x3a3440 });
      s.cyl(0.36, 0.42, 0.8, { at: [0, 0.6, 0], color: 0x4a4450, top: 0x6a6470, tile: 'steel', sides: 9 }).cyl(0.44, 0.44, 0.06, { at: [0, 1.02, 0], color: 0x3a3440, sides: 9 });
      s.box(0.36, 0.3, 0.1, { at: [0, 0.55, 0.38], color: 0x2a2630 });
      decal(s, 0, 0.55, 0.435, 0.28, 0.2, 'ember', 0xffd0a0, 1);
      return s.cyl(0.09, 0.09, 1.5, { at: [0, 1.7, -0.2], color: 0x5a5460, tile: 'pipe', sides: 6 });
    },
  },
  dishbig: {
    cells: [2, 2], h: 1.8, peek: true,
    make: () => {
      const s = new Shape().cyl(0.34, 0.5, 0.8, { base: true, color: 0x7a7888, tile: 'concrete', sides: 8 }).bar([0, 0.7, 0], [0, 1.5, 0.1], 0.1, { color: GREY });
      s.cyl(1.05, 0.24, 0.42, { at: [0, 1.75, 0.2], rot: [0.85, 0, 0], color: 0x9aa0b0, top: 0xc8ccd8, tile: 'enamel', sides: 11 });
      return s.bar([0, 1.75, 0.2], [0, 2.4, 0.95], 0.03, { color: GREY }).ball(0.09, { at: [0, 2.42, 0.97], color: RED, glow: 0.8, seg: 5 });
    },
  },
  target: {
    // a landing ring for something that never came
    make: () => {
      const s = new Shape();
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const b = ((i + 0.7) / 20) * Math.PI * 2;
        const col = c3(i % 2 ? 0xd8c070 : 0xd8d4d0);
        const at = (r: number, t: number) => [Math.sin(t) * r, 0.02, Math.cos(t) * r] as const;
        quad(s, at(3.6, a), at(3.6, b), at(3.25, b), at(3.25, a), [0, 0, 1, 0.3], 'grime', [col, col, col, col]);
      }
      return s;
    },
  },
  rail3: { w: 3, make: () => mat(new Shape(), 0, 0.02, 0, 3, 0.2, 'hazard', 0xffffff, 0, [0, 0, 3, 0.2]) },
};
