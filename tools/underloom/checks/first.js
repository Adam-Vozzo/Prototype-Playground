/**
 * The first minutes with nothing learned, and the first run with Running, by the camera nobody touches. Run by:
 *   node tools/underloom/shot.mjs --room thrums.heap --size 320x180 --script tools/underloom/checks/first.js
 */
const V = T.Vector3,
  p = g.player,
  i = g.input,
  out = [];
let bad = 0,
  time = 0;
const say = (ok, s) => {
  if (!ok) bad++;
  out.push(`${ok ? 'ok  ' : 'BAD '} ${s}`);
};
const d = await drive({ stitches: '', budget: 80 });
/** The stick, pushed towards a place by the picture there is. */
const steer = (q) => {
  const x = q.x - p.pos.x,
    z = q.z - p.pos.z,
    l = Math.hypot(x, z) || 1,
    s = Math.sin(g.rigging.yaw),
    c = Math.cos(g.rigging.yaw);
  i.virtual.x = (-x * c + z * s) / l;
  i.virtual.y = (x * s + z * c) / l;
};
const step = () => {
  g.run(1 / 60);
  time += 1 / 60;
};
const still = () => {
  i.virtual.x = i.virtual.y = 0;
  i.virtual.down.clear();
};

/* Waking: on their back until it is over, then up by themselves, and the boot has only gone by. */
await d.start('thrums.heap');
const boot = () => g.things.all.filter((e) => e.kind === 'nib' && !e.gone).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos))[0];
const { directorOf } = await import('/src/prototypes/underloom/story/scenes.ts');
// The scene has to be over: it holds them.
for (let n = 0; n < 40 && (directorOf(g).on || p.lain != null); n++) (g.run(0.5), await d.frame());
p.lie(true);
g.run(1 / 60);
say(p.lain != null, 'they can lie down');
time = 0;
while (p.lain != null && time < 3) step();
say(time > 1 && time < 1.8, `and are up again in ${time.toFixed(2)} s`);
/* The chase: by the stick and Jump alone, after whatever has the boot. */
const nib = boot(),
  from = d.at.clone(),
  crumbs = [];
let ahead = 0,
  far = 0;
time = 0;
while (time < 12 && d.at.y < 9) {
  if (!crumbs.length || crumbs[crumbs.length - 1].distanceTo(nib.pos) > 0.5) crumbs.push(nib.pos.clone());
  while (crumbs.length > 1 && Math.hypot(crumbs[0].x - p.pos.x, crumbs[0].z - p.pos.z) < 0.8) crumbs.shift();
  steer(crumbs[0]);
  if (Math.hypot(p.vel.x, p.vel.z) < 1.2 && p.grounded && time > 0.4 && !i.virtual.down.has('jump')) i.press('jump');
  else if (!p.grounded && p.vel.y < 0) i.press('jump', false);
  step();
  const gap = nib.pos.distanceTo(p.pos);
  ahead += gap / 60;
  far = Math.max(far, gap);
}
still();
say(d.at.y >= 9 && time < 8, `after the boot, from the hollow (${from.y.toFixed(1)}) to the top (${d.at.y.toFixed(1)}) in ${time.toFixed(1)} s`);
say(ahead / time > 1.5 && far < 7, `it keeps ${(ahead / time).toFixed(1)} m ahead, never more than ${far.toFixed(1)}`);

/* The slipway, flat out: over the gap, under the beam. The camera goes under it as well. */
p.stitches.add('running');
g.save.events['#snarl'] = true;
await d.start('thrums.slipway', 'th-4');
p.stitches.add('running');
const off = p.pos.clone().sub(d.at),
  at = (x, y, z) => new V(x, y, z).add(off);
/** Slid under it, or crept under it: in the same clothes. */
for (const how of ['slide', 'crouch']) {
  if (how === 'crouch') p.stitches.delete('running');
  p.place(at(-27, 32.1, -6.6), Math.PI / 2);
  g.run(0.4);
  g.rigging.reset(g);
  g.run(0.3);
  i.press('dash');
  time = 0;
  let near = 9,
    lost = 0,
    low = 9,
    jumped = false,
    slid = false,
    went = '',
    trail = [],
    head = new V();
  while (time < 7 && d.at.x < 7) {
    steer(at(10, 28, -6.6));
    if (!jumped && d.at.x > -14.8) (jumped = true), i.press('jump');
    if (jumped && p.vel.y < 0) i.press('jump', false);
    if (!slid && d.at.x > -4.8 && p.grounded) (slid = true), i.press('crouch');
    if (slid && d.at.x > 0.5) i.press('crouch', false);
    step();
    if (!slid) continue;
    if (p.height < 1) went = p.move === 'slide' ? 'slide' : went || 'crouch';
    const eye = g.camera.position;
    head.copy(p.pos).y += p.height * 0.7;
    near = Math.min(near, eye.distanceTo(head));
    low = Math.min(low, eye.y - p.pos.y);
    if (!g.solids.sight(eye, head)) lost += 1 / 60;
    if (Math.floor(time * 10) > Math.floor((time - 1 / 60) * 10)) trail.push([d.at.x.toFixed(1), p.move, p.height, eye.distanceTo(head).toFixed(1), (eye.y - p.pos.y).toFixed(1), g.rigging.pitch.toFixed(2)].join(' '));
  }
  still();
  say(d.at.x >= 7 && went === how, `down the slipway (${went}) to ${d.at.toArray().map((v) => v.toFixed(1))} in ${time.toFixed(1)} s`);
  say(near > 1.6 && lost < 0.2, `under the beam the camera stays ${near.toFixed(1)} m or more behind, ${low.toFixed(1)} m up at the lowest, and loses them for ${lost.toFixed(2)} s`);
  if (near < 1.6) out.push(trail.join(' | '));
}
out.push(bad ? `${bad} wrong` : 'all right');
return out.join('\n');
