import { takeoff, yardInput } from './test-spillway.mjs';
// Node 24. Run after scripts/qa-spillway.mjs has captured the populated
// courses. SPILLWAY_WORLD can point at another dump of actual view.solids.
// --generated checks the bare deck geometry of every style without scenery.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Runner, idle, step } from '../src/prototypes/spillway/runner.ts';
import {
  center,
  destinations,
  districts,
  yards,
  finale,
  finish,
  forks,
  generate,
  gates,
  hasIntake,
  height,
  hurdles,
  layout,
  layouts,
  lips,
  shutters,
  shutterDepth,
  slabs,
  stations,
  support,
  track,
  walls,
} from '../src/prototypes/spillway/course.ts';
import { datum, neighbourhood } from '../src/prototypes/spillway/neighbourhood.ts';

// Survey sightlines along the playable wings. Distances and turns are
// relative to each district so the same input policy works on other seeds.
function survey(start, switchAtCourt) {
  const line = [],
    jumps = [],
    slots = shutters.filter((g) => forks.some(({ middle }) => g >= middle.start && g < middle.end));
  assert.equal(slots.length, forks.length, 'Each fork should have a shutter');
  function mark(d, offset = 0) {
    line.push({ d, x: datum(d).x + offset });
  }
  mark(0);
  const second = switchAtCourt ? -start : start;
  if (hasIntake) {
    mark(3);
    mark(14, start * 13);
    mark(29, start * 14);
    if (start < 0) jumps.push(22.3);
    // Cut across the whole building, through the space between columns.
    if (switchAtCourt) {
      mark(33, 12 * start);
      mark(36, 11 * start);
      mark(39.7, 7 * second);
      mark(44, 14 * second);
    }
    if (second < 0) jumps.push(55.3);
    mark(49, second * 14);
    mark(66, second * 14);
    mark(73, second * 3);
    mark(districts[0].end);
  }
  // Aim through the overlap of the staggered decks, then turn into the
  // shutter passage. The shortcut has a separate replay.
  for (const { entry, run, middle, back, exit } of forks) {
    mark(entry.start + 1);
    line.push({ d: entry.end, x: (center(entry, entry.end) + run.x) / 2 });
    mark(run.end);
    mark(middle.end);
    line.push({ d: back.end, x: (center(back, back.end) + exit.x) / 2 });
    mark(exit.end - 2);
  }
  for (const { ramp, floor, turn, returnRun, exit } of stations) {
    mark(ramp.start + 1);
    mark(floor.start);
    mark(turn.start);
    jumps.push(takeoff(turn));
    mark(turn.end);
    mark(returnRun.start);
    mark(exit.start);
    mark(exit.end - 2);
  }
  for (const { kind, start: d, end, side } of districts) {
    if (kind === 'intake') continue;
    const bend = track(d + 0.5).end;
    const target = (distance, offset) => mark(distance, offset * side);
    // Follow the outer loggias and gardens, with transverse hops
    // to catch the elevated atrium and roofs as the street bends away.
    if (kind === 'arcade') {
      target(d + 1, -3);
      target(d + 9, -16);
      target(bend, -16);
      target(bend + 8, -14);
      jumps.push(bend + 9.3);
      target(bend + 15, -13);
      target(end - 10, -11);
      // Stay on the garden until its diagonal edge meets the return roof.
      target(end - 4.2, -8.7);
      target(end - 2, -3);
    }
    if (kind === 'wall') {
      const w = walls.find((w) => w.lip > d);
      target(d, 3);
      target(d + 6, 12);
      target(d + 13, 16);
      target(w.lip - 4, 18);
      target(w.lip + 9, 18);
      target(w.end + 1, 13);
      target(w.end + 7, 10);
      target(w.end + 12, 3);
      target(end - 1, 0);
    }
    if (kind === 'atrium') {
      jumps.push(d + 1);
      target(d + 0.5, -3);
      target(d + 12, -15);
      target(bend, -16);
      target(bend + 20, -16);
      jumps.push(bend + 20.3);
      target(bend + 26, -14);
      target(end - 10, -13);
      target(end - 2, -3);
    }
    if (kind === 'roofs') {
      jumps.push(d + 1.7);
      target(d + 2, 4);
      target(d + 8, 13);
      target(bend - 6, 14);
      jumps.push(bend - 4.6);
      target(bend + 1, 14);
      target(end - 9, 14);
      target(end - 2, 3);
    }
    if (kind === 'outfall') {
      // Only the original spillway has outer gardens all the way to the
      // sea. Leave the previous wing, then follow the actual final roofs.
      if (finale !== 'spillway') {
        for (const s of slabs) {
          if (s.start < d || s.step) continue;
          mark(s.start);
          if (s.end < finish) mark(s.end);
          if (lips.includes(s)) jumps.push(takeoff(s));
        }
        if (finale === 'garden') {
          const vault = hurdles.find((h) => h.start >= d);
          assert.ok(vault);
          if (start > 0) jumps.push(vault.start - 1.9);
          else {
            // The wide outer lane should skirt the nursery without climbing.
            target(vault.start - 2.5, 5.5);
            target(vault.end + 1.25, 5.5);
          }
        }
        slots.push(...shutters.filter((g) => g >= d));
        mark(finish);
        continue;
      }
      mark(d, 4 * start);
      mark(d + 5, 13 * start);
      mark(d + 12, 15 * start);
      mark(d + 34, 15 * start);
      // A sharp east turn puts the rising garden beyond a normal step.
      if (start > 0 && track(d + 1).dx > 0.35) jumps.push(d + 2.3);
      if (start > 0) jumps.push(d + 35.3);
      mark(d + 44, 14 * start);
      mark(d + 57, 12 * start);
      mark(d + 63, 5 * start);
      mark(finish, 0);
    }
  }
  line.sort((a, b) => a.d - b.d);
  function aim(d) {
    const n = line.findIndex((p) => p.d > d);
    if (n < 0) return line.at(-1).x;
    const a = line[n - 1],
      b = line[n];
    return a.x + ((d - a.d) / (b.d - a.d)) * (b.x - a.x);
  }
  return { aim, jumps, second, slots };
}

