/**
 * Paints a breed's coat into two textures laid out over the skin: the visible hair colour (alpha =
 * how much fur grows there) and the colour near the skin (alpha = how wet it looks). Patterns are
 * worked out from where each point sits on the resting cat, so they never show a texture seam.
 */
import {
  BufferGeometry, Color, GLSL3, LinearFilter, LinearMipmapLinearFilter, Matrix3, Mesh, NoBlending, OrthographicCamera, RawShaderMaterial, RGBAFormat,
  Scene, UnsignedByteType, Vector2, Vector3, WebGLRenderTarget, type WebGLRenderer,
} from 'three';
import type { Breed } from './breeds';
import type { CatData } from './data';

const PATTERNS = ['solid', 'tabby', 'spotted', 'point', 'calico', 'skin'];

const VERT = /* glsl */ `
  precision highp float;
  in vec2 uv; in vec3 position; in vec3 normal; in vec4 aKind;
  uniform vec2 uShift;
  out vec3 vP, vN; out vec4 vK;
  void main() { vP = position; vN = normal; vK = aKind; gl_Position = vec4(uv * 2.0 - 1.0 + uShift, 0.0, 1.0); }`;

const FRAG = /* glsl */ `
  precision highp float;
  in vec3 vP, vN; in vec4 vK;
  uniform vec3 uBase, uMark, uSecond, uRoot, uMarkRoot, uNose, uPads, uRim, uSkin;
  uniform vec4 uCoat;   // white, tick, pale, contrast
  uniform float uTip, uSeed;
  uniform int uPattern;
  uniform vec3 uHead;
  uniform vec3 uEye[2];
  uniform mat3 uEyeM[2];
  layout(location = 0) out vec4 oTip;
  layout(location = 1) out vec4 oRoot;

  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.3) * 0.28 + noise(p * 4.3 + 3.1) * 0.17; }
  float ss(float a, float b, float x) { return smoothstep(a, b, x); }

  /** x: nearest cell distance, y: cell id */
  vec2 cells(vec3 p) {
    vec3 i = floor(p), f = fract(p); vec2 r = vec2(9.0, 0.0);
    for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec3 g = vec3(x, y, z); vec3 q = i + g;
      vec3 o = vec3(hash(q), hash(q + 31.7), hash(q + 71.3)) * 0.8 + 0.1;
      float d = length(g + o - f);
      if (d < r.x) r = vec2(d, hash(q + 11.1));
    }
    return r;
  }

  float eyeEdge(int e, vec3 p) {
    vec3 q = uEyeM[e] * (p - uEye[e]);
    const float L = 1.15, H = 0.98;
    if (q.z < 0.1 || length(q) > 2.7) return 9.0;
    float t = clamp(abs(q.x) / L, 0.0, 1.0), droop = 0.17 * pow(max(0.0, -q.x / L), 3.0);
    float top = H * 0.78 * pow(max(0.0, 1.0 - pow(t, 2.1)), 0.86) - droop, bot = -H * 0.86 * pow(max(0.0, 1.0 - t * t), 0.95) - droop;
    float o = abs(q.x) - L;
    float up = max(0.0, length(q) - 1.42) * 0.6;       // skin standing clear of the eyeball isn't lid
    return up + (o > 0.0 ? length(vec2(o, q.y + (q.x < 0.0 ? 0.17 : 0.0))) : max(max(q.y - top, bot - q.y), o));
  }

  /** Distance out from the opening of the mouth, whose edge is the lip line. */
  float lipEdge(vec3 H) {
    vec3 q = (H - vec3(0.0, -2.52, 0.45)) / vec3(1.00, 0.44, 1.42);
    vec3 j = H - vec3(0.0, -1.3, -2.6);
    j = vec3(j.x, 0.96593 * j.y + 0.25882 * j.z, -0.25882 * j.y + 0.96593 * j.z) + vec3(0.0, -1.3, -2.6);
    vec3 w = (j - vec3(0.0, -2.28, 0.50)) / vec3(0.80, 0.32, 1.12);
    return min((length(q) - 1.0) * length(q) / length(q / vec3(1.00, 0.44, 1.42)), (length(w) - 1.0) * length(w) / length(w / vec3(0.80, 0.32, 1.12)));
  }

  void main() {
    vec3 P = vP, n = vN / max(length(vN), 1e-4), H = P - uHead;
    float ax = abs(P.x);
    float headK = ss(-7.0, -3.4, H.z) * ss(-6.2, -3.8, H.y);
    float ear = ss(0.02, 0.22, vK.w), earIn = ss(0.55, 0.9, vK.w);
    float leg = 1.0 - ss(12.5, 16.5, P.y);
    float tail = ss(-14.4, -16.2, P.z);
    float tailT = clamp((-15.0 - P.z) / 26.0, 0.0, 1.0);
    float under = ss(0.15, 0.8, -n.y) * (1.0 - tail) * ss(11.0, 14.0, P.y);
    float body = (1.0 - headK) * (1.0 - leg) * (1.0 - tail) * (1.0 - ear);
    vec3 J = P + 4.0 * (vec3(noise(P * 0.35 + uSeed), noise(P * 0.35 + 9.0), noise(P * 0.35 + 17.0)) - 0.5);
    float fine = fbm(P * 2.4) - 0.5;

    // ---- markings, 0..1
    float m = 0.0;
    float stripe = 0.0;
    {
      // flanks: narrow bars that break up and fade towards the belly
      float ph = J.z * 1.42 + (P.y - 20.0) * 0.16 * sin(P.z * 0.3) + ax * 0.10;
      float bars = ss(0.12, 0.42, sin(ph) * 0.8 + (fbm(P * 0.45 + uSeed) - 0.45) * 1.5 + fine * 0.5);
      bars *= ss(14.0, 18.0, P.y) * (1.0 - 0.55 * under);
      float spine = ss(1.35, 0.55, ax + fine * 0.8) * ss(0.4, 0.8, n.y);
      float b = max(bars * 0.92, spine);
      float legs = ss(0.15, 0.5, sin(J.y * 1.75) + fine) * ss(2.6, 4.5, P.y) * (0.5 + 0.5 * ss(-0.5, 0.6, n.x * sign(P.x) + n.z * 0.4));
      float rings = ss(-0.05, 0.5, sin(tailT * 50.0 + fine) + tailT * 0.5) * (0.55 + 0.45 * ss(-0.6, 0.3, n.y));
      rings = max(rings, ss(0.86, 0.94, tailT));
      // the M on the forehead, running back between the ears
      float top = ss(0.1, 0.9, H.y - 0.25 * H.z) * ss(1.4, 0.3, H.z);
      float crown = ss(0.10, 0.65, cos(ax * 4.6 + H.z * 0.22 - 0.4) + fine * 0.8) * top;
      crown *= ss(2.6, 1.9, ax + 0.18 * H.z);
      // lines sweeping back from the eyes across the cheeks
      float cheekZone = ss(1.7, 2.3, ax) * ss(0.6, -0.4, H.z) * ss(0.9, 0.2, H.y);
      float sweep = H.y + 0.16 * H.z;
      float cheeks = (ss(0.26, 0.10, abs(sweep + 0.35)) + ss(0.28, 0.10, abs(sweep + 1.65))) * cheekZone;
      float hd = max(crown, cheeks);
      hd = max(hd, 0.5 * ss(0.22, 0.05, abs(ax - 1.0 + H.y * 0.12)) * ss(-0.2, 0.4, H.y) * ss(1.2, 0.2, abs(H.z)));
      stripe = mix(mix(mix(b, legs, leg), rings, tail), hd, headK);
      stripe = mix(stripe, 0.45 + 0.4 * ss(2.4, 6.0, H.y), ear * (1.0 - earIn));
    }
    vec3 tip = uBase, root = uRoot;
    if (uPattern == 1) m = stripe;
    else if (uPattern == 2) {
      vec2 c = cells(vec3(J.x * 0.52, J.y * 0.52 + J.z * 0.05, J.z * 0.37) + uSeed);
      float open = step(0.25, c.y);
      float r = c.x + fine * 0.16;
      float ring = ss(0.54, 0.47, r), hole = ss(0.35, 0.27, r) * open;
      float spots = ring * ss(13.5, 16.0, P.y);
      vec2 s = cells(vec3(P.x, P.y, P.z) * 0.62 + 5.0);
      spots = mix(spots, ss(0.42, 0.33, s.x + fine * 0.1), leg);
      m = mix(mix(spots, stripe, max(headK, tail)), stripe, ear);
      float inside = ring * hole * body;
      tip = mix(tip, uSecond, inside * 0.9);
      m *= 1.0 - inside;
      m *= 1.0 - 0.35 * under;
    } else if (uPattern == 3) {
      float mask = ss(3.9, 2.3, length((H - vec3(0.0, -0.7, 1.2)) * vec3(0.92, 0.90, 0.60)) + fine * 0.6);
      m = max(mask, ear);
      m = max(m, (1.0 - ss(2.5, 10.5, P.y + fine * 1.5)) * leg);
      m = max(m, tail * ss(0.0, 0.10, tailT));
      m = max(m, 0.20 * ss(20.0, 27.0, P.y) * (1.0 - headK));
    } else if (uPattern == 0) m = (0.4 + fbm(P * 0.3)) * 0.5 + 0.25 * stripe;
    else if (uPattern == 5) m = ss(0.52, 0.66, fbm(P * 0.13 + uSeed)) * 0.75 + (fbm(P * 1.1) - 0.5) * 0.35;

    float k = clamp(m, 0.0, 1.0) * uCoat.w;
    if (uPattern == 1 || uPattern == 2) k *= 1.0 - 0.85 * ss(8.0, 12.0, P.z) * ss(27.0, 23.0, P.y) * ss(0.2, 0.7, n.z) * (1.0 - headK);   // markings fade out down the chest
    if (uPattern == 4) {
      float a = fbm(P * 0.10 + vec3(uSeed, 3.0, 1.0)) + fine * 0.05, b = fbm(P * 0.13 + vec3(11.0, uSeed, 5.0)) + fine * 0.05;
      vec3 patchTip = mix(uSecond * (1.0 - 0.32 * stripe), uMark, ss(0.49, 0.515, b + 0.05 * sign(P.x) * headK));
      vec3 patchRoot = mix(uSecond * 1.1, uMarkRoot, ss(0.49, 0.515, b));
      tip = patchTip; root = patchRoot;
      k = 0.0;
    }
    tip = mix(tip, uMark, k);
    root = mix(root, uMarkRoot, k);

    // ---- pale muzzle, spectacles, throat and belly
    float eyeD = min(eyeEdge(0, P), eyeEdge(1, P));
    float muzzle = ss(3.0, 1.5, length((H - vec3(0.0, -2.3, 1.6)) * vec3(0.95, 1.15, 0.8)));
    float specs = ss(0.75, 0.15, abs(eyeD - 0.32)) * 0.4 * step(eyeD, 5.0);
    float pale = max(max(muzzle, under * 0.75), max(specs, leg * 0.35 * ss(0.2, 0.8, -n.x * sign(P.x))));
    pale = max(pale, 0.5 * ss(8.0, 12.0, P.z) * ss(27.0, 23.0, P.y) * ss(0.2, 0.7, n.z) * (1.0 - headK));
    vec3 light = mix(uBase, vec3(0.86, 0.82, 0.76), 0.72);
    tip = mix(tip, light, pale * uCoat.z);
    root = mix(root, light, pale * uCoat.z);

    // ---- white spotting climbs from paws, chest and muzzle
    float order = mix(0.44, 0.98, ss(14.0, 25.5, P.y)) - under * 0.26;
    order = mix(order, 0.16 + 0.03 * ax + 0.02 * max(0.0, P.y - 18.0), ss(8.5, 11.5, P.z) * ss(27.5, 24.0, P.y) * ss(0.0, 0.6, n.z) * (1.0 - headK));
    order = mix(order, mix(0.05, 0.46, ss(1.5, 14.0, P.y)), leg);
    float face = 0.10 + 0.13 * max(0.0, length((H - vec3(0.0, -2.2, 2.0)) * vec3(1.0, 0.85, 0.75)) - 1.1) + 0.05 * ax;
    order = mix(order, face, headK);
    order = mix(order, 0.95, max(ear, tail * ss(0.98, 0.9, tailT)));
    order += (fbm(P * 0.28 + uSeed * 2.0) - 0.5) * 0.20 + fine * 0.04;
    float white = ss(0.015, -0.015, order - uCoat.x) * step(0.001, uCoat.x);
    tip = mix(tip, vec3(0.86, 0.84, 0.81), white);
    root = mix(root, vec3(0.88, 0.85, 0.81), white);

    // ---- small-scale life: no patch of real fur is one flat colour
    tip *= 0.94 + 0.16 * fbm(P * 0.8 + 3.0);
    float grow = 1.0, wet = 0.0;

    // ---- inside of the ears: warm skin showing through thin pale hair
    if (uPattern != 5) tip = mix(tip, mix(light, tip, 0.35), earIn);
    float hollow = earIn * ss(0.15, 0.5, vK.w);
    root = mix(root, mix(uSkin * vec3(1.04, 0.95, 0.92), uSkin * vec3(0.86, 0.60, 0.57), ss(5.0, 1.3, H.y)), earIn);

    // ---- bare skin
    float ny = H.y + 1.00;
    float half_ = mix(0.08, 0.52, ss(-0.58, 0.02, ny)) * ss(0.44, 0.24, ny);
    float nose = ss(0.05, -0.04, ax - half_ - fine * 0.05) * ss(1.65, 2.0, H.z) * ss(-0.72, -0.60, ny) * step(0.02, half_);
    float line = ss(0.09, 0.03, ax) * ss(1.8, 2.1, H.z) * ss(-2.1, -1.8, H.y) * ss(-1.3, -1.5, H.y);
    float lipD = lipEdge(H), front = ss(-1.4, -0.6, H.z) * headK;
    tip = mix(tip, uRim, max(line * 0.75, ss(0.15, 0.08, lipD) * front * 0.45));
    float lids = max(ss(0.90, 1.0, vK.z) * ss(0.30, 0.14, eyeD), ss(0.10, 0.04, eyeD) * step(eyeD, 5.0));
    float mouth = ss(0.11, 0.03, lipD) * front;
    float pad = vK.x * step(P.y, 2.2) * (1.0 - headK);
    vec3 bareCol = uSkin;
    float bare = 0.0;
    if (uPattern == 5) { bareCol = root * mix(vec3(1.0), vec3(1.05, 0.88, 0.84), ss(0.4, 0.9, headK) * 0.4 + leg * 0.3); bare = 0.0; root = mix(uBase, uMark, k) * mix(vec3(1.0), mix(vec3(1.0, 0.90, 0.87), vec3(0.94, 0.70, 0.66), ss(5.0, 1.3, H.y)), earIn); tip = root; }
    root = mix(root, uPads, pad); bare = max(bare, pad); wet = max(wet, pad * 0.12);
    root = mix(root, uNose * (0.92 + 0.2 * fbm(P * 9.0)), nose); bare = max(bare, nose); wet = max(wet, nose * 0.55);
    root = mix(root, mix(vec3(0.42, 0.13, 0.13), uRim, ss(0.75, 0.25, mouth)), ss(0.10, 0.45, mouth)); bare = max(bare, ss(0.15, 0.4, mouth)); wet = max(wet, mouth * 0.7);
    root = mix(root, uRim, lids); bare = max(bare, ss(0.4, 0.7, lids)); wet = max(wet, lids * 0.85);
    grow = 1.0 - bare;
    // the ear's lining is nearly naked; long wisps (guard hairs) cross it instead
    root *= 1.0 - 0.25 * hollow;
    wet = max(wet, hollow * 0.10);
    // a hairless cat has no use for the growth channel, so its wrinkles live there
    if (uPattern == 5) {
      vec3 S = P + 1.2 * (vec3(noise(P * 0.7), noise(P * 0.7 + 5.0), noise(P * 0.7 + 9.0)) - 0.5);
      vec3 T = S - uHead;
      float w = 0.0;
      w += 0.9 * ss(-0.1, 1.0, sin(T.y * 5.6 + T.x * T.x * 0.35)) * ss(0.4, 1.4, H.y) * ss(1.0, 0.0, H.z) * headK;
      w += 0.8 * ss(0.0, 1.0, sin((S.y * 0.55 + S.z) * 1.9 + noise(P * 0.4) * 4.0)) * (1.0 - headK) * ss(6.0, 12.0, P.z);
      w += 0.8 * ss(0.0, 1.0, sin(S.y * 2.4 + noise(P * 0.5) * 3.0)) * leg * ss(9.0, 14.0, P.y);
      w += 0.45 * ss(0.0, 1.0, sin(S.z * 1.5 + noise(P * 0.35) * 5.0)) * body;
      grow = 1.0 - clamp(w, 0.0, 1.0) * (1.0 - max(max(lids, nose), max(pad, ear)));
    }
    oTip = vec4(sqrt(clamp(tip, 0.0, 1.0)), grow);
    oRoot = vec4(sqrt(clamp(root, 0.0, 1.0)), wet);
  }`;

