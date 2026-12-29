/** Cold arrival at the Dyeworks. See doors.mjs --chute for the CPU time behind each long frame. */
const ride = { cold: !g.world.sites.has('dye.ventfoot') }, times = new Map();
let last = 0, phase = 'Last Card';
const d = await drive({
  draw: true, god: false, stitches: 'running+ladder+catch+tacking+bell+toll+unpick', events: ['reader', 'provost'], budget: 1800,
  onThink(start, duration) { performance.measure('walker map', { start, duration }); },
  async afterFrame() {
    const now = await new Promise(requestAnimationFrame);
    if (last && now > last) {
      performance.measure('F:' + phase, { start: last, end: now });
      times.set(phase, Math.max(times.get(phase) ?? 0, +(now - last).toFixed(1)));
    }
    last = now;
  },
}), { p, w } = d;
d.each.push(() => {
  if (w.sites.get('dye.ventfoot')?.ready) ride.ready ??= +d.time.toFixed(2);
  if (w.here.id === 'dye.ventfoot') ride.crossed ??= +d.time.toFixed(2);
  if (!p.chute) return;
  ride.lip ??= +d.time.toFixed(2);
  phase = p.pos.y > 0 ? 'slide' : p.pos.y > -73 ? 'wheel' : p.pos.y > -87 ? 'join' : 'vats';
});
await d.start('cards.lastcard', 'ca-13');
if (chart) await d.door('ca-17', 'ca-13');
else {
  // Walk down the stairs and unpick the seam by hand, without making a navigation map for the test hero.
  await d.go([[1.4, 8, 8.6], [7.5, 0, 8.9], [9.1, 0, 4.5]]);
  await d.reach(w.here.p(9.1, 0, 4.5), '', null, { near: 0.3, quiet: true, most: 4 });
  d.aim(w.here.p(9.8, 0.4, 4));
  d.press('use');
  await d.until(() => !!g.save.flags['cards.ca-17'], 12, 'the seam');
  d.press('use', false);
  await d.wait(0.5);
  await d.to(8.4, 0, 5.3);
  await d.leave('ca-17');
}
d.still();
await d.wait(0.25);
const lip = new T.Vector3(71, 84, -128.7);
if (await d.until(() => !!p.chute || (d.lean(lip), false), 3, 'the lip')) {
  d.still();
  await d.until(() => !p.chute, 45, 'slide');
  phase = 'landing';
  await d.wait(0.8);
}
ride.walker = +d.thought.toFixed(1);
if (!ride.cold || !ride.crossed || !p.grounded || w.here.id !== 'dye.ventfoot') d.fail('no cold arrival');
return { failed: d.report().failed, times: [...times], ride, slow: w.slow.slice(0, 10) };
