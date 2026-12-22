/**
 * Walks "Noon Is a Place" in a real browser and checks that it can be finished:
 * every moment has somewhere to stand, standing there finds it, midnight goes
 * to the right days, tomorrow is made of today's walk, and the end is reachable.
 *
 *   npx vite --port 5173 &   node scripts/test-noon.mjs
 *
 * Needs Playwright with Chromium. PORT changes the port; ONLY=well,dial or ONLY=walk runs a part.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const url = `http://localhost:${process.env.PORT || 5173}/?debug&manual#/noon`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];

async function open(save) {
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript((s) => s && !localStorage.getItem('noon:save') && localStorage.setItem('noon:save', JSON.stringify(s)), save);
  // No hot reloads in the middle of a walk.
  await page.addInitScript(() => (window.WebSocket = class { addEventListener() {} removeEventListener() {} send() {} close() {} }));
  await page.goto(url);
  await page.waitForFunction(() => window.__noon, null, { timeout: 60000 });
  return page;
}
const saved = (more = {}) => ({ v: 2, day: 1, x: 1192, z: 48, yaw: 0, found: [], flags: [], seen: [], walks: [[], [], [], []], metres: 10, far: 1, ended: false, ...more });

/** Which day each is found in, and the switches that have to be thrown first. */
const MOMENTS = {
  midnight: [1], voice: [1], far: [2], sleeper: [1], orchard: [1, 'orchard-seed'], stair: [0], dial: [1],
  vase: [1], parts: [1], well: [1], spire: [1], crowd: [1], theatre: [1],
};

/** Stand in each spot the solver offers, best-supported first, until one of them works. */
const find = (page, id, day) => page.evaluate(async ([id, day]) => {
  const N = window.__noon, spec = N.places.find((p) => p.id === id);
  if (!spec) return { missing: true };
  await N.go(day, spec.x, spec.z + 20);
  const spots = N.world.solve(id, 70, 1);
  for (let i = 0; i < Math.min(spots.length, 40); i++) {
    const s = spots[Math.floor((i * spots.length) / Math.min(spots.length, 40))];
    N.player.put(s.x, s.z, 0);
    N.tick(45);
    if (N.save.found.some((f) => f.id === id)) return { spots: spots.length, at: [s.x, s.z], on: s.on };
  }
  return { spots: spots.length, at: null };
}, [id, day]);

const groups = [[], [], []];
Object.keys(MOMENTS).filter((id) => !process.env.ONLY || process.env.ONLY.split(',').includes(id)).forEach((id, i) => groups[i % 3].push(id));
const results = {};
const tests = groups.map((ids) => async () => {
  // A full walk of today, so that tomorrow has everything in it.
  const page = await open(saved({ seen: ids.map((id) => `1:${id}`), walks: [[], [[4, -300, 420, -300, 800, 0, 2390, 0]], [], []] }));
  for (const id of ids) {
    const [day, ...flags] = MOMENTS[id];
    if (flags.length) await page.evaluate((f) => f.forEach((x) => window.__noon.world.setFlag(x)), flags);
    results[id] = await find(page, id, day);
  }
  await page.close();
});

if (!process.env.ONLY || process.env.ONLY === 'walk') tests.push(async () => {
  const page = await open(saved());
  const walk = (x, z) => page.evaluate(async ([x, z]) => {
    const { player: p, tick, world } = window.__noon, day = world.day;
    for (let n = 0; n < 9000 && Math.hypot(x - p.x, z - p.z) > 1 && world.day === day; n++) {
      p.yaw = Math.atan2(p.x - x, p.z - z);
      p.drive.y = 1;
      p.drive.run = true;
      tick(1, 1 / 30);
      if (n % 60 === 0) await new Promise((r) => setTimeout(r, 0));
    }
    p.drive.y = 0;
    for (let i = 0; i < 40 && (world.busy() || i < 12); i++) {
      tick(5);
      await new Promise((r) => setTimeout(r, 30));
    }
    return { x: p.x, z: p.z, y: p.y, on: p.on, day: world.day };
  }, [x, z]);

  await page.evaluate(() => window.__noon.go(1, 30, 330, 1.57));
  let p = await walk(-40, 330);
  assert.equal(p.day, 0, 'west through midnight is yesterday');
  assert.equal(p.on, 'sea', 'yesterday is walked on its skin');
  p = await walk(2440, 330);
  assert.equal(p.day, 1, 'east out of yesterday is today');
  await walk(200, 330);
  // Along the south edge, the whole day, clear of the furniture.
  p = await walk(2380, 330);
  assert.ok(p.x > 2370, `the day can be walked end to end (stopped at ${p.x.toFixed(0)}, ${p.z.toFixed(0)})`);
  p = await walk(2440, 330);
  assert.equal(p.day, 2, 'east out of today is tomorrow');
  const kept = await page.evaluate(() => [window.__noon.world.land.kept(700, 330), window.__noon.world.land.kept(700, -100)]);
  assert.ok(kept[0] > 0.5 && kept[1] < 0.5, 'tomorrow is made of what was walked');
  p = await walk(2380, 330);
  assert.ok(p.x > 2370, `tomorrow can be walked where today was (stopped at ${p.x.toFixed(0)}, ${p.z.toFixed(0)})`);
  p = await walk(2440, 330);
  assert.equal(p.day, 3, 'east out of tomorrow is the day after');
  await page.close();
});

const settled = await Promise.allSettled(tests.map((t) => t()));
await browser.close();
let bad = 0;
for (const [id, r] of Object.entries(results)) {
  const ok = !!r?.at;
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', id.padEnd(9), JSON.stringify(r));
}
for (const s of settled) if (s.status === 'rejected') {
  bad++;
  console.log('FAIL', s.reason.message);
}
for (const e of new Set(errors)) {
  bad++;
  console.log('FAIL page error:', e.slice(0, 400));
}
console.log(bad ? `${bad} failed` : 'All of it can be walked.');
process.exit(bad ? 1 : 0);
