import * as THREE from 'three';
import { createAtmosphere } from './atmosphere';
import { createFlags, type Flags } from './flags';
import { createForest } from './forest';
import { material, shared, uploadMountain } from './glsl';
import { createIce } from './ice';
import { biome, buildMountain, centre, clamp, FINISH, ground, lerp, smooth, SUN_S, SUN_X, type Mountain } from './mountain';
import { createPowder } from './powder';
import { createRider, type RiderPose } from './rider';
import { createSnow, setFogPlane, type Stamp } from './snow';

/** Light at a point down the hill: cool glacier morning, clear afternoon, then the long gold hour. */
interface Light { s: number; sun: number; sunCol: number[]; sky: number[]; bounce: number[]; zenith: number[]; horizon: number[]; glow: number[]; fog: number; exposure: number; shade: number[]; light: number[]; sat: number }
const DAY: Light[] = [
  { s: 0, sun: 26, sunCol: [2.75, 2.5, 2.15], sky: [0.38, 0.54, 0.86], bounce: [0.36, 0.42, 0.56], zenith: [0.20, 0.38, 0.74], horizon: [0.66, 0.80, 0.98], glow: [0.9, 0.8, 0.62], fog: 0.0016, exposure: 0.68, shade: [0.92, 0.99, 1.08], light: [1.02, 1.0, 0.97], sat: 1.12 },
  { s: 300, sun: 28, sunCol: [2.6, 2.35, 2.05], sky: [0.55, 0.61, 0.74], bounce: [0.49, 0.51, 0.60], zenith: [0.46, 0.60, 0.84], horizon: [0.88, 1.02, 1.18], glow: [0.7, 0.66, 0.58], fog: 0.0026, exposure: 0.72, shade: [0.97, 0.98, 1.04], light: [1.02, 1.0, 0.98], sat: 1.10 },
  { s: 600, sun: 24, sunCol: [3.0, 2.75, 2.35], sky: [0.30, 0.46, 0.84], bounce: [0.29, 0.36, 0.54], zenith: [0.15, 0.32, 0.70], horizon: [0.62, 0.76, 0.96], glow: [1.0, 0.85, 0.6], fog: 0.0013, exposure: 0.50, shade: [0.92, 0.98, 1.09], light: [1.0, 1.0, 1.0], sat: 1.14 },
  { s: 1150, sun: 15, sunCol: [2.95, 2.46, 1.9], sky: [0.25, 0.35, 0.59], bounce: [0.25, 0.30, 0.41], zenith: [0.19, 0.32, 0.60], horizon: [0.56, 0.62, 0.74], glow: [1.2, 0.92, 0.58], fog: 0.0017, exposure: 0.455, shade: [0.94, 0.97, 1.05], light: [0.99, 1.0, 1.0], sat: 1.14 },
  { s: 1480, sun: 13, sunCol: [4.1, 2.72, 1.5], sky: [0.198, 0.228, 0.322], bounce: [0.166, 0.170, 0.212], zenith: [0.265, 0.270, 0.330], horizon: [0.36, 0.345, 0.37], glow: [1.45, 0.88, 0.42], fog: 0.0040, exposure: 0.62, shade: [0.99, 0.97, 1.01], light: [1.05, 1.0, 0.92], sat: 1.13 },
  { s: 2100, sun: 10.5, sunCol: [4.65, 2.68, 1.25], sky: [0.186, 0.192, 0.256], bounce: [0.158, 0.146, 0.170], zenith: [0.255, 0.245, 0.285], horizon: [0.345, 0.305, 0.315], glow: [1.75, 0.96, 0.38], fog: 0.0044, exposure: 0.62, shade: [1.01, 0.97, 0.99], light: [1.06, 1.0, 0.89], sat: 1.12 },
  { s: FINISH, sun: 10, sunCol: [4.9, 2.4, 0.9], sky: [0.190, 0.175, 0.225], bounce: [0.158, 0.135, 0.152], zenith: [0.25, 0.23, 0.275], horizon: [0.36, 0.295, 0.30], glow: [1.9, 0.98, 0.38], fog: 0.0042, exposure: 0.64, shade: [1.02, 0.96, 0.99], light: [1.07, 1.0, 0.88], sat: 1.12 },
];

