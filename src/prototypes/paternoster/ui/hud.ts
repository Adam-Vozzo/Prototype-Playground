/** What you need to know while playing, kept to the edges. */
import * as THREE from 'three';
import { ArrowUp, Backpack, ChevronsRight, Crosshair, Map as MapIcon, Pause, Soup, Ticket } from 'lucide';
import { h } from '../../../lib/dom';
import type { IconNode } from '../../../lib/icon';
import type { App } from '../core/app';
import { overtimeFor } from '../core/tuning';
import type { Foe } from '../core/types';
import { Card } from './card';
import { Hints } from './hints';
import { GLYPH, type Act, type Controls } from './input';
import { cap, Cell, ic, stamp, textCell } from './parts';
import type { Pictures } from './pictures';
import type { Trail } from './trail';
import { plural, short } from './words';

const v3 = new THREE.Vector3();
const pip = (n: number, total: number, cls: string): HTMLElement[] => Array.from({ length: total }, (_, i) => h('i', { class: `${cls}${i < n ? ' is-on' : ''}` }));

interface Slip {
  el: HTMLElement;
  sweep: Cell<number>;
  text: Cell<string>;
  key: Cell<string>;
  say(): void;
}

export class Hud {
  readonly el: HTMLElement;
  readonly card: Card;
  readonly hints: Hints;
  private off: (() => void)[] = [];

  private fill = h('span', { class: 'pn-hp-fill' });
  private lag = h('span', { class: 'pn-hp-lag' });
  private hpNow = new Text('');
  private hpMax = h('span', { class: 'pn-of' });
  private hpText = h('b', {}, this.hpNow, this.hpMax);
  private hpWord = h('span', {}, 'Health');
  private life!: HTMLElement;
  private fuses = h('span', { class: 'pn-fuses', role: 'img' });
  private grade = h('b', {});
  private over = h('span', { class: 'pn-over-fill' });
  private coins = h('b', {});
  private goal = h('div', { class: 'pn-goal' });
  private goalArrow = h('span', { class: 'pn-goal-arrow', 'aria-hidden': 'true' }, ic(ArrowUp, 16));
  private goalText = h('span', {});
  private strip = h('div', { class: 'pn-strip', 'aria-hidden': 'true' });
  private slips: Record<'soup' | 'dodge' | 'gun' | 'd0' | 'd1' | 'd2', Slip>;
  private boss = h('div', { class: 'pn-boss', hidden: true });
  private bossName = h('b', {});
  private bossFill = h('span', { class: 'pn-hp-fill' });
  private bossLag = h('span', { class: 'pn-hp-lag' });
  private bossPips = h('span', { class: 'pn-pips', role: 'img' });
  private wave = h('div', { class: 'pn-wave', hidden: true });
  private waveText = h('b', {});
  private wavePips = h('span', { class: 'pn-pips', 'aria-hidden': 'true' });
  private waveLeft = h('span', {});
  private place = h('div', { class: 'pn-place', role: 'status', hidden: true });
  private toasts = h('div', { class: 'pn-toasts', role: 'status' });
  private cap = h('div', { class: 'pn-say', role: 'status' });
  private prompt = h('div', { class: 'pn-prompt', hidden: true });
  private promptText = h('span', {});
  private promptKey = cap('E');
  private ticks: HTMLElement[] = [];
  private bagBtn: HTMLButtonElement;
  private bagNew = h('span', { class: 'pn-badge', hidden: true });

  private hpLag = 1;
  private hold = 0;
  private bossFoe: Foe | null = null;
  private bossLagV = 1;
  private bossHold = 0;
  private phase = 1;
  private waveN = 0;
  private said: { text: string; who?: string }[] = [];
  private sayT = 0;

  private c = {
    hp: new Cell<number>((v) => (this.fill.style.transform = `scaleX(${v})`)),
    lag: new Cell<number>((v) => (this.lag.style.transform = `scaleX(${v})`)),
    hpNow: new Cell<string>((v) => (this.hpNow.data = v)),
    hpMax: textCell(this.hpMax),
    low: new Cell<boolean>((v) => {
      this.life.classList.toggle('is-low', v);
      this.hpWord.textContent = v ? 'Health low' : 'Health';
    }),
    fuses: new Cell<number>((v) => {
      this.fuses.replaceChildren(...pip(v, Math.max(3, v), 'pn-fuse'));
      this.fuses.setAttribute('aria-label', plural(v, 'fuse'));
    }),
    grade: textCell(this.grade),
    over: new Cell<number>((v) => (this.over.style.transform = `scaleX(${v})`)),
    coins: textCell(this.coins),
    goal: new Cell<string>((v) => {
      this.goal.hidden = !v;
      this.goalText.textContent = v;
    }),
    arrow: new Cell<number>((v) => (this.goalArrow.style.transform = `rotate(${v}deg)`)),
    boss: new Cell<number>((v) => (this.bossFill.style.transform = `scaleX(${v})`)),
    bossLag: new Cell<number>((v) => (this.bossLag.style.transform = `scaleX(${v})`)),
    left: textCell(this.waveLeft),
    news: new Cell<number>((v) => {
      this.bagNew.hidden = !v;
      this.bagNew.replaceChildren(String(v), h('span', {}, ' new'));
      this.bagBtn.setAttribute('aria-label', v ? `Bag, ${v} new` : 'Bag');
    }),
    prompt: new Cell<string>((v) => {
      this.prompt.hidden = !v;
      if (v) this.promptText.textContent = v;
    }),
  };
  private device = [0, 1, 2].map((i) => new Cell<string>((id) => this.gadget(i, id)));

