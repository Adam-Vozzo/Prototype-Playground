/**
 * The Fitter's body. A municipal lift mechanic, mostly replaced: a caged inspection lamp hung forward on a gooseneck, a
 * quilted jacket gone soft with age, one thin mechanical arm, one stump with a bracket for whatever bolts on, one good leg.
 *
 * Joints sit where hero/frame.ts says. `hips` is the pelvis, `body` the ribcage above the belt, `skirt` the jacket below
 * it. The neck is four stiff links; `head` pivots at the bracket on the back of the lamp, so the lamp hangs and nods.
 */
import { Shape } from '../look/mesh';
import { rigModel } from '../look/rig';
import { FRAME as F } from './frame';
import { loft } from './sculpt';

export const HUE = {
  coat: 0xb05a2a,
  faded: 0xbd7444,
  bleached: 0xc08e62,
  deep: 0x86411f,
  hem: 0x55291a,
  collar: 0x6f3420,
  fleece: 0xb8a684,
  plum: 0x36314f,
  plumDark: 0x211e33,
  steel: 0xa3a49e,
  dull: 0x6a6b70,
  iron: 0x2a282f,
  rust: 0x7c4a34,
  leather: 0x3b2925,
  hazard: 0xe2ae1c,
  paper: 0xe4d9bd,
  hot: 0xfff6d6,
  amber: 0xf09a35,
  ember: 0x9a4d1c,
};
const H = HUE;

/** The lamp, measured from its pivot: base of the glass and the axis. */
export const LAMP = { y: -0.25, z: 0.205, r: 0.17 };
/** Rest path of the gooseneck in the body: height, depth. */
const NECK = [
  [0.65, -0.1],
  [0.8, -0.165],
  [0.945, -0.145],
  [1.01, -0.025],
  [0.965, 0.1],
] as const;
const seg = NECK.slice(1).map(([y, z], i) => {
  const dy = y - NECK[i][0];
  const dz = z - NECK[i][1];
  return { len: Math.hypot(dy, dz), rot: Math.atan2(dz, dy) };
});

const wear = [1, 1.1, 0.88, 1.04, 0.92, 1.06, 0.86, 1.02, 0.9, 1.08];
const D = Math.PI / 180;

