/**
 * Ways round Selvage that the walker in tools/underloom/drive.js can't think of: up between the staves of the still heddle, and up it by its
 * rings. Points are in the room's own space. Everything here is real input; `d` is the driver.
 */
import { fold } from './thrums.js';

const at = (d, x, y, z) => d.w.here.p(x, y, z),
  flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const decks = [0, 17, 35, 53, 71, 88],
  half = (i) => (i % 2 ? 2.8 : -0.8);

/** From one stave to the other, up through the open half of the next deck, and off on to its shut half. */
const lift = (i) => async (d) => {
  const { p } = d,
    high = decks[i + 1],
    z = half(i + 1),
    y0 = at(d, 0, 0, 0).y;
  let side = 1;
  for (let t = 0; t < 40; t += 1 / 30) {
    const up = p.pos.y - y0;
    if (up > high + 0.5) {
      d.press('jump', false);
      for (let k = 0; k < 60; k++) {
        d.lean(at(d, 3, 0, half(i)), 1, false);
        // Still on a stave: leaning along it only slides down it. Off, and across.
        if (p.move === 'cling') {
          d.press('jump', false);
          await d.frame();
          d.press('jump');
        }
        await d.frame();
        if (p.grounded && p.pos.y - y0 > high - 0.4) return d.still(), true;
      }
      if (p.pos.y - y0 < high - 1) continue;
    }
    // Hands on the turns of line at the foot: they lead over them and up the stave's outside, where there is nothing across. Let go, and begin with the other.
    if (p.move === 'ledge') {
      side = p.pos.x > at(d, 3, 0, 0).x ? -1 : 1;
      d.press('jump', false);
      for (let k = 0; k < 20; k++) {
        d.lean(at(d, 3, 0, z), 1, false);
        await d.frame();
      }
    }
    d.lean(at(d, side > 0 ? 4.2 : 1.8, 0, z), 1, false);
    if (p.grounded && p.move === 'ground') {
      // Let go first: a jump that has been held since the last one is no jump.
      d.press('jump', false);
      await d.frame();
      d.press('jump');
    }
    if (p.move === 'cling') {
      side = p.pos.x > at(d, 3, 0, 0).x ? -1 : 1;
      d.lean(at(d, side > 0 ? 4.2 : 1.8, 0, z), 1, false);
      d.press('jump', false);
      await d.frame();
      d.press('jump');
      for (let k = 0; k < 5; k++) await d.frame();
    }
    await d.frame();
  }
  d.still();
  d.failed.push(`selvage.mooring: lift ${i + 1} got us to ${(p.pos.y - y0).toFixed(1)} m of ${high}`);
  return false;
};
/** Turn the camera to a point and give it time to come round: the line goes for what is in the middle of the picture. */
async function look(d, to, frames) {
  for (let i = 0; i < frames; i++) {
    const eye = d.g.camera.position;
    d.g.rigging.yaw = Math.atan2(to.x - eye.x, to.z - eye.z);
    d.g.rigging.pitch = Math.atan2(eye.y - to.y, Math.hypot(to.x - eye.x, to.z - eye.z));
    await d.frame();
  }
}
/** Drawn to a ring, and let go of by it a little above. In the air there is time for one look at the next. */
const ring = (x, y, z) => async (d) => {
  const { p } = d;
  // The driver's own aim looks down at what is up, unless told.
  const was = d.tilt;
  d.tilt = -1;
  for (let i = 0; i < 3; i++) {
    await look(d, at(d, x, y, z), p.grounded ? 16 : 8);
    const before = d.failed.length;
    if (await d.line([x, y, z], { hold: false })) return (d.tilt = was), await d.until(() => p.move !== 'swing', 2.4), true;
    if (i < 2 && p.grounded) d.failed.length = before;
    else break;
  }
  d.tilt = was;
  return false;
};
const land = (x, y, z, near = 2) => async (d) => {
  const to = at(d, x, y, z);
  for (let t = 0; t < 5; t += 1 / 30) {
    if (d.p.grounded && flat(to, d.p.pos) < near && Math.abs(d.p.pos.y - to.y) < 1) return d.still(), true;
    d.lean(to, Math.min(1, flat(to, d.p.pos)), false);
    await d.frame();
  }
  d.still();
  d.failed.push(`${d.w.here.id}: wanted to land at ${x},${y},${z}, came down at ${d.p.pos.clone().sub(at(d, 0, 0, 0)).toArray().map((n) => n.toFixed(1))}`);
  return false;
};
/** Three rings to a deck, and a nest to come down in after each of the first two. */
const rings = (i) => {
  const y = decks[i],
    h = decks[i + 1] - y,
    [a, b] = [y + h * 0.28, y + h * 0.66];
  return [[7.2, y, 4.2], ring(11, a, 1), land(11.4, a - 1.7, -3), ring(11, b, 1.2), land(11.4, b - 1.7, 5), ring(9.9, y + h + 1.4, 1.2), land(7, y + h, 0)];
};

