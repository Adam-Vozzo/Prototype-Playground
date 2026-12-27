/**
 * Walks ways and writes down where the hero went: the backbone of the Thread of Fate. Run by tools/underloom/fate-ways.mjs, which says what to walk
 * (out/fate/jobs.json: [{ room, from, to, has, events, person, start }]) and stores what comes back.
 */
const jobs = await (await fetch(new URLSearchParams(location.hash.split('?')[1]).get('jobs') ?? '/out/fate/jobs.json')).json(),
  { trace, afresh } = await __load('/tools/underloom/trace.mjs'),
  { spread, misfit } = await __load('/src/prototypes/underloom/fate/way.ts'),
  out = [],
  DOWN = new T.Vector3(0, -1, 0),
  at = new T.Vector3(),
  /** Where a way to a thing ended: the way on begins there. */
  ends = new Map();
g.drawing = false;
/** A hop on the spot, because an animal was in the way or the feet were stuck: walked, if there is floor under it. */
function level(seen, o) {
  for (let i = 1; i < seen.length; i++) {
    if (seen[i][3] || !seen[i - 1][3]) continue;
    const a = seen[i - 1];
    let k = i;
    while (k < seen.length && !seen[k][3]) k++;
    const b = seen[k];
    if (!b || Math.hypot(b[0] - a[0], b[2] - a[2]) > 1.6 || Math.abs(b[1] - a[1]) > 0.45) continue;
    const mid = (t) => [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * t);
    // Nothing to step over there either.
    const floored = (t) => {
      const m = mid(t),
        floor = g.solids.ray(at.set(m[0], m[1] + 0.8, m[2]).add(o), DOWN, 1.4);
      return floor && Math.abs(floor.point.y - o.y - m[1]) < 0.3;
    };
    if (![0.25, 0.5, 0.75].every(floored)) continue;
    for (let n = i; n < k; n++) seen[n] = [...mid((n - i + 1) / (k - i + 1)), 1, 0];
  }
  return seen;
}
/** As few points as will do: with the corners cut it must still pass what the game asks of a stored way before it shows it. */
function fitting(seen, acts, here, o) {
  const flat = level(seen, o);
  let way;
  // The last time with every step as it was walked.
  for (const slack of [0.18, 0.08, 0.05]) {
    way = trace(flat, acts, slack < 0.06 ? () => null : (a, b) => plain(a, b, o), slack);
    const { pts, foot } = spread(way, here),
      it = misfit(g, pts, foot);
    let r = it.next();
    while (!r.done) r = it.next();
    if (r.value < 0) return way;
  }
  return { ...way, misfit: true };
}
/** With nobody standing in the way. */
function still(f) {
  g.solids.still = true;
  const out = f();
  g.solids.still = false;
  return out;
}
/** Can one simply walk from one footprint to the other? Then the ground between them, which is seldom straight. */
function plain(a, b, o) {
  if (!a[3] || !b[3] || a[4] || b[4]) return null;
  const out = [];
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.25);
  let y = a[1] + o.y;
  const side = new T.Vector3(b[2] - a[2], 0, a[0] - b[0]).normalize().multiplyScalar(0.32),
    dir = new T.Vector3(b[0] - a[0], 0, b[2] - a[2]).normalize();
  for (let k = 1; k <= n; k++) {
    for (const s of [-1, 1]) {
      at.set(a[0] + ((b[0] - a[0]) * k) / n, 0, a[2] + ((b[2] - a[2]) * k) / n).add(o).addScaledVector(side, s).setY(y + 0.75);
      const floor = g.solids.ray(at, DOWN, 1.2);
      if (!floor || floor.normal.y < 0.7) return null;
      if (s > 0) y = floor.point.y;
      for (const h of [0.55, 1]) if (g.solids.ray(at.setY(floor.point.y + h).addScaledVector(dir, -0.25), dir, 0.3)) return null;
    }
    // And a post that goes between the shoulders.
    at.set(a[0] + ((b[0] - a[0]) * k) / n, 0, a[2] + ((b[2] - a[2]) * k) / n).add(o).setY(y + 1).addScaledVector(dir, -0.25);
    if (g.solids.ray(at, dir, 0.3)) return null;
    if (k < n) out.push([a[0] + ((b[0] - a[0]) * k) / n, y - o.y, a[2] + ((b[2] - a[2]) * k) / n, 1, 0]);
  }
  return Math.abs(y - b[1] - o.y) < 0.3 ? out : null;
}
for (const j of jobs) {
  // Start the way out at the last cut. The pedal itself carries the hero ten metres up.
  const release = j.room === 'treadles.left' && j.from.startsWith('tr-rope') && j.to === 'tr-6',
    events = release ? j.events.filter((e) => e !== '#left') : j.events,
    d = await drive({ stitches: j.has.join('+'), events, budget: 1e6, gentle: true }),
    { p, w } = d,
    key = JSON.stringify([j.has, events, release && j.from]);
  // Side approaches can follow an already released treadle in the same batch.
  if (j.room === 'treadles.left' && !events.includes('#left')) {
    delete g.save.events['#left'];
    if (g.save.rooms[j.room]) delete g.save.rooms[j.room].ropes;
  }
  await afresh(g, d, j.room, key);
  // From a door, or from in front of somebody.
  const person = (who) => g.things.all.find((e) => e.kind === who && e.tags.has('npc')),
    from = w.atlas.doors.has(j.from) ? j.from : undefined;
  if (!(await d.start(j.room, from))) {
    out.push({ ...j, why: 'could not get in: ' + d.failed[0] });
    continue;
  }
  if (!from && person(j.from)) {
    const e = person(j.from),
      yaw = e.yaw ?? 0;
    p.place(e.pos.clone().add(new T.Vector3(Math.sin(yaw) * 1.8, 0.3, Math.cos(yaw) * 1.8)), yaw);
    await d.until(() => p.grounded, 3);
  }
  const left = !from && (ends.get(`${j.room}>${j.from}`) ?? j.start);
  if (left) {
    p.place(w.here.p(left[0], left[1] + 0.2, left[2]), 0);
    if (j.room.startsWith('treadles.') && p.has('plumb')) {
      await d.frame();
      if (p.move === 'swim') await d.tap('crouch');
    }
    await d.until(() => p.grounded, 3);
  }
  // Under water one comes in on foot, with the lead on, and doesn't float up from the sill.
  if (from && p.move === 'swim' && p.has('plumb')) {
    const treadles = j.room.startsWith('treadles.'), spawn = (treadles ? w.here.area : g.area).spawns[from];
    p.place(spawn?.pos.clone() ?? p.pos.clone(), spawn?.yaw ?? 0);
    if (treadles) await d.frame();
    await d.tap('crouch');
    await d.until(() => p.grounded, 6);
  }
  // Each way with a hatful of air: what the one before it used up is not its fault. Whether it lasts from room to room, fate-follow.js finds out.
  p.breath = undefined;
  const here = w.here,
    o = here.p(0, 0, 0),
    seen = [],
    acts = [],
    used = new Set(),
    /** What a newcomer wouldn't thank anybody for. */
    hard = { fall: 0, leap: 0, dashes: 0, walls: 0, hurt: 0 },
    /** And where. */
    spots = [],
    t0 = d.time;
  let off = null,
    top = 0,
    held = false,
    move = '';
  const hurt = p.hurt;
  p.hurt = (hit, ...more) => {
    hard.hurt++;
    spots.push(`${hit.kind} at ${d.at.toArray().map((n) => n.toFixed(1))}`);
    return hurt.call(p, hit, ...more);
  };
  const use = d.use;
  d.use = (kind) => {
    acts.push(seen.length);
    return use(kind);
  };
  d.each.push(() => {
    if (w.here !== here) return;
    if (p.move === 'swing' || p.move === 'zip') used.add('catch');
    if (p.move === 'cling') used.add('ladder');
    if (p.move === 'glide') used.add('bell');
    const a = p.pos.clone().sub(o);
    // A fall or a leap counts from foot to foot, if nothing carried one on the way.
    if (p.move === 'dash' && move !== 'dash') hard.dashes++, spots.push(`dash at ${a.toArray().map((n) => n.toFixed(1))}`);
    if (p.move === 'cling' && move !== 'cling') hard.walls++;
    move = p.move;
    if (p.grounded) {
      if (off && !held) {
        const wide = Math.hypot(a.x - off.x, a.z - off.z);
        if (wide > 4.2 || top - a.y > 4) spots.push(`${off.toArray().map((n) => n.toFixed(1))} to ${a.toArray().map((n) => n.toFixed(1))}`);
        hard.fall = Math.max(hard.fall, top - a.y);
        if (off.distanceTo(a) > 1) hard.leap = Math.max(hard.leap, Math.hypot(a.x - off.x, a.z - off.z));
      }
      off = a;
      top = a.y;
      held = false;
    } else {
      top = Math.max(top, a.y);
      if (!['air', 'dash'].includes(p.move)) held = true;
    }
    seen.push([a.x, a.y, a.z, p.grounded && p.move !== 'dash' ? 1 : 0, here.rides.some((r) => r.aboard(p.pos)) || (p.grounded && g.solids.ray(at.copy(p.pos).setY(p.pos.y + 0.3), DOWN, 0.7)?.mover) ? 1 : 0]);
  });
  let ok = false;
  try {
    const kind = (await __load('/tools/underloom/ways/fate.js')).default[j.room],
      shown = !j.quick && (kind?.[`${j.from}>${j.to}`] ?? kind?.['>' + j.to]),
      at = here.doors[j.to];
    if (release) {
      for (const e of g.things.all) if (!e.gone && e.scan?.().id === 'tr-rope') e.cut(g, null);
      await d.wait(12);
    }
    if (shown) ok = await d.go(shown);
    else if (at && j.own) ok = await d.find([here.p(at.at[0] + Math.sin(at.yaw) * 0.6, at.at[1], at.at[2] + Math.cos(at.yaw) * 0.6)], j.to);
    else if (at) ok = await d.walk(j.to, j.from);
    else if (j.person || j.thing) {
      const e = j.person ? person(j.to) : g.things.all.find((k) => !k.gone && (k.name === j.to || (k.kind === 'prop' && k.scan?.().id === j.to)));
      if (!e) d.fail(`${j.to} isn't there, but ` + g.things.all.filter((k) => k.tags.has('npc') || k.name).map((k) => k.name ?? k.kind));
      else {
        // In front of them, at the distance of a talk; or anywhere round them.
        const round = [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, 3.1].map((a) => e.pos.clone().add(new T.Vector3(Math.sin((e.yaw ?? 0) + a), 0, Math.cos((e.yaw ?? 0) + a)).multiplyScalar(e.radius + 1.1)));
        const told = (await __load(`/tools/underloom/ways/${j.room.split('.')[0]}.js`)).default[j.room]?.['>' + j.to];
        ok = told ? await d.go(told) : await d.find(round, j.to, 2);
      }
    } else ok = await d.thing(j.to);
  } catch (e) {
    d.fail('stopped: ' + String(e.stack ?? e).slice(0, 200));
  }
  d.still();
  p.hurt = hurt;
  // A written way may stop short of the sill.
  const q = here.doors[j.to],
    sill = q && here.p(q.at[0] + Math.sin(q.yaw) * 0.6, q.at[1], q.at[2] + Math.cos(q.yaw) * 0.6),
    short = () => q && w.here === here && Math.hypot(sill.x - p.pos.x, sill.z - p.pos.z) > (q.plan.kind === 'lift' ? 2.6 : 1.4);
  if (ok && short() && !((await d.find([sill], j.to)) && !short())) (ok = false), d.fail(`says it arrived, ${Math.hypot(sill.x - p.pos.x, sill.z - p.pos.z).toFixed(1)} m from the sill at ${q.at.map((n) => n.toFixed(1))}`);
  // No thread leads where it hurts.
  if (ok && hard.hurt) (ok = false), d.fail(`hurt ${hard.hurt} times: ${spots.filter((o) => / at /.test(o)).slice(0, 3).join('; ')}`);
  if (ok && seen.length < 3) (ok = false), d.fail('over before it began: one stands there already, or was taken elsewhere');
  if (ok && !here.doors[j.to] && w.here === here) ends.set(`${j.room}>${j.to}`, d.at.toArray());
  for (const k in hard) hard[k] = +hard[k].toFixed(1);
  out.push({ ...j, ok, hard: { ...hard, spots }, secs: +(d.time - t0).toFixed(1), used: [...used], ...(ok ? still(() => fitting(seen, acts, here, o)) : { why: d.failed.at(-1), log: d.log.slice(-8), last: seen.at(-1) }) });
}
return '@@' + JSON.stringify(out);
