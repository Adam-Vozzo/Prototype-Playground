// What happens to people on real phones: no signal, no WebGL, a call in the middle of a race, the graphics card taking its memory back, the back button, two tabs,
// a saved night full of nonsense, a gamepad unplugged, ten visits in a row. Plays the game as anyone gets it (no ?qa), except where it has to look inside.
//   node scripts/midnight-wash/test-sturdy.mjs [load|play|save|visits]      about a minute
import { URL_BASE, withPage } from './browser.mjs';
const only = process.argv[2], bad = []; let n = 0;
const ok = (is, what, got) => { n++; if (!is) bad.push(what); console.log(`${is ? 'ok' : 'NO'}  ${what}${is || got === undefined ? '' : `  (${JSON.stringify(got)})`}`); };
const part = async (name, o, job) => { if (!only || only === name) { console.log(`\n${name}`); await withPage(o, async (page) => { page.setDefaultTimeout(60000); await page.addInitScript(watch); await job(page); }); } };

/** Counts what a page holds on to, and skips the drawing itself: nobody looks at these pictures, and without a graphics card they'd take an hour. */
function watch() {
  const W = (window.__w = { gl: [], sound: [], urls: new Set(), workers: 0, timers: new Set(), drawn: 0, locks: 0 });
  const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { const r = get.call(this, t, ...a); if (t === 'webgl2' && r && !W.gl.includes(r)) W.gl.push(r); return r; };
  for (const d of ['drawElements', 'drawElementsInstanced', 'drawArrays', 'drawArraysInstanced']) WebGL2RenderingContext.prototype[d] = () => { W.drawn++; };
  const A = window.AudioContext; window.AudioContext = class extends A { constructor(...a) { super(...a); W.sound.push(this); } };
  const { createObjectURL: make, revokeObjectURL: free } = URL; URL.createObjectURL = (b) => { const u = make.call(URL, b); W.urls.add(u); return u; }; URL.revokeObjectURL = (u) => { W.urls.delete(u); free.call(URL, u); };
  const K = window.Worker; window.Worker = class extends K { constructor(...a) { super(...a); W.workers++; } terminate() { W.workers--; super.terminate(); } };
  const { setInterval: every, clearInterval: stop } = window; window.setInterval = (...a) => { const i = every(...a); W.timers.add(i); return i; }; window.clearInterval = (i) => { W.timers.delete(i); stop(i); };
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { W.locks++; return { release: async () => { W.locks--; } }; } } });
  W.hide = (on) => { Object.defineProperty(document, 'hidden', { configurable: true, value: on }); Object.defineProperty(document, 'visibilityState', { configurable: true, value: on ? 'hidden' : 'visible' }); document.dispatchEvent(new Event('visibilitychange')); };
  Object.defineProperty(navigator, 'keyboard', { configurable: true, value: { getLayoutMap: async () => new Map([['KeyW', 'z'], ['KeyA', 'q'], ['KeyS', 's'], ['KeyD', 'd'], ['KeyF', 'f'], ['KeyC', 'c']]) } }); // a French one
  W.pads = []; navigator.getGamepads = () => W.pads;
}
const GAME = '#/midnight-wash', PHONE = { viewport: { width: 390, height: 844 }, touch: true };
const there = (page, q, ms = 60000) => page.waitForFunction((q) => [...document.querySelectorAll(q)].some((e) => e.checkVisibility()), q, { timeout: ms }).then(() => true, () => false);
const gone = (page, q, ms = 60000) => page.waitForFunction((q) => !document.querySelector(q), q, { timeout: ms }).then(() => true, () => false);
/** What somebody could press right now: visible, and nothing over it. */
const buttons = (page) => page.evaluate(() => [...document.querySelectorAll('button, a')].filter((e) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e.checkVisibility() && t && e.contains(t); }).map((e) => e.textContent.trim()));
const press = (page, name) => page.evaluate((name) => [...document.querySelectorAll('button, a')].find((e) => e.checkVisibility() && e.textContent.trim() === name && !e.closest('.leaving'))?.click(), name);
const title = async (page) => (await there(page, '.mw-title')) && (await gone(page, '.mw-loading'));
const drive = async (page) => { await page.evaluate(() => [...document.querySelectorAll('.mw-title button')].find((e) => /Start the night|Carry on/.test(e.textContent)).click()); return there(page, '.mw-ui[data-at=drive]'); };
const paused = (page) => page.evaluate(() => !!document.querySelector('.mw-pausing'));

