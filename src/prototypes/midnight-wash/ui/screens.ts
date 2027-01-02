import { ArrowLeft, CarFront, Check, ChevronDown, ChevronRight, Lock, Moon, Play, Sunrise, Trophy, Undo2, Wrench } from 'lucide';
import { h } from '../../../lib/dom';
import { icon } from '../../../lib/icon';
import type { Game } from '../game';
import { HABITS, type Part, partById, type Tag } from '../run/parts';
import { change, effects } from '../run/change';
import { clockText, Run, yen } from '../run/run';
import { rivalById, RIVALS } from '../run/rivals';
import { carById, CARS, gloveGrade, type Settings as Set_, starters } from '../run/save';
import { affordable, buy, cost, refund, spentOn, type Upgrade, UPGRADES } from '../run/upgrades';
import { button, el, flag, library, nightDots, press, rivalSeal, text } from './bits';
import { nightMap } from './map';
import { paper, under } from './paper';
import { carSketch, carSticker, dab } from './sketch';
import { changes, grade, holds, spoken, turns } from './swap';
import { partSketch } from './things';

/** What a page can ask for. */
export interface Desk { game: Game; /** Settings changed: tell sound, camera and hands. */ apply(): void; click(what: 'move' | 'pick' | 'back' | 'buy' | 'deny' | 'page'): void; /** Show another page over this one. */ open(page: HTMLElement): void; close(): void; look(): void; /** Shows which fitted part would have to go, and which set goes with it, in the row along the top. */ mark(id: string, broke?: string): void; still: boolean; begin(): void; carryOn(): void; home(): void; garage(): void; leave(): void; mode: 'keys' | 'touch' | 'pad' }

/** Starts a night. If there's one put down half way, asks first: only one can be kept. */
function start(d: Desk, name: string, o: Parameters<typeof button>[2]): HTMLButtonElement {
  const b = button(name, () => { if (d.game.kept && !sure(b, 'Lose the saved night?')) { d.click('deny'); return; } d.click('pick'); d.begin(); }, o); return b;
}
/** Asks once more, on the button itself. False the first time; goes back to its old words if you leave it be. */
function sure(b: HTMLElement, ask: string): boolean {
  if (b.dataset.sure) return true; const w = b.querySelector('span')!, was = w.textContent; b.dataset.sure = '1'; w.textContent = ask;
  setTimeout(() => { delete b.dataset.sure; w.textContent = was; }, 4000); return false;
}
/** While something that replaces a part has the pointer or the focus, that part is marked in the row along the top. */
function marks(d: Desk, box: HTMLElement): void {
  const look = (e: Event): void => { const at = (s: string): HTMLElement | null => box.querySelector<HTMLElement>(`[data-id]:is(${s})`), key = e.type.startsWith('focus'), on = (key ? at(':focus') : null) ?? at(':active') ?? at(':hover') ?? at(':focus'); d.mark(on?.dataset.off ?? '', on?.dataset.broke ?? ''); };
  for (const t of ['pointerover', 'pointerout', 'pointerdown', 'pointerup', 'pointerleave', 'focusin', 'focusout']) box.addEventListener(t, look);
}
/** How much stronger somebody has got since you first met. */
const up = (d: Desk, id: string): number => Run.up(id, d.game.save.met[id]?.beaten ?? 0, d.game.save.dawns);
/** Points, wherever they're written. */
const points = (n: number | string, word = 'points'): HTMLElement => el('mw-points', icon(Trophy, 18), text('b', '', String(n)), word && text('span', '', word));
/** An arrow over the foot of a list for as long as there's more of it below. */
function cue(sheet: HTMLElement): HTMLElement {
  const list = sheet.querySelector<HTMLElement>('.mw-scroll')!, arrow = el('mw-more', icon(ChevronDown, 20)), look = (): void => flag(arrow, 'off', list.scrollHeight - list.clientHeight - list.scrollTop < 12);
  arrow.setAttribute('aria-hidden', 'true'); list.after(arrow); list.addEventListener('scroll', look, { passive: true }); requestAnimationFrame(look); return sheet;
}
/** So many out of so many, as dabs of ink. `fresh` of them are new. */
const pips = (n: number, of: number, fresh = 0): HTMLElement => el('mw-pips', ...Array.from({ length: of }, (_, i) => h('i', { class: i < n ? 'on' : i < n + fresh ? 'on new' : '' })));
const named = (e: HTMLElement, name: string): HTMLElement => { e.setAttribute('role', 'img'); e.setAttribute('aria-label', name); return e; };
/** The car as it is right now, dents and all. */
const asItIs = (d: Desk, width: number, body?: number): HTMLElement => {
  const { run, sim, save } = d.game, c = h('canvas'), max = sim.car.stats.bodyMax, b = body ?? sim.car.body;
  carSticker(c, run.car, carById(run.car).paints[save.paint[run.car] ?? 0]!.rgb, width, Math.max(0, Math.min(1, b / max))); return named(el('mw-asitis', c), `Body ${Math.ceil(Math.max(0, b))} of ${Math.round(max)}`);
};

