/**
 * Stand-in worlds for cards that are not built yet (development only; see deps.ts): a paper theatre
 * of hills at dusk, coloured by the card, deep enough to test tilting and stepping inside.
 */
import { CanvasTexture, Mesh, NearestFilter, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, type Vector2, type Vector3, type WebGLRenderer, type WebGLRenderTarget } from 'three';
import { type CardId, type Diorama, PORTAL_MARGIN, WINDOW_VOXELS, windowFor } from '../contracts';
import { hash } from './spring';

const EYE = 760 / (WINDOW_VOXELS / 0.86);
const SPAN = 1.7; // each layer is drawn this much wider than the window, for looking around
const PALETTE: [string, string, string[]][] = [
  ['#1d2a55', '#e8a66a', ['#6b5a86', '#4a4675', '#2c3159', '#171c38']],
  ['#123a4a', '#e6cf9a', ['#5d8a8c', '#36686f', '#1d4650', '#0d2630']],
  ['#3a1a3c', '#f0895c', ['#92506a', '#6a3557', '#432443', '#23142a']],
  ['#22304a', '#cfd3d6', ['#7c8ba3', '#56667f', '#35435c', '#1b2538']],
];

export async function loadStub(id: CardId): Promise<Diorama> {
  const [suit, n] = id.split('-');
  const win = windowFor({ arcana: suit === 'major' ? 'major' : 'minor', number: Number(n) });
  const seed = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 997;
  const [hi, lo, hills] = PALETTE[seed % PALETTE.length];
  const W = Math.round(WINDOW_VOXELS * SPAN), HH = Math.round((W * win.h) / win.w);
  const scene = new Scene(), done: { dispose(): void }[] = [], drift: [Mesh, number][] = [];
  const layer = (z: number, sway: number, draw: (g: CanvasRenderingContext2D) => void, span = SPAN) => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = HH;
    draw(c.getContext('2d')!);
    const t = new CanvasTexture(c), k = ((EYE - z) / EYE) * span, g = new PlaneGeometry(win.w * k, win.h * k);
    t.minFilter = t.magFilter = NearestFilter;
    const m = new ShaderMaterial({
      uniforms: { t: { value: t } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 u; uniform sampler2D t; void main(){ vec4 c = texture2D(t,u); if(c.a<.5) discard; gl_FragColor = vec4(c.rgb,1.); }',
    });
    const mesh = new Mesh(g, m);
    mesh.position.set(win.x, win.y, z);
    scene.add(mesh);
    drift.push([mesh, sway]);
    done.push(t, g, m);
  };
  layer(-1.7, 0, (g) => {
    const s = g.createLinearGradient(0, HH * 0.15, 0, HH * 0.72);
    s.addColorStop(0, hi);
    s.addColorStop(1, lo);
    g.fillStyle = s;
    g.fillRect(0, 0, W, HH);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(255,246,220,${0.25 + 0.7 * hash(i * 3 + seed)})`;
      g.fillRect(Math.floor(hash(i + seed) * W), Math.floor(hash(i * 7 + seed) * HH * 0.5), 1, 1);
    }
  }, 4);
  layer(-1.3, 0, (g) => {
    g.fillStyle = '#fff3cf';
    g.beginPath();
    g.arc(W * (0.4 + 0.2 * hash(seed)), HH * 0.36, W * 0.085, 0, 7);
    g.fill();
  });
  hills.forEach((colour, j) => layer([-0.95, -0.62, -0.34, -0.1][j], j * 0.004, (g) => {
    g.fillStyle = colour;
    g.beginPath();
    g.moveTo(0, HH);
    for (let x = 0; x <= W; x++) {
      const u = x / W;
      const y = 0.55 + j * 0.085 + 0.045 * Math.sin(u * (6 + j * 2) + seed + j * 2) + 0.018 * Math.sin(u * 23 + seed * j);
      g.lineTo(x, Math.round(y * HH));
    }
    g.lineTo(W, HH);
    g.fill();
    if (j < 2) return;
    for (let i = 0; i < 7; i++) { // cypresses
      const x = Math.round(W * hash(i * 13 + j + seed)), h = HH * (0.07 + 0.08 * hash(i + seed)) * (j - 1), y = HH * (0.66 + j * 0.07);
      g.beginPath();
      g.ellipse(x, y - h / 2, h * 0.13, h, 0, 0, 7);
      g.fill();
    }
  }));
  const cam = new PerspectiveCamera(40, 1, 0.05, 30);
  const frame = (ex: number, ey: number, ez: number, l: number, r: number, bt: number, t: number) => {
    const k = 0.05 / ez;
    cam.position.set(ex, ey, ez);
    cam.updateMatrixWorld();
    cam.projectionMatrix.makePerspective((l - ex) * k, (r - ex) * k, (t - ey) * k, (bt - ey) * k, 0.05, 30);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  };
  const move = (t: number) => { for (const [m, a] of drift) m.position.x = win.x + a * Math.sin((t / 6) * Math.PI * 2 + a * 300); };
  return {
    id, loop: 6, title: null,
    renderPortal(r: WebGLRenderer, target: WebGLRenderTarget, eye: Vector3, time: number) {
      move(time);
      const hw = win.w / 2, hh = win.h / 2, m = PORTAL_MARGIN;
      frame(eye.x, eye.y, Math.max(0.2, eye.z), win.x - hw - m, win.x + hw + m, win.y - hh - m, win.y + hh + m);
      const old = r.getRenderTarget(), mx = Math.round((m / (hw * 2 + m * 2)) * target.width), my = Math.round((m / (hh * 2 + m * 2)) * target.height);
      r.setRenderTarget(target);
      r.setClearColor(0, 0);
      r.clear();
      target.scissorTest = true;
      target.scissor.set(mx, my, target.width - 2 * mx, target.height - 2 * my);
      r.setRenderTarget(target);
      r.render(scene, cam);
      target.scissorTest = false;
      target.scissor.set(0, 0, target.width, target.height);
      r.setRenderTarget(old);
    },
    renderWorld(r: WebGLRenderer, size: Vector2, time: number, enter: number, look: Vector2) {
      move(time);
      const asp = size.x / size.y, q = enter * enter * (3 - 2 * enter), hh = Math.min(win.w / asp, win.h) / 2, hw = hh * asp, ez = EYE * (1 - 0.25 * q);
      frame(win.x + look.x * 0.4 * q, win.y + look.y * 0.2 * q, ez, win.x - hw, win.x + hw, win.y - hh, win.y + hh);
      r.render(scene, cam);
    },
    audio: { layers: [{ type: 'wind', gain: 0.4 }] },
    dispose() { for (const d of done) d.dispose(); },
  };
}
