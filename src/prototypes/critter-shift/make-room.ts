import { Star } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import { number } from './art';
import { rescueCost, survivors, type Run } from './engine';

export function price(cost: number) {
  return h('span', { class:'cs-price', 'aria-label':cost + (cost === 1 ? ' star' : ' stars') },
    '−' + number(cost), icon(Star,17));
}

// All the board and save changes have already happened. This effect never
// delays the next move and never deducts stars itself.
export function showRescue(layout: HTMLElement, before: Run, motion: boolean) {
  const board = layout.querySelector<HTMLElement>('.cs-board')!;
  const cost = rescueCost(before);
  const cells = board.querySelectorAll<HTMLElement>('.cs-grid > .cs-cell');
  if (motion) {
    for (const {from,to} of survivors(before)) {
      const dx = cells[from].offsetLeft - cells[to].offsetLeft;
      const dy = cells[from].offsetTop - cells[to].offsetTop;
      cells[to].firstElementChild?.animate([
        { transform:'translate(' + dx + 'px,' + dy + 'px)' },
        { transform:'translate(0,0) scale(.94)', offset:.8 },
        { transform:'none' },
      ], {duration:410, easing:'cubic-bezier(.22,.79,.36,1)'});
    }
  }
  if (!cost) return;
  const layer = h('div',{class:'cs-spent', 'aria-hidden':'true'}, price(cost));
  board.append(layer);
  if (motion) {
    // Fall from the star total to the place where the player paid.
    const meter = layout.querySelector('.cs-target:not([hidden]) > svg, .cs-onward:not([hidden]) > svg')!;
    const start = meter.getBoundingClientRect();
    const end = board.getBoundingClientRect();
    const x = start.left + start.width / 2 - end.left;
    const y = start.top + start.height / 2 - end.top;
    const dx = end.width * .5 - x, dy = end.height * .83 - y;
    for (let i = 0; i < 5; i++) {
      const star = icon(Star, 20);
      star.style.left = x+'px';
      star.style.top = y+'px';
      layer.append(star);
      star.animate([
        {transform:'scale(.5)', opacity:0},
        {transform:'translate(' + (dx*.25 + (i-2)*12) + 'px,' + dy*.04 + 'px) rotate(35deg)', opacity:1,offset:.3},
        {transform:'translate(' + dx + 'px,' + dy + 'px) rotate(150deg) scale(.5)', opacity:0},
      ],{duration:530,delay:i*49,fill:'both',easing:'ease-in'});
    }
  }
  const badge = layer.firstElementChild!;
  badge.animate(motion ? [
    {opacity:0,transform:'scale(.67)'},
    {opacity:1,transform:'scale(1.12)',offset:.24},
    {opacity:1,transform:'none',offset:.74},
    {opacity:0,transform:'translateY(7px)'},
  ] : [{opacity:1},{opacity:1}],{duration:1150,fill:'both'}).onfinish = () => layer.remove();
}
