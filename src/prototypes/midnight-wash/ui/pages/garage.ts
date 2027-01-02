import { ArrowLeft, CarFront, Check, ChevronRight, CloudOff, BellRing, LayoutGrid, Lock, Moon, RotateCcw, Sunrise, Trophy, Undo2, Users, Wrench } from 'lucide';
import { h } from '../../../../lib/dom';
import { setBusy } from '../../../../lib/feedback';
import { icon } from '../../../../lib/icon';
import { carHere, fetchCar } from '../../cars/cars';
import { change } from '../../run/change';
import type { GarageCar } from '../../run/cars';
import { boxCost, buySkin, canOpen, inBox, ownsSkin, theirSkin, winsFor } from '../../run/charms';
import { type Part, partById } from '../../run/parts';
import { rivalById, RIVALS } from '../../run/rivals';
import { clockText, Run } from '../../run/run';
import { carById, CARS, gloveGrade, starters } from '../../run/save';
import { buy, cost, refund, type Upgrade, UPGRADES } from '../../run/upgrades';
import { button, el, rivalSeal, text } from '../bits';
import { card, heading, inked, offer, price, stat, tabs, type Tint } from '../kit';
import { fetchPaints, portrait, rivalPortrait } from '../portraits';
import { dab } from '../sketch';
import { changes, grade, spoken } from '../swap';
import { charmSketch, partSketch } from '../things';
import { huddle } from '../outlines';
import { charms, cred, cue, type Desk, named, pips, start, sure, traits, up } from './common';

