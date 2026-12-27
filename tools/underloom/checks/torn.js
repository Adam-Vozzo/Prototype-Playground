/**
 * One wakes with three stitches, and Mother Oakum sews on the other two the first time one talks to her. Games from before that have five all along.
 *
 *   node tools/underloom/shot.mjs --room selvage.town --hud --blind --script tools/underloom/checks/torn.js
 */
const { fitNotions } = await import('/src/prototypes/underloom/sim/notions.ts'),
  hero = g.player,
  out = [],
  $ = (s) => document.querySelector(s),
  tick = (ms = 0) => new Promise((r) => setTimeout(r, ms)),
  check = (name, ok, more = '') => out.push(`${ok ? 'ok  ' : 'NOT '} ${name}${ok ? '' : ' ' + more}`);
async function talk() {
  const e = g.things.all.find((e) => e.kind === 'oakum' && !e.gone),
    said = [];
  hero.place(e.pos.clone().add(hero.pos.clone().set(Math.sin(e.yaw) * (e.radius + 1.2), 0.05, Math.cos(e.yaw) * (e.radius + 1.2))), e.yaw + Math.PI);
  g.run(0.1);
  e.interact.use(g);
  await tick(20);
  for (let i = 0; i < 300 && g.ui.talking; i++) {
    const text = $('.ul-hear')?.textContent ?? '';
    if (text && said.at(-1)?.text !== text) said.push({ text, hp: `${hero.hp}/${hero.hpMax}` });
    const list = [...document.querySelectorAll('.ul-talk-choices:not([hidden]) .ul-answer')];
    if (list.length) list.at(-1).click();
    else $('.ul-talk-label')?.click();
    await tick(4);
    g.run(1 / 60);
  }
  check('the talk closes', !g.ui.talking);
  return said;
}
check('a game from before has five', hero.hpMax === 5, String(hero.hpMax));
g.save.flags.torn = 1;
fitNotions(g);
check('one wakes with three', hero.hpMax === 3 && hero.hp === 3, `${hero.hp}/${hero.hpMax}`);
hero.hp = 1;
const said = await talk();
check('she sews before she says anything else', /undone/.test(said[0]?.text), said[0]?.text);
check('and then there are five, all whole', hero.hpMax === 5 && hero.hp === 5, `${hero.hp}/${hero.hpMax}`);
for (let i = 0; i < 30; i++) (g.run(1 / 30), await tick(10));
check('a card says so', /Two Stitches of Health/.test(document.body.textContent));
const again = await talk();
check('she does it once', !again.some((s) => /undone/.test(s.text)));
out.push(...said.map((s) => `     ${s.hp}  ${s.text}`));
return out.join('\n');
