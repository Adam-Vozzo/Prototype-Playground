// Run after node scripts/build-slingkin.mjs with Playwright Chromium installed.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { campaign, journey } from '../src/prototypes/slingkin/course.ts';
import { playFanfare } from '../src/prototypes/slingkin/fanfare.ts';
import { routes, saveKey } from '../src/prototypes/slingkin/progress.ts';
import { completionModelStart, models, zoneModelStart } from '../src/prototypes/slingkin/wardrobe.ts';

const { chromium } = createRequire(import.meta.url)(process.env.SLINGKIN_PLAYWRIGHT || 'playwright');
const file = pathToFileURL(process.argv[2] ?? 'slingkin.local/Slingkin.html').href;
const { bonus, chapter } = routes(campaign, journey.length);
const [story, extras, all] = [0, 1, 2].map(i => completionModelStart + i);
const titles = new Map([[story, 'Story complete'], [extras, 'Bonus complete'], [all, 'All levels complete']]);
const browser = await chromium.launch();

async function check(seed, touch, run) {
  const page = await browser.newPage({
    viewport: touch ? { width: 320, height: 568 } : { width: 960, height: 600 },
    hasTouch: touch, isMobile: touch, reducedMotion: touch ? 'reduce' : 'no-preference',
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(7000);
  const panel = name => page.locator('dialog[open][data-panel="' + name + '"]');
  const button = (where, name) => where.getByRole('button', { name, exact: true });
  const press = locator => touch ? locator.tap() : locator.click();
  const choose = (where, name) => press(button(panel(where), name));
  const saved = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), saveKey);
  const award = panel('completion');
  async function reveal(id, skip = false) {
    await award.waitFor();
    assert.equal(await award.locator('h2').textContent(), titles.get(id));
    if (await button(award, 'Reveal model').count()) await choose('completion', 'Reveal model');
    if (skip) await choose('completion', 'Skip');
    await button(award, 'Equip now').waitFor();
    assert.ok((await award.textContent()).includes(models[id].name));
    const fits = await award.evaluate(dialog => {
      const within = element => {
        const r = element.getBoundingClientRect();
        return r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
      };
      return [...dialog.querySelectorAll('canvas, .sk-gift-choice button')].every(within);
    });
    assert.ok(fits, 'Model and choices must fit the viewport');
  }
  try {
    // Real storage, animation and audio. The saved run is seeded only once.
    await page.addInitScript(([key, data]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, data);
      const start = OscillatorNode.prototype.start, set = AudioParam.prototype.setValueAtTime;
      const pitches = new WeakMap();
      window.tones = [];
      AudioParam.prototype.setValueAtTime = function (value, when) {
        pitches.set(this, value);
        return set.call(this, value, when);
      };
      OscillatorNode.prototype.start = function (...args) {
        window.tones.push(Math.round(pitches.get(this.frequency) ?? this.frequency.value));
        return start.apply(this, args);
      };
    }, [saveKey, JSON.stringify(seed)]);
    await page.goto(file);
    await run({ page, panel, choose, press, saved, reveal });
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}

