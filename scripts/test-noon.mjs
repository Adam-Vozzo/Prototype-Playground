/**
 * Walks "Noon Is a Place" in a real browser and checks that it can be finished:
 * every moment has somewhere to stand, standing there finds it, midnight goes
 * to the right days, tomorrow is made of today's walk, and the end is reachable.
 *
 *   npx vite --port 5173 &   node scripts/test-noon.mjs
 *
 * Needs Playwright with Chromium. PORT changes the port; ONLY=well,dial, ONLY=walk, ONLY=odd or ONLY=traps runs a part.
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

/**
 * Which day each is found in, and how. `stand` is places to wait in, [x, z, seconds];
 * `walk` is a way to go on foot. Without either, the solver's own spots are tried.
 */
const MOMENTS = {
  midnight: { day: 1 }, voice: { day: 1, stand: [[220, -145.5, 40]] }, far: { day: 2 }, sleeper: { day: 1 },
  orchard: { day: 1, first: ['seed', 0] }, stair: { day: 0 }, dial: { day: 1, walk: [[1200, -26], [1200, -60]] },
  vase: { day: 1, walk: [[1385, -150], [1361.6, -150]] }, parts: { day: 1, stand: [[1520, 190, 6]] },
  well: { day: 1 }, spire: { day: 1 }, crowd: { day: 1, stand: [[2074, 120, 9]] }, theatre: { day: 1 },
};

/** Try to find one: as told, or by standing in the spots the solver offers until one works. */
const find = (page, id, how) => page.evaluate(async ([id, { day, stand, walk, first }]) => {
  const N = window.__noon, p = N.player, has = (q) => N.save.found.some((f) => f.id === q) || N.save.flags.includes(q);
  const rest = () => new Promise((r) => setTimeout(r, 0));
  const spots = async (q) => {
    const all = N.world.solve(q, 70, 1), n = Math.min(all.length, 40);
    for (let i = 0; i < n && !has(q); i++) {
      const s = all[Math.floor((i * all.length) / n)];
      p.put(s.x, s.z, 0);
      N.tick(45);
      if (has(q)) return { spots: all.length, at: [Math.round(s.x), Math.round(s.z)], on: s.on };
    }
    return { spots: all.length, at: null };
  };
  const spec = N.places.find((q) => q.id === id);
  if (!spec) return { missing: true };
  if (first) {
    await N.go(first[1], spec.x, spec.z + 20);
    const r = await spots(first[0]);
    if (!r.at) return { ...r, at: null, stuckOn: first[0] };
  }
  await N.go(day, spec.x, spec.z + 20);
  for (const [x, z, s] of stand ?? []) {
    p.put(x, z, 0);
    for (let i = 0; i < s * 4 && !has(id); i++) {
      N.tick(15);
      await rest();
    }
    if (has(id)) return { at: [x, z], waited: true };
  }
  if (Array.isArray(walk)) {
    p.put(...walk[0]);
    for (const [x, z] of walk.slice(1)) for (let i = 0; i < 1200 && Math.hypot(x - p.x, z - p.z) > 0.3 && !has(id); i++) {
      p.yaw = Math.atan2(p.x - x, p.z - z);
      p.drive.y = 1;
      N.tick(1);
    }
    p.drive.y = 0;
    N.tick(40);
    return { at: has(id) ? [Math.round(p.x), Math.round(p.z)] : null, walked: true };
  }
  return spots(id);
}, [id, how]);

