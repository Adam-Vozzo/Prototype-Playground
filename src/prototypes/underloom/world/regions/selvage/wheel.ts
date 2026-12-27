/**
 * The great wheel's body, from its own middle: quay.live.ts hangs it up and turns it, and in the dream of the opening it stands among the walls (town.ts).
 * It goes round its own z, and its two rims are not of a size: the one towards the town is a stride larger, so that from the street one looks past
 * its thickness into the dark of the cradles and on to the other.
 */
import { Matrix4 } from 'three';
import type { Coat, P } from '../../../areas/mason';
import type { Kit } from '../../../areas/selvage/kit';
import { WHEEL } from './quay';

const TAU = 2 * Math.PI;
/** Boards round it, in how many pieces. */
export const PIECES = 40;
/** A place on it: how far round from its lowest point, how far out, how far along its axle. */
export const round = (a: number, q: number, z: number): P => [Math.sin(a) * q, -Math.cos(a) * q, z];

/** What is worn on the rim's face lies this far before it. From the Mooring, a hundred metres away, less than this can't be told from the face itself, and flickers. */
const WORN = 0.045;
/** Two parts: the red, and the timber with its irons. `behind`: somebody will see it from the quay's side as well. */
export function greatWheel(k: Kit, behind = false): { rims(): void; frame(): void } {
  const { m } = k,
    R = WHEEL.r,
    n = PIECES,
    CRADLES = 28,
    /** Each rim: its outer edge, how broad, from z to z. */
    rim: [number, number, number, number][] = [[R, 1.3, 0.75, 1.55], [R - 1.75, 1.05, -1.35, -0.8]],
    at = round,
    red = [0xb42c1a, 0x9c2114, 0xc23a22, 0xa62818, 0x842014],
    near = [0x8e1e14, 0x7a170f, 0x9a2818, 0x821c12, 0x661610],
    plank = (tint: number, glow = 0): Coat => ({ tex: 'plank', tint, solid: false, cell: 9, uv: 3, glow }),
    /** A band of boards round it, from q0 out to q1 and from z0 to z1: red to look at, tarred where the thread runs. */
    band = (q0: number, q1: number, z0: number, z1: number, tint: (i: number) => number, back = false) => {
      for (let i = 0; i < n; i++) {
        const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU],
          c: Coat = { ...plank(tint(i), 0.22), uv: 2.2 },
          tar: Coat = { ...c, tint: 0x3c1512 };
        m.quad(at(a, q1, z1), at(b, q1, z1), at(b, q0, z1), at(a, q0, z1), c);
        if (back) m.quad(at(b, q1, z0), at(a, q1, z0), at(a, q0, z0), at(b, q0, z0), c);
        m.quad(at(a, q1, z0), at(b, q1, z0), at(b, q1, z1), at(a, q1, z1), c);
        m.quad(at(b, q0, z0), at(a, q0, z0), at(a, q0, z1), at(b, q0, z1), tar);
      }
    };
  const rims = () => {
    rim.forEach(([q, w, z0, z1], j) => {
      // Painted when it was built, and again where it was mended, so no two boards are of an age. Along both edges it is worn to the wood.
      // The nearer one is the darker: of two reds as deep as each other one doesn't see which is in front.
      band(q - w, q, z0, z1, (i) => (j ? red : near)[(i * 7 + j * 2) % 5], behind);
      for (let i = 0; i < n; i++)
        for (const [e, o] of [[q, -0.09], [q - w, 0.07]]) {
          if ((i * 5 + j) % 7 === 0) continue;
          const [a, b] = [((i + 0.06) / n) * TAU, ((i + 0.5 + ((i * 3) % 5) * 0.1) / n) * TAU];
          m.quad(at(a, e, z1 + WORN), at(b, e, z1 + WORN), at(b, e + o, z1 + WORN), at(a, e + o * 0.4, z1 + WORN), { ...plank(0xc08a62, 0.1), double: true });
        }
    });
    band(R * 0.5, R * 0.5 + 0.55, 0.85, 1.25, (i) => red[(i * 5 + 1) % 5], true);
  };
  const irons: Coat = { tex: 'iron', tint: 0x5c5250, solid: false, cell: 9 };
  const frame = () => {
    const oak = plank(0x4c3a36);
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.25) / 8) * TAU;
      rim.forEach(([q, w], j) => {
        if (j && i % 2) return;
        const z = j ? -1.05 : 1.05;
        k.beam(at(a, 1.2, z), at(a, q - w / 2, z), 0.62, 0.4, { ...oak, tint: i % 3 ? 0x5e4840 : 0x6a5044 }, 'tb');
        // Struts from the inner ring to the outer one, a pair to each spoke.
        if (!j) for (const t of [-1, 1]) k.beam(at(a, R * 0.53, z), at(a + (t * TAU) / 21, q - w, z), 0.3, 0.26, oak, 'tb');
      });
    }
    for (let i = 0; i < 16; i++) k.beam(at(((i + 0.5) / 16) * TAU, R * 0.53, -1.05), at(((i + 0.5) / 16) * TAU, R * 0.53, 1.05), 0.26, 0.26, oak, 'tb');
    // Where two boards meet, a strap of iron over the joint and round its edge, with a bolt at each end as big as a fist.
    rim.forEach(([q, w, , z1], j) => {
      for (let i = 0; i < n; i += j + 1) {
        const a = (i / n) * TAU,
          half = 0.11;
        m.with(new Matrix4().makeRotationZ(a), () => {
          m.box(0, -q - 0.05, z1 + 0.02, half * 2, w + 0.1, 0.16, irons, 'n');
          if (!j) for (const y of [-q + 0.2, -q + w - 0.32]) m.with(new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, y + 0.06, z1 + 0.09), () => m.lathe(0, 0, 0, [[0, 0.13], [0.06, 0.12], [0.1, 0.04]], 6, { ...irons, tint: 0x8a7a70 }));
        });
      }
    });
    // Cradles between the two, as long as a cart: a floor that leans, and a wall on each side that stands out past the rim and takes the weight.
    const [[q0, w0, z0], [q1, w1, , z1]] = rim;
    for (let i = 0; i < CRADLES; i++) {
      const a = (i / CRADLES) * TAU,
        b = a + TAU / CRADLES - 0.1,
        c: Coat = { ...plank([0x7a5040, 0x6a4438, 0x86604a][i % 3]), double: true },
        dark: Coat = { ...c, tint: 0x33262a };
      m.quad(at(a, q0 - w0 - 0.25, z0), at(b, q0 - w0 - 0.25, z0), at(b, q1 - w1 + 0.1, z1), at(a, q1 - w1 + 0.1, z1), dark);
      m.quad(at(a, q0 - w0 - 0.5, z0), at(a, q1 - w1, z1), at(a - 0.03, R - 0.1, z1), at(a - 0.03, R + 0.95, z0), c);
      m.quad(at(a - 0.03, R - 0.02, 1.5), at(a - 0.03, R - 0.02, -0.7), at(a - 0.05, R + 1.05, -0.7), at(a - 0.05, R + 1.05, 1.5), { ...c, tint: 0x9a6c50 });
    }
    m.with(new Matrix4().makeRotationX(Math.PI / 2), () => {
      m.lathe(0, -1.5, 0, [[0, 1.5], [0.3, 1.9], [2.7, 1.9], [3, 1.5]], 12, plank(0x8c6448));
      m.lathe(0, -1.9, 0, [[0, 0.62], [5.2, 0.62]], 10, { ...plank(0x5a5048), tex: 'iron' });
      for (const y of [-1.35, 1.05]) m.lathe(0, y, 0, [[0, 1.96], [0.3, 1.96]], 12, { ...plank(0x7a6e62), tex: 'iron' }, false);
    });
  };
  return { rims, frame };
}
