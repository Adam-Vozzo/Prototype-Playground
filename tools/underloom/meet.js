/**
 * Try one kind of animal in a real room: the hero is put four metres in front of up to three of them, in turn, and stands there for 14 s. Prints
 * what each one did, how far off it was, and what it cost him. Not a check, it has no opinion.
 *
 *   node tools/underloom/shot.mjs --room dye.madder --script tools/underloom/meet.js --query "sp=mordant"
 */
const kind = new URLSearchParams(location.hash.split('?')[1] ?? location.search).get('sp') ?? globalThis.__sp ?? 'nib',
  p = g.player,
  V = p.pos.constructor,
  out = ['room ' + g.world.here.id],
  wait = () => new Promise((r) => setTimeout(r));
g.run(1);
await wait();
const list = () => g.things.all.filter((e) => e.species === kind && !e.gone && !e.dead);
out.push(list().map((e) => `${e.name} ${e.pos.toArray().map((n) => n.toFixed(1))} ${e.act} (${e.doing})`).join(' | ') || 'none here');
for (const e of list().slice(0, 3)) {
  p.hp = p.hpMax;
  p.matter.wet = p.matter.heat = 0;
  // Somewhere to stand, in front of it for choice.
  let at = null;
  for (let i = 0; i < 32 && !at; i++) {
    const a = e.yaw + (i % 2 ? 1 : -1) * i * 0.1,
      q = new V(e.pos.x + Math.sin(a) * 4, e.pos.y + 0.8, e.pos.z + Math.cos(a) * 4),
      h = g.solids.ray(q, new V(0, -1, 0), 2.5);
    if (h && h.normal.y > 0.9 && Math.abs(h.point.y - e.pos.y) < 0.6 && g.solids.sight(q, e.pos.clone().setY(e.pos.y + 0.3))) at = h.point.clone();
  }
  if (!at) {
    out.push(e.name + ': nowhere to stand');
    continue;
  }
  p.place(at, Math.atan2(e.pos.x - at.x, e.pos.z - at.z));
  let was = '',
    hp = p.hp;
  const l = [];
  for (let t = 0; t < 14; t += 1 / 30) {
    g.run(1 / 30);
    if (e.act !== was) l.push(`${t.toFixed(1)} ${(was = e.act)} ${e.pos.distanceTo(p.pos).toFixed(1)}m`);
    if (p.hp !== hp) l.push(`${t.toFixed(1)} STITCHES ${(hp = p.hp)}`);
    if (Math.round(t * 30) % 30 === 0) await wait();
  }
  out.push(`${e.name}: ` + l.slice(0, 28).join(', '));
}
return out.join('\n');
