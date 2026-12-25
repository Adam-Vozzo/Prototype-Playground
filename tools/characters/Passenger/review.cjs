const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--no-sandbox'],
  });
  const p = await b.newPage({ viewport: { width: 1560, height: 960 } });
  p.on('pageerror', (e) => console.log(e));
  await p.goto('http://127.0.0.1:5173/src/prototypes/last-service/actor.ts');
  await p.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js');
    const { loadActor } = await import('/src/prototypes/last-service/actor.ts');
    const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.setSize(1560, 960);
    document.body.replaceChildren(r.domElement);
    document.body.style.margin = 0;
    const s = new T.Scene();
    const sun = new T.DirectionalLight(0xffeece, 1.96);
    sun.position.set(1, 3, -4);
    s.add(sun, new T.HemisphereLight(0xf8f2ff, 0xfadacb, 1.52));
    s.background = new T.Color(0x443f48);
    r.setScissorTest(true);
    const actors = await Promise.all(['civilian', 'traveller', 'guard'].map(loadActor));
    const clay = new T.MeshStandardMaterial({ color: 0xa79681, roughness: 1 });
    window.turn = (mode) => {
      s.overrideMaterial = mode === 'clay' ? clay : null;
      actors.forEach(({ root, pose }, i) => {
        s.add(root);
        for (let j = 0; j < 6; j++) {
          const a = j * Math.PI * 0.4,
            h = j === 5 ? 0.45 : 1;
          const y = j === 5 ? [1.38, 1.26, 1.22][i] : 0.9;
          const c = new T.OrthographicCamera(-h * 0.8125, h * 0.8125, h, -h, 0.01, 8);
          c.position.set(4 * Math.sin(a), y, -4 * Math.cos(a));
          c.lookAt(0, y, 0);
          pose(j * 0.3, j === 1 || j === 2 ? 1 : 0, j === 5 ? 'aim' : 'idle');
          r.setViewport(260 * j, 320 * (2 - i), 260, 320);
          r.setScissor(260 * j, 320 * (2 - i), 260, 320);
          r.render(s, c);
        }
        s.remove(root);
      });
    };
  });
  for (const mode of ['colour', 'clay']) {
    await p.evaluate((m) => window.turn(m), mode);
    await p.screenshot({ path: __dirname + '/../../../docs/last-service/passenger/' + mode + '.png' });
  }
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
