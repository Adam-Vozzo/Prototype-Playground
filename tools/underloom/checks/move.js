// The hero on a bare test course: how high, how far, how solid. Run by scripts/test-underloom-move.mjs.
// Everything drives the real controller through g.input, the way a player does.
const src = '/src/prototypes/underloom/';
const { Mason } = await import(src + 'areas/mason.ts');
const p = g.player,
  i = g.input,
  V = p.pos.constructor,
  out = [];
const { thing } = await import(src + 'game/registry.ts');
const Node = g.scene.constructor;
const check = (name, value, lo, hi) => out.push({ name, value: typeof value === 'number' ? +value.toFixed(3) : value, lo, hi, ok: value >= lo && value <= hi });

/* a course with nothing alive in it */
g.things.clear(p);
g.area.update = undefined;
g.area.floor = -60;
// The clock doesn't run between steps here, so curtains open at once.
g.ui.fade = async (mid) => void mid();
g.solids.clear();
const m = new Mason(g.solids, g.light);
const st = (solid = 'stone') => ({ tex: 'stone', solid, cell: 50 });
m.box(0, -1, 0, 120, 1, 120, st()); // floor, top at 0
m.box(-20, 0, 0, 4, 2.8, 4, st()); // ledge just past a jump
m.box(-30, 0, 0, 4, 1.1, 4, st()); // vault
m.box(-20, 0, 20, 1, 12, 6, st()); // chimney, 2.6 m wide
m.box(-23.6, 0, 20, 1, 12, 6, st());
m.box(20, 0, 0, 1, 12, 10, st('cork')); // pin wall, face at x = 19.5
m.stairs(0, 0, 20, 3, 0.3, 0.4, 12, st());
m.box(0, 0, 26.8, 3, 3.6, 4, st());
m.box(40, 30, 0, 6, 0.3, 6, st()); // thin floor, high up
m.box(30, 0, 30, 6, 0.8, 6, st('drum'));
m.box(40, 0, 30, 6, 0.4, 6, st('spikes'));
m.at(-40, 0, 20, 0, () => m.quad([-3, 0, 0], [3, 0, 0], [3, 6, -12], [-3, 6, -12], { ...st(), solid: 'stone' })); // ramp rising to -z
m.box(-40, 0, 2, 6, 6, 12, st());
m.box(10, 0, -30, 8, 5, 1, st()); // rooms for the camera
m.box(10, 0, -24, 8, 5, 1, st());
m.box(5.5, 0, -27, 1, 5, 7, st());
m.box(14.5, 0, -27, 1, 5, 7, st());
m.box(10, 2.4, -27, 10, 0.4, 7, st());
m.box(10, 1.0, -40, 3, 0.6, 6, st()); // crawl space, 1.0 m high
m.box(8.2, 0, -40, 0.6, 1.6, 6, st());
m.box(11.8, 0, -40, 0.6, 1.6, 6, st());
m.box(-40, 0, -30, 8, 8, 1, st('web'));
m.box(-20, 0, -30, 8, 4, 1, st('glass'));
m.hold([45, 6, -20], [51, 6, -20], 'rail');
m.hold([45, 0, -30], [45, 5, -30], 'pole');
m.zone('water', 40, 0, -50, 10, 3, 10);
m.zone('updraft', -50, 0, -50, 4, 14, 4, { force: 26 });
const lift = m.place(m.part(() => m.box(0, 0, 0, 4, 0.4, 4, st('metal')), true), 0, 0, -20);
g.scene.add(m.group);
await m.finish();
g.solids.tick(1 / 60);

/** Own these stitches and no others. The Sampler lends them all; most of these checks want all but the turn in the air, which would answer first. */
const { stitches } = await import(src + 'world/plan/stitches.ts');
const own = (...ids) => {
  p.lent = false;
  p.stitches = new Set(ids);
};
const most = Object.keys(stitches).filter((s) => s !== 'bias');
own(...most);

const stop = () => {
  i.virtual.x = i.virtual.y = 0;
  i.virtual.down.clear();
};
/** Stand at a point, looking along yaw, with nothing going on. */
const at = (x, y, z, yaw = 0, wait = 0.3) => {
  stop();
  p.place(new V(0, 0, 0), yaw);
  p.hp = p.hpMax = 5;
  p.thread = 9;
  g.run(1.3);
  p.place(new V(x, y, z), yaw);
  g.rigging.reset(g);
  g.run(wait);
};
const tap = (a, s = 1 / 60) => {
  i.press(a);
  g.run(s);
  i.press(a, false);
};
const until = (s, test, each) => {
  let t = 0;
  while (t < s) {
    each?.();
    g.run(1 / 60);
    t += 1 / 60;
    if (test()) return t;
  }
  return Infinity;
};
const flatFrom = (a) => Math.hypot(p.pos.x - a.x, p.pos.z - a.z);

