/**
 * node tools/underloom/shot.mjs --eyes --size 1920x1080 --lines 1080 --room thrums.heap --script tools/underloom/checks/firstdoors.js
 * Start one room back so Knot Hall is made with the Snarl already beaten. Time each threshold, then go back through them all.
 * The uninterrupted walk with the actual fight is in films/opening.js.
 */
const rooms = ['thrums.combings', 'thrums.stair', 'thrums.knot', 'thrums.slipway', 'thrums.tollroad', 'selvage.town'],
  doors = ['th-2', 'th-3', 'th-4', 'th-5', 'th-gate'],
  times = [],
  d = await drive({
    draw: true, manual: true, god: false, stitches: 'running', events: ['snarl'], budget: 240,
    async afterFrame() {
      const t = await new Promise(requestAnimationFrame);
      if (last) worst = Math.max(worst, t - last);
      last = t;
    },
  }),
  { p, w } = d;
let worst = 0, last = 0;
await d.start(rooms[0], 'th-1');
for (const [i, id] of doors.entries()) {
  if (w.here.id !== rooms[i]) break;
  await d.until(() => w.idle, 24, 'neighbours');
  await d.wait(1.1);
  const q = w.here.doors[id], way = new T.Vector3(Math.sin(q.yaw), 0, Math.cos(q.yaw));
  // Approach from the room side. At the seal the shelf is only a few steps wide, and in the Stair the way to the hole goes round a corner.
  p.place(w.here.p(...q.at).addScaledVector(way, id === 'th-4' ? 3 : id === 'th-3' ? 1.7 : 3.6), q.yaw + Math.PI);
  g.rigging.reset(g);
  await d.until(() => p.grounded, 1, 'the sill');
  worst = 0;
  await d.leave(id);
  await d.wait(1.2);
  times.push([id, w.here.id, +worst.toFixed(1)]);
  if (w.here.id !== rooms[i + 1]) d.fail('crossing ' + id);
  if (worst > 50) d.fail(id + ' took ' + worst.toFixed(1) + ' ms between pictures');
}
const back = [];
for (let i = doors.length - 1; i >= 0; i--) {
  await d.start(rooms[i + 1], doors[i]);
  if (!await d.leave(doors[i]) || w.here.id !== rooms[i]) d.fail('return through ' + doors[i]);
  else back.push(doors[i]);
}
return d.report({ doors: times.length + back.length, times, back });
