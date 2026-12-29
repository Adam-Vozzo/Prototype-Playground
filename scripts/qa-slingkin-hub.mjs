// Run after node scripts/build-slingkin.mjs. Requires Playwright Chromium.
// Pass --shots to save the intro, map, gates and bonus islands for visual review.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { campaign, journey } from '../src/prototypes/slingkin/course.ts';
import { routes, saveKey } from '../src/prototypes/slingkin/progress.ts';
import { models } from '../src/prototypes/slingkin/wardrobe.ts';
import { bonusIsland, grove } from './slingkin-renderer.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.SLINGKIN_PLAYWRIGHT || 'playwright');
const { chapter } = routes(campaign, journey.length);
const book = journey.map(() => null);
const { plots, course } = grove(book);
const islands = plots.map((_, zone) => bonusIsland(zone, book));
const url = pathToFileURL('slingkin.local/Slingkin.html').href;
const browser = await chromium.launch();

async function settle(page) {
  await page.evaluate(async () => {
    const moving = document.getAnimations().filter(a => a.effect.getComputedTiming().endTime < 1000);
    await Promise.allSettled(moving.map(a => a.finished));
  });
}

// Include the physical space over each arch. A successful programmatic
// click could miss an obstruction.
async function checkTargets(targets, key, expected) {
  await settle(targets.page());
  const { ids, issues } = await targets.evaluateAll((buttons, key) => {
    const issues = [], ids = [], bounds = [];
    if (key === 'course') {
      for (const el of document.querySelectorAll('.sk-hub-head, .sk-hub-foot')) {
        bounds.push([el.className, el.getBoundingClientRect()]);
      }
    }
    for (const b of buttons) {
      const id = key in b.dataset ? +b.dataset[key] : b.getAttribute('aria-label');
      if (typeof id === 'number') ids.push(id);
      // Gate nameplates can extend beyond the voxel hitboxes.
      const labels = key === 'course' ? [...b.querySelectorAll(':scope > span')].filter(n => n.checkVisibility()) : [];
      if (key === 'course' && !labels.length && !b.matches('.sk-numbers-only [data-course]'))
        issues.push([id, 'missing gate nameplate']);
      for (const node of [b, ...labels]) {
        const r = node.getBoundingClientRect();
        if (b.disabled || r.width < 1 || r.height < 1 || r.left < -.5 || r.right > innerWidth + .5 ||
          r.top < -.5 || r.bottom > innerHeight + .5) issues.push([id, 'offscreen or disabled', r.toJSON()]);
        if (node !== b && node.scrollWidth > node.clientWidth + 1)
          issues.push([id, 'label overflows', node.innerText, node.scrollWidth - node.clientWidth]);
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        if (!b.contains(hit)) issues.push([id, 'centre blocked by', hit?.outerHTML.slice(0, 95)]);
        for (const [other, t] of bounds) {
          const x = Math.min(t.right, r.right) - Math.max(t.left, r.left);
          const y = Math.min(t.bottom, r.bottom) - Math.max(t.top, r.top);
          if (id !== other && x > .5 && y > .5) issues.push([id, 'overlaps', other, x, y]);
        }
        bounds.push([id, r]);
      }
    }
    return { ids, issues };
  }, key);
  assert.deepEqual(ids.sort((a, b) => a - b), expected, key + ' targets');
  assert.deepEqual(issues, [], key + ' hit areas');
}

