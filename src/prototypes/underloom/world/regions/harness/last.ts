/** The last offices. Brass where somebody has been listening, felt everywhere else. */
import { beam, deco, k, lampHung, timber, tube, turned, type Kit, type Mason, type P } from './office';

const brass = deco({ tex: 'bellmetal', tint: 0xffb04c, glow: 0.54 });
const bark = deco({ ...timber, tint: 0x613039, glow: 0.12 });
const lining = deco({ tex: 'greyfelt', tint: 0x722642, glow: 0.18 });
const gilt = deco({ tex: 'bellmetal', tint: 0xffd78a, glow: 0.78 });
const soot = deco({ tex: 'iron', tint: 0x31202b });

/** A brass ear turned to the visitor, rolled back round a dark throat. */
function receiver(m: Mason, x: number, y: number, z: number) {
  const path: P[] = [[x + 0.16, y, z], [x - 0.16, y, z], [x - 0.4, y, z], [x - 0.58, y, z], [x - 0.65, y, z]];
  tube(m, path, t => [0.12, 0.12, 0.2, 0.39, 0.4][Math.round(t * 4)], { ...brass, double: true }, { n: 14, caps: false });
  m.bar([x - 0.53, y, z], [x - 0.56, y, z], 0.32, soot, 14);
  m.bar([x - 0.565, y, z], [x - 0.66, y, z], 0.095, gilt, 10);
  m.lamp(x - 0.94, y + 0.26, z, 0xffb239, 3.6, 2.65);
}

export function whispered(m: Mason, r: Kit) {
  r.mark('spawn.ha-17', 0.54, 0.04, 5.4, -2.81);
  // Two listening shells. Only the visitor's side has a draw cord.
  for (const x of [-2.3, 2.3]) {
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.234;
      const end: P = [x + 1.88 * Math.sin(a), 3.32 + 1.68 * Math.cos(a), -0.94];
      const start: P = [x + 0.23 * Math.sin(a), 3.35, -0.93];
      const mid: P = [x + 0.96 * Math.sin(a), 3.42 + 0.8 * Math.cos(a), -0.78];
      tube(m, [start, mid, end], 0.073, i % 2 ? bark : brass, { n: 6 });
    }
    m.bar([x, 3.44, -1.17], [x, 3.44, -0.73], 0.31, brass, 14);
    m.bar([x, 3.44, -0.72], [x, 3.44, -0.7], 0.2, soot, 12);
    for (const s of [-1, 1]) {
      const p = x + s * 1.69;
      m.box(p, 0, -1.02, 0.29, 3.49, 0.22, bark, 'b');
      for (const h of [0.09, 0.38, 2.98, 3.32]) m.box(p, h, -1.02, 0.37, 0.088, 0.25, brass);
    }
  }
  m.bar([-2.78, 3.5, -0.95], [-2.78, 1.44, -0.79], 0.032, gilt, 6);
  turned(m, -2.78, 1.15, -0.79, [[0, 0.13], [0.2, 0.046], [0.27, 0.11], [0.31, 0.03]], 10, brass);
  m.box(2.36, 1.21, -0.81, 2.66, 0.22, 0.17, bark);
  for (const x of [1.26, 3.45]) m.bar([x, 1.32, -0.73], [x, 1.32, -0.64], 0.074, gilt, 8);
  // A worn place for two knees. The aperture and Snell's seat stay put.
  for (const z of [-4.14, -3.62])
    turned(m, -1.12, 0.007, z, [[0, 0.23], [0.023, 0.19]], 12, deco({ tex: 'greyfelt', tint: 0xc67849, glow: 0.38 }));
  for (const z of [-4.56, -3.24]) {
    turned(m, -0.2, 1.55, z, [[0, 0.08], [0.15, 0.123], [0.23, 0.061], [1.28, 0.057], [1.39, 0.106], [1.52, 0.04]], 9, brass);
  }
  m.box(-0.21, 1.604, -3.9, 0.36, 0.075, 1.62, bark);
  m.lamp(0.48, 2.31, -3.51, 0xffdb88, 2.65, 3.7);
  m.lamp(-1.72, 1.28, -3.76, 0xffad66, 3.1, 1.65);
  receiver(m, 5.8, 1.53, 5.61);
  for (const z of [3.24, 5.56]) m.box(6.72, 1, z, 1.73, 1.73, 0.125, bark);
  m.box(6.72, 2.73, 4.4, 1.96, 0.14, 2.6, bark);
  m.box(6.72, 2.87, 4.4, 1.81, 0.053, 2.44, brass);
  m.box(6.73, 1, 4.4, 1.35, 0.074, 2.09, lining);
  // The quiet side has a reader's mat. Leave the page at its old spot.
  k.runner(m, [[-3.6, 0, 4.58], [-3.62, 0, 1.98]], 1.76, { tint: 0x923548 });
  lampHung(m, r, -3.58, 11.42, 3.61, 8.1, { reach: 5.3, power: 2.6 });
}

