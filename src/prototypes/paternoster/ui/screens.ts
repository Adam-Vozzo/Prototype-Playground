/** Every full panel except the bag: title, lift, stall, pause, settings, map, the tally and running out of fuses. */
import { ArrowUp, Backpack, ChevronDown, DoorOpen, House, Library, Lock, Map as MapIcon, Play, RotateCcw, Settings as Cog, Shirt, Ticket, Trash } from 'lucide';
import { h } from '../../../lib/dom';
import type { App } from '../core/app';
import type { FloorId, Item } from '../core/types';
import { overtimeFor } from '../core/tuning';
import { itemDef } from '../kit/registry';
import { saveProfile, type Settings } from '../sim/profile';
import { GLYPH, type Act, type Controls, type Device } from './input';
import { btn, cap, form, ic, mark, redraw, riding, stamp, versusTag, type Layer } from './parts';
import type { Pictures } from './pictures';
import { beatName, type Trail } from './trail';
import { clock, FLOOR, GRADE, how, plural, ROMAN, SLOT, versus } from './words';

export interface Desk {
  app: App;
  controls: Controls;
  pics: Pictures;
  trail: Trail;
  open(id: 'bag' | 'bench' | 'map' | 'pause' | 'settings' | 'lift' | 'stall'): void;
  close(id?: string): void;
  toast(text: string, sub?: string): void;
}
const library = (): HTMLElement => h('a', { class: 'pn-btn is-plain', href: '#/', 'data-k': 'library' }, ic(Library), h('span', {}, 'Library'));

// ─────────────────────────── title ───────────────────────────

const LETTERS = [...'PATERNOSTER'];
export class Title {
  readonly layer: Layer;
  private cells = LETTERS.map((l) => h('span', {}, l));
  private floor = h('b', {}, '1');
  private i = LETTERS.length;
  private t = 0;
  private n = 1 + ((Math.random() * 390) | 0);
  constructor(d: Desk) {
    const p = d.app.profile;
    const going = p.runs > 0;
    this.layer = {
      id: 'title', shuts: false,
      el: h('div', { class: 'pn-title', tabindex: '-1' },
        h('h1', { class: 'pn-word', 'aria-label': 'Paternoster' }, h('span', { class: 'pn-word-in', 'aria-hidden': 'true' }, ...this.cells), h('span', { class: 'pn-word-floor', 'aria-hidden': 'true' }, 'Passing', this.floor)),
        h('div', { class: 'pn-title-side' },
          h('p', { class: 'pn-title-line' }, mark(30) as unknown as Node, h('span', {}, 'You are the Fitter. The lift never stops, and the block has decided its tenants are a maintenance problem.')),
          h('div', { class: 'pn-title-go' },
            btn(going ? 'Continue' : 'Start', (e) => riding(e, () => d.app.start()), { kind: 'primary', class: 'is-big', icon: Play }),
            going ? h('p', { class: 'pn-title-save' }, `Grade ${p.grade} · Turn ${ROMAN[p.turn]} · ${plural(p.bag.length, 'thing')} in the bag`) : null,
            h('div', { class: 'pn-row' }, btn('Settings', () => d.open('settings'), { icon: Cog, k: 'settings' }), library())))),
    };
  }
  /** The lamp steps from cell to cell, the way a lift indicator does. */
  update(dt: number, calm: boolean): void {
    if (calm && this.i < LETTERS.length) return;
    if ((this.t -= dt) > 0) return;
    this.t = 0.85;
    this.cells[this.i]?.classList.remove('is-lit');
    this.i = this.i <= 0 ? LETTERS.length - 1 : this.i - 1;
    this.cells[this.i].classList.add('is-lit');
    this.n = this.n >= 412 ? 1 : this.n + 1;
    this.floor.textContent = String(this.n);
  }
}

// ─────────────────────────── settings and pause ───────────────────────────

