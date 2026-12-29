// Run after scripts/qa-spillway.mjs. Use the real checkpoint spawn and
// keyboard steering to cross the wall district in two different directions.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Runner, idle, step } from '../src/prototypes/spillway/runner.ts';
import { gates, generate, support, track, walls } from '../src/prototypes/spillway/course.ts';
import { neighbourhood } from '../src/prototypes/spillway/neighbourhood.ts';

function traverse(seed, scenery, wall, drop, hz) {
  const { lip, x, side, y } = wall;
  const p = new Runner(scenery);
  // Only the checkpoint index is selected. Runner chooses the actual spawn point.
  p.gate = gates.findLastIndex((d) => d < lip);
  p.reset();
  p.yaw = 0;

  // Distances along and across the street are measured from the takeoff.
  // Mirroring the controls lets the same decisions work on either bank.
  const across = () => side * (p.x - x) - 5;
  const gallery = neighbourhood().find((t) => t.d === lip - 3 && t.side === side && t.use === 'loggia');
  const bridge = scenery.find(
    (s) => s.d <= lip - 1.5 && s.d + s.depth > lip - 1.5 && s.width === 19 && s.height < 1,
  );
  const pump = support(x + 7.5 * side, lip + 6);
  const at = () =>
    `Seed ${seed}, ${hz} Hz, ${drop ? 'pump' : 'gallery'} at ${p.d.toFixed(2)} m, offset ${across().toFixed(2)} m`;
  assert.ok(bridge && gallery && pump?.step, at());

  let jumped = false,
    turned = false,
    high = false,
    crossed = false,
    landed = false;
  const end = wall.end + 11.5;
  let lastGrating = -Infinity;
  for (let frame = 0; frame < hz * 17 && p.d < end && !p.falls; frame++) {
    const u = across(),
      v = p.d - lip;
    const keys = idle();
    if (!turned) {
      // Jump sideways off the checkpoint roof and clear the outer jamb of
      // the shutter. Move diagonally back onto the top of the striped wall.
      keys.right = -side;
      if (u <= -2.7 && !jumped) keys.jump = jumped = true;
      if (u <= -8.73) turned = true;
    } else if (v < -2) {
      keys.forward = 1;
      if (v >= -13 && u < -6.39) keys.right = side;
      if (v > -7 && v < -3 && p.grounded && Math.abs(p.y - y - 5) < 0.01 && u > -7 && u < -5) high = true;
    } else if (!crossed) {
      keys.right = side;
      if (u > -4.5 && u < 13.5) {
        assert.ok(high && p.grounded && Math.abs(p.y - bridge.y) < 0.01, at());
        assert.ok(p.d >= bridge.d && p.d <= bridge.d + bridge.depth, at());
        lastGrating = u;
      }
      if (u >= (drop ? 2.1 : 16.6)) crossed = true;
    } else {
      keys.forward = 1;
      if (drop) {
        if (
          p.grounded &&
          support(p.x, p.d) === pump &&
          Math.abs(p.y - pump.y - pump.dy * (p.d - pump.start)) < 0.01
        )
          landed = true;
        if (p.grounded && p.d > pump.end - 1 && p.d <= pump.end) keys.jump = true;
      } else {
        // Follow the descending clerestory, then cut back across the garden.
        const h = gallery.y + gallery.dy * (p.d - gallery.d);
        if (u > 15 && v > 3 && v < 8 && p.grounded && p.y > h + 5.5) landed = true;
        if (v >= 10.2 && u >= 3.75) keys.right = -side;
      }
    }
    for (let tick = 0; tick < 1 / (hz * step); tick++) {
      p.tick(keys, () => {});
      keys.jump = false;
    }
  }
  assert.ok(high && crossed && landed, at());
  assert.ok(lastGrating > (drop ? 1.9 : 13.2), at());
  assert.ok(!p.falls && p.d >= end && p.grounded && support(p.x, p.d) === track(p.d), at());
}

const path = process.env.SPILLWAY_WORLD || 'spillway.local/inspection/worlds.json';
const worlds = Object.entries(JSON.parse(readFileSync(path, 'utf8')));
assert.ok(worlds.length, 'No scene collision shapes recorded');
let count = 0;
for (const [seed, scenery] of worlds) {
  generate(+seed);
  for (const w of walls) {
    for (const drop of [false, true]) for (const hz of [30, 60, 120]) traverse(seed, scenery, w, drop, hz);
    count++;
  }
}
assert.ok(count > 0, 'No gantries inspected');
console.log(
  `Gallery crossings and pump drops passed at ${count} gantries on ${worlds.length} populated courses.`,
);