export function glaziers(m: Mason, r: Kit) {
  r.mark('spawn.ha-16', 12.93, 4.03, -4.45, -1.06);
  r.mark('spawn.ha-17', 0.26, 24.03, -11.38, -1.11);
  // Two crescents of old coloured lights left in the leading.
  const pt = (i: number, d: number): P => {
    const a = i * Math.PI / 26;
    return [-14.16, 14.7 + d * Math.cos(a), d * Math.sin(a)];
  };
  for (const side of [-1, 1]) {
    for (let i = 3; i < 20; i++) {
      const panel = deco({ tint: [0x2a58a5, 0x149690, 0xc43339, 0xef9825, 0x413884][Math.floor(i / 3) % 5], glow: 0.56, double: true });
      for (const d of [7.86, 9.64]) m.bar(pt(side * i, d), pt(side * (i + 1), d), 0.092, soot, 5);
      m.bar(pt(side * i, 7.86), pt(side * i, 9.64), 0.056, brass, 5);
      if (i !== 13 && i !== 7) m.quad(pt(side * i, 7.86), pt(side * i, 9.64), pt(side * (i + 1), 9.64), pt(side * (i + 1), 7.86), panel);
    }
    const a = pt(side * 20, 9.64);
    beam(m, a, [-13.6, 5.3, side * 11.8], 0.19, 0.19, soot);
    m.bar(pt(side * 3, 9.64), [-14.2, 27, side * 3.42], 0.083, brass, 6);
  }
  receiver(m, 14.61, 5.56, 8.37);
  for (let j = 0; j < 9; j++) {
    const x = 12.75 - j * 1.02, z = 6.85 + Math.sin(j * 0.52) * 0.36;
    m.quad([x, 4.046, z], [x - 0.52, 4.05, z + 0.52], [x - 1, 4.05, z], [x - 0.52, 4.05, z - 0.53],
      deco({ tex: 'greyfelt', tint: j % 2 ? 0xe39c44 : 0x4a8bc6, glow: 0.43, double: true }));
  }
  // Shafts from the intact lights spill between the pews and the stair.
  for (const [z, tint] of [[-6.1, 0xd1422f], [-4.9, 0xeb953b], [-2.1, 0x2857ba], [-0.9, 0x308a86]]) {
    for (let i = 0; i < 3; i++) {
      const x = 0.6 + i * 3.83;
      const on = (u: number, v: number): P => [x + u, 4.018, z + (x + u) * 0.31 + v];
      m.quad(on(0, 0), on(0, 1.08), on(3.64, 1.08), on(3.64, 0), deco({ tex: 'plank', tint, glow: 0.49 }));
    }
  }
  m.lamp(-8.3, 6, 3, 0xff9f43, 9, 2.5);
}

/** A line of punched cards hangs behind the listening trumpet. */
export function register(m: Mason, r: Kit) {
  r.mark('spawn.ca-lock', 1.22, 0.04, -7.85, -0.35);
  r.mark('spawn.ha-18', -4.7, 0.04, 9.36, 2.73);
  for (const [x, z, h, yaw] of [[-7.15, 0, 3.5, 0.24], [-4.6, 1.8, 5.81, 0.64], [-1.27, 2.6, 8.31, 0.87], [2.4, 2.54, 9.66, 0.31], [5.8, 3.33, 10.27, -0.21]]) {
    m.at(x, h, z, yaw, () => {
      for (const a of [-1.18, 1.18]) m.bar([a, 0, 0], [a, 15.5 - h, 0], 0.048, brass, 6);
      const card = deco({ tex: 'plaster', tint: 0xc88c51, glow: 0.38 });
      for (let j = 0; j < 3; j++) {
        const y = j * 1.34;
        for (let i = 0; i < 8; i++) {
          const px = (i - 3.5) * 0.34;
          if ((i * 7 + j * 3 + Math.round(h)) % 5 < 2) {
            m.box(px, y, 0, 0.34, 0.41, 0.12, card, 'ew');
            m.box(px, y + 0.82, 0, 0.34, 0.39, 0.12, card, 'ew');
            for (const s of [-1, 1]) m.box(px + 0.13 * s, y + 0.41, 0, 0.08, 0.41, 0.12, card, 'tb');
          } else m.box(px, y, 0, 0.34, 1.21, 0.12, card, 'ew');
        }
        for (const s of [-1, 1]) m.box(s * 1.406, y, 0, 0.1, 1.21, 0.14, bark);
        m.box(0, y + 0.02, 0, 2.92, 0.071, 0.154, brass);
      }
    });
  }
  // The same holes worn through the red felt in pairs.
  for (let i = 0; i < 19; i++) for (const s of [-1, 1]) {
    if ((i + 2 * s) % 5 === 0) continue;
    m.box(1.3 + 0.86 * s, 0.039, -7.8 + i * 0.85, 0.2, 0.012, 0.32, brass, 'b');
  }
  m.lamp(5.58, 4.7, -2.13, 0xffab50, 8, 4.84);
  m.lamp(-5.12, 4.3, 1.1, 0xffbf64, 8, 3.1);
  k.light(m, r, 1.3, 15.42, -3.1, { drop: 11.78, power: 2.5, reach: 7, size: 1.2 });
}
