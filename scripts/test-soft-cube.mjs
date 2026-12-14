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
