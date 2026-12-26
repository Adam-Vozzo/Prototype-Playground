/**
 * The hero walks the proof region from end to end, through every kind of door, twice round, with the page reloaded in the middle.
 *
 *   node tools/underloom/shot.mjs --room proof.porch --visits 2 --script tools/underloom/checks/world.js
 *   ... --query draw=1&rounds=1      draws as well: slow, but it is the drawing that shows what reaches the card too late
 *
 * `failed` should say 'nothing' on both visits. `stall` is the longest the main thread was held by one frame's work on rooms, in ms.
 */
const p = g.player,
  w = g.world,
  failed = [],
  log = [];
const expect = (ok, what) => void (ok || failed.push(what));
const q = new URLSearchParams(location.hash.split('?')[1]);
g.drawing = !!q.get('draw');
g.cheats.god = true;
const pause = (ms = 0) => new Promise((r) => setTimeout(r, ms));
// A task of its own for every frame, without the 4 ms a timer waits at the least.
const { port1, port2 } = new MessageChannel(),
  turn = () => new Promise((r) => ((port1.onmessage = r), port2.postMessage(0)));
let stall = 0,
  frames = 0,
  over = 0;
const long = [];
const shut = new Set();
/** One frame, the way the page would do it, and a moment for the workers. */
async function frame(dt = 1 / 30) {
  const t = performance.now();
  g.frame(dt);
  const ms = performance.now() - t;
  frames++;
  if (ms > 16) over++;
  if (ms > stall) long.push(`${Math.round((stall = ms))} ms in ${w.here?.id}: ${JSON.stringify(w.slow[0] ?? null)}`);
  for (const d of w.doors.values()) if (d.shutters.some((s) => s.stuck)) shut.add(d.id);
  // Whatever else happens, there is a floor within reach or water, and the hero is where the world thinks.
  if (p.pos.y < g.area.floor + 0.5) failed.push(`fell out of ${w.here.id} at ${p.pos.toArray().map((v) => v.toFixed(1))}`);
  // The workers need real time, not only game time. When nothing is on its way there is no need to wait.
  if (!w.idle) await pause(3);
  else await turn();
}
/** Walk to a point of the world. Gives up after `most` seconds. */
async function walk(x, y, z, most = 14, near = 0.7) {
  for (let t = 0; t < most; t += 1 / 30) {
    const dx = x - p.pos.x,
      dz = z - p.pos.z;
    if (Math.hypot(dx, dz) < near && Math.abs(p.pos.y - y) < 2.2) break;
    g.rigging.yaw = Math.atan2(dx, dz);
    g.input.virtual.y = 1;
    await frame();
  }
  g.input.virtual.y = 0;
  return Math.hypot(x - p.pos.x, z - p.pos.z) < near + 0.4;
}
const wait = async (test, most = 10) => {
  for (let t = 0; t < most && !test(); t += 1 / 30) await frame();
  return test();
};
const use = async (kind) => {
  const e = g.things.all.find((o) => o.kind === kind && o.interact?.ready?.() !== false && o.pos.distanceTo(p.pos) < 3);
  expect(e, `no ${kind} within reach in ${w.here.id}`);
  e?.interact.use(g);
  await frame();
};
const here = (id) => {
  expect(w.here?.id === id, `should be in ${id}, is in ${w.here?.id} at ${p.pos.toArray().map((v) => v.toFixed(1))}`);
  expect(g.area.room === id && g.save.room === id, `the area says ${g.area.room}, the save says ${g.save.room}`);
  const s = w.sites.get(id);
  if (s?.trouble.length) failed.push(`${id}: ${s.trouble.join('; ')}`);
};
const rooms = [];
g.bus.on('room', (e) => rooms.push(e.id.replace('proof.', '') + (e.first ? '*' : '')));

