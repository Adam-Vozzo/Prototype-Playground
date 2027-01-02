// Looks at cars all round, in the game's own paint, close up. For whoever models them.
//   node scripts/midnight-wash/cars/turntable.mjs <out.png> <car or rival…> [--views front,side,rear,tail,top] [--look '{"parts":["wing"],"body":20,"paint":[.2,.3,.6]}'] [--w 640] [--h 400] [--clock 60] [--zoom 1] [--at z,y] [--cat shelf|bonnet] [--parcel]
// A car of the traffic: its kind and its tint, e.g. police:0 taxi:0 sedan:2 kei:1 van:1 truck:3 bus:0.
// One row a car, one column a view. VIEWS below: degrees off the nose, metres up, metres away, degrees of lens. Needs Python with Pillow, and the dev server.
import { execFileSync } from 'node:child_process';
import { URL_BASE, withPage } from '../browser.mjs';

const VIEWS = { front: [38, 1.9, 15, 12], nose: [0, 1.0, 15, 8], side: [90, 1.0, 15, 12.5], rear: [215, 2.0, 15, 12], tail: [180, 1.5, 15, 8], left: [212, 1.5, 12, 11], right: [145, 1.5, 12, 11], top: [179.9, 14, 1, 19], high: [200, 4.5, 11, 19], chase: [180, 2.3, 6.2, 30], low: [205, .5, 12, 15] };
const args = process.argv.slice(2), take = (f, d) => { const i = args.indexOf(f); return i < 0 ? d : args.splice(i, 2)[1]; }, has = (f) => { const i = args.indexOf(f); return i >= 0 && !!args.splice(i, 1); };
const views = take('--views', 'front,side,rear,tail,top').split(',').map((v) => VIEWS[v] ?? v.split('/').map(Number)), look = JSON.parse(take('--look', '{}')), W = +take('--w', 640), H = +take('--h', 400), clock = +take('--clock', 60), zoom = +take('--zoom', 1), at = take('--at')?.split(',').map(Number), cat = take('--cat', null), parcel = has('--parcel');
const [out, ...cars] = args, tiles = [];
await withPage({}, async (page) => {
  await page.route('**/turntable.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Turntable</title>' })); await page.goto(`${URL_BASE}turntable.html`);
  await page.evaluate(async ([W, H, clock]) => {
    const B = '/src/prototypes/midnight-wash/', [THREE, { fetchCar, loadCars, makeCar, makeHold, makeTraffic }, { applyMood, shared }, { Night }, { Painter }, L, R] = await Promise.all([import('/@id/three'), import(`${B}cars/cars.ts`), import(`${B}paint/materials.ts`), import(`${B}paint/mood.ts`), import(`${B}paint/painter.ts`), import(`${B}cars/load.ts`), import(`${B}run/rivals.ts`)]);
    await loadCars(); const painter = new Painter(document.createElement('canvas')); painter.scale = 1; painter.smooth = true; painter.resize(W, H); document.body.append(painter.renderer.domElement);
    applyMood(new Night().mood(clock, 'bayshore', { rain: 0, wet: 0, fog: 0 }, 1), 'bayshore'); shared.uTall.value = H; shared.uBeam.value = 0;
    const scene = new THREE.Scene(), mk = (pos, col, cls) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: `in vec3 position; uniform mat4 modelViewMatrix, projectionMatrix; void main() { gl_Position = ${pos}; }`, fragmentShader: `precision highp float; layout(location = 0) out vec4 o; layout(location = 1) out vec4 g; void main() { o = vec4(${col}, 0.0); g = vec4(0.5, 0.5, 0.5, ${cls}); }` });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mk('vec4(position.xy, 0.9999, 1.0)', '0.16, 0.20, 0.27', '0.1')); back.frustumCulled = false; back.renderOrder = -2; scene.add(back);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), mk('projectionMatrix * modelViewMatrix * vec4(position, 1.0)', '0.10, 0.11, 0.13', '0.55')); road.renderOrder = -1; scene.add(road);
    window.shoot = async (id, look, [turn, up, away, fov], zoom, at, cat, parcel) => {
      await fetchCar({ id, who: id }); const common = id.split(':'), leg = { at: (_s, f) => Object.assign(f, { x: 0, y: 0, z: 0, heading: 0, curv: 0, slope: 0, bank: 0, half: 9 }), place: (_s, _d, _h, p) => { p[0] = p[1] = p[2] = 0; } }, hood = common.length > 1 ? makeTraffic() : null;
      const r = R.RIVALS.find((r) => r.id === id), { body: left = 60, state: more, ...rest } = look, car = hood ? { root: hood.root, inside: hood.root, update: () => hood.update([{ id: 1, kind: common[0], tint: +common[1], length: 4.4, width: 1.7, dir: 1, blinker: 0, braking: false, s: 0, d: 0, yaw: 0, speed: 9, leg, ...more }], 0), dispose: () => hood.dispose() } : makeCar({ ...(r ? { id: r.car, paint: r.paint.map((v) => v ** 2.2), crew: r.crew, who: r.id } : { id }), ...rest }); scene.add(car.root); if (cat) car.cat = cat;
      const state = { s: 39, d: -4, vs: 0, vd: 0, speed: 0, yaw: 0, yawRate: 0, steer: 0, throttle: 0, braking: false, boosting: false, slide: 0, ax: 0, ay: 0, rev: .12, heave: 0, scrape: 0, bite: 0, flash: 0, body: left, stats: { bodyMax: 60 }, ...more };
      if (parcel && makeHold) { /* see cars.ts */ } for (let i = 0; i < 30; i++) car.update(state, 1 / 30);
      const a = turn * Math.PI / 180, cam = new THREE.PerspectiveCamera(fov / zoom, W / H, .2, 400), [z, y] = at ?? [0.05, .62]; cam.position.set(Math.sin(a) * away, up, -Math.cos(a) * away + z); cam.lookAt(0, y, z); cam.updateMatrixWorld(true); scene.updateMatrixWorld(true);
      painter.render(scene, cam); painter.render(scene, cam); const u = painter.renderer.domElement.toDataURL('image/png'); scene.remove(car.root); car.dispose(); return u.slice(22);
    };
  }, [W, H, clock]);
  for (const c of cars) for (const v of views) tiles.push(await page.evaluate((a) => window.shoot(...a), [c, look, v, zoom, at ?? null, cat, parcel]));
});
execFileSync('python3', ['-c', `import sys, base64, io; from PIL import Image
n = int(sys.argv[2]); im = [Image.open(io.BytesIO(base64.b64decode(l))).convert('RGB') for l in sys.stdin.read().split()]; w, h = im[0].size; s = Image.new('RGB', (w * n, h * -(-len(im) // n)))
for i, p in enumerate(im): s.paste(p, (i % n * w, i // n * h))
s.save(sys.argv[1])`, out, String(views.length)], { input: tiles.join('\n'), maxBuffer: 1e9 });
console.log(out);
