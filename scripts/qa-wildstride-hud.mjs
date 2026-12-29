// Run after scripts/build-wildstride.mjs. Optionally pass another portable HTML path.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { firstJourney } from '../src/prototypes/wildstride/roam.ts';
import { convoySeconds } from '../src/prototypes/wildstride/roads.ts';

const { chromium } = createRequire(import.meta.url)(process.env.WILDSTRIDE_PLAYWRIGHT || 'playwright');
const browser = await chromium.launch({
  args: ['--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({
  viewport: { width: 320, height: 568 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
});
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.addInitScript(() => {
  localStorage.setItem('wildstride/stead-v1', decodeURIComponent(location.hash.slice(1)));
  let time = 0,
    frames = [];
  window.requestAnimationFrame = (fn) => frames.push(fn);
  performance.now = () => time;
  window.advance = () => {
    time += 100;
    frames.splice(0).forEach((fn) => fn(time));
  };
});
const url = pathToFileURL(process.argv[2] || 'wildstride.local/Wildstride.html');
let visit = 0;
async function start(s) {
  await page.goto(url.href + '?run=' + ++visit + '#' + encodeURIComponent(JSON.stringify(s)));
  await page.evaluate(() => document.fonts.ready);
}
const step = () => page.evaluate(() => window.advance());
const tap = async (name) => {
  const button = page.getByRole('button', { name, exact: typeof name === 'string' }).first();
  // Use hit-tested taps while the renderer's animation clock is manual.
  await button.evaluate((b) => b.scrollIntoView({ block: 'center' }));
  const r = await button.boundingBox();
  assert.ok(r, String(name));
  await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
};
async function checkLayout(width, height) {
  await page.setViewportSize({ width, height });
  await step();
  const conflicts = await page.evaluate(() => {
    const elements = Array.from(
      document.querySelectorAll('.field button, .field .message, .field .job, .field .place'),
    );
    const collisions = [];
    const title = (e) => e.title || e.innerText;
    for (const [i, element] of elements.entries()) {
      const b = element.getBoundingClientRect();
      if (!b.width) continue;
      if (b.top < 0 || b.left < 0 || b.bottom > innerHeight || b.right > innerWidth)
        collisions.push('Outside viewport ' + title(element));
      for (const other of elements.slice(0, i)) {
        const c = other.getBoundingClientRect();
        if (c.width && b.top < c.bottom && c.top < b.bottom && b.left < c.right && c.left < b.right)
          collisions.push([title(element), title(other)]);
      }
    }
    return collisions;
  });
  assert.deepEqual(conflicts, [], width + ' × ' + height);
}
try {
  const winter = firstJourney(21);
  winter.time = 1180;
  await start(winter);
  await checkLayout(320, 568);
  await tap(/^Build/);
  await tap('Kitchen garden');
  for (const [w, h] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [576, 320],
    [812, 375],
    [1280, 768],
  ]) {
    await checkLayout(w, h);
    assert.match(await page.locator('.message:visible').innerText(), /Kitchen garden/);
  }
  // The player may still be reading or looking at the map as the procession arrives.
  const crossing = firstJourney(47);
  crossing.time = 3200;
  Object.assign(crossing.opening, {
    tasks: ['rescue', 'braid', 'post', 'cradle', 'herd', 'overlook', 'guide-lift'],
    choice: 'lift',
    convoy: 1,
  });
  Object.assign(crossing.roads, {
    route: 'lift',
    start: crossing.time - convoySeconds + 0.15,
  });
  const title = () => page.locator('dialog[open] h2').innerText();
  for (const menu of ['Map', 'Pack']) {
    await start(crossing);
    await tap(menu);
    await step();
    await step();
    assert.equal(await title(), menu === 'Map' ? 'Valley map' : 'Pack');
    await tap('Close');
    assert.equal(await title(), 'Home at last');
    await tap('Keep exploring');
    await step();
    assert.equal(await page.locator('dialog[open]').count(), 0);
  }
  assert.deepEqual(errors, []);
  console.log('HUD tap targets, winter notifications and deferred homecoming passed.');
} finally {
  await browser.close();
}