export function settings(d: Desk): Layer {
  const s = d.app.profile.settings as Settings & Record<string, unknown>;
  const save = () => saveProfile(d.app.profile);
  const flip = (key: 'shake' | 'calmMusic' | 'wobble' | 'clear', label: string, note: string) => {
    const box = h('input', { type: 'checkbox', role: 'switch', 'data-k': key, onchange: () => ((s[key] = box.checked), save()) });
    box.checked = !!s[key];
    return h('label', { class: 'pn-set' }, h('span', { class: 'pn-set-text' }, h('b', {}, label), h('span', {}, note)), box, h('span', { class: 'pn-switch', 'aria-hidden': 'true' }));
  };
  const slide = (key: 'music' | 'sfx', label: string) => {
    const out = h('output', {}, '');
    const r = h('input', { type: 'range', min: 0, max: 100, step: 5, 'data-k': key, 'aria-label': label });
    const show = () => {
      out.textContent = `${r.value}%`;
      r.style.setProperty('--at', `${r.value}%`);
    };
    r.value = String(Math.round(s[key] * 100));
    show();
    r.addEventListener('input', () => {
      s[key] = +r.value / 100;
      show();
    });
    r.addEventListener('change', save);
    return h('label', { class: 'pn-set is-slide' }, h('b', {}, label), r, out);
  };
  const wipe = h('div', { class: 'pn-wipe' });
  const ask = (sure: boolean): void =>
    sure
      ? redraw(wipe, h('p', {}, 'Your kit, grade, coupons and tenants all go. Settings stay.'), h('div', { class: 'pn-row' }, btn('Keep everything', () => ask(false), { k: 'keep' }), btn('Erase for good', () => d.app.wipe(), { kind: 'stop', icon: Trash, k: 'erase' })))
      : redraw(wipe, btn('Erase progress…', () => (ask(true), wipe.querySelector<HTMLElement>('[data-k="keep"]')?.focus()), { icon: Trash, k: 'wipe', kind: 'quiet' }));
  ask(false);
  return {
    id: 'settings',
    el: form({
      no: 'ST-1', title: 'Settings', class: 'pn-narrow', onclose: () => d.close('settings'),
      body: [
        h('div', { class: 'pn-group', role: 'group', 'aria-label': 'Sound' }, h('h3', {}, 'Sound'), slide('music', 'Music'), slide('sfx', 'Effects'), flip('calmMusic', 'Calmer music', 'Same tunes, fewer drums')),
        h('div', { class: 'pn-group', role: 'group', 'aria-label': 'Picture' }, h('h3', {}, 'Picture'),
          flip('shake', 'Screen shake', d.app.calm ? 'Off while your device asks for less motion' : 'Kicks when you land a big one'),
          flip('wobble', 'Corner wobble', 'Old hardware could never keep still'),
          flip('clear', 'Clearer danger', 'Brighter, thicker marks on the floor')),
        h('div', { class: 'pn-group' }, h('h3', {}, 'Record'), wipe, h('p', { class: 'pn-fine' }, `Each frame takes about ${Math.max(0.1, d.app.ms).toFixed(1)} ms to draw.`)),
      ],
    }),
  };
}

const LIST: [Act | 'move' | 'aim', string][] = [
  ['move', 'Walk'], ['aim', 'Aim'], ['tool', 'Hit'], ['gun', 'Shoot'], ['dodge', 'Dodge'], ['soup', 'Soup'], ['use', 'Use, or wear a find'], ['d0', 'Gadget 1'], ['d1', 'Gadget 2'], ['d2', 'Gadget 3'], ['wave', 'Wave'], ['bag', 'Bag'], ['map', 'Map'],
];
function controlList(dev: Device): HTMLElement {
  const kind = dev === 'pad' ? 'pad' : 'keys';
  return h('dl', { class: 'pn-keys' }, ...LIST.map(([a, t]) => h('div', {}, h('dt', {}, t), h('dd', {}, cap(kind === 'keys' && a === 'tool' ? 'Click or J' : kind === 'keys' && a === 'gun' ? 'Right-click or K' : kind === 'keys' && a === 'dodge' ? 'Space or Shift' : GLYPH[a][kind])))));
}
export function pause(d: Desk): Layer {
  const { app } = d;
  const floor = app.mode === 'floor';
  const land = app.sim.land;
  const box = h('div', { class: 'pn-fold-box', id: 'pn-controls', inert: true }, h('div', {}, controlList(d.controls.device)));
  const more = h('button', { type: 'button', class: 'pn-btn is-quiet pn-more', 'aria-expanded': 'false', 'aria-controls': 'pn-controls', 'data-k': 'controls', onclick: () => {
    const on = more.getAttribute('aria-expanded') !== 'true';
    more.setAttribute('aria-expanded', String(on));
    box.inert = !on;
    box.classList.toggle('is-open', on);
  } }, h('span', {}, 'Controls'), ic(ChevronDown));
  return {
    id: 'pause',
    el: form({
      no: 'PS-0', title: floor ? 'Paused' : 'The landing', class: 'pn-narrow pn-pause', onclose: () => d.close('pause'), side: floor ? stamp('On hold', 'orange') : null,
      body: [
        floor ? h('p', { class: 'pn-lead' }, `${land.name}, ${clock(app.sim.floorTime)} in. ${app.sim.kills} of the staff retired.`) : null,
        h('div', { class: 'pn-stack' },
          btn(floor ? 'Resume' : 'Back to it', () => d.close('pause'), { kind: 'primary', class: 'is-big', icon: Play }),
          h('div', { class: 'pn-pair' }, btn('Bag', () => d.open('bag'), { icon: Backpack, k: 'bag' }), btn('Map', () => d.open('map'), { icon: MapIcon, k: 'map' })),
          btn('Settings', () => d.open('settings'), { icon: Cog, k: 'settings' }),
          d.controls.device === 'touch' ? null : h('div', {}, more, box),
          floor ? btn('Back to the landing', (e) => riding(e, () => app.go(0)), { icon: House, k: 'home' }) : null,
          library()),
        floor ? h('p', { class: 'pn-fine' }, 'Leave whenever you like: everything in the bag stays yours.') : null,
      ],
    }),
  };
}

