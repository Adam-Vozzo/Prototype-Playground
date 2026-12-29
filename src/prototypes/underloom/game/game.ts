import * as T from 'three';
import type { Area, AreaId, Fx, Game, Player, Save, Sound, Ui, V3 } from './types';
import { blind } from './blind';
import { Bus } from './bus';
import { Input } from './input';
import { Registry } from './registry';
import { Solids } from './solids';
import { knobs, makeTuning, type Tuned } from './tuning';
import { begun, bodyOf, choose, fresh, load, store } from './save';
import { Light } from '../look/light';
import { air, setAir } from '../look/materials';
import { makeSky } from '../look/sky';
import { makePost, type Post } from '../look/post';
import { Picture } from '../look/picture';
import { makeFx } from '../look/fx';
import { disposeTextures } from '../look/paint';
import { Mason } from '../areas/mason';
import { areas } from '../areas';
import { makePlayer } from '../player/player';
import { makeCamera, type Rigging } from '../player/camera';
import type { Fate } from '../fate';
import { startSystems } from '../sim';
import { disposeModels } from '../fauna/rigs/kit';
import { makeSound } from '../audio/sound';
import { makeUi } from '../ui/ui';
import { flagTerm } from '../world/need';
import { stitches } from '../world/plan/stitches';
import { World } from '../world/stream';

const STEP = 1 / 60;

