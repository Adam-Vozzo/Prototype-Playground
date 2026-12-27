/**
 * The real hero, from room to room (tools/underloom/drive.js), along any road through the plan.
 *
 *   node tools/underloom/shot.mjs --room thrums.heap --script tools/underloom/checks/through.js --query "to=thrums.stair,th-3&knows=running"
 *
 * --query  to=      rooms and doors in order; rooms that don't touch are joined by the shortest road the hero's stitches allow
 *                   '+ladder' in it: learn that now; '%23row': that has happened now. --visits 6 goes on for six sittings of 80 seconds.
 *          from=    where to start (else --room), at= a door, bed or spawn of it
 *          knows=   the hero's stitches, 'running+ladder' (else none), and '+weight' for the head that breaks the best china; events=snarl,row
 *          rooms=   instead of to: 'creel', or 'creel.belts,creel.run'. Every room by itself, from each of its doors to each of the others
 *          part=2/5 the second fifth of that; budget=80 seconds of real time, then it says where it was and what is left
 *          tell=1   writes down every step of whatever it misses
 *
 * `failed` should say 'nothing'. "Knows no way" doesn't always mean there is none: what a room asks besides walking, jumping, climbing cords and
 * riding goes into tools/underloom/ways/<region>.js, and then this uses it.
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  list = (k) => (q.get(k) ?? '').split(',').filter(Boolean);
const d = await drive({ stitches: visit ? undefined : (q.get('knows') ?? ''), events: list('events'), tell: !!q.get('tell') });
if (!q.get('rooms')) {
  // Longer than one sitting: --visits 8 takes it up again where the last one stopped, out of the save.
  const was = visit ? JSON.parse(localStorage.getItem('underloom:through')) : null;
  if (visit && !was) return 'there already';
  if (was) d.p.stitches = new Set(was.stitches);
  await d.start(was?.room ?? q.get('from') ?? d.w.here.id, was?.at ?? q.get('at') ?? undefined);
  await d.through(was?.left ?? list('to'));
  localStorage.setItem('underloom:through', JSON.stringify(d.left && d.late() ? { room: d.w.here.id, at: d.came, left: d.left, stitches: [...d.p.stitches] } : null));
  g.persist();
  return d.report();
}
const [part, parts] = (q.get('part') ?? '1/1').split('/').map(Number),
  { atlas } = d.w,
  rooms = list('rooms').flatMap((r) => (r.includes('.') ? [r] : [...atlas.rooms.keys()].filter((id) => id.startsWith(r + '.')))).filter((id) => atlas.rooms.get(id).plan.at),
  mine = rooms.filter((_, i) => i % parts === part - 1),
  walked = {};
for (const id of mine) {
  if (d.late()) {
    d.left = mine.slice(mine.indexOf(id));
    break;
  }
  // First into the room: until then the hero still has every stitch there is, and could go anywhere.
  if (!(await d.start(id))) continue;
  // Which doors anybody could come in by, and which they could leave by.
  const doors = atlas.rooms.get(id).doors,
    has = (need) => need?.some((all) => all.every((t) => t[0] === '#' || d.p.has(t) || !d.w.atlas)),
    into = doors.filter((o) => has(atlas.need(o, atlas.across(o, id)))),
    out = doors.filter((o) => has(atlas.need(o, id)));
  const good = [];
  for (const a of into)
    for (const b of out) {
      if (a === b || d.late()) continue;
      if (d.w.here.id !== id) await d.start(id, a.id);
      const spot = d.w.here.area.spawns[a.id];
      d.p.place(spot.pos.clone(), spot.yaw);
      await d.wait(0.3);
      const t = d.time;
      if (await d.walk(b.id, a.id)) good.push(`${a.id} > ${b.id} ${Math.round(d.time - t)} s`);
      else {
        // A door that waits for something to happen isn't open before it has: say what, so that nobody looks for a fault in the room.
        const wants = [...new Set((atlas.need(b, id) ?? []).flat().filter((t) => t[0] === '#' && !d.g.save.events[t]))];
        if (wants.length) d.fail(`${a.id} > ${b.id}: ${b.id} opens at ${wants.join(' or ')}, which hasn't happened here; ask again with events=${[...list('events'), ...wants.map((t) => t.slice(1))].join(',')}`);
      }
    }
  walked[id] = good.join(', ') || 'nothing';
  for (const t of d.w.here.trouble) d.fail(t);
}
return d.report({ walked });