// ───────── title ─────────

export function titlePage(d: Desk, art: HTMLCanvasElement): HTMLElement {
  const at = d.game.kept && Run.unpack(d.game.kept)?.leg, s = d.game.save, word = h('h1', { 'aria-label': 'Midnight Wash' }); art.className = 'mw-lettering'; word.append(art);
  const ready = affordable(s), garage = button('Garage', () => { d.click('page'); tab = ready || tab === 'ups' ? 'ups' : tab; d.garage(); }, { kind: 'slip', icon: CarFront, class: `mw-to-garage${ready ? ' is-ready' : ''}` });
  if (s.points > 0) garage.append(el('mw-badge', text('b', '', String(s.points)), text('span', '', ready ? 'points to spend' : 'points')));
  return el('mw-page mw-title', word, h('span', { class: 'mw-tategaki', lang: 'ja', 'aria-hidden': 'true' }, '夜を洗う'),
    el('mw-title-do', at && nightDots(at.id), at ? button('Carry on', () => { d.click('pick'); d.carryOn(); }, { kind: 'go', auto: true, class: 'mw-start' }) : button('Start the night', () => { d.click('pick'); d.begin(); }, { kind: 'go', auto: true, class: 'mw-start' }), garage,
      el('mw-row', at && start(d, 'New night', { kind: 'bare' }), settings(d), library())));
}

// ───────── settings and pause ─────────