  constructor(private app: App, private keys: Controls, private pics: Pictures, private trail: Trail, open: (what: 'bag' | 'map' | 'pause') => void) {
    const { bus } = app.sim;
    const top = (text: string, glyph: IconNode, what: 'bag' | 'map' | 'pause', extra?: HTMLElement) =>
      h('button', { type: 'button', class: `pn-top pn-top-${what}`, tabindex: '-1', title: `${text} (${GLYPH[what].keys})`, onclick: () => open(what), onpointerup: (e: Event) => !(e as PointerEvent).isPrimary && open(what) }, ic(glyph, 20), h('span', {}, text), extra ?? null);
    this.bagBtn = top('Bag', Backpack, 'bag', this.bagNew);
    this.life = h('div', { class: 'pn-life' },
      h('div', { class: 'pn-grade' }, h('span', {}, 'Grade'), this.grade, h('span', { class: 'pn-over', role: 'img', 'aria-label': 'Overtime towards the next grade' }, this.over)),
      h('div', { class: 'pn-life-main' },
        h('div', { class: 'pn-life-row' }, this.hpWord, this.hpText),
        h('div', { class: 'pn-hp' }, this.lag, this.fill),
        h('div', { class: 'pn-life-row' }, h('span', {}, 'Fuses'), this.fuses)));
    this.goal.append(this.goalArrow, this.goalText);
    this.boss.append(h('div', { class: 'pn-life-row' }, this.bossName, this.bossPips), h('div', { class: 'pn-hp' }, this.bossLag, this.bossFill));
    this.wave.append(this.waveText, this.wavePips, this.waveLeft);
    this.prompt.append(this.promptKey, this.promptText);
    this.slips = {
      soup: this.slip('Soup', Soup, 'soup'),
      dodge: this.slip('Dodge', ChevronsRight, 'dodge'),
      gun: this.slip('Shoot', Crosshair, 'gun'),
      d0: this.slip('', null, 'd0'),
      d1: this.slip('', null, 'd1'),
      d2: this.slip('', null, 'd2'),
    };
    this.card = new Card(app, keys, pics);
    this.hints = new Hints(app, keys, trail);
    const tickBox = h('div', { class: 'pn-ticks', 'aria-hidden': 'true' });
    for (let i = 0; i < 6; i++) {
      const t = h('i', { class: 'pn-tick', hidden: true });
      this.ticks.push(t);
      tickBox.append(t);
    }
    this.el = h('div', { class: 'pn-hud' },
      tickBox,
      h('div', { class: 'pn-tl' }, this.life, this.goal),
      h('div', { class: 'pn-tr' }, h('div', { class: 'pn-coins' }, ic(Ticket, 16), this.coins, h('span', {}, 'coupons')), h('div', { class: 'pn-tops' }, this.bagBtn, top('Map', MapIcon, 'map'), top('Pause', Pause, 'pause'))),
      h('div', { class: 'pn-tc' }, this.boss, this.wave, this.place, this.toasts),
      this.card.el,
      h('div', { class: 'pn-bl' }, this.strip),
      h('div', { class: 'pn-bc' }, this.hints.el, this.prompt, this.cap),
    );
    this.off.push(
      bus.on('heroHurt', () => (this.hold = 0.45)),
      bus.on('denied', (e) => {
        if (e.what === 'soup' || e.what === 'dodge') this.slips[e.what].say();
        else if (e.what === 'device') this.slips[`d${keys.lastDevice}` as 'd0'].say();
      }),
      bus.on('dry', () => this.slips.gun.say()),
      bus.on('grade', (e) => this.toast(`Grade ${e.grade}`, 'One more solder to spend')),
      bus.on('tenant', (e) => this.toast(`Found ${e.name}`, 'Moving to the landing')),
      bus.on('toast', (e) => this.toast(e.text)),
      bus.on('heroDown', (e) => e.fuses > 0 && this.toast('Fuse blown', `${plural(e.fuses, 'fuse')} left`)),
      bus.on('say', (e) => {
        if (this.said.length > 2) this.said.shift();
        this.said.push(e);
      }),
      bus.on('floor', (e) => this.arrive(e.land.name, e.land.sub)),
      bus.on('boss', (e) => {
        if (e.state === 'dead') {
          this.bossFoe = null;
          this.boss.hidden = true;
          this.toast(`${e.foe.def.name} retired`);
          return;
        }
        this.phase = Math.max(1, e.phase);
        if (e.state === 'in') {
          this.bossFoe = e.foe;
          this.bossLagV = 1;
          this.bossName.textContent = e.foe.def.name;
          this.boss.hidden = false;
        }
        const total = Math.max(3, this.phase);
        this.bossPips.replaceChildren(...pip(this.phase, total, 'pn-hole'));
        this.bossPips.setAttribute('aria-label', `Part ${this.phase} of ${total}`);
      }),
      bus.on('encounter', (e) => {
        if (e.enc.waves < 2 || e.enc.kind === 'boss') return;
        if (e.state === 'done') {
          this.wave.hidden = true;
          this.toast('All clear', e.enc.gates.length ? 'Gates open' : undefined);
          return;
        }
        this.waveN = e.state === 'live' ? 1 : this.waveN + 1;
        this.waveText.textContent = `Wave ${this.waveN} of ${e.enc.waves}`;
        this.wavePips.replaceChildren(...pip(this.waveN, e.enc.waves, 'pn-hole'));
        this.wave.hidden = false;
      }),
    );
  }

