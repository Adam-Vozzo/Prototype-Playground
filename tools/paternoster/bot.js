// A so-so player: walks the main path, fights what it meets, dodges about 60% of what it sees coming, wears what's stronger.
//   node tools/paternoster/shot.mjs --floor 1 --script tools/paternoster/bot.js
// Reads window.__botOpts = { seconds, skill, log } if set with --run first.
const o = Object.assign({ seconds: 600, skill: 0.6, chunk: 5 }, window.__botOpts);
const { app, sim } = p;
const h = sim.hero;
const inp = () => ({ mx: 0, mz: 0, aim: null, tool: false, gun: false, dodge: false, soup: false, use: false, device: [false, false, false], wave: false, bag: false, map: false, pause: false });
const log = [];
const t0 = sim.floorTime;
const at = () => +(sim.floorTime - t0).toFixed(1);
const note = (what, x) => log.push([at(), what, x]);
const stats = { hurt: 0, hits: 0, downs: 0, swings: 0, whiffs: 0, fight: 0, items: [], byFoe: {} };
const offs = [
  sim.bus.on('heroHurt', (e) => { stats.hurt += e.share; stats.hits++; const k = e.from?.kind ?? 'other'; stats.byFoe[k] = +((stats.byFoe[k] ?? 0) + e.share).toFixed(2); }),
  sim.bus.on('heroDown', (e) => { stats.downs++; note('down', e.fuses); }),
  sim.bus.on('swing', () => stats.swings++),
  sim.bus.on('whiff', () => stats.whiffs++),
  sim.bus.on('gotItem', (e) => { note('item', e.item.def + ' ' + e.item.volts + 'V'); if (e.better) sim.equip(e.item.uid); }),
  sim.bus.on('encounter', (e) => note(e.enc.kind + ' ' + e.enc.id, e.state)),
  sim.bus.on('boss', (e) => note('boss ' + e.foe.kind, e.state + e.phase)),
  sim.bus.on('grade', (e) => note('grade', e.grade)),
  sim.bus.on('tenant', (e) => note('tenant', e.id)),
];
// where furniture stands, looked at afresh now and then
let full = new Set(), fullAt = -9;
function furniture(g) {
  if (Math.abs(sim.time - fullAt) < 1.5) return full;
  fullAt = sim.time; full = new Set();
  for (const q of sim.land.props) if (q.solid && !q.used && !(q.hp > 0)) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = Math.floor(q.x) + a, z = Math.floor(q.z) + b; if (Math.hypot(x + 0.5 - q.x, z + 0.5 - q.z) < q.r + 0.3) full.add((z - g.oz) * g.w + x - g.ox); }
  return full;
}
// distance field over the grid to a goal
function field(gx, gz) {
  const g = sim.land.grid, d = new Int32Array(g.w * g.h).fill(-1), no = furniture(g);
  const id = (x, z) => (Math.floor(z) - g.oz) * g.w + Math.floor(x) - g.ox;
  let q = [];
  for (let r = 0; r < 4 && !q.length; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const i = id(gx + a, gz + b); if (g.walk[i] && d[i] < 0) { d[i] = 0; q.push(i); } }
  while (q.length) { const n = []; for (const i of q) for (const k of [1, -1, g.w, -g.w]) { const j = i + k; if (j >= 0 && j < d.length && g.walk[j] && !no.has(j) && d[j] < 0) { d[j] = d[i] + 1; n.push(j); } } q = n; }
  return (x, z) => { let best = d[id(x, z)], bx = 0, bz = 0; if (best < 0) best = 1e9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const v = d[id(x + a, z + b)]; if (v < 0 || v >= best) continue; if (a && b && (d[id(x + a, z)] < 0 || d[id(x, z + b)] < 0)) continue; best = v; bx = Math.floor(x + a) + 0.5 - x; bz = Math.floor(z + b) + 0.5 - z; }
    const l = Math.hypot(bx, bz) || 1; return { x: bx / l, z: bz / l, d: best }; };
}
const land = sim.land;
const goals = () => {
  const todo = [];
  for (const c of land.props) if ((c.kind === 'switch' || c.kind === 'tenant') && !c.used && c.label) todo.push({ p: c, x: c.x, z: c.z, use: true });
  for (const c of land.props) if ((c.kind === 'chest' || c.kind === 'bigchest') && !c.used) todo.push({ p: c, x: c.x, z: c.z, use: true });
  for (const c of land.props) if (c.kind === 'soup' && !c.used && h.hp < h.hpMax * 0.7) todo.push({ p: c, x: c.x, z: c.z, use: true });
  for (const e of land.encounters) if (e.state !== 'done') todo.push({ e, x: e.x, z: e.z });
  const lift = land.props.find((q) => q.kind === 'lift' && q.label);
  return { todo, lift };
};
let goal = null, dir = null, think = 0, stuck = 0, lx = 0, lz = 0, strafe = 1, seenTell = new WeakMap(), skip = new Set(), chase = 0, left = new Set(), near = { d: 1e9, t: 0, of: null }, rest = { x: 0, z: 0, t: 0, a: 0 };
app.pilot = (dt) => {
  const i = inp();
  if (h.act === 'down' || h.dead) return i;
  const foe = sim.nearest(h.x, h.z, 11, (f) => f.awake && land.sight(h.x, h.z, f.x, f.z));
  if (foe) stats.fight += dt;
  if (h.hp < h.hpMax * 0.45 && h.soupCd <= 0) i.soup = true;
  if (foe) {
    const d = Math.hypot(foe.x - h.x, foe.z - h.z), gap = d - foe.r;
    const ux = (foe.x - h.x) / d, uz = (foe.z - h.z) / d;
    for (const f of sim.foes) if (!f.dead && f.tell > 0.55 && Math.hypot(f.x - h.x, f.z - h.z) < (f.def.role === 'boss' ? 7 : 3) + f.r && !seenTell.get(f)) {
      seenTell.set(f, true); setTimeout(() => 0);
      if (Math.random() < o.skill) { const a = Math.random() < 0.5 ? 1 : -1; const l = Math.hypot(f.x - h.x, f.z - h.z) || 1; i.mx = (-(f.x - h.x) / l) * 0.5 + (a * (f.z - h.z)) / l; i.mz = (-(f.z - h.z) / l) * 0.5 - (a * (f.x - h.x)) / l; i.dodge = true; return i; }
    } else if (f.tell < 0.1) seenTell.delete(f);
    if (Math.random() < dt / 4) i.device[(Math.random() * 3) | 0] = true;
    if (gap > 1.5) { const f = dir && dir.foe === foe ? dir.f : field(foe.x, foe.z); if (!dir || dir.foe !== foe || Math.random() < 0.05) dir = { foe, f: field(foe.x, foe.z) }; const v = land.sight(h.x, h.z, foe.x, foe.z) ? { x: ux, z: uz } : f(h.x, h.z); i.mx = v.x; i.mz = v.z; if (gap > 3 && h.ammo > 2) i.gun = true; }
    else { i.tool = true; i.mx = ux * 0.3; i.mz = uz * 0.3; }
    if (sim.time % 3 < dt) strafe = -strafe;
    if (Math.hypot(h.x - lx, h.z - lz) < 0.02 && gap > 1.5) { i.mx += uz * strafe; i.mz -= ux * strafe; }
    lx = h.x; lz = h.z;
    return i;
  }
  // loot on the floor comes first, like it does for anyone
  const drop = sim.pickups.filter((q) => q.what === 'item' && !left.has(q) && Math.hypot(q.x - h.x, q.z - h.z) < 9).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0];
  if (drop) {
    const v = field(drop.x, drop.z)(h.x, h.z);
    const d = Math.hypot(drop.x - h.x, drop.z - h.z) || 1;
    i.mx = v.x || (drop.x - h.x) / d; i.mz = v.z || (drop.z - h.z) / d;
    if ((chase += dt) > 6) { left.add(drop); note('left behind', drop.item.def); chase = 0; }
    return i;
  }
  chase = 0;
  think -= dt;
  if (think <= 0 || !goal) {
    think = 0.6;
    const { todo, lift } = goals();
    const f = field(h.x, h.z), g = land.grid;
    void f; void g;
    let best = null, bd = 1e9;
    // nearest by walking distance: measure from each goal back to us
    const from = todo.filter((c) => !skip.has(c.p ?? c.e)).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z)).slice(0, 5);
    for (const c of from) { const go = field(c.x, c.z); const q = go(h.x, h.z); const w = q.d + (c.e?.kind === 'boss' ? 60 : 0) + (c.e ? 6 : 0); if (q.d < 1e9 && w < bd) { bd = w; best = { ...c, go }; } }
    if (!best && lift) best = { p: lift, x: lift.x, z: lift.z, use: true, go: field(lift.x, lift.z) };
    goal = best;
  }
  if (!goal) return i;
  const c = land.props.find((q) => q.hp > 0 && !q.used && Math.hypot(q.x - h.x, q.z - h.z) < 1.5);
  if (c && Math.random() < 0.5) { i.tool = true; i.mx = (c.x - h.x) * 0.2; i.mz = (c.z - h.z) * 0.2; return i; }
  const d = Math.hypot(goal.x - h.x, goal.z - h.z);
  if (goal.use && d < 1.9) { i.use = true; i.mx = goal.x - h.x; i.mz = goal.z - h.z; if ((stuck += dt) > 3) { skip.add(goal.p); note('gave up on', goal.p.kind); stuck = 0; } return i; }
  const v = goal.go(h.x, h.z);
  // getting no nearer for a while means shuffling against something: leave it
  if (goal.key !== (goal.p ?? goal.e) || v.d < near.d - 0.5) { goal.key = goal.p ?? goal.e; near = { d: near.of === goal.key ? Math.min(near.d, v.d) : v.d, t: near.of === goal.key && v.d >= near.d - 0.5 ? near.t : 0, of: goal.key }; }
  if ((near.t += dt) > 14) { note('no nearer to', goal.p?.kind ?? goal.e.kind + goal.e.id); skip.add(goal.key); goal = null; near = { d: 1e9, t: 0, of: null }; return i; }
  i.mx = v.x || (goal.x - h.x) / (d || 1); i.mz = v.z || (goal.z - h.z) / (d || 1);
  // still in the same spot after two seconds: walk off some other way for a moment, as a person would round a table
  if (Math.hypot(h.x - rest.x, h.z - rest.z) > 0.8) rest = { x: h.x, z: h.z, t: 0, a: rest.a };
  if ((rest.t += dt) > 2) { if (rest.t - dt <= 2) rest.a += 2.4; i.mx = Math.sin(rest.a); i.mz = Math.cos(rest.a); if (rest.t > 2.8) rest.t = 0; return i; }
  // the field knows walls, not furniture: sidestep what's in the way
  if (stuck > 0.3) { const [x, z] = [i.mx, i.mz], k = Math.floor(stuck / 0.7) % 2 ? 1.6 : -1.6; i.mx = x + z * k; i.mz = z - x * k; }
  if (Math.hypot(h.x - lx, h.z - lz) < 0.01) stuck += dt; else stuck = Math.max(0, stuck - dt * 0.5);
  if (stuck > 2.5) { note('stuck near', [h.x | 0, h.z | 0, goal.p?.kind ?? goal.e?.kind + goal.e?.id].join(' ')); skip.add(goal.p ?? goal.e); goal = null; stuck = 0; }
  lx = h.x; lz = h.z;
  return i;
};
// simulate without drawing: a SwiftShader frame costs far more than a step
const draw = app.draw;
app.draw = () => {};
const wall = performance.now();
let worst = 0;
for (let s = 0; s < o.seconds && app.mode === 'floor' && !h.dead; s += o.chunk) { const a = performance.now(); p.run(o.chunk, 30); worst = Math.max(worst, (performance.now() - a) / (o.chunk * 30)); await new Promise((r) => setTimeout(r)); }
app.draw = draw;
offs.forEach((f) => f());
return { floor: land.floor, mode: app.mode, seconds: at(), wall: Math.round((performance.now() - wall) / 1000), msPerFrame: +worst.toFixed(2), kills: sim.kills, fightShare: +(stats.fight / Math.max(1, at())).toFixed(2), downs: stats.downs, hits: stats.hits, hurt: +stats.hurt.toFixed(2), byFoe: stats.byFoe, whiff: +(stats.whiffs / Math.max(1, stats.swings)).toFixed(2), volts: sim.wear.total, grade: sim.profile.grade, solder: sim.profile.solder, coupons: sim.profile.coupons, left: land.encounters.filter((e) => e.state !== 'done').map((e) => e.kind + e.id), at: [h.x | 0, h.z | 0], log: log.map((l) => l.join('  ')) };
