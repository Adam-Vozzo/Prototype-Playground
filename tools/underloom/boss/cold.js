/**
 * One opponent met cold: so many real tries with so few stitches, by the four who play for us. Who wins, who dies, how soon, and of what.
 *
 *   node tools/underloom/shot.mjs --room thrums.knot --blind --script tools/underloom/boss/cold.js --query "who=snarl&hp=3&tries=4"
 *
 * styles=middling+masher+careful+idler   thread: how much they come in with
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  HP = +(q.get('hp') ?? 3),
  tries = +(q.get('tries') ?? 4),
  room = q.get('real') ?? 'thrums.knot',
  door = q.get('at') ?? 'th-3';
const { fightOf } = await import('/src/prototypes/underloom/bosses/index.ts'),
  { play } = await import('/src/prototypes/underloom/bosses/bot.ts'),
  { random } = await import('/src/prototypes/underloom/look/paint.ts');
const d = await drive({ god: false, budget: 560 }),
  { p } = d,
  out = [];
g.drawing = false;
const save = JSON.stringify(g.save);
for (const style of (q.get('styles') ?? 'middling+masher+careful').split(/[+ ]/)) {
  const all = [];
  for (let seed = 1; seed <= tries && !d.late(); seed++) {
    Object.assign(g.save, JSON.parse(save), { events: { '#opened': 1 }, taken: {}, stitches: [], flags: {} });
    p.lent = false;
    p.stitches = new Set();
    p.hpMax = p.hp = HP;
    // Through another room, so that this one is made afresh and nothing has been won in it yet.
    await d.start('thrums.heap');
    await d.start(room, door);
    await d.until(() => fightOf(g)?.ring.id === room && !fightOf(g).shutDown, 60);
    const f = fightOf(g);
    p.hpMax = p.hp = HP;
    p.thread = +(q.get('thread') ?? 0);
    f.rand = random(seed * 77);
    const o = await play(g, f, style, 240);
    all.push(o);
    out.push(`  ${style} ${seed}: ${o.how}, ${o.seconds} s, phase ${o.phases.length}, lost ${o.lost}, mended ${o.mended} ${JSON.stringify(o.by)}`);
  }
  const mean = (f) => (all.reduce((a, o) => a + f(o), 0) / Math.max(1, all.length)).toFixed(1);
  out.push(`${style}: won ${all.filter((o) => o.won).length} of ${all.length}, ${mean((o) => o.seconds)} s, lost ${mean((o) => o.lost)}`);
}
return out.join('\n');
