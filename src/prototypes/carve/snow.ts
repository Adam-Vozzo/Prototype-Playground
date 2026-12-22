import * as THREE from 'three';
import { COMMON, GROUND, material, shared } from './glsl';
import { ground, SUN_S, SUN_X } from './mountain';

/**
 * The snow surface. Nested grids follow the rider, dense underfoot and coarse at the horizon,
 * all reading height from the mountain's texture. A second, scrolling texture remembers how the
 * board has cut the snow, so the trench behind you has real depth, lit and shadowed walls, and
 * a thrown-up lip on the outside of the turn.
 */
const RINGS = [
  { cell: 0.04, n: 168 },
  { cell: 0.12, n: 156 },
  { cell: 0.5, n: 176 },
  { cell: 2.5, n: 176 },
  { cell: 14, n: 150 },
];

function ringGeometry(n: number, hole: number): THREE.BufferGeometry {
  const pos = new Float32Array((n + 1) * (n + 1) * 3);
  for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++) pos.set([i - n / 2, 0, j - n / 2], 3 * k++);
  const idx: number[] = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const cx = Math.abs(i + 0.5 - n / 2);
      const cz = Math.abs(j + 0.5 - n / 2);
      if (cx < hole && cz < hole) continue;
      const a = j * (n + 1) + i;
      if ((i + j) & 1) idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
      else idx.push(a, a + n + 1, a + n + 2, a, a + n + 2, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

export const TRAIL = 56; // metres covered by the wrapped trail texture

const TRAIL_READ = /* glsl */ `
uniform sampler2D tTrail; uniform vec4 uTrail; // xy: rider (x, s), z: size, w: texel
float trailMask(vec2 p) { vec2 e = abs(p - uTrail.xy) / uTrail.z; return 1.0 - smoothstep(0.42, 0.47, max(e.x, e.y)); }
/** Snow moved at p: r = cut depth, g = piled lip, b = loose chunks. */
vec4 trailAt(vec2 p) { return texture(tTrail, p / uTrail.z); }
float trailH(vec2 p) { vec4 t = trailAt(p); return t.g - t.r; }
`;

export interface Snow {
  /** Cut the snow between two board positions. */
  carve(renderer: THREE.WebGLRenderer, stamps: Stamp[], x: number, s: number): void;
  update(x: number, z: number): void;
  clear(): void;
  dispose(): void;
}
export interface Stamp { x0: number; s0: number; x1: number; s1: number; half: number; depth: number; lip: number; side: number }

export function createSnow(scene: THREE.Scene, high: boolean): Snow {
  const res = high ? 2048 : 1024;
  const rt = new THREE.WebGLRenderTarget(res, res, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
  });
  const trail = { tTrail: { value: rt.texture }, uTrail: { value: new THREE.Vector4(0, 0, TRAIL, TRAIL / res) } };

  const vertex = (body: string) => `${GROUND}
    uniform vec3 uGrid; // xy: snapped origin (x, s), z: cell size
    uniform float uInner;
    out vec2 vG; out vec3 vP; out float vCut;
    ${TRAIL_READ}
    void main() {
      vec2 p = uGrid.xy + vec2(position.x, -position.z) * uGrid.z;
      float h = groundHeight(p);
      vCut = 0.0;
      #ifdef CUT
        vec2 e = abs(position.xz) / ${(RINGS[1].n / 2).toFixed(1)};
        float edge = 1.0;
        #ifdef FADE
          edge = 1.0 - smoothstep(0.86, 0.97, max(e.x, e.y));
        #endif
        h += trailH(p) * edge; vCut = edge;
      #endif
      // Tuck the inner edge of each coarse ring under the finer one so they never fight.
      vec2 i = abs(position.xz);
      if (max(i.x, i.y) < uInner + 1.5) h -= uGrid.z * 0.09;
      vG = p; vP = vec3(p.x, h, -p.y);
      ${body}
    }`;

  const fragment = `${TRAIL_READ}
    in vec2 vG; in vec3 vP; in float vCut;
    float centreLine(float s) {
      float ramp = smoothstep(20.0, 260.0, s) * (1.0 - 0.6 * smoothstep(2220.0, 2420.0, s));
      return ramp * (25.0 * sin(s / 168.0) + 11.0 * sin(s / 77.0 + 1.3));
    }
    /** Tracks other riders left: returns slope across the hill and how deep the cut is. */
    vec2 oldTracks(vec2 p, float px) {
      float c = p.x - centreLine(p.y); vec2 o = vec2(0.0);
      for (int i = 0; i < 6; i++) {
        float k = float(i), a = 6.0 + 3.0 * fract(k * 0.37), b = 21.0 + 13.0 * fract(k * 0.71);
        float x = c - (k - 2.5) * 5.6 - a * 0.55 * sin(p.y / b + k * 1.9) - 1.4 * sin(p.y / 7.3 + k);
        float on = smoothstep(0.42, 0.6, vnoise(vec2(p.y / 90.0 + k * 11.0, k)));
        if (on < 0.01 || abs(x) > 0.8) continue;
        float w = max(i % 3 == 0 ? 0.13 : 0.055, px * 0.8), y = i % 3 == 0 ? x : abs(x) - 0.13;
        float g = exp(-y * y / (w * w)), amp = (i % 3 == 0 ? 0.075 : 0.035) * on * min(1.0, 0.06 / px + 0.15);
        float sgn = i % 3 == 0 ? 1.0 : sign(x);
        o += vec2(2.0 * y / (w * w) * g * amp * sgn, g * amp * 9.0);
      }
      return o;
    }
    void main() {
      vec3 V = uEye - vP; float dist = length(V); V /= dist;
      float px = max(length(dFdx(vG)), length(dFdy(vG)));
      vec4 g = groundLight(vG);
      vec2 slope = g.xy; float lit = 1.0, hollow = 0.0, loose = 0.0;

      float tm = dist < 70.0 ? trailMask(vG) : 0.0;
      if (tm > 0.0) {
        float e = max(uTrail.w * 1.2, px * 0.7);
        vec4 t0 = trailAt(vG); float h0 = t0.g - t0.r;
        vec2 dh = vec2(trailH(vG + vec2(e, 0)) - trailH(vG - vec2(e, 0)), trailH(vG + vec2(0, e)) - trailH(vG - vec2(0, e))) / (2.0 * e);
        slope -= dh * tm; loose = t0.b * tm; hollow = sat(t0.r * 5.0) * tm;
        // March towards the sun through the cut so the trench wall shades its own floor.
        vec2 dir = vec2(${SUN_X.toFixed(4)}, ${SUN_S.toFixed(4)});
        float j = hash(floor(gl_FragCoord.xy)), up = dot(-g.xy, dir), block = 0.0;
        for (int i = 0; i < 7; i++) {
          float t = 0.045 + (float(i) + j) * 0.105;
          block = max(block, (trailH(vG + dir * t) - h0) / t - (uSunTan - up));
        }
        lit = 1.0 - smoothstep(-0.05, 0.12, block) * tm;
      }
      if (dist < 95.0) { vec2 o = oldTracks(vG, px); float f = 1.0 - smoothstep(60.0, 95.0, dist); slope.x += o.x * f; hollow = max(hollow, sat(o.y) * 0.5 * f); }

      // Wind texture and soft clumps, faded out before they can shimmer.
      float a1 = sat(1.2 - px / 0.5), a2 = sat(1.2 - px / 0.10), a3 = sat(1.2 - px / 0.03);
      vec2 w = vec2(vG.x * 0.86 + vG.y * 0.51, (vG.y * 0.86 - vG.x * 0.51) * 0.38);
      vec3 n1 = dnoise(w * 0.9), n2 = dnoise(w * 3.4 + 7.0), n3 = dnoise(vG * 13.0);
      vec3 n4 = dnoise(vG * vec2(5.6, 3.9) + 3.0); vec2 wind = n1.xy * 0.125 * a1 + n2.xy * 0.085 * a2 * (0.35 + n1.z) + n4.xy * 0.055 * a2 * smoothstep(0.35, 0.8, n1.z);
      slope -= vec2(wind.x * 0.86 - wind.y * 0.2, wind.x * 0.51 + wind.y * 0.33);
      slope -= n3.xy * (0.075 * smoothstep(0.4, 0.85, n2.z * 0.5 + n1.z * 0.5) + 0.42 * loose) * a3;
      // Crumbs and little sluffs scattered over the surface.
      vec2 cell = vG * 2.6, id = floor(cell); vec2 q = hash2(id);
      float keep = step(0.985 - loose * 0.55, hash(id + 5.0));
      vec2 off = (fract(cell) - 0.25 - q * 0.5) / (0.09 + 0.10 * q.x);
      float bump = keep * exp(-dot(off, off)) * a2; slope += off * bump * 0.9;

      vec3 N = normalize(vec3(slope.x, 1.0, -slope.y));
      float range = farRange(vP);
      float vis = ridgeShadow(g, 0.0, range) * lit;
      if (range > 0.0) vis *= mix(1.0, farShadow(vP + N * 0.12, 0.0012, 1.7), range);
      vis *= nearShadow(vP + N * 0.012, 0.0012);

      float ndl = dot(N, uSun);
      float direct = sat((ndl + 0.10) / 1.10);
      // Snow glows a little where light enters from the far side of a crest.
      float through = pow(sat(dot(-V, uSun)), 3.0) * 0.22 * sat(1.0 - ndl);
      vec3 albedo = mix(vec3(0.93, 0.945, 0.965), vec3(0.80, 0.87, 0.95), hollow * 0.6);
      float dip = 1.0 - 0.35 * hollow - 0.10 * (1.0 - n1.z) * a1;
      vec3 col = albedo * (uSunCol * vis * (direct + through) + ambient(N) * dip);
      // Loose crystals catch the sun.
      vec2 gp = vG * 34.0; vec2 gi = floor(gp); vec2 r = hash2(gi);
      vec3 gN = normalize(vec3(r.x - 0.5, 0.55, r.y - 0.5));
      float spark = pow(sat(dot(gN, normalize(V + uSun))), 90.0) * step(0.82, hash(gi + 9.0)) * smoothstep(0.5, 0.1, length(fract(gp) - 0.5));
      col += uSunCol * spark * vis * 5.0 * sat(1.3 - px * 34.0);
      outColor = vec4(col, 1.0);
    }`;

  const meshes = RINGS.map((ring, i) => {
    const inner = i ? Math.floor((RINGS[i - 1].cell * RINGS[i - 1].n) / 2 / ring.cell) - 2 : 0;
    const geo = ringGeometry(ring.n, inner);
    const uniforms = { ...trail, uGrid: { value: new THREE.Vector3(0, 0, ring.cell) }, uInner: { value: i ? inner : -10 } };
    const defines: Record<string, string | number> = i > 1 ? {} : i ? { CUT: 1, FADE: 1 } : { CUT: 1 };
    const mat = material({ vertex: vertex('gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);'), fragment, uniforms, defines, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 5; // after trees and rider, so hidden snow is skipped early
    scene.add(mesh);
    return { mesh, uniforms, ring };
  });

  // ---------- carving ----------
  const stampScene = new THREE.Scene();
  const stampCam = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
  const MAX = 64;
  const sg = new THREE.InstancedBufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  sg.setIndex([0, 1, 2, 0, 2, 3]);
  const seg = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const prm = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage);
  sg.setAttribute('iSeg', seg);
  sg.setAttribute('iPrm', prm);
  const stampMat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: THREE.CustomBlending,
    blendEquation: THREE.MaxEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    vertexShader: `in vec4 iSeg; in vec4 iPrm; out vec2 vQ; flat out vec4 vPrm; flat out float vLen; out vec2 vW;
      void main() {
        vec2 a = iSeg.xy, b = iSeg.zw, d = b - a; float l = max(length(d), 1e-4); vec2 u = d / l, n = vec2(-u.y, u.x);
        float r = iPrm.x + 0.55;
        vec2 p = (a + b) * 0.5 + u * position.x * (l * 0.5 + r) + n * position.y * r;
        vQ = vec2(position.x * (l * 0.5 + r), position.y * r); vPrm = iPrm; vLen = l; vW = p;
        gl_Position = vec4(p / ${TRAIL.toFixed(1)} * 2.0 - 1.0, 0.0, 1.0);
      }`,
    fragmentShader: `layout(location = 0) out highp vec4 outColor; ${COMMON}
      in vec2 vQ; flat in vec4 vPrm; flat in float vLen; in vec2 vW;
      void main() {
        float along = max(abs(vQ.x) - vLen * 0.5, 0.0), rag = (vnoise(vW * 1.7) - 0.5) * 0.13 + (vnoise(vW * 4.3 + 9.0) - 0.5) * 0.07 * sat(vPrm.z * 9.0) + (vnoise(vW * 13.0) - 0.5) * 0.022;
        float across = length(vec2(along, vQ.y)) + rag * 0.5, e = across - vPrm.x;
        // The cut is steep on the edge side and shelves up on the other.
        float side = vQ.y * vPrm.w, floorTilt = mix(0.72, 1.0, sat(0.5 + side / max(vPrm.x, 0.01) * 0.5));
        float cut = vPrm.y * floorTilt * (1.0 - smoothstep(-0.045, 0.02, e));
        float lipSide = mix(0.30, 1.0, smoothstep(-0.1, 0.25, side));
        float lip = vPrm.z * lipSide * smoothstep(-0.02, 0.05, e) * exp(-max(e - 0.05, 0.0) * 8.5) * (0.45 + 1.0 * vnoise(vW * 2.6));
        float loose = sat(vPrm.z * 9.0) * lipSide * exp(-max(e, 0.0) * 3.6);
        outColor = vec4(cut, lip, loose, 1.0);
      }`,
  });
  const stampMesh = new THREE.Mesh(sg, stampMat);
  stampMesh.frustumCulled = false;
  stampScene.add(stampMesh);

  let last: [number, number] | null = null;
  const old = new THREE.Color();
  const wipe = (r: THREE.WebGLRenderer, axis: 0 | 1, from: number, to: number) => {
    // Clear the band of texels that has just wrapped round to new ground.
    let a = Math.floor((from / TRAIL) * res);
    let b = Math.floor((to / TRAIL) * res);
    if (a > b) [a, b] = [b, a];
    if (b - a >= res) {
      rt.scissorTest = false;
      r.setRenderTarget(rt);
      r.clear(true, false, false);
      return;
    }
    if (b === a) return;
    const lo = ((a % res) + res) % res;
    const n = b - a + 1;
    const run = (o: number, len: number) => {
      rt.scissorTest = true;
      if (axis === 0) rt.scissor.set(o, 0, len, res);
      else rt.scissor.set(0, o, res, len);
      r.setRenderTarget(rt);
      r.clear(true, false, false);
    };
    run(lo, Math.min(n, res - lo));
    if (lo + n > res) run(0, lo + n - res);
    rt.scissorTest = false;
  };

  return {
    carve(r, stamps, x, s) {
      r.getClearColor(old);
      const alpha = r.getClearAlpha();
      const auto = r.autoClear;
      r.autoClear = false;
      r.setClearColor(0, 0);
      const half = TRAIL / 2;
      if (!last || Math.abs(last[0] - x) > half || Math.abs(last[1] - s) > half) {
        rt.scissorTest = false;
        r.setRenderTarget(rt);
        r.clear(true, false, false);
      } else {
        const sx = x > last[0] ? half : -half;
        const ss = s > last[1] ? half : -half;
        wipe(r, 0, last[0] + sx, x + sx);
        wipe(r, 1, last[1] + ss, s + ss);
      }
      last = [x, s];
      let n = 0;
      const wrap = (v: number) => v - Math.floor(v / TRAIL) * TRAIL;
      for (const t of stamps) {
        const ox = wrap(t.x0) - t.x0;
        const os = wrap(t.s0) - t.s0;
        for (const a of [0, -TRAIL, TRAIL])
          for (const b of [0, -TRAIL, TRAIL]) {
            const px = t.x0 + ox + a;
            const ps = t.s0 + os + b;
            if (px < -2 || px > TRAIL + 2 || ps < -2 || ps > TRAIL + 2 || n >= MAX) continue;
            seg.setXYZW(n, px, ps, t.x1 + ox + a, t.s1 + os + b);
            prm.setXYZW(n++, t.half, t.depth, t.lip, t.side);
          }
      }
      if (n) {
        sg.instanceCount = n;
        seg.needsUpdate = prm.needsUpdate = true;
        r.setRenderTarget(rt);
        r.render(stampScene, stampCam);
      }
      r.setRenderTarget(null);
      r.setClearColor(old, alpha);
      r.autoClear = auto;
      trail.uTrail.value.set(x, s, TRAIL, TRAIL / res);
    },
    update(x, z) {
      for (const { uniforms, ring } of meshes) {
        const c = ring.cell * 2;
        uniforms.uGrid.value.set(Math.round(x / c) * c, Math.round(-z / c) * c, ring.cell);
      }
    },
    clear() {
      last = null;
    },
    dispose() {
      for (const m of meshes) {
        m.mesh.geometry.dispose();
        (m.mesh.material as THREE.Material).dispose();
      }
      sg.dispose();
      stampMat.dispose();
      rt.dispose();
    },
  };
}

/** Local ground plane around the rider, for fog that lies in the valley. */
export function setFogPlane(s: number, x: number) {
  const a = ground(x, s - 30);
  const b = ground(x, s + 60);
  shared.uFogPlane.value.set(lerpAt(a, b), (b - a) / 90, s, 0);
}
const lerpAt = (a: number, b: number) => a + (b - a) / 3;
