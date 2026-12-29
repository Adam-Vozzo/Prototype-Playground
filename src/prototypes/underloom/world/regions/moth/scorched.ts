/**
 * By the way out of the Eaten Hall: a lamp like the four in Dam Tinea's room, that something very large flew into. It is bent in the middle, its hood is
 * stove in, and round it lies the whole of whoever that was, printed in the white dust that comes off a moth. She does it again if one lets her.
 */
import { blend, WOOL } from './coats';
import { deco, shade, tube, type Coat, type Mason, type P } from './wood';

const white = (n: number): Coat => deco({ tex: WOOL, tint: blend(0xb8a8c4, 0xfffaf4, n), glow: 0.16 + 0.26 * n, double: true });

export function scorched(m: Mason, x: number, z: number, ground: (x: number, z: number) => number, yaw: number) {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)],
    // a: to her left, l: towards her head. Laid on whatever is under it.
    at = (a: number, l: number, up = 0.05): P => {
      const [X, Z] = [x + a * c + l * s, z - a * s + l * c];
      return [X, ground(X, Z) + up, Z];
    };
  // Four wings, in ribs, each as wide as what it lies between: dust takes the print of a feather and not of what is between two.
  for (const e of [-1, 1])
    for (const [from, to, long, root, n] of [[0.12, 1.16, 3.1, 0.35, 13], [1.3, 2.3, 2.3, -0.4, 10]] as const)
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1),
          a = from + (to - from) * k,
          far = long * (0.86 + 0.14 * Math.cos((k - 0.35) * 4)) * (1 - 0.07 * ((i * 7) % 3)),
          w = ((to - from) / n) * 0.36,
          p = (q: number, off: number): P => at(e * (0.28 + Math.cos(a + off - 0.35) * q), root + Math.sin(0.35 - a + off * 0.6 + 0.75) * q * 0.9);
        for (let j = 0; j < 4; j++) {
          const [q0, q1] = [0.3 + (far - 0.3) * (j / 4), 0.3 + (far - 0.3) * ((j + 0.86) / 4)];
          m.quad(p(q0, -w), p(q0, w), p(q1, w), p(q1, -w), white(j === 3 ? 1 : 0.35 + 0.15 * j));
        }
      }
  // What was between them, and the combs of her feelers.
  for (let i = 0; i < 7; i++) {
    const l = -1.5 + i * 0.36,
      w = 0.34 * Math.sin(((i + 1) / 8) * Math.PI) + 0.1;
    m.quad(at(-w, l), at(w, l), at(w * 0.94, l + 0.27), at(-w * 0.94, l + 0.27), white(0.7));
  }
  for (const e of [-1, 1]) for (let i = 0; i < 6; i++) {
    const [a, l] = [e * (0.2 + i * 0.13), 1.15 + i * 0.17];
    m.quad(at(a, l), at(a + e * 0.05, l + 0.05), at(a + e * 0.3, l - 0.12), at(a + e * 0.26, l - 0.17), white(0.8));
  }
  // The lamp: stood where her head came down, and leans the way she was going.
  const [bx, by, bz] = at(0, 1.25, 0),
    to = (h: number, out: number): P => [bx + s * out, by + h, bz + c * out],
    iron = deco({ tex: 'iron', tint: 0x6e7488, glow: 0.12 });
  m.lathe(bx, by, bz, [[0, 0.3], [0.12, 0.26], [0.2, 0.09]], 9, iron);
  tube(m, [to(0.1, 0), to(0.8, 0.03), to(1.18, 0.16), to(1.32, 0.5), to(1.2, 1.05), to(0.98, 1.4)], 0.075, iron, { n: 7 });
  m.at(...to(0.86, 1.52), yaw, () => {
    // Its cup on its side, the hood stove in, and soot where the flame was.
    m.lathe(0, -0.1, 0, [[0, 0.1], [0.06, 0.25], [0.16, 0.22]], 9, iron);
    m.lathe(0.07, 0.12, 0.1, [[0, 0.28], [0.07, 0.2], [0.05, 0.05]], 9, deco({ tex: 'iron', tint: shade(0x6e7488, 0.8) }));
    m.lathe(0, 0.03, 0, [[0, 0.12], [0.1, 0.06], [0.12, 0]], 7, deco({ tint: 0x1c1420 }));
  });
  m.lamp(...at(0, 0.4, 2.2), 0xe8dcff, 6, 1.1);
}
