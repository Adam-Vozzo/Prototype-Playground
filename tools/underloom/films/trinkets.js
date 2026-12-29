/**
 * The first hour's trinkets in the hands, each within ten seconds of finding it, walked with the real hero: the Magpie Pin on the way out of the
 * Heap, Tailor's Soap on the Slipway's run, the Pinch of Snuff off the tray in the town.
 *
 *   node tools/underloom/shot.mjs --room thrums.heap --script tools/underloom/films/trinkets.js --film out/trinkets --size 960x540
 */
const d = await drive({ manual: true, god: false, stitches: '', budget: 300 }),
  { p, w } = d,
  notes = [];
let n = 0;
const snap = async (why) => {
  await new Promise((r) => setTimeout(r, 60));
  g.draw();
  await window.snapshot(String(n++).padStart(2, '0') + '-' + why);
};
const own = (id) => !!g.save.notions[id];
Object.defineProperty(g.input, 'locked', { get: () => true, set() {} });
p.lent = false;
p.stitches.clear();
g.save.stitches = [];

/** Pictures `every` seconds for `long`, while `act(t)` holds the keys. */
async function reel(why, long, every, act = () => {}) {
  let due = 0;
  for (let t = 0; t < long; t += 1 / 30) {
    act(t);
    await d.frame();
    if (t >= due) (due += every), await snap(why);
  }
}

/* The Heap: over the top and down towards the door, where the pin is. */
await d.start('thrums.heap');
for (let i = 0; i < 30 * 11; i++) await d.frame();
{
  const at = d.w.here.p(0.4, 9.4, -4.7);
  p.place(at, 1.2);
  g.rigging.reset(g);
  await d.wait(0.6);
  await snap('top');
  const was = p.lint;
  await d.go([[2.2, 8.5, -3.9], [5.4, 5, -1.9], [6.4, 3.6, -1.3]]);
  d.still();
  for (let i = 0; i < 40 && !own('magpie'); i++) await d.frame();
  notes.push(`magpie worn: ${p.notions.has('magpie')}; lint ${was} on the top, ${p.lint} with the pin on`);
  // Somebody who looks down at what they have picked up.
  await reel('magpie', 2.4, 0.2, () => (g.rigging.pitch = 0.45));
  notes.push(`and 2.4 s later, standing still, ${p.lint}`);
}

/* The Slipway: over the soap and down the second plank on one's seat, under the yard. The same without it. */
g.save.flags['#snarl'] = 1;
await d.start('thrums.slipway');
p.stitches.add('running');
g.save.stitches = ['running'];
const run = async (why) => {
  p.place(d.w.here.p(-8.3, 30, -6.6), Math.PI / 2);
  g.rigging.yaw = Math.PI / 2;
  await d.wait(0.6);
  d.still();
  const from = p.pos.x;
  let top = 0;
  let slid = 0;
  const go = (t) => {
    g.input.virtual.y = 1;
    g.input.press('dash', t > 0.1 && t < 0.6);
    g.input.press('crouch', t > 0.45);
    if (p.move === 'slide') (slid += 1 / 30), (top = Math.max(top, Math.hypot(p.vel.x, p.vel.z)));
  };
  if (why) await reel(why, 2.4, 0.2, go);
  else for (let t = 0; t < 2.4; t += 1 / 30) go(t), await d.frame();
  g.input.press('crouch', false);
  d.still();
  await d.wait(1);
  return `slid ${slid.toFixed(1)} s, ${top.toFixed(1)} m/s at most, ended ${(p.pos.x - from).toFixed(1)} m on`;
};
{
  const soap = g.things.all.find((e) => e.planned === 'dy-notion-soap'),
    away = soap.pos.y;
  soap.pos.y += 30;
  notes.push('without soap: ' + (await run()));
  soap.pos.y = away;
  notes.push('over the soap: ' + (await run('soap')), `soap worn: ${p.notions.has('soap')}`);
}

/* The town: the first tray, and three swings at nothing. */
await d.start('selvage.town');
await d.wait(1);
{
  const { tray } = await import('/src/prototypes/underloom/sim/shop.ts'),
    { giveNotion } = await import('/src/prototypes/underloom/sim/notions.ts');
  notes.push('first tray: ' + tray(g, 'selvage.town').join(', ') + '; second: ' + tray(g, 'thrums.ropewalk').join(', ') + '; Narthex before the Bell: ' + tray(g, 'harness.narthex').join(', '));
  giveNotion(g, 'pinch');
  await d.wait(3.5);
  await reel('snuff', 1.6, 0.13, (t) => g.input.press('strike', t % 0.3 < 0.1));
  g.input.press('strike', false);
  notes.push(`worn: ${[...p.notions.keys()].join(', ')}`);
}
return d.report({ notes });
