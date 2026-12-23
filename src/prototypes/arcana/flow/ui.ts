/** The HTML layer: controls, words and everything a keyboard or screen reader needs. */
import { ArrowDown, ArrowLeft, ArrowRight, DoorOpen, Eye, EyeOff, Hand, type IconNode, Layers, LayoutGrid, RotateCcw, RotateCw, Scissors, Undo2, Volume2, VolumeX } from 'lucide';
import { h } from '../../../lib/dom';
import { setBusy } from '../../../lib/feedback';
import { icon, setIcon } from '../../../lib/icon';
import type { DeckChoice, PackSize, Pull } from '../contracts';
import type { State } from './state';

export interface UIHandlers {
  count(n: PackSize): void;
  deck(d: DeckChoice): void;
  take(): void;
  putBack(): void;
  tear(): void;
  draw(): void;
  turnNext(): void;
  card(i: number): void;
  another(): void;
  back(): void;
  step(n: 1 | -1): void;
  enter(): void;
  leave(): void;
  sound(on: boolean): void;
  retry(): void;
  meaning(shown: boolean): void;
  rackMove(n: number): void;
  reload(): void;
}

/** Room to read beside the card rather than under it. Same query as style.css. */
const BESIDE = '(min-width: 860px), (orientation: landscape) and (min-width: 640px)';
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function createUI(root: HTMLElement, signal: AbortSignal, on: UIHandlers, init: { count: PackSize; deck: DeckChoice; sound: boolean; meaning: boolean }) {
  const btn = (label: string, node: IconNode, cls: string, fn: () => void, size = 18) => {
    const b = h('button', { type: 'button', class: `ar-btn ${cls}`.trim() }, icon(node, size), h('span', {}, label));
    b.addEventListener('click', fn, { signal });
    return b;
  };
  const relabel = (b: HTMLElement, label: string) => { const s = b.querySelector('span')!; if (s.textContent !== label) s.textContent = label; };
  const seg = <T extends string | number>(name: string, legend: string, options: [T, string][], value: T, fn: (v: T) => void) => {
    const inputs: HTMLInputElement[] = [];
    const set = h('fieldset', { class: 'ar-seg', id: `ar-${name}` }, h('legend', {}, legend));
    const row = h('div', { class: 'ar-seg-row' });
    for (const [v, label] of options) {
      const r = h('input', { type: 'radio', name: `ar-${name}`, value: String(v) });
      r.checked = v === value;
      r.addEventListener('change', () => fn(v), { signal });
      inputs.push(r);
      row.append(h('label', {}, r, h('span', {}, label)));
    }
    set.append(row);
    return { el: set, set(v: T) { inputs.forEach((r, i) => { r.checked = options[i][0] === v; }); } };
  };

  const canvas = h('canvas', { class: 'ar-canvas', 'aria-hidden': 'true' });
  const veil = h('div', { class: 'ar-veil', 'aria-hidden': 'true' });

  // Top bar.
  const sound = h('button', { type: 'button', class: 'ar-btn ar-quiet ar-sound', 'aria-pressed': String(init.sound) }, icon(init.sound ? Volume2 : VolumeX), h('span', {}, 'Sound'));
  sound.addEventListener('click', () => on.sound(sound.getAttribute('aria-pressed') !== 'true'), { signal });
  const all = btn('All cards', LayoutGrid, 'ar-quiet', on.back);
  const leave = btn('Return', Undo2, 'ar-solid', on.leave);
  const top = h('div', { class: 'ar-top' }, h('div', { class: 'ar-top-l' }, all, leave), sound);

  // Words over the scene.
  const name = h('h2', { class: 'ar-name' });
  const epithet = h('p', { class: 'ar-epithet' });
  const head = h('div', { class: 'ar-head' }, name, epithet);
  const hint = h('p', { class: 'ar-hint' });
  const status = h('p', { class: 'ar-sr', role: 'status', 'aria-live': 'polite' });
  const whisper = h('p', { class: 'ar-whisper' });

  // The rack as one keyboard control.
  const rack = h('div', { class: 'ar-rack', role: 'slider', tabindex: '0', 'aria-label': 'Packs in the tray', 'aria-valuemin': '1', 'aria-valuemax': '999', 'aria-valuenow': '1' });
  rack.addEventListener('keydown', (e) => {
    const n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key];
    if (n) on.rackMove(n);
    else if (e.key === 'Enter' || e.key === ' ') on.take();
    else return;
    e.preventDefault();
  }, { signal });

  // Docks, one per step.
  const cards = seg<PackSize>('cards', 'Cards', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], init.count, on.count);
  const deck = seg<DeckChoice>('deck', 'Draw from', [['full', 'Full deck'], ['major', 'Major arcana']], init.deck, on.deck);
  const take = btn('Take this pack', Hand, 'ar-primary', on.take, 20);
  const dRack = h('div', { class: 'ar-dock ar-dock-rack' }, h('div', { class: 'ar-opts' }, cards.el, deck.el), take);

  const tearBtn = btn('Tear open', Scissors, 'ar-primary', on.tear, 20);
  const putBack = btn('Put it back', ArrowDown, 'ar-solid', on.putBack);
  const dTear = h('div', { class: 'ar-dock' }, h('div', { class: 'ar-row' }, putBack, tearBtn));

  const counter = h('p', { class: 'ar-counter' });
  const draw = btn('Draw card', Layers, 'ar-primary', on.draw, 20);
  const dPull = h('div', { class: 'ar-dock ar-dock-pull' }, counter, h('div', { class: 'ar-row' }, draw));

  const turn = btn('Turn over', RotateCw, 'ar-primary', on.turnNext, 20);
  const again = btn('Open another pack', RotateCcw, 'ar-primary', on.another, 20);
  const dSpread = h('div', { class: 'ar-dock' }, h('div', { class: 'ar-row' }, turn, again));
  const cardBtns: HTMLButtonElement[] = [];
  const cardLayer = h('div', { class: 'ar-cards' });

  // Reading a card.
  const pName = h('h2', { class: 'ar-pname' });
  const pWay = h('p', { class: 'ar-pway' });
  const pKeys = h('p', { class: 'ar-pkeys' });
  const pText = h('p', { class: 'ar-ptext' });
  let shownPull: Pull | null = null;
  const side = seg<'up' | 'rev'>('side', 'Meaning', [['up', 'Upright'], ['rev', 'Reversed']], 'up', (v) => write(v));
  const write = (v: 'up' | 'rev') => {
    if (!shownPull) return;
    const m = v === 'up' ? shownPull.card.upright : shownPull.card.reversed;
    pKeys.textContent = cap(m.keywords.join(', '));
    pText.textContent = m.text;
    body.scrollTop = 0;
    more();
  };
  const more = () => body.classList.toggle('is-more', body.scrollHeight - body.scrollTop - body.clientHeight > 6);
  const body = h('div', { class: 'ar-pbody', tabindex: '0', role: 'group', 'aria-label': 'Meaning' }, pKeys, pText);
  body.addEventListener('scroll', more, { signal, passive: true });
  const panel = h('section', { class: 'ar-panel', 'aria-label': 'Meaning of this card' }, h('div', { class: 'ar-phead' }, h('div', {}, pName, pWay), side.el), body);
  const meaning = btn('Hide meaning', EyeOff, 'ar-solid', () => on.meaning(panel.classList.contains('is-off')));
  const enter = btn('Step inside', DoorOpen, 'ar-primary', on.enter, 20);
  const retry = btn('Try again', RotateCcw, 'ar-primary', on.retry, 20);
  const prev = btn('Previous', ArrowLeft, 'ar-solid', () => on.step(-1));
  const next = h('button', { type: 'button', class: 'ar-btn ar-solid' }, h('span', {}, 'Next'), icon(ArrowRight));
  next.addEventListener('click', () => on.step(1), { signal });
  const place = h('p', { class: 'ar-place' });
  const trouble = h('p', { class: 'ar-trouble', role: 'alert' });
  const nav = h('div', { class: 'ar-nav' }, prev, place, next);
  const dInspect = h('div', { class: 'ar-dock ar-dock-inspect' }, panel, trouble, h('div', { class: 'ar-row' }, meaning, enter, retry), nav);

  const failText = h('p', {});
  const fail = h('section', { class: 'ar-fail', role: 'alert', hidden: true }, h('h2', {}, 'The stars went out'), failText, btn('Reload', RotateCcw, 'ar-primary', on.reload, 20));

  const layer = h('div', { class: 'ar-ui' }, top, head, rack, cardLayer, hint, whisper, dRack, dTear, dPull, dSpread, dInspect, status);
  const el = h('div', { class: 'ar', 'data-state': 'loading' }, canvas, h('p', { class: 'ar-loading' }, 'Setting out the packs…'), veil, layer, fail);
  root.append(el);

  const docks: Partial<Record<State, HTMLElement>> = { rack: dRack, landing: dTear, tear: dTear, pull: dPull, spread: dSpread, inspect: dInspect };
  const set = (e: HTMLElement, visible: boolean) => { e.classList.toggle('is-on', visible); e.inert = !visible; };
  let state: State = 'loading', hintText = '', whisperTimer = 0;

  const ui = {
    el, canvas,
    show(s: State) {
      state = s;
      el.dataset.state = s;
      for (const d of [dRack, dTear, dPull, dSpread, dInspect]) set(d, docks[s] === d);
      set(rack, s === 'rack');
      set(head, s === 'rack');
      set(cardLayer, s === 'spread');
      set(all, s === 'inspect');
      set(leave, s === 'world' || s === 'dive');
      whisper.classList.remove('is-on');
    },
    hint(text: string, say = true) {
      if (text === hintText) return;
      hintText = text;
      hint.classList.remove('is-on');
      if (!text) return;
      void hint.offsetWidth;
      hint.textContent = text;
      hint.classList.add('is-on');
      if (say) ui.say(text);
    },
    say(text: string) { status.textContent = text; },
    pack(title: string, sub: string, index: number) {
      if (name.textContent === title && rack.getAttribute('aria-valuenow') === String(index)) return;
      name.textContent = title;
      epithet.textContent = sub;
      head.classList.remove('is-new');
      void head.offsetWidth;
      head.classList.add('is-new');
      rack.setAttribute('aria-valuenow', String(index));
      rack.setAttribute('aria-valuetext', `${title}, ${sub}`);
    },
    packReady(ready: boolean) { head.classList.toggle('is-dim', !ready); },
    tearing(started: boolean) { if (putBack.disabled === started) return; putBack.disabled = started; relabel(tearBtn, started ? 'Finish the tear' : 'Tear open'); },
    counter(text: string) { counter.textContent = text; },
    drawEnabled(v: boolean) { draw.disabled = !v; },
    spread(pulls: Pull[], up: boolean[], named: boolean[]) {
      while (cardBtns.length < pulls.length) {
        const i = cardBtns.length, b = h('button', { type: 'button', class: 'ar-card' }, h('span', { class: 'ar-card-label' }));
        b.addEventListener('click', () => on.card(i), { signal });
        cardBtns.push(b);
        cardLayer.append(b);
      }
      while (cardBtns.length > pulls.length) cardBtns.pop()!.remove();
      pulls.forEach((p, i) => {
        const way = p.reversed ? 'reversed' : 'upright', label = cardBtns[i].firstElementChild!;
        cardBtns[i].setAttribute('aria-label', up[i] ? `${p.card.name}, ${way}. Look closer` : `Card ${i + 1} of ${pulls.length}, face down. Turn over`);
        if (named[i] && label.firstChild?.textContent !== p.card.name) label.replaceChildren(h('b', {}, p.card.name), h('i', {}, cap(way)));
        if (!named[i]) label.replaceChildren();
        label.classList.toggle('is-on', named[i]);
      });
      const left = up.filter((x) => !x).length, held = document.activeElement === turn;
      turn.hidden = left === 0;
      again.hidden = left > 0;
      // On to the last card, not to "Open another pack": a second Enter must not clear the spread.
      if (held && !left) ui.focusCard(pulls.length - 1);
      relabel(turn, left === pulls.length ? (left === 1 ? 'Turn it over' : 'Turn the first card') : left === 1 ? 'Turn the last card' : 'Turn the next card');
    },
    /** Screen box of card `i`, px, and how wide its name may run. */
    placeCard(i: number, x: number, y: number, w: number, hh: number, room: number) {
      const b = cardBtns[i];
      if (b) b.style.cssText = `--room:${room.toFixed(0)}px;width:${w.toFixed(1)}px;height:${hh.toFixed(1)}px;transform:translate(${(x - w / 2).toFixed(1)}px,${(y - hh / 2).toFixed(1)}px)`;
    },
    read(p: Pull, i: number, n: number) {
      shownPull = p;
      pName.textContent = p.card.name;
      pWay.textContent = p.reversed ? 'Drawn reversed' : 'Drawn upright';
      side.set(p.reversed ? 'rev' : 'up');
      write(p.reversed ? 'rev' : 'up');
      nav.hidden = n < 2;
      place.textContent = `${i + 1} of ${n}`;
      prev.disabled = i === 0;
      next.disabled = i === n - 1;
    },
    meaning(shown: boolean) {
      panel.classList.toggle('is-off', !shown);
      panel.inert = !shown;
      relabel(meaning, shown ? 'Hide meaning' : 'Show meaning');
      setIcon(meaning, shown ? EyeOff : Eye);
    },
    world(is: 'loading' | 'ready' | 'failed', why = '') {
      setBusy(enter, is === 'loading');
      enter.hidden = is === 'failed';
      retry.hidden = is !== 'failed';
      relabel(enter, is === 'loading' ? 'Building its world…' : 'Step inside');
      trouble.textContent = why;
      trouble.hidden = !why;
    },
    whisper(text: string) {
      clearTimeout(whisperTimer);
      whisper.textContent = text;
      whisper.classList.add('is-on');
      whisperTimer = window.setTimeout(() => whisper.classList.remove('is-on'), 5200);
    },
    sound(v: boolean) {
      sound.setAttribute('aria-pressed', String(v));
      setIcon(sound, v ? Volume2 : VolumeX);
    },
    focus(which: 'rack' | 'tear' | 'draw' | 'turn' | 'again' | 'enter' | 'leave') {
      ({ rack, tear: tearBtn, draw, turn, again, enter, leave })[which].focus({ preventScroll: true });
    },
    focusCard(i: number) { cardBtns[i]?.focus({ preventScroll: true }); },
    /** Pixels the current step's controls take from each side of the stage. */
    insets(): { top: number; bottom: number; left: number; right: number } {
      const box = el.getBoundingClientRect(), d = docks[state];
      if (!d) return { top: 56, bottom: 16, left: 0, right: 0 };
      const r = d.getBoundingClientRect(), t = top.getBoundingClientRect();
      if (state === 'inspect') more();
      if (state === 'inspect' && matchMedia(BESIDE).matches) {
        const low = box.height < 520; // the "All cards" button would sit on the card
        return { top: low ? 12 : 24, bottom: low ? 12 : 24, left: low ? all.getBoundingClientRect().right - box.left : 0, right: box.right - r.left };
      }
      return { top: t.bottom - box.top + 4, bottom: box.bottom - r.top, left: 0, right: 0 };
    },
    headHeight() { return head.getBoundingClientRect().height; },
    placeHead(y: number) { head.style.transform = `translateY(${y.toFixed(1)}px)`; },
    /** The words step aside as the pack rises through them. */
    headFade(v: number) { const o = v > 0.99 ? '' : v.toFixed(2); if (name.style.opacity !== o) name.style.opacity = epithet.style.opacity = o; },
    placeHint(y: number) { hint.style.top = `${y.toFixed(1)}px`; },
    /** Short fade used instead of flights when motion is reduced. */
    blink() { veil.classList.add('is-on'); void veil.offsetWidth; requestAnimationFrame(() => veil.classList.remove('is-on')); },
    ready() { el.classList.add('is-ready'); },
    fail(text: string) { failText.textContent = text; fail.hidden = false; layer.inert = true; },
    dispose() { clearTimeout(whisperTimer); el.remove(); },
  };
  ui.meaning(init.meaning);
  return ui;
}
export type UI = ReturnType<typeof createUI>;
