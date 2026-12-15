// Run with Node 22.7+ using node --experimental-transform-types scripts/test-soft-cube.mjs
import assert from 'node:assert/strict';
import { BoxGeometry, Group, Quaternion, Vector3 } from 'three';
import { SoftBody } from '../src/prototypes/soft-cube/physics.ts';
import { motionAngle, rotateSample } from '../src/prototypes/soft-cube/motion.ts';
import { snowSurface } from '../src/prototypes/soft-cube/skins/snowSurface.ts';
import { waterSpray } from '../src/prototypes/soft-cube/skins/waterSpray.ts';
import { waterBreakup } from '../src/prototypes/soft-cube/skins/waterBreakup.ts';

function replay(hz) {
  const body = new SoftBody(0.27, 0.18);
  const input = {
    room: new Vector3(1, 1.9, 1), home: new Vector3(), push: new Vector3(),
    restPose: new Quaternion(), grab: null,
  };
  const log = [];
  body.quat.setFromAxisAngle(new Vector3(0, 0, 1), 0.5);
  body.vel.set(4, 0, 0);
  for (let i = 0; i < 9 * hz; i++) {
    if (i === hz) input.grab = new Vector3(-1, 0, 0);
    if (i === 2 * hz) input.grab.y = -1.9;
    if (i === 3 * hz) {
      input.grab = null;
      body.vel.set(4, 0, 6);
    }
    if (i === 4 * hz) {
      input.room.set(1.9, 1, 1);
      body.resetContacts();
    }
    body.update(1 / hz, input);
    for (const hit of body.hits) {
      assert.notEqual(hit.surface, 'z+');
      const axis = hit.surface[0];
      assert.equal(Math.abs(hit.point[axis]), input.room[axis]);
      log.push([hit.surface, ...hit.point.toArray(), hit.speed]);
    }
    for (const axis of ['x', 'y', 'z']) {
      const normal = new Vector3();
      normal[axis] = 1;
      const world = new Vector3(), local = new Vector3();
      const reach = body.support(normal, world, local);
      assert.ok(world.distanceTo(local.applyMatrix4(body.matrix)) < 1e-8);
      assert.ok(Math.abs(body.pos[axis]) + reach <= input.room[axis] + 1e-8);
    }
  }
  assert.equal(log[0][0], 'x+');
  assert.ok(Math.abs(log[0][2]) > 0.01, 'corner contact should be off-centre');
  assert.ok(log.some(([id]) => id === 'y-'));
  assert.ok(body.pos.length() < 0.1);
  return log;
}
const baseline = replay(120);
for (const hz of [30, 60]) assert.deepEqual(replay(hz), baseline);
console.log('Matching wall contacts at 30, 60 and 120 Hz');

// One corner has broken away. The right plane must allow the body to
// travel farther, while the undamaged left side still reaches its wall.
const body = new SoftBody(0.27, 0.18);
const input = {
  room: new Vector3(1, 1.9, 1), home: new Vector3(), push: new Vector3(),
  restPose: new Quaternion(), grab: null,
};
body.shapeSupport = (direction, out) => out.set(
  direction.x > 0 ? 0.30 : -0.45, 0.45 * Math.sign(direction.y), 0.45 * Math.sign(direction.z),
);
body.pos.x = 0.65;
body.update(1 / 120, input);
assert.ok(body.pos.x > 0.64);
assert.ok(!body.contacts['x+'].touching);
body.pos.x = -0.69;
body.update(1 / 120, input);
assert.ok(body.pos.x >= -0.55);
assert.ok(body.contacts['x-'].touching);
body.resetMaterial();
assert.equal(body.shapeSupport, null);
assert.ok(!body.contactList.some(c => c.attached || c.touching));
console.log('Asymmetric collision and material reset passed');

// Crush one corner and check both collision support and the actual mesh.
const block = new BoxGeometry(.9, .9, .9, 24, 24, 24);
const crust = snowSurface(block);
const before = block.attributes.position.array.slice();
const diagonal = new Vector3(1, 1, 1).normalize();
const corner = new Vector3();
crust.support(diagonal, corner);
const reach = diagonal.dot(corner);
assert.ok(crust.crush(corner, 1, false));
crust.support(diagonal, corner);
assert.ok(diagonal.dot(corner) < reach - .1, 'snow must lose collision volume');
crust.support(diagonal.clone().negate(), corner);
assert.ok(Math.abs(diagonal.dot(corner) + reach) < 1e-6, 'opposite corner must stay intact');
for (let i = 0; i < 450; i++) crust.recover(1 / 60);
assert.deepEqual(block.attributes.position.array, before);
block.dispose();
console.log('Snow fracture, contact volume and regrowth passed');

// Hard throws can overlap. The pool must stay bounded, drain completely
// and cancel even delayed jets when the room changes shape.
{
  const scene = new Group();
  const half = new Vector3(1.5, 1, 1);
  const spray = waterSpray(scene, half);
  const { geometry } = scene.children[0];
  const heads = geometry.getAttribute('aHead');
  const throwWater = tier => spray.burst(new Vector3(-1.5, .95, 0), new Vector3(1, 0, 0), new Vector3(), 6, tier);
  for (const tier of [0, 1, 2]) {
    throwWater(tier);
    spray.update(.1);
    spray.update(.1);
    assert.ok(geometry.instanceCount > 250);
    assert.ok(geometry.instanceCount <= heads.count);
    for (let i = 0; i < geometry.instanceCount; i++) {
      assert.ok(Math.abs(heads.getX(i)) <= half.x);
      assert.ok(Math.abs(heads.getY(i)) <= half.y);
      assert.ok(Math.abs(heads.getZ(i)) <= half.z);
      assert.ok(heads.getW(i) > 0);
    }
  }
  for (let i = 0; i < 20; i++) spray.update(.1);
  assert.equal(geometry.instanceCount, 0);
  throwWater(2);
  spray.clear();
  spray.update(.1);
  assert.equal(geometry.instanceCount, 0);
  spray.dispose();
  assert.equal(scene.children.length, 0);
  console.log('Water spray bounds, expiry and cleanup passed');
}

