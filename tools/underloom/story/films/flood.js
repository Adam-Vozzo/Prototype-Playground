// --room treadles.foot. The Treadler has let go: the water goes up to Selvage and comes back to nobody. Then Pim, from the loft, goes down the drain.
// A frame every two seconds; ?close=1 every half second. ?only=flood or drain for one of them.
const q = new URLSearchParams(location.hash.split('?')[1] ?? ''), every = q.get('close') ? 0.5 : 2, only = q.get('only') ?? '', cols = q.get('close') ? 8 : 5;
for (const f of ['#arrived', '#caught', '#provost', '#dyer', '#reader', '#left', '#right']) E[f] = 1;
for (const id of ['se-notion-first', 'se-lint-basin', 'se-lint-post']) g.save.taken[id] = 1;
F['wray.down'] = 1; F['met.pim'] = 2; g.player.lent = true;
// The town is put up while they are still talking. Here nobody talks.
const ahead = async () => { g.world.expect('selvage.town'); g.run(0.1); await settle(20000); };
// The dark between two rooms goes by the clock on the wall and not by the film's: cut short here, and what it takes is in the log.
const dark = g.ui.fade.bind(g.ui); let from = 0;
g.ui.fade = (f, s) => ((from = performance.now()), log.push(`into the dark, ${s} s each way`), dark(async () => { const t0 = performance.now(); await f(); log.push(`${g.area.room} was ready after ${Math.round(performance.now() - t0)} ms`); }, 0.02));
// ?big=1: a large picture of every frame of the sheet as well.
const seenAt = (id) => (_w, t) => { if (q.get('big')) big(`${id}-${String(t).padStart(4, '0')}`); return F['scene.' + id] && !d.on; };
const state = (when) => log.push(`${when}: in ${g.area.room} at ${g.player.pos.toArray().map((x) => x.toFixed(1))}, hero shown ${g.player.node.visible}, drained ${!!E['#drained']}, pim ${F['pim.down'] ?? 0}, triangles ${g.renderer.info.render.triangles}, draws ${g.renderer.info.render.calls}`);
if (only !== 'drain') {
  await go('treadles.foot');
  // By her ear, where the fight leaves one.
  put(...g.world.here.p(5.5, 10.5, -3).toArray(), Math.PI);
  g.run(0.1);
  state('before');
  g.done('#treadler');
  await ahead();
  F['scene.treadler.after'] = 1;
  await film('flood', null, { every, most: 60, cols, stop: seenAt('flood') });
  state('after the flood');
}
if (only !== 'flood') {
  E['#treadler'] = 1;
  await go('crown.loft');
  put(...g.world.here.p(3, 0.2, -4).toArray(), 2.6);
  g.run(0.5);
  state('before Pim');
  await ahead();
  F['pim.down'] = 1;
  await film('drain', null, { every, most: 70, cols, stop: seenAt('pim.drain') });
  state('after Pim');
  g.run(3);
  log.push('Pim in the loft: ' + g.things.all.some((e) => e.name === 'pim' && !e.gone && g.world.here.box?.containsPoint?.(e.pos)));
}
