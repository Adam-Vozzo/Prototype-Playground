/**
 * The gap behind the Treadler's lap, down on to the board she sits on: whoever fell in there never came out. Dropped in from eight places, with nobody
 * touching a key: how long until they stand on her again? None may say NOT UP.
 *
 *   node tools/underloom/shot.mjs --blind --room treadles.foot --script tools/underloom/boss/gap.js
 */
const { fightOf } = await import('/src/prototypes/underloom/bosses/index.ts');
const d = await drive({ god: true, budget: 900 }), { p } = d;
Object.assign(g.save, { events: { '#opened': 1, '#tuned': 1 }, taken: {} }); p.lent = false; p.stitches = new Set(['running', 'plumb']); p.hpMax = p.hp = 40; g.drawing = false;
await d.start('treadles.foot', 'tr-13'); await d.until(() => fightOf(g)?.ring.id === 'treadles.foot' && !fightOf(g).shutDown, 8);
const f = fightOf(g), a = f.ring.mark('treadler').at; await d.find([[7, 0], [-7, 0], [0, 7]].map(([x, z]) => a.clone().add(new T.Vector3(x, 0, z))), 'floor'); await d.until(() => f.on, 20);
const out = [];
for (const [x, y, z] of [[-0.5, 4.2, -2.6], [-0.9, 5.5, -2.7], [-0.7, 7, -2.9], [0.3, 4.2, -2.2], [-1.6, 4.2, -2.4], [-0.5, 4.2, -3.6], [0.6, 4.2, -3.4], [-0.5, 4.2, -1.2]]) {
  p.hp = 40; p.pos.set(a.x + x, a.y + y, a.z + z); p.vel.set(0, 0, 0); const way = []; let t = 0;
  for (; t < 8; t += 0.1) { g.run(0.1); if (Math.round(t * 10) % 5 === 0) way.push([p.pos.x - a.x, p.pos.y - a.y, p.pos.z - a.z].map((n) => n.toFixed(1)).join()); if (p.grounded && p.pos.y - a.y > 7 && t > 0.3) break; }
  out.push(`${[x, y, z]}: ${t < 8 ? 'up after ' + t.toFixed(1) + ' s' : 'NOT UP'} at ${[p.pos.x - a.x, p.pos.y - a.y, p.pos.z - a.z].map((n) => n.toFixed(1))} by ${way.join(' > ')}`);
}
return out.join('\n');
