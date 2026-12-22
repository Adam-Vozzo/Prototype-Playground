import * as THREE from 'three';
import { material, shared } from './glsl';
import { ground } from './mountain';

/**
 * Snow in the air. Soft puffs are drawn into the half-res haze buffer, where they blend with the
 * fog and fade against the ground. Crumbs and falling flakes are small solid specks in the scene.
 */
const PUFFS = 1500;
const CRUMBS = 520;
const FLAKES = 520;

const quad = (n: number, attrs: string[], usage: THREE.Usage = THREE.DynamicDrawUsage) => {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const a of attrs) g.setAttribute(a, new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(usage));
  g.instanceCount = 0;
  return g;
};

interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number; size: number; grow: number; seed: number; dense: number }
const blank = (): Bit => ({ x: 0, y: -1e5, z: 0, vx: 0, vy: 0, vz: 0, age: 1, life: 0, size: 0, grow: 0, seed: 0, dense: 0 });

export interface Burst { at: THREE.Vector3; spread: number; velocity: THREE.Vector3; jitter: number; puffs: number; crumbs: number; size: number; life: number; dense: number }
export interface Powder {
  emit(b: Burst): void;
  update(dt: number, wind: THREE.Vector3, falling?: number): void;
  /** Middle of the rider, who is kept in view through their own spray. */
  readonly star: THREE.Vector3;
  clear(): void;
  dispose(): void;
}

