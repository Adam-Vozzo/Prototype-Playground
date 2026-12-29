// Requires Node >=22.18, Playwright with Chromium, and a fresh standalone build.
// node scripts/build-slingkin.mjs
// node scripts/qa-slingkin.mjs [--size=960x600] [--start=0] [--end=47] [--bonus] [--course=ID] [--touch] [--rescue|--shortcut] [--shuffle]
// SLINGKIN_PLAYWRIGHT may be a path to an existing Playwright package.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { campaign, journey } from '../src/prototypes/slingkin/course.ts';
import { routes, zoneSize } from '../src/prototypes/slingkin/progress.ts';
import { rescues, shortcuts, solutions } from './slingkin-solutions.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.SLINGKIN_PLAYWRIGHT || 'playwright');
const args = process.argv.slice(2);
const option = (key, fallback) => args.find(arg => arg.startsWith('--' + key + '='))?.split('=')[1] ?? fallback;
// start/end are zero-based positions along the selected route. A single
// --course uses a stable save id, independent of its position in the Orchard.
const bonus = args.includes('--bonus'), shortcut = args.includes('--shortcut');
assert.ok(!shortcut || !args.includes('--rescue'), 'Shortcut replays are separate from rescue runs');
const pool = bonus ? journey.map((_, id) => id).filter(id => !campaign.includes(id)) : campaign;
const order = shortcut ? pool.filter(id => shortcuts[id]) : pool;
const single = option('course');
const selection = single == null ? [...order] : [Number(single)];
const paths = routes(campaign, journey.length);
// Reproducibly exercise arbitrary course jumps through the Orchard.
const shuffle = args.includes('--shuffle');
if (shuffle) {
  let seed = 42;
  for (let i = selection.length - 1; i > 0; i--) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const j = Math.floor(seed / 4294967296 * (i + 1));
    [selection[i], selection[j]] = [selection[j], selection[i]];
  }
}
const start = +option('start', 0), end = +option('end', selection.length - 1);
const touch = args.includes('--touch'), rescue = args.includes('--rescue');
const [width, height] = option('size', touch ? '390x844' : '960x600').split('x').map(Number);
const file = pathToFileURL(resolve(option('standalone', 'slingkin.local/Slingkin.html'))).href;
assert.equal((rescue ? rescues : solutions).length, journey.length, 'Each course needs a solution');
assert.ok(0 <= start && start <= end && end < selection.length);
assert.ok(selection.every(id => journey[id]), 'Unknown course id');
if (shortcut) assert.ok(selection.every(id => shortcuts[id]), 'No shortcut replay for this course');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
page.setDefaultTimeout(5000);
const cdp = await page.context().newCDPSession(page);
const errors = [];
page.on('pageerror', e => errors.push(e.message));

// Drive the standalone's real animation loop at the slowest supported frame interval.
// No player state, render path, or collisions are patched. This is not a frame rate test.
await page.addInitScript(() => {
  let next = 0, time;
  const queue = new Map();
  window.requestAnimationFrame = f => { queue.set(++next, f); return next; };
  window.cancelAnimationFrame = id => queue.delete(id);
  window.stepUntil = (states, budget) => {
    const canvas = document.querySelector('canvas.sk-view');
    time ??= performance.now();
    for (let i = 0; i < budget; i++) {
      const tasks = [...queue.values()];
      queue.clear();
      time += 67;
      for (const task of tasks) task(time);
      if (states.includes(canvas.dataset.state)) break;
    }
    const data = { ...canvas.dataset };
    const [x, y] = data.player.split(',').map(Number);
    const hit = document.elementFromPoint(x, y);
    if (hit !== canvas) data.obstruction = hit?.outerHTML.slice(0, 120) ?? 'offscreen';
    return data;
  };
});
const advance = (states = [], budget = 1) => page.evaluate(([states, budget]) => window.stepUntil(states, budget), [states, budget]);
const touchAt = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints: x == null ? [] : [{ x, y }] });
async function pull(x, y, u, v, finalShot) {
  if (touch) {
    await touchAt('Start', x, y);
    await touchAt('Move', u, v);
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(u, v);
  }
  try {
    assert.equal((await advance()).state, 'aim', 'Pressing the player should aim');
  } finally {
    if (touch) {
      // A one-step fling immediately before a result card can suppress Chromium's next tap.
      if (finalShot) await page.waitForTimeout(155);
      await touchAt('End');
    } else await page.mouse.up();
  }
}

