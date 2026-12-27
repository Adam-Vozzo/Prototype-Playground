/**
 * Everything thin and brief in the simulation, in one draw call: flames, steam, sparks jumping between metal,
 * the streaks that fall in the Beat, loose lint. A stroke is a painted strip from `a` to `b` that turns its
 * broad side to the camera. The list is rebuilt every simulation step.
 */
import * as T from 'three';
import type { V3 } from '../game/types';
import { air, fogPars } from '../look/materials';
import { field, random, sheet, type Ink } from '../look/paint';

export type Frame = 'flame' | 'puff' | 'arc' | 'streak' | 'halo' | 'lint' | 'ember' | 'thread' | 'bubble' | 'feather';
const MAX = 640;
/** Pixel rectangles in the 256 px sheet: x, y, w, h, how many frames sit side by side. */
const cells: Record<Frame, [number, number, number, number, number]> = {
  flame: [0, 0, 32, 64, 8],
  puff: [0, 64, 64, 64, 4],
  arc: [0, 128, 16, 64, 4],
  streak: [64, 128, 8, 64, 1],
  thread: [80, 128, 8, 64, 1],
  ember: [96, 128, 8, 8, 1],
  halo: [128, 128, 64, 64, 1],
  lint: [0, 192, 32, 32, 4],
  bubble: [192, 128, 16, 16, 2],
  feather: [224, 128, 16, 32, 1],
};

export class Strokes {
  mesh: T.Mesh;
  private n = 0;
  private gone = false;
  private a = new Float32Array(MAX * 4);
  private b = new Float32Array(MAX * 4);
  private uv = new Float32Array(MAX * 4);
  private col = new Float32Array(MAX * 4);
  private geo = new T.InstancedBufferGeometry();

  constructor() {
    const g = this.geo;
    g.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const attr = (name: string, data: Float32Array) =>
      g.setAttribute(name, new T.InstancedBufferAttribute(data, 4).setUsage(T.DynamicDrawUsage));
    attr('aA', this.a);
    attr('aB', this.b);
    attr('aUv', this.uv);
    attr('aCol', this.col);
    g.instanceCount = 0;
    const mat = new T.ShaderMaterial({
      uniforms: { ...air, map: { value: borrow() }, uLines: { value: 540 } },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      // Premultiplied: alpha 0 with colour adds light, alpha 1 covers. One material does fire and steam.
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */ `
        attribute vec4 aA, aB, aUv, aCol;
        uniform float uLines;
        varying vec2 vUv; varying vec4 vCol; varying float vAdd; varying vec3 vWorld;
        void main(){
          vec3 mid = mix(aA.xyz, aB.xyz, position.y);
          vec3 axis = aB.xyz - aA.xyz;
          vec3 side = cross(axis, cameraPosition - mid);
          float l = length(side);
          side = l > 1e-4 ? side / l : vec3(1., 0., 0.);
          // A far cord would be thinner than a pixel and break into dashes: keep it three wide (the paint fills the
          // middle third of its tile) and let it fade by as much instead.
          float least = 6. * distance(mid, cameraPosition) / (projectionMatrix[1][1] * uLines);
          float wide = max(abs(aA.w), least);
          vWorld = mid - side * position.x * wide * (aA.w < 0. ? -1. : 1.);
          vUv = vec2(mix(aUv.x, aUv.z, position.x + .5), mix(aUv.y, aUv.w, position.y));
          vCol = aCol; vAdd = max(0., aB.w);
          bool round = aB.w > .99 || aB.w < -.5;
          if(!round) vCol.a *= abs(aA.w) / wide;
          if(round){
            // Light and cloud face the eye squarely, and stand forward so that floors don't slice them.
            vec3 c = (aA.xyz + aB.xyz) * .5;
            vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
            vWorld = c + (rt * position.x + up * (position.y - .5)) * aA.w;
          }
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
          if(round){
            vec3 to = cameraPosition - vWorld;
            vec4 near = projectionMatrix * viewMatrix * vec4(vWorld + to * min(.6, abs(aA.w) * .5 / length(to)), 1.);
            gl_Position.z = near.z / near.w * gl_Position.w;
          }
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; varying vec4 vCol; varying float vAdd;
        uniform sampler2D map;
        ${fogPars}
        void main(){
          vec4 t = texture2D(map, vUv);
          float a = t.a * vCol.a;
          if(a < mix(.02, .001, step(.99, vAdd))) discard;
          vec3 c = airy(t.rgb * vCol.rgb);
          // Light added to the picture must fade in fog, not turn into fog.
          float d = distance(vWorld, cameraPosition);
          float thin = exp(-pow(max(0., d - uFogRange.x) / (uFogRange.y - uFogRange.x) * 1.7, 1.25));
          c = mix(c, t.rgb * vCol.rgb * thin, vAdd);
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1. - vAdd));
        }`,
    });
    this.mesh = new T.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.mesh.onBeforeRender = (renderer) => {
      mat.uniforms.uLines.value = renderer.getRenderTarget()?.height ?? renderer.domElement.height;
    };
  }
  begin() {
    this.n = 0;
  }
  /** `frame` picks one of a set; `add` 1 is pure light, 0 covers what is behind, -1 is a cloud. A negative width mirrors it. */
  line(a: V3, b: V3, width: number, kind: Frame, frame: number, color: T.Color, alpha = 1, add = 0) {
    this.raw(a.x, a.y, a.z, b.x, b.y, b.z, width, kind, frame, color, alpha, add);
  }
  raw(ax: number, ay: number, az: number, bx: number, by: number, bz: number, width: number, kind: Frame, frame: number, color: T.Color, alpha: number, add: number) {
    if (this.n >= MAX) return;
    const i = this.n++ * 4,
      [x, y, w, h, n] = cells[kind],
      k = (Math.abs(Math.floor(frame)) % n) * w;
    this.a[i] = ax;
    this.a[i + 1] = ay;
    this.a[i + 2] = az;
    this.a[i + 3] = width;
    this.b[i] = bx;
    this.b[i + 1] = by;
    this.b[i + 2] = bz;
    this.b[i + 3] = add;
    this.uv[i] = (x + k + 0.25) / 256;
    this.uv[i + 1] = 1 - (y + h - 0.25) / 256;
    this.uv[i + 2] = (x + k + w - 0.25) / 256;
    this.uv[i + 3] = 1 - (y + 0.25) / 256;
    this.col[i] = color.r;
    this.col[i + 1] = color.g;
    this.col[i + 2] = color.b;
    this.col[i + 3] = alpha;
  }
  /** A square one, centred, standing upright. */
  card(at: V3, size: number, kind: Frame, frame: number, color: T.Color, alpha = 1, add = 0) {
    this.raw(at.x, at.y - Math.abs(size) / 2, at.z, at.x, at.y + Math.abs(size) / 2, at.z, size, kind, frame, color, alpha, add);
  }
  end() {
    const g = this.geo;
    g.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    for (const k of ['aA', 'aB', 'aUv', 'aCol']) {
      const at = g.getAttribute(k) as T.InstancedBufferAttribute;
      at.clearUpdateRanges();
      at.addUpdateRange(0, this.n * 4);
      at.needsUpdate = true;
    }
  }
  dispose() {
    if (this.gone) return;
    this.gone = true;
    this.geo.dispose();
    giveBack();
    (this.mesh.material as T.Material).dispose();
    this.mesh.removeFromParent();
  }
}

