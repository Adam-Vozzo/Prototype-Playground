/**
 * What a player sees of a room, through the game's own camera and unposed: standing in the door, a third and two thirds of the way across it, and over
 * the shoulder from the way out. Run by album.mjs, which makes the sheets. `stops`: room:in>out, or only room or room:in; `>` picks the farthest door.
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  stops = q.get('stops').split(','),
  d = await drive({ stitches: q.get('stitches') ?? 'running', events: (q.get('events') ?? '').split('+').filter(Boolean), budget: 3000 }),
  { p, w } = d,
  out = [];
const small = document.createElement('canvas'),
  c = small.getContext('2d', { willReadFrequently: true });
/** Dark, middle, bright, and how much colour: as the art research counts them. */
function measure(img) {
  small.width = 320;
  small.height = 180;
  c.drawImage(img, 0, 0, 320, 180);
  const px = c.getImageData(0, 0, 320, 180).data,
    l = [],
    s = [];
  let hot = 0;
  for (let i = 0; i < px.length; i += 4) {
    const [r, g, b] = [px[i], px[i + 1], px[i + 2]],
      hi = Math.max(r, g, b),
      sat = hi ? (hi - Math.min(r, g, b)) / hi : 0,
      y = 0.299 * r + 0.587 * g + 0.114 * b;
    l.push(y);
    s.push(sat);
    if (sat > 0.5 && y > 40) hot++;
  }
  l.sort((a, b) => a - b);
  s.sort((a, b) => a - b);
  const at = (k) => Math.round(l[Math.floor(l.length * k)]);
  return `L ${at(0.02)}/${at(0.5)}/${at(0.98)}  sat ${s[s.length >> 1].toFixed(2)}  hot ${((hot / l.length) * 100).toFixed(0)}%`;
}
async function picture(room, name) {
  g.draw();
  const el = g.renderer.domElement,
    url = el.toDataURL('image/jpeg', 0.92),
    at = p.pos.clone().sub(w.here.p(0, 0, 0));
  const note = `${measure(el)}  at ${at.toArray().map((v) => v.toFixed(1)).join(',')}`;
  out.push({ room, name, note, url });
}
async function stand(at, yaw, secs = 0.7) {
  // A scene keeps the camera to itself; what is wanted here is the room.
  for (let i = 0; i < 30 && g.director?.on; i++) {
    g.director.skip();
    await d.wait(0.4);
  }
  p.place(at, yaw);
  g.rigging.reset(g);
  await d.wait(secs);
}
for (const stop of stops) {
  const [room, way = ''] = stop.split(':'),
    [from, to] = way.split('>');
  const t0 = performance.now();
  if (!(await d.start(room, from || undefined))) {
    out.push({ room, name: 'enter', note: 'could not get there: ' + d.failed.at(-1), url: null });
    continue;
  }
  const here = w.here;
  await d.wait(1.1);
  await picture(room, 'enter');
  if (!q.get('quick')) {
    const start = p.pos.clone(),
      doors = Object.values(here.doors).filter((o) => o.id !== from),
      spot = (o) => here.p(...o.at),
      goal = to ? doors.find((o) => o.id === to) : doors.sort((a, b) => spot(b).distanceTo(start) - spot(a).distanceTo(start))[0];
    const chart = d.chart(here),
      near = (v) => chart.nodes.reduce((best, n, i) => { const k = Math.hypot(n.x - v.x, (n.y - v.y) * 2, n.z - v.z); return n.head > 1.6 && k < best[1] ? [i, k] : best; }, [-1, Infinity])[0];
    const end = goal ? spot(goal) : new T.Vector3(here.box.min.x + here.box.max.x - start.x, start.y, here.box.min.z + here.box.max.z - start.z);
    const path = d.search(chart, near(start), [near(end)]).steps.map((s) => s.at);
    // Evenly along the way, however unevenly its steps are laid.
    const long = [0];
    for (let i = 1; i < path.length; i++) long.push(long[i - 1] + path[i].distanceTo(path[i - 1]));
    const along = (k) => { const l = k * long.at(-1); return Math.max(0, long.findIndex((v) => v >= l)); },
      yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
    for (const [name, k] of [['a third', 0.33], ['two thirds', 0.67]]) {
      const i = along(k),
        j = along(Math.min(1, k + Math.max(0.12, 6 / Math.max(6, long.at(-1)))));
      if (path.length < 3) break;
      await stand(path[i].clone(), yawTo(path[i], path[j]));
      await picture(room, name);
    }
    if (path.length > 2) {
      const i = along(0.94),
        j = along(0.45);
      await stand(path[i].clone(), yawTo(path[i], path[j]));
      await picture(room, 'looking back');
    }
  }
  console.warn(`album: ${room} ${((performance.now() - t0) / 1000).toFixed(0)} s`);
}
return JSON.stringify(out);
