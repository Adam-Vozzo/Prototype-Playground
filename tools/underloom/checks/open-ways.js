/**
 * A save from before the map kept the side of a door, then an actual crossing from the Carder.
 * node tools/underloom/shot.mjs --room selvage.town --script tools/underloom/checks/open-ways.js --film out/ways --size 1152x648
 */
const { knownOf, leftBehind } = await import('/src/prototypes/underloom/ui/known.ts'),
  d = await drive({ stitches: 'running+tacking', budget: 240 }),
  { p, w } = d,
  m = knownOf(g),
  report = [],
  check = (label, ok) => report.push((ok ? 'OK ' : 'FAIL ') + label),
  find = (sel) => document.querySelector(sel),
  text = () => find('.ul-map-card')?.innerText ?? '',
  press = async () => {
    if (find('.ul-map.is-in')) {
      find('.ul-map-close').click();
      await new Promise((r) => setTimeout(r, 280));
      return d.wait(0.4);
    }
    g.input.press('map');
    await d.frame();
    g.input.press('map', false);
    await d.wait(0.55);
  },
  photo = async (name) => {
    if (!window.snapshot) return;
    g.draw();
    await new Promise((r) => setTimeout(r, 430));
    g.draw();
    await window.snapshot(name);
  };
await d.wait(3);
p.stitches.clear();
p.lent = false;
p.stitches.add('running');
for (const room of ['selvage.town', 'selvage.undercroft', 'selvage.berth']) m.rooms[room] = 2;
m.doors = { 'se-berth': 3, 'se-hatch': 3, 'se-mooring': 2, 'cr-hoist': 2 };
delete m.barred;
for (const e of g.things.all) if (['se-patch-roof', 'se-spool-kettle'].includes(e.planned)) m.items[e.planned] = e.pos.toArray();
await press();
check('a blocked way says which of two stitches opens it', /Catch Stitch/i.test(text()) && /Ladder Stitch/.test(text()));
check('a find out of reach says what it wants', /need the Bell to reach a spool/i.test(text()));
await photo('01-want');
await press();
p.stitches.add('catch');
await press();
check('the right door now says it is open', /Open to you now/.test(find('[data-door="se-mooring"]')?.innerText));
check('a latch on the other side stays shut', /other side/.test(find('[data-door="cr-hoist"]')?.innerText));
check('no unvisited room names', !/Mooring Head|High Racks/.test(text()));
await photo('02-now');
find('.ul-map-cap[data-key="L"]').closest('button').click();
await d.wait(0.75);
check('door and patch both in Loose ends', /patch/.test(text()) && /Catch Stitch/.test(find('[data-door="se-mooring"]')?.innerText));
await photo('03-loose');
await press();
g.save.taken['se-patch-roof'] = 1;
m.doors['se-mooring'] = 3;
check('taking it clears the find', !leftBehind(g, 'selvage.town').some((i) => i.kind === 'patch'));
await press();
check('crossing clears the suggestion', !/Open to you now/.test(text()));
await press();

// Make the settled room, then deliver the flag to the real listeners with the player by the door.
g.save.events['#carder'] = 1;
if (!(await d.start('drifts.blowroom', 'dr-10'))) return d.report({ report });
p.place(w.here.p(-21.7, 2.1, 4.3), -Math.PI / 2);
g.rigging.reset(g);
await d.wait(2);
for (let i = 0; i < 300 && !w.sites.get('drifts.belt')?.ready; i++) {
  w.work(18);
  await d.frame();
}
const door = w.doors.get('dr-11');
delete g.save.events['#carder'];
check('no early exit before the Carder', !!door.barred('drifts.blowroom') && !!door.barred('drifts.belt'));
g.done('#carder');
// On a warm load the neighbouring room can be ready before the region title has gone.
// Notices wait their turn behind it. Time the glance from the first frame it appears.
await d.until(() => !!find('.ul-opening.is-in'), 6, 'the Belt notice');
await d.wait(0.85);
check('the wind has dropped on both sides', !door.barred('drifts.blowroom') && !door.barred('drifts.belt'));
check('one line on the screen', /Roving Belt/.test(find('.ul-opening.is-in')?.innerText));
check('the player keeps control during the glance', !g.input.blocked && !g.director?.on);
await photo('04-belt');
window.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', code: 'KeyJ' }));
check('an unbound key skips it', !find('.ul-opening.is-in') && m.changes?.['dr-11']?.shown);
await press();
check('the map remembers once after a skip', text().split('Roving Belt').length === 2 && !/The way through is open/.test(text()));
await photo('05-belt-map');
await press();
if (!door.barred('drifts.blowroom')) {
  await d.door('dr-11');
  await d.wait(0.4);
  check('crossing removes the mark', w.here.id === 'drifts.belt' && m.changes['dr-11'].visited && m.doors['dr-11'] === 3);
  await d.door('dr-11');
  check('can come back', w.here.id === 'drifts.blowroom');
}
g.done('#provost');
g.done('#reader');
g.done('#dyer');
g.done('#treadler');
const stops = Object.values(m.changes ?? {}).filter((c) => c.picture === 'shuttle');
check('one start and three more stops', stops.length === 4 && stops[0].id === 'shuttle' && stops[3].room === 'moth.moonroom');
g.done('#drained');
check('the square has one notice', m.changes?.drained?.room === 'selvage.town');
return d.report({ report });
