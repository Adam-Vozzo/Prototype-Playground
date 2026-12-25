const { pen, run, Film, V, cost } = await import('/tools/underloom/pen.ts');
const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
const { goods } = await import('/src/prototypes/underloom/sim/props.ts').catch(() => ({}));
const s = await pen(g, { high: 9, half: 12, build: (m) => { m.box(0, 0, 0, 1, 1.6, 1, { tex: 'sm-wall', uv: 8, cell: 9 }); m.box(-7,0,-6,4,5,4,{ tex: 'sm-wall', uv: 8, cell: 9 }); } });
const lamp = g.light.lamp(V(0, 2.1, 0), 0xffb05c, 9, 1);
g.light.night?.(1);
const f = new Film(g, 640);
g.player.place(V(3, 0, 3), -2.4);
const list = [];
for (let k = 0; k < 7; k++) list.push(await spawn(g, 'moth', V(-6 + k * 2, 2.5, -4 + (k % 3) * 3)));
const nibs = [await spawn(g, 'nib', V(-2.5, 0, 2)), await spawn(g, 'snips', V(4, 3, -3))];
const log = [];
for (let t = 0; t <= 34; t += 0.5) {
  g.run(0.5);
  if (t % 2 === 0) log.push(t + ' lamp ' + lamp.on.toFixed(2) + ' ' + list.map((l) => l.doing + '/' + l.act).join(' | '));
  if ([1, 3, 5, 8, 12, 16].includes(t)) f.take(V(2.6, 2.6, 3.2), V(0, 1.9, 0), `${t} lamp ${lamp.on.toFixed(2)}`);
  if (t === 17) list[0].hit({ kind: 'strike', damage: 1, from: g.player, at: list[0].pos.clone(), dir: V(0, 0, 1), knock: 4 }, g);
  if ([17, 18].includes(t)) f.take(V(2.6, 2.6, 3.2), V(0, 1.9, 0), `${t} struck`);
  if (t === 30) { const c = list.find((l) => l.mode === 'hang'); if (c) f.take(c.pos.clone().addScaledVector(c.up, 1.6).add(V(0.4, 0.4, 0.5)), c.pos, 'rest ' + c.act); }
}
return JSON.stringify({ log, ms: cost(g), nibs: nibs.map((n) => [n.needs.tired.toFixed(2), n.asleep]), diary: s.diary.map((d) => d.text) }) + '\n' + f.sheet(3) + '\n';
