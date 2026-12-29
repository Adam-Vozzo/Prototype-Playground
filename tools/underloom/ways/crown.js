/** Ways through the Crown that aren't made of walking and jumping. See tools/underloom/drive.js. */
const DT = 1 / 30;
/** Up between two walls (or in a corner, `turn` a quarter), from the floor to `high`, and off towards a point of the room. `into`: they begin past an edge. */
const walls = (foot, yaw, high, off, turn = Math.PI, into = null) => async (d) => {
  const { g, w, p } = d,
    goal = w.here.p(...off),
    top = w.here.p(0, high, 0).y,
    t0 = d.time;
  if (!(await d.to(...foot, '', null))) return false;
  const trail = [],
    note = () => trail.length < 40 && trail.push(`${p.pos.clone().sub(w.here.p(0, 0, 0)).toArray().map((n) => n.toFixed(1))} ${p.move}`);
  if (into) {
    const mid = w.here.p(...into);
    note();
    d.press('jump');
    await d.until(() => (d.lean(mid, 1), Math.hypot(mid.x - p.pos.x, mid.z - p.pos.z) < 0.4), 1.2);
    d.press('jump', false);
    note();
  }
  let side = 1,
    tap = 0;
  while (d.time - t0 < 40 && !(p.grounded && p.pos.y > goal.y - 0.5)) {
    const near = p.pos.y > top - 1.3;
    if (p.move === 'cling' && tap < -0.05) {
      side = -side;
      tap = 0.2;
      d.press('jump');
    } else if (p.grounded && tap < -0.25) {
      tap = 0.2;
      d.press('jump');
    } else if (p.move === 'ledge' && p.moveTime > 0.25 && tap < -0.1) {
      tap = 0.15;
      d.press('jump');
    }
    g.rigging.yaw = near ? Math.atan2(goal.x - p.pos.x, goal.z - p.pos.z) : yaw + (side > 0 ? 0 : turn);
    g.input.virtual.y = 1;
    if ((tap -= DT) < 0) d.press('jump', false);
    if (Math.floor(d.time * 3) !== Math.floor((d.time - DT) * 3)) note();
    await d.frame();
  }
  d.still();
  return p.pos.y > goal.y - 0.6 || (d.log.push('    ' + trail.join(' | ')), d.fail(`could not climb to ${off}`));
};
/** Under the open hat in a column of air: up over `high`, then to a point. Waits for the air if it comes and goes. */
const air = (mid, high, off) => async (d) => {
  const { g, w, p } = d,
    over = w.here.p(...mid),
    goal = w.here.p(...off),
    top = w.here.p(0, high, 0).y,
    zone = () => g.solids.zones.find((z) => z.kind === 'updraft' && z.box.containsPoint(over));
  if (zone()?.on === false) await d.until(() => zone().on, 7);
  const t0 = d.time;
  let up = false,
    shut = 0;
  while (d.time - t0 < 50) {
    if (p.grounded && Math.hypot(goal.x - p.pos.x, goal.z - p.pos.z) < 1.6 && Math.abs(goal.y - p.pos.y) < 1) break;
    if (p.pos.y > top) up = true;
    if (p.pos.y < goal.y - 0.5) up = false;
    const far = d.lean(up ? goal : over, 1, true);
    // Jump, let go, and hold it open.
    if (p.grounded) ((shut = 0.35), d.press('jump', d.time % 0.5 < 0.2));
    else if ((shut -= DT) > 0) d.press('jump', shut > 0.12);
    // Over it: shut the hat, and open it only so as not to land hard or short.
    else d.press('jump', !up || (p.vel.y < 1 && (far > 0.7 || p.pos.y > goal.y + 5) && p.pos.y < top + 3) || p.vel.y < -11);
    await d.frame();
  }
  d.still();
  return Math.abs(p.pos.y - goal.y) < 1.4 || d.fail(`the air did not get to ${off}`);
};
/** Up to a ring, and on. */
const ring = (foot, at, off, beam = false) => async (d) => {
  for (let i = 0; i < 3; i++) {
    if (!(await d.to(...foot))) return false;
    // Up is less: the camera goes under for it.
    const was = d.tilt;
    d.tilt = -1;
    // Look at it for as long as it takes to be looking at it.
    const { g, w } = d,
      eye = g.camera.position,
      mark = w.here.p(...at);
    for (let n = 0; n < 24; n++) {
      g.rigging.yaw = Math.atan2(mark.x - eye.x, mark.z - eye.z);
      g.rigging.pitch = -Math.atan2(mark.y - eye.y, Math.hypot(mark.x - eye.x, mark.z - eye.z));
      await d.frame();
    }
    const seen = d.p.reach?.at.distanceTo(mark) ?? 99,
      from = d.p.pos.clone().setY(d.p.pos.y + 1.2),
      far = from.distanceTo(mark),
      wall = g.solids.ray(from, mark.clone().sub(from).normalize(), far - 0.4);
    if (seen > 1) d.log.push(`    looking for the ring: ${seen.toFixed(1)} m off, ${far.toFixed(1)} m away, pitch ${g.rigging.pitch.toFixed(2)}, eye ${eye.clone().sub(w.here.p(0, 0, 0)).toArray().map((v) => v.toFixed(1))}${wall ? `, wall at ${wall.point.clone().sub(w.here.p(0, 0, 0)).toArray().map((v) => v.toFixed(1))}` : ''}`);
    const held = await d.line(at, { hold: false });
    d.tilt = was;
    if (!held) return false;
    const goal = d.w.here.p(...off);
    await d.until(() => (d.lean(goal, 1), d.p.move === 'ledge' && d.press('jump', d.time % 0.4 < 0.2), d.p.grounded), 4);
    d.still();
    if (Math.abs(d.p.pos.y - goal.y) < 0.9) return true;
    if (beam && d.p.grounded && d.at.y > at[1]) return d.to(...off, 'drop');
  }
  return d.fail(`the ring at ${at} did not get to ${off}`);
};
/** Hanging from a ring, across to the other side of it. */
const over = (foot, at, off) => async (d) => {
  if (!(await d.to(...foot))) return false;
  const was = d.tilt;
  d.tilt = -1;
  for (let n = 0; n < 24; n++) d.aim(d.w.here.p(...at)), await d.frame();
  const held = await d.line(at, { to: off });
  d.tilt = was;
  if (!held) return false;
  const goal = d.w.here.p(...off);
  await d.until(() => (d.lean(goal, 1), d.p.move === 'ledge' && d.press('jump', d.time % 0.4 < 0.2), d.p.grounded), 4);
  d.press('jump', false);
  d.still();
  return Math.abs(d.p.pos.y - goal.y) < 1 || d.fail(`the swing at ${at} did not get to ${off}, at ${d.at.toArray().map((v) => v.toFixed(1))}`);
};
/** On the Bias: off the edge, fall that many metres, and turn all of it towards the far side. The hat, for whoever has one, makes up what is missing. */
const bias = (from, off, fall) => async (d) => {
  if (!(await d.to(...from))) return false;
  const { g, w, p } = d,
    goal = w.here.p(...off),
    y0 = p.pos.y,
    was = d.tilt;
  let turned = 0,
    low = y0,
    high = -99;
  for (let t = 0; t < 14 && !(p.grounded && y0 - low > 1) && !(p.pos.y > low + 25); t += DT) {
    const left = d.lean(goal, turned ? 1 : 0.45, !!turned);
    g.rigging.pitch = 0.24;
    low = Math.min(low, p.pos.y);
    if (!turned && y0 - p.pos.y > fall) turned = t;
    if (turned) high = Math.max(high, p.pos.y);
    // Pressed once for the turn; then held, coming down, if there is some way still to go.
    d.press('jump', turned ? t - turned < 0.1 || (p.vel.y < 0 && left > 1.5) : false);
    await d.frame();
  }
  d.press('jump', false);
  d.still();
  d.tilt = was;
  d.log.push(`    bias: fell ${(y0 - low).toFixed(1)}, came up to ${(high - y0).toFixed(1)}`);
  return Math.abs(p.pos.y - goal.y) < 1 || d.fail(`fell short of ${off}, at ${d.at.toArray().map((v) => v.toFixed(1))}`);
};
/** Up in the warm air of the King Post's west bay, for whoever has a hat that opens. */
export const upTheAir = [air([-13, 1, 0], 41.4, [-12.6, 40, -6])];
const E = Math.PI / 2;
// Both doors are 28 m below the hatch. From the Eaves climb the sleeper.
// From the King Post take the two landings on its other side.
const hatch = (...stops) => [
  ...stops.map((a) => (d) => d.find([d.w.here.p(...a)], 'up to the green stair')),
  (d) => d.find([d.w.here.p(9, 28, 34.4)], 'the top of the green stair'),
  [5, 28, 34.6],
  [-3, 28, 34.4],
  (d) => (d.p.has('catch') ? ring([-3, 28, 34], [-7.2, 34.4, 33.6], [-12, 28, 33.6])(d) : d.to(-11.6, 28, 34.4, 'sprint')),
  'kr-7',
];
export default {
  'crown.walk': {
    'kr-4>kr-5': [(d) => (d.p.has('catch') ? over([9.4, 26, -40], [8, 32.6, -33], [5, 23.6, -24.6])(d) : d.go([[9.4, 26, -39.8], [4.8, 23.6, -25, 'glide']])), [4, 23.6, -26], [-2.4, 23.6, -27.4], [-3.4, 23.6, -26.8], [-5.8, 25, -30.4], [-5.9, 27.6, -35.4], [-3.6, 30, -39.8], [-1.7, 30, -41.6], 'kr-5'],
    // Down from the one landing to the other.
    'kr-5>kr-4': [[2.6, 30, -41.8], [7.2, 29.1, -41.7], [10, 26, -41.7, 'drop'], 'kr-4'],
    '>kr-notion-vane': [[1.4, 21.6, 5.6], [2.9, 20.95, 9.2], [2.5, 20.6, 12.4], [0.2, 21.1, 16.4], [-2.5, 23.6, 22.8], [-1.4, 24.4, 25.4], [0.6, 24.6, 34, 'glide'], [1.9, 24.6, 36.2]],
  },
  'crown.gutters': { '>kr-7': [async (d) => {
    // The hatch is high above both porches. From the Walk, go back up the three troughs.
    // Jump from the far edge of the high wooden stage to the turned lip, clear of its ribs.
    const climb = async (x, y, z) => d.at.y >= y - 0.55 || d.find([d.w.here.p(x, y, z)], 'the back to the hatch');
    if (d.at.x < 3) {
      if (d.at.y < 1 && !(await d.go([[-6.1, 0, -32.2], [-7.2, 1, -29.2], [-12.5, 6.7, -20.85], [-14.7, 7.4, -16.1, 'jump']]))) return false;
      if (!(await climb(-15.2, 7.9, -11.4)) || !(await climb(-16, 14.8, 8))) return false;
      if (d.at.y < 15.4 && !(await d.go([[-14.63, 14.8, 9], [-11.88, 16, 11.14, 'jump'], [1.9, 21.5, 21.4]]))) return false;
      if (!(await climb(4.7, 22, 22))) return false;
    } else if (!(await climb(15.2, 8.4, -3.7)) || !(await climb(11.6, 22, 21.6))) return false;
    return climb(9, 28, 34.4);
  }, [5, 28, 34.6], [-3, 28, 34.4], (d) => (d.p.has('catch') ? ring([-3, 28, 34], [-7.2, 34.4, 33.6], [-12, 28, 33.6])(d) : d.to(-11.6, 28, 34.4, 'sprint')), 'kr-7'] },
  'crown.arch': { '>kr-3': [(d) => (d.at.y > 5 && d.at.z < 12 ? d.find([d.w.here.p(-5, 0, 20.2)], 'the foot of the stair') : d.at.x > -4 ? d.go([[-5, 0, 17]]) : true), [-5, 0, 20.2], [6.4, 6, 20.2], [9.3, 6, 20.2], 'kr-3'] },
  'crown.field': {
    // With a line: a pull, which can set us down on the spar that carries the ring; step off it towards the lead. With a hat: up on the one, and over to the other.
    'kr-8>kr-9': [(d) => (d.p.has('catch') ? ring([0.4, 0, 29.4], [5, 8.6, 27], [11, 0, 24.4], true)(d).then((ok) => d.go([[12, 0, 24], [18.6, 0, 24.2], [19.2, 0, 30.4], [15.4, 0, 33.6]]).then((e) => ok !== false && e)) : d.go([[-9, 0, 24.6], [-1.4, 2.6, 24.6], [12, 2.6, 28.2, 'glide'], [18.4, 0, 28.4]])), 'kr-9'],
    'kr-9>kr-8': [(d) => (d.p.has('catch') ? d.go([[15.4, 0, 33.6], [19.2, 0, 30.4], [18.6, 0, 24.2], [12, 0, 24]]).then(() => ring([10, 0, 24.4], [5, 8.6, 27], [-1, 0, 29.4])(d)) : d.go([[19.4, 0, 28.4], [11.7, 2.6, 28.4], [-1.4, 2.6, 24.8, 'glide'], [-9, 0, 24.6]])), 'kr-8'],
  },
  'crown.weathercock': {
    'kr-6>kr-fall': [
      walls([8.5, 0, 4.4], E, 19.2, [5, 19.4, 4.6]),
      ring([-2.4, 19.4, 4.6], [-9.4, 33.4, 3], [-10.6, 30, 3]),
      ring([-9, 30, 0.8], [-8.6, 44.4, -8.4], [-8.6, 41, -9]),
      [-14.4, 41, -8.4],
      walls([-14.4, 41, -10.8], E, 57.4, [-11, 57.6, -11.4]),
      bias([0.4, 57.6, -9.6], [13, 43, 9.6], 19),
      ring([12.6, 43, 9], [6.6, 58.6, 8], [4.4, 55, 8]),
      [0.4, 55, 10.8],
      walls([0.4, 55, 8.2], E, 69.6, [-3, 70, 7]),
      ring([-6.6, 70, 5.4], [-8.4, 86.4, 2.6], [-9, 83.4, -1]),
      ring([-10.4, 83.4, -1.6], [-7.8, 100.2, -1], [-5, 97, -1]),
      [-3, 97, 4],
      [3, 97, 4],
      [6, 97, -1],
      'kr-fall',
    ],
  },
};
