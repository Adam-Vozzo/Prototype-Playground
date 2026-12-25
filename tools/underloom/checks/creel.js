/**
 * The real hero, with real input, through the Creel.
 *
 *   node tools/underloom/shot.mjs --room creel.beltfoot --script tools/underloom/checks/creel.js --query part=beltfoot
 *
 * Parts are listed at the bottom, by room and the doors they join; several with commas. `failed` should say 'nothing'. A route is a list of
 * points in the room's own space (x east, y up, z south). The hero steers for each in turn and jumps when something stands in the way or the
 * floor stops. Words after a point: 'sprint', 'drop' (let yourself fall), 'climb' (up a pole to that height, then off towards the next point),
 * 'line' (throw the line at this point, be pulled there and thrown on towards the next), 'ride:4' (stay on whatever carries you, and jump 4 m before the point), 'still' (wait), 'hop' (jump first), 'collar' (a small floor with something in the middle
 * of it), 'land' (come down there after the line), 'grab' (until hands or feet
 * have a line or a pole), 'cable' (along the line one is on, to its end).
 */
const p = g.player,
  w = g.world,
  failed = [],
  log = [],
  q = new URLSearchParams(location.hash.split('?')[1]);
g.drawing = false;
g.cheats.god = true;
p.lent = false;
const pause = (ms = 0) => new Promise((r) => setTimeout(r, ms));
let frames = 0,
  time = 0;
async function frame(dt = 1 / 30) {
  g.frame(dt);
  frames++;
  time += dt;
  if (!w.idle) await pause(3);
  else if (!(frames % 20)) await pause();
}
const UP = new T.Vector3(0, 1, 0),
  DOWN = new T.Vector3(0, -1, 0),
  v = new T.Vector3(),
  dir = new T.Vector3();
