// Set SPILLWAY_WORLD to qa-spillway's populated worlds.json.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generate, layouts, track } from '../src/prototypes/spillway/course.ts';
import { neighbourhood } from '../src/prototypes/spillway/neighbourhood.ts';
import { idle, Runner } from '../src/prototypes/spillway/runner.ts';

// The shear of the arrival court takes space from the fixed-width stairs
// to the café. Check both ends of each flight even without rendered worlds.
for (const style of layouts) {
  for (let seed = 1; seed <= 256; seed++) {
    generate(seed, style);
    const roofs = neighbourhood();
    for (const [i, run] of roofs.entries()) {
      if (!run.transfer) continue;
      const landing = roofs[i + 1],
        axis = track(run.d + 0.3);
      for (const v of [12.53, 15.17]) {
        const edge =
          run.side * (landing.x - axis.x + landing.dx * (axis.end + v - landing.d)) + landing.width / 2;
        const available = (27.78 - edge) / 11;
        assert.ok(
          available >= 0.3 - 1e-6,
          `${style} seed ${seed} lacks stair clearance at ${axis.end + v} m (${available} m/tread)`,
        );
      }
    }
  }
}

// Cross the sheared roof joint at five points, walk to the café, stop
// on the level deck, then climb the whole flight with no special input.
function roundTrip(seed, solids, run, landing, lane) {
  const axis = track(run.d + 0.3),
    side = run.side,
    d = axis.end + 13.85;
  const at = d + lane;
  const edge = landing.x + landing.dx * (at - landing.d) + (side * landing.width) / 2;
  const top = landing.y + landing.dy * (at - landing.d);
  const low = landing.y + landing.dy * (d - landing.d) - 2.18;
  const p = new Runner(solids);
  Object.assign(p, { x: edge - side * 1.6, d: at, y: top, yaw: 0 });
  const tick = (right) => p.tick({ ...idle(), right }, () => {});
  const report = () => JSON.stringify({ seed, lane, x: p.x, d: p.d, y: p.y, top, low, edge, falls: p.falls });
  for (let i = 0; i < 460 && (p.x - axis.x) * side < 30; i++) tick(side);
  for (let i = 0; i < 90; i++) tick(0);
  assert.ok((p.x - axis.x) * side >= 30 && Math.abs(p.y - low) < 0.01 && p.grounded && !p.falls, report());
  for (let i = 0; i < 460 && (edge - p.x) * side < 1.5; i++) tick(-side);
  assert.ok((edge - p.x) * side >= 1.5 && Math.abs(p.y - top) < 0.01 && p.grounded && !p.falls, report());
}

if (process.env.SPILLWAY_WORLD) {
  const worlds = JSON.parse(readFileSync(process.env.SPILLWAY_WORLD, 'utf8'));
  let count = 0;
  for (const [seed, solids] of Object.entries(worlds)) {
    generate(+seed);
    const roofs = neighbourhood();
    for (const [i, run] of roofs.entries()) {
      if (!run.transfer) continue;
      const landing = roofs[i + 1];
      assert.ok(landing.quay);
      for (const lane of [-0.8, -0.4, 0, 0.4, 0.8]) {
        roundTrip(+seed, solids, run, landing, lane);
        count++;
      }
    }
  }
  assert.ok(count > 0);
  console.log(count, 'café stair round trips passed.');
} else console.log('Set SPILLWAY_WORLD to a populated worlds.json to run this check.');
