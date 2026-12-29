import { ArrowRight, Check, ChevronsRight, LockKeyhole } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import { modelIcon, models } from './models';
import { completionName } from './completion';
import { completionModelStart, tiers, zoneModelStart } from './wardrobe';
import { zones } from './zones';
import { chestCost, chestMeter, completionProgress, storyFriends, type Progress } from './progress';
import { diamond } from './sprites';
import { beats, prizeScene, reel } from './reveal';
import { treasure } from './treasure';
import { surface } from './stack';

export type ChestCue = 'drop' | 'charge' | 'open' | 'tick' | 'lock' | 'reveal' | 'skip';
const colour = (id: number) => '#' + models[id].accent.toString(16).padStart(6, '0');

let thumbnail: HTMLCanvasElement | undefined;
function littleChest() {
  if (!thumbnail) {
    const view = surface(88, 78);
    treasure()(view, 44, 60, 2.85, .42, 0);
    thumbnail = view.canvas;
  }
  const ctx = surface(88, 78);
  ctx.drawImage(thumbnail, 0, 0);
  return ctx.canvas;
}

export function meter(state: Progress) {
  const { gems, goal, full } = chestMeter(state.book);
  const description = full ? 'All gem chest models unlocked' : gems + ' of ' + goal + ' gems toward the next model';
  return h('span', { class: 'sk-meter', title: description, 'aria-label': description },
    littleChest(), full ? icon(Check, 17) : diamond(), full ? 'All' : gems + '/' + goal);
}

export function collection(state: Progress, equip: (id: number) => void, listen: (id: number) => void) {
  const grid = h('div', { class: 'sk-catalogue' });
  const preview = h('div', { class: 'sk-specimen', 'aria-live': 'polite' });
  const earned = (id: number) => state.unlocked.includes(id);
  const choices = models.map(({ name, tier }, id) => {
    const owned = earned(id), zone = zones[id - zoneModelStart];
    const route = completionName(id);
    const label = zone ? zone.name + ' friend reward' : route ? route + ' completion reward' : 'Locked model ' + id;
    const item = h('button', { type: 'button', 'data-model': id, 'aria-label': owned ? name : label,
      'aria-description': route ?? (zone ? zone.name + ' story friends' : tier), 'aria-pressed': String(id === state.model),
      disabled: !owned && id < zoneModelStart, onclick: event => {
        inspect(id);
        if ((event as MouseEvent).detail === 0) preview.querySelector('button')?.focus();
      } },
    modelIcon(id, 46), owned ? null : icon(LockKeyhole, 14), id === state.model ? icon(Check, 15) : null);
    item.toggleAttribute('data-locked', !owned);
    item.style.setProperty('--accent', colour(id));
    item.style.setProperty('--tier', tiers[tier].colour);
    return item;
  });
  function inspect(id: number, audible = true) {
    if (audible && earned(id)) listen(id);
    const current = id === state.model;
    choices.forEach((button, i) => button.toggleAttribute('data-selected', i === id));
    const zone = id - zoneModelStart, region = zones[zone];
    const owned = earned(id);
    const route = completionName(id);
    let label: string = models[id].tier;
    if (route) {
      const { clear, total } = completionProgress(state.book, id);
      label = owned ? route + ' complete' : clear + ' / ' + total + ' cleared';
    } else if (region) label = owned ? region.name : storyFriends(state.book, zone) + '/4 story friends';
    preview.style.setProperty('--tier', route ? colour(id) : region?.tint ?? tiers[models[id].tier].colour);
    preview.replaceChildren(modelIcon(id, 80, -.16),
      h('div', {}, h('h3', {}, owned ? models[id].name : route ?? region.name),
        h('span', { class: 'sk-tier' }, label)),
      owned ? h('button', { type: 'button', class: 'sk-btn', disabled: current, onclick: () => equip(id) },
        icon(Check, 17), current ? 'Equipped' : 'Equip') : icon(LockKeyhole, 22));
  }
  grid.addEventListener('keydown', e => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -5, ArrowDown: 5 }[e.key];
    if (!step) return;
    e.preventDefault();
    const start = choices.indexOf(e.target as HTMLButtonElement);
    for (let i = start + step; i >= 0 && i < choices.length; i += step) {
      if (choices[i].disabled) continue;
      choices[i].focus();
      inspect(i);
      return;
    }
  });
  grid.append(...choices.slice(0, zoneModelStart), h('div', { class: 'sk-collection-heading' }, 'Story friends'),
    ...choices.slice(zoneModelStart, completionModelStart),
    h('div', { class: 'sk-collection-heading' }, 'Level completion'), ...choices.slice(completionModelStart));
  inspect(state.model, false);
  queueMicrotask(() => {
    const choice = choices[state.model];
    if (choice.isConnected) choice.scrollIntoView({ block: 'nearest' });
  });
  const status = h('div', { class: 'sk-model-count' }, meter(state),
    state.unlocked.length === models.length ? 'Collection complete!' : state.unlocked.length + ' / ' + models.length + ' models');
  return h('div', { class: 'sk-collection' }, preview, grid, status);
}

