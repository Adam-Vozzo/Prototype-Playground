import { ArrowLeft, CarFront, Check, ChevronDown, Lock, Moon, Play, RotateCcw, Sunrise, Wrench } from 'lucide';
import { h } from '../../../lib/dom';
import { icon } from '../../../lib/icon';
import type { Game } from '../game';
import { HABITS, type Part, partById, PARTS, type Tag } from '../run/parts';
import { change } from '../run/change';
import { clockText, Run, WELD, WELDS, yen } from '../run/run';
import { rivalById, RIVALS } from '../run/rivals';
import { carById, CARS, gloveGrade, type Settings as Set_ } from '../run/save';
import { button, el, library, nightDots, press, rivalSeal, text, tier } from './bits';
import { pagerFace } from './hud';
import { nightMap } from './map';
import { paper, under } from './paper';
import { REST } from '../world/parking/names';
import { carSketch, carSticker, dab } from './sketch';
import { gains, losses, spoken } from './swap';
import { partSketch } from './things';

/** What a page can ask for. */
export interface Desk { game: Game; /** Settings changed: tell sound, camera and hands. */ apply(): void; click(what: 'move' | 'pick' | 'back' | 'buy' | 'deny' | 'page' | 'pager'): void; /** Show another page over this one. */ open(page: HTMLElement): void; close(): void; look(): void; /** Shows which fitted part would have to go, in the row along the top. */ mark(id: string): void; still: boolean; begin(seed?: number): void; carryOn(): void; home(): void; garage(): void; leave(): void; mode: 'keys' | 'touch' | 'pad' }

/** Starts a night. If there's one put down half way, asks first: only one can be kept. */
function start(d: Desk, name: string, o: Parameters<typeof button>[2], seed?: number): HTMLButtonElement {
  const b = button(name, () => { if (d.game.kept && !sure(b, 'Drop the kept one?')) { d.click('deny'); return; } d.click('pick'); d.begin(seed); }, o); return b;
}
/** Asks once more, on the button itself. False the first time; goes back to its old words if you leave it be. */
function sure(b: HTMLElement, ask: string): boolean {
  if (b.dataset.sure) return true; const w = b.querySelector('span')!, was = w.textContent; b.dataset.sure = '1'; w.textContent = ask;
  setTimeout(() => { delete b.dataset.sure; w.textContent = was; }, 4000); return false;
}
/** While something that replaces a part has the pointer or the focus, that part is marked in the row along the top. */
function marks(d: Desk, box: HTMLElement): void {
  const look = (e: Event): void => { const at = (s: string): HTMLElement | null => box.querySelector<HTMLElement>(`[data-id]:is(${s})`), key = e.type.startsWith('focus'), on = (key ? at(':focus') : null) ?? at(':active') ?? at(':hover') ?? at(':focus'); d.mark(on?.dataset.off ?? ''); };
  for (const t of ['pointerover', 'pointerout', 'pointerdown', 'pointerup', 'pointerleave', 'focusin', 'focusout']) box.addEventListener(t, look);
}
/** What losing to somebody was worth. */
const down = (d: Desk, id: string): number => { const m = d.game.save.met[id]; return m ? Run.down(id, m.beaten + m.lost, m.beaten) : 0; };
/** So many out of so many, as dabs of ink. `fresh` of them are new. */
const pips = (n: number, of: number, fresh = 0): HTMLElement => el('mw-pips', ...Array.from({ length: of }, (_, i) => h('i', { class: i < n ? 'on' : i < n + fresh ? 'on new' : '' })));
const named = (e: HTMLElement, name: string): HTMLElement => { e.setAttribute('role', 'img'); e.setAttribute('aria-label', name); return e; };
/** What the tow truck driver has welded on so far. */
const welds = (n: number): HTMLElement => el('mw-line', icon(Wrench, 18), pips(n, WELDS), text('span', '', `\u2013${Math.round(n * WELD * 100)}% damage`));
/** The car as it is right now, dents and all. */
const asItIs = (d: Desk, width: number, body?: number): HTMLElement => {
  const { run, sim, save } = d.game, c = h('canvas'), max = sim.car.stats.bodyMax, b = body ?? sim.car.body;
  carSticker(c, run.car, carById(run.car).paints[save.paint[run.car] ?? 0]!.rgb, width, Math.max(0, Math.min(1, b / max))); return named(el('mw-asitis', c), `Body ${Math.ceil(Math.max(0, b))} of ${Math.round(max)}`);
};

