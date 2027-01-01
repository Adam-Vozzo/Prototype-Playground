import { h } from '../../lib/dom';
import { hapticTick } from '../../lib/haptics';
import { flightTxt } from './catalogue.ts';
import { Atlas, courses, jobNames, recharge, supplies, type Voyage, type VoyageCue } from './voyage.ts';
import { SkyIsles } from './skyisles.ts';
import { AirDeck, benchX } from './airdeck.ts';
import { mark, stations } from './emblems.ts';
import type { Foundry } from './world.ts';
import type { Settings } from './sound.ts';

const txt=(el:HTMLElement,text:string)=>{if(el.textContent!==text)el.textContent=text;};
const cardImages:HTMLCanvasElement[]=[];
function card(i:number){
  return cardImages[i]??=new SkyIsles().postcard(i);
}

export function chart(atlas:Atlas,travel:(i:number)=>void) {
  const routes=h('div',{class:'cf-chart'},h('p',{},
    'Send two helpers to a station. Glass and flame go to Rigging to make lanterns. Ring the bell to double all work for a moment.'));
  const unfinished=atlas.runs.findIndex(run=>run&&!run.done);
  const next=unfinished<0 ? Math.min(2,atlas.count) : unfinished;
  courses.forEach((c,i)=>{
    const earned=atlas.best[i],open=atlas.available(i),current=atlas.runs[i];
    const name=h('strong',{},c.name);
    name.style.color=c.shade;
    const info=!open?'Finish '+courses[i-1].name+' first'
      :current&&!current.done?'Continue · '+current.lit+' / '+current.target
      :earned?'Fly again · Best '+flightTxt(earned):'Board · '+3*c.lamps+' lanterns';
    const button=h('button',{type:'button',class:'cf-route cf-choice',disabled:!open,
      'data-course':i,'data-next':i===next,onclick:()=>travel(i)},card(i),
      h('span',{},name,h('span',{class:'cf-place'},info),open&&h('span',{},c.description)));
    routes.append(button);
  });
  routes.append(h('p',{class:'cf-stats'},'The valley keeps working. Each voyage resumes where you left it. Bring home a new ornament for the bell from every route.'));
  return routes;
}

interface Controls {
  save:()=>void;
  audio:()=>void;
  leave:(chart:boolean)=>void;
  cue:(key:VoyageCue,side:number,delay?:number)=>void;
}

export class Navigation {
  readonly root=h('div',{class:'cf-nav',role:'region',hidden:true,'aria-label':'Lantern Run'});
  private canvas=h('canvas',{class:'cf-world','aria-hidden':'true'});
  private scene?:AirDeck;
  private stage=h('div',{class:'cf-stage'},this.canvas);
  private course=h('strong');
  private total=h('span');
  private clock=h('span');
  private lamps=h('span',{class:'cf-lamps','aria-hidden':'true'});
  private lastLit=-1;
  private mute=h('button',{type:'button',class:'cf-menu',onclick:()=>{
    this.settings.mute=!this.settings.mute;
    this.act.audio();this.refresh();
  }});
  private recipe=h('span',{class:'cf-order'});
  private details=h('span',{class:'cf-advice'});
  private modal=h('div',{class:'cf-arrival',role:'dialog','aria-modal':'true','aria-labelledby':'cf-arrived',hidden:true});
  private console=h('div',{class:'cf-dock'});
  private tools=Array.from({length:4},(_,i)=>{
    const name=h('span',{},i===3?'Ring':jobNames[i]);
    const value=h('span',{class:'cf-price'});
    const tip=h('span',{class:'cf-effect'});
    const el=h('button',{class:'cf-buy cf-job',type:'button','data-station':i,onclick:()=>this.press(i)},
      h('span',{class:'cf-name'},mark(stations[i]),name),value,tip);
    el.style.setProperty('--cf-work',['#78ece3','#ffda70','#ff9258','#ffdf8f'][i]);
    return {el,value,tip};
  });
  private hot=Array.from({length:4},(_,i)=>{
    const button=h('button',{type:'button',class:'cf-target','aria-hidden':'true',tabindex:-1,onclick:()=>this.press(i)});
    this.stage.append(button);
    return button;
  });
  private current?:Voyage;
  private world?:Foundry;
  private elapsed=0;
  private after=0;
  private record=false;
  private maiden=false;
  private parent:HTMLElement;
  private settings:Settings;
  private act:Controls;

