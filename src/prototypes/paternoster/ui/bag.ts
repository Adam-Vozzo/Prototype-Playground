/** The bag and the bench: what's on the Fitter, what else would fit, and what's sewn into it. */
import { ArrowUp, ChevronDown, Plug, Recycle, Shirt, Sparkles, Undo2, X, Zap } from 'lucide';
import { h } from '../../../lib/dom';
import type { App } from '../core/app';
import type { Item, Slot, Socket } from '../core/types';
import { BARE, implantDef, itemDef } from '../kit/registry';
import { scrapValue, solderFor, solderIn } from '../sim/loot';
import type { WornSlot } from '../sim/profile';
import { GLYPH, type Controls } from './input';
import { btn, cap, form, ic, redraw, stamp, versusTag, type Layer } from './parts';
import type { Pictures } from './pictures';
import { GRADE, how, modLines, plural, ROMAN, SLOT, versus } from './words';

const heavy = (id: string): boolean => !!implantDef(id)?.heavy;
const WIDE = '(min-width: 920px) and (min-height: 520px)';
const ORDER: { slot: Slot; i: number }[] = [
  { slot: 'head', i: 0 }, { slot: 'back', i: 0 }, { slot: 'tool', i: 0 }, { slot: 'gun', i: 0 }, { slot: 'legs', i: 0 }, { slot: 'arm', i: 0 },
  { slot: 'device', i: 0 }, { slot: 'device', i: 1 }, { slot: 'device', i: 2 },
];

export class Bag {
  private slot: Slot = 'tool';
  private index = 0;
  private sel: number | null = null;
  /** Which implant socket is unfolded, and the choice being read. */
  private socket = -1;
  private choice: Record<string, string> = {};
  private sheet = false;
  private bench = false;
  private pending: { item: Item; coupons: number; solder: number; timer: number } | null = null;
  private note = '';
  private noteTimer = 0;
  private wide = matchMedia(WIDE);

  private figure = h('div', { class: 'pn-fig' });
  private listBox = h('div', { class: 'pn-list' });
  private detail = h('div', { class: 'pn-detail' });
  private purse = h('div', { class: 'pn-purse' });
  private bar = h('div', { class: 'pn-bagbar', role: 'status' });
  private glass = h('canvas', { class: 'pn-mirror', role: 'img', 'aria-label': 'You, wearing all of this. Drag to turn.' });
  private slots = h('div', { class: 'pn-slots' });
  private facts = h('dl', { class: 'pn-facts' });
  private el: HTMLElement | null = null;

  constructor(private app: App, private c: Controls, private pics: Pictures, private say: (t: string) => void) {
    this.figure.append(this.slots, this.facts);
    let from = 0;
    this.glass.addEventListener('pointerdown', (e) => {
      from = e.clientX;
      this.glass.setPointerCapture(e.pointerId);
    });
    this.glass.addEventListener('pointermove', (e) => {
      if (!this.glass.hasPointerCapture(e.pointerId)) return;
      this.pics.yaw += (e.clientX - from) * 0.012;
      from = e.clientX;
    });
  }

  layer(bench: boolean, close: () => void): Layer {
    this.bench = bench;
    this.sheet = false;
    this.socket = -1;
    this.note = '';
    // start where there's something new
    const fresh = this.items().find((i) => i.isNew && !this.app.sim.wear.isWorn(i.uid));
    if (fresh) {
      this.slot = itemDef(fresh.def).slot;
      this.index = 0;
    }
    this.pick();
    const el = form({ no: bench ? 'BN-7' : 'KT-3', title: bench ? 'The bench' : 'Bag', class: 'pn-bag', onclose: close, side: this.purse, body: [this.figure, this.listBox, this.detail], foot: [this.bar] });
    el.classList.toggle('is-bench', bench);
    this.el = el;
    this.draw();
    const size = () => this.mirror();
    const ro = new ResizeObserver(size);
    ro.observe(this.figure);
    this.wide.addEventListener('change', this.redo);
    return {
      id: 'bag', el,
      first: () => el.querySelector<HTMLElement>('.pn-slot[aria-pressed="true"]'),
      back: () => {
        if (!this.sheet || this.wide.matches) return false;
        this.fold();
        return true;
      },
      act: (a) => {
        if (a === 'use') this.wear();
        else this.step(a === 'next' ? 1 : -1);
      },
      onclose: () => {
        this.commit();
        clearTimeout(this.noteTimer);
        ro.disconnect();
        this.wide.removeEventListener('change', this.redo);
        this.pics.look(null);
      },
    };
  }
  private redo = (): void => {
    this.sheet = false;
    this.draw();
  };
  private lastSize = '';
  private mirror(): void {
    const r = this.glass.getBoundingClientRect();
    const key = `${Math.round(r.width)}x${Math.round(r.height)}`;
    if (!r.width || !this.glass.isConnected) return;
    if (key === this.lastSize && this.glass.width > 40) return;
    this.lastSize = key;
    this.pics.look(this.glass, r.width, r.height);
  }

