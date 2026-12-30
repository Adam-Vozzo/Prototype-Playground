import { build } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const result = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'warn',
  build: {
    write: false,
    target: 'es2022',
    lib: { entry: 'src/prototypes/sleepwalk-fm/index.ts', formats: ['iife'], name: 'Sleepwalk' },
  },
});
const js = (Array.isArray(result) ? result[0] : result).output.find((o) => o.type === 'chunk').code;
const licenses = await Promise.all(
  [
    'node_modules/three/LICENSE',
    'node_modules/lucide/LICENSE',
    'src/prototypes/sleepwalk-fm/font-license.txt',
  ].map((path) => readFile(path, 'utf8')),
);
const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Sleepwalk FM</title>
<style>body{margin:0;background:#201039}main{position:fixed;inset:0;overflow:hidden}</style></head>
<body><main></main><script>
${js.replaceAll('</script', '<\\/script')}
Sleepwalk.mount(document.querySelector('main'),{slug:'sleepwalk-fm', signal:new AbortController().signal});
</script>
<!--
${licenses.join('\n')}
-->
</body></html>`;
await mkdir('sleepwalk-fm.local', { recursive: true });
await writeFile('sleepwalk-fm.local/Sleepwalk-FM.html', html);
console.log('Built sleepwalk-fm.local/Sleepwalk-FM.html');
