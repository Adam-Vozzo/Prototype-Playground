/**
 * Renders one card's world. Per frame:
 *   shadow map → scene, one sample per art pixel, two flat tones → thin lines, scaled up without blur.
 * The same scene serves the card window (off-axis camera, clipped to the frame) and full screen.
 */
import {
  BufferAttribute, BufferGeometry, Color, DataTexture, DepthTexture, DoubleSide, FrontSide, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry,
  Matrix4, Mesh, NearestFilter, NearestMipmapNearestFilter, LessEqualDepth, NoBlending, Object3D, OrthographicCamera, PerspectiveCamera, RawShaderMaterial, RGBAFormat, Scene, Sphere,
  UnsignedByteType, UnsignedIntType, Vector2, Vector3, Vector4, WebGLRenderTarget, type IUniform, type Texture, type WebGLRenderer,
} from 'three';
import { PORTAL_MARGIN, WINDOW_VOXELS, windowFor, type CardId, type CardNotes, type Diorama, type LoadDiorama, type Spot, type SpotOnScreen } from '../contracts';
import { CARD_EYE, Kit, TONES, type SceneData, type SceneDef } from './kit';
import type { SurfaceMesh } from './mesh';
export { meshReady } from './mesh';
import { depthFrag, fsVert, inkFrag, landFrag, landVert, moteFrag, moteVert, partFrag, partVert, skyFrag, trailFrag, trailVert, waterFrag, waterVert } from './shaders';

type U = Record<string, IUniform>;
/** Art pixels per scene unit on a card, and across the short side of the screen inside. */
const CARD_PX = 1.5, WORLD_PX = 340;
const RAD = Math.PI / 180;
const rgb = (c: number) => new Vector3(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255);
const v3 = (a: readonly number[] | undefined, d = 0) => new Vector3(a?.[0] ?? d, a?.[1] ?? d, a?.[2] ?? d);

const quad = new BufferGeometry();
quad.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
quad.boundingSphere = new Sphere(new Vector3(), 1e9);

function surfaceGeometry(m: SurfaceMesh): BufferGeometry {
  const g = new BufferGeometry(), [a, b, c, d, e, f] = m.bounds;
  g.setAttribute('aPos', new BufferAttribute(m.pos, 4));
  g.setAttribute('aColor', new BufferAttribute(m.color, 4, true));
  g.setAttribute('aNormal', new BufferAttribute(m.normal, 4, true));
  g.setIndex(new BufferAttribute(m.index, 1));
  g.boundingSphere = new Sphere(new Vector3((a + d) / 2, (b + e) / 2, (c + f) / 2), Math.hypot(d - a, e - b, f - c) / 2 + 40);
  return g;
}
/** A lump of dust: a rough ball cut in broad flat planes. */
function lump(): BufferGeometry {
  const g = new BufferGeometry(), pos: number[] = [], nor: number[] = [], X = 0.5257, Z = 0.8507;
  const V = [[-X, 0, Z], [X, 0, Z], [-X, 0, -Z], [X, 0, -Z], [0, Z, X], [0, Z, -X], [0, -Z, X], [0, -Z, -X], [Z, X, 0], [-Z, X, 0], [Z, -X, 0], [-Z, -X, 0]];
  const F = [[0, 4, 1], [0, 9, 4], [9, 5, 4], [4, 5, 8], [4, 8, 1], [8, 10, 1], [8, 3, 10], [5, 3, 8], [5, 2, 3], [2, 7, 3], [7, 10, 3], [7, 6, 10], [7, 11, 6], [11, 0, 6], [0, 1, 6], [6, 1, 10], [9, 0, 11], [9, 11, 2], [9, 2, 5], [7, 2, 11]];
  const bump = (p: number[]) => { const L = Math.hypot(...p), q = p.map((v) => v / L), k = 1 + 0.16 * Math.sin(q[0] * 5.1 + q[1] * 3.3 + 1) * Math.sin(q[1] * 4.7 - q[2] * 3.9 + 2) + 0.08 * Math.sin(q[2] * 9 + q[0] * 7); return q.map((v) => v * k); };
  const mid = (a: number[], b: number[]) => a.map((v, i) => (v + b[i]) / 2);
  const tri = (a: number[], b: number[], c: number[], n: number) => {
    if (n) { const d = mid(a, b), e = mid(b, c), f = mid(c, a); tri(a, d, f, n - 1); tri(d, b, e, n - 1); tri(f, e, c, n - 1); tri(d, e, f, n - 1); return; }
    const P = [a, b, c].map(bump), u = P[1].map((v, i) => v - P[0][i]), w = P[2].map((v, i) => v - P[0][i]), q = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], L = Math.hypot(...q), out = q[0] * P[0][0] + q[1] * P[0][1] + q[2] * P[0][2] > 0 ? 1 : -1;
    for (const v of out > 0 ? P : [P[0], P[2], P[1]]) { pos.push(...v); nor.push(...q.map((e) => (e / L) * out)); }
  };
  for (const [a, b, c] of F) tri(V[a], V[b], V[c], 1);
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  return g;
}

