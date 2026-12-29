// Node >=22.18. SPILLWAY_WORLD can point at the populated QA worlds.json.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { Runner, idle, step, tune } from '../src/prototypes/spillway/runner.ts';
import {
  gates,
  generate,
  hasIntake,
  layout,
  layouts,
  shutters,
  shutterDepth,
} from '../src/prototypes/spillway/course.ts';
import { neighbourhood } from '../src/prototypes/spillway/neighbourhood.ts';

// From rest, pass the tree on the right and tuck down the first ramp.
// Hop before the lip, spring off the first landing, then stay low through
// the shutter and launch across the second gap from well behind its edge.
export function speedControls(d, previousD) {
  const takeoffs = [17, 28.6, 58];
  return {
    forward: 1,
    right: d >= 4 && d < 8.5 ? 1 : 0,
    slide: d >= 8.8 && d < 83,
    jump: takeoffs.some((launch) => previousD < launch && d >= launch),
    held: takeoffs.some((launch) => d >= launch && d < launch + 1.5),
  };
}

function opening(seed, solids, hz) {
  const p = new Runner(solids);
  let last = -1,
    peak = 0,
    pulses = 0,
    slot = false;
  const jumps = [],
    distances = [];
  for (let frame = 0; frame < hz * 12 && p.gate < 2 && !p.falls; frame++) {
    const keys = speedControls(p.d, last);
    last = p.d;
    for (let i = 0; i < 1 / (step * hz); i++) {
      p.tick(keys, (event) => {
        if (event === 'jump') {
          jumps.push(p.d);
          if (p.rebound === 1) pulses++;
        }
        if (event === 'land') distances.push(p.d - jumps.at(-1));
      });
      keys.jump = false;
      if (p.d > shutters[0] && p.d < shutters[0] + shutterDepth && p.sliding) slot = true;
      peak = Math.max(peak, p.speed);
    }
  }
  const at = `Seed ${seed} at ${hz} Hz, reached ${p.d.toFixed(2)} m`;
  assert.ok(p.gate === 2 && !p.falls && slot && p.time < 7, at);
  assert.equal(pulses, 1, at);
  assert.equal(distances.length, 3, at);
  assert.ok(distances[2] > 20 && peak >= 18 && Math.abs(peak - tune.max) < 1e-6, at);
  assert.equal(p.rebound, 0);
  return { time: p.time, peak, flight: distances[2] };
}

// A level roof outside the course isolates contact timing from downhill gain.
function roof(extra = []) {
  const p = new Runner([{ x: 64, d: -30, width: 60, depth: 130, height: 2, y: 0 }, ...extra]);
  p.x = 64;
  return p;
}

function flat(tap = -1, slide = false, hold = false) {
  const p = roof();
  let landed, launch;
  for (let i = 0; i < 180 && !launch; i++) {
    const keys = {
      ...idle(),
      forward: 1,
      jump: i === 60 || i === tap,
      held: hold && i >= 60,
      slide: slide && i > 60,
    };
    p.tick(keys, (e) => {
      if (e === 'land') landed = i;
      if (e === 'jump' && landed) launch = { speed: p.speed, lift: p.vy, pulse: p.rebound };
    });
  }
  return { p, landed, launch };
}

function timing() {
  const { landed } = flat();
  const edge = Math.round(tune.reboundWindow / step);
  const early = flat(landed - edge),
    late = flat(landed + edge);
  for (const { launch } of [early, late]) {
    assert.equal(launch.pulse, 1);
    assert.ok(launch.speed > tune.run + 2);
  }
  // An early tap can still fit the ordinary jump buffer without earning speed.
  for (const tick of [landed - edge - 1, landed + edge + 1]) {
    const { launch } = flat(tick);
    assert.equal(launch.pulse, 0);
    assert.ok(launch.speed <= tune.run + 0.01);
  }
  const low = flat(landed, true),
    auto = flat(-1, true, true);
  assert.equal(auto.launch.pulse, 0);
  assert.ok(low.launch.speed > auto.launch.speed + 3 && low.launch.lift < early.launch.lift);
  assert.ok(low.launch.speed > early.launch.speed);
  assert.equal(low.p.rebound, 1);
  low.p.reset(true);
  assert.equal(low.p.rebound, 0);
}

function kick(away) {
  const p = roof([{ x: 63.2, d: -3, width: 1, depth: 78, height: 12, y: 10 }]);
  let lateral = 0;
  for (let i = 0; i < 140; i++) {
    const keys = { ...idle(), forward: 1, right: i === 90 ? away : 0, jump: i === 60 || i === 90 };
    p.tick(keys, (e) => {
      if (e === 'kick') lateral = p.vx;
    });
    assert.ok(p.speed <= tune.max + 1e-6);
  }
  assert.ok(lateral > 5 && p.d > 9);
  return p.x;
}

function turn(angle, tucked) {
  const p = roof();
  Object.assign(p, { y: 1, vd: tune.max, vy: 4, grounded: false, yaw: angle });
  for (let i = 0; i < 30; i++) p.tick({ ...idle(), forward: 1, slide: tucked }, () => {});
  return p;
}