function chest(): Shape {
  const s = new Shape();
  // quilted body: pouches over the belt in front, rounds up into a stoop behind
  loft(
    s,
    [
      { y: 0.07, rx: 0.262, f: 0.18, b: 0.125, sq: 0.84, color: H.hem },
      { y: 0.15, rx: 0.29, f: 0.222, b: 0.142, sq: 0.84, color: H.deep },
      { y: 0.27, rx: 0.314, f: 0.215, b: 0.212, sq: 0.84, color: H.coat },
      { y: 0.42, rx: 0.335, f: 0.158, b: 0.282, tilt: 0.02, sq: 0.84, color: H.coat },
    ],
    { sides: 10, round: 5, along: 1, smooth: true, panel: (i) => wear[i] },
  );
  // canvas yoke, bleached by forty years of stairwell windows
  loft(
    s,
    [
      { y: 0.39, rx: 0.346, f: 0.176, b: 0.288, tilt: 0.02, color: H.deep },
      { y: 0.515, rx: 0.35, f: 0.116, b: 0.302, z: -0.01, tilt: 0.05, side: -0.012, color: H.faded },
      { y: 0.62, rx: 0.25, f: 0.07, b: 0.232, z: -0.04, tilt: 0.06, side: -0.03, color: H.bleached },
      { y: 0.665, rx: 0.13, f: 0.05, b: 0.14, z: -0.065, tilt: 0.045, color: H.hem },
    ],
    { sides: 10, tile: 'canvas', round: 6, along: 3, smooth: true, panel: (i) => 0.5 + wear[(i + 3) % 10] * 0.5 },
  );
  // front flap, done up crooked
  const flap: [number, number][] = [[0.08, 0.19], [0.155, 0.228], [0.26, 0.226], [0.4, 0.18], [0.48, 0.118], [0.555, 0.058]];
  for (let i = 0; i < flap.length - 1; i++) {
    const [y0, z0] = flap[i];
    const [y1, z1] = flap[i + 1];
    const x0 = 0.07 - i * 0.008;
    const x1 = 0.062 - i * 0.008;
    s.quad([-0.025, y0, z0], [x0, y0, z0 - 0.004], [x1, y1, z1 - 0.004], [-0.025, y1, z1], { color: i ? H.faded : H.deep, tile: 'canvas', uv: 3 });
    s.quad([x0, y0, z0 - 0.004], [x0 + 0.012, y0, z0 - 0.03], [x1 + 0.012, y1, z1 - 0.03], [x1, y1, z1 - 0.004], { color: H.hem, tile: 'plain' });
  }
  for (const [y, z] of [[0.19, 0.235], [0.305, 0.219], [0.415, 0.172]]) s.quad([-0.012, y - 0.012, z], [0.042, y + 0.004, z], [0.04, y + 0.026, z - 0.004], [-0.014, y + 0.01, z - 0.004], { color: H.fleece, tile: 'plain' });
  // his left breast pocket with the flap down, and a patch over a hole in the back
  s.quad([0.1, 0.235, 0.215], [0.225, 0.235, 0.165], [0.225, 0.35, 0.148], [0.1, 0.35, 0.194], { color: H.deep, tile: 'canvas', uv: 3 });
  s.quad([0.088, 0.312, 0.222], [0.236, 0.302, 0.168], [0.236, 0.36, 0.142], [0.09, 0.368, 0.19], { color: H.collar, tile: 'canvas', uv: 3 });
  s.quad([0.0, 0.16, -0.158], [-0.155, 0.17, -0.136], [-0.15, 0.3, -0.224], [-0.01, 0.29, -0.236], { color: H.plum, tile: 'canvas', uv: 3 });
  // belt: he has lost weight since it was issued
  loft(s, [{ y: 0.03, rx: 0.29, f: 0.206, b: 0.17, sq: 0.8, color: H.leather }, { y: 0.115, rx: 0.29, f: 0.214, b: 0.158, sq: 0.8, color: 0x5a433a }], { sides: 10, tile: 'webbing', round: 4, along: 4, smooth: true });
  s.box(0.1, 0.105, 0.02, { at: [-0.075, 0.075, 0.2], rot: [0, -0.2, 0], color: H.steel, tile: 'steel' });
  // pressed steel over the left shoulder, for the gun's swivel, on a leather pad with a strap to hold it
  const plate = new Shape();
  loft(plate, [{ y: -0.055, rx: 0.17, f: 0.15, b: 0.155, color: 0x3c2822 }, { y: 0.012, rx: 0.15, f: 0.132, b: 0.136, color: H.leather }], { sides: 8, tile: 'leather', round: 2, along: 3, smooth: true });
  loft(plate, [{ y: 0.004, rx: 0.142, f: 0.124, b: 0.128, color: H.iron }, { y: 0.028, rx: 0.144, f: 0.126, b: 0.13, color: 0xa09f98 }, { y: 0.062, rx: 0.105, f: 0.092, b: 0.094, color: H.dull }, { y: 0.078, rx: 0.045, color: 0x8b8a84 }], { sides: 8, tile: 'steel', smooth: false, capEnd: true });
  s.add(plate, { at: [0.31, 0.578, -0.025], rot: [0.06, 0, -0.42] });
  s.quad([0.2, 0.56, 0.098], [0.262, 0.545, 0.092], [0.3, 0.4, 0.13], [0.24, 0.4, 0.164], { color: H.leather, tile: 'webbing', uv: 2 });
  s.cyl(0.042, 0.05, 0.05, { at: [0.325, 0.655, -0.022], rot: [0.06, 0, -0.42], sides: 6, color: H.iron, tile: 'steel' });
  return s;
}

