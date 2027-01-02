import { Navigation2, Map as MapIcon, Smartphone, Footprints, KeyRound, Wrench } from 'lucide';
import { icon } from '../../../../lib/icon.ts';
import { drivingPad } from '../../controls.ts';
import { Boarding } from '../../on-foot/boarding.ts';
import { Bonnet } from '../../on-foot/bonnet.ts';
import { Walker } from '../../on-foot/path.ts';
import { clamp,smooth } from '../../route.ts';
import type { Car } from '../../chassis.ts';
import type { Options } from '../../preferences.ts';
import type { Drive } from '../../drive.ts';
import type { BayCue } from '../../bay-audio/index.ts';
import { place,relative,type Vehicle } from '../parking.ts';
import type { Roadside } from '../service-sites.ts';
import { roadsideListener } from './listen.ts';
import { HarbourGlass } from '../mountain/lookout.ts';
import { Deck } from './deck.ts';
import { workOrder } from './work.ts';

type Input='keys'|'pad'|'touch';
type Actions={
  cue:(cue:BayCue)=>void;
  save:()=>void;
  map:()=>void;
  radio:(quay?:boolean)=>void;
  drive:()=>void;
  phone:()=>void;
  input:(kind:Input)=>void;
  wake:()=>void;
};

const axis=(v=0)=>Math.sign(v)*clamp((Math.abs(v)-.15)/.85);
const html=(act:string,title:string)=>'<button type="button" data-foot="'+act+'" title="'+title+'" aria-label="'+title+'"><span>'+title+'</span></button>';

