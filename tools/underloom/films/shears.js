const { pen, run, Film, V, cost } = await import('/tools/underloom/pen.ts');
const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
const s = await pen(g, { high: 16, build: (m) => { m.box(9, 0, -9, 5, 7, 5, { tex: 'sm-wall', uv: 8, cell: 9 }); } });
const hero = V(0, 0, 0);
g.player.place(hero, 0);
const a = await spawn(g, 'shears', V(-8, 9, -6), {});
a.needs.hunger = 0.8;
const f = new Film(g, 480);
let last = '', log = [], shots = 0;
for (let t = 0; t < 40 && shots < 16; t += 1/15) {
  g.run(1/15);
  const key = a.doing + '/' + a.act;
  if (key !== last || (a.holding() && Math.round(t*15) % 12 === 0)) {
    log.push(t.toFixed(1) + ' ' + key + ' y' + a.pos.y.toFixed(1) + ' hero ' + g.player.hp + ' y' + g.player.pos.y.toFixed(1));
    last = key;
    const c = a.pos.clone().lerp(g.player.pos, 0.5); c.y += .6;
    const d = Math.max(4, a.pos.distanceTo(g.player.pos) * 1.1);
    if (a.act !== 'fly' || shots < 2) { f.take(V(c.x + d * .8, c.y + d * .15, c.z + d * .8), c, t.toFixed(1) + ' ' + key); shots++; }
  }
}
console.log(1);
return JSON.stringify({ log, cost: cost(g), diary: s.diary?.slice?.(-10) }) + '\n' + f.sheet(4) + '\n';
