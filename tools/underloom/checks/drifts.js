/**
 * The real hero, with real input, through the Drifts.
 *
 *   node tools/underloom/shot.mjs --room drifts.lintgate --script tools/underloom/checks/drifts.js --query part=road
 *
 * Parts are at the bottom; `failed` should say 'nothing'. Where walking and jumping will do, the way from door to door is looked up on the
 * animals' own map of the room and then walked with the stick, as somebody would. Where a stitch is asked for, the moves are written out.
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
  let held = -1,
    stuck = 0,
    slid = 0;
  let crept = 0;
  const trail = [],
    edge = new T.Vector3(at.x - p.pos.x, 0, at.z - p.pos.z).normalize();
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
    // Over the edge first, and then down to it.
    if (how.includes('drop') && p.grounded && p.pos.y > at.y + 1.2) dir.copy(edge);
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
      // Too low to stand under, not too low to creep under.
      const head = g.solids.ray(v.copy(p.pos).addScaledVector(UP, 1.25), dir, 1.1);
      crept = head && !g.solids.ray(v.copy(p.pos).addScaledVector(UP, 0.6), dir, 1.1) ? 0.5 : crept - 1 / 30;
      if (crept > 0) jump = false;
    }
    if (jump && held < -0.1) hold('jump', (held = 0.45));
    held -= 1 / 30;
    if (held <= 0) g.input.press('jump', false);
    g.input.press('dash', how.includes('sprint') || (how.includes('dash') && far < 3 && far > 1));
    g.input.press('crouch', how.includes('creep') || crept > 0 || !g.solids.fits(p.pos, p.radius, 1.35) || (how.includes('slide') && (speed > 5.2 || p.crouch)));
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
  if (!ok) log.push(trail.slice(-14).join(' '));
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
let ups = 0;
g.bus.on('area', () => void ups++);
const start = async (room, at, knows = '') => {
  p.stitches = new Set(knows.split('+').filter(Boolean));
  const id = 'drifts.' + room,
    t0 = performance.now(),
    was = ups;
  if (w.here?.id !== id || typeof at === 'string') void g.go('world', typeof at === 'string' ? `${id}:${at}` : id);
  await pause(20);
  while ((w.here?.id !== id || (typeof at === 'string' && ups === was)) && performance.now() - t0 < 25000) await frame();
  if (w.here?.id !== id) return failed.push(`never got to ${id}`), false;
  if (at && typeof at !== 'string') p.place(w.here.p(...at));
  for (let i = 0; i < 20; i++) await frame();
  return true;
};

/** Pull the handle in reach. */
const use = async (kind) => {
  const e = g.things.all.filter((o) => o.interact && (!kind || o.kind === kind) && o.interact.ready?.() !== false && o.pos.distanceTo(p.pos) < 3.4).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos))[0];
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

