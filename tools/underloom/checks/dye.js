/**
 * What colour does in the Dyeworks, with the real rules and the real hero:
 *
 *   node tools/underloom/shot.mjs --room dye.ventfoot --lines 90 --script tools/underloom/checks/dye.js --query "part=soak"
 *   part=all      soak, pumps, jars and lake, one after another; wax and flame want a page of their own, as a curtain only comes down once
 *   part=soak     dye.ventfoot   red dries and catches, blue conducts, yellow has no grip, the tap takes it all off, and what it costs
 *   part=pumps    dye.woad       nothing by itself; a shocked animal only makes them cough; a blue hero starts them, and lives
 *   part=wax      dye.madder     a jar of red between spark and leak: the curtain is down and it cost nothing; standing in it costs
 *   part=flame    dye.madder     a flame of one's own (knows=running+catch+wick), held to the curtain with dry feet: down, and it cost nothing
 *   part=lake     dye.madder     a spark crosses it as a front; the middle of a stump is safe
 *   part=jars     dye.woad       a jar of woad broken in the gap is wire enough; a jar of madder at your feet is all over you
 *   part=things   any            every planned item, bed and reader of every room is there, before and after (&events=dyer,pumps)
 *
 * `failed` should say 'nothing'.
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  parts = (q.get('part') ?? 'all').replace('all', 'soak,pumps,jars,lake').split(','),
  p = g.player,
  w = g.world,
  failed = [],
  log = [];
const d = await drive({ stitches: q.get('knows') ?? 'running+catch', events: (q.get('events') ?? '').split(',').filter(Boolean) });
const want = (ok, what) => (ok || failed.push(what), log.push(`${ok ? 'yes' : 'NO '}  ${what}`), ok),
  at = (x, y, z) => w.here.p(x, y, z + (w.here.id === 'dye.ventfoot' ? 39 : 0)),
  own = () => p.pos.clone().sub(at(0, 0, 0)).toArray().map((n) => +n.toFixed(1)).join(','),
  /** Where the shapes put them. */
  MARKS = {
    'dye.ventfoot': { red: [[-8.4, 0.02, 10.4]], yellow: [[-13.4, 0.02, 3.6]], blue: [[11, 0.02, -8.4]], embers: [[-8.2, 5.2, 11.2]], tap: [[14.4, 0.05, -7]] },
    'dye.woad': { contact: [[14.6, 0, 1.4], [14.6, 0, 4.6]] },
    'dye.madder': { sparks: [[-15, 6.6, -2]] },
  },
  mark = (n, i = 0) => at(...MARKS[w.here.id][n][i]),
  tint = () => p.skin.uniforms.uTint.value.toArray().map((n) => +n.toFixed(2)).join(' '),
  put = async (v, wait = 0.4) => (p.place(v), await d.wait(wait));
const on = (flag) => !!g.save.events[flag];
const whole = () => ((p.hp = p.hpMax), (p.matter.heat = 0));