/* ---- the painted sheet ---- */
/** Painting it takes twenty milliseconds, too long for a room that is made while somebody walks: there is one, for as long as anybody draws with it. */
let own: T.CanvasTexture | undefined,
  users = 0;
const borrow = () => (users++, (own ??= paint())),
  giveBack = () => {
    if (--users) return;
    own?.dispose();
    own = undefined;
  };
function paint() {
  const t = sheet(
    256,
    256,
    (c, r) => {
      c.clearRect(0, 0, 256, 256);
      fire(c);
      for (let i = 0; i < 4; i++) puff(c, i * 64, 64, random(31 + i));
      for (let i = 0; i < 4; i++) bolt(c, i * 16, 128, r);
      const s = c.createLinearGradient(0, 128, 0, 192);
      s.addColorStop(0, 'rgba(255,255,255,0)');
      s.addColorStop(0.75, 'rgba(255,255,255,.8)');
      s.addColorStop(1, 'rgba(255,255,255,1)');
      c.fillStyle = s;
      c.fillRect(66, 128, 3, 64);
      c.fillStyle = '#fff';
      c.fillRect(82, 128, 3, 64);
      c.fillRect(97, 129, 6, 6);
      const g = c.createRadialGradient(160, 160, 0, 160, 160, 32);
      for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(255,255,255,${0.85 * (1 - i / 10) ** 2.6})`);
      c.fillStyle = g;
      c.fillRect(128, 128, 64, 64);
      bubble(c, 192, 128, false);
      bubble(c, 208, 128, true);
      feather(c, 224, 128);
      for (let i = 0; i < 4; i++) tuft(c, i * 32, 192, random(71 + i));
    },
    5,
  );
  t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
  t.generateMipmaps = false;
  t.minFilter = T.NearestFilter;
  return t;
}
/** Eight frames of a small fire automaton, five flat colours, wide at the foot. */
function fire(c: Ink) {
  const W = 32,
    H = 64,
    heat = new Float32Array(W * H),
    r = random(19);
  const inks = ['#5e2016', '#a23c1d', '#dc7a2a', '#f7b64e', '#fff0bd'];
  const step = () => {
    for (let x = 0; x < W; x++) {
      const k = 1 - Math.abs((x - 15.5) / 11);
      heat[(H - 1) * W + x] = k > 0 ? Math.min(1, 0.55 + k * 0.9) * (0.8 + 0.3 * r()) : 0;
    }
    for (let y = 0; y < H - 1; y++)
      for (let x = 0; x < W; x++) {
        const from = heat[(y + 1) * W + Math.min(W - 1, Math.max(0, x + ((r() * 3) | 0) - 1))];
        // Lose more heat toward the sides, so it draws to a point.
        const lose = 0.004 + r() * 0.026 + Math.abs(x - 15.5) * 0.0021;
        heat[y * W + x] = Math.max(0, heat[y * W + x] * 0.25 + from * 0.75 - lose);
      }
  };
  for (let i = 0; i < 90; i++) step();
  for (let f = 0; f < 8; f++) {
    for (let i = 0; i < 3; i++) step();
    for (let y = 0; y < H; y++)
      for (let x = 1; x < W - 1; x++) {
        const v = heat[y * W + x];
        if (v < 0.2) continue;
        c.fillStyle = inks[Math.min(4, Math.floor((v - 0.2) * 6))];
        c.fillRect(f * W + x, y, 1, 1);
      }
  }
}
/** A ring with a bright corner; and the same one bursting. */
function bubble(c: Ink, x: number, y: number, burst: boolean) {
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 16; i++) {
      const d = Math.hypot(i - 7.5, j - 7.5),
        a = Math.atan2(j - 7.5, i - 7.5);
      let k = 0;
      if (burst) k = d > 5.2 && d < 7.9 && Math.sin(a * 5) > 0.35 ? 0.9 : 0;
      else if (d < 7.2) k = d > 5.6 ? 0.8 : Math.hypot(i - 4.8, j - 4.8) < 1.7 ? 1 : 0.2 + (j > 10 ? 0.18 : 0);
      if (!k) continue;
      c.fillStyle = `rgba(255,255,255,${k})`;
      c.fillRect(x + i, y + j, 1, 1);
    }
}
/** One small feather, quill down. */
function feather(c: Ink, x: number, y: number) {
  for (let j = 0; j < 32; j++) {
    const k = j / 25,
      w = j < 26 ? Math.round(5.6 * Math.sin(Math.min(1, 0.12 + k) * Math.PI) ** 0.7) : 0;
    for (let i = -w; i <= w; i++) {
      // Barbs lie up and outward, with a split or two.
      if ((j + Math.abs(i) * 2) % 11 === 0 && Math.abs(i) > 1) continue;
      const v = i === 0 ? 178 : (j + Math.abs(i)) % 3 ? 255 : 226;
      c.fillStyle = `rgba(${v},${v},${v},1)`;
      c.fillRect(x + 8 + i, y + j, 1, 1);
    }
    if (j >= 26) {
      c.fillStyle = 'rgba(178,178,178,1)';
      c.fillRect(x + 8, y + j, 1, 1);
    }
  }
}
/** A lump of cloud: lit from above, three values, crumbs round the edge. */
function puff(c: Ink, x: number, y: number, r: () => number) {
  const blobs = Array.from({ length: 11 }, (_, i) => {
    const a = i * 2.4,
      d = i ? 8 + r() * 10 : 0;
    return [32 + Math.cos(a) * d, 33 + Math.sin(a) * d * 0.72, 8 + r() * 7];
  });
  for (let j = 0; j < 64; j++)
    for (let i = 0; i < 64; i++) {
      let rim = -9,
        light = 0;
      for (const [bx, by, br] of blobs) {
        const d = br - Math.hypot(i - bx, j - by);
        if (d <= rim) continue;
        rim = d;
        light = (by - j) / br;
      }
      const ragged = rim + (field(i / 64, j / 64, 16, 16, 91) - 0.5) * 7;
      if (ragged < 0) continue;
      const k = light + (field(i / 64, j / 64, 9, 9, 92) - 0.5) * 0.9 + (32 - j) / 60,
        v = k > 0.45 ? 246 : k > -0.15 ? 222 : 190;
      c.fillStyle = `rgba(${v},${v},${v - 5},${ragged < 2.2 ? 0.55 : 0.92})`;
      c.fillRect(x + i, y + j, 1, 1);
    }
}
function bolt(c: Ink, x: number, y: number, r: () => number) {
  let at = 8;
  for (let j = 0; j < 64; j++) {
    const pull = (8 - at) * (j > 52 || j < 6 ? 0.5 : 0.04);
    at += pull + (r() < 0.3 ? (r() - 0.5) * 5 : (r() - 0.5) * 1.2);
    at = Math.max(3, Math.min(13, at));
    c.fillStyle = 'rgba(127,224,207,.75)';
    c.fillRect(x + Math.round(at) - 1, y + j, 4, 1);
    c.fillStyle = '#f6fff2';
    c.fillRect(x + Math.round(at), y + j, 2, 1);
  }
}
function tuft(c: Ink, x: number, y: number, r: () => number) {
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.283;
    let px = 16,
      py = 17,
      turn = a;
    const v = 150 + r() * 100;
    c.fillStyle = `rgb(${v | 0},${(v * 0.96) | 0},${(v * 0.88) | 0})`;
    for (let k = 0; k < 6 + r() * 8; k++) {
      c.fillRect(x + Math.max(0, Math.min(31, px | 0)), y + Math.max(0, Math.min(31, py | 0)), 1, 1);
      turn += (r() - 0.5) * 0.9;
      px += Math.cos(turn);
      py += Math.sin(turn) * 0.85;
    }
  }
}
