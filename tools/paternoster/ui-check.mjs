#!/usr/bin/env node
/**
 * Plays Paternoster's interface with real keys, mouse, touches and a made-up gamepad. Needs `npm run dev` (or PN_URL).
 *
 *   node tools/paternoster/ui-check.mjs            everything
 *   node tools/paternoster/ui-check.mjs keys pad   only some of: keys mouse bag touch pad targets
 *
 * Exits 1 if anything fails. Shares shot.mjs's limit of four browsers.
 */
import { createRequire } from 'node:module';
import { closeSync, mkdirSync, openSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const base = process.env.PN_URL ?? 'http://127.0.0.1:5199/';
const only = process.argv.slice(2);

const locks = '/tmp/paternoster-locks';
mkdirSync(locks, { recursive: true });
let mine = null;
for (; !mine; ) {
  for (let i = 0; i < 4 && !mine; i++) {
    const f = `${locks}/${i}`;
    try {
      const fd = openSync(f, 'wx');
      writeFileSync(fd, String(process.pid));
      closeSync(fd);
      mine = f;
    } catch {
      try {
        process.kill(+readFileSync(f, 'utf8'), 0);
      } catch (e) {
        if (e.code === 'ESRCH') try { unlinkSync(f); } catch {}
      }
    }
  }
  if (!mine) await new Promise((r) => setTimeout(r, 300 + Math.random() * 300));
}
process.on('exit', () => { try { unlinkSync(mine); } catch {} });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = 0;
let passed = 0;
const ok = (what, yes, more) => {
  if (yes) passed++;
  else failed++;
  console.log(`${yes ? 'ok  ' : 'FAIL'} ${what}${yes || more === undefined ? '' : `  (${JSON.stringify(more)})`}`);
};

async function open({ size = [1280, 720], touch = false, pad = false, calm = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: touch, isMobile: touch, reducedMotion: calm ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    // other people are editing: no hot reload in the middle of a check
    window.WebSocket = class extends EventTarget { constructor() { super(); this.readyState = 0; } send() {} close() {} };
  });
  if (pad) await page.addInitScript(() => {
    const g = { connected: true, id: 'Made-up pad', index: 0, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
    window.__pad = g;
    navigator.getGamepads = () => [g];
  });
  page.on('pageerror', (e) => ok(`no page error: ${e.message}`, false));
  page.on('console', (m) => m.type() === 'error' && !/WebSocket|vite/.test(m.text()) && ok(`no console error: ${m.text().slice(0, 300)}`, false));
  await page.goto(`${base}#/paternoster?debug=1&seed=5&halt=1`);
  await page.waitForFunction(() => window.__pn, null, { timeout: 90000 });
  await page.evaluate(() => {
    const { sim } = window.__pn;
    window.seen = [];
    for (const k of ['swing', 'shoot', 'dodge', 'soup', 'device', 'wave', 'equip', 'use', 'denied']) sim.bus.on(k, (e) => window.seen.push(k + (k === 'denied' ? `:${e.what}` : '')));
  });
  page.run = (s) => page.evaluate((s) => window.__pn.run(s), s);
  page.step = () => page.run(1 / 60);
  page.get = (f, a) => page.evaluate(f, a);
  page.seen = () => page.evaluate(() => window.seen.splice(0));
  page.top = () => page.evaluate(() => window.__pn.app.ui.layers.top?.id ?? null);
  /** Let a fade that the app is waiting for finish. */
  page.settle = async () => {
    for (let i = 0; i < 4; i++) {
      await page.run(0.7);
      await page.waitForTimeout(20);
    }
  };
  page.go = async (f) => {
    await page.evaluate((f) => void window.__pn.app.go(f), f);
    await page.settle();
  };
  /** Nobody else on the floor, and plenty in the bag. */
  page.calmFloor = () => page.evaluate(() => {
    const s = window.__pn.sim;
    s.land.encounters.forEach((e) => (e.state = 'done'));
    s.foes.forEach((f) => (f.dead = true));
    for (const p of s.land.props) p.x += 200;
  });
  page.kit = () => page.evaluate(() => {
    const { sim } = window.__pn;
    for (const slot of ['head', 'head', 'head', 'tool', 'tool', 'back', 'gun', 'legs', 'arm', 'device', 'device']) sim.gain(sim.roll({ slot, min: 'offbook' }));
    Object.assign(sim.profile, { coupons: 200, solder: 9, runs: 2, told: [] });
    sim.offer = null;
  });
  return page;
}

const checks = {
  async keys() {
    const p = await open();
    ok('title is up and Start has focus', (await p.top()) === 'title' && (await p.get(() => /Start/.test(document.activeElement.textContent))));
    await p.keyboard.press('Escape');
    ok('Esc leaves the title alone', (await p.top()) === 'title');
    await p.keyboard.press('Enter');
    await p.settle();
    ok('Enter starts the first floor', (await p.get(() => window.__pn.app.mode)) === 'floor' && (await p.top()) === null);
    await p.calmFloor();
    const at = () => p.get(() => ({ x: window.__pn.sim.hero.x, z: window.__pn.sim.hero.z }));
    let a = await at();
    await p.keyboard.down('KeyW');
    await p.run(0.4);
    await p.keyboard.up('KeyW');
    let b = await at();
    ok('W walks up the screen (−z)', b.z < a.z - 0.8 && Math.abs(b.x - a.x) < 0.3, { a, b });
    await p.run(0.5);
    a = await at();
    await p.keyboard.press('ArrowRight');
    await p.run(0.3);
    b = await at();
    ok('a quick tap on → still takes a step', b.x > a.x + 0.005, { a, b });
    await p.seen();
    for (const [key, what] of [['KeyJ', 'swing'], ['Space', 'dodge'], ['KeyG', 'wave']]) {
      await p.keyboard.press(key);
      await p.step();
      await p.run(0.05);
      ok(`a quick tap on ${key} counts: ${what}`, (await p.seen()).includes(what));
      await p.run(1.2);
    }
    await p.get(() => (window.__pn.sim.hero.hp = 20));
    await p.keyboard.press('KeyQ');
    await p.run(0.1);
    ok('Q takes soup', (await p.seen()).includes('soup'));
    await p.run(0.8);
    await p.keyboard.press('KeyQ');
    await p.run(0.1);
    ok('soup too soon shakes the soup slip', (await p.seen()).includes('denied:soup') && (await p.get(() => !!document.querySelector('.pn-slip-soup.is-no'))));
    await p.kit();
    await p.get(() => { const s = window.__pn.sim; s.gain(s.roll({ slot: 'head', level: 60, min: 'offbook' })); window.uid = s.offer?.item.uid; });
    await p.run(0.3);
    ok('a find offers itself on the card', await p.get(() => !!window.uid && !!document.querySelector('.pn-card.is-in .pn-card-go')));
    await p.keyboard.press('KeyE');
    await p.run(0.1);
    ok('E wears it, without stopping play', await p.get(() => window.__pn.sim.wear.isWorn(window.uid) && !window.__pn.app.paused));

    await p.keyboard.press('KeyI');
    ok('I opens the bag and time stops', (await p.top()) === 'bag' && (await p.get(() => window.__pn.app.paused)));
    const t0 = await p.get(() => window.__pn.sim.floorTime);
    await p.keyboard.down('KeyW');
    await p.run(0.5);
    await p.keyboard.up('KeyW');
    ok('nothing moves while it is open', (await p.get(() => window.__pn.sim.floorTime)) === t0);
    await p.keyboard.press('Escape');
    ok('Esc shuts the bag', (await p.top()) === null && !(await p.get(() => window.__pn.app.paused)));
    await p.keyboard.press('Escape');
    ok('Esc pauses, Resume has focus', (await p.top()) === 'pause' && (await p.get(() => /Resume/.test(document.activeElement.textContent))));
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('ArrowDown');
    ok('arrows walk the panel', await p.get(() => /Settings/.test(document.activeElement.textContent)), await p.get(() => document.activeElement.textContent));
    await p.keyboard.press('Enter');
    ok('Settings opens over it', (await p.top()) === 'settings');
    const tabs = [];
    for (let i = 0; i < 9; i++) {
      await p.keyboard.press('Tab');
      tabs.push(await p.get(() => (document.activeElement.closest('.pn-form')?.getAttribute('aria-label') ?? document.activeElement.closest('.pn-form')?.querySelector('h2')?.textContent) ?? document.activeElement.tagName));
    }
    ok('Tab never reaches the panel underneath', !tabs.includes('Paused'), tabs);
    await p.get(() => document.querySelector('[data-k=shake]').focus());
    await p.keyboard.press('Space');
    ok('Space flips a switch and saves it', await p.get(() => window.__pn.sim.profile.settings.shake === false && /"shake":false/.test(localStorage.getItem('paternoster:v1'))));
    await p.keyboard.press('Escape');
    ok('Esc shuts only the top one and focus goes back', (await p.top()) === 'pause' && (await p.get(() => /Settings/.test(document.activeElement.textContent))));
    await p.keyboard.press('Escape');
    await p.keyboard.press('KeyM');
    ok('M opens the plan', (await p.top()) === 'map');
    await p.keyboard.press('KeyM');
    ok('M shuts it again', (await p.top()) === null);
    await p.context().close();
  },

  async mouse() {
    const p = await open();
    await p.go(1);
    await p.calmFloor();
    const aim = () => p.get(() => window.__pn.app.ui.input().aim ?? null);
    ok('no aim until the mouse is used', (await aim()) === null);
    await p.mouse.move(700, 300);
    await p.mouse.move(900, 360);
    const got = await aim();
    const want = await p.get(() => window.__pn.app.cam.ground(900 / 1280, 360 / 720, window.__pn.sim.hero.y));
    ok('a moving mouse aims at the floor under it', got && Math.hypot(got.x - want.x, got.z - want.z) < 0.6, { got, want });
    await p.run(3);
    ok('and stops aiming once left alone', (await aim()) === null);
    await p.seen();
    await p.mouse.click(800, 300);
    await p.run(0.1);
    ok('left click hits', (await p.seen()).includes('swing'));
    await p.run(1);
    await p.mouse.click(800, 300, { button: 'right' });
    await p.run(0.1);
    ok('right click shoots', (await p.seen()).includes('shoot'));
    await p.mouse.move(800, 300);
    await p.mouse.down();
    await p.run(1);
    await p.seen();
    await p.mouse.down({ button: 'right' });
    await p.run(0.6);
    ok('right button counts while the left is held', (await p.seen()).includes('shoot'));
    await p.mouse.up({ button: 'right' });
    await p.mouse.up();
    await p.run(1);
    await p.seen();
    await p.click('.pn-top-bag');
    await p.run(0.2);
    ok('a click on Bag opens it and is not a swing', (await p.top()) === 'bag' && !(await p.seen()).length);
    await p.waitForTimeout(300);
    await p.click('.pn-bag .pn-form-head .pn-x');
    await p.run(0.2);
    ok('the cross shuts it and is not a swing', (await p.top()) === null && !(await p.seen()).length);
    await p.click('.pn-top-pause');
    await p.waitForTimeout(300);
    await p.mouse.click(30, 400);
    ok('a click beside a panel shuts it', (await p.top()) === null);
    await p.context().close();
  },

  async bag() {
    const p = await open();
    await p.go(1);
    await p.calmFloor();
    await p.kit();
    await p.keyboard.press('KeyI');
    await p.waitForTimeout(350);
    const prof = (f) => p.get(`(() => { const s = __pn.sim, p = s.profile; return ${f}; })()`);
    await p.click('[data-k=slot-head0]');
    const loose = await p.get(() => { const s = window.__pn.sim; return s.profile.bag.find((i) => !s.wear.isWorn(i.uid) && document.querySelector(`[data-k="item-${i.uid}"]`)).uid; });
    await p.click(`[data-k="item-${loose}"]`);
    await p.click('[data-k=wear]');
    ok('Wear it wears it', await p.get((u) => window.__pn.sim.wear.isWorn(u), loose));
    ok('worn things cannot be scrapped', (await p.locator('[data-k=scrap]').count()) === 0);
    const best = p.locator('[data-k=best]');
    ok('Wear the strongest is on offer', await best.isEnabled());
    await best.click();
    ok('and one tap wears the strongest everywhere', await p.get(() => {
      const { wear, profile } = window.__pn.sim;
      const max = {};
      for (const i of profile.bag) { const s = wear.defOf(i).slot; if (s !== 'device') max[s] = Math.max(max[s] ?? 0, i.volts); }
      return Object.entries(max).every(([s, v]) => wear.item(s).volts === v);
    }));
    const pickLoose = async () => {
      const u = await p.get(() => { const s = window.__pn.sim; return s.profile.bag.find((i) => !s.wear.isWorn(i.uid) && document.querySelector(`[data-k="item-${i.uid}"]`))?.uid; });
      await p.click(`[data-k="item-${u}"]`);
      return u;
    };
    const u1 = await pickLoose();
    const before = await prof('p.bag.length');
    await p.click('[data-k=scrap]');
    ok('Scrap takes it off the shelf', (await p.locator(`[data-k="item-${u1}"]`).count()) === 0);
    await p.click('[data-k=undo]');
    ok('Undo puts it back, nothing lost', (await p.locator(`[data-k="item-${u1}"]`).count()) === 1 && (await prof('p.bag.length')) === before && (await prof('p.coupons')) === 200);
    await p.click('[data-k=scrap]');
    await p.keyboard.press('Escape');
    ok('leaving the bag makes it final and pays', (await prof('p.bag.length')) === before - 1 && (await prof('p.coupons')) > 200);
    // sockets
    await p.get(() => {
      const { sim } = window.__pn;
      let it;
      for (let i = 0; i < 200 && !it; i++) { const q = sim.roll({ slot: 'tool', min: 'offbook' }); if (q.sockets.length && q.sockets[0].choices.length === 3) it = q; }
      sim.gain(it);
      sim.offer = null;
      window.it = it;
    });
    await p.keyboard.press('KeyI');
    await p.waitForTimeout(350);
    await p.click('[data-k=slot-tool0]');
    await p.click(`[data-k="item-${await p.get(() => window.it.uid)}"]`);
    if ((await p.getAttribute('[data-k=sock-0]', 'aria-expanded')) !== 'true') await p.click('[data-k=sock-0]');
    await p.waitForTimeout(300);
    ok('an empty socket offers three, with three tiers each', (await p.locator('.pn-sock.is-open [role=radio]').count()) === 3 && (await p.locator('.pn-sock.is-open .pn-tiers li').count()) === 3);
    await p.locator('.pn-sock.is-open [role=radio]').nth(1).click();
    const s0 = await prof('p.solder');
    await p.click('[data-k=sew-0]');
    ok('Sew in uses the one chosen', await p.get(() => window.it.sockets[0].pick === window.it.sockets[0].choices[1] && window.it.sockets[0].tier === 1) && (await prof('p.solder')) < s0);
    await p.click('[data-k=sew-0]');
    ok('Raise takes it to tier II', await p.get(() => window.it.sockets[0].tier === 2));
    await p.click('[data-k=unsew-0]');
    ok('Take out gives all the solder back', (await prof('p.solder')) === s0 && (await p.get(() => !window.it.sockets[0].pick)));
    await p.context().close();
  },

  async touch() {
    const p = await open({ size: [390, 844], touch: true });
    const cdp = await p.context().newCDPSession(p);
    const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
    const mid = async (sel) => { const r = await p.locator(sel).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
    await p.tap('.pn-title .is-primary');
    await p.settle();
    ok('a tap on Start starts', (await p.get(() => window.__pn.app.mode)) === 'floor');
    await p.calmFloor();
    ok('touch controls are up', await p.get(() => document.querySelector('.pn').classList.contains('is-touch') && document.querySelector('.pn-thumb-tool').checkVisibility()));
    const z0 = await p.get(() => window.__pn.sim.hero.z);
    await send('touchStart', [[80, 700, 1]]);
    await send('touchMove', [[80, 660, 1]]);
    await send('touchMove', [[80, 640, 1]]);
    await p.run(0.4);
    ok('the stick grows under the left thumb and up is up', (await p.get(() => window.__pn.sim.hero.z)) < z0 - 0.7);
    await p.seen();
    const hit = await mid('.pn-thumb-tool');
    // a touchEnd lists the fingers that lift
    await send('touchStart', [[80, 640, 1], [...hit, 2]]);
    await send('touchEnd', [[...hit, 2]]);
    await p.run(0.1);
    ok('a quick tap on Hit lands while the stick is held', (await p.seen()).includes('swing'));
    const z1 = await p.get(() => window.__pn.sim.hero.z);
    await p.run(0.6);
    ok('and walking carries on', (await p.get(() => window.__pn.sim.hero.z)) < z1 - 0.3);
    await p.get(() => { const s = window.__pn.sim; s.gain(s.roll({ slot: 'head', min: 'offbook' })); s.gain(s.roll({ slot: 'head', level: 60, min: 'offbook' })); window.uid = s.offer?.item.uid; });
    await p.run(0.3);
    // back the way we came: there is a wall up there
    await send('touchMove', [[80, 780, 1]]);
    const wear = await mid('.pn-thumb-wear');
    await send('touchStart', [[80, 780, 1], [...wear, 2]]);
    await send('touchEnd', [[...wear, 2]]);
    const z3 = await p.get(() => window.__pn.sim.hero.z);
    await p.run(0.3);
    ok('Wear it works with the other thumb still walking', (await p.get(() => window.__pn.sim.wear.isWorn(window.uid))) && (await p.get(() => window.__pn.sim.hero.z)) > z3 + 0.3);
    await send('touchEnd', [[80, 780, 1]]);
    await p.run(0.4);
    const z2 = await p.get(() => window.__pn.sim.hero.z);
    await p.run(0.4);
    ok('letting go stops', Math.abs((await p.get(() => window.__pn.sim.hero.z)) - z2) < 0.05);
    await p.kit();
    await p.run(0.2);
    await p.get(() => (window.__pn.sim.hero.hp = 20));
    await p.tap('.pn-thumb-soup');
    await p.run(0.1);
    ok('Soup', (await p.seen()).includes('soup'));
    await p.run(0.8);
    await p.tap('.pn-thumb-soup');
    await p.run(0.1);
    ok('soup too soon shakes its own button', await p.get(() => !!document.querySelector('.pn-thumb-soup.is-no')));
    // one that works anywhere: a washing line needs somebody to peg
    await p.get(() => { const { sim } = window.__pn; const it = { uid: sim.profile.nextUid++, def: 'fusebox', volts: 9, sockets: [] }; sim.profile.bag.push(it); sim.equip(it.uid, 0); });
    await p.run(0.2);
    await p.tap('.pn-thumb-d0');
    await p.run(0.1);
    ok('a gadget button', (await p.seen()).includes('device'));
    await p.tap('.pn-top-bag');
    await p.waitForTimeout(350);
    ok('Bag opens', (await p.top()) === 'bag');
    await p.tap('.pn-item >> nth=1');
    await p.waitForTimeout(350);
    const foot = await p.locator('.pn-detail-foot').boundingBox();
    ok('an item opens a sheet whose buttons are at the thumb', foot.y > 600 && foot.y + foot.height <= 845, foot);
    await p.tap('[data-k=fold]');
    await p.waitForTimeout(300);
    ok('the sheet folds away and the bag stays', (await p.top()) === 'bag' && !(await p.get(() => !!document.querySelector('.is-sheet'))));
    await p.tap('.pn-bag .pn-form-head .pn-x');
    ok('and shuts', (await p.top()) === null);
    await p.context().close();
  },

  async pad() {
    const p = await open({ pad: true });
    const set = (b, on) => p.get(([b, on]) => { const q = window.__pad.buttons[b]; q.pressed = on; q.value = on ? 1 : 0; }, [b, on]);
    const press = async (b) => { await set(b, true); await p.step(); await set(b, false); await p.step(); };
    const stick = (...a) => p.get((a) => (window.__pad.axes = a), a);
    await p.step();
    await press(0);
    await p.settle();
    ok('A on Start starts', (await p.get(() => window.__pn.app.mode)) === 'floor');
    await p.calmFloor();
    ok('prompts turn into pad buttons', (await p.get(() => document.querySelector('.pn').dataset.device)) === 'pad');
    const at = () => p.get(() => ({ x: window.__pn.sim.hero.x, z: window.__pn.sim.hero.z }));
    const a = await at();
    await stick(0.9, 0, 0, 0);
    await p.run(0.4);
    await stick(0, 0, 0, 0);
    ok('left stick walks', (await at()).x > a.x + 0.7);
    await stick(0.12, 0.1, 0, 0);
    await p.run(0.4);
    const b = await at();
    await p.run(0.4);
    ok('and has a dead zone', Math.abs((await at()).x - b.x) < 0.02);
    await stick(0, 0, 0, -1);
    const aim = await p.get(() => { const i = window.__pn.app.ui.input(); return i.aim && i.aim.z - window.__pn.sim.hero.z; });
    ok('right stick aims', aim < -4, aim);
    await stick(0, 0, 0, 0);
    await p.kit();
    await p.seen();
    for (const [btn, what] of [[2, 'swing'], [7, 'shoot'], [0, 'dodge'], [4, 'device']]) {
      await press(btn);
      await p.run(0.05);
      ok(`button ${btn}: ${what}`, (await p.seen()).includes(what));
      await p.run(1.3);
    }
    await press(9);
    ok('Start pauses', (await p.top()) === 'pause');
    await p.seen();
    await press(13);
    await press(13);
    ok('D-pad walks the panel', await p.get(() => /Settings/.test(document.activeElement.textContent)), await p.get(() => document.activeElement.textContent));
    await press(0);
    ok('A opens Settings', (await p.top()) === 'settings');
    await p.get(() => document.querySelector('[data-k=music]').focus());
    const m = await p.get(() => window.__pn.sim.profile.settings.music);
    await press(14);
    ok('left turns a slider down', (await p.get(() => window.__pn.sim.profile.settings.music)) < m);
    await press(1);
    await press(1);
    await p.run(0.1);
    ok('B backs out twice, and never becomes soup or a dodge', (await p.top()) === null && !(await p.seen()).length);
    await press(8);
    ok('Back opens the bag', (await p.top()) === 'bag');
    const slot = () => p.get(() => document.querySelector('.pn-slot[aria-pressed=true]').dataset.k);
    const s = await slot();
    await press(5);
    ok('RB goes to the next slot', (await slot()) !== s);
    await press(4);
    ok('LB goes back', (await slot()) === s);
    await p.get(() => { const { sim } = window.__pn; const it = sim.profile.bag.find((i) => !sim.wear.isWorn(i.uid) && document.querySelector(`[data-k="item-${i.uid}"]`)); document.querySelector(`[data-k="item-${it.uid}"]`).focus(); window.want = it.uid; });
    await press(0);
    await press(3);
    ok('A picks and Y wears', await p.get(() => window.__pn.sim.wear.isWorn(window.want)));
    await p.context().close();
  },

  /** DESIGN.md §11: 40 px targets, names, nothing cut off or off the side, in every panel and size. */
  async targets() {
    for (const [size, touch] of [[[1280, 720], false], [[390, 844], true], [[844, 390], true], [[320, 640], true]]) {
      const p = await open({ size, touch, calm: true });
      const audit = async (where) => {
        await p.waitForTimeout(260);
        const bad = await p.get(() => {
          const out = [];
          const vis = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[inert]');
          for (const e of document.querySelectorAll('.pn button, .pn a[href], .pn input')) {
            if (!vis(e)) continue;
            const r = e.getBoundingClientRect();
            const n = (e.getAttribute('aria-label') || e.textContent || e.closest('label')?.textContent || '').trim().slice(0, 30);
            if (!n) out.push(`no name: ${e.className}`);
            if (r.width < 40 || r.height < 40) out.push(`${n}: ${Math.round(r.width)}x${Math.round(r.height)}`);
            if (r.left < -1 || r.right > innerWidth + 1) out.push(`${n}: off the side`);
          }
          for (const e of document.querySelectorAll('.pn *')) if (vis(e) && e.clientWidth && e.scrollWidth > e.clientWidth + 2 && /auto|scroll|hidden/.test(getComputedStyle(e).overflowX) && !e.matches('.pn-map *, .pn-thumb')) out.push(`cut off: ${e.className}`);
          for (const e of document.querySelectorAll('.pn-form')) if (vis(e) && (e.getBoundingClientRect().bottom > innerHeight + 1 || e.getBoundingClientRect().top < -1)) out.push('panel taller than the screen');
          if (document.documentElement.scrollWidth > innerWidth) out.push('page scrolls sideways');
          return out;
        });
        ok(`${size.join('x')} ${where}`, !bad.length, bad);
      };
      const show = async (id) => {
        await p.get((id) => { const u = window.__pn.app.ui; u.layers.clear(); u.open(id); }, id);
        await p.step();
        await audit(id);
      };
      await audit('title');
      await p.go(1);
      await p.kit();
      await p.get(() => { const s = window.__pn.sim; s.gain(s.roll({ slot: 'head', level: 60, min: 'offbook' })); });
      await p.run(0.3);
      await audit('playing, with a find');
      for (const id of ['pause', 'settings', 'map', 'bag']) await show(id);
      await p.get(() => { const it = [...document.querySelectorAll('.pn-item')].at(-1); it.click(); });
      await audit('an item');
      await p.get(() => { window.__pn.app.ui.layers.clear(); window.__pn.app.finish(); });
      await p.run(0.2);
      await audit('tally');
      await p.get(() => window.__pn.app.setMode('dead'));
      await p.run(0.2);
      await audit('out of fuses');
      await p.get(() => window.__pn.sim.profile.tenants.push('nobody'));
      await p.go(0);
      for (const id of ['lift', 'stall', 'bench']) await show(id);
      await p.context().close();
    }
  },
};

for (const [name, run] of Object.entries(checks)) {
  if (only.length && !only.includes(name)) continue;
  console.log(`\n${name}`);
  try {
    await run();
  } catch (e) {
    ok(`${name} ran to the end: ${String(e.message ?? e).split('\n').slice(0, 3).join(' ')}`, false);
  }
}
console.log(`\n${passed} passed, ${failed} failed`);
await browser.close();
process.exit(failed ? 1 : 0);
