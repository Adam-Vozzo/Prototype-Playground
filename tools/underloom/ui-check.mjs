#!/usr/bin/env node
/**
 * Plays with Underloom's interface the way a person would: real keys, real touches, a pretend pad.
 *
 *   node tools/underloom/ui-check.mjs [map|menu|basket|talk|lens|bench|hints|words|trips|slots|prefs|cards|logbook|pad|touch|sizes|all] [--shots dir] [--size 320x568,360x640]
 *   (several at once with commas: slots,prefs)
 *
 * Prints one line per check and exits 1 if any fail. Needs Playwright: node tools/underloom/browser.mjs --install
 * Shares the browser queue with shot.mjs (queue.mjs).
 */
import { mkdirSync } from 'node:fs';
import { launch, server } from './browser.mjs';
import { bundle, serve } from './bundle.mjs';
import { take } from './queue.mjs';

const part = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'all';
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
/** `--size 320x568,360x640`: only those, for the `sizes` part. */
const only = process.argv.includes('--size') ? process.argv[process.argv.indexOf('--size') + 1] : null;
if (shots) mkdirSync(shots, { recursive: true });
const base = await server();

let bad = 0;
const ok = (name, pass, more = '') => {
  if (!pass) bad++;
  console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${more === '' ? '' : `  (${typeof more === 'string' ? more : JSON.stringify(more)})`}`);
};

const dir = await bundle();
await take();
const browser = await launch();

/** A page with the game stopped; `step(n)` moves it on. */
async function open(size, { touch = false, query = 'area=selvage&debug=1&halt=1', dpr = 1, save = null, reduced = false } = {}) {
  const [width, height] = size.split('x').map(Number);
  const ctx = await browser.newContext({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    deviceScaleFactor: dpr,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  await serve(ctx, base, () => dir);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => ok('no page error', false, e.message));
  await page.addInitScript((s) => {
    if (s && !localStorage.getItem('underloom:v2')) localStorage.setItem('underloom:v2', JSON.stringify(s));
  }, save);
  for (let tries = 0; ; tries++) {
    await page.goto(`${base}#/underloom?${query}`);
    await page.waitForFunction(() => window.__loom || document.querySelector('.host-status.is-error'), null, { timeout: 60000 });
    const wrong = await page.evaluate(() => (window.__loom ? '' : document.querySelector('.host-status').textContent));
    if (!wrong) break;
    console.log(`     the page would not start: ${wrong.slice(0, 160)}`);
    if (tries > 4) throw new Error('gave up on the page');
    await page.waitForTimeout(8000);
    await page.reload();
  }
  // somebody else's half-done file is not our business
  await page.addStyleTag({ content: 'vite-error-overlay { display: none !important }' });
  await page.evaluate(() => window.__loom.run(0.2));
  // Two things to meet: somebody to talk to, and something to read.
  await page.evaluate(async () => {
    const g = window.__loom,
      { prop } = await __import('/src/prototypes/underloom/sim/props.ts');
    const at = g.player.pos.clone();
    const yaw = g.player.yaw;
    const e = prop(g, 'bell', at.clone().add({ x: Math.sin(yaw) * 5, y: 0, z: Math.cos(yaw) * 5 }));
    e.update = () => e.node.position.copy(e.pos);
    e.scan = () => ({ id: 'test-bell', title: 'Test Bell', sort: 'MECHANISM · BELL', tone: 'lore', text: 'It rings when it is struck, which is all anyone ever asked of it. It has started asking things back.', facts: ['Pitch: low', 'Mood: patient'] });
    window.E = e;
    g.run(0.1);
  });
  const step = (n = 3) => page.evaluate((n) => window.__loom.run(n / 60 - 0.002), n);
  const see = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && e.checkVisibility({ opacityProperty: false, visibilityProperty: true }); }, sel);
  const js = (f, a) => page.evaluate(f, a);
  const shoot = async (name) => {
    if (!shots) return;
    await page.waitForTimeout(400);
    await js(() => {
      const g = window.__loom;
      g.draw();
      const im = document.querySelector('.shot-im') ?? Object.assign(new Image(), { className: 'shot-im' });
      im.src = g.renderer.domElement.toDataURL('image/png');
      im.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
      g.renderer.domElement.after(im);
      return im.decode();
    });
    await page.screenshot({ path: `${shots}/${name}.png` });
  };
  return { page, ctx, step, see, js, shoot };
}
const lines = () => [
  { who: 'Sexton Hob', text: 'I kept this gate shut for forty years.' },
  {
    who: 'Sexton Hob',
    text: 'Then somebody asked me to open it.',
    choices: [
      { label: 'Open it', then: () => void (window.picked = 'open') },
      { label: 'What is past it?', then: () => ((window.picked = 'ask'), (window.__loom.player.lint += 3), [{ who: 'Sexton Hob', text: 'More of it.' }]) },
    ],
  },
];

/** Pretend somebody has walked `share` of the world outward from where a game begins: rooms, doors, things left, a pin, the way back. */
const learnSome = (share) =>
  `(async () => {
    const g = window.__loom, { atlasOf, knownOf } = await __import('/src/prototypes/underloom/ui/known.ts');
    const a = atlasOf(g), m = knownOf(g), q = ['thrums.heap'], met = new Set(q), via = {};
    for (let i = 0; q.length && i < a.rooms.size * ${share}; i++) {
      const id = q.shift();
      m.rooms[id] = 2;
      for (const d of a.rooms.get(id).doors) {
        const to = a.across(d, id), n = [...d.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 1009, 7) % 6;
        if (met.has(to)) continue;
        if (!n) { m.doors[d.id] = d.kind === 'seal' ? 2 : 1; continue; }
        met.add(to); via[to] = [d.id, id]; q.push(to);
      }
    }
    for (const d of a.doors.values()) if (m.rooms[d.a] === 2 && m.rooms[d.b] === 2) m.doors[d.id] = 3; else if ((m.rooms[d.a] === 2 || m.rooms[d.b] === 2) && !m.doors[d.id]) m.doors[d.id] = 1;
    for (const r of a.rooms.values()) if (!m.rooms[r.id] && r.region.id === 'thrums' && r.plan.role !== 'secret') m.rooms[r.id] = 1;
    for (const r of a.rooms.values()) if (m.rooms[r.id] === 2) for (const i of (r.plan.items ?? []).slice(0, 1)) m.items[i.id] = r.plan.at ?? [0, 0, 0];
    m.rooms['selvage.town'] = 2;
    m.people.hob = { room: 'selvage.town', at: [4, -14, 0], name: 'Sexton Hob' };
    window.K = { a, m };
    g.run(1.8);
    return Object.keys(m.rooms).length;
  })()`;

