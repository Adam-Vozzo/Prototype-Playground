import { K } from '../../paint/mesher';
import type { Dresser } from '../chunk';

/** Grey-box stand-in. */
export const dressTouge: Dresser = ({ leg, from, to, rng, solid }) => {
  for (let s = from; s < to; s += 9) for (const side of [-1, 1]) {
    if (leg.inTunnel(s)) continue;
    const f = leg.at(s), d = side * (f.half + 4 + rng.next() * 14), h = 20 + rng.next() * 12;
    const [x, y, z] = leg.place(s, d, -14) as [number, number, number];
    solid.near(s, d, h / 2).use({ color: [0.3 + rng.next() * 0.2, 0.3 + rng.next() * 0.15, 0.36], kind: K.FOLIAGE, seed: rng.next() });
    solid.box(x, y, z, f.heading, 4, h, 4);
  }
};