type Tab = 'ups' | 'car' | 'people' | 'nights';
let tab: Tab = 'ups';
/** What each upgrade is painted on: the same colour as a part that goes in the same place. */
const PLACE: Record<string, Tint> = { body: 'shell', race: 'cabin', engine: 'engine', tyres: 'tyres', tank: 'air', near: 'cabin', cool: 'air', life: 'shell' };
/** Which tab the garage opens on next. */
export const openAt = (t: Tab): void => { tab = t; };
export function garagePage(d: Desk, at?: Tab): HTMLElement {
  if (at) tab = at;
  const { game } = d, s = game.save, page = inked('mw-garage', []), sheet = page.querySelector<HTMLElement>('.mw-panel')!, aside = page.querySelector<HTMLElement>('.mw-rest')!;
  let who = RIVALS.find((r) => (s.met[r.id]?.beaten ?? 0) > 0)?.id || '', peek = s.car, told = '', /** A graphic that isn't yours, on the car to look at. */ trying: number | null = null, along = -1, /** Whose file is on its way, and whose couldn't be had. */ coming = '', missed = '';
  const draw = (focus = ''): void => {
    const list = tabs<Tab>([['ups', 'Upgrades', Trophy], ['car', 'Car', CarFront], ['people', 'Rivals', Users], ['nights', 'Nights', Moon]], tab, (t) => { tab = t; told = ''; if (trying !== null) { trying = null; d.look(); } d.click('page'); draw(`#mw-tab-${t}`); });
    const old = sheet.querySelector('.mw-carpick'); if (old) along = old.scrollLeft; const top = page.dataset.tab === tab ? sheet.querySelector('.mw-scroll')?.scrollTop ?? 0 : 0; page.dataset.tab = tab;
    sheet.replaceChildren(list, tab === 'ups' ? upsHead() : tab === 'car' ? carHead() : '', el('mw-scroll', tab === 'ups' ? upsTab() : tab === 'car' ? carTab() : tab === 'people' ? peopleTab() : nightsTab()), el('mw-foot', ...(tab === 'car' && trying !== null ? tryFoot() : [start(d, 'Start the night', { kind: 'go', auto: !focus }), button('Back', () => { d.click('back'); d.home(); }, { kind: 'bare', icon: ArrowLeft })])));
    sheet.querySelector('.mw-scroll')!.scrollTop = top; cue(sheet); strip(); stand();
    aside.replaceChildren(...(tab === 'people' && who && beside() ? [leaf(who)] : []));
    if (focus) { const e = sheet.querySelector<HTMLElement>(focus); e?.focus({ preventScroll: true }); if (e?.dataset.p) e.scrollIntoView({ block: 'nearest' }); }
  };
  /** The row of cars stays where you left it, with the chosen one in sight, and a mouse wheel moves it. */
  const strip = (): void => {
    const box = sheet.querySelector<HTMLElement>('.mw-carpick'); if (!box) return; const e = box.querySelector<HTMLElement>('[aria-pressed=true]');
    const edge = (): void => { box.classList.toggle('more-l', box.scrollLeft > 4); box.classList.toggle('more-r', box.scrollWidth - box.clientWidth - box.scrollLeft > 4); };
    const fit = (): void => { if (along >= 0) box.scrollLeft = along; if (!e) { edge(); return; } const l = e.offsetLeft - box.offsetLeft, r = l + e.offsetWidth; if (l - 20 < box.scrollLeft || r + 20 > box.scrollLeft + box.clientWidth) box.scrollLeft = l - (box.clientWidth - e.offsetWidth) / 2; edge(); };
    if (page.isConnected) fit(); else requestAnimationFrame(fit); box.addEventListener('scroll', edge, { passive: true });
    box.addEventListener('wheel', (v) => { if (Math.abs(v.deltaY) <= Math.abs(v.deltaX)) return; const was = box.scrollLeft; box.scrollLeft += v.deltaY; if (box.scrollLeft !== was) v.preventDefault(); }, { passive: false });
  };
  /** On this page your car comes closer, into the room the ink leaves. */
  const stand = (): void => {
    const H = d.hero; if (!H || page.inert) return; const go = (): void => { if (page.inert || !page.isConnected) return; if (tab !== 'car') { H.want = null; return; } const W = page.clientWidth, T = page.clientHeight, o = page.getBoundingClientRect(), r = sheet.getBoundingClientRect(); if (T > W) { const t = sheet.querySelector('.mw-tabs')!.getBoundingClientRect().top - o.top - 20; H.want = { x: 0.5, y: Math.max(0.1, (t * 0.56) / T), size: Math.min(0.8, (t * 1.5) / W) }; } else { const l = (r.right - o.left + 24) / W; H.want = { x: (1 + l) / 2, y: 0.57, size: Math.min(0.5, (1 - l) * 0.86) }; } };
    if (page.isConnected) go(); else requestAnimationFrame(go);
  };
  /** What you've got for cars and graphics, and the way to the shrine. */
  const carHead = (): HTMLElement => {
    const c = boxCost(s), b = button('Visit shrine', () => { d.click('page'); d.shrine(); }, { kind: 'bare', icon: BellRing }); b.classList.add('mw-boxway'); b.dataset.id = 'box';
    if (c !== null) { const t = price(String(c), charmSketch(20), !canOpen(s)); b.append(t); b.setAttribute('aria-label', `Visit shrine, ${c} charms for a car`); } return el('mw-ups-head', charms(s.charms), h('p', { class: 'mw-live', role: 'status' }, told), b);
  };
  const carTab = (): HTMLElement => {
    const g = carById(peek), mine = s.cars.includes(peek), worn = s.paint[peek] ?? 0, on = trying ?? worn;
    const grade_ = gloveGrade(s), p = grade_ ? partById(s.glove) ?? null : null;
    // One card that says what's on the seat; it opens a page with everything you could take instead.
    const pick = offer({ id: 'pick', class: 'is-row mw-pick', tint: p ? p.slot : 'care', art: p ? partSketch(p.id, 56) : icon(grade_ ? Wrench : Lock, 24), name: p ? p.name : grade_ ? 'Choose one' : 'Buy this in Upgrades', by: p && grade(p), does: 'Starting part', foot: icon(ChevronRight, 22), label: `Starting part: ${p ? p.name : 'none'}`,
      onclick: () => { d.click('page'); if (grade_) { sheet.querySelector<HTMLElement>('[data-id=pick]')?.focus({ preventScroll: true }); d.open(startPartPage(d, peek, () => draw('[data-id=pick]'))); } else { tab = 'ups'; draw('[data-id=part]'); } } });
    if (mine) fetchPaints(peek);
    const wear = (i: number, again: string): void => { told = ''; if (ownsSkin(s, peek, i)) { trying = null; s.paint[peek] = i; game.keep(); d.look(); d.click('pick'); } else { trying = i; d.look(i); d.click('page'); } draw(again); };
    const plain = g.paints.flatMap((q, i) => (q.livery ? [] : [h('button', { type: 'button', class: 'mw-dab', 'data-p': i, 'aria-pressed': String(i === on), onclick: () => wear(i, `[data-p="${i}"]`) }, dab(q.rgb, 36, i * 7 + 3), text('span', '', q.name))]));
    const graphics = g.paints.flatMap((q, i) => { if (!q.livery) return []; const own = ownsSkin(s, peek, i);
      return [h('button', { type: 'button', class: `mw-offer mw-skin${own ? ' is-own' : ''}`, 'data-p': i, 'aria-pressed': String(i === on), 'aria-label': `${q.name}, ${own ? 'yours' : q.rival ? `beat ${rivalById(q.rival).name} ${winsFor(q.rival)} times, ${beat(q.rival)} so far` : `${q.charms} charms`}`, onclick: () => wear(i, `[data-p="${i}"]`) }, el('mw-card-art', portrait(peek, i, 104)), own ? el('mw-skin-own', icon(Check, 15)) : q.rival ? price(`${beat(q.rival)}/${winsFor(q.rival)}`, rivalSeal(rivalById(q.rival), 20), true) : price(String(q.charms), charmSketch(18), (q.charms ?? 0) > s.charms), text('b', '', q.name))]; });
    const own = mineAll(s), toEarn = CARS.filter((c) => !c.box && !s.cars.includes(c.id)), left = inBox(s).length, row = el('mw-carpick', ...own.map((c) => carCard(c, c.id === peek)), ...toEarn.map((c) => carCard(c, c.id === peek)), left > 0 && boxCard(d, left));
    const every = own.length > 4 && h('button', { type: 'button', class: 'mw-allway', 'data-id': 'all', 'aria-label': `See all ${own.length} of your cars`, onclick: () => { d.click('page'); d.open(carsPage(d, peek, (id) => { along = -1; choose(id); })); } }, icon(LayoutGrid, 22), text('span', '', `All ${own.length}`));
    return el('mw-cartab', el('mw-carrow', row, every), el('mw-carname', el('mw-carname-n', text('h3', '', g.name), h('span', { lang: 'ja', 'aria-hidden': 'true' }, g.jp)), traits(g)),
      ...(missed === peek ? [el('mw-deed', icon(CloudOff, 20), el('', text('b', '', `${g.name} couldn’t be loaded`), text('span', '', `You’re still in ${carById(s.car).name}`)), button('Try again', () => choose(peek, '[data-car]'), { kind: 'slip', icon: RotateCcw }))]
        : mine ? [el('mw-dabs-row', ...plain), graphics.length > 0 && el('mw-skins', ...graphics), pick]
        : [el('mw-deed', icon(Lock, 20), text('b', '', g.deed), progress(g.id))]));
  };
  const carCard = (c: GarageCar, on: boolean): HTMLElement => { const b = carButton(d, c, on, () => choose(c.id)); if (coming === c.id) setBusy(b.querySelector<HTMLElement>('.mw-carbtn-n')!, true); return b; };
  /** Yours: into it, as soon as it's here. Its file may have to come first, and until it has you can see that it's coming and the old one's still there. */
  const choose = (id: string, focus = `[data-car=${id}]`): void => {
    const c = carById(id), was = s.car; peek = id; trying = null; told = missed = coming = ''; d.click('page');
    if (!s.cars.includes(id)) { d.look(); draw(focus); return; }
    const here = carHere({ id }); s.car = id; game.keep(); d.look(); if (here) { draw(focus); return; }
    coming = id; told = `Loading ${c.name}`; draw(`[data-car=${id}]`);
    void fetchCar({ id }).then((ok) => {
      if (coming !== id || !page.isConnected) return; coming = ''; if (ok) told = `${c.name} is here`; else { missed = id; told = `${c.name} couldn’t be loaded`; if (s.car === id) { s.car = was; game.keep(); d.look(); } }
      if (tab === 'car') { const e = document.activeElement as HTMLElement | null; draw(sheet.contains(e) ? (e!.dataset.car ? `[data-car=${e!.dataset.car}]` : e!.dataset.p ? `[data-p="${e!.dataset.p}"]` : '') : ''); }
    });
  };
  /** Trying on a graphic you don't have: buy it, or take it off. */
  const tryFoot = (): (HTMLElement | false)[] => {
    const k = carById(peek).paints[trying!]!, c = k.charms ?? 0, whose = k.rival && rivalById(k.rival), left = whose ? winsFor(whose.id) - beat(whose.id) : 0, off = (): void => { const i = trying; trying = null; d.look(); d.click('back'); draw(`[data-p="${i}"]`); }, short = !!whose || c > s.charms;
    const buy_ = button(whose ? `Beat ${whose.name} ${left} more ${left === 1 ? 'time' : 'times'}` : short ? `You need ${c - s.charms} more charms` : `Buy for ${c} charms`, () => { const i = trying!; if (!buySkin(s, peek, i)) { d.click('deny'); return; } trying = null; s.paint[peek] = i; game.keep(); d.look(); d.click('buy'); told = `${k.name} is yours`; draw(`[data-p="${i}"]`); sheet.querySelector(`[data-p="${i}"]`)?.classList.add('bought'); }, { kind: short ? 'bare' : 'go' });
    if (short) buy_.setAttribute('aria-disabled', 'true'); else buy_.prepend(charmSketch(26)); return [buy_, button('Take it off', off, { kind: 'bare', icon: Undo2 })];
  };
  const beat = (id: string): number => s.met[id]?.beaten ?? 0;
  const progress = (id: string): HTMLElement | null => id === 'hako' ? named(pips(Math.min(3, s.delivered), 3), `${Math.min(3, s.delivered)} of 3`) : id === 'kitsune' ? el('mw-seals', ...['rin', 'ran'].map((x) => { const e = rivalSeal(rivalById(x), 30); if (!s.met[x]?.beaten) e.classList.add('is-met'); return e; })) : null;
  /** What you've got to spend, and the way back: nothing bought here is for ever. */
  const upsHead = (): HTMLElement => {
    const all = s.spent, back = all > 0 && button('Refund all', () => { if (!sure(back as HTMLElement, 'Take it all back?')) { d.click('deny'); return; } refund(s); game.keep(); d.click('buy'); told = `You got ${all} street cred back`; draw('[data-id=body]'); }, { kind: 'bare', icon: Undo2 });
    return el('mw-ups-head', cred(s.cred, 'street cred to spend'), h('p', { class: 'mw-said', role: 'status' }, told || (s.nights ? '' : 'Every night you drive earns street cred')), back);
  };
  const upsTab = (): HTMLElement => el('mw-ups', ...UPGRADES.map(upCard));
  const upCard = (u: Upgrade): HTMLElement => {
    const has = s.ups[u.id] ?? 0, c = cost(u, has), short = c !== null && c > s.cred, does = Array.isArray(u.does) ? u.does[Math.min(has, u.levels - 1)]! : u.does;
    const again = `[data-id=${u.id}]`, b = offer({ id: u.id, class: `is-row mw-up${c === null ? ' is-full' : ''}`, tint: PLACE[u.id] ?? 'care', art: partSketch(u.art, 50), name: u.name, does: does, foot: [pips(has, u.levels), c === null ? price('Max', Check, true) : price(String(c), Trophy, short)], label: `${u.name}. ${does}. Level ${has} of ${u.levels}. ${c === null ? 'Fully upgraded' : `${c} street cred`}`, onclick: () => {
      if (c === null) { d.click('deny'); told = `${u.name} is fully upgraded`; draw(again); return; }
      if (!buy(s, u.id)) { d.click('deny'); told = `You need ${c - s.cred} more street cred`; draw(again); return; }
      game.keep(); d.click('buy'); told = `${u.name}, level ${has + 1}`; draw(again); sheet.querySelector(again)?.classList.add('bought');
      if (u.id === 'part') d.open(startPartPage(d, s.car, () => draw(again)));
    } }); b.setAttribute('aria-disabled', String(c === null || short)); return b;
  };
  const peopleTab = (): HTMLElement => {
    const list = [...RIVALS].sort((a, b) => (a.boss ?? 0) - (b.boss ?? 0));
    return el('mw-people', el('mw-faces', ...list.map((r) => {
      const m = s.met[r.id], known = (m?.beaten ?? 0) > 0;
      return h('button', { type: 'button', class: `mw-face${known ? '' : m ? ' is-met' : ' is-blank'}`, 'data-w': r.id, 'aria-pressed': String(who === r.id), disabled: !m, 'aria-label': m ? `${r.name}${known ? ', beaten' : ''}` : 'Not met yet', onclick: () => { who = r.id; d.click('page'); draw(`[data-w=${r.id}]`); sheet.querySelector('.mw-leaf')?.scrollIntoView({ block: 'nearest', behavior: d.still ? 'auto' : 'smooth' }); } }, m ? rivalSeal(r, 44) : h('i', { class: 'mw-blank' }), text('span', '', m ? r.name : '?'));
    })), who && !beside() && leaf(who));
  };
  /** Room for their page next to the book, instead of under the faces. */
  const beside = (): boolean => innerWidth > 800 && innerWidth > innerHeight;
  const leaf = (id: string): HTMLElement => {
    const r = rivalById(id), m = s.met[id]!, more = up(d, id);
    return card('mw-leaf', rivalPortrait(r.id, 260, { shade: m.beaten === 0 }), el('mw-leaf-name', rivalSeal(r, 40), el('', text('h3', '', r.name), text('p', '', r.boss ? 'Boss' : 'Rival'))), el('mw-stats', stat('Won', String(m.beaten)), stat('Lost', String(m.lost)), more > 0 && stat('Stronger', `+${more}%`, 'is-worse')), prize(id));
  };
  /** What they race in, and how far you are from wearing it. */
  const prize = (id: string): HTMLElement | null => {
    const t = theirSkin(id); if (!t) return null; const n = beat(id), all = winsFor(id), got = n >= all, has = s.cars.includes(t.car.id), bar = el('mw-wins', h('i')); bar.style.setProperty('--of', String(Math.min(1, n / all)));
    return el(`mw-prize${got ? ' is-own' : ''}`, portrait(t.car.id, t.n, 84), el('', text('b', '', t.skin.name), text('small', '', got ? (has ? `Yours, for ${t.car.name}` : `Yours once you have ${t.car.name}`) : `Beat them ${all} times to get it for ${t.car.name}`), got ? null : named(el('mw-prize-n', bar, text('b', '', `${Math.min(n, all)}/${all}`)), `${n} of ${all}`)));
  };
  const nightsTab = (): HTMLElement => s.best.length ? h('ol', { class: 'mw-bestlist' }, ...s.best.map((b) => h('li', {}, named(el('mw-best-n', b.dawn ? icon(Sunrise, 26) : b.how === 'boss' && b.by ? rivalSeal(rivalById(b.by), 32) : icon(Wrench, 22)), b.dawn ? 'Sunrise' : b.how === 'boss' ? `Lost to ${rivalById(b.by ?? '').name}` : 'Wrecked'), el('mw-best-t', text('b', '', `${b.km} km`), text('span', '', b.dawn ? 'Drove till sunrise' : `${b.how === 'boss' ? 'Lost to a boss' : 'Wrecked'} at ${clockText(b.minutes)}`)))))
    : el('mw-empty', icon(Moon, 24), text('p', '', 'No nights yet'));
  page.addEventListener('turned', () => draw()); draw(); return page;
}

