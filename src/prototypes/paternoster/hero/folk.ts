/** The bodies of the people who live here, and what they throw. Words and movement are in tenants.ts. */
import { Shape, type V3 } from '../look/mesh';
import { rigModel, type PartDef, type RigModel } from '../look/rig';
import { loft } from './sculpt';

const D = Math.PI / 180;
export type Part =
  | 'root' | 'hips' | 'body' | 'head' | 'eyes' | 'brow' | 'armL' | 'handL' | 'armR' | 'handR' | 'legL' | 'legR' | 'footL' | 'footR' | 'held'
  | 'x0' | 'x1' | 'x2' | 'x3' | 'x4' | 'x5';
export interface Folk {
  model: RigModel<Part>;
  /** Standing height of the hips, half the gap between the feet, half a step at a walk, how high the feet lift. */
  hip: number;
  gap: number;
  step: number;
  lift: number;
}

interface Face {
  skin: number;
  shade: number;
  /** Half width of the face. */
  w: number;
  nose: V3;
  hair: number;
  long?: number;
}
/** A head with a chin, ears and a nose, open at nothing. Origin at the top of the neck. */
function face(o: Face): Shape {
  const s = new Shape();
  const w = o.w;
  const l = o.long ?? 1;
  loft(
    s,
    [
      { y: -0.07, rx: w * 0.45, color: o.shade },
      { y: 0.0, rx: w * 0.62, f: w * 0.72, z: 0.012, color: o.shade },
      { y: 0.07 * l, rx: w * 0.94, f: w * 0.98, b: w * 0.86, color: o.skin },
      { y: 0.19 * l, rx: w, f: w * 0.96, b: w, color: o.skin },
      { y: 0.285 * l, rx: w * 0.68, f: w * 0.62, b: w * 0.74, color: o.skin },
    ],
    { sides: 8, tile: 'plain', smooth: true, capEnd: true },
  );
  s.box(...o.nose, { at: [0, 0.115 * l, w * 0.98 + o.nose[2] * 0.3], rot: [-0.18, 0, 0], color: o.skin, top: o.shade, tile: 'plain', taper: 0.6 });
  for (const k of [-1, 1]) s.box(0.026, 0.06, 0.045, { at: [w * k, 0.135 * l, -0.01], color: o.shade, tile: 'plain' });
  return s;
}
const eyes = (gap: number, z: number, h = 0.044): Shape => {
  const s = new Shape();
  for (const k of [-1, 1]) {
    s.quad([k * gap - 0.017, -h / 2, z], [k * gap + 0.017, -h / 2, z], [k * gap + 0.017, h / 2, z], [k * gap - 0.017, h / 2, z], { color: 0x1c1620, tile: 'plain' });
    s.quad([k * gap + 0.002, 0.004, z + 0.003], [k * gap + 0.013, 0.004, z + 0.003], [k * gap + 0.013, h * 0.36, z + 0.003], [k * gap + 0.002, h * 0.36, z + 0.003], { color: 0xf4ead6, tile: 'plain' });
  }
  return s;
};
const brows = (gap: number, z: number, color: number, w = 0.05, t = 0.016): Shape => {
  const s = new Shape();
  for (const k of [-1, 1]) s.box(w, t, 0.02, { at: [k * gap, 0, z], rot: [0, 0, -0.16 * k], color, tile: 'plain' });
  return s;
};
/** A leg one metre long, to be scaled to reach the foot. */
const leg = (r: number, color: number, dark: number): Shape => loft(new Shape(), [{ y: 0.02, rx: r, color: dark }, { y: -1, rx: r * 0.82, color }], { sides: 5, tile: 'canvas', smooth: true });
const foot = (w: number, l: number, h: number, color: number, sole: number): Shape => {
  const s = new Shape();
  loft(s, [{ y: -0.07, rx: w, f: l * 0.62, b: l * 0.36, color: sole }, { y: -0.035, rx: w * 1.04, f: l * 0.64, b: l * 0.38, color: sole }, { y: -0.03, rx: w * 0.95, f: l * 0.56, b: l * 0.34, color }, { y: h * 0.45, rx: w * 0.86, f: l * 0.26, b: l * 0.32, color }, { y: h, rx: w * 0.9, color }], { sides: 7, tile: 'grime', smooth: true, capStart: true, capEnd: true });
  return s;
};

// ───────────────────────────── Zora: the kitchen goes where she goes ─────────────────────────────

const Z = { beet: 0x94405c, dark: 0x5c2740, cream: 0xe2d4b4, shade: 0xb09c7c, skin: 0xa8714e, skinDark: 0x7c4c36, grey: 0xc4bcc2, greyDark: 0x857d88, blue: 0x8a9cb6, blueDark: 0x55647e, copper: 0xc07a4c, iron: 0x35323a, wood: 0x9a6a44 };

