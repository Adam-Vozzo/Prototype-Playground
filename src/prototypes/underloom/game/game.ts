import * as T from 'three';
import type { Area, AreaBuilder, AreaId, Cycle, Fx, Game, Player, Save, Sound, Ui, V3 } from './types';
import { Bus } from './bus';
import { Input } from './input';
import { Registry } from './registry';
import { Solids } from './solids';
import { knobs, makeTuning, type Tuned } from './tuning';
import { fresh, load, store } from './save';
import { Light } from '../look/light';
import { air, setAir } from '../look/materials';
import { makeSky } from '../look/sky';
import { makePost, type Post } from '../look/post';
import { makeFx } from '../look/fx';
import { disposeTextures } from '../look/paint';
import { Mason } from '../areas/mason';
import { areas } from '../areas';
import { makePlayer } from '../player/player';
import { makeCamera, type Rigging } from '../player/camera';
import { makeCycle } from '../sim/cycle';
import { startSystems } from '../sim';
import { disposeModels } from '../fauna/rigs/kit';
import { makeSound } from '../audio/sound';
import { makeUi } from '../ui/ui';

const STEP = 1 / 60;

/** Owns the loop and the services. Parts of the game talk to each other through the `Game` interface only. */
export class Loom implements Game {
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(60, 1, 0.08, 600);
  renderer: T.WebGLRenderer;
  time = 0;
  input: Input;
  solids = new Solids();
  things: Registry;
  bus = new Bus();
  player!: Player;
  area!: Area;
  cycle: Cycle;
  fx: Fx & { dispose(): void };
  sound: Sound;
  ui: Ui;
  tuning: Tuned = makeTuning();
  knobs = knobs;
  save: Save;
  cheats = { god: false, showAi: false, showSolids: false, timescale: 1 };
  readonly signal: AbortSignal;

  light: Light;
  post: Post;
  rigging: Rigging;
  mason: Mason | null = null;
  onProgress: ((text: string, done: number) => void) | null = null;
  /** Draw at all? Tests turn this off to run the simulation fast. */
  drawing = true;
  private sky = makeSky();
  private stop = 0;
  private tremble = 0;
  private wire: T.LineSegments | null = null;
  private moving = false;
  private unpicked = false;
  private systems: (dt: number) => void = () => {};

  constructor(root: HTMLElement, canvas: HTMLCanvasElement, signal: AbortSignal) {
    this.signal = signal;
    this.save = load();
    this.renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(1);
    this.input = new Input(canvas, signal);
    this.input.sensitivity = this.save.settings.sensitivity;
    this.input.invertY = this.save.settings.invertY;
    this.things = new Registry(this.scene);
    this.light = new Light(this.solids);
    this.post = makePost(this.renderer);
    this.fx = makeFx(this.scene, this.light);
    this.scene.add(this.sky.mesh);
    this.cycle = makeCycle(this);
    this.sound = makeSound(this);
    this.ui = makeUi(root, this);
    this.rigging = makeCamera(this);
    // Closing the tab or switching away on a phone gives no other warning.
    addEventListener('pagehide', () => this.persist(), { signal });
    document.addEventListener('visibilitychange', () => document.hidden && this.persist(), { signal });
  }
  async start(area?: AreaId, spawn?: string) {
    this.player = await makePlayer(this);
    this.things.add(this.player);
    this.systems = startSystems(this);
    const { body } = this.save,
      p = this.player;
    if (body) {
      p.hp = Math.min(p.hpMax, body.hp);
      p.food = Math.min(p.foodMax, body.food);
      p.thread = Math.min(p.threadMax, body.thread);
    }
    await this.load(area ?? this.save.area, spawn ?? this.save.spawn);
  }

