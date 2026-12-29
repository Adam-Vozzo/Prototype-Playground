/**
 * What Ravel has become, seen from behind by the game's own camera: at waking, after the Dowager, after the Treadler and with everything, on the
 * same spot each time. What one owns by then is the middle one of plan/wander.mjs's three hundred players, rounded.
 *
 *   node tools/underloom/shot.mjs --room thrums.heap --script tools/underloom/films/wardrobe.js --query "in=thrums.heap" --film out/wear --size 960x540
 *
 * --query  in=     the room;  at=x+y+z  where in it, yaw= which way they face;  only=0+3  those stages;  run=1 running instead of standing
 *          near=1  the camera pulled in, for the details
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  d = await drive({ manual: true, god: true, stitches: '', budget: 300 }),
  { p } = d,
  list = (k) => (q.get(k) ?? '').split(/[ +]/).filter(Boolean),
  stages = [
    ['waking', '', {}, '', 'plain'],
    ['dowager', 'running tacking ladder catch plumb', { patches: 4, spools: 1, tempers: 1, pockets: 2, pins: 2 }, 'magpie soap bobbin', 'gaff'],
    ['treadler', 'running tacking ladder catch plumb wick bell', { patches: 8, spools: 3, tempers: 3, pockets: 3, pins: 4 }, 'magpie soap bobbin candle weathervane', 'plain'],
    ['last', 'running tacking ladder catch plumb wick bell toll bias unpick', { patches: 15, spools: 6, tempers: 5, pockets: 5, pins: 6 }, 'magpie soap bobbin candle lightningrod kitetail muffle felt', 'plain'],
  ],
  { fitNotions, kitOf } = await import('/src/prototypes/underloom/sim/notions.ts'),
  { growth } = await import('/src/prototypes/underloom/sim/items.ts');
Object.defineProperty(g.input, 'locked', { get: () => true, set() {} });
p.lent = false;
await d.start(q.get('in') ?? 'thrums.heap');
for (let i = 0; i < 30 * 11 && (g.director?.on || i < 60); i++) await d.frame();
const at = list('at').map(Number),
  spot = at.length ? d.w.here.p(...at) : p.pos.clone(),
  yaw = Number(q.get('yaw') ?? p.yaw);
const only = list('only').map(Number);
for (const [i, [name, stitches, kit, worn, head]] of stages.entries()) {
  if (only.length && !only.includes(i)) continue;
  p.stitches.clear();
  for (const s of stitches.split(' ').filter(Boolean)) p.stitches.add(s);
  g.save.stitches = [...p.stitches];
  g.save.flags['oakum.sewn'] = 2;
  Object.assign(kitOf(g), { patches: 0, spools: 0, tempers: 0, pockets: 0, pins: 0 }, kit, { worn: worn.split(' ').filter(Boolean), crook: head, crooks: ['plain', head] });
  for (const id of worn.split(' ').filter(Boolean)) g.save.notions[id] = 1;
  p.crook = head;
  fitNotions(g);
  p.place(spot, yaw);
  g.rigging.reset(g);
  g.rigging.yaw = yaw;
  for (let t = 0; t < 2.2; t += 1 / 30) {
    if (q.has('run')) (g.input.virtual.y = t > 1.2 ? 1 : 0), g.input.press('dash', t > 1.4);
    await d.frame();
  }
  if (q.has('near')) {
    g.camera.position.lerp(p.pos.clone().setY(p.pos.y + 0.75), 0.55);
    g.camera.updateMatrixWorld();
  }
  g.draw();
  await window.snapshot(`${i}-${name}`);
  g.input.virtual.y = 0;
  g.input.press('dash', false);
}
return d.report({ hp: p.hpMax, room: growth(g).room });
