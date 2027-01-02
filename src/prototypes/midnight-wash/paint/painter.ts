import * as THREE from 'three';
import { order, shared } from './materials';

const QUAD = /* glsl */ `out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const HEAD = `precision highp float; in vec2 vUv; layout(location = 0) out vec4 o;\n`;

/** Light to paint: highlights keep their hue until they burn out to paper, and the darkest dark is indigo with pigment in it. */
const TONE = /* glsl */ `
vec3 tone(vec3 c) {
  c = max(c, 0.0) * 1.55; float m = max(c.r, max(c.g, c.b)) + 1e-4; // mood.ts undoes this curve to hit its swatches: keep them in step
  vec3 burn = 1.0 - exp(-c), keep = c / m * (1.0 - exp(-m));
  return sqrt(mix(burn, keep, 0.6 * smoothstep(1.3, 2.6, m) * (1.0 - smoothstep(6.0, 14.0, m))));
}`;

/** Lights soak outwards. First step takes only what is marked as light. */
const SOAK = HEAD + /* glsl */ `uniform sampler2D tIn; uniform vec2 uStep; uniform float uFirst;
void main() { vec3 c = vec3(0.0); float w = 0.0;
  for (int i = -4; i <= 4; i++) { float g = exp(-float(i * i) * 0.13); vec4 t = texture(tIn, vUv + uStep * float(i)); c += (uFirst > 0.5 ? min(t.rgb, vec3(6.0)) * min(t.a, 1.0) : t.rgb) * g; w += g; }
  o = vec4(c / w, 1.0); }`;

/** The wet road's mirror, dragged down the picture. Bright things drag furthest. */
const SMEAR = HEAD + /* glsl */ `uniform sampler2D tIn; uniform vec2 uStep; uniform float uKeep;
void main() { vec3 c = vec3(0.0), top = vec3(0.0); float w = 0.0;
  for (int i = -7; i <= 7; i++) { float g = exp(-float(i * i) * 0.045); vec2 u = vUv + uStep * float(i), x = vec2(uStep.y * 0.35, 0.0); vec3 t = min(texture(tIn, u - x).rgb, vec3(5.0)) * 0.5 + min(texture(tIn, u + x).rgb, vec3(5.0)) * 0.5; c += t * g; w += g; top = max(top, t * g); }
  c = mix(c / w, top, 0.4); bool bad = any(isnan(c)) || any(isinf(c)); o = bad ? vec4(0.0) : vec4(c, uKeep); }`; // a broken dot laid over the last frame would never leave: keep what was there

/** Brushwork: each point takes the calmest of four neighbourhoods, which turns detail into flat washes with cut edges. Cars, being cels, are only smoothed. */
const WASH = HEAD + /* glsl */ `uniform sampler2D tColor, tGuide; uniform vec2 uPx; uniform float uBrush;
const vec2 TAP[5] = vec2[5](vec2(0.15, 0.3), vec2(1.15, 0.05), vec2(0.7, 1.15), vec2(1.95, 0.9), vec2(1.4, 1.95)); // scattered, so a thin line isn't printed over again beside itself
${TONE}
void main() {
  float cls = texture(tGuide, vUv).a; vec3 mid = tone(texture(tColor, vUv).rgb);
  if (cls < 0.2) { o = vec4(mid, 0.0); return; }
  if (cls > 0.7) {
    vec2 e = uPx * 0.75; float same = min(min(texture(tGuide, vUv + vec2(e.x * 1.4, 0.0)).a, texture(tGuide, vUv - vec2(e.x * 1.4, 0.0)).a), min(texture(tGuide, vUv + vec2(0.0, e.y * 1.4)).a, texture(tGuide, vUv - vec2(0.0, e.y * 1.4)).a));
    vec3 a = tone(texture(tColor, vUv + e * vec2(0.5, 0.25)).rgb) + tone(texture(tColor, vUv + e * vec2(-0.25, 0.5)).rgb) + tone(texture(tColor, vUv + e * vec2(-0.5, -0.25)).rgb) + tone(texture(tColor, vUv + e * vec2(0.25, -0.5)).rgb);
    o = vec4(mix(mid, a * 0.25, same < 0.9 ? 1.0 : 0.6), 1.0); return;
  }
  vec3 best = mid * 1e-4, mean[4]; float all = 1e-4, rough[4], busy = 0.0;
  for (int k = 0; k < 4; k++) {
    vec2 s = vec2((k & 1) == 0 ? 1.0 : -1.0, k < 2 ? 1.0 : -1.0) * uPx * uBrush; vec3 sum = vec3(0.0), sq = vec3(0.0);
    for (int i = 0; i < 5; i++) { vec3 c = tone(texture(tColor, vUv + s * TAP[i]).rgb); sum += c; sq += c * c; }
    sum *= 0.2; vec3 v = sq * 0.2 - sum * sum; mean[k] = sum; rough[k] = v.r + v.g + v.b; busy += rough[k];
  }
  // Near ties blend, so edges are cut but not stepped; where it's busy on every side (leaves, small stones) they all do, or the choice itself would draw a mesh.
  for (int k = 0; k < 4; k++) { float q = 1.0 / (4e-4 + rough[k] + 0.07 * busy); q *= q; best += mean[k] * q; all += q; }
  best /= all;
  o = vec4(best, 0.5);
}`;

/** Pigment, water and paper. */
const PICTURE = HEAD + /* glsl */ `
uniform sampler2D tWash, tGuide, tDepth, tSoft0, tSoft1, tPaint; uniform vec2 uPx; uniform float uUnit, uTime, uRain, uLod, uBoost;
float lum(vec3 c) { return dot(c, vec3(0.3, 0.56, 0.14)); }
/** Two dots of one surface, as far as the pen can tell. */
bool like(vec4 p, vec4 q) { return abs(p.a - q.a) < 0.08 && abs(p.b - q.b) < 0.006 && length(p.rg - q.rg) < 0.3; }
/** Ink from five dots in a row, this one in the middle. Every step between two of them (an outline, a seam, a fold) leaves ink for its share of the edge it's part of: the scene's smoothing splits an edge over the dots it crosses, so the line lands between dots, not on them. w: half its width. */
float strokes(vec4 a, vec4 b, vec4 m, vec4 p, vec4 q, float w, float inner) {
  a.a = max(a.a, 0.6); b.a = max(b.a, 0.6); m.a = max(m.a, 0.6); p.a = max(p.a, 0.6); q.a = max(q.a, 0.6); // sky, world and road are all one to the pen
  vec4 x[5] = vec4[5](a, b, m, p, q), d[6] = vec4[6](vec4(0.0), b - a, m - b, p - m, q - p, vec4(0.0));
  float s = 0.0, turn = length(d[1].rg) + length(d[2].rg) + length(d[3].rg) + length(d[4].rg);
  for (int i = 1; i < 5; i++) {
    vec4 e = d[i], l = d[i - 1] + e, r = e + d[i + 1]; vec2 M = max(abs(e.ab), max(abs(l.ab), abs(r.ab))); float cels = inner * smoothstep(0.84, 0.94, min(x[i - 1].a, x[i].a)), P = max(max(length(l.rg), length(r.rg)), 1e-3);
    float o = smoothstep(0.2, 0.34, M.x) * abs(e.a) / max(M.x, 1e-3);
    o = max(o, cels * 0.9 * smoothstep(0.005, 0.012, M.y) * abs(e.b) / max(M.y, 1e-4));
    o = max(o, cels * 0.65 * smoothstep(0.3, 0.5, P) * smoothstep(0.6, 0.85, P / max(turn, 1e-3)) * min(1.0, length(e.rg) / P)); // a fold turns all at once; a rounded panel a little at every dot
    s += o * clamp(w + 0.5 - abs(float(i) - 2.5), 0.0, 1.0);
  }
  return min(s, 1.0);
}
void main() {
  vec2 px = gl_FragCoord.xy / uUnit;                        // CSS pixels, so a brush is the same size on every screen
  vec4 broad = texture(tPaint, px / 830.0), fine = texture(tPaint, px / 210.0 + 0.31);
  float tooth = texture(tPaint, px / 104.0).b * 0.65 + fine.b * 0.35, sky = 1.0 - step(0.2, texture(tGuide, vUv).a);
  vec4 g0 = texture(tGuide, vUv); float cel = step(0.7, g0.a), calm = smoothstep(0.53, 0.58, g0.a) * (1.0 - cel); // calm: tarmac, laid flat with little grain
  // A hand cuts the edges of the washes; cels lie still on top.
  vec2 hand = ((broad.rg - 0.5) * 3.6 + (fine.rg - 0.5) * 2.0) * mix(1.0, 0.0, cel);
  vec2 u = vUv + hand * uPx * uUnit; vec4 g = texture(tGuide, u); cel = max(cel, step(0.7, g.a)); if (cel > 0.5) u = vUv;
  vec3 c = texture(tWash, u).rgb;
  // Rain on the painting itself: colour runs down it in places, and drops land, spread and leave a pale bloom with a dried rim.
  float bloom = 0.0, wetRim = 0.0;
  if (uRain > 0.02) {
    float run = smoothstep(0.52, 0.85, texture(tPaint, vec2(px.x / 230.0, px.y / 1900.0 + uTime * 0.012)).g);
    c = mix(c, textureLod(tWash, u + vec2(0.0, 16.0 * uPx.y * uUnit), uLod + 1.6).rgb, run * uRain * 0.42 * (1.0 - cel));
    vec2 cell = px / 170.0, id = floor(cell); vec3 r = fract(sin(vec3(dot(id, vec2(12.7, 311.7)), dot(id, vec2(269.5, 183.3)), dot(id, vec2(419.2, 71.9)))) * 43758.5453);
    float life = fract(uTime * 0.27 + r.z), size = (0.05 + 0.13 * r.x) * sqrt(life) * uRain, d = distance(fract(cell), 0.25 + 0.5 * r.xy) + ((fine.r - 0.5) * 0.09 + (broad.g - 0.5) * 0.12) * smoothstep(0.0, 0.3, life);
    float fade = (1.0 - life) * step(r.y, 0.75) * (1.0 - cel); bloom = (1.0 - smoothstep(size * 0.7, size, d)) * fade; wetRim = smoothstep(size * 0.75, size, d) * (1.0 - smoothstep(size, size * 1.12, d)) * fade;
  }
  vec3 near = textureLod(tWash, u, uLod + 2.4).rgb, wide = textureLod(tWash, u, uLod + 4.3).rgb;
  float l = lum(c);
  // Pigment is carried to the edge of a wash and dries there, darker, fading inwards; it settles in the hollows of the paper; it's never laid down evenly.
  float pool = clamp((lum(near) - l) * 2.4 + (lum(wide) - l) * 0.55, -0.12, 0.9);
  float lit = 0.3 + 0.7 * smoothstep(0.08, 0.3, lum(wide)); // away from the light the paper stops showing: one flat shape
  float mids = smoothstep(0.05, 0.3, l) * (1.0 - smoothstep(0.62, 0.95, l));
  float dens = 1.0 + (pool * 1.3 + (0.5 - tooth) * (0.05 + 0.22 * mids * smoothstep(0.25, 0.75, broad.g)) * (1.0 - 0.5 * sky) * (1.0 - 0.7 * calm) * lit + (broad.r - 0.5) * 0.24 * (1.0 - 0.6 * calm) * lit - bloom * 0.3 + wetRim * 0.18) * mix(1.0, 0.16, cel);
  c = pow(max(c, 1e-3), vec3(max(dens, 0.35)) * mix(vec3(1.0), vec3(1.12, 1.03, 0.9), clamp(dens - 1.0, 0.0, 1.0)));
  // Wet in wet: colour leans on its neighbours.
  c = mix(c, c * (0.5 + 0.5 * wide / max(lum(wide), 0.05)), 0.22 * (1.0 - cel));
  // Light soaking into wet paper: the front creeps unevenly, so the halo has fingers and a faint tide-line.
  vec2 creep = ((broad.gr - 0.5) * 46.0 + (fine.gr - 0.5) * 20.0) * uPx * uUnit;
  vec3 s0 = texture(tSoft0, u + creep * 0.6).rgb, s1 = texture(tSoft1, vUv + creep).rgb;
  vec3 halo = s0 * 0.85 + s1 * 1.8; float hl = max(halo.r, max(halo.g, halo.b));
  float front = smoothstep(0.02, 0.09, hl * (0.7 + 0.6 * broad.g));
  halo = halo * (0.55 + 0.45 * front) * smoothstep(0.0, 0.14, hl); hl = max(halo.r, max(halo.g, halo.b));
  // It lifts the colour under it and lays its own, rather than adding white: orange on blue would go grey.
  vec3 dye = pow(halo / max(hl, 1e-4), vec3(0.8)); float soak = 1.0 - exp(-hl * mix(2.6, 1.1, cel));
  c = mix(c, max(c, dye * (0.55 + 0.45 * soak)), soak);
  // Coloured ink round the cels, never black: thin and even, swelling in the shade, thinning in the light and with distance.
  vec4 xa = texture(tGuide, vUv - vec2(uPx.x * 2.0, 0.0)), xe = texture(tGuide, vUv + vec2(uPx.x * 2.0, 0.0)), ya = texture(tGuide, vUv - vec2(0.0, uPx.y * 2.0)), ye = texture(tGuide, vUv + vec2(0.0, uPx.y * 2.0));
  if (max(max(max(xa.a, xe.a), max(ya.a, ye.a)), g0.a) > 0.72) {
    vec2 dx = vec2(uPx.x, 0.0), dy = vec2(0.0, uPx.y); float z = 0.2 / (1.00005 - min(texture(tDepth, vUv).r, min(min(texture(tDepth, vUv - dx).r, texture(tDepth, vUv + dx).r), min(texture(tDepth, vUv - dy).r, texture(tDepth, vUv + dy).r))));
    float inner = smoothstep(46.0, 16.0, z); // far off only the outline is left
    float w = max(uUnit, 1.0) * mix(0.78, 0.36, smoothstep(9.0, 70.0, z)) * mix(1.25, 0.6, smoothstep(0.1, 0.75, lum(near)));
    // One odd dot on its own (a hair's breadth between two triangles) isn't a thing to draw round: the pen takes it for its neighbours.
    vec4 L = texture(tGuide, vUv - dx), R = texture(tGuide, vUv + dx), D = texture(tGuide, vUv - dy), U = texture(tGuide, vUv + dy), sw = texture(tGuide, vUv - uPx), ne = texture(tGuide, vUv + uPx), nw = texture(tGuide, vUv + vec2(-uPx.x, uPx.y)), se = texture(tGuide, vUv + vec2(uPx.x, -uPx.y));
    if (like(L, R) && like(D, U) && like(L, D)) g0 = L;
    if (like(g0, xa) && like(g0, sw) && like(g0, nw)) L = g0;
    if (like(g0, xe) && like(g0, se) && like(g0, ne)) R = g0;
    if (like(g0, ya) && like(g0, sw) && like(g0, se)) D = g0;
    if (like(g0, ye) && like(g0, nw) && like(g0, ne)) U = g0;
    vec2 ink = vec2(strokes(xa, L, g0, R, xe, w, inner), strokes(ya, D, g0, U, ye, w, inner));
    float line = min(1.0, length(ink)) * mix(0.92, 0.6, smoothstep(14.0, 80.0, z));
    c = mix(c, c * vec3(0.34, 0.24, 0.42) + vec3(0.03, 0.015, 0.05), line);
  }
  c = mix(vec3(lum(c)), c, 1.0 + 0.24 * uBoost) * (1.0 + 0.05 * uBoost);
  // A value plan: open the lights, keep the darks deep but blue.
  c = clamp(c, 0.0, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), 0.18);
  // The deepest dark is a near-neutral, faintly warm black: the hour's own colour is laid on it by what's painted. (mood.ts, PAPER: the same numbers.)
  c = vec3(0.016, 0.013, 0.014) + c * vec3(0.974, 0.972, 0.961);
  c *= 1.0 + (0.05 * tooth - 0.025) * lit; c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; // and half a step of grain, so a dark wash never shows bands
  o = vec4(c, 1.0);
}`;

/** Turns the 3D scene into a painting: mirror (small) → scene → soaking lights (small) → brushwork → pigment and paper. */
export class Painter {
  readonly renderer: THREE.WebGLRenderer;
  private scene!: THREE.WebGLRenderTarget; private wash!: THREE.WebGLRenderTarget;
  private soft: THREE.WebGLRenderTarget[] = []; private mirror: THREE.WebGLRenderTarget[] = [];
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private flat = new THREE.Scene();
  private eye = new THREE.Camera(); private below = new THREE.PerspectiveCamera();
  private soak = pass(SOAK, { tIn: null, uStep: new THREE.Vector2(), uFirst: 1 });
  private smear = Object.assign(pass(SMEAR, { tIn: null, uStep: new THREE.Vector2(), uKeep: 1 }), { transparent: true, blending: THREE.NormalBlending });
  private brush = pass(WASH, { tColor: null, tGuide: null, uPx: new THREE.Vector2(), uBrush: 1 });
  private picture = pass(PICTURE, { tWash: null, tGuide: null, tDepth: null, tSoft0: null, tSoft1: null, uPx: new THREE.Vector2(), uUnit: 1, uLod: 0 }, { uBoost: shared.uBoost, uTime: shared.uTime, uRain: shared.uRain, tPaint: shared.tPaint });
  /** A picture nobody looks at, for send() and warm(). */
  private desk = new THREE.WebGLRenderTarget(1, 1, { count: 2 }); private post = new THREE.Scene(); private parcel = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'void main() { gl_Position = vec4(2.0); }', fragmentShader: 'precision lowp float; layout(location = 0) out vec4 o; layout(location = 1) out vec4 p; void main() { o = p = vec4(0.0); }' }));
  private w = 0; private h = 0; private beat = 0; private seen = false; private last = new THREE.Vector3(); private when = 0;
  /** Device pixels per CSS pixel actually drawn. The loop lowers it when frames run long. */
  scale = 1;
  /** Four samples a pixel for the scene (not on dense screens, which don't need it). Set before resize(); turn off on a machine that can't keep up. */
  smooth = true;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the last pass does its own curve
    this.renderer.setOpaqueSort(order);
    this.quad.frustumCulled = this.parcel.frustumCulled = false; this.flat.add(this.quad); this.post.add(this.parcel);
    shared.tPaint.value = makePaint();
  }

  resize(cssW: number, cssH: number): void {
    const w = Math.max(2, Math.round(cssW * this.scale)), h = Math.max(2, Math.round(cssH * this.scale));
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    this.renderer.setPixelRatio(1); this.renderer.setSize(w, h, false);
    this.drop(); this.seen = false;
    this.scene = new THREE.WebGLRenderTarget(w, h, { count: 2, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, samples: this.smooth && this.scale < 1.6 ? 4 : 0, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    const guide = this.scene.textures[1]!; guide.type = THREE.UnsignedByteType; guide.minFilter = guide.magFilter = THREE.NearestFilter;
    this.wash = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    const mk = (x: number, y: number, depthBuffer = false, samples = 0): THREE.WebGLRenderTarget => new THREE.WebGLRenderTarget(Math.max(2, Math.round(x)), Math.max(2, Math.round(y)), { type: THREE.HalfFloatType, depthBuffer, samples });
    // The small ones follow the CSS size, so light soaks equally far on every screen.
    const k = cssH / 720; void k;
    this.soft = [mk(cssW / 4, cssH / 4), mk(cssW / 4, cssH / 4), mk(cssW / 16, cssH / 16), mk(cssW / 16, cssH / 16)];
    this.mirror = [mk(cssW / 3, cssH / 5, true, 4), mk(cssW / 3, cssH / 5), mk(cssW / 3, cssH / 5)];
  }
  private drop(): void { this.scene?.dispose(); this.scene?.depthTexture?.dispose(); this.wash?.dispose(); for (const t of [...this.soft, ...this.mirror]) t.dispose(); }

  private go(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null): void { this.quad.material = m; this.renderer.setRenderTarget(to); this.renderer.render(this.flat, this.eye); }

  /** What the wet road sees: the scene from under the tarmac, small. */
  private reflect(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    const on = shared.uWet.value > 0.02; shared.uMirror.value = 0;
    if (!on) { this.seen = false; return; }
    // On a slow machine the mirror is drawn every other frame; the road looks it up through the matrix it was drawn with, so it stays put.
    if (this.seen && this.scale < 0.85 && (this.beat ^= 1)) { shared.uMirror.value = 1; return; }
    P.setFromMatrixPosition(camera.matrixWorld); const old = this.seen && P.distanceToSquared(this.last) < 25; this.last.copy(P); this.seen = true;
    const n = shared.uRoadUp.value, at = shared.uRoadAt.value, b = this.below, [M0, M1, M2] = this.mirror as [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
    const e = V.copy(P).sub(at).dot(n);
    b.position.copy(P).addScaledVector(n, -2 * e);
    F.set(0, 0, -1).transformDirection(camera.matrixWorld).reflect(n); b.up.set(0, 1, 0).transformDirection(camera.matrixWorld).reflect(n);
    b.lookAt(V.copy(b.position).add(F)); b.updateMatrixWorld(true); b.fov = camera.fov; b.aspect = camera.aspect; b.near = camera.near; b.far = 420; b.updateProjectionMatrix(); // the far road is a sliver: leave its reflection to the sky
    shared.uMirrorMat.value.copy(HALF).multiply(b.projectionMatrix).multiply(b.matrixWorldInverse);
    const r = this.renderer; shared.uMirror.value = 2; shared.tMirror.value = shared.tMirrorSoft.value = null;
    r.setRenderTarget(M0); r.setClearColor(0, 0); r.clear(); r.render(scene, b);
    const u = this.smear.uniforms; u.tIn!.value = M0.texture; // Water takes a moment to move: each frame is laid over the last, or the moon through leaves would blink on the road.
    const t = shared.uTime.value; u.uKeep!.value = old ? 1 - Math.exp(-Math.max(0, t - this.when) * 13) : 1; this.when = t;
    r.autoClear = false; u.uStep!.value.set(0, 0.8 / M0.height); this.go(this.smear, M2); r.autoClear = true;
    u.uKeep!.value = 1; u.tIn!.value = M2.texture; u.uStep!.value.set(0, 2.6 / M0.height); this.go(this.smear, M1);
    shared.uMirror.value = 1; shared.tMirror.value = M2.texture; shared.tMirrorSoft.value = M1.texture;
  }

  /** Hands a geometry's new attributes to the graphics card now. Left alone, they'd all go at once in the first frame that shows it. */
  send(g: THREE.BufferGeometry): void { this.parcel.geometry = g; g.setDrawRange(0, 0); this.renderer.setRenderTarget(this.desk); this.renderer.render(this.post, this.eye); }

  /** Before the night starts: makes every shader there is in the scene, hidden things' too, and sends what they're made of, so nothing is met for the first time at speed. */
  async warm(scene: THREE.Scene, camera: THREE.PerspectiveCamera): Promise<void> {
    const r = this.renderer; let late = 0;
    r.setRenderTarget(this.scene); // a shader is made for the kind of picture it paints
    await Promise.race([r.compileAsync(scene, camera), new Promise((f) => { late = window.setTimeout(f, 8000); })]); clearTimeout(late);
    const was: [THREE.Object3D, boolean, boolean][] = []; for (const f of this.errands) f(r);
    scene.traverse((o) => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    camera.layers.enable(1); r.setRenderTarget(this.desk); r.render(scene, camera); for (const [o, seen, culled] of was) { o.visible = seen; o.frustumCulled = culled; } this.pin();
  }
  /** What something is made of goes to the graphics card a piece with each picture, a while before it's seen. */
  soon(o: THREE.Object3D): void { o.traverse((m) => { if (!(m instanceof THREE.Mesh)) return; const g = m.geometry as THREE.BufferGeometry; if (this.drip.includes(g)) return; this.drip.push(g); g.addEventListener('dispose', () => { const i = this.drip.indexOf(g); if (i >= 0) this.drip.splice(i, 1); }); }); }
  /** All of it's there. */
  get idle(): boolean { return !this.drip.length; }
  private drip: THREE.BufferGeometry[] = [];
  private deliver(): void { const g = this.drip.shift(); if (!g) return; const { start, count } = g.drawRange; this.send(g); g.setDrawRange(start, count); }
  /** Run before each picture: whatever has pictures of its own to send. */
  readonly errands: ((r: THREE.WebGLRenderer) => void)[] = [];
  /** A shader made once is kept. three.js throws one out with the last thing that used it, and then the next rival would have to wait for it again. */
  private pin(): void { const all = this.renderer.info.programs; if (!all || all.length === this.pinned.size) return; for (const p of all) if (!this.pinned.has(p)) { this.pinned.add(p); p.usedTimes++; } }
  private pinned = new Set<object>();
  /** With each picture, what it isn't about. */
  before(): void { for (const f of this.errands) f(this.renderer); this.deliver(); this.pin(); }

  /** The shaders of something that'll be shown later, made without holding up the picture. */
  mix(o: THREE.Object3D, scene: THREE.Scene, camera: THREE.Camera): void { const r = this.renderer, was = r.getRenderTarget(); r.setRenderTarget(this.scene); void r.compileAsync(o, camera, scene).catch(() => {}); r.setRenderTarget(was); }

  /** `camera` must be up to date. Objects only on layer 1 are drawn in the picture but not in the road's reflection. */
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    const r = this.renderer, S = this.soft; camera.layers.enable(1); this.before();
    this.reflect(scene, camera);
    r.setRenderTarget(this.scene); r.setClearColor(0, 0); r.clear(); r.render(scene, camera);
    const b = this.soak.uniforms, [color, guide] = this.scene.textures;
    const soak = (src: THREE.Texture, a: THREE.WebGLRenderTarget, z: THREE.WebGLRenderTarget, first: number): void => {
      b.tIn!.value = src; b.uFirst!.value = first; b.uStep!.value.set(1 / a.width, 0); this.go(this.soak, a);
      b.tIn!.value = a.texture; b.uFirst!.value = 0; b.uStep!.value.set(0, 1 / a.height); this.go(this.soak, z);
    };
    soak(color!, S[0]!, S[1]!, 1); soak(S[1]!.texture, S[2]!, S[3]!, 0);
    const w = this.brush.uniforms; w.tColor!.value = color; w.tGuide!.value = guide; w.uPx!.value.set(1 / this.w, 1 / this.h); w.uBrush!.value = Math.max(0.8, 1.15 * this.scale);
    this.go(this.brush, this.wash);
    const f = this.picture.uniforms;
    f.tWash!.value = this.wash.texture; f.tGuide!.value = guide; f.tDepth!.value = this.scene.depthTexture; f.tSoft0!.value = S[1]!.texture; f.tSoft1!.value = S[3]!.texture;
    f.uPx!.value.set(1 / this.w, 1 / this.h); f.uUnit!.value = this.scale; f.uLod!.value = Math.log2(Math.max(this.scale, 0.25));
    this.go(this.picture, null);
  }

  dispose(): void { this.drop(); this.desk.dispose(); this.parcel.material.dispose(); for (const m of [this.soak, this.smear, this.brush, this.picture]) m.dispose(); shared.tPaint.value?.dispose(); shared.tPaint.value = null; shared.tMirror.value = shared.tMirrorSoft.value = null; this.quad.geometry.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss(); }
}
const P = new THREE.Vector3(), V = new THREE.Vector3(), F = new THREE.Vector3();
const HALF = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

function pass(fragmentShader: string, values: Record<string, unknown>, more: Record<string, THREE.IUniform> = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: QUAD, fragmentShader, uniforms: { ...Object.fromEntries(Object.entries(values).map(([k, value]) => [k, { value }])), ...more } });
}

/**
 * One tiling texture that everything painted is made of, so noise is cheap and mip-mapped (no shimmer far off).
 * r, g: two soft clouds of pigment. b: the height of cold-press paper. a: slow warped hills whose contours are backruns.
 */
function makePaint(): THREE.DataTexture {
  const N = 256, out = new Uint8Array(N * N * 4), ch = [0, 1, 2, 3].map(() => new Float32Array(N * N));
  const table = new Float32Array(4096); let q = 1234567; for (let i = 0; i < 4096; i++) { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; table[i] = q / 4294967296; }
  const noise = (x: number, y: number, per: number, seed: number): number => {
    const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const at = (a: number, b: number): number => table[((((a % per) + per) % per) * 57 + (((b % per) + per) % per) * 131 + seed * 911 + ((((a % per) + per) % per) * (((b % per) + per) % per)) * 7) & 4095]!;
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x: number, y: number, per: number, seed: number, oct: number): number => { let s = 0, a = 0.5, p = per; for (let i = 0; i < oct; i++) { s += a * noise(x * p, y * p, p, seed + i); a *= 0.52; p *= 2; } return s; };
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    const x = i / N, y = j / N;
    ch[0]![k] = fbm(x, y, 4, 1, 5); ch[1]![k] = fbm(x, y, 5, 11, 5);
    ch[2]![k] = fbm(x, y, 40, 21, 3) + 0.35 * Math.abs(noise(x * 64, y * 64, 64, 31) - 0.5);
    const wx = noise(x * 8, y * 8, 8, 41) * 0.09 + noise(x * 24, y * 24, 24, 42) * 0.025, wy = noise(x * 8, y * 8, 8, 43) * 0.09 + noise(x * 24, y * 24, 24, 44) * 0.025;
    ch[3]![k] = noise((x + wx) * 5, (y + wy) * 5, 5, 45) * 0.8 + 0.2 * noise((x + wx) * 10, (y + wy) * 10, 10, 46);
  }
  ch.forEach((c, n) => { let lo = 9, hi = -9; for (const v of c) { if (v < lo) lo = v; if (v > hi) hi = v; } const m = (lo + hi) / 2, s = 1.12 / (hi - lo); for (let k = 0; k < c.length; k++) out[k * 4 + n] = Math.max(0, Math.min(255, Math.round(((c[k]! - m) * s + 0.5) * 255))); });
  const t = new THREE.DataTexture(out, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