const settings = (d: Desk): HTMLButtonElement => { const b = button('Settings', () => { b.focus({ preventScroll: true }); d.click('page'); d.open(settingsPage(d)); }, { kind: 'bare' }); return b; };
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
  let heard = 0; const s: Set_ = d.game.save.set, did = (): void => { d.apply(); d.game.keep(); }, pct = (v: number): string => `${Math.round(v * 100)}%`;
  const unit = (u: Set_['units'], word: string): HTMLElement => { const i = h('input', { type: 'radio', name: 'mw-units', value: u, checked: s.units === u }); i.addEventListener('change', () => { s.units = u; did(); }); return h('label', { class: 'mw-seg' }, i, h('span', {}, word)); };
  return el('mw-controls',
    slider('Music', s.music, 0, 1, pct, (v) => { s.music = v; did(); }), slider('Sound', s.sound, 0, 1, pct, (v) => { s.sound = v; did(); const now = performance.now(); if (now - heard > 140) { heard = now; d.click('move'); } }), slider('Steering', s.steer, 0.6, 1.6, (v) => (v < 0.85 ? 'Slow' : v > 1.2 ? 'Fast' : 'Normal'), (v) => { s.steer = v; did(); }),
    toggle('Camera shake', s.shake, (v) => { s.shake = v; did(); }), toggle('Automatic gas', s.auto, (v) => { s.auto = v; did(); }),
    h('fieldset', { class: 'mw-units' }, h('legend', {}, 'Speed in'), unit('kmh', 'km/h'), unit('mph', 'mph')));
}
/** The one settings page, from the title and from pause. */
export function settingsPage(d: Desk): HTMLElement {
  const sheet = el('mw-sheet', text('h2', '', 'Settings'), el('mw-set-in', controls(d), hands(d.mode)), el('mw-foot', button('Done', () => { d.click('back'); d.close(); }, { kind: 'go', auto: true }))); paper(sheet); return el('mw-page mw-over mw-settings', sheet);
}
/** What everything's on, for the hands in use. */
const hands = (m: Desk['mode']): HTMLElement => {
  const rows: [Parameters<typeof press>[1], string][] = m === 'touch' ? [['steer', 'Steer'], ['boost', 'Boost'], ['slide', 'Slide'], ['flash', 'Race a rival'], ['look', 'Look back']]
    : [['steer', 'Steer'], ['go', 'Gas'], ['brake', 'Brake'], ['boost', 'Boost'], ['slide', 'Slide'], ['flash', 'Race a rival'], ['look', 'Look back']];
  return h('dl', { class: 'mw-hands' }, ...rows.map(([k, what]) => h('div', {}, h('dt', {}, press(m, k)), h('dd', {}, what))));
};
const build = (d: Desk): HTMLElement => {
  const run = d.game.run, tags = [...run.tags()].sort((a, b) => b[1] - a[1]);
  return el('mw-build', h('ul', { class: 'mw-fitted' }, ...run.fitted().map((p) => h('li', {}, partSketch(p.id, 44), el('', text('b', '', p.name), text('span', '', effects(p)))))),
    tags.some(([, n]) => n > 1) && el('mw-habits', ...tags.filter(([, n]) => n > 1).slice(0, 4).map(([t, n]) => habitLine(t, n))));
};
/** How far along a set is. Done, it says what it does. */
function habitLine(t: Tag, n: number): HTMLElement {
  const H = HABITS[t], all = Math.min(3, n), line = el(`mw-habitline${all === 3 ? ' is-on' : ''}`, pips(all, 3), text('span', '', all === 3 ? effects(H) : `One more part: ${effects(H)}`)); line.setAttribute('aria-label', `${H.word} set, ${all} of 3: ${effects(H)}`); return line;
}
export function pausePage(d: Desk, resume: () => void): HTMLElement {
  const won = d.game.run.points().reduce((t, x) => t + x.n, 0), quit = button('Give up', () => { if (!sure(quit, won ? `End it with ${won} points?` : 'End this night?')) { d.click('deny'); return; } d.click('back'); d.game.quit(); d.home(); }, { kind: 'bare' });
  const stop = d.game.kept && button('Save and quit', () => { d.click('back'); d.home(); }, { kind: 'bare' });
  const sheet = el('mw-sheet mw-wide', el('mw-head-row', text('h2', '', 'Paused'), asItIs(d, 92), text('b', 'mw-purse', `¥${yen(d.game.run.cash)}`)), build(d), el('mw-foot', button('Drive on', resume, { kind: 'go', icon: Play, auto: true }), settings(d), stop, quit));
  paper(sheet); return el('mw-page mw-over mw-pausing', sheet);
}

// ───────── the choice after a duel ─────────

export function rewardPage(d: Desk): HTMLElement {
  const { run } = d.game, w = run.reward!;
  const card = (p: Part, i: number): HTMLElement => {
    const c = change(run, p), scrap = c.off ? run.scrap(c.off) : 0;
    const b = h('button', { type: 'button', class: 'mw-part', 'data-id': p.id, 'data-off': c.off?.id ?? '', 'data-broke': c.broke.join(' '), 'aria-label': `${p.name}, ${p.tier} ${p.tier > 1 ? 'stars' : 'star'}. ${spoken(c, scrap)}`, ...(i === 0 && { 'data-first': true }), onclick: () => { if (held()) return; d.click('pick'); d.game.choose(p); } },
      turns(c, 92, scrap), el('mw-part-head', text('b', 'mw-part-name', p.name), grade(p)), changes(c)), held = holds(b, c);
    b.style.setProperty('--n', String(i)); paper(b); return b;
  };
  const leave = button(`Take ¥${yen(6000 + run.act * 2000)} instead`, () => { d.click('buy'); d.game.choose(null); }, { kind: 'slip' });
  const page = el('mw-page mw-reward', el('mw-reward-head', rivalSeal(w.rival, 46), text('h2', '', 'You won. Take a part')), el('mw-parts', ...w.theirs.map(card)), leave); marks(d, page); return page;
}

// ───────── parking area ─────────

