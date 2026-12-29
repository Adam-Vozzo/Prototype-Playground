// Run after node scripts/build-slingkin.mjs with Playwright Chromium installed.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { campaign, journey } from '../src/prototypes/slingkin/course.ts';
import { grove } from './slingkin-renderer.mjs';
import { routes, saveKey } from '../src/prototypes/slingkin/progress.ts';
import { models } from '../src/prototypes/slingkin/wardrobe.ts';
import { solutions } from './slingkin-solutions.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.SLINGKIN_PLAYWRIGHT || 'playwright');
const browser = await chromium.launch();
const file = pathToFileURL('slingkin.local/Slingkin.html').href;
const paths = routes(campaign, journey.length);

async function check(width, height, touch, reduce) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: touch, hasTouch: touch,
    reducedMotion: reduce ? 'reduce' : 'no-preference' });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const cdp = await page.context().newCDPSession(page);
  const canvas = page.locator('canvas.sk-view');
  const status = () => canvas.evaluate(el => ({ ...el.dataset }));
  const wait = state => page.locator(`canvas.sk-view[data-state="${state}"]`).waitFor();
  const press = el => touch ? el.tap() : el.click();
  const button = name => page.getByRole('button', { name, exact: true });
  const panel = name => page.locator(`dialog[open][data-panel="${name}"]`);
  const orchard = page.locator('canvas[data-orchard="true"][data-state="ready"]:not([data-island="true"])');
  async function checkIsland(zone) {
    await page.locator('canvas[data-orchard="true"][data-island="true"][data-state="ready"]').waitFor();
    const island = page.locator(`.sk-hub[data-island="true"][data-zone="${zone}"]`);
    await island.waitFor();
    assert.equal(await page.locator('dialog[open]').count(), 0);
    const ids = await island.locator('button[data-course]').evaluateAll(nodes => nodes.map(b => +b.dataset.course));
    assert.deepEqual(ids.sort((a, b) => a - b), paths.chapter(zone, true));
    await button('Return to Orchard').waitFor();
    return island;
  }
  async function checkMotion(el) {
    const moves = await el.evaluate(node => node.getAnimations({ subtree: true })
      .some(a => a.effect.getTiming().duration > 50));
    assert.equal(moves, !reduce, 'Animation should respect reduced motion');
  }
  const checkButtons = async () => {
    const obsolete = /^(Explore Orchard|Levels|Leaf colours|Wear leaf|How to play|All zones|Rotate (left|right)|Zoom (in|out)|Reset zoom|Find (gems|a friend|friends))$/i;
    assert.equal(await page.getByRole('button', { name: obsolete }).count(), 0);
  };
  async function launch(power, target) {
    const d = await status();
    const [x, y] = d.player.split(',').map(Number);
    const [fx, , fz] = d.feet.split(',').map(Number);
    const angle = +d.angle + (target ? Math.atan2(target.z - fz, target.x - fx) : -Math.PI / 2);
    const dx = Math.cos(angle), dy = Math.sin(angle) * +d.tilt;
    const pull = power * +d.pull / Math.hypot(dx, dy);
    const u = x - dx * pull, v = y - dy * pull;
    if (touch) {
      const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
      await send('touchStart', [{ x, y }]);
      await send('touchMove', [{ x: u, y: v }]);
      await wait('aim');
      // Avoid Chromium treating a one-frame pull as a fling and eating the subsequent Pause tap.
      await page.waitForTimeout(155);
      await send('touchEnd', []);
    } else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(u, v);
      await wait('aim');
      await page.mouse.up();
    }
    await wait('flight');
  }

  try {
    await page.goto(file + '?test');
    const title = panel('intro');
    await title.waitFor();
    assert.equal(await title.getByRole('heading', { name: 'Slingkin' }).count(), 1);
    assert.equal(await title.locator('[data-course]').count(), 0);
    await press(button('Play'));
    await orchard.waitFor();
    const picker = page.locator('.sk-hub');
    await press(button('Next grove'));
    await picker.locator('[data-course="16"]').waitFor();
    await page.waitForFunction(() => Math.abs(+document.querySelector('.sk-view').dataset.angle - Math.PI / 12) < .01);
    const garden = grove(journey.map(() => null));
    const { tree, arrival } = garden.plots[1];
    const scene = await status();
    const [px, py] = scene.player.split(',').map(Number);
    const scale = await canvas.evaluate(c => c.clientWidth / c.width * +c.dataset.scale);
    const c = Math.cos(+scene.angle), s = Math.sin(+scene.angle);
    const dx = tree.x - arrival.x, dz = tree.z - arrival.z;
    const tx = px + (dx * c - dz * s) * scale;
    const ty = py + ((dx * s + dz * c) * scene.tilt + .54 - Math.sqrt(1 - scene.tilt ** 2) * 1.28) * scale;
    if (touch) await page.touchscreen.tap(tx, ty);
    else await page.mouse.click(tx, ty);
    await picker.waitFor();
    assert.match(await picker.locator('.sk-grove-name').innerText(), /Glassworks/);
    await page.keyboard.press('Enter');
    await wait('ready');
    assert.equal((await status()).level, '16');

    // Only accelerate the inactivity checks. Let Chromium render menu
    // transitions and player input on its normal animation clock.
    const time = Date.now();
    await page.clock.install({ time });
    await page.clock.pauseAt(time + 2000);
    await page.goto(file + '?test&level=1');
    await page.evaluate(() => document.fonts.ready);
    await page.clock.runFor(11000);
    const guide = page.locator('.sk-idle span');
    assert.ok(await guide.isHidden());
    const game = page.locator('.sk');
    assert.ok(!(await game.innerText()).includes(journey[1].lesson));
    assert.doesNotMatch(await game.innerText(), /Pull back to launch|Rotate camera|Pinch to zoom/i);
    await checkButtons();
    await page.clock.runFor(1400);
    assert.ok(await guide.isVisible(), 'Idle guide did not appear');
    assert.match(await guide.innerText(), /pull back to launch/i);
    await checkMotion(page.locator('.sk-idle'));
    await page.clock.resume();
    await page.keyboard.press('e');
    await guide.waitFor({ state: 'hidden' });
    await page.keyboard.press('q');
    await page.keyboard.press('=');
    await page.locator('canvas[data-zoom="1.2"]').waitFor();
    await page.keyboard.press('0');

    await press(button('Pause'));
    await panel('pause').waitFor();
    await checkMotion(panel('pause'));
    await checkButtons();
    assert.ok(!(await panel('pause').innerText()).includes(journey[1].lesson));
    await press(button('Sound on'));
    await press(button('Sound off'));
    await press(button('Orchard'));
    await orchard.waitFor();
    await checkButtons();
    assert.doesNotMatch(await picker.innerText(), /crowns grow|get 3 gems and a friend/i);
    assert.equal(await picker.locator('button[data-course]').count(), 4);
    await press(button('Orchard map'));
    const map = panel('travel');
    await map.waitFor();
    await checkMotion(map);
    assert.equal(await map.locator('button[data-zone]:not([data-zone="-1"])').count(), 12);
    await press(map.locator('[data-zone="11"]'));
    await orchard.waitFor();
    await press(button('Bonus portal'));
    const bonus = await checkIsland(11);
    await press(bonus.locator('[data-course="190"]'));
    await page.locator('canvas[data-orchard="false"][data-level="190"][data-state="ready"]').waitFor();
    await press(button('Bonus island'));
    await checkIsland(11);
    if (touch) await press(button('Return to Orchard'));
    else await page.keyboard.press('Escape');
    await orchard.waitFor();
    const source = garden.plots[11].arrival;
    const [x, , z] = (await status()).feet.split(',').map(Number);
    assert.ok(Math.hypot(source.x - x, source.z - z) < .05, 'Island exit should return to the same grove');
    await press(button('Bonus portal'));
    await checkIsland(11);
    await press(button('Orchard map'));
    await press(map.locator('[data-zone="0"]'));
    await orchard.waitFor();
    await press(picker.locator('[data-course="0"]'));
    await page.locator('canvas[data-level="0"][data-state="ready"]').waitFor();

    await launch(.91);
    await press(button('Pause'));
    await panel('pause').waitFor();
    if (touch) await press(button('Resume'));
    else {
      await press(button('Orchard'));
      await orchard.waitFor();
      await press(picker.locator('[data-course="0"]'));
      await wait('flight');
    }
    await wait('ready');
    const landed = await status();
    assert.equal(landed.shots, '1');
    assert.equal(landed.gems, '1');
    await press(button('Pause'));
    await press(button('Orchard'));
    await orchard.waitFor();
    const entry = await status();
    await checkButtons();
    await launch(.23);
    await wait('ready');
    assert.notEqual((await status()).feet, entry.feet, 'The Orchard should be traversable');
    await press(button('Orchard map'));
    await press(map.locator('[data-zone="0"]'));
    await press(picker.locator('[data-course="0"]'));
    await page.locator('canvas[data-state="ready"]:not([data-orchard="true"])').waitFor();
    const returned = await status();
    for (const key of ['feet', 'level', 'shots', 'rescued', 'gems', 'zoom']) {
      assert.equal(returned[key], landed[key], 'Orchard changed ' + key);
    }
    // Finish the resumed run and visit again from its result.
    for (const [to, power] of solutions[0].slice(1)) {
      await launch(power / 100, journey[0].stops[to]);
      await wait(to === journey[0].stops.length - 1 ? 'won' : 'ready');
    }
    // Retrying during the flag celebration must not swallow a pending chest.
    if (!touch) await page.keyboard.press('r');
    const chest = panel('chest');
    await chest.waitFor();
    if (reduce) assert.equal(await chest.locator('.sk-skip').count(), 0);
    else if (touch) await press(button('Skip'));
    else {
      // Follow the real chest from drop through the burst. Rays, models and
      // confetti should all end before the edge of the canvas.
      const edges = await chest.locator('.sk-gift > canvas').evaluate(async c => {
        const context = c.getContext('2d');
        const { width, height } = c;
        const start = performance.now();
        let samples = 0;
        while (performance.now() - start < 5350) {
          await new Promise(resolve => requestAnimationFrame(resolve));
          const { data } = context.getImageData(0, 0, width, height);
          const lit = (x, y) => data[4 * (y * width + x)] > 0;
          for (let x = 0; x < width; x++) {
            if (lit(x, 0) || lit(x, height - 1)) return 'vertical clipping';
          }
          for (let y = 0; y < height; y++) {
            if (lit(0, y) || lit(width - 1, y)) return 'horizontal clipping';
          }
          samples++;
        }
        return samples;
      });
      assert.ok(edges > 1, String(edges));
    }
    const equip = button('Equip now');
    await equip.waitFor();
    const name = await chest.locator('h2').innerText();
    assert.notEqual(name, 'Gem chest');
    const prize = models.find(m => m.name === name);
    assert.equal(await chest.locator('.sk-world').textContent(), prize.tier + ' model');
    await press(button(touch ? 'Continue' : 'Equip now'));
    const result = panel('result');
    await result.waitFor();
    assert.equal(await result.locator('.sk-prize').count(), 0);
    assert.doesNotMatch(await result.innerText(), /crown/i);
    await press(button('Orchard'));
    await orchard.waitFor();
    assert.match(await picker.locator('.sk-grove-name').innerText(), /Shardwood/);
    assert.equal(await picker.locator('[data-course][aria-current]').getAttribute('data-course'), '1');
    await press(picker.locator('[data-course="1"]'));
    await page.locator('canvas[data-orchard="false"][data-level="1"]').waitFor();
    await wait('ready');
    assert.equal((await status()).model === '0', touch);
    await press(button('Pause'));
    await press(button('Models'));
    const wardrobe = panel('models');
    await wardrobe.waitFor();
    assert.equal(await wardrobe.locator('[data-model]').count(), models.length);
    assert.equal(await wardrobe.locator('[data-model]:not([data-locked])').count(), 2);
    await press(button(touch ? name : 'Sprout'));
    assert.equal(await wardrobe.locator('.sk-tier').textContent(), touch ? prize.tier : models[0].tier);
    await press(button('Equip'));
    await press(button('Resume'));
    await wait('ready');
    assert.equal((await status()).model === '0', !touch);
    assert.deepEqual(errors, []);
    console.log('Passed', { width, height, touch, reduce });
  } catch (e) {
    console.error({ width, height, touch, reduce, errors });
    await page.screenshot({ path: 'slingkin.local/menu-fail-' + width + '.png' });
    throw e;
  } finally {
    await page.close();
  }
}

