/** What a scripted moment puts over the picture: the bars, the words in the lower one, a way out in the upper one, and at the end the names. */
import { h, useStyles } from '../../../lib/dom';
import type { Game } from '../game/types';
import { drawing } from '../ui/drawing';
import type { Row } from './scenes/credits';
import { cap } from '../ui/parts';
import css from './screen.css?inline';

/** Seconds a key is held to skip: long enough not to be the end of the jump that brought you here. */
const HOLD = 0.7;

export interface Screen {
  /** Bars, or only somewhere to put words. `skip` is called once, when they've held the key. While it is open the root has the class `is-scene`. */
  open(bars: boolean, skip: () => void): void;
  close(): void;
  caption(text: string | null): void;
  /** Names going by. Give it the share of the way they have gone, 0 to 1; null takes them away. */
  credits(rows: Row[]): (k: number | null) => void;
  update(dt: number): void;
}
export function makeScreen(game: Game): Screen {
  const { input, signal } = game,
    root = game.renderer.domElement.parentElement!,
    /** Read out as they change, for whoever isn't looking. */
    words = h('p', { class: 'ul-scene-words', role: 'status' }),
    chip = h('button', { class: 'ul-scene-skip', type: 'button' }),
    el = h('div', { class: 'ul-scene' }, chip, words);
  useStyles(css, signal);
  root.insertBefore(el, root.querySelector(':scope > .ul-panels'));
  signal.addEventListener('abort', () => el.remove(), { once: true });
  let quit: (() => void) | null = null,
    held = 0,
    ready = false,
    thumb = false,
    drawn = '';
  const done = () => {
    const f = quit;
    quit = null;
    el.classList.remove('can-skip');
    f?.();
  };
  // By thumb or mouse it is a button like any other, held the same way.
  chip.addEventListener('pointerdown', () => (thumb = true), { signal });
  for (const e of ['pointerup', 'pointercancel', 'pointerleave'] as const) chip.addEventListener(e, () => (thumb = false), { signal });
  chip.addEventListener('keydown', (e) => (e.code === 'Enter' || e.code === 'Space') && !e.repeat && done(), { signal });

  return {
    open(bars, skip) {
      root.classList.add('is-scene');
      el.classList.toggle('has-bars', bars);
      quit = bars ? skip : null;
      held = 0;
      ready = thumb = false;
    },
    close() {
      quit = null;
      root.classList.remove('is-scene');
      el.classList.remove('has-bars', 'can-skip');
    },
    caption(text) {
      words.classList.toggle('is-in', !!text);
      if (!text) return;
      words.textContent = text;
      words.classList.remove('is-tall');
      words.classList.toggle('is-tall', words.offsetHeight > parseFloat(getComputedStyle(words).minHeight) + 2);
    },
    credits(rows) {
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
        page = (r: Row) => h('div', {}, h('dt', {}, r.portrait && drawing(r.portrait, true), r.role), ...r.names.map((n) => h('dd', {}, n))),
        portraits = rows.filter((r) => r.portrait).map(page),
        list = rows.filter((r) => !r.portrait).map(page),
        share = (2 * portraits.length) / (rows.length + portraits.length),
        roll = h('dl', { class: 'ul-credits-roll' }, ...list),
        box = h('div', { class: 'ul-credits' + (calm ? ' is-still' : '') }, roll);
      el.prepend(box);
      let off = false, shown = -1;
      requestAnimationFrame(() => box.classList.add('is-in'));
      return (k) => {
        if (off) return;
        if (k === null) {
          off = true;
          box.classList.remove('is-in');
          setTimeout(() => box.remove(), 900);
          return;
        }
        if (k < share) {
          const i = Math.floor(k / share * portraits.length);
          if (shown !== i) {
            shown = i;
            roll.classList.add('is-portrait');
            roll.replaceChildren(portraits[i]);
          }
          return;
        }
        if (shown !== -1) {
          shown = -1;
          roll.classList.remove('is-portrait');
          roll.replaceChildren(...list);
        }
        k = (k - share) / (1 - share);
        if (calm) {
          const at = Math.min(list.length - 1, Math.floor(k * list.length));
          list.forEach((e, i) => e.classList.toggle('is-in', i === at));
          roll.style.top = `${(box.clientHeight - list[at].offsetHeight) / 2}px`;
        } else {
          // The last of them comes to rest in the middle.
          const end = list.at(-1)!,
            from = box.clientHeight,
            to = box.clientHeight / 2 - end.offsetTop - end.offsetHeight / 2;
          roll.style.transform = `translateY(${(from + (to - from) * Math.min(1, k / 0.94)).toFixed(1)}px)`;
        }
      };
    },
    update(dt) {
      // A conversation has its own keys, and its own way out.
      const may = !!quit && !game.ui.busy;
      el.classList.toggle('can-skip', may);
      if (!may) {
        held = 0;
        ready = false;
        return;
      }
      if (drawn !== input.device) {
        drawn = input.device;
        chip.replaceChildren(...(drawn === 'touch' ? ['Hold to skip'] : ['Hold', cap('use', input), 'to skip']));
      }
      const down = input.held('use') || thumb;
      ready ||= !down || thumb;
      held = down && ready ? held + dt : 0;
      chip.classList.toggle('is-held', held > 0);
      chip.style.setProperty('--held', String(Math.min(1, held / HOLD)));
      if (held >= HOLD) done();
    },
  };
}
