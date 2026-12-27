/**
 * Somebody who does nothing but follow the Thread of Fate: do they get there? In every room the hero holds up the Lens, takes the thread as the game
 * hangs it there, and goes along it from point to point; through the door it leads to, and holds up the Lens again. Real rooms, real doors, what
 * lies there is really picked up. Nothing is looked up, except where it says so in the list.
 *
 *   node tools/underloom/walk-node.mjs --room thrums.heap --script tools/underloom/checks/fate-follow.js [--query "until=dowager"]
 *
 * --query  until=dowager  stops when that goal is done;  from=dye.vent knows=running+tacking done=dowager+caught  begins somewhere else, later on
 *
 * The opening is taken as over: before the town there is no thread. Fights and riddles, where it stops at the threshold, are taken as won.
 *
 *   followed   along the thread, by walking, jumping, climbing, riding: what anybody does who sees where it goes
 *   by a knack somewhere along it one has to know how: a ring, a lever, a wall. The way written down for the room was taken there, along the same road
 *   STUCK      neither. The hero was set down behind the door, and the list goes on from there
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  words = (k) => (q.get(k) ?? '').split(/[+ ]/).filter(Boolean),
  { giveNotion } = await import('/src/prototypes/underloom/sim/notions.ts'),
  { afresh } = await import('/tools/underloom/trace.mjs'),
  { goals } = await import('/src/prototypes/underloom/fate/goals.ts'),
  opts = { stitches: words('knows').length ? words('knows').join('+') : 'running', events: ['#snarl', '#arrived', ...words('done').map((e) => '#' + e)], budget: 1e6, gentle: true },
  d = await drive(opts),
  { p, w } = d,
  list = [],
  /** Where the thread alone wasn't enough. */
  log = [],
  count = { followed: 0, knack: 0, stuck: 0, leant: 0 };
g.drawing = false;
await d.start(q.get('from') ?? 'thrums.heap', q.get('door') ?? undefined);
// From here on only what is really found.
opts.stitches = undefined;
giveNotion(g, 'fate', 1, true);
let hurt = 0;
const take = p.hurt;
p.hurt = (...a) => (hurt++, take.apply(p, a));