const mat = (vert: string, frag: string, uniforms: U, extra = {}) =>
  new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: vert, fragmentShader: frag, uniforms, blending: NoBlending, ...extra });

const NO_NOTES: CardNotes = { whisper: '', notes: [] };

export class CardDiorama implements Diorama {
  readonly loop: number;
  readonly audio: Diorama['audio'];
  readonly title: Texture | null = null;
  private scene = new Scene();
  private shadowScene = this.scene;
  private nodes = new Map<string, { o: Object3D; at: Vector3; rot: Vector3; s: number }>();
  private parts: { mesh: Mesh; color: RawShaderMaterial; depth: RawShaderMaterial; shadow: boolean }[] = [];
  private solo: { mesh: Object3D; color?: RawShaderMaterial; depth?: RawShaderMaterial }[] = [];
  private skins: Texture[] = [];
  private cam = new PerspectiveCamera(50, 1, 4, 3000);
  private sun = new OrthographicCamera(-1, 1, 1, -1, 1, 10);
  private shadow: WebGLRenderTarget;
  private targets = new Map<string, { main: WebGLRenderTarget; use: number }>();
  private fs = new Mesh(quad);
  private fsScene = new Scene();
  private fsCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private u: U;
  private lamps: { holder: Object3D; power: number; flicker: number }[] = [];
  private lampGain: number[] = [];
  private ink: RawShaderMaterial;
  private sky!: Mesh;
  private shake = { x: 0, y: 0, z: 0, r: 0 };
  private tick = 0;
  private lean: number;

  constructor(readonly id: CardId, private data: SceneData, private def: SceneDef, readonly size: { w: number; h: number }, readonly notes: CardNotes = NO_NOTES) {
    this.loop = def.loop;
    this.lean = data.tilt * RAD;
    this.audio = def.audio;
    const L = data.light, tones = typeof L.tones === 'object' ? L.tones : TONES[L.tones ?? 'day'], sun = v3(L.dir ?? [-0.35, 0.8, 0.75]).normalize();
    const stops = [...data.sky.stops].sort((a, b) => a[0] - b[0]).slice(0, 6), last = stops[stops.length - 1];
    this.shadow = new WebGLRenderTarget(1536, 1536, { depthTexture: new DepthTexture(1536, 1536, UnsignedIntType), depthBuffer: true });
    this.shadow.depthTexture!.minFilter = this.shadow.depthTexture!.magFilter = NearestFilter;
    this.u = {
      uT: { value: 0 }, uSun: { value: sun }, uTone: { value: tones.map((t) => new Vector3(...t)) },
      uShadowM: { value: new Matrix4() }, uShadow: { value: this.shadow.depthTexture }, uShadowOn: { value: L.shadow === false ? 0 : 1 },
      uFog: { value: new Vector4(L.fog?.near ?? 0, L.fog?.far ?? 1, L.fog?.max ?? 1, L.fog ? 1 : 0) }, uFogC: { value: rgb(L.fog?.color ?? 0) },
      uLampP: { value: Array.from({ length: 6 }, () => new Vector4()) }, uLampC: { value: Array.from({ length: 6 }, () => new Vector4()) }, uLamps: { value: Math.min(6, data.lamps.length) },
      uMist: { value: new Vector4(L.mist?.bottom ?? 0, L.mist?.top ?? 1, L.mist?.amount ?? 0, L.mist && L.fog ? 1 : 0) },
      uStop: { value: Array.from({ length: 6 }, (_, i) => rgb((stops[i] ?? last)[1])) }, uAt: { value: Array.from({ length: 6 }, (_, i) => (stops[i] ?? last)[0]) }, uStops: { value: stops.length },
      uWin: { value: new Vector4() }, uPortal: { value: 0 }, uFront: { value: new Vector4(0, Math.sin(this.lean), Math.cos(this.lean), Math.sin(this.lean) * size.h / 2) },
    };
    this.build();
    this.ink = mat(fsVert, inkFrag, { uColor: { value: null }, uInfo: { value: null }, uDepth: { value: null }, uNF: { value: new Vector2(4, 3000) }, uPx: { value: new Vector2(1, 1) }, uWin: this.u.uWin, uPortal: this.u.uPortal, uLine: { value: L.ink ?? 0.4 }, uInkC: { value: rgb(L.inkColor ?? 0x2a1826) }, uFar: { value: new Vector3(L.fog?.near ?? 900, L.fog?.far ?? 3000, 0.6) }, uFade: { value: 1 } }, { depthTest: false, depthWrite: false });
    this.fs.frustumCulled = false;
    this.fsScene.add(this.fs);
  }

