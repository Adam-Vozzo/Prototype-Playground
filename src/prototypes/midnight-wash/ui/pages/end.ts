import { CarFront } from 'lucide';
import { h } from '../../../../lib/dom';
import { rivalById } from '../../run/rivals';
import { affordable } from '../../run/upgrades';
import { button, el, library, rivalSeal, text } from '../bits';
import { nightMap } from '../map';
import { paper } from '../paper';
import { carSketch } from '../sketch';
import { type Desk, points, named, asItIs } from './common';
import { openAt } from './garage';

/** The sun comes up, and it says so: you won. It goes on when you do, or by itself once you've had a good look. */
export function dawnPage(d: Desk, next: () => void): HTMLElement {
  const box = el('mw-page mw-dawn', el('mw-dawn-say', text('h2', '', 'You made it!'), text('p', '', 'You drove all night and reached the sunrise.'))); let went = false;
  const on = (): void => { if (went || (!box.isConnected && timer)) return; went = true; clearTimeout(timer); next(); };
  const timer = d.still ? 0 : window.setTimeout(on, 14000); box.append(button('Continue', on, { kind: 'bare', auto: true, class: 'mw-dawn-on' })); return box;
}

export function endPage(d: Desk): HTMLElement {
  const { run, news } = d.game, e = run.ended ?? { how: 'wrecked' as const, at: '0' }, dawn = e.how === 'dawn', names = run.beaten.map((id) => rivalById(id));
  const flat = innerHeight <= 480 && innerWidth >= 600, wide = innerWidth > 760 || flat, mw = wide ? Math.min(600, innerWidth * 0.48) : Math.min(420, innerWidth - 84), mh = wide ? Math.min(340, innerHeight - (flat ? 142 : 190)) : Math.min(240, innerHeight * 0.28);
  const map = named(nightMap(run.trail, mw, mh, run.ended, run.seed), `A map of the ${run.trail.length} roads you drove`), hit = e.how === 'wrecked' && e.blow?.what;
  const got = (art: Node, words: string, gain = ''): HTMLElement => el('mw-line mw-gain', art, el('', text('b', '', words), gain && text('span', '', gain)));
  const won = run.points(), total = won.reduce((t, x) => t + x.n, 0), spend = affordable(d.game.save), why = dawn ? 'You reached sunrise and beat the night' : e.by ? `${e.by.name} beat you` : hit;
  const garage = button(spend ? 'Spend your points' : 'Garage', () => { d.click('page'); if (spend) openAt('ups'); d.garage(); }, { kind: spend ? 'go' : 'slip', icon: spend ? undefined : CarFront, auto: spend }), again = button('Another night', () => { d.click('pick'); d.begin(); }, { kind: spend ? 'slip' : 'go', auto: !spend });
  const sheet = el('mw-sheet mw-ledger', el('mw-ledger-in', el('mw-map', map),
    el('mw-tale', el('mw-end-head', e.by && rivalSeal(e.by, 46), el('', text('h2', '', dawn ? 'Night complete' : e.how === 'boss' ? 'The boss won' : 'Wrecked'), why && text('p', 'mw-quiet', why)), !e.by && asItIs(d, 104, dawn ? undefined : 0)),
      // What tonight was worth, a line for each thing you did, and what you've got to spend now.
      total > 0 && el('mw-worth', h('ul', {}, ...won.map((x) => h('li', {}, text('span', '', x.what), text('b', '', `+${x.n}`)))), el('mw-worth-all', text('span', '', 'Points earned'), points(total, ''))),
      names.length > 0 && el('mw-line mw-beaten', text('span', '', 'Beaten'), named(el('mw-seals', ...names.map((r) => rivalSeal(r, 28))), names.map((r) => r.name).join(', '))),
      ...news.cars.map((c) => got(carSketch(c.id, c.paints[0]!.rgb, 84), `New car: ${c.name}`)))),
    el('mw-foot', ...(spend ? [garage, again] : [again, garage]), library()));
  paper(sheet); return el(`mw-page mw-end${dawn ? ' is-dawn' : ''}`, sheet);
}
