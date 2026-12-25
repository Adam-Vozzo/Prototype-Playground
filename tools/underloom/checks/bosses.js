// Is a boss fair, and can it be beaten? The numbers are judged first, then three heroes try it on the real controls. Run by:
//   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/bosses.js --query "who=snarl&runs=3&styles=careful"
// corners=0 leaves out the search for safe places, again=0 the second bout.
// hands: how many of the Hands have let go already (0 to 3), which makes it go straight on from move to move more often.
// who: a boss (default: every one, numbers only). runs: how often each style tries. styles: careful,masher,idler
const src = '/src/prototypes/underloom/bosses/';
const { bosses, planOf, offerOf } = await import(src + 'index.ts'),
  { judge } = await import(src + 'moves.ts'),
  { yard } = await import(src + 'yard.ts'),
  { play } = await import(src + 'bot.ts'),
  { random } = await import('/src/prototypes/underloom/look/noise.ts');
const q = new URLSearchParams(location.hash.split('?')[1]),
  who = q.get('who'),
  runs = +(q.get('runs') ?? 1),
  styles = (q.get('styles') ?? 'careful,masher,idler').split(','),
  out = [];
let bad = 0;
const say = (ok, s) => {
  if (!ok) bad++;
  out.push(`${ok ? 'ok  ' : 'BAD '} ${s}`);
};
for (const id of who ? [who] : bosses) {
  const plan = await planOf(id),
    { wrong, verdicts } = judge(plan.phases, plan.owns, plan.legs);
  say(!wrong.length, `${plan.name}: the numbers${wrong.length ? '\n       ' + wrong.join('\n       ') : ' are fair'}`);
  say(plan.wakes <= 3 && plan.ends <= 3.5, `wakes in ${plan.wakes} s, ends in ${plan.ends} s`);
  if (q.get('moves')) for (const v of verdicts) out.push('       ' + v.move + ' ' + JSON.stringify(v.works));
}
for (const id of who ? [who] : bosses) {
  const { again, name } = await planOf(id);
  if (!again) continue;
  const { wrong } = judge(again.phases, again.owns);
  say(!wrong.length, `${name}, the second bout: the numbers${wrong.length ? '\n       ' + wrong.join('\n       ') : ' are fair'}`);
}
if (who) {
  g.drawing = false;
  const p = g.player;
  for (const style of styles)
    for (let n = 0; n < runs; n++) {
      const f = await yard(g, who, n > 0);
      const plan = f.plan;
      p.lent = false;
      p.stitches = new Set(plan.owns);
      p.hp = p.hpMax = 5;
      p.thread = 6;
      f.rand = random(n * 77 + 5 + +(q.get('seed') ?? 0));
      f.hands = +(q.get('hands') ?? 0);
      const t0 = performance.now(),
        r = await play(g, f, style, style === 'idler' ? 60 : 240),
        real = ((performance.now() - t0) / 1000).toFixed(0),
        tale = `${style} ${n + 1}: ${r.how} after ${r.seconds} s, lost ${r.lost}, mended ${r.mended}, down ${r.downs}x, open ${r.open} s, phases ${r.phases.join(' / ')} s ${JSON.stringify(r.by)} [${real} s to run]`;
      if (style === 'careful') say(r.won && r.seconds < 180, tale);
      if (style === 'masher') say(!r.won, tale);
      if (r.how.startsWith('died')) {
        g.run(0.5);
        const home = g.area.spawns.porch.pos.distanceTo(p.pos);
        if (f.stage !== 'asleep' || f.health !== 1 || p.hp !== p.hpMax || home > 1) say(false, `after dying: the boss is ${f.stage} at ${f.health}, hero ${p.hp}/${p.hpMax}, ${home.toFixed(1)} m from the porch`);
      }
      if (style === 'idler') say(!r.won && r.how !== 'time ran out' && r.seconds > 8, tale);
    }
}
// Asked for again: it begins, both walk away from it, and whoever it was is there to ask once more, won or lost.
if (who && (await planOf(who)).again && q.get('again') !== '0') {
  const p = g.player,
    { again } = await planOf(who);
  for (const style of ['careful', 'idler']) {
    await yard(g, who, true, true);
    const offer = offerOf(g);
    if (!offer) {
      say(false, 'nobody asks for a second bout');
      break;
    }
    const mid = g.area.spawns.porch.pos.clone().setZ(8);
    p.lent = false;
    p.stitches = new Set(again.owns);
    p.hp = p.hpMax = 5;
    p.place(mid, Math.PI);
    g.run(0.3);
    const f = await offer.begin();
    f.rand = random(41);
    const r = await play(g, f, style, 240);
    // The body is put away on the next step, and whoever it was comes back a moment after.
    for (let n = 0; n < 3; n++) {
      g.run(0.3);
      await new Promise((d) => setTimeout(d, 60));
    }
    const back = offerOf(g) && g.things.all.some((e) => e.name === who && !e.gone),
      left = g.things.all.filter((e) => e.kind === 'target' && !e.gone).length;
    say(r.won === (style === 'careful') && back && !left, `second bout, ${style}: ${r.how} after ${r.seconds} s, lost ${r.lost}; ${back ? 'asks again afterwards' : 'NOBODY is there afterwards'}${left ? `, and ${left} parts of the fight were left behind` : ''}`);
  }
}
// Nowhere is safe: stand in each corner and at each wall, and see whether it comes.
if (who && q.get('corners') !== '0') {
  const p = g.player,
    f = await yard(g, who, true),
    { min, max } = f.ring.box,
    spots = [];
  for (const x of [min.x + 1, 0, max.x - 1]) for (const z of [min.z + 1, 0, max.z - 1]) if (x || z) spots.push([x, z]);
  // One that keeps to its own ground: all round the edge of that, and what is past it is said, not hidden.
  const { keeps } = f.plan;
  const mid = (f.ring.has(who) ? f.ring.mark(who) : f.ring.mark(who + '.floor')).at.clone(),
    wet = !!f.plan.legs?.sink;
  if (keeps)
    spots.splice(0, 9, ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => [mid.x + Math.sin(i * 0.785) * keeps, mid.z + Math.cos(i * 0.785) * keeps]).filter(([x, z]) => x > min.x && x < max.x && z > min.z && z < max.z));
  if (wet && !keeps) spots.push([3, 0, 'afloat']);
  const missed = [];
  for (const [x, z, afloat] of spots) {
    f.reset();
    p.hp = p.hpMax = 50;
    const at = (f.ring.has(who) ? f.ring.mark(who) : f.ring.mark(who + '.floor')).at.clone();
    p.place(at.set(at.x, at.y, at.z + 6), 0);
    f.wake();
    g.run(4);
    p.place(at.set(x, f.floor + 0.05, z), 0);
    if (wet && !afloat)
      for (let n = 0; n < 12 && !p.deep; n++) {
        g.input.virtual.down.add('crouch');
        g.run(0.05);
        g.input.virtual.down.delete('crouch');
        g.run(0.4);
      }
    const hp = p.hp;
    let t = 0;
    while (p.hp >= hp && t < 25) {
      g.run(0.25);
      t += 0.25;
    }
    if (t >= 25) missed.push(`${x.toFixed(0)},${z.toFixed(0)}${afloat ?? ''}`);
    await new Promise((r) => setTimeout(r));
  }
  say(!missed.length, missed.length ? `safe for ever standing at ${missed.join(' | ')}` : keeps ? `nowhere within ${keeps} m is out of its reach; further off nobody is touched` : 'nowhere in the arena is out of its reach');
}
return out.join('\n') + `\n${bad ? bad + ' wrong' : 'all well'}`;