  private build(): void {
    const d = this.data, geos = d.meshes.map(surfaceGeometry);
    for (const n of d.nodes) {
      const o = new Object3D(), at = v3(n.at), rot = v3(n.rot);
      o.rotation.order = 'YXZ';
      (n.parent ? this.nodes.get(n.parent)!.o : this.scene).add(o);
      this.nodes.set(n.name, { o, at, rot, s: n.scale ?? 1 });
      if (n.mesh < 0) continue;
      const w = n.wave, u: U = {
        ...this.u, uId: { value: n.id / 255 }, uPop: { value: n.pop ? 1 : 0 }, uShade: { value: n.shade ?? 1 }, uTurn: { value: n.turn ?? 0.1 }, uHold: { value: w?.hold ?? d.hold }, uPart: { value: ((this.parts.length % 250) + 1) / 255 }, uInk: { value: n.ink === 'soft' ? 0.8 : 1 },
        uWFrom: { value: v3(w?.from) }, uWAlong: { value: v3(w?.along, 1) }, uWAmp: { value: v3(w?.amp) },
        uWave: { value: new Vector4(w?.cycles ?? 0, w?.waves ?? 1, w?.phase ?? 0, w ? 1 : 0) },
      };
      const color = mat(partVert, partFrag, u, { side: FrontSide }), depth = mat(partVert, depthFrag, u, { side: DoubleSide });
      const mesh = new Mesh(geos[n.mesh], color);
      mesh.scale.setScalar(n.unit);
      o.add(mesh);
      this.parts.push({ mesh, color, depth, shadow: n.shadow !== false });
    }
    for (const l of d.lamps) {
      const holder = new Object3D();
      holder.position.copy(v3(l.at));
      (l.parent ? this.nodes.get(l.parent)!.o : this.scene).add(holder);
      this.lamps.push({ holder, power: l.power ?? 1, flicker: l.flicker ?? 0 });
    }
    for (const [li, l] of d.land.entries()) {
      const g = new BufferGeometry(), ix = new Uint32Array(l.nx * l.nz * 6), tex = new DataTexture(l.tex, l.tw, l.th, RGBAFormat), W = l.nx + 1;
      for (let j = 0, o = 0; j < l.nz; j++) for (let i = 0; i < l.nx; i++, o += 6) { const a = j * W + i; ix.set([a, a + W, a + 1, a + 1, a + W, a + W + 1], o); }
      g.setAttribute('position', new BufferAttribute(l.pos, 3)); g.setAttribute('normal', new BufferAttribute(l.nor, 3)); g.setIndex(new BufferAttribute(ix, 1));
      tex.magFilter = NearestFilter; tex.minFilter = NearestMipmapNearestFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
      const m = new Mesh(g, mat(landVert, landFrag, { ...this.u, uRect: { value: new Vector4(...l.rect) }, uScroll: { value: new Vector2(...l.scroll) }, uSkin: { value: tex }, uId: { value: l.ink ? (253 - (li % 3)) / 255 : 0 }, uShade: { value: l.shade } }, { side: DoubleSide }));
      m.frustumCulled = false;
      this.scene.add(m);
      this.solo.push({ mesh: m });
      this.skins.push(tex);
    }
    for (const w of d.water) {
      const g = new BufferGeometry(), nx = w.swell ? 48 : 1, pts: number[] = [], ix: number[] = [];
      for (let j = 0; j <= nx; j++) for (let i = 0; i <= nx; i++) pts.push(i / nx, j / nx);
      for (let j = 0; j < nx; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
      g.setAttribute('corner', new BufferAttribute(new Float32Array(pts), 2));
      g.setIndex(ix);
      const m = new Mesh(g, mat(waterVert, waterFrag, {
        ...this.u, uRect: { value: new Vector4(...w.rect) }, uY: { value: w.y }, uSwell: { value: w.swell ?? 0 }, uScale: { value: w.scale ?? 6 }, uCol: { value: w.colors.map(rgb) }, uShine: { value: w.shine ?? 0.3 },
        uHold: { value: d.hold }, uFlow: { value: new Vector2(...(w.flow ?? [0.3, 0])) },
        uRip: { value: Array.from({ length: 4 }, (_, i) => new Vector2(...(w.ripples?.[i] ?? [0, 0]))) }, uRips: { value: Math.min(4, w.ripples?.length ?? 0) },
      }, { side: DoubleSide }));
      m.frustumCulled = false;
      this.scene.add(m);
      this.solo.push({ mesh: m });
    }
    for (const p of d.particles) this.addParticles(p);
    for (const t of d.trails) this.addTrail(t);
    const s = d.sky, D = s.disc, dir = v3(D?.dir).normalize();
    this.sky = new Mesh(quad, mat(fsVert, skyFrag, {
      ...this.u, uInvPV: { value: new Matrix4() }, uStars: { value: s.stars ?? 0 }, uStarC: { value: rgb(s.starColor ?? 0xfff6da) }, uRes: { value: new Vector2() },
      uDisc: { value: new Vector4(dir.x, dir.y, dir.z, D?.size ?? 0) }, uDiscC: { value: rgb(D?.color ?? 0) }, uRays: { value: new Vector4(D?.rays ?? 0, D?.power ?? 0.16, D?.turns ?? 0, D?.halo ?? 0.6) },
    }, { depthWrite: false, depthFunc: LessEqualDepth }));
    this.sky.frustumCulled = false;
    // Last, and only where nothing stands in front of it: it is the costliest shader here.
    this.sky.renderOrder = 10;
    this.scene.add(this.sky);
  }

  private addParticles(p: SceneData['particles'][number]): void {
    const c = [-0.5, 0.5], pos: number[] = [], nor: number[] = [], ix: number[] = [];
    for (let a = 0; a < 3; a++) for (const s of c) {
      const b = pos.length / 3, u = (a + 1) % 3, v = (a + 2) % 3;
      for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const q = [0, 0, 0], n = [0, 0, 0]; q[a] = s; q[u] = c[i]; q[v] = c[j]; n[a] = s * 2; pos.push(...q); nor.push(...n); }
      ix.push(...(s > 0 ? [b, b + 1, b + 2, b, b + 2, b + 3] : [b, b + 2, b + 1, b, b + 3, b + 2]));
    }
    const g = new InstancedBufferGeometry(), seed = new Float32Array(p.count * 4);
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
    g.setIndex(ix);
    let h = 9301 + p.count;
    for (let i = 0; i < seed.length; i++) { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; seed[i] = h / 4294967296; }
    g.setAttribute('aSeed', new InstancedBufferAttribute(seed, 4));
    g.instanceCount = p.count;
    const vel = p.velocity ?? [0, 0, 0], trips = vel.map((v, i) => (v === 0 ? 0 : Math.sign(v) * Math.max(1, Math.round((Math.abs(v) * this.loop) / p.box[i]))));
    const m = new Mesh(g, mat(moteVert, moteFrag, {
      ...this.u, uCenter: { value: v3(p.center) }, uBox: { value: v3(p.box) }, uTrips: { value: v3(trips) }, uVel: { value: v3(vel) },
      uPal: { value: Array.from({ length: 5 }, (_, i) => rgb(p.colors[i % p.colors.length])) }, uPals: { value: Math.min(5, p.colors.length) },
      uSway: { value: p.sway ?? 0 }, uSize: { value: p.size ?? 1.5 }, uStretch: { value: p.stretch ?? 0 }, uTwinkle: { value: p.twinkle ? 1 : 0 }, uGlow: { value: (p.glow ?? 0) / 7 },
    }));
    m.frustumCulled = false;
    (p.parent ? this.nodes.get(p.parent)!.o : this.scene).add(m);
    this.solo.push({ mesh: m });
  }

