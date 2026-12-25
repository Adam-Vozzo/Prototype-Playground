const { pen, run, Film, V, cost, under, stone, leftover } = await import('/tools/underloom/pen.ts');
const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
const s = await pen(g, { high: 40, half: 26, build: (m) => { m.box(14, 0, -12, 5, 9, 5, stone); m.box(-16, 0, 10, 6, 14, 6, stone); m.box(0, 0, 18, 4, 5, 4, stone); } });
under(g, 'crown' in (await import('/src/prototypes/underloom/areas/palettes.ts')).palettes ? 'crown' : 'dye');
const f = new Film(g, 480), P = g.player, log = [];
const bare = new Set(g.scene.children);
P.place(V(20, 0, 20), 2.4);
const a = await spawn(g, 'kite', V(0, 14, 0), { perches: [V(-16, 14, 10), V(14, 9, -12)] });
const L = (t) => log.push(`${t} ${a.doing}/${a.act} y${a.pos.y.toFixed(1)} v${a.vel.length().toFixed(1)} stick ${a.rig.winder.toArray().map((v) => v.toFixed(1))} hero ${P.move} ${P.pos.toArray().map((v) => v.toFixed(1))} held ${a.rig.taut.toFixed(2)}`);
s.tally.ms = s.tally.steps = 0;
let low = 99;
for (let t = 0; t < 40; t += 0.25) { g.run(0.25); if (t > 5) low = Math.min(low, a.rig.winder.y); if (t % 4 === 0) L(t); if ([6, 14, 20, 27].includes(t)) f.take(a.pos.clone().add(V(8, -9, 9)), a.pos.clone().add(V(0, -1.5, 0)), `${t} ${a.doing}`); }
log.push('lowest stick ' + low.toFixed(2) + ' ms ' + cost(g));
// catch
P.hp = P.hpMax;
P.place(a.rig.winder.clone().add(V(0, -1.5, 0)), a.yaw);
let shots = 0;
for (let k = 0; k < 260; k++) { g.run(0.1); if (k % 8 === 0) L('+' + (k / 10).toFixed(1)); if ([3, 20, 45, 70, 100, 130, 160, 220].includes(k)) f.take(P.pos.clone().add(V(7, 3, 8)), P.pos.clone().add(V(0, 3.4, 0)), `+${k / 10} ${a.doing}`); if (P.move !== 'pole' && k > 12) { log.push('fell off at ' + k / 10); break; } }
// asleep on a roof
const b = await spawn(g, 'kite', V(0, 0.1, -14), { den: V(0, 0.1, -14), mood: 'asleep' });
P.place(V(5, 0, -8), 0);
g.run(4);
f.take(V(5, 3.2, -8), V(0, 0.4, -14), 'asleep ' + b.act);
P.place(V(0, 1.2, -14), 0);
g.run(1); f.take(V(5, 3.2, -8), V(0, 0.8, -14), 'stood on');
for (let k = 0; k < 8; k++) { g.run(0.5); log.push(`back: ${b.doing} y${b.pos.y.toFixed(1)} hero y${P.pos.y.toFixed(1)} ${P.move}`); if (k % 2) f.take(b.pos.clone().add(V(6, 3, 7)), b.pos.clone().add(V(0, 0.8, 0)), 'ridden ' + (1 + k / 2)); }
return JSON.stringify(log, null, 1) + '\n' + f.sheet(4) + '\n';