  // ─────────────── what there is ───────────────

  private items(): Item[] {
    return this.app.profile.bag.filter((i) => i !== this.pending?.item);
  }
  private worn(slot = this.slot, i = this.index): Item | null {
    return slot === 'device' ? this.app.sim.wear.device(i) : this.app.sim.wear.item(slot);
  }
  private rack(slot = this.slot): Item[] {
    const on = this.worn(slot)?.uid;
    return this.items().filter((i) => itemDef(i.def).slot === slot).sort((a, b) => +(b.uid === on) - +(a.uid === on) || b.volts - a.volts);
  }
  private get item(): Item | null {
    return this.items().find((i) => i.uid === this.sel) ?? null;
  }
  private get solder(): number {
    return this.app.profile.solder + (this.pending?.solder ?? 0);
  }
  private get coupons(): number {
    return this.app.profile.coupons + (this.pending?.coupons ?? 0);
  }
  /** Look at the new thing first, then at what's on. */
  private pick(): void {
    const r = this.rack();
    const w = this.worn();
    this.sel = (r.find((i) => i.isNew && i !== w) ?? w ?? r[0])?.uid ?? null;
    this.socket = this.firstOpen();
  }
  private firstOpen(): number {
    const it = this.item;
    if (!it || !this.solder) return -1;
    return it.sockets.findIndex((s) => !s.pick);
  }

  // ─────────────── drawing ───────────────

