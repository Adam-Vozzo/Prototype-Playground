/**
 * The real hero, with real input, through the Creel.
 *
 *   node tools/underloom/shot.mjs --room creel.beltfoot --script tools/underloom/checks/creel.js --query part=beltfoot
 *
 * Parts are listed at the bottom, by room and the doors they join; several with commas. `failed` should say 'nothing'. A route is a list of
 * points in the room's own space (x east, y up, z south). The hero steers for each in turn and jumps when something stands in the way or the
 * floor stops. Words after a point: 'sprint', 'drop' (let yourself fall), 'climb' (up a pole to that height, then off towards the next point),
 * 'line' (throw the line at this point, be pulled there and thrown on towards the next), 'ride' (stay on whatever carries you), 'still' (wait).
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
    g.rigging.pitch = -Math.atan2(at.y - p.pos.y - 1.5, Math.hypot(at.x - p.pos.x, at.z - p.pos.z)) * 0.8;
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
  while (time - t0 < most) {
    dir.set(at.x - p.pos.x, 0, at.z - p.pos.z);
    const far = dir.length();
    dir.normalize();
    if (w.here.id !== room) break;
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
      if (how.includes('ride')) jump = far < 1.6 && at.y > p.pos.y + 0.6;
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
    if (stuck > 0.8 && (p.grounded || p.move === 'pole')) {
      g.input.press('jump', !!(held = 0.45));
      stuck = 0;
    }
    await frame();
    if (!(frames % 5)) trail.push(own() + (jump ? '!' : '') + p.move[0]);
  }
  still();
  const ok = w.here.id !== room || (Math.hypot(at.x - p.pos.x, at.z - p.pos.z) < 1.6 && Math.abs(p.pos.y - at.y) < 1.4) || (climb && p.pos.y > at.y - 0.8);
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
  for (let t = 0; t < 14 && !way.clear; t += 1 / 30) await frame();
  if (!way.clear) return failed.push(`${id} stays shut`), false;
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
const early = 'running+tacking',
  late = 'running+tacking+catch+bell+ladder+bias';
const run = async (room, from, points, knows = early) => (await start(room, from, knows)) && (await go(points));

const parts = {
  beltfoot: () => run('beltfoot', 'cr-belt', [[7.6, 0.4, -13.6], [-8.4, 6.4, -12.6, 'ride'], [-11, 6.4, -8.6], [-11, 12, 13, 'ride'], [4, 12, 14.4], 'cr-1']),
  beltback: () => run('beltfoot', 'cr-1', [[4, 12, 14.4], [0, 0, 6, 'drop'], [10, 0, -3], 'cr-belt']),
  lowracks: () => run('lowracks', 'cr-1', [[-5, 0, -30], [0, 2.4, -24.4], [0, 4.2, -3.4, 'ride'], [0, 4.2, 5], [0, 6.4, 9.6], [2, 6.1, 29.2, 'ride'], [6, 8.3, 30.4], [1.6, 10.1, 32.4], [0, 12.2, 27.8], [-3.6, 14, -4, 'ride'], [-13, 14, -7.7], 'cr-3']),
  lowsides: async () => (await run('lowracks', [-13, 14, -7.7], [[-13.6, 14, -20], [-14, 14, -30.7], 'cr-2'])) && (await run('lowracks', [0, 0, -20], [[8, 0, -26.7], 'cr-4'])),
  counting: () => run('counting', 'cr-2', [[4, 0, 5], [0.6, 0.3, 4.4], [-1.9, 1.9, 4.4], [-2.6, 3.4, 4.4], [-5, 4.9, 3], [-6, 5.2, -2.2]]),
  countdoor: () => run('counting', 'cr-13', [[0.3, 0, -4], [4, 0, 6], 'cr-2'], late),
  turning: () => run('turning', 'cr-3', [[7, 0, 6], () => climbStair(30), [-6, 30, -6], [-11.6, 30, -7.7], 'cr-5']),
  spindles: () => run('spindles', 'cr-5', [[16.6, 1.2, 9.4], [15, 2.4, 7.6], ...web(), 'cr-6']),
  crabshelf: () => run('crabshelf', 'cr-4', [[-10, 18, 9], [0, 15.6, 12.4], [9.6, 13.2, 7.6], [11, 10.8, -4], [4, 8.4, -11.6], [7, 6, -2], [2.6, 3.6, 6.4], [-6, 1.4, 6.4], [-8.4, 0.3, 1], [0, 0, -3]]),
  highracks: () => run('highracks', 'cr-6', [[-11, 28, 15.8], [2.2, 27, 15.8], [11.4, 26.4, 15.8], [20.6, 26, 15.8], 'cr-7']),
  highwest: () => run('highracks', 'cr-6', [[-19, 28, 14], [-24, 28, 9], () => bobbins(), [-24, 6, 0], [-32, 6, -10], 'cr-8']),
  windgap: () => run('windgap', 'cr-7', [[4, 0, -8], ...gapUp()]),
  washing: () => run('washing', 'cr-8', [[25, 0, 10], [16, 0, 13.6], [6, 0, 13], [-9.7, 0, 13], 'cr-9']),
  threadbridge: () => run('threadbridge', 'cr-9', [[12, 42, 0], [-22.4, 27, 0, 'thread'], [-31, 24.6, -9.4], [-28, 22, 0], [31, 4, 0, 'thread'], 'cr-10']),
  dowager: async () => ((g.save.events['#dowager'] = true), run('dowager', 'cr-10', [[-19, 0, 10.3], 'cr-11'])),
  run: () => run('run', 'cr-11', [[6, 16, -2], [-5, 16, 2], [9.4, 27, 7.4, 'line'], [10, 24, 7.6]], late),
  hoist: () => run('hoist', 'cr-12', [], late),
  flue: () => run('flue', 'cr-15', [[-8, 20, 5], [0, 0, 0, 'drop'], 'cr-16'], late),
};
const web = () => [];
const gapUp = () => [];
const climbStair = async () => {};
const bobbins = async () => {};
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
