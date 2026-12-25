/**
 * Head counts in rooms that stand: what the hero kills stays killed, comes back in the Beats after that, and nobody is seen to appear or
 * to vanish. The sums alone, for hundreds of Beats, are checks/life.js.
 *
 *   node tools/underloom/shot.mjs --query proof=1 --script tools/underloom/checks/life-room.js
 *
 * `failed` should say 'nothing'. `popped` lists animals that came or went where the camera could see them.
 */
const p = g.player,
  w = g.world,
  { save } = g,
  failed = [],
  popped = [],
  log = [];
const expect = (ok, what) => void (ok || failed.push(what));
g.drawing = false;
g.cheats.god = true;
const pause = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const V = (x, y, z) => new T.Vector3(x, y, z);
let known = null,
  dark = false;
const beasts = () => g.things.all.filter((e) => e.tags.has('creature') && !e.gone && !e.dead);
const sees = (at, h) => {
  const to = at.clone().setY(at.y + h * 0.6),
    ahead = to.clone().sub(g.camera.position).dot(g.camera.getWorldDirection(V(0, 0, 0)));
  return ahead > 0 && to.distanceTo(p.pos) < 60 && g.solids.sight(g.camera.position, to);
};
async function frame(dt = 1 / 30) {
  g.frame(dt);
  await pause(2);
  const all = new Map(beasts().map((e) => [e, e.pos.clone()]));
  if (known && !dark && !g.ui.busy) {
    for (const [e, at] of all) if (!known.has(e) && w.sites.get(w.owner.get(e)?.id)?.group.visible && sees(at, e.height)) popped.push(`${e.species} came at ${at.toArray().map((n) => n.toFixed(1))}`);
    for (const [e, at] of known) if (!all.has(e) && !e.dead && !g.things.waiting.includes(e) && w.owner.get(e)?.awake && sees(at, e.height)) popped.push(`${e.species} went at ${at.toArray().map((n) => n.toFixed(1))}`);
  }
  known = g.ui.busy ? null : all;
}
const wait = async (test, most = 10) => {
  for (let t = 0; t < most && !test(); t += 1 / 30) await frame();
  return !!test();
};
const go = async (where) => {
  known = null;
  await g.go('world', where);
  known = null;
  await wait(() => p.grounded && !g.ui.busy, 4);
};
const there = (room, s) => w.sites.get(room)?.creatures().filter((c) => c.species === s && !c.dead).length ?? -1;
const kill = (room, s) => {
  for (const c of w.sites.get(room).creatures()) if (c.species === s) c.hit({ kind: 'blunt', damage: 999, from: null, at: c.pos.clone(), dir: V(0, 0, 1), knock: 0 }, g);
};
const beat = async () => {
  g.cycle.call();
  for (const phase of ['toll', 'beat', 'hush']) {
    await wait(() => g.cycle.phase === phase, 3);
    // Bells and blows aren't what is tested here.
    g.cycle.left = 0.05;
  }
  await wait(() => g.cycle.phase === 'calm', 3);
};
const heads = (room) => ({ ...w.heads(room) });

await go('proof.yard:proof-shutter');
Object.assign(save, { bedRoom: 'proof.porch', spawn: 'porch' });
await wait(() => there('proof.yard', 'nib') === 5, 8);
expect(there('proof.yard', 'nib') === 5 && there('proof.yard', 'snips') === 2, `the yard starts with ${there('proof.yard', 'nib')} Nibs and ${there('proof.yard', 'snips')} Snips`);

// Killed is killed: also after the room has been taken down and put up again.
kill('proof.yard', 'nib');
await wait(() => false, 1);
w.settle();
expect(save.heads['proof.yard']?.nib === 0, `killed five Nibs, and the save says ${JSON.stringify(save.heads['proof.yard'])}`);
await go('proof.vault:start');
w.retire('proof.yard');
await wait(() => !w.sites.has('proof.yard'), 6);
await go('proof.yard:proof-shutter');
await wait(() => false, 1.5);
expect(there('proof.yard', 'nib') === 0, `they are back at once: ${there('proof.yard', 'nib')}`);

