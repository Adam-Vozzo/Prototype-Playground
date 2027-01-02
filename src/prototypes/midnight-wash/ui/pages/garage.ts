import { ArrowLeft, CarFront, Check, ChevronRight, Lock, Moon, Sunrise, Trophy, Undo2, Users, Wrench } from 'lucide';
import { h } from '../../../../lib/dom';
import { icon } from '../../../../lib/icon';
import { change } from '../../run/change';
import { type Part, partById } from '../../run/parts';
import { rivalById, RIVALS } from '../../run/rivals';
import { clockText, Run } from '../../run/run';
import { carById, CARS, gloveGrade, starters } from '../../run/save';
import { buy, cost, refund, spentOn, type Upgrade, UPGRADES } from '../../run/upgrades';
import { button, el, rivalSeal, text } from '../bits';
import { card, heading, inked, offer, price, stat, tabs, type Tint } from '../kit';
import { fetchPaints, portrait, rivalPortrait } from '../portraits';
import { dab } from '../sketch';
import { changes, grade, spoken } from '../swap';
import { partSketch } from '../things';
import { cue, type Desk, named, pips, points, start, sure, up } from './common';

type Tab = 'ups' | 'car' | 'people' | 'nights';
let tab: Tab = 'ups';
/** What each upgrade is painted on: the same colour as a part that goes in the same place. */
const PLACE: Record<string, Tint> = { body: 'shell', race: 'cabin', engine: 'engine', tyres: 'tyres', tank: 'air', near: 'cabin', cool: 'air', life: 'shell' };
/** Which tab the garage opens on next. */
export const openAt = (t: Tab): void => { tab = t; };
export function garagePage(d: Desk, at?: Tab): HTMLElement {
  if (at) tab = at;
  const { game } = d, s = game.save, page = inked('mw-garage', []), sheet = page.querySelector<HTMLElement>('.mw-panel')!, aside = page.querySelector<HTMLElement>('.mw-rest')!;
  let who = RIVALS.find((r) => (s.met[r.id]?.beaten ?? 0) > 0)?.id || '', peek = s.car, told = '';
  const draw = (focus = ''): void => {
    const list = tabs<Tab>([['ups', 'Upgrades', Trophy], ['car', 'Car', CarFront], ['people', 'Rivals', Users], ['nights', 'Nights', Moon]], tab, (t) => { tab = t; d.click('page'); draw(`#mw-tab-${t}`); });
    const top = focus.startsWith('[data-id') ? sheet.querySelector('.mw-scroll')?.scrollTop ?? 0 : 0; page.dataset.tab = tab;
    sheet.replaceChildren(list, tab === 'ups' ? upsHead() : '', el('mw-scroll', tab === 'ups' ? upsTab() : tab === 'car' ? carTab() : tab === 'people' ? peopleTab() : nightsTab()), el('mw-foot', start(d, 'Start the night', { kind: 'go', auto: !focus }), button('Back', () => { d.click('back'); d.home(); }, { kind: 'bare', icon: ArrowLeft })));
    sheet.querySelector('.mw-scroll')!.scrollTop = top; cue(sheet);
    aside.replaceChildren(...(tab === 'people' && who && beside() ? [leaf(who)] : []));
    if (focus) sheet.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  };
  const carTab = (): HTMLElement => {
    const g = carById(peek), mine = s.cars.includes(peek), paint = s.paint[peek] ?? 0;
    const grade_ = gloveGrade(s), p = grade_ ? partById(s.glove) ?? null : null;
    // One card that says what's on the seat; it opens a page with everything you could take instead.
    const pick = offer({ id: 'pick', class: 'is-row mw-pick', tint: p ? p.slot : 'care', art: p ? partSketch(p.id, 56) : icon(grade_ ? Wrench : Lock, 24), name: p ? p.name : grade_ ? 'Choose one' : 'Buy this in Upgrades', by: p && grade(p), does: 'Starting part', foot: icon(ChevronRight, 22), label: `Starting part: ${p ? p.name : 'none'}`,
      onclick: () => { d.click('page'); if (grade_) { sheet.querySelector<HTMLElement>('[data-id=pick]')?.focus({ preventScroll: true }); d.open(startPartPage(d, peek, () => draw('[data-id=pick]'))); } else { tab = 'ups'; draw('[data-id=part]'); } } });
    if (mine) fetchPaints(peek);
    return el('mw-cartab', el('mw-carpick', ...CARS.map((c) => {
      const has = s.cars.includes(c.id);
      return h('button', { type: 'button', class: `mw-offer mw-carbtn${has ? '' : ' is-locked'}`, 'data-car': c.id, 'aria-pressed': String(peek === c.id), 'aria-label': `${c.name}${has ? '' : ', locked'}`, onclick: () => { peek = c.id; if (has) { s.car = c.id; game.keep(); d.look(); } d.click('page'); draw(`[data-car=${c.id}]`); } }, el('mw-card-art', portrait(c.id, s.paint[c.id] ?? 0, 130, { shade: !has })), el('mw-carbtn-n', has ? null : icon(Lock, 13), text('b', '', c.name)));
    })), el('mw-carname', heading(g.name), text('p', '', g.trait)),
      mine ? el('mw-dabs-row', ...g.paints.map((p, i) => h('button', { type: 'button', class: 'mw-dab', 'data-p': i, 'aria-pressed': String(i === paint), onclick: () => { s.paint[peek] = i; game.keep(); d.look(); d.click('pick'); draw(`[data-p="${i}"]`); } }, dab(p.rgb, 36, i * 7 + 3), text('span', '', p.name))))
        : el('mw-deed', icon(Lock, 20), text('b', '', g.deed), progress(g.id)),
      mine && pick);
  };
  const progress = (id: string): HTMLElement | null => id === 'hako' ? named(pips(Math.min(3, s.delivered), 3), `${Math.min(3, s.delivered)} of 3`) : id === 'kitsune' ? el('mw-seals', ...['rin', 'ran'].map((x) => { const e = rivalSeal(rivalById(x), 30); if (!s.met[x]?.beaten) e.classList.add('is-met'); return e; })) : null;
  /** What you've got to spend, and the way back: nothing bought here is for ever. */
  const upsHead = (): HTMLElement => {
    const all = spentOn(s.ups), back = all > 0 && button('Refund all', () => { if (!sure(back as HTMLElement, 'Take it all back?')) { d.click('deny'); return; } refund(s); game.keep(); d.click('buy'); told = `You got ${all} points back`; draw('[data-id=body]'); }, { kind: 'bare', icon: Undo2 });
    return el('mw-ups-head', points(s.points, 'points to spend'), h('p', { class: 'mw-said', role: 'status' }, told || (s.nights ? '' : 'Every night you drive earns points')), back);
  };
  const upsTab = (): HTMLElement => el('mw-ups', ...UPGRADES.map(upCard));
  const upCard = (u: Upgrade): HTMLElement => {
    const has = s.ups[u.id] ?? 0, c = cost(u, has), short = c !== null && c > s.points, does = Array.isArray(u.does) ? u.does[Math.min(has, u.levels - 1)]! : u.does;
    const again = `[data-id=${u.id}]`, b = offer({ id: u.id, class: `is-row mw-up${c === null ? ' is-full' : ''}`, tint: PLACE[u.id] ?? 'care', art: partSketch(u.art, 50), name: u.name, does: does, foot: [pips(has, u.levels), c === null ? price('Max', Check, true) : price(String(c), Trophy, short)], label: `${u.name}. ${does}. Level ${has} of ${u.levels}. ${c === null ? 'Fully upgraded' : `${c} points`}`, onclick: () => {
      if (c === null) { d.click('deny'); told = `${u.name} is fully upgraded`; draw(again); return; }
      if (!buy(s, u.id)) { d.click('deny'); told = `You need ${c - s.points} more points`; draw(again); return; }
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
    return card('mw-leaf', rivalPortrait(r.id, 260, { shade: m.beaten === 0 }), el('mw-leaf-name', rivalSeal(r, 40), el('', text('h3', '', r.name), text('p', '', r.boss ? 'Boss' : 'Rival'))), el('mw-stats', stat('Won', String(m.beaten)), stat('Lost', String(m.lost)), more > 0 && stat('Stronger', `+${more}%`, 'is-worse')));
  };
  const nightsTab = (): HTMLElement => s.best.length ? h('ol', { class: 'mw-bestlist' }, ...s.best.map((b) => h('li', {}, named(el('mw-best-n', b.dawn ? icon(Sunrise, 26) : b.how === 'boss' && b.by ? rivalSeal(rivalById(b.by), 32) : icon(Wrench, 22)), b.dawn ? 'Sunrise' : b.how === 'boss' ? `Lost to ${rivalById(b.by ?? '').name}` : 'Wrecked'), el('mw-best-t', text('b', '', `${b.km} km`), text('span', '', b.dawn ? 'Drove till sunrise' : `${b.how === 'boss' ? 'Lost to a boss' : 'Wrecked'} at ${clockText(b.minutes)}`)))))
    : el('mw-empty', icon(Moon, 24), text('p', '', 'No nights yet'));
  page.addEventListener('turned', () => draw()); draw(); return page;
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
