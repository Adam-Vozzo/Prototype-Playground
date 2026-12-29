/** The dye in the drain, the lamp line and the submerged stair. */
import { flat } from './air';
import { blend } from './dress';
import { c, type Mason, type P, type ShapeKit } from './bits';

const iron = { ...flat(0x412e3e, 0.24), tex: 'iron' as const };
const brass = flat(0xf0ac57, 0.69);
const flash = flat(0xffe4a0, 1.08);

/** A bend of the dye pipe high above each towpath. */
export function feeders(m: Mason) {
  for (const [x, side, tint] of [[-9.1, -1, 0xffc557], [2.9, 1, 0xe04c44], [14.5, -1, 0x668aff]]) {
    const z = side * 2.24;
    const elbow = Array.from({ length: 10 }, (_, j): P => {
      const a = j * Math.PI / 18;
      return [x, 4.2 + 1.4 * Math.cos(a), z + 1.4 * side * (1 - Math.sin(a))];
    });
    c.tube(m, [[x, 5.6, 7.08 * side], ...elbow], 0.71, { ...iron, tint: 0x814444 }, { n: 14, caps: false });
    for (const a of [3.66, 5.74]) {
      m.bar([x, 5.6, a * side], [x, 5.6, (a + 0.23) * side], 0.94, iron, 14);
      for (let i = 0; i < 10; i++) {
        const b = i * Math.PI / 5, X = x + Math.sin(b) * 0.82, y = 5.6 + Math.cos(b) * 0.82;
        m.bar([X, y, side * (a - 0.07)], [X, y, side * (a + 0.28)], 0.076, brass, 6);
      }
    }
    c.turned(m, x, 3.9, z, [[0, 0.58], [0, 0.83], [0.19, 0.83], [0.38, 0.71]], 14, brass, { caps: false });
    c.turned(m, x, 3.91, z, [[0, 0.58], [0.39, 0.52]], 14, { ...iron, double: true }, { caps: 'top' });
    for (let i = 0; i < 5; i++) {
      const y = 3.9 - i * 0.77;
      c.turned(m, x - 0.38, y - 0.35, z, [[0, 0.014], [0.07, 0.093], [0.18, 0.082], [0.43 - 0.045 * i, 0.02]], 7, flat(tint, 0.93), { caps: false });
    }
    for (const radius of [0.22, 0.57, 0.82])
      c.tube(m, c.ring(x - 0.38, 0.46, z, radius, { n: 21 }), 0.017, flat(blend(tint, 0xfff8e9, 0.67), 0.86), { n: 4, caps: false });
    m.lamp(x, 3.56, z, tint, 7, 3.8);
  }
}

/** Dyes with long straggling tails, a broken line where the foam gathers. */
export function stream(m: Mason, n: number, z: number, wide: number, tint: number) {
  const rand = c.chance(m, 42, n, 3);
  const xs = Array.from({ length: 57 }, (_, i) => {
    const x = c.mix(-16.6, 22.8, i / 56);
    const mid = z + 0.44 * Math.sin(x * 0.42 + n * 2) + Math.sin(x * 0.17 + n) * 0.33;
    const half = wide * (0.38 + 0.23 * Math.sin(x * 0.6 + n * 3) + rand() * 0.16) * Math.min(1, i / 6, (56 - i) / 5);
    return (u: number): P => [x, 0.43 + n * 0.007, mid + half * u];
  });
  for (let i = 1; i < xs.length; i++) {
    const a = xs[i - 1], b = xs[i];
    const froth = blend(tint, 0xffe6bb, 0.51);
    for (const [left, right, tone, glow] of [[-1, -0.77, tint, 0.57], [-0.77, 0.58, blend(tint, 0x431a42, 0.49), 0.33], [0.58, 0.89, tint, 0.54], [0.89, 1, rand() > 0.33 ? froth : tint, 0.81]])
      m.quad(a(right), b(right), b(left), a(left), flat(tone, glow));
    if (rand() < 0.44) {
      const [x, y, q] = a(-1.19);
      c.turned(m, x, y, q, [[0, 0.085], [0.049, 0.068]], 7, flat(froth, 0.79), { caps: 'top' });
    }
  }
}

