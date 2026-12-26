const { pen, run, Film, V, cost, under } = await import('/tools/underloom/pen.ts');
const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
const { prop } = await import('/src/prototypes/underloom/sim/props.ts');
const c = { tex: 'sm-wall', uv: 8, cell: 9 };
const s = await pen(g, { high: 10, half: 12 });
under(g, 'dye');
const f = new Film(g, 480);
const b = prop(g, 'brazier', V(0, 0, 0), {});
g.player.place(V(7, 0, 6), -2.4);
const a = await spawn(g, 'scald', V(3, 1, 1)), z = await spawn(g, 'scald', V(-4, 1, -1));
const log = [];
const L = (t) => log.push(t + ' ' + [a, z].map((c) => c.gone ? 'gone' : c.doing + '/' + c.act + ' y' + c.pos.y.toFixed(1) + ' air ' + c.rig.air.toFixed(2) + (c.grounded ? ' g' : '')).join(' | '));
for (let t = 0; t < 100; t += 0.5) { g.run(0.5); if (t % 5 === 0) L(t); if ([4, 25, 45, 60, 72, 85].includes(t)) f.take(V(0.5, 3, 11), V(0, 2.6, 0), t + ''); }
// stand on one
const P = g.player;
let q = [a, z].find((c) => !c.gone && c.rig.air > 0.5 && c.pos.y > 0.6) ?? a;
P.hp = P.hpMax;
P.place(q.rig.rider.getWorldPosition(V(0,0,0)).add(V(0, 0.15, 0)), 0);
let top = 0, t0 = 0;
for (let k = 0; k < 40; k++) { g.run(0.1); top = Math.max(top, P.pos.y); if (!t0 && q.gone) t0 = k / 10; if ([3, 12, 18, 22, 24, 28].includes(k)) f.take(q.pos.clone().add(V(2.4, 1.2, 3)), q.pos.clone().add(V(0, 1.2, 0)), 'stood ' + (k / 10).toFixed(1) + ' press ' + q.rig.press.toFixed(2)); }
log.push('stood: gone at ' + t0 + ' hp ' + P.hp + '/' + P.hpMax + ' top ' + top.toFixed(1));
// one over the fire
P.place(V(7, 0, 6), -2.4);
const w = await spawn(g, 'scald', V(0, 2.6, 0));
g.run(0.6);
const heat = b.matter.heat;
f.take(V(2.5, 2.4, 5.5), V(0, 2, 0), 'over the fire');
w.hit({ kind: 'pin', damage: 1, from: P, at: w.pos.clone(), dir: V(0, 0, -1), knock: 1 }, g);
g.run(0.4); f.take(V(2.5, 2.4, 5.5), V(0, 2, 0), 'pinned +0.4');
g.run(0.15); f.take(V(2.5, 2.4, 5.5), V(0, 2, 0), '+0.55');
g.run(0.4); f.take(V(2.5, 2.4, 5.5), V(0, 2, 0), '+0.95');
log.push('fire ' + heat + ' -> ' + b.matter.heat + ' gone ' + w.gone);
return JSON.stringify({ log, ms: cost(g) }, null, 1) + '\n' + f.sheet(4) + '\n';
