/**
 * The Mordant, in a pen with a vat of woad and a tank of clean water sunk in the floor: it warns, it is whatever it was last in, a rinse takes
 * the fight out of it, and it goes and gets dressed again. It eats, sleeps, dies and leaves nothing behind.
 *
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/mordant.js
 */
const { pen, run, V, cost, leftover } = await import('/tools/underloom/pen.ts');
const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
const { wearing } = await import('/src/prototypes/underloom/fauna/mordant.ts');
const { applyElement } = await import('/src/prototypes/underloom/sim/elements.ts');
const failed = [],
  out = {},
  p = g.player,
  DT = 1 / 30;
const expect = (ok, what) => void (ok || failed.push(what));
const vats = (...list) => pen(g, { half: 14, build: (m) => list.forEach(([x, z, dye]) => m.zone('water', x, 0, z, 4, 0.5, 4, { color: 0xffffff, ...(dye ? { dye } : {}) })) });
const newt = async (at, needs = {}) => {
  const a = await spawn(g, 'mordant', at);
  Object.assign(a.needs, { hunger: 0.1, tired: 0.1 }, needs);
  return a;
};

/* One of each colour: he walks up to it and stays. */
let s,
  a,
  t = 0;
for (const dye of ['red', 'blue', 'yellow']) {
  s = await vats([11, 11, dye]);
  g.cheats.god = false;
  p.hp = p.hpMax;
  p.matter.wet = p.matter.heat = 0;
  a = await newt(V(0, 0.05, 0));
  p.place(V(0, 0.05, 9), Math.PI);
  g.run(1);
  const calm = wearing(a);
  let told = 0,
    warned = 0,
    slid = false,
    acts = new Set();
  for (t = 0; t < 14; t += DT) {
    // Up to within three metres of it, from wherever it is looking.
    const d = Math.max(2.7, 9 - 2.4 * t);
    if (t < 2.6 || p.pos.distanceTo(a.pos) > 5) p.place(V(a.pos.x + Math.sin(a.yaw) * d, 0.05, a.pos.z + Math.cos(a.yaw) * d), Math.PI);
    g.run(DT);
    acts.add(a.act);
    if (a.act === 'windup') told += DT;
    else if (told) (warned ||= told), (told = 0);
    slid ||= p.groundSurface === 'glass';
  }
  out[dye] = { is: calm, warned: +warned.toFixed(2), lost: p.hpMax - p.hp, slid, acts: [...acts].join(' ') };
  expect(calm === dye, `next to a ${dye} vat it is ${calm}`);
  expect(warned >= 0.45, `${dye}: too little warning`);
  if (dye === 'yellow') expect(slid && p.hp === p.hpMax, 'yellow: the floor has its grip');
  else expect(p.hp < p.hpMax && p.hp > 1, `${dye}: cost ${p.hpMax - p.hp}`);
}

/* He goes by at a distance, or thinks better of it: nothing happens. */
s = await vats([11, 11, 'red']);
p.hp = p.hpMax;
p.matter.heat = 0;
a = await newt(V(0, 0.05, 0));
let shots = 0,
  was = '';
for (t = 0; t < 10; t += DT) {
  const z = t < 1.2 ? 9 - 3 * t : 5.4 + 3 * (t - 1.2);
  p.place(V(-5 + t, 0.05, Math.min(12, z)), Math.PI);
  g.run(DT);
  if (a.act === 'windup' && was !== 'windup') shots++;
  was = a.act;
}
out.passing = { shots, lost: p.hpMax - p.hp };
expect(!shots, 'it lets fly at people who have gone away');
g.cheats.god = true;

