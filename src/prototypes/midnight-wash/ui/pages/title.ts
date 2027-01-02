import { CarFront, LibraryBig, Moon, Play, Settings2, Trophy } from 'lucide';
import { h } from '../../../../lib/dom';
import { Run } from '../../run/run';
import { keeps } from '../../run/save';
import { affordable } from '../../run/upgrades';
import { nightDots, text } from '../bits';
import { inked, item, menu, price } from '../kit';
import { type Desk, sure } from './common';
import { openAt } from './garage';
import { settingsPage } from './pause';

export function titlePage(d: Desk, art: HTMLCanvasElement): HTMLElement {
  const { game } = d, at = game.kept && Run.unpack(game.kept)?.leg, s = game.save, word = h('h1', { 'aria-label': 'Midnight Wash' }); art.className = 'mw-lettering'; word.append(art);
  const ready = affordable(s), tag = s.points > 0 && price(String(s.points), Trophy, !ready); if (tag) tag.setAttribute('aria-label', `${s.points} points${ready ? ' to spend' : ''}`);
  const fresh = at ? item('New night', Moon, () => { if (!sure(fresh, 'Lose the saved night?')) { d.click('deny'); return; } d.click('pick'); d.begin(); }) : item('Start the night', Play, () => { d.click('pick'); d.begin(); }, { first: true });
  return inked('mw-title', [word, at ? nightDots(at.id) : !keeps() && text('p', 'mw-nosave', 'This browser won’t save your progress'), menu(at && item('Carry on', Play, () => { d.click('pick'); d.carryOn(); }, { first: true }), fresh,
    item('Garage', CarFront, () => { d.click('page'); if (ready) openAt('ups'); d.garage(); }, { more: tag }), item('Settings', Settings2, () => { d.click('page'); d.open(settingsPage(d)); }), item('Library', LibraryBig, () => { location.hash = '#/'; }))],
  [h('span', { class: 'mw-tategaki', lang: 'ja', 'aria-hidden': 'true' }, '夜を洗う')]);
}
