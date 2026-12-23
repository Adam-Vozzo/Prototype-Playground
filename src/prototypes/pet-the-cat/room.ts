/**
 * The living room. Its light is baked (tools/cat/room.py); the rug and floorboards are lit live so
 * the cat's shadow falls on them. The room is drawn to its own target and brought in slightly out
 * of focus, the way a camera this close to a cat would see it.
 */
import {
  BufferAttribute, BufferGeometry, CircleGeometry, CylinderGeometry, GLSL3, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RawShaderMaterial,
  RepeatWrapping, RGBAFormat, Scene, Texture, TextureLoader, Vector2, Vector4, WebGLRenderTarget, type PerspectiveCamera, type WebGLRenderer,
} from 'three';
import type { Uniforms } from './fur';
import { LIGHT, WINDOW } from './glsl';
import { FLOOR, RUG } from './ground';
import roomUrl from './room.bin?url';
import lightUrl from './light.webp?url';
import groundUrl from './ground.webp?url';
import sunUrl from './sunmask.webp?url';
import woodUrl from './wood.webp?url';
import pileUrl from './pile.webp?url';

export const BLOBS = 10;

const VERT = /* glsl */ `
  precision highp float;
  uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
  in vec3 position; in vec2 uv; in vec4 color;
  out vec3 vW; out vec2 vUv; out vec4 vC; out float vD;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0), v = viewMatrix * w;
    vW = w.xyz; vUv = uv; vC = color; vD = -v.z;
    gl_Position = projectionMatrix * v;
  }`;

const ROOM_FRAG = /* glsl */ `
  precision highp float;
  in vec3 vW; in vec2 vUv; in vec4 vC; in float vD;
  uniform sampler2D uLight;
  out vec4 o;
  void main() {
    vec3 l = texture(uLight, vUv).rgb;
    vec3 c = vC.rgb * vC.rgb;
    o = vec4(mix(c * l * l * 4.0, c * 3.4, step(0.5, vC.a)), vD);
  }`;

const GROUND_FRAG = /* glsl */ `
  precision highp float; precision highp sampler2DShadow;
  in vec3 vW; in float vD;
  uniform sampler2D uGround, uMask, uTile;
  uniform vec3 cameraPosition;
  uniform vec4 uBlob[${BLOBS}];    // the cat, roughly, as balls: they darken the ground beneath them
  uniform bool uRug;
  out vec4 o;
  ${LIGHT}
  float contact(vec3 p) {
    float a = 1.0;
    for (int i = 0; i < ${BLOBS}; i++) {
      vec3 d = uBlob[i].xyz - p; float r = uBlob[i].w, l2 = dot(d, d);
      a *= 1.0 - clamp(0.92 * r * r / max(l2, r * r * 0.6) * clamp((d.y + r * 0.35) / sqrt(l2), 0.0, 1.0), 0.0, 0.9);
    }
    return a;
  }
  void main() {
    vec2 g = (vW.xz - vec2(-230.0, -345.0)) / 560.0;
    vec3 l = texture(uGround, g).rgb; l *= l * 2.0;
    float sun = texture(uMask, g).r * uSun;
    if (sun > 0.0) sun *= catShadow(vW, 0.002);
    float ao = contact(vW);
    vec3 col, n = vec3(0.0, 1.0, 0.0), v = normalize(cameraPosition - vW);
    if (uRug) {
      vec3 t = texture(uTile, vW.xz / 15.0).rgb, t2 = texture(uTile, vW.zx / 43.0 + 0.3).rgb;
      float r = length(vW.xz);
      n = normalize(vec3((t.x - 0.5) * 2.0, 1.7, (t.y - 0.5) * 2.0));
      vec3 cream = vec3(0.74, 0.66, 0.54), rose = vec3(0.70, 0.33, 0.24), sage = vec3(0.36, 0.47, 0.36);
      float w = (t.z - 0.5) * 1.4 + (t2.x - 0.5) * 1.6;
      vec3 a = mix(cream, sage, smoothstep(-0.4, 0.4, r + w - 78.0) - smoothstep(-0.4, 0.4, r + w - 84.0));
      a = mix(a, rose, smoothstep(-0.4, 0.4, r + w - 87.0) - smoothstep(-0.4, 0.4, r + w - 90.0));
      a = mix(a, sage, smoothstep(-0.4, 0.4, r + w - 95.0));
      a *= 0.93 + 0.14 * t2.z;
      float shade = mix(0.66, 1.06, t.z);
      if (vW.y < -0.05) shade *= 0.55;
      float nl = max(dot(n, SUN), 0.0);
      col = a * (l * ao * shade * (0.75 + 0.35 * n.y) + SUN_COL * 0.62 * sun * nl * mix(0.8, 1.08, t.z));
    } else {
      vec3 a = texture(uTile, vW.zx / 144.0).rgb; a *= a;
      ao *= mix(0.55, 1.0, smoothstep(0.0, 4.5, length(vW.xz) - ${RUG.toFixed(1)}));
      col = a * (l * ao + SUN_COL * 0.62 * sun * SUN.y);
      // varnish: the window, stretched and blurred along the boards
      vec3 rf = reflect(-v, n);
      float fr = 0.03 + 0.6 * pow(1.0 - max(v.y, 0.0), 5.0);
      if (rf.x < -0.02) {
        vec3 h = vW + rf * ((${WINDOW.x.toFixed(1)} - vW.x) / rf.x);
        float s = 10.0 + 0.10 * (vW.x + 230.0);
        col += vec3(2.6, 2.8, 3.1) * fr * ao * band(h.z, ${WINDOW.z0.toFixed(1)}, ${WINDOW.z1.toFixed(1)}, s) * band(h.y, ${WINDOW.y0.toFixed(1)}, ${WINDOW.y1.toFixed(1)}, s) * (0.6 + 0.8 * a.g);
      }
      col += l * 0.10 * fr * ao;
    }
    o = vec4(col, vD);
  }`;

