// Run node scripts/build-wildstride.mjs first. Requires Playwright and Chromium.
// WILDSTRIDE_PLAYWRIGHT can point to an external Playwright package.
import { front } from '../src/prototypes/wildstride/seasons.ts';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { roam, firstJourney as fresh } from '../src/prototypes/wildstride/roam.ts';
const { chromium } = createRequire(import.meta.url)(process.env.WILDSTRIDE_PLAYWRIGHT || 'playwright');
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', (e) => {
  errors.push(e.message);
  console.log(e.message);
});
page.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 320));
});
await page.addInitScript(() => {
  localStorage.setItem('wildstride/stead-v1', decodeURIComponent(location.hash.slice(1)));
  // Drive the real game one frame at a time, independently of GPU speed.
  let t = 0,
    queue = [];
  window.requestAnimationFrame = (cb) => queue.push(cb);
  window.step = (n = 1, dt = 100) => {
    for (let i = 0; i < n; i++) {
      t += dt;
      const q = queue;
      queue = [];
      for (const cb of q) cb(t);
    }
  };
  performance.now = () => t;
});
page.setDefaultTimeout(16000);

let loadId = 0;
const begin = async (s, w = 390, h = 844) => {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(
    pathToFileURL('wildstride.local/Wildstride.html').href +
      '?case=' +
      ++loadId +
      '&seed=' +
      s.seed +
      '&time=' +
      s.time +
      '#' +
      encodeURIComponent(JSON.stringify(s)),
  );
  await page.evaluate(() => document.fonts.ready);
};
const step = async (n = 1) => page.evaluate((n) => window.step(n), n);
const shot = async (name, n = 2) => {
  await step(n);
  await page.screenshot({ path: 'wildstride.local/valley-' + name + '.png' });
};
const click = async (name) =>
  page
    .getByRole('button', { name, exact: typeof name === 'string' })
    .first()
    .evaluate((b) => b.click());
const s = fresh(2102985368);
const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('wildstride/stead-v1')));
const position = async (sel) => page.locator(sel).boundingBox();
const pin = async (id) => position('.pin[data-site="' + id + '"]');
const frame = async () => page.locator('.vale > canvas').evaluate((c) => c.width);
const cdp = await page.context().newCDPSession(page);
const fingers = async (type, points) =>
  cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
