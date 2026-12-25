/**
 * What the gadgets put into the world. Everything is seen from above at about 18 pixels a metre, so each one is two big
 * shapes and one bright thing on top. The belt charm is the same object in miniature, unless that would be mush.
 */
import * as THREE from 'three';
import type { KitModel } from '../core/types';
import { Shape, type Look, type V3 } from '../look/mesh';
import { rigModel, type PartDef, type RigModel } from '../look/rig';
import type { Stage } from '../look/stage';
import { lazy, stamp } from './yard';

const BRASS = 0xdca54c;
const CREAM = 0xf0e6c8;
const BLUE = 0x9cb8dc;
const IRON = 0x3a3436;
const DARK = 0x241c22;
const APRICOT = 0xffc27a;
const PLUM = 0x7a4a6a;

/** A dark spot under it, so it stands on the floor. */
const foot = (r: number) => new Shape().cyl(r, r, 0.016, { at: [0, 0.012, 0], color: DARK, tile: 'plain', sides: 10 });

// ───────────────────────────── the things ─────────────────────────────

export const FUSEBOX = lazy(() => {
  const box = foot(0.55);
  box.box(0.86, 1.02, 0.42, { at: [0, 0.72, 0], color: 0x9fb0b4, top: 0xb8c6c6, tile: 'steel' });
  box.box(0.94, 0.07, 0.52, { at: [0, 1.26, 0], color: 0xffffff, tile: 'hazard', uv: 1.4 });
  box.box(0.7, 0.86, 0.04, { at: [0, 0.72, 0.2], color: DARK, tile: 'plain' });
  for (const y of [0.5, 0.9]) for (const x of [-0.2, 0, 0.2]) box.cyl(0.065, 0.065, 0.24, { at: [x, y, 0.27], color: CREAM, tile: 'enamel', sides: 6 });
  box.box(0.6, 0.05, 0.06, { at: [0, 0.7, 0.25], color: BRASS, tile: 'steel' });
  for (const x of [-0.3, 0.3]) box.box(0.1, 0.22, 0.36, { at: [x, 0.11, 0], color: IRON });
  box.tube([[0.28, 1.28, -0.05], [0.44, 1.55, -0.1], [0.62, 1.3, -0.12], [0.6, 0.2, -0.16]], 0.05, { color: IRON, tile: 'cable', steps: 6, sides: 4 });
  const door = new Shape().box(0.8, 0.96, 0.05, { at: [0.4, 0, 0], color: 0xb4c2c0, tile: 'steel' });
  door.slab([[0.36, 0.3], [0.58, 0.3], [0.46, 0.04], [0.6, 0.04], [0.32, -0.34], [0.4, -0.04], [0.26, -0.04]], 0.03, { at: [0, 0, 0.04], color: 0xf0c030, tile: 'plain' });
  const spark = new Shape().lump(0.16, { color: 0xbfeeff, glow: 1, tile: 'plain' });
  return rigModel({ box: { shape: box }, door: { parent: 'box', at: [-0.42, 0.72, 0.24], shape: door }, spark: { parent: 'box', at: [0, 0.72, 0.36], shape: spark } });
});

export const SAMOVAR = lazy(() => {
  const legs = foot(0.5);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    legs.bar([Math.sin(a) * 0.2, 0.52, Math.cos(a) * 0.2], [Math.sin(a) * 0.5, 0.02, Math.cos(a) * 0.5], 0.055, { color: IRON });
  }
  const urn = new Shape();
  urn.lathe([[0.2, 0], [0.3, 0.06], [0.24, 0.14], [0.46, 0.38], [0.5, 0.62], [0.38, 0.86], [0.42, 0.92], [0.2, 0.98], [0.16, 1.1], [0, 1.1]], { color: 0xb8803a, top: 0xf0c060, tile: 'chrome', sides: 9 });
  urn.torus(0.5, 0.035, { at: [0, 0.62, 0], rot: [Math.PI / 2, 0, 0], color: 0xf6d880, seg: 9 });
  for (const s of [-1, 1]) urn.torus(0.15, 0.035, { at: [s * 0.56, 0.62, 0], color: IRON, seg: 7 });
  // the tap it squirts from
  urn.tube([[0, 0.3, 0.38], [0, 0.32, 0.62], [0, 0.22, 0.74]], 0.055, { color: 0xf0c060, tile: 'chrome', steps: 4 });
  urn.box(0.24, 0.05, 0.06, { at: [0, 0.44, 0.6], color: IRON });
  const pot = new Shape();
  pot.ball(0.24, { at: [0, 0.14, 0], scale: [1, 0.8, 1], color: CREAM, tile: 'enamel', seg: 8 });
  pot.cyl(0.245, 0.245, 0.07, { at: [0, 0.13, 0], color: 0x5a7ab8, tile: 'enamel', sides: 8 });
  pot.ball(0.06, { at: [0, 0.36, 0], color: 0xd05a7a, seg: 5 });
  pot.tube([[0, 0.1, 0.2], [0, 0.16, 0.36], [0, 0.3, 0.42]], (t) => 0.06 - t * 0.03, { color: CREAM, tile: 'enamel', steps: 3, sides: 4 });
  pot.torus(0.11, 0.028, { at: [0, 0.16, -0.26], rot: [0, Math.PI / 2, 0], color: CREAM, seg: 6 });
  return rigModel({ legs: { shape: legs }, urn: { parent: 'legs', at: [0, 0.46, 0], shape: urn }, pot: { parent: 'urn', at: [0, 1.1, 0], shape: pot } });
});

