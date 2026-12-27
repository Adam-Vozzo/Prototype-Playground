/**
 * The dish in the net under the plumb-bob, by the buttons: it holds without the Weight, goes with it, and one falls through the Ropewalk's throat into the
 * Drowned Landing's lake without being fetched back and without losing a stitch. Then out of the water, up the ledges and round to the bucket again; the hole
 * is still there, and an ordinary step into it leads down as well.
 *   node tools/underloom/shot.mjs --blind --room thrums.ropewalk --script tools/underloom/checks/net.js
 */
const { kitOf } = await import('/src/prototypes/underloom/sim/notions.ts'),
  { smash } = await import('/tools/underloom/ways/hands.js');
const d = await drive({ stitches: 'running', events: ['arrived'], budget: 170, god: false }),
  { p } = d,
  kit = kitOf(g),
  done = {};
p.lent = false;
kit.crooks = ['plain'];
kit.crook = p.crook = 'plain';
const save = () => g.save.rooms['thrums.ropewalk']?.net ?? 0,
  want = (what, ok) => (ok ? (done[what] = 'yes') : d.fail(what)),
  drop = async () => {
    d.press('jump');
    await d.wait(0.34);
    d.press('jump', false);
    d.press('crouch');
    await d.frame();
    d.press('strike');
    await d.wait(0.1);
    d.press('strike', false);
    d.press('crouch', false);
    await d.wait(1.6);
  };
await d.start('thrums.ropewalk', 'th-hatch');
const stitches = p.hp;
await d.find([d.w.here.p(12.4, 0, 0)], 'the coils by the bucket');
await d.go([[8, -1.7, 0], [5, -1.4, 0]]);
want('one stands on it', p.grounded && Math.abs(d.at.y + 1.3) < 0.4);
await drop();
want('it holds', save() === 0 && p.grounded && d.w.here.id === 'thrums.ropewalk');
kit.crooks = ['plain', 'weight'];
await d.go([[5, -1.4, 3.4]]);
await drop();
want('beside it the net holds', save() === 0 && p.grounded);
want('through', await smash(5, -1.4, 0, true)(d));
want('it is open', save() === 2);
want('in the lake', d.w.here.id === 'thrums.landing' && p.move === 'swim');
done.at = d.at.toArray().map((n) => +n.toFixed(1)).join();
await d.wait(3);
want('not fetched back', d.w.here.id === 'thrums.landing' && !p.astray);
want('and nothing lost', p.hp === stitches);
want('the plain head is back on', p.crook === 'plain');
d.came = 'th-net';
want('out and up to the Weights', await d.through(['th-20']));
want('home to the bucket', await d.through(['th-8']));
want('in the Ropewalk', d.w.here.id === 'thrums.ropewalk');
// Out of the save, with nothing on but the hook.
await d.start('moth.larder');
await d.start('thrums.ropewalk', 'th-hatch');
await d.wait(0.5);
want('open still', g.things.all.some((e) => e.kind === 'china' && e.stage === 2));
await d.find([d.w.here.p(12.4, 0, 0)], 'the coils by the bucket');
await d.go([[8, -1.7, 0]]);
const was = p.hp;
want('one steps in and falls', await smash(5, -1.4, 0, true)(d));
await d.wait(2);
want('in the lake again', d.w.here.id === 'thrums.landing' && !p.astray && p.hp === was);
return d.report({ done });
