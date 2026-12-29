import { ArrowLeft, ArrowRight, Flag, Music2, Play, RotateCcw,
  Sprout, Volume2, VolumeX, X } from 'lucide';
import { h } from '../../lib/dom';
import { icon, type IconNode } from '../../lib/icon';
import { campaign, journey } from './course';
import { intro } from './levels';
import { panorama } from './orchard';
import { diamond, goldenFruit } from './sprites';
import { friendIcon, modelIcon } from './models';
import { collection, giftPanel, meter, type ChestCue } from './chest';
import { earnsFruit, routes, zoneSize, type Progress } from './progress';
import { reunionPanel } from './reunion';
import { completionPanel } from './completion';
import type { CompletionCue } from './fanfare';
import { zones } from './zones';

type Reward = 'chest' | 'reunion' | 'completion';
export function isReward(panel?: Panel): panel is Reward {
  return panel === 'chest' || panel === 'reunion' || panel === 'completion';
}
export type Panel = 'pause' | 'map' | Reward | 'intro' | 'travel' | 'result' | 'models';
export type Actions = {
  load: (level: number) => void;
  retry: () => void;
  open: (panel: Panel) => void;
  resume: () => void;
  visit: () => void;
  travel: (zone: number, bonus?: boolean) => void;
  onIsland: () => boolean;
  chart: () => HTMLDivElement;
  zone: () => number;
  started: () => boolean;
  tick: () => void;
  fanfare: (friend?: number) => void;
  completionCue: (cue: CompletionCue) => void;
  visiting: () => boolean;
  toggle: () => void;
  toggleMusic: () => void;
  canSave: () => boolean;
  map: () => HTMLCanvasElement;
  equip: (id: number) => void;
  accept: (wear: boolean, keepAll?: boolean) => void;
  preview: (id: number) => void;
  chestCue: (cue: ChestCue, progress?: number) => void;
};
export const paths = routes(campaign, journey.length);
export const numberOf = paths.number;
export const hubName = (id: number) => paths.optional(id) ? 'Bonus island' : 'Orchard';

export function button(label: string, node: IconNode, click: () => void, compact = false) {
  return h('button', { type: 'button', class: 'sk-btn', 'aria-label': label, title: label, onclick: () => click() },
    icon(node, 20), compact ? null : h('span', {}, label));
}