  private draw(): void {
    this.drawPurse();
    this.drawFigure();
    this.drawList();
    this.drawDetail();
    this.drawBar();
    this.el?.classList.toggle('is-sheet', this.sheet && !this.wide.matches);
  }
  private drawPurse(): void {
    const p = this.app.profile;
    this.purse.replaceChildren(h('span', { class: 'pn-purse-grade' }, h('b', {}, String(p.grade)), ' grade'), h('span', {}, h('b', {}, String(this.solder)), ' solder'), h('span', {}, h('b', {}, String(this.coupons)), ' coupons'));
  }
  private drawFigure(): void {
    const { wear } = this.app.sim;
    const kids = ORDER.map(({ slot, i }) => {
      const it = this.worn(slot, i);
      const bare = !it && slot in BARE ? BARE[slot as keyof typeof BARE] : null;
      const on = slot === this.slot && (slot !== 'device' || i === this.index);
      const fresh = this.items().some((q) => q.isNew && itemDef(q.def).slot === slot && !wear.isWorn(q.uid));
      const name = slot === 'device' ? `Gadget ${i + 1}` : SLOT[slot].name;
      const what = it ? itemDef(it.def).name : bare ? itemDef(bare).name : 'empty';
      return h(
        'button',
        {
          type: 'button', class: `pn-slot pn-slot-${slot}${slot === 'device' ? i : ''}`, 'aria-pressed': String(on), 'data-k': `slot-${slot}${i}`, 'aria-label': `${name}: ${what}${it ? `, ${it.volts} volts` : ''}${fresh ? ', something new' : ''}`,
          onclick: () => this.open(slot, i),
        },
        h('span', { class: 'pn-slot-pic' }, it || bare ? this.pics.of(it?.def ?? bare!, 48) : ic(SLOT[slot].icon, 20), fresh && (slot !== 'device' || i === 0) ? h('i', { class: 'pn-dot' }) : null),
        h('span', { class: 'pn-slot-name' }, name),
      );
    });
    redraw(this.slots, this.glass, ...kids);
    const { hero } = this.app.sim;
    const fact = (k: string, v: string) => h('div', {}, h('dt', {}, k), h('dd', {}, v));
    this.facts.replaceChildren(fact('All told', `${wear.total} V`), fact('Health', String(Math.round(hero.hpMax))), fact('Hit', String(Math.round(this.app.sim.base('tool')))), fact('Shot', String(Math.round(this.app.sim.base('gun') * wear.gun.dmg))), fact('Soup', `${Math.round(hero.soupMax)} s`));
    this.mirror();
  }
  private drawList(): void {
    const s = SLOT[this.slot];
    const r = this.rack();
    const on = this.worn();
    const cells = r.map((it) => {
      const d = itemDef(it.def);
      const worn = this.app.sim.wear.isWorn(it.uid);
      const v = versus(it, on);
      return h(
        'button',
        {
          type: 'button', class: `pn-item is-${d.grade}`, 'aria-pressed': String(it.uid === this.sel), 'data-k': `item-${it.uid}`, 'data-uid': it.uid,
          'aria-label': `${d.name}, ${GRADE[d.grade]}, ${it.volts} volts, ${worn ? 'worn now' : v.text}${it.isNew ? ', new' : ''}`,
          onclick: () => this.choose(it.uid, true),
          onfocus: () => this.wide.matches && this.c.device !== 'touch' && this.root()?.classList.contains('is-keys') && this.sel !== it.uid && this.choose(it.uid, false),
        },
        h('span', { class: 'pn-item-pic' }, this.pics.of(d.id), worn ? h('span', { class: 'pn-tag is-worn' }, 'Worn') : it.isNew ? h('span', { class: 'pn-tag is-new' }, 'New') : null),
        h('span', { class: 'pn-item-volts' }, h('b', {}, `${it.volts} V`), worn ? null : versusTag(v, true)),
        h('span', { class: 'pn-item-name' }, d.name),
      );
    });
    redraw(
      this.listBox,
      h('div', { class: 'pn-list-head' },
        h('div', {}, h('h3', {}, this.slot === 'device' ? `Gadget ${this.index + 1}` : s.plural), h('p', {}, s.verb)),
        btn('Wear the strongest', () => this.strongest(), { icon: Sparkles, k: 'best', class: 'pn-best', disabled: !this.better().length })),
      cells.length
        ? h('div', { class: 'pn-items', role: 'group', 'aria-label': s.plural }, ...cells)
        : h('div', { class: 'pn-none' }, ic(s.icon, 24), h('p', {}, 'Nothing here fits this yet.'), h('p', {}, 'Chests, crates and promoted staff all carry kit.')),
    );
  }

