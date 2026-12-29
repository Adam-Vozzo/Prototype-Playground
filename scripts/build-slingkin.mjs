// node scripts/build-slingkin.mjs — package the full game for offline play.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';

const root = 'src/prototypes/slingkin/';
const output = await build({
  configFile: false,
  logLevel: 'warn',
  build: { write: false, target: 'es2022', lib: { entry: root + 'index.ts', formats: ['iife'], name: 'Slingkin' } },
});
const script = (Array.isArray(output) ? output[0] : output).output.find(entry => entry.type === 'chunk' && entry.isEntry).code;
const base = (await readFile('src/shell/shell.css', 'utf8')).split('/* ----------')[0];
const licenses = await Promise.all([root + 'jersey-LICENSE.txt', 'node_modules/lucide/LICENSE']
  .map(path => readFile(path, 'utf8')));
await mkdir('slingkin.local', { recursive: true });
await writeFile('slingkin.local/Slingkin.html', `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Slingkin</title>
<style>${base}</style></head>
<body><main id="app" data-standalone></main>
<script>
${script.replace(/<\/script/gi, '<\\/script')}
Slingkin.mount(document.getElementById('app'), {slug:'slingkin',signal:new AbortController().signal});
</script>
<!-- ${licenses.join('\n')} -->
</body></html>`);
console.log('Built slingkin.local/Slingkin.html');
