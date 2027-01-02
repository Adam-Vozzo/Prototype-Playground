import { Check } from 'lucide';
import { h } from '../../../../lib/dom';
import { icon } from '../../../../lib/icon';
import { change } from '../../run/change';
import { type Part } from '../../run/parts';
import { yen } from '../../run/run';
import { button, el, text } from '../bits';
import { paper, under } from '../paper';
import { changes, grade, holds, spoken, turns } from '../swap';
import { partSketch } from '../things';
import { type Desk, marks, asItIs } from './common';

const LOOK: Record<string, string> = { coffee: 'espresso' };
export function parkingPage(d: Desk): HTMLElement {
  const { run, sim } = d.game, shop = run.shop!, sheet = el('mw-sheet mw-dock'); paper(sheet);
  const draw = (said = '', keep = ''): void => {
    const ware = (x: { part: Part; price: number; sold: boolean }): HTMLElement => {
      const p = x.part; if (x.sold) return item(p.id, p.name, '', x.price, true);
      // The tag is what you really pay: the old part's scrap is already off it.
      const c = change(run, p), pay = run.toPay(x), poor = pay > run.cash;
      const b = h('button', { type: 'button', class: 'mw-ware is-part', 'data-id': p.id, 'data-off': c.off?.id ?? '', 'data-broke': c.broke.join(' '), 'aria-disabled': String(poor), 'aria-label': `${p.name}, ${p.tier} ${p.tier > 1 ? 'stars' : 'star'}. ${spoken(c)} ${pay < 0 ? `You get ¥${yen(-pay)}` : `¥${yen(pay)}`}`, onclick: () => { if (held() || !seen(b)) return; get(p.id, poor ? `You need ¥${yen(pay - run.cash)} more` : ''); } },
        turns(c, 62), el('mw-ware-text', text('b', '', p.name), grade(p)), text('b', 'mw-price', `${pay < 0 ? '+' : ''}¥${yen(Math.abs(pay))}`), changes(c)), held = holds(b, c); return b;
    };
    const get = (id: string, why: string): void => { if (why) { d.click('deny'); say(why); return; } const out = run.buy(id, sim); if (out) { d.click('buy'); draw(out, id); } };
    const item = (id: string, name: string, does: string, price: number, sold: boolean, why = ''): HTMLElement => {
      const no = why || (price > run.cash ? `You need ¥${yen(price - run.cash)} more` : '');
      return h('button', { type: 'button', class: `mw-ware${sold ? ' is-sold' : ''}`, 'data-id': id, 'aria-disabled': String(sold || !!no), 'aria-label': `${name}. ${does && `${does}. `}${sold ? 'Bought' : `¥${yen(price)}`}`, onclick: () => { if (sold) d.click('deny'); else get(id, no); } },
        partSketch(LOOK[id] ?? id, 44), el('mw-ware-text', text('b', '', name), does && text('span', '', does)), sold ? icon(Check, 20) : text('b', 'mw-price', `¥${yen(price)}`));
    };
    /** Nobody buys a swap they can't see the whole of: the first press brings it into view. */
    const seen = (b: HTMLElement): boolean => { const a = b.getBoundingClientRect(), s = sheet.querySelector('.mw-scroll')!.getBoundingClientRect(); if (a.height > s.height || (a.top >= s.top - 4 && a.bottom <= s.bottom + 4)) return true; b.scrollIntoView({ block: 'nearest', behavior: d.still ? 'auto' : 'smooth' }); return false; };
    const say = (w: string): void => { sheet.querySelector('.mw-said')!.replaceChildren(w); };
    const whole = sim.car.body > sim.car.stats.bodyMax - 1, top = sheet.querySelector('.mw-scroll')?.scrollTop ?? 0;
    const parts = shop.parts.map(ware);
    const items = shop.items.map((i) => item(i.id, i.name, i.does, i.price, i.sold, (i.id === 'patch' || i.id === 'full') && whole ? 'No damage to repair' : ''));
    sheet.replaceChildren(under(sheet),
      el('mw-head-row', text('h2', '', 'Rest area'), asItIs(d, 96), text('b', 'mw-purse', `¥${yen(run.cash)}`)),
      el('mw-scroll', el('mw-wares', ...parts), el('mw-wares is-small', ...items)),
      el('mw-foot', button('Drive on', () => { d.click('pick'); d.leave(); }, { kind: 'go', auto: !keep }), h('p', { class: 'mw-said', role: 'status' }, said)));
    sheet.querySelector('.mw-scroll')!.scrollTop = top;
    if (keep) /* You stay on what you bought: the next press must never buy something else. */ sheet.querySelector<HTMLElement>(`[data-id="${keep}"]`)?.focus({ preventScroll: true });
  };
  draw(); marks(d, sheet); return el('mw-page mw-parking', sheet);
}
