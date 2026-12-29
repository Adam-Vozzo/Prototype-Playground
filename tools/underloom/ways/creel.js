/**
 * Ways through the Creel that the walker in tools/underloom/drive.js can't think of: things that roll under you, a stair that sinks, threads one
 * runs along, rings, a chimney. Points are in the room's own space. Everything here is real input; `d` is the driver.
 */
import { breaks, fling, leap } from './hands.js';
import { fold } from './thrums.js';

const DOWN = { x: 0, y: -1, z: 0 },
  at = (d, x, y, z) => d.w.here.p(x, y, z),
  flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// The pale boards around the three sheet ends. Along the south wall the walker gets stuck on the bank behind the last sheet.
const washing = [[25, 0, 7], [21, 0, -0.6], [15.6, 0, 1], [11.6, 0, 6.4], [4, 0, 6.6], [-2, 0, -0.6], [-5, 0, -0.4], [-6.7, 0, 7]];

/**
 * Hold on towards a point until `done`. `jump`: press it at once; `leap`: press it when the point is that near; `free`: let go of the stick close by.
 */
async function towards(d, to, done, { jump = false, leap = 0, most = 12, free = false } = {}) {
  const last = d.p.pos.clone();
  let held = jump ? 0.45 : -1,
    was = 0,
    leapt = false;
  if (jump) d.press('jump');
  for (let t = 0; t < most; t += 1 / 30) {
    if (done(t)) return d.still(), true;
    d.lean(to, free ? Math.min(1, flat(to, d.p.pos)) : 1, false);
    if (leap && !leapt && d.p.grounded && flat(to, d.p.pos) < leap) (leapt = true), (held = 0.45), d.press('jump');
    if ((held -= 1 / 30) <= 0) d.press('jump', false);
    // At the end of a thread one has to let go of it.
    was = d.p.move === 'pole' && last.distanceTo(d.p.pos) < 0.02 ? was + 1 : 0;
    last.copy(d.p.pos);
    if (was > 9) (was = 0), (held = 0.3), d.press('jump');
    await d.frame();
  }
  d.still();
  d.failed.push(`${d.w.here.id}: wanted ${to.toArray().map((n, i) => +(n - at(d, 0, 0, 0).toArray()[i]).toFixed(1))}, still ${d.p.move} at ${d.at.toArray().map((n) => +n.toFixed(1))} after ${most} s`);
  return false;
}
/** On to what rolls, along with it, and off it at the end by a jump `leap` metres short of the point. */
const roll = (x, y, z, leap) => (d) => {
  const to = at(d, x, y, z);
  return towards(d, to, () => d.p.grounded && flat(to, d.p.pos) < 1.4 && Math.abs(d.p.pos.y - to.y) < 0.6, { leap, most: 16 });
};
/** Along a thread from its collar: to the edge the thread leaves by, a jump on to it, a run to its other end, and off on to the next floor. */
const thread = (a, b, from = null, end = 1.2) => {
  const far = Math.hypot(b[0] - a[0], b[2] - a[2]),
    along = (m) => a.map((n, i) => n + ((b[i] - n) * m) / far);
  return [
    (d) => {
      const to = at(d, ...(from ?? along(0.95)));
      return towards(d, to, (t) => flat(to, d.p.pos) < 0.25 || t > 2.5, { most: 3, free: true });
    },
    (d) => d.wait(0.2),
    (d) => towards(d, at(d, ...along(3.4)), (t) => t > 0.3 && d.p.move === 'pole', { jump: true, most: 2 }),
    (d) => {
      const to = at(d, ...b);
      return towards(d, to, () => flat(to, d.p.pos) < end || (d.p.grounded && d.p.move === 'ground' && d.p.pos.y > to.y - 1.5 && flat(to, d.p.pos) < 2.4), { most: 30 });
    },
  ];
};
/** Come down somewhere near a point, wherever one was thrown from. Off a wall one is still on, first. */
const land = (x, y, z, near = 1.8) => async (d) => {
  const to = at(d, x, y, z);
  const there = () => d.p.grounded && flat(to, d.p.pos) < near && Math.abs(d.p.pos.y - to.y) < 0.9;
  for (let i = 0; i < 3; i++) {
    if (d.p.move === 'cling') await towards(d, to, (t) => t > 0.25, { jump: true, most: 1 });
    if (!(await towards(d, to, () => there() || d.p.move === 'cling', { most: 7, free: true }))) return false;
    if (there()) return true;
  }
  return false;
};
/** A jump to somewhere, from whatever one stands or hangs on, with a run if there is room for one. */
const hop = (x, y, z, near = 1.6) => (d) => {
  const to = at(d, x, y, z);
  return towards(d, to, (t) => t > 0.3 && d.p.grounded && flat(to, d.p.pos) < near && Math.abs(d.p.pos.y - to.y) < 0.9, { jump: true, most: 4 });
};
/** In at the Run's window. The walker starts on the slates beside it: open it as whoever comes this way has, over the coaming, and down. */
export const dropIntoRun = async (d) => {
  const sash = d.g.things.all.find((e) => e.kind === 'window'),
    [under, floor] = [at(d, 4, 59, 6), at(d, 4, 16, 5.6)];
  sash?.interact.use();
  await d.wait(2);
  for (let i = 0; i < 4 && d.p.pos.y > under.y; i++) await towards(d, under, (t) => d.p.pos.y < under.y || (t > 0.4 && d.p.grounded), { jump: true, most: 2 });
  // Whoever falls that far takes a moment to get up.
  return (await towards(d, floor, () => d.p.grounded, { most: 6, free: true })) && d.until(() => d.p.move === 'ground', 3);
};
/** On to an upright pole within a jump, and up it. */
const shin = (x, z, y) => async (d) => {
  const upright = () => d.p.move === 'pole' && Math.abs(d.p.pole.a.y - d.p.pole.b.y) > 2;
  for (let i = 0; i < 9 && !upright(); i++) await towards(d, at(d, x + [0, 0.5, -0.5][i % 3], y, z), (t) => (t > 0.15 && upright()) || t > 1.2, { jump: true, most: 2 });
  for (let t = 0; t < 14 && upright() && d.at.y < y; t += 1 / 30) (d.g.input.virtual.y = 1), await d.frame();
  d.still();
  return upright();
};
/** Pulled to a ring and thrown on from it. */
const ring = (x, y, z) => async (d) => {
  // A person who misses throws again.
  for (let i = 0; i < 3; i++) {
    if (await throws(d, x, y, z)) return true;
    d.log.push(`  the line did not hold at ${x},${y},${z} from ${d.at.toArray().map((n) => +n.toFixed(1))} (${d.p.move})`);
    if (!(await d.until(() => d.p.grounded, 3))) break;
  }
  d.failed.push(`${d.w.here.id}: the line never held at ${x},${y},${z}`);
  return false;
};
async function throws(d, x, y, z) {
  const { p, g } = d,
    to = at(d, x, y, z);
  for (let i = 0; i < 4; i++) {
    g.rigging.yaw = Math.atan2(to.x - p.pos.x, to.z - p.pos.z);
    g.rigging.pitch = -Math.atan2(to.y - p.pos.y - 1.5, flat(to, p.pos)) * 0.9;
    await d.frame();
  }
  d.press('line');
  await d.frame();
  d.press('line', false);
  let got = false;
  for (let t = 0; t < 2.4; t += 1 / 30) {
    await d.frame();
    if (p.move === 'swing') got = true;
    else if (got) break;
  }
  g.rigging.pitch = 0;
  return got;
}
const pin = (x, y, z) => async (d) => {
  d.press('aim');
  for (let i = 0; i < 12; i++) {
    d.aim(at(d, x, y, z));
    await d.frame();
  }
  d.press('aim', false);
  await d.wait(0.7);
  return true;
};
/** Up a screw of steps round (cx, cz), whatever is a step higher and a little further round, until `high`. */
const screw = (cx, cz, R, high, most, racing = false) => async (d) => {
  const { p, g } = d,
    step = 0.9,
    o = at(d, cx, 0, cz),
    q = o.clone(),
    down = o.clone().set(DOWN.x, DOWN.y, DOWN.z);
  for (let t = 0; t < most; t += 1 / 30) {
    if (p.pos.y - o.y > high && (!racing || p.grounded)) return d.still(), true;
    const a = Math.atan2(p.pos.x - o.x, p.pos.z - o.z),
      seen = [];
    if (p.grounded)
      for (let da = 0.2; da < (racing ? 1.17 : 0.95); da += 0.04) {
        q.set(o.x + Math.sin(a + da) * R, p.pos.y + 2.4, o.z + Math.cos(a + da) * R);
        const h = g.solids.ray(q, down, 2.4);
        if (h && h.point.y > p.pos.y + step * 0.45 && h.point.y < p.pos.y + step * 2.2) seen.push(da);
      }
    if (!seen.length) {
      q.set(o.x + Math.sin(a + 0.1) * R, p.pos.y, o.z + Math.cos(a + 0.1) * R);
      d.lean(q, p.grounded && Math.abs(flat(p.pos, o) - R) > 0.5 ? 0.5 : 0, false);
      await d.frame();
      d.press('jump', false);
      continue;
    }
    // On the moving stair, take two when possible. Aim just inside the far edge as it comes round.
    const da = racing ? seen.at(-1) - 0.1 : seen[Math.floor(seen.length / 2)];
    q.set(o.x + Math.sin(a + da) * R, p.pos.y, o.z + Math.cos(a + da) * R);
    d.press('jump');
    for (let k = 0; k < 0.62; k += 1 / 30, t += 1 / 30) {
      d.lean(q, Math.min(1, flat(q, p.pos) * 1.4), false);
      if (k > 0.3) d.press('jump', false);
      await d.frame();
      if (k > 0.2 && p.grounded) break;
    }
    d.press('jump', false);
  }
  d.still();
  d.failed.push(`${d.w.here.id}: the stair got us to ${(p.pos.y - o.y).toFixed(1)} m of ${high}`);
  return false;
};
/** From one wall to the other, up. */
const chimney = (x0, x1, z, high) => async (d) => {
  const { p } = d;
  let side = 1;
  for (let t = 0; t < 40; t += 1 / 30) {
    if (p.pos.y > at(d, 0, high, 0).y) return d.still(), true;
    d.lean(at(d, side > 0 ? x1 : x0, 0, z), 1, false);
    if (p.grounded && p.move === 'ground') d.press('jump');
    if (p.move === 'cling') {
      side = p.pos.x > at(d, (x0 + x1) / 2, 0, 0).x ? -1 : 1;
      d.lean(at(d, side > 0 ? x1 : x0, 0, z), 1, false);
      d.press('jump', false);
      await d.frame();
      d.press('jump');
      for (let i = 0; i < 5; i++) await d.frame();
    }
    await d.frame();
  }
  d.still();
  d.failed.push(`${d.w.here.id}: the chimney was too much`);
  return false;
};
const drop = (x, y, z) => [x, y, z, 'drop'],
  /** As far as a person would find by themselves. */
  walk = (x, y, z) => (d) => d.find([at(d, x, y, z)], `${x},${y},${z}`);

