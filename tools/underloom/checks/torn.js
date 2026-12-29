/**
 * One wakes with three stitches, and Mother Oakum sews on the other two the first time one talks to her, one after the other, before she says why one
 * was sent for. Skipped, they are there all the same. Games from before that have five all along.
 *
 *   node tools/underloom/shot.mjs --room selvage.town --hud --blind --script tools/underloom/checks/torn.js
 */
const { fitNotions } = await import('/src/prototypes/underloom/sim/notions.ts'),
  { directorOf } = await import('/src/prototypes/underloom/story/scenes.ts'),
  hero = g.player,
  out = [],
  tick = (ms = 0) => new Promise((r) => setTimeout(r, ms)),
  check = (name, ok, more = '') => out.push(`${ok ? 'ok  ' : 'NOT '} ${name}${ok ? '' : ' ' + more}`);
/** Talk to her until nobody has anything more to say. What was said, how many stitches there were at each, and which cards were seen. */
async function talk(skip = false) {
  const e = g.things.all.find((e) => e.kind === 'oakum' && !e.gone),
    seen = { said: [], counts: [], cards: [], scene: false };
  hero.place(e.pos.clone().add(hero.pos.clone().set(Math.sin(e.yaw) * (e.radius + 1.2), 0.05, Math.cos(e.yaw) * (e.radius + 1.2))), e.yaw + Math.PI);
  g.run(0.1);
  e.interact.use(g);
  let idle = 0;
  for (let i = 0; i < 6000 && idle < 50; i++) {
    const on = directorOf(g).on,
      text = document.querySelector('.ul-hear')?.textContent ?? '',
      card = document.querySelector('.ul-got.is-in')?.textContent ?? '',
      count = `${hero.hp}/${hero.hpMax}`;
    seen.scene ||= on;
    if (seen.counts.at(-1) !== count) seen.counts.push(count);
    if (g.ui.talking && text && seen.said.at(-1)?.text !== text) seen.said.push({ text, count });
    if (card && !seen.cards.includes(card)) seen.cards.push(card);
    if (skip && on && i > 20) directorOf(g).skip();
    idle = on || g.ui.talking || card ? 0 : idle + 1;
    const list = [...document.querySelectorAll('.ul-talk-choices:not([hidden]) .ul-answer')];
    if (g.ui.talking) (list.at(-1) ?? document.querySelector('.ul-talk-label'))?.click();
    await tick(4);
    g.run(1 / 30);
  }
  check('it comes to an end', idle >= 50);
  return seen;
}
const board = () => ((g.save.flags.torn = 1), delete g.save.flags['oakum.sewn'], fitNotions(g));
check('a game from before has five', hero.hpMax === 5, String(hero.hpMax));
board();
check('one wakes with three', hero.hpMax === 3 && hero.hp === 3, `${hero.hp}/${hero.hpMax}`);
hero.hp = 1;
const first = await talk();
check('she sews before she says anything else', first.scene && /undone/.test(first.said[0]?.text), first.said[0]?.text);
check('one place fills, and then the other', first.counts.map((s) => s.split('/')[1]).join() === '3,4,5', first.counts.join(' '));
check('and then all five are whole', hero.hpMax === 5 && hero.hp === 5, `${hero.hp}/${hero.hpMax}`);
check('why one was sent for comes after', first.said.some((s, i) => i > 1 && /Oakum/.test(s.text)));
check('a card says so', first.cards.some((s) => /Two Stitches of Health/.test(s)), first.cards.join(' | '));
check('and it is the first of them', /Two Stitches of Health/.test(first.cards[0] ?? ''), first.cards.join(' | '));
const again = await talk();
check('she does it once', !again.scene && !again.said.some((s) => /undone/.test(s.text)));
board();
const cut = await talk(true);
check('skipped, both are there', cut.scene && hero.hpMax === 5 && hero.hp === 5, `${hero.hp}/${hero.hpMax}`);
check('and the hero can walk again', !directorOf(g).on && g.things.all.some((e) => e.kind === 'oakum' && e.interact));
out.push(...first.said.map((s) => `     ${s.count}  ${s.text}`));
return out.join('\n');
