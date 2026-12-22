/**
 * Renders one card's world. Per frame:
 *   shadow map → scene at S×S samples per art pixel → colour vote + ink outline → bloom → output.
 * The same scene serves the card window (off-axis camera, clipped to the frame) and full screen.
 */
import {
  BufferAttribute, BufferGeometry, Color, DataTexture, DepthTexture, DoubleSide, FrontSide, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry,
  Matrix4, Mesh, NearestFilter, LessEqualDepth, LinearFilter, LinearMipmapLinearFilter, NoBlending, Object3D, OrthographicCamera, PerspectiveCamera, RawShaderMaterial, RGBAFormat, Scene, Sphere,
  UnsignedByteType, UnsignedIntType, Vector2, Vector3, Vector4, WebGLRenderTarget, type IUniform, type Texture, type WebGLRenderer,
} from 'three';
import { PORTAL_MARGIN, WINDOW_VOXELS, windowFor, type CardId, type Diorama, type LoadDiorama } from '../contracts';
import { Kit, TONES, type SceneData, type SceneDef } from './kit';
import type { FaceMesh } from './mesh';
import { blurFrag, depthFrag, finalFrag, fsVert, landFrag, landVert, partFrag, partVert, resolveFrag, skyFrag, voxFrag, voxVert, waterFrag, waterVert } from './shaders';

type U = Record<string, IUniform>;
const RAD = Math.PI / 180;
const rgb = (c: number) => new Vector3(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255);
const v3 = (a: readonly number[] | undefined, d = 0) => new Vector3(a?.[0] ?? d, a?.[1] ?? d, a?.[2] ?? d);

const quad = new BufferGeometry();
quad.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
quad.boundingSphere = new Sphere(new Vector3(), 1e9);
const corners = new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2);
const cornerIndex = new BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1);

function faceGeometry(m: FaceMesh): InstancedBufferGeometry {
  const g = new InstancedBufferGeometry();
  g.setAttribute('corner', corners);
  g.setIndex(cornerIndex);
  g.setAttribute('aPos', new InstancedBufferAttribute(m.pos, 4));
  g.setAttribute('aSize', new InstancedBufferAttribute(m.size, 4));
  g.setAttribute('aColor', new InstancedBufferAttribute(m.color, 4, true));
  g.setAttribute('aNormal', new InstancedBufferAttribute(m.normal, 4, true));
  g.instanceCount = m.count;
  const [a, b, c, d, e, f] = m.bounds;
  g.boundingSphere = new Sphere(new Vector3((a + d) / 2, (b + e) / 2, (c + f) / 2), Math.hypot(d - a, e - b, f - c) / 2 + 30);
  return g;
}

const free = (t: Record<'main' | 'art' | 'b1' | 'b2' | 'f1' | 'f2', WebGLRenderTarget>) => { for (const x of [t.main, t.art, t.b1, t.b2, t.f1, t.f2]) x.dispose(); };
const mat = (vert: string, frag: string, uniforms: U, extra = {}) =>
  new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: vert, fragmentShader: frag, uniforms, blending: NoBlending, ...extra });

export class CardDiorama implements Diorama {
  readonly loop: number;
  readonly audio: Diorama['audio'];
  readonly title: Texture | null = null;
  private scene = new Scene();
  private shadowScene = this.scene;
  private nodes = new Map<string, { o: Object3D; at: Vector3; rot: Vector3; s: number }>();
  private parts: { mesh: Mesh; color: RawShaderMaterial; depth: RawShaderMaterial; shadow: boolean }[] = [];
  private solo: { mesh: Object3D }[] = [];
  private skins: Texture[] = [];
  private cam = new PerspectiveCamera(50, 1, 4, 3000);
  private sun = new OrthographicCamera(-1, 1, 1, -1, 1, 10);
  private shadow: WebGLRenderTarget;
  private targets = new Map<string, { main: WebGLRenderTarget; art: WebGLRenderTarget; b1: WebGLRenderTarget; b2: WebGLRenderTarget; f1: WebGLRenderTarget; f2: WebGLRenderTarget; use: number }>();
  private fs = new Mesh(quad);
  private fsScene = new Scene();
  private fsCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private u: U;
  private lamps: { holder: Object3D; power: number; flicker: number }[] = [];
  private lampGain: number[] = [];
  private resolve: RawShaderMaterial;
  private blur: RawShaderMaterial;
  private final: RawShaderMaterial;
  private sky!: Mesh;
  private shake = { x: 0, y: 0, z: 0, r: 0 };
  private tick = 0;
  private readonly S: number;