  private addTrail(t: SceneData['trails'][number]): void {
    const src = lump(), g = new InstancedBufferGeometry(), seed = new Float32Array(t.count * 4), turns = Math.max(1, Math.round(this.loop / t.life));
    g.setAttribute('position', src.getAttribute('position')); g.setAttribute('normal', src.getAttribute('normal'));
    for (let i = 0; i < t.count; i++) seed.set([i / t.count, t.pulse ? 0.5 - 0.5 * Math.cos(6.2832 * (t.pulse[1] - (i / t.count) * t.pulse[0])) : (i * 0.618 + 0.13) % 1, (i * 0.755 + 0.37) % 1, (i * 0.57 + 0.71) % 1], i * 4);
    g.setAttribute('aSeed', new InstancedBufferAttribute(seed, 4));
    g.instanceCount = t.count;
    const u: U = {
      ...this.u, uFrom: { value: v3(t.from) }, uVel: { value: v3(t.velocity) }, uSpread: { value: v3(t.spread ?? [6, 6, 14]) }, uLife: { value: new Vector2(this.loop / turns, turns) }, uSize: { value: t.size }, uShade: { value: t.shade ?? 1 },
      uPal: { value: Array.from({ length: 5 }, (_, i) => rgb(t.colors[i % t.colors.length])) }, uPals: { value: Math.min(5, t.colors.length) },
    };
    const color = mat(trailVert, trailFrag, u), m = new Mesh(g, color);
    m.frustumCulled = false;
    (t.parent ? this.nodes.get(t.parent)!.o : this.scene).add(m);
    this.solo.push({ mesh: m, color, depth: mat(trailVert, depthFrag, u, { side: DoubleSide }) });
  }

  private now = 0;
  private shadowAt = -1;
  private pose(time: number, inside: number): void {
    this.now = time;
    const t = ((time / this.loop) % 1 + 1) % 1;
    this.tick = t;
    this.u.uT.value = t;
    for (const n of this.nodes.values()) {
      n.o.position.copy(n.at);
      n.o.rotation.set(n.rot.x * RAD, n.rot.y * RAD, n.rot.z * RAD);
      n.o.scale.setScalar(n.s);
      n.o.visible = true;
    }
    this.shake = { x: 0, y: 0, z: 0, r: 0 };
    this.lampGain = this.lamps.map(() => 1);
    const get = (name: string) => {
      const n = this.nodes.get(name);
      if (!n) throw new Error(`${this.id}: tick() uses unknown part "${name}"`);
      return n;
    };
    this.def.tick?.({
      loop: this.loop,
      inside,
      move: (name, x, y, z = 0) => { const n = get(name); n.o.position.x += x; n.o.position.y += y; n.o.position.z += z; },
      turn: (name, x, y, z = 0) => { const n = get(name); n.o.rotation.x += x * RAD; n.o.rotation.y += y * RAD; n.o.rotation.z += z * RAD; },
      scale: (name, s) => { get(name).o.scale.multiplyScalar(s); },
      show: (name, on) => { get(name).o.visible = on; },
      camera: (x, y, z, r = 0) => { this.shake = { x, y, z, r }; },
      lamp: (i, p) => { this.lampGain[i] = p; },
    }, t);
  }