// Wall films must be reserved for hard hits and finish returning even if
// another impact interrupts them. Resize cancels the whole effect.
{
  const scene = new Group();
  const films = waterBreakup(scene, new Vector3(1.5, 1, 1), .9, '');
  const centre = new Vector3();
  const hit = speed => films.burst(new Vector3(-1.5, 0, 0), new Vector3(1, 0, 0), new Vector3(), speed);
  const visible = () => scene.children.filter(mesh => mesh.visible).length;
  hit(.7);
  assert.equal(visible(), 0);
  for (let i = 0; i < 6; i++) {
    hit(5);
    films.update(.08, centre);
  }
  assert.equal(visible(), 2);
  assert.equal(scene.children.length, 2);
  for (let i = 0; i < 12; i++) films.update(.1, centre);
  assert.equal(visible(), 0);
  hit(4);
  assert.equal(visible(), 1);
  films.clear();
  assert.equal(visible(), 0);
  films.dispose();
  assert.equal(scene.children.length, 0);
  console.log('Water breakup threshold, reuse and cleanup passed');
}

// A rightward roll and an upward pitch must remain on their respective
// screen axes even when a browser pre-rotates samples or reports stale metadata.
for (const [reported, legacy, landscape, down, right, expected] of [
  [0, 0, false, [0,-9], [1,0], 0],
  [90, 90, true, [-9,0], [0,-1], 90],
  [270, -90, true, [9,0], [0,1], 270],
  [180, 180, false, [0,9], [-1,0], 180],
  [0, -90, true, [0,0], [0,1], 270],
  [90, 90, true, [0,-9], [1,0], 0],
  [0, undefined, true, [-9,0], [0,-1], 90],
]) {
  const angle = motionAngle(reported, legacy, landscape, ...down);
  assert.equal(angle, expected);
  const lateral = {x:right[0], y:right[1]};
  const vertical = {x:-right[1], y:right[0]};
  rotateSample(lateral, angle);
  rotateSample(vertical, angle);
  assert.ok(lateral.x === 1 && lateral.y === 0);
  assert.ok(vertical.x === 0 && vertical.y === 1);
}
console.log('Portrait, landscape, pre-rotated and stale orientation samples passed');
assert.equal(motionAngle(0, undefined, true, -6, 5, 90), 90, 'ambiguous follow-up preserves calibration');

// Material changes alter the support radius without changing face-to-face size.
{
  const rigid = new SoftBody(.27,.18);
  const out = new Vector3();
  for (const radius of [.036,.31,.18]) {
    rigid.resetMaterial(radius);
    rigid.update(0,input);
    assert.ok(Math.abs(rigid.support(diagonal,out)-((.45-radius)*Math.sqrt(3)+radius))<1e-6);
    assert.ok(Math.abs(rigid.support(new Vector3(1,0,0),out)-.45)<1e-6);
  }
}

// Pull a timber fibre loose in midair, without a wall hit. Check that
// geometry actually leaves the body and the fall sound follows the tear.
{
  const {default: timber} = await import('../src/prototypes/soft-cube/skins/timber.ts');
  const scene = new Group(), cues = [];
  const log = new SoftBody(.414,.036);
  const skin = timber.create({scene, half:input.room, size:.9, feel:log.feel,
    shake(){}, cue(event){cues.push(event);} });
  const frame = {body:log,dt:1/60,quality:0,reducedMotion:false};
  const p = skin.object.geometry.attributes.position;
  const initial = p.array.slice();
  log.update(0,input);
  log.grabLocal = new Vector3(.26,.39,.43);
  log.vel.set(2.8,0,0);
  skin.update(frame);
  assert.deepEqual(cues,['tear']);
  log.grabLocal = null;
  log.vel.set(0,0,0);
  for (let i=0;i<90;i++) skin.update(frame);
  assert.ok(cues.includes('woodFall'));
  assert.ok(p.array.some((v,i)=>i%3===1 && v < -.6),'the fibre itself must fall');
  for (let i=0;i<360;i++) skin.update(frame);
  assert.deepEqual(p.array,initial,'timber should recover its shape at rest');
  skin.dispose();
  assert.equal(scene.children.length,0);
  console.log('Material support, timber pull, landing, recovery and cleanup passed');
}

// The rat king: ten rag dolls on a knot that is thrown around a room. Nothing may leave the
// room, go non-finite or come off its tail, at any frame rate the host steps it at.
{
  const { ratSim, RATS, NODES, HIP, RAT_TAIL_LENGTH, KNOT } = await import('../src/prototypes/soft-cube/skins/ratSim.ts');
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sim = ratSim(random);
  const half = new Vector3(1, 1.9, 1), pos = new Vector3(), quat = new Quaternion(), spin = new Quaternion();
  sim.reset(pos, quat);
  let struck = 0, tugged = 0;
  for (let i = 0; i < 120 * 8; i++) {
    const t = i / 120;
    // Slammed side to side and floor to ceiling, spinning.
    pos.set(0.62 * Math.sin(t * 5.1), 1.5 * Math.sin(t * 3.3), 0.6 * Math.cos(t * 4.2));
    quat.multiply(spin.setFromAxisAngle(new Vector3(0.3, 1, 0.2).normalize(), 0.05)).normalize();
    sim.step(1 / 120, pos, quat, t, half, false);
    struck += sim.state.eventCount;
    sim.state.eventCount = 0;
    tugged += sim.pull.length();
    sim.pull.set(0, 0, 0);
    for (let r = 0; r < RATS; r++) {
      for (let k = 0; k < NODES; k++) {
        for (let a = 0; a < 3; a++) {
          const x = sim.p[(r * NODES + k) * 3 + a];
          assert.ok(Number.isFinite(x), 'rat positions stay finite');
          if (k) assert.ok(Math.abs(x) <= half.getComponent(a) + 1e-4, 'rats stay in the room');
        }
      }
      const h = (r * NODES + HIP) * 3;
      const d = Math.hypot(sim.p[h] - sim.anchor[r * 3], sim.p[h + 1] - sim.anchor[r * 3 + 1], sim.p[h + 2] - sim.anchor[r * 3 + 2]);
      assert.ok(d < RAT_TAIL_LENGTH * sim.scale[r] * 1.25 + KNOT, 'no rat comes off its tail');
      const u = Math.hypot(sim.up[r * 3], sim.up[r * 3 + 1], sim.up[r * 3 + 2]);
      assert.ok(Math.abs(u - 1) < 1e-3, 'each rat keeps a unit up vector');
    }
  }
  assert.ok(struck > 10, 'thrown rats strike the walls');
  assert.ok(tugged > 0, 'taut tails pull on the knot');
  assert.ok(sim.alive.some((a) => a < 0.5), 'a beating leaves rats stunned');
  for (let i = 0; i < 120 * 6; i++) sim.step(1 / 120, pos.set(0, 0, 0), quat, 8 + i / 120, half, false);
  assert.ok(sim.alive.every((a) => a > 0.95), 'left alone, they all come round');
  console.log(`Rat king held together through ${struck} wall strikes`);
}

