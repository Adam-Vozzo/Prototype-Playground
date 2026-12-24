// Build a portable, offline page with the exact seven library models embedded.
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const { build } = await import('vite');
  const [bundle] = await build({
    configFile: false,
    logLevel: 'silent',
    build: {
      write: false,
      lib: { entry: path.join(__dirname, 'preview.ts'), name: 'PacketLanding', formats: ['iife'] },
    },
  });
  const js = bundle.output.find((o) => o.type === 'chunk').code;
  for (const name of ['Vey', 'Rook', 'Sable', 'Marrow', 'Brine', 'Mirren', 'Wick']) {
    const pathToGLB = path.resolve(__dirname, '../../../src/prototypes/characters', name + '.glb');
    if (!js.includes(fs.readFileSync(pathToGLB).toString('base64'))) throw Error('Missing inline ' + name);
  }
  const html = fs.readFileSync(path.join(__dirname, 'viewer.html'), 'utf8');
  const folder = path.resolve(__dirname, '../../../characters.local/ring');
  fs.mkdirSync(folder, { recursive: true });
  for (const file of ['Packet-Landing.html', 'Vey.html'])
    fs.writeFileSync(
      path.join(folder, file),
      html
        .replace('<body>', file === 'Vey.html' ? '<body>' : '<body data-first="Marrow">')
        .replace('/* viewer */', () => js.replaceAll('</script', '<\\/script')),
    );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
