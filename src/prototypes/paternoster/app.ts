/** Puts the parts together and runs the frame. */
import type { App, Mode } from './core/app';
import { clamp, ease } from './core/math';
import { rgb } from './core/math';
import type { FloorId, Foe, Input, Item, Mood, Prop } from './core/types';
import { T } from './core/tuning';
import { TenantView } from './hero/tenants';
import { HeroView } from './hero/view';
import { hasItem, itemDef } from './kit/registry';
import { buildLand } from './land';
import { CAM, CamRig } from './look/camera';
import { makeFx } from './look/fx';
import { Stage } from './look/stage';
import { Weather } from './look/weather';
import { juice } from './sim/juice';
import { noInput, Sim } from './sim/game';
import { loadProfile, saveProfile, wipeProfile } from './sim/profile';
import { Sound } from './sound';
import { Ui } from './ui';

export class PaternosterApp implements App {
  readonly stage: Stage;
  readonly cam: CamRig;
  readonly profile = loadProfile(hasItem);
  readonly sim: Sim;
  readonly hero: HeroView;
  readonly weather: Weather;
  readonly ui: Ui;
  readonly sound: Sound;
  mode: Mode = 'title';
  paused = false;
  intensity = 0;
  offers: Item[] = [];
  stock: { item: Item; price: number }[] = [];
  ms = 0;
  calm = false;
  /** Replaces the player's input: tests and the playtest bot. */
  pilot: ((dt: number) => Input) | null = null;
  private t = 0;
  private busy = false;
  private floorT = 0;
  /** Staff too far off to draw. */
  private unseen = new WeakSet<Foe>();
  private lamp = 9;
  private seed: number;
  private offs: (() => void)[] = [];
  private friends = new Map<string, TenantView>();

  constructor(
    readonly shell: HTMLElement,
    canvas: HTMLCanvasElement,
    readonly signal: AbortSignal,
    opts: { seed?: number } = {},
  ) {
    this.seed = opts.seed ?? (Math.random() * 1e9) | 0;
    this.stage = new Stage(canvas);
    this.cam = new CamRig(this.stage);
    const fx = makeFx(this.stage);
    this.sim = new Sim(this.stage, this.cam, fx, this.profile);
    this.hero = new HeroView(this.stage);
    this.stage.scene.add(this.hero.object);
    this.hero.wear(this.sim.wear);
    this.weather = new Weather(this.stage);
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const calm = () => (this.calm = mq.matches);
    calm();
    mq.addEventListener('change', calm, { signal });
    juice(this);
    this.sound = new Sound(this, signal);
    this.ui = new Ui(shell, this, signal);
    const bus = this.sim.bus;
    this.offs.push(
      bus.on('equip', (e) => this.hero.wear(this.sim.wear, e.slot)),
      bus.on('use', (e) => this.used(e.prop)),
      bus.on('heroDown', (e) => e.fuses <= 0 && this.die()),
      bus.on('encounter', (e) => e.state === 'done' && e.enc.kind === 'boss' && this.openLift()),
    );
    this.land(0);
    this.stage.warm();
  }

  get reach(): number {
    return Math.min(4, this.profile.cleared + 1);
  }