const LENS_FRAG = /* glsl */ `
  precision highp float; precision highp sampler2DShadow;
  in vec2 vUv;
  uniform sampler2D uRoom;
  uniform vec4 uLens;     // focus distance, blur strength (in heights), near, far
  uniform vec2 uSize;
  uniform float uTaps;
  out vec4 o;
  ${LIGHT}
  float blur(float d) { return clamp(uLens.y * abs(d - uLens.x) / max(d, 1.0) - 0.0006, 0.0, 0.022); }
  void main() {
    vec4 c = textureLod(uRoom, vUv, 0.0);
    float d = c.a, r = blur(d);
    vec3 sum = c.rgb; float w = 1.0;
    float px = r * uSize.y;
    if (px > 0.7) {
      float lod = max(0.0, log2(px * 2.2 / sqrt(uTaps))), a = noise1(gl_FragCoord.xy) * 6.2832;
      vec2 k = vec2(uSize.y / uSize.x, 1.0);
      for (float i = 0.0; i < uTaps; i++) {
        float q = sqrt((i + 0.5) / uTaps) * r, b = a + i * 2.39996;
        vec4 s = textureLod(uRoom, vUv + vec2(cos(b), sin(b)) * q * k, lod);
        // something sharp in front must not smear over the blurred wall behind it
        float ok = s.a > d - 6.0 ? 1.0 : smoothstep(q * 0.4, q, blur(s.a));
        sum += s.rgb * ok; w += ok;
      }
    }
    vec3 col = sum / w;
    col += textureLod(uRoom, vUv, 5.5).rgb * 0.035;    // a little light spills in the lens
    vec2 e = vUv - 0.5;
    col *= 1.0 - dot(e, e) * 0.35;
    o = vec4(grade(col), 1.0);
    float n = uLens.z, f = uLens.w;
    gl_FragDepth = clamp(((f + n) / (f - n) - 2.0 * f * n / ((f - n) * max(d, n))) * 0.5 + 0.5, 0.0, 1.0);
  }`;

export class Room {
  readonly scene = new Scene();
  readonly blobs = Array.from({ length: BLOBS }, () => new Vector4(0, 500, 0, 1));
  private target: WebGLRenderTarget;
  private screen = new Scene();
  private flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private lens: RawShaderMaterial;
  private disposables: { dispose(): void }[] = [];