const LOOK: Record<string, string> = { coffee: 'espresso' };
export function parkingPage(d: Desk): HTMLElement {
  const { run, sim } = d.game, shop = run.shop!, sheet = el('mw-sheet mw-dock'); paper(sheet);
  const draw = (said = '', keep = ''): void => {
    const ware = (x: { part: Part; price: number; sold: boolean }): HTMLElement => {
      const p = x.part; if (x.sold) return item(p.id, p.name, '', x.price, true);
      // The tag is what you really pay: the old part's scrap is already off it.
      const c = change(run, p), pay = run.toPay(x), poor = pay > run.cash;
      const b = h('button', { type: 'button', class: 'mw-ware is-part', 'data-id': p.id, 'data-off': c.off?.id ?? '', 'data-broke': c.broke.join(' '), 'aria-disabled': String(poor), 'aria-label': `${p.name}, ${p.tier} ${p.tier > 1 ? 'stars' : 'star'}. ${spoken(c)} ${pay < 0 ? `You get ¥${yen(-pay)}` : `¥${yen(pay)}`}`, onclick: () => { if (held() || !seen(b)) return; get(p.id, poor ? `You need ¥${yen(pay - run.cash)} more` : ''); } },
        turns(c, 62), el('mw-ware-text', text('b', '', p.name), grade(p)), text('b', 'mw-price', `${pay < 0 ? '+' : ''}¥${yen(Math.abs(pay))}`), changes(c)), held = holds(b, c); return b;
    };
    const get = (id: string, why: string): void => { if (why) { d.click('deny'); say(why); return; } const out = run.buy(id, sim); if (out) { d.click('buy'); draw(out, id); } };
    const item = (id: string, name: string, does: string, price: number, sold: boolean, why = ''): HTMLElement => {
      const no = why || (price > run.cash ? `You need ¥${yen(price - run.cash)} more` : '');
      return h('button', { type: 'button', class: `mw-ware${sold ? ' is-sold' : ''}`, 'data-id': id, 'aria-disabled': String(sold || !!no), 'aria-label': `${name}. ${does && `${does}. `}${sold ? 'Bought' : `¥${yen(price)}`}`, onclick: () => { if (sold) d.click('deny'); else get(id, no); } },
        partSketch(LOOK[id] ?? id, 44), el('mw-ware-text', text('b', '', name), does && text('span', '', does)), sold ? icon(Check, 20) : text('b', 'mw-price', `¥${yen(price)}`));
    };
    /** Nobody buys a swap they can't see the whole of: the first press brings it into view. */
    const seen = (b: HTMLElement): boolean => { const a = b.getBoundingClientRect(), s = sheet.querySelector('.mw-scroll')!.getBoundingClientRect(); if (a.height > s.height || (a.top >= s.top - 4 && a.bottom <= s.bottom + 4)) return true; b.scrollIntoView({ block: 'nearest', behavior: d.still ? 'auto' : 'smooth' }); return false; };
    const say = (w: string): void => { sheet.querySelector('.mw-said')!.replaceChildren(w); };
    const whole = sim.car.body > sim.car.stats.bodyMax - 1, top = sheet.querySelector('.mw-scroll')?.scrollTop ?? 0;
    const parts = shop.parts.map(ware);
    const items = shop.items.map((i) => item(i.id, i.name, i.does, i.price, i.sold, (i.id === 'patch' || i.id === 'full') && whole ? 'No damage to repair' : ''));
    sheet.replaceChildren(under(sheet),
      el('mw-head-row', text('h2', '', 'Rest area'), asItIs(d, 96), text('b', 'mw-purse', `¥${yen(run.cash)}`)),
      el('mw-scroll', el('mw-wares', ...parts), el('mw-wares is-small', ...items)),
      el('mw-foot', button('Drive on', () => { d.click('pick'); d.leave(); }, { kind: 'go', auto: !keep }), h('p', { class: 'mw-said', role: 'status' }, said)));
    sheet.querySelector('.mw-scroll')!.scrollTop = top;
    if (keep) /* You stay on what you bought: the next press must never buy something else. */ sheet.querySelector<HTMLElement>(`[data-id="${keep}"]`)?.focus({ preventScroll: true });
  };
  draw(); marks(d, sheet); return el('mw-page mw-parking', sheet);
}

// ───────── garage ─────────

