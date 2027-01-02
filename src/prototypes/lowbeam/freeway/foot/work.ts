import { dialogue } from '../../identity/crew.ts';
import type { Deck } from './deck.ts';
import { conversation,followLead } from '../overlook/talk.ts';
import type { Roadside } from '../service-sites.ts';
import { Check, ChevronLeft, X } from 'lucide';
import { icon } from '../../../../lib/icon.ts';
import { finish,models,type Car } from '../../chassis.ts';
import { swatch } from '../../on-foot/calls.ts';
import { desk,fit,type Desk } from '../../on-foot/stations.ts';
import type { Options } from '../../preferences.ts';
import { upgrades,type Drive } from '../../drive.ts';
import type { BayCue } from '../../bay-audio/index.ts';

type Action={
  guide:(car:Car)=>void;
  cue:(cue:BayCue)=>void;
  close:()=>void;
  save:()=>void;
  radio:(quay?:boolean)=>void;
};

export function workOrder(frame:HTMLElement,drive:Drive,opt:Options,site:Roadside,deck:Deck,a:Action){
  const {counter,meet}=deck;
  const ui=document.createElement('section');
  ui.className='lb-desk lb-workorder';
  ui.setAttribute('aria-label',meet?'Overlook 07 roof':counter?site.name+' counter':'Bay 06 work order');
  ui.hidden=true;
  frame.append(ui);
  const p=drive.profile;
  let page='',fromWorkshop=false;
  let ashtray:HTMLButtonElement|undefined;
  function list(id:string):Desk{
    if(meet&&(id==='broadcast'||id.startsWith('host')))return conversation(id,drive,opt,meet);
    if(id==='break'&&counter)return counter.desk(drive,!!opt.units);
    if(id==='keys')return {title:'Key locker',text:'Choose a car to upgrade, then walk to its right-hand door.',
      items:models.map((m,i)=>{
        const car=i as Car;
        const build=car===p.car?p:p.parked[car]??finish(car);
        return {key:'find-'+i,text:m.name,chip:swatch(build.paint),active:p.car===i,
          sub:m.layout+'   /   '+Math.round(p.condition[i].fuel*100)+'% fuel'};
      })};
    if(id==='build')return {title:models[p.car].name,text:'Bay 06   /   ¥'+p.cash.toLocaleString('en-US'),
      items:[{key:'work',text:'Power',sub:'Turbo and intercooler'},{key:'tyres',text:'Wheels and tyres'},
        {key:'paint',text:'Paint rack'},{key:'trim',text:'Aero'},{key:'keys',text:'Find another car'}]};
    const group=desk(id,p,opt);
    for(const item of group.items){
      if(!item.key.startsWith('part-'))continue;
      const index=Number(item.key.slice(5)),stage=p.upgrades[index],cost=upgrades[index].cost;
      const short=cost[stage]-p.cash;
      const label=stage?'Stage '+stage+' of '+cost.length:'Stock';
      item.sub+='\n'+label+(short>0?'   /   Need ¥'+short.toLocaleString('en-US')+' more':'');
    }
    return group;
  }
  function close(){
    if(meet){meet.talk=-1;meet.gesture=0;}
    ashtray=undefined;
    page='';ui.hidden=true;frame.removeAttribute('data-desk');
    frame.focus({preventScroll:true});a.close();
  }
  function back(){
    if(page&&fromWorkshop)open('build',page);
    else close();
  }
  const options=()=>Array.from(ui.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
  function move(dir:number){
    const buttons=options(),at=buttons.findIndex(node=>node===document.activeElement);
    buttons[(at+dir+buttons.length)%buttons.length]?.focus();
  }
  function select(){
    const buttons=options();
    const fallback=page==='break'?buttons.at(-1):buttons[1]??buttons[0];
    (buttons.find(node=>node===document.activeElement)??fallback)?.click();
  }
  function refresh(){
    // Never replace a free action under the pointer with a paid one while
    // the desk is open. Reopening the counter offers a fresh cigarette.
    if(!ashtray||counter?.smoking(drive.clock))return;
    if(document.activeElement===ashtray)options().at(-1)?.focus({preventScroll:true});
    ashtray.disabled=true;
    ashtray.querySelector('em')!.textContent='Already out';
    ashtray=undefined;
  }
  function open(id:string,from?:string,message?:string){
    ashtray=undefined;
    fromWorkshop=page==='build'||(page===id&&fromWorkshop);
    frame.setAttribute('data-desk',id);
    ui.hidden=false;page=id;
    const group=list(id);
    ui.innerHTML='<header><button type="button" class="lb-close" aria-label="Close"></button><small>Hamakaze Motors</small><h2></h2><p></p></header><div></div><footer><output aria-live="polite"></output></footer>';
    if(meet)ui.querySelector('small')!.textContent=id==='broadcast'?'Q1   /   ON AIR':'Overlook 07   /   Roof';
    if(id==='break')ui.querySelector('small')!.textContent=counter?.house?'Nami Pass   /   Summit':site.name+'   /   P.A.';
    const leave=ui.querySelector('button')!;
    leave.append(icon(X,20));leave.onclick=close;
    ui.querySelector('h2')!.textContent=group.title;
    ui.querySelector('p')!.textContent=group.text;
    const grid=ui.querySelector('div')!;
    const footer=ui.querySelector('output')!;
    footer.textContent=message??'06   /   '+p.plate.replace(/^(..)/,'$1-')+'   ·   '+models[p.car].code.toUpperCase();
    if(id==='break')footer.textContent=message??(counter?.offer?'Balance   /   ¥'+p.cash.toLocaleString('en-US'):'OPEN   /   24 H');
    if(meet)footer.textContent=message??(id==='broadcast'?'FM   /   88.7 MHz':'07   /   North Quay');
    grid.dataset.chips=String(id==='paint');
    for(const item of group.items){
      const b=document.createElement('button');
      b.type='button';b.dataset.order=item.key;b.disabled=!!item.disabled;
      if(item.key==='stub')ashtray=b;
      if(item.active!==undefined)b.setAttribute('aria-pressed',String(item.active));
      if(item.chip){
        const swatch=document.createElement('i');
        swatch.style.backgroundColor=item.chip;b.append(swatch);
      }
      const text=document.createElement('span');text.textContent=item.text;
      if(item.sub){
        const detail=document.createElement('em');detail.textContent=item.sub;text.append(detail);
      }
      b.append(text);
      if(item.active)b.append(icon(Check,16));
      grid.append(b);
      b.onclick=()=>{
        if(meet&&item.key==='follow'){
          const next=followLead(drive,meet);
          if(next){a.cue('switch');open(id,'shut','GPS   /   '+next.name);}
          return;
        }
        if(meet&&item.key==='tune'){
          a.cue('switch');a.radio(true);open(id,'shut','Now playing   /   Last Ferry');return;
        }
        if(id==='break'&&counter){
          if(item.key==='drink'){
            const drink=counter.serve(drive);
            if(!drink)return;
            a.cue(drink==='coffee'?'can':'tea');a.save();
            open(id,'shut');return;
          }
          if(item.key==='smoke'){
            if(!counter.light(drive))return;
            a.cue('lighter');a.save();
            open(id,'shut');return;
          }
          if(item.key==='stub'){
            if(counter.smoking(drive.clock))a.cue('stub');
            counter.stubOut();refresh();return;
          }
          if(item.key==='route'){
            const next=counter.navigate(drive);
            if(next){
              a.cue('switch');
              open(id,'shut','GPS   /   '+next.name);
            }
            return;
          }
        }
        if(item.key==='shut'){close();return;}
        if(id==='build'){a.cue('switch');open(item.key);return;}
        const [kind,value]=item.key.split('-');
        if(kind==='find'){a.guide(Number(value) as Car);close();return;}
        const result=fit(p,kind,Number(value));
        if(!result)return;
        a.cue(result.cue);a.save();
        open(id,item.key,result.message??'Fitted   /   '+item.text);
      };
    }
    if(fromWorkshop||['paint','work','tyres','trim'].includes(id)){
      const menu=document.createElement('button');
      menu.type='button';menu.className='lb-more-work';menu.append(icon(ChevronLeft,16),'All work');
      menu.onclick=()=>open('build',id);
      ui.querySelector('footer')!.prepend(menu);
    }
    ui.classList.toggle('lb-workorder',!dialogue(ui,id));
    const buttons=options();
    // Pressing Use twice must never spend money. Start on the free exit
    // and require explicit focus or a click on the price.
    const focused=(meet||id==='break')?buttons.at(-1):from?buttons.find(el=>el.dataset.order===from)??buttons[0]:
      buttons.find(el=>el.getAttribute('aria-pressed')==='true')??buttons[1]??buttons[0];
    ui.scrollTop=0;
    focused?.focus({preventScroll:true});
    focused?.scrollIntoView({block:'nearest'});
  }
  return {open,back,move,select,refresh,get active(){return !!page;}};
}