const own = (a = p.pos) => {
  const o = w.here.p(0, 0, 0);
  return [a.x - o.x, a.y - o.y, a.z - o.z].map((n) => +n.toFixed(1)).join(',');
};
const steer = (at) => (g.rigging.yaw = Math.atan2(at.x - p.pos.x, at.z - p.pos.z));
const still = () => {
  g.input.virtual.y = 0;
  for (const a of ['jump', 'dash', 'crouch', 'line', 'aim']) g.input.press(a, false);
};
const wait = async (s) => {
  still();
  for (let t = 0; t < s; t += 1 / 30) await frame();
};
/** Throw the line at a point with a ring or a bar at it. */
async function line(at) {
  for (let i = 0; i < 4; i++) {
    steer(at);
    g.rigging.pitch = -Math.atan2(at.y - p.pos.y - 1.5, Math.hypot(at.x - p.pos.x, at.z - p.pos.z)) * 0.9;
    await frame();
  }
  g.input.press('line');
  await frame();
  g.input.press('line', false);
  let got = false;
  for (let t = 0; t < 2.4; t += 1 / 30) {
    await frame();
    if (p.move === 'swing') got = true;
    if (got && p.move !== 'swing') break;
  }
  g.rigging.pitch = 0;
  return got;
}
/** Steer for a point of the room until near it. */
async function to(x, y, z, how = '', next = null) {
  const at = w.here.p(x, y, z),
    room = w.here.id,
    t0 = time,
    most = 9 + p.pos.distanceTo(at) / 2.2,
    on = next && Array.isArray(next) ? w.here.p(...next) : null;
  if (how.includes('line')) {
    const got = await line(at);
    if (on) steer(on);
    if (!got) failed.push(`${room}: the line didn't take at ${x},${y},${z} from ${own()}`);
    return got;
  }
  if (how.includes('still')) {
    still();
    for (; time - t0 < most && Math.abs(p.pos.y - at.y) > 0.5; ) await frame();
    return true;
  }
  let held = -1,
    stuck = 0;
  const trail = [],
    was = p.pos.clone(),
    climb = how.includes('climb');
  if (how.includes('hop')) g.input.press('jump', !!(held = 0.45));
  while (time - t0 < most) {
    dir.set(at.x - p.pos.x, 0, at.z - p.pos.z);
    const far = dir.length();
    dir.normalize();
    if (w.here.id !== room) break;
    if (how.includes('grab') && p.move === 'pole' && time - t0 > 0.3) return still(), true;
    if (how.includes('cable') && p.move === 'pole' && far < 1.2) return true;
    if (how.includes('collar') && far < 1.6 && p.grounded && Math.abs(p.pos.y - at.y) < 0.5) break;
    if (how.includes('land') && far < 1.6 && p.grounded && Math.abs(p.pos.y - at.y) < 0.9) break;
    if (!climb && far < 0.8 && Math.abs(p.pos.y - at.y) < 0.9 && p.grounded) break;
    if (climb && p.pos.y > at.y - 0.25 && p.move === 'pole') {
      if (on) steer(on);
      g.input.virtual.y = 1;
      g.input.press('jump');
      await frame();
      await frame();
      g.input.press('jump', false);
      break;
    }
    if (far > 0.05) steer(at);
    g.input.virtual.y = how.includes('drop') && !p.grounded ? Math.min(1, far) : 1;
    const speed = Math.hypot(p.vel.x, p.vel.z);
    let jump = false;
    if (p.grounded && p.move === 'ground') {
      const low = v.copy(p.pos).addScaledVector(UP, 0.55),
        wall = g.solids.ray(low, dir, 0.7 + speed * 0.09),
        ground = g.solids.ray(v.copy(p.pos).addScaledVector(dir, 0.35 + speed * 0.05).addScaledVector(UP, 0.4), DOWN, 1.5);
      if (wall && wall.normal.y < 0.5 && at.y > p.pos.y - 0.5) jump = true;
      if (!ground && at.y > p.pos.y - 1.6 && far > 1.2 && !how.includes('drop')) jump = true;
      if (climb && far < 1.6) jump = true;
      if (how.includes('ride')) jump = far < +(how.split(':')[1] ?? 1.6) && at.y > p.pos.y - 1.2;
    }
    if (jump && held < -0.1) g.input.press('jump', !!(held = 0.45));
    held -= 1 / 30;
    if (held <= 0) g.input.press('jump', false);
    g.input.press('dash', how.includes('sprint') || (how.includes('dash') && far < 3 && far > 1));
    if (p.pos.distanceTo(was) < 0.05) stuck += 1 / 30;
    else {
      stuck = 0;
      was.copy(p.pos);
    }
    if (p.move === 'pole' && how.includes('cable') && stuck < 1.5) held = -1;
    else if (stuck > (how.includes('ride') ? 0.25 : 0.8) && (p.grounded || p.move === 'pole')) {
      g.input.press('jump', !!(held = 0.45));
      stuck = 0;
    }
    await frame();
    if (!(frames % 5)) trail.push(own() + (jump ? '!' : '') + p.move[0]);
  }
  still();
  const ok = w.here.id !== room || (Math.hypot(at.x - p.pos.x, at.z - p.pos.z) < 1.6 && Math.abs(p.pos.y - at.y) < 1) || (climb && p.pos.y > at.y - 0.8);
  if (!ok) {
    failed.push(`${room}: wanted ${x},${y},${z}, is at ${own()} (${p.move})`);
    log.push(trail.slice(-14).join(' '));
  }
  return ok;
}
/** Through a door of the room we are in. */
async function door(id) {
  const from = w.here,
    d = from.doors[id],
    way = w.doors.get(id),
    s = Math.sin(d.yaw),
    c = Math.cos(d.yaw);
  if (!(await to(d.at[0] + s * 1.6, d.at[1], d.at[2] + c * 1.6))) return false;
  if (way.plan.kind === 'lift') {
    // Into the car, up or down with it, and out at the other end.
    const k = from.id === way.plan.a ? 0 : 1;
    for (let t = 0; t < 40 && way.shutters[k].open < 0.9; t += 1 / 30) await frame();
    if (way.shutters[k].open < 0.9) return failed.push(`${id}: the car never came`), false;
    const car = from.p(d.at[0] - s * 2.8, d.at[1], d.at[2] - c * 2.8);
    for (let t = 0; t < 4 && Math.hypot(car.x - p.pos.x, car.z - p.pos.z) > 0.5; t += 1 / 30) {
      steer(car);
      g.input.virtual.y = 1;
      await frame();
    }
    still();
    for (let t = 0; t < 60 && !(w.here !== from && way.shutters[1 - k].open > 0.9); t += 1 / 30) await frame();
    if (w.here === from) return failed.push(`${id}: still in the car at ${own()}`), false;
    const e = w.here.doors[id];
    return to(e.at[0] + Math.sin(e.yaw) * 1.6, e.at[1], e.at[2] + Math.cos(e.yaw) * 1.6);
  }
  for (let t = 0; t < 14 && !way.clear; t += 1 / 30) await frame();
  if (!way.clear) return failed.push(`${id} stays shut: ${JSON.stringify(Object.fromEntries(Object.entries(way).filter(([, x]) => typeof x !== 'object' && typeof x !== 'function')))}`), false;
  const out = from.p(d.at[0] - s * 2.4, d.at[1], d.at[2] - c * 2.4);
  for (let t = 0; t < 5 && (w.here === from || p.pos.distanceTo(out) > 1.4); t += 1 / 30) {
    steer(out);
    g.input.virtual.y = 1;
    await frame();
    if (w.here !== from && Math.hypot(out.x - p.pos.x, out.z - p.pos.z) < 0.6) break;
  }
  still();
  if (w.here === from) return failed.push(`could not get through ${id}`), false;
  return true;
}
/** A whole route, and out of the door at its end if it names one. */
async function go(points) {
  const from = time;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    if (typeof a === 'string') {
      if (!(await door(a))) return false;
      continue;
    }
    if (typeof a === 'function') {
      await a();
      continue;
    }
    const [x, y, z, how] = a;
    if (!(await to(x, y, z, how ?? '', points[i + 1]))) return false;
  }
  log.push(`${Math.round(time - from)} s to ${w.here.id} ${own()}`);
  return true;
}
/** Stand in a room: at one of its doors, or at a point of it. `knows`: the stitches, 'running+catch'. */
const start = async (room, at, knows = '') => {
  p.stitches = new Set(knows.split('+').filter(Boolean));
  const id = 'creel.' + room,
    t0 = performance.now();
  if (w.here?.id !== id || typeof at === 'string') void g.go('world', typeof at === 'string' ? `${id}:${at}` : id);
  await pause(20);
  while (w.here?.id !== id && performance.now() - t0 < 25000) await frame();
  if (w.here?.id !== id) return failed.push(`never got to ${id}`), false;
  if (at && typeof at !== 'string') p.place(w.here.p(...at));
  for (let i = 0; i < 20; i++) await frame();
  return true;
};
/** Use the nearest thing in reach. */
const use = async () => {
  const e = g.things.all.filter((o) => o.interact && o.interact.ready?.() !== false && o.pos.distanceTo(p.pos) < 3.4).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos))[0];
  if (!e) return failed.push(`nothing to use at ${own()} in ${w.here.id}`), false;
  e.interact.use(g);
  await frame();
  return true;
};
const until = async (test, most, what) => {
  still();
  for (let t = 0; t < most && !test(); t += 1 / 30) await frame();
  if (!test()) failed.push(`waited ${most} s for ${what}`);
};
const early = "running+tacking",
  late = 'running+tacking+catch+bell+ladder+bias';
