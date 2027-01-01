import {h} from '../../lib/dom';
import {fmt} from './catalogue.ts';
import {addresses,lamps,passage} from './nightpost.ts';
import {postage} from './postage.ts';
import {courses} from './voyage.ts';
import type {Foundry} from './world.ts';

export const mailTime=(seconds:number)=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
export const mailCount=(n:number)=>fmt(n)+' letter'+(n===1?'':'s');

// Stage the next course and the bridge lights separately. No state changes
// if the player backs out, even after trying several different combinations.
export function mailroom(w:Foundry,actions:HTMLElement,save:(lamp:number,route:number)=>void,chart:()=>void){
  const town=w.journey.town,p=town.post;
  let lamp=Math.max(0,p.active),route=p.order;
  const body=h('div',{class:'cf-postbook'});
  const goal=p.unread?'Open '+mailCount(p.unread)+' and light one row on the bridge.':'Choose a row of lamps to keep lit on the bridge.';
  const intro=h('p',{},goal+' You can switch any time.');
  body.append(intro);
  const apply=h('button',{class:'cf-action cf-main',type:'button',onclick:()=>save(lamp,route)});
  const cards=addresses.map((a,i)=>{
    const rank=p.rank(i,true),letters=p.letters[i]+p.opened[i],sealed=p.letters[i];
    const waiting=i>=p.known;
    const title=h('span',{},h('strong',{},a.lamp),h('span',{},waiting?'Locked':'+'+rank*25+'%'));
    const tally=rank===lamps.length?mailCount(letters)+' · Max':letters+' / '+lamps[rank]+' to next lamp';
    const line=waiting?'Finish '+courses[i].name:tally+(sealed?' · '+fmt(sealed)+' new':'');
    const info=h('span',{class:'cf-lettering'},title,h('span',{},a.for),h('span',{},line));
    const el=h('button',{class:'cf-address',type:'button','data-address':i,disabled:waiting,onclick:()=>{lamp=i;refresh();}},postage(i),info);
    el.style.setProperty('--cf-wax',a.color);
    if(!waiting)el.title='Boost gold from '+a.for.toLowerCase()+' by '+rank*25+'%';
    body.append(el);
    return el;
  });
  const line=h('div',{class:'cf-postline'});
  const time=p.aboard<0?'Waiting for stone':addresses[p.aboard].name+' · '+mailTime(p.remaining)+' left';
  line.append(h('span',{},'Next flights'),h('span',{},time));
  body.append(line);
  const options=h('div',{class:'cf-postroutes',role:'group','aria-label':'Next flights'});
  const buttons=['All',...addresses.map(a=>a.name)].map((name,i)=>{
    const el=h('button',{type:'button','data-circuit':i-1,disabled:i>p.known,onclick:()=>{route=i-1;refresh();}},name);
    if(i===0)el.title='Visit the lit islands in turn';
    options.append(el);
    return el;
  });
  const orders=h('p',{class:'cf-postorders'});
  body.append(options,orders);
  actions.append(apply,h('button',{class:'cf-action',type:'button',onclick:chart},'Lantern Run'));
  function refresh(){
    cards.forEach((el,i)=>el.setAttribute('aria-pressed',String(lamp===i)));
    buttons.forEach((el,i)=>el.setAttribute('aria-pressed',String(route===i-1)));
    const instruction=route<0?'Visit all lit islands in turn.':'Keep flying to '+courses[route].name+'.';
    orders.textContent=instruction+' One crate every '+passage/60+' min, even away. Fly a Lantern Run for an extra letter.';
    apply.textContent=p.unread?'Light '+addresses[lamp].name+' · Open all':p.active!==lamp?'Light '+addresses[lamp].name:p.order!==route?'Set flights':'Back to valley';
  }
  refresh();
  return body;
}
