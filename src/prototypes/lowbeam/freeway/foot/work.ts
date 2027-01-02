import { Check, X } from 'lucide';
import { icon } from '../../../../lib/icon.ts';
import { models,type Car } from '../../chassis.ts';
import { desk,fit,type Desk } from '../../on-foot/stations.ts';
import type { Options } from '../../preferences.ts';
import type { Drive } from '../../drive.ts';
import type { BayCue } from '../../bay-audio/index.ts';

type Action={
  guide:(car:Car)=>void;
  cue:(cue:BayCue)=>void;
  close:()=>void;
  save:()=>void;
};

export function workOrder(frame:HTMLElement,drive:Drive,opt:Options,a:Action){
  const ui=document.createElement('section');
  ui.className='lb-desk lb-workorder';
  ui.setAttribute('aria-label','Bay 06 work order');
  ui.hidden=true;
  frame.append(ui);
  const p=drive.profile;
  let page='';
  function list(id:string):Desk{
    if(id==='keys')return {title:'Key locker',text:'Pick a set of keys, then walk to the driver’s door.',
      items:models.map((m,i)=>({key:'find-'+i,text:m.name,sub:m.layout+'   /   '+Math.round(p.condition[i].fuel*100)+'% fuel'}))};
    if(id==='build')return {title:models[p.car].name,text:'Bay 06   /   ¥'+p.cash.toLocaleString('en-US'),
      items:[{key:'work',text:'Power',sub:'Turbo and intercooler'},{key:'tyres',text:'Wheels and tyres'},
        {key:'paint',text:'Paint rack'},{key:'trim',text:'Aero'},{key:'keys',text:'Find another car'}]};
    return desk(id,p,opt);
  }
  function close(){
    page='';ui.hidden=true;frame.removeAttribute('data-desk');
    frame.focus({preventScroll:true});a.close();
  }
  function back(){
    if(page&&page!=='build'&&page!=='engine'&&page!=='keys')open('build');
    else close();
  }
  const options=()=>Array.from(ui.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
  function move(dir:number){
    const buttons=options(),at=buttons.findIndex(node=>node===document.activeElement);
    buttons[(at+dir+buttons.length)%buttons.length]?.focus();
  }
  function select(){
    const buttons=options();
    (buttons.find(node=>node===document.activeElement)??buttons[1]??buttons[0])?.click();
  }
  function open(id:string,from?:string,message?:string){
    frame.setAttribute('data-desk','');
    ui.hidden=false;page=id;
    const group=list(id);
    ui.innerHTML='<button type="button" class="lb-close" aria-label="Close"></button><small>Hamakaze Motors</small><h2></h2><p></p><div></div><output aria-live="polite"></output>';
    const leave=ui.querySelector('button')!;
    leave.append(icon(X,20));leave.onclick=close;
    ui.querySelector('h2')!.textContent=group.title;
    ui.querySelector('p')!.textContent=group.text;
    const grid=ui.querySelector('div')!;
    const footer=ui.querySelector('output')!;
    footer.textContent=message??'06   /   '+p.plate.replace(/^(..)/,'$1-')+'   ·   '+models[p.car].code.toUpperCase();
    grid.dataset.chips=String(id==='paint');
    for(const item of group.items){
      const b=document.createElement('button');
      b.type='button';b.dataset.order=item.key;b.disabled=!!item.disabled;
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
        if(item.key==='shut'){close();return;}
        if(id==='build'){a.cue('switch');open(item.key);return;}
        const [kind,value]=item.key.split('-');
        if(kind==='find'){a.cue('keys');a.guide(Number(value) as Car);close();return;}
        const result=fit(p,kind,Number(value));
        if(!result)return;
        a.cue(result.cue);a.save();
        open(id,item.key,result.message??'Fitted   /   '+item.text);
      };
    }
    if(id!=='build'&&id!=='engine'&&id!=='keys'){
      const menu=document.createElement('button');
      menu.type='button';menu.className='lb-more-work';menu.textContent='‹  All work';menu.onclick=back;
      ui.append(menu);
    }
    const buttons=options();
    const focused=buttons.find(el=>el.dataset.order===from)??buttons[1]??buttons[0];
    ui.scrollTop=0;
    focused?.focus({preventScroll:true});
    if(from&&focused)focused.scrollIntoView({block:'nearest'});
  }
  return {open,back,move,select,get active(){return !!page;}};
}