  private async load(id: AreaId, spawn = 'start') {
    this.moving = true;
    this.area?.dispose?.();
    this.things.clear(this.player);
    this.mason?.dispose();
    this.solids.clear();
    const def = areas[id];
    this.light.set(def.palette);
    setAir(def.palette);
    this.sky.set(def.palette);
    const mason = (this.mason = new Mason(this.solids, this.light));
    this.scene.add(mason.group);
    this.area = await (def.build as AreaBuilder)(this, mason);
    if (this.signal.aborted) return;
    await mason.finish((d) => this.onProgress?.(def.waiting, d));
    if (this.signal.aborted) return;
    this.solids.tick(STEP);
    const at = this.area.spawns[spawn] ?? this.area.spawns.start;
    this.player.place(at.pos, at.yaw);
    this.rigging.reset(this);
    this.save.area = id;
    this.save.spawn = spawn;
    this.persist();
    this.moving = false;
    this.sound.area(this.area.ambience);
    this.bus.emit('area', { id });
    this.ui.title(this.area.title, this.area.subtitle);
  }
  async go(id: AreaId, spawn = 'start') {
    if (this.moving) return;
    await this.ui.fade(() => this.load(id, spawn));
  }
  hitstop(seconds: number) {
    this.stop = Math.max(this.stop, seconds);
  }
  shake(amount: number, at?: V3) {
    if (!this.save.settings.shake) return;
    const near = at ? Math.max(0, 1 - at.distanceTo(this.player.pos) / 30) : 1;
    this.tremble = Math.min(1.5, Math.max(this.tremble, amount * near));
  }
  resize(w: number, h: number) {
    this.renderer.setSize(w, h, false);
    this.post.size(w, h, this.save.settings.pixels);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** One simulation step. */
  step(dt: number, first = true) {
    if (this.moving) return;
    this.input.poll(dt, first);
    let h = dt * this.cheats.timescale;
    if (this.stop > 0) {
      this.stop -= dt;
      h = 0;
    }
    if (h > 0) {
      this.time += h;
      air.uTime.value = this.time;
      this.area.update?.(h, this);
      this.solids.tick(h);
      this.cycle.update(h, this);
      this.things.update(h, this);
      this.systems(h);
    }
    this.fx.update(h, this);
    this.ui.update(dt, this);
    this.sound.update(dt, this);
    this.tremble *= Math.exp(-dt * 7);
    this.rigging.update(dt, this, this.tremble);
    this.ui.view?.(this.camera, dt);
    this.mason?.lightParts(dt);
    air.uBeat.value = this.cycle.force;
    air.uLens.value += ((this.player.lens ? 1 : 0) - air.uLens.value) * (1 - Math.exp(-dt * 12));
  }
  frame(elapsed: number) {
    const dt = Math.min(elapsed, 0.1);
    const n = Math.max(1, Math.ceil(dt / STEP - 0.2));
    for (let i = 0; i < n; i++) this.step(dt / n, i === 0);
    if (this.drawing) this.draw();
  }
  draw() {
    if (this.moving) return;
    this.sky.update(this.camera);
    air.uHero.value.copy(this.player.pos).y += this.player.height * 0.6;
    this.light.near(this.camera.position, { at: air.uLive.value, color: air.uLiveTone.value });
    this.drawWire();
    this.post.render(this);
    this.ui.overlay?.(this.renderer);
  }
  private drawWire() {
    if (this.cheats.showSolids && !this.wire && this.solids.geometry) {
      this.wire = new T.LineSegments(new T.WireframeGeometry(this.solids.geometry), new T.LineBasicMaterial({ color: 0x7fe0cf }));
      this.scene.add(this.wire);
    } else if (!this.cheats.showSolids && this.wire) {
      this.wire.geometry.dispose();
      this.wire.removeFromParent();
      this.wire = null;
    }
  }
  persist() {
    if (this.unpicked) return;
    const p = this.player;
    if (p) this.save.body = { hp: Math.max(1, p.hp), food: p.food, thread: p.thread };
    store(this.save);
  }
  /** Start over: everything but the settings. Nothing is saved after this, so reload. */
  unpick() {
    this.unpicked = true;
    this.save = { ...fresh(), settings: this.save.settings };
    store(this.save);
  }
  dispose() {
    this.persist();
    this.area?.dispose?.();
    this.things.clear();
    this.mason?.dispose();
    this.solids.clear();
    this.bus.clear();
    this.ui.dispose();
    this.sound.dispose();
    this.fx.dispose();
    this.sky.dispose();
    disposeTextures();
    disposeModels();
    this.post.dispose();
    this.renderer.dispose();
  }
}