export interface World {
  readonly mountain: Mountain;
  readonly camera: THREE.PerspectiveCamera;
  readonly rider: Awaited<ReturnType<typeof createRider>>;
  readonly powder: ReturnType<typeof createPowder>;
  readonly flags: Flags;
  readonly look: ReturnType<typeof createAtmosphere>['look'];
  resize(w: number, h: number, scale: number): void;
  setTier(t: number): void;
  carve(stamps: Stamp[], x: number, s: number): void;
  fresh(): void;
  render(pose: RiderPose, x: number, s: number, dt: number): void;
  dispose(): void;
}
export interface Assets { rider: string; bough: string; normal: string }

export async function createWorld(canvas: HTMLCanvasElement, assets: Assets, o: { calm: boolean; high: boolean; signal: AbortSignal; onProgress: (p: number) => void }): Promise<World | null> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
  renderer.debug.checkShaderErrors = import.meta.env.DEV || location.href.includes('debug');
  renderer.setPixelRatio(1);
  renderer.info.autoReset = false;
  const scene = new THREE.Scene();
  const nearScene = new THREE.Scene();
  const farScene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.12, 3600);
  const bin: (() => void)[] = [() => renderer.dispose()];
  const quit = () => bin.reverse().forEach((f) => f());

  const mountain = await buildMountain(o.signal, (p) => o.onProgress(p * 0.7));
  if (!mountain || o.signal.aborted) return quit(), null;
  bin.push(uploadMountain(mountain));

  // ---------- shadow maps ----------
  const shadowMap = (size: number) => {
    const rt = new THREE.WebGLRenderTarget(size, size, { depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const d = new THREE.DepthTexture(size, size, THREE.UnsignedIntType);
    d.compareFunction = THREE.LessEqualCompare;
    d.minFilter = d.magFilter = THREE.LinearFilter;
    rt.depthTexture = d;
    bin.push(() => (d.dispose(), rt.dispose()));
    return rt;
  };
  const nearMap = shadowMap(o.high ? 1536 : 1024);
  const farMap = shadowMap(o.high ? 2048 : 1024);
  shared.tNear.value = nearMap.depthTexture;
  shared.tFar.value = farMap.depthTexture;
  const NEAR_R = 2.6;
  const FAR_R = 78;
  const nearCam = new THREE.OrthographicCamera(-NEAR_R, NEAR_R, NEAR_R, -NEAR_R, 0, 40);
  const farCam = new THREE.OrthographicCamera(-FAR_R, FAR_R, FAR_R, -FAR_R, 0, 460);
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const shadowCentre = new THREE.Vector3();
  const aimLight = (cam: THREE.OrthographicCamera, at: THREE.Vector3, r: number, texels: number, back: number, out: THREE.Matrix4) => {
    cam.position.copy(at).addScaledVector(shared.uSun.value, back);
    cam.up.set(0, 1, 0);
    cam.lookAt(at);
    cam.updateMatrixWorld();
    // Snap to whole texels so edges do not crawl as you ride.
    const q = at.clone().applyMatrix4(cam.matrixWorldInverse);
    const t = (2 * r) / texels;
    const w = new THREE.Vector3(0, 0, 0).applyMatrix4(cam.matrixWorldInverse);
    const sx = w.x - Math.round(w.x / t) * t;
    const sy = w.y - Math.round(w.y / t) * t;
    cam.left = -r + sx + q.x;
    cam.right = r + sx + q.x;
    cam.top = r + sy + q.y;
    cam.bottom = -r + sy + q.y;
    cam.updateProjectionMatrix();
    out.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
  };

  // ---------- sky ----------
  const skyGeo = new THREE.BufferGeometry();
  skyGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 1, 3, -1, 1, -1, 3, 1], 3));
  const skyMat = material({
    vertex: `uniform mat4 uSkyInv; out vec3 vD; void main() { vec4 a = uSkyInv * vec4(position.xy, 1.0, 1.0); vD = a.xyz / a.w - uEye; gl_Position = vec4(position.xy, 1.0, 1.0); }`,
    fragment: `in vec3 vD; void main() {
      vec3 d = normalize(vD), c = skyColor(d);
      // Thin, torn cloud with sunlit edges.
      vec2 p = d.xz / (0.16 + max(d.y, 0.0)) * vec2(0.8, 1.3) + vec2(uTime * 0.004, 0.0);
      float n = fbm(p * 1.1 + fbm(p * 0.7) * 1.6), k = smoothstep(0.44, 0.80, n) * smoothstep(0.0, 0.16, d.y);
      float m = sat(dot(d, uSun));
      c = mix(c, uHorizon * 1.12 + uGlow * (0.16 + 0.55 * pow(m, 5.0)), k * 0.62);
      outColor = vec4(c, 1.0); }`,
    uniforms: { uSkyInv: { value: new THREE.Matrix4() } },
  });
  skyMat.depthFunc = THREE.LessEqualDepth;
  skyMat.depthWrite = false;
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.frustumCulled = false;
  sky.renderOrder = 9;
  scene.add(sky);
  bin.push(() => (skyGeo.dispose(), skyMat.dispose()));

  const atmosphere = createAtmosphere(renderer);
  bin.push(() => atmosphere.dispose());
  const [forest, rider] = await Promise.all([
    createForest(renderer, scene, farScene, mountain, assets),
    createRider(scene, [nearScene], assets.rider, o.signal),
  ]);
  bin.push(() => forest.dispose(), () => rider.dispose());
  if (o.signal.aborted) return quit(), null;
  o.onProgress(0.85);
  const ice = createIce(scene, farScene);
  const snow = createSnow(scene, o.high);
  const powder = createPowder(scene, atmosphere.air, atmosphere.depthUniform, o.calm);
  const props = createProps(scene, farScene);
  const flags = createFlags(scene, farScene);
  bin.push(() => ice.dispose(), () => snow.dispose(), () => powder.dispose(), props, () => flags.dispose());
  o.onProgress(0.92);

  const setLight = (s: number) => {
    let i = 0;
    while (i < DAY.length - 2 && s > DAY[i + 1].s) i++;
    const a = DAY[i];
    const b = DAY[i + 1];
    const t = smooth(a.s, b.s, clamp(s, a.s, b.s));
    const mix = (k: 'sunCol' | 'sky' | 'bounce' | 'zenith' | 'horizon' | 'glow' | 'shade' | 'light', out: THREE.Color) =>
      out.setRGB(lerp(a[k][0], b[k][0], t), lerp(a[k][1], b[k][1], t), lerp(a[k][2], b[k][2], t), THREE.LinearSRGBColorSpace);
    const elev = (lerp(a.sun, b.sun, t) * Math.PI) / 180;
    shared.uSun.value.set(SUN_X * Math.cos(elev), Math.sin(elev), -SUN_S * Math.cos(elev));
    shared.uSunTan.value = Math.tan(elev);
    mix('sunCol', shared.uSunCol.value);
    mix('sky', shared.uSky.value);
    mix('bounce', shared.uBounce.value);
    mix('zenith', shared.uZenith.value);
    mix('horizon', shared.uHorizon.value);
    mix('glow', shared.uGlow.value);
    shared.uFogDensity.value = lerp(a.fog, b.fog, t);
    mix('shade', atmosphere.look.shadowTint);
    mix('light', atmosphere.look.lightTint);
    shared.uFill.value = 1 + 1.5 * biome(s).ice + 0.45 * biome(s).forest;
    atmosphere.look.saturation = lerp(a.sat, b.sat, t);
    atmosphere.look.exposure = lerp(a.exposure, b.exposure, t);
  };

  const forward = new THREE.Vector3();
  const wind = new THREE.Vector3();
  const chest = new THREE.Vector3();
  let clock = 0;
  return {
    mountain,
    camera,
    rider,
    powder,
    flags,
    look: atmosphere.look,
    resize(w, h, scale) {
      renderer.setSize(Math.round(w * scale), Math.round(h * scale), false);
      atmosphere.setSize(w * scale, h * scale, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    setTier: (t) => atmosphere.setTier(t),
    carve: (stamps, x, s) => snow.carve(renderer, stamps, x, s),
    fresh() {
      snow.clear();
      powder.clear();
      rider.settle();
    },
    render(pose, x, s, dt) {
      renderer.info.reset();
      clock += dt;
      shared.uTime.value = clock;
      setLight(s);
      setFogPlane(s, x);
      rider.pose(pose, dt);
      wind.set(1.6 + Math.sin(clock * 0.6), 0, 0.8);
      camera.updateMatrixWorld();
      camera.matrixWorld.decompose(shared.uEye.value, new THREE.Quaternion(), forward);
      camera.getWorldDirection(forward);
      const b = biome(s);
      powder.star.copy(pose.position).y += 0.85;
      powder.update(dt, wind, 0.05 + 0.5 * b.ice + 0.2 * b.forest);
      snow.update(x, -s);

      rider.joint('chest', chest);
      aimLight(nearCam, chest.clone().add(new THREE.Vector3(0, -0.35, 0)), NEAR_R, nearMap.width, 6, shared.uNear.value);
      // Keep the wide map mostly ahead of the lens.
      shadowCentre.copy(shared.uEye.value).addScaledVector(forward, 44);
      shadowCentre.y = ground(clamp(shadowCentre.x, -110, 110), -shadowCentre.z) + 5;
      aimLight(farCam, shadowCentre, FAR_R, farMap.width, 230, shared.uFar.value);
      forest.update(shared.uEye.value, forward, s, shadowCentre);
      ice.update(-shared.uEye.value.z);
      for (const [rt, sc, cam] of [[nearMap, nearScene, nearCam], [farMap, farScene, farCam]] as const) {
        renderer.setRenderTarget(rt);
        renderer.clear();
        renderer.render(sc, cam);
      }
      (skyMat.uniforms.uSkyInv.value as THREE.Matrix4).copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
      atmosphere.render(scene, camera);
    },
    dispose: quit,
  };
}

/** Small human traces: a finish banner strung between two poles. */
function createProps(scene: THREE.Scene, shadowScene: THREE.Scene) {
  const parts: THREE.BufferGeometry[] = [];
  const x = centre(FINISH);
  const w = 9;
  for (const side of [-1, 1]) {
    const g = new THREE.CylinderGeometry(0.07, 0.09, 6.4, 10);
    g.translate(x + side * w, ground(x + side * w, FINISH) + 2.8, -FINISH);
    parts.push(g);
  }
  const cloth = new THREE.PlaneGeometry(w * 2, 1.15, 60, 5);
  cloth.translate(x, ground(x, FINISH) + 5.1, -FINISH);
  const mat = material({
    side: THREE.DoubleSide,
    vertex: `uniform float uCloth; out vec3 vP, vN; out vec2 vUv;
      void main() { vec3 p = position, n = normal;
        if (uCloth > 0.5) { float k = sin(uv.x * 3.14159); float a = p.x * 1.9 - uTime * 3.1; p.z += sin(a) * 0.10 * k + sin(p.x * 0.8 + uTime) * 0.12 * k; p.y -= k * 0.42; n = normalize(vec3(-cos(a) * 0.19 * k, 0.0, 1.0)); }
        vP = p; vN = n; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragment: `uniform float uCloth; in vec3 vP, vN; in vec2 vUv;
      void main() { vec3 V = normalize(uEye - vP), N = normalize(vN); if (dot(N, V) < 0.0) N = -N;
        vec3 c = vec3(0.10, 0.07, 0.05);
        if (uCloth > 0.5) { float k = mod(floor(vUv.x * 36.0) + floor(vUv.y * 2.0), 2.0); c = mix(vec3(0.80, 0.72, 0.55), vec3(0.70, 0.15, 0.022), step(0.5, k));
          if (abs(vUv.y - 0.5) > 0.44) c = vec3(0.016, 0.155, 0.15); }
        float vis = ridgeShadow(groundLight(vec2(vP.x, -vP.z)), 4.0, 1.0) * farShadow(vP + N * 0.1, 0.002, 1.5);
        outColor = vec4(c * (uSunCol * vis * (sat(dot(N, uSun)) + 0.5 * uCloth * sat(-dot(N, uSun))) + ambient(N)), 1.0); }`,
    uniforms: { uCloth: { value: 0 } },
  });
  const flag = mat.clone();
  flag.uniforms = { ...mat.uniforms, uCloth: { value: 1 } };
  const dm = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  for (const g of parts) {
    scene.add(new THREE.Mesh(g, mat));
    shadowScene.add(new THREE.Mesh(g, dm));
  }
  scene.add(new THREE.Mesh(cloth, flag));
  shadowScene.add(new THREE.Mesh(cloth, dm));
  parts.push(cloth);
  return () => {
    for (const g of parts) g.dispose();
    for (const m of [mat, flag, dm]) m.dispose();
  };
}
