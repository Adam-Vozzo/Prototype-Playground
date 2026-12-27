/**
 * Walks ways and writes down where the hero went: the backbone of the Thread of Fate. Run by tools/underloom/fate-ways.mjs, which says what to walk
 * (out/fate/jobs.json: [{ room, from, to, has, events, person }]) and stores what comes back.
 */
const jobs = await (await fetch('/out/fate/jobs.json')).json(),
  { trace } = await __load('/tools/underloom/trace.mjs'),
  out = [],
  DOWN = new T.Vector3(0, -1, 0),
  at = new T.Vector3();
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
    if (k < n) out.push([a[0] + ((b[0] - a[0]) * k) / n, y - o.y, a[2] + ((b[2] - a[2]) * k) / n, 1, 0]);
  }
  return Math.abs(y - b[1] - o.y) < 0.3 ? out : null;
}
for (const j of jobs) {
  const d = await drive({ stitches: j.has.join('+'), events: j.events, budget: 1e6, gentle: true }),
    { p, w } = d,
    key = JSON.stringify([j.room, j.has, j.events]);
  if (w.here?.id === j.room && g.__made !== key) {
    // Made for somebody else: out of it, and back when it has gone.
    w.retire?.(j.room);
    await d.start(j.room === 'thrums.heap' ? 'dye.madder' : 'thrums.heap');
    for (let i = 0; i < 300 && w.sites.get(j.room)?.stale; i++) await d.frame();
  }
  g.__made = key;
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
  const here = w.here,
    o = here.p(0, 0, 0),
    seen = [],
    acts = [],
    used = new Set(),
    t0 = d.time;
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
    seen.push([a.x, a.y, a.z, p.grounded && p.move !== 'dash' ? 1 : 0, here.rides.some((r) => r.aboard(p.pos)) || (p.grounded && g.solids.ray(at.copy(p.pos).setY(p.pos.y + 0.3), DOWN, 0.7)?.mover) ? 1 : 0]);
  });
  let ok = false;
  try {
    if (here.doors[j.to]) ok = await d.walk(j.to, j.from);
    else if (j.person) {
      const e = person(j.to);
      if (!e) d.fail(`${j.to} isn't there, but ` + g.things.all.filter((k) => k.tags.has('npc')).map((k) => k.kind));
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
  // A written way may stop short of the sill.
  const q = here.doors[j.to],
    sill = q && here.p(q.at[0] + Math.sin(q.yaw) * 0.6, q.at[1], q.at[2] + Math.cos(q.yaw) * 0.6),
    short = () => q && w.here === here && Math.hypot(sill.x - p.pos.x, sill.z - p.pos.z) > 1.4;
  if (ok && short() && !((await d.find([sill], j.to)) && !short())) (ok = false), d.fail(`says it arrived, ${Math.hypot(sill.x - p.pos.x, sill.z - p.pos.z).toFixed(1)} m from the sill at ${q.at.map((n) => n.toFixed(1))}`);
  out.push({ ...j, ok, secs: +(d.time - t0).toFixed(1), used: [...used], ...(ok ? still(() => trace(level(seen, o), acts, (a, b) => plain(a, b, o))) : { why: d.failed.at(-1), log: d.log.slice(-8), last: seen.at(-1) }) });
}
return '@@' + JSON.stringify(out);
