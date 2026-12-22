// node scripts/build-meltagerie.mjs — one portable game with all assets inlined.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';

const result = await build({
  configFile: false,
  logLevel: 'warn',
  build: {
    write: false,
    target: 'es2022',
    lib: { entry: 'src/prototypes/meltagerie/index.ts', formats: ['iife'], name: 'Viscera' },
  },
});
const output = (Array.isArray(result) ? result[0] : result).output;
const script = output.find(file => file.type === 'chunk' && file.isEntry).code;
const shell = await readFile('src/shell/shell.css', 'utf8');
const licenses = await Promise.all([
  'node_modules/three/LICENSE', 'node_modules/lucide/LICENSE',
].map(file => readFile(file, 'utf8')));

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Viscera</title>
<style>
${shell}
</style>
</head>
<body>
<main class="host"><div class="host-stage"></div></main>
<script>
${script.replace(/<\/script/gi, '<\\/script')}
try {
  Viscera.mount(document.querySelector('.host-stage'), {slug:'meltagerie',signal:new AbortController().signal});
} catch (err) {
  document.querySelector('.host-stage').textContent = 'Viscera needs WebGL 2. Open this file in a browser with hardware acceleration enabled.';
  console.error(err);
}
</script>
<!--
${licenses.join('\n')}
-->
</body></html>`;
await mkdir('meltagerie.local', { recursive: true });
await writeFile('meltagerie.local/Viscera.html', html);
console.log('Built meltagerie.local/Viscera.html');
