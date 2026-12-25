/**
 * The real hero, with real input, through the Harness: in by every door it can be reached by, with the least that gets one that far.
 *
 *   node tools/underloom/shot.mjs --room harness.moorhead --script tools/underloom/checks/harness.js --query part=moor
 *
 * Parts are listed below; several with commas. `failed` should say 'nothing'. Ways that aren't walking or jumping are in ways/harness.js.
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  asked = (q.get('part') ?? 'moor').split(',');
const all = ['moorhead', 'narthex', 'nave', 'vergers', 'choir', 'refectory', 'bellmaker', 'updraft', 'tuning', 'penitents', 'court', 'confessional', 'stopped', 'gallery', 'cardlock', 'crownstair'];
/** What somebody has with them, and where they go. A list of a room, the door they come in by, and what is next. */
const parts = {
  // From the town with nothing but a ladder: as far as the bell, by the front door.
  moor: ['ladder', 'moorhead', 'ha-moor', ['ha-1', 'ha-2', 'ha-4', 'ha-6']],
  cloister: ['ladder', 'narthex', 'ha-1', ['ha-3', 'ha-7', 'ha-6', 'ha-4', 'ha-2']],
  // The same with nothing but a line.
  catch: ['catch', 'moorhead', 'ha-moor', ['ha-1', 'ha-2', 'ha-5', 'ha-5', 'ha-4', 'ha-6']],
  window: ['ladder', 'nave', 'ha-2', ['ha-16', 'ha-17', 'ha-17', 'ha-16', 'ha-2']],
  windowbell: ['bell', 'nave', 'ha-4', ['ha-16', 'ha-17']],
  // From the Creel through a window that was left open.
  wind: ['catch', 'stopped', 'cr-wind', ['ha-10', 'ha-8', 'ha-7']],
  lock: ['bell', 'stopped', 'cr-harness', ['ha-10', 'ha-8', 'ha-8', 'ha-9', 'ha-13', 'ha-5']],
  // Down the way in from the Creel again.
  back: ['bell', 'bellmaker', 'ha-6', ['ha-8', 'ha-10', 'cr-wind']],
  // With the bell: up, hush, and to the Provost.
  hush: ['bell', 'updraft', 'ha-8', ['ha-9', hush, 'ha-11', 'ha-12', provost, 'ha-15', 'ha-18']],
  chair: ['bell', 'court', 'ha-12', ['ha-14', 'ha-5'], ['#tuned', '#provost']],
  // The Crown's stair, by each two of three, both flights of it.
  crownLB: ['ladder+bell', 'crownstair', 'ha-18', ['kr-stair']],
  crownCB: ['catch+bell', 'crownstair', 'ha-18', ['kr-stair']],
  crownCL: ['catch+ladder', 'crownstair', 'ha-18', ['kr-stair']],
  outLB: ['ladder+bell', 'moorhead', 'ha-1', ['ha-19', 'ha-18']],
  outCB: ['catch+bell', 'moorhead', 'ha-1', ['ha-19', 'ha-18']],
  outCL: ['catch+ladder', 'moorhead', 'ha-1', ['ha-19', 'ha-18']],
  down: ['bell+ladder', 'crownstair', 'kr-stair', ['ha-19', 'ha-1'], ['#tuned', '#provost']],
  // From the Cards, late.
  cards: ['toll+bell+ladder', 'cardlock', 'ca-lock', ['ha-15', 'ha-12', 'ha-11', 'ha-13'], ['#tuned', '#provost']],
};
/** All four voices, each in its own way. */
async function hush(d) {
  const { g, w, p, T } = d,
    crates = () => g.things.all.filter((e) => e.kind === 'crate' && w.here.box.containsPoint(e.pos)).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos)),
    spot = (name, i) => w.here.p(...{ hum: [[-6, 2.4, -9.4], [1, 1.4, 1], [-7, 0.1, -2]], sleeper: [[7.4, 0.4, -12.6]] }[name][i]);
  const put = (e, at) => e.pos.copy(at).add(new T.Vector3(0, 1.2, 0));
  if (crates().length < 2) return d.fail(`there are ${crates().length} crates in the Tuning Room`);
  await d.find([spot('hum', 0).clone().setY(w.here.box.min.y)], 'the bell');
  if (!(await d.use('lever'))) return false;
  put(crates()[0], spot('hum', 1).clone().add(new T.Vector3(0, -0.9, 1.6)));
  put(crates()[1], spot('hum', 2));
  await d.wait(1);
  await d.find([spot('sleeper', 0).clone().add(new T.Vector3(0, -0.4, 2.6))], 'the sleeper');
  if (!(await d.use('lever'))) return false;
  return d.until(() => g.save.flags['#tuned'], 6, 'the door to let go');
}
async function provost(d) {
  d.g.done('#provost');
  await d.wait(1);
  if (!d.g.things.all.some((e) => e.planned === 'toll')) return d.fail('there is no Toll for it');
  return true;
}
const w = g.world,
  said = {};
for (const name of asked) {
  if (name === 'rooms') {
    // Each room made as it is and as it will be, and a look at what it costs.
    const d = await drive({ stitches: (q.get('with') ?? 'ladder bell catch').split(/[ +]/), events: (q.get('flags') ?? '').split(',').filter(Boolean).map((f) => '#' + f) });
    for (const room of (q.get('only') ?? all.join()).split(',')) {
      if (!(await d.start('harness.' + room))) break;
      await d.wait(+(q.get('for') ?? 3));
      const kinds = {};
      for (const e of g.things.all) if (w.here.box.containsPoint(e.pos)) kinds[e.species ?? e.kind] = (kinds[e.species ?? e.kind] ?? 0) + 1;
      d.log.push(`${room}: ${JSON.stringify(kinds)} movers ${g.solids.movers.filter((m) => w.here.box.intersectsBox(m.bounds)).length}${w.here.trouble.length ? ' TROUBLE ' + w.here.trouble.join('; ') : ''}`);
      if (w.here.trouble.length) d.fail('trouble');
    }
    said[name] = d.report();
    continue;
  }
  const [stitches, room, at, way, events] = parts[name] ?? [];
  if (!stitches) {
    said[name] = `no such part; there are ${Object.keys(parts).join(', ')}, rooms`;
    continue;
  }
  const d = await drive({ stitches, events, tell: q.has('tell') });
  if (await d.start('harness.' + room, at)) for (const stop of way) if (!(await (typeof stop === 'function' ? stop(d) : d.through([stop])))) break;
  said[name] = d.report();
}
return said;
