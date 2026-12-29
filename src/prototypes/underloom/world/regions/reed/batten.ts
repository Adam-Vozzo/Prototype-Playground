/** Three lengths of waxed beech turn about the broad pins. From
 * the foot of the return stair one sees the backs of their knees. */
import { beam, deco, gallery, k, tube, type Mason, type P } from './comb';

const warm = { ...k.wood, uv: 2.35, tint: 0x977a73, glow: 0.36, cell: 4 };
const red = deco({ tex: 'blackoak', tint: 0x964d42, glow: 0.56 });
const lip = deco({ tex: 'bellmetal', tint: 0xe5b890, glow: 0.64, double: true });
const axle = deco({ tex: 'reedcast', tint: 0x553443, glow: 0.38 });

/** On the outside of the beam, hanks of warp loop back below
 * the running boards. The sky shows through the slack in them. */
export function hanks(m: Mason, z: number) {
  const silk = deco({ tex: 'twist', tint: 0xffd4b6, glow: 0.66 });
  for (const s of [-1, 1]) {
    beam(m, [33 * s, 55.5, z], [33 * s, 41, 18.7], 0.31, 0.37, axle);
    beam(m, [33 * s, 26.2, z + 5.44], [33 * s, 41, 18.7], 0.33, 0.38, axle);
  }
  m.bar([-34, 41, 18.7], [34, 41, 18.7], 0.27, red, 7);
  for (let j = -3; j < 4; j++) {
    const x = j * 9.4;
    for (let i = 0; i < 7; i++) {
      const a = 1.1 + i * 0.24, h = 20 + 3.3 * Math.cos(j * 2.4) - i * 0.23;
      tube(m, [[x - a, 41, 18.7], [x - a * 0.6, h + 1, 17], [x, h, 17], [x + a * 0.6, h + 1, 17], [x + a, 41, 18.7]], 0.083, i % 3 ? silk : red, { n: 3, caps: false });
    }
  }
}

/** The round cheek of the hinge. The narrow line on the ground
 * is the same width as the one that rises and falls. */
export function hinge(m: Mason, a: number, b: number, z: number, last: boolean) {
  const end = last ? 28.6 : b;
  for (const s of [-1, 1]) m.box((a + end) / 2, 28.05, z + 0.19 * s, end - a, 0.018, 0.058, { ...k.bone, glow: 0.54 });
  for (const x of [a + 0.33, b - 0.33]) {
    for (const s of [-1, 1]) {
      m.box(x, 27.89, z + s * 1.64, 0.69, 0.174, 2.56, red);
      for (let i = 0; i < 3; i++) m.bar([x, 28.05, z + s * (0.66 + i)], [x, 28.1, z + s * (0.66 + i)], 0.096, lip, 5);
    }
  }
  if (last) {
    m.box(end, 28.06, z - 1.46, 0.13, 0.02, 2.9, lip);
    return;
  }
  m.bar([b, 27.69, z - 2.93], [b, 27.69, z + 3.32], 0.33, axle, 10);
  for (const s of [-1, 1]) {
    // The inner rim used to occupy the same plane as the ground faces of the teeth.
    const hub = z + (s < 0 ? -2.756 : 2.84);
    const cheek = (i: number, r: number): P => [b + Math.cos(i * Math.PI / 10) * r, 27.69 + Math.sin(i * Math.PI / 10) * r, hub];
    for (let i = 0; i < 20; i++) {
      m.quad(cheek(i, 1.82), cheek(i + 1, 1.82), cheek(i + 1, 2.05), cheek(i, 2.05), lip);
      const rim = (j: number): P => [cheek(j, 2.05)[0], cheek(j, 2.05)[1], hub + s * 0.14];
      m.quad(cheek(i, 2.05), cheek(i + 1, 2.05), rim(i + 1), rim(i), { ...axle, double: true });
      if (!(i % 4)) m.bar(cheek(i, 0.29), cheek(i, 1.89), 0.138, red, 5);
    }
    m.bar([b, 27.69, hub - 0.14 * s], [b, 27.69, hub + 0.16 * s], 0.61, lip, 9);
    m.bar([b, 27.69, hub + 0.15 * s], [b, 27.69, hub + 0.26 * s], 0.39, red, 8);
  }
  beam(m, [b, 27.9, z - 3.33], [b - 4.5, 21, z - 3.33], 0.68, 0.65, red);
  beam(m, [b - 4.5, 21, z - 3.33], [b - 8, 27.9, z - 3.33], 0.68, 0.65, red);
  m.bar([b - 4.5, 21, z - 4], [b - 4.5, 21, z - 2.9], 0.73, lip, 10);
}