function traverse(seed, solids, roofs, start, cross) {
  const p = new Runner(solids);
  const { aim, jumps, second, slots } = survey(start, cross);
  const end = districts.at(-1),
    apron = track(finish);
  assert.equal(end.kind, 'outfall');
  const coast = new Set(slabs.filter((s) => s.start >= end.start && s !== apron && !s.step));
  const visited = new Set(),
    ducked = new Set(),
    districtsReached = new Set();
  const hz = 30;
  let prev = -1,
    issued = 0,
    tookOff = 0,
    climbs = 0;
  // Hold W and steer by up to 7.2 degrees per frame on the wings. In a
  // yard face the street for the A/D crossings. Use ordinary movement inputs.
  for (let frame = 0; frame < hz * 165 && !p.finished && !p.falls; frame++) {
    const d = p.d;
    const ahead = 1.8;
    const yard = yards.find((y) => d >= y.first.start && d < y.last.end);
    if (yard) p.yaw = 0;
    else p.yaw += Math.max(-0.125, Math.min(0.125, Math.atan2(aim(d + ahead) - p.x, ahead) - p.yaw));
    // Get past the loading dock before turning out towards the next wing.
    const keys = yard
      ? yardInput(yard, p.x, d, prev, d < yard.last.start + 8 ? yard.last.x : aim(yard.last.end))
      : {
          ...idle(),
          forward: 1,
          slide: slots.some((g) => d >= g - 3 && d <= g + shutterDepth),
          jump: jumps.some((j) => prev < j && d >= j),
          held: jumps.some((j) => d >= j && d < j + 3),
        };
    prev = d;
    if (keys.jump) issued++;
    for (let i = 0; i < 1 / (hz * step); i++) {
      p.tick(keys, (event) => {
        if (event === 'jump') tookOff++;
        if (event === 'mantle' && p.d >= end.start) climbs++;
      });
      keys.jump = false;
      if (p.sliding) for (const g of slots) if (p.d > g && p.d < g + shutterDepth) ducked.add(g);
    }
    if (!p.grounded) continue;
    if (finale !== 'spillway' && p.d >= end.start && p.d < apron.start) {
      const slab = support(p.x, p.d);
      if (coast.has(slab) && Math.abs(p.y - height(slab, p.d)) < 0.01) {
        coast.delete(slab);
        districtsReached.add(end);
      }
    }
    for (const roof of roofs) {
      const f = p.d - roof.d;
      if (f < 0 || f > roof.depth) continue;
      if (Math.abs(roof.x + roof.dx * f - p.x) >= roof.width / 2) continue;
      // The actual stair treads rise by up to 194 mm from their grade.
      if (Math.abs(roof.y + roof.dy * f - p.y) > (roof.use === 'steps' ? 0.2 : 0.01)) continue;
      if (Math.abs(p.x - datum(p.d).x) < 10) continue;
      visited.add(roof);
      districtsReached.add(districts.find((z) => p.d >= z.start && p.d < z.end));
    }
  }
  const at = `${layout} seed ${seed} to ${finale}, ${start > 0 ? 'east' : 'west'}${cross ? ' crossover' : ''} at ${p.d.toFixed(2)} m, x ${p.x.toFixed(2)}`;
  assert.ok(p.finished && !p.falls && p.d >= finish, at);
  assert.equal(p.gate, gates.length - 1, at);
  assert.equal(issued, jumps.length + yards.length * 2, at);
  assert.equal(tookOff, jumps.length + yards.length * 2, at);
  assert.equal(climbs, finale === 'garden' && start > 0 ? 1 : 0, at);
  assert.deepEqual(ducked, new Set(slots), at);
  if (finale !== 'spillway') assert.equal(coast.size, 0, at + ' missed a coastal roof');
  if (hasIntake) {
    assert.ok(
      [...visited].some((t) => t.d < 35 && t.use === 'loggia' && t.side === start),
      at,
    );
    assert.ok(
      [...visited].some((t) => t.d >= 43 && t.d < 60 && t.side === second),
      at,
    );
  }
  for (const z of districts) assert.ok(districtsReached.has(z), at + ' missed the ' + z.kind + ' wing');
  return visited.size;
}