// The octopus: eight muscled arms on a thrown body. They must stay finite and in the room,
// take hold of walls, pull on the body while they hold, and always let go again.
{
  const { octoSim, ARMS, JOINTS } = await import('../src/prototypes/soft-cube/skins/octoSim.ts');
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sim = octoSim(0.74, random);
  const half = new Vector3(1, 1.9, 1), pos = new Vector3(), quat = new Quaternion();
  sim.reset(pos, quat);
  let grips = 0, releases = 0, pulled = 0;
  for (let i = 0; i < 120 * 14; i++) {
    const t = i / 120;
    if (t < 8) pos.set(0.72 * Math.sin(t * 2.1), 1.55 * Math.sin(t * 1.3), 0.5 * Math.cos(t * 1.7));
    else pos.set(0, 0, 0);
    sim.step(1 / 120, pos, quat, t, half, false);
    for (let e = 0; e < sim.state.eventCount; e++) {
      if (sim.events[e].kind === 'grip') grips++;
      if (sim.events[e].kind === 'release') releases++;
      assert.ok(sim.events[e].normal.z >= 0, 'nothing happens on the front glass');
    }
    sim.state.eventCount = 0;
    pulled += sim.pull.length();
    sim.pull.set(0, 0, 0);
    for (let n = 0; n < ARMS * JOINTS * 3; n++) {
      assert.ok(Number.isFinite(sim.p[n]), 'arm positions stay finite');
      if (n >= 0 && (n / 3 | 0) % JOINTS) assert.ok(Math.abs(sim.p[n]) <= half.getComponent(n % 3) + 1e-4, 'arms stay in the room');
    }
  }
  assert.ok(grips > 5, 'arms take hold of the walls');
  assert.ok(pulled > 0, 'a held arm pulls on the body');
  assert.equal(sim.state.gripping, 0, 'left in the middle of the room, every arm lets go');
  assert.equal(grips, releases);
  console.log(`Octopus took hold ${grips} times and let go every time`);
}

