import { Diamond, Wind } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import { fmt, flightTxt } from './catalogue.ts';
import { companions } from './companions.ts';
import type { Foundry } from './world.ts';
import { sections } from './yard.ts';
import { aloft, construction, mark, setMark } from './emblems.ts';

const percentage=(value:number)=>Math.floor(value*100)+'%';
function set(el:HTMLElement,text:string) { if(el.textContent!==text)el.textContent=text; }

export class ShipShop {
  private buttons = Array.from({length:4},(_,i)=>{
    const name=h('span'), amount=h('span',{class:'cf-count'}), cost=h('span');
    const hint=h('span',{class:'cf-effect'});
    const label=icon(i===3?Wind:Diamond,14);
    const badge=mark(construction[i]);
    const el=h('button',{type:'button',class:'cf-buy cf-job',hidden:true},
      h('span',{class:'cf-name'},badge,name,amount),
      h('span',{class:'cf-price'},label,cost),hint);
    el.dataset.job=String(i);
    return {el,name,amount,cost,hint,label,badge};
  });

  constructor(shop:HTMLElement,act:(index:number)=>void) {
    this.buttons.forEach(({el},i)=>{
      el.onclick=()=>act(i);
      shop.append(el);
    });
  }

  refresh(w:Foundry,show:boolean) {
    const a=w.yard;
    this.buttons.forEach(({el,name,amount,cost,hint,label,badge},i)=>{
      el.hidden=!show;
      if(!show)return;
      setMark(badge,a.aloft || (i===3&&a.ready)?aloft[i]:construction[i]);
      if (i===3) {
        set(name,a.ready?'Launch':a.aloft?'Aloft':'Plans');
        set(cost,a.ready?'Fly':a.aloft?'Dawn':percentage(a.progress));
        set(hint,a.ready?w.journey.commissions.complete?'Launch with the fleet':'Cast off the moorings':a.aloft?'Flight log and recast':'How to build faster');
        el.classList.toggle('cf-fly',a.ready);
        return;
      }
      if(a.aloft) {
        const names=['Lantern Run','Sails','Bellwick'];
        const town=w.journey.town;
        const note=['Light the sky islands','Visit the sail loft',town.hasMail?'Catch the mail train':town.complete?'Call the festival':'Build four town bells'];
        const signs=[w.journey.atlas.count+' / 3',w.journey.seen.length+' / 4',w.journey.town.bells+' / 4'];
        set(name,names[i]);set(amount,'');set(cost,signs[i]);set(hint,note[i]);
        el.disabled=false;el.title=note[i];
        el.style.setProperty('--cf-progress','0%');
        el.classList.toggle('cf-fly',i===0&&!w.journey.atlas.count);
        label.style.display='none';
        return;
      }
      el.classList.remove('cf-fly');
      const part=sections[i];
      const price=a.price(i), done=a.part(i)>=1, packed=!done && a.covered(i);
      set(name,part.name);
      set(amount,percentage(a.part(i)));
      set(cost,done?'Built':packed?'On lift':fmt(price));
      set(hint,done?part.trade+' finished':packed?'Last load in transit':part.trade+' · '+a.rate(i)+'×'+(price<Infinity?' → '+(a.rate(i)+.5)+'×':''));
      el.disabled=price>w.gold;
      el.style.setProperty('--cf-progress',percentage(a.part(i)));
      el.style.setProperty('--cf-work',part.tint);
      label.style.display=price<Infinity?'':'none';
      el.title=packed?'The last load is on the lift':part.source+' build faster';
    });
  }
}

export function plans(w: Foundry) {
  const a=w.yard;
  const pilot=w.journey.active ? companions[w.journey.active].name : 'First crew';
  const head=a.aloft ? w.journey.launches===1
    ? 'Future crews start with a free ringer. The bell keeps working even if you leave right after a recast.'
    : 'The bellship sails with the ' + pilot + '. The clock stopped when the final lift landed.'
    : a.ready ? w.journey.launches ? 'Launch to log a flight with the ' + pilot + '. The final lift has landed.'
      : 'Launch the bellship to give every future crew a ringer. The bell will work even while you’re away.'
    : 'Every delivery sends material up the lift. The routes below earn extra for their section. Hire crews to increase output and lift capacity.';
  const el=h('div',{class:'cf-plans'},h('p',{},head));
  if(w.journey.commissions.complete&&!a.aloft)el.append(h('p',{class:'cf-stats'},'All four colors earned · The fleet will fly with you.'));
  for(let i=0;i<3;i++){
    const sec=sections[i];
    const meter=h('i');
    meter.style.width=percentage(a.part(i));meter.style.background=sec.tint;
    el.append(h('div',{class:'cf-plan'},
      h('strong',{},sec.name),h('span',{class:'cf-meter','aria-hidden':true},meter),
      h('strong',{},percentage(a.part(i))),
      h('span',{},sec.source+' · '+a.rate(i)+'×')));
  }
  if(a.aloft || w.journey.active) {
    const time=w.journey.flightBest;
    el.append(h('div',{class:'cf-stats'},pilot+' · Start to final lift · '+flightTxt(a.buildTime)),
      h('p',{},a.aloft && w.journey.flightRecord ? 'New best for this crew!'
        : time ? 'Best with this crew · '+flightTxt(time) : a.aloft ? 'No saved time for this crew yet.' : 'Launch to set this crew’s first record.'));
  }
  return el;
}
