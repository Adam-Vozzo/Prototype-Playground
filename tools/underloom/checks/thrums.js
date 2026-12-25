/**
 * The real hero, with real input, through the Thrums.
 *
 *   node tools/underloom/shot.mjs --room thrums.heap --script tools/underloom/checks/thrums.js --query part=opening
 *
 * Parts are listed at the bottom. `failed` should say 'nothing'. A route is a list of points in the room's own space; the hero steers for each in
 * turn and jumps when something stands in the way or the ground stops, as somebody would who had never been here. Extra words: 'sprint', 'up' (jump for a shelf one could walk under), 'climb' (up
 * a pole to that height, then off towards the next point), 'drop' (let yourself fall), 'dash', 'slide'.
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
const hold = (a) => g.input.press(a);
/** Steer for a point of the room until near it. */
async function to(x, y, z, how = '', next = null) {
  const at = w.here.p(x, y, z),
    room = w.here.id,
    t0 = time,
    most = 9 + p.pos.distanceTo(at) / 2.5;
  if (y === null) at.y = p.pos.y;
  let held = -1,
    stuck = 0,
    slid = 0;
  const trail = [];
  const was = p.pos.clone();
  const climb = how.includes('climb');
  while (time - t0 < most) {
    dir.set(at.x - p.pos.x, 0, at.z - p.pos.z);
    if (y === null) at.y = p.pos.y;
    const far = dir.length();
    dir.normalize();
    const on = p.grounded || p.move === 'pole';
    if (w.here.id !== room) break;
    if (!climb && far < 0.8 && Math.abs(p.pos.y - at.y) < 0.9 && p.grounded) break;
    if (climb && p.pos.y > at.y - 0.25 && p.move === 'pole') {
      // Off it, towards what comes next.
      if (next) {
        const n = w.here.p(...next);
        g.rigging.yaw = Math.atan2(n.x - p.pos.x, n.z - p.pos.z);
      }
      g.input.virtual.y = 1;
      hold('jump');
      await frame();
      await frame();
      g.input.press('jump', false);
      break;
    }
    if (far > 0.05) g.rigging.yaw = Math.atan2(dir.x, dir.z);
    g.input.virtual.y = how.includes('drop') && !p.grounded ? Math.min(1, far) : 1;
    const speed = Math.hypot(p.vel.x, p.vel.z);
    let jump = false;
    if (p.grounded && p.move === 'ground') {
      const low = v.copy(p.pos).addScaledVector(UP, 0.55),
        wall = g.solids.ray(low, dir, 0.7 + speed * 0.09),
        lead = v.copy(p.pos).addScaledVector(dir, 0.35 + speed * 0.05).addScaledVector(UP, 0.4),
        ground = g.solids.ray(lead, DOWN, 1.5);
      if (wall && wall.normal.y < 0.5 && at.y > p.pos.y - 0.5) jump = true;
      if (!ground && at.y > p.pos.y - 1.6 && far > 1.2 && !how.includes('drop')) jump = true;
      if (climb && far < 1.6) jump = true;
      if (how.includes('up') && far < 3.4 && speed > 3) jump = true;
    }
    if (jump && held < -0.1) hold('jump', (held = 0.45));
    held -= 1 / 30;
    if (held <= 0) g.input.press('jump', false);
    g.input.press('dash', how.includes('sprint') || (how.includes('dash') && far < 3 && far > 1));
    g.input.press('crouch', how.includes('slide') && speed > 5.2 ? true : how.includes('slide') && p.crouch);
    if (p.pos.distanceTo(was) < 0.05) stuck += 1 / 30;
    else {
      stuck = 0;
      was.copy(p.pos);
    }
    if (stuck > 0.8 && on) {
      hold('jump', (held = 0.45));
      stuck = 0;
      slid++;
    }
    await frame();
    if (!(frames % 5)) trail.push(own() + (jump ? '!' : '') + p.move[0]);
  }
  g.input.virtual.y = 0;
  for (const a of ['jump', 'dash', 'crouch']) g.input.press(a, false);
  const ok = w.here.id !== room || (Math.hypot(at.x - p.pos.x, at.z - p.pos.z) < 1.6 && Math.abs(p.pos.y - at.y) < 1.4) || (climb && p.pos.y > at.y - 0.8);
  if (!ok) failed.push(`${room}: wanted ${x},${y},${z}, is at ${own()} (${p.move})`);
  if (!ok) log.push(trail.slice(-14).join(' ') + ` | busy ${g.ui.busy} talking ${!!g.ui.talking} director ${!!g.director?.on} lent ${p.lent} seized ${!!p.seizedBy}`);
  return ok;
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
    const [x, y, z, how] = a,
      n = points[i + 1];
    if (!(await to(x, y, z, how ?? '', Array.isArray(n) ? n : null))) return false;
  }
  log.push(`${Math.round(time - from)} s to ${w.here.id} ${own()}`);
  return true;
}
/** Through a door of the room we are in. */
async function door(id) {
  const from = w.here,
    d = from.doors[id],
    way = w.doors.get(id);
  const s = Math.sin(d.yaw),
    c = Math.cos(d.yaw);
  await to(d.at[0] + s * 1.6, d.at[1], d.at[2] + c * 1.6);
  if (!way.clear && way.plan?.kind === 'latch') await use();
  for (let t = 0; t < 14 && !way.clear; t += 1 / 30) await frame();
  if (!way.clear) return failed.push(`${id} stays shut`), false;
  const out = from.p(d.at[0] - s * 2.4, d.at[1], d.at[2] - c * 2.4);
  for (let t = 0; t < 5 && (w.here === from || p.pos.distanceTo(out) > 1.4); t += 1 / 30) {
    g.rigging.yaw = Math.atan2(out.x - p.pos.x, out.z - p.pos.z);
    g.input.virtual.y = 1;
    await frame();
    if (w.here !== from && Math.hypot(out.x - p.pos.x, out.z - p.pos.z) < 0.6) break;
  }
  g.input.virtual.y = 0;
  if (w.here === from) return failed.push(`could not get through ${id}`), false;
  return true;
}
/** Stand in a room: at one of its doors, or at a point of it. `knows`: the stitches, 'running+catch'. */
const start = async (room, at, knows = '') => {
  p.stitches = new Set(knows.split('+').filter(Boolean));
  const id = 'thrums.' + room,
    t0 = performance.now();
  if (w.here?.id !== id || typeof at === 'string') void g.go('world', typeof at === 'string' ? `${id}:${at}` : id);
  await pause(20);
  while (w.here?.id !== id && performance.now() - t0 < 25000) await frame();
  if (w.here?.id !== id) return failed.push(`never got to ${id}`), false;
  if (at && typeof at !== 'string') p.place(w.here.p(...at));
  for (let i = 0; i < 20; i++) await frame();
  return true;
};

