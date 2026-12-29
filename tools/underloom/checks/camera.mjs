// From the root, run "node tools/underloom/checks/camera.mjs before" on the
// reference checkout with these two scripts, then "... after" on the change.
// Optional --film, --motion (also keep consecutive frames) and --only=walk,reader.
// Keep out/camera/before.json across runs.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const [, , pass, ...args] = process.argv;
if (!['before', 'after'].includes(pass)) throw Error('Choose before or after');
const dir = 'out/camera', film = args.includes('--film') || args.includes('--motion'), query = new URLSearchParams({ pass });
if (args.includes('--motion')) query.set('motion', '1');
mkdirSync(dir, { recursive: true });
if (film) query.set('film', '1');
for (const arg of args) if (arg.startsWith('--only=')) query.set('only', arg.slice(7));
const file = dir + '/before.json';
if (pass === 'after') {
  const { out } = JSON.parse(readFileSync(file, 'utf8'));
  query.set('base', JSON.stringify(Object.fromEntries(out.map(r => [r.id, [r.pct, r.seconds, r.middle]]))));
}
const run = spawnSync(process.execPath, [
  'tools/underloom/shot.mjs', '--eyes', '--room', 'drifts.walk', '--size', '480x270',
  '--script', 'tools/underloom/checks/camera.js', '--query', query.toString(),
], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 64 * 1024 * 1024 });
if (run.error) throw run.error;
if (run.status !== 0) throw Error('Camera run failed with status ' + run.status);
const results = JSON.parse(run.stdout.split('\n').find(s => s.startsWith('{"out":')));
const { strips, misses, out, camera, field, failed } = results;
function picture(id, photo) {
  const path = dir + '/' + pass + '-' + id + '.jpg';
  writeFileSync(path, Buffer.from(photo.pop(), 'base64'));
  photo.push(path);
}
for (const [id, strip] of Object.entries(strips)) strip.forEach((photo, k) => picture(id + '-' + k, photo));
for (const [id, photo] of Object.entries(misses)) picture(id + '-miss', photo);
writeFileSync(dir + '/' + pass + '.json', JSON.stringify(results, null, 2));
console.table(out.map(r => ({
  room: r.id, frames: r.count, hidden: r.hidden, cropped: r.cropped, buried: r.buried,
  ...r.before && { 'before %': r.before[0], 'before s': r.before[1] },
  [pass + ' %']: r.pct, [pass + ' s']: r.seconds, nearest: r.closest, route: r.result,
})));
console.log({ camera, field, heldMouse: results.hand, combat: results.combat, moves: results.moves, maxFall: results.fall, failed });
const incomplete = out.some(r =>
  !r.count || r.closest > 2 || r.result === false ||
  (typeof r.result === 'string' && r.result && r.result !== 'won') ||
  (pass === 'after' && !r.before) ||
  (film && r.middle != null && strips[r.id]?.length !== 3)
);
const missed = results.combat.clipped || results.hand.turned || results.hand.clipped || out.some(r => r.hidden || r.cropped || r.buried);
if (!out.length || failed.length || incomplete || camera.max > 50 || (pass === 'after' && missed)) process.exitCode = 1;
