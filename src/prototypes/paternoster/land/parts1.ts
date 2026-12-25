/**
 * Everything that stands about and doesn't move. Models face +Z (the camera). Things hung on a wall have their back at z = 0.
 * Repeat the same few a lot and let one in ten be somebody's own.
 */
import { Shape, type V3 } from '../look/mesh';
import { c3, quad } from './bake';
import { bush, decal, HUE, legs, mat, washing, type PartDef } from './shapes';

const H = HUE;
const line = (len: number, pick: number) => (): Shape => {
  const s = new Shape();
  for (const x of [-1, 1]) {
    s.box(0.12, 2.1, 0.12, { at: [(x * len) / 2, 1.05, 0], color: H.navy, tile: 'grime' });
    s.box(0.1, 0.1, 0.9, { at: [(x * len) / 2, 2.05, 0], color: H.navy, tile: 'grime' });
    // stopped pulleys
    for (const z of [-0.4, 0.4]) s.cyl(0.1, 0.1, 0.06, { at: [(x * len) / 2 - x * 0.08, 2.05, z], rot: [0, 0, Math.PI / 2], color: H.mustard, tile: 'steel', sides: 8 });
  }
  washing(s, len, 2, 0.4, pick);
  return washing(s, len, 2, -0.4, pick + 3);
};