/** Your cars, in the order you got them. */
const mineAll = (s: Desk['game']['save']): GarageCar[] => s.cars.map(carById);
/** One car to choose: what it looks like in what it's wearing, or its outline if it isn't yours. */
function carButton(d: Desk, c: GarageCar, on: boolean, onclick: () => void): HTMLButtonElement {
  const s = d.game.save, has = s.cars.includes(c.id);
  return h('button', { type: 'button', class: `mw-offer mw-carbtn${has ? '' : ' is-locked'}`, 'data-car': c.id, 'aria-pressed': String(on), 'aria-label': `${c.name}${has ? '' : ', locked'}`, onclick }, el('mw-card-art', portrait(c.id, s.paint[c.id] ?? 0, 130, { shade: !has })), el('mw-carbtn-n', has ? null : icon(Lock, 13), text('b', '', c.name)));
}
/** The rest of them, all in one: how many are still at the shrine, and the way there. */
const boxCard = (d: Desk, left: number): HTMLElement => h('button', { type: 'button', class: 'mw-offer mw-carbtn mw-boxcard', 'data-id': 'box2', 'aria-label': `${left} more at the shrine`, onclick: () => { d.click('page'); d.shrine(); } }, el('mw-card-art', huddle(inBox(d.game.save).map((c) => c.id), 100)), el('mw-carbtn-n', icon(BellRing, 13), text('b', '', `${left} more`)));

