/**
 * A fight as whoever plays it sees it: the careful hero in the real room, a still every few seconds, on one sheet. Minutes, not seconds: it draws.
 *
 *   node tools/underloom/shot.mjs --room thrums.knot --script tools/underloom/boss/film.js --hud --size 1920x1620 --lines 405 --out snarl.png \
 *     --query "who=snarl&real=thrums.knot&at=th-3&knows=-&every=4"
 *
 * when=warn:snap:0.5,down::0.3   only these: the first time that stage of that move (or of any) is so far through, and then it stops
 * at: the door they come in by, else the first   knows: stitches, with + between, - for none   every, from: seconds   n, cols: how many stills, how many a row
 * after: stills once it is over (2.5 s apart)   style=careful|masher|idler   fight=0: only what is seen from the door   seed, hp   crook=weight: the head they have on
 */
const q = new URLSearchParams(location.hash.split('?')[1]), who = q.get('who'), room = q.get('real'), door = q.get('at'), kit = (q.get('knows') ?? 'running').split(/[+ ]/);
const { fightOf } = await import('/src/prototypes/underloom/bosses/index.ts'), { play } = await import('/src/prototypes/underloom/bosses/bot.ts'), { random } = await import('/src/prototypes/underloom/look/paint.ts');
const d = await drive({ god: false, budget: 900 }), { p } = d;
Object.assign(g.save, { events: { '#opened': 1, '#tuned': 1 }, taken: {} });
p.lent = false; p.stitches = new Set(kit.filter((k) => k !== '-')); p.hpMax = p.hp = +(q.get('hp') ?? 5);
if (q.get('crook')) g.save.kit = { ...g.save.kit, crooks: [...new Set([...(g.save.kit?.crooks ?? []), q.get('crook')])], crook: (p.crook = q.get('crook')) };
const N = +(q.get('n') ?? 24), cols = +(q.get('cols') ?? 4), W = 480, H = 270, every = +(q.get('every') ?? 3), from = +(q.get('from') ?? 0);
const c = document.createElement('canvas'); c.width = W * cols; c.height = H * Math.ceil(N / cols); const x = c.getContext('2d'); let n = 0, t = 0, next = from;
const snap = (label) => {
  if (n >= N) return;
  g.drawing = true; g.run(1 / 60); g.draw(); g.drawing = false;
  const X = (n % cols) * W, Y = Math.floor(n / cols) * H;
  x.drawImage(g.renderer?.domElement ?? document.querySelector('canvas'), X, Y, W, H);
  x.fillStyle = '#000a'; x.fillRect(X, Y, 200, 17); x.fillStyle = '#fff'; x.font = '12px sans-serif'; x.fillText(label, X + 4, Y + 13); n++;
};
const out = [];
g.drawing = false;
await d.start(room, door ?? d.w.atlas.rooms.get(room).doors[0].id);
if (q.get('look') !== '0') { snap('in the door'); }
if (q.get('fight') !== '0') {
  await d.until(() => fightOf(g)?.ring.id === room && !fightOf(g).shutDown, 8);
  const f = fightOf(g); f.rand = random(+(q.get('seed') ?? 9));
  // Some of them are fought up on something: up to it first.
  if (f.above) { await d.wait(1); const at = f.ring.mark([who, who + '.floor'].find((m) => f.ring.has(m))).at; await d.find([[7, 0], [-7, 0], [0, 7]].map(([a, b]) => at.clone().add(new T.Vector3(a, 0, b))), 'floor'); }
  // This one turns over in its sleep until somebody has come round the rolls.
  if (who === 'carder') { await d.wait(6); await d.find([f.ring.mark(who).at.clone().add(new T.Vector3(0, 0, 12.5))], 'edge'); }
  const moments = (q.get('when') ?? '').split(',').filter(Boolean).map((s) => s.split(':')), all = moments.length, DONE = 'every moment taken';
  const r = await play(g, f, q.get('style') ?? 'careful', 240, () => {
    t += 1 / 60;
    if (all) {
      const i = moments.findIndex(([s, id, k]) => f.stage === s && (!id || f.id === id) && f.k >= +k);
      if (i >= 0) moments.splice(i, 1), snap(`${f.phase + 1} ${f.stage} ${f.id ?? ''} ${f.k.toFixed(2)}`);
      if (!moments.length) throw new Error(DONE);
      return;
    }
    if (t >= next) { next += every; snap(`${t.toFixed(0)} s  ${f.phase + 1} ${f.stage} ${f.id ?? ''} ${f.k.toFixed(1)}`); }
  }).catch((e) => { if (e.message !== DONE) throw e; return { how: DONE, seconds: t.toFixed(0), lost: 0 }; });
  out.push(`${r.how} ${r.seconds} s, lost ${r.lost}`);
  for (let i = 0; i < +(q.get('after') ?? 3); i++) { g.run(2.5); await new Promise((o) => setTimeout(o, 60)); snap(`after ${(i + 1) * 2.5} s`); }
}
c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;object-fit:contain;background:#000'; document.body.append(c);
return out.join() + ` ${n} pictures`;