function pan(r: number, handle: number, color: number): Shape {
  const s = new Shape();
  // hangs from the end of its handle, face outwards
  s.box(0.03, handle, 0.02, { at: [0, -handle / 2, 0], color: Z.iron, tile: 'steel' });
  s.cyl(r, r * 0.8, 0.05, { at: [0, -handle - r * 0.9, 0.0], rot: [Math.PI / 2, 0, 0], sides: 8, color, tile: 'steel' });
  s.cyl(r * 0.8, r * 0.8, 0.012, { at: [0, -handle - r * 0.9, 0.024], rot: [Math.PI / 2, 0, 0], sides: 8, color: 0x4a3a3a, tile: 'steel' });
  return s;
}
function cupboard(): Shape {
  const s = new Shape();
  s.box(0.64, 0.66, 0.27, { at: [0, 0.03, -0.14], color: Z.blueDark, top: Z.blue, tile: 'grime' });
  s.box(0.7, 0.045, 0.33, { at: [0, 0.38, -0.14], color: Z.cream, tile: 'plank' }).box(0.68, 0.04, 0.3, { at: [0, -0.32, -0.14], color: Z.wood, tile: 'plank' });
  // two doors, one that never shut
  s.box(0.29, 0.52, 0.02, { at: [-0.155, 0.02, -0.285], color: Z.cream, tile: 'grime' });
  s.box(0.29, 0.52, 0.02, { at: [0.225, 0.02, -0.35], rot: [0, -0.75, 0], color: Z.cream, tile: 'grime' });
  s.box(0.27, 0.48, 0.01, { at: [0.155, 0.02, -0.278], color: 0x2c2430, tile: 'plain' });
  for (const [x, y, c] of [[0.08, -0.13, 0x9c2f44], [0.17, -0.13, 0xd8b04c], [0.24, -0.13, 0x9c2f44], [0.1, 0.1, 0xe8dcc0], [0.2, 0.1, 0x7a5a9c]] as const) s.cyl(0.034, 0.036, 0.11, { at: [x, y, -0.27], sides: 5, color: c, tile: 'plain' });
  for (const x of [-0.04, 0.04]) s.ball(0.02, { at: [x - 0.0, 0.02, -0.3], color: Z.copper, seg: 4 });
  // the pot that lives on top, and a rolling pin and ladles stood in a jug
  loft(s, [{ y: 0.4, rx: 0.15, z: -0.14, color: 0x8c3a48 }, { y: 0.43, rx: 0.17, z: -0.14, color: 0xb0485a }, { y: 0.58, rx: 0.17, z: -0.14, color: 0xc05a68 }], { sides: 8, tile: 'enamel', smooth: true });
  for (const k of [-1, 1]) s.box(0.06, 0.03, 0.07, { at: [0.19 * k, 0.53, -0.14], color: Z.iron, tile: 'steel' });
  s.cyl(0.055, 0.045, 0.15, { at: [0.27, 0.47, -0.08], sides: 6, color: Z.cream, tile: 'enamel' });
  s.bar([0.26, 0.5, -0.08], [0.36, 0.86, -0.06], 0.014, { color: Z.wood, sides: 3 }).ball(0.045, { at: [0.37, 0.9, -0.055], scale: [1, 1.2, 0.5], color: Z.wood, seg: 5 });
  s.bar([0.28, 0.5, -0.1], [0.24, 0.8, -0.2], 0.012, { color: Z.iron, sides: 3 }).ball(0.05, { at: [0.235, 0.83, -0.21], color: 0x9a9ba0, seg: 5 });
  // straps
  return s;
}
const potLid = (): Shape => new Shape().cyl(0.05, 0.178, 0.045, { at: [0, 0.022, 0], sides: 8, color: 0xb0485a, tile: 'enamel' }).ball(0.03, { at: [0, 0.062, 0], color: Z.iron, seg: 5 });

