import { CircleHelp, PawPrint, CloudRain, Flower2, Leaf, Map as MapIcon, Moon, Play, Settings, Snowflake, Stars, Zap } from 'lucide';
import { h } from '../../lib/dom';
import { icon, type IconNode } from '../../lib/icon';
import { critter, wordmark } from './art';
import { species } from './creatures';
import { island } from './island';
import type { Run } from './engine';
import { resumeZone, type Journal } from './journal';
import { zones } from './scoring';

export const badges: [IconNode, string][] = [
  [Moon, '#ffdf8b'], [Flower2, '#ffacd2'], [CloudRain, '#8edcff'],
  [Leaf, '#ffb869'], [Snowflake, '#d6f4ff'], [Stars, '#90ffcb'],
];

export function badge(zone: number, size = 22) {
  const [symbol, color] = badges[zone - 1];
  const mark = icon(symbol, size);
  mark.style.color = color;
  return mark;
}

type HomeActions = {
  start: (mode: Run['mode']) => void;
  learn: () => void;
  settings: () => void;
  openCritters: () => void;
  map: () => void;
  chirp: () => void;
};

export function titleScreen(journal: Journal, actions: HomeActions) {
  const row = h('div', { class: 'cs-cast' });
  for (const rank of [4, 2, 8]) {
    const item = h('button', { class: 'cs-friend', 'aria-label': 'Say hi to ' + species[rank].name },
      critter(journal, rank), h('span', {}, species[rank].name));
    item.addEventListener('click', () => {
      actions.chirp();
      item.classList.remove('cs-wave');
      void item.offsetWidth;
      item.classList.add('cs-wave');
    });
    item.addEventListener('animationend', event => {
      if (event.animationName === 'cs-hi') item.classList.remove('cs-wave');
    });
    row.append(item);
  }

  function modeButton(mode: Run['mode']) {
    const zone = resumeZone(journal,mode);
    const adventure = mode === 'adventure';
    const label = (zone ? 'Continue ' : 'Play ') + (adventure ? 'Adventure' : 'Challenge');
    return h('button', {
      class: 'cs-btn cs-mode ' + (adventure ? 'cs-start' : 'cs-challenge-start'),
      onclick: () => actions.start(mode),
    }, icon(adventure ? Play : Zap, 24), h('span', {}, label, !!zone && h('small', {}, zones[zone-1].name)));
  }
  return h('div', { class: 'cs-home' },
    h('div', { class: 'cs-corners' },
      h('button', { class: 'cs-btn', onclick: actions.learn }, icon(CircleHelp, 20), 'How to play'),
      h('button', { class: 'cs-btn', onclick: actions.settings }, icon(Settings, 20), 'Settings')),
    wordmark(),
    h('div', { class: 'cs-stage' }, island(), row),
    h('nav', { class: 'cs-home-nav', 'aria-label': 'Main menu' }, modeButton('adventure'), modeButton('challenge'),
      h('div', { class: 'cs-home-links' },
        h('button', { class: 'cs-btn', onclick: actions.openCritters }, icon(PawPrint, 21), 'Critters'),
        h('button', { class: 'cs-btn', onclick: actions.map }, icon(MapIcon, 21), 'Map'))));
}