  constructor(readonly id: CardId, private data: SceneData, private def: SceneDef, readonly size: { w: number; h: number }, quality: number) {
    this.loop = def.loop;
    this.audio = def.audio;
    this.S = quality >= 1 ? 2 : 1;
    const L = data.light, tones = typeof L.tones === 'object' ? L.tones : TONES[L.tones ?? 'day'], sun = v3(L.dir ?? [-0.35, 0.8, 0.75]).normalize();
    const stops = [...data.sky.stops].sort((a, b) => a[0] - b[0]).slice(0, 6), last = stops[stops.length - 1];
    this.shadow = new WebGLRenderTarget(1536, 1536, { depthTexture: new DepthTexture(1536, 1536, UnsignedIntType), depthBuffer: true });
    this.shadow.depthTexture!.minFilter = this.shadow.depthTexture!.magFilter = NearestFilter;
    this.u = {
      uT: { value: 0 }, uSun: { value: sun }, uTone: { value: tones.map((t) => new Vector3(...t)) },
      uRim: { value: rgb(L.rim?.color ?? 0xffffff).multiplyScalar(L.rim ? L.rim.power ?? 0.5 : 0) }, uRimDir: { value: v3(L.rim?.dir ?? [-sun.x, 0.55, -0.7]).normalize() },
      uShadowM: { value: new Matrix4() }, uShadow: { value: this.shadow.depthTexture }, uShadowOn: { value: L.shadow === false ? 0 : 1 },
      uFog: { value: new Vector4(L.fog?.near ?? 0, L.fog?.far ?? 1, L.fog?.max ?? 1, L.fog ? 1 : 0) }, uFogC: { value: rgb(L.fog?.color ?? 0) },
      uLampP: { value: Array.from({ length: 6 }, () => new Vector4()) }, uLampC: { value: Array.from({ length: 6 }, () => new Vector4()) }, uLamps: { value: Math.min(6, data.lamps.length) },
      uSunC: { value: rgb(L.sun ?? 0xfff1d0) }, uGround: { value: rgb(L.ground ?? 0x8a6a48) },
      uMist: { value: new Vector4(L.mist?.bottom ?? 0, L.mist?.top ?? 1, L.mist?.amount ?? 0, L.mist && L.fog ? 1 : 0) },
      uStop: { value: Array.from({ length: 6 }, (_, i) => rgb((stops[i] ?? last)[1])) }, uAt: { value: Array.from({ length: 6 }, (_, i) => (stops[i] ?? last)[0]) }, uStops: { value: stops.length },
      uWin: { value: new Vector4() }, uPortal: { value: 0 },
    };
    this.build();
    this.resolve = mat(fsVert, resolveFrag, { uColor: { value: null }, uInfo: { value: null }, uDepth: { value: null }, uSi: { value: this.S }, uNF: { value: new Vector2(4, 3000) }, uLine: { value: L.ink ?? 0.55 }, uFocus: { value: new Vector4(1, 1e6, 1, 0) }, uContact: { value: new Vector2(6, 1.6) } }, { depthTest: false, depthWrite: false });
    this.blur = mat(fsVert, blurFrag, { uTex: { value: null }, uMask: { value: null }, uDir: { value: new Vector2() }, uFirst: { value: 0 } }, { depthTest: false, depthWrite: false });
    this.final = mat(fsVert, finalFrag, { uTex: { value: null }, uGlow: { value: null }, uMask: { value: null }, uSoftT: { value: null }, uBloom: { value: data.bloom }, uVig: { value: 0 }, uFade: { value: 1 }, uArt: { value: new Vector2() }, uPx: { value: new Vector2(1, 1) } }, { depthTest: false, depthWrite: false });
    this.fs.frustumCulled = false;
    this.fsScene.add(this.fs);
  }