// Up the warm air in the middle of the flue to `y`, and then over to one side of it, and down.
const rise = (y, to) => async (d) => {
  const mid = at(d, 0, 0, 0);
  d.press('jump');
  await d.wait(0.35);
  d.press('jump', false);
  await d.frame();
  for (let t = 0; t < 30 && d.at.y < y; t += 1 / 30) d.lean(mid, 1, true), d.press('jump'), await d.frame();
  const end = at(d, ...to);
  for (let t = 0; t < 6 && !(d.p.grounded && t > 0.3); t += 1 / 30) {
    d.lean(end, 1, true);
    d.press('jump', flat(end, d.p.pos) > 2.2);
    await d.frame();
  }
  d.press('jump', false);
  d.still();
  return Math.abs(d.at.y - to[1]) < 1;
};
// From the first press, a pin in the wooden cheek of the green block.
// Take the free end with Catch and jump from it onto the fallen boards.
async function green(d) {
  // Throw from inside the coil. At the lip the view hits the limit looking up.
  const target = at(d, -5.25, 10.34, -2.4), tilt = d.tilt;
  d.tilt = -1;
  try {
    const onCheek = (e) => e && !e.gone && e.tags.has('pin') && e.bar && e.bar.a.distanceTo(target) < 1;
    let tack;
    // Snips can take a lodged pin. If the head disappears as we sight it,
    // call it back with the empty hand and throw once more.
    for (let attempt = 0; attempt < 2; attempt++) {
      d.press('aim');
      for (let i = 0; i < 60; i++) {
        d.aim(target);
        await d.frame();
        if (i >= 23 && d.p.pins && d.p.aiming && d.p.aim.distanceTo(target) < 0.36) break;
      }
      d.press('aim', false);
      await d.wait(0.55);
      tack = d.g.things.all.findLast(onCheek);
      if (!tack) return d.fail('missed the green winding');
      // Coming out of aim the camera can still be turning past the pin.
      // With two in the wood use whichever the player actually sees.
      let held = 0;
      for (let i = 0; i < 60 && held < 5 && onCheek(tack); i++) {
        d.aim(tack.bar.b);
        await d.frame();
        if (onCheek(d.p.reach?.target)) {
          tack = d.p.reach.target;
          held++;
        } else held = 0;
      }
      if (!onCheek(tack)) continue;
      if (!held) return d.fail('the pin on the winding never came into reach');
      break;
    }
    if (!onCheek(tack)) return d.fail('lost the pin twice at the green winding');
    if (!(await d.line(d.own(tack.bar.b).toArray(), { hold: false }))) return false;
    await d.wait(0.3);
    if (d.p.move !== 'pole') return d.fail('not hanging by the pin');
  } finally {
    d.tilt = tilt;
  }
  return hop(-6.3, 11.3, -2.7, 1.9)(d);
}
// The Low Racks: three rolling roads, from the floor by the town's hoist to the gallery.
const roads = [(d) => (d.at.y > 1 && d.at.y < 3 && Math.abs(d.at.x) < 3 && Math.abs(d.at.z - 24) < 2.6) || walk(2.7, 1.2, 24.6)(d), [0, 2.4, 22.8], roll(0, 4.2, 3.6, 4.7), walk(0, 5.2, -5), leap(0, 6.4, -9.8, 3.9), roll(0, 6.1, -29.4, 3.6), walk(0.2, 11.1, -31.3), walk(0, 12.2, -27.8), roll(0, 14, -4.4, 4.6), [0.6, 14, -5.4]],
  // The six metres that are missing before the door: at a run and a jump, or by the boards that fell and the bobbin on them.
  over = [leap(-12.6, 14, -5.4, 7.3, 'sprint'), (d) => (d.press('dash', false), true), [-13.4, 14, -7.7]],
  under = [[-4.6, 14, -5.4], drop(-8, 11.3, -5.4), walk(-10.4, 12.4, -5.4), walk(-12.8, 14, -5.4), [-13.4, 14, -7.7]],
  toStair = (d) => d.go(d.p.stitches.has('tacking') && d.p.stitches.has('catch')
    ? [...roads.slice(0, 3), [0.13, 4.2, -2.4], green, [-8, 11.3, -4.8], ...under.slice(2)]
    : [...roads, ...over]),
  lip = [(d) => d.at.x < -3 || d.at.y > 2 || walk(-1, 0, 31)(d), walk(-8, 17, 28.6)],
  // All the way up the Wind Gap by the drawers that are out.
  drawers = [walk(-6.6, 2.2, -11.4), [0.6, 4.3, -11.4], [8, 6.5, -11.4], [0.6, 8.7, -11.4], [-6.6, 10.9, -11.4], [-11.4, 13, -6], [-11.4, 15.2, -1], [-11.4, 17.4, 6], [-11.4, 19.5, 1], [-11.4, 21.7, -6], [-6.6, 23.9, -11.4], [0.6, 26.1, -11.4], [8, 28.2, -11.4], [0.6, 30.4, -11.4], [-6.6, 32.6, -11.4], [-11.4, 34.8, -6], [-10.7, 36.9, 2.3]],
  offIt = (d) => d.at.x < 7.8 || Math.abs(d.at.y - 32) > 1 || offSill(d),
  offSill = (d) => d.go([[8.6, 32, 8.4], drop(5.4, 0, 8.2)]),
  north = [walk(-8, 0, 20), ...roads, ...over],
  // Spindle Wood's lines, from collar to collar.
  L = [[13, 2.8, 9.5], [3.5, 5.6, 12], [-6, 8.4, 9], [-13, 11, 2], [-7, 14.4, -3.2], [6, 14.4, -6.8], [11, 10.2, -14], [3.6, 6.4, -16], [-8, 2.8, -13]],
  collar = (i) => land(L[i][0], L[i][1] - 0.3, L[i][2], 1.7),
  // The end of a thread is hard against the spindle: off it sideways, on to the collar, on the side one goes on by.
  aside = (i) => async (d) => {
    if (d.p.move !== 'pole') return true;
    const [a, b, c] = [L[i - 1], L[i], L[i + 1]],
      m = Math.hypot(b[0] - a[0], b[2] - a[2]),
      u = [(b[0] - a[0]) / m, (b[2] - a[2]) / m],
      s = Math.sign((c[0] - b[0]) * -u[1] + (c[2] - b[2]) * u[0]) || 1,
      side = at(d, b[0] - u[1] * s * 1.2 - u[0] * 0.5, b[1] - 0.3, b[2] + u[0] * s * 1.2 - u[1] * 0.5);
    return towards(d, side, (t) => t > 0.2 && d.p.grounded && d.p.move === 'ground', { jump: true, most: 2.5, free: true });
  },
  zigzag = [[39, 1], [48, -1], [57, 1], [66, -1], [77, 1], [88, -1], [98, 1]].flatMap(([y, s]) => [ring(s > 0 ? -4.6 : -0.6, y + 3.8, s * 1.9), land(-2.6, y, s * 4.6)]),
  knows = (s) => (d) => d.p.stitches.has(s),
  either = (s, a, b) => async (d) => d.go(knows(s)(d) ? a : b),
  // The two steps turn round the upright. The third flight comes out above the red draw.
  packers = either('catch', lip, [
    [-7.1, 0, 30.15], [-5.36, 0, 30.15], fold([-5.4, 31.4], [-5.4, 28.93], 5.6, [-7.25, 30.5]),
    [-7.1, 5.75, 33.76], [-5.36, 5.75, 33.76], fold([-5.4, 32.6], [-5.4, 35.16], 11.35, [-7.25, 33.5]),
    [-7.1, 11.5, 30.15], [-5.36, 11.5, 30.15], fold([-5.4, 31.4], [-5.4, 28.93], 17.1, [-5.4, 27.7]),
  ]),
  // The empty bay is open overhead. Come down through the chute on the shutter side of the post.
  chute = [either('catch', [...lip, drop(-8.65, 0, 31)], [
    walk(-0.6, 0, 30.5), [-2.8, 0, 30.5], fold([-2.8, 29.11], [-2.8, 31.74], 17.35, [-3.1, 33.1]),
    [-4, 17.25, 33.5], drop(-8.6, 0, 33.5),
  ]), 'cr-thrums'],
  // The chimney, the stopped stair, or outrun it.
  stair = [
    either('ladder', [[-7.7, 0, 7], [-7.7, 0, 11.4], chimney(-9.3, -6.2, 11, 30.6), land(-7.7, 30, 6)], [
      either('tacking', [[-1.6, 0, 11], pin(-4.9, 3.9, 10.6), [5, 0, 7.4], screw(2, 4, 4.2, 29.3, 90), land(-5.6, 30, 6)],
        [[5, 0, 7.4], screw(2, 4, 4.2, 29.4, 34, true), hop(-5.6, 30, 4.6)]),
    ]),
    [-11.6, 30, -7.7],
  ];

