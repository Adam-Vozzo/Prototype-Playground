import * as THREE from 'three';
import { Rng, clamp } from '../../core/rng';

/**
 * The painted skies. At load, thousands of soft billows are laid down back to front into four 180° panoramas:
 * 0 towers (cumulonimbus banks), 1 fair (small flat-based cumulus and bars), 2 deck (rain ceiling), 3 wisps (cirrus).
 * A fifth sheet holds paint: broad wash drift, brush strokes, the Milky Way, dry-brush.
 * A cloud texel is (which way the billow faces x, y, height in its cloud, cover), premultiplied, so the sky shader can
 * light the same clouds by the moon, the town or the sun without repainting them.
 */
export const PANO = { w: 2048, h: 512, span: 180, low: -2, high: 44 };

/** One puff: centre and radii in degrees, 0–1 seed, how soft its lower edge is, the cloud's base and top, which way the whole cloud faces here. */
class Puffs {
  at: number[] = []; info: number[] = []; face: number[] = [];
  add(x: number, y: number, rx: number, ry: number, seed: number, soft: number, base: number, top: number, fx: number, fy: number, mix: number, ink = 1): void {
    for (const wrap of [0, -PANO.span, PANO.span]) {
      const X = x + wrap; if (X + rx * 1.3 < 0 || X - rx * 1.3 > PANO.span) continue;
      this.at.push(X, y, rx, ry); this.info.push(seed, soft, base, top); this.face.push(fx, fy, mix, ink);
    }
  }
}

interface Cloud { x: number; base: number; w: number; h: number; peaks?: [number, number, number][]; lean?: number }

/**
 * A heaped cloud with a flat base, modelled at three sizes like a cauliflower: the cloud is a pile of domes, back and high to front and low;
 * each dome is a big soft mass with a crisp fringe of lobes over its shoulders; each lobe has a few crumbs. Lit edges fall on dark hollows behind.
 */
function cumulus(p: Puffs, r: Rng, c: Cloud): void {
  const { x, base, w, h } = c, half = w / 2, lean = c.lean ?? 0, top = base + h, unit = Math.min(w * 0.55, h * 1.1);
  const peaks = c.peaks ?? [[0, 0.62, 1], [-0.52, 0.46, r.range(0.4, 0.62)], [0.5, 0.5, r.range(0.35, 0.6)]];
  const roof = (X: number): number => { let m = 0; for (const [px, pw, ph] of peaks) { const k = X / half / pw - px / pw; if (Math.abs(k) < 1) m = Math.max(m, ph * Math.pow(1 - k * k, 0.5)); } return m * h; };
  const put = (X: number, y: number, rx: number, ry: number, soft: number, fx: number, fy: number, mix: number): void => p.add(x + X + lean * y, base + y, rx, ry, r.next(), soft, base, top, clamp(fx, -1, 1), clamp(fy, -1, 1), mix);
  const dome = (X: number, y: number, R: number, crisp: number, sag = 0): void => {
    const cx = (X / half) * 0.35, cy = (y / h) * 0.5 - 0.25 - sag;
    // Fringe first, so the mass covers the lobes' lower halves.
    for (let a = -0.25; a < 3.4; a += r.range(0.2, 0.42)) {
      const k = r.range(0.13, 0.32) * R, X1 = X + Math.cos(a) * (R - k * 0.45), y1 = y + Math.sin(a) * (R - k * 0.45) * 0.92, fx = Math.cos(a) * 0.95 + cx, fy = Math.sin(a) * 0.95 + cy;
      if (r.next() < crisp) for (let j = 0; j < 2; j++) { const b = a + r.range(-0.9, 0.9), q = k * r.range(0.2, 0.5); put(X1 + Math.cos(b) * k * 0.95, y1 + Math.sin(b) * k * 0.9, q * 1.1, q, 0.14, fx, fy, 0.45); }
      put(X1, y1, k * r.range(1, 1.2), k, r.next() < crisp ? 0.12 : 0.55, fx, fy, 0.5);
    }
    // The mass: rings of broad overlapping touches, each facing the way the dome does there.
    for (let ring = 0.72; ring >= 0; ring -= 0.24) for (let a = r.next(); a < 6.283; a += 0.55 / (ring + 0.24)) {
      const k = R * r.range(0.3, 0.46), fx = Math.cos(a) * ring * 1.15 + cx, fy = Math.sin(a) * ring * 1.15 + 0.12 + cy;
      put(X + Math.cos(a) * ring * R, y + Math.sin(a) * ring * R * 0.92, k * 1.1, k, 0.8, fx, fy, 0.8);
    }
  };
  // Hollows: a shaded body behind everything, so no sky shows through the pile.
  const cell = unit * 0.1; for (let y = h; y > 0; y -= cell) for (let X = -half; X < half; X += cell * 1.3) if (roof(X) > y + cell * 0.9) put(X, y, cell * 1.7, cell * 1.4, 0.5, X / half * 0.4, (y / h) * 0.7 - 0.35, 0.9);
  // Behind: the outline, a run of domes just under the roof. In front: bigger ones, sinking to the base.
  const list: [number, number, number, number, number?][] = [], small = unit < 7 ? 1.35 : 1;
  for (let X = -half; X < half;) { const y = roof(X), R = unit * r.range(0.1, 0.2) * (0.55 + 0.6 * (y / h)) * small; if (y > R * 0.5) list.push([X, Math.max(R * 0.35, y - R), R, 0.95]); X += R * r.range(0.75, 1.2); }
  for (let i = 0, n = Math.round(16 + (w * h) / 26); i < n; i++) { const X = r.range(-0.95, 0.95) * half, f = roof(X), y = f * Math.pow(r.next(), 0.8) * 0.86, R = unit * r.range(0.13, 0.26) * (1.1 - 0.35 * (y / h)) * small; if (y + R < f * 1.02 + unit * 0.02) list.push([X, y, R, y / h > 0.35 ? 0.8 : 0.5]); }
  for (let X = -half * 0.92; X < half * 0.92; X += unit * 0.13) { const R = unit * r.range(0.1, 0.16); if (roof(X) > R) list.push([X, R * r.range(-0.1, 0.4), R, 0.06, 0.55]); }
  list.sort((a, b) => b[1] - b[2] * 0.4 - (a[1] - a[2] * 0.4));
  for (const [X, y, R, k, sag] of list) dome(X, y, R, k, sag);
}

