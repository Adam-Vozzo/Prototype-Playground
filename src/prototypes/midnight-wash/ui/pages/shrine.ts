import { ArrowLeft, CarFront, LoaderCircle, RotateCcw } from 'lucide';
import { h } from '../../../../lib/dom';
import { setBusy } from '../../../../lib/feedback';
import { icon } from '../../../../lib/icon';
import { carHere, fetchCar } from '../../cars/cars';
import type { GarageCar } from '../../run/cars';
import { boxCost, openBox } from '../../run/charms';
import { button, el, flag, stamp, text } from '../bits';
import { charmSketch } from '../things';
import { charms, type Desk, traits } from './common';
import { openAt } from './garage';

const few = (n: number): string => `${n} ${n === 1 ? 'charm' : 'charms'}`;
/** Longest anyone waits with nothing else going on, in ms. */
const SLOW = 9000;

/** The shrine (world/shrine/). The picture does the talking: all that's written here is what you can press and what it costs, on the door itself, and who came out of it. */
export function shrinePage(d: Desk): HTMLElement {
  const s = d.game.save, V = d.game.visit!, page = el('mw-page mw-shrine'), live = h('p', { class: 'mw-live', role: 'status' });
  const have = (): HTMLElement => { const e = charms(s.charms); e.classList.add('mw-shrine-have'); return e; };
  let purse = have(), door = el('mw-shrine-door'), foot = el('mw-shrine-foot'), skip: HTMLButtonElement | null = null, since = 0, won: GarageCar | null = null, lost = false, keys = false, turn = 0;
  const put = (e: HTMLElement): HTMLElement => { foot.replaceWith(e); return (foot = e); };
  const home = (): void => { if (V.from === 'garage') d.garage(); else d.home(); };
  const back = (): HTMLButtonElement => { const b = button('Back', () => { d.cue('off'); d.click('back'); home(); }, { kind: 'bare', icon: ArrowLeft }); b.dataset.back = ''; return b; };

  /** What's on the door: one thing to press, and what it takes. */
  const ask = (): void => {
    const c = boxCost(s), need = c === null ? 0 : c - s.charms;
    if (c === null) door.replaceChildren(text('p', 'mw-shrine-cost', 'You found every car'));
    else {
      const b = button('Open', () => { if (boxCost(s)! > s.charms) { d.click('deny'); return; } open(b); }, { kind: need > 0 ? 'bare' : 'go', auto: need <= 0 }); b.setAttribute('aria-label', `Open for ${few(c)}`); if (need > 0) { b.setAttribute('aria-disabled', 'true'); b.setAttribute('aria-describedby', 'mw-shrine-short'); }
      door.replaceChildren(b, el('mw-shrine-cost', charmSketch(30), text('b', '', few(c))), ...(need > 0 ? [h('p', { class: 'mw-shrine-short', id: 'mw-shrine-short' }, `You need ${need} more`)] : []));
    }
    put(el('mw-shrine-foot', back())); flag(door, 'in', true); flag(foot, 'in', true); flag(purse, 'in', true);
  };
  /** Pays, writes it down, and only then does the door begin to move. */
  const open = (on: HTMLButtonElement): void => {
    if (V.part !== 'idle' || won) return; const paid = boxCost(s) ?? 1, got = openBox(s); if (!got) { d.click('deny'); return; }
    d.game.keep(); won = got; lost = false; keys = on.matches(':focus-visible'); const next = have(); next.classList.add('in', 'is-less'); purse.replaceWith(next); purse = next; V.open(got.id, paid); void bring();
    if (d.still) { setBusy(on, true); return; } flag(door, 'in', false); flag(foot, 'in', false); door.inert = foot.inert = true; watch();
  };
  /** The car's in a file of its own. Once it's here the view puts it behind the door, and says so (Visit.ready). */
  const bring = async (): Promise<void> => {
    const id = won!.id, n = ++turn, ok = carHere({ id }) || (await Promise.race([fetchCar({ id }), new Promise<boolean>((r) => { setTimeout(() => r(false), SLOW); })])); if (n !== turn || !page.isConnected) return;
    if (!ok) { lost = true; if (d.still || V.held) missing(); return; }
    if (d.still) { d.look(); const go = (): void => { if (n !== turn || !page.isConnected) return; if (V.ready) V.straight(); else setTimeout(go, 30); }; go(); }
  };
  /** Over everything while there's something to watch: anywhere you press gets you further. */
  const watch = (): void => {
    skip?.remove(); since = performance.now(); flag(page, 'is-watching', true);
    skip = h('button', { type: 'button', class: 'mw-shrine-skip', 'aria-label': 'Skip', 'data-first': true, 'data-back': '', onclick: () => { if (performance.now() - since < 300) return; since = performance.now(); V.skip(); } }, h('span', {}, d.mode === 'touch' ? 'Tap to skip' : 'Skip')); page.append(skip); skip.focus({ preventScroll: true });
  };
  const seen = (): void => { skip?.remove(); skip = null; since = performance.now(); flag(page, 'is-watching', false); };
  /** It couldn't be fetched. It's still yours, and nothing else is shown in its place. */
  const missing = (): void => {
    const c = won!; turn++; seen(); const again = button('Try again', () => { if (again.getAttribute('aria-busy')) return; d.click('pick'); setBusy(again, true); lost = false; V.held = 0; if (!d.still) { flag(foot, 'in', false); foot.inert = true; watch(); } void bring(); }, { kind: 'go', icon: RotateCcw, auto: true });
    put(el('mw-shrine-foot is-won is-missing', el('mw-shrine-who', text('h2', '', c.name), stamp(c.jp, 58)), el('mw-shrine-sorry', text('b', '', 'It’s yours, but it couldn’t be loaded'), text('span', '', 'Check your connection and try again')), el('mw-shrine-do', again, toGarage('bare')))); flag(foot, 'in', true); for (const e of foot.querySelectorAll('h2, .mw-seal, .mw-shrine-do')) e.classList.add('in'); flag(door, 'in', false); live.textContent = `You got ${c.name}. It couldn’t be loaded`; d.cue('off'); (keys ? again : page).focus({ preventScroll: true });
  };
  /** Back home with the new one on the floor: paint it, or start the night from there. */
  const toGarage = (kind: 'go' | 'bare'): HTMLButtonElement => { const b = button(kind === 'go' ? 'Use this ride' : 'Go to the garage', () => { d.cue('off'); d.click('pick'); if (kind === 'go') { s.car = won!.id; d.game.keep(); } openAt('car'); d.garage(); }, { kind, icon: CarFront, auto: kind === 'go' }); if (kind === 'bare') b.dataset.back = ''; return b; };
  /** Once more, and what it takes. It pays as the paint comes across, and the door goes by itself. Nothing, when there's nobody left behind it. */
  const another = (): HTMLButtonElement[] => {
    const c = boxCost(s); if (c === null) return []; const need = c - s.charms, b = button('Claim another', () => { if (need > 0) { d.click('deny'); return; } if (b.getAttribute('aria-busy')) return; setBusy(b, true); d.cue('off'); d.click('pick'); d.another(); }, { class: 'mw-shrine-more' });
    b.append(el('mw-shrine-price', charmSketch(22), text('b', '', String(c)))); b.setAttribute('aria-label', `Claim another for ${few(c)}${need > 0 ? `. You need ${need} more` : ''}`); if (need > 0) { b.setAttribute('aria-disabled', 'true'); b.append(text('small', '', `Need ${need} more`)); } return [b];
  };
  const yours = (): void => {
    const c = won!; seen(); watch(); flag(door, 'in', false); put(el('mw-shrine-foot is-won in', el('mw-shrine-who', text('h2', '', c.name), stamp(c.jp, c.jp.length > 1 ? 62 : 58)), traits(c), el('mw-shrine-do', back(), ...another(), toGarage('go')))); foot.querySelector<HTMLElement>('.mw-shrine-do')!.inert = true; live.textContent = `You got ${c.name}. ${c.good}.${c.bad ? ` ${c.bad}.` : ''}`;
  };
  const show = (q: string): void => { foot.querySelector(q)?.classList.add('in'); };

  V.onbeat = (what, n, quiet) => {
    switch (what) {
      case 'in': seen(); ask(); return;
      case 'held': if (lost) missing(); return;
      case 'late': if (skip) { const w = skip.querySelector('span')!; w.replaceChildren(icon(LoaderCircle, 18, 'icon-spin'), 'Loading your car…'); w.setAttribute('role', 'status'); skip.classList.add('say'); skip.setAttribute('aria-busy', 'true'); } return;
      case 'crack': skip?.classList.add('say'); break;
      case 'up': skip?.classList.remove('say'); break;
      case 'name': yours(); show('h2'); show('.mw-seal'); if (quiet) break; d.cue('name'); return;
      case 'line': show(n ? '.is-bad' : '.is-good'); if (n && !won?.bad) return; break;
      case 'done': { seen(); show('.mw-shrine-do'); const a = foot.querySelector<HTMLElement>('.mw-shrine-do')!; a.inert = false; (keys ? a.querySelector<HTMLElement>('[data-first]')! : page).focus({ preventScroll: true }); return; }
      default: break;
    }
    if (!quiet || what === 'burst') d.cue(what, n);
  };
  /** The button hangs on the door, wherever the door is. */
  let at = ''; V.onplace = (x, y, w) => { const p = `translate(-50%, -50%) translate(${(x * page.clientWidth).toFixed(1)}px, ${(y * page.clientHeight).toFixed(1)}px)`; if (p === at) return; at = p; door.style.transform = p; door.style.setProperty('--door', `${Math.round(w * page.clientWidth)}px`); };

  // A tap meant for the show doesn't press what comes up under it.
  page.addEventListener('click', (e) => { if (e.detail && performance.now() - since < 350 && !skip) { e.stopPropagation(); e.preventDefault(); } }, { capture: true });
  page.addEventListener('keydown', (e) => { if (skip && !['Tab', 'Escape', 'Enter', ' ', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); skip.click(); } });
  page.append(live, purse, door, foot); page.ariaLabel = 'Shrine'; page.setAttribute('role', 'group'); d.cue('in');
  if (V.part === 'in') { watch(); requestAnimationFrame(() => skip?.focus({ preventScroll: true })); } else { ask(); if (V.again) { V.again = false; flag(door, 'in', false); const b = door.querySelector('button'); if (b) open(b); } }
  return page;
}
