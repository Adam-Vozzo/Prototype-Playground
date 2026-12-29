// node --test scripts/test-wildstride-pinewatch.mjs (Node 22.18+)
import assert from 'node:assert/strict';
import test from 'node:test';
import { adventure, maxHP, newSave, restore, rest } from '../src/prototypes/wildstride/game.ts';
import { journey } from '../src/prototypes/wildstride/journey.ts';
import { blueprints, clues, dayLength, nearbyClue, projects } from '../src/prototypes/wildstride/pinewatch.ts';

function start(s = newSave()) {
  const events = [];
  const g = adventure(s, (event) => events.push(event));
  const j = journey(g);
  function until(done, description, seconds) {
    for (let i = 0; i < seconds * 10 && !done(); i++) j.tick(0.1);
    assert.ok(done(), `${description} timed out at ${s.elapsed.toFixed(1)}s during ${j.status}`);
  }
  const complete = () => projects.filter((k) => s.camp.sites[k] === 2);
  return { s, g, j, events, until, complete };
}

test('ten unattended minutes establish a home, discover three stories and leave the guardian asleep', () => {
  const { s, g, j, events, complete } = start();
  const buildDays = [];
  const activities = new Set();
  const discoveries = [];
  for (let i = 0; i < 6000; i++) {
    j.tick(0.1);
    if (g.activity) activities.add(g.activity);
    if (complete().length > buildDays.length) buildDays.push(s.camp.builtOn);
    if (s.camp.found > discoveries.length) discoveries.push(s.elapsed);
  }
  assert.ok(s.built.bench && s.built.axe && s.built.hall);
  assert.deepEqual(complete(), projects);
  assert.equal(new Set(buildDays).size, projects.length, 'Finish at most one camp project per day');
  assert.equal(j.project, undefined);
  for (const action of ['build', 'rest', 'watch', 'fish', 'pet']) {
    assert.ok(activities.has(action), `Missing activity: ${action}`);
  }
  for (const task of ['shelter', 'supper', 'sky', 'foray']) {
    assert.ok(s.camp.visits[task] >= 0, `Missing visit: ${task}`);
  }
  assert.equal(s.camp.spotted, clues.length);
  assert.equal(s.camp.found, clues.length);
  for (const [i, clue] of clues.entries()) assert.ok(discoveries[i] >= clue.at, clue.title);
  assert.equal(nearbyClue(s), undefined);
  assert.ok(s.camp.fetches > 0 && s.camp.starlight >= 3);
  assert.ok(s.camp.caught > s.camp.fish, 'At least one trout became supper');
  assert.equal(maxHP(s), maxHP({ ...s, camp: { ...s.camp, starlight: 0 } }) + 1);
  assert.ok(s.camp.journal.some((entry) => entry.day === 4));
  assert.ok(s.camp.journal.length <= 20);
  const loaded = restore(JSON.stringify(s));
  assert.deepEqual(loaded.camp.journal, s.camp.journal);
  assert.deepEqual(loaded.camp.sites, s.camp.sites);
  assert.equal(maxHP(loaded), maxHP(s));
  assert.equal(s.realm, 0);
  assert.equal(g.boss, false);
  assert.ok(!s.summoned.some(Boolean) && !s.won.some(Boolean));
  assert.ok(!events.some((event) => event.command === 'death'));
});

for (const project of projects) {
  test(`${project} first changes the ranger's first day without blocking the other projects`, () => {
    const { s, j, complete } = start();
    j.prioritize(project);
    assert.equal(j.project, project);
    j.tick(dayLength - 0.1);
    assert.deepEqual(complete(), [project]);
    assert.equal(s.camp.priority, null);
    assert.equal(s.camp.builtOn, 0);
    assert.equal(s.camp.fetches > 0, project === 'den');
    assert.equal(s.camp.caught > 0, project === 'dock');
    assert.equal(s.camp.starlight > 0, project === 'lanterns');
    j.tick(600 - (dayLength - 0.1));
    assert.deepEqual(complete(), projects);
    assert.equal(s.summoned[0], false);
  });
}

test('construction survives an interruption and a save without paying for the foundation twice', () => {
  const { s, g, j, until } = start();
  j.prioritize('dock');
  until(() => j.intent?.project === 'dock', 'Carry the supplies', dayLength);
  const before = { ...s.bag };
  until(() => g.activity === 'build', 'Start work on the dock', 20);
  assert.equal(s.camp.sites.dock, 1);
  for (const [key, cost] of Object.entries(blueprints.dock.cost)) assert.equal(s.bag[key], before[key] - cost);
  const paid = { ...s.bag };
  const loaded = start(restore(JSON.stringify(s)));
  assert.equal(loaded.j.project, 'dock');
  assert.equal(loaded.s.camp.sites.dock, 1);
  loaded.until(() => loaded.g.activity === 'build', 'Resume the unfinished dock', dayLength);
  loaded.j.options().down.run();
  assert.equal(loaded.g.activity, null);
  assert.equal(loaded.j.intent.kind, 'fire');
  assert.equal(loaded.s.camp.sites.dock, 1);
  loaded.until(() => loaded.s.camp.sites.dock === 2, 'Finish the interrupted dock', dayLength);
  assert.equal(loaded.s.camp.priority, null);
  assert.equal(loaded.s.bag.wood, paid.wood);
  assert.equal(loaded.s.bag.stone, paid.stone);
  assert.deepEqual(loaded.complete(), ['dock']);
});

