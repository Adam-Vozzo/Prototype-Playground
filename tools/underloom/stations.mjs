#!/usr/bin/env node
/**
 * A walk in pictures: the hero stands where a score says and looks where it says, seen by the game's own camera. One sheet, three across, numbered.
 *
 *   node tools/underloom/stations.mjs out.jpg "thrums.tollroad@17.3,0.2,-16>8,8,4@-16,4.8,-4>40,12,0;harness.vergers@-20,0.2,-6.7>0,4,-5"
 *
 * Points are the room's own: x east, y up, z south, 0 0 0 in the middle of its floor. Put the hero 0.2 above what they stand on.
 * For four unposed pictures from the doors use album.mjs; this is for the places a score names. A minute, and the wait for a browser.
 * The Heap shows its waking scene whatever one asks for: play that one.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [out, walk] = process.argv.slice(2),
  here = dirname(fileURLToPath(import.meta.url));
if (!walk) {
  console.log('node tools/underloom/stations.mjs out.jpg "room@x,y,z>x,y,z@...;room@..."');
  process.exit(1);
}
const run = spawn(process.execPath, [join(here, 'shot.mjs'), '--room', walk.split('@')[0], '--script', join(here, 'stations.js'), '--size', '960x540', '--query', 'walk=' + walk], { stdio: ['ignore', 'pipe', 'inherit'] });
let said = '';
run.stdout.on('data', (d) => (said += d));
run.on('close', () => {
  const sheet = /SHEET data:image\/jpeg;base64,([A-Za-z0-9+/=]+)/.exec(said);
  if (sheet) writeFileSync(out, Buffer.from(sheet[1], 'base64'));
  console.log(sheet ? out : said.slice(-1500));
  process.exit(sheet ? 0 : 1);
});