export function createPowder(scene: THREE.Scene, air: THREE.Scene, tDepth: THREE.IUniform, calm: boolean): Powder {
  const puffs = Array.from({ length: PUFFS }, blank);
  const crumbs = Array.from({ length: CRUMBS }, blank);
  const star = new THREE.Vector3();
  let np = 0;
  let nc = 0;

  const pg = quad(PUFFS, ['iPos', 'iMisc', 'iVel']);
  const pm = material({
    vertex: `
      in vec4 iPos, iMisc, iVel; uniform vec3 uStar; out vec2 vQ; out vec3 vC, vR, vU; out vec4 vM; out float vZ;
      void main() {
        vec3 c = iPos.xyz, F = normalize(uEye - c), R = normalize(cross(vec3(0, 1, 0), F)), U = cross(F, R);
        // Stretch each puff along its motion so a spray reads as thrown snow, not smoke.
        vec2 m = vec2(dot(iVel.xyz, R), dot(iVel.xyz, U)); float sp = length(m); vec2 d = sp > 0.05 ? m / sp : vec2(1, 0);
        float st = 1.0 + min(sp * 0.17, 1.9) * (1.0 - iMisc.x * 0.55);
        vec2 q = position.xy; vec2 o = d * q.x * st + vec2(-d.y, d.x) * q.y;
        vec3 p = c + (R * o.x + U * o.y) * iPos.w;
        // Keep the rider readable: snow between them and the lens thins out, their plume does not.
        vec3 w = uStar - uEye; float l = length(w); w /= l; float t = dot(c - uEye, w), off = length(c - uEye - w * t) / max(t / l, 0.15);
        float veil = (1.0 - smoothstep(0.75, 1.7, off - iPos.w * 0.6)) * smoothstep(-0.15, 0.7, l - t);
        vQ = q; vC = p; vR = R * d.x + U * d.y; vU = -R * d.y + U * d.x; vM = iMisc; vM.z *= 1.0 - 0.95 * veil;
        vec4 v = viewMatrix * vec4(p, 1.0); vZ = -v.z; gl_Position = projectionMatrix * v;
      }`,
    fragment: `
      uniform sampler2D tDepth; uniform vec2 uRange; in vec2 vQ; in vec3 vC, vR, vU; in vec4 vM; in float vZ;
      void main() {
        float r2 = dot(vQ, vQ); if (r2 > 1.0) discard;
        float d = texelFetch(tDepth, ivec2(gl_FragCoord.xy) * 2, 0).r, z = uRange.x * uRange.y / (uRange.y - d * (uRange.y - uRange.x));
        float soft = sat((z - vZ) / (0.10 + vM.w * 0.35)) * smoothstep(0.7, 2.7, vZ); if (soft <= 0.0) discard;
        vec2 q = vQ * 1.7 + vM.y * 31.0;
        float n = fbm(q * 1.15 + vec2(vM.x * 0.7, -vM.x * 0.4)), n2 = vnoise(q * 3.4 - vM.x);
        float h = sqrt(1.0 - r2), edge = 1.0 - sqrt(r2), body = sat(edge * 1.75 + (n - 0.5) * 2.1 + (n2 - 0.5) * 0.55 - 0.24 - vM.x * 0.42) * smoothstep(0.0, 0.55, edge);
        float a = 1.0 - exp(-body * vM.z * 2.6); a *= soft * (1.0 - smoothstep(0.55, 1.0, vM.x));
        vec3 V = normalize(uEye - vC), N = normalize(vR * (vQ.x + (n - 0.5) * 0.9) + vU * (vQ.y + (n2 - 0.5) * 0.7) + V * (h + 0.5));
        float m = sat(dot(-V, uSun));
        vec4 g = groundLight(vec2(vC.x, -vC.z));
        float vis = ridgeShadow(g, 0.6, 1.0) * mix(1.0, farShadow(vC, 0.001, 2.0), 0.85);
        // Powder scatters forward: gold when the sun is behind it, blue in its own shade.
        vec3 lit = uSunCol * vis * (0.13 + 0.52 * sat(dot(N, uSun) * 0.75 + 0.25) + 0.85 * pow(m, 4.0) * (1.0 - a * 0.5));
        vec3 c = lit + ambient(N) * 1.02;
        outColor = vec4(c * a, a);
      }`,
    uniforms: { tDepth, uStar: { value: star }, uRange: { value: new THREE.Vector2(0.1, 4000) } },
  });
  Object.assign(pm, {
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  const pMesh = new THREE.Mesh(pg, pm);
  pMesh.frustumCulled = false;
  pMesh.onBeforeRender = (_r, _s, cam) => (pm.uniforms.uRange.value as THREE.Vector2).set((cam as THREE.PerspectiveCamera).near, (cam as THREE.PerspectiveCamera).far);
  air.add(pMesh);

  const SPECK = `
    in vec2 vQ; in vec3 vC; in float vA; flat in float vK;
    void main() {
      float turn = atan(vQ.y, vQ.x); if (length(vQ) > 1.0 - vK * (0.20 + 0.12 * sin(turn * 2.0 + vC.x * 40.0) + 0.09 * sin(turn * 5.0 + vC.z * 55.0)) || vA < hash(floor(gl_FragCoord.xy))) discard;
      vec3 V = normalize(uEye - vC), N = normalize(vec3(0.0, 0.4, 0.0) + V + vec3(vQ, 0.0));
      float vis = ridgeShadow(groundLight(vec2(vC.x, -vC.z)), 0.5, 1.0) * farShadow(vC, 0.001, 1.5); vis = max(vis, 0.30); // the plume around it glows
      vis *= 1.0 - 0.55 * vK * smoothstep(0.1, -0.7, vQ.y);
      outColor = vec4(0.95 * (uSunCol * vis * (0.55 + 0.9 * pow(sat(dot(-V, uSun)), 4.0)) + ambient(N)), 1.0);
    }`;
  const cg = quad(CRUMBS, ['iPos']);
  const cm = material({
    vertex: `in vec4 iPos; out vec2 vQ; out vec3 vC; out float vA; flat out float vK;
      void main() { vK = 1.0; vec4 v = viewMatrix * vec4(iPos.xyz, 1.0); v.xy += position.xy * min(iPos.w, -v.z * 0.0075) * smoothstep(0.35, 1.3, -v.z); vQ = position.xy; vC = iPos.xyz; vA = 1.0; gl_Position = projectionMatrix * v; }`,
    fragment: SPECK,
  });
  const cMesh = new THREE.Mesh(cg, cm);
  cMesh.frustumCulled = false;
  scene.add(cMesh);

  // Falling snow: a box of flakes that wraps around the lens, streaked by the camera's own speed.
  const fg = quad(FLAKES, ['iPos'], THREE.StaticDrawUsage);
  const fp = fg.attributes.iPos as THREE.BufferAttribute;
  for (let i = 0; i < FLAKES; i++) fp.setXYZW(i, Math.random(), Math.random(), Math.random(), 0.4 + Math.random());
  const uDrift = { value: new THREE.Vector3() };
  const uStreak = { value: new THREE.Vector3() };
  const fm = material({
    vertex: `in vec4 iPos; uniform vec3 uDrift, uStreak; out vec2 vQ; out vec3 vC; out float vA; flat out float vK;
      void main() {
        vK = 0.0; const float B = 26.0;
        vec3 p = iPos.xyz * B + uDrift; p.xz += vec2(sin(uTime * 0.7 + iPos.w * 40.0), cos(uTime * 0.6 + iPos.w * 31.0)) * 0.35;
        p = uEye + mod(p - uEye + B * 0.5, B) - B * 0.5;
        vec4 a = projectionMatrix * viewMatrix * vec4(p, 1.0), b = projectionMatrix * viewMatrix * vec4(p + uStreak, 1.0);
        float asp = projectionMatrix[1][1] / projectionMatrix[0][0];
        vec2 d = b.xy / max(b.w, 0.1) - a.xy / max(a.w, 0.1); d.x *= asp; float l = length(d); d = l > 1e-5 ? d / l : vec2(1, 0); l = min(l, 0.10);
        float r = min(0.0062 * iPos.w * projectionMatrix[1][1] / a.w, 0.0030);
        vec2 o = d * position.x * (r + l * 0.5) + vec2(-d.y, d.x) * position.y * r; o.x /= asp;
        vQ = position.xy; vC = p; float z = a.w;
        vA = smoothstep(0.7, 2.5, z) * smoothstep(13.0, 8.0, z) * (r / (r + l * 0.35)) * 0.95;
        gl_Position = a + vec4(o * a.w, 0.0, 0.0); if (z < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragment: SPECK,
    uniforms: { uDrift, uStreak },
  });
  const fMesh = new THREE.Mesh(fg, fm);
  fMesh.frustumCulled = false;
  scene.add(fMesh);
  const lastEye = new THREE.Vector3(NaN);

  const rnd = () => Math.random() * 2 - 1;
  const spawn = (b: Bit, o: Burst, crumb: boolean) => {
    b.x = o.at.x + rnd() * o.spread;
    b.y = o.at.y + Math.random() * o.spread * 0.3;
    b.z = o.at.z + rnd() * o.spread;
    const k = 0.55 + Math.random() * 0.75;
    b.vx = o.velocity.x * k + rnd() * o.jitter;
    b.vy = o.velocity.y * k + rnd() * o.jitter * 0.6 + (crumb ? 0.8 : 0);
    b.vz = o.velocity.z * k + rnd() * o.jitter;
    b.age = 0;
    b.life = o.life * (0.6 + Math.random() * 0.8);
    b.size = crumb ? 0.006 + Math.random() ** 3 * 0.024 : o.size * (0.5 + Math.random() * 0.8);
    b.grow = crumb ? 0 : o.size * (2.2 + Math.random() * 3.2);
    b.seed = Math.random();
    b.dense = o.dense * (0.6 + Math.random() * 0.7);
  };
  let carryP = 0;
  let carryC = 0;

  return {
    star,
    emit(b) {
      for (carryP += b.puffs; carryP >= 1; carryP--) spawn(puffs[np++ % PUFFS], b, false);
      for (carryC += b.crumbs; carryC >= 1; carryC--) spawn(crumbs[nc++ % CRUMBS], b, true);
    },
    update(dt, wind, falling = 0.5) {
      fg.instanceCount = Math.round((calm ? 180 : FLAKES) * falling);
      const [pa, ma, va] = ['iPos', 'iMisc', 'iVel'].map((k) => pg.attributes[k] as THREE.BufferAttribute);
      let n = 0;
      const drag = Math.exp(-dt * 2.6);
      for (const b of puffs) {
        if (b.age >= b.life) continue;
        b.age += dt;
        b.vx = wind.x + (b.vx - wind.x) * drag;
        b.vz = wind.z + (b.vz - wind.z) * drag;
        b.vy = b.vy * drag - 1.25 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        const t = b.age / b.life;
        const floor = ground(b.x, -b.z) + 0.04;
        if (b.y < floor) {
          b.y = floor;
          b.vy = Math.abs(b.vy) * 0.1;
        }
        const size = b.size + b.grow * (1 - (1 - t) ** 2);
        pa.setXYZW(n, b.x, b.y, b.z, size);
        ma.setXYZW(n, t, b.seed, b.dense * (1 - 0.75 * t), size);
        va.setXYZW(n++, b.vx, b.vy, b.vz, 0);
      }
      pg.instanceCount = n;
      pMesh.visible = n > 0;
      pa.needsUpdate = ma.needsUpdate = va.needsUpdate = true;
      const ca = cg.attributes.iPos as THREE.BufferAttribute;
      n = 0;
      for (const b of crumbs) {
        if (b.age >= b.life) continue;
        b.age += dt;
        b.vy -= 9.8 * dt;
        const k = Math.exp(-dt * 0.8);
        b.vx *= k;
        b.vz *= k;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        const floor = ground(b.x, -b.z);
        if (b.y < floor) {
          b.y = floor;
          b.vx *= 0.4;
          b.vz *= 0.4;
          b.vy = 0;
        }
        ca.setXYZW(n++, b.x, b.y, b.z, b.size * (1 - (b.age / b.life) ** 4));
      }
      cg.instanceCount = n;
      ca.needsUpdate = true;
      uDrift.value.x += (wind.x * 0.5 + 0.5) * dt;
      uDrift.value.y -= 0.9 * dt;
      uDrift.value.z += wind.z * 0.5 * dt;
      const eye = shared.uEye.value;
      if (dt > 0 && !Number.isNaN(lastEye.x)) {
        uStreak.value.subVectors(eye, lastEye).multiplyScalar(Math.min(1, 0.016 / dt) * 0.9);
        if (uStreak.value.length() > 1.5) uStreak.value.set(0, 0.01, 0); // a camera cut, not motion
      }
      lastEye.copy(eye);
    },
    clear() {
      for (const b of [...puffs, ...crumbs]) b.age = b.life = 0;
      lastEye.set(NaN, NaN, NaN);
    },
    dispose() {
      for (const g of [pg, cg, fg]) g.dispose();
      for (const m of [pm, cm, fm]) m.dispose();
    },
  };
}
