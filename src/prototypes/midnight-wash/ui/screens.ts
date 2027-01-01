import { ArrowLeft, CarFront, Check, ChevronDown, Lock, Moon, Play, RotateCcw, Wrench } from 'lucide';
import { h } from '../../../lib/dom';
import { icon } from '../../../lib/icon';
import type { Game } from '../game';
import { SUNRISE_AGAIN, SUNRISE_FIRST, GOODNIGHT, HOME, THANKS } from '../run/pager';
import { HABITS, type Part, partById, PARTS, SLOTS } from '../run/parts';
import { legNo, LEGS } from '../run/night';
import { clockText, Run, WEAK, WELD, WELDS, yen } from '../run/run';
import { after } from '../run/wreck';
import { CREWS, rivalById, RIVALS } from '../run/rivals';
import { carById, CARS, gloveGrade, type Settings as Set_ } from '../run/save';
import { button, el, library, partText, press, stamp, text, tier } from './bits';
import { pagerFace, placeName } from './hud';
import { nightMap } from './map';
import { REST } from '../world/parking/names';
import { carSketch, dab } from './sketch';

/** What a page can ask for. */
export interface Desk { game: Game; /** Settings changed: tell sound, camera and hands. */ apply(): void; click(what: 'move' | 'pick' | 'back' | 'buy' | 'deny' | 'page' | 'pager'): void; /** Show another page over this one. */ open(page: HTMLElement): void; close(): void; look(): void; still: boolean; begin(seed?: number): void; carryOn(): void; home(): void; garage(): void; leave(): void; mode: 'keys' | 'touch' | 'pad' }

const heading = (words: string, sub?: string): HTMLElement => el('mw-head', text('h2', '', words), sub ? text('p', 'mw-sub', sub) : null);

/** Starts a night. If there's one put down half way, asks first: only one can be kept. */
function start(d: Desk, name: string, o: Parameters<typeof button>[2], seed?: number): HTMLButtonElement {
  const b = button(name, () => { if (d.game.kept && !sure(b, 'Drop the one you kept?')) { d.click('deny'); return; } d.click('pick'); d.begin(seed); }, o); return b;
}
/** Asks once more, on the button itself. False the first time; goes back to its old words if you leave it be. */
function sure(b: HTMLElement, ask: string): boolean {
  if (b.dataset.sure) return true; const w = b.querySelector('span')!, was = w.textContent; b.dataset.sure = '1'; w.textContent = ask;
  setTimeout(() => { delete b.dataset.sure; w.textContent = was; }, 4000); return false;
}
/** What losing to somebody was worth. */
const down = (d: Desk, id: string): number => { const m = d.game.save.met[id]; return m ? Run.down(id, m.beaten + m.lost, m.beaten) : 0; };
const welds = (n: number): string => `${n} of ${WELDS} welds from the tow truck driver. Takes ${Math.round(n * WELD * 100)}% less damage.`;

// ───────── title ─────────