export const DUMMY = lazy(() => {
  const base = foot(0.5).ball(0.42, { at: [0, 0.3, 0], scale: [1, 0.75, 1], color: 0x6a5648, tile: 'rubber', seg: 8 });
  const body = new Shape();
  body.cyl(0.05, 0.05, 0.4, { at: [0, 0.15, 0], color: 0xb08a5a, tile: 'plank' });
  body.box(0.8, 0.86, 0.46, { at: [0, 0.66, 0], color: 0x86a4d0, top: 0xa8c2e4, tile: 'canvas', taper: [0.72, 0.8] });
  body.box(0.1, 0.8, 0.02, { at: [0, 0.64, 0.225], rot: [-0.05, 0, 0], color: CREAM, tile: 'plain' });
  for (const y of [0.42, 0.64, 0.86]) body.box(0.06, 0.06, 0.03, { at: [0.09, y, 0.23], color: DARK, tile: 'plain' });
  // broom handle through the sleeves, newspaper for hands
  for (const s of [-1, 1]) {
    body.cyl(0.11, 0.15, 0.52, { at: [s * 0.52, 0.94, 0], rot: [0, 0, s * (Math.PI / 2 - 0.12)], color: 0x86a4d0, tile: 'canvas', sides: 6 });
    body.lump(0.15, { at: [s * 0.84, 0.98, 0], color: CREAM, tile: 'paper' });
  }
  body.box(0.24, 0.16, 0.03, { at: [-0.18, 0.86, 0.23], color: 0xffffff, tile: 'notice', uv: 3 });
  const head = new Shape();
  head.box(0.46, 0.48, 0.3, { at: [0, 0.22, 0], color: CREAM, tile: 'canvas', bend: 0.05 });
  for (const s of [-1, 1]) head.cyl(0.055, 0.055, 0.03, { at: [s * 0.11, 0.28, 0.17], rot: [Math.PI / 2, 0, 0], color: DARK, tile: 'plain', sides: 6 });
  head.box(0.2, 0.035, 0.03, { at: [0.02, 0.12, 0.17], rot: [0, 0, 0.12], color: 0xb04a6a, tile: 'plain' });
  const hat = new Shape();
  hat.cyl(0.34, 0.36, 0.05, { at: [0, 0, 0], color: 0x9a5a7c, tile: 'canvas', sides: 9 });
  hat.cyl(0.22, 0.27, 0.24, { at: [0, 0.14, 0], color: 0xb46c90, tile: 'canvas', sides: 8 });
  hat.cyl(0.275, 0.285, 0.07, { at: [0, 0.06, 0], color: DARK, tile: 'plain', sides: 8 });
  return rigModel({ base: { shape: base }, body: { parent: 'base', at: [0, 0.46, 0], shape: body }, head: { parent: 'body', at: [0, 1.1, 0], rot: [-0.3, 0, 0], shape: head }, hat: { parent: 'head', at: [0, 0.45, -0.1], rot: [-0.3, 0, 0.14], shape: hat } });
});

const bird = (c: number) => {
  const s = new Shape();
  s.ball(0.13, { scale: [0.85, 0.8, 1.6], color: c, top: 0xd0d4e4, tile: 'feather', seg: 6 });
  s.ball(0.08, { at: [0, 0.09, 0.2], color: 0x7a6a98, tile: 'feather', seg: 5 });
  s.cone(0.03, 0.08, { at: [0, 0.08, 0.3], rot: [Math.PI / 2, 0, 0], color: APRICOT, sides: 4 });
  s.quad([-0.08, 0, -0.16], [-0.12, 0, -0.38], [0.12, 0, -0.38], [0.08, 0, -0.16], { color: 0x5a5a70, tile: 'feather' });
  s.quad([0.08, 0, -0.16], [0.12, 0, -0.38], [-0.12, 0, -0.38], [-0.08, 0, -0.16], { color: 0x5a5a70, tile: 'feather' });
  for (const k of [-1, 1]) {
    const a: V3 = [k * 0.06, 0.05, 0.14];
    const b: V3 = [k * 0.52, 0.3, 0.02];
    const d: V3 = [k * 0.46, 0.27, -0.2];
    const e: V3 = [k * 0.06, 0.05, -0.12];
    s.quad(a, b, d, e, { color: 0xe4e6f0, tile: 'feather' });
    s.quad(e, d, b, a, { color: 0xb8bcd0, tile: 'feather' });
  }
  return s;
};
export const FLOCK_N = 15;
/** Where each bird flies, so that together they are still a coat: collar, sleeves held out, a skirt. */
export const FLOCK_AT: V3[] = [
  [-0.22, 1.75, 0], [0.22, 1.75, 0],
  [-0.62, 1.55, 0], [-1.05, 1.42, 0], [0.62, 1.55, 0], [1.05, 1.42, 0],
  [0, 1.45, 0], [-0.3, 1.15, 0], [0.3, 1.15, 0],
  [-0.36, 0.8, 0], [0.04, 0.85, 0], [0.4, 0.8, 0],
  [-0.46, 0.45, 0], [0, 0.45, 0], [0.48, 0.45, 0],
];
export const FLOCK = lazy(() => {
  const birds = [bird(0x8c90ac), bird(0x9a88a8), bird(0xc4c4cc)];
  return rigModel(Object.fromEntries(FLOCK_AT.map((at, i) => [`b${i}`, { at, shape: birds[(i * 2) % 3] }])) as Record<string, PartDef>);
});

export const puddle = (r: number, color = 0x9fb8cc) => {
  const s = new Shape();
  const n = 19;
  for (let i = 0; i < n; i++) {
    const at = (j: number): V3 => {
      const a = (j / n) * Math.PI * 2;
      const k = r * (0.82 + 0.1 * Math.sin((a * 3) + 1) + 0.08 * Math.sin(a * 5 + 2.6));
      return [Math.sin(a) * k, 0.022, Math.cos(a) * k];
    };
    s.quad([0, 0.022, 0], at(i), at((i + 1) % n), [0, 0.022, 0], { color, tile: 'puddle', uv: 0.5 });
  }
  return s;
};
export const PUDDLE = lazy(() => rigModel({ pool: { shape: puddle(1.5) } }));

