/**
 * The Ermine, in a pen of loose lint with a raft of boards on it: it hunts by feel and warns first, a hero who stands still or stays on
 * boards is not there, it eats, flees fire, is ashamed on a floor, sleeps, dies, and leaves nothing behind.
 *
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/ermine.js
 */
const { pen, run, V, cost, leftover } = await import('/tools/underloom/pen.ts');
const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
const { prop } = await import('/src/prototypes/underloom/sim/props.ts');
const failed = [],
  out = {},
  p = g.player,
  DT = 1 / 30;
const expect = (ok, what) => void (ok || failed.push(what));
const lint = () =>
  pen(g, {
    half: 18,
    build: (m) => {
      m.box(0, -0.98, 0, 34, 1, 34, { tex: 'lint', solid: 'cloth', cell: 9 });
      m.zone('trigger', 0, -0.98, 0, 34, 1, 34, { id: 'lint' });
      m.box(9, 0, 4, 6, 0.3, 6, { tex: 'plank', solid: 'wood', cell: 9 });
    },
  });
/** The hero by the stick, so that he has feet. */
const dir = V(0, 0, 0);
const steer = (x, z, k = 1) => {
  g.camera.getWorldDirection(dir);
  const d = Math.atan2(x, z) - Math.atan2(dir.x, dir.z);
  g.input.virtual.y = Math.cos(d) * k;
  g.input.virtual.x = -Math.sin(d) * k;
};
const still = () => ((g.input.virtual.x = 0), (g.input.virtual.y = 0));
const ermine = async (at, needs = {}) => {
  const a = await spawn(g, 'ermine', at);
  Object.assign(a.needs, { hunger: 0.8, tired: 0.1 }, needs);
  return a;
};

/* He runs up and down: it comes, it warns, it bites, and it costs a stitch. */
let s = await lint();
const before = new Set(g.scene.children);
g.cheats.god = false;
p.place(V(0, 0.05, -4), 0);
p.hp = p.hpMax;
let a = await ermine(V(-11, 0.05, -7)),
  told = 0,
  warned = Infinity,
  bites = 0,
  bursts = 0,
  worst = 0,
  hp = p.hp,
  was = '',
  t = 0;
s.tally.ms = s.tally.steps = 0;
for (let to = 1; t < 45 && bites < 2; t += DT) {
  if (p.pos.x > 5) to = -1;
  if (p.pos.x < -9) to = 1;
  steer(to, (-4 - p.pos.z) * 0.4);
  g.run(DT);
  if (a.act === 'windup') told += DT;
  if (a.act === 'burst' && was !== 'burst') (bursts++, (warned = Math.min(warned, told)));
  if (a.act !== 'windup') told = 0;
  if (p.hp < hp) (bites++, (worst = Math.max(worst, hp - p.hp)));
  hp = p.hp;
  was = a.act;
  if (p.hp < 3) p.hp = hp = p.hpMax;
}
out.hunt = { seconds: +t.toFixed(1), bursts, bites, warned: +warned.toFixed(2), worst };
expect(bites > 0, 'it never catches a runner');
expect(warned >= 0.45, 'too little warning');
expect(worst <= 1, 'one bite costs ' + worst);

/* He stops as it comes. It has a feel round, asks, gets no answer and goes. */
for (let to = 1, u = 0; u < 20 && !(a.act === 'run' && a.target === p && a.pos.distanceTo(p.pos) < 7); u += DT) {
  if (p.pos.x > 5) to = -1;
  if (p.pos.x < -9) to = 1;
  steer(to, (-4 - p.pos.z) * 0.4);
  g.run(DT);
}
still();
let asked = false,
  near = 99;
for (t = 0; t < 14; t += DT) {
  g.run(DT);
  if (t < 1.2) p.hp = hp = p.hpMax; // what was already on its way
  asked ||= a.act === 'peep';
  near = Math.min(near, a.pos.distanceTo(p.pos));
}
out.still = { asked, near: +near.toFixed(1), lost: hp - p.hp, then: a.doing };
expect(asked, 'it does not come and ask');
expect(p.hp === hp, 'standing still does not hide him');

