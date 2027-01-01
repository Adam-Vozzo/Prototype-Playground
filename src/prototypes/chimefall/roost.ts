import { h } from '../../lib/dom';
import { companions, branches } from './companions.ts';
import { commissions } from './commissions.ts';
import { fmt, flightTxt } from './catalogue.ts';
import { surface } from './ink.ts';
import { placeNames, type Branch } from './places.ts';
import { Vessel } from './ship.ts';
import type { Foundry } from './world.ts';
import { portrait } from './wings.ts';

type Wear = (id?:Branch)=>void;

function tailor(w:Foundry,id:Branch,wear:Wear) {
  const { active,commissions:work }=w.journey;
  const pattern=commissions[id], earned=work.earned(id);
  const art=surface(188,90);
  art.canvas.setAttribute('aria-label',pattern.title+' bellship');
  art.translate(97,73);
  new Vessel().paint(art,1,1,1,id);
  const name=h('strong',{},pattern.title);
  name.style.color=companions[id].color;
  const note=h('span');
  const control=h('button',{type:'button',class:'cf-wear'});
  const describe=()=>{
    const equipped=work.flying===id;
    note.textContent=earned ? equipped ? 'Flying on your forge and bellship.' : 'Pennant and sail unlocked.'
      : work.progress[id]+' / '+pattern.target+(active===id?' · This companion is with you':' · Bring this companion');
    control.textContent=equipped ? 'Use the original sail' : 'Fly these colors';
    control.setAttribute('aria-pressed',String(equipped));
  };
  control.onclick=()=>{
    wear(work.flying===id?undefined:id);
    describe();
  };
  describe();
  return h('div',{class:'cf-tailor'},
    h('div',{class:'cf-fitting'},art.canvas,h('div',{},name,note,earned&&control)),
    !earned && h('p',{},pattern.task+' '+pattern.hint));
}

export function roost(w: Foundry, choose?: (id:Branch)=>void, wear?:Wear) {
  const { active, seen, jobs, launches, commissions:work } = w.journey;
  const shelf = h('div',{class:'cf-roost',role:'group','aria-label':'Companions'});
  const label = h('strong');
  const detail = h('p');
  const note = h('div',{class:'cf-bio','aria-live':'polite'},label,detail);
  const fitting=h('div');
  const list = new Map<Branch,HTMLButtonElement>();
  function select(id: Branch) {
    const friend = companions[id], found = seen.includes(id);
    if (found) choose?.(id);
    for (const [key,el] of list) el.setAttribute('aria-pressed',String(key === id));
    label.textContent = (found ? friend.name + ' · ' : '') + placeNames[id];
    label.style.color = friend.color;
    const record=w.journey.flightTimes[id];
    detail.textContent = found
      ? friend.effect + (!choose && active === id ? ' ' + fmt(jobs) + ' ' + friend.status + ' this climb.' : '')
        + (record ? ' Fastest bellship · ' + flightTxt(record) : '')
      : 'Take the ' + (id === 'inlet' || id === 'ice' ? 'first' : 'second')
        + ' route from ' + (id === 'ice' || id === 'city' ? 'Hollow Crown' : 'Spindle') + ' to meet this companion.';
    fitting.replaceChildren();
    if(!found || !launches)return;
    const task=commissions[id];
    if(wear)fitting.append(tailor(w,id,wear));
    else if (choose) {
      fitting.append(h('p',{class:'cf-stats'},work.earned(id) ? task.title+' colors earned'
        : 'Optional · '+task.title+' · '+work.progress[id]+' / '+task.target),
        !work.earned(id)?h('p',{},task.task):'');
    }
  }
  for (const id of branches) {
    const found=seen.includes(id);
    if(choose&&!found)continue;
    const name=found ? companions[id].name : 'Unknown';
    const el=h('button',{type:'button',class:'cf-friend',onclick:()=>select(id),
      'aria-label':found?name:'Unvisited · '+placeNames[id]},
      h('span',{class:'cf-portrait','aria-hidden':true},portrait(id)),h('span',{},name));
    el.classList.toggle('cf-missing',!found);
    el.classList.toggle('cf-earned',found&&work.earned(id));
    el.style.setProperty('--cf-plume',companions[id].color);
    list.set(id,el);
    shelf.append(el);
  }
  const first=(wear&&work.newest)||active||seen[0];
  if(first)select(first);
  return h('div',{},shelf,note,fitting);
}