if (parts.includes('soak') && !d.late()) {
  await d.start('dye.ventfoot');
  g.cheats.god = false;
  log.push('as she comes: ' + tint());
  // It may be alight just then.
  for (let i = 0; i < 30 && tint() === '1 1 1'; i++) await put(mark('red'), 0.6);
  want(p.pos.distanceTo(mark('red')) < 1 && tint() !== '1 1 1', `red shows on her (${tint()})`);
  await put(at(12.6, 0.1, 12), 1.2);
  want(p.matter.wet < 0.1, `red dries at once (${p.matter.wet.toFixed(2)})`);
  whole();
  // Stand under what spits.
  const e = mark('embers');
  await put(e.clone().setY(at(0, 0.05, 0).y), 0.2);
  let t = 0;
  while (p.matter.heat < 1 && t < 12) (await d.wait(0.1), (t += 0.1));
  want(t < 11, `and catches from a spark, after ${t.toFixed(1)} s`);
  await put(at(12.6, 0.1, 12), 7);
  want(p.hp > 0 && p.hp < p.hpMax, `burning off costs ${p.hpMax - p.hp} of ${p.hpMax}`);
  want(tint() === '1 1 1', `and takes the red with it (${tint()})`);
  whole();
  await put(mark('blue').add(new T.Vector3(1, 0, 0.6)), 0.5);
  want(p.traits.conductive === true, 'blue makes a wire of her');
  await put(at(12.6, 0.1, 12), 3);
  want(p.matter.wet > 0.3, `and never dries (${p.matter.wet.toFixed(2)})`);
  const blue = tint();
  await put(mark('tap'), 1.4);
  want(!p.traits.conductive && tint() === '1 1 1', `the tap takes it off (${blue} > ${tint()})`);
  whole();
  // How far a push carries her with nothing held: what the floor gives back is only ever read inside her own step.
  const slide = async () => {
    await put(at(-4, 0.1, 13.2), 0.5);
    const from = p.pos.clone();
    p.vel.set(6, 0, 0);
    await d.wait(0.9);
    return p.pos.distanceTo(from);
  };
  const dry = await slide();
  await put(mark('yellow'), 0.6);
  const shade = tint(),
    slick = await slide();
  want(slick > dry * 1.8, `yellow (${shade}): a push goes ${slick.toFixed(2)} m, ${dry.toFixed(2)} m without`);
  await put(mark('tap'), 1.4);
  want((await slide()) < dry * 1.2, 'and after the tap as before');
}
if (parts.includes('pumps') && !d.late()) {
  await d.start('dye.woad');
  g.cheats.god = false;
  const [one, two] = [mark('contact'), mark('contact', 1)],
    mid = one.clone().lerp(two, 0.5);
  await put(mid.clone().add(new T.Vector3(-1, 0, 0)), 16);
  want(!on('#pumps'), 'dry, in the gap, for three pulses: nothing');
  want(p.hp === p.hpMax, `and it cost ${p.hpMax - p.hp}`);
  whole();
  // Into the vat and out again.
  await put(at(4, 7.2, 6), 1);
  log.push('after a swim: ' + tint() + ', ' + own() + ', hp ' + p.hp);
  whole();
  await put(mid.clone().add(new T.Vector3(-0.8, 0, 0)), 0.1);
  let t = 0;
  while (!on('#pumps') && t < 14) (await d.wait(0.1), (t += 0.1));
  want(on('#pumps'), `blue, in the gap: the pumps start after ${t.toFixed(1)} s`);
  want(p.hp >= p.hpMax - 2, `and it cost ${p.hpMax - p.hp} of ${p.hpMax}`);
}
if (parts.includes('jars') && !d.late()) {
  await d.start('dye.woad');
  g.cheats.god = false;
  delete g.save.events['#pumps'];
  await d.start('dye.madder');
  await put(at(-20.4, 0.05, -14), 1.4);
  const smash = async (id, where) => {
    const e = g.things.all.find((x) => x.name === id && !x.gone);
    if (!e) return want(false, `${id} is there`);
    e.pos.copy(where);
    e.hit({ kind: 'strike', damage: 1, from: p, dir: new T.Vector3(0, -1, 0), at: where, knock: 0 }, g);
    await d.wait(0.5);
    return true;
  };
  await put(at(-17, 0.05, 16), 0.3);
  if (await smash('madder-jar-0', p.pos.clone().add(new T.Vector3(0.6, 0.4, 0)))) want(tint() !== '1 1 1', `a jar of madder at her feet (${tint()})`);
  await d.start('dye.woad');
  await put(at(19, 0.05, 15), 0.3);
  const [one, two] = [mark('contact'), mark('contact', 1)];
  if (!on('#pumps') && (await smash('woad-jar-0', one.clone().lerp(two, 0.5).add(new T.Vector3(0, 0.4, 0))))) {
    let t = 0;
    while (!on('#pumps') && t < 11) (await d.wait(0.1), (t += 0.1));
    want(on('#pumps'), `a jar of woad in the gap, and nobody near: the pumps start after ${t.toFixed(1)} s`);
  }
}
// A room whose curtain is down stays that way for as long as the page does: one run each for this and the next.
if (parts.includes('flame') && !d.late()) {
  const down = () => !!g.save.rooms['dye.madder']?.['wax:dy-12'];
  await d.start('dye.madder');
  g.cheats.god = false;
  await put(at(-20.7, 0.05, 3.5), 0.4);
  whole();
  p.yaw = -Math.PI / 2;
  p.flame = true;
  let t = 0;
  for (; !down() && t < 8; t += 0.1) await d.wait(0.1);
  want(down(), `a flame held to it: down after ${t.toFixed(1)} s`);
  want(p.hp >= p.hpMax - 1, `and it cost ${p.hpMax - p.hp} (${tint()})`);
  p.flame = false;
}
if (parts.includes('wax') && !d.late()) {
  const down = () => !!g.save.rooms['dye.madder']?.['wax:dy-12'],
    again = async () => (delete g.save.rooms['dye.madder']?.['wax:dy-12'], await d.start('selvage.town'), await d.start('dye.madder'), (g.cheats.god = false));
  // As one is told: a jar between the spark and the leak, and stand somewhere else.
  await again();
  await put(at(-8.7, 0.05, -18.8), 0.3);
  whole();
  want(!down(), 'left alone, the curtain is up');
  const jar = g.things.all.find((x) => x.name?.startsWith('madder-jar') && !x.gone);
  jar.pos.copy(at(-15.2, 0.4, -0.7));
  jar.hit({ kind: 'strike', damage: 1, from: p, dir: new T.Vector3(0, -1, 0), at: jar.pos.clone(), knock: 0 }, g);
  let t = 0;
  while (!down() && t < 30) (await d.wait(0.1), (t += 0.1));
  want(down(), `a jar for a fuse: the curtain is down after ${t.toFixed(1)} s`);
  want(p.hp === p.hpMax, `and it cost ${p.hpMax - p.hp}`);
  // And whoever brings the fire on their own back, and stays in it, is told that they shouldn't.
  await again();
  await put(at(-20.4, 0.05, -14), 1.4);
  await put(at(4, 6, 0), 0.5);
  whole();
  await put(mark('sparks', 0).setY(at(0, 0.05, 0).y), 0.2);
  for (t = 0; p.matter.heat < 1 && t < 14; t += 0.1) await d.wait(0.1);
  want(t < 13.5, `a spark finds her after ${t.toFixed(1)} s`);
  await d.go([[-15.4, 0, 2.6]]);
  await d.wait(4);
  want(p.hp < p.hpMax, `standing in it, alight, for 4 s: ${p.hpMax - p.hp} of ${p.hpMax}`);
}
if (parts.includes('lake') && !d.late()) {
  await d.start('dye.madder');
  g.cheats.god = false;
  await put(at(6, 6.8, -8), 0.3);
  p.matter.heat = 0;
  whole();
  let most = 0,
    t = 0,
    from = 0;
  const cells = g.things.all.filter((e) => e.kind === 'lake');
  while (t < 34) {
    await d.wait(0.1);
    t += 0.1;
    const n = cells.filter((e) => e.matter.heat >= 1).length;
    if (n && !from) from = t;
    most = Math.max(most, n);
  }
  want(cells.length > 20, `${cells.length} pieces of lake`);
  want(most > 5, `lit after ${from.toFixed(1)} s, at most ${most} burning at once`);
  want(p.hp === p.hpMax, `the middle of the big stump: ${p.hpMax - p.hp} lost at ${own()}`);
}
if (parts.includes('things') && !d.late()) {
  const only = q.get('rooms')?.split(','),
    rooms = [...w.atlas.rooms.values()].filter((r) => r.id.startsWith('dye.') && (!only || only.includes(r.id)));
  for (const r of rooms) {
    if (d.late()) (d.left ??= []).push(r.id);
    else {
      if (!(await d.start(r.id))) continue;
      await d.wait(0.5);
      const here = new Set(g.things.all.map((e) => e.planned).filter(Boolean)),
        ids = (r.plan.items ?? []).filter((i) => !here.has(i.id)).map((i) => i.id);
      if (r.plan.bed && !g.things.all.some((e) => e.planned === 'bed' || e.kind.includes('bed'))) ids.push('its bed');
      const kinds = {};
      for (const e of g.things.all) if (e.tags.has('creature') && w.here.contains(e.pos, 1)) kinds[e.species] = (kinds[e.species] ?? 0) + 1;
      log.push(`${r.id}: ${ids.length ? 'missing ' + ids.join(', ') : 'all there'}; ${JSON.stringify(kinds)}`);
      for (const t of w.here.trouble) failed.push(r.id + ': ' + t);
    }
  }
}
return { ...d.report(), failed: failed.length ? failed : 'nothing', log };