  private land(floor: FloorId): void {
    const old = this.sim.land as typeof this.sim.land | undefined;
    if (old) {
      old.root.removeFromParent();
      old.dispose();
    }
    this.friends.forEach((v) => v.dispose());
    this.friends.clear();
    this.stage.lamps.clear();
    const land = buildLand(this.stage, floor, (this.seed = (this.seed * 48271 + 11) >>> 0), this.profile.tenants);
    this.stage.scene.add(land.root);
    this.mood(land.mood);
    this.floorT = 0;
    this.sim.enter(land, this.profile.turn);
    // after enter(): the rolls ask which floor this is
    if (floor === 0) this.restock();
    this.weather.set(land.mood, land.dry);
  }
  private mood(m: Mood): void {
    const w = this.stage.world;
    w.uFog.value.set(...rgb(m.fog));
    w.uFogR.value.set(m.fogNear, m.fogFar);
    w.uSky.value.set(...rgb(m.sky));
    w.uGround.value.set(...rgb(m.ground));
    w.uSun.value.set(...rgb(m.sun));
    w.uSunDir.value.set(...m.sunDir).normalize();
    w.uWet.value = m.wet;
    w.uWind.value = m.wind;
    this.lamp = m.lamp;
  }
  private restock(): void {
    const best = T.level[this.profile.turn - 1][Math.max(1, Math.min(3, this.reach)) as 1 | 2 | 3];
    this.stock = [];
    if (!this.profile.tenants.length) return;
    const n = 2 + this.profile.tenants.length;
    for (let i = 0; i < n; i++) {
      const item = this.sim.roll({ level: best, floor: Math.max(1, this.profile.cleared) });
      const g = itemDef(item.def).grade;
      this.stock.push({ item, price: Math.round((10 + item.volts * 0.7) * (g === 'oneoff' ? 3 : g === 'offbook' ? 1.8 : 1)) });
    }
  }

