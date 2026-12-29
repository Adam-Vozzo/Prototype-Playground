import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { firstJourney, roam } from '../src/prototypes/wildstride/roam.ts';
import { ground } from '../src/prototypes/wildstride/geography.ts';
import { makePup } from '../src/prototypes/wildstride/wonders.ts';
import { makeCompanion, poseCompanion } from '../src/prototypes/wildstride/companion.ts';

function rig() {
  const dog = makePup();
  const mesh = dog.root.getObjectByProperty('isSkinnedMesh', true);
  const paws = mesh.skeleton.bones.filter((b) => b.name.endsWith(' paw'));
  assert.equal(paws.length, 4);
  return { dog, mesh, paws };
}

test('the four paws and spine share one closed, consistently weighted skin through a full stride and sit', () => {
  const { dog, mesh, paws } = rig();
  const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
  const pawBones = paws.map((p) => mesh.skeleton.bones.indexOf(p));
  // The exporter splits vertices for colour and UVs. Reconnect only corners
  // that remain coincident after skinning, including the weight at each seam.
  const vertices = new Map();
  const edges = new Map();
  const points = [];
  const ids = [];
  for (let i = 0; i < position.count; i++) {
    const key = [position, skinIndex, skinWeight]
      .flatMap((a) => Array.from(a.array.subarray(a.itemSize * i, a.itemSize * (i + 1))))
      .join(',');
    if (!vertices.has(key)) {
      vertices.set(key, points.length);
      points.push({ i, bone: skinIndex.getX(i), neighbours: new Set() });
    }
    ids.push(vertices.get(key));
  }
  for (let i = 0; i < ids.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = ids[i + j],
        b = ids[i + ((j + 1) % 3)];
      points[a].neighbours.add(b);
      points[b].neighbours.add(a);
      const key = Math.min(a, b) + ',' + Math.max(a, b);
      const edge = edges.get(key) ?? { a, b, count: 0, winding: 0 };
      edge.count++;
      edge.winding += a < b ? 1 : -1;
      edges.set(key, edge);
    }
  }
  const skin = new Set([points.findIndex((p) => p.bone === pawBones[0])]);
  for (const i of skin) for (const j of points[i].neighbours) skin.add(j);
  const bones = new Set([...skin].map((i) => points[i].bone));
  for (const bone of [0, ...pawBones]) assert.ok(bones.has(bone), 'disconnected bone ' + bone);
  const surface = [...edges.values()].filter((e) => skin.has(e.a));
  for (const edge of surface) {
    assert.equal(edge.count, 2, 'open or overlapping seam');
    assert.equal(edge.winding, 0, 'reversed seam');
  }
  const verticesInPose = points.map(() => new Vector3());
  const ground = () => 0;
  // Check the deformed surface rather than just the bone transforms.
  for (let frame = 0; frame < 120; frame++) {
    const seated = frame >= 42 && frame < 87;
    const phase = (Math.min(42, frame) * Math.PI) / 12;
    dog.pose(1 + frame / 30, phase, seated, undefined, 0, frame < 42 ? 1 : 0, ground);
    dog.root.updateMatrixWorld(true);
    for (const id of skin) {
      const p = mesh.getVertexPosition(points[id].i, verticesInPose[id]);
      assert.ok(p.y > -0.005, 'pelt went below ground at frame ' + frame);
    }
    for (const { a, b } of surface) {
      const length = verticesInPose[a].distanceTo(verticesInPose[b]);
      assert.ok(length > 0.0001 && length < 0.22, 'collapsed or stretched surface at frame ' + frame);
    }
  }
});

