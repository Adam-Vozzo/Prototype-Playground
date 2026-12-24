/** The HTML layer: controls, words and everything a keyboard or screen reader needs. */
import { ArrowDown, ArrowLeft, ArrowRight, ChevronDown, ChevronRight, ChevronUp, CircleAlert, type IconNode, RotateCcw, Volume2, VolumeX } from 'lucide';
import { h } from '../../../lib/dom';
import { setBusy } from '../../../lib/feedback';
import { icon, setIcon } from '../../../lib/icon';
import type { DeckChoice, Note, PackSize, Pull } from '../contracts';
import type { State } from './state';
import type { Trouble } from './trouble';

/** A card and which way up it is read. Lucide has no such thing, so: its playing card and its up-down arrows, on its grid. */
const CardFlip: IconNode = [
  ['rect', { x: '5', y: '2', width: '14', height: '20', rx: '2' }],
  ['path', { d: 'M9.5 15.5v-7' }], ['path', { d: 'm7.7 10.3 1.8-1.9 1.8 1.9' }],
  ['path', { d: 'M14.5 8.5v7' }], ['path', { d: 'm12.7 13.7 1.8 1.9 1.8-1.9' }],
];
/** The whole deck: cards on cards. And its major arcana: the one with a star on it. Drawn on Lucide's grid too, as a pair. */
const FullDeck: IconNode = [
  ['rect', { x: '3', y: '8', width: '11', height: '14', rx: '2' }],
  ['path', { d: 'M6.8 5H15a2 2 0 0 1 2 2v11.2' }], ['path', { d: 'M10.6 2H19a2 2 0 0 1 2 2v10.4' }],
];
const MajorCard: IconNode = [
  ['rect', { x: '5', y: '2', width: '14', height: '20', rx: '2' }],
  ['path', { d: 'm12 7.4 1.35 2.95 3.15.4-2.3 2.2.6 3.15L12 14.55 9.2 16.1l.6-3.15-2.3-2.2 3.15-.4Z' }],
];
/** What to say when a card's world is not here, and whether a reload is what helps. */
const TROUBLES: Record<Trouble, { text: string; reload?: true }> = {
  offline: { text: 'You’re offline, so its world can’t load. It will open by itself when you’re back.' },
  updated: { text: 'Arcana was updated while you had it open. Reload to bring this card to life. Your reading will still be here.', reload: true },
  lost: { text: 'Its world didn’t load. Check your connection, then try again.' },
  broken: { text: 'Something went wrong while its world was being built. Trying again often helps.' },
  stuck: { text: 'It still won’t open. Reloading may help, and your reading will still be here.', reload: true },
};
/** Px that words keep between themselves and the thing they are about, and leave free at the top for the buttons. */
const RING = 36, HEADROOM = 72;

export interface UIHandlers {
  count(n: PackSize): void;
  deck(d: DeckChoice): void;
  take(): void;
  putBack(): void;
  /** The pack, by keyboard or screen reader: tear it, or draw the next card. */
  pack(): void;
  card(i: number): void;
  another(): void;
  back(): void;
  step(n: 1 | -1): void;
  enter(): void;
  leave(): void;
  sound(on: boolean): void;
  retry(): void;
  /** Read the card the other way up. */
  way(reversed: boolean): void;
  /** Turn the card over to the picture as it was printed, or back. */
  original(v: boolean): void;
  /** Hold that picture up so that it fills the screen, or put it back. */
  close(v: boolean): void;
  /** Something in the card's world, by keyboard or screen reader. */
  note(i: number): void;
  rackMove(n: number): void;
  /** The words under the card take more room, or less. */
  resized(): void;
  reload(): void;
}