// ─────────────────────────── the landing ───────────────────────────

export function lift(d: Desk): Layer {
  const { app } = d;
  const p = app.profile;
  const row = (f: 1 | 2 | 3) => {
    const open = f <= app.reach;
    const best = p.best[`${p.turn}-${f}`];
    const done = f <= p.cleared;
    return h('button', { type: 'button', class: `pn-floor${open ? '' : ' is-shut'}`, disabled: !open, 'data-k': `floor-${f}`, onclick: (e: Event) => riding(e, () => app.go(f as FloorId)) },
      h('span', { class: 'pn-floor-n' }, String(f)),
      h('span', { class: 'pn-floor-text' }, h('b', {}, FLOOR[f].name), h('span', {}, open ? FLOOR[f].sub : `Finish ${FLOOR[(f - 1) as 1].name} first`)),
      h('span', { class: 'pn-floor-side' }, open ? (done ? h('span', {}, 'Best ', h('b', {}, best ? clock(best) : 'none')) : h('span', { class: 'pn-tag is-new' }, 'Next up')) : ic(Lock, 18)));
  };
  const first = Math.min(3, app.reach);
  const over = p.turn < 3;
  const el = form({
      no: 'LN-4', title: 'The lift', class: 'pn-narrow', onclose: () => d.close('lift'), side: h('span', { class: 'pn-turn' }, 'Turn ', h('b', {}, ROMAN[p.turn])),
      body: [
        h('div', { class: 'pn-floors', style: `--first:${first}` },
          over
            ? h('button', { type: 'button', class: `pn-floor is-over${app.reach >= 4 ? '' : ' is-shut'}`, disabled: app.reach < 4, 'data-k': 'over', onclick: (e: Event) => riding(e, () => app.overTheTop()) },
                h('span', { class: 'pn-floor-n' }, ic(ArrowUp, 20)),
                h('span', { class: 'pn-floor-text' }, h('b', {}, 'Over the top'), h('span', {}, app.reach >= 4 ? `Start Turn ${ROMAN[p.turn + 1]} at Residential: tougher staff, better kit. No way back to Turn ${ROMAN[p.turn]}.` : 'Finish The roofs to ride past the last floor')),
                h('span', { class: 'pn-floor-side' }, app.reach >= 4 ? null : ic(Lock, 18)))
            : null,
          row(3), row(2), row(1)),
        h('p', { class: 'pn-fine' }, 'It doesn’t stop. Step on when a cabin comes past.'),
      ],
    });
  return { id: 'lift', el, first: () => el.querySelector<HTMLElement>(`[data-k="floor-${first}"]`) };
}

