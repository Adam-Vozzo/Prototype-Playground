/**
 * Somebody falls off a body one climbs, in every direction and from two heights: can they be seen the whole way down? Ten times a second a line goes from
 * the lens to the hero's chest through what is drawn (not through what is solid): is there something of hers in the way that doesn't give way?
 * The first such moments go on a sheet, one a fall. In phase `phase` (1 by default, the second).
 *
 *   node tools/underloom/shot.mjs --room treadles.foot --script tools/underloom/boss/falls.js --size 1920x1620 --lines 405 --out out/falls.png \
 *     --query "who=treadler&real=treadles.foot&at=tr-13&knows=running+plumb&up=8.6,11.5"
 *
 * up: heights over its mark they are thrown from   ways: how many directions   push: how fast, m/s   out: how far from her middle they start   turn: how the picture is turned to the fall, degrees, several with commas
 */
const q = new URLSearchParams(location.hash.split('?')[1]), who = q.get('who'), room = q.get('real');
const { fightOf } = await import('/src/prototypes/underloom/bosses/index.ts');
const d = await drive({ god: true, budget: 900 }), { p } = d;
Object.assign(g.save, { events: { '#opened': 1, '#tuned': 1 }, taken: {} });
p.lent = false; p.stitches = new Set((q.get('knows') ?? 'running').split(/[+ ]/)); p.hpMax = p.hp = 40; g.drawing = false;
await d.start(room, q.get('at')); await d.until(() => fightOf(g)?.ring.id === room && !fightOf(g).shutDown, 8);
const f = fightOf(g), mark = f.ring.mark(who).at;
await d.find([[7, 0], [-7, 0], [0, 7]].map(([a, b]) => mark.clone().add(new T.Vector3(a, 0, b))), 'floor'); await d.until(() => f.on, 20);
// Between two moves only: a move belongs to its phase.
await d.until(() => f.stage === 'roam', 30); f.phase = +(q.get('phase') ?? 1);
let head = null; g.scene.traverse((o) => { if (o.isMesh && o.material.uniforms?.uFlashAt === f.body.core.skin.uniforms.uFlashAt) head = o; });
const all = []; head.parent.parent.traverse((o) => o.isMesh && o.geometry.getAttribute('position')?.count > 200 && all.push(o));
for (const o of all) o.material.side = T.DoubleSide;
const ray = new T.Raycaster(), chest = new T.Vector3(), way = new T.Vector3();
const c = document.createElement('canvas'); c.width = 1920; c.height = 1620; const x = c.getContext('2d');
const ways = +(q.get('ways') ?? 10), push = +(q.get('push') ?? 5), from = +(q.get('out') ?? 1.5), out = []; let n = 0, tries = 0, bad = 0, fell = 0, before = 0;
for (const up of (q.get('up') ?? '8.6').split(',').map(Number)) for (const turn of (q.get('turn') ?? '0').split(',').map(Number)) for (let i = 0; i < ways; i++) {
  const a = (i / ways) * Math.PI * 2; p.hp = 40; p.pos.set(mark.x + Math.sin(a) * from, mark.y + up, mark.z + Math.cos(a) * from + 1); p.vel.set(0, 0, 0); g.rigging.yaw = a + (turn * Math.PI) / 180; g.run(0.3);
  p.vel.set(Math.sin(a) * push, 3, Math.cos(a) * push); let hidden = 0, longest = 0, shown = false, high = p.pos.y;
  for (let k = 0; k < 40; k++) {
    g.run(0.1); tries++; chest.copy(p.pos).y += p.height * 0.6; const eye = g.camera.position, len = way.copy(chest).sub(eye).length();
    ray.set(eye, way.divideScalar(len)); ray.far = Math.max(0.1, len - 0.45);
    const hits = ray.intersectObjects(all, false); if (hits.length) before++;
    const hit = hits.find((h) => h.object.material.uniforms?.uThin?.value !== 1);
    if (!hit) { hidden = 0; continue; }
    bad++; hidden += 0.1; longest = Math.max(longest, hidden);
    if (!shown && hidden > 0.25 && n < 24) {
      shown = true; g.drawing = true; g.run(1 / 60); g.draw(); g.drawing = false; const X = (n % 4) * 480, Y = Math.floor(n / 4) * 270; n++;
      x.drawImage(g.renderer?.domElement ?? document.querySelector('canvas'), X, Y, 480, 270); x.fillStyle = '#fff'; x.font = '12px sans-serif'; x.fillText(`${up} m, way ${i}, turn ${turn}, ${(k / 10).toFixed(1)} s`, X + 4, Y + 13);
      const wall = g.solids.ray(eye, way, len - 0.45); out.push(`${up} way ${i} turn ${turn} at ${(k / 10).toFixed(1)} s: eye to hero ${len.toFixed(1)}, drawn thing at ${hit.distance.toFixed(2)}, solid ${wall ? 'yes, mover ' + !!wall.mover : 'NO'}`);
    }
  }
  if (high - p.pos.y > 3) fell++;
  if (longest) out.push(`  way ${i}: hidden ${longest.toFixed(1)} s at a stretch`);
}
c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;object-fit:contain;background:#000'; document.body.append(c);
return `${who}: hidden ${bad} of ${tries} looks (${((bad / tries) * 100).toFixed(1)} %); ${fell} falls of more than 3 m; something of hers before the hero, giving way or not, ${before} times\n` + out.join('\n');