export default {
  'creel.lowracks': {
    'cr-waiter>cr-2': [...roads, ...under, [-13.6, 14, -20], 'cr-2'],
    'cr-waiter>cr-3': [toStair, 'cr-3'],
    // Up the inside of the goods chute, over its lip and off.
    'cr-thrums>cr-2': [packers, drop(-6, 0, 24), ...roads, ...over, [-13.6, 14, -20], 'cr-2'],
    'cr-thrums>cr-3': [packers, drop(-6, 0, 24), ...roads, ...under, 'cr-3'],
    // The way into the goods chute is at the top: by its shelves, or the ring over it.
    '>cr-thrums': chute,
    ...Object.fromEntries(['cr-2', 'cr-3'].map((a) => [`${a}>cr-thrums`, [[-13.6, 14, 2], drop(-13, 0, 8), ...chute]])),
    // Down again: off the gallery's south end into the open floor, clear of the street's shelves, and home by the west.
    ...Object.fromEntries(['cr-2', 'cr-3'].map((a) => [`${a}>cr-waiter`, [[-13.6, 14, 2], drop(-10, 0, 8), [-10, 0, 20], 'cr-waiter']])),
    // Off the chimney's landing by its shelf and the gallery, and then down among the bobbins.
    'cr-16>cr-1': [walk(-9, 18, -33), walk(-13.6, 14, -30), 'cr-1'],
    ...Object.fromEntries(['cr-1', 'cr-4'].flatMap((a) => [[`${a}>cr-2`, [...north, [-13.6, 14, -20], 'cr-2']], [`${a}>cr-3`, [walk(-8, 0, 20), toStair, 'cr-3']]])),
  },
  // The pay hatch, from either side of its plate.
  'creel.counting': {
    '>cr-pay': [[1.5, 0, 5], breaks([1.5, 0, 7.4], [1.5, 1, 9.1], 'plate'), [1.5, 0, 9.2], [1.5, 0, 11.4], 'cr-pay'],
    'cr-pay>cr-2': [breaks([1.5, 0, 11.2], [1.5, 1, 9.1], 'plate'), [1.5, 0, 10.4], [1.5, 0, 7], 'cr-2'],
    '>cr-lint-1': [
      async (d) => (d.at.z > 9.3 ? breaks([1.5, 0, 11.2], [1.5, 1, 9.1], 'plate')(d) : (await d.find([d.w.here.p(1.5, 0, 5)], 'the hatch')) && (await breaks([1.5, 0, 7.4], [1.5, 1, 9.1], 'plate')(d)) && d.go([[1.5, 0, 9.2]])),
      [1.5, 0, 11.4], [0.58, 0, 11.27],
    ],
  },
  'creel.turning': {
    'cr-3>cr-5': [...stair, 'cr-5'],
    'cr-pay>cr-5': [[5.5, 0, -8], [8, 0, -2], ...stair, 'cr-5'],
    // Off the stair, with the pin in its wheel, where it passes the lower shelf.
    '>cr-patch-stair': [[-1.6, 0, 11], pin(-4.9, 3.9, 10.6), [5, 0, 7.4], screw(2, 4, 4.2, 23.9, 90), hop(10.6, 24.2, 3.4), [12, 24.2, 2.6], leap(12, 26.6, 6.6, 3.2), [10.46, 26.6, 6.53]],
  },
  'creel.spindles': {
    // From the frame up into the web, along it to the tallest spindle, up that, and over to the loft.
    '>cr-notion-bobbin': [
      (d) =>
        d.go(
          d.at.z < -5
            ? [walk(-10.4, 2.4, -12), collar(8), [-7.9, 2.5, -14], [-7, 2.5, -13.4], ...thread(L[8], L[7]), collar(7), ...thread(L[7], L[6], null, 1.9), collar(6), ...thread(L[6], L[5]), land(5, 14, -5.6)]
            : [walk(15, 2.4, 7.6), collar(0), ...thread(L[0], L[1]), collar(1), ...thread(L[1], L[2]), collar(2), ...thread(L[2], L[3]), collar(3), ...thread(L[3], L[4]), land(-6, 14, -5)],
        ),
      walk(0, 14, -5.6), ...thread([0, 14.4, -3.2], [0, 16.2, 1.5]), (d) => towards(d, at(d, -1.2, 15.9, 3.8), (t) => t > 0.3 && d.p.move === 'pole' && d.at.z > 2.3, { jump: true, most: 3 }), (d) => towards(d, at(d, -6, 14.6, 9), () => flat(at(d, -6, 0, 9), d.p.pos) < 0.7, { most: 20 }), shin(-6, 9, 19), hop(-10.4, 17, 11.6, 2.4), [-11.8, 17, 11.6],
    ],
    'cr-5>cr-6': [[16.6, 1.2, 9.4], [15, 2.4, 7.6], collar(0), ...thread(L[0], L[1]), collar(1), ...thread(L[1], L[2]), aside(2), collar(2), ...thread(L[2], L[3]), collar(3), ...thread(L[3], L[4]), land(-6, 14, -5), [5, 14, -5.6], ...thread(L[5], L[6]), collar(6), ...thread(L[6], L[7]), collar(7), ...thread(L[7], L[8]), drop(-2, 0, -17), 'cr-6'],
    'cr-6>cr-5': [[-13.4, 0, -15.6], [-11.6, 1.2, -14], [-10.4, 2.4, -12], collar(8), [-7.9, 2.5, -14], [-7, 2.5, -13.4], ...thread(L[8], L[7]), collar(7), ...thread(L[7], L[6], null, 1.9), collar(6), ...thread(L[6], L[5]), land(5, 14, -5.6), [-6, 14, -5], ...thread(L[4], L[3]), collar(3), ...thread(L[3], L[2]), collar(2), ...thread(L[2], L[1]), collar(1), ...thread(L[1], L[0]), drop(16.5, 0, 12.5), 'cr-5'],
  },
  'creel.washing': {
    'cr-8>cr-9': [...washing, [-9.7, 0, 14.6], 'cr-9'],
    'cr-9>cr-8': [...washing.slice().reverse(), [30.6, 0, 9.3], 'cr-8'],
    // Over the bobbins somebody pegged it from, and a jump for it.
    '>cr-pin-wash': [walk(-4.7, 3.4, -4.9), walk(-2.4, 5.1, -2.2), (d) => towards(d, at(d, -2, 7.2, 1.4), () => d.p.move === 'pole', { jump: true, most: 3 })],
  },
  'creel.highracks': {
    'cr-6>cr-8': [[-19, 28, 14], [-24, 28, 9], drop(-24, 6, 0), 'cr-8'],
    // From the last bobbin land on the rail itself, then step down.
    ...Object.fromEntries(['cr-7', 'cr-13', 'ca-chute'].map(a => [`${a}>cr-8`, [
      walk(-18.4, 4.8, -8.6), [-18.1, 4.8, -8.6], leap(-21.4, 6.76, -8.6, 3.35), [-22.8, 6, -8.6], [-30, 6, -9], 'cr-8',
    ]])),
  },
  'creel.crabshelf': {
    // On the bias: a long fall beside the iron, and at the bottom of it a turn towards the slot.
    'cr-4>cr-14': [
      [-9, 18, 6.6],
      async (d) => {
        const { p } = d,
          y = (n) => at(d, 0, n, 0).y;
        for (let t = 0; t < 3 && p.pos.y > y(9.4); t += 1 / 30) d.lean(at(d, -8.4, 0, p.pos.y > y(17) ? 0 : 3.4), 1, p.pos.y < y(17)), await d.frame();
        const to = at(d, -10.4, 7, -10.6);
        d.lean(to, 1, false);
        d.press('jump');
        for (let i = 0; i < 40 && !p.grounded; i++) d.lean(p.pos.z < to.z + 1 ? at(d, -13.4, 6, -11.4) : to, 1, false), await d.frame();
        d.still();
        return true;
      },
      land(-13.4, 5.9, -11.4),
      drop(-13.6, 0, -5.4),
      'cr-14',
    ],
  },
  // Turn onto the gallery before running off the last tread at z = -0.2.
  'creel.reacher': { '>cr-14': [walk(4.2, 0, 7), [5.1, 3.67, 0.55], [6.8, 4, 0.3], 'cr-14'] },
  // Up the back wall's shelves: to the east end and back, then along the west wall, with a run at each gap.
  'creel.windgap': {
    // The sill by the window is over nothing: one steps off it, all the way down.
    'cr-wind>cr-7': [offSill, 'cr-7'],
    'cr-wind>cr-15': [offSill, walk(11.6, 0, -6.7), 'cr-15'],
    '>cr-page-gap': [offIt, ...drawers, walk(-7, 40.4, 10.8)],
    // From the bobbin beside it, thrown nearly straight up at the top of the jump.
    '>cr-lint-gap': [offIt, ...drawers, walk(9.5, 41.4, 11.8), fling([11.6, 44.7, 8.6], 0, { steep: 70 }), land(11.4, 44.7, 8.8)],
    '>cr-wind': [...drawers, ring(4.6, 38.4, 7.7), land(10.8, 32, 8.4), [11.8, 32, 7], 'cr-wind'],
  },
  'creel.threadbridge': {
    'cr-9>cr-10': [[12, 42, 0], ...thread([8.1, 41.9, 0], [-19.8, 27.1, 0], [9.5, 42, 0]), land(-24, 27, 0), walk(-30.6, 24.6, -9.4), walk(-22, 22, 0), ...thread([-19.8, 21.9, 0], [29.2, 4.1, 0], [-21.1, 22, 0]), land(32, 4, 1), 'cr-10'],
    'cr-10>cr-9': [[32, 4, 1], ...thread([29.2, 4.1, 0], [-19.8, 21.9, 0], [30.5, 4, 0]), land(-23, 22, 0), walk(-30.6, 24.6, -9.4), walk(-22.6, 27, 0), ...thread([-19.8, 27.1, 0], [8.1, 41.9, 0], [-21.1, 27, 0]), land(12, 42, 0), 'cr-9'],
  },
  'creel.run': {
    'cr-11>cr-12': [walk(1, 16, 4), ring(9, 26.5, 7.4), drop(10.3, 0, 7.6), [10.3, 0, 11], 'cr-12'],
    'cr-behind>cr-11': [dropIntoRun, 'cr-11'],
    'cr-behind>cr-12': [dropIntoRun, walk(1, 16, 4), ring(9, 26.5, 7.4), drop(10.3, 0, 7.6), [10.3, 0, 11], 'cr-12'],
  },
  'creel.flue': {
    '>cr-harness': [rise(52.6, [0.3, 50, 8.6]), 'cr-harness'],
    'cr-16>cr-15': [rise(22.4, [-8.4, 20, 4.6]), 'cr-15'],
  },
  'creel.hoist': {
    // The cage is where one left it: a pull at the handle that says so, and down.
    'cr-hoist>cr-12': [
      [5.3, 58, 0.4],
      (d) => {
        const h = d.g.things.all.find((e) => e.kind === 'lever' && /Run/.test(e.interact?.label ?? '') && e.pos.distanceTo(d.p.pos) < 4);
        if (h) h.interact.use(d.g);
        return !!h || d.at.y < 40;
      },
      (d) => d.until(() => d.at.y < 30.6, 40, 'the bottom'),
      // Before the door first: straight from the cage one comes at it from the side, and against its post.
      [-3.7, 30, -5],
      'cr-12',
    ],
    'cr-12>cr-hoist': [[-3, 30, -1], ...zigzag, [2, 98, 5], [5.3, 98, 0.4], (d) => d.use(), (d) => d.until(() => d.at.y < 58.6, 40, 'the town'), (d) => d.wait(2), 'cr-hoist'],
  },
};
