// Visual regression capture. Run after building the portable game.
// --frames saves the whole 24 fps clip. --profile orbits the camera.
// --phone uses a narrow viewport. All modes run the same opening at 1x.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { firstJourney } from '../src/prototypes/wildstride/roam.ts';

const { chromium } = createRequire(import.meta.url)(process.env.WILDSTRIDE_PLAYWRIGHT || 'playwright');
const frames = process.argv.includes('--frames');
const profile = process.argv.includes('--profile');
const phone = process.argv.includes('--phone');
const out = 'wildstride.local/motion-' + (phone ? 'phone' : 'desktop') + (profile ? '-profile' : '');
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 828, height: 780 },
    hasTouch: phone,
    isMobile: phone,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  // Advance both simulation and display. Skipping simulation time alone
  // leaves the follower and the camera several metres behind the ranger.
  await page.addInitScript((seed) => {
    localStorage.setItem('wildstride/stead-v1', JSON.stringify(seed));
    let now = 0;
    const jobs = [];
    window.requestAnimationFrame = (fn) => jobs.push(fn);
    performance.now = () => now;
    window.advance = () => {
      now += 1000 / 24;
      jobs.splice(0).forEach((fn) => fn(now));
    };
  }, firstJourney(2102985368));
  await page.goto(pathToFileURL('wildstride.local/Wildstride.html').href);
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator('.orders button').count(), 4);
  const samples = new Set([
    0, 12, 25, 29, 32, 35, 38, 47, 64, 81, 98, 120, 142, 155, 171, 183, 191, 202, 219, 224,
  ]);
  for (let i = 0; i < 225; i++) {
    if (i === 25 && profile) {
      const { width, height } = page.viewportSize();
      await page.mouse.move(width * 0.71, height * 0.46);
      await page.mouse.down();
      await page.mouse.move(width * 0.19, height * 0.44, { steps: 8 });
      await page.mouse.up();
      await page.getByRole('button', { name: 'Zoom in', exact: true }).evaluate((b) => b.click());
    }
    await page.evaluate(() => window.advance());
    if (frames || samples.has(i)) {
      await page.screenshot({ path: out + '/' + String(i).padStart(3, '0') + '.png' });
    }
  }
  assert.deepEqual(errors, []);
  console.log('Review the first stride, turn, tree, rest and restart in ' + out);
} finally {
  await browser.close();
}
