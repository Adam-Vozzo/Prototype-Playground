/**
 * The panel at the last row, with some of the seven missing: for looking at, on a small window and on a phone. Says whether anything has to be scrolled for.
 *
 *   node tools/underloom/shot.mjs --room selvage.town --script tools/underloom/checks/last-row.js --query "there=murrey+provost+sixth&met=pim" --film out/fate/row --size 390x844 --hud
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  words = (k) => (q.get(k) ?? '').split(/[ +]/).filter(Boolean),
  d = await drive({ stitches: 'running+catch+bell+wick+plumb+unpick', events: ['#arrived', '#dyer', '#provost', '#treadler', '#reader', '#row', '#finisher'], budget: 1e6, manual: true }),
  f = g.save.flags;
for (const c of words('there')) c === 'farthing' ? g.done('#farthing') : (f[c === 'pim' ? 'pim.down' : c === 'sixth' ? 'sixth.home' : 'forgiven.' + c] = 1);
for (const c of words('met')) f['met.' + c] = 1;
await d.start('reed.hook');
await d.wait(1);
const e = g.things.all.find((o) => o.name === 'edge');
await d.find([e.pos.clone()], 'the last row', 2);
e.interact.use(g);
await d.until(() => document.querySelector('.ul-choose'), 20);
await d.wait(0.5);
await new Promise((r) => setTimeout(r, 900));
g.draw();
const name = q.get('name') ?? 'row',
  rows = document.querySelector('.ul-choose .ul-rows'),
  box = (o) => ((r) => [r.left, r.top, r.right, r.bottom].map(Math.round))(o.getBoundingClientRect());
await snapshot(name);
const out = { window: [innerWidth, innerHeight], panel: box(document.querySelector('.ul-choose')), scrolls: rows.scrollHeight - rows.clientHeight, rows: [...rows.children].map((r) => box(r)) };
if (out.scrolls > 1) {
  rows.scrollTop = 9999;
  await new Promise((r) => setTimeout(r, 200));
  await snapshot(name + '-down');
}
return out;
