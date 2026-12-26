// --room reed.fell. One ending each, from the edge of the last row to the end of the names and back. `tie`, `hold`, `finish`; about 110 s of film each.
late();
E['#finisher'] = E['#truth'] = E['#row'] = 1;
await go('reed.hook');
const rest = async () => { for (let i = 0; i < 40 && (g.ui.busy || d.on); i++) { g.run(0.1); await tick(20); } };
for (const [name, label] of [['tie', 'Tie it'], ['hold', 'Hold it'], ['finish', 'Finish it']]) {
  const choose = pick(label);
  await film(name, () => use('edge'), { every: 2, most: 170, cols: 9, stop: (_w, t) => (choose(t), t > 20 && !d.on) });
  await rest();
  log.push(`${name}: seen ${F['end.' + name]}, now in ${g.area.room}`);
}
