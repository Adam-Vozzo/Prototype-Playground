/**
 * The first hour's trinkets in the hands, each within ten seconds of finding it, walked with the real hero: the Magpie Pin on the way out of the
 * Heap, Tailor's Soap at the head of the Slipway's run, the Pinch of Snuff off the tray in the town.
 *
 *   node tools/underloom/shot.mjs --room thrums.heap --script tools/underloom/films/trinkets.js --film out/trinkets --size 960x540
 */
const { default: ways } = await import('/tools/underloom/ways/thrums.js'),
  d = await drive({ manual: true, god: false, stitches: '', budget: 300 }),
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

await d.start('thrums.heap');
for (let i = 0; i < 30 * 11; i++) await d.frame();
{
  const go = d.door('th-1'),
    was = p.lint;
  let t = 0,
    since = -1,
    shots = 0,
    over = false;
  void go.then(() => (over = true));
  while (!over && t < 40) {
    await new Promise((r) => setTimeout(r, 5));
    if (since < 0 && own('magpie')) (since = g.time), notes.push(`magpie worn: ${p.notions.has('magpie')}, lint ${p.lint} (was ${was})`);
    if (since >= 0 && shots < 6 && g.time - since > shots * 0.45) shots++, await snap('magpie');
    t += 0.01;
  }
  await go;
  notes.push(`out of the Heap with ${p.lint} lint, ${since < 0 ? 'never found it' : (g.time - since).toFixed(1) + ' s after the pin'}`);
}
return d.report({ notes });