function collar(): Shape {
  const s = new Shape();
  // stands up at the back, one side given up
  const flop = (a: number, j: number) => 1 + (j === 1 || j === 2 ? 0.07 * Math.sin(a + 0.5) : 0);
  loft(
    s,
    [
      { y: 0.61, rx: 0.185, f: 0.13, b: 0.185, z: -0.045, tilt: 0.02, color: H.hem },
      { y: 0.735, rx: 0.222, f: 0.165, b: 0.215, z: -0.05, tilt: 0.045, color: H.collar },
    ],
    { sides: 9, from: 40 * D, to: 320 * D, tile: 'knit', smooth: true, round: 2, along: 2, shape: flop },
  );
  loft(
    s,
    [
      { y: 0.733, rx: 0.224, f: 0.167, b: 0.217, z: -0.05, tilt: 0.045, color: H.fleece },
      { y: 0.772, rx: 0.206, f: 0.15, b: 0.197, z: -0.05, tilt: 0.05, color: 0xcbb994 },
      { y: 0.66, rx: 0.12, f: 0.08, b: 0.125, z: -0.06, tilt: 0.03, color: 0x5a4a3c },
    ],
    { sides: 9, from: 40 * D, to: 320 * D, tile: 'grime', smooth: true, round: 2, along: 2, outer: 0, shape: (a) => flop(a, 1) },
  );
  return s;
}

function skirt(): Shape {
  const s = new Shape();
  loft(
    s,
    [
      { y: 0.095, rx: 0.268, f: 0.19, b: 0.145, tilt: 0.045, sq: 0.74, color: H.hem },
      { y: -0.01, rx: 0.302, f: 0.236, b: 0.212, tilt: 0.02, sq: 0.74, color: H.coat },
      { y: -0.115, rx: 0.318, f: 0.258, b: 0.262, tilt: 0.045, sq: 0.74, color: H.deep },
      { y: -0.15, rx: 0.32, f: 0.258, b: 0.272, tilt: 0.05, sq: 0.74, color: H.hem },
      { y: -0.09, rx: 0.25, f: 0.2, b: 0.2, tilt: 0.04, sq: 0.74, color: 0x2c1814 },
    ],
    { sides: 10, tile: 'canvas', round: 6, along: 3, smooth: true, panel: (i, j) => (j < 2 ? wear[(i + 5) % 10] : 1), shape: (a, j) => (j > 1 && j < 4 ? 1 + 0.03 * Math.sin(a * 3 + 1) : 1) },
  );
  for (const k of [-1, 1]) s.add(new Shape().quad([-0.075, -0.035, 0.028], [0.075, -0.035, 0.028], [0.072, 0.03, 0], [-0.072, 0.03, 0], { color: H.collar, tile: 'canvas', uv: 3 }), { at: [0.185 * k, -0.022, 0.214], rot: [-0.1, 0.42 * k, 0.08 * k] });
  return s;
}

function hips(): Shape {
  const s = new Shape();
  loft(s, [{ y: -0.12, rx: 0.15, f: 0.12, b: 0.13, color: H.plumDark }, { y: 0.0, rx: 0.23, f: 0.15, b: 0.16, color: H.plum }], { sides: 6, capStart: true });
  return s;
}

function link(len: number, i: number): Shape {
  const s = new Shape();
  loft(s, [{ y: -0.022, rx: 0.036, color: H.iron }, { y: len * 0.36, rx: 0.051, color: H.dull }, { y: len + 0.022, rx: 0.038, color: H.iron }], { sides: 5, tile: 'steel', smooth: false });
  if (!i) s.cyl(0.07, 0.09, 0.05, { at: [0, 0.0, 0], sides: 5, open: true, color: H.dull, tile: 'steel' });
  return s;
}