  start(): void {
    if (this.mode !== 'title') return;
    this.sound.unlock();
    if (!this.profile.runs) void this.go(1);
    else this.setMode('hub');
  }
  private setMode(m: Mode): void {
    this.mode = m;
    this.sim.bus.emit('mode', { mode: m });
  }
  async go(floor: FloorId): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.paused = false;
    this.sim.over = true;
    await this.fade(1, 0.32);
    if (this.signal.aborted) return;
    if (floor) this.profile.runs++;
    this.land(floor);
    this.setMode(floor ? 'floor' : 'hub');
    this.busy = false;
    await this.fade(0, 0.5);
  }
  private fade(to: number, seconds: number): Promise<void> {
    this.fadeTo = to;
    this.fadeT = seconds;
    return new Promise((r) => (this.fadeDone = r));
  }
  private fadeTo = 0;
  private fadeT = 0.3;
  private fadeDone: (() => void) | null = null;

  private openLift(): void {
    for (const p of this.sim.land.props) if (p.kind === 'lift') p.label = 'Ride on';
    this.sim.say('Lift is moving again.', 'Building');
  }
  private used(p: Prop): void {
    if (p.kind === 'lift' && this.mode === 'floor') this.finish();
    else this.ui.use(p);
  }
  private finish(): void {
    const f = this.sim.land.floor;
    this.profile.cleared = Math.max(this.profile.cleared, f);
    const key = `${this.profile.turn}-${f}`;
    this.profile.best[key] = Math.min(this.profile.best[key] ?? Infinity, Math.round(this.sim.floorTime));
    this.offers = [this.sim.roll({ min: 'offbook' }), this.sim.roll({ min: 'offbook' }), this.sim.roll({ min: 'oneoff' })];
    this.sim.over = true;
    this.sim.bus.emit('floorDone', { land: this.sim.land, seconds: this.sim.floorTime });
    saveProfile(this.profile);
    this.setMode('tally');
  }
  take(i: number): void {
    if (this.mode !== 'tally' || !this.offers[i]) return;
    this.sim.gain(this.offers[i]);
    this.offers = [];
    void this.go(0);
  }
  private die(): void {
    saveProfile(this.profile);
    const at = this.sim.land;
    setTimeout(() => !this.signal.aborted && !this.busy && this.sim.land === at && this.sim.hero.dead && this.setMode('dead'), 1500);
  }
  buy(i: number): boolean {
    const s = this.stock[i];
    if (!s) return false;
    if (this.profile.coupons < s.price) {
      this.sim.bus.emit('denied', { what: 'coupons' });
      return false;
    }
    this.profile.coupons -= s.price;
    this.stock.splice(i, 1);
    this.sim.gain(s.item);
    return true;
  }
  private get grid(): number {
    return T.level[this.profile.turn - 1][Math.max(1, Math.min(3, this.profile.cleared)) as 1 | 2 | 3] + 4;
  }
  rewireCost(item: Item): number {
    return item.volts >= this.grid ? 0 : Math.round(6 + (this.grid - item.volts) * 1.2);
  }
  rewire(item: Item): boolean {
    const c = this.rewireCost(item);
    if (!c) return false;
    if (this.profile.coupons < c) {
      this.sim.bus.emit('denied', { what: 'coupons' });
      return false;
    }
    this.profile.coupons -= c;
    item.volts = this.grid;
    this.sim.rewear();
    this.sim.bus.emit('implant', { item });
    this.sim.save();
    return true;
  }
  /** The window lost you mid-fight: hold everything until you're back. */
  away(): void {
    if (this.mode === 'floor' && !this.busy && !this.paused && !this.pilot && !this.sim.hero.dead) this.ui.open('pause');
  }
  overTheTop(): void {
    if (this.profile.cleared < 3 || this.profile.turn >= 3) return;
    this.profile.turn++;
    this.profile.cleared = 0;
    saveProfile(this.profile);
    void this.go(1);
  }
  wipe(): void {
    wipeProfile(this.profile);
    this.sim.rewear(true);
    this.hero.wear(this.sim.wear);
    this.setMode('title');
    this.land(0);
  }

  resize(w: number, h: number): void {
    this.stage.resize(w, h);
  }

  frame(raw: number): void {
    const dt = Math.min(raw, 0.05);
    this.t += dt;
    const d = this.stage.dark;
    if (d !== this.fadeTo) {
      const s = dt / this.fadeT;
      this.stage.dark = Math.abs(this.fadeTo - d) <= s ? this.fadeTo : d + Math.sign(this.fadeTo - d) * s;
    } else if (this.fadeDone) {
      const f = this.fadeDone;
      this.fadeDone = null;
      f();
    }
    const input = this.pilot ? this.pilot(dt) : this.ui.input();
    const live = (this.mode === 'hub' || this.mode === 'floor') && !this.busy;
    const still = this.paused && this.mode === 'floor';
    if (!still) this.sim.frame(dt, live && !this.paused ? input : noInput());
    this.cam.shakeOn = this.profile.settings.shake && !this.calm;
    this.stage.clear = this.profile.settings.clear;
    this.stage.world.uWobble.value = this.profile.settings.wobble && !this.calm ? 1 : 0;
    const sdt = still || this.sim.stop > 0 ? 0 : dt * this.sim.slow;
    this.draw(sdt, dt);
    this.music(dt);
    this.ui.update(dt);
    this.sound.update(dt);
  }

  /** Pose everything and draw. `sdt` is simulated time (0 while stopped), `dt` real time. */
  draw(sdt: number, dt: number): void {
    const { sim, stage, cam } = this;
    const h = sim.hero;
    const t = sim.time;
    this.floorT += dt;
    sim.land.update(sdt, t, sim);
    for (const f of sim.foes) {
      const o = f.view.object;
      // the floor is 250 m long and you can see about 20 of them
      const far = Math.abs(f.x - cam.focus.x) > 26 || Math.abs(f.z - cam.focus.z) > 26;
      if (far !== this.unseen.has(f)) {
        o.visible = !far;
        if (far) this.unseen.add(f);
        else this.unseen.delete(f);
      }
      if (far) continue;
      o.position.set(f.x, f.y, f.z);
      o.rotation.y = f.yaw;
      f.view.pose(f, sdt, t);
      if (!f.away && !f.dead) sim.fx.shadow(f.x, sim.land.heightAt(f.x, f.z), f.z, f.r * 1.15);
    }
    for (const f of sim.friends) {
      let v = this.friends.get(f.id);
      if (!v) {
        this.friends.set(f.id, (v = new TenantView(stage, f.id)));
        stage.scene.add(v.object);
      }
      v.object.position.set(f.x, f.y, f.z);
      v.object.rotation.y = f.yaw;
      v.pose(f, sdt, t);
      sim.fx.shadow(f.x, sim.land.heightAt(f.x, f.z), f.z, 0.45);
    }
    this.hero.pose(h, sdt, t);
    sim.fx.shadow(h.x, sim.land.heightAt(h.x, h.z), h.z, 0.5);
    const boss = sim.foes.find((f) => f.def.role === 'boss' && !f.dead);
    cam.lean.k = ease(cam.lean.k, boss ? 0.32 : 0, 0.6, dt);
    if (boss) {
      cam.lean.x = ease(cam.lean.x, boss.x, 0.3, dt);
      cam.lean.z = ease(cam.lean.z, boss.z, 0.3, dt);
    }
    if (this.mode === 'title') {
      // a portrait: turned to face you, clear of the sign and the buttons
      const tall = stage.width < stage.height;
      h.yaw = 0.35;
      cam.lean.x = h.x - (tall ? 0.55 : 1.5);
      cam.lean.z = h.z + (tall ? 1.1 : 0.35);
      cam.lean.k = 1;
    }
    cam.pitchGoal = this.mode === 'title' ? 0.42 : CAM.pitch;
    cam.zoomGoal = boss ? 1.18 : this.mode === 'title' ? 0.46 : this.mode === 'hub' ? 0.86 : 1;
    if (this.mode === 'title' && this.floorT <= dt) {
      cam.zoom = cam.zoomGoal;
      cam.pitch = cam.pitchGoal;
      cam.snap(cam.lean.x, h.y, cam.lean.z);
    }
    cam.update(dt, h.x, h.y, h.z, h.vx, h.vz);
    const w = stage.world;
    const low = h.hp / h.hpMax;
    // the Fitter's own lamp gutters as health runs out; slow, never a strobe
    const gut = low < 0.3 && !this.calm ? 0.82 + 0.18 * Math.sin(this.t * 7) : 1;
    const down = h.act === 'down' ? clamp(1 - h.st * 3, 0.08, 1) : 1;
    const L = this.hero.lampAt;
    w.uHead.value.set(L.x, L.y, L.z, this.lamp * sim.stat('lamp') * (0.75 + 0.25 * low) * (0.4 + 0.6 * down));
    w.uHeadCol.value.set(1.05, 0.84, 0.56).multiplyScalar(gut * down * (0.85 + 0.15 * low));
    stage.castShadows(L.x, L.z, w.uHead.value.w, (dx, dz) => sim.land.ray(L.x, L.z, dx, dz, w.uHead.value.w), this.blockers());
    sim.fx.update(sdt, t);
    this.weather.update(dt, cam.focus);
    stage.render(dt, this.t);
  }
  private blockers(): { x: number; z: number; r: number; h: number }[] {
    const h = this.sim.hero;
    const out: { x: number; z: number; r: number; h: number }[] = [];
    for (const f of this.sim.foes) if (!f.away && !f.dead) out.push(f);
    for (const p of this.sim.land.props) if (p.solid && Math.abs(p.x - h.x) < 10 && Math.abs(p.z - h.z) < 10) out.push(p);
    return out;
  }
  private music(dt: number): void {
    const s = this.sim;
    let goal = 0;
    if (this.mode === 'floor') {
      goal = 1;
      const e = s.director.live;
      const n = s.foes.filter((f) => !f.dead && f.awake).length;
      if (n) goal = Math.min(3, 1.6 + n * 0.16);
      if (e?.kind === 'arena' || e?.kind === 'horde') goal = Math.max(goal, 3);
      if (e?.kind === 'boss') goal = 4;
    }
    this.intensity = goal > this.intensity ? ease(this.intensity, goal, 0.25, dt) : ease(this.intensity, goal, 2.5, dt);
  }

  dispose(): void {
    this.offs.forEach((f) => f());
    this.ui.dispose();
    this.sound.dispose();
    this.sim.dispose();
    this.sim.land.dispose();
    this.hero.dispose();
    this.stage.dispose();
  }
}
