/** Small pictures made by the game's own renderer: one per kind of item, kept; and the Fitter in the mirror, live. */
import * as THREE from 'three';
import { h } from '../../../lib/dom';
import type { App } from '../core/app';
import type { Slot } from '../core/types';
import { HeroView } from '../hero/view';
import { itemDef } from '../kit/registry';
import { ease } from '../core/math';

const PX = 64;
/** How each kind of thing is held up to be looked at: turn, tip, lean. */
const HOLD: Record<Slot, [number, number, number]> = {
  tool: [-0.5, 0, -0.75],
  arm: [0.6, 0.1, 0.35],
  gun: [1.05, 0, 0],
  head: [0.45, 0, 0],
  back: [Math.PI + 0.55, 0, 0],
  legs: [0.55, 0, 0],
  device: [0.4, 0, 0],
};

export class Pictures {
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(16, 1, 0.1, 60);
  private rt = new THREE.WebGLRenderTarget(PX, PX, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  private done = new Map<string, string>();
  private want = new Map<string, HTMLImageElement[]>();

  // the mirror
  private view: HeroView | null = null;
  private stand = new THREE.Scene();
  private prt: THREE.WebGLRenderTarget | null = null;
  private mirror: { c: HTMLCanvasElement; x: CanvasRenderingContext2D; w: number; h: number } | null = null;
  private t = 0;
  private wait = 0;
  private twirl = 0;
  private hop = 0;
  /** Radians, dragged by hand. */
  yaw = 0.35;
  private yawNow = 0.35;
  private box = { top: 2.2, half: 0.9 };
  private offs: (() => void)[] = [];

  constructor(private app: App) {
    this.offs.push(app.sim.bus.on('equip', (e) => this.dress(e.slot)));
  }

  /** A picture of an item. It fills in within a frame or two. */
  of(id: string, size = PX): HTMLElement {
    const im = h('img', { class: 'pn-pic', width: size, height: size, alt: '', draggable: 'false' });
    const have = this.done.get(id);
    if (have) im.src = have;
    else {
      im.classList.add('is-wait');
      const l = this.want.get(id);
      if (l) l.push(im);
      else this.want.set(id, [im]);
    }
    return im;
  }

  /** Borrow the world's lights, draw, and put everything back as it was. */
  private lit(scene: THREE.Scene, rt: THREE.WebGLRenderTarget, bright: number): Uint8Array {
    const { stage } = this.app;
    const w = stage.world as unknown as Record<string, { value: unknown }>;
    const keep = new Map<string, unknown>();
    for (const [k, u] of Object.entries(w)) {
      const v = u.value as { clone?: () => unknown; isTexture?: boolean };
      keep.set(k, v instanceof Object && !v.isTexture && v.clone ? v.clone() : v);
    }
    const g = stage.world;
    g.uWobble.value = 0;
    g.uWet.value = 0;
    g.uFogR.value.set(1e5, 2e5);
    g.uSky.value.set(0.78, 0.76, 0.8).multiplyScalar(bright);
    g.uGround.value.set(0.42, 0.36, 0.4).multiplyScalar(bright);
    g.uSun.value.set(0.66, 0.58, 0.46).multiplyScalar(bright);
    g.uSunDir.value.set(-0.5, 0.65, 0.75).normalize();
    g.uHead.value.set(0, -500, 0, 0.1);
    g.uFocus.value.set(0, 0, 0);
    g.uHole.value.set(-9999, -9999, 1, 0);
    g.uSnap.value.set(rt.width / 2, rt.height / 2);
    const lamps = g.uLamps.value;
    const radii = lamps.map((l) => l.w);
    lamps.forEach((l) => (l.w = 0));
    const r = stage.renderer;
    const px = new Uint8Array(rt.width * rt.height * 4);
    r.setRenderTarget(rt);
    r.setClearColor(0x000000, 0);
    r.clear();
    r.render(scene, this.cam);
    r.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, px);
    r.setRenderTarget(null);
    lamps.forEach((l, i) => (l.w = radii[i]));
    for (const [k, u] of Object.entries(w)) {
      const v = u.value as { copy?: (o: unknown) => void; isTexture?: boolean };
      const was = keep.get(k);
      if (v instanceof Object && !v.isTexture && v.copy && was !== v) v.copy(was);
      else u.value = was;
    }
    return px;
  }
  private put(x: CanvasRenderingContext2D, px: Uint8Array, w: number, hh: number): void {
    const im = x.createImageData(w, hh);
    for (let y = 0; y < hh; y++) im.data.set(px.subarray((hh - 1 - y) * w * 4, (hh - y) * w * 4), y * w * 4);
    x.putImageData(im, 0, 0);
  }

