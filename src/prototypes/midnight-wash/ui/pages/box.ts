import { ArrowDown, ArrowLeft, ArrowUp, CarFront } from 'lucide';
import { h } from '../../../../lib/dom';
import { icon } from '../../../../lib/icon';
import { type GarageCar, CARS } from '../../run/cars';
import { boxCost, inBox, openBox } from '../../run/charms';
import { button, el, stamp, text } from '../bits';
import { card, heading } from '../kit';
import { portrait } from '../portraits';
import { charmSketch } from '../things';
import { Show } from './box-show';
import { charms, type Desk, start } from './common';

/** What a car's good at, and what that costs you: a line each. */
export const traits = (c: GarageCar): HTMLElement => el('mw-traits', el('mw-trait is-good', icon(ArrowUp, 18), h('span', {}, c.good)), c.bad && el('mw-trait is-bad', icon(ArrowDown, 18), h('span', {}, c.bad)));
const few = (n: number): string => `${n} ${n === 1 ? 'charm' : 'charms'}`;

/** The mystery box: what's in it, what it costs, and the opening of it. `back` goes wherever you came from. */
export function boxPage(d: Desk, back: () => void): HTMLElement {
  const s = d.game.save, hero = d.hero, page = el('mw-page mw-inked mw-box'), show = new Show();
  let panel = el('mw-panel'), won: GarageCar | null = null, skip: HTMLButtonElement | null = null, since = 0, keys = false;
  const leave = (): void => { d.cue('off'); d.click('back'); back(); };
  const way = (kind: 'bare' | 'slip' = 'bare'): HTMLButtonElement => { const b = button('Back', leave, { kind, icon: ArrowLeft }); b.dataset.back = ''; return b; };
  /** Puts up what's on the ink now. */
  const put = (...kids: (HTMLElement | false | null)[]): void => { const was = panel; panel = el('mw-panel', ...kids); if (was.isConnected) was.replaceWith(panel); else page.append(panel); };

  const opener = (words: string, kind: 'go' | 'slip'): HTMLButtonElement => {
    const c = boxCost(s)!, short = c > s.charms, b = button(`${words} for ${few(c)}`, () => { if (short) { d.click('deny'); return; } open(); }, { kind: short ? 'bare' : kind, auto: kind === 'go' && !short }); b.prepend(charmSketch(kind === 'go' ? 30 : 24)); if (short) b.setAttribute('aria-disabled', 'true'); return b;
  };
  const shelf = (): HTMLElement => {
    const all = CARS.filter((c) => c.box), box = el('mw-box-in', ...all.map((c) => { const has = s.cars.includes(c.id); return card(has ? 'is-found' : '', portrait(c.id, has ? s.paint[c.id] ?? 0 : 0, 120, { shade: !has })); }));
    box.setAttribute('role', 'img'); const got = all.filter((c) => s.cars.includes(c.id)); box.setAttribute('aria-label', `${all.length - got.length} cars still in the box${got.length ? `. Found: ${got.map((c) => c.name).join(', ')}` : ''}`); return box;
  };
  const closed = (): void => {
    const c = boxCost(s), left = inBox(s).length; won = null; page.classList.remove('is-won');
    if (c === null) { page.classList.add('is-full'); put(heading('Mystery car'), el('mw-box-have', charms(s.charms)), shelf(), el('mw-box-short', text('b', '', 'You found every car'), text('span', 'mw-box-say', 'Spend charms on graphics in the garage')), el('mw-box-do', button('Drive', () => { d.cue('off'); d.click('pick'); d.begin(); }, { kind: 'go', auto: true }), way())); return; }
    const need = c - s.charms;
    put(heading('Mystery car'), el('mw-box-have', charms(s.charms)), shelf(), h('p', { class: 'mw-box-say' }, h('b', {}, left === 1 ? 'The last car' : `${left} cars left.`), left === 1 ? ' in the box' : ' Each is as likely as the next, and never one you have'),
      el('mw-box-do', need > 0 && el('mw-box-short', text('b', '', `You need ${need} more`), text('span', 'mw-box-say', 'Charms hang over the road. Bosses and sunrise give more')), opener('Open', 'go'), way()));
  };

  /** Pays, writes it down, and only then begins the show. */
  const open = (): void => {
    if (show.on) return; const inside = inBox(s).map((c) => c.id), paid = boxCost(s) ?? 1, got = openBox(s); if (!got) { d.click('deny'); return; }
    d.game.keep(); keys = !!page.querySelector(':focus-visible'); { const r = panel.querySelector('.mw-b .mw-thing')!.getBoundingClientRect(), o = page.getBoundingClientRect(); show.purse = { x: r.x + r.width / 2 - o.left, y: r.y - o.top, n: paid }; } const again = !!won; won = got; page.classList.remove('is-won');
    if (d.still) { d.look(); show.straight(); return; }
    if (hero) { hero.want = { ...middle() }; } panel.classList.add('is-off'); panel.inert = true; since = performance.now();
    skip = h('button', { type: 'button', class: 'mw-box-skip', 'aria-label': 'Skip', 'data-first': true, 'data-back': '', onclick: () => { if (performance.now() - since > 600) { since = performance.now() - 300; show.skip(); } } }, h('span', {}, d.mode === 'touch' ? 'Tap to skip' : 'Skip')); page.append(skip); skip.focus({ preventScroll: true });
    void show.load(inside).then(() => { if (page.isConnected) show.start(got.id, again); });
  };

  /** Where the ink isn't, and where a car looks best in it. */
  const room = (): { x: number; y: number; w: number; h: number } => { const W = page.clientWidth, H = page.clientHeight, r = panel.getBoundingClientRect(), o = page.getBoundingClientRect(); return H > W ? { x: W / 2, y: (r.top - o.top - 20) * 0.56, w: W, h: r.top - o.top - 20 } : { x: (r.right - o.left + 40 + W) / 2, y: H * 0.5, w: W - (r.right - o.left + 40), h: H }; };
  const middle = (): { x: number; y: number; size: number } => (page.clientHeight > page.clientWidth ? { x: 0.5, y: 0.42, size: 0.84 } : { x: 0.5, y: 0.58, size: 0.5 });
  const beside = (): { x: number; y: number; size: number } => { const q = room(), W = page.clientWidth, H = page.clientHeight; return H > W ? { x: 0.5, y: Math.min(0.42, (q.y / H) * 1.02), size: 0.82 } : { x: q.x / W - 0.01, y: 0.6, size: Math.min(0.56, (q.w / W) * 0.94) }; };

  const yours = (): void => {
    const c = won!; page.classList.add('is-won'); const more = boxCost(s), lines = traits(c); for (const e of lines.children) e.classList.add('mw-box-in2');
    const seal = stamp(c.jp, c.jp.length > 1 ? 62 : 58), name = text('h2', '', c.name), go = start(d, 'Drive it', { kind: 'go', icon: CarFront, auto: true }), acts = el('mw-box-do mw-box-in2', go, el('', more !== null && opener('Open another', 'slip'), way())); for (const e of [seal, name]) e.classList.add('mw-box-in2'); acts.inert = true;
    const live = h('p', { class: 'mw-live', role: 'status' }); put(live, el('mw-box-won', name, seal), lines, acts); live.textContent = `You got ${c.name}. ${c.good}.${c.bad ? ` ${c.bad}.` : ''}`; if (hero) hero.want = beside();
  };
  const in_ = (q: string): void => { panel.querySelector(q)?.classList.add('in'); };
  show.onbeat = (what, n) => {
    switch (what) {
      case 'closed': if (hero) hero.covered = true; return;
      // The new car's put together while everything hangs still, and painted once where nobody sees, so nothing waits for it when the shutter flies.
      case 'swap': if (hero) hero.covered = false; d.look(); requestAnimationFrame(() => requestAnimationFrame(() => { if (hero && show.on && show.t < 5) hero.covered = true; })); return;
      case 'burst': d.look(); if (hero) { hero.covered = false; hero.want = middle(); hero.reveal(!d.still); } skip?.classList.remove('say'); d.cue('burst'); return;
      case 'name': yours(); in_('h2'); d.cue('name'); return;
      case 'seal': in_('.mw-seal'); d.cue('line'); return;
      case 'good': in_('.is-good'); d.cue('line'); return;
      case 'bad': if (won?.bad) { in_('.is-bad'); d.cue('line'); } return;
      case 'done': { skip?.remove(); skip = null; since = performance.now(); const a = panel.querySelector<HTMLElement>('.mw-box-do')!; a.classList.add('in'); a.inert = false; (keys ? a.querySelector<HTMLElement>('[data-first]')! : page).focus({ preventScroll: true }); return; }
      case 'tight': skip?.classList.add('say'); break;
      default: break;
    }
    d.cue(what, n);
  };
  // A tap meant for the show doesn't press what comes up under it.
  page.addEventListener('click', (e) => { if (e.detail && performance.now() - since < 350 && !skip) { e.stopPropagation(); e.preventDefault(); } }, { capture: true });
  page.addEventListener('keydown', (e) => { if (skip && !['Tab', 'Escape', 'Enter', ' ', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); skip.click(); } });

  page.append(show.root); closed(); page.ariaLabel = 'Mystery car'; page.setAttribute('role', 'group'); d.cue('near');
  let known = ''; const fit = (): void => { const size = `${page.clientWidth}x${page.clientHeight}`; if (size === known || !page.clientWidth) return; const first = !known; known = size; if (won && show.t > 0) { if (hero?.want) hero.want = page.classList.contains('is-won') ? beside() : middle(); show.layout(page.clientWidth, page.clientHeight, room()); return; }
    if (inBox(s).length) { show.layout(page.clientWidth, page.clientHeight, room()); if (first) { void show.load(inBox(s).map((c) => c.id)); if (d.still) { if (hero) hero.covered = true; } else show.enter(); } } else { show.root.classList.add('is-over'); if (hero) { hero.want = beside(); } } };
  const watch = new ResizeObserver(() => { if (page.isConnected) fit(); else watch.disconnect(); }); watch.observe(page); return page;
}