  /** World matrices and lamp positions for this frame. */
  private settle(): void {
    this.scene.updateMatrixWorld(true);
    const p = new Vector3();
    this.lamps.slice(0, 6).forEach((l, i) => {
      l.holder.getWorldPosition(p);
      const f = l.flicker * (0.5 + 0.3 * Math.sin(6.2832 * (this.tick * 11 + i * 0.37)) + 0.2 * Math.sin(6.2832 * (this.tick * 23 + i * 0.7)));
      this.u.uLampP.value[i].set(p.x, p.y, p.z, this.data.lamps[i].radius);
      const c = rgb(this.data.lamps[i].color);
      this.u.uLampC.value[i].set(c.x, c.y, c.z, l.power * this.lampGain[i] * (1 - f * 0.4));
    });
  }

  private drawShadow(r: WebGLRenderer): void {
    if (!this.u.uShadowOn.value) return;
    // Shadows change when the drawing does, eight or ten times a second; a world that moves smoothly gets thirty.
    const hold = this.data.hold, beat = Math.floor(hold ? this.tick * hold + 1e-3 : this.now * 30);
    if (beat === this.shadowAt) return;
    this.shadowAt = beat;
    const A = this.data.light.area, c = A ? v3(A.at) : new Vector3(0, this.size.h / 2, -40), R = A?.r ?? 300, s = this.sun;
    s.left = s.bottom = -R; s.right = s.top = R; s.near = 1; s.far = 1400;
    s.position.copy(c).addScaledVector(this.u.uSun.value, 700);
    s.lookAt(c);
    s.updateProjectionMatrix();
    s.updateMatrixWorld(true);
    this.u.uShadowM.value.multiplyMatrices(s.projectionMatrix, s.matrixWorldInverse);
    const portal = this.u.uPortal.value;
    this.u.uPortal.value = 0;
    for (const p of this.parts) { p.mesh.material = p.depth; p.mesh.visible = p.shadow; }
    const hidden: { mesh: Object3D }[] = [{ mesh: this.sky }];
    for (const q of this.solo) if (q.depth) (q.mesh as Mesh).material = q.depth; else hidden.push(q);
    for (const q of hidden) q.mesh.visible = false;
    // The map can't be bound while it is being drawn into.
    this.u.uShadow.value = null;
    r.setRenderTarget(this.shadow);
    r.clear();
    r.render(this.shadowScene, s);
    this.u.uShadow.value = this.shadow.depthTexture;
    for (const p of this.parts) { p.mesh.material = p.color; p.mesh.visible = true; }
    for (const q of this.solo) if (q.color) (q.mesh as Mesh).material = q.color;
    for (const q of hidden) q.mesh.visible = true;
    this.u.uPortal.value = portal;
  }

  private rt(w: number, h: number) {
    const key = `${w}x${h}`;
    let t = this.targets.get(key);
    if (!t) {
      // Keep a few sizes alive (each kind of card window, and full screen).
      if (this.targets.size > 3) { const [old, o] = [...this.targets].sort((a, b) => a[1].use - b[1].use)[0]; o.main.dispose(); this.targets.delete(old); }
      t = { main: new WebGLRenderTarget(w, h, { minFilter: NearestFilter, magFilter: NearestFilter, format: RGBAFormat, type: UnsignedByteType, count: 2, depthTexture: new DepthTexture(w, h, UnsignedIntType) }), use: 0 };
      this.targets.set(key, t);
    }
    t.use = performance.now();
    return t;
  }

