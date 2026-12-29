/**
 * Follows the Thread of Fate over the plan, without a game: from the first arrival in the town, always to the goal it names, until nothing
 * is left to do. Says the order, the doors and the time, and fails if the thread ever has nothing to say before the end, turns to another
 * goal on the way, or stops short of the last.
 *
 *   node tools/underloom/plan/fate.mjs [--rooms]      with every door on the way
 */
import { atlas, stages } from './fate-stages.mjs';
import { courses } from '../../../src/prototypes/underloom/fate/choose.ts';

const faults = [],
  mins = (s) => (s / 60).toFixed(1);
let total = 0;
const road = stages(faults);
for (const { goal, doors, secs, others } of road) {
  total += secs;
  console.log(`${goal.id.padEnd(10)} ${goal.room.padEnd(22)} ${String(doors.length).padStart(2)} doors ${mins(secs).padStart(5)} min   ${others.length ? 'before ' + others.slice(0, 3).map((c) => `${c.goal.id} (${mins(c.secs)})`).join(', ') : ''}`);
  if (process.argv.includes('--rooms')) console.log('           ' + doors.join(' '));
}
console.log(`${(total / 3600).toFixed(1)} hours of road, as the plan reckons it`);
// Old saves could have crossed the Sword-Arm with the Core alone.
const core = road.find((s) => s.goal.id === 'kite')?.legs[0];
if (!core) faults.push('the Old Kite is missing from the road');
else {
  const next = (room, open, expected, ...more) => {
    const held = new Set([...core.has, ...core.events, ...more]);
    const goal = courses(atlas, { room, has: (t) => held.has(t), open: (id) => open && id === 'kr-10' })[0]?.goal.id;
    if (goal !== expected) faults.push(`from ${room} with the arm ${open ? 'open' : 'shut'}: expected ${expected}, got ${goal}`);
  };
  next('roll.core', false, 'kite');
  next('crown.roost', false, 'bias', '#kite');
  next('crown.roost', false, 'finisher', '#kite', 'bias');
  next('crown.roost', true, 'finisher');
  next('crown.swordarm', false, 'finisher');
  next('reed.armfoot', false, 'finisher');
  next('reed.fell', false, 'end', '#finisher');
}
for (const f of faults) console.log('FAULT ' + f);
process.exitCode = faults.length ? 1 : 0;