async function press(button) {
  // Wait for moving menu controls to settle before sending the real input.
  if (touch) await button.tap();
  else await button.click();
}

async function selectCourse(dialog, nextId) {
  await press(dialog.getByRole('button', { name: bonus ? 'Bonus island' : 'Orchard', exact: true }));
  if (bonus) {
    const home = await advance(['ready'], 40);
    assert.equal(home.island, 'true', 'Bonus result should return to the island');
  }
  await press(page.getByRole('button', { name: 'Orchard map', exact: true }));
  const map = page.locator('dialog[open][data-panel="travel"]');
  const zone = Math.floor(nextId / zoneSize);
  await press(map.locator(`button[data-zone="${zone}"]`));
  const grove = page.locator(`.sk-hub[data-zone="${zone}"]:not([data-island="true"])`);
  await grove.waitFor();
  if (bonus) await press(page.getByRole('button', { name: 'Bonus portal', exact: true }));
  const picker = bonus ? page.locator(`.sk-hub[data-zone="${zone}"][data-island="true"]`) : grove;
  const location = await advance(['ready'], 40);
  assert.equal(location.orchard, 'true');
  assert.equal(location.island === 'true', bonus);
  assert.equal(await page.locator('dialog[open]').count(), 0);
  const target = picker.locator(`button[data-course="${nextId}"]`);
  await target.waitFor({ state: 'visible' });
  const ids = await picker.locator('button[data-course]:visible').evaluateAll(nodes => nodes.map(b => +b.dataset.course));
  assert.deepEqual(ids.sort((a, b) => a - b), paths.chapter(zone, bonus));
  await press(target);
}

