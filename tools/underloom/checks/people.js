/**
 * Everyone in Selvage, talked to through the real panel by its own buttons until they have nothing new to say, then the
 * errands that end in something happening: soup, a bed, the tray, four payments, and Hob's gate.
 *
 *   node tools/underloom/shot.mjs --area selvage --hud --script tools/underloom/checks/people.js
 *   (add --size 390x844 for a phone)
 *
 * Takes about a minute. `failed` should say 'nothing'.
 */
const at = (p) => import('/src/prototypes/underloom/' + p + '.ts');
const [{ exchanges }, { commissionState }, { spawn }] = await Promise.all(['people/lines', 'sim/commissions', 'fauna/fauna'].map(at));
const who = ['oakum', 'quillon', 'threes', 'hob'],
  jobs = ['live-nib', 'three-readings', 'five-bells', 'sleep-beat'];
const hero = g.player,
  { flags } = g.save,
  failed = [],
  lines = {},
  picked = {},
  heard = {};
const expect = (ok, what) => void (ok || failed.push(what));
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const $ = (s) => document.querySelector(s),
  answers = () => [...document.querySelectorAll('.ul-talk-choices:not([hidden]) .ul-answer')],
  word = (b) => b.lastElementChild.textContent,
  on = () => $('.ul-talk-label').click();
const by = (k) => g.things.all.find((e) => e.kind === k);
const before = (e, gap) => hero.pos.clone().set(e.pos.x + Math.sin(e.yaw) * (e.radius + gap), e.pos.y + 0.05, e.pos.z + Math.cos(e.yaw) * (e.radius + gap));
const people = Object.fromEntries(who.map((k) => [k, by(k)]));
let nib = null;
for (const k of who) expect(people[k], `${k} is not at home`);

/** One whole conversation. `want` picks the answer; without it, whichever hasn't been tried. Returns how many were new. */
async function chat(k, want) {
  const e = people[k];
  hero.place(before(e, 1.2), e.yaw + Math.PI);
  if (nib && commissionState(g, 'live-nib') !== 'paid') {
    // Being put somewhere empties your arms.
    hero.carrying = nib;
    nib.carriedBy = hero;
  }
  e.interact.use(g);
  let fresh = 0,
    same = 0,
    last = '';
  for (let i = 0; i < 500 && g.ui.talking; i++) {
    const top = [...document.querySelectorAll('[role=dialog]')].pop();
    if (top && !top.classList.contains('ul-talk')) {
      // The tray, laid on top.
      heard.tray = top.textContent.slice(0, 80);
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
      g.run(0.05);
      await tick();
      continue;
    }
    const text = $('.ul-hear').textContent;
    if (text !== last) same = 0;
    else if (++same > 12) {
      failed.push('stuck at: ' + text);
      break;
    }
    last = text;
    (lines[k] ??= new Set()).add(text);
    on();
    const box = $('.ul-talk-body')?.getBoundingClientRect();
    expect(!box || (box.top >= 0 && box.bottom <= innerHeight + 1), 'off the screen: ' + text.slice(0, 60));
    const list = answers();
    if (!list.length) on();
    else {
      const seen = (picked[k] ??= new Set()),
        pick = want ? list.find((b) => want.some((w) => word(b).includes(w))) : list.find((b) => !seen.has(word(b)));
      if (pick && !seen.has(word(pick))) fresh++;
      seen.add(word(pick ?? list.at(-1)));
      (pick ?? list.at(-1)).click();
    }
    await tick();
  }
  // Whatever it led to: a night's sleep, a question about one.
  for (let i = 0; i < 40 && g.ui.busy; i++) {
    g.run(0.1);
    await tick();
    [...document.querySelectorAll('[role=dialog]')].pop()?.querySelector('button')?.click();
  }
  await tick(30);
  g.run(0.1);
  return fresh;
}
async function round(names = who, most = 24, least = 2) {
  for (const k of names) for (let i = 0; i < most; i++) if (!(await chat(k)) && i >= least) break;
}

