import {
  ArrowRight, Check, CircleHelp, House, Library, Map as MapIcon, Music,
  Play, RotateCcw, Settings, Sparkles, Star, Trophy, Volume2, X, Zap,
} from 'lucide';
import { h } from '../../lib/dom';
import { icon, type IconNode } from '../../lib/icon';
import { critter, number } from './art';
import { zoneRule, zoneRuleText } from './bonus';
import { species } from './creatures';
import type { MoveResult, Run } from './engine';
import type { Journal } from './journal';
import { collection } from './critters';
import { badge } from './journey';
import { zones } from './scoring';

export function button(title: string, symbol: IconNode, action: () => void, style = '') {
  return h('button', { type: 'button', class: 'cs-btn ' + style, onclick: action },
    icon(symbol, 20), h('span', {}, title));
}

interface Actions {
  save: () => void;
  start: (mode: Run['mode'], restart?: boolean) => void;
  map: () => void;
  arrows: () => boolean;
  toggleArrows: () => void;
  audio: () => void;
  learn: () => void;
  home: () => void;
  sync: () => void;
}

export function menus(journal: Journal, actions: Actions, standalone: boolean) {
  const dialog = h('dialog', { class: 'cs-dialog cs-frame', 'aria-labelledby': 'cs-heading' });
  function close() { dialog.close(); }
  dialog.addEventListener('close', actions.sync);
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
  });
  function show(title: string, symbol: IconNode | null, ...contents: HTMLElement[]) {
    const exit = h('button', { class: 'cs-close', 'aria-label': 'Close', onclick: close }, icon(X, 22));
    dialog.replaceChildren(
      h('div', { class: 'cs-modal-title' },
        h('h2', { id: 'cs-heading', tabindex: '-1' }, symbol && icon(symbol, 24), title), exit), ...contents);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('h2')!.focus({ preventScroll: true });
    actions.sync();
  }

  function totals() {
    const value = (symbol: IconNode, label: string, points: number) =>
      h('div', {}, h('span', { class: 'cs-shift' }, icon(symbol, 17), label), h('b', {class:points >= 1_000_000 ? 'cs-large-number' : ''}, number(points)));
    return h('div', { class: 'cs-points' },
      value(Star, 'Stars', journal.run.score), value(Trophy, 'Best', journal.best));
  }

  function pause(home = false) {
    const settings = h('div', { class: 'cs-row cs-settings' });
    const toggles = [
      ['effects', 'Sounds', Volume2], ['music', 'Music', Music], ['motion', 'Motion', Sparkles],
    ] as const;
    for (const [key, label, symbol] of toggles) {
      const item = button(label, symbol, () => {
        journal[key] = !journal[key];
        item.setAttribute('aria-pressed', String(journal[key]));
        actions.save();
        if (key !== 'motion') actions.audio();
        actions.sync();
      });
      item.setAttribute('aria-pressed', String(journal[key]));
      settings.append(item);
    }
    if (!home) {
      const pad = button('Arrows', ArrowRight, () => {
        actions.toggleArrows();
        pad.setAttribute('aria-pressed',String(actions.arrows()));
      });
      pad.setAttribute('aria-pressed',String(actions.arrows()));
      settings.append(pad);
    }
    const options: HTMLElement[] = home ? [settings] : [totals(), settings];
    if (home && journal.legacyBest) options.push(h('p', {class: 'cs-challenge'}, icon(Trophy), 'Old record', number(journal.legacyBest)));
    if (!home) {
      options.push(button('How to play', CircleHelp, () => { close(); actions.learn(); }));
      options.push(button('Restart zone', RotateCcw, () => {
        show('Restart here?', RotateCcw, h('p', {}, 'New board. Keep your critters and map.'),
          h('div', { class: 'cs-row' }, button('Back', X, () => pause()),
            button('Restart', RotateCcw, () => { close(); actions.start(journal.run.mode, true); }, 'cs-primary')));
      }));
      options.push(button('Title screen', House, () => { close(); actions.home(); }));
    }
    if (!standalone) options.push(h('a', { class: 'cs-btn', href: '#/' }, icon(Library), 'Back to library'));
    show('Settings', Settings, ...options,
      button(home ? 'Done' : 'Resume', home ? Check : Play, close, 'cs-primary'));
  }

  function openCritters(selected = 2) {
    const { grid, details } = collection(journal, selected, () => { if (dialog.open) actions.sync(); });
    show('Critters', null, grid, details);
  }

  function rules(last?: MoveResult) {
    const { zone } = journal.run;
    const place = zones[zone - 1];
    const effects = h('div', { class: 'cs-list' },
      h('div', {class:'cs-item cs-local-rule'}, badge(zone,24), 'Zone bonus', zoneRule(zone)),
      h('p', {}, zoneRuleText(zone)));
    if (last?.gain) {
      const receipt = h('div', {class:'cs-receipt'},h('h3', {}, 'Last match'));
      const add = (name: string | HTMLElement, count: number) => {
        if (count) receipt.append(h('div',{class:'cs-statline'},name,h('b',{},'+' + number(count))));
      };
      const totals = new Map<number,number>();
      for (const {value,stars} of last.rewards) totals.set(value, (totals.get(value) ?? 0) + stars);
      for (const [value, stars] of totals) {
        add(h('span', {class:'cs-cast-label',style:'--tone:'+species[value].color},
          critter(journal,value), species[value].name), stars);
      }
      add('Gold badges', last.sparks);
      add('Stars', last.gain);
      effects.append(receipt);
    }
    show(place.name, MapIcon, effects, button('Back to board', ArrowRight, close, 'cs-primary'));
  }

  function result() {
    const run = journal.run;
    show(run.phase === 'expired' ? 'Out of moves' : 'Board full', Zap, totals(),
      button('World map', MapIcon, () => { close(); actions.map(); }),
      button('Try again', RotateCcw, () => { close(); actions.start(run.mode,true); }, 'cs-primary'));
  }
  return { dialog, pause, openCritters, rules, result };
}