/** Look straight down the cord. The lit rims must still show inside one
 * another even when the caps hide every bit of the glass. */
export function cage(m: Mason, x: number, y: number, z: number) {
  for (const [h, radius] of [[0.41, 0.73], [-0.36, 0.49]])
    c.tube(m, c.ring(x, y + h, z, radius, { n: 16 }), 0.063, brass, { n: 5, caps: false });
  for (let j = 0; j < 6; j++) {
    const p = (radius: number, h: number): P => [x + radius * Math.cos(j * Math.PI / 3), y + h, z + radius * Math.sin(j * Math.PI / 3)];
    c.tube(m, [p(0.4, -0.37), p(0.55, -0.22), p(0.58, 0.24), p(0.66, 0.4), p(0.2, 0.82)], 0.044, j % 3 ? iron : flash, { caps: false, n: 4 });
  }
  c.turned(m, x, y + 0.95, z, [[0, 0.16], [0.14, 0.23], [0.3, 0.1]], 7, brass, { caps: false });
}

/** Slipped skeins. Their lower ends hang well short of the climb. */
export function skeins(m: Mason) {
  for (const [x, at, length, wide] of [[-12.4, 58, 21, 3.1], [0, 46, 29, 4.7], [10.4, 80, 47, 3], [8.4, 28, 20, 2.1]]) {
    // A comb of old bobbins in a beam across the face of the winding.
    const span = wide + 1.1;
    const beam = { ...iron, tint: 0x713e35, tex: 'wetwood' as const, glow: 0.37 };
    m.box(x, at - 0.52, 16.56, span * 2.3, 1.06, 1.76, beam, 's');
    for (const side of [-1, 1]) {
      const u = x + side * span * 0.84;
      m.bar([u, at, 17.32], [u, at, 14.78], 0.61, beam, 9);
      m.bar([u, at, 15.23], [u, at, 14.86], 0.83, brass, 10);
      m.bar([u, at, 14.78], [u, at, 14.63], 0.37, iron, 7);
      for (let j = 0; j < 3; j++)
        m.box(u + side * (j - 1) * 0.36, at - 0.6, 15.67, 0.17, 1.27, 0.19, brass);
    }
    for (let i = 0; i < 6; i++) {
      const p = (a: number, h: number): P =>
        [x + a * (wide + 0.22 * i), at - h * (length - i * 1.13), 16.11 - Math.sin(h * 2.6) * (1.35 + i * 0.21)];
      const tint = blend(0x247270, 0xffda73, i === 1 ? 0.89 : (i + 1) * 0.08);
      c.tube(m, c.spline([p(-0.56, 0), p(-0.7, 0.32), p(-0.64, 0.79), p(-0.39, 0.97), p(0, 1), p(0.59, 0.88), p(0.84, 0.16), p(0.9, 0)], 29), 0.23, { ...flat(tint, 0.41), tex: 'twist' }, { n: 6 });
    }
  }
  for (const radius of [0.96, 1.6, 3.14])
    c.tube(m, c.ring(5, 0.156, 2, radius, { n: 28 }), 0.021, flat(0xffca76, 0.78), { n: 4, caps: false });
}


/** At high water only the ripples are left. The eighth and ninth lamps
 * have gone round the corner, to the foot of the east wall. */