export function titlePage(d: Desk, art: HTMLCanvasElement): HTMLElement {
  const kept = d.game.kept, at = kept && Run.unpack(kept)?.leg;
  const s = d.game.save, word = h('h1', { 'aria-label': 'Midnight Wash' }); art.className = 'mw-lettering'; word.append(art);
  return el('mw-page mw-title', word, h('span', { class: 'mw-tategaki', lang: 'ja', 'aria-hidden': 'true' }, '夜を洗う'),
    el('mw-title-do', at ? button('Carry on', () => { d.click('pick'); d.carryOn(); }, { kind: 'go', auto: true, class: 'mw-start' }) : button('Start the night', () => { d.click('pick'); d.begin(); }, { kind: 'go', auto: true, class: 'mw-start' }),
      at && text('p', 'mw-kept', `${clockText(at.clock)}, ${placeName(at)}, road ${legNo(at.id)} of ${LEGS}`),
      el('mw-row', at && start(d, 'New night', { kind: 'bare' }), s.nights > 0 && button('Garage', () => { d.click('page'); d.garage(); }, { kind: 'bare' }), button('Settings', () => { d.click('page'); d.open(settingsPage(d)); }, { kind: 'bare' }), library())),
    s.nights > 0 && text('p', 'mw-tally', `${s.nights} ${s.nights === 1 ? 'night' : 'nights'} out, ${s.dawns} ${s.dawns === 1 ? 'sunrise' : 'sunrises'}`));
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
    slider('Music', s.music, 0, 1, pct, (v) => { s.music = v; did(); }), slider('Engine and road', s.sound, 0, 1, pct, (v) => { s.sound = v; did(); }), slider('Steering', s.steer, 0.6, 1.6, (v) => (v < 0.85 ? 'Calm' : v > 1.2 ? 'Twitchy' : 'Normal'), (v) => { s.steer = v; did(); }),
    toggle('Camera shake', s.shake, (v) => { s.shake = v; did(); }), toggle('Drive without holding the throttle', s.auto, (v) => { s.auto = v; did(); }),
    h('fieldset', { class: 'mw-units' }, h('legend', {}, 'Speed in'), unit('kmh', 'km/h'), unit('mph', 'mph')));
}
export function settingsPage(d: Desk): HTMLElement {
  return el('mw-page mw-over mw-settings', el('mw-sheet', heading('Settings'), controls(d), el('mw-foot', button('Done', () => { d.click('back'); d.close(); }, { kind: 'go', auto: true }), library())));
}
/** What everything's on, for the hands in use. */
const hands = (m: Desk['mode']): HTMLElement => {
  const rows: [Parameters<typeof press>[1], string][] = m === 'touch' ? [['steer', 'Steers'], ['brake', 'Slows. With hard steering, slides'], ['boost', 'Spends nerve on speed'], ['flash', 'Starts a duel']]
    : [['steer', 'Steer'], ['go', 'Drive'], ['brake', 'Brake'], ['boost', 'Boost'], ['slide', 'Slide'], ['flash', 'Start a duel'], ['look', 'Look back']];
  return h('dl', { class: `mw-hands is-${m}` }, ...rows.map(([k, what]) => h('div', {}, h('dt', {}, press(m, k)), h('dd', {}, what))));
};
const under = (d: Desk): HTMLElement => el('', text('h3', 'mw-hands-h', 'Under your hands'), hands(d.mode));
const build = (d: Desk): HTMLElement => {
  const run = d.game.run, fitted = run.fitted(), tags = [...run.tags()].sort((a, b) => b[1] - a[1]);
  return el('mw-build', text('h3', '', 'On the car'), fitted.length ? h('ul', { class: 'mw-fitted' }, ...fitted.map((p) => h('li', {}, el('mw-fit-top', text('b', '', p.name), text('small', '', SLOTS[p.slot].name)), text('span', '', p.does)))) : text('p', 'mw-quiet', 'Nothing yet. Beat somebody and take something of theirs.'),
    tags.length > 0 && el('mw-habits', text('h3', '', 'Habits'), ...tags.slice(0, 5).map(([t, n]) => habitLine(t, n))));
};
function habitLine(t: keyof typeof HABITS, n: number, plus = 0, brief = false): HTMLElement {
  const H = HABITS[t], full = n + plus >= 3;
  return el(`mw-habitline${full ? ' is-on' : ''}`, el('mw-pips', ...[0, 1, 2].map((i) => h('i', { class: i < n ? 'on' : i < n + plus ? 'on new' : '' }))), text('span', '', ...(brief && full ? ['Completes ', text('b', '', H.name)] : [text('b', '', full ? H.name : H.word), ` ${Math.min(3, n + plus)} of 3${full ? `. ${H.does}` : ''}`])));
}
export function pausePage(d: Desk, resume: () => void): HTMLElement {
  const quit = button('Give up the night', () => { if (!sure(quit, 'Really? It’s gone for good')) { d.click('deny'); return; } d.click('back'); d.game.tonight(null); d.home(); }, { kind: 'bare' });
  const stop = d.game.kept && button('Stop for now', () => { d.click('back'); d.home(); }, { kind: 'bare' }), from = d.game.kept && Run.unpack(d.game.kept)?.leg;
  const out = library(); out.addEventListener('click', (e) => { if (!d.game.kept && !sure(out, 'Really? Tonight is lost')) { e.preventDefault(); d.click('deny'); } });
  return el('mw-page mw-over mw-pausing', el('mw-sheet mw-wide', heading('On the hard shoulder', `${clockText(d.game.clock)}, ${placeName(d.game.sim.leg.spec)}. ¥${yen(d.game.run.cash)}.${from ? ` If you leave, tonight waits for you at ${clockText(from.clock)}.` : ''}`), el('mw-cols', d.game.run.parts.length ? build(d) : el('', build(d), under(d)), d.game.run.parts.length ? el('', controls(d), under(d)) : controls(d)), el('mw-foot', button('Drive on', resume, { kind: 'go', icon: Play, auto: true }), stop, quit, out)));
}

