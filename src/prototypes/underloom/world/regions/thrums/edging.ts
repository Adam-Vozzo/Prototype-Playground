/** Finish the three places somebody can stand right at the edge. */
import { c, type Coat, type Mason, type P, type ShapeKit } from './bits';

const silk: Coat = { tex: 'roving', tint: 0xe88256, solid: false, glow: 0.41, double: true, cell: 99 };
const gold: Coat = { tex: 'plain', tint: 0xffc063, solid: false, glow: 0.71, cell: 99 };
const trim: Coat = { ...silk, tex: 'twist', tint: 0x682648 };
const pale: Coat = { ...silk, tint: 0xffe49c };

/** The last end is doubled back through a buckle round the foot of the door. */
export function fray(m: Mason, r: ShapeKit) {
  r.mark('spawn.th-9', 19.96, 0.055, 0.24, -1.42);
  r.mark('spawn.th-19', -1.7, 0.05, 16.4, -2.88);
  r.mark('spawn.mo-road', -20.06, 0.05, -5.7, 1.34);
  // A landing as wide as the two bindings, overlapping the sill.
  m.box(20.16, -0.45, 0.3, 3.67, 0.486, 6.54, { tex: 'roving', tint: 0xe88374, solid: 'cloth', cell: 1.1, glow: 0.34 }, 'e');
  for (const s of [-1, 1]) {
    const z = 0.3 + 3.14 * s;
    m.bar([18.3, -0.033, z], [21.96, -0.033, z], 0.115, trim, 8);
    for (let i = 0; i < 7; i++) {
      const x = 18.67 + i * 0.48;
      c.tube(m, [[x, -0.46, z - 0.29 * s], [x, -0.39, z + 0.18 * s], [x, 0.089, z + 0.18 * s], [x + 0.24, 0.059, z - 0.62 * s]], 0.041, pale, { n: 5 });
    }
    // Whip the selvedge. Every third loop has drawn a long end free.
    for (let j = 0; j < 30; j++) {
      const x = 18.2 - j * 0.635, z = (x > 10 ? 0.8 - (x - 10) * 0.062 : 0.8 + (10 - x) * 0.114) + s * 2.38;
      const on = (u: number, h: number, d: number): P => [x - u, h, z + d * s];
      const cord = j % 3 ? trim : pale;
      c.tube(m, [on(0, 0.029, -0.39), on(0.16, 0.049, 0.094), on(0.23, -0.21, 0.26), on(0.26, -0.4, 0.14), on(0.34, -0.5, -0.3)], 0.052, cord, { n: 5 });
      if (!(j % 3)) c.tube(m, [on(0.19, -0.21, 0.3), on(0.1, -1.22, 0.53), on(-0.41, -2.14, 0.49)], 0.064, pale, { n: 5 });
    }
  }
  for (let j = 0; j < 3; j++) {
    const x = 17.43 - 0.46 * j;
    for (const s of [-1, 1]) m.bar([x, 0.03, 0.31 + s * 2.41], [x - 0.2, 0.03, 0.42], 0.034, j === 1 ? pale : trim, 5);
  }
  // An old patched lining on the underside of the canopy, scalloped at its loose edge.
  for (let j = 0; j < 12; j++) {
    const z = -3.3 + 0.65 * j, h = 0.34 + 0.26 * Math.sin(j * 2.8) ** 2;
    for (const s of [-1, 1]) {
      const x = 6 + 3.29 * s;
      m.tri([x, 4.58, z], [x - 0.04 * s, 4.54 - h, z + 0.34], [x, 4.58, z + 0.65], j % 2 ? trim : silk);
      m.bar([x - 0.04 * s, 4.54 - h, z + 0.34], [x - 0.04 * s, 4.4 - h, z + 0.34], 0.042, pale, 6);
    }
  }
  m.lamp(6.37, 3.6, 2.41, 0xff8468, 7, 2.1);
}

