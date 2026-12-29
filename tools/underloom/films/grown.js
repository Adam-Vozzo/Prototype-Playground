/**
 * The moment something found goes on: a third patch, a temper and a pocket, standing about; and a patch at a run. Every tenth of a second, and what it cost.
 *
 *   node tools/underloom/shot.mjs --room selvage.town --script tools/underloom/films/grown.js --film out/grown --size 960x540
 */
const d = await drive({ manual: true, god: true, stitches: '', budget: 300 }),
  { p } = d,
  { give } = await import('/src/prototypes/underloom/sim/items.ts'),
  { fitNotions, kitOf } = await import('/src/prototypes/underloom/sim/notions.ts'),
  notes = [];
Object.defineProperty(g.input, 'locked', { get: () => true, set() {} });
p.lent = false;
await d.start('selvage.town');
p.stitches.clear();
for (const s of ['running', 'tacking']) p.stitches.add(s);
g.save.stitches = [...p.stitches];
g.save.flags['oakum.sewn'] = 2;
Object.assign(kitOf(g), { patches: 2, spools: 0, tempers: 1, pockets: 0, pins: 0, worn: [], crook: 'plain' });
fitNotions(g);
const spot = p.pos.clone(), yaw = p.yaw;
await d.wait(4);
let n = 0;
for (const [kind, run] of [['patch', 0], ['temper', 0], ['pocket', 0], ['patch', 1]]) {
  p.place(spot, yaw);
  g.rigging.reset(g);
  g.rigging.yaw = yaw;
  g.input.virtual.y = run;
  await d.wait(run ? 0.5 : 1);
  const from = p.pos.clone(), hp = p.hpMax;
  let slow = 9;
  void give(g, { kind });
  for (let k = 0; k < 36; k++) {
    if (k % 3 === 0) g.draw(), await window.snapshot(`${String(n).padStart(2, '0')}-${kind}${run ? '-run' : ''}-${String(k).padStart(2, '0')}`);
    await d.frame();
    slow = Math.min(slow, Math.hypot(p.vel.x, p.vel.z));
  }
  notes.push(`${kind}${run ? ' at a run' : ''}: went ${p.pos.distanceTo(from).toFixed(2)} m in 1.2 s, slowest ${slow.toFixed(1)} m/s, frozen ${!!p.learning}, health ${hp} to ${p.hpMax}`);
  g.input.virtual.y = 0;
  await d.wait(3.5);
  n++;
}
return d.report({ notes });