// ───────── title ─────────

export function titlePage(d: Desk, art: HTMLCanvasElement): HTMLElement {
  const at = d.game.kept && Run.unpack(d.game.kept)?.leg, s = d.game.save, word = h('h1', { 'aria-label': 'Midnight Wash' }); art.className = 'mw-lettering'; word.append(art);
  return el('mw-page mw-title', word, h('span', { class: 'mw-tategaki', lang: 'ja', 'aria-hidden': 'true' }, '夜を洗う'),
    el('mw-title-do', at && nightDots(at.id), at ? button('Carry on', () => { d.click('pick'); d.carryOn(); }, { kind: 'go', auto: true, class: 'mw-start' }) : button('Start the night', () => { d.click('pick'); d.begin(); }, { kind: 'go', auto: true, class: 'mw-start' }),
      el('mw-row', at && start(d, 'New night', { kind: 'bare' }), s.nights > 0 && button('Garage', () => { d.click('page'); d.garage(); }, { kind: 'bare' }), button('Settings', () => { d.click('page'); d.open(settingsPage(d)); }, { kind: 'bare' }), library())));
}

// ───────── settings and pause ─────────

function slider(name: string, value: number, lo: number, hi: number, show: (v: number) => string, on: (v: number) => void): HTMLElement {
  const out = h('output', {}, show(value)), i = h('input', { type: 'range', min: lo, max: hi, step: 0.05, value, 'aria-label': name });
  i.addEventListener('input', () => { const v = Number(i.value); out.textContent = show(v); on(v); });
  return h('label', { class: 'mw-slide' }, h('span', {}, name), i, out);
}
function toggle(name: string, on: boolean, set: (v: boolean) => void): HTMLElement {
  const b = h('button', { type: 'button', class: 'mw-switch', 'aria-pressed': String(on) }, h('span', {}, name), h('i', { 'aria-hidden': 'true' }, icon(Check, 16)));
  b.addEventListener('click', () => { const v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(v)); set(v); }); return b;
}
function controls(d: Desk): HTMLElement {
  const s: Set_ = d.game.save.set, did = (): void => { d.apply(); d.game.keep(); }, pct = (v: number): string => `${Math.round(v * 100)}%`;
  const unit = (u: Set_['units'], word: string): HTMLElement => { const i = h('input', { type: 'radio', name: 'mw-units', value: u, checked: s.units === u }); i.addEventListener('change', () => { s.units = u; did(); }); return h('label', { class: 'mw-seg' }, i, h('span', {}, word)); };
  return el('mw-controls',
    slider('Music', s.music, 0, 1, pct, (v) => { s.music = v; did(); }), slider('Sound', s.sound, 0, 1, pct, (v) => { s.sound = v; did(); }), slider('Steering', s.steer, 0.6, 1.6, (v) => (v < 0.85 ? 'Calm' : v > 1.2 ? 'Twitchy' : 'Normal'), (v) => { s.steer = v; did(); }),
    toggle('Camera shake', s.shake, (v) => { s.shake = v; did(); }), toggle('Automatic gas', s.auto, (v) => { s.auto = v; did(); }),
    h('fieldset', { class: 'mw-units' }, h('legend', {}, 'Speed in'), unit('kmh', 'km/h'), unit('mph', 'mph')));
}
export function settingsPage(d: Desk): HTMLElement {
  const sheet = el('mw-sheet', text('h2', '', 'Settings'), controls(d), el('mw-foot', button('Done', () => { d.click('back'); d.close(); }, { kind: 'go', auto: true }))); paper(sheet); return el('mw-page mw-over mw-settings', sheet);
}
/** What everything's on, for the hands in use. What's painted on the glass already says so itself. */
const hands = (m: Desk['mode']): HTMLElement => {
  const rows: [Parameters<typeof press>[1], string][] = m === 'touch' ? [['boost', 'Boost'], ['slide', 'Slide'], ['flash', 'Duel']]
    : [['steer', 'Steer'], ['go', 'Gas'], ['brake', 'Brake'], ['boost', 'Boost'], ['slide', 'Slide'], ['flash', 'Duel'], ['look', 'Look back']];
  return h('dl', { class: 'mw-hands' }, ...rows.map(([k, what]) => h('div', {}, h('dt', {}, press(m, k)), h('dd', {}, what))));
};
const build = (d: Desk): HTMLElement => {
  const run = d.game.run, tags = [...run.tags()].sort((a, b) => b[1] - a[1]);
  return el('mw-build', h('ul', { class: 'mw-fitted' }, ...run.fitted().map((p) => h('li', {}, partSketch(p.id, 44), el('', text('b', '', p.name), text('span', '', p.does))))),
    tags.length > 0 && el('mw-habits', ...tags.slice(0, 4).map(([t, n]) => habitLine(t, n))));
};
/** How far along a set is. Done, it says what it does. */
function habitLine(t: Tag, n: number, plus = 0): HTMLElement {
  const H = HABITS[t], all = Math.min(3, n + plus), line = el(`mw-habitline${all === 3 ? ' is-on' : ''}`, pips(Math.min(3, n), 3, plus), text('span', '', all === 3 ? H.does : H.word)); line.setAttribute('aria-label', `${H.word}, ${all} of 3${all === 3 ? `: ${H.does}` : ''}`); return line;
}
export function pausePage(d: Desk, resume: () => void): HTMLElement {
  const quit = button('Give up', () => { if (!sure(quit, 'Lose tonight?')) { d.click('deny'); return; } d.click('back'); d.game.tonight(null); d.home(); }, { kind: 'bare' });
  const stop = d.game.kept && button('Save and stop', () => { d.click('back'); d.home(); }, { kind: 'bare' });
  const sheet = el('mw-sheet mw-wide', el('mw-head-row', text('h2', '', 'Paused'), asItIs(d, 110), text('b', 'mw-purse', `¥${yen(d.game.run.cash)}`)), el('mw-cols', build(d), el('', controls(d), hands(d.mode))), el('mw-foot', button('Drive on', resume, { kind: 'go', icon: Play, auto: true }), stop, quit));
  paper(sheet); return el('mw-page mw-over mw-pausing', sheet);
}