  private slip(label: string, glyph: IconNode | null, a: Act): Slip {
    const text = h('span', { class: 'pn-slip-text' }, label);
    const key = cap('');
    const el = h('div', { class: `pn-slip pn-slip-${a}` }, h('span', { class: 'pn-slip-pic' }, h('span', { class: 'pn-sweep' }), glyph ? ic(glyph, 22) : null), text, key);
    this.strip.append(el);
    let timer = 0;
    return {
      el,
      text: new Cell((v) => (text.textContent = v)),
      key: new Cell((v) => (key.textContent = v)),
      sweep: new Cell((v) => {
        el.style.setProperty('--cd', String(v));
        el.classList.toggle('is-cooling', v > 0);
      }),
      say: () => {
        el.classList.remove('is-no');
        void el.offsetWidth;
        el.classList.add('is-no');
        clearTimeout(timer);
        timer = window.setTimeout(() => el.classList.remove('is-no'), 420);
      },
    };
  }
  private gadget(i: number, id: string): void {
    const s = this.slips[`d${i}` as 'd0'];
    s.el.hidden = !id;
    s.el.querySelector('.pn-pic')?.remove();
    if (!id) return;
    s.el.querySelector('.pn-slip-pic')!.append(this.pics.of(id, 40));
    s.text.set(short(this.app.sim.wear.defOf(this.app.sim.wear.device(i)!).name));
  }

  toast(text: string, sub?: string): void {
    const el = h('div', { class: 'pn-toast' }, stamp(text), sub ? h('span', {}, sub) : null);
    while (this.toasts.childElementCount > 1) this.toasts.firstElementChild!.remove();
    this.toasts.append(el);
    void el.offsetWidth;
    el.classList.add('is-in');
    setTimeout(() => {
      el.classList.remove('is-in');
      setTimeout(() => el.remove(), 180);
    }, 2400);
  }
  private placeT = 0;
  private arrive(name: string, sub: string): void {
    this.boss.hidden = this.wave.hidden = true;
    this.bossFoe = null;
    this.said.length = 0;
    this.sayT = 0;
    this.cap.classList.remove('is-in');
    this.card.gone();
    this.hpLag = 1;
    this.place.replaceChildren(h('b', {}, name), h('span', {}, sub));
    this.place.hidden = false;
    this.placeT = 3.2;
  }

