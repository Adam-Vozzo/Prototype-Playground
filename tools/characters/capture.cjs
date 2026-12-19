const { chromium } = require('playwright-core');
const fs = require('node:fs');
const path = require('node:path');

async function capture(page, names, dest, folder, full = false) {
  const { build } = await import('vite');
  const [bundle] = await build({
    configFile: false,
    logLevel: 'silent',
    build: { write: false, lib: { entry: 'tools/characters/capture.ts', name: 'Study', formats: ['iife'] } },
  });
  await page.addScriptTag({ content: bundle.output[0].code });
  const encode = (file, type) => 'data:' + type + ';base64,' + fs.readFileSync(file).toString('base64');
  for (const name of names) {
    const images = await page.evaluate(
      (args) => Study.capture(...args),
      [
        name,
        encode('src/prototypes/characters/' + name + '.glb', 'model/gltf-binary'),
        encode(path.join(folder, name, 'reference.png'), 'image/png'),
        full,
        require('./details.cjs')[name],
      ],
    );
    for (const [key, bytes] of Object.entries(images))
      if (full || key === 'model' || key === 'sheet' || key === 'angles') fs.writeFileSync(path.join(dest, name + '-' + key + '.png'), Buffer.from(bytes, 'base64'));
  }
}
module.exports = capture;

if (require.main === module) {
  const name = process.argv[2];
  if (!Object.hasOwn(require('./details.cjs'), name)) throw Error('Specify a character from details.cjs.');
  const folder = 'characters.local/inputs';
  const out = process.argv[3] || path.join(folder, name);
  fs.mkdirSync(out, { recursive: true });
  (async () => {
    const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
    try {
      const page = await browser.newPage();
      page.on('pageerror', console.error);
      page.on('console', (m) => { if (m.type() === 'error') console.error(m.text()); });
      await capture(page, [name], out, folder, true);
      console.log('Saved', name, 'review in', out);
    } finally {
      await browser.close();
    }
  })();
}
