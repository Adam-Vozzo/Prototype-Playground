import { drivingPad } from './controls.ts';
import { clamp } from './route.ts';
import type {CourtState} from './meet/index.ts';
import { PhotoCamera,views,type Tripod,type View } from './photo-camera.ts';
import type { Drive } from './drive.ts';
import type { createWorld } from './world.ts';
import { models } from './chassis.ts';

type World=ReturnType<typeof createWorld>;
type Field='focal'|'aperture'|'focus'|'ev'|'roll'|'shutter'|'grain';
type Control={key:Field;name:string;low:number;high:number;step:number};
const film:Control[]=[
  {key:'focal',name:'Lens',low:17,high:112,step:1},
  {key:'aperture',name:'Iris',low:0,high:100,step:1},
  {key:'focus',name:'Focus',low:0,high:1000,step:1},
  {key:'ev',name:'Light',low:-2,high:2,step:.05},
  {key:'roll',name:'Roll',low:-20,high:20,step:.5},
  {key:'shutter',name:'Motion',low:0,high:1,step:.01},
  {key:'grain',name:'Film',low:0,high:1,step:.01},
];
const meters=(v:number)=>v>=255?'∞':v.toFixed(v<10?2:1)+' m';
const pct=(n:number)=>Math.round(n*100)+'%';
const angleFor=(view:View)=>view==='Road'?'As driven':view;

