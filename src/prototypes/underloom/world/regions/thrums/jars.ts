/**
 * The Bell Pull: a round cupboard one can stand in. From the floor to the roof, shelf over shelf, jars with a sound shut in each, and every one shines a little with what is
 * in it, from amber by the door round through rose and violet and blue to green. In the middle hangs a rope with a tassel. One jar is missing.
 */
import { soundingJar } from './offcuts';
import { flat } from './air';
import { drum, ramp, type Look } from './cloth';
import { blend } from './dress';
import { c, marks, type Coat, type Mason, type P, type ShapeKit } from './bits';

const R = 9.3,
  tau = Math.PI * 2,
  belly = (y: number) => (y < 11 ? 1 : Math.sqrt(Math.max(0.02, 1 - ((y - 11) / 4.5) ** 2 * 0.96))),
  /** What is in them, once round. */
  hue = ramp([[0, 0xffb03c], [0.16, 0xff7c54], [0.32, 0xf45c98], [0.48, 0xa868f0], [0.62, 0x5484f8], [0.76, 0x3cc8d8], [0.88, 0x74d87c], [1, 0xffc044]], blend),
  wood: Coat = { tex: 'plank', tint: 0xb06c6c, solid: 'wood', cell: 2.4, glow: 0.14 };

/** 20 x 16 x 20. In at the north, y 2. */
export function bellpull(m: Mason, r: ShapeKit) {
  const d = r.doors['th-19'].at,
    hid: Coat = { ...flat(0x4c2c50, 0.4), solid: 'stone' };
  for (const s of ['n', 'e', 's', 'w'] as const) r.wall(s, hid, { reveal: wood });
  r.ceiling(hid);
  const wall = ramp([[0, 0x7c4474], [6, 0x9c5484], [11, 0xa85c90], [13.4, 0xd07c88], [15.4, 0xffc88c]], blend),
    // Behind every shelf the wall has the colour of what stands on it.
    look = (a: number, y: number): Look => {
      const t = ((((a - Math.PI / 2 - 0.34) % tau) + tau) % tau) / tau,
        near = Math.max(0, ...[2.8, 5.6, 8.4, 11.2].map((s) => 1 - Math.abs(y - s) / 1.5));
      return [blend(wall(y), hue(t), near * 0.6), 0.36 + near * 0.3 + Math.max(0, (y - 11) / 5) * 0.6];
    },
    at = drum(m, r, { rx: R, rz: R, belly, ys: [0, 1.6, 2.8, 4.4, 5.6, 7.2, 8.4, 10, 11.2, 12.4, 13.6, 14.6, 15.3], n: 28, look, jamb: { ...wood, tint: 0xe89c70 } });
  // Ribs over it to a ring of light: it is the inside of a lantern, and it is lit.
  for (let i = 0; i < 14; i++) c.tube(m, [11, 12.4, 13.6, 14.6, 15.2].map((y) => at((i / 14) * tau, y, 0.08)), 0.14, { ...wood, tint: 0xf0a868, solid: false, cell: 99, glow: 0.3 }, { n: 5, caps: false });
  m.poly(Array.from({ length: 14 }, (_, i): P => [Math.cos((i / 14) * tau) * 2, 15.1, -Math.sin((i / 14) * tau) * 2]), { ...flat(0xfff0c4, 1.3), double: true });
  r.halo(0, 14.4, 0, 0xffe0a0, 9, 0.6, 0.02);

  // The floor goes round as well.
  r.floor({ tex: 'plank', tint: 0x9c6068, solid: 'wood', cell: 3, glow: 0.12 });
  for (const [q0, q1, tint] of [[0, 1.5, 0xffd894], [1.62, 2.7, 0xd84c5c], [2.82, 4, 0xf4b47c], [4.12, 5.1, 0x7c4c94], [5.22, 5.6, 0xffd894]] as const)
    for (let i = 0; i < 28; i++) {
      const p = (n: number, q: number): P => [Math.cos((n / 28) * tau) * q, 0.03, -Math.sin((n / 28) * tau) * q];
      m.quad(p(i, q0), p(i, q1), p(i + 1, q1), p(i + 1, q0), { tex: 'roving', tint: c.shade(tint, i % 2 ? 1 : 0.92), solid: false, cell: 99, glow: 0.3 }, [[0, q0 / 2], [0, q1 / 2], [0.7, q1 / 2], [0.7, q0 / 2]]);
    }
  m.box(d[0], 0, -8, 4, 2, 2.8, wood, 'bn');
  c.stair(m, d[0], 0, -4, 3, 1.99, 2.6, { ...wood, tint: 0xe8a074 });

  // Shelves all the way about, but for the door; and what is on them.
  const q = R - 1.5,
    way = [Math.PI / 2 - 0.34, Math.PI / 2 + 0.34],
    rnd = c.chance(m, 1, 1, 1),
    p = (a: number, q: number, h: number): P => [Math.cos(a) * q, h, -Math.sin(a) * q];
  let no = 0;
  for (const [j, y] of [1.6, 4.4, 7.2, 10].entries()) {
    const low = j < 2,
      [a0, a1] = low ? [way[1], way[0] + tau] : [0, tau],
      n = low ? 24 : 28;
    for (let i = 0; i < n; i++) {
      const [a, b] = [c.mix(a0, a1, i / n), c.mix(a0, a1, (i + 1) / n)];
      m.quad(p(a, q, y + 0.24), p(a, R, y + 0.24), p(b, R, y + 0.24), p(b, q, y + 0.24), { ...wood, tint: 0xe89c78, cell: 99 }, [[0, 0], [0, 0.6], [0.8, 0.6], [0.8, 0]]);
      m.quad(p(b, q, y), p(a, q, y), p(a, q, y + 0.24), p(b, q, y + 0.24), { ...wood, tint: 0xffc48c, glow: 0.34, cell: 99 }, [[0, 0], [0.8, 0], [0.8, 0.1], [0, 0.1]]);
      m.quad(p(a, R, y), p(a, q, y), p(b, q, y), p(b, R, y), { ...wood, tint: 0xc08088, glow: 0.24, cell: 99 }, [[0, 0], [0, 0.6], [0.8, 0.6], [0.8, 0]]);
      const mid = (a + b) / 2,
        t = ((((mid - way[1]) % tau) + tau) % tau) / tau,
        [x, , z] = p(mid, R - 0.8, 0);
      no++;
      // Number eleven would stand due south, on the second.
      if (j === 1 && Math.abs(mid - Math.PI * 1.5) < 0.14) continue;
      const w = 0.36 + rnd() * 0.16,
        h = 1.05 + rnd() * 0.6,
        tint = c.shade(blend(hue(t), 0xfff0d8, rnd() * 0.22), 0.8 + rnd() * 0.24);
      // A flask, a narrow vial or a jam pot. A single reflection
      // down the shoulder, turned a little away from the centre.
      const neck = [0.59, 0.33, 0.78][no % 3],
        shoulder = [0.46, 0.34, 0.69][no % 3],
        lip = y + 0.24 + h * 0.82;
      m.clip(x, y + 0.24, z, w * 1.62, h, w * 1.62, 'glass');
      if (!(i % 3)) m.bar(p(a, q + 0.17, y), p(a, q + 0.17, y + 2.8), 0.12, { ...flat(0x572e42, 0.34), tex: 'plank' }, 6);
      m.quad(p(a, 9.12, y + 0.23), p(b, 9.12, y + 0.23), p(b, 9.12, y + 2.77), p(a, 9.12, y + 2.77), { ...flat(0x512844, 0.26), double: true });
      m.bar(p(mid + 0.018, 8.49 - w, y + 0.24 + h * 0.17), p(mid + 0.018, 8.49 - w, y + 0.24 + h * shoulder), 0.028, flat(0xfff4d4, 1.35), 4);
      c.turned(m, x, lip - 0.044, z, [[0, w * neck], [0.04, w * neck + 0.085], [0.11, w * neck + 0.085], [0.13, w * neck]], 8, flat(0xffcf77, 0.92), { caps: false });
      c.turned(m, x, y + 0.24, z, [[0, w * 0.84], [h * 0.15, w], [h * shoulder, w], [h * (shoulder + 0.12), w * neck], [h * 0.82, w * neck]], 7, { tex: 'plain', tint, solid: false, cell: 99, glow: 0.62 + rnd() * 0.4 }, { caps: false, turn: no });
      c.turned(m, x, lip, z, [[0, w * neck], [h * 0.12, w * neck], [h * 0.2, w * neck * 0.88]], 6, { tex: 'plain', tint: 0xf4d8b0, solid: false, cell: 99, glow: 0.2 }, { caps: 'top' });
    }
    for (let i = 0; i < 6; i++) m.lamp(...at(way[1] + ((i + 0.5) / 6) * tau, y + 1, 2.6), hue((i + 0.5) / 6), 5.5, j ? 1.6 : 2.2);
  }
  // Where it stood there is a ring in the dust.
  c.tube(m, c.ring(0, 4.66, 8.5, 0.42, { n: 16 }), 0.03, flat(0xffe0b8, 0.7), { n: 3, caps: false });

  // The pull: whoever sees it has had hold of it before they thought.
  m.bar([0, 15, 0], [0, 3.1, 0], 0.09, { tex: 'twist', tint: 0xffc85c, solid: false, cell: 99, glow: 0.4 }, 6);
  c.turned(m, 0, 2.5, 0, [[0, 0.24], [0.2, 0.34], [0.46, 0.3], [0.66, 0.1]], 8, flat(0xff4c4c, 0.5), { caps: false });
  c.turned(m, 0, 2.36, 0, [[0, 0.27], [0.16, 0.27]], 8, flat(0xffd468, 0.7), { caps: false });
  c.turned(m, 0, 1.5, 0, [[0, 0.42], [0.4, 0.34], [0.88, 0.22]], 9, { tex: 'roving', tint: 0xff4c4c, solid: false, cell: 99, glow: 0.5, double: true }, { caps: false });
  m.lamp(0, 4.4, 0, 0xffc88c, 13, 3.4);
  m.lamp(0, 12, 0, 0xffd8a0, 13, 2);

  r.mark('spawn.th-19', d[0], 0.08, -3.81, -0.14);
  soundingJar(m, r);
  m.box(0, 0, 5, 1.6, 0.9, 1.6, { ...wood, tint: 0xe8a074 }, 'b');
  r.mark('gap', 0, 4.7, 8.6);
  r.mark('notion', 0, 0.9, 5);
  r.mark('page', -4, 0, 3);
  marks(r, 'jar', [[4, 0, 0], [2, 0, 3], [-3, 0, -1]]);
}