/** Holds up the Lens until there is a thread, and gives it back as one sees it. */
async function ask() {
  await d.until(() => p.grounded || p.move === 'swim', 6);
  d.still();
  g.input.press('lens', true);
  await d.until(() => g.fate.laid && g.fate.laid.how !== 'leans', 6);
  const l = g.fate.laid,
    course = g.fate.course;
  g.input.press('lens', false);
  await d.wait(0.2);
  return { l, course };
}
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const floor = (a) => g.solids.ray(a.clone().setY(a.y + 0.5), new T.Vector3(0, -1, 0), 1);
/** The last bubbles under the brim: anybody lets go of the lead now, goes up, breathes, and sinks again. */
let ups = 0;
async function breathe() {
  if (!p.deep || (p.breath ?? 1) > 0.3) return;
  ups++;
  await d.tap('crouch');
  await d.until(() => (p.breath ?? 1) > 0.95, 10);
  if (!p.deep) await d.tap('crouch');
  await d.until(() => p.grounded, 12);
}
/** Along it. True if the end, or the next room, was come to. */
async function along(feet, here) {
  const far = [0];
  for (let i = 1; i < feet.length; i++) far.push(far[i - 1] + feet[i].distanceTo(feet[i - 1]));
  let at = 0;
  while (at < feet.length - 1) {
    if (w.here !== here) return true;
    // Where one would put one's feet next: a few metres on, nearer or further if one can't get there.
    let went = false;
    await breathe();
    // (On the bottom of a lake by short steps: it leads through the bubbles, and not past them.)
    for (const reach of p.deep ? [2, 4, 8, 13] : [8, 4, 13, 20, 32, 60]) {
      let to = -1;
      for (let i = at + 1; i < feet.length && far[i] - far[at] <= reach; i++) if (floor(feet[i])) to = i;
      if (to < 0 || (went === null && to === at)) continue;
      const before = d.failed.length;
      if (await d.find([feet[to].clone()], 'the thread', 1)) {
        d.failed.length = before;
        at = to;
        went = true;
        break;
      }
      d.failed.length = before;
      if (w.here !== here) return true;
    }
    // On a taut line, over a gap: straight along it, with a jump where there is nothing underfoot.
    for (let i = at + 1, n = 0; !went && i < feet.length && n < 14; i++, n++) {
      const on = floor(feet[i]) || g.solids.nearBar(feet[i], 0.5);
      if (!on) continue;
      const gap = flat(feet[i], p.pos) > 1.8 || feet[i].y - p.pos.y > 0.5,
        before = d.failed.length,
        ok = await d.reach(feet[i].clone(), gap ? 'jump' : '', null, { near: 0.5, quiet: true, most: 5 });
      d.failed.length = before;
      if (w.here !== here) return true;
      if (ok) (at = i), (went = true);
      else break;
    }
    if (!went) {
      log.push(`${here.id}: no further than ${d.own().toArray().map((v) => v.toFixed(1))} [${p.move}], where it goes on to ${d.own(feet[Math.min(at + 1, feet.length - 1)]).toArray().map((v) => v.toFixed(1))}`);
      return false;
    }
    if (far.at(-1) - far[at] < 0.8) break;
  }
  return true;
}
const done = (goal) => goal.done.split('|')[0].split('+').every((t) => p.has(t));
const seen = new Map();
for (let n = 0; n < 220; n++) {
  const here = w.here,
    t0 = d.time,
    hurt0 = hurt,
    { l, course } = await ask();
  if (!course) {
    list.push(`${here.id}: the thread knows nothing more to do`);
    break;
  }
  const { goal, doors } = course,
    id = doors[0] ?? Object.values(goal.at)[0],
    key = here.id + '>' + id + goal.id;
  seen.set(key, (seen.get(key) ?? 0) + 1);
  if (seen.get(key) > 2) {
    list.push(`${here.id}: a third time to ${id} for ${goal.id}; it goes round in a circle`);
    break;
  }
  const from = d.came;
  let how = 'followed';
  const inside = !doors.length;
  if (!l || l.how === 'leans') count.leant++;
  if (!(inside && 'spot' in goal.at)) {
    const feet = l?.feet ?? [],
      // The rest of it hangs in the next room.
      mine = feet.slice(0, l?.sill ?? feet.length);
    const through = () => (doors.length && !(doors.length === 1 && 'spot' in goal.at) && w.here === here ? d.leave(id) : true);
    let ok = l && l.how !== 'leans' && (await along(mine, here));
    if (ok && !(await through())) {
      log.push(`${here.id}: at the sill, but not through: ${d.failed.at(-1)}`);
      ok = false;
    }
    if (!ok && w.here === here) {
      how = 'by a knack';
      // From the door, as it is written down.
      if (from && d.at.distanceTo(d.own(w.here.p(...(w.here.doors[from]?.at ?? [0, 0, 0])))) > 6) await d.start(here.id, from);
      const kind = (await import('/tools/underloom/ways/fate.js')).default[here.id],
        own = kind?.[`${from}>${id}`] ?? kind?.['>' + id];
      d.failed.length = 0;
      if (own) ok = await d.go(own);
      else if (doors.length) ok = await d.walk(id, from);
      else ok = 'item' in goal.at ? await d.thing(id) : true;
    }
    const why = d.failed.at(-1);
    d.failed.length = 0;
    const fight = doors.length === 1 && 'spot' in goal.at;
    if (doors.length) {
      if (ok) ok = await through();
      if (fight || !ok || w.here === here) {
        if (!ok) how = `STUCK: ${why ?? d.failed.at(-1)}`;
        d.failed.length = 0;
        const next = w.atlas.across(w.atlas.doors.get(id), here.id);
        if (fight && ok) {
          // Taken as won: made anew without it.
          for (const t of goal.done.split('+')) g.done(t);
          for (const r of [...w.sites.keys()]) w.retire(r);
          for (const t = performance.now(); w.sites.get(next)?.stale && w.sites.get(next) !== w.here && performance.now() - t < 60000; ) await d.frame();
        }
        await d.start(next, id);
      }
      d.came = id;
    } else {
      // At the thing itself.
      if (!done(goal)) {
        const thing = l?.end.thing;
        if (thing && !thing.gone && flat(thing.pos, p.pos) > 1.4) await d.find([thing.pos.clone()], id, 4);
        await d.until(() => done(goal), 1.5);
        if (!done(goal) && 'item' in goal.at) await d.thing(id), await d.until(() => done(goal), 8);
        else if (!done(goal) && thing && !thing.gone && ((await d.use(thing.kind)) || (await d.use()))) await d.until(() => done(goal), 60);
      }
      if (!done(goal)) {
        how += `; there, but ${goal.done} was given by hand`;
        for (const t of goal.done.split('+')) t[0] === '#' ? g.done(t) : (p.stitches.add(t), g.save.stitches.push(t));
      }
      d.failed.length = 0;
    }
  } else {
    // In the room with the fight already, by another door or because it is made of the same one.
    how = 'stands in it; taken as won';
    for (const t of goal.done.split('+')) g.done(t);
    // Made anew without it: whoever one would have fought is alive still, and holds the doors.
    await afresh(g, d, here.id, goal.id);
    await d.start(here.id, from ?? undefined);
    d.came = from;
    d.failed.length = 0;
  }
  count[how.startsWith('followed') || how.startsWith('stands') ? 'followed' : how.startsWith('STUCK') ? 'stuck' : 'knack']++;
  const line = `${how.startsWith('STUCK') ? 'NOT ' : 'ok  '} ${here.id.padEnd(20)} ${String(from ?? '').padEnd(10)} > ${id.padEnd(12)} for ${goal.id.padEnd(9)} ${(l?.how ?? 'nothing').padEnd(7)} ${(d.time - t0).toFixed(0).padStart(3)} s  ${how}${hurt > hurt0 ? `, hurt ${hurt - hurt0} times` : ''}`;
  list.push(line);
  console.log(line);
  for (const s of log.splice(0)) list.push('     ' + s), console.log('     ' + s);
  if (p.hp < p.hpMax) p.hp = p.hpMax;
  if (done(goal)) {
    list.push(`     ${goal.id} done`);
    if (goal.id === q.get('until')) break;
    if (goal === goals.at(-1)) break;
  }
}
return [`${count.followed} rooms followed, ${count.knack} by a knack somewhere, ${count.stuck} stuck, ${count.leant} where it only leant; came up for air ${ups} times; ${Math.round(d.time / 60)} minutes of the game`, ...list.filter((s) => !/^ok/.test(s))].join('\n');
