/**
 * All round a body one climbs, on the floor and on it, and every way the picture can be turned from there: is the lens ever inside one of its closed skins,
 * and can the hero be seen? The fight stands still meanwhile. What fails goes on a sheet (with --out).
 *
 *   node tools/underloom/shot.mjs --room treadles.foot --script tools/underloom/boss/round.js --hud --size 1920x1080 --lines 405 --out round.png --query "who=treadler&knows=running+plumb"
 */
const q = new URLSearchParams(location.hash.split('?')[1]), who = q.get('who');
const { fightOf } = await import('/src/prototypes/underloom/bosses/index.ts');
const d = await drive({ god: true, budget: 900 }), { p } = d;
Object.assign(g.save, { events: { '#opened': 1, '#tuned': 1 }, taken: {} });
p.lent = false; p.stitches = new Set((q.get('knows') ?? 'running').split(/[+ ]/)); g.drawing = false;
await d.start(g.area.room, q.get('at') ?? d.w.atlas.rooms.get(g.area.room).doors[0].id);
await d.until(() => fightOf(g)?.ring.id === g.area.room && !fightOf(g).shutDown, 8);
const f = fightOf(g), mid = f.ring.mark(who).at.clone();
let head = null; g.scene.traverse((o) => { if (o.isMesh && o.material.uniforms?.uFlashAt === f.body.core.skin.uniforms.uFlashAt) head = o; });
const all = []; head.parent.parent.traverse((o) => o.isMesh && o.geometry.getAttribute('position')?.count > 200 && all.push(o));
const ray = new T.Raycaster(), n = new T.Vector3(), a = new T.Vector3(), ways = [[0.31, 0.9, 0.2], [-0.8, 0.33, 0.51], [0.42, -0.2, -0.88]].map((o) => new T.Vector3(...o).normalize());
const inside = (at) => ways.filter((dir) => {
  ray.set(at, dir); ray.near = 0; ray.far = 60; let sum = 0;
  for (const h of ray.intersectObjects(all, false)) sum += Math.sign(n.copy(h.face.normal).transformDirection(h.object.matrixWorld).dot(dir));
  return sum > 0;
}).length > 1;
f.step = () => {};
// solid=1: as if the picture could go through none of it.
if (q.get('solid')) for (const m of g.solids.movers) if (m.clear) m.clear = false;
// Where one can stand: down on whatever is under a grid of points, at every height there is something.
const spots = [], down = new T.Vector3(0, -1, 0);
for (let x = -12; x <= 20; x += 2.2) for (let z = -6; z <= 15; z += 2.2) {
  let y = mid.y + 15;
  for (let i = 0; i < 5; i++) {
    const h = g.solids.ray(a.set(mid.x + x, y, mid.z + z), down, y - mid.y + 1);
    if (!h) break;
    if (h.normal.y > 0.6 && g.solids.fits(new T.Vector3(mid.x + x, h.point.y + 0.06, mid.z + z), p.radius, 1.5)) spots.push(new T.Vector3(mid.x + x, h.point.y + 0.05, mid.z + z));
    y = h.point.y - 1.9;
  }
}
const N = +(q.get('n') ?? 16), W = 480, H = 270, c = document.createElement('canvas'); c.width = W * 4; c.height = H * Math.ceil(N / 4); const x = c.getContext('2d');
const all_ = spots.length, held = spots.filter((s) => inside(a.copy(s).setY(s.y + 0.8)));
for (const s of held) spots.splice(spots.indexOf(s), 1);
let shots = 0, tries = 0, close = 0; const bad = {};
for (const [i, s] of spots.entries()) {
  for (let w = 0; w < 8; w++) for (const pitch of [0.1, 0.5]) {
    p.place(s, 0); p.vel.set(0, 0, 0); g.rigging.yaw = (w * Math.PI) / 4; g.rigging.pitch = pitch; g.run(0.05); g.rigging.yaw = (w * Math.PI) / 4; g.rigging.pitch = pitch; g.run(0.45);
    tries++;
    const at = g.camera.position.clone(), in_ = inside(at);
    if (at.distanceTo(p.pos) < 1.9) close++;
    if (!in_) continue;
    const key = `${Math.round(s.x - mid.x)},${Math.round(s.y - mid.y)},${Math.round(s.z - mid.z)}`; bad[key] = (bad[key] ?? 0) + 1;
    if (shots < N && bad[key] === 1) {
      g.drawing = true; g.run(1 / 60); g.draw(); g.drawing = false;
      const X = (shots % 4) * W, Y = Math.floor(shots / 4) * H;
      x.drawImage(g.renderer?.domElement ?? document.querySelector('canvas'), X, Y, W, H); x.fillStyle = '#fff'; x.font = '12px sans-serif'; x.fillText(`${key} way ${w} pitch ${pitch}`, X + 4, Y + 13); shots++;
    }
  }
  if (i % 8 === 0) await new Promise((o) => setTimeout(o));
}
c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;object-fit:contain;background:#000'; document.body.append(c);
const n_ = Object.values(bad).reduce((s, v) => s + v, 0);
return `${who}: ${all_} places with room for the hero, ${held.length} of them inside its skin (nobody should ever get there); from the other ${spots.length}, ${tries} pictures, inside it in ${n_} (${((n_ / tries) * 100).toFixed(1)} %), within 1.9 m of the hero in ${close}: ${JSON.stringify(bad)}`;