export function atlas(root: HTMLElement, dialog: HTMLDialogElement, actions: Actions) {
  function show(which: Panel, state: Progress, current: number, shots: number, taken: number, rescued: boolean,
    milestone: string, finale: boolean, back: boolean) {
    const { book } = state;
    const here = Math.floor(current / zoneSize), region = zones[here];
    const course = journey[current];
    const visiting = actions.visiting(), onIsland = actions.onIsland();
    const close = button('Close', X, actions.resume, true);
    close.classList.add('sk-close');
    const title = h('h2', { id: 'sk-title' });
    const over = h('div', { class: 'sk-world' }, onIsland ? zones[actions.zone()].name + ' · Bonus island' : visiting ? 'Orchard' : region.name + '  ·  ' + numberOf(current));
    let body = h('div', { class: 'sk-panel' }, over, title);
    const primary = (label: string, symbol: IconNode, run: () => void) => {
      const b = button(label, symbol, run);
      b.classList.add('sk-primary');
      body.append(b);
    };
    const retry = button(onIsland ? 'Recenter' : visiting ? 'To centre' : 'Retry', RotateCcw, actions.retry);
    const garden = visiting ? button('Orchard map', Sprout, () => actions.open('travel')) : button(hubName(current), Sprout, actions.visit);
    dialog.dataset.panel = which;
    dialog.dataset.direction = back ? 'back' : dialog.open ? 'forward' : 'open';
    dialog.style.setProperty('--tint', visiting ? '#baff29' : region.tint);
    if (which !== 'result') body.append(close);
    const startSound = state.audio && !actions.started() && !navigator.userActivation?.hasBeenActive ? actions.tick : undefined;
    if (which === 'completion') {
      body = completionPanel(state, actions.completionCue, actions.accept, startSound);
    } else if (which === 'chest') {
      body = giftPanel(state, actions.chestCue, actions.accept);
      dialog.style.setProperty('--tint', '#ffda26');
    } else if (which === 'reunion') {
      body = reunionPanel(state.reunions[0], actions.fanfare, actions.accept, startSound);
      // A returning player may already have finished all twelve zones.
      if (state.reunions.length > 1) {
        body.append(h('button', { type: 'button', class: 'sk-keep-all', onclick: () => actions.accept(false, true) },
          'Keep all ' + state.reunions.length + ' models'));
      }
    } else if (which === 'models') {
      title.textContent = 'Models';
      over.remove();
      body.append(collection(state, actions.equip, actions.preview));
    } else if (which === 'map') {
      over.textContent = 'Map   ·   ' + numberOf(current);
      title.textContent = course.name;
      if (course.bonus) body.append(h('p', { class: 'sk-tagline' }, course.lesson));
      const chart = actions.map();
      chart.className = 'sk-map';
      body.append(chart, h('div', { class: 'sk-legend' },
        h('span', {}, modelIcon(state.model, 20), 'You'),
        h('span', {}, diamond(), 'Gem'),
        h('span', { class: 'sk-friend' }, friendIcon(20), 'Friend'),
        h('span', { class: 'sk-orange' }, icon(Flag, 16), 'Flag'),
        'obstacles' in chart.dataset ? h('span', { class: 'sk-obstacle' }, 'Solid') : null));
    } else if (which === 'intro') {
      body = intro(state, actions, !root.hasAttribute('data-standalone'));
    } else if (which === 'travel') {
      body = actions.chart();
    } else if (which === 'pause') {
      title.textContent = 'Paused';
      body.append(panorama(onIsland ? actions.zone() : visiting ? zones.length - 1 : here, book, visiting && !onIsland));
      primary('Resume', Play, actions.resume);
      const sound = button('Sound', Volume2, () => { actions.toggle(); updateSound(); });
      function updateSound() {
        const label = state.audio ? 'Sound on' : 'Sound off';
        sound.setAttribute('aria-label', label);
        sound.title = label;
        sound.replaceChildren(icon(state.audio ? Volume2 : VolumeX, 20), h('span', {}, label));
      }
      const music = button('Music', Music2, () => { actions.toggleMusic(); updateMusic(); });
      function updateMusic() {
        const label = state.music ? 'Music on' : 'Music off';
        music.setAttribute('aria-label', label);
        music.title = label;
        music.replaceChildren(icon(state.music ? Music2 : VolumeX, 20), h('span', {}, label));
      }
      updateSound();
      updateMusic();
      body.append(h('button', { type: 'button', class: 'sk-btn sk-open-models', 'aria-label': 'Models',
        onclick: () => actions.open('models') }, modelIcon(state.model, 36), 'Models', meter(state)),
      h('div', { class: 'sk-row' }, garden, retry),
      h('div', { class: 'sk-row' }, sound, music));
      if (!actions.canSave()) body.append(h('p', { class: 'sk-save' }, 'Saving unavailable. Progress lasts this session.'));
      if (!root.hasAttribute('data-standalone')) {
        body.append(h('a', { href: '#/', class: 'sk-library' }, icon(ArrowLeft, 16), 'Back to library'));
      }
    } else {
      const optional = paths.optional(current), next = paths.next(book, current);
      const chapter = paths.chapter(here, optional);
      const last = current === campaign.at(-1);
      const zoneEnd = !optional && chapter.at(-1) === current;
      const ending = finale || (last && campaign.every(i => book[i]));
      const golden = ending && campaign.every(i => book[i]?.fruit);
      const filled = chapter.every(i => book[i]);
      over.textContent = ending ? 'Slingkin' : region.name + '   ·   ' + numberOf(current);
      title.textContent = golden ? 'A golden orchard!' : ending ? 'Home at last!' :
        zoneEnd && filled ? 'Zone clear!' : course.name + ' clear!';
      const record = book[current]!;
      over.append(meter(state));
      const stats = h('div', { class: 'sk-line' }, `${shots} ${shots === 1 ? 'shot' : 'shots'}   ·   Par ${course.par}   ·   Best ${record.shots}`);
      body.append(panorama(ending ? zones.length - 1 : here, book, ending));
      const result = h('div', { class: 'sk-result' }, ...[0, 1, 2].map(i => {
        const gem = diamond();
        if (i >= taken) gem.className = 'sk-empty';
        return gem;
      }), h('span', { class: 'sk-friend' + (rescued ? '' : ' sk-empty') }, friendIcon(27)),
      earnsFruit({ shots, gems: taken, rescued }, course.par) ? goldenFruit() : null);
      body.append(h('div', { class: 'sk-record' }, stats, result));
      if (milestone && !ending) body.append(h('p', { class: 'sk-milestone' }, milestone));
      if (ending) primary('Orchard', Sprout, actions.visit);
      else {
        const action = optional ? (paths.optional(next) ? 'Next bonus' : 'Return to story') :
          last ? 'Next uncleared level' : zoneEnd ? 'Enter ' + zones[here + 1].name : 'Next level';
        primary(action, ArrowRight, () => actions.load(next));
      }
      body.append(h('div', { class: 'sk-row' }, retry, ending ? null : garden));
    }
    dialog.replaceChildren(body);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    const first = dialog.querySelector<HTMLButtonElement>('.sk-primary, .sk-skip, [data-model][aria-pressed=true], [aria-current]') ?? close;
    first.focus({ preventScroll: true });
  }
  return { show };
}
