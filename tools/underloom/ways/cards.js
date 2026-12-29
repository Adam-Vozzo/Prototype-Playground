/** Ways through the Cards that aren't made of walking and jumping. See tools/underloom/drive.js. */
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
      hand = d.p.pos.clone().setY(d.p.pos.y + 1.2),
      far = hand.distanceTo(mark),
      wall = g.solids.ray(hand, mark.clone().sub(hand).normalize(), far - 0.4);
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
const PI = Math.PI;
/** Where `v` lies as the room counts. */
export const own = (d, v) => v.clone().sub(d.w.here.p(0, 0, 0));
/** The moving floor whose middle is now within `r` of a point of the room. */
export const floorAt = (d, at, r) => d.g.solids.movers.find((m) => m.solid && own(d, m.node.position).distanceTo({ x: at[0], y: at[1], z: at[2] }) < r);
/** From where one stands onto a moving floor as it comes past `at`, and along with it for as long as `on` says. */
export const board = (from, at, r, on, most = 40) => async (d) => {
  const { p } = d;
  for (let i = 0; i < 4; i++) {
    if (from) await d.find([d.w.here.p(...from)], 'where it comes past');
    // Not one that is about to leave: one that has just come.
    await d.until(() => !floorAt(d, at, r), 12);
    let m = null;
    if (!(await d.until(() => (m = floorAt(d, at, r)), 14, 'a floor to come past'))) return false;
    d.press('jump');
    const got = await d.until(() => {
      if (p.pos.y > m.node.position.y + 0.9) d.press('jump', false);
      if (p.move === 'ledge') d.press('jump', d.time % 0.4 < 0.2);
      return d.lean(m.node.position, 1), p.grounded && p.pos.distanceTo(m.node.position) < 1.9;
    }, 2.6);
    d.press('jump', false);
    d.still();
    if (!got) {
      await d.wait(0.5);
      continue;
    }
    // Stand in the middle of it.
    const done = await d.until(() => (Math.hypot(m.node.position.x - p.pos.x, m.node.position.z - p.pos.z) > 0.5 ? d.lean(m.node.position, 0.7) : d.still(), on(own(d, p.pos), m) || p.pos.distanceTo(m.node.position) > 3), most);
    d.still();
    if (done && p.pos.distanceTo(m.node.position) < 3) return true;
  }
  return d.fail(`could not ride the floor that passes ${at}`);
};
/** The same line, from wherever one is just now. */
const swing = (at, off) => async (d) => {
  const was = d.tilt,
    { g, w } = d,
    mark = w.here.p(...at);
  // Up is less: the camera goes under for it. Till it is looking at it.
  d.tilt = -1;
  for (let n = 0; n < 45 && !(n > 8 && d.p.reach?.at.distanceTo(mark) < 1); n++) {
    const eye = g.camera.position;
    g.rigging.yaw = Math.atan2(mark.x - eye.x, mark.z - eye.z);
    g.rigging.pitch = -Math.atan2(mark.y - eye.y, Math.hypot(mark.x - eye.x, mark.z - eye.z));
    await d.frame();
  }
  const held = await d.line(at, { hold: false });
  d.tilt = was;
  if (!held) return false;
  const goal = d.w.here.p(...off);
  await d.until(() => (d.lean(goal, 1), d.p.move === 'ledge' && d.press('jump', d.time % 0.4 < 0.2), d.p.grounded), 7);
  d.still();
  return Math.abs(d.p.pos.y - goal.y) < 1.2 || d.fail(`the ring at ${at} did not get to ${off}`);
};
const has = (what, yes, no) => (d) => (d.p.has(what) ? yes : no)(d);

