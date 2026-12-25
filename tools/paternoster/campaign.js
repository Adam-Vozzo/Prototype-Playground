// One save carried through the floors by the bot, as a player would: ride up, take a reward, back to the landing, next floor.
//   node tools/paternoster/shot.mjs --seed 5 --run "window.__trip={turns:1}" --script tools/paternoster/campaign.js
// __trip = { turns, skill, from, items } (items: ids to wear from the start). One line per floor.
const trip = Object.assign({ turns: 1, skill: 0.6, from: 1 }, window.__trip);
const { app, sim } = p;
const bot = await (await fetch('/tools/paternoster/bot.js')).text();
const run = new (Object.getPrototypeOf(async () => {}).constructor)('p', bot);
const ride = async (go) => { const w = go(); for (let i = 0; i < 5; i++) { p.run(0.5); await new Promise((r) => setTimeout(r)); } await w; };
const lines = [];
app.mode = 'hub';
for (let turn = 1; turn <= trip.turns; turn++) {
  for (let f = turn === 1 ? trip.from : 1; f <= 3; f++) {
    for (let go = 1; go <= 4; go++) {
      if (!(turn > 1 && f === 1 && go === 1)) await ride(() => app.go(f));
      for (const id of trip.items ?? []) { const it = sim.roll({}); it.def = id; it.sockets = []; sim.gain(it); sim.equip(it.uid); }
      window.__botOpts = { seconds: 600, skill: trip.skill };
      const r = await run(p);
      app.pilot = null;
      const boss = r.log.filter((l) => l.includes('  boss ')), at = (l) => (l ? parseFloat(l) : NaN);
      const items = r.log.filter((l) => /  item  /.test(l));
      const fell = r.log.filter((l) => /  down  /.test(l)).map((l) => Math.round(at(l)));
      lines.push(`turn ${turn} floor ${f}${go > 1 ? ' try ' + go : ''}: ${r.mode === 'tally' ? 'done' : 'LOST'} ${r.seconds}s kills ${r.kills} fight ${r.fightShare} | downs ${r.downs}${fell.length ? ' at ' + fell : ''} hurt ${r.hurt} ${JSON.stringify(r.byFoe)} | boss ${(at(boss.at(-1)) - at(boss[0])).toFixed(0)}s from ${at(boss[0])} | items ${items.length} first ${at(items[0])} | ${r.volts}V grade ${r.grade} solder ${r.solder} coupons ${r.coupons} | ${r.msPerFrame}ms${r.left.length ? ' left ' + r.left + ' standing at ' + r.at : ''} ${r.log.filter((l) => /stuck|no nearer|left behind/.test(l)).join('; ')}`);
      if (r.mode === 'tally') { await ride(() => (app.take(2), new Promise((s) => setTimeout(s, 0)))); sim.equip(sim.profile.bag?.at(-1)?.uid); break; }
      p.run(2); await new Promise((r2) => setTimeout(r2, 1700)); p.run(0.5);
      await ride(() => app.go(0));
    }
  }
  if (turn < trip.turns) await ride(() => (app.overTheTop(), new Promise((s) => setTimeout(s, 0))));
}
return lines.join('\n');