// The beehive's colony: most of it is inside, a knock throws the walkers off and pours the rest out
// of the hole, the cloud chases a thrown hive and closes on it, nothing leaves the room, and left
// alone they go back in. And the hive's fabric: a slam breaks it where it was struck, honey runs
// down from the break and drips off the bottom, comb lands on the floor, and the bees wax it shut.
{
  const { beeSim, CRAWL, FLY, LAND, INSIDE, hiveRadius, hivePoint, HOLE_TH, HOLE_Y } = await import('../src/prototypes/soft-cube/skins/beeSim.ts');
  const { hiveSim, WOUNDS, RUNNERS, CHUNKS, STRANDS } = await import('../src/prototypes/soft-cube/skins/hiveSim.ts');
  const { Matrix4 } = await import('three');
  let seed = 23;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const N = 600, sim = beeSim(N, random);
  const half = new Vector3(1, 1.9, 1), matrix = new Matrix4(), vel = new Vector3();
  const tally = (...modes) => { let n = 0; for (let i = 0; i < N; i++) if (modes.includes(sim.mode[i])) n++; return n; };
  const airborne = () => tally(FLY, LAND);
  const inRoom = () => {
    for (let n = 0; n < N * 3; n++) {
      assert.ok(Number.isFinite(sim.p[n]), 'bees stay finite');
      assert.ok(Math.abs(sim.p[n]) <= half.getComponent(n % 3) + 1e-4, 'bees stay in the room');
    }
  };
  // Mean and furthest distance of the bees in the air from the hive.
  const cloud = () => {
    let sum = 0, far = 0, n = 0;
    for (let i = 0; i < N; i++) {
      if (sim.mode[i] !== FLY && sim.mode[i] !== LAND) continue;
      const d = Math.hypot(sim.p[i * 3] - matrix.elements[12], sim.p[i * 3 + 1] - matrix.elements[13], sim.p[i * 3 + 2] - matrix.elements[14]);
      sum += d; far = Math.max(far, d); n++;
    }
    return { mean: sum / Math.max(1, n), far };
  };
  const run = (seconds, move) => {
    for (let i = 0; i < 120 * seconds; i++) {
      move?.(i / 120);
      sim.step(1 / 120, matrix, vel, half, false);
      if (i % 30 === 0) inRoom();
    }
  };
  assert.ok(hiveRadius(0) > 0.3 && hiveRadius(0.46) === 0, 'the hive has a body and a crown');
  sim.settle(matrix);
  run(4);
  const foraging = airborne();
  assert.ok(foraging > 3 && foraging < N * 0.3, `a calm hive keeps a few foragers out (${foraging})`);
  const hidden = tally(INSIDE);
  assert.ok(hidden > N * 0.45, `most of a calm colony is inside (${hidden})`);
  assert.equal(sim.state.inside, hidden);

  // A hard knock: the walkers are thrown at once, the rest pour out over the next second or so.
  sim.state.poured = 0;
  sim.disturb(1, vel.set(3, 0, 0), matrix);
  vel.set(0, 0, 0);
  const thrown = airborne();
  assert.ok(thrown > foraging + N * 0.15, 'the walkers are thrown off');
  assert.ok(tally(INSIDE) > N * 0.4, 'the ones inside have not all teleported out');
  run(0.25);
  const early = tally(INSIDE);
  assert.ok(early < hidden && early > N * 0.1, `they are still coming out a quarter of a second later (${early} inside)`);
  // The newest ones are in a jet at the hole, not scattered: find the hole and the bees near it.
  const hole = new Vector3(), normal = new Vector3();
  hivePoint(HOLE_TH, HOLE_Y, 0, hole, normal);
  let jet = 0;
  for (let i = 0; i < N; i++) {
    if (sim.mode[i] !== FLY) continue;
    const dx = sim.p[i * 3] - hole.x, dy = sim.p[i * 3 + 1] - hole.y, dz = sim.p[i * 3 + 2] - hole.z;
    if (Math.hypot(dx, dy, dz) < 0.45 && dx * normal.x + dy * normal.y + dz * normal.z > 0) jet++;
  }
  assert.ok(jet > N * 0.08, `a stream of them is in front of the hole (${jet})`);
  run(1.75);
  assert.ok(airborne() > N * 0.85, `a hard knock gets the whole colony into the air (${airborne()})`);
  assert.ok(sim.state.poured > N * 0.4, 'and most of them came out of the hive');
  const ball = cloud();
  assert.ok(ball.mean < 0.95, `the angry cloud balls round the hive (mean ${ball.mean.toFixed(2)})`);

  // Throw the hive: the swarm is left behind, strung out, and then closes on it again.
  run(0.3, (t) => matrix.makeTranslation(0, 4 * t, 0));
  matrix.makeTranslation(0, 1.2, 0);
  const tail = cloud();
  assert.ok(tail.mean > ball.mean + 0.3, `a thrown hive leaves the swarm behind (${tail.mean.toFixed(2)})`);
  assert.ok(sim.state.centre.y < 0.6, 'the middle of the cloud lags the hive');
  run(1.5);
  const caught = cloud();
  assert.ok(caught.mean < 0.95 && sim.state.centre.y > 0.9, `and it catches up (${caught.mean.toFixed(2)})`);

  // A fresh break is a way out too.
  sim.setPort(1, HOLE_TH + Math.PI, 0.1, 3);
  // Left alone: anger drains, they go back in, and the hive ends up as it began.
  matrix.makeTranslation(0, 0, 0);
  run(45, (t) => { if (t > 20) sim.setPort(1, 0, 0, 0); });
  assert.ok(sim.state.anger < 0.01, 'anger drains away');
  assert.ok(airborne() < N * 0.3, `left alone they come home (${airborne()} still out)`);
  assert.ok(tally(INSIDE) > N * 0.4, `and go back inside (${tally(INSIDE)})`);
  assert.equal(tally(CRAWL), sim.state.crawling);
  console.log(`Beehive threw ${thrown} bees off, poured ${sim.state.poured} out of the hole and ${tally(INSIDE)} went back in`);

  // ---- the fabric ----
  const hive = hiveSim(random, { radius: hiveRadius, point: hivePoint });
  const down = new Vector3(0, -1, 0), at = new Vector3(), n = new Vector3();
  const damage = () => hive.wound.dmg.reduce((a, b) => a + b, 0);
  hivePoint(0.4, 0.1, 0, at, n);
  const first = hive.strike(at, 0.3);
  assert.ok(hive.wound.dmg[first] > 0 && hive.wound.dmg[first] < 0.5, 'a knock cracks the shell');
  const once = hive.wound.dmg[first], wide = hive.wound.r[first];
  assert.equal(hive.strike(at, 1), first, 'the same place again is the same break');
  assert.ok(hive.wound.dmg[first] > once && hive.wound.r[first] > wide, 'and it opens further');
  hivePoint(0.4 + Math.PI, -0.2, 0, at, n);
  assert.notEqual(hive.strike(at, 0.8), first, 'somewhere else is a new break');
  for (let k = 0; k < 20; k++) { hivePoint(k * 1.1, 0.3 * Math.sin(k), 0, at, n); hive.strike(at, 1); }
  assert.ok(damage() <= WOUNDS, 'there is only so much hive to break');

  let ran = 0, hung = 0, dripped = 0, lowest = 1;
  for (let i = 0; i < 120 * 30; i++) {
    if (i === 120 * 22) for (let c = 0; c < 6; c++) hive.shed(at.set(0, 0, 0), n.set(4 * random() - 2, 2, 4 * random() - 2), 0.1);
    hive.step(1 / 120, matrix, down, half, 0, 0); // the bees are busy: nothing gets mended
    for (let r = 0; r < RUNNERS; r++) if (hive.run.on[r]) { ran++; lowest = Math.min(lowest, hive.run.y[r]); assert.ok(Number.isFinite(hive.run.th[r]) && Math.abs(hive.run.y[r]) < 0.45); }
    for (let k = 0; k < STRANDS; k++) if (hive.strand.on[k]) { hung++; assert.ok(Number.isFinite(hive.strand.tip[k * 3 + 1])); }
    for (let d = 0; d < hive.drops.count; d++) assert.ok(hive.drops.at[d * 7 + 1] >= -half.y, 'drops start in the room');
    dripped += hive.drops.count; hive.drops.count = 0;
    for (let c = 0; c < CHUNKS; c++) {
      if (!hive.chunk.state[c]) continue;
      for (let k = 0; k < 3; k++) {
        assert.ok(Number.isFinite(hive.chunk.p[c * 3 + k]), 'comb stays finite');
        assert.ok(Math.abs(hive.chunk.p[c * 3 + k]) <= half.getComponent(k) + 1e-4, 'comb stays in the room');
      }
      const q = c * 4, Q = hive.chunk.q;
      assert.ok(Math.abs(Math.hypot(Q[q], Q[q + 1], Q[q + 2], Q[q + 3]) - 1) < 1e-3, 'comb keeps a proper orientation');
    }
  }
  assert.ok(ran > 0 && lowest < -0.4, 'honey runs from the breaks down to the bottom of the hive');
  assert.ok(hung > 0 && dripped > 3, `hangs there and drips (${dripped} drops)`);
  assert.ok(damage() > 2, 'and nothing mends while the bees are angry');
  let lying = 0;
  for (let c = 0; c < CHUNKS; c++) {
    if (hive.chunk.state[c] !== 2) continue;
    lying++;
    const q = c * 4, Q = hive.chunk.q;
    assert.ok(Math.abs(1 - 2 * (Q[q] * Q[q] + Q[q + 2] * Q[q + 2])) > 0.98, 'a lump of comb comes to rest flat on the floor');
    assert.ok(hive.chunk.p[c * 3 + 1] < -half.y + 0.05);
  }
  assert.ok(lying > 0, 'comb that breaks away ends up on the floor');
  // Peace: the bees wax the breaks over, and in time there is no sign of them.
  for (let i = 0; i < 60 * 30; i++) hive.step(1 / 60, matrix, down, half, 1, 0);
  for (let k = 0; k < WOUNDS; k++) assert.ok(hive.wound.dmg[k] === 0 || hive.wound.wax[k] === 1, 'left in peace every break is waxed over');
  for (let i = 0; i < 60 * 40; i++) hive.step(1 / 60, matrix, down, half, 1, 0);
  assert.equal(damage(), 0, 'and the hive always recovers');
  console.log(`Beehive bled ${dripped} drops, dropped ${lying} lumps of comb on the floor and was mended`);
}

