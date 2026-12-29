import { swifts } from './swifts';
import { breeze } from './breeze';
import * as T from 'three';
import { daylight, skylight, shadowRange } from './light';
import { coast } from './coast';
import { waterworks } from './works';
import { clamp, type Runner, type Action } from './runner';
import { track, height, seed, districts, finale } from './course';
import type { Solid } from './collision';

export function createView(canvas: HTMLCanvasElement) {
  const gl = new T.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(69, 1, 0.082, 870);
  scene.fog = new T.FogExp2(0xa5c3df, 0.00495);
  gl.toneMapping = T.NeutralToneMapping;
  gl.toneMappingExposure = 1.14;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFShadowMap;
  gl.shadowMap.autoUpdate = false;
  const sun = new T.DirectionalLight(0xfff2db, 5.95);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(matchMedia('(pointer: coarse)').matches ? 1536 : 3072);
  Object.assign(sun.shadow.camera, { near: 1, far: 204, left: -61, right: 61, top: 61, bottom: -61 });
  sun.shadow.bias = -0.000065;
  sun.shadow.normalBias = 0.019;
  sun.shadow.radius = 1.22;
  scene.add(sun, sun.target, new T.HemisphereLight(0xb6ceff, 0x8e92aa, 0.95));
  // Indirect light reflected from the terraces facing the sea.
  const bounce = new T.HemisphereLight(0xffe9cd, 0x000000, 0.72);
  bounce.position.set(0.08, -0.42, -0.98);
  scene.add(bounce);
  const env = skylight(scene);
  const pass = daylight(gl, camera, scene, sun);
  const outside = coast(scene);
  const solids: Solid[] = [];
  const falls: { x: number; y: number; d: number }[] = [];
  const streamers = waterworks(
    scene,
    (x, y, d, w, bottom) => {
      falls.push({ x, y, d });
      outside.waterfall(x, y, d, w, bottom);
    },
    solids,
    outside.obstruction,
  );
  const airborne = breeze(scene, seed);
  const flight = swifts(scene);
  // Use the nearest pair of fittings. No need to evaluate every service
  // lamp on the far side of the valley for each lit pixel.
  const coastRun = track(districts.at(-1)!.start + 1);
  const outfall = track(coastRun.end + 1);
  const rooms = [
    ...(finale === 'spillway'
      ? [{ x: outfall.x, y: outfall.y + 3.98, d: outfall.start + 7.1, span: 2.35, intensity: 7.8 }]
      : []),
    { x: 0, y: 3.68, d: -6.43, span: 1.42, intensity: 5 },
    ...districts
      .filter((zone) => zone.kind === 'arcade')
      .map((zone) => {
        const bay = track(zone.start + 1);
        return { x: bay.x, y: height(bay, zone.start) + 4.38, d: zone.start + 17.5, span: 1.44, intensity: 8 };
      }),
  ];
  const lamps = [new T.PointLight(0xffba72, 0, 11, 2), new T.PointLight(0xffba72, 0, 11, 2)];
  scene.add(...lamps);

  shadowRange(scene);
  let shadowSection = -Infinity,
    shadowColumn = -Infinity,
    t = 0;
  let foot = NaN,
    lastD = NaN,
    grade = 0,
    stepOffset = 0;
  let eye = 1.64,
    speedZoom = 0,
    phase = 0,
    bank = 0,
    dip = 0,
    impulse = 0;
  function react(kind: Action, amount = 0, direction = 0) {
    if (kind === 'land' || kind === 'mantle') {
      impulse = -2.85 * amount;
      phase = 0;
    }
    if (kind === 'kick') {
      bank = direction * 0.061;
      impulse = 1.3;
    }
  }
  function reset() {
    foot = lastD = NaN;
    stepOffset = 0;
    eye = 1.64;
    speedZoom = phase = bank = dip = impulse = 0;
  }
  function resize() {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight);
    camera.aspect = w / h;
    gl.setPixelRatio(Math.min(devicePixelRatio, 1.65, Math.sqrt(2350000 / (w * h))));
    gl.setSize(w, h, false);
    pass.resize();
  }

  function render(p: Runner, dt: number, motion: number, remainder = 0) {
    const section = Math.round(p.d / 8);
    const column = Math.round(p.x / 12);
    if (section !== shadowSection || column !== shadowColumn) {
      shadowColumn = column;
      shadowSection = section;
      const d = section * 8 + 3;
      sun.target.position.set(column * 12, height(track(d), d), -d);
      sun.position.copy(sun.target.position).add(new T.Vector3(62, 68, 36));
      gl.shadowMap.needsUpdate = true;
    }
    const room = rooms.find((bay) => Math.abs(p.d - bay.d) < 32);
    for (const [index, lamp] of lamps.entries()) {
      lamp.intensity = room ? room.intensity * (1 - T.MathUtils.smoothstep(Math.abs(p.d - room.d), 16, 32)) : 0;
      if (room) lamp.position.set(room.x + (index ? 1 : -1) * room.span, room.y, -room.d);
    }
    const damp = (value: number, target: number, k: number) => T.MathUtils.damp(value, target, k, dt);
    const speed = p.speed;
    const sideways = p.vx * Math.cos(p.yaw) - p.vd * Math.sin(p.yaw);
    if (p.grounded && !p.sliding && speed > 0.6)
      phase += dt * Math.PI * Math.min(speed / 1.55, 2 + 3.2 * Math.min(1, speed / 26));
    else phase = 0;
    speedZoom = damp(speedZoom, clamp((speed - 4) * 0.79, 0, 8) + 3 * p.boost, 5);
    eye = Math.min(p.eyeLimit, damp(eye, p.tucked ? 0.72 : p.mantling ? 1.38 : 1.62, p.tucked ? 26 : 13));
    bank = damp(
      bank,
      clamp(-sideways * 0.003, -0.034, 0.034) + (p.wallRunning ? -0.07 * p.kickSide : p.sliding ? 0.022 : 0),
      7,
    );
    const spring = Math.exp(-16 * dt),
      v = impulse + 16 * dip;
    dip = (dip + v * dt) * spring;
    impulse = (impulse - 16 * v * dt) * spring;
    const bob = Math.min(1, speed * 0.11) * motion;
    // Project only the fraction of a physics step left over at refresh rates
    // like 90 or 144 Hz. Contacts and input still belong to the fixed clock.
    const lead = p.falling || p.finished || p.mantling ? 0 : Math.max(0, remainder);
    const rise = p.grounded ? p.groundGrade * p.vd : p.vy;
    // Ease a tread under the camera while the body keeps exact collision.
    // Subtract the continuous part of a slope so ramps stay responsive.
    const stepRise = p.y - foot - grade * (p.d - lastD);
    if (p.grounded && Math.abs(stepRise) > 0.052 && Math.abs(stepRise) < 0.36)
      stepOffset = clamp(stepOffset - stepRise, -0.29, 0.29);
    stepOffset = damp(stepOffset, 0, 15);
    foot = p.grounded ? p.y : NaN;
    grade = p.groundGrade;
    lastD = p.d;
    camera.position.set(
      p.x + p.vx * lead,
      p.y +
        Math.min(p.eyeLimit, rise * lead + eye + stepOffset + motion * dip + 0.026 * bob * Math.sin(phase * 2)),
      -p.d - p.vd * lead,
    );
    camera.rotation.set(p.pitch, -p.yaw, motion * bank + 0.003 * bob * Math.sin(phase), 'YXZ');
    camera.fov = 69 + Math.max(0, 1.3 - camera.aspect) * 21 + speedZoom * motion;
    camera.updateProjectionMatrix();
    t += dt * motion;
    outside.update(t);
    streamers(t, p.d);
    airborne(t, camera.position);
    flight(t, camera.position);
    pass.render();
  }

  function dispose() {
    const geometries = new Set<T.BufferGeometry>(),
      materials = new Set<T.Material>();
    scene.traverse((child) => {
      if (!(child instanceof T.Mesh)) return;
      geometries.add(child.geometry);
      for (const m of [child.material].flat()) materials.add(m);
    });
    for (const geometry of geometries) geometry.dispose();
    const textures = new Set<T.Texture>();
    for (const m of materials) {
      for (const candidate of Object.values(m)) if (candidate instanceof T.Texture) textures.add(candidate);
      m.dispose();
    }
    textures.forEach((t) => t.dispose());
    env.dispose();
    pass.dispose();
    outside.field.dispose();
    sun.shadow.dispose();
    // The next seed reuses the same canvas and WebGL context. In particular
    // volume textures require the default pixel-store orientation at startup.
    gl.resetState();
    gl.dispose();
  }
  resize();
  return { render, resize, reset, react, dispose, solids, falls };
}
