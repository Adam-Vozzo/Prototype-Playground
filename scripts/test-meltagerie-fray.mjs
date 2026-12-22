// node scripts/test-meltagerie-fray.mjs (Node 22.18+)
import assert from 'node:assert/strict';
import test from 'node:test';
import { MeshPhysicalMaterial, Vector3 } from 'three';
import { Fray } from '../src/prototypes/meltagerie/fray.ts';
import { Game, materials } from '../src/prototypes/meltagerie/game.ts';
import { Tissue } from '../src/prototypes/meltagerie/surface.ts';

function fixture() {
  const [a, b] = new Game(() => 0.45).particles;
  a.pos.set(0, 2.2, 0);
  b.pos.set(0, 0.6, 0);
  a.radius = 0.17;
  b.radius = 0.43;
  b.matter = 'mercury';
  const material = new MeshPhysicalMaterial();
  const fray = new Fray(material);
  const tissue = new Tissue();
  const nodes = [a, b];
  function frame(dt, reduced = false, spacing = 0.057) {
    const snaps = fray.update(dt, nodes, reduced);
    if (fray.active) tissue.rebuild(nodes, [], spacing, undefined, fray);
    return snaps;
  }
  return { fray, material, frame, tissue, nodes, geometry: fray.mesh.geometry };
}

test('a torn neck breaks progressively and all 224 fibres retract for each material', () => {
  const { fray, material, frame, tissue, nodes, geometry } = fixture();
  const [a, b] = nodes;
  for (const matter of materials) {
    a.matter = matter;
    fray.start(a, b);
    let total = 0, framesWithSnaps = 0;
    for (let i = 0; i < 72; i++) {
      a.pos.x = Math.sin(i * 0.11);
      const count = frame(1 / 24, matter === 'foam');
      total += count;
      if (count) framesWithSnaps++;
      if (i === 0 || i === 16) {
        assert.ok(fray.mesh.visible && geometry.drawRange.count > 0);
        let last = 0;
        for (const ix of geometry.index.array.subarray(0, geometry.drawRange.count)) last = Math.max(last, ix);
        for (const attr of Object.values(geometry.attributes)) {
          assert.ok(last < attr.count);
          assert.ok(attr.array.subarray(0, (last + 1) * attr.itemSize).every(Number.isFinite));
        }
        const { blend } = geometry.attributes;
        for (let j = 0; j <= last; ++j) {
          const sum = blend.getX(j) + blend.getY(j) + blend.getZ(j) + blend.getW(j);
          assert.ok(Math.abs(sum - 1) < 1e-5);
        }
      }
    }
    assert.equal(total, 224);
    assert.ok(framesWithSnaps > 15);
    assert.equal(geometry.drawRange.count, 0);
    assert.equal(fray.mesh.visible, false);
  }
  tissue.dispose();
  fray.dispose();
  material.dispose();
});

test('overlapping tears stay bounded, disappear with their anchors and share the skin material', () => {
  const { fray, material, frame, tissue, nodes, geometry } = fixture();
  let disposed = false;
  material.addEventListener('dispose', () => { disposed = true; });
  for (let i = 0; i < 3; ++i) fray.start(...nodes);
  frame(0.01);
  assert.ok(geometry.drawRange.count > 0 && geometry.drawRange.count <= geometry.index.count);
  assert.equal(fray.update(0.4, nodes.slice(1), false), 0);
  assert.equal(geometry.drawRange.count, 0);
  fray.start(...nodes);
  fray.reset();
  assert.equal(fray.update(1, nodes, false), 0);
  fray.dispose();
  tissue.dispose();
  assert.equal(disposed, false);
  material.dispose();
});

test('tear roots deform the body, merge with overlying skin and retract without leaving spikes', () => {
  const { fray, material, frame, tissue, nodes, geometry } = fixture();
  const [a, b] = nodes;
  // A differently pigmented fold has flowed over the lower anchor.
  const fold = new Game(() => 0.3).particles[1];
  fold.pos.set(0, 1.01, 0);
  fold.radius = 0.39;
  fold.matter = 'foam';
  fold.dye.set(1, 0);
  fold.flow.set(0.21, 0, -0.12);
  fold.heat = 0.56;
  nodes.push(fold);
  const n = new Vector3();
  function lips() {
    const pos = tissue.attributes.position;
    let upper = Infinity, lower = 0;
    for (let i = 0; i < tissue.drawRange.count; ++i) {
      const y = pos.getY(tissue.index.getX(i));
      if (y > 1.7) upper = Math.min(upper, y);
      else lower = Math.max(lower, y);
    }
    return { upper, lower };
  }
  for (const spacing of [0.057, 0.079]) {
    tissue.rebuild(nodes, [], spacing);
    const rest = lips();
    fray.start(a, b);
    frame(0.04, false, spacing);
    const stretched = lips();
    assert.ok(stretched.upper < rest.upper - 0.02 && stretched.lower > rest.lower + 0.02);
    const { position, normal, dye, flow, blend } = geometry.attributes;
    const sides = 5, size = 2 * 14 * sides;
    const vertices = geometry.drawRange.count / (2 * 13 * sides * 6) * size;
    assert.equal(vertices, 224 * size);
    let covered = 0, upper = 0, lower = 0;
    for (let i = 0; i < vertices; ++i) {
      const y = position.getY(i);
      const sample = tissue.evaluate(position.getX(i), y, position.getZ(i));
      if (i % size < sides || i % size >= size - sides) {
        assert.ok(sample.density >= 1, 'open end escaped the skin');
        assert.equal(flow.getW(i), 1);
        if (y < 1.7) {
          assert.ok(y > 1.28 && blend.getZ(i) > 0.99);
          assert.ok(Math.abs(dye.getX(i) - 1) < 1e-5 && Math.abs(dye.getZ(i) - 0.56) < 1e-5);
          assert.ok(Math.abs(flow.getX(i) - 0.21) < 1e-5);
          covered++;
        }
      }
      if (Math.abs(sample.density - 1) > 0.06 || i % (size * 16) >= size) continue;
      assert.ok(n.fromBufferAttribute(normal, i).dot(sample.normal) > 0.96);
      if (y > 1.7) upper++; else lower++;
    }
    assert.ok(upper && lower && covered === 224 * sides);
    frame(2.5, false, spacing);
    assert.deepEqual(lips(), rest);
    assert.equal(geometry.drawRange.count, 0);
    frame(0.01);
    assert.equal(fray.active, false);
  }
  tissue.dispose();
  fray.dispose();
  material.dispose();
});