  private drawDetail(): void {
    const it = this.item;
    const slot = this.slot;
    const { sim } = this.app;
    if (!it) {
      const d = slot in BARE ? itemDef(BARE[slot as keyof typeof BARE]) : null;
      redraw(
        this.detail,
        h('div', { class: 'pn-detail-in' },
          d
            ? h('div', { class: 'pn-detail-top' }, h('div', { class: 'pn-detail-pic' }, this.pics.of(d.id, 96)), h('div', {}, h('span', { class: 'pn-no' }, 'Your own'), h('h3', {}, d.name), h('p', { class: 'pn-blurb' }, d.blurb)))
            : h('p', { class: 'pn-blurb' }, 'Nothing to look at yet.'),
          d ? h('p', { class: 'pn-how' }, how(d)) : null),
      );
      return;
    }
    const d = itemDef(it.def);
    const on = this.worn();
    const worn = sim.wear.isWorn(it.uid);
    const here = on === it;
    const v = versus(it, on);
    const mods = modLines(d.mods, d.trait?.mods);
    const od = on ? itemDef(on.def) : null;
    const place = slot === 'device' ? ` in ${this.index + 1}` : '';
    const cost = this.bench ? this.app.rewireCost(it) : 0;
    const key = this.c.device === 'touch' ? null : cap(GLYPH.use[this.c.device]);
    redraw(
      this.detail,
      h('div', { class: 'pn-detail-in' },
        h('div', { class: 'pn-detail-top' },
          h('div', { class: `pn-detail-pic is-${d.grade}` }, this.pics.of(d.id, 96)),
          h('div', {}, h('span', { class: `pn-grade-name is-${d.grade}` }, GRADE[d.grade]), h('h3', {}, d.name), h('p', { class: 'pn-detail-volts' }, h('b', {}, `${it.volts} V`), here ? stamp('Worn') : on ? versusTag(v) : null)),
          h('button', { type: 'button', class: 'pn-x pn-fold', 'aria-label': 'Close details', 'data-k': 'fold', onclick: () => this.fold() }, ic(X, 20))),
        d.trait ? h('p', { class: 'pn-trait' }, d.trait.text) : null,
        h('p', { class: 'pn-how' }, how(d)),
        mods.length ? h('ul', { class: 'pn-mods' }, ...mods.map((m) => h('li', { class: m.good ? 'is-up' : 'is-down' }, m.text))) : null,
        on && od && !here
          ? h('div', { class: 'pn-against' }, h('span', { class: 'pn-no' }, 'What you have on'), h('div', { class: 'pn-against-row' }, this.pics.of(od.id, 48), h('div', {}, h('b', {}, `${od.name}, ${on.volts} V`), h('p', {}, od.trait?.text ?? how(od)))))
          : null,
        ...it.sockets.map((s, i) => this.drawSocket(it, s, i)),
        h('p', { class: 'pn-blurb' }, d.blurb)),
      h('div', { class: 'pn-detail-foot' },
        here
          ? btn('Take off', () => this.takeOff(), { k: 'wear', icon: Undo2 })
          : btn(worn ? `Move to${place.slice(3)}` : `Wear it${place}`, () => this.wear(), { kind: 'primary', k: 'wear', icon: Shirt, hint: key }),
        this.bench && cost ? btn(this.coupons < cost ? `Rewire: ${cost - this.coupons} coupons short` : `Rewire · ${plural(cost, 'coupon')}`, () => this.rewire(it), { k: 'rewire', icon: Zap, disabled: this.coupons < cost }) : null,
        worn ? null : btn(`Scrap · ${scrapValue(it)}`, () => this.scrap(it), { k: 'scrap', icon: Recycle, label: `Scrap for ${plural(scrapValue(it), 'coupon')}` })),
    );
  }