export const HOME: Record<string, PartDef> = {
  bench: {
    solid: [[-0.6, 0, 0.32], [0, 0, 0.32], [0.6, 0, 0.32]], h: 0.8, w: 2,
    make: () => {
      const s = new Shape();
      for (const x of [-0.7, 0.7]) s.box(0.18, 0.42, 0.56, { at: [x, 0.21, 0], color: H.concrete, tile: 'concrete' });
      for (const z of [-0.18, 0, 0.18]) s.box(1.9, 0.06, 0.14, { at: [0, 0.45, z], color: H.wood, tile: 'plank', vary: 0.12 });
      for (const y of [0.68, 0.86]) s.box(1.9, 0.13, 0.05, { at: [0, y, -0.28], rot: [-0.12, 0, 0], color: H.wood, tile: 'plank', vary: 0.12 });
      for (const x of [-0.7, 0.7]) s.box(0.07, 0.5, 0.06, { at: [x, 0.68, -0.31], color: H.navy });
      return s;
    },
  },
  planter: {
    cells: [2, 1], h: 1.3,
    make: () => {
      const s = new Shape().box(1.9, 0.62, 0.9, { at: [0, 0.31, 0], color: 0x8a8288, top: 0xb4aab0, tile: 'concrete', taper: [1.04, 1.08] });
      s.box(1.72, 0.04, 0.76, { at: [0, 0.62, 0], color: 0x4a3830, tile: 'gravel' });
      s.box(1.5, 0.06, 0.02, { at: [0, 0.4, 0.475], color: H.chalk, tile: 'plain' });
      bush(s, -0.55, 0.62, 0.05, 0.42);
      bush(s, 0.15, 0.62, -0.1, 0.5, 0x5f8448);
      bush(s, 0.65, 0.6, 0.12, 0.34, 0x86a04e);
      return s;
    },
  },
  planter3: {
    cells: [3, 1], h: 1.3,
    make: () => {
      const s = new Shape().box(2.9, 0.62, 0.9, { at: [0, 0.31, 0], color: 0x8a8288, top: 0xb4aab0, tile: 'concrete', taper: [1.03, 1.08] });
      s.box(2.7, 0.04, 0.76, { at: [0, 0.62, 0], color: 0x4a3830, tile: 'gravel' });
      [[-1, 0.36], [-0.4, 0.48], [0.45, 0.42], [1.05, 0.5]].forEach(([x, r], i) => bush(s, x, 0.62, i % 2 ? 0.1 : -0.08, r, i % 2 ? 0x5f8448 : 0x86a04e));
      // someone's garden gnome is a traffic cone
      s.cone(0.14, 0.42, { at: [0, 0.62, 0.24], color: H.mustard, tile: 'plain', sides: 6, base: true });
      return s;
    },
  },
  lamppost: {
    solid: [[0, 0, 0.16]], h: 3, peek: true, lamp: { at: [0, 2.95, 0.7], r: 9, color: 0xffb468 },
    make: () => {
      const s = new Shape().cyl(0.13, 0.17, 0.5, { at: [0, 0, 0], base: true, color: H.navy, tile: 'grime' });
      s.tube([[0, 0.4, 0], [0, 2.7, 0], [0, 3.15, 0.25], [0, 3.15, 0.7]], 0.055, { color: H.navy, tile: 'grime', sides: 5, steps: 7 });
      s.cyl(0.08, 0.3, 0.18, { at: [0, 3.06, 0.7], color: 0x5a6a82, tile: 'enamel', sides: 8 });
      s.ball(0.15, { at: [0, 2.95, 0.7], color: 0xffdca0, glow: 1, seg: 6 });
      return s;
    },
  },
  bulb: {
    w: 0.4, lamp: { at: [0, 0, 0.35], r: 6, color: 0xffb060, halo: 0.8 },
    make: () => {
      const s = new Shape().box(0.14, 0.2, 0.06, { at: [0, 0.1, 0.03], color: H.dark });
      s.bar([0, 0.14, 0.04], [0, 0.18, 0.24], 0.03, { color: H.dark });
      s.cyl(0.05, 0.17, 0.1, { at: [0, 0.13, 0.26], color: 0x4a5a6a, tile: 'enamel', sides: 7 });
      return s.ball(0.09, { at: [0, 0.03, 0.26], color: 0xffe0a8, glow: 1, seg: 5 });
    },
  },
  tube: {
    w: 1.4, lamp: { at: [0, -0.1, 0.3], r: 6.5, color: 0xbcd2dc, halo: 0.7, cone: 0 },
    make: () => new Shape().box(1.36, 0.09, 0.12, { at: [0, 0.06, 0.07], color: 0x9aa0a8, tile: 'enamel' }).box(1.2, 0.07, 0.07, { at: [0, -0.02, 0.09], color: 0xe8f4f8, tile: 'plain', glow: 1 }),
  },
  badtube: {
    w: 1.4, lamp: { at: [0, -0.1, 0.3], r: 6.5, color: 0xbcd2dc, flicker: 0.8, halo: 0.7, cone: 0 },
    make: () => new Shape().box(1.36, 0.09, 0.12, { at: [0, 0.06, 0.07], rot: [0, 0, 0.09], color: 0x9aa0a8, tile: 'enamel' }).box(1.2, 0.07, 0.07, { at: [0, -0.02, 0.09], rot: [0, 0, 0.09], color: 0xcfdde4, tile: 'plain', glow: 0.7 }),
  },
  letterboxes: {
    w: 2.5, solid: [[-0.8, 0.1, 0.3], [0, 0.1, 0.3], [0.8, 0.1, 0.3]], h: 1.7,
    make: () => {
      const s = new Shape().box(2.4, 1.3, 0.3, { at: [0, 1.05, 0.15], color: 0x44586e, top: 0x6a8298, tile: 'enamel' });
      s.box(2.5, 0.08, 0.38, { at: [0, 1.73, 0.18], color: H.cream, tile: 'grime' });
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < 4; j++) {
          const x = -1.02 + i * 0.34;
          const y = 0.6 + j * 0.3;
          const open = i * 5 + j * 3 === 19;
          if (open) {
            s.box(0.28, 0.24, 0.02, { at: [x - 0.12, y, 0.42], rot: [0, -1.3, 0], color: 0x9ab4c6, tile: 'enamel' });
            decal(s, x, y, 0.305, 0.28, 0.24, 'plain', 0x1c1c24);
            continue;
          }
          decal(s, x, y, 0.31, 0.29, 0.25, 'enamel', (i + j * 3) % 7 === 0 ? H.mustard : (i * 3 + j) % 5 === 0 ? 0xb0c4d0 : 0x86a2b6);
          decal(s, x, y + 0.05, 0.315, 0.18, 0.035, 'plain', 0x20202a);
        }
      // the post that didn't fit
      s.box(0.2, 0.03, 0.18, { at: [-0.34, 0.95, 0.36], rot: [0.3, 0.2, 0], color: H.paper, tile: 'notice', uv: 0 });
      s.box(0.22, 0.03, 0.18, { at: [0.68, 1.26, 0.35], rot: [0.5, -0.2, 0], color: 0xd8c08a, tile: 'notice', uv: 0 });
      return s;
    },
  },
  meters: {
    w: 1.4,
    make: () => {
      const s = new Shape().box(1.3, 1, 0.22, { at: [0, 1.35, 0.11], color: 0x5e6a72, top: 0x8a969c, tile: 'grime' });
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) decal(s, -0.45 + i * 0.3, 1.18 + j * 0.36, 0.23, 0.25, 0.25, 'dial', 0xeee6cc, i + j === 3 ? 0.4 : 0);
      s.box(0.66, 1, 0.03, { at: [-0.94, 1.35, 0.34], rot: [0, 0.9, 0], color: 0x74828a, tile: 'grime' });
      for (const x of [-0.4, 0, 0.35]) s.bar([x, 0, 0.08], [x, 0.86, 0.08], 0.035, { color: 0x7a6a64, tile: 'pipe' });
      return s;
    },
  },
  chutehatch: {
    w: 1.1,
    make: () => {
      const s = new Shape().box(0.95, 1.05, 0.12, { at: [0, 0.95, 0.06], color: 0x6a6468, top: 0x8a8488, tile: 'steel' });
      s.box(0.7, 0.62, 0.1, { at: [0, 1.02, 0.17], rot: [0.12, 0, 0], color: 0xa8a29a, tile: 'enamel' });
      s.bar([-0.2, 1.24, 0.27], [0.2, 1.24, 0.27], 0.035, { color: H.dark });
      decal(s, 0, 0.55, 0.125, 0.86, 0.16, 'hazard', 0xffffff);
      decal(s, 0, 1.68, 0.02, 0.6, 0.3, 'sign', 0xffffff);
      return s;
    },
  },
  radiator: {
    w: 1.3,
    make: () => new Shape().box(1.15, 0.62, 0.14, { at: [0, 0.5, 0.13], color: 0xd4cbb4, tile: 'radiator', uv: 1 }).bar([0.64, 0, 0.12], [0.64, 2.6, 0.12], 0.035, { color: 0xc4bba4, tile: 'pipe' }).box(0.1, 0.1, 0.1, { at: [0.62, 0.26, 0.14], color: H.brick }),
  },
  board: {
    w: 1.6,
    make: () => {
      const s = new Shape().box(1.5, 1, 0.06, { at: [0, 1.5, 0.03], color: H.wood, tile: 'plank' });
      decal(s, 0, 1.5, 0.065, 1.36, 0.86, 'canvas', 0xb08c60);
      const p: [number, number, number, number, number, number][] = [[-0.45, 1.62, 0.3, 0.42, H.paper, 0], [-0.1, 1.46, 0.28, 0.38, 0xc8d4dc, 1], [0.22, 1.68, 0.3, 0.3, 0xe0c070, 0], [0.5, 1.45, 0.26, 0.36, H.paper, 0], [-0.42, 1.2, 0.34, 0.2, 0xd8a8a0, 1]];
      for (const [x, y, w, h, c, t] of p) decal(s, x, y, 0.075, w, h, t ? 'paper' : 'notice', c);
      return s;
    },
  },
  intercom: {
    w: 0.6, lamp: { at: [0, 1.5, 0.4], r: 3, color: 0x64c890, halo: 0.4, cone: 0 },
    make: () => {
      const s = new Shape().box(0.5, 0.75, 0.14, { at: [0, 1.4, 0.07], color: 0x5c5a62, top: 0x7c7a82, tile: 'steel' });
      decal(s, 0, 1.55, 0.145, 0.38, 0.28, 'screen', 0xffffff, 1);
      return decal(s, 0, 1.2, 0.145, 0.34, 0.22, 'speaker', 0xb0a898);
    },
  },
  mat: {
    make: () => {
      const s = mat(new Shape(), 0, 0.025, 0.5, 0.9, 0.55, 'carpet', 0xc8a8a8);
      for (const x of [0.62, 0.8]) s.box(0.12, 0.1, 0.28, { at: [x, 0.05, 0.36], color: 0x3a3440, tile: 'leather', taper: [0.8, 0.6] });
      return s;
    },
  },
  bike: {
    solid: [[-0.4, 0, 0.25], [0.4, 0, 0.25]], h: 1, w: 1.8,
    make: () => {
      const s = new Shape();
      for (const x of [-0.52, 0.52]) s.torus(0.33, 0.03, { at: [x, 0.34, 0.12], color: 0x2c2830, tile: 'rubber', seg: 10, sides: 3 });
      const c = { color: 0x6a8ab0, tile: 'enamel' as const, sides: 3 };
      s.bar([-0.52, 0.34, 0.12], [-0.1, 0.36, 0.12], 0.025, c).bar([-0.1, 0.36, 0.12], [-0.25, 0.85, 0.12], 0.028, c).bar([-0.2, 0.7, 0.12], [0.38, 0.78, 0.12], 0.028, c).bar([-0.1, 0.36, 0.12], [0.38, 0.72, 0.12], 0.028, c).bar([0.52, 0.34, 0.12], [0.36, 0.98, 0.12], 0.028, c);
      s.box(0.26, 0.06, 0.13, { at: [-0.26, 0.89, 0.12], color: 0x3a3038, tile: 'leather' }).bar([0.32, 0.98, -0.06], [0.32, 0.98, 0.36], 0.025, { color: H.steel });
      return s.box(0.26, 0.2, 0.3, { at: [0.52, 0.92, 0.12], color: 0xb09468, tile: 'webbing' });
    },
  },
  pram: {
    solid: [[0, 0, 0.42]], h: 1,
    make: () => {
      const s = new Shape().box(0.86, 0.34, 0.48, { at: [0, 0.62, 0], color: 0x4e5a80, top: 0x7484ac, tile: 'canvas', taper: [1.15, 1.1] });
      s.cyl(0.3, 0.3, 0.52, { at: [-0.24, 0.8, 0], rot: [Math.PI / 2, 0.4, 0], color: 0x44507a, tile: 'canvas', sides: 9, arc: Math.PI });
      s.box(0.4, 0.06, 0.4, { at: [0.2, 0.8, 0], color: 0xd8cdb8, tile: 'quilt' });
      for (const x of [-0.32, 0.32]) for (const z of [-0.24, 0.24]) s.cyl(0.17, 0.17, 0.04, { at: [x, 0.17, z], rot: [Math.PI / 2, 0, 0], color: 0x34303a, tile: 'rubber', sides: 8 });
      return s.bar([0.46, 0.7, -0.2], [0.72, 1.05, -0.2], 0.025, { color: H.steel }).bar([0.46, 0.7, 0.2], [0.72, 1.05, 0.2], 0.025, { color: H.steel }).bar([0.72, 1.05, -0.22], [0.72, 1.05, 0.22], 0.03, { color: H.dark });
    },
  },
  kiosk: {
    cells: [3, 2], h: 2.4, w: 3, lamp: { at: [0, 1.7, 1.5], r: 8, color: 0xffb868, halo: 1.2, cone: 0 },
    make: () => {
      const s = new Shape();
      s.box(2.8, 0.95, 1.7, { at: [0, 0.475, 0], color: 0x5e7a92, top: 0x86a2b8, tile: 'enamel' });
      for (const x of [-1.25, 1.25]) s.box(0.3, 1.25, 1.7, { at: [x, 1.57, 0], color: 0x7492a8, tile: 'enamel' });
      s.box(2.4, 1.25, 0.1, { at: [0, 1.57, -0.8], color: 0xd8b070, tile: 'plank', glow: 0.55 });
      // the lit shop: shelves of jars, and nobody in
      for (let i = 0; i < 9; i++) {
        const row = i % 2;
        s.box(0.16, 0.24, 0.14, { at: [-0.88 + i * 0.22, 1.28 + row * 0.42, -0.6], color: [0xe8c060, 0xb8606a, 0x90b070, 0xd8d0b8, 0x7090b8][i % 5], glow: 0.75, tile: 'glass' });
      }
      s.box(2.2, 0.04, 0.24, { at: [0, 1.52, -0.62], color: H.wood, glow: 0.4 });
      s.box(2.5, 0.07, 0.42, { at: [0, 0.98, 0.9], color: H.cream, tile: 'enamel' });
      s.box(3, 0.16, 2, { at: [0, 2.27, 0], color: 0x4a5668, tile: 'corrugated' });
      for (let i = 0; i < 8; i++) s.box(0.35, 0.05, 0.75, { at: [-1.225 + i * 0.35, 2.02, 1.18], rot: [0.42, 0, 0], color: i % 2 ? 0x8a4a58 : H.cream, tile: 'canvas' });
      // a bun, a bell and a sign that has always said the same thing
      s.box(1.5, 0.44, 0.12, { at: [0, 2.58, 0.7], color: 0x3a3440 });
      for (const [x, c] of [[-0.45, 0xffd890], [0, 0xffd890], [0.45, 0xff9080]] as const) s.cyl(0.13, 0.13, 0.04, { at: [x, 2.58, 0.78], rot: [Math.PI / 2, 0, 0], color: c, glow: 1, sides: 8, tile: 'plain' });
      s.ball(0.07, { at: [0.8, 1.06, 0.95], color: H.mustard, tile: 'chrome', seg: 5 }).ball(0.12, { at: [-0.7, 1.05, 0.92], color: 0xc89858, seg: 5 });
      decal(s, 0, 0.5, 0.86, 0.9, 0.6, 'poster', 0xffffff);
      decal(s, -0.95, 0.5, 0.86, 0.5, 0.66, 'notice', H.paper);
      return s;
    },
  },
  stool: { solid: [[0, 0, 0.24]], h: 0.5, make: () => legs(new Shape().cyl(0.24, 0.24, 0.07, { at: [0, 0.48, 0], color: H.brick, tile: 'leather', sides: 8 }), 0.4, 0.4, 0.46, 0.05, { color: H.steel }) },
  table: {
    solid: [[0, 0, 0.5]], h: 0.8,
    make: () => {
      const s = legs(new Shape().cyl(0.5, 0.5, 0.05, { at: [0, 0.75, 0], color: 0xc8b48c, tile: 'plank', sides: 9 }), 0.6, 0.6, 0.74, 0.07, { color: H.dark });
      mat(s, 0, 0.785, 0, 0.5, 0.5, 'lace', 0xe8e4d8);
      s.cyl(0.07, 0.05, 0.12, { at: [0.22, 0.84, 0.1], color: H.chalk, sides: 6 }).cyl(0.07, 0.05, 0.12, { at: [-0.2, 0.84, -0.12], color: H.cream, sides: 6 });
      return s.box(0.24, 0.04, 0.24, { at: [0.05, 0.8, 0.02], rot: [0, 0.5, 0], color: 0x5a4a44, tile: 'tilefloor', uv: 2 });
    },
  },
  rocket: {
    cells: [2, 2], h: 1, peek: true, lamp: { at: [0, 2.4, 0.4], r: 6, color: 0xffb060, halo: 0.5, cone: 0 },
    make: () => {
      const s = new Shape();
      s.cyl(0.95, 1, 0.12, { at: [0, 0.06, 0], color: 0x8a8288, tile: 'concrete', sides: 10 });
      const bar = { color: 0x7e9ab2, tile: 'enamel' as const, sides: 4 };
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.26;
        const at = (r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];
        s.tube([at(0.78, 0.1), at(0.92, 1), at(0.74, 1.95), at(0.3, 2.7)], 0.045, { ...bar, steps: 5 });
      }
      for (const [r, y] of [[0.86, 0.62], [0.9, 1.2], [0.76, 1.85]]) s.torus(r, 0.04, { at: [0, y, 0], rot: [Math.PI / 2, 0, 0], color: H.cream, tile: 'enamel', seg: 12, sides: 4 });
      s.cyl(0.72, 0.72, 0.07, { at: [0, 1.22, 0], color: H.wood, tile: 'plank', sides: 9 });
      s.cone(0.44, 0.75, { at: [0, 2.55, 0], base: true, color: H.mustard, tile: 'enamel', sides: 8 }).ball(0.09, { at: [0, 3.34, 0], color: 0xffd8a0, glow: 1, seg: 5 });
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.6;
        s.slab([[0.8, 0], [1.25, 0], [1.1, 0.5], [0.85, 0.95]], 0.07, { rot: [0, a, 0], color: H.brick, tile: 'enamel' });
      }
      for (let y = 0.3; y < 1.2; y += 0.24) s.bar([-0.22, y, 0.96], [0.22, y, 0.96], 0.03, { color: H.mustard });
      return s;
    },
  },
  carpetframe: {
    cells: [3, 1], h: 1, peek: true,
    make: () => {
      const s = new Shape();
      for (const x of [-1.25, 1.25]) s.box(0.12, 1.9, 0.12, { at: [x, 0.95, 0], color: H.navy, tile: 'grime' }).box(0.1, 0.1, 0.8, { at: [x, 0.05, 0], color: H.navy });
      s.bar([-1.35, 1.9, 0], [1.35, 1.9, 0], 0.05, { color: H.navy, tile: 'pipe' });
      s.bar([-1.25, 1.1, 0], [1.25, 1.1, 0], 0.035, { color: H.navy, tile: 'pipe' });
      for (const [x, w, c, z] of [[-0.35, 1.4, 0xffffff, 0.07], [0.88, 0.6, 0x9aa8c8, 0.07]] as const) {
        const a = c3(c);
        const lo = c3(c, 0.75);
        for (const side of [1, -1]) quad(s, [x - (w / 2) * side, 0.45, z * side], [x + (w / 2) * side, 0.45, z * side], [x + (w / 2) * side, 1.96, z * side * 0.6], [x - (w / 2) * side, 1.96, z * side * 0.6], [0, 0, w / 1.4, 1], 'carpet', [lo, lo, a, a], 0, 0.14);
      }
      // the beater, left where it was dropped
      return s.bar([1.5, 0.03, 0.4], [1.9, 0.03, 0.62], 0.025, { color: H.wood }).torus(0.14, 0.025, { at: [2, 0.03, 0.68], rot: [Math.PI / 2, 0, 0], color: H.wood, seg: 7, sides: 3 });
    },
  },
  sandbox: {
    make: () => {
      const s = mat(new Shape(), 0, 0.08, 0, 2.3, 2.3, 'gravel', 0xc8b088);
      for (const k of [-1, 1]) s.box(2.5, 0.2, 0.16, { at: [0, 0.1, k * 1.2], color: H.chalk, tile: 'plank' }).box(0.16, 0.2, 2.5, { at: [k * 1.2, 0.1, 0], color: H.cream, tile: 'plank' });
      s.cyl(0.14, 0.1, 0.18, { at: [0.5, 0.18, 0.3], rot: [0.9, 0, 0.4], color: H.brick, sides: 7 }).cone(0.24, 0.26, { at: [-0.4, 0.08, -0.2], base: true, color: 0xb89c74, tile: 'gravel', sides: 7 });
      return s;
    },
  },
  line4: { solid: [[-2, 0, 0.12], [2, 0, 0.12]], h: 2.1, peek: true, make: line(4, 0) },
  line5: { solid: [[-2.5, 0, 0.12], [2.5, 0, 0.12]], h: 2.1, peek: true, make: line(5, 2) },
  line6: { solid: [[-3, 0, 0.12], [3, 0, 0.12]], h: 2.1, peek: true, make: line(6, 5) },
  swing: {
    solid: [[-1.3, 0.5, 0.12], [-1.3, -0.5, 0.12], [1.3, 0.5, 0.12], [1.3, -0.5, 0.12]], h: 2, peek: true,
    make: () => {
      const s = new Shape();
      for (const x of [-1.3, 1.3]) for (const z of [-0.6, 0.6]) s.bar([x, 0, z], [x, 2.1, 0], 0.05, { color: H.brick, tile: 'enamel' });
      s.bar([-1.4, 2.1, 0], [1.4, 2.1, 0], 0.055, { color: H.cream, tile: 'enamel' });
      for (const [x, z] of [[-0.6, 0.12], [0.6, -0.05]]) {
        for (const e of [-0.2, 0.2]) s.bar([x + e, 2.08, 0], [x + e, 0.5, z], 0.018, { color: H.steel, tile: 'cable' });
        s.box(0.5, 0.05, 0.22, { at: [x, 0.48, z], color: H.wood, tile: 'plank' });
      }
      return s;
    },
  },
  mosaic: {
    w: 6.4,
    make: () => {
      // our own picture: a staircase climbing past three stacked windows, a key and a round lamp. No people, no slogans.
      const s = new Shape().box(6.2, 2.5, 0.08, { at: [0, 1.5, 0.04], color: 0x40506a, tile: 'tilefloor', uv: 1.6 });
      let k = 0;
      const t = (x: number, y: number, w: number, h: number, c: number, g = 0) => {
        const q = c3(c);
        const z = 0.085 + k++ * 0.0006;
        quad(s, [x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], [x * 1.6, y * 1.6, (x + w) * 1.6, (y + h) * 1.6], 'tilefloor', [q, q, q, q], g);
      };
      for (let i = 0; i < 7; i++) t(-2.75 + i * 0.42, 0.45 + i * 0.12, 0.42, 0.4 + i * 0.24, [0xc8a050, 0xd8b868, 0xb88a44][i % 3]);
      for (let i = 0; i < 7; i++) t(-2.75 + i * 0.42, 0.72 + i * 0.24, 0.42, 0.08, 0xf0e4c0);
      for (let i = 0; i < 3; i++) t(0.85, 0.75 + i * 0.75, 0.62, 0.58, i === 1 ? 0xf4cc78 : 0x8ab0c8), t(0.85, 0.75 + i * 0.75, 0.06, 0.58, 0x30384a);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        t(2.2 + Math.cos(a) * 0.62, 1.95 + Math.sin(a) * 0.62, 0.24, 0.24, i % 2 ? 0xe8c878 : 0xc87868);
      }
      t(2.2, 1.95, 0.62, 0.62, 0xf6e2a8);
      t(2.2, 0.98, 0.14, 0.86, 0xd8d0b8);
      t(2.38, 0.66, 0.26, 0.12, 0xd8d0b8);
      t(2.42, 0.9, 0.32, 0.12, 0xd8d0b8);
      s.box(6.4, 0.12, 0.16, { at: [0, 2.8, 0.08], color: 0xb8aeb0, tile: 'concrete' }).box(6.4, 0.12, 0.16, { at: [0, 0.2, 0.08], color: 0x9a9094, tile: 'concrete' });
      return s;
    },
  },
  liftdoor: {
    w: 2.3,
    make: () => {
      const s = new Shape();
      for (const x of [-0.95, 0.95]) s.box(0.22, 2.4, 0.2, { at: [x, 1.2, 0.1], color: 0x9a949c, tile: 'steel' });
      s.box(2.12, 0.34, 0.24, { at: [0, 2.52, 0.12], color: 0x8a848c, tile: 'steel' });
      for (const x of [-0.42, 0.42]) {
        s.box(0.82, 2.3, 0.08, { at: [x, 1.15, 0.06], color: 0x6a8aa4, top: 0x8cacc2, tile: 'enamel' });
        decal(s, x, 1.6, 0.105, 0.22, 0.5, 'plain', 0xffd898, 0.8);
        decal(s, x, 0.2, 0.105, 0.78, 0.3, 'plate', 0xa8a8b0);
      }
      return s;
    },
  },
  doorway: {
    w: 1.6, lamp: { at: [0, 2.3, 0.4], r: 5, color: 0xffb060, halo: 0.7, cone: 0.4 },
    make: () => {
      const s = new Shape();
      decal(s, 0, 1.05, 0.02, 1, 2.1, 'door', 0xa8747c);
      for (const x of [-0.58, 0.58]) s.box(0.16, 2.2, 0.12, { at: [x, 1.1, 0.06], color: H.cream });
      s.box(1.32, 0.16, 0.12, { at: [0, 2.2, 0.06], color: H.cream });
      return s.ball(0.09, { at: [0, 2.42, 0.2], color: 0xffe0a8, glow: 1, seg: 5 });
    },
  },
  kitchen: {
    w: 4.4, solid: [[-1.7, 0.35, 0.45], [-0.9, 0.35, 0.45], [0, 0.35, 0.45], [0.9, 0.35, 0.45], [1.7, 0.35, 0.45]], h: 1, lamp: { at: [0.4, 1.9, 0.9], r: 7.5, color: 0xffb468, halo: 1 },
    make: () => {
      const s = new Shape();
      s.box(1.5, 0.86, 0.66, { at: [-1.45, 0.43, 0.33], color: 0x7e98aa, top: 0xa0b8c6, tile: 'enamel' }).box(1.6, 0.06, 0.72, { at: [-1.45, 0.89, 0.36], color: H.cream, tile: 'enamel' });
      s.box(1.1, 0.88, 0.68, { at: [0.1, 0.44, 0.34], color: 0xe0d8c4, tile: 'enamel' });
      decal(s, 0.1, 0.38, 0.685, 0.7, 0.4, 'ember', 0xffb070, 0.9);
      for (const x of [-0.16, 0.36]) s.cyl(0.14, 0.14, 0.03, { at: [x, 0.9, 0.34], color: 0xff8a40, glow: 0.9, sides: 7, tile: 'ember' });
      s.box(1.5, 0.86, 0.66, { at: [1.5, 0.43, 0.33], color: 0x7e98aa, top: 0xa0b8c6, tile: 'enamel' }).box(1.6, 0.06, 0.72, { at: [1.5, 0.89, 0.36], color: H.cream, tile: 'enamel' });
      s.box(0.6, 0.06, 0.4, { at: [1.5, 0.9, 0.36], color: 0xa8b0b4, tile: 'chrome' }).tube([[1.5, 0.92, 0.1], [1.5, 1.24, 0.12], [1.5, 1.22, 0.32]], 0.03, { color: H.steel, sides: 4, steps: 4 });
      s.box(4.2, 0.07, 0.3, { at: [0, 1.6, 0.16], color: H.wood, tile: 'plank' });
      const jars = [0xc86a60, 0xe0b850, 0x8aa858, 0xd8d0b0, 0xa06890, 0x7898b8];
      for (let i = 0; i < 13; i++) if (i !== 5) s.cyl(0.075, 0.085, 0.2 + (i % 3) * 0.05, { at: [-1.95 + i * 0.32, 1.64, 0.17], base: true, color: jars[i % 6], sides: 6, tile: 'glass' });
      s.cyl(0.05, 0.22, 0.14, { at: [0.4, 2.05, 0.7], color: H.brick, tile: 'enamel', sides: 8 }).ball(0.09, { at: [0.4, 1.96, 0.7], color: 0xffe0a8, glow: 1, seg: 5 }).bar([0.4, 2.1, 0.7], [0.4, 2.75, 0.1], 0.018, { color: H.dark });
      s.cyl(0.13, 0.17, 0.2, { at: [-1.3, 1.02, 0.36], color: H.brick, tile: 'enamel', sides: 8 }).torus(0.12, 0.02, { at: [-1.3, 1.16, 0.36], color: H.dark, seg: 7, sides: 3 });
      return s;
    },
  },
  rug: { make: () => mat(new Shape(), 0, 0.03, 0, 3, 2, 'carpet', 0xffffff, 0, [0, 0, 1, 1]) },
  runner: {
    make: () => {
      const s = mat(new Shape(), 0, 0.02, 0, 1.7, 4.4, 'canvas', 0xb09470, 0, [0, 0, 2, 5]);
      mat(s, 0, 0.026, 0, 1.4, 4.2, 'knit', 0x8c4c58, 0, [0, 0, 2, 6]);
      for (const x of [-0.42, 0.42]) mat(s, x, 0.032, 0, 0.1, 4.2, 'knit', 0xd0a860, 0, [0, 0, 0.2, 6]);
      return s;
    },
  },
  armchair: {
    solid: [[0, 0, 0.48]], h: 0.9,
    make: () => {
      const s = new Shape().box(0.8, 0.36, 0.76, { at: [0, 0.26, 0], color: 0x9a7a4c, tile: 'knit' }).box(0.6, 0.14, 0.6, { at: [0, 0.48, 0.06], color: 0xb89460, tile: 'knit' });
      s.box(0.8, 0.62, 0.2, { at: [0, 0.72, -0.32], rot: [-0.14, 0, 0], color: 0xa88454, tile: 'knit' });
      for (const x of [-0.42, 0.42]) s.box(0.16, 0.4, 0.74, { at: [x, 0.5, 0], color: 0x8a6a40, tile: 'knit' });
      return mat(s, 0, 0.56, 0.06, 0.4, 0.4, 'quilt', 0xc87888);
    },
  },
  shelf: {
    w: 1.4, solid: [[-0.4, 0.2, 0.28], [0.4, 0.2, 0.28]], h: 1.6,
    make: () => {
      const s = new Shape().box(1.3, 1.6, 0.34, { at: [0, 0.8, 0.17], color: H.wood, tile: 'plank' });
      for (let j = 0; j < 3; j++) {
        decal(s, 0, 0.36 + j * 0.5, 0.345, 1.18, 0.42, 'plain', 0x2c2428);
        for (let i = 0; i < 6; i++) s.box(0.12, 0.22 + ((i * 5 + j) % 3) * 0.05, 0.1, { at: [-0.46 + i * 0.185, 0.3 + j * 0.5, 0.34], color: [0xc06a5a, 0xd8b050, 0x7a94b0, 0xd8ccb0, 0x80985a][(i * 3 + j) % 5] });
      }
      return s;
    },
  },
  desk: {
    cells: [5, 1], h: 1.2, lamp: { at: [1.4, 1.75, 0.4], r: 7, color: 0xffb060, halo: 0.9, cone: 0.4 },
    make: () => {
      const s = new Shape().box(4.8, 1, 0.8, { at: [0, 0.5, 0], color: 0x5a3c3c, top: 0x7c5450, tile: 'plank' }).box(5, 0.09, 1, { at: [0, 1.05, 0], color: 0xc8b088, tile: 'enamel' });
      for (let i = 0; i < 6; i++) decal(s, -2 + i * 0.8, 0.5, 0.405, 0.66, 0.76, 'door', 0x8a605a);
      s.box(0.4, 0.05, 0.3, { at: [-1.2, 1.12, 0.1], rot: [0, 0.3, 0], color: H.paper, tile: 'notice', uv: 0 }).ball(0.09, { at: [-0.4, 1.14, 0.2], color: H.mustard, tile: 'chrome', seg: 6, cut: 0.5 });
      s.bar([1.4, 1.1, 0], [1.4, 1.6, 0.1], 0.03, { color: H.mustard }).cyl(0.07, 0.2, 0.16, { at: [1.4, 1.68, 0.16], color: 0x4a7060, tile: 'enamel', sides: 8 });
      s.box(0.5, 0.42, 0.4, { at: [0.5, 1.3, -0.1], color: 0x5c5a62, tile: 'steel' });
      return decal(s, 0.5, 1.32, 0.105, 0.36, 0.28, 'screen', 0xffffff, 1);
    },
  },
  keyrack: {
    w: 3.2,
    make: () => {
      const s = new Shape().box(3, 1.5, 0.1, { at: [0, 1.6, 0.05], color: 0x6a4844, tile: 'plank' });
      for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) if ((i * 7 + j * 3) % 11 > 1) decal(s, -1.35 + i * 0.245, 1.05 + j * 0.28, 0.11, 0.09, 0.17, 'plain', (i + j) % 4 ? 0xd8b868 : 0xb8c0c8);
      return decal(s, 0, 2.55, 0.03, 2.2, 0.34, 'sign', 0xffffff);
    },
  },
  column: {
    cells: [1, 1], h: 2.6, peek: true,
    make: () => new Shape().cyl(0.44, 0.44, 2.7, { base: true, color: 0x7088a0, top: 0xa8bccc, tile: 'tilefloor', uv: 1.5, sides: 9 }).cyl(0.52, 0.52, 0.18, { base: true, color: 0x5a5460, tile: 'concrete', sides: 9 }).cyl(0.56, 0.48, 0.16, { at: [0, 2.62, 0], color: H.cream, tile: 'concrete', sides: 9 }),
  },
  pillar: {
    cells: [1, 1], h: 2.4, peek: true,
    make: () => {
      const s = new Shape().box(0.8, 2.5, 0.8, { at: [0, 1.25, 0], color: 0xd8d8d8, top: 0xf4f0e8, tile: 'halfwall', uv: 0.4 });
      return decal(s, 0, 1.95, 0.41, 0.6, 0.6, 'number', 0xe8dcc0);
    },
  },
  stand: {
    cells: [2, 1], h: 1.4, peek: true,
    make: () => {
      const s = new Shape();
      for (const x of [-0.75, 0.75]) s.box(0.1, 1.9, 0.1, { at: [x, 0.95, 0], color: H.navy }).box(0.12, 0.08, 0.7, { at: [x, 0.04, 0], color: H.navy });
      s.box(1.7, 1.15, 0.08, { at: [0, 1.25, 0], color: 0x5a4a50, tile: 'plank' });
      decal(s, -0.4, 1.3, 0.045, 0.6, 0.85, 'poster', 0xffffff);
      decal(s, 0.35, 1.4, 0.045, 0.5, 0.65, 'notice', H.paper);
      return s.box(1.9, 0.07, 0.4, { at: [0, 1.93, 0], rot: [0.12, 0, 0], color: H.brick, tile: 'corrugated' });
    },
  },
  binstore: {
    cells: [2, 1], h: 1.2,
    make: () => {
      const s = new Shape();
      for (const [x, c] of [[-0.48, 0x5c6c74], [0.48, 0x6a7a62]] as const) {
        s.box(0.82, 0.95, 0.74, { at: [x, 0.55, 0], color: c, tile: 'corrugated', taper: 1.12 }).box(0.96, 0.1, 0.86, { at: [x, 1.08, 0], rot: [x > 0 ? 0.1 : 0, 0, 0], color: H.dark, tile: 'rubber' });
        for (const e of [-0.3, 0.3]) s.cyl(0.08, 0.08, 0.08, { at: [x + e, 0.08, 0.3], rot: [0, 0, Math.PI / 2], color: 0x26222a, sides: 6 });
      }
      return s.lump(0.26, { at: [0.5, 1.24, 0.1], color: 0x3c3640, tile: 'rubber', bend: 0.06 });
    },
  },
};

