import { change } from '../../run/change';
import { type Part } from '../../run/parts';
import { yen } from '../../run/run';
import { button, el, rivalSeal } from '../bits';
import { heading, inked, offer } from '../kit';
import { changes, grade, holds, spoken, turns } from '../swap';
import { type Desk, marks } from './common';

export function rewardPage(d: Desk): HTMLElement {
  const { run } = d.game, w = run.reward!;
  const card = (p: Part, i: number): HTMLElement => {
    const c = change(run, p), scrap = c.off ? run.scrap(c.off) : 0;
    const b = offer({ id: p.id, tint: p.slot, art: turns(c, 92, scrap), name: p.name, by: grade(p), does: changes(c), label: `${p.name}, ${p.tier} ${p.tier > 1 ? 'stars' : 'star'}. ${spoken(c, scrap)}`, onclick: () => { if (held()) return; d.click('pick'); d.game.choose(p); } }), held = holds(b, c);
    b.dataset.off = c.off?.id ?? ''; b.dataset.broke = c.broke.join(' '); if (!i) b.dataset.first = 'true'; b.style.setProperty('--n', String(i)); return b;
  };
  const page = inked('mw-reward', [el('mw-reward-top', rivalSeal(w.rival, 50), heading(`${w.rival.boss ? 'Boss beaten' : 'You won'}. Take a part`), button(`Take ¥${yen(6000 + run.act * 2000)} instead`, () => { d.click('buy'); d.game.choose(null); }, { kind: 'slip' })), el('mw-takes', ...w.theirs.map(card))]);
  marks(d, page); return page;
}
