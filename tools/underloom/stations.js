// Run by stations.mjs: the hero stands at the first point and looks at the second, seen by the game's own camera. Three across.
const q = new URLSearchParams(location.hash.split('?')[1]), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const jobs = q.get('walk').split(';').flatMap((s) => { const [id, ...v] = s.split('@'); return v.map((c) => [id, c.split('>').map((p) => p.split(',').map(Number))]); });
const W = 640, H = 360, cols = 3, sheet = document.createElement('canvas'); sheet.width = W * cols; sheet.height = H * Math.ceil(jobs.length / cols);
const c = sheet.getContext('2d'); g.cheats.god = true;
for (let n = 0; n < 150 && !g.world?.outside; n++) { g.run(0.05); await wait(100); }
for (const [i, [id, [at, to]]] of jobs.entries()) {
  if (g.world.here?.id !== id) { void g.go('world', id, { seconds: 0 }); await wait(20); for (let n = 0; n < 1500 && (g.moving || g.world.here?.id !== id); n++) { g.run(0.05); await wait(60); } g.run(1); }
  const r = g.world.here, p = g.player, P = r.p(...at), L = r.p(...to);
  p.pos.copy(P); p.vel.set(0, 0, 0); p.yaw = Math.atan2(L.x - P.x, L.z - P.z); g.rigging.reset(g);
  g.run(0.8); p.yaw = Math.atan2(L.x - p.pos.x, L.z - p.pos.z); g.rigging.reset(g); 
  if (to[1] - at[1] > 6 || to[1] - at[1] < -3) g.rigging.pitch -= Math.max(-0.7, Math.min(0.55, Math.atan2(to[1] - at[1], Math.hypot(to[0] - at[0], to[2] - at[2])) * 0.7));
  g.run(0.3); g.draw(); g.draw();
  c.drawImage(g.renderer.domElement, (i % cols) * W, Math.floor(i / cols) * H, W, H);
  c.fillStyle = '#fff'; c.font = '14px sans-serif'; c.fillText(`${i + 1} ${id} ${at.join(',')}`, (i % cols) * W + 8, Math.floor(i / cols) * H + 18);
}
return 'SHEET ' + sheet.toDataURL('image/jpeg', 0.84) + ' ok';
