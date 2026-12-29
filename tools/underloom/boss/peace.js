/**
 * The other way out: three who can be parted from without killing them, each done with the real hero in the real room. Tinea: every lamp out, and sit by
 * her head. Pike: an eel, let go in front of its mouth. The Kite: its chick's note, rung thin. Is it over, is the flag set, and does the prize lie there?
 *
 *   node tools/underloom/walk-node.mjs --room moth.tinea --script tools/underloom/boss/peace.js --query "who=tinea"
 *   node tools/underloom/shot.mjs --room moth.tinea --script tools/underloom/boss/peace.js --size 1920x1080 --out peace.png --query "who=tinea&draw=1"
 */
const q = new URLSearchParams(location.hash.split('?')[1]), who = q.get('who') ?? 'tinea', draw = q.get('draw');
const room = { tinea: 'moth.tinea', pike: 'treadles.pikepool', kite: 'crown.roost' }[who];
const { fightOf } = await import('/src/prototypes/underloom/bosses/index.ts');
const d = await drive({ god: false, budget: 400 }), { p } = d;
Object.assign(g.save, { events: { '#opened': 1 }, taken: {} });
p.lent = false; p.stitches = new Set(['running', 'ladder', 'plumb', 'bell']); p.hpMax = p.hp = 5; g.drawing = false;
await d.start(room, d.w.atlas.rooms.get(room).doors[0].id);
await d.until(() => fightOf(g)?.ring.id === room && !fightOf(g).shutDown, 60);
const f = fightOf(g), out = [], W = 960, H = 540, c = draw && document.createElement('canvas'), x = c && Object.assign(c, { width: W * 2, height: H * 2 }).getContext('2d'); let n = 0;
const snap = () => { if (!draw || n > 3) return; g.drawing = true; g.run(1 / 60); g.draw(); g.drawing = false; x.drawImage(g.renderer.domElement, (n % 2) * W, Math.floor(n / 2) * H, W, H); n++; };
const stand = (at, to) => { p.place(at, Math.atan2(to.x - at.x, to.z - at.z)); p.vel.set(0, 0, 0); g.rigging.yaw = p.yaw; };
await d.wait(3.2);
if (who === 'tinea') {
  const lamps = g.things.all.filter((e) => e.kind === 'snuffer' && !e.gone), sit = f.ring.mark('sit').at.clone(), her = f.ring.mark('tinea').at.clone();
  for (const l of lamps) { stand(l.pos.clone().add(new T.Vector3(her.x - l.pos.x, 0, her.z - l.pos.z).setLength(1.2)), her); g.run(0.3); if (!l.interact) out.push('BAD no way to put a lamp out'); l.interact.use(g); g.run(0.9); if (l === lamps[0]) snap(); g.run(1.6); }
  out.push(`${lamps.length} lamps, ${lamps.filter((l) => l.lit).length} still lit, ${f.stage}`);
  stand(sit.clone().setY(sit.y + 0.05), her); g.run(2.4); snap(); g.run(3); snap();
} else if (who === 'pike') {
  const mid = f.ring.mark('pike').at.clone(), eel = g.things.all.find((e) => e.kind === 'eel' && !e.gone);
  if (!eel) out.push('BAD no eel in the room');
  stand(new T.Vector3(mid.x + 6, f.floor + 0.05, mid.z), mid); g.run(1);
  for (let i = 0; i < 900 && !/settles|over/.test(f.stage); i++) { eel?.pos.copy(f.body.core.pos).add(new T.Vector3(0, 0.6, 0)); g.run(1 / 60); }
} else {
  g.save.flags['kite:chick'] = 1;
  const mid = f.ring.mark('kite').at.clone(); stand(new T.Vector3(mid.x + 9, mid.y + 0.05, mid.z), mid); g.run(1);
  g.bus.emit('toll', { at: p.pos.clone(), call: true });
}
let t = 0; for (; t < 60 && f.stage !== 'over'; t += 0.5) { g.run(0.5); if (t === 2) snap(); document.querySelector('.ul-talk .ul-talk-label')?.click(); if (t % 5 === 0) await new Promise((r) => setTimeout(r, 20)); }
g.run(1);
const lies = g.things.all.filter((e) => e.planned && !e.gone).map((e) => e.planned);
out.push(`${who}: ${f.stage} after ${t} s, flag ${!!g.save.events['#' + who]}, settled ${!!g.save.events['#' + who + '-settled']}, hp ${p.hp}, there: ${lies.join(', ')}`);
if (c) { c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;object-fit:contain;background:#000'; document.body.append(c); }
return out.join('\n');
