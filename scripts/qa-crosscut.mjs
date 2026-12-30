// node scripts/build-crosscut.mjs && node scripts/qa-crosscut.mjs [Studio Play URL]
// Use --candidate on both commands to check an unpublished revision.
// Control the browser clock, never the combat state. All moves use the real bindings.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const candidate = process.argv.includes('--candidate');
const root = candidate ? 'crosscut.local/candidate' : 'crosscut.local';
const folder = root + '/qa';
const game = mode => pathToFileURL(`${root}/${mode}/index.html`).href + '?at=fight&seed=7';
const url = process.argv[2] && !candidate ? process.argv[2] : game('test');
const errors = [];
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ args: ['--mute-audio'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(3500);
  await page.clock.install({ time: new Date(0) });
  await page.clock.pauseAt(new Date(1000));
  const advance = ms => page.clock.runFor(ms);
  const state = () => page.evaluate(() => window.crosscut.snapshot());
  const press = key => page.keyboard.press(key);
  const capture = name => page.screenshot({ path: `${folder}/${name}.png` });
  async function firstRound(seed = 7) {
    const target = new URL(url);
    target.searchParams.set('seed', seed);
    await page.goto(target.href);
    await advance(100);
    assert.equal((await state()).seed, seed);
  }
  async function aim(x, y, move = false) {
    const p = await page.evaluate(([x, y]) => window.crosscut.screen(x, y), [x, y]);
    const { width, height } = page.viewportSize();
    assert.ok(p.x >= 0 && p.x < width && p.y >= 0 && p.y < height,
      'Aim must be inside the viewport ' + JSON.stringify({ x, y, screen: p, width, height }));
    await page.mouse.move(p.x, p.y);
    if (move) await page.mouse.click(p.x, p.y, { button: 'right' });
  }
  async function retry() {
    const { round } = await state();
    await press('Space');
    await advance(50);
    const next = await state();
    assert.equal(next.round, round + 1);
    assert.equal(next.phase, 'ready');
    assert.equal(next.player.kills, 0);
    assert.equal(next.projectiles.length, 0);
  }

  await page.goto(url);
  await advance(1300);
  assert.deepEqual(errors, []);
  const start = await state();
  assert.equal(start.phase, 'ready');
  assert.equal(start.time, 0);
  assert.equal(start.seed, Number(new URL(url).searchParams.get('seed')));
  assert.equal(start.opponents.length, 1);
  const { player: here, arena } = start;
  const [warden] = start.opponents;
  assert.equal(warden.id, 'warden');
  const missile = (s, kind) => s.projectiles.find(x => x.owner === 'player' && x.kind === kind);
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  assert.ok(arena.width >= 2800, 'Allow several blink lengths of space');
  const build = await page.evaluate(() => window.tuning.build);
  assert.ok(build && (await page.title()).includes(build));
  assert.equal(await page.locator('.cc-build,.cc-title,.cc-tally,.cc-move').count(), 0);
  const slots = page.locator('.cc-slot');
  assert.equal(await slots.count(), 5);
  assert.deepEqual(await slots.evaluateAll(nodes => nodes.map(n => n.getAttribute('aria-keyshortcuts'))), [...'qwedf']);
  for (const button of await slots.all()) {
    assert.ok(await button.locator('svg').isVisible());
    assert.ok(await button.getAttribute('aria-label'));
  }
  async function checkFloor(width, height) {
    await page.setViewportSize({ width, height });
    // ResizeObserver runs on the browser's rendering clock, outside page.clock.
    await page.waitForFunction(() => {
      const { camera } = window.crosscut.snapshot();
      return innerWidth === camera.width && innerHeight === camera.height;
    }, null, { polling: 20 });
    await advance(65);
    const box = await page.locator('.cc-field > canvas').boundingBox();
    assert.deepEqual(box, { x: 0, y: 0, width, height });
    const { arena, opponents } = await state();
    assert.equal(opponents.length, 1);
    assert.deepEqual(arena, start.arena);
    const bar = await page.locator('.cc-skills').boundingBox();
    assert.ok(bar.y >= height * 0.8 && bar.y + bar.height <= height);
    assert.ok(Math.abs(bar.x + bar.width / 2 - width / 2) <= 2);
  }
  await checkFloor(1440, 900);
  await capture('laptop');
  // A right-click through Wave steers without leaving help over the fight.
  const waveSlot = page.locator('.cc-slot[aria-keyshortcuts="e"]');
  const waveHelp = waveSlot.getByRole('tooltip');
  await page.mouse.move(720, 848);
  await advance(50);
  assert.match(await waveHelp.innerText(), /Fire along a line/);
  assert.ok((await waveHelp.boundingBox()).y < (await waveSlot.boundingBox()).y);
  await page.mouse.click(720, 848, { button: 'right' });
  await advance(1100);
  const steering = await state();
  assert.ok(steering.player.y > here.y + 165 && !steering.player.cast && !steering.armed);
  assert.equal(await page.locator('.cc-tip:visible').count(), 0);
  await capture('steer-over-wave');
  await page.mouse.move(600, 710);
  await page.mouse.move(720, 848);
  await advance(50);
  assert.equal(await waveHelp.innerText(), 'Wave');
  const label = await waveHelp.boundingBox(), icon = await waveSlot.boundingBox();
  assert.ok(label.y >= icon.y && label.y + label.height <= icon.y + icon.height);
  assert.ok(label.x >= icon.x && label.x + label.width <= icon.x + icon.width);
  await capture('live-wave-name');
  await firstRound();
  await checkFloor(1920, 800);
  await capture('wide');
  await checkFloor(1280, 720);
  await capture('entry');
  async function checkMap() {
    const error = await page.evaluate(() => {
      const { camera } = crosscut.snapshot();
      const mid = crosscut.screen(1536, 1536);
      const rect = document.querySelector('.cc-backdrop').getBoundingClientRect();
      const origin = crosscut.screen(-160, -160);
      let worst = Math.max(Math.hypot(origin.x - rect.x, origin.y - rect.y),
        Math.abs(rect.width - 3392 * camera.scale), Math.abs(rect.width - rect.height));
      for (const r of [0, 660, 790, 870, 969, 1220, 1420]) for (let i = 0; i < 16; i++) {
        const dx = r * Math.cos(Math.PI * i / 8), dy = r * Math.sin(Math.PI * i / 8);
        const s = crosscut.screen(1536 + dx, 1536 + dy), p = crosscut.world(s.x, s.y);
        worst = Math.max(worst, Math.abs(s.y - mid.y - dy * camera.scale),
          Math.abs(s.x - mid.x - dx * camera.scale), Math.hypot(p.x - dx - 1536, p.y - dy - 1536));
      }
      return worst;
    });
    assert.ok(error < 0.01, 'Terrain, targeting and both axes must match: ' + error);
  }
  async function checkFraming() {
    const { player, camera } = await state();
    const x = (player.x - camera.left) * camera.scale / camera.width;
    const y = (player.y - camera.top) * camera.scale / camera.height;
    assert.ok(Math.abs(x - 0.5) <= 0.036 && Math.abs(y - 0.48) <= 0.041, 'Player framing ' + [x,y]);
  }
  async function waitOnLanding(ms = 3800) {
    await aim(here.x, here.y, true);
    await advance(ms);
    const { player, opponents: [rival] } = await state();
    assert.ok(distance(player, here) < 1 && rival.visible && !rival.seesPlayer && !rival.lastSeen);
    return rival;
  }
  async function blinkToApproach() {
    const rival = await waitOnLanding(3920);
    await aim(rival.x, rival.y + 85);
    await press('w');
  }
  async function clickRival() {
    const [rival] = (await state()).opponents;
    assert.ok(rival.visible);
    await aim(rival.x, rival.y, true);
  }

  assert.equal(start.visionRadius, 980);
  assert.equal(here.elevation, 1);
  assert.equal(warden.elevation, 1);
  assert.equal(here.x, warden.x);
  assert.ok(here.y > warden.y && distance(here, warden) > 2400);
  assert.ok(!warden.visible && !warden.seesPlayer && !here.lastSeen && !warden.lastSeen);
  await checkMap();
  await checkFraming();
  await aim(here.x, here.y);
  await page.mouse.wheel(0, 1100);
  // The wheel is delivered asynchronously, ahead of the next simulated frame.
  await page.waitForTimeout(50);
  await advance(50);
  assert.ok((await state()).camera.scale < 0.3);
  const overview = (await state()).camera;
  assert.ok(Math.abs((1536 - overview.left) * overview.scale / overview.width - 0.5) < 0.001);
  assert.ok(Math.abs((1536 - overview.top) * overview.scale / overview.height - 0.45) < 0.001);
  await checkMap();
  await capture('overview');
  await aim(warden.x, warden.y);
  await press('f');
  assert.equal((await state()).phase, 'ready');
  assert.ok(!(await state()).player.cast);
  await aim(warden.x, warden.y, true);
  assert.ok(!(await state()).player.target);
  await advance(735);
  const steps = await state();
  assert.ok(steps.player.elevation > 0 && steps.player.elevation < 1);
  await checkMap();
  await capture('stairs');
  await advance(425);
  assert.equal((await state()).player.elevation, 0);
  await press('d');
  const court = await state();
  await checkFloor(1440, 900);
  await checkMap();
  assert.equal(distance(court.player, (await state()).player), 0);
  await aim(here.x, here.y, true);
  await advance(1250);
  assert.equal((await state()).player.elevation, 1);
  await checkFloor(1280, 720);

  // Visibility changes at the trees while the opponent is inside the radius.
  await firstRound();
  await aim(here.x, here.y, true);
  await advance(2865);
  await aim(1060, 2660, true);
  await advance(400);
  const peek = await state();
  assert.ok(peek.player.highSight && peek.opponents[0].visible && !peek.opponents[0].seesPlayer);
  await advance(455);
  const grove = await state();
  const across = grove.opponents[0];
  assert.ok(grove.player.highSight && !across.visible && !across.seesPlayer);
  assert.ok(distance(grove.player, across) < grove.visionRadius);
  await checkMap();
  await checkFraming();
  await capture('grove');
  await aim(across.x, across.y);
  await press('f');
  assert.ok(!(await state()).player.cast);
  assert.equal(await page.locator('.cc-target').count(), 0);
  await advance(145);
  await aim(here.x, here.y, true);
  await advance(400);
  const ambush = await state();
  assert.ok(ambush.opponents[0].visible && !ambush.opponents[0].seesPlayer);
  await aim(ambush.opponents[0].x, ambush.opponents[0].y);
  await press('e');
  await advance(450);
  assert.equal((await state()).phase, 'won');
  await capture('return');
  await firstRound();
  await aim(1536, 2100, true);
  await advance(900);
  await checkFraming();
  await aim(1536, 1770, true);
  await advance(620);
  assert.ok(!(await state()).opponents[0].visible);
  await advance(140);
  const opening = await state();
  assert.ok(opening.opponents[0].visible && opening.opponents[0].seesPlayer);
  await checkMap();
  await checkFraming();
  await advance(245);
  const incoming = (await state()).opponents[0];
  const opponentScreen = await page.evaluate(({x,y}) => crosscut.screen(x,y), incoming);
  assert.ok(opponentScreen.y > 66 * opening.camera.scale, 'See the rival at the start of the Wave');
  await capture('contact');

  // Clicking an aimed icon selects it. Its cast starts on the arena click.
  const clickSkill = key => page.locator(`.cc-slot[aria-keyshortcuts="${key}"]`).click();
  for (const key of ['w', 'e', 'f']) {
    await firstRound();
    const target = key === 'f' ? await waitOnLanding() : {x: here.x, y: here.y - 600};
    await clickSkill(key);
    await advance(35);
    assert.equal((await state()).armed, key);
    assert.equal((await state()).phase, key === 'f' ? 'fight' : 'ready');
    await press('s');
    await advance(35);
    assert.ok(!(await state()).armed);
    await clickSkill(key);
    const at = await page.evaluate(({x,y}) => window.crosscut.screen(x,y), target);
    await page.mouse.click(at.x, at.y);
    await advance(245);
    const result = await state();
    assert.ok(!result.armed && result.player.cooldowns[key] > 0);
  }
  await firstRound();
  await clickSkill('q');
  await advance(50);
  assert.ok((await state()).player.guard > 0);
  await firstRound();

  // Turning takes time before a move. Once aligned the hero runs at 460 units/s.
  await aim(860, here.y, true);
  await advance(10);
  const turning = (await state()).player;
  assert.ok(distance(turning, here) < 2);
  await advance(285);
  const runner = (await state()).player;
  assert.ok(here.x - runner.x > 110 && here.x - runner.x < 135);
  assert.ok(Math.cos(runner.facing) < -0.98);
  await capture('run');
  await press('s');
  await advance(80);
  const still = (await state()).player;
  assert.equal(still.goal, null);
  await advance(170);
  assert.equal(distance(still, (await state()).player), 0);

  // Nothing can be cast from Stone. Leaving by an explicit order still costs D.
  await firstRound();
  await page.locator('.cc-slot[aria-keyshortcuts="d"]').click();
  await advance(100);
  const stone = (await state()).player;
  assert.ok(stone.stone > 5.8 && stone.cooldowns.d > 11.8);
  await aim(here.x, here.y - 600);
  for (const key of ['q', 'w', 'e', 'f']) await press(key);
  await advance(1100);
  const safe = (await state()).player;
  assert.ok(safe.stone > 4.7 && safe.alive && !safe.guard && !safe.cast);
  assert.equal(distance(safe, here), 0);
  for (const key of ['q', 'w', 'e', 'f']) assert.equal(safe.cooldowns[key], 0);
  await capture('stone');
  await aim(860, here.y, true);
  await advance(180);
  const freed = (await state()).player;
  assert.equal(freed.stone, 0);
  assert.ok(freed.x < here.x - 40 && freed.cooldowns.d > 10);

  await firstRound();
  await press('d');
  await advance(5900);
  assert.ok((await state()).player.stone > 0);
  await advance(160);
  assert.equal((await state()).player.stone, 0);

  // Queue two moves during a wave. It fires along the original line and only
  // the latest destination is used. S pauses a drag even as the pointer moves.
  await firstRound();
  await aim(850, here.y);
  await press('e');
  await advance(40);
  await aim(here.x, here.y - 395);
  await page.mouse.down({ button: 'right' });
  await aim(here.x + 370, here.y);
  await advance(50);
  const queued = await state();
  assert.equal(queued.player.cast?.kind, 'wave');
  assert.ok(distance(queued.queuedMove, { x: here.x + 370, y: here.y }) < 1);
  assert.equal(distance(queued.player, here), 0);
  await capture('buffer');
  await advance(170);
  const normal = missile(await state(), 'wave');
  assert.ok(normal && normal.dir.x < -0.98 && !normal.boosted);
  assert.equal(normal.speed, 1901);
  assert.equal(normal.range, 1201);
  assert.ok((await state()).player.x > here.x);
  await capture('wave');
  await press('s');
  const stopped = await state();
  assert.ok(!stopped.player.goal && !stopped.queuedMove && !stopped.holding);
  assert.ok(stopped.player.cooldowns.e > 1);
  await aim(here.x - 400, here.y);
  await advance(35);
  assert.equal(distance((await state()).player, stopped.player), 0);
  assert.equal((await state()).player.goal, null);
  await advance(95);
  const resumed = await state();
  assert.ok(resumed.holding && resumed.player.goal.x < here.x && resumed.player.x < stopped.player.x - 10);
  // A fixed pointer must also work, with no new mouse event after S.
  await press('s');
  const again = (await state()).player;
  await advance(35);
  assert.equal((await state()).player.goal, null);
  await advance(65);
  assert.ok((await state()).player.x < again.x - 8);
  await press('s');
  await advance(20);
  await page.mouse.up({ button: 'right' });
  await advance(80);
  assert.ok(!(await state()).player.goal && !(await state()).holding);

  // Holding S wins over the repeat delay, a drag, a fresh press and Blink.
  // The order in which the two buttons come up determines whether we resume.
  for (const firstUp of ['s', 'mouse']) {
    await firstRound();
    await aim(here.x, here.y - 340);
    if (firstUp === 's') {
      await page.mouse.down({ button: 'right' });
      await advance(120);
    }
    await page.keyboard.down('s');
    const parked = (await state()).player;
    await advance(175);
    if (firstUp === 'mouse') await page.mouse.down({ button: 'right' });
    await aim(here.x + 315, here.y);
    await press('w');
    await advance(360);
    const held = await state();
    assert.equal(distance(held.player, parked), 0);
    assert.ok(!held.holding && !held.player.goal && !held.player.cast && !held.player.cooldowns.w);
    if (firstUp === 'mouse') await page.mouse.up({ button: 'right' });
    await page.keyboard.up('s');
    await advance(35);
    assert.equal((await state()).holding, firstUp === 's');
    await advance(85);
    const after = await state();
    if (firstUp === 's') {
      assert.ok(after.player.x > parked.x + 28 && after.player.goal.x > here.x);
      await page.mouse.up({ button: 'right' });
    } else {
      assert.equal(distance(after.player, parked), 0);
      assert.ok(!after.player.goal && after.phase === 'ready');
    }
  }

  // No pending drag may leave Stone, survive blur or restart a cancelled spell.
  for (const action of ['stone', 'blur', 'walk']) {
    await firstRound();
    await aim(here.x, here.y - 410);
    await page.mouse.down({ button: 'right' });
    await press('e');
    await advance(50);
    assert.ok((await state()).queuedMove);
    await press('s');
    await advance(20);
    if (action === 'stone') await press('d');
    if (action === 'blur') await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await advance(200);
    const s = await state();
    assert.ok(!s.queuedMove && !s.player.cast && !s.projectiles.length && !s.player.cooldowns.e);
    assert.equal(s.holding, action === 'walk');
    assert.equal(s.player.stone > 0, action === 'stone');
    assert.equal(s.player.y < here.y - 20, action === 'walk');
    await page.mouse.up({ button: 'right' });
  }

  // Holding an attack preserves the sword until S, then steers without reattacking.
  await blinkOnWarden();
  await advance(60);
  await page.mouse.down({ button: 'right' });
  await advance(170);
  assert.equal((await state()).player.cast?.kind, 'melee');
  await press('s');
  await page.mouse.move(190, 425);
  await advance(115);
  const brokeOff = await state();
  assert.ok(brokeOff.holding && !brokeOff.player.target && !brokeOff.player.cast);
  assert.ok(brokeOff.player.goal.x < brokeOff.player.x && !brokeOff.player.meleeCooldown);
  await page.mouse.up({ button: 'right' });

  // The same ground order cannot resurrect an interrupted spell on release.
  await firstRound();
  {
    const visible = await waitOnLanding();
    await aim(visible.x, visible.y);
  }
  const castStart = (await state()).player;
  await press('f');
  await advance(50);
  await aim(910, here.y - 320, true);
  await advance(40);
  const buffered = await state();
  assert.ok(buffered.player.cast && buffered.queuedMove);
  await press('s');
  await advance(220);
  const cancelled = await state();
  assert.ok(!cancelled.queuedMove && !cancelled.player.cast && !cancelled.player.goal);
  assert.equal(cancelled.player.cooldowns.f, 0);
  assert.equal(cancelled.projectiles.length, 0);
  assert.equal(distance(cancelled.player, castStart), 0);

  // Blink and immediately aim *across* the path. E must always leave the caster.
  for (const quick of [true, false]) {
    await firstRound();
    await aim(here.x, here.y - 745);
    await press('w');
    await advance(165);
    const { player: landing, camera: early } = await state();
    assert.ok((landing.y - early.top) * early.scale < early.height * .35, 'The camera trails the landing');
    assert.ok(Math.abs(distance(landing, here) - 700) < 1);
    assert.ok(landing.cooldowns.w > 3.9 && landing.boost > 0.4);
    await advance(quick ? 40 : 470);
    // Aim at the floor shown when E is pressed, including during the pan.
    await aim(landing.x + 800, landing.y);
    await press('e');
    await advance(240);
    const shot = missile(await state(), 'wave');
    await checkFraming();
    assert.ok(shot && shot.dir.x > 0.98);
    assert.equal(shot.boosted, quick);
    assert.equal(shot.speed, quick ? 2370 : 1901);
    assert.equal(shot.range, quick ? 1500 : 1201);
    if (quick) await capture('boost');
  }

  // F needs a target, Q must protect without interrupting the throw.
  await firstRound();
  {
    const visible = await waitOnLanding();
    await aim(visible.x, visible.y);
  }
  await press('f');
  await advance(80);
  assert.equal((await state()).player.cast?.kind, 'dagger');
  await press('q');
  await advance(180);
  const throwState = await state();
  assert.ok(throwState.player.guard > 0.49 && throwState.player.cooldowns.q > 1.7);
  assert.ok(throwState.player.cooldowns.f > 4.85);
  const dagger = missile(throwState, 'dagger');
  assert.equal(dagger.target, 'warden');
  assert.equal(dagger.speed, 1200);
  await capture('throw');

  // Clicking the floor immediately breaks pursuit, even before sword range.
  await firstRound();
  await waitOnLanding();
  await clickRival();
  await advance(210);
  const chase = (await state()).player;
  assert.equal(chase.target, 'warden');
  assert.ok(chase.y < here.y - 70);
  await aim(1050, here.y - 140, true);
  assert.equal((await state()).player.target, null);
  await advance(140);
  const disengaged = (await state()).player;
  assert.ok(!disengaged.target && disengaged.x < chase.x);
  await advance(12500);
  const loss = await state();
  assert.equal(loss.phase, 'lost');
  assert.ok(loss.cause);
  await capture('defeat');
  await retry();
  const next = await state();
  assert.equal(next.opponents.length, 1);
  assert.equal(next.opponents[0].id, 'hunter');
  assert.ok(!next.opponents[0].visible && !next.opponents[0].seesPlayer && !next.opponents[0].lastSeen);
  assert.equal(distance(next.player, here), 0);
  assert.ok(!next.queuedMove && !next.player.target);
  await capture('hunter');

  // Keep the mouse at the exact pixel used to Blink. On the south stairs
  // test clicks during the cast, hold, pan and final centred view.
  async function blinkOnWarden(seed = 7) {
    await firstRound(seed);
    const warden = await waitOnLanding(3820);
    await aim(warden.x, warden.y);
    await press('w');
  }
  async function rightClickHere() {
    await page.mouse.down({ button: 'right' });
    await page.mouse.up({ button: 'right' });
  }
  for (const delay of [60, 148, 202, 270]) {
    await blinkOnWarden();
    await advance(delay);
    const before = await state();
    const drift = distance(before.aim, before.opponents[0]);
    if (delay === 148) assert.ok(drift < 155, 'Brief hold after Blink');
    if (delay === 202) assert.ok(drift > 100 && drift < 500, 'Mid-pan click on the original target');
    if (delay === 270) {
      assert.ok(drift > 500);
      await checkFraming();
    }
    await rightClickHere();
    const ordered = await state();
    assert.equal(ordered.queuedTarget ?? ordered.player.target, 'warden');
    assert.ok(!ordered.holding && !ordered.queuedMove && !ordered.player.goal);
    await advance(220);
    assert.equal((await state()).player.cast?.kind, 'melee');
    if (delay === 60) {
      await capture('sword-follow');
      await advance(220);
      assert.equal((await state()).phase, 'won');
    }
  }
  // Track the approach with the last mouse sample arriving just after the pan.
  for (const seed of [7, 8]) {
    await firstRound(seed);
    const foe = await waitOnLanding(3820);
    const cursor = await page.evaluate(({ x, y }) => crosscut.screen(x, y), foe);
    await page.mouse.move(cursor.x, cursor.y);
    await press('w');
    await advance(100);
    await page.mouse.move(cursor.x, cursor.y + 14, { steps: 2 });
    await advance(40);
    await page.mouse.move(cursor.x, cursor.y + 21);
    await advance(115);
    const afterPan = await state();
    assert.ok(distance(afterPan.aim, afterPan.opponents[0]) > 500);
    await rightClickHere();
    const order = await state();
    assert.equal(order.player.target, foe.id);
    assert.ok(!order.player.goal && !order.holding);
    await advance(230);
    assert.ok((await state()).player.target || (await state()).player.cast?.kind === 'melee');
  }
  await blinkOnWarden();
  await advance(202);
  await press('Escape');
  const pausedPan = await state();
  await advance(375);
  assert.ok(pausedPan.paused);
  assert.deepEqual((await state()).camera, pausedPan.camera);
  await press('Escape');
  await advance(17);
  await rightClickHere();
  assert.equal((await state()).player.target, 'warden', 'The pause must not expire a stationary Blink click');

  for (const order of ['move', 'stop', 'wait']) {
    await blinkOnWarden();
    await advance(order === 'wait' ? 315 : 165);
    if (order === 'stop') await press('s');
    if (order === 'move') {
      // The old fixed pixel now crosses Warden during the pan. Pick open
      // floor relative to the moving rival and require that exact destination.
      const { opponents: [rival] } = await state();
      await aim(rival.x + 160, rival.y);
    }
    await rightClickHere();
    const ground = await state();
    assert.ok(ground.player.goal && !ground.player.target && !ground.queuedTarget, order);
    if (order === 'move') assert.ok(distance(ground.player.goal, ground.aim) < 1);
  }
  await blinkOnWarden(8);
  await advance(60);
  await rightClickHere();
  await advance(410);
  const blocked = await state();
  assert.ok(blocked.effects.some(fx => fx.owner === 'warden' && fx.meleeBlock));
  assert.ok(blocked.player.meleeCooldown > 0 && blocked.opponents[0].guard);
  assert.ok(!blocked.opponents[0].cast);
  await advance(190);
  assert.equal((await state()).opponents[0].cast?.kind, 'melee');
  await capture('sword-block');
  await advance(350);
  assert.equal((await state()).phase, 'lost');
  assert.match(await page.locator('.cc-advice').innerText(), /blocked your sword/);
  await capture('counter');

  await checkFloor(1024, 640);
  // The same ground click that waits for a spell cancels an unfinished swing.
  // S stops in place instead. A second attack click must not restart the wind-up.
  for (const order of ['retreat', 'feet', 'stop', 'attack']) {
    await firstRound();
    await blinkToApproach();
    await advance(160);
    const landing = (await state()).player;
    const [rival] = (await state()).opponents;
    assert.ok(distance(landing, rival) >= 83.99 && distance(landing, rival) <= 94);
    await press('q');
    await aim(rival.x, rival.y, true);
    await advance(130);
    const swing = await state();
    assert.equal(swing.player.cast?.kind, 'melee');
    assert.ok(!swing.queuedMove && swing.player.guard);
    await capture('swing');
    if (order === 'retreat') {
      await aim(1230, 2110, true);
      const retreat = await state();
      assert.ok(!retreat.player.target && !retreat.player.cast && !retreat.queuedMove && !retreat.queuedTarget);
      assert.ok(distance(retreat.player.goal, { x: 1230, y: 2110 }) < 1);
      await advance(65);
      assert.ok((await state()).player.x < landing.x);
      await capture('retreat');
    } else if (order === 'feet') await aim(landing.x, landing.y, true);
    else if (order === 'stop') await press('s');
    else await aim(rival.x, rival.y, true);
    await advance(205);
    const hit = await state();
    if (order !== 'attack') {
      assert.equal(hit.phase, 'fight');
      assert.equal(hit.player.kills, 0);
      assert.equal(hit.player.meleeCooldown, 0);
      assert.ok(hit.opponents[0].alive);
      assert.ok(!hit.player.cast && !hit.player.target && !hit.queuedMove);
      if (order === 'retreat') assert.ok(hit.player.x < landing.x - 60);
      else assert.ok(distance(hit.player, landing) < 1);
    } else {
      assert.equal(hit.phase, 'won');
      assert.equal(hit.player.kills, 1);
      assert.ok(!hit.player.target && !hit.player.goal);
      assert.deepEqual(hit.player.cooldowns, { q: 0, w: 0, e: 0, d: 0, f: 0 });
    }
  }
  await capture('victory');
  await retry();

  await firstRound();
  await press('Backquote');
  const search = page.getByLabel('Find a setting');
  await search.fill('guard duration');
  const field = page.getByLabel('Guard duration, type a value').first();
  await field.fill('0.85');
  await field.press('Enter');
  await capture('tuning');
  assert.equal((await state()).phase, 'ready');
  const changes = await page.evaluate(() => window.tuning.text());
  assert.match(changes, /0\.85 s\s+\[guard\.time\]/);
  // The original reference link now shares its saved edits with the default.
  const reference = new URL(url);
  reference.searchParams.set('timing', 'reference');
  await page.goto(reference.href);
  await advance(100);
  const profile = () => page.evaluate(() => ['blink.cast','melee.point','wave.cast','dagger.cast',
    'guard.time','stone.time','run.turn'].map(id => window.tuning.get(id)));
  assert.match(await page.title(), /Reference/);
  assert.deepEqual(await profile(), [0.12, 0.30, 0.15, 0.20, 0.85, 6, 3]);
  await blinkToApproach();
  await advance(75);
  assert.equal((await state()).player.cast?.kind, 'blink');
  await advance(95);
  await clickRival();
  await advance(75);
  assert.ok(Math.abs((await state()).player.cast.duration - 0.30 * 100 / 110) < 1e-6);
  // The faster timing experiment keeps its original save slot and reset values.
  const fast = new URL(url);
  fast.searchParams.set('timing', 'fast');
  await page.goto(fast.href);
  await advance(100);
  assert.match(await page.title(), /Fast/);
  assert.deepEqual(await profile(), [0.02, 0.25, 0.15, 0.20, 0.70, 6, 3]);
  await page.evaluate(() => { window.tuning.set('blink.cast', 0.03); window.tuning.resetAll(); });
  await blinkToApproach();
  await advance(75);
  assert.ok((await state()).player.cooldowns.w > 3.9);
  await clickRival();
  await advance(75);
  assert.ok(Math.abs((await state()).player.cast.duration - 0.25 * 100 / 110) < 1e-6);
  await aim(1230, 2110, true);
  await advance(230);
  assert.ok((await state()).opponents[0].alive && !(await state()).player.target);
  await page.goto(url);
  await advance(80);
  assert.deepEqual(await profile(), [0.12, 0.30, 0.15, 0.20, 0.85, 6, 3]);
  await press('q');
  await advance(740);
  assert.ok((await state()).player.guard > 0.07);
  const restored = await page.evaluate(text => {
    const t = window.tuning;
    t.resetAll();
    const initial = t.get('guard.time');
    t.undoReset();
    const saved = t.get('guard.time');
    t.resetAll();
    const report = t.load(text);
    t.resetAll();
    return { initial, saved, report };
  }, changes);
  assert.deepEqual(restored, { initial: 0.7, saved: 0.85, report: { loaded: 1, missing: [] } });

  // Fail if the release reads stored overrides, exposes test controls or cannot draw.
  await page.addInitScript(() => {
    window.clips = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.clips.push({ loop: this.loop, duration: this.buffer.duration });
      return start.apply(this, args);
    };
    const read = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) {
      if (key.startsWith('tuning:Crosscut')) window.readTuning = true;
      return read.call(this, key);
    };
  });
  await page.context().setOffline(true);
  await page.goto(game('public'));
  await advance(100);
  await press('Backquote');
  assert.equal(await page.locator('[data-tuning-panel], .cc-build').count(), 0);
  assert.equal(await page.evaluate(() => Boolean(window.tuning || window.crosscut || window.readTuning)), false);
  const fieldPhase = () => page.locator('.cc-field').getAttribute('data-phase');
  assert.equal(await fieldPhase(), 'ready');
  const audio = () => page.evaluate(() => window.clips);
  assert.equal((await audio()).length, 0);
  await press('d');
  await advance(120);
  assert.equal(await fieldPhase(), 'fight');
  assert.ok((await audio()).some(clip => !clip.loop && clip.duration > 0.2 && clip.duration < 5));
  await capture('public');
  await page.mouse.click(512, 65, { button: 'right' });
  await advance(14000);
  assert.equal(await fieldPhase(), 'lost');
  await page.getByRole('button', { name: /Play again/ }).click();
  await advance(50);
  assert.equal(await fieldPhase(), 'ready');
  await press('q');
  await advance(100);
  const tracks = (await audio()).filter(clip => clip.duration > 30);
  assert.equal(tracks.length, 1, 'One backing track across retries, including offline');
  assert.equal(tracks[0].loop, false, 'Songs advance through the playlist');
  assert.ok(Math.abs(tracks[0].duration - 74.6667) < 0.02);
  assert.deepEqual(errors, []);
  console.log('Crosscut passed. Hidden spawns, first contact, flat map, stairs, tree cover, fog, camera, 1v1, icons, movement, melee, spells, retries, tuning and offline play.');
} finally {
  await browser.close();
}