/** Let the walker find its own way, but only as far as this: left to itself it goes over the roofs and gets stuck. */
const up = (point, what) => (d) => d.find([at(d, ...point)], what);
const toHut = [[3, 0, 6], [3, 0, half(1)], lift(0), lift(1)];
/** From the gate straight along the gangway, on to the big landing. */
const planks = (d) => (d.at.x > 9 && d.at.z > 9 && d.at.y < 5 ? [[10, 0, 11.6], [8, 0, 7.2]] : []);
/** The window in the slates: open it over the breast on the landing's edge, and then over that, over the coaming, and in. */
const window = [
  [-4.7, 0, 8.4],
  async (d) => {
    d.still();
    if (!(await d.until(() => d.g.things.all.some((e) => e.kind === 'window'), 2))) return d.fail('there is no window');
    d.press('use');
    await d.wait(0.1);
    d.press('use', false);
    await d.wait(2);
    const to = at(d, -8, 0, 10);
    for (let t = 0; t < 8 && d.w.here.id === 'selvage.mooring' && d.at.y > -2; t += 1 / 30) {
      d.lean(to, 1, false);
      d.press('jump', d.p.grounded ? Math.round(t * 30) % 4 > 0 : d.p.vel.y > 0);
      await d.frame();
    }
    d.press('jump', false);
    return d.still(), true;
  },
  'cr-behind',
];
const roundStave = [[3, 35, 5.2], [-0.4, 35, 5.2]];

/** The lace gate goes up for whoever comes from the quay, and only then is there a way on through it. */
const home = [
  [-18, 2, -39.6], [-12.4, 2, -40.6], [-6, 2, -41.6], [0, 2, -39.4], [1.4, 0, -33],
  async (d) => {
    const up = await d.until(() => d.g.save.flags['gate.goods'], 6, 'the lace gate');
    await d.wait(2.2);
    return up;
  },
  [2, 0, -26],
];
/** From the street it is up only if somebody has come home by it. The walker is put down anywhere, so here that has happened. */
const out = [
  async (d) => {
    if (d.g.save.flags['gate.goods']) return true;
    d.g.save.flags['gate.goods'] = 1;
    d.g.save.doors['cr-hoist'] = 1;
    return await d.wait(2.4), true;
  },
  up([2, 0, -26], 'the lace gate'),
  [1.4, 0, -33], [0, 2, -39.4], [-6, 2, -41.6], [-12.4, 2, -40.6], [-21, 2, -39.7],
];

