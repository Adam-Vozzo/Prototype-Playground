// node scripts/build-wildstride.mjs — portable game with embedded scenery and fonts.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';

const base = 'src/prototypes/wildstride/';
const result = await build({
  configFile: false,
  logLevel: 'warn',
  build: {
    target: 'es2022',
    write: false,
    lib: { entry: base + 'index.ts', formats: ['iife'], name: 'Wildstride' },
  },
});
const output = (Array.isArray(result) ? result[0] : result).output;
const js = output.find((file) => file.type === 'chunk' && file.isEntry).code;
const shell = await readFile('src/shell/shell.css', 'utf8');
const licenses = await Promise.all(
  [
    'node_modules/three/LICENSE',
    'node_modules/lucide/LICENSE',
    base + 'jersey-LICENSE.txt',
    base + 'nunito-LICENSE.txt',
  ].map((file) => readFile(file, 'utf8')),
);
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Wildstride · Birch Vale</title>
<style>${shell.split('/* ----------')[0]}</style>
</head>
<body>
<main id="game" data-standalone></main>
<script>
${js.replace(/<\/script/gi, '<\\/script')}
Wildstride.mount(document.getElementById('game'),{slug:'wildstride',signal:new AbortController().signal});
</script>
<!--
${licenses.join('\n')}
-->
</body>
</html>`;
await mkdir('wildstride.local', { recursive: true });
await writeFile('wildstride.local/Wildstride.html', html);
console.log('Built wildstride.local/Wildstride.html');