/** Throw a pin at a point of the room. */
async function pin(x, y, z) {
  const at = w.here.p(x, y, z),
    n = g.things.tagged('pin').length;
  g.input.press('aim');
  for (let i = 0; i < 12; i++) {
    steer(at);
    g.rigging.pitch = -Math.atan2(at.y - p.pos.y - 1.35, Math.hypot(at.x - p.pos.x, at.z - p.pos.z));
    await frame();
  }
  g.input.press('aim', false);
  await wait(0.7);
  g.rigging.pitch = 0;
  if (g.things.tagged('pin').length === n) failed.push(`no pin thrown at ${x},${y},${z}`);
  return true;
}
/** Up a screw of steps round (cx, cz): whatever is a step higher and a little further round, until `high` or until it goes down as fast as we go up. */
async function screw(cx, cz, R, high, most, step = 0.9) {
  const o = w.here.p(cx, 0, cz),
    q = new T.Vector3(),
    from = time;
  let best = 0;
  while (time - from < most && p.pos.y - o.y < high) {
    const a = Math.atan2(p.pos.x - o.x, p.pos.z - o.z),
      seen = [];
    for (let da = 0.2; da < 0.95; da += 0.04) {
      q.set(o.x + Math.sin(a + da) * R, p.pos.y + 2.4, o.z + Math.cos(a + da) * R);
      const h = g.solids.ray(q, DOWN, 2.4);
      if (h && h.point.y > p.pos.y + step * 0.45 && h.point.y < p.pos.y + step * 2.2) seen.push([da, h.point.y]);
    }
    if (!seen.length || !p.grounded) {
      if (p.grounded) {
        g.input.virtual.y = 0;
        if (Math.abs(Math.hypot(p.pos.x - o.x, p.pos.z - o.z) - R) > 0.5) {
          steer(q.set(o.x + Math.sin(a + 0.1) * R, 0, o.z + Math.cos(a + 0.1) * R));
          g.input.virtual.y = 0.5;
        }
      }
      await frame();
      g.input.press('jump', false);
      continue;
    }
    const da = seen[Math.floor(seen.length / 2)][0];
    q.set(o.x + Math.sin(a + da) * R, 0, o.z + Math.cos(a + da) * R);
    g.input.press('jump');
    for (let t = 0; t < 0.62; t += 1 / 30) {
      const far = Math.hypot(q.x - p.pos.x, q.z - p.pos.z);
      steer(q);
      g.input.virtual.y = Math.min(1, far * 1.4);
      if (t > 0.3) g.input.press('jump', false);
      await frame();
      if (t > 0.2 && p.grounded) break;
    }
    g.input.press('jump', false);
    best = Math.max(best, p.pos.y - o.y);
  }
  still();
  log.push(`screw: ${best.toFixed(1)} m up in ${Math.round(time - from)} s`);
  return best;
}
/** Up between two walls, from one to the other. */
async function chimney(x0, x1, z, high) {
  const o = w.here.p(0, 0, 0),
    from = time,
    q = new T.Vector3();
  let side = 1;
  for (; time - from < 40 && p.pos.y - o.y < high; ) {
    q.set(o.x + (side > 0 ? x1 : x0), 0, o.z + z);
    steer(q);
    g.input.virtual.y = 1;
    if (p.grounded && p.move === 'ground') g.input.press('jump');
    if (p.move === 'cling') {
      side = p.pos.x - o.x > (x0 + x1) / 2 ? -1 : 1;
      q.set(o.x + (side > 0 ? x1 : x0), 0, o.z + z);
      steer(q);
      g.input.press('jump', false);
      await frame();
      g.input.press('jump');
      for (let i = 0; i < 5; i++) await frame();
    }
    await frame();
  }
  still();
  log.push(`chimney: ${(p.pos.y - o.y).toFixed(1)} m up in ${Math.round(time - from)} s`);
}
const run = async (room, from, points, knows = early) => (await start(room, from, knows)) && (await go(points));