// ───────── the choice after a duel ─────────

export function rewardPage(d: Desk): HTMLElement {
  const { run } = d.game, w = run.reward!, r = w.rival, tags = run.tags(), line = r.say.beaten[run.seed % r.say.beaten.length]!;
  const card = (p: Part, i: number): HTMLElement => {
    const off = run.comesOff(p), near = p.tags.map((t) => ({ t, n: (tags.get(t) ?? 0) - (off?.tags.includes(t) ? 1 : 0) })).filter((x) => x.n > 0 && x.n < 3); // a habit you already have is no news
    const b = h('button', { type: 'button', class: `mw-part mw-part-${i} t${p.tier}`, ...(i === 0 && { 'data-first': true }), onclick: () => { d.click('pick'); d.game.choose(p); } }, ...partText(p).filter(Boolean) as Node[],
      el('mw-part-foot', ...near.map((x) => habitLine(x.t, x.n, 1, true)), text('span', off ? 'mw-swap' : 'mw-swap is-free', off ? `Replaces ${lower(off.name)}. ¥${yen(run.scrap(off))} back` : 'Room for it')));
    b.style.setProperty('--n', String(i)); return b;
  };
  // What finishing a habit does is said once, however many of the three would finish it.
  const whole = [...new Set(w.theirs.flatMap((p) => { const off = run.comesOff(p); return p.tags.filter((t) => (tags.get(t) ?? 0) - (off?.tags.includes(t) ? 1 : 0) === 2); }))];
  const cash = 6000 + run.act * 2000;
  return el('mw-page mw-reward', el('mw-reward-head', stamp([...r.jp.replace(/\s/g, '')].slice(0, 2).join(''), 54), el('', text('h2', '', `You beat ${r.name}`), text('p', 'mw-sub', `“${line}”`))), text('p', 'mw-ask', 'Take one thing off their car.'),
    el('mw-parts', ...w.theirs.map(card)), whole.length > 0 && el('mw-whole', ...whole.map((t) => h('p', {}, h('b', {}, HABITS[t].name), ` ${HABITS[t].does}`))), el('mw-foot mw-foot-over', button(`Leave it. Take ¥${yen(cash)}`, () => { d.click('buy'); d.game.choose(null); }, { kind: 'slip' })));
}
const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

// ───────── parking area ─────────

