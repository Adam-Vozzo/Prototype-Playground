// node scripts/build-critter-shift.mjs — create a single, fully offline game.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';

const source = 'src/prototypes/critter-shift/';
const result = await build({
  configFile: false,
  logLevel: 'warn',
  build: {
    write: false,
    target: 'es2022',
    lib: { entry: source + 'index.ts', formats: ['iife'], name: 'CritterShift' },
  },
});
const assets = (Array.isArray(result) ? result[0] : result).output;
const script = assets.find(item => item.type === 'chunk' && item.isEntry).code;
const shell = await readFile('src/shell/shell.css', 'utf8');
const licenses = await Promise.all([
  'node_modules/lucide/LICENSE', source + 'jersey-LICENSE.txt', source + 'nunito-LICENSE.txt',
].map(file => readFile(file, 'utf8')));
const page = (title, setup = '', start = '') => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${title}</title>
<style>${shell.split('/* ----------')[0]}</style>
</head>
<body>
<main id="game" data-standalone></main>
<script>
(() => {
${setup}
${script.replace(/<\/script/gi, '<\\/script')}
CritterShift.mount(document.getElementById('game'), {slug:'critter-shift',signal:new AbortController().signal});
${start}
})();
</script>
<!--
${licenses.join('\n')}
-->
</body>
</html>`;
await mkdir('critter-shift.local', { recursive: true });
await writeFile('critter-shift.local/Critter-Shift.html', page('Critter Shift'));
console.log('Built critter-shift.local/Critter-Shift.html');

if (process.argv.includes('--tour')) {
  // Slide left for Spriggle's tenth form, then up to cross to Aurora Peak.
  // This save lives entirely inside the page and resets on reload.
  const { openJournal, travel } = await import('../src/prototypes/critter-shift/journal.ts');
  const { milestones, zones } = await import('../src/prototypes/critter-shift/scoring.ts');
  const journal = openJournal(7, () => null);
  journal.cleared = 4;
  travel(journal, 5, 7);
  journal.xp = { 2: milestones(2)[8] - 1, 4: 875, 8: 476, 16: 218, 32: 117, 64: 53, 128:21, 256:8, 512:3 };
  journal.sightings = { ...journal.xp };
  journal.run.board = [4,0,16,0, 2,0,2,8, 0,8,0,16, 32,4,64,0];
  journal.run.lights = [6,9];
  journal.run.turns = 398;
  journal.best = journal.run.score = zones[4].goal - 35_000;
  const setup = `let data = ${JSON.stringify(JSON.stringify(journal))};
const localStorage = { getItem() { return data; }, setItem(key, value) { data = value; } };`;
  const tour = page('Critter Shift · Zone tour', setup, 'document.querySelector(".cs-start").click();');
  await writeFile('critter-shift.local/Critter-Shift-Tour.html', tour);
  console.log('Built critter-shift.local/Critter-Shift-Tour.html');
}
