/**
 * One careful fight in the real room: where the time went (by phase and stage), and the last two seconds before each stitch that was lost. Blind.
 *
 *   node tools/underloom/shot.mjs --room treadles.pikepool --script tools/underloom/boss/trace.js --query "who=pike&real=treadles.pikepool&at=tr-11&knows=running+plumb"
 *
 * runs=2   pain=0: only how many were lost   film=2 down: what the hero did in that phase and stage, step by step
 */
const q = new URLSearchParams(location.hash.split('?')[1]), who = q.get('who'), kit = (q.get('knows') ?? 'running').split('+').join(' ').split(' '), room = q.get('real'), door = q.get('at');
const { fightOf } = await import('/src/prototypes/underloom/bosses/index.ts'), { play } = await import('/src/prototypes/underloom/bosses/bot.ts'), { random } = await import('/src/prototypes/underloom/look/paint.ts');
const d = await drive({ god: false, budget: 200 }), { w, p } = d, out = [];
Object.assign(g.save, { events: { '#opened': 1, '#tuned': 1 }, taken: {} });
p.lent = false; p.stitches = new Set(kit); p.hpMax = p.hp = 5;
for (let run = 0; run < +(q.get('runs') ?? 1); run++) {
  g.save.events = { '#opened': 1, '#tuned': 1 };
  await d.start(room, door);
  await d.until(() => fightOf(g)?.ring.id === room && !fightOf(g).shutDown, 8);
  const f = fightOf(g);
  if (f.above) { await d.wait(1); const { at } = f.ring.mark(who); await d.find([at.clone().add(new T.Vector3(7, 0, 0)), at.clone().add(new T.Vector3(-7, 0, 0))], 'floor'); }
  f.rand = random(run * 77 + 9);
  const film = [], sum = {}, tape = [], pain = [];
  let hp = p.hp, bh = f.health, n = 0, dealt = {};
  const mid = () => f.ring.mark(who).at;
  const r = await play(g, f, 'careful', 240, () => {
    n++;
    const k = `${f.phase + 1} ${f.stage}${/warn|blow|spent/.test(f.stage) ? ' ' + f.id : ''}`;
    (sum[k] ??= [0, 0, 0])[0] += 1 / 60; sum[k][1] += f.apart / 60;
    if (f.health < bh) { sum[k][2] += bh - f.health; bh = f.health; } else bh = f.health;
    if (n % 6 === 0) { const a = f.ring.p(0, 0, 0); tape.push(`${f.stage}.${f.id} ${f.t.toFixed(2)}/${f.dur === Infinity ? '-' : f.dur.toFixed(2)} at ${p.pos.clone().sub(a).toArray().map((x) => x.toFixed(1))} v${p.vel.y.toFixed(1)} ${p.grounded ? 'G' : p.move} [${[...g.input.virtual.down]}] ${g.input.virtual.y.toFixed(1)},${g.input.virtual.x.toFixed(1)} boss ${f.at.clone().sub(a).toArray().map((x) => x.toFixed(1))}`); if (tape.length > 18) tape.shift(); }
    if (p.hp < hp) pain.push({ s: +(n / 60).toFixed(1), by: `${f.phase + 1}.${f.id}`, tape: tape.slice() });
    hp = p.hp;
    if (q.get('film') === `${f.phase + 1} ${f.stage}` && film.length < 160 && n % 5 === 0) film.push(`${f.t.toFixed(2)}/${f.dur.toFixed(2)} apart ${f.apart.toFixed(2)} y${(p.pos.y - f.floor).toFixed(2)} ${p.move} [${[...g.input.virtual.down]}] ${g.input.virtual.y.toFixed(1)},${g.input.virtual.x.toFixed(1)} hit ${f.health.toFixed(3)} parts ${f.parts.filter((o) => o.e.hit).map((o) => `${o.o.name} ${Math.hypot(o.e.pos.x - p.pos.x, o.e.pos.z - p.pos.z).toFixed(2)}r${o.e.radius} y${(o.e.pos.y - f.floor).toFixed(1)}..${(o.e.pos.y + o.e.height - f.floor).toFixed(1)}`)}`);
  });
  const s = {}; for (const [k, [t, a, h]] of Object.entries(sum)) s[k] = `${t.toFixed(1)} s, ${(a / t).toFixed(1)} m off${h ? `, took ${(h * 100).toFixed(0)}%` : ''}`;
  out.push({ how: r.how, seconds: r.seconds, lost: r.lost, phases: r.phases, sum: s, film: film.length ? film : undefined, pain: q.get('pain') === '0' ? pain.length : pain });
  if (p.hp <= 0) await d.until(() => p.hp > 0 && !g.moving, 30);
}
return JSON.stringify(out, null, 1);
