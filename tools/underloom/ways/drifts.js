/** Ways through the Drifts that aren't made of walking and jumping. See tools/underloom/drive.js. */
import { burst, fling, land } from './hands.js';
import { fold } from './thrums.js';
const DT = 1 / 30;
/** To a place on the ground, however deep the lint lies there today. */
const on = (x, z, how = '', from = 14) => (d) => {
  const top = d.w.here.p(x, from, z),
    hit = d.g.solids.ray(top, { x: 0, y: -1, z: 0 }, 20);
  return d.to(x, from - (hit?.distance ?? 10), z, how, null);
};
/** Up the lane against the wind, at a run, from one bale to the next. */
const bales = Array.from({ length: 9 }, (_, i) => -16.6 + i * 5).flatMap((z) => [on(-13.1, z - 2.2, 'sprint'), on(-12.4, z - 0.6, 'sprint'), on(-12.6, z + 1.6, 'sprint')]);
/** On to a slat of the drum that goes round, and off it at the top. */
const drum = async (d) => {
  const { g, w, p } = d,
    end = w.here.p(0, 0, -9).z;
  for (let t = 0; t < 14 && p.pos.z > end; t += DT) {
    g.rigging.yaw = Math.PI;
    g.input.virtual.y = p.grounded ? 0.35 : 0.6;
    await d.frame();
  }
  d.still();
  return p.pos.z <= end || d.fail('the drum did not carry him over');
};
/** The rest by a way of its own: to a door, or to a point of the room. */
const rest = (at) => (d) => (typeof at === 'string' ? d.walk(at, 'walk') : d.find([d.w.here.p(...at)], at.join(', ')));
export const lane = [...bales, on(-12.5, 30, 'sprint', 9), on(-8, 33, 'sprint', 9)],
  turning = [[0.3, 8, 14.6], [0.3, 8, 6.2], [0.3, 8.9, 1.6], [0.3, 8, -2.6], drum],
  over = [(d) => d.go(d.g.save.events['#carder'] ? [[4.6, 8, 7], [4.6, 14.5, -5], [4.6, 14, -14.4]] : [...turning, [0.3, 14, -14.4]]), rest('dr-8'), 'dr-8'];
// To the attic: up the stair to the middle floor, round by the desks, and up the steep one.
const up = [rest([10.2, 0.1, 15.4]), rest([8.8, 9, -2.8]), [-11.2, 9, -17.8], [-12.2, 9.7, -17.6], [-12.4, 14, -12], rest('dr-6'), 'dr-6'];
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Hold on towards a point until `done`; `jump`: with the button down at the start. */
async function towards(d, at, done, { jump = false, most = 3 } = {}) {
  if (jump) d.press('jump');
  for (let t = 0; t < most; t += DT) {
    if (done(t)) return d.press('jump', false), d.still(), true;
    if (t > 0.45) d.press('jump', false);
    d.lean(at, Math.min(1, flat(at, d.p.pos) * 1.6), false);
    await d.frame();
  }
  d.press('jump', false);
  d.still();
  return false;
}
/**
 * Up a face of cork with one pin, which is all that a hero is sure to have here: throw it over where one stands, up to it, off it on to the next place
 * to stand, and call it back by reaching for it. `steps`: where to throw, and where that leads to. World points.
 */