type Tab = 'ups' | 'car' | 'people' | 'nights';
let tab: Tab = 'ups';
export function garagePage(d: Desk, at?: Tab): HTMLElement {
  if (at) tab = at;
  const { game } = d, s = game.save, sheet = el('mw-sheet mw-dock mw-garage-sheet'), aside = el('mw-aside'), names: Record<Tab, string> = { ups: 'Upgrades', car: 'Car', people: 'Rivals', nights: 'Nights' }; paper(sheet);
  let who = RIVALS.find((r) => (s.met[r.id]?.beaten ?? 0) > 0)?.id || '', peek = s.car, told = '';
  const draw = (focus = ''): void => {
    const tabs = el('mw-tabs', ...(Object.keys(names) as Tab[]).map((t) => h('button', { type: 'button', role: 'tab', id: `mw-tab-${t}`, 'aria-selected': String(t === tab), class: 'mw-tab', onclick: () => { tab = t; d.click('page'); draw(`#mw-tab-${t}`); } }, names[t]))); tabs.setAttribute('role', 'tablist');
    const top = focus.startsWith('[data-u') ? sheet.querySelector('.mw-scroll')?.scrollTop ?? 0 : 0; flag(sheet, 'is-ups', tab === 'ups');
    sheet.replaceChildren(under(sheet), tabs, tab === 'ups' ? upsHead() : '', el('mw-scroll', tab === 'ups' ? upsTab() : tab === 'car' ? carTab() : tab === 'people' ? peopleTab() : nightsTab()), el('mw-foot', start(d, 'Start the night', { kind: 'go', auto: !focus }), button('Back', () => { d.click('back'); d.home(); }, { kind: 'bare', icon: ArrowLeft })));
    sheet.querySelector('.mw-scroll')!.scrollTop = top; cue(sheet);
    const side = tab === 'people' && who && beside() ? leaf(who) : null; if (side) paper(side); aside.replaceChildren(...(side ? [side] : []));
    if (focus) sheet.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  };
  const carTab = (): HTMLElement => {
    const g = carById(peek), mine = s.cars.includes(peek), paint = s.paint[peek] ?? 0;
    const grade_ = gloveGrade(s), p = grade_ ? partById(s.glove) ?? null : null;
    // One row that says what's on the seat; it opens a page with everything you could take instead.
    const pick = h('button', { type: 'button', class: 'mw-pick', id: 'mw-pick', onclick: () => { d.click('page'); if (grade_) { sheet.querySelector<HTMLElement>('#mw-pick')?.focus({ preventScroll: true }); d.open(startPartPage(d, peek, () => draw('#mw-pick'))); } else { tab = 'ups'; draw('[data-u=part]'); } } },
      p ? partSketch(p.id, 56) : h('i', { class: 'mw-pick-none' }, icon(grade_ ? Wrench : Lock, 20)), el('mw-pick-text', text('span', '', 'Starting part'), text('b', '', p ? p.name : grade_ ? 'Choose one' : 'Buy this in Upgrades'), p && grade(p)), icon(ChevronRight, 20));
    return el('mw-cartab', el('mw-carpick', ...CARS.map((c) => {
      const has = s.cars.includes(c.id), art = carSketch(c.id, has ? c.paints[s.paint[c.id] ?? 0]!.rgb : [0.72, 0.68, 0.58], 92, has ? 'all' : 'pencil');
      return h('button', { type: 'button', class: `mw-carbtn${has ? '' : ' is-locked'}`, 'data-car': c.id, 'aria-pressed': String(peek === c.id), 'aria-label': `${c.name}${has ? '' : ', locked'}`, onclick: () => { peek = c.id; if (has) { s.car = c.id; game.keep(); d.look(); } d.click('page'); draw(`[data-car=${c.id}]`); } }, art, el('mw-carbtn-n', has ? null : icon(Lock, 13), text('span', '', c.name)));
    })), el('mw-carname', text('h2', '', g.name)), text('p', 'mw-trait', g.trait),
      mine ? el('mw-dabs-row', ...g.paints.map((p, i) => h('button', { type: 'button', class: 'mw-dab', 'data-p': i, 'aria-pressed': String(i === paint), onclick: () => { s.paint[peek] = i; game.keep(); d.look(); d.click('pick'); draw(`[data-p="${i}"]`); } }, dab(p.rgb, 36, i * 7 + 3), text('span', '', p.name))))
        : el('mw-line mw-deed', icon(Lock, 18), text('b', '', g.deed), progress(g.id)),
      mine && pick);
  };
  const progress = (id: string): HTMLElement | null => id === 'hako' ? named(pips(Math.min(3, s.delivered), 3), `${Math.min(3, s.delivered)} of 3`) : id === 'kitsune' ? el('mw-seals', ...['rin', 'ran'].map((x) => { const e = rivalSeal(rivalById(x), 30); if (!s.met[x]?.beaten) e.classList.add('is-met'); return e; })) : null;
  /** What you've got to spend, and the way back: nothing bought here is for ever. */
  const upsHead = (): HTMLElement => {
    const all = spentOn(s.ups), back = all > 0 && button('Refund all', () => { if (!sure(back as HTMLElement, 'Take it all back?')) { d.click('deny'); return; } refund(s); game.keep(); d.click('buy'); told = `You got ${all} points back`; draw('[data-u=body]'); }, { kind: 'bare', icon: Undo2 });
    return el('mw-ups-head', points(s.points, 'points to spend'), h('p', { class: 'mw-said', role: 'status' }, told || (s.nights ? '' : 'Every night you drive earns points')), back);
  };
  const upsTab = (): HTMLElement => el('mw-ups', ...UPGRADES.map(upCard));
  const upCard = (u: Upgrade): HTMLElement => {
    const has = s.ups[u.id] ?? 0, c = cost(u, has), short = c !== null && c > s.points, does = Array.isArray(u.does) ? u.does[Math.min(has, u.levels - 1)]! : u.does;
    return h('button', { type: 'button', class: `mw-up${c === null ? ' is-full' : short ? ' is-short' : ''}`, 'data-u': u.id, 'aria-disabled': String(c === null || short), 'aria-label': `${u.name}. ${does}. Level ${has} of ${u.levels}. ${c === null ? 'Fully upgraded' : `${c} points`}`, onclick: () => {
      if (c === null) { d.click('deny'); told = `${u.name} is fully upgraded`; draw(`[data-u=${u.id}]`); return; }
      if (!buy(s, u.id)) { d.click('deny'); told = `You need ${c - s.points} more points`; draw(`[data-u=${u.id}]`); return; }
      game.keep(); d.click('buy'); told = `${u.name}, level ${has + 1}`; draw(`[data-u=${u.id}]`); sheet.querySelector(`[data-u=${u.id}]`)?.classList.add('bought');
      if (u.id === 'part') d.open(startPartPage(d, s.car, () => draw('[data-u=part]')));
    } }, partSketch(u.art, 50), el('mw-up-text', text('b', '', u.name), text('span', '', does)), pips(has, u.levels), (c === null ? el('mw-up-max', icon(Check, 16), text('span', '', 'Max')) : el('mw-price', icon(Trophy, 14), text('span', '', String(c)))));
  };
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
    const r = rivalById(id), m = s.met[id]!, more = up(d, id);
    return el('mw-leaf', carSketch(r.car, r.paint, 190, m.beaten > 0 ? 'all' : 'pencil'), el('mw-leaf-name', rivalSeal(r, 34), text('h3', '', r.name)), r.boss && text('p', '', 'Boss'), text('p', '', `You won ${m.beaten}, lost ${m.lost}`), more > 0 && text('p', 'mw-bad', `${more}% stronger now`));
  };
  const nightsTab = (): HTMLElement => s.best.length ? h('ol', { class: 'mw-bestlist' }, ...s.best.map((b) => h('li', {}, named(el('mw-best-n', b.dawn ? icon(Sunrise, 26) : b.how === 'boss' && b.by ? rivalSeal(rivalById(b.by), 32) : icon(Wrench, 22)), b.dawn ? 'Sunrise' : b.how === 'boss' ? `Lost to ${rivalById(b.by ?? '').name}` : 'Wrecked'), el('mw-best-t', text('b', '', `${b.km} km`), text('span', '', b.dawn ? 'Drove till sunrise' : `${b.how === 'boss' ? 'Lost to a boss' : 'Wrecked'} at ${clockText(b.minutes)}`)))))
    : el('mw-empty', icon(Moon, 24), text('p', '', 'No nights yet'));
  draw(); return el('mw-page mw-garage', sheet, aside);
}

