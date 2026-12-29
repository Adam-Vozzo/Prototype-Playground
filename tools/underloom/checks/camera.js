// Run via camera.mjs. Optional &only=walk,reader and &film=1.
// Walk frames are 30 Hz within four metres of the stated positions (first 3 s there).
// The other roads are 2 s in from each door. Sample the full fights at 4 Hz.
// A little ID pass through the actual shaders and depth buffer, before post-processing.
// Count exposed coat, not rays to a collision capsule. A boot or the tip of a hat alone doesn't count.
const query = new URLSearchParams(location.hash.split('?')[1]), before = query.get('pass') === 'before',
  base = JSON.parse(query.get('base') ?? '{}'), film = query.has('film'), only = query.get('only')?.split(','),
  { makeCamera } = await import('/src/prototypes/underloom/player/camera.ts'),
  { air } = await import('/src/prototypes/underloom/look/air.ts'),
  { fightOf } = await import('/src/prototypes/underloom/bosses/index.ts'),
  { play } = await import('/src/prototypes/underloom/bosses/bot.ts'),
  { random } = await import('/src/prototypes/underloom/look/paint.ts'),
  opts = { budget: 3600, gentle: true }, d = await drive(opts), { p, w } = d,
  save = JSON.stringify(g.save), out = [], strips = {}, times = [], open = [], draws = [], misses = {};
const stops = [
  ['drifts.walk', 'dr-4', 'dr-6', [-15, 8.1, -21.7]],
  ['drifts.drums', 'dr-8', 'dr-7', [6.8, 8, -13.3]],
  ['drifts.pickerhall', 'dr-10', 'dr-9', [12, 7.9, -14.6]],
  ['harness.choir', 'ha-4', 'ha-6', [-14.9, 15, 7]],
  ['cards.holes', 'ca-5', 'ca-8', [-12.5, 12.1, 10.4]],
  ['harness.tuning', 'ha-9', 'ha-11', [10.85, 0, 9.54]],
  ['drifts.whiteout', 'dr-15', 'turn', [-23.2, 2.7, 19.3]],
  ['cards.lastcard', 'ca-13', 'ca-17', [4.44, 4.52, 8.52]],
  ['harness.updraft', 'ha-8', 'ha-9', [0, 31.68, 0]],
  ['crown.weathercock', 'kr-6', 'kr-fall', [-15.2, 50.1, -10.6]],
  ['roll.galleries', 'ro-treadles', 'ro-4', [2.5, 1.6, 6.8]],
  ['reed.shed', 're-4', 're-5', [-21.6, 13, 1.5]],
  ['reed.fell', 're-5', 're-6', [-10.2, 22, -18.8]],
  ['crown.gutters', 'kr-2', 'kr-7', [9.2, 8.9, -10.5]],
  // Start on the short approach itself. Last two numbers are the direction
  // of travel and initial vertical speed. Keep both visits to the Mooring.
  ['selvage.undercroft', 'tr-climb', 'hull', [18.9, 0, -20.2], [-1.45, 0]],
  ['selvage.mooring', 'se-mooring', 'staves', [3.2, 24.7, -.8], [1.57, 6]],
  ['selvage.mooring', 'ha-moor', 'drop', [-4, 70.5, -4], [.3, -19]],
  ['dye.dryingloft', 'dy-15', 'sail', [-11.1, 0, 2], [.22, 0]],
  ['dye.mixing', 'dy-18', 'plug', [-25.8, 0, -7.6], [-2.35, 0]],
  ['dye.woad', 'dy-9', 'pump', [20.3, 0, -5.8], [2.95, 0]],
  ['dye.steamlift', 'dy-9', 'pipe', [-2.5, 25.3, 7.9], [-.85, -6]],
  ['dye.kermeswall', 'dy-7', 'step', [7.3, 0, 9.9], [1.45, 0]],
];
const roads = [
  ['thrums.combings', 'th-1'], ['selvage.berth', 'se-berth'], ['drifts.field', 'dr-1'],
  ['treadles.drygallery', 'tr-door'], ['creel.beltfoot', 'cr-belt'], ['dye.mixing', 'dy-1'],
  ['moth.hem', 'mo-road'], ['harness.narthex', 'ha-1'], ['cards.ear', 'ca-lock'],
  ['crown.eaves', 'kr-stair'], ['roll.outer', 'ro-moth'], ['reed.armfoot', 're-arm'],
];
const fights = [
  ['cards.reading', 'ca-12', 'reader', 'running+bell'],
  ['harness.court', 'ha-12', 'provost', 'running+bell'],
  ['dye.redroom', null, 'murrey', 'running+wick'],
  ['treadles.foot', 'tr-13', 'treadler', 'running+plumb'],
];

