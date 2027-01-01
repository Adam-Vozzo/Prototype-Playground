import { drivingPad } from '../controls.ts';
import { ArrowRight, Check } from 'lucide';
import { h, useStyles } from '../../../lib/dom.ts';
import { icon } from '../../../lib/icon.ts';
import type { Drive } from '../drive.ts';
import { models, tankLitres } from '../chassis.ts';
import { locatePump, type pumpParts } from './pump-view.ts';
import { startMeter } from './meter.ts';
import css from './service.css?inline';

type Job='fuel'|'repair';
type Controls={pad:boolean;touch:boolean;motion:number};

// Project accessible controls onto the real cabinet. The view pauses at
// pump 02. A click commits the work before its counter or receipt animates.
export function openService(host:HTMLElement,d:Drive,opt:Controls,worked:(job:Job)=>void,leave:()=>void){
  const trip=d.freeway!,site=trip.servicing!;
  const litres=tankLitres[d.car];
  const ctrl=new AbortController(),{signal}=ctrl;
  useStyles(css,signal);
  const root=h('section',{class:'lb-pit',role:'dialog','aria-label':'Night Owl · '+site.name,'aria-modal':'true'});
  const face=h('article',{'aria-label':'Pump 02'});
  const display=h('canvas',{width:880,height:500,'aria-hidden':'true'});
  const paint=startMeter(display);
  const lcd=h('div',{class:'lb-pump-display'},display);
  const status=h('div',{class:'lb-pump-speaker',role:'status'});
  const line=h('b');
  const slip=h('div',{class:'lb-pump-slip',hidden:true,'aria-hidden':'true'},
    h('b',{},'NIGHT OWL 02'),h('span',{},models[d.car].name),line,h('strong',{},trip.towPaid?'TOW   ¥'+trip.towPaid:'TOTAL    ¥0'));
  const receipt=h('div',{class:'lb-pump-printer'},slip);
  let message=trip.towPaid?'TOW   ¥'+trip.towPaid:d.fuel?'SELF SERVE':'TOW · EMPTY';
  const buttons:HTMLButtonElement[]=[];
  const original=d.fuel;
  const read=(job:Job)=>job==='fuel'?d.fuel:1-d.damage;
  function meter(job:Job){
    const fuel=job==='fuel';
    const key=h('kbd',{'aria-hidden':'true'}),label=h('b');
    const badge=h('span',{class:'lb-pump-label'},key,label);
    const button=h('button',{type:'button','data-job':job},badge);
    buttons.push(button);
    let shown=read(job),from=shown,elapsed=1;
    function update(){
      const done=shown>=1;
      const value=fuel?(shown*litres).toFixed(2)+' L':Math.round(shown*100)+'%';
      const text=done?(fuel?'Full':'Fixed'):fuel?'Refuel':'Repair';
      label.textContent=text;
      if(done)key.replaceChildren(icon(Check,19));
      button.setAttribute('aria-label',text+' · '+(fuel?'Tank ':'Condition ')+value);
      button.toggleAttribute('data-done',done);
      button.toggleAttribute('data-running',!done&&button.disabled);
    }
    button.disabled=shown>=1;
    update();
    button.addEventListener('click',()=>{
      if(button.disabled||signal.aborted)return;
      trip.service(d,job);
      button.disabled=true;
      from=shown;elapsed=0;
      if(!opt.motion){elapsed=1;shown=1;}
      const added=((1-original)*litres).toFixed(2);
      message=fuel?'+'+added+' L':'REPAIRED';
      status.textContent=fuel?added+' litres added':'Repairs complete';
      line.textContent=d.fuel===1&&original<1?'+'+added+' L':'SERVICE';
      slip.hidden=false;
      update();worked(job);refresh();focusFirst();
    },{signal});
    return {button,key,get value(){return shown;},tick(dt:number){
      if(elapsed>=1)return false;
      elapsed=Math.min(1,elapsed+dt/(fuel?.9:.62));
      shown=elapsed>=1?1:from+(1-from)*elapsed;
      if(elapsed===1)update();
      return true;
    }};
  }
  const meters=[meter('fuel'),meter('repair')];
  const exitKey=h('kbd');
  const exit=h('button',{class:'lb-depart',type:'button','data-job':'leave','aria-label':'Back to road'},
    h('span',{},h('b',{},'Drive'),icon(ArrowRight,20)),exitKey);
  buttons.push(exit);
  exit.addEventListener('click',leave,{signal});
  face.append(lcd,...meters.map(m=>m.button),exit,receipt);
  root.append(face,status);host.append(root);
  const parts:Record<keyof typeof pumpParts,HTMLElement>={display:lcd,fuel:buttons[0],repair:buttons[1],leave:exit,print:receipt};
  function layout(){
    const w=root.clientWidth,h=root.clientHeight;
    for(const id of Object.keys(parts) as (keyof typeof pumpParts)[]){
      const node=parts[id];
      const box=locatePump(w,h,id);
      node.style.left=box.x+'px';node.style.top=box.y+'px';
      node.style.width=box.width+'px';node.style.height=box.height+'px';
      node.style.fontSize=box.width+'px';
    }
  }
  function refresh(){
    paint(meters[0].value*litres,meters[1].value,message);
  }
  root.toggleAttribute('data-still',!opt.motion);
  layout();refresh();
  function input(kind:'pad'|'keys'|'touch'){
    if(root.dataset.input===kind)return;
    root.dataset.input=kind;
    for(const [i,m] of meters.entries())if(m.value<1)m.key.textContent=kind==='pad'?'XY'[i]:String(i+1);
    exitKey.textContent=kind==='pad'?'B':'Esc';
  }
  function focusFirst(){buttons.find(b=>!b.disabled)?.focus({preventScroll:true});}
  function cycle(dir:number){
    const choices=buttons.filter(b=>!b.disabled);
    const i=choices.indexOf(document.activeElement as HTMLButtonElement);
    choices[(Math.max(0,i)+dir+choices.length)%choices.length].focus();
  }
  input(opt.pad?'pad':opt.touch?'touch':'keys');
  focusFirst();
  root.addEventListener('pointerdown',e=>input(e.pointerType==='touch'?'touch':'keys'),{signal});
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
    input('keys');
    e.preventDefault();
    if(e.repeat)return;
    switch(e.code){
      case 'Escape':case 'KeyE':leave();break;
      case 'Digit1':case 'Numpad1':meters[0].button.click();break;
      case 'Digit2':case 'Numpad2':meters[1].button.click();break;
      case 'Tab':cycle(e.shiftKey?-1:1);break;
      case 'ArrowLeft':case 'ArrowUp':cycle(-1);break;
      case 'ArrowRight':case 'ArrowDown':cycle(1);break;
      case 'Enter':case 'NumpadEnter':case 'Space':activate();break;
    }
  },{signal});
  function activate(){
    const choice=buttons.find(b=>b===document.activeElement)??buttons.find(b=>!b.disabled);
    choice?.click();
  }
  function padState(){
    const gp=drivingPad();
    if(!gp)return [];
    const states=gp.buttons.map(b=>b.pressed||b.value>.5);
    states[12]||=gp.axes[1]<-.6;
    states[13]||=gp.axes[1]>.6;
    return states;
  }
  let prev=padState(),changed=false;
  const observer=new ResizeObserver(()=>{layout();changed=true;});
  observer.observe(root);
  return {
    resized(){const value=changed;changed=false;return value;},
    tick(dt:number){
      const held=padState();
      const pressed=(i:number)=>held[i]&&!prev[i];
      if(held.some((v,i)=>v&&!prev[i]))input('pad');
      if(pressed(1)||pressed(5))leave();
      else if(pressed(2))meters[0].button.click();
      else if(pressed(3))meters[1].button.click();
      else if(pressed(12)||pressed(14))cycle(-1);
      else if(pressed(13)||pressed(15))cycle(1);
      else if(pressed(0))activate();
      prev=held;
      if(!signal.aborted){
        const fuel=meters[0].tick(dt),repair=meters[1].tick(dt);
        if(fuel||repair)refresh();
      }
    },
    dispose(){ctrl.abort();observer.disconnect();root.remove();}
  };
}