async function checkInterruptedChest() {
  const page = await browser.newPage({ viewport: { width: 728, height: 538 } });
  page.setDefaultTimeout(4000);
  try {
    await page.addInitScript(key => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
        book: [{ shots: 6, gems: 3, rescued: true, crowned: true }], unlocked: [0, 1], model: 0, gift: 1,
      }));
    }, saveKey);
    await page.goto(file);
    const gift = page.locator('dialog[open] .sk-gift');
    await gift.waitFor();
    await page.reload();
    await gift.waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await gift.locator('h2').innerText(), models[1].name);
    // Skipping immediately after reload used to restart the reel on the next frame.
    const painted = await gift.locator(':scope > canvas').evaluate(async (c, accent) => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      return pixels.some((red, i) => i % 4 === 0 && ((red << 16) | (pixels[i + 1] << 8) | pixels[i + 2]) === accent);
    }, models[1].accent);
    assert.ok(painted, 'Expected the saved model after skipping');
    await page.getByRole('button', { name: 'Equip now' }).click();
    await page.reload();
    const save = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), saveKey);
    assert.equal(save.model, 1);
    assert.equal(save.gift, undefined);
    assert.equal(save.book[0].fruit, true);
    assert.equal(await gift.count(), 0);
    console.log('Passed interrupted chest and legacy fruit migration');
  } finally { await page.close(); }
}