/* Boards are dry land. */
s = await lint();
p.place(V(9, 0.35, 4), 0);
p.hp = p.hpMax;
a = await ermine(V(2, 0.05, 2), { hunger: 0.95 });
let menace = 0;
for (t = 0; t < 12; t += DT) {
  const r = Math.hypot(p.pos.x - 9, p.pos.z - 4);
  r > 1.3 ? steer(9 - p.pos.x, 4 - p.pos.z) : steer(Math.cos(t), Math.sin(t));
  g.run(DT);
  if (a.target === p) menace = Math.max(menace, a.menace);
}
still();
out.boards = { menace: +menace.toFixed(2), lost: p.hpMax - p.hp };
expect(p.hp === p.hpMax, 'boards do not keep him safe');
g.cheats.god = true;

/* Supper. */
s = await lint();
a = await ermine(V(-6, 0.05, 0), { hunger: 0.9 });
a.den = V(-10, 0.05, -5);
const nibs = [];
for (const [x, z] of [[1, 0], [-1, 6], [-3, -7]]) nibs.push(await spawn(g, 'nib', V(x, 0.05, z)));
for (t = 0; t < 150 && !s.tally.meals; t += 0.25) await run(g, 0.25);
out.nib = { eaten: s.tally.meals, seconds: t, hunger: +a.needs.hunger.toFixed(2) };
expect(s.tally.meals, 'it never caught a Nib');
for (const n of nibs) n.gone = true;

/* A fire set down beside it. */
const fire = prop(g, 'brazier', a.pos.clone().add(V(1.4, 0.1, 0)));
near = a.pos.distanceTo(fire.pos);
await run(g, 4);
out.fire = { from: +near.toFixed(1), to: +a.pos.distanceTo(fire.pos).toFixed(1) };
expect(a.pos.distanceTo(fire.pos) > 5, 'it does not mind a fire');
fire.gone = true;

/* Bed. */
a.needs.tired = 0.98;
a.needs.hunger = 0.1;
a.needs.fear = 0;
const naps = s.tally.sleeps;
await run(g, 40, () => a.asleep);
out.sleeps = a.asleep || s.tally.sleeps > naps || a.doing;
expect(out.sleeps === true, 'it never sleeps');
out.msAStep = cost(g);
expect(out.msAStep < 0.35, 'too dear: ' + out.msAStep + ' ms');

/* On a floor. */
a.asleep = false;
a.needs.tired = 0.1;
a.pos.set(9, 0.35, 4);
a.vel.set(0, 0, 0);
let fast = 0,
  shame = false;
for (t = 0; t < 14 && !(shame && a.around.lint(a.pos)); t += 0.1) {
  await run(g, 0.1);
  shame ||= a.act === 'shame';
  if (t > 0.6) fast = Math.max(fast, Math.hypot(a.vel.x, a.vel.z));
}
out.floor = { shame, fast: +fast.toFixed(1), seconds: +t.toFixed(1) };
expect(shame, 'it is not ashamed of itself');
expect(t < 14, 'it does not find its way back into the lint');

/* The end of it. */
const hit = (d, kind = 'strike') => a.hit({ kind, damage: d, from: p, at: a.pos.clone(), dir: V(0, 0, 1), knock: 4 }, g);
await run(g, 2);
a.hp = a.hpMax;
hit(10);
out.throughLint = +(a.hpMax - a.hp).toFixed(1);
for (let i = 0; i < 40 && !a.dead; i++) (hit(12, 'plunge'), g.run(0.3));
expect(a.dead, 'it cannot be killed');
await run(g, 2);
for (const c of [...s.creatures]) c.gone = true;
g.run(0.2);
out.left = leftover(g, before);
expect(out.left.length < 2, 'left behind: ' + out.left.join(', '));
return { ok: !failed.length, failed, ...out };