/** Every car there is, on one page: yours to get into with one tap, then how to get the others. */
function carsPage(d: Desk, at: string, pick: (id: string) => void): HTMLElement {
  const s = d.game.save, own = mineAll(s), toEarn = CARS.filter((c) => !c.box && !s.cars.includes(c.id)), left = inBox(s).length, take = (id: string): void => { d.close(); pick(id); };
  const page = inked('mw-choosing mw-allcars', [heading('Your cars', text('span', 'mw-quiet', `${own.length} of ${CARS.length}`)), cue(el('mw-choices-in', el('mw-scroll', el('mw-cargrid', ...own.map((c) => { const b = carButton(d, c, c.id === at, () => take(c.id)); if (c.id === at) b.dataset.first = 'true'; return b; }), ...toEarn.map((c) => carButton(d, c, c.id === at, () => take(c.id))), left > 0 && boxCard({ ...d, get hero() { return d.hero; }, get mode() { return d.mode; }, get still() { return d.still; }, shrine: () => { d.close(); d.shrine(); } }, left))))),
    el('mw-foot', button('Back', () => { d.click('back'); d.close(); }, { kind: 'slip', icon: ArrowLeft }))]);
  requestAnimationFrame(() => page.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' })); return page;
}

/** Everything you could start a night with, side by side, with what each does to the car. Tapping one takes it. */
function startPartPage(d: Desk, car: string, done: () => void): HTMLElement {
  const s = d.game.save, pool = starters(s), ups = { ...s.ups };
  const take = (id: string): void => { s.glove = id; d.game.keep(); d.click('pick'); d.close(); done(); };
  const choice = (p: Part, i: number): HTMLElement => {
    const c = change(new Run(1, { car, ups }), p), on = s.glove === p.id;
    const b = offer({ id: p.id, tint: p.slot, art: [partSketch(p.id, 68), on && el('mw-choice-on', icon(Check, 17))], name: p.name, by: grade(p), does: changes(c), label: `${p.name}, ${p.tier} ${p.tier > 1 ? 'stars' : 'star'}. ${spoken(c)}`, onclick: () => take(p.id) });
    b.setAttribute('aria-pressed', String(on)); if (on || (!s.glove && i === 0)) b.dataset.first = 'true'; return b;
  };
  return inked('mw-choosing', [heading('Choose your starting part'), cue(el('mw-choices-in', el('mw-scroll', el('mw-choices', ...pool.map(choice))))),
    el('mw-foot', button('Back', () => { d.click('back'); d.close(); }, { kind: 'slip', icon: ArrowLeft }), s.glove && button('Start without one', () => take(''), { kind: 'bare' }), text('p', 'mw-quiet', 'Parts you fit on a night turn up here'))]);
}