/** The bed is tucked into a much larger wooden shell, like the
 * palm of a hand. Light runs down the ends of the bent slats. */
export function bower(m: Mason) {
  gallery(m, 24, -1, 35.4, 6.08, 28, { open: 'e', coat: warm });
  const shell = (i: number, j: number): P => {
    const a = i * 0.178;
    return [29.5 + 5.53 * Math.cos(a), 28 + (4.5 + 0.45 * Math.sin(j * Math.PI / 7)) * Math.sin(a), -0.88 + j * 0.93];
  };
  for (let j = 0; j < 7; j++) {
    for (let i = 0; i < 10; i++) {
      m.quad(shell(i, j), shell(i, j + 1), shell(i + 1, j + 1), shell(i + 1, j),
        { ...warm, double: true, tint: j % 2 ? 0xe09670 : 0xeaaa7c });
    }
    m.bar(shell(10, j), shell(10, j + 1), 0.13, lip, 6);
  }
  for (const j of [0.15, 3.5, 6.86]) tube(m, Array.from({ length: 11 }, (_, i) => shell(i, j)), 0.16, red, { n: 5 });
  for (let i = 0; i < 5; i++) {
    m.box(30 - i * 0.82, 28.004, 2.4, 0.79, 0.025, 2.9 - 0.2 * i, deco({ tex: 'greyfelt', tint: 0xb35a41, glow: 0.49 }));
  }
  beam(m, [34.5, 27.57, -0.74], [34.5, 24.96, 7], 0.61, 0.67, red);
  beam(m, [24.6, 27.57, -0.74], [24.6, 24.96, 7], 0.61, 0.67, red);
}

/** The great cast quadrant of the sword arm. The ribs end in shoes
 * under the batten. The low bearing lies in the foot of the frame. */
