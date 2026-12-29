import { Sparkles, Star } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import { zoneGlows, zones } from './scoring';

// One mark on the board, in practice and in the score breakdown. The number is the
// extra star earned for merging this particular tile, never the tile value.
export function bonusBadge(stars = 1) {
  return h('span', { class:'cs-bonus-badge', role:'img',
    'aria-label':'Plus ' + stars + (stars === 1 ? ' star' : ' stars') },
    '+' + (stars >= 1000 ? (stars / 1000) + 'K' : stars), icon(Star, 14));
}

export function zoneRuleText(zone: number) {
  const rule = zones[zone-1];
  return rule.spots.length ? 'Match a critter on a gold square for ' +
    rule.stars.toLocaleString('en-US') + (rule.stars === 1 ? ' extra star.' : ' extra stars.')
    : 'Match a newcomer before its badge disappears for ' + rule.stars.toLocaleString('en-US') + ' extra stars.';
}

export function zoneRule(zone: number) {
  const rule = zones[zone-1];
  const label = zoneRuleText(zone);
  const mark = h('span', {class:'cs-zone-rule', role:'img', title:label, 'aria-label':label});
  if (rule.spots.length) {
    mark.append(h('span',{class:'cs-zone-grid'}, ...Array.from({length:16}, (_,i) =>
      h('i',{ class:zoneGlows(zone,i) ? 'cs-bonus-spot' : '' }))));
  } else {
    mark.append(h('span', {class:'cs-new-tile'},h('i'),icon(Sparkles,14)));
  }
  mark.append(bonusBadge(rule.stars));
  return mark;
}
