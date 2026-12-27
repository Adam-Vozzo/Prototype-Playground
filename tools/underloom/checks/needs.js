/**
 * Does the plan tell the truth? Every door and thing in it that asks for a stitch is tried once for each of its alternatives, by a hero who has
 * exactly that alternative (and what it takes to come in by the door they start from) and nothing else.
 *
 *   node tools/underloom/shot.mjs --room thrums.heap --script tools/underloom/checks/needs.js --query "rooms=drifts&budget=300"
 *
 * --query  rooms=    'creel' or 'creel.run,creel.hoist'
 *          only=     these doors and things alone: 'cr-5,cr-patch-stair'; from= only by these doors
 *          low=1     somebody who isn't at their best: every jump off the ground 0.3 m lower, off a wall 0.1 m, half a metre less line. What only
 *                    works at the very edge fails here
 *          list=1    only says what it would try;  part=2/4  the second quarter of it;  budget=300 seconds of real time
 *          tell=1    writes down every step of whatever it misses;  all=1 also the ways that ask for nothing
 *
 * A line: room, from > to, [stitches], ok or what stopped it. If it fails, it is tried once more with what everybody must have by the time they
 * can be in that room at all: 'ok with +running' means the plan leaves out something that nobody can be without.
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  list = (k) => (q.get(k) ?? '').split(',').filter(Boolean),
  { atlas } = g.world,
  { readNeed } = await import('/src/prototypes/underloom/world/need.ts'),
  index = await import('/src/prototypes/underloom/world/plan/index.ts');
/** What somebody who never gets `without` could have, and where they could be. */
function reach(without) {
  const has = new Set(index.starting),
    rooms = new Set([index.start]),
    met = (need) => need?.some((all) => all.every((t) => has.has(t)));
  for (let n = -1; n !== has.size + rooms.size; ) {
    n = has.size + rooms.size;
    for (const id of [...rooms]) {
      const { plan, doors } = atlas.rooms.get(id);
      for (const t of plan.items ?? []) if (met(readNeed(t.needs))) for (const x of [t.id, t.kind === 'stitch' && t.what]) if (x && x !== without) has.add(x);
      for (const t of plan.events ?? []) if (met(readNeed(t.needs)) && t.flag !== without) has.add(t.flag[0] === '#' ? t.flag : '#' + t.flag);
      for (const o of doors) if ((o.kind !== 'latch' || o.from === id || rooms.has(o.from)) && met(atlas.need(o, id))) rooms.add(atlas.across(o, id));
    }
  }
  return rooms;
}
const terms = new Set();
for (const o of atlas.doors.values()) for (const need of [o.needs, o.back]) for (const t of readNeed(need).flat()) terms.add(t);
for (const { plan } of atlas.rooms.values()) for (const t of [...(plan.items ?? []), ...(plan.events ?? [])]) for (const x of readNeed(t.needs).flat()) terms.add(x);
const everywhere = reach(null),
  lost = new Map([...terms].map((t) => [t, reach(t)])),
  must = (room) => [...terms].filter((t) => everywhere.has(room) && !lost.get(t).has(room));

/* ---------- what to try ---------- */

const wanted = list('rooms').flatMap((r) => (r.includes('.') ? [r] : [...atlas.rooms.keys()].filter((id) => id.startsWith(r + '.')))).filter((id) => atlas.rooms.get(id).plan.at),
  only = list('only'),
  from = list('from'),
  jobs = [];
for (const id of wanted) {
  const { plan, doors } = atlas.rooms.get(id),
    goals = [
      ...doors.map((o) => ({ to: o.id, need: atlas.need(o, id), door: true })),
      ...(plan.items ?? []).filter((t) => t.needs || q.has('all')).map((t) => ({ to: t.id, need: readNeed(t.needs) })),
    ].filter((o) => o.need);
  for (const { to, need, door } of goals)
    for (const o of doors) {
      if (o.id === to || (only.length && !only.includes(to)) || (from.length && !from.includes(o.id))) continue;
      if (door && atlas.doors.get(to).kind === 'latch' && atlas.doors.get(to).from !== id) continue;
      const into = atlas.need(o, atlas.across(o, id));
      if (!into || (o.kind === 'latch' && o.from === id)) continue;
      const sets = [...new Set(need.flatMap((a) => into.map((b) => [...new Set([...a, ...b])].sort().join('+'))))].map((s) => s.split('+').filter(Boolean));
      // A fight shuts the doors until it is won: what is tried here is the room after it.
      const won = (plan.events ?? []).filter((t) => t.flag[0] === '#' && /^Boss/.test(t.what ?? '')).map((t) => t.flag);
      for (const s of sets) {
        // Somebody with more than another who can do it as well.
        if (sets.some((r) => r !== s && r.length < s.length && r.every((t) => s.includes(t)))) continue;
        if (q.has('all') || s.some((t) => t[0] !== '#')) jobs.push({ id, from: o.id, to, door, has: door ? [...new Set([...s, ...won])] : s, asks: need.some((a) => a.length) });
      }
    }
}
const [part, parts] = (q.get('part') ?? '1/1').split('/').map(Number),
  mine = jobs.slice(Math.floor((jobs.length * (part - 1)) / parts), Math.floor((jobs.length * part) / parts)),
  say = (j) => `${j.id.padEnd(20)} ${j.from} > ${j.to} [${j.has.join('+')}]`;