export function stall(d: Desk): Layer {
  const { app } = d;
  const box = h('div', { class: 'pn-stall' });
  const purse = h('span', { class: 'pn-purse' });
  const mine = new Set<number>();
  const draw = () => {
    purse.replaceChildren(h('span', {}, h('b', {}, String(app.profile.coupons)), ' coupons'));
    const rows = app.stock.map(({ item, price }, i) => tag(d, item, {
      button: (() => {
        const lack = price - app.profile.coupons;
        return btn(lack > 0 ? `${lack} short` : `Buy · ${price}`, () => {
          if (!app.buy(i)) return;
          mine.add(item.uid);
          got.push(item);
          draw();
        }, { kind: 'plain', icon: Ticket, k: `buy-${item.uid}`, disabled: lack > 0, label: lack > 0 ? `${itemDef(item.def).name}: ${price} coupons, you are ${lack} short` : `Buy the ${itemDef(item.def).name} for ${price} coupons` });
      })(),
      note: `${price} coupons`,
    }));
    const have = got.map((item) => tag(d, item, {
      button: app.sim.wear.isWorn(item.uid) ? stamp('Fitted') : btn('Wear it', () => (app.sim.equip(item.uid), draw()), { icon: Shirt, k: `wear-${item.uid}`, kind: 'primary' }),
      note: 'Yours now',
    }));
    redraw(box, ...have, ...rows, rows.length + have.length ? null : h('div', { class: 'pn-none' }, ic(Ticket, 24), h('p', {}, app.profile.tenants.length ? 'Sold out. New stock after your next ride.' : 'Nobody is minding the stall.'), h('p', {}, app.profile.tenants.length ? '' : 'Find a tenant upstairs and they’ll open it.')));
  };
  const got: Item[] = [];
  draw();
  return { id: 'stall', el: form({ no: 'SH-2', title: 'The stall', class: 'pn-mid', onclose: () => d.close('stall'), side: purse, body: [box] }) };
}

/** An item written out as a permit tag, with one thing to do. */
function tag(d: Desk, item: Item, o: { button: HTMLElement; note?: string }): HTMLElement {
  const { sim } = d.app;
  const def = itemDef(item.def);
  const on = def.slot === 'device' ? (sim.profile.devices.includes(null) ? null : sim.wear.device(0)) : sim.wear.item(def.slot);
  return h('article', { class: `pn-offer is-${def.grade}` },
    h('div', { class: 'pn-offer-pic' }, d.pics.of(def.id, 64)),
    h('div', { class: 'pn-offer-text' },
      h('span', { class: `pn-grade-name is-${def.grade}` }, `${GRADE[def.grade]} · ${SLOT[def.slot].name}`),
      h('h3', {}, def.name),
      h('p', { class: 'pn-detail-volts' }, h('b', {}, `${item.volts} V`), on === item ? null : on ? versusTag(versus(item, on)) : h('span', { class: 'pn-vs is-up' }, 'Nothing there yet'))),
    h('p', { class: 'pn-offer-what' }, def.trait?.text ?? how(def)),
    o.button);
}

// ─────────────────────────── endings ───────────────────────────

/** Overtime earned since the lift doors, counting whole grades. */
export class Shift {
  private grade = 1;
  private over = 0;
  constructor(private app: App) {
    app.sim.bus.on('floor', () => {
      this.grade = app.profile.grade;
      this.over = app.profile.overtime;
    });
  }
  get grades(): number {
    return this.app.profile.grade - this.grade;
  }
  get earned(): number {
    let n = this.app.profile.overtime - this.over;
    for (let g = this.grade; g < this.app.profile.grade; g++) n += overtimeFor(g);
    return Math.max(0, Math.round(n));
  }
}

export function tally(d: Desk, shift: Shift): Layer {
  const { app } = d;
  const { sim } = app;
  const f = sim.land.floor;
  const best = app.profile.best[`${app.profile.turn}-${f}`];
  const t = Math.round(sim.floorTime);
  let took = false;
  const line = (k: string, v: string, note?: string) => h('div', {}, h('dt', {}, k), h('dd', {}, v, note ? h('span', {}, note) : null));
  return {
    id: 'tally', shuts: false,
    el: form({
      no: 'CW-9', title: `${sim.land.name}: work completed`, class: 'pn-mid pn-tally', side: stamp('Passed'),
      body: [
        h('dl', { class: 'pn-sums' },
          line('Time', clock(t), best === t ? 'Your best' : `Best ${clock(best ?? t)}`),
          line('Staff retired', String(sim.kills)),
          line('Overtime', `+${shift.earned}`, shift.grades ? `Up ${plural(shift.grades, 'grade')}, now ${app.profile.grade}` : undefined)),
        h('h3', { class: 'pn-choose' }, 'Choose one to keep'),
        h('div', { class: 'pn-picks' }, ...app.offers.map((item, i) => {
          const b: HTMLButtonElement = btn('Take it', (e) => {
            if (took) return;
            took = true;
            b.closest('.pn-offer')!.classList.add('is-taken');
            b.querySelector('span')!.textContent = 'Taken';
            riding(e, () => app.take(i));
          }, { icon: Shirt, k: `take-${i}`, label: `Take the ${itemDef(item.def).name}` });
          return tag(d, item, { button: b });
        })),
      ],
    }),
  };
}