// ───────── the choice after a duel ─────────

export function rewardPage(d: Desk): HTMLElement {
  const { run } = d.game, w = run.reward!, tags = run.tags();
  const card = (p: Part, i: number): HTMLElement => {
    const c = change(run, p), scrap = c.off ? run.scrap(c.off) : 0, near = p.tags.map((t) => ({ t, n: (tags.get(t) ?? 0) - (c.off?.tags.includes(t) ? 1 : 0) })).filter((x) => x.n > 0 && x.n < 3); // a set you already have is no news
    const b = h('button', { type: 'button', class: `mw-part mw-part-${i}${c.off ? ' is-swap' : ''}`, 'data-id': p.id, ...(c.off && { 'data-off': c.off.id }), ...(i === 0 && { 'data-first': true }), onclick: () => { d.click('pick'); d.game.choose(p); } },
      tier(p.tier), partSketch(p.id, 132), text('b', 'mw-part-name', p.name), ...(c.off ? gains(c) : [text('span', 'mw-part-does', p.does)]), el('mw-part-foot', ...(c.off ? [el('mw-habits', ...near.filter((x) => x.n < 2).map((x) => habitLine(x.t, x.n, 1)))] : near.map((x) => habitLine(x.t, x.n, 1))), losses(c, scrap)));
    if (c.off) b.setAttribute('aria-label', `${p.name}, grade ${p.tier}. ${spoken(c, scrap)}`); b.style.setProperty('--n', String(i)); paper(b); return b;
  };
  const leave = button(`Leave it: +¥${yen(6000 + run.act * 2000)}`, () => { d.click('buy'); d.game.choose(null); }, { kind: 'slip' });
  const page = el('mw-page mw-reward', el('mw-reward-head', rivalSeal(w.rival, 46), text('h2', '', 'Take one')), el('mw-parts', ...w.theirs.map(card)), leave); marks(d, page); return page;
}