/* ---------- the Canyon ---------- */
const over = [
  has('ladder', walls([-20.5, 32, 15.3], 0, 41, [-20.5, 41, 12.2]), ring([-20.5, 32, 15.3], [-20.5, 45.6, 15.3], [-20.5, 41, 12])),
  [-17, 41, 9.4], [0, 41, 9], [20, 41, 9], [29, 41, 9],
];
// The floor map sees the gaps between the leaves in their starting positions.
// Cross along their sunlit edges so a quarter turn never catches the walker.
const bed = [[-23.6, 0, 5.8], [-11, 0, 6.6], [12, 0, 7.3], [26, 0, 6.4]];
const along = (points) => [(d) => d.find([d.w.here.p(...points[0])], 'the sunlit side'), ...points.slice(1)];
const outOfSlot = (d) => d.at.x < -24 ? d.go(over) : true;
/* ---------- the Laced Stair ---------- */
const booth = [
  board([-0.6, 0, 7.2], [0.7, 0.5, 4.6], 0.9, (q) => q.y > 37.2),
  swing([1.6, 48, -8], [1.3, 40, -11.4]),
];
const outOfBooth = ring([1.3, 40, -12.6], [1.6, 48, -8], [3.4, 0, -3]);
/* ---------- the Hall of Holes ---------- */
const chimney = walls([-11.7, 0, 10.6], PI / 2, 13.4, [-11.7, 12, 14.6]);
/* ---------- the Chain Drive ---------- */
/** Does any link go by? */
const goes = async (d) => {
  const at = () => d.g.solids.movers.filter((m) => Math.abs(own(d, m.node.position).z + 4) < 0.1).map((m) => m.node.position.y).join();
  const was = at();
  return d.until(() => at() !== was, 3.4);
};
/** Since the Reader stopped it stands until its card is struck. */
const start = async (d) => {
  if (await goes(d)) return true;
  if (!(await d.find([d.w.here.p(4.4, 0, 11.6)], 'the card'))) return false;
  const c = d.g.things.all.find((e) => e.kind === 'card' && d.w.here.box.containsPoint(e.pos)),
    hit = { kind: 'strike', damage: 1, from: d.p, at: c.pos.clone(), dir: d.w.here.p(0, 0, 1).sub(d.w.here.p(0, 0, 0)), knock: 1 };
  c.hit(hit, d.g);
  d.g.bus.emit('hit', { target: c, hit, result: 'clink' });
  return goes(d);
};
const up = [start, board([-3.2, 2, -1.34], [-3.9, 2.8, -4], 1, (q) => q.y > 47.6 && q.x < -9), [-13.4, 48, -4], [-14, 48, 4]],
  ride = board([-13.2, 48, -4], [-9.2, 47.8, -4], 1.2, (q) => q.y < 3),
  // On over the top and down the other side; or, if it stands, off the edge.
  down = [async (d) => ((await goes(d)) ? (await ride(d)) && d.to(0, 2, 1) : d.go([[-13, 48, -2.2], [-10.9, 0, -1.9, 'drop']]))];

/** What hangs in a planned arch and wants a hand: the note for glass, a flame for wax, a tug at the thread. */
const open = (id, sill, mid) => async (d) => {
  const { g, p, w } = d,
    done = () => !!g.save.flags['cards.' + id],
    hand = id === 'ca-17' ? 'unpick' : p.has('toll') ? 'toll' : 'wick';
  if (done()) return true;
  if (!(await d.find([w.here.p(...sill)], id)) || !p.has(hand)) return d.fail(`${id} wants ${hand}`);
  await d.reach(w.here.p(...sill), '', null, { near: 0.3, quiet: true, most: 4 });
  d.aim(w.here.p(...mid));
  if (hand === 'unpick') d.press('use');
  else await d.tap(hand);
  const ok = await d.until(done, 12);
  if (hand === 'unpick') d.press('use', false);
  await d.wait(0.5);
  return ok || d.fail(`${id} would not open to ${hand}`);
};
const wax = [open('ca-11', [12, 0, 1.3], [14, 1.4, 1.3]), 'ca-11'];

/** Walk straight through the seam. The first green strip is the only turn
 * to take by hand, and only for the side exit. */
const waste = (flap) => async (d) => {
  const { w, p, g } = d, lip = w.here.p(-39, 164, -8.7);
  const on = await d.until(() => !!p.chute || (d.lean(lip), false), 4, 'the tin lip');
  d.still();
  if (!on) return false;
  if (flap) {
    await d.until(() => p.pos.y < 31, 15);
    g.input.virtual.x = -1;
  }
  const off = await d.until(() => !p.chute, 50, 'the end of the chute');
  d.still();
  if (!off) return false;
  await d.until(() => p.grounded, 2);
  return flap ? w.here.id === 'cards.chute' && d.to(-47.6, 108, 5.3) : w.here.id === 'dye.ventfoot';
};

/** The rest of the way to a door on foot. The driver cuts a door's name off the end of a way, so the name alone does not walk there. */
const on = (id) => (d) => d.walk(id);
const downStair = (id) => [(d) => d.find([d.w.here.p(18.5, 22, -7.5)], 'the foot of the stair'), on(id), id];