/** Owns the loop and the services. Parts of the game talk to each other through the `Game` interface only. */
export class Loom implements Game {
  scene = new T.Scene();
  /** Sees as far as the land goes: at 900 m, as it was, the Downs were cut off along a ruler. */
  camera = new T.PerspectiveCamera(60, 1, 0.08, 5200);
  renderer: T.WebGLRenderer;
  time = 0;
  input: Input;
  solids = new Solids();
  things: Registry;
  bus = new Bus();
  player!: Player;
  area!: Area;
  fx: Fx & { clear(): void; dispose(): void };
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
  /** The Sampler's. Rooms of the world each have their own. */
  mason: Mason | null = null;
  world: World | null = null;
  director?: Game['director'];
  /** The Thread of Fate, for the checks: fate/index.ts. */
  fate?: Fate;
  /** Put the engine's own test rooms into the world: `?proof=1`. */
  proof = false;
  onProgress: ((text: string, done: number) => void) | null = null;
  /** Draw at all? Tests turn this off to run the simulation fast. */
  drawing = !blind;
  sky = makeSky();
  private stop = 0;
  private tremble = 0;
  private remainder = 0;
  private picture = new Picture();
  private wire: T.LineSegments | null = null;
  private moving = false;
  /** Pictures so far. */
  private drawn = 0;
  private unpicked = false;
  /** Somebody is working on the game: the testing floor may be gone to. */
  private yard = false;
  private systems: (dt: number) => void = () => {};
  /** Waits for the last shader (world/warm.ts). The first place to load does that before the loading screen goes. */
  /** Shaders built behind the loading screen and after it (world/warm.ts). */
  private warming: import('../world/warm').Warm | null = null;
  private warmed = false;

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
      p.thread = Math.min(p.threadMax, body.thread);
    }
    const first = !begun(this.save);
    // Straight to somewhere by a link, with nothing saved: somebody is trying something out, and wants it to be possible.
    if (first && area) p.stitches = new Set((this.save.stitches = Object.keys(stitches)));
    // Closed in the middle of the dream: it is dreamt again. Closed between the fall and the landing: they have landed.
    const dreaming = this.save.station === 'opening' && !this.save.events['#opened'],
      stranded = this.save.area === 'sampler' && this.save.station !== 'opening';
    if (area === 'sampler' && spawn === 'opening') area = 'dream';
    this.yard = area === 'sampler' || /[?&]debug/.test(location.hash + location.search);
    if (!blind) this.warming = await (await import('../world/warm')).warmShaders(this);
    if (area === 'dream' || (!area && (first || dreaming))) await this.load('dream', 'opening');
    else if (area) await this.load(area, spawn);
    // The testing floor used to have a door in the town.
    else if (stranded) await this.load('world', 'selvage.town:start');
    else await this.load('world', spawn ?? `${this.save.bedRoom || this.save.room}:${this.save.spawn}`);
  }

  /** Nothing of the last place is left but the hero. */
  private empty() {
    this.world?.dispose();
    this.world = null;
    this.area?.dispose?.();
    this.things.clear(this.player);
    this.mason?.dispose();
    this.mason = null;
    this.solids.clear();
  }
  private async load(id: AreaId, spawn = 'start', opts: Parameters<Game['go']>[2] = {}) {
    this.moving = true;
    // The bench's drawing of the walls is of walls that are about to go.
    this.cheats.showSolids = false;
    this.drawWire();
    if (id === 'sampler' || id === 'dream') await this.loadArea(id, spawn);
    else await this.loadRoom(id === 'selvage' ? `selvage.town:${spawn}` : spawn, opts.patience);
    if (this.warming && !this.warmed) {
      this.warmed = true;
      await this.warming.place();
    }
    if (this.signal.aborted) return;
    this.persist();
    this.moving = false;
    this.bus.emit('area', { id: this.area.id });
    if (!this.world) this.sound.area(this.area.ambience);
    // The first pictures of a scene's next place are the dear ones: they are drawn while it is still dark.
    if (this.director?.on) for (let i = 0, from = this.drawn; i < 40 && this.drawn < from + 2; i++) await new Promise((r) => setTimeout(r, 8));
    if (!this.director?.on && !opts.quiet) this.ui.title(this.area.title, this.area.subtitle);
  }
  /** 'region.room' or 'region.room:where'. The world stays up if it is there already: this is also how you wake after dying. */
  private async loadRoom(where: string, patience?: number) {
    let [room, spot = 'start'] = where.split(':');
    if (!this.world) {
      this.empty();
      this.world = new World(this, this.proof);
    }
    if (!this.world.stands(room)) {
      console.error(`underloom: there is no room '${room}' to go to, so this is Selvage.`);
      [room, spot] = ['selvage.town', 'start'];
    }
    await this.world.arrive(room, spot, patience);
    this.fx.clear();
    this.save.area = 'world';
  }
  /** The places that aren't rooms of the world. */
  private async loadArea(id: 'sampler' | 'dream', spawn: string) {
    this.empty();
    const def = areas[id];
    this.light.set(def.palette);
    setAir(def.palette);
    this.sky.set(def.palette);
    const mason = (this.mason = new Mason(this.solids, this.light));
    this.scene.add(mason.group);
    this.area = await def.build(this, mason, undefined, spawn);
    if (this.signal.aborted) return;
    // It may have colours of its own today.
    const { palette } = this.area;
    if (palette !== def.palette) {
      this.light.set(palette);
      setAir(palette);
      this.sky.set(palette);
    }
    await mason.finish((d) => this.onProgress?.(def.waiting, d));
    if (this.signal.aborted) return;
    this.area.stood?.();
    this.solids.tick(STEP);
    const at = this.area.spawns[spawn] ?? this.area.spawns.start;
    this.player.place(at.pos, at.yaw);
    this.rigging.reset(this);
    this.save.area = id;
    this.save.station = spawn;
  }
  /** Resolves true once they are there, false if somebody else was already taking them somewhere. */
  async go(id: AreaId, spawn = 'start', opts: Parameters<Game['go']>[2] = {}) {
    if (this.moving) return false;
    // Nothing in the game leads to the testing floor.
    if (id === 'sampler' && !this.yard) [id, spawn] = ['world', 'selvage.town:gate'];
    if (id === 'sampler' && spawn === 'opening') id = 'dream';
    await this.ui.fade(() => this.load(id, spawn, opts), opts.seconds);
    return true;
  }
  done(flag: string) {
    const f = flagTerm(flag);
    if (this.save.events[f]) return;
    this.save.events[f] = 1;
    this.bus.emit('flag', { flag: f });
    this.persist();
  }
  hitstop(seconds: number) {
    this.stop = Math.max(this.stop, seconds);
  }
  shake(amount: number, at?: V3) {
    if (!this.save.settings.shake) return;
    const near = at ? Math.max(0, 1 - at.distanceTo(this.player.pos) / 30) : 1;
    this.tremble = Math.min(1.5, Math.max(this.tremble, amount * near * (this.save.settings.shakeBy ?? 1)));
  }
  resize(w: number, h: number) {
    this.renderer.setSize(w, h, false);
    this.fitPicture();
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  fitPicture() {
    const { width, height } = this.renderer.domElement, { picture, pixels } = this.save.settings;
    this.post.size(width, height, pixels, this.picture.light(picture));
  }

  /** Only behind the curtain, on the idle title, or in a clear stride. Never at a standstill looking round. */
  watchPicture(dt: number) {
    const p = this.player;
    if (this.save.settings.picture || this.moving || this.director?.on || p.lens || p.aiming || p.lock || p.attack || p.seizedBy || this.ui.talking) return;
    if (this.ui.busy && !this.ui.calm) return;
    const stride = p.move === 'ground' && p.grounded && p.wish.lengthSq() > 0.2 && this.camera.position.distanceToSquared(p.pos) > 9;
    if (this.picture.watch(dt, this.ui.calm || stride)) this.fitPicture();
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
      this.save.played += h;
      air.uTime.value = this.time;
      if (this.world) this.world.step(h);
      else this.area.update?.(h, this);
      this.solids.tick(h);
      this.things.update(h, this);
      this.systems(h);
    }
    this.fx.update(h, this);
    this.ui.update(dt, this);
    this.sound.update(dt, this);
    this.tremble *= Math.exp(-dt * 7);
    this.rigging.update(dt, this, this.tremble);
    this.ui.view?.(this.camera, dt);
    this.director?.step(dt);
    this.director?.view(this.camera, dt);
    if (this.world) this.world.lit(dt);
    else this.mason?.lightParts(dt);
    air.uLens.value += ((this.player.lens ? 1 : 0) - air.uLens.value) * (1 - Math.exp(-dt * 12));
  }
  frame(elapsed: number) {
    // The very same ticks at 30, 60 and 144 Hz. Leave partial ticks (and unpolled input) for the next picture.
    this.remainder += Math.min(elapsed, 0.1);
    const n = Math.floor((this.remainder + 1e-9) / STEP);
    this.remainder -= n * STEP;
    for (let i = 0; i < n; i++) this.step(STEP, i === 0);
    this.world?.work();
    if (this.drawing) this.draw();
    if (!this.moving) this.warming?.update();
  }
  draw() {
    if (blind) throw new Error('This run is blind. Say --eyes to shot.mjs if it needs pictures');
    if (this.moving) return;
    if (this.ui.draw?.(this.renderer)) return;
    this.world?.frame(this.camera);
    this.sky.update(this.camera);
    air.uHero.value.copy(this.player.pos).y += this.player.height * 0.6;
    this.light.near(this.camera.position, { at: air.uLive.value, color: air.uLiveTone.value });
    this.drawWire();
    this.post.render(this);
    this.drawn++;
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
    this.world?.settle();
    if (p) this.save.body = bodyOf(p);
    // A scene may be showing another place. Whoever closes the tab in the middle of it was not there.
    const stood = this.director?.stood;
    store(stood ? { ...this.save, room: stood } : this.save);
  }
  /** Put this game away and open another of the slots, which may be an empty one. Reload after it. */
  leave(slot: number) {
    this.persist();
    this.unpicked = true;
    choose(slot);
  }
  /** Start over: everything but the settings. Nothing is saved after this, so reload. */
  unpick() {
    this.unpicked = true;
    this.save = { ...fresh(), settings: this.save.settings };
    store(this.save);
  }
  dispose() {
    this.persist();
    this.empty();
    this.things.clear();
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
