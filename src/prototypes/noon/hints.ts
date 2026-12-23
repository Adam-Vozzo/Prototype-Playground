/**
 * A nudge, for anyone who wants one. Under the map, each place you have been to
 * and not finished with can be asked about: one plain sentence, only when pressed.
 */
import { ArrowDown, MessageCircleQuestionMark } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import { MOMENTS } from './moments';
import type { Save } from './save';

const HINTS: Record<string, string> = {
  midnight: 'The gate stands in two days at once. Go and stand in it.',
  voice: 'Walk until the hum is all round you. Then stand still, for longer than is comfortable.',
  far: 'You have stood on the stone. Go and see what tomorrow made of it.',
  sleeper: 'At dawn your shadow is long. Climb the sheet of land and lay your shadow across the eyelid.',
  orchard: 'One tree was never planted. It could have been, yesterday, in the same spot.',
  stair: 'The stain on the walls is how high the sea was. Walk here on the day it was that high.',
  dial: 'The blade’s shadow lies right across the pit. Trust it.',
  vase: 'It breaks as you walk east and mends as you walk west. Reach in while it is open.',
  parts: 'The slices hang at different distances, but their shadows share one wall. Walk until the shadows fit.',
  well: 'You can’t reach the ball. Late in the afternoon, your shadow can.',
  spire: 'That shadow is a floor, and it grows as it gets later. Walk out along it.',
  crowd: 'Every blade carries a scrap of one picture. Find where the scraps line up, and wait there.',
  theatre: 'The nearer you stand to the lamp, the bigger you are on the wall.',
};
/** One place goes by another name until the day it can be found in. */
const MET: Record<string, { id: string; name: string }> = { far: { id: 'nowhere', name: 'Nowhere in particular' } };
const IDLE = 'Each of these still has something. Press one for a hint.';

export function createHints(signal: AbortSignal) {
  const list = h('div', { class: 'nn-d-list' }), says = h('p', { class: 'nn-ask-says', 'aria-live': 'polite' });
  const el = h('section', { class: 'nn-ask', 'aria-label': 'Places that still have something' }, list, says);
  // On most screens the questions are below the fold. This says so, until you are down there.
  const count = h('span');
  const jump = h('button', { type: 'button', class: 'nn-btn nn-chip', hidden: true, style: 'position:sticky;bottom:0;z-index:4;flex:none' }, icon(MessageCircleQuestionMark, 18), count, icon(ArrowDown, 18));
  const look = () => {
    const box = el.parentElement;
    jump.hidden = !box?.closest('.nn-map') || !el.offsetHeight || el.getBoundingClientRect().top < box.getBoundingClientRect().bottom - 60;
  };
  jump.addEventListener('click', () => {
    el.scrollIntoView({ block: 'end', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    list.querySelector('button')?.focus({ preventScroll: true });
  }, { signal });
  const watch = new ResizeObserver(look);
  watch.observe(el);
  signal.addEventListener('abort', () => watch.disconnect(), { once: true });
  let box: HTMLElement | null = null;
  return {
    el,
    update(save: Save) {
      const open = MOMENTS.filter((m) => !save.found.some((f) => f.id === m.id) && save.seen.some((s) => [m.id, MET[m.id]?.id].includes(s.split(':')[1])));
      el.hidden = !open.length;
      if (el.parentElement !== box) {
        box = el.parentElement;
        el.before(jump);
        box?.addEventListener('scroll', look, { signal, passive: true });
      }
      count.textContent = open.length > 1 ? `Ask about ${open.length} places` : 'Ask about one place';
      says.textContent = IDLE;
      const chips = open.map((m) => {
        const b = h('button', { type: 'button', class: 'nn-btn nn-d-chip', 'aria-pressed': 'false' }, icon(MessageCircleQuestionMark, 18), h('span', {}, MET[m.id] && !save.seen.includes(`${m.day}:${m.id}`) ? MET[m.id].name : m.name));
        b.addEventListener('click', () => {
          const on = b.getAttribute('aria-pressed') !== 'true';
          for (const c of chips) c.setAttribute('aria-pressed', String(c === b && on));
          says.textContent = on ? HINTS[m.id] : IDLE;
          says.scrollIntoView({ block: 'nearest' });
        }, { signal });
        return b;
      });
      list.replaceChildren(h('p', {}, 'Ask about'), ...chips);
    },
  };
}
