/**
 * Blows on the best china, by the button, one picture after another (docs/underloom/handover/weight.md).
 *   node tools/underloom/film.mjs tools/underloom/films/china.js out/dish.jpg --room moth.larder --query "do=dish"
 * --query  do=   dish, pig, egg, parcels, chip (with the plain head, the Weight not owned), plate (the way out; --room moth.hall)
 *          crook= the head that is on, 'weight' if it doesn't say; the Weight is owned all the same unless own=0
 *          cam=x,y,z a camera that stands there, in the room's own metres; else the player's own
 *          every=  seconds between pictures, else .1
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  what = q.get('do') ?? 'dish',
  every = +(q.get('every') ?? 0.1),
  p = g.player,
  i = g.input,
  shots = [],
  say = [];
const N = await import('/src/prototypes/underloom/sim/notions.ts');
const d = await drive({ stitches: 'running+ladder', budget: 90, draw: true });
await d.start(what === 'plate' ? 'moth.hall' : 'moth.larder');
const own = what !== 'chip' && q.get('own') !== '0',
  kit = N.kitOf(g);
kit.crooks = own ? ['plain', 'teasel', 'gaff', 'weight'] : ['plain'];
kit.crook = p.crook = own ? (q.get('crook') ?? 'weight') : 'plain';
const room = d.w.here,
  at = (x, y, z) => room.p(x, y, z);
const eye = q.get('cam')?.split(',').map(Number);
const snap = (name, to) => {
  if (eye) {
    g.camera.position.copy(at(...eye));
    g.camera.lookAt(at(...to));
    g.camera.updateMatrixWorld();
  }
  g.draw();
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 360;
  const x = c.getContext('2d');
  x.drawImage(g.renderer.domElement, 0, 0, 640, 360);
  x.fillStyle = '#000a';
  x.fillRect(0, 0, name.length * 7 + 8, 15);
  x.fillStyle = '#fff';
  x.font = '11px monospace';
  x.fillText(name, 4, 11);
  shots.push(c);
};
const spots = {
  // where one stands, what one looks at, when the button goes down, how long it lasts
  dish: [[7.1, 0, -4.3], [7.1, 1.6, -6.4], [0.3, 1.25], 3.2],
  pig: [[3.4, 0, 1.9], [3.5, 1.2, -0.4], [0.3, 1.25], 3],
  egg: [[-2.2, 0, 0.4], [-2.9, 1.8, -1.6], [0.3, 1.25], 4.4],
  parcels: [[-2.6, 0, 7.8], [-3.4, 0.6, 6.2], [0.3, 0.9, 1.5], 2.6],
  chip: [[7.1, 0, -4.3], [7.1, 1.6, -6.4], [0.3], 1.4],
  plate: [[-10.5, 22.2, -24.8], [-11.9, 22, -24.75], [], 3.4],
};
const [from, to, blows, long] = spots[what];
p.place(at(...from), Math.atan2(to[0] - from[0], to[2] - from[2]));
const face = () => (g.rigging.yaw = Math.atan2(at(...to).x - p.pos.x, at(...to).z - p.pos.z));
g.run(0.5);
face();
g.rigging.reset?.(g);
g.run(0.4);
face();
snap('before', to);
let t = 0,
  last = 0;
const did = new Set(),
  ups = [];
const press = (k, when, key, hold = 0.12) => {
  if (did.has(k) || !when) return;
  did.add(k);
  i.press(key);
  ups.push([t + hold, key]);
};
while (t < long) {
  if (what === 'plate') {
    const left = at(...to).x - p.pos.x;
    i.virtual.y = Math.abs(left) > 0.5 && t < 0.7 ? 0.7 : 0;
    press('jump', t > 0.1, 'jump', 0.3);
    press('duck', t > 0.45, 'crouch', 0.5);
    press('plunge', t > 0.5, 'strike');
  } else for (const [n, b] of blows.entries()) press('blow' + n, t >= b, 'strike');
  for (const o of [...ups]) if (t >= o[0]) i.press(o[1], false), ups.splice(ups.indexOf(o), 1);
  g.run(1 / 60);
  t += 1 / 60;
  await new Promise((f) => setTimeout(f, 4));
  if (t - last >= every - 0.001) {
    last = t;
    snap(`${t.toFixed(2)} ${p.attack?.kind ?? p.move} ${p.crook}`, to);
  }
}
say.push({ crook: p.crook, y: +(p.pos.y - at(0, 0, 0).y).toFixed(2), move: p.move, save: g.save.rooms[room.id], things: g.things.all.filter((e) => e.kind === 'china').map((e) => e.stage) });
const cols = 6,
  c = document.createElement('canvas');
c.width = 640 * cols;
c.height = 360 * Math.ceil(shots.length / cols);
const x = c.getContext('2d');
shots.forEach((s, k) => x.drawImage(s, (k % cols) * 640, ((k / cols) | 0) * 360));
return [JSON.stringify(say), c.toDataURL('image/jpeg', 0.85)];