const L = (y: number) => LAMP.y + y;
/** A bar of the cage standing off the glass at an angle, bowed out by `bow`. */
function bar(s: Shape, deg: number, bow: number, w: number, color: number, plain = false): void {
  const a = deg * D;
  const at = (r: number, y: number, side: number): [number, number, number] => [Math.sin(a) * r + Math.cos(a) * side, L(y), LAMP.z + Math.cos(a) * r - Math.sin(a) * side];
  const pts: [number, number][] = [[0.2, 0.02], [0.206 + bow, 0.13], [0.19, 0.29]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [r0, y0] = pts[i];
    const [r1, y1] = pts[i + 1];
    if (plain) {
      s.quad(at(r0 - 0.012, y0, -w), at(r0, y0, 0), at(r1, y1, 0), at(r1 - 0.012, y1, -w), { color, tile: 'steel' });
      s.quad(at(r0, y0, 0), at(r0 - 0.012, y0, w), at(r1 - 0.012, y1, w), at(r1, y1, 0), { color, tile: 'steel' });
      continue;
    }
    s.quad(at(r0, y0, -w), at(r0, y0, w), at(r1, y1, w), at(r1, y1, -w), { color, tile: 'steel' });
    s.quad(at(r0, y0, w), at(r0 - 0.022, y0, w), at(r1 - 0.022, y1, w), at(r1, y1, w), { color: H.dull, tile: 'steel' });
    s.quad(at(r0 - 0.022, y0, -w), at(r0, y0, -w), at(r1, y1, -w), at(r1 - 0.022, y1, -w), { color: H.dull, tile: 'steel' });
  }
}

function head(): Shape {
  const s = new Shape();
  const z = LAMP.z;
  // fitting under the glass
  loft(s, [{ y: L(-0.06), rx: 0.1, z, color: H.iron }, { y: L(-0.018), rx: 0.192, z, color: 0x85867f }, { y: L(0.03), rx: 0.204, z, color: H.steel }, { y: L(0.044), rx: 0.17, z, color: H.dull }], { sides: 8, tile: 'steel', smooth: false, capStart: true });
  // cage: the front bar is his nose
  bar(s, 0, 0.036, 0.016, H.steel);
  for (const a of [58, 116]) for (const k of [-1, 1]) bar(s, a * k, 0.012, 0.014, 0x85867f, true);
  // the strap behind, with the bracket the neck holds: narrow, so he's lit from the back too
  bar(s, 180, 0, 0.03, H.dull, false);
  s.box(0.09, 0.12, 0.05, { at: [0, -0.01, -0.012], color: H.iron, tile: 'steel' });
  return s;
}

/** The dish the light stands in, and the far wall of the jar inside and out. Drawn twice: lit, and dead for when he goes down. */
function glass(lit: boolean): Shape {
  const s = new Shape();
  const g = lit ? 1 : 0;
  const c = lit ? { dish: 0xb85c1c, well: 0xe8922e, low: 0xd07a28, mid: 0xe08c30, high: H.ember, out: 0xe6842a } : { dish: 0x33262a, well: 0x7a3a1c, low: 0x3a2c30, mid: 0x4a3a3c, high: 0x2a2226, out: 0x55474a };
  loft(s, [{ y: 0.042, rx: 0.172, color: c.dish }, { y: 0.05, rx: 0.07, color: c.well }], { sides: 6, tile: 'plain', glow: g, capEnd: true });
  const wall = { sides: 6, from: 78 * D, to: 282 * D, tile: 'plain', smooth: true } as const;
  loft(s, [{ y: 0.04, rx: 0.168, color: c.low }, { y: 0.16, rx: 0.168, color: c.mid }, { y: 0.29, rx: 0.168, color: c.high }], { ...wall, glow: g * 0.95, inside: true });
  loft(s, [{ y: 0.04, rx: 0.172, color: c.out }, { y: 0.29, rx: 0.172, color: lit ? 0xdc7a20 : c.high }], { ...wall, glow: g });
  // the glass dome on top: from the stairs above, this is what he looks like
  loft(s, [{ y: 0.292, rx: 0.182, color: lit ? 0xc75a14 : 0x4a3a3c }, { y: 0.336, rx: 0.142, color: lit ? 0xe07820 : 0x55474a }, { y: 0.364, rx: 0.05, color: lit ? 0xfcb454 : 0x3a2c30 }], { sides: 10, tile: 'plain', smooth: true, glow: g });
  return s;
}