await part('load', PHONE, async (page) => {
  const cars = /cars[^/]*\.bin$/;
  await page.addInitScript(() => { let off; try { off = sessionStorage.noGl; } catch { return; } if (off) { const was = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : was.call(this, t, ...a); }; } });
  for (const [how, answer] of [['no signal', (r) => r.abort()], ['the server’s ill', (r) => r.fulfill({ status: 500, body: 'x' })], ['a hotel’s sign-in page instead', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><p>Sign in to use the wifi</p>' })]]) {
    await page.route(cars, answer); await page.goto('about:blank'); await page.goto(URL_BASE + GAME); await there(page, '.mw-sorry, .is-error', 20000); await page.waitForTimeout(150);
    const b = await buttons(page); ok(b.some((t) => /Try again|Retry/.test(t)) && b.includes('Library'), `${how}: two ways out, and nothing over them`, b); await page.unroute(cars);
  }
  await page.route(cars, () => {}); await page.goto('about:blank'); await page.goto(URL_BASE + GAME); ok(await there(page, '.mw-loading'), 'a file that never comes: says it’s loading'); await page.waitForTimeout(7000); ok((await buttons(page)).includes('Library'), 'and there’s a way out while it does', await buttons(page)); await page.unroute(cars);
  await page.evaluate(() => { try { sessionStorage.noGl = 1; } catch { /* no page */ } }); let asked = 0; page.on('request', (r) => { if (cars.test(r.url())) asked++; }); await page.goto('about:blank'); await page.goto(URL_BASE + GAME); await there(page, '.mw-sorry');
  const b = await buttons(page); ok(b.includes('Try again') && b.includes('Library'), 'no WebGL: says so', b); ok(!asked, 'before fetching a megabyte of cars');
});

await part('play', PHONE, async (page) => {
  page.on('pageerror', (e) => ok(false, `an error: ${e.message}`));
  await page.goto(`${URL_BASE}#/`); await there(page, 'a[href="#/midnight-wash"]'); await page.evaluate((g) => { location.hash = g; }, GAME); ok(await title(page), 'loads');
  const sound = () => page.evaluate(() => __w.sound.map((c) => c.state)), says = async (want, ms = 1500) => page.waitForFunction((want) => __w.sound.at(-1)?.state === want, want, { timeout: ms }).then(() => true, () => false);
  await page.touchscreen.tap(200, 300); ok(await says('running'), 'the first tap turns the sound on', await sound());
  ok(await page.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY === 'none'), 'pulling down on a menu doesn’t reload the page');
  await drive(page); await page.waitForTimeout(700);
  const loose = await page.evaluate(() => { const out = []; for (let x = 10; x < innerWidth; x += 38) for (let y = innerHeight * 0.35; y < innerHeight; y += 38) { const e = document.elementFromPoint(x, y); if (getComputedStyle(e).touchAction !== 'none') out.push(e.className); } return [...new Set(out)]; }); ok(!loose.length, 'no thumb can scroll or zoom the page while driving', loose);
  ok(await page.evaluate(() => { const c = document.querySelector('.mw-canvas'), e = new TouchEvent('touchstart', { bubbles: true, cancelable: true }); c.dispatchEvent(e); return e.defaultPrevented; }), 'nor bring up a magnifying glass'); ok(await page.evaluate(() => __w.locks === 1), 'the screen stays awake');
  // A phone call: the page goes, then comes back.
  await page.evaluate(() => __w.hide(true)); await page.waitForTimeout(400); ok((await paused(page)) && (await sound())[0] === 'suspended', 'hidden: paused and silent', await sound()); ok(await page.evaluate(() => __w.locks === 0), 'and the screen may sleep');
  await page.evaluate(() => __w.hide(false)); ok((await says('running')) && (await paused(page)), 'back again: sound, and still paused');
  // Another one, that only takes the sound.
  await page.evaluate(() => __w.sound.at(-1).suspend()); await page.touchscreen.tap(200, 20); ok(await says('running'), 'sound taken away comes back at the next tap', await sound());
  // The graphics card takes its memory back, as phones do.
  await press(page, 'Drive on'); await page.waitForTimeout(300); await page.evaluate(() => { const g = __w.gl.at(-1); g.getExtension('WEBGL_lose_context').loseContext(); }); const was = await page.evaluate(() => __w.gl.length); await page.waitForTimeout(300); ok(await paused(page), 'picture lost: paused');
  ok(await page.waitForFunction((was) => __w.gl.length > was && !__w.gl.at(-1).isContextLost() && !document.querySelector('.mw-loading') && document.querySelectorAll('.mw-canvas').length === 1, was, { timeout: 30000 }).then(() => true, () => false), 'and painted again by itself', await buttons(page));
  const draws = async () => { await page.evaluate(() => { __w.drawn = 0; }); await page.waitForTimeout(500); return page.evaluate(() => __w.drawn); }; await page.waitForTimeout(500); let d = await draws(); ok(d === 0, 'paused, nothing is painted over and over', d);
  await press(page, 'Drive on'); await page.waitForTimeout(300); d = await draws(); ok(!(await paused(page)) && d > 50, 'and you drive on', d);
  // A gamepad.
  await page.evaluate(() => { const b = (on) => ({ pressed: on, touched: on, value: on ? 1 : 0 }), pad = (i, down) => ({ index: i, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, k) => b(down.includes(k))) }); __w.pads = [pad(0, []), pad(1, [7])]; }); await page.waitForTimeout(400);
  ok(await page.evaluate(() => !document.querySelector('.mw-hud').classList.contains('is-touch')), 'the gamepad somebody’s pressing drives, not the first in the list'); await page.evaluate(() => { __w.pads = []; }); await page.waitForTimeout(200); ok(await paused(page), 'pulled out in a race: paused'); ok(await page.evaluate(() => document.querySelector('.mw-hud').classList.contains('is-touch') || innerWidth > 999), 'and the pedals are back');
  await press(page, 'Drive on'); await page.waitForTimeout(300);
  // Turned over while driving: the picture fits at once, and isn't wiped before it's painted again.
  await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(400); ok(await page.evaluate(() => { const c = document.querySelector('.mw-canvas'); return Math.abs(c.width / c.height - innerWidth / innerHeight) < 0.02; }), 'turned over: the picture fits');
  ok(await page.evaluate(() => new Promise((done) => { const c = document.querySelector('.mw-canvas'), B = document.querySelector('.mw'), w = c.width; let wiped = false; B.style.width = '70%'; const look = new ResizeObserver(() => { look.disconnect(); setTimeout(() => { wiped = c.width !== w && __w.drawn === at; B.style.width = ''; done(!wiped); }); }); const at = (requestAnimationFrame(() => {}), __w.drawn); look.observe(B); })), 'never an empty picture while it changes size');
  await page.waitForTimeout(300);
  // Back, by accident and on purpose.
  await page.goBack().catch(() => {}); await page.waitForTimeout(400); ok((await page.evaluate(() => !!document.querySelector('.mw'))) && (await paused(page)), 'the back button in a race: paused, not thrown away');
  await page.goBack().catch(() => {}); ok(await gone(page, '.mw', 3000), 'and again: the library');
});