function zora(): Folk {
  const hip = 0.52;
  const skirt = new Shape();
  loft(skirt, [{ y: 0.12, rx: 0.27, f: 0.24, b: 0.21, color: Z.dark }, { y: -0.08, rx: 0.33, f: 0.3, b: 0.27, color: Z.beet }, { y: -0.26, rx: 0.385, f: 0.34, b: 0.32, color: Z.beet }, { y: -0.31, rx: 0.39, f: 0.345, b: 0.325, color: Z.dark }, { y: -0.2, rx: 0.28, color: 0x2c1620 }], { sides: 10, tile: 'knit', round: 5, along: 2, smooth: true, shape: (a, j) => (j > 1 && j < 4 ? 1 + 0.03 * Math.sin(a * 5) : 1) });
  const apron = { sides: 4, tile: 'canvas', round: 1, along: 2, smooth: true } as const;
  loft(skirt, [{ y: 0.12, rx: 0.285, f: 0.256, color: Z.shade }, { y: -0.08, rx: 0.348, f: 0.318, color: Z.cream }, { y: -0.25, rx: 0.402, f: 0.362, color: Z.cream }, { y: -0.27, rx: 0.4, f: 0.36, color: Z.shade }], { ...apron, from: -40 * D, to: 40 * D });
  loft(skirt, [{ y: -0.02, rx: 0.342, f: 0.316, color: Z.shade }, { y: -0.17, rx: 0.386, f: 0.35, color: 0xc8b48e }], { ...apron, from: -22 * D, to: 22 * D });
  const body = new Shape();
  loft(body, [{ y: 0.0, rx: 0.28, f: 0.25, b: 0.21, color: Z.dark }, { y: 0.16, rx: 0.305, f: 0.28, b: 0.22, color: Z.beet }, { y: 0.34, rx: 0.3, f: 0.21, b: 0.21, color: Z.beet }, { y: 0.46, rx: 0.2, f: 0.13, b: 0.16, color: 0xa85270 }, { y: 0.52, rx: 0.1, f: 0.08, b: 0.09, color: Z.dark }], { sides: 10, tile: 'knit', round: 5, along: 2, smooth: true });
  loft(body, [{ y: -0.01, rx: 0.29, f: 0.262, color: Z.shade }, { y: 0.16, rx: 0.318, f: 0.294, color: Z.cream }, { y: 0.32, rx: 0.314, f: 0.232, color: Z.cream }], { sides: 4, tile: 'canvas', round: 1, along: 2, smooth: true, from: -28 * D, to: 28 * D });
  for (const k of [-1, 1]) {
    // apron straps, then the pack's
    body.bar([0.11 * k, 0.3, 0.228], [0.09 * k, 0.47, 0.1], 0.016, { color: Z.shade, sides: 3 });
    body.bar([0.2 * k, 0.18, 0.24], [0.2 * k, 0.44, 0.08], 0.024, { color: 0x4a3a34, sides: 4, tile: 'webbing' }).bar([0.2 * k, 0.44, 0.08], [0.21 * k, 0.4, -0.2], 0.024, { color: 0x4a3a34, sides: 4, tile: 'webbing' });
  }
  // the takings
  body.box(0.13, 0.09, 0.06, { at: [0.2, 0.0, 0.22], rot: [0, 0.6, 0], color: 0xd8b04c, tile: 'enamel' });
  const head = face({ skin: Z.skin, shade: Z.skinDark, w: 0.145, nose: [0.05, 0.065, 0.06], hair: Z.grey });
  // grey hair swept up into a bun with a wooden spoon through it
  loft(head, [{ y: 0.17, rx: 0.156, f: 0.12, b: 0.165, z: -0.012, color: Z.greyDark, tilt: -0.02 }, { y: 0.26, rx: 0.145, f: 0.13, b: 0.16, z: -0.02, color: Z.grey, tilt: -0.02 }, { y: 0.32, rx: 0.07, z: -0.03, color: Z.grey }], { sides: 8, tile: 'fur', smooth: true, capEnd: true, round: 2, along: 2 });
  head.ball(0.115, { at: [0, 0.36, -0.08], scale: [1.1, 0.9, 1], color: Z.greyDark, top: 0xdcd4d8, tile: 'fur', seg: 7, smooth: true });
  head.bar([-0.24, 0.4, -0.05], [0.17, 0.33, -0.11], 0.013, { color: Z.wood, sides: 3 }).ball(0.045, { at: [-0.27, 0.405, -0.045], scale: [1.4, 1, 0.5], color: Z.wood, seg: 5 });
  // half-moon glasses, low on the nose
  for (const k of [-1, 1]) head.quad([0.056 * k - 0.036, 0.09, 0.148], [0.056 * k + 0.036, 0.09, 0.148], [0.056 * k + 0.036, 0.118, 0.152], [0.056 * k - 0.036, 0.118, 0.152], { color: 0xf0e6cc, tile: 'plain' });
  head.box(0.19, 0.01, 0.012, { at: [0, 0.12, 0.152], color: Z.copper, tile: 'plain' });
  head.quad([-0.032, 0.026, 0.118], [0.032, 0.03, 0.118], [0.026, 0.04, 0.122], [-0.03, 0.036, 0.122], { color: 0x5c2c2c, tile: 'plain' });
  const sleeve = (k: number): Shape => loft(new Shape(), [{ y: 0.05, rx: 0.07, x: -0.05 * k, color: Z.beet }, { y: -0.02, rx: 0.1, color: 0xa85270 }, { y: -0.18, rx: 0.092, color: Z.beet }, { y: -0.23, rx: 0.1, color: Z.dark }], { sides: 6, tile: 'knit', round: 2, along: 2, smooth: true, capStart: true, capEnd: true });
  const hand = (): Shape => loft(new Shape(), [{ y: 0.02, rx: 0.05, color: Z.skinDark }, { y: -0.16, rx: 0.042, color: Z.skin }, { y: -0.22, rx: 0.062, f: 0.05, color: Z.skin }, { y: -0.3, rx: 0.04, f: 0.034, color: Z.skinDark }], { sides: 6, tile: 'plain', smooth: true, capEnd: true });
  const parts: Record<Part, PartDef> = {
    root: {},
    hips: { parent: 'root', at: [0, hip, 0], shape: skirt },
    body: { parent: 'hips', at: [0, 0.1, 0], shape: body },
    head: { parent: 'body', at: [0, 0.54, 0.05], shape: head },
    eyes: { parent: 'head', at: [0, 0.16, 0], shape: eyes(0.054, 0.147, 0.04) },
    brow: { parent: 'head', at: [0, 0.205, 0], shape: brows(0.056, 0.143, Z.greyDark) },
    armL: { parent: 'body', at: [0.29, 0.36, 0], shape: sleeve(1) },
    handL: { parent: 'armL', at: [0, -0.22, 0], shape: hand() },
    armR: { parent: 'body', at: [-0.29, 0.36, 0], shape: sleeve(-1) },
    handR: { parent: 'armR', at: [0, -0.22, 0], shape: hand() },
    legL: { parent: 'root', at: [0.12, hip, 0], shape: leg(0.065, 0x4a3a4c, 0x2c2230) },
    legR: { parent: 'root', at: [-0.12, hip, 0], shape: leg(0.065, 0x4a3a4c, 0x2c2230) },
    footL: { parent: 'root', at: [0.12, 0.07, 0], shape: foot(0.085, 0.27, 0.1, 0x6e4a38, 0x2a2024) },
    footR: { parent: 'root', at: [-0.12, 0.07, 0], shape: foot(0.085, 0.27, 0.1, 0x6e4a38, 0x2a2024) },
    held: { parent: 'handR', at: [0, -0.3, 0.05], shape: jar() },
    x0: { parent: 'body', at: [0, 0.16, -0.2], shape: cupboard() },
    x1: { parent: 'x0', at: [0, 0.58, -0.14], shape: potLid() },
    x2: { parent: 'x0', at: [0.36, 0.3, -0.12], rot: [0, Math.PI / 2, 0], shape: pan(0.15, 0.17, Z.copper) },
    x3: { parent: 'x0', at: [-0.36, 0.3, -0.18], rot: [0, -Math.PI / 2, 0], shape: pan(0.12, 0.14, 0x6a6a72) },
    x4: { parent: 'x0', at: [-0.36, 0.3, -0.02], rot: [0, -Math.PI / 2, 0], shape: new Shape().box(0.026, 0.3, 0.02, { at: [0, -0.15, 0], color: 0x9a9ba0, tile: 'steel' }).box(0.1, 0.13, 0.016, { at: [0, -0.35, 0], color: 0xb8b8b8, tile: 'grating' }) },
    x5: { parent: 'root' },
  };
  return { model: rigModel(parts), hip, gap: 0.12, step: 0.2, lift: 0.09 };
}
/** Beetroot, last year's. */
function jar(): Shape {
  const s = new Shape();
  loft(s, [{ y: -0.08, rx: 0.07, color: 0x7c1c38 }, { y: 0.05, rx: 0.075, color: 0xb42c50 }, { y: 0.075, rx: 0.055, color: 0xe0b8b0 }], { sides: 6, tile: 'plain', smooth: false, capStart: true, glow: 0.2 });
  s.cyl(0.064, 0.064, 0.035, { at: [0, 0.09, 0], sides: 6, color: Z.cream, tile: 'canvas' });
  s.quad([-0.045, -0.05, 0.072], [0.045, -0.05, 0.072], [0.045, 0.015, 0.075], [-0.045, 0.015, 0.075], { color: 0xf0e6cc, tile: 'plain' });
  return s;
}