export function parkingPage(d: Desk): HTMLElement {
  const { run, sim } = d.game, shop = run.shop!, sheet = el('mw-sheet mw-dock');
  const chat = el('mw-chat', text('b', '', shop.chat.who), ...shop.chat.lines.map((l) => text('p', '', l)));
  const say = (w: string): void => { sheet.querySelector('.mw-said')!.textContent = w; };
  const draw = (said = '', keep = ''): void => {
    const row = (id: string, name: string, does: string, price: number, sold: boolean, extra?: Node, why = ''): HTMLElement => {
      const poor = price > run.cash, off = sold || poor || !!why;
      const b = h('button', { type: 'button', class: 'mw-buy', 'data-id': id, 'aria-disabled': String(off), 'aria-label': `${name}, ¥${yen(price)}${sold ? ', bought' : ''}`, onclick: () => { if (off) { d.click('deny'); if (!sold) say(why || `¥${yen(price - run.cash)} short`); return; } const out = run.buy(id, sim); if (out) { d.click('buy'); draw(out, id); } } }, sold ? icon(Check, 18) : null, h('span', {}, sold ? 'Got it' : `¥${yen(price)}`));
      return el(`mw-ware${sold ? ' is-sold' : ''}`, el('mw-ware-text', el('mw-ware-top', text('b', '', name), extra ?? null), text('span', '', why && !sold ? why : poor && !sold ? `${does}. ¥${yen(price - run.cash)} short` : does)), b);
    };
    const c = sim.car, whole = c.body > c.stats.bodyMax - 1;
    const parts = shop.parts.map((x) => { const off = x.sold ? null : run.comesOff(x.part); return row(x.part.id, x.part.name, `${x.part.does.replace(/\.$/, '')}${off ? `. Replaces ${lower(off.name)}` : ''}`, x.price, x.sold, el('mw-ware-tag', text('small', '', SLOTS[x.part.slot].name), tier(x.part.tier))); });
    const more = shop.items.find((i) => i.id === 'more')!, items = shop.items.filter((i) => i !== more).map((i) => row(i.id, i.name, i.does, i.price, i.sold, undefined, (i.id === 'patch' || i.id === 'full') && whole ? 'Nothing to mend' : ''));
    const top = sheet.querySelector('.mw-scroll')?.scrollTop ?? 0;
    sheet.replaceChildren(
      el('mw-head mw-head-row', el('', text('h2', '', REST[sim.leg.spec.place]), text('p', 'mw-sub', `${clockText(d.game.clock)}. The engine ticks as it cools.`)), el('mw-purse', text('b', '', `¥${yen(run.cash)}`), text('span', '', `Body ${Math.ceil(c.body)} of ${Math.round(c.stats.bodyMax)}`))),
      el('mw-scroll', chat, el('mw-wares', text('h3', '', 'From the boot of a van'), ...parts, row(more.id, more.name, more.does, more.price, more.sold)), el('mw-wares', text('h3', '', 'Kiosk and forecourt'), ...items), shop.rumours.length > 0 && el('mw-rumours', ...shop.rumours.map((r) => text('p', '', r)))),
      el('mw-foot', button('Back on the road', () => { d.click('pick'); d.leave(); }, { kind: 'go', auto: !keep }), h('p', { class: 'mw-said', role: 'status' }, said)));
    const scroll = sheet.querySelector<HTMLElement>('.mw-scroll')!; scroll.scrollTop = top;
    if (keep) { if (keep === 'more') { const v = sheet.querySelector<HTMLElement>('.mw-wares')!; scroll.scrollTop = v.offsetTop - scroll.offsetTop - 4; } if (keep === 'rumour') sheet.querySelector('.mw-rumours')?.scrollIntoView({ block: 'nearest' }); /* You stay on what you bought: the next press must never buy something else. */ sheet.querySelector<HTMLElement>(`[data-id="${keep}"]`)?.focus({ preventScroll: true }); }
  };
  draw(); return el('mw-page mw-parking', sheet);
}

// ───────── garage ─────────