/** An iron rim two centimetres proud of the jar, ribs over the dome, and the crown the hook screws into. */
function hood(): Shape {
  const s = new Shape();
  loft(s, [{ y: 0.272, rx: 0.17, color: H.iron }, { y: 0.274, rx: 0.19, color: H.iron }, { y: 0.298, rx: 0.192, color: 0x4a464e }, { y: 0.302, rx: 0.172, color: H.iron }], { sides: 10, tile: 'steel', smooth: false });
  const w = 0.006;
  for (let i = 0; i < 4; i++) {
    const a = (i * 90 + 45) * D;
    const at = (r: number, y: number, k: number): [number, number, number] => [Math.sin(a) * r + Math.cos(a) * k, y, Math.cos(a) * r - Math.sin(a) * k];
    s.quad(at(0.182, 0.302, -w), at(0.182, 0.302, w), at(0.145, 0.342, w), at(0.145, 0.342, -w), { color: H.iron, tile: 'plain' });
    s.quad(at(0.145, 0.342, -w), at(0.145, 0.342, w), at(0.036, 0.372, w), at(0.036, 0.372, -w), { color: H.iron, tile: 'plain' });
  }
  loft(s, [{ y: 0.358, rx: 0.044, color: H.iron }, { y: 0.376, rx: 0.042, color: H.dull }, { y: 0.386, rx: 0.026, color: H.iron }], { sides: 6, tile: 'steel', smooth: false, capEnd: true });
  return s;
}

function lid(k: number): Shape {
  const s = new Shape();
  const [from, to] = k > 0 ? [3 * D, 62 * D] : [-62 * D, -3 * D];
  loft(s, [{ y: 0, rx: 0.186, color: 0x1d1a20 }, { y: -0.09, rx: 0.19, color: 0x3a363e }, { y: -0.1, rx: 0.196, color: H.dull }], { sides: 3, from, to, tile: 'plain', smooth: false });
  return s;
}

/** Two hot loops of one filament. They look about. */
function wick(): Shape {
  const s = new Shape();
  for (const k of [-1, 1]) {
    loft(s, [{ y: 0.062, rx: 0.02, f: 0.014, x: 0.074 * k, color: 0xffa030 }, { y: 0.088, rx: 0.036, f: 0.024, x: 0.077 * k, color: 0xffe9a8 }, { y: 0.15, rx: 0.037, f: 0.024, x: 0.077 * k, color: 0xffffff }, { y: 0.183, rx: 0.018, f: 0.012, x: 0.074 * k, color: 0xffc050 }], { sides: 6, tile: 'plain', glow: 1 });
    s.quad([0.07 * k - 0.007, -0.0, -0.03], [0.07 * k + 0.007, 0.0, -0.03], [0.074 * k + 0.007, 0.07, 0.004], [0.074 * k - 0.007, 0.07, 0.004], { color: H.iron, tile: 'plain' });
  }
  // the wire between them
  s.quad([-0.07, 0.166, -0.004], [0.07, 0.166, -0.004], [0.07, 0.178, -0.004], [-0.07, 0.178, -0.004], { color: 0xfff0c0, tile: 'plain', glow: 1 });
  return s;
}

function hook(): Shape {
  const s = new Shape();
  s.cyl(0.022, 0.036, 0.04, { at: [0, 0.015, 0], sides: 5, open: true, color: H.steel, tile: 'steel' });
  s.tube([[0, 0.03, 0], [0, 0.085, 0], [0.05, 0.13, 0], [0.01, 0.18, 0], [-0.05, 0.16, 0]], 0.016, { sides: 3, steps: 5, color: H.steel, tile: 'steel' });
  return s;
}

