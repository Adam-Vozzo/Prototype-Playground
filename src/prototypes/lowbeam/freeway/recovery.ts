import { drivingPad } from '../controls.ts';
import {h,useStyles} from '../../../lib/dom.ts';
import type {Drive} from '../drive.ts';
import css from './recovery.css?inline';

// The quoted price belongs to this call. A second, separate action accepts
// it. Neither distance, money nor the car changes while dispatch is open.
export function callRecovery(host:HTMLElement,d:Drive,imperial:boolean,done:(fare?:number)=>void){
  const trip=d.freeway!,site=trip.nearestPump(),fare=trip.quote(d);
  const length=trip.preview(site).distance;
  const span=(length/(imperial?1609.344:1000)).toFixed(1)+(imperial?' MI':' KM');
  const controller=new AbortController(),{signal}=controller;
  useStyles(css,signal);
  const cost=fare?'¥'+fare:'Covered';
  const send=h('button',{'data-dispatch':'send'},'Confirm tow');
  const dismiss=h('button',{'data-dispatch':'cancel'},'Cancel');
  const unit=h('section',{class:'lb-recovery',role:'dialog','aria-modal':'true','aria-label':'Roadside recovery'},
    h('article',{},h('header',{},h('i'), 'Q6     /     ROADSIDE',h('b',{},'24 h')),
      h('div',{},h('small',{},d.damage>=1?'ENGINE LIMITED  /  0%':'FUEL EMPTY'),
        h('h3',{},'Night Owl'),h('p',{},site.name,h('b',{},span)),
        h('p',{},'Tow charge',h('strong',{},cost)),
        h('p',{},'Wallet after tow',h('b',{},'¥'+(d.profile.cash-fare).toLocaleString('en-US'))),
        h('small',{},'Fuel and repairs included')),
      h('footer',{},dismiss,send)));
  let finished=false;
  const finish=(accept:boolean)=>{
    if(finished)return;
    finished=true;done(accept?fare:undefined);
  };
  const move=()=> (document.activeElement===send?dismiss:send).focus({preventScroll:true});
  host.append(unit);
  dismiss.addEventListener('click',()=>finish(false),{signal});
  send.addEventListener('click',()=>finish(true),{signal});
  dismiss.focus({preventScroll:true});
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    e.preventDefault();
    e.stopPropagation();
    if(e.repeat)return;
    if(e.code==='Escape')finish(false);
    else if(e.code==='KeyE')finish(true);
    else if(e.code==='Enter'||e.code==='Space'||e.code==='NumpadEnter')finish(document.activeElement===send);
    else if(e.code==='Tab'||e.code.startsWith('Arrow'))move();
  },{capture:true,signal});
  function inputs(){
    const pad=drivingPad();
    if(!pad)return [];
    const held=pad.buttons.map(b=>b.pressed||b.value>.5);
    held[14]||=pad.axes[0]<-.6;held[15]||=pad.axes[0]>.6;
    return held;
  }
  let held=inputs();
  return {
    tick(_dt:number){
      const state=inputs();
      const down=(n:number)=>state[n]&&!held[n];
      if(down(1))finish(false);
      else if(down(5))finish(true);
      else if(down(0))finish(document.activeElement===send);
      else if(down(14)||down(15))move();
      held=state;
    },
    resized:()=>false,
    dispose(){controller.abort();unit.remove();}
  };
}
