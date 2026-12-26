// Against a local Vite server, use the actual exported meshes and game animation.
// Test the lining and trim as well as the outer surface. No hidden leg contacts allowed.
const { chromium } = require('playwright');
(async function check() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox'],
  });
  try {
    const p = await browser.newPage();
    await p.goto('http://127.0.0.1:5173/src/prototypes/last-service/zofia.ts');
    const results = await p.evaluate(async () => {
      const { zofia } = await import('/src/prototypes/last-service/zofia.ts');
      const { MeshBVH } = await import('/node_modules/three-mesh-bvh/build/index.module.js');
      const { root, pose } = await zofia();
      const skirt = root.getObjectByName('Train');
      const tree = new MeshBVH(skirt.geometry);
      const legs = ['LegA', 'LegB', 'BootA', 'BootB', 'FootA', 'FootB'].map((n) =>
        root.getObjectByName(n),
      );
      for (const part of legs) part.geometry.boundsTree = new MeshBVH(part.geometry);
      const results = {};
      function sample(name, t, walk = 0, mode = 'idle', near = false) {
        pose(t, walk, mode, near);
        root.updateMatrixWorld(true);
        tree.refit();
        const inv = skirt.matrixWorld.clone().invert();
        const report = (results[name] ??= { samples: 0, failed: 0, contacts: {} });
        report.samples++;
        let hit = false;
        for (const part of legs) {
          if (tree.intersectsGeometry(part.geometry, inv.clone().multiply(part.matrixWorld))) {
            report.contacts[part.name] = (report.contacts[part.name] || 0) + 1;
            hit = true;
          }
        }
        if (hit) report.failed++;
      }
      sample('lineup', 0.25);
      sample('neutral', 0, 0, 'neutral');
      for (let i = 0; i < 192; i++) sample('idle', i / 24);
      for (let i = 0; i < 96; i++) sample('approach', i / 24, 0, 'idle', i < 48);
      for (let i = 0; i < 96; i++) sample('walk', (Math.PI * i) / 384, 1);
      sample('fallen', 1, 0, 'dead');
      return results;
    });
    console.log(JSON.stringify(results, null, 2));
    if (Object.values(results).some((r) => r.failed)) process.exitCode = 1;
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