/** Everything you could start a night with, side by side, with what each does to the car. Tapping one takes it. */
function startPartPage(d: Desk, car: string, done: () => void): HTMLElement {
  const s = d.game.save, pool = starters(s), ups = { ...s.ups }, sheet = el('mw-sheet mw-chooser'); paper(sheet);
  const take = (id: string): void => { s.glove = id; d.game.keep(); d.click('pick'); d.close(); done(); };
  const card = (p: Part, i: number): HTMLElement => {
    const c = change(new Run(1, { car, ups }), p), on = s.glove === p.id;
    return h('button', { type: 'button', class: 'mw-choice', 'aria-pressed': String(on), 'aria-label': `${p.name}, ${p.tier} ${p.tier > 1 ? 'stars' : 'star'}. ${spoken(c)}`, ...((on || (!s.glove && i === 0)) && { 'data-first': true }), onclick: () => take(p.id) },
      partSketch(p.id, 62), el('mw-choice-head', text('b', '', p.name), grade(p)), on && el('mw-choice-on', icon(Check, 16)), changes(c));
  };
  sheet.append(text('h2', '', 'Choose your starting part'), el('mw-scroll', el('mw-choices', ...pool.map(card))),
    el('mw-foot', button('Back', () => { d.click('back'); d.close(); }, { kind: 'slip', icon: ArrowLeft }), s.glove && button('Start without one', () => take(''), { kind: 'bare' }), text('p', 'mw-quiet mw-chooser-note', 'Parts you fit on a night turn up here')));
  return el('mw-page mw-over mw-choosing', cue(sheet));
}