async function round() {
  here('proof.porch');
  await walk(604, 0, 0);
  await walk(612, 0, 0);
  here('proof.gallery');
  // The latch, from the wrong side.
  await walk(616, 0, 3.4);
  const latch = w.doors.get('proof-latch'),
    opened = !!g.save.doors['proof-latch'];
  if (!opened) {
    expect(latch.shutters[0].shut, 'the latch is not latched');
    await use('shut-door');
  }
  await walk(620, 0, -3);
  await wait(() => w.doors.get('proof-shutter').clear);
  expect(await walk(620, 0, -9), 'could not get through the shutter');
  here('proof.yard');
  // The lift, up.
  await walk(630, 0, -22);
  await walk(635, 0, -24);
  await wait(() => w.doors.get('proof-lift').shutters[0].open > 0.9);
  await walk(640.4, 0, -24, 5);
  const rode = await wait(() => w.here.id === 'proof.loft', 30);
  expect(rode, 'the lift did not arrive');
  await wait(() => w.doors.get('proof-lift').shutters[1].open > 0.9);
  expect(p.pos.y > 39.5, `the lift arrived without the hero: ${p.pos.y}`);
  await walk(694, 40, -60);
  here('proof.loft');
  await walk(704, 40, -55);
  await use('proof-bell');
  expect(g.save.events['#proof-bell'], 'the bell set no flag');
  // Look in through a gap, without waking anybody. Its shape asks about the bell, so nobody may find it as it was before.
  const loft = w.here;
  loft.shown.add('proof.vault');
  w.soon();
  expect(await wait(() => w.sites.get('proof.vault')?.ready && w.sites.get('proof.vault').asked['#proof-bell'] === true, 12), 'the vault was not made again after the bell');
  const vault = w.sites.get('proof.vault');
  w.frame(g.camera);
  expect(vault?.group.visible && !vault.awake, 'r.show does not draw the room');
  loft.shown.clear();
  w.frame(g.camera);
  expect(!vault?.group.visible, 'r.show never stops');
  if (!g.save.taken['proof-key']) {
    // Without the key the seal holds.
    await walk(700, 40, -67.6);
    await wait(() => false, 1);
    expect(w.doors.get('proof-seal').shutters[0].shut && !g.save.doors['proof-seal'], 'the seal opened without the key');
  } else {
    await walk(700, 40, -67.6);
    expect(await wait(() => w.doors.get('proof-seal').clear, 12), 'the seal did not open with its need met');
    await walk(700, 40, -72.5);
    here('proof.vault');
    expect(g.save.events['#proof-end'], 'onEnter did not run in the vault');
    await walk(700, 40.8, -76.4, 6, 1.6);
    await wait(() => false, 0.6);
    await walk(700, 40, -67.6);
    here('proof.loft');
  }
  // Down again.
  await walk(694, 40, -60);
  await wait(() => w.doors.get('proof-lift').shutters[1].open > 0.9);
  await walk(687.6, 40, -60, 5);
  expect(await wait(() => w.here.id === 'proof.yard', 30), 'the lift did not go down');
  await wait(() => w.doors.get('proof-lift').shutters[0].open > 0.9);
  await walk(632, 0, -24);
  here('proof.yard');
  // Into the hole. One way.
  await walk(622.5, 0, -19);
  await walk(620, 0, -15.4, 6, 0.5);
  expect(await wait(() => w.here.id === 'proof.well', 8), 'did not fall into the well');
  await wait(() => p.grounded, 5);
  here('proof.well');
  if (!g.save.taken['proof-key']) {
    const key = g.things.all.find((e) => e.planned === 'proof-key');
    expect(key, 'the key is not there');
    if (key) {
      p.place(key.pos.clone(), 0);
      await wait(() => g.save.taken['proof-key'], 4);
      if (!g.save.taken['proof-key'] && key.interact) key.interact.use(g);
      await wait(() => g.save.taken['proof-key'], 4);
      expect(g.save.taken['proof-key'] && p.has('proof-key'), 'the key was not taken');
    }
  } else expect(!g.things.all.some((e) => e.planned === 'proof-key'), 'the key is there again');
  await walk(620, -12, 2);
  await wait(() => w.doors.get('proof-low').clear);
  await walk(620, -12, 9);
  here('proof.stairs');
  // Up by the hoist, which may have to come down first. From under it, it doesn't.
  await walk(620, -12, 9.6, 6, 0.5);
  await wait(() => false, 3.2);
  expect(p.pos.y < -11.4 && p.hp > 0, 'the hoist did something to whoever stood under it');
  await walk(620, -12, 14.5, 6, 0.5);
  const board = g.things.all.filter((e) => e.kind === 'lever').sort((a, b) => Math.hypot(a.pos.x - 620.95, a.pos.z - 10.4) - Math.hypot(b.pos.x - 620.95, b.pos.z - 10.4))[0];
  expect(await wait(() => board.pos.y < -11.5 && board.interact.ready(g), 14), 'the hoist did not come down to the door the hero came in by');
  await walk(620, -12, 10.4, 6, 0.5);
  await wait(() => p.grounded && p.ground?.mover, 1);
  const lever = g.things.all.filter((e) => e.kind === 'lever' && e.interact.ready(g)).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos))[0];
  expect(lever && lever.pos.distanceTo(p.pos) < 2, 'no handle on the hoist');
  lever?.interact.use(g);
  let jolt = 0,
    last = p.pos.y,
    climb = 0;
  await wait(() => {
    const v = (p.pos.y - last) * 30;
    if (last !== p.pos.y) jolt = Math.max(jolt, Math.abs(v - climb));
    climb = v;
    last = p.pos.y;
    return p.pos.y > -0.05;
  }, 9);
  expect(Math.abs(p.pos.y) < 0.15, `the hoist left the hero at ${p.pos.y.toFixed(2)}`);
  expect(jolt < 1.2, `the hoist jolts: ${jolt.toFixed(1)} m/s from one frame to the next`);
  await wait(() => false, 0.6);
  await walk(618, 0, 7.4);
  await walk(616, 0, 7.5, 5);
  if (!g.save.doors['proof-latch']) {
    await use('latch');
    expect(g.save.doors['proof-latch'], 'the latch did not stay open');
  }
  await wait(() => w.doors.get('proof-latch').clear, 12);
  await walk(616, 0, 3);
  here('proof.gallery');
  await walk(610.5, 0, 0);
  await walk(603, 0, 0);
  here('proof.porch');
}
const census = () => ({
  geometries: g.renderer.info.memory.geometries,
  textures: g.renderer.info.memory.textures,
  things: g.things.all.length,
  movers: g.solids.movers.length,
  chunks: g.solids.chunks.length,
  zones: g.solids.zones.length,
  lamps: g.light.lamps.length,
  scene: g.scene.children.length,
  bus: g.bus.size ?? 0,
});
if (visit === 1) {
  expect(g.save.doors['proof-latch'] && g.save.taken['proof-key'] && g.save.events['#proof-bell'], 'the reload forgot the latch, the key or the bell');
  expect(p.stitches.size > 3, 'the reload forgot the stitches');
}
const t0 = performance.now();
await round();
const first = census();
if (q.get('rounds') !== '1') await round();
const second = census();
// Everything the far rooms brought must have gone with them, or be the same again.
for (const k of Object.keys(first)) if (second[k] > first[k] * 1.12 + 6) failed.push(`${k} grew from ${first[k]} to ${second[k]}`);
g.persist();
return {
  visit,
  failed: failed.length ? [...new Set(failed)] : 'nothing',
  stall: Math.round(stall),
  over16ms: `${over} of ${frames} frames`,
  long: long.slice(-4),
  slow: w.slow.slice(0, 8).map((s) => `${s.room} ${s.step} ${s.ms}`),
  shivered: [...shut],
  rooms: rooms.join(' '),
  made: w.works.tally,
  stats: w.stats,
  census: second,
  seconds: Math.round((performance.now() - t0) / 1000),
};
