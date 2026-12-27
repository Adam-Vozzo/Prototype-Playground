/**
 * Mother's Larder there and back, by the buttons: in by the casement with the ladder, the plate tried with the plain head, the Weight fetched, everything
 * broken with another head on, out through the plate; and all of it still open when the rooms are made again.
 *   node tools/underloom/shot.mjs --room moth.hall --script tools/underloom/checks/larder.js
 */
const { smash } = await import('/tools/underloom/ways/hands.js'),
  { setHead } = await import('/src/prototypes/underloom/sim/items.ts'),
  { kitOf } = await import('/src/prototypes/underloom/sim/notions.ts');
const d = await drive({ stitches: 'running+ladder', budget: 170 }),
  { p } = d,
  kit = kitOf(g),
  done = {};
p.lent = false;
kit.crooks = ['plain'];
kit.crook = p.crook = 'plain';
const china = (id) => g.save.rooms[id === 'plate' ? 'moth.hall' : 'moth.larder']?.[id] ?? 0,
  want = (what, ok) => (ok ? (done[what] = 'yes') : d.fail(what));
/** Swing at something from where one stands. */
const swing = async (x, y, z, n = 1) => {
  const at = d.w.here.p(x, y, z);
  for (let i = 0; i < n; i++) {
    d.lean(at, 0.3, false);
    await d.frame();
    d.still();
    d.press('strike');
    await d.wait(0.1);
    d.press('strike', false);
    await d.wait(0.15);
    if (i === 0) done['head for ' + z] = p.crook;
    await d.until(() => !p.attack, 2);
    await d.wait(0.15);
  }
};
await d.start('moth.hall', 'mo-8');
await d.through(['moth.larder']);
want('in by the casement', d.w.here.id === 'moth.larder');
// Nothing breaks yet.
await d.go([[7.1, 0, -4.4]]);
await swing(7.1, 1, -6.2, 2);
want('the dish holds against the plain head', china('dish') === 0);
await d.go([[4, 0, -4], [0, 0.4, -5.6]]);
await d.wait(0.6);
want('the Weight is ours', kit.crooks.includes('weight'));
setHead(g, 'plain');
await d.go([[4, 0, -4], [7.1, 0, -4.4]]);
await swing(7.1, 1, -6.2, 2);
want('the dish is open', china('dish') === 2);
want('the plain head is back on', p.crook === 'plain');
await d.wait(1.5);
await d.go([[7.17, 0, -7.6], [7.9, 0, -9.2]]);
await d.wait(0.5);
want('the lint behind it', !g.things.all.some((e) => e.name === 'mo-lint-larder' && !e.gone));
await d.go([[7.17, 0, -7.4], [7.17, 0, -4.4], [4.3, 0, -3.2]]);
await swing(3.6, 1, -1, 2);
want('the pig', china('pig') === 2);
await d.go([[-1.4, 0, 0.2]]);
await swing(-2.9, 1, -1.6, 2);
want('the egg', china('egg') === 2);
await d.go([[-1.9, 0, 6.4]]);
await swing(-3.4, 0.6, 6.2, 3);
want('the parcels', china('parcels') === 3);
await d.go([[1, 0, 8]]);
await d.through(['mo-14']);
if (d.w.here.id !== 'moth.hall') return d.fail('back in the gallery'), d.report({ done });
await d.go([[-9.7, 22, -26.4]]);
want('down', await smash(-11.9, 22.1, -24.75)(d));
want('on the floor of the hall', d.at.y < 1 && china('plate') === 2);
done['down at'] = d.at.toArray().map((n) => +n.toFixed(1)).join();
await d.go([[-9, 0, -20]]);
// All of it again, out of the save, and with nothing on but the hook.
await d.start('thrums.stair');
await d.start('moth.larder', 'mo-14');
await d.wait(1);
const left = g.things.all.filter((e) => e.kind === 'china').map((e) => e.stage);
want('all open still', left.length >= 4 && left.every((s) => s === 2));
await d.go([[7.17, 0, -4.4], [7.17, 0, -8]]);
want('through where the dish was', d.at.z < -7.4);
await d.go([[7.17, 0, -4.4], [2.3, 0, 10]]);
await d.through(['mo-14']);
await d.go([[-9.7, 22, -26.4]]);
want('down the hole', await smash(-11.9, 22.1, -24.75)(d));
want('and on', await d.walk('mo-8'));
return d.report({ done });
