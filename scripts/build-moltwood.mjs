import { build } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const directory = 'moltwood.local';
const credits = [
  'Moltwood | Rye, the groves, the creatures and their animation are original pixel work for this game.',
  'Underleaf, Bracken and Wild Pursuit | Original score made with the Sound plugin. Effects produced at runtime in Web Audio.',
  'The field guide is available from Pause. All game data, fonts and sound are embedded in this file.',
];
const licenses = await Promise.all(['node_modules/lucide/LICENSE', 'src/prototypes/moltwood/jersey-LICENSE.txt',
  'src/prototypes/moltwood/nunito-LICENSE.txt'].map(file => readFile(file, 'utf8')));

const shell = `
:root{--dur-1:100ms;--dur-2:160ms;--dur-3:240ms;--ease-out:cubic-bezier(.2,0,0,1);--focus:#fff9bc}
*{box-sizing:border-box}body{margin:0;background:#263c40}main{position:fixed;inset:0;overflow:hidden}
[hidden],main .mw a[href="#/"]{display:none!important}
button,a{touch-action:manipulation}.icon{display:block;flex:none}
@media(prefers-reduced-motion:reduce){:root{--dur-1:0ms;--dur-2:0ms;--dur-3:0ms}}
`;
export async function bundle(mode) {
  const test = mode === 'test';
  const output = await build({
    configFile: false, publicDir: false, logLevel: 'warn',
    mode,
    build: {
      write: false, target: 'es2022', minify: 'oxc',
      lib: { entry: 'src/prototypes/moltwood/index.ts', formats: ['iife'], name: 'Moltwood' },
      rolldownOptions: { output: { codeSplitting: false } },
    },
  });
  const artifacts = (Array.isArray(output) ? output[0] : output).output;
  const code = artifacts.filter(a => a.type === 'chunk');
  if (code.length !== 1 || artifacts.some(a => a.type === 'asset')) throw Error('Moltwood must fit in one file.');
  const js = code[0].code.replaceAll('</script', '<\\/script');
  if ((js.match(/data:audio\//g)?.length ?? 0) < 3 || !js.includes('data:font/')) throw Error('Missing inlined sound or type.');
  if (test !== js.includes('Guardian patience')) throw Error('Tuning panel in wrong build.');
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#275943"><link rel="icon" href="data:,">
<title>Moltwood</title><style>${shell}</style></head>
<body><main></main><script>
${js}
Moltwood.mount(document.querySelector('main'),{slug:'moltwood',signal:new AbortController().signal});
</script><!--
${[...credits,...licenses].join('\n\n').replaceAll('-->', '—>')}
--></body></html>`;
  const filename = directory + (test ? '/studio/index.html' : mode === 'capture' ? '/capture.html' : '/Moltwood.html');
  await writeFile(filename, html);
  console.log('Built ' + filename + ' · ' + (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MiB');
}
await mkdir(directory + '/studio', { recursive: true });
if (process.argv.includes('--capture-only')) await bundle('capture');
else {
  if (!process.argv.includes('--studio-only')) await bundle('production');
  if (!process.argv.includes('--game-only')) await bundle('test');
}