export const WETFLOOR = lazy(() => {
  const board = new Shape();
  board.box(0.74, 1.24, 0.05, { at: [0, -0.62, 0], color: 0xffcf30, tile: 'enamel', taper: [0.8, 1] });
  board.box(0.72, 0.1, 0.06, { at: [0, -1.12, 0], color: DARK, tile: 'plain' });
  // somebody going over backwards
  board.cyl(0.075, 0.075, 0.02, { at: [-0.16, -0.3, 0.035], rot: [Math.PI / 2, 0, 0], color: DARK, tile: 'plain', sides: 7 });
  board.box(0.32, 0.11, 0.02, { at: [0.02, -0.46, 0.035], rot: [0, 0, -0.9], color: DARK, tile: 'plain' });
  board.box(0.3, 0.08, 0.02, { at: [0.18, -0.5, 0.035], rot: [0, 0, 0.7], color: DARK, tile: 'plain' });
  board.box(0.28, 0.08, 0.02, { at: [0.2, -0.68, 0.035], rot: [0, 0, 0.1], color: DARK, tile: 'plain' });
  board.box(0.34, 0.05, 0.02, { at: [0, -0.92, 0.035], color: DARK, tile: 'plain' });
  const top = foot(0.42).box(0.3, 0.07, 0.16, { at: [0, 1.24, 0], color: DARK, tile: 'rubber' });
  return rigModel({ pool: { shape: puddle(2.9) }, sign: { shape: top }, front: { parent: 'sign', at: [0, 1.24, 0], rot: [-0.24, 0, 0], shape: board }, back: { parent: 'sign', at: [0, 1.24, 0], rot: [0.24, Math.PI, 0], shape: board } });
});

export const CABIN = lazy(() => {
  const s = new Shape();
  const wood = 0xc08a54;
  s.box(1.9, 0.12, 1.6, { at: [0, 0.06, 0], color: 0x8a6240, tile: 'plank' });
  s.box(1.96, 0.13, 0.12, { at: [0, 0.07, 0.8], color: 0xffffff, tile: 'hazard' });
  s.box(1.9, 2.3, 0.1, { at: [0, 1.2, -0.76], color: wood, tile: 'plank' });
  for (const k of [-1, 1]) {
    s.box(0.1, 2.3, 1.56, { at: [k * 0.92, 1.2, 0], color: wood, tile: 'plank' });
    s.bar([k * 0.8, 0.95, -0.55], [k * 0.8, 0.95, 0.6], 0.045, { color: BRASS, tile: 'steel' });
  }
  s.box(1.7, 2.1, 0.03, { at: [0, 1.2, -0.7], color: CREAM, tile: 'wallpaper' });
  s.box(0.5, 0.7, 0.03, { at: [0, 1.4, -0.67], color: 0xd8e4f0, tile: 'chrome' });
  s.box(2.06, 0.16, 1.76, { at: [0, 2.42, 0], color: 0xd8a064, tile: 'plank' });
  s.box(2.08, 0.1, 0.24, { at: [0, 2.5, 0.72], color: 0xffffff, tile: 'hazard' });
  s.box(2.08, 0.1, 0.24, { at: [0, 2.5, -0.72], color: 0xffffff, tile: 'hazard' });
  s.box(0.5, 0.2, 0.05, { at: [0, 2.16, 0.86], color: CREAM, tile: 'number' });
  s.cyl(0.14, 0.2, 0.1, { at: [0, 2.28, 0.1], color: APRICOT, glow: 1, tile: 'plain' });
  s.box(1.2, 0.18, 0.18, { at: [0, 2.62, 0], color: IRON, tile: 'steel' });
  s.torus(0.26, 0.07, { at: [0, 2.86, 0], color: 0x8a938c, tile: 'steel', seg: 8 });
  const rope = new Shape();
  for (const k of [-1, 1]) rope.box(0.06, 16, 0.06, { at: [k * 0.27, 10.8, 0], color: 0x8a8078, tile: 'cable' });
  return rigModel({ cabin: { shape: s }, rope: { parent: 'cabin', shape: rope } });
});

export const GRAMOPHONE = lazy(() => {
  const box = foot(0.6);
  box.box(0.98, 0.42, 0.98, { at: [0, 0.44, 0], color: 0x9a5c3c, top: 0xc07a50, tile: 'plank' });
  box.box(1.08, 0.08, 1.08, { at: [0, 0.68, 0], color: 0xd89060, tile: 'plank' });
  for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) box.box(0.12, 0.24, 0.12, { at: [x, 0.12, z], color: IRON });
  box.box(0.5, 0.14, 0.03, { at: [0, 0.44, 0.5], color: BRASS, tile: 'speaker' });
  const disc = new Shape().cyl(0.4, 0.4, 0.05, { color: 0x1c181e, tile: 'plain', sides: 12 }).cyl(0.14, 0.14, 0.07, { color: 0xf0c8d0, tile: 'plain', sides: 7 }).box(0.3, 0.06, 0.05, { at: [0.2, 0.01, 0], color: 0x6a6070, tile: 'plain' });
  const horn = new Shape();
  horn.tube([[0, 0, 0], [0, 0.34, -0.06], [0, 0.56, 0.16]], 0.06, { color: BRASS, tile: 'chrome', steps: 4 });
  const bell: [number, number][] = [[0.06, 0], [0.12, 0.24], [0.26, 0.46], [0.5, 0.6], [0.76, 0.64]];
  const tip: Look = { at: [0, 0.5, 0.12], rot: [0.72, 0, 0] };
  horn.lathe([...bell].reverse(), { ...tip, color: 0x8a3454, top: 0xdc849c, tile: 'plain', sides: 9 });
  horn.torus(0.76, 0.045, { at: [0, 0.98, 0.54], rot: [0.72 + Math.PI / 2, 0, 0], color: BRASS, tile: 'plain', seg: 9 });
  horn.lathe(bell, { ...tip, color: BRASS, tile: 'chrome', sides: 9 });
  const crank = new Shape().bar([0, 0, 0], [0.16, 0, 0], 0.03, { color: IRON }).bar([0.16, 0, 0], [0.16, 0.24, 0], 0.03, { color: IRON }).cyl(0.045, 0.045, 0.14, { at: [0.22, 0.24, 0], rot: [0, 0, Math.PI / 2], color: CREAM });
  return rigModel({ box: { shape: box }, disc: { parent: 'box', at: [0, 0.76, 0.1], shape: disc }, horn: { parent: 'box', at: [0, 0.72, -0.4], shape: horn }, crank: { parent: 'box', at: [0.5, 0.44, 0], shape: crank } });
});

