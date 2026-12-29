/**
 * The pay hatch between the Counting House and the Turning Stair, by the buttons: the plate holds without the Weight, breaks with it from the office,
 * the last wages come in sight and are taken once, one walks through and back, and it is all still so when the rooms are made again.
 *   node tools/underloom/shot.mjs --blind --room creel.counting --script tools/underloom/checks/hatch.js
 * From the stair's side, in a save where that lint was taken long ago from its old shelf in the Low Racks:
 *   node tools/underloom/shot.mjs --blind --room thrums.fringe --script tools/underloom/checks/hatch.js --query from=stair
 */
const { setHead } = await import('/src/prototypes/underloom/sim/items.ts'),
  { kitOf } = await import('/src/prototypes/underloom/sim/notions.ts');
const d = await drive({ stitches: 'running', budget: 170 }),
  { p } = d,
  kit = kitOf(g),
  done = {};
p.lent = false;
kit.crooks = ['plain'];
kit.crook = p.crook = 'plain';
const save = () => g.save.rooms['creel.counting']?.plate ?? 0,
  lint = () => g.things.all.find((e) => e.planned === 'cr-lint-1' && !e.gone),
  want = (what, ok) => (ok ? (done[what] = 'yes') : d.fail(what));
const swing = async (x, y, z, n) => {
  const at = d.w.here.p(x, y, z);
  for (let i = 0; i < n; i++) {
    d.lean(at, 0.3, false);
    await d.frame();
    d.still();
    d.press('strike');
    await d.wait(0.1);
    d.press('strike', false);
    await d.until(() => !p.attack, 2);
    await d.wait(0.2);
  }
};
if (new URLSearchParams(location.hash.split('?')[1]).get('from') !== 'stair') {
  await d.start('creel.counting', 'cr-2');
  await d.go([[1.5, 0, 7.4]]);
  await swing(1.5, 1, 9.1, 2);
  want('it holds', save() === 0 && !lint());
  kit.crooks = ['plain', 'weight'];
  await swing(1.5, 1, 9.1, 1);
  want('cracked', save() === 1 && !lint());
  await swing(1.5, 1, 9.1, 1);
  want('open', save() === 2);
  want('the plain head is back on', p.crook === 'plain');
  await d.wait(0.8);
  want('the wages are in sight', !!lint());
  const had = g.save.lint ?? 0;
  await d.go([[1.5, 0, 9.2], [1.5, 0, 11.4], [0.58, 0, 11.27]]);
  await d.wait(0.6);
  want('and taken', !lint() && !!g.save.taken['cr-lint-1']);
  done.lint = `${had} -> ${g.save.lint}`;
  await d.go([[1.5, 0, 11.4]]);
  await d.through(['cr-pay']);
  want('out at the foot of the stair', d.w.here.id === 'creel.turning');
  await d.go([[5.5, 0, -8], [8, 0, -2]]);
  await d.go([[5.5, 0, -8], [5.5, 0, -12.4]]);
  await d.through(['cr-pay']);
  want('and back', d.w.here.id === 'creel.counting');
  await d.go([[1.5, 0, 11.4], [1.5, 0, 7]]);
  want('in the office', d.at.z < 8);
  await d.start('thrums.stair');
  await d.start('creel.counting', 'cr-2');
  await d.wait(0.5);
  want('open still, and nothing in it', save() === 2 && g.things.all.some((e) => e.kind === 'china' && e.stage === 2) && !lint());
  await d.go([[1.5, 0, 7.4], [1.5, 0, 11.4]]);
  await d.through(['cr-pay']);
  want('through again', d.w.here.id === 'creel.turning');
} else {
  // From the other side; and the lint is long gone.
  g.save.taken['cr-lint-1'] = 1;
  kit.crooks = ['plain', 'weight'];
  await d.start('creel.turning', 'cr-3');
  await d.go([[8, 0, -2], [5.5, 0, -8], [5.5, 0, -12.4]]);
  await d.through(['cr-pay']);
  await d.go([[1.5, 0, 11.2]]);
  want('whole from behind', save() === 0 && g.things.all.some((e) => e.kind === 'china' && e.stage === 0));
  await swing(1.5, 1, 9.1, 2);
  want('open from behind', save() === 2);
  await d.wait(0.8);
  want('nothing to be had twice', !lint());
  await d.go([[1.5, 0, 10.4], [1.5, 0, 7]]);
  want('into the office', d.w.here.id === 'creel.counting' && d.at.z < 8);
  want('and out', await d.walk('cr-2'));
}
return d.report({ done });
