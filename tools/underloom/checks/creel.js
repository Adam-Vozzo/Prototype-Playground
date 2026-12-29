/**
 * What the Creel does besides being walked through (that is checks/through.js with rooms=creel, and tools/underloom/ways/creel.js).
 *
 *   node tools/underloom/shot.mjs --room creel.run --script tools/underloom/checks/creel.js --query "part=above,queue,reacher,kite,dowager,beds"
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  out = {};
const parts = {
  /** Down into the Run beside the still heddle, with a bell and without the stitch that is lying there. */
  above: ['running+bell', [], async (d) => {
    if (!(await d.start('creel.run', 'cr-behind'))) return;
    const { dropIntoRun } = await import('/tools/underloom/ways/creel.js');
    if (!(await dropIntoRun(d))) return d.fail('did not clear the coaming');
    await d.find([d.w.here.p(-4.2, 16, -2)], 'the stitch');
    await d.go([[-5.6, 16.16, -2]]);
    await d.until(() => d.p.stitches.has('catch'), 4, 'the Catch Stitch');
    // No second interaction. The driver skips the salute, which must still count as seen.
    await d.until(() => d.g.save.flags['scene.snell.hat'] === 1, 12, 'Snell after the lesson');
    if (!d.g.save.events['#caught']) d.fail('#caught is not set');
    if (d.p.learning || d.g.director?.on) d.fail('Catch did not give back control');
    await d.through(['cr-12']);
  }],
  /** A bigger bobbin for the biggest crab. */
  queue: ['running', [], async (d) => {
    if (!(await d.start('creel.crabshelf', 'cr-4'))) return;
    const { p, g } = d,
      big = () => g.things.all.find((e) => e.kind === 'bobbin' && !e.gone && e.radius > 0.38);
    const b = big();
    if (!b) return d.fail('no big bobbin');
    await d.find([b.pos.clone()], 'the bobbin');
    for (let i = 0; i < 90 && Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z) > 1.1; i++) d.lean(b.pos, 0.5), await d.frame();
    d.still();
    await d.tap('use', 0.1);
    await d.wait(0.6);
    d.log.push(`holds ${p.carrying?.kind ?? 'nothing'}`);
    await d.find([d.w.here.p(-5.6, 0, -8.2)], 'the head of the queue');
    d.log.push(`still holds ${p.carrying?.kind ?? 'nothing'} at ${d.at.toArray().map((n) => n.toFixed(1))}`);
    d.aim(d.w.here.p(-7.2, 0.4, -8.6));
    await d.tap('use', 0.1);
    await d.wait(2);
    d.log.push(`it lies ${b.gone ? 'in use' : `${b.pos.distanceTo(d.w.here.p(-7.2, 0, -8.6)).toFixed(1)} m off, at ${b.vel.length().toFixed(1)} m/s, ${b.carriedBy ? 'carried' : 'loose'}`}`);
    await d.until(() => g.things.all.some((e) => e.planned === 'head-gaff' && !e.gone), 25, 'the pole');
    await d.go([[-5.88, 0, -6.97]]);
    await d.wait(1);
    if (!g.save.taken['head-gaff']) d.fail('the gaff is not taken');
  }],
  /** To the last Reacher, by a long fall; and out again. */
  reacher: ['running+catch+bias', [], async (d) => {
    if (!(await d.start('creel.crabshelf', 'cr-4'))) return;
    if (!(await d.through(['cr-14']))) return;
    await d.go([[-1.6, 0, 3.6], [1.6, 0, -5]]);
    await d.wait(0.5);
    for (const id of ['cr-notion-magpie', 'cr-page-reach']) if (!d.g.save.taken[id]) d.fail(`${id} is not taken`);
    await d.through(['cr-14', 'cr-4']);
  }],
  /** Up the flue on nothing but warm air. */
  kite: ['running+bell', [], async (d) => {
    if (!(await d.start('creel.flue', 'cr-16'))) return;
    await d.go([[0, 0, 0]]);
    let high = 0;
    d.press('jump');
    await d.wait(0.35);
    d.press('jump', false);
    await d.frame();
    for (let t = 0; t < 40 && d.at.y < 81.5; t += 1 / 30) {
      d.lean(d.w.here.p(0, 0, 0));
      d.press('jump');
      await d.frame();
      high = Math.max(high, d.at.y);
    }
    d.log.push(`rose to ${high.toFixed(1)}, now ${d.at.toArray().map((n) => n.toFixed(1))} ${d.p.move}`);
    for (let t = 0; t < 8 && !d.g.save.taken['cr-notion-kite']; t += 1 / 30) d.lean(d.w.here.p(0, 0, -9)), d.press('jump'), await d.frame();
    d.still();
    if (!d.g.save.taken['cr-notion-kite']) d.fail('the kite tail is not taken');
  }],
  /** The real Dowager in her own room: once by somebody who stands there, who has to wake up in a bed and find her whole; then in earnest, and on. */
  dowager: ['running+tacking+catch', ['#carder'], async (d) => {
    const { fightOf } = await import('/src/prototypes/underloom/bosses/index.ts'),
      { play } = await import('/src/prototypes/underloom/bosses/bot.ts'),
      { g, p } = d;
    for (const style of ['idler', 'careful']) {
      if (!(await d.start('creel.dowager', 'cr-10'))) return;
      p.hp = p.hpMax = 5;
      p.thread = 6;
      await d.go([[-19.6, 0, 0], [-13.6, 2.4, 0]]);
      const f = fightOf(g);
      if (!f) return d.fail('nobody to fight');
      const r = await play(g, f, style, style === 'idler' ? 60 : 200);
      d.log.push(`${style}: ${r.how} after ${r.seconds} s, lost ${r.lost}, phases ${r.phases.join(' / ')} ${JSON.stringify(r.by)}`);
      if (style === 'idler') {
        await d.wait(6);
        d.log.push(`then in ${d.w.here.id} at ${d.at.toArray().map((n) => n.toFixed(1))}, ${p.hp} of ${p.hpMax}`);
        if (p.hp < p.hpMax) d.fail('not mended after dying');
      } else if (!r.won) d.fail('she was not beaten');
    }
    if (!g.save.events['#dowager']) return d.fail('#dowager is not set');
    await d.wait(6);
    await d.through(['cr-11']);
  }],
  /** Both beds. */
  beds: ['running', [], async (d) => {
    for (const [room, door] of [['creel.counting', 'cr-2'], ['creel.highracks', 'cr-6']]) {
      if (!(await d.start(room, door))) continue;
      d.p.hp = 1;
      const bed = d.g.things.all.find((e) => e.kind === 'shelter' && !e.gone);
      if (!bed) return d.fail(`${room}: no bed`);
      await d.find([bed.pos.clone()], 'the bed');
      if (!(await d.use('shelter'))) await d.use();
      // The dark of a night is the page's own time, not the game's.
      for (let i = 0; i < 60 && d.p.hp < d.p.hpMax; i++) await d.wait(0.1), await new Promise((f) => setTimeout(f, 100));
      await new Promise((f) => setTimeout(f, 1500));
      await d.wait(0.5);
      d.log.push(`${room}: ${d.p.hp} of ${d.p.hpMax}`);
      if (d.p.hp < d.p.hpMax) d.fail(`${room}: the bed mends nothing`);
      await d.tap('jump');
      await d.wait(2);
    }
  }],
};
for (const name of (q.get('part') ?? Object.keys(parts).join()).split(',')) {
  // What an earlier run in the same browser did has not happened.
  for (const k of Object.keys(g.save.events)) delete g.save.events[k];
  const [stitches, events, play] = parts[name],
    d = await drive({ stitches, events });
  try {
    await play(d);
  } catch (e) {
    d.failed.push(e.stack.split('\n').slice(0, 3).join(' | '));
  }
  d.still();
  out[name] = { failed: d.failed.length ? d.failed : 'nothing', log: d.log.slice(-8), seconds: +d.time.toFixed(0) };
}
return out;
