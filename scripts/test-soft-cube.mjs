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