const KIND = [
  'The lamp’s fine. The rest is only parts, and you know where the parts are.',
  'Somebody carried you down. They left soup.',
  'Everybody in the block has been carried down those stairs once.',
  'Nothing broken that you couldn’t fix yourself.',
];
export function dead(d: Desk, floor: FloorId): Layer {
  const { app } = d;
  return {
    id: 'dead', shuts: false,
    el: form({
      no: 'FS-3', title: 'Out of fuses', class: 'pn-narrow pn-dead', side: stamp('Returned', 'orange'),
      body: [
        h('p', { class: 'pn-lead' }, KIND[(app.profile.runs * 7) % KIND.length]),
        h('p', {}, `You lasted ${clock(app.sim.floorTime)} and retired ${app.sim.kills} of the staff. Everything you picked up is still in the bag.`),
        h('div', { class: 'pn-stack' },
          btn(floor ? `Back up to ${FLOOR[floor].name}` : 'Back to the landing', (e) => riding(e, () => app.go(floor)), { kind: 'primary', class: 'is-big', icon: RotateCcw }),
          h('div', { class: 'pn-pair' }, btn('Bag', () => d.open('bag'), { icon: Backpack, k: 'bag' }), btn('The landing', (e) => riding(e, () => app.go(0)), { icon: DoorOpen, k: 'home' }))),
      ],
    }),
  };
}

// ─────────────────────────── map ───────────────────────────