export const LAMP_R = 4.6;
export const STANDARDLAMP = lazy(() => {
  const s = foot(0.42);
  s.cyl(0.3, 0.36, 0.1, { at: [0, 0.06, 0], color: 0x8a5a3c, tile: 'plank', sides: 8 });
  s.lathe([[0.08, 0.1], [0.05, 0.4], [0.09, 0.56], [0.05, 0.72], [0.05, 1.3], [0.08, 1.38], [0.04, 1.66]], { color: 0xa8704a, tile: 'plank', sides: 6 });
  const shade = new Shape();
  shade.cyl(0.32, 0.66, 0.56, { at: [0, 0.2, 0], color: 0xe8924c, top: 0xf8c880, glow: 0.55, tile: 'quilt', uv: 2, sides: 10, open: true });
  shade.lathe([[0.31, 0.48], [0.65, -0.08]], { color: 0xffdc98, glow: 1, tile: 'plain', sides: 10 });
  shade.ball(0.16, { at: [0, 0.24, 0], color: 0xfff6d8, glow: 1, tile: 'plain', seg: 6 });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    shade.box(0.07, 0.17, 0.05, { at: [Math.sin(a) * 0.63, -0.16, Math.cos(a) * 0.63], rot: [0, a, 0], color: 0xe07a9a, glow: 0.4, tile: 'plain' });
  }
  const cord = new Shape().bar([0, 0, 0], [0, -0.42, 0], 0.018, { color: CREAM }).ball(0.05, { at: [0, -0.45, 0], color: BRASS, seg: 5 });
  // its light has a lace edge
  const lace = new Shape();
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2;
    lace.box(0.42, 0.012, i % 2 ? 0.12 : 0.3, { at: [Math.sin(a) * (LAMP_R - (i % 2 ? 0 : 0.09)), 0.03, Math.cos(a) * (LAMP_R - (i % 2 ? 0 : 0.09))], rot: [0, a, 0], color: 0xffd08a, glow: 0.75, tile: 'plain' });
  }
  return rigModel({ stand: { shape: s }, shade: { parent: 'stand', at: [0, 1.62, 0], shape: shade }, cord: { parent: 'shade', at: [0.22, 0, 0.1], shape: cord }, lace: { shape: lace } });
});

export const RUG = { l: 6, w: 2 };
export const RUG_MODEL = lazy(() => {
  const { l, w } = RUG;
  const field = 0xb4c4ff;
  const s = new Shape();
  s.box(w, 0.035, l, { at: [0, 0.03, l / 2], color: field, tile: 'carpet', uv: 1 / w });
  for (const k of [-1, 1]) s.box(0.13, 0.045, l, { at: [k * (w / 2 - 0.16), 0.032, l / 2], color: CREAM, tile: 'knit' });
  for (let i = 0; i < 4; i++) {
    const z = 0.95 + i * 1.37;
    s.box(0.68, 0.045, 0.68, { at: [0, 0.034, z], rot: [0, Math.PI / 4, 0], color: 0xe8b048, tile: 'carpet' });
    s.box(0.36, 0.055, 0.36, { at: [0, 0.034, z], rot: [0, Math.PI / 4, 0], color: PLUM, tile: 'carpet' });
  }
  for (const z of [0.02, l - 0.02]) for (let i = 0; i < 7; i++) s.box(0.1, 0.03, 0.26, { at: [(i / 6 - 0.5) * (w - 0.16), 0.025, z], color: CREAM, tile: 'plain' });
  const roll = new Shape();
  roll.cyl(0.24, 0.24, w, { rot: [0, 0, Math.PI / 2], color: field, tile: 'carpet', sides: 8 });
  for (const k of [-1, 1]) roll.cyl(0.25, 0.25, 0.13, { at: [k * (w / 2 - 0.16), 0, 0], rot: [0, 0, Math.PI / 2], color: CREAM, sides: 8 }).cyl(0.12, 0.12, 0.02, { at: [(k * w) / 2, 0, 0], rot: [0, 0, Math.PI / 2], color: CREAM, sides: 7 });
  return rigModel({ mat: { shape: s }, roll: { shape: roll } });
});

