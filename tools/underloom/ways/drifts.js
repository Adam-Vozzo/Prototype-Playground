/** Ways through the Drifts that aren't made of walking and jumping. See tools/underloom/drive.js. */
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
const lane = [...bales, on(-12.5, 30, 'sprint', 9), on(-8, 33, 'sprint', 9)],
  over = [[0.3, 8, 14.6], [0.3, 8, 6.2], [0.3, 8.9, 1.6], [0.3, 8, -2.6], drum, [0.3, 14, -14.4], rest('dr-8'), 'dr-8'];
// To the attic: up the stair to the middle floor, round by the desks, and up the steep one.
const up = [rest([8.8, 9, -2.8]), [-11.2, 9, -17.8], [-12.2, 9.7, -17.6], [-12.4, 14, -12], rest('dr-6'), 'dr-6'];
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
/** Up a face of cork: three pins from `foot`, thrown at `spots`, then from hand to hand, and from the last of them on to `top`. World points. */
async function pinned(d, foot, spots, top) {
  const { p, w, g } = d,
    y0 = w.here.p(0, 0, 0).y;
  if (!(await d.find([foot], 'the foot of the cork'))) return false;
  const was = d.tilt;
  d.tilt = -1;
  for (const at of spots) {
    d.press('aim');
    for (let i = 0; i < 18; i++) d.aim(at), await d.frame();
    d.press('aim', false);
    await d.wait(0.6);
  }
  d.tilt = was;
  g.rigging.pitch = 0.2;
  const bars = g.things.all.filter((e) => e.tags?.has('pin') && e.bar).map((e) => e.bar).sort((a, b) => a.a.y - b.a.y);
  d.log.push(`  ${bars.length} pins in the cork at ${bars.map((b) => (b.a.y - y0).toFixed(1))}, its top at ${(top.y - y0).toFixed(1)}`);
  if (bars.length < spots.length) return d.fail('a pin did not hold');
  for (const b of bars) {
    const under = b.a.clone().lerp(b.b, 0.6);
    let held = false;
    for (let go = 0; go < 3 && !held; go++) {
      if (p.grounded) await towards(d, under, () => flat(under, p.pos) < 0.25, { most: 4 });
      held = await towards(d, under, (t) => t > 0.15 && p.move === 'pole', { jump: true, most: 1.8 });
    }
    if (!held) return d.fail(`missed the pin at ${(b.a.y - y0).toFixed(1)}`);
    await d.wait(0.25);
  }
  for (let go = 0; go < 3; go++) if (await towards(d, top, () => p.grounded && p.pos.y > top.y - 0.4, { jump: true, most: 3 })) return true;
  return d.fail('did not get from the last pin to the top');
}
/** Up a pillar of cork to the shelf at about `top`. */
const cork = (cx, cz, R, top) => async (d) => {
  const on = (a, q, y) => d.w.here.p(cx + Math.sin(a) * q, y, cz + Math.cos(a) * q),
    seen = [];
  for (let a = 0; a < 6.28; a += 0.08) {
    const hit = d.g.solids.ray(on(a, R + 0.6, top + 1.6), { x: 0, y: -1, z: 0 }, 2.6);
    if (hit) seen.push([a, top + 1.6 - hit.distance]);
  }
  if (!seen.length) return d.fail(`no shelf near ${top}`);
  const [mid, shelf] = seen[Math.floor(seen.length / 2)];
  return pinned(d, on(mid - 1.35, R + 2.6, 1.6), [[1.75, 4.5], [1.35, 2.5], [0.95, 0.5]].map(([a, y]) => on(mid - a, R * 0.96, shelf - y)), on(mid, R + 0.5, shelf));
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
  return pinned(d, at(-3.4, 0, 6.4), [at(-4, 3.3, 9.58), at(-3.4, 5.3, 9.58), at(-2.8, 7.1, 9.58)], at(-2.8, 7.7, 10));
};
/** A jump to a place not far off. */
const hop = (x, y, z) => async (d) => {
  const to = d.w.here.p(x, y, z);
  return (await towards(d, to, (t) => t > 0.3 && d.p.grounded && Math.abs(d.p.pos.y - to.y) < 0.5 && flat(to, d.p.pos) < 1.2, { jump: true, most: 4 })) || d.fail(`did not get across to ${x},${y},${z}`);
};
// Out of the pit, by the stair along the far wall.
const stair = [[9.6, 0.6, -2.4], [11.4, 0.9, -1], [11.4, 8, 11.8]];
// Up out of the White Den: over the lid of a bin while the lint lies, and round by the foot of the stair when it has gone.
const den = (d) => d.go(d.g.save.events['#carder'] ? [[-9.4, 0, 17], [12, 0.3, 17], [19.9, 0.2, 11.4]] : [[4, 2.2, 9.6], [11.2, 2.1, 8.8], [12.4, 2.8, 8.6], [18, 2.8, 8.2], [19.9, 2.3, 7.9]]);
// And down again. With nothing soft left below, by the stairs.
const down = (d) => d.go(d.g.save.events['#carder'] ? [[9.8, 14, -19.9], [18.6, 8.4, -19.6], [19.4, 8.4, -8], [19.9, 8.4, -2.4], [19.9, 0.2, 11.4], [12, 0.3, 17], [-9.4, 0, 17], rest('dr-5'), 'dr-5'] : [rest('dr-5'), 'dr-5']);
export default {
  'drifts.ermineden': { 'dr-16>dr-5': [down], 'dr-5>dr-16': [den, [19.9, 8.4, -3], [19.2, 8.4, -8], [19.2, 8.4, -16.4], rest('dr-16'), 'dr-16'] },
  'drifts.walk': { 'dr-4>dr-6': [...lane, rest('dr-6'), 'dr-6'], 'dr-4>dr-5': [...lane, rest('dr-5'), 'dr-5'],
    // Down beside the mill's window, and home with the wind behind you.
    'dr-5>dr-4': [[12, 18, -36.9], [11.2, 0.4, -33.6, 'drop'], rest('dr-4'), 'dr-4'] },
  // Low, under the feeder, where the draught is.
  'drifts.mill': {
    '>dr-7': [[-3.7, 0.1, -9], [-3.7, 0, -13.9, 'sprint'], [-3.7, 0, -20, 'slide'], 'dr-7'],
    'dr-14>dr-6': up,
    'dr-7>dr-6': [[-3.7, 0, -18.6, 'sprint'], [-3.7, 0, -11, 'slide'], ...up],
    'dr-7>dr-14': [[-3.7, 0, -18.6, 'sprint'], [-3.7, 0, -11, 'slide'], rest('dr-14'), 'dr-14'],
  },
  // The columns are lagged with cork.
  'drifts.needleroom': { 'dr-8>dr-9': [board, [-2.4, 0, 12.4, 'drop'], rest('dr-9'), 'dr-9'] },
  'drifts.pickerhall': {
    '>dr-notion-quilt': [rest([-13.4, 1.3, 6]), hook([-13.4, 1.3, 6], [-7.3, 13.8, 6], [-14.3, 12, 6], 'dash')],
    // With the ladder, the north side of the cork pillar and the wall form a chimney.
    'dr-9>dr-10': [
      (d) => d.p.has('ladder')
        ? d.go([...(d.at.z > 0 ? [[-10, 1.5, -13.6, 'drop']] : []), [9.9, 1.8, -13.6], fold([9.9, -11.5], [9.9, -15.4], 14.5, [13.6, -13]), [13.6, 10, -13]])
        : d.go([cork(10, -10, 1.5, 9.1), hop(13.6, 10, -10.6)]),
      rest('dr-10'), 'dr-10',
    ],
  },
  'drifts.drums': { 'dr-7>dr-8': over, 'dr-warm>dr-8': [...stair, ...over], 'dr-warm>dr-7': [...stair, rest('dr-7'), 'dr-7'] },
};
