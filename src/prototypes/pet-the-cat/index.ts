import { ChevronLeft, Volume2, VolumeX, ZoomIn, ZoomOut } from 'lucide';
import { h, useStyles } from '../../lib/dom';
import { setBusy } from '../../lib/feedback';
import { icon, setIcon } from '../../lib/icon';
import type { MountFn } from '../../types';
import { BREEDS, type Breed } from './breeds';
import facesUrl from './faces.webp';
import { Sound } from './sound';
import { Stage } from './stage';
import css from './style.css?inline';

const SEEN = 'pet-the-cat:breed', LIST = 'pet-the-cat:list';
const recall = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const remember = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* private browsing */ } };

export const mount: MountFn = (container, { signal }) => {
  useStyles(css, signal);
  const asked = new URLSearchParams(location.hash.split('?')[1] ?? '').get('breed') ?? recall(SEEN);
  let breed = BREEDS.find((b) => b.id === asked) ?? BREEDS[0];
  let stage: Stage | null = null;
  const sound = new Sound(signal);

  // ---- who's here, and how they feel about it
  const name = h('strong', { class: 'ptc-name' }, breed.name);
  const mood = h('span', { class: 'ptc-mood' }, 'On the way…');
  const said = h('p', { class: 'ptc-sr', role: 'status' });
  const card = h('div', { class: 'ptc-card' }, name, mood);

  const soundBtn = h('button', { type: 'button', class: 'ptc-btn', onclick: () => {
    const on = !sound.on;
    sound.toggle(on);
    setIcon(soundBtn, on ? Volume2 : VolumeX);
    soundBtn.lastChild!.textContent = on ? 'Mute' : 'Unmute';
  } }, icon(Volume2), h('span', {}, 'Mute'));
  const closeBtn = h('button', { type: 'button', class: 'ptc-btn', disabled: true, onclick: () => stage?.closeUp(!stage.isClose) }, icon(ZoomIn), h('span', {}, 'Get closer'));
  const showClose = (close: boolean) => {
    setIcon(closeBtn, close ? ZoomOut : ZoomIn);
    closeBtn.lastChild!.textContent = close ? 'Step back' : 'Get closer';
  };

  const hint = h('p', { class: 'ptc-hint' }, matchMedia('(pointer: coarse)').matches
    ? 'Stroke the cat with a finger. Use the space around it to look about, or two fingers to zoom.'
    : 'Stroke the cat with the mouse. Drag the space around it to look about, scroll to zoom.');

  // ---- the other cats
  const chips = BREEDS.map((b, i) => {
    const chip = h('button', { type: 'button', class: 'ptc-chip', disabled: true, 'aria-pressed': b === breed ? 'true' : 'false', title: b.note, onclick: () => choose(b) },
      h('span', { class: 'ptc-face', style: `background-image:url(${facesUrl});background-position:${(i / (BREEDS.length - 1)) * 100}% 0` }),
      h('span', { class: 'ptc-chip-name' }, b.name));
    return chip;
  });
  const list = h('div', { class: 'ptc-list', id: 'ptc-list', role: 'group', 'aria-label': 'Choose a cat' }, ...chips);
  const listBtn = h('button', { type: 'button', class: 'ptc-toggle', 'aria-controls': 'ptc-list', onclick: () => {
    const open = root.classList.contains('is-shut');
    showList(open);
    remember(LIST, open ? 'open' : 'shut');
  } }, h('span', {}, 'Cats'), icon(ChevronLeft));
  const side = h('div', { class: 'ptc-side', onkeydown: (e: Event) => {
    if ((e as KeyboardEvent).key !== 'Escape' || root.classList.contains('is-shut')) return;
    listBtn.focus();
    listBtn.click();
  } }, listBtn, list);
  const veil = h('div', { class: 'ptc-veil' });
  const root = h('div', { class: 'ptc' }, veil, side, card, h('div', { class: 'ptc-dock' }, hint, h('div', { class: 'ptc-actions' }, closeBtn, soundBtn)), said);
  const showList = (open: boolean) => {
    root.classList.toggle('is-shut', !open);
    listBtn.setAttribute('aria-expanded', String(open));
    list.inert = !open;
    stage?.reframe();
  };
  container.append(root);
  // on a phone held upright the cat needs the width more than the list does
  const kept = recall(LIST);
  showList(kept ? kept === 'open' : root.clientWidth >= 600);

  const mark = () => {
    chips.forEach((c, i) => c.setAttribute('aria-pressed', String(BREEDS[i] === breed)));
    chips[BREEDS.indexOf(breed)].scrollIntoView({ block: 'center', inline: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const busy = (which: number) => chips.forEach((c, i) => c.classList.toggle('is-coming', i === which));

  function choose(b: Breed) {
    sound.wake();
    if (!stage || (b === breed && stage.state === 'here')) return;
    const was = stage.breed;
    breed = b;
    remember(SEEN, b.id);
    mark();
    busy(BREEDS.indexOf(b));
    stage.swap(b);
    name.textContent = b.name;
    mood.textContent = 'On the way in';
    said.textContent = was === b ? `${b.name} is on the way in.` : `${was.name} is off. ${b.name} is on the way in.`;
  }

  // The words follow the cat's feelings, but not so fast that they flicker.
  let shown = '', next = '', since = 0;
  const timer = setInterval(() => {
    if (!stage || document.hidden) return;
    showClose(stage.isClose);
    if (stage.state !== 'here') return;
    const m = stage.brain.mood;
    if (m !== next) { next = m; since = 0; return; }
    if (++since === 3 && m && m !== shown) { shown = m; mood.textContent = m; }
  }, 250);

  const start = async () => {
    veil.className = 'ptc-veil';
    veil.replaceChildren(h('div', { class: 'ptc-loading', role: 'status' }, h('span', { class: 'spinner' }), `Letting the ${breed.name} in…`));
    try {
      const s = await Stage.create(root, signal, sound, {
        covered: () => (root.classList.contains('is-shut') ? 0 : side.offsetLeft + side.offsetWidth),
        arrived(b) {
          busy(-1);
          name.textContent = b.name;
          mood.textContent = b.note;
          shown = b.note;
          said.textContent = `${b.name} is here. ${b.note}.`;
        },
        touched() {
          root.classList.add('has-petted');
        },
        lost() {
          stage?.dispose();
          stage = null;
          fail('The browser needed its graphics memory back.', 'Bring the cat back');
        },
      }, breed);
      stage = s;
      if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).petTheCat = s;
      name.textContent = breed.name;
      mood.textContent = breed.note;
      said.textContent = `${breed.name} is here. ${breed.note}.`;
      for (const b of [...chips, closeBtn]) b.disabled = false;
      mark();
      veil.classList.add('is-gone');
    } catch (err) {
      if (signal.aborted) return;
      console.error(err);
      fail(navigator.onLine === false ? 'You’re offline, so the cat can’t get here.' : hasWebGL() ? 'The cat didn’t turn up.' : 'This browser can’t draw 3D (WebGL 2 is off).', 'Try again');
    }
  };
  function fail(why: string, again: string) {
    for (const b of [...chips, closeBtn]) b.disabled = true;
    const btn = h('button', { type: 'button', class: 'ptc-btn ptc-retry', onclick: () => { setBusy(btn, true); void start(); } }, again);
    veil.className = 'ptc-veil';
    veil.replaceChildren(h('div', { class: 'ptc-loading', role: 'alert' }, h('strong', {}, why), btn));
  }
  void start();

  return () => {
    clearInterval(timer);
    stage?.dispose();
    stage = null;
    root.remove();
  };
};

function hasWebGL() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}
