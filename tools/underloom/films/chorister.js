const { pen, run, Film, V, cost, under } = await import('/tools/underloom/pen.ts');
const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
const c = { tex: 'sm-wall', uv: 8, cell: 9 };
const s = await pen(g, { high: 9, half: 12, build: (m) => { m.box(0, 0, 0, 5, 1.0, 0.7, c); } });
under(g, 'harness');
const f = new Film(g, 640);
g.player.place(V(6, 0, 6), -2.4);
const seats = []; for (let k = 0; k < 9; k++) seats.push(V(-1.8 + k * 0.42, 1.0, 0.1));
const list = [];
for (let k = 0; k < 7; k++) list.push(await spawn(g, 'chorister', V(-6 + k * 2, 2.5, 3 + (k % 3)), { perches: seats }));
const bells = [];
g.bus.on('bell', (b) => bells.push(g.time.toFixed(1) + ':' + b.pitch.toFixed(1)));
const log = [];
const shot = (l) => f.take(V(0.6, 1.75, 2.9), V(0.05, 1.12, 0), l);
let n = 0;
for (let t = 0; t <= 46; t += 0.25) {
  g.run(0.25, () => { if (t > 20 && t < 20.6) { } });
  if (t % 2 === 0) log.push(t + ' ' + list.map((l) => l.doing + '/' + l.act + (l.grounded ? '' : '^') + l.self.size.toFixed(2)).join(' | '));
  if (t === 12) shot('sitting');
  if (t === 14) g.bus.emit('noise', { at: list[0].pos.clone(), radius: 4, source: null, kind: 'thud' });
  if ([14.5, 15, 15.5, 16.5].includes(t)) shot('noise + ' + (t - 14));
  if (t === 22) g.save.flags['#provost'] = 1;
  if ([30, 34, 34.5, 35].includes(t)) shot('after the Provost ' + t);
}
return JSON.stringify({ log, bells, ms: cost(g), diary: s.diary.map((d) => d.text) }) + '\n' + f.sheet(3) + '\n';
