// Physical causes of specific visual regressions. A passing run doesn't
// approve the artwork. Open inspection/review.html and inspect the views.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  districts,
  finish,
  track,
  finale,
  forks,
  generate,
  hasIntake,
  layouts,
  walls,
  yards,
} from '../src/prototypes/spillway/course.ts';
import { body } from '../src/prototypes/spillway/collision.ts';
import { outletDrainInset } from '../src/prototypes/spillway/apron.ts';
import { planYard, roomRows } from '../src/prototypes/spillway/service.ts';
import { Runner, idle } from '../src/prototypes/spillway/runner.ts';

const near = (a, b) => Math.abs(a - b) < 0.00001;
let rooms = 0,
  doors = 0,
  weirs = 0;
function street(yard, solids) {
  const { first, side, portal } = yard;
  const { buildings, boxes, passA, passB, back } = planYard(yard);
  const overlap = (a, b, c, d) => Math.min(b, d) - Math.max(a, c);
  for (const [i, b] of buildings.entries()) {
    const { width, depth, height } = boxes[i];
    assert(
      [width, depth, height].every((x) => Number.isFinite(x) && x > 0),
      JSON.stringify(b),
    );
    if (b.kind === 'room' || b.kind === 'tenement') {
      assert(width >= 3.4 && depth >= 2.5, `Paper-thin room ${JSON.stringify(b)}`);
      const rows = roomRows(height);
      assert(
        rows > 0 && height - 0.58 - 1.62 - 3.85 * (rows - 1) >= 0.53999,
        `Window cuts floor ${JSON.stringify(b)}`,
      );
      rooms++;
    }
    if (b.base <= 0 || b.kind === 'gate') continue;
    // A landing or an inhabited storey needs a contact patch, not merely
    // a common corner. For cantilevers check the attached edge instead.
    const contacts = buildings.filter(
      (p) =>
        p !== b &&
        near(p.h, b.base) &&
        overlap(b.a, b.b, p.a, p.b) > 0.1 &&
        overlap(b.v, b.end, p.v, p.end) > 0.1,
    );
    const endBearing = buildings.some(
      (p) =>
        p !== b &&
        overlap(b.base, b.h, p.base, p.h) > 0.1 &&
        (((near(p.a, b.b) || near(p.b, b.a)) && overlap(b.v, b.end, p.v, p.end) > 0.1) ||
          ((near(p.v, b.end) || near(p.end, b.v)) && overlap(b.a, b.b, p.a, p.b) > 0.1)),
    );
    assert(contacts.length || endBearing, `No bearing ${JSON.stringify(b)}`);
  }
  const gate = buildings.find((b) => b.kind === 'gate');
  assert(gate.base > body.crouch + 0.06 && gate.base < body.stand);
  const runner = new Runner(solids);
  Object.assign(runner, {
    x: first.x + (side * (passA + passB)) / 2,
    d: first.start + portal - 4.5,
    y: first.y,
    yaw: 0,
  });
  const travel = (ticks, slide) => {
    for (let i = 0; i < ticks; i++) runner.tick({ ...idle(), forward: 1, slide }, () => {});
  };
  travel(130, false);
  assert(
    near(runner.d, first.start + gate.v - body.radius) ||
      Math.abs(runner.d - first.start - gate.v + body.radius) < 0.003,
    `Door let standing player through at ${runner.d}`,
  );
  travel(68, true);
  travel(82, false);
  assert(
    !runner.falls && runner.d > first.start + back && runner.grounded && !runner.sliding,
    `Unable to slide through delivery bay ${runner.d} ${first.start + back}`,
  );
  doors++;
}

function waterfront(solids) {
  const apron = track(finish);
  if (finale === 'garden' || finale === 'pier') {
    const base = 0.365;
    const feet = solids.filter(
      (s) => near(s.y - s.height, apron.y) && s.height > 4 && s.d > finish - 4 && s.d < finish - 2,
    );
    assert.equal(feet.length, 2, 'Expected two canopy feet');
    for (const foot of feet) {
      const gap = Math.abs(apron.width / 2 - outletDrainInset - Math.abs(foot.x)) - 0.19 - base;
      assert(gap > 0.075, 'Finish footing intersects catch basin');
    }
  }
  if (finale === 'locks') {
    const bridge = solids.find((s) => near(s.d, finish + 5.21) && s.width > 20 && near(s.depth, 3.18));
    assert(bridge, 'Missing crossing');
    for (const side of [-1, 1]) {
      const roof = solids.find(
        (s) => near(s.x, side * 18.55) && near(s.d, finish + 1.71) && near(s.height, 0.74),
      );
      assert(
        roof && near(roof.y, bridge.y) && near(Math.abs(roof.x) - roof.width / 2, bridge.width / 2),
        'Bridge misses the lock house roof',
      );
      const runner = new Runner(solids);
      Object.assign(runner, { x: side * 10, d: finish + 6.8, y: bridge.y, yaw: (side * Math.PI) / 2 });
      for (let i = 0; i < 120; i++) runner.tick({ ...idle(), forward: 1 }, () => {});
      assert(
        !runner.falls && runner.grounded && near(runner.y, roof.y) && runner.x * side > 14,
        'Blocked bridge end',
      );
    }
  }
  const ribs = solids.filter((b) => near(b.depth, 2.31) && b.height > 20);
  // The locks have two separate banks at the same station and elevation.
  // Match the middle rib to its own foundation before collecting its jambs.
  let local = 0;
  for (const mid of ribs) {
    const base = solids.find(
      (b) => near(b.x, mid.x) && near(b.depth, 12) && near(b.d, mid.d + 1.3) && near(b.y, mid.y - 3.91),
    );
    if (!base) continue;
    const row = ribs
      .filter((b) => near(b.d, mid.d) && near(b.y, mid.y) && Math.abs(b.x - mid.x) < base.width / 2)
      .sort((a, b) => a.x - b.x);
    assert.equal(row.length, 3);
    assert.equal(row[1], mid);
    for (const [depth, offset, drop] of [
      [12, 1.3, 3.91],
      [11, 2.3, -0.09],
    ]) {
      const block = solids.find(
        (b) => near(b.x, mid.x) && near(b.depth, depth) && near(b.d, mid.d + offset) && near(b.y, mid.y - drop),
      );
      assert(block, 'Missing weir shell');
      for (const jamb of [row[0], row[2]]) {
        const setback = Math.abs(jamb.x - block.x) + jamb.width / 2 - block.width / 2;
        assert(setback > 0.08 && setback < jamb.width - 0.08, 'Weir jamb flush with or detached from shell');
      }
    }
    local++;
  }
  const expected =
    Number(hasIntake) +
    forks.length +
    walls.length -
    1 +
    districts.filter((z) => z.kind === 'atrium').length +
    (finale === 'locks' ? 2 : Number(finale === 'pier'));
  assert.equal(local, expected, 'Missing or unexpected waterfall assembly');
  assert.equal(ribs.length, local * 3, 'Unmatched waterfall jambs');
  weirs += local;
}
for (const style of layouts)
  for (let seed = 1; seed <= 256; seed++) {
    generate(seed, style);
    for (const yard of yards) street(yard, []);
  }
if (process.env.SPILLWAY_WORLD) {
  const worlds = JSON.parse(readFileSync(process.env.SPILLWAY_WORLD, 'utf8'));
  for (const [seed, solids] of Object.entries(worlds)) {
    generate(+seed, 'City');
    waterfront(solids);
    for (const yard of yards) street(yard, solids);
  }
}
console.log(`Checked ${rooms} rooms, ${doors} delivery passages and ${weirs} populated weir assemblies.`);
