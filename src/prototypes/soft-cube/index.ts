import * as THREE from 'three';
import { Hand, Smartphone, Vibrate } from 'lucide';
import { h, useStyles } from '../../lib/dom';
import { setBusy } from '../../lib/feedback';
import { icon, type IconNode } from '../../lib/icon';
import { keepAwake, requestMotion, screenAngle, waitForMotion } from '../../lib/sensors';
import type { MountFn } from '../../types';
import { DEFAULT_FEEL, SoftBody } from './physics';
import { drawer } from './drawer';
import { motionAngle, rotateSample } from './motion';
import { impactFeedback } from './feedback';
import { createRoom } from './room';
import type { Quality, Skin, SkinDef, SkinFrame, SkinStep } from './skins/types';
import css from './style.css?inline';

// ---- look ----
const CUBE_SIZE = 0.9; // room units; the room's short side is 2
const CUBE_RADIUS = CUBE_SIZE * 0.2;
// Use the same bevel for the surface and the body's support function.
// Rock supplies its own convex support. Soft fluids deform beyond this rest hull.
const CORNERS: Record<string, number> = {
  timber: .036, prism: .125, opal: .24, kintsugi: .087, mercury: .31,
  lava: .115, moss: .13, snow: .145, honey: .22, plasma: .255, galaxy: .21,
};
const EYE_DISTANCE = 2.75; // from the open front of the room
const ROOM_DEPTH = 2;

// ---- feel ----
const GRAVITY = 7; // room units/s² when the Gravity option is on
const TILT_GAIN = 1.7; // room units/s² per m/s² of change in gravity's direction
const SHAKE_GAIN = 1.3; // … per m/s² of the phone's own acceleration
const DEPTH_GAIN = 0.6; // pushes toward / away from you are scaled down (the room is shallow)
const TILT_MEMORY = 0.55; // s; a held tilt stops pushing after about this long
const SPIN_GAIN = 1.45; // how much of the phone's rotation the cube is left behind by
const PARALLAX = 0.55; // how far the view swings when you turn the phone
const PARALLAX_MEMORY = 1.6; // s
const SENSOR_STALE = 120; // ms without a motion event before its last sample stops counting
const FLING_WINDOW = 100; // ms of pointer travel that decide the throw on release
const FLING_MAX = 8; // room units / s
const SHAKE_REACH = 0.05; // room units the eye moves for shake(1)
const SHAKE_DECAY = 0.05; // s time constant: gone in ~150 ms

// ---- quality tiers: 0 low, 1 standard, 2 high ----
const DPR_CAP = [1.25, 1.5, 2] as const;
const QUALITY_WINDOW = 1500; // ms of frames averaged before judging
const SLOW_FRAME = 22; // ms average: step down
const FAST_FRAME = 12; // ms average: clearly room to spare
const STEADY_FRAME = 17.6; // ms average: holding 60 Hz without drops

const DEG = Math.PI / 180;
const NO_GLOW = new THREE.Vector3();

// Every file in skins/ that default-exports a SkinDef shows up in the picker.
const SKINS = Object.values(import.meta.glob<{ default?: SkinDef }>('./skins/*.ts', { eager: true }))
  .map((m) => m.default)
  .filter((d): d is SkinDef => !!d && typeof d.create === 'function')
  .sort((a, b) => a.order - b.order);

