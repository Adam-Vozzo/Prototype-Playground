const { Film, V } = await import('/tools/underloom/pen.ts');
const f = new Film(g, 960), log = [], pause = (ms = 0) => new Promise((r) => setTimeout(r, ms));
g.cheats.god = true;
const p = g.player;
const visit = async (room, sp) => {
  await g.go('world', room);
  g.drawing = false;
  const w = g.world;
  for (let t = 0; t < 400 && !w.idle; t++) { g.run(1 / 60); w.work(20); if (t % 10 === 0) await pause(1); }
  const site = w.sites.get(room);
  for (let t = 0; t < 200 && !site.creatures().some((c) => c.species === sp); t++) { g.run(0.05); await pause(100); }
  return site.creatures().filter((c) => c.species === sp && !c.dead);
};
for (const room of ['crown.arch', 'crown.eaves', 'harness.crownstair', 'reed.dents']) {
  try {
    const ks = await visit(room, 'kite');
    if (!ks.length) { log.push(room + ': no kite'); continue; }
    const start = p.pos.clone();
    let seconds = 0, low = 99, reach = 0;
    // Would the stick ever pass where somebody could stand and jump?
    for (let k = 0; k < 240; k++) {
      g.run(0.25, () => p.pos.distanceTo(start) > 0.5 && p.place(start, 0));
      if (k % 20 === 0) await pause();
      for (const c of ks) if (c.act !== 'sleep' && !c.dead) { const st = c.rig.winder, h = g.solids.ray(st, V(0, -1, 0), 30); const y = h ? h.distance : 99; low = Math.min(low, y); if (y < 2.7) reach += 0.25; }
    }
    const k = ks.find((c) => !c.dead && c.act !== 'sleep') ?? ks[0];
    let line = `${room}: ${ks.length} kites, lowest stick ${low.toFixed(1)} m over a floor, ${reach} s of 60 in reach (${ks.map((c) => c.doing)})`;
    p.place(k.rig.winder.clone().add(V(0, -1.5, 0)), k.yaw);
    const from = p.pos.clone(), seen = [];
    let shot = 0;
    for (let n = 0; n < 500; n++) {
      g.run(0.1);
      if (n % 20 === 0) await pause();
      if (p.move !== 'pole') { line += ` OFF at ${n / 10} (${p.move})`; break; }
      if (n === 45 && shot++ < 2) { const a = k.pos.clone(), b = p.pos; const mid = a.clone().add(b).multiplyScalar(0.5); for (let q = 0; q < 16; q++) { const e = mid.clone().add(V(Math.sin(q * 0.8) * 10, -2 + (q % 3), Math.cos(q * 0.8) * 10)); if (g.solids.sight(e, mid) && g.solids.sight(e, a)) { f.take(e, mid.add(V(0, 0.8, 0)), ''); break; } } }
      const word = k.doing;
      if (seen.at(-1)?.[0] !== word || n % 50 === 0) seen.push([word, n / 10, p.pos.clone().sub(from).toArray().map((v) => +v.toFixed(0)).join(',') + ' y' + k.pos.y.toFixed(0)]);
      if (/putting/.test(word) && n > 60) break;
    }
    log.push(line + ' ' + JSON.stringify(seen));
  } catch (e) { log.push(room + ': ' + e.message + (e.stack ?? '').split('\n').slice(1, 3).join(' ')); }
}
try {
  const fl = await visit('crown.walk', 'filament');
  for (let n = 0; n < 300; n++) { g.run(0.1); const c = fl.find((c) => c.act === 'windup'); if (c) { g.run(0.3); const at = c.pos.clone(); for (let q = 0; q < 16; q++) { const e = at.clone().add(V(Math.sin(q * 0.8) * 2.6, -0.2 + (q % 3) * 0.5, Math.cos(q * 0.8) * 2.6)); if (g.solids.sight(e, at)) { f.take(e, at, ''); break; } } break; } }
  const kk = await visit('dye.kermeswall', 'kermes');
  const c = kk[0];
  f.take(c.pos.clone().add(V(-1.6, 0.6, 1)), c.pos.clone().add(V(0, 0.2, 0)), '');
} catch (e) { log.push(e.message); }
return JSON.stringify(log, null, 1) + '\n' + f.sheet(1) + '\n';
