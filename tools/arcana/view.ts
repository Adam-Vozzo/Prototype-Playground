// Dev-only bench used by shot.mjs. Not part of the site build.
import { LinearFilter, NearestFilter, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget } from 'three';
import { PORTAL_MARGIN, WINDOW_VOXELS, windowFor, type CardId, type Diorama } from '../../src/prototypes/arcana/contracts';
import { buildHere, loadDiorama, meshReady } from '../../src/prototypes/arcana/engine/diorama';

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
    d = worker ? await loadDiorama(id) : buildHere((await import(/* @vite-ignore */ `/src/prototypes/arcana/cards/scenes/${id}.ts`)).default, id);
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