/** Little things for windowsills, roofs and gaps: nobody bumps into them. */
export const SMALL: Record<string, PartDef> = {
  dish: { make: () => new Shape().cyl(0.46, 0.1, 0.14, { at: [0, 0.6, 0.12], rot: [1.1, 0, 0], color: 0xc4bebc, tile: 'enamel', sides: 9 }).bar([0, 0, 0], [0, 0.6, 0], 0.04, { color: H.steel }).bar([0, 0.6, 0.1], [0, 0.85, 0.5], 0.02, { color: H.steel }) },
  aerial: {
    make: () => {
      const s = new Shape().bar([0, 0, 0], [0, 2.3, 0], 0.035, { color: H.steel });
      for (let i = 0; i < 4; i++) s.bar([-0.5 + i * 0.08, 1.6 + i * 0.2, 0], [0.5 - i * 0.08, 1.6 + i * 0.2, 0], 0.024, { color: 0xb0b0b8 });
      return s;
    },
  },
  vent: { make: () => new Shape().box(0.8, 0.5, 0.6, { at: [0, 0.25, 0], color: 0x7a7480, top: 0x9a949c, tile: 'vent', uv: 1 }).box(0.9, 0.07, 0.7, { at: [0, 0.53, 0], color: 0x6a646c }) },
  pots: { make: () => bush(bush(new Shape().cyl(0.17, 0.12, 0.26, { base: true, at: [-0.2, 0, 0], color: H.brick, sides: 7 }).cyl(0.14, 0.1, 0.2, { base: true, at: [0.2, 0, 0.08], color: H.chalk, sides: 7 }), -0.2, 0.24, 0, 0.24), 0.2, 0.2, 0.08, 0.18, 0x90a850) },
  skylight: { lamp: undefined, make: () => { const s = new Shape().box(1.5, 0.3, 1.1, { at: [0, 0.15, 0], color: 0x5a5460, tile: 'grime' }); return mat(s, 0, 0.31, 0, 1.36, 0.96, 'windowlit', 0xffffff, 0.95); } },
};

