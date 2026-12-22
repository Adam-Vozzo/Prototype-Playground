import {
  DirectionalLight, HemisphereLight, Mesh, PerspectiveCamera, Plane, Raycaster,
  Scene, Sphere, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { AIM_LIMIT } from './game';
import { aimAtDish, pickFold } from './aim';
import type { Game, GameEvent, Matter, Particle } from './game';
import { studio } from './studio';
import { makeBowl, updateBowl } from './bowl';
import { Tissue } from './surface';
import { membrane } from './material';
import { Silk } from './silk';
import { Fray } from './fray';
import { Swimmers } from './swimmers';
import { Guide } from './guide';

const up = new Vector3(0, 1, 0);
const sampleSize = 10;
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

export class View {
  readonly aim = new Vector3();
  yaw = 0;
  pitch = 0.535;
  zoom = 1;
  pressed = false;
  reduced = false;
  orbiting = false;
  grip?: Particle;
  private camera = new PerspectiveCamera(31, 1, 0.1, 160);
  private scene = new Scene();
  private renderer: WebGLRenderer;
  private closeStudio: () => void;
  private bowl = makeBowl();
  private swimmers = new Swimmers();
  private geometry = new Tissue();
  private skin = membrane(this.swimmers, this.geometry);
  private fray = new Fray(this.skin.material);
  private tissue = new Mesh(this.geometry, this.skin.material);
  private preview = new Mesh(new Tissue(18000), this.skin.material);
  private silk = new Silk();
  private key = new DirectionalLight(0xffead4, 2.0);
  private ray = new Raycaster();
  private gripPlane = new Plane();
  private grabOffset = new Vector3();
  private cursor = new Vector2();
  private pointerAim?: Vector2;
  private game: Game;
  private guide: Guide;
  private time = 0;
  private nextShot = -1;
  private nextMatter?: Matter;
  private load = 1;
  private kick = 0;
  private previous = new Float32Array(0);
  private touched = false;

  constructor(game: Game, canvas: HTMLCanvasElement, guide: HTMLCanvasElement) {
    this.game = game;
    this.guide = new Guide(guide);
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.closeStudio = studio(this.scene, this.renderer);
    const key = this.key;
    key.position.set(-5, 7, 3);
    key.castShadow = true;
    Object.assign(key.shadow.camera, { near: 1, far: 19, top: 6, bottom: -5, left: -5, right: 5 });
    key.shadow.mapSize.set(1536, 1536);
    key.shadow.bias = -0.00035;
    key.shadow.normalBias = 0.022;
    key.shadow.radius = 4;
    const rim = new DirectionalLight(0xb2d8ff, 1.28);
    rim.position.set(4, 3, -5);
    this.tissue.castShadow = this.tissue.receiveShadow = true;
    this.tissue.frustumCulled = this.preview.frustumCulled = false;
    this.scene.add(this.bowl, key, rim, new HemisphereLight(0xf4edff, 0xffdfbc, 0.61),
      this.tissue, this.fray.mesh, this.preview);
  }

  resize() {
    const { width, height } = this.renderer.domElement.getBoundingClientRect();
    if (!width || !height) return;
    const ratio = Math.min(2, devicePixelRatio, Math.sqrt(2700000 / (width * height)));
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    this.guide.resize(width, height, ratio);
    this.camera.aspect = width / height;
    this.orient();
  }

  private orient() {
    const camera = this.camera, aspect = camera.aspect;
    this.pitch = clamp(this.pitch, 0.412, 0.84);
    this.zoom = clamp(this.zoom, 0.83, 1.47);
    const height = Math.max(8.1, 9.45 / aspect) / this.zoom;
    const d = 14.7;
    camera.fov = Math.atan(height / (2 * d)) * 360 / Math.PI;
    const s = Math.sin(this.pitch), c = Math.cos(this.pitch);
    const center = 1.11 + (this.zoom - 1) * 0.42;
    camera.position.set(0, d * s + center + this.kick * 0.1, d * c).applyAxisAngle(up, this.yaw);
    camera.lookAt(0, center - this.kick * 0.06, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // Keep a stationary mouse aligned as zoom, camera recoil or the next
    // shape's launch height changes. Keyboard aim stays in dish space.
    if (this.pointerAim) {
      this.ray.setFromCamera(this.pointerAim, camera);
      aimAtDish(this.ray.ray, this.game.shot[0].size, this.aim);
    }
    // Locate the hand in the near left foreground under every orientation.
    // This is the launch position the simulation actually uses.
    const along = (aspect < 1 ? 6.82 : 5.68) - Math.max(0, this.zoom - 1) * 2.2;
    const span = height * (1 - along / d);
    let left = Math.min(3.2, span * aspect * 0.32);
    let drop = Math.min(2.38, span * (aspect < 1 ? 0.22 : 0.194));
    // Fit each lobe against the left and bottom frustum planes. A twisted
    // sheet can have an end much closer to the lens than its centre.
    const offset = this.aim.clone().applyAxisAngle(up, -this.yaw).multiplyScalar(0.08);
    const tanX = 0.455 * height * aspect / d, tanY = 0.373 * height / d;
    for (const p of this.game.shot) {
      const r = 1.11 * p.radius + 0.068;
      const z = p.pos.z + offset.z;
      const depth = d - along - p.pos.y * s - z * c;
      left = Math.min(left, depth * tanX + p.pos.x + offset.x - r * Math.hypot(1, tanX));
      drop = Math.min(drop, depth * tanY + p.pos.y * c - z * s - r * Math.hypot(1, tanY));
    }
    this.game.origin.set(-left, Math.max(2.18, center + s * along - c * drop), c * along + s * drop);
  }

  private cast(x: number, y: number) {
    const box = this.renderer.domElement.getBoundingClientRect();
    this.cursor.set(2 * (x - box.left) / box.width - 1, 1 - 2 * (y - box.top) / box.height);
    this.ray.setFromCamera(this.cursor, this.camera);
    return this.ray.ray;
  }

  point(x: number, y: number) {
    this.touched = true;
    const ray = this.cast(x, y);
    (this.pointerAim ??= new Vector2()).copy(this.cursor);
    aimAtDish(ray, this.game.shot[0].size, this.aim);
    return pickFold(ray, this.game.particles);
  }

  onShot(x: number, y: number) {
    if (!this.preview.visible) return false;
    const ray = this.cast(x, y), ball = new Sphere();
    for (const p of this.game.shot) {
      ball.center.copy(p.pos).applyMatrix4(this.preview.matrixWorld);
      ball.radius = p.radius + 0.095;
      if (ray.intersectsSphere(ball)) return true;
    }
    return false;
  }

  grab(p: Particle, x: number, y: number) {
    this.pointerAim = undefined;
    this.grip = p;
    this.gripPlane.setFromNormalAndCoplanarPoint(this.camera.getWorldDirection(new Vector3()), p.pos);
    const at = this.cast(x, y).intersectPlane(this.gripPlane, new Vector3());
    this.grabOffset.copy(p.pos).sub(at ?? p.pos);
  }

  pull(x: number, y: number) {
    if (!this.grip) return;
    const at = this.cast(x, y).intersectPlane(this.gripPlane, new Vector3());
    if (at) this.game.drag(this.grip, at.add(this.grabOffset));
  }

  orbit(dx: number, dy: number) {
    this.pointerAim = undefined;
    this.yaw -= dx;
    this.pitch += dy;
    this.orient();
  }

  aimBy(dx: number, dz: number) {
    this.pointerAim = undefined;
    this.touched = true;
    this.aim.add(new Vector3(dx, 0, dz).applyAxisAngle(up, this.yaw)).clampLength(0, AIM_LIMIT);
  }

  effect(event: GameEvent) {
    if (event.type === 'impact') {
      if (!this.reduced) this.kick = Math.min(0.5, event.speed * 0.036);
    } else if (event.type === 'tear') {
      this.silk.split(event.a.piece);
      this.fray.start(event.a, event.b);
      if (!this.reduced) this.kick = 0.38;
      this.previous = new Float32Array(0);
    }
  }

  // Leave a settled mesh on the GPU. During a throw, only rebuild when
  // motion, growth or heat could change at least a fraction of a pixel.
  private changed() {
    const ps = this.game.particles;
    if (this.previous.length !== ps.length * sampleSize) {
      this.previous = new Float32Array(ps.length * sampleSize);
      return true;
    }
    for (let i = 0, k = 0; i < ps.length; ++i, k += sampleSize) {
      const p = ps[i], q = this.previous;
      if (Math.abs(p.pos.x - q[k]) > 0.002 || Math.abs(p.pos.y - q[k + 1]) > 0.002 ||
          Math.abs(p.pos.z - q[k + 2]) > 0.002 || Math.abs(p.radius - q[k + 3]) > 0.002 ||
          Math.abs(p.heat - q[k + 4]) > 0.016 ||
          Math.abs(p.dye.x - q[k + 5]) > 0.006 || Math.abs(p.dye.y - q[k + 6]) > 0.006 ||
          Math.abs(p.flow.x - q[k + 7]) > 0.003 || Math.abs(p.flow.y - q[k + 8]) > 0.003 ||
          Math.abs(p.flow.z - q[k + 9]) > 0.003) return true;
    }
    return false;
  }

  frame(dt: number) {
    this.time += dt;
    this.kick *= Math.exp(-dt * 15);
    this.orient();
    const game = this.game;
    const snaps = this.fray.update(dt, game.particles, this.reduced);
    const moving = this.changed();
    if (moving || this.silk.growing || this.fray.active) {
      for (let i = 0; i < game.particles.length; i++) {
        const p = game.particles[i], k = i * sampleSize;
        p.pos.toArray(this.previous, k);
        this.previous[k + 3] = p.radius;
        this.previous[k + 4] = p.heat;
        p.dye.toArray(this.previous, k + 5);
        p.flow.toArray(this.previous, k + 7);
      }
      const spacing = game.particles.length > 155 ? 0.079 : game.particles.length > 85 ? 0.069 : 0.057;
      this.silk.update(dt, game.particles, game.bonds);
      this.tissue.geometry.rebuild(game.particles, game.bonds, spacing, this.silk, this.fray);
      if (moving) updateBowl(this.bowl, game.particles);
    }
    this.swimmers.update(dt, game.particles, game.bonds, this.reduced, this.geometry, this.camera.position);
    this.skin.phase.value = this.reduced ? 0 : this.time;
    const ready = game.ready && !this.grip && !this.orbiting;
    this.load = clamp(this.load + dt * (ready ? 3.4 : -6.4), 0, 1);
    if (!game.ready && !this.grip) this.load = 0;
    this.preview.visible = this.load > 0;
    if (this.preview.visible) {
      if (this.nextShot !== game.throws || this.nextMatter !== game.shot[0].matter) {
        this.nextShot = game.throws;
        this.nextMatter = game.shot[0].matter;
        this.preview.geometry.rebuild(game.shot, game.shotBonds, 0.041);
      }
      const scale = (this.reduced ? 1 : this.load * this.load * (3 - 2 * this.load));
      const pos = game.trajectory(this.aim.x, this.aim.z, this.yaw, 0);
      this.preview.position.copy(pos);
      this.preview.position.y -= (1 - scale) * 0.42;
      this.preview.rotation.y = this.yaw;
      const squash = this.pressed ? 0.17 : 0;
      this.preview.scale.set(scale * (1 + squash * 0.6), scale * (1 - squash), scale * (1 + squash * 0.6));
    }
    this.skin.measure(this.renderer, this.camera);
    this.renderer.render(this.scene, this.camera);
    this.guide.draw(this.camera, game, this.aim, this.yaw, this.grip, this.time, this.reduced,
      this.pressed, this.orbiting || this.load < 0.95, this.touched, this.pointerAim);
    return snaps;
  }

  reset() {
    this.silk.reset();
    this.fray.reset();
    this.swimmers.reset();
    this.yaw = this.kick = 0;
    this.aim.setScalar(0);
    this.pointerAim = undefined;
    this.touched = false;
    this.pitch = 0.535;
    this.zoom = this.load = 1;
    this.nextShot = -1;
    this.previous = new Float32Array(1);
    this.orient();
  }

  dispose() {
    this.tissue.geometry.dispose();
    this.preview.geometry.dispose();
    this.fray.dispose();
    this.skin.dispose();
    this.key.shadow.dispose();
    this.bowl.traverse(o => {
      if (o instanceof Mesh) {
        o.geometry.dispose();
        for (const map of ['map', 'roughnessMap', 'bumpMap', 'aoMap']) o.material[map]?.dispose();
        o.material.dispose();
      }
    });
    this.closeStudio();
    this.renderer.dispose();
  }
}
