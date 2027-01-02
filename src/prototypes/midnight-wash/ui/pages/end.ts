import { CarFront, LibraryBig, Moon, Trophy } from 'lucide';
import { h } from '../../../../lib/dom';
import { rivalById } from '../../run/rivals';
import { affordable } from '../../run/upgrades';
import { button, el, rivalSeal, text } from '../bits';
import { card, heading, inked, item, menu } from '../kit';
import { nightMap, tellNight } from '../map';
import { portrait } from '../portraits';
import { charms, type Desk, cred, named } from './common';
import { openAt } from './garage';

/** The sun comes up, and it says so: you won. It goes on when you do, or by itself once you've had a good look. */
export function dawnPage(d: Desk, next: () => void): HTMLElement {
  const box = el('mw-page mw-dawn', el('mw-dawn-say', text('h2', '', 'You made it!'), text('p', '', 'You drove all night and reached the sunrise.'))); let went = false;
  const on = (): void => { if (went || (!box.isConnected && timer)) return; went = true; clearTimeout(timer); next(); };
  const timer = d.still ? 0 : window.setTimeout(on, 14000); box.append(button('Continue', on, { kind: 'go', auto: true, class: 'mw-dawn-on' })); return box;
}

/** How it ended and what it was worth on the ink; the night itself on a card, as you'd send it to somebody. */
export function endPage(d: Desk): HTMLElement {
  const { run, news } = d.game, e = run.ended ?? { how: 'wrecked' as const, at: '0' }, dawn = e.how === 'dawn', names = run.beaten.map((id) => rivalById(id)), tall = innerHeight > innerWidth, flat = innerHeight <= 480, seen = innerHeight > 350; // on very short glass there's only room for the map
  const mw = tall ? Math.min(480, innerWidth - 48) : Math.min(flat && seen ? 380 : innerWidth >= 1400 && innerHeight >= 800 ? 720 : 560, innerWidth - (flat ? 430 : 480)), mh = tall ? Math.min(200, innerHeight * 0.155) : Math.min(mw * 0.56, innerHeight - (flat ? (seen ? 234 : 120) : 320));
  const map = named(nightMap(run.trail, mw, mh, run.ended, run.seed, run.km), tellNight(run.trail, run.ended));
  const won = run.points(), found = (run as { charms?: number }).charms ?? 0, total = won.reduce((t, x) => t + x.n, 0), spend = affordable(d.game.save), why = dawn ? 'You reached sunrise and beat the night' : e.by ? `${e.by.name} beat you` : e.how === 'wrecked' ? e.blow?.what : '';
  const garage = item(spend ? 'Spend your street cred' : 'Garage', spend ? Trophy : CarFront, () => { d.click('page'); if (spend) openAt('ups'); d.garage(); }, { first: spend }), again = item('Another night', Moon, () => { d.click('pick'); d.begin(); }, { first: !spend });
  return inked(`mw-end${dawn ? ' is-dawn' : ''}`, [el('mw-end-top', heading(dawn ? 'Night complete' : e.how === 'boss' ? 'The boss won' : 'Wrecked'), why && text('p', '', why)),
    // What tonight was worth, a line for each thing you did, and what you've got to spend now.
    (total > 0 || found > 0) && el('mw-worth', h('ul', {}, ...won.map((x) => h('li', {}, text('span', '', x.what), text('b', '', `+${x.n}`)))), el('mw-worth-all', text('span', '', 'Street cred earned'), cred(total, '')), found > 0 && el('mw-worth-all is-charms', text('span', '', 'Charms found'), charms(found, ''))),
    menu(...(spend ? [garage, again] : [again, garage]), item('Library', LibraryBig, () => { location.hash = '#/'; }))],
  [el('mw-end-cards', card('mw-postcard', seen && named(el('mw-shot', d.shot(mw, tall || flat ? 104 : 138)), 'Your car at the end of the night'), map, (names.length > 0 || e.by) && el('mw-postcard-foot', names.length > 0 && el('mw-beaten', text('span', '', 'Beaten'), named(el('mw-seals', ...names.map((r) => rivalSeal(r, 30))), names.map((r) => r.name).join(', '))), e.by && el('mw-beaten', text('span', '', 'Lost to'), named(rivalSeal(e.by, 30), e.by.name)))),
    ...news.cars.map((c) => card('mw-newcar', portrait(c.id, 0, 120), el('', text('span', '', 'New car'), text('h3', '', c.name)))), ...news.skins.map(({ car, n, skin }) => card('mw-newcar', portrait(car.id, n, 120), el('', text('span', '', `New graphic for ${car.name}`), text('h3', '', skin.name)))))]);
}