try {
  const run = roam(s);
  run.tick(290);
  run.choose('frost');
  while (s.z > -24 && s.time < 1400) run.tick(0.2);
  assert.ok(s.z <= -24);
  assert.ok(s.home.built.length);
  await begin(s, 390, 844);
  await step(1);
  const low = await frame();
  await click('Map');
  await step(4);
  const rotated = await pin(1);
  assert.ok(rotated);
  assert.ok((await frame()) > low);
  await fingers('touchStart', [[165, 240]]);
  await fingers('touchMove', [[280, 203]]);
  await fingers('touchEnd', []);
  await step(4);
  assert.ok(Math.abs((await pin(1)).x - rotated.x) > 40);
  await click('Reset map');
  await step(5);
  await fingers('touchStart', [
    [145, 245],
    [203, 245],
  ]);
  for (let i = 1; i <= 8; i++)
    await fingers('touchMove', [
      [145 - 8 * i, 245],
      [203 + 8 * i, 245],
    ]);
  await fingers('touchEnd', []);
  await shot('map-zoomed', 5);
  assert.equal(await pin(2), null);
  await click('Reset map');
  await step(8);
  assert.ok(await pin(2));
  await page.mouse.move(170, 230);
  await page.mouse.wheel(0, -240);
  await step(5);
  assert.ok((await pin(1)).y < rotated.y - 6);
  await click('Reset map');
  await step(6);
  const spot = await pin(3);
  assert.ok(spot);
  await page.touchscreen.tap(spot.x + spot.width * 0.5, spot.y + spot.height * 0.5);
  await step(4);
  assert.equal((await read()).goal, 'crag');
  assert.equal(await frame(), low);
  await click('Map');
  await step(4);
  await page.setViewportSize({ width: 844, height: 390 });
  await shot('map-reorient', 3);
  const wide = await pin(2);
  assert.ok(wide);
  await page.touchscreen.tap(wide.x + wide.width * 0.5, wide.y + wide.height * 0.5);
  await step(4);
  assert.equal((await read()).goal, 'fen');
  for (let i = 0; i < 3; i++) {
    await click('Map');
    await step(5);
    await page.keyboard.press('Escape');
    await step(3);
  }
  const a = fresh(2102985368),
    b = roam(a);
  b.tick(39);
  await begin(a, 910, 660);
  await click('Map');
  await shot('map-journey', 2);
  const live = await pin(b.sites.length - 1);
  assert.ok(live);
  await click('Replay trail');
  await step(8);
  await click('Pause replay');
  await step(1);
  const rewind = page.locator('.rewind input');
  const value = await rewind.inputValue();
  await step(5);
  assert.equal(await rewind.inputValue(), value);
  await click('Next stop');
  await step(1);
  assert.ok(Number(await rewind.inputValue()) > Number(value));
  await click('Previous stop');
  await click('Replay speed');
  await step(2);
  await rewind.evaluate((el) => {
    el.value = el.max;
    el.dispatchEvent(new Event('input'));
  });
  await step(1);
  assert.ok(await position('.past-location'));
  await click('Live map');
  await step(4);
  assert.equal(await position('.past-location'), null);
  await click('Close');
  await step(3);
  assert.ok((await read()).time > 40);
  await click('Pack');
  await step(16);
  await click('Close');
  const elapsed = (await read()).time;
  assert.ok(elapsed > 42);
  await click('Pause');
  await step(10);
  await click('Resume');
  assert.equal((await read()).time, elapsed);

  // Test the live calendar, the action queue and cooking at the physical hearth.
  const autumn = fresh(123);
  await begin(autumn, 320, 650);
  await click('Winter stores');
  await shot('almanac', 2);
  assert.equal(await page.locator('.seasons .now').textContent(), 'Autumn');
  assert.equal(await page.locator('.winter-bins .filled').count(), 0);
  await click('Stock up for winter');
  assert.equal((await read()).home.drive, 'prepare');
  await click(/Roam ·/);
  assert.equal((await read()).home.drive, 'roam');
  await click('Pack');
  await click('Winter stores');
  await click('Kitchen garden');
  assert.equal((await read()).home.project, 'garden');
  const ripe = fresh(321);
  ripe.home.built = ['garden'];
  Object.assign(ripe.farm, { planted: true, growth: 1 });
  ripe.home.drive = 'roam';
  await begin(ripe);
  await click('Winter stores');
  await click(/Harvest ·/);
  assert.equal((await read()).farm.job, 'harvest');
  const cold = fresh(56);
  cold.time = front(cold.seed, 0, 0).start + 8;
  cold.home.drive = 'roam';
  Object.assign(cold.farm, { food: 8, wood: 4 });
  await begin(cold);
  await click('Winter stores');
  await shot('winter', 3);
  assert.equal(await page.locator('.seasons .now').textContent(), 'Winter');
  assert.equal(await page.locator('.winter-bins .filled').count(), 12);
  await click('Cook hot stew');
  assert.equal((await read()).farm.job, 'warm');
  await click('Winter stores');
  await step(7);
  await click('Close');
  assert.ok((await read()).time > cold.time + 0.5);
  const start = fresh(56);
  await begin(start, 390, 844);
  await click(/Build ·/);
  await click('Lean-to');
  await step(2);
  assert.equal((await read()).home.project, 'leanTo');
  await click(/Roam ·/);
  await step(2);
  assert.equal((await read()).home.drive, 'roam');
  await click('Pack');
  await click('Resume Lean-to');
  assert.equal((await read()).home.drive, 'free');
  await click(/Craft ·/);
  await click('Climbing line');
  await step(1);
  assert.equal((await read()).home.project, 'line');
  for (const route of ['High lift', 'Tow ferry']) {
    const state = fresh(18);
    state.home.seen = ['shear', 'iva'];
    Object.assign(state.opening, { tasks: ['plank', 'rescue', 'braid', 'post'], mill: true, line: true });
    const sim = roam(state);
    sim.tick(20);
    await begin(state, 390, 844);
    await click('Field notes');
    await step(2);
    assert.equal(await page.locator('.routes button').count(), 2);
    await click(route);
    assert.equal((await read()).opening.choice, route === 'High lift' ? 'lift' : 'ferry');
  }
  // An automatic shift can be selected synchronously during load, before
  // the first animation frame. A blank screen here previously hid the save.
  const staffed = fresh(72);
  staffed.time = 2180;
  Object.assign(staffed.farm, { food: 9, wood: 6 });
  staffed.opening.tasks = ['braid', 'post', 'hut-fen', 'hut-crag', 'crew-fen', 'crew-crag'];
  staffed.opening.line = true;
  staffed.worn = ['fen', 'crag'];
  staffed.parts = ['fen', 'crag'];
  staffed.home.built = ['leanTo', 'garden', 'lodge', 'bench', 'hearth', 'smoker', 'axe'];
  staffed.home.energy = 650;
  staffed.roads.watch = 'all';
  staffed.bag.berries = 5;
  await begin(staffed, 375, 812);
  await step();
  await click('Field notes');
  assert.match((await read()).opening.focus, /^run-/);
  await click('Lantern roads');
  await click('Seasonal work');
  await click('Salt House');
  await click('Close');
  assert.equal((await read()).roads.watch, 'fen');
  await click('Field notes');
  await click('Lantern roads');
  await click('Seasonal work');
  await click('Automatic deliveries on');
  await click('Close');
  assert.equal((await read()).roads.watch, null);
  await begin(fresh(51), 320, 620);
  await click('Field notes');
  await click('Lantern roads');
  await click('Visit the shepherd');
  assert.equal((await read()).visiting, true);
  assert.deepEqual(errors, []);
  console.log(
    '3D map touch orbit, pinch, reset, wheel, marker taps, live travel, device rotation, camera return and reopening OK',
  );
} finally {
  await browser.close();
}
