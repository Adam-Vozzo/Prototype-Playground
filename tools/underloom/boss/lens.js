/**
 * Does the picture ever get inside a body one climbs? A fight by the careful hero in the real room; ten times a second the lens is tried against the closed
 * skins of the boss (it is in one if a line out of it leaves more of them than it enters), and how much of the hero can be seen is counted as well.
 * The first few times it is inside go on a sheet, evenly spread. Without a picture: --blind.
 *
 *   node tools/underloom/shot.mjs --blind --room treadles.foot --script tools/underloom/boss/lens.js --query "who=treadler&real=treadles.foot&at=tr-13&knows=running+plumb"
 *
 * hand: seconds between somebody turning the picture by hand, to and fro; 0, the default, for one who never does.   n: how many pictures   seed, hp, style
 */
const q = new URLSearchParams(location.hash.split('?')[1]), who = q.get('who'), room = q.get('real'), kit = (q.get('knows') ?? 'running').split(/[+ ]/);
const { fightOf } = await import('/src/prototypes/underloom/bosses/index.ts'), { play } = await import('/src/prototypes/underloom/bosses/bot.ts'), { random } = await import('/src/prototypes/underloom/look/paint.ts');
const d = await drive({ god: false, budget: 900 }), { p } = d;
Object.assign(g.save, { events: { '#opened': 1, '#tuned': 1 }, taken: {} });
p.lent = false; p.stitches = new Set(kit.filter((k) => k !== '-')); p.hpMax = p.hp = +(q.get('hp') ?? 20);
g.drawing = false;
await d.start(room, q.get('at') ?? d.w.atlas.rooms.get(room).doors[0].id);
await d.until(() => fightOf(g)?.ring.id === room && !fightOf(g).shutDown, 8);
const f = fightOf(g); f.rand = random(+(q.get('seed') ?? 9));
// Its closed skins: whatever hangs with the skin of its face.
let head = null; g.scene.traverse((o) => { if (o.isMesh && o.material.uniforms?.uFlashAt === f.body.core.skin.uniforms.uFlashAt) head = o; });
// The head hangs in a part, and that in a group with all the rest of the body; a body whose parts lie loose in the room has only its face tried.
const body = head.parent.parent, all = [];
(body === f.ring.m.group ? head : body).traverse((o) => o.isMesh && o.geometry.getAttribute('position')?.count > 200 && all.push(o));
const ray = new T.Raycaster(), n = new T.Vector3(), ways = [[0.31, 0.9, 0.2], [-0.8, 0.33, 0.51], [0.42, -0.2, -0.88]].map((a) => new T.Vector3(...a).normalize());
const deep = (at) => ways.filter((dir) => {
  ray.set(at, dir); ray.far = 60; let sum = 0;
  for (const h of ray.intersectObjects(all, false)) sum += Math.sign(n.copy(h.face.normal).transformDirection(h.object.matrixWorld).dot(dir));
  return sum > 0;
}).length > 1;
// They are drawn from both sides, and a line has to meet both.
const sides = all.map((o) => [o.material, o.material.side]); for (const [m] of sides) m.side = T.DoubleSide;
const N = +(q.get('n') ?? 12), blind = q.get('n') === '0', c = document.createElement('canvas'), cols = 4, W = 480, H = 270; c.width = W * cols; c.height = H * Math.ceil(N / cols); const x = c.getContext('2d');
let t = 0, look = 0, tries = 0, bad = 0, shots = 0, last = -9, near = 0, hid = 0; const chest = new T.Vector3(), way = new T.Vector3(), by = {}, hand = +(q.get('hand') ?? 0);
const r = await play(g, f, q.get('style') ?? 'careful', 240, () => {
  t += 1 / 60;
  if (hand) g.rigging.yaw += Math.sin((t / hand) * Math.PI) * 0.03;
  if ((look += 1 / 60) < 0.1 || !f.on) return;
  look = 0; tries++;
  const up = Math.round(p.pos.y - f.ring.mark(who).at.y), key = `${f.phase + 1}@${up}m`;
  if (g.camera.position.distanceTo(p.pos) < 1.6) near++;
  // Something of hers that doesn't give way stands before the hero.
  chest.copy(p.pos).y += p.height * 0.6;
  const wall = g.solids.ray(g.camera.position, way.copy(chest).sub(g.camera.position).normalize(), g.camera.position.distanceTo(chest) - 0.3);
  if (wall) { const m = wall.mover?.node.children[0]?.material?.uniforms?.uThin?.value; if (m !== 1) hid++; }
  if (!deep(g.camera.position)) return;
  bad++; by[key] = (by[key] ?? 0) + 1;
  if (shots < N && t - last > 1.5 && !blind) {
    last = t; g.drawing = true; g.run(1 / 60); g.draw(); g.drawing = false;
    const X = (shots % cols) * W, Y = Math.floor(shots / cols) * H;
    x.drawImage(g.renderer?.domElement ?? document.querySelector('canvas'), X, Y, W, H);
    x.fillStyle = '#000a'; x.fillRect(X, Y, 220, 17); x.fillStyle = '#fff'; x.font = '12px sans-serif'; x.fillText(`${t.toFixed(0)} s  ${key} ${f.stage} ${f.id}`, X + 4, Y + 13); shots++;
  }
});
for (const [m, s] of sides) m.side = s;
c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;object-fit:contain;background:#000'; if (!blind) document.body.append(c);
return `${who}: ${r.how} ${r.seconds} s; the lens was inside it ${bad} of ${tries} times (${((bad / tries) * 100).toFixed(1)} %) ${JSON.stringify(by)}; nearer than 1.6 m to the hero ${near} times; hidden from it by something that doesn't give way ${hid} times; a point in its head reads ${deep(new T.Vector3(0, 1.4, 0).applyMatrix4(head.matrixWorld)) ? 'inside' : 'OUTSIDE: this check is broken'}; ${all.length} skins`;
