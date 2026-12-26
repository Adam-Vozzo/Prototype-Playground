/**
 * What is still true after closing the tab. The page is really reloaded between visits, and `visit` counts them.
 *
 *   node tools/underloom/shot.mjs --area sampler --visits 4 --script tools/underloom/checks/saves.js
 *
 * `failed` should say 'nothing' every time.
 */
const [{ spawn }, { takeCommission, commissionState, deliverNib }, { rest }] = await Promise.all(
  ['fauna/fauna', 'sim/commissions', 'sim/rest'].map((p) => import('/src/prototypes/underloom/' + p + '.ts')),
);
const p = g.player,
  failed = [];
const expect = (ok, what) => void (ok || failed.push(what));
const wait = async (test) => {
  for (let i = 0; i < 100 && !test(); i++) {
    g.run(0.05);
    await new Promise((r) => setTimeout(r, 20));
  }
  return test();
};
const hold = (e) => {
  e.carriedBy = p;
  p.carrying = e;
  g.run(0.1);
};
const card = (id) => ({ id, title: id, sort: 'TEST', tone: 'use', text: '' });
const read = (id) => g.bus.emit('scan', { card: card(id), first: true, target: { kind: id, name: id, tags: new Set(['creature']), pos: p.pos.clone(), id: 0 } });
const readings = () => g.save.flags['job.three-readings'] ?? 0;

if (visit === 0) {
  p.hp = 3;
  p.thread = 7;
  takeCommission(g, 'three-readings');
  read('a');
  read('a');
  expect(readings() === 1, 'the same thing counted twice');
  const nib = await spawn(g, 'nib', p.pos.clone(), { mood: 'tame', name: 'Halfpenny' });
  nib.self.temper.bold = 0.77;
  hold(nib);
  expect(g.save.arms, 'the Nib in your arms is not written down');
  // Close the slot first so the page's normal save on exit cannot overwrite the old fields.
  const { current, peek, put } = await import('/src/prototypes/underloom/game/save.ts');
  const slot = current();
  g.leave(slot);
  const old = peek(slot);
  old.body.food = 6;
  old.events['#firsttoll'] = 1;
  put(slot, old);
} else if (visit === 1) {
  expect(g.save.events['#firsttoll'] && !('food' in p), 'the old save did not load cleanly');
  expect(p.hp === 3 && p.thread === 7, `came back with ${p.hp} health, ${p.thread} thread`);
  read('a');
  expect(readings() === 1, 'the same thing counted again after a reload');
  read('b');
  expect(readings() === 2, 'a new thing did not count');
  await wait(() => p.carrying);
  expect(p.carrying?.name === 'Halfpenny' && p.carrying.self.temper.bold === 0.77, 'a different Nib in your arms: ' + p.carrying?.name);
  // Through the gate, and into Oakum's hands.
  await g.go('selvage');
  await wait(() => p.carrying);
  expect(p.carrying?.name === 'Halfpenny', 'a different Nib came through the gate: ' + p.carrying?.name);
  const nib = p.carrying;
  nib.resident = true;
  expect(!deliverNib(g) && commissionState(g, 'live-nib') === 'none', "Oakum took one of Selvage's own");
  g.run(0.1);
  expect(!g.save.arms, 'a neighbour would be made twice');
  nib.resident = false;
  expect(deliverNib(g) && commissionState(g, 'live-nib') === 'done', 'Oakum would not take a wild one');
} else if (visit === 2) {
  g.run(0.5);
  expect(!p.carrying && commissionState(g, 'live-nib') === 'done', 'the Nib was not left with Oakum');
  // A second-hand reading of the bag: picking up other lint of the same size must not lose it.
  Object.assign(g.save.flags, { 'knot.n': 3, 'knot.x': 0, 'knot.y': 0, 'knot.z': 30, 'knot.sampler': 1 });
  g.bus.emit('pickup', { kind: 'lint', at: p.pos.clone(), count: 3 });
  expect(g.save.flags['knot.n'] === 3, 'other lint of the same size lost the dropped bag');
  g.unpick();
} else {
  expect(p.hp === p.hpMax && !g.save.flags['job.three-readings'] && !g.save.arms, 'starting over left something behind');
}
return { visit, failed: failed.length ? failed : 'nothing' };