async function pinned(d, foot, steps) {
  const { p, w, g } = d,
    y0 = w.here.p(0, 0, 0).y,
    stuck = () => g.things.all.find((e) => !e.gone && e.state === 'stuck' && e.tags?.has('pin') && e.bar);
  if (!(await d.find([foot], 'the foot of the cork'))) return false;
  const was = d.tilt;
  for (const [at, top] of steps) {
    d.tilt = -1;
    for (let go = 0; go < 3; go++) {
      d.press('aim');
      // The first reach calls the pin back, and only the next throws it.
      for (let i = 0; i < 24; i++) d.aim(at), await d.frame();
      const empty = p.pins < 1;
      d.press('aim', false);
      await d.wait(0.7);
      if (!empty && stuck()) break;
    }
    d.tilt = was;
    g.rigging.pitch = 0.2;
    const bars = g.things.all.filter((e) => !e.gone && e.state === 'stuck' && e.tags?.has('pin') && e.bar).map((e) => e.bar),
      b = bars.sort((q, r) => q.a.distanceTo(at) - r.a.distanceTo(at))[0];
    d.log.push(`  a pin in the cork at ${b ? (b.a.y - y0).toFixed(1) : 'no height'}, meant for ${(at.y - y0).toFixed(1)}`);
    if (!b) return d.fail('the pin did not hold');
    const under = b.a.clone().lerp(b.b, 0.6);
    let held = false;
    for (let go = 0; go < 3 && !held; go++) {
      if (p.grounded) await towards(d, under, () => flat(under, p.pos) < 0.25, { most: 2 });
      held = await towards(d, under, (t) => t > 0.15 && p.move === 'pole', { jump: true, most: 1.8 });
    }
    if (!held) return d.fail(`missed the pin at ${(b.a.y - y0).toFixed(1)}`);
    await d.wait(0.25);
    let there = false;
    for (let go = 0; go < 3 && !there; go++) there = await towards(d, top, () => p.grounded && p.pos.y > top.y - 0.4, { jump: true, most: 3 });
    if (!there) return d.fail(`did not get from the pin to ${(top.y - y0).toFixed(1)}`);
    await d.wait(0.3);
  }
  return true;
}
/** Up a pillar of cork with one pin, to the lowest of its shelves, and then by those: `ups` are their heights. */
const cork = (cx, cz, R, ups) => async (d) => {
  const on = (a, q, y) => d.w.here.p(cx + Math.sin(a) * q, y, cz + Math.cos(a) * q),
    shelves = ups.map((up) => {
      const seen = [];
      for (let a = -Math.PI; a < Math.PI; a += 0.08) {
        const hit = d.g.solids.ray(on(a, R + 0.6, up + 0.9), { x: 0, y: -1, z: 0 }, 1.6);
        if (hit) seen.push([a, up + 0.9 - hit.distance]);
      }
      return seen[Math.floor(seen.length / 2)];
    });
  if (shelves.some((s) => !s)) return d.fail(`no shelf at one of ${ups}`);
  const [[mid, low], ...more] = shelves;
  if (!(await pinned(d, on(mid - 0.6, R + 2.6, 1.6), [[on(mid - 1.2, R * 0.96, low - 0.4), on(mid - 0.2, R + 0.5, low)]]))) return false;
  for (const [a, y] of more) if (!(await d.find([on(a, R + 0.5, y)], `the shelf at ${y.toFixed(1)}`))) return false;
  return true;
};
/** Put one pin high in the cork and use it as a ring. Jump from the hanging pin towards the lip. */
const hook = (foot, aim, top, how = '') => async (d) => {
  if (!(await d.to(...foot))) return false;
  const target = d.w.here.p(...aim),
    was = d.tilt;
  d.tilt = -1;
  try {
    d.press('aim');
    for (let i = 0; i < 24; i++) d.aim(target), await d.frame();
    d.press('aim', false);
    await d.wait(0.6);
    const pin = d.g.things.all.find((e) => !e.gone && e.tags.has('pin') && e.bar && e.bar.a.distanceTo(target) < 2);
    if (!pin) return d.fail('the high pin did not hold');
    const tip = pin.bar.b;
    for (let i = 0; i < 16; i++) d.aim(tip), await d.frame();
    if (!(await d.line(d.own(tip).toArray(), { hold: false }))) return false;
  } finally {
    d.tilt = was;
  }
  await d.wait(0.3);
  d.lean(d.w.here.p(...top));
  d.press('jump');
  await d.wait(0.35);
  return d.to(...top, how);
};
/** Over the notice board. */
const board = (d) => {
  if (d.p.has('catch')) return hook([-3.4, 0, 6.4], [-3.4, 7.35, 9.58], [-3.4, 7.7, 10])(d);
  const at = (x, y, z) => d.w.here.p(x, y, z);
  return pinned(d, at(-6.6, 0, 6.6), [[at(-6.9, 3.4, 9.58), at(-5.7, 4.14, 9.2)], [at(-4.1, 7.1, 9.58), at(-3.6, 7.7, 10)]]);
};
/** A jump to a place not far off. */
const hop = (x, y, z) => async (d) => {
  const to = d.w.here.p(x, y, z);
  return (await towards(d, to, (t) => t > 0.3 && d.p.grounded && Math.abs(d.p.pos.y - to.y) < 0.5 && flat(to, d.p.pos) < 1.2, { jump: true, most: 4 })) || d.fail(`did not get across to ${x},${y},${z}`);
};
/** Is the chain down already? Whoever let the lid go from above finds it so. */
const hangs = (d) => [...d.g.solids.bars].some((b) => b.b.y - b.a.y > 9 && flat(b.a, d.w.here.p(0, 0, 0)) < 1);
/** Up the chain over the flue, with nothing but one's hands. */
const chain = (high) => async (d) => {
  // The breath under one takes a jump further up than one meant: a short one, straight at it.
  const by = d.w.here.p(3, 1.6, 0);
  d.press('jump');
  for (let t = 0; t < 3 && d.p.move !== 'pole'; t += DT) {
    if (t > 0.1) d.press('jump', false);
    d.lean(by, 0.5, false);
    await d.frame();
  }
  if (d.p.move !== 'pole') return d.fail('did not get hold of the chain');
  const top = d.w.here.p(0, high, 0).y;
  for (let t = 0; t < 40 && d.p.move === 'pole' && d.p.pos.y < top; t += DT) {
    d.g.input.virtual.y = 1;
    await d.frame();
  }
  d.still();
  return d.p.pos.y > top - 0.3 || d.fail(`came off the chain at ${d.at.y.toFixed(1)}`);
};
// Up to the gallery of the Picker Hall. With the ladder, the north side of the cork pillar and the wall form a chimney, as far as the sill of the great
// window, and from there it is two steps. With a pin, up the cork, by its shelves.
const gallery = (d) =>
  d.p.has('ladder')
    ? d.go([...(d.at.z > 0 ? [[-10, 1.5, -13.6, 'drop']] : []), [10, 1.8, -13.6], fold([10, -11.5], [10, -15.4], 6.9, [8.5, -14.9]), [8.9, 5.7, -14.8], (d) => d.wait(0.3), hop(11.3, 7.9, -14.8), [11.9, 7.9, -14.7], (d) => d.wait(0.3), hop(13.6, 10, -14)])
    : d.go([cork(10, -10, 1.5, [5.2, 7.3, 9.2]), hop(13.6, 10, -10.6)]);
