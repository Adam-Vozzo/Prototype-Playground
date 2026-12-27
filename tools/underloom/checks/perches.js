/**
 * Replay a throw from perches.mjs with the real hero. No pose or velocity changes after the start.
 * node tools/underloom/walk-node.mjs --room cards.stormdoor --script tools/underloom/checks/perches.js
 *   --query "try=roof"  (the old exit, should now leave the hero hanging safely under the louvres)
 *   --query "from=-3,0,0&hit=-3,10.88,-10.5&at=-3,11,-11.05"  (local metres from a report)
 * Also try --room cards.index or --room thrums.stair on their own.
 */
const d = await drive({ stitches: 'running tacking catch ladder' });
const { p, w } = d, q = new URLSearchParams(location.hash.split('?')[1]);
const examples = {
  'cards.stormdoor': [[-3, 11.1, -11.6], [0, 18.05, 1.6], [0, 18.2, 2]],
  roof: [[0, 18.3, 2], [0, 23.25, 13.12], [0, 23.38, 13.7]],
  'cards.index': [[12.21, 32.01, 9.42], [-4.23, 38.91, 10.22], [-4.59, 39.08, 10.22]],
  'thrums.stair': [[10.61, 34.01, -12.18], [8.61, 39.4, -5.78], [8.61, 39.55, -5.38]],
};
const test = q.get('try') ?? w.here.id;
const [from, hit, at] = q.has('from') ? ['from', 'hit', 'at'].map(k => q.get(k).split(',').map(Number)) : examples[test];
const target = w.here.p(...hit), land = w.here.p(...at);
await d.start(w.here.id, from);
const r = g.rigging;
r.yaw = Math.atan2(target.x - p.pos.x, target.z - p.pos.z);
r.pitch = -Math.atan2(target.y - p.pos.y - 1.2, Math.hypot(target.x - p.pos.x, target.z - p.pos.z));
d.press('aim');
// Adjust the stick as the camera comes in over the shoulder.
for (let i = 0; i < 32; i++) {
  await d.frame();
  const v = target.clone().sub(g.camera.position).normalize(), b = g.camera.getWorldDirection(new T.Vector3());
  r.yaw += Math.atan2(v.x * b.z - b.x * v.z, v.x * b.x + v.z * b.z);
  r.pitch += Math.asin(b.y) - Math.asin(v.y);
}
d.press('aim', false);
await d.wait(0.63);
const stuck = g.things.all.find(o => o.bar?.kind === 'pin')?.bar;
if (!stuck || stuck.a.distanceTo(target) > 0.45 || p.reach?.kind !== 'pin') throw Error('Missed the pin or out of reach');
await d.tap('line', 0.05);
if (!await d.until(() => p.move === 'pole', 1.8)) throw Error('Line failed to catch');
await d.wait(0.25);
d.press('jump');
for (let i = 0; i < 13; i++) {
  d.lean(land);
  await d.frame();
}
d.still();
await d.wait(1.3);
const here = d.own().toArray().map(x => +x.toFixed(2));
const ok = test === 'roof' ? p.pole?.stance === 'hang' && here[1] < 22.8 : p.grounded && p.pos.distanceTo(land) < 0.5;
if (!ok) throw Error(`At ${here} (${p.move}) after aiming at ${hit}`);
return { test, hit: d.own(stuck.a).toArray(), move: p.move, feet: here };
