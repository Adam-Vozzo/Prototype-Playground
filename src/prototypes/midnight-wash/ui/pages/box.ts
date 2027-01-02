import { ArrowLeft, CarFront, LoaderCircle, RotateCcw } from 'lucide';
import { h } from '../../../../lib/dom';
import { setBusy } from '../../../../lib/feedback';
import { icon } from '../../../../lib/icon';
import { type GarageCar, CARS } from '../../run/cars';
import { boxCost, inBox, openBox } from '../../run/charms';
import { carHere, fetchCar } from '../../cars/cars';
import { button, el, stamp, text } from '../bits';
import { card, heading } from '../kit';
import { portrait } from '../portraits';
import { charmSketch } from '../things';
import { Show, T } from './box-show';
import { charms, type Desk, start, traits } from './common';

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
  /** The ones you've found, newest first. What's still in there is behind the shutter, where you can make out their shapes. */
  const shelf = (): HTMLElement | false => {
    const got = s.cars.flatMap((id) => { const c = CARS.find((x) => x.id === id); return c?.box ? [c] : []; }).reverse(), all = CARS.filter((c) => c.box).length; if (!got.length) return false;
    const row = el('mw-box-in', ...got.map((c) => card('is-found', portrait(c.id, s.paint[c.id] ?? 0, 104)))); if (got.length === all) { row.tabIndex = 0; } row.setAttribute('role', 'img'); row.setAttribute('aria-label', `Found: ${got.map((c) => c.name).join(', ')}`); return el('mw-box-found', got.length < all && text('p', '', `Found ${got.length} of ${all}`), row);
  };
  const closed = (): void => {
    const c = boxCost(s), left = inBox(s).length; won = null; page.classList.remove('is-won');
    if (c === null) { page.classList.add('is-full'); put(heading('Mystery car'), charms(s.charms), el('mw-box-short', text('b', '', 'You found every car'), text('span', 'mw-box-say', 'Spend charms on graphics in the garage')), shelf(), el('mw-box-do', button('Drive', () => { d.cue('off'); d.click('pick'); d.begin(); }, { kind: 'go', auto: true }), way())); return; }
    const need = c - s.charms;
    put(heading('Mystery car'), charms(s.charms), el('mw-box-left', text('b', '', left === 1 ? 'One last car' : `${left} cars`), h('p', { class: 'mw-box-say' }, left === 1 ? 'It’s in there, waiting for you' : 'in the box. Each is as likely as the next, and never one you have')), shelf(),
      el('mw-box-do', need > 0 && el('mw-box-short', text('b', '', `You need ${need} more`), text('span', 'mw-box-say', 'Charms hang over the road. Bosses and sunrise give more')), opener('Open', 'go'), way()));
  };

  /** The car comes in a file of its own. `ready`: it's here, built, and standing behind the shutter. */
  let ready = false, hung = false, busy = false, lost = false, turn = 0;
  /** Longest anyone waits with nothing else going on, in ms. */
  const SLOW = 9000; let giveUp: () => void = () => {};
  /** Fetches whoever you got. True once it can be shown. */
  const bring = async (): Promise<boolean> => { const id = won!.id, n = ++turn; ready = false; const ok = carHere({ id }) || (await Promise.race([fetchCar({ id }), new Promise<boolean>((r) => { giveUp = () => r(false); if (hung) setTimeout(giveUp, SLOW); })])); if (n !== turn || !page.isConnected) return false; if (ok && hung) await stood(); return ok && n === turn && page.isConnected; };
  /** Put together while the shutter's down, and painted once where nobody sees, so nothing waits for it when it opens. */
  const stood = async (): Promise<void> => { if (ready) return; if (hero) hero.covered = false; d.look(); const n = turn, f = (): Promise<void> => new Promise((r) => requestAnimationFrame(() => r())); await f(); await f(); if (n !== turn) return; if (hero && show.t < T.burst) hero.covered = true; ready = true; };
  show.wait = () => !ready;

  /** Pays, writes it down, and only then begins the show. */
  const open = (): void => {
    if (show.on || busy) return; const inside = inBox(s).map((c) => c.id), paid = boxCost(s) ?? 1, got = openBox(s); if (!got) { d.click('deny'); return; }
    d.game.keep(); keys = !!page.querySelector(':focus-visible'); const on = panel.querySelector<HTMLElement>('.mw-b-go, .mw-b-slip'), r = panel.querySelector('.mw-b .mw-thing')!.getBoundingClientRect(), o = page.getBoundingClientRect(); show.purse = { x: r.x + r.width / 2 - o.left, y: r.y - o.top, n: paid };
    const again = !!won; won = got; page.classList.remove('is-won'); hung = d.still; busy = true; lost = false; const here = bring(); void here.then((ok) => { if (!ok && won === got && page.isConnected) { lost = true; if (d.still || show.t > T.land + 0.5) missing(); } });
    if (d.still) { if (on) setBusy(on, true); void here.then((ok) => { if (ok) show.straight(); }); return; }
    hide(again); void show.load(inside).then(() => { if (page.isConnected) show.start(got.id, again); });
  };
  const hide = (again: boolean): void => {
    if (hero) hero.want = { ...middle() }; panel.classList.add('is-off'); panel.inert = true; since = performance.now(); skip?.remove();
    skip = h('button', { type: 'button', class: 'mw-box-skip', 'aria-label': 'Skip', 'data-first': true, 'data-back': '', onclick: () => { if (show.t < T.burst ? show.t > (again ? 0.08 : 0.5) : performance.now() - since > 250) { since = performance.now(); show.skip(); } } }, h('span', {}, d.mode === 'touch' ? 'Tap to skip' : 'Skip')); page.append(skip); skip.focus({ preventScroll: true });
  };
  /** It couldn't be fetched. It's still yours, and nothing else is shown in its place. */
  const missing = (): void => {
    const c = won!; turn++; show.stop(); skip?.remove(); skip = null; d.cue('off'); page.classList.add('is-won', 'is-missing'); const live = h('p', { class: 'mw-live', role: 'status' });
    const again = button('Try again', () => { if (again.getAttribute('aria-busy')) return; d.click('pick'); setBusy(again, true); won = c; hung = true; void bring().then((ok) => { if (won !== c || !page.isConnected) return; if (!ok) { missing(); return; } page.classList.remove('is-won', 'is-missing'); if (d.still) show.straight(); else { hide(true); show.resume(); } }); }, { kind: 'go', icon: RotateCcw, auto: true });
    put(live, el('mw-box-won', text('h2', '', c.name), stamp(c.jp, 58)), traits(c), el('mw-box-short', text('b', '', 'It’s yours, but it couldn’t be loaded'), text('span', 'mw-box-say', 'Check your connection and try again, or find it in the garage later')), el('mw-box-do', again, way())); busy = false; live.textContent = `You got ${c.name}. It couldn’t be loaded`; (keys ? again : page).focus({ preventScroll: true });
  };

  /** Where the ink isn't, and where a car looks best in it. */
  const room = (): { x: number; y: number; w: number; h: number } => { const W = page.clientWidth, H = page.clientHeight, r = panel.getBoundingClientRect(), o = page.getBoundingClientRect(); return H > W ? { x: W / 2, y: (r.top - o.top - 20) * 0.56, w: W, h: r.top - o.top - 20 } : { x: (r.right - o.left + 40 + W) / 2, y: H * 0.5, w: W - (r.right - o.left + 40), h: H }; };
  const middle = (): { x: number; y: number; size: number } => (page.clientHeight > page.clientWidth ? { x: 0.5, y: 0.42, size: 0.86 } : { x: 0.5, y: 0.58, size: 0.56 });
  const beside = (): { x: number; y: number; size: number } => { const q = room(), W = page.clientWidth, H = page.clientHeight; return H > W ? { x: 0.5, y: Math.min(0.42, (q.y / H) * 1.02), size: 0.84 } : { x: q.x / W - 0.01, y: 0.6, size: Math.min(0.56, (q.w / W) * 0.84) }; };

  const yours = (): void => {
    const c = won!; page.classList.add('is-won'); const more = boxCost(s), lines = traits(c); for (const e of lines.children) e.classList.add('mw-box-in2');
    const seal = stamp(c.jp, c.jp.length > 1 ? 62 : 58), name = text('h2', '', c.name), go = start(d, 'Drive it', { kind: 'go', icon: CarFront, auto: true }), acts = el('mw-box-do mw-box-in2', go, el('', more !== null && more <= s.charms && opener('Open another', 'slip'), way())); for (const e of [seal, name]) e.classList.add('mw-box-in2'); acts.inert = true;
    const live = h('p', { class: 'mw-live', role: 'status' }); put(live, el('mw-box-won', name, seal), lines, acts); live.textContent = `You got ${c.name}. ${c.good}.${c.bad ? ` ${c.bad}.` : ''}`; if (hero) hero.want = beside();
  };
  const in_ = (q: string): void => { panel.querySelector(q)?.classList.add('in'); };
  show.onbeat = (what, n) => {
    switch (what) {
      case 'closed': if (hero) hero.covered = true; return;
      case 'swap': case 'held': if (lost) { if (what === 'held') missing(); return; } hung = true; if (won && carHere({ id: won.id })) void stood(); else if (what === 'held') setTimeout(giveUp, SLOW); return;
      case 'late': if (skip) { const w = skip.querySelector('span')!; w.replaceChildren(icon(LoaderCircle, 18, 'icon-spin'), 'Loading your car…'); w.setAttribute('role', 'status'); skip.classList.add('say'); skip.setAttribute('aria-busy', 'true'); } return;
      case 'burst': if (hero) { hero.covered = false; hero.want = middle(); hero.reveal(!d.still); } skip?.classList.remove('say'); d.cue('burst'); return;
      case 'name': yours(); in_('h2'); d.cue('name'); return;
      case 'seal': in_('.mw-seal'); d.cue('line'); return;
      case 'good': in_('.is-good'); d.cue('line'); return;
      case 'bad': if (won?.bad) { in_('.is-bad'); d.cue('line'); } return;
      case 'done': { busy = false; skip?.remove(); skip = null; since = performance.now(); const a = panel.querySelector<HTMLElement>('.mw-box-do')!; a.classList.add('in'); a.inert = false; (keys ? a.querySelector<HTMLElement>('[data-first]')! : page).focus({ preventScroll: true }); return; }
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