/** To the lid of the flue, and it opens: by the ring over it, or up the wall beside the rungs and across to the weight. */
const lift = async (d) => {
  const at = (x, y, z) => d.w.here.p(x, y, z);
  if (d.p.has('catch')) {
    if (!(await d.find([at(-5.4, 20.2, -1)], 'the edge of the lid'))) return false;
    const was = d.tilt;
    d.tilt = -1;
    const held = await d.line([0, 24.6, 0], { most: 1.5 });
    d.tilt = was;
    if (!held) return false;
    // It lets go under one, or one swings over to the far side and steps off.
    await d.until(() => d.p.grounded, 6);
    return d.at.y < 1 || d.go([[3.6, 0.1, 0, 'drop']]);
  }
  if (!(await d.find([at(-0.2, 21.3, -12.2)], 'the foot of the rungs'))) return false;
  // Three times off the brick, and from the third across on to the perch.
  const perch = at(1.4, 25.4, -12.4),
    face = at(-0.2, 0, -14);
  let up = false;
  for (let go = 0; go < 3 && !up; go++) {
    for (let t = 0, n = 0; t < 4 && d.at.y < 24.6; t += DT, n++) {
      d.lean(face, 1, false);
      d.press('jump', n % 10 < 7);
      await d.frame();
    }
    d.press('jump', false);
    await d.frame();
    up = await towards(d, perch, () => d.p.grounded && d.at.y > 25.2, { jump: true, most: 2.5 });
  }
  if (!up) return d.fail('did not get from the wall to the perch');
  if (!(await d.to(1.9, 25.4, -12.3))) return false;
  await d.use();
  await d.wait(1.5);
  return d.go([[1.9, 20.6, -9.6, 'drop'], [2, 0.1, -2.6, 'drop']]);
};
// Out of the pit, by the stair along the far wall.
const stair = [[9.6, 0.6, -2.4], [11.4, 0.9, -1], [11.4, 8, 11.8]];
// Up out of the White Den: over the lid of a bin while the lint lies, and round by the foot of the stair when it has gone.
const den = (d) => d.go(d.g.save.events['#carder'] ? [[-9.4, 0, 17], [12, 0.3, 17], [19.9, 0.2, 11.4]] : [[4, 2.2, 9.6], [11.2, 2.1, 8.8], [12.4, 2.8, 8.6], [18, 2.8, 8.2], [19.9, 2.3, 7.9]]);
// And down again. With nothing soft left below, by the stairs.
const down = (d) => d.go(d.g.save.events['#carder'] ? [[9.8, 14, -19.9], [18.6, 8.4, -19.6], [19.4, 8.4, -8], [19.9, 8.4, -2.4], [19.9, 0.2, 11.4], [12, 0.3, 17], [-9.4, 0, 17], rest('dr-5'), 'dr-5'] : [rest('dr-5'), 'dr-5']);
// Between the engines there is a stair, once the lint has sunk off it. Until then one goes round by the lane.
const gap = [[-8.4, 5.4, -16.6], [-5.8, 5.2, -18.9], [0.6, 0, -24.8], [2.2, 0, -27]];
const out = (d) => d.go(d.g.save.events['#carder'] ? gap : lane);
const home = (d) => d.go(d.g.save.events['#carder'] ? [...gap].reverse() : [[4.4, 0.8, -25], [4.4, 2.2, -4], [6, 2.8, 14], [3.4, 3.2, 29], [-7, 3.6, 32.4], [-12.4, 4, 28], [-12.6, 4.6, 14], [-12.5, 5.9, -1.4], [-12.5, 6.9, -12]]);
export default {
  'drifts.ermineden': { 'dr-16>dr-5': [down], 'dr-5>dr-16': [den, [19.9, 8.4, -3], [19.2, 8.4, -8], [19.2, 8.4, -16.4], rest('dr-16'), 'dr-16'] },
  'drifts.walk': { 'dr-4>dr-6': [out, rest('dr-6'), 'dr-6'], 'dr-6>dr-4': [home, rest('dr-4'), 'dr-4'], 'dr-4>dr-5': [...lane, rest('dr-5'), 'dr-5'],
    // Down beside the mill's window, and home with the wind behind you.
    'dr-5>dr-4': [[12, 18, -36.9], [11.2, 0.4, -33.6, 'drop'], home, rest('dr-4'), 'dr-4'] },
  // Low, under the feeder, where the draught is.
  'drifts.mill': {
    '>dr-7': [[-3.7, 0.1, -9], [-3.7, 0, -13.9, 'sprint'], [-3.7, 0, -20, 'slide'], 'dr-7'],
    'dr-14>dr-6': up,
    'dr-7>dr-6': [[-3.7, 0, -18.6, 'sprint'], [-3.7, 0, -11, 'slide'], ...up],
    'dr-7>dr-14': [[-3.7, 0, -18.6, 'sprint'], [-3.7, 0, -11, 'slide'], rest('dr-14'), 'dr-14'],
  },
  // The columns are lagged with cork.
  // Along the loft to the stair and not over its rail, and round the end of what lies on the floor.
  'drifts.belt': {
    // The slide comes out beside the head of the stationary belt.
    'dr-eye>cr-belt': [[-22.52, 18.5, 10.53], [-22.56, 14, 4.67], [-24.2, 14, 3.88], [-25, 14, 1], [-21, 13.6, 0.3], [-5, 9, 0.35], [3, 6.85, 0.3], [18, 2.6, 0.3], (d) => d.walk('cr-belt', 'walk'), 'cr-belt'],
  },
  'drifts.fold': {
    // Through the back of the teasel, onto the pine chest, one pin in the hanging sack.
    'wray>dr-eye': [
      [4.48, 0, -5.65], [5.9, 0, -7.85], [7.55, 0, -9.6], [8.84, 0, -9.62], [10.22, 1.34, -7.94, 'jump'],
      (d) => {
        const r = d.w.here;
        return pinned(d, r.p(10.22, 1.34, -7.94), [[r.p(10.34, 3, -9.6), r.p(9.98, 4.5, -10.77)]]);
      },
      [9.4, 4.5, -10.95], 'dr-eye',
    ],
    '>wray': [[8.8, 6, 8.6], [10.1, 6, 7.6], [10.1, 0.1, -1.4], [8.4, 0, -1.6], [7.3, 0, -0.4], [7.2, 0, 1.2], [6.2, 0, 1.6], [5.2, 0, 0.6], (d) => d.find([d.w.here.p(3.8, 0, -4.7), d.w.here.p(2.6, 0, -3.2)], 'Wray')],
  },
  'drifts.needleroom': { 'dr-8>dr-9': [board, [-2.4, 4.8, 12.2, 'drop'], [-0.1, 2.9, 12.2, 'drop'], [1.6, 0, 13.6, 'drop'], rest('dr-9'), 'dr-9'] },
  'drifts.pickerhall': {
    // With the line, straight up to it. Without, up the cork and round by what is left of the floor.
    '>dr-notion-quilt': [(d) => d.go(d.p.has('catch') ? [rest([-13.4, 1.3, 6]), hook([-13.4, 1.3, 6], [-7.3, 13.8, 6], [-14.3, 12, 6], 'dash')] : [gallery, rest([-14.3, 12, 6])])],
    'dr-9>dr-10': [gallery, rest('dr-10'), 'dr-10'],
    // The same, and then the long way round: over what is left of the floor on the east side, and up the stair in the south.
    'dr-9>dr-13': [gallery, rest('dr-13'), 'dr-13'],
  },
  // A pull on the chain lets the lid down, and then the chain is the way up: by the hands, and off it at the lip.
  'drifts.vent': {
    'dr-14>dy-vent': [lift, rest('dy-vent'), 'dy-vent'],
    'dy-vent>dr-14': [[-1.2, 0, 0], (d) => hangs(d) || d.use(), (d) => d.until(() => hangs(d), 4, 'the chain to come down'), [-1.6, 0, 0], chain(22.6), hop(-5.6, 20.2, -1.5), rest('dr-14'), 'dr-14'],
  },
  // The comb store is packed up to the lintel.
  'drifts.thicket': { '>dr-patch-thicket': [burst([14.3, 0.2, 19.4], [19.4, 0.3, 19.4])] },
  // Lit with the hat's own flame, and what lies there shows itself.
  'drifts.whiteout': {
    '>dr-temper-white': [
      async (d) => {
        const lamp = d.g.things.all.find((e) => e.planned === 'white-lamp');
        if (!lamp) return d.g.things.all.some((e) => e.planned === 'dr-temper-white') || d.fail('there is no lamp');
        if (!(await d.find([lamp.pos.clone()], 'the lamp'))) return false;
        d.p.flame || (await d.tap('wick'));
        await d.wait(0.4);
        return (await d.use('lever')) && (await d.wait(1), true);
      },
    ],
  },
  'drifts.drums': {
    // Off the last drum at a sprint, and thrown from the top of the jump.
    '>waste-belt': [
      (d) => (d.g.save.events['#carder'] ? d.go([rest([4.4, 13.6, -9.4])]) : d.go([(d) => d.at.y > 2 || d.go(stair), rest([0.3, 8, 14.6]), ...turning])),
      (d) => fling([12.2, 15.9, -2], 0, d.g.save.events['#carder'] ? { steep: 38, run: 7.5 } : { steep: 55, run: 6.4 })(d),
      land(12.2, 15.9, -2, 1.8),
    ],
    'dr-7>dr-8': over, 'dr-warm>dr-8': [...stair, ...over], 'dr-warm>dr-7': [...stair, rest('dr-7'), 'dr-7'] },
};
