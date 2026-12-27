/**
 * The Thread of Fate as one sees it through the Lens where one comes into a room, and once more some steps on. For looking at.
 *
 *   node tools/underloom/shot.mjs --room crown.eaves --script tools/underloom/checks/fate-shots.js --query "at=crown.eaves:kr-stair,crown.loft:kr-1&knows=running+bell&done=dowager" --film out/fate/crown --size 960x540 --hud
 *
 * back=pim: somebody has said they will go back for them, and only this one is missing.
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  words = (k) => (q.get(k) ?? '').split(/[+ ]/).filter(Boolean),
  d = await drive({ stitches: words('knows').join('+') || 'running', events: ['#snarl', '#arrived', ...words('done').map((e) => '#' + e)], budget: 1e6 }),
  { p } = d,
  { giveNotion } = await import('/src/prototypes/underloom/sim/notions.ts'),
  out = [];
g.cheats.god = true;
giveNotion(g, 'fate', 1, true);
if (q.get('back')) {
  g.done('#farthing');
  for (const k of ['end.back', 'pim.down', 'sixth.home', 'forgiven.murrey', 'forgiven.provost', 'forgiven.treadler', 'forgiven.reader']) g.save.flags[k] = 1;
  const c = q.get('back');
  if (c === 'farthing') delete g.save.events['#farthing'];
  else g.save.flags[c === 'pim' ? 'pim.down' : c === 'sixth' ? 'sixth.home' : 'forgiven.' + c] = 0;
}
let n = 0;
async function shoot(name) {
  g.input.press('lens', true);
  await d.until(() => g.fate.laid && g.fate.laid.how !== 'leans', 4);
  const l = g.fate.laid,
    to = l?.feet.find((f) => Math.hypot(f.x - p.pos.x, f.z - p.pos.z) > 3) ?? l?.feet.at(-1);
  if (to) (g.rigging.yaw = Math.atan2(to.x - p.pos.x, to.z - p.pos.z)), (g.rigging.pitch = 0.25);
  await d.wait(1.6);
  await new Promise((r) => setTimeout(r, 350));
  g.draw();
  await snapshot(`${String(++n).padStart(2, '0')}-${name.replace('.', '-')}`);
  out.push(`${name}: ${l?.how} to ${l?.end.id ?? l?.end.door}`);
  g.input.press('lens', false);
  await d.wait(0.2);
  return l;
}
for (const what of q.get('at').split(',')) {
  const [room, door] = what.split(':');
  await d.start(room, door);
  await d.wait(1);
  const l = await shoot(room);
  // On the way, a third of it on, where one stands.
  const on = l?.feet.slice(Math.floor(l.feet.length / 3)).find((f) => g.solids.ray(f.clone().setY(f.y + 0.5), { x: 0, y: -1, z: 0 }, 0.8));
  if (!on) continue;
  p.place(on.clone().setY(on.y + 0.1), p.yaw);
  await d.wait(0.6);
  await shoot(room + '-on');
}
return out;
