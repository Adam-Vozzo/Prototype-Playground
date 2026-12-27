/**
 * Do the stored ways of the Thread of Fate still fit their rooms? Asks of each what the game asks before it shows it: ground where there was ground,
 * and nothing across the way. Run by tools/underloom/fate-ways.mjs --check, which writes out/fate/jobs.json: [{ room, ways, has, events }]:
 * a room is not the same with other stitches, or later in the story.
 */
const jobs = await (await fetch('/out/fate/jobs.json')).json(),
  { spread, misfit } = await __load('/src/prototypes/underloom/fate/way.ts'),
  out = [];
g.drawing = false;
let made = '';
for (const { room, ways, has, events } of jobs) {
  const d = await drive({ stitches: has.join('+'), events, budget: 1e6 }),
    { w } = d,
    at = (i, pts) => d.own(pts[i]).toArray().map((n) => +n.toFixed(1)).join(', ');
  const state = JSON.stringify([room, has, events]);
  if (w.here?.id === room && made !== state) {
    w.retire?.(room);
    await d.start(room === 'thrums.heap' ? 'dye.madder' : 'thrums.heap');
    for (let i = 0; i < 300 && w.sites.get(room)?.stale; i++) await d.frame();
  }
  made = state;
  if (!(await d.start(room))) {
    out.push({ room, way: 'all', bad: 'could not get in: ' + d.failed[0] });
    continue;
  }
  await d.wait(0.5);
  g.solids.still = true;
  for (const [way, walked] of Object.entries(ways)) {
    const { pts, foot } = spread(walked, w.here),
      it = misfit(g, pts, foot);
    let r = it.next();
    while (!r.done) r = it.next();
    const gone = way.split('>').filter((id) => w.atlas.doors.has(id) && !w.here.doors[id]),
      // Doors can be moved without the floor telling.
      ends = [[way.split('>')[0], pts[0], 4], [way.split('>')[1], pts.at(-1), 2.5]].filter(([id, p, far]) => w.here.doors[id] && w.here.p(...w.here.doors[id].at).distanceTo(p) > far);
    out.push({ room, way, bad: gone.length ? `no door ${gone}` : r.value >= 0 ? `at ${at(r.value, pts)}` : ends.length ? `${ends[0][0]} is somewhere else` : null });
  }
  g.solids.still = false;
}
return '@@' + JSON.stringify(out);