test('an order placed after a build waits until the next day, including across a reload', () => {
  const { s, j, until } = start();
  j.prioritize('lanterns');
  until(() => s.camp.sites.lanterns === 2, 'Light the trail', dayLength);
  j.prioritize('dock');
  const loaded = start(restore(JSON.stringify(s)));
  assert.equal(loaded.j.project, 'dock');
  loaded.j.tick(dayLength - s.elapsed - 0.1);
  assert.deepEqual(loaded.s.camp.sites, { den: 0, lanterns: 2, dock: 0 });
  loaded.until(() => loaded.s.camp.sites.dock === 2, 'Build the dock on day two', dayLength);
  assert.equal(loaded.s.camp.builtOn, 1);
  assert.equal(loaded.s.camp.sites.den, 0);
});

test('saves from before the camp update retain progress and can start a project', () => {
  const original = newSave();
  original.elapsed = 5 * dayLength;
  original.day = 6;
  original.built.bench = original.built.axe = true;
  original.bag.wood = original.bag.stone = 9;
  delete original.camp;
  const { s, j, until } = start(restore(JSON.stringify(original)));
  assert.deepEqual(s.camp, newSave().camp);
  assert.deepEqual(s.bag, original.bag);
  assert.deepEqual(s.built, original.built);
  assert.equal(s.day, 6);
  j.prioritize('den');
  until(() => s.camp.sites.den === 2, 'Build a den on an existing save', dayLength);
  assert.equal(s.camp.builtOn, 5);
});

test('a clue can be followed early, interrupted, then rediscovered after a reload', () => {
  const { s, g, j, until, events } = start();
  assert.equal(nearbyClue(s), undefined);
  until(() => s.camp.spotted === 1, 'Notice the tracks', clues[0].at + 1);
  assert.equal(events.filter((e) => e.text === clues[0].title).length, 1);
  assert.equal(j.options().left.kind, 'clue');
  j.options().left.run();
  assert.equal(j.intent.task, 'clue');
  until(() => g.activity === 'pet', 'Meet the pup', 15);
  j.options().down.run();
  assert.equal(g.activity, null);
  assert.equal(s.camp.found, 0);
  const loaded = start(restore(JSON.stringify(s)));
  assert.equal(nearbyClue(loaded.s), clues[0]);
  loaded.j.followClue();
  loaded.until(() => loaded.s.camp.found === 1, 'Meet the pup again', 15);
  assert.equal(loaded.s.camp.spotted, 1);
  assert.equal(nearbyClue(loaded.s), undefined);
  assert.ok(!loaded.events.some((event) => event.text === clues[0].title));
  assert.ok(loaded.s.camp.journal.some((entry) => entry.text.includes('Moss')));
});

test('an unfinished fishing trip can be redirected without awarding the catch', () => {
  const { s, g, j, until } = start();
  j.prioritize('dock');
  until(() => g.activity === 'fish' && g.progress > 0.25, 'Start ice fishing', dayLength);
  const caught = s.camp.caught;
  j.options().down.run();
  assert.equal(g.activity, null);
  assert.equal(g.progress, 0);
  until(() => g.activity === 'rest', 'Walk home', 10);
  assert.equal(s.camp.caught, caught);
  j.visitSite('dock');
  until(() => s.camp.caught > caught, 'Fish at the completed dock', 25);
  assert.equal(s.camp.caught, caught + 1);
});

test('changing the project during construction preserves the work and follows the new choice', () => {
  const { s, g, j, until, complete } = start();
  j.prioritize('dock');
  until(() => g.activity === 'build' && g.progress > 0.25, 'Start assembling the dock', dayLength);
  j.prioritize('lanterns');
  assert.equal(s.camp.sites.dock, 1);
  assert.equal(g.activity, null);
  assert.equal(j.project, 'lanterns');
  until(() => complete().length > 0, 'Finish a new project', dayLength * 2);
  assert.deepEqual(complete(), ['lanterns']);
  assert.equal(s.camp.sites.dock, 1);
  j.prioritize('dock');
  until(() => s.camp.sites.dock === 2, 'Complete the dock later', dayLength * 2);
  assert.equal(s.camp.priority, null);
});

test('waking at camp starts a new day for weather and queued projects', () => {
  const { s, g, j, until } = start();
  until(() => s.camp.sites.den === 2, 'Finish the first den', dayLength);
  j.prioritize('dock');
  rest(g);
  assert.equal(s.day, 2);
  assert.equal(s.elapsed, dayLength);
  until(() => s.camp.sites.dock === 2, 'Build the dock after waking', dayLength - 0.1);
  assert.equal(s.camp.builtOn, 1);
});
