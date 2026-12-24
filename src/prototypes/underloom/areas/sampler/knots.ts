/** Five French knots: numbered bells, each harder to reach than the last. */
import * as T from 'three';
import { prop } from '../../sim/props';
import { hue, numeral, thread, v3, type Yard } from './kit';
import { high } from './chain';
import { bays, needleEye, needleFrame, windowAt } from './frame';
import { ground, thimble } from './terrarium';
import * as plan from './plan';

export function frenchKnots(y: Yard) {
  const { m, game } = y;
  const knot = (n: number, at: T.Vector3, size = 0.95, yaw = 0) => prop(game, 'bell', at, { id: `knot-${n}`, pitch: 0.15 + n * 0.16, size, yaw, drop: 0.05 });
  /** A bent pin stuck in the ground with the bell on its crook. */
  const crook = (n: number, x: number, h: number, z: number, yaw: number) => {
    m.at(x, h, z, yaw, () => {
      thread(m, [v3(0, 0, 0), v3(0, 1.6, 0), v3(0, 2.3, 0.12), v3(0, 2.55, 0.5), v3(0, 2.42, 0.95)], 0.06, { tex: 'sm-steel', tint: 0xc9c4d0, solid: 'metal' }, 5);
      m.lathe(0, 0, 0, [[0, 0.4], [0.14, 0.34], [0.2, 0.1]], 8, { tex: 'sm-twist', tint: hue.dye, uv: 0.5 });
      numeral(m, n, 0, 0.75, 0.08, 0.62, 0);
    });
    knot(n, m.world(x + Math.sin(yaw) * 0.93, h + 2.42, z + Math.cos(yaw) * 0.93), 0.95, yaw);
  };
  // One: on top of the four-metre block. It is there to be seen.
  const a = plan.apron;
  crook(1, a.x - a.w / 2 + 0.7, 4, a.z + a.d / 2 - 1.5 - 7 * 2.9, 1.2);
  // Two: at the back of the thimble, in the Terrarium, where something else has thought of it.
  const g = ground(thimble.x, thimble.z),
    back = v3(thimble.x - Math.sin(thimble.yaw) * 1.7, g + 2.5, thimble.z - Math.cos(thimble.yaw) * 1.7);
  knot(2, back, 0.7);
  numeral(m, 2, thimble.x + Math.sin(thimble.yaw) * 2.75, g + 3.75, thimble.z + Math.cos(thimble.yaw) * 2.75, 0.7, thimble.yaw);
  // Three: in the only window.
  const w = bays[windowAt.seg];
  m.at(w.x, 0, w.z, w.yaw, () => {
    knot(3, m.world(-0.35, windowAt.y + 2.05, -1.9), 0.7);
    numeral(m, 3, -1.75, windowAt.y + 0.6, 0.15, 0.8, 0);
  });
  // Four: the shelf at the end of the climbing rings.
  crook(4, high.x - 7.6, high.y - 4, high.z - 0.6, 1);
  // Five: in the needle's eye.
  const f = needleFrame(),
    eye = needleEye();
  m.with(f.matrix.clone().setPosition(eye), () => {
    // A duckboard carries on at the needle's own slope from the crotch of the eye.
    m.box(0, -7.9, -1.05, 2.6, 10, 0.3, { tex: 'plank', tint: 0xa8957f, uv: 3, solid: 'wood' });
    for (let k = 0; k < 9; k++) m.box(0, -7.2 + k, -0.88, 2.4, 0.12, 0.08, { tex: 'plank', tint: 0x7f6d5c, uv: 3, solid: false });
  });
  // The crotch is a sharp fold; a level board across it gives the feet something to do.
  const fold = eye.clone().addScaledVector(f.along, -8).addScaledVector(f.up, -0.9);
  m.at(fold.x, fold.y + 1.05, fold.z, Math.atan2(f.along.x, f.along.z), () => m.box(0, 0, 0.1, 2.2, 0.2, 2.7, { tex: 'plank', tint: 0x9a8872, uv: 3, solid: 'wood' }));
  knot(5, eye.clone().add(v3(0, 1, 0)), 1.1);
  const sign = eye.clone().addScaledVector(f.along, -7).addScaledVector(f.up, 2.6).addScaledVector(new T.Vector3().setFromMatrixColumn(f.matrix, 0), -2.6);
  numeral(m, 5, sign.x, sign.y, sign.z, 1.1, Math.atan2(-f.along.x, -f.along.z));
}