const parts = {
  beltfoot: () => run('beltfoot', 'cr-belt', [[7.6, 0.4, -13.6], [-8.4, 6.4, -12.6, 'ride'], [-11, 6.4, -8.6], [-11, 12, 13, 'ride'], [-2, 12, 12.6], [4, 12, 14.4], 'cr-1']),
  beltback: async () => ((g.save.events['#carder'] = true), run('beltfoot', 'cr-1', [[4, 12, 14.4], [0, 0, 6, 'drop'], [10, 0, -3], 'cr-belt'])),
  // From the town: up by the bobbin hoist, along all three rolling roads, to the gallery and out to the stair.
  lowracks: () => run('lowracks', 'cr-waiter', [[2.7, 1.2, 24.6], [0, 2.4, 22.8], [0, 4.2, 3.6, 'ride:4.7'], [0, 4.2, -6], [0, 6.4, -9.8], [0, 6.1, -29.4, 'ride:3.6'], [6, 8.3, -30.4], [1.6, 10.1, -32.4], [0, 12.2, -27.8], [0, 14, -4.4, 'ride:4.6'], [-13, 14, -7.7], 'cr-3'], 'running'),
  lowsides: async () => (await run('lowracks', [-13, 14, -7.7], [[-13.6, 14, -20], [-14, 14, -30.7], 'cr-2'], 'running')) && (await run('lowracks', 'cr-1', [[-8, 0, -20], [9.6, 0, -26.7], 'cr-4'], 'running')),
  counting: () => run('counting', 'cr-2', [[4, 0, 5], [0.7, 0.3, 4.4], [-0.9, 1.5, 4.4, 'hop'], [-2.5, 2.9, 4.4, 'hop'], [-5, 4.9, 3, 'hop'], [-6, 5.2, -2.2]]),
  countdoor: () => run('counting', 'cr-13', [[0.3, 0, -4], [4, 0, 6], 'cr-2'], late),
  // Without a stitch the stair is a toy: six metres is as high as it lets you.
  turntoy: () => run('turning', 'cr-3', [[7, 0, 2], [5, 0, 7], () => screw(2, 4, 4.2, 5.2, 25), [-1, 6, -4], [-8, 6, -8]], 'running'),
  turning: () => run('turning', 'cr-3', [[-1.6, 0, 11], () => pin(-4.9, 3.9, 10.6), [5, 0, 7.4], () => screw(2, 4, 4.2, 29.3, 90), [-5.6, 30, 6], [-11.6, 30, -7.7], 'cr-5']),
  chimney: () => run('turning', 'cr-3', [[-7.7, 0, 7], [-7.7, 0, 11.4], () => chimney(-9.3, -6.2, 11, 30.6), [-7.7, 30, 6], 'cr-5'], 'running+ladder'),
  spindles: () => run('spindles', 'cr-5', [[16.6, 1.2, 9.4], [15, 2.4, 7.6], [13, 2.5, 9.5, 'collar'], [9.7, 3.8, 10.4, 'hop grab'], [4.8, 5.2, 11.7, 'cable'], [3.5, 5.3, 12, 'collar'], [0.3, 6.6, 11.0, 'hop grab'], [-4.8, 8.0, 9.4, 'cable'], [-6, 8.1, 9, 'collar'], [-8.4, 9.3, 6.6, 'hop grab'], [-12.1, 10.7, 2.9, 'cable'], [-13, 10.7, 2, 'collar'], [-10.4, 12.5, -0.2, 'hop grab'], [-8.0, 13.8, -2.3, 'cable'], [-6, 14, -5, 'hop'], [5, 14, -5.6], [7.9, 12.8, -9.6, 'hop grab'], [10.3, 10.8, -12.9, 'cable'], [11, 9.9, -14, 'collar'], [7.7, 8.5, -14.9, 'hop grab'], [4.9, 7.0, -15.7, 'cable'], [3.6, 6.1, -16, 'collar'], [0.3, 5.4, -15.1, 'hop grab'], [-6.7, 3.2, -13.3, 'cable'], [-2, 0, -17, 'drop'], 'cr-6']),
  crabshelf: () => run('crabshelf', 'cr-4', [[-9.6, 18, 7.6], [0, 15.6, 12.4], [9.6, 13.2, 7.6], [11, 10.8, -4], [4, 8.4, -11.6], [7, 6, -2], [2.6, 3.6, 6.4], [-6, 1.4, 6.4], [-8.4, 0.3, 1], [0, 0, -3]]),
  highracks: () => run('highracks', 'cr-6', [[-11, 28, 15.8], [2.2, 27, 15.8], [11.4, 26.4, 15.8], [20.6, 26, 15.8], 'cr-7']),
  highwest: () => run('highracks', 'cr-6', [[-19, 28, 14], [-24, 28, 9], [-24, 6, 0, 'drop'], [-32, 6, -10], 'cr-8']),
  windgap: () => run('windgap', 'cr-7', [[-6.6, 2.2, -11.4], [0.6, 4.3, -11.4], [8, 6.5, -11.4], [0.6, 8.7, -11.4], [-6.6, 10.9, -11.4], [-11.4, 13, -7], [-11.4, 15.2, 0], [-11.4, 17.4, 7], [-11.4, 19.5, 0], [-11.4, 21.7, -7], [-6.6, 23.9, -11.4], [0.6, 26.1, -11.4], [8, 28.2, -11.4], [0.6, 30.4, -11.4], [-6.6, 32.6, -11.4], [-11.4, 34.8, -7], [-11.4, 36.9, 0], [-11.4, 39.1, 7], [-11, 40.4, 11.4], [2, 40.4, 11]]),
  washing: () => run('washing', 'cr-8', [[25, 0, 6], [22, 0, 0], [15.6, 0, 0.4], [13, 0, 6.6], [4, 0, 7], [0, 0, -1.4], [-7, 0, -1], [-9.7, 0, 13], 'cr-9']),
  threadbridge: () => run('threadbridge', 'cr-9', [[12, 42, 0], [5, 40, 0, 'hop grab'], [-19.6, 27.5, 0, 'cable'], [-24, 27, 0, 'hop'], [-31, 22, 0, 'drop'], [-22, 22, 0], [-16, 20.3, 0, 'hop grab'], [29, 4.4, 0, 'cable'], [32, 4, 1], 'cr-10']),
  dowager: async () => ((g.save.events['#dowager'] = true), run('dowager', 'cr-10', [[-19, 0, 10.3], 'cr-11'])),
  run: () => run('run', 'cr-11', [[6, 16, -2], [1, 16, 4], [9, 26.5, 7.4, 'line'], [10.3, 0, 7.6, 'drop'], [10.3, 0, 11], 'cr-12'], late),
  // In by the hole in the roof, with a bell and without the stitch that is lying there.
  runabove: async () => {
    if (!(await start('run', [4, 57, 6], 'running+bell'))) return;
    await until(() => p.grounded, 12, 'the floor');
    await to(-5.6, 16, -0.4);
    await to(-5.6, 17, -2, 'hop');
    await wait(2);
    // It is shown how, and wants to see it done.
    g.input.press('line');
    await frame();
    g.input.press('line', false);
    await wait(3);
    if (!p.has?.('catch') && !p.stitches.has('catch')) failed.push('no Catch Stitch');
    await to(-9.4, 16, -2);
    await use();
    await wait(1);
    if (!g.save.events['#caught']) failed.push('#caught is not set');
  },
  hoist: () => run('hoist', 'cr-12', [[-3, 30, -1], ...zigzag(), [2, 98, 5], [5.3, 98, 2.6], [5.3, 98, 0.4], use, () => until(() => own().split(',')[1] < 56.6, 40, 'the town'), use, () => wait(1), 'cr-hoist'], late),
  windowsill: () => run('windgap', [-10.2, 37.2, 1], [[4.6, 38.4, 7.7, 'line'], [9.6, 32, 6.7, 'land'], [11.6, 32, 7], 'cr-wind'], late),
  flue: () => run('flue', 'cr-15', [[-8, 20, 5], [0, 0, 0, 'drop'], 'cr-16'], late),
};
const zigzag = () => [[39, 1], [48, -1], [57, 1], [66, -1], [77, 1], [88, -1], [98, 1]].flatMap(([y, side]) => [[side > 0 ? -4.6 : -0.6, y + 3.8, side * 1.9, 'line'], [-2.6, y, side * 4.6, 'land']]);
const part = q.get('part') ?? 'beltfoot',
  t0 = performance.now();
for (const name of part.split(',')) {
  const n = failed.length;
  try {
    await parts[name]();
  } catch (e) {
    failed.push(`${name}: ${e.stack?.split('\n').slice(0, 3).join(' | ')}`);
  }
  log.push(`${name}: ${failed.length > n ? 'NO' : 'ok'}`);
  if (performance.now() - t0 > 75000) break;
}
still();
return JSON.stringify({ part, seconds: Math.round(time), real: Math.round((performance.now() - t0) / 1000), here: w.here?.id, at: w.here && own(), failed: failed.length ? failed : 'nothing', log }, null, 1);
