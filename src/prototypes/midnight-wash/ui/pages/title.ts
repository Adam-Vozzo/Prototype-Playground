import { CarFront } from 'lucide';
import { h } from '../../../../lib/dom';
import { Run } from '../../run/run';
import { affordable } from '../../run/upgrades';
import { button, el, library, nightDots, text } from '../bits';
import { type Desk, start } from './common';
import { openAt } from './garage';
import { settings } from './pause';

export function titlePage(d: Desk, art: HTMLCanvasElement): HTMLElement {
  const at = d.game.kept && Run.unpack(d.game.kept)?.leg, s = d.game.save, word = h('h1', { 'aria-label': 'Midnight Wash' }); art.className = 'mw-lettering'; word.append(art);
  const ready = affordable(s), garage = button('Garage', () => { d.click('page'); if (ready) openAt('ups'); d.garage(); }, { kind: 'slip', icon: CarFront, class: `mw-to-garage${ready ? ' is-ready' : ''}` });
  if (s.points > 0) garage.append(el('mw-badge', text('b', '', String(s.points)), text('span', '', ready ? 'points to spend' : 'points')));
  return el('mw-page mw-title', word, h('span', { class: 'mw-tategaki', lang: 'ja', 'aria-hidden': 'true' }, '夜を洗う'),
    el('mw-title-do', at && nightDots(at.id), at ? button('Carry on', () => { d.click('pick'); d.carryOn(); }, { kind: 'go', auto: true, class: 'mw-start' }) : button('Start the night', () => { d.click('pick'); d.begin(); }, { kind: 'go', auto: true, class: 'mw-start' }), garage,
      el('mw-row', at && start(d, 'New night', { kind: 'bare' }), settings(d), library())));
}