  private build(): void {
    const d = this.data, geos = d.meshes.map(faceGeometry);
    for (const n of d.nodes) {
      const o = new Object3D(), at = v3(n.at), rot = v3(n.rot);
      o.rotation.order = 'YXZ';
      (n.parent ? this.nodes.get(n.parent)!.o : this.scene).add(o);
      this.nodes.set(n.name, { o, at, rot, s: n.scale ?? 1 });
      if (n.mesh < 0) continue;
      const w = n.wave, u: U = {
        ...this.u, uId: { value: n.id / 255 }, uPop: { value: n.pop ? 1 : 0 }, uSnap: { value: w ? 0 : 1 }, uCrisp: { value: n.crisp ?? 0.1 }, uStep: { value: n.crisp === 0 ? n.unit / 8 : 0 },
        uWFrom: { value: v3(w?.from) }, uWAlong: { value: v3(w?.along, 1) }, uWAmp: { value: v3(w?.amp) },
        uWave: { value: new Vector4(w?.cycles ?? 0, w?.waves ?? 1, w?.phase ?? 0, w ? 1 : 0) },
      };
      const color = mat(voxVert, voxFrag, u, { side: FrontSide }), depth = mat(voxVert, depthFrag, u, { side: DoubleSide });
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
    for (const l of d.land) {
      const g = new BufferGeometry(), ix = new Uint32Array(l.nx * l.nz * 6), tex = new DataTexture(l.tex, l.tw, l.th, RGBAFormat), W = l.nx + 1;
      for (let j = 0, o = 0; j < l.nz; j++) for (let i = 0; i < l.nx; i++, o += 6) { const a = j * W + i; ix.set([a, a + W, a + 1, a + 1, a + W, a + W + 1], o); }
      g.setAttribute('position', new BufferAttribute(l.pos, 3)); g.setAttribute('normal', new BufferAttribute(l.nor, 3)); g.setIndex(new BufferAttribute(ix, 1));
      tex.magFilter = NearestFilter; tex.minFilter = LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
      const m = new Mesh(g, mat(landVert, landFrag, { ...this.u, uRect: { value: new Vector4(...l.rect) }, uScroll: { value: new Vector2(...l.scroll) }, uSkin: { value: tex } }, { side: DoubleSide }));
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
        ...this.u, uRect: { value: new Vector4(...w.rect) }, uY: { value: w.y }, uSwell: { value: w.swell ?? 0 }, uScale: { value: w.scale ?? 6 }, uCol: { value: w.colors.map(rgb) }, uShine: { value: w.shine ?? 0.9 },
        uFlow: { value: new Vector2(...(w.flow ?? [0.8, 0.5])) },
        uRip: { value: Array.from({ length: 4 }, (_, i) => new Vector2(...(w.ripples?.[i] ?? [0, 0]))) }, uRips: { value: Math.min(4, w.ripples?.length ?? 0) },
      }, { side: DoubleSide }));
      m.frustumCulled = false;
      this.scene.add(m);
      this.solo.push({ mesh: m });
    }
    for (const p of d.particles) this.addParticles(p);
    const s = d.sky, D = s.disc, c = s.clouds, dir = v3(D?.dir).normalize();
    this.sky = new Mesh(quad, mat(fsVert, skyFrag, {
      ...this.u, uInvPV: { value: new Matrix4() }, uStars: { value: s.stars ?? 0 }, uStarC: { value: rgb(s.starColor ?? 0xfff6da) }, uRes: { value: new Vector2() },
      uDisc: { value: new Vector4(dir.x, dir.y, dir.z, D?.size ?? 0) }, uDiscC: { value: rgb(D?.color ?? 0) }, uRays: { value: new Vector4(D?.rays ?? 0, D?.power ?? 0.16, D?.turns ?? 0, D?.halo ?? 0.6) },
      uCloud: { value: new Vector4(c?.cover ?? 0, c?.scale ?? 3, c?.drift ?? 1, c ? 1 : 0) }, uCloudL: { value: rgb(c?.light ?? 0) }, uCloudD: { value: rgb(c?.dark ?? 0) }, uCloudY: { value: new Vector2(c?.from ?? 0, c?.to ?? 1.2) },
    }, { depthWrite: false, depthFunc: LessEqualDepth }));
    this.sky.frustumCulled = false;
    // Last, and only where nothing stands in front of it: it is the costliest shader here.
    this.sky.renderOrder = 10;
    this.scene.add(this.sky);
  }

  private addParticles(p: SceneData['particles'][number]): void {
    const c = [-0.5, 0.5], pos: number[] = [], nor: number[] = [], ix: number[] = [];
    if (p.puff) { pos.push(-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0); nor.push(...Array(4).fill([0, 0, 1]).flat()); ix.push(0, 1, 2, 0, 2, 3); }
    else for (let a = 0; a < 3; a++) for (const s of c) {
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
    const m = new Mesh(g, mat(partVert, partFrag, {
      ...this.u, uCenter: { value: v3(p.center) }, uBox: { value: v3(p.box) }, uTrips: { value: v3(trips) }, uVel: { value: v3(vel) },
      uPal: { value: Array.from({ length: 5 }, (_, i) => rgb(p.colors[i % p.colors.length])) }, uPals: { value: Math.min(5, p.colors.length) },
      uSway: { value: p.sway ?? 0 }, uSize: { value: p.size ?? 1.5 }, uStretch: { value: p.stretch ?? 0 }, uTwinkle: { value: p.twinkle ? 1 : 0 }, uPuff: { value: p.puff ? p.puff === true ? 0.5 : p.puff : 0 }, uGlow: { value: (p.glow ?? 0) / 7 },
    }));
    m.frustumCulled = false;
    (p.parent ? this.nodes.get(p.parent)!.o : this.scene).add(m);
    this.solo.push({ mesh: m });
  }

  private pose(time: number, inside: number): void {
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
    const hidden = [...this.solo, { mesh: this.sky as Object3D }];
    for (const q of hidden) q.mesh.visible = false;
    // The map can't be bound while it is being drawn into.
    this.u.uShadow.value = null;
    r.setRenderTarget(this.shadow);
    r.clear();
    r.render(this.shadowScene, s);
    this.u.uShadow.value = this.shadow.depthTexture;
    for (const p of this.parts) { p.mesh.material = p.color; p.mesh.visible = true; }
    for (const q of hidden) q.mesh.visible = true;
    this.u.uPortal.value = portal;
  }

  private rt(w: number, h: number) {
    const key = `${w}x${h}`;
    let t = this.targets.get(key);
    if (!t) {
      // Keep at most two sizes alive (window + full screen).
      if (this.targets.size > 1) { const [old, o] = [...this.targets].sort((a, b) => a[1].use - b[1].use)[0]; free(o); this.targets.delete(old); }
      const near = { minFilter: NearestFilter, magFilter: NearestFilter, format: RGBAFormat, type: UnsignedByteType } as const, W = w * this.S, H = h * this.S;
      const lin = { ...near, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false } as const, bw = Math.ceil(w / 3), bh = Math.ceil(h / 3), fw = Math.ceil(w / 2), fh = Math.ceil(h / 2);
      t = {
        main: new WebGLRenderTarget(W, H, { ...near, count: 2, depthTexture: new DepthTexture(W, H, UnsignedIntType) }),
        art: new WebGLRenderTarget(w, h, { ...lin, count: 2 }), f1: new WebGLRenderTarget(fw, fh, lin), f2: new WebGLRenderTarget(fw, fh, lin), b1: new WebGLRenderTarget(bw, bh, lin), b2: new WebGLRenderTarget(bw, bh, lin), use: 0,
      };
      this.targets.set(key, t);
    }
    t.use = performance.now();
    return t;
  }

  private pass(r: WebGLRenderer, m: RawShaderMaterial, to: WebGLRenderTarget | null): void {
    this.fs.material = m;
    r.setRenderTarget(to);
    r.render(this.fsScene, this.fsCam);
  }

  /** Scene → art-pixel image + bloom. Camera and window uniforms must be set. */
  private draw(r: WebGLRenderer, w: number, h: number) {
    const t = this.rt(w, h), sky = (this.sky.material as RawShaderMaterial).uniforms;
    this.drawShadow(r);
    this.cam.updateMatrixWorld(true);
    sky.uInvPV.value.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse).invert();
    sky.uRes.value.set(w * this.S, h * this.S);
    r.setRenderTarget(t.main);
    r.clear();
    r.render(this.scene, this.cam);
    const q = this.resolve.uniforms;
    q.uColor.value = t.main.textures[0]; q.uInfo.value = t.main.textures[1]; q.uDepth.value = t.main.depthTexture; q.uNF.value.set(this.cam.near, this.cam.far);
    this.pass(r, this.resolve, t.art);
    const b = this.blur.uniforms;
    b.uTex.value = t.art.textures[0]; b.uMask.value = t.art.textures[1]; b.uFirst.value = 1; b.uDir.value.set(1 / t.b1.width, 0);
    this.pass(r, this.blur, t.b1);
    b.uTex.value = t.b1.texture; b.uFirst.value = 0; b.uDir.value.set(0, 1 / t.b1.height);
    this.pass(r, this.blur, t.b2);
    if (q.uFocus.value.w > 0) {
      b.uTex.value = t.art.textures[0]; b.uFirst.value = 2; b.uDir.value.set(0.7 / t.f1.width, 0);
      this.pass(r, this.blur, t.f1);
      b.uTex.value = t.f1.texture; b.uFirst.value = 0; b.uDir.value.set(0, 0.7 / t.f1.height);
      this.pass(r, this.blur, t.f2);
    }
    const f = this.final.uniforms;
    f.uSoftT.value = t.f2.texture;
    f.uTex.value = t.art.textures[0]; f.uMask.value = t.art.textures[1]; f.uGlow.value = t.b2.texture; f.uArt.value.set(w, h);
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
      const e = new Vector3((eye.x - win.x) * k, H / 2 + (eye.y - win.y) * k, Math.max(60, eye.z * k));
      this.pose(time, 0);
      this.frustum(e, -104 - m, 104 + m, -m, H + m);
      const S = this.S, sx = (target.width * S) / (208 + 2 * m), sy = (target.height * S) / (H + 2 * m);
      this.u.uPortal.value = 1;
      this.u.uWin.value.set(m * sx, m * sy, (208 + m) * sx, (H + m) * sy);
      this.settle();
      this.resolve.uniforms.uFocus.value.w = 0;
      this.resolve.uniforms.uContact.value.set(target.width / 60, 1.6);
      this.draw(r, target.width, target.height);
      const f = this.final.uniforms;
      f.uPx.value.set(1, 1); f.uVig.value = 0; f.uFade.value = 1;
      this.pass(r, this.final, target);
    });
  }

  /** Off-axis projection through a rectangle on the card plane (z = 0). */
  private frustum(e: Vector3, x0: number, x1: number, y0: number, y1: number): void {
    const n = Math.max(4, e.z * 0.08), s = n / e.z, c = this.cam;
    c.near = n; c.far = n + 4000;
    c.position.copy(e);
    c.quaternion.identity();
    c.projectionMatrix.makePerspective((x0 - e.x) * s, (x1 - e.x) * s, (y1 - e.y) * s, (y0 - e.y) * s, c.near, c.far, c.coordinateSystem);
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }

  renderWorld(r: WebGLRenderer, size: Vector2, time: number, enter: number, look: Vector2): void {
    this.guard(r, () => {
      const W = this.data.world, H = this.size.h, a = size.x / size.y, e = Math.max(0, Math.min(1, enter)), q = e * e * (3 - 2 * e);
      this.pose(time, q);
      // Start: the picture covers the screen, seen from where the card was composed.
      const cover = Math.min(208 / a, H), eye0 = new Vector3(0, H / 2, 760), at0 = new Vector3(0, H / 2, 0);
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
      // Whole screen pixels per art pixel: fine enough to look crafted, coarse enough to stay fast.
      const px = Math.max(1, Math.round(Math.min(size.x, size.y) / 540)), w = Math.ceil(size.x / px), h = Math.ceil(size.y / px), F = W.focus;
      this.resolve.uniforms.uFocus.value.set(eye.distanceTo(at), F?.sharp ?? 1e6, F?.fade ?? 1, F ? (F.strength ?? 1) * q : 0);
      this.resolve.uniforms.uContact.value.set(Math.min(w, h) / 60, 1.6);
      this.draw(r, w, h);
      const f = this.final.uniforms;
      f.uPx.value.set(px, px); f.uVig.value = 0.26 * q; f.uFade.value = 1;
      this.pass(r, this.final, null);
    });
  }

  dispose(): void {
    for (const p of this.parts) { p.mesh.geometry.dispose(); p.color.dispose(); p.depth.dispose(); }
    for (const s of this.solo) { const m = s.mesh as Mesh; m.geometry.dispose(); (m.material as RawShaderMaterial).dispose(); }
    (this.sky.material as RawShaderMaterial).dispose();
    for (const m of [this.resolve, this.blur, this.final]) m.dispose();
    for (const t of this.targets.values()) free(t);
    for (const t of this.skins) t.dispose();
    this.shadow.depthTexture?.dispose();
    this.shadow.dispose();
  }
}