// ───────── endings ─────────

/** The sun comes up, and it says so: you won. It goes on when you do, or by itself once you've had a good look. */
export function dawnPage(d: Desk, next: () => void): HTMLElement {
  const box = el('mw-page mw-dawn', el('mw-dawn-say', text('h2', '', 'You made it!'), text('p', '', 'You drove all night and reached the sunrise.'))); let went = false;
  const on = (): void => { if (went || (!box.isConnected && timer)) return; went = true; clearTimeout(timer); next(); };
  const timer = d.still ? 0 : window.setTimeout(on, 14000); box.append(button('Continue', on, { kind: 'bare', auto: true, class: 'mw-dawn-on' })); return box;
}

export function endPage(d: Desk): HTMLElement {
  const { run, news } = d.game, e = run.ended ?? { how: 'wrecked' as const, at: '0' }, dawn = e.how === 'dawn', names = run.beaten.map((id) => rivalById(id));
  const flat = innerHeight <= 480 && innerWidth >= 600, wide = innerWidth > 760 || flat, mw = wide ? Math.min(600, innerWidth * 0.48) : Math.min(420, innerWidth - 84), mh = wide ? Math.min(340, innerHeight - (flat ? 142 : 190)) : Math.min(240, innerHeight * 0.28);
  const map = named(nightMap(run.trail, mw, mh, run.ended, run.seed), `A map of the ${run.trail.length} roads you drove`), hit = e.how === 'wrecked' && e.blow?.what;
  const got = (art: Node, words: string, gain = ''): HTMLElement => el('mw-line mw-gain', art, el('', text('b', '', words), gain && text('span', '', gain)));
  const won = run.points(), total = won.reduce((t, x) => t + x.n, 0), spend = affordable(d.game.save), why = dawn ? 'You reached sunrise and beat the night' : e.by ? `${e.by.name} beat you` : hit;
  const garage = button(spend ? 'Spend your points' : 'Garage', () => { d.click('page'); if (spend) tab = 'ups'; d.garage(); }, { kind: spend ? 'go' : 'slip', icon: spend ? undefined : CarFront, auto: spend }), again = button('Another night', () => { d.click('pick'); d.begin(); }, { kind: spend ? 'slip' : 'go', auto: !spend });
  const sheet = el('mw-sheet mw-ledger', el('mw-ledger-in', el('mw-map', map),
    el('mw-tale', el('mw-end-head', e.by && rivalSeal(e.by, 46), el('', text('h2', '', dawn ? 'Night complete' : e.how === 'boss' ? 'The boss won' : 'Wrecked'), why && text('p', 'mw-quiet', why)), !e.by && asItIs(d, 104, dawn ? undefined : 0)),
      // What tonight was worth, a line for each thing you did, and what you've got to spend now.
      total > 0 && el('mw-worth', h('ul', {}, ...won.map((x) => h('li', {}, text('span', '', x.what), text('b', '', `+${x.n}`)))), el('mw-worth-all', text('span', '', 'Points earned'), points(total, ''))),
      names.length > 0 && el('mw-line mw-beaten', text('span', '', 'Beaten'), named(el('mw-seals', ...names.map((r) => rivalSeal(r, 28))), names.map((r) => r.name).join(', '))),
      ...news.cars.map((c) => got(carSketch(c.id, c.paints[0]!.rgb, 84), `New car: ${c.name}`)))),
    el('mw-foot', ...(spend ? [garage, again] : [again, garage]), library()));
  paper(sheet); return el(`mw-page mw-end${dawn ? ' is-dawn' : ''}`, sheet);
}