function towers(r: Rng): Puffs {
  const p = new Puffs();
  // A far, low bank all the way round, then the great ones. 90 on this sheet is straight ahead.
  for (let x = 0; x < 180; x += r.range(9, 15)) cumulus(p, r, { x, base: 0.6 + r.range(0, 0.8), w: r.range(12, 24), h: r.range(3, 6.5) });
  cumulus(p, r, { x: 158, base: 1.5, w: 44, h: 17.5, peaks: [[-0.12, 0.42, 1], [0.32, 0.42, 0.74], [-0.58, 0.36, 0.5], [0.7, 0.3, 0.36]], lean: -0.12 });
  cumulus(p, r, { x: 57, base: 1.2, w: 48, h: 21.5, peaks: [[0.02, 0.36, 1], [-0.34, 0.4, 0.7], [0.36, 0.34, 0.6], [0.72, 0.28, 0.32], [-0.74, 0.26, 0.36]], lean: 0.14 });
  cumulus(p, r, { x: 18, base: 1, w: 30, h: 14 });
  cumulus(p, r, { x: 123, base: 1, w: 28, h: 8.5, peaks: [[0.2, 0.5, 1], [-0.4, 0.5, 0.62], [0.72, 0.26, 0.5]] });
  cumulus(p, r, { x: 88, base: 0.8, w: 22, h: 4.6 });
  return p;
}
function fair(r: Rng): Puffs {
  const p = new Puffs();
  for (let i = 0; i < 20; i++) { // Bars lying along the horizon
    const x = r.range(0, 180), y = r.range(2.5, 11), w = r.range(9, 26); for (let k = -1; k <= 1; k += 0.09) { const t = 1 - k * k; p.add(x + k * w * 0.5, y + r.range(-0.12, 0.12), w * 0.09, (0.2 + t * 0.55) * r.range(0.7, 1.2), r.next(), 0.5, y - 0.35, y + 1, k * 0.5, 0.5, 0.7); }
  }
  for (const [x, base, w, h] of [[84, 19, 20, 4.6], [122, 13.5, 21, 5.4], [104, 27, 26, 5], [40, 25, 18, 4], [160, 23, 24, 5], [14, 18, 24, 6], [101, 9, 8, 1.9], [66, 30, 16, 3.4], [142, 33, 24, 4.6], [178, 12, 14, 3.4], [30, 35, 24, 5]] as const) {
    // Never the same heap twice: one head off centre, a shoulder or two, a trailing foot.
    const side = r.sign(), at = r.range(0.1, 0.4) * side, peaks: [number, number, number][] = [[at, r.range(0.3, 0.42), 1], [at - side * r.range(0.4, 0.55), r.range(0.28, 0.4), r.range(0.45, 0.75)], [-side * 0.62, 0.36, r.range(0.2, 0.34)]];
    if (r.chance(0.6)) peaks.push([at + side * 0.36, 0.24, r.range(0.35, 0.6)]);
    cumulus(p, r, { x, base, w, h: h * 1.12, peaks });
  }
  return p;
}
function deck(r: Rng): Puffs {
  const p = new Puffs();
  // A ceiling seen from below: rows of long rolls, wider and rounder the higher they hang. It stops short of the land, so light gets in under it.
  for (let row = 0, y = 46; y > 4.2; row++, y -= 1.3 + y * 0.12) {
    const rr = 1.2 + y * 0.27;
    for (let x = r.range(0, 5); x < 180; x += rr * r.range(0.9, 1.7)) { const k = r.range(0.75, 1.35); p.add(x, y + r.range(-0.4, 0.4) * rr, rr * k * 2.1, rr * k * 0.62, r.next(), 0.3 + r.next() * 0.6, y - rr * 3, y + rr, r.range(-0.5, 0.5), -0.55, 0.45); }
  }
  // Bellies: a few huge ones sagging below the rest, each a clump with a ragged hem.
  for (let i = 0; i < 13; i++) {
    const x = r.range(0, 180), y = 7 + 30 * Math.pow(r.next(), 1.3), w = 9 + y * 0.6, h = 1.8 + y * 0.17;
    for (let k = 0; k < 26; k++) { const a = r.range(-1, 1), b = Math.sqrt(1 - a * a), s = r.range(0.16, 0.34), up = r.range(-1, 0.7); p.add(x + a * w, y + up * b * h, w * s, h * s * 1.5, r.next(), up < -0.4 ? 0.2 : 0.6, y - h * 2.4, y + h, a * 0.7, up < -0.3 ? -0.85 : 0.35, 0.65); }
  }
  return p;
}
function wisps(r: Rng): Puffs {
  const p = new Puffs();
  for (let i = 0; i < 15; i++) { // One mare's tail: hairs fanning from a hook
    const x = r.range(0, 180), y = r.range(12, 42), len = r.range(14, 34), up = r.range(0.06, 0.24) * (r.chance(0.8) ? 1 : -1), hairs = r.int(4, 8);
    for (let k = 0; k < hairs; k++) { const o = (k / hairs - 0.5) * 3.4, bend = r.range(1.5, 5), l = len * r.range(0.5, 1); for (let t = 0; t <= 1; t += 0.05) p.add(x + t * l + k * 0.8, y + o * (1 - t * 0.4) + t * l * up + bend * t * t, l * 0.05, 0.16 + 0.5 * Math.sin(Math.PI * Math.min(1, t + 0.12)) * r.range(0.6, 1.2), r.next(), 0.95, y - 4, y + 8, 0, 0.5, 0.6, 0.3); }
  }
  return p;
}

