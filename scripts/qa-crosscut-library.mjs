// Run against the production library, including its hash router and cleanup.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.BASE_URL || 'http://localhost:4173/';
const browser = await chromium.launch({ args: ['--mute-audio', '--enable-unsafe-swiftshader'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(15000);
  await page.goto(base);
  const card = page.locator('.card[href="#/crosscut"]');
  await page.getByRole('searchbox').fill('crosscut');
  await card.waitFor();
  assert.equal(await card.count(), 1);
  assert.equal(await card.locator('img').evaluate(async image => {
    await image.decode();
    return image.naturalWidth;
  }), 640);
  const ready = page.locator('.cc-field[data-phase=ready]');
  const pause = page.getByRole('button', { name: 'Pause', exact: true });
  const menu = page.getByRole('dialog');
  await card.click();
  await ready.waitFor();
  assert.equal(await page.locator('canvas.cc-backdrop').count(), 1);
  assert.equal(await page.evaluate(() => 'crosscut' in window || 'tuning' in window), false);
  await page.mouse.click(640, 170, { button: 'right' });
  await page.locator('.cc-field[data-phase=fight]').waitFor();
  await page.keyboard.press('Escape');
  await menu.getByRole('button', { name: 'Skip Track' }).click();
  await menu.getByText('Riptide').waitFor();
  await menu.getByRole('link', { name: 'New duel in pixel art' }).click();
  await page.locator('.cc-field[data-phase=ready] .cc-letters').first().waitFor();
  assert.equal(await page.locator('canvas.cc-backdrop').count(), 0);
  await page.keyboard.press('q');
  await page.locator('.cc-field[data-phase=fight]').waitFor();
  await pause.click();
  await menu.getByRole('link', { name: 'New duel in 3D' }).click();
  await page.locator('canvas.cc-backdrop').waitFor();
  await page.getByRole('link', { name: 'Back to library' }).click();
  await card.waitFor();
  assert.equal(await page.locator('.cc-stage, .cc-menu').count(), 0);
  assert.equal(await page.evaluate(() => [...document.head.querySelectorAll('style')]
    .some(node => node.textContent.includes('.cc-stage'))), false);

  // Disable WebGL 2 and confirm the same card still opens a playable game.
  await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : context.call(this, type, ...args);
    };
  });
  await page.goto(base + '?fallback#/crosscut');
  await page.locator('.cc-field[data-phase=ready] .cc-letters').first().waitFor();
  await page.keyboard.press('q');
  await page.locator('.cc-field[data-phase=fight]').waitFor();
  assert.deepEqual(errors, []);
  console.log('Crosscut library card, 3D and pixel duels, pause, cleanup and WebGL fallback passed.');
} finally {
  await browser.close();
}
