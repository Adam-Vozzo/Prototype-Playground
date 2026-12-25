/** Things worth hitting. Each says what it's made of, how many hits it takes and what it falls into. */
import type { Stuff } from '../core/types';
import { Shape } from '../look/mesh';
import type { Tile } from '../look/tiles';
import { bush, decal, HUE, legs } from './shapes';

/** Width, height, depth, colour, texture, how many. */
export type Bit = readonly [number, number, number, number, Tile, number];
export interface Break {
  make(): Shape;
  bits: readonly Bit[];
  r: number;
  h: number;
  hp: number;
  stuff: Stuff;
  floors: readonly number[];
}
const WOOD = 0xb48a58;
const H = HUE;

export const BREAKS: Record<string, Break> = {
  crate: {
    r: 0.42, h: 0.75, hp: 2, stuff: 'wood', floors: [1, 2],
    bits: [[0.7, 0.05, 0.16, WOOD, 'plank', 5], [0.3, 0.05, 0.14, 0x9a7448, 'plank', 3]],
    make: () => {
      const s = new Shape().box(0.68, 0.62, 0.68, { at: [0, 0.35, 0], color: 0x9a7448, top: 0xb48a58, tile: 'plank', uv: 1 });
      for (const y of [0.09, 0.63]) s.box(0.76, 0.1, 0.76, { at: [0, y, 0], color: 0xc89c68, tile: 'plank' });
      for (const x of [-0.33, 0.33]) for (const z of [-0.33, 0.33]) s.box(0.1, 0.6, 0.1, { at: [x, 0.36, z], color: 0xc89c68, tile: 'plank' });
      return decal(s, 0, 0.36, 0.345, 0.4, 0.4, 'number', 0xc09866);
    },
  },
  parcel: {
    r: 0.4, h: 0.6, hp: 1, stuff: 'paper', floors: [1, 2, 3],
    bits: [[0.4, 0.03, 0.34, 0xc8a878, 'cardboard', 4], [0.2, 0.02, 0.26, H.paper, 'notice', 4]],
    make: () => {
      const s = new Shape().box(0.74, 0.44, 0.56, { at: [0, 0.22, 0], color: 0xb09064, top: 0xd0b080, tile: 'cardboard' });
      s.box(0.76, 0.46, 0.05, { at: [0, 0.22, 0.02], color: H.cream, tile: 'plain' }).box(0.05, 0.46, 0.58, { at: [-0.12, 0.22, 0], color: H.cream, tile: 'plain' });
      return s.box(0.42, 0.26, 0.4, { at: [0.08, 0.57, -0.02], rot: [0, 0.35, 0], color: 0xa88458, top: 0xc8a474, tile: 'cardboard' });
    },
  },
  chair: {
    r: 0.36, h: 0.95, hp: 1, stuff: 'wood', floors: [1, 2],
    bits: [[0.06, 0.48, 0.06, 0x8a6040, 'plank', 4], [0.44, 0.05, 0.44, 0xa87a50, 'plank', 1], [0.44, 0.16, 0.04, 0xa87a50, 'plank', 2]],
    make: () => {
      const s = legs(new Shape(), 0.48, 0.48, 0.46, 0.06, { color: 0x8a6040, tile: 'plank' }).box(0.52, 0.06, 0.5, { at: [0, 0.48, 0], color: 0xb88a5c, tile: 'plank' });
      for (const x of [-0.21, 0.21]) s.box(0.06, 0.52, 0.06, { at: [x, 0.74, -0.22], rot: [-0.08, 0, 0], color: 0x8a6040, tile: 'plank' });
      return s.box(0.48, 0.16, 0.05, { at: [0, 0.92, -0.24], color: 0xb88a5c, tile: 'plank' }).box(0.48, 0.1, 0.05, { at: [0, 0.7, -0.22], color: 0xb88a5c, tile: 'plank' });
    },
  },
  potplant: {
    r: 0.34, h: 1, hp: 1, stuff: 'stone', floors: [1],
    bits: [[0.2, 0.05, 0.16, 0xb8705c, 'plain', 5], [0.24, 0.1, 0.2, 0x4a3830, 'gravel', 2], [0.3, 0.04, 0.14, H.leaf, 'leaf', 4]],
    make: () => {
      const s = new Shape().cyl(0.3, 0.21, 0.4, { base: true, color: 0x9a5a4c, top: 0xc07c66, tile: 'grime', sides: 8 }).cyl(0.33, 0.33, 0.07, { at: [0, 0.4, 0], color: 0xc07c66, sides: 8 });
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05;
        s.card(0.22, 0.62, { at: [Math.sin(a) * 0.17, 0.72, Math.cos(a) * 0.17], rot: [0.5, a, 0], color: 0x5c8444, top: 0x94b464, tile: 'leaf', sway: 0.1 });
      }
      return bush(s, 0, 0.45, 0, 0.2);
    },
  },
  milk: {
    r: 0.36, h: 0.5, hp: 1, stuff: 'glass', floors: [1, 3],
    bits: [[0.1, 0.18, 0.02, 0xdce6e0, 'glass', 7], [0.5, 0.03, 0.08, 0x6a8ab0, 'enamel', 3]],
    make: () => {
      const s = new Shape();
      for (const k of [-1, 1]) s.box(0.62, 0.26, 0.04, { at: [0, 0.16, k * 0.2], color: 0x6a8ab0, tile: 'enamel' }).box(0.04, 0.26, 0.42, { at: [k * 0.3, 0.16, 0], color: 0x6a8ab0, tile: 'enamel' });
      for (let i = 0; i < 6; i++) if (i !== 4) s.cyl(0.035, 0.075, 0.42, { at: [-0.19 + (i % 3) * 0.19, 0.03, i < 3 ? -0.09 : 0.09], base: true, color: 0xb8c4bc, top: 0xf0f4ec, tile: 'plain', sides: 6 });
      return s;
    },
  },
  telly: {
    r: 0.4, h: 0.85, hp: 2, stuff: 'glass', floors: [1, 3],
    bits: [[0.1, 0.02, 0.14, 0x9ab0b0, 'glass', 5], [0.5, 0.05, 0.3, 0x8a6244, 'plank', 3], [0.16, 0.16, 0.2, 0x5a5a64, 'chrome', 2]],
    make: () => {
      const s = legs(new Shape(), 0.6, 0.4, 0.24, 0.05, { color: 0x4a3a34 }).box(0.76, 0.56, 0.46, { at: [0, 0.52, 0], color: 0x7a5238, top: 0xa07450, tile: 'plank' });
      decal(s, -0.1, 0.54, 0.235, 0.48, 0.4, 'screen', 0x9cc0b8, 0.55);
      for (const y of [0.64, 0.5]) s.cyl(0.045, 0.045, 0.04, { at: [0.28, y, 0.24], rot: [Math.PI / 2, 0, 0], color: H.mustard, sides: 6 });
      return s.bar([0, 0.8, 0], [-0.24, 1.15, 0], 0.014, { color: H.steel }).bar([0, 0.8, 0], [0.22, 1.18, 0], 0.014, { color: H.steel });
    },
  },
  easel: {
    r: 0.4, h: 1.1, hp: 1, stuff: 'paper', floors: [1],
    bits: [[0.26, 0.01, 0.34, H.paper, 'notice', 6], [0.07, 0.6, 0.05, 0x9a7448, 'plank', 3], [0.5, 0.04, 0.3, 0x9a7a54, 'canvas', 1]],
    make: () => {
      const s = new Shape();
      for (const x of [-0.32, 0.32]) s.bar([x, 0, 0.18], [x * 0.9, 1.1, 0], 0.03, { color: 0x9a7448 });
      s.bar([0, 0, -0.34], [0, 1, 0], 0.03, { color: 0x9a7448 }).box(0.78, 0.66, 0.05, { at: [0, 0.78, 0.06], rot: [-0.16, 0, 0], color: 0x8a6a48, tile: 'plank' });
      for (const [x, y, c] of [[-0.18, 0.84, H.paper], [0.18, 0.76, 0xe0c070], [-0.14, 0.6, 0xc8d4dc]] as const) s.box(0.26, 0.28, 0.01, { at: [x, y, 0.1 + (0.8 - y) * 0.15], rot: [-0.16, 0, 0], color: c, tile: 'notice', uv: 0 });
      return s;
    },
  },
  postbox: {
    r: 0.34, h: 1.1, hp: 3, stuff: 'metal', floors: [1],
    bits: [[0.4, 0.04, 0.4, 0x6a8aa6, 'enamel', 3], [0.2, 0.01, 0.14, H.paper, 'paper', 7]],
    make: () => {
      const s = new Shape().box(0.12, 0.5, 0.12, { at: [0, 0.25, 0], color: H.navy }).box(0.6, 0.56, 0.44, { at: [0, 0.76, 0], color: 0x587a98, top: 0x88a8c0, tile: 'enamel' });
      s.cyl(0.22, 0.22, 0.6, { at: [0, 1.04, 0], rot: [0, 0, Math.PI / 2], color: 0x88a8c0, tile: 'enamel', sides: 9 });
      return decal(decal(s, 0, 0.92, 0.226, 0.4, 0.07, 'plain', 0x1c1c26), 0, 0.68, 0.226, 0.3, 0.22, 'sign', H.cream);
    },
  },
  drum: {
    r: 0.36, h: 0.9, hp: 3, stuff: 'metal', floors: [2],
    bits: [[0.44, 0.04, 0.4, 0x8a9a92, 'rust', 3], [0.3, 0.04, 0.5, 0xc8a040, 'steel', 2]],
    make: () => {
      const s = new Shape().cyl(0.34, 0.34, 0.86, { base: true, color: 0x6a807a, top: 0x9ab0a4, tile: 'steel', sides: 10 });
      for (const y of [0.05, 0.44, 0.84]) s.cyl(0.365, 0.365, 0.05, { at: [0, y, 0], color: y === 0.44 ? 0xe0b030 : 0x54645e, sides: 10 });
      return s.cyl(0.06, 0.06, 0.05, { at: [0.14, 0.88, 0.08], color: 0x3a3032, sides: 6 });
    },
  },
  sack: {
    r: 0.38, h: 0.7, hp: 1, stuff: 'cloth', floors: [2, 3],
    bits: [[0.4, 0.03, 0.4, 0xb8a078, 'webbing', 3], [0.13, 0.12, 0.13, 0x3a343c, 'plain', 6]],
    make: () => new Shape().ball(0.36, { at: [0, 0.32, 0], scale: [1, 0.95, 0.85], color: 0x9a845e, top: 0xc4ae84, tile: 'webbing', seg: 8, bend: 0.04 }).cyl(0.17, 0.1, 0.16, { at: [0, 0.68, 0], color: 0xc4ae84, tile: 'webbing', sides: 7 }).cyl(0.11, 0.11, 0.05, { at: [0, 0.62, 0], color: 0x8a4a50, sides: 7 }),
  },
  gaugebox: {
    r: 0.34, h: 1.1, hp: 2, stuff: 'glass', floors: [2],
    bits: [[0.4, 0.04, 0.3, 0x5e6e68, 'enamel', 3], [0.12, 0.02, 0.12, 0xd8e0d8, 'glass', 4], [0.2, 0.03, 0.2, 0xc89a48, 'chrome', 2]],
    make: () => {
      const s = new Shape().cyl(0.07, 0.07, 0.6, { base: true, color: 0x9a5a48, tile: 'pipe', sides: 6 }).cyl(0.24, 0.24, 0.08, { base: true, color: 0x5a4a48, sides: 8 });
      s.box(0.62, 0.48, 0.24, { at: [0, 0.82, 0], color: 0x54665f, top: 0x82968a, tile: 'enamel' }).cyl(0.19, 0.19, 0.05, { at: [-0.1, 0.84, 0.14], rot: [Math.PI / 2, 0, 0], color: 0xc89a48, tile: 'chrome', sides: 9 });
      return decal(s, -0.1, 0.84, 0.17, 0.3, 0.3, 'dial', 0xf4ecd4, 0.5).ball(0.05, { at: [0.2, 0.92, 0.13], color: 0xffb060, glow: 1, seg: 4 });
    },
  },
  lagroll: {
    r: 0.38, h: 0.65, hp: 1, stuff: 'cloth', floors: [2],
    bits: [[0.6, 0.05, 0.3, 0xd8c498, 'canvas', 4], [0.3, 0.04, 0.3, 0xb8a47c, 'quilt', 3]],
    make: () => new Shape().cyl(0.32, 0.32, 0.66, { at: [0, 0.32, 0], rot: [0, 0, Math.PI / 2], color: 0xcdb890, tile: 'quilt', sides: 9 }).cyl(0.12, 0.12, 0.68, { at: [0, 0.32, 0], rot: [0, 0, Math.PI / 2], color: 0x5a4a40, sides: 7 }).box(0.05, 0.68, 0.68, { at: [0.12, 0.33, 0], color: 0x7a5a48 }),
  },
  toolbox: {
    r: 0.36, h: 0.55, hp: 2, stuff: 'metal', floors: [2, 3],
    bits: [[0.4, 0.04, 0.24, 0x9a3f44, 'enamel', 3], [0.05, 0.4, 0.05, 0xa8a8b0, 'chrome', 4]],
    make: () => new Shape().box(0.72, 0.34, 0.36, { at: [0, 0.18, 0], color: 0x84363c, top: 0xa84c50, tile: 'enamel' }).box(0.74, 0.06, 0.38, { at: [0, 0.36, 0], color: 0x5a282e }).bar([-0.24, 0.38, 0], [-0.24, 0.52, 0], 0.025, { color: 0xb0b0b8 }).bar([0.24, 0.38, 0], [0.24, 0.52, 0], 0.025, { color: 0xb0b0b8 }).bar([-0.26, 0.53, 0], [0.26, 0.53, 0], 0.035, { color: 0x3a3032 }).box(0.12, 0.1, 0.04, { at: [0, 0.3, 0.19], color: H.mustard, tile: 'chrome' }),
  },
  snowcrate: {
    r: 0.42, h: 0.85, hp: 2, stuff: 'wood', floors: [3],
    bits: [[0.7, 0.05, 0.16, 0x9a8468, 'plank', 5], [0.24, 0.16, 0.22, 0xd8e2ee, 'snow', 4]],
    make: () => new Shape().box(0.72, 0.62, 0.72, { at: [0, 0.31, 0], color: 0x7c6850, top: 0xa08868, tile: 'plank', uv: 1 }).box(0.8, 0.09, 0.8, { at: [0, 0.32, 0], color: 0xb09a78, tile: 'plank' }).box(0.8, 0.2, 0.8, { at: [0, 0.72, 0], color: 0xa8b6cc, top: 0xe0e8f2, tile: 'snow', taper: 0.7, bend: 0.05 }),
  },
  birdcage: {
    r: 0.34, h: 0.95, hp: 1, stuff: 'metal', floors: [3],
    bits: [[0.03, 0.5, 0.03, 0xd0c090, 'chrome', 7], [0.4, 0.04, 0.4, 0x8a7258, 'plank', 2], [0.1, 0.02, 0.16, 0xd8d4cc, 'feather', 5]],
    make: () => {
      const s = new Shape().cyl(0.32, 0.32, 0.08, { base: true, color: 0x8a7258, tile: 'plank', sides: 9 }).cyl(0.33, 0.33, 0.05, { at: [0, 0.55, 0], color: 0xd0c090, open: true, sides: 9 });
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const x = Math.sin(a) * 0.3;
        const z = Math.cos(a) * 0.3;
        s.bar([x, 0.06, z], [x, 0.56, z], 0.017, { color: 0xd0c090, sides: 3 }).bar([x, 0.56, z], [0, 0.86, 0], 0.017, { color: 0xd0c090, sides: 3 });
      }
      return s.torus(0.07, 0.018, { at: [0, 0.92, 0], color: 0xd0c090, seg: 6, sides: 3 }).bar([-0.2, 0.3, 0], [0.2, 0.3, 0], 0.02, { color: 0x8a7258 });
    },
  },
  slates: {
    r: 0.38, h: 0.6, hp: 2, stuff: 'stone', floors: [3],
    bits: [[0.4, 0.04, 0.3, 0x7a8498, 'slab', 4], [0.2, 0.04, 0.24, 0x949eb0, 'slab', 4]],
    make: () => {
      const s = new Shape();
      for (let i = 0; i < 8; i++) s.box(0.62, 0.055, 0.46, { at: [((i * 7) % 5) * 0.02 - 0.04, 0.04 + i * 0.062, ((i * 3) % 4) * 0.02], rot: [0, ((i * 11) % 7) * 0.06 - 0.18, 0], color: i % 2 ? 0x707a90 : 0x8c96aa, tile: 'slab' });
      return s.box(0.5, 0.07, 0.4, { at: [0, 0.56, 0], color: 0xd4deea, tile: 'snow', bend: 0.03 });
    },
  },
};
