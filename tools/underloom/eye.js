// Run by eye.mjs, which says what it is for. Body of an async (g, T) => {...}.
const q = new URLSearchParams(location.hash.split('?')[1]),
  W = +(q.get('wide') ?? 640),
  H = (W * 9) / 16,
  p = g.player,
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  views = q.get('tour').split(';').flatMap((row) => {
    const [name, ...v] = row.split('|');
    return v.map((x) => [name.trim(), x.trim()]);
  }),
  cols = Math.min(+(q.get('across') ?? 3), views.length),
  sheet = document.createElement('canvas'),
  c = sheet.getContext('2d'),
  notes = [];
for (const e of (q.get('events') ?? '').split(',').filter(Boolean)) g.done(e);
g.ui.overlay = undefined;
g.god = true;
sheet.width = W * cols;
sheet.height = H * Math.ceil(views.length / cols);
// The far view is built between frames.
for (let n = 0; n < 100 && !g.world?.outside; n++) g.run(0.05), await wait(60);
let last = '';
for (const [i, [name, v]] of views.entries()) {
  const [id, at] = name.split(':');
  if (last !== name) {
    void g.go('world', at ? `${id}:${at}` : id, { seconds: 0 });
    await wait(20);
    for (let n = 0; n < 400 && (g.moving || g.world.here?.id !== id); n++) g.run(0.05), await wait(40);
    last = name;
  }
  p.hp = p.hpMax;
  const r = g.world.here,
    at0 = r.p(0, 0, 0),
    P = (s) => r.p(...s.split(',').map(Number)),
    own = (o) => o.clone().sub(at0).toArray().map((n) => n.toFixed(1));
  if (v === 'door') g.run(1.4), await wait(300), g.run(0.6);
  else {
    const [a, b] = v.split('>'),
      to = P(b),
      e = g.camera.position;
    p.pos.copy(P(a));
    p.vel.set(0, 0, 0);
    p.yaw = Math.atan2(to.x - p.pos.x, to.z - p.pos.z);
    for (let n = 0; n < 50; n++) {
      g.rigging.yaw = Math.atan2(to.x - e.x, to.z - e.z);
      g.rigging.pitch = -Math.atan2(to.y - e.y, Math.hypot(to.x - e.x, to.z - e.z));
      g.run(1 / 30);
    }
    await wait(200);
    g.run(1 / 30);
  }
  g.draw();
  const [x, y] = [(i % cols) * W, Math.floor(i / cols) * H];
  c.drawImage(g.renderer.domElement, x, y, W, H);
  c.fillStyle = '#fff';
  c.font = '14px sans-serif';
  c.fillText(`${name} ${v}`, x + 8, y + 18);
  notes.push(`${name} ${v}: hero ${own(p.pos)}, eye ${own(g.camera.position)}`);
}
return 'SHEET ' + sheet.toDataURL('image/jpeg', 0.88) + '\n' + notes.join('\n');
