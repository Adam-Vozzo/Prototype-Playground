const { pen, run, Film, V, cost, under, stone } = await import('/tools/underloom/pen.ts');
const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
const s = await pen(g, { high: 14, half: 18, build: (m) => { m.box(5, 0, -5, 4, 1.4, 4, stone); m.box(-6, 0, -4, 3, 2.6, 3, stone); } });
under(g, 'dye');
const f = new Film(g, 480), p = g.player, log = [];
const metal = (at, tags = []) => { const e = { id: Math.random(), kind: 'pole', pos: at.clone(), vel: V(0, 0, 0), yaw: 0, radius: 0.2, height: 1.4, tags: new Set(tags), node: new p.node.constructor(), matter: { wet: 0, heat: 0, charge: 0, snared: 0 }, traits: { conductive: true }, update() {}, hit() { return 'hurt'; }, dispose() {} }; return g.things.add(e); };
// Kermes in a row, one popped, one eaten by somebody.
const ks = [];
for (let k = 0; k < 4; k++) ks.push(await spawn(g, 'kermes', V(-1.4 + k * 0.85, 0.05, 2 + (k % 2) * 0.5)));
p.place(V(-2.6, 0, 3.2), 1.9);
g.run(2);
f.take(V(-0.2, 1.1, 5.2), V(0, 0.2, 2), 'Kermes, watched');
ks[1].hit({ kind: 'strike', damage: 1, from: p, at: ks[1].pos.clone(), dir: V(1, 0, 0), knock: 1 }, g);
g.run(0.38);
f.take(V(-0.2, 1.1, 5.2), V(0, 0.2, 2), 'swelling');
g.run(0.17);
f.take(V(-0.2, 1.1, 5.2), V(0, 0.2, 2), 'pop');
g.run(1.6);
f.take(V(-0.2, 1.1, 5.2), V(0, 0.2, 2), 'dinner');
for (const k of ks) k.gone = true;
p.place(V(0, 0, 0), 0);
const a = await spawn(g, 'filament', V(-2, 1.6, 5));
let shots = 0, was = '';
for (let k = 0; k < 400 && shots < 6; k++) {
  g.run(1 / 30, () => { if (p.pos.length() > 0.3) p.place(V(0, 0, 0), 0); p.hp = p.hpMax; });
  const cam = V(4.2, 1.7, 4.2), to = V(-0.4, 1, 1.4);
  if (shots === 0 && k === 25) (f.take(cam, to, 'looking'), shots++);
  if (a.act === 'windup' && was !== 'windup') (g.run(0.12), f.take(cam, to, 'tell .12'), g.run(0.35), f.take(cam, to, 'tell .47'), shots += 2);
  if (a.act === 'strike' && was !== 'strike') (f.take(cam, to, 'strike'), g.run(0.8), f.take(cam, to, 'spent'), shots += 3);
  was = a.act;
}
p.place(V(9, 0, 9), 0);
const pin = metal(V(-3, 0, 2), ['pin', 'anchor']);
for (let k = 0; k < 600 && !a.dead; k++) { g.run(1 / 30); if (a.act === 'windup' && was !== 'windup') (g.run(0.4), f.take(V(1, 1.7, 5.5), V(-3, 0.9, 2), 'going to earth')); was = a.act; }
f.take(V(1, 1.7, 5.5), V(-3, 0.9, 2), a.dead ? 'gone' : 'still ' + a.doing);
return JSON.stringify(log, null, 1) + '\n' + f.sheet(4) + '\n';
