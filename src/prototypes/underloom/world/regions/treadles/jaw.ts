/**
 * What is left of a young pike, on the top step of the Eel Race: somebody has stood a hatpin up in its mouth, and it never shut it again. The roof of the
 * mouth is still red. The big one, next door, has the same roof to his. Nothing in the room says so.
 */
import { deco, shade, tilted, tube, turned, type Coat, type Mason, type P } from './bed';

const bone = (tint = 0xe6e0c8): Coat => deco({ tex: 'plain', tint, glow: 0.14, double: true }),
  red = (tint = 0xd83018): Coat => deco({ tex: 'plain', tint, glow: 0.72, double: true });
/** Half as wide as that, so far along the bill: a duck's, more than a fish's. */
const wide = (t: number) => 0.5 - 0.3 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.5) + 0.07 * Math.sin(t * Math.PI) + (t > 0.9 ? -(t - 0.9) * 1.3 : 0);

/** One jaw, from its hinge along +z: `up` 1 the upper, with the skull behind it, -1 the lower. */
function jaw(m: Mason, up: 1 | -1) {
  const L = 1.7,
    n = 8,
    across = [-1, -0.7, -0.3, 0, 0.3, 0.7, 1],
    at = (i: number, a: number, inner: number): P => {
      const t = i / n,
        w = wide(t) * (1 - inner * 0.16);
      return [a * w, up * ((up > 0 ? 0.34 : 0.2) * (1 - 0.75 * t) * Math.sqrt(1 - a * a * 0.96) * (1 - inner * 0.5)), t * L];
    };
  for (let i = 0; i < n; i++)
    for (let j = 0; j < across.length - 1; j++) {
      const [a, b] = [across[j], across[j + 1]];
      m.quad(at(i, a, 0), at(i, b, 0), at(i + 1, b, 0), at(i + 1, a, 0), bone(shade(0xe6e0c8, 0.86 + 0.14 * ((i + j) % 3))));
      m.quad(at(i, a, 1), at(i, b, 1), at(i + 1, b, 1), at(i + 1, a, 1), red(shade(0xd83018, 0.84 + 0.16 * (i % 2))));
    }
  // Teeth: one long, two short, all the way round.
  for (const s of [-1, 1])
    for (let i = 1; i < 14; i++) {
      const t = i / 14,
        tall = i % 3 ? 0.09 : 0.2;
      m.bar([s * wide(t) * 0.96, 0, t * L], [s * wide(t) * 0.9, -up * tall, t * L + 0.02], 0.03, bone(0xfffaea), 4, 0.004);
    }
}

/** (x, y, z) under its hinge, its nose along `yaw`. */
export function propped(m: Mason, x: number, y: number, z: number, yaw: number) {
  m.at(x, y, z, yaw, () => {
    tilted(m, 0, 0.2, 0, 0, 0.02, 0, () => jaw(m, -1));
    tilted(m, 0, 0.42, 0, 0, -0.62, 0, () => {
      jaw(m, 1);
      // The rest of its head, and where it looked out.
      turned(m, 0, 0, -0.34, [[-0.18, 0.2], [0, 0.46], [0.2, 0.44], [0.38, 0.14]], 9, bone(0xd8d2ba));
      for (const s of [-1, 1]) turned(m, s * 0.33, 0.2, 0.02, [[0, 0.17], [0.06, 0.15], [0.03, 0.02]], 9, deco({ tint: 0x10181a }));
    });
    // The pin: in at the floor of the mouth, and out through the roof of it, with its glass head on.
    m.bar([0.03, 0.1, 1.0], [-0.02, 1.52, 1.0], 0.034, deco({ tex: 'iron', tint: 0xe8f0f0, glow: 0.4 }), 6);
    turned(m, -0.02, 1.5, 1.0, [[0, 0.05], [0.05, 0.17], [0.17, 0.2], [0.29, 0.14], [0.34, 0.02]], 10, deco({ tex: 'plain', tint: 0xffd070, glow: 0.8 }));
    // And behind it as much as the eels have left: a back, and the ribs of it.
    const spine = Array.from({ length: 12 }, (_, i): P => [0.12 * Math.sin(i * 0.5), 0.3 - 0.018 * i + 0.03 * Math.sin(i * 1.3), -0.6 - i * 0.27]);
    tube(m, spine, (t) => 0.09 - 0.055 * t, bone(0xd8d2ba), { n: 6 });
    spine.slice(0, 9).forEach(([a, h, b], i) => {
      const tall = 0.52 * Math.sin(((i + 2) / 12) * Math.PI);
      for (const s of [-1, 1]) tube(m, [[a, h, b], [a + s * tall * 0.7, h + 0.02, b - 0.08], [a + s * tall * 0.95, h - 0.22, b - 0.18]], (t) => 0.028 - 0.018 * t, bone(), { n: 4 });
      m.bar([a, h, b], [a, h + tall * 0.7, b - 0.16], 0.024, bone(), 4, 0.008);
    });
    const [tx, th, tz] = spine[11];
    for (const e of [-0.5, -0.28, 0, 0.28, 0.5]) m.bar([tx, th, tz], [tx, th + 0.12 + e * 0.8, tz - 0.55 + Math.abs(e) * 0.2], 0.026, bone(), 4, 0.006);
    m.lamp(0, 0.75, 0.9, 0xff6a40, 4.5, 1.5);
  });
}
