/** Ways through the Harness that aren't made of walking and jumping. See tools/underloom/drive.js. */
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
const ring = (from, at, off) => async (d) => {
  for (let i = 0; i < 3; i++) {
    if (!(await d.to(...from))) return false;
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
      chest = d.p.pos.clone().setY(d.p.pos.y + 1.2),
      far = chest.distanceTo(mark),
      wall = g.solids.ray(chest, mark.clone().sub(chest).normalize(), far - 0.4);
    if (seen > 1) d.log.push(`    looking for the ring: ${seen.toFixed(1)} m off, ${far.toFixed(1)} m away, pitch ${g.rigging.pitch.toFixed(2)}, eye ${eye.clone().sub(w.here.p(0, 0, 0)).toArray().map((v) => v.toFixed(1))}${wall ? `, wall at ${wall.point.clone().sub(w.here.p(0, 0, 0)).toArray().map((v) => v.toFixed(1))}` : ''}`);
    const held = await d.line(at, { hold: false });
    d.tilt = was;
    if (!held) return false;
    const goal = d.w.here.p(...off);
    await d.until(() => (d.lean(goal, 1), d.p.move === 'ledge' && d.press('jump', d.time % 0.4 < 0.2), d.p.grounded), 4);
    d.still();
    if (Math.abs(d.p.pos.y - goal.y) < 0.9) return true;
  }
  return d.fail(`the ring at ${at} did not get to ${off}`);
};
/** The three storeys of an `ascent` (world/regions/harness/office.ts) round (x, z), begun from its south (1) or its north (-1). */
const ascent = (x, z, [y0, y1, y2, y3], from = 1, rope = false, byRing = false) => [
  (d) => d.to(x + (d.p.has('ladder') ? 3 : -3), y0, z + 3 * from),
  (d) => (d.p.has('ladder') ? walls([x + 3, y0, z - 0.1], Math.PI / 2, y1 + 0.3, [x + 3, y1, z - 3])(d) : air([x - 3, y0 + 1, z], y1 + 1.5, [x - 3, y1, z - 3])(d)),
  (d) => (d.p.has('catch') ? ring([x - 2.5, y1, z - 4.6], [x - 3.5, y2 + 3.4, z + 0.9], [x - 2.5, y2, z + 3.6])(d) : air([x - 3, y0 + 1, z], y2 + 0.6, [x - 3, y2, z + 3])(d)),
  (d) => {
    const X = x + (rope ? 1 : -2);
    // The short top chimney needs the turn a step earlier, while
    // the second kick still carries us over the lip of the landing.
    const turnAt = y3 - y2 < 5 ? y3 - 0.55 : y3 + 0.3;
    return d.p.has('ladder') && !(byRing && d.p.has('catch')) ? walls([x + 3.4, y2, z + 1.9], Math.PI / 2, turnAt, [x + 3, y3, z - 3], Math.PI, [x + 4.2, y2, z - 0.1])(d) : ring([X, y2, z + 3.6], [X, y3 + 2.9, z - 0.9], [X, y3, z - 3.4])(d);
  },
];
/** On the pea, and off it at the ledge. */
const pea = async (d) => {
  const { g, w, p } = d,
    low = () => g.time % 12 > 10.8;
  await d.to(-5.6, 0, 4.4);
  await d.until(low, 13);
  if (!(await d.to(-2.7, 0.6, 4.4, 'jump'))) return false;
  await d.until(() => p.pos.y > w.here.p(0, 21.4, 0).y, 14, 'the pea to rise');
  return d.to(-2.7, 22, 9);
};
export default {
  'harness.moorhead': {
    '>ha-19': [
      (d) => d.at.y > 23 ? true : d.go([[8, 1, -4], ...ascent(8, -8, [1, 11, 18.4, 24], 1, true)]),
      [8.4, 24, -9.9], [8, 27.5, -8, 'climb'], (d) => d.until(() => d.w.here.id !== 'harness.moorhead', 6),
    ],
  },
  'harness.crownstair': {
    // Catch leaves us on the west end of the landing. Get past the
    // jamb before turning north, as the ladder already does.
    'ha-19>ha-18': [[4, 0, 0], ...ascent(6, -6, [0, 8, 16, 24]), [9.3, 24, -10.8], 'ha-18'],
    // Crouch through the eye so the two ends of the rope cannot catch
    // us again. Clear the lip before steering for the stage below.
    '>ha-19': [
      (d) => d.go(d.p.pos.y > d.w.here.p(0, 30, 0).y ? [[-5, 38, -8.2], [3, 0, 8, 'glide'], [-4.6, 0, 6]] : [[-4.6, 0, 6]]),
      async (d) => {
        const { w, p } = d,
          hole = w.here.p(-6, 0, 6);
        d.press('crouch');
        const clear = await d.until(() => {
          d.lean(hole, 0.58);
          return w.here.id === 'harness.moorhead' && d.at.y < 26.6;
        }, 9);
        d.still();
        if (!clear) return d.fail('could not get down the hole');
        const landing = w.here.p(9, 24, -11.2);
        const landed = await d.until(() => (d.lean(landing), p.grounded), 5);
        d.still();
        return landed || d.fail('missed the stage below the rope');
      },
    ],
    // Turning straight back at the eaves does not require either climb.
    'kr-stair>kr-stair': ['kr-stair'],
    '>kr-stair': [
      (d) => d.at.y < 20 ? d.go([[4, 0, 0], ...ascent(6, -6, [0, 8, 16, 24], 1, false, true)]) : true,
      ...ascent(-6, -6, [24, 28.7, 33.4, 38], -1, false, true),
      'kr-stair',
    ],
  },
  'harness.nave': {
    '>ha-16': [
      (d) => (d.p.has('ladder') ? walls([-20.6, 0, 32.4], 0, 7.35, [-20.4, 7.35, 34.2], -Math.PI / 2)(d) : air([-12.4, 1, 39.3], 8.5, [-14.6, 7.35, 39.3])(d)),
      [-18, 0, 38, 'drop'],
      'ha-16',
    ],
  },
  'harness.updraft': {
    'ha-8>ha-8': ['ha-8'],
    'ha-10>ha-8': [(d) => (d.p.has('bell') ? air([0, 1, 0], 23.5, [-2.7, 22, 9])(d) : pea(d)), 'ha-8'],
    '>ha-8': [air([0, 1, 0], 23.5, [-2.7, 22, 9]), 'ha-8'],
    '>ha-9': [air([0, 1, 0], 33.5, [-7.8, 32, -8.8]), 'ha-9'],
    // From Tuning we are on the opposite ledge, ten metres higher.
    'ha-9>ha-10': [[-7.8, 32, -7.3], [0, 0, 0, 'glide'], 'ha-10'],
    '>ha-10': [[-2.7, 22, 7.6], [0, 0, 0, 'glide'], 'ha-10'],
  },
};