export const POSTTUBE = lazy(() => {
  const base = foot(0.6);
  base.cyl(0.44, 0.52, 0.16, { at: [0, 0.09, 0], color: 0x8a938c, tile: 'steel', sides: 8 });
  for (let i = 0; i < 6; i++) base.cyl(0.05, 0.05, 0.08, { at: [Math.sin(i * 1.047) * 0.4, 0.2, Math.cos(i * 1.047) * 0.4], color: DARK, sides: 5 });
  const pipe = new Shape();
  pipe.cyl(0.3, 0.3, 0.7, { at: [0, 0.4, 0], color: 0x8c9cb8, top: 0xa8b8d0, tile: 'enamel', sides: 9 });
  pipe.tube([[0, 0.7, 0], [0, 0.98, 0.02], [0, 1.24, 0.16], [0, 1.32, 0.44]], (t) => 0.3 + t * 0.03, { color: 0xa8b8d0, tile: 'enamel', sides: 8, steps: 5 });
  for (const y of [0.16, 0.7]) pipe.cyl(0.35, 0.35, 0.09, { at: [0, y, 0], color: BRASS, tile: 'steel', sides: 9 });
  pipe.box(0.3, 0.36, 0.06, { at: [0, 0.46, 0.3], color: CREAM, tile: 'notice', uv: 2 });
  const mouth = new Shape();
  mouth.lathe([[0.32, 0], [0.38, 0.16], [0.56, 0.32]], { rot: [Math.PI / 2, 0, 0], color: BRASS, tile: 'steel', sides: 10 });
  mouth.lathe([[0.56, 0.32], [0.36, 0.14]], { rot: [Math.PI / 2, 0, 0], color: 0xb87c3a, top: 0xf0c468, tile: 'plain', sides: 10 });
  mouth.lathe([[0.36, 0.15], [0, 0.02]], { rot: [Math.PI / 2, 0, 0], color: 0x140c14, tile: 'plain', sides: 10 });
  mouth.torus(0.57, 0.05, { at: [0, 0, 0.32], color: 0xf4d488, tile: 'plain', seg: 10 });
  const lump = new Shape().ball(0.4, { color: 0xeaf0fa, tile: 'enamel', seg: 8 });
  return rigModel({ base: { shape: base }, pipe: { parent: 'base', at: [0, 0.14, 0], shape: pipe }, mouth: { parent: 'pipe', at: [0, 1.32, 0.42], shape: mouth }, lump: { parent: 'pipe', at: [0, 0.4, 0], shape: lump } });
});
/** Post, for when nobody fits down the tube. */
export const CANISTER = stamp(() => new Shape().cyl(0.17, 0.17, 0.5, { rot: [Math.PI / 2, 0, 0], color: 0xd8dcc8, tile: 'enamel', sides: 7 }).cyl(0.2, 0.2, 0.1, { at: [0, 0, 0.24], rot: [Math.PI / 2, 0, 0], color: BRASS, sides: 7 }).cyl(0.2, 0.2, 0.1, { at: [0, 0, -0.24], rot: [Math.PI / 2, 0, 0], color: BRASS, sides: 7 }));
export const ENVELOPE = stamp(() => new Shape().box(0.44, 0.05, 0.3, { color: CREAM, tile: 'paper' }).box(0.1, 0.06, 0.1, { at: [0, 0.005, 0], color: 0xd05a7a, tile: 'plain' }));
export const RIVET = stamp(() => new Shape().box(0.09, 0.09, 0.42, { color: 0xffe2a0, glow: 1, tile: 'plain' }));

export const TROLLEY = lazy(() => {
  const s = foot(0.6);
  const chrome = 0xd4dce4;
  for (const y of [0.36, 0.92]) s.box(1.3, 0.06, 0.82, { at: [0, y, 0], color: 0xc8925c, tile: 'plank' }).box(1.36, 0.1, 0.05, { at: [0, y + 0.03, 0.42], color: chrome, tile: 'chrome' }).box(1.36, 0.1, 0.05, { at: [0, y + 0.03, -0.42], color: chrome, tile: 'chrome' });
  for (const x of [-0.64, 0.64]) for (const z of [-0.4, 0.4]) s.box(0.07, 0.86, 0.07, { at: [x, 0.62, z], color: chrome, tile: 'chrome' });
  s.bar([-0.64, 1.1, -0.62], [0.64, 1.1, -0.62], 0.045, { color: chrome });
  for (const x of [-0.64, 0.64]) s.bar([x, 1.1, -0.62], [x, 0.95, -0.4], 0.035, { color: chrome });
  // a cloth over the front, because somebody cares
  s.box(0.9, 0.02, 0.84, { at: [0, 0.965, 0.02], color: 0xffffff, tile: 'lace' });
  s.box(0.9, 0.3, 0.02, { at: [0, 0.82, 0.46], color: 0xffffff, tile: 'lace' });
  s.box(0.5, 0.28, 0.4, { at: [-0.3, 0.53, 0], color: 0xe07a9a, tile: 'enamel' });
  s.box(0.34, 0.2, 0.4, { at: [0.3, 0.49, 0], color: BLUE, tile: 'enamel' });
  const set = new Shape();
  set.ball(0.21, { at: [0.36, 0.18, 0], scale: [1, 0.85, 1], color: BLUE, tile: 'enamel', seg: 7 });
  set.ball(0.05, { at: [0.36, 0.38, 0], color: BRASS, seg: 5 });
  set.tube([[0.36, 0.14, 0.18], [0.36, 0.2, 0.32], [0.36, 0.32, 0.36]], 0.035, { color: BLUE, tile: 'enamel', steps: 3, sides: 4 });
  for (let i = 0; i < 4; i++) set.cyl(0.2, 0.13, 0.05, { at: [-0.38, 0.03 + i * 0.06, -0.1], rot: [0, i, (i % 2 ? 1 : -1) * 0.06], color: i % 2 ? CREAM : 0xf0b8c4, tile: 'enamel', sides: 8 });
  for (const [x, z] of [[-0.06, 0.2], [-0.1, -0.2], [-0.4, 0.26]]) set.cyl(0.1, 0.07, 0.13, { at: [x, 0.07, z], color: CREAM, tile: 'enamel', sides: 6 });
  const wheel = new Shape().cyl(0.14, 0.14, 0.07, { rot: [0, 0, Math.PI / 2], color: DARK, tile: 'rubber', sides: 8 }).box(0.09, 0.2, 0.05, { color: CREAM, tile: 'plain' });
  const w = (x: number, z: number): PartDef => ({ at: [x, 0.15, z], shape: wheel });
  return rigModel({ body: { shape: s }, set: { parent: 'body', at: [0, 0.96, 0], shape: set }, w0: w(-0.62, 0.36), w1: w(0.62, 0.36), w2: w(-0.62, -0.36), w3: w(0.62, -0.36) });
});