const { Nav } = await import('/src/prototypes/underloom/fauna/nav.ts');
const { Solids } = await import('/src/prototypes/underloom/game/solids.ts');
const maps = new Map();
/** From where the hero stands to a point of the room, by walking and jumping. */
async function way(goal, all = false) {
  const site = w.here,
    dest = site.p(...goal);
  let nav = maps.get(site);
  if (!nav) {
    const own = new Solids();
    own.addChunk(site.chunk);
    nav = new Nav(own, site.box.clone(), site.chunk);
    nav.most = 1e6;
    maps.set(site, nav);
  }
  const path = nav.find(p.pos.clone(), dest, { radius: 0.36, height: 1.5, step: 0.45, up: 2.2, across: 4.5, drop: 14, climb: false, wade: 99 });
  for (let i = 0; i < 60000 && path.state === 'waiting'; i++) {
    nav.tick();
    if (!(i % 400)) await pause();
  }
  const o = site.p(0, 0, 0),
    pts = path.points.map((q) => [q.at.x - o.x, q.at.y - o.y, q.at.z - o.z, '']);
  if (!path.whole) failed.push(`${site.id}: no way from ${own()} to ${goal.map((n) => n.toFixed(1))}, only to ${pts.at(-1)?.slice(0, 3).map((n) => n.toFixed(1))}`);
  // Every third point of the map, every corner and every hop.
  const head = (i, j) => Math.atan2(pts[j][0] - pts[i][0], pts[j][2] - pts[i][2]),
    bent = (i) => i > 0 && i < pts.length - 1 && Math.cos(head(i - 1, i) - head(i, i + 1)) < 0.85;
  const deep = (i) => path.points[i]?.kind === 'hop' && pts[i][1] < pts[i - 1]?.[1] - 1.5;
  for (let i = 1; i < pts.length; i++) if (deep(i)) pts[i][3] = 'drop';
  return pts.filter((q, i) => all || i === pts.length - 1 || (((i % 3 === 0 || bent(i) || path.points[i].kind === 'hop' || path.points[i + 1]?.kind === 'hop'))));
}
/** To a door of this room and out of it. */
async function out(id) {
  const d = w.here.doors[id],
    at = [d.at[0] + Math.sin(d.yaw) * 1.6, d.at[1], d.at[2] + Math.cos(d.yaw) * 1.6];
  if (!(await travel(at))) return false;
  if (d.plan.kind === 'latch' && !g.save.doors[id] && w.here.id.endsWith(d.plan.from)) for (let i = 0; i < 60; i++) await frame();
  return door(id);
}
/** There, on foot. Pushed off the path, one looks again and walks on. */
async function travel(goal) {
  const n = failed.length,
    lines = log.length;
  for (let i = 0; i < 6; i++) {
    if (i > 1) {
      // Stuck under or beside something: a few steps anywhere else first.
      g.rigging.yaw = i * 2.4;
      g.input.virtual.y = 1;
      for (let k = 0; k < 25; k++) await frame();
      g.input.virtual.y = 0;
    }
    const pts = await way(goal, i % 2 === 1);
    if (failed.length > n) return false;
    if (await go(pts)) return true;
    if (i < 5) (failed.length = n), (log.length = lines);
  }
  return false;
}
/** In by one door, on foot to the next and through it. */
const cross = async (room, from, id, knows = 'running') => (await start(room, from, knows)) && (await out(id));
const flag = (f, on = true) => {
  if (on) g.save.events[f] = 1;
  else delete g.save.events[f];
};
const cease = async () => {
  // As if it had stopped long ago: the rooms are made again.
  flag('#carder');
  g.save.flags['wray.down'] = 1;
};

