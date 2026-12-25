const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--no-sandbox'],
  });
  const page = await browser.newPage({ viewport: { width: 1600, height: 960 } });
  page.on('pageerror', (e) => console.log(e));
  page.on('console', (e) => console.log(e.text()));
  await page.goto('http://127.0.0.1:5173/src/prototypes/last-service/zofia.ts');
  await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js');
    const { zofia } = await import('/src/prototypes/last-service/zofia.ts');
    const heroine = await zofia();
    const scene = new T.Scene(),
      r = new T.WebGLRenderer({ preserveDrawingBuffer: true, antialias: true });
    r.setSize(1600, 960);
    document.body.replaceChildren(r.domElement);
    document.body.style.margin = 0;
    scene.add(heroine.root, new T.HemisphereLight(0xfff7e3, 0xbfacbe, 1.72));
    const sun = new T.DirectionalLight(0xffdcbd, 1.88);
    sun.position.set(-2, 3, -3);
    scene.add(sun);
    scene.background = new T.Color(0x38353e);
    const clay = new T.MeshStandardMaterial({ side: T.DoubleSide, color: 0xb8a591, side: T.DoubleSide });
    window.turn = (mode) => {
      r.setScissorTest(true);
      heroine.pose(0, 0, 'neutral');
      const gaze = mode === 'gaze',
        listening = gaze || mode === 'near';
      if (listening) for (let k = 0; k < 34; k++) heroine.pose(k / 15, 0, 'idle', true);
      for (let i = 0; i < 8; i++) {
        const fit = mode.startsWith('fit'),
          neutral = mode.includes('neutral'),
          joints = mode === 'joins',
          hand = mode === 'gloves',
          near = mode === 'close',
          h = fit
            ? 0.83
            : gaze
              ? 0.412
              : joints
                ? 0.88
                : hand
                  ? 0.24
                  : near
                    ? 0.72
                    : neutral
                      ? 2.35
                      : 2.04,
          w = (h * 400) / 480,
          y = fit ? 0.809 : gaze ? 1.603 : joints ? 1.36 : near ? 1.53 : 0.935;
        const c = new T.OrthographicCamera(-w * 0.5, w * 0.5, h * 0.5, -h * 0.5, 0.01, 10);
        const moving = mode === 'walk' || mode === 'motion';
        const a = gaze
          ? [0, -0.39, 0.39, -0.85, 0.85, -1.44, 1.44, 0][i]
          : moving
            ? i < 4
              ? 0
              : Math.PI / 2
            : (i * Math.PI) / 4;
        heroine.pose(
          fit
            ? 0.25
            : listening
              ? 2.25 + i * 0.32
              : mode === 'motion'
                ? i % 4
                : mode === 'walk'
                  ? ((i % 4) * Math.PI) / 16
                  : near
                    ? i * 0.7
                    : 0,
          mode === 'walk' ? 1 : 0,
          neutral || hand ? 'neutral' : 'idle',
          listening,
        );
        scene.overrideMaterial =
          mode.includes('clay') || (joints && i >= 4) || (hand && i % 4 > 1) ? clay : null;
        c.position.set(Math.sin(a) * 3, y, -Math.cos(a) * 3);
        if (joints)
          c.position.set(i % 2 === 0 ? -1 : 1, i % 4 >= 2 ? 0.9 : 1.52, i % 4 >= 2 ? 0.94 : -0.91);
        if (near && i === 3) c.position.set(0, 5, -0.001);
        if (near && i === 5) c.position.set(1, 0.74, -1);
        c.lookAt(0, y, 0);
        if (hand) {
          const x = i < 4 ? 0.73 : -0.73;
          c.position.set(x, 1.378 + [1, -1, 1, 0][i % 4], i % 4 === 3 ? -1 : 0);
          c.lookAt(x, 1.378, 0);
        }
        r.setViewport((i % 4) * 400, i < 4 ? 480 : 0, 400, 480);
        r.setScissor((i % 4) * 400, i < 4 ? 480 : 0, 400, 480);
        r.render(scene, c);
      }
    };
  });
  for (const mode of process.argv.slice(2)) {
    await page.evaluate((m) => window.turn(m), mode);
    await page.screenshot({
      path: (process.env.OUT || __dirname + '/../../../docs/last-service/zofia/') + '/' + mode + '.jpg',
      quality: 94,
    });
  }
  await browser.close();
})().catch((e) => {
  console.log(e);
  process.exit(1);
});
