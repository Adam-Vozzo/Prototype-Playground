/**
 * The Crown, walked with the least and with everything, and its lightning counted.
 *
 *   node tools/underloom/shot.mjs --room crown.eaves --script tools/underloom/checks/crown.js --query "part=storm"
 *
 * --query part=walks|storm|roads|ring|bias   (default walks; several with commas), only=field,arch   just these rooms, road=0|1|2|3   one of the roads, events=#kite   what has happened already, budget=80   seconds of real time
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  only = (q.get('only') ?? '').split(',').filter(Boolean),
  part = q.get('part') ?? 'walks';
const d = await drive({ stitches: 'running', tell: !!q.get('tell') });
const { g, p, w } = d,
  know = (list) => (p.stitches = new Set(['running', ...list.split('+').filter(Boolean)])),
  out = {};
for (const e of (q.get('events') ?? '').split(',').filter(Boolean)) g.done(e);
const air = [[-9, 0, 2], ...(await import('/tools/underloom/ways/crown.js')).upTheAir];
// --room crown.roost --query part=bias   Add &standing=1 to jump straight up instead.
if (part.includes('bias')) {
  await d.start('crown.roost', 'kr-9');
  know('bell+ladder+tacking+catch');
  g.save.stitches.splice(0, Infinity, ...p.stitches);
  const { fightOf } = await import('/src/prototypes/underloom/bosses/index.ts');
  fightOf(g)?.settle();
  await d.until(() => g.save.events['#kite'], 10, 'the Kite to go');
  const r = w.here, id = 'kr-lint-bow', taken = () => !!g.save.taken[id];
  p.place(r.p(4, 0.1, 2), 0);
  await d.wait(0.4);
  await d.tap('jump', 0.4);
  await d.wait(0.5);
  if (taken() || p.has('bias')) d.fail('a plain jump took the combing or the stitch');
  await d.to(4, 0, -4);
  d.still();
  await d.until(() => p.has('bias') && !p.learning, 8, 'Bias');
  const start = d.time;
  if (q.get('standing')) {
    await d.to(4, 0, 2);
    d.still();
  } else {
    d.lean(r.p(4, 0, 2));
    await d.until(() => d.at.z > -1.7, 2, 'the edge of the iron');
  }
  await d.tap('jump', 0.23);
  await d.frame();
  await d.tap('jump', 0.36);
  await d.until(taken, 1, 'the combing off the string');
  d.still();
  out.bias = { taken: taken(), seconds: d.time - start };
}
if (part.includes('walks')) {
  // Whoever comes by the Crown Stair has two of ladder, bell and catch; by the storm door, bell or catch.
  const WALKS = [
    ['eaves', 'bell', 'kr-stair>kr-2', 'kr-stair>kr-4', 'kr-stair>kr-1', 'kr-1>kr-stair'],
    ['walk', 'bell', 'kr-4>kr-5', 'kr-5>kr-4'],
    ['walk', 'catch', 'kr-4>kr-5', 'kr-5>kr-4'],
    ['gutters', 'bell', 'kr-2>kr-3', 'kr-3>kr-2', 'kr-3>kr-7'],
    ['arch', 'catch', 'kr-storm>kr-5', 'kr-3>kr-8', 'kr-8>kr-3', 'kr-storm>kr-11', 'kr-3>kr-6'],
    ['arch', 'bell', 'kr-5>kr-8', 'kr-5>kr-storm', 'kr-5>up'],
    ['field', 'bell', 'kr-8>kr-9', 'kr-9>kr-8'],
    ['field', 'catch', 'kr-8>kr-9', 'kr-9>kr-8'],
    ['loft', '', 'kr-1>kr-11'],
    ['swordarm', 'bell', 'kr-10>re-arm'],
    ['weathercock', 'bell+catch+ladder+bias', 'kr-6>kr-fall'],
  ];
  for (const [room, has, ...ways] of WALKS) {
    if (only.length && !only.includes(room)) continue;
    for (const way of ways) {
      if (d.late()) {
        (d.left ??= []).push(`${room} ${way}`);
        continue;
      }
      const [from, to] = way.split('>');
      if (w.here.id !== `crown.${room}` && !(await d.start(`crown.${room}`))) continue;
      // `start` gives back what the drive began with.
      know(has);
      const spot = w.here.area.spawns[from];
      p.place(spot.pos.clone(), spot.yaw);
      await d.wait(0.3);
      const t = d.time;
      const ok = await (to === 'up' ? d.go(air) : d.walk(to, from)),
        door = to === 'up' ? null : w.here.doors[to],
        off = () => (door ? w.here.p(...door.at).distanceTo(p.pos) : 0);
      // A way that is written down ends where its last point is. The rest has to be walked as well.
      if (ok && off() > 4.5) await d.find([w.here.p(door.at[0] + Math.sin(door.yaw) * 1.4, door.at[1], door.at[2] + Math.cos(door.yaw) * 1.4)], to);
      const short = off();
      out[`${room} ${way} with ${has || 'nothing'}`] = ok && short < 4.5 ? `${Math.round(d.time - t)} s` : `no, at ${d.at.toArray().map((v) => v.toFixed(1))}, ${short.toFixed(1)} m from the door`;
    }
  }
}
if (part.includes('ring')) {
  // One throw, frame by frame.
  await d.start('crown.walk');
  know('catch');
  await d.go([[8.8, 26, -40.2]]);
  const at = w.here.p(8, 32.6, -33),
    say = [];
  d.tilt = -1;
  for (let i = 0; i < 30; i++) d.aim(at), await d.frame();
  const see = () => `${p.move} ${p.line?.mode ?? '-'} thread ${p.thread} reach ${p.reach ? `${p.reach.kind} ${p.reach.target?.kind ?? ''} ${p.reach.at.distanceTo(at).toFixed(1)}` : 'none'} at ${d.at.toArray().map((v) => v.toFixed(1))}`;
  say.push(see());
  d.press('line');
  for (let i = 0; i < 24; i++) await d.frame(), i % 3 || say.push(see());
  d.press('line', false);
  out.throw = say;
}
if (part.includes('roads')) {
  // From the stairs, from the long climb and from the storm door, to the Old Kite's roof and to the edge of the town.
  const ROADS = [
    ['bell+ladder', 'harness.crownstair', 'ha-18', ['crown.eaves', 'crown.walk', 'crown.arch', 'crown.field', 'crown.roost']],
    ['catch+ladder', 'harness.crownstair', 'ha-19', ['crown.eaves', 'crown.gutters', 'crown.arch', 'crown.field', 'crown.roost']],
    ['bell', 'cards.stormdoor', undefined, ['crown.arch', 'crown.field', 'crown.roost']],
    ['bell+catch+ladder+bias+toll', 'crown.arch', 'kr-storm', ['crown.weathercock', 'selvage.town']],
  ];
  for (const [i, [has, from, at, to]] of ROADS.entries()) {
    if (q.get('road') && !q.get('road').includes(i)) continue;
    const t = d.time;
    if (!(await d.start(from, at))) continue;
    know(has);
    // From the foot of the tower to where the stair comes in: the Harness's own way up.
    if (at === 'ha-19' && !(await d.walk('ha-18', 'ha-19'))) continue;
    const ok = await d.through(to);
    out[`${from} to ${to.at(-1)} with ${has}`] = ok === false ? `no, at ${w.here?.id} ${d.at.toArray().map((v) => v.toFixed(1))}` : `${w.here?.id}, ${Math.round(d.time - t)} s`;
  }
}
if (part.includes('storm')) {
  g.cheats.god = false;
  const hurts = [];
  g.bus.on('hit', (e) => e.target === p && hurts.push(+(g.time % 15).toFixed(2)));
  const stand = async (room, at, seconds, before, now) => {
    if (w.here.id !== room) await d.start(room);
    p.place(w.here.p(...at), 0);
    await before?.();
    p.hp = p.hpMax;
    hurts.length = 0;
    // From the start of one six to the start of another.
    if (!now) await d.until(() => g.time % 15 < 0.1, 16);
    hurts.length = 0;
    await d.wait(seconds);
    const n = hurts.length,
      stood = `${d.at.toArray().map((v) => v.toFixed(1))} on ${p.groundSurface}${p.grounded ? '' : ', in the air'}`;
    p.hp = p.hpMax;
    return `${n} in ${seconds} s, ${stood}${n ? `, at ${hurts.join(' ')} of the fifteen` : ''}`;
  };
  out['open lead, 30 s'] = await stand('crown.eaves', [5, 4.1, 2], 30);
  out['by the rod, 30 s'] = await stand('crown.eaves', [1.2, 4.1, 6.6], 30);
  out['by a live mast'] = await stand('crown.walk', [4.8, 22.7, -12], 30);
  out['by a dead one'] = await stand('crown.walk', [4.8, 23.7, -24], 15);
  // The same, with a pin left in it.
  out['by a dead one, with a pin in it'] = await stand('crown.walk', [4.8, 23.7, -24], 15, async () => {
    know('tacking');
    p.pins = 3;
    const top = w.here.p(0, 27.4, -24);
    d.tilt = -1;
    d.press('aim', false);
    await d.wait(0.2);
    d.press('aim');
    for (let i = 0; i < 30; i++) d.aim(top), await d.frame();
    out.aiming = `${p.aiming}, sticks ${p.sticks}, ${p.pins} pins, ${p.move}`;
    d.press('aim', false);
    await d.wait(1);
    const pin = g.things.tagged('pin')[0];
    out.pin = pin ? `${pin.state} at ${pin.pos.clone().sub(w.here.p(0, 0, 0)).toArray().map((v) => v.toFixed(1))}` : 'none thrown';
  });
  out['on copper'] = await stand('crown.gutters', [-4.9, 19.4, 16.2], 6, null, true);
  out['on wood beside it'] = await stand('crown.gutters', [-16, 14.9, 8], 6);
  out['in the loft'] = await stand('crown.loft', [0, 0.1, 0], 15);
}
return d.report({ part, ...out });
