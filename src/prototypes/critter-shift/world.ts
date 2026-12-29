import { ArrowLeft, ArrowRight, Flag, Map as MapIcon, Star, Zap } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import { critter, number } from './art';
import { zoneRule } from './bonus';
import { atlas } from './atlas';
import { farthest, needsZoneRetry, savedBoard, type Journal } from './journal';
import { badge } from './journey';
import { zones } from './scoring';

export function world(journal: Journal, current: number, go: (zone: number) => void,
  back: () => void, preview: (zone: number) => void, mode = journal.run.mode) {
  const latest = farthest(journal);
  const map = atlas(latest, current, focus);
  const info = h('div', { class: 'cs-stop-info', 'aria-live': 'polite' });
  const start = h('button', { class:'cs-btn cs-primary cs-depart', onclick: () => go(current) });
  const jump = h('button', { class:'cs-btn cs-farthest', hidden: latest === 1,
    'aria-label':'Go to farthest zone, ' + zones[latest-1].name, onclick: () => go(latest) },
    icon(Flag, 19), 'Farthest');
  const element = h('section', {class:'cs-world cs-frame'},
    h('div', {class:'cs-statline'},
      h('button', {class:'cs-close', 'aria-label':'Back', onclick: back}, icon(ArrowLeft,22)),
      mode === 'challenge' ? h('h2',{}, icon(Zap,24),'Challenge') : h('h2',{}, icon(MapIcon,24),'World map'),
      h('span', {class:'cs-count-stops'}, icon(Flag,17), journal.cleared + '/6')),
    map.element,
    h('div', {class:'cs-itinerary'}, info, h('div', {class:'cs-row'},jump,start)));
  function focus(zone: number) {
    current = zone;
    jump.hidden = current === latest;
    const stop = zones[zone - 1];
    const board = savedBoard(journal,zone,mode);
    const earned = journal.cleared >= zone;
    info.replaceChildren(critter(journal,stop.host,!journal.sightings[stop.host]),
      h('div', {}, h('h3', {}, badge(zone,20), stop.name),
        h('span',{class:'cs-rule'},zoneRule(zone))),
      h('strong', {class:'cs-stamp' + (!earned && stop.goal >= 100_000 ? ' cs-wide' : '')},icon(Star,17), earned ? '✓' : number(board?.score || 0) + ' / ' + number(stop.goal)));
    const retry = needsZoneRetry(journal,zone,mode);
    start.replaceChildren(retry ? 'Try again' : board?.turns ? 'Continue' : 'Go!', icon(ArrowRight,22));
    start.setAttribute('aria-label', (retry ? 'Try again in ' : board?.turns ? 'Continue in ' : 'Go to ') + stop.name);
    preview(zone);
  }
  focus(current);
  return {element, dispose:map.dispose, enter: () => go(current), back};
}