const groups = [[], [], []];
Object.keys(MOMENTS).filter((id) => !process.env.ONLY || process.env.ONLY.split(',').includes(id)).forEach((id, i) => groups[i % 3].push(id));
const results = {};
const tests = groups.map((ids) => async () => {
  // A full walk of today, so that tomorrow has everything in it.
  const page = await open(saved({ seen: ids.map((id) => `1:${id}`), walks: [[], [[4, -300, 420, -300, 800, 0, 2390, 0]], [], []] }));
  for (const id of ids) {
    results[id] = await find(page, id, MOMENTS[id]);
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

if (!process.env.ONLY || process.env.ONLY.split(',').includes('odd')) tests.push(async () => {
  const all = Object.keys(MOMENTS).map((id) => ({ id, at: 1, x: 1200, y: 60, z: 0 }));
  const page = await open(saved({ found: all.filter((f) => f.id !== 'dial') }));
  const run = (fn, arg) => page.evaluate(fn, arg);
  // Through the Other Half, and back.
  for (const [x, z, to] of [[315, 222, 1515], [1515, 22, 315]]) {
    const at = await run(async ([x, z]) => {
      const N = window.__noon, p = N.player;
      await N.go(1, x, z + 20);
      p.yaw = 0;
      p.drive.y = 1;
      for (let i = 0; i < 400 && Math.abs(p.x - x) < 300; i++) N.tick(1);
      p.drive.y = 0;
      return [p.x, p.y];
    }, [x, z]);
    assert.ok(Math.abs(at[0] - to) < 20 && Number.isFinite(at[1]), `the door at ${x} leads to ${to} (came out at ${at})`);
  }
  // Up the Long Way Up, to where today can be seen whole; and off the side of it, which must not be the end of you.
  const up = await run(async () => {
    const N = window.__noon, p = N.player;
    await N.go(1, 1905, 368);
    p.drive.y = 1;
    p.drive.run = true;
    for (let i = 0; i < 300; i += 4) {
      const x = 1905 + (Math.sin((i / 300) * 5.2) * 26 * i) / 300, z = 374 + i * 0.95;
      for (let n = 0; n < 200 && Math.hypot(x - p.x, z - p.z) > 0.6; n++) {
        p.yaw = Math.atan2(p.x - x, p.z - z);
        N.tick(1);
      }
    }
    const top = p.y, high = N.U.uHigh.value;
    p.yaw = Math.PI / 2;
    N.tick(400);
    p.drive.y = 0;
    p.drive.run = false;
    N.tick(120);
    return { top, high, after: p.y };
  });
  assert.ok(up.top > 140 && up.high > 0.95, `the Long Way Up goes up (${up.top.toFixed(0)} m)`);
  assert.ok(up.after > 100, `falling off it puts you back on it (${up.after.toFixed(0)} m)`);
  // The thirteenth moment starts the sun, and walking west holds it still.
  const sun = await run(async () => {
    const N = window.__noon, p = N.player, hour = () => N.U.uHour.value;
    await N.go(1, 1200, -26);
    N.tick(60);
    const before = hour();
    p.yaw = 0;
    p.drive.y = 1;
    for (let i = 0; i < 600 && p.z > -60; i++) N.tick(1);
    p.drive.y = 0;
    const found = N.save.found.length;
    await N.go(1, 1500, 330);
    N.tick(60 * 60);
    const later = hour() - 15;
    p.yaw = Math.PI / 2;
    p.drive.y = 1;
    N.tick(60);
    const from = hour();
    N.tick(60 * 20);
    p.drive.y = 0;
    return { before, found, later, drift: hour() - from };
  });
  assert.ok(Math.abs(sun.before - 12) < 0.1, 'the sun is still until everything is found');
  assert.equal(sun.found, 13);
  assert.ok(sun.later > 2, `then it moves (${sun.later.toFixed(2)} hours in a minute)`);
  assert.ok(Math.abs(sun.drift) < 0.1, `and walking west keeps the light (${sun.drift.toFixed(2)})`);
  results.odd = { at: true, top: Math.round(up.top), hoursInAMinute: +sun.later.toFixed(2), driftWalkingWest: +sun.drift.toFixed(3) };
  await page.close();
});

if (!process.env.ONLY || process.env.ONLY.split(',').includes('traps')) tests.push(async () => {
  const all = Object.keys(MOMENTS).map((id) => ({ id, at: 1, x: 1200, y: 60, z: 0 }));
  const page = await open(saved({ found: all }));
  // Something touched yesterday, then over midnight or back by the map: today must still be there.
  for (const [flag, how] of [['boat', 'walk'], ['buoy', 'map'], ['egg', 'map'], ['seed', 'walk']]) {
    const at = await page.evaluate(async ([flag, how]) => {
      const N = window.__noon, p = N.player;
      await N.go(0, 2392, 100, -Math.PI / 2);
      N.save.flags.push(flag);
      N.world.stale();
      N.tick(3);
      if (how === 'map') await N.go(1, 300, 100);
      p.drive.y = 1;
      for (let i = 0; i < 400 && N.world.day === 0; i++) N.tick(1);
      p.drive.y = 0;
      for (let i = 0; i < 300 && (N.world.busy() || i < 10); i++) {
        N.tick(2);
        await new Promise((r) => setTimeout(r, 5));
      }
      return { day: N.world.day, y: p.y, curl: N.U.uCurl.value, far: N.U.uFar.value };
    }, [flag, how]);
    assert.equal(at.day, 1);
    assert.ok(Number.isFinite(at.y + at.curl + at.far), `today survives "${flag}" (${JSON.stringify(at)})`);
  }
  // Come back to a pit that is full of night, and wait for the morning: one fall, not one after another.
  const falls = await page.evaluate(async () => {
    const N = window.__noon, p = N.player;
    N.save.shift = (21 - 15.6 + 24) % 24;
    await N.go(1, 1560, -250);
    const over = !!N.world.land.inPit(p.x, p.z);
    let n = 0, was = false;
    for (let i = 0; i < 60 * 220; i++) {
      N.tick(1);
      if (p.caught > 0 && !was) n++;
      was = p.caught > 0;
      if (i % 600 === 0) await new Promise((r) => setTimeout(r, 0));
    }
    return { over, n, on: p.on };
  });
  assert.ok(falls.over, 'the arcade trench is a pit');
  assert.ok(falls.n === 1 && falls.on !== 'air', `the night floor lets you down once (${JSON.stringify(falls)})`);
  results.traps = { at: true, ...falls };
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