  private drawSocket(it: Item, s: Socket, i: number): HTMLElement {
    const open = this.socket === i;
    const id = s.pick ?? this.choice[`${it.uid}.${i}`] ?? s.choices[0];
    const im = implantDef(id);
    const box = `pn-sock-${it.uid}-${i}`;
    const cost = s.tier < 3 ? solderFor(s.tier, heavy(id)) : 0;
    const back = s.pick ? solderIn({ ...it, sockets: [s] }, heavy) : 0;
    const short = cost - this.solder;
    return h(
      'div', { class: `pn-sock${open ? ' is-open' : ''}${s.pick ? ' is-full' : ''}` },
      h('button', { type: 'button', class: 'pn-sock-head', 'aria-expanded': String(open), 'aria-controls': box, 'data-k': `sock-${i}`, onclick: () => this.unfold(i) },
        ic(Plug, 18),
        h('span', {}, s.pick ? h('b', {}, `${im?.name ?? s.pick} ${ROMAN[s.tier]}`) : h('b', {}, 'Empty socket'), s.pick ? (im?.text(s.tier) ?? '') : `Choose one of ${s.choices.length} implants`),
        ic(ChevronDown, 18)),
      h('div', { class: 'pn-fold-box', id: box, inert: !open },
        h('div', {}, h('div', { class: 'pn-sock-in' },
          s.pick
            ? null
            : h('div', { class: 'pn-seg', role: 'radiogroup', 'aria-label': 'Implant' }, ...s.choices.map((c) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(c === id), 'data-k': `ch-${i}-${c}`, onclick: () => ((this.choice[`${it.uid}.${i}`] = c), this.drawDetail()) }, implantDef(c)?.name ?? c))),
          h('ol', { class: 'pn-tiers' }, ...[1, 2, 3].map((t) => h('li', { class: t <= s.tier ? 'is-on' : t === s.tier + 1 ? 'is-next' : '' },
            h('b', { 'aria-label': `Tier ${t}` }, ROMAN[t]), h('span', {}, im?.text(t) ?? ''), h('em', {}, t <= s.tier ? 'Sewn in' : `${solderFor(t - 1, heavy(id))} solder`)))),
          im?.heavy ? h('p', { class: 'pn-fine' }, 'Heavy: each tier takes one more solder.') : null,
          h('div', { class: 'pn-row' },
            s.tier < 3
              ? btn(short > 0 ? `${s.pick ? `Raise to ${ROMAN[s.tier + 1]}` : 'Sew in'}: ${short} solder short` : s.pick ? `Raise to ${ROMAN[s.tier + 1]} · ${cost} solder` : `Sew in · ${cost} solder`, () => this.sew(it, i, id), { k: `sew-${i}`, icon: s.pick ? ArrowUp : Plug, disabled: short > 0 })
              : h('p', { class: 'pn-fine' }, 'As good as it gets.'),
            s.pick ? btn(`Take out · ${back} back`, () => this.unsew(it, i), { k: `unsew-${i}`, icon: Undo2, label: `Take out and get ${back} solder back` }) : null),
          short > 0 ? h('p', { class: 'pn-fine' }, 'Every grade gives you one solder. Scrapping gives back what you’ve used.') : null)),
      ),
    );
  }
  private drawBar(): void {
    const p = this.pending;
    const held = this.bar.contains(document.activeElement);
    redraw(
      this.bar,
      p ? h('span', {}, `Scrapped ${itemDef(p.item.def).name}: ${plural(p.coupons, 'coupon')}${p.solder ? `, ${p.solder} solder back` : ''}.`) : h('span', {}, this.note),
      p ? btn('Undo', () => this.undo(), { k: 'undo', icon: Undo2 }) : null,
    );
    this.bar.classList.toggle('is-on', !!p || !!this.note);
    // Undo has run out from under the keyboard: back to the rack
    if (held && !p) this.toRack();
  }
  private toRack(): void {
    (this.listBox.querySelector<HTMLElement>('.pn-item[aria-pressed="true"]') ?? this.slots.querySelector<HTMLElement>('[aria-pressed="true"]'))?.focus({ preventScroll: true });
  }
  private tell(t: string): void {
    this.note = t;
    clearTimeout(this.noteTimer);
    this.noteTimer = window.setTimeout(() => {
      this.note = '';
      this.drawBar();
    }, 3200);
    this.drawBar();
  }
  private root(): HTMLElement | null {
    return this.el?.parentElement ?? null;
  }

  // ─────────────── doing ───────────────

  private open(slot: Slot, i: number): void {
    this.slot = slot;
    this.index = i;
    this.sheet = false;
    this.pick();
    this.draw();
    this.listBox.scrollTop = 0;
  }
  private step(n: number): void {
    const at = ORDER.findIndex((o) => o.slot === this.slot && (o.slot !== 'device' || o.i === this.index));
    const o = ORDER[(at + n + ORDER.length) % ORDER.length];
    this.open(o.slot, o.i);
    this.slots.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }
  private choose(uid: number, press: boolean): void {
    this.sel = uid;
    const it = this.item;
    const fresh = !!it?.isNew;
    if (it) it.isNew = false;
    this.socket = this.firstOpen();
    this.detail.scrollTop = 0;
    if (press && !this.wide.matches) this.sheet = true;
    for (const b of this.listBox.querySelectorAll<HTMLElement>('.pn-item')) {
      const mine = b.dataset.uid === String(uid);
      b.setAttribute('aria-pressed', String(mine));
      if (mine && fresh) b.querySelector('.is-new')?.remove();
    }
    if (fresh) this.drawFigure();
    this.drawDetail();
    this.el?.classList.toggle('is-sheet', this.sheet && !this.wide.matches);
    if (press && (this.sheet || this.root()?.classList.contains('is-keys'))) (this.detail.querySelector<HTMLElement>('[data-k="wear"]') ?? this.detail.querySelector<HTMLElement>('[data-k="off"]'))?.focus({ preventScroll: true });
  }
  private fold(): void {
    this.sheet = false;
    this.el?.classList.remove('is-sheet');
    this.listBox.querySelector<HTMLElement>('.pn-item[aria-pressed="true"]')?.focus({ preventScroll: true });
  }
  private unfold(i: number): void {
    this.socket = this.socket === i ? -1 : i;
    this.detail.querySelectorAll('.pn-sock').forEach((el, n) => {
      const on = n === this.socket;
      el.classList.toggle('is-open', on);
      el.querySelector('.pn-sock-head')!.setAttribute('aria-expanded', String(on));
      (el.querySelector('.pn-fold-box') as HTMLElement).inert = !on;
    });
  }
  private wear(): void {
    const it = this.item;
    if (!it || this.worn() === it) return;
    this.app.sim.equip(it.uid, this.slot === 'device' ? this.index : undefined);
    this.tell(`Wearing the ${itemDef(it.def).name}.`);
    this.sheet = false;
    this.draw();
    if (!this.wide.matches) this.listBox.querySelector<HTMLElement>('.pn-item[aria-pressed="true"]')?.focus({ preventScroll: true });
  }
  private takeOff(): void {
    this.app.sim.unequip(this.slot, this.index);
    this.draw();
  }
  /** The best thing for each place, where it beats what's there. */
  private better(): { item: Item; i: number }[] {
    const out: { item: Item; i: number }[] = [];
    const { wear } = this.app.sim;
    for (const s of ['tool', 'arm', 'gun', 'head', 'back', 'legs'] as WornSlot[]) {
      const best = this.items().filter((i) => itemDef(i.def).slot === s).sort((a, b) => b.volts - a.volts)[0];
      if (best && best.volts > (wear.item(s)?.volts ?? 0)) out.push({ item: best, i: 0 });
    }
    const g = this.items().filter((i) => itemDef(i.def).slot === 'device').sort((a, b) => b.volts - a.volts).slice(0, 3);
    const spare = g.filter((i) => !wear.isWorn(i.uid));
    for (let i = 0; i < 3 && spare.length; i++) {
      const cur = wear.device(i);
      if (cur && g.includes(cur)) continue;
      if (!cur || spare[0].volts > cur.volts) out.push({ item: spare.shift()!, i });
    }
    return out;
  }
  private strongest(): void {
    const l = this.better();
    if (!l.length) return;
    for (const { item, i } of l) this.app.sim.equip(item.uid, itemDef(item.def).slot === 'device' ? i : undefined);
    this.tell(`Put on ${plural(l.length, 'stronger thing')}.`);
    this.pick();
    this.draw();
    this.slots.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }
  private sew(it: Item, i: number, id: string): void {
    this.commit();
    if (!this.app.sim.implant(it, i, id)) return;
    this.tell(`${implantDef(id)?.name ?? 'Implant'} ${ROMAN[it.sockets[i].tier]} sewn in.`);
    this.socket = i;
    this.draw();
  }
  private unsew(it: Item, i: number): void {
    this.app.sim.unsolder(it, i);
    this.socket = i;
    this.draw();
  }
  private rewire(it: Item): void {
    this.commit();
    if (this.app.rewire(it)) this.tell(`Rewired to ${it.volts} V.`);
    this.draw();
  }
  /** Gone from the bag at once, but nothing is final for a few seconds. */
  private scrap(it: Item): void {
    this.commit();
    const at = this.rack().indexOf(it);
    const timer = window.setTimeout(() => {
      this.commit();
      this.draw();
    }, 6000);
    this.pending = { item: it, coupons: scrapValue(it), solder: solderIn(it, heavy), timer };
    const r = this.rack();
    this.sel = (r[Math.min(at, r.length - 1)] ?? null)?.uid ?? null;
    this.socket = -1;
    this.sheet = false;
    this.draw();
    this.bar.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }
  private undo(): void {
    const p = this.pending;
    if (!p) return;
    clearTimeout(p.timer);
    this.pending = null;
    this.sel = p.item.uid;
    this.slot = itemDef(p.item.def).slot;
    this.draw();
    this.toRack();
  }
  private commit(): void {
    const p = this.pending;
    if (!p) return;
    clearTimeout(p.timer);
    this.pending = null;
    this.app.sim.scrap(p.item.uid);
    this.say(`${plural(p.coupons, 'coupon')} for the ${itemDef(p.item.def).name}`);
  }
}