// ───────── parking area ─────────

const LOOK: Record<string, string> = { coffee: 'espresso' };
export function parkingPage(d: Desk): HTMLElement {
  const { run, sim } = d.game, shop = run.shop!, sheet = el('mw-sheet mw-dock'); paper(sheet);
  const draw = (said = '', keep = ''): void => {
    const row = (id: string, name: string, does: string, price: number, sold: boolean, o: { part?: Part; why?: string } = {}): HTMLElement => {
      const poor = price > run.cash, off = sold || poor || !!o.why, c = o.part && !sold && run.comesOff(o.part) ? change(run, o.part) : null, scrap = c ? run.scrap(c.off!) : 0;
      return h('button', { type: 'button', class: `mw-ware${o.part ? ' is-part' : ''}${c ? ' is-swap' : ''}${sold ? ' is-sold' : ''}`, 'data-id': id, ...(c?.off && { 'data-off': c.off.id }), 'aria-disabled': String(off), 'aria-label': `${name}. ${c ? spoken(c, scrap) : `${does}.`} ¥${yen(price)}${sold ? ', bought' : ''}`, onclick: (e: Event) => { if (c && !seen(e.currentTarget as HTMLElement)) return; if (off) { d.click('deny'); if (!sold) say(o.why || `¥${yen(price - run.cash)} short`); return; } const out = run.buy(id, sim); if (out) { d.click('buy'); draw(out, id); } } },
        partSketch(LOOK[id] ?? id, o.part ? 62 : 44), el('mw-ware-text', text('b', '', name), ...(c ? gains(c) : [text('span', '', does)])), el('mw-ware-side', sold ? icon(Check, 20) : text('b', 'mw-price', `¥${yen(price)}`)), c && losses(c, scrap));
    };
    /** Nobody buys a swap they can't see the whole of: the first press brings it into view. */
    const seen = (b: HTMLElement): boolean => { const a = b.querySelector('.mw-lose')!.getBoundingClientRect(), s = sheet.querySelector('.mw-scroll')!.getBoundingClientRect(); if (a.top >= s.top - 2 && a.bottom <= s.bottom + 2) return true; b.scrollIntoView({ block: 'nearest', behavior: d.still ? 'auto' : 'smooth' }); return false; };
    const say = (w: string): void => { sheet.querySelector('.mw-said')!.replaceChildren(w); };
    const whole = sim.car.body > sim.car.stats.bodyMax - 1, top = sheet.querySelector('.mw-scroll')?.scrollTop ?? 0;
    const parts = shop.parts.map((x) => row(x.part.id, x.part.name, x.part.does, x.price, x.sold, { part: x.part }));
    const items = shop.items.map((i) => row(i.id, i.name, i.does, i.price, i.sold, (i.id === 'patch' || i.id === 'full') && whole ? { why: 'Nothing to mend' } : {}));
    sheet.replaceChildren(under(sheet),
      el('mw-head-row', text('h2', '', REST[sim.leg.spec.place].replace(/ rest area$/i, '')), asItIs(d, 96), text('b', 'mw-purse', `¥${yen(run.cash)}`)),
      el('mw-scroll', el('mw-wares', ...parts), el('mw-wares is-small', ...items)),
      el('mw-foot', button('Drive on', () => { d.click('pick'); d.leave(); }, { kind: 'go', auto: !keep }), h('p', { class: 'mw-said', role: 'status' }, said || (shop.page && !keep ? pagerFace(shop.page) : ''))));
    sheet.querySelector('.mw-scroll')!.scrollTop = top;
    if (keep) /* You stay on what you bought: the next press must never buy something else. */ sheet.querySelector<HTMLElement>(`[data-id="${keep}"]`)?.focus({ preventScroll: true });
  };
  draw(); marks(d, sheet); return el('mw-page mw-parking', sheet);
}