export const LINES = 4;
export const WASHLINE = lazy(() => {
  const line = new Shape().box(0.035, 0.035, 1, { color: CREAM, glow: 0.35, tile: 'plain' });
  const peg = (s: Shape, z: number) => s.box(0.06, 0.14, 0.05, { at: [0, 0.02, z], color: BRASS, tile: 'plain' });
  const shirt = new Shape();
  shirt.box(0.05, 0.62, 0.46, { at: [0, -0.34, 0], color: 0xf4f0e4, tile: 'canvas', sway: 0.12 });
  for (const k of [-1, 1]) shirt.box(0.05, 0.17, 0.3, { at: [0, -0.16, k * 0.34], rot: [k * 0.5, 0, 0], color: 0xdce4f0, tile: 'canvas', sway: 0.12 });
  peg(shirt, 0.18), peg(shirt, -0.18);
  const johns = new Shape().box(0.05, 0.26, 0.4, { at: [0, -0.15, 0], color: 0xf0a0b4, tile: 'knit' });
  for (const k of [-1, 1]) johns.box(0.05, 0.6, 0.16, { at: [0, -0.54, k * 0.12], rot: [k * -0.1, 0, 0], color: 0xf0a0b4, tile: 'knit' });
  peg(johns, 0.15), peg(johns, -0.15);
  const socks = new Shape();
  for (const k of [-1, 1]) {
    socks.box(0.05, 0.4, 0.13, { at: [0, -0.22, k * 0.17], color: k > 0 ? BLUE : 0xf0c868, tile: 'knit' }).box(0.05, 0.12, 0.24, { at: [0, -0.4, k * 0.17 + 0.07], color: k > 0 ? BLUE : 0xf0c868, tile: 'knit' });
    peg(socks, k * 0.17);
  }
  const parts: Record<string, PartDef> = {};
  for (let i = 0; i < LINES; i++) {
    parts[`line${i}`] = { shape: line };
    for (let j = 0; j < 2; j++) parts[`wash${i}${j}`] = { shape: [shirt, johns, socks][(i * 2 + j) % 3] };
  }
  return rigModel(parts);
});

export const POLISHER = lazy(() => {
  const base = foot(0.62);
  base.cyl(0.5, 0.56, 0.2, { at: [0, 0.16, 0], color: 0xe8dcc0, top: CREAM, tile: 'enamel', sides: 11 });
  base.cyl(0.575, 0.575, 0.07, { at: [0, 0.12, 0], color: 0x8a3a5a, tile: 'rubber', sides: 11 });
  base.ball(0.33, { at: [0, 0.26, 0], cut: 0.5, color: 0xa84a70, top: 0xd06a90, tile: 'enamel', seg: 8 });
  base.box(0.2, 0.12, 0.08, { at: [0, 0.34, 0.31], color: 0xfff0c0, glow: 1, tile: 'plain' });
  const pad = new Shape();
  for (let i = 0; i < 6; i++) pad.box(0.16, 0.05, 0.34, { at: [Math.sin(i * 1.047) * 0.52, 0.045, Math.cos(i * 1.047) * 0.52], rot: [0, i * 1.047 + 0.5, 0], color: i % 2 ? CREAM : 0xd8a24a, tile: 'fur' });
  const stick = new Shape();
  stick.bar([0, 0, 0], [0, 1.36, 0], 0.05, { color: 0xc4ccd4, tile: 'chrome' });
  stick.bar([-0.32, 1.36, 0], [0.32, 1.36, 0], 0.05, { color: DARK, tile: 'rubber' });
  stick.box(0.24, 0.3, 0.16, { at: [0, 1.06, 0.04], color: 0xa84a70, tile: 'canvas' });
  const flex = new Shape().tube([[0, 0, 0], [0.12, 0.1, -0.4], [-0.1, -0.5, -0.8], [0.1, -1.1, -1.2]], 0.04, { color: DARK, tile: 'cable', steps: 7, sides: 4 }).box(0.13, 0.1, 0.18, { at: [0.1, -1.12, -1.28], color: CREAM });
  return rigModel({ base: { shape: base }, pad: { shape: pad }, stick: { parent: 'base', at: [0, 0.38, -0.1], shape: stick }, flex: { parent: 'stick', at: [0, 1.2, -0.05], shape: flex } });
});

export const DOOR = lazy(() => {
  const frame = foot(0.3);
  for (const k of [-1, 1]) {
    frame.box(0.2, 2.3, 0.26, { at: [k * 0.76, 1.15, 0], color: CREAM, tile: 'enamel' });
    frame.box(0.44, 0.1, 0.7, { at: [k * 0.76, 0.05, 0], color: 0xffffff, tile: 'hazard' });
  }
  frame.box(1.84, 0.24, 0.34, { at: [0, 2.38, 0], color: CREAM, tile: 'enamel' });
  frame.box(0.56, 0.3, 0.06, { at: [0, 2.6, 0.02], color: 0xfff0c0, glow: 0.8, tile: 'number' });
  frame.box(1.24, 0.04, 0.62, { at: [0, 0.03, 0.62], color: 0xf0c890, tile: 'carpet' });
  const leaf = new Shape();
  leaf.box(1.3, 2.14, 0.12, { at: [0.65, 0, 0], color: 0xa85878, top: 0xc87896, tile: 'quilt', uv: 1.5 });
  leaf.box(1.34, 0.08, 0.13, { at: [0.65, 0, 0], color: BRASS, tile: 'steel' });
  for (const z of [0.09, -0.09]) {
    leaf.ball(0.09, { at: [1.12, -0.1, z], color: BRASS, tile: 'chrome', seg: 6 });
    leaf.box(0.36, 0.12, 0.03, { at: [0.62, -0.32, z], color: BRASS, tile: 'steel' });
    leaf.cyl(0.05, 0.05, 0.04, { at: [0.65, 0.5, z], rot: [Math.PI / 2, 0, 0], color: 0xfff0c0, glow: 0.7, tile: 'plain' });
  }
  return rigModel({ frame: { shape: frame }, leaf: { parent: 'frame', at: [-0.65, 1.15, 0], shape: leaf } });
});