type Tab = 'car' | 'people' | 'nights';
let tab: Tab = 'car';
export function garagePage(d: Desk): HTMLElement {
  const { game } = d, s = game.save, sheet = el('mw-sheet mw-dock mw-garage-sheet'), aside = el('mw-aside'), names: Record<Tab, string> = { car: 'Car', people: 'People', nights: 'Nights' };
  let who = s.met && RIVALS.find((r) => (s.met[r.id]?.beaten ?? 0) > 0)?.id || '';
  let peek = s.car;
  const draw = (focus = ''): void => {
    const tabs = el('mw-tabs', ...(Object.keys(names) as Tab[]).map((t) => h('button', { type: 'button', role: 'tab', id: `mw-tab-${t}`, 'aria-selected': String(t === tab), class: 'mw-tab', onclick: () => { tab = t; d.click('page'); draw(`#mw-tab-${t}`); } }, names[t]))); tabs.setAttribute('role', 'tablist');
    const inside = tab === 'car' ? carTab() : tab === 'people' ? peopleTab() : nightsTab();
    sheet.replaceChildren(tabs, el('mw-scroll', inside), el('mw-foot', start(d, 'Start the night', { kind: 'go', auto: !focus }), button('Back', () => { d.click('back'); d.home(); }, { kind: 'bare', icon: ArrowLeft })));
    aside.replaceChildren(...(tab === 'people' && who && beside() ? [leaf(who)] : []));
    if (focus) sheet.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  };
  const carTab = (): HTMLElement => {
    const g = carById(peek), mine = s.cars.includes(peek), paint = s.paint[peek] ?? 0;
    const pool = PARTS.filter((p) => p.tier <= gloveGrade(s) && s.found.includes(p.id)).sort((a, b) => b.tier - a.tier);
    const glove = h('select', { class: 'mw-select', id: 'mw-glove' }, h('option', { value: '' }, 'The pager, and nothing else'), ...pool.map((p) => h('option', { value: p.id, selected: s.glove === p.id }, gloveGrade(s) > 1 ? `${p.name}, grade ${p.tier}` : p.name)));
    const does = text('p', 'mw-quiet', s.glove ? partById(s.glove)?.does ?? '' : pool.length ? '' : `Win or buy a part of grade ${gloveGrade(s) > 1 ? `${gloveGrade(s)} or less` : 1} and you can start with it here.`);
    glove.addEventListener('change', () => { s.glove = glove.value; does.textContent = partById(s.glove)?.does ?? ''; game.keep(); d.click('pick'); });
    return el('mw-cartab', el('mw-carpick', ...CARS.map((c) => {
      const has = s.cars.includes(c.id), art = carSketch(c.id, has ? c.paints[s.paint[c.id] ?? 0]!.rgb : [0.72, 0.68, 0.58], 92, has ? 'all' : 'pencil');
      return h('button', { type: 'button', class: `mw-carbtn${has ? '' : ' is-locked'}`, 'data-car': c.id, 'aria-pressed': String(peek === c.id), 'aria-label': `${c.name}${has ? '' : ', locked'}`, onclick: () => { peek = c.id; if (has) { s.car = c.id; game.keep(); d.look(); } d.click('page'); draw(`[data-car=${c.id}]`); } }, art, el('mw-carbtn-n', has ? null : icon(Lock, 14), text('span', '', c.name)));
    })), el('mw-carname', text('h2', '', g.name), h('span', { lang: 'ja' }, g.jp)), text('p', '', g.line), text('p', 'mw-trait', g.trait), s.welds > 0 && text('p', 'mw-quiet', welds(s.welds)),
      mine ? el('mw-paints', text('h3', '', 'Paint'), el('mw-dabs-row', ...g.paints.map((p, i) => { const b = h('button', { type: 'button', class: 'mw-dab', 'data-p': i, 'aria-pressed': String(i === paint), onclick: () => { s.paint[peek] = i; game.keep(); d.look(); d.click('pick'); draw(`[data-p="${i}"]`); } }, dab(p.rgb, 38, i * 7 + 3), text('span', '', p.name)); return b; })))
        : el('mw-deed', icon(Lock, 18), el('', text('b', '', 'How to get the keys'), text('span', '', g.deed + progress(g.id)))),
      el('mw-glove', h('label', { for: 'mw-glove' }, 'In the glovebox tonight'), el('mw-selectbox', glove, icon(ChevronDown, 18)), does));
  };
  const progress = (id: string): string => id === 'hako' ? `. ${Math.min(3, s.delivered)} of 3 so far` : id === 'kitsune' ? `. ${['rin', 'ran'].filter((x) => (s.met[x]?.beaten ?? 0) > 0).length} of 2 so far` : '';
  const peopleTab = (): HTMLElement => {
    const open = who ? rivalById(who) : null, list = [...RIVALS].sort((a, b) => (a.boss ?? 0) - (b.boss ?? 0));
    const beaten = list.filter((r) => (s.met[r.id]?.beaten ?? 0) > 0).length;
    return el('mw-people', text('p', 'mw-sub', `${beaten} of ${RIVALS.length} beaten. Beat somebody and they get a page.`), el('mw-faces', ...list.map((r) => {
      const m = s.met[r.id], known = (m?.beaten ?? 0) > 0;
      return h('button', { type: 'button', class: `mw-face${known ? '' : m ? ' is-met' : ' is-blank'}`, 'data-w': r.id, 'aria-pressed': String(who === r.id), disabled: !m, onclick: () => { who = r.id; d.click('page'); draw(`[data-w=${r.id}]`); sheet.querySelector('.mw-leaf')?.scrollIntoView({ block: 'nearest', behavior: d.still ? 'auto' : 'smooth' }); } }, known ? stamp([...r.jp.replace(/\s/g, '')].slice(0, 2).join(''), 40) : h('i', { class: 'mw-blank', 'aria-hidden': 'true' }), text('span', '', m ? r.name : 'Not met'));
    })), open && !beside() && leaf(open.id));
  };
  /** Room for their page next to the book, instead of under the faces. */
  const beside = (): boolean => innerWidth > 1000 && innerHeight > 520;
  const leaf = (id: string): HTMLElement => {
    const r = rivalById(id), m = s.met[id]!, known = m.beaten > 0;
    return el('mw-leaf', carSketch(r.car, r.paint, 190, known ? 'all' : 'pencil'), text('h3', 'mw-leaf-name', r.name), text('p', 'mw-sub', `${r.job}. ${CREWS[r.crew].name}.`), text('p', '', known ? r.page : 'You’ve only seen the tail lights.'), text('p', 'mw-quiet', `Met ${times(m.met)}, beaten ${times(m.beaten)}${m.lost ? `, lost to ${times(m.lost)}` : ''}.`), down(d, id) > 0 && text('p', 'mw-knows', `You know them. They start ${down(d, id)}% down.`));
  };
  const nightsTab = (): HTMLElement => s.best.length ? h('ol', { class: 'mw-bestlist' }, ...s.best.map((b, i) => h('li', {}, el('mw-best-n', String(i + 1)), el('mw-best-t', text('b', '', b.dawn ? 'Drove into the sunrise' : b.how === 'boss' ? `Stopped by ${rivalById(b.by ?? '').name}` : `Wrecked at ${clockText(b.minutes)}`), text('span', '', `${b.km} km, ${b.beaten.length} beaten, ${carById(b.car).name}`)), start(d, 'Again', { kind: 'slip', icon: RotateCcw }, b.seed))))
    : el('mw-empty', icon(Moon, 24), text('p', '', 'No nights yet. The best ones will be written here.'));
  draw(); return el('mw-page mw-garage', sheet, aside);
}
const times = (n: number): string => (n === 0 ? 'never' : n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

// ───────── endings ─────────

/** The sun comes up. One line at a time, and nothing else on the screen. */
export function dawnPage(d: Desk, next: () => void): HTMLElement {
  const lines = d.game.news.first ? SUNRISE_FIRST : SUNRISE_AGAIN, words = el('mw-dawn-words'), box = el('mw-page mw-dawn', words); let i = -1, timer = 0;
  const on = button('Go on', () => step(), { kind: 'bare', auto: true, class: 'mw-dawn-on' });
  /** Turns by itself, unless movement's been asked not to. */
  const after = (ms: number): void => { if (!d.still) timer = window.setTimeout(step, ms); };
  const step = (): void => {
    clearTimeout(timer); if (!box.isConnected && i >= 0) return; i++;
    if (i < lines.length) { const p = text('p', '', lines[i]!); words.replaceChildren(p); after(2600 + lines[i]!.length * 42); }
    else if (i === lines.length) { words.replaceChildren(el('mw-dawn-pager', pagerFace(d.game.news.first ? THANKS : HOME))); d.click('pager'); after(5200); }
    else next();
  };
  box.append(on); step(); return box;
}

/** Another driver can have exactly this night. */
function share(seed: number): HTMLElement {
  const b = button(`Night ${seed}. Copy a link to it`, () => { const url = `${location.href.split('#')[0]}#/midnight-wash?night=${seed}`; const say = (t: string): void => { b.querySelector('span')!.textContent = t; }; if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => say('Copied. Send it to somebody.'), () => say(url)); else say(url); }, { kind: 'bare', class: 'mw-share' });
  return b;
}