await part('save', { viewport: { width: 1000, height: 600 } }, async (page) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.goto(URL_BASE + GAME); await title(page);
  // Another tab of it wins a car while this one's open.
  const two = await page.context().newPage(); await two.goto(`${URL_BASE}src/types.ts`); await two.evaluate(() => { const s = JSON.parse(localStorage.getItem('midnight-wash') ?? '{}'); localStorage.setItem('midnight-wash', JSON.stringify({ ...s, v: 1, nights: 3, cars: ['hachi', 'hako'], delivered: 4 })); }); await two.close(); await page.waitForTimeout(300);
  await press(page, 'Settings'); await there(page, '.mw-settings'); const name = await page.evaluate(() => document.activeElement.closest('.mw-page')?.ariaLabel); ok(name === 'Settings', 'a page says its name to anyone who can’t see it', name); const keys = await page.evaluate(() => [...document.querySelectorAll('.mw-settings kbd')].map((k) => k.textContent)); ok(keys.includes('Z') && keys.includes('Q D'), 'keys are called what’s printed on them', keys); await press(page, 'Camera shake'); const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('midnight-wash'))); ok(kept.nights === 3 && kept.cars.includes('hako') && kept.set.shake === false, 'two tabs: neither throws away what the other won', kept);
  // Nonsense, half a save, and one from a game that doesn't exist yet.
  const odd = ['', '{', 'null', '7', '[]', '"x"', '{"cars":5,"met":[1],"best":[null,{"km":"x"},{"km":3,"how":"boss","by":"nobody"}]}', '{"nights":-4,"km":1e999,"car":"tank","glove":"nothing","found":["nothing"],"taught":{"a":1},"met":{"nobody":{"met":3,"beaten":2},"rin":null},"paint":{"hachi":99},"best":[{"km":1,"how":"boss"},{"km":2,"car":"tank","beaten":["nobody"],"minutes":-5}],"set":{"music":"loud","steer":99,"units":"furlongs"}}', JSON.stringify({ v: 99, nights: 2, cars: ['hachi', 'hovercraft'], set: null, best: [{ km: 4, how: 'sunk', by: 'kuroda' }] })];
  const nights = ['{', '5', '{"leg":"1"}', '{"v":1,"leg":"9.9.9","seed":"x","parts":["nothing"],"trail":[{}]}'];
  await page.goto(`${URL_BASE}${GAME}?qa`); await page.reload(); await page.waitForFunction(() => window.__mw?.ready);
  const fell = await page.evaluate(async ([odd, nights]) => {
    const m = __mw, G = m.game.constructor, out = [], good = JSON.stringify(m.game.run.pack(m.game.sim)); const bent = [...nights, ...Object.keys(JSON.parse(good)).flatMap((k) => [null, -1, 'x', [], {}, [null]].map((v) => JSON.stringify({ ...JSON.parse(good), [k]: v })))];
    const one = (a, b, w, what) => { localStorage.setItem('midnight-wash', a); if (b) localStorage.setItem('midnight-wash-tonight', b); else localStorage.removeItem('midnight-wash-tonight'); localStorage.setItem('midnight-wash-worn', w);
      try { const g = new G(); Object.assign(m.game.save, g.save); m.game.kept = g.kept; m.ui.still = true; m.game.go('title'); if (what === 'save') { m.game.go('garage'); for (const t of ['people', 'nights', 'car']) { document.getElementById(`mw-tab-${t}`).click(); } document.querySelectorAll('.mw-face:not(:disabled)').forEach((e) => e.click()); g.begin(3); } else if (g.kept) { g.carryOn(); } for (let i = 0; i < 90; i++) g.step(1 / 60, { steer: 0, throttle: 1, brake: 0, slide: false, boost: false, flash: false, lookBack: false }); if (![g.sim.car.s, g.sim.car.d, g.sim.car.body, g.run.cash].every(Number.isFinite)) throw new Error(`not a number: ${g.run.cash} ${g.sim.car.body}`); } catch (e) { out.push(`${what} ${(what === 'save' ? a : b + w).slice(0, 160)}: ${e.message}`); } };
    for (const a of odd) one(a, '', 'null', 'save'); for (const b of bent) one('null', b, '{"leg":"x","body":"y"}', 'night'); localStorage.clear(); return { out, tried: odd.length + bent.length };
  }, [odd, nights]); ok(!fell.out.length, `${fell.tried} broken saves open, and drive`, fell.out.slice(0, 12)); ok(!errors.length, 'no errors', errors);
  // Nowhere to write: blocked, or full.
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; const g = new __mw.game.constructor(); g.begin(2); g.keep(); }); ok(true, 'a full disk doesn’t stop the night');
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } })); await page.goto('about:blank'); await page.goto(URL_BASE + GAME); ok((await title(page)) && (await drive(page)), 'nor does a browser that keeps nothing');
});

