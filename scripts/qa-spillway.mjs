// Optional full-scene regression. Set SPILLWAY_PLAYWRIGHT to an installed
// Playwright package if it is outside the project. No dev server needed.
import { checkAim, checkSurvey, details, districtViews, reviewSheet, surveyViews } from './spillway-review.mjs';
import { generate, yards, finale, track, center, height } from '../src/prototypes/spillway/course.ts';
import { high } from './test-spillway-yards.mjs';
import { seeded } from './test-spillway.mjs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { build } from 'vite';

const { chromium } = createRequire(import.meta.url)(process.env.SPILLWAY_PLAYWRIGHT || 'playwright');
// A builder needs one working example before the whole route is ready.
// Keep these captures separate. A partial run must never replace the survey.
const args = process.argv.slice(2);
const builder = args[0] === '--builder';
const prefix = args[1] ?? 'bridge';
const example = Number(args[2] ?? 8);
assert(
  args.length === 0 ||
    (builder &&
      args.length <= 3 &&
      /^[a-zA-Z][a-zA-Z0-9-]*$/.test(prefix) &&
      Number.isInteger(example) &&
      example >= 0 &&
      example <= 0xffffffff),
  'Usage: node scripts/qa-spillway.mjs [--builder cameraPrefix citySeed]',
);
const out = resolve(builder ? 'spillway.local/builder/' + prefix + '-' + example : 'spillway.local/inspection');
function shift([d, x = 0, pitch = -0.245, yaw = 0, rise = 0], metres) {
  const at = d - Math.sin(yaw) * metres;
  const a = track(d),
    b = track(at);
  return [
    at,
    x + center(a, d) - center(b, at) + Math.cos(yaw) * metres,
    pitch,
    yaw,
    rise + height(a, d) - height(b, at),
  ];
}
await mkdir(out, { recursive: true });
const bundle = await build({
  configFile: false,
  logLevel: 'warn',
  plugins: [
    {
      name: 'spillway-inspection',
      transform(code, id) {
        if (!id.replaceAll('\\', '/').endsWith('/spillway/view.ts')) return;
        return (
          code.replace(/return\s*\{\s*render,/, 'return { scene, camera, render,') +
          "\nexport {generate, track, center, height} from './course';export {Runner} from './runner';" +
          "\nexport {checkContacts} from '../../../scripts/spillway-contacts.mjs';"
        );
      },
    },
  ],
  build: {
    write: false,
    target: 'es2022',
    lib: { entry: 'src/prototypes/spillway/view.ts', formats: ['iife'], name: 'Inspection' },
  },
});
const source = (Array.isArray(bundle) ? bundle[0] : bundle).output.find(
  (f) => f.type === 'chunk' && f.isEntry,
).code;
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu'] });
const shots = [],
  destinations = new Set();
const worlds = {},
  errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error' || /GL_INVALID|WebGL: INVALID/.test(msg.text())) errors.push(msg.text());
  });
  await page.setContent(
    '<style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas>',
  );
  await page.addScriptTag({ content: source });
  // Distance, lateral offset from the route, pitch, yaw, height above deck.
  const views = {
    start: [0],
    behind: [0, 0, 0.02, Math.PI],
    grass: [3, -4, -0.94, -0.5],
    canopy: [-0.4, 6.29, 1.04, 1.81],
    rail: [1, 4.9, -0.65, 0.4],
    city: [4, 4, -0.13, -1.27],
    lip: [17, 4.15],
    sluice: [28.5, 22, 0.21, 0.78, 7.7],
    shutter: [43.2, 0, 0.11, 0.07],
    turf: [45.8, -4, -0.16, 0.67, 3.48],
    arch: [54],
    ring: [68.5, 3, 0.25, 0.66],
    arcade: [91],
    wall: [154],
    drop: [186, 4, -1.1, 1],
    atrium: [242],
    coast: [470],
    sea: [507.8, 7, -0.4, 0.33],
    east: [10, 8, -0.32, 0.4],
    west: [14, -10, -0.27, -0.17, 0.6],
    crossing: [37.5, 11, -0.13, -1.55, -0.18],
    glazing: [37.2, -21, -0.12, -1.67, 7.1],
    sock: [22, 5, 0.42, 0.83],
    timing: [33.2, 5.9, -1.05, 0.38],
    hall: [32, -11, -0.27, 0.3, 0.8],
    stairs: [86, -16, 0.13, -0.39, 0.1],
    summit: [102, -9.85, -0.24, 1.52, 8.5],
    lantern: [100, 0, 1.13, 0, 1.8],
    gantry: [170.8, -5.6, -0.24, 1.57, 4.68],
    transfer: [171, 13.8, -0.72, -1.57, 4.67],
    sleeve: [160.9, -7.19, -0.96, 0.03, 2.9],
    overhead: [436, 1.6, 0.94, 0],
    landing: [74, 0, -0.16, -0.58],
    portal: [422],
    turbine: [98.71, 1.51, -1.07, 0.03, 1.27],
    uphill: [294, 10, -0.05, 2.32, 1.49],
  };
  for (const style of builder ? ['City'] : ['City', 'Flow', 'Switchbacks'])
    for (const seed of builder
      ? [example]
      : style === 'City'
        ? [1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 14, 17, 19, 25, 42, 808, 4096, 65537, 4294967295]
        : [1, 5, 42]) {
      const solids = await page.evaluate(
        async ([n, style]) => {
          const { generate, createView, Runner, center, height, track } = Inspection;
          window.view?.dispose();
          generate(n, style);
          const canvas = document.querySelector('canvas');
          const view = (window.view = createView(canvas));
          const player = new Runner(view.solids);
          window.pose = ([d, x = 0, pitch = -0.245, yaw = 0, rise = 0]) => {
            const road = track(d);
            Object.assign(player, { x: center(road, d) + x, y: height(road, d) + rise, d, pitch, yaw });
            view.render(player, 0.033, 1);
            const gl = canvas.getContext('webgl2');
            if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('WebGL failure on seed ' + n);
            return view.camera.projectionMatrix.clone().multiply(view.camera.matrixWorldInverse).elements;
          };
          window.pose([0]);
          return view.solids;
        },
        [seed, style],
      );
      generate(seed, style);
      {
        const hits = await page.evaluate(
          (n) => Inspection.checkContacts(window.view.scene, n, window.view.solids),
          seed,
        );
        console.log(style, seed, hits, 'rendered contacts checked.');
      }
      if (style !== 'City') {
        for (const yard of yards) high(yard, solids, 60, seed, style);
        seeded(seed, false, solids, style);
        seeded(seed, true, solids, style);
        console.log(style, seed, 'cleared with scenery.');
      } else worlds[seed] = solids;
      if (seed === 1) await page.waitForTimeout(500);
      const poses =
        style === 'City' && seed === 1
          ? {
              ...views,
              bath: [481.5, 11, -0.36, Math.PI / 2, 0],
              quay: [479.9, 25.6, -0.62, 2.17, -3.24],
              roundhouse: [8.45, 4.9, 0.1, -0.54],
              swell: [505, 0, -0.36, 0],
            }
          : {};
      // Survey positions upstream of the new yards remain fixed. Preserve
      // the matched district positions downstream when a yard changes size.
      for (const pose of Object.values(poses)) {
        for (const t of yards) if (pose[0] >= t.first.start) pose[0] += t.last.end - t.first.start;
      }
      const city = style === 'City';
      if (city) {
        Object.assign(poses, details[seed]);
        if (!destinations.has(finale) || [1, 2, 3, 4, 6, 8, 10, 11, 17].includes(seed))
          Object.assign(poses, districtViews(solids));
        destinations.add(finale);
      }
      const targets = {};
      Object.assign(poses, surveyViews(city && (seed === 5 || builder), targets));
      if (builder) {
        for (const [name, p] of Object.entries(poses)) {
          if (!name.startsWith(prefix)) {
            delete poses[name];
            continue;
          }
          poses[name + '-left'] = shift(p, -0.14);
          poses[name + '-right'] = shift(p, 0.14);
        }
        assert(
          Object.keys(poses).length,
          'No matching camera. Check the prefix and seed or define a camera first.',
        );
      }
      const captured = [];
      for (const [name, pose] of Object.entries(poses)) {
        const matrix = await page.evaluate((p) => window.pose(p), pose);
        if (targets[name]) checkAim(name, targets[name], matrix);
        const file = (city ? '' : style + '-') + seed + '-' + name + '.jpg';
        await page.screenshot({ path: resolve(out, file), quality: 96 });
        shots.push({ file, pose });
        captured.push(name);
      }
      if (!builder || prefix === 'bridge') checkSurvey(captured);
    }
  if (!builder) assert.equal(destinations.size, 4, 'Missing a destination in the rendered survey');
  await page.evaluate(() => window.view.dispose());
} finally {
  await browser.close();
}
assert.deepEqual(errors, []);
if (builder) {
  await writeFile(resolve(out, 'review.html'), reviewSheet(shots));
  console.log('Builder sample only.', shots.length, 'views await inspection in', resolve(out, 'review.html'));
} else {
  const file = resolve(out, 'worlds.json');
  await writeFile(file, JSON.stringify(worlds));
  for (const variant of [
    '',
    '-freerun',
    '-terraces',
    '-stairs',
    '-gantry',
    '-speed',
    '-boosts',
    '-baths',
    '-quay',
    '-yards',
    '-models',
    '-variety',
    '-orchard',
    '-viaduct',
    '-station',
  ])
    execFileSync(process.execPath, ['scripts/test-spillway' + variant + '.mjs'], {
      windowsHide: true,
      stdio: 'inherit',
      env: { ...process.env, SPILLWAY_WORLD: file },
    });
  await writeFile(resolve(out, 'review.html'), reviewSheet(shots));
  console.log(
    'Simulation checks passed.',
    shots.length,
    'views await visual review in',
    resolve(out, 'review.html'),
  );
}