// From the roofs checkpoint, cut outward across the garden to the three
// chevrons. On long, shallow decks rebound while tucked, before sliding
// friction slows the run. On steeper ones release slide to avoid overshoot.
function transfer(garden, roof, court, solids, hz, seed) {
  const p = new Runner(solids);
  const lip = garden.d + garden.depth,
    edge = roof.d + roof.depth;
  const line = roof.x + roof.side * (roof.width / 2 - 3.36);
  p.gate = gates.findLastIndex((d) => d < lip);
  p.reset();
  let previous = -1,
    hopped = false,
    launch = 0;
  for (let frame = 0; frame < hz * 9 && !p.falls; frame++) {
    const d = p.d;
    const target =
      d < lip - 5
        ? (line - p.x) / (lip - 4 - d)
        : d < edge
          ? (line - p.x) / 3
          : (court.x + court.dx * Math.max(3.6, d - court.d + 2) - p.x) / Math.max(2, court.d + 3.6 - d);
    const turn = 3.2 / hz;
    p.yaw += Math.max(-turn, Math.min(turn, Math.atan(target) - p.yaw));
    // Estimate the low hop's range relative to the downhill deck. Leave
    // a frame plus the rebound window to prepare for the crossing.
    const boost = Math.min(tune.max, p.speed + 3.1);
    const air = (2 * (tune.lowTakeoff - roof.dy * boost)) / tune.gravity;
    const spring =
      !hopped &&
      p.grounded &&
      d > roof.d &&
      p.speed < 14.5 &&
      edge - d > boost * (air + tune.reboundWindow + 1 / 30) &&
      roof.dy > -0.15;
    if (spring) hopped = true;
    const cross = previous < edge && d >= edge;
    const jump = (previous < lip - 0.55 && d >= lip - 0.55) || spring || cross;
    // Release slide on the transfer to use the higher standing jump arc.
    const keys = {
      ...idle(),
      forward: 1,
      jump,
      held: jump || d > edge,
      slide: d > lip - 9.5 && d < edge && p.speed < 15.6,
    };
    previous = d;
    for (let tick = 0; tick < 1 / (step * hz); tick++) {
      p.tick(keys, (e) => {
        if (e === 'jump' && p.d >= edge) launch = p.speed;
      });
      keys.jump = false;
    }
    const along = p.d - court.d;
    if (
      p.grounded &&
      along >= 0.1 &&
      along < court.depth &&
      launch > tune.run &&
      Math.abs(p.x - court.x - court.dx * along) < court.width * 0.5 &&
      Math.abs(p.y - court.y - court.dy * along) < 0.01
    )
      return;
  }
  assert.fail(
    `${layout} ${seed} at ${hz} Hz, transfer from ${edge.toFixed(1)} m at ${launch.toFixed(2)} m/s missed court`,
  );
}

function transfers(seed, style, hz, solids) {
  generate(seed, style);
  const roofs = neighbourhood();
  let count = 0;
  for (const [i, roof] of roofs.entries()) {
    if (!roof.transfer) continue;
    const trio = roofs.slice(i - 1, i + 2);
    // Without a rendered scene isolate the three adjacent decks to test
    // generated geometry. Populated runs use the exact captured colliders.
    transfer(...trio, solids ?? trio.map((t) => ({ ...t, height: 0.53 })), hz, seed);
    count++;
  }
  return count;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  timing();
  assert.ok(kick(1) > kick(0) + 1.25);
  const carve = turn(0.6, true);
  assert.ok(carve.vx > 6 && carve.speed > turn(0.6, false).speed + 1);
  assert.ok(turn(Math.PI, true).speed < tune.run);
  const worlds = process.env.SPILLWAY_WORLD
    ? JSON.parse(readFileSync(process.env.SPILLWAY_WORLD, 'utf8'))
    : { 1: [] };
  const results = [];
  let bare = 0,
    populated = 0;
  for (const style of layouts)
    for (let seed = 1; seed <= 256; seed++) for (const hz of [30, 60, 120]) bare += transfers(seed, style, hz);
  for (const [id, solids] of Object.entries(worlds)) {
    generate(+id);
    for (const hz of [30, 60, 120]) {
      if (hasIntake) results.push(opening(+id, solids, hz));
      if (solids.length) populated += transfers(+id, 'City', hz, solids);
    }
  }
  // Standalone subsets can omit the intake. Keep its timed replay as a
  // separate reference fixture, without substituting for the selected roofs.
  if (!results.length) {
    generate(1);
    assert.ok(hasIntake);
    for (const hz of [30, 60, 120]) results.push(opening(1, [], hz));
  }
  assert.ok(bare > 0);
  console.log(`Cleared ${bare} generated roof transfers and ${populated} with scenery.`);
  const { time, peak, flight } = results[0];
  console.log(
    `Rebounds, low hops, aimed kicks and air steering passed. ${results.length} fast openings, first in ${time.toFixed(2)} s, ${(peak * 3.6).toFixed(1)} km/h peak, ${flight.toFixed(2)} m jump.`,
  );
}
