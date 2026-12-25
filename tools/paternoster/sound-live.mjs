#!/usr/bin/env node
/** The sound in a real page: does it start on a tap, keep time on a busy machine, let go of its voices, sleep when hidden and close on leaving? */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.PN_URL ?? 'http://127.0.0.1:5199/';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 400, height: 260 } });
let bad = 0;
page.on('pageerror', (e) => (bad++, console.error('PAGE ERROR', e.message, (e.stack ?? '').split('\n').slice(1, 5).join('\n'))));
page.on('console', (m) => m.type() === 'error' && !/WebSocket|vite|404/.test(m.text()) && (bad++, console.error(m.text().slice(0, 500))));
await page.addInitScript(() => {
  window.WebSocket = class extends EventTarget { constructor() { super(); this.readyState = 0; } send() {} close() {} };
  const AC = window.AudioContext;
  window.ctxs = [];
  window.AudioContext = class extends AC { constructor(...a) { super(...a); window.ctxs.push(this); } };
});
const ok = (name, good, more = '') => { if (!good) bad++; console.log(`${good ? 'ok  ' : 'FAIL'} ${name} ${more}`); };
await page.goto(`${base}#/paternoster?debug=1&seed=5`);
await page.waitForFunction(() => window.__pn, null, { timeout: 90000 });
const t0 = Date.now();
ok('no audio before a tap', (await page.evaluate(() => ctxs.length)) === 0);
await page.evaluate(() => {
  const s = __pn.app.sound;
  window.stockLog = [];
  const add = s.stock.add.bind(s.stock), a = performance.now();
  s.stock.add = (p) => (stockLog.push([p.key, Math.round(performance.now() - a)]), add(p));
});
await page.waitForTimeout(1500);
await page.locator('button:visible').first().click();
await page.waitForFunction(() => ctxs[0]?.state === 'running', null, { timeout: 15000 }).catch(() => {});
ok('a click starts it', (await page.evaluate(() => ctxs[0]?.state)) === 'running', `after ${Date.now() - t0} ms, mode ${await page.evaluate(() => __pn.app.mode)}`);
await page.waitForFunction(() => __pn.app.sim.land.floor > 0, null, { timeout: 60000 }).catch(() => {});
await page.evaluate(() => {
  const { app, sim } = __pn, h = sim.hero, e = app.sound.engine;
  window.late = []; window.lives = []; window.frames = []; window.heard = {};
  e.music.onBar = (b, f, pos, at) => late.push([f, +(at - e.desk.ctx.currentTime).toFixed(3), b.drums.length]);
  e.fx.onPlay = (n) => (heard[n] = (heard[n] ?? 0) + 1);
  let n = 0, last = performance.now();
  app.pilot = () => {
    const now = performance.now(); frames.push(now - last); last = now; lives.push(e.desk.live);
    const i = { mx: 0, mz: -1, aim: null, tool: false, gun: false, dodge: false, soup: h.hp < 50, use: false, device: [false, false, false], wave: false, bag: false, map: false, pause: false };
    const r = sim.nearest(h.x, h.z, 9); n++;
    if (r) { const d = Math.hypot(r.x - h.x, r.z - h.z); if (d > 1.9) (i.mx = (r.x - h.x) / d), (i.mz = (r.z - h.z) / d); else (i.mx = i.mz = 0), (i.tool = true); }
    return i;
  };
});
await page.waitForTimeout(30000);
const r = await page.evaluate(() => ({ late, frames, lives, heard, stock: stockLog.slice(-1)[0], count: stockLog.length, firsts: ['bell:81', 'sfx:swish:0', 'take:stair:0', 'lead', 'take:stair:2:f'].map((k) => [k, stockLog.find((s) => s[0] === k)?.[1]]), kb: Math.round([...(__pn.app.sound.stock.all ?? __pn.app.sound.stock.map ?? new Map()).values?.() ?? []].reduce((s, b) => s + ((b.length ?? b.buf?.length ?? 0) * (b.numberOfChannels ?? b.buf?.numberOfChannels ?? 1) * 4) / 1024, 0)), form: __pn.app.sound.engine.music.form }));
const f = r.frames.sort((a, b) => a - b);
console.log(`frames ${f.length}, median ${f[f.length >> 1].toFixed(0)} ms, worst ${f.at(-1).toFixed(0)} ms; recordings ${r.count} (${r.kb} kB), last at ${r.stock?.[1]} ms; ${r.firsts.map((x) => x.join(' ')).join(', ')}`);
const min = Math.min(...r.late.map((l) => l[1]));
ok('bars are booked ahead of time', min > 0, `least notice ${min}s over ${r.late.length} bars, forms ${[...new Set(r.late.map((l) => l[0]))]}`);
ok('voices stay bounded', Math.max(...r.lives) < 70, `most ${Math.max(...r.lives)}`);
console.log('heard', JSON.stringify(r.heard));
// a long stall, as when a floor is built
await page.evaluate(() => { late.length = 0; const t = performance.now(); while (performance.now() - t < 900); });
await page.waitForTimeout(4000);
console.log('after a 900 ms stall, notice per bar:', JSON.stringify((await page.evaluate(() => late)).map((l) => l[1])));
await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
await page.waitForTimeout(700);
ok('sleeps when hidden', (await page.evaluate(() => ctxs[0].state)) === 'suspended');
await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
await page.waitForTimeout(700);
ok('wakes when shown', (await page.evaluate(() => ctxs[0].state)) === 'running');
await page.evaluate(() => { __pn.app.pilot = null; window.kept = __pn.app.sound; const s = kept.engine.desk; window.after = () => s.live; });
await page.evaluate(() => { location.hash = '#/'; });
await page.waitForTimeout(1500);
ok('closes on leaving', (await page.evaluate(() => ctxs[0].state)) === 'closed' && !(await page.evaluate(() => kept.engine || kept.worker)));
ok('one context only', (await page.evaluate(() => ctxs.length)) === 1);
await browser.close();
console.log(bad ? `${bad} problem(s)` : 'all fine');
process.exit(bad ? 1 : 0);