if (q.has('list')) return mine.map(say);

/* ---------- try it ---------- */

const t0 = performance.now(),
  budget = +(q.get('budget') ?? 300) * 1000,
  bare = structuredClone({ events: g.save.events, doors: g.save.doors, rooms: g.save.rooms, taken: g.save.taken }),
  jump = { ...g.tuning.jump },
  range = g.tuning.line.range,
  out = [];
g.drawing = false;
let made = '';
const weak = () => {
  g.tuning.jump.speed = jump.speed * Math.sqrt(1.5 / 1.8);
  g.tuning.jump.wallUp = jump.wallUp * 0.965;
  g.tuning.line.range = range - 0.5;
};
/** `timid`: the driver itself knows that the body is weaker, and looks for a way of smaller steps. */
async function go(j, has, timid = false) {
  // A room that something has happened in, or that was made for somebody else, is made again: out of it, and back in when it has gone.
  const now = JSON.stringify([has, g.save.events, g.save.doors, g.save.rooms, g.save.taken]),
    again = g.world.here?.id === j.id && now !== made;
  // A knot that has been undone here stays undone as long as its door stands, whatever the save says: for whoever could undo it, it is open.
  const undone = [...atlas.doors.values()].filter((o) => o.kind === 'seal' && g.save.doors[o.id] && readNeed(o.needs)?.some((all) => all.every((t) => has.includes(t))));
  for (const [k, was] of Object.entries(bare)) {
    for (const x of Object.keys(g.save[k])) delete g.save[k][x];
    Object.assign(g.save[k], structuredClone(was));
  }
  for (const o of undone) g.save.doors[o.id] = 1;
  // The driver plans with the body as it is, and keeps well below what that can do.
  Object.assign(g.tuning.jump, jump);
  g.tuning.line.range = range;
  if (timid) weak();
  const flags = [...new Set([...has, ...must(j.id)])].filter((t) => t[0] === '#'),
    d = await drive({ stitches: has.filter((t) => t[0] !== '#').join('+'), events: flags, budget: 1e6, tell: q.has('tell') });
  if (again) {
    g.world.retire(j.id);
    await d.start(j.id === 'thrums.heap' ? 'dye.madder' : 'thrums.heap');
    for (let i = 0; i < 300 && g.world.sites.get(j.id)?.stale; i++) await d.frame();
  }
  if (!(await d.start(j.id, j.from))) return [false, 'could not get in: ' + d.failed[0], 0, d];
  if (q.has('low')) weak();
  made = JSON.stringify([has, g.save.events, g.save.doors, g.save.rooms, g.save.taken]);
  const t = d.time;
  let ok = false;
  try {
    // Through what asks for something; to the sill of what doesn't.
    ok = j.door ? await d[j.asks ? 'door' : 'walk'](j.to, j.from) : await d.thing(j.to);
    if (ok && !j.door && !g.save.taken[j.to]) {
      // Hung higher than one stands: a hop.
      await d.tap('jump', 0.3);
      await d.wait(0.6);
      if (!g.save.taken[j.to]) await d.use();
      await d.wait(0.6);
      if (!g.save.taken[j.to]) (ok = false), d.fail('reached, but not taken');
    }
  } catch (e) {
    d.fail('stopped: ' + String(e.stack ?? e).slice(0, 200));
  }
  if (!ok && !d.failed.length) d.fail('did not get there');
  d.still();
  return [ok, ok ? '' : d.failed.at(-1), d.time - t, d];
}
let n = 0;
for (const j of mine) {
  if (performance.now() - t0 > budget) {
    out.push(`NOT TRIED, no time: ${mine.length - n} from ${say(mine[n])}; part=${part}/${parts}`);
    break;
  }
  n++;
  let [ok, why, s, d] = await go(j, j.has);
  if (!ok && q.has('low')) {
    const first = why;
    [ok, why, s, d] = await go(j, j.has, true);
    why += ` (and before that: ${first})`;
  }
  const line = say(j);
  if (ok) {
    out.push(`ok   ${line} ${s.toFixed(0)} s`);
    continue;
  }
  const more = must(j.id).filter((t) => t[0] !== '#' && !j.has.includes(t));
  if (more.length) {
    const again = await go(j, [...j.has, ...more]);
    if (again[0]) {
      out.push(`ok   ${line} ${again[2].toFixed(0)} s with +${more.join('+')}, without: ${why.slice(0, 140)}`);
      continue;
    }
    out.push(`FAIL ${line} also with +${more.join('+')}: ${again[1]}`);
  } else out.push(`FAIL ${line}: ${why}`);
  if (q.has('tell')) out.push(...d.log.slice(-(+q.get("tell") * 14)));
}
Object.assign(g.tuning.jump, jump);
g.tuning.line.range = range;
return out;
