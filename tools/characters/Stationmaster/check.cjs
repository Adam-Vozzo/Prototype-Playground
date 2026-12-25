const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--no-sandbox'],
  });
  const p = await b.newPage();
  p.on('pageerror', console.log);
  if (process.argv[3])
    await p.route('**/clerk.glb*', (r) =>
      r.request().url().includes('import') ? r.continue() : r.fulfill({ path: process.argv[3] }),
    );
  await p.goto('http://127.0.0.1:5173/src/prototypes/last-service/clerk.ts');
  const url = await p.evaluate(async (neutral) => {
    const { clerk } = await import('/src/prototypes/last-service/clerk.ts');
    const T = await import('/node_modules/three/build/three.module.js');
    const c = await clerk(),
      s = new T.Scene(),
      r = new T.WebGLRenderer({ antialias: true });
    s.background = new T.Color(0x726b72);
    const sun = new T.DirectionalLight(0xffeed7, 2.1);
    sun.position.set(-3, 3, -3);
    s.add(c.root, sun, new T.HemisphereLight(0xfdfcff, 0xffeaca, 1.5));
    r.setSize(1440, 1440);
    r.setScissorTest(true);
    for (let i = 0; i < 16; i++) {
      const half = i < 8 ? 1.15 : i < 12 ? 0.475 : 0.4;
      const cam = new T.OrthographicCamera(-half, half, half, -half, 0.01, 10);
      const a = (i * Math.PI) / 4;
      const center = new T.Vector3(0, i < 8 ? 0.9 : 1.42, i < 8 ? 0 : -0.24);
      cam.position.copy(center).add(new T.Vector3(Math.sin(a) * 3, 0, -Math.cos(a) * 3));
      if (i === 14 || i === 15) cam.position.set(0, i === 14 ? 4 : -3, 0.001);
      cam.lookAt(center);
      c.pose(i === 9 ? 1 : i === 10 ? 3 : 0, 0, neutral ? 'neutral' : 'idle');
      r.setViewport((i % 4) * 360, 1080 - Math.floor(i / 4) * 360, 360, 360);
      r.setScissor((i % 4) * 360, 1080 - Math.floor(i / 4) * 360, 360, 360);
      r.render(s, cam);
    }
    return r.domElement.toDataURL('image/jpeg', 0.91);
  }, !!process.argv[3]);
  require('fs').writeFileSync(process.argv[2], Buffer.from(url.split(',')[1], 'base64'));
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