let played = 0, strokes = 0, failed = 0, reunions = 0;
const started = performance.now();
async function run(position, fresh) {
  const level = selection[position];
  const course = journey[level], route = (shortcut ? shortcuts : rescue ? rescues : solutions)[level];
  if (fresh) {
    await page.goto(file + '?test&level=' + level);
    await page.evaluate(() => document.fonts.ready);
  }
  let d = await advance(['ready'], 40);
  assert.equal(+d.level, level, 'Unexpected next level');
  assert.equal(+d.shots, 0, 'Old shots carried over');
  for (const [i, [dest, power, offset = 0]] of route.entries()) {
    // Check the very first controllable frame, including arrivals through portals.
    const target = dest === 'friend' ? course.cache : course.stops[dest];
    const [x, y] = d.player.split(',').map(Number);
    const [fx, , fz] = d.feet.split(',').map(Number);
    const theta = Math.atan2(target.z - fz, target.x - fx) + offset + Number(d.angle);
    const vx = Math.cos(theta), vy = Math.sin(theta) * Number(d.tilt);
    const amount = Number(d.pull) * power / (100 * Math.hypot(vx, vy));
    const u = x - amount * vx, v = y - amount * vy;
    assert.equal(d.state, 'ready', 'Shot ' + (i + 1) + ' blocked');
    assert.ok(!d.obstruction, 'Shot ' + (i + 1) + ' obstructed by ' + d.obstruction);
    assert.ok(0 <= u && u < width && 0 <= v && v < height, 'Pull outside viewport on shot ' + (i + 1));
    await pull(x, y, u, v, i + 1 === route.length);
    d = await advance(['ready', 'won', 'pause'], 120);
    assert.equal(+d.shots, i + 1, 'Shot lost or duplicated');
    assert.equal(d.state, i + 1 === route.length ? 'won' : 'ready', 'Unexpected outcome at shot ' + (i + 1));
    strokes++;
  }
  if (!shortcut || !['flag', 'friend'].includes(course.goal)) assert.equal(+d.gems, course.gems.length, 'Missing gems');
  if (shortcut) assert.ok(+d.shots < course.par, 'Shortcut must beat par');
  assert.ok(+d.shots <= course.par + (rescue ? 2 : 0), rescue ? 'Golden fruit missed' : 'Route exceeded par');
  assert.equal(d.locked, 'false', 'Flag remained locked');
  if (rescue || course.goal === 'friend' || course.goal === 'all') assert.equal(d.rescued, 'true', 'Required friend missing');
  d = await advance(['pause'], 40);
  assert.equal(d.state, 'pause', 'Missing result card');
  if (touch) await page.waitForTimeout(350);
  const reveal = page.locator('dialog[open][data-panel="chest"]');
  if (await reveal.count()) {
    await press(reveal.getByRole('button', { name: 'Skip' }));
    assert.ok((await reveal.locator('h2').innerText()).length);
    await press(reveal.getByRole('button', { name: position % 2 ? 'Continue' : 'Equip now' }));
  }
  const reunion = page.locator('dialog[open][data-panel="reunion"]');
  if (await reunion.count()) {
    await press(reunion.getByRole('button', { name: 'Skip' }));
    await press(reunion.getByRole('button', { name: 'Equip now' }));
    reunions++;
  }
  const completed = !failed && !shortcut && single == null && start === 0 && position + 1 === pool.length;
  if (completed) {
    const award = page.locator('dialog[open][data-panel="completion"]');
    assert.equal(await award.locator('h2').textContent(), bonus ? 'Bonus complete' : 'Story complete');
    await press(award.getByRole('button', { name: 'Skip' }));
    await press(award.getByRole('button', { name: 'Equip now' }));
  }
  const dialog = page.locator('dialog[open][data-panel="result"]');
  const primary = dialog.locator('.sk-primary');
  assert.equal(await dialog.count(), 1, 'Expected an individual result after ' + course.name);
  const score = await dialog.locator('.sk-line').innerText();
  assert.ok(score.includes('Par ' + course.par) && score.includes('Best ' + d.shots), 'Incorrect result score: ' + score);
  const fruit = await dialog.locator('.sk-fruit').count();
  assert.equal(fruit > 0, d.rescued === 'true' && +d.gems === 3 && +d.shots <= course.par + 2,
    'Incorrect golden fruit result');
  if (completed && !bonus) {
    const title = await dialog.locator('h2').innerText();
    if (rescue) assert.equal(reunions, 12, 'Each zone should grant one reunion');
    assert.equal(title, rescue ? 'A golden orchard!' : 'Home at last!', 'Missing story ending');
  }
  assert.equal(await primary.count(), 1, 'Missing result action');
  if (position < end) {
    if (shuffle || shortcut) await selectCourse(dialog, selection[position + 1]);
    else await press(primary);
    await page.waitForFunction(() => !document.querySelector('dialog[open]'), null, { polling: 16, timeout: 1500 });
  }
  played++;
  if (played % 12 === 0 || position === end) {
    console.log({ level, played, strokes, failed, elapsed: Math.round(performance.now() - started) + 'ms' });
  }
}

try {
  let fresh = true;
  for (let i = start; i <= end; i++) {
    const level = selection[i];
    try {
      await run(i, fresh);
      fresh = false;
    } catch (error) {
      const state = await page.evaluate(() => ({ ...document.querySelector('canvas.sk-view')?.dataset }));
      console.error('FAIL', level, journey[level].name, error.message, state);
      await page.screenshot({ path: 'slingkin.local/qa-fail-' + width + 'x' + height + '-' + level + '.png' });
      failed++;
      fresh = true;
    }
  }
  assert.deepEqual(errors, []);
  assert.equal(failed, 0);
} finally {
  await browser.close();
}
