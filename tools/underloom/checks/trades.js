/** Where the money used to be. Approach the new finds with the real hero.
 * node tools/underloom/shot.mjs --blind --room roll.outer --script tools/underloom/checks/trades.js --query budget=1000
 */
const { kitOf } = await import('/src/prototypes/underloom/sim/notions.ts');
// First visit with the mill still turning, then the walk back after the water falls.
const d = await drive({ stitches: 'running+ladder+plumb+catch+bell+tacking+bias+weight+unpick+toll+wick', budget: 1000 }),
  { p, w } = d, kit = kitOf(g), times = {},
  at = (...a) => w.here.p(...a),
  has = id => !!g.save.taken[id],
  mark = key => g.save.rooms[w.here.id]?.[key] ?? 0,
  see = id => g.things.all.some(o => !o.gone && o.planned === id),
  expect = (test, why) => test || d.fail(why),
  burn = async () => { if (!p.flame) await d.tap('wick', 0.18); await d.wait(0.25); },
  go = async (room, place, action) => {
    d.still();
    if (!(await d.start(room, place))) return;
    await d.wait(0.3);
    const t = d.time;
    await action();
    times[room + ' ' + place] = [+(d.time - t).toFixed(2), p.move, d.at.toArray().map(n => +n.toFixed(1))];
    d.still();
  };
const path = async name => {
  const id = w.here.id;
  const ways = (await import('/tools/underloom/ways/' + id.split('.')[0] + '.js')).default;
  return d.go(ways[id]['>' + name]);
};
const hit = async a => {
  d.lean(at(...a), 0.3, false);
  await d.frame();
  d.still();
  await d.tap('strike', 0.1);
  await d.until(() => !p.attack, 2);
  await d.wait(0.3);
};
const smash = async (key, a) => {
  kit.crook = p.crook = 'plain';
  kit.crooks = ['plain'];
  await hit(a);
  expect(!mark(key), 'the plain head broke ' + key);
  kit.crooks.push('weight');
  await hit(a);
  expect(mark(key) === 1, 'no crack in ' + key);
  await hit(a);
  expect(mark(key) === 2, 'not broken ' + key);
};