const lin = (hex: string) => {
  const c = new Color(hex); // three stores linear values
  return new Vector3(c.r, c.g, c.b);
};

export class CoatPainter {
  readonly target: WebGLRenderTarget;
  private scene = new Scene();
  private mat: RawShaderMaterial;
  private cam = new OrthographicCamera();

  constructor(geometry: BufferGeometry, data: CatData, size = 1024) {
    this.target = new WebGLRenderTarget(size, Math.round(size / data.uvAspect), {
      count: 2, format: RGBAFormat, type: UnsignedByteType, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: 4,
    });
    const eyes = ['eyeL', 'eyeR'].map((n) => new Vector3(...data.bones.find((b) => b.name === n)!.at));
    const frames = data.eye.frames.map((f) => new Matrix3().set(...(f.flat() as [number, number, number, number, number, number, number, number, number])));
    this.mat = new RawShaderMaterial({
      glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false, blending: NoBlending, side: 2,
      uniforms: {
        uBase: { value: null }, uMark: { value: null }, uSecond: { value: null }, uRoot: { value: null }, uMarkRoot: { value: null },
        uNose: { value: null }, uPads: { value: null }, uRim: { value: null }, uSkin: { value: null },
        uCoat: { value: [0, 0, 0, 0] }, uTip: { value: 0 }, uSeed: { value: 0 }, uPattern: { value: 0 }, uShift: { value: new Vector2() },
        uHead: { value: new Vector3(...(data.head as [number, number, number])) }, uEye: { value: eyes }, uEyeM: { value: frames },
      },
    });
    const mesh = new Mesh(geometry, this.mat);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  paint(gl: WebGLRenderer, b: Breed) {
    const u = this.mat.uniforms, c = b.coat;
    u.uBase.value = lin(c.base);
    u.uMark.value = lin(c.mark);
    u.uSecond.value = lin(c.second ?? c.mark);
    u.uRoot.value = lin(c.root);
    u.uMarkRoot.value = lin(c.markRoot ?? c.mark);
    u.uNose.value = lin(b.nose);
    u.uPads.value = lin(b.pads);
    u.uRim.value = lin(b.rim);
    u.uSkin.value = lin(b.skin);
    u.uCoat.value = [c.white, c.tick, c.pale, c.contrast];
    u.uPattern.value = PATTERNS.indexOf(c.pattern);
    u.uSeed.value = [...b.id].reduce((s, ch) => s + ch.charCodeAt(0), 0) % 17;
    const prev = gl.getRenderTarget();
    const auto = gl.autoClear;
    gl.autoClear = false;
    gl.setRenderTarget(this.target);
    // anything the skin map misses falls back to the cat's main colour
    const was = gl.getClearColor(new Color()), wasA = gl.getClearAlpha(), base = u.uBase.value as Vector3;
    gl.setClearColor(new Color(Math.sqrt(base.x), Math.sqrt(base.y), Math.sqrt(base.z)), 1);
    gl.clear();
    gl.setClearColor(was, wasA);
    // Draw shifted copies first so colour bleeds past every patch edge, then the real thing on top.
    const px = 2 / this.target.width;
    const shift = u.uShift.value as Vector2;
    for (const r of [4.5, 2.2, 0.8])
      for (let i = 0; i < 8; i++) {
        shift.set(Math.cos((i * Math.PI) / 4) * r * px, Math.sin((i * Math.PI) / 4) * r * px);
        gl.render(this.scene, this.cam);
      }
    shift.set(0, 0);
    gl.render(this.scene, this.cam);
    gl.setRenderTarget(prev);
    gl.autoClear = auto;
  }

  dispose() {
    this.target.dispose();
    this.mat.dispose();
  }
}
