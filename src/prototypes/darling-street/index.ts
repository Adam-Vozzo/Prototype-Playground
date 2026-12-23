import { Bird, EyeOff, Footprints, Info, Map as MapIcon, MapPin, Sun, User, X } from 'lucide';
import * as THREE from 'three';
import { h, useStyles } from '../../lib/dom';
import { icon, setIcon } from '../../lib/icon';
import type { MountFn } from '../../types';
import { buildings, Chunks, PRINTS } from './buildings';
import { ground, groundGeometry, groundMask, roadAt, SPAN, streetworks } from './land';
import { Birds, Dog, Painter } from './people';
import { furnish } from './props';
import { groundMaterial, leafDepthMaterial, leafMaterial, pictureMaterial, shared, signMaterial, skyMaterial, washMaterial, worldDepthMaterial, worldMaterial } from './shaders';
import { Signs } from './signs';
import { horizon, LIGHTS, type LightName } from './sky';
import css from './style.css?inline';
import { TownMap } from './map';
import { PLACES, POLES, WIRES, RADIUS } from './town';
import { Leaves, plant } from './trees';
import { Walker } from './walker';

const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** The View button steps through these in order. */
const VIEWS = [['Follow', Footprints], ['Bird’s eye', Bird], ['Eye level', User]] as const;
const FOLLOW = 0, BIRD = 1, EYE = 2;

