/** The permit that slides in when you pick something up. It never stops play: wear it, or carry on and it files itself. */
import { Shirt } from 'lucide';
import { h } from '../../../lib/dom';
import type { App } from '../core/app';
import type { Item } from '../core/types';
import type { Controls } from './input';
import { GLYPH } from './input';
import { btn, cap, stamp, versusTag } from './parts';
import type { Pictures } from './pictures';
import { GRADE, how, SLOT, versus } from './words';

export class Card {
  readonly el = h('div', { class: 'pn-card', role: 'status', hidden: true });
  private item: Item | null = null;
  private left = 0;
  private on = false;
  private offer = false;
  private bar: HTMLElement | null = null;
  private hide = 0;

  constructor(private app: App, private c: Controls, private pics: Pictures) {
    app.sim.bus.on('gotItem', (e) => this.show(e.item));
    app.sim.bus.on('equip', (e) => e.item && e.item === this.item && this.worn());
  }
  show(item: Item): void {
    const { sim } = this.app;
    const d = sim.wear.defOf(item);
    const now = d.slot === 'device' ? (sim.profile.devices.includes(null) ? null : sim.wear.device(0)) : sim.wear.item(d.slot);
    const v = versus(item, now === item ? null : now);
    this.item = item;
    this.offer = !!now && now !== item;
    this.left = this.offer ? 7 : 4;
    this.bar = h('span', { class: 'pn-card-bar', 'aria-hidden': 'true' });
    const what = d.trait?.text ?? how(d);
    this.el.className = `pn-card is-${d.grade}`;
    this.el.replaceChildren(
      h('div', { class: 'pn-card-pic' }, this.pics.of(d.id)),
      h('div', { class: 'pn-card-main' },
        h('span', { class: 'pn-no' }, `${GRADE[d.grade]} · ${SLOT[d.slot].name}`),
        h('strong', { class: 'pn-card-name' }, d.name),
        h('span', { class: 'pn-card-volts' }, h('b', {}, `${item.volts} V`), this.offer ? versusTag(v) : null),
        h('span', { class: 'pn-card-what' }, what)),
      this.offer
        ? btn('Wear it', () => this.app.sim.equip(item.uid), { kind: 'primary', icon: Shirt, class: 'pn-card-go', hint: this.c.device === 'touch' ? null : cap(GLYPH.use[this.c.device]) })
        : h('span', { class: 'pn-card-go is-done' }, stamp('Fitted')),
      this.bar,
    );
    clearTimeout(this.hide);
    this.el.hidden = false;
    void this.el.offsetWidth;
    this.el.classList.add('is-in');
    this.on = true;
  }
  private worn(): void {
    if (!this.on || !this.offer) return;
    this.offer = false;
    this.left = 1.4;
    this.el.querySelector('.pn-card-go')?.replaceWith(h('span', { class: 'pn-card-go is-done' }, stamp('Fitted')));
    this.el.querySelector('.pn-vs')?.remove();
  }
  gone(): void {
    if (!this.on) return;
    this.on = false;
    this.el.classList.remove('is-in');
    this.hide = window.setTimeout(() => (this.el.hidden = true), 200);
  }
  update(dt: number): void {
    if (!this.on) return;
    const o = this.app.sim.offer;
    if (this.offer) {
      if (!o || o.item !== this.item) return this.gone();
      this.left = o.t;
    } else if (!this.app.paused && (this.left -= dt) <= 0) return this.gone();
    this.bar!.style.transform = `scaleX(${this.offer ? Math.max(0, this.left / 7).toFixed(3) : 0})`;
  }
}