// ───────── garage ─────────

type Tab = 'car' | 'people' | 'nights';
let tab: Tab = 'car';
export function garagePage(d: Desk): HTMLElement {
  const { game } = d, s = game.save, sheet = el('mw-sheet mw-dock mw-garage-sheet'), aside = el('mw-aside'), names: Record<Tab, string> = { car: 'Car', people: 'Rivals', nights: 'Nights' }; paper(sheet);
  let who = RIVALS.find((r) => (s.met[r.id]?.beaten ?? 0) > 0)?.id || '', peek = s.car;
  const draw = (focus = ''): void => {
    const tabs = el('mw-tabs', ...(Object.keys(names) as Tab[]).map((t) => h('button', { type: 'button', role: 'tab', id: `mw-tab-${t}`, 'aria-selected': String(t === tab), class: 'mw-tab', onclick: () => { tab = t; d.click('page'); draw(`#mw-tab-${t}`); } }, names[t]))); tabs.setAttribute('role', 'tablist');
    sheet.replaceChildren(under(sheet), tabs, el('mw-scroll', tab === 'car' ? carTab() : tab === 'people' ? peopleTab() : nightsTab()), el('mw-foot', start(d, 'Start the night', { kind: 'go', auto: !focus }), button('Back', () => { d.click('back'); d.home(); }, { kind: 'bare', icon: ArrowLeft })));
    const side = tab === 'people' && who && beside() ? leaf(who) : null; if (side) paper(side); aside.replaceChildren(...(side ? [side] : []));
    if (focus) sheet.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  };
  const carTab = (): HTMLElement => {
    const g = carById(peek), mine = s.cars.includes(peek), paint = s.paint[peek] ?? 0;
    const pool = PARTS.filter((p) => p.tier <= gloveGrade(s) && s.found.includes(p.id)).sort((a, b) => b.tier - a.tier);
    const glove = h('select', { class: 'mw-select', id: 'mw-glove' }, h('option', { value: '' }, 'Empty'), ...pool.map((p) => h('option', { value: p.id, selected: s.glove === p.id }, p.name)));
    const show = (had: Part | null = null): (Node | string | null)[] => {
      const p = partById(s.glove) ?? null; if (!had) return p ? [partSketch(p.id, 44), text('span', '', p.does)] : [];
      const c = change(new Run(1, { car: peek, glove: had.id }), p, had); return [p && partSketch(p.id, 44), el('mw-glove-what', ...(p ? gains(c) : []), losses(c))];
    }, does = el('mw-glove-in', ...show()); does.setAttribute('role', 'status');
    glove.addEventListener('change', () => { const had = partById(s.glove) ?? null; s.glove = glove.value; does.replaceChildren(...show(had).filter((x) => x !== null)); game.keep(); d.click('pick'); });
    return el('mw-cartab', el('mw-carpick', ...CARS.map((c) => {
      const has = s.cars.includes(c.id), art = carSketch(c.id, has ? c.paints[s.paint[c.id] ?? 0]!.rgb : [0.72, 0.68, 0.58], 92, has ? 'all' : 'pencil');
      return h('button', { type: 'button', class: `mw-carbtn${has ? '' : ' is-locked'}`, 'data-car': c.id, 'aria-pressed': String(peek === c.id), 'aria-label': `${c.name}${has ? '' : ', locked'}`, onclick: () => { peek = c.id; if (has) { s.car = c.id; game.keep(); d.look(); } d.click('page'); draw(`[data-car=${c.id}]`); } }, art, el('mw-carbtn-n', has ? null : icon(Lock, 13), text('span', '', c.name)));
    })), el('mw-carname', text('h2', '', g.name), h('span', { lang: 'ja', 'aria-hidden': 'true' }, g.jp), mine && s.welds > 0 && welds(s.welds)), text('p', 'mw-trait', g.trait),
      mine ? el('mw-dabs-row', ...g.paints.map((p, i) => h('button', { type: 'button', class: 'mw-dab', 'data-p': i, 'aria-pressed': String(i === paint), onclick: () => { s.paint[peek] = i; game.keep(); d.look(); d.click('pick'); draw(`[data-p="${i}"]`); } }, dab(p.rgb, 36, i * 7 + 3), text('span', '', p.name))))
        : el('mw-line mw-deed', icon(Lock, 18), text('b', '', g.deed), progress(g.id)),
      pool.length > 0 && el('mw-glove', h('label', { for: 'mw-glove' }, 'Glovebox'), el('mw-selectbox', glove, icon(ChevronDown, 18)), does));
  };
  const progress = (id: string): HTMLElement | null => id === 'hako' ? named(pips(Math.min(3, s.delivered), 3), `${Math.min(3, s.delivered)} of 3`) : id === 'kitsune' ? el('mw-seals', ...['rin', 'ran'].map((x) => { const e = rivalSeal(rivalById(x), 30); if (!s.met[x]?.beaten) e.classList.add('is-met'); return e; })) : null;
  const peopleTab = (): HTMLElement => {
    const list = [...RIVALS].sort((a, b) => (a.boss ?? 0) - (b.boss ?? 0));
    return el('mw-people', el('mw-faces', ...list.map((r) => {
      const m = s.met[r.id], known = (m?.beaten ?? 0) > 0;
      return h('button', { type: 'button', class: `mw-face${known ? '' : m ? ' is-met' : ' is-blank'}`, 'data-w': r.id, 'aria-pressed': String(who === r.id), disabled: !m, 'aria-label': m ? `${r.name}${known ? ', beaten' : ''}` : 'Not met yet', onclick: () => { who = r.id; d.click('page'); draw(`[data-w=${r.id}]`); sheet.querySelector('.mw-leaf')?.scrollIntoView({ block: 'nearest', behavior: d.still ? 'auto' : 'smooth' }); } }, m ? rivalSeal(r, 42) : h('i', { class: 'mw-blank' }), m && text('span', '', r.name));
    })), who && !beside() && leaf(who));
  };
  /** Room for their page next to the book, instead of under the faces. */
  const beside = (): boolean => innerWidth > 800 && innerWidth > innerHeight;
  const leaf = (id: string): HTMLElement => {
    const r = rivalById(id), m = s.met[id]!, ahead = down(d, id);
    return el('mw-leaf', carSketch(r.car, r.paint, 190, m.beaten > 0 ? 'all' : 'pencil'), el('mw-leaf-name', rivalSeal(r, 34), text('h3', '', r.name)), text('p', '', `${m.beaten} won, ${m.lost} lost`), ahead > 0 && text('p', 'mw-good', `Starts ${ahead}% weaker`));
  };
  const nightsTab = (): HTMLElement => s.best.length ? h('ol', { class: 'mw-bestlist' }, ...s.best.map((b) => h('li', {}, named(el('mw-best-n', b.dawn ? icon(Sunrise, 26) : b.how === 'boss' && b.by ? rivalSeal(rivalById(b.by), 32) : icon(Wrench, 22)), b.dawn ? 'Sunrise' : b.how === 'boss' ? `Stopped by ${rivalById(b.by ?? '').name}` : 'Wrecked'), el('mw-best-t', text('b', '', `${b.km} km`), text('span', '', clockText(b.minutes))), start(d, 'Again', { kind: 'slip', icon: RotateCcw }, b.seed))))
    : el('mw-empty', icon(Moon, 24), text('p', '', 'No nights yet'));
  draw(); return el('mw-page mw-garage', sheet, aside);
}