export const mount: MountFn = (root, { slug, signal }) => {
  useStyles(css, signal);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- renderer ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  // Deep link: #/soft-cube?skin=lava&quality=2 (quality pins the tier and turns adapting off)
  const params = new URLSearchParams(location.hash.split('?')[1] ?? '');

  const pinned = /^[012]$/.test(params.get('quality') ?? '');
  let quality: Quality = pinned ? (Number(params.get('quality')) as Quality) : matchMedia('(pointer: fine)').matches ? 2 : 1;
  renderer.setPixelRatio(Math.min(devicePixelRatio, DPR_CAP[quality]));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.domElement.className = 'sc-canvas';

  const hintIcon = h('span', { class: 'sc-hint-icon' });
  const hintText = h('span', {});
  const hint = h('p', { class: 'sc-hint', role: 'status' }, hintIcon, hintText);
  const motionBtn = h(
    'button',
    { class: 'sc-btn', type: 'button', hidden: true },
    icon(Vibrate, 20),
    h('span', {}, 'Enable motion'),
  );
  const library = drawer(SKINS, params, signal, id => setSkin(id));
  const { options } = library;
  const feedback = impactFeedback(options, root, signal);
  const wrap = h('div', { class: 'sc' }, renderer.domElement, h('div', { class: 'sc-dock' }, hint, motionBtn), library.toggle, library.panel);
  root.append(wrap);

  let interacted = false; // the hint steps aside once the cube has been moved
  let stirred = 0;
  const setHint = (node: IconNode, text: string) => {
    hintIcon.replaceChildren(icon(node, 16));
    hintText.textContent = text;
    interacted = false;
    stirred = 0;
    wrap.classList.remove('has-interacted');
  };

  // ---------- scene ----------
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  camera.matrixAutoUpdate = true;

  const cubeColor = new THREE.Color();
  const room = createRoom(cubeColor, CUBE_SIZE / 2);
  room.prepare(renderer);
  scene.add(room.mesh);
  const bakeScene = new THREE.Scene();

  // The cube is lit by the room itself: bake the room (without the cube) into an
  // environment map whenever the room changes shape.
  let pmrem = new THREE.PMREMGenerator(renderer);
  let lost = false;
  let envTarget: THREE.WebGLRenderTarget | null = null;
  const bakeEnvironment = () => {
    if (lost) return;
    // Only the bare room goes into the bake: no cube, no skin extras.
    bakeScene.add(room.mesh);
    room.uniforms.uBoxOn.value = 0;
    room.uniforms.uPost.value = 0;
    const next = pmrem.fromScene(bakeScene, 0, 0.05, 40);
    room.uniforms.uBoxOn.value = 1;
    room.uniforms.uPost.value = 1;
    scene.add(room.mesh);
    envTarget?.dispose();
    envTarget = next;
    scene.environment = next.texture;
  };

  // ---------- room & camera ----------
  const body = new SoftBody(CUBE_SIZE / 2 - CUBE_RADIUS, CUBE_RADIUS);
  const half = new THREE.Vector3(1, 1, ROOM_DEPTH / 2);
  const bounds = new THREE.Vector3();
  const eye = new THREE.Vector2(); // off-axis eye offset, room units
  const eyeGoal = new THREE.Vector2();
  const kick = new THREE.Vector2(); // camera knock from skin.shake(), decays to nothing
  const shake = (amount: number) => {
    if (!options.shake || reducedMotion.matches || !(amount > 0)) return;
    const a = Math.min(1, amount) * SHAKE_REACH;
    if (a <= kick.length()) return;
    const t = Math.random() * Math.PI * 2;
    kick.set(Math.cos(t) * a * 0.6, Math.sin(t) * a);
  };

  // The open front of the room is pinned to the edges of the screen; moving the
  // eye skews the frustum, so the room behaves like a box behind the glass.
  const updateCamera = () => {
    const near = 0.1;
    const s = near / EYE_DISTANCE;
    const ex = eye.x + kick.x;
    const ey = eye.y + kick.y;
    camera.position.set(ex, ey, half.z + EYE_DISTANCE);
    camera.projectionMatrix.makePerspective(
      (-half.x - ex) * s,
      (half.x - ex) * s,
      (half.y - ey) * s,
      (-half.y - ey) * s,
      near,
      60,
    );
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  };

  // Keep two independent contacts so a ricochet can light the next wall
  // while the previous breach is still closing.
  const strikes = room.uniforms.uStrikes.value as THREE.Vector4[];
  const ages = room.uniforms.uAges.value as THREE.Vector2;
  const environments: Record<string, number> = { galaxy: 1, plasma: 2, aurora: 3, water: 4, prism: 5 };
  const resetStrikes = () => ages.set(10, 10);
  let skin: Skin | null = null;
  let bakeTimer = 0;
  let baked = false;
  let lastW = 0;
  let lastH = 0;
  // Runs for a new container size (the room changes shape) or, forced, a new pixel ratio.
  const resize = (force = false) => {
    const w = Math.max(1, wrap.clientWidth);
    const hgt = Math.max(1, wrap.clientHeight);
    const reshaped = w !== lastW || hgt !== lastH;
    if (!reshaped && !force) return; // e.g. the ResizeObserver's first delivery
    lastW = w;
    lastH = hgt;
    renderer.setSize(w, hgt, false);
    renderer.getDrawingBufferSize(room.uniforms.uRes.value as THREE.Vector2);
    if (!reshaped) return;
    const aspect = w / hgt;
    half.set(aspect >= 1 ? aspect : 1, aspect >= 1 ? 1 : 1 / aspect, ROOM_DEPTH / 2);
    const reach = CUBE_SIZE * 0.05; // a pull can press the cube right into a wall (the body stops it)
    bounds.set(half.x - reach, half.y - reach, half.z - reach);
    room.resize(half);
    updateCamera();
    resetStrikes();
    body.resetContacts();
    skin?.resize?.(half);
    clearTimeout(bakeTimer);
    if (baked) bakeTimer = window.setTimeout(bakeEnvironment, 120);
    else {
      bakeEnvironment();
      baked = true;
    }
  };
  const ro = new ResizeObserver(() => resize());
  ro.observe(wrap);
  resize();

  const setQuality = (next: Quality) => {
    if (next === quality) return;
    quality = next;
    renderer.setPixelRatio(Math.min(devicePixelRatio, DPR_CAP[quality]));
    resize(true);
    room.setQuality(quality);
  };
  room.setQuality(quality);

  // ---------- body ----------
  // Arrive: rise into place with a slow turn.
  body.pos.set(0, -0.32, -0.1);
  body.quat.setFromEuler(new THREE.Euler(0.1, -0.5, 0));
  const push = new THREE.Vector3();
  const home = new THREE.Vector3();

  // ---------- skins ----------
  const storeKey = `${slug}:skin`;
  let skinId = '';
  let effects: THREE.Group | undefined;
  let settleUntil = 0; // frame times are not judged while shaders compile
  const setSkin = (id: string) => {
    const def = SKINS.find((d) => d.id === id) ?? SKINS[0];
    if (!def || def.id === skinId) return;
    if (lost) { skinId = def.id; return; }
    // Build the new skin first; the old one stays until that has worked.
    const oldFeel = { ...body.feel };
    const extras = new THREE.Group();
    Object.assign(body.feel, DEFAULT_FEEL);
    const radius = CORNERS[def.id] ?? CUBE_RADIUS;
    let next: Skin;
    try {
      next = def.create({
        scene: extras,
        renderer,
        size: CUBE_SIZE,
        radius,
        half,
        feel: body.feel,
        reducedMotion: reducedMotion.matches,
        quality,
        shake,
        cue: (event, x, strength) => feedback.cue(event, x / half.x, strength, reducedMotion.matches),
      });
    } catch (err) {
      console.error(`Soft Cube: the "${def.id}" skin failed to start`, err);
      Object.assign(body.feel, oldFeel);
      // The failed material never enters the scene. Release its staged resources.
      extras.traverse((item) => {
        if (!(item instanceof THREE.Mesh || item instanceof THREE.Points)) return;
        if (item instanceof THREE.InstancedMesh) item.dispose();
        item.geometry.dispose();
        for (const mat of [item.material].flat()) mat.dispose();
      });
      return;
    }
    if (skin) {
      scene.remove(skin.object);
      skin.dispose();
    }
    effects?.removeFromParent();
    effects = extras;
    scene.add(extras);
    feedback.stop();
    skin = next;
    skinId = def.id;
    room.uniforms.uSnow.value = skinId === 'snow' ? 1 : 0;
    room.uniforms.uEnvironment.value = environments[skinId] ?? 0;
    resetStrikes();
    library.select(skinId);
    // The new material starts undeformed and unstuck; where it is and how it moves carry over.
    body.resetMaterial(radius);
    settleUntil = performance.now() + 1000;
    skin.object.matrixAutoUpdate = false;
    scene.add(skin.object);
    try {
      localStorage.setItem(storeKey, def.id);
    } catch {
      /* private mode */
    }
  };
  const wanted = params.get('skin');
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(storeKey);
  } catch {
    /* private mode */
  }
  setSkin(wanted ?? stored ?? SKINS[0]?.id ?? '');

  const restBase = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.46, 0.62, 0.0, 'XYZ'));
  const restPose = new THREE.Quaternion();
  const turn = new THREE.Quaternion();
  const UP = new THREE.Vector3(0, 1, 0);
  let turnAngle = 0;

  // ---------- motion sensors ----------
  // Free-body acceleration in the screen's frame (x right, y up, z toward you).
  // iOS reports gravity with the opposite sign to the spec (and Android).
  const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const gravity = new THREE.Vector3(); // gravity's direction in the device frame, m/s²
  const gravityBase = new THREE.Vector3(); // slow follower: what "level" currently means
  const linear = new THREE.Vector3(); // the phone's own acceleration
  const rate = new THREE.Vector3(); // rotation rate, rad/s
  const lastRate = new THREE.Vector3();
  const lean = new THREE.Vector2(); // leaky integral of the rotation, for parallax
  let haveMotion = false;
  let motionTime = 0; // when the last sensor sample arrived
  let motionPrimed = false;
  let announced = false;

  // Browsers disagree on which of rotationRate's alpha / beta / gamma is which axis
  // (and the spec has changed its mind), so don't assume: a turning phone sees gravity
  // swing by -ω × g, and only the right assignment of axes predicts that swing. Score
  // every assignment against the accelerometer and use the one that fits. Until one
  // has been picked the gyro is ignored.
  const GYRO_MAPS: [number, number, number, number][] = [];
  for (const p of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
    GYRO_MAPS.push([p[0], p[1], p[2], 1], [p[0], p[1], p[2], -1]);
  }
  const gyroError = GYRO_MAPS.map(() => 0);
  const prevGravity = new THREE.Vector3();
  let gyroEvidence = 0; // radians turned while scoring
  let gyroMap = 0;
  let gyroKnown = false;
  let gyroTime = 0;
  const learnGyroAxes = (raw: number[], dt: number) => {
    const speed = Math.hypot(raw[0], raw[1], raw[2]);
    if (speed < 0.25 || prevGravity.lengthSq() < 1) return; // too still to tell anything
    const keep = Math.exp(-dt / 15); // forget slowly, so a bad early guess can be corrected
    const gx = prevGravity.x;
    const gy = prevGravity.y;
    const gz = prevGravity.z;
    const dx = (gravity.x - gx) / dt;
    const dy = (gravity.y - gy) / dt;
    const dz = (gravity.z - gz) / dt;
    let best = 0;
    for (let i = 0; i < GYRO_MAPS.length; i++) {
      const m = GYRO_MAPS[i];
      const wx = raw[m[0]] * m[3];
      const wy = raw[m[1]] * m[3];
      const wz = raw[m[2]] * m[3];
      // residual of  dg/dt = -(ω × g)
      const ex = dx + (wy * gz - wz * gy);
      const ey = dy + (wz * gx - wx * gz);
      const ez = dz + (wx * gy - wy * gx);
      gyroError[i] = gyroError[i] * keep + (ex * ex + ey * ey + ez * ez) * dt;
      if (gyroError[i] < gyroError[best]) best = i;
    }
    gyroEvidence = gyroEvidence * keep + speed * dt;
    if (gyroEvidence > 0.5) {
      gyroMap = best;
      gyroKnown = true;
    }
  };

  let angle = 0;
  let basis = '';
  let checkUntil = 0;
  const resetBasis = () => { basis = ''; };
  window.addEventListener('orientationchange', resetBasis, { signal });
  screen.orientation?.addEventListener('change', resetBasis, { signal });

  addEventListener(
    'devicemotion',
    (e) => {
      const g = e.accelerationIncludingGravity;
      if (!g || g.x == null || g.y == null || g.z == null) return;
      const a = e.acceleration;
      const lx = a?.x ?? 0;
      const ly = a?.y ?? 0;
      const lz = a?.z ?? 0;
      linear.set(lx, ly, lz);
      // The spec (and Android) report gravity as the reaction to it; iOS reports it directly.
      const sign = IOS ? 1 : -1;
      gravity.set(sign * (g.x - lx), sign * (g.y - ly), sign * (g.z - lz));
      const reported = screenAngle();
      const legacy = window.orientation;
      const landscape = innerWidth > innerHeight;
      const nextBasis = [reported, legacy, landscape, options.axes].join('/');
      const now = performance.now();
      const changed = basis !== nextBasis || now - motionTime > 1000;
      // Safari can deliver an old sample immediately after rotating.
      // Recheck once after the screen and sensor streams have settled.
      if (changed || (checkUntil && now >= checkUntil)) {
        checkUntil = changed ? now + 300 : 0;
        const previous = angle;
        angle = options.axes === 'auto'
          ? motionAngle(reported, legacy, landscape, gravity.x, gravity.y, changed ? undefined : previous)
          : Number(options.axes);
        basis = nextBasis;
        if (changed || previous !== angle) {
          motionPrimed = false;
          lean.set(0, 0);
          gyroTime = 0;
        }
      }
      const r = e.rotationRate;
      if (r && r.alpha != null) {
        const dt = (now - gyroTime) / 1000;
        gyroTime = now;
        const raw = [r.alpha * DEG, (r.beta ?? 0) * DEG, (r.gamma ?? 0) * DEG];
        if (dt > 0.002 && dt < 0.1) learnGyroAxes(raw, dt);
        prevGravity.copy(gravity);
        const m = GYRO_MAPS[gyroMap];
        if (gyroKnown) rate.set(raw[m[0]] * m[3], raw[m[1]] * m[3], raw[m[2]] * m[3]);
        else rate.set(0, 0, 0);
        rotateSample(rate, angle);
      } else rate.set(0, 0, 0);
      rotateSample(linear, angle);
      rotateSample(gravity, angle);
      haveMotion = true;
      motionTime = now;
    },
    { signal },
  );

  const sensorsReady = (live: boolean, denied = false) => {
    motionBtn.hidden = true;
    if (live) {
      setHint(Smartphone, 'Tilt or shake your phone');
      void keepAwake(signal);
    } else if (denied) {
      setHint(Hand, 'Motion access was blocked. Drag to pull the cube, or reload to try again');
    } else {
      setHint(Hand, 'Drag to pull the cube');
    }
  };

  // Android streams motion data straight away. iOS (and some other browsers) only
  // hand it out after a tap, so offer a button if nothing arrives on a touch device.
  const canAsk =
    typeof DeviceMotionEvent !== 'undefined' &&
    typeof (DeviceMotionEvent as unknown as { requestPermission?: unknown }).requestPermission === 'function';
  setHint(Hand, 'Drag to pull the cube');
  void waitForMotion(signal, 1200).then((live) => {
    if (signal.aborted || live) return; // the render loop announces live sensors
    if (canAsk && matchMedia('(pointer: coarse)').matches) motionBtn.hidden = false;
  });
  motionBtn.addEventListener(
    'click',
    async () => {
      setBusy(motionBtn, true);
      const perm = await requestMotion(); // must be the first await inside the tap
      if (signal.aborted) return;
      const live = perm === 'granted' && (await waitForMotion(signal));
      if (signal.aborted) return;
      setBusy(motionBtn, false);
      if (!live) sensorsReady(false, perm === 'denied');
    },
    { signal },
  );

  // ---------- pointer: press and drag to pull the cube ----------
  const canvas = renderer.domElement;
  const grab = new THREE.Vector3();
  let grabbing = false;
  let grabId = -1;
  const lastPointer = new THREE.Vector2();
  const rawPointer = new THREE.Vector2(); // where the pointer is in the room, before clamping
  // The pointer's recent path (ms, x, y), so a release can throw with its real velocity.
  const TRAIL = 12;
  const trail = new Float64Array(TRAIL * 3);
  let trailAt = 0;
  let trailLen = 0;
  const trailPush = (t: number) => {
    trail[trailAt * 3] = t;
    trail[trailAt * 3 + 1] = rawPointer.x;
    trail[trailAt * 3 + 2] = rawPointer.y;
    trailAt = (trailAt + 1) % TRAIL;
    trailLen = Math.min(TRAIL, trailLen + 1);
  };
  const markInteracted = () => {
    if (interacted) return;
    interacted = true;
    wrap.classList.add('has-interacted');
  };
  const pointerToRoom = (e: PointerEvent, out: THREE.Vector3) => {
    const r = canvas.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = 1 - ((e.clientY - r.top) / r.height) * 2;
    // Ray from the eye through that point on the open front, down to the cube's depth plane.
    const ex = eye.x;
    const ey = eye.y;
    const ez = half.z + EYE_DISTANCE;
    const t = ez / (ez - half.z);
    out.set(ex + (nx * half.x - ex) * t, ey + (ny * half.y - ey) * t, 0);
    rawPointer.set(out.x, out.y);
    out.x = Math.max(-bounds.x, Math.min(bounds.x, out.x));
    out.y = Math.max(-bounds.y, Math.min(bounds.y, out.y));
  };
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (grabbing) return;
      grabbing = true;
      grabId = e.pointerId;
      canvas.setPointerCapture(e.pointerId);
      pointerToRoom(e, grab);
      // Cast once against the visible mesh so a held dent follows the grabbed surface.
      if ((skinId === 'soft' || skinId === 'timber') && skin) {
        const r = canvas.getBoundingClientRect();
        const pointer = new THREE.Vector2(2 * (e.clientX - r.left) / r.width - 1, 1 - 2 * (e.clientY - r.top) / r.height);
        const ray = new THREE.Raycaster();
        ray.setFromCamera(pointer, camera);
        const hit = ray.intersectObject(skin.object, true)[0];
        body.grabLocal = hit ? skin.object.worldToLocal(hit.point) : null;
      }
      lastPointer.set(grab.x, grab.y);
      trailLen = 0;
      trailPush(e.timeStamp);
      wrap.classList.add('is-grabbing');
      markInteracted();
    },
    { signal },
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (grabbing && e.pointerId === grabId) {
        pointerToRoom(e, grab);
        trailPush(e.timeStamp);
        // Dragging across the cube rolls it, like brushing a ball with your hand.
        const roll = 2.2 / Math.max(0.05, body.feel.mass);
        const dx = grab.x - lastPointer.x;
        const dy = grab.y - lastPointer.y;
        body.spin.x -= dy * roll;
        body.spin.y += dx * roll;
        lastPointer.set(grab.x, grab.y);
      } else if (e.pointerType === 'mouse' && !haveMotion && !reducedMotion.matches) {
        const r = canvas.getBoundingClientRect();
        eyeGoal.set(((e.clientX - r.left) / r.width - 0.5) * 0.7, (0.5 - (e.clientY - r.top) / r.height) * 0.5);
      }
    },
    { signal },
  );
  // Throw: give the body the pointer's velocity over its last 60-100 ms, so a fast short
  // flick counts even though the grab spring had no time to wind the body up.
  const fling = (now: number) => {
    let oldest = -1;
    for (let n = 1; n <= trailLen; n++) {
      const i = (trailAt - n + TRAIL) % TRAIL;
      if (now - trail[i * 3] > FLING_WINDOW) break;
      oldest = i;
    }
    if (oldest < 0) return;
    const span = (now - trail[oldest * 3]) / 1000;
    if (span < 0.012) return; // not enough path to measure (or the pointer had stopped)
    let vx = (rawPointer.x - trail[oldest * 3 + 1]) / span;
    let vy = (rawPointer.y - trail[oldest * 3 + 2]) / span;
    const sp = Math.hypot(vx, vy);
    if (sp < 0.6) return;
    const lim = Math.min(sp, FLING_MAX) / sp;
    vx *= lim;
    vy *= lim;
    // Only ever add to the throw; a heavy or unresponsive material takes up less of it.
    if (body.vel.x * vx + body.vel.y * vy >= vx * vx + vy * vy) return;
    const k = Math.min(1, Math.max(0, body.feel.grabResponse) / Math.max(0.05, body.feel.mass));
    body.vel.x += (vx - body.vel.x) * k;
    body.vel.y += (vy - body.vel.y) * k;
  };
  // The one way a grab ends: pointer up (a throw), or anything that takes the pointer away.
  const endGrab = (throwAt = -1) => {
    if (!grabbing) return;
    const id = grabId;
    grabbing = false;
    body.grabLocal = null;
    grabId = -1;
    wrap.classList.remove('is-grabbing');
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    if (throwAt >= 0) fling(throwAt);
  };
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerId !== grabId) return;
      pointerToRoom(e, grab);
      endGrab(e.timeStamp);
    },
    { signal },
  );
  const dropPointer = (e: PointerEvent) => e.pointerId === grabId && endGrab();
  canvas.addEventListener('pointercancel', dropPointer, { signal });
  canvas.addEventListener('lostpointercapture', dropPointer, { signal });
  addEventListener('blur', () => endGrab(), { signal });
  canvas.addEventListener('pointerleave', () => !haveMotion && eyeGoal.set(0, 0), { signal });

  // ---------- loop ----------
  const boxInv = room.uniforms.uBoxInv.value as THREE.Matrix4;
  let raf = 0;
  let last = performance.now();
  let time = 0;

  // One simulation clock: the body and the skin both advance by this frame's dt.
  const skinStep: SkinStep = { dt: 0, body };
  const fall = new THREE.Vector3();
  const stepInput = {
    push,
    gravity: null as THREE.Vector3 | null,
    grab: null as THREE.Vector3 | null,
    room: half,
    home,
    restPose,
    beforeStep: (h: number) => {
      if (!skin?.fixedUpdate) return;
      skinStep.dt = h;
      skin.fixedUpdate(skinStep);
    },
  };
  const skinFrame: SkinFrame = { dt: 0, time: 0, body, eye: camera.position, reducedMotion: false, quality };

  // Adaptive quality: average the frame time over a window; step down when it is slow, and
  // back up only after a good long steady spell, waiting twice as long after every fall.
  let qSum = 0;
  let qCount = 0;
  let qGood = 0;
  let qChanged = 0;
  let qUpAfter = 0;
  let qUpDelay = 10000;
  const judgeQuality = (now: number, ms: number) => {
    if (pinned || ms > 250 || document.hidden || now < settleUntil) {
      qSum = qCount = 0;
      return;
    }
    qSum += ms;
    qCount++;
    if (qSum < QUALITY_WINDOW) return;
    const avg = qSum / qCount;
    qSum = qCount = 0;
    if (avg > SLOW_FRAME) {
      qGood = 0;
      if (quality > 0 && now - qChanged > 3000) {
        setQuality((quality - 1) as Quality);
        qChanged = now;
        qUpAfter = now + qUpDelay;
        qUpDelay = Math.min(qUpDelay * 2, 120000);
      }
    } else if (quality < 2 && now > qUpAfter) {
      // A 60 Hz screen never shows less than 16.7 ms, so a long run of unbroken frames counts too.
      qGood = avg < FAST_FRAME ? qGood + 2 : avg < STEADY_FRAME ? qGood + 1 : 0;
      if (qGood >= 6) {
        qGood = 0;
        setQuality((quality + 1) as Quality);
        qChanged = now;
        qUpAfter = now + 6000;
      }
    }
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (lost) return;
    judgeQuality(now, now - last);
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    time += dt;
    const calm = reducedMotion.matches;

    // ---- what the phone is doing ----
    push.set(0, 0, 0);
    // A sensor that has gone quiet must not keep pushing with its last sample.
    if (haveMotion && now - motionTime > SENSOR_STALE) {
      const fade = Math.exp(-dt / 0.04);
      linear.multiplyScalar(fade);
      push.copy(linear).multiplyScalar(-SHAKE_GAIN);
      push.multiplyScalar(options.sensitivity);
      push.z *= DEPTH_GAIN;
      eyeGoal.multiplyScalar(fade);
      lean.multiplyScalar(fade);
      gravityBase.lerp(gravity, 1 - fade);
      rate.set(0, 0, 0);
      lastRate.set(0, 0, 0);
      motionPrimed = false; // fresh data starts from a clean baseline
    }
    if (haveMotion && now - motionTime <= SENSOR_STALE) {
      if (!announced) {
        announced = true;
        sensorsReady(true);
      }
      if (!motionPrimed) {
        motionPrimed = true;
        gravityBase.copy(gravity);
        lastRate.copy(rate);
      }
      // Only a change in tilt pushes; the baseline follows, so a held tilt lets go.
      gravityBase.lerp(gravity, 1 - Math.exp(-dt / TILT_MEMORY));
      push.copy(gravity).sub(gravityBase).multiplyScalar(TILT_GAIN).addScaledVector(linear, -SHAKE_GAIN);
      push.multiplyScalar(options.sensitivity);
      push.z *= DEPTH_GAIN;
      // The cube floats free, so the room turns around it: it lags the phone's rotation.
      const spinGain = SPIN_GAIN / Math.max(0.05, body.feel.mass);
      body.spin.addScaledVector(rate, -spinGain).addScaledVector(lastRate, spinGain);
      lastRate.copy(rate);
      // Turning the phone moves your eye relative to the room.
      const leak = Math.exp(-dt / PARALLAX_MEMORY);
      lean.x = Math.max(-0.5, Math.min(0.5, (lean.x + rate.x * dt) * leak));
      lean.y = Math.max(-0.5, Math.min(0.5, (lean.y + rate.y * dt) * leak));
      if (calm) eyeGoal.set(0, 0);
      else eyeGoal.set(-Math.sin(lean.y) * EYE_DISTANCE * PARALLAX, Math.sin(lean.x) * EYE_DISTANCE * PARALLAX);
      if (!interacted) {
        stirred += push.length() * dt;
        if (stirred > 2.5) markInteracted();
      }
    }

    // ---- where it rests: the middle, breathing a little ----
    if (!calm) turnAngle += dt * 0.11;
    home.set(0, calm ? 0 : Math.sin(time * 0.85) * 0.035, 0);
    restPose.copy(restBase).premultiply(turn.setFromAxisAngle(UP, turnAngle));

    // Optional gravity: down the screen, or whichever way the phone says is down.
    if (options.gravity) {
      const live = haveMotion && now - motionTime <= SENSOR_STALE && gravity.lengthSq() > 1;
      if (live) fall.copy(gravity).multiplyScalar(GRAVITY / 9.81).setZ(fall.z * DEPTH_GAIN);
      else fall.set(0, -GRAVITY, 0);
      stepInput.gravity = fall;
    } else stepInput.gravity = null;
    stepInput.grab = grabbing ? grab : null;
    body.update(dt, stepInput);
    feedback.impact(skinId, body.hits, time, calm, half.x);
    ages.addScalar(dt);
    if (calm) resetStrikes();
    else if (room.uniforms.uEnvironment.value) {
      const cosmic = skinId === 'galaxy';
      const threshold = cosmic ? .62 : .42;
      if (ages.x >= (cosmic ? .26 : .3)) {
        const hit = body.hits.reduce<(typeof body.hits)[number] | undefined>(
          (best, h) => h.speed >= threshold && (!best || h.speed > best.speed) ? h : best, undefined);
        if (hit) {
          strikes[1].copy(strikes[0]);
          ages.y = ages.x;
          const power = cosmic ? Math.min(1.12,.57+.124*hit.speed) : Math.min(1,.38+.16*hit.speed);
          strikes[0].set(hit.point.x,hit.point.y,hit.point.z,power);
          ages.x = 0;
        }
      }
    }

    eye.lerp(eyeGoal, 1 - Math.exp(-dt / 0.12));
    if (calm) kick.set(0, 0);
    else kick.multiplyScalar(Math.exp(-dt / SHAKE_DECAY));
    updateCamera();
    if (skin) {
      skin.object.matrix.copy(body.matrix);
      skin.object.matrixWorldNeedsUpdate = true;
      skinFrame.dt = dt;
      skinFrame.time = time;
      skinFrame.reducedMotion = calm;
      skinFrame.quality = quality;
      skin.update(skinFrame);
      cubeColor.copy(skin.color);
      (room.uniforms.uGlow.value as THREE.Vector3).copy(skin.glow ?? NO_GLOW);
      room.uniforms.uShadowK.value = skin.shadow ?? 1;
      (room.uniforms.uBoxRad.value as THREE.Vector3).setScalar((CUBE_SIZE / 2) * (skin.shadowSize ?? 1));
      room.uniforms.uBoxRound.value = Math.min(0.8, Math.max(0, skin.shadowRound ?? body.feel.sink * 4));
      if (room.uniforms.uCaustic) room.uniforms.uCaustic.value = skin.caustic ?? 0;
    }
    boxInv.copy(body.matrix).invert();
    (room.uniforms.uBoxPos.value as THREE.Vector3).copy(body.pos);
    room.uniforms.uTime.value = time;

    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(frame);

  // Release old-context disposal handlers before Three allocates new GPU
  // objects. Keep the pose and selected material, discard transient debris.
  canvas.addEventListener('webglcontextlost', () => {
    lost = true;
    endGrab();
    clearTimeout(bakeTimer);
    scene.environment = null;
    envTarget?.dispose();
    envTarget = null;
    pmrem.dispose();
    room.dispose();
    skin?.object.removeFromParent();
    skin?.dispose();
    skin = null;
    effects?.removeFromParent();
    body.resetMaterial();
  }, { signal });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    pmrem = new THREE.PMREMGenerator(renderer);
    const selected = skinId;
    skinId = '';
    setSkin(selected);
    resetStrikes();
    bakeEnvironment();
    last = performance.now();
  }, { signal });

  // Coming back from a hidden tab shouldn't replay a jolt from stale sensor data.
  document.addEventListener(
    'visibilitychange',
    () => {
      last = performance.now();
      motionPrimed = false;
      motionTime = -Infinity;
      linear.set(0, 0, 0);
      rate.set(0, 0, 0);
      lastRate.set(0, 0, 0);
      endGrab();
    },
    { signal },
  );

  return () => {
    cancelAnimationFrame(raf);
    clearTimeout(bakeTimer);
    ro.disconnect();
    envTarget?.dispose();
    pmrem.dispose();
    skin?.dispose();
    room.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    wrap.remove();
  };
};