// Make the first gate of each route its last outstanding clear. The two
// checkpoints face the flag on the default keyboard aim after ArrowUp.
// This tests the normal last shot and result path with storage enabled.
async function finishBoth(bonusFirst) {
  const touch = bonusFirst, levels = [campaign[0], bonus[0]];
  const book = journey.map(({ par }, id) => levels.includes(id) ? null :
    { shots: par + 3, gems: id === campaign[1] ? 3 : 0, rescued: chapter(0).includes(id) });
  const runs = {};
  for (const level of levels) {
    const { stops, par } = journey[level], feet = stops.at(-2), flag = stops.at(-1);
    const direction = Math.atan2(Math.sin(-.5) / (touch ? .69 : .54), Math.cos(-.5));
    const angle = direction - Math.atan2(flag.z - feet.z, flag.x - feet.x);
    runs[level] = { shots: par - 1, angle, feet, gems: level === bonus[0] ? [0, 1, 2] : [0, 1], rescued: true };
  }
  // Three gems are already banked. The second clear must also award a
  // chest. The Story clear reunites the last friend's family.
  const seed = { book, runs, unlocked: [0, 1], audio: !touch, music: false };
  await check(seed, touch, async ({ page, panel, choose, press, saved, reveal }) => {
    const order = bonusFirst ? levels.reverse() : levels;
    for (const [i, level] of order.entries()) {
      const isBonus = level === bonus[0], reward = isBonus ? extras : story;
      await choose('intro', 'Play');
      if (!i) {
        await press(page.getByRole('button', { name: 'Models', exact: true }));
        const collection = panel('models');
        for (const [id, total, left] of [[story, 48, 1], [extras, 144, 1], [all, 192, 2]]) {
          await press(collection.locator('[data-model="' + id + '"][data-locked]'));
          assert.equal(await collection.locator('.sk-tier').textContent(), (total - left) + ' / ' + total + ' cleared');
          assert.equal(await collection.locator('.sk-specimen button').count(), 0);
        }
        await choose('models', 'Close');
      }
      if (isBonus) await press(page.getByRole('button', { name: 'Bonus portal', exact: true }));
      await press(page.locator('.sk-hub [data-course="' + level + '"]'));
      await page.keyboard.press('ArrowUp');
      await page.keyboard.press('Enter');
      if (i === 1) {
        if (!touch) await choose('chest', 'Skip');
        await choose('chest', 'Continue');
      }
      if (!isBonus) {
        if (!touch) await choose('reunion', 'Skip');
        await choose('reunion', 'Continue');
      }
      await reveal(reward, !touch);
      const pending = await saved();
      assert.deepEqual(pending.completions, i ? [reward, all] : [reward]);
      assert.equal(pending.book[level].shots, journey[level].par);
      assert.equal(pending.runs[level], undefined);
      await choose('completion', 'Equip now');
      if (i === 1) {
        await reveal(all);
        assert.deepEqual((await saved()).completions, [all]);
        await choose('completion', 'Continue');
      }
      await panel('result').waitFor();
      const state = await saved();
      assert.equal(state.model, reward);
      assert.deepEqual(state.completions, []);
      if (touch) assert.deepEqual(await page.evaluate(() => window.tones), [], 'Master mute must silence fanfares');
      await page.reload();
      await panel('intro').waitFor();
    }
    const state = await saved();
    assert.equal(state.unlocked.length, 7);
    for (const id of [zoneModelStart, story, extras, all]) assert.equal(state.unlocked.filter(n => n === id).length, 1);
    assert.equal(state.model, bonusFirst ? story : extras);
    await choose('intro', 'Play');
    await press(page.getByRole('button', { name: 'Models', exact: true }));
    await press(panel('models').locator('[data-model="' + all + '"]'));
    await choose('models', 'Equip');
    assert.equal((await saved()).model, all);
    console.log('Passed final two clears, ordered rewards, equip and reload', { bonusFirst, touch });
  });
}

try {
  // A pre-update player gets all three prizes without having to replay
  // anything. Closing the game during the second reveal keeps that prize.
  const book = journey.map(c => ({ shots: c.par + 3, gems: 0, rescued: false }));
  await check({ book }, false, async ({ page, panel, choose, saved, reveal }) => {
    const sounds = new Set();
    for (const id of [story, extras, all]) {
      await panel('completion').waitFor();
      assert.equal((await saved()).completions[0], id);
      if (id === extras) await page.reload();
      await reveal(id);
      // Compare the scheduled reveal tones to this specific arrangement,
      // ignoring the initial audio gesture and the preceding gather cue.
      const expected = [];
      playFanfare((pitch, _to, _len, _gain, _delay, type) => {
        if (type !== 'air' && type !== 'rumble') expected.push(Math.round(pitch));
      }, id, 'reveal');
      const pitches = await page.evaluate(n => window.tones.slice(-n), expected.length);
      assert.ok(new Set(pitches).size >= 3);
      assert.deepEqual(pitches, expected, titles.get(id) + ' played a different fanfare');
      sounds.add(pitches.join(','));
      await choose('completion', id === all ? 'Equip now' : 'Continue');
    }
    assert.equal(sounds.size, 3, 'Each achievement should have its own fanfare');
    await panel('intro').waitFor();
    await page.reload();
    await panel('intro').waitFor();
    const state = await saved();
    assert.deepEqual(state.completions, []);
    assert.equal(state.model, all);
    assert.deepEqual(state.unlocked, [0, story, extras, all]);
    console.log('Passed returning player, three fanfares, interrupted reveal and one-time grants');
  });
  // With no other activation between presses Chromium can send a second
  // non-cancelable dialog close request. Never strand the third award.
  await check({ book }, true, async ({ page, panel, saved, reveal }) => {
    await page.setViewportSize({ width: 568, height: 320 });
    for (const id of [story, extras, all]) {
      await reveal(id);
      await page.keyboard.press('Escape');
    }
    await panel('intro').waitFor();
    const state = await saved();
    assert.equal(state.model, 0);
    assert.deepEqual(state.completions, []);
    assert.deepEqual(state.unlocked, [0, story, extras, all]);
    console.log('Passed consecutive Esc presses on the full returning-player reward queue');
  });
  await finishBoth(false);
  await finishBoth(true);
} finally { await browser.close(); }
