// every room in LIST: go, run a while, count, a picture or two of one of them
const { Film, V } = await import('/tools/underloom/pen.ts');
const LIST = window.__rooms ?? new URLSearchParams(location.hash.split('?')[1]).get('list').split('|').map((s) => s.split('*'));
const f = new Film(g, 480), log = [];
g.cheats.god = true;
const pause = (ms = 0) => new Promise((r) => setTimeout(r, ms));
for (const [room, sp, secs] of LIST) {
  try {
    await g.go('world', room);
    g.drawing = false;
    const w = g.world;
    for (let t = 0; t < 400 && !w.idle; t++) { g.run(1 / 60); w.work(20); if (t % 10 === 0) await pause(1); }
    const site = w.sites.get(room);
    for (let t = 0; t < 60 && !(site.creatures().some((c) => c.species === sp)); t++) { g.run(0.1); await pause(10); }
    for (let t = 0; t < (+secs || 12); t += 0.5) { g.run(0.5); if (t % 3 === 0) await pause(1); }
    const them = site.creatures().filter((c) => c.species === sp && !c.dead);
    const n = {}; for (const c of site.creatures()) n[c.species] = (n[c.species] ?? 0) + (c.dead ? 0 : 1);
    log.push(`${room}: ${JSON.stringify(n)} of ${JSON.stringify(site.placed.plan.life)}; ` + them.map((c) => `${c.doing}/${c.mode}${sp === 'glim' ? (c.around.pool(c.pos) ? '' : ' DRY') + ' ' + c.rig.lit.toFixed(1) : ''} @${c.pos.clone().sub(g.player.pos).toArray().map((v) => v.toFixed(0))}`).join('; '));
    g.drawing = true;
    const c = them.sort((a, b) => a.pos.distanceTo(g.player.pos) - b.pos.distanceTo(g.player.pos))[0];
    g.run(0.1);
    f.take(g.camera.position.clone(), g.player.pos.clone().add(V(0, 1.2, 0)), room);
    if (c) {
      const at = c.pos.clone().add(V(0, c.height * 0.5, 0));
      // From wherever nothing is in the way.
      let from = null;
      const far = Math.max(4, c.rig.size.length * 2.6);
      for (let k = 0; k < 24 && !from; k++) { const q = at.clone().add(V(Math.sin(k * 0.8) * far, 1 + (k % 3), Math.cos(k * 0.8) * far)); if (g.solids.sight(q, at)) from = q; }
      f.take(from ?? at.clone().add(V(3, 2, 3)), at, `${sp} ${c.doing}`);
    } else f.take(g.camera.position.clone(), g.player.pos.clone(), 'none');
  } catch (e) { log.push(room + ': ' + e.message + (e.stack ?? '').split('\n').slice(1, 3).join(' ')); }
}
return JSON.stringify(log, null, 1) + '\n' + f.sheet(4) + '\n';
