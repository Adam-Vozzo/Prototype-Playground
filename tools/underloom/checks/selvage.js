/**
 * What the town does besides being walked through (that is checks/through.js with rooms=selvage, and tools/underloom/ways/selvage.js).
 *
 *   node tools/underloom/shot.mjs --room selvage.town --script tools/underloom/checks/selvage.js --query "part=arrive,pump"
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  out = {},
  town = 'selvage.town',
  has = (d, flag) => !!(d.g.save.events?.[flag] || d.g.save.flags[flag]);
/** Along the stage to beside it, and straight in over the doorstep. */
const board = async (d, car) => {
  await d.go([[-3, 0, -6.9]]);
  await d.reach(car.pos.clone().setY(car.pos.y - 1), '', null, { near: 0.35, auto: false, most: 6 });
};
const parts = {
  /** In under the arch, and a loose thread goes past. */
  arrive: ['running', [], async (d) => {
    if (!(await d.start(town, 'start'))) return;
    await d.go([[-12, 0, 12.6], [-7, 0, 12]]);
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
    // She has something to say about it. Heard out, or whatever comes next begins in the middle of her talk.
    // (With --hud off nothing on the screen can have the keys, and she would go on talking for ever: so it is clicked, and the last answer is always the way out.)
    const leave = () => document.querySelector('.ul-talk .ul-talk-choices:not([hidden]) .ul-answer:last-child, .ul-talk:not(:has(.ul-answer)) .ul-talk-label')?.click();
    d.each.push(leave);
    await d.until(() => !d.g.ui.busy, 40, 'Oakum to finish');
    d.each.splice(d.each.indexOf(leave), 1);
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
  /** The lint in the eye of the rope. There is no floor in the eye: one walks out to the end of the rope and off it, through the lint and into the net. */
  below: ['running', ['#arrived'], async (d) => {
    if (!(await d.start('selvage.undercroft', 'se-hatch'))) return;
    const lint = d.g.things.all.find((e) => e.planned === 'se-lint-moor')?.pos.clone();
    if (!lint) return d.fail('no lint in the eye');
    if (!(await d.find([d.w.here.p(13.4, 14.6, -6)], 'the end of the rope'))) return;
    await d.reach(lint.clone().setY(lint.y - 1.9), '', null, { near: 0.3, auto: false, most: 4 });
    if (!(await d.until(() => d.g.save.taken['se-lint-moor'], 4, 'the lint in the eye'))) return;
    if (!(await d.until(() => d.p.grounded, 8, 'something to land on'))) return;
    if (d.at.y < 5) d.fail(`the net has not caught anybody: ${d.at.y.toFixed(1)}`);
  }],
  /**
   * The Provost gives up the first stay. From the town one goes out to the Berth and takes the shuttle.
   */
  shuttle: ['running', ['#arrived', '#provost'], async (d) => {
    if (!(await d.start('harness.court'))) return;
    if (!(await d.start('selvage.town', 'se-berth'))) return;
    if (!(await d.through(['selvage.berth']))) return;
    const car = () => d.g.things.all.find((e) => e.kind === 'shuttle');
    if (!car()) return d.fail('no shuttle at the Berth');
    let was = 1e9;
    await d.until(() => { const y = car()?.pos.y ?? 0, still = Math.abs(y - was) < 1e-4 && d.time > 4; was = y; return still; }, 40, 'the shuttle to come in');
    await d.find([d.w.here.p(-3, 0, -6.9)], 'the stage');
    await board(d, car());
    await d.wait(0.5);
    const lever = d.g.things.all.find((e) => e.kind === 'lever' && /^Go to/.test(e.interact?.label ?? ''));
    if (!lever?.interact.ready(d.g)) return d.fail('nothing to pull in the cabin');
    if (!d.g.save.map?.changes?.shuttle) d.fail('no notice when the first stay came free');
    if (!d.g.save.events['#reader'] && !d.g.save.events['#dyer'] && !d.g.save.events['#treadler']) {
      const dial = d.g.things.all.find((e) => e.kind === 'lever' && /^Turn the dial/.test(e.interact?.label ?? ''));
      const first = lever.interact.label;
      dial.interact.use(d.g);
      const second = lever.interact.label;
      dial.interact.use(d.g);
      if (first !== lever.interact.label || ![first, second].some((l) => l.endsWith('Fringe')) ||
          ![first, second].some((l) => l.endsWith('Mooring Head'))) d.fail('wrong first two stops: ' + [first, second]);
    }
    lever.interact.use(d.g);
    await d.until(() => d.w.here.id !== 'selvage.berth', 150, 'the shuttle to get somewhere');
    d.log.push(`got off at ${d.w.here.id}`);
  }],
  /** Down the Mooring the way the rings go up: off a deck to the second nest, to the first, to the deck below. Every leap is one a person makes without a line. */
  down: ['running', ['#arrived'], async (d) => {
    const decks = [0, 17, 35, 53, 71, 88];
    if (!(await d.start('selvage.mooring', [7.2, 88.2, 3.6]))) return;
    for (let i = 4; i >= 0; i--) {
      const y = decks[i],
        s = decks[i + 1] - y;
      for (const to of [[11.5, y + 0.66 * s - 1.7, 4.6], [11.5, y + 0.28 * s - 1.7, -2.6], [7.4, y, -1.2]]) {
        await d.go([[...to, 'jump']]);
        await d.wait(0.3);
        if (Math.abs(d.at.y - to[1]) > 1) return d.fail(`meant to come down at ${to.map((n) => n.toFixed(1))}`);
      }
      // Round to where the next one is seen from.
      await d.go([[7.2, y, 3.6]]);
    }
    d.log.push('down by fifteen leaps');
  }],
  /** Out to every one of its stops, and back from each by the bell on the post: by foot, and with the button. */
  back: ['running', ['#arrived', '#provost', '#reader', '#dyer', '#treadler'], async (d) => {
    if (!(await d.start('treadles.foot'))) return;
    if (!(await d.start('selvage.berth', 'se-berth'))) return;
    const car = () => d.g.things.all.find((e) => e.kind === 'shuttle'),
      lever = (say) => d.g.things.all.find((e) => e.kind === 'lever' && say.test(e.interact?.label ?? '')),
      near = (at, off) => d.reach(at.clone().add(d.p.pos.clone().sub(at).setY(0).setLength(off)), '', null, { near: 0.3, auto: false, most: 6 }),
      names = ['the Fringe', 'the Counting House', 'the Mixing Floor', 'the Moon Room', 'the Mooring Head'],
      stops = ['thrums.fringe', 'creel.counting', 'dye.mixing', 'moth.moonroom', 'harness.moorhead'];
    for (const to of stops) {
      // The far end now runs across the picture. A steady z there is still a moving car.
      if (!(await d.until(() => car() && Math.abs(d.own(car().pos).z + 6.9) < 0.005 && lever(/^Go to/), 40, 'the shuttle at the stage'))) return;
      await d.wait(0.5);
      await board(d, car());
      if (!lever(/^Go to/).interact.ready(d.g)) return d.fail(`nothing to pull in the cabin, for ${to}`);
      // It turns the dial by itself to the next one. Whoever rode before may have left it somewhere else.
      for (let i = 0; i < 5 && !lever(/^Go to/).interact.label.endsWith(names[stops.indexOf(to)]); i++) {
        await near(lever(/^Turn/).pos, 0.6);
        await d.tap('use');
        await d.wait(0.3);
      }
      await near(lever(/^Go to/).pos, 0.6);
      await d.tap('use');
      if (!(await d.until(() => d.w.here.id !== 'selvage.berth' && !d.g.moving && !d.g.director?.on, 150, `the shuttle to get to ${to}`))) return;
      if (d.w.here.id !== to) return d.fail(`meant to get to ${to} and got to ${d.w.here.id}`);
      await d.wait(1);
      const post = d.g.things.all.find((e) => e.kind === 'bell-pull' && e.interact?.label.includes('shuttle'));
      if (!post) return d.fail(`no post in ${to}`);
      const far = Math.hypot(post.pos.x - d.p.pos.x, post.pos.z - d.p.pos.z),
        drop = Math.abs(post.pos.y - d.p.pos.y);
      if (far > 3.2 || drop > 0.4) d.fail(`${to}: the post is ${far.toFixed(1)} m off, ${drop.toFixed(1)} m up or down`);
      await near(post.pos, 1);
      await d.tap('use');
      if (!(await d.until(() => d.w.here.id === 'selvage.berth' && !d.g.moving && !d.g.director?.on, 40, `the bell in ${to} to bring one back`))) return;
      d.log.push(`${to}: ${far.toFixed(1)} m from the post, and back`);
    }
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