const ORIGINAL = 'View original artwork';
/** Room to read beside the card rather than under it. Same query as style.css. */
const BESIDE = '(min-width: 860px), (orientation: landscape) and (min-width: 640px)';
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function createUI(root: HTMLElement, signal: AbortSignal, on: UIHandlers, init: { count: PackSize; deck: DeckChoice; sound: boolean; coarse: boolean }) {
  const btn = (label: string, node: IconNode | null, cls: string, fn: () => void, size = 18) => {
    const b = h('button', { type: 'button', class: `ar-btn ${cls}`.trim() }, node && icon(node, size), h('span', {}, label));
    b.addEventListener('click', fn, { signal });
    return b;
  };
  const iconBtn = (label: string, node: IconNode, cls: string, fn: () => void, size = 20) => {
    const b = h('button', { type: 'button', class: `ar-btn ar-icon ${cls}`, 'aria-label': label, title: label }, icon(node, size));
    b.addEventListener('click', fn, { signal });
    return b;
  };
  const relabel = (b: HTMLElement, label: string) => { const s = b.querySelector('span')!; if (s.textContent !== label) s.textContent = label; };
  /** A busy button lets go of the keyboard; it gets it back afterwards. */
  let held: HTMLElement | null = null;
  const busy = (b: HTMLButtonElement, v: boolean) => {
    if (v && document.activeElement === b) held = b;
    setBusy(b, v);
    if (v || held !== b) return;
    held = null;
    b.focus({ preventScroll: true });
  };
  const seg = <T extends string | number>(name: string, legend: string, options: [T, string, IconNode?][], value: T, fn: (v: T) => void) => {
    const inputs: HTMLInputElement[] = [];
    const set = h('fieldset', { class: 'ar-seg', id: `ar-${name}` }, h('legend', { class: 'ar-sr' }, legend));
    const row = h('div', { class: 'ar-seg-row' });
    for (const [v, label, node] of options) {
      const r = h('input', { type: 'radio', name: `ar-${name}`, value: String(v), ...(node && { 'aria-label': label, title: label }) });
      r.checked = v === value;
      r.addEventListener('change', () => fn(v), { signal });
      inputs.push(r);
      row.append(h('label', {}, r, h('span', {}, node ? icon(node, 22) : label)));
    }
    set.append(row);
    return { el: set, set(v: T) { inputs.forEach((r, i) => { r.checked = options[i][0] === v; }); } };
  };

  const canvas = h('canvas', { class: 'ar-canvas', 'aria-hidden': 'true' });
  const veil = h('div', { class: 'ar-veil', 'aria-hidden': 'true' });

  // Top bar.
  const sound = iconBtn('Sound', init.sound ? Volume2 : VolumeX, 'ar-sound', () => on.sound(sound.getAttribute('aria-pressed') !== 'true'));
  sound.setAttribute('aria-pressed', String(init.sound));
  const putBack = btn('Put it back', ArrowDown, 'ar-quiet', on.putBack);
  const leave = iconBtn('Return', ArrowLeft, 'ar-solid', on.leave, 22);
  // Turns the reading over and says for a moment which way it now is.
  const said = h('span', { class: 'ar-said', 'aria-hidden': 'true' });
  const swap = iconBtn('Read it reversed', CardFlip, 'ar-solid ar-swap', () => on.way(!wayNow), 24);
  const inside = h('div', { class: 'ar-inside' }, leave, swap, said);
  const wName = h('h2', { class: 'ar-wname' });
  const top = h('div', { class: 'ar-top' }, putBack, sound);
  /** As big as the part of the screen that nothing is cut out of. */
  const safe = h('div', { class: 'ar-safe', 'aria-hidden': 'true' });

  // Words over the scene.
  const name = h('h2', { class: 'ar-name' });
  const epithet = h('p', { class: 'ar-epithet' });
  const head = h('div', { class: 'ar-head' }, name, epithet);
  const hint = h('p', { class: 'ar-hint' });
  const status = h('p', { class: 'ar-sr', role: 'status', 'aria-live': 'polite' });
  const whisperName = h('b', {}), whisperText = h('span', {});
  const whisper = h('p', { class: 'ar-whisper' }, whisperName, whisperText);
  const marks = h('div', { class: 'ar-marks', role: 'group', 'aria-label': 'Things in the picture' });
  let markBtns: HTMLButtonElement[] = [], open = -1, glintTimer = 0;

  // The rack as one keyboard control.
  const rack = h('div', { class: 'ar-rack', role: 'slider', tabindex: '0', 'aria-label': 'Packs in the tray', 'aria-valuemin': '1', 'aria-valuemax': '999', 'aria-valuenow': '1' });
  rack.addEventListener('keydown', (e) => {
    const n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key];
    if (n) on.rackMove(n);
    else if (e.key === 'Enter' || e.key === ' ') on.take();
    else return;
    e.preventDefault();
  }, { signal });
  rack.addEventListener('click', () => on.take(), { signal }); // a screen reader's double tap
  // The pack in the hand is torn and emptied by hand. This lies over it, unseen, for those who can't.
  const stage = h('button', { type: 'button', class: 'ar-stage' });
  stage.addEventListener('click', () => on.pack(), { signal });

  // Docks, for the steps that have one.
  const cards = seg<PackSize>('cards', 'How many cards to draw', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], init.count, on.count);
  const deck = seg<DeckChoice>('deck', 'Draw from', [['full', 'Full deck', FullDeck], ['major', 'Major arcana', MajorCard]], init.deck, on.deck);
  const dRack = h('div', { class: 'ar-dock ar-dock-rack' }, h('div', { class: 'ar-opts' }, cards.el, deck.el));

  const again = h('button', { type: 'button', class: 'ar-plain ar-again' }, h('span', {}, 'Finish reading'), icon(ChevronRight, 20));
  again.addEventListener('click', () => on.another(), { signal });
  const dSpread = h('div', { class: 'ar-dock ar-dock-spread' }, again);
  const cardBtns: HTMLButtonElement[] = [];
  const cardLayer = h('div', { class: 'ar-cards' });

  // The original, held up close. The card itself is what is tapped; `closer` lies over it, unseen, for those who can't.
  const closer = h('button', { type: 'button', class: 'ar-closer', 'aria-label': 'See the original fill the screen' });
  closer.addEventListener('click', () => on.close(true), { signal });
  const unclose = h('button', { type: 'button', class: 'ar-plain' }, h('span', {}, 'Back'));
  unclose.addEventListener('click', () => on.close(false), { signal });
  const dClose = h('div', { class: 'ar-dock ar-dock-close' }, unclose);

  // Reading a card.
  const pName = h('h2', { class: 'ar-pname' });
  const pWay = h('p', { class: 'ar-pway' });
  const pKeys = h('ul', { class: 'ar-tags', 'aria-label': 'Keywords' });
  const pText = h('p', { class: 'ar-ptext' });
  let shownPull: Pull | null = null;
  const side = seg<'up' | 'rev'>('side', 'Meaning', [['up', 'Upright'], ['rev', 'Reversed']], 'up', (v) => on.way(v === 'rev'));
  let wayNow = false;
  const write = (v: 'up' | 'rev') => {
    if (!shownPull) return;
    const m = v === 'up' ? shownPull.card.upright : shownPull.card.reversed;
    pKeys.replaceChildren(...m.keywords.map((k) => h('li', {}, cap(k))));
    pText.textContent = m.text;
    body.scrollTop = 0;
    more();
  };
  const more = () => body.classList.toggle('is-more', body.scrollHeight - body.scrollTop - body.clientHeight > 6);
  const body = h('div', { class: 'ar-pbody', tabindex: '0', role: 'group', 'aria-label': 'Meaning' }, pText);
  body.addEventListener('scroll', more, { signal, passive: true });
  // Under a card held upright the text is one line until someone wants it, so that the card can be large.
  let unfolded = false;
  const fold = btn('More', ChevronDown, 'ar-fold', () => unfold(!unfolded, true));
  const read = h('div', { class: 'ar-read' }, body, fold);
  read.addEventListener('click', (e) => { if (!unfolded && fold.offsetParent && !fold.contains(e.target as Node)) unfold(true, true); }, { signal });
  const unfold = (v: boolean, moved = false) => {
    if (v === unfolded) return;
    const was = panel.offsetHeight;
    unfolded = v;
    panel.classList.toggle('is-open', v);
    relabel(fold, v ? 'Less' : 'More');
    setIcon(fold, v ? ChevronUp : ChevronDown);
    body.scrollTop = 0;
    more();
    if (!moved) return;
    on.resized();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) panel.animate([{ height: `${was}px` }, { height: `${panel.offsetHeight}px` }], { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }).finished.then(on.resized, () => {});
  };
  const panel = h('section', { class: 'ar-panel', 'aria-label': 'Meaning of this card' }, h('div', { class: 'ar-phead' }, h('div', {}, pName, pWay), side.el), pKeys, read);
  const enter = btn('Step inside', null, 'ar-primary', on.enter);
  let mend = on.retry;
  const retry = btn('Try again', null, 'ar-primary', () => mend());
  const orig = btn(ORIGINAL, null, 'ar-solid', () => on.original(!origNow));
  let origNow = false;
  const prev = btn('Previous', ArrowLeft, 'ar-solid', () => on.step(-1));
  const next = h('button', { type: 'button', class: 'ar-btn ar-solid' }, h('span', {}, 'Next'), icon(ArrowRight));
  next.addEventListener('click', () => on.step(1), { signal });
  const viewAll = btn('View all', null, 'ar-solid ar-all', on.back);
  // What went wrong, and what to do about it.
  const tTitle = h('b', {}), tText = h('span', {});
  const trouble = h('div', { class: 'ar-trouble', role: 'alert' }, icon(CircleAlert, 20), h('p', {}, tTitle, tText));
  const wrong: { world?: [string, string]; original?: [string, string] } = {};
  const tell = (what: keyof typeof wrong, title?: string, text = '') => {
    wrong[what] = title ? [title, text] : undefined;
    const [a, b] = wrong.world ?? wrong.original ?? ['', ''];
    trouble.hidden = !a;
    if (tTitle.textContent !== a) tTitle.textContent = a;
    if (tText.textContent !== b) tText.textContent = b;
  };
  const nav = h('div', { class: 'ar-nav' }, prev, viewAll, next);
  const dInspect = h('div', { class: 'ar-dock ar-dock-inspect' }, panel, trouble, h('div', { class: 'ar-row' }, enter, retry, orig), nav);

  const failText = h('p', {});
  const fail = h('section', { class: 'ar-fail', role: 'alert', hidden: true }, h('h2', {}, 'The stars went out'), failText, btn('Reload', RotateCcw, 'ar-primary', on.reload, 20));

  const layer = h('div', { class: 'ar-ui' }, safe, top, head, rack, stage, cardLayer, marks, hint, whisper, wName, inside, dRack, dSpread, closer, dInspect, dClose, status);
  const el = h('div', { class: 'ar', 'data-state': 'loading' }, canvas, h('p', { class: 'ar-loading' }, 'Setting out the packs…'), veil, layer, fail);
  root.append(el);

  const docks: Partial<Record<State, HTMLElement>> = { rack: dRack, spread: dSpread, inspect: dInspect };
  const set = (e: HTMLElement, visible: boolean) => { e.classList.toggle('is-on', visible); e.inert = !visible; };
  let state: State = 'loading', near = false, standing = false, hintText = '', whisperTimer = 0, whisperNext = 0, saidTimer = 0, halfTurns = 0;

  const ui = {
    el, canvas,
    show(s: State) {
      state = s;
      el.dataset.state = s;
      for (const d of [dRack, dSpread, dInspect]) set(d, docks[s] === d);
      set(rack, s === 'rack');
      set(head, s === 'rack');
      set(cardLayer, s === 'spread');
      set(stage, s === 'tear' || s === 'pull');
      set(sound, s === 'rack');
      if (s === 'spread') unfold(false);
      set(putBack, s === 'landing' || s === 'tear');
      set(inside, s === 'world');
      set(wName, false); // it comes when the world has settled
      near = false;
      set(dClose, false);
      dInspect.classList.remove('is-late', 'is-quick');
      ui.closable();
      if (!inside.classList.contains('is-on')) said.classList.remove('is-on');
      set(marks, s === 'world');
      if (s !== 'world') ui.hush();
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
    /** Once the foil has given, it can't go back in the tray. */
    tearing(started: boolean) { set(putBack, !started && (state === 'landing' || state === 'tear')); },
    /** What the pack does next, for keyboards and screen readers. */
    stage(label: string) { stage.setAttribute('aria-label', label); },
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
    },
    /** All cards are read: anywhere off the cards now leads to the next pack. */
    again(ready: boolean) { set(again, ready); },
    againPressed(v: boolean) { again.classList.toggle('is-pressed', v); },
    /** Screen box of card `i`, px, and how wide its name may run. */
    placeCard(i: number, x: number, y: number, w: number, hh: number, room: number) {
      const b = cardBtns[i];
      if (b) b.style.cssText = `--room:${room.toFixed(0)}px;width:${w.toFixed(1)}px;height:${hh.toFixed(1)}px;transform:translate(${(x - w / 2).toFixed(1)}px,${(y - hh / 2).toFixed(1)}px)`;
    },
    placeCloser(x: number, y: number, w: number, hh: number) { closer.style.cssText = `left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${w.toFixed(0)}px;height:${hh.toFixed(0)}px`; },
    /** The name of the world one is in. */
    title(v: boolean) { if (v !== wName.classList.contains('is-on')) set(wName, v); },
    /** The original fills the screen: the words and buttons go, and one way back stays. */
    close(v: boolean) {
      near = v;
      dInspect.classList.toggle('is-quick', v); // before the card gets there
      dInspect.classList.toggle('is-late', !v); // once it is out of the way again
      set(dInspect, !v);
      set(dClose, v);
      ui.closable();
    },
    /** Whether there is an original to be held up now. */
    closable() {
      const can = state === 'inspect' && !near && (origNow || standing), held = document.activeElement === closer;
      set(closer, can);
      if (held && !can && !near) orig.focus({ preventScroll: true });
    },
    /** Which way up the card is being read: the switch, the words, and the button inside its world. */
    way(reversed: boolean) {
      wayNow = reversed;
      side.set(reversed ? 'rev' : 'up');
      write(reversed ? 'rev' : 'up');
      const label = reversed ? 'Read it upright' : 'Read it reversed';
      swap.setAttribute('aria-label', label);
      swap.title = label;
      swap.classList.toggle('is-reversed', reversed);
      if (state !== 'world' && state !== 'dive') return;
      swap.style.setProperty('--turn', `${++halfTurns * 180}deg`);
      said.textContent = reversed ? 'Reversed' : 'Upright';
      said.classList.add('is-on');
      clearTimeout(saidTimer);
      saidTimer = window.setTimeout(() => said.classList.remove('is-on'), 1800);
    },
    read(p: Pull, reversed: boolean, i: number, n: number) {
      shownPull = p;
      pName.textContent = wName.textContent = p.card.name;
      pWay.textContent = p.reversed ? 'Drawn reversed' : 'Drawn upright';
      ui.way(reversed);
      prev.hidden = next.hidden = n < 2;
      relabel(viewAll, n < 2 ? 'Back' : 'View all');
      prev.disabled = i === 0;
      next.disabled = i === n - 1;
    },
    /** The button that turns the card over to its original and back. */
    original(is: 'away' | 'loading' | 'shown' | 'failed') {
      origNow = is === 'shown';
      busy(orig, is === 'loading');
      relabel(orig, is === 'loading' ? 'Loading it…' : origNow ? 'Flip back' : ORIGINAL);
      ui.closable();
      tell('original', is === 'failed' ? 'The original didn’t load' : undefined, 'Check your connection, then try it again.');
    },
    /** How the card's world is doing; `standsIn` if the original is what its front shows meanwhile. */
    world(is: 'loading' | 'ready' | 'again' | Trouble, standsIn = false) {
      const why = is in TROUBLES ? TROUBLES[is as Trouble] : null, ill = !!why || is === 'again';
      busy(enter, is === 'loading');
      relabel(enter, is === 'loading' ? 'Getting ready…' : 'Step inside');
      enter.hidden = ill;
      retry.hidden = !ill;
      busy(retry, is === 'again');
      standing = standsIn;
      ui.closable();
      orig.hidden = ill && !origNow; // it is there to be seen already, or can't be had either
      if (!orig.classList.contains('is-busy')) orig.disabled = standsIn && !origNow; // its place is kept, so that nothing jumps
      if (is === 'again') relabel(retry, 'Trying again…');
      else if (why) {
        relabel(retry, why.reload ? 'Reload' : 'Try again');
        mend = why.reload ? on.reload : on.retry;
        tell('world', standsIn ? 'Showing the original card' : 'This card hasn’t opened', why.text);
      } else tell('world');
    },
    /** A line over the world, with a small heading if it is about one thing. `stay` in seconds; the words keep off `clear`, a point in px. */
    whisper(text: string, title = '', stay = 5.2, clear?: { x: number; y: number }) {
      clearTimeout(whisperTimer);
      clearTimeout(whisperNext);
      const show = () => {
        whisperName.textContent = title;
        whisperText.textContent = text;
        whisper.classList.toggle('is-note', !!title);
        whisper.style.translate = '';
        if (clear) {
          const r = whisper.getBoundingClientRect(), o = layer.getBoundingClientRect(), x = clear.x + o.left, y = clear.y + o.top, up = Math.ceil(r.bottom - y + RING);
          const hides = x > r.left - RING && x < r.right + RING && y > r.top - RING && y < r.bottom + RING;
          if (hides && r.top - up > o.top + HEADROOM) whisper.style.translate = `0 ${-up}px`; // above it, if they fit under the buttons
        }
        whisper.classList.remove('is-going');
        whisper.classList.add('is-on');
        whisperTimer = window.setTimeout(() => ui.hush(), stay * 1000);
      };
      if (!whisper.classList.contains('is-on')) return show();
      // Another line is up: let it go first, quickly.
      whisper.classList.add('is-going');
      whisperNext = window.setTimeout(show, 150);
    },
    hush() {
      clearTimeout(whisperTimer);
      clearTimeout(whisperNext);
      whisper.classList.remove('is-on', 'is-going');
      ui.openMark(-1);
    },
    /** The things that can be tapped in this world, as buttons for the keyboard and as glints to show where they are. */
    marks(notes: readonly Note[]) {
      open = -1;
      markBtns = notes.map((n, i) => {
        const b = h('button', { type: 'button', class: 'ar-mark', 'aria-label': n.name, style: `--i:${i}` }, h('i', {}));
        b.addEventListener('click', () => on.note(i), { signal });
        return b;
      });
      marks.replaceChildren(...markBtns);
    },
    placeMark(i: number, x: number, y: number, seen: boolean) {
      const b = markBtns[i];
      b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      b.classList.toggle('is-away', !seen);
    },
    /** Let every mark glint for a moment. */
    glint(seconds = 3.4) {
      clearTimeout(glintTimer);
      marks.classList.add('is-lit');
      glintTimer = window.setTimeout(() => marks.classList.remove('is-lit'), seconds * 1000);
    },
    /** The note that is open, or −1; and whether any mark is showing, so that somebody keeps them in place. */
    get opened() { return open; },
    get marked() { return open >= 0 || marks.classList.contains('is-lit') || marks.contains(document.activeElement); },
    openMark(i: number) {
      if (i === open) return;
      markBtns[open]?.classList.remove('is-open');
      markBtns[i]?.classList.add('is-open');
      open = i;
      if (i >= 0) marks.classList.remove('is-lit');
    },
    sound(v: boolean) {
      sound.setAttribute('aria-pressed', String(v));
      setIcon(sound, v ? Volume2 : VolumeX, 20);
    },
    focus(which: 'rack' | 'stage' | 'enter' | 'leave' | 'closer' | 'unclose') { ({ rack, stage, enter: enter.hidden ? retry : enter, leave, closer, unclose })[which].focus({ preventScroll: true }); },
    focusCard(i: number) { cardBtns[i]?.focus({ preventScroll: true }); },
    /** Pixels the current step's controls take from each side of the stage. */
    insets(): { top: number; bottom: number; left: number; right: number } {
      const box = el.getBoundingClientRect(), d = docks[state], s = safe.getBoundingClientRect(), up = s.top - box.top;
      if (state === 'spread') return { top: up, bottom: box.bottom - s.bottom, left: 0, right: 0 };
      if (!d) return { top: 56 + up, bottom: state === 'pull' ? 72 : 40, left: 0, right: 0 };
      if (near) { // all of it, but for the word at the foot; on a wide screen that has the corner to itself
        const foot = box.bottom - s.bottom, low = matchMedia('(orientation: landscape)').matches ? 8 : box.bottom - unclose.getBoundingClientRect().top + 4;
        return { top: up + 8, bottom: Math.max(low, foot + 8), left: 0, right: 0 };
      }
      const r = d.getBoundingClientRect();
      if (state !== 'inspect') return { top: 56 + up, bottom: box.bottom - r.top, left: 0, right: 0 };
      more();
      const air = box.height < 520 ? 12 : 24;
      if (matchMedia(BESIDE).matches) return { top: air, bottom: air, left: 0, right: box.right - r.left };
      // On a very small screen the opened text lies over the foot of the card rather than squeeze it to a stamp.
      return { top: up + 14, bottom: Math.min(box.bottom - r.top, box.height * 0.7 - up - 14), left: 0, right: 0 };
    },
    headHeight() { return head.getBoundingClientRect().height; },
    placeHead(y: number) { head.style.transform = `translateY(${y.toFixed(1)}px)`; },
    /** The words step aside as the pack rises through them. */
    headFade(v: number) { const o = v > 0.99 ? '' : v.toFixed(2); if (name.style.opacity !== o) name.style.opacity = epithet.style.opacity = o; },
    /** Where the line of words goes: its top, or its middle. */
    placeHint(y: number, middle = false) { hint.style.top = `${y.toFixed(1)}px`; hint.style.translate = middle ? '0 -50%' : ''; },
    /** Short fade used instead of flights when motion is reduced. */
    blink() { veil.classList.add('is-on'); void veil.offsetWidth; requestAnimationFrame(() => veil.classList.remove('is-on')); },
    ready() { el.classList.add('is-ready'); },
    fail(text: string) { failText.textContent = text; fail.hidden = false; layer.inert = true; },
    dispose() { for (const t of [whisperTimer, whisperNext, glintTimer]) clearTimeout(t); el.remove(); },
  };
  return ui;
}
export type UI = ReturnType<typeof createUI>;
