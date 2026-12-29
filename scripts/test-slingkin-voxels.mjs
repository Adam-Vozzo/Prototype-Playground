import assert from 'node:assert/strict';
import test from 'node:test';
import { Camera, grey, hiddenAt } from '../src/prototypes/slingkin/stack.ts';
import { terrainFor, cell } from '../src/prototypes/slingkin/terrain.ts';
import { campaign, journey } from '../src/prototypes/slingkin/course.ts';
import { Valley, Volume, intersects, projectVolume, building, tree, cottage, millSails, landscape, settlement, architecture } from './slingkin-renderer.mjs';

const width = 151, height = 115;
const pixels = new Uint32Array(width * height), depth = new Float32Array(width * height);

function camera(angle, scale, tilt) {
  return Object.assign(new Camera(), {
    scale, angle, s: Math.sin(angle), c: Math.cos(angle), tilt, lift: Math.sqrt(1 - tilt ** 2),
  });
}

function survey(valley, feet, angle, scale, tilt) {
  const cam = camera(angle, scale, tilt);
  const p = cam.point(feet);
  cam.cx = (width >> 1) - p.x;
  cam.cy = (height >> 1) - p.y;
  depth.fill(NaN);
  pixels.fill(0);
  valley.paint(cam, pixels, depth, width, height);
  assert.ok(depth.every(Number.isFinite), 'no holes in the depth buffer');
  assert.ok(pixels.every(colour => colour >>> 24 === 255), 'including opaque black faces');
  return cam;
}

test('the draw surface agrees with collision caps through a complete orbit in every zone', () => {
  for (let n = 0; n < journey.length; n += 16) {
    const course = journey[n], land = terrainFor(course), valley = new Valley(course, land);
    for (let j = 0; j < 16; j++) {
      const feet = course.stops[0];
      const cam = survey(valley, feet, j * Math.PI / 8, 16 + j % 3 * 14, j % 2 ? .69 : .54);
      const p = cam.point(feet);
      assert.ok(!hiddenAt(depth, width, p.x, p.y, feet.y), course.name);
      assert.ok(hiddenAt(depth, width, p.x, p.y, feet.y - .12), course.name);
    }
  }
});

test('a vertical bank hides a low trajectory at the exact height of its visible face', () => {
  const course = journey[0];
  const land = { ...terrainFor(course), height: (_x, z) => z < -cell / 2 ? 2 : 0 };
  const valley = new Valley(course, land);
  const cam = survey(valley, course.stops[0], 0, 20, .54);
  const face = cam.point({ x: 0, y: 1, z: -cell / 2 });
  const y = depth[Math.round(face.y) * width + Math.round(face.x)];
  assert.ok(Math.abs(y - 1) < .06);
  assert.ok(hiddenAt(depth, width, face.x, face.y, .5));
  assert.ok(!hiddenAt(depth, width, face.x, face.y, 1.5));
});

test('black water never acquires bright edges at cell boundaries', () => {
  const course = journey[0];
  const valley = new Valley(course, {
    ...terrainFor(course), crossings: [], waterDistance: () => -5,
    height: (x, z) => Math.floor(2 * Math.sin(x) + Math.cos(z)) / 4,
  });
  for (const tilt of [.54, .69]) for (const scale of [7, 20, 64]) for (let i = 0; i < 8; i++) {
    survey(valley, course.stops[0], i * Math.PI / 4, scale, tilt);
    assert.ok(pixels.every(c => c === (grey(0) >>> 0)));
  }
});

test('opaque black walls, empty openings and real depth survive a camera turn', () => {
  const v = new Volume();
  v.box(-3, 0, 0, -1, 5, 0, 0);
  v.box(1, 0, 0, 3, 5, 0, 0);
  v.box(-3, 5, 0, 3, 6, 0, 0xffffff);
  const field = v.bake();
  assert.ok(intersects(field, -2, 1, 0, .35, .8));
  assert.ok(!intersects(field, 0, 1, 0, .35, .8));
  assert.ok(!intersects(field, -2, 7, 0, .35, .8));
  const front = projectVolume(field, camera(0, 20, .6), 0, 1);
  const side = projectVolume(field, camera(Math.PI / 2, 20, .6), 0, 1);
  const centre = (front.oy - 32) * front.width + front.ox;
  assert.equal(front.ink[centre], 0);
  assert.equal(front.ink[centre - 40], grey(0) >>> 0);
  assert.ok(Math.abs(front.depth[centre - 40] - 2.375) < .001);
  assert.equal(side.ink[(side.oy - 32) * side.width + side.ox], grey(0) >>> 0);
  assert.ok(hiddenAt(front.depth, front.width, front.ox - 40, front.oy - 32, 1.8));
  assert.ok(!hiddenAt(front.depth, front.width, front.ox - 40, front.oy - 32, 2.5));
});

test('a solid block projects as unbroken spans at both pitches and every zoom', () => {
  const v = new Volume();
  v.box(-4, -1, -4, 4, 11, 4, 0xffffff);
  const field = v.bake();
  for (const tilt of [.54, .69]) for (const scale of [5, 13, 17, 23, 54, 80]) {
    for (let a = 0; a < 32; a++) {
      const view = projectVolume(field, camera(a * Math.PI / 16, scale, tilt), 0, .17);
      for (let y = 0; y < view.height; y++) {
        const row = view.ink.subarray(y * view.width, (y + 1) * view.width);
        const lo = row.findIndex(Boolean), hi = row.findLastIndex(Boolean);
        if (lo >= 0) assert.ok(row.subarray(lo, hi + 1).every(Boolean), 'no cracks between voxels');
      }
    }
  }
});

