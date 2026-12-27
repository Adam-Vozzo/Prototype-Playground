/**
 * What the Thread of Fate does in a few rooms, as numbers: how long after the Lens goes up it catches, how it was found, how far it goes, and the
 * longest step of its own. From doors, from the middle of nowhere, and from in front of people.
 *
 *   node tools/underloom/walk-node.mjs --room selvage.town --script tools/underloom/checks/fate-look.js --query "at=selvage.town:se-hatch,thrums.ropewalk:th-hatch&knows=running"
 *
 * `at`: room:door, or room:x/y/z of the room.
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  d = await drive({ stitches: (q.get('knows') ?? 'running').replace(/ /g, '+'), events: (q.get('events') ?? 'snarl arrived').split(/[ +]/).map((e) => '#' + e), budget: 1e6 }),
  { giveNotion } = await __load('/src/prototypes/underloom/sim/notions.ts'),
  out = [];
giveNotion(g, 'fate', 1, true);
for (const what of q.get('at').split(',')) {
  const [room, spot] = what.split(':');
  if (!(await d.start(room, spot.includes('/') ? spot.split('/').map(Number) : spot))) {
    out.push(`${what}: ${d.failed.at(-1)}`);
    continue;
  }
  await d.wait(+(q.get('wait') ?? 1));
  d.press('lens');
  let t = 0,
    first = Infinity;
  const f = g.fate;
  f.worst = 0;
  while (t < 8 && !f.laid) {
    await d.frame();
    t += 1 / 30;
    if (f.near().length > 3) first = Math.min(first, t);
  }
  const l = f.laid;
  if (!l) out.push(`${what}: nothing after ${t.toFixed(1)} s, goal ${f.course?.goal.id}`);
  else {
    let far = 0;
    for (let i = 1; i < l.feet.length; i++) far += l.feet[i].distanceTo(l.feet[i - 1]);
    out.push(`${what}: ${l.how} to ${l.end.door ?? l.end.thing.kind} (${f.course.goal.id}) something after ${Math.min(first, t).toFixed(2)} s, all of it after ${t.toFixed(2)} s, ${far.toFixed(0)} m, longest step ${f.worst.toFixed(1)} ms (${f.why}); begins ${l.feet.slice(0, 5).map((v) => d.own(v).toArray().map((n) => n.toFixed(1)).join(' ')).join(' | ')}`);
  }
  d.press('lens', false);
  await d.wait(0.6);
}
return out;
