/**
 * What tools/underloom/drive.js can't think of in the Treadles: a lake that is a lift, wheels, a bell to ride down in, and which way is up under a lid.
 */
import { rings } from './thrums.js';

/** Stand at the n-th of the marks a shape left as wheels (given here by hand) and turn it. */
const wheel = (at, what) => async (d) => {
  if (!(await d.find([d.w.here.p(...at)], what))) return false;
  return d.use('lever');
};
/** Up between the two piers by the gallery's gap, hand to hand, and off the west one over the top of the east one: it is the lower, and the walk goes on from it. */
async function piers(d) {
  const { p } = d,
    own = () => p.pos.clone().sub(d.w.here.p(0, 0, 0));
  let to = 9.8;
  for (let n = 0; n < 900 && !(p.grounded && own().y > 22.7); n++) {
    const at = own(),
      held = p.move === 'cling' || p.move === 'ledge';
    if (held) to = at.x < 8.6 ? (at.y > 23 ? 12 : 9.8) : 7.4;
    d.lean(d.w.here.p(to, 0, -10.1), 1, false);
    d.press('jump', (held || (p.grounded && at.y < 20)) && n % 8 < 4);
    await d.frame();
  }
  d.still();
  return own().y > 22.7 || d.fail('not up between the piers');
}
const WHEELS = [[-3, 26, 10.4], [10.6, 19.5, 6.6], [6.4, 13, -10.6], [-10.6, 6.5, -3.6], [-10.4, 0, -1.2]],
  STOPS = [25, 18.5, 12, 5.5, 0];
const surface = (d) => {
  const z = d.g.solids.zone('water', d.w.here.p(0, 0.2, 0));
  return z ? z.box.max.y - d.w.here.p(0, 0, 0).y : 0;
};
const stands = (n) => (d) => d.until(() => Math.abs(surface(d) - STOPS[n]) < 0.3, 14, `the water to stand at ${STOPS[n]}`);
/** From the top landing to the floor, a landing at a time, on the lake. */
const down = [0, 1, 2, 3].flatMap((i) => [wheel(WHEELS[i], `wheel ${i + 1}`), stands(i + 1)]);
/** Let it in, and go up with it. */
const up = [wheel(WHEELS[4], 'the wheel at the bottom'), stands(0)];

export default {
  'treadles.drygallery': {
    // Between the two piers, and along the piece of walk that held to the window. With a line, by the eyes.
    '>tr-1': [
      (d) => d.find([d.w.here.p(9, 15.7, -8.2)], 'the end of the walk'),
      async (d) => {
        if (!d.p.has('ladder')) return rings([[14, 24.6, -6.4], [18.8, 25.2, -7.4]], [22.4, 21.2, -7.5])(d);
        return (await piers(d)) && d.to(15.4, 23.2, -10) && d.to(22.2, 21.3, -7.8, 'jump sprint');
      },
      'tr-1',
    ],
  },
  'treadles.windlass': {
    'tr-1>tr-2': [...down, 'tr-2'],
    'tr-1>tr-3': [...down, 'tr-3'],
    'tr-2>tr-1': [...up, 'tr-1'],
    'tr-3>tr-1': [...up, 'tr-1'],
  },
};
