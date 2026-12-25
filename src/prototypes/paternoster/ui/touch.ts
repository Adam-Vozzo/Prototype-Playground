/** Thumbs. A stick that appears wherever the left thumb lands, and named buttons under the right one. */
import { ChevronsRight, Crosshair, Hammer, Hand, Shirt, Soup } from 'lucide';
import { h } from '../../../lib/dom';
import type { IconNode } from '../../../lib/icon';
import type { App } from '../core/app';
import type { Act, Controls } from './input';
import { Cell, ic } from './parts';
import type { Pictures } from './pictures';
import { short } from './words';

const REACH = 46;

interface Thumb {
  el: HTMLButtonElement;
  sweep: Cell<number>;
  text: Cell<string>;
  say(t: string): void;
}

export class Touch {
  readonly el: HTMLElement;
  private nub = h('span', { class: 'pn-nub' });
  private stick = h('div', { class: 'pn-stick', 'aria-hidden': 'true' }, this.nub);
  private zone = h('div', { class: 'pn-walk' }, h('div', { class: 'pn-walk-hint', 'aria-hidden': 'true' }), this.stick);
  private pad = h('div', { class: 'pn-thumbs', role: 'group', 'aria-label': 'Actions' });
  private t: Record<'tool' | 'gun' | 'dodge' | 'soup' | 'd0' | 'd1' | 'd2', Thumb>;
  private use: HTMLButtonElement;
  private useText = h('span', {});
  private useCell = new Cell<string>((v) => {
    this.use.hidden = !v;
    if (v) this.useText.textContent = v;
  });
  private wear: HTMLButtonElement;
  private wearCell = new Cell<boolean>((v) => (this.wear.hidden = !v));
  private devices = [0, 1, 2].map((i) => new Cell<string>((id) => this.gadget(i, id)));
  private id = -1;
  private ox = 0;
  private oy = 0;

  constructor(private app: App, private c: Controls, private pics: Pictures) {
    const make = (a: Act, label: string, glyph: IconNode | null): Thumb => {
      const text = h('span', { class: 'pn-thumb-text' }, label);
      const sweep = h('span', { class: 'pn-sweep', 'aria-hidden': 'true' });
      const el = h('button', { type: 'button', class: `pn-thumb pn-thumb-${a}` }, sweep, glyph ? ic(glyph, a === 'tool' ? 26 : 20) : null, text);
      this.bind(el, a);
      this.pad.append(el);
      let timer = 0;
      return {
        el,
        sweep: new Cell((v) => {
          el.style.setProperty('--cd', String(v));
          el.classList.toggle('is-cooling', v > 0);
        }),
        text: new Cell((v) => (text.textContent = v)),
        say: () => {
          el.classList.remove('is-no');
          void el.offsetWidth;
          el.classList.add('is-no');
          clearTimeout(timer);
          timer = window.setTimeout(() => el.classList.remove('is-no'), 420);
        },
      };
    };
    this.t = {
      tool: make('tool', 'Hit', Hammer),
      gun: make('gun', 'Shoot', Crosshair),
      dodge: make('dodge', 'Dodge', ChevronsRight),
      soup: make('soup', 'Soup', Soup),
      d0: make('d0', '', null),
      d1: make('d1', '', null),
      d2: make('d2', '', null),
    };
    this.use = h('button', { type: 'button', class: 'pn-thumb-use pn-thumb-prop', hidden: true }, ic(Hand, 20), this.useText);
    this.bind(this.use, 'use');
    // its own button, so standing by a chest never gets in the way of wearing something
    this.wear = h('button', { type: 'button', class: 'pn-thumb-use pn-thumb-wear', hidden: true }, ic(Shirt, 20), h('span', {}, 'Wear it'));
    const wear = () => app.sim.offer && app.sim.equip(app.sim.offer.item.uid);
    // pointerdown, because a second finger's tap never becomes a click while the first is on the stick
    this.wear.addEventListener('pointerdown', (e) => (e.preventDefault(), wear()));
    this.wear.addEventListener('click', (e) => e.detail === 0 && wear());
    this.pad.append(h('div', { class: 'pn-thumb-uses' }, this.use, this.wear));
    this.el = h('div', { class: 'pn-touch' }, this.zone, this.pad);
    this.walk();
  }

