// Run after node scripts/build-slingkin.mjs with Playwright Chromium installed.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { campaign, journey } from '../src/prototypes/slingkin/course.ts';
import { routes, saveKey } from '../src/prototypes/slingkin/progress.ts';
import { completionModelStart, models, zoneModelStart } from '../src/prototypes/slingkin/wardrobe.ts';

const { chromium } = createRequire(import.meta.url)(process.env.SLINGKIN_PLAYWRIGHT || 'playwright');
const file = pathToFileURL(process.argv[2] ?? 'slingkin.local/Slingkin.html').href;
const { chapter } = routes(campaign, journey.length);
const story = chapter(0);
const browser = await chromium.launch();

function previousSave(friends, chest = false) {
  const book = Array(journey.length).fill(null);
  for (const id of friends) book[id] = { shots: 8, gems: 0, rescued: true };
  if (chest) book[story[0]].gems = 3;
  return { book, leaf: 0, model: 0, unlocked: chest ? [0, 1] : [0], gift: chest ? 1 : undefined };
}

async function check(seed, run, reducedMotion = 'reduce') {
  const page = await browser.newPage({ viewport: { width: 728, height: 538 }, reducedMotion });
  page.setDefaultTimeout(4500);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const panel = name => page.locator(`dialog[open][data-panel="${name}"]`);
  const press = (where, name) => panel(where).getByRole('button', { name, exact: true }).click();
  const saved = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), saveKey);
  try {
    // Seed only the first visit. Reload must use the game's real save.
    await page.addInitScript(([key, data]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, data);
    }, [saveKey, JSON.stringify(seed)]);
    await page.goto(file);
    await run({ page, panel, press, saved });
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}

try {
  await check(previousSave(campaign), async ({ page, panel, press, saved }) => {
    await press('reunion', 'Meet your model');
    await panel('reunion').locator('[data-revealed]').waitFor();
    await press('reunion', 'Keep all 12 models');
    await panel('completion').waitFor();
    const pending = await saved();
    assert.deepEqual(pending.reunions, []);
    assert.deepEqual(pending.completions, [completionModelStart], 'Keeping all reunion models must not skip Story completion');
    await press('completion', 'Continue');
    await panel('intro').waitFor();
    assert.equal((await saved()).unlocked.length, 14);
    await page.reload();
    await panel('intro').waitFor();
    assert.equal((await saved()).reunions.length, 0);
    assert.equal((await saved()).completions.length, 0);
    console.log('Passed the complete returning-player collection with sound enabled');
  }, 'no-preference');

  await check(previousSave(story), async ({ page, panel, press, saved }) => {
    await panel('reunion').getByRole('button', { name: 'Equip now', exact: true }).waitFor();
    assert.ok((await panel('reunion').textContent()).includes(models[zoneModelStart].name));
    await press('reunion', 'Equip now');
    await panel('intro').waitFor();
    await page.reload();
    await panel('intro').waitFor();
    const save = await saved();
    assert.equal(save.model, zoneModelStart);
    assert.deepEqual(save.reunions, []);
    assert.deepEqual(save.unlocked, [0, zoneModelStart]);
    await press('intro', 'Play');
    for (const id of [0, zoneModelStart]) {
      await page.getByRole('button', { name: 'Models', exact: true }).click();
      const choice = model => panel('models').locator(`[data-model="${model}"]`);
      assert.ok(await choice(zoneModelStart).isEnabled());
      await choice(id).click();
      await press('models', 'Equip');
      await page.locator('.sk-hub').waitFor();
      assert.equal((await saved()).model, id);
    }
    console.log('Passed one-time Story reward, saved equipment and model switching');
  });

  await check(previousSave([...story.slice(0, 3), ...chapter(0, true)]), async ({ page, panel, press, saved }) => {
    await panel('intro').waitFor();
    assert.ok(!(await saved()).unlocked.includes(zoneModelStart));
    await press('intro', 'Play');
    assert.equal(await page.locator('.sk-hub-tally .sk-pink').innerText(), '3/4');
    console.log('Passed three Story friends and all bonus friends without a reunion');
  });

  await check(previousSave(story, true), async ({ page, panel, press, saved }) => {
    await press('chest', 'Continue');
    await panel('reunion').waitFor();
    const between = await saved();
    assert.equal(between.gift, undefined);
    assert.deepEqual(between.reunions, [zoneModelStart]);
    await press('reunion', 'Continue');
    await panel('intro').waitFor();
    await page.reload();
    await panel('intro').waitFor();
    const save = await saved();
    assert.equal(save.model, 0);
    assert.deepEqual(save.unlocked, [0, 1, zoneModelStart]);
    assert.deepEqual(save.reunions, []);
    console.log('Passed simultaneous chest and Story reward, both kept without equipping');
  });
} finally { await browser.close(); }
