/**
 * The two scenes of the water (story/scenes/flood.ts), skipped at all sorts of moments, and what is left when they are over: the hero where they were and to
 * be seen, able to walk, the flags right. That the Treadler's own ending leads into the first and Pim's own words into the second. And the town in between:
 * who says what there, and whether Oakum can be got at on her shelf.
 *
 *   node tools/underloom/shot.mjs --room treadles.foot --script tools/underloom/checks/flood.js [--query "part=skip,fight,pim,dry,town,shelf"]
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  parts = (q.get('part') ?? 'skip,fight,pim,dry,town,shelf').split(/[, +]/),
  { directorOf } = await import('/src/prototypes/underloom/story/scenes.ts'),
  { fightOf } = await import('/src/prototypes/underloom/bosses/index.ts'),
  { tideOf } = await import('/src/prototypes/underloom/story/tide.ts'),
  S = g.save, E = S.events, F = S.flags, d = directorOf(g), list = [];
const want = (ok, what) => (list.push(`${ok ? 'ok  ' : 'NOT '} ${what}`), ok);
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const run = async (secs) => { for (let i = 0; i < secs * 60; i++) { g.run(1 / 60); if (i % 6 === 0) await tick(); } };
const until = async (ok, most) => { for (let t = 0; t < most; t += 0.1) { if (ok()) return true; await run(0.1); if (g.moving) await tick(20); } return ok(); };
const settle = async (ms = 20000) => { const t0 = performance.now(); while (!g.world.idle && performance.now() - t0 < ms) { g.world.work?.(16); await tick(); } };
/** Made again from nothing: whoever has been here before is known to the room. */
const anew = async (id) => { await go('selvage.cellar'); g.world.retire(id); await run(0.5); await go(id); };
const go = async (id) => { while (g.moving) await tick(20); await g.go('world', id, { quiet: true, seconds: 0.02 }); await settle(); await run(0.3); };
const flag = (name, on) => { if (on) E[name] = 1; else delete E[name]; g.bus.emit('flag', { flag: name }); };
/** Whom one is within talking distance of: from their edge, as hands.ts has it. */
const off = (e) => Math.max(0, Math.hypot(e.pos.x - g.player.pos.x, e.pos.z - g.player.pos.z) - e.radius);
const near = (e) => off(e) <= e.interact.radius && Math.abs(e.pos.y - g.player.pos.y) < 1.6;
const plain = (e) => e.textContent.replace(/[\u2018\u2019]/g, "'").trim();
/** Talk on, saying what is asked for, and take down what is said back. */
async function talking(says, most = 40) {
  const heard = [], said = new Set();
  let last = '';
  await until(() => {
    if (!g.ui.talking) return heard.length > 0;
    const now = document.querySelector('.ul-talk .ul-talk-text > *')?.textContent ?? '';
    if (now && now !== last) heard.push((last = now));
    const all = [...document.querySelectorAll('.ul-talk .ul-answer')].filter((e) => e.offsetParent);
    if (!all.length) document.querySelector('.ul-talk .ul-talk-label')?.click();
    else {
      const e = all.find((a) => says.some((s) => plain(a).includes(s) && !said.has(s) && said.add(s))) ?? all.at(-1);
      heard.push('> ' + plain(e));
      e.click();
    }
    return false;
  }, most);
  return heard;
}
const base = () => { for (const f of ['#arrived', '#caught', '#provost', '#dyer', '#reader', '#left', '#right']) E[f] = 1; F['wray.down'] = 1; F['met.pim'] = 2; F['scene.treadler.before'] = 1; g.player.lent = true; g.cheats.god = true; };
/** Before either: the river held, nobody asked. */
const fresh = async (wet) => { for (const k of ['pim.down', 'oakum.lit', 'scene.flood', 'scene.pim.drain', 'scene.treadler.after', 'heard.treadler']) delete F[k]; E['#drained'] && flag('#drained', false); flag('#treadler', wet); };
const over = (id, at) => {
  const p = g.player, t = tideOf(g);
  want(F['scene.' + id] && !d.on, `${id}: over`);
  want(p.node.visible, `${id}: the hero can be seen`);
  want(p.pos.distanceTo(at) < 3, `${id}: the hero is where they were (${p.pos.distanceTo(at).toFixed(1)} m off)`);
  want(!p.frozen && !g.input.blocked, `${id}: the hero is let go (${p.frozen}, ${g.input.blocked})`);
  want(!t || !t.held, `${id}: the town looks after its own water again`);
};
base();
const part = async (name, f) => { if (parts.includes(name)) try { await f(); } catch (e) { want(false, `${name}: broke ${e.stack}`); } };

