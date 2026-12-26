const log = [], pause = (ms = 0) => new Promise((r) => setTimeout(r, ms));
g.cheats.god = true;
for (const [room, sp] of [['dye.woad', 'glim'], ['thrums.landing', 'glim']]) {
  try {
    await g.go('world', room);
    g.drawing = false;
    const w = g.world;
    for (let t = 0; t < 600 && !w.idle; t++) { g.run(1 / 60); w.work(20); if (t % 10 === 0) await pause(1); }
    const site = w.sites.get(room);
    if (!site) { log.push(room + ' does not stand; at ' + w.room?.id); continue; }
    for (let t = 0; t < 100 && !site.creatures().some((c) => c.species === sp); t++) { g.run(0.05); await pause(100); }
    g.run(6);
    const n = {}; for (const c of site.creatures()) if (!c.dead) n[c.species] = (n[c.species] ?? 0) + 1;
    log.push(`${room}: ${JSON.stringify(n)} of ${JSON.stringify(site.placed.plan.life)} heads ${JSON.stringify(w.heads?.(room))}; ` + site.creatures().filter((c) => c.species === sp).map((c) => `${c.doing}${sp === 'glim' ? (c.around.pool(c.pos) ? '' : ' DRY') + ' ' + c.rig.lit.toFixed(1) : ''} @${c.pos.clone().sub(g.player.pos).toArray().map((v) => v.toFixed(0))}`).join('; '));
  } catch (e) { log.push(room + ': ' + e.message + (e.stack ?? '').split('\n').slice(1, 3).join(' ')); }
}
return JSON.stringify(log, null, 1);
