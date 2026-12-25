/** Renderer, low-res target, dither pass, camera and lamps. */
import * as THREE from 'three';
import { atlasTexture } from './atlas';
import { Glows } from './glow';
import { BEAM_N, makeLofi, makeWorldUniforms, MAX_LAMPS, type WorldUniforms } from './material';
import type { Shape } from './mesh';
import { clamp, ease, TAU } from '../core/math';

export interface Lamp {
  x: number;
  y: number;
  z: number;
  r: number;
  color: THREE.Vector3;
  /** 0 steady – 1 dying tube. */
  flicker: number;
  /** Multiplier, for switching. */
  on: number;
  /** Size of the visible glow around the bulb: 1 by default, 0 for light that comes from nowhere in particular. */
  halo?: number;
  /** Strength of the visible cone below it, 0–1. By default lamps hung above head height get a faint one. */
  cone?: number;
}

const POST_FRAG = /* glsl */ `
varying vec2 vUv;
uniform sampler2D uSrc;
uniform vec2 uRes;
uniform float uHurt, uDither, uDark;
uniform vec3 uGrade, uLift;
float bayer(vec2 p) {
  ivec2 i = ivec2(p) & 3;
  int x = i.x ^ i.y;
  int v = ((x & 1) << 3) | ((i.y & 1) << 2) | (x & 2) | ((i.y & 2) >> 1);
  return (float(v) + 0.5) / 16.0 - 0.5;
}
void main() {
  vec2 px = floor(vUv * uRes);
  vec3 c = texture2D(uSrc, (px + 0.5) / uRes).rgb;
  // a cheap halo: bright neighbours bleed a little
  vec3 g = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.785398 + 0.39;
    vec3 s = texture2D(uSrc, (px + 0.5 + vec2(cos(a), sin(a)) * (i % 2 == 0 ? 2.5 : 5.5)) / uRes).rgb;
    g += max(s - 0.66, 0.0);
  }
  c += g * 0.14;
  // a gentle S: shadows keep their plum, lit floors open up, whites roll off
  c = c * (1.0 + 0.34 * c) / (0.86 + 0.5 * c * c);
  vec2 q = vUv - 0.5;
  float edge = dot(q, q);
  c *= 1.0 - edge * 0.5;
  c = mix(c, vec3(0.55, 0.08, 0.04), clamp(uHurt * edge * 2.6, 0.0, 0.7));
  c = pow(max(c, 0.0), uGrade) + uLift;
  c *= 1.0 - uDark;
  // 32 levels a channel, spaced finer in the dark so night doesn't turn into a chequerboard
  c = floor(sqrt(clamp(c, 0.0, 1.0)) * 31.0 + 0.5 + bayer(px) * uDither) / 31.0;
  gl_FragColor = vec4(c * c, 1.0);
}`;

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 1, 90);
  readonly world: WorldUniforms;
  /** Static scenery. `peek` turns see-through in front of the Fitter: use it for anything taller than ~1.2 m. */
  readonly mat: THREE.ShaderMaterial;
  readonly matPeek: THREE.ShaderMaterial;
  /** Loose things that move: kit, projectiles, pickups. */
  readonly matLoose: THREE.ShaderMaterial;
  readonly lamps = new Set<Lamp>();
  /** CSS pixels per game pixel, before rounding. */
  pixel = 3;
  width = 1;
  height = 1;
  /** Red edges, 0–1. */
  hurt = 0;
  /** Fade to black, 0–1. */
  dark = 0;
  /** Reduced motion right now. Whoever owns the setting replaces this. */
  calm = (): boolean => false;
  /** Settings: brighter, thicker danger marks. */
  clear = false;
  /** Floor height, for effects that lie on the ground. Whoever owns the land replaces this. */
  ground = (_x: number, _z: number): number => this.world.uFocus.value.y;
  /** Additive light you can see: lamp halos, cones, loot pillars, sparks. Anything may add to it, every frame. */
  readonly glows: Glows;
  /** A flash of light from an impact. The strongest wins; it fades in a fifth of a second and never flickers. */
  private burstLamp: Lamp = { x: 0, y: 0, z: 0, r: 1, color: new THREE.Vector3(), flicker: 0, on: 0 };
  private burstAt = -9;
  private now = 0;
  private rt: THREE.WebGLRenderTarget;
  private post: THREE.ShaderMaterial;
  private quad: THREE.Mesh;
  private quadScene = new THREE.Scene();
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private beam = new Float32Array(BEAM_N * 4);
  private beamTex: THREE.DataTexture;
  private atlas: THREE.Texture;

  constructor(readonly canvas: HTMLCanvasElement) {
    THREE.ColorManagement.enabled = false;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(1);
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.info.autoReset = false;
    this.beamTex = new THREE.DataTexture(this.beam, BEAM_N, 1, THREE.RGBAFormat, THREE.FloatType);
    this.beamTex.wrapS = THREE.RepeatWrapping;
    this.atlas = atlasTexture();
    this.world = makeWorldUniforms(this.atlas, this.beamTex);
    this.mat = makeLofi(this.world);
    this.matPeek = makeLofi(this.world, { peek: true });
    this.matLoose = makeLofi(this.world, { snap: true });
    this.rt = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.post = new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: POST_FRAG,
      uniforms: {
        uSrc: { value: this.rt.texture },
        uRes: { value: new THREE.Vector2() },
        uHurt: { value: 0 },
        uDark: { value: 0 },
        uDither: { value: 0.75 },
        uGrade: { value: new THREE.Vector3(0.97, 0.99, 1) },
        uLift: { value: new THREE.Vector3(0.006, 0.002, 0.005) },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
    this.glows = new Glows(this.world);
    this.scene.add(this.glows.mesh);
  }

  /**
   * Size in CSS pixels. The canvas is only as big as the game's own pixels and CSS scales it up; each game pixel is a
   * whole number of screen pixels wherever the screen is fine enough, so no column looks fatter than its neighbour.
   */
  resize(w: number, h: number): void {
    const short = Math.min(w, h);
    const dpr = typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1;
    // about 270 game pixels on the short side
    const ideal = Math.max(1.4 * dpr, (short * dpr) / 270);
    const whole = Math.round(ideal);
    this.pixel = (ideal < 1.9 ? ideal : whole) / dpr;
    this.width = Math.max(64, Math.ceil(w / this.pixel - 0.01));
    this.height = Math.max(64, Math.ceil(h / this.pixel - 0.01));
    this.canvas.style.width = `${this.width * this.pixel}px`;
    this.canvas.style.height = `${this.height * this.pixel}px`;
    this.renderer.setSize(this.width, this.height, false);
    this.rt.setSize(this.width, this.height);
    this.post.uniforms.uRes.value.set(this.width, this.height);
    this.world.uSnap.value.set(this.width / 2, this.height / 2);
    this.camera.aspect = this.width / this.height;
    // keep the same amount of world across the short side
    const base = 30;
    this.camera.fov =
      this.camera.aspect >= 1 ? base : clamp((2 * Math.atan(Math.tan((base * Math.PI) / 360) / Math.max(0.62, this.camera.aspect)) * 180) / Math.PI, base, 50);
    this.camera.updateProjectionMatrix();
  }

  /** Bake a Shape into a mesh with the shared material. */
  mesh(shape: Shape, kind: 'static' | 'peek' | 'loose' = 'loose'): THREE.Mesh {
    return new THREE.Mesh(shape.build(), kind === 'peek' ? this.matPeek : kind === 'static' ? this.mat : this.matLoose);
  }

  addLamp(x: number, y: number, z: number, r: number, color: number, flicker = 0): Lamp {
    const lamp: Lamp = { x, y, z, r, color: new THREE.Vector3(((color >> 16) & 255) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255), flicker, on: 1 };
    this.lamps.add(lamp);
    return lamp;
  }

  /**
   * Rebuild the shadow map around the head lamp.
   * @param wall distance to the nearest wall in a direction
   * @param blockers round things that throw a shadow: x, z, radius, height
   */
  castShadows(x: number, z: number, reach: number, wall: (dx: number, dz: number) => number, blockers: readonly { x: number; z: number; r: number; h: number }[]): void {
    const b = this.beam;
    for (let i = 0; i < BEAM_N; i++) {
      const a = ((i + 0.5) / BEAM_N - 0.5) * TAU;
      b[i * 4] = wall(Math.sin(a), Math.cos(a));
      b[i * 4 + 1] = 999;
      b[i * 4 + 2] = 999;
      b[i * 4 + 3] = 0;
    }
    const top = this.world.uHead.value.y;
    const ground = this.world.uFocus.value.y;
    for (const o of blockers) {
      const dx = o.x - x;
      const dz = o.z - z;
      const d = Math.hypot(dx, dz);
      if (d > reach || d < o.r + 0.1) continue;
      const half = Math.asin(Math.min(1, (o.r * 0.92) / d));
      const mid = Math.atan2(dx, dz);
      const n = Math.max(1, Math.round((half / TAU) * BEAM_N));
      const c = Math.floor((mid / TAU + 0.5) * BEAM_N);
      // how fast the edge of the shadow falls behind it; tall things block the light all the way out
      const slope = Math.max(0.012, top - ground - o.h * 0.94) / d;
      // shadows soften and thin with distance from the lamp
      const dark = 0.92 * (1 - 0.35 * (d / reach));
      for (let k = -n; k <= n; k++) {
        const i = ((((c + k) % BEAM_N) + BEAM_N) % BEAM_N) * 4;
        b[i + 1] = Math.min(b[i + 1], d + o.r * 0.55);
        b[i + 2] = Math.min(b[i + 2], slope);
        b[i + 3] = Math.max(b[i + 3], dark);
      }
    }
    this.beamTex.needsUpdate = true;
  }

  /** Light the room for a moment: a boss going down, a boiler going up. Rate-limited so it can't strobe. */
  burst(x: number, y: number, z: number, r: number, color: number, power = 1): void {
    if (this.now - this.burstAt < 0.4 && power < 1) return;
    const l = this.burstLamp;
    if (l.on > power) return;
    this.burstAt = this.now;
    l.x = x;
    l.y = y;
    l.z = z;
    l.r = r;
    l.color.set(((color >> 16) & 255) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255);
    l.on = power;
  }

  /** How bright a lamp is right now, flicker included. */
  private level(l: Lamp, t: number): number {
    if (!l.flicker || this.calm()) return l.on;
    // a tired tube: a dip every second or two, and a faint hum in between
    const n = Math.sin(t * 5.1 + l.x * 7) * Math.sin(t * 3.7 + l.z * 3) * Math.sin(t * 1.3 + l.x);
    return l.on * (1 - l.flicker * (n > 0.5 ? 0.75 : 0.05 * (1 + Math.sin(t * 23 + l.x))));
  }

  private pickLamps(t: number): void {
    const f = this.world.uFocus.value;
    const near = this.near;
    near.length = 0;
    const fog = this.world.uFogR.value;
    if (this.burstLamp.on > 0.02) near.push({ l: this.burstLamp, d: -99 });
    for (const l of this.lamps) {
      if (l.on <= 0) continue;
      const far = Math.hypot(l.x - f.x, l.z - f.z);
      const d = far - l.r;
      if (d < 16) near.push({ l, d });
      const halo = l.halo ?? 1;
      if (far > fog.y + 9 || halo <= 0) continue;
      // distant bulbs stay visible a good while after the floor under them has gone
      let k = this.level(l, t) * clamp(1.25 - Math.max(0, far - fog.x * 0.7) / (fog.y + 7 - fog.x * 0.7), 0, 1);
      // a bulb that hangs between the camera and the Fitter dims instead of blotting out their head
      k *= clamp(Math.hypot(l.x - f.x, (l.z - f.z) * 0.8 - (l.y - f.y - 1.2) * 0.6) / 2.4, 0.2, 1);
      const c = l.color;
      const s = (0.55 + l.r * 0.13) * halo;
      this.glows.halo(l.x, l.y, l.z, s, c.x * k, c.y * k, c.z * k);
      const h = l.y - this.ground(l.x, l.z);
      const cone = l.cone ?? (h > 1.9 ? 0.4 : 0);
      if (cone > 0 && h > 0.5) this.glows.cone(l.x, l.y, l.z, Math.min(l.r * 0.3, h * 0.8), h, c.x * k * cone, c.y * k * cone, c.z * k * cone);
    }
    near.sort((a, b) => a.d - b.d);
    for (let i = 0; i < MAX_LAMPS; i++) {
      const e = near[i];
      const v = this.world.uLamps.value[i];
      if (!e) {
        v.set(0, 0, 0, 0);
        continue;
      }
      const { l, d } = e;
      v.set(l.x, l.y, l.z, l.r);
      this.world.uLampCols.value[i].copy(l.color).multiplyScalar(this.level(l, t) * clamp((16 - d) / 4, 0, 1));
    }
  }
  private near: { l: Lamp; d: number }[] = [];

  /** Have every shader built before it's needed, or the first spark of the first fight stalls a phone. */
  warm(): void {
    this.renderer.setRenderTarget(this.rt);
    this.renderer.compile(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
  }

  render(dt: number, t: number): void {
    this.world.uTime.value = t;
    this.now = t;
    this.burstLamp.on = this.burstLamp.on < 0.02 ? 0 : ease(this.burstLamp.on, 0, 0.09, dt);
    const head = this.world.uHead.value;
    const hc = this.world.uHeadCol.value;
    if (head.w > 1) this.glows.halo(head.x, head.y, head.z, 1.1, hc.x * 0.3, hc.y * 0.25, hc.z * 0.2);
    this.pickLamps(t);
    this.glows.flush();
    this.hurt = ease(this.hurt, 0, 0.35, dt);
    this.post.uniforms.uHurt.value = this.hurt;
    this.post.uniforms.uDark.value = this.dark;
    this.renderer.info.reset();
    this.renderer.setRenderTarget(this.rt);
    const fog = this.world.uFog.value;
    this.renderer.setClearColor(new THREE.Color(fog.x, fog.y, fog.z), 1);
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.quadScene, this.quadCam);
  }

  dispose(): void {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    this.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) geos.add(mesh.geometry);
      if (mesh.material) for (const m of [mesh.material].flat()) mats.add(m);
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    this.mat.dispose();
    this.matPeek.dispose();
    this.matLoose.dispose();
    this.quad.geometry.dispose();
    this.post.dispose();
    this.rt.dispose();
    this.atlas.dispose();
    this.beamTex.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    THREE.ColorManagement.enabled = true;
  }
}