// The dust bunny: its own flight is all drag, and the fluff it sheds must stay finite and in the
// room, settle on the floor, and come back to it when it passes over.
{
  const { dustSim, WISP, MOTE, LANDED, DEAD } = await import('../src/prototypes/soft-cube/skins/dustSim.ts');
  let seed = 23;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sim = dustSim(160, random);
  const half = new Vector3(1, 1.9, 1), pos = new Vector3(0, 1.2, 0), vel = new Vector3(), spin = new Vector3();
  const check = () => {
    for (let i = 0; i < sim.count; i++) {
      if (sim.mode[i] === DEAD) continue;
      for (let a = 0; a < 3; a++) {
        const x = sim.p[i * 3 + a];
        assert.ok(Number.isFinite(x) && Number.isFinite(sim.v[i * 3 + a]), 'fluff stays finite');
        assert.ok(Math.abs(x) <= half.getComponent(a) + 1e-4, 'fluff stays in the room');
      }
    }
  };

  // Thrown as hard as the host allows, air stops it within a short distance and it wafts on.
  vel.set(8, 0, 0);
  let flown = 0, peakSpin = 0;
  for (let i = 0; i < 120 * 3; i++) {
    sim.air(vel, spin, 1 / 120, i / 120, 0, true);
    flown += vel.x / 120;
    peakSpin = Math.max(peakSpin, spin.length());
    if (i === 30) assert.ok(vel.length() < 1.5, 'a hard throw is spent in a quarter of a second');
  }
  assert.ok(flown > 0.5 && flown < 2, `a hard throw carries a short way (${flown.toFixed(2)})`);
  assert.ok(vel.x > 0 && vel.length() < 0.5, 'then it only drifts, the way it was going');
  assert.ok(peakSpin > 0.2 && peakSpin < 4, 'it tumbles lazily');
  assert.ok(sim.wake.x > 0, 'the air it dragged along is still moving');
  // Left alone it sinks, slowly, and never runs away.
  vel.set(0, 0, 0);
  sim.wake.set(0, 0, 0);
  for (let i = 0; i < 120 * 10; i++) sim.air(vel, spin, 1 / 120, i / 120, 0.3, false);
  assert.ok(vel.y < 0 && vel.y > -0.4, 'it falls as if through syrup');
  assert.ok([vel.x, vel.y, vel.z, spin.x, spin.y, spin.z].every(Number.isFinite));
  vel.set(0, 0, 0);
  sim.wake.set(0, 0, 0);

  // A knock near the ceiling: wisps and motes come off, and the bunny is the lighter for it.
  for (let i = 0; i < 14; i++) sim.shed(pos.x, pos.y, pos.z, random() - 0.5, random() - 0.5, random() - 0.5, WISP, true);
  for (let i = 0; i < 40; i++) sim.shed(pos.x, pos.y, pos.z, random() - 0.5, random() - 0.5, random() - 0.5, MOTE, true);
  const shedMass = sim.state.mass;
  assert.ok(shedMass < 1, 'shedding shrinks it');
  pos.set(0.6, 1.5, -0.6); // it drifts off; the fluff is left to fall
  for (let i = 0; i < 60 * 45; i++) {
    sim.step(1 / 60, pos, 0.29, i / 60, half, false);
    check();
    if (i === 60 * 4) assert.ok(sim.state.airborne > 5, 'wisps hang in the air for seconds');
  }
  assert.equal(sim.state.airborne, 0, 'every wisp settles in the end');
  assert.equal(sim.state.landed, 14, 'and lies on the floor as a tuft');
  assert.equal(sim.state.motes, 0, 'motes die out');
  for (let i = 0; i < sim.count; i++) if (sim.mode[i] === LANDED) assert.ok(sim.p[i * 3 + 1] < -half.y + 0.05, 'tufts lie on the floor');
  assert.equal(sim.state.gathered, 0, 'nothing is gathered from across the room');

  // Swept slowly back and forth along the floor, it picks them up again and grows.
  sim.scatter(half, 6);
  for (let i = 0; i < 60 * 40; i++) {
    const t = i / 60;
    pos.set(0.7 * Math.sin(t * 0.9), -half.y + 0.25, 0.7 * Math.sin(t * 0.37 + 1));
    sim.wake.set(0.63 * Math.cos(t * 0.9), 0, 0.26 * Math.cos(t * 0.37 + 1));
    sim.step(1 / 60, pos, 0.29, 45 + t, half, false);
    check();
  }
  assert.ok(sim.state.gathered >= 12, `the bunny gathers fallen fluff back up (${sim.state.gathered} of 20)`);
  assert.ok(sim.state.mass > shedMass + 0.05 && sim.state.mass <= 1.5, 'and grows');
  console.log(`Dust bunny flew ${flown.toFixed(2)} on a hard throw, shed 14 tufts and gathered ${sim.state.gathered} back`);
}