const all = {
  // Up Quillon's stair, out on the balcony, round the buttons to the thimble, over the belt to the seat in the heddle; then its three rings.
  'selvage.town': {
    // On to Oakum's roof, into the steam, and hold the hat open.
    '>se-spool-kettle': [
      (d) => d.find([at(d, 13, 7.2, 2.6)], 'the kettle'),
      async (d) => {
        const to = at(d, 13.2, 17.4, 0.2);
        d.lean(to);
        await d.tap('jump', 0.3);
        d.press('jump');
        const there = await d.until(() => (d.lean(to), d.g.save.taken['se-spool-kettle']), 9);
        d.press('jump', false);
        return there || d.fail(`the steam got one no higher than ${d.at.y.toFixed(1)}`);
      },
    ],
    '>se-mooring': [
      up([-7.6, 5.05, -6.2], 'the head of the stair'),
      up([-12.6, 5.1, -15.6], "Quillon's floor"),
      up([-15.6, 7.6, -18.4], 'half way up inside'),
      up([-7.9, 9.8, -18.4], 'the balcony'),
      up([-9.2, 11.0, -14.8], 'a button'),
      up([-11.6, 12.2, -13.6], 'a button'),
      up([-14.5, 13.5, -13.0], 'a button'),
      up([-17.1, 14.6, -14.1], 'a button'),
      up([-16.9, 16.6, -17.4], 'a button on the thimble'),
      up([-16.5, 17.8, -20.2], 'a button on the thimble'),
      up([-14.2, 19.0, -21.8], 'a button on the thimble'),
      up([-12.6, 20.7, -19], 'the thimble'),
      up([-16.4, 24.3, -42.6], 'the seat in the heddle'),
      (d) =>
        d.go(
          d.p.has('catch')
            ? [ring(-15.8, 28.6, -43.5), land(-14, 26.7, -44.1), ring(-17.4, 34, -42.3), land(-19.1, 32.2, -41.8), ring(-19.3, 38.4, -45.2), land(-19.7, 34, -46)]
            : // Between the two bones under the ledge: past the bar across them, and from the top of that.
              [up([-19.7, 25.3, -43], 'the sail under the ledge'), fold([-18.6, -42.95], [-20.8, -42.95], 29.7, [-19.7, -44]), fold([-18.6, -43.8], [-20.8, -43.8], 34.4, [-19.7, -46])],
        ),
      'se-mooring',
    ],
  },
  'selvage.cellar': {
    // The press listens for a bell.
    '>se-pocket-cellar': [
      (d) => d.find([at(d, -9.7, 0, 3.2)], 'the press'),
      async (d) => (await d.tap('toll'), await d.wait(2.4), true),
    ],
  },
  'selvage.mooring': {
    // The harbour-master's hut is two decks up. Go round the south end of the stave.
    '>se-page-mooring': [
      (d) => d.go([...planks(d), ...(d.p.has('ladder') ? toHut : [...rings(0), ...rings(1), [7, 35, 5.2]])]),
      ...roundStave, [-0.4, 35, 1.4],
    ],
    '>ha-moor': [
      (d) => {
        const hut = d.at.y > 34;
        if (!d.p.has('ladder')) return d.go([...(hut ? [...roundStave].reverse() : [...planks(d), ...rings(0), ...rings(1)]), ...[2, 3, 4].flatMap(rings)]);
        return d.go([...(hut ? [...roundStave].reverse() : [...planks(d), ...toHut]), [3, 35, half(3)], lift(2), lift(3), lift(4), [3, 88, -3.2], [7.3, 88, -3], [7.3, 88, 5]]);
      },
      [8, 88, 8.2], [12.9, 88, 16.2],
    ],
    'se-mooring>cr-behind': [(d) => d.go(planks(d)), [3, 0, 7.4], ...window],
    // Off the north-west side, where there is nothing in the way, down to the big landing, and round to the window.
    'ha-moor>cr-behind': [[7.6, 88, 7.6], [3, 88, 6.4], [-1.6, 88, 4], [-2, 88, 0], [-4, 1, -4, 'drop'], [-3.6, 0, 4], ...window],
    // The same way down, and that is home.
    'ha-moor>se-mooring': [[7.6, 88, 7.6], [3, 88, 6.4], [-1.6, 88, 4], [-2, 88, 0], [-4, 1, -4, 'drop'], [-3.6, 0, 4], [3, 0, 7.4], [8, 0, 7.3], [11.4, 0, 12.8]],
  },
};
const town = all['selvage.town'];
// Down again as one came up, through Quillon's house: over the balcony's rail there is only a drop.
const down = [up([-7.9, 9.8, -18.4], 'the balcony'), up([-15.6, 7.6, -18.4], 'half way down inside'), up([-12.6, 5.1, -15.6], "Quillon's floor"), up([-7.6, 5.05, -6.2], 'the head of the stair')];
for (const id of ['th-gate', 'se-hatch', 'se-berth', 'se-stove']) town['se-mooring>' + id] = [...down, ...(town['>' + id] ?? [id])];
for (const id of ['th-gate', 'se-hatch', 'se-berth', 'se-stove', 'se-mooring']) town['cr-hoist>' + id] = [...home, ...(town['>' + id] ?? [id])];
town['>cr-hoist'] = [...out, 'cr-hoist'];
export default all;