export default {
  'cards.canyon': {
    // Take the long glide before riding down. From the Index or Yard,
    // follow the sunlit edge to the hoist first.
    '>ca-lint-1': [
      (d) => d.at.y > 30 ? outOfSlot(d) : d.go(along(bed)),
      (d) => d.find([d.w.here.p(30.4, 41, 9)], 'the end of the rail'),
      [30, 31, -15, 'jump sprint glide'],
    ],
    'ca-1>ca-2': [outOfSlot, ...along([...bed].reverse()), on('ca-2'), 'ca-2'],
    'ca-1>ca-7': [outOfSlot, ...along([...bed].reverse()), on('ca-7'), 'ca-7'],
    'ca-2>ca-1': [...along(bed), on('ca-1'), 'ca-1'],
    'ca-7>ca-1': [...along(bed), on('ca-1'), 'ca-1'],
  },
  // Down the round stair to its foot: what is under it can't be jumped on.
  'cards.index': { 'ca-4>ca-2': downStair('ca-2'), 'ca-16>ca-2': downStair('ca-2'), 'ca-16>ca-3': downStair('ca-3') },
  'cards.press': { '>ca-9': [open('ca-9', [-14, 14, -22.7], [-16, 15.4, -22.7]), 'ca-9'] },
  'cards.yard': {
    '>ca-notion-tape': [[-8.7, 0, -9.6], [-8.7, 2.32, -12.7], [-10.1, 4.7, -17.35], [-5.86, 7.08, -16.82], [-4.4, 8.6, -13], [2, 9.1, -13]],
  },
  'cards.stormdoor': {
    // Between the tallest stack and the wall behind it.
    '>ca-lint-2': [[1, 0, -14.5], (d) => d.reach(d.w.here.p(-3.2, 0, -14.5), '', null, { near: 0.16 }), walls([-3.2, 0, -14.5], 0, 11, [-3, 11, -12]), [-3, 11, -12]],
    'ca-15>kr-storm': [(d) => d.at.y > 5 ? d.to(1, 0, -8, 'drop') : true, [2, 0, -8], [2, 0, 3], [0.3, 0, 14]],
  },
  'cards.blanks': {
    '>ca-page-blanks': [[-9, 0, 3], [-0.2, 0, 3], [-0.2, 2.4, 5.8], [2.8, 4.8, 7.4], [0, 6.9, 8], [-3, 9, 10.4]],
    'ca-11>ca-12': [(d) => d.at.y > 6 ? d.to(-3, 0, 3, 'drop') : d.to(-9, 0, 3), [11, 0, 5], [16, 0, 8.3]],
    '>ca-11': [[11, 0, 5], [-9, 0, 3], [-10.4, 0, -0.7], [-16, 2, -0.7], open('ca-11', [-16, 2, -0.7], [-18, 3.4, -0.7]), 'ca-11'],
  },
  // By the loose end of the thread: it hangs at the left foot of the door, and has to be in reach.
  'cards.lastcard': { '>ca-17': [open('ca-17', [9.1, 0, 4.5], [9.8, 0.4, 4]), (d) => d.find([d.w.here.p(8.4, 0, 5.3)], 'ca-17'), 'ca-17'] },
  'cards.chute': { 'ca-17>ca-waste': [waste(false)], 'ca-17>ca-chute': [waste(true)] },
  'cards.holes': { 'ca-5>ca-8': [(d) => d.find([d.w.here.p(-11.7, 0, 5)], 'the two sheets'), chimney, on('ca-8'), 'ca-8'] },
  'cards.lacestair': {
    'ca-8>ca-10': [...booth, on('ca-10'), 'ca-10'],
    'ca-11>ca-10': [...booth, on('ca-10'), 'ca-10'],
    'ca-10>ca-8': [outOfBooth, on('ca-8'), 'ca-8'],
    'ca-10>ca-11': [outOfBooth, ...wax],
    '>ca-11': wax,
  },
  'cards.chain': {
    'ca-9>ca-15': [...up, on('ca-15'), 'ca-15'],
    'ca-10>ca-15': [...up, on('ca-15'), 'ca-15'],
    'ca-15>ca-9': [...down, open('ca-9', [20, 0, 11.3], [22, 1.4, 11.3]), 'ca-9'],
    '>ca-9': [open('ca-9', [20, 0, 11.3], [22, 1.4, 11.3]), 'ca-9'],
    'ca-15>ca-10': [...down, on('ca-10'), 'ca-10'],
  },
};