  update(dt: number): void {
    const { app, c, keys } = this;
    const { sim, profile } = app;
    const q = sim.hero;
    const round = (n: number) => Math.round(Math.max(0, Math.min(1, n)) * 250) / 250;
    // ─ health
    const hp = q.hp / q.hpMax;
    this.hold -= dt;
    if (hp >= this.hpLag) this.hpLag = hp;
    else if (this.hold <= 0) this.hpLag = Math.max(hp, this.hpLag - dt * 0.7);
    c.hp.set(round(hp));
    c.lag.set(round(this.hpLag));
    c.hpNow.set(String(Math.min(Math.round(q.hpMax), Math.ceil(q.hp))));
    c.hpMax.set(` / ${Math.round(q.hpMax)}`);
    c.low.set(hp < 0.3);
    c.fuses.set(q.fuses);
    c.grade.set(String(profile.grade));
    c.over.set(round(profile.overtime / overtimeFor(profile.grade)));
    c.coins.set(String(profile.coupons));
    let news = 0;
    for (const i of profile.bag) if (i.isNew && !sim.wear.isWorn(i.uid)) news++;
    c.news.set(news);
    // ─ what's next
    const g = this.trail.goal();
    c.goal.set(g?.text ?? '');
    if (g) c.arrow.set(Math.round((Math.atan2(g.x - q.x, -(g.z - q.z)) * 180) / Math.PI / 15) * 15);
    // ─ the strip, for keys and pads
    if (keys.device !== 'touch') {
      const s = this.slips;
      const cd = (left: number, max: number) => (left > 0.02 ? Math.min(1, Math.round((left / max) * 90) / 90) : 0);
      const stored = sim.wear.legs.charges ?? 1;
      const dry = q.ammo < (sim.wear.gun.cost ?? 1);
      s.soup.sweep.set(cd(q.soupCd, q.soupMax));
      s.soup.text.set(q.soupCd > 0.02 ? `${Math.ceil(q.soupCd)} s` : 'Soup');
      s.dodge.sweep.set(q.charges < stored ? cd(q.dodgeCd, q.dodgeMax) * (q.charges > 0 ? 0.5 : 1) : 0);
      s.dodge.text.set(stored > 1 ? `Dodge ${q.charges}` : 'Dodge');
      s.gun.text.set(dry ? 'Empty' : `Ammo ${q.ammo}`);
      s.gun.sweep.set(dry ? 1 : 0);
      for (let i = 0; i < 3; i++) {
        this.device[i].set(sim.wear.device(i)?.def ?? '');
        s[`d${i}` as 'd0'].sweep.set(cd(q.deviceCd[i], q.deviceMax[i]));
      }
      for (const k of Object.keys(s) as (keyof typeof s)[]) s[k].key.set(GLYPH[k][keys.device]);
      c.prompt.set(sim.near ? (sim.near.label ?? 'Use') : '');
      if (sim.near) this.promptKey.textContent = GLYPH.use[keys.device];
    }
    // ─ boss
    if (this.bossFoe) {
      const b = Math.max(0, this.bossFoe.hp / this.bossFoe.hpMax);
      if (b < this.bossLagV) {
        this.bossHold = b < this.bossLagV - 0.001 && this.bossHold <= -1 ? 0.35 : this.bossHold - dt;
        if (this.bossHold <= 0) this.bossLagV = Math.max(b, this.bossLagV - dt * 0.35);
      } else this.bossHold = -1;
      c.boss.set(round(b));
      c.bossLag.set(round(this.bossLagV));
    }
    if (!this.wave.hidden) {
      const n = sim.foes.filter((f) => !f.dead && f.awake).length;
      c.left.set(n ? `${n} left` : 'More coming');
    }
    if (this.placeT > 0 && (this.placeT -= dt) <= 0) this.place.hidden = true;
    this.captions(dt);
    this.threats();
    this.card.update(dt);
    this.hints.update(dt);
  }

  private captions(dt: number): void {
    if (this.sayT > 0) {
      if (!this.app.paused) this.sayT -= dt;
      if (this.sayT <= 0) this.cap.classList.remove('is-in');
      return;
    }
    const s = this.said.shift();
    if (!s) return;
    this.cap.replaceChildren(h('b', {}, s.who ?? 'Tannoy'), h('span', {}, s.text));
    void this.cap.offsetWidth;
    this.cap.classList.add('is-in');
    this.sayT = Math.min(6, 1.8 + s.text.length * 0.05);
  }

  /** Small wedges at the edge of the screen for anyone out of sight who is about to swing. */
  private threats(): void {
    const w = this.el.clientWidth;
    const hh = this.el.clientHeight;
    let n = 0;
    if (!this.app.paused)
      for (const f of this.app.sim.foes) {
        if (n >= this.ticks.length) break;
        if (f.dead || f.away || !f.awake || f.tell <= 0) continue;
        v3.set(f.x, f.y + f.h * 0.5, f.z).project(this.app.stage.camera);
        if (Math.abs(v3.x) < 1 && Math.abs(v3.y) < 1) continue;
        const k = Math.max(Math.abs(v3.x) / (1 - 44 / w), Math.abs(v3.y) / (1 - 44 / hh));
        const x = (v3.x / k * 0.5 + 0.5) * w;
        const y = (0.5 - (v3.y / k) * 0.5) * hh;
        const t = this.ticks[n++];
        t.hidden = false;
        t.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${((Math.atan2(v3.x * w, v3.y * hh) * 180) / Math.PI).toFixed(0)}deg) scale(${(0.7 + f.tell * 0.6).toFixed(2)})`;
      }
    for (; n < this.ticks.length; n++) if (!this.ticks[n].hidden) this.ticks[n].hidden = true;
  }
  dispose(): void {
    this.off.forEach((f) => f());
  }
}