/* ---------- keyboard and mouse ---------- */
function keys({ page, step, js }) {
  const key = async (k, n = 3) => {
    await page.keyboard.down(k);
    await step(2);
    await page.keyboard.up(k);
    await step(n);
  };
  const focus = () => js(() => document.activeElement?.textContent ?? '');
  return { key, focus };
}
async function map() {
  const o = await open('1280x720'),
    { page, step, see, js, shoot, ctx } = o,
    { key } = keys(o);
  await js(learnSome(0.45));
  const title = () => js(() => document.querySelector('.ul-map-title').textContent),
    name = () => js(() => document.querySelector('.ul-map-card:not([hidden]) .ul-map-name')?.textContent ?? ''),
    lines = (sel) => js((q) => [...document.querySelectorAll(q)].map((e) => e.textContent), sel);
  // The first look, timed without the game's own step: laying out, words and picture.
  // The middle one of three, as other people's work on the same machine comes and goes.
  const opens = [];
  for (let i = 0; i < 3; i++) {
    if (i) {
      await key('KeyM');
      await page.waitForTimeout(260);
      await step(4);
    }
    opens.push(await js(first));
  }
  const ms = opens.sort((a, b) => a - b)[1];
  function first() {
    const g = window.__loom,
      step = g.ui.update.bind(g.ui);
    let t = 0;
    g.ui.update = (...a) => {
      const q = performance.now();
      step(...a);
      t += performance.now() - q;
    };
    g.input.press('map');
    g.run(0.016);
    g.input.press('map', false);
    g.ui.update = step;
    const q = performance.now();
    g.ui.draw(g.renderer);
    return Math.round(t + performance.now() - q);
  }
  ok('the map opens in under 100 ms, even with no graphics card', (await see('.ul-map.is-in')) && ms < 100, ms + ' ms');
  ok('on the room you are in, which is chosen', (await title()) === 'Selvage' && (await name()) === 'Selvage', await name());
  const t0 = await js(() => window.__loom.time);
  await step(30);
  const t1 = await js(() => window.__loom.time);
  ok('time stops behind it', t1 - t0 < 0.01, [t0, t1]);
  await shoot('map-place');
  const seen = new Set([await name()]);
  for (const k of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight']) {
    await key(k, 12);
    seen.add(await name());
  }
  ok('arrows go from room to room', seen.size >= 3, [...seen]);
  const doors = await lines('.ul-map-door-to');
  ok('a room lists the ways out you have seen, and only the names of rooms you know', doors.length > 0 && (await js(() => [...document.querySelectorAll('.ul-map-door.is-loose .ul-map-door-to, .ul-map-door.is-stopped .ul-map-door-to')].every((e) => /Not tried yet|It stopped you/.test(e.textContent)))), doors);
  await key('KeyX');
  ok('X sticks a pin in, with four shapes to choose from', (await js(() => window.K.m.pins.length)) === 1 && (await js(() => document.querySelectorAll('.ul-map-pin').length)) === 4);
  await js(() => document.querySelectorAll('.ul-map-pin')[3].click());
  ok('and it changes shape', (await js(() => window.K.m.pins[0].shape)) === 'cross');
  await js(() => document.querySelector('.ul-map-surface').focus());
  await key('KeyX');
  ok('X again takes it out', (await js(() => window.K.m.pins.length)) === 0);
  await js(() => (window.K.m.pins = Object.keys(window.K.m.rooms).filter((r) => r !== 'selvage.town').slice(0, 6).map((room) => ({ room, at: [0, 0, 0], shape: 'ball' }))));
  await key('KeyC');
  await key('KeyX');
  ok('there are six pins and no more, and it says so', (await js(() => window.K.m.pins.length)) === 6 && /All 6 pins/.test(await js(() => document.querySelector('.ul-map-sub').textContent)));
  await js(() => (window.K.m.pins = []));
  await key('KeyV', 40);
  await js(() => window.__loom.draw());
  ok('V shows the whole loom, a name to every place you have been', (await title()) === 'The whole loom' && (await lines('.ul-map-region')).length >= 6, await lines('.ul-map-region'));
  ok('no name sits on another', await js(() => {
    const r = [...document.querySelectorAll('.ul-map-region')].map((e) => e.getBoundingClientRect());
    return r.every((a, i) => r.slice(i + 1).every((b) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top + 8 || b.bottom <= a.top + 8));
  }));
  await shoot('map-whole');
  await js(() => [...document.querySelectorAll('.ul-map-region')].find((e) => /Thrums/.test(e.textContent)).click());
  await step(40);
  ok('a name takes you to its place', (await title()) === 'The Thrums', await title());
  await key('KeyL', 40);
  const finds = await lines('.ul-map-card .ul-map-door');
  ok('L includes the spool now in reach even when every door has been used', finds.some((s) => /Catch Stitch.*spool/.test(s)), finds);
  await key('KeyL');
  await js(() => {
    const { a, m } = window.K;
    for (const r of a.rooms.values()) if (r.region.id === 'thrums')
      for (const i of r.plan.items ?? []) if (m.items[i.id]) window.__loom.save.taken[i.id] = 1;
  });
  await key('KeyL', 40);
  ok('L says so when there are no loose ends', /Loose ends/.test(await name()) && !(await lines('.ul-map-card .ul-map-door')).length);
  await key('Escape');
  await key('KeyV', 40);
  await js(() => [...document.querySelectorAll('.ul-map-region')].find((e) => /Mothwood/.test(e.textContent)).click());
  await step(40);
  await key('KeyL', 40);
  const ends = await lines('.ul-map-card .ul-map-door');
  ok('and lists them where there are', ends.length > 0, ends);
  await shoot('map-ends');
  await key('Escape');
  await key('KeyK');
  ok('K explains the marks', await see('.ul-map-key'));
  await key('Escape');
  ok('Esc puts the marks away first', !(await see('.ul-map-key')) && (await see('.ul-map.is-in')));
  // turning, by hand and by key
  const yaw = () => js(() => window.__loom.ui.map().yaw);
  const y0 = await yaw();
  await page.mouse.move(500, 400);
  await page.mouse.down();
  await page.mouse.move(620, 410, { steps: 4 });
  await page.mouse.up();
  ok('dragging turns it, and is not a click', Math.abs((await yaw()) - y0) > 0.3, (await yaw()) - y0);
  await page.keyboard.down('KeyQ');
  await step(20);
  await page.keyboard.up('KeyQ');
  const y1 = await yaw();
  await step(10);
  ok('Q turns it for as long as it is held', y1 !== y0 && (await yaw()) === y1);
  const d0 = await js(() => window.__loom.ui.map().dist);
  await page.mouse.wheel(0, -400);
  await page.waitForTimeout(80);
  ok('the wheel brings it closer', (await js(() => window.__loom.ui.map().dist)) < d0);
  await key('KeyM');
  await page.waitForTimeout(260);
  await step(4);
  ok('M closes it, and the game hears keys again', !(await see('.ul-map')) && !(await js(() => window.__loom.input.blocked)));
  // the board
  const told = await js(() => {
    const g = window.__loom,
      n = Object.keys(window.K.m.rooms).length;
    g.ui.board('crown');
    g.run(0.05);
    return [n, Object.keys(window.K.m.rooms).length, Object.values(window.K.m.rooms).filter((v) => v === 1).length];
  });
  ok('reading a board adds its rooms in outline', told[1] > told[0] && (await title()) === 'The Crown', told);
  await step(100);
  await shoot('map-board');
  await key('KeyM');
  await ctx.close();

  // fingers
  const t = await open('390x844', { touch: true, dpr: 2 });
  await t.js(learnSome(0.45));
  await t.js(() => (window.__loom.input.device = 'touch'));
  await t.step(3);
  await t.page.tap('.ul-thumb-map');
  await t.step(20);
  ok('touch: the Map button opens it', await t.see('.ul-map.is-in'));
  const cdp = await t.ctx.newCDPSession(t.page);
  const touches = async (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const far = await t.js(() => window.__loom.ui.map().dist);
  await touches('touchStart', [150, 250], [240, 250]);
  for (let i = 1; i <= 5; i++) await touches('touchMove', [150 - i * 12, 250], [240 + i * 12, 250]);
  await touches('touchEnd');
  ok('touch: two fingers bring it closer', (await t.js(() => window.__loom.ui.map().dist)) < far * 0.8);
  await t.step(20);
  await t.shoot('map-phone');
  await t.ctx.close();
}
async function menu() {
  const o = await open('1280x720'),
    { page, step, see, js, ctx } = o,
    { key, focus } = keys(o);

  await key('Escape');
  ok('Esc opens the menu', (await see('.ul-menu.is-in')) && (await js(() => window.__loom.input.blocked && window.__loom.ui.busy)));
  ok('the first item has focus', (await focus()) === 'Resume', await focus());
  const t0 = await js(() => window.__loom.time);
  await step(30);
  ok('time stops behind the menu', (await js(() => window.__loom.time)) - t0 < 0.01);
  await key('ArrowDown');
  ok('arrow keys move', /Map/.test(await focus()), await focus());
  await key('ArrowDown');
  await key('Enter');
  ok('Enter opens the logbook', await see('.ul-leaf .ul-log'));
  await key('Escape');
  ok('Esc closes the page and gives the focus back to its name', !(await see('.ul-leaf')) && /Logbook/.test(await focus()), await focus());
  for (let i = 0; i < 6 && !/Settings/.test(await focus()); i++) await key('ArrowDown');
  await key('Enter');
  ok('Settings open', await see('.ul-leaf-settings .ul-binds'));
  await key('BracketRight');
  ok('] turns to Sound', (await see('.ul-leaf-settings .ul-range')) && /Sound/.test(await js(() => document.querySelector('.ul-tab[aria-selected=true]').textContent)));
  const before = await js(() => window.__loom.save.settings.sound);
  await js(() => document.querySelector('.ul-leaf-settings .ul-range').focus());
  await page.keyboard.press('ArrowLeft');
  ok('a slider answers to the keys', (await js(() => window.__loom.save.settings.sound)) < before);
  await key('BracketRight');
  await key('BracketRight');
  await js(() => [...document.querySelectorAll('.ul-seg label')].find((l) => /480/.test(l.textContent))?.click());
  ok('sharpness changes at once', (await js(() => window.__loom.save.settings.pixels)) === 480);
  const inside = [];
  for (let i = 0; i < 24; i++) {
    await page.keyboard.press('Tab');
    inside.push(await js(() => !!document.activeElement.closest('.ul-menu')));
  }
  ok('Tab stays inside the menu', inside.every(Boolean));
  await key('Escape');
  ok('Esc closes the page first', !(await see('.ul-leaf')) && (await see('.ul-menu')), await focus());
  await key('Escape');
  await page.waitForTimeout(260);
  await step(3);
  ok('Esc again resumes, and the game hears keys again', !(await see('.ul-menu')) && !(await js(() => window.__loom.input.blocked)));
  await ctx.close();
}
/** Halfway through a game, in the basket: patches, notions, heads, a few stitches. */
const stock = `(async () => {
  const g = window.__loom, s = g.save, N = await __import('/src/prototypes/underloom/sim/notions.ts');
  Object.assign(N.kitOf(g), { patches: 7, spools: 3, tempers: 2, pockets: 2, pins: 1, worn: ['thimble', 'kitetail', 'tape', 'salt'], crooks: ['plain', 'teasel', 'gaff'], crook: 'gaff', pages: ['stair', 'road', 'garden'] });
  s.notions = { thimble: 1, kitetail: 1, tape: 1, salt: 1, cushion: 1, partner: 1, seed: 1, candle: 1, magpie: 1 };
  g.player.stitches.clear();
  s.stitches = ['running', 'tacking', 'bell', 'catch', 'toll'];
  for (const i of s.stitches) g.player.stitches.add(i);
  g.player.crook = 'gaff';
  g.player.lint = 148;
  N.fitNotions(g);
  g.run(0.05);
})()`;
/* ---------- the sewing basket ---------- */
async function basket() {
  const o = await open('1280x720'),
    { page, step, see, js, ctx, shoot } = o,
    { key, focus } = keys(o);
  await js(stock);
  await js(() => window.__loom.ui.open('basket'));
  await step(4);
  ok('the basket opens on the stitches, smock beside them', (await see('.ul-hoops li')) && (await see('.ul-smock-pic')), await js(() => document.querySelectorAll('.ul-hoops li').length));
  ok('every stitch says which keys work it', await js(() => [...document.querySelectorAll('.ul-hoops li')].every((l) => l.querySelector('.ul-cap')) && document.querySelector('.ul-hoop-how .ul-cap').textContent === 'Shift'));
  await shoot('basket-stitches');
  await key('BracketRight');
  ok('] turns to the next shelf', await js(() => document.querySelector('.ul-tab[aria-selected=true]').textContent === 'Notions' && document.querySelectorAll('.ul-notion.is-worn').length === 4));
  ok('one pocket free, and it says so', await js(() => /Room for one more/.test(document.querySelector('.ul-shelf').textContent)));
  await page.click('.ul-notion[data-id="seed"]');
  await step(2);
  ok('a notion goes on, keeps the focus and is sewn on the smock', (await js(() => window.__loom.player.notions.has('seed') && document.querySelectorAll('.ul-notion.is-worn').length === 5)) && /Sprouting/.test(await focus()));
  await page.click('.ul-notion[data-id="magpie"]');
  await step(2);
  ok('with every pocket taken it asks what comes off', /Choose what comes off/.test(await js(() => document.querySelector('.ul-basket-say').textContent)) && (await see('.ul-notions.is-swapping')));
  await shoot('basket-swap');
  await key('Escape');
  ok('Esc leaves it as it was', (await see('.ul-basket')) && !(await see('.ul-notions.is-swapping')) && !(await js(() => window.__loom.player.notions.has('magpie'))));
  await page.click('.ul-notion[data-id="magpie"]');
  await page.click('.ul-notion[data-id="tape"]');
  await step(2);
  ok('or it is swapped in one go', await js(() => window.__loom.player.notions.has('magpie') && !window.__loom.player.notions.has('tape')));
  await key('BracketRight');
  await page.click('.ul-head[data-id="teasel"]');
  ok('another head goes on the Crook', await js(() => window.__loom.player.crook === 'teasel' && document.querySelector('.ul-head[aria-checked=true]').dataset.id === 'teasel'));
  await shoot('basket-crook');
  await key('Escape');
  await key('Escape');
  await page.waitForTimeout(260);
  await step(3);
  ok('and closes', !(await see('.ul-menu')));
  await ctx.close();
}
async function talk() {
  const o = await open('1280x720'),
    { page, step, see, js, shoot, ctx } = o,
    { key, focus } = keys(o);
  await js((src) => {
    window.over = false;
    window.__loom.ui.talk(window.E, new Function(`return (${src})()`)()).then(() => (window.over = true));
  }, lines.toString());
  await step(6);
  const half = await js(() => document.querySelector('.ul-talk-text span').textContent.length);
  ok('words arrive a letter at a time', half > 0 && half < 30, half);
  await key('KeyF', 1);
  ok('a press finishes the sentence', (await js(() => document.querySelector('.ul-coming').textContent)) === '');
  await key('KeyF', 1);
  await key('Space', 1);
  ok('then goes on to the answers', (await js(() => document.querySelectorAll('.ul-answer').length)) === 2);
  await shoot('desk-talk');
  await key('ArrowDown');
  ok('arrows pick an answer', /What is past/.test(await focus()), await focus());
  await key('Digit2', 1);
  ok('number keys answer', (await js(() => window.picked)) === 'ask');
  ok('"Go on" is back, with focus, while the reply types', (await see('.ul-talk-more')) && (await js(() => document.activeElement === document.querySelector('.ul-talk-more') && document.querySelector('.ul-coming').textContent !== '')));
  ok('what it came to is said in figures', (await js(() => document.querySelector('.ul-talk-sum').textContent)) === 'You got 3 lint.');
  await step(40);
  await shoot('desk-talk-sum');
  await key('Enter', 1);
  await key('Enter', 1);
  await step(4);
  ok('it ends, and lets go of the hero', await js(() => window.over && !window.__loom.ui.busy && !window.__loom.ui.talking));
  await js(() => {
    window.jumps = 0;
    window.__loom.bus.on('jump', () => window.jumps++);
  });
  await step(20);
  ok('the press that ended it did not also jump', (await js(() => window.jumps)) === 0);

  // a list
  await js(() => void window.__loom.ui.choose('Shop', [{ id: 'a', label: 'A', cost: '3 lint' }, { id: 'b', label: 'B', disabled: true }, { id: 'c', label: 'C' }], 'Pick.').then((v) => (window.got = v)));
  await step(3);
  await key('ArrowDown');
  await key('Enter');
  ok("something you can't afford stays put", (await js(() => window.got)) === undefined);
  await key('ArrowDown');
  await key('Enter');
  ok('a list returns what was picked', (await js(() => window.got)) === 'c', await js(() => window.got));
  await js(() => void window.__loom.ui.choose('Shop', [{ id: 'a', label: 'A' }]).then((v) => (window.got = v)));
  await step(3);
  await key('Escape');
  ok('Esc on a list returns nothing', (await js(() => window.got)) === null);
  await page.waitForTimeout(260);
  ok('the list is gone', !(await see('.ul-choose')));
  await ctx.close();
}
async function lens() {
  const o = await open('1280x720'),
    { page, step, see, js, shoot, ctx } = o;
  await js(() => {
    window.scans = [];
    window.__loom.bus.on('scan', (e) => window.scans.push([e.card.id, e.first]));
  });
  await page.keyboard.down('KeyQ');
  await step(24);
  ok('the lens goes up', await see('.is-lens .ul-lens'));
  await shoot('desk-lens-reading');
  await step(90);
  const scans = await js(() => window.scans);
  ok('keeping one thing centred reads it', scans.length > 0, scans);
  ok('its slip shows and is kept', (await see('.ul-slip.is-in')) && (await js((id) => !!window.__loom.save.log[id], scans[0]?.[0] ?? '')));
  await shoot('desk-lens-card');
  await page.keyboard.up('KeyQ');
  await step(4);
  ok('the lens comes down and the slip lingers', !(await see('.is-lens .ul-lens')) && (await see('.ul-slip.is-in')));
  // Only time the test bell. A passer-by can otherwise take the lens for a reading of its own.
  await js(() => {
    for (const e of window.__loom.things.all) if (e !== window.E && e.scan) e.scan = undefined;
  });
  for (const [what, want] of [
    ['thing', 0.8],
    ['creature', 1.8],
  ]) {
    const took = await js((what) => {
      const g = window.__loom;
      delete g.save.log['test-bell'];
      if (what === 'creature') window.E.tags.add('creature');
      window.scans.length = 0;
      g.input.press('lens');
      let t = 0;
      while (!window.scans.some((s) => s[0] === 'test-bell') && t < 5) {
        g.run(1 / 60 - 0.002);
        t += 1 / 60;
      }
      g.input.press('lens', false);
      g.run(0.3);
      return t;
    }, what);
    ok(`a ${what} takes about ${want} s to read`, took > want - 0.1 && took < want + 0.6, +took.toFixed(2));
  }
  ok('marks are cleaned off', await js(() => window.__loom.things.all.every((e) => !e.skin || e.skin.uniforms.uMark.value.w === 0)));
  await ctx.close();
}
async function bench() {
  const o = await open('1280x720'),
    { page, step, see, js, shoot, ctx } = o,
    { key } = keys(o);
  await key('KeyB');
  ok('B opens the workbench beside the game', (await see('.ul-bench.is-in')) && !(await js(() => window.__loom.ui.busy)));
  const t1 = await js(() => window.__loom.time);
  await step(20);
  ok('and play goes on', (await js(() => window.__loom.time)) > t1 + 0.2);
  await js(() => [...document.querySelectorAll('.ul-fold-head')].find((b) => b.textContent === 'Running').click());
  await js(() => {
    const r = [...document.querySelectorAll('.ul-field')].find((f) => /Run speed/.test(f.textContent)).querySelector('input');
    r.value = '10';
    r.dispatchEvent(new Event('input', { bubbles: true }));
  });
  ok('a knob changes the game', (await js(() => window.__loom.tuning.move.run)) === 10);
  await js(() => [...document.querySelectorAll('.ul-field')].find((f) => /Run speed/.test(f.textContent)).querySelector('button').click());
  ok('Reset puts it back', (await js(() => window.__loom.tuning.move.run)) === 6);
  const n0 = await js(() => window.__loom.things.tagged('creature').length);
  await js(() => {
    [...document.querySelectorAll('.ul-fold-head')].find((b) => /animal/.test(b.textContent)).click();
    [...document.querySelectorAll('.ul-bench button')].find((b) => b.textContent === 'Nib').click();
  });
  await page.waitForFunction(() => /set down|would not/.test(document.querySelector('.ul-bench > .ul-note').textContent), null, { timeout: 20000 });
  await step(3);
  ok('an animal is set down', (await js(() => window.__loom.things.tagged('creature').length)) === n0 + 1);
  await step(12);
  await shoot('desk-bench');
  await js(() => [...document.querySelectorAll('.ul-bench button')].find((b) => /Clear all/.test(b.textContent)).click());
  await step(3);
  ok('and sent home', (await js(() => window.__loom.things.tagged('creature').length)) === 0);
  await key('Escape');
  ok('Esc closes the workbench', !(await see('.ul-bench.is-in')) && !(await see('.ul-menu')));
  await ctx.close();
}

/* ---------- teaching ---------- */
async function hints() {
  // Every lesson, against a pretend game, so each moment can be made exactly.
  const o = await open('1280x720');
  const res = await o.js(async () => {
    const { makeHints } = await __import('/src/prototypes/underloom/ui/hints.ts');
    const V = window.__loom.player.pos.constructor;
    // everything in these worlds stands along +x, and so does the camera's gaze
    const camera = window.__loom.camera.clone();
    camera.position.set(-6, 3, 0);
    camera.lookAt(4, 1, 0);
    camera.updateMatrixWorld();
    const thing = (kind, x, y, tags = [], more = {}) => ({ id: Math.random(), height: 1, kind, pos: new V(x, y, 0), tags: new Set(tags), ...more });
    const beast = (x, more = {}) => thing('shuttlejaw', x, 0, ['creature'], { hp: 9, scan: () => ({ tone: 'threat' }), ...more });
    function world(device = 'keys') {
      const on = {};
      const player = {
        pos: new V(), vel: new V(), yaw: 0, move: 'ground', moveTime: 9, grounded: true, wallNormal: null, attack: null, aiming: false, lock: null, line: null, pole: null, reach: null, using: null,
        carrying: null, crouch: false, sprint: false, seizedBy: null, hp: 5, hpMax: 5, thread: 9, pins: 3, pinsMax: 3, stitches: new Set(['running', 'tacking', 'bell', 'catch']), has(k) { return this.stitches.has(k); },
      };
      const g = {
        player,
        input: { device, locked: true, look: { x: 0, y: 0 }, pressed: () => false },
        bus: { on: (k, f) => ((on[k] ??= []).push(f), () => {}), emit: (k, e) => (on[k] ?? []).forEach((f) => f(e)) },
        save: { flags: {}, commissions: {}, log: {} },
        camera,
        things: { all: [player] },
        solids: { sight: () => true, ray: (from, dir) => (dir.y < 0 ? { surface: 'stone', normal: new V(0, 1, 0) } : null) },
        tuning: window.__loom.tuning,
        area: { id: 'sampler', sheltered: false },
      };
      const host = document.createElement('div'),
        hints = makeHints(host, g),
        el = host.querySelector('.ul-hint'),
        seen = [];
      let was = '';
      const up = () => (el.classList.contains('is-in') && !el.classList.contains('is-off') ? el.textContent : '');
      const run = (s, quiet = false, later = false) => {
        for (let t = 0; t < s; t += 1 / 30) {
          hints.update(1 / 30, quiet, later);
          if (up() !== was) (was = up()) && seen.push(was);
        }
      };
      return { g, p: player, run, up, seen, hints };
    }
    // Marks lessons as already known, so only the one in question can speak.
    const all = ['struggle', 'move', 'look', 'jump', 'strike', 'wall', 'ledge', 'pole', 'swim', 'plunge', 'glide', 'line', 'line-pin', 'line-pull', 'pin', 'recall', 'mend', 'lock', 'crouch', 'lens', 'sleep', 'dash', 'run', 'slide'];
    const only = (w, id) => all.forEach((k) => k !== id && (w.g.save.flags['hint:' + k] = 1));
    const walk = (w, m) => ((w.p.vel.x = 6), w.run(m / 6), (w.p.vel.x = 0));
    const soft = { surface: 'cork', normal: new V(1, 0, 0) };
    const jump = (w) => w.g.bus.emit('jump', { kind: 'ground' });
    // id: [make its moment, unmake it]
    const moments = {
      struggle: [(w) => (w.p.seizedBy = beast(1)), (w) => (w.p.seizedBy = null)],
      move: [() => {}, (w) => walk(w, 4)],
      look: [(w) => walk(w, 2.5), (w) => ((w.g.input.look.x = 0.3), w.run(1), (w.g.input.look.x = 0))],
      jump: [(w) => walk(w, 8), (w) => (jump(w), jump(w))],
      strike: [(w) => w.g.things.all.push(thing('bell', 2, 0)), (w) => ((w.p.attack = { kind: 'slash1' }), w.run(0.1), (w.p.attack = null))],
      wall: [(w) => (w.p.move = 'cling'), (w) => ((w.p.move = 'air'), w.g.bus.emit('jump', { kind: 'wall' }))],
      ledge: [(w) => (w.p.move = 'ledge'), (w) => (w.p.move = 'ground')],
      pole: [(w) => ((w.p.move = 'pole'), (w.p.pole = { stance: 'stand' })), (w) => (w.p.pole.stance = 'hang')],
      swim: [(w) => (w.p.move = 'swim'), (w) => (w.p.move = 'ground')],
      plunge: [(w) => ((w.p.grounded = false), (w.p.move = 'air'), (w.p.pos.y = 3), w.g.things.all.push(thing('drum', 1, 0))), (w) => ((w.p.move = 'plunge'), w.run(0.1), (w.p.move = 'ground'), (w.p.grounded = true))],
      glide: [(w) => ((w.g.solids.ray = () => null), (w.p.grounded = false), (w.p.move = 'air'), (w.p.vel.y = -6)), (w) => ((w.p.move = 'glide'), w.run(0.1), (w.p.move = 'ground'), (w.p.grounded = true))],
      line: [(w) => (w.p.reach = { kind: 'anchor', target: thing('ring', 4, 3, ['anchor']), at: new V(4, 3, 0) }), (w) => w.g.bus.emit('line', { kind: 'latch' })],
      'line-pin': [(w) => (w.p.reach = { kind: 'pin' }), (w) => ((w.p.line = { target: thing('pin', 1, 1, ['pin', 'anchor']) }), w.g.bus.emit('line', { kind: 'latch' }), (w.p.line = null))],
      'line-pull': [(w) => (w.g.bus.emit('line', { kind: 'latch' }), (w.p.reach = { kind: 'thing' })), (w) => ((w.p.line = { target: thing('crate', 1, 1, ['prop']) }), w.g.bus.emit('line', { kind: 'latch' }), (w.p.line = null))],
      pin: [(w) => (walk(w, 31), (w.g.solids.ray = () => soft)), (w) => w.g.bus.emit('pin', { kind: 'throw' })],
      recall: [(w) => (w.p.pins = 0), (w) => ((w.p.pins = 3), w.g.bus.emit('pin', { kind: 'recall' }))],
      mend: [(w) => (w.p.hp = 2), (w) => (w.p.hp = 5)],
      lock: [(w) => ((w.p.attack = { kind: 'slash1' }), w.run(0.1), (w.p.attack = null), w.g.things.all.push(beast(5))), (w) => ((w.p.lock = w.g.things.all[1]), w.run(0.1), (w.p.lock = null))],
      crouch: [(w) => w.g.things.all.push(beast(12)), (w) => ((w.p.crouch = true), w.run(0.1), (w.p.crouch = false))],
      lens: [(w) => (w.run(42), w.g.things.all.push(thing('nib', 5, 0, ['creature'], { scan: () => ({ id: 'nib', tone: 'alive' }) }))), (w) => w.g.bus.emit('scan', {})],
      sleep: [(w) => ((w.p.hp = 4), w.g.things.all.push(thing('shelter', 3, 0, ['shelter']))), (w) => w.g.bus.emit('sleep', {})],
      dash: [(w) => (jump(w), jump(w), walk(w, 23)), (w) => w.g.bus.emit('dash', {})],
      run: [(w) => (w.g.bus.emit('dash', {}), walk(w, 46)), (w) => ((w.p.sprint = true), w.run(0.1), (w.p.sprint = false))],
      slide: [(w) => (w.p.sprint = true), (w) => ((w.p.sprint = false), (w.p.move = 'slide'), w.run(0.1), (w.p.move = 'ground'))],
    };
    const bad = [];
    const say = {};
    for (const device of ['keys', 'pad', 'touch'])
      for (const id of all) {
        const w = world(device);
        only(w, id);
        w.run(0.5);
        if (id !== 'move' && w.seen.length) bad.push(`${device} ${id}: spoke before its moment`);
        moments[id][0](w);
        w.run(5);
        if (w.seen.length !== 1) bad.push(`${device} ${id}: shown ${w.seen.length} times at its moment`);
        (say[id] ??= []).push(w.seen[0]);
        if (/^(\w+)\1\./.test(w.seen[0] ?? '')) bad.push(`${device} ${id}: says its button twice`);
        const wasUp = !!w.up();
        moments[id][1](w);
        w.run(2);
        if (wasUp && w.up()) bad.push(`${device} ${id}: still up after it was done`);
        moments[id][0](w);
        w.run(12);
        if (w.seen.length > 1) bad.push(`${device} ${id}: taught twice`);
      }
    // Somebody with no stitches at all is told about none of them.
    for (const id of ['dash', 'slide', 'pin', 'recall', 'glide']) {
      const w = world();
      only(w, id);
      w.p.stitches.clear();
      moments[id][0](w);
      w.run(5);
      if (w.seen.length) bad.push(`${id}: taught before the stitch is known`);
    }
    const out = { n: all.length, bad, say };

    // Undone, a lesson goes by itself; many moments at once still speak one at a time.
    const busy = world();
    for (const k of ['strike', 'line', 'sleep', 'mend', 'crouch', 'lens']) moments[k][0](busy);
    busy.run(150);
    out.crowd = { shown: busy.seen.length, different: new Set(busy.seen).size, up: !!busy.up() };

    // Being hunted: only what helps in a fight, and a prompt that was up gets out of the way and comes back later.
    const f = world();
    only(f, 'sleep');
    moments.sleep[0](f);
    f.run(4);
    const b = beast(6, { target: f.p, menace: 0.9 });
    const before = f.up();
    f.g.things.all.push(b);
    f.run(0.5);
    out.fight = { before, during: f.up() };
    b.menace = 0;
    b.asleep = true;
    f.run(6);
    out.fight.after = f.up();

    // Strike pushes in when something is after you.
    const r = world();
    only(r, 'strike');
    delete r.g.save.flags['hint:sleep'];
    moments.sleep[0](r);
    r.run(4);
    r.g.things.all.push(beast(6, { target: r.p, menace: 0.9 }));
    r.run(0.4);
    out.rush = r.up();

    // Mending is told at the second lost stitch, in the thick of it, over whatever is up, and not before there is thread for it.
    const m = world();
    m.p.thread = 4;
    m.p.hp = 4;
    m.g.things.all.push(beast(6, { target: m.p, menace: 0.9 }));
    m.run(4);
    m.p.hp = 3;
    m.run(3);
    out.mend = { early: m.seen.some((s) => /mend/.test(s)) };
    m.p.thread = 6;
    m.run(0.2);
    out.mend.then = m.up();
    m.p.thread = 5;
    m.run(0.2);
    out.mend.spent = /mend/.test(m.up());

    // The Lens is not the first thing said, nor said about what has been read.
    const l = world();
    moments.lens[0](l);
    l.run(4);
    out.lens = [/Lens/.test(l.seen.join())];
    const known = world();
    only(known, 'lens');
    known.g.save.log.nib = {};
    moments.lens[0](known);
    known.run(6);
    out.lens.push(known.seen.length > 0);

    // Caught: first one sees what has them, and only then is told. Let go before it was read: gone at once, and not counted as taught.
    const s = world();
    only(s, 'struggle');
    s.run(4);
    s.p.seizedBy = beast(1);
    s.run(0.7);
    const soon = s.up();
    s.run(0.4);
    const then = s.up();
    s.p.seizedBy = null;
    s.run(0.04);
    out.blink = { soon, then, gone: !s.up(), again: !s.g.save.flags['hint:struggle'] };

    // A hint nobody could show goes stale.
    const q = world();
    only(q, '');
    q.hints.show('late', 'About right now.');
    q.run(12, false, true);
    q.run(10);
    out.stale = q.seen;

    // A ring close by is no lesson unless the line would take it and it's on screen.
    out.ring = {};
    for (const [what, reach] of [
      ['out of reach', null],
      ['off screen', { kind: 'anchor', target: thing('ring', 1, 30, ['anchor']), at: new V(1, 30, 0) }],
      ['cable', { kind: 'anchor', target: null, at: new V(4, 3, 0) }],
    ]) {
      const w = world();
      only(w, 'line');
      w.g.things.all.push(thing('ring', 4, 4, ['anchor']));
      w.p.reach = reach;
      w.run(8);
      out.ring[what] = w.seen[0] ?? '';
    }
    // Nor is a bell behind a wall a reason to strike.
    const wall = world();
    only(wall, 'strike');
    wall.g.solids.sight = () => false;
    moments.strike[0](wall);
    wall.run(8);
    out.wall = wall.seen;
    return out;
  });
  for (const line of res.bad) ok(line, false);
  ok(`${res.n} lessons on keys, pad and touch: each at its moment, once ever, gone when done`, !res.bad.length);
  if (process.argv.includes('--say')) for (const [id, s] of Object.entries(res.say)) console.log(`     ${id.padEnd(10)}${s.join('  |  ')}`);
  ok('many moments at once speak one at a time, each once', res.crowd.shown === res.crowd.different && res.crowd.shown >= 6 && !res.crowd.up, res.crowd);
  ok('a fight clears a prompt that is no help, which comes back after', !!res.fight.before && !res.fight.during && res.fight.after === res.fight.before, res.fight);
  ok('being attacked brings the strike lesson at once', /Strike/.test(res.rush), res.rush);
  ok('mending is told in the fight, as soon as there is thread for it, and only so long', !res.mend.early && /mend/.test(res.mend.then) && !res.mend.spent, res.mend);
  ok('the Lens is not told first, nor for what has been read', !res.lens.some(Boolean), res.lens);
  ok('caught: a second to see what it is, then the prompt; let go, gone at once and not counted', !res.blink.soon && /Caught/.test(res.blink.then) && res.blink.gone && res.blink.again, res.blink);
  ok('a hint whose moment has passed is dropped', !res.stale.length, res.stale);

  ok('the line is taught only for what it would take, on screen, by its right name', !res.ring['out of reach'] && !res.ring['off screen'] && /at the cable/.test(res.ring.cable), res.ring);
  ok('nothing is taught about a bell behind a wall', !res.wall.length, res.wall);

  // The two the playtest found, in the real game.
  const known = (ids) => o.js((ids) => ids.forEach((k) => (window.__loom.save.flags['hint:' + k] = 1)), ids);
  const says = () => o.js(() => { const e = document.querySelector('.ul-hint'); return e.classList.contains('is-in') && !e.classList.contains('is-off') ? e.textContent : ''; });
  await known(['move', 'look', 'jump', 'line', 'lens', 'crouch', 'dash', 'pin', 'sleep']);
  await o.js(() => {
    const g = window.__loom,
      p = g.player;
    window.E.pos.copy(p.pos).add({ x: Math.sin(p.yaw) * 1.6, y: 0, z: Math.cos(p.yaw) * 1.6 });
  });
  for (let i = 0; i < 40 && !(await says()); i++) await o.step(15);
  const told = await says();
  ok('beside a real bell, a keyboard player is told to strike', /^ClickStrike/.test(told), told || 'nothing said');
  await o.shoot('desk-hint-strike');
  await o.step(110);
  // the first click only takes the mouse
  await o.page.mouse.move(640, 300);
  for (let i = 0; i < 2; i++) {
    await o.page.mouse.down();
    await o.step(3);
    await o.page.mouse.up();
    await o.step(6);
  }
  ok('and a real click strikes and clears it', (await says()) === '', await says());

  const caught = await o.js(async () => {
    const g = window.__loom,
      { spawn } = await __import('/src/prototypes/underloom/fauna/fauna.ts');
    const at = g.player.pos.clone().add({ x: 3, y: 0, z: 0 });
    window.J = await spawn(g, 'shuttlejaw', at);
    g.run(0.1);
    return g.player.seize(window.J, window.J.node);
  });
  await o.step(3);
  const early = await says();
  await o.step(60);
  ok('a real bite brings the struggle prompt, a second later', caught && !/Caught/.test(early) && /Caught/.test(await says()), await says());
  await o.shoot('desk-hint-struggle');
  ok('and nothing else offers itself to the same key', await o.js(() => (window.__loom.draw(), !!window.__loom.player.using && !document.querySelector('.ul-prompt').classList.contains('is-in'))));
  const keysUsed = ['KeyA', 'KeyD', 'KeyE', 'KeyA', 'KeyD', 'Space', 'KeyA', 'KeyD', 'KeyC', 'KeyA', 'KeyD', 'KeyA', 'KeyD', 'KeyA', 'KeyD', 'KeyA'];
  let presses = 0;
  while (presses < keysUsed.length && (await o.js(() => !!window.__loom.player.seizedBy))) {
    const k = keysUsed[presses++];
    await o.page.keyboard.down(k);
    await o.step(5);
    await o.page.keyboard.up(k);
    await o.step(4);
  }
  const free = await o.js(() => !window.__loom.player.seizedBy);
  await o.step(1);
  ok('mashing what it says to mash gets free, and it goes at once', free && !/Caught/.test(await says()), { presses, says: await says() });
  await o.ctx.close();

  for (const [name, opts, want] of [
    ['keyboard', {}, /left-click to strike, F to talk, take or open/i],
    ['touch', { touch: true }, /Strike.*Use appears beside things/],
    ['pad', {}, /X to strike, Y to talk, take or open/],
  ]) {
    const s = await open(name === 'touch' ? '390x844' : '1280x720', { ...opts, query: 'debug=1&halt=1&title=1' });
    if (name === 'pad') {
      await s.js(() => {
        const p = { mapping: 'standard', axes: [0.3, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
        window.P = p;
        navigator.getGamepads = () => [p];
      });
      await s.step(4);
      ok('a pad nobody is holding changes nothing', await s.js(() => window.__loom.input.device === 'keys'));
      await s.js(() => (window.P.axes[0] = 0.95));
      await s.step(4);
    }
    const line = await s.js(() => document.querySelector('.ul-start-keys').textContent);
    ok(`the first screen tells ${name} players how to strike and use things`, want.test(line), line);
    await s.ctx.close();
  }
}

/* ---------- small words: prompts, what you carry, news, the hub's first minute ---------- */
async function words() {
  const o = await open('1280x720');
  const { js, step } = o;
  await js(() => {
    const g = window.__loom;
    for (const k of ['move', 'look', 'jump', 'strike', 'line', 'line-pull', 'lens', 'crouch', 'dash', 'pin', 'sleep', 'recall']) g.save.flags['hint:' + k] = 1;
    window.words = (sel) => document.querySelector(sel)?.textContent ?? '';
    window.key = (a, s) => (g.input.press(a), g.run(s), g.input.press(a, false), g.run(0.1));
  });

  // a title card and a prompt, in each place a prompt can be
  const clash = await js(async () => {
    const g = window.__loom,
      p = g.player,
      out = [];
    for (const [d, up] of [[1.2, 0], [1.2, 1.4], [1.2, 2.6]]) {
      window.E.pos.copy(p.pos).add({ x: Math.sin(p.yaw) * d, y: up, z: Math.cos(p.yaw) * d });
      window.E.interact = { label: 'Ring the bell', radius: 9, use() {} };
      window.E.tags.add('interact');
      g.run(5);
      g.ui.title('Second Button Eye', 'The Lens reads faster and further');
      g.run(0.4);
      g.draw();
      await new Promise((r) => setTimeout(r, 300));
      const a = document.querySelector('.ul-prompt').getBoundingClientRect(),
        name = document.querySelector('.ul-title-name').getBoundingClientRect(),
        sub = document.querySelector('.ul-title-sub').getBoundingClientRect();
      const hit = (b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      out.push({ shown: document.querySelector('.ul-prompt').classList.contains('is-in'), hit: hit(name) || hit(sub), top: Math.round(a.top), foot: Math.round(sub.bottom) });
    }
    return out;
  });
  ok('a prompt keeps clear of a title card', clash.every((c) => c.shown && !c.hit), clash);
  await o.shoot('desk-title-prompt');
  await js(() => (window.E.interact = undefined, window.E.tags.delete('interact'), window.E.pos.y -= 50, window.__loom.run(5)));

  // full hands
  const carry = await js(async () => {
    const g = window.__loom,
      p = g.player,
      { prop } = await __import('/src/prototypes/underloom/sim/props.ts');
    const jar = prop(g, 'oil', p.pos.clone().add({ x: Math.sin(p.yaw) * 1.1, y: 0.1, z: Math.cos(p.yaw) * 1.1 }));
    g.run(0.6);
    window.key('use', 0.1);
    g.run(0.3);
    const out = { took: p.carrying === jar, plain: window.words('.ul-carry') };
    let used = 0,
      ready = false;
    jar.interact = { label: 'Offer it some lint', radius: 1, ready: () => ready, use: () => used++ };
    g.run(0.1);
    out.notReady = window.words('.ul-carry');
    ready = true;
    g.run(0.1);
    out.ready = window.words('.ul-carry');
    window.key('use', 0.1);
    out.tapUses = used === 1 && p.carrying === jar;
    window.key('use', 0.6);
    out.holdDrops = used === 1 && p.carrying === null;
    jar.pos.x += 30;
    jar.gone = true;
    return out;
  });
  ok('full hands: what the line says is what the key does', carry.took && /Fput down$/.test(carry.plain) && /Fput down$/.test(carry.notReady) && !/offer/i.test(carry.notReady) && /Foffer it some lint/.test(carry.ready) && /holdFto put down$/.test(carry.ready) && carry.tapUses && carry.holdDrops, carry);
  const nib = await js(async () => {
    const g = window.__loom,
      p = g.player,
      { spawn } = await __import('/src/prototypes/underloom/fauna/fauna.ts');
    p.lint = 0;
    const n = await spawn(g, 'nib', p.pos.clone().add({ x: Math.sin(p.yaw) * 1.1, y: 0.1, z: Math.cos(p.yaw) * 1.1 }), { mood: 'tame' });
    for (let i = 0; i < 30 && p.carrying !== n; i++) {
      n.pos.copy(p.pos).add({ x: Math.sin(p.yaw), y: 0.1, z: Math.cos(p.yaw) });
      window.key('use', 0.1);
      g.run(0.1);
    }
    g.run(0.3);
    const without = window.words('.ul-carry');
    p.lint = 5;
    g.run(0.3);
    return { held: p.carrying === n, without, with: window.words('.ul-carry') };
  });
  ok('a Nib in your arms never says "offer" when F would put it down', nib.held && /put down$/.test(nib.without) && !/offer/i.test(nib.without + nib.with), nib);
  await o.shoot('desk-carry');

  // news
  const news = await js(() => {
    const g = window.__loom,
      seen = [];
    g.run(12);
    g.ui.toast('One: a line of news about this long.', 'good');
    g.ui.toast('Two: a line of news about this long.', 'good');
    g.ui.toast('Hob: Evening.');
    g.ui.toast('Three: a line of news about this long.', 'good');
    let most = 0,
      t = 0;
    for (; t < 14; t += 0.1) {
      g.run(0.1);
      const up = [...document.querySelectorAll('.ul-toast.is-in')].map((e) => e.textContent.slice(0, 5));
      most = Math.max(most, up.length);
      if (up[0] && up[0] !== seen.at(-1)) seen.push(up[0]);
    }
    return { most, seen, left: document.querySelectorAll('.ul-toast.is-in').length };
  });
  ok('news comes one line at a time, in order, and a stale remark is dropped', news.most === 1 && news.seen.join() === 'One: ,Two: ,Three' && !news.left, news);
  await o.ctx.close();

  // on a phone the hint and the line about your hands share the top of the screen
  for (const size of ['320x640', '390x844', '844x390']) {
    const t = await open(size, { touch: true, dpr: 2 });
    await t.step(60);
    const gap = await t.js(async () => {
      const g = window.__loom,
        p = g.player,
        { prop } = await __import('/src/prototypes/underloom/sim/props.ts');
      const jar = prop(g, 'oil', p.pos.clone().add({ x: Math.sin(p.yaw) * 1.1, y: 0.1, z: Math.cos(p.yaw) * 1.1 }));
      g.run(0.6);
      g.input.press('use');
      g.run(0.1);
      g.input.press('use', false);
      jar.interact = { label: 'Offer it some lint', radius: 1, use() {} };
      const hint = document.querySelector('.ul-hint');
      for (let i = 0; i < 60 && !hint.classList.contains('is-in'); i++) g.run(0.25);
      const a = document.querySelector('.ul-carry').getBoundingClientRect(),
        b = hint.getBoundingClientRect();
      return { carrying: p.carrying === jar, hint: hint.classList.contains('is-in'), gap: Math.round(b.top - a.bottom), left: Math.round(a.left) };
    });
    ok(`${size}: a hint keeps off what's in your hands`, gap.carrying && gap.hint && gap.gap >= 0 && gap.left >= 0, gap);
    await t.shoot(`touch-${size}-carry`);
    await t.ctx.close();
  }

  // a browser that won't give up the mouse
  const m = await open('1280x720');
  await m.js(() => {
    HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('no'));
    window.swings = 0;
    window.__loom.run(1);
  });
  await m.page.mouse.move(640, 300);
  for (let i = 0; i < 2; i++) {
    await m.page.mouse.down();
    await m.step(3);
    if (await m.js(() => !!window.__loom.player.attack)) await m.js(() => window.swings++);
    await m.page.mouse.up();
    await m.step(40);
  }
  ok('left-click still strikes when the browser refuses the mouse', (await m.js(() => window.swings)) === 1, await m.js(() => window.swings));
  await m.ctx.close();

  // a new game, from Begin: eleven seconds of dark, then the needle, where one key does everything and is named to whoever stands
  const b = await open('1280x720', { query: 'debug=1&halt=1&title=1' });
  await b.page.click('.ul-start .is-main');
  await b.page.waitForTimeout(400);
  const said = [];
  for (let i = 0; i < 50; i++) {
    await b.step(30);
    const t = await b.js(() => { const e = document.querySelector('.ul-hint'); return e.classList.contains('is-in') && !e.classList.contains('is-off') ? e.textContent : ''; });
    if (t && t !== said.at(-1)) said.push(t);
  }
  ok('standing still after Begin, keys are taught and nobody says where to go', said.length > 0 && !said.some((x) => /lane|board|left|right,|Oakum/.test(x.replace(/Left thumb|Right thumb/g, ''))), said);
  await b.ctx.close();
}

/* ---------- arriving, travelling, leaving ---------- */
async function trips() {
  const save = { lint: 12, flags: { 'hint:move': 1 }, log: { nib: { title: 'Nib', sort: 'PREY', tone: 'alive', text: 'Small.' } }, settings: { sound: 0.3 } };
  const a = await open('1280x720', { query: 'area=sampler&debug=1&halt=1&title=1', save });
  ok('a saved game offers Continue', /Continue/.test(await a.js(() => document.querySelector('.ul-save-open.is-on').textContent)));
  await a.page.keyboard.press('Enter');
  await a.page.waitForTimeout(500);
  await a.step(4);
  ok('Enter begins', !(await a.see('.ul-start')) && !(await a.js(() => window.__loom.ui.busy)));
  const press = async (k) => {
    await a.page.keyboard.down(k);
    await a.step(2);
    await a.page.keyboard.up(k);
    await a.step(2);
  };
  await press('Escape');
  const travel = await a.js(() => {
    const b = [...document.querySelectorAll('.ul-item')].find((b) => b.textContent.startsWith('Travel'));
    b?.click();
    return !!b;
  });
  ok('the testing floor has Travel', travel);
  await a.shoot('desk-travel');
  const from = await a.js(() => window.__loom.player.pos.toArray());
  const label = await a.js(() => {
    const rows = [...document.querySelectorAll('.ul-leaf button:not(.ul-leaf-back)')];
    rows[3].click();
    return rows[3].textContent;
  });
  await a.page.waitForTimeout(900);
  await a.step(30);
  await a.page.waitForTimeout(900);
  await a.step(30);
  const far = await a.js((from) => Math.hypot(...window.__loom.player.pos.toArray().map((v, i) => v - from[i])), from);
  ok('Travel goes there and hands back control', far > 5 && !(await a.js(() => window.__loom.ui.busy)), { label: label.slice(0, 40), metres: Math.round(far) });
  await a.ctx.close();

  const b = await open('1280x720', { reduced: true });
  const moving = await b.js(async () => {
    window.__loom.input.press('menu');
    window.__loom.run(0.05);
    window.__loom.input.press('menu', false);
    window.__loom.run(0.05);
    window.__loom.ui.toast('A small thing');
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return document.getAnimations().filter((x) => x.effect?.target?.closest?.('.ul')).filter((x) => {
      const t = x.effect.getComputedTiming();
      return t.duration > 1 && (x.transitionProperty === undefined || /transform|translate|rotate|scale/.test(x.transitionProperty));
    }).map((x) => `${x.effect.target.className} ${x.transitionProperty ?? x.animationName}`);
  });
  ok('reduced motion: nothing slides', !moving.length, moving);
  // with no typing the answers are there at once, and focus belongs on them
  await b.js(() => window.__loom.input.press('menu'));
  await b.step(2);
  await b.js(() => window.__loom.input.press('menu', false));
  await b.page.waitForTimeout(300);
  await b.step(3);
  await b.js((src) => void window.__loom.ui.talk(window.E, new Function(`return (${src})()`)().slice(1)), lines.toString());
  await b.step(2);
  ok('reduced motion: answers come at once, with focus', await b.js(() => document.activeElement.classList.contains('ul-answer') && !document.querySelector('.ul-talk-more').checkVisibility()));
  const left = await b.js(async () => {
    location.hash = '#/';
    await new Promise((r) => setTimeout(r, 900));
    return { ui: document.querySelectorAll('.ul').length, canvases: document.querySelectorAll('canvas').length, lock: !!document.pointerLockElement };
  });
  ok('leaving takes the whole interface with it', left.ui === 0 && !left.lock, left);
  await b.js(() => {
    window.__loom = undefined;
    location.hash = '#/underloom?area=selvage&debug=1&halt=1';
  });
  await b.page.waitForFunction(() => window.__loom, null, { timeout: 30000 });
  await b.js(() => window.__loom.run(0.2));
  ok('and coming back makes exactly one', (await b.js(() => document.querySelectorAll('.ul .ul-hud').length)) === 1);
  await b.ctx.close();
}

/* ---------- games side by side ---------- */
async function slots() {
  // Somebody comes back with a game from before there were slots.
  const a = await open('1280x720', { query: 'title=1&debug=1&halt=1', save: { room: 'thrums.heap', bedRoom: '', spawn: 'start', stitches: ['running'], rooms: { 'thrums.heap': 1 }, events: { '#opened': 1 }, played: 4000, settings: { sound: 0.3 } } });
  const { js, shoot } = a;
  /** What each of the three places says. */
  const cards = () => js(() => [...document.querySelectorAll('.ul-save')].map((c) => c.textContent.replace(/\u00a0/g, ' ')));
  const press = (n, t) => js(([n, t]) => [...document.querySelectorAll('.ul-save')][n].querySelectorAll('button').forEach((b) => b.textContent.includes(t) && b.click()), [n, t]);
  const kept = (n) => js((n) => JSON.parse(localStorage.getItem('underloom:v2:' + n) ?? 'null'), n);
  /** Something that puts the game up again: wait until the new one is there. */
  const over = async (doing, query) => {
    await js(() => (window.__loom.old = 1));
    await doing();
    // only a page asked for with `debug` has a handle; the game keeps that in its own links
    await a.page.waitForFunction(() => window.__loom && !window.__loom.old, null, { timeout: 60000 });
    await a.page.addStyleTag({ content: 'vite-error-overlay { display: none !important }' });
    await js(() => window.__loom.run(0.1));
  };
  const now = () => js(() => ({ room: window.__loom.world?.here?.id ?? window.__loom.area.id, stitches: window.__loom.save.stitches.length, sound: window.__loom.save.settings.sound, title: !!document.querySelector('.ul-start') }));

  let c = await cards();
  ok('three places side by side, the first with where, how long and how far', c.length === 3 && /Continue.*1 h 6 min, 1 stitch/.test(c[0]) && c.slice(1).every((t) => /New game/.test(t)), c);
  ok('the last one played has the focus', await js(() => document.activeElement.closest('.ul-save') === document.querySelector('.ul-save')));
  await press(0, 'Copy');
  c = await cards();
  ok('Copy fills the next empty place', /1 stitch/.test(c[1]) && (await kept(2)).stitches.length === 1, c);
  await press(1, 'Delete');
  c = await cards();
  ok('Delete asks a second question, with Keep it in hand', /Delete this game\?/.test(c[1]) && (await js(() => document.activeElement.textContent)) === 'Keep it' && !!(await kept(2)), c[1]);
  await a.page.keyboard.press('Escape');
  c = await cards();
  ok('Esc keeps it', /Continue/.test(c[1]) && (await js(() => /Delete/.test(document.activeElement.textContent))), c[1]);
  await press(1, 'Delete');
  await press(1, 'Delete it');
  ok('deleted, it is gone, and Undo is in hand', !(await kept(2)) && (await js(() => document.activeElement.textContent)) === 'Undo');
  await press(1, 'Undo');
  ok('and Undo brings it back', (await kept(2))?.stitches.length === 1 && /Continue/.test((await cards())[1]));

  // the one behind this very screen
  await press(0, 'Delete');
  await over(() => press(0, 'Delete it'));
  c = await cards();
  ok('the game behind the title can be deleted too', !(await kept(1)) && /New game.*Deleted just now/.test(c[0]) && /Continue/.test(c[1]), c);
  await press(0, 'Undo');
  ok('and brought back', (await kept(1))?.stitches.length === 1, await cards());

  await over(() => press(2, 'New game'));
  const third = await now();
  ok('New game goes straight in, with nothing, and keeps the settings', !third.title && !third.stitches && third.sound === 0.3, third);
  ok('leaving the others alone', (await kept(1))?.stitches.length === 1 && (await kept(2))?.stitches.length === 1);
  await js(() => window.__loom.ui.open());
  await over(() => js(() => [...document.querySelectorAll('.ul-item')].find((b) => /[Ll]eave$/.test(b.textContent)).click()));
  ok('Save and leave comes back to the title', (await now()).title);
  await over(() => press(0, 'Continue'));
  const back = await now();
  ok('and the first goes on where it was', !back.title && back.room === 'thrums.heap' && back.stitches === 1, back);

  await js(() => window.__loom.ui.open());
  await over(() => js(() => [...document.querySelectorAll('.ul-item')].find((b) => /[Ll]eave$/.test(b.textContent)).click()));
  ok('the title says nothing of the testing floor', !(await js(() => /practise|sampler/i.test(document.querySelector('.ul-start').innerHTML))));
  await a.ctx.close();
}

/* ---------- settings ---------- */
async function prefs() {
  const { page, step, js, ctx, shoot } = await open('1280x720');
  const tab = (t) => js((t) => [...document.querySelectorAll('.ul-tab')].find((b) => b.textContent.startsWith(t)).click(), t);
  const set = () => js(() => window.__loom.save.settings);
  const news = () => js(() => document.querySelector('.ul-set-news').textContent);
  await js(() => window.__loom.ui.open('settings'));
  await tab('Controls');
  await page.click('[data-ask="jump-key"]');
  ok('a key asks for another', /Press a key/.test(await js(() => document.querySelector('[data-ask="jump-key"]').textContent)));
  await page.keyboard.press('KeyR');
  ok('and takes it; whoever had it gets the old one', /Jump is R\. Mend had it, and has Space now/.test(await news()), await news());
  ok('the focus stays on it', (await js(() => document.activeElement.dataset.ask)) === 'jump-key');
  await page.click('[data-ask="dash-key"]');
  await page.keyboard.press('KeyW');
  ok('walking keys are refused, and it goes on asking', /for walking/.test(await news()) && /Press a key/.test(await js(() => document.querySelector('[data-ask="dash-key"]').textContent)));
  await page.keyboard.press('Escape');
  ok('Esc leaves it as it was, and the page open', /Shift/.test(await js(() => document.querySelector('[data-ask="dash-key"]').textContent)) && (await js(() => !!document.querySelector('.ul-set'))));
  await page.waitForTimeout(300);
  await page.click('[data-ask="line-key"]');
  await page.click('[data-ask="line-key"]', { button: 'middle' });
  ok('a mouse button will do', /Line is Middle-click/.test(await news()), await news());
  await js(() => {
    const p = { mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    window.P = p;
    navigator.getGamepads = () => [p];
  });
  await page.waitForTimeout(300);
  await js(() => document.querySelector('[data-ask="jump-pad"]').click());
  await page.waitForTimeout(120);
  await js(() => (window.P.buttons[9].pressed = true));
  await page.waitForTimeout(150);
  await step(2);
  await js(() => (window.P.buttons[9].pressed = false));
  await step(3);
  ok('even Start can be given on a pad, without closing the menu', /Jump is Start\. Menu had it, and has A now/.test(await news()) && (await js(() => !!document.querySelector('.ul-set'))), await news());
  await shoot('desk-binds');
  await js(() => [...document.querySelectorAll('.ul-set .ul-btn')].find((b) => b.textContent === 'Put them all back').click());
  ok('and all put back', (await js(() => document.querySelector('[data-ask="jump-key"]').textContent)) === 'Space' && !(await set()).binds.keys, (await set()).binds);

  await tab('Sound');
  const drag = (label, v) => js(([l, v]) => {
    const f = [...document.querySelectorAll('.ul-field')].find((f) => f.textContent.startsWith(l)).querySelector('input');
    f.value = v;
    f.dispatchEvent(new Event('input'));
  }, [label, v]);
  await drag('Bells', 0.1);
  ok('bells turned down are drawn, and that cannot be switched off', await js(() => { const t = [...document.querySelectorAll('.ul-toggle')].find((t) => /Show bells/.test(t.textContent)); return t.disabled && t.getAttribute('aria-checked') === 'true'; }));
  await shoot('desk-sound');
  await tab('Screen');
  const t0 = await js(() => getComputedStyle(document.querySelector('.ul-tab')).fontSize);
  await js(() => [...document.querySelectorAll('.ul-seg label')].find((l) => l.textContent === 'Largest').querySelector('input').click());
  ok('the words grow at once', parseFloat(await js(() => getComputedStyle(document.querySelector('.ul-tab')).fontSize)) > parseFloat(t0) * 1.3);
  await js(() => [...document.querySelectorAll('.ul-toggle')].find((t) => t.textContent.startsWith('Less movement')).click());
  ok('less movement holds for the style sheets as well', await js(() => getComputedStyle(document.querySelector('.ul-leaf')).animationName === 'none'));
  await js(() => document.querySelector('.ul-item').click());
  await page.waitForTimeout(260);
  await step(4);
  await js(() => {
    const g = window.__loom, p = g.player;
    g.bus.emit('bell', { at: p.pos.clone().add({ x: Math.cos(g.rigging.yaw) * -9, y: 1, z: Math.sin(g.rigging.yaw) * 9 }), pitch: 0.5, source: null });
    g.bus.emit('bell', { at: p.pos.clone().add({ x: Math.cos(g.rigging.yaw) * 9, y: 1, z: Math.sin(g.rigging.yaw) * -9 }), pitch: 0.5, source: window.E });
    g.bus.emit('bell', { at: p.pos.clone(), pitch: 0.5, source: p });
  });
  await step(6);
  const xs = await js(() => [...document.querySelectorAll('.ul-ring')].map((r) => Math.round(r.getBoundingClientRect().x)));
  ok('a bell shows at the side it rings from; your own does not', xs.length === 2 && Math.min(...xs) < 300 && Math.max(...xs) > 900, xs);
  await shoot('desk-ringing');
  await step(200);
  ok('and goes', !(await js(() => document.querySelectorAll('.ul-ring').length)));
  await ctx.close();
}

/* ---------- given things, stitches, rooms, a big fight ---------- */
async function cards() {
  for (const size of ['1280x720', '390x844']) {
    const { step, see, js, ctx, shoot } = await open(size, { touch: size === '390x844', dpr: size === '390x844' ? 2 : 1 });
    const words = (s) => js((s) => document.querySelector(s).textContent, s);
    await step(260);
    await js(() => window.__loom.ui.place('The Long Drop'));
    await step(4);
    ok(`${size}: a room says its name`, (await words('.ul-place.is-in')) === 'The Long Drop');
    await shoot(`${size}-place`);
    await js(() => window.__loom.ui.got({ kind: 'notion', name: 'Moth Button', line: 'You fall slower under the bell, with one hand free to strike and throw', how: 'Worn on the chest.' }));
    await step(20);
    ok(`${size}: something given shows its picture, name and use`, /Moth Button.*You fall slower.*Worn on the chest/.test(await words('.ul-got.is-in')) && (await see('.ul-got canvas')));
    await shoot(`${size}-got`);
    await js(() => { window.learned = 0; window.__loom.ui.stitch('catch').then(() => (window.learned = 1)); });
    await step(110);
    ok(`${size}: a stitch says what it gives and its key`, /Catch Stitch.*your thread at a ring.*roofs of the town/.test(await words('.ul-got.is-in')) && (await see('.ul-got .ul-cap')), await words('.ul-got'));
    await shoot(`${size}-stitch`);
    await step(620);
    ok(`${size}: and is over when it has been read`, (await js(() => window.learned)) === 1 && !(await js(() => document.querySelector('.ul-got').classList.contains('is-in'))));
    const boss = (state, hp, phase = 0) => js(([state, hp, phase]) => window.__loom.bus.emit('boss', { id: 'snarl', name: 'The Snarl', state, phase, hp, notches: [0.66, 0.33] }), [state, hp, phase]);
    await boss('wakes', 1);
    await step(4);
    ok(`${size}: nothing is read out before the fight`, !(await js(() => document.querySelector('.ul-seam').classList.contains('is-in'))));
    await boss('fight', 1);
    await step(70);
    ok(`${size}: then the seam is there, with a name`, (await js(() => document.querySelector('.ul-seam').classList.contains('is-in'))) && (await words('.ul-seam-name')) === 'The Snarl');
    await boss('fight', 0.8);
    await step(3);
    await shoot(`${size}-seam-hit`);
    await boss('open', 0.45, 1);
    await step(50);
    await shoot(`${size}-seam-open`);
    const over = await js(() => {
      const box = (s) => document.querySelector(s).getBoundingClientRect(), a = box('.ul-seam');
      return ['.ul-inst-l', '.ul-inst-r', '.ul-touch-top', '.ul-notes'].filter((s) => { const b = box(s); return b.width && b.height && a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1; });
    });
    ok(`${size}: over nothing else`, !over.length, over);
    await boss('settled', 0.12, 2);
    await step(40);
    await shoot(`${size}-seam-settled`);
    await step(140);
    ok(`${size}: and is put away after`, !(await js(() => document.querySelector('.ul-seam').classList.contains('is-in'))));
    await js(() => window.__loom.ui.title('Twenty-five. Whoever does you up has got it down to four minutes', '14 lint is tied in a knot where you fell'));
    await step(20);
    await shoot(`${size}-woken`);
    await js(() => { const p = window.__loom.player; Object.defineProperty(p, 'cold', { get: () => 0.85, set() {}, configurable: true }); });
    await step(320);
    await shoot(`${size}-cold`);
    ok(`${size}: cold is on the glass`, await js(() => document.querySelector('.ul-frost').classList.contains('is-in')));
    await ctx.close();
  }
}

/* ---------- the logbook ---------- */
async function logbook() {
  const { page, js, ctx, shoot } = await open('1280x720');
  const tab = (t) => js((t) => [...document.querySelectorAll('.ul-log .ul-tab')].find((b) => b.textContent.startsWith(t)).click(), t);
  const leaf = () => js(() => document.querySelector('.ul-log-slip').textContent);
  await js(() => window.__loom.ui.open('log'));
  await tab('Findings');
  ok('empty shelves say what fills them', /Nothing worked out yet/.test(await js(() => document.querySelector('.ul-log-index').textContent)));
  await js(() => window.__loom.ui.open.call && document.querySelector('.ul-item').click());
  await page.waitForTimeout(260);
  await js(async () => {
    const g = window.__loom, s = g.save, B = '/src/prototypes/underloom/';
    const { cardOf } = await __import(B + 'fauna/cards.ts'), { knownOf } = await __import(B + 'ui/known.ts'), { kitOf } = await __import(B + 'sim/notions.ts');
    for (const a of ['nib', 'snips', 'beadle']) s.log[a] = cardOf(a);
    const m = knownOf(g);
    m.animals = { pike: 1 };
    m.people.hob = { room: 'selvage.town', at: [0, 0, 0], name: 'Sexton Hob' };
    s.flags['met.hob'] = s.flags['said.hob.first'] = 1;
    m.people.oakum = { room: 'selvage.town', at: [0, 0, 0], name: 'Mother Oakum' };
    kitOf(g).pages = ['stair', 'road'];
    s.events['#caught'] = 1;
    s.flags['heard:drifts.mill'] = 1;
    g.run(0.1);
    g.ui.open('log');
  });
  await tab('Animals');
  ok('animals read and animals only seen are kept apart', /Nib/.test(await js(() => document.querySelector('.ul-log-index').textContent)) && (await js(() => document.querySelectorAll('.ul-log-line.is-dim').length)) === 1);
  await js(() => document.querySelector('.ul-log-line[data-id=beadle]').click());
  ok('a read animal says what it is', /bell/i.test(await leaf()));
  await tab('People');
  await js(() => document.querySelector('.ul-log-line[data-id=hob]').click());
  ok('somebody met says who they are, where they were last and what they said',
    /Last seen · Selvage.*Sexton Hob.*looks after the goods gate.*Last time.*goods come in from the Creel/.test(await leaf()), await leaf());
  await js(() => document.querySelector('.ul-log-line[data-id=oakum]').click());
  ok('somebody only seen gives no request or conversation', /Mother Oakum.*tortoise.*No request yet.*haven’t spoken yet/.test(await leaf()), await leaf());
  await js(() => document.querySelector('.ul-log-line[data-id=heard]').click());
  ok('what has been said is written down', /Buried Mill/.test(await leaf()));
  await tab('Pages');
  const n = () => js(() => document.querySelector('.ul-log .ul-tab.is-pages .ul-tab-new').textContent);
  const n0 = await n();
  await js(() => document.querySelectorAll('.ul-log-line')[1].click());
  ok('a page read is no longer new', n0 === '2' && (await n()) === '1', [n0, await n()]);
  await tab('Findings');
  ok('what it comes to is there once it has happened', /saffron/.test(await leaf()));
  await shoot('desk-findings');
  await page.keyboard.press('BracketRight');
  ok('] turns to the next shelf', (await js(() => document.querySelector('.ul-log .ul-tab[aria-selected=true]').textContent)).startsWith('Animals'));
  await ctx.close();
}

/* ---------- a pad ---------- */
async function pad() {
  const { page, step, see, js, ctx } = await open('1280x720');
  await js(() => {
    const p = { mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    window.P = p;
    navigator.getGamepads = () => [p];
  });
  const tap = async (b, n = 3) => {
    await js((b) => (window.P.buttons[b].pressed = true), b);
    await step(2);
    await js((b) => (window.P.buttons[b].pressed = false), b);
    await step(n);
  };
  await tap(9);
  ok('Start opens the menu', await see('.ul-menu.is-in'));
  await tap(13);
  ok('D-pad moves', /Map/.test(await js(() => document.activeElement.textContent)));
  await js(() => (window.P.axes[1] = 0.9));
  await step(60);
  await js(() => (window.P.axes[1] = 0));
  ok('holding the stick repeats', !/Map|Logbook|Sewing/.test(await js(() => document.activeElement.textContent)), await js(() => document.activeElement.textContent));
  await tap(1);
  await page.waitForTimeout(260);
  await step(4);
  ok('B closes it', !(await see('.ul-menu')) && !(await js(() => window.__loom.input.blocked)));
  await js((src) => void window.__loom.ui.talk(window.E, new Function(`return (${src})()`)()), lines.toString());
  await step(3);
  ok('talk shows the pad button', (await js(() => document.querySelector('.ul-talk-more .ul-cap').textContent)) === 'A');
  await tap(0);
  await tap(0);
  await tap(0);
  await tap(13);
  await tap(0, 60);
  ok('A finishes, goes on and answers', (await js(() => window.picked)) === 'ask', await js(() => window.picked));
  await ctx.close();
}

/* ---------- thumbs ---------- */
async function touch() {
  for (const size of ['390x844', '844x390']) {
    const { page, step, see, js, ctx, shoot } = await open(size, { touch: true, dpr: 2 });
    const cdp = await ctx.newCDPSession(page);
    const live = new Map();
    const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...live].map(([id, p]) => ({ id, x: p.x, y: p.y })) });
    const down = async (id, x, y) => (live.set(id, { x, y }), await send('touchStart'));
    // Chromium hands touch moves to the page on its next frame, so wait for that before stepping the game.
    const move = async (id, x, y) => {
      live.set(id, { x, y });
      await send('touchMove');
      await js(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    };
    const up = async (id) => (live.delete(id), await send('touchEnd'));
    const mid = (sel) => js((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
    const [w, h] = size.split('x').map(Number);
    await step(3);
    ok(`${size}: thumbs are shown`, await see('.ul-thumb-jump'));

    // walk with one thumb, look with another, jump with a third, all at once
    const from = await js(() => [window.__loom.player.pos.x, window.__loom.player.pos.z, window.__loom.rigging.yaw]);
    await down(1, w * 0.2, h * 0.7);
    await move(1, w * 0.2, h * 0.7 - 60);
    await step(4);
    ok(`${size}: the stick walks`, (await js(() => window.__loom.input.move.y)) > 0.95, await js(() => window.__loom.input.move));
    await down(2, w * 0.7, h * 0.3);
    await move(2, w * 0.7 + 50, h * 0.3);
    await step(20);
    const [jx, jy] = await mid('.ul-thumb-jump');
    await js(() => {
      window.jumps = 0;
      window.__loom.bus.on('jump', () => window.jumps++);
    });
    await down(3, jx, jy);
    await step(3);
    await up(3);
    await step(3);
    const to = await js(() => [window.__loom.player.pos.x, window.__loom.player.pos.z, window.__loom.rigging.yaw]);
    ok(`${size}: moved, turned and jumped together`, Math.hypot(to[0] - from[0], to[1] - from[1]) > 0.5 && Math.abs(to[2] - from[2]) > 0.15 && (await js(() => window.jumps)) === 1, { turned: +(to[2] - from[2]).toFixed(2), jumps: await js(() => window.jumps) });
    await up(2);
    await up(1);
    await step(4);
    ok(`${size}: letting go stops`, await js(() => window.__loom.input.move.y === 0 && window.__loom.input.virtual.down.size === 0));

    // a tap shorter than a step still counts
    await step(60);
    await down(4, jx, jy);
    await up(4);
    await step(4);
    ok(`${size}: a very quick tap still jumps`, (await js(() => window.jumps)) === 2, await js(() => window.jumps));
    await step(60);

    // the two stitches with a thumb of their own
    await js(() => { window.rung = 0; window.__loom.bus.on('toll', () => window.rung++); });
    for (const [name, ...at] of [['toll', ...(await mid('.ul-thumb-toll'))], ['wick', ...(await mid('.ul-thumb-wick'))]]) {
      const lit = await js(() => !!window.__loom.player.flame);
      await down(9, ...at);
      await step(4);
      await up(9);
      await step(40);
      if (name === 'toll') ok(`${size}: Bell rings your own bell`, (await js(() => window.rung)) >= 1, await js(() => window.rung));
      else ok(`${size}: Lamp lights the Crook, or puts it out`, (await js(() => !!window.__loom.player.flame)) !== lit);
      await step(60);
    }

    // aim a pin: hold, drag, let go
    const [px, py] = await mid('.ul-thumb-aim');
    await down(5, px, py);
    await step(10);
    const y0 = await js(() => window.__loom.rigging.yaw);
    await move(5, px - 20, py);
    await move(5, px - 60, py - 10);
    await step(3);
    ok(`${size}: holding Pin aims, dragging turns`, await js((y0) => window.__loom.input.held('aim') && Math.abs(window.__loom.rigging.yaw - y0) > 0.1, y0));
    await up(5);
    await step(4);
    ok(`${size}: letting go throws it`, await js(() => !window.__loom.input.held('aim') && window.__loom.player.pins === window.__loom.player.pinsMax - 1));

    // lens is a switch
    const [lx, ly] = await mid('.ul-thumb-lens');
    await down(6, lx, ly);
    await up(6);
    await step(20);
    ok(`${size}: Lens stays up after a tap`, (await js(() => window.__loom.input.held('lens'))) && (await js(() => document.querySelector('.ul-thumb-lens').getAttribute('aria-pressed'))) === 'true');
    await shoot(`touch-${size}-lens`);
    await down(6, lx, ly);
    await up(6);
    await step(5);
    ok(`${size}: and comes down on the next`, !(await js(() => window.__loom.input.held('lens'))));

    // menu by finger
    const [mx, my] = await mid('.ul-thumb-menu');
    await page.touchscreen.tap(mx, my);
    await step(3);
    ok(`${size}: Menu opens`, await see('.ul-menu.is-in'));
    ok(`${size}: thumbs are put away behind it`, !(await see('.ul-touch')));
    await page.tap('.ul-item:has-text("Settings")');
    await step(2);
    ok(`${size}: Controls describe thumbs`, /thumb/.test(await js(() => document.querySelector('.ul-leaf').textContent)));
    await shoot(`touch-${size}-controls`);
    if (w < 720) await page.tap('.ul-leaf-back');
    await page.tap('.ul-item:has-text("Resume")');
    await page.waitForTimeout(260);
    await step(4);
    ok(`${size}: Resume resumes`, !(await see('.ul-menu')) && (await see('.ul-thumb-jump')));

    // talk by tapping
    await js((src) => void window.__loom.ui.talk(window.E, new Function(`return (${src})()`)()), lines.toString());
    await step(3);
    await page.waitForTimeout(300);
    for (let i = 0; i < 3; i++) {
      const [x, y] = await mid('.ul-talk-text');
      await page.touchscreen.tap(x, y);
      await step(2);
    }
    ok(`${size}: tapping the label talks`, (await js(() => document.querySelectorAll('.ul-answer').length)) === 2);
    await page.tap('.ul-answer:nth-child(1)');
    ok(`${size}: an answer can be tapped`, (await js(() => window.picked)) === 'open');
    await ctx.close();
  }
}

/* ---------- sizes: DESIGN.md §11 ---------- */
async function sizes() {
  const save = {
    log: Object.fromEntries(
      ['Nib|PREY · LINT GRAZER|alive', 'Shuttlejaw|PREDATOR · AMBUSHER|threat', 'Anchor Ring|MECHANISM|use', 'Mooring Bell|MECHANISM|lore'].map((s) => {
        const [title, sort, tone] = s.split('|');
        return [title, { title, sort, tone, text: 'A plain fact, then an odd one, at about the length these usually run to, so the slip is a fair size.', facts: ['Eats: lint', 'Fears: fire'] }];
      }),
    ),
    flags: { 'hint:move': 1 },
  };
  for (const [size, finger, text] of [
    ['1280x720', false],
    ['844x390', true],
    ['390x844', true],
    ['320x568', true],
    ['360x640', true, 1.4],
    ['2560x1440', false],
  ]) {
    if (only && !only.split(',').includes(size)) continue;
    const { page, step, js, ctx, shoot } = await open(size, { touch: finger, dpr: finger ? 2 : 1, save: { ...save, settings: { text } }, query: 'debug=1&halt=1&title=1' });
    const least = finger ? 40 : 24;
    const audit = async (where) => {
      await page.waitForTimeout(300);
      const r = await js((least) => {
        const W = innerWidth,
          H = innerHeight,
          small = [],
          out = [],
          hits = [];
        const all = [...document.querySelectorAll('.ul button, .ul a[href], .ul input')].filter((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.closest('[inert]'));
        for (const e of all) {
          const box = e.closest('label') && e.type === 'radio' ? e.closest('label') : e;
          const r = box.getBoundingClientRect(),
            name = (e.getAttribute('aria-label') ?? e.textContent ?? '').slice(0, 24) || e.className;
          if (r.width < least - 0.5 || r.height < least - 0.5) small.push(`${name} ${Math.round(r.width)}x${Math.round(r.height)}`);
          if (r.left < -1 || r.right > W + 1) out.push(name);
          // a target is only as good as what's on top of it
          const x = r.x + r.width / 2,
            y = r.y + r.height / 2;
          if (y > 0 && y < H && x > 0 && x < W) {
            const t = document.elementFromPoint(x, y);
            const scroller = e.closest('.ul-leaf-body, .ul-log-index, .ul-log-slip, .ul-set, .ul-bench-scroll, .ul-menu-side, .ul-rows, .ul-shelf, .ul-tabs, .ul-start');
            const s = scroller?.getBoundingClientRect();
            // (the workbench is for whoever makes this, and may sit under a scene's own button)
            if (t && !t.closest('.ul-scene') && !box.contains(t) && !t.contains(box) && !(s && (y < s.top || y > s.bottom))) hits.push(`${name} under ${t.className || t.tagName}`);
          }
        }
        // panels must fit the screen, and the last thing in each scroller must be reachable
        for (const e of document.querySelectorAll('.ul-choose, .ul-bench, .ul-talk, .ul-leaf, .ul-menu-side, .ul-start, .ul-slip.is-in')) {
          if (!e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || e.closest('.ul-leaf-body, .ul-log-slip')) continue;
          const r = e.getBoundingClientRect();
          if (r.top < -1 || r.bottom > H + 1) out.push(`${e.className} runs ${Math.round(Math.max(-r.top, r.bottom - H))} px off the screen`);
        }
        for (const s of document.querySelectorAll('.ul-rows, .ul-shelf, .ul-set, .ul-leaf-body, .ul-bench-scroll, .ul-log-index, .ul-log-slip, .ul-menu-side')) {
          if (!s.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || s.scrollHeight <= s.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(s).overflowY)) continue;
          const was = s.scrollTop;
          s.scrollTop = 1e6;
          const last = s.lastElementChild.getBoundingClientRect();
          if (last.bottom > H + 1) out.push(`the end of ${s.className} can't be reached`);
          s.scrollTop = was;
        }
        const wide = [...document.querySelectorAll('.ul :is(section, aside, .ul-leaf-body, .ul-menu-side)')].filter((e) => e.checkVisibility() && e.scrollWidth > e.clientWidth + 1).map((e) => e.className);
        return { n: all.length, small, out, hits, wide };
      }, least);
      ok(`${size}${text ? ' large type' : ''} ${where}: ${r.n} targets ≥ ${least} px, none clipped, covered or scrolling sideways`, !r.small.length && !r.out.length && !r.hits.length && !r.wide.length, r.small.length + r.out.length + r.hits.length + r.wide.length ? r : '');
      await shoot(`size-${size}${text ? '-large' : ''}-${where.replace(/\W+/g, '-')}`);
    };
    await step(4);
    await js(stock);
    await audit('first screen');
    await js(() => document.querySelector('.ul-save .is-delete').click());
    await audit('first screen, asked');
    await js(() => document.querySelector('.ul-save .is-keep').click());
    await page.click('.ul-save-open.is-on');
    await page.waitForTimeout(450);
    await step(240);
    await audit('playing');
    await js(() => window.__loom.input.press('menu'));
    await step(2);
    await js(() => window.__loom.input.press('menu', false));
    await step(2);
    await audit('menu');
    for (const name of ['Logbook', 'Sewing basket', 'Settings']) {
      await js((n) => [...document.querySelectorAll('.ul-item')].find((b) => b.textContent.startsWith(n)).click(), name);
      await audit(name);
      for (const shelf of ({ 'Sewing basket': ['Smock', 'Notions', 'Crook', 'Purse'], Settings: ['Sound', 'Camera', 'Screen', 'Help', 'Controls'], Logbook: ['Things', 'Places', 'People', 'Pages', 'Findings', 'Animals'] })[name])
        if (await js((n) => { const b = [...document.querySelectorAll('.ul-tab')].find((b) => b.firstElementChild.textContent === n); if (b.offsetParent) b.click(); return !!b.offsetParent; }, shelf)) await audit(`${name}, ${shelf}`);
      await js(() => document.querySelector('.ul-leaf-back').click());
    }
    await js(() => document.querySelector('.ul-item').click());
    await page.waitForTimeout(260);
    await step(4);
    await js(() => window.__loom.ui.bench());
    await step(20);
    await audit('workbench');
    await js(() => window.__loom.ui.bench());
    await js(() => void window.__loom.ui.choose('The Ha’penny Three', Array.from({ length: 10 }, (_, i) => ({ id: 'n' + i, label: 'Second Button Eye', detail: 'The Lens reads faster and further', cost: '26 lint', disabled: i === 3 })), 'We, one merchant, have what you want.'));
    await step(3);
    await audit('shop');
    await ctx.close();
  }
}

try {
  const parts = { map, menu, basket, talk, lens, bench, hints, words, trips, slots, prefs, cards, logbook, pad, touch, sizes };
  // In the order asked for. One that trips over does not take the rest with it.
  for (const name of part === 'all' ? Object.keys(parts) : part.split(','))
    try {
      await parts[name]();
    } catch (e) {
      ok(`${name} got to its end`, false, String(e.stack ?? e).split('\n').slice(0, 4).join(' | '));
    }
} finally {
  await browser.close();
}
console.log(bad ? `${bad} failed` : 'all good');
process.exit(bad ? 1 : 0);