export function streetWalk(host:HTMLElement,d:Drive,site:Roadside,opt:Options,a:Actions,mode:Input,boot=false){
  const j=d.freeway!,deck=new Deck(d,site),p=deck.spawn(boot);
  const ear=roadsideListener(d,deck,p);
  const garage=site.kind==='garage';
  const abort=new AbortController(),{signal}=abort;
  const frame=document.createElement('div');
  frame.className='lb-walk lb-deckwalk';
  frame.tabIndex=-1;
  frame.setAttribute('aria-label','On foot at '+site.name);
  frame.innerHTML='<nav class="lb-left" aria-label="Navigation">'+html('phone','Q6')+html('map','Map')+'<b class="lb-name"></b></nav>'+
    '<nav class="lb-right" aria-label="On foot">'+(garage?html('find','Keys')+html('build','Workshop'):html('find','Find car'))+html('low','Crouch')+'</nav>'+
    '<div class="lb-compass"><strong></strong><small></small></div>'+
    '<div class="lb-dot"></div><div class="lb-stick" aria-label="Walk"><span></span></div>'+
    '<button type="button" data-foot="use" class="lb-spot"><kbd></kbd><span></span></button>'+
    '<div class="lb-hand-actions" role="group" aria-label="In hand">'+
      '<button type="button" hidden data-foot="smoke" aria-keyshortcuts="Q"><kbd>Q</kbd>Smoke</button>'+
      '<button type="button" hidden data-foot="drink" aria-keyshortcuts="F"><kbd>F</kbd>Drink</button>'+
    '</div>'+
    '<div class="lb-footnote"></div><div class="lb-seat-fade"></div>';
  const get=(s:string)=>frame.querySelector<HTMLElement>(s)!;
  for(const [key,symbol,shortcut] of [['phone',Smartphone,'Escape'],['map',MapIcon,'M'],['find',KeyRound,'G'],['build',Wrench,'T'],['low',Footprints,'C']] as const){
    const button=frame.querySelector<HTMLButtonElement>('[data-foot="'+key+'"]');
    if(!button)continue;
    button.prepend(icon(symbol,18));
    button.setAttribute('aria-keyshortcuts',shortcut);
    button.title+=' ('+shortcut+')';
  }
  get('[data-foot="low"]').setAttribute('aria-pressed','false');
  if(!garage)get('[data-foot="find"]').setAttribute('aria-pressed','false');
  get('.lb-name').textContent=site.name+(deck.meet?'   /   Roof meet':'');
  const stick=get('.lb-stick'),knob=get('.lb-stick span'),spot=get('.lb-spot'),hint=get('.lb-footnote');
  const caption=get('.lb-spot span'),buttonKey=get('.lb-spot kbd'),shade=get('.lb-seat-fade');
  const guide=get('.lb-compass'),needle=icon(Navigation2,21),bearing=get('.lb-compass small');
  const hands=get('.lb-hand-actions'),smoke=get('[data-foot="smoke"]'),drink=get('[data-foot="drink"]');
  const smokeKey=get('[data-foot="smoke"] kbd'),drinkKey=get('[data-foot="drink"] kbd');
  const carName=get('.lb-compass strong');
  let optics:HTMLElement|undefined;
  function eyepiece(){
    clear();
    if(deck.viewer){
      deck.viewer=undefined;
      optics?.remove();optics=undefined;
      delete frame.dataset.optics;
      indicate(host.clientWidth/Math.max(1,host.clientHeight));
    }else{
      deck.viewer=new HarbourGlass();
      frame.dataset.optics='';
      optics=document.createElement('div');
      optics.className='lb-eyepiece';
      optics.setAttribute('aria-hidden','true');
      optics.innerHTML='<i></i><b></b>';
      frame.prepend(optics);
      spot.hidden=false;
      caption.textContent='Step back';
      frame.focus({preventScroll:true});
    }
    change(mode);
    a.cue('catch');
  }
  guide.prepend(needle);
  host.append(frame);host.classList.add('lb-visit');
  frame.focus({preventScroll:true});
  const lift=new Bonnet();
  let locked=false,active=false;
  let glance:{yaw:number;pitch:number;progress:number}|undefined;
  let look=-1,move=-1,mx=0,my=0,sx=0,sy=0,pad=drivingPad()?.buttons.map(b=>b.value)??[];
  const held=new Set<string>();
  let boarding:Boarding|undefined,seat:Walker|undefined,parked:Vehicle;
  const order=workOrder(frame,d,opt,site,deck,{radio:a.radio,guide:takeKeys,cue:a.cue,save:a.save,close(){lift.lower();clear();}});
  let target=deck.closest(p);
  function clear(){
    p.stop();held.clear();move=look=-1;sx=sy=0;
    pad=drivingPad()?.buttons.map(b=>b.value)??[];
    knob.style.transform='';
  }
  function change(kind:Input){
    mode=kind;a.input(kind);
    frame.dataset.control=kind;
    stick.hidden=kind!=='touch'||!!deck.viewer;
    if(deck.viewer)hint.textContent=kind==='pad'?'Right stick   Aim     /     Left stick   Zoom':
      kind==='touch'?'Drag to aim':'Drag or arrows   Aim     /     Wheel or W S   Zoom';
    else hint.textContent=kind==='touch'?(deck.plaza?'Drag to look   /   Visit the counter':'Drag to look   /   Walk up to a door'):kind==='pad'?
      'Left stick   Walk     /     Right stick   Look     /     A   Use     /     Menu   Q6':
      'WASD   Walk     /     Drag or arrows   Look     /     E   Use     /     Shift   Run     /     Esc   Q6';
    buttonKey.textContent=kind==='pad'?'A':'E';
    smokeKey.textContent=kind==='pad'?'LB':'Q';
    drinkKey.textContent=kind==='pad'?'X':'F';
  }
  function switchTo(car:Car){
    if(d.car===car)return;
    if(!j.parking.exchange(d,site,car))return;
    active=false;
    a.save();a.cue('keys');
  }
  // Selecting a set of keys changes which car the workshop works on.
  // The walker and all three bodies stay exactly where they were.
  function takeKeys(car:Car){
    if(d.car===car)a.cue('keys');
    else switchTo(car);
    active=true;
    // The third car starts behind us. A look over the shoulder lets a
    // player see the new paint without moving them towards the door.
    const v=deck.vehicles.find(v=>v.car===d.car)!;
    const dx=v.x-p.x,dz=v.z-p.z,turn=Math.atan2(dx,-dz)-p.yaw;
    const yaw=Math.atan2(Math.sin(turn),Math.cos(turn));
    const pitch=Math.atan2(.84-p.eye,Math.hypot(dx,dz))-p.pitch;
    glance={yaw,pitch,progress:0};
  }
  function seated(){
    // Skip and reduced motion must leave the shutter in the same position
    // as a full boarding sequence, including for the car by the rear gate.
    if(garage)j.visit.shutter=1;
    a.drive();
  }
  function door(enter:boolean){
    glance=undefined;
    clear();
    parked=deck.vehicles.find(v=>v.car===d.car)!;
    const outside=deck.exit(parked);
    if(!outside?.swing||relative(p,parked).x<.6){
      if(enter){a.cue('door');seated();}
      return;
    }
    seat=new Walker();
    Object.assign(seat,p,relative(p,parked),{yaw:p.yaw+parked.yaw});
    boarding=new Boarding(seat,d.car,true);
    if(!enter){
      boarding.time=boarding.length;
      boarding.sample(seat,1.78,opt.motion);
      boarding.back(seat);
    }
    frame.setAttribute('data-seat',enter?'getting-in':'getting-out');
    p.aboard=true;
    spot.hidden=false;caption.textContent='Skip';
  }
  function use(){
    if(order.active){order.select();return;}
    if(boarding){boarding.skip();return;}
    target=deck.closest(p,host.clientWidth>host.clientHeight);
    if(!target){
      active=true;
      if(!garage)get('[data-foot="find"]').setAttribute('aria-pressed','true');
      return;
    }
    if(target.car!==undefined)switchTo(target.car);
    if(target.key==='scope'){eyepiece();return;}
    if(target.key==='drive'){door(true);return;}
    clear();
    if(target.key==='engine'){glance=undefined;lift.lift(p,d.car,a.cue);}
    order.open(target.key);
  }
  function act(k:string){
    if(locked)return;
    a.wake();
    if(deck.viewer){
      if(k==='use'||k==='back'||k==='phone')eyepiece();
      return;
    }
    if(k==='back'||k==='phone'){
      if(order.active)order.back();
      else if(boarding)boarding.skip();
      else a.phone();
      return;
    }
    if(k==='use'){use();return;}
    if(order.active||boarding)return;
    switch(k){
      case 'smoke':
      case 'drink':
        if(deck.counter?.use(k,d.clock))frame.focus({preventScroll:true});
        break;
      case 'low':p.low=!p.low;get('[data-foot="low"]').setAttribute('aria-pressed',String(p.low));break;
      case 'map':a.map();break;
      case 'radio':a.radio();break;
      case 'find':
        if(garage){clear();order.open('keys');}
        else{
          active=!active;
          get('[data-foot="find"]').setAttribute('aria-pressed',String(active));
        }
        break;
      case 'build':
        if(!garage)break;
        if(!active&&target?.car!==undefined)switchTo(target.car);
        clear();order.open('build');break;
    }
  }
  function key(e:KeyboardEvent){
    if(locked||e.ctrlKey||e.metaKey||e.altKey)return;
    const k=e.code;
    if(!/^(Key[WASDEGRMCTPQF]|Digit[123]|Arrow(Left|Right|Up|Down)|Shift(Left|Right)|Escape|Enter|Space)$/.test(k))return;
    e.preventDefault();if(e.repeat)return;
    a.wake();if(mode!=='keys')change('keys');
    if(k==='Escape'||k==='KeyP'){act('back');return;}
    if(k==='Enter'||k==='Space'){
      if(e.target instanceof HTMLButtonElement&&frame.contains(e.target))e.target.click();
      else act('use');
      return;
    }
    if(k==='KeyE'){act('use');return;}
    if(order.active){
      if(k.startsWith('Arrow')||/^Key[WSAD]$/.test(k))order.move(['KeyW','KeyA','ArrowLeft','ArrowUp'].includes(k)?-1:1);
      return;
    }
    if(boarding)return;
    if(k==='KeyF'||k==='KeyQ'){act(k==='KeyQ'?'smoke':'drink');return;}
    if(k.startsWith('Digit')&&garage){takeKeys((Number(k.slice(-1))-1) as Car);return;}
    if(k==='KeyC'||k==='KeyG'||k==='KeyT'||k==='KeyR'||k==='KeyM'){
      act(({KeyC:'low',KeyG:'find',KeyT:'build',KeyR:'radio',KeyM:'map'} as Record<string,string>)[k]);return;
    }
    held.add(k);
  }
  window.addEventListener('keyup',e=>held.delete(e.code),{signal});
  frame.addEventListener('click',e=>{
    const k=(e.target as Element).closest<HTMLElement>('[data-foot]')?.dataset.foot;
    if(k)act(k);
  },{signal});
  frame.addEventListener('pointerdown',e=>{
    if(locked)return;
    a.wake();
    change(e.pointerType==='touch'?'touch':'keys');
    if(order.active||boarding||(e.target as Element).closest('button'))return;
    const id=e.pointerId;
    if(stick.contains(e.target as Node)&&move<0){move=id;joystick(e);}
    else if(look<0){glance=undefined;look=id;mx=e.clientX;my=e.clientY;}
    else return;
    frame.setPointerCapture(id);e.preventDefault();frame.focus({preventScroll:true});
  },{signal});
  function joystick(e:PointerEvent){
    const r=stick.getBoundingClientRect(),radius=r.width*.34;
    const x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2;
    const dist=Math.max(radius,Math.hypot(x,y));
    sx=x/dist;sy=-y/dist;
    knob.style.transform='translate('+sx*radius+'px,'+(-sy*radius)+'px)';
  }
  frame.addEventListener('pointermove',e=>{
    if(locked||order.active||boarding)return;
    if(e.pointerId===move)joystick(e);
    if(e.pointerId===look){
      const scale=1/Math.max(136,frame.clientHeight*.49);
      if(deck.viewer){
        const a=deck.viewer.fov*Math.PI/(180*Math.max(1,frame.clientHeight));
        deck.viewer.turn((e.clientX-mx)*a,(my-e.clientY)*a);
      }else p.turn((e.clientX-mx)*scale,(my-e.clientY)*scale);
      mx=e.clientX;my=e.clientY;
    }
  },{signal});
  frame.addEventListener('wheel',e=>{
    if(!deck.viewer||locked||e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    deck.viewer.zoom(clamp(e.deltaY*(e.deltaMode?.043:.0017),-.25,.25));
  },{signal,passive:false});
  for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)
    frame.addEventListener(event,e=>{
      if(e.pointerId===move){move=-1;sx=sy=0;knob.style.transform='';}
      if(e.pointerId===look)look=-1;
    },{signal});
  const down=(code:string)=>+held.has(code);
  function controls(){
    const gp=drivingPad(),buttons=gp?.buttons.map(b=>b.value)??[];
    const pressed=(i:number)=>buttons[i]>.5&&!(pad[i]>.5);
    const axes=gp?.axes??[];
    if(mode!=='pad'&&(buttons.some((_,i)=>pressed(i))||axes.some(v=>Math.abs(v)>.26))){a.wake();change('pad');pad=[];}
    if(pressed(9)||pressed(1))act('back');
    else if(pressed(0)||pressed(5))act('use');
    else if(order.active){
      if(pressed(12)||pressed(14))order.move(-1);
      else if(pressed(13)||pressed(15))order.move(1);
    }else if(pressed(8))act('map');
    else if(pressed(3))act('find');
    else if(pressed(2))act(garage?'build':'drink');
    else if(pressed(4))act('smoke');
    else if(pressed(11))act('low');
    pad=buttons;
    return {side:down('KeyD')-down('KeyA')+sx+axis(axes[0]),forward:down('KeyW')-down('KeyS')+sy-axis(axes[1]),
      turn:down('ArrowRight')-down('ArrowLeft')+axis(axes[2]),look:down('ArrowUp')-down('ArrowDown')-axis(axes[3]),
      quick:!!(down('ShiftLeft')||down('ShiftRight')||buttons[10]>.5||buttons[7]>.55)};
  }
  let lastGestureTime=0;
  function inHand(){
    const counter=deck.counter;
    if(!counter?.offer)return;
    const t=d.clock;
    const burning=counter.smoking(t);
    if(smoke.hidden===burning)smoke.hidden=!burning;
    if(drink.hidden===!!counter.held)drink.hidden=!counter.held;
    const active=counter.active(t);
    if((hands.dataset.using||undefined)!==active){
      if(active)hands.dataset.using=active;
      else delete hands.dataset.using;
    }
    if(active){
      const elapsed=counter.elapsed(active,t);
      if(lastGestureTime<.56&&elapsed>=.56)a.cue(active==='smoke'?'draw':'sip');
      if(active==='smoke'&&lastGestureTime<1.34&&elapsed>=1.34)a.cue('exhale');
      lastGestureTime=elapsed;
    }else lastGestureTime=0;
  }
  function indicate(aspect:number){
    inHand();
    target=deck.closest(p,aspect>=1);
    const current=deck.guide(p,d.car);
    if(garage&&target?.car===d.car&&target.distance<2.4)active=false;
    const near=!!target;
    guide.hidden=near&&!active||!current.via&&(current.metres<.72||!!deck.plaza&&!active&&current.metres<6);
    if(!guide.hidden){
      needle.style.transform='rotate('+current.angle+'rad)';
      if(carName.textContent!==current.name)carName.textContent=current.name;
      const distance=Math.ceil(current.metres)+' m';
      if(bearing.textContent!==distance)bearing.textContent=distance;
    }
    spot.hidden=!target;
    if(target&&caption.textContent!==target.title)caption.textContent=target.title;
  }
  function update(dt:number,aspect:number){
    if(locked)return;
    const input=controls();
    if(locked||signal.aborted)return;
    if(order.active)order.refresh();
    if(deck.viewer){
      deck.viewer.update(dt,input,opt.motion);
      const text=deck.viewer.power.toFixed(1)+'×';
      if(optics&&optics.lastChild!.textContent!==text)optics.lastChild!.textContent=text;
      return;
    }
    if(boarding&&seat){
      const event=boarding.advance(seat,dt*1.55,aspect,opt.motion,a.cue);
      if(garage&&!boarding.reversing)j.visit.shutter=clamp(j.visit.shutter+dt*1.16);
      Object.assign(p,seat,place(seat,parked),{yaw:seat.yaw-parked.yaw});
      shade.style.opacity=String(boarding.shade);
      if(event==='road'){seated();return;}
      if(event==='back'){
        frame.removeAttribute('data-seat');boarding=seat=undefined;
        p.aboard=false;p.door=0;deck.resolve(p);indicate(aspect);
      }
      return;
    }
    if(glance){
      if(input.turn||input.look||input.side||input.forward)glance=undefined;
      else{
        const t=opt.motion<=.2?1:clamp(glance.progress+dt/(.24+.13*Math.abs(glance.yaw)));
        const step=smooth(t)-smooth(glance.progress);
        p.turn(glance.yaw*step,glance.pitch*step);
        if(t===1)glance=undefined;
        else glance.progress=t;
      }
    }
    if(!order.active)p.stepOn(deck,d.car,input,dt,opt.motion,aspect);
    if(garage){
      const v=deck.vehicles.find(t=>t.car===d.car)!;
      const local=relative(p,v);
      const saved={x:p.x,z:p.z};
      p.x=local.x;p.z=local.z;p.yaw+=v.yaw;
      lift.step(p,d.car,dt,opt.motion,a.cue);
      p.x=saved.x;p.z=saved.z;p.yaw-=v.yaw;
      const open=Math.abs(p.z)>16||Math.abs(v.z)>15;
      j.visit.shutter=clamp(j.visit.shutter+dt*(open?1.12:-.58));
    }
    indicate(aspect);
  }
  change(mode);
  if(boot&&mode==='keys'&&host.clientWidth<=960&&matchMedia('(pointer: coarse)').matches){
    // Let the host attach this walker before it switches input modes.
    // Otherwise it rebuilds the driving HUD over the garage.
    queueMicrotask(()=>{if(!signal.aborted&&!locked&&mode==='keys')change('touch');});
  }
  indicate(host.clientWidth/Math.max(1,host.clientHeight));
  if(!boot)door(false);
  return {player:p,s:site.s,site,deck,ear,update,key,clear,
    freeze(value:boolean){
      locked=frame.hidden=frame.inert=value;
      clear();if(!locked)frame.focus({preventScroll:true});
    },
    dispose(){abort.abort();frame.remove();host.classList.remove('lb-visit');}};
}