await part('visits', { viewport: { width: 200, height: 120 } }, async (page) => {
  const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable'); await page.goto(URL_BASE); const rows = [];
  for (let i = 0; i < 10; i++) {
    // Twice, gone again before it's finished loading.
    await page.evaluate((g) => { location.hash = g; }, GAME); if (i % 4 === 1) await page.waitForTimeout(200 * i); else { await title(page); await page.mouse.click(5, 60); await drive(page); await page.waitForTimeout(300); }
    await page.evaluate(() => { location.hash = '#/'; }); await gone(page, '.mw'); await page.waitForTimeout(500); await page.evaluate(() => { __w.ended = __w.gl.every((g) => g.isContextLost()) && __w.sound.every((c) => c.state === 'closed'); __w.gl.length = __w.sound.length = 0; }); for (let k = 0; k < 2; k++) await cdp.send('HeapProfiler.collectGarbage');
    const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value])); rows.push({ nodes: m.Nodes, listeners: m.JSEventListeners, MB: +(m.JSHeapUsedSize / 1e6).toFixed(1), ...(await page.evaluate(() => ({ ended: __w.ended, urls: __w.urls.size, workers: __w.workers, timers: __w.timers.size, fonts: document.fonts.size }))) });
  }
  const a = rows[2], z = rows.at(-1); ok(rows.every((r) => r.ended), 'ten visits: every picture and every sound put away'); ok(z.nodes <= a.nodes + 20 && z.listeners <= a.listeners + 5 && z.MB < a.MB + 6, 'nothing piles up', [a, z]); ok(z.urls === 0 && z.workers === 0 && z.timers <= rows[0].timers && z.fonts === 0, 'no pictures, workers, timers or fonts left behind', z);
});
console.log(`\n${n - bad.length} of ${n} right`); process.exit(bad.length ? 1 : 0);