// The bag of marbles: glass spheres in a net on a thrown body. They must stay finite and in the
// room, not sink into each other, spill when the drawstring bursts and all hop back in again.
{
  const { marbleSim, BAG, HOP, CLOSED, CLACK, BOUNCE } = await import('../src/prototypes/soft-cube/skins/marbleSim.ts');
  let seed = 23;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sim = marbleSim(40, random);
  const half = new Vector3(1, 1.9, 1), pos = new Vector3(), vel = new Vector3(), last = new Vector3(), goal = new Vector3(), spin = new Vector3(0, 1, 0);
  const normal = new Vector3(-1, 0, 0);
  sim.reset(pos, half);
  assert.equal(sim.info.inBag, 40, 'they start in the bag');
  const R = sim.info.radius;
  let clacks = 0, bounces = 0, spilled = 0, pulled = 0, deepest = 0;
  const check = (label) => {
    for (let i = 0; i < sim.count; i++) {
      for (let a = 0; a < 3; a++) {
        const p = sim.x[i * 3 + a];
        assert.ok(Number.isFinite(p) && Number.isFinite(sim.v[i * 3 + a]) && Number.isFinite(sim.w[i * 3 + a]), `${label}: marbles stay finite`);
        assert.ok(Math.abs(p) <= half.getComponent(a) - sim.r[i] + 1e-4, `${label}: marbles stay in the room`);
      }
      const q = Math.hypot(sim.q[i * 4], sim.q[i * 4 + 1], sim.q[i * 4 + 2], sim.q[i * 4 + 3]);
      assert.ok(Math.abs(q - 1) < 1e-3, 'orientations stay unit');
      if (sim.state[i] === BAG) {
        const d = Math.hypot(sim.x[i * 3] - pos.x, sim.x[i * 3 + 1] - pos.y, sim.x[i * 3 + 2] - pos.z);
        assert.ok(d <= R - sim.r[i] + 0.075, `${label}: the net holds what is in it`);
      }
    }
    for (let n = 0; n < sim.rope.length; n++) assert.ok(Number.isFinite(sim.rope[n]) && Math.abs(sim.rope[n]) <= half.getComponent(n % 3), 'the drawstring stays in the room');
  };
  const overlap = () => {
    let worst = 0;
    for (let a = 0; a < sim.count; a++) for (let b = a + 1; b < sim.count; b++) {
      if (sim.state[a] === HOP || sim.state[b] === HOP) continue; // in flight to the mouth, steered past the rest
      const d = Math.hypot(sim.x[a * 3] - sim.x[b * 3], sim.x[a * 3 + 1] - sim.x[b * 3 + 1], sim.x[a * 3 + 2] - sim.x[b * 3 + 2]);
      worst = Math.max(worst, (sim.r[a] + sim.r[b] - d) / Math.min(sim.r[a], sim.r[b]));
    }
    return worst;
  };
  assert.ok(overlap() < 0.12, 'a settled pile does not interpenetrate');
  const bottom = sim.centroid.y;
  assert.ok(bottom < -0.02, 'the pile sags to the bottom of the bag');
  for (let i = 0; i < 120 * 22; i++) {
    const t = i / 120;
    last.copy(pos);
    // Hard throws around a tall room, kept shut; then one slam that bursts it; then left alone.
    if (t < 6) goal.set(0.7 * Math.sin(t * 3.1), 1.5 * Math.sin(t * 2.3), 0.6 * Math.sin(t * 2.7));
    else if (t < 6.5) goal.set(0.78, 0, 0);
    else goal.set(0, 0, 0);
    pos.add(vel.subVectors(goal, pos).clampLength(0, 9 / 120)); // the body never outruns 9 units / s
    vel.subVectors(pos, last).multiplyScalar(120);
    if (i === 120 * 6 + 30) spilled = sim.burst(1, normal);
    sim.step(1 / 120, pos, vel, spin, half);
    pulled += sim.pull.length();
    assert.ok(Number.isFinite(sim.pull.x + sim.pull.y + sim.pull.z), 'the pull on the body stays finite');
    for (let e = 0; e < sim.info.eventCount; e++) {
      const ev = sim.events[e];
      if (ev.kind === CLACK) clacks++;
      if (ev.kind === BOUNCE) { bounces++; assert.equal(ev.front, ev.axis === 2 && ev.side > 0, 'front bounces are marked'); }
    }
    sim.info.eventCount = 0;
    check(t < 6 ? 'thrown' : 'spilled');
    if (i % 30 === 0) deepest = Math.max(deepest, overlap());
    if (t < 6) assert.equal(sim.info.inBag, 40, 'swinging alone never spills it');
  }
  assert.ok(deepest < 0.5, `marbles do not sink into each other (worst ${deepest.toFixed(2)} of a radius)`);
  assert.ok(pulled > 1, 'sloshing marbles drag the body about');
  assert.ok(spilled > 25, 'a hard hit spills most of the bag');
  assert.ok(bounces > 20 && clacks > 20, 'spilled marbles bounce and clack');
  assert.equal(sim.info.inBag, 40, 'left alone, every marble is back in the bag');
  assert.equal(sim.info.phase, CLOSED, 'and the drawstring is shut');
  assert.ok(sim.info.open < 0.05);
  console.log(`Bag of marbles spilled ${spilled}, bounced ${bounces} times, clacked ${clacks} times and gathered them all back`);
}