  /** The world at w × h art pixels, inked and scaled up into `to`. Camera and window uniforms must be set. */
  private draw(r: WebGLRenderer, w: number, h: number, to: WebGLRenderTarget | null, px: Vector2): void {
    const t = this.rt(w, h), sky = (this.sky.material as RawShaderMaterial).uniforms, q = this.ink.uniforms;
    this.drawShadow(r);
    this.cam.updateMatrixWorld(true);
    sky.uInvPV.value.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse).invert();
    sky.uRes.value.set(w, h);
    r.setRenderTarget(t.main);
    r.clear();
    r.render(this.scene, this.cam);
    q.uColor.value = t.main.textures[0]; q.uInfo.value = t.main.textures[1]; q.uDepth.value = t.main.depthTexture; q.uNF.value.set(this.cam.near, this.cam.far); q.uPx.value.copy(px);
    this.fs.material = this.ink;
    r.setRenderTarget(to);
    r.render(this.fsScene, this.fsCam);
  }

  private stock: ((r: WebGLRenderer) => void)[] | null = null;
  /**
   * Hands the world to the graphics card a piece at a time: one call, a few milliseconds. True once it is all there,
   * and drawing it costs no more than it ever will.
   */
  warm(r: WebGLRenderer): boolean {
    this.stock ??= this.pieces();
    this.stock.shift()?.(r);
    return !this.stock.length;
  }
  private pieces(): ((r: WebGLRenderer) => void)[] {
    const jobs: ((r: WebGLRenderer) => void)[] = this.skins.map((t) => (r) => r.initTexture(t)), all: Mesh[] = [...this.parts.map((p) => p.mesh), ...this.solo.map((q) => q.mesh as Mesh)];
    const weight = (m: Mesh) => Object.values(m.geometry.attributes).reduce((n, a) => n + a.array.byteLength, m.geometry.index?.array.byteLength ?? 0);
    const seen = new Set<BufferGeometry>();
    let batch: Mesh[] = [], bytes = 0;
    const close = () => {
      if (!batch.length) return;
      const mine = new Set<Object3D>(batch);
      jobs.push((r) => {
        // Buffers go over when they are first drawn, so draw just these, on a postage stamp.
        const stamp = new WebGLRenderTarget(4, 4, { count: 2 }), was = [...all, this.sky].map((m) => [m, m.visible, m.frustumCulled] as const);
        for (const [m] of was) { m.visible = mine.has(m); m.frustumCulled = false; }
        this.guard(r, () => { r.setRenderTarget(stamp); r.render(this.scene, this.cam); });
        for (const [m, v, f] of was) { m.visible = v; m.frustumCulled = f; }
        stamp.dispose();
      });
      batch = []; bytes = 0;
    };
    for (const m of all) {
      if (seen.has(m.geometry)) continue;
      seen.add(m.geometry);
      batch.push(m); bytes += weight(m);
      if (bytes > 700_000) close();
    }
    close();
    return jobs;
  }

  private guard(r: WebGLRenderer, f: () => void): void {
    const target = r.getRenderTarget(), auto = r.autoClear, col = r.getClearColor(new Color()), a = r.getClearAlpha();
    r.autoClear = false;
    r.setClearColor(0, 0);
    f();
    r.setRenderTarget(target);
    r.autoClear = auto;
    r.setClearColor(col, a);
  }

  renderPortal(r: WebGLRenderer, target: WebGLRenderTarget, eye: Vector3, time: number): void {
    this.guard(r, () => {
      const win = windowFor(kindOf(this.id)), k = WINDOW_VOXELS / win.w, H = this.size.h, m = PORTAL_MARGIN * k;
      // Only the angle counts, not how far away the card is: a small card on a phone would otherwise stand in its own haze, with the moon grown past the frame.
      const e = new Vector3(eye.x - win.x, eye.y - win.y, eye.z).setLength(CARD_EYE);
      e.set(e.x, e.y + H / 2, Math.max(60, e.z));
      this.pose(time, 0);
      this.keepAbove(e);
      this.frustum(e, -104 - m, 104 + m, -m, H + m);
      const n = Math.max(1, target.width / ((208 + 2 * m) * CARD_PX)), w = Math.round(target.width / n), h = Math.round(target.height / n), sx = w / (208 + 2 * m), sy = h / (H + 2 * m);
      this.u.uPortal.value = 1;
      this.u.uWin.value.set(m * sx, m * sy, (208 + m) * sx, (H + m) * sy);
      this.settle();
      this.draw(r, w, h, target, new Vector2(target.width / w, target.height / h));
    });
  }

  /** Tipping the card must not take the eye under the ground: it slows down and stops at the scene's `low`. */
  private keepAbove(e: Vector3): void {
    const c = Math.cos(this.lean), s = Math.sin(this.lean), down = this.size.h / 2 - e.y, room = Math.max(1, (this.size.h / 2 + e.z * s - this.data.low) / c);
    if (down > 0) e.y = this.size.h / 2 - room * Math.tanh(down / room);
  }

  /** Off-axis projection through a rectangle on the card plane (z = 0). */
  private frustum(e: Vector3, x0: number, x1: number, y0: number, y1: number): void {
    const n = Math.max(4, e.z * 0.08), s = n / e.z, c = this.cam;
    c.near = n; c.far = n + 4000;
    const mid = new Vector3(0, this.size.h / 2, 0);
    c.quaternion.setFromAxisAngle(new Vector3(1, 0, 0), -this.lean);
    c.position.copy(e).sub(mid).applyQuaternion(c.quaternion).add(mid);
    c.projectionMatrix.makePerspective((x0 - e.x) * s, (x1 - e.x) * s, (y1 - e.y) * s, (y0 - e.y) * s, c.near, c.far, c.coordinateSystem);
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }

  renderWorld(r: WebGLRenderer, size: Vector2, time: number, enter: number, look: Vector2): void {
    this.guard(r, () => {
      const W = this.data.world, H = this.size.h, a = size.x / size.y, e = Math.max(0, Math.min(1, enter)), q = e * e * (3 - 2 * e);
      this.pose(time, q);
      // Start: the picture covers the screen, seen from where the card was composed.
      const cover = Math.min(208 / a, H), eye0 = new Vector3(0, H / 2 + CARD_EYE * Math.sin(this.lean), CARD_EYE * Math.cos(this.lean)), at0 = new Vector3(0, H / 2, 0);
      const eye1 = v3(W.eye), at1 = v3(W.at), dist = eye1.distanceTo(at1), need = Math.max(W.fit[1], W.fit[0] / a);
      const off = eye1.clone().sub(at1), yaw = look.x * (W.yaw ?? 26) * RAD, pit = look.y * (look.y > 0 ? W.pitch?.[1] ?? 14 : -(W.pitch?.[0] ?? -6)) * RAD;
      const base = Math.atan2(off.x, off.z), el = Math.asin(off.y / dist), y = base + yaw, p = Math.max(-0.2, Math.min(1.2, el + pit));
      eye1.set(at1.x + dist * Math.cos(p) * Math.sin(y), at1.y + dist * Math.sin(p), at1.z + dist * Math.cos(p) * Math.cos(y));
      const c = this.cam, s = this.shake, eye = eye0.lerp(eye1, q), at = at0.lerp(at1, q), tall = cover + (need - cover) * q;
      c.position.set(eye.x + s.x * q, eye.y + s.y * q, eye.z + s.z * q);
      c.up.set(Math.sin(s.r * RAD * q), Math.cos(s.r * RAD * q), 0);
      c.lookAt(at.x + s.x * q * 0.6, at.y + s.y * q * 0.6, at.z);
      c.near = 6; c.far = 4200; c.aspect = a;
      c.fov = (2 * Math.atan(tall / 2 / eye.distanceTo(at))) / RAD;
      c.updateProjectionMatrix();
      this.u.uPortal.value = 0;
      this.settle();
      const px = Math.max(1, Math.round(Math.min(size.x, size.y) / WORLD_PX));
      this.draw(r, Math.ceil(size.x / px), Math.ceil(size.y / px), null, new Vector2(px, px));
    });
  }

  locate({ at, r, on }: Spot): SpotOnScreen {
    const c = this.cam, p = new Vector4(at[0], at[1], at[2], on === 'sky' ? 0 : 1), n = on && on !== 'sky' ? this.nodes.get(on) : undefined;
    if (on && on !== 'sky' && !n) throw new Error(`${this.id}: a note points at unknown part "${on}"`);
    if (n) p.applyMatrix4(n.o.matrixWorld);
    p.applyMatrix4(c.matrixWorldInverse);
    const deep = p.w ? Math.max(1, -p.z) : Math.max(1e-3, -p.z), k = (n ? n.o.getWorldScale(new Vector3()).x : 1) / deep, e = c.projectionMatrix.elements;
    const [rx, ry] = typeof r === 'number' ? [r, r] : r, x = 0.5 + ((p.x / deep) * e[0]) / 2, y = 0.5 - ((p.y / deep) * e[5]) / 2;
    let shown = true;
    // A face gives way to closed eyes for a moment; it is still there to be touched.
    for (let o: Object3D | null = (on?.endsWith('.face') ? n?.o.parent : n?.o) ?? null; o; o = o.parent) shown &&= o.visible && o.scale.x > 0.02;
    return { x, y, rx: (rx * k * e[0]) / 2, ry: (ry * k * e[5]) / 2, seen: shown && p.z < 0 };
  }

  dispose(): void {
    for (const p of this.parts) { p.mesh.geometry.dispose(); p.color.dispose(); p.depth.dispose(); }
    for (const s of this.solo) { const m = s.mesh as Mesh; m.geometry.dispose(); (m.material as RawShaderMaterial).dispose(); s.depth?.dispose(); }
    (this.sky.material as RawShaderMaterial).dispose();
    this.ink.dispose();
    for (const t of this.targets.values()) t.main.dispose();
    for (const t of this.skins) t.dispose();
    this.shadow.depthTexture?.dispose();
    this.shadow.dispose();
  }
}

