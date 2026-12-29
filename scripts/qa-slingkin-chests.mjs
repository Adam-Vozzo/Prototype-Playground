// Run against the offline build with Playwright Chromium. Compare actual
// rendered pixels, including the starfield, right up to the reveal.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { saveKey } from '../src/prototypes/slingkin/progress.ts';
import { models, tiers, zoneModelStart } from '../src/prototypes/slingkin/wardrobe.ts';

const { chromium } = createRequire(import.meta.url)(process.env.SLINGKIN_PLAYWRIGHT || 'playwright');
const file = pathToFileURL(process.argv[2] ?? 'slingkin.local/Slingkin.html').href;
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
  await page.addInitScript(key => {
    const id = Number(new URL(location.href).searchParams.get('prize'));
    localStorage.setItem(key, JSON.stringify({
      book: [{ shots: 5, gems: 3, fruit: true, rescued: true }], unlocked: [0, id], gift: id,
    }));
    const queue = new Map();
    let next = 0;
    window.requestAnimationFrame = cb => { queue.set(++next, cb); return next; };
    window.cancelAnimationFrame = id => queue.delete(id);
    window.step = ms => {
      const frames = [...queue.values()];
      queue.clear();
      for (const draw of frames) draw(10000 + ms);
    };
  }, saveKey);
  const rings = new Map(), awards = new Set();
  // On the first chest these models cross the centre of the reel, including
  // Beacon in the last slot before the mystery token. Sample the models
  // themselves so the chest's gold trim and flying coins can't pass the test.
  const reelAccents = Object.fromEntries([[1846, 'Morel'], [2739, 'Saucer'], [3269, 'Beacon']]
    .map(([ms, name]) => [ms, models.find(m => m.name === name).accent]));
  let reference;
  for (let id = 1; id < zoneModelStart; id++) {
    await page.goto(file + '?prize=' + id);
    const { name, tier } = models[id];
    const result = await page.locator('.sk-gift').evaluate((panel, accents) => {
      const main = panel.querySelector(':scope > canvas'), stars = panel.querySelector('.sk-stardust canvas');
      const frames = [], label = panel.querySelector('.sk-world'), title = panel.querySelector('h2');
      let ring;
      for (const ms of [0, 325, 850, 1089, 1300, 1846, 1980, 2580, 2739, 3220, 3269, 3570, 3620, 3870, 3909]) {
        window.step(ms);
        if (panel.dataset.revealed || title.textContent !== 'Gem chest' ||
            panel.style.getPropertyValue('--tier') || panel.style.getPropertyValue('--prize')) {
          throw new Error('Early reveal at ' + ms);
        }
        if (ms in accents) {
          const pixels = main.getContext('2d').getImageData(main.width / 2 - 24, 42, 48, 48).data;
          let matches = 0;
          for (let i = 0; i < pixels.length; i += 4) {
            if ((pixels[i] << 16 | pixels[i + 1] << 8 | pixels[i + 2]) === accents[ms]) matches++;
          }
          if (matches < 20) throw new Error('Missing wardrobe accent on reel at ' + ms + 'ms');
        }
        frames.push(stars.toDataURL(), label.textContent, getComputedStyle(label).color);
        if (ms === 325) ring = main.toDataURL();
        else frames.push(main.toDataURL());
      }
      window.step(3910);
      return { frames, ring, award: main.toDataURL(), name: title.textContent, label: label.textContent };
    }, reelAccents);
    assert.equal(result.name, name);
    assert.equal(result.label, tier + ' model');
    reference ??= result.frames;
    assert.ok(result.frames.every((frame, i) => frame === reference[i]), 'Early spoiler for ' + name);
    if (rings.has(tier)) assert.ok(rings.get(tier) === result.ring, 'Model-specific ring for ' + name);
    rings.set(tier, result.ring);
    awards.add(result.award);
  }
  assert.equal(new Set(rings.values()).size, Object.keys(tiers).length);
  assert.equal(awards.size, zoneModelStart - 1);
  console.log('Passed', awards.size, 'distinct rewards with a shared full-colour reel and', rings.size, 'ring hints');
} finally {
  await browser.close();
}