// ---- loading
const defs = import.meta.glob<SceneDef>('../cards/scenes/*.ts', { import: 'default' });
const find = (id: string) => defs[Object.keys(defs).find((k) => k.endsWith(`/${id}.ts`)) ?? ''];
/** Which window a card has follows from its id. */
const kindOf = (id: string) => { const [suit, n] = id.split('-'); return { arcana: suit === 'major' ? 'major' as const : 'minor' as const, number: +n }; };

let worker: Worker | null = null, job = 0;
const waiting = new Map<number, { ok: (b: SceneData) => void; no: (e: Error) => void }>();
function build(id: string): Promise<SceneData> {
  if (!worker) {
    worker = new Worker(new URL('./build.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ job: number; built?: SceneData; error?: string }>) => {
      const w = waiting.get(e.data.job);
      waiting.delete(e.data.job);
      if (e.data.built) w?.ok(e.data.built);
      else w?.no(new Error(e.data.error ?? 'Could not build this card'));
    };
    worker.onerror = () => { for (const w of waiting.values()) w.no(new Error('The card builder stopped')); waiting.clear(); worker = null; };
  }
  return new Promise((ok, no) => { waiting.set(++job, { ok, no }); worker!.postMessage({ job, id }); });
}
/** Stop the background builder (on unmount). */
export function stopBuilder(): void { worker?.terminate(); worker = null; waiting.clear(); }
export const availableCards = (): string[] => Object.keys(defs).map((k) => k.split('/').pop()!.replace('.ts', ''));

const height = (id: string) => (WINDOW_VOXELS * windowFor(kindOf(id)).h) / windowFor(kindOf(id)).w;
export const loadDiorama: LoadDiorama = async (id, opts) => {
  const load = find(id);
  if (!load) throw new Error(`No world for ${id} yet`);
  const [def, data] = await Promise.all([load(), build(id)]);
  return new CardDiorama(id, data, def, { w: WINDOW_VOXELS, h: height(id) }, opts?.quality ?? 1);
};

/** Build a scene right here, without the worker. For the studio bench. */
export function buildHere(def: SceneDef, id: CardId = 'major-00'): CardDiorama {
  const k = new Kit();
  def.build(k);
  return new CardDiorama(id, k.data, def, { w: WINDOW_VOXELS, h: height(id) }, 1);
}