export function map(d: Desk): Layer {
  const { trail, app } = d;
  const land = trail.land!;
  const c = h('canvas', { class: 'pn-plan', role: 'img', 'aria-label': 'Plan of where you have been. North is up.' });
  const hold = h('div', { class: 'pn-plan-box' }, c);
  const line = h('ol', { class: 'pn-beats' }, ...[...trail.main].map((b, i) => ({ b, i })).reverse().map(({ b, i }) => {
    // the big stops are on the notice board; the rest you find out by going
    const known = i <= trail.at + 1 || b.kind === 'boss' || b.kind === 'exit' || b.kind === 'arena';
    return h('li', { class: `${i < trail.at ? 'is-past' : i === trail.at ? 'is-here' : ''}${known ? '' : ' is-blank'} is-${b.kind}`, 'aria-current': i === trail.at ? 'step' : undefined },
      h('i', {}), h('span', known ? {} : { class: 'pn-sr' }, known ? beatName(b) : 'Not seen yet'), i === trail.at ? h('em', {}, 'You') : null);
  }));
  const g = land.grid;
  const hero = app.sim.hero;
  const paint = () => {
    const r = hold.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(3, devicePixelRatio || 1);
    const W = Math.round(r.width);
    const H = Math.round(r.height);
    c.width = W * dpr;
    c.height = H * dpr;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < trail.seen.length; i++) if (trail.seen[i]) {
      const x = i % g.w;
      const z = (i / g.w) | 0;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); z0 = Math.min(z0, z); z1 = Math.max(z1, z + 1);
    }
    if (x0 === Infinity) return;
    // never so small you can't read it: past that, keep to the part around you
    const s = Math.max(3.2, Math.min(11, (W - 32) / (x1 - x0), (H - 32) / (z1 - z0)));
    const fits = (z1 - z0) * s < H - 24;
    const hx = hero.x - g.ox;
    const hz = hero.z - g.oz;
    const ox = (x1 - x0) * s < W - 24 ? W / 2 - ((x0 + x1) / 2) * s : W / 2 - hx * s;
    const oz = fits ? H / 2 - ((z0 + z1) / 2) * s : Math.min(16 - z0 * s, Math.max(H - 16 - z1 * s, H * 0.55 - hz * s));
    const k = c.getContext('2d')!;
    k.scale(dpr, dpr);
    const css = getComputedStyle(c);
    const ink = css.getPropertyValue('--pn-blue-ink');
    const seen = (x: number, z: number) => x >= 0 && z >= 0 && x < g.w && z < g.h && trail.seen[z * g.w + x] === 1;
    k.fillStyle = css.getPropertyValue('--pn-plan-floor');
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (seen(x, z)) k.fillRect(ox + x * s - 0.3, oz + z * s - 0.3, s + 0.6, s + 0.6);
    k.strokeStyle = ink;
    k.lineWidth = 1.6;
    k.beginPath();
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
      if (!seen(x, z)) continue;
      const X = ox + x * s;
      const Z = oz + z * s;
      // a solid line where there's a wall; an open edge where you just haven't looked
      const wall = (a: number, b: number) => !g.walk[b * g.w + a];
      if (!seen(x, z - 1) && wall(x, z - 1)) { k.moveTo(X, Z); k.lineTo(X + s, Z); }
      if (!seen(x, z + 1) && wall(x, z + 1)) { k.moveTo(X, Z + s); k.lineTo(X + s, Z + s); }
      if (!seen(x - 1, z) && wall(x - 1, z)) { k.moveTo(X, Z); k.lineTo(X, Z + s); }
      if (!seen(x + 1, z) && wall(x + 1, z)) { k.moveTo(X + s, Z); k.lineTo(X + s, Z + s); }
    }
    k.stroke();
    k.font = `600 12px ${css.fontFamily}`;
    k.textAlign = 'center';
    const at = (x: number, z: number): [number, number] => [ox + (x - g.ox) * s, oz + (z - g.oz) * s];
    const near = (x: number, z: number) => {
      const a = Math.floor(x) - g.ox;
      const b = Math.floor(z) - g.oz;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (seen(a + i, b + j)) return true;
      return false;
    };
    const names: Partial<Record<string, string>> = { chest: 'Chest', bigchest: 'Chest', soup: 'Soup', lift: 'Lift', bench: 'Bench', stall: 'Stall', mirror: 'Mirror', tenant: 'Tenant' };
    const taken: [number, number][] = [];
    for (const p of land.props) {
      const n = names[p.kind];
      if (!n || p.used || !near(p.x, p.z)) continue;
      const [X, Z] = at(p.x, p.z);
      k.fillStyle = css.getPropertyValue('--pn-orange-ink');
      k.fillRect(X - 4, Z - 4, 8, 8);
      if (taken.some(([a, b]) => Math.abs(a - X) < 46 && Math.abs(b - Z) < 14)) continue;
      taken.push([X, Z]);
      const t = Math.max(24, Math.min(W - 24, X));
      k.lineWidth = 3;
      k.strokeStyle = css.getPropertyValue('--pn-paper');
      k.strokeText(n, t, Z - 8);
      k.fillStyle = css.getPropertyValue('--pn-ink');
      k.fillText(n, t, Z - 8);
    }
    // you: an arrow that points where you're facing
    const [X, Z] = at(hero.x, hero.z);
    k.save();
    k.translate(X, Z);
    k.rotate(Math.atan2(Math.sin(hero.yaw), -Math.cos(hero.yaw)));
    k.beginPath();
    k.moveTo(0, -11);
    k.lineTo(7.5, 8);
    k.lineTo(0, 4);
    k.lineTo(-7.5, 8);
    k.closePath();
    k.fillStyle = css.getPropertyValue('--pn-orange-ink');
    k.strokeStyle = css.getPropertyValue('--pn-paper');
    k.lineWidth = 3;
    k.lineJoin = 'round';
    k.stroke();
    k.fill();
    k.restore();
  };
  const ro = new ResizeObserver(() => {
    paint();
    const here = line.querySelector<HTMLElement>('.is-here');
    if (here) line.scrollTop = here.offsetTop - line.clientHeight / 2;
  });
  ro.observe(hold);
  return {
    id: 'map',
    el: form({ no: 'PL-6', title: land.name, class: 'pn-mid pn-map', onclose: () => d.close('map'), body: [land.floor ? line : null, hold] }),
    onclose: () => ro.disconnect(),
  };
}
