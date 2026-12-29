/**
 * Waking in the Heap, with the reel overhead; and coming back for it with the Catch Stitch, from the same hollow.
 *
 *   node tools/underloom/shot.mjs --room thrums.heap --script tools/underloom/films/reel.js --film out/reel --size 960x540
 */
const { ring } = await import('/tools/underloom/ways/hands.js'),
  p = g.player,
  notes = [],
  reel = () => g.things.all.find((e) => e.planned === 'th-spool-garden' && !e.gone);
let n = 0;
const snap = async (why) => {
  g.draw();
  await window.snapshot(String(n++).padStart(2, '0') + '-' + why);
  const e = reel(),
    at = e && e.pos.clone().project(g.camera);
  notes.push(`${why}: hero ${p.pos.toArray().map((v) => v.toFixed(1))}, thread ${p.thread}/${p.threadMax}, reel ${at ? `at ${at.x.toFixed(2)}, ${at.y.toFixed(2)}${at.z > 1 ? ' behind' : ''}` : 'taken'}`);
};
for (let t = 0; t < 16; t += 1 / 30) {
  g.run(1 / 30);
  await new Promise((r) => setTimeout(r, 6));
  if (Math.abs((t % 0.8) - 0.4) < 0.017) await snap('wake-' + Math.round(t * 10));
}
const d = await drive({ manual: true, god: false, stitches: 'running+tacking+catch', budget: 200 });
await d.start('thrums.heap');
await d.wait(1);
g.save.flags['oakum.sewn'] = 2;
p.place(d.w.here.p(-3.4, 3.35, 2.8), -1.5);
g.rigging.reset(g);
await d.wait(0.5);
await snap('back');
const got = ring(-5.7, 12.4, 3.8)(d);
for (let i = 0; i < 7 && reel(); i++) (await new Promise((r) => setTimeout(r, 120)), await snap('up'));
notes.push('held: ' + (await got), 'taken: ' + !reel());
for (let i = 0; i < 6; i++) (await d.wait(0.7), await snap('after'));
return notes.join('\n');
