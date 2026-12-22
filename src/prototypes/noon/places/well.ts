/**
 * The Well. A round hole with a red ball hung in it, out of reach. In the late
 * afternoon your shadow is long enough to go where you can't. Touch the ball
 * and the well turns inside out: its rings climb out of the ground.
 */
import type { Mesh } from 'three';
import type { PlaceSpec } from '../types';
import { crisp, pipe, settle } from './shapes';

const X = 1700, Z = 40, R = 9, DEEP = 5.2;
const COBALT = '#27479c', MILK = '#f7ecd2', TEAL = '#1f8f8a', NIGHT = '#241c52', SKY = '#8cc6cc';
const RINGS = [COBALT, MILK, TEAL, MILK, NIGHT];
const STEP = R / RINGS.length;
/** Heights of the ring tops once they are up. */
const TOPS = [5, 11.5, 19, 27.5, 38];

export const well: PlaceSpec = {
  id: 'well',
  name: 'The Well',
  line: 'Too far to reach, for you.',
  x: X, z: Z, r: 34, flat: 40, level: 3,
  pits: [{ shape: 'circle', x: X, z: Z, r: R }],
  build(b) {
    const y = b.y, day = b.day, k = b.kit();
    if (day === 0) {
      // The sea has the well. Its rings lie on the water like ripples that never spread.
      RINGS.forEach((c, i) => k.ring(c, X, 12.06, Z, R - i * STEP - 0.3, 0.17, 0, Math.PI * 2, 96));
      b.add(k);
      const deep = b.kit();
      pipe(deep, SKY, X, y - DEEP, Z, R + 0.6, R, DEEP + 0.3);
      deep.cyl(COBALT, X, y - DEEP - 0.2, Z, R, 0.2, R, 72);
      b.add(deep);
      return;
    }
    // Lip and lining: bands that count the way down.
    k.lathe(MILK, X, y, Z, crisp([[R + 1.1, -0.4], [R + 1.1, 0.16], [R - 0.02, 0.16], [R - 0.02, -0.5]]), 96);
    const bands = [SKY, COBALT, MILK, TEAL, NIGHT];
    bands.forEach((c, i) => {
      const h = DEEP / bands.length;
      k.lathe(c, X, y - 0.4 - (i + 1) * h, Z, [[R, h], [R, 0]], 96);
    });
    // A hoop the size of the well, hung high over it: the thing you see from far away.
    if (day === 1) k.ring(COBALT, X, y + 46, Z, R, 0.85, 0, Math.PI * 2, 96);
    b.add(k);

    const open = b.found('well');
    const rings: Mesh[] = RINGS.map((c, i) => {
      const q = b.kit(), ro = R - i * STEP - 0.02, ri = i === RINGS.length - 1 ? 0.001 : ro - STEP + 0.02;
      const len = (TOPS[i] - (i ? TOPS[i - 1] : -DEEP)) + 3;
      pipe(q, c, X, y - DEEP - len, Z, ro, ri, len, 96);
      // A darker seam under each rim, so the parts read as parts.
      if (day === 1) q.lathe(i % 2 ? COBALT : MILK, X, y - DEEP - 1.7, Z, crisp([[ro, 0], [ro + 0.07, 0], [ro + 0.07, 0.6], [ro, 0.6]]), 96);
      return b.add(q) as Mesh;
    });
    const base = rings.map((m) => m.position.y);
    const lift = (i: number, t: number) => (rings[i].position.y = base[i] + (TOPS[i] + DEEP) * t);

    if (day === 2) {
      // Loose hoops, breathing over a hole you can see the sky through.
      return {
        update(f) {
          rings.forEach((m, i) => {
            const s = open ? 1 : 0.55;
            m.position.y = base[i] + 14 + (i * 9 + 3) * s + Math.sin(f.time * 0.35 + i * 1.1) * 1.6;
            m.rotation.set(Math.sin(f.time * 0.21 + i) * 0.12, 0, Math.cos(f.time * 0.17 + i * 2) * 0.12);
          });
        },
      };
    }

    let t = open ? 99 : -1;
    const wall = { kind: 'cyl' as const, x: X, z: Z, r: R, y0: y - DEEP, y1: y + TOPS[0] };
    if (open) {
      b.solid(wall);
      rings.forEach((_, i) => lift(i, 1));
    }
    if (!open)
      b.orb({
        id: 'well', x: X, y: y - 2.35, z: Z, r: 1.15, byHand: false,
        onTouch() {
          t = 0;
          b.solid(wall);
        },
      });
    return {
      update(f) {
        if (t < 0 || t > 12) return;
        for (let i = 0; i < rings.length; i++) {
          const s = 1 + i * 0.75;
          if (t <= s && t + f.dt > s) b.sound('stone', X, y + 4, Z, 0.8, 1 + i * 0.22);
          lift(i, settle((t - s) / 3.2));
        }
        t += f.dt;
      },
    };
  },
};
