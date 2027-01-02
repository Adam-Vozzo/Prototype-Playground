import { BellRing, CarFront, Moon, Play, Settings2, Trophy } from 'lucide';
import { h } from '../../../../lib/dom';
import { Run } from '../../run/run';
import { keeps } from '../../run/save';
import { canOpen } from '../../run/charms';
import { affordable } from '../../run/upgrades';
import { library, nightDots, text } from '../bits';
import { inked, item, menu, price } from '../kit';
import { charmSketch } from '../things';
import { type Desk, sure } from './common';
import { openAt } from './garage';
import { settingsPage } from './pause';

export function titlePage(d: Desk, art: HTMLCanvasElement): HTMLElement {
  const { game } = d, at = game.kept && Run.unpack(game.kept)?.leg, s = game.save, word = h('h1', { 'aria-label': 'Midnight Wash' }); art.className = 'mw-lettering'; word.append(art);
  const ready = affordable(s), tag = s.cred > 0 && price(String(s.cred), Trophy, !ready); if (tag) tag.setAttribute('aria-label', `${s.cred} street cred${ready ? ' to spend' : ''}`);
  const box = s.charms > 0 && price(String(s.charms), charmSketch(20), !canOpen(s)); if (box) box.setAttribute('aria-label', `${s.charms} charms${canOpen(s) ? ', enough for a car' : ''}`);
  const fresh = at ? item('New night', Moon, () => { if (!sure(fresh, 'Lose the saved night?')) { d.click('deny'); return; } d.click('pick'); d.begin(); }) : item('Start the night', Play, () => { d.click('pick'); d.begin(); }, { first: true });
  const page = inked('mw-title', [word, at ? nightDots(at.id) : !keeps() && text('p', 'mw-nosave', 'This browser won’t save your progress'), menu(at && item('Carry on', Play, () => { d.click('pick'); d.carryOn(); }, { first: true }), fresh,
    item('Garage', CarFront, () => { d.click('page'); if (ready) openAt('ups'); d.garage(); }, { more: tag }), item('Visit shrine', BellRing, () => { d.click('page'); d.shrine(); }, { more: box }), item('Settings', Settings2, () => { d.click('page'); d.open(settingsPage(d)); }))],
  [h('span', { class: 'mw-tategaki', lang: 'ja', 'aria-hidden': 'true' }, '夜を洗う')]); page.append(library()); return page;
}