  constructor(parent:HTMLElement,settings:Settings,act:Controls) {
    this.settings=settings;this.act=act;
    const title=h('div',{class:'cf-pilot'},this.course,h('div',{},this.total,this.clock),this.lamps);
    const leave=h('button',{class:'cf-menu',type:'button',onclick:()=>act.leave(false)},'Valley');
    this.stage.append(h('div',{class:'cf-hud'},title,this.mute,leave));
    const shop=h('div',{class:'cf-shop'},...this.tools.map(b=>b.el));
    this.console.append(h('div',{class:'cf-info'},this.recipe,this.details),shop);
    this.root.append(this.stage,this.console,this.modal);
    this.parent=parent;
  }
  get active(){ return !!this.current; }

  board(w:Foundry,index:number){
    if(!w.journey.launches)return false;
    const next=w.journey.atlas.board(index);
    if(!next)return false;
    if(this.current)this.current.cue=undefined;
    this.current=next;
    this.world=w;
    this.elapsed=this.after=0;
    this.record=false;
    this.maiden=!w.journey.atlas.best[index];
    this.modal.hidden=true;
    this.console.inert=this.stage.inert=false;
    this.lastLit=-1;
    this.lamps.replaceChildren(...Array.from({length:next.target},(_,i)=>
      h('i',{class:i>0 && i%next.course.lamps===0?'cf-new-leg':''})));
    next.cue=this.act.cue;
    if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();
    this.parent.append(this.root);
    this.root.hidden=false;
    this.modal.replaceChildren();
    this.root.parentElement?.classList.add('cf-aboard');
    this.course.textContent=next.course.name;
    this.course.style.color=next.course.shade;
    this.scene??=new AirDeck(this.canvas.getContext('2d',{alpha:false})!);
    this.resize();
    this.refresh();
    this.act.save();
    return true;
  }

  close(){
    if(this.current)this.current.cue=undefined;
    this.current=this.world=undefined;
    this.root.hidden=true;
    this.modal.replaceChildren();
    this.parent.classList.remove('cf-aboard');
    this.root.remove();
  }

  resize() {
    if(!this.active)return;
    const x=this.canvas.clientWidth,y=this.canvas.clientHeight;
    if(!x||!y)return;
    const scale=Math.max(x/1490,y/620,Math.min(x/371,y/(y<370?305:267)));
    const w=this.canvas.width=Math.round(x/scale),h=this.canvas.height=Math.round(y/scale);
    this.canvas.getContext('2d')!.imageSmoothingEnabled=false;
    this.hot.forEach((el,i)=>{
      const bell=i===3, width=bell?53:86, height=bell?40:57;
      const xx=bell?0:benchX(i), yy=bell?78:24;
      el.style.left=(50+100*(xx-width/2)/w)+'%';
      el.style.top=(50+100*(yy-height/2)/h)+'%';
      el.style.width=(100*width/w)+'%';
      el.style.height=(100*height/h)+'%';
    });
    this.draw(0);
  }

  press(i:number) {
    const v=this.current;
    if(!v || v.done)return;
    if(i===3?v.ring():v.send(i)){
      if(i===3&&!this.settings.reduced)hapticTick();
      this.refresh();
      this.act.save();
    }
  }

  key(code:string){
    if(code==='Escape')this.act.leave(false);
    else if(code==='Space')this.press(3);
    else if(/^Digit[1-4]$/.test(code))this.press(Number(code.slice(-1))-1);
  }

  step(dt:number) {
    const v=this.current;
    if(!v || v.done)return;
    v.step(dt);
    if(v.done){
      this.record=this.world!.journey.atlas.finish(v);
      const j=this.world!.journey;
      j.town.post.voyage(v.index,j.atlas.count);
      this.refresh();
      this.act.save();
    }
  }

  draw(dt:number){
    const v=this.current;
    if(!v||!this.world||!this.scene)return;
    if(v.done) {
      this.after+=dt;
      if(this.modal.hidden && (this.after>2.32 || this.settings.reduced))this.arrive(v);
    }
    this.scene.paint(v,this.world.journey.commissions.flying,this.settings.reduced,this.after);
    this.elapsed+=dt;
    if(this.elapsed>.07){ this.refresh(); this.elapsed=0; }
  }