function quadrant(m: Mason) {
  const dark = deco({ tex: 'reedcast', tint: 0x464056, glow: 0.36, double: true, cell: 5 });
  const bronze = { ...dark, tex: 'bellmetal', tint: 0xf6bc83, glow: 0.49 };
  const p = (j: number, r: number, z: number): P => {
    const t = (j - 20) * 0.049;
    return [4 + Math.sin(t) * r, 4.2 + Math.cos(t) * r, z];
  };
  for (let j = 0; j < 40; j++) {
    for (const [a, b, z, depth, coat] of [
      [17.72, 18.08, 4.12, 3.95, bronze], [18.08, 20.36, 4, 4, dark],
      [20.36, 20.78, 3.95, 4.13, bronze], [20.78, 20.78, 4.13, 5.53, axle],
      [20.78, 17.72, 5.53, 5.53, dark], [17.72, 17.72, 5.53, 4.12, dark],
    ] as const) m.quad(p(j, a, z), p(j + 1, a, z), p(j + 1, b, depth), p(j, b, depth), { ...coat, double: true });
    const h = j % 5 ? 19.02 : 18.47;
    m.bar(p(j, h, 3.97), p(j, 19.64, 3.97), 0.065, lip, 4);
  }
  for (let j = 0; j <= 40; j += 5) {
    const [x, y] = p(j, 19.21, 5.24);
    beam(m, p(j, 3.8, 5.24), [x, y, 5.24], 1.42, 1.5, axle);
    beam(m, p(j, 3.72, 4.45), p(j, 19.39, 4.45), 0.23, 0.86, red);
    beam(m, [x, y, 5.24], [x, 25.79, 6.9], 1.32, 1.21, axle);
    for (const r of [18.5, 20]) m.bar(p(j, r, 4.08), p(j, r, 3.74), 0.22, bronze, 8);
    m.box(x, 24.39, 6.81, 2.02, 1.12, 2.35, axle);
  }
  for (const [r, a, b, coat] of [
    [4.13, 6.08, 4.21, axle], [3.91, 4.24, 3.74, bronze], [3.55, 3.75, 3.56, axle],
    [2.64, 3.56, 3.33, red], [2.01, 3.34, 3.09, bronze], [1.44, 3.14, 2.6, axle],
  ] as const) m.bar([4, 4.2, a], [4, 4.2, b], r, coat, 32);
  for (let j = 0; j < 12; j++) {
    const a = j * Math.PI / 6;
    const at = (r: number, z: number): P => [4 + Math.sin(a) * r, 4.2 + Math.cos(a) * r, z];
    m.bar(at(3.12, 3.61), at(3.12, 3.29), 0.19, bronze, 6);
  }
  m.bar([4, 4.2, 2.61], [4, 4.2, 2.38], 0.86, bronze, 8);
}

/** View down between two bronze spindles on the return rail. */
function overlook(m: Mason, x: number, y: number, z: number) {
  for (const s of [-1, 1]) {
    const u = x + 2.26 * s;
    m.bar([u, y, z], [u, y + 2.4, z], 0.117, axle, 9);
    for (const h of [0, 1.86, 2.31]) m.bar([u, y + h, z], [u, y + h + 0.14, z], 0.179, lip, 8);
    m.bar([u, y + 2.01, z], [u, y + 2.32, z], 0.132, k.bone, 10);
    m.bar([u, y + 0.97, z], [u + s * 1.42, y + 0.03, z], 0.08, red, 6);
  }
}

/** Broad pieces of the same wood on the return. The iron bars
 * carry the ring from the heel of the beam. */