export function lastLights(m: Mason, r: ShapeKit, lake: number) {
  const oak = { ...flat(0x574443, 0.42), tex: 'wetwood' as const };
  const line = { ...flat(0xf7af61, 0.69), tex: 'twist' as const };
  // The return of the last tread. With lead on, the bed itself was too
  // far below the purse for a walker to take it, even at the lamp.
  const tread = { ...oak, tint: 0x578782, solid: 'wood', cell: 2 } as const;
  m.box(16.98, 0, -4.4, 4.66, 1.49, 4.8, tread, 'b');
  c.stair(m, 17, 0, 1.1, 3.68, 1.49, 3.1, tread, { nose: 0xe3bc6d });
  for (const z of [-6.72, -2.08]) m.box(17, 1.5, z, 4.43, 0.04, 0.11, brass, 'b');
  c.tube(m, c.spline([[13.7, 3.88, 2.95], [15.4, 2.52, 2.51], [16.6, 2.75, 2.2], [17.2, 1.26, -0.5], [17.51, 2.62, -2.7]], 21), 0.089, line, { n: 6 });
  for (const [x, z, y] of [[16.6, 2.2, 2.75], [17.51, -2.7, 2.62]]) {
    c.turned(m, x, 0, z, [[0, 0.47], [0.42, 0.38], [0.59, 0.14], [y - 0.58, 0.1], [y - 0.46, 0.45]], 9, oak, { caps: 'top' });
    c.turned(m, x, y - 0.44, z, [[0, 0.34], [0.45, 0.47], [0.88, 0.37]], 9, flat(0xffd580, 1.6), { caps: false });
    c.turned(m, x, y + 0.42, z, [[0, 0.72], [0.1, 0.66], [0.5, 0.08]], 9, iron, { caps: 'bottom' });
    cage(m, x, y, z);
    m.lamp(x, y, z, 0xffac45, 8, 6);
    r.halo(x, y, z, 0xffa441, 4.4, 0.85, 0.08);
  }
  for (let i = 0; i < 9; i++) {
    const x = i < 7 ? -6.7 + i * 3.4 : i === 7 ? 16.6 : 17.51;
    const z = i === 8 ? -2.7 : 2.2;
    for (let j = 0; j < 4; j++) {
      const arc = Array.from({ length: 9 }, (_, k): P => {
        const a = Math.sin(i + 2 * j) * 6 + k * 0.19;
        const q = 0.45 + j * 0.225;
        return [x + Math.cos(a) * q, lake + 0.043, z + Math.sin(a) * q];
      });
      c.tube(m, arc, 0.024, j % 2 ? flash : brass, { n: 4, caps: false });
    }
    if (i === 8) {
      r.halo(x, lake + 0.26, z, 0xffae4c, 4, 0.56, 0.15);
      // The fine chain of bubbles between the ninth lamp and the surface.
      for (let j = 0; j < 14; j++) {
        const q = 0.045 + 0.026 * (1 + Math.cos(2.7 * j));
        c.turned(m, x + 0.21 * Math.sin(j), 3.9 + j * 0.54, z + 0.14 * Math.cos(j), [[0, 0.016], [q, q], [2 * q, 0.013]], 6, flash, { caps: false });
      }
    }
  }
}

/** Old flood levels. Lit tally marks on the face towards the bed. */
export function gauge(m: Mason, x: number, y: number, z: number, lake: number) {
  const wood = { ...flat(0x8c5737, 0.39), tex: 'plank' as const };
  m.box(x, lake + 0.64, z + 0.5, 0.52, y - lake - 1.8, 0.12, wood);
  for (let i = 0; lake + i * 0.42 < y - 2; i++)
    m.box(x - (i % 3 ? 0.11 : 0), lake + 0.82 + i * 0.42, z + 0.57, i % 3 ? 0.21 : 0.52, 0.084, 0.05, i % 3 ? brass : flash);
  m.box(x, lake + 0.56, z, 1.34, 0.11, 1.44, brass);
  if (y - lake > 6.5) c.beam(m, [x, lake + 1.02, z + 0.22], [x + (x > 0 ? -2 : 2), y - 1.54, z], 0.28, 0.26, wood);
}