/** Pull the handle in reach. */
const use = async (kind) => {
  const e = g.things.all.filter((o) => o.interact && !o.tags.has('npc') && (!kind || o.kind === kind) && o.interact.ready?.() !== false && o.pos.distanceTo(p.pos) < 3.4).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos))[0];
  if (!e) return failed.push(`nothing to use at ${own()} in ${w.here.id}`), false;
  e.interact.use(g);
  await frame();
  return true;
};
const until = async (test, most, what) => {
  for (let t = 0; t < most && !test(); t += 1 / 30) await frame();
  if (!test()) failed.push(`waited ${most} s for ${what}`);
};
/** Up between two walls `a` and `b` (points at their feet) to a height, then off towards `out`. */
const fold = (a, b, top, out) => async () => {
  let to = b,
    from = a,
    t = 0;
  const aim = (q) => {
    const n = w.here.p(q[0], 0, q[2]);
    g.rigging.yaw = Math.atan2(n.x - p.pos.x, n.z - p.pos.z);
    g.input.virtual.y = 1;
  };
  const high = () => p.pos.y - w.here.p(0, 0, 0).y;
  hold('jump');
  for (; t < 60 && high() < top; t += 1 / 30) {
    aim(to);
    if (p.move === 'cling') {
      [to, from] = [from, to];
      aim(to);
      g.input.press('jump', false);
      await frame();
      hold('jump');
    } else if (p.grounded && !(frames % 12)) {
      g.input.press('jump', false);
      await frame();
      hold('jump');
    }
    if (p.move === 'ledge' || p.move === 'hang') aim(to);
    await frame();
  }
  aim(out);
  if (p.move === 'cling') {
    g.input.press('jump', false);
    await frame();
    hold('jump');
  }
  for (let i = 0; i < 24 && !(i > 6 && p.grounded); i++) {
    aim(out);
    await frame();
  }
  g.input.press('jump', false);
  g.input.virtual.y = 0;
  if (high() < top - 2) failed.push(`${w.here.id}: the fold ends at ${own()} (${p.move})`);
};
/** From ring to ring by a tap of the line, then down at `out`. */
const lines = (list, out) => async () => {
  for (const q of list) {
    const at = w.here.p(...q);
    let near = 99;
    for (let i = 0; i < 70; i++) {
      const eye = g.camera.position;
      g.rigging.yaw = Math.atan2(at.x - eye.x, at.z - eye.z);
      g.rigging.pitch = Math.atan2(eye.y - at.y, Math.hypot(at.x - eye.x, at.z - eye.z));
      if (i === 4) hold('line');
      if (i === 6) g.input.press('line', false);
      await frame();
      near = Math.min(near, p.pos.distanceTo(at));
      if (i > 8 && near < 2.6 && !p.line) break;
    }
    if (near > 3) return void failed.push(`${w.here.id}: ring at ${q} not reached: ${near.toFixed(1)} m, ${own()} (${p.move}), thread ${p.thread}`);
  }
  for (let i = 0; i < 60 && !(i > 6 && p.grounded); i++) {
    const n = w.here.p(...out);
    g.rigging.yaw = Math.atan2(n.x - p.pos.x, n.z - p.pos.z);
    g.input.virtual.y = Math.min(1, Math.hypot(n.x - p.pos.x, n.z - p.pos.z) / 2);
    await frame();
  }
  g.input.virtual.y = 0;
};
const run = async (room, from, points, knows = '') => (await start(room, from, knows)) && (await go(points));

