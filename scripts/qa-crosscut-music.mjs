// Run after building the regular game and both looks. Use --candidate before publishing.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const folder = process.argv.includes('--candidate') ? 'crosscut.local/candidate' : 'crosscut.local';
const results = folder + '/qa-music';
await mkdir(results, { recursive: true });
const game = variant => pathToFileURL(folder + '/test/' + variant + 'index.html').href + '?seed=7';
const browser = await chromium.launch({ args: ['--mute-audio'] });
const errors = [];
const names = ['Duel Theme', 'Riptide', 'Brass Knuckles', 'Night Circuit', 'Foxfire', 'Iron Rain', 'Skyward'];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, offline: true });
  page.setDefaultTimeout(12500);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', e => { if (e.type() === 'error') errors.push(e.text().slice(0,250)); });
  await page.addInitScript(() => {
    window.songs = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.duration > 30) {
        window.songs.push(this.buffer.duration);
        // Exercise real ended events without waiting eight minutes on every test run.
        if (location.hash === '#endings' && window.songs.length <= 7) args[1] = this.buffer.duration - 0.21;
      }
      return start.apply(this, args);
    };
  });
  const state = () => page.evaluate(() => window.crosscut.snapshot());
  const title = page.locator('.cc-song strong');
  const skip = page.getByRole('button', { name: 'Skip Track' });
  const escape = () => page.keyboard.press('Escape');
  for (const variant of ['', 'pixel/', 'three/']) {
    await page.goto(game(variant));
    await page.waitForFunction(() => window.crosscut);
    await page.keyboard.press('q');
    await page.waitForFunction(() => window.songs.length === 1);
    await escape();
    await skip.waitFor();
    const paused = await state();
    assert.ok(paused.paused);
    assert.equal(await title.textContent(), names[0]);
    await page.keyboard.press('w');
    await page.keyboard.press('e');
    await page.mouse.click(100, 80, {button:'right'});
    await page.screenshot({ path: results + '/' + (variant.slice(0,-1) || 'main') + '.png' });
    const turns = variant ? 1 : 7;
    for (let i = 1; i <= turns; i++) {
      await skip.click();
      assert.equal(await title.textContent(), names[i % 7]);
      await page.waitForFunction(n => window.songs.length === n + 1, i);
    }
    assert.deepEqual(await state(), paused);
    if (!variant) {
      await skip.click({ clickCount: 3 });
      await page.waitForFunction(() => document.querySelector('.cc-timeline span:last-child').textContent.startsWith('1:'));
      assert.equal(await title.textContent(), names[3]);
    }
    if (variant === 'pixel/') await page.getByRole('button',{name:/Resume/}).click();
    else await escape();
    await page.waitForFunction(t => !crosscut.snapshot().paused && crosscut.snapshot().time > t, paused.time);
    console.log(variant || 'main', 'pause, skip, input lock and resume passed');
  }
  await page.goto(game('') + '#endings');
  await page.getByRole('button', {name:'Pause',exact:true}).click();
  await page.waitForFunction(() => window.songs.length === 8);
  const played = await page.evaluate(() => window.songs);
  assert.equal(new Set(played).size, 7);
  assert.equal(played[0], played[7]);
  assert.equal(await title.textContent(), names[0]);
  assert.equal((await state()).time, 0);
  console.log('Auto advance and wrap', played.map(n=>n.toFixed(2)));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