/* Red, put in the woad: blue. Put in clean water: nothing at all. */
s = await vats([-8, 0, 'red'], [8, 0, 'blue'], [0, 9, null]);
a = await newt(V(-4, 0.05, 0));
const seen = [wearing(a)];
a.pos.set(8, 0.05, 0);
await run(g, 1.5);
seen.push(wearing(a));
a.pos.set(0, 0.05, 9);
await run(g, 1.5);
seen.push(wearing(a));
await run(g, 0.8);
out.vats = { seen, act: a.act, doing: a.doing };
expect(seen.join() === 'red,blue,', 'dipped it went ' + seen.join(' > '));
expect(a.act === 'shame', 'rinsed it is not embarrassed');
p.place(V(0, 0.05, 4), 0);
let bite = 0;
for (t = 0; t < 4 && !wearing(a); t += DT) (g.run(DT), (bite = Math.max(bite, a.menace)));
expect(!bite, 'rinsed it still threatens');
for (; t < 40 && !wearing(a); t += 0.25) await run(g, 0.25);
out.dressed = { as: wearing(a), after: +t.toFixed(1) };
expect(wearing(a), 'it never gets dressed again');
applyElement(a, 'wet', 1, g, p);
await run(g, 1.6);
if (!wearing(a)) out.bucket = true;
else {
  a.pos.set(0, 0.05, -6);
  await run(g, 1.5);
  applyElement(a, 'wet', 1, g, p);
  await run(g, 0.6);
  out.bucket = !wearing(a);
}
expect(out.bucket, 'a bucket does not rinse it');

/* Kermes, or a Nib. */
s = await vats([11, 11, 'red']);
const before = new Set(g.scene.children);
a = await newt(V(0, 0.05, 0), { hunger: 0.95 });
const food = [];
for (const [x, z] of [[3, 0], [-2, 3], [0, -4]]) food.push(await spawn(g, 'kermes', V(x, 0.05, z)));
for (t = 0; t < 90 && !s.tally.meals; t += 0.25) await run(g, 0.25);
out.meal = { meals: s.tally.meals, seconds: t, hunger: +a.needs.hunger.toFixed(2) };
expect(s.tally.meals, 'it never eats');
for (const e of food) e.gone = true;

/* One thrown a long way off: it goes to see. */
a.needs.hunger = 0.1;
a.pos.set(-9, 0.05, 0);
// Its dinner has just gone off in its mouth, and that is all it can smell for a while.
await run(g, 6);
a.pos.set(-9, 0.05, 0);
const bait = await spawn(g, 'kermes', V(6, 0.05, 0));
bait.hit({ kind: 'throw', damage: 1, from: p, at: bait.pos.clone(), dir: V(0, 1, 0), knock: 0 }, g);
let nearest = 99;
const did = new Set();
await run(g, 14, () => (did.add(a.doing), void (nearest = Math.min(nearest, a.pos.distanceTo(V(6, 0, 0))))));
out.bait = { nearest: +nearest.toFixed(1), popped: bait.gone || bait.dead, heard: a.senses.heard?.kind, did: [...did] };
expect(nearest < 3.5, 'a burst Kermes does not bring it');

a.needs.tired = 0.98;
a.needs.hunger = 0.1;
const naps = s.tally.sleeps;
s.tally.ms = s.tally.steps = 0;
await run(g, 30, () => s.tally.sleeps > naps);
expect(s.tally.sleeps > naps, 'it never sleeps');
await run(g, 5);
out.msAStep = cost(g);
expect(out.msAStep < 0.35, 'too dear: ' + out.msAStep + ' ms');
for (let i = 0; i < 12 && !a.dead; i++) (a.hit({ kind: 'strike', damage: 9, from: p, at: a.pos.clone(), dir: V(0, 0, 1), knock: 4 }, g), g.run(0.3));
expect(a.dead, 'it cannot be killed');
await run(g, 2);
for (const c of [...s.creatures]) c.gone = true;
await run(g, 0.5);
out.left = leftover(g, before);
expect(!out.left.length, 'left behind: ' + out.left.join(', '));
return { ok: !failed.length, failed, ...out };