export function openCamera(host:HTMLElement,street:HTMLCanvasElement,world:World,d:Drive,
   bay:boolean,exit:()=>void,tripod?:Tripod,deck?:CourtState){
 const previous=document.activeElement instanceof HTMLElement?document.activeElement:undefined;
 const driver=bay?world.active:d.car;
 const target=new PhotoCamera(d,street.clientWidth/street.clientHeight,bay?'Tail':'Road',driver);
 const hasOther=!bay&&d.mode==='duel'&&Math.abs(d.rivalS-d.s)<57;
 const angles:View[]=views.filter(v=>!bay||v!=='Road');
 if(tripod){angles.unshift('Eye');target.tripod=tripod;target.set('Eye',d);}
 const lifecycle=new AbortController(), signal=lifecycle.signal;
 const root=document.createElement('section');
 root.className='lb-ph';
 root.setAttribute('role','dialog');root.setAttribute('aria-label','Photo mode');
 root.setAttribute('aria-modal','true');root.tabIndex=-1;
 // A freeway odometer is cumulative and can wrap the old port circuit
 // many times. Use the physical stop for the caption and saved file.
 const stop=d.freeway?.visit.stopped?d.freeway.nearby:undefined;
 const area=deck?'Overlook 07':bay?'Bay 06':stop?.name??d.road.district(d.s);
 root.innerHTML=`<div class="lb-filmback"><div class="lb-finder"></div><div class="lb-focus-box" hidden></div></div>
 <div class="lb-ph-top">
  <button data-ph="close" aria-label="Exit photo mode"><span aria-hidden="true">←</span> Back</button>
  <div class="lb-ph-title">Q6 &nbsp; / &nbsp; ${area}<b>${models[driver].name}</b></div>
  <button data-ph="grid" aria-pressed="false" title="Rule of thirds (G)">Grid</button>
  <button data-ph="hide" aria-label="Hide controls" title="Hide controls (H)">Hide</button>
  <button data-ph="save" class="lb-print">Save PNG</button>
 </div>
 <div class="lb-ph-bottom">
   <div class="lb-cue">Drag to orbit &nbsp; · &nbsp; Wheel or pinch to move &nbsp; · &nbsp; Tap to focus</div>
   <div class="lb-ph-deck">
    <div class="lb-ph-controls">
     <div class="lb-ph-angles">${angles.map(v=>`<button data-ph="view" data-angle="${v}">${angleFor(v)}</button>`).join('')}
      ${hasOther?`<button data-ph="other" aria-pressed="false">${d.challenge.name}</button>`:''}
     </div>
     <button data-ph="reset">Reset</button>
    </div>
    <div class="lb-ph-fields">${film.filter(c=>!(bay&&c.key==='shutter')).map(c=>`<button data-ph="field" data-field="${c.key}">${c.name}</button>`).join('')}</div>
    <label class="lb-ph-track"><input type="range" /><output></output></label>
   </div>
 </div>
 <div role="status" class="lb-ph-feedback"></div>`;
 host.classList.add('lb-shooting');host.append(root);root.focus({preventScroll:true});
 const one=<T extends HTMLElement>(selector:string)=>root.querySelector<T>(selector)!;
 const stage=one('.lb-filmback'),focusMark=one('.lb-focus-box');
 const output=one('output'),slider=one<HTMLInputElement>('input');
 const info=one('.lb-ph-feedback'),save=one<HTMLButtonElement>('[data-ph="save"]');
 const active=new Map<number,{x:number;y:number;sx:number;sy:number;dragged:boolean}>();
 let field:Field=bay?'focal':'aperture',dirty=true,disposed=false,order=0;
 let hideAt=0,hideBox=0,lastPad=0;
 let lastAspect=target.aspect;
 const observer=new ResizeObserver(()=>{
   const next=street.clientWidth/Math.max(1,street.clientHeight);
   if(!target.movingCamera&&Math.abs(next-lastAspect)>.001){
     if(target.view==='Eye')target.focal=clamp(target.focal*Math.max(lastAspect,1)/Math.max(next,1),10,112);
     else target.focal=clamp(Math.round(target.focal*clamp(next,.45,1)/clamp(lastAspect,.45,1)),17,112);
   }
   dirty=true;target.aspect=lastAspect=next;reflect();
 });
 observer.observe(street);
 const say=(line:string)=>{info.textContent=line;hideAt=performance.now()+2150;};
 const pressed=(b:HTMLElement,value:boolean)=>b.setAttribute('aria-pressed',String(value));
 function reading(key:Field){
   switch(key){
     case 'focus':return (target.manual?'':'Auto ')+meters(target.manual||target.resolved);
     case 'aperture':return target.aperture?'ƒ / '+target.aperture.toFixed(1):'All sharp';
     case 'ev':return (target.ev>0?'+':'')+target.ev.toFixed(2)+' EV';
     case 'roll':return target.roll.toFixed(1)+'°';
     case 'focal':return Math.round(target.focal)+' mm';
     default:return pct(target[key]);
   }
 }
 function value(key:Field){
   if(key==='focus')return target.manual?1+Math.log(target.manual/.29)/Math.log(280/.29)*999:0;
   if(key==='aperture')return target.aperture?100-99*Math.log(target.aperture/1.2)/Math.log(16/1.2):0;
   return target[key];
 }
 function setField(n:number){
   if(field==='focus')target.manual=n<=0?0:.29*Math.pow(280/.29,(n-1)/999);
   else if(field==='aperture')target.aperture=n<=0?0:1.2*Math.pow(16/1.2,(100-n)/99);
   else target[field]=n;
   dirty=true;output.textContent=reading(field);focusMark.hidden=true;
 }
 function reflect(){
   for(const b of root.querySelectorAll<HTMLButtonElement>('[data-angle]'))pressed(b,b.dataset.angle===target.view);
   for(const b of root.querySelectorAll<HTMLButtonElement>('[data-field]')){
     if(b.dataset.field==='focal')b.disabled=target.movingCamera;
     pressed(b,b.dataset.field===field);
   }
   if(hasOther)pressed(one('[data-ph="other"]'),target.opponent);
   one('.lb-cue').textContent=target.view==='Eye'?'Drag to look   ·   Wheel or pinch to zoom   ·   Tap to focus':'Drag to orbit   ·   Wheel or pinch to move   ·   Tap to focus';
   one('.lb-ph-title b').textContent=target.opponent?d.challenge.name:models[driver].name;
   const c=film.find(c=>c.key===field)!;
   slider.min=String(target.view==='Eye'&&field==='focal'?10:c.low);slider.max=String(c.high);slider.step=String(c.step);
   slider.value=String(value(field));slider.setAttribute('aria-label',c.name);
   output.textContent=reading(field);
 }
 function angle(view:View){
   if(view==='Road'){target.opponent=false;field='aperture';}
   else field='focal';
   target.set(view,d);dirty=true;focusMark.hidden=true;reflect();
 }
 function orbit(){
   if(!target.movingCamera)return;
   const f=target.aperture;
   angle('Tail');
   target.aperture=f||2.2;
 }
 function move(x:number,y:number,pan=false){
   orbit();
   if(pan){
     target.panX=clamp(target.panX-x/host.clientWidth,-.35,.35);
     target.panY=clamp(target.panY-y/host.clientHeight,-.34,.34);
   }else if(target.view==='Eye'){
     target.yaw+=x*.004;
     target.pitch=clamp(target.pitch-y*.003,-1.42,1.42);
   }else{
     target.yaw+=x*.008;
     target.pitch=clamp(target.pitch+y*.004,-.28,.93);
   }
   dirty=true;focusMark.hidden=true;
 }
 function dolly(amount:number){
   orbit();
   if(target.view==='Eye'){
     target.focal=clamp(target.focal*Math.exp(-amount),10,112);reflect();
   }else target.range=clamp(target.range*Math.exp(amount),target.view==='Wheel'?1.44:2.86,bay?7.7:13.2);
   dirty=true;focusMark.hidden=true;
 }
 function focus(x:number,y:number){
   const rect=stage.getBoundingClientRect();
   const u=clamp((x-rect.left)/rect.width),v=clamp((y-rect.top)/rect.height);
   const distance=world.film.focusAt(u,v);
   if(!distance)return;
   target.manual=distance;
   if(!target.aperture)target.aperture=2;
   focusMark.style.left=pct(u);focusMark.style.top=pct(v);focusMark.hidden=false;
   hideBox=performance.now()+920;
   field='focus';dirty=true;reflect();
 }
 function redraw(){
   if(deck)world.roofPhoto(d,deck,target);
   else world.render(d,0,bay,bay,undefined,false,target);
   dirty=false;
   if(field==='focus')output.textContent=reading(field);
 }
 function print(){
   if(save.disabled)return;
   redraw();save.disabled=true;
   // A WebGL drawing buffer need only survive the current frame. Start the
   // readback here, before yielding, and never include DOM controls or HUD.
   const failed=()=>{save.disabled=false;say('Couldn’t save this frame. Try again.');};
   try{
    street.toBlob(blob=>{
      if(disposed)return;
      if(!blob){failed();return;}
      const file=document.createElement('a');
      file.href=URL.createObjectURL(blob);
      const count=String(++order).padStart(2,'0');
      const where=area.toLowerCase().replaceAll(' ','-');
      file.download='Lowbeam-'+where+'-'+Math.round(d.clock*100)+'-'+count+'.png';
      file.click();
      const url=file.href;setTimeout(()=>URL.revokeObjectURL(url),10000);
      save.disabled=false;say('PNG   /   '+street.width+' × '+street.height);
    },'image/png');
   }catch{failed();}
 }
 function hide(){
   const hidden=root.classList.toggle('lb-clean');
   const toggle=one('[data-ph="hide"]');toggle.textContent=hidden?'Show':'Hide';
   toggle.setAttribute('aria-label',hidden?'Show controls':'Hide controls');
 }
 function grid(){
   const on=root.classList.toggle('lb-grid');pressed(one('[data-ph="grid"]'),on);
 }
 function dispose(){
   if(disposed)return;
   disposed=true;lifecycle.abort();observer.disconnect();active.clear();
   host.classList.remove('lb-shooting');root.remove();
   world.film.releaseLens();
   if(previous?.isConnected)previous.focus({preventScroll:true});
 }
 function close(){dispose();exit();}
 function key(e:KeyboardEvent){
   if(e.metaKey||e.ctrlKey||e.altKey)return;
   if(e.code==='Escape'||e.code==='KeyF'){e.preventDefault();if(!e.repeat)close();return;}
   if(e.code==='KeyH'){if(!e.repeat)hide();return;}
   if(e.code==='KeyG'){if(!e.repeat)grid();return;}
   if(e.code==='KeyP'){if(!e.repeat)print();return;}
   if(e.code==='KeyR'){if(!e.repeat)angle(target.view);return;}
   if(e.code.startsWith('Digit')){
     const v=angles[Number(e.code.slice(-1))-1];
     if(v)angle(v);return;
   }
   if(e.target===slider)return;
   if(e.code.startsWith('Arrow')){
     e.preventDefault();
     move(e.code==='ArrowLeft'?-10:e.code==='ArrowRight'?10:0,e.code==='ArrowDown'?9:e.code==='ArrowUp'?-9:0,e.shiftKey);
   }
   if(e.code==='KeyW'||e.code==='KeyS'){e.preventDefault();dolly(e.code==='KeyW'?-.04:.04);}
 }
 root.addEventListener('click',event=>{
   const button=(event.target as Element).closest<HTMLButtonElement>('button');
   if(!button)return;
   switch(button.dataset.ph){
     case 'field':field=button.dataset.field as Field;reflect();break;
     case 'view':angle(button.dataset.angle as View);break;
     case 'hide':hide();break;
     case 'grid':grid();break;
     case 'reset':target.ev=0;target.shutter=0;target.grain=.4;angle(target.view);break;
     case 'other':target.opponent=!target.opponent;angle(target.movingCamera?'Tail':target.view);break;
     case 'save':print();break;
     case 'close':close();break;
   }
 },{signal});
 slider.addEventListener('input',()=>setField(slider.valueAsNumber),{signal});
 stage.addEventListener('contextmenu',e=>e.preventDefault(),{signal});
 stage.addEventListener('wheel',e=>{e.preventDefault();dolly(clamp(e.deltaY,-250,250)*.0012)},{signal,passive:false});
 stage.addEventListener('pointerdown',e=>{
   if(active.size>1)return;
   stage.setPointerCapture(e.pointerId);
   active.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,dragged:false});
   if(active.size===2)for(const p of active.values())p.dragged=true;
 },{signal});
 stage.addEventListener('pointermove',e=>{
   const p=active.get(e.pointerId);if(!p)return;
   if(!p.dragged&&Math.hypot(p.sx-e.clientX,p.sy-e.clientY)<4)return;
   p.dragged=true;
   const dx=e.clientX-p.x,dy=e.clientY-p.y;
   if(active.size===2){
     const other=Array.from(active.values()).find(a=>a!==p)!;
     const initial=Math.hypot(other.x-p.x,other.y-p.y);
     const next=Math.hypot(other.x-e.clientX,other.y-e.clientY);
     dolly(Math.log((initial+4)/(next+4)));
     move(dx*.5,dy*.5,true);
   }else move(dx,dy,e.shiftKey||e.buttons===2);
   p.x=e.clientX;p.y=e.clientY;
 },{signal});
 for(const event of ['pointerup','pointercancel','lostpointercapture'] as const){
   stage.addEventListener(event,e=>{
     const p=active.get(e.pointerId);
     if(p&&!p.dragged&&event==='pointerup')focus(e.clientX,e.clientY);
     active.delete(e.pointerId);
   },{signal});
 }
 function tick(now:number,dt:number){
   if(hideAt&&now>=hideAt){hideAt=0;info.textContent='';}
   if(hideBox&&now>=hideBox){hideBox=0;focusMark.hidden=true;}
   const pad=drivingPad();
   if(pad){
     const stick=(n:number)=>Math.abs(pad.axes[n]||0)>.16?pad.axes[n]:0;
     if(stick(0)||stick(1))move(stick(0)*dt*306,stick(1)*dt*235);
     if(stick(3))dolly(stick(3)*dt);
     const bits=pad.buttons.reduce((v,b,i)=>v|(b.pressed?1<<i:0),0);
     const just=bits&~lastPad;
     if(lastPad!==-1){
       if(just&2){close();return;}
       if(just&1)print();
       if(just&4)hide();
       if(just&8)angle(angles[(angles.indexOf(target.view)+1)%angles.length]);
     }
     lastPad=bits;
   }
   if(dirty)redraw();
 }
 lastPad=-1;reflect();
 return {tick,key,dispose,target};
}
