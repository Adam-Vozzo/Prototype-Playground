/**
 * One opponent met cold: so many real tries with so few stitches, by the four who play for us. Who wins, who dies, how soon, and of what.
 *
 *   node tools/underloom/shot.mjs --room thrums.knot --blind --script tools/underloom/boss/cold.js --query "who=snarl&hp=3&tries=4"
 *
 * styles=middling+masher+careful+idler   thread: how much they come in with
 * loose=60,30,60,2.2+80,40,80,2.2   the Snarl only: tries at how much shakes it loose in each phase and for how long it lies (LOOSE in bosses/snarl.ts)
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
const { LOOSE } = await import('/src/prototypes/underloom/bosses/snarl.ts');
for (const loose of (q.get('loose') ?? '').split(/[+ ]/)) for (const style of (q.get('styles') ?? 'middling+masher+careful').split(/[+ ]/)) {
  const all = [];
  if (loose) {
    const [a, b, c, lies] = loose.split(',').map(Number);
    Object.assign(LOOSE, { need: [a, b, c], lies: [lies, lies, lies] });
    out.push('loose ' + loose);
  }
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
    // What is left of it, all its phases together, when one was last on one's feet.
    const of = (n) => f.plan.phases.slice(n).reduce((a, p) => a + p.hp, 0);
    let left = 1;
    const o = await play(g, f, style, 240, () => void (p.hp > 0 && f.on && (left = (Math.max(0, f.hp) + of(f.phase + 1)) / of(0))));
    o.left = o.won ? 0 : left;
    all.push(o);
    out.push(`  ${style} ${seed}: ${o.how}, ${o.seconds} s, phase ${o.phases.length}, lost ${o.lost}, mended ${o.mended}, put down ${o.downs}, left ${Math.round(o.left * 100)}% ${JSON.stringify(o.by)}`);
  }
  const mean = (f) => (all.reduce((a, o) => a + f(o), 0) / Math.max(1, all.length)).toFixed(1);
  out.push(`${style}: won ${all.filter((o) => o.won).length} of ${all.length}, ${mean((o) => o.seconds)} s, lost ${mean((o) => o.lost)}, left of it when beaten ${Math.round((100 * all.reduce((a, o) => a + o.left, 0)) / Math.max(1, all.filter((o) => !o.won).length))}%`);
}
return out.join('\n');
