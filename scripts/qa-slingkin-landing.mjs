// Run against the standalone with Playwright Chromium. Drive the production
// pointer handlers and the game loop at a fixed frame interval.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { journey } from '../src/prototypes/slingkin/course.ts';
import { simulate, firstContact } from '../src/prototypes/slingkin/physics.ts';
import { terrainFor } from '../src/prototypes/slingkin/terrain.ts';

const { chromium } = createRequire(import.meta.url)(process.env.SLINGKIN_PLAYWRIGHT || 'playwright');
const browser = await chromium.launch();
const url = pathToFileURL(process.argv[2] ?? 'slingkin.local/Slingkin.html').href + '?test&level=0';
const c = journey[0], [tee] = c.stops;
const first = firstContact(simulate(c, terrainFor(c), tee, 0, -1, .91)).frames.at(-1);
const values = text => text.split(',').map(Number);

async function run(touch, reducedMotion) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 960, height: 600 },
    hasTouch: touch, isMobile: touch, reducedMotion,
  });
  const cdp = await page.context().newCDPSession(page);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    window.moves = 0;
    window.addEventListener('pointermove', () => window.moves++);
    let next = 0, now = 1e4;
    const queue = new Map();
    window.requestAnimationFrame = task => { queue.set(++next, task); return next; };
    window.cancelAnimationFrame = id => queue.delete(id);
    window.step = (count, until) => {
      const canvas = document.querySelector('canvas.sk-view');
      for (let i = 0; i < count; i++) {
        const jobs = [...queue.values()];
        queue.clear();
        now += 1000 / 60;
        for (const job of jobs) job(now);
        if (canvas.dataset[until] === 'true') break;
      }
      return { ...canvas.dataset };
    };
  });
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  const step = (count = 1, until) => page.evaluate(args => window.step(...args), [count, until]);
  const finger = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {
    type: 'touch' + type, touchPoints: x === undefined ? [] : [{ x, y }],
  });
  const press = async (x, y) => {
    if (touch) await finger('Start', x, y);
    else { await page.mouse.move(x, y); await page.mouse.down(); }
  };
  const down = d => press(...values(d.player));
  const up = () => touch ? finger('End') : page.mouse.up();
  const move = async (d, angle, power) => {
    const [x, y] = values(d.player);
    const a = +d.angle + angle, dx = Math.cos(a), dy = Math.sin(a) * +d.tilt;
    const length = d.pull * power / Math.hypot(dx, dy);
    const point = [x - length * dx, y - length * dy];
    if (touch) {
      const before = await page.evaluate(() => window.moves);
      await finger('Move', ...point);
      // CDP can return before Chromium dispatches the coalesced move.
      await page.waitForFunction(before => window.moves > before, before, { polling: 10, timeout: 1500 });
    } else await page.mouse.move(...point);
  };
  async function send(holdMs = 0) {
    const start = await step(7);
    await down(start);
    await move(start, -Math.PI / 2, .91);
    const aim = await step(18);
    assert.equal(aim.state, 'aim');
    const [x, , z] = values(aim.preview);
    assert.ok(Math.hypot(x - first.x, z - first.z) < .015, 'guide must terminate at first contact');
    if (touch && holdMs) await page.waitForTimeout(holdMs);
    await up();
  }
  try {
    await send();
    const unassisted = await step(110);
    assert.equal(unassisted.state, 'ready');
    assert.equal(unassisted.gems, '1');
    assert.ok(values(unassisted.feet)[2] < first.z - 1.9);
    assert.ok(Math.abs(Math.abs(+unassisted.facing) - Math.PI) < .005);
    await page.keyboard.press('q');
    const turned = await step(32);
    assert.notEqual(turned.angle, unassisted.angle);
    assert.equal(turned.facing, unassisted.facing, 'the camera must not steer the player');

    const { width, height } = page.viewportSize();
    for (const early of [false, true]) {
      await page.keyboard.press('r');
      await send();
      const before = early ? await step(48) : await step(95, 'sliding');
      const [px, py] = values(before.player);
      const x = width * (early ? .9 : .1), y = height * (py > height / 2 ? .25 : .75);
      assert.ok(Math.hypot(x - px, y - py) > 100, 'test tap should be far from the sprout');
      await press(x, y);
      const stopped = await step(10);
      assert.equal(stopped.state, 'ready', 'a background press should brake without aiming');
      if (early) assert.ok(Math.abs(values(stopped.feet)[2] - first.z) < .015);
      else assert.equal(stopped.feet, before.feet, 'stop on press, before the finger lifts');
      await up();
      const after = await step(25);
      assert.equal(after.feet, stopped.feet);
      assert.equal(after.shots, '1');
      assert.equal(after.angle, before.angle);
      assert.equal(after.gems, '0');
    }

    await page.keyboard.press('r');
    // Chromium can swallow the next button tap after a one-frame fling.
    await send(155);
    await step(95, 'sliding');
    if (!touch) await page.mouse.click(width / 2, height / 2, { button: 'right' });
    const pause = await page.getByRole('button', { name: 'Pause', exact: true }).boundingBox();
    await press(pause.x + pause.width / 2, pause.y + pause.height / 2);
    await up();
    await page.locator('dialog[open][data-panel="pause"]').waitFor({ state: 'attached', timeout: 1500 });
    assert.equal((await step()).state, 'pause');
    await page.keyboard.press('Escape');
    assert.equal((await step(65)).feet, unassisted.feet, 'camera and HUD input should let the slide finish');

    await page.keyboard.press('r');
    await send();
    const sliding = await step(95, 'sliding');
    assert.equal(sliding.sliding, 'true');
    await down(sliding);
    const caught = await step(12);
    assert.equal(caught.state, 'aim');
    assert.equal(caught.feet, sliding.feet);
    assert.equal(caught.shots, '1');
    assert.equal(caught.gems, '0');
    await move(sliding, 0, .45);
    assert.ok((await step()).preview);
    await up();
    const chained = await step(90);
    assert.equal(chained.shots, '2');
    assert.ok(Math.abs(+chained.facing - Math.PI / 2) < .005, 'second landing should face east');

    await page.keyboard.press('r');
    await send();
    await step(48); // 800ms, just before the first landing at 850ms.
    await page.keyboard.press('Space');
    const buffered = await step(60);
    assert.equal(buffered.state, 'ready');
    assert.equal(buffered.shots, '1');
    assert.equal(buffered.gems, '0');
    assert.ok(Math.abs(values(buffered.feet)[2] - first.z) < .015);
    for (const ticks of [40, 48]) {
      await page.keyboard.press('r');
      await send();
      const airborne = await step(ticks);
      await down(airborne);
      await move(airborne, 0, .45);
      await up();
      const result = await step(105);
      assert.equal(result.angle, airborne.angle, 'missed grab spun the camera');
      assert.equal(+result.shots, ticks === 48 ? 2 : 1, 'quick flick should launch only from a catch');
    }
    assert.deepEqual(errors, []);
    console.log('Passed full slide, tap anywhere, re-launch and early keyboard grab', { touch, reducedMotion });
  } finally { await page.close(); }
}

try {
  await run(false, 'no-preference');
  await run(true, 'no-preference');
  await run(true, 'reduce');
} finally { await browser.close(); }
