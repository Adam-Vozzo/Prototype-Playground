/**
 * Replay a throw from perches.mjs with the real hero. No pose or velocity changes after the start.
 * node tools/underloom/walk-node.mjs --room cards.stormdoor --script tools/underloom/checks/perches.js
 *   --query "try=roof"  (the old exit, should now leave the hero hanging safely under the louvres)
 *   --query "from=-3,0,0&hit=-3,10.88,-10.5&at=-3,11,-11.05"  (local metres from a report)
 * With --room cards.lacestair, climb from the upper doorway to the roof in three throws.
 * With --room dye.dryingloft, try to walk out through the shutters above the Sample Book.
 * Also try --room cards.index, --room cards.canyon (includes the dash to the Ear) or --room thrums.stair.
 */
const d = await drive({ stitches: 'running tacking catch ladder' });
const { p, w } = d, q = new URLSearchParams(location.hash.split('?')[1]);
const examples = {
  'cards.stormdoor': [[-3, 11.1, -11.6], [0, 18.05, 1.6], [0, 18.2, 2]],
  roof: [[0, 18.3, 2], [0, 23.25, 13.12], [0, 23.38, 13.7]],
  'cards.lacestair': [[-1.79, 40, -12.18], [-12.65, 48.81, -11.78], [-13.08, 48.96, -11.78]],
  'dye.dryingloft': [[-11.39, 0, -5.38], [-16.85, 13.89, 1.02], [-17, 14.04, 1.02]],
  'cards.index': [[12.21, 32.01, 9.42], [-4.23, 38.91, 10.22], [-4.59, 39.08, 10.22]],
  'cards.canyon': [[-32.19, 43.28, 11.82], [-34.99, 51.85, 6.6], [-34.99, 52, 5.82]],
  'thrums.stair': [[10.61, 34.04, -12.18], [8.6, 37.43, -6.18], [8.6, 37.58, -5.4]],
};
const test = q.get('try') ?? w.here.id;
const [from, hit, at] = q.has('from') ? ['from', 'hit', 'at'].map(k => q.get(k).split(',').map(Number)) : examples[test];
async function climb(hit, at) {
  const target = w.here.p(...hit), land = w.here.p(...at);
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
  // On the narrow west rail the camera swings away from the wall as soon as aim is released.
  if (test === 'cards.lacestair' || test === 'thrums.stair') await d.until(() => p.reach?.kind === 'pin' && p.reach.at.distanceTo(target) < 1.5, 0.9);
  else await d.wait(0.63);
  const stuck = g.things.all.find(o => o.bar?.kind === 'pin' && !o.gone && o.bar.a.distanceTo(target) < 0.45)?.bar;
  if (!stuck || p.reach?.kind !== 'pin') throw Error('Missed the pin or out of reach');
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
  d.press('jump', false);
  const here = d.own().toArray().map(x => +x.toFixed(2));
  const ok = test === 'roof' ? p.pole?.stance === 'hang' && here[1] < 22.8 : p.grounded && p.pos.distanceTo(land) < 0.5;
  if (!ok) throw Error(`At ${here} (${p.move}) after aiming at ${hit}`);
  return { test, hit: d.own(stuck.a).toArray(), move: p.move, feet: here };
}

await d.start(w.here.id, from);
const first = await climb(hit, at);
if (q.has('from')) return first;
if (test === 'cards.lacestair') {
  const shelf = await climb([-11.24, 58.34, -3.7], [-11.24, 58.5, -3.12]);
  const walk = await climb([-10.87, 66.98, 11.03], [-10.87, 67.14, 11.57]);
  return { rail: first.feet, shelf: shelf.feet, walk: walk.feet };
}
if (test === 'dye.dryingloft') {
  const west = w.here.p(-25, 14, 1);
  for (let i = 0; i < 80; i++) {
    d.lean(west);
    await d.frame();
    if (p.astray || w.here.id !== test || d.own().x < -17.6) throw Error('Through the shutters');
  }
  if (!p.grounded || Math.abs(d.own().y - 14.04) > 0.1) throw Error('Off the sill');
}
if (test === 'cards.canyon') {
  const there = w.here.p(-55, 52, 25.82);
  d.press('jump', false);
  await d.frame();
  d.press('jump');
  for (let i = 0; i < 95; i++) {
    d.lean(there);
    if (i === 5) d.press('dash');
    if (i === 12) d.press('jump', false);
    await d.frame();
    if (p.astray || (i > 16 && p.grounded)) break;
  }
  d.still();
  d.press('dash', false);
  await d.wait(0.5);
  const board = d.own().toArray();
  if (w.here.id !== 'cards.ear' || !p.grounded || Math.abs(board[1] - 14) > 0.1)
    throw Error(`Missed the sounding board at ${board} in ${w.here.id}`);
  const centre = w.here.p(0, 0, 0);
  for (let i = 0; i < 55; i++) {
    d.lean(centre);
    await d.frame();
  }
  d.still();
  if (!await d.until(() => p.grounded, 2) || w.here.id !== 'cards.ear' || Math.abs(d.own().y - 5.09) > 0.3)
    throw Error('Could not drop from the board to the spiral');
  return { test, feet: first.feet, board, spiral: d.own().toArray() };
}
return first;