const heap = [[-4.5, 3.2, 2.4], [-7.4, 4.1, 2.2], [-9.2, 5.3, -0.6], [-8.8, 6.4, -4], [-6.2, 7.3, -6.6], [-0.6, 9.4, -3.6], [5, 5.4, -1], 'th-1'],
  comb = [[-12.4, 0, 1], [-12.4, 1.1, -5], [-10.5, 2.3, -5], [-8.6, 3.6, -5], [-6.7, 4.9, -5], [-4.8, 4.9, -4.6], [1.4, 4.9, -2.6], [5.4, 6.3, -3.2], [8, 7.6, -2.6], [10, 14, -1.4, 'climb'], [12.1, 13.2, 1], [12.1, 13.2, 12], [9.3, 12, 17], 'th-2'],
  stair = [[-5, 0, -6], [-5, 0, 9], [-9.6, 0, 9.6], [-10, 1.7, 5.6], [-10, 3.4, 2.8], [-10, 5.1, 0], [-10, 6.8, -2.8], [-10, 8.5, -5.6], [-10, 8.5, -10], [-5.6, 10.2, -10], [-2.8, 11.9, -8.4], [2.6, 15.3, -9], [5.6, 17, -10], [10, 17, -10], [10, 18.7, -5.6], [10, 20.4, -2.8], [10, 22.1, 0], [10, 23.8, 2.8], [10, 25.5, 5.6], [8, 25.5, 10], [4, 25.5, 9], [4, 27.2, 5.6], [4, 28.9, 2.8], [4, 30.6, 0], [4, 32.3, -2.8], [4, 34, -5.6], [9, 34, -10], 'th-3'],
  knot = [[-9, 0, 13], [-8.6, 9, 16.8, 'climb'], [-8.6, 6.4, 19.6], [-14.6, 19.4, 17.2, 'climb'], [-19, 18, 17.3], 'th-4'],
  slip = [
    [27, 0, -4],
    [26.4, 0.35, 0.6],
    () => use(),
    () => until(() => own().split(',')[1] > 31.5, 20, 'the cage'),
    [-29.4, 32, 0.6],
    [-28.6, 32, -5.6],
    [-15.6, 30.8, -6.6, 'sprint'],
    [-7, 29.8, -6.6, 'sprint'],
    [-4, 29.5, -6.6, 'sprint'],
    [1, 29, -6.6, 'slide'],
    [9, 28.3, -6.6],
    [10, 28.3, 5],
    [8.6, 28.3, 6.6],
    [4.4, 28, 6.6, 'sprint'],
    [-2.2, 27.2, 6.6, 'sprint'],
    [-7, 26, 6.6, 'dash'],
    'th-5',
  ],
  toll = [[13.4, 0, -14.6], [12.6, 1.4, -13.2], [12, 2.7, -10.6], [10.6, 4.5, -7.4], [18, 4.5, -4], [25, 4.5, -4], [31, 7, -2], [37, 10, 0.3]],
  turnY = (a) => (a <= 400 ? ((a - 212) / 188) * 22 : a <= 531 ? 22 + ((a - 400) / 131) * 12 : 34 + ((a - 531) / 179) * 8),
  at = (a, y = Math.max(0, turnY(a))) => [Math.cos((a * Math.PI) / 180) * 18.8, y, -Math.sin((a * Math.PI) / 180) * 18.8],
  walk = [...[216, 236, 256, 270, 295, 320].map((a) => at(a)), at(329, 14.2), at(337, 15.3), ...[347, 370, 392].map((a) => at(a)), [20, 22, -19.7]],
  walk2 = [[20, 22, -19.7], ...[402, 425, 453].map((a) => at(a)), at(462, 27.9), ...[472, 500, 528].map((a) => at(a)), [-20.6, 34, -3.7]],
  walk3 = [[-20.6, 34, -3.7], ...[534, 580, 626, 642, 670, 705].map((a) => at(a)), [20.6, 42, 3.3]];