// ---- loading
const defs = import.meta.glob<SceneDef>('../cards/scenes/*.ts', { import: 'default' });
const texts = import.meta.glob<CardNotes>('../cards/notes/*.ts', { import: 'default' });
const find = <T>(all: Record<string, () => Promise<T>>, id: string) => all[Object.keys(all).find((k) => k.endsWith(`/${id}.ts`)) ?? ''];
/** Which window a card has follows from its id. */
const kindOf = (id: string) => { const [suit, n] = id.split('-'); return { arcana: suit === 'major' ? 'major' as const : 'minor' as const, number: +n }; };

/**
 * One of everything a world can be made of, drawn once and kept. three.js throws a shader away with the last thing that
 * uses it, so without this every new pack would compile them all again, and the first one in the middle of the pull.
 */
export function primeWorlds(r: WebGLRenderer): { dispose(): void } {
  const k = new Kit(), at = [0, 170, 0] as const, zero = new Uint8Array(12);
  k.data.meshes.push({ pos: new Int16Array([0, 0, 0, 0, 9, 0, 0, 0, 0, 9, 0, 0]), color: zero, normal: new Int8Array(12), index: new Uint16Array([0, 1, 2]), count: 1, bounds: [0, 0, 0, 9, 9, 0] } as unknown as SurfaceMesh);
  k.pivot('one', { at: [...at] });
  k.data.nodes[0].mesh = 0;
  k.land({ rect: [-20, -20, 20, 20], color: 0x808080 });
  k.water({ y: 0, rect: [-20, -20, 20, 20], colors: [0, 0, 0] });
  k.particles({ count: 1, colors: [0], center: [...at], box: [9, 9, 9] });
  k.trail({ from: [...at], velocity: [1, 0, 0], count: 1, life: 1, size: 1, colors: [0] });
  const d = new CardDiorama('major-00', k.data, { loop: 6, build() {}, audio: { layers: [] } }, { w: WINDOW_VOXELS, h: 341 }), t = new WebGLRenderTarget(64, 96);
  d.renderPortal(r, t, new Vector3(0, 0, 4), 0);
  d.renderWorld(r, new Vector2(64, 96), 0, 1, new Vector2());
  t.dispose();
  return d;
}

