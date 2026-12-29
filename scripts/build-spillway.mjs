// node scripts/build-spillway.mjs — a single offline file, also used by the replay capture.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';

const result = await build({
  configFile: false,
  logLevel: 'warn',
  build: {
    write: false,
    target: 'es2022',
    lib: { entry: 'src/prototypes/spillway/index.ts', formats: ['iife'], name: 'Spillway' },
  },
});
const output = (Array.isArray(result) ? result[0] : result).output;
const js = output.find((file) => file.type === 'chunk' && file.isEntry).code;
const shell = await readFile('src/shell/shell.css', 'utf8');
const licenses = await Promise.all(
  ['three', 'lucide'].map((name) => readFile('node_modules/' + name + '/LICENSE', 'utf8')),
);
const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Spillway</title>
<style>
${shell.slice(0, shell.indexOf('/* ----------'))}
#course { position:fixed; inset:0 }
#course .sw-back { display:none }
</style></head><body>
<main id="course"></main>
<script>
${js.replace(/<\/script/gi, '<\\/script')}
const root=document.querySelector('#course');
try {
  Spillway.mount(root, {slug:'spillway',signal:new AbortController().signal});
} catch(error) {
  root.textContent='Spillway needs WebGL 2. Open the file in a browser with hardware acceleration enabled.';
  console.error(error);
}
</script>
<!--
${licenses.join('\n')}
-->
</body></html>`;
await mkdir('spillway.local', { recursive: true });
await writeFile('spillway.local/Spillway.html', html);
console.log('Built spillway.local/Spillway.html');