// The save already contains the prize. The animation only presents it.
export function giftPanel(state: Progress, cue: (sound: ChestCue, progress?: number) => void, accept: (equip: boolean) => void) {
  const id = state.gift!, name = models[id].name;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const number = chestMeter(state.book).earned;
  const { canvas, sky, draw } = prizeScene(id, number);
  const heading = h('h2', { id: 'sk-title', 'aria-live': 'polite' }, 'Gem chest');
  const label = h('div', { class: 'sk-world' }, diamond(), chestCost(number) + ' gems');
  const controls = h('div', { class: 'sk-gift-choice' });
  const panel = h('div', { class: 'sk-panel sk-gift' }, label, heading, canvas, controls,
    h('div', { class: 'sk-stardust', 'aria-hidden': 'true' }, sky));
  let shown = false, past = 0, start: number | undefined;

  function reveal(skipped = false) {
    if (shown) return;
    shown = true;
    canvas.removeEventListener('click', skip);
    panel.dataset.revealed = 'true';
    const { tier } = models[id];
    panel.style.setProperty('--prize', colour(id));
    panel.style.setProperty('--tier', tiers[tier].colour);
    label.replaceChildren(tier + ' model');
    heading.textContent = name;
    const equip = h('button', { type: 'button', class: 'sk-btn sk-primary', onclick: () => accept(true) }, icon(Check, 20), 'Equip now');
    controls.replaceChildren(equip, h('button', { type: 'button', class: 'sk-btn', onclick: () => accept(false) },
      'Continue', icon(ArrowRight, 18)));
    cue(skipped ? 'skip' : 'reveal');
    if (panel.isConnected) equip.focus({ preventScroll: true });
  }
  function skip() {
    // Also settle the artwork if the motion preference changes mid-burst.
    // reveal() keeps the sound, focus and buttons a one-time event.
    past = beats.reveal + 2.2;
    start = performance.now() - past * 1000;
    reveal(true);
    draw(past);
  }
  function animate(now: number) {
    if (!panel.closest('dialog[open]')) return;
    if (still.matches) { skip(); return; }
    start ??= now;
    const t = Math.max(past, (now - start) / 1000);
    if (!shown) {
      // A backgrounded tab can jump several beats. Play only the current one.
      if (t >= beats.reveal) reveal();
      else if (past < beats.lock && t >= beats.lock) cue('lock');
      else if (past < beats.open && t >= beats.open) cue('open');
      else if (past < beats.charge && t >= beats.charge) cue('charge');
      else if (past < beats.drop && t >= beats.drop) cue('drop');
      else if (Math.round(reel(t)) !== Math.round(reel(past))) cue('tick', reel(t) / reel(beats.lock));
    }
    draw(t);
    past = t;
    requestAnimationFrame(animate);
  }
  const skipButton = h('button', { type: 'button', class: 'sk-btn sk-skip', onclick: skip }, icon(ChevronsRight, 19), 'Skip');
  controls.append(skipButton);
  canvas.addEventListener('click', skip, { once: true });
  if (still.matches) skip();
  else requestAnimationFrame(animate);
  return panel;
}