export const mount: MountFn = async (container, { slug, signal }) => {
  useStyles(css, signal);
  const calmQuery = matchMedia('(prefers-reduced-motion: reduce)');
  let calm = calmQuery.matches;
  calmQuery.addEventListener('change', () => (calm = calmQuery.matches), { signal });

  // ── The page ──────────────────────────────────────────────────────────────
  const canvas = h('canvas', { class: 'ds-canvas', tabindex: 0, 'aria-label': 'A walkable watercolour of Darling Street, Balmain. Use W A S D or the arrow keys to walk, Q and E to turn, V to change view and H to hide the controls.' });
  const where = h('strong'), street = h('span');
  const label = h('div', { class: 'ds-where' }, where, street);
  const touch = matchMedia('(pointer: coarse)').matches;
  const knob = h('span', { class: 'ds-knob' }), pad = h('div', { class: 'ds-pad', 'aria-hidden': 'true' }, knob);
  const hint = h('p', { class: 'ds-hint' }, touch ? 'Drag on the left side to walk, anywhere else to look around. Tap with three fingers to hide the controls.' : 'WASD or arrow keys to walk, Shift to run, drag to look. V changes the view, H hides the controls.');
  const pin = h('div', { class: 'ds-pin', 'aria-hidden': 'true' }, icon(MapPin, 34));
  const button = (name: string, node: Parameters<typeof icon>[0], attrs: Record<string, string>) => h('button', { type: 'button', class: 'ds-btn', ...attrs }, icon(node, 20), h('span', {}, name));
  const bMap = button('Map', MapIcon, { 'aria-expanded': 'false', 'aria-controls': 'ds-map' });
  const bLight = button('Light', Sun, { 'aria-expanded': 'false', 'aria-controls': 'ds-light' });
  const bView = button(VIEWS[0][0], VIEWS[0][1], { 'aria-label': `View: ${VIEWS[0][0]}` });
  bView.classList.add('ds-view');
  const bHide = button('Hide', EyeOff, { 'aria-label': 'Hide the controls' });
  const bAbout = button('About', Info, { 'aria-expanded': 'false', 'aria-controls': 'ds-about' });
  const panel = (id: string, title: string, ...body: Node[]) => {
    const close = h('button', { type: 'button', class: 'ds-close', 'aria-label': `Close ${title.toLowerCase()}` }, icon(X, 20));
    const el = h('section', { class: 'ds-panel', id, 'aria-label': title }, h('header', {}, h('h2', {}, title), close), h('div', { class: 'ds-body' }, ...body));
    el.inert = true;
    close.addEventListener('click', () => show(null));
    return el;
  };
  const plan = h('canvas', { class: 'ds-plan', role: 'img', 'aria-label': 'Plan of the streets around 200 Darling Street, north at the top' });
  const list = h('ul', { class: 'ds-places' });
  const pMap = panel('ds-map', 'Map', plan, list);
  const lights = h('fieldset', { class: 'ds-seg' }, h('legend', {}, 'Time of day'));
  const pLight = panel('ds-light', 'Light', lights);
  const a = (href: string, text: string) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
  const pAbout = panel('ds-about', 'About this painting',
    h('p', {}, 'Everything within about 100 metres of 200 Darling Street, Balmain, at true size. Footprints, roofs, trees and even the parked cars were traced from 6 cm aerial photography, set on the real slope of the hill.'),
    h('p', {}, 'House fronts were checked against street-level imagery along Darling Street from Queens Place to the Watch House, and around the block by Stephen, Gladstone and Ann Streets. The old post office follows photographs.'),
    h('p', {}, 'Other fronts are informed guesses: Colgate Avenue, Waterview, Duncan, Fawcett and Waite, the two ends of Darling Street, and Ann and Stephen Streets south of Gladstone. There the roof and width are real, but doors, windows and wall colours are not. Shop names may have changed.'),
    h('h3', {}, 'Getting around'),
    h('ul', {}, ...(touch
      ? ['Drag on the left third of the picture to walk; push further to run.', 'Drag anywhere else to look around, and pinch to zoom.', 'Tap a spot to walk there.', 'Tap with three fingers to hide or show the controls.']
      : ['WASD or arrow keys to walk, Shift to run, Q and E to turn.', 'Drag to look around, scroll to zoom, click a spot to walk there.', 'V changes the view.', 'H hides or shows the controls.']
    ).map((t) => h('li', {}, t))),
    h('h3', {}, 'Sources'),
    h('ul', {},
      h('li', {}, 'Aerial imagery and lot boundaries: ', a('https://www.spatial.nsw.gov.au/', 'NSW Spatial Services'), ', © State of New South Wales, CC BY 4.0'),
      h('li', {}, 'Ground height: ', a('https://elevation.fsdf.org.au/', 'Geoscience Australia'), ' LiDAR, CC BY 4.0'),
      h('li', {}, 'Streets and shops: ', a('https://www.openstreetmap.org/copyright', 'OpenStreetMap contributors'), ', ODbL, and ', a('https://overturemaps.org/', 'Overture Maps')),
      h('li', {}, 'House fronts: compared with Apple Look Around, for reference only; none of its pictures are used here'),
      h('li', {}, 'Heritage buildings: walking-tour photographs by the ', a('https://balmainassociation.org.au/', 'Balmain Association'), ', used for reference only'),
    ));
  const panels: [HTMLButtonElement, HTMLElement][] = [[bMap, pMap], [bLight, pLight], [bAbout, pAbout]];
  const cover = h('div', { class: 'ds-cover', role: 'status' }, h('span', { class: 'ds-cover-dab' }), h('p', {}, 'Painting Darling Street…'));
  const bar = h('nav', { class: 'ds-bar', 'aria-label': 'View controls' }, bMap, pMap, bLight, pLight, bView, bAbout, pAbout, bHide);
  const toast = h('p', { class: 'ds-toast', role: 'status' });
  const root = h('div', { class: `ds-root${touch ? ' is-touch' : ''}` }, canvas, pin, label, hint, pad, h('div', { class: 'ds-dock' }, bar), toast, cover);
  container.append(root);

  let open: HTMLElement | null = null;
  function show(next: HTMLElement | null, focus = true) {
    const was = panels.find(([, p]) => p === open);
    open = next;
    for (const [b, p] of panels) {
      b.setAttribute('aria-expanded', String(p === next));
      p.classList.toggle('is-open', p === next);
      p.inert = p !== next;
    }
    root.classList.toggle('has-panel', !!next);
    if (!next && was && focus) was[0].focus({ preventScroll: true });
  }
  for (const [b, p] of panels) b.addEventListener('click', () => show(open === p ? null : p));
  addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (open) show(null); else if (bare) strip(false); }, { signal });

  // Nothing but the picture. The shell drops its own bar while `data-bare` is set.
  let bare = false, fade = 0;
  function strip(on: boolean) {
    if (on === bare) return;
    bare = on;
    if (on) {
      show(null, false);
      if (bar.contains(document.activeElement)) canvas.focus({ preventScroll: true });
      toast.textContent = touch ? 'Tap with three fingers to bring the controls back' : 'Press H to bring the controls back';
    }
    root.toggleAttribute('data-bare', on);
    toast.classList.toggle('is-on', on);
    clearTimeout(fade);
    if (on) fade = window.setTimeout(() => toast.classList.remove('is-on'), 2600);
  }
  bHide.addEventListener('click', () => strip(true));

  await frame();
  await frame();
  if (signal.aborted) return;

  // ── WebGL ─────────────────────────────────────────────────────────────────
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  } catch {
    cover.replaceChildren(h('p', {}, 'This painting needs WebGL 2, which this browser has switched off or doesn’t support. Try another browser, or turn on hardware acceleration and reload.'));
    return;
  }
  renderer.autoClear = false;
  const small = Math.min(innerWidth, innerHeight) < 600;

  // ── The town ──────────────────────────────────────────────────────────────
  const chunks = new Chunks(), signs = new Signs(), leaves = new Leaves();
  const { solids, labels } = buildings(chunks, signs);
  streetworks(chunks.at(1, -25));
  const { trunks } = plant(chunks, leaves, small ? 0.62 : 0.9);
  const props = furnish(chunks, leaves, signs, PRINTS);
  await frame();
  if (signal.aborted) return renderer.dispose();

  const scene = new THREE.Scene(), world = worldMaterial(), skin = worldMaterial(1), feather = worldMaterial(2);
  const casters: THREE.Mesh[] = [];
  let tris = 0;
  for (const m of chunks.all()) {
    tris += m.triangles;
    const mesh = new THREE.Mesh(m.geometry(), world);
    casters.push(mesh);
    scene.add(mesh);
  }
  const foliage = new THREE.Mesh(leaves.geometry(), leafMaterial(1));
  foliage.frustumCulled = false;
  scene.add(foliage);
  const mask = groundMask(), land = new THREE.Mesh(groundGeometry(), groundMaterial(mask, SPAN));
  land.frustumCulled = false;
  scene.add(land);
  const lettering = signs.build(), boards = new THREE.Mesh(lettering.geometry, signMaterial(lettering.atlas));
  boards.frustumCulled = false;
  scene.add(boards);
  const skyline = horizon(), sky = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), skyMaterial(skyline));
  sky.frustumCulled = false;
  sky.renderOrder = 10;
  scene.add(sky);

  const walker = new Walker([...solids, ...props.solids], props.segs, trunks);
  const painter = new Painter(skin), dog = new Dog(skin);
  const wire = (i: number, t: number, side: number) => {
    const [p, q] = WIRES[i], [ax, az] = POLES[p], [bx, bz] = POLES[q], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l;
    const x = ax + (bx - ax) * t - uz * -side, z = az + (bz - az) * t + ux * -side;
    const y = ground(ax, az) * (1 - t) + ground(bx, bz) * t + 8.4 - l * 0.018 * 4 * t * (1 - t);
    return { p: [x, y + 0.1, z] as [number, number, number], ibis: false, yaw: Math.atan2(-uz, ux) + (i % 2 ? Math.PI : 0) };
  };
  const onGround = (x: number, z: number, yaw: number) => ({ p: [x, ground(x, z), z] as [number, number, number], ibis: true, yaw });
  const birds = new Birds(feather, [wire(3, 0.3, 0.4), wire(3, 0.325, 0.4), wire(3, 0.39, 0.4), wire(2, 0.5, 0.4), wire(2, 0.53, 0.4), wire(5, 0.4, 0.4), onGround(-14, -65.6, 0.6), onGround(-15.6, -67.4, 2.2), onGround(27.6, -38.4, 1), onGround(33.4, -39.6, 4), onGround(-79.4, -39, 2.6)]);
  scene.add(painter.root, dog.root, birds.root);
  shared.uReach.value.set(0, 0, 130);

  // ── Shadows, painted once per time of day ─────────────────────────────────
  const maxSize = Math.min(renderer.capabilities.maxTextureSize, small ? 3072 : 4096);
  const shadowRT = new THREE.WebGLRenderTarget(maxSize, maxSize, { depthTexture: new THREE.DepthTexture(maxSize, maxSize), generateMipmaps: false, format: THREE.RedFormat });
  const depthWorld = worldDepthMaterial(), depthLeaf = leafDepthMaterial();
  const sunCam = new THREE.OrthographicCamera(-128, 128, 128, -128, 1, 300);
  function castShadows() {
    const others = [land, boards, sky, painter.root, dog.root, birds.root];
    others.forEach((o) => (o.visible = false));
    casters.forEach((c) => (c.material = depthWorld));
    const leafy = foliage.material;
    foliage.material = depthLeaf;
    sunCam.position.copy(shared.uSun.value).multiplyScalar(150);
    sunCam.lookAt(0, 0, 0);
    sunCam.updateMatrixWorld();
    renderer.setRenderTarget(shadowRT);
    renderer.clear();
    renderer.render(scene, sunCam);
    renderer.setRenderTarget(null);
    casters.forEach((c) => (c.material = world));
    foliage.material = leafy;
    others.forEach((o) => (o.visible = true));
    shared.uShadowMat.value.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse);
    shared.uShadowPx.value = 1 / maxSize;
    shared.tShadow.value = shadowRT.depthTexture;
  }

  // ── Turning the scene into a picture ──────────────────────────────────────
  const main = new THREE.WebGLRenderTarget(4, 4, { count: 2, depthTexture: new THREE.DepthTexture(4, 4), generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const washRT = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const wash = washMaterial(), picture = pictureMaterial();
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), wash), quadScene = new THREE.Scene();
  quad.frustumCulled = false;
  quadScene.add(quad);
  const camera = new THREE.PerspectiveCamera(56, 1, 0.12, 700);
  let detail = 1, cssW = 0, cssH = 0, fit = 250;
  // `?debug&pixels=60000` caps the picture so it can be tested without a GPU.
  const query = new URLSearchParams(location.search), cap = query.has('debug') ? Number(query.get('pixels')) || Infinity : Infinity;
  function resize() {
    cssW = Math.max(1, root.clientWidth);
    cssH = Math.max(1, root.clientHeight);
    const squeeze = Math.min(1, Math.sqrt(cap / (cssW * cssH)));
    const dpr = Math.min(devicePixelRatio || 1, 2) * squeeze, fine = Math.min(dpr, small ? 1.6 : 1.5) * detail;
    renderer.setPixelRatio(dpr);
    renderer.setSize(cssW, cssH, false);
    const w = Math.max(2, Math.round(cssW * fine)), t = Math.max(2, Math.round(cssH * fine));
    main.setSize(w, t);
    washRT.setSize(w, t);
    wash.uniforms.tScene.value = main.textures[0];
    wash.uniforms.uPx.value.set(1 / w, 1 / t);
    wash.uniforms.uBrush.value = Math.max(0.8, fine * 1.12);
    const u = picture.uniforms;
    u.tWash.value = washRT.texture;
    u.tScene.value = main.textures[0];
    u.tGuide.value = main.textures[1];
    u.tDepth.value = main.depthTexture;
    u.uPx.value.set(1 / w, 1 / t);
    u.uCss.value.set(1 / cssW, 1 / cssH);
    u.uDpr.value = dpr;
    u.uFine.value = fine;
    u.uNear.value = camera.near;
    u.uFar.value = camera.far;
    u.uAspect.value = cssW / cssH;
    camera.aspect = cssW / cssH;
    camera.fov = camera.aspect < 0.8 ? 66 : camera.aspect < 1.2 ? 60 : 54;
    camera.updateProjectionMatrix();
    // From how high the whole town fits.
    const half = Math.tan((camera.fov * Math.PI) / 360);
    fit = clamp(Math.max(97 / (half * camera.aspect), 112 / half), 150, 340);
  }
  // Resizing wipes the canvas, so repaint before the browser shows it.
  const watch = new ResizeObserver(() => { resize(); draw(); });
  watch.observe(root);
  resize();
  function draw() {
    renderer.setRenderTarget(main);
    renderer.clear();
    renderer.render(scene, camera);
    quad.material = wash;
    renderer.setRenderTarget(washRT);
    renderer.render(quadScene, flat);
    quad.material = picture;
    renderer.setRenderTarget(null);
    renderer.render(quadScene, flat);
  }

  // ── Time of day ───────────────────────────────────────────────────────────
  const KEY = `${slug}:light`;
  let light: LightName = 'Morning';
  try {
    const saved = localStorage.getItem(KEY);
    if (saved && saved in LIGHTS) light = saved as LightName;
  } catch { /* private mode */ }
  function setLight(name: LightName) {
    light = name;
    const l = LIGHTS[name], u = sky.material.uniforms;
    shared.uSun.value.set(...l.sun).normalize();
    shared.uLight.value.set(...l.light);
    shared.uShade.value.set(...l.shade);
    shared.uHaze.value.set(...l.haze);
    shared.uGlow.value = l.glow;
    u.uSkyTop.value.set(...l.top);
    u.uSkyLow.value.set(...l.low);
    picture.uniforms.uTint.value.set(...l.tint);
    castShadows();
    try { localStorage.setItem(KEY, name); } catch { /* private mode */ }
  }
  for (const name of Object.keys(LIGHTS) as LightName[]) {
    const input = h('input', { type: 'radio', name: 'ds-light', value: name, checked: name === light, onchange: () => setLight(name) });
    lights.append(h('label', {}, input, h('span', {}, name)));
  }
  setLight(light);

  // ── Looking and walking ───────────────────────────────────────────────────
  // yaw 0 looks south (+z); it grows towards the east.
  let yaw = 0, pitch = 0.17, dist = 4.6, reach = 4.6, view = FOLLOW, eyeMix = 0, birdMix = 0, tilt = 0.9, zoom = 1, looked = -9, clock = 0, moved = false, goalAge = 1, camY = walker.y, tick = 1;
  const keys = new Set<string>();
  const stick = { id: -1, x0: 0, y0: 0, x: 0, y: 0, far: 0 };
  const visit = (i: number) => {
    const p = PLACES[i];
    yaw = Math.atan2(p.look[0] - p.x, p.look[1] - p.z);
    pitch = 0.17;
    walker.jump(p.x, p.z, yaw);
    dog.place(walker.x - Math.sin(yaw) * 0.4 + Math.cos(yaw) * 0.9, walker.z - Math.cos(yaw) * 0.4 - Math.sin(yaw) * 0.9, yaw);
    reach = dist;
    camY = walker.y;
    tick = 1;
    if (!calm) { root.classList.remove('is-arriving'); void root.offsetWidth; root.classList.add('is-arriving'); }
  };
  PLACES.forEach((p, i) => {
    const b = h('button', { type: 'button', class: 'ds-place' }, h('strong', {}, p.name), h('span', {}, p.note));
    b.addEventListener('click', () => { visit(i); if (cssW < 720) show(null); });
    list.append(h('li', {}, b));
  });
  visit(0);
  const started = () => { if (!moved) { moved = true; hint.classList.add('is-gone'); } };

  const map: Record<string, string> = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', KeyQ: 'q', KeyE: 'e', ShiftLeft: 'run', ShiftRight: 'run' };
  addEventListener('keydown', (e) => {
    const k = map[e.code], t = e.target as HTMLElement;
    if (!k || e.metaKey || e.ctrlKey || e.altKey || t.closest('input, textarea, select')) return;
    // Arrow keys still scroll an open panel.
    if (e.code.startsWith('Arrow') && t.closest('.ds-panel')) return;
    e.preventDefault();
    keys.add(k);
    if (k !== 'run') started();
  }, { signal });
  addEventListener('keyup', (e) => keys.delete(map[e.code]), { signal });
  addEventListener('blur', () => keys.clear(), { signal });

  // A thumb in the left third of the picture brings up a joystick under it. Everywhere else looks around.
  const REACH = 50;
  const steer = (e: PointerEvent) => {
    let x = (e.clientX - stick.x0) / REACH, y = (e.clientY - stick.y0) / REACH;
    const l = Math.hypot(x, y);
    stick.far = Math.max(stick.far, l * REACH);
    if (l > 1) { x /= l; y /= l; }
    // Ignore the wobble of a resting thumb.
    const live = stick.far > 6 ? 1 : 0;
    stick.x = x * live;
    stick.y = y * live;
    knob.style.transform = `translate(${stick.x * 34}px, ${stick.y * 34}px)`;
    if (live) started();
  };
  const letGo = () => { stick.id = -1; stick.x = stick.y = 0; pad.classList.remove('is-held'); };
  const fingers = new Map<number, { x: number; y: number; far: number }>();
  let pinch = 0;
  const spread = () => { const [p, q] = [...fingers.values()]; return Math.hypot(p.x - q.x, p.y - q.y); };
  const zoomBy = (r: number) => {
    if (view === BIRD) zoom = clamp(zoom * r, 0.2, 1.2);
    else if (view === FOLLOW) dist = clamp(dist * r, 2.4, 11);
  };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    if (e.pointerType !== 'mouse' && stick.id < 0 && !fingers.size && x < b.width / 3) {
      Object.assign(stick, { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0, far: 0 });
      knob.style.transform = '';
      pad.style.left = `${Math.max(x, 70)}px`;
      pad.style.top = `${clamp(y, 70, b.height - 70)}px`;
      pad.classList.add('is-held');
      return;
    }
    // Two fingers landing together are a pinch, even if one is on the left.
    if (stick.id >= 0 && stick.far <= 6) {
      fingers.set(stick.id, { x: stick.x0, y: stick.y0, far: 0 });
      letGo();
    }
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, far: 0 });
    if (fingers.size === 2) pinch = spread();
    canvas.classList.add('is-looking');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId === stick.id) return steer(e);
    const f = fingers.get(e.pointerId);
    if (!f) return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y;
    f.x = e.clientX;
    f.y = e.clientY;
    f.far += Math.abs(dx) + Math.abs(dy);
    if (fingers.size > 2) return;
    if (fingers.size === 2) {
      const s = spread();
      zoomBy(pinch / Math.max(s, 1));
      pinch = s;
      return;
    }
    const k = e.pointerType === 'mouse' ? 0.0042 : 0.0062;
    yaw -= dx * k * (view === EYE ? 0.8 : 1);
    if (view === BIRD) tilt = clamp(tilt + dy * k * 0.6, 0.45, 1.45);
    else pitch = clamp(pitch + dy * k * 0.8, -0.75, 1.15);
    looked = clock;
  });
  const ray = new THREE.Vector3();
  /** Walk to the spot on the ground under a tap. */
  const walkTo = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    ray.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
    // From the air, skip straight down to roof height.
    const from = ray.y < 0 ? Math.max(1, (camera.position.y - 16) / -ray.y) : 1;
    for (let t = from; t < from + 90; t += 0.15) {
      const x = camera.position.x + ray.x * t, z = camera.position.z + ray.z * t;
      if (camera.position.y + ray.y * t > ground(x, z)) continue;
      if (Math.hypot(x, z) > RADIUS) break;
      walker.goal = [x, z];
      shared.uGoal.value.set(x, z, 0);
      goalAge = 0;
      started();
      break;
    }
  };
  const lift = (e: PointerEvent) => {
    let still = false;
    if (e.pointerId === stick.id) {
      still = stick.far <= 6;
      letGo();
    } else {
      const f = fingers.get(e.pointerId);
      fingers.delete(e.pointerId);
      if (fingers.size === 2) pinch = spread();
      if (!fingers.size) canvas.classList.remove('is-looking');
      still = !!f && f.far <= 8;
    }
    // A tap, not a drag, and not part of a two- or three-finger gesture.
    if (still && most === 1 && e.type === 'pointerup') walkTo(e);
  };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoomBy(Math.exp(e.deltaY * 0.0011)); }, { passive: false });

  // Three fingers, tapped together anywhere on the picture, hide or bring back the controls.
  const down = new Map<number, [number, number]>();
  let most = 0, since = 0;
  root.addEventListener('pointerdown', (e) => {
    if (!down.size) { most = 0; since = e.timeStamp; }
    down.set(e.pointerId, [e.clientX, e.clientY]);
    most = Math.max(most, down.size);
    if (down.size > 2 && stick.far <= 6) letGo();
  }, true);
  root.addEventListener('pointermove', (e) => {
    const p = down.get(e.pointerId);
    if (p && most > 1 && Math.hypot(e.clientX - p[0], e.clientY - p[1]) > 26) most = 9;
  }, true);
  const up = (e: PointerEvent) => {
    if (!down.delete(e.pointerId) || down.size) return;
    if (most === 3 && e.type === 'pointerup' && e.timeStamp - since < 800) strip(!bare);
  };
  addEventListener('pointerup', up, { signal });
  addEventListener('pointercancel', up, { signal });

  function setView(next: number) {
    view = next;
    const [name, node] = VIEWS[view];
    setIcon(bView, node, 20);
    bView.querySelector('span')!.textContent = name;
    bView.setAttribute('aria-label', `View: ${name}`);
    pitch = view === EYE ? 0.02 : 0.17;
    // Always go up to the whole town; tall screens look down more steeply, which fills them better.
    if (view === BIRD) { zoom = 1; tilt = cssW < cssH * 0.8 ? 1.12 : 0.92; }
  }
  bView.addEventListener('click', () => setView((view + 1) % VIEWS.length));
  addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest('input, textarea, select')) return;
    if (e.code === 'KeyV') setView((view + 1) % VIEWS.length);
    else if (e.code === 'KeyH') strip(!bare);
  }, { signal });

  // ── Where am I ────────────────────────────────────────────────────────────
  let lastWhere = '';
  function locate() {
    const { x, z } = walker, fx = Math.sin(yaw), fz = Math.cos(yaw);
    let best = Infinity, at = '';
    for (const l of labels) {
      const dx = l.x - x, dz = l.z - z, d = Math.hypot(dx, dz), ahead = (dx * fx + dz * fz) / (d || 1), s = d * (1.35 - ahead * 0.55);
      if (s < best && d < 17) { best = s; at = l.at; }
    }
    let road = roadAt(x, z)?.name;
    for (let r = 2; !road && r < 16; r += 2) for (let k = 0; k < 12 && !road; k++) road = roadAt(x + Math.cos((k / 12) * TAU) * r, z + Math.sin((k / 12) * TAU) * r)?.name;
    const next = `${at}|${road ?? ''}`;
    if (next === lastWhere) return;
    lastWhere = next;
    const title = at ? at.replace(/^the /, 'The ') : (road ?? 'Balmain');
    where.textContent = title;
    street.textContent = at ? (road && !at.includes(road) ? `On ${road}` : 'Balmain') : road ? 'Balmain' : 'Behind the houses';
  }
  const townMap = new TownMap(plan, 260);
  plan.addEventListener('click', (e) => {
    const [x, z] = townMap.at(e);
    let near = -1, d = 14;
    PLACES.forEach((p, i) => { const q = Math.hypot(p.x - x, p.z - z); if (q < d) { d = q; near = i; } });
    if (near >= 0) visit(near);
  });

  // ── The loop ──────────────────────────────────────────────────────────────
  const hub = new THREE.Vector3(), perch = new THREE.Vector3(), to = new THREE.Vector3(), dir = new THREE.Vector3(), aim = new THREE.Vector3();
  let slow = 0, frames = 0;
  function step(dt: number) {
    clock += dt;
    if (keys.has('q')) { yaw += dt * 1.9; looked = clock; }
    if (keys.has('e')) { yaw -= dt * 1.9; looked = clock; }
    // Forward is away from the camera; right is screen right.
    let f = (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0) - stick.y, r = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0) + stick.x;
    const l = Math.hypot(f, r);
    if (l > 1) { f /= l; r /= l; }
    const s = Math.sin(yaw), c = Math.cos(yaw), run = keys.has('run') || Math.hypot(stick.x, stick.y) > 0.96;
    walker.update(dt, s * f - c * r, c * f + s * r, run);
    // The view swings round to follow, unless you've just turned it yourself.
    if (walker.speed > 0.6 && clock - looked > 1.1 && !fingers.size && view !== BIRD) yaw += Math.sin(walker.face - yaw) * Math.min(1, dt * (walker.goal ? 1.5 : 1.15));

    eyeMix += ((view === EYE ? 1 : 0) - eyeMix) * (calm ? 1 : Math.min(1, dt * 6));
    camY += (walker.y - camY) * Math.min(1, dt * 9);
    const cp = Math.cos(pitch), head = 1.18 + eyeMix * 0.42;
    aim.set(walker.x, camY + head, walker.z);
    dir.set(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp);
    const full = dist * (1 - eyeMix), room = full > 0.5 ? walker.sight(aim.x, aim.y, aim.z, dir.x, dir.y, dir.z, full) : full;
    reach = room < reach ? room : reach + (room - reach) * Math.min(1, dt * 4);
    camera.position.copy(aim).addScaledVector(dir, reach);
    camera.position.y = Math.max(camera.position.y, ground(camera.position.x, camera.position.z) + 0.3);
    to.copy(aim).addScaledVector(dir, -6);
    to.y += 1.15 * (1 - eyeMix);

    // Up to the bird's perch and back down again.
    birdMix = calm ? +(view === BIRD) : clamp(birdMix + (view === BIRD ? dt : -dt) / 1.1, 0, 1);
    const k = birdMix * birdMix * (3 - 2 * birdMix), high = fit * zoom;
    if (k > 0) {
      // Zoomed right out the town sits still; closer in, the view follows you.
      const mine = 1 - 0.85 * clamp((zoom - 0.35) / 0.65, 0, 1), flatly = Math.cos(tilt) * high;
      // Things further off look smaller, so aim a little short of the middle.
      const short = 0.13 * flatly * (1 - mine);
      hub.set(walker.x * mine - s * short, camY, walker.z * mine - c * short);
      perch.set(hub.x - s * flatly, hub.y + Math.sin(tilt) * high, hub.z - c * flatly);
      camera.position.lerp(perch, k);
      to.lerp(hub, k);
    }
    camera.lookAt(to);
    const near = 0.12 + k * k * high * 0.08;
    if (near !== camera.near) {
      camera.near = picture.uniforms.uNear.value = near;
      camera.updateProjectionMatrix();
    }
    const big = 1 + k * Math.max(0, high / 36 - 1);
    shared.uBig.value = big;
    shared.uAir.value = 1 - 0.86 * k;
    walker.pace = 1 + k * 1.4;

    pin.classList.toggle('is-on', birdMix > 0.6);
    if (k > 0) {
      camera.updateMatrixWorld();
      hub.set(walker.x, walker.y + 1.35 * big, walker.z).project(camera);
      pin.style.transform = `translate(${((hub.x * 0.5 + 0.5) * cssW).toFixed(1)}px, ${((0.5 - hub.y * 0.5) * cssH).toFixed(1)}px)`;
    }

    const seen = reach > 0.9 || k > 0.1;
    painter.root.visible = seen;
    painter.root.position.set(walker.x, walker.y, walker.z);
    painter.root.rotation.y = walker.face;
    painter.root.scale.setScalar(big);
    dog.root.scale.setScalar(big);
    painter.update(dt, walker.speed, calm);
    const hx = Math.sin(walker.face) * big, hz = Math.cos(walker.face) * big;
    dog.update(dt, walker.x - hx * 0.35 + hz * 0.78, walker.z - hz * 0.35 - hx * 0.78, walker.x + hx * 2, walker.z + hz * 2, ground, calm);
    birds.update(dt, walker.x, walker.z, calm);
    shared.uWho.value.set(walker.x, walker.y + 0.7 * big, walker.z, seen ? 1 : 0);
    shared.uDog.value.set(dog.at.x, dog.root.position.y, dog.at.y);
    goalAge = Math.min(1, goalAge + dt * 1.6);
    shared.uGoal.value.z = goalAge;
    if (!calm) shared.uTime.value += dt;
    if ((tick += dt) > 0.2) {
      tick = 0;
      locate();
      if (open === pMap) townMap.draw(walker.x, walker.z, yaw);
    }
  }

  let raf = 0, last = performance.now(), dead = false;
  function loop(now: number) {
    if (dead) return;
    raf = requestAnimationFrame(loop);
    const ms = now - last;
    last = now;
    step(Math.min(ms / 1000, 0.05));
    // Trade sharpness for smoothness on slower devices.
    if (ms < 250) { slow += ms; frames++; }
    if (frames === 45) {
      const mean = slow / frames;
      slow = frames = 0;
      const was = detail;
      if (mean > 22 && detail > 0.5) detail = Math.max(0.5, detail * 0.84);
      else if (mean < 11 && detail < 1) detail = Math.min(1, detail * 1.07);
      if (was !== detail) resize();
    }
    draw();
  }
  locate();
  step(0.016);
  draw();
  bMap.addEventListener('click', () => townMap.draw(walker.x, walker.z, yaw));
  root.classList.add('is-ready');
  cover.setAttribute('aria-hidden', 'true');
  raf = requestAnimationFrame((t) => { last = t; loop(t); });
  if (query.has('debug')) Object.assign(window, { __darling: { walker, solids, trunks, visit, step, draw, setLight, renderer, tris, leaves: leaves.col.length / 3, view: (x: number, z: number, y: number, p = pitch, d = dist) => { walker.jump(x, z, y); camY = walker.y; dog.place(walker.x + Math.cos(y), walker.z - Math.sin(y), y); yaw = y; pitch = p; dist = reach = d; looked = clock + 1e6; }, stop: () => { dead = true; cancelAnimationFrame(raf); }, camera, eye: (v: boolean) => { setView(v ? EYE : FOLLOW); eyeMix = v ? 1 : 0; birdMix = 0; }, bird: (z?: number, t?: number) => { setView(BIRD); eyeMix = 0; birdMix = 1; zoom = z ?? zoom; tilt = t ?? tilt; }, state: () => ({ view, yaw, pitch, tilt, zoom, dist, stick: { ...stick }, birdMix, near: camera.near, goal: walker.goal }) } });

  return () => {
    dead = true;
    clearTimeout(fade);
    cancelAnimationFrame(raf);
    watch.disconnect();
    scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose?.(); });
    quad.geometry.dispose();
    for (const x of [depthWorld, depthLeaf, wash, picture, mask, skyline, lettering.atlas, shadowRT, shadowRT.depthTexture, main, main.depthTexture, washRT]) x?.dispose();
    shared.tShadow.value = null;
    renderer.dispose();
    renderer.forceContextLoss();
    root.remove();
  };
};