// ───────────────────────────── Anton: lagged like his pipes ─────────────────────────────

const A = { sack: 0xaa977a, sackDark: 0x75634c, foil: 0xb4b2b4, foilDark: 0x7c7a84, felt: 0x7a5a64, feltDark: 0x513a46, suit: 0x625a74, suitDark: 0x3c3650, band: 0x6a6b72, skin: 0xd8a488, skinDark: 0xa87460, beard: 0xc0bcb8, cap: 0x57303c, red: 0xa83c38, redDark: 0x6c2428, trouser: 0x4e485e, glove: 0x6a4a3a, iron: 0x35323a };

/** Pipe lagging: whatever was left over, wrapped flat and strapped down. Each turn is [bottom, top, radius at the bottom and top, colour, dark colour]. */
type Turn = readonly [number, number, number, number, number, number];
function lagging(s: Shape, turns: readonly Turn[], sides: number, tiles: readonly ('canvas' | 'steel' | 'knit')[], tilt = 0): Shape {
  turns.forEach(([y0, y1, r0, r1, c, d], i) => {
    loft(s, [{ y: y0, rx: r0 * 0.96, f: r0 * 0.92, tilt, color: d }, { y: y0 + 0.02, rx: r0, f: r0 * 0.96, tilt, color: c }, { y: y1, rx: r1, f: r1 * 0.96, tilt, color: c }, { y: y1 + 0.012, rx: r1 * 0.9, f: r1 * 0.86, tilt, color: d }], { sides, tile: tiles[i % tiles.length], round: 4, along: 2, smooth: true, shape: (a, j) => 1 + (j === 1 || j === 2 ? 0.018 * Math.sin(a * 3 + i * 2) : 0) });
    if (i) loft(s, [{ y: y0 - 0.018, rx: r0 * 1.02, f: r0 * 0.98, tilt, color: A.iron }, { y: y0 + 0.022, rx: r0 * 1.02, f: r0 * 0.98, tilt, color: A.band }], { sides, tile: 'steel', smooth: true });
  });
  return s;
}
function valve(r: number, c = A.red, d = A.redDark): Shape {
  const s = new Shape();
  s.torus(r, r * 0.15, { seg: 9, sides: 4, color: d, tile: 'steel' });
  for (let i = 0; i < 4; i++) s.box(r * 1.8, r * 0.16, r * 0.14, { rot: [0, 0, (i * Math.PI) / 4], color: c, tile: 'steel' });
  s.cyl(r * 0.2, r * 0.24, r * 0.3, { rot: [Math.PI / 2, 0, 0], sides: 6, color: c, tile: 'steel' });
  return s;
}
function anton(): Folk {
  const hip = 0.56;
  const hips = loft(new Shape(), [{ y: -0.18, rx: 0.2, color: 0x33303c }, { y: -0.04, rx: 0.3, color: A.trouser }, { y: 0.1, rx: 0.31, color: A.trouser }], { sides: 8, tile: 'canvas', smooth: true, capStart: true });
  const body = new Shape();
  loft(body, [{ y: -0.08, rx: 0.33, f: 0.31, color: A.suitDark }, { y: 0.06, rx: 0.35, f: 0.33, color: A.suit }, { y: 0.5, rx: 0.37, f: 0.31, color: A.suit }, { y: 0.63, rx: 0.3, f: 0.22, b: 0.25, color: A.suit }, { y: 0.71, rx: 0.17, f: 0.15, color: A.suitDark }], { sides: 9, tile: 'canvas', round: 6, along: 2, smooth: true, capEnd: true });
  lagging(body, [[0.0, 0.17, 0.375, 0.4, A.sack, A.sackDark], [0.17, 0.32, 0.4, 0.405, A.foil, A.foilDark], [0.32, 0.5, 0.405, 0.38, A.sack, A.sackDark]], 10, ['canvas', 'steel'], 0.02);
  // felt collar, turned up: he can pull his head into it
  loft(body, [{ y: 0.6, rx: 0.22, f: 0.2, color: A.feltDark }, { y: 0.74, rx: 0.235, f: 0.21, b: 0.24, tilt: 0.03, color: A.felt }, { y: 0.76, rx: 0.2, f: 0.18, b: 0.2, tilt: 0.03, color: A.feltDark }, { y: 0.66, rx: 0.12, color: 0x241c28 }], { sides: 9, tile: 'knit', round: 4, along: 2, smooth: true });
  // braces
  for (const k of [-1, 1]) body.bar([0.19 * k, 0.48, 0.345], [0.17 * k, 0.65, 0.16], 0.026, { color: A.red, sides: 4, tile: 'webbing' });
  // a stub of pipe out of his back, and the brackets of a tool roll
  body.cyl(0.06, 0.06, 0.2, { at: [0, 0.36, -0.42], rot: [Math.PI / 2, 0, 0], sides: 6, color: 0x8a5a48, tile: 'pipe' }).cyl(0.09, 0.09, 0.04, { at: [0, 0.36, -0.38], rot: [Math.PI / 2, 0, 0], sides: 6, color: A.iron, tile: 'steel' });
  // gauge on the chest
  body.cyl(0.115, 0.115, 0.06, { at: [0.1, 0.4, 0.4], rot: [Math.PI / 2 - 0.12, 0, 0], sides: 9, color: 0xb08a4c, tile: 'steel' });
  body.cyl(0.095, 0.095, 0.02, { at: [0.1, 0.404, 0.428], rot: [Math.PI / 2 - 0.12, 0, 0], sides: 9, color: 0xf2e8d0, tile: 'plain' });
  body.box(0.3, 0.17, 0.05, { at: [-0.12, 0.02, 0.37], color: A.glove, tile: 'leather' });
  for (const [x, c] of [[-0.21, 0x9a9ba0], [-0.13, A.red], [-0.05, 0xb08a4c]] as const) body.bar([x, 0.05, 0.4], [x + 0.01, 0.19, 0.41], 0.018, { color: c, sides: 4, tile: 'steel' });
  const head = face({ skin: A.skin, shade: A.skinDark, w: 0.15, nose: [0.075, 0.08, 0.09], hair: A.beard });
  // a moustache you could lag a pipe with
  for (const k of [-1, 1]) loft(head, [{ y: 0.0, x: 0.03 * k, z: 0.165, rx: 0.035, f: 0.03, color: A.beard }, { y: 0.03, x: 0.075 * k, z: 0.15, rx: 0.055, f: 0.04, color: 0xd8d4ce }, { y: 0.075, x: 0.03 * k, z: 0.16, rx: 0.04, f: 0.035, color: A.beard }], { sides: 5, tile: 'fur', smooth: true, capStart: true, capEnd: true });
  for (const k of [-1, 1]) head.tube([[0.1 * k, 0.03, 0.145], [0.16 * k, 0.025, 0.12], [0.21 * k, 0.06, 0.08]], (q) => 0.034 * (1 - q * 0.7), { color: A.beard, sides: 4, steps: 2, tile: 'fur' });
  // knitted cap with goggles pushed up on it
  loft(head, [{ y: 0.185, rx: 0.168, color: 0x3a2028 }, { y: 0.23, rx: 0.172, color: 0x7a4454 }, { y: 0.235, rx: 0.16, color: A.cap }, { y: 0.34, rx: 0.13, color: A.cap }, { y: 0.375, rx: 0.06, color: 0x7a4454 }], { sides: 8, tile: 'knit', round: 3, along: 2, smooth: true, capEnd: true });
  for (const k of [-1, 1]) head.cyl(0.05, 0.055, 0.045, { at: [0.06 * k, 0.285, 0.148], rot: [Math.PI / 2 - 0.35, 0, 0], sides: 7, color: A.iron, tile: 'steel' }).cyl(0.038, 0.038, 0.01, { at: [0.06 * k, 0.293, 0.17], rot: [Math.PI / 2 - 0.35, 0, 0], sides: 7, color: 0xe8b058, tile: 'plain', glow: 0.35 });
  const sleeve = (k: number): Shape => loft(new Shape(), [{ y: 0.08, rx: 0.08, x: -0.05 * k, color: A.suit }, { y: 0.0, rx: 0.13, color: A.suit }, { y: -0.2, rx: 0.115, color: A.suit }, { y: -0.27, rx: 0.12, color: A.suitDark }], { sides: 7, tile: 'canvas', round: 3, along: 2, smooth: true, capStart: true, capEnd: true });
  const hand = (k: number): Shape => loft(lagging(new Shape(), k > 0 ? [[-0.12, 0.02, 0.1, 0.106, A.foil, A.foilDark]] : [[-0.13, -0.03, 0.098, 0.104, A.sack, A.sackDark], [-0.03, 0.03, 0.104, 0.1, A.felt, A.feltDark]], 7, [k > 0 ? 'steel' : 'canvas', 'knit']), [{ y: -0.1, rx: 0.115, color: 0x8a6450 }, { y: -0.2, rx: 0.075, color: A.glove }, { y: -0.27, rx: 0.1, f: 0.08, color: 0x7e5a46 }, { y: -0.36, rx: 0.06, f: 0.05, color: 0x4a342c }], { sides: 6, tile: 'leather', smooth: true, capStart: true, capEnd: true });
  const parts: Record<Part, PartDef> = {
    root: {},
    hips: { parent: 'root', at: [0, hip, 0], shape: hips },
    body: { parent: 'hips', at: [0, 0.1, 0], shape: body },
    head: { parent: 'body', at: [0, 0.71, 0.09], shape: head },
    eyes: { parent: 'head', at: [0, 0.155, 0], shape: eyes(0.058, 0.148, 0.036) },
    brow: { parent: 'head', at: [0, 0.192, 0], shape: brows(0.06, 0.16, A.beard, 0.075, 0.03) },
    armL: { parent: 'body', at: [0.42, 0.5, 0], shape: sleeve(1) },
    handL: { parent: 'armL', at: [0, -0.28, 0], shape: hand(1) },
    armR: { parent: 'body', at: [-0.42, 0.5, 0], shape: sleeve(-1) },
    handR: { parent: 'armR', at: [0, -0.28, 0], shape: hand(-1) },
    legL: { parent: 'root', at: [0.16, hip, 0], shape: leg(0.12, A.trouser, 0x33303c) },
    legR: { parent: 'root', at: [-0.16, hip, 0], shape: leg(0.12, A.trouser, 0x33303c) },
    footL: { parent: 'root', at: [0.16, 0.07, 0], shape: foot(0.115, 0.36, 0.13, 0x4c3c38, 0x241e22) },
    footR: { parent: 'root', at: [-0.16, 0.07, 0], shape: foot(0.115, 0.36, 0.13, 0x4c3c38, 0x241e22) },
    held: { parent: 'handR', at: [0, -0.34, 0.06], shape: valve(0.15) },
    x0: { parent: 'body', at: [0, 0.36, -0.54], shape: valve(0.27) },
    x1: { parent: 'body', at: [0.1, 0.406, 0.444], rot: [-0.12, 0, 0], shape: new Shape().box(0.014, 0.08, 0.008, { at: [0, 0.03, 0], color: A.red, tile: 'plain' }) },
    x2: { parent: 'root' },
    x3: { parent: 'root' },
    x4: { parent: 'root' },
    x5: { parent: 'root' },
  };
  return { model: rigModel(parts), hip, gap: 0.16, step: 0.24, lift: 0.07 };
}

