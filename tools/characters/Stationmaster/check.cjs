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
  const url = await p.evaluate(
    async ({ neutral, details }) => {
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
      const clay = new T.MeshStandardMaterial({ color: 0xb3a795, roughness: 1 });
      const ticket = c.root.children.find((o) => o.geometry?.type === 'PlaneGeometry');
      if (details && !neutral) {
        const { MeshBVH } = await import('/node_modules/three-mesh-bvh/build/index.module.js');
        const coat = c.root.getObjectByName('Coat');
        const tree = new MeshBVH(coat.geometry);
        for (let step = 0; step < 48; step++) {
          const t = (step * Math.PI) / (24 * 1.5 * 0.72);
          c.pose(t, 0, 'idle');
          c.root.updateMatrixWorld(true);
          tree.refit();
          const card = coat.matrixWorld.clone().invert().multiply(ticket.matrixWorld);
          if (tree.intersectsGeometry(ticket.geometry, card)) throw Error('Glove crosses ticket at ' + t);
          const touch = tree.closestPointToGeometry(ticket.geometry, card);
          if (!touch || touch.distance > 0.001) throw Error('No pad near the ticket at ' + t);
        }
      }
      for (let i = 0; i < 16; i++) {
        const half = details ? (i >= 12 ? 0.44 : 0.19) : i < 8 ? 1.15 : i < 12 ? 0.475 : 0.4;
        const cam = new T.OrthographicCamera(-half, half, half, -half, 0.01, 10);
        const a = (i * Math.PI) / 4;
        const center = new T.Vector3(0, i < 8 ? 0.9 : 1.42, i < 8 ? 0 : -0.24);
        cam.position.copy(center).add(new T.Vector3(Math.sin(a) * 3, 0, -Math.cos(a) * 3));
        if (i === 14 || i === 15) cam.position.set(0, i === 14 ? 4 : -3, 0.001);
        if (details) {
          const station = i % 4;
          const elev = i >= 12 ? [0.08, 0.02, 0.25, -0.84][station] : [0.08, 0.02, 1.2, -0.63][station];
          const yaw =
            neutral && i < 12
              ? [0, (i < 8 ? 1 : -1) * 1.57, -0.15, 0.24][station]
              : i >= 12
                ? [0, 1.57, 2.6, -1.16][station]
                : [0, 1.57, -0.15, -1.16][station];
          if (i < 8) center.set(neutral ? 0.993 : 0.236, neutral ? 1.39 : 1.364, neutral ? -0.09 : -0.7);
          else if (i < 12)
            center.set(neutral ? -0.993 : -0.34, neutral ? 1.39 : 0.72, neutral ? -0.09 : -0.31);
          else center.set(0, 0.29, -0.06);
          cam.position
            .copy(center)
            .add(
              new T.Vector3(
                Math.sin(yaw) * Math.cos(elev),
                Math.sin(elev),
                -Math.cos(yaw) * Math.cos(elev),
              ).multiplyScalar(i < 12 ? 0.42 : 2.1),
            );
          s.overrideMaterial = (i >= 4 && i < 8) || i === 10 || i === 15 ? clay : null;
        }
        cam.lookAt(center);
        c.pose(details || !i ? 0.25 : i === 9 ? 1 : i === 10 ? 3 : 0, 0, neutral ? 'neutral' : 'idle');
        if (details && i >= 4) ticket.visible = false;
        r.setViewport((i % 4) * 360, 1080 - Math.floor(i / 4) * 360, 360, 360);
        r.setScissor((i % 4) * 360, 1080 - Math.floor(i / 4) * 360, 360, 360);
        r.render(s, cam);
      }
      return r.domElement.toDataURL('image/jpeg', 0.91);
    },
    { neutral: !!process.argv[3], details: !!process.env.DETAILS },
  );
  require('fs').writeFileSync(process.argv[2], Buffer.from(url.split(',')[1], 'base64'));
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