function cupAt(i) {
  const a = i * 0.92 + 0.5,
    q = 6.6 - (i % 2) * 0.8,
    wide = 4.2 - (i % 3) * 0.35;
  return [Math.sin(a) * q, 0.9 + i * 2.35 + wide * 0.6, Math.cos(a) * q];
}
const parts = {
  opening: async () => (await run('heap', [-4.5, 3.4, 2.4], heap)) && (await run('combings', 'th-1', comb)) && (await run('stair', 'th-2', stair)),
  heap: () => run('heap', [-4.5, 3.4, 2.4], heap),
  combings: () => run('combings', 'th-1', comb),
  stair: () => run('stair', 'th-2', stair),
  async knot() {
    g.done('#snarl');
    for (let i = 0; i < 60; i++) await frame();
    return run('knot', 'th-3', knot, 'running');
  },
  async slipway() {
    g.done('#snarl');
    for (let i = 0; i < 60; i++) await frame();
    return run('slipway', 'th-4', slip, 'running');
  },
  tollroad: () => run('tollroad', 'th-5', [...toll, 'th-gate'], 'running'),
  ropewalk: async () => (await run('ropewalk', 'th-8', walk)) && (await go(walk2)) && (await go(walk3)),
  weights: () => run('weights', 'th-8', [[5, 10, 0.5], [13, 10, 0.5], [13, 10, 8], [12.6, 10, 15.6], [-3, 0, 15.6], [-12, 0, 12], [4, 0, -2]]),
  warrens: () => run('warrens', 'th-6', [[-8, 0.6, 11], [-6, 1.4, 3], [-6, 0, -2], [2, 3.6, -4], [10, 8, -5], [15.6, 8, -0.7], 'th-12']),
  jawrun: () => run('jawrun', 'th-12', [[-4, 0, 11], [4, 0, 13], [8, 2.2, 16.6], [10, 4.4, 21], [4.4, 6.4, 24.6], [-1.4, 8.4, 24.8], [-6, 10.2, 21.4], [-9.7, 12, 25]]),
  async fringe() {
    return run('fringe', 'th-7', [[-15, 0.4, -0.9], [-4, 2.6, -3], [6, 5.4, -8.6], [15, 8.6, -7], [17.4, 11.2, 2], [12, 14, 11], [2, 16.6, 14.4], [-8, 19, 10], [-9, 20.8, 2], [-1, 22, -3.4], [9, 22.8, -3.4], [16.4, 23.8, 1], [17.6, 25.4, 12], [17.3, 26, 18]]);
  },
  fringe2: () => run('fringe', [18.3, 0.4, -19], [[17.8, 3.7, -15], [14.6, 7.8, -9.8], [14, 8.3, -7.2]]),
  garden: () => run('garden', 'th-14', [[2, 0, 6], [6, 0, -4], 'th-15']),
  westfray: () => run('westfray', 'th-9', [[4, 0, 1.6], [-2, 0, 3], [-1.7, 0, 16]]),
  gallery: () => run('gallery', 'th-10', [[-14, 0, 6], [-14, 2.2, 13, 'up'], [-7, 4.4, 13.4], [-0.4, 6.6, 13.4], [7, 8.8, 13.2]]),
  // With the ladder: the folds.
  up14: () => run('weights', 'th-8', [[13, 10, 0.5], [13, 10, -12], [8, 7.4, -15.6], [3, 7.4, -14.6], [-0.9, 7.4, -14.6], fold([-2.4, 0, -16.4], [0.6, 0, -16.4], 12.2, [-6, 12, -16]), [-5.9, 12, -16], 'th-14'], 'ladder'),
  up10: () => run('ropewalk', 'th-7', [[19, 42, -1.4], fold([21.8, 0, -3], [21.8, 0, 0.2], 74.3, [20, 74, -7]), [20.6, 74, -7.7], 'th-10'], 'ladder'),
  up11: () => run('ropewalk', 'th-8', [[-8, 0, 4], [8.3, 0, 12], fold([6.7, 0, 18.4], [9.9, 0, 18.4], 5.6, [8.3, 0, 20]), 'th-11'], 'ladder'),
  upcr: () => run('gallery', 'th-10', [[14, 0, -8], fold([21.4, 0, -9.6], [21.4, 0, -6.5], 18.4, [20, 18, -13]), [14.3, 18, -13], 'cr-thrums'], 'ladder'),
  updrop: () => run('longdrop', 'th-17', [[-9.6, 22, -13], fold([-11, 0, -16], [-8.2, 0, -16], 46.3, [-4, 46, -14]), [-2, 46, -14], 'th-11'], 'ladder'),
  // With the line: the rings.
  ring14: () => run('weights', 'th-8', [[2, 10, 0.5], lines([[-3.4, 17, -13.6]], [-5.9, 12, -16]), [-5.9, 12, -16], 'th-14'], 'catch'),
  ring10: () => run('ropewalk', 'th-7', [[17.6, 42, 1], lines([[14.6, 50.4, 4], [13.4, 58.8, -4], [14.6, 67, 3], [15.4, 76.8, -7]], [21, 74, -8]), [20.6, 74, -7.7], 'th-10'], 'catch'),
  ringbob: () => run('ropewalk', 'th-9', [[-16, 34, -3], lines([[-4.2, 31, 4.4]], [-2, 25.8, 4.6]), [0, 25.8, 5.6]], 'catch'),
  ring11: () => run('ropewalk', 'th-8', [[-8, 0, 4], [8.3, 0, 11], lines([[8.3, 7.4, 19.8]], [8.3, 0, 21.6]), 'th-11'], 'catch'),
  ringcr: () => run('gallery', 'th-10', [[-14, 0, 6], [-14, 2.2, 13, 'up'], [-7, 4.4, 13.4], [-0.4, 6.6, 13.4], [7, 8.8, 13.2], lines([[5, 17.8, 4], [12.6, 23, -7.4]], [15, 18, -13]), [14.3, 18, -13], 'cr-thrums'], 'catch'),
  ringdrop: () => run('longdrop', 'th-17', [[-4, 22, -13], lines([[2, 33, -4], [-4, 44, 3], [-1, 55, -6.6]], [-2, 46, -14]), [-2, 46, -14], 'th-11'], 'catch'),
  ring18: () => run('longdrop', [6, 0.4, 4], [[7, 0, 6.3], lines([[13.8, 7.6, 6.3]], [16, 0, 6.3]), 'th-18'], 'catch'),
  moth: () => run('westfray', 'th-9', [[4, 0, 1.6], [-2, 0, 2], [-8, 0, -1.2], [-11.8, 0.1, -2.1], [-15.8, 0.1, -4.4], [-20, 0, -5.7], 'mo-road']),
  async hole() {
    if (!(await start('weights', [-3, 0, 2]))) return;
    await to(-6, 0, -2);
    for (let i = 0; i < 90 && w.here.id === 'thrums.weights'; i++) {
      if (p.grounded && i % 30 < 2) hold('jump');
      if (i % 30 === 14) g.input.press('jump', false);
      await frame();
    }
    await until(() => w.here.id !== 'thrums.weights', 6, 'the boards to give');
  },
  cups: () => run('garden', 'th-14', [[2, 0, 13], lines([[cupAt(0)[0], 7.4, cupAt(0)[2]]], cupAt(0)), ...Array.from({ length: 11 }, (_, i) => cupAt(i))], 'catch'),
  pocket: () => run('warrens', 'th-6', [[-8, 0.6, 11], [-6, 1.4, 3], [-6, null, -8], [-5.6, null, -15.8], [2, null, -15.6], [6.4, null, -14, 'slide'], [13.6, 0.4, -14, 'slide']], 'running'),
  bellpull: () => run('bellpull', 'th-19', [[0, 0, -2], [4, 0, 2], [0, 0, 7.4], [0.3, 0, -3], [0.3, 2, -8]]),
  pipe: () => run('pipe', 'th-18', [[-16, 0, 0], [0, 0, 0], [20, 0, 0]]),
  longdrop: () => run('longdrop', 'th-11', [[-1.7, 46, -13], [2, 0, 2, 'drop'], [7, 0, -6], [15.6, 2.2, -6, 'up'], [15.6, 4.4, -13], [9, 6.6, -15.4], [3.2, 8.8, -15.6], [-2.6, 11, -15.6], [-8.6, 13.2, -15.4], [-15.6, 15.4, -13.2], [-15.6, 17.6, -6.6], [-15.4, 19.8, -13.6], [-10.6, 22, -12.8], [-5.4, 22, -12.8], 'th-17']),
  landing: () => run('landing', 'th-17', [[14, 12, 11], [17, 14, 4.6], [17, 16, -2.4], [17, 18, -9.6], [11, 20, -13], [4.4, 22, -13], [-2.4, 24, -13], [-10.6, 25.4, -13], [-13, 25.4, -12.4], [-17, 26, -10.6], [-17, 26, -5], [-17, 26, 0.3], 'th-20']),
};
const part = q.get('part') ?? 'opening';
const t0 = performance.now();
for (const name of part.split(',')) {
  const n = failed.length;
  await parts[name]();
  log.push(`${name}: ${failed.length > n ? 'NO' : 'ok'}`);
  if (performance.now() - t0 > 80000) break;
}
return JSON.stringify({ part, seconds: Math.round(time), real: Math.round((performance.now() - t0) / 1000), here: w.here?.id, failed: failed.length ? failed : 'nothing', log }, null, 1);
