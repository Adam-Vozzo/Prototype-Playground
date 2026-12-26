#!/usr/bin/env node
/**
 * Pictures of several rooms in one run, each from wherever you like. For what a player sees unposed there is album.mjs; this is for looking at a thing.
 *
 *   node tools/underloom/tour.mjs out/thrums shots.json --events row,truth,caught --size 960x540
 *
 * shots.json: [["name", "roll.office:ro-7", [x,y,z] or null, [x,y,z] or null, seconds, "code"], ...]
 * The door is optional. Camera and target are in the room's own metres; null for both is the game's camera behind the hero. `code` runs first, with g, T and w.
 * Writes <out>/<name>.jpg and <out>/sheet.jpg, two across. Keep shots of one door together: the room is only entered again when the door changes.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sheet } from './browser.mjs';

const [out, list, ...rest] = process.argv.slice(2);
if (!list) throw new Error('tour.mjs folder shots.json [--events a,b] [--size 960x540]');
const opt = Object.fromEntries(rest.flatMap((a, i) => (a.startsWith('--') ? [[a.slice(2), rest[i + 1]]] : []))),
  here = dirname(fileURLToPath(import.meta.url)),
  shots = JSON.parse(readFileSync(list, 'utf8')),
  size = opt.size ?? '960x540',
  run = join(resolve(out), 'tour.run.js');
mkdirSync(out, { recursive: true });
writeFileSync(
  run,
  `const w = g.world, out = {}, nap = () => new Promise((r) => setTimeout(r, 15));
const settle = async () => { const t0 = performance.now(); while (performance.now() - t0 < 9000) { g.run(1 / 60); w.work(20); if (w.idle) break; await nap(); } };
for (const e of ${JSON.stringify((opt.events ?? '').split(',').filter(Boolean))}) g.save.events['#' + e] = 1;
for (const s of ['running', 'catch', 'unpick']) g.player.stitches?.add?.(s);
let was = '';
for (const [name, where, cam, look, secs = 1, js] of ${JSON.stringify(shots)}) {
  if (where !== was) {
    const room = where.split(':')[0], t0 = performance.now();
    void g.go('world', where, { seconds: 0 });
    await nap();
    while ((g.moving || w.here?.id !== room) && performance.now() - t0 < 40000) { g.run(1 / 60); w.work(20); await nap(); }
    await settle(); g.run(0.6); await settle(); was = where;
  }
  g.run(secs);
  if (js) await new Function('g', 'T', 'w', 'return (async()=>{' + js + '})()')(g, T, w);
  if (cam) { g.camera.position.copy(w.here.p(...cam)); g.camera.lookAt(w.here.p(...look)); g.camera.updateMatrixWorld(); }
  g.draw(); g.draw();
  out[name] = g.renderer.domElement.toDataURL('image/jpeg', 0.86);
}
return 'TOUR' + JSON.stringify(out);
`,
);
const r = spawnSync(process.execPath, [join(here, 'shot.mjs'), '--room', shots[0][1].split(':')[0], '--script', run, '--size', size], { encoding: 'utf8', maxBuffer: 1 << 29 }),
  line = r.stdout.split('\n').find((l) => l.startsWith('TOUR'));
if (!line) throw new Error(r.stdout.slice(0, 1500) + r.stderr.slice(0, 1500));
const files = Object.entries(JSON.parse(line.slice(4))).map(([name, url]) => {
  const f = join(out, `${name}.jpg`);
  writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
  return f;
});
if (files.length > 1)
  writeFileSync(join(out, 'sheet.jpg'), await sheet(files, { type: 'jpg' }));
console.log(files.join('\n'));
