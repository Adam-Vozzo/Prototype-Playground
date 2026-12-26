/**
 * What the town does besides being walked through (that is checks/through.js with rooms=selvage, and tools/underloom/ways/selvage.js).
 *
 *   node tools/underloom/shot.mjs --room selvage.town --script tools/underloom/checks/selvage.js --query "part=arrive,pump"
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  out = {},
  town = 'selvage.town',
  has = (d, flag) => !!(d.g.save.events?.[flag] || d.g.save.flags[flag]);
const parts = {
  /** In under the arch, and a loose thread goes past. */
  arrive: ['running', [], async (d) => {
    if (!(await d.start(town, 'start'))) return;
    await d.go([[-12, 0, 12.6]]);
    if (!(await d.until(() => has(d, '#arrived'), 20, 'the loose thread to go down its hole'))) return;
    const who = d.g.things.all.filter((e) => e.tags.has('person') || e.interact?.label === 'Talk').map((e) => e.kind);
    d.log.push(`in town: ${[...new Set(who)].join(', ')}`);
  }],
  /** Up the steps round the pump, for the view. */
  pump: ['', ['#arrived'], async (d) => {
    if (!(await d.start(town, 'start'))) return;
    await d.find([d.w.here.p(0.9, 5.6, 0.9)], 'the top of the pump');
    if (d.at.y < 5) d.fail(`only got to ${d.at.y.toFixed(1)} m of the pump`);
  }],
  /** Oakum's thimble, for coming. */
  thimble: ['', ['#arrived'], async (d) => {
    if (!(await d.start(town, 'start'))) return;
    await d.find([d.w.here.p(10.6, 0.1, 1.9)], "Oakum's shelf");
    await d.use();
    await d.wait(1);
    if (!d.g.save.taken['se-notion-first']) d.fail('the thimble is not taken');
  }],
  /** The fourth bell: over the rail and back. */
  bell: ['running', ['#arrived'], async (d) => {
    if (!(await d.start(town, 'start'))) return;
    await d.find([d.w.here.p(19.6, 0, -18.8)], 'the rail over the net');
    await d.go([[22.8, -0.4, -18.2, 'jump']]);
    if (!d.g.things.near(d.p.pos, 3.2).some((e) => e.name === 'mooring-4')) d.fail('the fourth bell is not in reach');
    await d.go([[19.4, 0, -18.4, 'jump']]);
  }],
  /** After the Treadler the square is under water until somebody fetches Pim. */
  wash: ['running', ['#arrived', '#treadler'], async (d) => {
    if (!(await d.start(town, 'start'))) return;
    await d.go([[-8, 0, 12.6]]);
    if (d.p.move === 'swim') d.fail('one swims in it, and it should be waded');
    await d.wait(3);
    if (has(d, '#drained')) return d.fail('it went down without Pim');
    d.g.save.flags['pim.down'] = 1;
    await d.start('selvage.cellar');
    await d.wait(2);
    await d.start(town, 'start');
    await d.go([[-8, 0, 12.6]]);
    await d.until(() => has(d, '#drained'), 25, 'the wash to go down');
  }],
  /** The page in the harbour-master's hut, and the lint in the eye of the rope. */
  below: ['running', ['#arrived'], async (d) => {
    if (!(await d.start('selvage.undercroft', 'se-hatch'))) return;
    const at = d.w.here.marks?.('se-lint-moor')?.[0]?.at;
    await d.find([at ?? d.w.here.p(12.4, 5.6, -13)], 'the eye of the rope');
    await d.wait(0.6);
    if (!d.g.save.taken['se-lint-moor']) d.fail('the lint in the eye is not taken');
  }],
  /**
   * She lifts her foot, one walks home, and from the town one goes out to the Berth: the shuttle comes in, one gets on, and it goes somewhere.
   * It has to begin down there. A Berth that is standing when it happens stays as it was until nobody can see it, and nobody can be in the town just then.
   */
  shuttle: ['running', ['#arrived', '#treadler'], async (d) => {
    if (!(await d.start('treadles.foot'))) return;
    if (!(await d.start('selvage.town', 'se-berth'))) return;
    if (!(await d.through(['selvage.berth']))) return;
    const car = () => d.g.things.all.find((e) => e.kind === 'shuttle');
    if (!car()) return d.fail('no shuttle at the Berth');
    let was = 1e9;
    await d.until(() => { const y = car()?.pos.y ?? 0, still = Math.abs(y - was) < 1e-4 && d.time > 4; was = y; return still; }, 40, 'the shuttle to come in');
    const at = car().pos.clone().setY(d.w.here.p(0, 0, 0).y);
    await d.find([at], 'the cabin');
    await d.wait(0.5);
    const lever = d.g.things.all.find((e) => e.kind === 'lever' && /^Go to/.test(e.interact?.label ?? ''));
    if (!lever?.interact.ready(d.g)) return d.fail('nothing to pull in the cabin');
    lever.interact.use(d.g);
    await d.until(() => d.w.here.id !== 'selvage.berth', 40, 'the shuttle to get somewhere');
    d.log.push(`got off at ${d.w.here.id}`);
  }],
  /** Dies on the still heddle, and wakes up somewhere with a bed in it. */
  die: ['running+ladder', ['#arrived'], async (d) => {
    d.g.cheats.god = false;
    if (!(await d.start('selvage.mooring', 'se-mooring'))) return;
    d.p.hp = 0.01;
    d.p.hit?.({ kind: 'strike', damage: 9, from: null, at: d.p.pos.clone(), dir: d.p.pos.clone().set(1, 0, 0), knock: 0 }, d.g);
    await d.until(() => d.p.move === 'dead' || d.p.hp <= 0, 3, 'dying');
    await d.until(() => d.p.hp > 0 && d.p.grounded && !d.g.moving, 25, 'coming back');
    d.log.push(`came back in ${d.w.here.id}`);
    await d.wait(1);
    await d.tap('jump');
  }],
};
for (const name of (q.get('part') ?? Object.keys(parts).join()).split(',')) {
  const [stitches, events, play] = parts[name],
    d = await drive({ stitches, events });
  try {
    await play(d);
  } catch (e) {
    d.failed.push(e.stack.split('\n').slice(0, 3).join(' | '));
  }
  d.still();
  out[name] = { failed: d.failed.length ? d.failed : 'nothing', log: d.log.slice(-6), at: d.at.toArray().map((n) => +n.toFixed(1)), seconds: +d.time.toFixed(0) };
}
return out;
