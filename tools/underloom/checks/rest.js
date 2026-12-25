/**
 * Beds, dying and the knot, in the world: the hero walks, dies in awkward places, wakes, fetches what was dropped, and the page is
 * reloaded in between.
 *
 *   node tools/underloom/shot.mjs --query proof=1 --visits 2 --script tools/underloom/checks/rest.js
 *   ... --query "proof=1&part=2", 3 and 4, one visit each:
 *           the awkward places: during a Toll, in a boss's room, on a lift; in a doorway, over water, behind a door that shuts; left
 *           lying while a Beat goes over
 *
 * `failed` should say 'nothing'. `control` is the longest time from the blow to being able to move, in seconds, as a player would feel it:
 * the fall and the fades as they are written, plus the real time it took to have the room there.
 */
const p = g.player,
  w = g.world,
  failed = [],
  told = [];
const expect = (ok, what) => void (ok || failed.push(what));
const q = new URLSearchParams(location.hash.split('?')[1]),
  part = +(q.get('part') ?? 1);
g.drawing = false;
g.cheats.god = false;
const pause = (ms = 0) => new Promise((r) => setTimeout(r, ms));
async function frame(dt = 1 / 30) {
  g.frame(dt);
  await pause(3);
}
const wait = async (test, most = 10) => {
  for (let t = 0; t < most && !test(); t += 1 / 30) await frame();
  return !!test();
};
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
const purse = (n) => (p.lint = g.save.lint = n);
const at = () => p.pos.toArray().map((v) => +v.toFixed(1));
const knot = () => [...g.things.all, ...g.things.waiting].find((e) => e.name === 'knot' && !e.gone);
const here = (id) => expect(w.here?.id === id, `should be in ${id}, is in ${w.here?.id} at ${at()}`);
const title = () => document.querySelector('.ul-title-name')?.textContent + ' / ' + document.querySelector('.ul-title-sub')?.textContent;
let control = 0;
/** One blow, and everything after it until the hero can be moved again. */
async function die(kind = 'bite') {
  const lint = p.lint,
    food = p.food;
  p.pins = Math.max(0, p.pins - 1);
  g.input.virtual.y = 0;
  let loaded = 0,
    began = 0;
  const go = g.go.bind(g);
  g.go = async (...a) => {
    began = performance.now();
    return go(...a);
  };
  const off = g.bus.on('area', () => (loaded = performance.now()));
  // Whatever mercy the last blow left.
  await wait(() => p.hurt({ kind, damage: 99, from: null, at: p.pos.clone(), dir: new T.Vector3(0, 0, 1), knock: 0 }, g) === 'dead', 4);
  expect(p.hp === 0, 'would not die');
  const wrote = JSON.parse(JSON.stringify(g.save));
  expect(wrote.body.hp === p.hpMax && wrote.lint === p.lint, 'a page closed over the body would come back hurt or rich');
  const up = await wait(() => p.hp > 0 && !g.ui.busy && !g.input.blocked, 30);
  off();
  g.go = go;
  expect(up, 'never woke');
  // Lying there, the pause of the blow, the fade out as measured with what was behind it, the fade in.
  control = Math.max(control, 1.25 + 0.25 + (loaded - began) / 1000 + 0.24);
  expect(p.hp === p.hpMax && p.pins === p.pinsMax && p.food === food, `woke with ${p.hp}/${p.hpMax} health, ${p.pins}/${p.pinsMax} pins, ${p.food} food instead of ${food}`);
  expect(p.lint === lint - Math.floor(lint / 2), `had ${lint} lint, woke with ${p.lint}`);
  await wait(() => p.grounded && p.move === 'ground', 3);
  await wait(() => false, 0.3);
  told.push(title());
}
/** The knot of the moment is somewhere one could stand, in the room it says. */
function lies(room, what) {
  const f = g.save.flags,
    pos = new T.Vector3(f['knot.x'], f['knot.y'], f['knot.z']);
  expect(g.save.knotRoom === room, `${what}: the knot is in ${g.save.knotRoom}, not ${room}`);
  const box = w.atlas.rooms.get(g.save.knotRoom)?.plan;
  if (box) {
    const [x, y, z] = box.at,
      [a, b, c] = box.size;
    expect(Math.abs(pos.x - x) < a / 2 && Math.abs(pos.z - z) < c / 2 && pos.y > y - 0.5 && pos.y < y + b, `${what}: the knot is outside its room at ${pos.toArray()}`);
  }
  return pos;
}
/** Go and get it, from the room's own door if need be. */
async function fetch(what) {
  const n = g.save.flags['knot.n'],
    had = p.lint;
  const e = knot();
  expect(e, `${what}: there is no knot to be seen in ${w.here.id}`);
  if (!e) return;
  p.place(e.pos.clone().add(new T.Vector3(0.9, 0.3, 0.9)), 0);
  await wait(() => p.grounded, 2);
  await walk(e.pos.x, e.pos.y, e.pos.z, 4, 0.5);
  await wait(() => e.gone, 1);
  expect(p.lint === had + n && !g.save.flags['knot.n'] && !g.save.knotRoom, `${what}: fetched it and have ${p.lint}, not ${had + n}`);
}
const report = () => ({ visit, part, failed: failed.length ? [...new Set(failed)] : 'nothing', control: +control.toFixed(2), told, bed: `${g.save.bedRoom}:${g.save.spawn}`, knot: g.save.knotRoom });

