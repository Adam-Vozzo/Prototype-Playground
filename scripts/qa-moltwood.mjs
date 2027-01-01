// Run after scripts/build-moltwood.mjs. No server, Chrome profile or speaker output required.
import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';

const dir = 'moltwood.local/qa';
await mkdir(dir, { recursive: true });
const errors = [];
const external = [];
const browser = await chromium.launch({ args: ['--mute-audio'] });
const address = (studio = false) => pathToFileURL(resolve('moltwood.local', studio ? 'studio/index.html' : 'Moltwood.html')).href + '?seed=55';
async function start(studio, width, height, hasTouch = false) {
  const p = await browser.newPage({ viewport: { width, height }, hasTouch, isMobile: hasTouch });
  p.on('pageerror', e => errors.push(e.message));
  p.on('request', r => { if (/^https?:/.test(r.url())) external.push(r.url()); });
  await p.goto(address(studio));
  await p.waitForSelector('.mw-world', { timeout: 5000 });
  await p.evaluate(() => document.fonts.ready);
  assert.equal(await p.evaluate(() => 'moltwood' in window), studio);
  assert(await p.evaluate(() => document.fonts.check('24px MWJersey')));
  return p;
}
async function capture(p, name) {
  await p.waitForTimeout(265);
  await p.screenshot({ path: dir + '/' + name + '.png' });
}
async function audit(p) {
  await p.evaluate(async () => Promise.all(document.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))));
  const issues = await p.evaluate(() => {
    const boxes = Array.from(document.querySelectorAll('.mw button,.mw a,.mw input')).filter(e =>
      !e.closest('[inert]') && e.checkVisibility()).map(e => ({ label: e.textContent || e.getAttribute('aria-label'), rect: e.getBoundingClientRect() }));
    return boxes.filter(({rect:r})=> r.width < 40 || r.height < 40 || r.left < 0 || r.right > window.innerWidth + .5).map(b=>b.label);
  });
  assert.deepEqual(issues, []);
}
async function firstGrowth(p) {
  await p.keyboard.down('d');
  await p.waitForSelector('.mw-card', { timeout: 4200 });
  await p.keyboard.up('d');
}
async function desktop() {
  const p = await start(false, 1280, 720);
  await capture(p, 'arrival');
  await firstGrowth(p);
  await audit(p);
  await capture(p, 'choices');
  await p.keyboard.press('Space');
  assert(await p.locator('.mw-card').first().isVisible());
  await p.keyboard.press('1');
  await p.keyboard.down('d'); await p.waitForTimeout(570); await p.keyboard.press('Space');
  await p.waitForTimeout(130); await p.keyboard.up('d');
  await capture(p, 'undergrowth');
  await p.keyboard.press('m');
  await p.waitForSelector('.mw-map');
  await capture(p, 'map');
  await audit(p);
  await p.locator('.mw-site').nth(2).click();
  await p.waitForSelector('.mw-overlay', { state: 'hidden' });
  await p.getByRole('button', { name: 'Map' }).click();
  assert.equal(await p.locator('.mw-site').nth(2).getAttribute('aria-pressed'), 'true');
  await p.keyboard.press('m');
  await p.keyboard.press('Escape');
  await audit(p);
  await capture(p, 'pause');
  await p.getByRole('button', { name: 'Field notes' }).click();
  await capture(p, 'fieldbook');
  await p.locator('.mw-known').first().click();
  assert.equal(await p.locator('.mw-known').first().getAttribute('aria-pressed'), 'true');
  const pinned = await p.evaluate(() => JSON.parse(localStorage.getItem('moltwood:fieldbook:1')).pinned);
  assert(pinned);
  await p.getByRole('button', { name:'Wildlife', exact:true }).click();
  await capture(p, 'wildlife');
  await audit(p);
  assert(await p.locator('.mw-species:not([disabled])').count() >= 2);
  await p.keyboard.press('Escape');
  await p.keyboard.press('Escape');
  await p.getByRole('button', { name: 'Resume' }).click();
  await p.waitForSelector('.mw-overlay', { state: 'hidden' });
  await p.reload();
  await p.waitForSelector('.mw-world');
  await firstGrowth(p);
  const {traits} = await import('../src/prototypes/moltwood/traits.ts');
  assert.equal(await p.locator('.mw-description strong').first().textContent(), traits[pinned].name);
  await p.keyboard.press('1');
  await p.keyboard.press('Escape');
  const music = p.getByRole('slider', { name:'Music' });
  await music.focus();
  const key = 'moltwood:fieldbook:1';
  await p.evaluate(key => {
    // Preserve the old readable value, then simulate local-only quota exhaustion.
    const valid = sessionStorage.getItem(key);
    localStorage.setItem(key,valid);
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function(name, value) {
      if (this === localStorage) throw new DOMException('Full','QuotaExceededError');
      save.call(this,name,value);
    };
  }, key);
  await p.keyboard.press('Home');
  const copies = await p.evaluate(key => [localStorage,sessionStorage].map(s=>JSON.parse(s.getItem(key))),key);
  assert(copies[0].music > 0);
  assert.equal(copies[1].music,0);
  assert(copies[1].revision > copies[0].revision);
  await p.reload();
  await p.waitForSelector('.mw-world');
  await p.keyboard.press('Escape');
  assert.equal(await music.inputValue(),'0');
  console.log('Retained fresh tab preferences after local quota failure.');
  await p.close();
}
async function mobile(width, height) {
  const p = await start(false, width, height, true);
  await capture(p, 'touch-' + width);
  await audit(p);
  const input = await p.context().newCDPSession(p);
  const press = (type, touchPoints) => input.send('Input.dispatchTouchEvent', {type, touchPoints});
  const y = Math.round(height * .67);
  await press('touchStart', [{ x: 55, y, id: 1 }]);
  await press('touchMove', [{ x: 98, y: y - 7, id: 1 }]);
  await p.waitForSelector('.mw-card', { timeout: 4200 });
  await press('touchEnd', []);
  await capture(p, 'touch-molt-' + width);
  await audit(p);
  await p.locator('.mw-card').nth(0).tap();
  const box = await p.locator('.mw-pounce').boundingBox();
  const left = { x: 50, y, id: 1 };
  const right = { x: Math.round(box.x + 30), y: Math.round(box.y + 30), id: 2 };
  await press('touchStart', [left]);
  left.x = 90;
  await press('touchMove', [left]);
  await press('touchStart', [left, right]);
  await p.waitForTimeout(90);
  await p.screenshot({ path: dir + '/touch-drive-' + width + '.png' });
  await press('touchEnd', []);
  await p.getByRole('button', { name: 'Pause' }).tap();
  await capture(p, 'touch-pause-' + width);
  await audit(p);
  await p.getByRole('button', { name: 'Map' }).tap();
  await capture(p, 'touch-map-' + width);
  await audit(p);
  await p.locator('.mw-site').first().tap();
  await p.waitForSelector('.mw-overlay', { state: 'hidden' });
  await p.getByRole('button', { name: 'Pause' }).tap();
  await p.getByRole('button', { name: 'Field notes' }).tap();
  await audit(p);
  await p.getByRole('button', { name: 'Wildlife', exact:true }).tap();
  await capture(p, 'touch-gallery-' + width);
  await audit(p);
  await p.close();
}
async function testBuild() {
  const p = await start(true, 1280, 720);
  await p.waitForSelector('.mw-stamp');
  await p.keyboard.press('Backquote');
  await p.getByRole('searchbox').or(p.getByPlaceholder('Search')).first().waitFor({ timeout: 2200 }).catch(() => {});
  await capture(p, 'tuning');
  await p.keyboard.press('Backquote');
  await firstGrowth(p);
  await p.keyboard.press('2');
  await p.waitForFunction(() => window.moltwood.sound.graph?.song.currentTime > .06);
  const level = await p.evaluate(async () => {
    const { ctx, music, song } = window.moltwood.sound.graph;
    const meter = ctx.createAnalyser();
    music.connect(meter);
    await new Promise(r => setTimeout(r, 140));
    const values = new Float32Array(meter.fftSize);
    meter.getFloatTimeDomainData(values);
    music.disconnect(meter);
    return { peak: values.reduce((n,v)=>Math.max(n, Math.abs(v)),0), duration: song.duration };
  });
  console.log('Embedded soundtrack', level);
  assert(level.peak > .0001 && level.duration > 5);
  // Force a night before the help prompt's normal timeout. Both compete for the same space.
  await p.evaluate(() => { window.moltwood.game.timer = .001; });
  await p.waitForSelector('.mw-boss', { timeout: 2500 });
  await p.evaluate(() => { window.moltwood.game.bannerTime = 0; });
  await p.waitForSelector('.mw-banner', { state: 'hidden' });
  assert.equal(await p.locator('.mw-tip').isVisible(), false);
  assert.equal(await p.locator('.mw-map-button').isVisible(), false);
  await capture(p, 'early-night');
  for (let day = 1; day < 3; day++) {
    await p.evaluate(() => { window.moltwood.game.timer = .001; });
    await p.waitForFunction(() => !!window.moltwood.game.flight);
    await p.evaluate(() => {
      const {game,view} = window.moltwood;
      game.timer = 41; game.bannerTime = 0;
      for (let i=0;i<88;i++) view.advance(.045);
    });
    await capture(p, 'migration-' + day);
    await p.keyboard.press('m');
    await p.waitForSelector('.mw-escort');
    await audit(p);
    await p.keyboard.press('m');
    if (day === 1) {
      await p.evaluate(() => { window.moltwood.game.timer=.001; });
      await p.waitForFunction(() => !!window.moltwood.game.boss);
    }
  }
  await p.close();
}
try {
  const quick = process.argv.includes('--quick');
  if (!quick) await desktop();
  await testBuild();
  if (!quick) for (const [w,h] of [[390,844], [320,568], [430,932], [844,390]]) await mobile(w,h);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  await writeFile(dir + '/report.json', JSON.stringify({ offline: true, errors, external }));
  console.log(quick ? 'Moltwood • tuning, score, early night, migration.' :
    'Moltwood • keyboard, touch, menus, score, tuning, migration, no external requests.');
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}