/* ---- jumping ---- */
{
  at(0, 0, 0);
  let top = 0;
  i.press('jump');
  const air = until(2, () => p.grounded && top > 0.5, () => (top = Math.max(top, p.pos.y)));
  check('standing jump height, m', top, 1.7, 1.95);
  check('standing jump airtime, s', air, 0.6, 0.9);
  at(0, 0, 0);
  top = 0;
  tap('jump', 0.08);
  until(1, () => p.grounded, () => (top = Math.max(top, p.pos.y)));
  check('tapped jump height, m', top, 0.7, 1.5);
  const long = (dash) => {
    at(0, 0, -40);
    i.virtual.y = 1;
    if (dash) i.press('dash');
    g.run(0.8);
    const a = p.pos.clone();
    i.press('jump');
    g.run(0.1);
    until(2, () => p.grounded);
    const d = flatFrom(a);
    stop();
    return d;
  };
  check('running jump, m', long(false), 3.7, 4.6);
  check('sprint jump, m', long(true), 6.3, 7.7);
  // Run, brake.
  at(0, 0, -40);
  i.virtual.y = 1;
  check('time to 90% of run speed, s', until(1, () => Math.hypot(p.vel.x, p.vel.z) > 5.4), 0.03, 0.15);
  g.run(0.5);
  const a = p.pos.clone();
  stop();
  g.run(0.5);
  check('braking distance from a run, m', flatFrom(a), 0.05, 0.45);
}
/* ---- coyote time ---- */
{
  let late = 0;
  for (let n = 1; n <= 14; n++) {
    at(-20, 2.8, 0, Math.PI / 2);
    i.virtual.y = 1;
    until(2, () => !p.grounded);
    g.run((n - 1) / 60);
    const y = p.pos.y;
    i.press('jump');
    g.run(0.1);
    if (p.pos.y > y + 0.5) late = n / 60;
    else break;
  }
  check('latest jump after leaving an edge, s', late, 0.08, 0.15);
  // Buffer: jump pressed before landing.
  let early = 0;
  for (let n = 1; n <= 14; n++) {
    at(0, 0, 0);
    i.press('jump');
    g.run(0.35);
    i.press('jump', false);
    // time the landing once, then press n steps before it
    const fall = until(2, () => p.grounded);
    at(0, 0, 0);
    i.press('jump');
    g.run(0.35);
    i.press('jump', false);
    g.run(fall - n / 60);
    i.press('jump');
    g.run(0.25);
    if (!p.grounded && p.pos.y > 0.4) early = n / 60;
    else break;
  }
  check('earliest jump before landing, s', early, 0.08, 0.16);
}
/* ---- dash and slide ---- */
{
  at(0, 0, -40);
  const a = p.pos.clone();
  i.virtual.y = 1;
  tap('dash');
  until(1, () => p.move !== 'dash');
  check('dash length, m', flatFrom(a), 2.5, 3.2);
  at(0, 0, -40);
  i.press('jump');
  g.run(0.25);
  const b = p.pos.clone();
  i.virtual.y = 1;
  tap('dash');
  until(1, () => p.move !== 'dash');
  check('air dash length, m', flatFrom(b), 2.4, 3.2);
  check('air dash height lost, m', Math.abs(p.pos.y - b.y), 0, 0.25);
  // One in the air only.
  g.run(0.02);
  i.press('dash', false);
  g.run(0.05);
  at(0, 20, -40, 0, 0.05);
  i.virtual.y = 1;
  tap('dash');
  g.run(0.5);
  tap('dash');
  check('second air dash refused', p.move === 'dash' ? 1 : 0, 0, 0);
  // Slide under something 1 m high.
  at(10, 0, -49);
  i.virtual.y = 1;
  i.press('dash');
  g.run(0.35);
  i.press('crouch');
  g.run(2.2);
  check('slide or crawl through a 1 m gap: got to z', p.pos.z, -36.5, -10);
  // Slide jump.
  at(0, 0, -40);
  i.virtual.y = 1;
  i.press('dash');
  g.run(0.5);
  i.press('crouch');
  g.run(0.15);
  check('slides', p.move === 'slide' ? 1 : 0, 1, 1);
  const c = p.pos.clone();
  i.press('jump');
  g.run(0.1);
  until(2, () => p.grounded);
  check('slide jump, m', flatFrom(c), 6.6, 9.6);
}
/* ---- speed carried through a jump ---- */
{
  own('running');
  const play = g.sound.play, accents = [];
  g.sound.play = (name, at, opts) => {
    if (name === 'jump-thread') accents.push(opts.gain);
    play.call(g.sound, name, at, opts);
  };
  at(0, 0, -40);
  i.virtual.y = 1;
  g.run(0.7);
  i.press('dash');
  g.run(4 / 60);
  i.press('crouch');
  g.run(4 / 60);
  i.press('crouch', false);
  const from = p.pos.clone();
  i.press('jump');
  g.run(1 / 60);
  check('dash, slide, jump: launch speed, m/s', p.vel.z, 13.6, 14.5);
  check('thread sounds on the launch step', accents[0] ?? 0, 1, 1);
  g.run(0.45);
  i.press('jump', false);
  until(1, () => p.grounded);
  const speed = p.vel.z;
  i.press('jump');
  g.run(1 / 60);
  check('hop keeps the landing speed, m/s lost', speed - p.vel.z, 0, 0.1);
  check('hop sounds on take-off, quieter', accents[1] ?? 0, 0.4, 0.75);
  until(1, () => p.grounded);
  check('two jumps from a dash-slide, m', flatFrom(from), 14.8, 15.8);
  i.press('jump', false);
  g.run(0.3);
  tap('jump');
  check('a plain sprint jump adds no accent', accents.length, 2, 2);
  until(1, () => p.grounded);
  g.run(0.3);
  i.press('jump');
  g.run(0.45);
  i.press('jump', false);
  g.run(0.15);
  i.press('jump');
  until(0.2, () => p.vel.y > 5);
  check('a buffered sprint hop also sounds', accents[2] ?? 0, 0.4, 0.75);
  g.sound.play = play;

  // The same slide down the long ramp: the jump mustn't add to its top speed.
  at(-40, 6, 6.5);
  i.virtual.y = 1;
  i.press('dash');
  g.run(0.1);
  i.press('crouch');
  g.run(0.58);
  check('downhill slide reaches its limit, m/s', p.vel.z, 19.9, 20);
  i.press('jump');
  g.run(1 / 60);
  check('downhill slide jump keeps the limit, m/s', p.vel.z, 19.9, 20);
  own(...most);
}
/* ---- walls and ledges ---- */
{
  // Chimney between x = -23.1 and x = -20.5.
  at(-21.8, 0, 20, Math.PI / 2);
  let right = 1;
  i.virtual.y = 1;
  tap('jump', 0.3);
  const tops = [];
  for (let k = 0; k < 6 && p.pos.y < 11.5; k++) {
    g.rigging.yaw = right > 0 ? Math.PI / 2 : -Math.PI / 2;
    until(1, () => p.move === 'cling');
    tops.push(p.pos.y);
    tap('jump', 0.2);
    right = -right;
  }
  const gains = tops.slice(1).map((y, k) => y - tops[k]);
  check('wall jump gain, m (smallest)', Math.min(...gains), 1.05, 2);
  check('chimney climbed, m', p.pos.y, 8, 99);
  // One wall alone mustn't be a ladder.
  at(18.6, 0, 0, Math.PI / 2);
  i.virtual.y = 1;
  let best = 0;
  for (let k = 0; k < 90 * 4; k++) {
    if (k % 20 === 0) i.press('jump');
    if (k % 20 === 10) i.press('jump', false);
    g.run(1 / 60);
    best = Math.max(best, p.pos.y);
  }
  check('one wall is not a ladder: highest, m', best, 2, 6);
  // Slides slowly down a wall.
  at(19.1, 8, 0, Math.PI / 2, 0);
  i.virtual.y = 1;
  g.run(1.5);
  check('clings', p.move === 'cling' ? 1 : 0, 1, 1);
  check('wall slide speed, m/s', -p.vel.y, 1.5, 3);
  // Glass refuses.
  at(-20, 3, -28.9, Math.PI, 0);
  i.virtual.y = 1;
  g.run(0.25);
  check('glass gives no grip', p.move === 'cling' ? 1 : 0, 0, 0);
  // Web climbs.
  at(-40, 0, -28.9, Math.PI);
  i.virtual.y = 1;
  tap('jump', 0.3);
  check('climbs an 8 m web and over the top, s', until(4, () => p.grounded && p.pos.y > 7.9), 1.2, 2.5);
  // Ledge 2.8 m up: only with hands.
  at(-20, 0, 4, Math.PI);
  i.virtual.y = 1;
  g.run(0.12);
  i.press('jump');
  let hung = 0;
  const t = until(3, () => p.grounded && p.pos.y > 2.5, () => (hung += p.move === 'ledge' ? 1 / 60 : 0));
  check('2.8 m ledge: time to stand on top, s', t, 0.4, 1.4);
  check('of which on the ledge, s', hung, 0.1, 0.6);
  check('plain pull-up exit, m/s', -p.vel.z, 4.7, 4.9);
  at(-20, 0, 4, Math.PI);
  i.virtual.y = 1;
  g.run(0.12);
  i.press('jump');
  until(1, () => p.move === 'ledge');
  i.press('dash');
  until(1, () => p.grounded);
  check('sprint held over the lip, m/s', -p.vel.z, 9.4, 9.6);
  i.press('jump', false);
  g.run(1 / 60);
  i.press('jump');
  g.run(1 / 60);
  check('sprint kept into the next jump, m/s', -p.vel.z, 9.4, 9.6);
  // Hang, and drop.
  at(-20, 0, 2.6, Math.PI);
  i.virtual.y = 0.6;
  i.press('jump');
  until(2, () => p.move === 'ledge');
  i.virtual.y = 0;
  g.run(0.5);
  check('hangs until told: hands above feet, m', p.move === 'ledge' ? 2.8 - p.pos.y : 0, 1, 1.2);
  tap('crouch');
  g.run(0.7);
  check('lets go with crouch', p.pos.y, -0.1, 0.1);
}
/* ---- floors ---- */
{
  at(40, 80, 0, 0, 0);
  let fast = 0;
  until(4, () => p.grounded || p.pos.y < 20, () => (fast = Math.max(fast, -p.vel.y)));
  check('terminal speed, m/s', fast, 24, 28);
  check('stops on a 0.3 m floor at that speed', p.pos.y, 30.25, 30.35);
  at(-40, 6, 6, 0);
  i.virtual.y = 1;
  let hops = 0;
  until(3, () => p.pos.z > 21, () => (hops += p.grounded ? 0 : 1));
  check('steps airborne running down a ramp', hops, 0, 1);
  at(0, 0, 18);
  i.virtual.y = 1;
  let gaps = 0,
    slowest = 9;
  const s = until(4, () => p.pos.y > 3.55, () => {
    gaps += p.grounded ? 0 : 1;
    if (p.pos.z > 20) slowest = Math.min(slowest, Math.hypot(p.vel.x, p.vel.z));
  });
  check('stairs: time up 3.6 m, s', s, 0.4, 1.6);
  check('stairs: steps airborne', gaps, 0, 2);
  check('stairs: slowest on the way, m/s', slowest, 5.2, 6.5);
  at(-1, 0, 18.6, 0.38);
  i.virtual.y = 1;
  check('stairs at a slant: time up, s', until(4, () => p.pos.y > 3.55), 0.4, 1.7);
  // The drum.
  at(30, 5, 30, 0, 0);
  until(2, () => p.vel.y > 5);
  let top = 0;
  until(1.5, () => p.vel.y < 0, () => (top = Math.max(top, p.pos.y - 0.8)));
  check('drum bounce, m', top, 2.6, 4);
  // Spikes: hurt once, thrown clear.
  at(40, 3, 30, 0, 0);
  g.run(0.8);
  check('spikes take one stitch', p.hp, 4, 4);
  check('spikes are not a floor', p.move === 'ground' && p.pos.y > 0.3 ? 1 : 0, 0, 0);
}
/* ---- riding ---- */
{
  const x0 = 0,
    z0 = -20;
  let t = 0;
  const move = () => {
    t += 1 / 60;
    lift.node.position.set(x0 + Math.sin(t) * 5, 1 + Math.sin(t * 1.7) * 1.5 + 1, z0);
    lift.node.rotation.y = t * 0.9;
  };
  move();
  g.solids.tick(1 / 60);
  stop();
  p.place(new V(lift.node.position.x + 1, lift.node.position.y + 0.5, z0), 0);
  for (let k = 0; k < 30; k++) (move(), g.run(1 / 60));
  const local = lift.node.worldToLocal(p.pos.clone());
  let drift = 0,
    off = 0;
  for (let k = 0; k < 600; k++) {
    move();
    g.run(1 / 60);
    drift = Math.max(drift, lift.node.worldToLocal(p.pos.clone()).distanceTo(local));
    off += p.grounded ? 0 : 1;
  }
  check('drift on a turning lift over 10 s, m', drift, 0, 0.12);
  check('steps it lost the lift', off, 0, 0);
  const vx = Math.cos(t) * 5;
  i.press('jump');
  move();
  g.run(1 / 60);
  check('jump keeps the lift speed, m/s off', Math.abs(p.vel.x - vx), 0, 2.2);
  stop();
}
/* ---- bars, pins, line ---- */
{
  at(48, 7.5, -20, 0, 0);
  g.run(0.8);
  check('lands and stays on a rail', p.move === 'pole' && p.pole.stance === 'stand' ? p.pos.y : 0, 5.95, 6.1);
  tap('crouch');
  g.run(0.6);
  check('hangs under it', p.move === 'pole' && p.pole.stance === 'hang' ? 6 - p.pos.y : 0, 1.1, 1.3);
  i.virtual.y = 1;
  let turn = 0,
    last = 0;
  for (let k = 0; k < 480; k++) {
    g.run(1 / 60);
    if (!p.pole) break;
    let d = p.pole.turn - last;
    if (d < -3) d += Math.PI * 2;
    if (d > 3) d -= Math.PI * 2;
    turn += d;
    last = p.pole.turn;
  }
  check('swings right round it, turns in 8 s', turn / Math.PI / 2, 1, 14);
  at(45, 0, -33);
  i.virtual.y = 1;
  tap('jump', 0.3);
  until(1, () => p.move === 'pole');
  g.run(2.4);
  check('climbs a 5 m pole to stand on top', p.pos.y, 4.95, 5.1);

  // Throw a pin 2 m up the cork, land on it.
  at(12, 0, 0, Math.PI / 2);
  i.press('aim');
  g.run(0.3);
  g.rigging.pitch = -0.12;
  g.run(0.2);
  i.press('aim', false);
  g.run(0.6);
  const pin = g.things.tagged('pin')[0];
  check('pin sticks as a pole', pin?.bar ? 1 : 0, 1, 1);
  check('pins left in hand', p.pins, 2, 2);
  if (pin?.bar) {
    const b = pin.bar;
    check('pole length, m', b.a.distanceTo(b.b), 1, 1.3);
    check('pole is level, m of rise', Math.abs(b.b.y - b.a.y), 0, 0.2);
    check('pole height, m', b.a.y, 1.2, 4);
    stop();
    p.place(new V(b.b.x + 0.1, b.b.y + 1.4, b.b.z + 0.25), 0);
    g.run(0.7);
    check('perches on it', p.move === 'pole' && p.pole.stance === 'stand' ? p.pos.y - b.b.y : 9, -0.3, 0.15);
    check('it bends', b.load, 0.05, 0.3);
    const y = p.pos.y;
    let top = 0;
    i.press('jump');
    until(1, () => p.vel.y < 0 && p.move !== 'pole', () => (top = Math.max(top, p.pos.y - y)));
    check('jump from a pin, m', top, 2, 2.9);
    at(12, 0, 0, Math.PI / 2);
    pin.recall();
    g.run(1.2);
    check('recalled', p.pins + g.things.tagged('pin').length * 10, 3, 3);
  }
  // Stone turns it away.
  at(-14, 0, 0, -Math.PI / 2);
  i.press('aim');
  g.run(0.3);
  i.press('aim', false);
  g.run(0.8);
  check('clinks off stone', g.things.tagged('pin').some((e) => e.bar) ? 1 : 0, 0, 0);
  g.things.tagged('pin').forEach((e) => e.recall());
  g.run(1.5);

  // A pin left lying can be stolen, and still comes when it is called.
  at(18.2, 0, 0, Math.PI / 2);
  i.press('aim');
  g.run(0.4);
  i.press('aim', false);
  g.run(0.6);
  const taken = g.things.tagged('pin')[0];
  check('a stuck pin can be carried off', taken?.carry ? 1 : 0, 1, 1);
  if (taken) {
    g.run(0.3);
    check('but the hero is offered it back, not to lift it', p.using === taken && /back/i.test(taken.interact.label) ? 1 : 0, 1, 1);
    const thief = { ...taken, id: -1, kind: 'thief', tags: new Set(['creature']), pos: new V(12, 0, 0), vel: new V(), yaw: 0 };
    taken.carriedBy = thief;
    taken.pos.set(12, 0.8, 0);
    g.run(0.2);
    check('it leaves the wall in their claws, m off', taken.node.position.distanceTo(new V(12, 0.8, 0)), 0, 0.6);
    check('and is no longer a pole', taken.bar ? 1 : 0, 0, 0);
    check('nor offered', p.using === taken ? 1 : 0, 0, 0);
    taken.recall();
    g.run(2);
    check('called, it comes out of them', p.pins === 3 && !taken.carriedBy ? 1 : 0, 1, 1);
  }
  g.run(1.5);

  // Swing on the rail from 5 m away: a pendulum keeps its energy.
  g.solids.bars.clear();
  m.hold([-3, 14, -60 + 30], [3, 14, -60 + 30], 'cable');
  at(0, 6, -37, 0, 0);
  for (let k = 0; k < 30; k++) {
    g.rigging.pitch = -0.7;
    p.pos.set(0, 7, -37);
    p.vel.set(0, 0, 0);
    g.run(1 / 60);
  }
  i.press('line');
  g.run(0.3);
  check('line latches and swings', p.move === 'swing' ? 1 : 0, 1, 1);
  const E = () => 0.5 * p.vel.lengthSq() + g.tuning.line.weight * p.pos.y;
  until(2, () => p.line?.taut > 0.95);
  g.run(0.05);
  const hand = () => p.pos.clone().setY(p.pos.y + 1.2);
  const L0 = hand().distanceTo(new V(0, 14, -30));
  const e0 = E(),
    base = g.tuning.line.weight * (14 - 1.2 - L0);
  let peak = 0;
  for (let k = 0; k < 240; k++) {
    g.run(1 / 60);
    peak = Math.max(peak, p.vel.length());
  }
  check('swing energy left after 4 s', (E() - base) / (e0 - base), 0.55, 1.05);
  check('rope length held, m off', Math.abs(hand().distanceTo(new V(0, 14, -30)) - L0), 0, 0.2);
  check('swing speed, m/s', peak, 7, 24);
  i.press('line', false);
  g.run(0.05);
  check('lets go', p.move === 'air' ? 1 : 0, 1, 1);
  g.run(2);
}
/* ---- plunge ---- */
{
  const e = {
    id: 9e6,
    kind: 'dummy',
    tags: new Set(['creature']),
    pos: new V(0, 0, -45),
    vel: new V(),
    yaw: 0,
    radius: 0.5,
    height: 1,
    node: new g.scene.constructor(),
    gone: false,
    lockable: true,
    took: [],
    update() {},
    hit(h) {
      e.took.push(h.kind);
      return 'hurt';
    },
  };
  g.things.add(e);
  at(0, 4.2, -44.2, Math.PI, 0);
  p.thread = 2;
  i.press('crouch');
  tap('strike');
  until(1.5, () => e.took.length);
  let top = 0;
  i.press('crouch', false);
  until(1.5, () => p.vel.y < 0, () => (top = Math.max(top, p.pos.y - 1)));
  check('plunge finds what is under it', e.took[0] === 'plunge' ? 1 : 0, 1, 1);
  check('and bounces, m', top, 1.9, 3);
  check('and earns thread', p.thread, 3, 3);
  at(0, 0, -43.4, Math.PI);
  e.took.length = 0;
  for (let k = 0; k < 3; k++) {
    tap('strike');
    g.run(0.3);
  }
  g.run(0.5);
  check('three strikes land three blows', e.took.length, 3, 3);
  e.gone = true;
  g.run(0.1);
}
/* ---- hands, hurts and things ---- */
{
  const make = (kind, tags, x, y, z, more = {}) => {
    const e = { ...thing(kind, new Node(), tags, new V(x, y, z)), took: [], ...more };
    e.update ??= () => e.node.position.copy(e.pos);
    e.hit ??= (h) => (e.took.push(h), 'hurt');
    return g.things.add(e);
  };
  const hurt = (damage, knock = 6) => p.hit({ kind: 'slash', damage, from: null, at: p.pos.clone(), dir: new V(0, 0, 1), knock }, g);

  at(0, 0, -40);
  check('a blow lands', hurt(1) === 'hurt' ? p.hp : 9, 4, 4);
  g.run(0.3);
  check('knocked back, m', flatFrom(new V(0, 0, -40)), 0.3, 3);
  check('mercy after a blow', hurt(1) === 'none' ? p.hp : 9, 4, 4);
  g.run(1.5);
  check('and then none', hurt(1) === 'hurt' ? p.hp : 9, 3, 3);
  at(0, 0, -40);
  p.hp = 2;
  p.thread = 9;
  i.press('mend');
  const mend = until(3, () => p.hp > 2);
  check('mending takes, s', mend, 0.6, 1.6);
  check('thread left after mending', p.thread, 0, 5);

  // Bitten and held: mashing gets out, waiting doesn't.
  at(0, 0, -40);
  const jaw = make('jaw', ['creature'], 0, 0, -36),
    mouth = new Node();
  mouth.position.set(0, 1.5, -37);
  g.scene.add(mouth);
  check('can be seized', p.seize(jaw, mouth) ? 1 : 0, 1, 1);
  g.run(0.8);
  check('stays seized', p.seizedBy === jaw ? 1 : 0, 1, 1);
  check('held in the mouth, m off', p.pos.distanceTo(new V(0, 0.78, -37)), 0, 0.1);
  let mashed = 0;
  for (; mashed < 20 && p.seizedBy; mashed++) {
    tap(mashed % 2 ? 'strike' : 'jump');
    g.run(0.1);
  }
  check('presses to struggle free', mashed, 5, 12);
  check('and hurts the jaw doing it', jaw.took.length, 1, 1);
  // However they fight it, it ends: soon with quick hands, later with slow ones, and badly with none.
  const heldFor = (each, bite = 0) => {
    at(0, 0, -40);
    g.run(1.6);
    if (!p.seize(jaw, mouth)) return 99;
    let t = 0;
    while (t < 15 && p.seizedBy && p.hp > 0) {
      each?.(Math.round(t * 60));
      if (bite && Math.round(t * 60) % 90 === 89) hurt(bite, 0);
      g.run(1 / 60);
      t += 1 / 60;
    }
    stop();
    return t;
  };
  const press = (every) => (n) => i.press('jump', n % every < 3);
  check('caught, two presses a second: free after, s', heldFor(press(30)), 3, 5);
  check('five a second, s', heldFor(press(12)), 1.2, 2.5);
  check('throwing the stick about, s', heldFor((n) => (i.virtual.x = n % 24 < 12 ? 1 : -1)), 1, 3.5);
  check('doing nothing: dead after, s', heldFor(null, 1), 5, 10);
  check('and not before', p.hp, 0, 0);
  jaw.gone = true;
  mouth.removeFromParent();

  // Pick up, put down, throw.
  at(0, 0, -40);
  const box = make('box', [], 0, 0, -39.1, { carry: true, mass: 6, radius: 0.25, height: 0.5 });
  box.update = (dt) => {
    if (box.carriedBy) return;
    box.vel.y -= 20 * dt;
    box.pos.addScaledVector(box.vel, dt);
    if (box.pos.y < 0) box.pos.y = box.vel.x = box.vel.z = box.vel.y = 0;
  };
  g.run(0.1);
  check('offers the thing in front', p.using === box ? 1 : 0, 1, 1);
  tap('use');
  g.run(0.4);
  check('carries it', p.carrying === box && box.carriedBy === p ? 1 : 0, 1, 1);
  i.press('use');
  g.run(0.5);
  i.press('use', false);
  check('puts it down', !p.carrying && !box.carriedBy ? flatFrom(box.pos) : 9, 0.3, 1);
  g.run(0.2);
  tap('use');
  g.run(0.2);
  tap('strike');
  g.run(1.2);
  check('throws it, m', !p.carrying ? flatFrom(box.pos) : 0, 4, 20);
  // The line fetches light things.
  at(0, 0, -40);
  box.pos.set(0, 0, -33);
  box.vel.set(0, 0, 0);
  g.rigging.pitch = 0.2;
  g.run(0.2);
  tap('line');
  g.run(0.9);
  check('the line fetches it', p.carrying === box ? 1 : 0, 1, 1);
  box.gone = true;
  g.run(0.1);
  check('lets go of what is gone', p.carrying ? 1 : 0, 0, 0);

  // Heavy things: you go to them.
  at(0, 0, -40);
  const ox = make('ox', ['creature'], 0, 0, -30, { mass: 200, radius: 0.6, height: 2, lockable: true });
  g.run(0.1);
  tap('line');
  until(1.2, () => ox.took.length);
  check('the line pulls you to a heavy one', ox.took[0]?.kind === 'strike' ? 1 : 0, 1, 1);
  // Lock on, circle it, lose it.
  at(0, 0, -36);
  tap('lock');
  check('locks on', p.lock === ox ? 1 : 0, 1, 1);
  const gap = flatFrom(ox.pos);
  i.virtual.x = 1;
  g.run(1.5);
  check('strafes round it, m drifted', Math.abs(flatFrom(ox.pos) - gap), 0, 1.6);
  const face = Math.atan2(ox.pos.x - p.pos.x, ox.pos.z - p.pos.z);
  check('facing it, rad off', Math.abs(Math.atan2(Math.sin(face - p.yaw), Math.cos(face - p.yaw))), 0, 0.35);
  stop();
  ox.gone = true;
  g.run(0.1);
  check('lock ends with it', p.lock ? 1 : 0, 0, 0);

  // A pin in flesh rides along and comes back.
  at(0, 0, -40);
  const cow = make('cow', ['creature'], 0, 0, -34, { mass: 200, radius: 0.6, height: 2 });
  g.run(0.1);
  i.press('aim');
  g.run(0.4);
  g.rigging.pitch = 0;
  g.run(0.2);
  i.press('aim', false);
  g.run(0.5);
  const thorn = g.things.tagged('pin')[0];
  check('a pin hurts what it hits', cow.took[0]?.kind === 'pin' ? cow.took[0].damage : 0, 3, 8);
  const off = thorn ? thorn.pos.clone().sub(cow.pos) : new V(9, 9, 9);
  cow.pos.x += 3;
  g.run(0.1);
  check('and stays in it, m slipped', thorn ? thorn.pos.clone().sub(cow.pos).distanceTo(off) : 9, 0, 0.1);
  cow.gone = true;
  g.run(1);
  p.place(new V(0, 0, -20), 0);
  i.press('use');
  g.run(2);
  i.press('use', false);
  g.run(1);
  check('holding use calls the pins home', p.pins, 3, 3);

  // Thread cut mid swing.
  g.solids.bars.clear();
  m.hold([-3, 14, -30], [3, 14, -30], 'cable');
  at(0, 6, -37, 0, 0);
  for (let k = 0; k < 20; k++) {
    g.rigging.pitch = -0.7;
    p.pos.set(0, 7, -37);
    p.vel.set(0, 0, 0);
    g.run(1 / 60);
  }
  i.press('line');
  g.run(0.4);
  const swung = p.move === 'swing';
  p.cutLine();
  g.run(0.05);
  check('a cut line drops you', swung && p.move === 'air' && !p.line ? 1 : 0, 1, 1);

  // Turn and fire in the same breath: a ring behind you, a 60th of a second to look at it.
  let caught = 0;
  const ring = make('ring', ['anchor'], 6, 7, -46, { height: 0 });
  for (let k = 0; k < 6; k++) {
    at(0, 0, -40);
    g.run(k / 60);
    g.rigging.yaw = Math.atan2(6, -6);
    g.rigging.pitch = -0.5;
    g.run(1 / 60);
    tap('line');
    g.run(0.05);
    if (p.line?.target === ring) caught++;
  }
  check('flick and fire, of 6', caught, 6, 6);
  ring.gone = true;

  // Sliding down a sloping cable by the hands.
  g.solids.bars.clear();
  m.hold([0, 12, -50], [0, 5, -30], 'cable');
  at(0, 9.7, -48, 0, 0);
  const slid = until(4, () => p.move === 'pole');
  g.run(1.5);
  check('grabs a sloping cable from below, s', slid, 0, 1);
  check('and slides down it, m/s', p.vel.length(), 5, 15);
  g.solids.bars.clear();

  // Notions.
  const wear = (id, n) => (n ? p.notions.set(id, n) : p.notions.delete(id));
  const dashed = () => {
    at(0, 0, -40);
    const a = p.pos.clone();
    i.virtual.y = 1;
    tap('dash');
    until(0.5, () => p.move !== 'dash');
    const d = flatFrom(a);
    stop();
    return d;
  };
  const plain = dashed();
  wear('wax', 1);
  check('wax lengthens the dash, times', dashed() / plain, 1.08, 1.3);
  wear('wax', 0);
  const high = (again = 1) => {
    at(0, 0, -40);
    let top = 0;
    const rise = (s) => until(s, () => false, () => (top = Math.max(top, p.pos.y)));
    i.press('jump');
    rise(0.35);
    i.press('jump', false);
    for (let n = 0; n < again; n++) {
      rise(0.03);
      i.press('jump');
      rise(0.3);
      i.press('jump', false);
    }
    until(1.5, () => p.grounded, () => (top = Math.max(top, p.pos.y)));
    return top;
  };
  const once = high();
  own(...most, 'bias');
  const twice = high();
  check('a turn at the top of a plain jump adds, m', twice - once, 1, 1.5);
  wear('chalk', 1);
  check('chalk gives a second turn, m', high(2) - twice, 0.9, 1.6);
  own(...most);
  wear('chalk', 0);
  const fall = () => {
    at(0, 24, -40, 0, 0);
    g.run(0.25);
    i.press('jump');
    g.run(1);
    return -p.vel.y;
  };
  const slow = fall();
  wear('button', 1);
  check('the button slows the glide, times', fall() / slow, 0.5, 0.95);
  wear('button', 0);

  // Off the bottom of the world.
  at(0, 0, -40);
  g.run(0.6);
  g.area.floor = -5;
  p.pos.set(0, -4, -80);
  p.vel.set(0, -10, 0);
  g.run(1.5);
  check('comes back to safe ground, m off', p.pos.distanceTo(new V(0, 0, -40)), 0, 3);
  check('for one stitch', p.hp, 4, 4);
  g.area.floor = -60;

  // Death, and getting up again.
  let deaths = 0;
  const quiet = g.bus.on('death', (e) => e.who === p && deaths++);
  at(0, 0, -40);
  p.hp = 1;
  hurt(2, 0);
  i.virtual.y = 1;
  tap('jump');
  g.run(0.5);
  check('dies once and lies still', p.move === 'dead' && deaths === 1 ? flatFrom(new V(0, 0, -40)) : 9, 0, 0.5);
  stop();
  p.hp = 5;
  p.place(new V(0, 0, -20), 0);
  g.run(0.3);
  check('gets up when placed', p.move === 'ground' ? 1 : 0, 1, 1);
  quiet?.();
}
/* ---- water, wind ---- */
{
  at(40, 0, -50, 0, 0);
  g.run(2);
  check('floats with the head out: depth of feet, m', 3 - p.pos.y, 0.74, 0.86);
  i.virtual.y = 1;
  g.run(1);
  check('swim speed, m/s', Math.hypot(p.vel.x, p.vel.z), 3.8, 5);
  at(40, 1, -52, 0, 0);
  g.run(1.5);
  i.press('crouch');
  g.run(0.8);
  check('dives, m down', 3 - p.pos.y, 1.6, 3.1);
  stop();
  g.run(0.4);
  i.press('jump'); // held past the top of the hop, it takes the lead off
  g.run(2.4);
  stop();
  g.run(0.2);
  check('and holding jump brings you up', p.move === 'swim' && !p.deep ? 3 - p.pos.y : 9, 0.58, 0.78);
  tap('jump', 0.3);
  let top = p.pos.y;
  until(1, () => p.vel.y < 0, () => (top = Math.max(top, p.pos.y)));
  check('jumps out, m above the water', top - 3, 0.4, 2);
  at(0, 24, -40, 0, 0);
  g.run(0.25);
  i.press('jump');
  g.run(1);
  check('glides', p.move === 'glide' ? -p.vel.y : 0, 2.2, 3);
  at(-50, 1, -50, 0, 0);
  i.press('jump');
  g.run(2);
  check('an updraft lifts the bell, m', p.pos.y, 6, 20);
}
/* ---- the camera ---- */
{
  const near = () => g.solids.distance(g.camera.position, 1);
  const chest = new V();
  let worst = 9,
    blind = 0,
    n = 0;
  const watch = (s) => {
    for (let k = 0; k < s * 60; k++) {
      g.run(1 / 60);
      worst = Math.min(worst, near());
      chest.copy(p.pos).y += 0.9;
      if (!g.solids.sight(chest, g.camera.position)) blind++;
      n++;
    }
  };
  at(10, 0, -27);
  for (let a = 0; a < 12; a++) {
    i.virtual.y = 1;
    i.virtual.x = a % 3 ? 0.6 : -0.4;
    for (let k = 0; k < 10; k++) {
      i.virtual.lookX = 0.09;
      i.virtual.lookY = a % 2 ? 0.05 : -0.06;
      watch(1 / 30);
    }
    if (a % 4 === 0) tap('jump');
    watch(0.2);
  }
  at(-21.8, 0, 20, 0);
  for (let a = 0; a < 40; a++) {
    i.virtual.lookX = 0.2;
    if (a % 10 === 0) tap('jump');
    watch(0.05);
  }
  i.virtual.x = i.virtual.y = 0;
  check('camera never nearer a wall than, m', worst, 0.12, 9);
  check('steps the hero was behind a wall, of ' + n, blind, 0, 0);

  // Two in a picture. Everything here is a share of the screen, from its middle: -1 left or bottom, 1 right or top.
  g.run(0.1);
  const frame = (e, wide) => {
    const lo = new V(9, 9, 0),
      hi = new V(-9, -9, 0),
      v = new V();
    for (let k = 0; k < 16; k++) {
      v.set(e.pos.x + Math.cos(k * 0.785) * wide, e.pos.y + (k < 8 ? 0 : e.height), e.pos.z + Math.sin(k * 0.785) * wide).project(g.camera);
      lo.min(v);
      hi.max(v);
    }
    return { lo, hi };
  };
  /** How much of `a` lies clear of `b`, side to side. */
  const clear = (a, b) => 1 - Math.max(0, Math.min(a.hi.x, b.hi.x) - Math.max(a.lo.x, b.lo.x)) / (a.hi.x - a.lo.x);
  const beast = (x, z, more) => {
    const e = { ...thing('beast', new Node(), ['creature'], new V(x, 0, z)), radius: 0.45, height: 0.75, lockable: true, hp: 20, target: null, menace: 0, ...more };
    e.update = () => e.node.position.copy(e.pos);
    e.hit = () => 'hurt';
    return g.things.add(e);
  };
  const plain = 0.75 / (2 * 6.6 * Math.tan(Math.PI / 6)); // its share of the picture's height from the walking camera
  let hid = 1,
    small = 9,
    off = 0;
  for (const gap of [1.6, 2.5, 4, 7])
    for (const from of [0, 0.4, -0.4]) {
      const e = beast(0, -40 + gap);
      at(0, 0, -40, from);
      p.lock = e;
      g.run(1.2);
      const it = frame(e, e.radius),
        me = frame(p, 0.3);
      hid = Math.min(hid, clear(it, me));
      if (gap < 3) small = Math.min(small, (it.hi.y - it.lo.y) / 2);
      off = Math.max(off, Math.abs(it.lo.x), Math.abs(it.hi.x), Math.abs(it.hi.y), Math.abs(me.lo.x), Math.abs(me.lo.y), Math.abs(me.hi.y));
      e.gone = true;
      p.lock = null;
    }
  check('locked on, the least of a foe clear of the hero', hid, 0.8, 1);
  check('its height on screen close by', small, plain * 1.6, 1);
  check('the furthest either gets from the middle', off, 0, 0.95);
  {
    // Coming for the hero, and not yet noticed.
    const e = beast(0, -36);
    at(0, 0, -40);
    const was = g.camera.position.distanceTo(p.pos),
      wide = g.camera.fov;
    const before = clear(frame(e, 0.45), frame(p, 0.3));
    e.target = p;
    e.menace = 0.6;
    g.run(2.5);
    check('a threat draws the camera in, m', was - g.camera.position.distanceTo(p.pos), 0.3, 1.5);
    check('and narrows it, degrees', wide - g.camera.fov, 3, 7);
    check('and it steps out from behind the hero', clear(frame(e, 0.45), frame(p, 0.3)) - before, 0.2, 1);
    e.gone = true;
  }
  {
    // Up is toward the foe and sideways goes round it, wherever the camera stands.
    const e = beast(0, -35);
    at(0, 0, -40);
    p.lock = e;
    g.run(1);
    i.virtual.y = 1;
    g.run(0.3);
    check('up walks at a foe, degrees off', Math.abs(Math.atan2(p.vel.x, p.vel.z)) * 57.3, 0, 8);
    e.gone = true;
    p.lock = null;
    stop();
  }
  {
    // Shoved along a blow at once, and still again within a third of a second.
    at(0, 0, -40);
    g.run(1);
    const rest = g.camera.position.clone(),
      way = g.camera.getWorldDirection(new V()),
      now = new V();
    const shaken = () => Math.max(g.camera.position.distanceTo(rest) / 4, g.camera.getWorldDirection(now).angleTo(way)) / (2 * Math.tan(g.camera.fov * 0.00873));
    g.rigging.kick(new V(1, 0, 0), 1);
    g.shake(1);
    let most = 0;
    for (let k = 0; k < 6; k++) {
      g.run(1 / 60);
      if (!k) check('a blow shoves the camera on the same step, m', g.camera.position.x - rest.x, 0.03, 0.08);
      most = Math.max(most, shaken());
    }
    check('the hardest shake, share of the short side', most, 0.005, 0.03);
    g.run(0.25);
    check('gone after 0.35 s', shaken(), 0, 0.002);
  }
}
stop();
return out;
