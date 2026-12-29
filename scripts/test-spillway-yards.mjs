// Node >=22.18. SPILLWAY_WORLD may point to qa-spillway's populated City worlds.json.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { generate, layouts, yards, gates } from '../src/prototypes/spillway/course.ts';
import { planYard } from '../src/prototypes/spillway/service.ts';
import { Runner, idle, step, tune } from '../src/prototypes/spillway/runner.ts';

// From a standing start in the middle of the street, hold forward and
// steer with the camera. Re-aim only once per input frame. Both loading
// steps should be reachable with running jumps, without losing time to a climb.
export function high(yard, solids, hz, seed, style) {
  const { first, last, side, portal, late } = yard;
  const { port, back, ramp, seam, beyond, buildings } = planYard(yard);
  const [entry, exit] = buildings.filter((b) => b.kind === 'loading');
  const [roof, court] = buildings.filter((b) => b.kind === 'roof');
  const canopy = buildings.find((b) => b.kind === 'flyover');
  const gate = gates.indexOf(first.start + 3);
  assert.ok(gate > 0);
  const p = new Runner(solids);
  Object.assign(p, { d: first.start + 0.2, x: first.x, y: first.y, gate: gate - 1 });
  const end = last.end - first.start;
  const jumps = [portal - 1.9, back - 3.45, ramp - 0.21, seam - 0.27];
  const events = [];
  const emit = (e) =>
    events.push([e, ...[p.d - first.start, (p.x - first.x) * side, p.y - first.y].map((q) => +q.toFixed(2))]);
  const stops = [entry, canopy, roof, court];
  let next = 0,
    approach = 0,
    slowest = Infinity,
    street = false,
    prev = -1;
  for (let frame = 0; frame < hz * 13 && p.d < last.end && !p.falls; frame++) {
    const d = p.d - first.start,
      x = (p.x - first.x) * side;
    const aim = (u, v, min = 2) => Math.atan2((u - x) * side, Math.max(min, v - d));
    // Stay inside the canopy until the last half metre, turn diagonally
    // towards the first roof, then aim for the opening on the far bank.
    // Line up before launching so that turning drag cannot mask clipping
    // the edge or losing momentum to a pull-up.
    if (d < back - 0.2) p.yaw = aim(port, portal - 5, 1);
    else if (d < ramp - 0.5) p.yaw = aim(port + 1.88, ramp, 1);
    else if (d < roof.v) p.yaw = aim(late ? -0.55 : -2.2, roof.v + 0.43, 2.7);
    else if (d < court.end + 0.03) p.yaw = aim((exit.a + exit.b) / 2, beyond + 0.7);
    else p.yaw = aim(0, end - 1);
    const input = {
      ...idle(),
      forward: 1,
      jump: jumps.some((q) => prev < q && d >= q),
      held: jumps.some((q) => d >= q && d < q + 3.55),
    };
    prev = d;
    for (let j = 0; j < 1 / (hz * step); j++) {
      if (!approach && input.jump) approach = p.speed;
      p.tick(input, emit);
      if (approach && next === 0) slowest = Math.min(slowest, p.speed);
      input.jump = false;
      if (!p.grounded) continue;
      const v = p.d - first.start,
        u = (p.x - first.x) * side;
      const target = stops[next];
      if (
        target &&
        v > target.v &&
        v < target.end &&
        u > target.a &&
        u < target.b &&
        Math.abs(p.y - first.y - target.h) < 0.001
      )
        next++;
      if (v > exit.end && Math.abs(p.y - last.y) < 0.001) street = true;
    }
  }
  const report = JSON.stringify({
    style,
    seed,
    hz,
    late,
    events,
    next,
    approach,
    slowest,
    street,
    d: p.d - first.start,
    x: (p.x - first.x) * side,
    y: p.y - first.y,
  });
  assert.ok(p.d >= last.end && !p.falls && p.gate === gate, report);
  assert.ok(next === stops.length && street, report);
  assert.ok(approach >= tune.run - 0.01 && slowest >= approach - 0.01 && Number.isFinite(slowest), report);
  assert.ok(!events.some(([e]) => e === 'mantle'), report);
  assert.equal(events.filter(([e]) => e === 'jump').length, jumps.length, report);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const variants = new Set();
  function traverse(seed, style, solids) {
    generate(seed, style);
    assert.ok(yards.length >= 1 && yards.length <= 2, `${style} ${seed}, unexpected yard count`);
    for (const yard of yards) {
      variants.add(yard.late);
      for (const hz of [30, 60, 120]) high(yard, solids, hz, seed, style);
    }
    return yards.length * 3;
  }
  let bare = 0,
    populated = 0;
  for (const style of layouts) for (let seed = 1; seed <= 256; seed++) bare += traverse(seed, style, []);
  assert.deepEqual(variants, new Set([false, true]));
  if (process.env.SPILLWAY_WORLD) {
    const worlds = JSON.parse(readFileSync(process.env.SPILLWAY_WORLD, 'utf8'));
    for (const [seed, solids] of Object.entries(worlds)) populated += traverse(+seed, 'City', solids);
  }
  console.log(
    `Service yard high routes passed at 30, 60 and 120 Hz. ${bare} generated and ${populated} populated runs.`,
  );
}
