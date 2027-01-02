import { dialogue } from '../identity/crew.ts';
import { drivingPad as gamepad } from '../controls.ts';
import type { Visit } from '../meet/visit.ts';
import { ArrowLeft,Camera,Coffee,ChevronsDown,MapPin,X } from 'lucide';
import { Vector3,type PerspectiveCamera } from 'three';
import { icon } from '../../../lib/icon.ts';
import type { Profile } from '../drive.ts';
import type { Options } from '../preferences.ts';
import type { BayCue } from '../bay-audio/index.ts';
import { Walker,type Floor } from './path.ts';
import { calls } from './calls.ts';
import { Bonnet } from './bonnet.ts';
import { hoodSpecs } from '../cars/hood-spec.ts';
import { Boarding,canBoard } from './boarding.ts';
import { Guide } from './guide.ts';
import { closest,desk,fit,type Spot } from './stations.ts';

type Actions={
 back:()=>void;road:()=>void;station:()=>void;shoot:()=>void;
 persist:()=>void;tune:()=>void;wake:()=>void;
 note:(s:string)=>void;foley:(s:BayCue)=>void
};
const axis=(x=0)=>Math.sign(x)*Math.max(0,(Math.abs(x)-.16)/.84);
const keysUsed=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','Escape','KeyE','KeyC','KeyR','KeyF','KeyG','Space','Enter']);
const guideLabel=(held:number)=>held<0?'Drink machine':calls[held].name+'  /  '+calls[held].place;
const footButtons={back:ArrowLeft,guide:Coffee,low:ChevronsDown,photo:Camera,close:X};
function button(key:keyof typeof footButtons,text:string){
 return '<button type="button" data-boot="'+key+'" title="'+text+'" aria-label="'+text+'"'+(key==='close'?' class="lb-close"':'')+'>'+(key==='close'?'':'<span>'+text+'</span>')+'</button>';
}