export function lower(m: Mason, a: number, b: number, y: number, z: number, depth: number) {
  gallery(m, a, z, b, z + depth, y - 0.14, { coat: warm, thick: 0.26, open: 'nsew' });
  m.clip((a + b) / 2, y - 0.14, z + depth / 2, b - a, 0.14, depth, 'wood');
  k.packing(m, a, b, y, z + depth / 2, depth);
  if (y === 11) overlook(m, -14, y, z + 0.32);
  for (const x of [a + 0.25, (a + b) / 2, b - 0.25]) {
    m.box(x, y - 0.45, z + depth / 2, 0.43, 0.5, depth + 0.22, red);
    for (const s of [-1, 1]) m.box(x, y + 0.06, z + depth / 2 + s * (depth / 2 - 0.37), 0.3, 0.054, 0.5, lip);
  }
  m.box((a + b) / 2, y - 0.59, z + 0.18, b - a - 0.09, 0.52, 0.5, axle);
  m.box((a + b) / 2, y - 0.09, z + 0.21, b - a - 0.09, 0.16, 0.23, lip);
  if (!y) {
    // Where the solid beam gives way to the three moving lengths
    // there is still a bottom chord. It picks up the sword arm.
    m.box(0, 0.19, 7.4, 71.89, 2.76, 3.8, { ...warm, tint: 0x865a53, cell: 6 });
    for (const h of [0.36, 2.34]) m.box(0, h, 7.4, 71.8, 0.54, 4.14, axle);
    for (let j = 0; j < 6; j++) {
      const x = -35.2 + j * 11.68;
      for (const s of [-1, 1]) beam(m, [x + 5.84, 2.34, 7], [x + 5.84 + s * 5.84, 25.57, 7], 0.55, 0.66, red);
      m.bar([x + 5.84, 1.71, 6], [x + 5.84, 1.71, 5.02], 0.77, lip, 8);
      m.bar([x + 5.84, 1.71, 5.05], [x + 5.84, 1.71, 4.77], 0.44, red, 6);
    }
    quadrant(m);
  }
  if (y === 14) {
    // The bed's two bearers project past the washers. A pin in
    // the broad beech knee will bring you straight up the outside.
    for (const x of [24.61, 25.89]) {
      m.box(x, 27.44, -3, 1.23, 0.56, 4, warm, 's');
      beam(m, [x, 27.48, -4.71], [x, 24.41, 1.33], 0.47, 0.54, red);
      beam(m, [x, 24.41, 1.33], [x, 27.69, 1.33], 0.54, 0.61, red);
      m.bar([x, 27.34, -4.33], [x, 28.045, -4.33], 0.2, lip, 8);
    }
    m.box(24.32, 22.28, -4.07, 0.78, 5.21, 1.82, { ...warm, tint: 0xd09b67 }, 't');
    for (const z of [-4.8, -3.34]) {
      beam(m, [24.36, 22.58, z], [25.89, 27.5, z], 0.29, 0.38, red);
      for (const h of [22.57, 26.91]) {
        m.bar([23.87, h, z], [24.43, h, z], 0.208, lip, 9);
        m.bar([23.81, h, z], [23.96, h, z], 0.112, axle, 6);
      }
    }
    // The foot of the knee is scarfed into the rail. Slip off a low
    // pin and you come down between its upright and the last washer.
    m.box(25.38, 12.62, -3.63, 3.19, 0.56, 4.36, warm);
    m.box(26.55, 13.18, -4.07, 0.66, 14.24, 2.78, warm, 'b');
    for (const z of [-5.23, -2.88]) {
      beam(m, [23.61, 13.68, z], [26.5, 12.66, z], 0.32, 0.44, red);
      for (const h of [13.43, 26.92]) m.bar([26.12, h, z], [26.92, h, z], 0.17, lip, 8);
    }
    beam(m, [26.54, 26.7, -4.12], [25.91, 27.62, -4.12], 1.06, 0.42, red);
    // Pale wear between the top bolts, where all the pins go.
    for (const h of [26.67, 27.09]) m.box(23.91, h, -4.07, 0.04, 0.054, 1.18, lip);
    // A roll of spare packing, hung by its two hems. It dips under
    // the open stretch, low enough for the hat to clear it.
    const roll = (i: number, side: number): P => {
      const u = i / 16;
      return [-6.1 + u * 7.86, 9.61 + 2.82 * u - 1.32 * Math.sin(Math.PI * u), -3.58 + side * 2.46];
    };
    for (let i = 0; i < 16; i++) {
      const p = roll(i, 0), q = roll(i + 1, 0);
      beam(m, p, q, 4.94, 0.22, { ...warm, tint: i % 4 ? 0x826d64 : 0x986f5b });
      for (const s of [-1, 1]) m.bar(roll(i, s), roll(i + 1, s), 0.14, red, 6);
    }
    for (const i of [0, 16]) {
      const [x, h] = roll(i, 0);
      m.bar(roll(i, -1), roll(i, 1), 0.24, axle, 8);
      for (const s of [-1, 1]) {
        const z = -3.58 + s * 1.46;
        m.bar([x, h, z], [x, i ? 13.75 : 10.75, z], 0.15, lip, 7);
      }
    }
    for (const x of [-4, 2]) beam(m, [-1.2, 21.45, -3.6], [x, 26.1, 6.8], 0.22, 0.28, red);
    m.bar([-1.2, 20.99, -3.6], [-1.2, 21.59, -3.6], 0.21, lip, 7);
  }
}
