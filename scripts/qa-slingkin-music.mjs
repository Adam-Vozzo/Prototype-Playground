// Inspect real Web Audio voices in the offline build, without mocking decode or playback.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { saveKey } from '../src/prototypes/slingkin/progress.ts';
import { zones } from '../src/prototypes/slingkin/zones.ts';

const { chromium } = createRequire(import.meta.url)(process.env.SLINGKIN_PLAYWRIGHT || 'playwright');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 640 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(8000);
  await page.addInitScript(() => {
    window.music = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop && this.buffer.duration > 10) {
        // Two tracks are both 48 seconds. Compare actual decoded samples.
        const data = this.buffer.getChannelData(0);
        const shape = Array.from({ length: 64 }, (_, i) => Math.round(1e4 * data[(i + 1) * 1024]));
        const entry = { duration: this.buffer.duration, signature: shape.join(','), ended: false };
        window.music.push(entry);
        this.addEventListener('ended', () => { entry.ended = true; });
      }
      return start.apply(this, args);
    };
  });
  const click = name => page.getByRole('button', { name, exact: true }).click();
  const playing = count => page.waitForFunction(n => window.music.length === n, count);
  await page.goto(pathToFileURL('slingkin.local/Slingkin.html').href);
  await page.evaluate(() => document.fonts.ready);
  await playing(0);
  await click('Play');
  await playing(1);
  await click('Bonus portal');
  await page.locator('.sk-hub[data-island=true]').waitFor();
  await page.keyboard.press('1');
  await page.locator('.sk-top:visible').waitFor();
  await click('Bonus island');
  await click('Return to Orchard');
  await click('Pause');
  await playing(1);
  await click('Music on');
  await page.waitForFunction(() => window.music.every(track => track.ended));
  await page.getByRole('button', { name: 'Sound on', exact: true }).waitFor();
  assert.equal(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).music, saveKey), false);
  await page.reload();
  await click('Play');
  await click('Pause');
  await playing(0);
  await click('Music off');
  await playing(1);
  await click('Resume');
  for (let i = 1; i < zones.length; i++) {
    await page.keyboard.press('PageDown');
    await playing(i + 1);
  }
  await page.waitForFunction(() => window.music.filter(track => !track.ended).length === 1);
  const tracks = await page.evaluate(() => window.music);
  assert.equal(new Set(tracks.map(t => t.signature)).size, zones.length);
  assert.ok(tracks.every(t => t.duration >= 30 && t.duration < 60));
  await click('Pause');
  await click('Sound on');
  await page.waitForFunction(() => window.music.every(t => t.ended));
  await click('Sound off');
  await playing(13);
  assert.deepEqual(errors, []);
  console.log('All twelve themes decode, loop, crossfade and respect saved music and master controls.');
} finally {
  await browser.close();
}