export function createWalk(host:HTMLElement,p:Profile,opt:Options,touch:boolean,a:Actions,roof?:Visit){
 const directions=new Guide(),bonnet=new Bonnet(),player=new Walker(),point=new Vector3(),keys=new Set<string>();
 roof?.spawn(player);
 const lifetime=new AbortController(),{signal}=lifetime;
 const root=document.createElement('div');root.className='lb-walk';root.tabIndex=-1;
 const find=<T extends HTMLElement=HTMLElement>(q:string)=>root.querySelector<T>(q)!;
 root.innerHTML=`
   <div class="lb-seat-fade"></div>
   <nav class="lb-left">${button('back',roof?'Menu':'Garage')}<span class="lb-name"></span></nav>
   <nav class="lb-right">${button('guide',roof?'Map':'Orders')}${button('low','Crouch')}${button('photo','Photo')}</nav>
   <div class="lb-compass"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 21 12 17 3 21Z"/></svg><span></span><small></small></div>
   <i class="lb-dot"></i><i class="lb-point" hidden></i>
   ${touch?'<div class="lb-stick" aria-label="Move"><span></span></div>':''}
   <button type="button" class="lb-spot" data-boot="use" hidden><kbd>E</kbd><span></span></button>
   <div class="lb-footnote"></div>
   <section class="lb-desk" role="dialog" aria-labelledby="lb-task-title" hidden></section>`;
 const insertIcon=(key:keyof typeof footButtons)=>find('[data-boot="'+key+'"]').prepend(icon(roof&&key==='guide'?MapPin:footButtons[key],18));
 for(const key of ['back','guide','low','photo'] as const)insertIcon(key);
 const panel=find('.lb-desk'),prompt=find('.lb-spot'),hint=find('.lb-footnote'),marker=find('.lb-point');
 const guide=find('.lb-compass'),arrow=guide.querySelector('svg')!,label=find('.lb-compass span'),metres=find('.lb-compass small');
 const loc=find('.lb-name'),use=find('.lb-spot span'),kbd=find('.lb-spot kbd');
 const stick=touch?find('.lb-stick'):null,knob=stick?.querySelector('span');
 const shade=find('.lb-seat-fade'),back=find('[data-boot="back"]'),leftText=find('[data-boot="back"] span');
 let ride:Boarding|undefined;
 let guided=p.rounds!==7,near:Spot|undefined,active='',mouse=-1,finger=-1,px=0,py=0;
 let sx=0,sy=0,ox=0,oy=0,radius=1,mode='',hold=0,move=0;
 let before=gamepad()?.buttons.map(b=>b.value)??[];
 host.append(root);host.classList.add('lb-visit');root.focus({preventScroll:true});
 function instructions(which:string){
   if(which===mode)return;
   mode=which;
   kbd.textContent=which==='pad'?'A':'E';
   if(ride){seatMode(ride.seated?'seated':'boarding');return;}
   hint.textContent=which==='pad'?'Left stick  Move     /     Right stick  Look     /     A  Use     /     X  Crouch     /     B  Back':
     which==='touch'?'Stick to walk    /    Drag to look':'WASD  Move    /    Drag or arrows  Look    /    Shift  Run    /    E  Use    /    Esc  Back';
 }
 instructions(touch?'touch':'keys');
 function info(){
   if(roof)guided=roof.target>=0;
   root.toggleAttribute('data-carry',roof?roof.carry:p.carry>=0);guide.hidden=!guided;label.textContent=roof?roof.objective:guideLabel(p.carry);
   find('[data-boot="guide"]').setAttribute('aria-pressed',String(guided));
   find('[data-boot="low"]').setAttribute('aria-pressed',String(player.low));
 }
 info();
 function clear(){
   keys.clear();player.stop();mouse=finger=-1;sx=sy=0;
   if(knob)knob.style.transform='';
 }
 function focusBy(n:number,first=false){
   const items=Array.from(panel.querySelectorAll<HTMLButtonElement>('button:enabled'));
   const i=items.indexOf(document.activeElement as HTMLButtonElement);
   items[(first?Math.min(1,items.length-1):i<0?0:(i+n+items.length)%items.length)]?.focus();
 }
 function close(){
   clear();active='';panel.hidden=true;panel.replaceChildren();delete root.dataset.desk;
   root.focus({preventScroll:true});info();
 }
 function open(id:string,selected?:string){
   if(!active)a.note('');
   const scroll=id===active?panel.scrollTop:0;
   active=id;clear();root.dataset.desk=id;
   const d=roof?roof.desk(id):desk(id,p,opt);
   panel.hidden=false;
   panel.innerHTML=button('close','Close')+'<small>'+(roof?'Overlook 07':player.surface)+' &nbsp; / &nbsp; North Quay</small><h2 id="lb-task-title"></h2><p></p><div></div>';
   insertIcon('close');
   find('.lb-desk h2').textContent=d.title;find('.lb-desk p').textContent=d.text;
   const list=find('.lb-desk div');list.dataset.chips=String(id==='paint');
   for(const item of d.items){
     const b=document.createElement('button');b.type='button';b.dataset.order=item.key;
     if(item.chip){const chip=document.createElement('i');chip.style.background=item.chip;b.append(chip);}
     if(item.active!=null)b.setAttribute('aria-pressed',String(item.active));
     b.disabled=!!item.disabled;
     const text=document.createElement('span');text.textContent=item.text;
     if(item.sub){const sub=document.createElement('em');sub.textContent=item.sub;text.append(sub);}
     b.append(text);list.append(b);
   }
   dialogue(panel,id);
   panel.scrollTop=scroll;
   const target=selected&&panel.querySelector<HTMLButtonElement>('[data-order="'+selected+'"]:enabled');
   if(target)target.focus({preventScroll:true});else focusBy(0,true);
 }
 function enterCar(drive:boolean){
   close();near=undefined;marker.hidden=true;
   bonnet.reset(player);ride=new Boarding(player,p.car,drive);
   seatMode('boarding');
 }
 function seatMode(which:string){
   if(which)root.dataset.seat=which;else delete root.dataset.seat;
   leftText.textContent=which?'Step out':'Garage';
   back.setAttribute('aria-label',leftText.textContent);back.title=leftText.textContent;
   prompt.hidden=!which;
   use.textContent=which==='seated'?'Start free drive':'Skip';
   loc.textContent=which==='seated'?'Parked':'Bay 06';
   if(which)hint.textContent=which==='seated'?
    (mode==='pad'?'Right stick  Look   /   LB  Radio   /   Y  Photo   /   B  Step out':touch?'Drag to look around':'Look around   /   R  Radio   /   F  Photo   /   Esc  Step out'):'';
   else{const method=mode;mode='';instructions(method);}
 }
 function order(key:string){
   if(!active)return;
   if(roof){
     const next=roof.order(key,active);
     if(!signal.aborted){if(next)open(next);else close();}
     return;
   }
   if(key==='road'||key==='sit'){
     if(canBoard(p.car))enterCar(key==='road');else{a.foley('door');a.road();}
     return;
   }
   if(key==='shut'){bonnet.lower();close();return;}
   if(key==='leave'){a.back();return;}
   if(key==='station'){a.foley('switch');a.station();return;}
   const [kind,id]=key.split('-');
   const result=fit(p,kind,Number(id));if(!result)return;
   if(kind==='car')bonnet.reset(player);
   if(kind==='take')guided=true;
   if(kind==='give')guided=p.rounds!==7;
   if(kind!=='give'&&kind!=='take')a.tune();
   a.foley(result.cue);
   if(result.message)a.note(result.message);
   a.persist();
   if(result.dismiss)close();else open(active,key);
 }
 function press(key:string){
   if(signal.aborted||root.hidden)return;
   a.wake();
   if(ride){
     if(key==='back'){
       if(ride.reversing)ride.skip();else{clear();ride.back(player);seatMode('leaving');}
     }else if(key==='use'){
       if(ride.seated){a.foley('keys');a.road();}else ride.skip();
     }else if(ride.seated&&key==='photo')a.shoot();
     else if(ride.seated&&key==='radio'){a.foley('switch');a.station();}
     return;
   }
   if(key==='back'){if(active)close();else a.back();return;}
   if(active){
     if(key==='close')close();
     else if(key==='use'&&panel.contains(document.activeElement))(document.activeElement as HTMLButtonElement).click();
     return;
   }
   if(key==='use'){
     // A keyboard event can land between stepping out and the next draw.
     // Resolve against the current pose even if no prompt has been painted.
     const aspect=root.clientWidth/Math.max(1,root.clientHeight);
     const hit=roof?roof.closest(player,aspect):closest(player,p.carry,aspect,p.car);
     if(hit){
       if(roof&&hit.key==='udon'&&roof.service>=0){roof.pickUp();info();}
       else if(!roof&&hit.key==='engine'&&!bonnet.open){
         if(!bonnet.moving){clear();bonnet.lift(player,p.car,a.foley);}
       }else open(hit.key);
     }
   }
   if(key==='guide'){
     if(roof){open('map');return;}
     guided=!guided;
     if(guided)a.note(p.carry<0?'Find the vending machine beside the office.':calls[p.carry].hint);
     info();
   }
   if(key==='low'){player.low=!player.low;info();}
   if(key==='photo')a.shoot();
   if(key==='radio'){if(roof)roof.radio();else{a.foley('switch');a.station();}}
 }
 function key(e:KeyboardEvent){
   if(root.hidden||signal.aborted||!keysUsed.has(e.code))return;
   instructions('keys');
   if((e.code==='Enter'||e.code==='Space')&&e.target instanceof Element&&e.target.closest('button')){
     if(e.repeat)e.preventDefault();
     return;
   }
   e.preventDefault();
   if(e.repeat)return;
   if(e.code==='Escape'){press('back');return;}
   if(ride?.seated&&e.code==='KeyW'){press('use');return;}
   if(active){
     if(e.code.startsWith('Arrow'))focusBy(e.code==='ArrowLeft'||e.code==='ArrowUp'?-1:1);
     if(e.code==='KeyE')press('use');
     return;
   }
   if(e.code==='Space'||e.code==='KeyE'||e.code==='Enter')press('use');
   else if(e.code==='KeyC')press('low');
   else if(e.code==='KeyG')press('guide');
   else if(e.code==='KeyR')press('radio');
   else if(e.code==='KeyF')press('photo');
   else keys.add(e.code);
 }
 window.addEventListener('keyup',e=>keys.delete(e.code),{signal});
 root.addEventListener('click',e=>{
   const b=(e.target as Element).closest<HTMLButtonElement>('button');
   if(!b||b.disabled)return;
   if(b.dataset.boot)press(b.dataset.boot);
   else if(b.dataset.order)order(b.dataset.order);
 },{signal});
 function pointStick(e:PointerEvent){
   sx=(e.clientX-ox)/radius;sy=(e.clientY-oy)/radius;
   const d=Math.max(1,Math.hypot(sx,sy));sx/=d;sy/=d;
   if(knob)knob.style.transform='translate('+sx*radius*.71+'px,'+sy*radius*.71+'px)';
 }
 root.addEventListener('pointerdown',e=>{
   if(e.button!==0||(e.target as Element).closest('button,.lb-desk'))return;
   e.preventDefault();
   if(active){close();return;}
   if(ride&&!ride.seated)return;
   a.wake();instructions(e.pointerType==='touch'?'touch':'keys');
   if(stick&&stick.contains(e.target as Element)&&finger<0){
     const rect=stick.getBoundingClientRect();
     radius=rect.width*.45;ox=rect.left+rect.width*.5;oy=rect.top+rect.height*.5;
     finger=e.pointerId;pointStick(e);
   }else if(mouse<0){px=e.clientX;py=e.clientY;mouse=e.pointerId;}
   else return;
   root.setPointerCapture(e.pointerId);
 },{signal});
 root.addEventListener('pointermove',e=>{
   if(e.pointerId===finger)pointStick(e);
   if(e.pointerId!==mouse||ride&&!ride.seated)return;
   const scale=(e.pointerType==='touch'?3.35:2.75)/Math.max(400,Math.min(root.clientWidth,root.clientHeight*1.25));
   player.turn((e.clientX-px)*scale,(py-e.clientY)*scale*.79);px=e.clientX;py=e.clientY;
 },{signal});
 function letGo(e:PointerEvent){
   if(e.pointerId===mouse)mouse=-1;
   if(e.pointerId===finger){finger=-1;sx=sy=0;if(knob)knob.style.transform='';}
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'] as const)root.addEventListener(name,letGo,{signal});
 function update(dt:number,floor:Floor|undefined,aspect:number){
   const gp=gamepad(),values=gp?.buttons.map(b=>b.value)??[];
   const tap=(i:number)=>values[i]>.5&&!(before[i]>.5);
   const stickX=axis(gp?.axes[0]),stickY=axis(gp?.axes[1]),turn=axis(gp?.axes[2]),look=axis(gp?.axes[3]);
   if(gp){
     if(stickX||stickY||turn||look||values.some(v=>v>.5))instructions('pad');
     if(active){
       const n=values[13]>.5||values[15]>.5||stickX>.55||stickY>.55?1:values[12]>.5||values[14]>.5||stickX<-.55||stickY<-.55?-1:0;
       hold-=dt;
       if(n&&(move!==n||hold<=0)){focusBy(n);hold=move!==n?.36:.145;}
       move=n;
     }
     if(tap(1)||tap(9))press('back');
     else if(tap(0))press('use');
     else if(tap(2))press('low');
     else if(tap(3))press('photo');
     else if(tap(5))press('guide');
     else if(tap(4))press('radio');
   }
   before=values;
   if(root.hidden||signal.aborted)return;
   if(!roof)bonnet.step(player,p.car,dt,opt.motion,a.foley);
   roof?.update(player,dt,active);
   if(active){
     const face=active==='engine'?hoodSpecs[p.car].aim:roof?.aim(active);
     if(face||active.startsWith('drop')){
       // The work order leaves the right side open. In a conversation
       // keep the car in the open space above the line on the left.
       const talking=panel.classList.contains('lb-dialogue');
       const spot=face??calls[Number(active.slice(4))];
       const x=spot.x-player.x,z=spot.z-player.z;
       const tan=Math.tan(player.fov*Math.PI/360);
       const phone=root.clientWidth<=550&&root.clientHeight>445;
       const space=phone?0:talking?-.34:Math.min(.67,(panel.offsetLeft+panel.offsetWidth)/Math.max(1,root.clientWidth));
       const aim=Math.atan2(x,-z)-Math.atan(tan*Math.max(-.72,Math.min(.97,aspect*space*.93)));
       const tilt=Math.atan2(spot.y+(face?0:.125)-player.eye,Math.hypot(x,z))-(phone?Math.atan((face?.55:.45)*tan):talking?Math.atan(.33*tan):.02);
       const amount=opt.motion>.2?1-Math.exp(-dt*14):1;
       const turn=aim-player.yaw;
       player.turn(Math.atan2(Math.sin(turn),Math.cos(turn))*amount,(tilt-player.pitch)*amount);
     }
     return;
   }
   const down=(k:string)=>Number(keys.has(k));
   if(ride){
     if(ride.seated){
       player.turn((turn+down('ArrowRight')-down('ArrowLeft'))*2.24*dt,(down('ArrowUp')-down('ArrowDown')-look)*1.68*dt);
       player.yaw=Math.min(1.92,Math.max(-2.05,player.yaw));
       player.pitch=Math.min(.74,Math.max(-1.01,player.pitch));
       player.fov=68+23*Math.min(1,Math.max(0,(1.37-aspect)/.96));
     }else{
       const stage=ride.advance(player,dt,aspect,opt.motion,a.foley);
       shade.style.opacity=String(ride.shade);
       if(stage==='road'){a.road();return;}
       if(stage==='seated')seatMode('seated');
       if(stage==='back'){ride=undefined;seatMode('');clear();info();}
     }
     if(ride)return;
   }
   player.stepOn(roof?.floor??floor!,p.car,{
     forward:down('KeyW')-down('KeyS')-sy-stickY,side:down('KeyD')-down('KeyA')+sx+stickX,
     turn:down('ArrowRight')-down('ArrowLeft')+turn,look:down('ArrowUp')-down('ArrowDown')-look,
     quick:keys.has('ShiftLeft')||keys.has('ShiftRight')||values[7]>.5||Math.hypot(sx,sy)>.96
   },dt,opt.motion,aspect);
   const surface=roof?'Overlook 07':player.surface;
   if(loc.textContent!==surface)loc.textContent=surface;
   near=roof?roof.closest(player,aspect):closest(player,p.carry,aspect,p.car);prompt.hidden=!near;
   if(guided){
     const {bearing,distance}=roof?roof.direction(player):directions.direction(player,p.carry,floor!,p.car);
     arrow.style.transform='rotate('+bearing+'rad)';
     const title=(roof?roof.arrived(near):near?.key===(p.carry<0?'drinks':'drop'+p.carry))?'Here':distance+' m';
     if(metres.textContent!==title)metres.textContent=title;
   }
   const title=!roof&&near?.key==='engine'&&bonnet.open?'Engine bay':near?.title;
   if(title&&use.textContent!==title)use.textContent=title;
   if(near?.key==='engine'&&bonnet.moving&&!bonnet.open)prompt.hidden=true;
 }
 function project(camera:PerspectiveCamera){
   if(!near||active){marker.hidden=true;return;}
   point.set(near.x,near.y,near.z).project(camera);
   marker.hidden=point.z<0||point.z>=1||Math.abs(point.x)>.95||Math.abs(point.y)>.94;
   if(!marker.hidden){marker.style.left=50+point.x*50+'%';marker.style.top=50-point.y*50+'%';}
 }
 return {player,roof,update,project,key,clear,get ride(){return ride;},get panel(){return active;},
   freeze(on:boolean){
     clear();root.hidden=on;
     before=gamepad()?.buttons.map(b=>b.value)??[];
     if(!on)root.focus({preventScroll:true});
   },
   dispose(){lifetime.abort();clear();root.remove();host.classList.remove('lb-visit');}
 };
}