// ───────────────────────────── Pim: mostly coat, and the coat is mostly pigeons ─────────────────────────────

const P = { coat: 0x76719e, dark: 0x4a4670, light: 0x9a95bc, scarf: 0xcf8f92, scarfDark: 0x9c5c66, skin: 0x6e4634, skinDark: 0x4a2e26, hair: 0x2c2230, boot: 0x3a3448 };
const PLUMES: readonly (readonly [number, number, number])[] = [[0x8c90ac, 0x5a5c78, 0x7a6a98], [0xb8b4bc, 0x807c8c, 0x8c7ca4], [0xe0dcdc, 0xa8a2ac, 0xd0c8d0], [0x6c6e88, 0x44465c, 0x6a5c88]];

/** Sitting pigeon, feet at the origin. `half` is one looking out of a pocket. */
const sitting = (c: number, half = false): Shape => new Shape().add(pigeon(c, half), { scale: half ? 1.35 : 1.3, at: [0, half ? -0.05 : 0, 0] });
function pigeon(c: number, half: boolean): Shape {
  const [body, wing, neck] = PLUMES[c % PLUMES.length];
  const s = new Shape();
  if (!half) {
    loft(s, [{ y: 0.0, rx: 0.045, z: 0.01, color: wing }, { y: 0.05, rx: 0.08, f: 0.08, b: 0.12, color: body }, { y: 0.11, rx: 0.07, f: 0.075, b: 0.08, z: 0.01, color: body }, { y: 0.15, rx: 0.036, z: 0.04, color: neck }], { sides: 6, tile: 'feather', smooth: true, capStart: true, capEnd: true });
    s.quad([-0.045, 0.075, -0.1], [0.045, 0.075, -0.1], [0.05, 0.03, -0.22], [-0.05, 0.03, -0.22], { color: wing, tile: 'feather' }).quad([-0.05, 0.03, -0.22], [0.05, 0.03, -0.22], [0.045, 0.055, -0.1], [-0.045, 0.055, -0.1], { color: wing, tile: 'feather' });
    for (const k of [-1, 1]) s.box(0.02, 0.07, 0.17, { at: [0.075 * k, 0.075, -0.04], rot: [0.25, 0, 0.2 * k], color: wing, tile: 'feather' });
  } else s.cyl(0.035, 0.05, 0.08, { at: [0, 0.11, 0.04], sides: 5, color: neck, tile: 'feather' });
  s.ball(0.046, { at: [0, 0.185, 0.055], color: body, tile: 'feather', seg: 6 });
  s.cone(0.016, 0.045, { at: [0, 0.18, 0.108], rot: [Math.PI / 2, 0, 0], color: 0xe0a880, sides: 4 });
  for (const k of [-1, 1]) s.box(0.012, 0.016, 0.016, { at: [0.038 * k, 0.195, 0.075], color: 0xe8803c, tile: 'plain' });
  return s;
}
/** One on its way. */
function flying(): Shape {
  const s = new Shape();
  loft(s, [{ y: 0, rx: 0.02, color: PLUMES[0][1] }, { y: 0.1, rx: 0.085, color: PLUMES[0][0] }, { y: 0.24, rx: 0.08, color: 0xb0b4cc }, { y: 0.31, rx: 0.045, color: PLUMES[0][2] }, { y: 0.38, rx: 0.05, color: PLUMES[0][0] }], { sides: 6, tile: 'feather', smooth: true, capEnd: true });
  s.cone(0.02, 0.06, { at: [0, 0.42, 0], color: 0xe0a880, sides: 4 });
  const out = new Shape().add(s, { at: [0, 0, -0.2], rot: [Math.PI / 2, 0, 0] });
  for (const k of [-1, 1]) {
    const w: V3[] = [[0.05 * k, 0.03, 0.08], [0.36 * k, 0.2, 0.06], [0.52 * k, 0.12, -0.12], [0.06 * k, 0.03, -0.12]];
    out.quad(w[0], w[1], w[2], w[3], { color: 0xe4e6f0, tile: 'feather' }).quad(w[3], w[2], w[1], w[0], { color: 0xb8bcd0, tile: 'feather' });
  }
  return out.quad([-0.04, 0.0, -0.16], [0.04, 0.0, -0.16], [0.11, 0.0, -0.34], [-0.11, 0.0, -0.34], { color: PLUMES[0][1], tile: 'feather' }).quad([-0.11, 0.0, -0.34], [0.11, 0.0, -0.34], [0.04, 0.0, -0.16], [-0.04, 0.0, -0.16], { color: PLUMES[0][1], tile: 'feather' });
}
function pim(): Folk {
  const hip = 0.82;
  const skirt = new Shape();
  loft(skirt, [{ y: 0.1, rx: 0.2, f: 0.16, color: P.dark }, { y: -0.12, rx: 0.27, f: 0.23, color: P.coat }, { y: -0.44, rx: 0.36, f: 0.32, color: P.coat }, { y: -0.56, rx: 0.385, f: 0.345, color: P.dark }, { y: -0.42, rx: 0.28, color: 0x201c30 }], { sides: 9, tile: 'canvas', round: 5, along: 2, smooth: true, shape: (a, j) => (j > 1 && j < 4 ? 1 + 0.06 * Math.sin(a * 4 + 0.6) : 1) });
  for (const [x, y, z, r] of [[0.19, -0.2, 0.17, 0.75], [-0.2, -0.3, 0.2, -0.75], [0.02, -0.22, -0.245, Math.PI]] as const) skirt.add(new Shape().box(0.17, 0.15, 0.05, { color: P.dark, tile: 'canvas', uv: 3 }).box(0.185, 0.03, 0.06, { at: [0, 0.07, 0.004], color: P.light, tile: 'canvas' }), { at: [x, y, z], rot: [-0.15, r, 0] });
  // two who don't like to be moved
  skirt.add(sitting(2, true), { at: [0.2, -0.29, 0.185], rot: [0, 0.9, 0] }).add(sitting(3, true), { at: [-0.21, -0.39, 0.215], rot: [0, -1.1, 0] });
  const body = new Shape();
  loft(body, [{ y: -0.02, rx: 0.2, f: 0.16, color: P.dark }, { y: 0.16, rx: 0.225, f: 0.175, color: P.coat }, { y: 0.38, rx: 0.24, f: 0.15, b: 0.17, color: P.light }, { y: 0.48, rx: 0.12, f: 0.09, color: P.coat }], { sides: 9, tile: 'canvas', round: 5, along: 2, smooth: true, capEnd: true });
  body.box(0.018, 0.4, 0.02, { at: [0, 0.18, 0.172], color: P.dark, tile: 'plain' });
  for (const k of [-1, 1]) body.box(0.15, 0.13, 0.05, { at: [0.115 * k, 0.2, 0.165], rot: [-0.06, 0.35 * k, 0], color: P.dark, tile: 'canvas', uv: 3 });
  // scarf, wound three times, with a tail
  loft(body, [{ y: 0.41, rx: 0.15, f: 0.15, color: P.scarfDark }, { y: 0.47, rx: 0.172, f: 0.17, color: P.scarf }, { y: 0.55, rx: 0.145, f: 0.145, tilt: 0.02, color: P.scarf }, { y: 0.56, rx: 0.09, color: P.scarfDark }], { sides: 8, tile: 'knit', round: 3, along: 2, smooth: true });
  body.box(0.09, 0.36, 0.03, { at: [-0.09, 0.27, 0.2], rot: [0.08, 0, 0.1], color: P.scarfDark, top: P.scarf, tile: 'knit' });
  const head = face({ skin: P.skin, shade: P.skinDark, w: 0.13, nose: [0.045, 0.06, 0.05], hair: P.hair, long: 1.12 });
  loft(head, [{ y: 0.15, rx: 0.14, f: 0.07, b: 0.17, z: -0.04, color: P.hair }, { y: 0.24, rx: 0.205, f: 0.16, b: 0.23, z: -0.03, color: 0x3c2e40 }, { y: 0.34, rx: 0.195, f: 0.17, b: 0.2, z: -0.02, color: 0x4c3a4e }, { y: 0.41, rx: 0.1, z: -0.02, color: 0x3c2e40 }], { sides: 9, tile: 'fur', round: 3, along: 2, smooth: true, capEnd: true, shape: (a, j) => 1 + 0.07 * Math.sin(a * 4 + j * 2) });
  head.quad([-0.03, 0.05, 0.112], [0.035, 0.056, 0.112], [0.028, 0.068, 0.116], [-0.026, 0.06, 0.116], { color: 0x2c1818, tile: 'plain' });
  // sleeves cut for somebody larger, hanging open like wings
  const sleeve = (k: number): Shape => loft(new Shape(), [{ y: 0.05, rx: 0.05, x: -0.04 * k, color: P.light }, { y: -0.02, rx: 0.08, color: P.light }, { y: -0.28, rx: 0.085, f: 0.1, color: P.coat }], { sides: 6, tile: 'canvas', round: 2, along: 2, smooth: true, capStart: true, capEnd: true });
  const hand = (): Shape => {
    const s = loft(new Shape(), [{ y: 0.03, rx: 0.085, f: 0.09, color: P.coat }, { y: -0.2, rx: 0.12, f: 0.14, b: 0.2, color: P.coat }, { y: -0.22, rx: 0.122, f: 0.142, b: 0.205, color: P.dark }, { y: -0.16, rx: 0.06, color: 0x201c30 }], { sides: 7, tile: 'canvas', round: 2, along: 2, smooth: true });
    return loft(s, [{ y: -0.16, rx: 0.035, color: P.skinDark }, { y: -0.27, rx: 0.045, f: 0.035, color: P.skin }, { y: -0.36, rx: 0.028, f: 0.022, color: P.skin }], { sides: 5, tile: 'plain', smooth: true, capEnd: true });
  };
  const parts: Record<Part, PartDef> = {
    root: {},
    hips: { parent: 'root', at: [0, hip, 0], shape: skirt },
    body: { parent: 'hips', at: [0, 0.08, 0], shape: body },
    head: { parent: 'body', at: [0, 0.55, 0.03], shape: head },
    eyes: { parent: 'head', at: [0, 0.185, 0], shape: eyes(0.05, 0.128, 0.05) },
    brow: { parent: 'head', at: [0, 0.236, 0], shape: brows(0.05, 0.13, P.hair, 0.045, 0.014) },
    armL: { parent: 'body', at: [0.25, 0.38, 0], shape: sleeve(1) },
    handL: { parent: 'armL', at: [0, -0.28, 0], shape: hand() },
    armR: { parent: 'body', at: [-0.25, 0.38, 0], shape: sleeve(-1) },
    handR: { parent: 'armR', at: [0, -0.28, 0], shape: hand() },
    legL: { parent: 'root', at: [0.1, hip, 0], shape: leg(0.055, 0x3c3850, 0x2a2638) },
    legR: { parent: 'root', at: [-0.1, hip, 0], shape: leg(0.055, 0x3c3850, 0x2a2638) },
    footL: { parent: 'root', at: [0.1, 0.07, 0], shape: foot(0.075, 0.34, 0.2, P.boot, 0x1c1824) },
    footR: { parent: 'root', at: [-0.1, 0.07, 0], shape: foot(0.075, 0.34, 0.2, P.boot, 0x1c1824) },
    held: { parent: 'handR', at: [0, -0.36, 0.02], shape: sitting(0) },
    // on the head, on each arm, in two pockets, and one who missed the pocket
    x0: { parent: 'head', at: [0.02, 0.405, -0.02], rot: [0, 0.4, 0], shape: sitting(2) },
    x1: { parent: 'body', at: [0.235, 0.42, -0.02], rot: [0, 0.9, 0], shape: sitting(0) },
    x2: { parent: 'body', at: [-0.24, 0.42, -0.02], rot: [0, -0.5, 0], shape: sitting(3) },
    x3: { parent: 'body', at: [0.115, 0.13, 0.15], rot: [0, 0.35, 0], shape: sitting(1, true) },
    x4: { parent: 'body', at: [-0.115, 0.13, 0.15], rot: [0, -0.35, 0], shape: sitting(0, true) },
    x5: { parent: 'hips', at: [0.02, -0.26, -0.25], rot: [0, Math.PI, 0], shape: sitting(1, true) },
  };
  return { model: rigModel(parts), hip, gap: 0.1, step: 0.36, lift: 0.12 };
}

const BUILD: Record<string, () => Folk> = { zora, anton, pim };
const made = new Map<string, Folk>();
export function folk(id: string): Folk {
  const key = BUILD[id] ? id : 'zora';
  let f = made.get(key);
  if (!f) made.set(key, (f = BUILD[key]()));
  return f;
}
/** What each of them throws, on its own. */
export const missile = (id: string): Shape => (id === 'pim' ? flying() : id === 'anton' ? valve(0.24) : jar());
