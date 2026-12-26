/**
 * One boss's warnings and blows at the game's own camera, on one sheet, each held at the moment you name.
 *
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/boss/tells.js --hud --size 1440x1080 --lines 405 --out sheet.png \
 *     --query "who=snarl&do=0.slap@w0.8,0.slap@b0.5,1.drop@w0.6/7,2.haul@s0.3"
 *
 * do: phase.move@stage+how far through it (0..1), and /metres away if you like. Stages: w warn, b blow, s spent, d down, r roam (seconds), t turns,
 * e ends, a asleep. far=4.5 for all of them. lock=0. In its real room: --room thrums.knot and &real=thrums.knot:th-3 (that part was never tried).
 */
const src = '/src/prototypes/underloom/bosses/';
const { yard } = await import(src + 'yard.ts'), { fightOf } = await import(src + 'index.ts');
const q = new URLSearchParams(location.hash.split('?')[1]), who = q.get('who');
const list = q.get('do').split(','), cols = +(q.get('cols') ?? 3), W = 480, H = 270;
const c = document.createElement('canvas'); c.width = W * cols; c.height = H * Math.ceil(list.length / cols);
const x = c.getContext('2d'), stage = { w: 'warn', b: 'blow', s: 'spent', d: 'down', r: 'roam', t: 'turns', e: 'ends', a: 'asleep', k: 'wakes', o: 'over' };
const p = g.player; p.lent = false; if (q.get('owns')) p.stitches = new Set(q.get('owns').split('.').filter(Boolean));
const real = q.get('real'), d = real ? await drive({ god: false, draw: false, budget: 400 }) : null;
const inside = async () => { // the real room: straight to the fight, no scene
  Object.assign(g.save, { events: { '#opened': 1 }, taken: {} });
  if (!fightOf(g) || fightOf(g).ring.id !== real.split(':')[0]) await d.start(...real.split(':'));
  await d.until(() => fightOf(g)?.ring.id === real.split(':')[0] && !fightOf(g).shutDown, 8);
  const f = fightOf(g); f.reset(); f.wake(); return f;
};
let f = null, n = 0;
for (const one of list) {
  const [, ph, id, st, k, far = q.get('far') ?? '4.5'] = one.match(/^(\d)\.(\w+)@(\w)([\d.]+)(?:\/([\d.]+))?(?:~([-\d._]+))?/), spot = one.split('~')[1]?.split('_').map(Number);
  if (!f || q.get('fresh') !== '0') f = real ? await inside() : await yard(g, who, true);
  p.hp = p.hpMax = 5; g.drawing = false;
  const home = (f.ring.has(who) ? f.ring.mark(who) : f.ring.mark(who + '.floor')).at;
  const yaw = real ? (f.ring.has(who) ? f.ring.mark(who) : f.ring.mark(who + '.floor')).yaw : 0;
  p.place(home.clone().add(new T.Vector3(+(q.get('side') ?? 0), 0, +far + 2).applyAxisAngle(new T.Vector3(0, 1, 0), yaw)), yaw + Math.PI);
  const hurt = p.hurt; p.hurt = () => 'none';
  if (stage[st] === 'asleep') g.run(+k * 3);
  else {
    let t = 0; while (!f.on && t++ < 900) g.run(1 / 60);
    if (+ph > 0) { while (f.phase < +ph) { f.wound(9999); t = 0; while (f.stage === 'turns' && !(stage[st] === 'turns' && f.phase === +ph && f.k >= +k) && t++ < 900) g.run(1 / 60); if (stage[st] === 'turns' && f.phase === +ph) break; } }
    if (stage[st] !== 'turns') {
      g.run(0.9);
      const at = f.at.clone(), a = Math.atan2(p.pos.x - at.x, p.pos.z - at.z) || 0;
      if (st !== 'r') { p.place(at.clone().setY(f.floor).add(new T.Vector3(Math.sin(a), 0, Math.cos(a)).multiplyScalar(+far)), a + Math.PI); if (spot) { p.place(home.clone().add(new T.Vector3(...spot)), Math.PI); g.rigging.reset?.(g); g.run(0.5); } g.run(0.02);
        if (st === 'd') f.down(4); else if (st === 'e' || st === 'o') { f.phase = f.plan.phases.length - 1; f.wound(9999); } else f.begin(f.now.moves[id] ? id : Object.keys(f.now.moves)[0]);
        if (q.get('lock') !== '0' && st !== 'e' && st !== 'o') p.lock = f.body.core;
        t = 0; while ((f.stage !== stage[st] || (f.k < +k && f.dur < 99) || (f.id !== id && f.now.moves[id] && !'deo'.includes(st))) && t++ < 1500) g.run(1 / 60);
        if (f.dur > 99) g.run(+k);
      } else { if (q.get('lock') !== '0') p.lock = f.body.core; g.run(+k); }
    }
  }
  p.hurt = hurt;
  g.drawing = true; g.run(1 / 60); g.draw();
  const r = g.renderer?.domElement ?? document.querySelector('canvas');
  x.drawImage(r, (n % cols) * W, Math.floor(n / cols) * H, W, H);
  x.fillStyle = '#000a'; x.fillRect((n % cols) * W, Math.floor(n / cols) * H, 190, 18); x.fillStyle = '#fff'; x.font = '13px sans-serif'; x.fillText(one + '  ' + f.stage + ' ' + f.k.toFixed(2), (n % cols) * W + 4, Math.floor(n / cols) * H + 13);
  n++;
}
c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;object-fit:contain;background:#000';
document.body.append(c);
return list.length;