  private refresh(){
    const v=this.current;if(!v)return;
    if(v.lit!==this.lastLit){
      this.lastLit=v.lit;
      txt(this.total,v.lit+' / '+v.target+' lights');
      Array.from(this.lamps.children).forEach((el,i)=>el.classList.toggle('cf-lit',i<v.lit));
    }
    txt(this.clock,Math.floor(v.time/60)+':'+String(Math.floor(v.time%60)).padStart(2,'0'));
    txt(this.mute,this.settings.mute?'Unmute':'Mute');
    txt(this.recipe,'Lantern · '+v.order[0]+' glass + '+v.order[1]+' flame');
    const help=v.done?'All three islands lit'
      :v.index===1?'Bolt to '+jobNames[v.nextBolt]+' in '+Math.ceil(v.untilBolt)+'s'
      :v.index===2?'Flowers '+[0,1,2].filter(i=>v.flowers&(1<<i)).length+' / 3 · '+v.gifts+' bonus'
      :v.time<8?'Choose a station for both helpers'
      :v.awaitingDelivery?'Supplies on the wire'
      :!v.fitting?'Waiting for '+jobNames[v.slowest]:'Lantern taking shape';
    txt(this.details,help);
    this.tools.forEach(({el,value,tip},i)=>{
      el.disabled=v.done;
      const ring=i===3,focus=i===v.focus;
      el.classList.toggle('cf-fly',ring&&!v.cooldown&&!v.wind&&!v.done||focus);
      el.classList.toggle('cf-bolt',v.index===1&&v.nextBolt===i);
      el.classList.toggle('cf-flower',v.index===2&&!!(v.flowers&(1<<i)));
      if(ring) {
        txt(value,v.wind>0?'2×':v.cooldown>0?Math.ceil(v.cooldown)+'s':'Ready');
        txt(tip,v.wind>0?'Crew at double speed':'Speed up all hands');
        el.disabled=v.done||!!v.wind||!!v.cooldown;
      }else {
        el.setAttribute('aria-pressed',String(focus));
        txt(value,i===1?v.fitting?Math.floor(v.work[1]*100)+'%':'Wait':v.stock[i]+' / '+supplies);
        const waiting=([0,2] as const).filter(s=>v.missing(s)>0).map(s=>v.missing(s)+(s?' flame':' glass'));
        txt(tip,i===1 && v.awaitingDelivery?'Supplies arriving':
          i===1 && !v.fitting?'Needs '+waiting.join(' + '):
          i!==1&&v.full(i)?'Storage full':
          focus?v.at(i)===2?'Two helpers here':'Helpers on the way':'Send helpers');
      }
      const meter=ring?1-v.cooldown/recharge:v.work[i];
      el.style.setProperty('--cf-progress',Math.floor(meter*100)+'%');
    });
  }

  private arrive(v:Voyage){
    this.modal.hidden=false;
    this.console.inert=this.stage.inert=true;
    const next=v.index+1;
    const action=h('button',{type:'button',class:'cf-action cf-main',onclick:()=>this.act.leave(true)},next<3?'Choose voyage':'Flight chart');
    const title=['Lanterns over Pearl Shoals','Thunderhead clears','Star Orchard blooms'][v.index];
    this.modal.replaceChildren(h('div',{class:'cf-landing'},h('strong',{id:'cf-arrived'},title),
      h('p',{},v.target+' lanterns · '+flightTxt(v.time)+(this.record?' · New best':'')),
      this.maiden && h('p',{},'The crew brings '+v.course.treasure+' back to the bell.'),
      this.world?.journey.town.complete && h('p',{},'There’s a letter from '+v.course.name+' waiting in Night Post.'),
      h('p',{},v.index===0?'The little harbor lights drift all the way to Thunderhead.':
        v.index===1?v.gifts+' lightning bursts caught. The storm opens onto the Star Orchard.':
        'All three horizons are glowing. Your crew grew '+v.gifts+' extra lanterns.'),
      h('div',{class:'cf-actions'},action,h('button',{type:'button',class:'cf-action',onclick:()=>this.act.leave(false)},'Back to valley'))));
    action.focus({preventScroll:true});
  }
}