// The CRT stack: two sets riding a console. They must stay finite and inside the room, come off
// the stack under hard hits, clunk about on their cables, and all be put back when left alone.
// Tubes burst under hard hits (never gentle ones), more of them the harder the hit, and are
// always replaced. Shaking registers; stillness does not. The glass they throw comes to rest.
{
  const { crtSim, SETS, SET_HALF, SEATED, LOOSE, ROPES, ROPE_NODES, IMPLODE_AT, IMPLODE_MORE } = await import('../src/prototypes/soft-cube/skins/crtSim.ts');
  const { crtGlass } = await import('../src/prototypes/soft-cube/skins/crtGlass.ts');
  let seed = 23;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sim = crtSim(random);
  const half = new Vector3(1, 1.9, 1), pos = new Vector3(), quat = new Quaternion(), spin = new Quaternion();
  const corner = new Vector3(), normal = new Vector3(), tangent = new Vector3();
  sim.reset(pos, quat);
  const count = { clunk: 0, knock: 0, loose: 0, seat: 0, implode: 0, renew: 0 };
  const check = () => {
    for (let e = 0; e < sim.state.eventCount; e++) {
      const ev = sim.events[e];
      count[ev.kind]++;
      if (ev.kind === 'implode') {
        assert.ok(sim.sets[ev.set].dead, 'a burst tube is dead');
        assert.ok(Math.abs(ev.normal.length() - 1) < 1e-3, 'and says which way its screen faced');
      }
    }
    sim.state.eventCount = 0;
    sim.pull.set(0, 0, 0);
    assert.ok(sim.state.shake >= 0 && sim.state.shake <= 1.5 + 1e-9, 'shake stays in range');
    for (let i = 1; i < SETS; i++) {
      const s = sim.sets[i], h = SET_HALF[i];
      for (let k = 0; k < 8; k++) {
        corner.set(k & 1 ? h.x : -h.x, k & 2 ? h.y : -h.y, k & 4 ? h.z : -h.z).applyQuaternion(s.q).add(s.p);
        for (let a = 0; a < 3; a++) {
          assert.ok(Number.isFinite(corner.getComponent(a)), 'sets stay finite');
          assert.ok(Math.abs(corner.getComponent(a)) <= half.getComponent(a) + 1e-3, 'sets stay in the room');
        }
      }
      assert.ok(Math.abs(s.q.length() - 1) < 1e-3, 'orientations stay unit');
    }
    for (let n = 0; n < ROPES * ROPE_NODES * 3; n++) assert.ok(Number.isFinite(sim.rope[n]), 'cables stay finite');
  };
  // Left quite still, nothing registers as shaking.
  for (let i = 0; i < 120; i++) { sim.step(1 / 120, pos, quat, half); check(); }
  assert.ok(sim.state.shake < 0.01, 'a still stack is not shaken');
  // Rocked gently: the stack shears but holds, and the pictures have something to react to.
  let slipped = 0, shaken = 0;
  for (let i = 0; i < 120 * 4; i++) {
    const t = i / 120;
    pos.set(0.12 * Math.sin(t * 4.1), 0.08 * Math.sin(t * 3.1), 0);
    quat.setFromAxisAngle(normal.set(0, 0, 1), 0.1 * Math.sin(t * 3.3));
    sim.step(1 / 120, pos, quat, half);
    slipped = Math.max(slipped, sim.sets[1].slip, sim.sets[2].slip);
    shaken = Math.max(shaken, sim.state.shake);
    check();
  }
  assert.ok(slipped > 0.004, 'rocking shears the stack');
  assert.ok(shaken > 0.1, 'rocking registers as shake');
  assert.equal(count.loose, 0, 'gentle rocking leaves the stack whole');
  assert.equal(count.implode, 0, 'and breaks nothing');
  assert.ok(sim.sets.every((s) => s.state === SEATED));
  // Light taps break nothing; a firm hit breaks exactly one tube; a slam, more.
  {
    const fresh = crtSim(random);
    fresh.reset(pos.set(0, 0, 0), quat.identity());
    const dead = () => fresh.sets.filter((s) => s.dead).length;
    fresh.knock(normal.set(1, 0, 0), IMPLODE_AT * 0.45, tangent.set(0, 0, 0));
    assert.equal(dead(), 0, 'a tap breaks no tube');
    fresh.reset(pos, quat);
    fresh.knock(normal.set(1, 0, 0), IMPLODE_AT + 0.1, tangent);
    assert.equal(dead(), 1, 'a firm hit breaks one tube');
    assert.equal(fresh.events.slice(0, fresh.state.eventCount).filter((e) => e.kind === 'implode').length, 1);
    fresh.reset(pos, quat);
    fresh.knock(normal.set(1, 0, 0), IMPLODE_AT + 2 * IMPLODE_MORE + 0.1, tangent);
    assert.equal(dead(), 3, 'a slam breaks them all');
    fresh.knock(normal.set(1, 0, 0), 9, tangent);
    assert.equal(dead(), 3, 'a dead tube cannot burst again');
    // Knocks short of that add up.
    fresh.reset(pos, quat);
    let taps = 0;
    while (!dead() && taps < 12) { fresh.knock(normal.set(-1, 0, 0), IMPLODE_AT - 0.5, tangent); taps++; }
    assert.ok(taps >= 2 && taps <= 5, `repeated firm knocks break a tube in the end (${taps})`);
    // Dropped on the floor it is mostly the console that goes; into the ceiling, the portable.
    let low = 0, high = 0;
    for (let n = 0; n < 60; n++) {
      fresh.reset(pos, quat);
      fresh.knock(normal.set(0, 1, 0), IMPLODE_AT + 0.1, tangent);
      if (fresh.sets[0].dead) low++;
      fresh.reset(pos, quat);
      fresh.knock(normal.set(0, -1, 0), IMPLODE_AT + 0.1, tangent);
      if (fresh.sets[2].dead) high++;
    }
    assert.ok(low > 30 && high > 30, 'the tube nearest the blow is the likeliest to go');
    // A dead tube is replaced.
    fresh.reset(pos, quat);
    fresh.knock(normal.set(1, 0, 0), IMPLODE_AT + 0.1, tangent);
    fresh.state.eventCount = 0;
    // (the knock may also throw a set off, and that one may burst when it lands)
    let renewed = 0, burst = 1;
    for (let i = 0; i < 120 * 16; i++) {
      fresh.step(1 / 120, pos, quat, half);
      for (let e = 0; e < fresh.state.eventCount; e++) {
        if (fresh.events[e].kind === 'renew') renewed++;
        if (fresh.events[e].kind === 'implode') burst++;
      }
      fresh.state.eventCount = 0;
    }
    assert.equal(renewed, burst, 'each burst tube is renewed once');
    assert.equal(dead(), 0);
  }
  // Slammed about, with the body's wall hits reported: sets come off and swing on their cables.
  let apart = 0;
  for (let i = 0; i < 120 * 20; i++) {
    const t = i / 120;
    pos.set(0.4 * Math.sin(t * 2.1), 1.1 * Math.sin(t * 1.3), 0.3 * Math.cos(t * 1.7));
    quat.multiply(spin.setFromAxisAngle(normal.set(0.2, 1, 0.3).normalize(), 0.01)).normalize();
    if (i % 600 === 60) sim.knock(normal.set(i % 1200 < 600 ? -1 : 1, 0, 0), 3.4 + (i % 1200 < 600 ? 0 : 1.4), tangent.set(0, 1.5, 0.5));
    sim.step(1 / 120, pos, quat, half);
    if (sim.sets[2].state === LOOSE) apart++;
    check();
  }
  assert.ok(count.loose >= 3, 'hard hits knock sets off the stack');
  assert.ok(apart > 120, 'a set that is off stays off for a while');
  assert.ok(count.clunk + count.knock > 3, 'loose sets bang into the room and each other');
  assert.ok(count.implode >= 3, 'and tubes burst');
  // Left alone.
  quat.identity();
  for (let i = 0; i < 120 * 14; i++) { sim.step(1 / 120, pos.set(0, 0, 0), quat, half); check(); }
  for (let i = 1; i < SETS; i++) {
    assert.equal(sim.sets[i].state, SEATED, 'every set is put back');
    assert.ok(sim.sets[i].p.distanceTo(sim.sets[i].tp) < 0.06, 'and sits where it belongs');
  }
  assert.ok(count.seat >= 2);
  assert.ok(sim.sets.every((s) => !s.dead), 'every tube is replaced');
  assert.equal(count.renew, count.implode, 'one new tube for each that burst');
  assert.ok(sim.state.shake < 0.02, 'left alone, the shaking dies away');

  // The glass: thrown, it stays in the room, lands (some of it audibly) and ends up lying flat and still.
  const glass = crtGlass(60, random);
  const at = new Vector3(0, 0.2, 0.3), vel = new Vector3(0, 0.5, 2.5), up = new Vector3();
  for (let n = 0; n < 60; n++) glass.emit(at, vel, 0.8, 0.06, 30);
  let landed = 0;
  for (let i = 0; i < 120 * 6; i++) {
    glass.step(1 / 120, half);
    landed += glass.state.landed;
    for (const s of glass.shards) {
      for (let a = 0; a < 3; a++) {
        assert.ok(Number.isFinite(s.p.getComponent(a)), 'shards stay finite');
        assert.ok(Math.abs(s.p.getComponent(a)) <= half.getComponent(a) + 1e-6, 'shards stay in the room');
      }
    }
  }
  assert.ok(landed >= 60, 'every shard strikes the floor');
  for (const s of glass.shards) {
    assert.ok(s.rest, 'every shard comes to rest');
    assert.ok(Math.abs(s.p.y + half.y) < 0.01, 'on the floor');
    assert.ok(Math.abs(up.set(0, 0, 1).applyQuaternion(s.q).y) > 0.9, 'lying flat');
  }
  glass.clear();
  glass.step(1 / 120, half);
  assert.ok(glass.shards.every((s) => s.age >= s.life), 'clearing removes them all');
  console.log(`CRT stack came apart ${count.loose} times, ${count.clunk} clunks, ${count.knock} knocks, ${count.seat} re-seats, ${count.implode} tubes burst and ${count.renew} replaced; ${landed} shard landings`);
}