export function endPage(d: Desk): HTMLElement {
  const { run, news } = d.game, e = run.ended ?? { how: 'wrecked' as const, at: '0' }, dawn = e.how === 'dawn', last = run.trail[run.trail.length - (dawn && run.trail.length > 1 ? 2 : 1)]?.spec ?? run.night.first;
  const title = dawn ? 'You drove into the morning' : e.how === 'boss' ? `${e.by!.name} takes the night` : `Wrecked on ${last.place === 'bayshore' || last.place === 'inner' ? 'the ' : ''}${last.place === 'touge' ? 'Kirimi Pass' : last.place === 'coast' ? 'the Shiokaze road' : placeName(last)}`;
  const quote = e.blow ? `${e.blow.what}. ${after(e.blow, d.game.save.set.units === 'mph')}.` : e.how === 'boss' ? `“${e.by!.say.won[0]}”` : dawn ? 'Twelve roads, one tank, no sleep.' : ['The tow truck driver has a card. It says 24 hours.', 'Somebody stops. They’ve got a flask and no questions.', 'It’s quieter out here than you’d think.'][run.seed % 3]!;
  const flat = innerHeight <= 480 && innerWidth >= 600, wide = innerWidth > 760 || flat, mw = wide ? Math.min(640, innerWidth * 0.5) : Math.min(420, innerWidth - 62), mh = wide ? innerHeight > 520 ? Math.min(400, innerHeight - 330) : innerHeight - 112 : Math.min(290, innerHeight * 0.31);
  const stat = (k: string, v: string): HTMLElement => el('mw-stat', text('span', '', k), text('b', '', v));
  const map = nightMap(run.trail, mw, mh, run.ended, run.clock, run.seed); map.setAttribute('role', 'img'); map.setAttribute('aria-label', `A map of the ${run.trail.length} roads you drove`);
  const names = run.beaten.map((id) => rivalById(id));
  return el(`mw-page mw-end${dawn ? ' is-dawn' : ''}`, el('mw-sheet mw-ledger', el('mw-ledger-in', el('mw-map', map, wide && innerHeight > 520 && el('mw-kit', carSketch(run.car, carById(run.car).paints[d.game.save.paint[run.car] ?? 0]!.rgb, 200), el('', text('h3', '', 'On the car'), text('p', '', run.fitted().map((p) => p.name).join(', ') || 'Nothing. Not one part.'), run.habits().length > 0 && text('p', 'mw-trait', run.habits().map((t) => HABITS[t].name).join(', '))))),
    el('mw-tale', heading(title, quote),
      // Something always comes home with you.
      e.by && el('mw-key-got mw-home', stamp([...e.by.jp].slice(0, 2).join(''), 40), el('', text('b', '', `Next time ${e.by.name} starts ${down(d, e.by.id)}% down`), text('span', '', WEAK[e.by.id] ?? ''), news.glove && text('span', '', `And your glovebox takes a grade ${gloveGrade(d.game.save)} part now.`))),
      e.how === 'wrecked' && el('mw-key-got mw-home', icon(Wrench, 26), el('', text('b', '', news.weld ? 'He welds something back on' : 'No room left to weld'), text('span', '', welds(d.game.save.welds)))),
      el('mw-stats', stat('Earned', `¥${yen(run.earned)}`), stat('Out until', clockText(run.clock)), stat('Driven', `${run.km.toFixed(1)} km`), stat('Near misses', `${run.near}, best ${run.bestChain} in a row`)),
      names.length > 0 && el('mw-beaten', ...names.map((r) => el('mw-beaten-one', stamp([...r.jp.replace(/\s/g, '')].slice(0, 2).join(''), 34), text('span', '', r.name)))),
      ...news.cars.map((c) => el('mw-key-got', carSketch(c.id, c.paints[0]!.rgb, 96), el('', text('b', '', `New keys: ${c.name}`), text('span', '', `${c.deed}. Done.`)))),
      news.best && !dawn && text('p', 'mw-quiet', 'Your furthest night yet.'), !dawn && el('mw-goodnight', pagerFace(GOODNIGHT)), share(run.seed))),
    el('mw-foot', button('Another night', () => { d.click('pick'); d.begin(); }, { kind: 'go', auto: true }), button('Garage', () => { d.click('page'); d.garage(); }, { kind: 'slip', icon: CarFront }), library())));
}