await part('skip', async () => {
  for (const when of [0.4, 3.2, 5, 9, 14, 19]) {
    await fresh(false);
    await anew('treadles.foot');
    g.player.place(g.world.here.p(5.5, 10.5, -3), 3.14);
    flag('#treadler', true);
    F['scene.treadler.after'] = 1;
    await until(() => d.on, 5);
    const at = g.player.pos.clone();
    await run(when);
    list.push(`     flood skipped after ${when} s, in ${g.area.room}`);
    d.skip();
    await until(() => !d.on && !g.moving, 40);
    await run(0.2);
    want(g.area.room === 'treadles.foot', 'flood: back at the pedal');
    over('flood', at);
    want(!E['#drained'], 'flood: the town is wet');
  }
  for (const when of [0.4, 3, 5, 9, 15, 21, 27]) {
    await fresh(true);
    await anew('crown.loft');
    g.player.place(g.world.here.p(3, 0.2, -4), 2.6);
    await run(0.3);
    F['pim.down'] = 1;
    await until(() => d.on, 5);
    const at = g.player.pos.clone();
    await run(when);
    list.push(`     drain skipped after ${when} s, in ${g.area.room}`);
    d.skip();
    await until(() => !d.on && !g.moving, 40);
    await run(0.2);
    want(g.area.room === 'crown.loft', 'drain: back in the loft');
    over('pim.drain', at);
    want(!!E['#drained'] && !!F['oakum.lit'], 'drain: the town is dry, and Oakum lit');
    want(!g.things.all.some((e) => e.name === 'pim' && !e.gone && e.pos.distanceTo(at) < 60), 'drain: he has left the loft');
  }
});
await part('fight', async () => {
  await fresh(false);
  await anew('treadles.foot');
  await run(1);
  const f = fightOf(g);
  want(!!f, 'fight: she is there');
  f.settle();
  await until(() => g.ui.talking, 20);
  const heard = await talking([], 60);
  list.push('     ' + heard.length + ' boxes with her');
  want(await until(() => E['#treadler'] && d.on, 5), 'fight: she lets go');
  want(await until(() => g.area.room === 'selvage.town', 20), 'fight: and the town is shown');
  want(await until(() => F['scene.flood'] && !d.on && !g.moving, 60), 'fight: and back');
  want(!F['heard.treadler'], 'fight: she is still owed a word');
  want(g.area.room === 'treadles.foot' && g.player.node.visible, 'fight: beside her');
});
await part('pim', async () => {
  for (const wet of [true, false]) {
    await fresh(wet);
    for (const k of Object.keys(F)) if (k.startsWith('said.pim')) delete F[k];
    await anew('crown.loft');
    const all = g.things.all.filter((e) => e.name === 'pim'), pim = all.find((e) => !e.gone && e.interact);
    list.push('     ' + all.map((e) => `${e.kind} at ${e.pos.toArray().map((x) => x.toFixed(0))}${e.gone ? ' gone' : ''}${e.interact ? '' : ' mute'}`).join('; '));
    if (!want(!!pim, 'pim: in the loft')) continue;
    g.player.place(g.world.here.p(3, 0.2, -4), 2.6);
    pim.interact.use(g);
    const heard = await talking([wet ? "I'll talk you down" : "Why don't you climb", 'I look at my feet', 'Left foot'], 60);
    list.push(wet ? '     --- Pim, the town wet' : '     --- Pim, the town dry', ...heard.map((x) => '     ' + x));
    want(!wet || /clear the drain/.test(heard[0] ?? ''), 'pim: says first of all that he could clear the drain');
    want(!wet || /talk you down/.test(heard.find((x) => x.startsWith('>')) ?? ''), 'pim: and that is the first thing one can say');
    want(!!F['pim.down'], 'pim: he says yes');
    if (wet) want((await until(() => d.on, 3)) && (d.skip(), await until(() => !d.on && !g.moving && !!E['#drained'], 40)), 'pim: and it is played there and then');
    else { await run(1.5); want(!d.on && !E['#drained'], 'pim: and nothing is played, there is nothing to drain'); }
  }
});
await part('dry', async () => {
  await fresh(true);
  F['pim.down'] = F['oakum.lit'] = F['scene.pim.drain'] = 1;
  flag('#drained', true);
  await anew('selvage.town');
  await until(() => g.things.all.some((e) => e.name === 'pim' && !e.gone && e.interact), 12);
  const pim = g.things.all.find((e) => e.name === 'pim' && !e.gone && e.interact);
  if (!want(!!pim, 'dry: Pim is in town')) return;
  const heard = [];
  for (let i = 0; i < 4; i++) { F['met.pim'] = 2 + i; pim.interact.use(g); heard.push(...(await talking(['Does your mum', 'What is the plank'], 30))); await run(0.5); }
  list.push('     --- Pim, on the ground', ...heard.map((x) => '     ' + x));
  want(!heard.some((x) => /hanging on\.|this arm/.test(x)), 'dry: he is not hanging on to anything');
});
await part('town', async () => {
  await fresh(true);
  for (const k of Object.keys(F)) if (k.startsWith('said.')) delete F[k];
  // They have been introduced.
  for (const w of ['oakum', 'threes', 'wray', 'madder', 'quillon', 'hob']) for (const x of ['first', 'arrival', 'hello']) F[`said.${w}.${x}`] = 1;
  for (const w of ['oakum', 'threes', 'wray', 'madder']) F['met.' + w] = 2;
  await go('selvage.town');
  // Walking through, before one has talked to anybody.
  delete F['told.drain'];
  await anew('selvage.town');
  const said = [], toast = g.ui.toast;
  g.ui.toast = (t, ...x) => (said.push(String(t)), toast.call(g.ui, t, ...x));
  g.player.place(g.world.here.p(2, 0.2, 20), 3.1);
  await until(() => said.some((x) => /Pim/.test(x)), 12);
  g.ui.toast = toast;
  list.push(...said.map((x) => '     called: ' + x));
  want(said.some((x) => /drain/.test(x) && /Pim Latchet/.test(x)), 'town: somebody calls out about the drain and Pim');
  for (const name of ['oakum', 'threes', 'wray', 'madder', 'quillon', 'hob']) {
    const e = g.things.all.find((x) => x.name === name && !x.gone && x.interact);
    if (!e) { list.push(`     ${name} is not in town`); continue; }
    F['met.' + name] = 2;
    for (const round of [1, 2]) {
      for (const turn of [0, 0.7, -0.7, 1.4, -1.4, 2.4, 3.1]) {
        const a = e.yaw + turn;
        g.player.place(e.pos.clone().add({ x: Math.sin(a) * (e.radius + 0.5), y: 0.3, z: Math.cos(a) * (e.radius + 0.5) }), a + Math.PI);
        await run(0.5);
        if (near(e)) break;
      }
      if (round === 1) want(near(e), `${name}: one can stand by them (${off(e).toFixed(1)} of ${e.interact.radius.toFixed(1)} m)`);
      e.interact.use(g);
      // The Three open their shop. What they say over it counts as well, and the rest is behind Talk.
      const shop = name === 'threes' && (await until(() => document.querySelector('.ul-choose.is-shop'), 3)) ? plain(document.querySelector('.ul-shop-greeting p')) : '';
      if (name === 'threes') want(/Pim/.test(shop) && /Crown/.test(shop), `threes, ${round}: over the tray (${shop})`);
      [...document.querySelectorAll('.ul-shop-greeting button')].at(-1)?.click();
      const heard = await talking(round === 1 ? [] : ['get rid of the water'], 40);
      list.push(`     --- ${name}, ${round}`, ...heard.map((x) => '     ' + x));
      want(heard.some((x) => /Pim|Latchet/.test(x)) && heard.some((x) => /Crown/.test(x)), `${name}, ${round}: Pim, and where he is`);
      await run(0.5);
    }
  }
});
await part('shelf', async () => {
  // In at her door and up the ladder, on foot.
  const w = await drive({ stitches: 'running', events: ['#arrived', '#treadler'], budget: 1e6, gentle: true });
  if (!want(await w.start('selvage.town', 'oakum'), 'shelf: at her door')) return;
  await w.wait(1);
  const e = g.things.all.find((x) => x.name === 'oakum' && x.interact), by = [0, 1, -1, 2, -2].map((a) => e.pos.clone().add({ x: Math.sin(e.yaw + a) * (e.radius + 0.5), y: 0, z: Math.cos(e.yaw + a) * (e.radius + 0.5) }));
  want((await w.find(by, 'Oakum on her shelf', 1)) && near(e), `shelf: up to her on foot (${off(e).toFixed(1)} of ${e.interact.radius.toFixed(1)} m)`);
  if (window.snapshot) await window.snapshot('shelf');
});
return list.join('\n') + `\n${list.filter((x) => x.startsWith('NOT')).length} wrong`;