  private shoot(id: string): string {
    const d = itemDef(id);
    const m = d.model(this.app.stage);
    const g = new THREE.Group();
    g.add(m.object);
    if (m.right) {
      m.object.position.x += 0.17;
      m.right.position.x -= 0.17;
      g.add(m.right);
    }
    const [yaw, tip, lean] = HOLD[d.slot];
    const holder = new THREE.Group();
    g.rotation.set(tip, yaw, lean, 'ZXY');
    holder.add(g);
    this.scene.add(holder);
    const box = new THREE.Box3().setFromObject(holder);
    const mid = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    holder.position.sub(mid);
    const half = Math.max(size.x, size.y, 0.12) * 0.54;
    const pitch = d.slot === 'tool' ? 0.12 : 0.36;
    const dist = half / Math.tan((8 * Math.PI) / 180) + size.z / 2;
    this.cam.fov = 16;
    this.cam.aspect = 1;
    this.cam.position.set(0, Math.sin(pitch) * dist, Math.cos(pitch) * dist);
    this.cam.near = Math.max(0.05, dist - 4);
    this.cam.far = dist + 6;
    this.cam.lookAt(0, 0, 0);
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld();
    holder.updateMatrixWorld(true);
    const px = this.lit(this.scene, this.rt, 1.08);
    this.scene.remove(holder);
    holder.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    const c = h('canvas', { width: PX, height: PX });
    this.put(c.getContext('2d')!, px, PX, PX);
    return c.toDataURL();
  }

  // ─────────────── the mirror ───────────────

  /** Show the Fitter on this canvas until told otherwise. Sizes are CSS pixels; two of them make one of ours. */
  look(c: HTMLCanvasElement | null, w = 160, hh = 220): void {
    if (!c) {
      this.mirror = null;
      return;
    }
    w = Math.max(32, Math.round(w / 2));
    hh = Math.max(32, Math.round(hh / 2));
    c.width = w;
    c.height = hh;
    this.mirror = { c, x: c.getContext('2d')!, w, h: hh };
    this.prt?.dispose();
    this.prt = new THREE.WebGLRenderTarget(w, hh, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    if (!this.view) {
      this.view = new HeroView(this.app.stage);
      this.stand.add(this.view.object);
    }
    this.view.wear(this.app.sim.wear);
    this.measure();
    this.wait = 0;
  }
  private dress(slot: Slot): void {
    if (!this.view) return;
    this.view.wear(this.app.sim.wear, slot);
    this.measure();
    if (this.mirror && !this.app.calm) {
      this.twirl = Math.PI * 2;
      this.hop = 1;
    }
  }
  /** Tall hats and wide packs need more room. */
  private measure(): void {
    const v = this.view!;
    v.object.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(v.object);
    this.box.top = Math.min(3.2, Math.max(2.15, b.max.y + 0.1));
    // it turns, so what sticks out behind counts too, and arms hang wider than they're modelled
    this.box.half = Math.min(2.1, Math.max(1.05, Math.max(-b.min.x, b.max.x, -b.min.z * 0.9) * 1.2));
  }
  private reflect(dt: number): void {
    const m = this.mirror;
    const v = this.view;
    if (!m || !v || !this.prt || !m.c.isConnected) return;
    this.t += dt;
    this.wait -= dt;
    this.twirl = ease(this.twirl, 0, 0.16, dt);
    this.hop = Math.max(0, this.hop - dt / 0.4);
    this.yawNow = ease(this.yawNow, this.yaw, 0.08, dt);
    v.pose(
      {
        ...this.app.sim.hero, x: 0, y: Math.sin(this.hop * Math.PI) * 0.16, z: 0, vx: 0, vz: 0, kx: 0, kz: 0, yaw: this.yawNow - this.twirl, aimYaw: this.yawNow - this.twirl, act: 'free', st: this.t, swing: null, dead: false,
        hp: 1, hpMax: 1, safe: 0, status: { damp: 0, dizzy: 0, live: 0, rusty: 0 }, pulse: { swing: 0, hit: 0, shoot: 0, soup: 0, dodge: 0 },
      },
      dt, this.t,
    );
    if (this.wait > 0) return;
    // twenty looks a second is plenty for standing still
    this.wait = this.twirl > 0.05 ? 0 : 0.05;
    const aspect = m.w / m.h;
    const half = Math.max(this.box.top / 2 + 0.16, this.box.half / aspect);
    // feet near the bottom of the glass, whatever is on the head
    const mid = half - 0.2;
    const dist = half / Math.tan((8 * Math.PI) / 180);
    this.cam.fov = 16;
    this.cam.aspect = aspect;
    this.cam.near = dist - 5;
    this.cam.far = dist + 6;
    this.cam.position.set(0, mid + dist * Math.sin(0.2), dist * Math.cos(0.2));
    this.cam.lookAt(0, mid, 0);
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld();
    this.put(m.x, this.lit(this.stand, this.prt, 1), m.w, m.h);
  }

  update(dt: number): void {
    let n = 0;
    for (const [id, list] of this.want) {
      if (n++ >= 3) break;
      this.want.delete(id);
      const url = this.shoot(id);
      this.done.set(id, url);
      for (const im of list) {
        im.src = url;
        im.classList.remove('is-wait');
      }
    }
    this.reflect(dt);
  }
  dispose(): void {
    this.offs.forEach((f) => f());
    this.rt.dispose();
    this.prt?.dispose();
    this.view?.object.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    this.view?.dispose();
  }
}
