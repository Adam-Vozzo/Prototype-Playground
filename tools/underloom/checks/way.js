/**
 * A few ways or things only, and all the walker tried at each: for mending what road.js says it couldn't do.
 *
 *   node tools/underloom/shot.mjs --room selvage.town --script tools/underloom/checks/way.js --query "do=creel.lowracks:cr-1:cr-2,harness.choir::ha-spool-choir&tell=1"
 *
 * `do`: room:the door it comes in by:the door or thing it wants, with commas between. knows=running+ladder+plumb+catch are the stitches it has, and
 * events=tinea+left what has happened. tell=1 writes down where the hero was, four times a second, at every hop that failed. ways=no leaves out
 * ways/<region>.js, to see whether it finds the way by itself.
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  list = (k, or = '') => (q.get(k) ?? or).split(/[ +]/).filter(Boolean),
  d = await drive({
    stitches: list('knows', 'running ladder plumb catch').join('+'),
    events: list('events').map((e) => '#' + e),
    budget: 160,
    tell: q.has('tell'),
    ...(q.get('ways') === 'no' && { ways: new Proxy({}, { get: () => null }) }),
  }),
  { w } = d,
  out = {},
  round = (a) => a.map((n) => +n.toFixed(1)).join(', ');
for (const what of (q.get('do') ?? '').split(',').filter(Boolean)) {
  if (d.late()) {
    out[what] = 'no time left: ask for fewer at once';
    continue;
  }
  const [room, from, to] = what.split(':'),
    [n, l, t, thought] = [d.failed.length, d.log.length, d.time, d.thought];
  if (!(await d.start(room, from || undefined))) {
    out[what] = 'could not get in: ' + d.failed.splice(n);
    continue;
  }
  const door = w.here.doors[to],
    item = g.things.all.find((e) => e.planned === to),
    goal = door ? `${round(door.at)}, facing ${door.face}` : item ? round(item.pos.clone().sub(w.here.p(0, 0, 0)).toArray()) : 'nowhere to be seen',
    hubs = {};
  // What there is in the room besides floor: poles, lifts, rings, water, shafts.
  for (const { kind } of d.chart().hubs) hubs[kind] = (hubs[kind] ?? 0) + 1;
  const ok = door ? await d.door(to, from) : await d.thing(to);
  out[what] = { ok, goal, now: w.here.id, seconds: Math.round(d.time - t), thinking: `${Math.round(d.thought - thought)} ms`, hubs, why: d.failed.splice(n), log: d.log.slice(l).slice(-8) };
}
return out;
