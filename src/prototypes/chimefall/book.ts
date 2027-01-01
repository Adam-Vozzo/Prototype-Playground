import { h } from '../../lib/dom';
import { fmt } from './catalogue.ts';
import { airIncome, routeIds, routes } from './ledger.ts';
import { HEAT_LIMIT, type Foundry } from './world.ts';
import {addresses} from './nightpost.ts';
import {showReceipt} from './shiftcard.ts';

function percent(part: number, total: number) {
  if (part > 0 && part < total * .01) return '<1%';
  return Math.round(part * 100 / Math.max(total,1)) + '%';
}

export function giftContext(w: Foundry) {
  const { income, total } = w;
  const tracked=total-income.away-income.earlier;
  if (w.choices.length===4 && tracked>0) {
    const floor=income.porter+income.rail;
    return 'Of tracked earnings, '+percent(floor,tracked)+' came by foot or rail, '
      +percent(airIncome(income),tracked)+' by air and '+percent(income.peal,tracked)+' from peals.'
      +(income.tern?' Your tern brought '+percent(income.tern,tracked)+'.':'');
  }
  if (w.choices.length===5) {
    const {flue,ram}=w.levels;
    const pipe=flue ? flue+(flue===1?' blast pipe':' blast pipes')+(tracked>0?' earned '+percent(income.auto,tracked)+' of tracked gold.':' installed.')
      : 'No pipes yet. Find them under Machines.';
    const ring=ram ? 'Your ringers strike '+w.ramRate.toFixed(1)+' times per second.' : 'Buy a ringer to use Overdrive.';
    return pipe+' '+ring;
  }
  return '';
}

export function book(w: Foundry) {
  const all=earnings(w);
  const list=h('div',{class:'cf-book'});
  const receipt=w.receipt;
  if(!receipt){list.append(all);return list;}
  const report=showReceipt(w,receipt);
  const tabs=[h('button',{type:'button'},'Last shift'),h('button',{type:'button'},'All earnings')];
  list.append(h('div',{class:'cf-shift-tabs',role:'group','aria-label':'Ledger view'},...tabs),report,all);
  function select(shift:boolean){
    report.hidden=!shift;
    all.hidden=shift;
    tabs[0].setAttribute('aria-pressed',String(shift));
    tabs[1].setAttribute('aria-pressed',String(!shift));
    const content=list.parentElement;
    if(content)content.scrollTop=0;
    if(shift&&receipt)receipt.read=true;
  }
  tabs.forEach((b,i)=>b.onclick=()=>select(i===0));
  select(!receipt.read);
  return list;
}

function earnings(w:Foundry){
  const list = h('div',{class:'cf-earnings'});
  const { income, total } = w;
  if (total) {
    const entries = routeIds.filter(k => income[k] > 0).sort((a,b) => income[b] - income[a]);
    list.append(h('p',{},fmt(total) + ' gold earned. ' + fmt(total - w.gold) + ' spent on the foundry.'));
    for (const id of entries) {
      const v = income[id], [name,color] = routes[id];
      const bar = h('i');
      bar.style.width = (100 * v / total).toFixed(3) + '%';
      bar.style.backgroundColor = color;
      list.append(h('div',{class:'cf-entry'},
        h('span',{},name), h('span',{class:'cf-meter','aria-hidden':true},bar),
        h('span',{class:'cf-ledger-gold'},fmt(v)),
        h('span',{},percent(v,total))));
    }
    list.append(h('p',{class:'cf-stats'},fmt(w.delivered) + ' drops delivered · ' + fmt(w.waiting) + ' waiting'));
  } else {
    list.append(h('p',{},'Your first delivery will light the furnace and open the ledger.'));
  }
  const firing = w.levels.ram > 0 ? w.ramRate.toFixed(1) + ' ringer blows per second'
    : w.relayActive ? 'Hotfoot relay' : 'Manual bell';
  const bonus = w.choices[0] === 1 ? ' · Two showers every third hit' : '';
  list.append(h('p',{},firing + ' · ' + fmt(w.shot) + ' drops per shower · ' + fmt(w.value) + ' base gold per drop' + bonus),
    h('p',{},'A sootling carries up to ' + w.load + ' drops.' + (w.levels.moth ? ' A moonmoth carries up to ' + w.flightLoad + '.' : '')));
  if (w.choices[0]===0) list.append(h('p',{},'Every fourth sootling delivery sends a spark to strike the bell. '
    + w.relay + ' / 4 loads · ' + w.pulses.length + (w.pulses.length===1 ? ' spark' : ' sparks')+' in flight.'));
  if (w.strikes) list.append(h('p',{},'Each drop delivered outside a peal adds one ember, up to '+fmt(HEAT_LIMIT)+'. A peal heats the heap from the forge end, one drop per ember. Every hot drop pays ' + w.pealPay + '×. Cool drops pay base value. Every two spare embers cast another bonus drop.'),
    h('p',{},fmt(w.reserve)+' embers'+(w.full?' (full)':'')+' · '+fmt(w.hotDrops)+' hot · '+fmt(w.waiting-w.hotDrops)+' cool · '+fmt(w.pealBonus)+' bonus drops. ' +
      (w.charge >= 100 ? 'Worth ' + fmt(w.pealGold) + ' gold now.' : 'Charge ' + Math.floor(w.charge) + '%.')));
  if (w.railway) list.append(h('p',{},fmt(w.railTrips) + ' train trips · ' + fmt(w.perfect) + ' precise signals · ' + fmt(w.carriage) + ' drops per train'));
  const post=w.journey.town.post,lit=post.active;
  if(lit!==-1)list.append(h('p',{},addresses[lit].lamp+' · +'+post.rank()*25+'% gold. '
    +addresses[lit].for+' have earned '+fmt(post.paid[lit])+' extra gold across all climbs. The totals above include the extra pay.'));
  return list;
}