/* ---------- barks, and a blow ---------- */
g.run(4);
const toasts = () => [...document.querySelectorAll('.ul-toast')].map((t) => t.textContent);
for (const k of who) {
  const e = people[k];
  hero.place(before(e, 12), 0);
  g.run(4);
  hero.place(before(e, 2.4), e.yaw + Math.PI);
  g.run(1);
  heard[k] = toasts().findLast((t) => t.startsWith(e.name === 'hob' ? 'Sexton' : '') && t.includes(':'));
  expect(heard[k], `${k} said nothing as you passed`);
}
people.hob.hit({ kind: 'swing', at: people.hob.pos.clone(), dir: hero.vel.clone().set(0, 0, 1), from: hero, damage: 1 }, g);
g.run(1);
expect(flags['hit.hob'] === 1 && !people.hob.gone, 'Hob did not mind being struck');

/* ---------- soup and a bed ---------- */
hero.food = 2;
hero.hp = 2;
await chat('oakum', ['soup']);
const fed = hero.food;
expect(fed > 2, 'the soup did nothing');
hero.food = 7;
await chat('oakum', ['sleep here']);
for (let i = 0; i < 20 && !flags.nights; i++) {
  g.run(0.1);
  await tick(30);
}
expect(hero.food === 7 - hero.foodSleep && hero.hp === hero.hpMax && flags.nights === 1, `a bad night: food ${hero.food}, hp ${hero.hp}, nights ${flags.nights}`);

/* ---------- everything they have to say ---------- */
const go = g.go,
  went = [];
g.go = async (area) => void went.push(area);
await round(who, 24, 7);
expect(flags['gate.sampler'] === 1 && went[0] === 'sampler', 'Hob did not open the gate');
flags['been.sampler'] = 1;
await round();
for (const cause of ['beat', 'bite', 'fall', 'burn']) {
  flags['death.' + cause] = 1;
  flags.deaths = (flags.deaths ?? 0) + 1;
  await round(who, 3);
}
hero.notions.set('felt', 5);
hero.lint = 80;
for (let i = 0; i < 12; i++) g.save.log['x' + i] ??= 1;
await round(who, 6);
for (const k of who) people[k].hit({ kind: 'swing', at: people[k].pos.clone(), dir: hero.vel.clone().set(0, 0, 1), from: hero, damage: 1 }, g);
await round(who, 2);
hero.food = 1;
hero.hp = 1;
await round(['oakum'], 4);
hero.hp = hero.hpMax;
nib = await spawn(g, 'nib', before(people.oakum, 1), { mood: 'tame' });
// One of Selvage's own is turned away, and the job stays open.
nib.resident = true;
await chat('oakum');
expect(!nib.gone && commissionState(g, 'live-nib') !== 'paid', "Oakum took one of Selvage's own");
nib.resident = false;
await round(['quillon', 'threes', 'hob', 'oakum'], 2);
expect(commissionState(g, 'live-nib') === 'paid', 'Oakum did not take the Nib');
for (const j of jobs) if (commissionState(g, j) !== 'paid') g.save.commissions[j] = 'done';
await round(who, 10);
for (let i = 0; i < 4; i++) for (const k of who) await chat(k);
for (const j of jobs) expect(commissionState(g, j) === 'paid', j + ' was not paid');
g.cycle.call();
g.run(0.2);
await round(who, 2);
expect(heard.tray, 'the Three did not open the tray');
const kinds = {};
for (const k of who) {
  const all = exchanges(k);
  kinds[k] = `${all.length} exchanges, ${lines[k].size} lines`;
  for (const x of all) expect(flags[`said.${k}.${x.id}`], `${k} never got to say "${x.id}"`);
}
g.go = go;
return JSON.stringify({ heard, kinds, fed: '2 to ' + fed, went, failed: failed.length ? failed : 'nothing' }, null, 1);
