/** Input and interface. Owns what's open, who has the controls, and whether time stands still. */
import type { App } from '../core/app';
import type { FloorId, Input, Prop } from '../core/types';
import { Bag } from './bag';
import { Hud } from './hud';
import { Controls, type MenuAct } from './input';
import { Layers, type Layer } from './parts';
import { Pictures } from './pictures';
import { dead, lift, map, pause, settings, Shift, stall, tally, Title, type Desk } from './screens';
import { Touch } from './touch';
import { Trail } from './trail';

export class Ui {
  readonly controls: Controls;
  readonly layers: Layers;
  private pics: Pictures;
  private trail: Trail;
  private hud: Hud;
  private touch: Touch;
  private bag: Bag;
  private shift: Shift;
  private title: Title | null = null;
  private desk: Desk;
  private lastFloor: FloorId = 1;
  private shown = '';
  private deaf = 0;

  constructor(
    readonly root: HTMLElement,
    readonly app: App,
    readonly signal: AbortSignal,
  ) {
    const canvas = root.querySelector('canvas')!;
    this.controls = new Controls(app, canvas, signal);
    this.pics = new Pictures(app);
    this.trail = new Trail(app);
    this.shift = new Shift(app);
    this.hud = new Hud(app, this.controls, this.pics, this.trail, (w) => this.open(w));
    this.touch = new Touch(app, this.controls, this.pics);
    root.append(this.touch.el, this.hud.el);
    this.layers = new Layers(root, [this.hud.el, this.touch.el]);
    this.bag = new Bag(app, this.controls, this.pics, (t) => this.hud.toast(t));
    this.desk = { app, controls: this.controls, pics: this.pics, trail: this.trail, open: (id) => this.open(id), close: (id) => this.layers.close(id), toast: (t, s) => this.hud.toast(t, s) };
    this.layers.onchange = () => this.sync();
    this.layers.quiet = () => this.controls.device === 'touch';
    this.controls.onmenu = (a) => this.open(a);
    this.controls.onpanel = (a) => this.panel(a);
    this.controls.ondevice = () => this.device();
    const { bus } = app.sim;
    bus.on('mode', () => this.mode());
    bus.on('floor', (e) => {
      if (e.land.floor) this.lastFloor = e.land.floor;
    });
    bus.on('denied', (e) => {
      if (this.controls.device === 'touch' && e.what !== 'coupons') this.touch.denied(e.what);
      if (e.what === 'coupons') this.hud.toast('Not enough coupons');
    });
    bus.on('dry', () => this.touch.denied('gun'));
    root.addEventListener('pointerdown', () => this.keysOff(), { signal, capture: true });
    // a click while the panel is still arriving belongs to the fight that was going on a moment ago
    root.addEventListener('click', (e) => {
      if (performance.now() < this.deaf && (e.target as HTMLElement).closest('.pn-tally, .pn-dead')) {
        e.stopPropagation();
        e.preventDefault();
      }
    }, { signal, capture: true });
    this.device();
    this.mode();
  }

  // ─────────────── panels ───────────────

  private mode(): void {
    const { app } = this;
    this.layers.clear();
    this.title = null;
    this.root.dataset.mode = app.mode;
    this.hud.card.gone();
    if (app.mode === 'title') {
      this.title = new Title(this.desk);
      this.layers.open(this.title.layer);
    } else if (app.mode === 'tally') this.late(tally(this.desk, this.shift));
    else if (app.mode === 'dead') this.late(dead(this.desk, this.lastFloor));
    this.sync();
  }
  private late(l: Layer): void {
    this.deaf = performance.now() + 350;
    this.layers.open(l);
  }
  private open(id: 'bag' | 'bench' | 'map' | 'pause' | 'settings' | 'lift' | 'stall'): void {
    const { app, layers, desk } = this;
    const shut = id === 'bench' ? 'bag' : id;
    if (layers.has(shut)) return layers.close(shut);
    if (id === 'bag' || id === 'bench') {
      this.hud.hints.count('bag');
      layers.open(this.bag.layer(id === 'bench', () => layers.close('bag')));
    } else if (id === 'map') {
      if (app.sim.land) layers.open(map(desk));
    } else layers.open(id === 'pause' ? pause(desk) : id === 'settings' ? settings(desk) : id === 'lift' ? lift(desk) : stall(desk));
  }
  /** The app calls this when the hero uses the bench, stall, mirror or (on the landing) the lift. */
  use(p: Prop): void {
    if (p.kind === 'lift') this.open('lift');
    else if (p.kind === 'bench') this.open('bench');
    else if (p.kind === 'stall') this.open('stall');
    else if (p.kind === 'mirror') this.open('bag');
  }
  /** Keys and pad while something's open. */
  private panel(a: MenuAct): void {
    const { layers } = this;
    const t = layers.top;
    if (!t) return;
    this.root.classList.add('is-keys');
    if (a === 'up' || a === 'down' || a === 'left' || a === 'right') layers.move(a);
    else if (a === 'ok') layers.ok();
    else if (a === 'back') layers.back();
    else if (a === 'use' || a === 'prev' || a === 'next') t.act?.(a);
    else if (t.id === a) layers.close(a);
    else if (a === 'pause' && t.shuts !== false) layers.back();
  }
  private keysOff(): void {
    this.root.classList.remove('is-keys');
  }
  private device(): void {
    const d = this.controls.device;
    this.root.classList.toggle('is-touch', d === 'touch');
    this.root.dataset.device = d;
    if (d !== 'touch') this.touch.letGo();
    this.hud.hints.redraw();
  }
  private sync(): void {
    const { app, layers } = this;
    const play = app.mode === 'hub' || app.mode === 'floor';
    const up = layers.list.length > 0;
    if (play) app.paused = up;
    this.controls.setFree(play && !up);
    if (!play || up) this.touch.letGo();
    this.root.classList.toggle('is-open', up);
    this.root.classList.toggle('is-play', play && !up);
  }

  // ─────────────── every frame ───────────────

  /** One frame of input. One-shot presses are true once. */
  input(): Input {
    return this.controls.read();
  }
  update(dt: number): void {
    // the app may start or stop play without telling anyone (fades, tests)
    const s = `${this.app.mode}${this.layers.list.length}`;
    if (s !== this.shown) {
      this.shown = s;
      this.sync();
    }
    this.controls.update(dt);
    this.pics.update(dt);
    this.title?.update(dt, this.app.calm);
    this.layers.scroll(this.controls.scroll, dt);
    if (this.root.dataset.mode === 'title') return;
    this.trail.update(dt);
    if (this.controls.device === 'touch') this.touch.update();
    this.hud.update(dt);
  }
  dispose(): void {
    this.layers.list.forEach((e) => e.l.onclose?.());
    this.pics.dispose();
    this.hud.dispose();
    for (const n of [this.hud.el, this.touch.el]) n.remove();
  }
}
