// Real fingers on a phone-sized page: what each one does, two at once, rolling between the pedals, lifting one, turning the phone, losing the window.
//   node scripts/midnight-wash/test-touch.mjs      about a minute
import { withPage } from './browser.mjs';
const SIZES = [[951, 669], [844, 390], [390, 844]], bad = []; let n = 0;
const ok = (is, what, got) => { n++; if (!is) { bad.push(what); console.log(`NO  ${what}${got === undefined ? '' : `  (${JSON.stringify(got)})`}`); } };

await withPage({ viewport: { width: 951, height: 669 }, touch: true }, async (page, open) => {
  await open(); const cdp = await page.context().newCDPSession(page), down = new Map();
  // Every finger that's on the glass goes along with every event, except the last: that one's only whoever's leaving. Moves are handed over once a frame, so wait for one.
  const send = async (type, who = [...down]) => { await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: who.map(([id, [x, y]]) => ({ id, x, y, radiusX: 9, radiusY: 9 })) }); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r)))); };
  const put = async (id, x, y) => { down.set(id, [x, y]); await send('touchStart'); }, slide = async (id, x, y, steps = 6) => { const [X, Y] = down.get(id); for (let i = 1; i <= steps; i++) { down.set(id, [X + ((x - X) * i) / steps, Y + ((y - Y) * i) / steps]); await send('touchMove'); } }, lift = async (id) => { const was = down.get(id); down.delete(id); await send('touchEnd', [[id, was]]); };
  const all = async () => { for (const id of [...down.keys()]) await lift(id); };
  /** Runs the game on without drawing it, and says what the controls came to. */
  const go = (sec = 0.1) => page.evaluate((sec) => { const m = window.__mw, c = m.game.sim.car; for (let i = 0; i < sec * 60; i++) { m.tick(1 / 60); } const { steer, throttle, brake, slide, boost, lookBack } = m.input.state, D = m.game.sim.duel; return { steer, throttle, brake, slide, boost, lookBack, mode: m.input.mode, speed: c.speed, nerve: c.nerve, boosting: c.boosting, duel: D.on }; }, sec);
  const pads = () => page.evaluate(() => { const T = window.__mw.input.touch, P = (p) => ({ x: p.x, y: p.y, w: p.w, h: p.h, show: p.show, mid: [p.x + p.w / 2, p.y + p.h * 0.3], foot: [p.x + p.w / 2, p.y + p.h - 4], past: [p.x + p.w / 2, p.y - 24], lever: [p.x + p.w / 2, p.y - 22] }); return { gas: P(T.gas), brake: P(T.brake), flash: P(T.flash), look: P(T.look) }; });
  // An empty bit of straight road with a full tank of boost, hands off.
  const road = (o = {}) => page.evaluate((o) => { const m = window.__mw; m.input.clear(); m.screen(o.screen ?? 'drive', { touch: true }); const c = m.game.sim.car; if (!o.screen) { m.game.sim.traffic.length = 0; m.game.sim.quiet = true; } c.nerve = 90; c.heat = 0; m.tick(1 / 60); }, o);

  for (const [w, h] of SIZES) {
    const at = `${w}x${h}`; await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(150); await road(); const p = await pads(), L = [w * 0.16, h * 0.78];
    const list = [p.gas, p.brake, p.flash, p.look];
    ok(list.every((q) => q.x >= 8 && q.y >= 0 && q.x + q.w <= w - 8 && q.y + q.h <= h - 8), `${at}: everything's on the glass`, list); ok(list.every((q) => q.w >= 48 && q.h >= 36), `${at}: big enough for a thumb`);
    ok(list.every((q) => q.x + q.w < w - 120 || q.y > 80), `${at}: the top right corner's clear`); ok(p.brake.x + p.brake.w < p.gas.x && p.flash.y + p.flash.h < p.brake.y && p.look.y + p.look.h < p.brake.y, `${at}: nothing overlaps`);
    let s = await go(0.5); const coast = s.speed; ok(s.throttle === 0 && s.brake === 0, `${at}: hands off coasts`, s);
    await put(1, ...p.gas.mid); s = await go(1); ok(s.throttle === 1 && !s.boost && s.speed > coast, `${at}: gas drives`, s);
    await slide(1, ...p.gas.foot); s = await go(); ok(s.throttle > 0.25 && s.throttle < 0.5, `${at}: the foot of the pedal is a light throttle`, s);
    await slide(1, ...p.gas.past); const was = s.nerve; s = await go(0.6); ok(s.boost && s.boosting && s.nerve < was && s.throttle === 1, `${at}: past the top boosts`, s);
    await slide(1, ...p.gas.mid); s = await go(); ok(!s.boost && s.throttle === 1, `${at}: back on the pedal stops the boost, not the car`, s);
    await put(2, ...L); await slide(2, L[0] + 60, L[1]); s = await go(); ok(s.steer > 0.3 && s.throttle === 1, `${at}: steers and drives at once`, s);
    await lift(1); s = await go(); ok(s.steer > 0.3 && s.throttle === 0, `${at}: lifting the gas keeps the wheel`, s);
    await put(1, ...p.gas.mid); await lift(2); s = await go(); ok(s.steer === 0 && s.throttle === 1, `${at}: lifting the wheel keeps the gas`, s);
    await slide(1, p.brake.x + p.brake.w / 2, p.brake.y + p.brake.h / 2); s = await go(0.05); ok(s.brake > 0.3 && s.brake < 0.7 && s.throttle === 0, `${at}: rolls from gas to brake, gently at first`, s); s = await go(0.4); ok(s.brake === 1, `${at}: then all of it`, s);
    await slide(1, ...p.gas.mid); s = await go(); ok(s.brake === 0 && s.throttle === 1, `${at}: and back`, s); await all();
    await put(1, ...p.brake.mid); await put(2, ...L); await slide(2, L[0] + 90, L[1]); s = await go(0.4); ok(!s.slide && s.brake === 1 && s.throttle === 0, `${at}: the brake only brakes, even hard over`, s);
    await slide(1, ...p.brake.lever); s = await go(); ok(s.slide && s.throttle === 1, `${at}: up past its top is the handbrake`, s); await slide(1, ...p.brake.mid); s = await go(0.4); ok(!s.slide && s.brake === 1, `${at}: back down is the brake again`, s); await all();
    await put(1, ...p.brake.lever); s = await go(); ok(s.slide, `${at}: straight to the lever`, s); await all(); s = await go(); ok(!s.slide && !s.brake && !s.throttle && !s.steer, `${at}: all off is all off`, s);
    // A tap above the pedal is a stab at the floor; a tap well above it is nothing.
    await put(1, p.gas.mid[0], p.gas.y - 30); s = await go(); ok(s.boost, `${at}: straight to the floor`, s); await all(); await put(1, p.gas.mid[0], p.gas.y - 130); s = await go(); ok(!s.boost && !s.throttle, `${at}: well above the pedal is just glass`, s); await all();
    await put(1, L[0], h - 30); await slide(1, w * 0.46, h - 30); s = await go(); ok(s.brake === 0, `${at}: a steering thumb never finds the brake`, s); await all();
    if ((await pads()).flash.show) ok(false, `${at}: a headlamp with nobody to flash at`);
    await road({ screen: 'flash' }); let q = await pads(); ok(q.flash.show && !q.look.show, `${at}: the headlamp's there when somebody's waiting`);
    await put(1, ...q.gas.mid); await go(0.2); await lift(1); await put(1, q.flash.x + q.flash.w / 2, q.flash.y + q.flash.h / 2); s = await go(0.05); ok(s.throttle === 1, `${at}: your foot stays down while you flash`, s); await lift(1); s = await go(0.8); ok(s.duel && s.throttle === 0, `${at}: a flash starts it`, s);
    await road({ screen: 'duel' }); await page.evaluate(() => { const g = window.__mw.game.sim; g.rival.s = g.car.s - 30; }); await go(0.1); q = await pads(); ok(q.look.show, `${at}: the mirror's there in a duel`, await page.evaluate(() => window.__mw.game.sim.duel.gap));
    await put(1, q.look.x + q.look.w / 2, q.look.y + q.look.h / 2); s = await go(0.05); ok(s.lookBack && !s.throttle, `${at}: the mirror looks back`, s); await all(); s = await go(); ok(!s.lookBack, `${at}: and forward again`, s);
    await page.evaluate(() => { const g = window.__mw.game.sim; g.rival.s = g.car.s - 60; }); await put(1, ...q.gas.mid); await go(0.1); await lift(1); await put(1, q.look.x + q.look.w / 2, q.look.y + q.look.h / 2); s = await go(1.5); ok(s.lookBack && s.throttle === 1, `${at}: looking back doesn’t cost you your foot`, s); await all(); s = await go(1); ok(!s.throttle, `${at}: but it doesn’t drive for you`, s);
  }

  await page.setViewportSize({ width: 951, height: 669 }); await page.waitForTimeout(150); await road(); let p = await pads(), s;
  // The phone's turned with both thumbs down.
  await put(1, ...p.gas.mid); await put(2, 150, 520); await slide(2, 200, 520); await page.setViewportSize({ width: 669, height: 951 }); await page.waitForTimeout(150); await go(); const r = await pads(); ok(r.gas.x + r.gas.w < 669 && r.gas.y > 700, 'turned: the pedals moved', r.gas); await all(); s = await go(); ok(!s.throttle && !s.steer && !s.boost && !s.brake, 'turned: nothing sticks', s);
  await put(1, ...r.gas.mid); s = await go(); ok(s.throttle === 1, 'turned: drives', s); await all(); await page.setViewportSize({ width: 951, height: 669 }); await page.waitForTimeout(150); p = await pads();
  // A call comes in.
  await put(1, ...p.gas.past); await put(2, 150, 520); await slide(2, 200, 520); s = await go(); ok(s.boost && s.steer > 0, 'before the call', s); await page.evaluate(() => window.dispatchEvent(new Event('blur'))); s = await go(); ok(!s.boost && !s.throttle && !s.steer, 'the window went away: all off', s);
  await slide(1, ...p.gas.mid); await slide(2, 220, 520); s = await go(); ok(!s.throttle && !s.steer, 'the old fingers stay off', s); await all(); await put(1, ...p.gas.mid); s = await go(); ok(s.throttle === 1, 'a new one drives', s);
  down.clear(); await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); s = await go(); ok(!s.throttle, 'taken by the system: off', s);
  // For anyone who can't see it, or can't have it moving.
  const said = await page.evaluate(() => ['.mw-ped-gas', '.mw-ped-brake', '.mw-ped-flash', '.mw-ped-look', '.mw-ped-wheel'].map((q) => document.querySelector(q)).filter((e) => e?.getAttribute('role') && e.getAttribute('aria-label')).length); ok(said === 5, 'every control has a name', said);
  const moving = () => page.evaluate(() => { const m = window.__mw; m.ui.still = false; return getComputedStyle(document.querySelector('.mw-ped-lick')).animationName; }); await road(); ok((await moving()) !== 'none', 'the flames flicker'); await page.emulateMedia({ reducedMotion: 'reduce' }); ok((await moving()) === 'none', 'and hold still for anyone who asked'); await page.emulateMedia({ reducedMotion: null });
  // For anyone who'd rather not hold it.
  await page.evaluate(() => { const m = window.__mw; m.game.save.set.auto = m.input.autoThrottle = true; }); s = await go(); ok(s.throttle === 1, 'automatic: drives by itself', s); await put(1, ...p.brake.mid); s = await go(0.5); ok(s.throttle === 0 && s.brake === 1, 'automatic: the brake still wins', s); await slide(1, ...p.gas.foot); s = await go(); ok(s.throttle === 1, 'automatic: a light foot doesn’t slow it', s); await all(); await page.evaluate(() => { const m = window.__mw; m.game.save.set.auto = m.input.autoThrottle = false; });
  // The very first night, and nobody's touched anything.
  const first = () => page.evaluate(() => { const on = (q) => { const e = document.querySelector(q); return !!e && !e.classList.contains('off') && getComputedStyle(e).opacity > 0.3; }, G = window.__mw.game; return { gas: !!document.querySelector('.mw-ped-gas .mw-ped-print.press'), wheel: on('.mw-ped-hand'), floor: !!document.querySelector('.mw-ped-print.slide'), speed: G.sim.car.speed, hit: G.sim.car.body < G.sim.car.stats.bodyMax }; });
  await page.evaluate(() => { const m = window.__mw, S = m.game.save; m.input.clear(); S.taught = []; S.nights = 0; m.game.begin(); m.input.mode = 'touch'; }); await go(6); let f = await first(); ok(f.gas && f.wheel && f.speed > 8 && !f.hit, 'first night: it rolls, and a thumb print’s on the gas and the wheel', f);
  await put(1, ...p.gas.mid); await put(2, 150, 540); await slide(2, 180, 540); await go(0.7); await all(); await go(0.1); f = await first(); ok(!f.gas && !f.wheel, 'first night: both gone once you’ve used them', f);
  await page.evaluate(() => { window.__mw.game.sim.car.nerve = 80; }); await go(0.1); f = await first(); ok(f.floor, 'then the print slides up past the top', f); await put(1, ...p.gas.past); await go(0.5); await all(); await go(0.1); f = await first(); ok(!f.floor, 'until you’ve boosted', f);
});
console.log(`\n${n - bad.length} of ${n} right`); process.exit(bad.length ? 1 : 0);
