/** One short lesson at a time, when it's useful, and never again once you've done it. */
import { Check } from 'lucide';
import { h } from '../../../lib/dom';
import type { App } from '../core/app';
import { GLYPH, type Act, type Controls } from './input';
import { cap, ic } from './parts';
import type { Trail } from './trail';

interface Hint {
  id: string;
  key: Act | 'move';
  /** Said after the key: "J to hit". On touch the button's own name is the key. */
  text: string;
  touch?: string;
  when(): boolean;
  done(): boolean;
}

export class Hints {
  readonly el = h('div', { class: 'pn-hint', role: 'status' });
  private n: Record<string, number> = {};
  private now: Hint | null = null;
  private t = 0;
  private rest = 1;
  private ticked = 0;
  private from: { x: number; z: number } | null = null;
  private list: Hint[];

  constructor(private app: App, private c: Controls, _trail: Trail) {
    const { sim, profile } = app;
    const { bus } = sim;
    const count = (k: string) => (this.n[k] = (this.n[k] ?? 0) + 1);
    const got = (k: string, n = 1) => () => (this.n[k] ?? 0) >= n;
    bus.on('swing', () => count('swing'));
    bus.on('shoot', () => count('shoot'));
    bus.on('dodge', () => count('dodge'));
    bus.on('soup', () => count('soup'));
    bus.on('device', () => count('device'));
    bus.on('wave', () => count('wave'));
    bus.on('implant', () => count('implant'));
    bus.on('heroHurt', () => count('hurt'));
    bus.on('floor', () => (this.from = null));
    const hero = sim.hero;
    const near = (r: number) => sim.foes.some((f) => !f.dead && !f.away && (f.x - hero.x) ** 2 + (f.z - hero.z) ** 2 < r * r);
    const quiet = () => !sim.foes.some((f) => !f.dead && f.awake);
    const crate = () => sim.land.props.some((p) => p.hp > 0 && !p.used && (p.x - hero.x) ** 2 + (p.z - hero.z) ** 2 < 16);
    this.list = [
      { id: 'move', key: 'move', text: 'to walk', touch: 'Slide your left thumb to walk', when: () => true, done: () => !!this.from && Math.hypot(hero.x - this.from.x, hero.z - this.from.z) > 2.5 },
      { id: 'hit', key: 'tool', text: 'to hit. Hold it to keep swinging', touch: 'Hold Hit to keep swinging', when: () => app.mode === 'floor' && (near(8) || crate()), done: got('swing', 3) },
      { id: 'dodge', key: 'dodge', text: 'to dodge what’s marked on the floor', touch: 'Dodge what’s marked on the floor', when: () => got('swing', 3)() && (sim.foes.some((f) => f.tell > 0.2 && !f.dead) || got('hurt')()), done: got('dodge') },
      { id: 'soup', key: 'soup', text: 'for soup. It heals, then needs a while', touch: 'Soup heals, then needs a while', when: () => hero.hp < hero.hpMax * 0.6 && hero.soupCd <= 0, done: got('soup') },
      { id: 'shoot', key: 'gun', text: 'to shoot. Hitting things finds you ammo', touch: 'Shoot from a distance. Hitting finds ammo', when: () => got('swing', 6)() && near(12), done: got('shoot', 2) },
      { id: 'device', key: 'd0', text: 'to use your gadget', touch: 'Your gadget has its own button', when: () => profile.devices[0] !== null && near(6), done: got('device') },
      { id: 'bag', key: 'bag', text: 'to look in your bag', touch: 'Tap Bag to see what you’ve found', when: () => quiet() && !sim.offer && profile.bag.filter((i) => i.isNew && !sim.wear.isWorn(i.uid)).length >= 2, done: got('bag') },
      { id: 'solder', key: 'bag', text: 'to spend solder on an implant', touch: 'You have solder. Spend it in the Bag', when: () => quiet() && !sim.offer && profile.solder > 0 && got('bag')() && profile.bag.some((i) => sim.wear.isWorn(i.uid) && i.sockets.length > 0), done: got('implant') },
      { id: 'wave', key: 'wave', text: 'to wave', when: () => app.mode === 'hub' && c.device !== 'touch' && sim.friends.some((f) => (f.x - hero.x) ** 2 + (f.z - hero.z) ** 2 < 9), done: got('wave') },
    ];
  }
  /** The bag was opened. */
  count(k: string): void {
    this.n[k] = (this.n[k] ?? 0) + 1;
  }
  /** Prompts change when the hands change from keys to a pad. */
  redraw(): void {
    if (this.now && !this.ticked) this.draw(this.now);
  }
  private draw(x: Hint): void {
    const d = this.c.device;
    this.el.replaceChildren(...(d === 'touch' ? [h('span', {}, x.touch ?? x.text)] : [cap(x.id === 'hit' && d === 'keys' ? 'Click or J' : x.id === 'shoot' && d === 'keys' ? 'Right-click or K' : GLYPH[x.key][d]), h('span', {}, x.text)]));
  }
  private drop(rest: number): void {
    this.now = null;
    this.ticked = 0;
    this.rest = rest;
    this.el.classList.remove('is-in', 'is-done');
  }
  update(dt: number): void {
    const { app } = this;
    const { told } = app.profile;
    const playing = (app.mode === 'floor' || app.mode === 'hub') && !app.paused;
    if (!playing) {
      this.el.classList.toggle('is-in', false);
      if (this.now) this.now = null;
      return;
    }
    this.from ??= { x: app.sim.hero.x, z: app.sim.hero.z };
    if (this.now) {
      this.t += dt;
      if (this.ticked) {
        if ((this.ticked -= dt) <= 0) this.drop(1.6);
      } else if (this.now.done() && this.t > 0.7) {
        told.push(this.now.id);
        this.ticked = 0.8;
        this.el.classList.add('is-done');
        this.el.prepend(ic(Check, 16));
      } else if (this.t > 14) this.drop(20);
      else if (this.t > 3 && !this.now.when()) this.drop(2);
      return;
    }
    if ((this.rest -= dt) > 0) return;
    for (const x of this.list) {
      if (told.includes(x.id)) continue;
      // learnt it alone: no need to say
      if (x.done()) {
        told.push(x.id);
        continue;
      }
      if (!x.when()) continue;
      if (x.id === 'move') this.from = { x: app.sim.hero.x, z: app.sim.hero.z };
      this.now = x;
      this.t = 0;
      this.draw(x);
      this.el.classList.remove('is-done');
      this.el.classList.add('is-in');
      return;
    }
    this.rest = 0.4;
  }
}