let count = 0,
  min = Infinity,
  crossovers = 0;
const endings = new Set();
function check(seed, style, scenery) {
  generate(seed, style);
  endings.add(finale);
  // Count the obstacles independently of the steering survey. Accidentally
  // omitting a crossing must fail even if the easier route still finishes.
  const end = districts.at(-1).start;
  const gapCount = lips.filter((s) => s.start >= end).length;
  const gateCount = shutters.filter((d) => d >= end).length;
  assert.equal(gapCount, { spillway: 1, locks: 3, pier: 0, garden: 1 }[finale]);
  assert.equal(gateCount, Number(finale === 'pier' || finale === 'spillway'));
  const roofs = neighbourhood();
  // The bare layout uses the inclined surface of a flight. Populated runs
  // exercise each individual tread and the surrounding posts and shutters.
  const solids = scenery ?? roofs.map((t) => ({ ...t, height: 0.53 }));
  for (const first of [-1, 1])
    for (const change of hasIntake ? [false, true] : [false]) {
      min = Math.min(min, traverse(seed, solids, roofs, first, change));
      if (change) crossovers++;
    }
  count++;
}
const bare = process.argv.includes('--generated');
if (bare) {
  for (const style of layouts) for (let seed = 1; seed <= 256; seed++) check(seed, style);
  assert.deepEqual(endings, new Set(Object.keys(destinations)));
} else {
  const path = process.env.SPILLWAY_WORLD || 'spillway.local/inspection/worlds.json';
  const worlds = Object.entries(JSON.parse(readFileSync(path, 'utf8')));
  assert.ok(worlds.length, 'No scene collision shapes recorded');
  for (const [id, scenery] of worlds) {
    assert.ok(Array.isArray(scenery) && scenery.length, `No scenery for seed ${id}`);
    check(+id, 'City', scenery);
  }
}
console.log(
  `Both outer routes finished on ${count} ${bare ? 'generated' : 'populated'} courses with ${crossovers} intake crossovers and ${endings.size} endings. Each run used at least ${min} side roofs.`,
);
