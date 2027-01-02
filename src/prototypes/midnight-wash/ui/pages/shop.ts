import { Check } from 'lucide';
import { h } from '../../../../lib/dom';
import { change } from '../../run/change';
import { type Part } from '../../run/parts';
import { yen } from '../../run/run';
import { button, el } from '../bits';
import { heading, inked, offer, price, stat } from '../kit';
import { changes, grade, holds, spoken, turns } from '../swap';
import { partSketch } from '../things';
import { cue, type Desk, marks } from './common';

const LOOK: Record<string, string> = { coffee: 'espresso' };
export function parkingPage(d: Desk): HTMLElement {
  const { run, sim } = d.game, shop = run.shop!, page = inked('mw-parking', []), sheet = page.querySelector<HTMLElement>('.mw-panel')!;
  const draw = (said = '', keep = ''): void => {
    const ware = (x: { part: Part; price: number; sold: boolean }): HTMLElement => {
      const p = x.part; if (x.sold) return item(p.id, p.name, '', x.price, true, '', p.slot);
      // The tag is what you really pay: the old part's scrap is already off it.
      const c = change(run, p), pay = run.toPay(x), poor = pay > run.cash;
      const b = offer({ id: p.id, class: 'is-row is-part', tint: p.slot, art: turns(c, 62), name: p.name, by: grade(p), does: changes(c), foot: price(`${pay < 0 ? '+' : ''}¥${yen(Math.abs(pay))}`, undefined, poor),
        label: `${p.name}, ${p.tier} ${p.tier > 1 ? 'stars' : 'star'}. ${spoken(c)} ${pay < 0 ? `You get ¥${yen(-pay)}` : `¥${yen(pay)}`}`, onclick: () => { if (held() || !seen(b)) return; get(p.id, poor ? `You need ¥${yen(pay - run.cash)} more` : ''); } }), held = holds(b, c);
      b.dataset.off = c.off?.id ?? ''; b.dataset.broke = c.broke.join(' '); b.setAttribute('aria-disabled', String(poor)); return b;
    };
    const get = (id: string, why: string): void => { if (why) { d.click('deny'); say(why); return; } const out = run.buy(id, sim); if (out) { d.click('buy'); draw(out, id); } };
    const item = (id: string, name: string, does: string, yens: number, sold: boolean, why = '', tint: Part['slot'] | 'care' = 'care'): HTMLElement => {
      const no = why || (yens > run.cash ? `You need ¥${yen(yens - run.cash)} more` : '');
      const b = offer({ id, class: `is-row${sold ? ' is-sold' : ''}`, tint, art: partSketch(LOOK[id] ?? id, 42), name, does, foot: sold ? price('Bought', Check, true) : price(`¥${yen(yens)}`, undefined, !!no), label: `${name}. ${does && `${does}. `}${sold ? 'Bought' : `¥${yen(yens)}`}`, onclick: () => { if (sold) d.click('deny'); else get(id, no); } });
      b.setAttribute('aria-disabled', String(sold || !!no)); return b;
    };
    /** Nobody buys a swap they can't see the whole of: the first press brings it into view. */
    const seen = (b: HTMLElement): boolean => { const a = b.getBoundingClientRect(), s = sheet.querySelector('.mw-scroll')!.getBoundingClientRect(); if (a.height > s.height || (a.top >= s.top - 4 && a.bottom <= s.bottom + 4)) return true; b.scrollIntoView({ block: 'nearest', behavior: d.still ? 'auto' : 'smooth' }); return false; };
    const say = (w: string): void => { sheet.querySelector('.mw-said')!.replaceChildren(w); };
    const whole = sim.car.body > sim.car.stats.bodyMax - 1, top = sheet.querySelector('.mw-scroll')?.scrollTop ?? 0;
    const parts = shop.parts.map(ware);
    const items = shop.items.map((i) => item(i.id, i.name, i.does, i.price, i.sold, (i.id === 'patch' || i.id === 'full') && whole ? 'No damage to repair' : ''));
    sheet.replaceChildren(el('mw-parking-top', heading('Rest area'), el('mw-stats', stat('Condition', `${Math.round((sim.car.body / sim.car.stats.bodyMax) * 100)}%`), stat('Money', `¥${yen(run.cash)}`))),
      el('mw-scroll', el('mw-wares', ...parts), el('mw-wares', ...items)),
      el('mw-foot', button('Drive on', () => { d.click('pick'); d.leave(); }, { kind: 'go', auto: !keep }), h('p', { class: 'mw-said', role: 'status' }, said))); cue(sheet);
    sheet.querySelector('.mw-scroll')!.scrollTop = top;
    if (keep) /* You stay on what you bought: the next press must never buy something else. */ sheet.querySelector<HTMLElement>(`[data-id="${keep}"]`)?.focus({ preventScroll: true });
  };
  draw(); marks(d, sheet); return page;
}