await go('roll.galleries', [21, 16.1, -9.4], async () => {
  await d.go([[27, 16, -9.6], [27, 16, -12]]);
  await d.wait(0.45);
  expect(has('ro-page-outer'), 'no docket');
  await d.go([[27, 16, -9.6], [21, 16, -9.4]]);
});
await go('cards.stormdoor', [1, 0.1, -14.5], async () => {
  await path('silver');
  expect(!mark('dry'), 'dry glass without Lampwick');
  await burn();
  await d.wait(1);
  expect(mark('dry'), 'still misted');
  await d.go([[-3, 0, -8, 'drop']]);
});
await go('drifts.drums', 'dr-7', async () => {
  await path('waste-belt');
  await d.go([[12.1, 15.8, 1.4], [12, 15.8, 15.8], [12, 14, 22.4, 'jump sprint']]);
  await d.walk('dr-7', 'walk');
});
await go('treadles.underbeam', [-10.02, 7.38, 7.91], async () => {
  expect(!see('tr-page-lamps'), 'book outside its plate');
  await smash('supper', [-8.99, 8.44, 7.91]);
  await d.go([[-8.6, 7.7, 7.91, 'jump']]);
  await d.wait(0.45);
  expect(has('tr-page-lamps'), 'no lamp book');
  await d.go([[-10.79, 7.2, 7.91]]);
});
await go('treadles.underbeam', [-8.6, 7.32, 4.68], async () => {
  expect(!has('tr-lint-2'), 'the plate gave away the wages');
  await d.tap('use', 0.8);
  await d.wait(0.5);
  await d.tap('use', 1.75);
  await d.wait(0.7);
  if (!has('tr-lint-2')) await d.go([[-8.6, 7.06, 4.77]]);
  expect(has('tr-lint-2') && mark('unsewn'), 'unpaid on the beach');
});
await go('harness.crownstair', [3.6, 40.5, -10.36], async () => {
  await d.tap('use', 0.5);
  expect(mark('pim-line'), 'Pim kept the line');
  d.press('crouch');
  await d.until(() => { d.lean(at(3.6, 24, -8.3)); return d.at.y < 29; }, 4);
  d.still();
  await d.wait(0.6);
  await d.go([[3.6, 24, -8.18], [3.6, 40.68, -9.36, 'climb'], [3.6, 40.4, -11.54]]);
});
await go('creel.windgap', 'cr-7', async () => {
  await path('rack-nine');
  expect(d.at.y > 44, 'short of the thread');
  expect(d.things('cr-ninth-pull').length, 'the red thread is out of reach');
  await d.tap('use', 0.35);
  await d.wait(2.12);
  await d.go([[8.6, 40.4, 9.2, 'drop']]);
});
await go('crown.loft', [6.4, 0.15, 7.72], async () => {
  p.stitches.delete('unpick');
  await d.tap('use', 0.78);
  expect(!has('kr-page-eaves'), 'took the book without Unpick');
  p.stitches.add('unpick');
  await d.wait(0.25);
  await d.tap('use', 0.8);
  await d.wait(0.5);
  await d.tap('use', 1.75);
  await d.wait(0.5);
  expect(has('kr-page-eaves'), 'no Riggers’ Book');
});
await go('cards.canyon', 'ca-1', async () => {
  await path('short-card');
  expect(d.at.y > 30 && d.at.z < -13, 'missed the short card');
  // At the back edge even the tip of the swinging middle leaf misses the line of sight.
  const eye = at(30, 32.68, -15.57), aim = at(-32.7, 27.56, -19.46).sub(eye).normalize();
  const obstruction = g.solids.ray(eye, aim, 61);
  if (obstruction) d.fail('paper in the way at ' + d.own(eye.addScaledVector(aim, obstruction.distance)).toArray().map(n => +n.toFixed(2)));
  await d.go([[30, 0, -9.8, 'glide']]);
});
await go('moth.firstfold', [-10, 21.65, -15.2], async () => {
  await path('two-lights');
  await d.wait(0.6);
  expect(d.at.y > 12 && d.at.x < -11, 'missed the button');
});
await go('dye.dryingloft', [-11.94, 14.12, -20.92], async () => {
  await d.tap('use', 0.43);
  await d.wait(0.84);
  expect(mark('drawn'), 'did not pull the tie');
  await d.go([[-10.92, 14, -19.95], [2, 0, -19.8, 'jump sprint glide'], [2.6, 0, -21.81]]);
});
await go('drifts.drums', 'dr-warm', async () => {
  await d.go([[-11.25, 0.1, 6]]);
  await burn();
  await d.tap('use', 0.28);
  expect(mark('hitch'), 'wax still on');
  await d.go([[-9.98, 9, 6, 'climb'], [-7.53, 8, 6.5]]);
  await d.go([[-8, 8, 5.78], [-11.5, 0.1, 5.15, 'drop']]);
});
await go('drifts.sortingloft', [7.85, 0.07, -2.7], () => smash('last', [9.35, 1, -2.7]));
g.done('#carder');
g.done('#treadler');
for (const [room, id] of [['roll.galleries', 'ro-page-outer'], ['treadles.underbeam', 'tr-page-lamps'], ['crown.loft', 'kr-page-eaves']]) {
  await go(room, undefined, async () => expect(has(id) && !see(id), 'already taken ' + id));
}
await go('drifts.drums', [4.4, 14.7, -9.3], async () => {
  expect(mark('hitch'), 'the wax came back');
  const ways = (await import('/tools/underloom/ways/drifts.js')).default;
  await d.go(ways['drifts.drums']['>waste-belt'].slice(1));
  await d.go([[12.08, 15.76, 2]]);
  const hp = p.hp;
  await d.wait(1.6);
  expect(d.at.z > 5, 'standing still on the belt');
  await d.go([[12, 15.8, 15.8], [12, 14, 22.4, 'jump sprint']]);
  expect(p.hp === hp, 'the landing took a stitch');
  await d.go([[12, 14.72, 19.46], [12, 15.76, 17.4, 'jump sprint'], [12, 15.76, 11, 'sprint']]);
});
await go('drifts.drums', [12, 15.81, 16.2], async () => {
  const hp = p.hp;
  await d.go([[11.96, 14, 21.6, 'drop']]);
  await d.wait(0.4);
  expect(p.hp === hp, 'missed the end of the belt');
});
await go('harness.crownstair', [3.6, 24.1, -7.9], async () => {
  expect(mark('pim-line'), 'line rolled up');
  await d.go([[3.6, 40.6, -9.36, 'climb'], [3.6, 40.4, -11.3]]);
});
await go('cards.stormdoor', [-3.2, 11.2, -11.8], async () => expect(mark('dry'), 'the glass misted over again'));
await go('drifts.sortingloft', [8, 0.12, -2], async () => expect(mark('last') === 2, 'jar resealed'));
return d.report({ times });
