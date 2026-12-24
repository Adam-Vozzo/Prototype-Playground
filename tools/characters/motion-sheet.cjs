// Render the exported character actions in Three.js. No dev server required.
// node tools/characters/motion-sheet.cjs Vey 0.25 0,.2,.35,.5,.7,.85 7.5 Walk 3.2
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const [name, angle = '0', samples = '0,.18,.32,.48,.63,.8', framing, action, center] = process.argv.slice(2);
const sizes = {
  Wick: [4, 9],
  Brine: [2.5, 6],
  Mirren: [4, 9],
  Vey: [3.2, 7.4],
  Marrow: [3.33, 9],
  Rook: [3.8, 8.8],
  Sable: [3.48, 7.75],
};
if (!sizes[name]) throw Error('Specify a character from the Packet Landing');
const dir = path.resolve(
  __dirname,
  action ? '../../characters.local/ring/streets' : '../../characters.local/ring/actions',
  name,
);
fs.mkdirSync(dir, { recursive: true });
(async () => {
  const { build } = await import('vite');
  const [b] = await build({
    configFile: false,
    logLevel: 'silent',
    plugins: [
      {
        name: 'sampler',
        enforce: 'pre',
        transform(s, id) {
          if (id.endsWith('/characters/study.ts')) return s + '\nexport {T,GLTFLoader};';
        },
      },
    ],
    build: {
      write: false,
      lib: {
        entry: path.resolve(__dirname, '../../src/prototypes/characters/study.ts'),
        name: 'P',
        formats: ['iife'],
      },
    },
  });
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage();
    p.on('pageerror', console.error);
    await p.addScriptTag({ content: b.output[0].code });
    const data = fs
      .readFileSync(path.resolve(__dirname, '../../src/prototypes/characters/' + name + '.glb'))
      .toString('base64');
    const [y, standard] = sizes[name];
    const frames = await p.evaluate(
      async ({ data, y, span, yaw, phases, action }) => {
        const { T, GLTFLoader } = P,
          renderer = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }),
          scene = new T.Scene();
        const { scene: actor, animations } = await new GLTFLoader().loadAsync(
          'data:model/gltf-binary;base64,' + data,
        );
        scene.add(actor);
        scene.background = new T.Color(0x252827);
        const mix = new T.AnimationMixer(actor);
        const sheet = document.createElement('canvas'),
          ctx = sheet.getContext('2d'),
          out = [];
        const size = 356,
          cols = Math.min(3, phases.length);
        renderer.setSize(size, size, false);
        sheet.width = cols * size;
        sheet.height = size * Math.ceil(phases.length / cols);
        const cam = new T.OrthographicCamera(-span / 2, span / 2, span / 2, -span / 2, 0.03, 100);
        cam.position.setFromSphericalCoords(18, Math.PI / 2 - 0.03, yaw).add(new T.Vector3(0, y, 0));
        cam.lookAt(0, y, 0);
        const actions = animations.filter((a) =>
          action ? a.name === action : !['Idle', 'TPose', 'Walk'].includes(a.name),
        );
        if (!actions.length) throw Error('No such clip.');
        for (const clip of actions) {
          mix.stopAllAction();
          mix.clipAction(clip).reset().play();
          phases.forEach((t, i) => {
            mix.setTime(t * clip.duration);
            renderer.render(scene, cam);
            ctx.drawImage(renderer.domElement, (i % cols) * size, Math.floor(i / cols) * size);
          });
          out.push([clip.name, sheet.toDataURL().split(',')[1]]);
        }
        renderer.dispose();
        return out;
      },
      {
        data,
        action,
        y: Number(center || y),
        span: Number(framing || standard),
        yaw: Number(angle),
        phases: samples.split(',').map(Number),
      },
    );
    for (const [i, [label, v]] of frames.entries()) {
      fs.writeFileSync(path.join(dir, (action || i + 1) + '.png'), Buffer.from(v, 'base64'));
      console.log(i + 1, label);
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
