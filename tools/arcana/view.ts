// Dev-only bench used by shot.mjs. Not part of the site build.
import { GLSL3, LinearFilter, type Mesh, NearestFilter, type Object3D, type PerspectiveCamera, RawShaderMaterial, type Scene, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget } from 'three';
import { PORTAL_MARGIN, WINDOW_VOXELS, windowFor, type CardId, type CardNotes, type Diorama, type Spot } from '../../src/prototypes/arcana/contracts';
import { buildHere, loadDiorama, meshReady } from '../../src/prototypes/arcana/engine/diorama';
import { noteAt } from '../../src/prototypes/arcana/flow/notes';

const canvas = document.createElement('canvas');
document.body.append(canvas);
const r = new WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, alpha: true });
r.setPixelRatio(1);
let d: Diorama;
const windowOf = (id: string) => { const [s, n] = id.split('-'); return windowFor({ arcana: s === 'major' ? 'major' : 'minor', number: +n }); };
type Data = { nodes: { name: string; mesh: number }[]; meshes: { count: number }[] };
const top = () => { const { nodes, meshes } = (d as unknown as { data: Data }).data; return nodes.filter((n) => n.mesh >= 0).map((n) => [n.name, meshes[n.mesh].count] as const).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n, c]) => `${n} ${Math.round(c / 1000)}k`).join(', '); };
type Cam = { eye: [number, number, number]; at: [number, number, number]; fit: [number, number] };
const bench = {
  /** Studio: load any module that exports a SceneDef (`export const studio` or default) straight from source. */
  async studio(path: string, name = 'studio') {
    const m = await import(/* @vite-ignore */ path), t = performance.now();
    d?.dispose(); d = buildHere(m[name] ?? m.default);
    return { ms: Math.round(performance.now() - t), faces: (d as unknown as { data: { faces: number } }).data.faces, top: top() };
  },
  /** Orbit around a point. zoom = screen px per art px. */
  orbit(yaw: number, pitch: number, at: [number, number, number], fit: [number, number], t: number, w: number, h: number, zoom = 2, dist = 900) {
    const D = (d as unknown as { data: { world: Cam & { yaw?: number; pitch?: number[] } } }).data, keep = D.world, a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180;
    D.world = { ...keep, eye: [at[0] + Math.sin(a) * Math.cos(b) * dist, at[1] + Math.sin(b) * dist, at[2] + Math.cos(a) * Math.cos(b) * dist], at, fit };
    r.setSize(w / zoom, h / zoom);
    d.renderWorld(r, new Vector2(w / zoom, h / zoom), t * d.loop, 1, new Vector2());
    D.world = keep;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; g.imageSmoothingEnabled = false; g.drawImage(canvas, 0, 0, w, h);
    return c.toDataURL();
  },
  /** The studio scene through its own world camera. */
  own(w: number, h: number, t: number, lx = 0, ly = 0) { r.setSize(w, h); d.renderWorld(r, new Vector2(w, h), t * d.loop, 1, new Vector2(lx, ly)); return canvas.toDataURL(); },
  /** A card, straight from source (new files are seen without restarting the server). `worker` = the way the site loads it. */
  async load(id: CardId, worker = false) {
    const t = performance.now(); d?.dispose();
    const text: CardNotes | undefined = await import(/* @vite-ignore */ `/src/prototypes/arcana/cards/notes/${id}.ts`).then((m) => m.default, (e: Error) => { if (!/fetch/i.test(e.message)) throw e; return undefined; });
    d = worker ? await loadDiorama(id) : buildHere((await import(/* @vite-ignore */ `/src/prototypes/arcana/cards/scenes/${id}.ts`)).default, id, text);
    return { ms: Math.round(performance.now() - t), loop: d.loop, faces: (d as unknown as { data: { faces: number } }).data.faces, top: top() };
  },
  /** yaw / pitch = how the card is tilted in the hand, degrees. scale = art px per voxel. */
  card(yaw: number, pitch: number, t: number, scale = 2) {
    const win = windowOf(d.id), k = WINDOW_VOXELS / win.w, w = Math.round((win.w + 2 * PORTAL_MARGIN) * k * scale), h = Math.round((win.h + 2 * PORTAL_MARGIN) * k * scale);
    const rt = new WebGLRenderTarget(w, h, { minFilter: LinearFilter, magFilter: NearestFilter });
    const dist = 760 / k, a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180;
    d.renderPortal(r, rt, new Vector3(Math.sin(a) * dist * Math.cos(b), win.y + Math.sin(b) * dist, Math.cos(a) * Math.cos(b) * dist), t * d.loop);
    const px = new Uint8Array(w * h * 4);
    r.readRenderTargetPixels(rt, 0, 0, w, h, px);
    rt.dispose();
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d')!, im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    g.putImageData(im, 0, 0);
    return c.toDataURL();
  },
  world(w: number, h: number, t: number, enter = 1, lx = 0, ly = 0) {
    r.setSize(w, h);
    d.renderWorld(r, new Vector2(w, h), t * d.loop, enter, new Vector2(lx, ly));
    return canvas.toDataURL();
  },
  /** What is drawn at a point of the last world picture (px), as a spot to paste into a note: `at` in the part's own space, or a direction for the sky. */
  probe(x: number, y: number, w: number, h: number): { part: string; scene: number[]; spot: Pick<Spot, 'at' | 'on'> } {
    const D = d as unknown as { targets: Map<string, { main: WebGLRenderTarget; use: number }>; cam: PerspectiveCamera; fs: Mesh; fsScene: Scene; fsCam: PerspectiveCamera; parts: { mesh: Mesh }[]; nodes: Map<string, { o: Object3D }> };
    const t = [...D.targets.values()].sort((a, b) => b.use - a.use)[0].main, u = x / w, v = y / h, px = Math.min(t.width - 1, Math.floor(u * t.width)), py = Math.min(t.height - 1, Math.floor((1 - v) * t.height));
    const info = new Uint8Array(4), z = new Uint8Array(4), rt = new WebGLRenderTarget(1, 1), auto = r.autoClear, round = (q: Vector3, k = 10) => q.toArray().map((e) => Math.round(e * k) / k) as [number, number, number];
    r.readRenderTargetPixels(t, px, py, 1, 1, info, undefined, 1);
    D.fs.material = new RawShaderMaterial({
      glslVersion: GLSL3, depthTest: false, depthWrite: false, uniforms: { uDepth: { value: t.depthTexture }, uAt: { value: new Vector2(px, py) } }, vertexShader: 'in vec3 position; void main(){ gl_Position = vec4(position.xy,0.,1.); }',
      fragmentShader: 'precision highp float; uniform highp sampler2D uDepth; uniform vec2 uAt; out vec4 o; void main(){ float d = texelFetch(uDepth, ivec2(uAt), 0).r; vec4 e = fract(d*vec4(1.,255.,65025.,16581375.)); e -= e.yzww*vec4(1./255.,1./255.,1./255.,0.); o = e; }',
    });
    r.autoClear = false; r.setRenderTarget(rt); r.render(D.fsScene, D.fsCam); r.readRenderTargetPixels(rt, 0, 0, 1, 1, z); r.setRenderTarget(null); r.autoClear = auto; rt.dispose();
    const depth = z[0] / 255 + z[1] / 65025 + z[2] / 16581375 + z[3] / 4228250625, i = info[2] - 1;
    if (depth === 0 || depth > 0.99999) return { part: 'sky', scene: [], spot: { at: round(new Vector3(u * 2 - 1, 1 - v * 2, 0.5).unproject(D.cam).sub(D.cam.position).normalize(), 1000), on: 'sky' } };
    const p = new Vector3(u * 2 - 1, 1 - v * 2, depth * 2 - 1).unproject(D.cam), scene = round(p), names = [...D.nodes].filter(([, n]) => D.parts.some((q, j) => j % 250 === i && q.mesh.parent === n.o)).map(([n]) => n);
    if (i < 0 || !names.length) return { part: 'land, water or dust', scene, spot: { at: scene } };
    return { part: names.join(' or '), scene, spot: { at: round(D.nodes.get(names[0])!.o.worldToLocal(p)), on: names[0] } };
  },
  /** The notes over the last world picture: where each spot is, and which note a tap in the middle of its first one gives. */
  spots(w: number, h: number) {
    return d.notes.notes.map((n, i) => {
      const s = n.spots.map((q) => d.locate(q)), [a] = s;
      return { i, name: n.name, spots: s, hit: noteAt(d, a.x * w, a.y * h, w, h), part: a.x > 0 && a.x < 1 && a.y > 0 && a.y < 1 ? this.probe(a.x * w, a.y * h, w, h).part : 'off screen' };
    });
  },
  text: () => d.notes,
  /** Percent of pixels that change between the last and first instant of the loop, beyond normal frame-to-frame motion. */
  /** % of the picture that jumps where the loop restarts, beyond the most it changes at any ordinary held-pose change. */
  seam() {
    const grab = (t: number) => { this.world(195, 422, (t + 1) % 1); const g = r.getContext(), p = new Uint8Array(195 * 422 * 4); g.readPixels(0, 0, 195, 422, g.RGBA, g.UNSIGNED_BYTE, p); return p; };
    const diff = (a: Uint8Array, b: Uint8Array) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 40) n++; return (n / (a.length / 4)) * 100; };
    const step = (t: number) => diff(grab(t - 0.00001), grab(t + 0.00001));
    return step(0) - Math.max(...[1, 2, 4, 6, 7].map((i) => step(i / 8)));
  },
};
void meshReady.then(() => Object.assign(window, { bench, ready: true }));