// Beat after Beat they come back, by ways the hero can't see. What the save says and what is there are the same in the end.
for (let i = 0; i < 8; i++) {
  await beat();
  await wait(() => !Object.keys(w.life.due(w.here)).length, 25);
  w.settle();
  log.push(`${JSON.stringify(heads('proof.yard'))} there ${there('proof.yard', 'nib')}+${there('proof.yard', 'snips')}, to come ${JSON.stringify(w.life.due(w.here))}`);
}
expect(there('proof.yard', 'nib') >= 2, `eight Beats later there are ${there('proof.yard', 'nib')} Nibs`);

// A night, which is a Beat in the dark: whoever is to come has come by the time one can see.
await go('proof.porch:porch');
kill('proof.gallery', 'nib');
await wait(() => false, 1);
w.settle();
p.food = 9;
for (let i = 0; i < 6 && heads('proof.gallery').nib < 2; i++) {
  p.food = 9;
  dark = true;
  g.things.all.find((e) => e.planned === 'porch').interact.use(g);
  await wait(() => g.ui.busy, 2);
  await wait(() => !g.ui.busy, 8);
  known = null;
  dark = false;
  await wait(() => false, 1);
  log.push(`night ${i}: nights ${save.flags.nights}, ${JSON.stringify(heads('proof.gallery'))} there ${there('proof.gallery', 'nib')}, to come ${JSON.stringify(w.life.due(w.sites.get('proof.gallery')))}`);
}
w.settle();
expect(heads('proof.gallery').nib >= 1, `six nights later the gallery has ${heads('proof.gallery').nib} Nibs`);
if (w.sites.get('proof.gallery')?.awake) expect(there('proof.gallery', 'nib') === heads('proof.gallery').nib, `after a night the gallery holds ${there('proof.gallery', 'nib')} and should hold ${heads('proof.gallery').nib}`);

// Kinds that can't be spared: safe from others, back when the hero kills one, until two of the room's doors have been used.
const plan = w.atlas.rooms.get('proof.gallery').plan;
plan.kept = ['nib'];
save.rooms['proof.gallery'] = {};
await go('proof.gallery:proof-latch');
await wait(() => there('proof.gallery', 'nib') >= 2, 30);
expect(there('proof.gallery', 'nib') >= 2, `kept Nibs: only ${there('proof.gallery', 'nib')} there`);
const one = w.here.creatures().find((c) => c.species === 'nib');
if (!one) return { failed, popped, log, due: w.life.due(w.here), nibs: w.here.creatures().map((c) => [c.species, c.dead]) };
await wait(() => one.tags.has('kept'), 5);
const other = w.sites.get('proof.yard')?.creatures().find((c) => c.species === 'snips') ?? w.here.creatures().find((c) => c !== one);
expect(other && one.hit({ kind: 'bite', damage: 99, from: other, at: one.pos.clone(), dir: V(0, 0, 1), knock: 0 }, g) === 'none' && !one.dead, 'a kept Nib was eaten');
g.bus.emit('room', { id: 'proof.gallery', from: 'proof.porch', first: false, region: false });
expect(w.life.kept('proof.gallery', 'nib'), 'no longer kept after one door');
g.bus.emit('room', { id: 'proof.yard', from: 'proof.gallery', first: false, region: false });
expect(!w.life.kept('proof.gallery', 'nib'), 'still kept after two doors');
await wait(() => !one.tags.has('kept'), 4);
expect(!one.tags.has('kept'), 'the tag stays on');
delete plan.kept;
// Who turns up goes by how many Hands have let go.
const early = w.heads('moth.garden').linkman ?? 0;
expect(w.life.hardness('thrums.stair') === 0, `the Thrums start at ${w.life.hardness('thrums.stair')}, not kind`);
for (const h of ['#dyer', '#provost', '#treadler', '#reader']) save.events[h] = 1;
expect(w.life.hardness('thrums.stair') === 2 && !early && w.heads('moth.garden').linkman === 1, `four Hands gone, and the Mushroom Beds hold ${JSON.stringify(w.heads('moth.garden'))}`);
expect(!popped.length, `${popped.length} came or went in plain sight`);
g.unpick();
return { failed: failed.length ? failed : 'nothing', popped: popped.slice(0, 8), log };