async function checkMotionDuringReveal() {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    const id = models.findIndex(m => m.tier === 'Legendary');
    await page.addInitScript(([key, id]) => localStorage.setItem(key, JSON.stringify({
      book: [{ shots: 5, gems: 3 }], unlocked: [0, id], gift: id,
    })), [saveKey, id]);
    const time = Date.now();
    await page.clock.install({ time });
    await page.clock.pauseAt(time + 2000);
    await page.goto(file);
    const canvas = page.locator('.sk-gift > canvas');
    const artwork = () => canvas.evaluate(c => c.toDataURL());
    await page.clock.runFor(3968);
    assert.equal(await page.locator('.sk-gift h2').innerText(), models[id].name);
    const burst = await artwork();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.runFor(50);
    const settled = await artwork();
    assert.ok(settled !== burst, 'Motion change should finish the wings');
    await page.reload();
    assert.ok(await artwork() === settled, 'A restored still chest should show the same completed pose');
    assert.equal(await page.locator('.sk-gift-choice button').count(), 2);
    console.log('Passed reduced motion during Legendary reveal');
  } finally { await page.close(); }
}

try {
  await checkInterruptedChest();
  await checkMotionDuringReveal();
  await check(960, 600, false, false);
  await check(390, 844, true, false);
  await check(320, 568, true, true);
} finally {
  await browser.close();
}
