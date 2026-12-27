/**
 * The real hero, with real input, through Mothwood with nothing but the dash, then with what the wood gives. Same driver as thrums.js.
 *
 *   node tools/underloom/shot.mjs --room moth.hem --script tools/underloom/checks/mothwood.js --query part=first
 *
 * Parts are listed at the bottom. `failed` should say 'nothing'. A route is a list of points in the room's own space; the hero steers for each in
 * turn and jumps when something stands in the way or the ground stops, as somebody would who had never been here. Extra words: 'sprint', 'climb' (up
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
// Farthing goes shopping once the hero has seen the Drifts; rooms are made before anybody is in them.
g.save.seen['drifts.mill'] ??= 1;
const pause = (ms = 0) => new Promise((r) => setTimeout(r, ms));
let frames = 0,
  time = 0;
async function frame(dt = 1 / 30) {
  // Somebody is talking: hear them out, a line at a time.
  if (g.ui.talking && frames % 10 === 0) (document.querySelector('.ul-talk-choices:not([hidden]) .ul-answer') ?? document.querySelector('.ul-talk-label'))?.click();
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
  let held = -1,
    stuck = 0,
    slid = 0;
  const trail = [];
  const was = p.pos.clone();
  const climb = how.includes('climb');
  while (time - t0 < most) {
    dir.set(at.x - p.pos.x, 0, at.z - p.pos.z);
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
/** Up between two faces, from its foot: to the point `top`, by the wall that lies toward `yaw` and the one opposite. */
const up = (foot, yaw, top) => async () => {
  if (!(await to(...foot))) return;
  const goal = w.here.p(...top),
    t0 = time;
  let side = 1,
    tap = 0;
  const trail = [];
  while (time - t0 < 30 && !(p.grounded && p.pos.y > goal.y - 0.4)) {
    if (!(frames % 6)) trail.push(own() + p.move[0]);
    const near = p.pos.y > goal.y - 1.4;
    g.rigging.yaw = near ? Math.atan2(goal.x - p.pos.x, goal.z - p.pos.z) : yaw + (side > 0 ? 0 : Math.PI);
    g.input.virtual.y = 1;
    if (p.move === 'cling' || (p.grounded && tap < -0.2 && p.pos.y < goal.y - 0.4)) {
      if (p.move === 'cling') side = -side;
      g.rigging.yaw = near ? g.rigging.yaw : yaw + (side > 0 ? 0 : Math.PI);
      hold('jump');
      tap = 0.2;
    }
    if ((tap -= 1 / 30) < 0) g.input.press('jump', false);
    await frame();
  }
  g.input.press('jump', false);
  g.input.virtual.y = 0;
  if (time - t0 > 29) log.push(trail.slice(0, 24).join(' ') + ' ... ' + trail.slice(-10).join(' '));
  if (p.pos.y < goal.y - 0.4) failed.push(`${w.here.id}: could not climb to ${top}, is at ${own()} (${p.move})`);
  else log.push(`climbed ${(goal.y - w.here.p(...foot).y).toFixed(0)} m in ${(time - t0).toFixed(1)} s`);
};
/** Through a door of the room we are in. */
async function door(id) {
  const from = w.here,
    d = from.doors[id],
    way = w.doors.get(id);
  const s = Math.sin(d.yaw),
    c = Math.cos(d.yaw);
  await to(d.at[0] + s * 1.6, d.at[1], d.at[2] + c * 1.6);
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
  const id = 'moth.' + room,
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
const run = async (room, from, points, knows = '') => (await start(room, from, knows)) && (await go(points));

// The first visit: in by the hem, to the bed under the bell, the beds, the market and the case-makers, and Farthing out of the cup.
const hem = [[9.5, 13.9, -1], [4, 12.4, -7.6], [-3.6, 9.8, -8.8], [-7.6, 7.4, -3.6], [-3.4, 5, 0.6], [3.6, 2.8, 4], [2.6, 1.2, 9.6], [-6, 0.1, 10.6], 'mo-1'],
  high = [[27, 26, -12.4], [24, 26, -15.4], [13.6, 24.6, -15.4], [4, 23.4, -15.4], [-1, 22.8, -15.5], [-10, 21.6, -15.4], [-14.6, 21, -15.5], [-25, 20, -15.4], [-31, 20, -15.4], 'mo-2'],
  valley = [[27, 26, -12.4], [20.5, 24.4, -5], [24, 21.6, 5], [15, 18.4, 11.4], [4.4, 15, 8.6], [5, 12.2, -0.6], [-5, 9, -1.4], [-9, 6, 8.6], [-18, 3, 10], [-24.5, 1.3, 4.6]],
  beds = [[19, 7.7, 3.3], [14.6, 6.3, 5.4], [10, 5, 9.8], [3, 3.2, 13], [-6, 1, 11], [-8.4, 0.1, 4], [-3.7, 0, -2]],
  cases = [[15.6, 23.6, 9.7], [11, 22.2, 12], [4, 20, 12.8], [-5, 17.6, 11.8], [-11.6, 15, 6.4], [-9, 12.6, 0], [-3, 12, 0.6], [-1.4, 12, -5.2]];
const scales = async (knows) => {
  for (const [room, foot, yaw, most] of [
    ['firstfold', [9, 20, 13.4], 0, 25],
    ['firstfold', [2, 11, -12], Math.PI, 20],
    ['garden', [-10.6, 0, 13], 0, 11],
    ['garden', [16, 1, -17], Math.PI, 14],
    ['hall', [-15, 0, -4], -Math.PI / 2, 13],
    ['hall', [-15.4, 14.6, 10], -Math.PI / 2, 21],
    ['hall', [-9, 0, -25.6], Math.PI, 21],
    ['hall', [-15.4, 14.6, -14], -Math.PI / 2, 21],
    ['moonroom', [-6, 1, -15], Math.PI, 12],
  ]) {
    if (!(await start(room, foot))) continue;
    if (knows) for (const s of knows.split('+')) p.stitches.add(s);
    const from = p.pos.y,
      floor = w.here.p(0, 0, 0).y;
    let top = from,
      tap = 0,
      turn = 1,
      last = '';
    for (let t = 0; t < 22 && w.here.id === 'moth.' + room; t += 1 / 30) {
      g.rigging.yaw = yaw + (knows && p.move === 'cling' ? 0.5 * turn : 0);
      g.input.virtual.y = 1;
      if ((p.grounded || p.move === 'cling' || p.move === 'hang') && tap < -0.15) {
        hold('jump');
        tap = 0.4;
        turn = -turn;
      }
      if ((tap -= 1 / 30) < 0) g.input.press('jump', false);
      await frame();
      if (p.pos.y > top && p.grounded) (top = p.pos.y), (last = own());
    }
    g.input.press('jump', false);
    g.input.virtual.y = 0;
    log.push(`${room} ${foot}: from ${(from - floor).toFixed(1)} to ${(top - floor).toFixed(1)} at ${last}`);
    if (top - floor > most) failed.push(`${room}: up the side to ${(top - floor).toFixed(1)} at ${last}`);
  }
};
const parts = {
  hem: () => run('hem', 'mo-road', hem),
  lantern: async () => (await run('firstfold', 'mo-1', high)) && (await go([[5, 0, 4], [2.4, 0.1, 1.4], [1.2, 0.1, -1]])),
  valley: () => run('firstfold', 'mo-1', [...valley, 'mo-3']),
  back: () => run('firstfold', 'mo-3', [...[...valley].reverse(), 'mo-1']),
  gullyway: () => run('firstfold', 'mo-3', [[-24, 1.2, 3], [-17, 1, -5], [-9, 0.3, -11.6], 'mo-10']),
  thread: () => run('firstfold', [-26, 3, -8], [[-27.4, 20.4, -12.9, 'climb'], [-27.4, 20, -15.6]]),
  market: async () => (await run('garden', 'mo-3', [...beds, [-3.7, 0, -11], 'mo-4'])) && (await go([[0.2, 8, 11.6], [-6.4, 6.2, 9.4], [-11.2, 4, 7], [-10.8, 2.2, 3.4], [-6.6, 0.4, 0.4], [-2.6, 0, -2.6], [2, 0, -2]])),
  cases: async () => (await run('garden', 'mo-3', [...beds, [-3.7, 0, -11], [-12, 0, -12.6], 'mo-5'])) && (await go(cases)),
  casesback: () => run('casemakers', [0, 12, 0], [...[...cases].reverse(), 'mo-5']),
  gully: () => run('gully', 'mo-10', [[0.3, 20, 26.6], [6.6, 18, 19], [2.4, 16, 10], [-4.6, 14.4, 2], [-3.5, 14.1, -1.6], [-2.9, 14, -5], [-2.9, 14, -8.8], [-4.8, 14, -11.8], [-8.8, 14, -12.2], [-12, 14, -9.6], 'mo-11']),
  // After the light, under the lip as far as the bones, and up again.
  groove: () => run('gully', [-4.6, 14.4, 2], [[-5.5, 13.5, 0.2], [-7, 11.2, -5.4], [-7.6, 8.2, -11.6], [-8.8, 4.6, -17], [-9.6, 2, -20.6], [-8.8, 4.6, -17], [-7.6, 8.2, -11.6], [-7, 11.2, -5.4], [-5.5, 13.5, 0.2], [-4.6, 14.4, 2]]),
  bottom: () => run('gully', 'mo-10', [[0.3, 20, 26.6], [6.6, 18, 19], [2.4, 16, 10], [-4.6, 14.4, 2], [2.6, 11.4, -5], [8.6, 8, -11.4], [1, 4.6, -16.4], [-7.6, 1.8, -20.4], [-7, 0.2, -26.4]]),
  async cup() {
    // Farthing only goes shopping once somebody has come into the town.
    g.done('#arrived');
    if (!(await start('farthing', 'mo-11'))) return;
    if (!(await go([[6, 0, 2], [0.4, 0, 1.6]]))) return;
    for (let i = 0; i < 12 && !p.has('#farthing'); i++) {
      const e = g.things.all.find((o) => o.kind === 'cup');
      e?.interact?.use(g);
      for (let k = 0; k < 24; k++) await frame();
    }
    await until(() => p.has('#farthing'), 30, 'Farthing out of the cup');
  },
  // A mushroom, a jar, a bulb, a pin: three swaps along the row, everything handed over by hand.
  async trade() {
    if (!(await start('market', [0, 0, -2]))) return;
    const pins = p.pinsMax,
      behind = ['Thumb', 'Selvedge Jack', 'The Weigher'],
      wants = ['mushroom', 'oil', 'spark'];
    const all = [];
    await until(() => (all.push(...g.things.all.filter((e) => behind.includes(e.name) && !all.includes(e))), all.length > 2), 20, 'three traders');
    for (let t = 0; t < 90; t++) await frame();
    for (const e of all) log.push(`${e.name} at ${own(e.pos)} ${e.gone ? 'gone' : ''} ${e.dead ? 'dead' : ''} ${e.health ?? ''} ${e.doing ?? ''}`);
    log.push(g.things.all.filter((e) => e.kind === 'tatter' && !e.gone).map((e) => `${e.name} ${own(e.pos)}`).join('; '));
    for (const [i, name] of behind.entries()) {
      const who = g.things.all.find((e) => e.name === name);
      if (!who) return void failed.push(`${name} isn't there`);
      const thing = g.things.all.filter((e) => e.kind === wants[i] && !e.gone && (!e.carriedBy || e.carriedBy === p)).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos))[0];
      if (!thing) return void failed.push(`no ${wants[i]} to give`);
      p.place(who.pos.clone().add(v.set(Math.sin(who.yaw), 0.1, Math.cos(who.yaw)).multiplyScalar(1.9)));
      if (!thing.carriedBy) thing.pos.copy(p.pos).y += 0.3;
      await until(() => who.interact.ready() && who.interact.label.startsWith('Swap'), 14, `${name} to offer: ${who.interact.label}`);
      who.interact.use(g);
      for (let t = 0; t < 70; t++) await frame();
      log.push(`${name}: ${who.doing ?? ''} at ${own(who.pos)}`);
    }
    const pin = g.things.all.find((e) => e.planned === 'mo-pin-market' && !e.gone);
    if (!pin && !g.save.taken['mo-pin-market']) failed.push('no pin came of it');
    log.push(`pins ${pins} -> ${p.pinsMax}`);
  },
  // Where nobody should get up: straight at the side of a room, jumping at whatever offers itself.
  scale: () => scales(''),
  scaleup: () => scales('ladder'),
  // To the Larder: up between the two sheets, off the top, down past the gallery and up through the hole in its floor.
  async larder() {
    if (!(await run('hall', [-15.2, 14.2, -14], [up([-13.7, 14.2, -19], Math.PI / 2, [-11.8, 28.4, -19])], 'ladder+bias'))) return;
    const hole = w.here.p(-11.9, 22, -24.5);
    let thrown = false;
    for (let t = 0; t < 9 && !(thrown && p.grounded); t += 1 / 30) {
      g.rigging.yaw = Math.atan2(hole.x - p.pos.x, hole.z - p.pos.z);
      const far = Math.hypot(hole.x - p.pos.x, hole.z - p.pos.z);
      g.input.virtual.y = !thrown ? Math.min(1, far) : p.pos.y > hole.y + 0.3 ? 1 : 0;
      if (thrown && p.pos.y > hole.y + 0.3) g.rigging.yaw = Math.PI / 2;
      if (!thrown && p.pos.y < hole.y - 5 && !p.grounded) {
        g.input.virtual.y = 0;
        await frame();
        hold('jump');
        thrown = true;
        log.push(`turned at ${own()}`);
        await frame();
        await frame();
        g.input.press('jump', false);
      }
      await frame();
    }
    g.input.virtual.y = 0;
    if (p.pos.y < hole.y - 0.3) return void failed.push(`hall: not up through the floor of the gallery, is at ${own()} (${p.move})`);
    await go([[-9.7, 22, -25.6], 'mo-14']);
  },
  // With the ladder.
  climb: () => run('casemakers', [-5.4, 12, -4], [up([-5.4, 12, -6.3], Math.PI / 2, [-5.4, 18.2, -8.2]), [-5.4, 18.2, -8.2], [-5.7, 13.7, -13, 'drop'], [0.1, 10.3, -13, 'drop'], [5.9, 6.9, -13, 'drop'], [11.7, 3.4, -11.4, 'drop'], [8, 0, -15, 'drop'], 'mo-6'], 'ladder'),
  shaft: () =>
    run('silkshaft', 'mo-6', [
      [6, 16, 9.8],
      [9.9, 16, 9.4],
      up([9.9, 16, 5.8], Math.PI / 2, [6.2, 28, 5.8]),
      [6.2, 28, 5.4],
      [9.9, 28, 1.4],
      [9.9, 28, -9.9],
      up([5.8, 28, -9.9], Math.PI, [5.8, 44, -6.2]),
      [5.4, 44, -6.2],
      [1.4, 44, -9.9],
      [-9.9, 44, -9.9],
      up([-9.9, 44, -5.8], -Math.PI / 2, [-6.2, 62, -5.8]),
      [-6.2, 62, -5.4],
      [-9.9, 62, -1.4],
      [-9.9, 62, 9.9],
      up([-5.8, 62, 9.9], 0, [-5.8, 78, 6.2]),
      [-5.4, 78, 6.2],
      [-1.4, 78, 9.6],
      [9.9, 78, 9.6],
      'mo-7',
    ], 'ladder'),
  backdoor: () => run('silkshaft', 'mo-7', [[9.9, 78, 9.6], [-2, 78, 9.6], [-6.6, 78, 5], [-4.6, 79.8, 6.6], [-4.6, 82, 9.8], [-1.7, 82, 10]]),
  eye: () => run('moonroom', [7.1, 0, -10], [up([7.1, 0, -13.6], Math.PI / 2, [9.4, 9.6, -13.6])], 'ladder'),
  root: () => run('gully', [0.6, 0, -25], [up([3.9, 0, -29.4], Math.PI / 2, [5.4, 9.4, -29.4]), [7.2, 0, -27, 'drop'], 'mo-16'], 'ladder'),
  rootback: () => run('gully', 'mo-16', [[12, 0, -25], up([7.2, 0, -29.4], -Math.PI / 2, [5.4, 9.4, -29.4]), [1, 0, -26, 'drop']], 'ladder'),
  breath: () => run('gully', 'mo-16', [[12, 0, -25], [8, 0, -24]], ''),
  flue: () => run('casemakers', 'mo-6', [[8, 0, -13], [14.6, 1.7, -13.2], [11.7, 3.4, -11.3], [8.8, 5.1, -11], [5.9, 6.9, -13], [3, 8.6, -11], [0.1, 10.3, -13], [-2.8, 12, -11], [-5.7, 13.7, -13], [-8.6, 15.5, -11], [-8.6, 17.4, -8.2], [-6, 12, -4, 'drop']]),
  hall: () => run('hall', 'mo-8', [[8.3, 0, -20], [2, 0, -8], [1, 0, 10], [8, 0, 12.3], 'mo-9']),
  tinea: () => run('tinea', 'mo-9', [[-18.6, 17.8, -9.4], [-15, 15, -17], [-4, 11, -20], [-0.4, 9.5, -14.4], [7, 7, -19.6], [16.6, 3, -16], [17, 0.6, -8.4], [12, 0, -3]]),
  tineaback: () => run('tinea', [12, 0, -3], [[17, 0.6, -8.4], [16.6, 3, -16], [7, 7, -19.6], [-0.4, 9.5, -14.4], [-4, 11, -20], [-15, 15, -17], [-18.6, 17.8, -9.4], 'mo-9']),
  hole: async () => (await run('hole', 'mo-15', [[-9, 13.8, -5.2], [-9.4, 11.4, 3], [-3, 8.4, 7.6], [4.4, 5.4, 6.4], [6, 3, 0.4], [3.6, 0.6, -5.4], [2.3, 0, -10], 'mo-17'])),
  moon: async () => (await run('moonroom', 'mo-7', [[-9, 0, -5], [0, 0, 1], [9, 0, 9], [16, 0, 11.3], 'mo-13'])) && (await go([[-7.6, 10, -4], [-5.2, 0.2, -2.7, 'drop'], [0, 0, 4]])),
  async sit() {
    if (!(await start('tinea', [6.4, 0, 6.4]))) return;
    for (const e of g.things.all.filter((o) => o.kind === 'snuffer')) e.interact.use(g);
    await until(() => p.has('#tinea'), 40, 'Tinea to wake');
  },
};
const part = q.get('part') ?? 'first';
const t0 = performance.now();
for (const name of part.split(',')) {
  const n = failed.length;
  await parts[name]();
  log.push(`${name}: ${failed.length > n ? 'NO' : 'ok'}`);
  if (performance.now() - t0 > 80000) break;
}
return JSON.stringify({ part, seconds: Math.round(time), real: Math.round((performance.now() - t0) / 1000), here: w.here?.id, failed: failed.length ? failed : 'nothing', log }, null, 1);
