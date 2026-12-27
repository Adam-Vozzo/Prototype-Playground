/**
 * How one comes by the Thread of Fate, in the real town through the real panel: for three readings, or, for whoever was paid before there was a thread,
 * the next time they talk to Quillon. And that it is only there with the Lens up and the notion worn.
 *
 *   node tools/underloom/shot.mjs --room selvage.town --hud --blind --script tools/underloom/checks/fate-gift.js
 */
const at = (p) => import('/src/prototypes/underloom/' + p + '.ts'),
  { commissionState, payCommission } = await at('sim/commissions'),
  { giveNotion } = await at('sim/notions'),
  hero = g.player,
  own = g.save.notions,
  jobs = g.save.commissions,
  out = [];
const check = (name, ok, more = '') => out.push(`${ok ? 'ok  ' : 'NOT '} ${name}${ok ? '' : ' ' + more}`);
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const $ = (s) => document.querySelector(s);
const pass = async (s) => {
  for (let i = 0; i < s * 30; i++) {
    g.run(1 / 30);
    if (i % 4 === 0) await tick();
  }
};
async function talk() {
  const e = g.things.all.find((e) => e.kind === 'quillon' && !e.gone),
    said = [];
  hero.place(e.pos.clone().add(hero.pos.clone().set(Math.sin(e.yaw) * (e.radius + 1.2), 0.05, Math.cos(e.yaw) * (e.radius + 1.2))), e.yaw + Math.PI);
  g.run(0.1);
  e.interact.use(g);
  await tick(20);
  for (let i = 0; i < 300 && g.ui.talking; i++) {
    const text = $('.ul-hear')?.textContent ?? '';
    if (text && said.at(-1) !== text) said.push(text);
    const list = [...document.querySelectorAll('.ul-talk-choices:not([hidden]) .ul-answer')];
    if (list.length) list.at(-1).click();
    else $('.ul-talk-label')?.click();
    await tick(4);
    g.run(1 / 60);
  }
  check('the talk closes', !g.ui.talking);
  return said.join(' / ');
}
g.save.events['#arrived'] = 1;
await pass(1);
await talk();
check('nothing for nothing', !own.fate);

// Earned now.
jobs['three-readings'] = 'done';
let said = '';
for (let i = 0; i < 3 && jobs['three-readings'] !== 'paid'; i++) said = await talk();
check('paid', commissionState(g, 'three-readings') === 'paid');
check('with the thread', own.fate === 1, JSON.stringify(own));
check('and not with the button', !own['button-eye']);
check('Quillon says what it does', /handle of your lens/.test(said), said);
said = await talk();
check('and gives it once', own.fate === 1 && !/bookmark/.test(said), said);

// Seen with the Lens up, and only then.
await pass(1);
check('no thread with the Lens down', !g.fate.shown, String(g.fate.shown));
g.input.press('lens', true);
await pass(1);
check('a thread with it up', g.fate.shown && g.fate.laid, String(g.fate.shown));
g.input.press('lens', false);
await pass(1.5);
check('gone again', !g.fate.shown);

// Paid long ago, with the button.
giveNotion(g, 'fate', -1);
check('taken off', !own.fate);
g.input.press('lens', true);
await pass(1);
check('no thread without the notion', !g.fate.shown);
g.input.press('lens', false);
await pass(0.5);
giveNotion(g, 'button-eye', 1, true);
said = '';
for (let i = 0; i < 3 && !own.fate; i++) said = await talk();
check('whoever was paid before gets it too', own.fate === 1);
check('and is told how it comes about', /bookmark/.test(said), said);
check('and keeps the button', own['button-eye'] === 1);

// The second job is paid at the board (sim/goods/places.ts), and is worth the button now.
jobs['as-they-were'] = 'done';
giveNotion(g, 'button-eye', -1, true);
payCommission(g, 'as-they-were');
check('the second job pays the button', jobs['as-they-were'] === 'paid' && own['button-eye'] === 1, `${jobs['as-they-were']} ${JSON.stringify(own)}`);
return out.join('\n');
