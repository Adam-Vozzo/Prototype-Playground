import * as THREE from 'three';
import { COMMON, LIGHTING, shared } from './glsl';

/**
 * Everything between the lit scene and the screen:
 *   scene (HDR + depth) -> half-res air: fog, light shafts, powder -> bloom -> grade -> brushwork.
 * The brushwork is an anisotropic Kuwahara filter. It finds which way each patch of the picture
 * runs, then paints it with the calmest of eight strokes, so edges stay crisp and surfaces turn
 * into dabs of colour.
 */
const FULL = `out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const HEAD = `layout(location = 0) out highp vec4 outColor; in vec2 vUv;\n`;

export interface Look { paint: number; exposure: number; saturation: number; shadowTint: THREE.Color; lightTint: THREE.Color; vignette: number }

export interface Atmosphere {
  readonly air: THREE.Scene;
  readonly depthUniform: THREE.IUniform;
  readonly look: Look;
  setSize(w: number, h: number, scale: number): void;
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void;
  /** Reduce cost on slow devices: 2 full, 1 lighter, 0 lightest. */
  setTier(tier: number): void;
  dispose(): void;
}

export function createAtmosphere(renderer: THREE.WebGLRenderer): Atmosphere {
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const cam = new THREE.Camera();
  const mesh = new THREE.Mesh(tri);
  mesh.frustumCulled = false;
  const stage = new THREE.Scene();
  stage.add(mesh);

  const target = (type: THREE.TextureDataType, opts: THREE.RenderTargetOptions = {}) =>
    new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...opts });
  const main = target(THREE.HalfFloatType, { depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, samples: 4 });
  main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const airRt = target(THREE.HalfFloatType);
  const bloom = [0, 1, 2, 3].map(() => target(THREE.HalfFloatType));
  const blurTmp = [0, 1, 2, 3].map(() => target(THREE.HalfFloatType));
  const graded = target(THREE.UnsignedByteType);
  const tensor = target(THREE.HalfFloatType);
  const tensorB = target(THREE.HalfFloatType);

  const uInvProj = { value: new THREE.Matrix4() };
  const uCamWorld = { value: new THREE.Matrix4() };
  const uTexel = { value: new THREE.Vector2() };
  const uAirTexel = { value: new THREE.Vector2() };
  const uDepthRange = { value: new THREE.Vector2(0.1, 4000) };
  const tDepth = { value: main.depthTexture as THREE.Texture };
  const pass = (fragment: string, uniforms: Record<string, THREE.IUniform>, defines?: Record<string, string | number>) =>
    new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FULL, fragmentShader: HEAD + fragment, uniforms, ...(defines && { defines }), depthTest: false, depthWrite: false });
  const LINEAR = `uniform vec2 uDepthRange; float linearDepth(float d) { float n = uDepthRange.x, f = uDepthRange.y; return n * f / (f - d * (f - n)); }`;

  // ---------- air ----------
  const airMat = pass(
    `${COMMON}${LIGHTING}${LINEAR}
    uniform sampler2D tDepth; uniform mat4 uInvProj, uCamWorld; uniform vec2 uAirTexel;
    float density(vec3 p) {
      float r = max(fogRel(p), -4.0);
      return uFogDensity * (0.30 + 1.05 * exp(-r / 11.0));
    }
    void main() {
      float d = texelFetch(tDepth, ivec2(vUv * vec2(textureSize(tDepth, 0))), 0).r;
      vec4 v = uInvProj * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); v.xyz /= v.w;
      vec3 end = (uCamWorld * vec4(v.xyz, 1.0)).xyz, ray = end - uEye; float len = length(ray); ray /= len;
      bool sky = d >= 1.0;
      float reach = min(len, 95.0), T = 1.0; vec3 L = vec3(0.0);
      float m = sat(dot(ray, uSun));
      vec3 haze = hazeColor(ray), beam = uSunCol * (0.10 + 0.30 * pow(m, 3.0) + 0.9 * pow(m, 16.0));
      float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      const int N = STEPS; float prev = 0.0;
      for (int i = 0; i < N; i++) {
        float f = (float(i) + j) / float(N), t = reach * f * (0.35 + 0.65 * f), dt = t - prev; prev = t;
        vec3 p = uEye + ray * t; float k = density(p) * dt, a = 1.0 - exp(-k);
        vec3 c = (uFar * vec4(p, 1.0)).xyz; vec2 e = abs(c.xy - 0.5);
        float s = max(e.x, e.y) > 0.49 ? 1.0 : texture(tFar, c - vec3(0, 0, 0.001));
        s *= ridgeShadow(groundLight(vec2(p.x, -p.z)), max(fogRel(p), 0.0), 1.0);
        L += T * a * (haze * 0.62 + beam * s); T *= 1.0 - a;
      }
      if (len > reach) {
        // Past the shadow map the haze is smooth, so integrate it in four strides.
        float far = sky ? 1400.0 : min(len, 1400.0);
        for (int i = 0; i < 4; i++) {
          float t0 = mix(reach, far, float(i * i) / 16.0), t1 = mix(reach, far, float((i + 1) * (i + 1)) / 16.0);
          float a = 1.0 - exp(-density(uEye + ray * (t0 + t1) * 0.5) * (t1 - t0));
          L += T * a * haze; T *= 1.0 - a;
        }
      }
      if (sky) { float keep = smoothstep(0.0, 0.30, ray.y); L *= mix(1.0, 0.35, keep); T = mix(T, 1.0, keep * 0.8); }
      outColor = vec4(L, T);
    }`,
    { ...shared, tDepth, uInvProj, uCamWorld, uAirTexel, uDepthRange },
    { STEPS: 14 },
  );

  // ---------- bloom ----------
  const tSrc = { value: null as THREE.Texture | null };
  const uDir = { value: new THREE.Vector2() };
  const brightMat = pass(
    `uniform sampler2D tSrc, tAir; uniform float uFirst;
    void main() {
      vec2 t = 1.0 / vec2(textureSize(tSrc, 0)); vec3 c = vec3(0.0);
      for (int i = 0; i < 4; i++) c += texture(tSrc, vUv + t * (vec2(i & 1, i >> 1) * 2.0 - 1.0)).rgb * 0.25;
      if (uFirst > 0.5) { vec4 a = texture(tAir, vUv); c = min(c * a.a + a.rgb, vec3(12.0)); float l = max(c.r, max(c.g, c.b)); c *= smoothstep(1.5, 4.2, l); } // sunlit snow stays below this, or it veils the whole picture
      outColor = vec4(c, 1.0);
    }`,
    { tSrc, tAir: { value: airRt.texture }, uFirst: { value: 1 } },
  );
  const blurMat = pass(
    `uniform sampler2D tSrc; uniform vec2 uDir;
    void main() { vec3 c = texture(tSrc, vUv).rgb * 0.227; c += (texture(tSrc, vUv + uDir * 1.385).rgb + texture(tSrc, vUv - uDir * 1.385).rgb) * 0.316; c += (texture(tSrc, vUv + uDir * 3.231).rgb + texture(tSrc, vUv - uDir * 3.231).rgb) * 0.0705; outColor = vec4(c, 1.0); }`,
    { tSrc, uDir },
  );

  // ---------- grade ----------
  const look: Look = { paint: 1, exposure: 1, saturation: 1.12, shadowTint: new THREE.Color(0.92, 0.97, 1.1), lightTint: new THREE.Color(1.04, 1.0, 0.94), vignette: 0.22 };
  const uLook = { value: new THREE.Vector4() };
  const gradeMat = pass(
    `${COMMON}${LINEAR}
    uniform sampler2D tScene, tDepth, tAir, tB0, tB1, tB2, tB3; uniform vec4 uLook; uniform vec3 uShadow, uLight; uniform vec2 uAirTexel;
    /** Filmic curve with a long shoulder, so sunlit snow keeps its colour instead of clipping. */
    vec3 film(vec3 x) { x *= 0.72; return sat((x * (2.35 * x + 0.05)) / (x * (2.18 * x + 0.62) + 0.13)); }
    vec4 air(float z) {
      // Take the half-res texel whose depth matches, so haze never bleeds across silhouettes.
      vec2 q = vUv / uAirTexel - 0.5, b = floor(q), f = q - b; vec4 sum = vec4(0.0); float w = 0.0;
      for (int i = 0; i < 4; i++) {
        vec2 o = vec2(i & 1, i >> 1), uv = (b + o + 0.5) * uAirTexel;
        float zz = linearDepth(texture(tDepth, uv).r);
        float k = (o.x > 0.5 ? f.x : 1.0 - f.x) * (o.y > 0.5 ? f.y : 1.0 - f.y) * (1.0 / (0.02 + abs(zz - z) / z)) + 1e-5;
        sum += texture(tAir, uv) * k; w += k;
      }
      return sum / w;
    }
    void main() {
      vec3 c = texture(tScene, vUv).rgb; float z = linearDepth(texture(tDepth, vUv).r);
      vec4 a = air(z); c = c * a.a + a.rgb;
      c += (texture(tB0, vUv).rgb * 0.05 + texture(tB1, vUv).rgb * 0.06 + texture(tB2, vUv).rgb * 0.07 + texture(tB3, vUv).rgb * 0.08);
      c = film(c * uLook.x);
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.30); // deepen the darks, hold the lights
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c *= mix(uShadow, uLight, smoothstep(0.12, 0.75, l));
      c = max(mix(vec3(l), c, uLook.y), 0.0);
      vec2 e = vUv - 0.5; c *= 1.0 - uLook.z * smoothstep(0.12, 0.62, dot(e, e) * 1.6);
      outColor = vec4(pow(sat(c), vec3(1.0 / 2.2)), 1.0);
    }`,
    {
      ...shared, tScene: { value: main.texture }, tDepth, tAir: { value: airRt.texture }, uAirTexel, uDepthRange, uLook,
      uShadow: { value: look.shadowTint }, uLight: { value: look.lightTint },
      tB0: { value: bloom[0].texture }, tB1: { value: bloom[1].texture }, tB2: { value: bloom[2].texture }, tB3: { value: bloom[3].texture },
    },
  );

  // ---------- brushwork ----------
  const tensorMat = pass(
    `uniform sampler2D tSrc; uniform vec2 uTexel;
    vec3 s(float x, float y) { return texture(tSrc, vUv + vec2(x, y) * uTexel).rgb; }
    void main() {
      vec3 a = s(-1.0, -1.0), b = s(0.0, -1.0), c = s(1.0, -1.0), d = s(-1.0, 0.0), e = s(1.0, 0.0), f = s(-1.0, 1.0), g = s(0.0, 1.0), h = s(1.0, 1.0);
      vec3 x = (c + 2.0 * e + h - a - 2.0 * d - f) * 0.25, y = (f + 2.0 * g + h - a - 2.0 * b - c) * 0.25;
      outColor = vec4(dot(x, x), dot(y, y), dot(x, y), 1.0);
    }`,
    { tSrc, uTexel },
  );
  const wideBlur = pass(
    `uniform sampler2D tSrc; uniform vec2 uDir;
    void main() { vec3 c = vec3(0.0); float w = 0.0; for (int i = -4; i <= 4; i++) { float k = exp(-float(i * i) / 9.0); c += texture(tSrc, vUv + uDir * float(i)).rgb * k; w += k; } outColor = vec4(c / w, 1.0); }`,
    { tSrc, uDir },
  );
  const paintMat = pass(
    `${LINEAR}
    uniform sampler2D tSrc, tTensor, tDepth; uniform vec2 uTexel; uniform float uPaint, uGrain;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() {
      vec3 g = texture(tTensor, vUv).xyz;
      float r = sqrt(max((g.y - g.x) * (g.y - g.x) + 4.0 * g.z * g.z, 0.0));
      float l1 = 0.5 * (g.x + g.y + r), l2 = 0.5 * (g.x + g.y - r);
      vec2 t = vec2(l1 - g.x, -g.z); t = dot(t, t) > 1e-12 ? normalize(t) : vec2(0.0, 1.0);
      float A = l1 + l2 > 1e-7 ? (l1 - l2) / (l1 + l2) : 0.0;
      // Broad strokes far away and on open snow, finer ones on whatever is close and in focus.
      float z = linearDepth(texture(tDepth, vUv).r);
      float R = float(RADIUS) * mix(1.0, 0.72, smoothstep(3.0, 7.0, z) * (1.0 - smoothstep(9.0, 26.0, z)));
      float a = R * clamp(1.0 + A, 1.0, 1.9), b = R / clamp(1.0 + A, 1.0, 1.9);
      mat2 SR = mat2(0.5 / a, 0.0, 0.0, 0.5 / b) * mat2(t.x, -t.y, t.y, t.x);
      int mx = int(sqrt(a * a * t.x * t.x + b * b * t.y * t.y)), my = int(sqrt(a * a * t.y * t.y + b * b * t.x * t.x));
      vec4 m[8]; vec3 s[8];
      for (int k = 0; k < 8; k++) { m[k] = vec4(0.0); s[k] = vec3(0.0); }
      const float zeta = 0.25, eta = 0.62;
      for (int y = -my; y <= my; y++) for (int x = -mx; x <= mx; x++) {
        vec2 v = SR * vec2(x, y); if (dot(v, v) > 0.25) continue;
        vec3 c = texture(tSrc, vUv + vec2(x, y) * uTexel).rgb;
        v *= 2.0; float w[8], sum = 0.0, vxx = zeta - eta * v.x * v.x, vyy = zeta - eta * v.y * v.y, q;
        q = max(0.0, v.y + vxx); w[0] = q * q; sum += w[0]; q = max(0.0, -v.x + vyy); w[2] = q * q; sum += w[2];
        q = max(0.0, -v.y + vxx); w[4] = q * q; sum += w[4]; q = max(0.0, v.x + vyy); w[6] = q * q; sum += w[6];
        v = 0.70710678 * vec2(v.x - v.y, v.x + v.y); vxx = zeta - eta * v.x * v.x; vyy = zeta - eta * v.y * v.y;
        q = max(0.0, v.y + vxx); w[1] = q * q; sum += w[1]; q = max(0.0, -v.x + vyy); w[3] = q * q; sum += w[3];
        q = max(0.0, -v.y + vxx); w[5] = q * q; sum += w[5]; q = max(0.0, v.x + vyy); w[7] = q * q; sum += w[7];
        float G = exp(-3.125 * dot(v, v)) / max(sum, 1e-5);
        for (int k = 0; k < 8; k++) { float wk = w[k] * G; m[k] += vec4(c * wk, wk); s[k] += c * c * wk; }
      }
      vec4 o = vec4(0.0);
      for (int k = 0; k < 8; k++) {
        vec3 mean = m[k].rgb / max(m[k].w, 1e-5); vec3 v = abs(s[k] / max(m[k].w, 1e-5) - mean * mean);
        float w = 1.0 / (1.0 + pow(700.0 * (v.r + v.g + v.b), 4.0)); o += vec4(mean * w, w);
      }
      vec3 paint = o.w > 0.0 ? o.rgb / o.w : texture(tSrc, vUv).rgb, raw = texture(tSrc, vUv).rgb;
      // A little of the drawing underneath keeps faces and stitching readable.
      vec3 c = mix(raw, paint, uPaint) + (raw - paint) * 0.12 * uPaint;
      // Canvas grain.
      c += (hash(floor(gl_FragCoord.xy) + 0.5) - 0.5) * 0.014 * uGrain;
      outColor = vec4(c, 1.0);
    }`,
    { tSrc: { value: graded.texture }, tTensor: { value: tensorB.texture }, tDepth, uTexel, uDepthRange, uPaint: { value: 1 }, uGrain: { value: 1 } },
    { RADIUS: 4 },
  );

  const run = (mat: THREE.ShaderMaterial, rt: THREE.WebGLRenderTarget | null) => {
    mesh.material = mat;
    renderer.setRenderTarget(rt);
    renderer.render(stage, cam);
  };
  const air = new THREE.Scene();
  let tier = 2;

  return {
    air,
    depthUniform: tDepth,
    look,
    setSize(w, h, scale) {
      const W = Math.max(8, Math.round(w * scale));
      const Hh = Math.max(8, Math.round(h * scale));
      main.setSize(W, Hh);
      graded.setSize(W, Hh);
      tensor.setSize(W >> 1, Hh >> 1);
      tensorB.setSize(W >> 1, Hh >> 1);
      airRt.setSize(W >> 1, Hh >> 1);
      for (let i = 0; i < 4; i++) {
        bloom[i].setSize(Math.max(2, W >> (i + 2)), Math.max(2, Hh >> (i + 2)));
        blurTmp[i].setSize(Math.max(2, W >> (i + 2)), Math.max(2, Hh >> (i + 2)));
      }
      uTexel.value.set(1 / W, 1 / Hh);
      uAirTexel.value.set(1 / (W >> 1), 1 / (Hh >> 1));
    },
    setTier(t) {
      tier = t;
      const samples = t >= 2 ? 4 : t === 1 ? 2 : 0;
      if (main.samples !== samples) {
        main.samples = samples;
        main.dispose();
      }
      paintMat.defines.RADIUS = t >= 2 ? 4 : 3;
      airMat.defines.STEPS = t >= 2 ? 14 : t === 1 ? 9 : 6;
      paintMat.needsUpdate = airMat.needsUpdate = true;
    },
    render(scene, camera) {
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      uInvProj.value.copy(camera.projectionMatrixInverse);
      uCamWorld.value.copy(camera.matrixWorld);
      uDepthRange.value.set(camera.near, camera.far);
      renderer.setRenderTarget(main);
      renderer.clear();
      renderer.render(scene, camera);

      run(airMat, airRt);
      if (air.children.length) {
        renderer.setRenderTarget(airRt);
        renderer.render(air, camera);
      }
      brightMat.uniforms.uFirst.value = 1;
      let src: THREE.Texture = main.texture;
      const levels = tier > 0 ? 4 : 3;
      for (let i = 0; i < 4; i++) {
        if (i >= levels) {
          renderer.setRenderTarget(bloom[i]);
          renderer.clear();
          continue;
        }
        tSrc.value = src;
        run(brightMat, bloom[i]);
        brightMat.uniforms.uFirst.value = 0;
        const b = bloom[i];
        tSrc.value = b.texture;
        uDir.value.set(1 / b.width, 0);
        run(blurMat, blurTmp[i]);
        tSrc.value = blurTmp[i].texture;
        uDir.value.set(0, 1 / b.height);
        run(blurMat, b);
        src = b.texture;
      }
      uLook.value.set(look.exposure, look.saturation, look.vignette, 0);
      run(gradeMat, graded);

      tSrc.value = graded.texture;
      run(tensorMat, tensor);
      tSrc.value = tensor.texture;
      uDir.value.set(1 / tensor.width, 0);
      run(wideBlur, tensorB);
      tSrc.value = tensorB.texture;
      uDir.value.set(0, 1 / tensor.height);
      run(wideBlur, tensor);
      paintMat.uniforms.tTensor.value = tensor.texture;
      paintMat.uniforms.uPaint.value = look.paint;
      run(paintMat, null);
      renderer.autoClear = auto;
    },
    dispose() {
      for (const r of [main, airRt, graded, tensor, tensorB, ...bloom, ...blurTmp]) r.dispose();
      for (const m of [airMat, brightMat, blurMat, gradeMat, tensorMat, wideBlur, paintMat]) m.dispose();
      main.depthTexture?.dispose();
      tri.dispose();
    },
  };
}
