import { h } from '../../../../lib/dom';
import { change } from '../../run/change';
import { type Part } from '../../run/parts';
import { yen } from '../../run/run';
import { button, el, rivalSeal, text } from '../bits';
import { paper } from '../paper';
import { changes, grade, holds, spoken, turns } from '../swap';
import { type Desk, marks } from './common';

export function rewardPage(d: Desk): HTMLElement {
  const { run } = d.game, w = run.reward!;
  const card = (p: Part, i: number): HTMLElement => {
    const c = change(run, p), scrap = c.off ? run.scrap(c.off) : 0;
    const b = h('button', { type: 'button', class: 'mw-part', 'data-id': p.id, 'data-off': c.off?.id ?? '', 'data-broke': c.broke.join(' '), 'aria-label': `${p.name}, ${p.tier} ${p.tier > 1 ? 'stars' : 'star'}. ${spoken(c, scrap)}`, ...(i === 0 && { 'data-first': true }), onclick: () => { if (held()) return; d.click('pick'); d.game.choose(p); } },
      turns(c, 92, scrap), el('mw-part-head', text('b', 'mw-part-name', p.name), grade(p)), changes(c)), held = holds(b, c);
    b.style.setProperty('--n', String(i)); paper(b); return b;
  };
  const leave = button(`Take ¥${yen(6000 + run.act * 2000)} instead`, () => { d.click('buy'); d.game.choose(null); }, { kind: 'slip' });
  const page = el('mw-page mw-reward', el('mw-reward-head', rivalSeal(w.rival, 46), text('h2', '', 'You won. Take a part')), el('mw-parts', ...w.theirs.map(card)), leave); marks(d, page); return page;
}
