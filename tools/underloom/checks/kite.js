/**
 * The Kite goes round, comes low enough for its stick to be jumped for, takes whoever has hold of it up to the high places and waits there; sleeps
 * flat and carries whoever stands on it; and leaves nothing: no bar, no deck, no string.
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/kite.js     (`failed` should say 'nothing')
 */
const { pen, run, V, cost, leftover, stone } = await import('/tools/underloom/pen.ts');
const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
const failed = [],
  out = {},
  expect = (ok, what) => void (ok || failed.push(what));
const s = await pen(g, {
  high: 40,
  half: 26,
  build: (m) => {
    m.box(14, 0, -12, 5, 9, 5, stone);
    m.box(-16, 0, 10, 6, 14, 6, stone);
  },
});
const bare = new Set(g.scene.children),
  bars = g.solids.bars.size,
  movers = g.solids.movers.length,
  p = g.player,
  away = V(22, 0, 22);
const a = await spawn(g, 'kite', V(0, 14, 0), { perches: [V(-16, 14, 10), V(14, 9, -12)] });
p.place(away, 0);
s.tally.ms = s.tally.steps = 0;
const stick = a.rig.winder;
let low = 99,
  high = 0,
  reach = 0;
await run(g, 80, () => {
  low = Math.min(low, stick.y);
  high = Math.max(high, a.pos.y);
  if (stick.y > 1.4 && stick.y < 3) reach += 0.25;
}, away);
Object.assign(out, { low: +low.toFixed(2), high: +high.toFixed(1), secondsInReach: reach, cost: cost(g) });
expect(low > 1 && low < 2.6, `its stick never comes to hand (${low.toFixed(1)} m)`);
expect(reach > 6, `only ${reach} s in reach`);
expect(out.cost < 0.35, `costs ${out.cost} ms`);

// Jump for it, with real legs: stand where it is going to be, and jump as it comes.
let got = false,
  tries = 0;
for (let k = 0; k < 3600 && !got; k++) {
  g.run(1 / 30);
  if (stick.y < 1.6 || stick.y > 2.5 || k % 45) continue;
  tries++;
  p.place(V(stick.x + a.vel.x * 0.6, 0, stick.z + a.vel.z * 0.6), a.yaw);
  g.run(0.12);
  g.input.press('jump');
  for (let n = 0; n < 30 && !got; n++) {
    g.run(1 / 30);
    if (n === 6) g.input.press('jump', false);
    got = p.move === 'pole';
  }
  g.input.press('jump', false);
}
out.tries = tries;
expect(got, 'could not be caught by jumping');
out.jumped = got;
// Or be put there: the jump is the hero's business.
if (!got) p.place(stick.clone().add(V(0, -1.5, 0)), a.yaw);
let top = 0,
  waited = 0;
const over = new Set();
p.hp = p.hpMax;
for (let k = 0; k < 900; k++) {
  g.run(1 / 20);
  if (p.move !== 'pole') break;
  top = Math.max(top, p.pos.y);
  if (/get off/.test(a.doing)) {
    waited += 0.05;
    over.add(p.pos.y > 11 ? 'tall' : 'short');
  }
}
Object.assign(out, { top: +top.toFixed(1), waited: +waited.toFixed(1), over: [...over], hero: p.move, lost: p.hpMax - p.hp });
expect(top > 14, `takes them only to ${top.toFixed(1)} m`);
expect(over.has('tall') && over.has('short'), 'does not wait over both the high places');
expect(p.move === 'pole', 'they fell off');
expect(p.hp === p.hpMax, 'it hurt');
p.place(away, 0);
g.run(2);
expect(a.rig.taut < 0.1, 'thinks that somebody is still there');

// Flat on a roof.
const b = await spawn(g, 'kite', V(0, 0.1, -14), { den: V(0, 0.1, -14), mood: 'asleep' });
g.run(4);
expect(b.act === 'sleep' && b.pos.y < 0.2, 'does not lie down');
p.place(V(0, 1.2, -14), 0);
g.run(8);
out.ride = { doing: b.doing, y: +b.pos.y.toFixed(1), hero: +p.pos.y.toFixed(1) };
expect(p.pos.y > 2.5 && p.pos.y - b.pos.y < 1.2, 'does not carry somebody who stands on it');
p.place(away, 0);

for (const c of [a, b]) c.hit({ kind: 'strike', damage: 99, from: p, at: c.pos.clone(), dir: V(0, 0, 1), knock: 1 }, g);
g.run(3);
expect(a.dead && a.pos.y < 3, 'does not come down when it is dead');
expect(g.solids.bars.size === bars, 'its stick can still be held');
a.gone = b.gone = true;
await run(g, 30, () => !leftover(g, bare).length);
out.left = leftover(g, bare);
expect(!out.left.length, 'something of it is left');
expect(g.solids.movers.length === movers, 'its back is still there');
out.failed = failed.length ? failed : 'nothing';
return out;