  private constructor(geometry: BufferGeometry, t: Record<'light' | 'ground' | 'sun' | 'wood' | 'pile', Texture>, shared: Uniforms) {
    const mat = (frag: string, u: Uniforms, side: 0 | 2 = 0) => {
      const m = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: frag, uniforms: { ...shared, ...u }, side });
      this.disposables.push(m);
      return m;
    };
    const room = new Mesh(geometry, mat(ROOM_FRAG, { uLight: { value: t.light } }, 2));
    const under: Uniforms = { uGround: { value: t.ground }, uMask: { value: t.sun }, uBlob: { value: this.blobs } };
    const boards = new PlaneGeometry(560, 560).rotateX(-Math.PI / 2).translate(50, FLOOR, -65);
    const floor = new Mesh(boards, mat(GROUND_FRAG, { ...under, uTile: { value: t.wood }, uRug: { value: false } }));
    const wool = mat(GROUND_FRAG, { ...under, uTile: { value: t.pile }, uRug: { value: true } });
    const top = new CircleGeometry(RUG, 128).rotateX(-Math.PI / 2), edge = new CylinderGeometry(RUG, RUG + 0.5, 1, 128, 1, true).translate(0, -0.5, 0);
    for (const m of [room, floor, new Mesh(top, wool), new Mesh(edge, wool)]) {
      m.frustumCulled = false;
      this.scene.add(m);
      this.disposables.push(m.geometry);
    }
    this.disposables.push(...Object.values(t));

    this.target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, format: RGBAFormat, samples: 4, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
    this.lens = new RawShaderMaterial({
      glslVersion: GLSL3, depthTest: true, depthWrite: true, depthFunc: 1 /* always */,
      vertexShader: 'precision highp float; in vec3 position; out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: LENS_FRAG,
      uniforms: { ...shared, uRoom: { value: this.target.texture }, uLens: { value: new Vector4(90, 0.03, 1, 1000) }, uSize: { value: new Vector2() }, uTaps: { value: 14 } },
    });
    const quad = new Mesh(new PlaneGeometry(2, 2), this.lens);
    quad.frustumCulled = false;
    this.screen.add(quad);
    this.disposables.push(this.target, this.lens, quad.geometry);
  }

  static async load(shared: Uniforms, signal: AbortSignal): Promise<Room> {
    const loader = new TextureLoader();
    const image = async (url: string, wrap = false) => {
      const t = await loader.loadAsync(url);
      t.flipY = false;
      if (wrap) { t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8; }
      t.needsUpdate = true;
      return t;
    };
    const [geometry, light, ground, sun, wood, pile] = await Promise.all([
      loadRoom(roomUrl, signal), image(lightUrl), image(groundUrl), image(sunUrl), image(woodUrl, true), image(pileUrl, true),
    ]);
    return new Room(geometry, { light, ground, sun, wood, pile }, shared);
  }

  /** Draws the room behind everything, writing real depth so furniture can hide the cat. */
  render(gl: WebGLRenderer, cam: PerspectiveCamera, focus: number, to: WebGLRenderTarget | null = null) {
    const size = gl.getDrawingBufferSize(this.lens.uniforms.uSize.value as Vector2);
    if (this.target.width !== size.x || this.target.height !== size.y) this.target.setSize(size.x, size.y);
    (this.lens.uniforms.uLens.value as Vector4).set(focus, 0.020 + 0.75 / Math.max(focus, 20), cam.near, cam.far);
    gl.setRenderTarget(this.target);
    // alpha holds distance, so any hairline gap in the set has to read as far away, not as right here
    const alpha = gl.getClearAlpha();
    gl.setClearAlpha(900);
    gl.render(this.scene, cam);
    gl.setClearAlpha(alpha);
    gl.setRenderTarget(to);
    gl.render(this.screen, this.flat);
  }

  quality(taps: number, samples: number) {
    this.lens.uniforms.uTaps.value = taps;
    if (this.target.samples !== samples) {
      this.target.samples = samples;
      this.target.dispose();
    }
  }

  dispose() {
    for (const d of this.disposables) d.dispose();
  }
}

async function loadRoom(url: string, signal: AbortSignal): Promise<BufferGeometry> {
  const res = await fetch(url, { signal });
  if (!res.ok || !res.body) throw new Error(`Couldn't load the room (${res.status})`);
  const raw = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const size = new Uint32Array(raw, 0, 1)[0];
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, size))) as { scale: number; arrays: Record<string, { offset: number; length: number }> };
  const at = (k: string) => [raw, 4 + size + head.arrays[k].offset, head.arrays[k].length] as const;
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(Float32Array.from(new Int16Array(...at('position')), (v) => v * head.scale), 3));
  g.setAttribute('uv', new BufferAttribute(new Uint16Array(...at('uv')), 2, true));
  g.setAttribute('color', new BufferAttribute(new Uint8Array(...at('color')), 4, true));
  g.setIndex(new BufferAttribute(new Uint16Array(...at('index')), 1));
  return g;
}