/** The coat you wriggle out of. Your own, so it may be your colour. */
export const COAT = lazy(() => {
  const s = foot(0.4);
  s.cyl(0.04, 0.04, 1.2, { at: [0, 0.6, 0], color: IRON });
  s.box(0.84, 1.1, 0.48, { at: [0, 0.8, 0], color: 0xc0692c, top: 0xe08a44, tile: 'quilt', taper: [0.92, 0.85], bend: 0.03 });
  s.cyl(0.18, 0.22, 0.12, { at: [0, 1.4, 0], color: 0x8a4a20, tile: 'fur', sides: 7 });
  for (const k of [-1, 1]) s.cyl(0.11, 0.09, 0.6, { at: [k * 0.5, 1.05, 0], rot: [0, 0, k * 0.55], color: 0xb0602a, tile: 'quilt', sides: 6 });
  return rigModel({ coat: { shape: s } });
});
/** A plate of the good service, to be eaten off or hidden behind. */
export const PLATES = lazy(() => {
  const plate = new Shape().cyl(0.27, 0.15, 0.06, { rot: [Math.PI / 2 - 0.35, 0, 0], color: CREAM, tile: 'enamel', sides: 9 }).cyl(0.18, 0.18, 0.02, { at: [0, 0.012, 0.035], rot: [Math.PI / 2 - 0.35, 0, 0], color: 0xf0a050, glow: 0.3, tile: 'plain', sides: 8 });
  return rigModel(Object.fromEntries([0, 1, 2, 3].map((i) => [`p${i}`, { shape: plate }])) as Record<'p0' | 'p1' | 'p2' | 'p3', PartDef>);
});

// ───────────────────────────── belt charms ─────────────────────────────

/** Everything in a rig's rest pose, as one lump. */
function still(m: RigModel, only?: readonly string[]): Shape {
  const out = new Shape();
  const nodes = new Map<string, THREE.Object3D>();
  for (const n of m.names) {
    const d = m.parts[n];
    const o = new THREE.Object3D();
    o.position.set(...(d.at ?? [0, 0, 0]));
    o.rotation.set(...(d.rot ?? [0, 0, 0]));
    if (d.parent) nodes.get(d.parent)!.add(o);
    nodes.set(n, o);
    if (!d.shape || (only && !only.includes(n))) continue;
    o.updateWorldMatrix(true, false);
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    o.matrixWorld.decompose(p, q, new THREE.Vector3());
    const e = new THREE.Euler().setFromQuaternion(q);
    out.add(d.shape, { at: [p.x, p.y, p.z], rot: [e.x, e.y, e.z] });
  }
  return out;
}
/** Hang a shape from the belt: shrunk to fit, top at the clip. */
function charm(src: () => Shape, o: { size?: number; rot?: V3 } = {}): (stage: Stage) => KitModel {
  const made = lazy(() => {
    const turned = new Shape().add(src(), { rot: o.rot ?? [0, 0, 0] });
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    turned.pos.forEach((v, i) => {
      lo[i % 3] = Math.min(lo[i % 3], v);
      hi[i % 3] = Math.max(hi[i % 3], v);
    });
    const k = (o.size ?? 0.2) / Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
    const s = new Shape();
    s.box(0.05, 0.03, 0.025, { at: [0, -0.005, 0], color: 0xf0c868, tile: 'steel' });
    return s.add(turned, { at: [(-(lo[0] + hi[0]) / 2) * k, -0.018 - hi[1] * k, (-(lo[2] + hi[2]) / 2) * k], scale: k });
  });
  return (stage) => {
    const object = stage.mesh(made());
    const swing = new THREE.Group();
    swing.add(object);
    let lag = 0;
    let v = 0;
    return {
      object: swing,
      update(dt, m) {
        const h = Math.min(dt, 0.033);
        v += ((Math.min(0.5, m.speed * 0.07) + m.dodge * 0.8 - lag) * 160 - v * 9) * h;
        lag += v * h;
        object.rotation.x = lag + Math.sin(m.t * 11) * 0.09 * Math.min(1, m.speed / 4);
      },
    };
  };
}

