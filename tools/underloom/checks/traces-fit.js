/**
 * Do the stored ways of the Thread of Fate still fit their rooms? Asks of each what the game asks before it shows it: ground where there was ground,
 * and nothing across the way. Run by tools/underloom/fate-ways.mjs --check, which writes out/fate/jobs.json: [{ room, ways, has, events }]:
 * a room is not the same with other stitches, or later in the story.
 */
const jobs = await (await fetch(new URLSearchParams(location.hash.split('?')[1]).get('jobs') ?? '/out/fate/jobs.json')).json(),
  { afresh } = await __load('/tools/underloom/trace.mjs'),
  { spread, misfit } = await __load('/src/prototypes/underloom/fate/way.ts'),
  out = [];
g.drawing = false;
for (const { room, ways, has, events } of jobs) {
  const d = await drive({ stitches: has.join('+'), events, budget: 1e6 }),
    { w } = d,
    at = (i, pts) => d.own(pts[i]).toArray().map((n) => +n.toFixed(1)).join(', ');
  await afresh(g, d, room, JSON.stringify([has, events]));
  if (!(await d.start(room))) {
    out.push({ room, way: 'all', bad: 'could not get in: ' + d.failed[0] });
    continue;
  }
  // More than once: a gate or a board may stand right just now, and the game asks when it likes.
  const said = new Map();
  for (let n = 0; n < 4; n++) {
    await d.wait(n ? 2.3 : 0.5);
    g.solids.still = true;
    for (const [way, walked] of Object.entries(ways)) {
      if (said.get(way)?.bad) continue;
      const { pts, foot } = spread(walked, w.here),
        it = misfit(g, pts, foot);
      let r = it.next();
      while (!r.done) r = it.next();
      const gone = way.split('>').filter((id) => w.atlas.doors.has(id) && !w.here.doors[id]),
        // Doors can be moved without the floor telling. A way begins where the room lets one in, which may be a good way inside.
        let_in = g.area.spawns[way.split('>')[0]]?.pos,
        ends = [[way.split('>')[0], pts[0], 4], [way.split('>')[1], pts.at(-1), 2.5]].filter(([id, p, far], i) => w.here.doors[id] && w.here.p(...w.here.doors[id].at).distanceTo(p) > far && !(!i && let_in?.distanceTo(p) < 2));
      said.set(way, { room, way, bad: gone.length ? `no door ${gone}` : r.value >= 0 ? `at ${at(r.value, pts)}` : ends.length ? `${ends[0][0]} is somewhere else` : null });
    }
    g.solids.still = false;
  }
  out.push(...said.values());
}
return '@@' + JSON.stringify(out);