if (!visit) {
  await g.go('world', 'proof.porch:start');
  await wait(() => !g.ui.busy && p.grounded, 5);
}
if (part === 1 && visit === 0) {
  // Sleep in the bed, by its own prompt.
  p.food = 6;
  p.hp = 2;
  p.pins = 0;
  const bed = g.things.all.find((e) => e.planned === 'porch');
  expect(bed, 'there is no bed');
  await walk(597.6, 0.2, 0, 6);
  bed.interact.use(g);
  expect(await wait(() => p.hp === p.hpMax && !g.ui.busy, 12), 'slept and did not mend');
  expect(g.save.bedRoom === 'proof.porch' && g.save.spawn === 'porch' && p.food === 2, `the bed was not noted: ${g.save.bedRoom}:${g.save.spawn}`);
  // Out through two doors, and die in the open.
  await walk(612, 0, 0);
  await walk(620, 0, -3);
  await wait(() => w.doors.get('proof-shutter').clear);
  await walk(620, 0, -9);
  await walk(626, 0, -12);
  here('proof.yard');
  purse(41);
  const fell = p.pos.clone();
  await die();
  here('proof.porch');
  const k = lies('proof.yard', 'in the yard');
  expect(k.distanceTo(fell) < 2, `the knot is ${k.distanceTo(fell).toFixed(1)} m from where they fell`);
  // Walk back for it.
  await walk(612, 0, 0);
  await walk(620, 0, -3);
  await wait(() => w.doors.get('proof-shutter').clear);
  await walk(620, 0, -9);
  await walk(k.x, k.y, k.z, 8, 0.5);
  await wait(() => !g.save.flags['knot.n'], 1);
  expect(p.lint === 41 && !knot(), `walked over it and have ${p.lint}`);
  // Again, and close the page with the knot still out there.
  purse(40);
  await walk(628, 0, -14);
  await die('fall');
  g.world.settle();
  g.persist();
} else if (part === 1) {
  here('proof.porch');
  expect(p.pos.distanceTo(w.here.area.spawns.porch.pos) < 1.2, `woke at ${at()}, not beside the bed`);
  expect(p.hp === p.hpMax && p.lint === 20, `the page came back with ${p.hp} health and ${p.lint} lint`);
  lies('proof.yard', 'after a reload');
  await g.go('world', 'proof.yard:proof-shutter');
  await frame();
  await fetch('after a reload');
  // Dying twice: only the last one lies there.
  purse(30);
  await wait(() => false, 0.6);
  await die();
  await g.go('world', 'proof.gallery:proof-shutter');
  await wait(() => false, 1);
  purse(10);
  await die();
  lies('proof.gallery', 'the second of two');
  await g.go('world', 'proof.yard:proof-shutter');
  await frame();
  expect(!knot() || knot().pos.z > -6, 'the first knot is still there after a second death');
  // Nothing to drop: what lies there stays.
  purse(1);
  await die();
  expect(g.save.flags['knot.n'] === 5 && g.save.knotRoom === 'proof.gallery', 'dying poor lost the knot that was out there');
  // Sleeping rough, as beside a Fleece.
  await g.go('world', 'proof.yard:proof-shutter');
  await walk(624, 0, -12);
  p.food = 6;
  const { rest } = await import('/src/prototypes/underloom/sim/rest.ts');
  let ok = null;
  const lay = p.pos.clone();
  void rest(g).then((v) => (ok = v));
  await wait(() => ok !== null && !g.ui.busy, 12);
  expect(ok && g.save.bedRoom === 'proof.yard' && g.save.spawn === 'camp', `slept rough and the bed is ${g.save.bedRoom}:${g.save.spawn}`);
  await walk(612, 0, 0, 20);
  await die();
  here('proof.yard');
  expect(p.pos.distanceTo(lay) < 1.5, `slept rough at ${lay.toArray()} and woke at ${at()}`);
  g.unpick();
}
const go = async (where) => {
  await g.go('world', where);
  await wait(() => p.grounded && !g.ui.busy, 4);
  await wait(() => false, 0.3);
};
if (part > 1) Object.assign(g.save, { bedRoom: 'proof.porch', spawn: 'porch' });
if (part === 2) {
  // In the middle of a Beat, out of doors.
  await go('proof.yard:proof-shutter');
  await walk(626, 0, -12);
  purse(20);
  g.cycle.call();
  await wait(() => g.cycle.phase === 'beat', 60);
  const left = await wait(() => p.hp <= 0, 60);
  expect(left, 'stood out in the Beat and lived');
  await wait(() => p.hp > 0 && !g.ui.busy, 30);
  expect(g.cycle.phase === 'calm' && g.cycle.left > 100, `woke with the cycle at ${g.cycle.phase}, ${g.cycle.left}`);
  here('proof.porch');
  lies('proof.yard', 'pressed flat');
  told.push(title());
  // Killed by whatever lives in a boss's room: it lies outside, unless the thing is dead already.
  const loft = w.atlas.rooms.get('proof.loft').plan;
  loft.role = 'boss';
  await go('proof.yard:proof-lift');
  await go('proof.loft:proof-lift');
  purse(20);
  await die('slam');
  // The lift is the only way in, so the last place outside is where they were woken.
  expect(g.save.knotRoom !== 'proof.loft', 'the knot is in with the boss');
  g.done('proof-bell');
  await go('proof.loft:proof-lift');
  await walk(700, 40, -60, 8);
  purse(20);
  await die('slam');
  lies('proof.loft', 'with the boss beaten');
  loft.role = 'way';
  // On the lift, on its way.
  await go('proof.yard:proof-shutter');
  await walk(630, 0, -22);
  await walk(635, 0, -24);
  await wait(() => w.doors.get('proof-lift').shutters[0].open > 0.9);
  await walk(640.4, 0, -24, 5);
  await wait(() => w.doors.get('proof-lift').shutters[0].shut, 5);
  await wait(() => false, 0.5);
  purse(20);
  await die('strike');
  here('proof.porch');
  lies('proof.yard', 'in the lift');
  await go('proof.yard:proof-shutter');
  await walk(630, 0, -20);
  const there = knot();
  expect(there, 'in the lift: there is no knot in the yard');
  await walk(there.pos.x, 0, there.pos.z, 8, 0.4);
  await wait(() => there.gone, 2);
  expect(p.lint === 20, `fetched the one from the lift and have ${p.lint}: it lay at ${there.pos.toArray()}, stood at ${at()}`);
  await walk(635.4, 0, -24, 6);
  await wait(() => w.doors.get('proof-lift').shutters[0].open > 0.9, 8);
  expect(w.doors.get('proof-lift').shutters[0].open > 0.9, 'the lift no longer comes after somebody died in it');
  g.unpick();
}
if (part === 3) {
  // In a doorway, half through.
  await go('proof.gallery:proof-shutter');
  await walk(620, 0, -5.2, 5, 0.3);
  await wait(() => w.doors.get('proof-shutter').clear, 4);
  await walk(620, 0, -6, 5, 0.25);
  purse(20);
  await die('claw');
  const f = g.save.flags;
  expect(Math.abs(f['knot.z'] + 6) > 1, `the knot lies on the sill, at z ${f['knot.z']}`);
  await go('proof.porch:porch');
  await wait(() => w.doors.get('proof-shutter')?.shutters[0].shut ?? true, 4);
  expect(w.doors.get('proof-shutter')?.shutters[0].shut ?? true, 'the knot holds the shutter up');
  // Over the water, and into the hole.
  await go('proof.yard:proof-shutter');
  await walk(613.6, 0, -14, 10);
  // The yard's own is a puddle, so this makes it deep enough to drown in.
  const deep = { kind: 'water', on: true, box: new T.Box3(new T.Vector3(605, -1, -18), new T.Vector3(613, 1.7, -10)) };
  g.solids.zones.push(deep);
  purse(20);
  p.place(new T.Vector3(609, 0.4, -14), 0);
  expect(await wait(() => p.move === 'swim', 3), 'the water is too shallow to test');
  await die('shock');
  const pos = lies('proof.yard', 'in the water');
  expect(!(Math.abs(pos.x - 609) < 4 && Math.abs(pos.z + 14) < 4), `the knot is in the water at ${pos.toArray()}`);
  g.solids.zones = g.solids.zones.filter((z) => z !== deep);
  await go('proof.yard:proof-shutter');
  await walk(622.5, 0, -19);
  purse(20);
  await walk(620, 0, -15.4, 6, 0.9);
  await wait(() => p.pos.y < -1, 4);
  await die('fall');
  const hole = lies(g.save.knotRoom, 'down the hole');
  expect(hole.y > -13 && ['proof.yard', 'proof.well'].includes(g.save.knotRoom), `down the hole: it lies at ${hole.toArray()} in ${g.save.knotRoom}`);
  await go(g.save.knotRoom === 'proof.well' ? 'proof.well:proof-low' : 'proof.yard:proof-shutter');
  await fetch('down the hole');
  // Behind a door that has since shut: the vault asks for a key they no longer have.
  g.save.keys.push('proof-key');
  g.save.events['#proof-bell'] = 1;
  await go('proof.vault:proof-seal');
  await walk(702, 40, -73, 4);
  purse(20);
  await die('bite');
  lies('proof.vault', 'in the vault');
  g.save.keys = g.save.keys.filter((k) => k !== 'proof-key');
  delete g.save.doors['proof-seal'];
  g.bus.emit('flag', { flag: '#made-up' });
  await frame();
  const by = lies('proof.porch', 'shut in');
  expect(knot() && by.distanceTo(w.here.area.spawns.porch.pos) < 3, `it should be by the bed, and is at ${by.toArray()}`);
  await fetch('by the bed');
  g.unpick();
}
if (part === 4) {
  // Left lying while a Beat goes over: it is by the bed next time, and nobody sees it move.
  const f = g.save.flags,
    foot = () => knot()?.pos.distanceTo(w.sites.get('proof.porch').area.spawns.porch.pos) ?? 99;
  const beat = async () => {
    g.cheats.god = true;
    g.cycle.call();
    for (const phase of ['toll', 'beat', 'hush']) {
      expect(await wait(() => g.cycle.phase === phase, 3), `the Beat stuck before ${phase}`);
      g.cycle.left = 0.1;
    }
    await wait(() => g.cycle.phase === 'calm', 3);
    g.cheats.god = false;
  };
  await go('proof.yard:proof-shutter');
  await walk(626, 0, -12);
  purse(30);
  await die();
  lies('proof.yard', 'before the Beat');
  await beat();
  expect(g.save.knotRoom === 'proof.yard' && f['knot.due'], 'it was fetched into a room they were standing in');
  await go('proof.loft:start');
  await wait(() => g.save.knotRoom === 'proof.porch', 3);
  await go('proof.porch:proof-arch');
  lies('proof.porch', 'after the Beat');
  expect(foot() < 3 && f['knot.neat'], `it should be at the foot of the bed, and is ${foot()} m off`);
  await fetch('after the Beat');
  // The same, broke: dying again must not lose it. And asleep, which is a Beat too.
  await go('proof.yard:proof-shutter');
  await walk(626, 0, -12);
  purse(24);
  await die();
  lies('proof.yard', 'before sleeping');
  p.food = 9;
  g.things.all.find((e) => e.planned === 'porch').interact.use(g);
  await wait(() => g.ui.busy, 2);
  await wait(() => !g.ui.busy, 8);
  lies('proof.porch', 'after sleeping');
  expect(foot() < 3 && f['knot.neat'], `after sleeping it is ${foot()} m from the bed`);
  await go('proof.yard:proof-shutter');
  purse(1);
  await die();
  lies('proof.porch', 'broke');
  await fetch('broke');
  g.unpick();
}
return report();
