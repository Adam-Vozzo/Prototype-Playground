import { K } from '../../paint/mesher';
import type { Dresser } from '../chunk';

/** Grey-box stand-in. */
export const dressInner: Dresser = ({ leg, from, to, rng, solid }) => {
  for (let s = from; s < to; s += 24) for (const side of [-1, 1]) {
    if (leg.inTunnel(s)) continue;
    const f = leg.at(s), d = side * (f.half + 12 + rng.next() * 16), h = 24 + rng.next() * 60;
    const [x, y, z] = leg.place(s, d, -14) as [number, number, number];
    solid.near(s, d, h / 2).use({ color: [0.3 + rng.next() * 0.2, 0.3 + rng.next() * 0.15, 0.36], kind: K.WINDOWS, seed: rng.next() });
    solid.box(x, y, z, f.heading, 18, h, 18);
  }
};