function sleeveR(): Shape {
  const s = new Shape();
  loft(
    s,
    [
      { y: 0.0, rx: 0.088, x: 0.01, color: H.coat },
      { y: -0.09, rx: 0.094, f: 0.102, color: H.coat },
      { y: -0.2, rx: 0.088, color: H.deep },
    ],
    { sides: 6, round: 2, smooth: true, panel: (i) => wear[i + 2] },
  );
  loft(s, [{ y: 0.08, rx: 0.04, x: 0.085, color: H.bleached }, { y: 0.035, rx: 0.078, x: 0.035, color: H.bleached }, { y: -0.02, rx: 0.097, x: 0.004, color: H.faded }], { sides: 6, tile: 'canvas', round: 2, along: 3, smooth: true });
  loft(s, [{ y: -0.195, rx: 0.108, color: H.fleece }, { y: -0.27, rx: 0.102, color: 0x9a8868 }, { y: -0.262, rx: 0.05, color: 0x2c1814 }], { sides: 6, tile: 'grime', round: 2, along: 2, smooth: true });
  s.quad([-0.02, -0.18, -0.098], [-0.09, -0.18, -0.045], [-0.1, -0.07, -0.05], [-0.025, -0.07, -0.108], { color: H.plum, tile: 'canvas' });
  return s;
}
function foreR(): Shape {
  const s = new Shape();
  loft(s, [{ y: 0.045, rx: 0.03, color: H.dull }, { y: 0.01, rx: 0.052, color: H.steel }, { y: -0.045, rx: 0.028, color: H.iron }], { sides: 5, tile: 'steel', smooth: false });
  s.cyl(0.024, 0.024, 0.2, { at: [0.012, -0.13, 0], sides: 4, open: true, color: H.steel, tile: 'steel' });
  s.cyl(0.014, 0.014, 0.18, { at: [-0.034, -0.11, 0.0], sides: 3, open: true, color: H.rust, tile: 'steel' });
  // work glove, closed
  loft(s, [{ y: -0.185, rx: 0.066, color: H.fleece }, { y: -0.222, rx: 0.05, color: H.leather }, { y: -0.3, rx: 0.064, f: 0.076, z: 0.012, color: 0x7a5646 }, { y: -0.365, rx: 0.038, f: 0.045, z: 0.01, color: 0x4a342c }], { sides: 6, tile: 'leather', smooth: true, capStart: true, capEnd: true });
  s.box(0.034, 0.07, 0.04, { at: [0.05, -0.285, 0.055], rot: [0.5, 0, -0.35], color: 0x6a4a3c, tile: 'leather' });
  return s;
}
function sleeveL(): Shape {
  const s = new Shape();
  loft(
    s,
    [
      { y: 0.0, rx: 0.1, x: -0.012, color: H.coat },
      { y: -0.1, rx: 0.112, color: H.coat },
      { y: -0.21, rx: 0.104, color: H.deep },
    ],
    { sides: 6, round: 2, smooth: true, panel: (i) => wear[i] },
  );
  loft(s, [{ y: 0.07, rx: 0.05, x: -0.08, color: H.bleached }, { y: 0.03, rx: 0.088, x: -0.035, color: H.bleached }, { y: -0.025, rx: 0.11, x: -0.006, color: H.faded }], { sides: 6, tile: 'canvas', round: 2, along: 3, smooth: true });
  // the coupling: anything fits
  loft(s, [{ y: -0.215, rx: 0.09, color: H.hazard }, { y: -0.266, rx: 0.094, color: H.hazard }, { y: -0.305, rx: 0.05, color: H.dull }], { sides: 6, tile: 'steel', smooth: false, capEnd: true });
  s.box(0.2, 0.075, 0.045, { at: [0, -0.272, 0], color: H.steel, tile: 'steel' });
  return s;
}