export const CHARMS = {
  fusebox: charm(() => still(FUSEBOX(), ['box']).slab([[0.02, 0.4], [0.3, 0.4], [0.16, 0.06], [0.34, 0.06], [-0.1, -0.5], [0, -0.06], [-0.18, -0.06]], 0.06, { at: [-0.06, 0.74, 0.36], color: 0xf0c030, tile: 'plain' })),
  samovar: charm(() => {
    const s = new Shape();
    s.lathe([[0.16, 0], [0.3, 0.08], [0.22, 0.16], [0.5, 0.56], [0.38, 0.86], [0.16, 1]], { color: 0xb8803a, top: 0xf0c060, tile: 'chrome', sides: 7 });
    for (const k of [-1, 1]) s.box(0.2, 0.2, 0.07, { at: [k * 0.56, 0.62, 0], color: IRON }).box(0.1, 0.24, 0.1, { at: [k * 0.24, -0.1, 0.1], rot: [0, 0, k * 0.4], color: IRON });
    s.box(0.12, 0.12, 0.34, { at: [0, 0.34, 0.5], color: 0xf0c060, tile: 'chrome' }).box(0.28, 0.07, 0.07, { at: [0, 0.46, 0.56], color: IRON });
    s.ball(0.24, { at: [0, 1.12, 0], scale: [1, 0.8, 1], color: CREAM, tile: 'enamel', seg: 5 }).box(0.08, 0.08, 0.26, { at: [0, 1.14, 0.3], rot: [-0.5, 0, 0], color: CREAM });
    return s.cyl(0.25, 0.25, 0.08, { at: [0, 1.08, 0], color: 0x5a7ab8, tile: 'enamel', sides: 6 });
  }),
  dummy: charm(() => still(DUMMY()), { size: 0.21 }),
  flock: charm(() => new Shape().add(bird(0x9a9cb8), { rot: [-0.5, 0.5, 0] })),
  wetfloor: charm(() => still(WETFLOOR(), ['sign', 'front', 'back'])),
  // the button, not the lift
  liftcall: charm(() =>
    new Shape()
      .box(0.62, 1, 0.22, { color: 0xc8d0d4, tile: 'steel' })
      .box(0.7, 0.12, 0.26, { at: [0, 0.5, 0], color: 0xffffff, tile: 'hazard', uv: 2 })
      .cyl(0.19, 0.19, 0.14, { at: [0, 0.12, 0.15], rot: [Math.PI / 2, 0, 0], color: APRICOT, glow: 1, tile: 'plain', sides: 9 })
      .slab([[-0.14, -0.2], [0.14, -0.2], [0, -0.4]], 0.06, { at: [0, 0, 0.13], color: DARK, tile: 'plain' }),
  ),
  gramophone: charm(() => still(GRAMOPHONE(), ['box', 'horn']), { size: 0.21 }),
  standardlamp: charm(() => still(STANDARDLAMP(), ['stand', 'shade']), { size: 0.21 }),
  rug: charm(() => {
    const s = new Shape();
    for (const k of [0, 1]) s.cyl(0.42 - k * 0.14, 0.42 - k * 0.14, 1.2 + k * 0.1, { color: k ? CREAM : 0xb4c4ff, tile: 'carpet', sides: 8 });
    for (const y of [-0.42, 0.42]) s.cyl(0.44, 0.44, 0.16, { at: [0, y, 0], color: CREAM, sides: 8 });
    return s.cyl(0.46, 0.46, 0.1, { color: 0xe8b048, sides: 8 }).box(0.9, 1.1, 0.06, { at: [0.36, 0, 0.36], color: 0xb4c4ff, tile: 'carpet' });
  }, { rot: [0, 0, 0.35] }),
  posttube: charm(() => {
    const s = new Shape();
    s.cyl(0.46, 0.5, 0.16, { at: [0, 0.08, 0], color: 0x8a938c, tile: 'steel', sides: 7 });
    s.cyl(0.27, 0.27, 0.8, { at: [0, 0.56, 0], color: 0xa8b8d0, tile: 'enamel', sides: 6 }).cyl(0.33, 0.33, 0.1, { at: [0, 0.8, 0], color: BRASS, sides: 6 });
    s.cyl(0.27, 0.27, 0.5, { at: [0, 1.06, 0.12], rot: [0.8, 0, 0], color: 0xa8b8d0, tile: 'enamel', sides: 6 });
    s.cyl(0.58, 0.28, 0.34, { at: [0, 1.22, 0.42], rot: [Math.PI / 2, 0, 0], color: BRASS, tile: 'steel', sides: 8 });
    return s.cyl(0.44, 0.44, 0.03, { at: [0, 1.22, 0.6], rot: [Math.PI / 2, 0, 0], color: 0x140c14, tile: 'plain', sides: 8 });
  }, { rot: [0, 0.5, 0] }),
  trolley: charm(() => {
    const s = new Shape();
    for (const y of [0.3, 0.8]) s.box(1.2, 0.09, 0.8, { at: [0, y, 0], color: 0xc8925c, tile: 'plank' });
    for (const x of [-0.58, 0.58]) {
      for (const z of [-0.36, 0.36]) s.box(0.09, 0.8, 0.09, { at: [x, 0.55, z], color: 0xd4dce4, tile: 'chrome' });
      s.box(0.1, 0.24, 0.24, { at: [x, 0.1, 0.3], color: DARK }).box(0.1, 0.24, 0.24, { at: [x, 0.1, -0.3], color: DARK });
    }
    s.box(0.8, 0.34, 0.03, { at: [0, 0.7, 0.42], color: 0xffffff, tile: 'lace' }).box(0.6, 0.26, 0.4, { at: [-0.1, 0.46, 0], color: 0xe07a9a, tile: 'enamel' });
    s.ball(0.24, { at: [0.28, 1.02, 0], color: BLUE, tile: 'enamel', seg: 5 }).cyl(0.2, 0.14, 0.3, { at: [-0.32, 0.98, 0], color: CREAM, tile: 'enamel', sides: 6 });
    return s.box(1.2, 0.08, 0.08, { at: [0, 1.12, -0.56], color: 0xd4dce4, tile: 'chrome' });
  }),
  // a bag of pegs
  washline: charm(() => {
    const s = new Shape().lathe([[0, 0], [0.34, 0.06], [0.42, 0.36], [0.3, 0.62], [0.36, 0.72]], { color: 0x9cb8dc, tile: 'canvas', sides: 7 });
    s.torus(0.34, 0.05, { at: [0, 0.68, 0], rot: [Math.PI / 2, 0, 0], color: CREAM, seg: 7 });
    for (let i = 0; i < 4; i++) s.box(0.1, 0.5, 0.12, { at: [Math.sin(i * 1.7) * 0.17, 0.84, Math.cos(i * 1.7) * 0.17], rot: [Math.cos(i * 1.7) * 0.3, 0, -Math.sin(i * 1.7) * 0.3], color: [BRASS, 0xf0a0b4, CREAM, BRASS][i], tile: 'plain' });
    return s;
  }),
  polisher: charm(() => still(POLISHER(), ['base', 'pad', 'stick']), { size: 0.21 }),
  door: charm(() => still(DOOR()), { size: 0.21 }),
};
