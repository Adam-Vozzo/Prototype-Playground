#!/usr/bin/env node
/**
 * Look at Paternoster, or drive it, without a GPU. Needs `npm run dev` (or PN_URL) running.
 *
 *   node tools/paternoster/shot.mjs --out a.png --floor 1 --run "p.run(1)"
 *   node tools/paternoster/shot.mjs --out a.png --gallery head --yaw 0.5
 *   node tools/paternoster/shot.mjs --out sheet.png --gallery foes --yaws 0,1.57,3.14,4.71     (one image per angle, stacked)
 *   node tools/paternoster/shot.mjs --floor 2 --script check.js      (body of an async (p) => {...}; its return value is printed)
 *
 * p.app is the App, p.sim the simulation, p.run(seconds) simulates, p.app.pilot = (dt) => input takes the controls.
 * --size 960x540   --seed 5   --hud (real page screenshot with the interface)   --scale 2 (enlarge the pixels)
 * --profile '{"cleared":2}' starts from a saved profile   --touch emulates a phone   --q "walk=1&dist=4" extra gallery options
 * Time only moves when you call p.run(). At most four browsers run at once across everyone using this script.
 */
import { createRequire } from 'node:module';
import { closeSync, mkdirSync, openSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const k = process.argv[i].replace(/^--/, '');
  args[k] = process.argv[i + 1] === undefined || /^--[a-z]/.test(process.argv[i + 1]) ? true : process.argv[++i];
}
const base = args.base ?? process.env.PN_URL ?? 'http://127.0.0.1:5199/';
const [w, h] = (args.size ?? (args.gallery ? '1280x800' : '960x540')).split('x').map(Number);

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

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
let bad = 0;
try {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: !!args.touch, isMobile: !!args.touch, deviceScaleFactor: Number(args.dpr ?? 1), reducedMotion: args.calm ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  // other people are editing: no hot reload in the middle of a check
  await page.addInitScript(() => {
    const WS = window.WebSocket;
    window.WebSocket = class extends EventTarget { constructor() { super(); this.readyState = 0; } send() {} close() {} };
    void WS;
  });
  if (args.profile) await page.addInitScript((p) => localStorage.setItem('paternoster:v1', p), args.profile);
  page.on('pageerror', (e) => (bad++, console.error('PAGE ERROR', e.message, (e.stack ?? '').split('\n').slice(1, 5).join('\n'))));
  page.on('console', (m) => /error|warning/.test(m.type()) && !/GPU stall|GL Driver|WebSocket|vite/.test(m.text()) && console.error(m.type(), m.text().slice(0, 900)));
  const q = new URLSearchParams(args.q ?? '');
  q.set('debug', '1');
  q.set('halt', '1');
  q.set('seed', String(args.seed ?? 5));
  if (args.gallery) for (const k of ['gallery', 'page', 'per', 'yaw', 'pitch', 'dist', 'ids', 'walk', 'clay', 'gap', 'state', 'st', 'tell']) if (args[k] !== undefined) q.set(k, String(args[k]));
  await page.goto(`${base}#/paternoster?${q}`);
  await page.waitForFunction(() => window.__pn || document.querySelector('.host-status.is-error'), null, { timeout: 90000 });
  if (!(await page.evaluate(() => !!window.__pn))) throw new Error('failed to start: ' + (await page.textContent('.host-status')));
  if (args.floor !== undefined) await page.evaluate(async (f) => {
    const p = window.__pn;
    p.app.mode = f ? 'floor' : 'hub';
    const go = p.app.go(f);
    p.run(1);
    await Promise.resolve();
    p.run(1);
    await Promise.race([go, new Promise((r) => setTimeout(r, 500))]);
    p.run(0.6);
  }, Number(args.floor));
  if (args.run) await page.evaluate((s) => new Function('p', `return (async()=>{${s}})()`)(window.__pn), args.run);
  if (args.script) {
    const out = await page.evaluate((s) => new Function('p', `return (async()=>{${s}})()`)(window.__pn), readFileSync(args.script, 'utf8'));
    if (out !== undefined) console.log(typeof out === 'string' ? out : JSON.stringify(out, null, 1));
  }
  if (args.names) console.log((await page.evaluate(() => window.__pn.names)).join(' '));
  if (args.out) {
    const yaws = args.yaws ? String(args.yaws).split(',').map(Number) : [null];
    const urls = [];
    for (const y of yaws) urls.push(await page.evaluate((yy) => {
      const p = window.__pn;
      if (yy !== null) p.set(yy);
      if (p.names) p.run(0.2);
      return p.png();
    }, y));
    if (args.hud) {
      // the drawing buffer is gone after its own task, so put a copy under the interface
      await page.evaluate((u) => {
        const im = new Image();
        im.src = u;
        im.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated';
        document.querySelector('.pn-view').after(im);
        return im.decode();
      }, urls[0]);
      await page.waitForTimeout(400);
      await page.screenshot({ path: args.out });
    } else {
      const url = await page.evaluate(async ([list, scale]) => {
        const ims = await Promise.all(list.map((u) => new Promise((r) => { const im = new Image(); im.onload = () => r(im); im.src = u; })));
        const c = document.createElement('canvas');
        c.width = ims[0].width * scale;
        c.height = ims.reduce((n, i) => n + i.height, 0) * scale;
        const x = c.getContext('2d');
        x.imageSmoothingEnabled = false;
        let y = 0;
        for (const im of ims) { x.drawImage(im, 0, y, im.width * scale, im.height * scale); y += im.height * scale; }
        return c.toDataURL('image/png');
      }, [urls, Number(args.scale ?? 2)]);
      writeFileSync(args.out, Buffer.from(url.split(',')[1], 'base64'));
    }
  }
} catch (e) {
  bad++;
  console.error(String(e).slice(0, 1500));
} finally {
  await browser.close();
}
process.exit(bad ? 1 : 0);