const W = 160, H = 90, target = new T.WebGLRenderTarget(W, H), pixels = new Uint8Array(W * H * 4),
  eye = new T.Vector3(), { renderer, camera, rigging } = g;
// A second rig watches the same walk under held mouse input. No browser input
// or pointer lock. Deliberately keep looking up as the player falls.
const hand = Object.create(g);
hand.camera = camera.clone();
hand.input = { device: 'keys', locked: true, look: { x: 0, y: 0 }, move: { x: 0, y: 0 } };
hand.player = Object.create(p, { skin: { value: undefined } });
const held = makeCamera(hand), direction = new T.Vector3();
const moves = {}, combat = { steps: 0, clipped: 0 };
let heldFrames = 0, turned = 0, clipped = 0, fall = 0;
function checkHand() {
  const y = held.yaw, pitch = held.pitch;
  held.update(1 / 30, hand, 0);
  hand.camera.getWorldDirection(direction);
  const want = eye.set(Math.sin(y) * Math.cos(pitch), -Math.sin(pitch), Math.cos(y) * Math.cos(pitch));
  if (direction.distanceTo(want) > .001 || held.yaw !== y || held.pitch !== pitch) turned++;
  if (eye.copy(p.pos).project(hand.camera).y < -1 || eye.copy(p.pos).setY(p.pos.y + p.height).project(hand.camera).y > 1) clipped++;
  heldFrames++;
}
function visible() {
  const skin = p.skin.uniforms, mark = skin.uMark.value, old = mark.clone();
  eye.copy(p.pos).y += p.height * .6;
  air.uHero.value.copy(eye);
  const z = -eye.applyMatrix4(camera.matrixWorldInverse).z;
  if (z + camera.projectionMatrix.elements[15] <= 0 || skin.uFade.value < 0) return false;
  // Tag only Ravel. Leave cutouts, dithering, animation and depth testing intact.
  w.frame(camera);
  mark.set(20, 0, 20, 1);
  const flash = skin.uFlash.value;
  skin.uFlash.value = 0;
  renderer.setRenderTarget(target);
  renderer.render(g.scene, camera);
  renderer.readRenderTargetPixels(target, 0, 0, W, H, pixels);
  renderer.setRenderTarget(null);
  skin.uFlash.value = flash;
  mark.copy(old);
  let n = 0;
  for (let i = 0; i < pixels.length; i += 4)
    if (pixels[i] > 195 && pixels[i + 1] < 48 && pixels[i + 2] > 195) n++;
  const h = Math.min(H, H * camera.projectionMatrix.elements[5] * p.height / (2 * (z + camera.projectionMatrix.elements[15])));
  return n >= Math.max(3, h * h * .048);
}
let measure = false, field = false;
const update = rigging.update, follow = new T.Matrix4();
rigging.update = function (...args) {
  const t = performance.now();
  update.apply(this, args);
  const dt = performance.now() - t;
  follow.copy(g.camera.matrixWorld);
  if (measure) {
    if (dt > 30) console.warn('camera step ' + w.here?.id + ' ' + dt);
    times.push(dt);
    if (field) open.push(dt);
  }
};
const summary = a => {
  a.sort((x, y) => x - y);
  return { n: a.length, meanMs: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(4), p99: a[Math.floor(a.length * .99)], max: a.at(-1) };
};
const trip = async ([room, from, to, where, approach], fight) => {
  const id = fight || approach ? to : room.split('.')[1];
  if (only && !only.includes(id)) return;
  Object.assign(g.save, JSON.parse(save), { events: { '#opened': 1 }, keys: [], doors: {}, taken: {}, seen: {} });
  g.cheats.god = !fight;
  opts.stitches = fight ? where : 'running+catch+tacking+bell+ladder+bias+plumb+toll+wick+unpick';
  opts.events = id === 'walk' || id === 'whiteout' ? ['#snarl', '#arrived'] : fight ? (id === 'provost' ? ['#tuned'] : []) : ['#snarl', '#arrived', '#carder', '#finisher', '#row'];
  p.hpMax = p.hp = 5;
  if (!await d.start(room, from ?? w.atlas.rooms.get(room).doors[0].id)) throw Error('Entry failed ' + room);
  let buried = 0, count = 0, cropped = 0, hidden = 0, run = 0, longest = 0, steps = 0, closest = Infinity, index = 0, result = '';
  const goal = !fight && where && new T.Vector3(...where), photos = [], old = base[id];
  const hz = fight ? 4 : 30;
  held.reset(hand);
  held.pitch = -.32;
  const sample = () => {
    if (g.moving || g.director?.on || w.here?.id !== room || p.hp <= 0) return;
    if (fight) {
      // Check the screen edges on every combat step, even between GPU samples.
      combat.steps++;
      if (eye.copy(p.pos).project(camera).y < -1 || eye.copy(p.pos).setY(p.pos.y + p.height).project(camera).y > 1) combat.clipped++;
      if (steps++ % (60 / hz)) return;
    }
    const dist = goal ? d.at.distanceTo(goal) : 0;
    if (dist > 4 || (goal && count >= 90)) { run = 0; return; }
    if (!fight && !p.sewing?.t && !p.learning?.t && !p.lock && !g.ui.talking) checkHand();
    moves[p.move] = (moves[p.move] ?? 0) + 1;
    fall = Math.max(fall, -p.vel.y);
    const seen = visible();
    if (g.solids.buried(camera.position)) buried++;
    const top = eye.copy(p.pos).setY(p.pos.y + p.height).project(camera).y;
    if (top > 1 || eye.copy(p.pos).project(camera).y < -1) cropped++;
    if (seen) run = 0;
    else { hidden++; longest = Math.max(longest, ++run); }
    if (dist < closest) { closest = dist; index = count; }
    if (!seen && film && Object.keys(misses).length < 40) {
      g.draw();
      misses[id + '-' + count] = [count, d.at.toArray(), p.move, follow.equals(camera.matrixWorld) ? 'play' : 'override', camera.projectionMatrix.elements[15], camera.position.clone().sub(p.pos).toArray(), renderer.domElement.toDataURL('image/jpeg', .9).split(',')[1]];
    }
    if (film && goal) {
      g.draw();
      photos[count] = [count, d.at.toArray(), seen, renderer.domElement.toDataURL('image/jpeg', .85).split(',')[1]];
    }
    count++;
  };
  field = id === 'field';
  if (fight) {
    await d.until(() => fightOf(g)?.ring.id === room && !fightOf(g).shutDown, 8);
    const f = fightOf(g);
    if (f?.plan.id !== id) throw Error('No fight ' + id);
    if (f.above) {
      const at = f.ring.mark(id).at.clone().setY(f.floor);
      await d.find([at.clone().add(new T.Vector3(7,0,0)), at.clone().add(new T.Vector3(-7,0,0))], 'arena floor');
    }
    f.rand = random(9);
    measure = true;
    // play's 'each' callback runs before simulation. At the end of a scene
    // the director flag can already be down while the last portrait is still
    // in the camera. Inspect the view the new simulation step actually drew.
    const tick = g.step;
    g.step = function (...args) {
      tick.apply(this, args);
      sample();
    };
    try {
      result = (await play(g, f, 'careful', 420)).how;
    } finally {
      g.step = tick;
    }
  } else {
    await d.wait(1.12);
    measure = true;
    if (!approach) sample();
    d.each.push(sample);
    if (approach) {
      const [x, y, z] = where, [yaw, speed] = approach;
      const dir = w.here.p(x + Math.sin(yaw), y, z + Math.cos(yaw)).sub(w.here.p(x, y, z));
      p.place(w.here.p(x, y + (speed < 0 ? 3.2 : .06), z), Math.atan2(dir.x, dir.z));
      p.vel.y = speed;
      rigging.reset(g);
      if (id === 'sail') rigging.pitch = .85;
      g.input.virtual.y = speed < 0 ? .05 : .62;
      for (let i = 0; i < 48; i++) {
        rigging.yaw += .028;
        if (id === 'staves') d.press('jump', i % 10 < 4);
        await d.frame();
      }
      d.press('jump', false);
    } else if (id === 'walk') {
      // The herd is still on its round here. Walk across the grain beside the first sheep.
      rigging.yaw = -.24;
      rigging.pitch = .09;
      await d.wait(.25);
      for (let i = 0; i < 15; i++) {
        rigging.yaw += .025;
        await d.frame();
      }
      g.input.virtual.y = .72;
      await d.wait(2);
    } else if (id === 'shed' || id === 'gutters') {
      // Reproduce the fall off the quarter-circle landing and the turn past the copper fin.
      const [x, y, z] = where;
      if (id === 'shed') {
        p.place(w.here.p(x, y + 3.6, z), 0);
        p.vel.y = -9;
      } else p.place(w.here.p(x, y + 1.5, z - .8), -.4);
      rigging.reset(g);
      await d.wait(.18);
      g.input.virtual.y = .48;
      await d.wait(1.1);
    } else if (to && to !== 'turn') result = await d.walk(to, from);
    else {
      g.input.virtual.y = .75;
      await d.wait(to ? 1.15 : 2);
      if (to) {
        for (let i = 0; i < 28; i++) {
          rigging.yaw += .043;
          await d.frame();
        }
        d.still();
        await d.wait(.15);
        rigging.yaw += Math.PI;
        await d.wait(.53);
      }
    }
    d.still();
    d.each.pop();
    if (field || id === 'pickerhall') {
      // A sustained, repeatable cost sample, with no GPU readback in the loop.
      for (let j = 0; j < 2400; j++) rigging.update(1 / 60, g, 0);
      // Flush a block of frames together. Keep these timings separate from camera work.
      const gl = renderer.getContext();
      for (let i = 0; i < 7; i++) {
        const t = performance.now();
        for (let j = 0; j < 5; j++) g.draw();
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        if (i) draws.push([id, (performance.now() - t) / 5]);
      }
    }
  }
  measure = false;
  const row = {
    id, count, hidden, cropped, buried,
    pct: count ? +(hidden * 100 / count).toFixed(2) : null,
    seconds: +(longest / hz).toFixed(3), closest: +closest.toFixed(2), result,
  };
  if (old) row.before = old.slice(0, 2);
  if (photos.length) {
    // Keep the same instants in both strips, including the nearest lost frame.
    let middle = index, best = Infinity;
    for (const [k, , seen] of photos.filter(Boolean)) {
      if (seen || Math.abs(k - index) >= best) continue;
      middle = k;
      best = Math.abs(k - index);
    }
    middle = Math.max(3, Math.min(count - 4, (!before ? old?.[2] : null) ?? middle));
    row.middle = middle;
    strips[id] = [photos[middle - 3], photos[middle], photos[middle + 3]].filter(Boolean);
    if (query.has('motion')) strips[id + '-motion'] = photos.slice(Math.max(0, middle - 8), middle + 16);
  }
  console.warn('camera ' + JSON.stringify(row));
  out.push(row);
};
for (const leg of [...stops, ...roads]) await trip(leg, false);
for (const leg of fights) await trip(leg, true);
rigging.update = update;
target.dispose();
return JSON.stringify({
  out, camera: summary(times), field: summary(open), failed: d.failed,
  hand: { heldFrames, turned, clipped }, moves, fall, combat, draws, misses, strips,
});