const towns = campaign.map(id => architecture(journey[id]));
const buildings = towns.flatMap(({ main, house }) => [main, house]);
test('each chapter visits four different landmarks even without their colours', () => {
  for (let i = 0; i < towns.length; i += 4) {
    const shapes = towns.slice(i, i + 4).map(({ main }) => {
      const { data, size } = main.bake();
      return data.subarray(0, size).map(Boolean).join('');
    });
    assert.equal(new Set(shapes).size, 4);
  }
});

test('all zone models have volume and only use neutral shades and small neon accents', () => {
  const models = [...buildings, ...Array.from({ length: 16 }, (_, i) => millSails(i))];
  for (let zone = 0; zone < 12; zone++) {
    models.push(building(zone));
    for (let i = 0; i < 3; i++) models.push(tree(zone, i));
  }
  for (const model of models) {
    const field = model.bake();
    const cells = field.data.subarray(0, field.size).filter(Boolean);
    assert.ok(cells.length > 30 && field.top > 4 && field.w >= 3);
    let bright = 0;
    for (const colour of cells) {
      const r = colour & 255, g = colour >> 8 & 255, b = colour >> 16 & 255;
      if (r === g && g === b) continue;
      assert.ok(Math.max(r, g, b) >= 230 && Math.max(r, g, b) - Math.min(r, g, b) > 90);
      bright++;
    }
    assert.ok(bright < cells.length * .12, 'accent coverage');
  }
});

test('the later landmarks build up to a continuous mother tree on the summit', () => {
  const towers = Array.from({ length: 8 }, (_, i) => building(i + 4).bake());
  const home = building(11, true).bake();
  const high = Math.max(...towers.map(m => m.top));
  assert.ok(Math.min(...towers.slice(4).map(m => m.top)) > Math.max(...towers.slice(0, 4).map(m => m.top)));
  assert.ok(home.top > high && home.w > Math.max(...towers.map(m => m.w)));
});

test('every landmark keeps its moving pieces attached and reuses a finite set of poses', () => {
  const models = [...buildings];
  for (let zone = 0; zone < 12; zone++) {
    models.push(building(zone));
    if (zone < 4) continue;
    const course = journey[zone * 16 + 3], land = terrainFor(course);
    const world = settlement(course, land, new Valley(course, land));
    models.push(world.props.find(p => p.shadow === .82).model);
  }
  for (const model of models) {
    const poses = new Set(Array.from({ length: 481 }, (_, i) => model.pose?.(i / 30) ?? model));
    assert.ok(poses.size <= 8, 'poses should be shared across cycles');
    assert.ok(poses.size > 1 || model.vents?.length, 'landmark should have motion');
    for (const pose of poses) checkConnected(pose.bake(), models.indexOf(model));
  }

  function checkConnected({ w, size, data }, index) {
    const cells = data.slice(0, size);
    const n = cells.findIndex(Boolean);
    assert.ok(n >= 0 && n < w * w);
    const todo = [n];
    cells[n] = 0;
    // Every voxel, down to the highest finial, needs a chain of touching
    // faces back to the plinth. A diagonal corner alone is not support.
    for (const i of todo) {
      const x = i % w, z = Math.floor(i / w) % w;
      const visit = j => {
        if (!cells[j]) return;
        todo.push(j);
        cells[j] = 0;
      };
      if (x) visit(i - 1);
      if (x < w - 1) visit(i + 1);
      if (z) visit(i - w);
      if (z < w - 1) visit(i + w);
      visit(i - w * w);
      visit(i + w * w);
    }
    assert.ok(!cells.some(Boolean), 'unsupported detail on model ' + index + ' at voxel ' + cells.findIndex(Boolean));
  }
});

test('chimney smoke observes cover and reduced motion without marking the prediction depth map', t => {
  const rows = [], canvas = { width, height };
  const ctx = {
    canvas, globalAlpha: 1, drawImage() {}, putImageData() {},
    createImageData: () => ({ data: new Uint8ClampedArray(width * height * 4) }),
    fillRect: (...row) => rows.push(row),
  };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  t.after(() => { delete globalThis.document; });
  const p = { x: 0, y: 0, z: 0 };
  const scene = landscape({}, [{ p, model: cottage(), yaw: .3, shadow: 0, solid: true }]);
  const cam = Object.assign(camera(.7, 22, .54), { cx: 75, cy: 96 });
  function draw(reduced, covered = false) {
    rows.length = 0;
    depth.fill(-Infinity);
    scene.draw(ctx, cam, p, 1.32, () => covered, depth, false, reduced);
    return rows.length;
  }
  assert.equal(draw(true), 0);
  const still = depth.slice();
  assert.ok(draw(false) > 0);
  assert.deepEqual(depth, still);
  assert.equal(draw(false, true), 0);
  assert.equal(ctx.globalAlpha, 1);
});
