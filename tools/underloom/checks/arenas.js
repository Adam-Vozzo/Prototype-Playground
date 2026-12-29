/**
 * Every boss in its own room, from the way in to the way on. (bosses.js tries them on a bare floor; this is the world.)
 *
 *   node tools/underloom/shot.mjs --room thrums.knot --script tools/underloom/checks/arenas.js --query "who=snarl,carder"
 *
 * For each: the hero comes in by a door, with the least anybody can come with. The first time they only stand there, and die; they should wake in the
 * nearest bed, the doors should be open and the boss as it was. The second time they fight. Then: is it written down, is what it leaves lying there and
 * can it be reached, does every way on open, and is all of that still so when they come back?
 * --query  kit=late   everything there is to know, and the other Hands gone already (else the least)
 *          lose=0     no dying first           door=th-3  the way in        tries=3   how often the careful hero may try
 *          seed=1     another run of luck   hp=3  this many stitches (the Snarl is met with three)
 *          with=ladder         these stitches instead of the least the plan lets anybody arrive with
 *          hp=3   how much they can take (5; late 9)   style=middling   who fights the second time: careful, middling, masher   crook=weight   what is on the Crook
 *          budget=80  seconds of real time; --visits 9 goes on with the next boss for as long as there are any
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  KEY = 'underloom:arenas',
  // Where, by which door, and with what: the least the plan lets anybody arrive with.
  all = {
    snarl: ['thrums.knot', 'th-3', ''],
    carder: ['drifts.blowroom', null, 'running+tacking'],
    dowager: ['creel.dowager', null, 'running+tacking'],
    provost: ['harness.court', null, 'running+bell', ['#tuned']],
    murrey: ['dye.redroom', null, 'running+wick'],
    treadler: ['treadles.foot', 'tr-13', 'running+plumb'],
    reader: ['cards.reading', null, 'running+bell'],
    pike: ['treadles.pikepool', null, 'running+plumb'],
    tinea: ['moth.tinea', null, 'running+ladder'],
    kite: ['crown.roost', null, 'running+bell'],
    snell: ['reed.fell', null, 'running+catch+unpick'],
  },
  names = (q.get('who') ?? Object.keys(all).join()).split(',');
const so = JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? { i: 0 };
if (so.i >= names.length) return '';
const { fightOf } = await import('/src/prototypes/underloom/bosses/index.ts'),
  { planOf } = await import('/src/prototypes/underloom/bosses/index.ts'),
  { play } = await import('/src/prototypes/underloom/bosses/bot.ts'),
  { random } = await import('/src/prototypes/underloom/look/paint.ts'),
  late = q.get('kit') === 'late',
  only = q.get('with'),
  style = q.get('style') ?? 'careful',
  out = [];
const d = await drive({ god: false, budget: 200 }),
  { w, p } = d,
  { atlas } = w,
  save = JSON.stringify(g.save);
for (; so.i < names.length && !d.late(); so.i++) {
  const who = names[so.i],
    [room, door, kit, events = []] = all[who],
    said = [],
    say = (ok, line) => said.push(`  ${ok ? 'ok ' : 'BAD'} ${line}`),
    n = d.failed.length;
  out.push(`${who}, ${room}${late ? ', late' : ''}`);
  const node = atlas.rooms.get(room);
  if (!node) {
    out.push('  BAD there is no such room');
    continue;
  }
  const plan = await planOf(who);
  Object.assign(g.save, JSON.parse(save), { events: { '#opened': 1 }, keys: [], doors: {}, taken: {}, seen: {} });
  p.lent = false;
  p.stitches = new Set((late ? 'running+tacking+ladder+catch+wick+bell+plumb+toll+unpick+bias' : (only ?? kit).replace(/ /g, '+')).split('+').filter(Boolean));
  g.save.stitches = [...p.stitches];
  p.hpMax = p.hp = +(q.get('hp') ?? (late ? 9 : 5));
  if (q.get('crook')) g.save.kit = { ...g.save.kit, crooks: [...new Set([...(g.save.kit?.crooks ?? []), q.get('crook')])], crook: (p.crook = q.get('crook')) };
  for (const e of [...events, ...(late ? ['#dyer', '#provost', '#treadler', '#reader', '#row'].filter((e) => e !== plan.flag) : [])]) g.done(e);
  // The nearest bed, as rooms go.
  const beds = [];
  for (let list = [room], been = new Set(list); list.length && !beds.length; ) {
    const next = [];
    for (const id of list) {
      if (atlas.rooms.get(id).plan.bed) beds.push(id);
      for (const o of atlas.rooms.get(id).doors) {
        const to = atlas.across(o, id);
        const other = typeof to === 'string' ? to : (to?.id ?? (o.a === id ? o.b : o.a));
        if (other && !been.has(other)) been.add(other), next.push(other);
      }
    }
    list = next;
  }
  const bed = beds[0];
  g.save.bedRoom = bed;
  g.save.spawn = atlas.rooms.get(bed).plan.bed;
  const inn = q.get('door') ?? door ?? node.doors[0]?.id;
  if (!(await d.start(room, inn))) {
    out.push(...d.failed.splice(n).map((f) => '  BAD ' + f));
    continue;
  }
  for (const t of w.here.trouble) say(false, 'the room: ' + t.split('\n')[0]);
  const fight = async () => {
    await d.until(() => fightOf(g) && fightOf(g).ring.id === room && !fightOf(g).shutDown, 8);
    const f = fightOf(g),
      n = d.failed.length;
    // Down to where it is, if the way in is somewhere up above. It should wait for that.
    if (f?.above) {
      await d.wait(1.5);
      say(f.stage === 'asleep', `waits for the hero to come down to it (${f.stage})`);
      // A mark may hang in the water: what is walked to is the floor under it.
      const mark = f.ring.mark([who, `${who}.floor`].find((m) => f.ring.has(m))).at,
        at = Math.abs(mark.y - f.floor) < 5 ? mark.clone().setY(f.floor) : mark;
      for (let i = 0; i < 3 && f.above; i++) if (!(await d.find([at.clone().add(new T.Vector3(7, 0, 0)), at.clone().add(new T.Vector3(-7, 0, 0)), at.clone().add(new T.Vector3(0, 0, 7))], 'its floor'))) break;
      say(!f.above, `the way down to it${f.above ? ': ' + d.failed.splice(n).join('; ') : ''}`);
    }
    // The Carder turns over in its sleep until somebody has seen both its hands: round the rolls to where that is.
    if (who === 'carder' && f?.stage === 'asleep') {
      const had = f.moves;
      await d.wait(6);
      say(f.stage === 'asleep' && f.moves === had, `waits behind its rolls to be seen (${f.stage})`);
      const at = f.ring.mark(who).at;
      say(await d.find([at.clone().add(new T.Vector3(0, 0, 12.5))], 'the edge of its floor') && (await d.until(() => f.stage !== 'asleep', 6)), `seen, and wakes (${f.stage})`);
    }
    return f;
  };
  let f = await fight();
  if (!f || f.plan.id !== who) {
    say(false, `nobody is there to fight (${f?.plan.id ?? 'nothing at all'})`);
    out.push(...said);
    continue;
  }
  const spot = () => d.own().toArray().map((v) => v.toFixed(1)).join(', '),
    tale = (r) => `${r.how} after ${r.seconds} s, lost ${r.lost}, phases ${r.phases.join(' / ')} ${JSON.stringify(r.by)}`;
  if (f.plan.loose) {
    // Nobody has to fight this one: in by one door, and out by all the others.
    const hp = p.hp;
    for (const o of node.doors) {
      if (o.id === inn || w.doors.get(o.id)?.barred(room)) continue;
      if (w.here?.id !== room) await d.start(room, inn);
      const ok = await d.door(o.id, inn);
      say(ok, `passes by to ${o.id}, ${hp - p.hp} stitches poorer${ok ? '' : ': ' + d.failed.splice(n).join('; ')}`);
      p.hp = p.hpMax;
    }
    await d.start(room, inn);
    f = await fight();
  }
  if (q.get('lose') !== '0') {
    f.rand = random(5);
    const r = await play(g, f, 'idler', 150);
    say(r.how.startsWith('died') && r.seconds > 8, `standing still: ${tale(r)}${r.how.startsWith('died') ? '' : ` at ${spot()}, the boss ${f.stage}`}`);
    if (p.hp <= 0 || r.how.startsWith('died')) {
      const woke = await d.until(() => p.hp > 0 && w.here?.id === bed && !g.moving, 30);
      say(woke, `wakes in ${bed}${woke ? '' : `? No: ${w.here?.id}, ${p.hp} hp`}`);
      await d.wait(1);
      say(!w.sites.get(room)?.held, `the doors are open again${w.sites.get(room)?.held ? ` (${fightOf(g).stage})` : ''}`);
    } else p.hp = p.hpMax;
    if (!(await d.start(room, inn))) say(false, d.failed.splice(n).join('; '));
    f = await fight();
    say(f && f.health > 0.9, `it is as it was: ${f?.stage}, ${f?.health}`);
  }
  let r = null;
  for (let t = 0; t < +(q.get('tries') ?? 3); t++) {
    f.rand = random(t * 77 + 9 + +(q.get('seed') ?? 0));
    r = await play(g, f, style, 420); // the scenes round a Hand's fight count as well
    say(r.won || t < 2, `${style}: ${tale(r)}${r.won || r.how.startsWith('died') ? '' : ` at ${spot()}, ${p.move}, the boss ${f.stage} ${f.id}`}`);
    if (r.won || !r.how.startsWith('died')) break;
    await d.until(() => p.hp > 0 && w.here?.id === bed && !g.moving, 30);
    if (!(await d.start(room, inn))) break;
    f = await fight();
  }
  if (r?.won) {
    await d.wait(1.5);
    say(!!g.save.events[plan.flag], `${plan.flag} is written down`);
    say(!w.here.held, 'the doors are let go');
    say(p.hp > 0, `the hero has ${p.hp} of ${p.hpMax}`);
    // Still up on somebody's shoulder: step off, and down.
    if (d.own().y - d.own(f.ring.mark([who, `${who}.floor`].find((m) => f.ring.has(m))).at.clone()).y > 3) {
      const { at, yaw } = f.ring.mark(who),
        out = at.clone().add(new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(11));
      for (let i = 0; i < 300 && !(p.grounded && p.pos.y < at.y + 1); i++) d.lean(out), await d.frame();
      d.still();
      say(p.pos.y < at.y + 1, `down again (${spot()})`);
    }
    // The water goes down after her, and the floor isn't what it was.
    if (who === 'treadler') await d.wait(36), await d.through(['+plumb']);
    // What it leaves: everything the plan hangs on it, in this room.
    for (const i of node.plan.items ?? []) {
      if (!String(i.needs ?? '').includes(plan.flag) || g.save.taken[i.id]) continue;
      const got = await d.thing(i.id);
      await d.wait(0.6);
      say(got && !!g.save.taken[i.id], `${i.id}${got ? '' : ': ' + d.failed.splice(n).join('; ')}`);
      if (i.kind === 'stitch' && !p.has(i.what)) say(false, `${i.what} isn't in the hero's hand`);
    }
    await d.until(() => !document.querySelector('.ul-lesson:not([hidden])'), 0.5);
    const ways = async (when) => {
      for (const o of node.doors) {
        const need = atlas.need(o, room),
          open = !need || need.some((terms) => terms.every((t) => (t[0] === '#' ? !!g.save.events[t] : p.has(t))));
        // A latch lifts from one side only.
        if (!open || (o.kind === 'latch' && o.from !== room && !g.save.doors[o.id])) continue;
        if (w.here?.id !== room) await d.start(room, inn);
        // Right up to it, as anybody would: some listed ways stop just short of where a door notices you.
        const q = w.here.doors[o.id],
          flat = q.face !== 'up' && q.face !== 'down' && o.kind !== 'lift',
          sill = [q.at[0] + Math.sin(q.yaw) * 1.3, q.at[1], q.at[2] + Math.cos(q.yaw) * 1.3];
        const ok = flat ? (await d.walk(o.id, o.id === inn ? null : inn)) && (await d.go([sill])) && (await d.leave(o.id)) : await d.door(o.id, o.id === inn ? null : inn);
        say(ok, `${when}, out by ${o.id}${ok ? '' : ': ' + d.failed.splice(n).join('; ')}`);
      }
    };
    await ways('won');
    // And later.
    await d.start(room, inn);
    await d.wait(1);
    say(!(await d.until(() => fightOf(g)?.ring.id === room && !fightOf(g).shutDown && fightOf(g).stage !== 'over', 2)), 'coming back, nobody fights');
    for (const t of w.here.trouble) say(false, 'coming back: ' + t.split('\n')[0]);
    const again = (node.plan.items ?? []).filter((i) => g.save.taken[i.id] && g.things.all.some((e) => e.planned === i.id && !e.gone));
    if (again.length) say(false, `lies there twice: ${again.map((i) => i.id)}`);
  }
  if (d.failed.length > n) said.push(...d.failed.splice(n).map((l) => '      ' + l));
  out.push(...said);
}
localStorage.setItem(KEY, JSON.stringify(so));
return out.join('\n') + (so.i < names.length ? `\nnot come to: ${names.slice(so.i)}` : '');