test('planted paws stay in place from walking pace to a catch-up sprint', () => {
  for (const speed of [1.2, 2, 2.6, 3.2, 4.5]) {
    const { dog, paws } = rig();
    const height = () => 0,
      follow = makeCompanion({ height });
    follow.update(0, 0, 0, Math.PI);
    const prev = new Map();
    const plants = new Set();
    for (let i = 1; i <= 240; i++) {
      const m = follow.update(1 / 60, 0, (-i * speed) / 60, Math.PI);
      poseCompanion(dog, m, i / 60, height);
      if (i < 90) continue;
      for (const paw of paws) {
        const p = paw.getWorldPosition(new Vector3());
        const last = prev.get(paw);
        if (last && last.y < 0.04401 && p.y < 0.04401) {
          assert.ok(p.distanceTo(last) < 0.001, paw.name + ' slipped at ' + speed + ' m/s');
          plants.add(paw);
        }
        prev.set(paw, p);
      }
    }
    assert.equal(plants.size, 4);
  }
});

test('Moss shifts from a four-beat walk to a longer diagonal trot, with separate front and rear tracks', () => {
  const height = () => 0;
  for (const speed of [1, 1.93, 2.64, 4.6]) {
    const { dog, paws } = rig();
    const follow = makeCompanion({ height });
    follow.update(0, 0, 0, Math.PI);
    let start;
    const events = [];
    for (let frame = 1; frame <= 360; frame++) {
      const m = follow.update(1 / 60, 0, (-frame * speed) / 60, Math.PI);
      poseCompanion(dog, m, 1 + frame / 60, height);
      if (frame < 120) continue;
      if (frame === 120) start = m.stride;
      const pts = paws.map((p) => p.getWorldPosition(new Vector3()));
      for (let i = 0; i < 2; i++) assert.ok(pts[i].distanceTo(pts[i + 2]) > 0.15, 'same-side paws collided');
      // Compare the actual instant of lift-off. The fore and hind arcs differ in height.
      const planted = pts.map((p) => Math.abs(p.y - 0.044) < 1e-8);
      if (speed === 1) {
        assert.ok(planted.filter(Boolean).length >= 2);
        const lifted = planted.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
        if (lifted.length === 1) events.push(lifted[0]);
      } else {
        assert.equal(planted[0], planted[3]);
        assert.equal(planted[1], planted[2]);
      }
      if (frame === 360) {
        const hz = (m.stride - start) / (8 * Math.PI);
        if (speed === 1) assert.equal(new Set(events).size, 4);
        if (speed === 1.93) assert.ok(hz > 2 && hz < 2.5);
        if (speed === 4.6) assert.ok(hz < 2.9);
      }
    }
  }
});

test('actual opening routes include lateral steps, pivots and rests without popping a planted paw', () => {
  for (const seed of [2102985368, 1, 7]) {
    const s = firstJourney(seed),
      valley = roam(s),
      { dog, paws } = rig();
    const follow = makeCompanion({ height: ground, walkable: valley.nav.clear });
    let last = { ...follow.update(0, s.x, s.z, s.yaw) };
    let prior = [];
    for (let i = 1; i <= 60 * 60; i++) {
      valley.tick(1 / 60);
      const m = follow.update(1 / 60, s.x, s.z, s.yaw);
      poseCompanion(dog, m, 84 + s.time, ground);
      const d = Math.hypot(m.x - last.x, m.z - last.z);
      if (d > 0.01) assert.ok(m.stride > last.stride, 'moving with frozen legs');
      if (i < 45 && d > 0.02)
        assert.ok(
          (last.x - m.x) * Math.sin(m.yaw) + (last.z - m.z) * Math.cos(m.yaw) > 0,
          'skating backwards at spawn',
        );
      const pts = paws.map((p) => p.getWorldPosition(new Vector3()));
      const down = (p) => p.y - ground(p.x, p.z) < 0.04401;
      if (prior.length)
        for (let j = 0; j < 4; j++) {
          if (down(pts[j]) && down(prior[j]))
            assert.ok(
              pts[j].distanceTo(prior[j]) < 0.015,
              'planted paw jumped in valley ' + seed + ' on frame ' + i,
            );
        }
      prior = pts;
      last = { ...m };
    }
  }
});
