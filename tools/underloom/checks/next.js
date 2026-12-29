/**
 * What the town says of the place that comes next (story/next.ts), heard once each from the real people through the real panel: whoever comes home
 * at that stage hears it in the first talk, at once or called after them as they walk off, or, if that one ends in a question, the second; and never again.
 *
 *   node tools/underloom/shot.mjs --room selvage.town --hud --blind --script tools/underloom/checks/next.js
 */
const { nexts } = await import('/src/prototypes/underloom/story/next.ts'),
  { set } = await import('/src/prototypes/underloom/people/talk.ts'),
  hero = g.player,
  { save } = g,
  home = hero.pos.clone(),
  out = [];
const check = (name, ok, more = '') => out.push(`${ok ? 'ok  ' : 'NOT '} ${name}${ok ? '' : ' ' + more}`);
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const $ = (s) => document.querySelector(s);
const pass = async (s) => {
  for (let i = 0; i < s * 20; i++) {
    g.run(0.05);
    if (i % 4 === 0) await tick();
  }
};
const by = (k) => g.things.all.find((e) => e.kind === k && !e.gone);
async function talk(k) {
  const e = by(k),
    said = [];
  hero.place(e.pos.clone().add(hero.pos.clone().set(Math.sin(e.yaw) * (e.radius + 1.2), 0.05, Math.cos(e.yaw) * (e.radius + 1.2))), e.yaw + Math.PI);
  g.run(0.1);
  e.interact.use(g);
  await tick(20);
  for (let i = 0; i < 300 && g.ui.talking; i++) {
    // It is written with their name in front.
    const text = ($('.ul-hear')?.textContent ?? '').replace(/^[^:]{3,24}: /, ''),
      box = $('.ul-talk-body')?.getBoundingClientRect();
    if (text && said.at(-1) !== text) said.push(text);
    if (box && (box.top < 0 || box.bottom > innerHeight + 1)) check('fits the screen', false, text.slice(0, 60));
    const list = [...document.querySelectorAll('.ul-talk-choices:not([hidden]) .ul-answer')];
    if (list.length) list.at(-1).click();
    else $('.ul-talk-label')?.click();
    await tick(4);
    g.run(1 / 60);
  }
  check(`${k}: the talk closes`, !g.ui.talking);
  // And on, a few steps at a time, listening.
  hero.place(e.pos.clone().add(hero.pos.clone().set(Math.sin(e.yaw) * (e.radius + 4), 0.05, Math.cos(e.yaw) * (e.radius + 4))), e.yaw);
  for (let i = 0, still = 0; i < 200 && still < 25; i++) {
    g.run(0.1);
    still = $('.ul-toast.is-in') ? 0 : still + 1;
    const text = ($('.ul-toast.is-in')?.textContent ?? '').replace(/^[^:]{3,24}: /, '');
    if (text && said.at(-1) !== text) said.push(text);
    if (i % 5 === 0) await tick();
  }
  return said;
}
/** What has been done by then, on top of the stage before. */
const road = [
  ['with Wray’s pin', 'tacking', ['wood', 'grub']],
  ['with the Ladder', 'ladder', ['scissors']],
  ['after the Provost', '#dowager catch #caught bell #tuned #provost toll', ['cliff']],
  ['after the Reader', '#reader unpick', ['vinegar']],
  ['after the Dyer', '#pumps wick #dyer', ['black']],
  ['with the lead', 'plumb', ['pedals']],
  ['after the Treadler', '#left #right #treadler', ['sheet']],
];
// A room looked at by itself is given everything; this begins with what one has on first coming into town.
save.stitches.splice(0, Infinity, 'running');
for (const e of Object.keys(save.events)) delete save.events[e];
save.events['#snarl'] = save.events['#arrived'] = 1;
for (const k of ['oakum', 'quillon', 'hob', 'madder']) save.flags[`said.${k}.first`] = save.flags['met.' + k] = 1;
const ever = [];
for (const [stage, gives, ids] of road) {
  for (const t of gives.split(' ')) t[0] === '#' ? (save.events[t] = 1) : save.stitches.push(t);
  for (const id of ids) {
    const { who, lines } = nexts.find((x) => x.id === id),
      want = lines.map((l) => set(l.text));
    // They come and go while nobody is looking.
    hero.place(home, 0);
    for (let i = 0; i < 12 && !by(who); i++) (hero.place(home, i), await pass(1));
    if (!by(who)) {
      check(`${stage}: ${who} is in town`, false);
      continue;
    }
    let said = [],
      n = 0;
    while (n < 3 && !want.every((t) => said.includes(t))) ((said = await talk(who)), n++, ever.push(...said));
    check(`${stage}, ${who}, talk ${n}`, want.every((t) => said.includes(t)), said.join(' / '));
    out.push('       ' + want.join('\n       '));
    ever.push(...(await talk(who)));
  }
}
for (const x of nexts) for (const l of x.lines) check(`${x.id} is said once`, ever.filter((t) => t === set(l.text)).length === 1, String(ever.filter((t) => t === set(l.text)).length));
// Somebody who went to Wray before ever climbing up to Quillon: his first worry is the wood, and not the stitch past the Creel.
const meet = async (...has) => {
  save.stitches.splice(0, Infinity, ...has);
  for (const e of ['#dowager', '#caught', '#tuned', '#provost', '#pumps', '#dyer', '#left', '#right', '#treadler', '#reader']) delete save.events[e];
  for (const f of Object.keys(save.flags)) if (/^(said|met)\.quillon/.test(f)) delete save.flags[f];
  return (await talk('quillon')).join(' ');
};
const late = await meet('running', 'tacking'),
  early = await meet('running');
check('met after Wray, he speaks of the wood', /In Mothwood the Case-Makers/.test(late) && !/a stitch loose/.test(late), late);
check('met before, of the stitch', /a stitch loose|loose stitch/.test(early) && !/Mothwood/.test(early), early);
return out.join('\n') + `\n${out.filter((l) => l.startsWith('NOT')).length} wrong of ${out.filter((l) => /^(ok|NOT)/.test(l)).length}`;