// The meat: a floppy slab hung from a rigid bone, on a real body that is flung at the walls.
// It must stay finite and in the room, slap and stick and always peel off again, make nothing
// happen on the front glass, and come to rest hanging dead still (draped, not jittering).
{
  const { meatSim, meatSupport, NX, NY } = await import('../src/prototypes/soft-cube/skins/meatSim.ts');
  let seed = 23;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sim = meatSim(1, random);
  const half = new Vector3(1, 1.9, 1), grab = new Vector3();
  const body = new SoftBody(0.27, 0.18);
  Object.assign(body.feel, { mass: 2.2, posFreq: 1.7, posDamp: 0.8, rotFreq: 1.5, rotDamp: 0.75, restitution: 0.02,
    wallFriction: 0.9, stretch: 0, squash: 0.04, maxStrain: 0.03 });
  const support = meatSupport(1);
  const room = { push: new Vector3(), grab: null, room: half, home: new Vector3(), restPose: new Quaternion(),
    beforeStep(h) {
      body.shapeSupport = support;
      sim.step(h, body.pos, body.quat, half);
      sim.applyPull(body.vel, body.spin);
    } };
  sim.reset(body.pos, body.quat);
  let slaps = 0, peels = 0, stuckMost = 0;
  const frame = (check) => {
    body.update(1 / 60, room);
    for (let e = 0; e < sim.state.eventCount; e++) {
      if (sim.events[e].kind === 'slap') slaps++; else peels++;
      assert.ok(sim.events[e].normal.z >= 0, 'nothing happens on the front glass');
    }
    sim.state.eventCount = 0;
    stuckMost = Math.max(stuckMost, sim.state.stuck);
    if (!check) return;
    for (let n = 0; n < NX * NY * 3; n++) {
      assert.ok(Number.isFinite(sim.p[n]), 'flesh stays finite');
      if (n >= NX * 3) assert.ok(Math.abs(sim.p[n]) <= half.getComponent(n % 3) + 1e-4, 'flesh stays in the room');
    }
    assert.ok(Number.isFinite(body.pos.lengthSq() + body.spin.lengthSq()), 'the body stays finite');
  };
  const corners = [[3, 0.4, -0.5], [-3, -1, 0.5], [0.5, -5, 0], [-0.6, 5, -1], [2, 3, -3], [-3, -4, 2]];
  for (let i = 0; i < 60 * 12; i++) {
    const t = i / 60, k = Math.floor(t / 1.3);
    room.grab = t % 1.3 < 0.4 ? grab.set(...corners[k % corners.length]) : null;
    frame(true);
  }
  room.grab = null;
  assert.ok(slaps > 6, 'thrown meat slaps the walls');
  assert.ok(stuckMost > 0 && peels > 3, 'it sticks where it lands and peels off again');
  for (let i = 0; i < 60 * 9; i++) frame(true);
  const speed = () => {
    let most = 0;
    for (let n = NX * 3; n < NX * NY * 3; n++) most = Math.max(most, Math.abs(sim.p[n] - sim.q[n]) * 120);
    return most;
  };
  assert.equal(sim.state.stuck, 0, 'left in the middle of the room, nothing stays stuck');
  assert.ok(speed() < 0.02 && body.vel.length() < 0.03, 'it comes to rest');
  // Held out flat it does not stay flat: it droops from the bone.
  room.restPose.setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);
  body.quat.copy(room.restPose);
  for (let i = 0; i < 60 * 8; i++) frame(true);
  let droop = 0;
  for (let i = 0; i < NX; i++) droop += (sim.goal[((NY - 1) * NX + i) * 3 + 1] - sim.p[((NY - 1) * NX + i) * 3 + 1]) / NX;
  assert.ok(droop > 0.08, 'the slab droops under its own weight');
  assert.ok(speed() < 0.02, 'and lies still, draped');
  console.log(`Meat slapped ${slaps} times, peeled ${peels} times, droops ${droop.toFixed(2)} and came to rest`);
}
