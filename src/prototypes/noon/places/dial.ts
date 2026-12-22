/**
 * The Dial. Where you begin. A blade a hundred and forty metres tall, and north
 * of it a pit with an island. At noon the blade's shadow lies straight across.
 */
import { boxHull } from '../kit';
import type { PlaceSpec } from '../types';

const X = 1200, Z = 0;
export const dial: PlaceSpec = {
  id: 'dial',
  name: 'The Dial',
  line: 'Noon is a place.',
  x: X, z: -20, r: 70, flat: 92, level: 2,
  pits: [{ shape: 'box', x: X, z: -52, hw: 34, hd: 22 }],
  build(b) {
    const y = b.y, k = b.kit();
    k.box('#f3e2c0', X, y, Z, 5, 140, 1.6);
    b.add(k);
    b.solid({ kind: 'box', x: X, z: Z, hw: 2.5, hd: 0.8, y0: y, y1: y + 140 });
    b.caster(boxHull(X, y, Z, 5, 140, 1.6));
    b.orb({ id: 'dial', x: X, y: y + 1.4, z: -90 });
  },
};