async function run(width, height, touch, reduced) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: touch, hasTouch: touch,
    reducedMotion: reduced ? 'reduce' : 'no-preference' });
  page.setDefaultTimeout(4500);
  const size = width + 'x' + height;
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  const shot = async name => {
    if (name !== 'failure' && !process.argv.includes('--shots')) return;
    if (name !== 'failure') await settle(page);
    await page.screenshot({ path: 'slingkin.local/hub-' + size + '-' + name + '.png' });
  };
  const press = target => touch ? target.tap() : target.click();
  const button = name => page.getByRole('button', { name, exact: true });
  const panel = name => page.locator(`dialog[open][data-panel="${name}"]`);
  const hub = page.locator('canvas.sk-view[data-orchard="true"][data-state="ready"]');
  const gate = id => page.locator(`button[data-course="${id}"]:visible`);
  async function checkGates(story) {
    await button('Bonus portal').waitFor();
    assert.equal(await button('Bonus levels').count(), 0);
    await checkTargets(page.locator('button[data-course]:visible, button.sk-bonus-portal:visible'), 'course', story);
  }
  // Project the voxel openings independently of their button coordinates.
  async function openings(doors, height = 1.05) {
    return hub.evaluate((c, { doors, height }) => {
      const { player, feet, angle, scale, tilt } = c.dataset;
      const [px, py] = player.split(',').map(Number);
      const [fx, fy, fz] = feet.split(',').map(Number);
      return doors.map(door => {
        const dx = door.x - fx, dz = door.z - fz, lift = Math.sqrt(1 - tilt ** 2);
        const right = dx * Math.cos(angle) - dz * Math.sin(angle);
        const forward = dx * Math.sin(angle) + dz * Math.cos(angle);
        const x = px + right * scale * c.clientWidth / c.width;
        const y = py + (forward * tilt + .54 - (door.y + height - fy) * lift) * scale * c.clientHeight / c.height;
        const target = document.elementFromPoint(x, y)?.closest('button');
        return { x, y, hit: target?.dataset.course ?? target?.getAttribute('aria-label') };
      });
    }, { doors, height });
  }
  async function tapDoor(door, expected, height) {
    const [{ x, y, hit }] = await openings([door], height);
    if (expected !== undefined) assert.equal(hit, String(expected), 'Wrong target over the voxel door');
    if (touch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  }
  async function checkIsland(zone, saved = false) {
    if (!saved) await checkArrival(zone, true);
    await page.locator(`.sk-hub[data-island="true"][data-zone="${zone}"]`).waitFor();
    assert.equal(await page.locator('dialog[open]').count(), 0, 'An island must be playable');
    await button('Return to Orchard').waitFor();
    const ids = chapter(zone, true);
    assert.equal(ids.length, 12);
    await checkTargets(page.locator('.sk-hub button[data-course]:visible, .sk-hub button[aria-label="Return to Orchard"]:visible'), 'course', ids);
    if (!saved) {
      const { gates, home } = islands[zone];
      const doors = await openings([...gates, home]);
      assert.deepEqual(doors.map(d => d.hit), [...ids.map(String), 'Return to Orchard'], 'Island door alignment');
    }
  }
  const grip = () => hub.evaluate(c => {
    const [x, y] = c.dataset.player.split(',').map(Number);
    const r = .4 * c.clientWidth / c.width * +c.dataset.scale;
    return [[x, y], [x - r, y], [x + r, y], [x, y - r]];
  });
  async function checkGrip(points) {
    const blocked = await page.evaluate(points => points.filter(([x, y]) =>
      !document.elementFromPoint(x, y)?.matches('canvas.sk-view')), points);
    assert.deepEqual(blocked, [], 'Gate labels cover the sprout');
  }
  async function fling(target, expected) {
    const d = await hub.evaluate(c => ({ ...c.dataset }));
    const [x, y] = d.player.split(',').map(Number);
    const [fx, , fz] = d.feet.split(',').map(Number);
    const dx = target.x - fx, dz = target.z - fz;
    const a = +d.angle + Math.atan2(dz, dx);
    const vx = Math.cos(a), vy = Math.sin(a) * d.tilt;
    const length = d.pull * Math.hypot(dx, dz) / ((expected === undefined ? 10 : 7.8) * Math.hypot(vx, vy));
    const to = { x: x - vx * length, y: y - vy * length };
    async function checkAim() {
      await page.locator('canvas.sk-view[data-orchard="true"][data-state="aim"]').waitFor();
      if (expected !== undefined) assert.equal(await page.locator('.sk-gate-aim:visible').innerText(),
        typeof expected === 'string' ? expected : journey[expected].name);
    }
    if (touch) {
      const cdp = await page.context().newCDPSession(page);
      const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
      await send('touchStart', { x, y });
      await send('touchMove', to);
      await checkAim();
      // Give the virtual finger time to hold aim. Chromium can consume the
      // next tap as a fling cancel after a single, instantaneous touchMove.
      await page.waitForTimeout(160);
      await send('touchEnd');
      await cdp.detach();
    } else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(to.x, to.y);
      await checkAim();
      await page.mouse.up();
    }
    await page.locator('canvas.sk-view[data-orchard="true"][data-state="flight"]').waitFor();
    return d.feet;
  }
  async function checkArrival(zone, island = false) {
    await hub.waitFor();
    const { x, z } = island ? islands[zone].arrival : zone < 0 ? course.stops[0] : plots[zone].arrival;
    await page.waitForFunction(([x, z, island]) => {
      const d = document.querySelector('canvas.sk-view').dataset;
      const [a, , b] = d.feet.split(',').map(Number);
      return (d.island === 'true') === island && Math.hypot(a - x, b - z) < .05;
    }, [x, z, island]);
    assert.equal(await page.locator('dialog[open]').count(), 0);
  }
  async function courseAndBack(id, zone) {
    await page.locator(`canvas.sk-view[data-orchard="false"][data-state="ready"][data-level="${id}"]`).waitFor();
    const island = chapter(zone, true).includes(id);
    await press(button(island ? 'Bonus island' : 'Orchard'));
    await checkArrival(zone, island);
  }
  let zone = -1, launches = 0, bonusLaunches = 0;
  try {
    await page.goto(url + '?test');
    await page.evaluate(() => document.fonts.ready);
    const intro = panel('intro');
    await intro.waitFor();
    assert.equal(await intro.locator('[data-course], [data-zone]').count(), 0);
    assert.equal(await button('Explore Orchard').count(), 0);
    await shot('intro');
    await press(intro.locator('.sk-primary'));
    await checkArrival(0);
    assert.equal(await button('Explore Orchard').count(), 0);
    await shot('entry');
    const groveGrip = await grip();
    let islandGrip;
    // Wider views expose the next grove. Its dim gate should take the
    // player to the new grove without accidentally starting a course.
    if (width > height) {
      await tapDoor(plots[1].gates[0], undefined, .9);
      await checkArrival(1);
    }
    await press(button('Orchard map'));
    await press(button('Mother tree'));
    await checkArrival(-1);
    assert.equal(await button('Bonus portal').count(), 0);
    await shot('plaza');
    await press(button('Previous grove'));
    await checkArrival(plots.length - 1);
    await press(button('Next grove'));
    await checkArrival(0);

    for (zone = 0; zone < plots.length; zone++) {
      const story = chapter(zone), bonus = chapter(zone, true);
      await press(button('Orchard map'));
      const map = panel('travel');
      await map.waitFor();
      assert.equal(await map.locator('[data-course]').count(), 0, 'The map should only travel');
      if (!zone) {
        await checkTargets(map.locator('button[data-zone]:not([data-zone="-1"])'), 'zone', plots.map((_, i) => i));
        await shot('map');
      }
      await press(map.locator(`button[data-zone="${zone}"]`));
      await checkArrival(zone);
      await gate(story.at(-1)).waitFor();
      await checkGates(story);
      if (zone === 0 || zone === 11) await shot('zone-' + (zone + 1));
      await tapDoor(plots[zone].bonus, 'Bonus portal');
      await checkIsland(zone);
      if (!zone) {
        islandGrip = await grip();
        await shot('island');
      }
      await checkGrip(islandGrip);
      await tapDoor(islands[zone].home, 'Return to Orchard');
      await checkArrival(zone);
      // Exercise every launch in the compact layout. Rotate through all four
      // gate positions in the other layouts, which have full transitions.
      for (const id of reduced ? story : [story[zone % story.length]]) {
        await press(gate(id));
        await courseAndBack(id, zone);
        launches++;
      }
      await press(button('Bonus portal'));
      await checkArrival(zone, true);
      // Try every position on the compact screen and rotate through all
      // twelve positions elsewhere. A course exit returns to this island.
      for (const id of reduced && !zone ? bonus : [bonus[zone % bonus.length]]) {
        await tapDoor(islands[zone].gates[bonus.indexOf(id)], id);
        await courseAndBack(id, zone);
        bonusLaunches++;
      }
      // On the first visit, travel straight from the island via the map
      // at the start of the next iteration. Escape should restore the grove.
      if (zone) {
        await page.keyboard.press('Escape');
        await checkArrival(zone);
      }
    }

    // Travel on foot, then use shortcuts to enter a different grove.
    const { x, z } = plots.at(-1).arrival;
    const ratio = 1 - 2.6 / Math.hypot(x, z);
    const start = await fling({ x: x * ratio, z: z * ratio });
    await hub.waitFor();
    assert.notEqual(await hub.evaluate(c => c.dataset.feet), start);
    await page.keyboard.press('PageUp');
    await checkArrival(plots.length - 2);
    await page.keyboard.press('PageDown');
    await checkArrival(plots.length - 1);
    await page.keyboard.press('m');
    await panel('travel').waitFor();
    await page.keyboard.press('Escape');
    await checkArrival(plots.length - 1);
    for (const [i, id] of chapter(plots.length - 1).entries()) {
      await page.keyboard.press(String(i + 1));
      await courseAndBack(id, plots.length - 1);
    }
    // Sling from the grove to its island, through a nearby level gate,
    // and back to the grove through the physical return portal.
    zone = plots.length - 1;
    await fling(plots[zone].bonus, 'Bonus island');
    await checkIsland(zone);
    const { arrival } = islands[zone];
    const leave = await fling({ x: arrival.x + 1.8, z: arrival.z - 1.8 });
    await hub.waitFor();
    const after = await hub.evaluate(c => ({ ...c.dataset }));
    assert.equal(after.island, 'true');
    assert.notEqual(after.feet, leave, 'Island paths must allow free movement');
    await page.keyboard.press('r');
    await checkArrival(zone, true);
    await page.keyboard.press('PageDown');
    await checkIsland(0);
    await page.keyboard.press('PageUp');
    await checkIsland(zone);
    const nearby = chapter(zone, true)[7];
    await fling(islands[zone].gates[7], nearby);
    await courseAndBack(nearby, zone);
    bonusLaunches++;
    await fling(islands[zone].home, 'Orchard');
    await checkArrival(zone);
    await page.keyboard.press('PageUp');
    await checkArrival(plots.length - 2);
    await page.keyboard.press('PageDown');
    await checkArrival(plots.length - 1);
    // Landing on a gate must launch the same course as pressing its label.
    const target = chapter(plots.length - 1)[1];
    await fling(plots.at(-1).gates[1], target);
    await page.locator(`canvas.sk-view[data-orchard="false"][data-state="ready"][data-level="${target}"]`).waitFor();

    // Real saves add badges to the gates. Keep the launch area clear even
    // after collecting every gem, friend and fruit. Each page has isolated storage.
    await page.addInitScript(([key, state]) => localStorage.setItem(key, JSON.stringify(state)), [saveKey, {
      level: 0, unlocked: models.map((_, i) => i),
      book: journey.map(c => ({ shots: c.par, gems: 3, rescued: true, fruit: true })),
    }]);
    await page.goto(url);
    await press(intro.locator('.sk-primary'));
    await gate(chapter(0)[0]).locator('i:visible, small:visible').first().waitFor();
    await shot('completed');
    await checkGates(chapter(0));
    await checkGrip(groveGrip);
    await press(button('Bonus portal'));
    await checkIsland(0, true);
    assert.equal(await page.locator('.sk-hub .sk-portal i:visible').count(), 0, 'Island residents already mark rescued friends');
    await checkGrip(islandGrip);
    await shot('island-completed');
    await press(button('Return to Orchard'));
    await checkGates(chapter(0));
    assert.deepEqual(errors, []);
    console.log('Passed', { size, touch, reduced, zones: plots.length, gates: campaign.length, launches, bonusLaunches });
  } catch (error) {
    console.error({ size, zone, errors }, error.message);
    await shot('failure');
    throw error;
  } finally { await page.close(); }
}

try {
  const checks = await Promise.allSettled([
    run(1200, 720, false, false),
    run(390, 844, true, false),
    run(320, 568, true, true),
    run(640, 320, true, false),
  ]);
  const failed = checks.filter(result => result.status === 'rejected');
  if (failed.length) throw new AggregateError(failed.map(result => result.reason), 'Hub checks failed');
} finally { await browser.close(); }
