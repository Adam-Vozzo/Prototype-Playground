import { K } from '../../paint/mesher';
import type { Dresser } from '../chunk';

/** Grey-box stand-in. */
export const dressCoast: Dresser = ({ leg, from, to, rng, solid }) => {
  for (let s = from; s < to; s += 30) for (const side of [-1, 1]) {
    if (leg.inTunnel(s)) continue;
    const f = leg.at(s), d = side * (f.half + 8 + rng.next() * 20), h = 18 + rng.next() * 6;
    const [x, y, z] = leg.place(s, d, -14) as [number, number, number];
    solid.near(s, d, h / 2).use({ color: [0.3 + rng.next() * 0.2, 0.3 + rng.next() * 0.15, 0.36], kind: K.ROCK, seed: rng.next() });
    solid.box(x, y, z, f.heading, 8, h, 8);
  }
};