const parts = {
  /** The lit road in, to Wray, and out again. */
  road: async () => (await cross('lintgate', 'dr-road', 'dr-1')) && (await out('dr-2')) && (await out('dr-2')) && (await out('dr-1')) && out('dr-road'),
  thicket: async () => (await cross('field', 'dr-1', 'dr-3')) && (await out('dr-15')) && (await out('dr-15')) && out('dr-3'),
  field: async () => (await cross('field', 'dr-3', 'dr-4')) && (await cross('field', 'dr-4', 'dr-1')),
  /** While it blows: round by the lane, as the way between the engines is stopped up (the map thinks one can hop through the slit). */
  walkback: async () => (await start('walk', 'dr-6', 'running')) && (await travel([3.4, 3.2, 29])) && (await go([[-7, 3.6, 32.4], [-12.4, 4, 28], [-12.6, 4.6, 14], [-12.5, 5.9, -1.4], [-12.5, 6.9, -12], [-15.9, 8.1, -23.6]].map((q) => [...q, '']))) && door('dr-4'),
  /** Once it has settled: up the stair. */
  stair: async () => (await cease(), await cross('walk', 'dr-6', 'dr-4')) && true,
  den: async () => (await cross('walk', 'dr-6', 'dr-5')) && (await out('dr-16')) && (await out('dr-16')) && out('dr-5'),
  mill: async () => (await cross('mill', 'dr-6', 'dr-14')) && (await out('dr-14')) && out('dr-6'),
  drumsback: async () => (await cross('drums', 'dr-8', 'dr-7', '')) && true,
  warm: async () => (await cross('drums', 'dr-warm', 'dr-7', '')) && (await cross('drums', 'dr-7', 'dr-warm', '')),
  blow: async () => (await cross('blowroom', 'dr-10', 'dr-11')) && true,
  belt: async () => (await cross('belt', 'dr-12', 'dr-11')) && (await out('dr-10')),
  /** Straight up the lane against it: nobody should. */
  async gale() {
    await start('walk', [-11, 7, -16], 'running');
    for (const [how, keys] of [['walking', []], ['sprinting', ['dash']]]) {
      p.place(w.here.p(-9.5, 7.4, -12));
      for (let i = 0; i < 10; i++) await frame();
      const z = p.pos.z;
      g.rigging.yaw = 0;
      g.input.virtual.y = 1;
      for (let i = 0; i < 150; i++) {
        for (const k of keys) g.input.press(k, true);
        await frame();
      }
      for (const k of keys) g.input.press(k, false);
      g.input.virtual.y = 0;
      log.push(`${how} into it for 5 s: ${(p.pos.z - z).toFixed(1)} m, ${own()} wind ${p.wind ? Math.hypot(p.wind.x, p.wind.z).toFixed(1) : 0} lee ${p.lee}`);
    }
  },
  /** At a run, from one thing to stand behind to the next. */
  async wind() {
    if (!(await start('walk', 'dr-4', 'running'))) return;
    for (let i = 0; i < 9; i++) {
      const z = -16.6 + i * 5;
      // Up to the lee of one, round its edge at a run.
      const top = (x, z) => 14 - g.solids.ray(w.here.p(x, 14, z), DOWN, 20).distance;
      if (!(await go([[-14.4, top(-14.4, z - 2.2), z - 2.2, 'sprint'], [-12.8, top(-12.8, z - 0.6), z - 0.6, 'sprint'], [-12.6, top(-12.6, z + 1.6), z + 1.6, 'sprint']]))) return;
    }
    await go([[-12.5, 4, 30, 'sprint'], [-8, 3.6, 33, 'sprint']]);
    await out('dr-6');
  },
  /** Behind one of the herd, at its own pace, with nothing learnt. */
  async herd() {
    if (!(await start('walk', 'dr-4', ''))) return;
    for (let i = 0; i < 120; i++) await frame();
    const flock = g.things.all.filter((e) => e.species === 'fleece' && !e.sixth && w.here.box.containsPoint(e.pos));
    // Behind the first of them, once it has set off.
    let lead = flock.sort((a, b) => a.pos.distanceTo(w.here.p(-9, 7.5, -18)) - b.pos.distanceTo(w.here.p(-9, 7.5, -18)))[0];
    log.push(`${flock.length} Fleeces, nearest ${lead?.pos.distanceTo(p.pos).toFixed(0)} m, ${lead?.doing}`);
    if (!lead) return void failed.push('no herd');
    const o = w.here.p(0, 0, 0);
    let far = -99;
    for (let t = 0; t < 80 && far < 26; t += 1 / 30) {
      if (!(Math.round(t * 30) % 30) && t < 12) lead = flock.filter((e) => !e.gone).sort((a, b) => b.pos.z - a.pos.z)[0];
      const to = lead.pos.clone().sub(p.pos);
      to.z -= lead.radius + 0.9;
      // Round whoever else stands about.
      for (const e of flock) if (e !== lead && e.pos.distanceTo(p.pos) < e.radius + 1.1) to.x += (p.pos.x > e.pos.x ? 1 : -1) * 3;
      g.rigging.yaw = Math.atan2(to.x, to.z);
      g.input.virtual.y = Math.min(1, Math.hypot(to.x, to.z) * 1.5);
      if (!(Math.round(t * 30) % 150)) log.push(`${t.toFixed(0)} s: it ${(lead.pos.x - o.x).toFixed(1)},${(lead.pos.z - o.z).toFixed(1)} ${lead.doing}; me ${own()} afraid of ${lead.known?.filter((k) => k.bond === 'fears').map((k) => k.who.species ?? k.who.kind)}/${lead.fright?.who?.kind ?? ''}/${lead.society?.fire(lead.pos, 8) ? 'fire' : ''}`);
      far = Math.max(far, p.pos.z - o.z);
      await frame();
    }
    g.input.virtual.y = 0;
    if (far < 26) failed.push(`behind the herd only to ${far.toFixed(1)}`);
  },
  /** What the animals here are about, for looking into it. */
  async who() {
    await start(q.get('in') ?? 'walk', q.get('at') ? JSON.parse(q.get('at')) : 'dr-4', '');
    for (let n = 0; n < 5; n++) {
      const o = w.here.p(0, 0, 0);
      for (const e of g.things.all)
        if (e.species && e.pos.distanceTo(p.pos) < 60) {
          const s = e.pos.clone().sub(o),
            fire = e.society?.fire(e.pos, 8);
          log.push(`${n * 4}s ${e.species} ${s.toArray().map((n) => n.toFixed(1))} r${e.radius.toFixed(1)} ${e.mode} ${e.doing} | path ${e.path?.state} ${e.path?.whole} to ${e.path?.goal && e.path.goal.clone().sub(o).toArray().map((n) => n.toFixed(1))} ${e.leg}/${e.path?.points.length} ${JSON.stringify(e.body)} stuck ${e.stuck?.toFixed(1)} v ${e.vel.length().toFixed(1)} ${fire ? 'fire ' + fire.kind + fire.pos.clone().sub(o).toArray().map((n) => n.toFixed(1)) : ''} knows ${e.known.map((k) => `${k.who.species ?? k.who.kind} ${k.bond} ${k.force.toFixed(1)} at ${k.d.toFixed(0)}`)}${e.fright ? ' fright ' + (e.fright.until - g.time).toFixed(0) : ''} fear ${e.needs.fear.toFixed(1)}`);
        }
      for (let i = 0; i < 180; i++) await frame();
    }
  },
  /** The loan is one pin. From the loft to the tally over Wray's bench, then up off the pin. */
  async count() {
    const d = await drive({ stitches: 'tacking', afterFrame: () => { time += 1 / 30; } });
    if (!(await d.start('drifts.fold', 'dr-2'))) return failed.push(...d.failed);
    const { default: ways } = await import('/tools/underloom/ways/drifts.js');
    const at = w.here.p(1.83, 1.67, -9.57);
    if (!(await d.go(ways['drifts.fold']['>wray'])) || !(await d.to(1.55, 0, -6.85))) return failed.push(...d.failed);
    p.pins = p.pinsMax = 1;
    d.tilt = -1;
    d.press('aim');
    for (let i = 0; i < 30; i++) d.aim(at), await d.frame();
    d.press('aim', false);
    await d.wait(0.5);
    const b = g.things.all.find((e) => !e.gone && e.tags.has('pin') && e.bar && e.bar.a.distanceTo(at) < 0.5)?.bar;
    if (!b) return failed.push('The pin missed the felt');
    const foot = b.a.clone().lerp(b.b, 0.55);
    d.press('jump');
    const on = await d.until(() => {
      d.lean(foot, Math.min(1, Math.hypot(foot.x - p.pos.x, foot.z - p.pos.z) * 2), false);
      return p.move === 'pole';
    }, 1.5);
    d.still();
    if (!on) return failed.push('Missed the pin above the bench');
    await d.wait(0.3);
    await d.tap('jump', 0.35);
    if (!(await d.until(() => g.save.taken['dr-page-wray'], 1))) failed.push('Missed the page off the pin');
  },
  /** Everything that lies about, from a door, with what the plan says it needs. */
  async items() {
    await parts.count();
    const what = [
      ['field', 'dr-4', 'dr-lint-1', ''],
      ['ermineden', 'dr-5', 'dr-notion-bodkin', ''],
      ['mill', 'dr-6', 'dr-page-mill', 'unpick', [12.34, 9, -6.05]],
      ['needleroom', 'dr-8', 'dr-pin-coat', 'unpick', [-8.76, 0, 2.1]],
      ['sortingloft', 'dr-13', 'dr-page-loft', ''],
      ['sortingloft', 'dr-13', 'head-teasel', 'tacking'],
    ];
    for (const [room, door_, mark, knows, seam] of what) {
      if (!(await start(room, door_, knows))) continue;
      if (seam) {
        if (!(await travel(seam))) continue;
        const at = w.here.p(...seam);
        for (let i = 0; i < 18 && Math.hypot(at.x - p.pos.x, at.z - p.pos.z) > 0.18; i++) {
          g.rigging.yaw = Math.atan2(at.x - p.pos.x, at.z - p.pos.z);
          g.input.virtual.y = 0.5;
          await frame();
        }
        g.input.virtual.y = 0;
        await frame();
        hold('use');
        await until(() => g.save.rooms[w.here.id]['unsewn:' + mark], 2, 'the pocket to open');
        g.input.press('use', false);
        // New things enter the registry on the next update, after the last pull's pause.
        await until(() => g.save.taken[mark] || g.things.all.some((e) => e.planned === mark), 0.5, mark);
      }
      // Two finds share a loft. One can walk through the second on the way to the first.
      if (g.save.taken[mark]) {
        log.push(`${room} ${mark}: taken on the way`);
        continue;
      }
      const it = g.things.all.find((e) => e.planned === mark);
      if (!it) {
        failed.push(`${room}: nowhere is there a ${mark}`);
        continue;
      }
      const o = w.here.p(0, 0, 0),
        ok = !!seam || await travel([it.pos.x - o.x, it.pos.y - o.y, it.pos.z - o.z]);
      // Into it, not only up to it.
      for (let i = 0; i < 30 && !g.save.taken[mark]; i++) {
        const [x, z] = [it.pos.x - p.pos.x, it.pos.z - p.pos.z];
        g.rigging.yaw = Math.atan2(x, z);
        g.input.virtual.y = Math.hypot(x, z) > 0.15 ? 0.5 : 0;
        await frame();
      }
      g.input.virtual.y = 0;
      if (!g.save.taken[mark] && it.interact) it.interact.use(g);
      for (let i = 0; i < 30; i++) await frame();
      log.push(`${room} ${mark}: ${ok ? 'reached' : 'NOT reached'}, ${g.save.taken[mark] ? 'taken' : `not taken (${it.interact?.label ?? 'no handle'}, ${it.pos.distanceTo(p.pos).toFixed(1)} m)`}`);
      if (!g.save.taken[mark]) failed.push(`${mark} was not taken`);
    }
  },
  /** Off the edge and down into the breath; and up again once the lid is off. */
  async vent() {
    if (!(await start('vent', 'dr-14', ''))) return;
    await travel([5.6, 20.2, 0]);
    const lid = g.things.all.filter((e) => e.interact && e.planned).map((e) => `${e.planned} ${own(e.pos)}`);
    log.push('to use: ' + lid.join(' | '));
    g.rigging.yaw = Math.atan2(-1, 0);
    g.input.virtual.y = 1;
    for (let i = 0; i < 45; i++) await frame();
    g.input.virtual.y = 0;
    for (let i = 0; i < 90; i++) await frame();
    log.push('after stepping on to the lid or into the hole: ' + own());
    if (!(await start('vent', 'dy-vent', ''))) return;
    await travel([0.6, 0.1, 0.6]);
    await use();
    for (let i = 0; i < 60; i++) await frame();
    log.push(`the lid is ${w.here.get?.('lid') ?? g.save.events['drifts.vent.lid'] ?? JSON.stringify(g.save.events)}`);
    let high = -9;
    for (let i = 0; i < 240; i++) {
      g.input.press('jump', i % 40 < 30);
      await frame();
      high = Math.max(high, p.pos.y - w.here.p(0, 0, 0).y);
    }
    g.input.press('jump', false);
    log.push(`up in the breath, without a bell: ${high.toFixed(1)} m`);
    p.stitches = new Set(['bell']);
    p.place(w.here.p(0, 0.4, 0));
    high = -9;
    for (let i = 0; i < 300; i++) {
      g.input.press('jump', i > 3 && !(i > 20 && i < 23));
      await frame();
      high = Math.max(high, p.pos.y - w.here.p(0, 0, 0).y);
    }
    g.input.press('jump', false);
    log.push(`and with one: ${high.toFixed(1)} m, now ${own()}`);
  },
  /** The stop of the Carder, or the Carder. */
  async carder() {
    if (!(await start('blowroom', 'dr-10', 'tacking'))) return;
    await travel([0, 0.1, 3]);
    const all = g.things.all.filter((e) => e.interact || e.boss).map((e) => `${e.kind}:${e.interact?.label ?? ''}`);
    log.push('here: ' + all.join(', '));
    const stop = g.things.all.find((e) => e.interact && e.planned === 'carder-stop');
    if (stop) {
      stop.interact.use(g);
      for (let i = 0; i < 60; i++) await frame();
      if (!g.save.events['#carder']) failed.push('the wind has not stopped');
    }
    log.push(`#carder ${g.save.events['#carder']}`);
  },
  /** Low, against the draught, and through. */
  async slot() {
    if (!(await start('mill', [-3.7, 0.4, -4], 'running'))) return;
    await go([[-3.7, 0.1, -9], [-3.7, 0, -13.9, 'sprint'], [-3.7, 0, -20, 'slide']]);
    await door('dr-7');
  },
  async drums() {
    if (!(await start('drums', 'dr-7', ''))) return;
    await go([[0.3, 8, 14.6], [0.3, 8, 6.2], [0.3, 8.9, 1.6], [0.3, 8, -2.6]]);
    // On to a slat, and wait.
    await go([[0.3, 10.5, -5.4]]);
    for (let i = 0; i < 400 && p.pos.z > w.here.p(0, 0, -9).z; i++) {
      g.rigging.yaw = Math.PI;
      g.input.virtual.y = p.grounded ? 0.35 : 0.6;
      await frame();
    }
    log.push('at ' + own());
    await go([[0.3, 14, -14.4]]);
    await out('dr-8');
  },
};
const part = q.get('part') ?? 'road';
const t0 = performance.now();
for (const name of part.split(',')) {
  const n = failed.length;
  if (name === 'after') await cease();
  else await parts[name]();
  log.push(`${name}: ${failed.length > n ? 'NO' : 'ok'}`);
  if (performance.now() - t0 > 90000) break;
}
return JSON.stringify({ part, seconds: Math.round(time), real: Math.round((performance.now() - t0) / 1000), here: w.here?.id, failed: failed.length ? failed : 'nothing', log }, null, 1);