/** A world whose files did not arrive, as against one that could not be built. Asking again may well help. */
export class NotLoaded extends Error {}
/** Seconds after which files on their way, or a builder at work, are given up on. */
const PATIENCE = 25;
const within = <T>(p: Promise<T>): Promise<T> => new Promise((ok, no) => {
  const t = setTimeout(() => no(new NotLoaded('Took too long')), PATIENCE * 1000);
  p.then(ok, no).finally(() => clearTimeout(t));
});

/** Builders off the main thread: one, or two where there are cores to spare. Each gets its next card when it has finished the last, so cards nobody wants any more are never begun. */
interface Task { id: string; ok: (b: SceneData) => void; no: (e: Error) => void }
interface Builder { worker: Worker; now: Task | null; bell: number }
let builders: Builder[] = [], queue: Task[] = [];
const crew = (): number => ((navigator.hardwareConcurrency || 2) >= 4 ? 2 : 1);
/** Let a builder go that can't be trusted any more: a browser may remember that a file was missing for as long as the worker lives. */
function dismiss(b: Builder, why: Error): void {
  const w = b.now;
  b.now = null;
  clearTimeout(b.bell);
  b.worker.terminate();
  builders = builders.filter((x) => x !== b);
  next();
  w?.no(why);
}
function hire(): void {
  const b: Builder = { worker: new Worker(new URL('./build.worker.ts', import.meta.url), { type: 'module' }), now: null, bell: 0 };
  b.worker.onmessage = (e: MessageEvent<{ built?: SceneData; error?: string; missing?: boolean }>) => {
    if (e.data.missing) return dismiss(b, new NotLoaded(e.data.error));
    const w = b.now;
    b.now = null;
    clearTimeout(b.bell);
    next();
    if (e.data.built) w?.ok(e.data.built);
    else w?.no(new Error(e.data.error ?? 'Could not build this card'));
  };
  b.worker.onerror = () => dismiss(b, new NotLoaded('The card builder stopped'));
  builders.push(b);
}
/** Work for whoever is free. */
function next(): void {
  if (queue.length && !builders.some((b) => !b.now) && builders.length < crew()) hire();
  for (const b of builders) if (!b.now && queue.length) {
    b.now = queue.shift()!;
    b.bell = window.setTimeout(() => dismiss(b, new NotLoaded('The card builder did not answer')), PATIENCE * 1000);
    b.worker.postMessage({ job: 0, id: b.now.id });
  }
}
function build(id: string, signal?: AbortSignal): Promise<SceneData> {
  return new Promise((ok, no) => {
    const task: Task = { id, ok, no };
    signal?.addEventListener('abort', () => { const i = queue.indexOf(task); if (i >= 0) { queue.splice(i, 1); no(new Error('No longer needed')); } }, { once: true });
    queue.push(task);
    next();
  });
}
/** Stop the background builders (on unmount). */
export function stopBuilder(): void { for (const b of builders) { clearTimeout(b.bell); b.worker.terminate(); } builders = []; queue = []; }

const height = (id: string) => (WINDOW_VOXELS * windowFor(kindOf(id)).h) / windowFor(kindOf(id)).w;
export const loadDiorama: LoadDiorama = async (id, signal) => {
  const load = find(defs, id), words = find(texts, id);
  if (!load) throw new Error(`No world for ${id} yet`);
  // A world without its notes is still a world.
  const [def, data, notes] = await Promise.all([
    within(load()).catch((e: Error) => { throw new NotLoaded(e.message); }),
    build(id, signal),
    words && within(words()).catch(() => undefined),
  ]);
  return new CardDiorama(id, data, def, { w: WINDOW_VOXELS, h: height(id) }, notes);
};

/** Build a scene right here, without the worker. For the studio bench. Await `meshReady` first. */
export function buildHere(def: SceneDef, id: CardId = 'major-00', notes?: CardNotes): CardDiorama {
  const k = new Kit();
  def.build(k);
  return new CardDiorama(id, k.data, def, { w: WINDOW_VOXELS, h: height(id) }, notes);
}