/** The audience can see a pair of shears on the closed curtain. */
export function shears(m: Mason, r: ShapeKit) {
  r.mark('spawn.th-10', -21.04, 0.04, 0.17, 1.73);
  r.mark('spawn.cr-thrums', 16.14, 18.06, -11.86, -0.23);
  const silver = { ...gold, tint: 0xffe2b3, glow: 0.84, double: true };
  m.at(2.46, 10.74, -8.87, 0, () => {
    for (const s of [-1, 1]) {
      const cut: [P, P, P] = [[0, 0, 0.08 * s], [3.14 * s, 7.24, 0.08 * s], [0.62 * s, -0.14, 0.08 * s]];
      m.tri(...cut, silver);
      m.bar([0, 0, 0.08 * s], [-s * 1.22, -2.11, 0.08 * s], 0.21, gold, 8);
      const loop = c.ring(-s * 1.67, -3.13, 0.08 * s, 1.17, { up: true, n: 24 });
      c.tube(m, loop, 0.205, gold, { n: 8, caps: false });
    }
    m.bar([0, 0, -0.73], [0, 0, 0.34], 0.48, trim, 12);
    m.bar([0, 0, 0.34], [0, 0, 0.48], 0.34, gold, 12);
  });
  m.lamp(3.2, 11, -7, 0xff8341, 14, 5.36);
  m.lamp(-7.54, 4.67, 2.12, 0xff7731, 10, 2.39);
  // The cloth and its bright lip sit on the rail. Neither hides an extra step.
  for (const x of [1.61, 10.4]) {
    m.box(x, 2.055, 2.9, 0.15, 0.017, 24.94, gold, 'b');
    for (let i = 0; i < 26; i++)m.box(x + (x < 4 ? 0.21 : -0.21), 2.056, -9.14 + i * 0.958, 0.26, 0.013, 0.1, trim, 'b');
  }
  for (let j = 0; j < 6; j++) {
    const x = 2.13 + j * 1.54;
    for (const s of [-1, 1]) {
      m.quad([x, 2.064, 0.43], [x + 0.74, 2.064, 0.8 * s + 0.43], [x + 1.17, 2.064, 0.43], [x + 0.74, 2.064, 0.37 * s + 0.43], j % 2 ? trim : pale);
    }
  }
}

/** A spreader with three lugs. The three legs keep their own ends as the cup tilts. */
export const lug = (i: number, j: number) => {
  const a = j * Math.PI * 2 / 3 + 0.5 + i * 0.9;
  return [Math.sin(a) * 0.39, Math.cos(a) * 0.39] as const;
};
export function spreader(m: Mason, x: number, y: number, z: number, i: number) {
  const centre: P = [x, y, z];
  m.bar([x, y - 0.061, z], [x, y + 0.11, z], 0.139, gold, 9);
  for (let j = 0; j < 3; j++) {
    const [dx, dz] = lug(i, j);
    const tip: P = [x + dx, y, z + dz];
    m.bar(centre, tip, 0.065, gold, 7);
    m.bar([tip[0], y - 0.058, tip[2]], [tip[0], y + 0.054, tip[2]], 0.093, trim, 8);
  }
}
export function label(m: Mason) {
  // A seed ticket with three punched holes and a painted poppy, stuck in the mud.
  m.at(6.46, 0, 10.17, -0.59, () => {
    m.box(0, 0, 0, 0.105, 1.31, 0.071, { ...gold, tex: 'plank', tint: 0x9c5238 }, 'b');
    m.box(0, 0.64, 0.07, 0.94, 0.63, 0.074, pale);
    for (let i = 0; i < 3; i++)m.bar([-0.29 + i * 0.29, 1.16, 0.105], [-0.29 + i * 0.29, 1.16, 0.12], 0.034, trim, 7);
    for (let i = 0; i < 5; i++) {
      const x = Math.sin(i * 1.257) * 0.094, y = 0.91 + Math.cos(i * 1.257) * 0.096;
      m.bar([x, y, 0.114], [x, y, 0.119 + i * 0.004], 0.101, { ...gold, tint: 0xee2c14 }, 8);
    }
    m.bar([0, 0.91, 0.126], [0, 0.91, 0.154], 0.06, trim, 7);
  });
}