const NOISE = /* glsl */ `
float sq(float x) { return x * x; } float pw(float x, float e) { return pow(max(x, 0.0), e); } // never pow() of something that can be negative, not even squared: phones answer "not a number", and it comes out black (test-strict.mjs)
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// Repeats every px cells across, so the sheets join up.
float pn(vec2 p, float px) { vec2 i = floor(p), w = fract(p); w = w * w * (3.0 - 2.0 * w); float a = mod(i.x, px), b = mod(i.x + 1.0, px);
  return mix(mix(hash(vec2(a, i.y)), hash(vec2(b, i.y)), w.x), mix(hash(vec2(a, i.y + 1.0)), hash(vec2(b, i.y + 1.0)), w.x), w.y); }
`;
const span = PANO.high - PANO.low;

/** Paints all five sheets. Slow-ish (tens of ms on a GPU), so once, before the first frame. */
export function paintClouds(renderer: THREE.WebGLRenderer): THREE.WebGLArrayRenderTarget {
  const target = new THREE.WebGLArrayRenderTarget(PANO.w, PANO.h, 5, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const quad = new THREE.PlaneGeometry(2, 2), scene = new THREE.Scene(), eye = new THREE.Camera();
  const puff = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */ `in vec4 aAt, aInfo, aFace; out vec2 vQ; out float vEl, vX; flat out vec4 vInfo, vFace; flat out float vBig;
void main() { vQ = position.xy * 1.25; vec2 p = aAt.xy + vQ * aAt.zw; vEl = p.y; vX = p.x; vInfo = aInfo; vFace = aFace; vBig = aAt.w;
  gl_Position = vec4(p.x / ${PANO.span.toFixed(1)} * 2.0 - 1.0, (p.y - ${PANO.low.toFixed(1)}) / ${span.toFixed(1)} * 2.0 - 1.0, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `precision highp float; in vec2 vQ; in float vEl, vX; flat in vec4 vInfo, vFace; flat in float vBig; out vec4 o;
${NOISE}
float n2(vec2 p) { return pn(p, 4096.0); }
void main() {
  float sd = vInfo.x * 91.0; vec2 q = vQ;
  // A lobe is never a circle: it's pushed about at two sizes, like a loaded brush set down.
  float wob = (n2(q * 1.7 + sd) - 0.5) * 0.5 + (n2(q * 4.3 + sd * 1.7) - 0.5) * 0.2;
  float r = length(q) * (1.0 + wob);
  float soft = mix(0.06 + 0.25 * vInfo.y, 0.12 + vInfo.y, smoothstep(0.35, -0.7, q.y));
  soft = max(soft, 0.09 / vBig);
  float a = smoothstep(1.0, 1.0 - soft, r);
  // Flat bases, with a slightly torn edge.
  float base = vInfo.z + (n2(vec2(vX * 0.9, sd * 0.01)) - 0.5) * 0.7;
  a *= smoothstep(base - 0.12, base + 0.35, vEl) * vFace.w;
  if (a < 0.004) discard;
  vec2 n = q * (0.55 + 0.45 * r);
  n += (vec2(n2(q * 2.6 + sd + 0.35), n2(q * 2.6 + sd + 9.35)) - 0.5) * 0.45;
  n = mix(n, vFace.xy, vFace.z);
  float h = clamp((vEl - vInfo.z) / max(0.1, vInfo.w - vInfo.z), 0.0, 1.0);
  o = vec4(vec3(clamp(n * 0.5 + 0.5, 0.0, 1.0), h) * a, a);
}`,
  });
  const wash = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */ `out vec2 vP; void main() { vP = (position.xy * 0.5 + 0.5) * vec2(${PANO.span.toFixed(1)}, ${span.toFixed(1)}); gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `precision highp float; in vec2 vP; out vec4 o;
${NOISE}
float f(vec2 p, float px) { return pn(p, px) * 0.5 + pn(p * 2.0 + vec2(0.0, 17.0), px * 2.0) * 0.28 + pn(p * 4.0 + vec2(0.0, 41.0), px * 4.0) * 0.22; }
void main() {
  vec2 p = vP;
  vec2 bend = vec2(f(p / 15.0, 12.0), f(p / 15.0 + vec2(0.0, 80.0), 12.0)) - 0.5;
  float drift = f((p + bend * vec2(0.0, 22.0)) * vec2(1.0 / 30.0, 1.0 / 9.0), 6.0);
  // Flat-brush strokes: long across, thin down, tilted by the same slow bend.
  float st = pn(vec2(p.x / 4.5, p.y * 1.5 + bend.y * 16.0), 40.0) * 0.55 + pn(vec2(p.x / 2.25, p.y * 4.2 + bend.y * 40.0), 80.0) * 0.45;
  // Milky Way: a leaning band, mottled, with a dark rift.
  float ax = (p.x - 78.0) * 0.5 - (p.y - 20.0) * 0.866 + bend.x * 9.0;
  float band = exp(-ax * ax / 45.0), rift = smoothstep(0.42, 0.62, f(p / 9.0 + vec2(0.0, 33.0), 20.0)) * exp(-sq(ax - 1.2) / 9.0);
  float mott = f(p / 4.5 + vec2(0.0, 7.0), 40.0) * 0.6 + f(p / 1.2 + vec2(0.0, 71.0), 150.0) * 0.4;
  float milk = (band * 0.4 + exp(-ax * ax / 9.0) * 0.75) * (0.42 + 0.55 * smoothstep(0.25, 0.8, mott)) * (1.0 - rift * 0.8);
  o = vec4(drift, st, clamp(milk, 0.0, 1.0), f(p / 2.5, 72.0));
}`,
  });
  const was = renderer.getRenderTarget(), auto = renderer.autoClear, colour = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
  renderer.autoClear = false; renderer.setClearColor(0, 0);
  const mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>(quad, puff); mesh.frustumCulled = false; scene.add(mesh);
  const rng = new Rng(1996);
  [towers, fair, deck, wisps].forEach((make, i) => {
    const p = make(rng.fork(`sky${i}`)), g = new THREE.InstancedBufferGeometry();
    g.index = quad.index; g.setAttribute('position', quad.getAttribute('position'));
    for (const [k, v] of [['aAt', p.at], ['aInfo', p.info], ['aFace', p.face]] as const) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(v), 4));
    g.instanceCount = p.at.length / 4; mesh.geometry = g;
    renderer.setRenderTarget(target, i); renderer.clear(); renderer.render(scene, eye); g.dispose();
  });
  mesh.geometry = quad; mesh.material = wash; renderer.setRenderTarget(target, 4); renderer.render(scene, eye);
  renderer.setRenderTarget(was); renderer.autoClear = auto; renderer.setClearColor(colour, alpha);
  quad.dispose(); puff.dispose(); wash.dispose();
  return target;
}