  private bind(el: HTMLElement, a: Act): void {
    const id = `t${a}`;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.classList.add('is-down');
      this.c.press(id, a);
    });
    const up = () => {
      el.classList.remove('is-down');
      this.c.release(id);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    // a switch or a screen reader clicks without a pointer
    el.addEventListener('click', (e) => {
      if (e.detail !== 0) return;
      this.c.press(id, a);
      this.c.release(id);
    });
  }

  private walk(): void {
    const { zone, stick, nub, c } = this;
    const place = () => {
      const r = this.el.getBoundingClientRect();
      stick.style.transform = `translate(${this.ox - r.left}px, ${this.oy - r.top}px)`;
    };
    zone.addEventListener('pointerdown', (e) => {
      if (this.id !== -1) return;
      e.preventDefault();
      this.id = e.pointerId;
      zone.setPointerCapture(e.pointerId);
      this.ox = e.clientX;
      this.oy = e.clientY;
      place();
      nub.style.transform = '';
      this.el.classList.add('is-walking');
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.id) return;
      let dx = e.clientX - this.ox;
      let dy = e.clientY - this.oy;
      const d = Math.hypot(dx, dy);
      if (d > REACH * 1.5) {
        // the stick follows a thumb that has wandered off
        const k = 1 - (REACH * 1.5) / d;
        this.ox += dx * k;
        this.oy += dy * k;
        dx = e.clientX - this.ox;
        dy = e.clientY - this.oy;
        place();
      }
      const m = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, m / REACH);
      const push = k < 0.18 ? 0 : (k - 0.18) / 0.62;
      c.stick.x = (dx / m) * Math.min(1, push);
      c.stick.z = (dy / m) * Math.min(1, push);
      nub.style.transform = `translate(${(dx / m) * k * REACH}px, ${(dy / m) * k * REACH}px)`;
    });
    const stop = (e: PointerEvent) => e.pointerId === this.id && this.letGo();
    zone.addEventListener('pointerup', stop);
    zone.addEventListener('pointercancel', stop);
    zone.addEventListener('lostpointercapture', stop);
    zone.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  letGo(): void {
    this.id = -1;
    this.c.stick.x = this.c.stick.z = 0;
    this.el.classList.remove('is-walking');
    for (const b of this.pad.querySelectorAll('.is-down')) b.classList.remove('is-down');
  }

  private gadget(i: number, id: string): void {
    const t = this.t[`d${i}` as 'd0'];
    t.el.hidden = !id;
    t.el.querySelector('.pn-pic')?.remove();
    if (!id) return;
    const d = this.app.sim.wear.defOf(this.app.sim.wear.device(i)!);
    t.el.querySelector('.pn-sweep')!.after(this.pics.of(id, 36));
    t.text.set(short(d.name, 8));
    t.el.setAttribute('aria-label', d.name);
  }
  denied(what: 'soup' | 'device' | 'dodge' | 'gun'): void {
    this.t[what === 'device' ? (`d${this.c.lastDevice}` as 'd0') : what].say('');
  }

  update(): void {
    const { sim } = this.app;
    const q = sim.hero;
    const cd = (left: number, max: number) => (left > 0.02 ? Math.min(1, Math.round((left / max) * 90) / 90) : 0);
    const { t } = this;
    t.soup.sweep.set(cd(q.soupCd, q.soupMax));
    t.soup.text.set(q.soupCd > 0.02 ? `${Math.ceil(q.soupCd)} s` : 'Soup');
    const stored = sim.wear.legs.charges ?? 1;
    t.dodge.sweep.set(q.charges < stored ? cd(q.dodgeCd, q.dodgeMax) * (q.charges > 0 ? 0.5 : 1) : 0);
    t.dodge.text.set(stored > 1 ? `Dodge ${q.charges}` : 'Dodge');
    t.gun.text.set(q.ammo < (sim.wear.gun.cost ?? 1) ? 'Empty' : `Shoot ${q.ammo}`);
    t.gun.sweep.set(q.ammo < (sim.wear.gun.cost ?? 1) ? 1 : 0);
    for (let i = 0; i < 3; i++) {
      this.devices[i].set(sim.wear.device(i)?.def ?? '');
      t[`d${i}` as 'd0'].sweep.set(cd(q.deviceCd[i], q.deviceMax[i]));
    }
    this.useCell.set(sim.near ? (sim.near.label ?? 'Use') : '');
    this.wearCell.set(!!sim.offer);
  }
}
