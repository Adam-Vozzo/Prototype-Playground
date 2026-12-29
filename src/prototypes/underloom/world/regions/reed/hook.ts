/** A draw-in hook hangs from the Crown. One last end rests in
 * the crook, just at hand height. The shears still lie beside it. */
import { deco, k, tau, tube, type Mason, type P } from './comb';

const blue = deco({ tex: 'reedSteel', tint: 0x151836, glow: 0.38 });
const pale = { ...blue, tint: 0xffeed6, glow: 0.87 };
const brass = { ...blue, tint: 0xd99050, glow: 0.62 };
const sun = deco({ tex: 'twist', tint: 0xffbb42, glow: 0.94, uv: 0.47 });
const knot = { ...sun, tint: 0xa33839, glow: 0.62 };

export function hook(m: Mason) {
  // In the plane facing the incoming thread. Keep the shank to the
  // east of the sightline from the last row down to the woven valley.
  const at = (u: number, y: number, r = 0): P => [1.85 + 0.64 * u + r * 0.77, y, 11.44 + 0.77 * u - r * 0.64];
  const arc = (i: number, offset = 0): P => {
    const a = -1.1 + i / 24 * (1.1 + Math.PI / 2);
    return at(1.37 * Math.sin(a), 2.94 - 1.45 * Math.cos(a), offset);
  };
  for (const [offset, radius, coat] of [[0, 0.258, blue], [0.218, 0.051, pale], [-0.218, 0.06, brass]] as const) {
    const points = Array.from({ length: 25 }, (_, i) => arc(i, offset));
    points.push(at(1.37, 6.8, offset), at(1.37, 9.3, offset));
    tube(m, points, radius, coat, { n: 10 });
  }
  m.bar(arc(0), at(-0.93, 3.05), 0.223, brass, 12, 0.028);
  for (const [a, b, r, coat] of [
    [6.42, 6.76, 0.37, brass], [6.76, 8.92, 0.31, knot], [8.92, 9.34, 0.39, brass],
  ] as const) m.bar(at(1.37, a), at(1.37, b), r, coat, 14);
  for (let j = 0; j < 5; j++) m.bar(at(1.37, 6.94 + j * 0.43), at(1.37, 7.01 + j * 0.43), 0.33, sun, 12);
  const eye = Array.from({ length: 29 }, (_, j) => at(1.37 + 0.7 * Math.sin(j * tau / 28), 10.24 - 1.03 * Math.cos(j * tau / 28)));
  tube(m, eye, 0.174, blue, { n: 10 });
  for (const s of [-1, 1]) m.bar(at(1.37, 11.21), at(1.37 + s * 3.8, 31.98), 0.094, k.bone, 7);
  // The one bright ply runs over the crook and up to the beam.
  // A second colour in its twist makes the turn visible against day.
  m.bar(at(0, 1.69), [3.5, 31.96, 14.34], 0.127, sun, 9);
  for (let i = 0; i < 2; i++) tube(m, Array.from({ length: 401 }, (_, j): P => {
    const t = j / 400, a = 40 * tau * t + i * Math.PI;
    return [1.85 + t * 1.65 + 0.116 * Math.cos(a), 1.69 + t * 30.27, 11.44 + t * 2.9 + 0.116 * Math.sin(a)];
  }), 0.033, i ? { ...sun, tint: 0xffec8b } : { ...knot, tint: 0xc3611d }, { n: 5, caps: false });
  for (const h of [3.34, 6.36]) {
    for (const u of [-1, 1]) m.bar(at(1.37, h + u * 0.12), at(1.37, h + u * 0.12 + 0.066), 0.321, brass, 12);
    m.bar(at(1.37, h - 0.06), at(1.37, h + 0.12), 0.32, knot, 12);
  }
  for (let j = -2; j <= 2; j++) {
    const wrap: P[] = [];
    for (let i = 0; i <= 16; i++) {
      const a = i * tau / 16;
      wrap.push(at(j * 0.096, 1.51 + 0.254 * Math.cos(a), 0.254 * Math.sin(a)));
    }
    tube(m, wrap, 0.056, sun, { n: 6 });
  }
  tube(m, [at(0, 1.69), [1.65, 1.33, 11.26], [1, 1.1, 10.4], [0.68, 0.63, 10.38], [0.32, 0.15, 11], [0, 0.085, 11.97]], 0.067, sun, { n: 8 });
  // A bight of loose red lies on the hem between the shears and
  // the end in the hook. Two turns, still waiting to be drawn tight.
  const tie: P[] = [[-3.45, 0.19, 6.68], [-3.04, 0.094, 7.18], [-2.65, 0.2, 7.82]];
  for (let i = 0; i <= 54; i++) {
    const t = i * tau / 54;
    tie.push([-1.7 - 0.99 * Math.cos(t), 0.107 + 0.068 * Math.cos(t), 9.13 + 0.54 * Math.sin(t * 2)]);
  }
  tie.push([-2.35, 0.147, 9.86], [-1.47, 0.118, 10.25], [-0.34, 0.11, 10.22], [0.54, 0.41, 10.49]);
  tube(m, tie, 0.061, { ...knot, tint: 0xe64623 }, { n: 7 });
  m.lamp(1, 1.7, 10.4, 0xffac52, 6.8, 3.7);
}

/** A pair of sprung shears, the flat ground on each blade catching
 * the light, the larger bow wrapped in the last lengths of red wool. */
export function shears(m: Mason) {
  m.at(-4.4, 0, 6.6, 1.15, () => {
    for (const s of [-1, 1]) {
      const y = s < 0 ? 0.15 : 0.29;
      m.at(0, 0, 0, s * 0.176, () => {
        m.prism([[-0.29, 0.23], [0.29, 0.23], [0.065, -2.84], [-0.065, -2.84]], y - 0.12, y, { ...blue, solid: 'metal' });
        m.quad([s * 0.14, y + 0.017, 0], [s * 0.268, y + 0.017, 0], [s * 0.06, y + 0.017, -2.84], [0, y + 0.017, -2.84],
          { ...pale, double: true });
        const ring = (i: number): P => {
          const a = i * tau / 32;
          return [s * (0.53 + 0.49 * Math.cos(a)), y + 0.098 + 0.11 * Math.sin(a), 1.55 + (s < 0 ? 0.91 : 0.72) * Math.sin(a)];
        };
        tube(m, [[0, y - 0.03, 0.12], [s * 0.26, y + 0.06, 0.44], ring(24)], 0.13, blue, { n: 10 });
        tube(m, Array.from({ length: 33 }, (_, j) => ring(j)), 0.109, s < 0 ? knot : brass, { n: 9 });
        for (let j = 1; j < 15; j += 2) m.bar(ring(j), ring(j + 0.35), 0.12, s < 0 ? brass : blue, 8);
      });
    }
    m.bar([0, 0.19, 0], [0, 0.38, 0], 0.28, brass, 16);
    m.bar([0, 0.37, 0], [0, 0.42, 0], 0.146, blue, 6);
  });
}
