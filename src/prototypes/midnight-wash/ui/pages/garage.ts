import { ArrowLeft, Check, ChevronRight, Lock, Moon, Sunrise, Trophy, Undo2, Wrench } from 'lucide';
import { h } from '../../../../lib/dom';
import { icon } from '../../../../lib/icon';
import { change } from '../../run/change';
import { type Part, partById } from '../../run/parts';
import { rivalById, RIVALS } from '../../run/rivals';
import { clockText, Run } from '../../run/run';
import { carById, CARS, gloveGrade, starters } from '../../run/save';
import { buy, cost, refund, spentOn, type Upgrade, UPGRADES } from '../../run/upgrades';
import { button, el, flag, rivalSeal, text } from '../bits';
import { paper, under } from '../paper';
import { carSketch, dab } from '../sketch';
import { changes, grade, spoken } from '../swap';
import { partSketch } from '../things';
import { type Desk, start, sure, up, points, cue, pips, named } from './common';

type Tab = 'ups' | 'car' | 'people' | 'nights';
let tab: Tab = 'ups';
/** Which tab the garage opens on next. */
export const openAt = (t: Tab): void => { tab = t; };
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