// ───────── endings ─────────

/** The sun comes up. Nothing to read; it goes on when you do, or by itself once you've had a good look. */
export function dawnPage(d: Desk, next: () => void): HTMLElement {
  const box = el('mw-page mw-dawn', text('h2', 'mw-live', 'Sunrise')); let went = false;
  const on = (): void => { if (went || (!box.isConnected && timer)) return; went = true; clearTimeout(timer); next(); };
  const timer = d.still ? 0 : window.setTimeout(on, 14000); box.append(button('Go on', on, { kind: 'bare', auto: true, class: 'mw-dawn-on' })); return box;
}

/** Another driver can have exactly this night. */
function share(seed: number): HTMLElement {
  const b = button('Copy a link to this night', () => { const url = `${location.href.split('#')[0]}#/midnight-wash?night=${seed}`; const say = (t: string): void => { b.querySelector('span')!.textContent = t; }; if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => say('Copied'), () => say(url)); else say(url); }, { kind: 'bare', class: 'mw-share' });
  return b;
}

export function endPage(d: Desk): HTMLElement {
  const { run, news, save } = d.game, e = run.ended ?? { how: 'wrecked' as const, at: '0' }, dawn = e.how === 'dawn', names = run.beaten.map((id) => rivalById(id));
  const flat = innerHeight <= 480 && innerWidth >= 600, wide = innerWidth > 760 || flat, mw = wide ? Math.min(600, innerWidth * 0.48) : Math.min(420, innerWidth - 84), mh = wide ? Math.min(340, innerHeight - (flat ? 130 : 190)) : Math.min(240, innerHeight * 0.28);
  const map = named(nightMap(run.trail, mw, mh, run.ended, run.seed), `A map of the ${run.trail.length} roads you drove. Beaten: ${names.map((r) => r.name).join(', ') || 'nobody'}`), stat = (k: string, v: string): HTMLElement => el('mw-stat', text('span', '', k), text('b', '', v));
  const got = (art: Node, words: string): HTMLElement => el('mw-line mw-got', art, text('b', '', words)), fitted = run.fitted();
  const sheet = el('mw-sheet mw-ledger', el('mw-ledger-in', el('mw-map', map),
    el('mw-tale', el('mw-end-head', e.by && rivalSeal(e.by, 46), el('', text('h2', '', dawn ? 'Sunrise' : e.how === 'boss' ? `${e.by!.name} won` : 'Wrecked'), !dawn && e.blow && text('p', 'mw-quiet', e.blow.what))),
      el('mw-end-car', asItIs(d, 150, dawn || e.how === 'boss' ? undefined : 0), named(el('mw-end-parts', ...fitted.map((p) => partSketch(p.id, 38))), `On the car: ${fitted.map((p) => p.name).join(', ') || 'nothing'}`)),
      el('mw-stats', stat('Earned', `¥${yen(run.earned)}`), stat('Until', clockText(run.clock)), stat('Driven', `${run.km.toFixed(1)} km`), stat('Near misses', String(run.near))),
      // Something always comes home with you.
      e.by && down(d, e.by.id) > 0 && got(rivalSeal(e.by, 28), `${down(d, e.by.id)}% weaker next time`), e.by && news.glove && got(icon(Check, 20), 'Better parts fit the glovebox'),
      e.how === 'wrecked' && news.weld && el('mw-got', welds(save.welds)),
      ...news.cars.map((c) => got(carSketch(c.id, c.paints[0]!.rgb, 84), `New car: ${c.name}`)), share(run.seed))),
    el('mw-foot', button('Another night', () => { d.click('pick'); d.begin(); }, { kind: 'go', auto: true }), button('Garage', () => { d.click('page'); d.garage(); }, { kind: 'slip', icon: CarFront }), library()));
  paper(sheet); return el(`mw-page mw-end${dawn ? ' is-dawn' : ''}`, sheet);
}
