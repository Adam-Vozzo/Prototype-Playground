/**
 * The town as it is met: the real people in the real room, spoken to through the real panel with its own buttons. Everything anybody can say is
 * heard without a browser by tools/underloom/story/orders.mjs; this is only that the panel, the tray, the soup and the board do as they're told.
 *
 *   node tools/underloom/shot.mjs --room selvage.town --hud --blind --script tools/underloom/checks/people.js --query "part=1/2"
 *
 * Part 1: passing by, a blow, soup, a bed, a talk with each. Part 2: a job taken, done and paid, a stall, a scene skipped by its key.
 */
const part = new URLSearchParams(location.hash.split('?')[1]).get('part')?.[0] ?? '1';
const at = (p) => import('/src/prototypes/underloom/' + p + '.ts');
const { hasNews } = await at('story/news');
const hero = g.player,
  { flags } = g.save,
  out = [];
const check = (name, ok, more = '') => out.push(`${ok ? 'ok  ' : 'NOT '} ${name}${ok ? '' : ' ' + more}`);
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const $ = (s) => document.querySelector(s);
/** Down and up again: a key that is still down when a panel closes counts for nothing until it is let go. */
const escape = () => ['keydown', 'keyup'].forEach((t) => (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent(t, { code: 'Escape', key: 'Escape', bubbles: true })));
const pass = async (s) => {
  for (let i = 0; i < s * 20; i++) {
    g.run(0.05);
    if (i % 4 === 0) await tick();
  }
};
const by = (k) => g.things.all.find((e) => e.kind === k && !e.gone);
const front = (e, gap) => hero.pos.clone().set(e.pos.x + Math.sin(e.yaw) * (e.radius + gap), e.pos.y + 0.05, e.pos.z + Math.cos(e.yaw) * (e.radius + gap));
/** Talk until it closes. `want`: words of the answer to pick where there is one; else the last. Returns what was said. */
async function talk(k, want = []) {
  const e = by(k),
    said = [];
  if (!e) return null;
  hero.place(front(e, 1.2), e.yaw + Math.PI);
  g.run(0.1);
  e.interact.use(g);
  await tick(20);
  if (k === 'threes') {
    const shop = $('.ul-choose.is-in.is-shop');
    check('the first press shows goods without starting the talk', shop?.querySelector('.ul-row-cost') && !g.ui.talking && !flags['met.threes']);
    check('the bell waits on Talk', shop?.querySelector('.ul-shop-greeting .ul-news'));
    shop?.querySelector('.ul-shop-greeting button')?.click();
    await tick(20);
  }
  for (let i = 0; i < 240 && g.ui.talking; i++) {
    const text = $('.ul-hear')?.textContent ?? '';
    if (text && said.at(-1) !== text) said.push(text);
    const box = $('.ul-talk-body')?.getBoundingClientRect();
    if (box && (box.top < 0 || box.bottom > innerHeight + 1)) check('fits the screen', false, text.slice(0, 60));
    const list = [...document.querySelectorAll('.ul-talk-choices:not([hidden]) .ul-answer')];
    // Asked for once: soup is there to be had again.
    const pick = list.find((b) => want.some((w) => b.textContent.includes(w)));
    if (pick) want = [];
    if (list.length) (pick ?? list.at(-1)).click();
    else $('.ul-talk-label')?.click();
    await tick(4);
    g.run(1 / 60);
  }
  check(`${k}: the talk closes`, !g.ui.talking);
  if (k === 'threes') {
    check('hearing the Three puts the bell out', !hasNews(g, k, g.area.room));
    g.save.commissions['sleep-beat'] = 'done';
    check('an errand ready to pay lights it without paying', hasNews(g, k, g.area.room) && !flags['said.threes.slept']);
    delete g.save.commissions['sleep-beat'];
  }
  return said;
}
const who = ['oakum', 'quillon', 'threes', 'hob'];
g.save.events['#arrived'] = 1;
await pass(1);
if (part === '1') {
  for (const k of who) {
    const e = by(k);
    check(`${k} is at home`, e);
    if (!e) continue;
    hero.place(front(e, k === 'hob' ? 7 : 12), 0);
    // Hob stands where one comes in, so he will have said it once already, and he waits a while before he says another.
    await pass(k === 'hob' ? 27 : 4);
    hero.place(front(e, 2), e.yaw + Math.PI);
    await pass(1.4);
    check(`${k} says something as you pass`, [...document.querySelectorAll('.ul-toast')].some((t) => t.textContent.includes(':')), `${hero.pos.distanceTo(e.pos).toFixed(1)} m off, ${(hero.pos.y - e.pos.y).toFixed(1)} up`);
    const said = await talk(k);
    check(`${k} says something new`, said?.length > 1, said?.join(' / '));
  }
  const hob = by('hob');
  hob?.hit({ kind: 'strike', at: hob.pos.clone(), dir: hero.vel.clone().set(0, 0, 1), from: hero, damage: 1 }, g);
  check('Hob minds being struck', flags['hit.hob'] === 1 && !hob.gone);
  hero.hp = hero.hpMax - 2;
  const soup = flags.soup ?? 0;
  await talk('oakum', ['soup']);
  await pass(0.5);
  check('the soup mends one stitch', flags.soup === soup + 1 && hero.hp === hero.hpMax - 1, String(hero.hp));
} else {
  const { commissions, onBoard } = await at('sim/commissions'),
    { openShop } = await at('sim/shop'),
    { directorOf } = await at('story/index'),
    up = onBoard(g);
  check('there are slips on the board', up.length > 1, String(up.length));
  const job = commissions.find((c) => c.id === 'one-toll-off');
  g.save.commissions[job.id] = 'done';
  const had = g.save.lint + (hero.lint ?? 0);
  for (let i = 0; i < 3 && g.save.commissions[job.id] !== 'paid'; i++) await talk('hob');
  check('Hob pays for his bells', g.save.commissions[job.id] === 'paid');
  check('and it is in the purse', g.save.lint + (hero.lint ?? 0) > had);
  check('and the town is different', flags[job.mends]);
  hero.lint = 400;
  const trade = openShop(g);
  await tick(60);
  const goods = [...document.querySelectorAll('.ul-choose.is-in .ul-row:not([aria-disabled="true"])')];
  check('the tray has things on it', goods.length > 1);
  goods[0]?.click();
  await tick(60);
  g.run(0.2);
  for (let i = 0; i < 6 && g.ui.busy; i++) {
    escape();
    await tick(40);
    g.run(0.1);
  }
  check('one was bought', hero.lint < 400 || Object.keys(g.save.notions).length > 0 || hero.notions.size > 0);
  await Promise.race([trade, tick(500)]);
  for (let i = 0; i < 10 && g.ui.busy; i++) {
    escape();
    await pass(0.5);
  }
  check('nothing is left open', !g.ui.busy, document.activeElement?.className);
  const scene = directorOf(g).play(async (s) => {
    await s.caption('Somebody has something to say, at some length, and it can wait.', 60);
    await s.wait(60);
  });
  await pass(1);
  check('the words are in the bar', $('.ul-scene-words.is-in')?.textContent.startsWith('Somebody'));
  check('nothing else is in the picture', getComputedStyle($('.ul-hud')).opacity === '0');
  g.input.press('use');
  await pass(1);
  g.input.press('use', false);
  check('holding the key skips it', (await Promise.race([scene, tick(400).then(() => 'no')])) === true);
  await pass(0.3);
  check('and the hero can walk', !directorOf(g).on && !$('.ul').classList.contains('is-scene'));
}
return out.join('\n') + `\n${out.filter((l) => l.startsWith('NOT')).length} wrong of ${out.length}`;
