/**
 * Follows the Thread of Fate over the plan, without a game: from the first arrival in the town, always to the goal it names, until nothing
 * is left to do. Says the order, the doors and the time, and fails if the thread ever has nothing to say before the end, turns to another
 * goal on the way, or stops short of the last.
 *
 *   node tools/underloom/plan/fate.mjs [--rooms]      with every door on the way
 */
import { stages } from './fate-stages.mjs';

const faults = [],
  mins = (s) => (s / 60).toFixed(1);
let total = 0;
for (const { goal, doors, secs, others } of stages(faults)) {
  total += secs;
  console.log(`${goal.id.padEnd(10)} ${goal.room.padEnd(22)} ${String(doors.length).padStart(2)} doors ${mins(secs).padStart(5)} min   ${others.length ? 'before ' + others.slice(0, 3).map((c) => `${c.goal.id} (${mins(c.secs)})`).join(', ') : ''}`);
  if (process.argv.includes('--rooms')) console.log('           ' + doors.join(' '));
}
console.log(`${(total / 3600).toFixed(1)} hours of road, as the plan reckons it`);
for (const f of faults) console.log('FAULT ' + f);
process.exitCode = faults.length ? 1 : 0;
