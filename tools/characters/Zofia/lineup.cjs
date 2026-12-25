const { chromium } = require('playwright');
(async () => {
  const out = process.env.OUT || process.cwd();
  const b = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--no-sandbox'],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1600, height: 560 } });
    p.on('console', (m) => console.log(m.text()));
    p.on('pageerror', (m) => console.log(m.message));
    await p.goto('http://127.0.0.1:5173/src/prototypes/last-service/city.ts');
    await p.evaluate(async () => {
      const T = await import('/node_modules/three/build/three.module.js');

      const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      r.setSize(1600, 560);
      r.setClearColor(0x44404a);
      document.body.innerHTML = '';
      document.body.style.margin = 0;
      document.body.appendChild(r.domElement);
      const { loadActor } = await import('/src/prototypes/last-service/actor.ts');
      const groups = await Promise.all(['hunter', 'broker', 'mark', 'civilian', 'guard'].map(loadActor));
      const s = new T.Scene(),
        c = new T.OrthographicCamera(-2.98, 2.98, 1.043, -1.043, 0.01, 50);
      c.position.set(0, 0, 12);
      groups.forEach((g, i) => {
        g.pose(0.25, 0, 'idle');
        const body = g.root;
        s.add(body);
        body.position.set(1.19 * (i - 2), -0.925, 0);
        body.rotation.y = 3.14 + (i - 2) * 0.08;
      });
      s.add(new T.HemisphereLight(0xffffff, 0xffdfcc, 1.2));
      const sun = new T.DirectionalLight(0xfff3db, 2);
      sun.position.set(3, 3, 4);
      s.add(sun);
      r.render(s, c);
      window.portrait = (h) => {
        groups.slice(1).forEach((g) => (g.root.visible = false));
        c.left = -h * 1.14;
        c.right = h * 1.14;
        c.top = h;
        c.bottom = -h;
        c.position.set(-2.38, h < 0.5 ? 0.6 : 0, 6);
        c.updateProjectionMatrix();
        r.setSize(1200, 1052);
        groups[0].root.rotation.y = 3.35;
        r.render(s, c);
      };
    });
    await p.screenshot({ path: out + '/finalcast.png' });
    await p.setViewportSize({ width: 1200, height: 1052 });
    for (let h of [0.363, 1]) {
      await p.evaluate((h) => window.portrait(h), h);
      await p.screenshot({ path: h === 1 ? out + '/riderbody.png' : out + '/riderhead.png' });
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