function thighR(): Shape {
  const s = new Shape();
  loft(s, [{ y: 0.05, rx: 0.1, x: 0.02, color: H.plumDark }, { y: -0.14, rx: 0.108, f: 0.108, x: 0.012, color: H.plum }, { y: -0.36, rx: 0.1, color: H.plumDark }], { sides: 6, round: 2, smooth: true });
  s.quad([-0.055, -0.345, 0.104], [0.06, -0.345, 0.104], [0.06, -0.25, 0.108], [-0.055, -0.25, 0.108], { color: 0x5a5474, tile: 'canvas' });
  return s;
}
function shinR(): Shape {
  const s = new Shape();
  loft(s, [{ y: 0.05, rx: 0.08, color: H.plumDark }, { y: -0.03, rx: 0.112, f: 0.098, b: 0.12, color: H.plum }, { y: -0.115, rx: 0.07, f: 0.042, b: 0.085, color: H.plumDark }], { sides: 6, round: 2, smooth: true, capEnd: true });
  return s;
}
function thighL(): Shape {
  const s = new Shape();
  loft(s, [{ y: 0.05, rx: 0.1, color: H.plumDark }, { y: -0.09, rx: 0.108, color: H.plum }, { y: -0.13, rx: 0.088, color: H.rust }, { y: -0.18, rx: 0.045, color: H.dull }], { sides: 6, round: 2, smooth: true });
  s.cyl(0.03, 0.03, 0.17, { at: [0, -0.25, 0], sides: 5, open: true, color: H.steel, tile: 'steel' });
  s.cyl(0.046, 0.046, 0.11, { at: [0, -0.35, 0], rot: [0, 0, Math.PI / 2], sides: 5, open: true, color: H.dull, tile: 'steel' });
  return s;
}
function shinL(): Shape {
  const s = new Shape();
  for (const k of [-1, 1]) s.cyl(0.017, 0.017, 0.26, { at: [0.033 * k, -0.12, 0], sides: 3, open: true, color: H.steel, tile: 'steel' });
  s.cyl(0.03, 0.03, 0.11, { at: [0, -0.13, 0], sides: 4, open: true, color: H.rust, tile: 'steel' });
  return s;
}

function tag(): Shape {
  const s = new Shape();
  s.card(0.012, 0.06, { at: [0, -0.02, 0], color: H.leather, tile: 'plain' });
  s.card(0.12, 0.15, { at: [0, -0.115, 0.002], color: H.paper, tile: 'notice' });
  s.quad([-0.045, -0.165, 0.006], [0.015, -0.175, 0.006], [0.022, -0.135, 0.006], [-0.038, -0.125, 0.006], { color: 0xb0402c, tile: 'plain' });
  return s;
}

/** Soup, still warm. Held by the neck, so it hangs below the fist. */
function flask(): Shape {
  const s = new Shape();
  loft(s, [{ y: -0.05, rx: 0.028, color: H.steel }, { y: 0.02, rx: 0.03, color: H.steel }, { y: 0.05, rx: 0.062, color: 0x4a4660 }, { y: 0.2, rx: 0.062, color: 0x5c5876 }, { y: 0.215, rx: 0.05, color: H.fleece }], { sides: 6, tile: 'enamel', smooth: false, capStart: true, capEnd: true });
  return s;
}

export const fitter = rigModel({
  root: {},
  hips: { parent: 'root', at: [0, F.hipY, 0], shape: hips() },
  skirt: { parent: 'hips', shape: skirt() },
  body: { parent: 'hips', shape: chest() },
  collar: { parent: 'body', shape: collar() },
  tag: { parent: 'body', at: [-0.14, 0.4, 0.195], rot: [-0.05, -0.3, 0.08], shape: tag() },
  neck1: { parent: 'body', at: [0, NECK[0][0], NECK[0][1]], rot: [seg[0].rot, 0, 0], shape: link(seg[0].len, 0) },
  neck2: { parent: 'neck1', at: [0, seg[0].len, 0], rot: [seg[1].rot - seg[0].rot, 0, 0], shape: link(seg[1].len, 1) },
  neck3: { parent: 'neck2', at: [0, seg[1].len, 0], rot: [seg[2].rot - seg[1].rot, 0, 0], shape: link(seg[2].len, 2) },
  neck4: { parent: 'neck3', at: [0, seg[2].len, 0], rot: [seg[3].rot - seg[2].rot, 0, 0], shape: link(seg[3].len, 3) },
  head: { parent: 'neck4', at: [0, seg[3].len, 0], rot: [-seg[3].rot, 0, 0], shape: head() },
  glass: { parent: 'head', at: [0, L(0), LAMP.z], shape: glass(true) },
  dead: { parent: 'head', at: [0, L(0), LAMP.z], shape: glass(false) },
  hood: { parent: 'head', at: [0, L(0), LAMP.z], shape: hood() },
  wick: { parent: 'head', at: [0, L(0), LAMP.z + 0.095], shape: wick() },
  lidL: { parent: 'head', at: [0, L(0.292), LAMP.z], shape: lid(1) },
  lidR: { parent: 'head', at: [0, L(0.292), LAMP.z], shape: lid(-1) },
  hook: { parent: 'head', at: [0, L(0.375), LAMP.z], shape: hook() },
  armR: { parent: 'body', at: [-F.shoulder.x, F.shoulder.y - F.hipY, 0], shape: sleeveR() },
  handR: { parent: 'armR', at: [0, -F.upperArm, 0], shape: foreR() },
  flask: { parent: 'handR', at: [0, -F.foreArm + 0.02, 0.012], shape: flask() },
  armL: { parent: 'body', at: [F.shoulder.x, F.shoulder.y - F.hipY, 0], shape: sleeveL() },
  legR: { parent: 'hips', at: [-F.hipX, 0, 0], shape: thighR() },
  shinR: { parent: 'legR', at: [0, -F.thigh, 0], shape: shinR() },
  legL: { parent: 'hips', at: [F.hipX, 0, 0], shape: thighL() },
  shinL: { parent: 'legL', at: [0, -F.thigh, 0], shape: shinL() },
});
export type FitterNode = keyof typeof fitter.parts & string;

