// Additional review angles of the exported asset in the live renderer.
const { chromium } = require('playwright-core');
const fs = require('node:fs');

(async () => {
  const { build } = await import('vite');
  const [bundle] = await build({
    configFile: false,
    logLevel: 'silent',
    build: {
      write: false,
      lib: { entry: 'src/prototypes/characters/study.ts', name: 'Viewer', formats: ['iife'] },
    },
  });
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    await page.addScriptTag({ content: bundle.output[0].code });
    const [extra] = await build({
      configFile: false,
      logLevel: 'silent',
      build: {write: false, lib: {entry: 'node_modules/three/build/three.module.js', name: 'Three', formats: ['iife']}},
    });
    await page.addScriptTag({ content: extra.output[0].code });
    const source = 'data:model/gltf-binary;base64,' + fs.readFileSync('src/prototypes/characters/Noa.glb').toString('base64');
    const shots = await page.evaluate(async (src) => {
      const { loadStudy } = Viewer;
      const study = await loadStudy('Noa', src);
      const renderer = new Three.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      const canvas = document.createElement('canvas');
      canvas.width = 1560;
      canvas.height = 1300;
      const ctx = canvas.getContext('2d');
      const output = {};
      for (const [i, views] of [
        [[0, -0.66, 0.17], [0, 0.66, -0.05], [0, -2.35, -0.22]],
        [[1.25, -1.23, 0.06], [2.5, 1.3, -0.14], [3.75, 2.5, 0.1]],
        [[6.25, -0.5, -0.39], [7.5, 0.82, 0.26], [8.75, 3.14, -0.29]],
      ].entries()) {
        for (const [j, [time, yaw, tilt]] of views.entries()) {
          study.animate(0, 0);
          study.animate(time, 1);
          const frame = (width, height, kind) => {
            renderer.setSize(width, height, false);
            study.draw(renderer, new DOMRect(0, 0, width, height), kind, yaw, tilt);
          };
          frame(520, 550, 'portrait');
          ctx.drawImage(renderer.domElement, j * 520, 0);
          frame(940, 940, 'raw');
          ctx.drawImage(renderer.domElement, 210, 230, 520, 480, j * 520, 550, 520, 480);
          // The clay view frames both soles including the part beyond the reference crop.
          frame(520, 920, 'clay');
          ctx.drawImage(renderer.domElement, 0, 650, 520, 270, j * 520, 1030, 520, 270);
        }
        output[i] = canvas.toDataURL().split(',')[1];
      }
      study.dispose();
      renderer.dispose();
      return output;
    }, source);
    for (const [key, png] of Object.entries(shots)) {
      fs.writeFileSync('characters.local/inputs/Noa/Noa-inspect' + key + '.png', Buffer.from(png, 'base64'));
    }
  } finally {
    await browser.close();
  }
})();