/** His own boots: felt, in rubber overshoes. Origin at the ankle, 0.12 above the floor. */
export function boot(k: number): Shape {
  const s = new Shape();
  const G = -0.12;
  loft(
    s,
    [
      { y: G, rx: 0.118, f: 0.255, b: 0.14, z: 0.02, sq: 0.85, color: 0x17151a },
      { y: G + 0.075, rx: 0.138, f: 0.268, b: 0.15, z: 0.02, sq: 0.85, color: 0x37333d },
      { y: G + 0.085, rx: 0.115, f: 0.235, b: 0.128, z: 0.02, color: 0x37333d },
    ],
    { sides: 8, tile: 'rubber', smooth: true, round: 2, capStart: true },
  );
  loft(
    s,
    [
      { y: G + 0.08, rx: 0.118, f: 0.232, b: 0.13, z: 0.02, color: 0x64564b },
      { y: G + 0.18, rx: 0.108, f: 0.125, b: 0.12, z: 0.005, color: 0x7d6d60 },
      { y: G + 0.33, rx: 0.132, f: 0.13, b: 0.138, tilt: -0.014, color: 0x93836f },
      { y: G + 0.3, rx: 0.08, color: 0x1c181a, tilt: -0.012 },
    ],
    { sides: 8, tile: 'grime', smooth: true, round: 2, capEnd: true },
  );
  s.box(0.03, 0.05, 0.018, { at: [0.116 * k, G + 0.29, 0.03], rot: [0, 1.4 * k, 0], color: H.rust, tile: 'plain' });
  return s;
}

/** His own left hand: a work mitten on the coupling. Origin at the elbow. */
export function mitten(): Shape {
  const s = new Shape();
  loft(s, [{ y: -0.01, rx: 0.07, color: H.dull }, { y: -0.05, rx: 0.075, color: H.dull }, { y: -0.055, rx: 0.1, color: 0x8b7350 }, { y: -0.2, rx: 0.078, color: 0x8b7350 }, { y: -0.31, rx: 0.114, f: 0.084, z: 0.01, color: 0xb59c72 }, { y: -0.42, rx: 0.07, f: 0.05, z: 0.012, color: 0x8b7350 }], { sides: 7, tile: 'canvas', smooth: true, round: 2, along: 2, capEnd: true });
  loft(s, [{ y: -0.25, rx: 0.03, x: -0.075, z: 0.05, color: 0x8b7350 }, { y: -0.31, rx: 0.04, x: -0.108, z: 0.066, color: 0xb59c72 }, { y: -0.36, rx: 0.024, x: -0.112, z: 0.07, color: 0xa48a62 }], { sides: 5, tile: 'canvas', smooth: true, capEnd: true });
  return s;
}
